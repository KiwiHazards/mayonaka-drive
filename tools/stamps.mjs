// node tools/stamps.mjs : the stamp book (js/stamps.js): every stamp reachable from some save and none from an empty one, 300
// random saves, an old save paid exactly once across reloads, broken saves. Exits with 1.
const { Career, EVENTS, TRAPS, CAR_IDS, CAR_STATS, CLASSES, PART_IDS, RIVALS } = await import('../js/career.js'),
  S = await import('../js/stamps.js'),
  { MYTHS, MOD_IDS } = await import('../js/myths.js'),
  { FINDS, DONE } = await import('../js/finds.js'),
  { HOT } = await import('../js/stash.js'),
  { JOBS } = await import('../js/story.js'),
  { MODELS, BOOK, EXTRA } = await import('../js/carbook.js'),
  J = await import('../js/jumpin.js'),
  { reads } = await import('../js/readable.js'),
  DESIGN = [1, 10, 5, 12, 0, 3, 38, 0, 122, 150, 3, 0, 0, 38, 1, 133, 150, 3, 0, 0, 0, 2, 128, 52, 6, 0, 0];
const K = { EVENTS, TRAPS, CAR_IDS, CLASSES, MYTHS: MYTHS.map(m => m.id) };
let bad = 0;
const ok = (name, yes, got = '') => {
    if (!yes) bad++;
    console.log((yes ? 'ok   ' : 'WRONG ') + name, yes ? '' : got);
  },
  json = o => JSON.parse(JSON.stringify(o)),
  load = d => new Career(json(d)),
  have = c => S.earned(c, K),
  gold = list => Object.fromEntries(list.map(e => [e.id, { medal: 'gold', best: 100 }])),
  all = EVENTS.filter(e => !e.myth && !e.legend);
const jumpers = J.PEOPLE.map(p => p.id);

/** Everything a player could ever have done */
const full = () => ({
  cash: 0,
  cars: {
    ...Object.fromEntries(CAR_IDS.map(id => [id, { parts: Object.fromEntries(PART_IDS.map(p => [p, 4])), design: DESIGN }])),
    shuten: {},
    'find-momo': {},
  },
  current: CAR_IDS[0],
  done: gold(EVENTS),
  stats: { km: 600, topKmh: 400, driftBest: 9000, skillBest: 20000, escapes: 20 },
  traps: Object.fromEntries(TRAPS.map(t => [t.id, 400])),
  story: { step: 99, side: 'house', best: Object.fromEntries(JOBS.map(j => [j.id, 60])) },
  rec: { riku: [3, 1] },
  shown: 10,
  mail: { r: { riku: [3, 0] }, box: [], due: [] },
  slip: { n: 1, after: 0, won: [Object.keys(RIVALS)[0]], lost: [] },
  taxi: { n: 4, good: 3, earned: 10 },
  jumps: jumpers,
  nightly: { day: '2026-12-10', list: [], streak: 3, last: '2026-12-10' },
  finds: { at: { momo: DONE }, visits: 1, km: 0 },
  book: Object.fromEntries(MODELS.map(m => [m, Object.fromEntries([...BOOK[m], EXTRA].map(q => [q.kind, q.need]))])),
  dawn: Object.fromEntries(EVENTS.slice(0, 12).map(e => [e.id, 10])),
  legend: { n: 3, at: 1, won: 1 },
  stash: { [HOT[0].id]: 1 },
  ending: 2,
  gauges: [],
});

