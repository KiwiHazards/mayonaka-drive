// TRACE=1 PORT=8123 W=480 H=270 node tools/page.mjs OUT page/frames.js LEGS=all TIMES=3 PACE=task SPEED=40 HEAPS=1
// (give every argument; about 4 minutes a round for all). What stops the game while it drives from one place of the big map to the next. Each stretch is driven
// through its change of world, TIMES times: the longest frame in script and what was done in it (building a place, the campaign,
// the picture), what a frame leaves to be cleared up, and whether the place stood in time. With TRACE=1 tools/page.mjs adds the
// collections of the browser on each stretch: how many, how long, how much, and what they spent their time on.
// LEGS: names joined with "+" (chuo+tama), or all. SPEED: metres a second where the road allows it.
// PACE=none: everything in one go, as the other page tests do: the browser never gets a moment for itself. task: it gets one after
// every frame, as in the game. draw: each frame is drawn as well. real: a frame every 16.7 ms, as in the game, nothing drawn.
// HEAPS=1: a table of what was thrown away in each kind of work. A collection inside a frame makes that frame's number too small.
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  K = await import('/js/skyline.js'),
  SH = await import('/js/shonan.js'),
  DK = await import('/js/daikoku.js'),
  M = await import('/js/ramps.js');
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const legs = 'LEGS'.split('+'),
  times = +'TIMES' || 3,
  pace = 'PACE',
  fast = +'SPEED' || 40,
  heaps = +'HEAPS',
  out = [],
  { E } = C,
  { rig } = E,
  { abs, sign, min, max, cos, sin, sqrt, PI } = Math,
  clamp = (x, a, c) => max(a, min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1),
  A = K.SEASIDE,
  B = K.SNOWSIDE,
  LAKE = PL.WAYS.find(w => w.id === 'kurokami-way').road,
  slip = N.RAMPS.find(x => x.id === 'wangan-out') || N.RAMPS.find(x => x.far && x.exit && x.other.ring === 'wangan'),
  shib = N.RAMPS.find(x => x.id === 'shibuya-out'),
  asak = N.RAMPS.find(x => x.id === 'asakusa-in'),
  D1 = DK.SLIPS[0];
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.chapter = () => 5; // every chapter open
C.career.pickStarter('tsubame');
C.career.owns('gekko') || C.career.addCar('gekko');
C.career.state.current = 'gekko';
C.save = () => {};
// as a player starts it: with everything that is built, warmed up and let go of behind the loading screen (js/main.js buildCampaign)
for (const di of [0, 1, 2]) D.enter(di); // ?dev leaves the districts of the ring until somebody goes there, the game does not
await D.startCampaign();
E.pop = () => {};
C.roam();
// the driver does not look out for others: nobody else is on the road
C.traffic = () => SH.road.tick(C, 1 / 60);
C.ramps.traffic = () => {};
const b = C.body,
  inp = C.inp,
  face = () => (cos(b.psi) < 0 ? -1 : 1);
C.read = () => inp;

