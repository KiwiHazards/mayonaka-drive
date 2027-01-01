// node tools/quick.mjs OUT W H : quick upgrades in the garage by keyboard (below 900 px wide or 500 high: touch): the best next part, the way
// to the next class, all the money, parts from the store. Nothing is paid on the first press or by a double tap; nothing is cut off or
// out of reach. Stills in OUT-*.png. Exits with 1. PORT, default 8123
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
      bar: document.querySelector('.cm-ask')?.innerText || '',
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
// pay twice quickly: the second press does not count
await p.evaluate(() => {
  document.querySelector('[data-k="q-next"]').click();
  document.querySelector('[data-k="pay"]').click();
});
let c = await st();
ok(c.cash === 4e5 && c.k === 'pay' && c.bar, 'asked first, a double tap pays nothing');
await snap('next');
await p.waitForTimeout(400);
await press('pay');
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
await press('notnow');
c = await st();
ok(c.cash === 2e6 && sum(c.parts) === 1 && !c.bar, 'not now: nothing bought');
if (!c.quick.some(q => q.startsWith('q-class'))) ok(false, 'still offered');
await press('q-class');
await p.waitForTimeout(400);
await press('pay');
c = await st();
ok(c.r.class > '' && c.r.class !== was.r.class && c.cash < 2e6, `class ${was.r.class} to ${c.r.class}, ${2e6 - c.cash} paid`);
if (c.quick.some(q => q.startsWith('q-spend'))) {
  await press('q-spend');
  await p.waitForTimeout(400);
  await snap('spend');
  await press('pay');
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
await p.waitForTimeout(400);
ok((await p.locator('[data-k=pay]').getAttribute('aria-disabled')) === 'true', 'short of money: cannot be paid');
await snap('short');
const r = await p.evaluate(() => {
  const x = document.querySelector('[data-k=pay]').getBoundingClientRect();
  return x.top >= 0 && x.bottom <= innerHeight && x.width > 40;
});
ok(r, 'the pay button is in view');
await p.evaluate(() => __drive.menu().open('garage'));
// everything bought
await p.evaluate(() => {
  const C = __drive.camp().career;
  C.state.cash = 1e9;
  __drive.menu().open('tune', 'kagero');
});
await press('q-spend');
await p.waitForTimeout(400);
await press('pay');
c = await st();
ok(sum(c.parts) === 27 && !c.quick.length, 'everything money buys: ' + sum(c.parts) + ' levels, then no more offers');
await snap('full');
console.log(bad ? bad + ' FAIL' : 'all ok');
await b.close();
process.exit(bad ? 1 : 0);
