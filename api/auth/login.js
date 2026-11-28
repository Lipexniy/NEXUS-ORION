const crypto = require('node:crypto');
const { createSession, setSessionCookie, sameOrigin } = require('../../lib/session');
const attempts = new Map();
function json(res, status, body) { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
function constantTimeEqual(a, b) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); }
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { error: 'Método não permitido.' }); }
  if (!sameOrigin(req)) return json(res, 403, { error: 'Origem inválida. Atualize a página e tente novamente.' });
  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  const now = Date.now(); const record = attempts.get(ip);
  if (record && record.until > now && record.count >= 8) return json(res, 429, { error: 'Muitas tentativas. Aguarde alguns minutos.' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { return json(res, 400, { error: 'Solicitação inválida.' }); } }
  const configured = process.env.NEXUS_AUTH_PASSWORD;
  const sessionSecret = process.env.NEXUS_SESSION_SECRET;
  if (!configured || !sessionSecret || Buffer.byteLength(sessionSecret) < 32) return json(res, 503, { error: 'Autenticação ainda não configurada no ambiente do servidor.' });
  const candidate = typeof body?.password === 'string' && body.password.length <= 256 ? body.password : '';
  if (!constantTimeEqual(candidate, configured)) {
    const next = record && record.until > now ? { count: record.count + 1, until: record.until } : { count: 1, until: now + 10 * 60 * 1000 };
    attempts.set(ip, next);
    return json(res, 401, { error: 'Senha incorreta.' });
  }
  attempts.delete(ip);
  try { setSessionCookie(res, createSession()); return json(res, 200, { ok: true, expiresIn: 28800 }); }
  catch { return json(res, 503, { error: 'Não foi possível iniciar uma sessão. Verifique a configuração do servidor.' }); }
};
