// PORT=8123 node tools/page.mjs OUT page/garage.js PART=walls|cameras|events|door|cost|shots [IDS=all] [CARS=chapter] [SEED=1] [KEYS=0] [SNAP=0] [PHOTO=0]
// Hoshimi Parking and what happens in it. walls: thrown at them at up to 280 km/h, both ways, in small and big steps: nobody gets out.
// cameras: all ten, every few metres, never in a wall or a floor. events: its events and the tandems, driven by tools/slider.js, against
// their medals. door: in from the street and out again without a stop, by all ways and in all camera views, traffic, police, leaving events. cost: draw calls and triangles.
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
let t = 0,
  bad = 0,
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
  // each corner of the car against the wall right beside it. Where the roof widens a corner may be 15 cm in, less than the wall is thick
  const c = Math.cos(b.psi),
    q = Math.sin(b.psi);
  for (const z of [b.reach(c, q), -b.reach(-c, -q)])
    for (const x of [-b.width / 2, b.width / 2]) {
      const cs = b.s + z * c - x * q,
        cl = b.lat + z * q + x * c,
        o = Math.abs(cl) - R.half(cs, Math.sign(cl));
      worst = Math.max(worst, o);
      if (o > 0.2) (outside++, where.push(`s ${cs.toFixed(1)} lat ${cl.toFixed(1)} by ${o.toFixed(2)}`));
    }
  if (R === P && (b.s + b.reach(1, 0) > P.PLACE.roof[1] + 0.12 || b.s - b.reach(-1, 0) < P.PLACE.door - 0.12)) (outside++, where.push(`s ${b.s.toFixed(1)} past the end`));
}
if (part === 'walls') {
  const inp = { ...C.inp };
  C.read = () => inp;
  C.door.step = () => {}; // the mouth stays shut: tools/mouth.mjs is about the open one
  C.door.open = false;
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
  /** To a place in the city by steering, as a driver would. Watches how the picture moves over the change of road */
  const cam = D.rig.cam;
  let camJump = 0,
    turnJump = 0,
    changes = 0;
  function go(marks, most = 14, speed = 9) {
    let i = 0,
      t = 0,
      last = null,
      di = S.di;
    const inp = Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
    C.read = () => {
      const p = C.path.at(b.s),
        x = p.x + Math.cos(p.a) * b.lat,
        z = p.z + Math.sin(p.a) * b.lat;
      if (i < marks.length - 1 && Math.hypot(marks[i][0] - x, marks[i][1] - z) < 5) i++;
      let a = Math.atan2(marks[i][0] - x, z - marks[i][1]) - p.a - b.psi;
      a -= Math.round(a / 6.28319) * 6.28319;
      inp.steer = Math.max(-1, Math.min(1, a * 2.2));
      inp.gas = b.speed < speed ? 0.7 : 0;
      inp.brake = b.speed > speed + 2 ? 0.5 : 0;
      return inp;
    };
    while (t < most) {
      C.update(1 / 60);
      D.frame(1 / 60, false);
      t += 1 / 60;
      const q = [cam.position.x, cam.position.y, cam.position.z, ...cam.matrixWorld.elements.slice(8, 11), hero().position.x, hero().position.z];
      if (last) {
        const d = Math.hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]),
          r = Math.hypot(q[3] - last[3], q[4] - last[4], q[5] - last[5]);
        if (S.di !== di && D.rig.id === 'cine') di = S.di; // television cuts to another shot here, as at every crossing
        if (S.di !== di) {
          changes++;
          // against how it moved the frame before
          if (d - was[0] > 0.05 || r - was[1] > 0.02) jumps.push(`${D.rig.id} ${(d - was[0]).toFixed(2)} m ${(r - was[1]).toFixed(2)} ${S.di === 5 ? 'in' : 'out'}`);
          camJump = Math.max(camJump, d - was[0]);
          turnJump = Math.max(turnJump, r - was[1]);
          heroJump = Math.max(heroJump, Math.hypot(q[6] - last[6], q[7] - last[7]) - b.speed / 60);
          di = S.di;
        }
        was = [d, r];
      }
      last = q;
      const p = C.path.at(b.s),
        x = p.x + Math.cos(p.a) * b.lat,
        z = p.z + Math.sin(p.a) * b.lat;
      if (i === marks.length - 1 && Math.hypot(marks[i][0] - x, marks[i][1] - z) < 6) return t;
    }
    return 0;
  }
  let was = [0, 0],
    heroJump = 0;
  const jumps = [];
  const hero = () => D.hero().group;
  D.pipe.render = () => {}; // everything but the drawing
  // the garage is built on the way there, a piece a frame
  C.put(3, 200, -2.1, 0, P.DOOR.road);
  C.read = () => C.inp;
  let built = 0;
  const times = [];
  for (let k = 0; k < 400 && !D.world[5]; k++) {
    const t0 = performance.now();
    C.update(1 / 60);
    D.frame(1 / 60, false);
    times.push(performance.now() - t0);
    built++;
  }
  ok(!!D.world[5], `built within ${built} frames of coming near, the slowest ones ${times.sort((x, y) => y - x).slice(0, 5).map(x => x.toFixed(0)).join(' ')} ms, median ${times[times.length >> 1].toFixed(0)}`);
  const X = P.AT.x,
    Z = P.AT.z;
  let missed = [];
  // nobody else on the street for this: a car coming along could get in the way
  C.traffic = () => {};
  for (const q of D.traffic()) q.on = false;
  for (let k = 0; k < 10; k++) {
    D.rig.set(k);
    for (const [name, s, lat, psi, marks] of [
      ['in from the south', 350, -2.4, 0, [[X + 4, Z + 9], [X - 5, Z], [X - 45, Z - 2]]],
      ['in from the north', 430, 2.4, Math.PI, [[X + 9, Z - 12], [X - 5, Z], [X - 45, Z + 2]]],
    ]) {
      C.put(3, s, lat, 9, P.DOOR.road);
      b.place(s, lat, 9, psi);
      D.rig.snap = true;
      hits = 0;
      if (!go(marks) || S.di !== 5) missed.push(`${name}, camera ${k}`);
    }
    for (const [name, marks] of [
      ['out to the south', [[X - 4, Z], [X + 3, Z + 9], [X + 4.6, Z + 45]]],
      ['out to the north', [[X - 4, Z], [X + 8, Z - 6], [X + 9.4, Z - 45]]],
    ]) {
      C.put(5, 45, 2);
      b.place(45, 2, 9, Math.PI);
      D.rig.snap = true;
      if (!go(marks) || S.di !== 3 || C.road !== P.DOOR.road) missed.push(`${name}, camera ${k}`);
    }
  }
  delete C.traffic;
  ok(!missed.length, `in and out to both sides in ${10} camera views, ${changes} changes of road${missed.length ? ': missed ' + missed.join('; ') : ''}`);
  ok(fades === 0, 'no fade');
  ok(heroJump < 0.02 && camJump < 0.05 && turnJump < 0.02, `over the change the car moves ${heroJump.toFixed(3)} m, the camera ${camJump.toFixed(3)} m more than in the frame before, its view ${turnJump.toFixed(4)} ${jumps.join(', ')}`);
  D.rig.set(0);
  ok(!C.near && !C.markers?.some?.(m => m.kind === 'door'), 'no marker to press at');
  // the street goes on outside
  C.put(5, 30, -2);
  b.place(30, 2, 0, Math.PI);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
  step(20);
  const now = D.traffic().filter(t => t.on).map(t => [t, t.s]);
  step(2);
  ok(now.filter(([t, s]) => Math.abs(t.s - s) > 2).length > 2, `${now.length} cars on the streets, ${now.filter(([t, s]) => Math.abs(t.s - s) > 2).length} of them moving`);
  ok(b.speed < 0.1 && Math.abs(b.s - 30) < 0.5, 'and none of them runs into the car on the ramp');
  // chased in: they come to the mouth, wait and lose you
  C.put(3, 340, -2.4, 12, P.DOOR.road);
  C.police.enabled = true;
  const cop = C.police.unit(0);
  C.police.enlist(cop, C.road, b.s - 25, -5.4, -5.4, 1, 11);
  C.police.patrol = cop;
  C.police.pursue('test', 1);
  step(1);
  ok(C.police.busy, 'a chase is on');
  go([[X + 4, Z + 9], [X - 5, Z], [X - 58, Z]], 14, 11);
  ok(S.di === 5, 'the door is open in a chase');
  const drv = slider(P, { want: 0.62, dare: 0.8, tight: 1 / 28, at: 0, straight: -1.6 });
  C.read = () => Object.assign(C.inp, drv(b, 1 / 60));
  let far = 0,
    strange = 0,
    seen = -9;
  const said2 = [];
  for (t = 0; t < 90 && b.s < 880; t += 0.25) {
    step(0.25, {}, () => {
      watch();
      for (const u of C.police.units) if (u.busy && ![u.h.s, u.h.lat, u.h.v].every(Number.isFinite)) strange++;
    });
    if (t - seen >= 1 && C.police.busy) {
      seen = t;
      said2.push(`${t} s ${C.police.state}: ` + C.police.units.filter(u => u.busy).map(u => `${u.h.road} ${u.h.s.toFixed(0)}/${u.h.lat.toFixed(1)} at ${u.h.v.toFixed(0)}`).join(', '));
    }
  }
  out.push('     ' + said2.join('\n     '));
  far = t;
  ok(b.s >= 880, `up to the roof in ${far.toFixed(0)} s`);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0 });
  for (t = 0; t < 100 && C.police.busy; t += 0.5) step(0.5);
  ok(!C.police.busy && !strange, `the police have lost him after ${(far + t).toFixed(0)} s`);
  C.read = read;
  C.put(5, 60, 2);
  b.place(60, 2, 12, Math.PI);
  go([[X - 4, Z], [X + 3, Z + 9], [X + 4.6, Z + 45]]);
  ok(S.di === 3 && !C.battle.on && C.mode === 'roam' && bad === 0 && outside === 0, 'out again and driving on');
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
  ok(!C.door.mesh?.visible, 'nothing of it is left when the campaign is closed');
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
