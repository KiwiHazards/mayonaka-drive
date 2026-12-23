// [N=4000] node tools/mouth.mjs : in and out of the mouth of Hoshimi Parking (js/garageroad.js `mouth`, js/garagedoor.js) at every speed and
// angle, at 60, 30 and 15 steps a second, with the wheel and the pedals held at random. No corner of the car may be outside the shape and none
// of the shape's corners inside the car, no NaN, and at the change from one road to the other the place in the city, the heading and the speed
// have to be the same before and after. Exits with 1 otherwise.
import { Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import { ROAD, DOWN } from '../js/net.js';
import { Door } from '../js/garagedoor.js';
import * as G from '../js/garageroad.js';
let seed = +process.env.SEED || 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  N = +process.env.N || 4000,
  { cos, sin, abs, max, hypot } = Math;
const S = { di: DOWN, road: G.DOOR.road },
  camp = {
    body: null,
    mode: 'roam',
    battle: { on: false },
    passed: {},
    marks() {},
    E: { S, rig: { turn() {} }, roll: (di, road) => ((S.di = di), (S.road = road)) },
  },
  door = new Door(camp);
let bad = 0,
  outside = 0,
  deepest = 0,
  steps = 0,
  hands = 0,
  jump = 0,
  twist = 0,
  slow = 0,
  goneIn = 0,
  goneOut = 0,
  stuck = 0;
const where = [];
const world = b => {
  const path = S.di === DOWN ? ROAD[S.road].path : G.path,
    p = path.pos(b.s, b.lat, 0),
    a = path.at(b.s).a + b.psi;
  return [p.x, p.z, sin(a), cos(a)];
};
/** How far a point is outside the shape. p into the block, q along the street */
function out(p, q) {
  q = abs(q);
  if (p < -7 - 7.75) return -14.75 - p;
  if (p <= G.KERB) return 0;
  if (p >= G.FACE) return max(0, q - G.half(p, 1));
  const k = (p - G.KERB) / (G.FACE - G.KERB);
  return max(0, Math.min(p - G.KERB, (q - G.WAY - G.SPLAY * (1 - k)) * 0.84));
}
function watch(b, note) {
  if (![b.s, b.lat, b.u, b.w, b.r, b.psi].every(Number.isFinite)) return bad++;
  const inside = S.di !== DOWN,
    psi = inside ? b.psi : b.psi + Math.PI / 2,
    p0 = inside ? b.s : -7 - b.lat,
    q0 = inside ? b.lat : b.s - G.DOOR.s,
    c = cos(psi),
    n = sin(psi),
    fore = b.length / 2 + b.off,
    aft = fore - b.length;
  let deep = 0;
  for (const z of [fore, aft]) for (const x of [-b.width / 2, b.width / 2]) deep = max(deep, out(p0 + z * c - x * n, q0 + z * n + x * c));
  for (const [p, q] of [
    [G.KERB, G.WAY + G.SPLAY],
    [G.FACE, G.WAY],
  ])
    for (const y of [-1, 1]) {
      const dp = p - p0,
        dq = q * y - q0,
        z = dp * c + dq * n,
        x = dq * c - dp * n;
      deep = max(deep, Math.min(fore - z, z - aft, b.width / 2 - abs(x)));
    }
  deepest = max(deepest, deep);
  if (deep > 0.12) (outside++, where.length < 12 && where.push(`${note} p ${p0.toFixed(2)} q ${q0.toFixed(2)} psi ${psi.toFixed(2)} by ${deep.toFixed(2)}`));
}
const CARS = ['tsubame', 'royale', 'gekko', 'raiden'].map(id => specOf(id, {}));
for (let i = 0; i < N; i++) {
  const b = (camp.body = new Body(CARS[i % CARS.length])),
    from = i % 3, // from the street at the mouth, from inside, along the street past it
    v = rnd() < 0.25 ? 50 + rnd() * 28 : 2 + rnd() * 30;
  S.di = from === 1 ? G.GARAGE : DOWN;
  S.road = from === 1 ? 'garage' : G.DOOR.road;
  if (from === 1) b.place(16 + rnd() * 14, (rnd() - 0.5) * 6, v, Math.PI + (rnd() - 0.5) * 1.4);
  else {
    // aimed at somewhere in the mouth
    const q = (rnd() < 0.5 ? -1 : 1) * rnd() * 34,
      lat = -4 + rnd() * 9,
      to = Math.atan2(-14 - lat, (rnd() - 0.5) * 12 - q);
    b.place(G.DOOR.s + q, lat, v, from ? (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 1.2 : to + (rnd() - 0.5) * 0.5);
  }
  const dt = [1 / 60, 1 / 30, 1 / 15][(i / 3) % 3 | 0],
    inp = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0, up: 0, down: 0 },
    env = { half: 1e9, curve: () => 0, wet: 0, slope: 0, flow: 0 };
  let first = true,
    was = S.di;
  for (let t = 0; t < 4; t += dt) {
    if (rnd() < 0.1) Object.assign(inp, { steer: ((rnd() * 3) | 0) - 1, gas: rnd() < 0.8 ? 1 : 0, brake: rnd() < 0.15 ? 1 : 0, hand: rnd() < 0.25 ? 1 : 0 });
    if (S.di === DOWN ? abs(b.s - G.DOOR.s) > G.NEAR - 1 : b.s > 30) break;
    const n = Math.ceil(dt / 0.006);
    for (let k = 0; k < n; k++) {
      const inside = S.di !== DOWN;
      b.step(dt / n, inp, env);
      if (door.near()) G.mouth(b, inside);
      else G.walls(b);
      const a = world(b),
        speed = hypot(b.u, b.w);
      if (door.pass()) {
        const z = world(b);
        hands++;
        jump = max(jump, hypot(a[0] - z[0], a[1] - z[1]));
        twist = max(twist, hypot(a[2] - z[2], a[3] - z[3]));
        slow = max(slow, abs(speed - hypot(b.u, b.w)));
        if (S.di === was) stuck++;
        was = S.di;
        S.di === DOWN ? goneOut++ : goneIn++;
      }
      steps++;
      // it was put down at random, perhaps in a wall: the first push may be a big one
      if (first) first = false;
      else watch(b, `run ${i} ${v.toFixed(0)} m/s 1/${Math.round(1 / dt)}`);
    }
  }
}
console.log(
  `mouth: ${N} runs, ${steps} steps, in ${goneIn}, out ${goneOut}; outside ${outside}, deepest ${(deepest * 100).toFixed(1)} cm, not a number ${bad}`,
);
console.log(`the ${hands} changes of road: place moved at most ${jump.toExponential(1)} m, heading ${twist.toExponential(1)}, speed ${slow.toExponential(1)}`);
for (const w of where) console.log('  ' + w);
const ok = !outside && !bad && jump < 1e-6 && twist < 1e-6 && slow === 0 && goneIn > N / 20 && goneOut > N / 20;
console.log(ok ? 'mouth ok' : 'mouth WRONG');
process.exit(ok ? 0 : 1);
