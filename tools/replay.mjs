#!/usr/bin/env node
// Film replays without the game (exits with 1): which moments are chosen, how long the film is, where the shots begin and
// end, the float tape's accuracy and memory, and the test for a camera inside a car. The game itself: tools/page/replay.js.
import { Tape } from '../js/rewind.js';
import { RATE, LIMIT, HEAD, CAR } from '../js/replay.js';
import { moments, cut, filmLength, inside, SHOTS, SUITS, INSIDE, LEAST, MOST } from '../js/director.js';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};

/** A made-up race: north along -z at 30 m/s after 3.6 s on the grid. o: {sec, slide: when, pass: when, air: [from, to]} */
function race({ sec, slide, pass, air }) {
  const rows = [];
  for (let k = 0; k <= sec * RATE; k++) {
    const t = k / RATE,
      go = t > 3.6,
      z = -30 * Math.max(0, t - 3.6);
    rows.push({
      t,
      go: go ? 1 : 0,
      done: t > sec - 1.9 ? 1 : 0,
      v: go ? 30 : 0,
      slide: slide && Math.abs(t - slide) < 0.6 ? 0.7 : 0.01,
      air: !!air && t >= air[0] && t <= air[1],
      me: { x: 0, z, qx: 0, qy: 0, qz: 0, qw: 1, wid: 1.8 },
      // one car at the side that is overtaken at `pass`
      cars: pass ? [{ on: 1, x: 2.6, z: z - (pass - t) * 8, wid: 1.8 }] : [],
    });
  }
  return rows;
}

for (const [name, o] of [
  ['three minutes', { sec: 180, slide: 71, pass: 122.05 }],
  ['a minute', { sec: 62, slide: 20, pass: 40.05 }],
  ['a jump', { sec: 14, air: [8, 9.4] }],
  ['a drag race', { sec: 17, pass: 9.05 }],
  ['ten seconds', { sec: 10 }],
]) {
  const rows = race(o),
    m = moments(rows),
    shots = cut(rows, m, 2),
    len = filmLength(shots),
    shown = x => shots.some(s => x >= s.t0 - 0.11 && x <= s.t1 + 0.11);
  ok(len >= LEAST - 1 && len <= MOST, `${name}: a film of ${len.toFixed(1)} s in ${shots.length} shots`);
  ok(shown(m.finish) && (!o.slide || shown(o.slide)) && (!o.pass || shown(o.pass)), '  the finish, the slide and the pass are in it');
  ok(!o.slide === (m.slide === null) && !o.pass === (m.pass === null), '  and are found only when they happened');
  if (o.air)
    ok(
      shown(o.air[0]) && shown(o.air[1]) && shots.some(s => s.tag === 'jump' && s.rate < 1),
      '  the jump from take-off to landing, the flight slowly',
    );
  const long = shots.filter(s => (s.t1 - s.t0) / s.rate > 6.01);
  ok(!long.length && shots.every(s => s.t1 > s.t0 && s.t0 >= 0 && s.t1 <= o.sec + 1e-9), '  no shot over six seconds or off the tape');
  const first = shots.filter(s => !s.again);
  ok(
    first.every((s, i) => !i || s.t0 >= first[i - 1].t1 - 1e-6),
    '  the race runs forwards, then moments are shown again',
  );
}
for (const [tag, list] of Object.entries(SUITS))
  ok(
    list.every(id => SHOTS[id] || INSIDE.includes(id)),
    `every angle for '${tag}' exists`,
  );

// ---- the tape in floats: within 5 cm over a district, and about 2 MB for three minutes of a full road
const cars = 18,
  o = { x: 0, z: 0 },
  list = r => {
    r.num(o, 'di');
    r.num(o, 'di');
    r.pos(o, 'x');
    r.pos(o, 'z');
  },
  tape = new Tape(LIMIT * RATE, HEAD + CAR * cars, Float32Array),
  mb = (tape.data.byteLength + tape.kinds.byteLength + tape.mix.byteLength + tape.times.byteLength) / 1e6;
ok(mb < 2.6, `three minutes with ${cars} cars: ${mb.toFixed(2)} MB`);
o.di = 0;
const at = t => ({ x: 1234.567 + 60 * t, z: -4000.123 + 13 * t });
for (let k = 0; k < 2000; k++) {
  Object.assign(o, at(k / RATE));
  tape.keep(k / RATE, list);
}
ok(tape.n === LIMIT * RATE && Math.abs(tape.time(0) - 20) < 1e-9, 'longer than three minutes: the newest are kept');
let worst = 0;
for (let t = 21; t < 199; t += 0.0137) {
  tape.show(t, list);
  const w = at(t);
  worst = Math.max(worst, Math.hypot(o.x - w.x, o.z - w.z));
}
ok(worst < 0.05, `a place read back is within ${(worst * 1000).toFixed(2)} mm`);

// ---- inside a car
const car = { x: 10, y: 0, z: 5, qx: 0, qy: Math.SQRT1_2, qz: 0, qw: Math.SQRT1_2, len: 8, wid: 2.4 };
ok(inside({ x: 13.5, y: 1, z: 5 }, car) && !inside({ x: 10, y: 1, z: 8.5 }, car), 'a turned truck: along it is inside, beside it not');
ok(!inside({ x: 10, y: 4.5, z: 5 }, car), 'over its roof is not');

console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
