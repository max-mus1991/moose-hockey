import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

const DAYS = 30, COOKIE = 'moose_admin';
const password = () => process.env.ADMIN_PASSWORD || '';
export const configured = () => password().length >= 10;

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const sign = exp => createHmac('sha256', password()).update(`moose-admin:${exp}`).digest('base64url');

export const passwordOk = given => configured() && typeof given === 'string' && same(given, password());

export function sessionCookie(req, clear = false) {
  const exp = Date.now() + DAYS * 864e5, secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  const value = clear ? '' : `${exp}.${sign(exp)}`;
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear ? 0 : DAYS * 86400}${secure}`;
}
export function isAdmin(req) {
  if (!configured()) return false;
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([\\w-]+)`));
  return !!m && +m[1] > Date.now() && same(m[2], sign(m[1]));
}
export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
