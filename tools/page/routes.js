// PORT=8123 node tools/page.mjs OUT page/routes.js MINUTES=6 SEED=1
// The whole game together: an automatic driver follows route() from place to place, on the ring and downtown, through real traffic, crossings and forks.
const N = await import('./js/net.js'),
  { boxGap } = await import('./js/city.js');
let seed = SEED;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo'); // builds downtown and the forks
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.roam();
C.put(3, 100, -2.1, 0, 'chuo');
C.E.pop = () => {};
const b = C.body,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
  half = () => (Math.abs(Math.cos(b.psi)) * b.width + Math.abs(Math.sin(b.psi)) * b.length) / 2;
const st = { steps: 0, nan: 0, outside: 0, trips: 0, stuck: 0, off: 0, hits: 0, swaps: 0, hands: 0, over: 0, overHit: 0, cars: 0, city: 0, pop: 0, bad: 0, km: 0 },
  late = [],
  cr = C.crash.bind(C);
C.crash = (v, s, w) => {
  if (v > 2.6) st.hits++;
  cr(v, s, w);
};
const { router } = await import('./tools/router.js'),
  auto = router(D, C, S, N);
let goal, t0;
const trip = () => {
  goal = place();
  t0 = S.t;
  if (!auto.trip(goal)) st.bad++;
};
const place = () => {
  const R = N.ROADS[(Math.random() * N.ROADS.length) | 0],
    a = R.gated ? 340 : 25;
  return { road: R.id, s: a + Math.random() * (R.len - 2 * a) };
};
let road = C.road,
  di = S.di,
  from = null;
const was = new Map(),
  watch = () => {
    st.steps++;
    if (![b.s, b.lat, b.psi, b.u, b.w, b.r, S.s, S.lat].every(Number.isFinite)) st.nan++;
    if (S.di < 3 ? Math.abs(b.lat) + half() > 8.17 : !C.path.open && !N.crossAt(C.road, b.s, 20) && Math.abs(b.lat) + half() > 7.76) st.outside++;
    if (C.road !== S.road || S.di !== N.ROAD[S.road].di) st.bad++;
    st.off = Math.max(st.off, N.nearest(...(p => [p.x, p.y])(N.plan(C.road, b.s))).d);
    const joint = C.road !== road && [1, -1].some(d => N.exits(road, d).includes(C.road)); // through a tunnel everything moves with us
    if (C.road !== road) joint ? st.swaps++ : st.hands++;
    auto.tick();
    const T = D.traffic().filter(t => t.on),
      moved = joint;
    st.cars += T.length;
    if (S.di === 3) {
      st.city++;
      for (let i = 0; i < T.length; i++)
        for (let j = i + 1; j < T.length; j++) {
          const p = T[i].o.group,
            q = T[j].o.group;
          if (Math.abs(p.position.x - q.position.x) + Math.abs(p.position.z - q.position.z) < 18 && boxGap(p.position.x, p.position.z, -p.rotation.y, T[i].len / 2, T[i].wid / 2, q.position.x, q.position.z, -q.rotation.y, T[j].len / 2, T[j].wid / 2) < -0.15) T[i].struck > 0 || T[j].struck > 0 || T[i].stun > 0 || T[j].stun > 0 ? st.overHit++ : st.over++;
        }
    }
    // a car that jumps
    for (const t of D.traffic()) {
      const g = t.o.group.position,
        o = was.get(t);
      if (![g.x, g.z, t.s, t.v].every(Number.isFinite)) st.nan++;
      if (t.on && o?.on && !moved && Math.hypot(g.x - o.x, g.z - o.z) > Math.abs(t.v) / 60 + 2.5) st.pop++;
      was.set(t, { on: t.on, x: g.x, z: g.z });
    }
    road = C.road;
    di = S.di;
    if (!(S.t % 6 > 1 / 60)) {
      // hardly moved in 6 s without a red light or a queue ahead
      if (from && from.road === road && Math.abs(from.s - b.s) < 3 && (S.di < 3 || !N.crossAt(road, b.s, 45))) {
        C.recover();
        for (const c of D.traffic()) was.get(c).on = c.on; // it takes nearby cars away, and they may come back elsewhere at once
        st.reset = (st.reset || 0) + 1;
      }
      from = { road, s: b.s };
    }
    if (road === goal.road && Math.abs(b.s - goal.s) < 12) {
      st.trips++;
      trip();
    } else if (S.t - t0 > 420 || auto.still > 90) {
      st.stuck++;
      late.push(`${C.road} s${b.s | 0} lat${b.lat.toFixed(1)} psi${b.psi.toFixed(2)} v${b.speed.toFixed(1)} to ${goal.road} ${goal.s | 0} after ${(S.t - t0) | 0} s`);
      trip();
    }
  };
trip();
const T0 = performance.now(),
  k0 = C.career.state.stats.km;
let sim = 0;
while (sim < MINUTES * 60 && performance.now() - T0 < 80000) {
  step(1, {}, watch);
  sim++;
}
st.km = +(C.career.state.stats.km - k0).toFixed(1);
st.cars = +(st.cars / st.steps).toFixed(1);
return `seed SEED: ${(sim / 60).toFixed(1)} min in ${((performance.now() - T0) / 1000) | 0} s ` + JSON.stringify(st) + (late.length ? '\n' + late.join('\n') : '');