/** Hold a place across the road and a speed, facing dir, no faster than the bends ahead allow */
function keep(lat, speed, dir, grip = 6) {
  const f = face(),
    e = wrap(b.psi - (f > 0 ? 0 : PI)),
    c = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  let v = speed;
  if (N.ROAD[C.road].far)
    for (let d = 0; d < 150; d += 6) v = min(v, sqrt(grip / max(abs(C.path.curve(clamp(b.s + dir * d, 1, C.path.len - 1))), 1e-4) + 10 * d));
  inp.steer = clamp((clamp((lat - b.lat) * f * 0.09, -0.13, 0.13) - e) * clamp(60 / max(b.speed, 10), 1.4, 4) + c * f * (18 + b.speed * 0.9), -1, 1);
  inp.gas = b.speed < v ? 1 : 0;
  inp.brake = b.speed > v + 1 ? clamp((b.speed - v) / 4, 0.2, 1) : 0;
  inp.hand = inp.nos = 0;
  if (f !== dir) inp.steer = 1;
}
/** Steer for a place in the world, no faster than v */
function aim(p, v) {
  const m = C.path.pos(b.s, b.lat),
    e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - C.path.at(b.s).a - b.psi);
  Object.assign(inp, { steer: clamp(e * 2.2 - b.r * 0.05, -1, 1), gas: b.speed < v ? 1 : 0, brake: b.speed > v + 1 ? 1 : 0, hand: 0, nos: 0 });
}
/** Over the side roads (js/turnoff.js) the way `want` leads, turning to `side` at the end */
function follow(want, side) {
  const f = face(),
    next = want[want.indexOf(C.road) + 1];
  for (const [W, id] of [
    [A, 'skyline'],
    [B, 'shonan-way'],
    [LAKE, 'kurokami-way'],
  ]) {
    if (C.road === W.main && next === id) {
      const dir = sign(W.at - b.s) || f,
        left = (W.at - b.s) * dir;
      if (left > 19) return keep(-dir * 2.1, min(fast, sqrt(80 + 9 * (left - 19))), dir);
      return aim(W.place(left > 9 ? 9 : 24, -2.1), min(fast, 9));
    }
    if (C.road === id && next === W.main && W.metres(b.s) < 40) {
      const d = W.metres(b.s),
        q = W.flip ? 1 : -1;
      if (d > 22) return keep(q * -2.1, min(fast, sqrt(64 + 9 * (d - 22))), q);
      return aim(N.ROAD[W.main].path.pos(W.at + side * (d > 11 ? 9 : 20), -side * 2.1), min(fast, 8.5));
    }
    if (C.road === W.main && abs(b.s - W.at) < 60) {
      if (abs(wrap(b.psi - (side > 0 ? 0 : PI))) > 0.35) return aim(N.ROAD[W.main].path.pos(b.s + side * 13, -side * 2.1), min(fast, 9));
      return keep(-side * 2.1, fast, side);
    }
  }
  keep(-f * (N.ROAD[C.road].far?.narrow || !N.ROAD[C.road].far ? 2.1 : N.ROAD[C.road].lane || 5.4), fast, f);
}
/** The lane that leaves a ring road for a slip road, and the slip road itself */
const leave = X => () => {
  if (N.ROAD[C.road].ramp) keep(0, min(fast, 26), 1);
  else if (C.road === X.ring) keep(b.s - X.z0 > 20 ? -(8.65 + M.edge(X, b.s, -99)) / 2 : -5.4, b.s > X.n - 80 - max(0, fast - 40) * 9 ? min(fast, 26) : fast, 1);
  else keep(-5.4, fast, 1);
};
/** Down to Daikoku pier and back on to the Wangan, as in tools/page/daikoku.js */
function pier() {
  const Q = N.ROAD[C.road],
    home = C.road === 'wangan' && cos(b.psi) < 0,
    lat = C.road === 'daikoku' || Q.ramp ? 0 : home ? 8.7 : b.s < D1.real.zone[0] + 20 ? -8.7 : -DK.edgeAt(DK.laneAt(b.s), b.s) + 1.9;
  keep(lat, Q.ramp ? 22 : C.road === 'daikoku' ? 24 : min(fast, 34), home ? -1 : 1, Q.ramp || C.road === 'daikoku' ? 4.6 : 7);
}
// name: the roads in order, where the car is put down on the first, facing, its lane (0: as `follow` says), facing at the end
const STRETCH = {
  wangan: [['bay', 'wangan-out', 'wangan-in', 'wangan'], slip.at - 420, 1, leave(slip)],
  shonan: [['wangan', 'shonan'], N.ROAD.wangan.len - 1400, 1, 5.4],
  mountain: [['shonan', 'skyline', 'shonan-way', 'kurokami'], A.at - 900, 1, 0, -1],
  lake: [['kurokami', 'kurokami-way', 'tama'], 1300, -1, 0, 1],
  'tama-chuo': [['tama', 'chuodo'], N.ROAD.tama.len - 1300, 1, 2.1],
  'chuo-home': [['chuodo', 'shinjuku'], N.ROAD.chuodo.len - 1300, 1, 2.1],
  shibuya: [['shinjuku', 'shibuya-out', 'shibuya-in', 'shibuya'], shib.at - 900, 1, leave(shib)],
  asakusa: [['harumi', 'asakusa-in-c', 'asakusa-in-h', 'asakusa'], 120, 1, () => (N.ROAD[C.road].ramp ? keep(0, min(fast, 20), 1) : keep(-2.1, C.road === 'harumi' ? min(fast, 14 + max(0, 640 - b.s) * 0.1) : fast, 1))],
  'asakusa-home': [['asakusa', 'bay'], N.ROAD.asakusa.len - 1300, 1, -2.1],
  'shibuya-home': [['shibuya', 'roppongi'], 1300, -1, 2.1],
  bay: [['roppongi', 'bay'], 900, -1, 2.1],
  'bay-shinjuku': [['bay', 'shinjuku'], 1300, -1, 2.1],
  chuo: [['shinjuku', 'chuodo'], 1500, -1, 5.4],
  tama: [['chuodo', 'tama'], 1500, -1, 2.1],
  'lake-up': [['tama', 'kurokami-way', 'kurokami'], LAKE.at + 900, -1, 0, 1],
  coast: [['kurokami', 'shonan-way', 'skyline', 'shonan'], B.at - 900, 1, 0, -1],
  'coast-wangan': [['shonan', 'wangan'], 1300, -1, 2.1],
  'wangan-home': [['wangan', 'bay'], 1500, -1, 2.1],
  pier: [['wangan', 'daikoku-off', 'daikoku-down', 'daikoku'], D1.real.n - 1500, 1, pier],
  'pier-back': [['daikoku', 'daikoku-up', 'daikoku-on', 'wangan'], 1500, 1, pier],
};

