// Netlify Function: proxy sin CORS para PinnFeed (pinnfeed.io) con timeout controlado
exports.handler = async (event) => {
  const apiKey = event.queryStringParameters?.apiKey || event.headers['x-api-key'] || '';
  const sport = event.queryStringParameters?.sport || 'soccer';
  const limit = event.queryStringParameters?.limit || '150';
  const offset = event.queryStringParameters?.offset || '0';
  const main = event.queryStringParameters?.main || 'true';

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
          ? 'PinnFeed tardó más de 7s en responder desde Netlify.'
          : err.message
      })
    };
  }
};