// Vercel Serverless Function: proxy con headers de navegador para Sofascore (api.sofascore.com)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const rawPath = req.query?.path || '';
  const date = req.query?.date || new Date().toISOString().slice(0, 10);

  // Construimos la URL de Sofascore
  const cleanPath = String(rawPath || `sport/football/scheduled-events/${date}`).replace(/^\/+/, '');
  const target = `https://api.sofascore.com/api/v1/${cleanPath}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(target, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://www.sofascore.com/',
        'Origin': 'https://www.sofascore.com'
      }
    });
    clearTimeout(timeoutId);
    const text = await response.text();
    res.setHeader('Content-Type', 'application/json');
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Sofascore respondió HTTP ${response.status}`,
        detail: text.slice(0, 200)
      });
    }
    return res.status(200).send(text);
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err.name === 'AbortError';
    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout ? 'Sofascore tardó más de 8s en responder.' : err.message
    });
  }
}