import { lastUserText, replyToLearner } from '../src/lib/buddyEngine.js';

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

async function openAIReply(messages, lexileLevel) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.6,
      max_tokens: 220,
      messages: [
        {
          role: 'system',
          content: `You are a calm literacy tutor for a learner at Lexile ${lexileLevel}. Reply in plain language for that level. Give one short comment on the learner's sentence, answer the idea, and ask one follow-up question. Do not mention API keys.`,
        },
        ...messages.filter((message) => message.role === 'user' || message.role === 'assistant'),
      ],
    }),
  });

  if (!response.ok) {
    throw new Error('OpenAI request failed');
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readBody(req);
    const messages = body.messages;
    if (!Array.isArray(messages)) {
      res.status(400).json({ success: false, error: 'Invalid messages format' });
      return;
    }

    const lexileLevel = Number(body.lexileLevel) || 800;
    const text = lastUserText(messages);

    if (process.env.OPENAI_API_KEY) {
      try {
        const response = await openAIReply(messages, lexileLevel);
        if (response) {
          res.status(200).json({ success: true, demo: false, local: false, response });
          return;
        }
      } catch {
        // Fall through to the on-device engine if the model call fails.
      }
    }

    const local = replyToLearner({ text, lexileLevel, history: messages });
    res.status(200).json({
      success: true,
      demo: true,
      local: true,
      response: local.reply,
      intent: local.intent,
      feedback: local.feedback,
    });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to get response' });
  }
}
