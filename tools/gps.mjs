// node tools/gps.mjs [OUT] : checks the minimap, the guidance and the full map with a pretend car moved along the roads.
// Needs a server (PORT, default 8123). Screenshots at three sizes go to OUT-*.png (default tools/out/gps). `quick` as a second word skips them.
import { createRequire } from 'module';
import fs from 'fs';
const pw = createRequire(import.meta.url)('playwright');
const [, , out = 'tools/out/gps', what = ''] = process.argv,
  port = process.env.PORT || 8123,
  part = process.env.PART; // dots, routes or rest: the three can run at the same time. Without it all of it, one after another (20 minutes)
let bad = 0;
const ok = (c, m) => {
  console.log((c ? '  ok   ' : '  FAIL ') + m);
  if (!c) bad++;
};
const browser = await pw.chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function open(w, h, touch) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  page.on('pageerror', e => (bad++, console.log('PAGE ERROR', e.message, e.stack?.slice(0, 500))));
  page.on('console', m => m.type() === 'error' && console.log('error', m.text().slice(0, 500)));
  await page.goto(`http://localhost:${port}/index.html?dev`);
  await page.waitForFunction('window.__drive&&window.__drive.ready', null, { timeout: 60000 });
  await page.evaluate(async () => {
    const D = __drive;
    await D.startCampaign();
    D.menu().close();
    const camp = D.camp(),
      c = camp.career.state;
    if (!c.current) {
      camp.career.pickStarter('tsubame');
      camp.roam();
      camp.fit();
    }
    // campaign.js adds `car` to its HUD state (docs/tasks/2-contracts.md); stand in for it until it does
    const hud = camp.hud.bind(camp);
    camp.hud = () => {
      const st = hud();
      st.car ||= { road: D.S.road || ['roppongi', 'shinjuku', 'bay'][D.S.di], s: camp.body.s, lat: camp.body.lat, psi: camp.body.psi, v: camp.body.speed };
      return st;
    };
    window.net = await import('./js/net.js');
    window.gps = D.menu().gps;
    window.notices = [];
    new MutationObserver(list => {
      for (const m of list) for (const n of m.addedNodes) if (/^Arrived/.test(n.textContent)) notices.push(n.textContent);
    }).observe(document.querySelector('.cm-pops'), { childList: true });
    window.roam = () => gps.hud({ mode: 'roam', map: { blips: [] } });
  });
  return page;
}

const page = await open(1280, 720, false);

if (!part || part === 'dots') {
console.log('the dot is on the road (1000 places on every road, near and wide)');
const src = fs.readFileSync(new URL('page/gps.js', import.meta.url), 'utf8').replace("'COUNT'", "'1000'");
const dots = JSON.parse(
  await page.evaluate(src => new (Object.getPrototypeOf(async () => {}).constructor)('D', src)(window.__drive), src),
);
const net_n = await page.evaluate(() => net.ROADS.length * 2); // in two sizes
const worst = Object.values(dots).reduce((a, d) => [Math.max(a[0], d.offPlan), a[1] + d.notRoad], [0, 0]);
ok(Object.keys(dots).length === net_n && worst[0] < 1 && !worst[1], `${net_n}000 places: ${worst[1]} pixels off road, plan within ${worst[0]} m`);

}

