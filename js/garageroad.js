// Hoshimi Parking (di 5), the parking garage downtown, as pure data and maths: a short dark ramp in from the street, a spiral of
// five floors, and the open roof. One road with its own height and width, like js/passroad.js. No DOM and no scene: runs in Node.
// It stands at its true place in the city: the ramp runs west out of Showa-dori, and one drives in off the street without a stop.
// The floors lie over each other, so a place in the world (x, z) says nothing without its height: `stay` keeps where the car is.
import { Path, clamp } from './kit.js';

export const GARAGE = 5;
/** Where it is in the city: the street it opens from (js/net.js) and the place along it. The mouth is on the left as s grows */
export const DOOR = { road: 'showa', s: 390, name: 'Hoshimi Parking', jp: '星見パーキング' };
export const R = 24, // the spiral's centre line
  FLOORS = 5,
  HALF = 7.5, // half the width of the ramp: room for a slide held with keys or thumbs (tools/climb.mjs)
  IN = 62, // the ramp in: from the street door to the first bend
  WAY = 5.6, // half the width of the way in from the street
  TURN = 2 * Math.PI * R;
/** Where the ramp's s = 0 is in the world: 7 m left of the middle of Showa-dori. Its side is WALL = 7.75 (js/net.js), the houses stand at 12.4 */
export const AT = { x: 343, z: -12 },
  KERB = 0.75, // s of the kerb line
  FACE = 5.4, // s of the front of the houses
  SPLAY = 3; // the mouth is this much wider at the kerb, on each side
/** The builders of js/districts/garage.js think in the ramp's own frame: it leaves the street along -z, with +x on its right */
export const own = (x, z) => [AT.z - z, x - AT.x];
export const inCity = (x, z) => [AT.x + z, AT.z - x];
const ROUND = Math.round(TURN * FLOORS),
  OUT = IN + ROUND, // the last bend ends: straight on to the roof
  GRADE = 0.0435,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const SHAPE = [
  [IN, 0],
  [ROUND, (2 * Math.PI * FLOORS) / ROUND],
  [106, 0],
];
export const path = new Path(SHAPE, { ...AT, a: -Math.PI / 2 });
path.open = true; // no tunnels at its ends
path.climb([
  [0, 0],
  [10, 0],
  [36, GRADE],
  [OUT - 16, GRADE],
  [OUT + 12, 0],
  [path.len + 9, 0],
]);
const LEN = path.len;
/** Metres along the road */
export const PLACE = {
  door: 5, // where the shutter comes down at the bottom while an event is on
  spiral: [IN, OUT],
  open: OUT - TURN + 34, // from here on there is only sky above
  roof: [OUT + 34, LEN - 6], // the open roof, from its edge to its far rail
};
/** The middle of the spiral, in the ramp's own frame */
export const CORE = (() => {
  const p = path.at(IN + ROUND / 2),
    q = path.at(IN + ROUND / 2 + TURN / 2),
    [x, z] = own((p.x + q.x) / 2, (p.z + q.z) / 2);
  return { x, z };
})();
export const TOP = path.y(LEN); // height of the roof
/** How far the drivable road reaches from its centre at s, on the left (side -1) or the right (1) */
export const half = (s, side) =>
  WAY + (HALF - WAY) * step(IN - 34, IN - 8, s) + (side < 0 ? 11 - HALF : 15 - HALF) * step(PLACE.roof[0] - 2, PLACE.roof[0] + 22, s);
/** The middle of our lane */
export const lane = () => 2.1;
/** The camera stays inside the walls and under the floor above */
path.room = (s, side) => half(s, side) - 0.35;
path.top = s => 4 + 1.3 * step(IN - 10, IN + 14, s) + Math.max(0, s - PLACE.open) * 0.5;
/** A camera fixed to the outside of the car, which would be in the wall when the car leans on it: over the rail, or beside a full wall */
path.keep = (p, s) => {
  let c = path.at(s);
  const q = s + (p.x - c.x) * Math.sin(c.a) - (p.z - c.z) * Math.cos(c.a);
  c = path.at(q);
  const x = Math.cos(c.a),
    z = Math.sin(c.a),
    lat = (p.x - c.x) * x + (p.z - c.z) * z,
    side = lat < 0 ? -1 : 1,
    over = Math.abs(lat) - half(q, side),
    rail = q > IN - 14;
  if (over < -0.35) return;
  if (rail) p.y = Math.max(p.y, c.y + 0.4 + 0.92 * step(-0.35, 0, over));
  const back = over - (rail ? 0.2 : -0.1);
  if (back > 0) ((p.x -= side * x * back), (p.z -= side * z * back));
};

