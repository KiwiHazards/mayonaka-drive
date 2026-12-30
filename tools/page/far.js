// PORT=8123 node tools/page.mjs OUT page/far.js PART=drive|memory|shots [SPEED=60] [TIMES=10] [SEED=1]
// A place of the big map (the Chuo Expressway, di 6). drive: out of Shinjuku by the west tunnel while it is built a few
// milliseconds a frame, to its far end (open since the Tama valley; this drive turns round before it) and back in traffic: bad values, leaving the road, hits, what changes in the tunnel,
// draw calls, the longest frame of building. memory: in and out TIMES times: what is on the graphics card must stay level.
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  W = await import('/js/worlds.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  pace = +'SPEED' || 45,
  times = +'TIMES' || 10,
  FAR = 6,
  SHUT = 372, // where its far end is shut in an event (PLACE.shut in js/chuodo.js); open on a free drive: tools/page/tama.js drives on
  out = [],
  r = D.pipe.r;
r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(4); // the real game has the pass and its shaders from the start
D.enter(3); // builds the forks
D.places.prime(); // as the start of the campaign does
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.owns('gekko') || C.career.addCar('gekko');
C.career.state.current = 'gekko';
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
const b = C.body,
  inp = C.inp,
  far = PL.farOf(FAR),
  R = N.ROAD.chuodo;
let steps = 0,
  bad = 0,
  outside = 0,
  hits = 0,
  most = 0,
  overlap = 0,
  longest = 0,
  tends = 0;
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) (hits++, out.push(`  hit at ${C.road} ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} speed ${b.speed.toFixed(0)} side ${s} ${w || ''}`));
  crash(v, s, w, z);
};
function watch() {
  steps++;
  const t0 = performance.now();
  D.places.tend(1 / 60); // what a frame does
  const ms = performance.now() - t0;
  if (D.places.busy || ms > 0.5) ((longest = Math.max(longest, ms)), tends++);
  if (![b.s, b.lat, b.u, b.w, b.r, b.psi, S.pitch, S.roll].every(Number.isFinite)) bad++;
  if (S.di === FAR) {
    if (N.streets.ramps === false && b.s - b.reach(-1, 0) < SHUT - 0.05) outside++;
    if (Math.abs(b.lat) + b.reach(0, Math.sign(b.lat)) > far.half(b.s) + 0.12) outside++;
    const T = D.traffic().filter(t => t.on);
    most = Math.max(most, T.length);
    for (const [i, t] of T.entries()) {
      if (![t.s, t.lat, t.v].every(Number.isFinite)) bad++;
      for (const o of T.slice(i + 1))
        if (Math.abs(t.s - o.s) < (t.len + o.len) / 2 - 0.4 && Math.abs(t.lat - o.lat) < 1.3) {
          if (t.stun > 0 || o.stun > 0 || t.spin || o.spin) continue; // somebody the driver has just hit
          if (overlap++ % 200 === 0) out.push(`  overlap at ${t.s.toFixed(0)}: lat ${t.lat.toFixed(1)} ${o.lat.toFixed(1)} dir ${t.dir} ${o.dir} v ${t.v.toFixed(0)} ${o.v.toFixed(0)}`);
        }
    }
  }
}
/** A driver who keeps a lane, goes round slower cars and holds v0. want: 'kerb' to take the branch at a fork */
function driver(dir, v0, want) {
  let lane = 1;
  const face = dir > 0 ? 0 : Math.PI;
  C.read = () => {
    const f = PL.farOf(S.di),
      n = f ? Math.min(f.lanes(b.s), f.lanes(b.s + dir * b.speed * 5)) : 2, // out of a lane that ends in good time
      at = i => -dir * (2.1 + 3.3 * i),
      gap = i => {
        let g = 999,
          v = v0;
        for (const t of D.traffic()) {
          if (!t.on || Math.abs(t.lat - at(i)) > 2.3) continue;
          const d = (t.s - b.s) * dir - (t.len + b.length) / 2;
          if (d > -6 && d < g) ((g = d), (v = t.v * dir));
        }
        return [g, v];
      };
    lane = Math.min(lane, n - 1);
    let [g, v] = gap(lane);
    if (S.di <= 2 || f) {
      for (let i = 0; i < n; i++) if (Math.abs(i - lane) === 1 && g < 160 && gap(i)[0] > g + 60 && Math.abs(at(lane) - b.lat) < 0.8) ((lane = i), ([g, v] = gap(i)));
      if (want === 'kerb' && !f) lane = 1;
      if (want === 'inner' && !f) lane = 0;
    }
    const e = Math.atan2(Math.sin(b.psi - face), Math.cos(b.psi - face)),
      closing = Math.max(0, b.speed - v),
      speed = g < 40 + (closing * closing) / 10 ? Math.min(v0, Math.max(0, v + (g - 14) * 0.6)) : v0,
      // this driver turns round where the blocks stand in an event
      stop = S.di === FAR && dir < 0 ? Math.sqrt(Math.max(0, 2 * 7 * (b.s - SHUT - 14))) : 999,
      aim = Math.min(speed, stop);
    return Object.assign(inp, {
      steer: Math.max(-1, Math.min(1, -e * 2.5 + Math.max(-0.5, Math.min(0.5, (at(lane) - b.lat) * 0.25)) * dir + C.path.curve(b.s) * dir * 40)),
      gas: b.speed < aim ? 0.9 : 0,
      brake: b.speed > aim + 2 ? Math.min(1, (b.speed - aim) / 6) : 0,
      hand: 0,
      nos: 0,
    });
  };
}
const until = (f, most = 400) => {
    let t = 0;
    while (!f() && t < most) (step(0.5, {}, watch), (t += 0.5));
    return t;
  },
  cost = name => {
    D.frame(0.016, false);
    r.info.reset();
    D.frame(0.016, false);
    out.push(`${name}: ${r.info.render.calls} calls, ${Math.round(r.info.render.triangles / 1000)}k triangles, mirror ${PL.farOf(S.di)?.mirror(b.s).toFixed(2) ?? '-'}`);
  },
  mem = () => {
    const m = D.places.memory();
    return `${m.geometries} geometries, ${m.textures} textures, ${m.programs} programs [${m.places.join(' ')}]`;
  };
