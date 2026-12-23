// node tools/gauges.mjs money                 what buying, fitting and loading do to a career: Node only
// node tools/gauges.mjs shop OUT              buys, fits and reloads through the garage with the keyboard
// node tools/gauges.mjs gps OUT W H [1]       buys and fits the GPS lines through the garage with the keyboard, too dear, reloaded; 1 for a phone
// node tools/gauges.mjs look OUT W H [1]      every cluster on the road at idle, half revs and the redline, with extras, in an event, photo and casual; 1 for a phone
// Exits with 1 when something is wrong. Browser parts need a server (PORT, default 8123).
import { createRequire } from 'module';
const [, , part = 'money', out = 'tools/out/gauges', W = 1280, H = 720, phone] = process.argv;
let bad = 0;
const ok = (c, m) => {
  console.log((c ? '  ok   ' : '  FAIL ') + m);
  if (!c) bad++;
};
const done = async b => {
  await b?.close();
  console.log(bad ? bad + ' wrong' : 'all good');
  process.exit(bad ? 1 : 0);
};
const SAVE = { cash: 5e6, fans: 3000, at: 9, cars: { kagero: { parts: { nitro: 2, turbo: 2 } }, momo: {} }, current: 'kagero', done: {} };

if (part === 'money') {
  const { Career, GAUGES, GAUGE_IDS } = await import('../js/career.js');
  const c = new Career(SAVE),
    s = c.state,
    paid = f => {
      const was = s.cash,
        r = f();
      return [was - s.cash, r.ok];
    };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(c.gaugeFitted('kagero', 'std') && !s.cars.kagero.gauge, 'an old save has the standard cluster and no new field on the car');
  const strip = x => (({ gauges, ...o }) => o)(x);
  const old = strip(new Career(SAVE).toJSON());
  ok(old.cash === 5e6 && Object.keys(old.cars).join() === 'kagero,momo' && old.cars.kagero.parts.nitro === 2, 'and the rest of it as it was');
  ok(same(paid(() => c.buyGauge('kagero', 'vfd')), [160000, true]) && c.gaugeFitted('kagero', 'vfd'), 'buying pays once and fits it');
  ok(same(paid(() => c.buyGauge('kagero', 'vfd')), [0, false]), 'a second time costs nothing');
  ok(same(paid(() => c.fitGauge('momo', 'vfd')), [0, true]) && c.gaugeFitted('momo', 'vfd'), 'free on another car');
  ok(same(paid(() => c.fitGauge('momo', 'moon')), [0, false]) && c.gaugeFitted('momo', 'vfd'), 'what is not owned cannot be fitted');
  ok(same(paid(() => c.buyGauge('kagero', 'chime')), [10000, true]) && !c.gaugeFitted('kagero', 'chime'), 'the chime stays off until switched on');
  c.fitGauge('kagero', 'chime');
  c.buyGauge('kagero', 'boost');
  c.buyGauge('kagero', 'amber');
  ok(same(s.cars.kagero.gauge, { cluster: 'vfd', light: 'amber', boost: true, chime: true }), 'extras and light on one car ' + JSON.stringify(s.cars.kagero.gauge));
  ok(same(new Career(JSON.stringify(c)).toJSON(), c.toJSON()), 'saved and loaded the same');
  c.buyCar('tsubame');
  ok(c.gaugeFitted('tsubame', 'vfd') && s.cars.tsubame.gauge !== s.cars.kagero.gauge, 'a new car starts with the same gauges, its own copy');
  c.fitGauge('kagero', 'amber', false);
  c.fitGauge('kagero', 'boost', false);
  c.fitGauge('kagero', 'chime', false);
  c.fitGauge('kagero', 'std');
  ok(!('gauge' in s.cars.kagero) && c.ownsGauge('vfd'), 'back to standard leaves nothing behind, and it is still owned');
  s.cash = 7e5;
  ok(c.gaugeFitted('kagero', 'map') && !c.ownsGauge('line') && !c.ownsGauge('race'), 'GPS: every car starts with the map only');
  ok(same(paid(() => c.buyGauge('kagero', 'race')), [600000, true]) && c.gaugeFitted('kagero', 'race') && c.gaugeFitted('momo', 'map'), 'the racing line is bought and fitted to this car alone');
  ok(same(paid(() => c.buyGauge('momo', 'race')), [0, false]) && same(paid(() => c.fitGauge('momo', 'race')), [0, true]), 'paid for once, free on another car');
  ok(same(paid(() => c.buyGauge('momo', 'line')), [0, false]) && c.gaugeFitted('momo', 'race'), 'the road line is too dear now: nothing changes');
  ok(c.gaugeFitted('kagero', 'std') && same(new Career(JSON.stringify(c)).toJSON(), c.toJSON()), 'the cluster is left alone; saved and loaded the same');
  c.fitGauge('kagero', 'map');
  ok(!('gauge' in s.cars.kagero) && c.ownsGauge('race'), 'back to the map leaves nothing behind, and it is still owned');
  ok(!new Career({ ...SAVE, cars: { kagero: { gauge: { gps: 'race' } } } }).state.cars.kagero.gauge, 'a line nobody bought is not fitted');
  s.cash = 39999;
  ok(same(paid(() => c.buyGauge('kagero', 'taxi')), [0, false]) && !c.ownsGauge('taxi'), 'not enough money: nothing bought, nothing paid');
  ok(!c.buyGauge('kagero', 'nope').ok && !c.buyGauge('nope', 'taxi').ok && !c.fitGauge('kagero', 'constructor').ok, 'unknown gauge or car');
  const junk = [null, 5, 'vfd', {}, [], ['vfd', 'vfd', null, {}, 'std', '__proto__', 'nope'], { vfd: 1 }],
    fits = [null, 7, 'vfd', [], { cluster: 'moon' }, { cluster: 'amber', light: 'vfd', boost: 'yes', shift: 1 }, { cluster: 'vfd', light: {}, chime: true }];
  let fine = true;
  for (const gauges of junk)
    for (const gauge of fits) {
      const n = new Career({ ...SAVE, gauges, cars: { ...SAVE.cars, kagero: { ...SAVE.cars.kagero, gauge } } }),
        f = n.state.cars.kagero?.gauge;
      if (n.state.cash !== 5e6 || Object.keys(n.state.cars).length !== 2 || n.state.cars.kagero.parts.nitro !== 2) fine = false;
      if (new Set(n.state.gauges).size !== n.state.gauges.length || n.state.gauges.some(k => !(GAUGES[k]?.price > 0))) fine = false;
      if (f && (Object.keys(f).join() !== 'cluster' || f.cluster !== 'vfd' || !n.ownsGauge('vfd'))) fine = false;
    }
  ok(fine, junk.length * fits.length + ' broken saves: money and cars kept, only owned and known gauges fitted');
  const w = new Career({ ...SAVE, gauges: ['vfd'] });
  Object.assign(w.state, new Career().state);
  ok(!w.ownsGauge('vfd'), 'starting over clears them');
  console.log('  ' + GAUGE_IDS.map(k => k + ' ' + GAUGES[k].price).join(', '));
  await done();
}

