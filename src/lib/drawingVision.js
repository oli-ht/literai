import { inflateSync } from 'node:zlib';

const OPENAI_MODEL = 'gpt-4o-mini';
const GEMINI_MODEL = 'gemini-2.0-flash';

export function visionProvider() {
  if (process.env.OPENAI_API_KEY) {
    return { id: 'openai', model: OPENAI_MODEL };
  }
  if (process.env.GEMINI_API_KEY) {
    return { id: 'gemini', model: GEMINI_MODEL };
  }
  if (googleVisionConfigured()) {
    return { id: 'google-cloud-vision', model: 'google-cloud-vision' };
  }
  return null;
}

function googleVisionConfigured() {
  return Boolean(
    process.env.GOOGLE_CLOUD_VISION_API_KEY
    || process.env.GOOGLE_API_KEY
    || (process.env.GOOGLE_CLOUD_CLIENT_EMAIL && process.env.GOOGLE_CLOUD_PRIVATE_KEY && process.env.GOOGLE_CLOUD_PROJECT_ID),
  );
}

function stripDataUrl(image) {
  const value = String(image || '');
  const comma = value.indexOf(',');
  if (value.startsWith('data:') && comma !== -1) {
    return {
      mime: value.slice(5, value.indexOf(';')) || 'image/png',
      base64: value.slice(comma + 1),
    };
  }
  return { mime: 'image/png', base64: value };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function pngLooksBlank(base64) {
  try {
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
      return false;
    }

    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    const idat = [];

    while (offset + 8 <= buffer.length) {
      const length = buffer.readUInt32BE(offset);
      const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
      const data = buffer.subarray(offset + 8, offset + 8 + length);
      if (type === 'IHDR') {
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
        bitDepth = data[8];
        colorType = data[9];
      } else if (type === 'IDAT') {
        idat.push(data);
      } else if (type === 'IEND') {
        break;
      }
      offset += 12 + length;
    }

    if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
      return false;
    }

    const inflated = inflateSync(Buffer.concat(idat));
    const bytesPerPixel = colorType === 6 ? 4 : 3;
    const stride = width * bytesPerPixel;
    const pixels = Buffer.alloc(height * stride);
    let source = 0;

    for (let y = 0; y < height; y += 1) {
      const filter = inflated[source];
      source += 1;
      const row = y * stride;
      const prev = (y - 1) * stride;
      for (let x = 0; x < stride; x += 1) {
        const raw = inflated[source + x];
        const left = x >= bytesPerPixel ? pixels[row + x - bytesPerPixel] : 0;
        const up = y > 0 ? pixels[prev + x] : 0;
        const upLeft = y > 0 && x >= bytesPerPixel ? pixels[prev + x - bytesPerPixel] : 0;
        let value = raw;
        if (filter === 1) value = (raw + left) & 255;
        else if (filter === 2) value = (raw + up) & 255;
        else if (filter === 3) value = (raw + Math.floor((left + up) / 2)) & 255;
        else if (filter === 4) value = (raw + paeth(left, up, upLeft)) & 255;
        pixels[row + x] = value;
      }
      source += stride;
    }

    let ink = 0;
    const total = width * height;
    for (let i = 0; i < pixels.length; i += bytesPerPixel) {
      if (pixels[i] < 245 || pixels[i + 1] < 245 || pixels[i + 2] < 245) ink += 1;
    }
    return ink < 40 || ink / total < 0.003;
  } catch {
    return false;
  }
}

function kidPrompt(targetWord) {
  return [
    `A child drew a picture for the word "${targetWord}".`,
    'Look at the drawing and decide whether it reasonably depicts that word.',
    'Simple kids drawings can pass if the main shape is recognizable.',
    'A clearly different object should fail. For example, a cat drawing is not a book.',
    'Reply with JSON only: {"matches": true or false, "reason": "one short kid-friendly sentence"}.',
    'The reason should tell the child what you saw and what to try next if it does not match.',
  ].join(' ');
}

function parseModelJson(text) {
  const raw = String(text || '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1));
    if (typeof parsed.matches !== 'boolean') return null;
    const reason = String(parsed.reason || '').trim();
    if (!reason) return null;
    return { matches: parsed.matches, reason };
  } catch {
    return null;
  }
}

