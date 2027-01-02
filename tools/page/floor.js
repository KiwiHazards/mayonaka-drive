// PORT=8123 W=960 H=540 node tools/page.mjs OUT page/floor.js ONLY=all SHOTS=1 [TOUCH=1 W=390 H=844]
// The skill floor of Warehouse 88 (js/skillfloor.js): in, every move with a plain driver at the wheel (which are learned, what was hit, bad
// numbers), then out again: your own car as it was. ONLY=drift+near: some moves only. SHOTS=0: no pictures.
window.keepui = 1;
document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && (s.textContent = '#deck,#title,#toast{display:none!important}'));
const only = 'ONLY',
  shots = SHOTS,
  out = [],
  HALL = (await import('./js/warehouse.js')).HALL,
  { MOVES, ahead, LEN, path, sideOf } = await import('./js/warehouse.js');
D.shot({ d: 0, s: 478 });
C.career.pickStarter('tsubame');
C.E.gigTune = () => {};
C.E.floorTune = t => out.push('music ' + t);
C.enterMode();
S.run = true;
C.roam();
C.fit();
C.E.lesson = () => false;
C.E.pop = m => out.push('   says: ' + m);
C.E.shop?.(() => {});
C.put(0, 500, -2.1, 20);
const b = C.body,
  F = C.school.floor,
  was = { s: b.s, lat: b.lat, len: b.length, di: S.di, road: C.road, cash: C.career.state.cash },
  t0 = performance.now();
step(1);
out.push('why: ' + JSON.stringify(F.why()), 'begin ' + F.begin('drift'));
step(0.1);
out.push(`built in ${Math.round(performance.now() - t0)} ms, on ${F.on}, di ${S.di}, s ${b.s.toFixed(0)}, body ${b.length}`);
const read0 = C.read.bind(C),
  clampd = (x, m) => Math.max(-m, Math.min(m, x));
let want = -3.4,
  top = 30,
  hand = false,
  hard = 0,
  knocks = 0;