const pw = createRequire(import.meta.url)('playwright');
const mob = phone === '1';
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: mob, isMobile: mob, deviceScaleFactor: mob ? 2 : 1 }),
  p = await ctx.newPage();
p.on('pageerror', e => (bad++, console.log('PAGE ERROR', e.message, e.stack?.slice(0, 500))));
p.on('console', m => m.type() === 'error' && console.log('error', m.text().slice(0, 300)));
const open = async q => {
  await p.goto(`http://localhost:${process.env.PORT || 8123}/index.html${q}`);
  await p.waitForFunction('window.__drive?.ready || document.body.classList.contains("ready")', null, { timeout: 60000 });
};
const shot = n => p.screenshot({ path: `${out}-${n}.png` });

if (part === 'shop') {
  await p.addInitScript(s => (localStorage['mayonaka.campaign'] ||= s), JSON.stringify({ ...SAVE, cash: 300000 }));
  await open('?dev');
  const st = () => p.evaluate(() => (s => ({ cash: s.cash, own: s.gauges.join(), fit: s.cars[s.current].gauge || null }))(__drive.camp().career.state));
  const start = () => p.evaluate(async () => (await __drive.startCampaign(), __drive.showroom('garage'), __drive.menu().open('garage')));
  const at = () => p.evaluate(() => document.activeElement?.dataset?.k || document.activeElement?.tagName);
  const press = async (...k) => {
    for (const x of k) await p.keyboard.press(x);
  };
  // walk with the arrow keys until the wanted thing has the focus
  const walk = async (want, key = 'ArrowDown', n = 40) => {
    for (let i = 0; i < n && (await at()) !== want; i++) await press(key);
    ok((await at()) === want, `keyboard reaches ${want}`);
  };
  await start();
  await p.evaluate(() => document.querySelector('[data-k="gauges"]').focus());
  await press('Enter');
  ok((await p.evaluate(() => __drive.menu().screen)) === 'gauges', 'Gauges opens from the garage');
  ok((await at()) === 'row-std', 'the fitted cluster is open and has the focus');
  await p.evaluate(() => __drive.frame(0.016, true));
  await p.waitForTimeout(500);
  await shot('shop-std');
  await walk('row-vfd');
  ok((await p.evaluate(() => document.querySelector('.gg-bench canvas').getAttribute('aria-label'))) === 'Preview: Blue digital', 'the bench shows it before it is bought');
  await walk('fit');
  await press('Enter');
  ok((await st()).cash === 300000 && (await at()) === 'pay', 'the first press only asks');
  await p.waitForTimeout(400);
  await press('Enter');
  ok(JSON.stringify(await st()) === '{"cash":140000,"own":"vfd","fit":{"cluster":"vfd"}}', 'bought and fitted ' + JSON.stringify(await st()));
  await p.waitForTimeout(2600);
  await shot('shop-vfd');
  await walk('row-bay');
  await walk('fit');
  await press('Enter');
  ok((await st()).cash === 140000 && (await st()).own === 'vfd', 'too dear: nothing changes');
  await walk('g-boost');
  await press('Enter');
  await p.waitForTimeout(400);
  await press('Enter');
  await walk('g-boost');
  await press('Enter', 'Enter');
  ok((await st()).fit.boost === true && (await st()).cash === 70000, 'an extra goes on, off and on again for one price');
  for (let i = 0; i < 9 && !/^g-(own|green|amber|ice|red|white)$/.test(await at()); i++) await press('ArrowDown');
  await walk('g-green', 'ArrowLeft', 5);
  await press('Enter');
  await p.waitForTimeout(400);
  await press('Enter');
  await p.waitForTimeout(700);
  await shot('shop-more');
  ok((await st()).fit.light === 'green', 'light colour fitted');
  await walk('g-own', 'ArrowLeft', 6);
  await press('Enter');
  ok(!(await st()).fit.light, 'and its own colour again');
  await press('Escape');
  ok((await p.evaluate(() => __drive.menu().screen)) === 'garage' && (await at()) === 'gauges', 'back goes to the garage, to the same button');
  const kept = JSON.stringify(await st());
  await open('?dev');
  await start();
  ok(JSON.stringify(await st()) === kept, 'the same after loading the page again ' + kept);
  await p.evaluate(() => (__drive.menu().close(), __drive.camp().roam()));
  await p.evaluate(() => __drive.gauges().tick(0.05, __drive.camp().body, 'roam', true));
  ok(await p.evaluate(() => __drive.gauges().one.id === 'vfd' && document.getElementById('stage').classList.contains('gauged')), 'and on the road');
  await done(b);
}

