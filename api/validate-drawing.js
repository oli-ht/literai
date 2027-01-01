export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  // Production drawing checks run on the canvas in the browser.
  // This route stays honest when no Vision key is configured.
  res.status(200).json({
    isValid: false,
    local: true,
    message: 'Check this drawing on the canvas. The live site uses a local ink and shape checker, not a vision model.',
  });
}
