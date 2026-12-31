// How bodies move on their springs (js/sway.js), Node only, some seconds: node tools/sway.mjs     exits with 1
// One line for each car: how far it leans, dives and squats, how long until it is still, and what race suspension makes of it.
// Then: the same swing at 20 to 144 steps a second, no wing on a tyre and no body on the road whatever happens, soft and stiff cars apart,
// a landing, a change of gear, a tape put back, everybody else's cheap springs, no chance number drawn.
import { RECORDS, recordOf } from '../js/carlist.js';
import { specOf } from '../js/career.js';
import { apply } from '../js/setup.js';
import { shapeFor } from '../js/fleet.js';
import { Body, Nod, KEPT, tune, clear, short, hang } from '../js/sway.js';
let bad = 0;
const ok = (yes, what) => yes || (bad++, console.log('FAILED ' + what)),
  DEG = 180 / Math.PI,
  f = (x, n = 1, w = 5) => x.toFixed(n).padStart(w);
/** A car as the game hands it to tune() */
const car = (id, ride = 0, set) => {
  const spec = specOf(id, { suspension: ride });
  apply(id, spec, set);
  return tune({ id, ride, drop: Math.min([0, 0.012, 0.024, 0.035, 0.035][ride], 0.031), mass: spec.mass, setup: spec.setup, power: spec.power, ...shapeFor(id) });
};
const still = { ax: 0, u: 0, w: 0, r: 0, s: 0, along: 0, gear: 1, rpm: 900, climb: 0, air: 0, rough: 0 };
/** Drive a body for some seconds. at(t): what differs from standing still. Returns every step */
const drive = (T, sec, at, hz = 60, watch) => {
  const b = new Body();
  b.T = T;
  const rows = [];
  for (let k = 0; k <= Math.round(sec * hz); k++) {
    b.step({ ...still, ...at(k / hz) }, 1 / hz);
    rows.push([k / hz, b.pitch, b.roll, b.heave]);
    watch?.(b);
  }
  return rows;
};
const peak = (rows, i) => rows.reduce((m, r) => (Math.abs(r[i]) > Math.abs(m) ? r[i] : m), 0);
const brake = t => ({ u: 30, gear: 4, ax: t < 1.6 ? -9.5 : 0 }),
  gas = t => ({ u: 20, gear: 2, ax: t < 1.6 ? 5 : 0 }),
  bend = t => ({ u: 25, gear: 3, r: t < 2 ? 9 / 25 : 0 });
/** Seconds after `from` until it stays within a tenth of the most it did */
const settles = (rows, i, from) => {
  const most = Math.abs(peak(rows, i)) / 10;
  let last = from;
  for (const r of rows) if (r[0] > from && Math.abs(r[i]) > most) last = r[0];
  return last - from;
};
const wing = (T, [, p, q, h]) => Math.max(T.zf * p, T.zr * p) + Math.abs(q) * T.x - h - T.gap;

