// PORT=8300 node tools/page.mjs OUT page/openrace.js PART=rate IDS=open1 FIRST=0 SEEDS=4 PACE=0.95 SKILL=0.9 TURN=120 :
// Pick your own way in the game (js/openrace.js), you driven by tools/openpilot.js with fixed random numbers, traffic about.
// PART=rate: where you finish; and of every rival: the longest stop, corners outside the streets, how often one is within 60 m,
// meetings at a light. PART=rules: how it starts, takes lights, recovers, finishes, and leaves. PART=shots: pictures.
const N = await import('./js/net.js'),
  { EVENTS } = await import('./js/career.js'),
  { profile } = await import('./js/drive.js'),
  { openRects, inRects } = await import('./js/cityrace.js'),
  O = await import('./js/openrace.js');
eval(await (await fetch('tools/openpilot.js')).text());
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
C.career.finish = () => ({ medal: null, cash: 0, fans: 0, unlocked: [] });
let res = null;
C.E.showResults = (e, r) => (res = r);
// the stock car of each event's class (js/goldghost.js)
const CAR = { 2: 'suisei', 3: 'raiden', 4: 'raiden' },
  out = [],
  b = C.body,
  open = EVENTS.filter(e => e.open),
  list = open.filter(e => 'IDS' === 'all' || 'IDS'.split(',').includes(e.id));
if (typeof KEENNESS === 'number') list.forEach(e => (e.keen = KEENNESS));
for (const id of Object.values(CAR)) C.career.owns(id) || C.career.addCar(id);
const go = async (e, n) => {
  seed = 11 + n * 97 + e.s + e.chapter * 1009;
  C.career.state.current = CAR[e.chapter];
  C.roam();
  delete C.read;
  res = null;
  C.start(e.id);
  if (typeof TRAFFIC === 'number') C.ev = { ...C.ev, traffic: TRAFFIC };
  return openpilot(C, { profile, k: PACE, skill: SKILL, turn: TURN });
};

if ('PART' === 'rules') await rules();
if ('PART' === 'shots') await shots();
if ('PART' === 'flicker') await flicker();
if ('PART' === 'menu') await menus();
if ('PART' === 'ways') await ways();
if ('PART' === 'rate') {
  const rects = openRects(null, -0.15),
    score = {};
  for (const e of list)
    for (let n = FIRST; n < FIRST + SEEDS; n++) {
      const pilot = await go(e, n),
        rivals = C.rivals.map(r => ({ still: 0, got: 0 }));
      let t = 0,
        near = 0,
        ran = 0,
        walls = 0,
        worst = 0,
        longest = 0,
        meets = 0,
        sight = 0,
        nan = 0,
        slow = 0;
      while (!res && t < 600) {
        step(1 / 60, {}, () => {
          t += 1 / 60;
          pilot.step();
          if (C.mode !== 'run') return;
          ran++;
          const me = C.cr.me();
          if (b.speed < 8 && C.time > 5) slow += 1 / 60;
          let close = 1e9;
          C.rivals.forEach((r, i) => {
            const q = rivals[i],
              c = r.city;
            if (![r.v, c.u, c.e, c.x, c.z, r.gone].every(Number.isFinite)) nan++;
            q.still = r.v < 1 && r.v > -1 && !r.done && C.time > 3 ? q.still + 1 / 60 : 0;
            longest = Math.max(longest, q.still);
            for (const f of [1, -1])
              for (const s of [1, -1]) {
                const x = c.x + (Math.sin(r.psi) * f * r.len) / 2 + (Math.cos(r.psi) * s * r.wid) / 2,
                  z = c.z - (Math.cos(r.psi) * f * r.len) / 2 + (Math.sin(r.psi) * s * r.wid) / 2;
                const deep = Math.min(...rects.map(q => Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - z, 0, z - q[3]))));
                if (!inRects(rects, x, z)) {
                  walls++;
                  if (deep > worst + 0.1) ((worst = deep), console.error('deep', deep.toFixed(2), r.len, r.wid, e.id, n, c.style, x.toFixed(1), z.toFixed(1), 'e', c.e.toFixed(1), c.lim[c.u | 0].map(v => v.toFixed(1)), 'u', c.u | 0, 'arc', !!c.T.line[c.u | 0].arc, 'back', c.back.toFixed(1), 'spin', c.spin.toFixed(2), 'psi-h', (r.psi - c.h).toFixed(2), 'v', r.v.toFixed(1), c.plans.length));
                }
              }
            const d = Math.hypot(c.x - me.x, c.z - me.z);
            close = Math.min(close, d);
            // a meeting at a light: he takes it while you are within 60 m
            if (c.got !== q.got) {
              q.got = c.got;
              if (d < 60) meets++;
            }
          });
          if (close < 60) near++;
          if (close < 200) sight++;
        });
      }
      (score[e.id] ||= []).push(res?.place || 9);
      const lights = C.rivals.map(r => r.city.got.toString(2).split('1').length - 1);
      out.push(
        `${e.id} #${n} ${CAR[e.chapter]}: ${res ? 'place ' + res.place : 'NOT FINISHED ' + C.cr.n + '/' + C.cr.checks.length} in ${C.time.toFixed(0)} s | rivals ${C.rivals
          .map((r, i) => `${r.city.style} ${r.done ? r.done.toFixed(0) + ' s' : lights[i] + ' lights'} (${r.city.plans.length - 1} changes)`)
          .join(', ')} | longest stop ${longest.toFixed(1)} s, corners off the streets ${walls} (deepest ${worst.toFixed(2)} m), within 60 m ${((100 * near) / ran).toFixed(0)}%, within 200 m ${((100 * sight) / ran).toFixed(0)}%, meetings at a light ${meets}, nan ${nan} | you: under 29 km/h ${slow.toFixed(0)} s, recovered ${pilot.recovered}`,
      );
    }
  for (const [id, p] of Object.entries(score)) out.push(`${id}: won ${p.filter(x => x === 1).length} of ${p.length}, places ${p.join('')}`);
}
return out.join('\n');

