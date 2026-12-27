// Shared page helpers.
import { outcome, OUTCOMES, isWin } from './stats.js';
import { S } from './store.js';

export const $ = (q, r = document) => r.querySelector(q);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (k, one, many = one + 's') => `${k} ${k === 1 ? one : many}`;
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmt = (d, o) => d ? new Date(d + 'T12:00').toLocaleDateString('en-US', o) : '';
export const longDate = d => fmt(d, { month: 'short', day: 'numeric', year: 'numeric' });
export const shortDate = d => fmt(d, { month: 'short', day: 'numeric' });
export const weekday = d => fmt(d, { weekday: 'long' });
export const time = t => { if (!t) return ''; const [h, m] = t.split(':'); return `${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`; };
let timer;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; clearTimeout(timer); timer = setTimeout(() => t.textContent = '', 3500); }

export const byId = (list, id) => S.data[list].find(x => x.id === id);
export const nameOf = id => { const p = byId('players', id); return p ? `${p.first} ${p.last}`.trim() : 'Unknown player'; };
export const teamOf = id => byId('teams', id)?.name || 'Unknown opponent';
export const team = () => S.data.settings.team || 'Moose';
export const seasonsNewest = () => [...S.data.seasons].sort((a, b) => (b.start || '').localeCompare(a.start || ''));
export const currentSeason = () => { const s = seasonsNewest(); return s.find(x => (x.start || '') <= today()) || s.at(-1); };
export const link = (route, id, text) => `<a href="#${route}-${esc(id)}">${esc(text)}</a>`;
export const player = id => link('player', id, nameOf(id));
export const POS = { F: 'Forward', D: 'Defense', G: 'Goalie' };
export const TYPES = { REG: 'Regular season', PLY: 'Playoff', EXH: 'Exhibition' };
export const STATUS = { SCHD: 'Scheduled', FNL: 'Final', PPD: 'Postponed', CNCL: 'Cancelled' };

export function resultTag(g, long) {
  const o = outcome(g);
  if (!o) return `<span class="tag">${g.status === 'SCHD' ? (g.date < today() ? 'No result yet' : time(g.time) || 'Time TBD') : STATUS[g.status]}</span>`;
  const short = { W: 'W', L: 'L', T: 'T', OTW: 'W OT', OTL: 'L OT', SOW: 'W SO', SOL: 'L SO' };
  return `<span class="tag ${isWin(o) ? 'w' : o === 'T' ? '' : 'l'}">${long ? OUTCOMES[o] : short[o]}</span>`;
}
export const watchUrl = id => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
export function gameRow(g, href = `#game-${g.id}`) {
  const extra = [g.type !== 'REG' ? TYPES[g.type] : '', g.rink].filter(Boolean).join(', ');
  const row = `<a class="game" href="${esc(href)}"><span class="d">${shortDate(g.date)}<small>${weekday(g.date).slice(0, 3)}</small></span>
    <span class="opp">${esc(teamOf(g.opp))}${extra ? `<small>${esc(extra)}</small>` : ''}</span>
    <span class="res">${outcome(g) ? `<span>${+g.us}–${+g.them}</span>` : ''}${resultTag(g)}</span></a>`;
  const v = g.videos || [];
  return v.length ? `<div class="withvid">${row}<p>${v.map((id, i) => `<a href="${watchUrl(id)}" target="_blank" rel="noopener"><span aria-hidden="true">▶</span> Watch highlights${v.length > 1 ? ` ${i + 1}` : ''}<span class="sr"> vs ${esc(teamOf(g.opp))}, ${shortDate(g.date)}, on YouTube</span></a>`).join('')}</p></div>` : row;
}
export const figures = list => `<dl class="figs">${list.filter(Boolean).map(([v, k]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
export const head = (title, sub = '') => `<div class="head"><h1>${esc(title)}</h1>${sub ? `<p class="note">${sub}</p>` : ''}</div>`;
export const options = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('');
export const seasonSelect = (cur, all) => `<label class="f pick">Season<select data-change="season">${options([...(all ? [['all', 'All seasons']] : []), ...seasonsNewest().map(s => [s.id, s.name])], cur)}</select></label>`;

// Sortable tables. cols: {k, label, val(row), html(row), num, asc, strong}
const tables = {}, sorts = {};
export function table(id, cols, rows, sort) {
  tables[id] = { cols, rows }; sorts[id] ||= sort;
  if (!cols.some(c => c.k === sorts[id].k)) sorts[id] = sort;
  return `<div class="scroll" id="t-${id}">${draw(id)}</div>`;
}
function draw(id) {
  const { cols, rows } = tables[id], s = sorts[id], c = cols.find(x => x.k === s.k), val = c.val || (r => r[c.k]);
  const sorted = [...rows].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x === null || y === null) return (x === null) - (y === null);   // blanks last either way
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * (s.desc ? -1 : 1);
  });
  return `<table><thead><tr>${cols.map(k => `<th class="${k.num ? 'r' : ''}"${k.k === s.k ? ` aria-sort="${s.desc ? 'descending' : 'ascending'}"` : ''}><button data-sort="${id}" data-k="${k.k}"${k.title ? ` title="${esc(k.title)}"` : ''}>${esc(k.label)}</button></th>`).join('')}</tr></thead>
    <tbody>${sorted.map(r => `<tr>${cols.map(k => `<td class="${k.num ? 'r' : ''}${k.strong ? ' strong' : ''}">${k.html ? k.html(r) : esc((k.val || (x => x[k.k]))(r))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sort]'); if (!b) return;
  const { sort: id, k } = b.dataset, c = tables[id].cols.find(x => x.k === k), cur = sorts[id];
  sorts[id] = { k, desc: cur.k === k ? !cur.desc : !!c.num && !c.asc };
  $(`#t-${id}`).innerHTML = draw(id); $(`#t-${id} [data-k="${k}"]`).focus();
});
