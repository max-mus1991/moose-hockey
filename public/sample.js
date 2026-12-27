// Made-up players and results, used to try the site before real data goes in.
export function sampleData(today) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const names = ['Cal Brandt 9 F', 'Theo Lindqvist 17 F', 'Marcus Ode 22 F', 'Pete Rourke 11 F', 'Dev Anand 71 F', 'Joey Santoro 88 F', 'Will Hatch 14 F', 'Ian McBride 27 F',
    'Nate Kowal 4 D', 'Owen Farrell 6 D', 'Luis Barrera 44 D', 'Greg Tamm 3 D', 'Sam Whitlock 55 D', 'Eli Voss 31 G', 'Rob Deane 35 G'];
  const players = names.map((s, i) => { const [first, last, no, pos] = s.split(' '); return { id: 'p' + i, first, last, no, pos, shoots: rnd() < .35 ? 'R' : 'L', hometown: '', active: true }; });
  const teams = ['River Otters', 'Night Shift', 'Pike', 'Frost Heaves', 'Zamboni Union'].map((name, i) => ({ id: 't' + i, name }));
  const add = days => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const year = off => +add(off).slice(0, 4);
  const plan = [[-430, 14, `Season one`, 'Lost final'], [-245, 14, `Season two`, 'Champions'], [-77, 16, `Season three`, '']];
  const seasons = [], games = [], weight = [9, 8, 6, 5, 5, 4, 3, 3, 3, 2, 2, 1, 1];
  const scorer = (ids, not) => { const c = ids.filter(i => !not.includes(i)); let r = rnd() * c.reduce((s, i) => s + weight[i], 0); return c.find(i => (r -= weight[i]) < 0) ?? c[0]; };
  plan.forEach(([start, count, name, finish], s) => {
    const roster = Object.fromEntries(players.map((p, i) => [p.id, i === 12 || i === 14 ? 'SUB' : 'FT']));
    seasons.push({ id: 's' + s, name: `${name} (${year(start)})`, start: add(start), end: add(start + count * 7), finish, roster });
    for (let i = 0; i < count; i++) {
      const date = add(start + i * 7), done = date < today, playoff = s < 2 && i >= count - 3;
      const g = { id: `g${s}-${i}`, season: 's' + s, date, time: pick(['20:30', '21:45', '22:15']), opp: 't' + (playoff ? s + 1 : i % 5), rink: pick(['Rink 1', 'Rink 2']), type: playoff ? 'PLY' : 'REG', status: done ? 'FNL' : 'SCHD', end: 'REG', us: null, them: null, notes: '', lines: [] };
      if (done) {
        const us = Math.floor(rnd() * 5 + rnd() * 3 + .6), them = Math.floor(rnd() * 6);
        const ids = players.slice(0, 13).map((_, k) => k).filter(k => k < 2 || rnd() < .84), L = {};
        ids.forEach(k => L[k] = { p: 'p' + k, no: players[k].no, role: 'S' });
        const up = (k, f, v = 1) => L[k][f] = (L[k][f] || 0) + v;
        for (let q = 0; q < us; q++) {
          const a = scorer(ids, []); up(a, 'G');
          if (rnd() < .16) up(a, 'PPG');
          if (us > them && q === them) up(a, 'GWG');
          if (rnd() < .8) { const b = scorer(ids, [a]); up(b, 'A'); if (rnd() < .5) up(scorer(ids, [a, b]), 'A'); }
        }
        if (rnd() < .6) up(pick(ids), 'PIM', 2);
        if (rnd() < .5) ids.forEach(k => { if (rnd() < .4) up(k, 'FUN', pick([1, 1, 2, 3])); });
        const k = rnd() < .8 ? 13 : 14;
        Object.assign(g, { us, them, end: Math.abs(us - them) === 1 && rnd() < .35 ? 'OT' : 'REG' });
        g.lines = [...Object.values(L), { p: 'p' + k, no: players[k].no, role: 'G', gor: true, MIN: 45, GA: them, SA: them + 14 + Math.floor(rnd() * 14) }];
      }
      games.push(g);
    }
  });
  return { version: 1, sample: true, settings: { team: 'Moose', tagline: '', gameMinutes: 45, funStat: 'Hot dogs' }, seasons, players, teams, games };
}
