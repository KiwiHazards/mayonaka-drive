// PORT=8123 node tools/page.mjs OUT page/turns.js
// A scripted car (real physics, steering only) through all 16 junctions, every pair of arms, then pushed through at speed and thrown in sideways.
// Checks every step: finite, inside the drivable cross, the camera out of the buildings; every hand-over: the same place and heading, no camera jump.
const N = await import('./js/net.js'),
  E = C.E,
  { rig } = E;
D.shot({ d: 0, s: 478 });
if (!E.setRoad) {
  // a build without the new worlds: only the roads change
  E.enter = (di, road) => Object.assign(S, { di, road: road || (di < 3 ? N.RING[di] : 'hibiya') });
  E.setRoad = road => (S.road = road);
}
if (!E.forks) Object.defineProperty(E, 'forks', { value: { show() {} }, configurable: true }); // dividers and forks on
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.roam();
E.pop = () => {};
C.traffic = () => {};
const b = C.body,
  W = N.WALL,
  diff = (a, c) => Math.atan2(Math.sin(a - c), Math.cos(a - c)),
  world = () => {
    const p = C.path.pos(b.s, b.lat);
    return { x: p.x, z: p.z, h: C.path.at(b.s).a + b.psi };
  };
const rects = N.ROADS.filter(r => r.di === 3 && !r.ramp).map(r => {
  // measured from the first crossing, on the straight part (gated roads start in a curve)
  const o = r.path.at(r.cross[0].s),
    open = r.path.open;
  return {
    o,
    f: [Math.sin(o.a), -Math.cos(o.a)],
    lo: open ? 0 : -1e9,
    hi: open ? r.cross[r.cross.length - 1].s - r.cross[0].s : 1e9,
  };
});
/** Is the box (centre, half extents along world x and z) inside one road, `half` to each side? */
const within = (x, z, ex, ez, half) =>
  rects.some(({ o, f, lo, hi }) => {
    const dx = x - o.x,
      dz = z - o.z,
      t = dx * f[0] + dz * f[1],
      d = dz * f[0] - dx * f[1],
      ea = Math.abs(f[0]) * ex + Math.abs(f[1]) * ez,
      ep = Math.abs(f[1]) * ex + Math.abs(f[0]) * ez;
    return Math.abs(d) + ep <= half + 2e-3 && t - ea >= lo - half - 2e-3 && t + ea <= hi + half + 2e-3;
  });
/** The exact test, for a car turned on the crossing itself: its four corners each on a road, and no building corner inside its outline */
const clear = (x, z, h) => {
  const f = [Math.sin(h), -Math.cos(h)],
    r = [Math.cos(h), Math.sin(h)],
    off = b.off || 0,
    l = b.length / 2,
    w = b.width / 2,
    on = (px, pz) =>
      rects.some(({ o, f, lo, hi }) => {
        const t = (px - o.x) * f[0] + (pz - o.z) * f[1],
          d = (pz - o.z) * f[0] - (px - o.x) * f[1];
        return Math.abs(d) <= W + 2e-3 && t >= lo - W - 2e-3 && t <= hi + W + 2e-3;
      });
  for (const i of [-1, 1])
    for (const j of [-1, 1]) if (!on(x + f[0] * (off + i * l) + r[0] * j * w, z + f[1] * (off + i * l) + r[1] * j * w)) return false;
  for (const J of N.JUNCTIONS) {
    if (Math.hypot(J.x - x, J.z - z) > 25) continue;
    const u = rects.find(q => Math.abs((J.z - q.o.z) * q.f[0] - (J.x - q.o.x) * q.f[1]) < 0.01).f;
    for (const i of [-W, W])
      for (const j of [-W, W]) {
        const dx = J.x + u[0] * i - u[1] * j - x,
          dz = J.z + u[1] * i + u[0] * j - z;
        if (Math.abs(dx * f[0] + dz * f[1] - off) < l - 2e-3 && Math.abs(dx * r[0] + dz * r[1]) < w - 2e-3) return false;
      }
  }
  return true;
};
const stat = {
  steps: 0,
  hands: 0,
  nan: 0,
  outside: 0,
  camBuilding: 0,
  dp: 0,
  dh: 0,
  push: 0,
  camMove: 0,
  camJump: 0,
  lookJump: 0,
  flap: 0,
  compared: 0,
};
let track = null,
  handed = false,
  swapped = false;
