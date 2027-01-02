// PORT=8123 W=320 H=180 node tools/page.mjs OUT page/gig.js WHERE=ring+bay+chuo+wangan+city+pass NIGHTSX=alley2 SEED=1 LOG=0 : house nights with a simple driver
// who is moved across the road rather than steered: how many cars are on the road, patterns met, moves, people and stars, cars in one another, knocks. NIGHTSX: ids of js/clubnights.js with a
// plus between them, or all. LOG=1: where each knock happened. Runs on an older build too, to compare. WHERE=shot: stills of the patterns on the ring. Give all arguments.
const places = {
    ring: [0, 'roppongi', 300],
    shinjuku: [1, 'shinjuku', 300],
    bay: [2, 'bay', 300],
    city: [3, 'showa', 300],
    chuo: ['chuodo', 'chuodo', 600],
    wangan: ['wangan', 'wangan', 900],
    shonan: ['shonan', 'shonan', 700],
    shibuya: ['shibuya', 'shibuya', 900],
    pass: [4, 'pass', 500],
  },
  { PLACES } = await import('./js/places.js'),
  { NIGHTS, floorOf } = await import('./js/clubnights.js'),
  { abs, min, max, cos } = Math,
  clamp = (x, a, b) => min(b, max(a, x)),
  out = [];
let seed = +'SEED' || 1;
Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.addCar('kagero');
Object.assign(C.career.state.cars.kagero.parts, { engine: 2, turbo: 2, tyres: 3, brakes: 2, nitro: 2 });
C.career.state.current = 'kagero';
for (let i = 0; i < 12; i++) C.career.state.done['x' + i] = { medal: 'gold', best: 1 };
C.career.state.club = { on: 1, nights: Object.fromEntries(NIGHTS.map(n => [n.id, 1])) };
Object.assign(C.E, { gigTune() {}, gigDone() {}, lesson: () => false, pop() {}, towed: () => ((C.towing = false), C.mend()) });
C.E.shop?.(() => {});
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.police.step = C.legend.step = () => {};
C.save = () => {};
const b = C.body,
  ids = 'NIGHTSX' === 'all' ? NIGHTS.map(n => n.id) : 'NIGHTSX'.split('+');
let aim = -2.1,
  sat = 0,
  road0 = '';
