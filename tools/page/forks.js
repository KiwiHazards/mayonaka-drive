// PORT=8123 node tools/page.mjs OUT page/forks.js [MINUTES=40]
// Every tunnel joint both ways with every choice from every lane, the dividers from all sides, events that must never fork,
// and a random drive through downtown and the forks.
const N = await import('./js/net.js'),
  { EVENTS } = await import('./js/career.js'),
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
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.roam();
E.pop = () => {};
const traffic = C.traffic.bind(C);
C.traffic = () => {};
const b = C.body,
  W = N.WALL,
  SW = N.SWAP,
  inp = C.inp,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x));
C.read = () => inp;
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
const stat = { steps: 0, nan: 0, outside: 0, inDivider: 0, swaps: 0, wrongWay: 0, jumped: 0, handovers: 0, flap: 0 },
  seen = new Set();
const half = () => (Math.abs(Math.cos(b.psi)) * b.width + Math.abs(Math.sin(b.psi)) * b.length) / 2,
  long = () => (Math.abs(Math.sin(b.psi)) * b.width + Math.abs(Math.cos(b.psi)) * b.length) / 2;
// every swap: the joint table, and the same place in the tunnel
let lastSwap = null;
const swap = C.swap.bind(C);
C.swap = () => {
  const road = C.road,
    len = C.path.len,
    q = { s: b.s, lat: b.lat, psi: b.psi, v: b.speed };
  swap();
  if (b.s === q.s) return;
  const dir = q.s > len / 2 ? 1 : -1,
    j = N.JOINTS.find(j => (dir > 0 ? j.ends : j.starts).includes(road)),
    to = dir > 0 ? j.starts : j.ends,
    forks = C.mode === 'roam' && !!E.forks,
    want = forks && to.length > 1 && q.lat * dir < -3.75 ? to[1] : to[0],
    off = dir > 0 ? q.s - (len - SW) : q.s - SW,
    now = dir > 0 ? b.s - SW : b.s - (C.path.len - SW);
  stat.swaps++;
  seen.add(`${road} ${dir > 0 ? 'fwd' : 'back'} > ${C.road}`);
  if (C.road !== want || S.di !== N.ROAD[want].di) stat.wrongWay++;
  if (b.lat !== q.lat || b.psi !== q.psi || b.speed !== q.v || Math.abs(now - off) > 1e-6) stat.jumped++;
  lastSwap = { road, to: C.road, dir };
};
let last = null;
const ho = C.handOver.bind(C);
C.handOver = c => {
  const from = C.road;
  ho(c);
  stat.handovers++;
  if (last && C.road === last.from && S.t - last.t < 0.3) stat.flap++;
  last = { from, t: S.t };
};
const rects = N.ROADS.filter(r => r.di === 3).map(r => {
  const o = r.path.at(r.cross[0].s);
  return {
    r,
    o,
    f: [Math.sin(o.a), -Math.cos(o.a)],
    lo: r.path.open ? 0 : -1e9,
    hi: r.path.open ? r.cross[r.cross.length - 1].s - r.cross[0].s : 1e9,
  };
});
function inside() {
  const straight = C.path.open || (b.s > 350 && b.s < C.path.len - 350);
  if (S.di !== 3 || !straight) return Math.abs(b.lat) + half() <= (S.di === 3 ? W : 8.15) + 2e-3;
  const p = C.path.pos(b.s, b.lat),
    h = C.path.at(b.s).a + b.psi,
    s = Math.abs(Math.sin(h)),
    c = Math.abs(Math.cos(h)),
    ex = (s * b.length + c * b.width) / 2,
    ez = (c * b.length + s * b.width) / 2;
  return rects.some(({ o, f, lo, hi }) => {
    const dx = p.x - o.x,
      dz = p.z - o.z,
      t = dx * f[0] + dz * f[1],
      d = dz * f[0] - dx * f[1],
      ea = Math.abs(f[0]) * ex + Math.abs(f[1]) * ez,
      ep = Math.abs(f[1]) * ex + Math.abs(f[0]) * ez;
    return Math.abs(d) + ep <= W + 2e-3 && t - ea >= lo - W - 2e-3 && t + ea <= hi + W + 2e-3;
  }) || clear(p.x, p.z, h);
}
function step(dt = 1 / 60) {
  S.t += dt;
  C.update(dt);
  const p = C.path.pos(b.s, b.lat),
    hero = E.hero();
  hero.group.position.set(p.x, 0, p.z);
  hero.group.rotation.set(0, -C.path.at(b.s).a - S.yaw, 0);
  hero.group.updateMatrixWorld(true);
  rig.update({ path: C.path, road: C.road, s: S.s, lat: S.lat, v: S.v, dt, t: S.t, hero, wide: 11.4, yaw: S.yaw + S.beta * 0.6, fast: true });
  stat.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, rig.pos.x, rig.pos.z].every(Number.isFinite)) stat.nan++;
  if (!inside()) stat.outside++;
  if (C.mode === 'roam' && !C.path.open)
    for (const end of [SW, C.path.len - SW])
      if (Math.abs(b.s - end) < N.FORK.half + long() - 0.05)
        for (const at of [-N.FORK.lat, N.FORK.lat])
          if (Math.abs(b.lat - at) < half() + N.FORK.wide / 2 - 2e-3) stat.inDivider++;
}
/** Set the car down on a road. face 1 towards higher s, -1 back down it; u its own forward speed */
function seat(road, s, lat, u, face = 1) {
  C.put(N.ROAD[road].di, s, lat, 10, road);
  b.place(s, lat, u, face > 0 ? 0 : Math.PI);
  b.nitro = 0;
  rig.snap = true;
}
function keep(lat, speed, dir) {
  // hold a lane; dir is the way the car is travelling along the road
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    base = face > 0 ? 0 : Math.PI,
    e = Math.atan2(Math.sin(b.psi - base), Math.cos(b.psi - base)),
    rev = Math.sign(b.u) || 1;
  Object.assign(inp, {
    steer: clamp((-e * 2.5 + (lat - b.lat) * face * 0.25 * rev + C.path.curve(b.s) * face * 40) * rev, -1, 1),
    gas: face === dir && b.speed < speed ? 0.8 : 0,
    brake: 0,
    hand: 0,
    nos: 0,
  });
}
const out = [],
  fails = [],
  LANES = [-5.4, -2.1, 2.1, 5.4];