const ho = C.handOver.bind(C);
let last = null;
C.handOver = c => {
  const a = world(),
    from = C.road;
  ho(c);
  const z = world();
  stat.hands++;
  if (last && C.road === last.from && S.t - last.t < 0.3) stat.flap++;
  last = { from, t: S.t };
  stat.dp = Math.max(stat.dp, Math.hypot(z.x - a.x, z.z - a.z));
  stat.dh = Math.max(stat.dh, Math.abs(diff(z.h, a.h)) * 57.2958);
  handed = true;
};
const inp = C.inp;
C.read = () => inp;
function step(dt) {
  const before = world(),
    v0 = b.speed;
  handed = false;
  swapped = false;
  const road0 = C.road;
  S.t += dt;
  C.update(dt);
  if (C.road !== road0 && !handed) {
    swapped = true; // ran into a tunnel: forks.js checks those
    return;
  }
  const p = world(),
    hero = E.hero(),
    at = C.path.at(S.s);
  hero.group.position.set(p.x, 0, p.z);
  hero.group.rotation.set(0, -at.a - S.yaw, 0);
  hero.group.updateMatrixWorld(true);
  rig.update({ path: C.path, road: C.road, s: S.s, lat: S.lat, v: S.v, dt, t: S.t, hero, wide: 11.4, yaw: S.yaw + S.beta * 0.6, fast: true });
  stat.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, rig.pos.x, rig.pos.y, rig.pos.z].every(Number.isFinite)) stat.nan++;
  const s = Math.abs(Math.sin(p.h)),
    c = Math.abs(Math.cos(p.h));
  // the gated roads curve away into their tunnels past the straight part: there it is simply a wall each side
  if (!C.path.open && (b.s < 350 || b.s > C.path.len - 350)) {
    if (Math.abs(b.lat) + (Math.abs(Math.cos(b.psi)) * b.width + Math.abs(Math.sin(b.psi)) * b.length) / 2 > W + 2e-3) stat.outside++;
  } else {
    if (!within(p.x, p.z, (s * b.length + c * b.width) / 2, (c * b.length + s * b.width) / 2, W) && !clear(p.x, p.z, p.h)) stat.outside++;
    if (!within(rig.pos.x, rig.pos.z, 0, 0, 12.4)) stat.camBuilding++;
  }
  stat.push = Math.max(stat.push, Math.hypot(p.x - before.x, p.z - before.z) - Math.max(v0, b.speed) * dt);
  if (track) {
    const look = rig.look.clone().sub(rig.pos).normalize();
    track.push({ pos: rig.pos.clone(), look, hand: handed, hit: !!b.hit });
  }
}
/** Largest camera step at a hand-over beyond the two steps either side of it */
function jumps(list, cam) {
  const m = list.map((q, i) => (i ? q.pos.distanceTo(list[i - 1].pos) : 0)),
    a = list.map((q, i) => (i ? q.look.angleTo(list[i - 1].look) * 57.2958 : 0));
  for (let i = 3; i < list.length - 2; i++) {
    stat.camMove = Math.max(stat.camMove, m[i]);
    // cinematic cuts to a new shot on purpose, and a crash shakes the camera whether or not there is a hand-over
    if (!list[i].hand || cam === 'cine' || list.slice(i - 2, i + 3).some(q => q.hit)) continue;
    stat.compared++;
    const near = x => Math.max(x[i - 2], x[i - 1], x[i + 1], x[i + 2]);
    stat.camJump = Math.max(stat.camJump, m[i] - near(m));
    stat.lookJump = Math.max(stat.lookJump, a[i] - near(a));
  }
}
const unit = a => [Math.sin(a), -Math.cos(a)],
  left = d => [3.5 * d[1], -3.5 * d[0]],
  add = (...v) => v.reduce((a, c) => [a[0] + c[0], a[1] + c[1]]),
  mul = (v, k) => [v[0] * k, v[1] * k];
function arms(J) {
  const list = [];
  for (const q of J.roads) {
    const R = N.ROAD[q.road],
      c = R.cross.find(x => x.j === J),
      a = R.path.at(q.s).a;
    if (c.on) list.push({ road: q.road, u: unit(a) });
    if (c.back) list.push({ road: q.road, u: unit(a + Math.PI) });
  }
  return list;
}
/** Stand the car at world place P, heading along d, on a road */
function seat(road, P, d, v) {
  const R = N.ROAD[road],
    s0 = R.cross[0].s,
    o = R.path.at(s0),
    f = unit(o.a),
    dx = P[0] - o.x,
    dz = P[1] - o.z,
    s = s0 + dx * f[0] + dz * f[1],
    lat = dz * f[0] - dx * f[1],
    psi = diff(Math.atan2(d[0], -d[1]), o.a);
  C.put(3, s, lat, v, road);
  b.place(s, lat, v, psi);
  b.nitro = 0;
  C.sync(0);
}
function run(J, from, to, { speed = 9, far = 40, dt = 1 / 60, cam = 0 }) {
  const J0 = [J.x, J.z],
    oi = left(mul(from.u, -1)),
    oo = left(to.u),
    A = add(J0, mul(from.u, 11), oi),
    Z = add(J0, mul(to.u, 11), oo),
    straight = from.u[0] * to.u[0] + from.u[1] * to.u[1] < -0.5,
    K = straight ? mul(add(A, Z), 0.5) : add(J0, oi, oo),
    line = [];
  for (let d = far; d > 11; d--) line.push(add(J0, mul(from.u, d), oi));
  for (let t = 0; t <= 1; t += 0.05) line.push(add(mul(A, (1 - t) ** 2), mul(K, 2 * t * (1 - t)), mul(Z, t * t)));
  for (let d = 12; d < 70; d++) line.push(add(J0, mul(to.u, d), oo));
  seat(from.road, line[0], mul(from.u, -1), speed);
  rig.set(cam);
  track = [];
  let i = 0,
    ok = false;
  for (let t = 0; t < 30 && !ok; t += dt) {
    const p = world();
    while (i < line.length - 1 && Math.hypot(line[i + 1][0] - p.x, line[i + 1][1] - p.z) <= Math.hypot(line[i][0] - p.x, line[i][1] - p.z)) i++;
    const aim = line[Math.min(line.length - 1, i + Math.round(4 + b.speed * 0.25))],
      e = diff(Math.atan2(aim[0] - p.x, p.z - aim[1]), p.h),
      want = straight && speed === 9 ? 16 : speed;
    Object.assign(inp, { steer: Math.max(-1, Math.min(1, e * 2.6)), gas: b.speed < want ? (speed > 9 ? 1 : 0.6) : 0, brake: b.speed > want + 1.5 ? 0.7 : 0, hand: 0, nos: 0 });
    step(dt);
    if (swapped) break;
    const q = world();
    ok = C.road === to.road && (q.x - J.x) * to.u[0] + (q.z - J.z) * to.u[1] > 30;
  }
  jumps(track, rig.id);
  track = null;
  return ok;
}
const out = [],
  fails = [];
