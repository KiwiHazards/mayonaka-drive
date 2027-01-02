// PORT=8123 node tools/page.mjs OUT page/wangan.js PART=way|drive|fast|memory|events|shots [SPEED=60] [TIMES=5] [SEED=1]
// The Wangan line (di 7). way: out by the slip road on Odaiba and back by the tunnel, each lane, every step measured: bad
// values, outside the road, a break in place, heading, height or camera. drive: from the bay to the far end and back in
// traffic at SPEED: bad values, leaving the road, hits, cars in one another, draw calls and triangles every 400 m (limits 550
// and 1.1 M), the longest frame of building. fast: the same flat out in the fastest car. memory: in and out TIMES times,
// what is on the graphics card after the first and the last. events: the three speed traps and the two events, driven.
// shots: stills (W, H from the environment; ONLY=03-toll,06-tube for some of them).
const N = await import('/js/net.js'),
  M = await import('/js/ramps.js'),
  PL = await import('/js/places.js'),
  WG = await import('/js/wangan.js'),
  CA = await import('/js/career.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 60,
  times = +'TIMES' || 5,
  FAR = WG.WANGAN,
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
  END = WG.PLACE.shut, // the driver turns round here, where in an event the blocks stand; the road goes on to the coast (page/shonan.js)
  R = N.ROAD.wangan,
  A = N.RAMPS.find(x => x.id === 'wangan-out'),
  B = N.RAMPS.find(x => x.id === 'wangan-in'),
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
const st = { steps: 0, bad: 0, outside: 0, worst: 0, jump: 0, head: 0, high: 0, cam: 0, swaps: 0, hits: 0, most: 0, overlap: 0, longest: 0, tends: 0, wide: 0, stuck: 0, down: 0, slip: new Set() },
  notes = [],
  note = t => notes.length < 14 && notes.push('  ' + t);
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) (st.hits++, note(`hit at ${C.road} ${b.s.toFixed(0)} lat ${f1(b.lat)} speed ${b.speed.toFixed(0)} side ${s} ${w || ''}`));
  crash(v, s, w, z);
};
const place = () => {
  const p = C.path.pos(b.s, b.lat);
  return { x: p.x, y: p.y, z: p.z, h: C.path.at(b.s).a + b.psi, di: S.di, road: C.road };
};
const DK = await import('/js/daikoku.js');
/** The left edge where the lane to Daikoku pier opens, or null: before its tip it is road in an event too, shut by blocks there */
const pier = (s, lat) => {
  const X = lat < 0 && DK.laneAt(s);
  return X && !X.fr.flip && s < X.real.n ? DK.edgeAt(X, s) : null;
};
/** How far the car stands over the edge of what can be driven on, metres */
function over() {
  const Q = N.ROAD[C.road],
    X = Q.ring ? A : Q.far ? B : null,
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
      else if (Q.far) o = Math.max(o, lat - far.half(s, 1), -lat - (near ? M.edge(X, s, b.lat) : pier(s, lat) ?? far.half(s, -1)), far.from - s, s - far.len);
      else if (Q.ring) o = Math.max(o, lat - 8.15, -lat - (near ? M.edge(X, s, b.lat) : 8.15));
    }
  return o;
}
const u = () => (N.ROAD[C.road].ramp ? N.ROAD[C.road].u0 + b.s : null);
/** One step of the game, measured */
function tick(dt = 1 / 60) {
  const a = place(),
    ua = u(),
    ra = rig.pos.clone(),
    la = b.lat,
    had = !!D.world[FAR],
    t0 = performance.now();
  D.places.tend(dt); // what a frame does
  const ms = performance.now() - t0;
  if (D.places.busy || ms > 0.5) (ms > st.longest && (st.where = `at ${C.road} ${f1(b.s)} with ${D.world[FAR]?.built || 0} parts built`), (st.longest = Math.max(st.longest, ms)), st.tends++);
  if (had && !D.world[FAR]) st.down = Math.max(st.down, ms); // the frame that takes it down
  else if (ms > 20) note(`a frame of ${f1(ms)} ms at ${C.road} ${f1(b.s)}, built ${D.world[FAR]?.built || 0} parts`);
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
    // the covered bend leaves the car where it is on the slip road; a tunnel leaves it where it is across the road
    if (ua !== null && ub !== null ? Math.abs(ua - ub) > v || Math.abs(la - b.lat) > v : Math.abs(la - b.lat) > v) (st.jump++, note(`jump over the change ${a.road} > ${c.road}`));
  }
  if (S.di === FAR && !N.ROAD[C.road].ramp) {
    const T = D.traffic().filter(t => t.on);
    st.most = Math.max(st.most, T.length);
    for (const [i, t] of T.entries()) {
      if (![t.s, t.lat, t.v].every(Number.isFinite)) st.bad++;
      // (where the third lane has just begun or is about to end a lorry is on its way over: counted between the two)
      if (t.len > 6 && t.s > 1300 && t.s < END - 600 && Math.abs(Math.abs(t.lat) - (2.1 + 3.3 * (far.lanes(t.s) - 1))) > 1.2 && !(t.stun > 0 || t.spin)) {
        if (!(st.wide % 150)) note(`lorry at ${t.s.toFixed(0)} lat ${f1(t.lat)} (lanes ${far.lanes(t.s)})`);
        st.wide++;
      }
      for (const o2 of T.slice(i + 1))
        if (Math.abs(t.s - o2.s) < (t.len + o2.len) / 2 - 0.4 && Math.abs(t.lat - o2.lat) < 1.3) {
          if (t.stun > 0 || o2.stun > 0 || t.spin || o2.spin) continue; // somebody the driver has just hit
          if (st.overlap++ % 200 === 0) note(`overlap at ${t.s.toFixed(0)}: lat ${f1(t.lat)} ${f1(o2.lat)} dir ${t.dir} ${o2.dir} v ${t.v.toFixed(0)} ${o2.v.toFixed(0)}`);
        }
    }
    // the slip road's own cars: seen out here, and never in one of the road's
    for (const c of C.ramps.cars) if (c.X === B) st.slip.add(c.t);
    for (const k of C.ramps.kerb())
      for (const t of T) if (Math.abs(t.s - k.s) < (t.len + k.len) / 2 - 0.4 && Math.abs(t.lat - k.lat) < 1.3 && st.overlap++ % 200 === 0) note(`a slip road car in another at ${k.s.toFixed(0)} lat ${f1(k.lat)}`);
  }
}
/** Hold a place across the road and a speed, facing dir */
function keep(lat, speed, dir) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    k = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  Object.assign(inp, {
    steer: clamp(-e * 2.6 + (lat - b.lat) * face * 0.22 + k * face * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < speed ? 1 : 0,
    brake: b.speed > speed + 1.5 ? 1 : 0,
    hand: 0,
    nos: 0,
  });
  if (face !== dir) inp.steer = 1;
}
/** A driver who keeps a lane, goes round slower cars and holds v0 (as in page/far.js); flat: all the gas there is.
 *  He brakes for whoever is ahead of where he is, not only of where he means to be, and backs off a wall he has stopped against. */
