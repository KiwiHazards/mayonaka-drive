// node tools/request-page.mjs OUT [W H phone|desk] : Request in the pause menu (js/request.js) with real keys: typing reaches the box and not the car or
// the menu, and the page it opens is the right one. Nothing is sent: GitHub is answered here. Exits with 1 on a fault. PORT from the environment.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , out, W = 1280, H = 720, dev = 'desk'] = process.argv,
  mob = dev === 'phone',
  b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: mob, isMobile: mob }),
  p = await c.newPage();
let bad = 0;
const ok = (v, what, got = '') => {
  if (!v) bad++;
  console.log(v ? 'ok  ' : 'FAIL', what, v ? '' : got);
};
p.on('pageerror', e => ok(false, 'page error', e.message));
const asked = [];
await c.route('https://github.com/**', r => (asked.push(r.request().url()), r.fulfill({ contentType: 'text/html', body: 'GitHub' })));
await p.addInitScript(() => {
  localStorage['mayonaka.lessons'] = 'done';
  localStorage['mayonaka.campaign'] ||= JSON.stringify({ cash: 9e5, fans: 3000, at: 9, cars: { kagero: {} }, current: 'kagero', done: { hello: { medal: 'gold', best: 60 } }, stats: { km: 20 } });
});
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html?dev`);
await p.waitForFunction('window.__drive?.ready', null, { timeout: 90000 });
await p.evaluate(() => {
  __drive.camp().E.shop?.(() => {});
  __drive.menu().open('hub');
});
await p.waitForSelector('[data-k=request]');
await p.waitForTimeout(600);
await p.screenshot({ path: out + '-hub.png', timeout: 60000 });
await p.evaluate(() => document.querySelector('[data-k=request]').click());
ok(await p.evaluate(() => document.getElementById('request').open), 'the window opens');
ok(await p.evaluate(() => [...document.querySelectorAll('#request .end button')].map(x => x.disabled).join() === 'true,true,false'), 'nothing to send while the box is empty');
ok(await p.evaluate(m => (document.activeElement.tagName === 'TEXTAREA') !== m, mob), 'the box has the keyboard, but not on a phone', await p.evaluate(() => document.activeElement.outerHTML.slice(0, 90)));
await p.evaluate(() => document.querySelector('#request textarea').focus());
const was = await p.evaluate(() => JSON.stringify([__drive.menu().screen, __drive.S.s, { ...__drive.held }]));
await p.keyboard.type('More wasd rain & fog\nand a bus');
ok((await p.evaluate(() => document.querySelector('#request textarea').value)) === 'More wasd rain & fog\nand a bus', 'every key reaches the box, Enter too', await p.evaluate(() => document.querySelector('#request textarea').value));
ok((await p.evaluate(() => JSON.stringify([__drive.menu().screen, __drive.S.s, { ...__drive.held }]))) === was, 'and neither the menu nor the car');
await p.screenshot({ path: out + '-window.png', timeout: 60000 });
const [page] = await Promise.all([c.waitForEvent('page'), p.evaluate(() => document.querySelector('#request .main').click())]);
await page.waitForLoadState().catch(() => {});
const u = new URL(asked[0] || 'about:blank');
ok(u.searchParams.get('title') === 'Request: More wasd rain & fog', 'GitHub opens with it filled in', u.href);
console.log(u.searchParams.get('body'));
await p.bringToFront();
await p.screenshot({ path: out + '-sent.png', timeout: 60000 });
await p.keyboard.press('Escape');
ok(await p.evaluate(() => !document.getElementById('request').open && __drive.menu().screen === 'hub'), 'Escape closes it, and only it');
await p.evaluate(() => document.querySelector('[data-k=request]').click());
ok(await p.evaluate(() => !!document.querySelector('#request textarea').value), 'what was typed is still there');
await b.close();
process.exit(bad ? 1 : 0);
