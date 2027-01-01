// node tools/bays.mjs : repair bays (js/bays.js), tougher parts (js/guard.js) and the damage a cup's car carries (js/cups.js), without the
// game. Exits with 1 when something is wrong.
//   bays    inside their roads, 30 m clear of everything else at a kerb, off slip roads and crossings; who gets what repaired, and when
//   guard   prices, buying, fitting, weight, saves, what still gets through; the class of a car stays as it was
//   cup     kept, given back, paid for, broken saves
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: k => delete store[k] };
const B = await import('../js/bays.js'),
  G = await import('../js/guard.js'),
  D = await import('../js/harm.js'),
  K = await import('../js/cups.js'),
  { ROAD, RING, RAMPS } = await import('../js/net.js'),
  { Career, EVENTS, SHOPS, TRAPS, CAR_STATS } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js'),
  F = await import('../js/finds.js'),
  S = await import('../js/stash.js'),
  T = await import('../js/taxi.js'),
  L = await import('../js/legend.js'),
  C = await import('../js/cats.js'),
  Z = await import('../js/zones.js'),
  W = await import('../js/wanted.js'),
  P = await import('../js/garageroad.js'),
  H = await import('../js/hideouts.js');
let bad = 0;
const ok = (v, what, more = '') => v || (bad++, console.log('WRONG', what, more));

// ---------- where the bays are
const others = [
  ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || RING[o.di], s: o.s, id: o.id })),
  ...[...F.FINDS, ...S.HOT].map(f => ({ ...f.place, id: f.id })),
  ...[...T.PLACES, ...C.CATS, ...W.BOXES, ...H.PLACES, ...H.THINGS],
  { ...L.HOME, id: 'legend' },
  { ...P.DOOR, id: 'the door' },
  { road: 'roppongi', s: 1585, id: 'the school' },
  ...Z.ZONES.flatMap(z => [
    { road: z.road || RING[z.di], s: z.s0, id: z.id },
    { road: z.to || z.road || RING[z.di], s: z.s1, id: z.id + ' end' },
  ]),
];
for (const b of B.BAYS) {
  const R = ROAD[b.road],
    end = R.path.open ? 20 : 325;
  ok(b.s - B.HALF > end && b.s + B.HALF < R.len - end, `${b.id}: in a tunnel or off the end`);
  for (const o of [...others, ...B.BAYS])
    if (o !== b && o.road === b.road && o.s != null) ok(Math.abs(o.s - b.s) >= 30, `${b.id}: ${Math.abs(o.s - b.s).toFixed(0)} m from ${o.id}`);
  for (const c of R.cross || []) ok(Math.abs(c.s - b.s) > B.HALF + 14, `${b.id}: at the crossing with ${c.road}`);
  for (const X of RAMPS)
    if (X.ring === b.road) ok(b.s + B.HALF < Math.min(X.z0, X.n) - 5 || b.s - B.HALF > Math.max(X.z0, X.n) + 5, `${b.id}: on the slip road ${X.id}`);
}

// ---------- driving through one
const b = B.BAYS[0],
  hurt = () => {
    const h = D.whole();
    h.engine = 0.5;
    h.fl = 0.4;
    return D.settle(h);
  },
  through = (crew, harm, speed, { lat = b.side * B.LANE, chase = true } = {}) => {
    const got = [];
    for (let s = b.s - 40; s < b.s + 40; s += speed / 60) {
      const p = crew.step(1 / 60, { road: b.road, s, lat, speed, chase }, harm);
      if (p) got.push(p);
    }
    return got;
  };
{
  const crew = B.createCrew(),
    h = hurt();
  ok(through(crew, h, 30).length === 0 && h.engine === 0.5, 'too fast: nothing');
  ok(through(crew, h, 10, { lat: 5.4 }).length === 0, 'the other side of the road: nothing');
  ok(through(crew, h, 10).join() === 'engine' && h.engine === 0 && h.fl === 0.4 && h.pull === 1, 'slowly: the worst part, and only that');
  ok(through(crew, h, 10).length === 0, 'once in a chase');
  ok(!crew.ahead(b.road, b.s - 100, 1), 'and it is not offered again');
  crew.reset();
  ok(crew.ahead(b.road, b.s - 100, 1)?.b === b && !crew.ahead(b.road, b.s + 100, 1), 'a new chase: ready, and only ahead');
  ok(through(crew, h, 4).join() === 'fl' && D.worst(h) === null, 'then the next one');
  ok(through(crew, h, 4).length === 0, 'a sound car needs nobody');
  const f = B.createCrew(),
    g = hurt();
  through(f, g, 10, { chase: false });
  for (let i = 0; i < 3; i++) f.step(1 / 60, { road: b.road, s: b.s + 300, lat: -5, speed: 20, chase: false }, g);
  ok(through(f, g, 10, { chase: false }).join() === 'fl', 'without the police it is ready again once you have left');
  // standing in one never makes a car whole
  const st = B.createCrew(),
    w = hurt();
  for (let i = 0; i < 3000; i++) st.step(1 / 60, { road: b.road, s: b.s, lat: -5.4, speed: 0, chase: true }, w);
  ok(w.fl === 0.4, 'waiting there helps no more');
}

