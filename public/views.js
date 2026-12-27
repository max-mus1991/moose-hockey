// Public pages. Each function returns the HTML for one page.
import * as X from './stats.js';
import { S } from './store.js';
import { esc, plural, today, longDate, shortDate, weekday, time, byId, nameOf, teamOf, team, seasonsNewest, currentSeason, link, player, POS, TYPES, resultTag, gameRow, figures, head, options, seasonSelect, table, watchUrl } from './ui.js';

export const V = { season: null, scope: 'ALL', kind: 'S', q: '', board: 'skaters' };
const page = (...parts) => `<div class="wrap page">${parts.filter(Boolean).join('')}</div>`;
const none = text => `<p class="note">${text}</p>`;
const missing = (what, route) => page(head(`${what} not found`), `<p><a href="#${route}">Go back</a></p>`);
const counted = () => S.data.games.filter(g => g.type !== 'EXH');      // exhibition games never count
const inSeason = id => counted().filter(g => id === 'all' || g.season === id);
const pickSeason = all => { if (!(all && V.season === 'all') && !byId('seasons', V.season)) V.season = all && !S.data.seasons.length ? 'all' : currentSeason()?.id; return V.season; };
const dec = (v, d = 2) => v === null ? '–' : v.toFixed(d);
const pct = v => v === null ? '–' : v.toFixed(3).replace(/^0/, '');
const mins = () => X.n(S.data.settings.gameMinutes) || 45;
const fun = () => S.data.settings.funStat;

const skCols = () => [
  { k: 'GP', label: 'GP', num: 1 }, { k: 'G', label: 'G', num: 1 }, { k: 'A', label: 'A', num: 1 }, { k: 'PTS', label: 'Pts', num: 1, strong: 1 },
  { k: 'PG', label: 'Pts/GP', num: 1, val: r => r.PTS / r.GP, html: r => dec(r.PTS / r.GP) },
  { k: 'PPG', label: 'PPG', num: 1, title: 'Power play goals' }, { k: 'SHG', label: 'SHG', num: 1, title: 'Short-handed goals' }, { k: 'GWG', label: 'GWG', num: 1, title: 'Game-winning goals' }, { k: 'PIM', label: 'PIM', num: 1, title: 'Penalty minutes' },
  ...(fun() ? [{ k: 'FUN', label: fun(), num: 1 }] : [])];
const gkCols = () => [
  { k: 'GP', label: 'GP', num: 1 }, { k: 'W', label: 'W', num: 1, strong: 1 }, { k: 'L', label: 'L', num: 1 }, { k: 'T', label: 'T', num: 1 }, { k: 'SO', label: 'SO', num: 1, title: 'Shutouts' }, { k: 'GA', label: 'GA', num: 1 },
  { k: 'GAA', label: 'GAA', num: 1, asc: 1, val: r => X.gaa(r, mins()), html: r => dec(X.gaa(r, mins())) }, { k: 'SV', label: 'SV%', num: 1, val: X.svPct, html: r => pct(X.svPct(r)) }, { k: 'MIN', label: 'Min', num: 1 },
  ...(fun() ? [{ k: 'FUN', label: fun(), num: 1 }] : [])];
const nameCol = { k: 'name', label: 'Player', val: r => nameOf(r.p), html: r => player(r.p) };
const leaders = (list, fmt = v => v) => list.length ? `<ol class="lead">${list.map(x => `<li><span class="rk">${x.rank}</span><span class="who">${x.html || player(x.row.p)}</span><b>${fmt(x.v)}</b></li>`).join('')}</ol>` : none('Nobody yet.');
const board = (title, list, fmt, sub) => `<section class="stack-y"><h2>${title}</h2>${sub ? none(sub) : ''}${leaders(list, fmt)}</section>`;

