// node tools/quickdown.mjs OUT W H : quick downgrade in the garage and on an event's card, by keyboard (below 900 px wide or 500 high:
// touch): each class fitted by one press for nothing, back up again, nothing cut off, an event that wants a weaker car can be started.
// Stills in OUT-*.png. Exits with 1. PORT, default 8123
import { createRequire } from 'module';
import { EVENTS, CLASSES } from '../js/career.js';
const pw = createRequire(import.meta.url)('playwright'),
  [, , out = 'tools/out/quickdown', W = 1280, H = 720] = process.argv,
  touch = +W < 900 || +H < 500,
  event = EVENTS.find(e => e.cls === 'C' && e.chapter === 1 && !e.only && !e.needFans)?.id;
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  console.log(v ? '  ok ' : 'BAD  ', what);
};
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: touch, isMobile: touch });
p.on('pageerror', e => ok(false, 'page error ' + e.message));
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html?dev`);
await p.waitForFunction('window.__drive?.ready', null, { timeout: 90000 });
await p.evaluate(() => {
  const d = __drive;
  d.shot({ d: 0, s: 448 });
  const C = d.camp(),
    all = Object.fromEntries(['engine', 'turbo', 'gearbox', 'tyres', 'suspension', 'brakes', 'weight', 'aero', 'nitro'].map(k => [k, 3]));
  C.career.replace({ cash: 4e5, cars: { kagero: { parts: all } }, current: 'kagero' });
  C.enterMode();
  d.S.run = true;
  const t = document.getElementById('title');
  if (t) t.style.display = 'none';
  d.menu().open('garage');
});
const st = () =>
    p.evaluate(() => {
      const C = __drive.camp(),
        c = C.career;
      return { k: document.activeElement?.dataset.k, cash: c.state.cash, r: c.rating(), kw: C.body.spec.power, want: c.spec().power, list: [...document.querySelectorAll('.cm-stages button')].map(e => e.dataset.k.slice(3) + (e.getAttribute('aria-pressed') === 'true' ? '*' : '')) };
    }),
  press = async k => {
    const e = p.locator(`[data-k="${k}"]`);
    if (touch) await e.tap();
    else {
      await e.evaluate(x => x.focus());
      await p.keyboard.press('Enter');
    }
    await p.waitForTimeout(80);
  },
  snap = async n => {
    await p.evaluate(() => __drive.frame(0.3, true));
    await p.screenshot({ path: `${out}-${n}.png` });
  },
  cut = () => p.evaluate(() => [...document.querySelectorAll('.cm-stages *, .cm-foot button, .cm-panel button')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.className + ' ' + e.textContent.slice(0, 40)));
await press('tune');
let a = await st();
ok(a.list.length === 3 && a.list[0].endsWith('*'), 'a button for each class, the best one fitted: ' + a.list);
await p.locator('.cm-stages').scrollIntoViewIfNeeded();
await snap('open');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
for (const c of ['C', 'B', 'A']) {
  await press('st-' + c);
  a = await st();
  ok(a.r.class === c && a.cash === 4e5 && (touch || a.k === 'st-' + c), `class ${c}: ${a.r.pi}, free, focus stays ${a.r.class} ${a.k}`);
  if (c === 'C') await snap('c');
}
// an event for class C or lower, in a class A car
await p.evaluate(id => __drive.menu().open('event', id), event);
await snap('event');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
ok((await p.locator('[data-k=start]').getAttribute('aria-disabled')) === 'true', event + ': too strong');
await press('lower');
a = await st();
ok(CLASSES.indexOf(a.r.class) === 1 && a.k === 'start' && !(await p.locator('[data-k=lower]').count()), `now class ${a.r.class}, on Start`);
ok((await p.locator('[data-k=start]').getAttribute('aria-disabled')) === null, 'it can be started');
await snap('event-ready');
await p.evaluate(id => {
  __drive.menu().close();
  __drive.camp().start(id);
}, event);
a = await st();
ok(Math.abs(a.kw - a.want) < 1, 'and the car in the race has those parts');
console.log(bad ? bad + ' FAIL' : 'all ok');
await b.close();
process.exit(bad ? 1 : 0);