if (!part || part === 'routes') {
console.log('routes');
const routes = await page.evaluate(() => {
  const { ROADS, ROAD, route, plan } = net,
    cv = document.createElement('canvas'),
    res = { n: 0, same: 0, extra: 0, arrived: 0, back: 0, miss: [] };
  const why = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const somewhere = () => {
    const L = ROADS.filter(r => !r.ramp), // nothing to go to lies on a slip road
      R = L[(rnd() * L.length) | 0];
    return { road: R.id, s: R.from + 5 + rnd() * (R.to - R.from - 10) };
  };
  gps.setSize('near');
  for (let n = 0; n < 300; n++) {
    const a = somewhere(),
      b = somewhere(),
      psi = rnd() < 0.5 ? 0 : Math.PI,
      pa = plan(a.road, a.s),
      pb = plan(b.road, b.s);
    if ((a.road === b.road && Math.abs(a.s - b.s) < 40) || Math.hypot(pa.x - pb.x, pa.y - pb.y) < 40) continue;
    res.n++;
    const car = { ...a, lat: 0, psi, v: 25 };
    roam();
    gps.setTarget({ ...b, name: 'Test place' });
    const before = gps.stats.routes,
      arrivals = gps.stats.arrivals;
    gps.update(0.05, car);
    const want = route({ ...a, lat: 0, dir: psi ? -1 : 1 }, b);
    if (JSON.stringify(gps.nav.r) === JSON.stringify(want)) res.same++;
    let r = gps.nav.r;
    if (r.back) {
      // turn round as told: one new route
      res.back++;
      car.psi = psi ? 0 : Math.PI;
      for (let i = 0; i < 30 && gps.target; i++) gps.update(0.05, car);
      r = gps.nav?.r;
    }
    const made = gps.stats.routes;
    // drive the route, 5 m a step, changing road where the legs do
    for (const l of r?.legs || []) {
      const sg = Math.sign(l.b - l.a);
      for (let d = 0; d <= Math.abs(l.b - l.a) && gps.target; d += 5)
        gps.update(0.1, { road: l.road, s: l.a + sg * d, lat: 0, psi: sg > 0 ? 0 : Math.PI, v: 50 });
      if (gps.target) gps.update(0.1, { road: l.road, s: l.b, lat: 0, psi: sg > 0 ? 0 : Math.PI, v: 50 });
    }
    if (!gps.target && gps.stats.arrivals === arrivals + 1) res.arrived++;
    else if (res.miss.length < 5) res.miss.push([a, b]);
    res.extra += gps.stats.routes - made;
    if (gps.stats.routes > made && why.length < 4) why.push({ a, b, psi, legs: r.legs, back: r.back });
    gps.clear();
  }
  // time of route()
  const t = [];
  for (let i = 0; i < 1000; i++) {
    const a = somewhere(),
      b = somewhere(),
      t0 = performance.now();
    route({ ...a, dir: 1 }, b);
    t.push(performance.now() - t0);
  }
  t.sort((p, q) => p - q);
  res.why = why;
  res.time = [t[500], t[990], t[999]].map(v => +v.toFixed(2));
  return res;
});
ok(routes.same === routes.n, `the route shown is route(): ${routes.same} of ${routes.n}`);
ok(routes.arrived === routes.n, `driven to the end and arrived once: ${routes.arrived} of ${routes.n} (${routes.back} began by turning round) ${JSON.stringify(routes.miss)}`);
ok(routes.extra === 0, `no new route while following it (${routes.extra})`);
if (routes.extra) console.log(JSON.stringify(routes.why));
console.log(`  route(): median ${routes.time[0]} ms, 99th ${routes.time[1]} ms, worst ${routes.time[2]} ms`);

}
if (part === 'dots' || part === 'routes') {
  await browser.close();
  console.log(bad ? `${bad} FAILED` : 'all good');
  process.exit(bad ? 1 : 0);
}