let legal = 0,
  passed = 0;
const cases = N.JUNCTIONS.flatMap(J => arms(J).flatMap(from => arms(J).flatMap(to => (from === to || (from.road === to.road && from.u[0] === to.u[0] && from.u[1] === to.u[1]) ? [] : [{ J, from, to }]))));
for (const cam of [0, 1])
  for (const { J, from, to } of cases) {
    legal++;
    if (run(J, from, to, { cam })) passed++;
    else fails.push(`${J.id} ${from.road}(${from.u.map(Math.round)}) > ${to.road}(${to.u.map(Math.round)}) ends on ${C.road} s ${b.s.toFixed(1)} lat ${b.lat.toFixed(1)}`);
  }
out.push(`junctions ${N.JUNCTIONS.length}, arm pairs ${cases.length}; legal runs (chase and far) ${passed}/${legal}`);
const snap1 = () => `steps ${stat.steps} handovers ${stat.hands} nan ${stat.nan} outside ${stat.outside} cameraInBuilding ${stat.camBuilding} flap ${stat.flap}`;
out.push(snap1());
out.push(`hand-over: position ${(stat.dp * 100).toFixed(6)} cm, heading ${stat.dh.toFixed(6)} deg; camera beyond neighbouring steps ${stat.camJump.toFixed(3)} m, look ${stat.lookJump.toFixed(2)} deg; largest camera step ${stat.camMove.toFixed(2)} m (${stat.compared} hand-overs without a crash compared)`);
// the other cameras
let other = 0;
cases.forEach(({ J, from, to }, i) => {
  if (run(J, from, to, { cam: i % 10 })) other++;
});
out.push(`all ten cameras ${other}/${cases.length}; camera beyond neighbours ${stat.camJump.toFixed(3)} m, look ${stat.lookJump.toFixed(2)} deg, in building ${stat.camBuilding}`);
// pushed through at speed, long frames included
for (const speed of [25, 45, 80])
  for (const dt of [1 / 60, 0.05]) for (const { J, from, to } of cases) run(J, from, to, { speed, far: 80, dt, cam: 0 });
out.push('after speed runs: ' + snap1() + ` push beyond v*dt ${stat.push.toFixed(2)} m`);
// thrown in sideways, any heading, any spin
let seed = 11;
const rnd = (a = 0, c = 1) => a + (c - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let n = 0; n < 1500; n++) {
  const J = N.JUNCTIONS[n % 16],
    A = arms(J),
    from = A[(n >> 4) % A.length],
    dt = [1 / 60, 1 / 30, 0.05][n % 3];
  seat(from.road, add([J.x, J.z], mul(from.u, rnd(0, 20)), [rnd(-3, 3), rnd(-3, 3)]), unit(rnd(-3.14, 3.14)), 0);
  b.u = rnd(-20, 80);
  b.w = rnd(-30, 30);
  b.r = rnd(-3, 3);
  Object.assign(inp, { steer: Math.round(rnd(-1, 1)), gas: +(rnd() < 0.7), brake: +(rnd() < 0.2), hand: +(rnd() < 0.3), nos: 0 });
  rig.set(n % 2);
  rig.snap = true;
  const outside0 = stat.outside;
  step(1e-4); // settle into the shape if the throw started through a wall
  stat.outside = outside0;
  track = [];
  for (let t = 0; t < 2; t += dt) {
    step(dt);
    if (swapped || S.di !== 3) break;
  }
  jumps(track, rig.id);
  track = null;
}
out.push('after 1500 throws: ' + snap1());
out.push(`hand-over: position ${(stat.dp * 100).toFixed(6)} cm, heading ${stat.dh.toFixed(6)} deg; camera beyond neighbouring steps ${stat.camJump.toFixed(3)} m, look ${stat.lookJump.toFixed(2)} deg (${stat.compared} compared)`);
out.push(...fails.slice(0, 8));
return out.join('\n');
