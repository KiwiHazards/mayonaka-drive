// PORT=8123 node tools/page.mjs OUT page/garage.js PART=walls|cameras|events|door|cost|shots [IDS=all] [CARS=chapter] [SEED=1] [KEYS=0] [SNAP=0] [PHOTO=0]
// Hoshimi Parking and what happens in it. walls: thrown at them at up to 280 km/h, both ways, in small and big steps: nobody gets out.
// cameras: all ten, every few metres, never in a wall or a floor. events: its events and the tandems, driven by tools/slider.js, against
// their medals. door: in from the street and out again, with the police about, leaving events. cost: draw calls and triangles.
const P = await import('/js/garageroad.js'),
  H = await import('/js/passroad.js'),
  { EVENTS } = await import('/js/career.js'),
  { slider } = await import('/tools/slider.js');
let seed = +'SEED' || 1;
const rnd = (Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647);
D.shot({ d: 0, s: 478 });
D.enter(3);
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.state.current = 'tsubame';
C.career.addCar('gekko');
C.enterMode();
S.run = true;
const said = [],
  part = 'PART';
const pop = C.E.pop;
C.E.pop = (t, k) => (said.push(t), part === 'shots' && pop(t, k));
C.E.toast = () => {};
C.save = () => {};
const b = C.body,
  out = [],
  read = C.read;
let bad = 0,
  outside = 0,
  hits = 0,
  touch = 0,
  worst = 0;