C.mode = 'roam';

if (part === 'drive') {
  /** Through a tunnel from one road to the next, every step drawn near the change: what moves besides the count along the road? */
  const through = (from, dir, lat, v, want) => {
    const F = N.ROAD[from],
      left = () => (dir < 0 ? b.s - N.SWAP : F.len - N.SWAP - b.s);
    C.put(F.di, dir < 0 ? N.SWAP + (from === 'shinjuku' ? 1500 : 500) : F.len - N.SWAP - 500, 0, 0, from);
    b.place(b.s, lat, v, dir < 0 ? Math.PI : 0);
    driver(dir, v, want);
    const before = mem(),
      local = () => D.hero().group.worldToLocal(D.rig.cam.position.clone());
    let jump = 0,
      cam = 0,
      camWas = null,
      camTyp = 0,
      ready = null;
    let t = until(() => C.road !== from || left() < v * 0.6 + 8);
    for (let i = 0; i < 900 && C.road === from; i++) {
      // every step drawn, so that the camera can be watched
      const a = { lat: b.lat, psi: b.psi, u: b.u };
      step(1 / 60, {}, watch);
      D.frame(1 / 60, false);
      const c = local(),
        d = camWas ? c.distanceTo(camWas) : 0;
      if (C.road !== from) {
        // the same place counted along the other road: nothing else may move more than in any other step
        jump = Math.max(Math.abs(b.lat - a.lat), Math.abs(b.psi - a.psi), Math.abs(b.u - a.u));
        cam = d;
        ready = { built: !!D.world[N.ROAD[C.road].di], finished: D.places.jobs[FAR]?.done };
      } else if (i > 3) camTyp = Math.max(camTyp, d);
      camWas = c;
    }
    t += until(() => (dir < 0 ? b.s < N.ROAD[C.road].len - N.SWAP - 250 : b.s > N.SWAP + 250));
    out.push(
      `${from} to ${C.road} in ${t}s at ${v} m/s: lat, heading, speed moved ${jump.toFixed(5)} at most; camera against the car ${cam.toFixed(3)} m in the step of the change, ${camTyp.toFixed(3)} at most in the steps before`,
    );
    return { before, ready };
  };
  through('shinjuku', 1, -2.1, 30, 'inner'); // a tunnel the game has always had, to compare with
  for (const [from, lat, v] of [
    ['shinjuku', 5.4, 40],
    ['yasukuni', 5.4, 30],
  ]) {
    // out: the kerb lane of the tunnel takes the branch
    const { before, ready } = through(from, -1, lat, v, 'kerb');
    out.push(`  built ${JSON.stringify(D.places.stats.last)}, at the change ${JSON.stringify(ready)}`, `  before ${before}`, `  inside ${mem()}`);
    if (from === 'shinjuku') {
      // all the way out, in traffic
      driver(-1, pace);
      cost('level run');
      until(() => b.s < 4100);
      cost('valley');
      until(() => b.s < 2600);
      cost('crest');
      until(() => b.s < 1000);
      cost('long hill');
      const t2 = until(() => b.s < SHUT + 40 && b.speed < 1.5, 300);
      cost('far end');
      out.push(`to the far end: ${t2}s more, stopped ${(b.s - SHUT).toFixed(1)} m from where the blocks stand in an event, height ${C.path.y(b.s).toFixed(1)} m`);
      await snap('end');
      // and back
      b.place(b.s + 10, -2.1, 0, 0);
      driver(1, pace, 'inner');
      until(() => b.s > 2500);
      await snap('down');
      const t3 = until(() => S.di !== FAR, 300);
      out.push(`back to ${C.road} in ${t3}s`);
      until(() => b.s > N.SWAP + 300, 60);
      await snap('shinjuku');
    } else {
      b.place(b.s, -5.4, 30, 0);
      driver(1, 30, 'kerb');
      const t3 = until(() => S.di !== FAR, 300);
      out.push(`back by the kerb lane to ${C.road} in ${t3}s`);
    }
  }
  out.push(
    `steps ${steps}, bad ${bad}, outside ${outside}, hits ${hits}, most traffic ${most}, overlaps ${overlap}`,
    `building: ${tends} frames, longest ${longest.toFixed(1)} ms`,
  );
}

