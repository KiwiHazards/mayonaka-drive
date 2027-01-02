// Fuel, in Node: what a tank lasts, money, saves, a sold car, the places of the stations and their walls. node tools/fuel.mjs (exits with 1)
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: k => delete store[k] };
const F = await import('../js/fuel.js'),
  { Career, EVENTS, SHOPS, TRAPS, CAR_IDS } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js'),
  { Body } = await import('../js/drive.js'),
  { HULL } = await import('../js/crash.js'),
  { ROAD, RING, RAMPS } = await import('../js/net.js'),
  { homeRoad } = await import('../js/places.js'),
  { BUY_IDS } = await import('../js/carlist.js');
let bad = 0,
  seed = 11;
const ok = (v, what) => (v || bad++, console.log((v ? 'ok    ' : 'WRONG ') + what)),
  rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  yen = n => '¥' + Math.round(n).toLocaleString('en');

// ---- what a tank lasts: ordinary driving is a little over half gas and revs at 120 km/h
{
  const c = new Career();
  c.pickStarter('tsubame');
  const row = [],
    ids = [...new Set([...CAR_IDS, ...BUY_IDS])];
  for (const id of ids) {
    if (!c.state.cars[id]) c.addCar(id);
    const spec = c.spec(id),
      tank = F.tankOf(spec),
      last = (thr, revs, u) => tank / F.burn(spec, thr, revs, u) / 60;
    row.push({ id, mass: spec.mass, tank, easy: last(0.55, 0.6, 33), flat: last(1, 0.9, 60), idle: last(0, 0.12, 0), cost: F.costOf(F.STATIONS[0], spec, 1) });
  }
  if (process.env.SHOW) for (const r of row) console.log(r.id.padEnd(10), r.mass.toFixed(0), r.tank + ' l', r.easy.toFixed(1), 'min', r.flat.toFixed(1), 'flat out', yen(r.cost));
  const mean = row.reduce((a, r) => a + r.easy, 0) / row.length,
    kei = row.filter(r => r.mass < 820);
  ok(mean > 22 && mean < 31, `a tank lasts ${mean.toFixed(1)} minutes of ordinary driving over ${row.length} cars`);
  ok(row.every(r => r.easy > 16 && r.easy < 48), `the shortest ${Math.min(...row.map(r => r.easy)).toFixed(1)}, the longest ${Math.max(...row.map(r => r.easy)).toFixed(1)}`);
  ok(kei.length && kei.every(r => r.easy > mean), `a kei car goes further: ${kei.map(r => r.id + ' ' + r.easy.toFixed(1)).join(', ')}`);
  ok(row.every(r => r.flat < r.easy * 0.7 && r.idle > r.easy * 2), 'flat out it goes much faster, standing much slower');
  const rest = row.map(r => r.easy * F.RESERVE);
  ok(Math.min(...rest) > 1 && Math.max(...rest) < 4, `of it the reserve ${Math.min(...rest).toFixed(1)} to ${Math.max(...rest).toFixed(1)} minutes`);
  ok([1, 0.2, 0.19, F.RESERVE, 0.001, 0].map(F.stageOf).join() === '0,0,1,2,2,3', 'enough, low, on the reserve, dry');
  ok(row.every(r => r.cost > 4000 && r.cost < 16000), `a full tank costs ${yen(Math.min(...row.map(r => r.cost)))} to ${yen(Math.max(...row.map(r => r.cost)))}`);
}
// ---- the save
{
  const fresh = () => {
    const c = new Career();
    c.pickStarter('tsubame');
    return c;
  };
  const c = fresh(),
    s = c.state,
    old = JSON.stringify(s);
  ok(!('fuel' in s.cars.tsubame) && F.levelOf(s.cars.tsubame) === 1, 'a car from before has a full tank and nothing in the save');
  let same = 0;
  for (let i = 0; i < 1200; i++) {
    const v = i < 1001 ? i / 1000 : rnd();
    F.setLevel(s.cars.tsubame, v);
    const again = new Career(JSON.parse(JSON.stringify(s)));
    if (Math.abs(F.levelOf(again.state.cars.tsubame) - v) <= 0.00051 && reads(s) && 'fuel' in again.state.cars.tsubame === Math.round(v * 1000) < 1000) same++;
  }
  ok(same === 1200, 'every level saved, read back and readable: ' + same);
  F.setLevel(s.cars.tsubame, 1);
  ok(JSON.stringify(s) === old, 'a full tank leaves the save as it was');
  for (const v of [-1, 1000, 0.5, '7', null, [], {}, NaN]) {
    const o = JSON.parse(old);
    o.cars.tsubame.fuel = v;
    ok(!('fuel' in new Career(o).state.cars.tsubame), 'a broken level is a full tank: ' + JSON.stringify(v));
  }
  // sold with what is in it, bought again full; the others keep theirs
  c.addCar('momo');
  F.setLevel(s.cars.momo, 0.3);
  F.setLevel(s.cars.tsubame, 0.6);
  c.sellCar('tsubame');
  c.state.current = 'momo';
  ok(!s.cars.tsubame && F.levelOf(s.cars.momo) === 0.3, 'a sold car takes its petrol along');
  s.cash = 1e8;
  c.addCar('tsubame');
  ok(F.levelOf(s.cars.tsubame) === 1, 'a new one comes with a full tank');
  // money, paid yen by yen through one place
  let wrong = 0;
  for (let i = 0; i < 400; i++) {
    const spec = c.spec('momo'),
      P = F.STATIONS[i % 8],
      from = rnd();
    s.cash = Math.round(rnd() * 20000);
    const had = s.cash;
    let level = from,
      sum = 0,
      paid = 0;
    while (level < 1) {
      const share = Math.min((1 / 60 / F.FILL) * (0.5 + rnd()), 1 - level);
      sum += share * F.tankOf(spec) * F.priceOf(P, spec);
      const due = Math.round(sum) - paid;
      if (due > 0 && !c.pay(due)) break;
      paid += Math.max(0, due);
      level += share;
    }
    if (s.cash !== had - paid || s.cash < 0 || (level >= 1 && Math.abs(paid - F.costOf(P, spec, 1 - from)) > 1)) wrong++;
  }
  ok(!wrong, '400 times filled up: money and litres agree, never below nothing');
}
// ---- the places
{
  const H = await import('../js/hideouts.js'),
    S = await import('../js/stash.js'),
    { FINDS } = await import('../js/finds.js'),
    taxi = await import('../js/taxi.js'),
    { HOME } = await import('../js/legend.js'),
    { CATS } = await import('../js/cats.js'),
    { ZONES } = await import('../js/zones.js'),
    { BOXES } = await import('../js/wanted.js'),
    { DOOR } = await import('../js/garageroad.js'),
    { BAYS } = await import('../js/bays.js'),
    at = o => ({ road: o.road || RING[o.di] || homeRoad(o.di), s: o.s, id: o.id });
  const all = [
    ...[...EVENTS, ...SHOPS, ...TRAPS].map(at),
    ...FINDS.map(f => ({ ...f.place, id: f.id })),
    ...S.HOT.map(f => ({ ...f.place, id: f.id })),
    ...taxi.PLACES,
    ...CATS,
    ...BOXES.map((b, i) => ({ ...b, id: 'police box ' + i })),
    { ...HOME, id: 'legend' },
    { ...DOOR, id: 'garage door' },
    { road: 'roppongi', s: 1585, id: 'school' },
    ...H.PLACES,
    ...H.THINGS,
    ...BAYS,
    ...ZONES.flatMap(z => [
      { road: z.road || RING[z.di], s: z.s0, id: z.id },
      { road: z.to || z.road || RING[z.di], s: z.s1, id: z.id + ' end' },
    ]),
  ].filter(o => o.s != null);
  ok(F.STATIONS.length === 8 && new Set(F.STATIONS.map(P => P.id)).size === 8, 'eight stations');
  for (const P of F.STATIONS) {
    const R = ROAD[P.road],
      near = all.filter(o => o.road === P.road).sort((a, b) => Math.abs(a.s - P.s) - Math.abs(b.s - P.s))[0],
      d = near ? Math.abs(near.s - P.s) : Infinity,
      cross = Math.min(Infinity, ...(R.cross || []).map(c => Math.abs(c.s - P.s))),
      ramp = RAMPS.filter(X => X.ring === P.road && -X.f === P.side).map(X => [Math.min(X.z0, X.n), Math.max(X.z0, X.n)]);
    ok(d >= 30 && cross > 34 && P.s > R.from + 100 && P.s < R.to - 100, `${P.id} on ${P.road} at ${P.s}: ${d === Infinity ? 'nothing else there' : `${near.id} ${Math.round(d)} m off`}${cross < 1e9 ? `, crossing ${Math.round(cross)} m` : ''}`);
    ok(ramp.every(([a, b]) => P.s + P.L + 8 < a || P.s - P.L - 8 > b), `${P.id}: no slip road beside it`);
  }
}
// ---- the walls: every car thrown about on every forecourt, then driven out again
{
  let out = 0,
    nan = 0,
    stuck = 0,
    n = 0;
  const c = new Career();
  c.pickStarter('tsubame');
  for (const P of F.STATIONS)
    for (const id of BUY_IDS)
      for (let go = 0; go < 12; go++) {
        if (!c.state.cars[id]) c.addCar(id);
        const [length, width] = HULL[id],
          b = new Body(c.spec(id), width, length),
          k = F.kerb(P),
          env = { slope: 0, wet: rnd() < 0.5 ? 1 : 0, curve: () => 0, half: 400 };
        n++;
        b.place(P.s + (rnd() - 0.5) * 30, P.side * (k - 2), 3 + rnd() * 17, (rnd() - 0.5) * 2.4);
        for (let i = 0; i < 360; i++) {
          b.step(1 / 60, { gas: rnd() < 0.7 ? 1 : 0, brake: 0, steer: Math.sin(i * 0.05 + go) * 1, hand: 0, nos: 0 }, env);
          if (F.at(P, b)) F.walls(b, P);
          else {
            // the road's own kerbs further along
            if (Math.abs(b.lat) > k - 1) ((b.lat = Math.sign(b.lat) * (k - 1)), (b.w = 0));
          }
          if (!Number.isFinite(b.s + b.lat + b.u + b.w)) {
            nan++;
            break;
          }
          const d = b.lat * P.side - k;
          if (d > F.DEEP - 0.6 || b.lat * P.side < -k + 0.4 || (d > 0.6 && Math.abs(b.s - P.s) > P.L)) {
            out++;
            if (process.env.SHOW) console.log(P.id, id, go, i, (b.s - P.s).toFixed(2), d.toFixed(2), b.psi.toFixed(2), b.u.toFixed(1), b.w.toFixed(1));
            break;
          }
        }
        // straight out: from the middle of the roof, along the lane and through the way out
        b.place(P.s, P.side * (k + 5.6), 2, 0);
        for (let i = 0; i < 700 && b.lat * P.side > k - 1.6; i++) {
          const want = -P.side * (b.s - P.s > 2.6 ? 0.85 : 0);
          b.step(1 / 60, { gas: b.speed < 6 ? 0.5 : 0, brake: 0, steer: Math.max(-1, Math.min(1, (want - b.psi) * 3)), hand: 0, nos: 0 }, env);
          if (F.at(P, b)) F.walls(b, P);
        }
        if (b.lat * P.side > k - 1.6) stuck++;
      }
  ok(!nan && !out, `${n} cars thrown about: ${out} through a wall, ${nan} lost`);
  ok(!stuck, `${n} times out of the forecourt: ${stuck} stuck`);
}
// ---- guidance, words
{
  const { route } = await import('../js/net.js');
  let lost = 0;
  for (const road of ['roppongi', 'shinjuku', 'bay', 'yasukuni', 'harumi', 'pass', 'tama', 'shonan', 'shibuya', 'wangan', 'kurokami'])
    if (ROAD[road]) {
      const got = F.nearest(P => route({ road, s: 1000, lat: -2, dir: 1 }, { road: P.road, s: P.s })?.len ?? null);
      if (!got) (lost++, console.log('no way from', road));
    }
  ok(!lost, 'from every road there is a way to one of them');
  ok(Object.values(F.LINES).flat().every(([jp, en]) => jp && en && !/—/.test(en)), 'both languages in every line');
}
console.log(bad ? `${bad} wrong` : 'all right');
process.exit(bad ? 1 : 0);
