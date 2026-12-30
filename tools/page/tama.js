// PORT=8123 node tools/page.mjs OUT page/tama.js PART=way|drive|memory|crossing|events|card|shots [SPEED=16] [TIMES=5] [ONLY=] [SEED=1] CARS=stick|keys
// (give every argument). The Tama valley (di 9). way: in from the Chuo Expressway and out to the city, in and out by the Chuo
// as well, TIMES speeds and three step sizes, every step measured: bad values, outside the road, a break in place, heading,
// height or camera; both ends shut in an event. drive: the whole road both ways in traffic at SPEED, and all ten cameras
// checked against the ground and the tunnels; draw calls and triangles every 300 m (limits 550 and 1.1 M), the longest frame
// of building. memory: in and out TIMES times, what stays on the graphics card, by name. crossing: a car that arrives at every
// moment of its cycle, stops at the bars, is caught between them, comes flat out; traffic; the train never in anybody.
// events: each of the valley's events driven to its end, and the traps. shots: stills (W, H; ONLY=02-lake,05-dam for some).
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  T = await import('/js/tama.js'),
  LC = await import('/js/levelcrossing.js'),
  TL = await import('/js/districts/tama-land.js'),
  CA = await import('/js/career.js'),
  CAM = await import('/js/cams.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 16,
  times = +'TIMES' || 5,
  only = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null,
  FAR = T.TAMA,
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
  R = N.ROAD.tama,
  L = far.len,
  X = T.cross,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, swaps: 0, hits: 0, most: 0, overlap: 0, longest: 0, stuck: 0, inTrain: 0, overBar: 0 },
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
  const Q = N.ROAD[C.road].far;
  if (!Q) return 0;
  let o = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = (i * b.length) / 2 + (b.off || 0),
        q = (j * b.width) / 2,
        s = b.s + p * Math.cos(b.psi) - q * Math.sin(b.psi),
        lat = b.lat + p * Math.sin(b.psi) + q * Math.cos(b.psi);
      o = Math.max(o, lat - Q.half(s, 1), -lat - Q.half(s, -1));
    }
  return o;
}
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
  else if (a.di === c.di && a.road === c.road) {
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d > v) (st.jump++, note(`jump ${d.toFixed(2)} of ${v.toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (Math.abs(wrap(a.h - c.h)) > 0.12 + 5 * dt) (st.head++, note(`heading ${wrap(a.h - c.h).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (Math.abs(a.y - c.y) > 0.03 + 0.14 * v) (st.high++, note(`height ${(a.y - c.y).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    const q = ra.distanceTo(rig.pos);
    if (!snapped && q > v * 1.6 + 1.2) (st.cam++, note(`camera ${q.toFixed(2)} on ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
  } else if (a.di !== c.di) {
    st.swaps++;
    if (Math.abs(la - b.lat) > v) (st.jump++, note(`jump over the change ${a.road} > ${c.road}`));
  }
  if (S.di === FAR) {
    const on = D.traffic().filter(t => t.on);
    st.most = Math.max(st.most, on.length);
    for (const [i, t] of on.entries()) {
      if (![t.s, t.lat, t.v].every(Number.isFinite)) st.bad++;
      if (train(t.s, t.len / 2)) (st.inTrain++, note(`a car in the train at ${f1(t.s)}`));
      for (const o2 of on.slice(i + 1))
        if (Math.abs(t.s - o2.s) < (t.len + o2.len) / 2 - 0.4 && Math.abs(t.lat - o2.lat) < 1.3 && !(t.stun > 0 || o2.stun > 0 || t.spin || o2.spin) && st.overlap++ % 200 === 0)
          note(`overlap at ${t.s.toFixed(0)}: lat ${f1(t.lat)} ${f1(o2.lat)} v ${t.v.toFixed(0)} ${o2.v.toFixed(0)}`);
    }
    if (train(b.s, b.length / 2)) (st.inTrain++, note(`the player in the train at ${f1(b.s)}, u ${f1(X.u)}`));
  }
}
/** Is the train on the road there, and somebody at s, half long, on the track? */
const train = (s, half) => X.train && X.u > -4.6 && X.tail < 4.6 && s + half > X.at - 1.6 && s - half < X.at + 1.6;
/** Hold a place across the road and a speed, facing dir */
function keep(lat, speed, dir, grip = 6) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    c = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  // as fast as the bends ahead allow
  let v = speed;
  if (N.ROAD[C.road].far?.narrow)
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
    if (side < 0 && g < 40 && v < v0 - 3 && after > g + 60 && come > need * (v0 + 20) && Math.abs(C.path.curve(clamp(b.s + dir * 60, 1, L - 1))) < 0.009 && !(S.di === FAR && Math.abs(b.s - X.at) < 260)) side = 1;
    if (side > 0 && !beside && (g > 16 || come < 60)) side = -1;
    const passing = side > 0,
      want = passing ? v0 + 4 : g < 16 + closing * closing * 0.14 + b.speed * 0.6 ? Math.max(0, v + (g - 10) * 0.5) : v0;
    let bar = 1e9;
    if (S.di === FAR && (X.lit || X.shut) && !(Math.abs(b.s - X.at) < LC.GATE + 2)) {
      const d = (X.at - dir * (LC.GATE + 1.5) - b.s) * dir - b.length / 2;
      if (d > -1 && d < 200 && (X.shut || d > (b.speed * b.speed) / 14)) bar = Math.sqrt(Math.max(0, 9 * (d - 1)));
    }
    keep(passing ? -own : own, Math.min(want, bar), dir, grip);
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
/** From the Chuo Expressway into the valley, or out at the city's end, or back to the Chuo */
function through(from, dir, lat, v, hz, left = 420) {
  const Q = N.ROAD[from],
    // from the place of the change of world, dir away from it
    s0 = dir < 0 ? (Q.from ?? N.SWAP) + left : Q.to - left;
  seat(from, s0, lat, v, dir);
  C.read = () => inp;
  const t = until(() => C.road !== from, 90, 1 / hz, () => keep(Q.far?.narrow && (dir < 0 ? b.s > 300 : b.s < L - 300) ? Math.sign(lat) * 2.1 : lat, v, dir)),
    on = C.road,
    o = N.ROAD[on];
  if (on === from) return { on, t };
  // and on, 350 m into the new road
  const s1 = b.s;
  until(() => Math.abs(b.s - s1) > 350, 60, 1 / hz, () => keep(o.far?.narrow && Math.abs(b.s - s1) > 60 ? Math.sign(b.lat) * 2.1 : lat, v, dir));
  return { on: C.road, t };
}

if (part === 'way') {
  C.traffic = C.ramps.traffic = () => {};
  const load0 = D.places.stats.built;
  for (const [from, dir, lat, want] of [
    ['chuodo', -1, 2.1, 'tama'],
    ['chuodo', -1, 5.4, 'tama'],
    ['tama', 1, -2.1, 'chuodo'],
    ['tama', -1, 2.1, 'shinjuku'],
    ['tama', -1, 5.4, 'hibiya'],
  ]) {
    let good = 0;
    for (let i = 0; i < times; i++) {
      const v = [12, 20, 28, 40, 52][i % 5],
        hz = [60, 30, 20][i % 3];
      rig.set((i * 3 + (lat > 3 ? 1 : 0)) % 10);
      const o = through(from, dir, lat, v, hz);
      if (o.on === want) good++;
      else out.push(`  ${from} at ${v} m/s, ${hz} steps: ended on ${place2()}`);
    }
    out.push(`${from} ${dir > 0 ? 'on' : 'back'} in lane ${lat} to ${want}: ${good}/${times}`);
  }
  out.push(sum(), `places built ${D.places.stats.built - load0}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
  // the roads round about lead where they always did, and nobody comes in at the city's end
  for (const [road, dir, lat] of [
    ['shinjuku', 1, -2.1],
    ['shinjuku', 1, -5.4],
    ['shinjuku', -1, 2.1],
    ['shinjuku', -1, 5.4],
    ['hibiya', 1, -5.4],
  ])
    out.push(`  ${road}, lane ${lat}, by its ${dir > 0 ? 'end' : 'start'}: to ${through(road, dir, lat, 26, 60, 300).on}`);
  // and all the way in one go, from the Chuo to Shinjuku, nothing built before
  seat('shinjuku', 900, -2.1, 20, 1);
  until(() => !D.world[FAR], 30);
  out.push(`before the whole way: valley ${D.world[FAR] ? 'still built' : 'not built'}`);
  st.longest = 0;
  seat('chuodo', 1900, 2.1, 40, -1);
  C.read = () => inp;
  let shown = '';
  const t = until(() => C.road !== 'chuodo' && C.road !== 'tama', 900, 1 / 60, () => {
    keep(2.1, 34, -1);
    if (S.di === FAR && !shown) shown = `${D.world[FAR].built} parts built at the change of world`;
  });
  out.push(`the whole way in one go: on ${place2()} after ${t} s, ${shown}; longest building frame ${f1(st.longest)} ms ${st.where}`);
  // in an event both ends are shut: the valley's, and the Chuo's
  for (const [id, road, s, dir, lat] of [
    ['clock2', 'chuodo', 700, -1, 2.1],
    ['tama1', 'tama', 700, -1, 2.1],
    ['tama1', 'tama', L - 700, 1, -2.1],
  ]) {
    seat(road, s, lat, 20, dir);
    const ev = CA.EVENTS.find(e => e.id === id);
    C.mode = 'run';
    C.ev = { ...ev, road, s, dir, to: { ...ev.to, road, s } }; // (any event will do: the ends ask only whether one is on)
    const open = N.streets.ramps;
    N.streets.ramps = false;
    b.place(s, lat, 30, dir > 0 ? 0 : Math.PI);
    let hit = 0;
    for (let q = 0; q < 1800 && C.road === road && !(q > 500 && b.speed < 0.5); q++) {
      keep(lat, 30, dir);
      b.step(1 / 60, inp, { curve: q => C.path.curve(q), grade: 0, wet: 0 });
      const h = N.ROAD[road].far.walls(b);
      if (h?.v > 2) hit = Math.max(hit, h.v);
    }
    out.push(`  shut, ${road} ${dir > 0 ? 'on' : 'back'}: stopped at s ${f1(b.s)} lat ${f1(b.lat)} (the change of world is at ${f1(dir > 0 ? N.ROAD[road].to : N.ROAD[road].from)}), hit ${f1(hit)} m/s`);
    N.streets.ramps = open;
    C.mode = 'roam';
    C.ev = null;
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
  const s = N.ROAD.tama.far.nearest(p.x, p.z)?.s ?? b.s,
    c = far.path.at(s);
  return { s, lat: (p.x - c.x) * Math.cos(c.a) + (p.z - c.z) * Math.sin(c.a) };
};
ray.layers.enableAll();

if (part === 'drive') {
  const before = mem();
  seat('chuodo', 1500, 2.1, 34, -1);
  C.read = () => inp;
  const was = C.traffic;
  C.traffic = () => {};
  until(() => S.di === FAR && b.s < L - 330, 200, 1 / 60, () => keep(2.1, 34, -1));
  delete C.traffic;
  void was;
  out.push(`in from the Chuo: ${place2()}`, `  before ${before}`, `  there ${mem()}`);
  for (const dir of [-1, 1]) {
    if (dir > 0) seat('tama', 330, -2.1, 14, 1);
    drive(dir, pace, pace > 25 ? 8.5 : 5);
    let next = b.s + dir * 300,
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
            // every 300 m: all ten cameras against the ground, the walls and the roofs, and what the picture costs
            next += dir * 300;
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
              if ((near.s < 300 || near.s > L - 300 || T.TUBES.some(([a, c]) => near.s > a && near.s < c)) && (Math.abs(near.lat) > far.half(near.s) + 1.2 || p.y > y + 6)) why = `outside the tunnel (lat ${f1(near.lat)}, ${f1(p.y - y)} m up)`;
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
      `${dir < 0 ? 'to the city' : 'to the Chuo'} at ${pace} m/s: ${Math.abs(Math.round(way - lastS)) || Math.round(L)} m in ${t}s, top ${Math.round(top * 3.6)} km/h, now ${place2()}; stood still ${f1(still)} s, passed ${passed} cars, most traffic ${st.most}`,
      `  dearest: ${m.calls} calls at ${m.s} (limit 550), ${Math.round(n.tris / 1000)}k triangles at ${n.s} (limit 1100k); ${cams} cameras, ${camBad} in the wrong place`,
    );
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap} steps, in the train ${st.inTrain}; longest building frame ${f1(st.longest)} ms ${st.where || ''}`, ...notes);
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
    seat('chuodo', 900, 2.1, 34, -1);
    C.read = () => inp;
    until(() => S.di === FAR && b.s < L - 700 && D.places.jobs[FAR]?.done, 400, 1 / 60, () => keep(2.1, S.di === FAR && b.s < L - 900 ? 4 : 34, -1));
    const own = new Set();
    // looked at in a few places, so that its things are really on the card
    for (const s of [12600, 11180, 9400, 7900, 6100, 4040, 2080, 600]) {
      seat('tama', s, 2.1, 5, -1);
      tick();
      D.frame(0.016, false);
    }
    const inside = mem(),
      built = D.world[FAR]?.built;
    D.world[FAR]?.group.traverse(o => {
      if (o.geometry) own.add(o.geometry);
      for (const g of o.userData.lod || []) own.add(g);
    });
    seat('tama', 600, 2.1, 30, -1);
    until(() => S.di !== FAR, 60, 1 / 60, () => keep(2.1, 30, -1));
    const on = C.road,
      t2 = until(() => !D.world[FAR], 200, 1 / 60, () => (keep(2.1, 20, -1), b.s < 900 && ((st.set = 1), b.place(1800, 2.1, 20, Math.PI))));
    D.frame(0.016, false);
    seen.push(mem());
    for (const g of own) (used.set(g, (used.get(g) || 0) + 1), born.has(g) || born.set(g, visit));
    out.push(`${i + 1}: ${built} parts, ${inside}; out on ${on}; gone ${t2}s later: ${mem()}`);
  }
  const stay = [...used.keys()].filter(g => alive.has(g)),
    lost = stay.filter(g => used.get(g) < times - born.get(g) + 1);
  out.push(
    `of the ${used.size} geometries the valley had over ${times} visits ${stay.length} are still on the card: ${stay.length - lost.length} shared ones used by every visit, ${lost.length} left behind${lost.length ? ' (NOT GIVEN BACK) ' + lost.slice(0, 6).map(g => alive.get(g)).join('; ') : ''}`,
    `textures and programs of the last two visits: ${seen.slice(-2).map(x => x.split(', ').slice(1).join(', ')).join(' | ')}`,
    `longest frame of building or taking down ${f1(st.longest)} ms (${st.where})`,
    ...notes,
  );
}

if (part === 'crossing') {
  // somebody arrives at every moment of its cycle: from each side, slowly and flat out, and without looking
  const count = { runs: 0, held: 0, through: 0, hits: 0, stuck: 0, longest: 0, train: 0, under: 0 };
  C.traffic = dt => far.tick(C, dt, []); // nobody about but the train
  const one = (dir, v, look, t0) => {
    X.reset();
    seat('tama', X.at - dir * 200, -dir * 2.1, v, dir);
    all();
    X.reset();
    X.was = b.s;
    X.call();
    for (let i = 0; i < t0 * 60; i++) X.step(1 / 60, { s: b.s, fore: 2.2, aft: 2.2 }, []);
    st.hits = 0;
    drive(dir, v, 9);
    const read = C.read;
    if (!look) C.read = () => (keep(-dir * 2.1, v, dir), inp);
    let wait = 0;
    const was = st.inTrain,
      t = until(
        () => (b.s - X.at) * dir > 60,
        120,
        1 / 60,
        () => {
          if (b.speed < 0.5) wait += 1 / 60;
          // across a bar that is down without having been let in
          if (X.down > 0.98 && !X.inside[0] && !X.inside[1]) for (const g of [X.at - LC.GATE, X.at + LC.GATE]) if (b.s - b.reach(-1, 0) < g - 0.1 && b.s + b.reach(1, 0) > g + 0.1) count.under++;
        },
      );
    void read;
    count.runs++;
    count.longest = Math.max(count.longest, t);
    if (wait > 1) count.held++;
    else count.through++;
    if (st.hits) count.hits++;
    if (t >= 119) (count.stuck++, note(`stuck at ${f1(b.s)}, u ${f1(X.u)}, shut ${X.shut}, from t ${t0}, ${v} m/s`));
    if (st.inTrain > was) count.train++;
  };
  for (const look of only ? [] : [true, false])
    for (const dir of [-1, 1])
      for (const v of [9, 22, 48]) for (let t0 = 0; t0 < 46; t0 += look ? 2.5 : 1.5) one(dir, v, look, t0);
  out.push(`${count.runs} arrivals: ${count.held} waited, ${count.through} went over, ${count.hits} ran into a bar, ${count.stuck} stuck, ${count.train} met the train, ${count.under} steps across a closed bar; the longest took ${count.longest} s for 260 m`);
  // stopped on the track: the train waits, the bars let the car out on either side
  for (const [lat, way] of [
    [2.1, -1],
    [2.1, 1],
    [-2.1, 1],
  ]) {
    X.reset();
    seat('tama', X.at, lat, 0, -1);
    X.reset();
    X.was = b.s;
    C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 1, nos: 0 });
    X.call();
    until(() => false, 45);
    const u = X.u,
      shut = X.down;
    b.place(b.s, lat, 0, way > 0 ? 0 : Math.PI);
    st.set = 1;
    C.read = () => (keep(lat, 8, way), inp);
    const t = until(() => (b.s - X.at) * way > 25, 30),
      t2 = until(() => !X.train, 120);
    out.push(`  parked on the track for 45 s: the train's nose waits at ${f1(u)} m, bars ${f1(shut)} down; drives off ${way > 0 ? 'on' : 'back'} in ${t} s, the train is gone ${t2} s later`);
  }
  // free roam in traffic, ten minutes about the crossing: how often it closes, who waits, nobody in the train
  delete C.traffic;
  X.reset();
  notes.length = 0;
  st.inTrain = st.overlap = st.hits = 0;
  let trains = 0,
    had = false,
    waited = 0,
    longest = 0,
    alone = 0;
  const waits = new Map();
  for (let k = 0; k < times; k++) {
    const dir = k % 2 ? 1 : -1;
    seat('tama', X.at - dir * 1000, -dir * 2.1, 16, dir);
    drive(dir, 18, 6);
    let mine = 0;
    until(() => (b.s - X.at) * dir > 950, 260, 1 / 60, () => {
      if (X.train && !had) trains++;
      had = X.train;
      if (b.speed < 3) ((alone += 1 / 60), (mine += 1 / 60)); // standing, or creeping up to the bars
      for (const t of D.traffic())
        if (t.on && Math.abs(t.s - X.at) < 120 && Math.abs(t.v) < 0.5) {
          const w = (waits.get(t) || 0) + 1 / 60;
          waits.set(t, w);
          longest = Math.max(longest, w);
        } else if (waits.has(t)) (waited++, waits.delete(t));
    });
    out.push(`  pass ${k + 1}: held ${f1(mine)} s`);
  }
  out.push(`in traffic, ${times} times over it: ${trains} trains, held ${f1(alone)} s in all; ${waited} other cars waited, ${f1(longest)} s at most; in the train ${st.inTrain}, cars in one another ${st.overlap}, hits ${st.hits}`, sum(), ...notes);
}

