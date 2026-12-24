// PORT=8123 node tools/paintshop.mjs [W H [OUT]] : the paint shop with real input. A wide window: by keyboard. A phone (narrow
// or low): by real touches, dragging a sticker on the car and pinching it. Controls at least 44 px with nothing over them,
// a code typed in and a broken one, undo, the save. Exits with 1. SLOW=4 for a busy machine.
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , W = 1280, H = 720, out] = process.argv,
  PORT = process.env.PORT || 8123,
  phone = +W < 760 || +H < 500,
  b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1 }),
  p = await c.newPage(),
  t = await c.newCDPSession(p);
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(x ? 'ok  ' : 'FAIL', what);
};
p.on('pageerror', e => ok(false, 'error on the page: ' + e.message));
p.setDefaultTimeout(60000 * (process.env.SLOW || 1));
await p.addInitScript(() => {
  localStorage['mayonaka.campaign'] = JSON.stringify({ cash: 500000, cars: { tsubame: { parts: {} } }, current: 'tsubame' });
  addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '#title,#toast,#deck{display:none!important}' })));
});
await p.goto(`http://localhost:${PORT}/index.html?dev`);
await p.waitForFunction('window.__drive&&window.__drive.ready', null, { timeout: 60000 });
const frames = (n = 30) =>
  p.evaluate(n => {
    for (let i = 0; i < n; i++) __drive.frame(1 / 30, false);
    __drive.frame(0.016, true);
  }, n);
await p.evaluate(() => __drive.startCampaign());
await p.waitForTimeout(500);
await p.evaluate(() => __drive.menu().open('garage'));
await frames();
const q = k => `.cm [data-k="${k}"]`,
  design = () => p.evaluate(() => __drive.camp().career.state.cars.tsubame.design || null),
  screen = () => p.evaluate(() => __drive.menu().screen),
  shot = async n => {
    if (!out) return;
    await frames(20);
    await p.screenshot({ path: `${out}-${n}.png` });
  };
const finger = (type, pts = []) => t.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
/** Every control of the screen, brought into view: big enough and really under the finger */
const controls = async name => {
  const r = await p.evaluate(() =>
    [...document.querySelectorAll('.cm [data-screen="livery"], .cm-veil, .cm')].length &&
    [...document.querySelectorAll('.cm-panel button, .cm-panel input, .cm-panel textarea')].map(e => {
      e.scrollIntoView({ block: 'nearest' });
      const r = e.getBoundingClientRect(),
        o = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { k: e.dataset.k || e.tagName, w: r.width, h: r.height, free: !!o && (e.contains(o) || o === e), in: r.right <= innerWidth + 1 && r.left >= -1 };
    }),
  );
  const small = r.filter(x => x.w < 43.5 || x.h < 43.5),
    hidden = r.filter(x => !x.free || !x.in);
  ok(!small.length && !hidden.length, `${name}: ${r.length} controls, ${small.length} under 44 px, ${hidden.length} covered or off the screen ${[...small, ...hidden].slice(0, 4).map(x => `${x.k} ${x.w | 0}x${x.h | 0}`).join(', ')}`);
};
const press = async k => {
  if (phone) {
    const el = await p.$(q(k));
    if (!el) return ok(false, k + ' is not there');
    await el.scrollIntoViewIfNeeded();
    await p.waitForTimeout(250); // a finger comes down on what has stopped moving
    const r = await el.boundingBox(),
      at = [r.x + r.width / 2, r.y + r.height / 2];
    await finger('touchStart', [at]);
    await finger('touchEnd');
    await p.waitForTimeout(80);
  } else {
    // walk the focus there with the arrows, then Enter
    for (let i = 0; i < 160; i++) {
      const [now, dir] = await p.evaluate(s => {
        const a = document.activeElement,
          b = document.querySelector(s);
        if (!b) return [false, null];
        if (a === b) return [true, null];
        const r = a.getBoundingClientRect(),
          x = b.getBoundingClientRect();
        return [false, x.top >= r.bottom - 2 ? 'ArrowDown' : x.bottom <= r.top + 2 ? 'ArrowUp' : x.left > r.left ? 'ArrowRight' : 'ArrowLeft'];
      }, q(k));
      if (now) break;
      if (!dir) return ok(false, k + ' is not there');
      await p.keyboard.press(dir);
    }
    const there = await p.evaluate(s => document.activeElement === document.querySelector(s), q(k));
    if (!there) return ok(false, 'the arrows do not reach ' + k);
    await p.keyboard.press('Enter');
  }
  await frames(4);
};

