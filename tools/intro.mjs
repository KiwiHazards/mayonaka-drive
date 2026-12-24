// node tools/intro.mjs OUT W H phone|desk logos|save|new : the start-up. logos: the studios and the notice. save: the start screen with the player's
// own car, one press into their campaign, casual mode and the account from the menu, back to the title. new: somebody without a save. Exits with 1 on a fault.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , out, W = 1280, H = 720, dev = 'desk', part = 'save'] = process.argv,
  T = Date.now(),
  log = (...a) => console.log(((Date.now() - T) / 1000).toFixed(1), ...a);
let bad = 0;
const ok = (v, what, got = '') => {
  if (!v) bad++;
  log(v ? 'ok  ' : 'FAIL', what, v ? '' : got);
};
const mob = dev === 'phone',
  b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: mob, isMobile: mob });
p.on('pageerror', e => ok(false, 'page error', e.message + (e.stack || '').slice(0, 400)));
const wait = ms => p.waitForTimeout(ms),
  val = e => p.evaluate(e),
  until = e => p.waitForFunction(e, null, { timeout: 60000, polling: 100 }),
  snap = n => p.screenshot({ path: `${out}-${n}.png`, timeout: 30000 }).catch(() => log('no shot', n)),
  press = () => (mob ? p.touchscreen.tap(W / 2, H * 0.6) : p.keyboard.press('Enter')),
  click = k => val(`document.querySelector('${k}').click()`),
  url = `http://localhost:${process.env.PORT || 8123}/index.html`;
if (part === 'logos') {
  // without the city being built behind them (a software renderer would skip past them)
  await p.route('**/js/main.js', r => r.abort());
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  for (const [i, s] of ['hzrds', 'camps', 'notice'].entries()) {
    await until(`!!document.querySelector('.in-${s}:not(.out)')`);
    await wait(1900);
    await snap(i + s);
  }
} else {
  if (part === 'save')
    await p.addInitScript(() => {
      localStorage['mayonaka.lessons'] = 'done';
      localStorage['mayonaka.campaign'] ||= JSON.stringify({
        name: 'Kaze',
        cash: 9e5,
        fans: 3000,
        at: 9,
        cars: { kagero: { parts: { engine: 2, tyres: 1 }, look: { paint: 3, wheels: 2, wing: 1, glow: 1 } } },
        current: 'kagero',
        done: { hello: { medal: 'gold', best: 60 } },
        stats: { km: 20 },
      });
    });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 60 && !(await val("!!document.querySelector('.in-start')")); i++) {
    await press();
    await wait(300);
  }
  await snap('0loading');
  await until("document.querySelector('.in-press.on')");
  log('start screen open');
  const at = await val('[__drive.S.di, __drive.S.s]');
  await wait(4000);
  await snap('1start');
  const now = await val('({ s: [__drive.S.di, __drive.S.s], v: __drive.S.v, car: __drive.hero().id, cam: __drive.rig.id, run: __drive.S.run, built: __drive.world.filter(Boolean).length, line: document.querySelector(".in-who").textContent })');
  ok(now.v > 5 && now.s.join() !== at.join(), 'the car drives itself', JSON.stringify(now));
  ok(!now.run && now.cam === 'cine', 'nobody plays yet, the cinematic camera films', JSON.stringify(now));
  ok(now.built >= 5, 'downtown and the pass are built already', String(now.built));
  ok(now.car === (part === 'save' ? 'kagero' : 'royale'), 'the right car', now.car);
  if (part === 'save') ok(/Kaze.*Chapter 1.*Kagero/.test(now.line), 'it says whose drive it is: ' + now.line, now.line);

  await press();
  const t0 = Date.now();
  await until('__drive.S.run && __drive.S.camp');
  log('campaign running after', Date.now() - t0, 'ms');
  await until("!document.body.classList.contains('intro')");
  await wait(1200);
  ok(!(await val("document.getElementById('stage').inert")), 'the page can be used');
  if (part === 'new') {
    ok((await val('__drive.menu().screen')) === 'starter', 'a new player picks a car');
    ok(await val("!!document.activeElement.closest('.cm')"), 'the keyboard is in the menu', await val('document.activeElement.outerHTML.slice(0,90)'));
    await snap('2starter');
    for (const k of ['casual', 'account']) ok(await val(`!!document.querySelector('[data-k=${k}]')`), k + ' is offered');
    await click('[data-k=take]');
    await wait(500);
    await click('[data-k=road]');
    await until("__drive.camp().mode === 'roam' && !__drive.S.fade");
    await snap('3road');
  } else {
    ok((await val('__drive.camp().mode')) === 'roam' && !(await val('__drive.menu().isOpen')), 'straight on the road');
    ok((await val('__drive.rig.id')) === 'chase', 'with the player\'s own camera', await val('__drive.rig.id'));
    ok((await val('JSON.parse(localStorage.mayonaka || "{}").cam || 0')) !== 8, 'the film camera is not saved as theirs');
    await snap('2road');
    await val("__drive.menu().open('hub')");
    await wait(900);
    await snap('3hub');
    await click('[data-k=account]');
    await wait(900);
    await snap('4account');
    ok(await val("document.getElementById('account').open"), 'the save account opens from the menu');
    // another save, loaded while driving
    await val(`(() => { const B = t => [...document.querySelectorAll('#account button')].find(b => b.textContent.startsWith(t)), x = document.querySelector('#account textarea');
      B('Copy').click(); const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.value), c => c.charCodeAt(0)))); o.cash = 123456; o.current = 'momo'; o.cars = { momo: {} };
      x.value = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))); B('Load').click(); B('Replace')?.click(); })()`);
    await wait(800);
    const s = JSON.parse(await val('JSON.stringify({ cash: __drive.camp().career.state.cash, car: __drive.hero().id, mode: __drive.camp().mode, kept: JSON.parse(localStorage["mayonaka.campaign"]).cash })'));
    ok(s.cash === 123456 && s.car === 'momo' && s.mode === 'roam' && s.kept === 123456, 'a loaded save drives on at once', JSON.stringify(s));
    await val("document.getElementById('account').close()");
    await val("__drive.menu().open('hub')");
    await wait(400);
    await click('[data-k=casual]');
    await until('__drive.S.run && !__drive.S.camp && !__drive.S.fade');
    await wait(800);
    ok((await val('__drive.hero().id')) === 'royale' && !(await val('__drive.menu().isOpen')), 'casual mode from the menu, in its own car');
    await snap('5casual');
    await click('#home');
    await until("document.querySelector('.in-press.on') && !__drive.S.fade");
    await wait(1500);
    ok((await val('__drive.hero().id')) === 'momo' && !(await val('__drive.S.run')), 'Title: the start screen again, with the campaign car');
    await press();
    await until("__drive.S.camp && !document.body.classList.contains('intro')");
    ok((await val('__drive.camp().career.state.cash')) === 123456, 'and back into the campaign');
  }
}
await b.close();
log(bad ? bad + ' wrong' : 'all ok');
process.exit(bad ? 1 : 0);