if (part === 'gps') {
  await p.addInitScript(s => ((localStorage['mayonaka.campaign'] ||= s), (localStorage['mayonaka.lessons'] = 'done')), JSON.stringify({ ...SAVE, cash: 700000 }));
  await open('?dev');
  const st = () => p.evaluate(() => (s => [s.cash, s.gauges.join(), s.cars[s.current].gauge?.gps || 'map'].join(' '))(__drive.camp().career.state)),
    start = () => p.evaluate(async () => (await __drive.startCampaign(), __drive.showroom('garage'), __drive.menu().open('garage'))),
    at = () => p.evaluate(() => document.activeElement?.dataset?.k || document.activeElement?.tagName),
    says = async (want, m) => ok((await st()) === want, m + ': ' + (await st())),
    walk = async want => {
      for (let i = 0; i < 40 && (await at()) !== want; i++) await p.keyboard.press('ArrowDown');
      ok((await at()) === want, `keyboard reaches ${want}`);
    },
    enter = () => p.keyboard.press('Enter'),
    still = async n => {
      await p.evaluate(() => __drive.frame(0.016, true));
      await p.waitForTimeout(2600);
      const wide = await p.evaluate(() => {
        const a = document.querySelector('.cm-panel').getBoundingClientRect(),
          c = document.querySelector('.gg-road canvas').getBoundingClientRect();
        return c.left >= a.left && c.right <= a.right && c.width > 150;
      });
      ok(wide, n + ': the little road fits its panel');
      await shot(n);
    };
  await start();
  await p.evaluate(() => document.querySelector('[data-k="gps"]').focus());
  await shot('garage');
  await enter();
  ok((await p.evaluate(() => __drive.menu().screen)) === 'gps' && (await at()) === 'row-map', 'GPS opens from the garage, on what is fitted');
  await still('gps-map');
  await walk('row-race');
  await enter();
  ok((await p.evaluate(() => document.querySelector('.gg-road canvas').getAttribute('aria-label'))) === 'Preview: Racing line', 'shown before it is bought');
  await walk('fit');
  await enter();
  await says('700000  map', 'the first press only asks');
  await p.waitForTimeout(400);
  await enter();
  await says('100000 race race', 'bought and fitted');
  await still('gps-race');
  await p.evaluate(() => document.querySelector('[data-k="row-line"]').focus());
  await enter();
  await walk('fit');
  await enter();
  await says('100000 race race', 'the road line is too dear: nothing changes');
  await still('gps-line');
  await p.keyboard.press('Escape');
  ok((await p.evaluate(() => __drive.menu().screen)) === 'garage' && (await at()) === 'gps', 'back goes to the garage, to the same button');
  await open('?dev');
  await start();
  await says('100000 race race', 'the same after loading the page again');
  await done(b);
}

