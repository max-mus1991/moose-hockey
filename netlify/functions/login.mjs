import { configured, passwordOk, sessionCookie, json } from '../lib/auth.mjs';

export default async req => {
  if (req.method === 'DELETE') return json({ ok: true }, 200, { 'set-cookie': sessionCookie(req, true) });
  if (!configured()) return json({ error: 'Set ADMIN_PASSWORD (10 characters or more) in Netlify, then redeploy.' }, 503);
  const body = await req.json().catch(() => ({}));
  if (!passwordOk(body?.password)) return json({ error: 'That password isn’t right.' }, 401);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(req) });
};
export const config = {
  path: '/api/login', method: ['POST', 'DELETE'],
  rateLimit: { windowSize: 60, windowLimit: 10, aggregateBy: ['ip', 'domain'] },
};
