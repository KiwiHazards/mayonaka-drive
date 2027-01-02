// PORT=8123 W=480 H=270 node tools/page.mjs OUT page/flow.js WHERE=ring+city+bay+chuo+wangan+pass FLOWS=10 CARX=kagero SEED=1 HANDS=1 [LOG=1, 3: the three seconds before each knock]
// Flow state (js/flow.js) in traffic: FLOWS of them one after the other at each place, half of them each way: knocks, speed, near misses, how the
// wheel is given back, bad values, what a plan costs. WHERE=shot: stills of the HUD (also TOUCH=1 W=390 H=844).
// WHERE=cups: a full bar fills a cup, three at most, knocks take from the bar only, one is drunk at a time, rewind. Give all arguments.
const places = {
    ring: [0, 'roppongi', 400],
    shinjuku: [1, 'shinjuku', 400],
    bay: [2, 'bay', 400],
    city: [3, 'showa', 300],
    city2: [3, 'yasukuni', 500],
    city3: [3, 'harumi', 200],
    chuo: ['chuodo', 'chuodo', 600],
    wangan: ['wangan', 'wangan', 900],
    shonan: ['shonan', 'shonan', 700],
    tama: ['tama', 'tama', 900],
    shibuya: ['shibuya', 'shibuya', 900],
    pass: [4, 'pass', 700],
  },
  where = 'WHERE',
  out = [],
  { PLACES } = await import('./js/places.js'),
  { ROAD } = await import('./js/net.js');
let seed = SEED;
Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const car = 'CARX'.startsWith('CAR') ? 'kagero' : 'CARX';
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.addCar(car);
if (car === 'kagero') Object.assign(C.career.state.cars.kagero.parts, { engine: 1, turbo: 1, tyres: 2, brakes: 1, nitro: 1 });
C.career.state.current = car;
for (let i = 0; i < 12; i++) C.career.state.done['x' + i] = { medal: 'gold', best: 1 };
C.career.state.club = { on: 1 };
C.E.gigTune = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
C.E.towed = () => ((C.towing = false), C.mend());
C.E.pop = () => {};
C.police.step = () => {};
C.legend.step = () => {};
const b = C.body,
  F = C.flow,
  read0 = C.read.bind(C);
if (where === 'shot') {
  C.put(1, 700, -2.1, 40);
  F.stock = 2;
  F.charge = 0.6;
  step(1, {});
  await D.frame(0.016, true);
  window.keepui = 1;
  document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && (s.textContent = '#deck,#title,#toast{display:none!important}'));
  const show = async (n, t) => {
    for (let i = 0; i < 24; i++) (C.update(1 / 60), D.pose(1 / 60), D.hud?.(1 / 60));
    D.rig.snap = true;
    D.frame(0.016, true);
    await new Promise(r => setTimeout(r, 400));
    await photo(n);
  };
  await show('ready');
  F.press();
  await show('begin');
  step(9.2, {});
  while (F.phase === 'on' && F.left > 2.4) step(1 / 60, {});
  await show('end');
  return 'stills';
}
if (where === 'cups') {
  C.put(1, 700, -2.1, 40);
  step(0.5, {});
  const is = (what, charge, stock) => out.push(`${F.stock === stock && Math.abs(F.charge - charge) < 1e-6 ? 'ok  ' : 'FAIL'} ${what}: bar ${F.charge.toFixed(2)}, cups ${F.stock}`),
    fill = () => {
      const n = F.stock;
      for (let i = 0; i < 99 && F.stock === n; i++) F.feat(200, true);
    };
  F.charge = F.stock = 0;
  F.press();
  out.push(`${F.on ? 'FAIL' : 'ok  '} no cup, no flow`);
  fill();
  is('one full bar', 0, 1);
  F.charge = 0.5;
  F.touch(30);
  is('a hard crash', 0.2, 1);
  F.touch(30);
  F.touch(30);
  is('two more', 0, 1);
  fill();
  fill();
  is('three full bars', 0, 3);
  fill();
  is('a fourth', 0, 3);
  F.press();
  is('one drunk', 0, 2);
  out.push(`${F.phase === 'on' ? 'ok  ' : 'FAIL'} it is on`);
  F.leave();
  F.charge = 0.4;
  F.press();
  is('the next, the bar stays', 0.4, 1);
  F.leave();
  C.put(1, 700, -2.1, 0); // standing: nobody steers, and a wall would take from the bar
  step(3, {});
  fill();
  is('filled again', 0, 2);
  step(0.5, {});
  step(1.2, { rew: true }); // the key held, then let go
  step(1 / 60, {});
  is('gone back to before that', 0.4, 1);
  return out.join('\n');
}
// between two flows somebody holds the wheel, as a player does: in the lane, round the bends
const hold = () => {
  if (HANDS === 0 || F.phase === 'on' || F.phase === 'calm') return 0;
  const way = Math.cos(b.psi) < 0 ? -1 : 1,
    psi = way > 0 ? b.psi : b.psi - Math.PI * Math.sign(b.psi),
    k = C.path.curve(b.s + way * b.speed * 0.25) * way;
  return Math.max(-1, Math.min(1, (-2.1 * way - b.lat) * way * 0.06 - psi * 2.2 + ((k * b.speed ** 2) / 20) * 0.9 + (k * b.speed - b.r) * 1.2));
};
C.read = () => Object.assign(C.inp, { steer: hold(), gas: 0.3, brake: 0, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, tool: 0 });
const line = [],
  tape = [],
  N = 17;