console.log('leaving the route, events, notices');
const life = await page.evaluate(async () => {
  const card = () => document.querySelector('.gps-card'),
    res = {};
  const car = { road: 'roppongi', s: 600, lat: -2, psi: 0, v: 20 };
  gps.clear();
  notices.length = 0;
  roam();
  gps.setTarget({ road: 'roppongi', s: 1800, name: 'Test place' });
  gps.update(0.1, car);
  const n0 = gps.stats.routes;
  res.card = card().textContent;
  for (let i = 0; i < 20; i++) gps.update(0.1, { ...car, s: 600 + i * 3 });
  res.still = gps.stats.routes - n0;
  gps.update(0.6, { road: 'shinjuku', s: 900, lat: 0, psi: 0, v: 20 });
  res.left = gps.stats.routes - n0;
  res.from = gps.nav.from.road;
  const n1 = gps.stats.routes;
  for (let i = 0; i < 4; i++) gps.update(0.1, { road: 'shinjuku', s: 900, lat: 0, psi: Math.PI, v: 0 });
  res.spin = gps.stats.routes - n1; // under .6 s facing back is only a spin
  for (let i = 0; i < 20; i++) gps.update(0.1, { road: 'shinjuku', s: 900, lat: 0, psi: Math.PI, v: 10 });
  res.turned = gps.stats.routes - n1;
  res.dir = gps.nav.from.dir;
  // during an event the destination is ignored
  gps.hud({ mode: 'grid', map: { blips: [] } });
  res.hidden = card().hidden;
  for (let i = 0; i < 5; i++) gps.update(0.1, { road: 'roppongi', s: 1800, lat: 0, psi: 0, v: 20 });
  res.kept = !!gps.target && card().hidden;
  gps.hud({ mode: 'run', map: { blips: [] } });
  gps.update(0.1, { road: 'roppongi', s: 1800, lat: 0, psi: 0, v: 20 });
  res.kept2 = !!gps.target && card().hidden;
  roam();
  for (let i = 0; i < 5; i++) gps.update(0.1, { road: 'roppongi', s: 1500, lat: 0, psi: 0, v: 20 });
  res.after = !card().hidden;
  for (let i = 0; i < 10; i++) gps.update(0.1, { road: 'roppongi', s: 1790, lat: 0, psi: 0, v: 20 });
  await new Promise(r => setTimeout(r, 0));
  res.arrived = !gps.target && card().hidden;
  res.notices = [...notices];
  // a fork ahead
  gps.setTarget({ road: 'yasukuni', s: 900, name: 'Test place' });
  gps.update(0.1, { road: 'roppongi', s: 1500, lat: -2, psi: 0, v: 20 });
  res.fork = card().textContent;
  gps.setTarget('garage');
  res.byId = gps.target?.name;
  gps.clear();
  return res;
});
ok(/Head to.*Test place.*left/.test(life.card), `card: ${life.card}`);
ok(life.still === 0 && life.left === 1 && life.from === 'shinjuku', 'a new route once the car is off it');
ok(life.spin === 0 && life.turned === 1 && life.dir === -1, 'a new route after turning round, not for a moment sideways');
ok(life.hidden && life.kept && life.kept2 && life.after, 'ignored on the grid and in the race, back afterwards');
ok(life.arrived && life.notices.length === 1, `cleared on arrival, one notice: ${life.notices}`);
ok(/Lane left for\s*City centre/.test(life.fork), `fork: ${life.fork}`);
ok(life.byId === 'Night Owl Tuning', 'setTarget takes the id of a shop');

console.log('minimap drawing time (software-rendered machine, no graphics card)');
const time = await page.evaluate(() => {
  const cv = document.querySelector('.hud-map'),
    res = {};
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  roam();
  gps.setTarget({ road: 'showa', s: 300, name: 'Test place' });
  gps.update(0.1, { road: 'roppongi', s: 600, lat: 0, psi: 0, v: 20 });
  for (const size of ['near', 'wide']) {
    gps.setSize(size);
    for (const flush of [false, true]) {
      const t = [],
        g = cv.getContext('2d');
      for (let i = 0; i < 600; i++) {
        const R = net.ROADS[i % 12],
          car = { road: R.id, s: R.from + rnd() * (R.to - R.from), lat: -2, psi: rnd() * 6, v: 30 };
        const t0 = performance.now();
        gps.mini(cv, car);
        if (flush) g.getImageData(0, 0, 1, 1);
        t.push(performance.now() - t0);
      }
      t.sort((a, b) => a - b);
      res[size + (flush ? ' with read-back' : '')] = [t[300], t[594], t[599]].map(v => +v.toFixed(2));
    }
    // the timer is coarse: many draws in one go, rasterised at the end
    const g = cv.getContext('2d'),
      runs = [];
    for (let k = 0; k < 9; k++) {
      const t0 = performance.now();
      for (let i = 0; i < 100; i++) {
        const R = net.ROADS[i % 12];
        gps.mini(cv, { road: R.id, s: R.from + rnd() * (R.to - R.from), lat: -2, psi: rnd() * 6, v: 30 });
      }
      g.getImageData(0, 0, 1, 1);
      runs.push((performance.now() - t0) / 100);
    }
    runs.sort((a, b) => a - b);
    res[size + ' per draw in batches of 100, rasterised'] = [runs[4], runs[8], runs[8]].map(v => +v.toFixed(2));
  }
  gps.clear();
  gps.setSize('near');
  return res;
});
for (const [k, [m, p, w]] of Object.entries(time)) console.log(`  ${k}: median ${m} ms, 99th ${p} ms, worst ${w} ms`);
ok(Object.entries(time).every(([k, v]) => k.includes('read-back') || v[0] < 1.5), 'median under 1.5 ms');

