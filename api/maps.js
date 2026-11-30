const { isAuthorized } = require('./auth');

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function getMapsApiKey() {
  const candidates = [
    process.env.GOOGLE_MAPS_API_KEY,
    process.env.VITE_GOOGLE_MAPS_API_KEY,
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    process.env.MAPS_API_KEY,
  ];
  for (const val of candidates) {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed && !/^(YOUR_|MY_|TODO|PLACEHOLDER|REPLACE_ME)/i.test(trimmed)) {
        return trimmed;
      }
    }
  }
  return '';
}

module.exports = async function handler(req, res) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'Autenticação necessária para carregar configuração de mapa.' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  const apiKey = getMapsApiKey();
  return sendJson(res, 200, {
    ok: true,
    configured: Boolean(apiKey),
    apiKey,
    defaultCenter: { lat: -22.9068, lng: -43.1729 },
    region: 'BR',
    language: 'pt-BR',
  });
};
