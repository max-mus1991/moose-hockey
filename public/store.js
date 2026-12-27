// Loads and saves the record book. On the real site it lives in Netlify Blobs behind /api/data.
import { emptyData } from './stats.js';

export const S = { data: emptyData(), etag: null, admin: false, preview: !!document.querySelector('meta[name=moose-preview]') };
const copy = v => JSON.parse(JSON.stringify(v));

export async function load() {
  if (S.preview) {
    const { sampleData } = await import('./sample.js'), { today } = await import('./ui.js');
    Object.assign(S, { data: sampleData(today()), admin: true });
    return;
  }
  const r = await fetch('/api/data', { cache: 'no-store' });
  if (!r.ok) throw new Error('The record book didn’t load. Try again in a minute.');
  const j = await r.json();
  Object.assign(S, { data: j.data || emptyData(), etag: j.etag, admin: j.admin });
}

// `change` edits a copy of the data. If someone else saved first, it runs again on their version,
// so two people entering different games never erase each other's work.
export async function save(change) {
  for (let i = 0; i < 4; i++) {
    const data = copy(S.data);
    change(data);
    if (S.preview) { S.data = data; return; }
    const r = await fetch('/api/data', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data, etag: S.etag }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { S.data = data; S.etag = j.etag; if (!j.etag) await load(); return; }
    if (r.status === 401) S.admin = false;
    if (r.status !== 409) throw new Error(j.error || 'That didn’t save. Try again.');
    await load();
  }
  throw new Error('Others are saving right now. Try again in a moment.');
}
export async function signIn(password) {
  const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
  if (r.status === 429) throw new Error('Too many tries. Wait a minute and try again.');
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Sign-in didn’t work. Try again.');
  await load();
}
export async function signOut() { await fetch('/api/login', { method: 'DELETE' }); S.admin = false; }

export const upsert = (data, list, rec) => { const i = data[list].findIndex(x => x.id === rec.id); if (i < 0) data[list].push(rec); else data[list][i] = rec; };
export const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
