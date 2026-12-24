// api/pitchapi.js — Proxy serverless PitchAPI (Vercel)
// Base: https://api.pitchapi.dev/v1 · Header: X-API-KEY

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.PITCHAPI_API_KEY || req.query.apiKey;
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing PITCHAPI_API_KEY' });
  }

  const path = String(req.query.path || '').replace(/^\/+/, '');
  if (!path) {
    return res.status(400).json({ error: 'Missing path (?path=matches/m_xxx/advanced)' });
  }

  const BASE_URL = process.env.PITCHAPI_BASE_URL || 'https://api.pitchapi.dev/v1';
  const targetUrl = `${BASE_URL}/${path}`;

  // Reenviar todos los query params excepto path y apiKey
  const forward = new URLSearchParams();
  Object.entries(req.query).forEach(([k, v]) => {
    if (k !== 'path' && k !== 'apiKey') forward.append(k, v);
  });
  const finalUrl = forward.toString() ? `${targetUrl}?${forward.toString()}` : targetUrl;

  try {
    const upstream = await fetch(finalUrl, {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Accept': 'application/json',
        'User-Agent': 'Ganabet/1.0'
      }
    });

    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    // Cache edge 60s para ahorrar cuota
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({
      error: 'PitchAPI upstream error',
      detail: err?.message || String(err)
    });
  }
}