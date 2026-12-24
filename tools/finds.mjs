// node tools/finds.mjs [RUNS] : barn finds' rules and money, in Node. Random sequences of rumour, find, restore, buy,
// reload and broken saves against a second set of books; an old save; not enough money; pacing for an average player.
const { Career, CAR_STATS, CAR_IDS, EVENTS, modelOf } = await import('../js/career.js'),
  F = await import('../js/finds.js'),
  { HULL } = await import('../js/crash.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && bad++ < 20) console.log('FAIL', what);
};
// with keys sorted: the order parts were bought in is not kept by any save
const sorted = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v),
  J = c => JSON.stringify(sorted(c.toJSON()));

// ---- the data
ok(F.FINDS.length >= 5 && F.FINDS.length <= 6, 'five or six finds');
ok(Object.keys(CAR_STATS).length === 7 && CAR_IDS.length === 7, 'the car lists still hold seven');
for (const f of F.FINDS) {
  const price = CAR_STATS[f.model].price,
    total = F.STEPS.reduce((a, _, k) => a + F.stepCost(price, k), 0);
  ok(total < price * 0.6, `${f.id} restoring ${total} of ${price}`);
  ok(modelOf(f.car) === f.model && CAR_STATS[f.car].price === price && HULL[f.car] === HULL[f.model], f.id + ' tables');
  ok(Math.hypot(...f.off) < F.CIRCLE - 40 && Math.hypot(...f.off) > 60, f.id + ' circle offset');
  ok(!new Career().buyCar(f.car).ok, f.id + ' cannot be bought');
}
ok(F.STEPS.map(s => s.name).join() === 'Clean,Body,Engine,Paint', 'steps in order');

// ---- an old save loads as before
const old = { cash: 1234, fans: 5, cars: { tsubame: { parts: { engine: 2 }, look: { paint: 3 }, owned: [] } }, current: 'tsubame', stats: { km: 40 } };
const o = new Career(old),
  { finds, ...rest } = o.toJSON();
ok(JSON.stringify(finds) === '{"at":{},"visits":0,"km":0}', 'old save: empty field');
ok(rest.cash === 1234 && rest.current === 'tsubame' && rest.cars.tsubame.parts.engine === 2 && Object.keys(rest.cars).length === 1, 'old save kept');

// ---- not enough money changes nothing
const poor = new Career({ cash: 10, cars: { momo: {} }, current: 'momo', finds: { at: { raiden: F.FOUND } } });
const before = J(poor);
ok(!poor.restore('raiden').ok && J(poor) === before, 'no money, no change');
ok(!poor.restore('momo').ok && !poor.restore('nothing').ok && !poor.restore('__proto__').ok && J(poor) === before, 'not found, no change');

// ---- owning the model: the find stands beside it and neither touches the other
const two = new Career({ cash: 9e7, cars: { tsubame: { parts: { engine: 3 }, look: { paint: 4 }, setup: {} } }, current: 'tsubame', finds: { at: { tsubame: 1 } } });
const mine = JSON.stringify(two.state.cars.tsubame);
for (let i = 0; i < 4; i++) ok(two.restore('tsubame').ok, 'restore ' + i);
ok(!two.restore('tsubame').ok, 'no fifth step');
ok(two.owns('tsubame') && two.owns('find-tsubame') && JSON.stringify(two.state.cars.tsubame) === mine, 'both kept');
ok(two.state.current === 'tsubame', 'the car being driven stays');
two.select('find-tsubame');
ok(two.buyPart('find-tsubame', 'engine').ok && two.setLook('find-tsubame', { paint: 2 }).ok, 'tune the found car');
ok(JSON.stringify(two.state.cars.tsubame) === mine, 'the other is untouched');
ok(new Career(J(two)).state.current === 'find-tsubame' && J(new Career(J(two))) === J(two), 'round trip');
ok(EVENTS.every(e => typeof two.eligible(e.id).ok === 'boolean') && two.spec('find-tsubame').power > 0, 'events and spec');

// ---- broken saves
for (const finds of [null, 7, 'x', [], { at: null }, { at: 'x' }, { at: { momo: 'soon' } }, { at: { momo: -3, kagero: 99, nobody: 2 } }, { visits: -1, km: 'far' }]) {
  const c = new Career({ cash: 500, cars: { momo: {}, 'find-royale': { parts: { engine: 1 } } }, current: 'find-royale', finds });
  ok(c.state.cash === 500 && c.owns('momo') && c.owns('find-royale') && c.state.current === 'find-royale', 'broken ' + JSON.stringify(finds));
  ok(c.state.finds.at.royale === F.DONE && !c.restore('royale').ok, 'a car in the garage is finished: ' + JSON.stringify(finds));
  for (const [id, v] of Object.entries(c.state.finds.at)) ok(F.FIND[id] && v >= 0 && v <= F.DONE, 'range ' + id + v);
  if (c.state.finds.at.kagero === F.DONE) ok(c.owns('find-kagero'), 'finished means owned');
}
ok(new Career({ finds: { at: { suisei: F.DONE } } }).state.current === 'find-suisei', 'finished without its car: given back');

