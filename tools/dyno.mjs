// node tools/dyno.mjs : the dyno's figures against the car driven in a straight line, for the seven cars and three tuned ones, at the
// frame lengths a game may have. Within 1 percent, or it exits with 1. The curve is checked against the force the car pulls with.
import { resolve } from 'path';
const here = new URL('..', import.meta.url).pathname,
  load = f => import(resolve(here, 'js', f)),
  { Body } = await load('drive.js'),
  { Career, CAR_IDS, ALL3, specOf } = await load('career.js'),
  { figures, ROWS } = await load('dyno.js');
let bad = 0,
  worst = 0,
  slowest = 0;
const ok = (x, m) => x || (bad++, console.log('WRONG ' + m));

/** Drive it: the road of the campaign, in our lane, a key held down, for as long as it takes */
function drive(spec, dt) {
  const b = new Body(spec),
    env = { curve: () => 0, half: 7.6, wet: 0, draft: 0, manual: false },
    held = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 },
    out = { to100: null, quarter: null, from100: null, top: 0 };
  b.place(0, -2.1);
  let t200 = null;
  for (let n = 1; n * dt <= 120; n++) {
    const s0 = b.s,
      v0 = b.u * 3.6;
    b.step(dt, held, env);
    const t = n * dt,
      v = b.u * 3.6,
      cross = (a, z, m) => t - (dt * (z - m)) / (z - a); // the moment within the frame, or a short time is off by a frame
    if (out.to100 == null && v >= 100) out.to100 = cross(v0, v, 100);
    if (t200 == null && v >= 200) t200 = cross(v0, v, 200);
    if (out.quarter == null && b.s >= 400) out.quarter = cross(s0, b.s, 400);
    if (t > 115) out.top = Math.max(out.top, v);
  }
  if (out.to100 != null && t200 != null) out.from100 = t200 - out.to100;
  ok(Math.abs(b.lat + 2.1) < 0.01, 'it drove straight');
  return out;
}

const tuned = (id, parts, setup) => {
  const c = new Career({ cash: 0, cars: { [id]: { parts, setup } }, current: id });
  return c.spec(id);
};
const cars = [
  ...CAR_IDS.map(id => [id, specOf(id, {})]),
  ['momo, everything', tuned('momo', ALL3)],
  ['tsubame, engine and gearbox', tuned('tsubame', { engine: 3, turbo: 2, gearbox: 3, weight: 1 }, { final: 1.1, rear: 0.9 })],
  ['raiden, class X', tuned('raiden', { ...Object.fromEntries(Object.keys(ALL3).map(p => [p, 4])), swap: 1 })],
];
const show = (v, d) => (v == null ? '  --  ' : v.toFixed(d).padStart(6));
console.log('car'.padEnd(30) + 'peak hp    Nm  ' + ROWS.map(r => r[0].padStart(17)).join(''));
for (const [name, spec] of cars) {
  const f = figures(spec);
  console.log(name.padEnd(30) + `${show(f.hp.hp, 0)} ${show(f.nm.nm, 0)}  ` + ROWS.map(r => show(f[r[1]], r[3]).padStart(17)).join(''));
  // at 30 frames a gear change is rounded to the longer frame, so the game itself is a little slower: shown, not judged
  const slow = drive(spec, 1 / 30);
  for (const [, key] of ROWS) if (f[key] != null && slow[key] != null) slowest = Math.max(slowest, Math.abs(f[key] - slow[key]) / slow[key]);
  for (const [hz, dt] of [
    [60, 1 / 60],
    [120, 1 / 120],
    [144, 1 / 144],
  ]) {
    const d = drive(spec, dt);
    for (const [label, key] of ROWS) {
      ok((f[key] == null) === (d[key] == null), `${name}, ${label}: one of dyno and road never gets there (${f[key]}, ${d[key]})`);
      if (f[key] == null || d[key] == null) continue;
      const off = Math.abs(f[key] - d[key]) / d[key];
      worst = Math.max(worst, off);
      ok(off <= 0.01, `${name}, ${label} at ${hz} frames: dyno ${f[key].toFixed(3)}, driven ${d[key].toFixed(3)}`);
    }
  }
  // every point of the curve is the pull of the car in its top gear
  const b = new Body(spec);
  b.gear = spec.gears.length;
  for (const p of f.pts) {
    const v = ((p.rpm - 950) / (spec.redline - 950)) * spec.gears.at(-1);
    ok(Math.abs((b.pull(v) * v * 1.341) / 1000 - p.hp) < 0.01 * p.hp + 0.01, `${name}: curve at ${p.rpm.toFixed(0)} rpm`);
    ok(Math.abs((p.nm * p.rpm * Math.PI) / 30 - (p.hp / 1.341) * 1000) < 1, `${name}: torque and power agree`);
  }
}
console.log(`on a machine at 30 frames a second the car is up to ${(slowest * 100).toFixed(1)} percent off these`);
console.log(bad ? `${bad} WRONG` : `dyno: all right, the furthest off by ${(worst * 100).toFixed(2)} percent`);
process.exit(bad ? 1 : 0);
