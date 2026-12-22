// Vercel Serverless Function: proxy sin CORS para PropLine (api.prop-line.com)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const apiKey = req.query?.apiKey || req.headers['x-api-key'] || '';
  const path = req.query?.path || 'sports';
  const markets = req.query?.markets || '';

  if (!apiKey) {
    return res.status(400).json({ error: 'Falta apiKey de PropLine' });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const cleanPath = String(path).replace(/^\/+/, '');
    const sep = cleanPath.includes('?') ? '&' : '?';
    const mktParam = markets ? `&markets=${encodeURIComponent(markets)}` : '';
    const url = `https://api.prop-line.com/v1/${cleanPath}${sep}apiKey=${encodeURIComponent(apiKey)}${mktParam}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'X-API-Key': apiKey,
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
      error: isTimeout ? 'PropLine tardó más de 8s en responder.' : err.message
    });
  }
}