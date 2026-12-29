// node tools/lot.mjs : the second-hand lot (js/lot.js), Node only. Ratings and classes, prices, no car better than its class, buying
// chapter by chapter, parts, engine swaps and going back at random, what the events ask, old and broken saves. Exits with 1.
import * as K from '../js/career.js';
import { LOT_IDS as LATER_IDS, LOT_FROM, LOT_SAYS, isLot, isUsed } from '../js/lot.js';
import { lapTime } from '../js/drive.js';
import { bendAt } from '../js/gen.js';
import { reads } from '../js/readable.js';
const { Career, CAR_STATS, CAR_IDS, PART_IDS, EVENTS, ALL3, CLASSES } = K;
// the second-hand cars alone: other cars beyond the seven (new ones, imports) have tools/car.mjs
const LOT_IDS = LATER_IDS.filter(isUsed);
let bad = 0;
const seen = new Set();
const ok = (v, what) => {
  if (v) return;
  bad++;
  if (!seen.has(what)) console.log('FAIL', what);
  seen.add(what);
};
const flat = o =>
  JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

// ---------- the table ----------
ok(CAR_IDS.join() === 'momo,tsubame,royale,kagero,suisei,raiden,gekko', 'the list of the seven is still the seven');
ok(LOT_IDS.length === 3 && !Object.keys(CAR_STATS).some(isLot), 'the three stand beside the table, not in its lists');
const price = id => CAR_STATS[id].price,
  X = Object.fromEntries(PART_IDS.map(p => [p, 4])),
  lap = (id, skill) => lapTime(K.specOf(id), bendAt, 6420, 6420, { skill, line: 0.62 });
ok(CAR_IDS.every(id => price('hakobi') < price(id)), 'the truck is the cheapest car');
ok(price('kagero') < price('shirakaba') && price('shirakaba') < price('suisei'), 'the estate costs between Kagero and Suisei');
ok(price('raiden') < price('shinkiro') && price('shinkiro') < price('gekko'), 'the wedge costs between Raiden and Gekko');
for (const id of LOT_IDS) {
  const c = CAR_STATS[id],
    r = K.ratingOf(id, {}),
    same = CAR_IDS.filter(k => CAR_STATS[k].cls === c.cls);
  ok(r.class === c.cls, `${id} is class ${c.cls} (${r.class} ${r.pi})`);
  ok(LOT_SAYS[id] && LOT_FROM[id], id + ' has words and a chapter');
  for (const skill of [0.8, 0.9, 1]) {
    const best = Math.min(...same.map(k => lap(k, skill))),
      mine = lap(id, skill);
    ok(mine > best * 0.99, `${id} at skill ${skill}: ${mine.toFixed(1)} s, the best of class ${c.cls} ${best.toFixed(1)} s`);
  }
  const full = K.ratingOf(id, ALL3),
    x = K.ratingOf(id, { ...X, swap: 1 });
  ok(x.class === 'X' && full.pi > r.pi && x.pi > full.pi, `${id}: parts and swap up to class X`);
  console.log(`${id.padEnd(10)} ${c.cls} ${r.pi}, all parts ${full.class} ${full.pi}, everything ${x.class} ${x.pi}; ${price(id).toLocaleString('en')} yen; a lap ${lap(id, 0.9).toFixed(1)} s, best of its class ${Math.min(...same.map(k => lap(k, 0.9))).toFixed(1)}`);
}
ok(K.ratingOf('shirakaba', {}).pi > K.ratingOf('kagero', {}).pi, 'the estate is near the top of class C');

// ---------- buying, chapter by chapter ----------
const at = chapter => {
  const c = new Career({ cash: 5e7, cars: { momo: {} }, current: 'momo' });
  for (const e of EVENTS) if (e.chapter < chapter && !e.beside) c.state.done[e.id] = { medal: 'gold', best: 90 };
  return c;
};
for (let n = 1; n <= 5; n++) {
  const c = at(n);
  ok(c.chapter() === n, 'chapter ' + n);
  for (const id of LOT_IDS) {
    const cash = c.state.cash,
      r = c.buyCar(id);
    ok(r.ok === n >= LOT_FROM[id], `chapter ${n}: ${id} ${r.ok ? 'sold' : 'not sold'}`);
    ok(cash - c.state.cash === (r.ok ? price(id) : 0), `${id}: paid its price, or nothing`);
    ok(!c.buyCar(id).ok, 'never twice');
  }
}
const poor = new Career({ cash: price('hakobi') - 1, cars: { momo: {} }, current: 'momo' });
ok(!poor.buyCar('hakobi').ok && !poor.owns('hakobi') && poor.state.cash === price('hakobi') - 1, 'one yen short');