// ---- look
await p.addInitScript(s => ((localStorage['mayonaka.campaign'] = s), (localStorage['mayonaka.lessons'] = 'done')), JSON.stringify({ ...SAVE, gauges: ['taxi', 'pods', 'vfd', 'moon', 'bay', 'pit', 'vu', 'green', 'red', 'boost', 'shift', 'sweep'] }));
await open('?dev');
await p.evaluate(async () => {
  const D = __drive,
    C = D.camp();
  await D.startCampaign();
  C.career.pickStarter?.('kagero');
  D.menu().close();
  D.menu().hud(C.hud());
  window.fit = f => {
    const c = C.career.state.cars[C.career.state.current];
    if (f) c.gauge = f;
    else delete c.gauge;
  };
  // a moment of driving, held: speed in km/h, revs as a share of the redline
  window.pose = (kmh, share, gear, boost, nitro, mode = 'roam') => {
    const b = C.body;
    Object.assign(b, { u: kmh / 3.6, w: 0, gear, boost, rpm: share * b.spec.redline, nitro: nitro * b.spec.nitro });
    D.menu().hud({ ...C.hud(), prompt: null });
    for (let i = 0; i < 30; i++) (D.gauges().tick(0.5, b, mode, true), D.gauges().one.settle());
    document.getElementById('kmh').textContent = kmh;
    document.getElementById('gear').textContent = gear;
  };
  const b = C.body;
  D.frame(0.016, true);
});
// nothing on the road's screen may lie over anything else
const clash = () =>
  p.evaluate(() => {
    const seen = q => [...document.querySelectorAll(q)].filter(e => e.offsetParent && getComputedStyle(e).display !== 'none' && !e.classList.contains('calm') && e.getBoundingClientRect().width > 2),
      list = seen('#dash, #gauge, #more, .hud-map, .hud-race, .hud-nitro, .hud-money, .gps-card, .hud-slide, .hud-skill, #touch button, #lesson').map(e => [e.id || e.className || e.dataset.hold, e.getBoundingClientRect()]),
      hit = [];
    const mine = list.filter(x => x[0] === 'dash' || x[0] === 'gauge');
    for (const [, d] of mine) {
      for (const [n, r] of list)
        if (n !== 'dash' && n !== 'gauge' && r.left < d.right - 1 && r.right > d.left + 1 && r.top < d.bottom - 1 && r.bottom > d.top + 1) hit.push(n);
      if (d.left < 0 || d.right > innerWidth || d.bottom > innerHeight) hit.push('edge of the screen');
    }
    return hit.join(', ');
  });
const state = async (name, fit, pose, more) => {
  await p.evaluate(([f, a]) => (fit(f), pose(...a)), [fit, pose]);
  if (more) await p.evaluate(more);
  await p.waitForTimeout(80);
  const c = await clash();
  ok(!c, name + (c ? ' lies over ' + c : ''));
  await shot(name);
};
const MID = [87, 0.55, 2, 0.6, 0.6],
  TOP = [204, 1, 4, 1, 0.2];
