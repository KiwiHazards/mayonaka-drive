// PORT=8123 node tools/page.mjs OUT page/bossclass.js
// Boss duels in a car of any class (`fit` in js/career.js): each starts in every class, and how much quicker the boss could go round than a good
// driver (0.95) in that car, by both ideal speeds: 1.00 is even, above it the boss is slower. A class over the boss's own
// must be an advantage: their car once grew with yours, upgrades bought nothing, and the owner found the bosses impossible.
const { EVENTS, CLASSES, CAR_STATS, specOf, ratingOf } = await import('./js/career.js'),
  { profile } = await import('./js/drive.js');
const out = [],
  all = n => Object.fromEntries(['engine', 'turbo', 'gearbox', 'tyres', 'suspension', 'brakes', 'weight', 'aero', 'nitro'].map(k => [k, n]));
let bad = 0;
D.shot({ d: 0, s: 478 });
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.career.state.fans = 1e6;
C.career.state.cash = 1e9;
C.E.pop = () => {};
C.E.shop = () => {};
C.E.showResults = () => {};
C.E.lesson = () => false;
const cars = [['tsubame', 0], ['kagero', 0], ['suisei', 0], ['raiden', 0], ['gekko', 0], ['gekko', 3], ['gekko', 4]];
for (const e of EVENTS) C.career.state.done[e.id] = { medal: 'gold', best: 1 };
for (const e of EVENTS.filter(e => e.boss)) {
  const line = [];
  let even = 0; // in the class the boss was made for
  for (const [id, n] of cars) {
    if (!C.career.state.cars[id]) C.career.addCar(id);
    C.career.state.current = id;
    C.career.state.cars[id].parts = all(Math.min(n, 4));
    for (const k of ['brakes', 'nitro']) C.career.state.cars[id].parts[k] = Math.min(n, 3);
    C.fit();
    C.roam();
    const can = C.career.eligible(e.id);
    C.start(e.id);
    for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
    const r = C.rivals[0],
      mine = profile(specOf(id, C.career.state.cars[id].parts), g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet }),
      time = (p, k = 1) => p.reduce((a, v) => a + 1 / (v * k), 0),
      ratio = time(r.prof, r.pace) / time(mine);
    if (!can.ok || C.mode !== 'run') bad++;
    const cls = C.career.rating().class;
    if (cls === e.fit) even ||= ratio;
    if (cls === 'X' && ratio < even + 0.05) (bad++, line.push('X IS NO HELP'));
    line.push(`${cls} ${ratio.toFixed(3)}${can.ok ? '' : ' ' + can.why}`);
  }
  out.push(`${e.id.padEnd(6)} fit ${e.fit || '-'}: ${line.join(', ')}`);
}
out.push(bad ? 'FAILED ' + bad : 'all right');
return out.join('\n');
