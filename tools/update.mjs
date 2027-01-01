// [W=1280 H=720 TOUCH=1] node tools/update.mjs [OUT] [start|menu] : "Update available" (js/update.js). First its rules in Node. Then a copy of the game on a
// server of its own that behaves like GitHub Pages: every file has the time of the release and may be kept for ten minutes. Two releases: one
// taken from the start screen, one from the pause menu, and the new files must be the ones that run. start, menu: only that half, about a minute. OUT: stills. Exits with 1.
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { execSync } from 'child_process';
import { newer, filesOf, createUpdate } from '../js/update.js';
let bad = 0;
const ok = (x, what, got = '') => (x || bad++, console.log(x ? 'ok  ' : 'FAIL', what, x ? '' : got)),
  root = new URL('..', import.meta.url).pathname,
  { W = 1280, H = 720, TOUCH } = process.env,
  [, , out, part] = process.argv;

// ---------------------------------------------------------------- rules
const A = 'Fri, 01 Jan 2027 09:00:00 GMT',
  B = 'Fri, 01 Jan 2027 09:05:00 GMT';
ok(newer(B, A) && !newer(A, A) && !newer(A, B) && !newer('', A) && !newer(B, 'nonsense'), 'only a later release counts');
const page = 'https://x.test/game/index.html',
  list = filesOf(fs.readFileSync(root + 'index.html', 'utf8'), page);
ok(list.length > 300 && list.every(u => u.startsWith('https://x.test/game/')), `index.html names ${list.length} files, all the game's own`);
ok(list.every(u => fs.existsSync(root + new URL(u).pathname.slice(6))), 'all of them exist');
{
  let t = 0,
    stamp = A,
    down = false,
    asked = [],
    told = 0,
    gone = 0;
  const u = createUpdate({
    now: () => t,
    mine: A,
    page,
    kept: async () => [page.replace('index.html', 'js/old.js')],
    found: () => told++,
    go: () => gone++,
    fetch: async (url, o) => {
      asked.push([url, o]);
      if (down) throw Error('down');
      return { ok: !/old/.test(url), status: /old/.test(url) ? 404 : 200, headers: { get: () => stamp }, text: async () => (url === page ? '<script src="js/a.js">' : '') };
    },
  });
  ok(!(await u.check()), 'nothing new at first');
  stamp = B;
  await u.check();
  ok(asked.length === 1, 'not asked twice within a minute');
  t += 61000;
  down = true;
  ok(!(await u.check()) && !told, 'no connection: no news, no error');
  t += 61000;
  down = false;
  ok((await u.check()) && (await u.check()) && told === 1, 'found, and told once');
  down = true;
  await u.load();
  ok(u.state === 'failed' && !gone, 'no connection: the page stays');
  down = false;
  asked = [];
  await Promise.all([u.load(), u.load()]);
  const got = asked.filter(([, o]) => o.method !== 'HEAD');
  ok(gone === 1 && got.length === 3 && got.every(([, o]) => o.cache === 'no-cache'), 'every file once, asked of the server, then the page; a file that has gone does not matter', JSON.stringify(asked));
}

// ---------------------------------------------------------------- the game
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'update-'));
for (const f of execSync('git ls-files -co --exclude-standard', { cwd: root, encoding: 'utf8' }).split('\n'))
  if (/^(js|vendor|art|styles)\/|^[^/]+\.(css|html|js|webmanifest|png)$/.test(f) && fs.existsSync(root + f)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.copyFileSync(root + f, path.join(dir, f));
  }
// the copy for playing offline (sw.js) here too, though this is no https
const phone = path.join(dir, 'js/phone.js'),
  was = fs.readFileSync(phone, 'utf8');
fs.writeFileSync(phone, was.replace("location.protocol === 'https:' && ", ''));
ok(fs.readFileSync(phone, 'utf8') !== was, 'sw.js switched on in the copy');
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/json' },
  deep = path.join(dir, 'js/career.js'),
  text = fs.readFileSync(deep, 'utf8');
let stamp = Date.now() - 3600000,
  down = false;
const release = n => {
  fs.writeFileSync(deep, text + `\nglobalThis.build = ${n};\n`);
  stamp += 300000;
};
const server = http.createServer((q, r) => {
  if (down) return q.socket.destroy();
  const f = path.join(dir, path.normalize(new URL(q.url, 'http://x').pathname)),
    there = f.startsWith(dir) && fs.existsSync(f) && fs.statSync(f).isFile();
  r.writeHead(there ? 200 : 404, { 'content-type': TYPE[path.extname(f)] || 'text/plain', 'last-modified': new Date(stamp).toUTCString(), 'cache-control': 'max-age=600' });
  if (q.method === 'HEAD' || !there) return r.end();
  fs.createReadStream(f).pipe(r);
});
release(1);
await new Promise(go => server.listen(0, go));
const pw = createRequire(import.meta.url)('playwright'),
  b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: !!TOUCH, isMobile: !!TOUCH }),
  val = e => p.evaluate(e),
  until = e => p.waitForFunction(e, null, { timeout: 90000, polling: 100 }),
  snap = n => out && p.screenshot({ path: `${out}-${n}.png`, timeout: 60000 }),
  look = () => val("(window.ahead = (window.ahead || 0) + 61000, document.dispatchEvent(new Event('visibilitychange')))"),
  click = k => val(`document.querySelector('${k}').click()`),
  start = async () => {
    for (let i = 0; i < 80 && !(await val("!!document.querySelector('.in-start')")); i++) {
      await val("document.querySelector('#intro')?.dispatchEvent(new PointerEvent('pointerdown'))");
      await p.waitForTimeout(300);
    }
    await until("document.querySelector('.in-press.on')");
  };
