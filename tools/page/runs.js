// PORT=8123 node tools/page.mjs OUT page/runs.js IDS=all TOP=34 TRAFFIC=-1 : the city runs, driven through real traffic by the automatic driver.
// TRAFFIC 0 to 1 replaces the event's own; -1 leaves it. Prints time against gold, silver and bronze, and checks that the run ends where it should, that forks are open, and that the guidance comes and goes.
// Also: the other 24 events still have closed forks; the four traps downtown count.
const N = await import('./js/net.js'),
  { EVENTS, TRAPS } = await import('./js/career.js'),
  { router } = await import('./tools/router.js');
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo'); // builds downtown and the forks
C.career.state.cash = 1e9;
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const out = [],
  b = C.body,
  read = C.read.bind(C),
  CAR = { 1: 'tsubame', 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'raiden' };
for (const id of Object.values(CAR)) C.career.owns(id) || C.career.addCar(id);
for (const e of EVENTS.filter(e => e.road && !e.city && ('IDS' === 'all' || 'IDS' === e.id))) {
  C.career.state.current = CAR[e.chapter];
  C.roam();
  C.start(e.id);
  if (TRAFFIC >= 0) C.ev = { ...C.ev, traffic: TRAFFIC };
  const auto = router(D, C, S, N, TOP, false);
  res = null;
  let bad = 0,
    going = null,
    t = 0,
    forks = 0;
  const goal = () => e.to || { road: ['showa', 'yasukuni', 'hakusan', 'harumi'][going.n % 4], s: [330, 560, 330, 330][going.n % 4] };
  while (!res && t < 400) {
    step(1 / 60, {}, () => {
      t += 1 / 60;
      auto.tick();
      if (C.mode === 'run') {
        if (!going || (!e.to && C.road === going.goal.road && Math.abs(b.s - going.goal.s) < 14)) {
          going = { n: going ? going.n + 1 : 0 };
          going.goal = goal();
          auto.trip(going.goal);
        }
        if (!e.to && Math.abs(b.beta) < 0.5 && b.speed > 8 && N.crossAt(C.road, b.s, 16)) C.inp.hand = 1;
        const h = C.hud();
        if (e.to ? h.goal !== e.to : h.goal) bad++;
        if (![b.s, b.lat, b.u, h.progress, h.time].every(Number.isFinite) || h.wrongWay) bad++;
        if (!C.free) forks++;
      }
    });
  }
  const p = C.par || [];
  out.push(
    `${e.id.padEnd(6)} ${CAR[e.chapter].padEnd(8)} time ${C.time.toFixed(1)}  par ${p.map(x => x.toFixed(0)).join(' ')}  score ${Math.round(C.score)}  spill ${C.spill.toFixed(2)}  ${res ? (res.medal || 'no medal') + ' ' + res.cash : 'NOT FINISHED'}  ends ${C.road} ${b.s | 0}  bad ${bad + forks}  back at ${JSON.stringify(C.ret)}`,
  );
}
// speed traps: past each at speed, both ways, in free roam
C.read = read;
C.roam();
for (const t of TRAPS.filter(t => t.road)) {
  C.career.state.traps = {};
  C.put(t.di, t.s - 60, -2.1, 40, t.road);
  step(3, { gas: true });
  const one = C.career.state.traps[t.id];
  C.career.state.traps = {};
  C.put(t.di, t.s + 60, 2.1, 0, t.road);
  b.place(t.s + 60, 2.1, 40, Math.PI);
  step(3, { gas: true });
  out.push(`${t.id} up ${one} down ${C.career.state.traps[t.id]}`);
}
return out.join('\n');
