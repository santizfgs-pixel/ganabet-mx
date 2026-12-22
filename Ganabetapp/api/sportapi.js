// Vercel Serverless Function: proxy sin CORS para SportAPI.ai (sportapi.ai/api)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['x-api-key'] || process.env.SPORTAPI_KEY || '';
  const path = req.query?.path || `fixtures/date/${new Date().toISOString().slice(0, 10)}`;

  if (!apiKey) {
    return res.status(400).json({ error: 'Falta apiKey de SportAPI.ai' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const cleanPath = String(path).replace(/^\/+/, '');
    const url = `https://sportapi.ai/api/${cleanPath}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'X-Api-Key': apiKey,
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
      error: isTimeout ? 'SportAPI.ai tardó más de 8s en responder.' : err.message
    });
  }
}