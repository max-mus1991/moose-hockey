import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../public/stats.js';
import { sampleData } from '../public/sample.js';

const g = (o = {}) => ({ id: 'g1', season: 's', date: '2026-10-01', opp: 't', status: 'FNL', end: 'REG', us: 3, them: 2, lines: [], ...o });

test('outcomes', () => {
  assert.equal(S.outcome(g()), 'W');
  assert.equal(S.outcome(g({ end: 'SO', us: 2, them: 3 })), 'SOL');
  assert.equal(S.outcome(g({ us: 2 })), 'T');
  assert.equal(S.outcome(g({ status: 'SCHD' })), null);
  assert.equal(S.outcome(g({ us: '' })), null);
  assert.equal(S.outcome(g({ us: 0, them: 0 })), 'T');
});
test('record and streaks', () => {
  const gs = [g({ date: '2026-10-01' }), g({ id: 'b', date: '2026-10-02', end: 'OT' }), g({ id: 'c', date: '2026-10-03', us: 0 })];
  assert.equal(S.recText(S.record(gs)), '2–1');
  assert.equal(S.longest(gs, S.isWin).n, 2);
  assert.deepEqual(S.currentStreak(gs), { kind: 'L', n: 1 });
});
test('skater and goalie totals', () => {
  const gs = [g({ them: 0, lines: [{ p: 'a', role: 'S', G: 3, A: 1 }, { p: 'z', role: 'G', MIN: 45, GA: 0, SA: 20 }] }),
    g({ id: 'b', us: 1, them: 4, lines: [{ p: 'a', role: 'S', A: 1 }, { p: 'z', role: 'G', MIN: 45, GA: 4 }] })];
  const { sk, gk } = S.aggregate(gs);
  assert.equal(sk[0].PTS, 5); assert.equal(sk[0].GP, 2);
  assert.deepEqual([gk[0].W, gk[0].L, gk[0].SO], [1, 1, 1]);
  assert.equal(S.gaa(gk[0], 45), 2);
  assert.equal(S.svPct(gk[0]), 1);   // game without shot counts is left out
  assert.deepEqual(S.honors(gs[0], gs[0].lines[0]), ['Hat trick', '4+ points']);
});
test('two goalies: decision goes to the goalie of record, no shutout', () => {
  const gk = S.aggregate([g({ them: 0, lines: [{ p: 'x', role: 'G' }, { p: 'y', role: 'G', gor: true }] })]).gk;
  assert.deepEqual(gk.map(a => [a.p, a.W, a.SO]), [['x', 0, 0], ['y', 1, 0]]);
});
test('ties share a rank', () => {
  assert.deepEqual(S.ranked([{ v: 5 }, { v: 3 }, { v: 3 }, { v: 1 }], r => r.v, { limit: 2 }).map(x => x.rank), [1, 2, 2]);
});
test('checks catch bad box scores', () => {
  assert.ok(S.checkGame(g({ us: '' })).stop.length);
  assert.ok(S.checkGame(g({ lines: [{ p: 'a', role: 'S', G: 1 }] })).warn.some(x => /add up to 1/.test(x)));
  const so = g({ end: 'SO', lines: [{ p: 'a', role: 'S', G: 2 }, { p: 'z', role: 'G', GA: 2 }] });
  assert.deepEqual(S.checkGame(so), { stop: [], warn: [] });
});
test('schedule paste', () => {
  const r = S.parseSchedule('Date,Time,Opponent,Rink\n1/9/2027, 9:45 PM, Otters, Rink 1\n2027-01-16\t12:05 am\tPike\t\tPlayoff\n2/30/2027, 9 PM, X\n1/2/2027, 25:00, X');
  assert.deepEqual([r[0].date, r[0].time, r[0].opp, r[0].rink], ['2027-01-09', '21:45', 'Otters', 'Rink 1']);
  assert.deepEqual([r[1].time, r[1].type], ['00:05', 'PLY']);
  assert.ok(r[2].problem && r[3].problem);
});
test('sample data is consistent', () => {
  const d = sampleData('2026-12-26');
  for (const x of d.games.filter(S.outcome)) assert.deepEqual(S.checkGame(x), { stop: [], warn: [] });
  assert.ok(d.games.some(x => x.status === 'SCHD'));
});
test('YouTube links', () => {
  const id = 'aB3_-xYz901';
  for (const u of [`https://www.youtube.com/watch?v=${id}&t=30s`, `https://youtu.be/${id}?si=abc`, `youtube.com/shorts/${id}`, `https://m.youtube.com/watch?app=x&v=${id}`, `https://youtube.com/live/${id}`]) assert.equal(S.youtubeId(u), id);
  for (const u of ['https://vimeo.com/123', 'https://evil.com/watch?v=' + id, 'javascript:alert(1)', 'https://youtube.com/@moose', 'https://youtube.com.evil.com/watch?v=' + id]) assert.equal(S.youtubeId(u), '');
  assert.deepEqual(S.parseVideos(`youtu.be/${id}\nyoutu.be/${id}\nnope`), { ids: [id], bad: ['nope'] });
});
