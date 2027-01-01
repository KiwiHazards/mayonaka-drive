// node tools/upgrades.mjs : quick upgrades (js/upgrades.js), Node only. Every car, random parts and money: what is offered costs what it
// says, never more than there is, gets to the class it names, and no cheaper set does (tried one by one). Money spent is parts gained,
// no token is spent unasked, nothing taken off is lost. Exits with 1.
import { Career, CAR_IDS, CLASSES, PART_IDS, TOP_LEVEL, X_LEVEL, carValue, ownedParts, ratingOf } from '../js/career.js';
import { LOT_IDS } from '../js/lot.js';
import { offers, fit, complete } from '../js/upgrades.js';
import { MYTHS } from '../js/myths.js';
let bad = 0;
const seen = new Map(),
  ok = (v, what) => {
    if (v) return;
    bad++;
    if (!seen.has(what)) console.log('FAIL', what);
    seen.set(what, 1);
  };
let s = 11;
const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647,
  at = r => CLASSES.indexOf(r.class),
  price = (k, id, lv) => PART_IDS.reduce((a, p) => a + [1, 2, 3].reduce((b, n) => b + (n > k.ownedLevel(id, p) && n <= (lv[p] || 0) ? k.partPrice(id, p, n) : 0), 0), 0);
const ids = [...CAR_IDS, ...LOT_IDS],
  count = {};
let slow = 0,
  runs = 0;
for (let run = 0; run < 1200; run++) {
  const id = ids[run % ids.length],
    parts = {},
    had = {};
  for (const p of PART_IDS) {
    const n = (rnd() * (run % 3 ? 4 : 2)) | 0;
    if (n) parts[p] = n;
    if (run % 5 === 0 && n < 3 && rnd() < 0.3) had[p] = n + 1;
  }
  const k = new Career({ cash: Math.round((rnd() ** 3 * 9e6) / 1000) * 1000, cars: { [id]: { parts, had } }, current: id }),
    cash = k.state.cash,
    before = k.rating(id),
    t = performance.now(),
    list = offers(k, id);
  slow = Math.max(slow, runs++ > 20 ? performance.now() - t : 0);
  ok(k.state.cash === cash, 'looking costs nothing');
  for (const x of list) {
    count[x.kind] = (count[x.kind] || 0) + 1;
    ok(x.changes.length > 0, 'something in it: ' + x.kind);
    ok(x.cost === price(k, id, x.parts), 'its price: ' + x.kind);
    ok(!x.token, 'no token in it: ' + x.kind);
    ok(x.rating.pi >= before.pi, 'never a worse rating: ' + x.kind);
    ok(PART_IDS.every(p => (x.parts[p] || 0) >= k.level(id, p)), 'takes nothing off: ' + x.kind);
    const c = new Career(JSON.stringify(k)),
      worth = carValue(id, ownedParts(c.state.cars[id])),
      r = fit(c, id, x);
    ok(r.ok === x.cost <= cash, 'can be paid for or not: ' + x.kind);
    ok(cash - c.state.cash === carValue(id, ownedParts(c.state.cars[id])) - worth, 'money spent is parts gained: ' + x.kind);
    if (r.ok) ok(c.rating(id).pi === x.rating.pi && cash - c.state.cash === x.cost, 'as it said: ' + x.kind);
    else ok(JSON.stringify(c) === JSON.stringify(k), 'without the money nothing happens: ' + x.kind);
    ok(PART_IDS.every(p => c.ownedLevel(id, p) >= k.ownedLevel(id, p)), 'nothing lost: ' + x.kind);
  }
  const of = kind => list.find(x => x.kind === kind),
    full = PART_IDS.every(p => k.ownedLevel(id, p) >= TOP_LEVEL);
  ok(!of('store') || of('store').cost === 0, 'your own parts are free');
  ok(full || !!of('next') !== !!of('store'), 'your own parts first, or a part to recommend');
  if (of('spend')) ok(of('spend').cost <= cash && (!of('next') || of('next').cost > cash || of('spend').rating.pi >= of('next').rating.pi), 'the money goes at least as far as one part');
  // the cheapest way to the next class, against every set there is
  const own = Object.fromEntries(PART_IDS.map(p => [p, k.ownedLevel(id, p)])),
    want = at(k.ratingOf(id, { ...parts, ...own })) + 1;
  if (run % 12 === 0) {
    let least = Infinity,
      most = 0;
    const go = (i, lv) => {
      if (i === PART_IDS.length) {
        const c = price(k, id, lv);
        if (c >= least && c > cash) return;
        const q = ratingOf(id, lv);
        if (at(q) >= want) least = Math.min(least, c);
        if (c <= cash) most = Math.max(most, q.pi);
        return;
      }
      for (let n = own[PART_IDS[i]]; n <= 3; n++) go(i + 1, { ...lv, [PART_IDS[i]]: n });
    };
    go(0, {});
    const way = of('class') || (least < Infinity && list.find(x => at(x.rating) >= want));
    ok(!!way === least < Infinity, 'a way to the next class is offered when there is one');
    if (way) ok(way.cost === least, `the cheapest way: ${way.cost} and ${least}`);
    const reach = Math.max(...list.filter(x => x.cost <= cash).map(x => x.rating.pi), k.rating(id).pi);
    ok(reach >= most - 1, `the most for the money: ${reach} and ${most}`);
  }
}
// pressing the recommended part again and again ends with everything money buys, and then with prototypes, one token each
{
  const k = new Career({ cash: 1e12, cars: { kagero: {} }, current: 'kagero' });
  let n = 0,
    x;
  while ((x = offers(k, 'kagero').find(o => o.kind === 'next')) && n++ < 99) ok(fit(k, 'kagero', x).ok, 'one after the other');
  ok(n === 27 && complete({ parts: k.car.parts }) && !offers(k, 'kagero').length, 'twenty-seven parts, then nothing: ' + n);
  Object.defineProperty(k, 'tokens', { get: () => 2 });
  x = offers(k, 'kagero');
  ok(x.length === 1 && x[0].token && x[0].changes[0].to === X_LEVEL, 'with a token: a prototype part');
}
for (const m of MYTHS) {
  const k = new Career({ cash: 1e9, cars: { momo: {} }, current: 'momo' });
  k.state.cars[m.id] = { parts: {}, look: {} };
  ok(!offers(k, m.id).length, 'nothing for a car nobody sells');
}
ok(!offers(new Career({ cars: { momo: {} }, current: 'momo' }), 'raiden').length, 'nothing for a car that is not yours');
console.log(JSON.stringify(count), `slowest ${slow.toFixed(1)} ms`);
console.log(bad ? bad + ' failed' : 'upgrades ok');
process.exit(bad ? 1 : 0);
