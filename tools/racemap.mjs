// node tools/racemap.mjs [OUT] : the maps during events. Every opponent's mark against its place on the road network,
// the way of every loop event against the campaign's own finish line, city runs, and your own destination afterwards.
// Needs a server (PORT, default 8123). Screenshots, desktop and phone, go to OUT-*.png (default tools/out/racemap).
import { createRequire } from 'module';
const pw = createRequire(import.meta.url)('playwright');
const [, , out = 'tools/out/racemap'] = process.argv,
  port = process.env.PORT || 8123;
let bad = 0;
const ok = (c, m) => {
  console.log((c ? '  ok   ' : '  FAIL ') + m);
  if (!c) bad++;
};
const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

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
    const camp = D.camp();
    if (!camp.career.state.current) {
      camp.career.pickStarter('tsubame');
      camp.roam();
      camp.fit();
    }
    window.net = await import('./js/net.js');
    window.G = await import('./js/gps.js');
    window.EVENTS = (await import('./js/career.js')).EVENTS;
    window.camp = camp;
    window.gps = D.menu().gps;
    window.feed = () => D.menu().hud(camp.hud());
    // a loop event under way, the player and the opponents put where asked: [metres past the start line, lat]
    window.race = (id, me, others) => {
      camp.start(id);
      camp.mode = 'run';
      const at = m => camp.where(camp.g0 + m),
        [di, s] = at(me);
      camp.put(di, s, -2.1);
      camp.gone = me;
      camp.lastG = camp.G(di, s);
      camp.rivals.forEach((r, i) => {
        const [m, lat] = others[i % others.length];
        r.g = (((camp.g0 + m) % camp.loop) + camp.loop) % camp.loop;
        r.gone = m;
        r.lat = lat;
        const s = camp.local(r.g);
        const p = camp.path.pos(s, lat);
        r.o.group.position.set(p.x, 0, p.z);
        r.o.group.rotation.y = -camp.path.at(s).a;
      });
      feed();
    };
  });
  return page;
}

const page = await open(1280, 720, false);

console.log('the ring joins up on the plan');
const seams = await page.evaluate(() =>
  net.RING.map((id, i) => {
    const next = net.RING[(i + 1) % 3],
      a = net.plan(id, net.ROAD[id].to, -2.1),
      b = net.plan(next, net.ROAD[next].from, -2.1);
    return Math.hypot(a.x - b.x, a.y - b.y);
  }),
);
ok(Math.max(...seams) < 0.5, `district changes within ${Math.max(...seams).toFixed(3)} m`);

console.log('opponents are drawn where the network has them');
for (const size of ['near', 'wide']) {
  const res = await page.evaluate(size => {
    gps.setSize(size);
    const cv = document.createElement('canvas'),
      cases = [
        ['a bend, close by', 1500, [[1530, -5.4], [1545, -2.1], [1470, -5.4]]],
        ['the tunnel and the next district', 1850, [[1960, -5.4], [2100, -2.1], [2250, -5.4]]],
        ['far ahead and far behind', 900, [[2600, -5.4], [300, -2.1], [1700, 2.1]]],
      ];
    return cases.map(([name, me, others]) => {
      race('hello', me, others);
      const b = camp.body,
        car = { road: camp.road, s: b.s, lat: b.lat, psi: b.psi, v: 0 },
        at = gps.mini(cv, car),
        g = cv.getContext('2d', { willReadFrequently: true }),
        p = net.plan(car.road, car.s, car.lat),
        a = p.a + car.psi,
        W = cv.width;
      let worst = 0,
        rim = 0,
        red = 0;
      camp.rivals.forEach((r, i) => {
        const [di, s] = camp.where(r.g),
          q = net.plan(net.RING[di], s, r.lat),
          dx = q.x - p.x,
          dy = q.y - p.y,
          x = at.x + (dx * Math.cos(a) + dy * Math.sin(a)) * at.k,
          y = at.y - (dx * Math.sin(a) - dy * Math.cos(a)) * at.k,
          d = at.opps[i];
        if (d.off) {
          // on the rim, and in the same direction
          rim++;
          const turn = Math.atan2(d.y - at.y, d.x - at.x) - Math.atan2(y - at.y, x - at.x);
          worst = Math.max(worst, (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * Math.hypot(d.x - at.x, d.y - at.y)));
          // held at a side or at a cut corner, never under the clip
          const side = Math.min(d.x, d.y, W - d.x, W - d.y),
            cut = W * 0.72 - Math.abs(d.x - W / 2) - Math.abs(d.y - W / 2);
          if (side < 5 || cut < 6 || (side > 7 && cut > 11)) worst = 99;
        } else worst = Math.max(worst, Math.abs(d.x - x), Math.abs(d.y - y));
        const c = g.getImageData(d.x - 3, d.y, 1, 1).data;
        if (c[0] === 255 && c[1] === 106 && c[2] === 94) red++;
      });
      return { name, n: camp.rivals.length, worst, rim, red };
    });
  }, size);
  // marks may lie over one another, so most of them, not all, show their own red at that pixel
  for (const r of res)
    ok(r.n === 3 && r.worst <= 1.2 && r.red >= 2, `${size}, ${r.name}: ${r.n} marks within ${r.worst.toFixed(2)} px, ${r.rim} held on the rim`);
}

