// Vercel Serverless Function: proxy sin CORS para Football Charts (api.football-charts.com) con timeout controlado
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['authorization']?.replace(/^Bearer\s+/i, '') || '';
  const path = req.query?.path || 'leagues/premier/table/';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const cleanPath = String(path).replace(/^\/+/, '');
    const url = `https://api.football-charts.com/api/v1/${cleanPath}`;
    const headers = { 'Accept': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

    const response = await fetch(url, {
      signal: controller.signal,
      headers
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
        ? 'Football Charts tardó más de 7s en responder desde Vercel.'
        : err.message
    });
  }
}