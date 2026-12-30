// PORT=8123 node tools/page.mjs OUT page/clash.js : rivals and traffic. Loop races with the automatic driver and fixed random numbers: how often a rival is
// inside a car in traffic (never, for longer than one step), how often one crashes, whether they all get going again, and the times.
// Works on an older build too, where the first number shows the fault.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js');
window.D_ = D;
eval(PILOT);
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.addCar('kagero');
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
C.E.pop = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  out = [];
const list = EVENTS.filter(e => !e.road && !e.closed && e.type === 'race' && (e.traffic ?? 0.5) > 0).sort((a, b) => !!a.hot - !!b.hot); // the hot pursuit races last
for (let n = 0; n < list.length; n++) {
  if (n % OF !== PART) continue;
  res = null;
  seed = n + 5;
  C.start(list[n].id);
  let inside = 0,
    deep = 0,
    stuck = 0,
    most = 0,
    steps = 0;
  const still = new Map();
  while (!res && steps < 200 * 60 && C.mode !== 'roam') {
    pilot(C, S, { prof });
    step(1 / 60);
    steps++;
    if (C.mode !== 'run') continue;
    let now = 0;
    for (const r of C.rivals) {
      const s = C.local(r.g);
      for (const t of C.E.traffic)
        if (t.on && Math.abs(t.s - s) < (r.len + t.body) / 2 - 0.3 && Math.abs(t.lat - r.lat) < (r.wid + t.wid) / 2 - 0.3) now++;
      const q = r.v < 2 && C.time > 4 && !r.nicked ? // those the police have pulled over stand there for good
        (still.get(r) || 0) + 1 / 60 : 0;
      still.set(r, q);
      stuck = Math.max(stuck, q);
    }
    if (now) inside++;
    most = Math.max(most, now);
  }
  out.push(
    `${list[n].id} ${inside} steps with a rival inside a car, crashes seen ${C.rivals.map(r => r.crashes || 0).join('/')}, longest stand ${stuck.toFixed(1)} s, place ${C.place} in ${C.time.toFixed(0)} s, gaps ${C.rivals.map(r => (r.gone - C.gone) | 0).join('/')}`,
  );
}
return out.join('\n');
