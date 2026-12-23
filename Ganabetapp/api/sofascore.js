// Vercel Serverless Function: proxy para Sofascore (www + X-Requested-With + timeout 8s + Scrape.do opcional)
function generateXRequestedWith() {
  return Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const path = String(req.query?.path || 'sport/football/events/live').replace(/^\/+/, '');
  const sofaUrl = `https://www.sofascore.com/api/v1/${path}`;

  // Si configuraste SCRAPEDO_TOKEN en Vercel, pasamos por Scrape.do como proxy residencial
  const scrapeToken = (process.env.SCRAPEDO_TOKEN || req.query?.token || '').trim();
  const target = scrapeToken
    ? `https://api.scrape.do/?token=${encodeURIComponent(scrapeToken)}&url=${encodeURIComponent(sofaUrl)}`
    : sofaUrl;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(target, {
      signal: controller.signal,
      headers: scrapeToken
        ? {
            'Accept': 'application/json',
            'X-Requested-With': generateXRequestedWith()
          }
        : {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
            'Accept': 'application/json',
            'Referer': 'https://www.sofascore.com/',
            'Origin': 'https://www.sofascore.com',
            'X-Requested-With': generateXRequestedWith()
          }
    });
    const text = await response.text();
    res.setHeader('Content-Type', 'application/json');
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Sofascore respondió HTTP ${response.status} (Scrape.do: ${scrapeToken ? 'activo' : 'no detectado'})`,
        hint: response.status === 403 ? 'IP datacenter bloqueada o challenge activo' : undefined,
        detail: text.slice(0, 200)
      });
    }
    return res.status(200).send(text);
  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    return res.status(isTimeout ? 504 : 500).json({
      error: isTimeout ? 'Timeout: Sofascore no respondió en 8s (límite de Vercel Hobby).' : err.message
    });
  } finally {
    clearTimeout(timeoutId);
  }
}