function drive(dir, v0, flat) {
  let lane = 1,
    still = 0;
  const face = dir > 0 ? 0 : Math.PI;
  C.read = () => {
    const n = Math.min(far.lanes(b.s), far.lanes(b.s + dir * b.speed * 5)), // out of a lane that ends in good time
      at = i => -dir * (2.1 + 3.3 * i),
      ahead = (lat, wide) => {
        let g = 999,
          v = v0;
        for (const t of D.traffic()) {
          if (!t.on || Math.abs(t.lat - lat) > wide) continue;
          const d = (t.s - b.s) * dir - (t.len + b.length) / 2;
          if (d > -6 && d < g) ((g = d), (v = t.v * dir));
        }
        return [g, v];
      },
      gap = i => ahead(at(i), 2.3);
    lane = Math.min(lane, n - 1);
    let [g, v] = gap(lane);
    const look = 160 + b.speed * 5;
    for (let i = 0; i < n; i++) if (Math.abs(i - lane) === 1 && g < look && gap(i)[0] > g + 60 + b.speed && Math.abs(at(lane) - b.lat) < 0.8) ((lane = i), ([g, v] = gap(i)));
    const [g2, v2] = ahead(b.lat, 2.0); // and whoever he has not yet got out from behind
    if (g2 < g) ((g = g2), (v = v2));
    const e = wrap(b.psi - face),
      closing = Math.max(0, b.speed - v),
      speed = g < 30 + (closing * closing) / 12 ? Math.min(v0, Math.max(0, v + (g - 14) * 0.6)) : v0,
      // the road ends in a wall at both ends
      stop = Math.sqrt(Math.max(0, 2 * 7 * (dir < 0 ? b.s - far.from - 14 : END - b.s - 14))),
      back = dir < 0 && S.di === FAR && b.s < 900 ? 40 : 999, // nobody takes the tunnel home at 300
      aim = Math.min(speed, S.di === FAR ? stop : 999, back);
    // stopped against something with room ahead: as a player would, back to the middle of a lane
    still = b.speed < 0.5 && aim > 5 && C.mode !== 'grid' ? still + 1 : 0; // (not while the lights count down)
    if (still > 120) {
      st.stuck++;
      note(`stood still at ${C.road} ${f1(b.s)} lat ${f1(b.lat)}: set back`);
      b.place(b.s - dir * 10, at(lane), 0, face);
      st.set = 1;
      still = 0;
    }
    return Object.assign(inp, {
      steer: clamp(-e * 2.5 + clamp((at(lane) - b.lat) * clamp(10 / Math.max(b.speed, 1), 0.06, 0.25), -0.5, 0.5) * dir + C.path.curve(b.s) * dir * 40, -1, 1), // the faster, the gentler across
      gas: b.speed < aim ? (flat ? 1 : 0.9) : 0,
      brake: b.speed > aim + 2 ? Math.min(1, (b.speed - aim) / 6) : 0,
      hand: 0,
      nos: flat && b.speed < aim ? 1 : 0,
    });
  };
}
const until = (f, most = 400) => {
    let t = 0;
    while (!f() && t < most) {
      for (let i = 0; i < 30; i++) tick();
      t += 0.5;
    }
    return t;
  },
  seat = (road, s, lat, v, dir) => {
    C.put(N.ROAD[road].di, s, lat, 5, road);
    b.place(s, lat, v, dir > 0 ? 0 : Math.PI);
    rig.snap = true;
    D.pose(0.016);
  },
  costs = [],
  cost = () => {
    D.frame(0.016, false);
    r.info.reset();
    D.frame(0.016, false);
    costs.push({ s: Math.round(b.s), road: C.road, calls: r.info.render.calls, tris: r.info.render.triangles });
  },
  costLine = name => {
    const worst = [...costs].sort((x, y) => y.calls - x.calls)[0],
      big = [...costs].sort((x, y) => y.tris - x.tris)[0];
    out.push(
      `${name}: ${costs.length} frames counted; most draw calls ${worst.calls} at ${worst.road} ${worst.s} (limit 550); most triangles ${Math.round(big.tris / 1000)}k at ${big.road} ${big.s} (limit 1100k)`,
      '  by place: ' +
        costs
          .filter((_, i) => i % 3 === 0)
          .map(c => `${c.s}:${c.calls}/${Math.round(c.tris / 1000)}k`)
          .join(' '),
    );
    if (worst.calls > 550 || big.tris > 1.1e6) out.push('  OVER THE LIMIT');
  },
  mem = () => {
    const m = D.places.memory();
    return `${m.geometries} geometries, ${m.textures} textures, ${m.programs} programs [${m.places.join(' ')}]`;
  },
  sum = () =>
    `steps ${st.steps}, bad ${st.bad}, outside ${st.outside} (worst ${st.worst.toFixed(2)} m), breaks in place ${st.jump}, heading ${st.head}, height ${st.high}, camera ${st.cam}; changes of world ${st.swaps}`;
