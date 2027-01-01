// node tools/start.mjs : does the game still start? Two browsers side by side, about half a minute, exits with 1. Two small windows, no pictures.
// One loads the page as a player does, begins the campaign and draws every city road, the pass and the garage. The other builds every car and opens
// the menus that need no event. Anything the page throws is an error. It finds a name that does not exist only on the way it takes: see tools/pick.mjs.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise(go => server.listen(0, '127.0.0.1', go)); // any free port: never somebody else's folder
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const pw = createRequire(path.join(root, 'tools/page.mjs'))('playwright');
const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const say = (ok, what) => {
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', what);
};
async function open(query) {
  const p = await browser.newPage({ viewport: { width: 256, height: 144 } });
  p.on('pageerror', e => say(false, `the page threw: ${e.message} ${(e.stack || '').split('\n')[1]?.trim() || ''}`));
  await p.addInitScript(() => {
    const q = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = f => q(t => window.__hold || f(t)); // the loop rests once the test drives by itself
  });
  await p.goto(url + query);
  await p.waitForFunction('window.__drive&&document.body.classList.contains("ready")', null, { timeout: 70000 });
  return p;
}
const places = async () => {
  const p = await open('');
  const out = await p.evaluate(async () => {
    window.__hold = true;
    const D = __drive,
      C = D.camp(),
      S = D.S,
      bad = [];
    C.career.pickStarter('tsubame');
    await D.startCampaign();
    D.menu().close();
    S.run = true;
    C.save = () => {};
    C.roam();
    const at = [
      [0, 900, -2.1],
      [1, 1200, -2.1],
      [2, 1000, -2.1],
      [3, 300, -3.75, 0, 'chuo'],
      [3, 800, -3.75, 0, 'hibiya'],
      [3, 300, -3.75, 0, 'showa'],
    ];
    at.push([4, 600, -2.2, 0, 'pass'], [5, 200, 1.5, 0, 'garage']);
    for (const a of at)
      try {
        C.put(...a);
        for (let i = 0; i < 4; i++) {
          C.update(1 / 60);
          D.pose(1 / 60);
          D.frame(1 / 60, false);
        }
        if (!Number.isFinite(C.body.s + C.body.lat + C.body.u)) throw new Error('the car has no place');
      } catch (e) {
        bad.push(`${a[4] || 'district ' + a[0]}: ${e.message}`);
      }
    return { n: at.length, bad };
  });
  say(!out.bad.length, `starts as for a player, ${out.n} places driven and drawn ${out.bad.join(' | ')}`);
};
const cars = async () => {
  const p = await open('?dev');
  const out = await p.evaluate(async () => {
    const D = __drive;
    await D.startCampaign();
    const C = D.camp(),
      M = D.menu(),
      bad = [];
    C.save = () => {};
    C.career.state.cash = 1e9;
    C.career.pickStarter('tsubame');
    const { RECORDS } = await import('./js/carlist.js');
    const { PARTS, EVENTS } = await import('./js/career.js');
    const parts = Object.fromEntries(Object.keys(PARTS).map(k => [k, 3]));
    for (const r of RECORDS)
      try {
        C.E.useCar(r.id, {}, parts);
        D.pose(1 / 60);
      } catch (e) {
        bad.push(`${r.id}: ${e.message}`);
      }
    C.E.useCar('tsubame', {}, {});
    const open = [['hub'], ['settings'], ['garage'], ['dealer'], ['gauges', 'tsubame'], ['gps', 'tsubame'], ['records'], ['book'], ['event', EVENTS[0].id]];
    for (const k of ['dyno', 'tune', 'look', 'mechanic']) open.push([k, 'tsubame']);
    let n = 0,
      rows = 0;
    for (const s of open)
      try {
        M.open(...s);
        n++;
        // rows that fold out build their insides only when opened
        for (let i = 0; i < 60; i++) {
          const b = document.querySelectorAll('#menus [aria-expanded]')[i];
          if (!b) break;
          if (b.getAttribute('aria-expanded') === 'true') continue;
          b.click();
          rows++;
        }
      } catch (e) {
        bad.push(`screen ${s[0]}: ${e.message}`);
      }
    return { cars: RECORDS.length, n, rows, bad };
  });
  say(!out.bad.length, `${out.cars} cars built with all parts, ${out.n} screens, ${out.rows} rows opened ${out.bad.join(' | ')}`);
};
await Promise.all([places(), cars()].map(p => p.catch(e => say(false, e.message.split('\n')[0]))));
await browser.close();
server.close();
console.log(bad ? `${bad} WRONG` : 'the game starts');
process.exit(bad ? 1 : 0);