await press('look');
await press('livery');
await frames();
ok((await screen()) === 'livery', `the paint shop opens ${phone ? 'by touch' : 'by keyboard'}`);
ok((await design()) === null, 'no design is saved yet');
await controls('designs');
await shot('designs');
await press('preset3');
const jazz = await design();
ok(!!jazz, 'a ready-made design in one press, saved');
await shot('preset');
await press('preset5');
await press('undo');
ok(JSON.stringify(await design()) === JSON.stringify(jazz), 'undo brings the one before back');
await press('clear');
ok((await design()) === null, 'taken off: nothing left in the save');
await press('tab-body');
await press('two2');
await press('twocol2');
await press('stripe2');
await press('stripecol0');
ok(String(await design()) === '2,2,2,0,0,0', 'two-tone and stripes');
await controls('body');
await shot('body');
await press('tab-number');
for (const k of ['digit2', 'digit4', 'digit7']) await press(k);
let d = await design();
ok(d?.[4] === 1 && d[5] === 247, 'a number of three digits: ' + d?.[5]);
await press('digit5');
ok((await design())?.[5] === 5, 'a fourth digit starts again');
await press('nstyle2');
await press('bigger');
await controls('number');
await shot('number');
await press('nonumber');
await press('tab-stickers');
await controls('sticker grid');
await shot('grid');
await press('sticker16');
d = await design();
const at = () => design().then(a => ({ view: a.at(-6), u: a.at(-5), v: a.at(-4), size: a.at(-3), turn: a.at(-2) & 15 }));
ok(d && d.at(-7) === 16, 'a sticker added');
const was = await at();
for (const k of ['right', 'down', 'bigger', 'cw']) await press(k);
const now = await at();
ok(now.u > was.u && now.v > was.v && now.size === was.size + 1 && now.turn === 1, `moved, bigger and turned with buttons: ${JSON.stringify(now)}`);
await controls('sticker');
await shot('sticker');
if (phone) {
  await frames(60);
  /** The screen place of a point of the car (car space), if a finger there would reach the canvas */
  const where = (x, y, z) =>
    p.evaluate(
      ([x, y, z]) => {
        const D = __drive,
          h = D.hero(),
          v = new D.THREE.Vector3(x, y, z);
        h.parts.body.updateMatrixWorld(true);
        h.parts.body.localToWorld(v).project(D.rig.cam);
        const cv = document.getElementById('view'),
          r = cv.getBoundingClientRect(),
          X = r.x + ((v.x + 1) / 2) * r.width,
          Y = r.y + ((1 - v.y) / 2) * r.height;
        return { x: X, y: Y, free: document.elementFromPoint(X, Y) === cv };
      },
      [x, y, z],
    );
  const a = await where(-0.84, 0.6, -0.3),
    z = await where(-0.84, 0.6, 0.6);
  ok(a.free && z.free, `the car can be touched beside the panel (${a.x | 0}, ${a.y | 0})`);
  const cam = () => p.evaluate(() => __drive.rig.drag.x);
  const c0 = await cam(),
    s0 = await at();
  await finger('touchStart', [[a.x, a.y]]);
  for (let i = 1; i <= 5; i++) await finger('touchMove', [[a.x + ((z.x - a.x) * i) / 5, a.y + ((z.y - a.y) * i) / 5]]);
  await finger('touchEnd');
  await frames(6);
  const s1 = await at();
  ok(s1.view === 0 && s1.u > s0.u + 15 && (await cam()) === c0, `dragged along the door: u ${s0.u} to ${s1.u}, the camera stayed`);
  await shot('dragged');
  const m = await where(-0.84, 0.6, 0.6),
    pinch = async (from, to) => {
      await finger('touchStart', [[m.x - from, m.y]]);
      await finger('touchStart', [
        [m.x - from, m.y],
        [m.x + from, m.y],
      ]);
      await finger('touchMove', [
        [m.x - to, m.y],
        [m.x + to, m.y],
      ]);
      await finger('touchEnd');
      await frames(6);
    };
  await pinch(20, 45);
  const s2 = await at();
  ok(s2.size > s1.size, `two fingers apart: size ${s1.size} to ${s2.size}`);
  await pinch(45, 20);
  ok((await at()).size < s2.size, 'and together again: smaller');
  // above the car there is no paint: the camera turns, the design stays
  const sky = await where(0, 2.6, 0),
    before = String(await design());
  if (sky.free) {
    await finger('touchStart', [[sky.x, sky.y]]);
    await finger('touchMove', [[sky.x + 60, sky.y]]);
    await finger('touchEnd');
    await frames(2);
    ok((await cam()) !== c0 && String(await design()) === before, 'off the car the finger turns the camera');
  }
}
await press('across');
ok((await design()).at(-15) === 2, 'copied to the other side');
await press('remove');
await press('tab-code');
await controls('code');
const code = await p.evaluate(() => document.querySelector('.cm textarea.lv-code').value),
  mine = String(await design());
ok(/^YK-[0-9A-Z-]+$/.test(code), 'its code: ' + code);
await shot('code');
const type = async text => {
  await p.evaluate(() => {
    const i = document.querySelector('.cm input.lv-code');
    i.value = '';
    i.dispatchEvent(new Event('input'));
    i.focus();
  });
  await p.keyboard.type(text);
};
await type('YK-NOT-A-CODEx');
await p.keyboard.press('Backspace');
ok((await screen()) === 'livery', 'Backspace in the field rubs out a letter and stays');
await p.keyboard.press('Enter');
await frames(2);
ok((await p.textContent('.cm .lv-note')).includes('does not work') && String(await design()) === mine, 'a broken code says so and changes nothing');
const friend = 'YK-' + (await p.evaluate(async () => (await import('./js/livery.js')).encode((await import('./js/livery.js')).PRESETS[0].d))).slice(3);
await type(friend.toLowerCase());
await p.keyboard.press('Enter');
await frames(4);
ok((await design())?.length > 10 && String(await design()) !== mine, "a friend's code typed in");
await press('back');
ok((await screen()) === 'look', 'back to Look');
const saved = await p.evaluate(() => JSON.parse(localStorage['mayonaka.campaign']).cars.tsubame.design);
ok(String(saved) === String(await design()), 'it is in the stored save');
console.log(bad ? `${bad} failed` : 'all passed');
await b.close();
process.exit(bad ? 1 : 0);