/** Push a car that has left the road back onto it: the walls that follow its width, and one across each end. Returns the hardest hit. */
export function walls(b) {
  let hit = null;
  const meet = (deep, nx, ny) => {
    if (deep <= 0) return;
    b.s -= nx * deep;
    b.lat -= ny * deep;
    const h = b.touch(nx, ny);
    if (h && (!hit || h.v > hit.v)) hit = h;
  };
  for (const side of [-1, 1]) {
    const w = half(b.s, side),
      k = (half(b.s + 1, side) - half(b.s - 1, side)) / 2,
      c = 1 / Math.hypot(1, k),
      nx = -k * c,
      ny = side * c;
    meet((side * b.lat - w) * c + b.reach(nx, ny), nx, ny);
  }
  meet(b.s + b.reach(1, 0) - PLACE.roof[1], 1, 0);
  meet(PLACE.door + b.reach(-1, 0) - b.s, -1, 0);
  return hit;
}
/** The mouth on the street: Showa-dori, the pavement cut away between two slanted kerbs, and the first metres of the way in, as one shape.
 *  inside: the car counts its place along the ramp, otherwise along the street. Only near the mouth (NEAR). Returns the hardest hit. */
export const NEAR = 40;
const SLANT = Math.hypot(FACE - KERB, SPLAY),
  SP = SPLAY / SLANT, // the unit vector into a slanted kerb
  SQ = (FACE - KERB) / SLANT,
  STREET = 7.75;
export function mouth(b, inside) {
  let hit = null;
  // p: into the block, q: along the street; the two frames are a quarter turn apart
  const meet = (deep, np, nq, open) => {
      if (deep <= 0) return;
      const ns = inside ? np : nq,
        nl = inside ? nq : -np;
      b.s -= ns * deep;
      b.lat -= nl * deep;
      const h = b.touch(ns, nl, open);
      if (h && (!hit || h.v > hit.v)) hit = h;
    },
    reach = (np, nq) => (inside ? b.reach(np, nq) : b.reach(nq, -np)),
    P = () => (inside ? b.s : -7 - b.lat),
    Q = () => (inside ? b.lat : b.s - DOOR.s);
  meet(reach(-1, 0) - P() - 7 - STREET, -1, 0); // the far kerb
  for (const y of [-1, 1]) {
    const p = P(),
      q = Q() * y,
      psi = inside ? b.psi : b.psi + Math.PI / 2, // against the ramp
      cs = Math.cos(psi),
      sn = Math.sin(psi);
    let deep = 1e9,
      np = 0,
      nq = 0,
      open = 0;
    const least = (d, ap, aq, way = 0) => {
      if (d < deep) ((deep = d), (np = ap), (nq = aq), (open = way));
    };
    // the kerb, the slanted one and the wall of the way in
    least(reach(1, 0) + p - KERB, 1, 0);
    least(reach(SP, SQ * y) + p * SP + q * SQ - KERB * SP - (WAY + SPLAY) * SQ, SP, SQ * y);
    least(reach(0, y) + q - WAY, 0, y);
    if (deep <= 0) continue;
    // the car's own sides against the two corners between them
    const dp = (Math.abs(p - KERB) + Math.abs(q - WAY - SPLAY) < Math.abs(p - FACE) + Math.abs(q - WAY) ? KERB : FACE) - p,
      dq = ((dp + p === KERB ? WAY + SPLAY : WAY) - q) * y,
      out = dq * cs - dp * sn > 0 ? -1 : 1; // the corner is to our right: the way past it is to the left
    for (let k = 0; k < 4; k++) {
      const ap = k === 0 ? cs : k === 1 ? -cs : k === 2 ? -sn : sn,
        aq = k === 0 ? sn : k === 1 ? -sn : k === 2 ? cs : -cs;
      if (ap < 0 || aq * y < 0) continue;
      const first = Math.min(KERB * ap + (WAY + SPLAY) * aq * y, FACE * ap + WAY * aq * y);
      least(reach(ap, aq) + p * ap + q * aq * y - first, ap, aq, k === 0 ? out : k === 1 ? -out : 0);
    }
    meet(deep, np, nq, open);
  }
  return hit;
}
/** Where a camera may be about the mouth: over the street and its pavements, or in the way in under its ceiling. The same place comes out
 *  whichever of the two roads it is asked for, so nothing jumps as the car changes over. (s, lat) and the height wanted: written to out as (s, y, lat) */
