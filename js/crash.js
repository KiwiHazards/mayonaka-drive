// Car against car: the size of every body, and what happens when two of them meet. Pure arithmetic, no three.js.
// Everything is in the road's frame: s along, lat to the right, headings against the road (+ = right).
import { clamp } from './kit.js';
import { FINDS } from './finds.js';
import { rows } from './carlist.js';

/** Bodywork as drawn, without mirrors: length, width, and how far its middle is ahead of the car's origin.
 *  tools/page/hull.js measures the models and checks these. */
export const HULL = {
  ...rows('hull'), // the cars that can be bought: each in its own file (js/cars)
  shuten: [4.67, 2.1, 0],
  hannya: [4.93, 2.02, 0.08],
  kaguya: [5.39, 2.05, 0.09],
  Taxi: [4.77, 1.7, 0],
  Saloon: [5.01, 1.72, 0.01],
  'Kei van': [3.33, 1.44, 0],
  'Decorated truck': [8.84, 2.46, 0.11],
  Coupe: [4.25, 1.67, 0],
  margrave: [5.09, 1.78, 0.02],
  regent: [6.59, 1.82, 0.01],
  Patrol: [4.95, 1.72, 0.01],
  Interceptor: [4.57, 1.83, 0.02],
  'Pursuit Special': [4.71, 1.98, 0.08],
  Unmarked: [4.97, 1.74, 0.02],
  'Heavy unit': [5.1, 2.04, 0],
  'White bike': [2.22, 0.8, 0.01],
  'City bus': [10.63, 2.52, 0.03],
  // js/haulers.js
  'Night bus': [12.01, 2.52, 0.02],
  'Flatbed lorry': [8.77, 2.26, -0.06],
  Dekotora: [10.09, 2.51, 0.08],
  'Flower van': [3.36, 1.43, 0.01],
  Scooter: [1.86, 0.72, -0.02],
};
// a found car is the size of its model
for (const f of FINDS) Object.defineProperty(HULL, f.car, { value: HULL[f.model] });
/** The same for a car in traffic, as the fields it keeps. (Its len is only for keeping distance.) */
export const hull = t => {
  const [body, wid, off] = HULL[t.ty.name] || [t.len, t.ty.width || 1.75, 0];
  return { body, wid, off };
};
/** One other car, as collide() wants it: filled in again for each */
export const box = { s: 0, lat: 0, psi: 0, v: 0, vl: 0, r: 0, len: 0, wid: 0, off: 0, mass: 0 };
const { cos, sin, abs, max, min, hypot, sign, ceil } = Math,
  EDGE = 0.22, // bodies are rounded: corners that overlap by less than this slide past each other
  AX = new Float64Array(8),
  D = new Float64Array(4),
  span = [0, 0];

/** How deep two boxes are in each other along the four directions of their sides, into D. Negative: a gap. (dx, dy): from a to b. */
function depths(a, b, dx, dy) {
  let least = 1e9;
  for (let i = 0; i < 4; i++) {
    const nx = AX[i * 2],
      ny = AX[i * 2 + 1];
    D[i] = half(a, nx, ny) + half(b, nx, ny) - abs(dx * nx + dy * ny);
    least = min(least, D[i]);
  }
  return least;
}
const half = (o, nx, ny) => (abs(nx * o.c + ny * o.q) * o.len + abs(ny * o.c - nx * o.q) * o.wid) / 2;
/** The stretch of a box's outline that faces direction n, measured across it from the box's middle */
function face(o, nx, ny) {
  const f = nx * o.c + ny * o.q,
    r = ny * o.c - nx * o.q,
    // the corner that sticks out most, and its neighbour along the side that is nearest to lying flat
    x = ((f < 0 ? -1 : 1) * o.len) / 2,
    y = ((r < 0 ? -1 : 1) * o.wid) / 2,
    end = abs(f) > abs(r),
    lag = end ? abs(r) * o.wid : abs(f) * o.len,
    k = 1 - 2 * clamp(1 - lag / 0.25, 0, 1), // how much of that side is close enough to touch
    at = (x, y) => (o.c * x - o.q * y) * -ny + (o.q * x + o.c * y) * nx,
    p = at(x, y),
    q = end ? at(x, y * k) : at(x * k, y);
  span[0] = min(p, q);
  span[1] = max(p, q);
}
const A = {},
  B = {};

/**
 * The player's body against another car: pushes them apart and shares the momentum.
 * o: {s, lat, psi, v (along the road), vl, len, wid, off, mass}, changed in place, and given r, the spin it was knocked into.
 * Both have already moved this step (dt), so the way they came is searched too and nothing passes through at any speed.
 * Returns null, or {v: closing speed, side, z: where on our car}.
 */
