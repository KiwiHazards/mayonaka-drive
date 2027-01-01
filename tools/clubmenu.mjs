// PORT=8123 node tools/clubmenu.mjs OUT [W H] [ONLY=locked+new+half+full+hub+result+click]   (needs a server)
// House mode's screens with a shut door, an empty, a half and a full save: stills of every page, what lies out of its box, and a walk by
// its buttons and keys: tabs, a colour, a record, the lift, a night, its end. Under 900 px it is a phone. Exits with 1.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2),
  only = args.find(a => a.startsWith('ONLY='))?.slice(5).split('+'),
  [OUT = 'tools/out/clubmenu', W = 1280, H = 720] = args.filter(a => !a.includes('=')),
  touch = +W < 900,
  does = k => !only || only.includes(k);
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log((x ? 'ok   ' : 'FAIL ') + what);
};
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  p = await b.newPage({ viewport: { width: +W, height: +H }, ...(touch ? { hasTouch: true, isMobile: true } : {}) });
p.on('pageerror', e => ok(false, 'page error: ' + e.message + (e.stack || '').slice(0, 400)));
await p.addInitScript(() =>
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '#deck,#title,#toast,#touch{display:none!important}';
    document.head.append(s);
  }),
);
await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html?dev`);
await p.waitForFunction('window.__drive&&window.__drive.ready', null, { timeout: 90000 });
await p.evaluate(async () => {
  const D = (window.D = __drive);
  D.startCampaign();
  for (let i = 0; i < 900 && !(D.S.camp && D.S.run); i++) await new Promise(r => setTimeout(r, 100));
  const C = (window.C = D.camp());
  C.save = () => {};
  window.M = D.menu();
  M.close();
  const { NIGHTS } = await import('/js/clubnights.js'),
    EV = ['hello', 'clock1', 'tofu1', 'drift1', 'race2', 'boss1', 'race1', 'clock2', 'tofu2', 'drift2', 'race3', 'boss2', 'race4', 'clock3'];
  window.load = (medals, club) => {
    C.career.replace({
      cash: 9e6,
      fans: 3000,
      at: 9,
      cars: { tsubame: { parts: { nitro: 2 }, look: { paint: 5 } } },
      current: 'tsubame',
      done: Object.fromEntries(EV.slice(0, medals).map(k => [k, { medal: 'gold', best: 60 }])),
      club: club && { told: 1, ...club, nights: club.all ? Object.fromEntries(NIGHTS.map(n => [n.id, 3])) : club.nights },
    });
  };
  load(14, {});
  C.roam();
  C.put(1, 700, -5.4);
  D.frame(0.016, true);
});
const press = k => p.evaluate(k => document.querySelector(`[data-k="${k}"]`).click(), k),
  open = (s, club, medals = 14) => p.evaluate(([s, club, n]) => (M.close(), load(n, club), M.open(s)), [s, club, medals]),
  /** What is wider than its box, or hangs out of the panel */
  page = async name => {
    await p.waitForTimeout(1500);
    const out = await p.evaluate(() => {
      const P = document.querySelector('.cm-panel'),
        B = P.querySelector('.cm-body'),
        R = P.getBoundingClientRect(),
        bad = [];
      if (B.scrollWidth > B.clientWidth + 1) bad.push(`page ${B.scrollWidth} in ${B.clientWidth}`);
      for (const e of P.querySelectorAll('b, small, p, span, button')) {
        if (!e.offsetParent || e.closest('.cb-reel, .cb-cap, .cb-dots, .cb-stars')) continue;
        const r = e.getBoundingClientRect();
        if (r.left < R.left - 1 || r.right > R.right + 1) bad.push('outside: ' + (e.textContent || e.className).slice(0, 40));
        const t = e.closest('button');
        if (t && t !== e) {
          const q = t.getBoundingClientRect();
          if (r.right > q.right + 1 || r.bottom > q.bottom + 1) bad.push('out of its button: ' + e.textContent.slice(0, 40));
        }
      }
      return bad;
    });
    ok(!out.length, `${name}: nothing out of its box` + (out.length ? '. ' + [...new Set(out)].slice(0, 6).join(' | ') : ''));
    await p.screenshot({ path: `${OUT}-${name}.png`, timeout: 90000 });
    const more = await p.evaluate(() => {
      const B = document.querySelector('.cm-body');
      return ((B.scrollTop = B.scrollHeight), B.scrollTop > 8);
    });
    if (more) (await p.waitForTimeout(150), await p.screenshot({ path: `${OUT}-${name}-below.png`, timeout: 90000 }));
  },
  HALF = { on: 1, tint: 'blue', nights: { deep1: 3, deep2: 2, deep3: 1, alley1: 2, alley2: 1, alley3: 3, disco1: 1 } };
if (does('locked')) (await open('club', null, 7), await page('locked'));
for (const [name, club] of Object.entries({ new: {}, half: HALF, full: { on: 1, all: 1, tint: 'gold', show: 'rings' } }))
  if (does(name)) {
    await open('club', club);
    for (const t of ['floors', 'records', 'lights']) (await press('cb-tab-' + t), await page(`${name}-${t}`));
  }
if (does('hub')) (await open('hub', HALF), await page('hub'));
if (does('result')) {
  const end = async (name, id, people, club) => {
    await p.evaluate(
      async ([id, people, club]) => {
        const N = await import('/js/clubnights.js');
        M.close();
        load(14, club);
        const night = N.nightOf(id),
          st = C.career.state,
          stars = night.need.filter(x => people >= x).length,
          best = N.starsOf(st, id);
        C.gig.result = { night, floor: N.floorOf(night.floor), people, stars, best, got: N.settle(st, id, stars), next: N.nextNight(st) };
        M.open('clubresult');
      },
      [id, people, club],
    );
    await p.waitForTimeout(1500);
    await page('result-' + name);
  };
  await end('won', 'alley2', 168, { on: 1, nights: { deep1: 3, deep2: 2, deep3: 1, alley1: 2 } });
  await end('floor', 'disco3', 330, { on: 1, nights: { deep1: 3, deep2: 2, deep3: 1, alley1: 2, alley2: 1, alley3: 3, disco1: 1, disco2: 1 } });
  await end('lost', 'deep1', 23, { on: 1 });
}
if (does('click')) {
  const now = f => p.evaluate(f),
    key = k => p.keyboard.press(k),
    foc = () => now(() => document.activeElement?.dataset.k || '');
  await open('club', { nights: HALF.nights });
  ok((await foc()) === 'cb-night-disco2', 'it opens on the next night: ' + (await foc()));
  for (let i = 0; i < 9 && !(await foc()).startsWith('cb-floor'); i++) await key('ArrowLeft');
  ok((await foc()) === 'cb-floor-disco', 'left leads to the floor you look at: ' + (await foc()));
  await key('ArrowDown');
  ok((await now(() => document.querySelector('.cb-floor .cb-level').textContent)) === 'B1', 'the lift turns the page');
  await key('ArrowUp');
  await key('ArrowUp');
  await key('ArrowRight');
  ok(!(await foc()).startsWith('cb-floor'), 'right leads out of the lift: ' + (await foc()));
  await press('cb-tab-lights');
  await press('cb-tint-blue');
  ok(await now(() => C.club.now.on && C.club.now.tint === 'blue'), 'a colour switches house mode on');
  await press('cb-tint-gold');
  ok(await now(() => C.club.now.tint === 'blue'), 'a colour that is not won stays shut');
  await press('cb-tint-plain');
  ok(await now(() => C.club.now.tint === 'plain' && !C.club.now.vivid), 'colours as always');
  await press('cb-trip-soft');
  ok((await now(() => C.club.now.trip === 'soft')) && (await foc()) === 'cb-trip-soft', 'soft, and the focus stays on it');
  await press('cb-tab-records');
  await press('cb-song-deep-0');
  ok(
    await now(() => !!document.querySelector('.cb-deck.on .cb-disc')),
    'a record turns: ' + (await now(() => document.querySelector('.cb-now b').textContent)),
  );
  await press('cb-on');
  ok(await now(() => !C.club.now.on), 'switched off at the foot');
  await press('cb-tab-floors');
  await press('cb-floor-disco');
  await press('cb-night-disco2');
  await p.waitForTimeout(800);
  ok(await now(() => C.gig.on && !M.isOpen && C.gig.now.night.id === 'disco2'), 'a night starts and the menu is gone');
}
await b.close();
console.log(bad ? `${bad} wrong` : 'all fine');
process.exit(bad ? 1 : 0);
