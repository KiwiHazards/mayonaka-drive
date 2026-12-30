// PORT=8123 node tools/page.mjs OUT page/skyline.js PART=way|loop|shots [TIMES=3] [ONLY=all] [SPEED=30]
// (give every argument). The way between the Shonan coast and Mt Kurokami (js/skyline.js), and the large loop it closes. way: every
// turn into it and out of it at both ends, TIMES speeds and step sizes, every step measured (bad values, outside the road, a break
// in place, heading, height or camera); cars thrown at the mouth and at the bars; both mouths shut in an event; the level crossing.
// loop: once round in each direction, three times: Tokyo Bay, Wangan, Shonan, Kurokami, Tama, Chuo, Shinjuku. The car is put on
// ahead between the changes of world, every change is driven; what is on the graphics card after each round. shots: stills
// (W, H, TOUCH), `ONLY=c01,m02` some of them.
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  K = await import('/js/skyline.js'),
  SH = await import('/js/shonan.js'),
  KU = await import('/js/kurokami.js'),
  CA = await import('/js/career.js'),
  THREE_ = await import('/js/kit.js');
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  times = +'TIMES' || 3,
  pace = +'SPEED' || 30,
  only = 'ONLY'.length > 3 || /\d/.test('ONLY') ? 'ONLY'.split(',') : null,
  out = [],
  r = D.pipe.r,
  E = C.E,
  { rig } = E,
  A = K.SEASIDE,
  B = K.SNOWSIDE,
  LAKE = PL.WAYS.find(w => w.id === 'kurokami-way').road; // the side road by the lake of the Tama valley (js/turnoff.js)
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
  { abs, sign, min, max, cos, sin, sqrt, hypot, PI } = Math,
  clamp = (x, a, c) => max(a, min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, swaps: 0, longest: 0 },
  notes = [],
  note = t => notes.length < 16 && notes.push('  ' + t);
