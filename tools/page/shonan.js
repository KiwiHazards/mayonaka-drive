// PORT=8123 node tools/page.mjs OUT page/shonan.js PART=way|drive|memory|train|events|card|shots [SPEED=20] [TIMES=5] [ONLY=] [SEED=1] CARS=stick|keys
// (give every argument). The Shonan coast (di 11), made after page/tama.js. way: in from the Wangan's end and out to the city, in
// and out by the Wangan as well, TIMES speeds and three step sizes, every step measured: bad values, outside the road, a break in
// place, heading, height or camera; both ends and the Wangan's shut in an event. drive: the whole road both ways in traffic at
// SPEED, all ten cameras checked against ground, walls and tunnels; draw calls and triangles every 250 m (limits 550 and 1.1 M), the
// longest frame of building. memory: in and out TIMES times, what stays on the graphics card, by name. train: beside it from the
// first halt to the last, its stops, and a film of it. events: each event of the coast driven to its end, and the traps. shots: stills (W, H).
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  T = await import('/js/shonan.js'),
  CA = await import('/js/career.js'),
  CAM = await import('/js/cams.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 20,
  times = +'TIMES' || 5,
  only = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null,
  FAR = T.SHONAN,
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
  R = N.ROAD.shonan,
  L = far.len,
  X = T.train,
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
/** From the Wangan on to the coast, or out at the city's end, or back to the Wangan */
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
    ['wangan', 1, -2.1, 'shonan'],
    ['wangan', 1, -5.4, 'shonan'],
    ['wangan', 1, -8.7, 'shonan'],
    ['shonan', -1, 2.1, 'wangan'],
    ['shonan', 1, -2.1, 'roppongi'],
    ['shonan', 1, -5.4, 'showa'],
  ]) {
    let good = 0;
    const on = new Set();
    for (let i = 0; i < times; i++) {
      const v = [12, 20, 28, 40, 52][i % 5],
        hz = [60, 30, 20][i % 3];
      rig.set((i * 3 + (lat < -3 ? 1 : 0)) % 10);
      const o = through(from, dir, lat, v, hz);
      on.add(o.on);
      if (o.on === want || (want === 'showa' && N.ROAD[o.on].di === 3)) good++;
      else out.push(`  ${from} at ${v} m/s, ${hz} steps: ended on ${place2()}`);
    }
    out.push(`${from} ${dir > 0 ? 'on' : 'back'} in lane ${lat} to ${[...on].join(' ')}: ${good}/${times}`);
  }
  out.push(sum(), `places built ${D.places.stats.built - load0}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
  // the roads round about lead where they always did, and nobody comes in at the city's end
  for (const [road, dir, lat] of [
    ['roppongi', -1, 2.1],
    ['roppongi', -1, 5.4],
    ['roppongi', 1, -2.1],
    ['bay', 1, -2.1],
  ])
    out.push(`  ${road}, lane ${lat}, by its ${dir > 0 ? 'end' : 'start'}: to ${through(road, dir, lat, 26, 60, 300).on}`);
  // and all the way in one go, from the Wangan to the city, nothing built before
  seat('shinjuku', 900, -2.1, 20, 1);
  until(() => !D.world[FAR], 30);
  out.push(`before the whole way: coast ${D.world[FAR] ? 'still built' : 'not built'}`);
  st.longest = 0;
  seat('wangan', N.ROAD.wangan.len - 1900, -2.1, 40, 1);
  C.read = () => inp;
  let shown = '';
  const t = until(() => C.road !== 'wangan' && C.road !== 'shonan', 900, 1 / 60, () => {
    keep(-2.1, 34, 1);
    if (S.di === FAR && !shown) shown = `${D.world[FAR].built} parts built at the change of world`;
  });
  out.push(`the whole way in one go: on ${place2()} after ${t} s, ${shown}; longest building frame ${f1(st.longest)} ms ${st.where}`);
  // in an event every end is shut: the coast's, and the Wangan's
  const WL = N.ROAD.wangan.len;
  for (const [id, road, s, dir, lat] of [
    ['wangan1', 'wangan', WL - 900, 1, -5.4],
    ['shonan1', 'shonan', 700, -1, 2.1],
    ['shonan1', 'shonan', L - 700, 1, -2.1],
  ]) {
    seat(road, s, lat, 20, dir);
    const ev = CA.EVENTS.find(e => e.id === id) || CA.EVENTS.find(e => e.road === road);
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
  const s = N.ROAD.shonan.far.nearest(p.x, p.z)?.s ?? b.s,
    c = far.path.at(s);
  return { s, lat: (p.x - c.x) * Math.cos(c.a) + (p.z - c.z) * Math.sin(c.a) };
};
ray.layers.enableAll();

if (part === 'drive') {
  const before = mem();
  seat('wangan', N.ROAD.wangan.len - 1500, -2.1, 34, 1);
  C.read = () => inp;
  C.traffic = () => {};
  until(() => S.di === FAR && b.s > 330, 200, 1 / 60, () => keep(-2.1, 34, 1));
  delete C.traffic;
  out.push(`in from the Wangan: ${place2()}`, `  before ${before}`, `  there ${mem()}`);
  for (const dir of [1, -1]) {
    if (dir < 0) seat('shonan', L - 330, 2.1, 14, -1);
    drive(dir, pace, pace > 25 ? 8.5 : 5);
    let next = b.s + dir * 250,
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
            // every 250 m: all ten cameras against the ground, the walls and the roofs, and what the picture costs
            next += dir * 250;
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
      `${dir > 0 ? 'to the city' : 'to the Wangan'} at ${pace} m/s: ${Math.abs(Math.round(way - lastS)) || Math.round(L)} m in ${t}s, top ${Math.round(top * 3.6)} km/h, now ${place2()}; stood still ${f1(still)} s, passed ${passed} cars, most traffic ${st.most}`,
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
    seat('wangan', N.ROAD.wangan.len - 1100, -2.1, 34, 1);
    C.read = () => inp;
    until(() => S.di === FAR && b.s > 700 && D.places.jobs[FAR]?.done, 400, 1 / 60, () => keep(-2.1, S.di === FAR && b.s > 900 ? 4 : 34, 1));
    const own = new Set();
    // looked at in a few places, so that its things are really on the card
    for (const s of [420, 900, 1690, 2600, 3400, 4300, 5200, 6100, 6900]) {
      seat('shonan', s, -2.1, 5, 1);
      tick();
      D.frame(0.016, false);
    }
    const inside = mem(),
      built = D.world[FAR]?.built;
    D.world[FAR]?.group.traverse(o => {
      if (o.geometry) own.add(o.geometry);
      for (const g of o.userData.lod || []) own.add(g);
    });
    seat('shonan', L - 600, -2.1, 30, 1);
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
    `of the ${used.size} geometries the coast had over ${times} visits ${stay.length} are still on the card: ${stay.length - lost.length} shared ones used by every visit, ${lost.length} left behind${lost.length ? ' (NOT GIVEN BACK) ' + lost.slice(0, 6).map(g => alive.get(g)).join('; ') : ''}`,
    `textures and programs of the last two visits: ${seen.slice(-2).map(x => x.split(', ').slice(1).join(', ')).join(' | ')}`,
    `longest frame of building or taking down ${f1(st.longest)} ms (${st.where})`,
    ...notes,
  );
}

if (part === 'train') {
  // beside it from the first halt to the last: where it stops, how far away it is, and that a film shows it where it was
  C.ramps.traffic = () => {};
  C.traffic = dt => far.tick(C, dt, []); // nobody about but the train
  const halts = T.HALTS.map(u => Math.round(T.TRACK.at(u, {}).s));
  out.push(`halts at road s ${halts.join(', ')}`);
  seat('shonan', 420, -2.1, 14, 1);
  all();
  X.reset();
  X.call(1);
  C.read = () => (keep(-2.1, 16, 1), inp);
  let rest = 0,
    near = 0,
    all_ = 0,
    was = X.u,
    leap = 0;
  const stops = [];
  until(() => b.s > 5600 || !X.on, 700, 1 / 60, () => {
    all_++;
    if (Math.abs(T.TRACK.at(X.u, {}).s - b.s) < 90) near++;
    leap = Math.max(leap, Math.abs(X.u - was));
    was = X.u;
    if (X.rest > 0 && !rest) stops.push(`${Math.round(T.TRACK.at(X.u, {}).s)} (you at ${Math.round(b.s)})`);
    rest = X.rest;
  });
  out.push(`it stopped at ${stops.join(', ')}; within 90 m of the car ${Math.round((near / all_) * 100)} % of the way; longest step ${leap.toFixed(3)} m; now at u ${f1(X.u)}, car at ${f1(b.s)}`, sum(), ...notes);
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
    for (const t of CA.TRAPS.filter(x => x.road === 'shonan')) {
      seat('shonan', t.s - 320, -2.1, 40, 1);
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
    ['shonan1', 'kagero', 0.84],
    ['shonan2', 'kagero', 0.7],
    ['shonan3', 'tsubame', 0.5],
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
    racer(dir, skill, e.type === 'tofu' ? 0.3 : +'LINE' || 0, e.type === 'tofu' ? false : 'CARS' === 'keys');
    let top = 0;
    const t = until(
        () => ((top = Math.max(top, b.speed)), C.mode !== 'run'),
        500,
        1 / 60,
      ),
      res = C.result || {};
    void t;
    out.push(
      `  ran ${f1(res.time ?? C.time)}s, top ${Math.round(top * 3.6)} km/h, most traffic ${st.most}, hits ${st.hits}, ended ${C.mode} ${res.why || ''} at ${C.road} ${f1(b.s)} (goal ${e.to.s}); ends ${shut}${e.train ? `; the train is due there at ${e.train} s, now ${f1(X.u - T.HALTS.at(-1))} m from the halt` : ''}${e.type === 'tofu' ? `; spilt ${f1(C.spill * 100)} %` : ''}`,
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
    ['shonan', 330, -2.1, 1],
    ['shonan', 3000, -2.1, 1],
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
    ['01-arrival', 392, -2.1, 1, 'chase'],
    ['02-beach', 690, -2.1, 1, 'chase'],
    ['03-halt', 850, -2.1, 1, 'chase', 'train'],
    ['04-train', 1180, -2.1, 1, 'hood', 'train'],
    ['05-cape', 1676, -2.1, 1, 'chase'],
    ['06-sands', 2060, -2.1, 1, 'chase'],
    ['07-diner', 2560, -2.1, 1, 'chase'],
    ['08-diner-back', 2700, 2.1, -1, 'chase'],
    ['09-middle', 3330, -2.1, 1, 'chase'],
    ['10-dawn', 3800, 2.1, -1, 'chase'],
    ['11-harbour', 4260, -2.1, 1, 'chase'],
    ['12-mountain', 4890, -2.1, 1, 'chase'],
    ['13-town', 5130, -2.1, 1, 'chase'],
    ['14-stop', 5290, -2.1, 1, 'chase', 'train'],
    ['15-bridge', 5880, -2.1, 1, 'chase'],
    ['16-bridge-mid', 6150, -2.1, 1, 'chase'],
    ['17-gate', 6420, -2.1, 1, 'chase'],
    ['18-inns', 6505, -2.1, 1, 'chase'],
    ['19-climb', 6720, -2.1, 1, 'chase'],
    ['20-light', 6960, -2.1, 1, 'chase'],
    ['21-down', 7180, -2.1, 1, 'chase'],
    ['22-tunnel', 7400, -2.1, 1, 'chase'],
    ['23-bridge-home', 6400, 2.1, -1, 'chase'],
    ['24-out', 620, 2.1, -1, 'chase'],
    ['25-far', 2300, -2.1, 1, 'far'],
    ['26-island-far', 5700, -2.1, 1, 'far'],
    // from beside the road, as the photo mode's camera could stand: metres on from the car, across, over the road, and where it looks
    ['31-surf', 2360, -2.1, 1, 'chase', '', [34, -25, -1, -120, -70, -5]],
    ['32-sands', 2330, -2.1, 1, 'chase', '', [-26, -16, -0.6, 260, -60, 1]],
    ['33-harbour', 4400, -2.1, 1, 'chase', '', [-70, -62, 2.6, 60, -26, 2]],
    ['34-train', 1240, -2.1, 1, 'chase', 'train', [30, -3.4, 1, 8, 9, 1.8]],
    ['35-halt', 3420, -2.1, 1, 'chase', 'train', [-6, -4, 1.5, 6, 20, 2.6]],
    ['36-diner', 2620, -2.1, 1, 'chase', '', [-7, -5.4, 1.1, 5, 20, 4]],
    ['37-shops', 3466, -2.1, 1, 'chase', '', [-8, -5, 1.2, 2, 20, 3.4]],
    ['38-tower', 6975, -2.1, 1, 'chase', '', [-3, -9.5, 1, -26, 90, 22]],
    ['39-cape', 1700, 2.1, -1, 'chase', '', [16, -7.4, 0.9, -100, -20, -1]],
    ['40-bridge', 6020, -2.1, 1, 'chase', '', [-24, -40, 0, 120, 20, 20]],

  ];
  for (const [name, s, lat, dir, cam, what, eye] of list) {
    if (only && !only.some(o => name.startsWith(o))) continue;
    seat('shonan', s, lat, 14, dir);
    all();
    b.place(s, lat, 14, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    if (what === 'train') {
      X.reset();
      b.place(s, lat, 0, dir > 0 ? 0 : Math.PI);
      C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1 });
      X.call(1);
      const to = T.TRACK.u(s + 34);
      for (let i = 0; i < 30000 && X.u < to && X.on; i++) X.step(1 / 30, null);
      for (let i = 0; i < 20; i++) (b.place(s, lat, 0, dir > 0 ? 0 : Math.PI), (st.set = 1), tick());
    } else for (let i = 0; i < 70; i++) (keep(lat, 14, dir), tick());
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
