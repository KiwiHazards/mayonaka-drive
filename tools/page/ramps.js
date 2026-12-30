// PORT=8123 node tools/page.mjs OUT page/ramps.js [MINUTES=12]
// Every slip road both ways at 10 to 80 m/s and at 60, 30 and 15 steps a second, then at random: no NaN, never outside what can be driven
// on, and place, heading, height and camera go on without a break over every change of road and of world. Then the closed barriers in events.
const N = await import('./js/net.js'),
  M = await import('./js/ramps.js'),
  { EVENTS } = await import('./js/career.js'),
  E = C.E,
  { rig } = E,
  out = [];
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
D.shot({ d: 3, s: 200, road: 'chuo' });
D.shot({ d: 2, s: 500 });
D.shot({ d: 1, s: 500 });
C.enterMode();
S.run = true;
C.roam();
E.pop = () => {};
const traffic = C.traffic.bind(C),
  slipTraffic = C.ramps.traffic.bind(C.ramps);
C.traffic = C.ramps.traffic = () => {};
const b = C.body,
  inp = C.inp,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853;
C.read = () => inp;
const st = { steps: 0, nan: 0, outside: 0, worst: 0, jump: 0, jumpMost: 0, head: 0, high: 0, cam: 0, camMost: 0, swaps: 0, moves: 0 },
  notes = [];
/** Where the car is, in the world shown */
const place = () => {
  const p = C.path.pos(b.s, b.lat);
  return { x: p.x, y: p.y, z: p.z, h: C.path.at(b.s).a + b.psi, di: S.di, road: C.road };
};
/** How far the car stands over the edge of the road it is on, metres */
function over() {
  const R = N.ROAD[C.road],
    X = R.ring && N.RAMPS.find(x => x.ring === C.road && M.beside(x, b.s)),
    c = Math.cos(b.psi),
    n = Math.sin(b.psi);
  let o = 0;
  if (R.ramp || R.ring)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const p = (i * b.length) / 2 + (b.off || 0),
          q = (j * b.width) / 2,
          s = b.s + p * c - q * n,
          lat = b.lat + p * n + q * c;
        if (R.ramp) o = Math.max(o, lat - R.half(s, 1), -lat - R.half(s, -1));
        else o = Math.max(o, lat - 8.15, -lat - (X ? M.edge(X, s, b.lat) : 8.15));
      }
  return o;
}
// the ordinary change of world leaves the car where it is and moves the world: compare within the slip road instead
const u = () => (N.ROAD[C.road].ramp ? N.ROAD[C.road].u0 + b.s : null);
function step(dt) {
  const a = place(),
    ua = u(),
    ra = rig.pos.clone(),
    la = b.lat;
  S.t += dt;
  C.update(dt);
  const c = place(),
    ub = u(),
    v = Math.max(b.speed, 1) * dt * 1.6 + 0.3;
  D.pose(dt);
  st.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, c.y, rig.pos.x, rig.pos.y, rig.pos.z].every(Number.isFinite)) st.nan++;
  const o = over();
  st.worst = Math.max(st.worst, o);
  if (o > 0.06) {
    st.outside++;
    if (notes.length < 8) notes.push(`outside ${o.toFixed(2)} on ${C.road} s ${b.s.toFixed(1)} lat ${b.lat.toFixed(2)} psi ${b.psi.toFixed(2)} v ${b.speed.toFixed(0)}`);
  }
  if (a.road !== c.road) st.moves++;
  if (a.di === c.di) {
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d > v) {
      st.jump++;
      st.jumpMost = Math.max(st.jumpMost, d - v);
      if (notes.length < 8) notes.push(`jump ${d.toFixed(2)} of ${v.toFixed(2)} ${a.road} > ${c.road} s ${b.s.toFixed(1)}`);
    }
    if (Math.abs(wrap(a.h - c.h)) > 0.12 + 5 * dt) st.head++;
    if (Math.abs(a.y - c.y) > 0.03 + 0.12 * v) st.high++;
    const q = ra.distanceTo(rig.pos);
    if (q > v * 1.6 + 1.2) {
      st.cam++;
      st.camMost = Math.max(st.camMost, q);
      if (notes.length < 8) notes.push(`camera ${q.toFixed(2)} (${rig.i}) ${a.road} > ${c.road} s ${b.s.toFixed(1)} v ${b.speed.toFixed(0)}`);
    }
  } else {
    st.swaps++;
    if (ua !== null && ub !== null && (Math.abs(ua - ub) > v || Math.abs(la - b.lat) > v)) st.jump++;
  }
}
function keep(lat, speed, dir) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    k = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  Object.assign(inp, {
    steer: clamp(-e * 2.6 + (lat - b.lat) * face * 0.22 + k * face * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < speed ? 1 : 0,
    brake: b.speed > speed + 1.5 ? 1 : 0,
    hand: 0,
    nos: 0,
  });
  if (face !== dir) inp.steer = 1;
}
const seat = (road, s, lat, v, dir) => {
  C.put(N.ROAD[road].di, s, lat, 5, road);
  b.place(s, lat, v, dir > 0 ? 0 : Math.PI);
  rig.snap = true;
  D.pose(0.016);
};
// ---------- every one both ways
let good = 0,
  runs = 0;
