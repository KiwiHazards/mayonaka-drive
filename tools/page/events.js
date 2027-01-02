// PORT=8123 node tools/page.mjs OUT page/events.js PART=0 OF=3 [ONLY=storm1,storm2] : every event driven by the automatic driver with fixed random numbers.
// Run it against an older build too (PORT of that build's server) and compare the lines: they should be the same.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js');
window.D_ = D;
const src = PILOT;
eval(src);
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.addCar('suisei');
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
let res = null;
C.E.showResults = (e, r) => (res = r);
C.E.pop = () => {};
// NIGHT=fog makes that the session's night: the events must not notice (js/nights.js)
if ('NIGHT' !== 'NI' + 'GHT') C.nights.choose('NIGHT');
const prof = sp => profile(sp, g => C.curveG(g), C.loop, C.ev?.type === 'tofu' ? { skill: 0.72, line: 1.05 } : { skill: 0.95 }),
  out = [];
// the city runs have page/runs.js, the hot pursuit races page/pursuitrace.js: those last, so that the numbers of the others stay
const LOOP = [...EVENTS.filter(e => !e.road && !e.hot), ...EVENTS.filter(e => e.hot)];
for (let n = 0; n < LOOP.length; n++) {
  if (n % OF !== PART) continue;
  const id = LOOP[n].id;
  if ('ONLY' !== 'ON' + 'LY' && !'ONLY'.split(',').includes(id)) continue;
  C.start(id); // builds its cars, which uses random numbers
  C.clearRivals();
  seed = n + 1;
  res = null;
  C.start(id);
  C._pf = null;
  let t = 0,
    dis = '';
  while (!res && t < 200 && (C.mode === 'grid' || C.mode === 'run' || C.mode === 'done')) {
    step(1, {}, () => window.pilot(C, S, { prof }));
    t++;
    if (!dis.endsWith(S.di)) dis += S.di;
  }
  out.push(`${id} time ${C.time.toFixed(2)} place ${C.place} metres ${C.gone.toFixed(1)}/${C.dist | 0} score ${res?.score ?? '-'} medal ${res?.medal ?? 'none'} districts ${dis} in ${t} s`);
  delete C.read;
  C.roam();
}
return out.join('\n');
