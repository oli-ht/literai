import { validateDrawingWithVision } from '../src/lib/drawingVision.js';

function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readBody(req);
    const result = await validateDrawingWithVision({
      image: body.image,
      targetWord: body.targetWord,
    });
    res.status(result.status).json(result.body);
  } catch {
    res.status(500).json({
      isValid: false,
      vision: false,
      error: 'The vision check could not finish. Try again.',
    });
  }
}
