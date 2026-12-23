// PORT=8123 node tools/page.mjs OUT page/nights.js : changing nights. Clear is exactly clear again after every night, an event,
// a shop, the title and casual mode; the night changes only deep in a tunnel; thunder is soft; what a 4 a.m. time trial pays.
const { EVENTS } = await import('./js/career.js');
const src = PILOT;
window.D_ = D;
eval(src);
const { profile } = await import('./js/drive.js'),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.9 });
let seed = 11;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const out = [],
  bad = [],
  check = (ok, what) => ok || bad.push(what),
  U = D.U,
  N = C.nights;
const look = () =>
    JSON.stringify([
      U.uSky.value.map(v => v.toArray()),
      U.uAmb.value.map(v => v.toArray()),
      U.uFog.value.toArray(),
      U.uStorm.value,
      U.uMist.value,
      U.uLate.value,
      U.uBolt.value.w,
      U.uRain.value,
      S.rain,
      S.wantRain,
    ]),
  draw = () => D.frame(1 / 60, true);
D.shot({ d: 0, s: 640 });
C.career.pickStarter('tsubame');
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
check(N.night === 'clear', '?dev did not start clear');
C.roam();
const clear = {};
const PLACES = [
  [0, 640],
  [1, 900],
  [2, 900],
  [3, 850, 'hibiya'],
];
const go = ([d, s, road]) => {
  C.put(d, s, -2.1, 0, road);
  step(0.1);
  S.rain = 0;
  draw();
};
for (const p of PLACES) {
  go(p);
  clear[p[0]] = look();
}
for (const p of PLACES)
  for (const night of ['rain', 'fog', '4am']) {
    go(p);
    N.choose(night);
    step(1);
    draw();
    check(look() !== clear[p[0]], `${night} in ${p[0]} looks the same as clear`);
    check(N.dens === (night === '4am' ? 0.15 : 0.8), `${night} density ${N.dens}`);
    N.choose('clear');
    step(0.1);
    draw();
    check(look() === clear[p[0]], `after ${night} in ${p[0]}: ${look()} is not ${clear[p[0]]}`);
  }