const crash = C.school.crash.bind(C.school);
C.read = () => {
  if (C.force) return { ...read0(), steer: 0, gas: 0, brake: 0, hand: 0, ...C.force };
  const e = want - b.lat,
    head = clampd(e * 0.06, 0.2) - b.psi,
    bend = path.curve(((b.s + b.speed * 0.25) % LEN + LEN) % LEN);
  return { ...read0(), gas: b.speed < top ? 1 : 0, brake: b.speed > top + 4 ? 0.7 : 0, steer: hard || clampd(head * 3.2 + bend * 14, 1), hand: hand ? 1 : 0 };
};
// what the driver does for each move
const drive = {
  drift: () => {
    const in_ = Math.abs(path.curve((b.s + 10) % LEN)) > 0.01;
    top = 25;
    hand = in_ && Math.abs(b.beta) < 0.25 && S.t % 2.5 < 0.5;
    hard = in_ && S.t % 2.5 < 0.9 ? 1 : 0;
  },
  near: () => {
    top = 32;
    const c = F.cars.map(t => [ahead(b.s, t.s), t]).filter(x => x[0] > -3).sort((p, q) => p[0] - q[0])[0];
    want = c && c[0] < 120 ? (c[1].lat < 0 ? c[1].lat + 2.55 : c[1].lat - 2.55) : -2.1;
  },
  wall: () => ((top = 24), (want = -5.95)),
  wrong: () => ((top = 34), (want = 2.4)),
  air: () => ((top = 30), (want = -3)),
  slip: () => {
    top = 40;
    const c = F.cars[0];
    want = c ? c.lat : -3;
  },
};
const next = () => F.cars.map(t => [ahead(b.s, t.s), t]).filter(x => x[0] > -3).sort((p, q) => p[0] - q[0])[0];
drive.whisker = () => {
  top = 27;
  const c = next();
  want = c && c[0] < 130 ? c[1].lat + (c[1].lat < -3 ? 1 : -1) * ((c[1].wid + b.width) / 2 + 0.22) : -2.1;
};
drive.weave = () => {
  top = 21;
  const c = next();
  want = c && c[0] < 130 ? c[1].lat + (c[1].lat < -3 ? 2.6 : -2.6) : -2.1;
};
drive.pair = () => ((top = 28), (want = -3.7));
// a slide held at one angle through the bend: in with the handbrake, then the wheel keeps the angle
const slide = (aim, v) => {
  const in_ = Math.abs(path.curve((b.s + 6) % LEN)) > 0.01;
  top = v;
  hand = in_ && Math.abs(b.beta) < 0.2;
  hard = in_ ? Math.max(-1, Math.min(1, hand ? 1 : (aim - Math.abs(b.beta)) * 3.2 - b.r * 0.15 + 0.25)) || 0.01 : 0;
};
drive.hold = () => slide(0.42, 21);
let way = 1;
drive.switch = () => {
  // on the straight: a slide to the left, then the other way
  const on = ahead(0, b.s) > -120 && Math.abs(path.curve(b.s)) < 0.01;
  top = 24;
  const t = S.t % 3.2;
  way = t < 1.1 ? 1 : -1;
  hand = on && (t < 0.35 || (t > 1.1 && t < 1.35));
  hard = on && t < 2 ? way : 0;
};
drive.wall = () => {
  // along the blocks on the outside of the bend with the tail out
  const room = 7.6 - Math.abs(b.lat) - b.reach(0, -1);
  slide(0.34, room > 1.1 ? 29 : 20);
  want = -4.5;
};
drive.sling = () => {
  drive.slip();
  const c = F.cars[0],
    d = c ? ahead(b.s, c.s) : 99;
  if (C.draft > 0.3 && d < 14) want = c.lat + 2.7;
};
drive.head = () => ((top = 30), drive.near());
// one slow car close by on each side, then over the middle line and back, and a slide in the bend
drive.chain = () => {
  const on = Math.abs(path.curve((b.s + 20) % LEN)) < 0.01;
  if (!on) return slide(0.35, 24);
  drive.weave();
  hard = 0;
  hand = false;
  top = 29;
  if (!next() || next()[0] > 130 || b.lat > 1) want = 2.2;
  if (next()?.[1].dir < 0 && next()[0] < 130) want = -0.35;
};
// spins: from the middle of a straight, one thing after the other. mode: seconds since it began
let began = 0;
const spin = f => () => {
  top = 99;
  want = 0;
  hand = false;
  hard = 0;
  const on = Math.abs(path.curve((b.s + 60) % LEN)) < 0.01 && Math.abs(path.curve(b.s)) < 0.01;
  if (!began && on && b.speed > (f.v || 20)) began = S.t;
  const t = began ? S.t - began : -1;
  if (t > 7) began = 0;
  C.force = began ? f(t) : null;
};
const go = (v, f) => spin(Object.assign(f, { v }));
const back = () => Math.max(-1, Math.min(1, -b.psi * 3));
drive.whip = go(20, t => (t < 0.45 ? { steer: 1, hand: 1, gas: 1 } : t < 0.8 ? { steer: -1, gas: 1 } : { steer: back(), gas: 1 }));
drive.save = go(24, t => (t < 0.7 ? { steer: 1, hand: 1 } : { steer: Math.abs(b.beta) > 0.25 ? -1 : back(), gas: 1 }));
drive.half = go(20, t => (t < 1.25 ? { steer: 1, hand: 1 } : { gas: 1 }));
drive.spin = go(23, t => (t < 2.6 ? { steer: 1, hand: 1 } : { gas: 1 }));
drive.twice = go(29, t => (t < 5.3 ? { steer: 1, hand: 1, gas: 1 } : { gas: 1 }));
drive.donut = go(3, t => (t < 2 && b.speed > 5 ? { brake: 1 } : t < 3 ? { steer: 1, hand: 1, gas: 1 } : { steer: 1, gas: 1 }));
drive.jturn = go(3, t => (t < 5.5 ? { brake: 1 } : t < 6.8 ? { steer: 1, hand: 1 } : { gas: 1 }));
let side = 1;
drive.fish = go(18, t => {
  if (t < 0.02) side = 1;
  if (b.beta * -57.3 * side > 18) side = -side;
  return { steer: side, hand: Math.abs(b.beta) < 0.15 ? 1 : 0, gas: 1 };
});
drive.askew = () => {
  top = 22;
  const c = next(),
    d = c ? c[0] : 999;
  want = d < 130 ? c[1].lat + (c[1].lat < -3 ? 2.8 : -2.8) : -2.1;
  C.force = d < 9 && d > -4 ? { steer: b.beta * -57.3 > 32 ? -0.6 : 1, hand: d > 3 ? 1 : 0, gas: 0.6 } : null;
};
const show = async n => {
  D.hud?.(1 / 60);
  D.frame(0.016, true);
  await new Promise(r => setTimeout(r, 400));
  await photo(n);
};
const plain = drive.drift;
for (const m of MOVES) {
  if (only !== 'all' && !only.split('+').includes(m.id)) continue;
  F.begin(m.id);
  C.force = null;
  began = 0;
  want = -3.4;
  hand = false;
  hard = 0;
  let bad = 0,
    most = 0,
    hits = 0,
    shot = false,
    t = 0,
    air = 0;
  const had = F.lesson;
  for (; t < 75 && F.lesson === had && !(had.done && t > 1); t += 1 / 60) {
    (drive[m.id] || plain)();
    step(1 / 60);
    if (![b.s, b.lat, b.u, b.w, b.psi].every(Number.isFinite)) bad++;
    if (b.hit?.v > 2) hits++;
    most = Math.max(most, F.cars.length);
    air = Math.max(air, C.crest.t);
    if (shots && !shot && t > 3 && ['drift', 'near', 'air', 'head'].includes(m.id)) ((shot = true), await show(m.id));
  }
  out.push(`${m.id}: ${had.done ? 'learned in ' + t.toFixed(0) + ' s' : 'not with this driver (' + Math.round(had.part * 100) + ' %)'}, cars ${most}, hits ${hits}${bad ? ', BAD NUMBERS ' + bad : ''}${air ? ', air ' + air.toFixed(2) : ''}, side ${sideOf(b.s)}`);
}
hand = false;
hard = 0;
out.push('floor ' + JSON.stringify(C.career.state.floor), 'cash +' + (C.career.state.cash - was.cash));
F.again();
out.push('again: s ' + b.s.toFixed(0) + ', v ' + b.speed.toFixed(1));
if (shots) {
  C.E.screen('skillfloor');
  D.frame(0.016, true);
  await photo('list');
  document.querySelector('[data-k="quit"]').click();
} else F.quit();
step(1.5);
out.push(
  `back: on ${F.on}, di ${S.di} (${was.di}), road ${C.road} (${was.road}), s ${b.s.toFixed(0)}, body ${b.length} (${was.len}), mode ${C.mode}, cars lent ${C.E.traffic.filter(t => t.hall).length}`,
);
if (shots) (D.frame(0.016, true), await photo('back'));
return out.join('\n');