/** The middle of the lane that leaves the boulevard */
const lane = () => -(8.15 + 0.5 + M.edge(A, b.s, -99)) / 2;
/** From the boulevard on Odaiba out to the Wangan by the slip road */
function outBy(v, hz = 60, from = A.at - 300) {
  seat('bay', from, -5.4, v, 1);
  const sw = st.swaps;
  C.read = () => inp;
  let t = 0;
  for (; t < 120 && !(C.road === 'wangan' && b.s > 820); t += 1 / hz) {
    const Q = N.ROAD[C.road];
    if (Q.ramp) keep(0, Math.min(v, 27), 1); // the covered bend has a radius of 90 m
    else if (C.road === 'bay') keep(b.s - A.z0 > 20 ? lane() : -5.4, b.s > A.n - 60 ? Math.min(v, 30) : v, 1);
    else keep(-5.4, v, 1);
    tick(1 / hz);
  }
  return { t, ok: C.road === 'wangan' && st.swaps === sw + 1 };
}
/** And home by the tunnel: the inner lane to the bay, the kerb lane into town */
function backBy(lat, v, hz = 60, from = 1100) {
  if (S.di !== FAR) seat('wangan', from, lat, v, -1);
  else b.place(from, lat, v, Math.PI);
  const sw = st.swaps;
  C.read = () => inp;
  let t = 0;
  for (; t < 120 && !(S.di !== FAR && t > 2 && Math.abs(b.s - N.SWAP) > 200); t += 1 / hz) {
    const d = Math.cos(b.psi) < 0 ? -1 : 1;
    keep(S.di === FAR ? lat : b.lat, v, S.di === FAR ? -1 : d);
    tick(1 / hz);
  }
  return { t, road: C.road, ok: st.swaps === sw + 1 };
}