// ---- joints: forwards, backwards, and rolling backwards while still facing forwards
let cases = 0,
  good = 0;
const car = D.traffic()[0];
for (const J of N.JOINTS)
  for (const dir of [1, -1])
    for (const road of dir > 0 ? J.ends : J.starts)
      for (const lat of LANES)
        for (const face of dir > 0 ? [1] : [-1, 1]) {
          const R = N.ROAD[road],
            to = dir > 0 ? J.starts : J.ends,
            want = to.length > 1 && lat * dir < -3.75 ? to[1] : to[0];
          // rolling backwards is slow and unsteady: start close and let it run
          const back = face !== dir,
            near = back ? 5 : 45,
            drive = () => (back ? Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0 }) : keep(lat, 30, dir));
          seat(road, dir > 0 ? R.len - SW - near : SW + near, lat, back ? -10 : 25, face);
          Object.assign(car, { on: true, s: b.s + dir * 20, lat: 2.1, road, dir: 1, v: 0, len: 4 });
          const s0 = car.s,
            n = stat.swaps;
          let hit = 0;
          for (let t = 0; t < 6 && stat.swaps === n; t += 1 / 60) {
            drive();
            step();
            if (b.hit) hit++;
          }
          cases++;
          const moved = lastSwap && (dir > 0 ? -(R.len - 2 * SW) : N.ROAD[lastSwap.to].len - 2 * SW),
            carOk = !car.on || Math.abs(car.s - s0 - moved) < 1e-6,
            tagOk = !car.on || (R.di < 3 && N.ROAD[want].di < 3) || car.road === want;
          for (let t = 0; t < (back ? 0.4 : 2); t += 1 / 60) {
            drive();
            step();
            if (b.hit) hit++;
          }
          if (stat.swaps === n + 1 && C.road === want && !hit && Math.abs(b.lat - lat) < 0.8 && carOk && tagOk) good++;
          else fails.push(`${road} dir ${dir} face ${face} lane ${lat}: on ${C.road} want ${want} hit ${hit} lat ${b.lat.toFixed(2)} car ${carOk} ${tagOk}`);
          car.on = false;
        }
out.push(`joints: ${good}/${cases} runs right (swapped once, lane kept, nothing touched, traffic carried); choices seen ${seen.size}`);
// ---- dividers
const tunnels = N.ROADS.filter(r => !r.path.open),
  seen0 = { ...stat };
let runs = 0,
  nose = 0,
  noseSlow = 0,
  side = 0;
