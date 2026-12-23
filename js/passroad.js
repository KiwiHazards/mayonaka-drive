// The mountain pass (di 4) as pure data and maths: its line, its width at every metre and the places along it.
// It is the one road with its own width. No DOM and no scene, so it also runs in Node.
import { Path, clamp } from './kit.js';
import { TUN } from './road.js';

export const PASS = 4;
/** The line as lengths and headings: [metres straight on] or [heading in degrees, radius of the bend to it]. 0 is north, 90 east.
 *  The city lies to the south, the mountain to the north. */
const LINE = [
  [70],
  [64, 130], // along the foot, the city on the right
  [40],
  [124, 90],
  [30],
  [66, 80],
  [80],
  [100, 100],
  [60],
  [-66, 15.5], // hairpin 1
  [85],
  [-104, 80],
  [45],
  [-52, 60],
  [60],
  [110, 15.5], // 2
  [70],
  [74, 65],
  [25],
  [112, 60],
  [45],
  [-62, 15], // 3
  [95],
  [-84, 80],
  [50],
  [86, 15], // 4
  [55],
  [62, 80],
  [90],
  [-76, 16.5], // 5
  [60],
  [-40, 90],
  [20],
  [-88, 65],
  [40],
  [84, 17], // 6
  [50],
  [56, 110],
  [35],
  [88, 110],
  [330], // the straight, half of it under the rock shed
  [130, 120],
  [50],
  [76, 80],
  [60],
  [140, 70],
  [130], // the car park
];
const HAIR = []; // the hairpins: [middle, 1 right or -1 left, start, end]
function segments() {
  // Path needs lengths in whole metres
  const out = [[TUN + 30, 1 / 200]];
  let h = (TUN + 30) / 200,
    s = TUN + 30;
  for (const [a, r] of LINE) {
    let n = a,
      k = 0;
    if (r) {
      const turn = (a * Math.PI) / 180 - h;
      n = Math.round(Math.abs(turn) * r);
      k = turn / n;
      h += turn;
      if (r < 20) HAIR.push([s + n / 2, Math.sign(turn), s, s + n]);
    }
    out.push([n, k]);
    s += n;
  }
  return out;
}
export const path = new Path(segments());
path.dead = true; // no tunnel at its far end
// The climb: [s, gradient], eased between them. Level in the tunnel and at the top, easier in the hairpins and by the tea house,
// one dip on the way along the top.
path.climb([
  [0, 0],
  [330, 0],
  [400, 0.05],
  [860, 0.06],
  [910, 0.03],
  [960, 0.03],
  [1010, 0.07],
  [1070, 0.07],
  [1110, 0.035],
  [1150, 0.035],
  [1200, 0.065],
  [1230, 0.065],
  [1258, 0.03],
  [1296, 0.03],
  [1340, 0.07],
  [1490, 0.07],
  [1524, 0.028],
  [1564, 0.028],
  [1610, 0.08],
  [1710, 0.08],
  [1745, 0.03],
  [1785, 0.03],
  [1830, 0.085],
  [1930, 0.085],
  [1968, 0.03],
  [2004, 0.03],
  [2050, 0.07],
  [2200, 0.07],
  [2240, 0.03],
  [2285, 0.03],
  [2330, 0.06],
  [2480, 0.06],
  [2550, 0.045],
  [2800, 0.045],
  [2880, -0.035],
  [2930, -0.035],
  [3010, 0.085],
  [3090, 0.085],
  [3170, 0],
  [path.len + 9, 0],
]);
export const HAIRPINS = HAIR;
const LEN = path.len;
/** Places by metres from the start of the road. side: -1 left, 1 right, going up */
export const PLACE = {
  narrow: [TUN, TUN + 110], // the carriageway shrinks from the tunnel's width to its own
  shed: [2560, 2670], // the rock shed on the straight
  tea: { s: 1130, side: 1 }, // the closed tea house, in a lay-by
  shrine: { s: 2160, side: 1 },
  vending: { s: 1660, side: 1 },
  park: [LEN - 124, LEN - 8], // the car park at the lookout, from where the road opens out to its end wall
};
const NARROW = 4.9,
  WIDE = 7.75,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