{
  const c = new Career(null);
  ok('an empty save has no stamp', have(c).size === 0, [...have(c)]);
  ok('and nothing is stored', !('stamps' in c.toJSON()) && S.pay(c, K).length === 0 && !('stamps' in c.toJSON()));
  const started = load({ cars: { tsubame: {} }, current: 'tsubame' });
  ok('a new player has the first key and nothing else', [...have(started)].join() === 'key', [...have(started)]);
}
{
  const got = have(load(full())),
    missing = S.STAMPS.filter(t => !got.has(t.id)).map(t => t.id);
  ok('every stamp can be earned, after cleaning', missing.length === 0, missing);
  ok('sixty stamps, ten pages of six', S.STAMPS.length === 60 && S.PAGES.length === 10 && S.PAGES.every(p => p.stamps.length === 6));
  ok('no two at one angle', new Set(S.STAMPS.map(t => t.angle)).size === 60);
  ok('seals of one or two characters', S.STAMPS.every(t => [...t.seal].length >= 1 && [...t.seal].length <= 2));
  ok('later pages pay more, the book most', S.PAGE_PAY.every((v, i) => !i || v > S.PAGE_PAY[i - 1]) && S.BOOK_PAY > S.PAGE_PAY.at(-1));
}
{
  // each stamp on its own: a save with only what its rule asks
  const car = { cars: { tsubame: {} }, current: 'tsubame' },
    ev = test => gold(all.filter(test)),
    done = (test, n = 1) => ({ done: gold(all.filter(test).slice(0, n)) }),
    stats = o => ({ stats: o });
  const ONE = {
    key: car,
    medal: done(() => true),
    gold: done(() => true),
    road: stats({ km: 10 }),
    fast: stats({ topKmh: 200 }),
    flash: { traps: { 'trap-gaien': 140 } },
    race: done(e => e.type === 'race'),
    duel: done(e => e.type === 'duel'),
    boss: done(e => e.boss),
    final: done(e => e.id === 'final'),
    clock: done(e => e.type === 'time', 5),
    drag: done(e => e.drag),
    slip: stats({ driftBest: 1000 }),
    dance: stats({ driftBest: 5000 }),
    arc: done(e => e.type === 'drift'),
    bloom: done(e => e.type === 'drift', 6),
    pair: done(e => e.lead),
    chain: stats({ skillBest: 10000 }),
    town: done(e => e.road === 'hakusan'),
    tofu: done(e => e.type === 'tofu'),
    street: done(e => e.city),
    ways: done(e => e.open),
    jump: { jumps: jumpers.slice(0, 1) },
    nights: { nightly: { day: '2026-12-10', list: [], streak: 3, last: '2026-12-10' } },
    pass: done(e => e.road === 'pass'),
    moon: done(e => e.road === 'pass', 3),
    down: done(e => e.id === 'pass5'),
    ridge: { traps: { 'trap-pass': 120 } },
    drain: { book: { momo: { gutter: 1 } } },
    artisan: { book: { momo: { gutter: 20 } } },
    away: stats({ escapes: 1 }),
    shadow: stats({ escapes: 10 }),
    patrol: done(e => e.type === 'patrol'),
    fare: { taxi: { n: 1 } },
    dark: done(e => e.dark),
    train: done(e => e.type === 'train'),
    battle: { rec: { riku: [1, 0] } },
    meet: { ...car, shownRoof: 0 },
    bar: { done: ev(e => e.boss), story: { step: 1 } },
    errand: { done: ev(e => e.boss), story: { step: 99, side: 'house', best: { [JOBS[0].id]: 60 } } },
    reply: { mail: { r: { riku: [1, 0] } } },
    stake: { slip: { n: 1, won: [Object.keys(RIVALS)[0]] } },
    two: { cars: { tsubame: {}, momo: {} } },
    all: { cars: Object.fromEntries(CAR_IDS.map(id => [id, {}])) },
    barn: { cars: { 'find-momo': {} } },
    wrench: { cars: { tsubame: { parts: { tyres: 1 } } } },
    top: { cars: { tsubame: { parts: { tyres: 3 } } } },
    paint: { cars: { tsubame: { design: DESIGN } } },
    ten: done(() => true, 10),
    forty: done(() => true, 40),
    hoard: done(() => true, 25),
    far: stats({ km: 500 }),
    page: { book: { momo: Object.fromEntries(BOOK.momo.map(q => [q.kind, q.need])) } },
    dawn: { done: gold(EVENTS.slice(0, 60)), dawn: full().dawn },
    engine: { legend: { n: 3, won: 1 } },
    mirror: done(e => e.id === 'shadow6'),
    lantern: { done: ev(e => e.boss), story: full().story, stash: { [HOT[0].id]: 1 } },
    demon: { done: gold(EVENTS.filter(e => e.myth === 'shuten')) },
    sunrise: { ending: 2 },
    beyond: { cars: { tsubame: { parts: Object.fromEntries(PART_IDS.map(p => [p, 4])) } }, proto: { seen: 1 } },
  };
  const no = S.STAMPS.filter(t => !ONE[t.id] || !have(load(ONE[t.id])).has(t.id)).map(t => t.id);
  ok('each from a save of its own', no.length === 0, no);
  ok('a found car as it comes is not a tuned one', !have(load({ finds: { at: { momo: 1 } }, cars: { 'find-momo': { parts: FINDS[0].parts } } })).has('wrench'));
  ok('losses alone win nothing', !have(load({ rec: { riku: [0, 5] }, mail: { r: { riku: [0, 3] } } })).has('battle'));
}
{
  // an old save: its stamps and its pay, once, however often it is loaded
  const old = { cash: 1000, cars: { tsubame: {} }, current: 'tsubame', done: gold(all.slice(0, 30)), stats: { km: 120, topKmh: 230, escapes: 2 }, traps: { 'trap-gaien': 200 } };
  let c = load(old);
  const stamps = have(c),
    full = S.PAGES.map((p, i) => (p.stamps.every(t => stamps.has(t.id)) ? S.PAGE_PAY[i] : 0)).reduce((a, b) => a + b, 0),
    cash = c.state.cash;
  ok('the old save has stamps at once', stamps.size > 8, stamps.size);
  const first = S.pay(c, K);
  S.mark(c.state, S.pending(c, K));
  ok('it is paid for its full pages', full > 0 && c.state.cash === cash + full && first.length >= 1, `${c.state.cash - cash} ${full}`);
  for (let i = 0; i < 5; i++) {
    c = load(c.toJSON());
    S.pay(c, K);
    S.mark(c.state, S.pending(c, K));
  }
  ok('once only, across reloads', c.state.cash === cash + full && S.pending(c, K).length === 0, c.state.cash - cash - full);
  ok('the save is read back whole', reads(c.toJSON()));
  // what has been inked stays, though what earned it is gone
  c = load({ cars: { tsubame: {}, momo: {} } });
  S.mark(c.state, S.pending(c, K));
  delete c.state.cars.momo;
  ok('a stamp stays', have(load(c.toJSON())).has('two'));
}
{
  // the whole book, once
  let c = load(full());
  const cash = c.state.cash,
    sum = S.PAGE_PAY.reduce((a, b) => a + b, 0) + S.BOOK_PAY;
  S.pay(c, K);
  ok('the whole book', c.state.cash === cash + sum && c.state.stamps.book === 1, c.state.cash - cash);
  c = load(c.toJSON());
  ok('and never again', S.pay(c, K).length === 0 && c.state.cash === cash + sum);
  ok('read back whole', reads(c.toJSON()));
  c.replace(null);
  ok('a new game has none of it', !c.state.stamps);
}
{
  // 300 random saves: nothing breaks, nothing is paid twice, a stamp never comes off
  let seed = 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    some = o => Object.fromEntries(Object.entries(o).filter(() => rnd() < 0.5));
  let fine = 0;
  for (let n = 0; n < 300; n++) {
    const d = some(full());
    if (d.cars) d.cars = some(d.cars);
    if (d.done) d.done = some(d.done);
    if (d.stats) d.stats = Object.fromEntries(Object.entries(d.stats).map(([k, v]) => [k, v * rnd()]));
    const c = load(d),
      was = have(c),
      cash = c.state.cash,
      paid = S.pay(c, K).reduce((a, p) => a + p.cash, 0);
    S.mark(c.state, S.pending(c, K));
    const d2 = load(c.toJSON()),
      now = have(d2);
    if (c.state.cash === cash + paid && S.pay(d2, K).length === 0 && [...was].every(id => now.has(id)) && now.size === was.size && reads(c.toJSON())) fine++;
  }
  ok('300 random saves', fine === 300, fine);
}
{
  const junk = [null, 1, 'x', [], [1], {}, { got: 'key' }, { got: [1, null, 'nothing', '__proto__', 'constructor'] }, { paid: [0, 11, 1.5, '1', -1] }, { got: {}, paid: {}, book: 'yes' }];
  ok('broken stamp fields are dropped', junk.every(j => !load({ stamps: j }).state.stamps));
  const c = load({ stamps: { got: ['key', 'key', 'zzz'], paid: [2, 2, 40], book: 2 } });
  ok('and the good part kept', JSON.stringify(c.state.stamps) === '{"got":["key"],"paid":[2]}', JSON.stringify(c.state.stamps));
  let fine = true;
  for (const v of [null, 1, 'x', [], {}, { a: 1 }, NaN])
    for (const k of Object.keys(full()).concat('stamps'))
      try {
        const x = load({ [k]: v });
        S.pay(x, K);
        have(x);
      } catch (e) {
        fine = k + ' ' + e.message;
      }
  ok('a broken field elsewhere never stops the book', fine === true, fine);
}
console.log(bad ? `${bad} WRONG` : 'stamps: all right');
process.exit(bad ? 1 : 0);