for (const R of tunnels)
  for (const end of [SW, R.len - SW])
    for (const at of [-3.75, 3.75]) {
      // head on, and a little off centre
      for (const off of [-1, -0.4, 0, 0.4, 1])
        for (const [u, dt] of [
          [12, 1 / 60],
          [40, 1 / 30],
          [80, 0.05],
        ]) {
          const dir = end === SW ? -1 : 1; // drive at it from the open road, towards the swap point
          seat(R.id, end - dir * 30, at + off, u, dir);
          const v0 = b.speed;
          Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0 });
          let hit = 0;
          for (let t = 0; t < 40 / u; t += dt) {
            step(dt);
            if (b.hit) hit++;
            if (hit) break;
          }
          runs++;
          if (hit) {
            nose++;
            if (b.speed < v0 - 1) noseSlow++;
          }
        }
      // from the side, inner and outer, gently to hard, and fully sideways
      for (const from of [-1, 1])
        for (const angle of [0.08, 0.3, 0.8, 1.57])
          for (const [u, dt] of [
            [10, 1 / 60],
            [35, 1 / 30],
            [80, 0.05],
          ]) {
            const R2 = N.ROAD[R.id],
              dir = end === SW ? -1 : 1,
              psi = (dir > 0 ? 0 : Math.PI) - from * dir * angle;
            seat(R2.id, end - dir * 15, at + from * (angle > 1 ? 2.6 : 2), u, dir);
            b.psi = Math.atan2(Math.sin(psi), Math.cos(psi));
            Object.assign(inp, { steer: 0, gas: 0.5, brake: 0, hand: 0 });
            for (let t = 0; t < 1.5; t += dt) {
              step(dt);
              if (b.hit) side++;
            }
            runs++;
          }
    }
out.push(`dividers: ${runs} runs at ${tunnels.length * 2} tunnel ends; nose hits ${nose} (${noseSlow} lost speed), side contacts ${side}; inside a divider ${stat.inDivider - seen0.inDivider}, outside walls ${stat.outside - seen0.outside}`);
// ---- events never fork and the dividers are not there
let ev = 0,
  evGood = 0;
for (const R of N.ROADS.filter(r => r.ring))
  for (const [dir, lat] of [
    [1, -5.4],
    [-1, 5.4],
  ]) {
    C.start(EVENTS[0].id);
    C.clearRivals();
    seat(R.id, dir > 0 ? R.len - SW - 40 : SW + 40, lat, 25, dir);
    C.mode = 'run';
    const n = stat.swaps;
    for (let t = 0; t < 5 && stat.swaps === n; t += 1 / 60) {
      keep(lat, 30, dir);
      step();
    }
    ev++;
    if (stat.swaps === n + 1 && N.RING.includes(C.road)) evGood++;
    // straight through where a divider would stand
    seat(R.id, SW - 25, 3.75, 20);
    C.mode = 'run';
    Object.assign(inp, { steer: 0, gas: 0.3, brake: 0, hand: 0 });
    let hit = 0;
    for (let t = 0; t < 0.5; t += 1 / 60) {
      step();
      if (b.hit) hit++;
    }
    ev++;
    if (!hit && Math.abs(b.lat - 3.75) < 0.5) evGood++;
    C.roam();
  }
out.push(`events: ${evGood}/${ev} (fixed route, no dividers)`);
// ---- random drive
let seed = 5;
const rnd = (a = 0, c = 1) => a + (c - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647),
  any = list => list[(rnd() * list.length) | 0],
  before = { ...stat },
  MIN = +'MINUTES' || 40;
let lane = -5.4,
  way = 1,
  auto = false;
for (let t = 0, next = 0, jump = 0; t < MIN * 60; ) {
  if (t >= jump) {
    jump = t + rnd(10, 40);
    const R = rnd() < 0.55 ? any(N.ROADS.filter(r => r.di === 3)) : any(tunnels);
    way = any([1, -1]);
    const s = R.path.open ? any(R.cross).s + rnd(-6, 6) : way > 0 ? R.len - SW - rnd(20, 200) : SW + rnd(20, 200);
    seat(R.id, s, any([-5.4, -2.1, 2.1, 5.4]), rnd(0, 30), way);
    if (R.path.open) C.recover();
  }
  if (t >= next) {
    next = t + rnd(0.2, 1.5);
    auto = rnd() < (C.path.open ? 0.15 : 0.7);
    lane = any([-5.4, -3.75, -2.1, 2.1, 3.75, 5.4]);
    way = Math.cos(b.psi) < 0 ? -1 : 1;
    Object.assign(inp, { steer: any([-1, -1, 0, 0, 1, 1]), gas: +(rnd() < 0.8), brake: +(rnd() < 0.15), hand: +(rnd() < 0.12), nos: +(rnd() < 0.1) });
    if (rnd() < 0.02) C.recover();
    rig.set((rnd() * 10) | 0);
  }
  if (auto) keep(lane, 45, way);
  b.nitro = b.spec.nitro;
  const dt = any([1 / 60, 1 / 60, 1 / 30, 0.05]);
  step(dt);
  t += dt;
}
const d = k => stat[k] - before[k];
out.push(`random drive ${MIN} simulated min: ${d('steps')} steps, ${d('swaps')} tunnel swaps, ${d('handovers')} hand-overs, outside ${d('outside')}, inside a divider ${d('inDivider')}`);
out.push(`all: steps ${stat.steps} nan ${stat.nan} outside ${stat.outside} inDivider ${stat.inDivider} wrong road at a swap ${stat.wrongWay} jumped at a swap ${stat.jumped} flap ${stat.flap}`);
C.traffic = traffic;
return out.concat(fails.slice(0, 10)).join('\n');