p.on('pageerror', e => ok(false, 'page error', e.message));
await p.addInitScript(() => {
  const now = performance.now.bind(performance);
  performance.now = () => now() + (window.ahead || 0);
  localStorage['mayonaka.lessons'] = 'done';
  localStorage['mayonaka.campaign'] ||= JSON.stringify({ name: 'Kaze', cash: 9e5, fans: 3000, at: 9, cars: { kagero: { parts: {}, look: { paint: 3 } } }, current: 'kagero', done: { hello: { medal: 'gold', best: 60 } }, stats: { km: 20 } });
});
try {
  await p.goto(`http://localhost:${server.address().port}/index.html?updates`, { waitUntil: 'domcontentloaded' });
  await start();
  await until("navigator.serviceWorker.controller && caches.open('mayonaka').then(c => c.keys()).then(k => k.length > 100)");
  await look();
  await p.waitForTimeout(500);
  ok(await val("globalThis.build === 1 && document.querySelector('.in-update').hidden"), 'the first build: nothing to tell');
  if (part !== 'menu') {
  release(2);
  await look();
  await until("!document.querySelector('.in-update').hidden");
  ok(true, 'a release: the start screen says so');
  ok(await val("fetch('js/career.js').then(r => r.text()).then(t => t.includes('build = 1'))"), 'the browser still keeps the old file, as on the website');
  await snap('start');
  const box = await p.locator('.in-update').boundingBox();
  ok(box.x >= 0 && box.x + box.width <= +W && box.height >= 44, 'the button is on the screen', JSON.stringify(box));
  down = true;
  await click('.in-update');
  await until("/No connection/.test(document.querySelector('.in-update').textContent)");
  ok(await val('globalThis.build === 1 && document.body.classList.contains("intro")'), 'no connection: it says so, nothing else happens');
  down = false;
  const q = await p.locator('.in-update').boundingBox(), // other words, another size
    mid = [q.x + q.width / 2, q.y + q.height / 2];
  await Promise.all([until('globalThis.build === 2'), TOUCH ? p.touchscreen.tap(...mid) : p.mouse.click(...mid)]);
  await start();
  ok(await val("globalThis.build === 2 && document.querySelector('.in-update').hidden"), 'pressed: the new build runs, and nothing is told any more', await val('globalThis.build'));
  }
  if (part !== 'start') {

  await val("document.querySelector('#intro').dispatchEvent(new PointerEvent('pointerdown'))");
  await until("!document.body.classList.contains('intro') && __drive.S.camp && !__drive.S.fade");
  await val('__drive.menu().close()');
  await val('(__drive.camp().roam(), __drive.camp().career.state.cash = 1234567)');
  release(3);
  await look();
  await until("[...document.querySelectorAll('.cm-pop')].some(e => /Update available/.test(e.textContent))");
  ok(true, 'on the road: one message');
  await snap('road');
  await val("__drive.menu().open('hub')");
  await until("document.querySelector('[data-k=update]')");
  await p.waitForTimeout(600);
  await snap('menu');
  const over = await val(`(() => { const a = document.querySelector('[data-k=update]').getBoundingClientRect(); return { a: [a.left, a.top, a.right, a.bottom], w: innerWidth, h: innerHeight,
    lies: [...document.querySelectorAll('[data-screen=hub] .cm-btn')].filter(e => { const q = e.getBoundingClientRect(); return e.dataset.k !== 'update' && q.left < a.right && q.right > a.left && q.top < a.bottom && q.bottom > a.top; }).map(e => e.dataset.k) }; })()`);
  ok(over.a[0] >= 0 && over.a[1] >= 0 && over.a[2] <= over.w && over.a[3] <= over.h && !over.lies.length, 'in the pause menu, on the screen and over no other button', JSON.stringify(over));
  await val("(__drive.menu().close(), __drive.camp().start('hello'), __drive.menu().open('hub'))");
  ok(await val("!document.querySelector('[data-k=update]')"), 'not in the middle of an event');
  await val("(__drive.menu().close(), __drive.camp().roam(), __drive.menu().open('hub'))");
  await Promise.all([until('globalThis.build === 3'), click('[data-k=update]')]);
  await start();
  ok(await val("globalThis.build === 3 && JSON.parse(localStorage['mayonaka.campaign']).cash === 1234567"), 'reloaded from the menu: the new build, and the campaign saved', await val("[globalThis.build, JSON.parse(localStorage['mayonaka.campaign']).cash].join()"));
  }
} catch (e) {
  ok(false, 'the game', e.message.slice(0, 400));
  await snap('fault')?.catch(() => {});
}
await b.close();
server.closeAllConnections();
server.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? bad + ' WRONG' : 'updates: all right');
process.exit(bad ? 1 : 0);
