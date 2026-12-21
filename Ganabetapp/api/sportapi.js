// Vercel Serverless Function: proxy sin CORS para SportAPI (sportapi.ai) con timeout controlado
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['x-api-key'] || '';
  const today = new Date().toISOString().slice(0, 10);
  const path = req.query?.path || `fixtures/date/${today}`;

  if (!apiKey) {
    return res.status(400).json({ error: 'Falta apiKey' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://sportapi.ai/api/${path}`;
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
      error: isTimeout
        ? 'SportAPI tardó más de 7s en responder desde Vercel.'
        : err.message
    });
  }
}