console.log('keyboard only');
const state = () =>
  page.evaluate(() => ({
    k: document.activeElement?.dataset?.k,
    screen: __drive.menu().screen,
    open: __drive.menu().isOpen,
    target: gps.target && { road: gps.target.road, s: gps.target.s },
    view: gps.view && { ...gps.view },
  }));
/** Arrow keys towards the button with this data-k */
async function walk(k) {
  const seen = new Set();
  for (let i = 0; i < 160; i++) {
    const d = await page.evaluate(k => {
      const a = document.activeElement,
        b = document.querySelector(`.cm-screen [data-k="${k}"]`);
      if (a === b) return null;
      const p = a.getBoundingClientRect(),
        q = b.getBoundingClientRect(),
        x = q.left + q.width / 2 - p.left - p.width / 2,
        y = q.top + q.height / 2 - p.top - p.height / 2;
      return { x: x > 4 ? 'ArrowRight' : x < -4 ? 'ArrowLeft' : null, y: y > 4 ? 'ArrowDown' : y < -4 ? 'ArrowUp' : null, id: a.dataset.k };
    }, k);
    if (!d) return true;
    const again = seen.has(d.id);
    seen.add(d.id);
    await page.keyboard.press((again ? d.x || d.y : d.y || d.x) || 'ArrowDown');
  }
  return false;
}
await page.evaluate(() => (gps.clear(), __drive.menu().close()));
await page.keyboard.press('Escape');
ok((await state()).screen === 'hub', 'Escape opens the menu');
ok(await walk('map'), 'arrows reach Map');
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
ok((await state()).screen === 'map', 'Enter opens the map');
ok(await walk('pan'), 'arrows reach Move');
await page.keyboard.press('Enter');
const v0 = (await state()).view;
for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowDown');
await page.keyboard.press('+');
const s1 = await state();
ok(s1.view.x > v0.x && s1.view.y > v0.y && s1.view.z > v0.z && s1.k === 'pan', 'grabbed: arrows move the map, + zooms, focus stays');
await page.keyboard.press('Escape');
await page.keyboard.press('ArrowRight');
const s2 = await state();
ok(s2.screen === 'map' && s2.k !== 'pan', 'Escape lets go, arrows move the focus again');
// from the car, which stands on a road: the cross finds nothing further than 45 pixels from one
await walk('me');
await page.keyboard.press('Enter');
await walk('pan');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
let s3 = await state();
// a pin under the cross wins over the road: move on to plain road
for (let i = 0; i < 6 && s3.k !== 'dest'; i++) {
  await walk('pan');
  await page.keyboard.press('Enter');
  await page.keyboard.press(i % 2 ? 'ArrowDown' : 'ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  s3 = await state();
}
ok(s3.k === 'dest', `Enter picks the point under the cross, focus on Set destination (${s3.k})`);
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
const s4 = await state();
ok(!!s4.target && s4.k === 'dest', `destination set: ${JSON.stringify(s4.target)}`);
await page.keyboard.press('Escape'); // the details, as the list has their place again
ok((await state()).screen === 'map', 'Escape: back to the list, still on the map');
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
const s5 = await state();
ok(!s5.open && !!s5.target, 'Escape twice more: menu closed, destination kept');
await page.keyboard.press('Escape');
await walk('map');
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
ok(await walk('ev-garage'), 'arrows reach a place in the list');
await page.keyboard.press('Home');
const home = (await state()).k;
let pages = 0;
while (pages < 20 && (await state()).k !== 'ev-garage') {
  pages++;
  await page.keyboard.press('PageDown');
  if (await page.evaluate(() => document.activeElement.getBoundingClientRect().top >= document.querySelector('[data-k="ev-garage"]').getBoundingClientRect().top)) break;
}
await walk('ev-garage');
const rows = await page.evaluate(() => document.querySelectorAll('.cm [data-k^="ev-"]').length); // the list grows with the map: a page is six rows or more
ok(home === 'ev-hello' && pages <= rows / 6 && (await state()).k === 'ev-garage', `Home and ${pages} times Page Down reach it too (${rows} rows)`);
await page.keyboard.press('End');
const end = (await state()).k;
await page.keyboard.press('PageUp');
ok(end !== 'ev-garage' && (await state()).k !== end, `End (${end}) and Page Up`);
await walk('ev-garage');
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
ok((await state()).k === 'start', 'a pick from the list focuses its first button, as before');
ok((await walk('dest')) && (await walk('travel')), 'Set destination and Drive there are reachable');
ok(await walk('clear'), 'arrows reach Clear route');
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
ok(!(await state()).target, 'destination cleared');
await page.evaluate(() => __drive.menu().close());

console.log('mouse, filters and labels');
await page.evaluate(() => __drive.menu().open('map'));
await page.waitForTimeout(150);
const at = await page.evaluate(() => {
  const c = document.querySelector('.gps-canvas'),
    r = c.getBoundingClientRect(),
    v = gps.view,
    mx = r.left + r.width / 2,
    my = r.top + r.height / 2;
  // a stretch of Shinjuku without a pin on it or near it: pins are picked before the road, and more of them come with every part
  for (let s = 400; s < 2150; s += 10) {
    const p = net.plan('shinjuku', s),
      x = mx + (p.x - v.x) * v.z,
      y = my + (p.y - v.y) * v.z,
      free = [-2, 0, 2].every(a => [-2, 0, 2].every(b => document.elementFromPoint(x + a, y + b) === c));
    if (free) return { x, y, mx, my, s };
  }
  return { x: mx, y: my, mx, my, s: null };
});
const first = await page.evaluate(() => {
  const x = net.LINES.filter(l => net.ROAD[l.id].ring).flatMap(l => l.pts.map(p => p[0]));
  return ((Math.max(...x) - Math.min(...x)) * gps.view.z) / document.querySelector('.gps-canvas').clientWidth;
});
ok(first > 0.4, `the map opens on the city, not on the whole of the big map (the ring is ${(first * 100).toFixed(0)} % of its width)`);
ok(!(await page.evaluate(() => /undefined|NaN/.test(document.querySelector('.cm').textContent))), 'no empty word in the list');
await page.mouse.click(at.x, at.y);
await page.waitForTimeout(100);
const picked = await page.evaluate(() => document.querySelector('.cm-info h3')?.textContent);
ok(/Shinjuku/.test(picked), `a click on a road picks it (${picked}, s ${at.s})`);
ok(await page.evaluate(() => /by road/.test(document.querySelector('.gps-far')?.textContent) && /Way there/.test(document.querySelector('.gps-chip').textContent)), 'the way there and its length are shown');
const m0 = (await state()).view;
await page.mouse.move(at.mx, at.my);
await page.mouse.down();
await page.mouse.move(at.mx + 60, at.my + 30, { steps: 5 });
await page.mouse.up();
await page.mouse.wheel(0, -400);
await page.waitForTimeout(150);
const m1 = (await state()).view;
ok(m1.x < m0.x && m1.z > m0.z, 'drag moves the map, the wheel zooms');
await page.evaluate(() => document.querySelector('[data-k="f-places"]').click());
ok(
  await page.evaluate(async () => {
    const { SHOPS, TRAPS } = await import('./js/career.js');
    return document.querySelectorAll('.cm-events .cm-row').length === SHOPS.filter(s => !s.chapter).length + TRAPS.length;
  }),
  'filters still work',
);
await page.evaluate(() => document.querySelector('[data-pin="dealer"]').click());
ok(await page.evaluate(() => /Harbour Motors/.test(document.querySelector('.cm-info h3').textContent) && !!document.querySelector('[data-k="start"]') && !!document.querySelector('[data-k="travel"]')), 'a pin picks its place, with Open dealer and Drive there');
await page.evaluate(() => __drive.menu().close());

/** Labels on the full map never overlap each other or a pin */
const overlaps = p =>
  p.evaluate(() => {
    const b = document.querySelector('.gps-board'),
      o = b.getBoundingClientRect(),
      boxes = JSON.parse(b.dataset.labels),
      hit = (a, q) => a[0] < q[2] - 1 && a[2] > q[0] + 1 && a[1] < q[3] - 1 && a[3] > q[1] + 1;
    const solid = [...b.querySelectorAll('.cm-pin:not([hidden]), .gps-tools .cm-btn, .gps-chip')].map(e => {
      const r = e.getBoundingClientRect();
      return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top];
    });
    let n = 0;
    boxes.forEach((a, i) => (n += boxes.slice(i + 1).filter(q => hit(a, q)).length + solid.filter(q => hit(a, q)).length));
    return [boxes.length, n];
  });

