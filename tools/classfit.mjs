// node tools/classfit.mjs [BRUTE=6] : quick downgrade (js/classfit.js), Node only. Random garages of every car: each set is in the class it
// names, only owned parts, free, nothing lost, back again, cards of events; for some garages every set there is is driven and compared.
// Exits with 1.
import { Career, CAR_IDS, CLASSES, PART_IDS, specOf, ratingOf } from '../js/career.js';
import { LOT_IDS } from '../js/lot.js';
import { MYTHS } from '../js/myths.js';
import { weight } from '../js/guard.js';
import { withMods } from '../js/stash.js';
import { stages, setFor, wear, lapOf } from '../js/classfit.js';
const brute = +(process.argv.find(a => a.startsWith('BRUTE='))?.slice(6) ?? 6),
  ids = [...CAR_IDS, ...LOT_IDS],
  seen = new Set();
let bad = 0,
  s = 7,
  slow = 0,
  sum = 0,
  runs = 0,
  worst = 0;
const ok = (v, what) => {
    if (v) return;
    bad++;
    if (!seen.has(what)) console.log('FAIL', what);
    seen.add(what);
  },
  rnd = () => (s = (s * 48271) % 2147483647) / 2147483647,
  at = r => CLASSES.indexOf(r.class ?? r);
const garage = (id, most, some = 1) => {
  const parts = {},
    had = {};
  for (const p of PART_IDS) {
    const own = rnd() < some ? (rnd() * (most + 1)) | 0 : 0,
      on = (rnd() * (own + 1)) | 0;
    if (on) parts[p] = on;
    if (own > on) had[p] = own;
  }
  const guard = rnd() < 0.4 ? { cage: { own: 2, on: 2 }, cooler: { own: 1, on: 1 } } : undefined;
  return new Career({ cash: 5e5, cars: { [id]: { parts, had, ...(guard ? { guard } : {}) } }, current: id });
};
for (let run = 0; run < ids.length * 6; run++) {
  const id = ids[run % ids.length],
    k = garage(id, run % 3 ? 3 : 4),
    before = JSON.stringify(k),
    t = performance.now(),
    list = stages(k, id),
    ms = performance.now() - t;
  if (run > 5) ((slow = Math.max(slow, ms)), (sum += ms), runs++);
  ok(JSON.stringify(k) === before, 'looking changes nothing');
  const own = p => k.ownedLevel(id, p);
  ok(!list.length === PART_IDS.every(p => !own(p)), 'something to offer when there are parts');
  if (!list.length) continue;
  ok(list.every((x, i) => !i || at(x.cls) < at(list[i - 1].cls)), 'each class once, strongest first');
  ok(list.every((x, i) => i < 2 || x.time > list[i - 1].time), 'a higher class is faster: ' + id);
  ok(at(list[0].cls) === at(k.ratingOf(id, Object.fromEntries(PART_IDS.map(p => [p, own(p)])))), 'up to the best there is');
  ok(list.some(x => at(x.cls) === at(k.rating(id))), 'the class it is in now is there');
  const c = new Career(before);
  for (const x of [...list, list[0]]) {
    const y = stages(c, id).find(q => q.cls === x.cls);
    ok(wear(c, id, y).ok, 'can be fitted');
    ok(c.rating(id).class === x.cls && c.rating(id).pi === x.rating.pi, 'the class it says');
    ok(c.state.cash === k.state.cash && PART_IDS.every(p => c.ownedLevel(id, p) === own(p)), 'free, and nothing lost');
    ok(stages(c, id).find(q => q.cls === x.cls).fitted, 'then it is what is fitted');
    const again = new Career(JSON.stringify(c));
    ok(PART_IDS.every(p => again.level(id, p) === c.level(id, p) && again.ownedLevel(id, p) === own(p)), 'saved and read again');
  }
  for (const cls of CLASSES.slice(0, 5)) {
    const x = setFor(k, id, cls);
    if (at(k.rating(id)) <= at(cls)) ok(!x, 'nothing to do when it is allowed');
    else ok(x ? at(x.rating) <= at(cls) : at(ratingOf(id, {})) > at(cls), 'an event of a lower class can be entered');
  }
}
// against every set there is
for (let run = 0; run < brute; run++) {
  const id = ids[(run * 5) % ids.length],
    k = garage(id, 3, 0.75),
    kg = weight(k.state.cars[id]),
    list = stages(k, id),
    best = {};
  let n = 0;
  const go = (i, lv) => {
    if (i === PART_IDS.length) {
      n++;
      const sp = withMods(specOf(id, lv), k.mods(id)),
        t = lapOf({ ...sp, mass: sp.mass + kg }),
        c = k.ratingOf(id, lv).class;
      if (!(best[c]?.t < t)) best[c] = { t, lv };
      return;
    }
    for (let q = 0; q <= k.ownedLevel(id, PART_IDS[i]); q++) go(i + 1, { ...lv, [PART_IDS[i]]: q });
  };
  go(0, {});
  ok(Object.keys(best).length === list.length, 'every class there is: ' + id);
  // the strongest class is simply everything there is
  for (const x of list.slice(1)) {
    const off = x.time - best[x.cls].t;
    worst = Math.max(worst, off);
    ok(off < 0.2, `${id} class ${x.cls}: ${off.toFixed(3)} s slower than the best set`);
  }
  console.log(id, n + ' sets', list.map(x => `${x.cls} ${x.rating.pi} ${x.time.toFixed(2)}s`).join(', '));
}
for (const m of MYTHS) {
  const k = new Career({ cars: { momo: {} }, current: 'momo' });
  k.state.cars[m.id] = { parts: {}, look: {} };
  ok(!stages(k, m.id).length, 'nothing for a car nobody sells');
}
ok(!stages(new Career({ cars: { momo: {} }, current: 'momo' }), 'raiden').length, 'nothing for a car that is not yours');
console.log(`worst ${worst.toFixed(3)} s behind the best, ${(sum / runs).toFixed(0)} ms on average, ${slow.toFixed(0)} at most`);
console.log(bad ? bad + ' failed' : 'classfit ok');
process.exit(bad ? 1 : 0);