console.log('car          lean  dive squat   still    | with race coilovers      (degrees at 9, 9.5 and 5 m/s2, seconds; gap of the arch in mm)');
const table = {};
for (const { id } of RECORDS) {
  const row = [0, 3].map(ride => {
    const T = car(id, ride),
      B = drive(T, 5, bend),
      N = drive(T, 5, brake),
      A = drive(T, 5, gas);
    for (const rows of [B, N, A]) for (const r of rows) ok(wing(T, r) < 0.004, `${id}: a wing ${(wing(T, r) * 1000).toFixed(0)} mm down on its tyre`);
    return { lean: peak(B, 2) * DEG, dive: -peak(N, 1) * DEG, squat: peak(A, 1) * DEG, t: settles(B, 2, 2), T };
  });
  table[id] = row;
  const [a, b] = row,
    show = r => `${f(r.lean)} ${f(r.dive)} ${f(r.squat)}  ${f(r.t, 2)} s`;
  console.log(`${id.padEnd(10)} ${show(a)}   | ${show(b)}   ${f((a.T.gap - 0.012) * 1000, 0, 3)}`);
  ok(a.lean > b.lean * 1.35 && a.dive > b.dive * 1.3, `${id}: race coilovers hold it flat`);
  ok(a.t > b.t * 1.5, `${id}: and still sooner`);
  ok(a.lean > 0.6 && a.lean < 6.5 && a.dive > 0.4 && a.dive < 4.5 && a.t < 3, `${id}: within reason`);
}
const [soft, stiff] = [
  ['royale', 'hakobi', 'yadokari', 'stallion', 'miyabi'],
  ['gekko', 'tengu', 'tempesta', 'shinkiro'],
].map(l => l.map(id => table[id][0]));
ok(Math.min(...soft.map(r => r.lean)) > 1.6 * Math.max(...stiff.map(r => r.lean)), 'the softest cars lean well over the stiffest');
ok(Math.min(...soft.map(r => r.dive)) > 1.3 * Math.max(...stiff.map(r => r.dive)), 'and dive further');

// the setup sheet
const T0 = car('suisei'),
  lean = T => peak(drive(T, 3, bend), 2);
ok(lean(car('suisei', 0, { springF: 150, springR: 150 })) < 0.85 * lean(T0), 'stiffer springs lean less');
ok(lean(car('suisei', 0, { arbF: 10, arbR: 10 })) < 0.85 * lean(T0), 'thicker roll bars lean less');
ok(Math.abs(peak(drive(car('suisei', 0, { springF: 150 }), 2, brake), 1)) < 0.93 * Math.abs(peak(drive(T0, 2, brake), 1)), 'stiff front springs dive less');

// the same at any number of steps a second
let worst = 0;
for (const id of ['royale', 'hakobi', 'tengu'])
  for (const ride of [0, 3]) {
    const T = car(id, ride),
      way = t => ({ u: 25, gear: 3, ax: -8 * Math.sin(t * 2.5), r: 0.3 * Math.sin(t * 1.7) }), // no jumps: those begin a step apart by themselves
      fine = drive(T, 5, way, 720);
    for (const hz of [20, 30, 60, 144])
      for (const [t, ...v] of drive(T, 5, way, hz)) {
        const at = fine[Math.min(fine.length - 1, Math.round(t * 720))];
        v.forEach((x, i) => (worst = Math.max(worst, Math.abs(x - at[i + 1]))));
      }
  }
console.log(`20, 30, 60 and 144 steps a second against 720: never further apart than ${(worst * DEG).toFixed(2)} degrees (or ${(worst * 100).toFixed(1)} cm)`);
ok(worst < 0.03, 'the same swing at any rate');

// a crest, the air and down again
const jump = t => ({ u: 50, along: 50, gear: 4, s: t * 50, rough: 1, climb: t < 1 ? 2 : -3, air: t > 1 && t < 2 ? 4 * (t - 1) * (2 - t) : 0 }),
  down = drive(car('hakobi'), 4, jump),
  low = Math.min(...down.filter(r => r[0] > 2).map(r => r[3])),
  again = Math.max(...down.filter(r => r[0] > 2.1).map(r => r[3]));
console.log(`a Hakobi off a crest: ${(low * 100).toFixed(1)} cm into its springs as it lands, ${(again * 100).toFixed(1)} cm up again`);
ok(low < -0.025 && again > 0.012, 'it sinks as it lands and comes up again');
ok(hang(0) === 0 && hang(0.02) === 0.02 && hang(3) === 0.05 && hang(undefined) === 0, 'wheels hang before they leave the road');
const shift = drive(car('tsubame'), 1.5, t => ({ u: 20, gear: t > 0.5 ? 3 : 2 }));
ok(Math.min(...shift.map(r => r[1])) * DEG < -0.15, 'a nod at a change of gear');

