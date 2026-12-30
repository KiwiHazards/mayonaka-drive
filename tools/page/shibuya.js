// PORT=8123 node tools/page.mjs OUT page/shibuya.js PART=way|drive|memory|events|card|shots [SPEED=20] [TIMES=5] [ONLY=] [SEED=1] CARS=stick|keys
// (give every argument). Shibuya and Harajuku (di 12), made after page/shonan.js. way: in from Shinjuku by the slip road and out by both
// tunnels, at several speeds and step sizes, every step measured: bad values, outside the road, a break in place, heading, height or
// camera; the shut exit and the shut ends in an event; the tunnels round about lead where they did. drive: the whole road both ways in
// traffic at SPEED, all ten cameras checked against ground, walls and roofs; draw calls and triangles every 100 m (limits 550 and 1.1 M),
// the longest frame of building. memory: in and out TIMES times, what stays on the graphics card, by name. events: each event driven to
// its end, and the traps. shots: stills (W, H).
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  T = await import('/js/shibuya.js'),
  M = await import('/js/ramps.js'),
  CA = await import('/js/career.js'),
  CAM = await import('/js/cams.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 20,
  times = +'TIMES' || 5,
  only = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null,
  FAR = T.SHIBUYA,
  out = [],
  r = D.pipe.r,
  E = C.E,
  { rig } = E;
r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(4); // the real game has the pass and its shaders from the start
D.enter(3); // builds the forks
D.shot({ d: 1, s: 500 });
D.places.prime(); // as the start of the campaign does
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.chapter = () => 5; // every chapter open
C.career.pickStarter('tsubame');
C.career.owns('gekko') || C.career.addCar('gekko');
C.career.state.current = 'gekko';
C.enterMode();
S.run = true;
E.pop = () => {};
C.save = () => {};
C.roam();
const b = C.body,
  inp = C.inp,
  far = PL.farOf(FAR),
  L = far.len,
  A = N.RAMPS.find(x => x.id === 'shibuya-out'),
  B = N.RAMPS.find(x => x.id === 'shibuya-in'),
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, swaps: 0, hits: 0, most: 0, overlap: 0, longest: 0, stuck: 0 },
  notes = [],
  note = t => notes.length < 16 && notes.push('  ' + t);
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) (st.hits++, note(`hit at ${C.road} ${b.s.toFixed(0)} lat ${f1(b.lat)} speed ${b.speed.toFixed(0)} side ${s} ${w || ''}`));
  crash(v, s, w, z);
};
const place = () => {
  const p = C.path.pos(b.s, b.lat);
  return { x: p.x, y: p.y, z: p.z, h: C.path.at(b.s).a + b.psi, di: S.di, road: C.road };
};
/** How far the car stands over the edge of the road, metres */
function over() {
  const Q = N.ROAD[C.road],
    X = Q.di === 1 ? A : Q.far ? B : null,
    c = Math.cos(b.psi),
    n = Math.sin(b.psi);
  let o = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = (i * b.length) / 2 + (b.off || 0),
        q = (j * b.width) / 2,
        s = b.s + p * c - q * n,
        lat = b.lat + p * n + q * c,
        near = X && M.beside(X, s);
      if (Q.ramp) o = Math.max(o, lat - Q.half(s, 1), -lat - Q.half(s, -1));
      else if (Q.far) o = Math.max(o, lat - far.half(s, 1), -lat - (near ? M.edge(X, s, b.lat) : far.half(s, -1)));
      else if (Q.di === 1) o = Math.max(o, lat - 8.15, -lat - (near ? M.edge(X, s, b.lat) : 8.15));
    }
  return o;
}
const u = () => (N.ROAD[C.road].ramp ? N.ROAD[C.road].u0 + b.s : null);
/** The camera, as main.js moves it in every frame (D.pose leaves it alone) */
const cam = dt =>
  rig.update({ path: C.path, road: S.road, s: S.s, lat: S.lat, v: S.v, dt, t: S.t, hero: D.hero(), wide: 13, yaw: S.yaw + S.beta * 0.6, fast: true });