export function eye(inside, s, lat, y, out) {
  let p = inside ? s : -7 - lat,
    q = inside ? lat : s - DOOR.s;
  const w = half(p, q < 0 ? -1 : 1) - 0.35,
    ex = p - (FACE - 1),
    ey = Math.abs(q) - w;
  if (ex > 0 && ey > 0) {
    // the smaller excess goes to the wall and the other gives up as much, as at a crossing (js/cams.js)
    const give = Math.min(ex, ey) * clamp((40 - Math.max(ex, ey)) / 20, 0, 1);
    if (ex > ey) ((p -= give), (q = Math.sign(q) * w));
    else ((q -= Math.sign(q) * give), (p = FACE - 1));
  }
  p = Math.max(p, -18.4);
  const top = path.top(p) + (Math.max(0, FACE - 1 - p) + Math.max(0, Math.abs(q) - w)) * 1.5;
  return out.set(inside ? p : q + DOOR.s, Math.min(y, top), inside ? q : -7 - p);
}
/** The same place and heading counted along the other road. inside: from the ramp to the street */
export function across(inside, s, lat, out) {
  out.s = inside ? DOOR.s + lat : -7 - lat;
  out.lat = inside ? -7 - s : s - DOOR.s;
  out.turn = inside ? -Math.PI / 2 : Math.PI / 2;
  return out;
}

/** The gradient a car feels at s, lat: steeper on the inside of the bend, where the same climb is shorter */
export const grade = (s, lat) => path.slope(s) / (1 - path.curve(s) * lat);

/** 1 under a floor, 0 under the sky */
export const roofed = s => step(FACE, FACE + 16, s) * (1 - step(PLACE.open - 8, PLACE.open + 10, s));

let here = IN; // where the car is: which floor is meant when only x and z are known
export const stay = s => (here = s);
/** The place on the road over or under a point in the world, on the floor nearest to where the car is: metres along the road */
export function nearest(x, z, near = here) {
  const [ox, oz] = own(x, z),
    ax = ox - CORE.x,
    az = oz - CORE.z,
    turn = Math.atan2(az, ax) + Math.PI, // 0 where the spiral begins and ends, at its west side, growing clockwise seen from above
    k = Math.round((near - IN - (turn * R - (turn > Math.PI ? TURN : 0))) / TURN);
  const s = IN + turn * R - (turn > Math.PI ? TURN : 0) + k * TURN;
  // the straights before and after it
  if (near < IN + 30 && az > 0 && ax < 0) return clamp(IN - az, 0, IN);
  if ((near > OUT - 30 && az < 0 && ax < -R + 14 - az * 0.2) || near > OUT + 30) return clamp(OUT - az, OUT, LEN);
  return clamp(s, 0, LEN);
}
/** Height of the ground under a point: what smoke, sparks and tyre marks lie on. In the streets round it, 0 */
export const ground = (x, z) => {
  if (here < IN + 30) {
    const [ox, oz] = own(x, z);
    if (Math.hypot(ox - CORE.x, oz - CORE.z) > 42 && (Math.abs(ox) > WAY + 1 || oz > 0)) return 0;
  }
  return path.y(nearest(x, z));
};

// ---------------------------------------------------------------- one long slide
/** What a slide is worth in the garage: more the longer it has lasted without a break, up to twice as much after twelve seconds */
export const longer = t => 1 + clamp(t / 12, 0, 1);
/** Seconds the car may point straight before a slide counts as broken */
export const PAUSE = 1;
/** On the polished floor of the spiral a slide is easier to keep: above this speed (m/s) the wheel and the gas held down do not become a
 *  donut, and the car straightens more slowly when the wheel is let go. 0 elsewhere, and on the roof. Used by js/drive.js */
export const flow = s => (s > IN - 20 && s < OUT + 4 ? 7 : 0);
