// Refuses anything that isn't shaped like the team's record book.
const LISTS = ['seasons', 'players', 'teams', 'games'];
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

export function problemWith(d) {
  if (!isObj(d) || d.version !== 1 || !isObj(d.settings)) return 'This isn’t a Moose data file.';
  for (const k of LISTS) {
    if (!Array.isArray(d[k])) return `Missing ${k}.`;
    const ids = new Set();
    for (const x of d[k]) {
      if (!isObj(x) || typeof x.id !== 'string' || !/^[\w-]{1,60}$/.test(x.id)) return `A record in ${k} has a bad id.`;
      if (ids.has(x.id)) return `Two records in ${k} share an id.`;
      ids.add(x.id);
    }
  }
  const has = k => new Set(d[k].map(x => x.id)), seasons = has('seasons'), teams = has('teams'), players = has('players');
  for (const g of d.games) {
    if (!seasons.has(g.season) || !teams.has(g.opp)) return 'A game points to a missing season or opponent.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.date || '')) return 'A game has a bad date.';
    if (!Array.isArray(g.lines) || g.lines.some(l => !isObj(l) || !players.has(l.p))) return 'A game lists a missing player.';
    if (g.videos !== undefined && (!Array.isArray(g.videos) || g.videos.length > 20 || g.videos.some(v => typeof v !== 'string' || !/^[\w-]{11}$/.test(v)))) return 'A game has a video link that isn’t from YouTube.';
  }
  return '';
}
