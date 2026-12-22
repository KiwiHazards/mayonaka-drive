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
let line,
  goal,
  at,
  t0,
  still,
  back = 0;
const place = () => {
  const R = N.ROADS[(Math.random() * N.ROADS.length) | 0],
    a = R.gated ? 340 : 25;
  return { road: R.id, s: a + Math.random() * (R.len - 2 * a) };
};
/** The route as places to aim for: {road, s, lat}. The lane is the kerb lane for a branch, else the inner one. */
function trip() {
  goal = place();
  const dir = Math.cos(b.psi) < 0 ? -1 : 1,
    r = N.route({ road: C.road, s: b.s, dir }, goal);
  if (!r) return void st.bad++;
  // this driver cannot turn round in a street: a player would, so just turn it
  const back = Math.sign(r.legs[0].b - r.legs[0].a);
  if (back && back !== dir) {
    b.place(b.s, -back * 2.1, 0, back > 0 ? 0 : Math.PI);
    C.sync(0);
  }
  line = [];
  let prev = null;
  r.legs.forEach((l, i) => {
    const d = Math.sign(l.b - l.a) || dir,
      q = r.legs[i + 1],
      gate = q && N.ROAD[l.road].gated && (l.b === N.ROAD[l.road].to || l.b === N.ROAD[l.road].from),
      lat = -d * (gate && N.exits(l.road, d)[1] === q.road ? 5.4 : 2.1),
      cut = 11,
      turned = prev && !prev.gate;
    if (turned) {
      // round the corner: from lane to lane, by way of the point where the two lanes meet
      const A = line[line.length - 1] || { x: C.path.pos(b.s, b.lat).x, z: C.path.pos(b.s, b.lat).z },
        z = xz(l.road, l.a + d * cut, lat),
        P = N.ROAD[prev.road].path.at(l0(prev)),
        K = Math.abs(Math.sin(P.a)) > 0.5 ? [z[0], A.z] : [A.x, z[1]];
      for (let u = 0.1; u < 1; u += 0.1) line.push({ road: u < 0.5 ? prev.road : l.road, turn: 1, x: A.x * (1 - u) ** 2 + K[0] * 2 * u * (1 - u) + z[0] * u * u, z: A.z * (1 - u) ** 2 + K[1] * 2 * u * (1 - u) + z[1] * u * u });
    }
    for (let s = l.a + (turned ? d * cut : 0); (l.b - s) * d > (q && !gate ? cut : 0); s += d * 3) {
      const [x, z] = xz(l.road, s, lat);
      line.push({ road: l.road, s, lat, x, z });
    }
    prev = { gate, road: l.road, b: l.b };
  });
  if (!line.length) line.push({ road: goal.road, s: goal.s, lat: -2.1 * dir, x: xz(goal.road, goal.s, -2.1 * dir)[0], z: xz(goal.road, goal.s, -2.1 * dir)[1] });
  at = 0;
  t0 = S.t;
  still = 0;
}
const l0 = p => p.b;
const xz = (road, s, lat) => {
  const p = N.ROAD[road].path.pos(s, lat);
  return [p.x, p.z];
};
C.read = () => {
  const i = C.inp,
    me = C.path.pos(b.s, b.lat),
    h = C.path.at(b.s).a + b.psi;
  i.hand = i.nos = i.up = i.down = 0;
  // how far along the line are we (only places in this world can be compared)
  let best = 1e9;
  for (let k = at; k < Math.min(line.length, at + 30); k++) {
    if (N.ROAD[line[k].road].di !== S.di) break;
    if (N.ROAD[line[k].road].di < 3 && line[k].road !== C.road) break;
    const { x, z } = line[k],
      d = Math.hypot(x - me.x, z - me.z);
    if (d < best) {
      best = d;
      at = k;
    }
  }
  if (best > 60) {
    // through a tunnel: pick the line up on the new road
    const k = line.findIndex((q, k) => k > at && q.road === C.road && Math.abs(q.s - b.s) < 12);
    if (k > 0) at = k;
  }
  const n = Math.round(1 + b.speed * 0.2);
  let aim = line[Math.min(line.length - 1, at + n)],
    x,
    z;
  if (N.ROAD[aim.road].di !== S.di || (N.ROAD[aim.road].gated && aim.road !== C.road && N.exits(C.road, Math.cos(b.psi) < 0 ? -1 : 1).includes(aim.road))) {
    const d = Math.cos(b.psi) < 0 ? -1 : 1;
    [x, z] = (p => [p.x, p.z])(C.path.pos(b.s + d * n * 3, line[at].lat ?? b.lat));
  } else ({ x, z } = aim);
  const e = wrap(Math.atan2(x - me.x, me.z - z) - h);
  // slow for a turn ahead, and for whatever stands in the way
  let v = 24;
  for (let k = at; k < Math.min(line.length, at + 20); k++) if (line[k].turn) v = Math.min(v, 7.5 + (k - at) * 1);
  if (Math.abs(e) > 0.5) v = Math.min(v, 7);
  const fx = Math.sin(h),
    fz = -Math.cos(h);
  for (const t of D.traffic())
    if (t.on) {
      const g = t.o.group.position,
        a = (g.x - me.x) * fx + (g.z - me.z) * fz,
        l = (g.z - me.z) * fx - (g.x - me.x) * fz;
      if (a > 0 && a < 34 && Math.abs(l) < 2.2) v = Math.min(v, Math.max(0, (a - 8) * 0.8));
    }
  i.steer = clamp(e * 2.6, -1, 1);
  i.gas = b.speed < v ? 0.7 : 0;
  i.brake = b.speed > v + 1.5 && b.u > 1 ? 0.8 : 0;
  // against a wall or a stopped car for long: back off, then try again, and at last put the car back on the road (R)
  if (still > 1.5 && v > 3 && back < -3) back = 1.6;
  if ((back -= 1 / 60) > 0) Object.assign(i, { gas: 0, brake: 0.8, steer: -i.steer });
  return i;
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
    if (C.road !== road) S.di === 3 && di === 3 ? st.hands++ : st.swaps++;
    still = b.speed < 1 ? still + 1 / 60 : 0;
    const T = D.traffic().filter(t => t.on),
      moved = C.road !== road && (S.di !== 3 || di !== 3);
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
        st.reset = (st.reset || 0) + 1;
      }
      from = { road, s: b.s };
    }
    if (road === goal.road && Math.abs(b.s - goal.s) < 12) {
      st.trips++;
      trip();
    } else if (S.t - t0 > 420 || still > 90) {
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
