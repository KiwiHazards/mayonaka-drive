// node tools/carhealth.mjs : how healthy and how tough a car is (js/carhealth.js), without the game. Exits with 1 when something is wrong.
//   the ordinary car as in tools/armour.mjs, every tougher part raises toughness and no gear does, armoured cars above ordinary ones,
//   the advice, health as on the road, a part for every part, and every name round every car's drawing at a place on that car
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: k => delete store[k] };
const H = await import('../js/carhealth.js'),
  G = await import('../js/guard.js'),
  D = await import('../js/harm.js'),
  { RECORDS } = await import('../js/carlist.js'),
  { drawing } = await import('../js/damageplan.js'),
  { HULL } = await import('../js/crash.js'),
  { planOf } = await import('../js/fleet.js');
let bad = 0;
const ok = (v, what, more = '') => v || (bad++, console.log('WRONG', what, more));
const on = (list, n) => ({ guard: Object.fromEntries(list.map(g => [g, { own: n, on: n }])) }),
  say = (name, t) => console.log(`${name.padEnd(22)} ${(t.less * 100).toFixed(0).padStart(3)}% less  ${t.shields} shields  ${t.word.padEnd(11)}  nose ${t.crashes.nose} sides ${t.crashes.sides} tail ${t.crashes.tail}`);

const plain = H.toughness({}, 'tsubame');
ok(plain.less === 0 && plain.shields === 1, 'an ordinary car is the measure', plain.less);
ok(Object.values(plain.parts).every(v => v === 0), 'and every part of it');
ok(JSON.stringify(plain.crashes) === JSON.stringify(H.STOCK_CRASHES), 'its crashes too');
say('ordinary', plain);
for (const n of [1, 2]) say('all tougher parts ' + n, H.toughness(on(G.TOUGH_IDS, n), 'tsubame'));
for (const g of G.TOUGH_IDS) {
  const [a, b] = [1, 2].map(n => H.toughness(on([g], n), 'tsubame'));
  ok(a.less > 0.004 && b.less > a.less, g + ': each level counts', `${a.less} ${b.less}`);
  for (const p of H.about(g)) ok(b.parts[p] > 0, `${g}: ${p} takes less`);
  ok(H.toughness({ guard: { [g]: { own: 2, on: 0 } } }, 'tsubame').less === 0, g + ': taken out, it does nothing');
}
ok(H.toughness(on(G.GEAR_IDS, 2), 'tsubame').less === 0, 'gear stops no blow');
for (const r of RECORDS.filter(r => r.armour)) {
  const t = H.toughness({}, r.id),
    more = H.toughness(on(G.TOUGH_IDS, 2), r.id);
  say(r.id, t);
  ok(t.shields >= 3 && more.less > t.less && more.shields <= 5, r.id + ': armoured, and better with parts', `${t.shields} ${more.shields}`);
}
// the advice: always something until everything is bought, and it is never gear
const car = {};
for (let i = 0; i < 16; i++) {
  const g = H.bestNext(car, 'tsubame', g => G.priceOf(g, G.owned(car, g) + 1, 4e6));
  if (!ok(g && G.TOUGH_IDS.includes(g), 'something to buy next', i)) break;
  (car.guard ||= {})[g] = { own: G.owned(car, g) + 1, on: G.owned(car, g) + 1 };
}
ok(H.bestNext(car, 'tsubame', () => 1) === null, 'and nothing when all is bought');
// health
const list = o => D.PARTS.map(p => o[p] || 0);
ok(H.condition({}).word === 'As good as new' && !H.condition({}).worst, 'a whole car');
for (const o of [{ engine: 40 }, { frame: 80 }, { fl: 90 }, { fl: 90, rr: 60 }, { brakes: 70 }, { front: 80 }, { wires: 10 }]) {
  const c = H.condition({ harm: list(o) });
  ok(Math.abs(c.left - D.health(Object.assign(D.whole(), Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / 100]))))) < 1e-9, 'health as on the road', JSON.stringify(o));
  ok(c.level > 0 && c.worst in o && c.word !== 'As good as new', 'damage is never called new', JSON.stringify(o) + c.word);
}
// every part of a car has something that protects it, and every working part some gear
for (const p of D.PARTS) {
  ok(G.GUARDS[H.guardFor(p)]?.keeps[p], p + ': protected by something');
  ok(H.gearFor(p) ? H.about(H.gearFor(p)).includes(p) : ['front', 'rear', 'left', 'right'].includes(p), p + ': gear');
}
for (const g of G.GUARD_IDS) ok(H.about(g).length && H.about(g).every(p => D.PARTS.includes(p)), g + ': is about something');
// the names
for (const r of RECORDS) {
  const plan = drawing(r.id, planOf(r.id), HULL[r.id] || [4.5, 1.7, 0]),
    c = H.callouts(plan.list),
    [x, y, w, h] = H.bounds(plan.list);
  ok(c.left.length === 9 && c.right.length === 9, r.id + ': nine names a side', `${c.left.length} ${c.right.length}`);
  for (const a of [...c.left, ...c.right]) ok(a.x > x && a.x < x + w && a.y > y && a.y < y + h, `${r.id}: ${a.part} is on the car`, `${a.x} ${a.y}`);
  for (const side of ['left', 'right']) {
    const at = (i, sg = side === 'left' ? -1 : 1) => [sg * h * 0.34, y + ((i + 0.5) / 9) * h];
    for (let i = 0; i < 9; i++) for (let j = 0; j < i; j++) ok(!H.crosses(at(i), c[side][i], at(j), c[side][j]), `${r.id}: the lines of ${c[side][i].part} and ${c[side][j].part} cross`);
  }
  for (const p of ['fl', 'rl', 'left']) ok(c.left.find(a => a.part === p).x < 0, `${r.id}: ${p} at the left`);
  for (const p of ['fr', 'rr', 'right', 'brakes']) ok(c.right.find(a => a.part === p).x > 0, `${r.id}: ${p} at the right`);
}
console.log(bad ? bad + ' failed' : 'car health ok');
process.exit(bad ? 1 : 0);
