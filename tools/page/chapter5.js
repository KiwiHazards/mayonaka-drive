// PORT=8123 node tools/page.mjs OUT page/chapter5.js LIST=final,boss4,friends5 CAR=raiden LEVEL=2 : chapter 5 beside the finale.
// The automatic driver takes each event in one car with every part at one level: its time against par, place, and when each
// your finish (minus is behind). Courses through downtown are in page/shutdown.js.
const { profile } = await import('./js/drive.js'),
  { EVENTS, PART_IDS } = await import('./js/career.js'),
  N = await import('./js/net.js'),
  { router } = await import('./tools/router.js');
window.D_ = D;
eval(PILOT);
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.addCar('CAR');
C.career.state.current = 'CAR';
for (const p of PART_IDS) for (let i = 0; i < LEVEL; i++) C.career.buyPart('CAR', p);
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
let res = null;
C.E.showResults = (e, r) => (res = r);
C.E.pop = () => {};
C.save = () => {};
C.nights.choose('clear');
const b = C.body,
  read = C.read.bind(C),
  out = [];
const prof = sp => profile(sp, g => C.curveG(g), C.loop, C.ev?.type === 'tofu' ? { skill: 0.72, line: 1.05 } : { skill: 0.95 });
// the drift driver of page/drift.js
function slide() {
  let side = 1,
    hb = 0,
    pc = 0;
  return () => {
    const i = C.inp,
      k = C.curveG(C.G(S.di, b.s + 15)),
      chi = b.psi + b.beta,
      rate = (chi - pc) * 60;
    pc = chi;
    Object.assign(i, { nos: 0, brake: 0, hand: 0, gas: 1 });
    if (b.speed < 19 && Math.abs(b.beta) < 0.15) {
      i.steer = Math.max(-1, Math.min(1, -b.lat * 0.06 - b.psi * 3 + k * 80));
      hb = 0;
      return i;
    }
    const p = chi + rate * 0.5 + b.lat * 0.06;
    if (p > 0.2) side = -1;
    if (p < -0.2) side = 1;
    i.steer = side;
    hb -= 1 / 60;
    if (b.beta * -side < 0.12 && hb < -0.6 && Math.abs(b.beta) < 0.16) hb = 0.4;
    i.hand = hb > 0 ? 1 : 0;
    if (Math.abs(b.beta) > 0.6 || b.speed > 27) i.gas = 0.45;
    return i;
  };
}
for (const id of 'LIST'.split('+')) {
  const e = EVENTS.find(e => e.id === id);
  C.roam();
  seed = 7;
  res = null;
  C.start(id);
  C._pf = null;
  C.read = e.type === 'drift' ? slide() : read;
  const auto = e.road ? router(D, C, S, N, 34, false) : null;
  let t = 0,
    going = false;
  while (!res && t < 330 && ['grid', 'run', 'done'].includes(C.mode)) {
    step(1 / 60, {}, () => {
      if (e.type === 'drift') return;
      if (!auto) return window.pilot(C, S, { prof });
      auto.tick();
      if (C.mode === 'run' && !going) going = auto.trip(e.to);
    });
    t += 1 / 60;
  }
  const par = C.par ? C.par.map(x => x.toFixed(0)).join(' ') : '-',
    gaps = C.rivals.map(r => (r.done ? `${r.done.toFixed(1)}s` : `${(r.gone - C.gone) | 0}m`)).join(', ');
  out.push(
    `${C.career.rating().class}${C.career.rating().pi} ${id.padEnd(8)} time ${C.time.toFixed(1)} par ${par} place ${C.place} score ${res?.score ?? '-'} spill ${C.spill?.toFixed?.(2) ?? '-'} medal ${res ? res.medal || 'none' : 'NOT FINISHED'} dist ${C.dist | 0} opponents [${gaps}]`,
  );
  delete C.read;
}
C.roam();
return out.join('\n');
