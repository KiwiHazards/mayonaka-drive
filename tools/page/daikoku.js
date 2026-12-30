// PORT=8170 node tools/page.mjs OUT page/daikoku.js PART=way|drive|memory|meet|events|shots [TIMES=5] [ONLY=02-helix] [SEED=1]
// Daikoku pier (di 8). way: off the Wangan by the lane at 12,950 m, down the helix, round the car park and the stacks, up
// again and on to the Wangan towards Tokyo, TIMES times at several speeds and step sizes, every step measured: bad values,
// outside the road, a break in place, heading, height or camera; in an event both lanes are shut. drive: its own road both
// ways in every lane, draw calls and triangles every 60 m (limits 550 and 1.1 M), the longest frame of building. memory:
// down and away TIMES times, what is on the graphics card after the first and the last. shots: stills (W, H from the
// environment). meet: from its marker in and out, the ring and the rows counted, pictures (all its rules: tools/page/meet.js
// MEETID=meet-daikoku). events: both driven to their ends by tools/slider.js, against their medals (TIMES=1: with pictures).
const N = await import('/js/net.js'),
  M = await import('/js/ramps.js'),
  PL = await import('/js/places.js'),
  WG = await import('/js/wangan.js'),
  DK = await import('/js/daikoku.js'),
  CA = await import('/js/career.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  times = +'TIMES' || 5,
  FAR = DK.DAIKOKU,
  out = [],
  r = D.pipe.r,
  E = C.E,
  { rig } = E;
r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(4); // the real game has the pass and its shaders from the start
D.enter(3); // builds the forks
D.shot({ d: 2, s: 500 });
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
  wan = PL.farOf(WG.WANGAN),
  [A, A8, B8, B] = DK.SLIPS,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, wall: 0, looks: 0, deepest: 0, swaps: 0, hits: 0, longest: 0, tends: 0, stuck: 0, down: 0, pier: 0, wangan: 0, piece: [0, 0] },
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
/** How far the car stands over the edge of what can be driven on, metres */
function over() {
  const Q = N.ROAD[C.road],
    c = Math.cos(b.psi),
    n = Math.sin(b.psi);
  let o = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = (i * b.length) / 2 + (b.off || 0),
        q = (j * b.width) / 2,
        s = b.s + p * c - q * n,
        lat = b.lat + p * n + q * c;
      if (Q.ramp) o = Math.max(o, lat - Q.half(s, 1), -lat - Q.half(s, -1));
      else if (Q.id === 'daikoku') o = Math.max(o, Math.abs(lat) - far.half(s));
      else if (Q.id === 'wangan') {
        // beside one of the two lanes the edge is the lane's: counted as its slip road counts
        const X = lat < 0 ? A : B,
          sx = X.fr.s(s),
          lx = X.fr.lat(lat),
          near = M.beside(X, sx);
        o = Math.max(o, near ? -lx - M.edge(X, sx, X.fr.lat(b.lat)) : Math.abs(lat) - wan.half(s));
      }
    }
  return o;
}
const u = () => (N.ROAD[C.road].ramp ? N.ROAD[C.road].u0 + b.s : null);
/** How far the camera is beyond a wall, under the road or over the roof of the road the car is on, metres.
 *  (Only a drawn frame moves the camera: asked after `look`) */
