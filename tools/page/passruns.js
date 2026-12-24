// PORT=8123 node tools/page.mjs OUT page/passruns.js IDS=all SKILL=0.75 DRAINS=0 KEYS=1 SLIDE=0 CARS=chapter TRAFFIC=-1 NOS=0
// The events of the mountain pass, driven by the automatic driver. Prints time or points against the medals, contacts, and for the duel how it went.
// DRAINS=1: it takes the hairpins on their drains (js/gutter.js).
// SKILL: share of the tyres it dares to use (0.7 careful, 0.95 very good). SLIDE: handbrake in the hairpins up to this angle. CARS: chapter, or a car's id.
const P = await import('/js/passroad.js'),
  { EVENTS } = await import('/js/career.js'),
  { passDriver } = await import('/tools/passdriver.js'),
  G = await import('/js/gutter.js');
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3);
C.career.state.cash = 1e9;
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const feat = C.feat.bind(C);
let clean = 0;
C.feat = (n, ...a) => (n === 'Clean hook' && clean++, feat(n, ...a));
const out = [],
  b = C.body,
  CAR = { 1: 'tsubame', 2: 'kagero', 3: 'suisei', 4: 'raiden' };
let hits = 0,
  touch = 0;
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) w === 'wall' ? hits++ : touch++;
  crash(v, s, w, z);
};
for (const e of EVENTS.filter(e => e.road === 'pass' && ('IDS' === 'all' || 'IDS' === e.id))) {
  const car = 'CARS' === 'chapter' ? CAR[e.chapter] : 'CARS';
  C.career.owns(car) || C.career.addCar(car);
  C.career.state.current = car;
  C.roam();
  C.start(e.id);
  if (TRAFFIC >= 0) C.ev = { ...C.ev, traffic: TRAFFIC };
  const auto = passDriver(D, C, S, P, { nitro: !!NOS, keys: !!KEYS, skill: e.type === 'tofu' ? SKILL * 0.82 : SKILL, slide: e.type === 'drift' ? SLIDE : 0, gutter: DRAINS ? G : null });
  auto.go(e.dir || 1);
  res = null;
  hits = touch = clean = 0;
  let bad = 0,
    outside = 0,
    t = 0,
    swaps = 0,
    was = 0,
    most = 0,
    slow = 99,
    jolts = 0;
  const gaps = [];
  while (!res && t < 420) {
    step(0.25, {}, () => {
      if (![b.s, b.lat, b.u, C.gone, C.time].every(Number.isFinite)) bad++;
      for (const side of [-1, 1]) if (side * b.lat + b.reach(0, side) > P.half(b.s, side) + 0.12) outside++;
      for (const r of C.rivals) {
        if (![r.s, r.lat, r.v, r.psi, r.gone].every(Number.isFinite)) bad++;
        for (const side of [-1, 1]) if (side * r.lat + r.wid / 2 > P.half(r.s, side) + 0.05) outside++;
        if (C.mode === 'run') {
          if (was && C.place !== was) swaps++;
          was = C.place;
          most = Math.max(most, r.v);
          if (C.time > 6) slow = Math.min(slow, r.v);
        }
      }
    });
    t += 0.25;
    if (C.rivals[0] && Math.abs((t % 15) - 0.25) < 0.1) gaps.push(Math.round(C.rivals[0].gone - C.gone));
  }
  const p = C.par || [];
  out.push(
    `${e.id} ${car.padEnd(8)} time ${C.time.toFixed(1)} medals ${p.map(x => x.toFixed(0)).join(' ')} score ${Math.round(C.score)} spill ${C.spill.toFixed(2)} ${res ? res.medal || 'no medal' : 'NOT FINISHED'} walls ${hits} cars ${touch} hooks ${clean} bad ${bad} outside ${outside} ends ${C.road} ${b.s.toFixed(0)}` +
      (gaps.length ? `\n   rival ${(slow * 3.6).toFixed(0)}-${(most * 3.6).toFixed(0)} km/h, lead changes ${swaps}, its lead every 15 s: ${gaps.join(' ')}` : ''),
  );
}
return out.join('\n');