/** One step of the game, measured */
function tick(dt = 1 / 60) {
  const a = place(),
    ra = rig.pos.clone(),
    snapped = rig.snap,
    la = b.lat,
    va = b.speed,
    ua = u(),
    before = D.places.stats.dropped,
    t0 = performance.now();
  D.places.tend(dt); // what a frame does
  const ms = performance.now() - t0;
  if (D.places.busy && ms > st.longest) ((st.longest = ms), (st.where = `at ${C.road} ${f1(b.s)} with ${D.world[FAR]?.built || 0} parts built`));
  if (ms > 30) note(`a frame of ${f1(ms)} ms (built ${D.places.stats.built}, dropped ${D.places.stats.dropped}, before it ${before}) at ${C.road} ${f1(b.s)}, ${D.world[FAR]?.built || 0} parts built`);
  S.t += dt;
  C.update(dt);
  const c = place(),
    v = Math.max(b.speed, va, 1) * dt * 1.6 + 0.3;
  D.pose(dt);
  cam(dt);
  st.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, c.y, S.pitch, S.roll, rig.pos.x, rig.pos.y, rig.pos.z].every(Number.isFinite)) st.bad++;
  const o = over();
  st.worst = Math.max(st.worst, o);
  if (o > 0.12) (st.outside++, note(`outside ${o.toFixed(2)} on ${C.road} s ${f1(b.s)} lat ${b.lat.toFixed(2)} v ${b.speed.toFixed(0)}`));
  if (st.set) st.set = 0; // the test itself moved the car
  else if (a.di === c.di) {
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d > v) (st.jump++, note(`jump ${d.toFixed(2)} of ${v.toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (Math.abs(wrap(a.h - c.h)) > 0.12 + 5 * dt) (st.head++, note(`heading ${wrap(a.h - c.h).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (Math.abs(a.y - c.y) > 0.03 + 0.14 * v) (st.high++, note(`height ${(a.y - c.y).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    const q = ra.distanceTo(rig.pos);
    if (!snapped && q > v * 1.6 + 1.2) (st.cam++, note(`camera ${CAM.CAMS[rig.i]?.id} ${q.toFixed(2)} on ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
  } else if (a.di !== c.di) {
    st.swaps++;
    const ub = u();
    // the covered bend leaves the car where it is on the slip road; a tunnel leaves it where it is across the road
    if ((ua !== null && ub !== null && Math.abs(ua - ub) > v) || Math.abs(la - b.lat) > v) (st.jump++, note(`jump over the change ${a.road} > ${c.road}`));
  }
  if (S.di === FAR) {
    const on = D.traffic().filter(t => t.on);
    st.most = Math.max(st.most, on.length);
    for (const [i, t] of on.entries()) {
      if (![t.s, t.lat, t.v].every(Number.isFinite)) st.bad++;
      for (const o2 of on.slice(i + 1))
        if (Math.abs(t.s - o2.s) < (t.len + o2.len) / 2 - 0.4 && Math.abs(t.lat - o2.lat) < 1.3 && !(t.stun > 0 || o2.stun > 0 || t.spin || o2.spin) && st.overlap++ % 200 === 0)
          note(`overlap at ${t.s.toFixed(0)}: lat ${f1(t.lat)} ${f1(o2.lat)} v ${t.v.toFixed(0)} ${o2.v.toFixed(0)}`);
    }
  }
}
/** Hold a place across the road and a speed, facing dir */
function keep(lat, speed, dir, grip = 6) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    c = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  // as fast as the bends ahead allow
  let v = speed;
  if (N.ROAD[C.road].far)
    for (let d = 0; d < 110; d += 6) {
      const k = Math.abs(C.path.curve(clamp(b.s + dir * d, 1, C.path.len - 1)));
      v = Math.min(v, Math.sqrt(grip / Math.max(k, 1e-4) + 2 * 5 * d));
    }
  Object.assign(inp, {
steer: clamp((clamp((lat - b.lat) * face * 0.09, -0.13, 0.13) - e) * clamp(60 / Math.max(b.speed, 10), 1.4, 4) + c * face * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < v ? 1 : 0,
    brake: b.speed > v + 1 ? clamp((b.speed - v) / 4, 0.2, 1) : 0,
    hand: 0,
    nos: 0,
  });
  if (face !== dir) inp.steer = 1;
}
/** Somebody who drives in traffic: behind a slow car he waits for a gap and passes it, at bars he stops */
function drive(dir, v0, grip) {
  let side = -1;
  C.read = () => {
    const own = -dir * 2.1;
    let g = 1e3,
      v = v0,
      come = 1e3,
      beside = false;
    const mine = [];
    for (const t of D.traffic()) {
      if (!t.on) continue;
      const d = (t.s - b.s) * dir - (t.len + b.length) / 2;
      if (d < -14) continue;
      if (Math.sign(t.lat) === Math.sign(own) && Math.abs(t.lat) > 0.6) {
        mine.push(d);
        if (d < -0) beside = true;
        else if (d < g) ((g = d), (v = t.v * dir));
      } else if (d < come) come = d;
    }
    const closing = Math.max(0, b.speed - v),
      after = Math.min(1e3, ...mine.filter(d => d > g + 1)),
      need = (g + 26) / Math.max(5, v0 + 4 - v) + 1;
    if (side < 0 && g < 40 && v < v0 - 3 && after > g + 60 && come > need * (v0 + 20) && Math.abs(C.path.curve(clamp(b.s + dir * 60, 1, L - 1))) < 0.009) side = 1;
    if (side > 0 && !beside && (g > 16 || come < 60)) side = -1;
    const passing = side > 0,
      want = passing ? v0 + 4 : g < 16 + closing * closing * 0.14 + b.speed * 0.6 ? Math.max(0, v + (g - 10) * 0.5) : v0;
    keep(passing ? -own : own, want, dir, grip);
    return inp;
  };
}
const seat = (road, s, lat, v, dir) => {
    C.put(N.ROAD[road].di, s, lat, 5, road);
    b.place(s, lat, v, dir > 0 ? 0 : Math.PI);
    st.set = 1;
    rig.snap = true;
    D.pose(0.016);
  },
  all = () => {
    for (let i = 0; i < 30000 && D.places.busy; i++) D.places.tend(1 / 60);
  },
  costs = [],
  cost = () => {
    D.frame(0.016, false);
    r.info.reset();
    D.frame(0.016, false);
    costs.push({ s: Math.round(b.s), calls: r.info.render.calls, tris: r.info.render.triangles });
  },
  sum = () =>
    `steps ${st.steps}, bad ${st.bad}, outside ${st.outside} (worst ${st.worst.toFixed(2)} m), breaks in place ${st.jump}, heading ${st.head}, height ${st.high}, camera ${st.cam}; changes of world ${st.swaps}`;

const until = (f, most = 400, dt = 1 / 60, every) => {
    let t = 0;
    for (; !f() && t < most; t += dt) (tick(dt), every?.());
    return +t.toFixed(1);
  },
  mem = () => {
    const m = D.places.memory();
    return `${m.geometries} geometries, ${m.textures} textures, ${m.programs} programs [${m.places.join(' ')}]`;
  },
  place2 = () => `${C.road} s ${f1(b.s)} lat ${f1(b.lat)}`;
/** The middle of the lane that leaves the expressway */
const lane = () => -(8.15 + 0.5 + M.edge(A, b.s, -99)) / 2;
/** From Shinjuku to Aoyama by the slip road */
function inBy(v, hz = 60, from = A.at - 330) {
  seat('shinjuku', from, -5.4, v, 1);
  const sw = st.swaps;
  C.read = () => inp;
  let t = 0;
  for (; t < 120 && !(C.road === 'shibuya' && b.s > 860); t += 1 / hz) {
    const Q = N.ROAD[C.road];
    if (Q.ramp) keep(0, Math.min(v, 22), 1);
    else if (C.road === 'shinjuku') keep(b.s - A.z0 > 20 ? lane() : -5.4, b.s > A.n - 80 ? Math.min(v, 24) : v, 1);
    else keep(-5.4, v, 1);
    tick(1 / hz);
  }
  return { t, ok: C.road === 'shibuya' && st.swaps === sw + 1 };
}
/** And out by one of the tunnels */
function outBy(dir, lat, v, hz = 60) {
  seat('shibuya', dir < 0 ? 720 : L - 720, lat, v, dir);
  const sw = st.swaps;
  C.read = () => inp;
  let t = 0;
  for (; t < 120 && !(S.di !== FAR && t > 2 && Math.abs(b.s - (Math.cos(b.psi) > 0 ? N.SWAP : C.path.len - N.SWAP)) > 200); t += 1 / hz) {
    keep(S.di === FAR ? lat : b.lat, v, S.di === FAR ? dir : Math.cos(b.psi) < 0 ? -1 : 1);
    tick(1 / hz);
  }
  return { t, road: C.road, ok: st.swaps === sw + 1 };
}

if (part === 'way') {
  C.traffic = C.ramps.traffic = () => {};
  const load0 = D.places.stats.built;
  let good = 0,
    runs = 0;
  for (const v of [12, 20, 30, 42])
    for (const hz of [60, 30, 20]) {
      rig.set(runs % 10);
      const o = inBy(v, hz);
      runs++;
      if (o.ok) good++;
      else out.push(`  in at ${v} m/s, ${hz} steps: ended on ${place2()}`);
    }
  out.push(`in by the slip road: ${good}/${runs} runs came out at Aoyama`, sum());
  good = runs = 0;
  for (const [dir, lat, want] of [
    [-1, 2.1, 'roppongi'],
    [-1, 5.4, 'roppongi'],
    [1, -2.1, 'shinjuku'],
    [1, -5.4, 'yasukuni'],
  ])
    for (const [v, hz] of [
      [18, 60],
      [30, 30],
      [44, 60],
      [36, 20],
    ]) {
      rig.set(runs % 10);
      const o = outBy(dir, lat, v, hz);
      runs++;
      if (o.ok && o.road === want) good++;
      else out.push(`  out at ${v} m/s, way ${dir}, lane ${lat}: ended on ${place2()} (wanted ${want})`);
    }
  out.push(`out by the tunnels: ${good}/${runs} runs came out where their lane leads`, sum(), `places built ${D.places.stats.built - load0}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
  // nobody comes in by a tunnel: the roads round about lead where they always did
  for (const [road, dir, lat] of [
    ['roppongi', 1, -2.1],
    ['roppongi', 1, -5.4],
    ['shinjuku', -1, 2.1],
    ['shinjuku', -1, 5.4],
    ['yasukuni', -1, 5.4],
  ]) {
    const Q = N.ROAD[road];
    seat(road, dir < 0 ? N.SWAP + 400 : Q.path.len - N.SWAP - 400, lat, 30, dir);
    C.read = () => inp;
    for (let t = 0; t < 60 && C.road === road; t += 1 / 60) (keep(lat, 30, dir), tick());
    out.push(`  ${road}, lane ${lat}, by its ${dir > 0 ? 'end' : 'start'}: to ${C.road}`);
    if (C.road === 'shibuya') out.push('  INTO SHIBUYA BY A TUNNEL');
  }
  // in an event the exit is shut, and both ends of the road
  C.start('clock1');
  for (let i = 0; i < 400 && C.mode !== 'run'; i++) tick();
  seat('shinjuku', A.z0 - 80, -5.4, 30, 1);
  C.read = () => inp;
  for (let t = 0; t < 14 && C.road === 'shinjuku' && b.s < A.n + 60; t += 1 / 60) (keep(b.s - A.z0 > 20 ? lane() : -5.4, 30, 1), tick());
  out.push(`in an event, driven at the exit: on ${place2()} (the tip is at ${f1(A.n)})`);
  if (C.road !== 'shinjuku') out.push('  THROUGH THE SHUT EXIT');
  C.roam();
  C.traffic = () => {};
  for (const [s, dir, lat] of [
    [700, -1, 2.1],
    [L - 700, 1, -2.1],
  ]) {
    seat('shibuya', s, lat, 20, dir);
    const open = N.streets.ramps;
    N.streets.ramps = false;
    b.place(s, lat, 30, dir > 0 ? 0 : Math.PI);
    let hit = 0;
    for (let q = 0; q < 1800 && !(q > 500 && b.speed < 0.5); q++) {
      keep(lat, 30, dir);
      b.step(1 / 60, inp, { curve: q => C.path.curve(q), grade: 0, wet: 0 });
      const h = far.walls(b);
      if (h?.v > 2) hit = Math.max(hit, h.v);
    }
    out.push(`  shut, ${dir > 0 ? 'Yamate' : 'Aoyama'} end: stopped at s ${f1(b.s)} lat ${f1(b.lat)} (the change of world is at ${f1(dir > 0 ? L - N.SWAP : N.SWAP)}), hit ${f1(hit)} m/s`);
    N.streets.ramps = open;
  }
  out.push(sum(), ...notes);
}

const THREE_ = await import('/js/kit.js'),
  ray = new THREE_.THREE.Raycaster(),
  solid = () => {
    const l = [];
    D.world[FAR].group.traverseVisible(o => o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.index && l.push(o));
    return l;
  };
/** Where a point of the world is, by the road: s, and metres to its right */
const onRoad = p => {
  const s = far.nearest(p.x, p.z)?.s ?? b.s,
    c = far.path.at(s);
  return { s, lat: (p.x - c.x) * Math.cos(c.a) + (p.z - c.z) * Math.sin(c.a) };
};
ray.layers.enableAll();

if (part === 'drive') {
  const before = mem();
  C.traffic = () => {};
  const o0 = inBy(30, 60, 900);
  delete C.traffic;
  out.push(`in from Shinjuku in ${f1(o0.t)}s: ${place2()}`, `  before ${before}`, `  there ${mem()}`);
  for (const dir of [1, -1]) {
    if (dir < 0) seat('shibuya', L - 330, 2.1, 14, -1);
    else b.place(780, -2.1, 14, 0);
    drive(dir, pace, pace > 25 ? 8.5 : 5);
    let next = b.s + dir * 100,
      top = 0,
      way = b.s,
      still = 0,
      passed = 0,
      lastS = b.s,
      cams = 0,
      camBad = 0;
    costs.length = 0;
    const ahead = new Map(),
      q = [0, 0, 0],
      t = until(
        () => S.di !== FAR,
        1500,
        1 / 60,
        () => {
          top = Math.max(top, b.speed);
          still += b.speed < 0.6 ? 1 / 60 : 0;
          if (S.di !== FAR) return;
          for (const t of D.traffic()) {
            if (!t.on) (ahead.delete(t), 0);
            else {
              const d = Math.sign((t.s - b.s) * dir);
              if (ahead.get(t) === 1 && d === -1 && t.dir === dir) passed++;
              ahead.set(t, d);
            }
          }
          if ((b.s - next) * dir > 0) {
            // every 100 m: all ten cameras against the ground, the walls and the roofs, and what the picture costs
            next += dir * 100;
            cost();
            const keepCam = rig.i ?? 0;
            for (let i = 0; i < 10; i++) {
              rig.set(i);
              rig.snap = true;
              for (let k = 0; k < 90; k++) cam(1 / 60);
              const p = rig.cam.position,
                near = onRoad(p),
                y = far.path.y(near.s),
                from = C.path.pos(b.s, b.lat, 1.1),
                gap = p.clone().sub(from),
                long = gap.length();
              cams++;
              let why = '';
              if (Math.abs(near.lat) < far.half(near.s) && p.y < y + 0.12) why = `under the road (${f1(p.y - y)})`;
              if ((near.s < 300 || near.s > L - 300) && (Math.abs(near.lat) > far.half(near.s) + 1.2 || p.y > y + 6)) why = `outside the tunnel (lat ${f1(near.lat)}, ${f1(p.y - y)} m up)`;
              if (long > 2.4) {
                // nothing solid between the car's roof and the camera
                ray.set(from, gap.normalize());
                ray.far = long;
                D.world[FAR].group.updateMatrixWorld(true);
                const hit = ray.intersectObjects(solid(), false)[0];
                if (hit) why = `behind something ${f1(hit.distance)} of ${f1(long)} m away (${hit.object.userData.what || hit.object.material.name || 'mesh'}), lat ${f1(near.lat)}, ${f1(p.y - y)} m up`;
              }
              if (why && camBad++ < 14) out.push(`  camera ${CAM.CAMS?.[i]?.id || i} at s ${f1(b.s)}: ${why}`);
            }
            rig.set(keepCam);
            rig.snap = true;
            cam(1 / 60);
            st.set = 1;
          }
        },
      );
    void q;
    const m = costs.reduce((a, c) => (c.calls > a.calls ? c : a), costs[0]),
      n = costs.reduce((a, c) => (c.tris > a.tris ? c : a), costs[0]);
    out.push(
      `${dir > 0 ? 'to Shinjuku' : 'to Roppongi'} at ${pace} m/s: ${Math.abs(Math.round(way - lastS)) || Math.round(L)} m in ${t}s, top ${Math.round(top * 3.6)} km/h, now ${place2()}; stood still ${f1(still)} s, passed ${passed} cars, most traffic ${st.most}`,
      `  dearest: ${m.calls} calls at ${m.s} (limit 550), ${Math.round(n.tris / 1000)}k triangles at ${n.s} (limit 1100k); ${cams} cameras, ${camBad} in the wrong place`,
    );
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap} steps; longest building frame ${f1(st.longest)} ms ${st.where || ''}`, ...notes);
}

if (part === 'memory') {
  C.traffic = C.ramps.traffic = () => {};
  out.push(`before any: ${mem()}`);
  const { THREE } = await import('/js/kit.js'),
    alive = new Map(),
    listen = THREE.BufferGeometry.prototype.addEventListener;
  let visit = 0;
  THREE.BufferGeometry.prototype.addEventListener = function (type, f) {
    if (type === 'dispose' && !alive.has(this)) {
      alive.set(this, `visit ${visit}, ${this.attributes.position?.count} points${this.name ? ', ' + this.name : ''}`);
      listen.call(this, 'dispose', () => alive.delete(this));
    }
    return listen.call(this, type, f);
  };
  const seen = [],
    used = new Map(),
    born = new Map();
  for (let i = 0; i < times; i++) {
    visit = i + 1;
    inBy(30);
    C.read = () => inp;
    until(() => D.places.jobs[FAR]?.done, 400, 1 / 60, () => keep(-2.1, 6, 1));
    const own = new Set();
    // looked at in a few places, so that its things are really on the card
    for (const s of [420, 900, 1690, 2300, 2700, 3380, 3560, 4000, 4600, 5300, 6100]) {
      seat('shibuya', s, -2.1, 5, 1);
      tick();
      D.frame(0.016, false);
    }
    const inside = mem(),
      built = D.world[FAR]?.built;
    D.world[FAR]?.group.traverse(o => {
      if (o.geometry) own.add(o.geometry);
      for (const g of o.userData.lod || []) own.add(g);
    });
    seat('shibuya', L - 600, -2.1, 30, 1);
    until(() => S.di !== FAR, 60, 1 / 60, () => keep(-2.1, 30, 1));
    const on = C.road,
      t2 = until(() => !D.world[FAR], 200, 1 / 60, () => (keep(-2.1, 20, 1), b.s > C.path.len - 900 && ((st.set = 1), b.place(600, -2.1, 20, 0))));
    D.frame(0.016, false);
    seen.push(mem());
    for (const g of own) (used.set(g, (used.get(g) || 0) + 1), born.has(g) || born.set(g, visit));
    out.push(`${i + 1}: ${built} parts, ${inside}; out on ${on}; gone ${t2}s later: ${mem()}`);
  }
  const stay = [...used.keys()].filter(g => alive.has(g)),
    lost = stay.filter(g => used.get(g) < times - born.get(g) + 1);
  out.push(
    `of the ${used.size} geometries Shibuya had over ${times} visits ${stay.length} are still on the card: ${stay.length - lost.length} shared ones used by every visit, ${lost.length} left behind${lost.length ? ' (NOT GIVEN BACK) ' + lost.slice(0, 6).map(g => alive.get(g)).join('; ') : ''}`,
    `textures and programs of the last two visits: ${seen.slice(-2).map(x => x.split(', ').slice(1).join(', ')).join(' | ')}`,
    `longest frame of building or taking down ${f1(st.longest)} ms (${st.where})`,
    ...notes,
  );
}

/** Somebody who drives for time (after tools/passdriver.js): skill, the share of the tyres; line, how far across the bends; keys: on or off */
function racer(dir, skill, line, keys) {
  const M = Math.ceil(L / 4) + 1,
    want = new Float32Array(M),
    { spec } = b,
    a = spec.grip * 9.81 * skill,
    stop = spec.brake * 9.81 * 0.62 * skill;
  for (let i = 0; i < M; i++) want[i] = Math.min(47, Math.sqrt(a / Math.max(1e-4, Math.abs(far.path.curve(Math.min(L, i * 4))) * (1 - 0.1 * line))));
  for (let q = 1; q < M; q++) {
    const i = dir > 0 ? M - 1 - q : q;
    want[i] = Math.min(want[i], Math.sqrt((want[i + dir] ?? 90) ** 2 + 2 * stop * 4));
  }
  C.read = () => {
    const look = 6 + b.speed * 0.36,
      s = clamp(b.s + dir * look, 1, L - 1),
      free = !C.ev?.traffic,
      k = far.path.curve(clamp(s + dir * 10, 1, L - 1));
    let v = want[clamp(Math.round((b.s + dir * b.speed * 0.12) / 4), 0, M - 1)],
      lat = free ? clamp(k * 170, -1, 1) * 2 * line : -dir * 2.1;
    let g = 1e3,
      come = 1e3;
    if (!free)
      for (const t of D.traffic().filter(t => t.on)) {
        const d = (t.s - b.s) * dir - (t.len + b.length) / 2;
        if (d < -9) continue;
        if (t.dir === dir) d < g && ((g = d), t);
        else come = Math.min(come, Math.max(0, d));
        if (t.dir === dir && d < 14 + b.speed * 1.1 && d > -1) v = Math.min(v, Math.max(0, t.v * dir + (d - 9) * 0.6));
      }
    if (g < 60 && come > (b.speed + 24) * 4 && Math.abs(k) < 0.008) ((lat = dir * 2.1), (v = want[clamp(Math.round((b.s + dir * b.speed * 0.12) / 4), 0, M - 1)]));
    else if (g < 0.5) lat = Math.abs(b.lat + dir * 2.1) < 1.2 ? -dir * 2.1 : dir * 2.1;
    const p = far.path.pos(s, lat),
      m = far.path.pos(b.s, b.lat),
      h = far.path.at(b.s).a + b.psi,
      e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - h);
    let q = clamp(e * 2.4 * Math.min(1, 24 / Math.max(b.speed, 1)) - b.r * 0.1 + k * dir * b.speed * 0.4, -1, 1);
    if (keys) q = Math.abs(q) < 0.16 ? 0 : Math.sign(q);
    return Object.assign(inp, { steer: q, gas: b.speed < v ? (keys ? 1 : clamp((v - b.speed) * 0.5, 0.2, 1)) : 0, brake: b.speed > v + 1 ? (keys ? 1 : clamp((b.speed - v) * 0.4, 0.2, 1)) : 0, hand: 0, nos: 0 });
  };
}

if (part === 'events') {
  C.traffic = C.ramps.traffic = () => {};
  if (!only || only.includes('traps')) {
    const cash0 = C.career.state.cash;
    for (const t of CA.TRAPS.filter(x => x.road === 'shibuya')) {
      seat('shibuya', t.s - 320, -2.1, 40, 1);
      all();
      b.place(t.s - 320, -2.1, 40, 0);
      C.read = () => inp;
      until(() => b.s > t.s + 60, 14, 1 / 60, () => keep(-2.1, 50, 1, 14));
      const got = C.career.state.traps[t.id] || 0;
      out.push(`${t.id} (${t.name}) at s ${t.s}: ${got} km/h kept, stars ${t.stars.filter(v => got >= v).length} of ${t.stars}${got ? '' : '  NOT COUNTED'}`);
    }
    out.push(`traps paid ${(C.career.state.cash - cash0).toLocaleString('en')}`, `rewind out here: "${C.rewind.why()}"`);
  }
  delete C.traffic;
  delete C.ramps.traffic;
  for (const [id, car, skill] of [
    ['shibuya1', 'kagero', 0.84],
    ['shibuya2', 'kagero', 0.8],
    ['shibuya3', 'tsubame', 0.5],
    ['shibuya4', 'suisei', 0.8],
    ['shibuya5', 'suisei', 0.84],
    ['shibuya6', 'gekko', 0.84],
  ].map(([a, c, k]) => [a, c, k * (pace / 20)])) {
    if (only && !only.includes(id)) continue;
    const e = CA.EVENTS.find(x => x.id === id);
    C.career.owns(car) || C.career.addCar(car);
    C.career.state.current = car;
    C.fit();
    const st0 = C.career.status(id).status,
      cash = C.career.state.cash,
      dir = e.dir || 1;
    st.most = st.hits = 0;
    seat('shinjuku', 900, -5.4, 0, 1); // from the city, as the menu would
    C.start(id);
    st.set = 1;
    out.push(`${id} "${e.name}" (${st0}), ${car}, with ${skill.toFixed(2)} of its tyres: starts on ${C.road} at ${f1(b.s)}, parts built ${D.world[FAR]?.built}; par ${C.par.map(f1).join(' / ')} over ${e.dist} m`);
    for (let n = 0; n < 900 && C.mode !== 'run'; n++) tick();
    const shut = N.streets.ramps ? 'open' : 'shut';
    if (e.limit) {
      // round and round the crossing: the slider on a circle of its own, laid over the middle
      const { slider } = await import('/tools/slider.js'),
        Q = 17,
        at = T.PLACE.cross,
        ring = {
          path: { curve: () => 1 / Q, at: s => ({ a: s / Q }), pos: (s, l) => ({ x: -(Q - l) * Math.cos(s / Q), z: -(Q - l) * Math.sin(s / Q) }) },
          half: () => 24,
        },
        drv = slider(ring, { want: 0.4, dare: skill, at: 0, straight: 0, lag: 0.06 });
      let th = 0,
        on = false;
      const ghost = { spec: b.spec, across: () => b.u * Math.sin(ghost.psi) + b.w * Math.cos(ghost.psi) };
      C.read = () => {
        if (!on && b.s < at - 16) return (keep(-Q, 17, 1), inp);
        on = true;
        const a = Math.atan2(b.s - at, -b.lat);
        th += wrap(a - th);
        Object.assign(ghost, { s: Q * th, lat: Q - Math.hypot(b.s - at, b.lat), psi: wrap(b.psi - a), speed: b.speed, beta: b.beta, r: b.r });
        return Object.assign(inp, drv(ghost, 1 / 60));
      };
    } else if (e.type === 'drift') {
      const { slider } = await import('/tools/slider.js'),
        drv = slider(far, { dir, want: 0.3 + skill * 0.25, dare: 0.95, tight: 1 / 175, at: 0, straight: 0, lag: 0.05 });
      C.read = () => Object.assign(inp, drv(b, 1 / 60));
    } else racer(dir, skill, e.type === 'tofu' ? 0.3 : 0, e.type === 'tofu' ? false : 'CARS' === 'keys');
    let top = 0,
      won = 0;
    const t = until(
        () => ((won = C.crowd.praise?.won ?? won), (top = Math.max(top, b.speed)), C.mode !== 'run'),
        500,
        1 / 60,
      ),
      res = C.result || {};
    void t;
    out.push(
      `  ran ${f1(res.time ?? C.time)}s, top ${Math.round(top * 3.6)} km/h, most traffic ${st.most}, hits ${st.hits}, ended ${C.mode} ${res.why || ''} at ${C.road} ${f1(b.s)} (goal ${e.to?.s ?? e.limit + ' s'}); ends ${shut}${e.type === 'tofu' ? `; spilt ${f1(C.spill * 100)} %` : ''}${e.type === 'drift' ? `; score ${Math.round(C.score)} of ${e.target}, fans from the rail ${won}` : ''}`,
    );
    for (let i = 0; i < 300 && C.mode === 'done'; i++) tick();
    out.push(`  medal ${JSON.stringify(C.career.state.done[id] ?? null)}, paid ${(C.career.state.cash - cash).toLocaleString('en')} (the card says ${e.reward.cash.toLocaleString('en')}); now ${C.mode} on ${C.road} at ${f1(b.s)}`);
    C.roam();
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap}`, ...notes);
}

if (part === 'card') {
  // the place's name on the way in: the first time only, and never over the middle
  C.traffic = C.ramps.traffic = () => {};
  for (const [road, s, lat, dir] of [
    ['shibuya', 720, -2.1, 1],
    ['shibuya', 3000, -2.1, 1],
  ]) {
    seat(road, s, lat, 16, dir);
    all();
    C.read = () => (keep(lat, 16, dir), inp);
    for (let i = 0; i < 40; i++) tick();
    D.menu().hud?.(1);
    const e = document.getElementById('placecard'),
      q = e && !e.hidden ? e.getBoundingClientRect() : null;
    e?.getAnimations().forEach(a => ((a.currentTime = 1200), a.pause()));
    D.frame(0.016, false);
    // what else stands there
    const under = q
      ? [...document.querySelectorAll('#menus *, #stage button, #stage canvas')].filter(o => {
          if (e.contains(o) || o.contains(e) || o.id === 'gl' || !o.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return false;
          const w = o.getBoundingClientRect();
          return w.width && w.width < innerWidth * 0.8 && w.right > q.left && w.left < q.right && w.bottom > q.top && w.top < q.bottom;
        })
      : [];
    out.push(`${road}: ${q ? `"${e.innerText.replace(/\n/g, ' / ')}" ${[q.left, q.top, q.right, q.bottom].map(Math.round)} of ${innerWidth} x ${innerHeight}; over ${under.map(o => o.id || o.className || o.tagName).join(', ') || 'nothing'}` : 'no card'}`);
    if (q) await photo('card-' + road);
    e?.getAnimations().forEach(a => a.play());
    for (let i = 0; i < 170; i++) tick();
    if (e && !e.hidden) out.push('  STILL THERE');
  }
}
if (part === 'shots') {
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#menus, #menus *, #more, #stage .notice, #stage .notice * { visibility: hidden !important; }' })); // the place alone, no cards
  document.querySelector('#more')?.style.setProperty('visibility', 'hidden');
  document.getElementById('menus').style.visibility = 'hidden';
  const list = [
    ['01-aoyama', 760, -2.1, 1, 'chase'],
    ['02-avenue', 1180, -2.1, 1, 'chase'],
    ['03-bridge', 1590, -2.1, 1, 'chase'],
    ['04-corner', 2040, -2.1, 1, 'chase'],
    ['05-arch', 2235, -2.1, 1, 'chase'],
    ['06-station', 2350, 2.1, 1, 'chase'],
    ['07-lane', 2700, -2.1, 1, 'chase'],
    ['08-koen', 3060, -2.1, 1, 'chase'],
    ['09-crossing', 3375, -2.1, 1, 'chase'],
    ['10-crossing-far', 3415, -2.1, 1, 'far'],
    ['11-tracks', 3500, -2.1, 1, 'chase'],
    ['12-gado', 3560, -2.1, 1, 'chase'],
    ['13-dogenzaka', 3960, -2.1, 1, 'chase'],
    ['14-hotels', 4420, -2.1, 1, 'chase'],
    ['15-hill', 4790, -2.1, 1, 'chase'],
    ['16-yamate', 5560, -2.1, 1, 'chase'],
    ['17-back', 3700, 2.1, -1, 'chase'],
    // from beside the road, as the photo mode's camera could stand: metres on from the car, across, over the road, and where it looks
    ['31-crossing', 3428, -2.1, 1, 'chase', '', [-11, -9, 1.1, 40, 12, 9]],
    ['32-gado', 3590, -2.1, 1, 'chase', '', [7, -6.4, 1, -14, 8, 2.4]],
    ['33-steps', 3108, 2.1, 1, 'chase', '', [-9, -3, 1.4, 12, 16, 4]],
    ['34-avenue', 1500, -2.1, 1, 'chase', '', [-9, 5.6, 0.9, 30, -8, 5]],
    ['35-arch', 2262, 2.1, 1, 'chase', '', [-8, -3.5, 1.2, 14, 14, 3.6]],
    ['36-dogenzaka', 3900, -2.1, 1, 'chase', '', [-10, 3.6, 0.9, 40, -6, 9]],
    ['37-hotels', 4560, -2.1, 1, 'chase', '', [-8, 3.2, 1.1, 22, -5, 5]],
  ];
  for (const [name, s, lat, dir, cam, what, eye] of list) {
    if (only && !only.some(o => name.startsWith(o))) continue;
    seat('shibuya', s, lat, 14, dir);
    all();
    b.place(s, lat, 14, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    void what;
    for (let i = 0; i < 70; i++) (keep(lat, 14, dir), tick());
    if (eye) {
      const at = (d, a, y) => {
        const p = far.path.pos(b.s + d, 0, y),
          q = far.path.at(b.s + d).a;
        return new THREE_.THREE.Vector3(p.x + Math.cos(q) * a, p.y, p.z + Math.sin(q) * a);
      };
      const view = [at(...eye.slice(0, 3)), at(...eye.slice(3)), 50, 0];
      C.takedown.film = () => view.map(v => v.clone?.() ?? v);
    } else C.takedown.film = null;
    rig.snap = true;
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    r.info.reset();
    D.frame(0.016, false);
    const q = [r.info.render.calls, Math.round(r.info.render.triangles / 1000)];
    await photo(name); // the page itself, at its full size
    out.push(`${name}: ${f1(b.s)}, traffic ${D.traffic().filter(t => t.on).length}, ${q[0]} calls, ${q[1]}k`);
  }
}
if (part === 'shots') out.push(`steps ${st.steps}, bad ${st.bad}`, ...notes);
return out.join('\n');
