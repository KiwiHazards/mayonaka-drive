// PORT=8123 node tools/page.mjs OUT page/far.js PART=drive|memory|shots [SPEED=60] [TIMES=10] [SEED=1]
// A place of the big map (the Chuo Expressway, di 6). drive: out of Shinjuku by the west tunnel while it is built a few
// milliseconds a frame, to its far end and back in traffic: bad values, leaving the road, hits, what changes in the tunnel,
// draw calls, the longest frame of building. memory: in and out TIMES times: what is on the graphics card must stay level.
const N = await import('/js/net.js'),
  PL = await import('/js/places.js'),
  W = await import('/js/worlds.js');
let seed = +'SEED' || 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const part = 'PART',
  SPEED = +'SPEED' || 60,
  TIMES = +'TIMES' || 10,
  FAR = 6,
  out = [],
  r = D.pipe.r;
r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(3); // builds the forks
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
  if (v > 2.6) hits++;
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
    if (Math.abs(b.lat) + b.reach(0, Math.sign(b.lat)) > far.half(b.s) + 0.12) outside++;
    if (b.s - b.reach(-1, 0) < far.from - 0.05) outside++;
    const T = D.traffic().filter(t => t.on);
    most = Math.max(most, T.length);
    for (const [i, t] of T.entries()) {
      if (![t.s, t.lat, t.v].every(Number.isFinite)) bad++;
      for (const o of T.slice(i + 1)) if (Math.abs(t.s - o.s) < (t.len + o.len) / 2 - 0.4 && Math.abs(t.lat - o.lat) < 1.3) overlap++;
    }
  }
}
/** A driver who keeps a lane, goes round slower cars and holds v0. want: 'kerb' to take the branch at a fork */
function driver(dir, v0, want) {
  let lane = 1;
  const face = dir > 0 ? 0 : Math.PI;
  C.read = () => {
    const f = PL.farOf(S.di),
      n = f ? f.lanes(b.s) : 2,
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
      for (let i = 0; i < n; i++) if (i !== lane && g < 90 && gap(i)[0] > g + 40) ((lane = i), ([g, v] = gap(i)));
      if (want === 'kerb' && !f) lane = 1;
      if (want === 'inner' && !f) lane = 0;
    }
    const e = Math.atan2(Math.sin(b.psi - face), Math.cos(b.psi - face)),
      speed = g < 70 ? Math.min(v0, Math.max(0, v + (g - 14) * 0.6)) : v0,
      // the road ends in a wall out there
      stop = f?.from != null && dir < 0 ? Math.sqrt(Math.max(0, 2 * 7 * (b.s - f.from - 14))) : 999,
      aim = Math.min(speed, stop);
    return Object.assign(inp, {
      steer: Math.max(-1, Math.min(1, -e * 2.5 + (at(lane) - b.lat) * dir * 0.25 + C.path.curve(b.s) * dir * 40)),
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
  for (const [from, lat, v] of [
    ['shinjuku', 5.4, SPEED],
    ['yasukuni', 5.4, 30],
  ]) {
    // out: the kerb lane of the tunnel takes the branch
    C.put(N.ROAD[from].di, N.SWAP + (from === 'shinjuku' ? 1500 : 500), 0, 0, from);
    b.place(b.s, lat, v, Math.PI);
    driver(-1, v, 'kerb');
    const before = mem();
    let was = null,
      jump = 0,
      cam = 0,
      camWas = null,
      camTyp = 0,
      ready = null;
    const local = () => D.hero().group.worldToLocal(D.rig.cam.position.clone());
    const t = until(() => {
      // close to the change every step is drawn too, so that the camera can be watched
      if (S.di !== FAR && b.s - N.SWAP < 6) {
        const keep = watch;
        for (let i = 0; i < 40 && S.di !== FAR; i++) {
          const a = { road: C.road, s: b.s, lat: b.lat, psi: b.psi, u: b.u };
          step(1 / 60, {}, keep);
          D.frame(1 / 60, false);
          const c = local(),
            d = camWas ? c.distanceTo(camWas) : 0;
          if (C.road !== a.road) {
            // the same place counted along the other road: nothing else may move
            jump = Math.max(Math.abs(b.lat - a.lat), Math.abs(b.psi - a.psi), Math.abs(b.u - a.u) / 60);
            cam = d;
            ready = { world: !!D.world[FAR], job: D.places.jobs[FAR]?.done, on: C.road, s: b.s.toFixed(1) };
          } else camTyp = Math.max(camTyp, d);
          camWas = c;
        }
      }
      return S.di === FAR && b.s < R.to - 400;
    });
    out.push(
      `${from} to ${C.road} in ${t}s at ${v} m/s: lat/psi/speed moved ${jump.toFixed(6)}, camera against the car ${cam.toFixed(4)} m in the step of the change (${camTyp.toFixed(4)} in those before)`,
      `  built ${JSON.stringify(D.places.stats.last || ready)}, ready at the change ${JSON.stringify(ready)}`,
      `  before ${before}`,
      `  inside ${mem()}`,
    );
    if (from === 'shinjuku') {
      // all the way out, in traffic
      cost('level run');
      until(() => b.s < 4100);
      cost('valley');
      until(() => b.s < 2600);
      cost('crest');
      until(() => b.s < 1000);
      cost('long hill');
      const t2 = until(() => b.s < far.from + 40 && b.speed < 1.5, 300);
      cost('far end');
      out.push(`to the far end: ${t2}s more, stopped at ${(b.s - far.from).toFixed(1)} m from the wall, height ${C.path.y(b.s).toFixed(1)} m`);
      await snap('end');
      // and back: turn round by the game's own recover
      b.place(b.s + 10, -2.1, 0, 0);
      driver(1, SPEED, 'inner');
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
  const seen = [];
  for (let i = 0; i < TIMES; i++) {
    C.put(1, N.SWAP + 900, 0, 0, 'shinjuku');
    b.place(b.s, 5.4, SPEED, Math.PI);
    driver(-1, SPEED, 'kerb');
    const t = until(() => S.di === FAR && b.s < R.to - 500);
    D.frame(0.016, false);
    D.frame(0.016, false);
    const inside = mem();
    b.place(b.s, -2.1, SPEED, 0);
    driver(1, SPEED, 'inner');
    const t2 = until(() => S.di !== FAR && !D.world[FAR], 300);
    D.frame(0.016, false);
    seen.push(mem());
    out.push(`${i + 1}: in after ${t}s (${inside}); gone ${t2}s later at s ${b.s.toFixed(0)} of ${C.road}: ${mem()}`);
  }
  out.push(seen.every(m => m === seen[0]) ? `level over ${TIMES} changes` : 'NOT LEVEL', `built ${D.places.stats.built}, dropped ${D.places.stats.dropped}, longest frame of building ${longest.toFixed(1)} ms, bad ${bad}`);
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
}
return out.join('\n');
