// Small repeatable manoeuvres for the physics in Node, shared by tools/setup.mjs.
import { Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import * as sheet from '../js/setup.js';

export const DT = 1 / 60,
  idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 },
  open = { curve: () => 0, half: 1e6, wet: 0, draft: 0 };
export const spec = (id, set = {}, parts = {}) => sheet.apply(id, specOf(id, parts), set);
export const body = (s, v = 0) => {
  const b = new Body(s);
  b.place(0, 0, v);
  return b;
};
/** Run for t seconds. input(time, body) gives the controls, see(body, time) watches. */
export function run(b, t, input, see, env = open) {
  for (let n = 0; n < Math.round(t / DT); n++) {
    b.step(DT, { ...idle, ...input(n * DT, b) }, env);
    see?.(b, n * DT);
  }
  return b;
}
export const hold = (v, b) => (b.u < v ? 1 : 0.35);

export const M = {
  to100(s) {
    const b = body(s);
    let t = 0;
    while (b.u < 27.8 && t < 60) (b.step(DT, { ...idle, gas: 1 }, open), (t += DT));
    return t;
  },
  top: s => run(body(s), 70, () => ({ gas: 1 })).u * 3.6,
  pull: s => run(body(s, 10), 2, () => ({ gas: 1 })).u,
  stop(s, env = open) {
    const b = body(s, 27.8);
    while (b.u > 0.5 && b.s < 500) b.step(DT, { ...idle, brake: 1 }, env);
    return b.s;
  },
  /** metres moved across while braking hard and steering */
  brakeTurn: s => run(body(s, 30), 1.2, () => ({ brake: 1, steer: 0.6 })).lat,
  /** degrees the car swings round braking with a little steer: more is more rotation */
  brakeRotate: s => (run(body(s, 30), 1, () => ({ brake: 1, steer: 0.35 })).psi * 180) / Math.PI,
  /** yaw rate a quarter second after the wheel is turned at 90 km/h */
  turnIn: s => run(body(s, 25), 0.25, () => ({ steer: 1, gas: 0.4 })).r,
  /** how far a tap of the key turns the wheel */
  tap: s => run(body(s, 25), 0.1, () => ({ steer: 1 })).steer,
  unwind: s =>
    run(body(s, 25), 0.5 + 0.06, t => ({ steer: t < 0.5 ? 1 : 0 })).steer,
  /** a steady fast corner: yaw rate, and front slip less rear slip (positive is pushing wide) */
  corner(s, v = 24, steer = 1, env = open) {
    let r = 0,
      push = 0,
      beta = 0,
      n = 0;
    run(
      body(s, v),
      3,
      (t, b) => ({ steer, gas: hold(v, b) }),
      (b, t) => {
        if (t > 1.5) ((r += b.r), (push += Math.abs(b.slipF) - Math.abs(b.slipR)), (beta += Math.abs(b.beta)), n++);
      },
      env,
    );
    return { r: r / n, push: ((push / n) * 180) / Math.PI, beta: ((beta / n) * 180) / Math.PI };
  },
  /** a handbrake entry at 72 km/h, then held on the power: mean angle and the speed left */
  slide(s, env = open, gas = 1) {
    const b = body(s, 20);
    let beta = 0,
      n = 0;
    run(
      b,
      3,
      t => ({ steer: 1, gas, hand: t < 0.45 ? 1 : 0 }),
      (b, t) => {
        if (t > 1) ((beta += Math.abs(b.beta)), n++);
      },
      env,
    );
    return { angle: ((beta / n) * 180) / Math.PI, speed: b.speed * 3.6 };
  },
  /** biggest angle after snapping off the throttle in a corner */
  lift(s) {
    let peak = 0;
    run(
      body(s, 28),
      3,
      (t, b) => ({ steer: t < 1.2 ? 0.55 : 0.8, gas: t < 1.2 ? 0.8 : 0 }),
      (b, t) => t > 1.2 && (peak = Math.max(peak, Math.abs(b.beta))),
    );
    return (peak * 180) / Math.PI;
  },
  /** angle reached from a power-on turn at low speed */
  powerOn(s) {
    let peak = 0;
    run(
      body(s, 12),
      2.5,
      () => ({ steer: 1, gas: 1 }),
      b => (peak = Math.max(peak, Math.abs(b.beta))),
    );
    return (peak * 180) / Math.PI;
  },
  /** speed out of a corner on full throttle */
  exit: s => run(body(s, 15), 2.5, () => ({ steer: 0.6, gas: 1 })).speed * 3.6,
};