const bad = [];
for (const X of N.RAMPS.filter(x => !x.far && !x.out)) // (the one out to the Wangan line: page/wangan.js)
  for (const way of [1, -1]) // 1: as traffic goes
    for (const v of [10, 16, 25, 40, 60, 80])
      for (const hz of [60, 30, 15]) {
        rig.set(runs % 10);
        const down = (way > 0) === X.exit, // from the ring to the street
          city = X.exit ? 'c' : 'c';
        if (down) seat(X.ring, X.at - X.f * Math.max(95, 40 + v * 2.4), -5.4, way < 0 ? Math.min(v, 38) : v, X.f);
        else seat(X.street, X.cross - 60, X.exit ? 3.1 : -3.1, v, 1);
        const sw = st.swaps;
        let t = 0,
          ok = false;
        for (; t < 90; t += 1 / hz) {
          const R = N.ROAD[C.road];
          if (R.ramp) keep(0, v, down === X.exit ? 1 : -1);
          else if (R.ring) {
            keep(down ? ((b.s - X.z0) * X.f > 20 ? 4.3 - M.edge(X, b.s, -99) : -5.4) : -5.4, way < 0 ? Math.min(v, 38) : v, down ? X.f : -X.f); // the bay bends just before the mouth that faces the wrong way
            if (!down && t > 2 && (b.s - X.z0) * X.f < -30) ok = true;
          } else {
            keep(down ? (X.exit ? 2.5 : -2.5) : X.exit ? 3.1 : -3.1, v, down ? -1 : 1);
            if (down && t > 2 && b.s < X.cross - 40) ok = true;
          }
          if (ok) break;
          step(1 / hz);
        }
        runs++;
        if (ok && st.swaps === sw + 1) good++;
        else bad.push(`${X.id} way ${way} v ${v} hz ${hz}: ended on ${C.road} s ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} v ${b.speed.toFixed(1)} psi ${b.psi.toFixed(2)} swaps ${st.swaps - sw}`);
      }
out.push(`every slip road both ways: ${good}/${runs} runs came out at the other end`, ...bad.slice(0, 8));
// ---------- at random
let seed = 11;
const rnd = (a = 0, c = 1) => a + (c - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647),
  any = l => l[(rnd() * l.length) | 0],
  MIN = +'MINUTES' || 12;
for (let t = 0, next = 0, jump = 0, hz = 60; t < MIN * 60; ) {
  if (t >= jump) {
    jump = t + rnd(8, 22);
    const X = any(N.RAMPS.filter(x => !x.far && !x.out)),
      k = rnd();
    if (k < 0.4) seat(X.ring, X.n - X.f * rnd(5, 120), any([-9, -5.4, -2]), rnd(5, 60), any([1, -1]));
    else if (k < 0.8) {
      const R = any(X.roads);
      seat(R.id, rnd(5, R.path.len - 5), rnd(-2, 2), rnd(5, 60), any([1, -1]));
    } else seat(X.street, X.cross - rnd(20, 60), any([-3, 3]), rnd(5, 50), 1);
    hz = any([60, 60, 30, 15]);
    rig.set((rnd() * 10) | 0);
  }
  if (t >= next) {
    next = t + rnd(0.2, 1.3);
    Object.assign(inp, { steer: any([-1, -0.4, 0, 0, 0.4, 1]), gas: +(rnd() < 0.8), brake: +(rnd() < 0.15), hand: +(rnd() < 0.15), nos: +(rnd() < 0.15) });
    b.nitro = 1;
    if (rnd() < 0.03) C.recover();
  }
  step(1 / hz);
  t += 1 / hz;
}
out.push(`random ${MIN} min; all: ${JSON.stringify(st, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))}`, ...notes);
// ---------- shut in an event
const ring = EVENTS.find(e => !e.course && e.di === undefined) || EVENTS[0];
C.start(ring.id);
const shut = [N.streets.ramps];
let left = 0;
for (const X of N.RAMPS.filter(x => !x.far && !x.out)) {
  for (const v of [15, 35]) {
    C.clearRivals();
    C.put(N.ROAD[X.ring].di, X.at - X.f * 60, -5.4, 5);
    b.place(X.at - X.f * 60, -5.4, v, X.f > 0 ? -0.2 : Math.PI + 0.2);
    for (let t = 0; t < 6; t += 1 / 30) {
      Object.assign(inp, { steer: -0.25, gas: 1, brake: 0, hand: 0, nos: 0 });
      C.update(1 / 30);
      if (C.road !== X.ring || b.lat - b.reach(0, -1) < -8.2) left++;
    }
  }
}
C.roam();
out.push(`in an event: open ${shut} steps off the ring ${left}; open again ${N.streets.ramps}`);
C.traffic = traffic;
C.ramps.traffic = slipTraffic;
return out.join('\n');
