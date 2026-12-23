// PORT=8123 node tools/page.mjs OUT page/cityrace.js IDS=street1 SEEDS=3 PACE=0.95 TRAFFIC=0 CAR=x :
// the street races, the player driven by tools/citypilot.js with fixed random numbers. Every step, for every rival: all four
// corners in an open street (never through a building or a fence), no car inside another, never stuck, never faster or
// quicker off the mark than its car can be, speed through the corners; at the end the order, the result and the map marks.
const N = await import('./js/net.js'),
  { EVENTS } = await import('./js/career.js'),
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
const CAR = { 2: 'kagero', 3: 'suisei', 4: 'raiden' }, out = [], b = C.body;
for (const id of Object.values(CAR)) C.career.owns(id) || C.career.addCar(id);
/** how deep two cars are in each other, metres */
const depth = (a, q) => {
  const ax = [[Math.sin(a.h), -Math.cos(a.h)], [Math.cos(a.h), Math.sin(a.h)], [Math.sin(q.h), -Math.cos(q.h)], [Math.cos(q.h), Math.sin(q.h)]],
    half = (o, n) => (Math.abs(n[0] * Math.sin(o.h) - n[1] * Math.cos(o.h)) * o.len + Math.abs(n[0] * Math.cos(o.h) + n[1] * Math.sin(o.h)) * o.wid) / 2;
  return Math.min(...ax.map(n => half(a, n) + half(q, n) - Math.abs((q.x - a.x) * n[0] + (q.z - a.z) * n[1])));
};
for (const e of EVENTS.filter(e => e.city && ('IDS' === 'all' || 'IDS'.split(',').includes(e.id)))) {
  for (let n = 0; n < SEEDS; n++) {
    seed = 11 + n * 97 + e.s;
    C.career.state.current = 'CAR' === 'x' ? CAR[e.chapter] : 'CAR';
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