for (const id of where.split('+')) {
  const [p, road, s] = places[id],
    di = typeof p === 'number' ? p : PLACES.find(q => q.id === p).di;
  let knocks = 0,
    soft = 0,
    flows = 0,
    dist = 0,
    time = 0,
    top = 0,
    near = 0,
    bad = 0,
    lost = 0,
    late = 0,
    slow = 0,
    tilt = 0,
    swaps = 0,
    cost = 0,
    plans = 0,
    worst = 0,
    full = 0,
    slid = 0,
    capped = 0,
    miss = 0,
    used = 0;
  const crash = C.crash,
    feat = C.feat;
  C.crash = (v, side, what, z) => {
    if (F.on && v > 3) {
      knocks++;
      if ('LOG' === '3' && tape.length) line.push(`  ${id} ${what} ${v.toFixed(1)}`, ...tape.filter((_, i) => i % 3 === 0), ...tape.splice(0).slice(-1));
      if ('LOG' === '1')
        line.push(
          `  ${id} ${what} ${v.toFixed(1)} at ${C.road} ${b.s | 0} lat ${b.lat.toFixed(1)} v ${(b.speed * 3.6) | 0} phase ${F.phase} pace ${F.driver.pace} psi ${b.psi.toFixed(2)} loose ${b.loose.toFixed(1)} plan ${[...F.driver.plan].slice(0, 6).map(x => x.toFixed(1))} cost ${F.driver.cost?.toFixed(0)} me ${F.driver.me?.y.toFixed(1)} near ${F.driver.cars.slice(0, F.driver.n).filter(o => Math.abs(o.u - F.driver.me.u) < 45).map(o => [o.u - F.driver.me.u, o.y, o.vu, o.vy, o.l, o.w].map(x => x.toFixed(1)).join('/')).join(' ')}`,
        );
    } else if (F.on && v > 0.8) soft++;
    crash.call(C, v, side, what, z);
  };
  C.feat = (n, ...a) => {
    if (F.on && n.startsWith('Near miss')) near++;
    feat.call(C, n, ...a);
  };
  const think = F.driver.think;
  F.driver.think = function (c) {
    const t = performance.now();
    think.call(this, c);
    const q = performance.now() - t;
    cost += q;
    if ('LOG' === '3') {
      const r = this;
      tape.push(
        `    ${C.road} ${b.s | 0} y ${r.me.y.toFixed(1)} vy ${(Math.sin(r.me.c - r.me.a) * b.speed).toFixed(1)} v ${b.speed.toFixed(0)}>${r.vs[N].toFixed(0)} pace ${r.pace} cost ${r.cost.toFixed(0)} room ${r.lo[r.m].toFixed(1)}..${r.hi[r.m].toFixed(1)} bend ${(r.k[r.m] * b.speed ** 2).toFixed(0)} hands ${[r.out.steer, b.steer].map(x => x.toFixed(2)).join('/')} ay ${(b.r * b.u).toFixed(1)} road ${[0, 4, 8].map(q => (r.b[r.m + q] * b.speed ** 2).toFixed(0))} most ${((r.sp.grip * 1.16 * (9.81 + (r.sp.aero * b.speed ** 2) / r.sp.mass))).toFixed(0)} wet ${r.wet.toFixed(2)} slide ${b.loose.toFixed(1)} nitro ${b.nitro.toFixed(1)} ${F.phase} share ${F.share.toFixed(2)} left ${F.left?.toFixed(1)} shot ${(C.takedown.t || 0).toFixed(1)} in ${C.inp.steer.toFixed(2)} plan ${[...r.plan].filter((_, i) => i % 2 === 0).map(x => x.toFixed(1))} cars ${r.cars.slice(0, r.n).filter(o => Math.abs(o.u - r.me.u - 75) < 90).sort((p, q) => p.u - q.u).map(o => [o.u - r.me.u, o.y, o.vu].map(x => x.toFixed(1)).join('/')).join(' ')}`,
      );
      if (tape.length > 36) tape.shift();
    }
    worst = Math.max(worst, q);
    plans++;
  };
  for (const way of [1, -1]) {
    const R = ROAD[road];
    C.put(di, way > 0 ? s : Math.min(R.far?.till ?? 1e9, R.to) - s, -2.1 * way, 25, road);
    if (way < 0) b.place(b.s, 2.1, 25, Math.PI);
    C.sync(0);
    // traffic first: nobody drives into an empty road
    for (let i = 0; i < 400; i++) ((b.u = 0), C.traffic(1 / 60));
    b.u = 25;
    for (let n = 0; n < FLOWS / 2; n++) {
      F.stock = 1;
      C.mend();
      if (!F.start(15)) {
        lost++;
        line.push(`  ${id} way ${way}: not started at ${C.road} ${b.s | 0}: ${F.why()}`);
        C.put(di, way > 0 ? s : Math.min(R.far?.till ?? 1e9, R.to) - s, -2.1 * way, 25, road);
        if (way < 0) b.place(b.s, 2.1, 25, Math.PI);
        continue;
      }
      flows++;
      let t = 0,
        was = S.di,
        calm = 0;
      while (F.on && t < 30) {
        step(1 / 60);
        t += 1 / 60;
        if (F.phase === 'calm') calm += 1 / 60;
        if (F.phase === 'on' || F.phase === 'calm') {
          dist += b.speed / 60;
          time += 1 / 60;
          if (b.speed < 15) slow += 1 / 60;
          full += F.driver.pace === 1 ? 1 / 60 : 0;
          slid += b.loose > 0.3 ? 1 / 60 : 0;
          const r = F.driver;
          if ('LOG' === '2' && r.me) {
            const off = r.me.y - r.at_(r.age || 0).y;
            if (Math.abs(off) > 0.5 && !(C.t_ > time)) {
              C.t_ = time + 1;
              line.push(
                `  off ${off.toFixed(2)} at ${C.road} ${b.s | 0} v ${b.speed.toFixed(0)} cap ${r.cap[r.m].toFixed(0)} k ${r.L.k[r.m].toFixed(4)} b ${r.b[r.m].toFixed(4)} (${[-4, -2, 2, 4, 8, 16].map(q => r.b[r.m + q]?.toFixed(4))}) ay ${(b.r * b.u).toFixed(1)} steer ${r.out.steer.toFixed(2)} ${b.steer.toFixed(2)} loose ${b.loose.toFixed(1)} nos ${r.out.nos} gas ${r.out.gas} brake ${r.out.brake.toFixed(1)} plan ${[...r.plan].slice(0, 4).map(x => x.toFixed(1))} wet ${r.wet.toFixed(2)} mid ${r.mid[r.m]}`,
              );
            }
          }
          if (r.L && r.cap[r.m] < b.speed + 4) capped += 1 / 60;
          if (r.aim) miss += Math.abs(r.me.y - r.plan[0]) / 60;
          used += Math.abs(b.r * b.u) > 9 ? 1 / 60 : 0;
        }
        top = Math.max(top, b.speed);
        if (S.di !== was) ((was = S.di), swaps++);
        if (![b.s, b.lat, b.u, b.w, b.r, b.psi, b.nitro].every(Number.isFinite)) bad++;
      }
      late = Math.max(late, calm);
      tilt = Math.max(tilt, Math.abs(Math.sin(b.psi)));
      if ('LOG' === '1') line.push(`  ${id} flow ${n} way ${way}: ${t.toFixed(1)} s, ends ${C.road} ${b.s | 0} lat ${b.lat.toFixed(1)} v ${(b.speed * 3.6) | 0}`);
    }
  }
  delete F.driver.think;
  C.crash = crash;
  C.feat = feat;
  out.push(
    `${id}: ${flows} flows, knocks ${knocks}, touches ${soft}, ${((dist / time) * 3.6) | 0} km/h on average, ${(top * 3.6) | 0} at most, under 54 km/h ${slow.toFixed(1)} s, near misses ${near}, swaps ${swaps}, not started ${lost}, longest hand-over ${late.toFixed(1)} s, angle at the end ${tilt.toFixed(2)}, bad ${bad}, full pace ${((full / time) * 100) | 0} %, sliding ${((slid / time) * 100) | 0} %, bend sets the speed ${((capped / time) * 100) | 0} %, hard over ${((used / time) * 100) | 0} %, plan ${(cost / plans).toFixed(2)} ms (${worst.toFixed(0)} at most)`,
  );
}
return [...line, ...out].join('\n');