// wider places: from, to, metres it takes to widen, how much on the left and on the right
const ROOM = [
  ...HAIR.map(([, , a, b]) => [a - 6, b + 6, 28, 1.3, 1.3]),
  [2520, 2810, 40, 0.6, 0.6],
  [PLACE.tea.s - 24, PLACE.tea.s + 24, 18, 0, 3.6],
  [PLACE.vending.s - 14, PLACE.vending.s + 14, 16, 0, 3],
  [PLACE.park[0] + 30, LEN + 99, 34, 13, 11],
];
/** How far the drivable road reaches from its centre at s, on the left (side -1) or the right (1) */
export function half(s, side) {
  let w = NARROW + (WIDE - NARROW) * (1 - step(...PLACE.narrow, s));
  for (const [a, b, k, l, r] of ROOM) w += (side < 0 ? l : r) * step(a - k, a, s) * (1 - step(b, b + k, s));
  return w;
}
/** The middle of a lane: the kerb lane of the tunnel runs out into the one lane there is */
export const lane = s => 2.3 + 0.6 * (1 - step(...PLACE.narrow, s));
/** Which way the mountain rises beside the road: 1 to the right, -1 to the left, 0 along it. North (-z) is up. */
export const rise = s => -Math.sin(path.at(s).a);
/** 1 where a side has the hill's wall at the edge of the road, 0 where it has a rail with the drop behind it */
export const walled = (s, side) =>
  step(0.22, 0.42, rise(s) * side) * (1 - step(PLACE.park[0] - 20, PLACE.park[0], s)) * step(TUN + 6, TUN + 30, s);
/** How far out a camera may go: over the rail, but not into the wall */
/** How high it may go: under the roof of the rock shed */
path.top = s => 4.4 + Math.max(0, PLACE.shed[0] - 3 - s, s - PLACE.shed[1] - 3) * 0.55;
path.room = (s, side) => half(s, side) + 1.5 - 1.85 * step(0, 0.25, walled(s, side));

/** Push a car that has left the road back onto it: rails that follow the road's width, and the wall at the top. Returns the hardest hit. */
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
      k = (half(b.s + 1, side) - half(b.s - 1, side)) / 2, // how fast it widens here
      c = 1 / Math.hypot(1, k),
      nx = -k * c,
      ny = side * c;
    meet((side * b.lat - w) * c + b.reach(nx, ny), nx, ny);
  }
  meet(b.s + b.reach(1, 0) - PLACE.park[1], 1, 0);
  return hit;
}

/** The gradient a car feels at s, lat: steeper on the inside of a bend, where the same climb is shorter */
export const grade = (s, lat) => path.slope(s) / (1 - path.curve(s) * lat);
// ground height by place: every 2 m of road, sorted into squares
const CELL = 16,
  cells = new Map(),
  key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
for (let s = 0; s <= LEN; s += 2) {
  const p = path.at(s),
    k = key(p.x, p.z);
  cells.has(k) ? cells.get(k).push([p.x, p.z, s, p.a]) : cells.set(k, [[p.x, p.z, s, p.a]]);
}
/** The nearest place on the road to a point in the world, within about 16 m: {s, d} or null */
export function nearest(x, z) {
  let best = null,
    d = CELL * CELL * 1.5;
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const c of cells.get(key(x + i * CELL, z + j * CELL)) || []) {
        const q = (c[0] - x) ** 2 + (c[1] - z) ** 2;
        if (q < d) {
          d = q;
          best = c;
        }
      }
  if (!best) return null;
  return { s: clamp(best[2] + (x - best[0]) * Math.sin(best[3]) - (z - best[1]) * Math.cos(best[3]), 0, LEN), d: Math.sqrt(d) };
}
let last = 0;
/** Height of the road's surface under a point: what smoke, sparks and tyre marks lie on */
export function ground(x, z) {
  const n = nearest(x, z);
  if (n) last = path.y(n.s);
  return last;
}