/** Goes past whoever is next as close as is safe, between two if there are two, and sits behind a quick one for a while */
C.read = () => {
  const way = cos(b.psi) < 0 ? -1 : 1,
    y = b.lat * way,
    near = D.traffic()
      .filter(t => t.on && t.dir === way && (S.di < 3 || !t.road || t.road === C.road))
      .map(t => ({ u: (t.s - b.s) * way, y: t.lat * way, w: t.wid || 1.75, v: abs(t.v), l: t.len }))
      .filter(t => t.u > -3 && t.u < 120)
      .sort((p, q) => p.u - q.u);
  let gas = b.speed < 46 ? 1 : 0,
    brake = 0;
  if (near.length) {
    const a = near[0],
      two = near.find(t => t !== a && t.u - a.u < 7 && abs(t.y - a.y) > 2),
      off = (a.w + b.width) / 2 + 0.75;
    if (two) {
      aim = (a.y + two.y) / 2;
      if (abs(a.y - two.y) < (a.w + two.w) / 2 + b.width + 0.5) ((aim = max(a.y, two.y) + off), 0);
    } else if (a.v > 24 && sat < 1.3) {
      aim = a.y;
      if (a.u < 24) {
        sat += 1 / 60;
        gas = b.speed < a.v + (a.u - 13) * 0.5 ? 1 : 0;
        brake = b.speed > a.v + 4 ? 0.5 : 0;
      }
    } else {
      aim = a.y < -3.4 ? a.y + off : a.y - off; // on the side with more room
    }
  } else if (sat) sat = 0;
  if (S.di === 4) aim = -2;
  // steering is not what is measured here: across the road as a good driver gets, 4 m/s at the most, and straight on
  if (S.di !== 3 || S.road === road0) ((b.psi = way > 0 ? 0 : Math.PI), (b.w = b.r = 0), (b.lat += (clamp((aim - y) * 1.8, -4, 4) * way) / 60));
  if (S.di === 4) ((gas = b.speed < 15 ? 1 : 0), (brake = b.speed > 19 ? 0.6 : 0));
  return Object.assign(C.inp, { steer: 0, gas, brake, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, tool: 0 });
};
const go = (place, id) => {
  const [p, road, s] = places[place],
    di = typeof p === 'number' ? p : PLACES.find(q => q.id === p).di;
  C.gig.leave();
  aim = -2.1;
  C.put(di, s, -2.1, 25, road);
  road0 = S.road;
  C.sync(0);
  for (let i = 0; i < 400; i++) ((b.u = 0), C.traffic(1 / 60)); // free roam's traffic first
  b.u = 25;
  const before = D.traffic().filter(t => t.on).length;
  return [before, C.gig.start(id)];
};
if ('WHERE' === 'shot') {
  for (const [name, id, wave] of [['weave', 'deep1', 0], ['pair', 'deep1', 1], ['tow', 'rave1', 0], ['line', 'trance1', 0], ['slide', 'disco1', 0]]) {
    go('bay', id);
    for (const t of D.traffic()) if (t.on) C.drop(t);
    C.gig.wave = wave;
    for (let i = 0; i < 60 * 30; i++) {
      step(1 / 60, {});
      const near = D.traffic().filter(t => t.on && t.dir > 0 && t.s > b.s);
      if (near.length && min(...near.map(t => t.s - b.s)) < 30) break;
    }
    D.rig.snap = true;
    await snap(name);
  }
  return 'stills';
}
for (const place of 'WHERE'.split('+'))
  for (const id of ids) {
    const [before, on] = go(place, id),
      moves = {},
      feat = C.feat,
      crash = C.crash;
    let cars = 0,
      steps = 0,
      most = 0,
      over = 0,
      knocks = 0,
      wrong = 0,
      dist = 0;
    C.feat = (n, pts, once, ...a) => {
      if (once || n !== 'Drift') moves[n] = (moves[n] || 0) + (once ? 1 : 1 / 60);
      feat.call(C, n, pts, once, ...a);
    };
    C.crash = (v, ...a) => {
      if (v > 2) (knocks++, (by[a[1]] = (by[a[1]] || 0) + 1));
      if (v > 2 && 'LOG' === '1')
        out.push(
          `  ${set.t.toFixed(1)} s ${a[1]} ${v.toFixed(1)}: ${C.road} ${b.s | 0}, lat ${b.lat.toFixed(1)} aim ${aim.toFixed(1)} psi ${b.psi.toFixed(2)} ${(b.speed * 3.6) | 0} km/h; ${D.traffic().filter(t => t.on && abs(t.s - b.s) < 120).map(t => `${t.ty.name} ${(t.s - b.s).toFixed(0)}/${t.lat.toFixed(1)}/${t.v.toFixed(0)}${t.stun > 0 ? ' hit' : ''}`).join(', ')}`,
        );
      crash.call(C, v, ...a);
    };
    const set = C.gig.now,
      by = {};
    for (let i = 0; i < 60 * 140 && C.gig.on; i++) {
      step(1 / 60, {});
      const T = D.traffic().filter(t => t.on);
      steps++;
      dist += b.speed / 60;
      cars += T.length;
      most = max(most, T.length);
      for (const t of T) {
        if (!(abs(t.s) < 1e6) || !(abs(t.lat) < 40)) wrong++;
        if (S.di === 3 || S.di === 4) continue;
        for (const o of T)
          if (o !== t && !(t.stun > 0) && !(o.stun > 0) && abs(o.s - t.s) < (o.body + t.body) / 2 - 0.3 && abs(o.lat - t.lat) < (o.wid + t.wid) / 2 - 0.2) over++;
      }
      if (C.harm.out || b.speed < 1) C.mend();
    }
    C.feat = feat;
    C.crash = crash;
    out.push(
      `${place} ${id} (${floorOf(set?.night.floor)?.like}) started ${on}: cars ${before} before, ${(cars / steps).toFixed(1)} on average, ${most} at most; patterns ${C.gig.wave ?? '-'}; people ${set?.people | 0} of ${set?.night.need}, ${set?.stars} stars; ${(set?.t || 0).toFixed(0)} s, ${((dist / steps) * 216).toFixed(0)} km/h, knocks ${knocks} ${JSON.stringify(by)}, in one another ${over}, bad ${wrong}; ${Object.entries(moves).map(([n, k]) => `${n} ${+k.toFixed(1)}`).join(', ')}`,
    );
  }
return out.join('\n');