// ---------- parts, swaps and saves at random ----------
let s = 46;
const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
let swaps = 0;
for (let run = 0; run < 1500; run++) {
  const id = LOT_IDS[run % 3],
    c = new Career({ cash: 9e7, cars: { [id]: {} }, current: id }),
    worth = () => K.carValue(id, K.ownedParts(c.car));
  if (rnd() < 0.4) for (const e of EVENTS) if (!e.beside) c.state.done[e.id] = { medal: 'gold', best: 90 };
  for (let i = 0; i < 40; i++) {
    const p = PART_IDS[(rnd() * 9) | 0],
      was = [worth(), c.state.cash],
      q = rnd();
    if (q < 0.5) c.buyPart(id, p);
    else if (q < 0.8) c.fitPart(id, p, (rnd() * 4) | 0);
    else if (q < 0.84) swaps += c.buySwap(id).ok ? 1 : 0;
    else if (q < 0.9) c.setSetup(id, 'fd', 3 + rnd() * 2);
    else c.setLook(id, { paint: (rnd() * 8) | 0 });
    if (q < 0.8) ok(was[1] - c.state.cash === worth() - was[0], 'money spent is parts gained');
    ok(c.state.cash >= 0 && Number.isFinite(c.rating(id).pi) && CLASSES.includes(c.rating(id).class), 'a sound state');
  }
  const text = JSON.stringify(c);
  ok(flat(new Career(text).state) === flat(c.state), 'any state comes back the same');
  ok(reads(JSON.parse(text)), 'and this copy can take it whole');
}
ok(swaps > 50, `engine swaps bought (${swaps})`);

// ---------- old and broken saves ----------
const old = JSON.stringify(new Career({ cash: 1234567, cars: { kagero: { parts: { engine: 2 } } }, current: 'kagero' }));
ok(!LOT_IDS.some(id => old.includes(id)), 'an older save gets no new key');
ok(new Career(old).buyCar('hakobi').ok, 'and simply finds the truck for sale');
for (const c of [null, 1, 'x', [], { parts: { engine: 99, zz: 1, swap: 7 } }, { parts: null, look: 'red', owned: 3, tale: 9, had: { engine: -4 } }]) {
  const k = new Career({ cash: 5, cars: { hakobi: c, shinkiro: {}, nonsense: {} }, current: 'hakobi' });
  ok(k.state.cash === 5 && k.owns('shinkiro') && !k.owns('nonsense') && Number.isFinite(k.rating(k.state.current).pi), 'a bad car in the save: ' + JSON.stringify(c));
  ok(flat(new Career(JSON.stringify(k)).state) === flat(k.state), 'and it settles');
}

// ---------- their events ----------
const mine = EVENTS.filter(e => e.only && isUsed(e.only));
ok(mine.length === 3 && LOT_IDS.every(id => mine.some(e => e.only === id)), 'one event for each');
ok(EVENTS.slice(-3).every(e => e.only) || EVENTS.indexOf(mine[0]) > EVENTS.findLastIndex(e => e.myth), 'after all the others');
for (const e of mine) {
  const c = at(e.chapter),
    cheap = Math.min(...EVENTS.filter(x => x.chapter === e.chapter && !x.beside && !x.only).map(x => x.reward.cash));
  c.state.fans = 1e6;
  ok(e.beside && e.late, e.id + ' counts for nothing else');
  ok(e.reward.cash >= cheap, `${e.id} pays ${e.reward.cash}, the least of its chapter ${cheap}`);
  ok(!c.eligible(e.id).ok && /only/.test(c.eligible(e.id).why), `${e.id}: not in another car`);
  c.addCar(e.only);
  c.state.current = e.only;
  ok(c.eligible(e.id).ok, `${e.id}: open in its own car: ${c.eligible(e.id).why}`);
  ok(LOT_FROM[e.only] <= e.chapter, e.id + ' never waits for a car that is not for sale');
  if (e.type === 'time') console.log(`${e.id}: par ${e.par ?? ''} in ${e.only}, pays ${e.reward.cash.toLocaleString('en')}`);
}
// chapters and the finale do not wait for them
const c = at(5);
ok(c.chapter() === 5 && !mine.some(e => c.state.done[e.id]), 'no chapter waits for them');
console.log(bad ? bad + ' failed' : 'second-hand lot ok');
process.exit(bad ? 1 : 0);
