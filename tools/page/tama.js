// PORT=8123 node tools/page.mjs OUT page/tama.js PART=way|drive|memory|crossing|events|shots [SPEED=16] [TIMES=5] [ONLY=] [SEED=1]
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
/** One step of the game, measured */
function tick(dt = 1 / 60) {
  const a = place(),
    ra = rig.pos.clone(),
    la = b.lat,
    t0 = performance.now();
  D.places.tend(dt); // what a frame does
  const ms = performance.now() - t0;
  if (D.places.busy && ms > st.longest) ((st.longest = ms), (st.where = `at ${C.road} ${f1(b.s)} with ${D.world[FAR]?.built || 0} parts built`));
  if (ms > 30) note(`a frame of ${f1(ms)} ms at ${C.road} ${f1(b.s)}, ${D.world[FAR]?.built || 0} parts built`);
  S.t += dt;
  C.update(dt);
  const c = place(),
    v = Math.max(b.speed, 1) * dt * 1.6 + 0.3;
  D.pose(dt);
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
    if (q > v * 1.6 + 1.2) (st.cam++, note(`camera ${q.toFixed(2)} on ${c.road} s ${f1(b.s)} v ${b.speed.toFixed(0)}`));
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
    steer: clamp(-e * 2.6 + (lat - b.lat) * face * clamp(9 / Math.max(b.speed, 8), 0.12, 0.5) + c * face * (18 + b.speed * 0.9), -1, 1),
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
      come = 1e3;
    for (const t of D.traffic()) {
      if (!t.on) continue;
      const d = (t.s - b.s) * dir - (t.len + b.length) / 2;
      if (d < -8) continue;
      if (Math.sign(t.lat) === Math.sign(own) && Math.abs(t.lat) > 0.6) d < g && ((g = d), (v = t.v * dir));
      else if (d < come) come = d;
    }
    const closing = Math.max(0, b.speed - v),
      need = (g + 24) / Math.max(4, v0 - v) + 1.5;
    if (side < 0 && g < 40 && v < v0 - 4 && come > need * (b.speed + 24) + 60 && Math.abs(C.path.curve(b.s + dir * 60)) < 0.006) side = 1;
    if (side > 0 && (g > 40 || g < -7 || come < 40)) side = -1;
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

if (part === 'shots') {
  const list = [
    ['01-arrival', 13190, 2.1, -1, 'chase'],
    ['02-fields', 12560, 2.1, -1, 'chase'],
    ['03-vending', 12040, 2.1, -1, 'chase'],
    ['04-grove', 12385, 2.1, -1, 'hood'],
    ['05-crossing', 11192, 2.1, -1, 'chase', 'train'],
    ['25-stopped', 11161.2, 2.1, -1, 'chase', 'train'],
    ['26-dam', 8640, 2.1, -1, 'hood'],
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
    await snap(name);
    out.push(`${name}: ${f1(b.s)}, traffic ${D.traffic().filter(t => t.on).length}, ${q[0]} calls, ${q[1]}k`);
  }
}
out.push(`steps ${st.steps}, bad ${st.bad}, longest building frame ${f1(st.longest)} ms ${st.where || ''}`);
return [...out, ...notes].join('\n');