if (part === 'way') {
  C.traffic = C.ramps.traffic = () => {};
  let good = 0,
    runs = 0;
  for (const v of [12, 20, 30, 40])
    for (const hz of [60, 30]) {
      rig.set(runs % 10);
      const o = outBy(v, hz);
      runs++;
      if (o.ok) good++;
      else out.push(`  out at ${v} m/s, ${hz} steps: ended on ${C.road} s ${f1(b.s)} lat ${f1(b.lat)}`);
    }
  out.push(`out by the slip road: ${good}/${runs} runs came out on the Wangan line`, sum());
  good = runs = 0;
  for (const [lat, want] of [
    [2.1, 'bay'],
    [5.4, 'yasukuni'],
  ])
    for (const v of [20, 32, 44])
      for (const hz of [60, 30]) {
        rig.set(runs % 10);
        const o = backBy(lat, v, hz);
        runs++;
        if (o.ok && o.road === want) good++;
        else out.push(`  back at ${v} m/s in lane ${lat}: ended on ${C.road} s ${f1(b.s)} (wanted ${want}), changes ${st.swaps}`);
      }
  out.push(`back by the tunnel: ${good}/${runs} runs came out where their lane leads`, sum());
  // nobody comes in by the tunnel: the bay's and the street's ends lead where they always did
  for (const [road, dir, lat] of [
    ['bay', -1, 5.4],
    ['bay', -1, 2.1],
    ['yasukuni', -1, 5.4],
  ]) {
    seat(road, N.SWAP + 400, lat, 30, dir);
    C.read = () => inp;
    for (let t = 0; t < 60 && C.road === road; t += 1 / 60) (keep(lat, 30, dir), tick());
    out.push(`  ${road}, lane ${lat}, by its start tunnel: to ${C.road}`);
    if (C.road === 'wangan') out.push('  INTO THE WANGAN BY A TUNNEL');
  }
  // in an event the slip road is shut at both ends: driven at its mouth, the car stays on the boulevard
  C.start('clock2');
  for (let i = 0; i < 400 && C.mode !== 'run'; i++) tick();
  b.place(A.z0 - 60, -5.4, 30, 0);
  C.read = () => inp;
  // (as far as 45 m past the tip: the tunnel to the next district begins soon after)
  for (let t = 0; t < 14 && C.road === 'bay' && b.s < A.n + 45; t += 1 / 60) (keep(b.s - A.z0 > 20 ? lane() : -5.4, 30, 1), tick());
  out.push(`in an event, driven at the exit: on ${C.road} at s ${f1(b.s)}, lat ${f1(b.lat)} (the tip is at ${f1(A.n)})`);
  if (C.road !== 'bay') out.push('  THROUGH THE SHUT EXIT');
  C.roam();
  out.push(sum(), ...notes);
}

