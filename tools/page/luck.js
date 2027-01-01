// Fukubiki Hall in the game: PORT=... node tools/page.mjs OUT page/luck.js WHAT='"wheel"'
// (TOUCH=1 W=390 H=844 for a phone). WHAT: wheel, drum, capsule, shelf, menu, rules, or several joined by +
const what = WHAT,
  M = D.menu(),
  out = [],
  want = n => what.split('+').includes(n),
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
for (let i = 0; i < 8; i++) st.done['e' + i] = { medal: 'gold', best: 40 };
st.cash = 900000;
const H = () => C.luck;
/** Time in the hall without drawing all of it */
const run = (sec, dt = 1 / 30) => {
  for (let t = 0; t < sec; t += dt) H().aim(D.rig.cam, dt, innerWidth, innerHeight);
};
const look = async (name, frames = 3) => {
  for (let i = 0; i < frames; i++) {
    run(1 / 30);
    D.frame(1 / 60, true);
  }
  await photo(`${name}-${size}`);
};
const luckState = () => JSON.stringify([st.cash, st.fans, st.luck, st.proto]);

M.open('hub');
await wait(200);
if (want('menu')) {
  // a full menu: everything that can be in it
  st.finds.at.x = 1;
  M.close();
  M.open('hub');
  await wait(100);
  D.frame(1 / 60, true);
  await photo(`menu-${size}`);
  const seen = [...document.querySelectorAll('#menus .cm-screen:not([hidden]) button')]
    .map(b => b.getBoundingClientRect())
    .filter(r => r.width && (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1));
  const body = document.querySelector('#menus .cm-body');
  ok('every button of the full pause menu is on the screen', !seen.length, `${seen.length} out, body ${body.scrollHeight}/${body.clientHeight}`);
  delete st.finds.at.x;
}
$('luck').click();
await wait(200);
D.frame(1 / 60, true);
ok('the hall is up', M.screen === 'luck' && H().on && document.body.classList.contains('inshop'));
run(1.5);
// one go at a machine, stills on the way
const go = async (tab, mids) => {
  $('tab-' + tab).click();
  run(2);
  await look(tab + '-rest');
  st.luck.got = (st.luck.got || 0) + 3;
  $('tab-' + tab).click();
  const before = luckState();
  $('go').click();
  ok(`${tab}: paid before the show`, H().busy && luckState() !== before, H().act.out.kind);
  let at = 0;
  for (const [t, label] of mids) {
    run(t - at);
    at = t;
    await look(`${tab}-${label}`, 1);
  }
  run(8);
  await wait(80);
  await look(tab + '-win');
  ok(`${tab}: banner`, !!document.querySelector('.lk-win') && !H().busy);
};
if (want('wheel'))
  await go('wheel', [
    [0.5, 'start'],
    [2.2, 'mid'],
  ]);
if (want('drum'))
  await go('drum', [
    [1.2, 'turn'],
    [3.2, 'roll'],
  ]);
if (want('capsule'))
  await go('capsule', [
    [0.9, 'drop'],
    [2.4, 'fly'],
  ]);
if (want('shelf')) {
  const L = await import('./js/luck.js');
  (st.luck ||= {}).caps = L.FIGURES.map(f => f.id).filter((_, i) => i % 5 !== 3);
  H().leave();
  M.close();
  M.open('hub');
  $('luck').click();
  await wait(100);
  $('tab-shelf').click();
  run(2.5);
  await look('shelf');
}
if (want('rules')) {
  const L = await import('./js/luck.js');
  st.luck ||= {};
  st.luck.got = (st.luck.got || 0) + 2;
  $('tab-wheel').click();
  const t = L.tickets(st);
  $('go').click();
  const paid = luckState(),
    won = H().act.out;
  ok('one ticket for a spin', L.tickets(st) === t - 1 + (won.tickets || 0) || won.fans > 0, `${t} to ${L.tickets(st)}`);
  $('go').click(); // Skip
  ok('skip ends it and pays nothing more', !H().busy && luckState() === paid);
  await wait(100);
  $('back').click();
  await wait(100);
  ok('back to the pause menu', M.screen === 'hub');
  $('road').click();
  await wait(100);
  ok('all given back', !H().on && H().group === null && !H().kit && !document.body.classList.contains('inshop'), `on ${H().on}, ${C.mode} ${C.showing}`);
}
return out.join('\n');
