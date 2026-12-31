// node tools/rulesui.mjs OUT W H : the House rules screen by keyboard (below 900 px wide or 500 high: touch): opened from Settings, laid out,
// not in force until sealed, sealed, locked in an event; the rate on an event's card, in the HUD and on the results. Nothing cut off.
// Stills in OUT-*.png. Exits with 1. Needs a server on PORT, default 8123
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright'),
  [, , out = 'tools/out/rules', W = 1280, H = 720] = process.argv,
  port = process.env.PORT || 8123,
  touch = +W < 900 || +H < 500;
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  console.log(v ? '  ok ' : 'BAD  ', what);
};
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, hasTouch: touch, isMobile: touch, deviceScaleFactor: +process.env.DPR || 1 });
p.on('pageerror', e => ok(false, 'page error ' + e.message));
await p.goto(`http://localhost:${port}/index.html?dev`);
await p.waitForFunction('window.__drive?.ready', null, { timeout: 90000 });
await p.evaluate(() => {
  const d = __drive;
  d.shot({ d: 0, s: 448 });
  const C = d.camp();
  C.career.replace({ cash: 4e5, cars: { kagero: {} }, current: 'kagero' });
  C.enterMode();
  C.roam();
  d.S.run = true;
  const t = document.getElementById('title');
  if (t) t.style.display = 'none';
  d.menu().open('hub');
});
const press = async k => {
  const e = p.locator(`[data-k="${k}"]`).first();
  if (touch) await e.tap();
  else {
    await e.evaluate(x => x.focus());
    await p.keyboard.press('Enter');
  }
  await p.waitForTimeout(120);
};
const snap = async n => {
  await p.evaluate(() => __drive.frame(0.3, true));
  await p.screenshot({ path: `${out}-${n}.png` });
};
const st = () =>
  p.evaluate(() => {
    const C = __drive.camp();
    return {
      rules: C.career.state.rules || null,
      sum: document.querySelector('.hr-sum strong')?.innerText || '',
      told: document.querySelector('.hr-told')?.innerText || '',
      k: document.activeElement?.dataset.k,
      shut: document.querySelectorAll('.hr-options [aria-disabled]').length,
      text: document.querySelector('.cm-panel')?.innerText || '',
    };
  });
/** Words cut off, or anything wider than the panel */
const cut = () =>
  p.evaluate(() => {
    const panel = document.querySelector('.cm-panel').getBoundingClientRect();
    return [...document.querySelectorAll('.cm-panel *')]
      .filter(e => {
        const r = e.getBoundingClientRect();
        return r.width && ((e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') || r.right > panel.right + 1 || r.left < panel.left - 1);
      })
      .map(e => e.className + ' ' + e.textContent.slice(0, 40));
  });
await press('settings');
await snap('settings');
ok(/pay rate 100%/i.test((await st()).text), 'Settings: the button names the rate');
await press('rules');
let a = await st();
ok(a.sum === '100%' && !a.shut, 'opened at 100%: ' + a.sum);
await snap('open');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await press('hr-realistic');
a = await st();
ok(/180%/.test(a.sum) && !a.rules, 'realistic laid out: ' + a.sum.replace(/\s+/g, ' '));
await snap('realistic');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await press('hr-standard');
await press('hr-rivals-demon');
a = await st();
ok(a.k === 'hr-rivals-demon', 'the focus stays: ' + a.k);
await press('hr-rewinds-none');
await press('hr-gears-manual');
a = await st();
ok(/100%.*170%/s.test(a.sum) && !a.rules, 'laid out, not in force: ' + a.sum.replace(/\s+/g, ' '));
await snap('laid');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await press('hr-seal');
a = await st();
ok(a.rules?.rivals === 'demon' && a.rules.rewinds === 'none' && a.sum === '170%', 'sealed: ' + JSON.stringify(a.rules));
await p.evaluate(() => (__drive.menu().close(), __drive.menu().open('event', 'race2')));
a = await st();
ok(/170%/.test(a.text) && /Rivals demon \+40%/.test(a.text), 'on the card');
await snap('card');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await p.evaluate(() => {
  const C = __drive.camp();
  __drive.menu().close();
  C.start('race2');
  for (let i = 0; i < 500; i++) (C.update(1 / 60), __drive.pose(1 / 60));
  __drive.menu().hud(C.hud());
});
ok(await p.evaluate(() => [...document.querySelectorAll('.hud-rate')].some(e => e.offsetWidth && /170%/.test(e.textContent))), 'in the race');
await snap('race');
const line = await p.evaluate(() => {
  __drive.menu().hud({ ...__drive.camp().hud(), head: 'Hot pursuit', lap: 'Lap 2/2', time: 754.32, place: 5, of: 6 });
  const e = document.querySelector('.hud-race .hud-line');
  return { over: e.scrollWidth - e.clientWidth, high: e.offsetHeight, rate: document.querySelector('.hud-race .hud-rate').offsetHeight };
});
ok(line.over <= 1 && line.high < 48 && line.rate < 30, 'the longest race line still fits: ' + JSON.stringify(line));
await snap('longest');
await p.evaluate(() => __drive.menu().open('rules'));
a = await st();
ok(a.shut > 25 && /Locked until this event is over/.test(a.told), `locked in the event: ${a.shut} choices, ${a.told}`);
await snap('locked');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
await p.evaluate(() => {
  const C = __drive.camp();
  __drive.menu().close();
  C.manual = true;
  C.place = 1;
  C.end(true);
  for (let i = 0; i < 900 && !__drive.menu().screen; i++) C.update(1 / 60);
});
await p.waitForTimeout(1500);
a = await st();
ok(/Pay rate/i.test(a.text) && /170%/.test(a.text), 'on the results');
await snap('results');
ok(!(await cut()).length, 'nothing cut off ' + (await cut()));
console.log(bad ? bad + ' BAD' : 'all right');
await b.close();
process.exit(bad ? 1 : 0);
