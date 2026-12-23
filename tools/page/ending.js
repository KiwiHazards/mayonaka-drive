// PORT=8123 node tools/page.mjs OUT page/ending.js PART=restore | where | rules (W and H for a phone) : the ending (js/ending.js).
// restore: from each district, with every kind of night, skipped by key, touch and gamepad at five moments and left to finish:
// place, car, camera, sky, lamps, weather, clock and radio as they were, nothing left on screen or in the scene.
// where: the same from downtown. rules: never during anything else, offered once, watched mark saved once, after the finale's first win.
const P = (await import('./js/music.js')).default.P;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
let saves = 0;
C.save = () => saves++;
C.roam();
const out = [],
  U = D.U,
  b = C.body;
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  if (!c || !m.startsWith('  ')) out.push((c ? 'ok  ' : 'BAD ') + m);
};
const r = v => (typeof v === 'number' ? +v.toFixed(4) : v),
  vec = v => [r(v.x), r(v.y), r(v.z)];
// a district built on the way stays built: only what the scene itself adds must go
D.enter(0);
D.enter(1);
D.enter(2);
D.enter(0);
const state = () => ({
  mode: C.mode,
  place: [S.di, C.road, r(S.s), r(S.lat)],
  car: [r(b.s), r(b.lat), r(b.psi), r(b.u), r(b.w), r(b.r), r(b.nitro), b.gear, S.v > 0],
  weather: [S.wantRain, r(S.rain), r(S.clock), C.nights.on, C.nights.night, r(C.nights.driven)],
  sky: U.uSky.value.map(vec),
  amb: U.uAmb.value.map(vec),
  fog: vec(U.uFog.value),
  moon: [vec(U.uMoon.value), vec(U.uMoonCol.value)],
  night: [U.uLate, U.uStorm, U.uMist, U.uDay, U.uSun].map(u => r(u.value)),
  cam: [D.rig.i, D.rig.shift, D.rig.lift, D.rig.back, D.rig.drag.x, D.rig.drag.zoom],
  radio: P.track,
  body: document.body.className.includes('ending'),
  birds: D.scene.children.filter(o => o.material?.color?.getHexString?.() === '1c1830').length,
});
const diff = (a, z) => Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(z[k])).map(k => `${k} ${JSON.stringify(a[k])} -> ${JSON.stringify(z[k])}`);
const run = sec => step(sec);
const press = {
  key: () => dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })),
  touch: () => document.querySelector('.dawn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })),
  pad: () => {
    const real = navigator.getGamepads;
    navigator.getGamepads = () => [{ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [{ pressed: true, value: 1 }] }];
    C.update(1 / 60);
    navigator.getGamepads = real;
  },
  none: () => {},
};
C.career.state.done.final = { medal: 'gold', best: 200 };
const PLACES = { roppongi: [0, 900], shinjuku: [1, 700], bay: [2, 1500], chuo: [3, 200, 'chuo'] };
const stand = async (place, night) => {
  const [di, s, road] = PLACES[place];
  C.nights.choose(night);
  C.put(di, s, -2.1, 14, road);
  C.roam();
  D.cutTo('cockpit');
  run(0.4);
  D.frame(0.016, true);
};
if ('PART' === 'restore' || 'PART' === 'where') {
  const places = 'PART' === 'where' ? ['chuo'] : ['roppongi', 'shinjuku', 'bay'],
    how = ['key', 'touch', 'pad', 'key', 'touch'],
    when = [0.02, 9, 27, 45, 61];
  let n = 0;
  for (const place of places)
    for (const night of ['clear', 'rain', 'fog', '4am']) {
      await stand(place, night);
      // one moment of the five for each, and every third time the whole thing
      const whole = n % 4 === 3,
        k = n++ % 5,
        before = state();
      ok(C.ending.play(), `  ${place} ${night}: starts`);
      run(whole ? 30 : when[k]);
      D.frame(0.016, true);
      const mid = [C.mode, S.di, C.rivals.length, document.querySelectorAll('.dawn:not(.done)').length];
      if (whole) {
        run(35);
      } else press[how[k]]();
      run(1 / 60);
      const after = state(),
        d = diff(before, after);
      // one step on: the clock and the night's own count move as they always do
      const soft = d.filter(x => !/^(weather|car|place|night|sky|amb|fog) /.test(x));
      D.frame(0.016, true);
      ok(mid[0] === 'ending' && mid[1] === 2 && mid[2] === 0 && mid[3] === 1, `  ${place} ${night}: plays on the bridge alone ${mid}`);
      ok(!C.ending.on && !soft.length, `${place}, ${night}, ${whole ? 'left to finish' : `skipped by ${how[k]} at ${when[k]} s`}: put back${soft.length ? ': ' + soft.join('; ') : ''}`);
      // compare exactly by putting the same still car there twice
      C.put(...[S.di, b.s, -2.1, 0, C.road]);
    }
  // exactly: a standing car, no step between
  for (const place of places)
    for (const night of ['clear', 'rain', 'fog', '4am'])
      for (const [sec, key] of [
        [27, 'key'],
        [61, 'touch'],
      ]) {
        await stand(place, night);
        C.put(S.di, b.s, -2.1, 0, C.road);
        run(1);
        D.frame(0.016, true);
        const before = state();
        C.ending.play();
        run(sec);
        D.frame(0.016, true);
        press[key]();
        const d = diff(before, state()).filter(x => !(x.startsWith('car ') && place === 'never'));
        ok(!d.length, `${place}, ${night}, ${key} at ${sec} s: exactly as before${d.length ? ': ' + d.join('; ') : ''}`);
      }
  await new Promise(z => setTimeout(z, 1500));
  const left = [...document.querySelectorAll('.dawn')].map(e => e.className);
  ok(!left.length && !document.body.classList.contains('ending'), `nothing left on screen ${left} ${document.body.className}`);
  press.key();
  run(0.5);
  ok(C.mode === 'roam', 'keys belong to the game again');
}
if ('PART' === 'rules') {
  const cannot = (why, set, undo) => {
    set();
    ok(!C.ending.play() && !C.ending.on, `not ${why}`);
    undo();
  };
  delete C.career.state.done.final;
  C.career.state.ending = 0;
  cannot('before the finale is won', () => {}, () => {});
  C.career.state.done.final = { medal: 'gold', best: 200 };
  cannot('in an event', () => C.start('final'), () => C.roam());
  cannot('in a highway battle', () => (C.battle.now = { phase: 'x' }), () => (C.battle.now = null));
  cannot('at a meet', () => Object.defineProperty(C.meet, 'on', { get: () => true, configurable: true }), () => delete C.meet.on);
  cannot('in the workshop', () => Object.defineProperty(C.workshop, 'on', { get: () => true, configurable: true }), () => delete C.workshop.on);
  cannot('in a slip race', () => Object.defineProperty(C.slips, 'on', { get: () => true, configurable: true }), () => delete C.slips.on);
  C.roam();
  // offered once, quietly
  const M = D.menu(),
    item = () => document.querySelector('[data-k="ending"]');
  saves = 0;
  M.open('hub');
  ok(item()?.classList.contains('cm-new') && item().textContent.startsWith('Watch the ending') && C.career.state.ending === 1 && !C.ending.on, 'the menu offers it, marked new, and plays nothing by itself');
  M.close();
  M.open('hub');
  ok(!!item() && saves === 1, 'offered and saved once, still in the menu');
  C.E.shop('garage'); // under ?dev the first fade never ends, and later ones happen at once
  M.close();
  C.roam();
  C.put(0, 900, -2.1);
  run(0.2);
  M.open('hub');
  saves = 0;
  item().click();
  ok(C.ending.on && C.career.state.ending === 2 && saves === 1, 'watched from the menu, and the mark saved once');
  press.key();
  C.ending.play();
  press.key();
  ok(saves === 1, 'watching again saves nothing');
  M.open('hub');
  ok(item()?.textContent.startsWith('Watch the ending again') && !item().classList.contains('cm-new'), 'and the menu says again');
  M.close();
  // the results of the finale
  const after = (first, id = 'final') => {
    C.roam();
    C.start(id);
    C.mode = 'done';
    M.results(id, { medal: 'gold', first, cash: 1, fans: 1, time: 200, unlocked: [] });
    document.querySelector('[data-k="next"]').click();
    const on = C.ending.on;
    if (on) press.key();
    return [on, C.mode];
  };
  C.career.state.ending = 0;
  let x = after(true);
  ok(x[0] && x[1] === 'roam', `first win of the finale: Next plays it, then free roam ${x}`);
  x = after(false);
  ok(!x[0] && x[1] === 'roam', `a later win: Next goes back to free roam ${x}`);
  x = after(true, 'gen5');
  ok(!x[0], 'another event never does');
  // leaving the campaign while it plays
  C.roam();
  C.ending.play();
  D.toTitle();
  ok(!C.ending.on && !document.body.classList.contains('ending') && U.uDay.value === 0 && U.uSun.value === 0, 'leaving for the title ends it');
}
out.push(bad ? `${bad} FAILED` : 'ending ok');
return out.join('\n');
