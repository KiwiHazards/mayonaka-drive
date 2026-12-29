// node tools/cats.mjs [RUNS=500] : the lucky cats in Node. Places against the road network and everything else that stands
// there, pay over random orders, saves old and broken (exits with 1). In the game: tools/page/cats.js.
const K = await import('../js/cats.js'),
  N = await import('../js/net.js'),
  F = await import('../js/finds.js'),
  S = await import('../js/stash.js'),
  T = await import('../js/taxi.js'),
  L = await import('../js/legend.js'),
  G = await import('../js/garageroad.js'),
  P = await import('../js/passroad.js'),
  { HULL } = await import('../js/crash.js'),
  { Career, EVENTS, SHOPS, TRAPS } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js');
let bad = 0;
const ok = (c, what) => {
  if (!c && bad++ < 30) console.log('FAIL', what);
};

// ---- the places
ok(K.TOTAL === 30 && new Set(K.CATS.map(c => c.id)).size === 30 && new Set(K.CATS.map(c => c.name)).size === 30, 'thirty, all different');
const where = c => (N.ROAD[c.road].di < 3 ? N.ROAD[c.road].di : N.ROAD[c.road].di === 3 ? 'town' : 'pass'),
  count = {};
for (const c of K.CATS) count[where(c)] = (count[where(c)] || 0) + 1;
ok(count[0] === 6 && count[1] === 6 && count[2] === 6 && count.town === 8 && count.pass === 4, 'six, six, six, eight, four: ' + JSON.stringify(count));
const others = [
    ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || N.RING[o.di], s: o.s, what: o.id })),
    ...F.FINDS.map(f => ({ ...f.place, what: f.id })),
    ...S.HOT.map(f => ({ ...f.place, what: f.id })),
    ...T.PLACES.map(p => ({ road: p.road, s: p.s, what: p.id })),
    { road: G.DOOR.road, s: G.DOOR.s, what: 'the garage door' },
    { road: L.HOME.road, s: L.HOME.s, what: 'the shutter' },
  ].filter(o => N.ROAD[o.road]),
  narrow = Math.min(...Object.values(HULL).map(h => h[1]));
let closest = 1e9,
  farthest = 0;
for (const c of K.CATS) {
  const R = N.ROAD[c.road];
  ok(c.s > R.from + 10 && c.s < R.to - 4, `${c.id}: off its road`);
  if (R.gated) ok(c.s > N.TUN && (R.path.dead || c.s < R.len - N.TUN), `${c.id}: by a tunnel`);
  for (const o of others)
    if (o.road === c.road) {
      closest = Math.min(closest, Math.abs(o.s - c.s));
      ok(Math.abs(o.s - c.s) >= 30, `${c.id}: ${Math.abs(o.s - c.s).toFixed(0)} m from ${o.what}`);
    } else if (N.ROAD[o.road].di === 3 && R.di === 3) {
      // round a corner downtown
      const a = N.plan(c.road, c.s, c.lat),
        b = N.plan(o.road, o.s);
      ok(Math.hypot(a.x - b.x, a.y - b.y) >= 30, `${c.id}: near ${o.what} round the corner`);
    }
  for (const x of R.cross) ok(Math.abs(x.s - c.s) >= 30, `${c.id}: at a crossing`);
  for (const X of N.RAMPS)
    ok(X.ring !== c.road || c.s < Math.min(X.z0, X.n) - 30 || c.s > Math.max(X.z0, X.n) + 30, `${c.id}: beside ${X.id}`);
  for (const d of K.CATS) if (d !== c && d.road === c.road) ok(Math.abs(d.s - c.s) >= 60, `${c.id}: beside ${d.id}`);
  // where a car's side stops, and so how close the middle of the narrowest gets
  const side = Math.sign(c.lat),
    edge = R.di === 4 ? P.half(c.s, side) : R.di === 0 || R.di === 3 ? N.WALL : 8.15,
    gap = Math.abs(c.lat) - (edge - narrow / 2);
  farthest = Math.max(farthest, gap);
  ok(Math.abs(c.lat) - 0.3 > edge, `${c.id}: in the road`);
  ok(Math.abs(c.lat) < 12, `${c.id}: in the houses`);
  ok(gap < K.NEAR - 0.4, `${c.id}: the car gets no nearer than ${gap.toFixed(2)} m`);
}
console.log(`places: ${K.CATS.length}, nearest thing on a road ${closest.toFixed(0)} m, kerb to cat at most ${farthest.toFixed(2)} m`);

// ---- pay
let total = 0;
for (let n = 1; n <= 30; n++) {
  total += K.payOf(n);
  if (n > 1) ok(K.payOf(n) - (K.BONUS[n] || 0) > K.payOf(n - 1) - (K.BONUS[n - 1] || 0), 'more for each next one ' + n);
}
let seed = 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  RUNS = +(process.argv[2] || 500),
  plain = { cash: 5, fans: 0, cars: { tsubame: { parts: {} } }, current: 'tsubame', done: {} };
for (let run = 0; run < RUNS; run++) {
  seed = run + 7;
  const c = new Career(plain);
  let paid = 0;
  const got = new Set();
  for (let step = 0; step < 200; step++) {
    const x = K.CATS[(rnd() * 30) | 0],
      r = K.take(c.state, x.id);
    ok(!!r !== got.has(x.id), 'taken once');
    if (r) {
      got.add(x.id);
      paid += r.cash;
      ok(r.n === got.size && r.cash === K.payOf(r.n), 'the nth');
    }
    if (step % 67 === 66) {
      const again = new Career(JSON.parse(JSON.stringify(c.toJSON())));
      ok(JSON.stringify(again.state.cats) === JSON.stringify(c.state.cats) && again.state.cash === c.state.cash, 'save and load');
      ok(reads(c.toJSON()), 'reads');
    }
  }
  ok(c.state.cash === 5 + paid, 'money');
  if (got.size === 30) ok(paid === total, 'all thirty pay ' + total);
}
ok(!K.take(new Career(plain).state, 'nobody') && !K.take(new Career(plain).state, '__proto__'), 'no such cat');

// ---- saves
ok(!('cats' in new Career(plain).toJSON()), 'an old save gains nothing');
for (const cats of [null, 5, true, {}, { tofu: 1 }, [], '', [null, 3, 'x', '__proto__', 'constructor', ['tofu']]]) {
  let k;
  try {
    k = new Career({ ...plain, cats });
  } catch (e) {
    ok(false, 'broken save: ' + e.message);
  }
  ok(k && !('cats' in k.toJSON()) && k.state.cash === 5 && k.owns('tsubame'), 'broken ' + JSON.stringify(cats));
}
ok(new Career({ ...plain, cats: ['tofu', 'tofu', 'zz', 'neon'] }).state.cats.join() === 'tofu,neon', 'unknown and twice dropped');
ok(new Career({ ...plain, cats: 'tofu neon' }).state.cats.join() === 'tofu,neon', 'a string');
ok(!reads({ ...plain, cats: ['tofu', 'a cat of a later build'] }), 'a newer save is left alone');
console.log(`pay: first ${K.payOf(1)}, thirtieth ${K.payOf(30)}, all thirty ${total}`);
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