// PART=rules: order, lights, recover, pause, maps, takedown, retry and quit, slips, streets closed to the tunnels only
async function rules() {
  let bad = 0;
  const ok = (c, m) => (out.push((c ? 'ok   ' : 'FAIL ') + m), c || bad++),
    { onRoad } = await import('./js/goldghost.js'),
    { onlyCarFor } = await import('./js/slips.js'),
    idle = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 }),
    run = n => {
      for (let i = 0; i < n; i++) C.update(1 / 60);
    },
    start = id => {
      C.roam();
      C.career.state.current = CAR[EVENTS.find(e => e.id === id).chapter];
      C.start(id);
      C.read = idle;
      for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
    },
    // set down in the middle of junction n
    jump = n => {
      const J = N.JUNCTIONS[n],
        q = J.roads[0];
      C.put(3, q.s, 0, 0, q.road);
      C.body.place(q.s, 0, 0, 0);
      C.sync(0);
      run(2);
    };
  for (const e of list) {
    start(e.id);
    const cr = C.cr,
      last = cr.checks.length - 1,
      free = cr.checks.map((c, i) => (c.free ? i : -1)).filter(i => i >= 0),
      first = free.length ? free[0] : last;
    ok(C.mode === 'run' && cr.got === 0 && C.rivals.length === 3 && C.rivals.map(r => r.city.style).join() === 'careful,short,follow', `${e.id} starts: three rivals, ${cr.checks.length} lights, ${cr.lap}`);
    ok(N.streets.open && !N.streets.open.has('hibiya:-1') && !N.streets.open.has('yasukuni:3') && N.streets.open.has('chuo:-1'), `${e.id} only the tunnels out are closed`);
    ok(cr.lights.list.filter(m => m.visible).length === cr.checks.length, `${e.id} a light on every junction of it`);
    let m = C.mapState();
    ok(m.rivals.length === 3 + cr.checks.length && m.course?.open && m.course.ahead.length > 0 && m.course.name === N.JUNCTIONS[cr.checks[0].n].name, `${e.id} maps: rivals, lights, the way to ${m.course?.name}`);
    const t0 = C.time,
      u0 = C.rivals[0].city.u;
    for (let i = 0; i < 120; i++) C.update(0);
    ok(C.time === t0 && C.rivals[0].city.u === u0, `${e.id} paused: nothing moves`);
    run(420);
    const hit = C.rivals.find(r => C.takedown.counts(r));
    hit.push = 1;
    C.takedown.down(hit);
    const d0 = hit.down,
      at = hit.city.u;
    run(480);
    ok(d0 > 0 && hit.down <= 0 && hit.v > 5 && hit.city.u > at + 40, `${e.id} ${hit.r.name} taken down, and on his way again: ${(hit.city.u - at).toFixed(0)} m on, ${(hit.v * 3.6).toFixed(0)} km/h`);
    jump(cr.checks[1].n);
    ok(cr.got === 0, `${e.id} the second light before the first counts for nothing`);
    for (let i = 0; i < first; i++) jump(cr.checks[i].n);
    ok(cr.n === first && cr.got === (1 << first) - 1, `${e.id} the first ${first} in order`);
    if (free.length) {
      jump(cr.checks[last].n);
      ok(cr.n === first, `${e.id} the finish waits for the others`);
      for (const i of [...free].reverse()) jump(cr.checks[i].n);
      ok(cr.n === last, `${e.id} the free ones in the other order: all taken`);
    }
    // the button that puts you back
    for (const [road, s, psi] of [['chuo', 300, 1.6], ['harumi', 250, -1.6], ['hibiya', 700, 3.1]]) {
      C.put(3, s, 3, 0, road);
      C.body.place(s, 3, 0, psi);
      C.sync(0);
      C.recover();
      const q = C.body;
      ok(C.road === road && Math.abs(Math.abs(q.lat) - 2.1) < 0.1 && Math.abs(Math.sin(q.psi)) < 0.01 && !!cr.guide, `${e.id} recover on ${road}: in a lane, along the street, ${C.mapState().course?.name}`);
    }
    res = null;
    jump(cr.checks[last].n);
    run(150);
    ok(res?.place === 1 && res.won && C.mode !== 'run', `${e.id} the finish: place ${res?.place}, ${res?.time?.toFixed(1)} s`);
    start(e.id);
    ok(C.cr.got === 0 && C.cr !== cr && C.rivals.every(r => r.city.got === 0 && r.done === 0), `${e.id} again: all dark, all anew`);
    C.roam();
    ok(!C.cr && !N.streets.open && C.openLights.list.every(l => !l.visible), `${e.id} left: no race, streets open, no light standing`);
    ok(!C.shadow.watching, `${e.id} not counted by the rival who learns you`);
  }
  ok(EVENTS.slice(-list.length).every(e => e.open && e.late && e.beside), 'at the end of the list, needed for nothing');
  for (const car of Object.values(CAR)) ok(!onlyCarFor(C.career, car)?.open, `${car}: never held back from a pink slip for one of these`);
  out.push(bad ? bad + ' FAILED' : 'all right');
}

