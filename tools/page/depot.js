// The police garage in the game: node tools/page.mjs OUT page/depot.js PART=shots|rules ONLY=all STEP=0
// shots (STEP: 0 what comes next, or 1 to 3): every car, tool and upgrade with the real screen (also TOUCH=1 W=390 H=844 and W=844 H=390). ONLY=car-special+tool-lock picks some by name.
// rules: in from the card and from the garage, choosing by press and by key, locked cars, the boot, paying, and that everything is as it was on the way out
const { trunk, TOOLS } = await import('./js/toolbox.js');
const F = await import('./js/force.js');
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
/** Time in the garage without drawing all of it */
const run = (sec, dt = 1 / 30) => {
  for (let t = 0; t < sec; t += dt) C.depot.aim(D.rig.cam, dt, innerWidth, innerHeight);
};
const look = async name => {
  run(1.6);
  D.frame(1 / 60, true);
  await photo(`${name}-${size}`);
};
st.cash = 9e6;
if (part === 'shots') {
  for (const id of ['patrol1', 'patrol2', 'patrol3', 'patrol4', 'lone1']) st.done[id] = { medal: 'gold', best: 40 };
  M.open('force');
  await wait(300);
  D.frame(1 / 60, true);
  run(1);
  const step = async (tab, k) => {
    if (!want(k)) return;
    $('tab-' + tab).click();
    $(k).click();
    if (tab === 'work' && STEP) $('step-' + STEP).click();
    await look(k);
  };
  for (const u of F.UNITS) await step('cars', 'car-' + u.id);
  for (const id of Object.keys(TOOLS)) await step('tools', 'tool-' + id);
  for (const k of F.KEYS) await step('work', 'up-' + k);
} else {
  const hero = D.hero(),
    before = { amb: U.uAmb.value[0].toArray().join(), sky: U.uSky.value[2].toArray().join(), di: S.di, seen: hero.group.visible, kids: hero.group.children.length };
  M.open('event', 'patrol1');
  await wait(100);
  $('force').click();
  await wait(100);
  ok('from the card', M.screen === 'force' && C.depot.on && !C.workshop.on && document.body.classList.contains('inshop'));
  run(1);
  ok('your own car stays outside', !D.hero().group.visible);
  ok('tonight, the car of the event', $('car-patrol').textContent.includes('Tonight'));
  $('car-special').click();
  run(1);
  ok('a locked car is shown, dark', C.depot.at === 3 && C.depot.glow < 0.2 && $('take').getAttribute('aria-disabled') === 'true');
  $('take').click();
  $('car-special').click();
  ok('and not given', !st.force);
  st.done.patrol1 = { medal: 'gold', best: 20 };
  $('car-interceptor').click();
  $('take').click();
  run(1);
  ok('one that is yours', st.force?.car === 'interceptor' && !$('take') && C.depot.at === 1 && C.depot.glow > 0.99);
  ok('the bays: five cars, one empty', C.depot.units.filter(u => u.o.group.position.z < -5).length === 5);
  // quick fingers: the last one asked for is the one that stands there
  for (const id of ['patrol', 'plain', 'heavy', 'second', 'plain']) ($('car-' + id).click(), run(0.1));
  run(1.2);
  ok('the last one asked for', C.depot.at === 2);
  // by the arrow keys: the choice follows the focus, Enter takes the car
  const key = k => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }));
  $('car-plain').focus();
  key('ArrowLeft');
  key('ArrowLeft');
  ok('arrow keys walk along the cards', document.activeElement.dataset.k === 'car-patrol' && $('car-patrol').getAttribute('aria-pressed') === 'true', document.activeElement.dataset.k);
  key('ArrowRight');
  ok('and back', document.activeElement.dataset.k === 'car-interceptor', document.activeElement.dataset.k);
  key('ArrowUp');
  ok('up from the cards to the buttons', !/^car-/.test(document.activeElement.dataset.k), document.activeElement.dataset.k);
  const info = C.E.renderer().info,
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
  const calls = cost();
  ok('draw calls of a whole frame', calls < 550, calls);
  $('tab-tools').click();
  run(1);
  const kit = [...trunk.kit];
  $('tool-tracker').click();
  run(0.6);
  ok('a tool on the stand', C.depot.shown?.key === 'tracker' && C.depot.stand.visible);
  $('boot').click();
  ok('into the boot, the older one out', trunk.kit.join() === [kit[1], 'tracker'].join(), trunk.kit.join());
  $('tool-pulse').click();
  $('tool-pulse').click();
  ok('what was seized stays here', !trunk.kit.includes('pulse') && !$('boot'));
  $('tab-work').click();
  $('up-bar').click();
  $('step-3').click();
  run(1);
  ok('the ram bar on the car', C.depot.units[C.depot.at].level === 3);
  $('buy-bar').click();
  await wait(400);
  ok('it asks first', st.cash === 9e6 && $('pay'));
  $('pay').click();
  run(0.2);
  ok('and is fitted', st.force.up.bar === 1 && st.cash === 9e6 - 400000);
  $('back').click();
  await wait(100);
  ok('back on the card', M.screen === 'event');
  M.open('garage');
  await wait(100);
  ok('the workshop is its own place', C.workshop.on && !C.depot.on);
  $('force').click();
  await wait(100);
  ok('from the garage', C.depot.on && !C.workshop.on && M.screen === 'force');
  $('back').click();
  await wait(100);
  ok('and back in it', C.workshop.on && !C.depot.on && D.hero().group.visible);
  $('back').click(); // and out on the road
  await wait(100);
  ok('light and sky as before', U.uAmb.value[0].toArray().join() === before.amb && U.uSky.value[2].toArray().join() === before.sky);
  ok('nothing left in sight', !C.depot.group.visible && D.hero().group.visible && D.hero().group.children.length === before.kids);
  // in and out again and again: nothing more on the card each time
  const visit = async () => {
    M.open('garage');
    await wait(20);
    $('force').click();
    for (const u of F.UNITS) ($('car-' + u.id).click(), run(0.8, 0.1));
    for (const t of F.KEYS) ($('tab-work').click(), $('up-' + t).click(), run(0.8, 0.1));
    D.frame(1 / 60, true);
    $('back').click();
    $('back').click();
    await wait(20);
    D.frame(1 / 60, true);
    const m = C.E.renderer().info.memory;
    return [m.geometries, m.textures];
  };
  await visit();
  const a = await visit(),
    z = (await visit(), await visit());
  ok('four visits leave nothing behind', z[0] <= a[0] && z[1] <= a[1], `${a} then ${z}`);
  // a night patrol after it: the car has its details, and its own bar
  C.start('patrol1');
  ok('and the event has the car you chose', C.job.unit.id === 'interceptor', C.job.unit.id);
}
return out.join('\n');
