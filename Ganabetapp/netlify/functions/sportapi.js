// Netlify Function: proxy sin CORS para SportAPI (sportapi.ai)
exports.handler = async (event) => {
  const apiKey = event.queryStringParameters?.apiKey || event.headers['x-api-key'] || '';
  const path = event.queryStringParameters?.path || 'matches?live=true';

  if (!apiKey) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Falta apiKey' })
    };
  }

  try {
    const url = `https://api.sportapi.ai/v1/football/${path}`;
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'x-api-key': apiKey
      }
    });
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
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: err.message })
    };
  }
};