// a car that goes over into a place that does not stand yet has it built at once: how many pieces were missing then
const late = { n: 0 },
  build = D.places.build;
D.places.build = di => {
  const j = D.places.jobs[di],
    was = j?.steps || 0,
    there = !!D.world[di];
  const w = build.call(D.places, di);
  if (!there) late.n += D.places.jobs[di].steps - was;
  return w;
};
const heap = () => performance.memory.usedJSHeapSize,
  chan = new MessageChannel(),
  rest = () => new Promise(q => ((chan.port1.onmessage = q), chan.port2.postMessage(0))),
  KINDS = ['building', 'campaign', 'pose', 'picture'],
  st = {};
/** One frame, its parts timed and weighed */
async function tick() {
  const t0 = performance.now(),
    parts = [0, 0, 0, 0];
  let t = t0,
    m = heaps ? heap() : 0;
  const mark = k => {
    const q = performance.now();
    parts[k] = q - t;
    if (heaps) {
      const h = heap();
      if (h > m) st.bytes[k] += h - m;
      else if (h < m) st.cleared++;
      m = heap();
    }
    t = performance.now();
  };
  const busy = D.places.busy;
  D.places.tend(1 / 60);
  mark(0);
  S.t += 1 / 60;
  C.update(1 / 60);
  mark(1);
  D.pose(1 / 60);
  mark(2);
  if (pace === 'draw') {
    D.frame(0.0001, false);
    mark(3);
  }
  const ms = performance.now() - t0;
  st.frames++;
  if (busy) st.busy++;
  st.all.push(ms);
  if (ms > st.longest) Object.assign(st, { longest: ms, parts, where: `${C.road} ${Math.round(b.s)}` });
  if (parts[0] > st.build) st.build = parts[0];
  if (ms > 50) st.over++;
  if (pace !== 'none') {
    await rest();
    if (pace === 'real') while (performance.now() - t0 < 16.7) await new Promise(q => setTimeout(q, 16.7 - (performance.now() - t0)));
  }
}
const names = Object.keys(STRETCH).filter(n => legs[0] === 'all' || legs.includes(n)),
  rows = new Map();
