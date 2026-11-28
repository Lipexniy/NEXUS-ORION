const { verifySession, cookieValue } = require('../lib/session');
function json(res, status, body) { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
module.exports = function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return json(res, 405, { error: 'Método não permitido.' }); }
  return json(res, 200, { ok: true, configured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL), service: 'NEXUS-ORION API' });
};
