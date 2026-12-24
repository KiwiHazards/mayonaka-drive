// PORT=8123 node tools/touch.mjs [W H [OUT]] : the game as it is on a phone (no ?dev), inside a frame as on claude.ai, with real touches: into the campaign,
// first car, back to the road, then every driving button. Fails if anything lies over a button or a button does nothing. About a minute.
// SLOW=4 in front waits four times as long, for a busy machine
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , W = 390, H = 844, out] = process.argv,
  PORT = process.env.PORT || 8123,
  b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }),
  p = await c.newPage(),
  t = await c.newCDPSession(p),
  wait = ms => p.waitForTimeout(ms);
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(x ? 'ok  ' : 'FAIL', what);
};
p.on('pageerror', e => ok(false, 'error on the page: ' + e.message));
await p.route('**/frame.html', r =>
  r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe src="/index.html" style="border:0;width:100vw;height:100vh;display:block"></iframe>',
  }),
);
await p.goto(`http://localhost:${PORT}/frame.html`);
while (p.frames().length < 2) await wait(100);
const f = p.frames()[1];
await f.waitForFunction(() => document.body?.classList.contains('ready'), null, { timeout: 60000 });
/** Buttons on show: name, middle, and what is really there under a finger */
const buttons = () =>
    f.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter(e => e.offsetParent && e.getBoundingClientRect().width > 2 && getComputedStyle(e).visibility !== 'hidden')
        .map(e => {
          const r = e.getBoundingClientRect(),
            x = r.x + r.width / 2,
            y = r.y + r.height / 2,
            o = document.elementFromPoint(x, y);
          return { k: e.dataset.hold || e.id || e.dataset.k || e.textContent.slice(0, 20), x, y, free: !!o && e.contains(o), by: o && (o.id || String(o.className) || o.tagName) };
        }),
    ),
  finger = (type, q) => t.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q.x, y: q.y }] : [] }),
  tap = async q => {
    await finger('touchStart', q);
    await wait(60);
    await finger('touchEnd');
  },
  until = async (g, ms = 15000, arg) => {
    for (const end = Date.now() + ms * (process.env.SLOW || 1); Date.now() < end; await wait(200)) if (await f.evaluate(g, arg)) return true;
    return false;
  };
for (let i = 0; i < 40 && (await f.evaluate(() => document.body.classList.contains('intro'))); i++) {
  await tap({ x: W / 2, y: H / 2 });
  await wait(1200);
}
const press = async (k, g) => {
  const q = (await buttons()).find(q => q.k === k);
  if (!q) return ok(false, k + ' is not there');
  ok(q.free, `${k} can be touched${q.free ? '' : ', under ' + q.by}`);
  await tap(q);
  ok(await until(g), k + ' does something');
};
ok(await until(() => !!document.querySelector('.cm-panel')), 'a touch on the start screen opens the campaign');
await wait(800);
await press('take', () => !document.querySelector('[data-screen=starter]'));
await wait(800);
await press('road', () => !document.querySelector('.cm-panel') && !document.body.classList.contains('inshop'));
await wait(1500);
if (out) await p.screenshot({ path: out });
for (const q of await buttons()) ok(q.free, `${q.k} can be touched on the road${q.free ? '' : ', under ' + q.by}`);
// the nitro bar never on a button, with the third row of buttons there or not. Shown for the measurement: the first car has no bottle
for (const row of ['', 'x-lamps', 'x-tool'])
  ok(
    await f.evaluate(row => {
      const B = document.body,
        n = document.querySelector('.hud-nitro'),
        was = [n.hidden, n.style.cssText],
        camp = document.querySelector('.camp');
      if (row) camp.classList.add(row);
      n.hidden = false;
      n.style.cssText += ';display:grid';
      const a = n.getBoundingClientRect(),
        clear = [...B.querySelectorAll('#touch button')].every(e => {
          const r = e.getBoundingClientRect();
          return !r.width || a.right <= r.left || a.left >= r.right || a.bottom <= r.top || a.top >= r.bottom;
        });
      if (row) camp.classList.remove(row);
      [n.hidden, n.style.cssText] = was;
      return a.width > 20 && clear;
    }, row),
    `nitro bar clear of the buttons ${row}`,
  );
const at = async k => (await buttons()).find(q => q.k === k),
  kmh = () => f.evaluate(() => +document.querySelector('#kmh').textContent);
await finger('touchStart', await at('gas'));
ok(await until(() => +document.querySelector('#kmh').textContent > 12, 20000), `gas held: ${await kmh()} km/h`);
await finger('touchEnd');
const fast = await kmh();
await finger('touchStart', await at('brake'));
ok(await until(() => +document.querySelector('#kmh').textContent < 5, 12000), `brake held: from ${fast} to ${await kmh()} km/h`);
await finger('touchEnd');
// a thumb slides along without lifting: left to right, and from the gas on to nitro with the gas still held
const on = () => f.evaluate(() => [...document.querySelectorAll('#touch .on')].map(e => e.dataset.hold).join());
for (const [a, b2, want] of [
  ['left', 'right', 'right'],
  ['gas', 'nos', 'nos,gas'],
]) {
  await finger('touchStart', await at(a));
  await finger('touchMove', await at(b2));
  ok(await until(w => [...document.querySelectorAll('#touch .on')].map(e => e.dataset.hold).join() === w, 6000, want), `${a} on to ${b2}: ${await on()} held`);
  await finger('touchEnd');
  ok(await until(() => !document.querySelector('#touch .on'), 6000), 'nothing held after that');
}
// the minimap: larger, then the full map, and small again afterwards
const map = () => f.evaluate(() => ((r, e) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2, size: e.dataset.size }))(document.querySelector('.hud-map').getBoundingClientRect(), document.querySelector('.hud-map')));
await tap(await map());
ok(await until(() => document.querySelector('.hud-map').dataset.size === 'wide'), 'the minimap grows');
await wait(600);
await tap(await map());
ok(await until(() => !!document.querySelector('.cm-map')), 'and then opens the full map');
await wait(600);
if (out) await p.screenshot({ path: out.replace('.png', '-map.png') });
ok((await map()).size === 'near', 'small again behind it');
// js/phone.js alone on a light page, where taps are quick enough: all count, once each, and all but the first are kept from zooming
await p.route('**/taps.html', r =>
  r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width"><body><button style="width:200px;height:200px">x</button><input style="display:block;height:90px"><script type="module" src="/js/phone.js"></script>',
  }),
);
await p.goto(`http://localhost:${PORT}/taps.html`);
await p.evaluate(() => {
  window.taps = { button: 0, input: 0, kept: 0 };
  for (const k of ['button', 'input']) document.querySelector(k).addEventListener('click', () => window.taps[k]++);
  addEventListener('touchend', e => e.defaultPrevented && window.taps.kept++);
});
for (let i = 0; i < 4; i++) await p.touchscreen.tap(100, 100);
const quick = await p.evaluate(() => ({ ...window.taps }));
ok(quick.button === 4 && quick.kept === 3, `four quick taps: ${quick.button} counted, ${quick.kept} kept from zooming`);
for (let i = 0; i < 2; i++) await p.touchscreen.tap(60, 250);
ok(await p.evaluate(() => window.taps.input === 2 && document.activeElement.tagName === 'INPUT'), 'a text box still takes its taps');
await b.close();
console.log(bad ? bad + ' FAILED' : 'touch: all right');
process.exit(bad ? 1 : 0);