if (part === 'memory') {
  C.traffic = () => {};
  out.push(`before any: ${mem()}`);
  const seen = [],
    slices = [],
    pieces = [];
  for (let i = 0; i < times; i++) {
    C.put(1, N.SWAP + 900, 0, 0, 'shinjuku');
    b.place(b.s, 5.4, pace, Math.PI);
    driver(-1, pace, 'kerb');
    const t = until(() => S.di === FAR && b.s < R.to - 500 && D.places.jobs[FAR]?.done);
    slices.push(D.places.stats.last.longest);
    pieces.push(D.places.stats.last.slow.map(Math.round).join(':'));
    D.frame(0.016, false);
    D.frame(0.016, false);
    const inside = mem();
    b.place(b.s, -2.1, pace, 0);
    driver(1, pace, 'inner');
    const t2 = until(() => S.di !== FAR && !D.world[FAR], 300);
    D.frame(0.016, false);
    seen.push(mem());
    out.push(`${i + 1}: in after ${t}s (${inside}); gone ${t2}s later at s ${b.s.toFixed(0)} of ${C.road}: ${mem()}`);
  }
  out.push(
    // the first visits also make what the game makes once and keeps (thinner lists of the ring, traffic, effects): the second half must be level
    seen.slice(times >> 1).every(m => m === seen[seen.length - 1]) ? `level over the last ${times - (times >> 1)} of ${times} changes` : 'NOT LEVEL',
    `built ${D.places.stats.built}, dropped ${D.places.stats.dropped}, bad ${bad}`,
    `longest frame of each build, ms: ${slices.map(x => x.toFixed(0)).join(' ')} (its slowest single piece: ${pieces.join(' ')})`,
  );
}

if (part === 'shots') {
  C.traffic = () => {};
  const at = async (name, s, lat, dir, cam = 'chase') => {
    C.put(FAR, s, lat, 0, 'chuodo');
    b.place(s, lat, 40, dir > 0 ? 0 : Math.PI);
    D.cutTo(cam);
    D.rig.snap = true;
    step(0.3, {}, () => {});
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    await snap(name);
  };
  await at('1-tunnel', R.len - 420, 5.4, -1);
  await at('2-suburbs', 5900, 5.4, -1);
  await at('3-valley', 4250, 5.4, -1, 'hood');
  await at('4-climb', 3500, 2.1, -1);
  await at('5-crest', 2900, 5.4, -1);
  await at('6-hill', 1300, 8.7, -1);
  await at('7-end', 430, 2.1, -1);
  await at('8-city', 5300, -5.4, 1, 'hood');
  await at('9-down', 1100, -5.4, 1);
  // the minimap out there and in the tunnel where the city's picture ends: is the road on it, from the car to its rim?
  const gps = D.menu().gps,
    t0 = performance.now(),
    rows = [];
  for (const [road, s] of [
    ['shinjuku', N.SWAP + 260],
    ['shinjuku', N.SWAP + 4],
    ['chuodo', R.to - 4],
    ['chuodo', 5200],
    ['chuodo', 2600],
    ['chuodo', 430],
  ]) {
    const cv = document.createElement('canvas');
    gps.mini(cv, { road, s, lat: 5.4, psi: Math.PI, v: 30 });
    const w = cv.width,
      d = cv.getContext('2d').getImageData(0, 0, w, w).data,
      lit = (x0, y0, x1, y1) => {
        let n = 0;
        for (let y = Math.round(y0 * w); y < y1 * w; y++) for (let x = Math.round(x0 * w); x < x1 * w; x++) if (d[(y * w + x) * 4] + d[(y * w + x) * 4 + 1] + d[(y * w + x) * 4 + 2] > 150) n++;
        return n;
      };
    // the car looks up the picture: the road ahead of it is in the upper half, the road behind in the lowest fifth
    rows.push(`${road} ${Math.round(s)}: ${lit(0.2, 0.05, 0.8, 0.3)} bright pixels ahead, ${lit(0.2, 0.82, 0.8, 0.98)} behind`);
  }
  out.push(`six minimaps in ${(performance.now() - t0).toFixed(0)} ms`, ...rows.map(r => '  ' + r));
}
return out.join('\n');
