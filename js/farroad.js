// A road outside the city as pure data and maths: its line, its height, its width and lanes at every metre, its walls.
// What js/passroad.js is for the one pass, for any road of the big map. No DOM and no scene, so it also runs in Node.
import { Path, clamp } from './kit.js';
import { TUN } from './road.js';

export const LANE = 3.3, // from the middle of one lane to the next, as in the city
  FIRST = 2.1, // the middle of the lane beside the centre line
  EDGE = 2.35, // from the middle of the kerb lane to where a car's side meets the wall
  IN_TUNNEL = 7.75; // every tunnel is the same one, two lanes each way
const step = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** How wide a carriageway of n lanes is, from the centre line to the wall */
export const widthOf = n => FIRST + (n - 1) * LANE + EDGE;

/**
 * def: {
 *   line: [[metres straight on] or [heading in degrees, radius of the bend to it]...], the open road between its two tunnels,
 *   climb: [[s, gradient]...] as Path.climb takes it; the height is counted from `zero`, a place that must be level,
 *   zero: where the road is at height 0 (a tunnel that joins the city),
 *   lanes: [[from, to, lanes each way, metres it takes to widen]...], two where nothing is said,
 *   shut: the road ends here in a wall right across (the far end of a road that goes no further yet), or null,
 * }
 * Returns {path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror, from}
 */
export function farRoad(def) {
  const segs = [[TUN + 30, 1 / 200]];
  let h = (TUN + 30) / 200;
  for (const [a, r] of def.line) {
    if (!r) {
      segs.push([a, 0]);
      continue;
    }
    // Path needs lengths in whole metres
    const turn = (a * Math.PI) / 180 - h,
      n = Math.round(Math.abs(turn) * r);
    segs.push([n, turn / n]);
    h += turn;
  }
  segs.push([TUN + 30, 1 / 200]);
  const path = new Path(segs),
    LEN = path.len;
  if (def.climb) {
    path.climb(def.climb);
    const base = path.y(def.zero ?? LEN);
    for (let i = 0; i < path.hs.length; i++) path.hs[i] -= base;
  }
  const wide = (def.lanes || []).map(([a, b, n, k = 120]) => [a, b, widthOf(n) - IN_TUNNEL, k, n]),
    shut = def.shut ?? null;
  /** How far the drivable road reaches from its centre at s, on the left (side -1) or the right (1) */
  const half = s => {
    let w = IN_TUNNEL;
    for (const [a, b, more, k] of wide) w += more * step(a, a + k, s) * (1 - step(b - k, b, s));
    return w;
  };
  /** Lanes each way at s: a lane counts once it is nearly whole */
  const lanes = s => {
    const w = half(s);
    return Math.max(1, Math.floor((w - EDGE - FIRST + 0.9) / LANE) + 1);
  };
  /** The middle of lane i (0 beside the centre line) */
  const laneAt = i => FIRST + i * LANE;
  /** The middle of the kerb lane: what a car that knows one lane only keeps to */
  const lane = s => laneAt(lanes(s) - 1);
  /** Push a car that has left the road back onto it. Returns the hardest hit. */
  function walls(b) {
    let hit = null;
    const meet = (deep, nx, ny) => {
      if (deep <= 0) return;
      b.s -= nx * deep;
      b.lat -= ny * deep;
      const t = b.touch(nx, ny);
      if (t && (!hit || t.v > hit.v)) hit = t;
    };
    const w = half(b.s),
      k = (half(b.s + 1) - half(b.s - 1)) / 2, // how fast it widens here
      c = 1 / Math.hypot(1, k);
    for (const side of [-1, 1]) {
      const nx = -k * c,
        ny = side * c;
      meet((side * b.lat - w) * c + b.reach(nx, ny), nx, ny);
    }
    if (shut != null) meet(shut - b.s + b.reach(-1, 0), -1, 0);
    return hit;
  }
  /** The gradient a car feels at s, lat: steeper on the inside of a bend, where the same climb is shorter */
  const grade = (s, lat) => path.slope(s) / (1 - path.curve(s) * lat);
  // ground height by place: every 4 m of road, sorted into squares, made when first asked for
  const CELL = 32,
    key = (x, z) => Math.floor(x / CELL) * 8192 + Math.floor(z / CELL);
  let cells = null;
  /** The nearest place on the road to a point in the world, within about 32 m: {s, d} or null */
  function nearest(x, z) {
    if (!cells) {
      cells = new Map();
      for (let s = 0; s <= LEN; s += 4) {
        const p = path.at(s),
          k = key(p.x, p.z);
        cells.has(k) ? cells.get(k).push([p.x, p.z, s, p.a]) : cells.set(k, [[p.x, p.z, s, p.a]]);
      }
    }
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
  function ground(x, z) {
    const n = nearest(x, z);
    if (n) last = path.y(n.s);
    return last;
  }
  /** How much of the mirror in the road to show: it is level, so only where the road is, and nothing that climbs is near */
  const flat = [];
  if (path.hs) {
    let a = null;
    for (let s = 0; s <= LEN; s += 10) {
      const level = Math.abs(path.y(s)) < 0.02 && Math.abs(path.slope(s)) < 1e-4;
      if (level && a == null) a = s;
      if ((!level || s + 10 > LEN) && a != null) {
        flat.push([a, level ? LEN : s - 10]);
        a = null;
      }
    }
  }
  const mirror = s => {
    if (!path.hs) return 1;
    let m = 0;
    for (const [a, b] of flat) m = Math.max(m, Math.min(a < 1 ? 1 : (s - a - 120) / 160, b >= LEN ? 1 : (b - 120 - s) / 160));
    return clamp(m, 0, 1);
  };
  // cameras stay between the walls
  path.room = (s, side) => half(s, side) - 0.35;
  return { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror, from: shut, len: LEN };
}
