// node tools/stash.mjs : hidden parts, their rules and saves, in Node.
const { Career, CAR_IDS, EVENTS, SHOPS, TRAPS } = await import('../js/career.js'),
  H = await import('../js/stash.js'),
  F = await import('../js/finds.js'),
  N = await import('../js/net.js');
let bad = 0;
const ok = (c, what) => {
  if (!c) (bad++, console.log('FAIL', what));
};
const J = c => JSON.stringify(Object.entries(c.toJSON()).sort()); // the order of the fields does not matter
// ---- the data
ok(new Set(H.HOT.map(h => h.id)).size === H.HOT.length, 'ids');
ok(H.HOT.every(h => h.level >= 1 && h.level <= H.JOBS) && [1, 2, 3, 4, 5, 6].every(l => H.HOT.some(h => h.level === l)), 'something at every level');
for (const h of H.HOT) {
  const p = h.place,
    on = o => (o.road ? o.road === p.road : N.ROAD[p.road].di < 3 && o.di === N.ROAD[p.road].di),
    near = Math.min(...[...EVENTS, ...SHOPS, ...TRAPS].filter(on).map(o => Math.abs(o.s - p.s)), ...F.FINDS.filter(f => f.place.road === p.road).map(f => Math.abs(f.place.s - p.s)));
  ok(near > 24, `${h.id}: ${near} m from something else`);
  ok(Math.hypot(...h.off) < H.CIRCLE - 25, h.id + ': outside its circle');
}
// ---- old saves
const plain = { cash: 5, cars: { tsubame: { parts: { engine: 2 } } }, current: 'tsubame', done: {} };
ok(!('stash' in new Career(plain).toJSON()) && !('mods' in new Career(plain).toJSON().cars.tsubame), 'an old save gains nothing');
const c = new Career(plain);
ok(!c.tips().length && c.standing() === 0, 'no tips without jobs');
// ---- a save with everything the bar has done for this chapter
const all = d => {
  for (const id of ['hello', 'boss1', 'boss2', 'boss3']) (d.done ||= {})[id] = { medal: 'gold', best: 60 };
  return d;
};
const jobs = step => new Career(all({ ...plain, done: {}, story: { step, side: 'house', best: {} } }));
let c6 = null;
const seen = new Set();
for (let n = 0; n < 40; n++) {
  const k = jobs(n);
  seen.add(k.standing());
  ok(k.tips().length === H.HOT.filter(h => h.level <= k.standing()).length, 'tips at ' + n);
  ok(k.tips().length === 0, 'only once');
  ok(new Career(k.toJSON()).tips().length === 0, 'saved');
  c6 = k;
}
ok(seen.size === 7, 'levels reached: ' + [...seen]);
{
  const base = c6.spec('tsubame'),
    pi = c6.rating('tsubame').pi;
  for (const h of H.HOT) {
    ok(!c6.fitMod('tsubame', h.id).ok, 'not before it is found');
    ok(H.take(c6.state, h.id) && !H.take(c6.state, h.id), 'taken once');
    ok(c6.fitMod('tsubame', h.id).ok, 'fits');
    const s = c6.spec('tsubame'),
      diff = Object.keys(s).filter(k => JSON.stringify(s[k]) !== JSON.stringify(base[k]));
    console.log(h.id.padEnd(8), 'changes', diff.join() || '-', 'rating', pi, '->', c6.rating('tsubame').pi);
    ok(!!h.on === diff.length > 0, h.id + ' does what it says');
    c6.fitMod('tsubame', h.id, false);
    ok(JSON.stringify(c6.spec('tsubame')) === JSON.stringify(base) && !c6.state.cars.tsubame.mods, 'comes off clean');
  }
  for (const id of ['pipe', 'fuel', 'box']) c6.fitMod('tsubame', id);
  ok(!c6.fitMod('tsubame', 'chip').ok && c6.mods().length === H.ROOM, 'three at most');
  ok(!c6.fitMod('momo', 'pipe').ok, 'not on a car that is not yours');
  const again = new Career(JSON.parse(JSON.stringify(c6.toJSON())));
  ok(J(again) === J(c6), 'save and load');
  ok(H.loud(c6.mods()) === 5, 'loudness');
}
// ---- broken saves
for (const s of [null, 5, [], 'x', { pipe: 'a', __proto__: { q: 1 } }, { nope: 1, pipe: 1 }]) for (const m of [null, 7, 'pipe', ['pipe', 'pipe', 'x', null], { a: 1 }]) {
  const d = all({ ...plain, done: {}, stash: s, cars: { tsubame: { mods: m } } });
  let k;
  try {
    k = new Career(d);
    k.spec('tsubame');
  } catch (e) {
    ok(false, 'broken save: ' + e.message);
  }
  ok(!k?.mods('tsubame').length, 'no parts without the level');
}
console.log(bad ? bad + ' FAILED' : 'hidden parts: all right');
process.exit(bad ? 1 : 0);
