// PORT=8123 node tools/page.mjs OUT page/sway.js PART=shots|others|hurt|rules CARS=royale+gekko SU=3   (W, H from the environment)
// How bodies move on their springs in the game (js/sway.js). Give all three arguments.
//   shots   CARS, the last one with suspension parts SU: standing, braking, full gas, a bend from the front and from behind, a landing, the seat
//   others  a rival, a police car and the traffic in a bend and braking
//   hurt    the first of CARS with a bent and with a gone wheel, in a bend
//   rules   the physics never hear of it, wheels stay down, a rewind and a film show the same body, casual mode stands still
const part = 'PART',
  ids = 'CARS'.split('+'),
  su = +'SU';
const out = [];
let bad = 0;
const ok = (v, t, m = '') => (out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`), v || bad++);
const { career: c, body: b } = C,
  DEG = 180 / Math.PI;
C.E.shop = () => {};
c.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.save = () => {};
C.E.busy = () => false;
C.E.lesson = () => false;
C.E.towed = () => {};
C.roam();
const shoot = async (car, at, name, fov = 37) => {
  const m = car.group.matrixWorld,
    V = p => C.E.hero().group.position.clone().set(...p).applyMatrix4(m),
    pos = V(at.slice(0, 3)),
    look = V(at.slice(3)),
    { update } = D.rig;
  D.rig.update = function (st) {
    const cam = update.call(this, st);
    cam.position.copy(pos);
    cam.lookAt(look);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    return cam;
  };
  D.frame(0, true);
  D.frame(0, true);
  await snap(name);
  D.rig.update = update;
};
const SIDE = [-5, 0.7, 0.1, 0, 0.6, 0.05],
  FRONT = [1.1, 0.7, -7.4, 0, 0.62, 0],
  BACK = [-1.2, 0.85, 7.6, 0, 0.62, 0],
  told = () => `pitch ${(S.pitch * DEG).toFixed(1)} roll ${(S.roll * DEG).toFixed(1)} heave ${(S.heave * 100).toFixed(1)} cm`;
const alone = () => {
  C.police.step = () => {};
  C.legend.step = () => {};
  C.battle.update = () => {};
  C.traffic = () => {};
  for (const t of C.E.traffic) C.drop(t);
};
/** On until something is at its most */
const until = (keys, most, sec, f) => {
  for (let t = 0; t < sec; t += 1 / 60) {
    step(1 / 61, keys);
    if (t > 0.1 && f()) return t;
  }
  return most;
};
if (part === 'shots') {
  alone();
  for (const id of ids) {
    if (!c.state.cars[id]) c.addCar ? c.addCar(id) : (c.state.cars[id] = { parts: {} });
    c.state.current = id;
    c.state.cars[id].parts = id === ids.at(-1) && su ? { suspension: su } : {};
    C.fit();
    const say = n => out.push(`${id} ${n}: ${told()}`);
    C.put(0, 690, -2.1, 0);
    step(1.5);
    say('stands');
    await shoot(D.hero(), SIDE, id + '-1-stands');
    C.put(0, 560, -2.1, 30);
    step(0.4, { gas: true });
    let p = 1;
    until({ brake: true }, 0, 1.2, () => (S.pitch > p ? true : ((p = S.pitch), false)));
    say('brakes');
    await shoot(D.hero(), SIDE, id + '-2-brakes');
    await shoot(D.hero(), FRONT, id + '-2-brakes-front');
    C.put(0, 690, -2.1, 3);
    step(0.55, { gas: true });
    say('gas');
    await shoot(D.hero(), SIDE, id + '-3-gas');
    C.put(0, 690, -5.4, 24);
    step(0.3, { gas: true });
    step(0.62, { right: true, gas: true });
    say('bend');
    await shoot(D.hero(), FRONT, id + '-4-bend-front');
    await shoot(D.hero(), BACK, id + '-4-bend-back');
    D.rig.set(2);
    D.rig.snap = true;
    D.frame(0, true);
    await snap(id + '-5-seat');
    D.rig.set(0);
    C.put(3, 520, -2.1, 34, 'showa');
    step(0.3, { gas: true });
    Object.assign(C.crest, { h: 0.9, vy: 0.5, air: true });
    step(0.25, { gas: true });
    say('in the air');
    await shoot(D.hero(), SIDE, id + '-6-air');
    until({ gas: true }, 0, 2, () => !C.crest.air);
    let h = 9;
    until({ gas: true }, 0, 0.5, () => (S.heave > h ? true : ((h = S.heave), false)));
    say('lands');
    await shoot(D.hero(), SIDE, id + '-7-lands');
  }
}
if (part === 'hurt') {
  // a bad front wheel, a bent frame and the springs at once
  alone();
  const { whole, settle } = await import('./js/harm.js');
  c.addCar?.(ids[0]);
  c.state.current = ids[0];
  C.fit();
  for (const [n, o] of [
    ['bent', { front: 0.7, fr: 0.6, frame: 0.4, right: 0.4 }],
    ['rim', { front: 0.9, fr: 0.95, rl: 0.5, frame: 0.8, right: 0.6 }],
  ]) {
    C.put(0, 690, -5.4, 24);
    Object.assign(whole(C.harm), o);
    settle(C.harm);
    let shake = 0,
      last = S.roll;
    step(0.5, { gas: true }, () => ((shake = Math.max(shake, Math.abs(S.roll - last))), (last = S.roll)));
    step(0.6, { right: true, gas: true });
    out.push(`${n}: ${told()}, trembles ${(shake * DEG).toFixed(2)} a step`);
    await shoot(D.hero(), FRONT, n + '-front');
    await shoot(D.hero(), SIDE.map((x, i) => (i ? x : -x)), n + '-side');
  }
}
if (part === 'others') {
  c.state.cars.tsubame.parts = {};
  C.fit();
  C.legend.step = C.police.step = () => {};
  C.start('race2');
  C.mode = 'run';
  C.t0 = 0;
  let most = { roll: 0, pitch: 0 };
  const near = () => D.rig.cam.position.copy(D.hero().group.position); // no picture is drawn, so no camera follows
  step(9, { gas: true }, () => {
    near();
    for (const r of C.rivals) {
      most.roll = Math.max(most.roll, Math.abs(r.o.sway.roll));
      most.pitch = Math.max(most.pitch, Math.abs(r.o.sway.pitch));
    }
  });
  out.push(`rivals: lean ${(most.roll * DEG).toFixed(1)}, nod ${(most.pitch * DEG).toFixed(1)}`);
  ok(most.roll > 0.002 && most.pitch > 0.004, 'rivals move');
  C.quit?.();
  C.roam();
  C.put(3, 520, -2.1, 14, 'showa');
  most = { roll: 0, pitch: 0 };
  let who = null;
  step(14, { gas: true }, () => {
    near();
    if (b.u > 13) b.u = 13;
    for (const t of C.E.traffic) {
      const q = t.o.fine?.sway;
      if (!t.on || !q) continue;
      most.roll = Math.max(most.roll, Math.abs(q.roll));
      if (Math.abs(q.pitch) > most.pitch) ((most.pitch = Math.abs(q.pitch)), (who = t.o));
    }
  });
  out.push(`traffic: lean ${(most.roll * DEG).toFixed(1)}, nod ${(most.pitch * DEG).toFixed(1)}`);
  ok(most.pitch > 0.004, 'traffic moves');
  const u = C.police.unit(0);
  C.police.sendOut(u, C.road, b.s + 9, b.lat, 0, 1);
  let turn = 0;
  const from = u.o.group;
  D.pose(1 / 60);
  near();
  for (let k = 0; k < 40; k++) {
    // round a bend at 15 m/s, by hand
    turn += 0.5 / 60;
    from.visible = true;
    from.rotation.y -= 0.5 / 60;
    from.position.x += Math.sin(-from.rotation.y) * 0.25;
    from.position.z -= Math.cos(-from.rotation.y) * 0.25;
    C.sway.frame(1 / 60);
  }
  u.o.update({ dt: 0, speed: 15, t: 1 });
  out.push(`police: lean ${(u.o.fine.sway.roll * DEG).toFixed(1)}`);
  ok(u.o.fine.sway.roll > 0.01, 'a police car leans out of its bend');
  await shoot(u.o, BACK, 'police');
  void who;
}
if (part === 'rules') {
  alone();
  const drive = () => {
    C.put(0, 560, -2.1, 25);
    b.nitro = 0;
    step(1.2, { gas: true });
    step(0.5, { right: true, gas: true });
    step(0.5, { left: true });
    step(0.8, { brake: true });
    return [b.s, b.lat, b.psi, b.u, b.w, b.r, b.rpm].join();
  };
  const one = drive(),
    was = C.sway.step;
  C.sway.step = () => {};
  const two = drive();
  C.sway.step = was;
  ok(one === two, 'the drive is the same without it');
  drive();
  const w = D.hero().parts.wheels.map(o => o.p.getWorldPosition(D.hero().group.position.clone()).y);
  ok(Math.max(...w) - Math.min(...w) < 0.002, 'all four wheels stay down', w.map(x => x.toFixed(3)).join(' '));
  // a rewind
  C.rewind.clear();
  C.put(0, 560, -2.1, 25);
  step(0.5, { gas: true });
  const { Tape, world } = await import('./js/rewind.js'),
    T = new Tape(2),
    list = r => world(r, C, C.rewind);
  T.keep(1, list);
  const go = () => (step(0.6, { right: true, gas: true }), step(0.4, { brake: true }), [S.pitch, S.roll, S.heave, b.s, b.r].join());
  const a = go();
  T.put(0, list);
  C.sync(0);
  ok(a === go(), 'a rewind shows the same body', a);
  // a film
  C.start('clock1');
  C.mode = 'run';
  C.t0 = 0;
  step(4, { gas: true });
  step(0.5, { brake: true });
  const now = [S.pitch, S.roll, S.heave];
  C.mode = 'done';
  ok(C.replay.ready, 'there is a film');
  C.replay.start(() => {});
  C.replay.t = C.replay.tape.time(C.replay.tape.n - 1);
  C.replay.show(0);
  ok(Math.abs(S.pitch - now[0]) < 0.012 && S.pitch < -0.004, 'a film shows it dive', `${S.pitch.toFixed(4)} against ${now[0].toFixed(4)}`);
  D.pose(0);
  ok(Math.abs(D.hero().parts.body.rotation.x - S.pitch) < 1e-3, 'and poses the body with it', `${D.hero().parts.body.rotation.x} ${S.pitch}`);
  C.replay.leave();
  ok(S.pitch === now[0] && S.heave === now[2], 'and puts it back');
  // the seat over a long drive: how much the picture tilts by itself on a straight road at a steady speed
  C.roam();
  C.fit();
  C.traffic = () => {};
  window.D_ = D;
  eval(PILOT);
  const { profile } = await import('./js/drive.js'),
    prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }).map(v => Math.min(v, 32));
  D.rig.set(2);
  for (const di of [0, 1]) {
    C.E.enter(di);
    C.put(di, 700, -2.1, 32);
    const seen = [];
    step(10, {}, () => {
      pilot(C, S, { prof, k: 1 });
      seen.push([S.pitch * 0.4 * DEG, S.roll * 0.42 * DEG]);
    });
    // what is left once the slow lean of a bend is taken away (half a second either side) is what tires
    let most = 0,
      rate = 0,
      sum = 0,
      n = 0;
    for (let k = 90; k < seen.length - 30; k++) {
      const far = seen.slice(k - 30, k + 31),
        d = [0, 1].map(i => seen[k][i] - far.reduce((a, v) => a + v[i], 0) / far.length);
      most = Math.max(most, Math.hypot(...seen[k]));
      rate = Math.max(rate, Math.hypot(seen[k][0] - seen[k - 1][0], seen[k][1] - seen[k - 1][1]) * 60);
      sum += d[0] ** 2 + d[1] ** 2;
      n++;
    }
    const buzz = Math.sqrt(sum / n);
    out.push(`seat at 115 km/h, district ${di}: leans ${most.toFixed(2)} degrees at most, trembles ${buzz.toFixed(3)}, turns ${rate.toFixed(1)} a second`);
    ok(most < 1.5 && buzz < 0.12 && rate < 5, 'a calm seat');
  }
  D.rig.set(0);
  // casual
  D.casual?.();
  D.pose(1 / 60);
  const { body } = D.hero().parts;
  ok(!S.camp && body.position.y === 0, 'casual mode knows nothing of it');
}
return out.join('\n') + `\n${bad ? bad + ' BAD' : 'all ok'}`;