for (let n = 0; n < times; n++)
  for (const name of names) {
    const [want, s0, dir, lane, side] = STRETCH[name];
    if (D.world[N.ROAD[want.at(-1)].di]?.far && name !== 'pier-back') D.places.drop(N.ROAD[want.at(-1)].di);
    C.put(N.ROAD[want[0]].di, s0, -dir * (typeof lane === 'number' && lane ? abs(lane) : 2.1), 5, want[0]);
    b.place(s0, typeof lane === 'number' && lane ? -dir * lane : typeof lane === 'function' ? (want[0] === 'wangan' ? -8.7 : want[0] === 'daikoku' ? 0 : -5.4) : -dir * 2.1, fast, dir > 0 ? 0 : PI);
    rig.snap = true;
    for (let i = 0; i < 30000 && D.places.busy; i++) (D.places.tend(1 / 60), i % 20 || (await rest())); // what the first place still lacks
    b.place(s0, b.lat, min(fast, N.ROAD[want[0]].far?.narrow || want[0] === 'daikoku' ? 20 : fast), dir > 0 ? 0 : PI);
    SH.train.reset();
    Object.assign(st, { frames: 0, busy: 0, longest: 0, build: 0, over: 0, cleared: 0, bytes: [0, 0, 0, 0], all: [], parts: [], where: '' });
    late.n = 0;
    const seen = [want[0]],
      built = D.places.stats.built,
      dropped = D.places.stats.dropped;
    let s1 = 0,
      short = '';
    if (pace !== 'none') await new Promise(q => setTimeout(q, 60));
    performance.mark(`leg ${name}`);
    for (let t = 0; t < 200; t += 1 / 60) {
      if (typeof lane === 'function') lane();
      else if (lane) keep(-face() * lane, fast, face());
      else follow(want, side);
      await tick();
      if (C.road !== seen.at(-1)) {
        if (D.world[S.di]?.far && D.places.jobs[S.di] && !D.places.jobs[S.di].done && N.ROAD[C.road].di !== N.ROAD[seen.at(-1)].di) short = ', still being built when the car came';
        seen.push(C.road);
        s1 = b.s;
      }
      if (C.road === want.at(-1) && abs(b.s - s1) > 500) break;
    }
    performance.mark('leg-end');
    const sorted = st.all.sort((x, y) => x - y),
      good = C.road === want.at(-1) ? '' : ` ENDED ON ${C.road} ${f1(b.s)}`,
      mb = st.bytes.map(x => x / 1048576);
    rows.set(name, [
      ...(rows.get(name) || []),
      `${st.frames} frames, ${st.busy} building; longest ${f1(st.longest)} ms at ${st.where} (${st.parts.map((x, i) => `${KINDS[i]} ${f1(x)}`).slice(0, pace === 'draw' ? 4 : 3).join(', ')}), 99 in 100 under ${f1(sorted[Math.floor(sorted.length * 0.99)])}, ${st.over} over 50; longest building ${f1(st.build)}; places ${D.places.stats.built - built} up ${D.places.stats.dropped - dropped} down${late.n ? `, ${late.n} PIECES MISSING at the change` : ''}${short}${heaps ? `; left to clear ${mb.map((x, i) => `${KINDS[i]} ${f1(x)}`).slice(0, pace === 'draw' ? 4 : 3).join(', ')} MB` : ''}${good}`,
    ]);
  }
for (const [name, l] of rows) out.push(`${name}: ${STRETCH[name][0].join(' > ')}`, ...l.map(x => '  ' + x));
return out.join('\n');
