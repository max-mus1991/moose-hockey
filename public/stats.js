// All numbers on the site are worked out here from the saved games.
// Pure functions only: no page code, so `npm test` can check them.

export const n = v => Number(v) || 0;
const has = v => v !== null && v !== undefined && v !== '';

export const emptyData = () => ({
  version: 1,
  settings: { team: 'Moose', tagline: '', gameMinutes: 45, funStat: '' },
  seasons: [], players: [], teams: [], games: [],
});

export const OUTCOMES = { W: 'Win', L: 'Loss', T: 'Tie', OTW: 'Overtime win', OTL: 'Overtime loss', SOW: 'Shootout win', SOL: 'Shootout loss' };

// W, L, T, OTW, OTL, SOW, SOL, or null when there is no final score.
export function outcome(g) {
  if (g.status !== 'FNL' || !has(g.us) || !has(g.them)) return null;
  const us = +g.us, them = +g.them;
  if (us === them) return 'T';
  const r = us > them ? 'W' : 'L';
  return g.end === 'OT' ? 'OT' + r : g.end === 'SO' ? 'SO' + r : r;
}
export const isWin = o => !!o && o.endsWith('W');
export const isLoss = o => !!o && o.endsWith('L');

export const byDate = (a, b) => `${a.date} ${a.time || ''} ${a.id}`.localeCompare(`${b.date} ${b.time || ''} ${b.id}`);
export const finals = games => games.filter(outcome).sort(byDate);

export function record(games) {
  const r = { w: 0, l: 0, t: 0, gp: 0, gf: 0, ga: 0 };
  for (const g of games) {
    const o = outcome(g);
    if (!o) continue;
    r.gp++; r.gf += +g.us; r.ga += +g.them;
    if (o === 'T') r.t++; else if (isWin(o)) r.w++; else r.l++;
  }
  return r;
}
export const recText = r => `${r.w}–${r.l}${r.t ? `–${r.t}` : ''}`;

// The goalie of record takes the game's outcome. With one goalie it is always them.
export function goalieOfRecord(g) {
  const gs = (g.lines || []).filter(l => l.role === 'G');
  return gs.length === 1 ? gs[0] : gs.find(l => l.gor) || null;
}

const SK = ['G', 'A', 'PPG', 'SHG', 'GWG', 'PIM', 'FUN'];
const GK = ['MIN', 'GA', 'SA', 'G', 'A', 'PIM', 'FUN'];

export function aggregate(games) {
  const sk = {}, gk = {};
  for (const g of games) {
    const o = outcome(g);
    if (!o) continue;
    const rec = goalieOfRecord(g), goalies = (g.lines || []).filter(l => l.role === 'G').length;
    for (const l of g.lines || []) {
      if (l.role === 'G') {
        const a = gk[l.p] ||= { p: l.p, GP: 0, W: 0, L: 0, T: 0, SO: 0, MIN: 0, GA: 0, SA: 0, SAGA: 0, G: 0, A: 0, PIM: 0, FUN: 0 };
        a.GP++;
        for (const k of GK) a[k] += n(l[k]);
        if (has(l.SA)) a.SAGA += n(l.GA);            // save % only uses games where shots were counted
        if (rec === l) {
          if (o === 'T') a.T++; else if (isWin(o)) a.W++; else a.L++;
          if (+g.them === 0 && goalies === 1) a.SO++;
        }
      } else {
        const a = sk[l.p] ||= { p: l.p, GP: 0, G: 0, A: 0, PTS: 0, PPG: 0, SHG: 0, GWG: 0, PIM: 0, FUN: 0 };
        a.GP++;
        for (const k of SK) a[k] += n(l[k]);
        a.PTS = a.G + a.A;
      }
    }
  }
  return { sk: Object.values(sk), gk: Object.values(gk) };
}
export const gaa = (a, minutes) => a.MIN ? a.GA * minutes / a.MIN : null;
export const svPct = a => a.SA ? (a.SA - a.SAGA) / a.SA : null;