// ---- random sequences: money and cars against a second set of books
let seed = 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  pick = a => a[(rnd() * a.length) | 0];
const RUNS = +(process.argv[2] || 2000),
  count = { rumour: 0, found: 0, step: 0, refused: 0, reload: 0, broken: 0 };
for (let run = 0; run < RUNS; run++) {
  seed = run + 1;
  let c = new Career({ cash: (rnd() * 4e6) | 0, cars: { momo: {} }, current: 'momo' });
  let cash = c.state.cash;
  const at = {},
    cars = new Set(['momo']);
  for (let step = 0; step < 150; step++) {
    const what = (rnd() * 10) | 0,
      f = pick(F.FINDS);
    if (what === 0) {
      c.drive(rnd() * 60);
      if (rnd() < 0.4) c.state.finds.visits++;
      if (rnd() < 0.5) c.state.done[pick(EVENTS.filter(e => !e.myth)).id] = { medal: 'gold', best: 100 };
    } else if (what === 1) {
      const n = c.rumour();
      if (n) {
        ok(at[n.id] === undefined, 'heard twice');
        at[n.id] = 0;
        count.rumour++;
      }
    } else if (what === 2) {
      const done = F.discover(c.state, f.id);
      ok(done === (at[f.id] === 0), 'discover ' + run);
      if (done) ((at[f.id] = 1), count.found++);
    } else if (what <= 4) {
      const n = at[f.id],
        cost = n >= 1 && n < 5 ? F.stepCost(CAR_STATS[f.model].price, n - 1) : null,
        r = c.restore(f.id);
      ok(r.ok === (cost !== null && cash >= cost), 'restore ' + run);
      if (r.ok) {
        cash -= cost;
        at[f.id] = n + 1;
        if (n + 1 === 5) cars.add(f.car);
        count.step++;
      } else count.refused++;
    } else if (what === 5) {
      const add = (rnd() * 9e5) | 0;
      c.state.cash += add;
      cash += add;
    } else if (what === 6) {
      const id = pick(CAR_IDS),
        r = c.buyCar(id);
      if (r.ok) ((cash -= CAR_STATS[id].price), cars.add(id));
    } else if (what === 7) {
      c.select(pick([...cars]));
    } else if (what === 8) {
      const text = J(c);
      c = new Career(text);
      ok(J(c) === text, 'reload changes nothing ' + run);
      count.reload++;
    } else if (rnd() < 0.3) {
      // the finds field comes back damaged: no money or car may go, and no finished car is charged again
      const s = c.toJSON();
      s.finds = pick([null, 'junk', { at: 5 }, { at: {} }, { ...s.finds, km: NaN, visits: {} }]);
      c = new Career(s);
      count.broken++;
      for (const x of F.FINDS)
        if (at[x.id] < 5 && !s.finds?.at?.[x.id]) c.state.finds.at[x.id] === undefined ? delete at[x.id] : (at[x.id] = c.state.finds.at[x.id]);
    }
    ok(c.state.cash === cash, `money ${run}:${step} ${what} ${c.state.cash} ${cash}`);
    ok([...cars].every(id => c.owns(id)) && Object.keys(c.state.cars).length === cars.size, `cars ${run}:${step} ${what}`);
    for (const x of F.FINDS) ok(c.state.finds.at[x.id] === at[x.id], `stage ${x.id} ${run}:${step} ${what}`);
    if (bad > 20) break;
  }
}
console.log(`${RUNS} random runs:`, JSON.stringify(count));

// ---- pacing: an average player, a two minute event, 1.4 km of driving for it, two events in three won, a shop now and then
{
  const c = new Career({ cars: { tsubame: {} }, current: 'tsubame' }),
    at = [];
  let minute = 0,
    n = 0;
  for (; minute < 400 && at.length < F.FINDS.length; minute++) {
    c.drive(1.6); // about 100 km an hour, stops and menus included
    if (minute % 3 === 2 && n < EVENTS.length) c.state.done[EVENTS[n++].id] = { medal: 'bronze', best: 100 };
    if (minute % 20 === 19) c.state.finds.visits++;
    const f = c.rumour();
    if (f) at.push(minute);
  }
  console.log('rumours at minute', at.join(', '));
  ok(at[0] <= 30, 'first rumour within 30 minutes');
  ok(at.length === F.FINDS.length, 'all heard');
  ok(at.every((m, i) => !i || m - at[i - 1] >= 20 && m - at[i - 1] <= 45), 'about half an hour apart');
  const idle = new Career({ cars: { momo: {} }, current: 'momo' });
  let m = 0;
  while (!idle.rumour() && m < 100) (idle.drive(1.6), m++);
  console.log('only driving, no events: first rumour at minute', m);
  ok(m <= 30, 'driving alone brings the first one too');
}
ok(F.canStart({ mode: 'roam' }) && !['run', 'grid', 'show', 'done', 'off'].some(mode => F.canStart({ mode })), 'free roam only');
ok(['ev', 'menu', 'photo', 'fade', 'lesson'].every(k => !F.canStart({ mode: 'roam', [k]: true })), 'nothing while busy');
console.log(bad ? `${bad} FAILURES` : 'barn finds: all good');
process.exit(bad ? 1 : 0);
