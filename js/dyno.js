// The dyno's figures (Night Owl Tuning). Data only, no DOM (tools/dyno.mjs). The times are not worked out from a formula: the car is
// run in a straight line through the same Body.step it is driven with (js/drive.js), gears, turbo lag and tyres and all. The curve
// is Body.pull, the force the engine puts on the road, at full boost.
import { Body } from './drive.js';

const HP = 1.341 / 1000; // watts to horsepower, as the dealer counts them
export const STEP = 1 / 60; // the frame the game is meant to run at: shifts are counted in whole frames

/** Power and torque against revs, at the wheels: [{rpm, hp, nm}], and where each peaks */
export function curve(spec, n = 56) {
  const b = new Body(spec),
    top = spec.gears[spec.gears.length - 1],
    pts = [];
  b.gear = spec.gears.length;
  for (let i = 0; i < n; i++) {
    const x = 0.12 + (0.88 * i) / (n - 1), // the share of the rev range, as the gearbox sees it
      v = x * top,
      watts = b.pull(v) * v,
      rpm = 950 + x * (spec.redline - 950);
    pts.push({ rpm, hp: watts * HP, nm: watts / ((rpm * Math.PI) / 30) });
  }
  const best = k => pts.reduce((a, p) => (p[k] > a[k] ? p : a));
  return { pts, hp: best('hp'), nm: best('nm'), redline: spec.redline };
}

/**
 * A run from rest, flat road, dry, no nitro, foot down. Seconds to 100 km/h, to 400 m and from 100 to 200, and the speed it settles
 * at in km/h. null: the car never gets there.
 */
export function times(spec, dt = STEP) {
  const b = new Body(spec),
    env = { curve: () => 0, half: 1e9, wet: 0, draft: 0, manual: false },
    inp = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0, up: 0, down: 0 };
  b.place(0, 0);
  let t = 0,
    s0 = 0,
    v0 = 0,
    t100 = null,
    t200 = null,
    t400 = null,
    top = 0,
    since = 0;
  /** When a value crossed a mark during the last step */
  const at = (a, z, mark) => (a < mark && z >= mark ? t - dt + (dt * (mark - a)) / (z - a) : null);
  while (t < 150 && (t400 == null || t - since < 3)) {
    s0 = b.s;
    v0 = b.u * 3.6;
    b.step(dt, inp, env);
    t += dt;
    const v = b.u * 3.6;
    t100 ??= at(v0, v, 100);
    t200 ??= at(v0, v, 200);
    t400 ??= at(s0, b.s, 400);
    if (v > top + 0.05) ((top = v), (since = t)); // still gaining
  }
  return { to100: t100, quarter: t400, from100: t100 != null && t200 != null ? t200 - t100 : null, top };
}

export const figures = spec => ({ ...curve(spec), ...times(spec) });

/** The four times as they are printed: [label, key, unit, digits] */
export const ROWS = [
  ['0 to 100 km/h', 'to100', 's', 2],
  ['0 to 400 m', 'quarter', 's', 2],
  ['100 to 200 km/h', 'from100', 's', 2],
  ['Top speed', 'top', 'km/h', 0],
];