async function askOpenAI(imageDataUrl, targetWord) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0,
      max_tokens: 160,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: kidPrompt(targetWord) },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });
  if (!response.ok) throw new Error('OpenAI vision request failed');
  const data = await response.json();
  return parseModelJson(data.choices?.[0]?.message?.content);
}

async function askGemini(image, targetWord) {
  const { mime, base64 } = stripDataUrl(image);
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: kidPrompt(targetWord) },
              { inline_data: { mime_type: mime, data: base64 } },
            ],
          },
        ],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    },
  );
  if (!response.ok) throw new Error('Gemini vision request failed');
  const data = await response.json();
  return parseModelJson(data.candidates?.[0]?.content?.parts?.[0]?.text);
}

async function googleAccessToken() {
  const email = process.env.GOOGLE_CLOUD_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_CLOUD_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!email || !privateKey) return null;
  const { createSign } = await import('node:crypto');
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(JSON.stringify({
    iss: email,
    scope: 'https://www.googleapis.com/auth/cloud-vision',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })).toString('base64url');
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${signer.sign(privateKey, 'base64url')}`;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!response.ok) throw new Error('Google auth failed');
  const data = await response.json();
  return data.access_token;
}

async function askGoogleVision(image, targetWord) {
  const { base64 } = stripDataUrl(image);
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY || process.env.GOOGLE_API_KEY;
  const token = apiKey ? null : await googleAccessToken();
  const url = apiKey
    ? `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`
    : 'https://vision.googleapis.com/v1/images:annotate';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      requests: [
        {
          image: { content: base64 },
          features: [
            { type: 'LABEL_DETECTION', maxResults: 12 },
            { type: 'OBJECT_LOCALIZATION', maxResults: 8 },
          ],
        },
      ],
    }),
  });
  if (!response.ok) throw new Error('Google Vision request failed');
  const data = await response.json();
  const annotation = data.responses?.[0] || {};
  const labels = [
    ...(annotation.labelAnnotations || []).map((item) => item.description),
    ...(annotation.localizedObjectAnnotations || []).map((item) => item.name),
  ].map((item) => String(item || '').toLowerCase());
  const word = String(targetWord || '').toLowerCase();
  const matches = labels.some((label) => label.includes(word) || word.includes(label));
  const seen = labels.slice(0, 3).join(', ');
  return {
    matches,
    reason: matches
      ? `This drawing looks enough like a ${word}.`
      : `This drawing does not look like a ${word}${seen ? `. I saw ${seen}` : ''}. Try drawing the main shape again.`,
  };
}

export async function validateDrawingWithVision({ image, targetWord }) {
  const word = String(targetWord || '').trim().toLowerCase();
  if (!image || !word) {
    return { status: 400, body: { error: 'Missing required fields', isValid: false } };
  }

  const { base64 } = stripDataUrl(image);
  if (pngLooksBlank(base64)) {
    return {
      status: 200,
      body: {
        isValid: false,
        blank: true,
        vision: false,
        local: true,
        message: 'The canvas is blank. Draw the word before you submit.',
      },
    };
  }

  const provider = visionProvider();
  if (!provider) {
    return {
      status: 200,
      body: {
        isValid: false,
        fallback: true,
        local: true,
        vision: false,
        message: 'No vision key is configured. Use the local shape checker as a fallback.',
      },
    };
  }

  const dataUrl = String(image).startsWith('data:') ? String(image) : `data:image/png;base64,${base64}`;
  let verdict = null;
  if (provider.id === 'openai') verdict = await askOpenAI(dataUrl, word);
  else if (provider.id === 'gemini') verdict = await askGemini(dataUrl, word);
  else verdict = await askGoogleVision(dataUrl, word);

  if (!verdict) {
    throw new Error('Vision model returned an unreadable answer');
  }

  return {
    status: 200,
    body: {
      isValid: verdict.matches,
      vision: true,
      local: false,
      model: provider.model,
      message: verdict.reason,
    },
  };
}
