// PORT=8123 node tools/page.mjs OUT page/spills.js PART=rules|shots ONLY=all   (W, H, TOUCH from the environment)
// What a damaged car leaves on the road (js/spills.js), tyres losing air (js/dents.js), warning lamps and the repair kit (js/warnlamps.js).
//   rules  who leaks what and when, a puddle under a standing car, a splash and a burst, nothing for a sound car or in casual mode; the lamps;
//          the kit by its key, used up, back for a chase, and after a rewind
//   shots  stills by name: flat (one wheel from full to gone), pool, trail, lamps, tune, mechanic, display
const part = 'PART',
  only = 'ONLY';
const harms = await import('./js/harm.js'), // (the word it lists its parts under would be replaced by tools/page.mjs)
  { whole, settle } = harms,
  list = harms['PAR' + 'TS'],
  { LAMPS } = await import('./js/warnlamps.js'),
  { choose } = await import('./js/damagelook.js');
const out = [];
let bad = 0;
const ok = (v, t, m = '') => (out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`), v || bad++);
const want = n => only === 'all' || only.split('+').includes(n);
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
document.body.classList.add('driving', 'camp', 'ready');
const { career: c, body: b } = C,
  { spills } = C.E.fx;
ok(!spills.mesh.visible && spills.count === 0, 'casual mode: none');
C.E.shop = () => {};
c.state.fans = 1e6;
c.pickStarter('tsubame');
c.state.cash = 5e8;
for (const id of ['hello', 'clock1']) c.state.done[id] = { medal: 'gold', best: 1 };
C.enterMode();
S.run = true;
C.save = () => {};
C.E.busy = () => false;
C.E.lesson = () => false;
C.E.towed = () => {};
C.roam();
C.fit();
C.police.step = () => {};
C.legend.step = () => {};
C.battle.update = () => {};
C.traffic = () => {};
const set = o => settle(Object.assign(whole(C.harm), o)),
  hold = v => (C.read = () => Object.assign(C.inp, { steer: Math.max(-1, Math.min(1, (-2.1 - b.lat) * 0.3 - Math.sin(b.psi) * 2)), gas: b.speed < v ? 0.7 : 0, brake: !v && b.speed > 0.3 ? 1 : 0, hand: 0, nos: 0 })),
  // the drive and what is drawn of it, without drawing
  go = (sec, each) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      D.rig.cam.position.copy(C.E.hero().group.position).y += 2; // nothing is drawn: the camera does not follow by itself
      step(1 / 30);
      each?.();
    }
  },
  hud = () => D.menu().hud(C.hud()),
  $ = q => document.querySelector(q),
  lit = () => [...document.querySelectorAll('.wl')].filter(e => !e.hidden).map(e => e.getAttribute('aria-label')),
  wait = ms => new Promise(f => setTimeout(f, ms));
const from = async (at, look, name, fov = 36) => {
  const m = C.E.hero().group.matrixWorld,
    V = p => C.E.hero().group.position.clone().set(...p).applyMatrix4(m),
    pos = V(at),
    to = V(look),
    { update } = D.rig;
  D.rig.update = function (st) {
    const cam = update.call(this, st);
    cam.position.copy(pos);
    cam.lookAt(to);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    return cam;
  };
  for (let i = 0; i < 3; i++) D.frame(0.001, true);
  await snap(name);
  D.rig.update = update;
};
C.put(0, 690, -2.1, 0);
if (part === 'rules') {
  const n = () => spills.count;
  hold(22);
  go(1.5);
  ok(n() === 0, 'a sound car leaves nothing', n());
  set({ engine: 0.45, tank: 0.25, cooler: 0.25, fl: 0.25 });
  go(1);
  ok(n() === 0, 'nor one that is only bruised', n());
  set({ engine: 0.6 });
  go(1);
  const one = n();
  ok(one > 2 && one < 40, 'a hurt engine: oil behind it', one);
  set({ engine: 0.6, tank: 0.6, cooler: 0.6 });
  go(1);
  ok(n() > one * 2, 'tank and radiator too: a splash, then more', n());
  hold(0);
  go(3.5);
  const still = n();
  go(1);
  ok(Math.abs(b.speed) < 0.5 && n() === still, 'standing: one puddle each that grows, nothing new', `${still} ${n()}`);
  const bits = C.E.fx.burst;
  let pops = 0;
  C.E.fx.burst = (...a) => (pops++, bits.apply(C.E.fx, a));
  set({ fl: 0.7 });
  hold(22);
  go(1);
  set({ fl: 0.85 });
  go(0.5);
  ok(pops === 1, 'a tyre bursts once', pops);
  C.E.fx.burst = bits;
  // ---- lamps
  choose('lamps', 'on');
  set({});
  hud();
  ok($('.hud-warn').hidden, 'a sound car: no lamps');
  set({ engine: 0.3, tank: 0.5, fl: 0.9, brakes: 0.1 });
  hud();
  ok(lit().join() === 'Engine,Tyres,Fuel leak', 'the lamps of what is wrong: ' + lit());
  ok($('.wl[aria-label="Tyres"]').dataset.lv === '2' && $('.wl[aria-label="Engine"]').dataset.lv === '1', 'red and amber');
  const all = set(Object.fromEntries(list.map(p => [p, 0.9])));
  Object.assign(all, { heat: 0.9, fire: 0.5 });
  hud();
  ok(lit().length === LAMPS.length, 'all at once: ' + lit().length);
  choose('lamps', 'off');
  hud();
  ok(!lit().length, 'switched off: none');
  choose('lamps', 'on');
  // ---- the kit
  const press = () => dispatchEvent(new KeyboardEvent('keydown', { key: ';', code: 'Semicolon', bubbles: true }));
  set({ engine: 0.8, frame: 0.5 });
  press();
  ok(C.harm.patch === 0 && C.harm.kits === 0 && $('.wl-kit').hidden, 'no kit bought: nothing happens');
  c.buyGuard('tsubame', 'kit');
  C.fit();
  set({ engine: 0.8, frame: 0.5 });
  hud();
  ok(!$('.wl-kit').hidden && /Patch engine/.test($('.wl-kit').textContent), 'the button says: ' + $('.wl-kit').textContent);
  press();
  hold(22);
  go(1);
  hud();
  ok(C.harm.engine < 0.75 && C.harm.engine > 0.35 && /Patching/.test($('.wl-kit').textContent), 'it works while you drive', C.harm.engine.toFixed(2));
  go(2);
  ok(Math.abs(C.harm.engine - 0.3) < 0.01 && C.harm.frame === 0.5 && C.harm.patch === 0, 'the engine is patched, the frame is not', C.harm.engine.toFixed(3));
  hud();
  ok($('.wl-kit').hidden, 'used up: no button');
  press();
  ok(C.harm.patch === 0 && C.harm.kits === 1, 'and no second one');
  c.buyGuard('tsubame', 'kit');
  C.fit();
  hud();
  ok(/Patch frame/.test($('.wl-kit').textContent), 'two on board: the next one');
  $('.wl-kit').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  ok(C.harm.patch > 0, 'by a finger');
  C.start('race2');
  step(0.2);
  ok(C.harm.kits === 0 && C.harm.patch === 0 && C.harm.gear?.kits === 2, 'an event: both again');
  C.roam();
}
if (part === 'shots') {
  choose('lamps', 'on');
  if (want('flat')) {
    hold(0);
    for (const k of [0, 0.45, 0.6, 0.78, 0.9]) {
      set({ fl: k, left: k * 0.3 });
      step(0.05);
      await from([-2.2, 0.5, -3.1], [-0.75, 0.3, -1.25], 'flat-' + Math.round(k * 100), 34);
    }
  }
  if (want('pool')) {
    set({ engine: 0.2, tank: 0.1, cooler: 0.1 });
    go(0.2);
    set({ engine: 0.75, tank: 0.7, cooler: 0.7, front: 0.6 });
    go(6);
    await from([-3.6, 2.2, -4.6], [0, 0.1, -0.6], 'pool');
    await from([3.2, 1.9, 4.6], [0, 0.1, 1.2], 'pool-rear');
  }
  if (want('trail')) {
    C.put(0, 690, -2.1, 14);
    hold(14);
    set({ engine: 0.8, tank: 0.8, cooler: 0.6 });
    go(3);
    await from([1.6, 1.7, 9], [0.1, 0, 3], 'trail', 50);
    D.rig.snap = true;
    D.frame(0.016, true);
  }
  if (want('lamps')) {
    c.buyGuard('tsubame', 'kit');
    C.put(0, 478, -2.1, 20);
    hold(20);
    C.fit();
    for (const [name, o] of [
      ['few', { engine: 0.5, brakes: 0.4, fr: 0.5 }],
      ['all', { ...Object.fromEntries(list.map(p => [p, 0.75])), heat: 0.8, hit: 1 }],
    ]) {
      set({});
      hud();
      set(o);
      if (name === 'all') C.harm.fire = 0.5;
      D.rig.snap = true;
      D.frame(0.016, true);
      for (let i = 0; i < 4; i++) (hud(), await wait(200));
      await wait(700);
      await photo('lamps-' + name);
    }
  }
  const M = D.menu(),
    press = k => $(`[data-k="${k}"]`)?.click();
  if (want('tune')) {
    M.open('garage');
    await wait(300);
    M.go('mechanic', 'tsubame');
    await wait(300);
    press('ch-gear');
    await wait(300);
    press('row-kit');
    await wait(500);
    $('[data-k="row-kit"]')?.scrollIntoView({ block: 'start' });
    await wait(200);
    await photo('tune');
  }
  if (want('mechanic')) {
    c.state.cars.tsubame.harm = list.map((_, i) => (i * 13) % 97);
    M.go('mechanic', 'tsubame');
    await wait(500);
    await photo('mechanic');
  }
  if (want('display')) {
    M.go('damage');
    await wait(400);
    const body = $('.cm-screen:not([hidden]) .cm-body');
    body.scrollTop = 1e5;
    await wait(200);
    await photo('display');
  }
}
return out.join('\n') + `\n${bad ? bad + ' FAILED' : 'spills: all right'}`;
