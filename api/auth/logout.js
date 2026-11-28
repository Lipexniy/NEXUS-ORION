const { cookieValue, verifySession, setSessionCookie, sameOrigin } = require('../../lib/session');
function json(res, status, body) { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
module.exports = function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { error: 'Método não permitido.' }); }
  if (!sameOrigin(req)) return json(res, 403, { error: 'Origem inválida.' });
  if (!verifySession(cookieValue(req))) return json(res, 401, { error: 'Sessão encerrada.' });
  setSessionCookie(res, '', 0);
  return json(res, 200, { ok: true });
};
