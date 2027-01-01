export default function handler(_req, res) {
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  res.status(200).json({
    ok: true,
    demoMode: !hasOpenAI,
    features: {
      chat: hasOpenAI ? 'openai' : 'local',
      passages: hasOpenAI ? 'openai' : 'local',
      drawing: 'local',
    },
  });
}