await state('std', null, MID);
for (const id of ['taxi', 'pods', 'vfd', 'moon', 'bay', 'pit', 'vu']) {
  await state(id + '-idle', { cluster: id }, [0, 0.11, 1, 0, 1]);
  await state(id + '-mid', { cluster: id }, MID);
  await state(id + '-top', { cluster: id }, TOP);
}
await state('std-extras', { boost: true, shift: true }, TOP);
await state('vu-extras', { cluster: 'vu', boost: true, shift: true }, TOP);
await state('bay-green-extras', { cluster: 'bay', light: 'green', boost: true, shift: true }, TOP);
// a turn card, a slide and points at once
await p.evaluate(() => {
  const D = __drive,
    b = D.camp().body;
  D.menu().gps.setTarget({ road: 'shinjuku', s: 900, name: 'Test', kind: 'event' });
  for (let i = 0; i < 20; i++) D.menu().gps.update(0.1, { road: D.S.road, s: b.s, lat: b.lat, psi: 0, v: 20 });
});
const busy = () => {
  const D = __drive,
    C = D.camp();
  D.menu().hud({ ...C.hud(), prompt: null, skill: { points: 1240, mult: 3, names: ['Drift', 'Near miss'], left: 0.6 }, slide: { angle: 24, side: 1, good: [12, 40], in: true, ...C.hud().slide } });
};
await state('busy', { cluster: 'moon' }, MID, busy);
await state('busy-extras', { cluster: 'vu', boost: true, shift: true }, MID, busy);
await p.evaluate(() => (__drive.menu().gps.clear(), __drive.camp().start('hello'), (__drive.camp().mode = 'run'), __drive.frame(0.016, true)));
await state('race', { cluster: 'taxi' }, [...MID, 'run']);
await state('race-extras', { cluster: 'bay', boost: true, shift: true }, [...MID, 'run']);
// the states where it must not show, and casual mode
const shown = () => p.evaluate(() => ['gauge', 'dash'].map(i => +!!document.getElementById(i).offsetParent).join());
for (const c of ['photo', 'menu']) {
  await p.evaluate(c => document.body.classList.add(c), c);
  ok((await shown()) === '0,0', c + ' hides it');
  await p.evaluate(c => document.body.classList.remove(c), c);
}
await p.evaluate(() => document.body.classList.add('bare'));
await shot('bare');
await p.evaluate(() => document.body.classList.remove('bare'));
// redraws: none when nothing moves, at most 30 a second when it all does
const cost = await p.evaluate(() => {
  const G = __drive.gauges(),
    b = __drive.camp().body;
  fit({ cluster: 'pods', sweep: true });
  for (let i = 0; i < 200; i++) G.tick(1 / 120, b, 'run', true);
  let n = G.one.draws;
  for (let i = 0; i < 120; i++) G.tick(1 / 60, b, 'run', true);
  const quiet = G.one.draws - n;
  n = G.one.draws;
  const t = performance.now();
  for (let i = 0; i < 1200; i++) {
    b.rpm = 4500 + 3000 * Math.sin(i / 20);
    G.tick(1 / 120, b, 'run', true);
  }
  const ms = (performance.now() - t) / (G.one.draws - n);
  const moving = (G.one.draws - n) / 10;
  // start-up sweep on the grid
  b.rpm = 900;
  b.u = 0;
  for (let i = 0; i < 60; i++) G.tick(1 / 60, b, 'run', true);
  let top = 0;
  for (let i = 0; i < 190; i++) {
    G.tick(1 / 60, b, 'grid', true);
    top = Math.max(top, G.one.v.rev);
  }
  return { quiet, moving, ms, top, max: G.one.p.max, end: G.one.v.rev };
});
ok(cost.quiet === 0, 'still needles: no redraws');
ok(cost.moving <= 31, `moving needles: ${cost.moving} redraws a second, ${cost.ms.toFixed(2)} ms each here`);
ok(cost.top > cost.max * 0.97 && cost.end < 1.05, `start-up sweep reaches ${cost.top.toFixed(1)} of ${cost.max} and settles at ${cost.end.toFixed(2)}`);
await p.evaluate(() => __drive.toTitle());
ok(await p.evaluate(() => document.getElementById('gauge').hidden && !document.getElementById('stage').classList.contains('gauged')), 'gone on the title');
await p.evaluate(() => (__drive.start(), document.getElementById('kmh').textContent));
ok((await shown()).endsWith('1') && (await p.evaluate(() => !document.getElementById('gauge').offsetParent && !!document.getElementById('tach').offsetParent)), 'casual mode has the standard cluster');
await shot('casual');
await done(b);
