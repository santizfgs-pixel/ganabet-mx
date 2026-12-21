// Netlify Function: proxy sin CORS para SportAPI (sportapi.ai) con timeout controlado
exports.handler = async (event) => {
  const apiKey = event.queryStringParameters?.apiKey || event.headers['x-api-key'] || '';
  const today = new Date().toISOString().slice(0, 10);
  const path = event.queryStringParameters?.path || `fixtures/date/${today}`;

  if (!apiKey) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Falta apiKey' })
    };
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
          ? 'SportAPI tardó más de 7s en responder desde Netlify.'
          : err.message
      })
    };
  }
};