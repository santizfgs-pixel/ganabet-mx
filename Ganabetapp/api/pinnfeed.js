// Vercel Serverless Function: proxy sin CORS para PinnFeed (pinnfeed.io) con timeout controlado
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['x-api-key'] || '';
  const sport = req.query?.sport || 'soccer';
  const limit = req.query?.limit || '150';
  const offset = req.query?.offset || '0';
  const main = req.query?.main || 'true';

  if (!apiKey) {
    return res.status(400).json({ error: 'Falta apiKey' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://pinnfeed.io/v1/odds?sport=${encodeURIComponent(sport)}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}&main=${encodeURIComponent(main)}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'x-api-key': apiKey,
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
        ? 'PinnFeed tardó más de 7s en responder desde Vercel.'
        : err.message
    });
  }
}