if (part === 'drive' || part === 'fast') {
  const flat = part === 'fast',
    v0 = flat ? 200 : pace;
  if (flat) {
    // every part, so that it is as fast as the game allows
    const c = C.career.state.cars.gekko;
    c.parts = { ...CA.ALL3 };
    C.fit();
  }
  const before = mem(),
    bay = C.traffic;
  // on from the boulevard, while the road is built a few milliseconds a frame (this driver does not look out for others: alone)
  C.traffic = () => {};
  const o = outBy(40, 60, 900);
  C.traffic = bay;
  out.push(`out in ${f1(o.t)}s: ${o.ok ? 'on the Wangan line' : 'NOT THERE: ' + C.road}`, `  before ${before}`, `  there ${mem()}`, `  building: ${st.tends} frames, longest ${f1(st.longest)} ms; ${JSON.stringify(D.places.stats.last)}`);
  drive(1, v0, flat);
  let top = 0,
    next = 800;
  const t1 = until(() => {
    top = Math.max(top, b.speed);
    if (b.s > next) (cost(), (next += 400));
    return b.s > END - 40 && b.speed < 1.5;
  }, 900);
  out.push(`to the far end in ${t1}s, top ${Math.round(top * 3.6)} km/h, stopped ${f1(END - b.s - b.reach(1, 0))} m before the place of the blocks; most traffic ${st.most}`);
  costLine('towards Yokohama');
  if (D.world[FAR]?.built) out.push(`  parts built ${D.world[FAR].built}`);
  await snap(flat ? 'fast-end' : 'drive-end');
  costs.length = 0;
  b.place(b.s - 12, 2.1, 0, Math.PI);
  drive(-1, v0, flat);
  next = b.s - 400;
  top = 0;
  const t2 = until(() => {
    top = Math.max(top, b.speed);
    if (S.di === FAR && b.s < next) (cost(), (next -= 400));
    return S.di !== FAR;
  }, 900);
  out.push(`back to ${C.road} in ${t2}s, top ${Math.round(top * 3.6)} km/h`);
  costLine('towards Tokyo');
  out.push(sum(), `hits ${st.hits}, set back after standing still ${st.stuck} times, cars in one another ${st.overlap}, lorries out of the kerb lane ${st.wide} steps (from s 1300 to 600 m before the end), slip road cars seen out there ${st.slip.size}`, ...notes);
}

if (part === 'memory') {
  C.traffic = C.ramps.traffic = () => {};
  out.push(`before any: ${mem()}`);
  // every geometry that goes on to the graphics card listens for its own end: so the ones that stay can be named
  const { THREE } = await import('/js/kit.js'),
    alive = new Map(),
    listen = THREE.BufferGeometry.prototype.addEventListener;
  let visit = 0;
  THREE.BufferGeometry.prototype.addEventListener = function (type, f) {
    if (type === 'dispose' && !alive.has(this)) {
      alive.set(this, `visit ${visit}, ${this.attributes.position?.count} points, ${Object.keys(this.attributes).join(' ')}${this.name ? ', ' + this.name : ''}`);
      listen.call(this, 'dispose', () => alive.delete(this));
    }
    return listen.call(this, type, f);
  };
  const seen = [];
  const used = new Map(),
    born = new Map();
  for (let i = 0; i < times; i++) {
    visit = i + 1;
    const o = outBy(45, 60, 1500);
    const t = until(() => D.places.jobs[FAR]?.done, 120);
    D.frame(0.016, false);
    D.frame(0.016, false);
    const inside = mem(),
      built = D.world[FAR]?.built,
      own = new Set();
    D.world[FAR]?.group.traverse(o => {
      if (o.geometry) own.add(o.geometry);
      for (const g of o.userData.lod || []) own.add(g);
    });
    const k = backBy(2.1, 50, 60, 700);
    // past the exit, so that it lies behind
    b.place(A.n + 150, -2.1, 40, 0);
    C.read = () => inp;
    let t2 = 0;
    for (; t2 < 200 && D.world[FAR]; t2 += 1 / 60) (keep(-2.1, 40, 1), tick());
    D.frame(0.016, false);
    seen.push(mem());
    for (const g of own) (used.set(g, (used.get(g) || 0) + 1), born.has(g) || born.set(g, visit));
    out.push(`${i + 1}: ${o.ok ? 'in' : 'NOT IN'} (${built} parts, ${f1(t)}s more; ${inside}); back on ${k.road}; gone ${f1(t2)}s after passing the exit: ${mem()}`);
  }
  out.push(
    `after the first visit: ${seen[0]}`,
    `after the last:        ${seen[seen.length - 1]}`,
    // the first visits also make what the game makes once and keeps (thinner lists of the ring, effects): the second half must be level
    // what the place had and is still on the card: something used again by every later visit is kept on purpose (shared shapes); anything else was left behind
    (() => {
      const stay = [...used.keys()].filter(g => alive.has(g)),
        lost = stay.filter(g => used.get(g) < times - born.get(g) + 1);
      return `of the ${used.size} geometries the place had over ${times} visits, ${stay.length} are still on the card: ${stay.length - lost.length} used again by every visit after their first, ${lost.length} left behind${lost.length ? ' (NOT GIVEN BACK)' : ''}`;
    })(),
    seen.slice(times >> 1).every(m => m === seen[seen.length - 1]) ? `level over the last ${times - (times >> 1)} of ${times} visits` : 'the whole count is not level: see what stayed, below',
    `built ${D.places.stats.built}, dropped ${D.places.stats.dropped}`,
    // (the test draws three frames a visit, so parts of the city are first drawn in later visits: named by where they hang)
    `geometries first drawn after the first visit that are still there: ${
      [...alive]
        .filter(([, v]) => !v.startsWith('visit 1,'))
        .map(([g, v]) => {
          const c = g.boundingSphere,
            near = c ? WG.nearest?.(c.center.x, c.center.z) : null;
          let own = `in no scene${c ? `, ${c.radius.toFixed(1)} m round ${c.center.x.toFixed(0)} ${c.center.y.toFixed(0)} ${c.center.z.toFixed(0)}` : ''}${near ? `, Wangan s ${near.s?.toFixed(0)} lat ${near.lat?.toFixed(1)}` : ''}`;
          D.scene.traverse(o => {
            if (o.geometry !== g && !(o.userData.lod || []).includes(g)) return;
            let top = o;
            while (top.parent && top.parent !== D.scene) top = top.parent;
            const wi = D.world.findIndex(w => w && w.group === top);
            own = wi >= 0 ? `world ${wi}` : `under ${top.name || top.type}${o.name ? ' (' + o.name + ')' : ''}`;
          });
          return `${v}: ${own}`;
        })
        .join('; ') || 'none'
    }`,
    `longest frame of building or taking down ${f1(st.longest)} ms (${st.where}); the frame that takes it down ${f1(st.down)} ms at most; ${JSON.stringify(D.places.stats)}`,
    sum(),
    ...notes,
  );
}