// Ranks with ties sharing a place (1, 2, 2, 4). Keeps everyone tied with the last place shown.
export function ranked(rows, value, { limit = 10, asc = false, keep = v => v > 0 } = {}) {
  const list = rows.map(row => ({ row, v: value(row) })).filter(x => x.v !== null && keep(x.v))
    .sort((a, b) => (asc ? a.v - b.v : b.v - a.v));
  let rank = 0;
  list.forEach((x, i) => { if (!i || x.v !== list[i - 1].v) rank = i + 1; x.rank = rank; });
  return list.filter(x => x.rank <= limit);
}

export function honors(g, l) {
  const out = [];
  if (!outcome(g)) return out;
  if (l.role === 'G') {
    if (+g.them === 0 && (g.lines || []).filter(x => x.role === 'G').length === 1) out.push('Shutout');
    return out;
  }
  if (n(l.G) >= 3) out.push('Hat trick');
  if (n(l.G) + n(l.A) >= 4) out.push('4+ points');
  return out;
}

export function longest(games, test) {
  let best = { n: 0 }, cur = { n: 0 };
  for (const g of finals(games)) {
    cur = test(outcome(g)) ? { n: cur.n + 1, from: cur.from || g, to: g } : { n: 0 };
    if (cur.n > best.n) best = cur;
  }
  return best;
}
export function currentStreak(games) {
  const f = finals(games);
  if (!f.length) return null;
  const kind = o => o === 'T' ? 'T' : isWin(o) ? 'W' : 'L', k = kind(outcome(f.at(-1)));
  let c = 0;
  for (let i = f.length - 1; i >= 0 && kind(outcome(f[i])) === k; i--) c++;
  return { kind: k, n: c };
}
export function pointStreaks(games) {
  const cur = {}, best = {};
  for (const g of finals(games)) for (const l of g.lines || []) {
    if (l.role === 'G') continue;
    cur[l.p] = n(l.G) + n(l.A) > 0 ? { p: l.p, n: (cur[l.p]?.n || 0) + 1, from: cur[l.p]?.from || g, to: g } : null;
    if (cur[l.p] && cur[l.p].n > (best[l.p]?.n || 0)) best[l.p] = cur[l.p];
  }
  return Object.values(best);
}

const MARKS = {
  GP: [25, 50, 100, 150, 200, 300, 400, 500],
  G: [10, 25, 50, 100, 150, 200, 300],
  A: [10, 25, 50, 100, 150, 200, 300],
  PTS: [25, 50, 100, 150, 200, 300, 400, 500],
  W: [10, 25, 50, 75, 100, 150],
};
export const MARK_NAME = { GP: 'games', G: 'goals', A: 'assists', PTS: 'points', W: 'goalie wins' };
export function milestones(games) {
  const tot = {}, reached = [];
  for (const g of finals(games)) {
    const rec = goalieOfRecord(g), win = isWin(outcome(g));
    for (const l of g.lines || []) {
      const t = tot[l.p] ||= { GP: 0, G: 0, A: 0, PTS: 0, W: 0 }, was = { ...t };
      t.GP++; t.G += n(l.G); t.A += n(l.A); t.PTS = t.G + t.A;
      if (win && rec === l) t.W++;
      for (const k in MARKS) for (const m of MARKS[k]) if (was[k] < m && t[k] >= m) reached.push({ p: l.p, k, m, g });
    }
  }
  return { tot, reached };
}
export function nextMilestones(games, activeIds) {
  const { tot } = milestones(games), out = [];
  for (const p of activeIds) for (const k in MARKS) {
    const have = tot[p]?.[k] || 0, m = MARKS[k].find(x => x > have);
    if (m && have && m - have <= Math.max(3, m * 0.1)) out.push({ p, k, m, need: m - have });
  }
  return out.sort((a, b) => a.need - b.need || b.m - a.m);
}

