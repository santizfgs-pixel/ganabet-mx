// Netlify Function: proxy sin CORS para Football Charts (api.football-charts.com) con timeout controlado
exports.handler = async (event) => {
  const apiKey = event.queryStringParameters?.apiKey || event.headers['authorization']?.replace(/^Bearer\s+/i, '') || '';
  const path = event.queryStringParameters?.path || 'leagues/premier/table/';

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
    return {
      statusCode: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: text
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err.name === 'AbortError';
    return {
      statusCode: isTimeout ? 504 : 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        error: isTimeout
          ? 'Football Charts tardó más de 7s en responder desde Netlify.'
          : err.message
      })
    };
  }
};