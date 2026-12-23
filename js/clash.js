// Rivals against traffic and against each other. Both keep to the road and are seldom far from straight, so boxes along the road will do;
// the player's own collisions are worked out properly in crash.js.
import { clamp } from './kit.js';

/**
 * Two cars, a and b: {v along the road, vl across it, mass}. ds, dl: from a to b. long, wide: their lengths and widths, halves added.
 * Changes v and vl. Returns null, or {hit: closing speed, a, b: how far each must move [along, across], side: which way a is turned}.
 */
export function knock(a, b, ds, dl, long, wide) {
  const ox = long - Math.abs(ds),
    oy = wide - 0.12 - Math.abs(dl);
  if (ox <= 0 || oy <= 0) return null;
  const total = a.mass + b.mass,
    fa = b.mass / total,
    fb = a.mass / total,
    x = ds < 0 ? -1 : 1,
    y = dl < 0 ? -1 : 1,
    rel = (a.v - b.v) * x; // + = closing
  if (oy > 0.35 && ox < 0.4 + Math.abs(a.v - b.v) * 0.05) {
    // nose to tail, or head-on
    const hit = Math.max(0, rel),
      sq = clamp(oy / wide, 0.35, 1), // a corner only: part of the blow, and more of a turn
      j = 1.15 * hit * sq;
    a.v -= j * fa * x;
    b.v += j * fb * x;
    a.vl -= y * hit * 0.1 * fa * (1.3 - sq);
    b.vl += y * hit * 0.1 * fb * (1.3 - sq);
    return { hit: hit * sq, a: [-ox * fa * x, 0], b: [ox * fb * x, 0], side: -y };
  }
  // door to door
  const push = Math.max(0, (a.vl - b.vl) * y),
    rub = clamp((b.v - a.v) * 0.04, -0.4, 0.4);
  a.vl -= (push * 1.2 + 0.3) * fa * y;
  b.vl += (push * 1.2 + 0.3) * fb * y;
  a.v += rub * fa;
  b.v -= rub * fb;
  return { hit: push, a: [0, -oy * fa * y], b: [0, oy * fb * y], side: -y };
}

/** After a blow: how long before the driver has hold of the car again, and which way it slews */
export function hurt(r, hit, side) {
  if (hit < 2.5) return;
  r.stun = Math.max(r.stun || 0, clamp(hit * 0.07, 0.3, 1.8));
  r.slew = clamp(side * hit * 0.05, -1.1, 1.1);
  r.sore = 5; // traffic leaves room for a while
}
