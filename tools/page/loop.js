// PORT=8430 node tools/page.mjs OUT page/loop.js PART=drive CAR=gekko [FROM=0 TO=12] [STILLS=0]
// PORT=8430 node tools/page.mjs OUT page/loop.js PART=edge CAR=gekko
// The grand loop (js/grandloop.js) in the game, by an automatic driver that looks out for nobody (no other cars on the road).
// drive: the event from stretch FROM through stretch TO: stops, breaks in place, wrong turns, the splits and the time.
// edge: a restart, a missed turn, quitting half way, and a finish that pays once.
for (const s of document.querySelectorAll('style')) if (s.textContent.startsWith('#deck,#title')) s.remove();
const N = await import('/js/net.js'),
  K = await import('/js/skyline.js'),
  SH = await import('/js/shonan.js'),
  PL = await import('/js/places.js'),
  G = await import('/js/grandloop.js'),
  RA = await import('/js/ramps.js');
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const out = [],
  E = C.E,
  { abs, sign, min, max, cos, sqrt, hypot, PI } = Math,
  clamp = (x, a, c) => max(a, min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853,
  f1 = x => x.toFixed(1);
D.shot({ d: 1, s: 900 });
D.enter(3);
D.shot({ d: 2, s: 500 });
D.places.prime();
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.chapter = () => 5;
C.career.pickStarter('tsubame');
C.career.owns('CAR') || C.career.addCar('CAR');
C.career.state.current = 'CAR';
C.enterMode();
S.run = true;
C.save = () => {};
C.roam();
const b = C.body,
  inp = C.inp,
  pops = [],
  A = K.SEASIDE,
  B = K.SNOWSIDE,
  LAKE = PL.WAYS.find(w => w.id === 'kurokami-way').road,
  slip = N.RAMPS.find(x => x.far),
  { legs } = G.loop();
const pop = E.pop;
E.pop = (t, k) => (pops.push(t), pop?.(t, k));
E.fade = f => f();
C.traffic = () => SH.road.tick(C, 1 / 60);
C.ramps.traffic = () => {};
const face = () => (cos(b.psi) < 0 ? -1 : 1);
function keep(lat, speed, dir, grip = 7) {
  const f = face(),
    e = wrap(b.psi - (f > 0 ? 0 : PI)),
    c = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  let v = speed;
  for (let d = 0; d < 160; d += 6) {
    const k = abs(C.path.curve(clamp(b.s + dir * d, 1, C.path.len - 1)));
    v = min(v, sqrt(grip / max(k, 1e-4) + 2 * 5 * d));
  }
  Object.assign(inp, {
    steer: clamp((clamp((lat - b.lat) * f * 0.09, -0.13, 0.13) - e) * clamp(60 / max(b.speed, 10), 1.4, 4) + c * f * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < v ? 1 : 0,
    brake: b.speed > v + 1 ? clamp((b.speed - v) / 4, 0.2, 1) : 0,
    hand: 0,
    nos: 0,
  });
  if (f !== dir) inp.steer = 1;
}
function aim(p, v) {
  const m = C.path.pos(b.s, b.lat),
    e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - C.path.at(b.s).a - b.psi);
  Object.assign(inp, { steer: clamp(e * 2.2 - b.r * 0.05, -1, 1), gas: b.speed < v ? 1 : 0, brake: b.speed > v + 1 ? 1 : 0, hand: 0, nos: 0 });
}
const SIDE = { skyline: A, 'shonan-way': B, 'kurokami-way': LAKE },
  PACE = 70;
/** What a driver does who knows the way */
function follow() {
  const run = C.grand,
    L = run.leg,
    next = legs[run.i + 1],
    dir = L.dir,
    R = N.ROAD[C.road];
  if (R.ramp) return keep(0, 26, 1);
  if (C.road === 'bay' && next?.road === 'wangan-out')
    return keep(b.s - slip.z0 > 20 ? -(8.65 + RA.edge(slip, b.s, -99)) / 2 : -5.4, b.s > slip.n - 260 ? 30 : PACE, 1);
  const W = next && SIDE[next.road];
  // into a side road from its main road
  if (W && R.id === W.main) {
    const left = (W.at - b.s) * dir;
    if (left < 160) {
      if (left > 19) return keep(-dir * 2.1, sqrt(80 + 9 * (left - 19)), dir);
      return aim(W.place(left > 9 ? 9 : 24, -2.1), 9);
    }
  }
  // through a gap of the Wangan's toll gate, steadily
  if (C.road === 'wangan' && b.s > 1700 && b.s < 2350) return keep(b.lat < -3.75 ? -5.4 : -2.1, b.s > 2200 ? 25 : 40, dir);
  const V = SIDE[C.road];
  // and out of one on to its main road
  if (V && next?.road === V.main && V.metres(b.s) < 60) {
    const d = V.metres(b.s),
      f = V.flip ? 1 : -1;
    if (d > 22) return keep(f * -2.1, sqrt(64 + 9 * (d - 22)), f);
    return aim(N.ROAD[V.main].path.pos(V.at + next.dir * (d > 11 ? 9 : 20), -next.dir * 2.1), 8.5);
  }
  const from = legs[run.i - 1] && SIDE[legs[run.i - 1].road];
  if (from && from.main === C.road && abs(b.s - from.at) < 60 && abs(wrap(b.psi - (dir > 0 ? 0 : PI))) > 0.35)
    return aim(N.ROAD[C.road].path.pos(b.s + dir * 13, -dir * 2.1), 9);
  // (this driver weaves on the ring's quick bends and would run wide into a slip road there)
  keep(-dir * 2.1, V ? 22 : N.ROAD[C.road].di < 3 ? 32 : PACE, dir);
}
const place = () => {
  const p = C.path.pos(b.s, b.lat);
  return { x: p.x, z: p.z, di: S.di };
};
const st = { steps: 0, jumps: 0, stopped: 0, worst: 0, outside: 0 },
  notes = [],
  note = t => notes.length < 14 && notes.push('  ' + t);
let still = 0;
function tick(dt = 1 / 60) {
  const a = place(),
    v0 = b.speed;
  D.places.tend(dt);
  S.t += dt;
  C.update(dt);
  D.pose(dt);
  const c = place();
  st.steps++;
  if (a.di === c.di && !st.set) {
    const d = hypot(a.x - c.x, a.z - c.z);
    if (d > max(v0, b.speed, 1) * dt * 1.7 + 0.3) (st.jumps++, note(`jump ${d.toFixed(1)} on ${C.road} s ${f1(b.s)}`));
  }
  st.set = 0;
  if (C.mode === 'run') {
    still = b.speed < 2 && C.time > 8 ? still + dt : 0;
    if (still > 3) (st.stopped++, (still = 0), note(`stopped on ${C.road} s ${f1(b.s)} lat ${b.lat.toFixed(1)} psi ${b.psi.toFixed(2)}`));
  }
}
const shot = async name => {
  D.cutTo?.('chase');
  for (let i = 0; i < 3; i++) (C.update(0), D.pose(0.016), D.frame(0.016, true));
  await new Promise(q => setTimeout(q, 300));
  D.menu().hud(C.hud());
  await new Promise(q => setTimeout(q, 300));
  await photo(name);
};
const begin = () => {
  pops.length = 0;
  C.start('loop1');
  st.set = 1;
  C.read = () => inp;
};
/** Put the run at the start of stretch i, as if driven there */
function jumpTo(i) {
  if (!i) return;
  const L = legs[i],
    s = L.a + L.dir * 5;
  C.put(N.ROAD[L.road].di, s, -2.1 * L.dir, 0, L.road);
  b.place(b.s, -2.1 * L.dir, 20, L.dir > 0 ? 0 : PI);
  C.grand.i = i;
  C.grand.best = 0;
  st.set = 1;
  for (let k = 0; k < 30000 && D.places.busy; k++) D.places.tend(1 / 60);
}

if ('PART' === 'drive') {
  const from = +'FROM' || 0,
    to = +'TO' || legs.length - 1;
  begin();
  jumpTo(from);
  let seen = [C.road],
    last = C.grand.i;
  for (let n = 0; n < 60 * 1800 && (C.mode === 'grid' || C.mode === 'run'); n++) {
    if (C.mode === 'run') follow();
    tick();
    if (C.road !== seen.at(-1)) seen.push(C.road);
    if (C.grand.i !== last) {
      last = C.grand.i;
      note(`stretch ${last} ${C.road} at ${f1(C.time)} s, ${(C.gone / 1000).toFixed(2)} km, v ${b.speed.toFixed(0)}`);
    }
    if (C.grand.i > to) break;
    if (C.grand.backs > 2 || C.harm.out || st.stopped) break;
  }
  const backs = C.grand.backs;
  out.push(
    `stretches ${from} to ${to}: ${seen.join(' > ')}`,
    `${C.mode} on ${C.road} s ${f1(b.s)} lat ${f1(b.lat)}, ${(C.gone / 1000).toFixed(2)} km in ${f1(C.time)} s (${(((C.gone - (from ? legs[from].at : 0)) / C.time) * 3.6).toFixed(0)} km/h), wrong turns ${backs}, stops ${st.stopped}, breaks ${st.jumps}, wrecked ${!!C.harm.out}, fuel dry ${!!b.dry}`,
    'splits ' + C.grand.splits.map(p => `${p.name} ${f1(p.t)}`).join(', '),
    ...notes,
  );
  if (C.mode === 'done' || C.mode === 'show') {
    for (let i = 0; i < 400; i++) tick();
    await new Promise(q => setTimeout(q, 2500));
    out.push('result ' + JSON.stringify(C.career.state.done.loop1));
    await photo('results');
  }
}

if ('PART' === 'edge') {
  begin();
  for (let n = 0; n < 60 * 4; n++) tick();
  await shot('start');
  for (let n = 0; n < 60 * 6; n++) (follow(), tick());
  const before = { t: C.time, gone: C.gone };
  begin(); // a restart
  out.push(`restart: time ${f1(before.t)} > ${C.time}, gone ${f1(before.gone)} > ${f1(C.gone)}, splits ${C.grand.splits.length}, stretch ${C.grand.i}, on ${C.road} ${f1(b.s)}, mode ${C.mode}, slips ${N.streets.ramps}`);
  // straight on past the slip road: put back
  for (let n = 0; n < 60 * 60 && !C.grand.backs; n++) (C.mode === 'run' && keep(-2.1, 45, 1), tick());
  st.set = 1;
  out.push(`missed turn: backs ${C.grand.backs}, now on ${C.road} s ${f1(b.s)}, time ${f1(C.time)}, message ${pops.filter(p => /Wrong/.test(p)).length}`);
  for (let n = 0; n < 60 * 60 && C.road === 'bay'; n++) (follow(), tick());
  out.push(`then the right way: ${C.road}`);
  // the first change of place
  for (let n = 0; n < 60 * 60 && !C.grand.splits.length; n++) (follow(), tick());
  for (let n = 0; n < 40; n++) (follow(), tick());
  out.push(`first split: ${pops.filter(p => /total/.test(p))[0]}; HUD "${C.hud().lap}", goal ${C.hud().goal?.name}, ${(C.hud().progress * 100).toFixed(0)} %`);
  await shot('split');
  // quit half way
  const cash = C.career.state.cash;
  C.roam();
  for (let n = 0; n < 60; n++) tick();
  out.push(`quit: mode ${C.mode}, event ${C.ev?.id || 'none'}, run ${C.grand ? 'kept' : 'gone'}, on ${C.road}, paid ${C.career.state.cash - cash}, done ${JSON.stringify(C.career.state.done.loop1) || 'none'}, slips ${N.streets.ramps}`);
  // the last stretch to the line: one result, one payment
  begin();
  for (let n = 0; n < 60 * 5; n++) tick();
  jumpTo(legs.length - 1);
  C.time = 1000;
  let paid = 0,
    shown = 0;
  const res = E.showResults;
  E.showResults = (ev, r) => (shown++, res(ev, r));
  const c0 = C.career.state.cash;
  for (let n = 0; n < 60 * 90 && C.mode === 'run'; n++) (follow(), tick());
  for (let n = 0; n < 60 * 8; n++) tick();
  paid = C.career.state.cash - c0;
  out.push(`finish: ${C.mode}, results shown ${shown}, paid ${paid}, splits ${C.grand?.splits.length}, medal ${JSON.stringify(C.career.state.done.loop1)}, later paid ${C.career.state.cash - c0 - paid}`);
  await new Promise(q => setTimeout(q, 3000));
  await photo('results');
}
return out.join('\n');
