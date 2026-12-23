// PORT=8123 node tools/page.mjs OUT page/xevents.js IDS=zero1,zero3 CAR=raiden SKILL=.95 SWAP=0 LEVEL=4 LOOK=.9 DAMP=.25 : the class X events of js/career.js driven by
// tools/pilot.js in a car with every prototype part. Time against par, place, top speed, hits, gaps to the rivals
window.D_ = D;
const { profile } = await import('./js/drive.js'),
  { ALL3 } = await import('./js/career.js');
// the pilot looks further ahead and damps more than in the other tests: it was made for 250 km/h, and weaves from wall to wall at 330
eval(PILOT.replace('b.speed * .55', 'b.speed * LOOK').replace('b.speed) * .1 +', 'b.speed) * DAMP +'));
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const out = [],
  all4 = Object.fromEntries(Object.keys(ALL3).map(k => [k, LEVEL])),
  parts = { ...all4, ...(SWAP ? { swap: 1 } : {}) };
D.shot({ d: 0, s: 478 });
C.career.replace({ cash: 1e9, fans: 1e6, cars: { CAR: { parts } }, current: 'CAR', done: { final: { medal: 'gold', best: 1 } } });
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: SKILL });
for (const id of 'IDS'.split(',')) {
  res = null;
  C.start(id);
  C._pf = null;
  const where = [];
  let t = 0,
    hits = 0,
    top = 0;
  const cr = C.crash;
  C.crash = function (v, ...a) {
    if (v > 2.6) hits++, where.push(`${(C.G(S.di, C.body.s) / 10) | 0}0:${(C.body.speed * 3.6) | 0}:${v.toFixed(0)}:${C.body.lat.toFixed(1)}`);
    return cr.call(this, v, ...a);
  };
  while (!res && t < 330) {
    step(0.5, {}, () => window.pilot(C, S, { prof, nos: 1 }));
    t += 0.5;
    top = Math.max(top, C.body.speed * 3.6);
    if (t === 20) await snap(id + '-run');
  }
  C.crash = cr;
  out.push(
    `${id} CAR ${JSON.stringify(C.career.rating())} t ${C.time.toFixed(1)} par ${C.par?.map(x => x.toFixed(1)) || '-'} place ${C.place} gone ${C.gone | 0}/${C.dist | 0} top ${top | 0} hits ${hits} gaps ${C.rivals.map(r => `${(r.gone - C.gone) | 0}@${(r.v * 3.6) | 0}`).join(' ')} \n   at ${where.slice(0, 14).join(' ')}\n   result ${JSON.stringify(res)?.slice(0, 120)}`,
  );
  delete C.read;
  C.roam();
}
return out.join('\n');