/* ---------- home ---------- */
// A palm: curved trunk, then fronds fanned around the top.
const palm = (x, h, lean) => {
  const y = 330 - h, tx = x + lean, r = h * .38;
  const frond = ([a, b]) => { const ex = tx + a * r, ey = y + b * r, mx = tx + a * r * .55; return `M${tx} ${y}Q${mx} ${y - r * .55 + b * r * .2} ${ex} ${ey}Q${mx} ${y - r * .12 + b * r * .35} ${tx} ${y}Z`; };
  return `<path fill="none" stroke="#13293b" stroke-width="${h * .06}" d="M${x} 332Q${x + lean * .15} ${330 - h * .55} ${tx} ${y}"/><path fill="#13293b" stroke="#13293b" stroke-width="2" stroke-linejoin="round" d="${[[-1, .35], [-.95, -.15], [-.5, .75], [.5, .75], [.95, -.15], [1, .35], [.25, -.6]].map(frond).join('')}"/>`;
};
const scene = `<svg viewBox="0 0 1600 440" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <circle cx="1300" cy="190" r="165" fill="#ffaa1d"/>
    <path fill="#3d8fb8" d="M0 330V296q180-34 380-8t420-10 380 8 420-12V330z"/>
    ${palm(1545, 190, -26)}${palm(860, 130, 20)}${palm(930, 92, -12)}${palm(330, 84, 12)}
    <path fill="#fff" d="M0 326h1600v114H0z"/><path fill="none" stroke="#a9d6ea" stroke-width="3" d="M60 366h330M520 392h260M900 404h300M700 350h150M1480 362h100"/>
    <ellipse cx="1320" cy="398" rx="150" ry="9" fill="#a9d6ea"/>
    <g fill="#13293b" transform="translate(112)"><path d="M1108 232c10-28 34-44 62-46 30-2 66 10 96 14 26 4 44 16 48 40 2 14 0 26-6 36l6 40-6 34 4 46h-14l-6-46 0-34-18-34c-26 8-62 8-88 0l-6 36 4 34-2 44h-14l-4-44-6-32-2-28-6 34-2 32-2 38h-14l0-40 2-42-6-46c-6-10-14-20-16-36z"/>
      <path d="M1150 196l-26-34c-10-10-30-8-42 0l-40 34c-10 8-12 20-4 26 8 8 20 6 28 0l18-8 10 34 8-26 20 22 24 6z"/>
      <path d="M1112 160l-10-18c-22 2-44-4-56-20l-12-34 14 12-2-28 16 22 4-30 14 28 12-30 4 34 16-26-2 38 10 20 4-22c6-18 20-28 34-34l-6 18 22-18-8 24 26-12-16 24 24 0-28 18c-14 12-28 18-42 20z"/>
      <path d="M1130 162l22-14-4 24zM1312 226l16 18-14 10z"/>
      <path stroke="#c4081f" stroke-width="6" stroke-linecap="round" d="M1100 176l38-2"/><path fill="#67b5d9" stroke="#c4081f" stroke-width="5" stroke-linejoin="round" d="M1072 176l32-3c4 14-2 25-13 26-12 1-19-9-19-23z"/><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" d="M1082 187l8-7"/></g></svg>`;

export function home() {
  const all = counted(), cur = currentSeason(), up = S.data.games.filter(g => g.status === 'SCHD' && g.date >= today()).sort(X.byDate), next = up[0];
  const done = X.finals(S.data.games), last = done.at(-1), season = cur ? inSeason(cur.id) : [], r = X.record(season), st = X.currentStreak(all);
  const title = next ? `${next.date === today() ? 'Tonight' : weekday(next.date)} vs ${teamOf(next.opp)}` : `${team()} hockey`;
  const info = next ? [longDate(next.date), time(next.time), next.rink].filter(Boolean).join(', ') : last ? 'No games on the schedule right now.' : 'The record book starts with the first game.';
  const top = X.ranked(X.aggregate(season).sk, a => a.PTS, { limit: 5 }), tot = X.record(all);
  const active = new Set((season.length ? season : all).flatMap(g => (g.lines || []).map(l => l.p))), ms = X.nextMilestones(all, active).slice(0, 5);
  return `<section class="hero">${scene}<div class="wrap"><h1>${esc(title)}</h1><p>${esc(info)}</p>${S.data.settings.tagline ? `<p>${esc(S.data.settings.tagline)}</p>` : ''}<p><a href="#schedule">Full schedule</a></p></div></section>` + page(
    !S.data.games.length ? `<section class="stack-y"><h2>Nothing here yet</h2><p>${S.admin ? 'Start in <a href="#admin">Admin</a>: add players, a season and an opponent, then your first game.' : 'Games, stats and records will show up here once they’re entered.'}</p></section>` : '',
    r.gp ? `<section class="stack-y"><h2>${esc(cur.name)}</h2>${figures([[X.recText(r), 'Record'], [r.gf, 'Goals for'], [r.ga, 'Goals against'], st && [`${st.n}${st.kind}`, 'Current streak']])}</section>` : '',
    done.length ? `<div class="cols"><section class="stack-y"><h2>Latest results</h2><div>${done.slice(-5).reverse().map(g => gameRow(g)).join('')}</div></section>
      <section class="stack-y"><h2>Points this season</h2>${leaders(top)}<p><a href="#stats">All stats</a></p></section></div>` : '',
    ms.length ? `<section class="stack-y"><h2>Milestones in reach</h2><ul class="plain">${ms.map(m => `<li><span>${player(m.p)} is <strong>${m.need}</strong> away from ${m.m} ${X.MARK_NAME[m.k]}</span></li>`).join('')}</ul></section>` : '',
    tot.gp ? `<section class="stack-y"><h2>All time</h2>${figures([[X.recText(tot), 'Record'], [tot.gp, 'Games'], [tot.gf.toLocaleString(), 'Goals scored'], [S.data.seasons.filter(s => /champion/i.test(s.finish || '')).length, 'Championships']])}</section>` : '');
}