if (part === 'events') {
  // the traps, at a speed that earns the first star
  C.traffic = C.ramps.traffic = () => {};
  const cash0 = C.career.state.cash;
  for (const t of CA.TRAPS.filter(x => x.far)) {
    seat('wangan', t.s - 500, -5.4, 75, 1);
    for (let i = 0; i < 2000 && D.places.busy; i++) D.places.tend(1 / 60);
    b.place(t.s - 500, -5.4, 75, 0);
    C.read = () => inp;
    for (let q = 0; q < 12 && b.s < t.s + 60; q += 1 / 60) (keep(-5.4, 75, 1), tick());
    const got = C.career.state.traps[t.id] || 0;
    out.push(`${t.id} (${t.name}) at s ${t.s}: ${got} km/h kept, stars ${t.stars.filter(v => got >= v).length} of ${t.stars}`);
    if (!got) out.push('  NOT COUNTED');
  }
  out.push(`traps paid ${(C.career.state.cash - cash0).toLocaleString('en')}`, `rewind in free roam out there: "${C.rewind.why()}"`);
  delete C.traffic;
  delete C.ramps.traffic;
  for (const [id, car, v0, flat] of [
    ['wangan1', 'suisei', 66, false],
    ['wangan2', 'gekko', 200, true],
    ['tempesta1', 'tempesta', 66, false], // js/cars/tempesta.js: ends 50 m before the exit to Daikoku
    ['yajiri1', 'yajiri', 80, false],
  ]) {
    const e = CA.EVENTS.find(x => x.id === id);
    C.career.owns(car) || C.career.addCar(car);
    C.career.state.current = car;
    C.fit();
    const st0 = C.career.status(id).status,
      cash = C.career.state.cash;
    seat('bay', 900, -5.4, 0, 1); // from the city, as the menu would
    C.start(id);
    out.push(`${id} "${e.name}" (${st0}), in the ${car}: starts on ${C.road} at ${f1(b.s)}, ${S.di === FAR ? 'out there' : 'NOT THERE'}, parts built ${D.world[FAR]?.built}; par ${C.par.map(f1).join(' / ')} s over ${e.dist} m (gold is ${Math.round((e.dist / C.par[0]) * 3.6)} km/h on average)`);
    let n = 0;
    for (; n < 600 && C.mode !== 'run'; n++) tick();
    const shut = !C.ramps.sets?.[FAR]?.[0]?.open;
    out.push(`  rewind in it: "${C.rewind.why()}"`);
    drive(1, v0, flat);
    let top = 0;
    const t = until(() => ((top = Math.max(top, b.speed)), C.mode !== 'run'), 400);
    const res = C.result || {};
    out.push(
      `  ran ${f1(res.time ?? C.time)}s, top ${Math.round(top * 3.6)} km/h, most traffic ${st.most}, ended ${C.mode} ${res.why || ''} at ${C.road} ${f1(b.s)} (the goal is at ${e.to.s}); built ${D.world[FAR]?.built} parts when it began to move; slip road ${shut ? 'shut' : 'open'}`,
    );
    for (let i = 0; i < 300 && C.mode === 'done'; i++) tick();
    const out_ = C.career.state.done[id];
    out.push(`  medal ${JSON.stringify(out_ ?? null)}, paid ${(C.career.state.cash - cash).toLocaleString('en')} (the card says ${e.reward.cash.toLocaleString('en')}); now ${C.mode} on ${C.road} at ${f1(b.s)}`);
    st.most = 0;
    C.roam();
  }
  out.push(sum(), `hits ${st.hits}, cars in one another ${st.overlap}`, ...notes);
}

