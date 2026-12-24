// api/pitchapi.js — Proxy serverless PitchAPI (Vercel) v2
// Reenvía correctamente el path + query embebido (?status=all / ?status=upcoming)

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.PITCHAPI_API_KEY || req.query.apiKey;
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing PITCHAPI_API_KEY' });
  }

  const pathParam = String(req.query.path || '').replace(/^\/+/, '');
  if (!pathParam) {
    return res.status(400).json({ error: 'Missing path' });
  }

  const BASE_URL = process.env.PITCHAPI_BASE_URL || 'https://api.pitchapi.dev/v1';

  // El path puede traer su propio query (?status=all)
  const [pathOnly, inlineQuery] = pathParam.split('?');
  const targetUrl = new URL(`${BASE_URL}/${pathOnly}`);

  // 1) Query embebido en el path
  if (inlineQuery) {
    new URLSearchParams(inlineQuery).forEach((v, k) => {
      targetUrl.searchParams.append(k, v);
    });
  }

  // 2) Query externo del proxy (excepto path y apiKey)
  Object.entries(req.query).forEach(([k, v]) => {
    if (k !== 'path' && k !== 'apiKey') {
      targetUrl.searchParams.append(k, v);
    }
  });

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Accept': 'application/json',
        'User-Agent': 'Ganabet/1.0'
      }
    });

    const text = await upstream.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
    res.setHeader('Access-Control-Allow-Origin', '*');

    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({
      error: 'PitchAPI upstream error',
      detail: err?.message || String(err)
    });
  }
}