const where = [];
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 1.5) w === 'wall' ? hits++ : touch++;
  crash(v, s, w, z);
};
function watch(R = P) {
  if (![b.s, b.lat, b.u, b.w, b.r, b.psi, S.pitch, S.roll].every(Number.isFinite)) bad++;
  // each corner of the car against the wall right beside it
  const c = Math.cos(b.psi),
    q = Math.sin(b.psi);
  for (const z of [b.reach(c, q), -b.reach(-c, -q)])
    for (const x of [-b.width / 2, b.width / 2]) {
      const cs = b.s + z * c - x * q,
        cl = b.lat + z * q + x * c,
        o = Math.abs(cl) - R.half(cs, Math.sign(cl));
      worst = Math.max(worst, o);
      if (o > 0.12) (outside++, where.push(`s ${cs.toFixed(1)} lat ${cl.toFixed(1)} by ${o.toFixed(2)}`));
    }
  if (R === P && (b.s + b.reach(1, 0) > P.PLACE.roof[1] + 0.12 || b.s - b.reach(-1, 0) < P.PLACE.door - 0.12)) (outside++, where.push(`s ${b.s.toFixed(1)} past the end`));
}
if (part === 'walls') {
  const inp = { ...C.inp };
  C.read = () => inp;
  C.door.look = () => {};
  C.roam();
  let n = 0;
  for (const car of ['tsubame', 'gekko']) {
    C.career.state.current = car;
    C.fit();
    for (let i = 0; i < 260; i++) {
      const s = 12 + rnd() * (P.PLACE.roof[1] - 20),
        v = rnd() < 0.3 ? 78 : 10 + rnd() * 60,
        up = i % 2 ? 1 : -1;
      C.put(5, s, 0);
      b.place(s, (rnd() - 0.5) * 6, v, (up > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 2.4);
      const dt = [1 / 60, 1 / 30, 1 / 15][i % 3];
      for (let t = 0; t < 2.2; t += dt) {
        if (rnd() < 0.1) Object.assign(inp, { steer: ((rnd() * 3) | 0) - 1, gas: rnd() < 0.8 ? 1 : 0, brake: rnd() < 0.15 ? 1 : 0, hand: rnd() < 0.3 ? 1 : 0, nos: rnd() < 0.5 ? 1 : 0 });
        C.update(dt);
        watch();
        n++;
      }
    }
  }
  out.push(`walls: ${n} steps, outside ${outside}, bad ${bad}, deepest ${(worst * 100).toFixed(1)} cm, hits ${hits}${where.length ? '\n  ' + where.slice(0, 12).join('\n  ') : ''}`);
  // R everywhere puts the car back on the road
  let wrong = 0;
  C.read = () => ({ ...inp, gas: 0, brake: 1, steer: 0, hand: 0 });
  for (let s = 6; s < P.PLACE.roof[1]; s += 9)
    for (const psi of [0, Math.PI]) {
      b.place(s, 3.5, 5, psi + 0.7);
      C.recover();
      step(0.1);
      watch();
      if (Math.abs(b.lat) > 2.3 || Math.abs(b.s - s) > 9) wrong++;
    }
  out.push(`recover: ${wrong} wrong`);
}
if (part === 'cameras') {
  C.read = () => C.inp;
  C.roam();
  C.put(5, 100, -2);
  const land = D.world[5].solid,
    found = {};
  let n = 0,
    inside = 0;
  for (let s = 9; s < P.PLACE.roof[1] - 4; s += 7)
    for (const [lat, psi] of [
      [-2.1, 0],
      [2.1, Math.PI],
      [-3.9, 0.5],
      [3.6, 0.6],
      [0, 1.4],
      [-2, -1.9],
    ])
      for (let k = 0; k < 10; k++) {
        if (Math.abs(lat) + 1.6 > P.half(s, Math.sign(lat))) continue;
        b.place(s, lat, 20, psi);
        P.walls(b); // a car leaning on the rail, not in it
        b.psi = psi;
        C.sync(0);
        D.rig.set(k);
        D.pose(1 / 60);
        for (let q = 0; q < 3; q++) {
          S.t += 3.1;
          const cam = D.rig.update({ path: C.path, road: 'garage', s: b.s, lat: b.lat, v: 20, dt: 1 / 60, t: S.t, hero: C.E.hero(), wide: 13, yaw: psi, fast: true });
          n++;
          if (![cam.position.x, cam.position.y, cam.position.z].every(Number.isFinite)) bad++;
          const what = land(cam.position, s);
          if (what) {
            inside++;
            (found[D.rig.id + ' ' + what] ||= []).push(s);
          }
        }
      }
  out.push(`cameras: ${n} places, inside something ${inside}, bad ${bad}`);
  for (const k in found) out.push(`  ${k}: ${found[k].length} near s ${[...new Set(found[k])].slice(0, 14).join(' ')}`);
}
if (part === 'events') {
  const CAR = { 2: 'tsubame', 3: 'kagero', 4: 'suisei' };
  let res = null;
  C.E.showResults = (e, r) => (res = r);
  for (const e of EVENTS.filter(e => (e.lead || e.road === 'garage') && ('IDS' === 'all' || 'IDS'.split('+').includes(e.id)))) {
    const car = 'CARS' === 'chapter' ? CAR[e.chapter] : 'CARS',
      R = e.road === 'garage' ? P : H,
      dir = e.dir || 1;
    C.career.owns(car) || C.career.addCar(car);
    C.career.state.current = car;
    C.roam();
    said.length = 0;
    C.start(e.id);
    const cap = () => {
        const h = C.duo?.him;
        if (!h) return 60;
        const ahead = (h.s - b.s) * dir;
        return h.part === 'lead' ? Math.max(3, h.v + (ahead - 9.2) * 0.9) : h.part === 'wait' ? 60 : Math.max(6, h.tape - Math.max(0, -ahead - 13) * 0.3);
      },
      how =
        e.type === 'time'
          ? { want: 0.18, dare: 0.95, tight: 1 / 28, at: 1.6, straight: -1, lag: 0.05 }
          : e.road === 'garage'
            ? { want: 0.62, dare: dir > 0 ? 0.85 : 0.72, tight: 1 / 28, at: 0, straight: -1.6, lag: 0.1 }
            : { lag: 0.1 },
      drv = slider(R, { dir, keys: !!+'KEYS', cap, ...how });
    C.read = () => Object.assign(C.inp, drv(b, 1 / 60));
    res = null;
    hits = touch = outside = 0;
    let t = 0,
      shot = 0;
    while (!res && t < 200) {
      step(0.25, {}, () => {
        watch(R);
        const h = C.duo?.him;
        if (h && (![h.s, h.lat, h.psi, h.v].every(Number.isFinite) || Math.abs(h.lat) > R.half(h.s, Math.sign(h.lat)))) bad++;
      });
      t += 0.25;
      if (+'SNAP' && t > 14 + shot * 22 && shot < 3) await snap(`${e.id}-${shot++}`);
    }
    C.read = read;
    const p = C.par || [];
    out.push(
      `${e.id} ${car} time ${C.time.toFixed(1)} score ${Math.round(C.score)} medals ${p.map(x => Math.round(x)).join(' ')} ${res ? res.medal || 'no medal' : 'NOT FINISHED'} walls ${hits} touches ${touch} outside ${outside} bad ${bad} crowd ${C.crowd.praise?.won ?? '-'} ends ${C.road} ${b.s.toFixed(0)}\n   ${[...new Set(said)].join(' | ')}`,
    );
  }
}
if (part === 'door') {
  const ok = (c, m) => out.push((c ? 'ok   ' : 'FAIL ') + m),
    N = await import('/js/net.js');
  let fades = 0;
  C.E.fade = fn => (fades++, fn());
  C.roam();
  C.put(3, P.DOOR.s - 60, -5.4, 12, P.DOOR.road);
  let t = 0;
  C.read = () => Object.assign(C.inp, { steer: 0, gas: b.speed < 9 ? 0.5 : 0, brake: 0, hand: 0, nos: 0 });
  while (t < 20 && C.near?.kind !== 'door') (step(0.1), (t += 0.1));
  ok(C.near?.kind === 'door', `the marker is found at ${b.s.toFixed(0)} on ${C.road}`);
  if (+'SNAP') (C.crash = () => {}), await snap('door');
  ok(C.hud().prompt?.text === P.DOOR.name, 'the prompt names it');
  const busy = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(C.police), 'busy');
  Object.defineProperty(C.police, 'busy', { value: true, configurable: true });
  C.action();
  ok(S.di === 3, 'shut while the police are behind you');
  delete C.police.busy;
  void busy;
  C.action();
  ok(S.di === 5 && C.road === 'garage', 'Enter drives in');
  step(1);
  ok(C.on && b.s > 10 && !C.near, 'inside, facing up');
  const drv = slider(P, { want: 0.62, dare: 0.8, tight: 1 / 28, at: 0, straight: -1.6 });
  C.read = () => Object.assign(C.inp, drv(b, 1 / 60));
  for (t = 0; t < 90 && b.s < 880; t += 0.25) step(0.25, {}, () => watch());
  ok(b.s >= 880, `up to the roof in ${t.toFixed(0)} s`);
  C.put(5, 60, 2);
  b.place(60, 2, 12, Math.PI);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0.3, brake: 0, hand: 0, nos: 0 });
  for (t = 0; t < 20 && S.di === 5; t += 0.1) step(0.1);
  ok(S.di === 3 && C.road === P.DOOR.road, `out at the bottom, on ${C.road} at ${b.s.toFixed(0)}`);
  step(2);
  ok(!C.battle.on && C.mode === 'roam' && bad === 0 && outside === 0, 'driving on');
  // guidance to it and back
  const r = N.route({ road: 'chuo', s: 100, dir: 1 }, { road: 'garage', s: 30 });
  ok(r?.legs.at(-1).road === 'garage' && r.legs.at(-2).road === P.DOOR.road, `the way there: ${r?.turns.map(q => q.kind + ' ' + q.name).join(', ')}`);
  // events left half way leave nobody behind
  for (const id of ['climb2', 'tandem2', 'tandem3', 'tandem4', 'drift2', 'city3']) {
    C.start(id);
    step(6);
    const duo = C.duo,
      set = C.crowd.set;
    C.hud();
    C.recover();
    C.roam();
    C.put(1, 700, -2.1);
    step(0.5);
    C.hud();
    ok(!C.duo && !C.crowd.set && (!duo || !duo.o.group.visible) && (!set || !set.visible), `${id} left`);
  }
  C.leaveMode();
  ok(!C.door.mesh.visible, 'nothing of it is left when the campaign is closed');
}
if (part === 'cost') {
  const r = D.pipe.r,
    all = [];
  r.info.autoReset = false;
  C.read = () => C.inp;
  C.start('climb2');
  for (let s = 12; s < P.PLACE.roof[1] - 8; s += 24)
    for (const [psi, cam] of [
      [0, 0],
      [Math.PI, 0],
      [0, 7],
    ]) {
      b.place(s, psi ? 2 : -2, 20, psi);
      C.sync(0);
      C.crowd.step(1 / 60);
      D.rig.set(cam);
      r.info.reset();
      D.frame(0.016, false);
      all.push([D.pipe.calls, D.pipe.tris, `s ${s} ${psi ? 'down' : 'up'} camera ${cam}`]);
    }
  for (const k of [0, 1]) {
    all.sort((x, y) => y[k] - x[k]);
    out.push(`${k ? 'triangles' : 'draw calls'}: ${all.slice(0, 3).map(x => x[k] + ' at ' + x[2]).join(', ')}, median ${all[all.length >> 1][k]}`);
  }
}
if (part === 'shots') {
  // stills with the crowd and the partner, as in an event: SHOTS=[[id, seconds, camera, then put at s]...]
  for (const [i, [id, sec, cam, at]] of SHOTS.entries()) {
    const e = EVENTS.find(q => q.id === id),
      R = e.road === 'garage' ? P : H;
    C.roam();
    C.start(id);
    if (e.road === 'garage' || e.road === 'pass') {
      const drv = slider(R, { dir: e.dir || 1, ...(R === P ? { want: 0.62, dare: 0.8, tight: 1 / 28, at: 0, straight: -1.6 } : {}) });
      C.read = () => Object.assign(C.inp, drv(b, 1 / 60));
    }
    D.rig.set(cam || 0);
    step(sec);
    if (at) {
      b.place(at, -(e.dir || 1) * 2.1, 14, e.dir < 0 ? Math.PI : 0);
      D.rig.snap = true;
    }
    for (let k = 0; k < 6; k++) (step(1 / 60), D.frame(1 / 60, false));
    if (+'PHOTO') {
      // the page with everything on it
      for (const x of document.head.querySelectorAll('style')) if (x.textContent.startsWith('#deck,#title')) x.textContent = '#title,#deck{display:none!important}';
      document.body.classList.add('driving', 'camp');
      D.menu().hud(C.hud());
      await new Promise(k => setTimeout(k, 700)); // the marks of the HUD fade in
      D.menu().hud(C.hud());
      await photo(`${id}-${i}`);
    } else await snap(`${id}-${i}`);
    C.read = read;
  }
}
C.read = read;
return out.join('\n');