function buried() {
  const Q = N.ROAD[C.road];
  if (Q.id === 'wangan') return 0;
  const q = M.project(C.path, rig.pos.x, rig.pos.z, b.s, 60, {}),
    w = Q.ramp ? Q.half(q.s, Math.sign(q.lat) || 1) : far.half(q.s),
    y = rig.pos.y - C.path.y(q.s);
  st.why = `lat ${q.lat.toFixed(2)} of ${w.toFixed(2)}, ${y.toFixed(2)} m over the road, roof at ${C.path.top ? C.path.top(q.s).toFixed(1) : '-'}; the car at lat ${b.lat.toFixed(2)}, heading ${b.psi.toFixed(2)}, ${b.speed.toFixed(0)} m/s`;
  return Math.max(Math.abs(q.lat) - w, C.path.top ? y - C.path.top(q.s) : 0, -y);
}
/** A drawn frame from the next of the ten cameras: its cost, and where the camera stands */
let shotNo = 0;
const oneCam = ['chase', 'far', 'drone', 'orbit', 'side', 'cine', 'cockpit', 'hood', 'bumper', 'wheel'].includes('ONLY') ? 'ONLY' : null; // ONLY=wheel: that camera alone, every 8 m
function look() {
  rig.set(shotNo++ % 10);
  for (let i = 0; oneCam && i < 10 && rig.id !== oneCam; i++) rig.set(i);
  rig.snap = true;
  D.frame(0.016, false);
  r.info.reset();
  D.frame(0.016, false);
  costs.push({ s: Math.round(b.s), road: C.road, cam: rig.id, calls: r.info.render.calls, tris: r.info.render.triangles });
  const deep = buried();
  st.looks++;
  st.deepest = Math.max(st.deepest, deep);
  if (deep > 0.25) (st.wall++, note(`camera ${deep.toFixed(2)} m beyond a wall, floor or roof on ${C.road} s ${f1(b.s)} (${rig.id}): ${st.why}`));
}
/** One step of the game, measured */
function tick(dt = 1 / 60) {
  const a = place(),
    ua = u(),
    ra = rig.pos.clone(),
    la = b.lat,
    had = !!D.world[FAR],
    J = D.places.jobs,
    f7 = J[WG.WANGAN]?.frames,
    f8 = J[FAR]?.frames,
    t0 = performance.now();
  D.places.tend(dt); // what a frame does
  const ms = performance.now() - t0,
    mine = J[FAR] && J[FAR].frames !== f8, // the pier was built on in this frame
    theirs = J[WG.WANGAN] && J[WG.WANGAN].frames !== f7;
  if (mine) ((st.pier = Math.max(st.pier, ms)), st.tends++, J[FAR].slow[1] > st.piece[1] && (st.piece = [...J[FAR].slow]));
  if (theirs) st.wangan = Math.max(st.wangan, ms);
  if (ms > st.longest) ((st.longest = ms), (st.where = `at ${C.road} ${f1(b.s)}, building ${mine ? 'the pier' : ''}${theirs ? ' the Wangan (part ' + (D.world[WG.WANGAN]?.built || 0) + ')' : ''}`));
  if (had && !D.world[FAR]) st.down = Math.max(st.down, ms); // the frame that takes it down
  else if (ms > 50) note(`a frame of ${f1(ms)} ms at ${C.road} ${f1(b.s)}, building ${mine ? 'the pier' : ''}${theirs ? ' the Wangan (part ' + (D.world[WG.WANGAN]?.built || 0) + ')' : ''}`);
  S.t += dt;
  C.update(dt);
  const c = place(),
    ub = u(),
    v = Math.max(b.speed, 1) * dt * 1.6 + 0.3;
  D.pose(dt);
  st.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, c.y, S.pitch, S.roll, rig.pos.x, rig.pos.y, rig.pos.z].every(Number.isFinite)) st.bad++;
  const o = over();
  st.worst = Math.max(st.worst, o);
  if (o > 0.12) (st.outside++, note(`outside ${o.toFixed(2)} on ${C.road} s ${f1(b.s)} lat ${b.lat.toFixed(2)} psi ${b.psi.toFixed(2)} v ${b.speed.toFixed(0)}`));
  if (st.set) st.set = 0; // the test itself moved the car
  else if (a.di === c.di) {
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d > v) (st.jump++, note(`jump ${d.toFixed(2)} of ${v.toFixed(2)} ${a.road} > ${c.road} s ${f1(b.s)}`));
    if (Math.abs(wrap(a.h - c.h)) > 0.12 + 5 * dt) (st.head++, note(`heading ${wrap(a.h - c.h).toFixed(2)} ${a.road} > ${c.road} s ${f1(b.s)}`));
    if (Math.abs(a.y - c.y) > 0.03 + 0.12 * v) (st.high++, note(`height ${(a.y - c.y).toFixed(2)} ${a.road} > ${c.road} s ${f1(b.s)}`));
    const q = ra.distanceTo(rig.pos);
    if (q > v * 1.6 + 1.2) (st.cam++, note(`camera ${q.toFixed(2)} ${a.road} > ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
  } else {
    st.swaps++;
    // the covered bend leaves the car where it is on the slip road
    if (ua === null || ub === null || Math.abs(ua - ub) > v || Math.abs(la - b.lat) > v) (st.jump++, note(`jump over the change ${a.road} ${f1(ua ?? -1)} > ${c.road} ${f1(ub ?? -1)}`));
  }
}
/** Hold a place across the road and a speed, facing dir; never faster than the bend ahead allows */
function keep(lat, speed, dir, grip = 5.5) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    at = q => C.path.curve(clamp(b.s + dir * q, 1, C.path.len - 1)),
    k = at(b.speed * 0.25);
  let bend = 0;
  for (let q = 0; q < 12 + (b.speed * b.speed) / 9; q += 4) bend = Math.max(bend, Math.abs(at(q)) - q * 0.0004);
  const most = bend > 0.001 ? Math.sqrt(grip / bend) : 99,
    aim = Math.min(speed, most);
  Object.assign(inp, {
    steer: clamp(-e * 2.6 + (lat - b.lat) * face * 0.22 + k * face * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < aim ? 1 : 0,
    brake: b.speed > aim + 1.5 ? Math.min(1, (b.speed - aim) / 5) : 0,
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
    st.set = 1;
  },
  ready = () => {
    for (let i = 0; i < 9000 && D.places.busy; i++) D.places.tend(1 / 60);
  },
  costs = [],
  costLine = name => {
    const worst = [...costs].sort((x, y) => y.calls - x.calls)[0],
      big = [...costs].sort((x, y) => y.tris - x.tris)[0];
    out.push(
      `${name}: ${costs.length} frames counted; most draw calls ${worst.calls} at ${worst.road} ${worst.s} (${worst.cam}; limit 550); most triangles ${Math.round(big.tris / 1000)}k at ${big.road} ${big.s} (${big.cam}; limit 1100k)`,
      '  by place: ' +
        costs
          .filter((_, i) => i % 4 === 0)
          .map(c => `${c.road === 'daikoku' ? '' : c.road.slice(8, 11) + ' '}${c.s}:${c.calls}/${Math.round(c.tris / 1000)}k`)
          .join(' '),
    );
    if (worst.calls > 550 || big.tris > 1.1e6) out.push('  OVER THE LIMIT');
    costs.length = 0;
  },
  mem = () => {
    const m = D.places.memory();
    return `${m.geometries} geometries, ${m.textures} textures, ${m.programs} programs [${m.places.join(' ')}]`;
  },
  sum = () =>
    `steps ${st.steps}, bad ${st.bad}, outside ${st.outside} (worst ${st.worst.toFixed(2)} m), breaks in place ${st.jump}, heading ${st.head}, height ${st.high}, camera through a wall, floor or roof ${st.wall} of ${st.looks} frames looked at (deepest ${st.deepest.toFixed(2)} m); changes of world ${st.swaps}, hits ${st.hits}`;
/** Where the car should be across the road it is on, for a driver on his way down to the pier and up again */
function line() {
  const Q = N.ROAD[C.road];
  if (Q.ramp || Q.id === 'daikoku') return 0;
  // on the Wangan: the kerb lane, and over into the lane that leaves where it runs beside
  const edge = wan.half(b.s);
  if (b.s > A.real.zone[0] + 24 && b.s < A.real.n + 4) return -Math.max(8.7, M.edge(A, b.s + 12, -99) + A.shift - 3.9);
  return Math.cos(b.psi) < 0 ? 5.4 : -5.4;
}
/** From the Wangan down to the car park, round the pier and up again, till the car is on the Wangan towards Tokyo.
 *  v: the speed on the open road. Returns what was passed */
function round(v, hz, cost_) {
  // the Wangan stands whole, from a place too far off to begin the pier; the pier is then built on the way, as for a player
  if (D.world[FAR]) (seat('wangan', 6000, -8.7, 30, 1), D.places.drop(FAR));
  seat('wangan', A.real.zone[0] - 3200, -8.7, 30, 1);
  ready();
  b.place(A.real.zone[0] - 1100, -8.7, Math.min(v, 30), 0);
  st.set = 1;
  if (D.world[FAR]) note('the pier stood before the car was near');
  const seen = new Set(),
    sw = st.swaps;
  let t = 0,
    next = 0,
    still = 0;
  C.read = () => inp;
  for (; t < 900; t += 1 / hz) {
    const Q = N.ROAD[C.road],
      home = C.road === 'wangan' && Math.cos(b.psi) < 0;
    if (home && b.s < B.real.zone[0] - 120) break;
    if (C.road === 'wangan' && !home && b.s > A.real.n + 80) break; // missed the lane
    const top = Q.ramp ? 22 : C.road === 'daikoku' ? 24 : v;
    keep(line(), top, home ? -1 : 1, Q.ramp || C.road === 'daikoku' ? 4.6 : 7);
    tick(1 / hz);
    seen.add(C.road);
    still = b.speed < 0.4 ? still + 1 : 0;
    if (still > 240) {
      st.stuck++;
      note(`stood still at ${C.road} ${f1(b.s)} lat ${f1(b.lat)}`);
      break;
    }
    if (cost_ && C.road !== 'wangan' && (next -= b.speed / hz) < 0) ((next = 40), look());
  }
  return { t, seen: [...seen], ok: C.road === 'wangan' && Math.cos(b.psi) < 0 && st.swaps === sw + 2 && ['daikoku-off', 'daikoku-down', 'daikoku', 'daikoku-up', 'daikoku-on'].every(x => seen.has(x)) };
}

if (part === 'way') {
  C.traffic = C.ramps.traffic = () => {};
  let good = 0,
    runs = 0;
  const speeds = [
    [30, 60],
    [40, 60],
    [24, 30],
    [34, 30],
    [45, 60],
  ];
  for (let i = 0; i < times; i++) {
    const [v, hz] = speeds[i % speeds.length];
    const o = round(v, hz, i === 0);
    runs++;
    if (o.ok) good++;
    else out.push(`  run ${i} at ${v} m/s, ${hz} steps: ended on ${C.road} s ${f1(b.s)} lat ${f1(b.lat)} after ${f1(o.t)} s, by ${o.seen.join(', ')}`);
    out.push(`  run ${i}: ${v} m/s, ${hz} steps a second: ${f1(o.t)} s`);
  }
  out.push(`down the helix and up again: ${good}/${runs} runs came back on to the Wangan towards Tokyo`, sum());
  if (costs.length) costLine('the first of them');
  out.push(
    `longest frame of building ${f1(st.longest)} ms ${st.where || ''} (limit 50); the pier: ${f1(st.pier)} ms at most over ${st.tends} frames, its slowest single piece ${f1(st.piece[1])} ms (step ${st.piece[0]}); the Wangan meanwhile ${f1(st.wangan)} ms; taking the pier down ${f1(st.down)} ms`,
  );
  // in an event both lanes are shut: driven at the exit, the car stays on the Wangan
  const ev = CA.EVENTS.find(e => e.id === 'wangan1') ? 'wangan1' : null;
  if (ev) {
    seat('wangan', A.real.zone[0] - 200, -8.7, 30, 1);
    ready();
    C.start(ev);
    for (let i = 0; i < 600 && C.mode !== 'run'; i++) tick();
    b.place(A.real.zone[0] - 60, -8.7, 30, 0);
    st.set = 1;
    C.read = () => inp;
    for (let t = 0; t < 20 && C.road === 'wangan' && b.s < A.real.n + 60; t += 1 / 60) (keep(line(), 30, 1), tick());
    out.push(`in an event (${ev}, ${C.mode}), driven at the exit: on ${C.road} at s ${f1(b.s)}, lat ${f1(b.lat)} (the tip is at ${f1(A.real.n)})`);
    if (C.road !== 'wangan') out.push('  THROUGH THE SHUT EXIT');
    C.roam();
  } else out.push('no event on the Wangan found to shut the lanes with');
  out.push(sum(), ...notes);
}

if (part === 'shots') {
  const P_ = DK.SPOT,
    list = [
      ['01-lane', 'wangan', A.real.n - 70, -11, 1, 'chase', 30],
      ['02-helix', 'daikoku', P_.helix[0] - 9, 0, 1, 'chase', 18],
      ['03-helix-low', 'daikoku', P_.helix[0] + 232, 0, 1, 'far', 18],
      ['04-park', 'daikoku', P_.aisle[0][0] + 20, 0, 1, 'chase', 10],
      ['05-rest', 'daikoku', P_.aisle[1][0] + 40, 0, 1, 'chase', 10],
      ['06-gate', 'daikoku', P_.gate - 60, 0, 1, 'chase', 14],
      ['07-stacks', 'daikoku', P_.legs[1][0] + 60, 0, 1, 'chase', 16],
      ['08-cranes', 'daikoku', P_.legs[0][0] + 120, 0, 1, 'hood', 16],
      ['09-climb', 'daikoku', P_.ramp[0] + 150, 0, 1, 'chase', 18],
      ['10-join', 'wangan', B.real.n + 60, 11, -1, 'chase', 28],
    ];
  const few = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null; // ONLY=02-helix,04-park
  for (const [name, road, s, lat, dir, cam, v] of list) {
    if (few && !few.includes(name)) continue;
    seat(road, s, lat, v, dir);
    ready();
    b.place(s, lat, v, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    for (let i = 0; i < 90; i++) (keep(lat, v, dir), tick());
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    await snap(name);
    r.info.reset();
    D.frame(0.016, false);
    out.push(`${name}: ${C.road} ${f1(b.s)}, ${r.info.render.calls} draw calls, ${Math.round(r.info.render.triangles / 1000)}k triangles`);
  }
  out.push(sum(), ...notes);
}

if (part === 'drive') {
  // its own road both ways in every lane (three places across; it is one road with no lanes painted on most of it),
  // the cost of a frame every 60 m from all ten cameras in turn
  C.traffic = C.ramps.traffic = () => {};
  seat('daikoku', 40, 0, 10, 1);
  ready();
  C.read = () => inp;
  const ends = [DK.SHUT[0] + 14, DK.SHUT[1] - 14];
  let legs = 0,
    done = 0;
  for (const dir of [1, -1])
    for (const share of [-0.55, 0, 0.55]) {
      const from = dir > 0 ? ends[0] : ends[1],
        to = dir > 0 ? ends[1] : ends[0],
        lane = () => share * (far.half(b.s) - 1.6) * dir;
      seat('daikoku', from, share * (far.half(from) - 1.6) * dir, 10, dir);
      let t = 0,
        next = 0,
        still = 0;
      for (; t < 400 && (to - b.s) * dir > 0; t += 1 / 60) {
        keep(lane(), 26, dir, 4.4);
        tick();
        still = b.speed < 0.4 ? still + 1 : 0;
        if (still > 240) {
          st.stuck++;
          note(`stood still at ${C.road} ${f1(b.s)} lat ${f1(b.lat)}`);
          break;
        }
        if ((next -= b.speed / 60) < 0) ((next = oneCam ? 8 : 60), look());
      }
      legs++;
      if ((to - b.s) * dir <= 0) done++;
      out.push(`  ${dir > 0 ? 'down and round' : 'the other way'}, ${share < 0 ? 'left' : share > 0 ? 'right' : 'middle'}: ${f1(t)} s${(to - b.s) * dir > 0 ? ' NOT TO THE END, at ' + f1(b.s) : ''}`);
    }
  out.push(`the pier's road both ways, three places across: ${done}/${legs} to the end`, sum());
  costLine('every 60 m');
  out.push(...notes);
}

if (part === 'memory') {
  // down to the pier and away again TIMES times (every other time with the meet and both events): what is on the graphics card
  // each time it has been taken down, and of what the place, its meet and its cones had, what is still there
  C.traffic = C.ramps.traffic = () => {};
  const { THREE } = await import('/js/kit.js'),
    alive = new Map(),
    own = new Set(),
    gone = [],
    there = [],
    listen = THREE.BufferGeometry.prototype.addEventListener,
    mine = o => o?.traverse(q => (q.geometry && own.add(q.geometry), (q.userData.lod || []).forEach(g => own.add(g))));
  let visit = 0;
  // every geometry that goes on to the card listens for its own end: so the ones that stay can be named
  THREE.BufferGeometry.prototype.addEventListener = function (type, f) {
    if (type === 'dispose' && !alive.has(this)) {
      alive.set(this, visit);
      listen.call(this, 'dispose', () => alive.delete(this));
    }
    return listen.call(this, type, f);
  };
  seat('wangan', 6000, -8.7, 30, 1);
  ready();
  gone.push(mem());
  for (let i = 0; i < times; i++) {
    visit = i + 1;
    seat('daikoku', 600, 0, 8, 1);
    ready();
    for (let k = 0; k < 3; k++) D.frame(0.016, false);
    if (i % 2) {
      C.meet.next = 'meet-daikoku';
      C.meet.enter();
      D.frame(0.016, false);
      mine(C.meet.group);
      C.meet.leave();
      C.roam();
      for (const id of ['daikoku1', 'daikoku2']) {
        C.start(id);
        D.frame(0.016, false);
        mine(C.gym?.group);
        C.roam();
      }
    }
    mine(D.world[FAR].group);
    there.push(mem());
    seat('wangan', 6000, -8.7, 30, 1);
    const had = !!D.world[FAR];
    D.places.drop(FAR);
    for (let k = 0; k < 3; k++) D.frame(0.016, false);
    gone.push(mem() + (had ? '' : ' (was already gone)'));
  }
  out.push(`before the first visit: ${gone[0]}`, ...there.map((t, i) => `visit ${i + 1}: there ${t}; away ${gone[i + 1]}`));
  const left = [...own].filter(g => alive.has(g) && !g.userData.kept);
  out.push(`of the ${own.size} geometries the pier, its meet and its cones had over ${times} visits, ${left.length} are still on the card${left.length ? ': SOMETHING IS KEPT: ' + left.slice(0, 8).map(g => `visit ${alive.get(g)}, ${g.attributes.position?.count} points`).join('; ') : ''}`);
  // the rest that came after the first visit, by where it hangs
  const where = {};
  for (const [g, v] of alive) {
    if (v < 2) continue;
    let at = 'in no scene';
    D.scene.traverse(o => {
      if (o.geometry !== g && !(o.userData.lod || []).includes(g)) return;
      let top = o;
      while (top.parent && top.parent !== D.scene) top = top.parent;
      const wi = D.world.findIndex(w => w && w.group === top),
        car = Object.values(C.pool).flat().some(h => h.group === top) ? 'a rival car' : Object.values(C.ghost.pool || {}).some(h => h.group === top) ? 'the ghost car' : top === E.hero().group ? 'your car' : null;
      at = wi >= 0 ? 'world ' + wi : car || 'under ' + (top.name || top.type);
    });
    at = `visit ${v} ${at}`;
    where[at] = (where[at] || 0) + 1;
  }
  out.push('what else came after the first visit and is there: ' + (Object.entries(where).map(([k, n]) => `${k}: ${n}`).join(', ') || 'nothing'));
  const keeps = [];
  if (C.meet.sets['meet-daikoku']) keeps.push('the meet');
  if (D.world[FAR]) keeps.push('the world');
  if (C.gym) keeps.push('the cones');
  out.push(keeps.length ? 'STILL THERE: ' + keeps.join(', ') : 'no world, no meet, no cones left');
}

if (part === 'meet') {
  // the meet from the road: stop at its marker, in, the ring and the rows counted, pictures, out again where you were
  seat('daikoku', 600, 0, 8, 1);
  ready();
  const spot = CA.SHOPS.find(x => x.id === 'meet-daikoku');
  C.put(spot.di, spot.s, -5.4, 0, spot.road);
  b.u = 0;
  C.look();
  out.push(`at the marker (s ${spot.s}): ${C.near?.kind === 'meet' ? 'the meet is offered: ' + C.near.name : 'NOTHING OFFERED'}`);
  const usual = D.world[FAR].usual,
    counts = [];
  for (const [n, sd] of [
    ['a', 3],
    ['b', 12],
    ['c', 29],
  ]) {
    C.meet.seed = sd;
    C.meet.next = 'meet-daikoku';
    C.meet.enter();
    const real = C.meet.list.length;
    counts.push(`${real} real (yours and ${real - 1}), ${C.meet.parked} parked${usual.visible ? ', THE USUAL ROWS STILL SHOWN' : ''}`);
    D.cutTo('orbit');
    C.meet.i = 0;
    C.meet.snap = true;
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    await photo(`meet-${n}-whole`);
    if (n === 'a') {
      C.meet.i = 2;
      C.meet.snap = true;
      for (let i = 0; i < 3; i++) D.frame(0.016, false);
      await photo(`meet-${n}-car`);
    }
    r.info.reset();
    D.frame(0.016, false);
    counts.push(`  ${r.info.render.calls} draw calls, ${Math.round(r.info.render.triangles / 1000)}k triangles`);
    C.meet.leave();
    C.roam();
  }
  out.push(...counts);
  out.push(`after leaving: on ${C.road} at s ${f1(b.s)}, the usual rows ${usual.visible ? 'shown again' : 'STILL HIDDEN'}, the meet's ${C.meet.sets['meet-daikoku']?.group.visible ? 'STILL SHOWN' : 'hidden'}`);
}

if (part === 'events') {
  // the two events driven to their ends by tools/slider.js, against their medals
  const { slider } = await import('/tools/slider.js');
  let res = null;
  E.showResults = (e, q) => (res = q);
  const few = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null,
    R = DK.road;
  for (const e of CA.EVENTS.filter(e => e.road === 'daikoku' && (!few || few.includes(e.id))))
    // (the second number: where in the road he takes the hairpins; not every line goes through every gate clean)
    for (const [car, at] of e.gates ? [['suisei', 2.5], ['suisei', 1.5], ['suisei', 0.8], ['kagero', 1.5]] : [['suisei', 0], ['kagero', 0]]) {
      C.career.owns(car) || C.career.addCar(car);
      C.career.state.current = car;
      C.roam();
      C.start(e.id);
      const { gym } = C;
      const how = e.type === 'time' ? { want: 0.2, dare: 0.9, tight: 1 / 26, at, straight: 0, lag: 0.05 } : { want: 0.55, dare: 0.82, tight: 1 / 50, at: 0, straight: 0, lag: 0.08 },
        drv = slider(R, { dir: 1, ...how });
      C.read = () => Object.assign(C.inp, drv(b, 1 / 60));
      res = null;
      const h0 = st.hits,
        o0 = st.outside;
      let t = 0,
        shot = 0;
      for (; !res && t < 240; t += 1 / 60) {
        tick();
        if (+'TIMES' === 1 && car === 'suisei' && at < 1 && t > 6 + shot * 9 && shot < 4) {
          for (let i = 0; i < 2; i++) D.frame(0.016, false);
          await photo(`${e.id}-${shot++}`);
        }
      }
      const p = C.par || [];
      out.push(
        `${e.id} ${car}${at ? ` (at ${at} m)` : ''}: ${e.type === 'time' ? 'time ' + f1(C.time) : 'score ' + Math.round(C.score)} (medals ${p.map(x => Math.round(x)).join(' ')}): ${res ? res.medal || 'no medal' : 'NOT FINISHED at ' + C.road + ' ' + f1(b.s)}${res?.gym ? `; gates ${res.gym.gates} of ${res.gym.of}, cones ${res.gym.cones}${res.gym.cones ? ' (gate ' + [...new Set(gym.judge.cones.map((c, i) => c.hit && Math.floor(i / 6) + 1).filter(Boolean))].join(', ') + ')' : ''}, +${res.gym.fine} s` : ''}; hits ${st.hits - h0}, outside ${st.outside - o0}; shut at both ends: ${!N.streets.ramps}`,
      );
      C.roam();
    }
  out.push(sum(), ...notes);
}
return out.join('\n');
