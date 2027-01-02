// PORT=8123 node tools/page.mjs OUT page/cityrace.js IDS=street1 SEEDS=3 PACE=0.95 TRAFFIC=0 CAR=x :
// the street races, the player driven by tools/citypilot.js with fixed random numbers. Every step, for every rival: all four
// corners in an open street (never through a building or a fence), no car inside another, never stuck, never faster or
// quicker off the mark than its car can be, speed through the corners; at the end the order, the result and the map marks.
const N = await import('./js/net.js'),
  { EVENTS, ALL3 } = await import('./js/career.js'),
  { profile, accel } = await import('./js/drive.js'),
  { openRects, inRects } = await import('./js/cityrace.js');
if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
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
const CAR = { 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'raiden' }, out = [], b = C.body;
for (const id of [...Object.values(CAR), 'hakobi']) C.career.owns(id) || C.career.addCar(id);
if ('PART' === 'rules') return await rules();
/** how deep two cars are in each other, metres */
const depth = (a, q) => {
  const ax = [[Math.sin(a.h), -Math.cos(a.h)], [Math.cos(a.h), Math.sin(a.h)], [Math.sin(q.h), -Math.cos(q.h)], [Math.cos(q.h), Math.sin(q.h)]],
    half = (o, n) => (Math.abs(n[0] * Math.sin(o.h) - n[1] * Math.cos(o.h)) * o.len + Math.abs(n[0] * Math.cos(o.h) + n[1] * Math.sin(o.h)) * o.wid) / 2;
  return Math.min(...ax.map(n => half(a, n) + half(q, n) - Math.abs((q.x - a.x) * n[0] + (q.z - a.z) * n[1])));
};
for (const e of EVENTS.filter(e => e.city && ('IDS' === 'all' || 'IDS'.split(',').includes(e.id)))) {
  for (let n = 0; n < SEEDS; n++) {
    seed = 11 + n * 97 + e.s;
    C.career.state.current = 'CAR' === 'x' ? e.only || CAR[e.chapter] : 'CAR';
    C.career.owns(C.career.state.current) || C.career.addCar(C.career.state.current);
    if (e.least) for (const p of Object.keys(ALL3)) C.career.state.cars[C.career.state.current].parts[p] = 4; // class X
    C.roam();
    delete C.read;
    res = null;
    C.start(e.id);
    if (TRAFFIC) C.ev = { ...C.ev, traffic: TRAFFIC };
    const rects = openRects(N.courseOpen(e), -0.15), cr = C.cr, state = C.rivals.map(() => ({ v: 0, still: 0, still_: 0, hit: 9, corner: [], over: 0, pull: 0 }));
    let t = 0, off = 0, deep = 0, deepR = 0, stuck = 0, overs = 0, fast = 0, lead = 0, was = 0, worst = 0, best = 0, nan = 0, mark = 0;
    while (!res && t < 400) {
      step(1 / 60, {}, () => {
        t += 1 / 60;
        window.citypilot(C, { profile, k: PACE });
        if (C.mode !== 'run') return;
        const me = cr.me(), P = { x: me.x, z: me.z, h: me.h, len: b.length, wid: b.width };
        const cars = C.rivals.map(r => ({ x: r.city.x, z: r.city.z, h: r.psi, len: r.len, wid: r.wid }));
        C.rivals.forEach((r, i) => {
          const q = state[i], a = cars[i];
          if (![r.v, r.city.u, r.city.e, r.gone].every(Number.isFinite)) nan++;
          for (const [f, s] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
            if (!inRects(rects, a.x + (Math.sin(a.h) * f * a.len) / 2 + (Math.cos(a.h) * s * a.wid) / 2, a.z - (Math.cos(a.h) * f * a.len) / 2 + (Math.sin(a.h) * s * a.wid) / 2)) off++;
          const d = depth(a, P);
          deep = Math.max(deep, d);
          for (let j = i + 1; j < cars.length; j++) deepR = Math.max(deepR, depth(a, cars[j]));
          if (d > -0.5 || cars.some((o, j) => j !== i && depth(a, o) > -0.5)) q.hit = 0; else q.hit += 1 / 60;
          q.still = r.v < 1 && !r.done && C.time > 3 ? q.still + 1 / 60 : 0;
          stuck = Math.max(stuck, q.still);
          const most = cr.speedAt(r.city.most, r.city.u);
          if (q.hit > 1.5) {
            // braking into a corner lags the profile by a step or two
            if (r.v > most + 1.5) fast++;
            if ((r.v - q.v) * 60 > accel(r.spec, Math.max(0, q.v)) + 0.5 && r.v > 2) overs++;
          }
          q.v = r.v;
          if (cr.T.line[Math.floor(r.city.u)].arc) q.corner.push(r.v);
          const g = C.gone - r.gone;
          if (i === 0) {
            if (g * was < 0) lead++;
            was = g;
          }
          worst = Math.min(worst, g);
        });
        const lead_ = Math.min(...C.rivals.map(r => C.gone - r.gone));
        best = Math.max(best, lead_);
        if (Math.abs(t % 5 - 2) < 0.009) {
          const m = C.mapState().rivals;
          m.forEach((q, i) => {
            const p = N.ROAD[q.road].path.pos(q.s, q.lat);
            mark = Math.max(mark, Math.hypot(p.x - C.rivals[i].city.x, p.z - C.rivals[i].city.z));
          });
        }
      });
    }
    const corner = state.flatMap(q => q.corner), avg = corner.reduce((a, c) => a + c, 0) / (corner.length || 1);
    const order = [...C.rivals.map(r => [r.r.id, r.done || 999 - r.gone / 1e5]), ['you', C.gone >= C.dist ? C.time : 999.5]].sort((a, c) => a[1] - c[1]).map(x => x[0]);
    out.push(
      `${e.id} #${n} ${C.career.state.current}: ${res ? (e.type === 'duel' ? (res.won ? 'won' : 'lost') : 'place ' + res.place + ' of ' + (C.rivals.length + 1)) : 'NOT FINISHED'} in ${C.time.toFixed(0)} s, gap ${was | 0} m, furthest behind ${worst | 0} m, ahead of all by ${best | 0} m, leads ${lead}; ` +
        `rivals off road ${off}, overlap ${deep.toFixed(2)}/${deepR.toFixed(2)} m, longest stop ${stuck.toFixed(1)} s, over limit ${fast}+${overs}, corner ${(avg * 3.6) | 0} km/h (${(Math.min(...corner) * 3.6) | 0}), mark ${mark.toFixed(1)} m, nan ${nan}, order ${order.join(' ')}`,
    );
  }
}
return out.join('\n');

// PART=rules: how every street event ends, retry, quit, pause, recover, turning round, leaving the course, a car parked across
// the road, ramming, rewards through the real book keeping
async function rules() {
  let bad = 0;
  const ok = (c, m) => (out.push((c ? 'ok   ' : 'FAIL ') + m), c || bad++),
    { router } = await import('./tools/router.js'),
    finish = Object.getPrototypeOf(C.career).finish,
    menu = D.menu(),
    go = (id, run = true) => {
      C.roam();
      delete C.read;
      const e = EVENTS.find(e => e.id === id);
      if (e.only) C.career.owns(e.only) || C.career.addCar(e.only);
      C.career.state.current = e.only || CAR[e.chapter] || 'tsubame';
      C.start(id);
      if (run) for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
    },
    rects = () => openRects(N.streets.open, -0.15),
    inside = () =>
      C.rivals.every(r => inRects(rects(), r.city.x, r.city.z)),
    finishRun = () => {
      for (let i = 0; i < 300 && C.mode !== 'roam' && (C.mode === 'run' || C.result); i++) C.update(1 / 60);
    },
    drive = (sec, input, f) => {
      C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 }, input());
      step(sec, {}, f);
      delete C.read;
    },
    hud = () => {
      document.body.classList.add('driving', 'camp');
      menu.hud(C.hud());
      return C.hud();
    };
  delete C.career.finish;
  for (const e of EVENTS.filter(e => e.city)) {
    res = null;
    go(e.id, false);
    const p = C.path.pos(b.s, b.lat),
      gaps = C.rivals.map(r => Math.hypot(r.city.x - p.x, r.city.z - p.z));
    ok(C.road === e.road && Math.abs(b.s - e.s) < 25 && Math.min(...gaps) > 3, `${e.id} grid on ${C.road} at ${b.s | 0}, rivals ${gaps.map(x => x | 0)} m away`);
    ok(N.streets.open && C.cr.dist === C.dist && Math.abs(C.dist - e.dist) < 3 && C.par === null && C.traffic && D.traffic().every(t => !t.on), `${e.id} streets closed, ${C.dist} m (card ${e.dist}), no traffic`);
    // pause: no time passes
    go(e.id);
    const t0 = C.time,
      u0 = C.rivals[0].city.u;
    C.update(0);
    ok(C.time === t0 && C.rivals[0].city.u === u0, `${e.id} paused: nothing moves`);
    // far behind and battered: still on
    drive(8, () => ({ gas: 0 }));
    for (let i = 0; i < 20; i++) C.crash(20, 1, 'wall', 0);
    ok(C.mode === 'run' && C.place === C.rivals.length + 1, `${e.id} left behind and crashed: still running, place ${C.place}`);
    // a rival first
    C.rivals.forEach(r => (r.city.u = C.cr.T.finish - 2));
    drive(3, () => ({}));
    if (e.type === 'duel') {
      finishRun();
      ok(res && res.won === false && res.medal === null, `${e.id} rival first: lost`);
    } else ok(C.mode === 'run' && C.rivals.every(r => r.done), `${e.id} all rivals home, race goes on for you`);
    // you first, the lot, with the real money and medals
    res = null;
    go(e.id);
    const cash = C.career.state.cash,
      was = C.career.state.done[e.id];
    delete C.career.state.done[e.id];
    drive(1, () => ({ gas: 1 }));
    C.cr.u = C.cr.T.finish + 1;
    const q = C.cr.T.line[C.cr.T.finish + 1],
      at = (await import('./js/goldghost.js')).onRoad(q.road, q.x, q.z, q.h);
    C.put(3, at.s, at.lat, 0, q.road);
    b.place(at.s, at.lat, 10, at.psi);
    C.update(1 / 60);
    finishRun();
    ok(res && res.medal === 'gold' && res.cash === e.reward.cash && C.career.state.cash === cash + e.reward.cash && (e.type === 'duel' ? res.won : res.place === 1), `${e.id} you first: ${res?.medal} ¥${res?.cash} ${res?.place || ''}`);
    ok(C.ret?.road === e.road && N.streets.open !== undefined, `${e.id} back to the start street afterwards`);
    // retry and quit
    go(e.id, false);
    ok(C.time === 0 && C.gone < 5 && C.rivals.every(r => !r.done && r.gone < 30) && C.cr.back === null, `${e.id} retry starts clean`);
    C.roam();
    step(0.5);
    ok(!C.cr && N.streets.open === null && !C.rivals.length, `${e.id} quit: streets open, rivals gone`);
    // the wrong way, then recover
    go(e.id);
    drive(6, () => ({ gas: 0.7 }));
    const gone = C.gone;
    b.place(b.s, b.lat, 0, b.psi + Math.PI);
    drive(4.5, () => ({ gas: 0.6 }));
    const h = hud();
    ok(h.wrongWay && C.gone < gone, `${e.id} turned round: wrong way shown, progress back ${gone | 0} to ${C.gone | 0} m`);
    drive(8, () => ({ gas: 0.6 }));
    hud();
    ok(C.cr.off > 0 && C.cr.back?.turns && !document.querySelector('.gps-next')?.hidden, `${e.id} far back past the start: off the course, way back ${C.cr.back?.len | 0} m, card "${document.querySelector('.gps-next')?.textContent}"`);
    C.recover();
    const me = C.cr.me(),
      l = C.cr.T.line[C.cr.u | 0];
    ok(C.cr.off === 0 && b.speed === 0 && Math.cos(me.h - l.h) > 0.95 && Math.hypot(me.x - l.x, me.z - l.z) < 6, `${e.id} recover: on the course at ${C.gone | 0} m facing on`);
    // off on another street altogether (streets opened for this one test), and led back by the guidance
    const shut = N.streets.open,
      side = N.ROAD[e.road].cross.find(c => c.s > e.s);
    N.streets.open = null;
    const other = N.ROAD[side.road];
    C.put(3, side.cs + (side.cs + 160 < other.len ? 130 : -130), -2.1, 0, side.road);
    const before = C.gone;
    drive(2, () => ({}));
    ok(C.cr.off > 0.6 && C.cr.back && C.gone === before, `${e.id} on ${side.road}: off, progress held, way back ${C.cr.back?.len | 0} m`);
    const auto = router(D, C, S, N, 24, true),
      back = C.cr.back.legs.at(-1);
    auto.trip({ road: back.road, s: back.b });
    for (let i = 0; i < 90 * 60 && C.cr.off > 0; i++) step(1 / 60, {}, () => auto.tick());
    delete C.read;
    ok(C.cr.off === 0, `${e.id} drove back: on the course again at ${C.gone | 0} m`);
    N.streets.open = shut;
    // parked across the road in front of them: they go round
    go(e.id);
    drive(4, () => ({ gas: 0.8 }));
    b.place(b.s, 0, 0, Math.PI / 2);
    const u = C.cr.u;
    C.rivals.forEach(r => (r.city.u = Math.max(0, Math.min(r.city.u, u - 25 - 8 * C.rivals.indexOf(r)))));
    let still = 0,
      out_ = 0;
    drive(30, () => ({ brake: 0, gas: 0 }), () => {
      if (C.rivals.some(r => r.v < 0.5)) still += 1 / 60;
      if (!inside()) out_++;
    });
    ok(C.rivals.every(r => r.city.u > u + 30) && !out_, `${e.id} parked across the road: every rival got by (stopped ${still.toFixed(1)} s, off the street ${out_})`);
    // ramming them
    go(e.id);
    drive(5, () => ({ gas: 0.8 }));
    let worst = 0,
      nan = 0;
    for (let n = 0; n < 24; n++) {
      const r = C.rivals[n % C.rivals.length],
        { onRoad } = await import('./js/goldghost.js'),
        a = [0, Math.PI, Math.PI / 2, -Math.PI / 2, 0.5, -0.5][n % 6],
        h = r.city.h + a,
        x = r.city.x - Math.sin(h) * 7,
        z = r.city.z + Math.cos(h) * 7;
      if (!inRects(rects(), x, z)) continue;
      const p = onRoad(r.road, x, z, h);
      C.put(3, p.s, p.lat, 0, r.road);
      b.place(p.s, p.lat, 35, p.psi);
      C.cr.u = r.city.u - 5;
      drive(1.2, () => ({ gas: 1 }), () => {
        if (!inside()) worst++;
        if (C.rivals.some(r => ![r.v, r.city.u, r.city.e].every(Number.isFinite)) || !Number.isFinite(b.s + b.lat)) nan++;
      });
    }
    C.put(3, e.s, -2.1, 0, e.road);
    C.cr.u = 0;
    const u1 = C.rivals.map(r => r.city.u);
    drive(12, () => ({}));
    ok(!worst && !nan && C.mode === 'run' && C.rivals.every((r, i) => r.done || (r.nicked && r.v < 1) || r.city.u > u1[i] + 60), `${e.id} rammed 24 times: rivals in the street ${!worst}, all still racing or wrecked at the kerb (${C.rivals.filter(r => r.nicked).length} wrecked; ${C.rivals.map((r, i) => (r.city.u - u1[i]) | 0)} m in 12 s)`);
    // the maps
    const m = C.mapState();
    ok(m.course.city && m.course.turns.length && m.course.ahead.length && m.rivals.every((q, i) => { const p = N.ROAD[q.road].path.pos(q.s, q.lat); return Math.hypot(p.x - C.rivals[i].city.x, p.z - C.rivals[i].city.z) < 1; }), `${e.id} maps: ${m.course.turns.length} turns, ${m.course.ahead.length} streets ahead, marks in place`);
    hud();
    ok(document.querySelector('.hud-race')?.textContent.includes('Lap ') , `${e.id} HUD "${document.querySelector('.hud-race')?.textContent}"`);
    C.career.state.done[e.id] = was;
    delete C.career.state.done[e.id];
    C.roam();
  }
  out.push(bad ? 'FAILED ' + bad : 'all right');
  return out.join('\n');
}
