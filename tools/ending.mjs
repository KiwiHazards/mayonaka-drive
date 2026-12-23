// PORT=8123 node tools/ending.mjs OUT W H [1 for a phone] [seconds,...] : screenshots of the ending, cards and all.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const [, , out, W = 1280, H = 720, mob = '', at = '4,17,27,38,47,54,57,62'] = process.argv;
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: mob === '1', isMobile: mob === '1' });
p.on('pageerror', e => console.log('PAGE ERROR', e.message, e.stack?.slice(0, 500)));
p.on('console', m => m.type() === 'error' && console.log('error', m.text().slice(0, 600)));
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html?dev`);
await p.waitForFunction('window.__drive&&window.__drive.ready', null, { timeout: 60000 });
await p.evaluate(() => {
  const D = __drive,
    C = D.camp();
  D.shot({ d: 0, s: 478 });
  C.career.pickStarter('tsubame');
  C.career.addCar('gekko');
  C.career.state.cars.gekko.look = { paint: 1, wheels: 1, wing: 1, glow: 2 };
  Object.assign(C.career.state.stats, { km: 812.4, topKmh: 318, skillBest: 24300 });
  for (const id of ['boss1', 'boss2', 'boss3', 'boss4', 'duel2', 'race3', 'final'])
    C.career.state.done[id] = { medal: 'gold', best: id === 'final' ? 251.37 : 100 };
  C.save = () => {};
  document.body.classList.add('driving', 'camp');
  C.enterMode();
  D.S.run = true;
  C.roam();
  C.put(0, 500, -2.1);
  window.ok = C.ending.play();
});
let t = 0;
for (const s of at.split(',').map(Number)) {
  await p.evaluate(sec => {
    const D = __drive,
      C = D.camp();
    for (let i = 0; i < Math.round(sec * 30); i++) {
      D.S.t += 1 / 30;
      C.update(1 / 30);
    }
    D.frame(1 / 30, true);
  }, s - t);
  t = s;
  await p.waitForTimeout(900); // the cards fade in
  await p.evaluate(() => __drive.frame(0.001, true));
  await p.screenshot({ path: `${out}-${String(s).padStart(2, '0')}.png`, timeout: 30000 });
  console.log('shot', s);
}
await b.close();