/** Somebody who drives for time (after tools/passdriver.js): skill, the share of the tyres; line, how far across the bends; keys: on or off */
function racer(dir, skill, line, keys) {
  const M = Math.ceil(L / 4) + 1,
    want = new Float32Array(M),
    { spec } = b,
    a = spec.grip * 9.81 * skill,
    stop = spec.brake * 9.81 * 0.62 * skill;
  for (let i = 0; i < M; i++) want[i] = Math.min(90, Math.sqrt(a / Math.max(1e-4, Math.abs(far.path.curve(Math.min(L, i * 4))) * (1 - 0.1 * line))));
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
    if (X.lit || X.shut) {
      const d = (X.at - dir * (LC.GATE + 1.5) - b.s) * dir - b.length / 2;
      if (d > -1 && (X.shut || d > (b.speed * b.speed) / 18)) v = Math.min(v, Math.sqrt(Math.max(0, 13 * (d - 1))));
    }
    const p = far.path.pos(s, lat),
      m = far.path.pos(b.s, b.lat),
      h = far.path.at(b.s).a + b.psi,
      e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - h);
    let q = clamp(e * 2.4 - b.r * 0.06, -1, 1);
    if (keys) q = Math.abs(q) < 0.16 ? 0 : Math.sign(q);
    return Object.assign(inp, { steer: q, gas: b.speed < v ? (keys ? 1 : clamp((v - b.speed) * 0.5, 0.2, 1)) : 0, brake: b.speed > v + 1 ? (keys ? 1 : clamp((b.speed - v) * 0.4, 0.2, 1)) : 0, hand: 0, nos: 0 });
  };
}