const place = () => {
  const p = C.path.pos(b.s, b.lat);
  return { x: p.x, y: p.y, z: p.z, h: C.path.at(b.s).a + b.psi, di: S.di, road: C.road };
};
/** Metres off the main road's middle along it while the car is at one of the two mouths, else null */
const atMouth = () => {
  const W = [A, B, LAKE].find(w => (C.road === w.main && abs(b.s - w.at) < 60) || C.road === w.id);
  if (!W) return null;
  if (C.road === W.main) return abs(b.s - W.at) < 24 ? b.s - W.at : null;
  return W.metres(b.s) < 34 ? 0 : null;
};
/** How far the car stands over the edge of the road, metres */
function over() {
  const Q = N.ROAD[C.road].far;
  if (!Q || atMouth() !== null || (C.road === 'wangan' && b.s < 640)) return 0; // the corners of the mouths: tools/places.mjs; the slip road's lane: page/wangan.js
  let o = 0;
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const p = (i * b.length) / 2 + (b.off || 0),
        q = (j * b.width) / 2,
        s = b.s + p * cos(b.psi) - q * sin(b.psi),
        lat = b.lat + p * sin(b.psi) + q * cos(b.psi);
      o = max(o, lat - Q.half(s, 1), -lat - Q.half(s, -1));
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
    t0 = performance.now();
  D.places.tend(dt); // what a frame does
  const ms = performance.now() - t0;
  if (D.places.busy && ms > st.longest) ((st.longest = ms), (st.where = `at ${C.road} ${f1(b.s)}`));
  S.t += dt;
  C.update(dt);
  const c = place(),
    v = max(b.speed, va, 1) * dt * 1.6 + 0.3;
  D.pose(dt);
  cam(dt);
  st.steps++;
  if (![b.s, b.lat, b.psi, b.u, b.w, b.r, c.y, S.pitch, S.roll, rig.pos.x, rig.pos.y, rig.pos.z].every(Number.isFinite)) st.bad++;
  const o = over();
  st.worst = max(st.worst, o);
  if (o > 0.12) (st.outside++, note(`outside ${o.toFixed(2)} on ${C.road} s ${f1(b.s)} lat ${b.lat.toFixed(2)} v ${b.speed.toFixed(0)}`));
  if (st.set) st.set = 0; // the test itself moved the car
  else if (a.di === c.di) {
    const d = hypot(a.x - c.x, a.z - c.z);
    if (d > v) (st.jump++, note(`jump ${d.toFixed(2)} of ${v.toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (abs(wrap(a.h - c.h)) > 0.12 + 5 * dt) (st.head++, note(`heading ${wrap(a.h - c.h).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    if (abs(a.y - c.y) > 0.03 + 0.14 * v) (st.high++, note(`height ${(a.y - c.y).toFixed(2)} on ${c.road} s ${f1(b.s)}`));
    const q = ra.distanceTo(rig.pos);
    if (!snapped && rig.i < 8 && q > v * 1.6 + 1.2) (st.cam++, note(`camera ${rig.id} ${q.toFixed(2)} on ${a.road} > ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
  } else {
    st.swaps++;
    if (abs(la - b.lat) > v) (st.jump++, note(`jump over the change ${a.road} > ${c.road}`));
  }
}
const face = () => (cos(b.psi) < 0 ? -1 : 1);
/** Hold a place across the road and a speed, facing dir, no faster than the bends ahead allow */
function keep(lat, speed, dir, grip = 6) {
  const f = face(),
    e = wrap(b.psi - (f > 0 ? 0 : PI)),
    c = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1)),
    far = N.ROAD[C.road].far;
  let v = speed;
  if (far)
    for (let d = 0; d < 110; d += 6) {
      const k = abs(C.path.curve(clamp(b.s + dir * d, 1, C.path.len - 1)));
      v = min(v, sqrt(grip / max(k, 1e-4) + 2 * 5 * d));
    }
  Object.assign(inp, {
steer: clamp((clamp((lat - b.lat) * f * 0.09, -0.13, 0.13) - e) * clamp(60 / max(b.speed, 10), 1.4, 4) + c * f * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < v ? 1 : 0,
    brake: b.speed > v + 1 ? clamp((b.speed - v) / 4, 0.2, 1) : 0,
    hand: 0,
    nos: 0,
  });
  if (f !== dir) inp.steer = 1;
}
/** Steer for a place in the world, no faster than v */
function aim(p, v) {
  const m = C.path.pos(b.s, b.lat),
    e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - C.path.at(b.s).a - b.psi);
  Object.assign(inp, { steer: clamp(e * 2.2 - b.r * 0.05, -1, 1), gas: b.speed < v ? 1 : 0, brake: b.speed > v + 1 ? 1 : 0, hand: 0, nos: 0 });
}
const seat = (road, s, lat, v, dir) => {
    C.put(N.ROAD[road].di, s, lat, 5, road);
    b.place(s, lat, v, dir > 0 ? 0 : PI);
    st.set = 1;
    rig.snap = true;
    D.pose(0.016);
  },
  all = () => {
    for (let i = 0; i < 30000 && D.places.busy; i++) D.places.tend(1 / 60);
  },
  place2 = () => `${C.road} s ${f1(b.s)} lat ${f1(b.lat)}`,
  sum = () =>
    `steps ${st.steps}, bad ${st.bad}, outside ${st.outside} (worst ${st.worst.toFixed(2)} m), breaks in place ${st.jump}, heading ${st.head}, height ${st.high}, camera ${st.cam}; changes of world ${st.swaps}`,
  mem = () => {
    const m = D.places.memory();
    return { geometries: m.geometries, textures: m.textures, programs: m.programs, places: m.places.join(' ') };
  };
/** Into a side road from its main road driving `dir`, and out of it on to the main road towards `side`, as a driver would steer */
function into(W, dir, v) {
  const left = (W.at - b.s) * dir;
  if (left > 19) return keep(-dir * 2.1, min(v, sqrt(80 + 9 * (left - 19))), dir);
  aim(W.place(left > 9 ? 9 : 24, -2.1), min(v, 9));
}
function outOf(W, side, v) {
  const d = W.metres(b.s),
    f = W.flip ? 1 : -1;
  if (d > 22) return keep(f * -2.1, min(v, sqrt(64 + 9 * (d - 22))), f);
  aim(N.ROAD[W.main].path.pos(W.at + side * (d > 11 ? 9 : 20), -side * 2.1), min(v, 8.5));
}
/** What a driver does who goes the way `want` (roads in order) and turns to `side` at its end */
function follow(want, v, side) {
  const f = face(),
    next = want[want.indexOf(C.road) + 1],
    lane = -f * (N.ROAD[C.road].far?.narrow || !N.ROAD[C.road].far ? 2.1 : N.ROAD[C.road].lane || 5.4);
  for (const [W, id] of [
    [A, 'skyline'],
    [B, 'shonan-way'],
    [LAKE, 'kurokami-way'],
  ]) {
    if (C.road === W.main && next === id) return into(W, sign(W.at - b.s) || f, v);
    if (C.road === id && next === W.main && W.metres(b.s) < 40) return outOf(W, side, v);
    if (C.road === W.main && abs(b.s - W.at) < 60 && abs(b.lat) > 0) {
      const off = abs(wrap(b.psi - (side > 0 ? 0 : PI)));
      if (off > 0.35) return aim(N.ROAD[W.main].path.pos(b.s + side * 13, -side * 2.1), min(v, 9));
      return keep(-side * 2.1, v, side);
    }
  }
  keep(lane, v, f);
}
/** One way from road to road: from s0 on want[0], facing dir, until the car is m metres into the last of them */
function through(want, s0, dir, v, hz, side, m = 150) {
  seat(want[0], s0, -dir * 2.1, v, dir);
  const seen = [want[0]];
  let s1 = 0;
  C.read = () => inp;
  for (let t = 0; t < 150; t += 1 / hz) {
    follow(want, v, side);
    tick(1 / hz);
    if (C.road !== seen.at(-1)) (seen.push(C.road), (s1 = b.s));
    if (seen.length >= want.length && abs(b.s - s1) > m) break;
  }
  return seen.join(' > ');
}

if (part === 'way') {
  C.traffic = () => SH.road.tick(C, 1 / 60);
  C.ramps.traffic = () => {};
  const load0 = D.places.stats.built,
    go = (what, want, s0, dir, side) => {
      let good = 0;
      for (let i = 0; i < times; i++) {
        const v = [14, 24, 36, 10, 46][i % 5],
          hz = [60, 30, 20][i % 3];
        rig.set((i * 3 + want.length + s0) % 10);
        SH.train.reset();
        K.crossing.lit = K.crossing.down = 0;
        const o = through(want, s0, dir, v, hz, side);
        if (o === want.join(' > ') && face() === side) good++;
        else out.push(`  ${what} at ${v} m/s, ${hz} steps: ${o}, ended on ${place2()} facing ${face()}`);
      }
      out.push(`${what}: ${good}/${times}`);
    },
    up = ['shonan', 'skyline', 'shonan-way', 'kurokami'],
    down = [...up].reverse();
  go('from the Wangan side, up, down towards Tama', up, A.at - 240, 1, -1);
  go('from the Wangan side, up, on to the summit', up, A.at - 240, 1, 1);
  go('from the island side, up, down towards Tama', up, A.at + 240, -1, -1);
  go('from Tama, down, towards the Wangan', down, B.at - 200, 1, -1);
  go('from Tama, down, towards the island', down, B.at - 200, 1, 1);
  go('from the summit, down, towards the Wangan', down, B.at + 80, -1, -1);
  out.push(sum(), `places built ${D.places.stats.built - load0}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
  // straight on past the mouths: nobody is drawn into them
  for (const [W, a] of [
    [A, 150],
    [B, 90],
  ])
    for (const dir of [1, -1]) {
      seat(W.main, W.at - dir * a, -dir * 2.1, 20, dir);
      C.read = () => inp;
      for (let i = 0; i < 3000 && (b.s - W.at) * dir < a - 10; i++) (keep(-dir * 2.1, 20, dir), tick());
      out.push(`  past ${W.main} ${dir > 0 ? 'on' : 'back'}: ${place2()}`);
    }
  // anybody who leans on the corners, at every angle: never through them
  let most = 0;
  for (const W of [A, B])
    for (let i = 0; i < 60; i++) {
      seat(W.main, W.at - 22 + (i % 12) * 4, W.side, 0, 1);
      b.place(b.s, W.side, 14 + (i % 5) * 5, W.side * (0.5 + (i % 9) * 0.27));
      C.read = () => Object.assign(inp, { steer: ((i % 7) - 3) / 4, gas: 1, brake: 0, hand: i % 4 === 3 ? 1 : 0, nos: 0 });
      for (let n = 0; n < 150; n++) (tick(1 / [60, 30, 20][i % 3]), (most = max(most, over())));
    }
  out.push(`  120 cars thrown at the mouths: outside by at most ${most.toFixed(2)} m`);
  // in an event both are shut
  for (const W of [A, B]) {
    seat(W.main, W.at - 80, W.side * 3, 20, 1);
    const ev = CA.EVENTS.find(e => e.id === 'tama1');
    C.mode = 'run';
    C.ev = { ...ev, road: W.main, s: W.at, to: { ...ev.to, road: W.main, s: W.at } };
    N.streets.ramps = false;
    let wide = 0;
    b.place(W.at - 60, W.side * 3, 14, 0);
    for (let q = 0; q < 900 && b.s < W.at + 50; q++) {
      keep(W.side * 9, 14, 1);
      b.step(1 / 60, inp, { curve: q => C.path.curve(q), grade: 0, wet: 0 });
      N.ROAD[W.main].far.walls(b);
      if (W.pass(b, false) !== null) out.push('  DROVE INTO THE SHUT MOUTH');
      if (abs(b.s - W.at) < 14) wide = max(wide, W.side * b.lat);
    }
    out.push(`  shut, along the mouth on ${W.main}: never further to that side than ${f1(wide)} m of ${f1(N.ROAD[W.main].far.half(W.at, W.side))}, now at ${f1(b.s)}`);
    N.streets.ramps = true;
    C.mode = 'roam';
    C.ev = null;
  }
  // the level crossing: a train comes while the car stands before it, on it, drives at the bars, or stands there and then goes on
  const X = SH.train,
    x = K.crossing;
  for (const [what, d, v] of [
    ['waiting before the bars', 24, 0],
    ['standing on the rails', 11, 0],
    ['driving at the bars', 60, 16],
    ['there for thirty seconds, then going', 11, -10],
  ])
    for (const way of [1, -1]) {
      seat('skyline', A.s(d), 2.1, 0, -1);
      b.place(A.s(d), 2.1, max(0, v), PI);
      X.reset();
      x.lit = x.down = 0;
      X.call(way);
      X.u = K.U0 - way * (v > 0 ? 190 : 420);
      let t = 0;
      C.read = () => {
        if (v > 0 && A.metres(b.s) > 18) return (keep(2.1, v, -1), inp);
        const go = v < 0 && t > 30;
        return Object.assign(inp, { steer: 0, gas: v > 0 || go ? 1 : 0, brake: 0, hand: v > 0 || go ? 0 : 1, nos: 0 });
      };
      let near = 1e9,
        lit = 0,
        most = 0,
        passed = false,
        with_ = 1e9;
      for (; t < 90 && X.on && !passed; t += 1 / 60) {
        if (C.road !== 'skyline' && v <= 0) C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 1, nos: 0 });
        tick();
        lit = max(lit, x.lit);
        most = max(most, x.down);
        const on = C.road === 'skyline' ? A.metres(b.s) < 14 && A.metres(b.s) > 7 : false,
          nose = abs((K.U0 - X.u) * way) - 13;
        if (on) near = min(near, nose);
        if (C.road === 'skyline') with_ = A.metres(b.s);
        if ((X.u - K.U0) * way > 60) passed = true;
      }
      out.push(
        `  train ${way > 0 ? 'out' : 'back'}, ${what}: bell ${f1(lit)} s, bars ${most.toFixed(2)} down, ${passed ? `it went by after ${f1(t)} s` : 'it waits ' + f1((K.U0 - X.u) * way - 13) + ' m off'}${near < 1e9 ? ', its end no nearer than ' + f1(near) + ' m to a car on the rails' : ''}, the car ${C.road === 'skyline' ? f1(with_) + ' m out' : 'on ' + C.road}`,
      );
    }
  out.push(sum(), ...notes);
}

if (part === 'loop') {
  // the driver does not look out for others: nobody else is on the road. The train by the sea comes when it is called
  C.traffic = () => SH.road.tick(C, 1 / 60);
  C.ramps.traffic = () => {};
  const M = await import('/js/ramps.js'),
    slip = N.RAMPS.find(x => x.far);
  const // roads in order, where it is put down on the first of them, facing, lane, facing on the last road after a turn
    ROUND = {
      'round by the coast first': [
        [['bay', 'wangan-out', 'wangan-in', 'wangan'], slip.at - 420, 1, 5.4],
        [['wangan', 'shonan'], N.ROAD.wangan.len - 900, 1, 5.4],
        [['shonan', 'skyline', 'shonan-way', 'kurokami'], A.at - 420, 1, 0, -1],
        [['kurokami', 'kurokami-way', 'tama'], 850, -1, 0, 1],
        [['tama', 'chuodo'], N.ROAD.tama.len - 900, 1, 2.1],
        [['chuodo', 'shinjuku'], N.ROAD.chuodo.len - 900, 1, 2.1],
        [['shinjuku', 'bay'], N.ROAD.shinjuku.len - 900, 1, 2.1],
      ],
      'round by the mountains first': [
        [['bay', 'shinjuku'], 900, -1, 2.1],
        [['shinjuku', 'chuodo'], 900, -1, 5.4],
        [['chuodo', 'tama'], 900, -1, 2.1],
        [['tama', 'kurokami-way', 'kurokami'], LAKE.at + 420, -1, 0, 1],
        [['kurokami', 'shonan-way', 'skyline', 'shonan'], B.at - 420, 1, 0, -1],
        [['shonan', 'wangan'], 900, -1, 2.1],
        [['wangan', 'bay'], 900, -1, 2.1],
      ],
    };
  // every geometry that goes on to the card and has not been given back: where the car was then
  const { THREE } = THREE_,
    alive = new Map(),
    listen = THREE.BufferGeometry.prototype.addEventListener;
  let round = 0;
  THREE.BufferGeometry.prototype.addEventListener = function (type, f) {
    if (type === 'dispose' && !alive.has(this)) {
      alive.set(this, [round, `${C.road} ${Math.round(b.s)}: ${this.attributes.position?.count} points`]);
      listen.call(this, 'dispose', () => alive.delete(this));
    }
    return listen.call(this, type, f);
  };
  const show = () => {
    rig.snap = true;
    for (let i = 0; i < 2; i++) D.frame(0.016, false);
  };
  for (const [name, legs] of Object.entries(ROUND)) {
    if (only && !only.some(o => name.includes(o))) continue;
    out.push(name);
    C.card.seen.clear();
    for (let n = 0; n < times; n++) {
      let ok = 0;
      const sw = st.swaps,
        built = D.places.stats.built;
      st.longest = 0;
      round = n + 1;
      for (const [want, s0, dir, lat, side] of legs) {
        seat(want[0], s0, -dir * (lat || 2.1), pace, dir);
        SH.train.reset();
        C.read = () => inp;
        let s1 = 0,
          last = want[0],
          t = 0;
        const seen = [last];
        for (; t < 240; t += 1 / 60) {
          const Q = N.ROAD[C.road];
          if (Q.ramp) keep(0, min(pace, 27), 1);
          else if (C.road === 'bay' && want[1] === 'wangan-out') keep(b.s - slip.z0 > 20 ? -(8.65 + M.edge(slip, b.s, -99)) / 2 : -5.4, b.s > slip.n - 60 ? min(pace, 30) : pace, 1);
          else if (lat) keep(-face() * lat, pace, face());
          else follow(want, pace, side);
          tick();
          if (C.road !== last) (seen.push((last = C.road)), (s1 = b.s));
          if (C.road === want.at(-1) && abs(b.s - s1) > 260) break;
        }
        show(); // what a place needs only goes on to the card when it is drawn
        const good = C.road === want.at(-1) && seen.filter(x => x !== want[0] && x !== want.at(-1)).length === want.length - 2 && (side ? face() === side : face() === dir);
        good ? ok++ : out.push(`  round ${n + 1}, ${want.join(' > ')}: ${seen.join(' > ')}, ended on ${place2()} facing ${face()} after ${f1(t)} s`);
      }
      if (!n) out.push(`  name cards on the way: ${[...C.card.seen].map(d => PL.PLACES[d].name).join(', ')}`);
      const m = mem();
      out.push(
        `  round ${n + 1}: ${ok}/${legs.length} stretches, ${st.swaps - sw} changes of world, ${D.places.stats.built - built} places built, longest building frame ${f1(st.longest)} ms ${st.where || ''}; ${m.textures} textures, ${m.geometries} geometries, ${m.programs} programs [${m.places}]`,
      );
      // whose they are: of a place that is always there, of a far one that still stands, or of none (cars, sky, lights: all else)
      const whose = new Map();
      for (const p of PL.PLACES) D.world[p.di]?.group?.traverse(o => [o.geometry, ...(o.userData.lod || [])].forEach(g => g && whose.set(g, p.keep ? 'city' : 'far')));
      const count = { city: 0, far: 0, none: 0 },
        late = {};
      for (const [g, [q, what]] of alive) {
        const w = whose.get(g) || 'none';
        count[w]++;
        if (n && q === round && w === 'none') late[what] = (late[what] || 0) + 1;
      }
      out.push(`    on the card since this began: ${count.city} of the city, ${count.far} of far places that stand, ${count.none} of none${Object.keys(late).length ? '; of none and new in this round: ' + JSON.stringify(late) : ''}`);
    }
  }
  out.push(sum(), ...notes);
}

if (part === 'shots' && (!only || only.includes('map'))) {
  // the full map, with the car on the coast and its way over the mountain to the lake
  seat('shonan', 3900, -2.1, 12, 1);
  all();
  out.push('map: ' + JSON.stringify(N.route({ road: 'shonan', s: 3900, dir: 1 }, { road: 'tama', s: 7000 }).legs.map(l => l.road)));
  const g = D.menu().gps;
  g.setTarget({ road: 'tama', s: 7000, name: 'Lake road' });
  D.menu().open('map');
  for (let i = 0; i < 20; i++) (g.update(0.1, { road: C.road, s: b.s, lat: b.lat, psi: b.psi, speed: 12 }), await new Promise(q => setTimeout(q, 50)));
  await photo('map');
}
if (part === 'shots') {
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#menus, #menus *, #more, #stage .notice, #stage .notice * { visibility: hidden !important; }' })); // the place alone, no cards
  const list = [
    // name, road, s, lat, facing, camera, eye: [metres on, across, over the road, and where it looks] on that road
    ['c01-from-wangan', 'shonan', A.at - 62, -2.1, 1, 'chase'],
    ['c02-from-island', 'shonan', A.at + 62, 2.1, -1, 'chase'],
    ['c03-in', 'skyline', A.s(20), -2.1, 1, 'chase'],
    ['c04-tunnel', 'skyline', A.s(A.out - 44), -2.1, 1, 'chase'],
    ['c05-out-of-it', 'skyline', A.s(A.out + 16), 2.1, -1, 'chase'],
    ['c06-down', 'skyline', A.s(62), 2.1, -1, 'chase'],
    ['c07-crossing', 'skyline', A.s(24), 2.1, -1, 'chase', null, 'train'],
    ['c08-above', 'shonan', A.at - 60, -2.1, 1, 'chase', [-10, -34, 26, 62, 40, 2]],
    ['c09-side', 'shonan', A.at - 50, -2.1, 1, 'chase', [26, -9, 3.4, 54, 26, 2], 'train'],
    ['c10-board', 'shonan', A.at - 150, -2.1, 1, 'chase'],
    ['c11-inside', 'skyline', A.s(A.out + 90), -2.1, 1, 'chase'],
    ['c13-change', 'skyline', A.s(A.out + 146), -2.1, 1, 'chase'],
    ['c12-knoll', 'shonan', A.at - 60, -2.1, 1, 'chase', [0, 40, 24, 62, 120, 8]],
    ['m01-from-tama', 'kurokami', B.at - 62, -2.1, 1, 'chase'],
    ['m02-from-summit', 'kurokami', B.at + 62, 2.1, -1, 'chase'],
    ['m03-in', 'shonan-way', B.s(20), 2.1, -1, 'chase'],
    ['m04-tunnel', 'shonan-way', B.s(B.out - 40), 2.1, -1, 'chase'],
    ['m05-out-of-it', 'shonan-way', B.s(B.out + 16), -2.1, 1, 'chase'],
    ['m06-down', 'shonan-way', B.s(56), -2.1, 1, 'chase'],
    ['m07-corner', 'shonan-way', B.s(26), -2.1, 1, 'chase'],
    ['m08-above', 'kurokami', B.at - 60, -2.1, 1, 'chase', [0, 30, 24, 62, -46, 0]],
    ['m09-board', 'kurokami', B.at - 150, -2.1, 1, 'chase'],
    ['m11-change', 'shonan-way', B.s(B.out + 146), 2.1, -1, 'chase'],
    ['m12-turn', 'shonan-way', B.s(14), -2.1, 1, 'chase'],
    ['m10-inside', 'shonan-way', B.s(B.out + 90), 2.1, -1, 'chase'],
  ];
  C.traffic = () => SH.road.tick(C, 1 / 60);
  for (const [name, road, s, lat, dir, cm, eye, what] of list) {
    if (only && !only.some(o => name.startsWith(o))) continue;
    seat(road, s, lat, 12, dir);
    all();
    b.place(s, lat, 12, dir > 0 ? 0 : PI);
    D.cutTo(cm);
    C.read = () => inp;
    SH.train.reset();
    K.crossing.lit = K.crossing.down = 0;
    if (what === 'train') {
      C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1 });
      SH.train.call(1);
      SH.train.u = K.U0 - 260;
      for (let i = 0; i < 6000 && SH.train.on && SH.train.u < K.U0 + 14; i++) (b.place(s, lat, 0, dir > 0 ? 0 : PI), (st.set = 1), tick());
    } else for (let i = 0; i < 60; i++) (b.place(s, lat, 12, dir > 0 ? 0 : PI), (st.set = 1), tick());
    if (eye) {
      const P = N.ROAD[road].path,
        at = (d, a, y) => {
          const p = P.pos(s + d, 0, y),
            q = P.at(s + d).a;
          return new THREE_.THREE.Vector3(p.x + cos(q) * a, p.y, p.z + sin(q) * a);
        },
        view = [at(...eye.slice(0, 3)), at(...eye.slice(3)), 50, 0];
      C.takedown.film = () => view.map(v => v.clone?.() ?? v);
    } else C.takedown.film = null;
    rig.snap = true;
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    r.info.reset();
    D.frame(0.016, false);
    const q = [r.info.render.calls, Math.round(r.info.render.triangles / 1000)];
    await photo(name); // the page itself, at its full size
    out.push(`${name}: ${C.road} ${f1(b.s)}, ${q[0]} calls, ${q[1]}k`);
  }
  out.push(...notes);
}
return out.join('\n');