export function collide(b, o, dt) {
  const vs = b.along(),
    vl = b.across(),
    rx = o.v - vs,
    ry = o.vl - vl,
    way = hypot(rx, ry) * dt;
  A.c = cos(b.psi);
  A.q = sin(b.psi);
  A.len = b.length;
  A.wid = b.width;
  B.c = cos(o.psi || 0);
  B.q = sin(o.psi || 0);
  B.len = o.len;
  B.wid = o.wid;
  const off = o.off || 0,
    dx = o.s + B.c * off - b.s - A.c * b.off,
    dy = o.lat + B.q * off - b.lat - A.q * b.off;
  if (hypot(dx, dy) > (A.len + A.wid + B.len + B.wid) / 2 + way) return null;
  AX[0] = A.c;
  AX[1] = A.q;
  AX[2] = -A.q;
  AX[3] = A.c;
  AX[4] = B.c;
  AX[5] = B.q;
  AX[6] = -B.q;
  AX[7] = B.c;
  // when did they first touch?
  const n = max(1, ceil(way / 0.25)),
    step = dt / n;
  let i = n,
    t = 0,
    found = false;
  for (; i >= 0; i--) {
    t = -i * step;
    if (depths(A, B, dx + rx * t, dy + ry * t) > 0) {
      found = true;
      break;
    }
  }
  if (!found) return null;
  if (i < n) {
    let free = t - step;
    for (let k = 0; k < 5; k++) {
      const mid = (free + t) / 2;
      if (depths(A, B, dx + rx * mid, dy + ry * mid) > 0) t = mid;
      else free = mid;
    }
  }
  const tx = dx + rx * t,
    ty = dy + ry * t,
    fast = hypot(rx, ry);
  depths(A, B, tx, ty);
  let k = 0;
  for (let j = 1; j < 4; j++) if (D[j] < D[k] - 1e-6) k = j;
  let graze = 0;
  if (fast > 3 && abs(rx * AX[k * 2] + ry * AX[k * 2 + 1]) > 0.5 * fast)
    for (let j = 0; j < 4; j++)
      if (D[j] < EDGE && abs(rx * AX[j * 2] + ry * AX[j * 2 + 1]) < 0.4 * fast) {
        k = j;
        graze = 1;
      }
  let nx = AX[k * 2],
    ny = AX[k * 2 + 1];
  if (tx * nx + ty * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const deep = half(A, nx, ny) + half(B, nx, ny) - (dx * nx + dy * ny);
  if (deep <= 0) return null; // they have already parted
  // where: the middle of the part of both outlines that is touching
  face(A, nx, ny);
  const a0 = span[0],
    a1 = span[1],
    shift = -tx * ny + ty * nx;
  face(B, -nx, -ny);
  const b0 = shift - span[1], // measured the other way round
    b1 = shift - span[0],
    lo = max(a0, b0),
    hi = min(a1, b1),
    u = lo <= hi ? (lo + hi) / 2 : clamp((lo + hi) / 2, a0, a1),
    out = half(A, nx, ny),
    px = nx * out - ny * u,
    py = ny * out + nx * u,
    qx = px - tx,
    qy = py - ty;
  const ma = b.spec.mass,
    mb = o.mass,
    ia = ma * 1.55,
    ib = (mb * (B.len ** 2 + B.wid ** 2)) / 12,
    share = mb / (ma + mb),
    la = px * ny - py * nx,
    lb = qx * ny - qy * nx,
    ka = px * nx + py * ny,
    kb = qx * nx + qy * ny;
  let ax = vs,
    ay = vl,
    ra = b.r,
    bx = o.v,
    by = o.vl,
    rb = 0;
  const near = () => (ax - ra * py - bx + rb * qy) * nx + (ay + ra * px - by - rb * qx) * ny,
    v = near();
  if (v > 0) {
    // crumpling metal: hardly any of it comes back
    const j = ((v > 2 ? 1.08 : 1) * v) / (1 / ma + 1 / mb + (la * la) / ia + (lb * lb) / ib),
      rub = -(ax - ra * py - bx + rb * qy) * ny + (ay + ra * px - by - rb * qx) * nx,
      f = clamp(rub / (1 / ma + 1 / mb + (ka * ka) / ia + (kb * kb) / ib), -0.3 * j, 0.3 * j),
      jx = -j * nx + f * ny,
      jy = -j * ny - f * nx;
    ax += jx / ma;
    ay += jy / ma;
    bx -= jx / mb;
    by -= jy / mb;
    ra += clamp((0.75 * (px * jy - py * jx)) / ia, -1.8, 1.8);
    rb = clamp((-0.75 * (qx * jy - qy * jx)) / ib, -2.2, 2.2);
  }
  let felt = max(0, v);
  if (graze || D[k] > 0.02) {
    // corners that catch wedge each other apart; so do cars that are already overlapping
    const catching = graze ? D[k] / EDGE : 0,
      want = min(1.4, D[k] * 1.5 + catching * fast * 0.03),
      gap = (bx - ax) * nx + (by - ay) * ny;
    if (gap < want) {
      const j = ((want - gap) * ma * mb) / (ma + mb);
      ax -= (j * nx) / ma;
      ay -= (j * ny) / ma;
      bx += (j * nx) / mb;
      by += (j * ny) / mb;
      felt = max(felt, catching * fast * 0.12);
    }
  }
  b.setRoad(ax, ay);
  b.r = ra;
  o.v = bx;
  o.vl = by;
  o.r = rb;
  // apart: all of what this step drove them into each other, the rest over a few frames
  const move = min(max(0, deep - 0.004), max(0, -rx * nx - ry * ny) * dt + 0.06);
  b.s -= nx * move * share;
  b.lat -= ny * move * share;
  o.s += nx * move * (1 - share);
  o.lat += ny * move * (1 - share);
  const right = -px * A.q + py * A.c;
  return { v: felt, side: sign(right) || 1, z: -(px * A.c + py * A.q) };
}
