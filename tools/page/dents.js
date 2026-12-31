// PORT=8123 node tools/page.mjs OUT page/dents.js PART=rules|look|road|sound|all ONLY=all   (W, H, TOUCH, DPR from the environment)
// Damage you can see on the cars (js/dents.js). Give both arguments.
//   rules  whom it is on: police, rivals, yours, a borrowed car, casual mode; gone with the harm; no chance drawn for a sound car; the wheels;
//          bumpers, bonnet and glass, nothing of them left behind; what is heard;
//          a sound car after damage is drawn as before it (0 pixels); a film shows the damage of each moment; smoke only from who should
//   look   close stills of one car, five states each, from the front and the back: ONLY=police+rival+hero or all
//   road   the chase camera with a chase about, smoking, and the seat
//   sound  each noise of a wreck as a sound file, its loudness beside the engine's: for f in tools/out/*-wav.png; do mv $f ${f%-wav.png}.wav; done
//   all    every car there is, wrecked, from the front: broken shapes, wheels through the arches
const part = 'PART',
  only = 'ONLY';
const { PARTS, whole, settle } = await import('./js/harm.js');
const { RECORDS } = await import('./js/carlist.js');
const out = [];
let bad = 0;
const ok = (v, t, m = '') => (out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`), v || bad++);
const mend = h => Object.assign(whole(h), { cooler: 0, gearbox: 0, brakes: 0, steering: 0, heat: 0 });
const harm = (o = {}) => settle(Object.assign(mend(), o));
const STATES = {
  0: harm(),
  1: harm({ front: 0.3, right: 0.25, engine: 0.3, frame: 0.1, fr: 0.2 }),
  2: harm({ front: 0.65, right: 0.5, engine: 0.55, frame: 0.4, fr: 0.6, rear: 0.6, cooler: 0.6, steering: 0.5, brakes: 0.4 }),
  3: harm({ front: 1, right: 0.9, left: 0.4, rear: 0.7, engine: 0.9, frame: 0.8, fr: 0.95, rl: 0.5, cooler: 1, steering: 0.8, brakes: 0.9, heat: 0.9 }),
};
const { career: c, body: b } = C;
C.E.shop = () => {};
c.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.save = () => {};
C.E.busy = () => false;
C.E.lesson = () => false;
C.roam();
C.fit();
C.police.step = () => {};
C.legend.step = () => {};
C.battle.update = () => {};
const pixels = async () => {
  for (let i = 0; i < 14; i++) D.frame(0, true); // the reflections take turns
  const g = document.createElement('canvas'),
    v = document.getElementById('view');
  g.width = v.width;
  g.height = v.height;
  const x = g.getContext('2d');
  x.drawImage(v, 0, 0);
  return x.getImageData(0, 0, g.width, g.height).data;
};
const free = (car, at) => {
  // the camera beside a car, looking at it
  const m = car.group.matrixWorld,
    V = p => C.E.hero().group.position.clone().set(...p).applyMatrix4(m);
  return { pos: V(at.slice(0, 3)), look: V(at.slice(3)) };
};
const shoot = async (car, at, name) => {
  const { pos, look } = free(car, at),
    film = () => null;
  const update = D.rig.update;
  D.rig.update = function (st) {
    const cam = update.call(this, st);
    cam.position.copy(pos);
    cam.lookAt(look);
    cam.fov = 36;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    return cam;
  };
  D.frame(0.016, true);
  await snap(name);
  D.rig.update = update;
};
const want = n => only === 'all' || only.split('+').includes(n);
if (part === 'look') {
  C.traffic = () => {};
  for (const t of C.E.traffic) C.drop?.(t);
  C.put(0, 690, -2.1, 0);
  step(0.1);
  const police = kind => {
      const u = C.police.unit(kind);
      C.police.sendOut(u, C.road, b.s + 8, -2.1, 0, 1);
      return u;
    },
    set = [];
  if (want('police')) set.push(['police', police(0)]);
  if (want('swift')) set.push(['swift', police(1)]);
  for (const [n, u] of set) {
    for (const k in STATES) {
      Object.assign(u.h.harm, STATES[k]);
      u.o.group.visible = true;
      for (let i = 0; i < 20; i++) u.o.update({ dt: 0.03, t: i, speed: 0, siren: 0.95, flash: 1 });
      await shoot(u.o, [3.4, 1.35, -4.6, 0, 0.55, -0.3], `${n}-${k}`);
      if (k === '3') await shoot(u.o, [-3.6, 1.35, 4.8, 0, 0.55, 0.3], `${n}-${k}b`);
    }
    C.police.dismiss(u);
  }
  if (want('hero'))
    for (const id of ['tsubame', 'royale']) {
      if (!c.state.cars[id]) c.addCar?.(id);
      c.state.current = id;
      C.fit();
      for (const k in STATES) {
        Object.assign(C.harm, STATES[k]);
        D.pose(0.016);
        await shoot(C.E.hero(), [3.4, 1.35, -4.6, 0, 0.55, -0.3], `${id}-${k}`);
        if (k === '3') await shoot(C.E.hero(), [-3.6, 1.35, 4.8, 0, 0.55, 0.3], `${id}-${k}b`);
      }
      mend(C.harm);
    }
}
if (part === 'all' || (part === 'look' && want('rival'))) {
  C.traffic = () => {};
  C.put(0, 690, -2.1, 0);
  step(0.1);
  const ids = part === 'all' ? RECORDS.map(r => r.id) : ['kagero'];
  for (const id of ids) {
    const o = C.poolCar(id),
      r = { o, harm: harm(), r: { id, car: id, name: id } };
    o.setLook({ paint: 3 });
    C.rivals = [r];
    o.group.visible = true;
    const at = C.path.at(b.s + 9);
    o.group.position.set(at.x + Math.cos(at.a) * -2.1, 0, at.z + Math.sin(at.a) * -2.1);
    o.group.rotation.set(0, -at.a, 0);
    o.group.updateMatrixWorld(true);
    for (const k of part === 'all' ? [2, 3] : [0, 1, 2, 3]) {
      Object.assign(r.harm, STATES[k]);
      o.update({ dt: 0.016, t: 1, speed: 0, lights: true });
      D.pose(0);
      o.update({ dt: 0.016, t: 1, speed: 0, lights: true });
      await shoot(o, [3.4, 1.35, -4.6, 0, 0.55, -0.3], `rival-${id}-${k}`);
      if (part !== 'all' && k === 3) await shoot(o, [-3.6, 1.35, 4.8, 0, 0.55, 0.3], `rival-${id}-${k}b`);
    }
    o.group.visible = false;
    C.rivals = [];
    D.pose(0);
  }
}
if (part === 'road') {
  C.put(0, 700, -2.1, 25);
  C.read = () => Object.assign(C.inp, { steer: Math.max(-1, Math.min(1, (-2.1 - b.lat) * 0.3 - Math.sin(b.psi) * 2)), gas: b.speed < 25 ? 0.8 : 0, brake: 0, hand: 0, nos: 0 });
  [0, 1, 2].forEach((k, i) => C.police.sendOut(C.police.unit(k), C.road, b.s + [11, 19, 30][i], [-5.4, -2.1, -5.4][i], 25, 1));
  const us = C.police.units.filter(u => u.busy);
  C.police.step = () => {};
  const go = sec => {
    for (let t = 0; t < sec; t += 1 / 60) {
      step(1 / 60);
      us.forEach((u, i) => {
        const g = u.o.group,
          p = C.path.at(b.s + [11, 19, 30][i]);
        g.visible = true;
        g.position.set(p.x + Math.cos(p.a) * [-5.4, -2.1, -5.4][i], 0, p.z + Math.sin(p.a) * [-5.4, -2.1, -5.4][i]);
        g.rotation.set(0, -p.a, 0);
        g.updateMatrixWorld(true);
        u.o.update({ dt: 1 / 60, t: S.t, speed: b.speed, siren: 0.95, flash: 1 });
      });
      C.dents.frame(1 / 60);
      C.E.fx.update(1 / 60, D.rig.cam, S.t);
    }
  };
  us.forEach((u, i) => Object.assign(u.h.harm, [STATES[3], STATES[2], STATES[1]][i]));
  go(2);
  D.rig.snap = true;
  await snap('road-police');
  Object.assign(C.harm, STATES[2]);
  go(2);
  await snap('road-own-half');
  Object.assign(C.harm, STATES[3]);
  go(2);
  await snap('road-own-bad');
  D.rig.set?.(D.rig.constructor.CAMS?.findIndex?.(x => x.id === 'cockpit') ?? 3);
  go(1);
  D.rig.snap = true;
  await snap('road-seat');
}
if (part === 'rules') {
  C.traffic = () => {};
  C.put(0, 690, -2.1, 0);
  step(0.2);
  const hero = C.E.hero(),
    d = C.dents.ready(hero);
  D.rig.snap = true;
  S.t = 5;
  const before = await pixels(),
    same = (a, z) => {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if (a[i] !== z[i] || a[i + 1] !== z[i + 1] || a[i + 2] !== z[i + 2]) n++;
      return n;
    };
  const again = await pixels();
  ok(same(before, again) === 0, 'two pictures of a sound car are alike', same(before, again));
  Object.assign(C.harm, STATES[3]);
  const hurt = await pixels();
  ok(d.on && same(before, hurt) > 300, 'your own car shows its damage', same(before, hurt) + ' pixels');
  mend(C.harm);
  const after = await pixels();
  ok(!d.on && same(before, after) === 0, 'and none of it once it is whole', same(before, after));
  const { random } = Math;
  let n = 0;
  Math.random = () => (n++, random());
  C.dents.frame(1 / 60);
  ok(!n, 'no chance drawn for sound cars');
  C.harm.engine = 0.2;
  C.dents.frame(1 / 60);
  n = 0; // (the pieces that may come loose were made just now)
  for (let i = 0; i < 60; i++) C.dents.frame(1 / 60);
  ok(!n, 'no smoke at 20 % of the engine');
  C.harm.engine = 0.3;
  for (let i = 0; i < 60; i++) C.dents.frame(1 / 60);
  ok(n > 0, 'smoke at 30 %');
  Math.random = random;
  mend(C.harm);
  C.harm.front = 0.5;
  C.dents.frame(0);
  Object.defineProperty(C.school, 'on', { value: true, configurable: true });
  C.dents.frame(0);
  ok(!d.on, 'nothing in a borrowed car');
  delete C.school.on;
  C.dents.frame(0);
  ok(d.on, 'back in your own');
  C.dents.clear();
  ok(!d.on, 'nothing in casual mode');
  mend(C.harm);
  // police: a car put away wounded comes back sound
  const u = C.police.unit(0);
  C.police.sendOut(u, C.road, b.s + 9, -2.1, 0, 1);
  Object.assign(u.h.harm, STATES[3]);
  C.dents.frame(0);
  const du = C.dents.ready(u.o);
  ok(du.on && du.w[1] > 0.9, 'a police car shows its own');
  const M = u.o.group.matrix.clone();
  u.o.update({ dt: 0, t: 0, speed: 0 });
  u.o.fine.wheels.getMatrixAt(1, M);
  const y1 = M.elements[13];
  u.o.update({ dt: 0, t: 0, speed: 0 });
  u.o.fine.wheels.getMatrixAt(1, M);
  ok(Math.abs(M.elements[1]) > 0.05 && Math.abs(M.elements[13] - y1) < 1e-6, 'its wheel leans, and no further each frame');
  C.police.dismiss(u);
  C.dents.frame(0);
  ok(!du.on, 'and nothing once it has gone home');
  const other = C.police.unit(0);
  ok(!C.dents.ready(other.o).on, 'the next one out is sound');
  // what comes loose
  const go = (car, h, n) => {
    for (let i = 0; i < n; i++) {
      D.rig.cam.position.copy(car.group.position);
      C.dents.frame(1 / 60);
    }
    return C.dents.ready(car).pieces.map(p => p.state).join('');
  };
  mend(C.harm);
  C.harm.front = C.harm.rear = 0.6;
  ok(go(hero, 0, 20) === '110', 'both bumpers hang');
  C.harm.front = 0.95;
  ok(go(hero, 0, 5) === '211', 'the front one flies off, the bonnet is loose');
  ok(go(hero, 0, 300) === '311', 'and is gone after a while');
  C.harm.front = 0.6;
  ok(go(hero, 0, 2) === '110', 'a rewind puts it back');
  const kids = () => hero.group.parent.children.length;
  C.harm.front = 0.95;
  go(hero, 0, 20);
  const k1 = (go(hero, 0, 5), kids());
  mend(C.harm);
  C.dents.frame(0);
  ok(!d.pieces.some(p => p.state || p.behind.visible || p.hinge.parent) && kids() === k1 - 1, 'nothing left behind once it is whole');
  C.harm.front = 1;
  C.dents.frame(1 / 60);
  C.dents.clear();
  ok(!d.pieces.some(p => p.state), 'nor in casual mode');
  mend(C.harm);
  // a repair of the bodywork alone
  const { LOOKS } = await import('./js/dents.js');
  Object.assign(C.harm, { engine: 0.6, frame: 0.6, fl: 0.5, front: 0.95, rear: 0.95, left: 0.9, right: 0.9 });
  go(hero, 0, 2);
  for (const k of LOOKS) C.harm[k] = 0;
  ok(go(hero, 0, 2) === '000' && d.u.uPane.value.lengthSq() + d.u.uSkin.value.lengthSq() === 0 && d.u.uHurtE.value === 0.6, 'bodywork repaired: dents, glass and bumpers whole, the engine still bad');
  mend(C.harm);
  // what is heard
  const said = [];
  C.E.P.wreck = (i, q) => said.push([i, q.on, q.rough, q.flap, q.rim, q.drag]);
  C.dents.frame(1 / 60);
  C.dents.sound(true);
  ok(!said.some(x => x[1]), 'a sound car makes no noise');
  Object.assign(C.harm, { engine: 0.6, rl: 0.6, rr: 0.9, rear: 0.6 });
  C.put(0, 690, -2.1, 20);
  go(hero, 0, 3);
  said.length = 0;
  C.dents.sound(true);
  ok(said[0][1] && said[0].slice(2).every(x => x > 0), 'a wreck is heard', said[0].join(' '));
  C.dents.sound(false);
  ok(!said.at(-2)[1], 'and not in a menu');
  mend(C.harm);
  delete C.E.P.wreck;
  // a film: damage taken in the middle of an event
  C.start('hello');
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) (step(1 / 30), D.pose(1 / 60));
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0.4, brake: 0, hand: 0, nos: 0 });
  step(4);
  const T = C.replay.clock;
  C.harm.rear = 0.6;
  step(4);
  C.replay.on = true;
  const at = t => ((C.replay.t = t), C.replay.harmOf(C.E.hero(), true)?.rear || 0);
  ok(at(T - 1) === 0 && at(T + 1) === 0.6, 'a film shows the damage of each moment', `${at(T - 1)} then ${at(T + 1)}`);
  C.replay.on = false;
  // the police car you drive on a night patrol, and a runaway
  C.roam();
  C.start('patrol1');
  for (let i = 0; i < 900 && C.mode !== 'run'; i++) (step(1 / 30), D.pose(1 / 60));
  const badge = C.E.badge(),
    him = C.job.cars[0];
  C.harm.rear = 0.7;
  him.harm.engine = 0.9;
  D.frame(1 / 60, true);
  ok(badge && C.dents.ready(badge).on && C.dents.ready(him.o).on, 'on a night patrol: your police car and the runaway');
  await snap('patrol');
}
if (part === 'sound') {
  const { default: Music } = await import('/js/music.js'),
    rate = 32000;
  const render = async (secs, make) => {
    const ac = new OfflineAudioContext(2, rate * secs, rate),
      band = Music.band(ac),
      tick = make(band, ac);
    for (let t = 0; t < secs; t += 1 / 40) tick?.(t + 0.01);
    return ac.startRendering();
  };
  const wav = async (name, buf) => {
    const L = buf.getChannelData(0),
      Rt = buf.getChannelData(1),
      bytes = new Uint8Array(44 + L.length * 4),
      v = new DataView(bytes.buffer),
      txt = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    txt(0, 'RIFF');
    v.setUint32(4, 36 + L.length * 4, true);
    txt(8, 'WAVEfmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 2, true);
    v.setUint32(24, rate, true);
    v.setUint32(28, rate * 4, true);
    v.setUint16(32, 4, true);
    v.setUint16(34, 16, true);
    txt(36, 'data');
    v.setUint32(40, L.length * 4, true);
    let peak = 0,
      sq = 0;
    for (let i = 0; i < L.length; i++) {
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rt[i])) * 32767, true);
      peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rt[i]));
      sq += L[i] * L[i] + Rt[i] * Rt[i];
    }
    const url = await new Promise(r => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(new Blob([bytes], { type: 'audio/wav' }));
    });
    await save(name + '-wav', url);
    const rms = Math.sqrt(sq / L.length / 2);
    out.push(`${name}: ${(L.length / rate).toFixed(1)} s, peak ${peak.toFixed(3)}, loudness ${(20 * Math.log10(rms + 1e-9)).toFixed(1)} dB`);
    return { peak, rms };
  };
  const calm = { on: true, vol: 1, pan: 0, inside: 0, rough: 0, rpm: 4200, rate: 13, speed: 0.55, flap: 0, rim: 0, drag: 0, squeal: 0, grate: 0 },
    motor = rough => (b, ac) => ((r => t => r.set({ on: true, voice: 'four', rpm: 3500 + 300 * Math.sin(t), redline: 7500, load: 0.7, rough }, t))(Music.engineRig(b))),
    rig = o => (b, ac) => ((r => t => r.set({ ...calm, ...o, grate: o.grate && t % 1.5 < 0.03 ? o.grate : 0 }, t))(Music.wreckRig(b))),
    ref = await wav('engine-sound', await render(4, motor(0))),
    db = x => 20 * Math.log10(x.rms / ref.rms);
  await wav('engine-rough', await render(4, motor(1)));
  for (const [n, o] of Object.entries({ knock: { rough: 1 }, flap: { flap: 1 }, rim: { rim: 1 }, drag: { drag: 1 }, squeal: { squeal: 1 }, gears: { grate: 1 }, everything: { rough: 1, flap: 1, rim: 1, drag: 1, squeal: 1, grate: 1 } })) {
    const x = await wav('wreck-' + n, await render(4, rig(o)));
    ok(x.rms > 0 && x.peak < 0.9 && db(x) > -26 && db(x) < 3, `${n}: beside the engine`, db(x).toFixed(1) + ' dB');
  }
  const none = await render(1, rig({}));
  ok(Math.max(...none.getChannelData(0)) < 1e-4, 'silent when nothing is broken');
}
out.push(bad ? 'FAILED ' + bad : 'all right');
return out.join('\n');
