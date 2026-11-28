const crypto = require('node:crypto');
const COOKIE_NAME = 'nexus_session';
const SESSION_SECONDS = 60 * 60 * 8;
function secrets() {
  const secret = process.env.NEXUS_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('NEXUS_SESSION_SECRET must contain at least 32 bytes');
  if (!process.env.NEXUS_AUTH_PASSWORD) throw new Error('NEXUS_AUTH_PASSWORD is not configured');
  return secret;
}
function sign(payload, secret) { return crypto.createHmac('sha256', secret).update(payload).digest('base64url'); }
function createSession() {
  const secret = secrets();
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS, nonce: crypto.randomBytes(16).toString('base64url') })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}
function verifySession(token) {
  try {
    const secret = secrets();
    if (typeof token !== 'string' || token.length > 1024) return false;
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra) return false;
    const expected = Buffer.from(sign(payload, secret)); const supplied = Buffer.from(signature);
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number.isInteger(data.exp) && data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
function cookieValue(req) {
  const cookies = String(req.headers.cookie || '').split(';');
  for (const pair of cookies) { const i = pair.indexOf('='); if (i < 0) continue; if (pair.slice(0, i).trim() === COOKIE_NAME) return pair.slice(i + 1).trim(); }
  return '';
}
function setSessionCookie(res, token, maxAge = SESSION_SECONDS) {
  const secure = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`);
}
function sameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!origin || !host) return false;
  try { return new URL(origin).host === String(host).split(',')[0].trim(); } catch { return false; }
}
module.exports = { COOKIE_NAME, SESSION_SECONDS, createSession, verifySession, cookieValue, setSessionCookie, sameOrigin };