// PART=shots: a light ahead from the car in the clear, rain and fog; the race; the maps. NEAR: metres short of the light
async function shots() {
  C.E.pop = () => {};
  const e = list[0];
  C.roam();
  C.career.state.current = CAR[e.chapter];
  C.start(e.id);
  for (let i = 0; i < 200 && C.mode !== 'run'; i++) step(1 / 60);
  step(3, {});
  D.menu().hud(C.hud());
  D.frame(0.016, true);
  await photo('start');
  const { onRoad } = await import('./js/goldghost.js'),
    pilot = await openpilot(C, { profile, k: PACE, skill: SKILL, turn: TURN }),
    hud = () => D.menu().hud(C.hud()),
    J = () => N.JUNCTIONS[C.cr.checks[C.cr.n].n],
    look = async (name, back) => {
      const u = pilot.T.line.findIndex((p, i) => i > 60 && Math.hypot(p.x - J().x, p.z - J().z) < back),
        p = pilot.T.line[u],
        q = onRoad(p.road, p.x, p.z, p.h);
      C.put(3, q.s, q.lat, 0, p.road);
      C.body.place(q.s, q.lat, 0, q.psi);
      C.sync(0);
      step(1.5, {});
      D.frame(0.016, true);
      hud();
      await photo(name);
    };
  await look('far', 300);
  await look('near', 70);
  S.wantRain = true;
  S.rain = 1;
  step(1, {});
  await look('rain-far', 220);
  await look('rain-near', 60);
  S.wantRain = false;
  S.rain = 0;
  C.nights.force('fog');
  step(4, {});
  await look('fog-far', 220);
  await look('fog-near', 60);
  C.nights.force(null);
  D.menu().open('map');
  step(0.5, {});
  await photo('map');
}

