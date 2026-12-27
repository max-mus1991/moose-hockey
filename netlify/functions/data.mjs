import { getStore } from '@netlify/blobs';
import { isAdmin, json } from '../lib/auth.mjs';
import { problemWith } from '../lib/validate.mjs';

const KEY = 'record-book', MAX = 5_000_000;

export default async (req, context) => {
  // Deploy previews get their own data, so testing never touches the live site.
  const live = !context?.deploy?.context || context.deploy.context === 'production';
  const store = getStore({ name: live ? 'moose' : 'moose-preview', consistency: 'strong' });

  if (req.method === 'GET') {
    const hit = await store.getWithMetadata(KEY, { type: 'json' });
    return json({ data: hit?.data ?? null, etag: hit?.etag ?? null, admin: isAdmin(req) });
  }

  if (!isAdmin(req)) return json({ error: 'Sign in again to save.' }, 401);
  const text = await req.text();
  if (text.length > MAX) return json({ error: 'That’s too much data to save.' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'That couldn’t be read.' }, 400); }
  const problem = problemWith(body?.data);
  if (problem) return json({ error: problem }, 400);

  // Only save over the version this admin was looking at. The page retries on 409.
  const res = await store.setJSON(KEY, body.data, body.etag ? { onlyIfMatch: body.etag } : { onlyIfNew: true });
  return res.modified ? json({ ok: true, etag: res.etag }) : json({ error: 'Someone else saved first.' }, 409);
};
export const config = { path: '/api/data', method: ['GET', 'PUT'] };
