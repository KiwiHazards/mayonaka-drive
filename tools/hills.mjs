// node tools/hills.mjs : hills, in Node. The pass's height is smooth, and every car behaves on a slope: speeds up and down, gears that do not
// hunt, a parked car that stays, handbrake turns both ways. That flat roads are untouched is proved by physics.mjs and slides.mjs with an old build.
import { Body } from '../js/drive.js';
import { CAR_IDS, specOf } from '../js/career.js';
import { path, PLACE, HAIRPINS, ground } from '../js/passroad.js';
let bad = 0;
const ok = (c, m) => c || (bad++, console.log('FAIL', m));
// the road's height
let jump = 0,
  kink = 0,
  off = 0,
  low = 0,
  high = 0;
for (let s = 0; s < path.len; s += 0.25) {
  jump = Math.max(jump, Math.abs(path.y(s + 0.25) - path.y(s)) / 0.25);
  kink = Math.max(kink, Math.abs(path.slope(s + 0.25) - path.slope(s)) / 0.25);
  if (s > 1) off = Math.max(off, Math.abs((path.y(s + 0.5) - path.y(s - 0.5)) - path.slope(s)));
  low = Math.min(low, path.slope(s));
  high = Math.max(high, path.slope(s));
  const p = path.pos(s, Math.sin(s) * 4);
  ok(Math.abs(ground(p.x, p.z) - p.y) < 0.02, `ground at ${s}: ${ground(p.x, p.z) - p.y}`);
}
const top = path.y(PLACE.park[1]);
ok(jump < 0.1 && kink < 0.0025 && off < 0.001, `not smooth: ${jump} ${kink} ${off}`);
ok(path.y(300) === 0 && path.slope(300) === 0 && path.slope(PLACE.park[0]) < 0.001, 'level at the tunnel and at the top');
ok(top > 120 && top < 200, `climb ${top}`);
for (const [m] of HAIRPINS) ok(path.slope(m) < 0.035, `hairpin at ${m} climbs ${path.slope(m)}`);
console.log(`climb ${top.toFixed(0)} m, gradient ${(low * 100).toFixed(1)} to ${(high * 100).toFixed(1)} %, tightest crest or dip radius ${(1 / kink).toFixed(0)} m`);
const key = (o = {}) => ({ steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, ...o }),
  env = slope => ({ curve: () => 0, half: 1e9, wet: 0, draft: 0, slope }),
  run = (b, sec, i, e, see) => {
    for (let t = 0; t < sec; t += 1 / 60) {
      b.step(1 / 60, typeof i === 'function' ? i(b, t) : i, e);
      see?.(b, t);
    }
    return b;
  };
console.log('car       0-80 km/h: down flat up    coasting from 60, 20 s later: down up   gear changes on a 9 % climb   turn on the handbrake: up down');
for (const id of CAR_IDS) {
  const to80 = g => {
    const b = new Body(specOf(id, {}));
    let t = 0;
    while (b.u < 22.2 && t < 60) (b.step(1 / 60, key({ gas: 1 }), env(g)), (t += 1 / 60));
    return t;
  };
  const T = [-0.08, 0, 0.08].map(to80);
  ok(T[0] < T[1] - 0.05 && T[1] < T[2] - 0.05 && T[2] < 25, `${id} times ${T}`);
  const coast = g => {
    const b = new Body(specOf(id, {}));
    b.place(0, 0, 16.7);
    return run(b, 20, key(), env(g)).u * 3.6;
  };
  const C = [coast(-0.085), coast(0.085)];
  ok(C[0] > 55 && C[1] === 0, `${id} coasts ${C}`);
  // flat out up a long steep hill: once it has settled, no gear changes at all
  const h = new Body(specOf(id, {}));
  let shifts = 0;
  run(h, 60, key({ gas: 1 }), env(0.09), (b, t) => t > 45 && b.shifted && shifts++);
  // and at every part of the throttle
  for (let gas = 0.2; gas < 1; gas += 0.1) {
    const q = new Body(specOf(id, {}));
    q.place(0, 0, 15);
    let n = 0;
    run(q, 60, key({ gas }), env(0.09), (b, t) => t > 45 && b.shifted && n++);
    shifts = Math.max(shifts, n);
  }
  ok(shifts < 2, `${id} hunts: ${shifts} changes in 15 s`);
  // parked: handbrake, or nothing at all, nose up, down and across
  for (const psi of [0, Math.PI, 1.5, 0.8])
    for (const i of [key({ hand: 1 }), key()]) {
      const b = new Body(specOf(id, {}));
      b.place(0, 0, 0, psi);
      run(b, 20, i, env(0.09));
      ok(Math.hypot(b.s, b.lat) < 0.02 && b.speed < 0.01, `${id} rolls ${b.s.toFixed(3)} m, heading ${psi}, ${i.hand ? 'handbrake' : 'no input'}`);
    }
  // stop on the brake going down
  const s = new Body(specOf(id, {}));
  s.place(0, 0, 22);
  let stop = null;
  run(s, 8, b => key({ brake: stop == null ? 1 : 0 }), env(-0.085), b => (stop ??= b.u < 0.05 ? b.s : null));
  ok(stop && stop < 45 && Math.abs(s.s - stop) < 0.1, `${id} stops in ${stop}`);
  // 180 degrees on the handbrake at 60 km/h, up and down
  const turn = g => {
    const b = new Body(specOf(id, {}));
    b.place(0, 0, 16.7);
    let done = 0;
    run(b, 4, (b, t) => (done || Math.abs(b.psi) > 2.6 ? key() : key({ steer: 1, hand: 1, gas: t > 0.2 ? 0.6 : 0 })), env(g), (b, t) => (done ||= Math.abs(b.psi) > 2.6 ? t : 0));
    return done;
  };
  const R = [turn(0.08), turn(-0.08)];
  ok(R.every(t => t > 0.5 && t < 2.6), `${id} turns ${R}`);
  console.log(id.padEnd(9), T.map(t => t.toFixed(1).padStart(5)).join(' '), ' '.repeat(8), C.map(v => v.toFixed(0).padStart(4)).join(' '), ' '.repeat(12), shifts, ' '.repeat(12), R.map(t => t.toFixed(2)).join(' '));
}
console.log(bad ? `${bad} FAILED` : 'hills ok');
process.exit(bad ? 1 : 0);
