// PORT=8123 node tools/page.mjs OUT page/kurokami.js PART=way|drive|memory|events|shots [SPEED=20] [TIMES=5] [ONLY=] [SEED=1] CARS=stick|keys LINE=0.3
// (give every argument). Mt Kurokami (di 10) and the turn-off to it. way: from the lake road of the Tama valley round the corner,
// through the tunnel and back, TIMES speeds and three step sizes, every step measured: bad values, outside the road, a break in
// place, heading, height or camera, where the roads change too; out of the summit's tunnel to the city; the mouth and both ends
// shut in an event. drive: the whole road both ways in traffic at SPEED, all ten cameras checked against ground and tunnels; draw
// calls and triangles every 300 m (limits 550 and 1.1 M), the longest frame of building. memory: in and out TIMES times, what
// stays on the graphics card, by name. events: each of its events driven to its end, and the traps. shots: stills (W, H;
// ONLY=02-gate,05-bath for some).
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  T = await import('/js/tama.js'),
  K = await import('/js/kurokami.js'),
  CA = await import('/js/career.js'),
  CAM = await import('/js/cams.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 16,
  times = +'TIMES' || 5,
  only = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null,
  FAR = K.KUROKAMI,
  W = K.WAYIN,
  P = K.PLACE,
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
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, swaps: 0, hits: 0, most: 0, overlap: 0, longest: 0, stuck: 0 },
  notes = [],
  told = {},
  note = (t, kind = t.split(' ')[0]) => (told[kind] = (told[kind] || 0) + 1) < 7 && notes.push('  ' + t);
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
  if (!Q || (C.road === 'tama' && Math.abs(b.s - W.at) < 24) || (C.road === 'kurokami-way' && b.s < W.mouth + 36)) return 0; // the corners of the mouth: tools/places.mjs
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
  if (ms > 30) note(`frame of ${f1(ms)} ms (built ${D.places.stats.built}, dropped ${D.places.stats.dropped}, before it ${before}) at ${C.road} ${f1(b.s)}, ${D.world[FAR]?.built || 0} parts built`);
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
    if (!snapped && rig.i < 8 && q > v * 1.6 + 1.2) (st.cam++, note(`camera ${q.toFixed(2)} on ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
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
/** One change of road: from s0 on `from`, facing dir, until the car is `m` metres into the last road of `want` */
function through(from, s0, dir, lat, v, hz, want, m = 330) {
  seat(from, s0, lat, v, dir);
  const seen = [from];
  let s1 = 0;
  C.read = () => inp;
  until(
    () => {
      if (C.road !== seen.at(-1)) (seen.push(C.road), (s1 = b.s));
      return seen.length > want.length && Math.abs(b.s - s1) > m;
    },
    140,
    1 / hz,
    () => {
      // the corner: from the lake road into the mouth and out of it, as a driver would steer
      const face = Math.cos(b.psi) < 0 ? -1 : 1;
      if (C.road === 'tama' && want.side) {
        const off = Math.abs(wrap(b.psi - (want.side > 0 ? 0 : Math.PI)));
        return off > 0.35 ? aim(T.path.pos(b.s + want.side * 13, -want.side * 2.1), Math.min(v, 9)) : keep(-want.side * 2.1, v, want.side);
      }
      if (C.road === 'tama' && want[0] === 'kurokami-way') return corner(dir, v);
      if (C.road === 'kurokami-way' && want.includes('tama') && b.s < W.mouth + 34) return leave(v, want.side);
      keep(-face * (N.ROAD[C.road].far?.narrow || Math.abs(lat) < 3 ? 2.1 : Math.abs(lat)), v, face);
    },
  );
  return { on: seen.slice(1).join(' > ') };
}
/** Steer for a place in the world, no faster than v */
function aim(p, v) {
  const m = C.path.pos(b.s, b.lat),
    e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - C.path.at(b.s).a - b.psi);
  Object.assign(inp, { steer: clamp(e * 2.2 - b.r * 0.05, -1, 1), gas: b.speed < v ? 1 : 0, brake: b.speed > v + 1 ? 1 : 0, hand: 0, nos: 0 });
}
const corner = (dir, v) => {
    const left = (W.at - b.s) * dir;
    if (left > 19) return keep(-dir * 2.1, Math.min(v, Math.sqrt(100 + 9 * (left - 19))), dir);
    aim(W.path.pos(W.mouth + (left > 9 ? 9 : 24), -2.1), Math.min(v, 10));
  },
  leave = (v, side) => {
    const d = b.s - W.mouth;
    if (d > 20) return keep(2.1, Math.min(v, Math.sqrt(64 + 9 * (d - 20))), -1);
    aim(T.path.pos(W.at + side * (d > 11 ? 9 : 20), -side * 2.1), Math.min(v, 9));
  };

if (part === 'way') {
  C.traffic = C.ramps.traffic = () => {};
  const load0 = D.places.stats.built,
    go = (what, want, ...a) => {
      let good = 0;
      for (let i = 0; i < times; i++) {
        const v = [12, 20, 28, 36, 46][i % 5],
          hz = [60, 30, 20][i % 3];
        rig.set((i * 3 + want.length) % 10);
        const o = through(...a.slice(0, 4), v, hz, want);
        if (o.on === want.join(' > ')) good++;
        else out.push(`  ${what} at ${v} m/s, ${hz} steps: ${o.on}, ended on ${place2()}`);
      }
      out.push(`${what}: ${good}/${times}`);
    };
  go('up from the Chuo side', ['kurokami-way', 'kurokami'], 'tama', W.at + 260, -1, 2.1);
  go('up from the city side', ['kurokami-way', 'kurokami'], 'tama', W.at - 260, 1, -2.1);
  go('down and left to the Chuo', Object.assign(['kurokami-way', 'tama'], { side: 1 }), 'kurokami', 640, -1, 2.1);
  go('down and right to the city', Object.assign(['kurokami-way', 'tama'], { side: -1 }), 'kurokami', 640, -1, 2.1);
  go('out at the summit', ['bay'], 'kurokami', L - 640, 1, -2.1);
  out.push(sum(), `places built ${D.places.stats.built - load0}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
  // straight on along the lake: nobody is drawn into the mouth
  for (const dir of [1, -1]) {
    seat('tama', W.at - dir * 200, -dir * 2.1, 20, dir);
    C.read = () => inp;
    until(() => (b.s - W.at) * dir > 150, 60, 1 / 60, () => keep(-dir * 2.1, 20, dir));
    out.push(`  past it ${dir > 0 ? 'on' : 'back'}: ${place2()}`);
  }
  // anybody who leans on the corners of the mouth, at every angle: never through them
  let runs = 0,
    most = 0;
  for (let i = 0; i < 60; i++) {
    seat('tama', W.at - 24 + (i % 12) * 4, 1, 0, 1);
    b.place(b.s, 1, 14 + (i % 5) * 5, 0.5 + (i % 9) * 0.27);
    C.read = () => Object.assign(inp, { steer: ((i % 7) - 3) / 4, gas: 1, brake: 0, hand: i % 4 === 3 ? 1 : 0, nos: 0 });
    for (let n = 0; n < 150; n++) (tick(1 / [60, 30, 20][i % 3]), (most = Math.max(most, C.road === 'tama' && Math.abs(b.s - W.at) < 21 ? 0 : over())));
    runs++;
  }
  out.push(`  ${runs} cars thrown at the mouth: outside by at most ${most.toFixed(2)} m`);
  // in an event all three are shut
  for (const [id, road, s, dir, lat] of [
    ['tama1', 'tama', W.at - 90, 1, 5.6],
    ['tama1', 'kurokami', 700, -1, 2.1],
    ['tama1', 'kurokami', L - 700, 1, -2.1],
  ]) {
    seat(road, s, lat, 20, dir);
    const ev = CA.EVENTS.find(e => e.id === id);
    C.mode = 'run';
    C.ev = { ...ev, road, s, dir, to: { ...ev.to, road, s } }; // (any event will do: the ends ask only whether one is on)
    const open = N.streets.ramps;
    N.streets.ramps = false;
    b.place(s, lat, 30, dir > 0 ? 0 : Math.PI);
    let hit = 0,
      wide = 0;
    for (let q = 0; q < 1800 && C.road === road && !(q > 500 && b.speed < 0.5) && !(road === 'tama' && b.s > W.at + 60); q++) {
      keep(lat, road === 'tama' ? 14 : 30, dir);
      b.step(1 / 60, inp, { curve: q => C.path.curve(q), grade: 0, wet: 0 });
      const h = N.ROAD[road].far.walls(b);
      if (W.pass(b, false) !== null && road === 'tama') out.push('  DROVE INTO THE SHUT MOUTH');
      if (road === 'tama' && Math.abs(b.s - W.at) < 14) wide = Math.max(wide, b.lat);
      if (h?.v > 2) hit = Math.max(hit, h.v);
    }
    out.push(road === 'tama' ? `  shut, along the mouth: never further right than ${f1(wide)} m, now at ${f1(b.s)}` : `  shut, ${road} ${dir > 0 ? 'on' : 'back'}: stopped at s ${f1(b.s)} (the change of world is at ${f1(dir > 0 ? N.ROAD[road].to : N.ROAD[road].from)}), hit ${f1(hit)} m/s`);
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
  const s = far.nearest(p.x, p.z)?.s ?? b.s,
    c = far.path.at(s);
  return { s, lat: (p.x - c.x) * Math.cos(c.a) + (p.z - c.z) * Math.sin(c.a) };
};
ray.layers.enableAll();

if (part === 'drive') {
  const before = mem();
  C.traffic = () => {};
  through('tama', W.at + 260, -1, 2.1, 20, 60, ['kurokami-way', 'kurokami'], 60);
  delete C.traffic;
  out.push(`in from the valley: ${place2()}`, `  before ${before}`, `  there ${mem()}`);
  for (const dir of [1, -1]) {
    if (dir < 0) seat('kurokami', L - 330, 2.1, 14, -1);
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
      `${dir > 0 ? 'up' : 'down'} at ${pace} m/s: ${Math.abs(Math.round(way - lastS)) || Math.round(L)} m in ${t}s, top ${Math.round(top * 3.6)} km/h, now ${place2()}; stood still ${f1(still)} s, passed ${passed} cars, most traffic ${st.most}`,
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
    through('tama', W.at + 260, -1, 2.1, 20, 60, ['kurokami-way', 'kurokami'], 60);
    until(() => D.places.jobs[FAR]?.done, 400, 1 / 60, () => keep(-2.1, 5, 1));
    const own = new Set();
    // looked at in a few places, so that its things are really on the card
    for (const s of [420, 1500, 2800, 3400, 4600, 5600, 7000, 8400]) {
      seat('kurokami', s, -2.1, 5, 1);
      tick();
      D.frame(0.016, false);
    }
    const inside = mem(),
      built = D.world[FAR]?.built;
    D.world[FAR]?.group.traverse(o => {
      if (o.geometry) own.add(o.geometry);
      for (const g of o.userData.lod || []) own.add(g);
    });
    seat('kurokami', L - 600, -2.1, 30, 1);
    until(() => S.di !== FAR, 60, 1 / 60, () => keep(-2.1, 30, 1));
    const on = C.road,
      t2 = until(() => !D.world[FAR] && !D.world[T.TAMA], 200, 1 / 60, () => (keep(-2.1, 12, 1), b.s > 700 && ((st.set = 1), b.place(500, -2.1, 12, 0))));
    D.frame(0.016, false);
    seen.push(mem());
    for (const g of own) (used.set(g, (used.get(g) || 0) + 1), born.has(g) || born.set(g, visit));
    out.push(`${i + 1}: ${built} parts, ${inside}; out on ${on}; gone ${t2}s later: ${mem()}`);
  }
  const stay = [...used.keys()].filter(g => alive.has(g)),
    lost = stay.filter(g => used.get(g) < times - born.get(g) + 1);
  out.push(
    `of the ${used.size} geometries the mountain had over ${times} visits ${stay.length} are still on the card: ${stay.length - lost.length} shared ones used by every visit, ${lost.length} left behind${lost.length ? ' (NOT GIVEN BACK) ' + lost.slice(0, 6).map(g => alive.get(g)).join('; ') : ''}`,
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
    for (const t of CA.TRAPS.filter(x => x.road === 'kurokami')) {
      seat('kurokami', t.s + 260, 2.1, 45, -1);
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
    ['kuro1', 'raiden', 0.84],
    ['kuro2', 'suisei', 0.84],
    ['kuro3', 'kagero', 0.5],
    ['kuro4', 'suisei', 0.8],
    ['kuro5', 'gekko', 0.84],
    ['kuro6', 'raiden', 0.84],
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
    out.push(`${id} "${e.name}" (${st0}), ${car}, with ${skill.toFixed(2)} of its tyres: starts on ${C.road} at ${f1(b.s)}, parts built ${D.world[FAR]?.built}; par ${(C.par || []).map(f1).join(' / ')} over ${e.dist} m`);
    for (let n = 0; n < 900 && C.mode !== 'run'; n++) tick();
    const shut = N.streets.ramps ? 'open' : 'shut';
    if (e.type === 'drift') {
      const { slider } = await import('/tools/slider.js'),
        drv = slider(far, { dir, want: 0.3 + skill * 0.25, dare: 0.95, tight: 1 / 175, at: 0, straight: 0, lag: 0.05 });
      C.read = () => Object.assign(inp, drv(b, 1 / 60));
    } else racer(dir, skill, e.type === 'tofu' ? 0.3 : +'LINE' || 0, e.type === 'tofu' ? false : 'CARS' === 'keys');
    let top = 0,
      wait = 0;
    const t = until(
        () => ((top = Math.max(top, b.speed)), C.mode !== 'run'),
        500,
        1 / 60,
        () => {
          if (b.speed < 0.5 && C.time > 5) wait += 1 / 60;
        },
      ),
      res = C.result || {};
    void t;
    out.push(
      `  ran ${f1(res.time ?? C.time)}s, top ${Math.round(top * 3.6)} km/h, most traffic ${st.most}, hits ${st.hits}, ended ${C.mode} ${res.why || ''} at ${C.road} ${f1(b.s)} (goal ${e.to.s}); ends ${shut}; stood ${f1(wait)} s${C.rivals?.[0] ? `; ${Math.round(C.gone - C.rivals[0].gone)} m in front of ${C.rivals[0].r.name}` : ''}${e.type === 'tofu' ? `; spilt ${f1(C.spill * 100)} %` : ''}${e.type === 'drift' ? `; score ${Math.round(C.score)} of ${e.target}` : ''}`,
    );
    for (let i = 0; i < 300 && C.mode === 'done'; i++) tick();
    out.push(`  medal ${JSON.stringify(C.career.state.done[id] ?? null)}, paid ${(C.career.state.cash - cash).toLocaleString('en')} (the card says ${e.reward.cash.toLocaleString('en')}); now ${C.mode} on ${C.road} at ${f1(b.s)}`);
    C.roam();
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap}`, ...notes);
}

if (part === 'shots') {
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#menus, #menus *, #more, #stage .notice, #stage .notice * { visibility: hidden !important; }' })); // the place alone, no cards
  document.querySelector('#more')?.style.setProperty('visibility', 'hidden');
  document.getElementById('menus').style.visibility = 'hidden';
  const list = [
    ['01-turnoff', W.at + 40, 2.1, -1, 'chase', 'tama'],
    ['02-gate', P.gate - 46, -2.1, 1, 'chase'],
    ['03-cedars', 1420, -2.1, 1, 'chase'],
    ['04-town', P.town[0] + 60, -2.1, 1, 'chase'],
    ['05-bath', P.bath - 34, -2.1, 1, 'chase'],
    ['06-bridge', P.bridge[0] - 26, -2.1, 1, 'chase'],
    ['07-hairpin', K.AT.h3 + 40, -2.1, 1, 'far'],
    ['08-grass', P.grass + 30, -2.1, 1, 'chase'],
    ['09-snow', P.white + 150, -2.1, 1, 'chase'],
    ['10-summit', P.park - 44, -2.1, 1, 'chase'],
    ['11-spring', P.spring - 30, -2.1, 1, 'chase'],
    ['12-steps', P.steps - 46, -2.1, 1, 'chase'],
    ['13-garage', P.garage - 28, -2.1, 1, 'chase'],
    ['14-town-down', P.bridge[0] - 60, 2.1, -1, 'chase'],
    ['15-view', P.view + 40, 2.1, -1, 'chase'],
    ['16-white', P.white - 60, -2.1, 1, 'chase'],
    ['17-station', P.station - 40, -2.1, 1, 'chase'],
    ['18-coast', P.coast - 66, -2.1, 1, 'chase'],
    ['19-down', K.AT.h5 + 60, 2.1, -1, 'chase'],
    ['20-mouth-out', 0, 2.1, -1, 'chase', 'way'],
    ['21-chains', P.chains - 30, -2.1, 1, 'chase'],
    ['22-first', 380, -2.1, 1, 'chase'],
    ['23-mouth', W.at - 34, -2.1, 1, 'chase', 'tama'],
    ['24-park-down', P.park + 60, 2.1, -1, 'chase'],
  ];
  for (const [name, s, lat, dir, cam, what] of list) {
    if (only && !only.some(o => name.startsWith(o))) continue;
    const at = what === 'way' ? W.mouth + 74 : s;
    seat(what === 'way' ? 'kurokami-way' : what || 'kurokami', at, lat, 14, dir);
    all();
    b.place(at, lat, 14, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    for (let i = 0; i < 70; i++) (keep(lat, 14, dir), tick());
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