if (part === 'events') {
  C.traffic = C.ramps.traffic = () => {};
  if (!only || only.includes('traps')) {
    const cash0 = C.career.state.cash;
    for (const t of CA.TRAPS.filter(x => x.road === 'tama')) {
      seat('tama', t.s + 260, 2.1, 45, -1);
      all();
      b.place(t.s + 260, 2.1, 45, Math.PI);
      C.read = () => inp;
      until(() => b.s < t.s - 60, 12, 1 / 60, () => keep(2.1, 50, -1, 14));
      const got = C.career.state.traps[t.id] || 0;
      out.push(`${t.id} (${t.name}) at s ${t.s}: ${got} km/h kept, stars ${t.stars.filter(v => got >= v).length} of ${t.stars}${got ? '' : '  NOT COUNTED'}`);
    }
    out.push(`traps paid ${(C.career.state.cash - cash0).toLocaleString('en')}`, `rewind out here: "${C.rewind.why()}"`);
  }
  delete C.traffic;
  delete C.ramps.traffic;
  for (const [id, car, skill] of [
    ['tama1', 'kagero', 0.84],
    ['tama2', 'tsubame', 0.5],
    ['tama3', 'kagero', 0.8],
    ['tama4', 'suisei', 0.84],
    ['tama5', 'gekko', 0.84],
  ].map(([a, c, k]) => [a, c, k * (pace / 16)])) {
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
    if (e.type === 'drift') {
      const { slider } = await import('/tools/slider.js'),
        drv = slider(far, { dir, want: 0.3 + skill * 0.25, dare: 0.95, tight: 1 / 175, at: 0, straight: 0, lag: 0.05 });
      C.read = () => Object.assign(inp, drv(b, 1 / 60));
    } else racer(dir, skill, e.type === 'tofu' ? 0.3 : +'LINE' || 0, e.type === 'tofu' ? false : 'CARS' === 'keys');
    let top = 0,
      bell = 0,
      wait = 0,
      over = 0;
    const t = until(
        () => ((top = Math.max(top, b.speed)), C.mode !== 'run'),
        500,
        1 / 60,
        () => {
          if (X.down > 0.98 && !bell) bell = C.time;
          if (b.speed < 0.5 && C.time > 5) wait += 1 / 60;
          if (!over && (b.s - X.at) * dir > 0 && Math.abs(b.s - X.at) < 30) over = C.time;
        },
      ),
      res = C.result || {};
    void t;
    out.push(
      `  ran ${f1(res.time ?? C.time)}s, top ${Math.round(top * 3.6)} km/h, most traffic ${st.most}, hits ${st.hits}, ended ${C.mode} ${res.why || ''} at ${C.road} ${f1(b.s)} (goal ${e.to.s}); ends ${shut}${e.train ? `; bars down at ${f1(bell)} s, over the line at ${f1(over)} s, waited ${f1(wait)} s` : ''}${e.type === 'tofu' ? `; spilt ${f1(C.spill * 100)} %` : ''}${e.type === 'drift' ? `; score ${Math.round(C.score)} of ${e.target}` : ''}`,
    );
    for (let i = 0; i < 300 && C.mode === 'done'; i++) tick();
    out.push(`  medal ${JSON.stringify(C.career.state.done[id] ?? null)}, paid ${(C.career.state.cash - cash).toLocaleString('en')} (the card says ${e.reward.cash.toLocaleString('en')}); now ${C.mode} on ${C.road} at ${f1(b.s)}`);
    C.roam();
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap}, in the train ${st.inTrain}`, ...notes);
}

if (part === 'card') {
  // the place's name on the way in: the first time only, and never over the middle
  C.traffic = C.ramps.traffic = () => {};
  for (const [road, s, lat, dir] of [
    ['tama', 13150, 2.1, -1],
    ['chuodo', 5600, 2.1, -1],
    ['wangan', 1200, -2.1, 1],
    ['daikoku', 300, -2.1, 1],
    ['tama', 9000, 2.1, -1],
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
    ['01-arrival', 13190, 2.1, -1, 'chase'],
    ['02-fields', 12560, 2.1, -1, 'chase'],
    ['03-vending', 12040, 2.1, -1, 'chase'],
    ['04-grove', 12385, 2.1, -1, 'hood'],
    ['05-crossing', 11192, 2.1, -1, 'chase', 'train'],
    ['25-stopped', 11161.2, 2.1, -1, 'chase', 'train'],
    ['26-dam', 8496, 2.1, -1, 'chase'],
    ['27-gorge-bridge', 9372, 2.1, -1, 'chase'],
    ['28-steps', 2100, 2.1, -1, 'chase'],
    ['29-old', 700, 2.1, -1, 'chase'],
    ['30-dam-side', 8260, 2.1, -1, 'hood'],
    ['06-village', 10925, 2.1, -1, 'chase'],
    ['07-tofu', 10866, 2.1, -1, 'hood'],
    ['08-river', 9760, 2.1, -1, 'chase'],
    ['09-dam-below', 8420, 2.1, -1, 'chase'],
    ['10-dam-top', 8130, 2.1, -1, 'chase'],
    ['11-lake', 7180, 2.1, -1, 'chase'],
    ['12-bridge', 6195, 2.1, -1, 'chase'],
    ['13-tunnel', 5530, 2.1, -1, 'chase'],
    ['14-mountain', 5075, 2.1, -1, 'chase'],
    ['15-inn', 4100, 2.1, -1, 'chase'],
    ['16-shore', 3700, -2.1, 1, 'hood'],
    ['17-forest', 2160, 2.1, -1, 'chase'],
    ['18-yard', 1390, 2.1, -1, 'chase'],
    ['19-home', 380, 2.1, -1, 'chase'],
    ['20-fields-out', 11800, -2.1, 1, 'chase'],
    ['21-dam-out', 7560, -2.1, 1, 'chase'],
    ['22-gorge-up', 9400, 2.1, -1, 'hood'],
    ['23-in-tube', 6600, 2.1, -1, 'chase'],
    ['24-greenhouse', 12200, 2.1, -1, 'hood'],
  ];
  for (const [name, s, lat, dir, cam, what] of list) {
    if (only && !only.some(o => name.startsWith(o))) continue;
    seat('tama', s, lat, 14, dir);
    all();
    b.place(s, lat, 14, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    if (what === 'train') {
      X.reset();
      b.place(s, lat, 0, dir > 0 ? 0 : Math.PI);
      C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1 });
      X.call(-190);
      for (let i = 0; i < 3000 && X.u < 26; i++) (b.place(s, lat, 0, Math.PI), (st.set = 1), tick());
    } else for (let i = 0; i < 70; i++) (keep(lat, 14, dir), tick());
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
