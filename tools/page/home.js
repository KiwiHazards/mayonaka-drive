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
}
return out.join('\n') || 'done';