// ---------- tougher parts
{
  const c = new Career(),
    st = c.state;
  c.addCar?.('tsubame');
  st.current = 'tsubame';
  st.cash = 5e8;
  const id = 'tsubame',
    pi = c.rating(id).pi,
    mass = c.spec(id).mass,
    sale = c.salePrice(id);
  ok(G.shares(st.cars[id]) === null, 'nothing bought, nothing on the car');
  ok(!c.fitGuard(id, 'cage', 1).ok && !c.buyGuard(id, 'wings').ok, 'only what there is, and only once bought');
  for (const g of G.GUARD_IDS)
    for (const n of [1, 2]) {
      const cost = c.guardCost(id, g),
        was = st.cash;
      ok(cost > 0 && c.buyGuard(id, g).ok && st.cash === was - cost && st.cars[id].guard[g].own === n, `${g} ${n}: paid and fitted`);
    }
  ok(c.guardCost(id, 'cage') === null && !c.buyGuard(id, 'cage').ok, 'no third level');
  ok(c.rating(id).pi === pi, 'the class is what it was');
  ok(c.spec(id).mass === mass + 159 + 53, 'it all weighs 212 kg', c.spec(id).mass - mass);
  ok(c.salePrice(id) > sale, 'and is worth something to the dealer');
  ok(reads(JSON.parse(JSON.stringify(st))), 'the save reads back whole');
  const back = new Career(JSON.parse(JSON.stringify(st)));
  ok(JSON.stringify(back.state.cars[id].guard) === JSON.stringify(st.cars[id].guard), 'and is the same');
  const count = guard => {
    const h = D.whole();
    h.guard = guard;
    let n = 1;
    while (!D.bruise(h, 12, 1, 0, 'any').out && n < 99) (n++, D.cool(h, 1, 0));
    return n;
  };
  const plain = count(null),
    tough = count(G.shares(st.cars[id]));
  ok(tough > plain * 1.2 && tough < plain * 2.6, `crashes at 12 m/s until it is a wreck: ${plain}, with everything ${tough}`);
  console.log(`crashes at 12 m/s, nose first: ${plain} plain, ${tough} with every tougher part`);
  for (const g of G.GUARD_IDS) c.fitGuard(id, g, 0);
  ok(c.spec(id).mass === mass && G.shares(st.cars[id]) === null && st.cars[id].guard.cage.own === 2, 'taken out again: as before, still yours');
  for (const raw of [null, 5, [], {}, { cage: 3 }, { cage: { own: -1 } }, { cage: { own: 'x', on: 2 } }, { wings: { own: 1 } }]) ok(G.cleanGuard(raw) === null, 'broken', JSON.stringify(raw));
  ok(JSON.stringify(G.cleanGuard({ cage: { own: 1, on: 2 } })) === '{"cage":{"own":1,"on":1}}', 'never more fitted than bought');
  for (const k of Object.keys(CAR_STATS)) ok(G.priceOf('cage', 1, CAR_STATS[k].price) > 0, k + ': a price');
}

// ---------- a cup
{
  const c = new Career(),
    st = c.state;
  c.addCar?.('momo');
  st.current = 'momo';
  st.cash = 1e8;
  st.cup = { id: 'sodium', car: 'momo', n: 7, done: [] };
  ok(K.bill(st).length === 0 && !K.repair(c).ok, 'a sound car: nothing to pay');
  const h = D.whole();
  D.strike(h, 0.6, 1, 0.5);
  h.heat = 0.5;
  K.keepHarm(st, h);
  const g = K.giveHarm(st, D.whole());
  ok(D.PARTS.every(p => Math.abs(g[p] - h[p]) < 0.006) && g.heat === 0, 'the same damage in the next round');
  ok(reads(JSON.parse(JSON.stringify(st))), 'the save reads back whole');
  const [first, ...rest] = K.bill(st),
    was = st.cash;
  ok(first && rest.length && K.repair(c, first.part).ok && st.cash === was - first.cost && !K.bill(st).some(x => x.part === first.part), 'one part');
  const left = K.bill(st).reduce((a, x) => a + x.cost, 0);
  ok(K.repair(c).cost === left && !st.cup.harm && st.cash === was - first.cost - left, 'the rest');
  D.crush(h);
  K.keepHarm(st, h);
  ok(!K.giveHarm(st, D.whole()).out, 'a wreck can start again');
  console.log('a wreck costs', Object.values(K.CUPS).map(q => ((st.cup.id = q.id), K.bill(st).reduce((a, x) => a + x.cost, 0) / q.pay[0]).toFixed(2)).join(' '), 'of the first prize');
  st.cup.id = 'sodium';
  st.cash = 0;
  ok(!K.repair(c).ok && st.cash === 0 && st.cup.harm, 'no money, no repair');
  st.cup.live = 1;
  st.cash = 1e9;
  ok(!K.repair(c).ok, 'not during a round');
  delete st.cup.live;
  for (const x of [5, {}, [1], Array(14).fill(200), Array(14).fill('a'), Array(14).fill(0)])
    ok(!('harm' in K.cleanCup({ ...st.cup, harm: x }, st.cars)), 'broken', JSON.stringify(x));
}
console.log(bad ? `FAILED ${bad}` : 'bays, tougher parts, cup damage: all right');
process.exit(bad ? 1 : 0);