// Things worth a second look before saving a result.
export function checkGame(g, nameOf = id => id) {
  const stop = [], warn = [];
  if (!g.season) stop.push('Pick a season.');
  if (!g.date) stop.push('Enter the date.');
  if (!g.opp) stop.push('Pick an opponent.');
  if (g.status !== 'FNL') return { stop, warn };
  if (!has(g.us) || !has(g.them)) stop.push('A final game needs both scores.');
  else {
    if (g.end !== 'REG' && +g.us === +g.them) stop.push('A game decided in overtime or a shootout can’t be tied.');
    if (g.end === 'SO' && Math.abs(g.us - g.them) > 1) stop.push('A shootout is won by one goal.');
    const lines = g.lines || [], goalies = lines.filter(l => l.role === 'G');
    if (!lines.length) warn.push('No lineup yet, so nobody gets stats for this game.');
    else {
      const goals = lines.reduce((s, l) => s + n(l.G), 0), assists = lines.reduce((s, l) => s + n(l.A), 0);
      const team = +g.us - (g.end === 'SO' && +g.us > +g.them ? 1 : 0), against = +g.them - (g.end === 'SO' && +g.them > +g.us ? 1 : 0);
      if (goals !== team) warn.push(`Player goals add up to ${goals}, but the team scored ${team}${g.end === 'SO' ? ' before the shootout' : ''}.`);
      if (assists > team * 2) warn.push(`${assists} assists is more than two per goal.`);
      if (!goalies.length) warn.push('No goalie in the lineup.');
      else {
        const ga = goalies.reduce((s, l) => s + n(l.GA), 0);
        if (ga > against) warn.push(`Goalies have ${ga} goals against, but the opponent scored ${against}.`);
        else if (ga < against) warn.push(`Goalies have ${ga} goals against for ${against} scored. Fine if the rest were empty-net goals.`);
      }
      if (goalies.length > 1 && goalies.filter(l => l.gor).length !== 1) stop.push('Two goalies played. Pick the one who gets the decision.');
      for (const l of lines) if (l.role !== 'G' && n(l.PPG) + n(l.SHG) > n(l.G)) stop.push(`${nameOf(l.p)} has more power play and short-handed goals than goals.`);
      for (const l of goalies) if (has(l.SA) && n(l.SA) < n(l.GA)) stop.push(`${nameOf(l.p)} has more goals against than shots.`);
      if (lines.reduce((s, l) => s + n(l.GWG), 0) > 1) stop.push('Only one player can have the game-winning goal.');
    }
  }
  return { stop, warn };
}

// The video id from any YouTube link (watch, youtu.be, shorts, live, embed), or '' if it isn't one.
export function youtubeId(link) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : 'https://' + link.trim()); } catch { return ''; }
  const host = u.hostname.replace(/^(www|m|music)\./, ''), parts = u.pathname.split('/').filter(Boolean);
  const id = host === 'youtu.be' ? parts[0] : !['youtube.com', 'youtube-nocookie.com'].includes(host) ? '' : ['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] : u.searchParams.get('v');
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}
export const parseVideos = text => { const links = text.split(/\s+/).filter(Boolean), ids = links.map(youtubeId); return { ids: [...new Set(ids.filter(Boolean))], bad: links.filter((_, i) => !ids[i]) }; };

// Reads pasted lines of: date, time, opponent, rink, type
export function parseSchedule(text) {
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || /^\s*date\b/i.test(raw)) continue;
    const c = (raw.includes('\t') ? raw.split('\t') : raw.split(',')).map(x => x.trim().replace(/^"|"$/g, ''));
    const date = parseDate(c[0]), time = parseTime(c[1]), opp = c[2] || '';
    const problem = !date ? 'Date not understood' : time === null ? 'Time not understood' : !opp ? 'No opponent' : '';
    rows.push({ raw, date, time: time || '', opp, rink: c[3] || '', type: /play|semi|final/i.test(c[4] || '') ? 'PLY' : /pre|exh/i.test(c[4] || '') ? 'EXH' : 'REG', problem });
  }
  return rows;
}
function parseDate(s = '') {
  let m, y, mo, d;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [, y, mo, d] = m;
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) { [, mo, d, y] = m; if (y.length === 2) y = '20' + y; }
  else return '';
  const t = new Date(Date.UTC(+y, mo - 1, +d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === +d ? t.toISOString().slice(0, 10) : '';
}
function parseTime(s = '') {
  if (!s) return '';
  const m = s.toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return null;
  let h = +m[1]; const mi = +(m[2] || 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = h % 12 + (m[3][0] === 'p' ? 12 : 0); }
  return h > 23 || mi > 59 ? null : `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}