if (part === 'shots') {
  const list = [
    ['01-exit', 'bay', 2085, -5.4, 1, 'chase'],
    ['00-boards', 'bay', 1958, -5.4, 1, 'chase'],
    ['02-port', 'wangan', 1420, -5.4, 1, 'chase'],
    ['03-toll', 'wangan', 2262, -5.4, 1, 'chase'],
    ['04-airport', 'wangan', 3560, -5.4, 1, 'chase'],
    ['05-tube-mouth', 'wangan', 5260, -5.4, 1, 'chase'],
    ['06-tube', 'wangan', 5900, -2.1, 1, 'chase'],
    ['07-works', 'wangan', 7380, -2.1, 1, 'chase'],
    ['08-bridge', 'wangan', 9520, -5.4, 1, 'chase'],
    ['09-yokohama', 'wangan', 11500, -2.1, 1, 'hood'],
    ['10-end', 'wangan', 14020, -5.4, 1, 'chase'],
    ['11-home', 'wangan', 10800, 5.4, -1, 'chase'],
    ['12-works-back', 'wangan', 8350, 5.4, -1, 'hood'],
    ['13-airfield', 'wangan', 3250, -8.7, 1, 'chase'],
    ['15-daikoku', 'wangan', 12800, -8.7, 1, 'chase'],
    ['16-hills', 'wangan', 13550, -5.4, 1, 'chase'],
    ['17-toll-back', 'wangan', 2420, 5.4, -1, 'chase'],
    ['18-ships', 'wangan', 950, -5.4, 1, 'hood'],
    ['19-shut', 'wangan', 14020, -5.4, 1, 'chase'], // as it is in an event
  ];
  const few = 'ONLY'.length > 4 ? 'ONLY'.split(',') : null; // ONLY=03-toll,06-tube
  for (const [name, road, s, lat, dir, cam] of list) {
    if (few && !few.includes(name)) continue;
    seat(road, s, lat, 40, dir);
    for (let i = 0; i < 6000 && D.places.busy; i++) D.places.tend(1 / 60);
    b.place(s, lat, 40, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    rig.snap = true;
    C.read = () => inp;
    if (/air/.test(name)) S.t = name === '04-airport' ? 51.5 : 43.5; // with a plane on its way in over the road, and one just down
    for (let i = 0; i < 90; i++) (keep(lat, 40, dir), tick());
    const ways = N.streets.ramps;
    if (name === '19-shut') N.streets.ramps = false;
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    await snap(name);
    N.streets.ramps = ways;
    out.push(`${name}: ${C.road} ${f1(b.s)}, traffic ${D.traffic().filter(t => t.on).length}`);
  }
}
return out.join('\n');