/* ---------- schedule and games ---------- */
export function schedule() {
  const id = pickSeason(), gs = S.data.games.filter(g => g.season === id).sort(X.byDate), up = gs.filter(g => !X.outcome(g) && g.date >= today()), past = gs.filter(g => !up.includes(g)).reverse(), r = X.record(inSeason(id));
  if (!id) return page(head('Schedule'), none('No seasons yet.'));
  return page(head('Schedule'), `<div class="row between" style="align-items:end">${seasonSelect(id)}${up.length && !S.preview ? '<button class="btn alt" data-act="ics">Add to calendar</button>' : ''}</div>`,
    `<div class="cols">${up.length ? `<section class="stack-y"><h2>Coming up</h2><div>${up.map(g => gameRow(g)).join('')}</div></section>` : ''}
    <section class="stack-y"><h2>Results${r.gp ? ` <span class="note">${X.recText(r)}</span>` : ''}</h2>${past.length ? `<div>${past.map(g => gameRow(g)).join('')}</div>` : none('No results yet.')}</section></div>`);
}
export function calendarFile() {
  const e = v => String(v).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), z = (d, t) => d.replaceAll('-', '') + 'T' + t.replace(':', '') + '00';
  const games = S.data.games.filter(g => g.season === V.season && g.status === 'SCHD' && g.date >= today()).map(g => {
    const when = g.time ? [`DTSTART:${z(g.date, g.time)}`, 'DURATION:PT1H15M'] : [`DTSTART;VALUE=DATE:${g.date.replaceAll('-', '')}`];
    return ['BEGIN:VEVENT', `UID:${g.id}@moose-hockey`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, ...when, `SUMMARY:${e(`${team()} vs ${teamOf(g.opp)}`)}`, ...(g.rink ? [`LOCATION:${e(g.rink)}`] : []), 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Moose Hockey//EN', ...games, 'END:VCALENDAR', ''].join('\r\n');
}
export function game(id) {
  const g = byId('games', id); if (!g) return missing('Game', 'schedule');
  const o = X.outcome(g), sk = (g.lines || []).filter(l => l.role !== 'G').map(l => ({ ...l, PTS: X.n(l.G) + X.n(l.A) })), gk = (g.lines || []).filter(l => l.role === 'G'), rec = X.goalieOfRecord(g);
  const hon = (g.lines || []).flatMap(l => X.honors(g, l).map(h => [h, l.p])), ms = X.milestones(counted()).reached.filter(m => m.g.id === id);
  const no = { k: 'no', label: '#', num: 1, val: r => X.n(r.no), html: r => esc(r.no) }, z = k => ({ k, label: k, num: 1, val: r => X.n(r[k]) });
  const used = ['PPG', 'SHG', 'GWG', 'PIM'].filter(k => sk.some(l => X.n(l[k]))), ate = fun() && (g.lines || []).some(l => X.n(l.FUN));
  const funCol = { k: 'FUN', label: fun(), num: 1, val: r => X.n(r.FUN) };
  return page(`<div class="head"><p><a href="#schedule">Schedule</a></p><h1>${esc(`${team()} vs ${teamOf(g.opp)}`)}</h1><p class="note">${esc([`${weekday(g.date)}, ${longDate(g.date)}`, time(g.time), g.rink, TYPES[g.type]].filter(Boolean).join(', '))}${g.type === 'EXH' ? ' (doesn’t count in stats)' : ''}</p></div>`,
    o ? `<div class="score"><div><b>${+g.us}</b>${esc(team())}</div><div><b>${+g.them}</b>${esc(teamOf(g.opp))}</div><div>${resultTag(g, true)}</div></div>` : `<p>${resultTag(g)}</p>`,
    (g.videos || []).length ? `<section class="stack-y"><h2>Highlights</h2><div class="videos">${g.videos.map((v, i) => `<div>${S.preview ? '' : `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}" title="${esc(`Highlights${g.videos.length > 1 ? ` ${i + 1}` : ''}: ${team()} vs ${teamOf(g.opp)}`)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`}<p><a href="${watchUrl(v)}" target="_blank" rel="noopener">Watch on YouTube</a></p></div>`).join('')}</div></section>` : '',
    hon.length + ms.length ? `<section class="stack-y"><h2>Of note</h2><ul class="plain">${hon.map(([h, p]) => `<li><span class="tag key">${h}</span> ${player(p)}</li>`).join('')}${ms.map(m => `<li><span class="tag key">${m.m} ${X.MARK_NAME[m.k]}</span> ${player(m.p)}</li>`).join('')}</ul></section>` : '',
    o && sk.length ? `<section class="stack-y"><h2>Skaters</h2>${table('bx', [nameCol, no, z('G'), z('A'), { k: 'PTS', label: 'Pts', num: 1, strong: 1 }, ...used.map(z), ...(ate ? [funCol] : [])], sk, { k: 'PTS', desc: true })}</section>` : '',
    o && gk.length ? `<section class="stack-y"><h2>Goalies</h2>${table('bg', [nameCol, no, { k: 'dec', label: 'Decision', val: r => r.p === rec?.p ? X.OUTCOMES[o] : '–' }, z('MIN'), z('GA'), { k: 'SA', label: 'Shots', num: 1, val: r => r.SA ?? '–' }, ...(ate ? [funCol] : [])], gk, { k: 'MIN', desc: true })}</section>` : '',
    o && !(g.lines || []).length ? none('No box score was entered for this game.') : '',
    g.notes ? `<section class="stack-y"><h2>Notes</h2><p>${esc(g.notes).replace(/\n/g, '<br>')}</p></section>` : '',
    S.admin ? `<p><a class="btn alt" href="#admin-game-${esc(id)}">${o ? 'Edit game' : 'Enter result'}</a></p>` : '');
}

/* ---------- seasons and roster ---------- */
export function seasons() {
  const rows = seasonsNewest().map(s => ({ s, r: X.record(inSeason(s.id)), pl: X.record(inSeason(s.id).filter(g => g.type === 'PLY')) }));
  const champ = rows.filter(x => /champion/i.test(x.s.finish || ''));
  if (!rows.length) return page(head('Seasons'), none('No seasons yet.'));
  return page(head('Seasons', champ.length ? `Champions in ${esc(champ.map(x => x.s.name).join(', '))}` : ''), table('se', [
    { k: 'n', label: 'Season', val: x => x.s.start || '', html: x => link('season', x.s.id, x.s.name) }, { k: 'GP', label: 'GP', num: 1, val: x => x.r.gp }, { k: 'R', label: 'Record', strong: 1, val: x => x.r.gp ? x.r.w / x.r.gp : -1, html: x => X.recText(x.r) },
    { k: 'gf', label: 'GF', num: 1, val: x => x.r.gf }, { k: 'ga', label: 'GA', num: 1, val: x => x.r.ga }, { k: 'd', label: 'Diff', num: 1, val: x => x.r.gf - x.r.ga, html: x => { const d = x.r.gf - x.r.ga; return d > 0 ? `+${d}` : String(d).replace('-', '−'); } },
    { k: 'p', label: 'Playoffs', val: x => x.pl.gp ? x.pl.w : -1, html: x => x.pl.gp ? X.recText(x.pl) : '–' }, { k: 'f', label: 'Finish', val: x => x.s.finish || '' }], rows, { k: 'n', desc: true }));
}
export function season(id) { if (!byId('seasons', id)) return missing('Season', 'seasons'); V.season = id; return roster(); }
export function roster() {
  const id = pickSeason(), s = byId('seasons', id); if (!s) return page(head('Roster'), none('No seasons yet.'));
  const gs = inSeason(id), a = X.aggregate(gs), r = X.record(gs), list = s.roster || {}, ids = new Set([...Object.keys(list), ...gs.filter(X.outcome).flatMap(g => (g.lines || []).map(l => l.p))]);
  const people = [...ids].map(i => byId('players', i)).filter(Boolean).map(p => { const k = a.sk.find(x => x.p === p.id), g = a.gk.find(x => x.p === p.id); return { p: p.id, no: p.no, pos: p.pos, type: list[p.id] === 'FT' ? 'Full time' : 'Sub', GP: (k?.GP || 0) + (g?.GP || 0), PTS: (k?.PTS || 0) + (g ? g.G + g.A : 0) }; });
  return page(head(s.name, [r.gp ? `${X.recText(r)} in ${plural(r.gp, 'game')}` : '', esc(s.finish || '')].filter(Boolean).join('. ')), seasonSelect(id), people.length ? table('ro', [nameCol, { k: 'no', label: '#', num: 1, asc: 1, val: x => X.n(x.no), html: x => esc(x.no) }, { k: 'pos', label: 'Position', val: x => POS[x.pos] }, { k: 'type', label: 'Roster' }, { k: 'GP', label: 'GP', num: 1 }, { k: 'PTS', label: 'Pts', num: 1, strong: 1 }], people, { k: 'PTS', desc: true }) : none('Nobody is on this roster yet.'),
    `<p><a href="#schedule">Games this season</a></p>`);
}

/* ---------- stats and leaders ---------- */
const pressed = (act, list, cur) => `<div class="tabs">${list.map(([v, l]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
export function statsTable() {
  const a = X.aggregate(inSeason(V.season).filter(g => V.scope === 'ALL' || g.type === V.scope)), q = V.q.trim().toLowerCase(), rows = (V.kind === 'G' ? a.gk : a.sk).filter(r => nameOf(r.p).toLowerCase().includes(q));
  if (!rows.length) return none(q ? 'No one matches that name.' : 'No stats for this selection yet.');
  return V.kind === 'G' ? table('gk', [nameCol, ...gkCols()], rows, { k: 'W', desc: true }) : table('sk', [nameCol, ...skCols()], rows, { k: 'PTS', desc: true });
}
export function stats() {
  pickSeason(true);
  return page(head('Stats'), pressed('kind', [['S', 'Skaters'], ['G', 'Goalies']], V.kind), `<div class="form">${seasonSelect(V.season, true)}<label class="f pick">Games<select data-change="scope">${options([['ALL', 'All games'], ['REG', 'Regular season'], ['PLY', 'Playoffs']], V.scope)}</select></label><label class="f pick">Find a player<input type="search" id="q" data-input="q" value="${esc(V.q)}" autocomplete="off"></label></div>`,
    `<div id="stats-table">${statsTable()}</div>`, V.kind === 'G' ? none(`GAA is goals against per ${mins()} minutes. SV% only counts games where shots were tracked.`) : '');
}
export function leadersPage() {
  const all = counted(), a = X.aggregate(all), min = Math.min(20, Math.max(5, Math.floor(X.finals(all).length / 4)));
  const per = k => ({ keep: v => v > 0 }), q = r => r.GP >= min, sub = `At least ${min} games`;
  let body = '';
  if (V.board === 'skaters') body = `<div class="cols">${[['Points', 'PTS'], ['Goals', 'G'], ['Assists', 'A'], ['Games', 'GP'], ['Penalty minutes', 'PIM'], ...(fun() ? [[esc(fun()), 'FUN']] : [])].map(([t, k]) => board(t, X.ranked(a.sk, r => r[k]))).join('')}${board('Points per game', X.ranked(a.sk.filter(q), r => r.PTS / r.GP, per()), v => dec(v), sub)}</div>`;
  if (V.board === 'goalies') body = `<div class="cols">${board('Wins', X.ranked(a.gk, r => r.W))}${board('Shutouts', X.ranked(a.gk, r => r.SO))}${board('Goals against average', X.ranked(a.gk.filter(r => r.GP >= 5), r => X.gaa(r, mins()), { asc: true, keep: () => true }), v => dec(v), 'At least 5 games, lowest first')}${board('Save percentage', X.ranked(a.gk.filter(r => r.GP >= 5), X.svPct), pct, 'At least 5 games')}</div>`;
  if (V.board === 'records') {
    const done = X.finals(all), lines = done.flatMap(g => (g.lines || []).filter(l => l.role !== 'G').map(l => ({ p: l.p, g, l })));
    const where = g => `<a href="#game-${esc(g.id)}">${shortDate(g.date)}, ${g.date.slice(0, 4)}</a>`, tag = list => list.map(x => ({ ...x, html: `${x.row.p ? player(x.row.p) + ' ' : ''}<span class="note">vs ${esc(teamOf(x.row.g.opp))}, ${where(x.row.g)}</span>` }));
    const seas = S.data.seasons.flatMap(s => X.aggregate(inSeason(s.id)).sk.map(r => ({ ...r, s }))), tagS = list => list.map(x => ({ ...x, html: `${player(x.row.p)} <span class="note">${esc(x.row.s.name)}</span>` }));
    const run = r => r.n ? `<p class="note">${longDate(r.from.date)} to ${longDate(r.to.date)}</p>` : '', win = X.longest(all, X.isWin), un = X.longest(all, o => !X.isLoss(o));
    const five = (rows, f) => X.ranked(rows, f, { limit: 3 }).slice(0, 8), ps = X.ranked(X.pointStreaks(all), r => r.n, { limit: 3 }).slice(0, 8);
    body = `<section class="stack-y"><h2>Team streaks</h2>${figures([[win.n, 'Longest winning streak'], [un.n, 'Longest unbeaten streak']])}${run(win)}</section>
    <div class="cols">${board('Points in a game', tag(five(lines, x => X.n(x.l.G) + X.n(x.l.A))))}${board('Goals in a game', tag(five(lines, x => X.n(x.l.G))))}${board('Biggest wins', tag(five(done.map(g => ({ g })), x => x.g.us - x.g.them)), v => `+${v}`)}${board('Points in a season', tagS(five(seas, r => r.PTS)))}${board('Goals in a season', tagS(five(seas, r => r.G)))}${board('Point streaks', ps, v => plural(v, 'game'))}</div>`;
  }
  if (V.board === 'milestones') {
    const m = X.milestones(all), recent = m.reached.slice(-20).reverse(), act = X.nextMilestones(all, S.data.players.filter(p => p.active !== false).map(p => p.id));
    body = `<div class="cols"><section class="stack-y"><h2>In reach</h2>${act.length ? `<ul class="plain">${act.map(x => `<li><span>${player(x.p)} is <strong>${x.need}</strong> away from ${x.m} ${X.MARK_NAME[x.k]}</span></li>`).join('')}</ul>` : none('Nobody is close right now.')}</section>
    <section class="stack-y"><h2>Recently reached</h2>${recent.length ? `<ul class="plain">${recent.map(x => `<li><span>${player(x.p)}: ${x.m} ${X.MARK_NAME[x.k]} <span class="note"><a href="#game-${esc(x.g.id)}">${longDate(x.g.date)}</a></span></span></li>`).join('')}</ul>` : none('None yet.')}</section></div>`;
  }
  return page(head('Leaders and records', 'All seasons, regular season and playoffs.'), pressed('board', [['skaters', 'Skaters'], ['goalies', 'Goalies'], ['records', 'Records'], ['milestones', 'Milestones']], V.board), body);
}

/* ---------- players ---------- */
export function playersTable() {
  const a = X.aggregate(counted()), last = {}; X.finals(counted()).forEach(g => (g.lines || []).forEach(l => last[l.p] = g.date));
  const q = V.q.trim().toLowerCase(), rows = S.data.players.filter(p => `${p.first} ${p.last}`.toLowerCase().includes(q)).map(p => { const s = a.sk.find(x => x.p === p.id), g = a.gk.find(x => x.p === p.id); return { p: p.id, no: p.no, pos: p.pos, GP: (s?.GP || 0) + (g?.GP || 0), PTS: (s?.PTS || 0) + (g ? g.G + g.A : 0), last: last[p.id] || null }; });
  return rows.length ? table('pl', [nameCol, { k: 'no', label: '#', num: 1, asc: 1, val: x => X.n(x.no), html: x => esc(x.no) }, { k: 'pos', label: 'Position', val: x => POS[x.pos] }, { k: 'GP', label: 'GP', num: 1 }, { k: 'PTS', label: 'Pts', num: 1, strong: 1 }, { k: 'last', label: 'Last game', html: x => longDate(x.last) || '–' }], rows, { k: 'name' }) : none('No players found.');
}
export const players = () => page(head('Players', `<a href="#compare">Compare two players</a>`), `<label class="f pick">Find a player<input type="search" id="q" data-input="q" value="${esc(V.q)}" autocomplete="off"></label>`, `<div id="players-table">${playersTable()}</div>`);

export function playerPage(id) {
  const p = byId('players', id); if (!p) return missing('Player', 'players');
  const all = counted(), a = X.aggregate(all), sk = a.sk.find(r => r.p === id), gk = a.gk.find(r => r.p === id), played = X.finals(all).filter(g => (g.lines || []).some(l => l.p === id));
  const seasonCol = { k: 'n', label: 'Season', val: r => r.s.start || '', html: r => link('season', r.s.id, r.s.name) }, per = kind => S.data.seasons.flatMap(s => { const r = X.aggregate(inSeason(s.id))[kind].find(x => x.p === id); return r ? [{ ...r, s }] : []; });
  const hon = {}; played.forEach(g => g.lines.filter(l => l.p === id).forEach(l => X.honors(g, l).forEach(h => hon[h] = (hon[h] || 0) + 1)));
  const rank = k => { const x = X.ranked(a.sk, r => r[k], { limit: 1e9 }).find(r => r.row.p === id); return x ? `, #${x.rank} all time` : ''; };
  const log = played.map(g => ({ g, l: g.lines.find(l => l.p === id) })), z = k => ({ k, label: k, num: 1, val: r => r.l.role === 'G' && (k === 'G' || k === 'A') && !r.l[k] ? 0 : X.n(r.l[k]) });
  return page(head(`${p.first} ${p.last}`.trim(), esc([p.no && `#${p.no}`, POS[p.pos], p.shoots && `${p.pos === 'G' ? 'Catches' : 'Shoots'} ${p.shoots === 'L' ? 'left' : 'right'}`, p.hometown].filter(Boolean).join(', '))),
    sk || gk ? figures([[played.length, 'Games'], sk && [sk.G, 'Goals' + rank('G')], sk && [sk.A, 'Assists' + rank('A')], sk && [sk.PTS, 'Points' + rank('PTS')], gk && [X.recText({ w: gk.W, l: gk.L, t: gk.T }), 'Goalie record'], gk && [dec(X.gaa(gk, mins())), 'Goals against average'], gk && gk.SO && [gk.SO, 'Shutouts']]) : none('No games yet.'),
    Object.keys(hon).length ? `<p class="row">${Object.entries(hon).map(([h, c]) => `<span class="tag key">${h} × ${c}</span>`).join('')}</p>` : '',
    sk ? `<section class="stack-y"><h2>${gk ? 'As a skater' : 'By season'}</h2>${table('ps', [seasonCol, ...skCols()], per('sk'), { k: 'n', desc: true })}</section>` : '', gk ? `<section class="stack-y"><h2>In goal</h2>${table('pg', [seasonCol, ...gkCols()], per('gk'), { k: 'n', desc: true })}</section>` : '',
    log.length ? `<section class="stack-y"><h2>Game log</h2>${table('lg', [{ k: 'd', label: 'Date', val: r => r.g.date, html: r => link('game', r.g.id, longDate(r.g.date)) }, { k: 'o', label: 'Opponent', val: r => teamOf(r.g.opp) }, { k: 'r', label: 'Result', val: r => X.outcome(r.g), html: r => `${resultTag(r.g)} ${+r.g.us}–${+r.g.them}` }, ...(sk ? [z('G'), z('A'), z('PIM')] : []), ...(gk ? [z('GA')] : [])], log, { k: 'd', desc: true })}</section>` : '',
    `<p class="row"><a href="#compare-${esc(id)}">Compare with another player</a>${S.admin ? `<a href="#admin-player-${esc(id)}">Edit player</a>` : ''}</p>`);
}
export function compare(arg = '') {
  const [a, b] = arg.split('~').map(x => byId('players', x) ? x : ''), list = [['', 'Pick a player'], ...S.data.players.map(p => [p.id, nameOf(p.id)]).sort((x, y) => x[1].localeCompare(y[1]))], ag = X.aggregate(counted());
  const pick = `<div class="form"><label class="f">First player<select id="ca" data-change="compare">${options(list, a)}</select></label><label class="f">Second player<select id="cb" data-change="compare">${options(list, b)}</select></label></div>`;
  if (!a || !b || a === b) return page(head('Compare players'), pick, none('Pick two different players.'));
  const get = id => ({ s: ag.sk.find(r => r.p === id), g: ag.gk.find(r => r.p === id) }), A = get(a), B = get(b), rows = [];
  const add = (label, f, fmt = v => v, low) => { const x = f(A), y = f(B), best = (p, q) => p !== null && q !== null && p !== q && (low ? p < q : p > q); rows.push(`<tr><td class="${best(x, y) ? 'best' : ''}">${x === null ? '–' : fmt(x)}</td><th scope="row">${label}</th><td class="${best(y, x) ? 'best' : ''}">${y === null ? '–' : fmt(y)}</td></tr>`); };
  add('Games', r => (r.s?.GP || 0) + (r.g?.GP || 0));
  if (A.s || B.s) { for (const [l, k] of [['Goals', 'G'], ['Assists', 'A'], ['Points', 'PTS']]) add(l, r => r.s?.[k] ?? null); add('Points per game', r => r.s ? r.s.PTS / r.s.GP : null, dec); add('Game-winning goals', r => r.s?.GWG ?? null); add('Penalty minutes', r => r.s?.PIM ?? null, v => v, true); }
  if (A.g || B.g) { add('Goalie wins', r => r.g?.W ?? null); add('Shutouts', r => r.g?.SO ?? null); add('Goals against average', r => r.g ? X.gaa(r.g, mins()) : null, v => dec(v), true); }
  if (fun()) add(esc(fun()), r => (r.s?.FUN || 0) + (r.g?.FUN || 0));
  const both = X.finals(counted()).filter(g => [a, b].every(i => (g.lines || []).some(l => l.p === i)));
  return page(head('Compare players'), pick, `<table class="cmp"><thead><tr><td>${player(a)}</td><th></th><td>${player(b)}</td></tr></thead><tbody>${rows.join('')}</tbody></table>`, `<p>${both.length ? `Together in ${plural(both.length, 'game')}, the team is <strong>${X.recText(X.record(both))}</strong>.` : 'They haven’t played in the same game yet.'}</p>`);
}

/* ---------- opponents ---------- */
export function opponents() {
  const rows = S.data.teams.map(t => { const gs = X.finals(counted().filter(g => g.opp === t.id)); return { t, r: X.record(gs), last: gs.at(-1) }; }).filter(x => x.r.gp);
  return page(head('Opponents'), rows.length ? table('op', [{ k: 'n', label: 'Team', val: x => x.t.name, html: x => link('opponent', x.t.id, x.t.name) }, { k: 'GP', label: 'GP', num: 1, val: x => x.r.gp }, { k: 'R', label: 'Record', strong: 1, val: x => x.r.w / x.r.gp, html: x => X.recText(x.r) }, { k: 'gf', label: 'GF', num: 1, val: x => x.r.gf }, { k: 'ga', label: 'GA', num: 1, val: x => x.r.ga }, { k: 'l', label: 'Last meeting', val: x => x.last.date, html: x => `${link('game', x.last.id, longDate(x.last.date))} ${resultTag(x.last)}` }], rows, { k: 'GP', desc: true }) : none('No results yet.'));
}
export function opponent(id) {
  const t = byId('teams', id); if (!t) return missing('Opponent', 'opponents');
  const gs = counted().filter(g => g.opp === id).sort(X.byDate).reverse(), r = X.record(gs), po = X.record(gs.filter(g => g.type === 'PLY'));
  return page(head(`${team()} vs ${t.name}`), r.gp ? figures([[X.recText(r), 'Record'], [`${r.gf}–${r.ga}`, 'Goals'], po.gp && [X.recText(po), 'In the playoffs']]) : none('No results yet.'), `<div class="cols"><section class="stack-y"><h2>Games</h2><div>${gs.map(g => gameRow(g)).join('')}</div></section>${board('Top scorers against them', X.ranked(X.aggregate(gs).sk, x => x.PTS))}</div>`);
}
