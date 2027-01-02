// node tools/quick.mjs OUT W H : quick upgrades in the garage by keyboard (below 900 px wide or 500 high: touch): the best next part, the way
// to the next class, all the money, parts from the store. The first press asks under the button, the second pays, a double click too, a held key
// never; nothing is cut off or out of reach. Stills in OUT-*.png. Exits with 1. PORT, default 8123
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , out = 'tools/out/quick', W = 1280, H = 720] = process.argv,
  port = process.env.PORT || 8123,
  touch = +W < 900 || +H < 500;
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  console.log(v ? '  ok ' : 'BAD  ', what);
};
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: touch, isMobile: touch });
p.on('pageerror', e => ok(false, 'page error ' + e.message));
await p.goto(`http://localhost:${port}/index.html?dev`);
await p.waitForFunction('window.__drive?.ready', null, { timeout: 90000 });
await p.evaluate(() => {
  const d = __drive;
  d.shot({ d: 0, s: 448 });
  const C = d.camp();
  C.career.replace({ cash: 4e5, cars: { kagero: {} }, current: 'kagero' });
  C.enterMode();
  d.S.run = true;
  const t = document.getElementById('title');
  if (t) t.style.display = 'none';
  d.menu().open('garage');
});
const st = () =>
  p.evaluate(() => {
    const c = __drive.camp().career;
    return {
      k: document.activeElement?.dataset.k,
      cash: c.state.cash,
      parts: { ...c.car.parts },
      had: { ...c.car.had },
      r: c.rating(),
      bar: document.querySelector('.cm-again')?.innerText || '',
      quick: [...document.querySelectorAll('.cm-quick-row')].map(e => e.dataset.k + ': ' + e.innerText.replace(/\s+/g, ' ')),
    };
  });
const sum = x => Object.values(x).reduce((a, n) => a + n, 0);
const press = async k => {
  const e = p.locator(`[data-k="${k}"]`);
  if (touch) await e.tap();
  else {
    await e.evaluate(x => x.focus());
    await p.keyboard.press('Enter');
  }
  await p.waitForTimeout(80);
};
const snap = async n => {
  await p.evaluate(() => __drive.frame(0.3, true));
  await p.screenshot({ path: `${out}-${n}.png` });
};
/** Words cut off or out of their box in the panel, and rows wider than it */
const cut = () =>
  p.evaluate(() =>
    [...document.querySelectorAll('.cm-quick *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.className + ' ' + e.textContent.slice(0, 40)),
  );
await press('tune');
let a = await st();
console.log(a.quick.join('\n'));
ok(a.quick.length === 2, 'one part already reaches the next class, so that way is not offered twice: ' + a.quick.length);
ok(a.k === 'q-next', 'the best next part is under the first press: ' + a.k);
await snap('open');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
// a key held down asks and never pays
await p.evaluate(() => document.querySelector('[data-k="q-next"]').focus());
await p.keyboard.down('Enter');
for (let i = 0; i < 5; i++) await p.keyboard.down('Enter');
await p.keyboard.up('Enter');
let c = await st();
ok(c.cash === 4e5 && c.k === 'q-next' && c.bar === 'Press again to confirm', 'asked first, a held key pays nothing: ' + c.bar);
ok(!(await p.locator('[data-k=pay]').count()), 'no bar at the foot');
await snap('next');
await press('q-next');
c = await st();
ok(sum(c.parts) === 1 && c.cash < 4e5 && c.r.pi > a.r.pi && c.k === 'q-next', 'one part bought, and on the next one: ' + JSON.stringify(c.parts));
await p.evaluate(() => {
  __drive.camp().career.state.cash = 2e6;
  __drive.menu().open('tune', 'kagero');
});
const was = await st();
await press('q-class');
await snap('class');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await press('row-tyres');
c = await st();
ok(c.cash === 2e6 && sum(c.parts) === 1 && !c.bar, 'something else pressed: nothing bought, nothing asked');
if (!c.quick.some(q => q.startsWith('q-class'))) ok(false, 'still offered');
await press('q-class');
await press('q-class');
c = await st();
ok(c.r.class > '' && c.r.class !== was.r.class && c.cash < 2e6, `class ${was.r.class} to ${c.r.class}, ${2e6 - c.cash} paid`);
if (c.quick.some(q => q.startsWith('q-spend'))) {
  await press('q-spend');
  await snap('spend');
  await press('q-spend');
  const d = await st();
  ok(d.cash >= 0 && d.cash < c.cash && d.r.pi > c.r.pi, `all the money: ${c.cash} to ${d.cash}, ${c.r.pi} to ${d.r.pi}`);
} else ok(false, 'nothing offered for the rest of the money');
// parts taken off, back on for nothing
await p.evaluate(() => {
  const C = __drive.camp().career;
  for (const q of Object.keys(C.car.parts)) C.fitPart('kagero', q, 0);
  C.state.cash = 0;
  __drive.menu().open('tune', 'kagero');
});
await snap('store');
await press('q-store');
c = await st();
ok(c.cash === 0 && sum(c.had) === 0 && sum(c.parts) > 1, 'parts from the store: free');
// no money: what is recommended can be looked at, not paid for
await press('q-next');
ok(/ short$/.test((await st()).bar), 'short of money: it says how much');
await press('q-next');
ok(sum((await st()).parts) === sum(c.parts), 'and cannot be paid');
await snap('short');
const r = await p.evaluate(() => {
  const x = document.querySelector('.cm-again').getBoundingClientRect();
  return x.top >= 0 && x.bottom <= innerHeight && x.width > 40;
});
ok(r, 'the line under the button is in view');
await p.evaluate(() => __drive.menu().open('garage'));
// everything bought
await p.evaluate(() => {
  const C = __drive.camp().career;
  C.state.cash = 1e9;
  __drive.menu().open('tune', 'kagero');
});
await press('q-spend');
await press('q-spend');
c = await st();
ok(sum(c.parts) === 27 && !c.quick.length, 'everything money buys: ' + sum(c.parts) + ' levels, then no more offers');
await snap('full');
// a real double click or double tap buys once, also where a box above closes in between
const twice = async k => {
  await p.locator(`[data-k="${k}"]`).evaluate(e => e.scrollIntoView({ block: 'center' }));
  const r = await p.locator(`[data-k="${k}"]`).boundingBox(),
    at = [r.x + r.width / 2, r.y + r.height / 2];
  ok(at[1] < +H, k + ' is on the screen');
  if (touch) for (let i = 0; i < 2; i++) await p.touchscreen.tap(...at);
  else await p.mouse.dblclick(...at);
  await p.waitForTimeout(80);
};
const fresh = () =>
  p.evaluate(() => {
    __drive.camp().career.replace({ cash: 2e6, cars: { kagero: {} }, current: 'kagero' });
    __drive.menu().open('tune', 'kagero');
  });
await fresh();
await press('row-brakes');
await twice('fit');
c = await st();
ok(c.parts.brakes === 1 && sum(c.parts) === 1 && !c.bar, 'a double click on Fit level buys one level: ' + JSON.stringify(c.parts));
await p.locator('[data-k=fit]').click();
ok((await st()).bar === (touch ? 'Tap' : 'Click') + ' again to confirm', 'one click asks: ' + (await st()).bar);
await snap('fit');
await fresh();
await press('q-next');
await twice('q-spend');
c = await st();
ok(sum(c.parts) > 1 && !c.bar, 'a double click under an open box buys: ' + JSON.stringify(c.parts));
console.log(bad ? bad + ' FAIL' : 'all ok');
await b.close();
process.exit(bad ? 1 : 0);