if (what !== 'quick') {
  console.log('screenshots');
  for (const [w, h, touch] of [
    [1280, 720, false],
    [390, 844, true],
    [844, 390, true],
  ]) {
    const p = w === 1280 ? page : await open(w, h, touch),
      name = `${out}-${w}x${h}`,
      snap = async n => {
        await p.screenshot({ path: `${name}-${n}.png`, timeout: 30000 });
        console.log('  shot', `${name}-${n}.png`);
      };
    await p.evaluate(() => {
      const D = __drive,
        camp = D.camp();
      D.menu().close();
      gps.clear();
      gps.setSize('near');
      camp.roam();
      camp.put(0, 800, -2.1);
      for (let i = 0; i < 40; i++) {
        camp.update(1 / 60);
        D.pose(1 / 60);
      }
      D.frame(0.016, true);
      gps.setTarget({ road: 'yasukuni', s: 900, name: 'Yasukuni-dori', jp: '靖国通り' });
      // the HUD with everything on it at once, to see that nothing collides
      window.show = car => {
        const st = camp.hud();
        st.car = car || st.car;
        st.prompt = { key: 'Enter', text: 'Night Owl Tuning' };
        st.nitro = 0.7;
        st.skill = { points: 1300, mult: 3, names: ['Near miss', 'Drift'], left: 0.6 };
        for (let i = 0; i < 30; i++) gps.update(0.2, st.car);
        D.menu().hud(st);
      };
      show();
    });
    await p.waitForTimeout(400);
    await snap('hud');
    await p.evaluate(() => {
      gps.setSize('wide');
      gps.setTarget({ road: 'showa', s: 250, name: 'Showa-dori', jp: '昭和通り' });
      show({ road: 'harumi', s: 260, lat: -3, psi: 0, v: 14 });
    });
    await p.waitForTimeout(300);
    await snap('wide-downtown');
    await p.evaluate(() => {
      gps.setSize('near');
      gps.setTarget({ road: 'bay', s: 1400, name: 'Tokyo Bay', jp: '東京湾' });
      show({ road: 'yasukuni', s: 160, lat: -3, psi: 0, v: 30 });
    });
    await p.waitForTimeout(300);
    await snap('tunnel');
    await p.evaluate(() => (gps.setSize('off'), show()));
    await p.waitForTimeout(200);
    await snap('off');
    // a click or tap on the minimap: larger, then the full map (tools/touch.mjs), small again behind it
    const sizes = [];
    for (let i = 0; i < 3; i++) {
      await p.evaluate(() => document.querySelector('.hud-map').click());
      sizes.push(await p.evaluate(() => gps.size));
    }
    ok(sizes.join() === 'near,wide,near', `${w}x${h}: the minimap steps ${sizes}`);
    await p.evaluate(() => {
      gps.setSize('near');
      gps.clear();
      __drive.menu().hud(null);
      __drive.menu().open('map');
    });
    await p.waitForTimeout(400);
    await snap('map');
    let [n, hit] = await overlaps(p);
    ok(n > 3 && !hit, `${w}x${h} whole city: ${n} labels, ${hit} overlaps`);
    await p.evaluate(() => {
      document.querySelector('[data-k="ev-garage"]').click();
    });
    await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('[data-k="dest"]').click());
    await p.waitForTimeout(300);
    await snap('map-picked');
    [n, hit] = await overlaps(p);
    ok(!hit, `${w}x${h} a place picked: ${n} labels, ${hit} overlaps`);
    await p.evaluate(async () => {
      __drive.menu().open('map');
      await new Promise(r => setTimeout(r, 100));
      for (let i = 0; i < 3; i++) document.querySelector('[data-k="zin"]').click();
      Object.assign(gps.view, { x: -130, y: -120, z: 0.8 });
      document.querySelector('[data-k="zin"]').click();
      document.querySelector('[data-k="pan"]').click();
    });
    await p.waitForTimeout(300);
    await snap('map-downtown');
    [n, hit] = await overlaps(p);
    ok(!hit, `${w}x${h} downtown close: ${n} labels, ${hit} overlaps`);
    // nothing of the minimap or card over the controls
    const clash = await p.evaluate(() => {
      __drive.menu().close();
      gps.setTarget({ road: 'showa', s: 250, name: 'Showa-dori', jp: '昭和通り' });
      const res = [];
      for (const size of ['near', 'wide']) {
        gps.setSize(size);
        show();
        const box = q => [...document.querySelectorAll(q)].filter(e => e.offsetParent && e.getBoundingClientRect().width).map(e => [q, e.getBoundingClientRect()]);
        const mine = [...box('.hud-map'), ...box('.gps-card')],
          theirs = ['#touch button', '#dash', '.hud-money', '.hud-prompt', '.hud-nitro', '.hud-skill'].flatMap(box);
        for (const [a, r] of mine)
          for (const [b, q] of [...theirs, ...mine])
            if (a !== b && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) res.push(`${size}: ${a} / ${b}`);
      }
      gps.setSize('near');
      gps.clear();
      return [...new Set(res)];
    });
    ok(!clash.length, `${w}x${h} minimap and card clear of the controls ${clash.join('; ')}`);
    if (touch) {
      // two fingers zoom, one finger moves
      await p.evaluate(() => __drive.menu().open('map'));
      await p.waitForTimeout(200);
      const c = await p.evaluate(() => {
          const r = document.querySelector('.gps-canvas').getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }),
        cdp = await p.context().newCDPSession(p),
        send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
      const z0 = await p.evaluate(() => gps.view.z);
      await send('touchStart', [[c.x - 30, c.y], [c.x + 30, c.y]]);
      for (let i = 1; i <= 4; i++) await send('touchMove', [[c.x - 30 - i * 12, c.y], [c.x + 30 + i * 12, c.y]]);
      await send('touchEnd', []);
      await p.waitForTimeout(200);
      const z1 = await p.evaluate(() => gps.view.z),
        x1 = await p.evaluate(() => gps.view.x);
      await send('touchStart', [[c.x, c.y]]);
      for (let i = 1; i <= 4; i++) await send('touchMove', [[c.x + i * 15, c.y]]);
      await send('touchEnd', []);
      await p.waitForTimeout(200);
      const x2 = await p.evaluate(() => gps.view.x);
      ok(z1 > z0 * 1.5 && x2 < x1, `${w}x${h} pinch zooms (${z0.toFixed(2)} to ${z1.toFixed(2)}), a finger drags`);
    }
    if (p !== page) await p.close();
  }
}
await browser.close();
console.log(bad ? `${bad} FAILED` : 'gps ok');
process.exit(bad ? 1 : 0);
