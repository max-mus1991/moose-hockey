// Admin pages: sign in, enter games, and keep players, seasons and opponents current.
import * as X from './stats.js';
import { S, save, signIn, signOut, upsert, newId } from './store.js';
import { sampleData } from './sample.js';
import { $, esc, plural, today, longDate, byId, nameOf, teamOf, team, seasonsNewest, currentSeason, POS, TYPES, STATUS, resultTag, head, options, toast, watchUrl } from './ui.js';

const TABS = [['games', 'Games'], ['players', 'Players'], ['seasons', 'Seasons and rosters'], ['opponents', 'Opponents'], ['team', 'Team'], ['backup', 'Backup']];
let G = null;            // the game being edited
let autoGA = true;       // keep the goalie's goals against in step with the score until someone types it
let SCHED = null;        // pasted schedule waiting to be added
let draw = () => {};
export const dirty = () => !!G?.touched;
const shell = (tab, body, title = 'Admin') => `<div class="wrap page"><div class="row between">${head(title)}${S.preview ? '' : '<button class="btn alt" data-act="signout">Sign out</button>'}</div><div class="tabs">${TABS.map(([k, l]) => `<a href="#admin-${k}"${k === tab ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</div>${body}</div>`;
const val = id => ($('#' + id)?.value ?? '').trim();
const field = (label, id, v = '', attrs = '') => `<label class="f">${label}<input id="${id}" value="${esc(v)}" ${attrs}></label>`;
const pick = (label, id, list, v) => `<label class="f">${label}<select id="${id}">${options(list, v)}</select></label>`;
const del = (act, id, text) => `<button class="btn bad" data-act="${act}" data-id="${esc(id)}" data-confirm="1">${text}</button>`;
const sortedPlayers = () => [...S.data.players].sort((a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first));

export function render(arg, redraw) {
  draw = redraw;
  if (!S.admin) return `<div class="wrap page">${head('Admin sign in')}<form id="signin" class="stack-y" style="max-width:340px"><input type="text" name="username" value="admin" autocomplete="username" hidden><label class="f">Password<input type="password" id="pw" autocomplete="current-password" required></label><p id="pw-msg" role="alert"></p><p><button class="btn">Sign in</button></p></form></div>`;
  const [a = 'games', ...rest] = (arg || 'games').split('-'), id = rest.join('-');
  if (a !== 'game') G = G?.touched ? G : null;
  return ({ games, game: () => gamePage(id), players: playersPage, player: () => playerForm(id), seasons: seasonsPage, season: () => seasonForm(id), opponents: opponentsPage, team: teamPage, backup: backupPage }[a] || games)();
}

/* ---------- games ---------- */
function games() {
  const all = [...S.data.games].sort(X.byDate), due = all.filter(g => g.status === 'SCHD' && g.date <= today()), soon = all.filter(g => g.status === 'SCHD' && g.date > today()), done = all.filter(g => g.status !== 'SCHD').reverse();
  if (!S.data.seasons.length) return shell('games', '<p>Add a season first, then come back to add games.</p><p><a class="btn" href="#admin-season-new">Add a season</a></p>');
  const row = (g, text) => `<li><span style="flex:1"><strong>${esc(teamOf(g.opp))}</strong> <span class="note">${longDate(g.date)}</span></span>${X.outcome(g) ? `<span class="num">${+g.us}–${+g.them}</span>` : ''}<a href="#admin-game-${esc(g.id)}">${text}</a></li>`;
  const sec = (t, l, text) => l.length ? `<section class="stack-y"><h2>${t}</h2><ul class="plain">${l.map(g => row(g, text)).join('')}</ul></section>` : '';
  return shell('games', `<p class="row"><a class="btn" href="#admin-game-new">Add a game</a></p>${G?.touched ? `<p class="box">You have unsaved changes to a game. <a href="#admin-game-${esc(G.isNew ? 'new' : G.id)}">Go back to it</a></p>` : ''}
    ${sec('Waiting for a result', due, 'Enter result')}<div class="cols">${sec('Coming up', soon, 'Edit')}${sec('Finished', done, 'Edit')}</div>
    <details${SCHED ? ' open' : ''}><summary>Paste a schedule</summary><div class="box"><p>One game per line: date, time, opponent, rink. Add “playoff” at the end for playoff games.</p>
    <div class="form">${pick('Season', 'sch-season', seasonsNewest().map(s => [s.id, s.name]), SCHED?.season || currentSeason()?.id)}<label class="f wide">Games<textarea id="sch-text" placeholder="1/9/2027, 9:45 PM, River Otters, Rink 1">${esc(SCHED?.text || '')}</textarea></label></div>
    <p><button class="btn alt" data-act="sch-check">Check games</button></p>
    ${SCHED ? `<ul class="plain">${SCHED.rows.map(r => `<li><span style="flex:1">${r.problem ? esc(r.raw) : `${longDate(r.date)}, ${esc([r.time, r.opp, r.rink, r.type !== 'REG' && TYPES[r.type]].filter(Boolean).join(', '))}`}</span><span class="${r.ok ? 'note' : 'tag'}">${esc(r.problem || r.note)}</span></li>`).join('') || '<li>No games found.</li>'}</ul>${SCHED.rows.some(r => r.ok) ? `<p><button class="btn" data-act="sch-add">Add ${plural(SCHED.rows.filter(r => r.ok).length, 'game')}</button></p>` : ''}` : ''}</div></details>`);
}
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function checkSchedule() {
  const text = val('sch-text'), season = val('sch-season'), seen = new Set();
  const rows = X.parseSchedule(text).map(r => {
    const t = S.data.teams.find(x => sameName(x.name, r.opp)), key = `${r.date} ${r.time} ${r.opp.toLowerCase()}`;
    const dup = !r.problem && (seen.has(key) || t && S.data.games.some(g => g.opp === t.id && g.date === r.date && (g.time || '') === r.time)); seen.add(key);
    return { ...r, ok: !r.problem && !dup, note: dup ? 'Already there' : t ? 'Ready' : 'Ready, new opponent' };
  });
  SCHED = { text, season, rows };
}

function startGame(id) {
  if (G && (id === 'new' ? G.isNew : G.id === id)) return true;
  if (id === 'new') G = { id: newId('g'), isNew: true, season: currentSeason()?.id, date: today(), time: '', opp: '', rink: '', type: 'REG', status: 'SCHD', end: 'REG', us: null, them: null, notes: '', lines: [] };
  else { const g = byId('games', id); if (!g) return false; G = JSON.parse(JSON.stringify(g)); if (G.status === 'SCHD' && G.date <= today()) G.status = 'FNL'; }
  G.videoText ??= (G.videos || []).map(watchUrl).join('\n');
  autoGA = !G.lines.some(l => l.role === 'G' && l.GA !== undefined);
  return true;
}
const against = () => G.them === null || G.them === '' ? undefined : Math.max(0, +G.them - (G.end === 'SO' && +G.them > +G.us ? 1 : 0));
function syncGoalie() { const gs = G.lines.filter(l => l.role === 'G'); if (gs.length === 1) { if (autoGA) gs[0].GA = against(); gs[0].MIN ??= X.n(S.data.settings.gameMinutes) || 45; } }
const step = (i, k, label) => { const l = G.lines[i]; return `<div class="step"><label for="l${i}${k}">${esc(label)}</label><span><button type="button" data-act="bump" data-i="${i}" data-k="${k}" data-by="-1" aria-label="One fewer: ${esc(label)}, ${esc(nameOf(l.p))}">−</button><input id="l${i}${k}" type="number" inputmode="numeric" min="0" data-line="${i}" data-k="${k}" value="${esc(l[k] ?? '')}" placeholder="0"><button type="button" data-act="bump" data-i="${i}" data-k="${k}" data-by="1" aria-label="One more: ${esc(label)}, ${esc(nameOf(l.p))}">+</button></span></div>`; };

function gamePage(id) {
  if (!startGame(id)) return shell('games', '<p>That game isn’t here any more.</p>');
  syncGoalie();
  const final = G.status === 'FNL', roster = byId('seasons', G.season)?.roster || {}, on = new Set(G.lines.map(l => l.p)), fun = S.data.settings.funStat;
  const chip = p => `<button class="chip" data-act="toggle" data-id="${esc(p.id)}" aria-pressed="${on.has(p.id)}">${p.no ? esc(p.no) + ' ' : ''}${esc(p.first)} ${esc(p.last)}</button>`;
  const group = t => sortedPlayers().filter(p => t === 'X' ? !roster[p.id] : roster[p.id] === t), others = group('X'), shown = others.filter(p => on.has(p.id)), rest = others.filter(p => !on.has(p.id));
  const order = G.lines.map((l, i) => ({ l, i })).sort((a, b) => (b.l.role === 'G') - (a.l.role === 'G') || X.n(a.l.no) - X.n(b.l.no));
  const goalies = G.lines.filter(l => l.role === 'G');
  const cards = order.map(({ l, i }) => `<div class="pl"><div class="row between"><h3>${l.no ? `#${esc(l.no)} ` : ''}${esc(nameOf(l.p))}</h3><span class="row"><label class="row note" style="gap:6px"><input type="checkbox" data-act-change="goalie" data-i="${i}"${l.role === 'G' ? ' checked' : ''}> In goal</label>${l.role === 'G' && goalies.length > 1 ? `<label class="row note" style="gap:6px"><input type="radio" name="gor" data-act-change="gor" data-i="${i}"${l.gor ? ' checked' : ''}> Gets the decision</label>` : ''}</span></div>
    <div class="steps">${l.role === 'G' ? step(i, 'GA', 'Goals against') + step(i, 'SA', 'Shots faced') + step(i, 'MIN', 'Minutes') : step(i, 'G', 'Goals') + step(i, 'A', 'Assists') + step(i, 'PIM', 'Penalty minutes')}</div>
    <details><summary class="note">More stats</summary><div class="steps">${l.role === 'G' ? step(i, 'A', 'Assists') + step(i, 'PIM', 'Penalty minutes') : step(i, 'PPG', 'Power play goals') + step(i, 'SHG', 'Short-handed goals')}${fun ? step(i, 'FUN', fun) : ''}<div class="step"><label for="l${i}no">Number worn</label><input id="l${i}no" data-line="${i}" data-k="no" value="${esc(l.no || '')}" maxlength="3" style="border-radius:6px"></div></div></details></div>`).join('');
  return shell('games', `<h2>${G.isNew ? 'New game' : `${esc(teamOf(G.opp))}, ${longDate(G.date)}`}</h2>
  <section class="form">
    <label class="f">Season<select data-g="season" data-redraw="1">${options(seasonsNewest().map(s => [s.id, s.name]), G.season)}</select></label>
    <label class="f">Date<input type="date" data-g="date" value="${esc(G.date)}"></label><label class="f">Start time<input type="time" data-g="time" value="${esc(G.time)}"></label>
    <label class="f">Opponent<select data-g="opp" data-redraw="1">${options([['', 'Pick a team'], ...S.data.teams.map(t => [t.id, t.name]).sort((a, b) => a[1].localeCompare(b[1])), ['+', 'New opponent…']], G.opp)}</select></label>
    ${G.opp === '+' ? `<label class="f">New opponent’s name<input data-g="oppName" value="${esc(G.oppName || '')}"></label>` : ''}
    <label class="f">Rink<input data-g="rink" value="${esc(G.rink)}" list="rinks"><datalist id="rinks">${[...new Set(S.data.games.map(g => g.rink).filter(Boolean))].map(r => `<option value="${esc(r)}">`).join('')}</datalist></label>
    <label class="f">Type<select data-g="type">${options(Object.entries(TYPES), G.type)}</select></label><label class="f">Status<select data-g="status" data-redraw="1">${options(Object.entries(STATUS), G.status)}</select></label>
  </section>
  ${final ? `<section class="box"><h2>Score</h2><div class="form"><label class="f">${esc(team())}<input type="number" inputmode="numeric" min="0" data-g="us" value="${esc(G.us ?? '')}"></label><label class="f">${esc(G.opp && G.opp !== '+' ? teamOf(G.opp) : G.oppName || 'Opponent')}<input type="number" inputmode="numeric" min="0" data-g="them" value="${esc(G.them ?? '')}"></label><label class="f">Ended in<select data-g="end">${options([['REG', 'Regulation'], ['OT', 'Overtime'], ['SO', 'Shootout']], G.end)}</select></label></div><p class="note">For a shootout, give the winner one extra goal: 4–4 becomes 5–4.</p></section>
  <section class="stack-y"><h2>Who played</h2><p class="note">Tap a name to add or remove them. Goalies go in net automatically.</p>
    ${group('FT').length ? `<div class="row between"><h3>Full time</h3><button class="link" data-act="allin">Add everyone</button></div><div class="chips">${group('FT').map(chip).join('')}</div>` : ''}
    ${group('SUB').length ? `<h3>Subs</h3><div class="chips">${group('SUB').map(chip).join('')}</div>` : ''}${shown.length ? `<h3>Not on this season’s roster</h3><div class="chips">${shown.map(chip).join('')}</div>` : ''}
    <details${!group('FT').length && !group('SUB').length ? ' open' : ''}><summary>Add someone else</summary><div class="stack-y">${rest.length ? `<div class="chips">${rest.map(chip).join('')}</div>` : ''}<div class="form">${field('First name', 'n-first')}${field('Last name', 'n-last')}${field('Number', 'n-no', '', 'maxlength="3" inputmode="numeric"')}${pick('Position', 'n-pos', Object.entries(POS), 'F')}</div><p><button class="btn alt" data-act="quickplayer">Add new player</button></p></div></details></section>
  ${G.lines.length ? `<section><h2>Stats</h2>${cards}</section><div id="gwg">${gwg()}</div>` : ''}` : ''}
  <label class="f">YouTube highlights<textarea data-g="videoText" style="min-height:66px" placeholder="https://youtu.be/…" autocapitalize="off" spellcheck="false">${esc(G.videoText)}</textarea></label><p class="note">Paste the link. For more than one video, put each on its own line.</p>
  <label class="f">Notes<textarea data-g="notes">${esc(G.notes)}</textarea></label>
  ${G.isNew ? '' : `<p>${del('delgame', G.id, 'Delete game')}</p>`}
  <div class="savebar stack-y"><div id="checks">${checks()}</div><div class="row"><button class="btn" data-act="savegame">${final ? 'Save result' : 'Save game'}</button><button class="btn alt" data-act="cancelgame">Cancel</button></div></div>`);
}
function gwg() {
  const s = G.lines.filter(l => l.role !== 'G' && X.n(l.G)); if (!s.length || !X.isWin(X.outcome(G))) return '';
  return `<label class="f pick">Game-winning goal<select data-act-change="gwg">${options([['', 'Not recorded'], ...s.map(l => [l.p, nameOf(l.p)])], s.find(l => X.n(l.GWG))?.p || '')}</select></label>`;
}
const forCheck = () => ({ ...G, opp: G.opp === '+' ? (G.oppName || '').trim() : G.opp });
function problems() {
  const r = X.checkGame(forCheck(), nameOf);
  X.parseVideos(G.videoText).bad.forEach(b => r.stop.push(`This isn’t a YouTube video link: ${b}`));
  return r;
}
function checks() {
  const { stop, warn } = problems(), tag = X.outcome(G) ? resultTag(G, true) : '';
  return `${tag ? `<p>${tag}</p>` : ''}${stop.length + warn.length ? `<ul class="msgs">${stop.map(m => `<li class="stop">${esc(m)}</li>`).join('')}${warn.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}`;
}
function refresh() { syncGoalie(); G.lines.forEach((l, i) => { const e = $(`#l${i}GA`); if (e && l.role === 'G' && document.activeElement !== e) e.value = l.GA ?? ''; }); const c = $('#checks'), w = $('#gwg'); if (c) c.innerHTML = checks(); if (w) w.innerHTML = gwg(); }
function addLine(p) { if (G.lines.some(l => l.p === p.id)) return; const first = p.pos === 'G' && !G.lines.some(l => l.role === 'G'); G.lines.push({ p: p.id, no: p.no || '', role: first ? 'G' : 'S', ...(first ? { gor: true } : {}) }); }
function cleanGame() {
  const { isNew, touched, oppName, videoText, ...g } = G, final = g.status === 'FNL', win = X.isWin(X.outcome(G)), one = g.lines.filter(l => l.role === 'G').length === 1;
  const num = v => v === null || v === undefined || v === '' ? null : Math.max(0, Math.round(+v));
  return { ...g, videos: X.parseVideos(videoText).ids, us: final ? num(g.us) : null, them: final ? num(g.them) : null, end: final ? g.end : 'REG', lines: !final ? [] : g.lines.map(l => {
    const out = { p: l.p, no: l.no || '', role: l.role }; if (l.role === 'G' && (l.gor || one)) out.gor = true;
    for (const k of l.role === 'G' ? ['MIN', 'GA', 'A', 'PIM', 'FUN'] : ['G', 'A', 'PIM', 'PPG', 'SHG', 'FUN', ...(win && X.n(l.G) ? ['GWG'] : [])]) if (num(l[k])) out[k] = num(l[k]);
    if (l.role === 'G' && num(l.SA) !== null) out.SA = num(l.SA);
    return out; }) };
}
async function saveGame() {
  if (problems().stop.length) { refresh(); return toast('Fix the items in red first'); }
  const g = cleanGame(), name = (G.oppName || '').trim(), id = newId('t');
  await save(d => {
    if (g.opp === '+' || !d.teams.some(t => t.id === g.opp)) { const t = d.teams.find(x => sameName(x.name, name)) || { id, name }; upsert(d, 'teams', t); g.opp = t.id; }
    upsert(d, 'games', g);
    const s = d.seasons.find(x => x.id === g.season); if (s) { s.roster ||= {}; g.lines.forEach(l => s.roster[l.p] ||= 'SUB'); }
  });
  G = null; toast('Saved'); location.hash = g.status === 'FNL' ? `#game-${g.id}` : '#admin-games';
}

/* ---------- players ---------- */
function playersPage() {
  return shell('players', `<p><a class="btn" href="#admin-player-new">Add a player</a></p>${S.data.players.length ? `<ul class="plain">${sortedPlayers().map(p => `<li><span class="rk num" style="width:2.4em">${p.no ? '#' + esc(p.no) : ''}</span><span style="flex:1"><strong>${esc(`${p.first} ${p.last}`)}</strong> <span class="note">${POS[p.pos]}${p.active === false ? ', no longer playing' : ''}</span></span><a href="#admin-player-${esc(p.id)}">Edit</a></li>`).join('')}</ul>` : ''}
  <details${S.data.players.length ? '' : ' open'}><summary>Add several players at once</summary><div class="box"><label class="f">One per line: first name, last name, number, position (F, D or G)<textarea id="bulk" placeholder="Alex, Smith, 12, F"></textarea></label><p><button class="btn alt" data-act="bulk">Add players</button></p><p class="note">They also join the current season’s roster as full time.</p></div></details>`);
}
function playerForm(id) {
  const p = id === 'new' ? { id: '', first: '', last: '', no: '', pos: 'F', shoots: '', hometown: '', active: true } : byId('players', id); if (!p) return shell('players', '<p>That player isn’t here any more.</p>');
  const used = S.data.games.filter(g => (g.lines || []).some(l => l.p === id)).length;
  return shell('players', `<h2>${p.id ? esc(nameOf(id)) : 'New player'}</h2><div class="form">${field('First name', 'p-first', p.first)}${field('Last name', 'p-last', p.last)}${field('Number', 'p-no', p.no, 'maxlength="3" inputmode="numeric"')}${pick('Position', 'p-pos', Object.entries(POS), p.pos)}${pick('Shoots or catches', 'p-shoots', [['', 'Not set'], ['L', 'Left'], ['R', 'Right']], p.shoots)}${field('Hometown', 'p-home', p.hometown)}</div>
  <label class="row"><input type="checkbox" id="p-active"${p.active === false ? '' : ' checked'}> Still plays for the team</label><p class="note">Changing the number doesn’t change past games.</p>
  <div class="row"><button class="btn" data-act="saveplayer" data-id="${esc(p.id)}">Save player</button><a class="btn alt" href="#admin-players">Cancel</a>${p.id && !used ? del('delplayer', id, 'Delete player') : ''}</div>${used ? `<p class="note">Has played ${plural(used, 'game')}, so the player can’t be deleted.</p>` : ''}`);
}

/* ---------- seasons, opponents, team ---------- */
const FINISH = ['', 'Champions', 'Lost final', 'Lost semifinal', 'Lost quarterfinal', 'Missed playoffs'];
function seasonsPage() {
  return shell('seasons', `<p><a class="btn" href="#admin-season-new">Add a season</a></p><ul class="plain">${seasonsNewest().map(s => `<li><span style="flex:1"><strong>${esc(s.name)}</strong> <span class="note">${plural(Object.keys(s.roster || {}).length, 'player')}${s.finish ? ', ' + esc(s.finish) : ''}</span></span><a href="#admin-season-${esc(s.id)}">Edit</a></li>`).join('')}</ul>`);
}
function seasonForm(id) {
  const prev = seasonsNewest()[0], s = id === 'new' ? { id: '', name: '', start: today(), end: '', finish: '', roster: prev?.roster || Object.fromEntries(S.data.players.filter(p => p.active !== false).map(p => [p.id, 'FT'])) } : byId('seasons', id); if (!s) return shell('seasons', '<p>That season isn’t here any more.</p>');
  const used = S.data.games.filter(g => g.season === id).length;
  return shell('seasons', `<h2>${s.id ? esc(s.name) : 'New season'}</h2><div class="form">${field('Name', 's-name', s.name, 'placeholder="Winter 2027"')}${field('Starts', 's-start', s.start, 'type="date"')}${field('Ends', 's-end', s.end, 'type="date"')}${pick('Finish', 's-finish', FINISH.map(f => [f, f || 'Not finished']), s.finish || '')}</div>
  <section class="stack-y"><h2>Roster</h2><p class="note">${s.id ? 'Anyone added to a game joins as a sub.' : prev ? `Copied from ${esc(prev.name)}.` : 'Everyone starts as full time.'}</p><div class="form">${sortedPlayers().filter(p => p.active !== false || s.roster?.[p.id]).map(p => `<label class="f">${esc(nameOf(p.id))}<select data-roster="${esc(p.id)}">${options([['', 'Not on the roster'], ['FT', 'Full time'], ['SUB', 'Sub']], s.roster?.[p.id] || '')}</select></label>`).join('') || '<p>No players yet. <a href="#admin-players">Add some</a></p>'}</div></section>
  <div class="row"><button class="btn" data-act="saveseason" data-id="${esc(s.id)}">Save season</button><a class="btn alt" href="#admin-seasons">Cancel</a>${s.id && !used ? del('delseason', id, 'Delete season') : ''}</div>`);
}
function opponentsPage() {
  const used = new Set(S.data.games.map(g => g.opp));
  return shell('opponents', `<div class="row" style="align-items:end">${field('New opponent', 't-new')}<button class="btn" data-act="addteam">Add opponent</button></div>
  <div class="stack-y">${[...S.data.teams].sort((a, b) => a.name.localeCompare(b.name)).map(t => `<div class="row"><input aria-label="Name of ${esc(t.name)}" data-team="${esc(t.id)}" value="${esc(t.name)}" style="max-width:340px">${used.has(t.id) ? '' : del('delteam', t.id, 'Delete')}</div>`).join('')}</div>${S.data.teams.length ? '<p><button class="btn alt" data-act="saveteams">Save names</button></p>' : ''}`);
}
function teamPage() {
  const s = S.data.settings;
  return shell('team', `<div class="form">${field('Team name', 'o-team', s.team)}${field('Line under the headline', 'o-tag', s.tagline)}${field('Game length in minutes', 'o-min', s.gameMinutes, 'type="number" min="1" max="120"')}${field('Bonus stat', 'o-fun', s.funStat, 'placeholder="Hot dogs"')}</div><p class="note">Game length is used for goals against average. The bonus stat is anything else you want to count per player per game. Leave it empty to hide it.</p><p><button class="btn" data-act="saveteam">Save</button></p>`);
}

/* ---------- backup ---------- */
function backupPage() {
  const d = S.data, empty = !d.games.length && !d.players.length && !d.seasons.length;
  return shell('backup', `<p>${plural(d.games.length, 'game')}, ${plural(d.players.length, 'player')}, ${plural(d.seasons.length, 'season')}, ${plural(d.teams.length, 'opponent')}.</p>
  ${S.preview ? '<p class="note">Backups work on the real site. This preview resets when it reloads.</p>' : `<section class="stack-y"><h2>Download a copy</h2><p><button class="btn" data-act="download">Download backup</button></p></section><section class="stack-y"><h2>Restore from a backup</h2><p class="note">This replaces everything on the site with what’s in the file.</p><label class="f pick">Backup file<input type="file" id="restore" accept=".json,application/json"></label></section>`}
  ${empty ? '<section class="stack-y"><h2>Try it with sample data</h2><p class="note">Made-up players and games. Clear them here when you’re ready.</p><p><button class="btn alt" data-act="sample">Load sample data</button></p></section>' : `<section class="stack-y"><h2>Start over</h2><p class="note">Removes every game, player, season and opponent. This can’t be undone, so download a backup first.</p><label class="f pick">Type DELETE to confirm<input id="wipe" autocomplete="off"></label><p><button class="btn bad" data-act="wipe">Clear everything</button></p></section>`}`);
}
export function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

/* ---------- actions ---------- */
const go = (hash, msg) => { toast(msg); if (location.hash === hash) draw(); else location.hash = hash; };
const actions = {
  signout: async () => { await signOut(); G = null; location.hash = '#home'; },
  toggle: ({ id }) => { const i = G.lines.findIndex(l => l.p === id); if (i < 0) addLine(byId('players', id)); else G.lines.splice(i, 1); G.touched = true; draw(true); },
  allin: () => { const r = byId('seasons', G.season)?.roster || {}; sortedPlayers().filter(p => r[p.id] === 'FT').forEach(addLine); G.touched = true; draw(true); },
  bump: ({ i, k, by }) => { const l = G.lines[i]; l[k] = Math.max(0, X.n(l[k]) + +by); if (k === 'GA') autoGA = false; G.touched = true; $(`#l${i}${k}`).value = l[k]; refresh(); },
  quickplayer: async () => {
    const p = { id: newId('p'), first: val('n-first'), last: val('n-last'), no: val('n-no'), pos: val('n-pos'), shoots: '', hometown: '', active: true }; if (!p.first && !p.last) return toast('Enter a name');
    await save(d => upsert(d, 'players', p)); addLine(p); G.touched = true; toast('Player added'); draw(true);
  },
  savegame: saveGame,
  cancelgame: () => { G = null; location.hash = '#admin-games'; },
  delgame: async ({ id }) => { await save(d => { d.games = d.games.filter(g => g.id !== id); }); G = null; go('#admin-games', 'Game deleted'); },
  'sch-check': () => { checkSchedule(); draw(true); },
  'sch-add': async () => {
    checkSchedule(); const rows = SCHED.rows.filter(r => r.ok).map(r => ({ ...r, id: newId('g'), tid: newId('t') })), season = SCHED.season;
    await save(d => rows.forEach(r => { let t = d.teams.find(x => sameName(x.name, r.opp)); if (!t) d.teams.push(t = { id: r.tid, name: r.opp }); upsert(d, 'games', { id: r.id, season, date: r.date, time: r.time, opp: t.id, rink: r.rink, type: r.type, status: 'SCHD', end: 'REG', us: null, them: null, notes: '', lines: [] }); }));
    SCHED = null; toast(`${plural(rows.length, 'game')} added`); draw();
  },
  saveplayer: async ({ id }) => {
    const p = { ...(id ? byId('players', id) : {}), id: id || newId('p'), first: val('p-first'), last: val('p-last'), no: val('p-no'), pos: val('p-pos'), shoots: val('p-shoots'), hometown: val('p-home'), active: $('#p-active').checked }; if (!p.first && !p.last) return toast('Enter a name');
    await save(d => upsert(d, 'players', p)); go('#admin-players', 'Player saved');
  },
  delplayer: async ({ id }) => { await save(d => { d.players = d.players.filter(p => p.id !== id); d.seasons.forEach(s => delete s.roster?.[id]); }); go('#admin-players', 'Player deleted'); },
  bulk: async () => {
    const list = val('bulk').split('\n').filter(x => x.trim()).map(x => { const c = x.split(/[,\t]/).map(y => y.trim()), pos = (c[3] || 'F')[0].toUpperCase(); return { id: newId('p'), first: c[0] || '', last: c[1] || '', no: (c[2] || '').replace('#', ''), pos: POS[pos] ? pos : 'F', shoots: '', hometown: '', active: true }; }); if (!list.length) return toast('Paste at least one player');
    const cur = currentSeason()?.id; await save(d => { list.forEach(p => upsert(d, 'players', p)); const s = d.seasons.find(x => x.id === cur); if (s) { s.roster ||= {}; list.forEach(p => s.roster[p.id] = 'FT'); } }); toast(`${plural(list.length, 'player')} added`); draw();
  },
  saveseason: async ({ id }) => {
    const roster = {}; document.querySelectorAll('[data-roster]').forEach(e => { if (e.value) roster[e.dataset.roster] = e.value; });
    const s = { ...(id ? byId('seasons', id) : {}), id: id || newId('s'), name: val('s-name'), start: val('s-start'), end: val('s-end'), finish: val('s-finish'), roster }; if (!s.name || !s.start) return toast('A season needs a name and a start date');
    await save(d => upsert(d, 'seasons', s)); go('#admin-seasons', 'Season saved');
  },
  delseason: async ({ id }) => { await save(d => { d.seasons = d.seasons.filter(s => s.id !== id); }); go('#admin-seasons', 'Season deleted'); },
  addteam: async () => { const name = val('t-new'); if (!name) return toast('Enter a name'); if (S.data.teams.some(t => sameName(t.name, name))) return toast('That opponent is already there'); const t = { id: newId('t'), name }; await save(d => upsert(d, 'teams', t)); toast('Opponent added'); draw(); },
  saveteams: async () => { const names = [...document.querySelectorAll('[data-team]')].map(e => [e.dataset.team, e.value.trim()]); if (names.some(x => !x[1])) return toast('Every opponent needs a name'); await save(d => names.forEach(([id, name]) => { const t = d.teams.find(x => x.id === id); if (t) t.name = name; })); toast('Names saved'); draw(); },
  delteam: async ({ id }) => { await save(d => { d.teams = d.teams.filter(t => t.id !== id); }); toast('Opponent deleted'); draw(); },
  saveteam: async () => { const s = { team: val('o-team') || 'Moose', tagline: val('o-tag'), gameMinutes: Math.min(120, Math.max(1, +val('o-min') || 45)), funStat: val('o-fun') }; await save(d => { d.settings = { ...d.settings, ...s }; }); toast('Saved'); draw(); },
  download: () => download(`moose-backup-${today()}.json`, JSON.stringify(S.data, null, 1), 'application/json'),
  sample: async () => { const s = sampleData(today()); await save(d => Object.assign(d, s)); toast('Sample data loaded'); draw(); },
  wipe: async () => { if (val('wipe') !== 'DELETE') return toast('Type DELETE to confirm'); await save(d => { const e = X.emptyData(); if (!d.sample) e.settings = d.settings; for (const k in d) delete d[k]; Object.assign(d, e); }); G = null; toast('Everything was cleared'); draw(); },
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || !actions[b.dataset.act]) return;
  if (b.dataset.confirm && !b.dataset.armed) { const t = b.textContent; b.dataset.armed = 1; b.textContent = 'Tap again to delete'; setTimeout(() => { delete b.dataset.armed; b.textContent = t; }, 4000); return; }
  if (b.disabled) return; const slow = !['bump', 'toggle'].includes(b.dataset.act); if (slow) b.disabled = true;
  try { await actions[b.dataset.act](b.dataset); } catch (err) { toast(err.message); if (!S.admin) draw(); } finally { b.disabled = false; }
});
document.addEventListener('input', e => {
  const { g, line, k } = e.target.dataset; if (!G || !g && line === undefined) return;
  if (g) G[g] = e.target.value; else { G.lines[line][k] = e.target.value; if (k === 'GA') autoGA = e.target.value === ''; }
  G.touched = true; if (e.target.dataset.redraw) draw(true); else refresh();
});
document.addEventListener('change', async e => {
  const t = e.target, a = t.dataset.actChange, l = G?.lines[t.dataset.i];
  if (a === 'goalie') { l.role = t.checked ? 'G' : 'S'; delete l.gor; if (t.checked && !G.lines.some(x => x.gor)) l.gor = true; G.touched = true; draw(true); }
  if (a === 'gor') { G.lines.forEach(x => delete x.gor); l.gor = true; G.touched = true; refresh(); }
  if (a === 'gwg') { G.lines.forEach(x => { delete x.GWG; if (x.p === t.value) x.GWG = 1; }); G.touched = true; refresh(); }
  if (t.id === 'restore' && t.files[0]) { try { const f = JSON.parse(await t.files[0].text()); await save(d => { for (const k in d) delete d[k]; Object.assign(d, f); }); toast('Backup restored'); draw(); } catch (err) { t.value = ''; toast(err instanceof SyntaxError ? 'That file isn’t a backup.' : err.message); } }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'signin') return; e.preventDefault();
  try { await signIn($('#pw').value); draw(); } catch (err) { const m = $('#pw-msg'); if (m) m.textContent = err.message; }
});
addEventListener('beforeunload', e => { if (dirty() && !S.preview) e.preventDefault(); });