// anything at all: never a number that is none, no wing on a tyre, no nose on the road
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1,
  was = Math.random;
let drawn = 0;
Math.random = () => (drawn++, was());
let nose = 9;
for (const { id } of RECORDS)
  for (const ride of [0, 4]) {
    const T = car(id, ride),
      front = recordOf(id).hull[0] / 2 + 0.05;
    let v = {};
    drive(
      T,
      12,
      t => {
        if (rnd() > 0.93)
          v = { ax: rnd() * 60, u: rnd() * 90, w: rnd() * 20, r: rnd() * 4, s: rnd() * 4000, along: rnd() * 90, gear: (rnd() * 6) | 0, rpm: 4000 + rnd() * 4000, climb: rnd() * 12, air: Math.max(0, rnd() * 3), rough: 1.2, joint: 30, joints: 0, rail: 0, hit: rnd() > 0.8 ? { v: 20, side: Math.sign(rnd()) } : null };
        return v;
      },
      [20, 60, 144][(t => t % 3)(id.length + ride)],
      b => {
        ok([b.pitch, b.roll, b.heave].every(Number.isFinite), `${id}: a number`);
        ok(b.heave > 0.08 || wing(T, [0, b.pitch, b.roll, b.heave]) < 0.004, `${id}: a wing on its tyre in a crash`);
        nose = Math.min(nose, 0.17 + b.heave + front * b.pitch);
      },
    );
  }
console.log(`thrown about at random the lowest bumper stays ${(nose * 100).toFixed(0)} cm off the road`);
ok(nose > 0.02, 'no bumper in the road');

// a tape put back goes on the same way
{
  const T = car('royale'),
    a = new Body(),
    b = new Body(),
    at = t => ({ ...still, u: 25, along: 25, s: t * 25, rough: 1, gear: 3 + ((t / 2) | 0), r: Math.sin(t), ax: 5 * Math.cos(t * 2) });
  a.T = b.T = T;
  for (let t = 0; t < 3; t += 1 / 60) a.step(at(t), 1 / 60);
  for (const k of KEPT) b[k] = a[k];
  for (let t = 3; t < 6; t += 1 / 60) (a.step(at(t), 1 / 60), b.step(at(t), 1 / 60));
  ok(a.pitch === b.pitch && a.roll === b.roll && a.heave === b.heave, 'a rewind goes on the same way');
  ok(KEPT.every(k => typeof a[k] === 'number'), 'only numbers on the tape');
}
// everybody else: seen from outside only, and quiet when put somewhere else
for (const [what, T] of [['a saloon', short(4.6)], ['a bus', short(11)], ['a rival', car('raiden', 2)]]) {
  const n = new Nod(T),
    out = {};
  let x = 0,
    z = 0,
    a = 0,
    v = 18,
    lean = 0,
    dive = 0;
  for (let k = 0; k < 480; k++) {
    const t = k / 60,
      r = t > 2 && t < 4 ? 5 / v : 0;
    if (t > 6) v = Math.max(0, v - 7 / 60);
    a += r / 60;
    x += (Math.sin(a) * v) / 60;
    z -= (Math.cos(a) * v) / 60;
    n.step(x, z, a, z, 1 / 60, out);
    if (t < 5) lean = Math.max(lean, out.roll);
    else dive = Math.min(dive, out.pitch);
  }
  console.log(`${what} beside you: leans ${f(lean * DEG)}, dives ${f(-dive * DEG)} degrees`);
  ok(lean > 0.006 && dive < -0.006, `${what} moves`);
  n.step(x + 500, z, a + 2, 0, 1 / 60, out);
  ok(out.roll === 0 && out.pitch === 0, `${what} put somewhere else stands level`);
}
ok(!drawn, 'no chance number is drawn');
ok(clear(T0, 0, 0, 0) < 1e-4, 'nothing to lift, nothing lifted');
console.log(bad ? `${bad} failed` : 'ok');
process.exit(bad ? 1 : 0);
