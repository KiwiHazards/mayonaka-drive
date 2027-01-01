// Your own garage in the game: node tools/page.mjs OUT page/home.js PART=shots|rules ONLY=all
// shots: every step, view and some things with the real screen (also TOUCH=1 W=390 H=844 and W=844 H=390). ONLY=place3+thing-bar picks some by name.
// rules: the way in and out, buying, each thing seen at once, driving another car, everything put back, nothing left on the card after four visits, draw calls
const H = await import('./js/home.js');
const { U } = await import('./js/kit.js');
const part = 'PART',
  only = 'ONLY',
  M = D.menu(),
  out = [],
  want = n => only === 'all' || only.split('+').includes(n),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  $ = k => document.querySelector(`#menus [data-k="${k}"]`),
  ok = (name, good, more = '') => out.push(`${good ? 'ok ' : 'BAD'} ${name}${more === '' ? '' : ': ' + more}`),
  st = C.career.state,
  size = innerWidth + 'x' + innerHeight;
document.body.classList.remove('hud-off');
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.pickStarter('tsubame');
C.E.shop(null);
C.enterMode();
S.run = true;
C.roam();
C.E.lesson = () => false;
/** Time in the place without drawing all of it */
const run = (sec, dt = 1 / 30) => {
  for (let t = 0; t < sec; t += dt) C.den.aim(D.rig.cam, dt, innerWidth, innerHeight);
};
const look = async (name, sec = 1.6) => {
  run(sec);
  D.frame(1 / 60, true);
  await photo(`${name}-${size}`);
};
const own = ids => {
  for (const id of ids) C.career.addCar(id);
};
if (part === 'shots') {
  st.cash = 14e6;
  const all = {
    kagero: { paint: 4 },
    gekko: { paint: 2 },
    raiden: { paint: 6 },
    suisei: { paint: 1 },
    momo: { paint: 3 },
  };
  own(Object.keys(all));
  for (const id in all) Object.assign(st.cars[id].look, all[id]);
  let n = 0;
  const { EVENTS } = await import('./js/career.js');
  for (const e of EVENTS) if (!e.only && ++n < 74 && !e.myth) st.done[e.id] = { medal: ['gold', 'gold', 'silver', 'bronze'][n % 4], best: 40 };
  delete st.done.final;
  st.cups = { sodium: [1, 0, 1], neon: [1, 0, 1] };
  st.school = { b1: [3, 100] };
  M.open('home');
  await wait(300);
  D.frame(1 / 60, true);
  if (want('rent')) await look('rent', 1);
  for (let t = 1; t <= 5; t++) {
    const given = H.THINGS.filter(x => x.from <= t && (t === 1 ? ['tools', 'bench', 'sofa', 'cat'].includes(x.id) : x.from < t || ['lift', 'jukebox', 'neon'].includes(x.id) || t === 5));
    st.rise = { home: { tier: t, has: given.map(x => x.id) } };
    if (!want('place' + t)) continue;
    M.render?.();
    $('tab-place').click();
    $('step-' + t).click();
    await look('place' + t, 2);
  }
  st.rise = { home: { tier: 5, has: H.THINGS.map(x => x.id) } };
  $('tab-cars').click();
  for (const id of ['tsubame', 'raiden', 'gekko']) if (want('car-' + id)) ($('car-' + id).click(), await look('car-' + id, 2));
  $('tab-things').click();
  for (const x of H.THINGS) if (want('thing-' + x.id)) ($('thing-' + x.id).click(), await look('thing-' + x.id));
  $('tab-looks').click();
  for (const k of ['wall2', 'floor3', 'light3', 'wall0']) if (want('look-' + k)) ($('look-' + k).click(), await look('look-' + k));
  for (const k of ['trophies', 'crew']) if (want(k)) ($('tab-' + k).click(), await look(k));
  if (want('train')) {
    $('tab-place').click();
    C.den.next = 0;
    run(2.4);
    D.frame(1 / 60, true);
    await photo('train-' + size);
  }
} else {
  st.cash = 40e6;
  st.current && own(['kagero', 'gekko', 'raiden', 'suisei', 'momo']);
  const info = C.E.renderer().info,
    hero0 = D.hero().id,
    solid = () => C.den.stuffO.children[0]?.geometry.index.count || 0,
    draw = async (sec = 1) => {
      run(sec);
      D.frame(1 / 60, true);
      await wait(20);
    },
    press = async k => {
      const b = $(k);
      if (!b) return ok('a button ' + k, false);
      if (k === 'pay') await wait(380); // a double tap never pays
      b.click();
      await wait(20);
    },
    cost = () => {
      info.autoReset = false;
      let most = 0;
      for (let i = 0; i < 6; i++) {
        info.reset();
        D.frame(1 / 60, true);
        most = Math.max(most, info.render.calls);
      }
      info.autoReset = true;
      return most;
    };
  // the police garage first: its draw calls are the limit
  M.open('force');
  await wait(100);
  run(0);
  for (let t = 0; t < 2; t += 1 / 30) C.depot.aim(D.rig.cam, 1 / 30, innerWidth, innerHeight);
  let limit = 0;
  const police = [];
  for (const k of ['car-patrol', 'car-special', 'car-heavy', 'tab-tools', 'tab-work']) {
    await press(k);
    for (let t = 0; t < 1.5; t += 1 / 30) C.depot.aim(D.rig.cam, 1 / 30, innerWidth, innerHeight);
    police.push(cost());
  }
  limit = Math.max(...police);
  for (let i = 0; i < 4 && M.screen; i++) await press('back');
  if (M.screen) M.close();
  if (C.mode !== 'roam') (C.depot.leave(), C.roam());
  await wait(60);
  C.body.speed = 0;
  step(0.5);
  const look0 = () => [U.uAmb.value[0].toArray().join(), U.uSky.value[2].toArray().join(), U.uFog.value.toArray().join(), D.hero().group.visible, D.hero().group.children.length, S.di].join('|'),
    enter = async () => {
      M.open('hub');
      await wait(60);
      await press('rise');
      await press('home');
      await draw(1.5);
    },
    leave = async () => {
      for (let i = 0; i < 4 && M.screen; i++) await press('back');
      await wait(60);
      step(0.5);
      D.frame(1 / 60, true);
    };
  const before = look0(),
    at = [C.body.s, C.body.lat].map(v => v.toFixed(1)).join();
  await enter();
  ok('in from the pause menu', M.screen === 'home' && C.den.on && !C.depot.on && document.body.classList.contains('inshop'));
  ok('to let: nothing of yours', !H.tier(st) && $('grow').textContent.includes('120,000'));
  await press('grow');
  ok('it asks first', st.cash === 40e6 && $('pay'));
  await press('pay');
  ok('rented', H.tier(st) === 1 && st.cash === 40e6 - 120000);
  await press('tab-things');
  await press('thing-lift');
  ok('a thing of a later step is shown but not sold', C.den.ghostO?.visible !== false && $('buy').getAttribute('aria-disabled') === 'true');
  const seen = [];
  for (const id of ['cat', 'sofa', 'neon']) {
    await press('thing-' + id);
    await draw(0.4);
    const n = solid();
    await press('buy');
    await press('pay');
    await draw(0.2);
    if (solid() > n && H.has(st, id)) seen.push(id);
  }
  ok('what you buy stands there at once', seen.length === 3, seen.join());
  await press('thing-cat');
  await press('use');
  ok('the cat has a view', !!document.querySelector('#menus .hm-says'));
  // by the arrow keys
  const key = k => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }));
  $('thing-cat').focus();
  key('ArrowRight');
  ok('arrow keys walk along the cards', document.activeElement.dataset.k === 'thing-phone' && $('thing-phone').getAttribute('aria-pressed') === 'true', document.activeElement.dataset.k);
  key('ArrowUp');
  ok('up to the buttons', !/^thing-/.test(document.activeElement.dataset.k), document.activeElement.dataset.k);
  for (let t = 2; t <= 5; t++) {
    await press('tab-place');
    await press('step-' + t);
    await press('grow');
    await press('pay');
  }
  ok('the whole row', H.tier(st) === 5);
  if (!st.rise) return [...out, 'BAD no save', M.screen, C.den.on, st.cash].join('\n');
  st.rise.home.has = H.THINGS.map(x => x.id);
  await press('tab-place');
  await press('step-5');
  await draw(2);
  ok('six cars stand in it', C.den.cars.length === 6 && !D.hero().group.visible, C.den.cars.map(x => x.id).join());
  const calls = [];
  for (const [t, k] of [['place', 'step-5'], ['cars', 'car-raiden'], ['things', 'thing-sofa'], ['looks', 'look-light3'], ['trophies', 'won-cups'], ['crew', 'who-none']]) {
    await press('tab-' + t);
    if ($(k)) $(k).click();
    await draw(1.2);
    calls.push(cost());
  }
  ok(`draw calls, police garage ${police.join()}`, Math.max(...calls) <= limit, calls.join());
  C.den.next = 0;
  run(2);
  ok('with the train over it', cost() <= limit, cost());
  await press('tab-looks');
  await press('look-wall0');
  await press('look');
  ok('a look put on', H.look(st, 'wall') === 0);
  await press('tab-cars');
  await press('car-gekko');
  await press('drive');
  await draw(1);
  ok('another car driven', st.current === 'gekko' && D.hero().id === 'gekko' && C.den.cars[0].id === 'gekko', [st.current, D.hero().id, C.den.cars.map(x => x.id)].join());
  await leave();
  ok('out on the road in it', !C.den.on && C.mode === 'roam' && D.hero().id === 'gekko' && !document.body.classList.contains('inshop'), [C.den.on, C.mode, D.hero().id, M.screen].join());
  C.career.select(hero0);
  await enter();
  await leave();
  ok('everything put back', look0() === before, look0() + ' / ' + before);
  ok('where you stood', Math.hypot(C.body.s - +at.split(',')[0], C.body.lat - +at.split(',')[1]) < 1, at + ' / ' + [C.body.s, C.body.lat].map(v => v.toFixed(1)).join());
  // whatever is made in here and is still on the card outside, apart from what cars share for good
  const { THREE } = await import('./js/kit.js'),
    made = new Set(),
    proto = THREE.BufferGeometry.prototype,
    put = proto.setAttribute;
  proto.setAttribute = function (k, v) {
    if (C.den.on) made.add(this);
    return put.call(this, k, v);
  };
  const left = [],
    stays = () => [...made].filter(g => g._listeners?.dispose?.length && !g.userData.kept).length;
  for (let i = 0; i < 5; i++) {
    await enter();
    await press('tab-' + ['things', 'cars', 'looks', 'trophies', 'crew'][i]);
    await draw(0.8);
    await press('tab-place');
    await leave();
    left.push([stays(), info.memory.textures]);
  }
  ok('nothing more on the card after each visit (geometries/textures)', left[1][1] === left[4][1] && left.every(x => !x[0]), left.map(x => x.join('/')).join(' '));
  proto.setAttribute = put;
  C.job = {};
  M.open('home');
  await wait(60);
  ok('not in the middle of something', !C.den.on && document.querySelector('#menus .cm-panel')?.textContent.includes('Finish what you are doing'));
  await press('done');
  M.close();
  C.job = null;
  const { reads } = await import('./js/readable.js');
  ok('the save can be read back', reads(C.career.toJSON()));
}
return out.join('\n') || 'done';
