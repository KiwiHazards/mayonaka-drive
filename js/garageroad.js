// Hoshimi Parking (di 5), the parking garage downtown, as pure data and maths: a short dark ramp in from the street, a spiral of
// five floors, and the open roof. One road with its own height and width, like js/passroad.js. No DOM and no scene: runs in Node.
// The floors lie over each other, so a place in the world (x, z) says nothing without its height: `stay` keeps where the car is.
import { Path, clamp } from './kit.js';

export const GARAGE = 5;
/** Where it is in the city: the kerb of the street it opens from (js/net.js). The marker is on the left as s grows */
export const DOOR = { road: 'showa', s: 390, name: 'Hoshimi Parking', jp: '星見パーキング' };
export const R = 24, // the spiral's centre line
  FLOORS = 5,
  HALF = 7.5, // half the width of the ramp: room for a slide held with keys or thumbs (tools/climb.mjs)
  IN = 62, // the ramp in: from the street door to the first bend
  TURN = 2 * Math.PI * R;
const ROUND = Math.round(TURN * FLOORS),
  OUT = IN + ROUND, // the last bend ends: straight on to the roof
  GRADE = 0.0435,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
export const path = new Path([
  [IN, 0],
  [ROUND, (2 * Math.PI * FLOORS) / ROUND],
  [106, 0],
]);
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
  door: 5, // the end wall at the bottom: the way out to the street
  spiral: [IN, OUT],
  open: OUT - TURN + 34, // from here on there is only sky above
  roof: [OUT + 34, LEN - 6], // the open roof, from its edge to its far rail
};
/** The middle of the spiral */
export const CORE = (() => {
  const p = path.at(IN + ROUND / 2),
    q = path.at(IN + ROUND / 2 + TURN / 2);
  return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
})();
export const TOP = path.y(LEN); // height of the roof
/** How far the drivable road reaches from its centre at s, on the left (side -1) or the right (1) */
export const half = (s, side) =>
  4.6 + (HALF - 4.6) * step(IN - 34, IN - 8, s) + (side < 0 ? 11 - HALF : 15 - HALF) * step(PLACE.roof[0] - 2, PLACE.roof[0] + 22, s);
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
/** The gradient a car feels at s, lat: steeper on the inside of the bend, where the same climb is shorter */
export const grade = (s, lat) => path.slope(s) / (1 - path.curve(s) * lat);

/** 1 under a floor, 0 under the sky */
export const roofed = s => 1 - step(PLACE.open - 8, PLACE.open + 10, s);

let here = IN; // where the car is: which floor is meant when only x and z are known
export const stay = s => (here = s);
/** The place on the road over or under a point in the world, on the floor nearest to where the car is: metres along the road */
export function nearest(x, z, near = here) {
  const ax = x - CORE.x,
    az = z - CORE.z,
    turn = Math.atan2(az, ax) + Math.PI, // 0 where the spiral begins and ends, at its west side, growing clockwise seen from above
    k = Math.round((near - IN - (turn * R - (turn > Math.PI ? TURN : 0))) / TURN);
  const s = IN + turn * R - (turn > Math.PI ? TURN : 0) + k * TURN;
  // the straights before and after it
  if (near < IN + 30 && az > 0 && ax < 0) return clamp(IN - az, 0, IN);
  if ((near > OUT - 30 && az < 0 && ax < -R + 14 - az * 0.2) || near > OUT + 30) return clamp(OUT - az, OUT, LEN);
  return clamp(s, 0, LEN);
}
/** Height of the ground under a point: what smoke, sparks and tyre marks lie on */
export const ground = (x, z) => path.y(nearest(x, z));

// ---------------------------------------------------------------- one long slide
/** What a slide is worth in the garage: more the longer it has lasted without a break, up to twice as much after twelve seconds */
export const longer = t => 1 + clamp(t / 12, 0, 1);
/** Seconds the car may point straight before a slide counts as broken */
export const PAUSE = 1;
/** On the polished floor of the spiral a slide is easier to keep: above this speed (m/s) the wheel and the gas held down do not become a
 *  donut, and the car straightens more slowly when the wheel is let go. 0 elsewhere, and on the roof. Used by js/drive.js */
export const flow = s => (s > IN - 20 && s < OUT + 4 ? 7 : 0);
