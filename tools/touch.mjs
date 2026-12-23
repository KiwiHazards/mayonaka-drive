// PORT=8123 node tools/touch.mjs [W H [OUT]] : the game as it is on a phone (no ?dev), inside a frame as on claude.ai, with real touches: into the campaign,
// first car, back to the road, then every driving button. Fails if anything lies over a button or a button does nothing. About a minute.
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
  until = async (g, ms = 15000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(200)) if (await f.evaluate(g)) return true;
    return false;
  };
for (let i = 0; i < 10 && (await f.evaluate(() => document.body.classList.contains('intro'))); i++) {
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
await press('go2', () => !!document.querySelector('.cm-panel'));
await wait(800);
await press('take', () => !document.querySelector('[data-screen=starter]'));
await wait(800);
await press('road', () => !document.querySelector('.cm-panel') && !document.body.classList.contains('inshop'));
await wait(1500);
if (out) await p.screenshot({ path: out });
for (const q of await buttons()) ok(q.free, `${q.k} can be touched on the road${q.free ? '' : ', under ' + q.by}`);
const at = async k => (await buttons()).find(q => q.k === k),
  kmh = () => f.evaluate(() => +document.querySelector('#kmh').textContent);
await finger('touchStart', await at('gas'));
ok(await until(() => +document.querySelector('#kmh').textContent > 12, 20000), `gas held: ${await kmh()} km/h`);
await finger('touchEnd');
const fast = await kmh();
await finger('touchStart', await at('brake'));
ok(await until(() => +document.querySelector('#kmh').textContent < 5, 12000), `brake held: from ${fast} to ${await kmh()} km/h`);
await finger('touchEnd');
await b.close();
console.log(bad ? bad + ' FAILED' : 'touch: all right');
process.exit(bad ? 1 : 0);