out.push('12 night and back in the four places: checked for equality');
// event, shop, title
for (const night of ['rain', 'fog', '4am']) {
  for (const id of ['clock1', 'tofu2', 'city5']) {
    go(PLACES[0]);
    N.choose(night);
    step(0.5);
    C.start(id);
    const ev = C.ev;
    step(4);
    draw();
    const during = [U.uStorm.value, U.uMist.value, U.uLate.value, U.uBolt.value.w].join(),
      a = JSON.stringify([U.uSky.value, U.uAmb.value, U.uFog.value]);
    D.enter(S.di, S.road);
    check(during === '0,0,0,0' && a === JSON.stringify([U.uSky.value, U.uAmb.value, U.uFog.value]), `${night}: ${id} is not clear`);
    check(S.wantRain === !!ev.rain && N.dens === 0.8, `${night}: ${id} weather or traffic`);
    C.roam();
    step(0.2);
    check(N.on === night, `${night} did not come back after ${id}`);
  }
  // the workshop has lamps of its own: the same whatever the night outside
  const inShop = () => {
    D.showroom('garage');
    step(0.2);
    S.rain = 0;
    draw();
    const s = look();
    check(N.on === 'clear' && U.uStorm.value + U.uMist.value + U.uLate.value === 0, `${night}: shop is not clear`);
    C.roam();
    return s;
  };
  go(PLACES[0]);
  step(0.5);
  const s = inShop();
  N.choose('clear');
  go(PLACES[0]);
  step(0.5);
  check(s === inShop(), `${night}: the shop looks different`);
}
go(PLACES[0]);
N.choose('fog');
step(1);
D.toTitle();
S.rain = 0;
draw();
{
  const s = look();
  D.enter(S.di);
  draw();
  check(!S.camp && s === look() && U.uStorm.value + U.uMist.value + U.uLate.value === 0, 'title after fog is not clear');
  D.shot({ d: 0, s: 640, off: true });
  check(look() === clear[0], `casual after the campaign: ${look()} is not ${clear[0]}`);
}
out.push('events, shop, title and casual after each night: checked');
// back into the campaign; drive through the changes
C.enterMode();
S.run = true;
C.roam();
C.put(0, 1500, -2.1);
let said = [];
C.E.toast = t => said.push(t);
const changes = [];
for (const night of ['rain', 'fog', '4am', 'clear']) {
  N.next = night;
  const was = N.on;
  let t = 0,
    before = '',
    at = null;
  while (N.on === was && t++ < 200 * 60) {
    before = look();
    step(1 / 60, {}, () => window.pilot(C, S, { prof }));
    if (N.on !== was) at = { tun: S.tun, depth: N.depth(), before, after: look() };
  }
  check(!!at, `never changed to ${night}`);
  if (at) {
    const part = s => JSON.parse(s).slice(0, 3).flat(2),
      a = part(at.before),
      jump = Math.max(...part(at.after).map((v, i) => Math.abs(v - a[i])));
    check(at.tun > 0.999 && at.depth <= 170, `${night} changed at tun ${at.tun}, ${at.depth} m in`);
    check(jump < 1e-3, `${night}: sky or fog jumped ${jump} at the change`);
    changes.push(`${was}>${night} ${at.depth.toFixed(0)} m into a tunnel`);
  }
  // out of the tunnel and on into the district
  for (let i = 0; i < 60 && (S.tun > 0 || N.depth() < 420); i++) step(1, {}, () => window.pilot(C, S, { prof }));
  await snap('drive-' + night);
}
out.push(changes.join('; '));
out.push('lines shown: ' + said.join(' / '));
check(said.length === 3, 'one line for each night that is not clear, none for clear');
delete C.read;
// thunder
for (const calm of [false, true]) {
  C.E.calm = calm;
  go(PLACES[2]);
  N.choose('rain');
  let top = 0,
    rise = 0,
    w = 0,
    n = 0;
  const sfx = D.camp().E.P.sfx;
  C.E.P.sfx = k => k === 'thunder' && n++;
  for (let i = 0; i < 300 * 60; i++) {
    N.step(1 / 60);
    const v = U.uBolt.value.w;
    rise = Math.max(rise, v - w);
    top = Math.max(top, (w = v));
  }
  C.E.P.sfx = sfx;
  out.push(`thunder over 5 minutes${calm ? ', reduced motion' : ''}: ${n} rolls, flash at most ${top.toFixed(2)}, ${rise.toFixed(3)} a frame`);
  check(calm ? top === 0 : top <= 1 && rise < 0.1, 'thunder flash');
  N.choose('clear');
}
C.E.calm = false;
// a 4 a.m. time trial from free roam: a line of its own, medals and records as ever
const run = night => {
  go(PLACES[0]);
  N.choose(night);
  step(0.2);
  const st = C.career.state;
  delete st.done.clock1;
  const cash = st.cash;
  let res = null;
  C.E.showResults = (e, r) => (res = r);
  C.start('clock1');
  step(4);
  C.time = 30;
  C.gone = C.dist + 1;
  C.rules(1 / 60);
  step(3);
  C.roam();
  return { res, got: st.cash - cash, done: JSON.stringify(st.done.clock1) };
};
const a = run('clear'),
  b = run('4am');
out.push(`time trial: clear pays ${a.got}, at 4 a.m. ${b.got} (bonus line ${b.res.bonus}, ${(b.got / a.got).toFixed(2)}x)`);
check(a.res.bonus === 0 && b.res.bonus > 0 && b.got === a.got + b.res.bonus && a.done === b.done && b.got <= a.got * 1.5, 'time trial bonus');
// the switch
N.choose('fog');
step(0.2);
N.off = true;
check(N.on === 'clear' && C.career.toJSON().nights.off === true, 'always clear');
N.off = false;
check(N.on === 'fog' && !('nights' in C.career.toJSON()), 'changing again leaves the save as it was');
return out.join('\n') + '\n' + (bad.length ? 'FAILED\n' + bad.join('\n') : 'PASS');
