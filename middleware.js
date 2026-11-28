const encoder = new TextEncoder();
const cookieName = 'nexus_session';
function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function validSession(token, secret) {
  try {
    if (!secret || new TextEncoder().encode(secret).length < 32 || !token || token.length > 1024) return false;
    const parts = token.split('.'); if (parts.length !== 2) return false;
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const verified = await crypto.subtle.verify('HMAC', key, decodeBase64Url(parts[1]), encoder.encode(parts[0]));
    if (!verified) return false;
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    return Number.isInteger(payload.exp) && payload.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
export default async function middleware(request) {
  const url = new URL(request.url);
  const isLoginPage = url.pathname === '/login.html' || url.pathname === '/login.js';
  const isLoginEndpoint = url.pathname === '/api/auth/login';
  if (isLoginPage || isLoginEndpoint) return isLoginEndpoint && request.method !== 'POST' ? new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } }) : undefined;
  const cookie = request.headers.get('cookie') || '';
  const token = cookie.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (await validSession(token, process.env.NEXUS_SESSION_SECRET)) return undefined;
  if (url.pathname.startsWith('/api/')) return Response.json({ error: 'Autenticação necessária.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  return Response.redirect(new URL('/login.html', request.url), 307);
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
