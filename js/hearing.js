// What the driver hears of a sound downtown: how loud and from which side. Pure maths on the street grid, so Node can
// test it. Places are metres on the plan of net.js (x east, z south, the same as the scene downtown), heading 0 is north.
// Sound goes two ways, straight through the air past the buildings and along the streets round the corners, and the
// louder of the two is what arrives, from the side that way comes from.
import { JUNCTIONS } from './net.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sorted = k => [...new Set(JUNCTIONS.map(j => j[k]))].sort((a, b) => a - b);
/** The avenues' x, west to east, and the streets' z, north to south */
export const XS = sorted('x'),
  ZS = sorted('z');
export const AVES = ['hakusan', 'hibiya', 'chuo', 'showa'],
  STRS = ['kuramae', 'yasukuni', 'harumi', 'sotobori'];

const OPEN = 12.4, // from a road's centre to the building fronts
  NEAR = 12, // full loudness inside this
  REACH = 900, // and nothing beyond this
  MUFFLE = 0.6, // share of the air's loudness that buildings in the way take
  ROUND = 0.88, // what is left of it after coming round corners
  WALLED = 50; // metres of building in the way that block as much as any amount

/** Loudness by distance alone, 1 close by, 0 out of reach */
export const falloff = d => clamp(1 - Math.log(Math.max(d, NEAR) / NEAR) / Math.log(REACH / NEAR), 0, 1);

/** The street a place is on: {axis: 0 avenue (runs north) | 1 street, k, u: along it, off: from its centre} */
export function snap(x, z, road) {
  let axis = AVES.indexOf(road) >= 0 ? 0 : STRS.indexOf(road) >= 0 ? 1 : -1,
    k = axis === 0 ? AVES.indexOf(road) : STRS.indexOf(road);
  if (axis < 0) {
    let best = Infinity;
    XS.forEach((v, i) => Math.abs(x - v) < best && ((best = Math.abs(x - v)), (axis = 0), (k = i)));
    ZS.forEach((v, i) => Math.abs(z - v) < best && ((best = Math.abs(z - v)), (axis = 1), (k = i)));
  }
  return { axis, k, u: axis ? x : z, off: axis ? Math.abs(z - ZS[k]) : Math.abs(x - XS[k]) };
}

/** The crossings on a street: {u along it, x, z} */
const nodesOf = a =>
  a.axis ? XS.map(x => ({ u: x, x, z: ZS[a.k] })) : ZS.map(z => ({ u: z, x: XS[a.k], z }));

/** The shortest way along the streets from one snapped place to another: {d, via: corners in order, then the far place} */
export function along(a, A, b, B) {
  if (a.axis === b.axis && a.k === b.k) return { d: Math.abs(a.u - b.u), via: [B] };
  let best = { d: Infinity, via: [B] };
  for (const p of nodesOf(a))
    for (const q of nodesOf(b)) {
      const d = Math.abs(a.u - p.u) + Math.abs(p.x - q.x) + Math.abs(p.z - q.z) + Math.abs(q.u - b.u);
      // of equal ways, the one whose first corner is nearest
      if (d < best.d - 0.01 || (d < best.d + 0.01 && Math.abs(a.u - p.u) < best.first)) {
        // between two corners the way goes along one street and then the other; which comes first hardly matters to the ear
        const via = [p];
        if (p.x !== q.x && p.z !== q.z) via.push(a.axis ? { x: p.x, z: q.z } : { x: q.x, z: p.z });
        via.push(q, B);
        best = { d, via, first: Math.abs(a.u - p.u) };
      }
    }
  return best;
}

/** How much of the straight line between two places runs through buildings, 0 open to 1 walled off */
export function walls(A, B) {
  const dx = B.x - A.x,
    dz = B.z - A.z,
    len = Math.hypot(dx, dz),
    n = Math.ceil(len / 4);
  let blocked = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      x = A.x + dx * t,
      z = A.z + dz * t;
    if (XS.every(v => Math.abs(x - v) > OPEN) && ZS.every(v => Math.abs(z - v) > OPEN)) blocked += len / n;
  }
  return clamp(blocked / WALLED, 0, 1);
}

/**
 * me: {x, z, h: heading, road}; it: {x, z}. Returns
 * level 0 to 1, d the distance through the air, road the distance by street, walls 0 to 1, round: it arrives by the streets,
 * from: where it seems to come from, angle: from straight ahead, to the right, -PI to PI, pan -1 left to 1 right.
 */
export function hear(me, it) {
  const d = Math.hypot(it.x - me.x, it.z - me.z),
    way = along(snap(me.x, me.z, me.road), me, snap(it.x, it.z), { x: it.x, z: it.z }),
    w = walls(me, it),
    air = falloff(d) * (1 - MUFFLE * w),
    by = falloff(Math.max(way.d, d)) * (way.d > d + 6 ? ROUND : 1),
    round = by > air,
    level = Math.max(air, by);
  // the next point of the way that is not where the car already is
  const from = round ? way.via.find(p => Math.hypot(p.x - me.x, p.z - me.z) > 10) || it : it,
    dx = from.x - me.x,
    dz = from.z - me.z,
    ahead = dx * Math.sin(me.h) - dz * Math.cos(me.h),
    right = dx * Math.cos(me.h) + dz * Math.sin(me.h),
    angle = Math.atan2(right, ahead);
  return { level, d, road: way.d, walls: w, round, from, angle, pan: Math.sin(angle) };
}

/** The glow of Show sounds: how strong, and where on the edge of the screen, x and y from 0 to 1 */
export function glow(h) {
  if (!h || !(h.level > 0.02)) return { a: 0, x: 0.5, y: 0 };
  const sx = Math.sin(h.angle),
    sy = -Math.cos(h.angle),
    k = 0.5 / Math.max(Math.abs(sx), Math.abs(sy));
  return { a: clamp(0.1 + 0.85 * h.level, 0, 0.95), x: 0.5 + sx * k, y: 0.5 + sy * k };
}