console.log('the way of every loop event');
const ways = await page.evaluate(() =>
  EVENTS.filter(e => !e.road).map(e => {
    camp.start(e.id);
    const c = camp.mapState().course,
      f = G.coursePlace(c, c.dist),
      [di, s] = camp.where(camp.finish),
      a = net.plan(f.road, f.s),
      b = net.plan(net.RING[di], s),
      gap = l => l.reduce((m, p, i) => (i ? Math.max(m, Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1])) : 0), 0),
      len = l => l.reduce((m, p, i) => (i ? m + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0),
      start = G.courseLines({ ...c, gone: 0 }),
      half = G.courseLines({ ...c, gone: c.dist / 2 }),
      end = G.courseLines({ ...c, gone: c.dist });
    return {
      id: e.id,
      off: Math.hypot(a.x - b.x, a.y - b.y),
      gap: Math.max(gap(start.ahead), gap(half.ahead), gap(half.behind)),
      // a whole lap still to come leaves nothing behind
      ok: !start.behind.length && (len(half.behind) > 100 || c.dist / 2 >= camp.loop - 1) && len(half.ahead) > 100 && end.ahead.length < 3,
    };
  }),
);
const off = Math.max(...ways.map(w => w.off)),
  gap = Math.max(...ways.map(w => w.gap));
ok(off < 0.5, `${ways.length} events: the finish drawn within ${off.toFixed(3)} m of the campaign's finish line`);
ok(gap < 16 && ways.every(w => w.ok), `lines unbroken (longest step ${gap.toFixed(1)} m), driven and still to drive follow the car`);

console.log('city runs, and your own destination');
const own = await page.evaluate(() => {
  const card = document.querySelector('.gps-card'),
    D = __drive,
    res = {};
  camp.roam();
  gps.setTarget('garage');
  feed();
  const flag = () => {
    D.menu().open('map');
    const t = document.querySelector('.gps-flag')?.getAttribute('aria-label') || '',
      finish = !!document.querySelector('.gps-finish'),
      foes = document.querySelectorAll('.gps-foe').length,
      chip = document.querySelector('.gps-chip')?.textContent || '';
    D.menu().close();
    return { t, finish, foes, chip };
  };
  res.before = flag();
  race('hello', 100, [[140, -5.4]]);
  res.race = flag();
  camp.roam();
  feed();
  res.after = flag();
  camp.start('city1');
  camp.mode = 'run';
  feed();
  res.city = flag();
  res.card = !card.hidden;
  camp.roam();
  feed();
  res.back = flag();
  return res;
});
ok(own.before.t.includes('Night Owl') && !own.before.finish, `free roam: ${own.before.t}`);
ok(!own.race.t && own.race.finish && own.race.foes === 3 && /^Race route/.test(own.race.chip), `race: ${own.race.foes} opponents, finish, "${own.race.chip}"`);
ok(own.after.t === own.before.t && !own.after.finish && !own.after.foes, 'after the race your destination is back');
ok(own.city.t.includes('Jimbocho') && own.card && !own.city.finish, `city run: ${own.city.t}, turn card shown, "${own.city.chip}"`);
ok(own.back.t === own.before.t, 'after the run your destination is back');

console.log('screenshots');
for (const [name, p] of [
  ['desktop', page],
  ['phone', await open(390, 844, true)],
])
  for (const [what, set] of [
    ['race', () => race('hello', 1850, [[1900, -5.4], [2150, -2.1], [1500, -5.4]])],
    [
      'city',
      () => {
        camp.start('city1');
        camp.mode = 'run';
        feed();
      },
    ],
  ]) {
    await p.evaluate(set);
    await p.evaluate(() => {
      gps.setSize('wide');
      for (let i = 0; i < 20; i++) camp.update(1 / 60);
      feed();
      gps.update(1, camp.hud().car);
      __drive.pose(1 / 60);
      __drive.frame(0.016, true);
    });
    await p.screenshot({ path: `${out}-${name}-${what}-hud.png` });
    await p.evaluate(() => __drive.menu().open('map'));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}-${name}-${what}-map.png` });
    await p.evaluate(() => __drive.menu().close());
  }
await browser.close();
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
