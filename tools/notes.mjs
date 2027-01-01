// node tools/notes.mjs : your notes on events (js/notes.js): counting, words, saves. Exits with 1.
const { Career, EVENTS, CAR_IDS, CLASSES, eventById } = await import('../js/career.js'),
  N = await import('../js/notes.js');
let bad = 0;
const ok = (name, yes, got = '') => {
    if (!yes) bad++;
    console.log((yes ? 'ok   ' : 'WRONG ') + name, yes ? '' : got);
  },
  clock = v => `${Math.floor(v / 60)}:${(v % 60).toFixed(2).padStart(5, '0')}`,
  sorted = o => (o && typeof o === 'object' ? Object.keys(o).sort().map(k => [k, sorted(o[k])]) : o), // keys may change places
  same_ = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b)),
  fresh = () => new Career({ cars: { tsubame: {} }, current: 'tsubame' });
{
  const old = new Career({ cars: { tsubame: {} }, current: 'tsubame', done: { hello: { medal: 'gold', best: 70 } } });
  ok('nothing is saved before an event', !('notes' in old.toJSON()) && !('notes' in fresh().toJSON()));
  const o = old.ended('hello', { place: 1, time: 71, won: true });
  ok('a medal from before the notes is not a first', o.note.n === 1 && !o.note.m && !o.note.g && N.tries(o.note) === '1', JSON.stringify(o.note));
}
{
  // the notes change nothing of what an event pays
  const a = fresh(),
    b = fresh();
  let same = true;
  // a car that is won gets its scratches by chance (js/history.js): both careers must draw the same numbers
  const chance = Math.random,
    from = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    with_ = (c, run) => {
      Math.random = c.dice ||= from(7);
      const out = run();
      Math.random = chance;
      return out;
    };
  for (const e of EVENTS)
    for (const r of [{ place: 5, time: 400, score: 1, won: false }, { place: 2, time: 90, score: e.type === 'drift' ? 1e6 : 0.95, won: true }]) {
      const { note, ...x } = with_(a, () => a.ended(e.id, r));
      same &&= JSON.stringify(x) === JSON.stringify(with_(b, () => b.finish(e.id, r)));
    }
  const { notes, ...rest } = a.toJSON();
  ok('money, fans and medals as without them', same && JSON.stringify(rest) === JSON.stringify(b.toJSON()));
  ok('every event has its notes', EVENTS.every(e => notes[e.id].n === 2));
  ok('and they survive a save', same_(new Career(JSON.stringify(a.toJSON())).state.notes, a.state.notes));
  const text = N.sheet(a.state, EVENTS, { clock, carName: id => id });
  ok('one line for each', text.split('\n').length === EVENTS.length + 1 && !/undefined|NaN|null/.test(text), text);
  console.log(text.split('\n').slice(0, 5).join('\n'));
}
{
  const c = fresh(),
    e = eventById('clock1'),
    p = c.par(e);
  ok('leaving at once is no go', !c.left('clock1', 4) && !c.state.notes);
  c.left('clock1', 30);
  ok('left early', N.tries(c.state.notes.clock1) === '1 left early' && N.last(e, c.state.notes.clock1, clock) === '');
  c.ended('clock1', { time: p * 1.3, won: true });
  ok('off gold', /s off gold$/.test(N.last(e, c.state.notes.clock1, clock)) && !c.state.notes.clock1.m, N.last(e, c.state.notes.clock1, clock));
  c.ended('clock1', { time: p * 1.1, won: true });
  c.ended('clock1', { time: p * 0.99, won: true });
  ok('first medal and gold', N.tries(c.state.notes.clock1) === '3 · 1 left early · gold on the 3rd' && c.state.notes.clock1.m === 2, N.tries(c.state.notes.clock1));
  c.ended('tofu1', { time: 50, score: 0, won: false });
  ok('not finished', N.last(eventById('tofu1'), c.state.notes.tofu1, clock) === 'Not finished');
  c.left('nothing', 60);
  c.left(undefined, 60);
  ok('unknown events are left out', Object.keys(c.state.notes).length === 2);
}
{
  const junk = [null, 1, 'x', [], [1], {}, { n: -1 }, { n: 'a' }, { n: 1e99 }, { n: NaN, q: 2 }, { n: 2, v: {}, t: [], car: 'x', cls: 7, m: 9, g: -3 }, { n: 1, v: Infinity }];
  let fine = true;
  for (const a of junk)
    for (const field of [a, { hello: a, clock1: a, drift1: a, __proto__: a, constructor: a, gone: a }]) {
      const c = new Career({ cars: { tsubame: {} }, notes: field });
      for (const [id, x] of Object.entries(c.state.notes || {})) {
        const e = eventById(id);
        fine &&= !!e && Number.isInteger(x.n) && !/undefined|NaN|Infinity/.test(N.tries(x) + N.last(e, x, clock) + N.off(e, x));
        fine &&= !x.car || CAR_IDS.includes(x.car);
        fine &&= !x.cls || CLASSES.includes(x.cls);
      }
      c.ended('hello', { place: 1, time: 60, won: true });
    }
  ok('broken notes never break a save', fine);
}
console.log(bad ? `${bad} WRONG` : 'notes: all right');
process.exit(bad ? 1 : 0);
