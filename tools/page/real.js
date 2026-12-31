// PORT=8123 node tools/page.mjs OUT page/real.js ONLY=all CARX=tsubame   (W, H, TOUCH from the environment)
// Real handling (js/real.js, js/real-ui.js) as stills: `disc` stock and fitted brakes from beside, `lock` a full pedal without anti-lock,
// `spin` full gas without traction control, `road` hot brakes from behind on a wet road, `hud` the display in its states,
// `film` what a film replay shows of it, `sound` each noise as a sound file. ONLY=disc+hud. Give both arguments.
const only = 'ONLY',
  car = 'CARX',
  want = n => only === 'all' || only.split('+').includes(n),
  out = [],
  { career: c, body: b, real, feel, house } = C;
let bad = 0;
const ok = (v, t, m = '') => (out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`), v || bad++);
c.pickStarter('tsubame');
if (car !== 'tsubame') c.addCar?.(car);
c.state.current = car;
C.enterMode();
S.run = true;
C.save = () => {};
C.E.busy = () => false;
C.E.lesson = () => false;
C.roam();
C.fit();
for (const x of [C.police, C.legend, C.bays]) if (x) x.step = () => {};
C.battle.update = () => {};
C.traffic = () => {};
for (const t of C.E.traffic) C.drop?.(t);
const rule = (brakes, traction) => house.force({ handling: 'real', brakes, traction });
const free = async (at, name, fov = 34) => {
  const m = C.E.hero().group.matrixWorld,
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
  for (let i = 0; i < 6; i++) D.frame(0.001, true);
  await snap(name);
  D.rig.update = update;
};
const go = (s, v, keys, sec) => {
  C.put(1, s, -2.1, v);
  D.rig.snap = true;
  step(0.3, { gas: 1 }, () => D.frame(1 / 60));
  step(sec, keys, () => D.frame(1 / 60));
};
const heat = (f, r) => ((real.d[0] = f), (real.d[1] = r));
if (want('disc')) {
  rule('anti', 'on');
  for (const [n, brakes, f] of [
    ['stock-dull', 0, 450],
    ['stock-hot', 0, 640],
    ['fitted', 2, 640],
    ['best', 3, 780],
  ]) {
    c.state.cars[car].parts.brakes = brakes;
    C.fit();
    C.put(1, 690, -2.1, 0);
    step(0.1);
    heat(f, f - 90);
    await free([-3.1, 0.62, -2.7, -0.72, 0.34, -1.15], 'disc-' + n, 30);
  }
  C.body.u = 30;
  heat(700, 560);
  await free([-3.6, 0.8, -3.2, -0.6, 0.45, -0.2], 'disc-moving', 40);
}
if (want('road')) {
  rule('anti', 'on');
  S.rain = 1;
  S.wantRain = true;
  C.put(1, 690, -2.1, 30);
  step(0.4, { gas: 1 }, () => D.frame(1 / 60));
  heat(760, 640);
  S.brake = 1;
  await free([-3.4, 1.0, 5.2, 0, 0.35, -0.6], 'road', 40);
  S.rain = 0;
  S.wantRain = false;
}
if (want('lock')) {
  rule('lock', 'on');
  real.reset(70);
  go(500, 42, { brake: 1 }, 1.35);
  ok(Math.max(...real.l) > 0.8, 'the wheels lock', real.l.map(x => x.toFixed(2)).join(' '));
  await free([-4.6, 1.5, -5.4, 0.2, 0.4, 0.8], 'lock-front', 42);
  D.rig.snap = true;
  for (let i = 0; i < 4; i++) D.frame(0.001);
  await snap('lock-chase');
}
if (want('spin')) {
  rule('anti', 'off');
  C.put(1, 640, -2.1, 0);
  real.reset(70);
  D.rig.snap = true;
  step(1.1, { gas: 1 }, () => D.frame(1 / 60));
  ok(Math.max(...real.s) > 1, 'the wheels spin', real.s.map(x => x.toFixed(1)).join(' '));
  await free([-4.2, 1.2, 4.4, 0, 0.4, 1.2], 'spin', 42);
}
if (want('hud')) {
  rule('lock', 'off');
  go(500, 40, { gas: 1 }, 0.4);
  const say = async (name, f) => {
    f();
    feel.word = null;
    const { hud } = C;
    for (let i = 0; i < 3; i++) (f(), D.menu().hud(C.hud()));
    await new Promise(r => setTimeout(r, 180));
    f();
    D.menu().hud(C.hud());
    out.push(name + ': ' + document.querySelector('.hud-tyres').innerText.replace(/\n/g, ' | '));
    D.frame(0.001, true);
    await photo('hud-' + name);
  };
  const clean = () => (real.reset(82), (feel.chill = 0), feel.word);
  await say('locked', () => (clean(), real.l.fill(1, 0, 2), (real.d[0] = 380)));
  await say('fading', () => (clean(), real.w.fill(0.3), (real.t[0] = 125), heat(560, 420)));
  await say('hot', () => (clean(), (real.t[2] = 150), (real.t[3] = 138), real.w.fill(0.6, 2, 4)));
}
if (want('sound')) {
  const WAVES = true;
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
    if (WAVES) await save(name + '-wav', url);
    const rms = Math.sqrt(sq / L.length / 2);
    out.push(`${name}: ${(L.length / rate).toFixed(1)} s, peak ${peak.toFixed(3)}, loudness ${(20 * Math.log10(rms + 1e-9)).toFixed(1)} dB`);
    return { peak, rms };
  };
  const quiet = { on: true, lock: 0, spin: 0, abs: 0, v: 25, rain: 0, inside: false },
    rig = o => (b, ac) => ((r => t => r.set({ ...quiet, ...o }, t))(Music.tyreRig(b))),
    motor = (b, ac) => ((r => t => r.set({ on: true, voice: 'four', rpm: 3500 + 300 * Math.sin(t), redline: 7500, load: 0.7, rough: 0 }, t))(Music.engineRig(b))),
    ref = await wav('engine', await render(3, motor)),
    db = x => 20 * Math.log10(x.rms / ref.rms);
  for (const [n, o] of Object.entries({ lock: { lock: 1 }, spin: { spin: 0.8 }, abs: { abs: 1 }, 'abs-inside': { abs: 1, inside: true } })) {
    const x = await wav('tyres-' + n, await render(3, rig(o)));
    ok(x.rms > 0 && x.peak < 0.9 && db(x) > -20 && db(x) < 3, `${n}: beside the engine`, db(x).toFixed(1) + ' dB');
  }
  const none = await render(1, rig({}));
  ok(Math.max(...none.getChannelData(0)) < 1e-4, 'silent when nothing locks or spins');
}
if (want('film')) {
  const { replay } = C;
  replay.make?.();
  replay.view ||= {};
  ok(typeof replay.view === 'object', 'a film has its own numbers');
  real.four.splice(0, 4, 0.6, 0, 0, 1);
  replay.view.marks = feel.packed;
  const was = Object.getOwnPropertyDescriptor(replay, 'on');
  Object.defineProperty(replay, 'on', { value: true, configurable: true });
  ok(feel.four.join() === '0.6,0,0,1', 'and shows the marks of each wheel');
  delete replay.on;
  if (was) Object.defineProperty(replay, 'on', was);
}
house.force({ handling: 'normal', brakes: 'anti', traction: 'on' });
C.E.hero();
feel.frame(0.016);
ok(!feel.four && feel.discs.every(m => !m.visible), 'nothing of it with the rule off');
return out.join('\n') + `\n${bad ? bad + ' BAD' : 'all right'}`;
