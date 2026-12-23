// PORT=8123 node tools/page.mjs OUT page/pass.js PART=drive|joints|cameras|recover|wheels|cost STEP=60 CFROM=160 CTO=9999 [TRIPS=5] [SEED=1] [CAR=tsubame]
// The mountain pass. drive: up and down it TRIPS times in traffic, watching for bad values, leaving the road and being stuck.
// joints: in and out of its tunnel from every lane. cameras: all ten, every few metres, against walls, slopes and trees. wheels: on the ground. recover: R everywhere.
const P = await import('/js/passroad.js'),
  N = await import('/js/net.js'),
  { passDriver } = await import('/tools/passdriver.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3); // builds the forks
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.owns('CAR') || C.career.addCar('CAR');
C.career.state.current = 'CAR';
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
const b = C.body,
  out = [],
  read = C.read.bind(C),
  sees = () => C.path.pos(b.s, b.lat);
let steps = 0,
  bad = 0,
  outside = 0,
  hits = 0,
  most = 0,
  overlap = 0;
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) hits++;
  crash(v, s, w, z);
};
function watch() {
  steps++;
  if (![b.s, b.lat, b.u, b.w, b.r, b.psi, S.pitch, S.roll].every(Number.isFinite)) bad++;
  if (S.di === 4) {
    for (const side of [-1, 1]) if (side * b.lat + b.reach(0, side) > P.half(b.s, side) + 0.12) outside++;
    if (b.s + b.reach(1, 0) > P.PLACE.park[1] + 0.05) outside++;
  }
  const T = D.traffic().filter(t => t.on);
  most = Math.max(most, T.length);
  for (const [i, t] of T.entries()) {
    if (![t.s, t.lat, t.v].every(Number.isFinite)) bad++;
    for (const o of T.slice(i + 1)) if (Math.abs(t.s - o.s) < (t.len + o.len) / 2 - 0.4 && Math.abs(t.lat - o.lat) < 1.3) overlap++;
  }
}
const part = 'PART';
if (part === 'drive') {
  const auto = passDriver(D, C, S, P, { keys: true, skill: 0.72 }),
    times = [];
  C.roam();
  C.put(4, 330, -2.1, 10);
  for (let n = 0; n < (+'TRIPS' || 5) * 2; n++) {
    const up = n % 2 === 0;
    if (up) C.put(4, 330, -2.1, 10); // a fast car turning at the foot could leave through the tunnel
    auto.go(up ? 1 : -1);
    let t = 0;
    while (t < 420 && (up ? b.s < P.PLACE.park[1] - 34 : b.s > 340)) {
      step(0.25, {}, watch);
      t += 0.25;
    }
    times.push((t >= 420 ? 'STUCK at ' + (b.s | 0) + ' ' : '') + Math.round(t));
  }
  out.push(`legs in s: ${times.join(' ')}`);
  out.push(`steps ${steps} bad ${bad} outside ${outside} hits ${hits} most traffic ${most} traffic overlap frames ${overlap}`);
}
if (part === 'joints') {
  C.traffic = () => {};
  let n = 0,
    good = 0;
  const inp = C.inp;
  for (const [road, dir, wants] of [
    ['shinjuku', 1, ['pass', 'bay', 'bay', 'bay']],
    ['hibiya', 1, ['pass', 'bay', 'bay', 'bay']],
    ['pass', -1, ['shinjuku', 'shinjuku', 'shinjuku', 'hibiya']],
  ])
    [-5.4, -2.1, 2.1, 5.4].forEach((lat, k) => {
      const R = N.ROAD[road],
        face = dir > 0 ? 0 : Math.PI;
      C.put(R.di, dir > 0 ? R.len - N.SWAP - 60 : N.SWAP + 60, 0, 0, road);
      b.place(b.s, lat, 25, face);
      const h0 = hits;
      C.read = () => {
        const e = Math.atan2(Math.sin(b.psi - face), Math.cos(b.psi - face)),
          near = S.di === 4 && dir > 0 ? Math.sign(lat) * Math.min(Math.abs(lat), P.half(b.s, Math.sign(lat)) - 1.7) : lat;
        return Object.assign(inp, { steer: Math.max(-1, Math.min(1, -e * 2.5 + (near - b.lat) * dir * 0.3 + C.path.curve(b.s) * dir * 40)), gas: b.speed < 25 ? 0.6 : 0, brake: 0, hand: 0, nos: 0 });
      };
      step(9, {}, watch);
      n++;
      if (C.road === wants[k] && hits === h0) good++;
      else out.push(`${road} from ${lat}: on ${C.road}, wanted ${wants[k]}, hits ${hits - h0}`);
    });
  out.push(`joints ${good}/${n}, bad ${bad} outside ${outside}`);
}
if (part === 'recover') {
  C.traffic = () => {};
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
  let wrong = 0,
    n = 0;
  C.roam();
  C.put(4, 400, -2);
  for (let s = 152; s < P.PLACE.park[1]; s += 7)
    for (const psi of [0, 1.5, 3.1]) {
      b.place(s, (Math.random() - 0.5) * 8, 0, psi);
      C.recover();
      step(0.1, {}, watch);
      n++;
      if (b.hit || Math.abs(b.lat) > 2.2 || C.road !== 'pass' || Math.abs(b.s - s) > 9) wrong++;
    }
  out.push(`recover ${n - wrong}/${n} right, bad ${bad} outside ${outside}`);
}
if (part === 'cameras') {
  // what may not be entered: the land and everything on it, tested with rays from the car and with a small box round the lens
  C.traffic = () => {};
  C.read = () => C.inp;
  C.put(4, 330, -2);
  const land = D.world[4].solid;
  let n = 0,
    inside = 0,
    low = 0;
  const worst = {};
  for (let s = TFROM; s < TTO; s += 6)
    for (const [lat, psi] of [
      [-2.3, 0],
      [2.3, Math.PI],
      [0, 1.4],
      [-2, -1.9],
    ])
      for (let k = 0; k < 10; k++) {
        b.place(s, lat, 20, psi);
        C.sync(0);
        D.rig.set(k);
        D.pose(1 / 60);
        for (let q = 0; q < 3; q++) {
          S.t += 3.1;
          const cam = D.rig.update({ path: C.path, road: 'pass', s, lat, v: 20, dt: 1 / 60, t: S.t, hero: C.E.hero(), wide: 99 - 86, yaw: psi, fast: true });
          n++;
          if (![cam.position.x, cam.position.y, cam.position.z].every(Number.isFinite)) bad++;
          if (cam.position.y < 0.2) low++;
          const what = land?.(cam.position);
          if (what) {
            inside++;
            const key = D.rig.id + ' ' + what;
            (worst[key] ||= []).push(s);
          }
        }
      }
  out.push(`cameras ${n} places, inside something ${inside}, below the road ${low}, bad ${bad}`);
  for (const k in worst) out.push(`  ${k}: ${worst[k].length} near s ${[...new Set(worst[k])].slice(0, 12).join(' ')}`);
}
if (part === 'wheels') {
  // every wheel of every kind of car on the road's surface, and the car's own number for the slope against the world's
  const v = new D.THREE.Vector3(),
    most = {},
    look = (name, g, wheels) => {
      g.updateMatrixWorld(true);
      for (const [x, z] of wheels) {
        v.set(x, 0, z).applyMatrix4(g.matrixWorld);
        const e = Math.abs(v.y - P.ground(v.x, v.z));
        if (!(e <= (most[name]?.[0] ?? -1))) most[name] = [e, b.s];
      }
    };
  C.traffic = () => {};
  C.read = () => C.inp;
  C.put(4, 330, -2);
  const T = D.traffic(),
    { passPose } = await import('/js/passdrive.js');
  for (let s = 160; s < P.PLACE.park[1] - 4; s += 3.7) {
    for (const [lat, psi] of [
      [-2.3, 0],
      [2.3, 3.1],
      [-P.half(s, -1) + 1, 0.2],
      [P.half(s, 1) - 1, -0.4],
      [0, 1.4],
      [-2, -1.9],
    ]) {
      b.place(s, lat, 0, psi);
      C.sync(0);
      D.pose(0);
      look('player', C.E.hero().group, C.E.hero().specs.wheels);
    }
    for (const t of T) {
      const dir = T.indexOf(t) % 2 ? 1 : -1;
      Object.assign(t, { on: true, s, lat: -dir * P.lane(s), dir, v: 10 * dir, vl: 0, yaw: 0 });
      passPose(C, t, 0);
      look(t.len > 8 ? 'bus' : 'traffic', t.o.group, [-1, 1].flatMap(x => [-1, 1].map(z => [x * 0.75, z * t.len * 0.29])));
    }
  }
  for (const k in most) out.push(`${k}: at most ${(most[k][0] * 100).toFixed(1)} cm off the road, at s ${most[k][1] | 0}`);
}
if (part === 'cost') {
  // an ordinary frame, as the game draws it, in the chase and drone cameras, up and down
  const r = D.pipe.r,
    all = [];
  r.info.autoReset = false;
  C.put(4, 330, -2);
  for (let s = CFROM; s < Math.min(CTO, P.PLACE.park[1] - 10); s += STEP)
    for (const [psi, cam] of [
      [0, 0],
      [Math.PI, 0],
      [0, 7],
    ]) {
      b.place(s, psi ? 2.2 : -2.2, 20, psi);
      C.sync(0);
      D.rig.set(cam);
      r.info.reset();
      D.frame(0.016, false);
      all.push([D.pipe.calls, D.pipe.tris, `s ${s} ${psi ? 'down' : 'up'} camera ${cam}`]);
    }
  for (const k of [0, 1]) {
    all.sort((x, y) => y[k] - x[k]);
    out.push(`${k ? 'triangles' : 'draw calls'}: ${all.slice(0, 4).map(x => x[k] + ' at ' + x[2]).join(', ')}, median ${all[all.length >> 1][k]}`);
  }
}
C.read = read;
return out.join('\n');