// PART=flicker: pixels that go there and back over 30 frames, car standing, the clock running, with the lights and without
// (and in rain); and what the lights cost to draw
async function flicker() {
  C.E.pop = () => {};
  const e = list[0],
    r = D.pipe.r,
    view = document.getElementById('view'),
    cv = document.createElement('canvas'),
    g = cv.getContext('2d', { willReadFrequently: true });
  C.roam();
  C.career.state.current = CAR[e.chapter];
  C.ev = null;
  C.start(e.id);
  for (let i = 0; i < 200 && C.mode !== 'run'; i++) step(1 / 60);
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0 });
  const J = N.JUNCTIONS[C.cr.checks[0].n],
    { onRoad } = await import('./js/goldghost.js'),
    pilot = await openpilot(C, { profile, k: PACE, skill: SKILL, turn: TURN });
  for (const r of C.rivals) ((r.o.group.visible = false), (r.gone = 0));
  r.info.autoReset = false;
  for (const [name, back, rain] of [['far', 250, 0], ['near', 60, 0], ['rain', 60, 1]]) {
    const u = pilot.T.line.findIndex((p, i) => i > 60 && Math.hypot(p.x - J.x, p.z - J.z) < back),
      p = pilot.T.line[u],
      q = onRoad(p.road, p.x, p.z, p.h);
    C.put(3, q.s, q.lat, 0, p.road);
    C.body.place(q.s, q.lat, 0, q.psi);
    C.sync(0);
    S.wantRain = !!rain;
    S.rain = rain;
    step(3);
    const found = [];
    for (const lit of [true, false]) {
      C.openLights.list.forEach((m, i) => (m.material.visible = lit));
      let prev, dir, flash, w, h, calls;
      for (let f = 0; f < 30; f++) {
        S.t += 0.1;
        r.info.reset();
        D.frame(1 / 60, false);
        calls = `${r.info.render.calls} calls ${(r.info.render.triangles / 1e3).toFixed(0)}k`;
        w = cv.width = view.width;
        h = cv.height = view.height;
        g.drawImage(view, 0, 0);
        const d = g.getImageData(0, 0, w, h).data,
          lum = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
        if (prev)
          for (let i = 0; i < w * h; i++) {
            const x = lum[i] - prev[i];
            if (Math.abs(x) <= 40) continue;
            const way = x > 0 ? 1 : -1;
            if (dir[i] && dir[i] !== way) flash[i] = 1;
            dir[i] = way;
          }
        else ((dir = new Int8Array(w * h)), (flash = new Uint8Array(w * h)));
        prev = lum;
      }
      found.push(`${lit ? 'lit' : 'unlit'}: ${flash.reduce((a, v) => a + v, 0)} flashing pixels of ${w * h}, ${calls}`);
    }
    out.push(`${name}: ${found.join(' | ')}`);
  }
}

// PART=menu: the event's card, and the road with the HUD, at W H (TOUCH=1 for a phone)
async function menus() {
  C.E.pop = () => {};
  const e = list[0],
    { onRoad } = await import('./js/goldghost.js');
  C.roam();
  C.career.state.current = CAR[e.chapter];
  D.menu().event(e.id);
  await new Promise(r => setTimeout(r, 1200));
  await photo('card');
  D.menu().close();
  C.start(e.id);
  for (let i = 0; i < 200 && C.mode !== 'run'; i++) step(1 / 60);
  const J = N.JUNCTIONS[C.cr.checks[0].n],
    pilot = await openpilot(C, { profile, k: PACE, skill: SKILL, turn: TURN }),
    u = pilot.T.line.findIndex((p, i) => i > 60 && Math.hypot(p.x - J.x, p.z - J.z) < 150),
    p = pilot.T.line[u],
    q = onRoad(p.road, p.x, p.z, p.h);
  C.put(3, q.s, q.lat, 0, p.road);
  C.body.place(q.s, q.lat, 0, q.psi);
  C.sync(0);
  step(2);
  D.menu().hud(C.hud());
  D.frame(0.016, true);
  await new Promise(r => setTimeout(r, 600));
  await photo('road');
}

// PART=ways: alone on the road, the same driver takes the fewest corners, the shortest way and the best of both
async function ways() {
  C.E.pop = () => {};
  for (const e of list) {
    const row = [];
    for (const [name, turn] of Object.entries(O['TU' + 'RN'])) {
      C.roam();
      C.career.state.current = CAR[e.chapter];
      C.ev = null;
      res = null;
      C.start(e.id);
      C.ev = { ...C.ev, traffic: 0 };
      C.clearTraffic();
      C.rivals.length = 0;
      for (let i = 0; i < 300 && C.mode !== 'run'; i++) step(1 / 60);
      const pilot = await openpilot(C, { profile, k: PACE, skill: SKILL, turn }),
        corners = pilot.T.line.reduce((a, p, i, l) => a + (p.arc && !l[i - 1]?.arc ? 1 : 0), 0);
      for (let i = 0; i < 36000 && !res; i++) step(1 / 60, {}, () => pilot.step());
      row.push(`${name} ${pilot.T.line.length} m ${corners} corners ${res ? C.time.toFixed(1) : '-'} s (recovered ${pilot.recovered})`);
    }
    out.push(`${e.id} ${CAR[e.chapter]}: ${row.join(' | ')}`);
  }
}
