import { visionProvider } from '../src/lib/drawingVision.js';

export default function handler(_req, res) {
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const vision = visionProvider();
  res.status(200).json({
    ok: true,
    demoMode: !hasOpenAI,
    features: {
      chat: hasOpenAI ? 'openai' : 'local',
      passages: hasOpenAI ? 'openai' : 'local',
      drawing: vision ? 'vision' : 'local-fallback',
    },
    visionConfigured: Boolean(vision),
    visionModel: vision?.model || null,
  });
}
