// W=1280 H=720 node tools/page.mjs OUT page/uilook.js LOOKID=sleeve PLACES=hub+garage+tune+event+road   (TOUCH=1 W=390 H=844 for a phone)
// The looks of the menus and the road (js/uilook.js) as pictures of the whole page: LOOKID mix, sleeve, deck or city. PLACES=all: every one.
// FULL=1: a save with everything won and bought, the longest lists there are
window.keepui = true;
for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.remove();
const { chooseLook } = await import('./js/uilook.js'),
  K = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  M = D.menu(),
  car = C.career,
  want = 'PLACES'.split('+'),
  frames = n => {
    for (let i = 0; i < n; i++) D.frame(0.05, true);
  },
  rest = () => new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)));
D.shot({ d: 0, s: 478 });
car.pickStarter('tsubame');
Object.assign(car.state, { cash: 4860000, fans: 1240 });
if ('FULL' === '1') {
  for (const e of K.EVENTS) car.state.done[e.id] ||= { medal: ['gold', 'silver', 'bronze'][e.id.length % 3], best: 90 };
  for (const id of [...K.CAR_IDS, ...LOT_IDS]) if (!car.owns(id)) ((car.state.cash = 9e7), car.buyCar(id));
  Object.assign(car.state, { cash: 38765432, fans: 1234567 });
}
Object.assign(car.state.cars.tsubame.parts, { turbo: 1, tyres: 2, brakes: 1 });
C.enterMode();
chooseLook('LOOKID');
await document.fonts.ready;
if (want.includes('all') || want.includes('road') || want.includes('race')) {
  document.body.classList.remove('menu', 'intro');
  document.body.classList.add('driving', 'camp', 'ready');
  S.run = true;
  step(6, { up: true });
  const near = { name: 'Welcome loop', kind: 'race' },
    hud = more => {
      for (let i = 0; i < 2; i++) M.hud({ ...C.hud(), ...more });
    },
    speed = D.speedo;
  for (const [name, more] of [
    ['road', { nitro: 0.7, skill: { points: 1713, mult: 2, left: 0.8, names: ['Near miss', 'Drift'], n: 2 }, prompt: { key: 'Enter', text: 'Welcome loop' } }],
    ['race', { mode: 'event', type: 'race', place: 2, of: 4, time: 61.2, par: 58, progress: 0.4, lap: 'Lap 1/1', prompt: null, near: null, nitro: 0.4 }],
  ]) {
    if (!want.includes('all') && !want.includes(name)) continue;
    S.v = 31.4;
    S.rpm = 5200;
    frames(4);
    hud(more);
    speed(113, 3, 0.68);
    for (let i = 0; i < 12; i++) ((await rest()), hud({ ...more, nitro: more.nitro + i / 90 }));
    await photo(name);
  }
}
C.E.shop(() => {});
S.run = false;
document.body.classList.remove('intro');
document.body.classList.add('driving', 'camp', 'menu', 'ready');
const press = k => document.querySelector(`#menus [data-k="${k}"]`)?.click(),
  list = {
    hub: () => M.open('hub'),
    hubitem: () => (M.open('hub'), dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })), document.querySelector('[data-k="garage"]').focus({ focusVisible: true })),
    garage: () => M.open('garage'),
    tune: () => (M.open('garage'), press('tune'), press('row-turbo')),
    event: () => M.open('event', K.EVENTS[0].id),
    map: () => M.open('map'),
    settings: () => (M.open('hub'), press('settings')),
    looks: () => (M.open('hub'), press('settings'), press('uilook')),
    dealer: () => M.open('dealer'),
    look: () => (M.open('garage'), press('look')),
    records: () => (M.open('hub'), press('records')),
    nightly: () => (M.open('hub'), press('nightly')),
    stamps: () => (M.open('hub'), press('stamps')),
    setup: () => (M.open('hub'), press('setup')),
    radio: () => (M.open('hub'), press('radio')),
    cups: () => (M.open('hub'), press('cups')),
    club: () => (M.open('hub'), press('club')),
    rise: () => (M.open('hub'), press('rise')),
    skills: () => (M.open('hub'), press('rise'), press('skills')),
    turf: () => (M.open('hub'), press('rise'), press('turf')),
    crew: () => (M.open('hub'), press('rise'), press('crew')),
    mastery: () => (M.open('hub'), press('rise'), press('mastery')),
    home: () => (M.open('hub'), press('rise'), press('home')),
    another: () => (M.open('hub'), press('rise'), press('again')),
    rep: () => (M.open('hub'), press('rise'), press('rep')),
    result: () => {
      const e = K.EVENTS[0],
        res = { place: 1, time: 61.23, won: true };
      M.results(e, Object.assign({}, res, car.finish(e.id, res)));
    },
  };
const said = [];
for (const [name, go] of Object.entries(list)) {
  if (!want.includes('all') && !want.includes(name)) continue;
  document.body.classList.add('menu');
  go();
  frames(12);
  await rest();
  for (const a of document.getAnimations()) if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
  const p = document.querySelector('#menus .cm-panel'),
    b = p?.querySelector('.cm-body');
  if (b) said.push(`${name}: list ${b.scrollHeight} in ${b.clientHeight}`);
  await photo(name);
  document.querySelector('#radio:not([hidden]) .rd-close')?.click();
}
M.close();
return said.join('\n');
