// node tools/page.mjs OUT page/beat.js [PLACE=ring|city MINUTES=20 PACE=0.95 TOPSPEED=99] : how often free roam turns into a police chase.
// An automatic driver drives on and on; every chase is counted with its reason and ended at once as if it had been won, so only the time
// between chases is measured. Patrols are counted by kind. Also runs on an older build, to compare.
const N = await import('./js/net.js'),
  { profile } = await import('./js/drive.js'),
  { router } = await import('./tools/router.js'),
  won = (await import('./js/police.js')).BEAT?.won ?? 25;
window.D_ = D;
eval(PILOT);
const word = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  city = word('PLACE', 'ring') === 'city',
  minutes = +word('MINUTES', 20),
  pace = +word('PACE', 0.95),
  top = +word('TOPSPEED', 99);
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const id of ['hello', 'clock1']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
C.E.pulled = () => {};
C.E.towed = o => ((C.towing = false), C.mend(), C.E.pulled(o)); // a wreck counts as caught
const pops = {};
C.E.pop = t => (pops[t] = (pops[t] || 0) + 1);
// nothing else may stop the drive
C.legend.step = () => {};
const P = C.police,
  b = C.body,
  why = {},
  beats = {},
  at = [];
C.put(city ? 3 : 0, 500, -2.1, 15, city ? 'chuo' : 'roppongi');
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
let route,
  mode = -1,
  goal = null,
  jam = 0,
  away = 0,
  was = null,
  t = 0,
  speeds = 0,
  stuck = 0,
  camp0 = '',
  s0 = 0,
  n = 0;
function drive() {
  if (S.di < 3) return pilot(C, S, { prof, k: pace });
  if (mode === 1) return;
  route = router(D, C, S, N, Math.min(top, 27) * pace, true, 11, true);
  const read = C.read;
  C.read = () => {
    if (!goal || route.still > 6 || (C.road === goal.road && Math.abs(b.s - goal.s) < 22)) {
      const roads = Object.values(N.ROAD).filter(r => r.di === 3 && !r.ramp);
      for (let i = 0; i < 30; i++) {
        const r = roads[(Math.random() * roads.length) | 0];
        goal = { road: r.id, s: r.len * (0.25 + 0.5 * Math.random()) };
        if (r.id !== C.road && !N.route({ road: C.road, s: b.s, dir: Math.cos(b.psi) < 0 ? -1 : 1 }, goal)?.back) break;
      }
      route.trip(goal);
    }
    return read();
  };
}
step(minutes * 60, {}, () => {
  t += 1 / 60;
  drive();
  mode = S.di < 3 ? 0 : 1;
  if (mode) route.tick();
  else {
    const read = C.read;
    jam = b.speed < 1.5 ? jam + 1 / 60 : 0;
    if (jam > 0.7) ((away = 1.1), (jam = 0));
    away -= 1 / 60;
    const back = away > 0;
    C.read = () => {
      const r = read();
      if (back) Object.assign(r, { steer: Math.sign(Math.sin(b.psi)) || 1, gas: 0, brake: 1, nos: 0 });
      else if (b.speed > top) Object.assign(r, { gas: 0, nos: 0, brake: b.speed > top + 2 ? 0.5 : r.brake });
      return r;
    };
  }
  // nowhere for eight seconds: put straight in the lane again, without the place change that sends the police home
  if (t % 8 < 1 / 60) {
    if (camp0 === C.road && Math.abs(b.s - s0) < 12) (b.place(b.s, -2.1, 15, 0), stuck++, (goal = null), (mode = -1));
    camp0 = C.road;
    s0 = b.s;
  }
  speeds += b.speed;
  n++;
  if (P.patrol !== was) {
    was = P.patrol;
    if (was) {
      const k = P.beat || (was.t.parked ? 'parked' : 'driving');
      beats[k] = (beats[k] || 0) + 1;
    }
  }
  if (P.state === 'chase') {
    const w = (P.why || '?').replace(/^\d+ in a .*/, 'speeding');
    why[w] = (why[w] || 0) + 1;
    at.push(Math.round(t));
    for (const u of P.units) if (u.busy) P.dismiss(u);
    P.quiet(won); // as long as this build leaves you alone after a chase you won
  }
});
const k = at.length;
return `${city ? 'city' : 'ring'} ${minutes} min, pace ${pace}, average ${((speeds / n) * 3.6).toFixed(0)} km/h: ${k} chases, one every ${k ? (minutes / k).toFixed(1) : '-'} min ${JSON.stringify(why)}; patrols ${JSON.stringify(beats)}; put straight ${stuck} times; at ${at.join(' ')} s\n${JSON.stringify(Object.fromEntries(Object.entries(pops).filter(([p]) => /olice|atrol|arning|check/.test(p))))}`;
