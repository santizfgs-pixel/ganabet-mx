// Vercel Serverless Function: proxy sin CORS para Bzzoiro Sports Data (sports.bzzoiro.com)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['authorization']?.replace(/^Token\s+/i, '') || '';
  const path = req.query?.path || 'predictions/';

  if (!apiKey) {
    return res.status(400).json({ error: 'Falta API Token de Bzzoiro' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const cleanPath = String(path).replace(/^\/+/, '');
    const url = `https://sports.bzzoiro.com/api/v2/${cleanPath}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Authorization': `Token ${apiKey}`,
        'Accept': 'application/json'
      }
    });
    clearTimeout(timeoutId);
    const text = await response.text();
    res.setHeader('Content-Type', 'application/json');
    return res.status(response.status).send(text);
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err.name === 'AbortError';
    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout ? 'Bzzoiro tardó más de 8s en responder.' : err.message
    });
  }
}