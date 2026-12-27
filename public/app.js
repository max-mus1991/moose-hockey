// Picks the page from the address and draws it.
import { S, load } from './store.js';
import { $, esc, team } from './ui.js';
import * as P from './views.js';
import * as Admin from './admin.js';

const NAV = [['home', 'Home'], ['schedule', 'Schedule'], ['stats', 'Stats'], ['leaders', 'Leaders'], ['roster', 'Roster'], ['players', 'Players'], ['seasons', 'Seasons'], ['opponents', 'Opponents']];
const PARENT = { game: 'schedule', player: 'players', compare: 'players', season: 'roster', opponent: 'opponents' };
const PAGES = { home: P.home, schedule: P.schedule, stats: P.stats, leaders: P.leadersPage, roster: P.roster, players: P.players, seasons: P.seasons, opponents: P.opponents, game: P.game, player: P.playerPage, season: P.season, opponent: P.opponent, compare: P.compare, admin: a => Admin.render(a, draw) };

function route() { let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch { /* use as typed */ } const i = h.indexOf('-'), name = i < 0 ? h : h.slice(0, i); return PAGES[name] ? [name, i < 0 ? undefined : h.slice(i + 1)] : ['home']; }
let last;
function draw(keep) {
  const [name, arg] = route(), active = PARENT[name] || name, y = scrollY, open = keep ? [...document.querySelectorAll('#main details')].map(d => d.open) : [], focus = keep && document.activeElement?.dataset;
  $('#main').innerHTML = PAGES[name](arg);
  $('#nav').innerHTML = [...NAV, ...(S.admin ? [['admin', 'Admin']] : [])].map(([k, l]) => `<a href="#${k}"${k === active ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  $('#brand').textContent = team(); $('#foot').innerHTML = `<span>${esc(team())} hockey</span>${S.admin ? '' : '<a href="#admin">Admin sign in</a>'}`;
  $('#notice').innerHTML = S.data.sample ? `<div class="notice"><div class="wrap">${S.preview ? 'Preview with made-up players and games. Changes here aren’t saved.' : 'These are made-up players and games. An admin can clear them under Backup.'}</div></div>` : '';
  document.title = `${$('#main h1')?.textContent || 'Home'} | ${team()}`;
  if (keep) {
    if (focus?.act) [...document.querySelectorAll(`[data-act="${focus.act}"]`)].find(b => b.dataset.id === focus.id)?.focus();
    else if (focus?.g) $(`[data-g="${focus.g}"]`)?.focus();
    const d = document.querySelectorAll('#main details'); if (d.length === open.length) d.forEach((x, i) => x.open = open[i]);
    scrollTo(0, y);
  } else if (last !== location.hash) { scrollTo(0, 0); if (last !== undefined) $('#main').focus({ preventScroll: true }); const c = $('#nav [aria-current]'); if (c) $('#nav').scrollLeft = c.offsetLeft - $('#nav').offsetLeft - 60; }
  last = location.hash;
}
const { V } = P;
addEventListener('hashchange', () => { V.q = ''; draw(); });
document.addEventListener('change', e => {
  const k = e.target.dataset.change; if (!k) return;
  if (k === 'compare') { location.hash = `#compare-${$('#ca').value}~${$('#cb').value}`; return; }
  V[k] = e.target.value;
  if (k === 'season' && route()[0] === 'season') location.hash = `#season-${V.season}`; else { draw(true); $(`[data-change="${k}"]`)?.focus(); }
});
document.addEventListener('input', e => {
  if (e.target.id !== 'q') return; V.q = e.target.value;
  if ($('#stats-table')) $('#stats-table').innerHTML = P.statsTable(); if ($('#players-table')) $('#players-table').innerHTML = P.playersTable();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const { act, v } = b.dataset;
  if (act === 'kind' || act === 'board') { V[act] = v; draw(true); $(`[data-act="${act}"][data-v="${v}"]`)?.focus(); }
  if (act === 'ics') Admin.download('moose-schedule.ics', P.calendarFile(), 'text/calendar');
});
load().then(() => draw()).catch(err => { $('#main').innerHTML = `<div class="wrap page"><h1>Couldn’t load the site</h1><p>${esc(err.message)}</p></div>`; });
