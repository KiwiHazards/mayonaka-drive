// A side road that leaves the middle of a far road (js/farroad.js) and leads through a tunnel into the next place of the big map:
// a T-junction as pure maths (Node too). The side road begins with a lead-in nobody sees, so that its own metres are clear of the
// tunnel every road starts with; its mouth is at LEAD, on the middle line of the main road. A car goes over from one road's
// metres to the other's as it leaves the main road's edge, both ways, and everything stays where it is.
// The two rounded corners of the mouth are walls of their own. In an event the mouth is shut: the main road is as it was without.
import { Path, clamp } from './kit.js';
import { TUN } from './road.js';

export const LEAD = 400, // metres of the side road before it reaches the middle of the main road
  ROUND = 12, // radius of the kerb at either corner
  FAR = 60; // how deep the ground behind a corner is taken to be
const { abs, cos, max, min, sin, sqrt, PI } = Math,
  wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI,
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

/** main: the far road it leaves. at: where. side: 1 on the right as the main road's metres grow, -1 on the left.
 *  wide: half its width. out: metres from the main road's middle to its tunnel. climb: its gradient on the way there */
export function turnoff({ main, at, side, wide = 5, out = 110, climb = 0 }) {
  const M = main.path,
    o = M.at(at),
    a = o.a + (side * PI) / 2,
    way = [sin(a), -cos(a)], // away from the main road
    right = [cos(a), sin(a)],
    path = new Path(
      [
        [LEAD + out - 30, 0],
        [TUN + 30, 1 / 200],
      ],
      { x: o.x - way[0] * LEAD, z: o.z - way[1] * LEAD, a },
    ),
    LEN = path.len,
    tilt = -side * M.slope(at); // what the main road climbs along itself, the mouth leans across
  path.climb([
    [0, 0],
    [LEAD + 12, 0],
    [LEAD + 34, climb],
    [LEAD + out - 34, climb],
    [LEAD + out - 6, 0],
    [LEN + 9, 0],
  ]);
  for (let i = 0; i < path.hs.length; i++) path.hs[i] += o.y;
  /** How much the road leans to its right at s: as the main road lies at the mouth, level some metres in */
  const lean = s => tilt * (1 - ease(LEAD + 8, LEAD + 30, s));
  const flat = path.pos.bind(path);
  path.pos = (s, lat, y, v) => {
    const p = flat(s, lat, y, v),
      k = lean(s);
    if (k) p.y += k * clamp(lat, -24, 24);
    return p;
  };
  const frame = path.frame.bind(path);
  path.frame = (s, lat = 0, y = 0, yaw = 0) => frame(s, lat, y + lean(s) * lat, yaw);

  /** A place in the world in the side road's metres: [from the main road's middle outwards, to the right] */
  const local = (x, z) => {
    const dx = x - o.x,
      dz = z - o.z;
    return [dx * way[0] + dz * way[1], dx * right[0] + dz * right[1]];
  };
  /** The same in the main road's: exact in a bend too */
  function onMain(x, z) {
    let s = at;
    for (let i = 0; i < 6; i++) {
      const p = M.at(s),
        d = (x - p.x) * sin(p.a) - (z - p.z) * cos(p.a),
        l = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a);
      s += d / (1 - M.curve(s) * l);
      if (abs(d) < 1e-7) break;
    }
    const p = M.at(s);
    return { s, lat: (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a), a: p.a };
  }
  // the edge of the main road at the mouth, by metres to the right on the side road
  const EDGE = main.half(at),
    rim = x => {
      const ds = -side * x, // (right on a road that leaves to the right lies towards lower metres)
        p = M.pos(at + ds, side * main.half(at + ds));
      return local(p.x, p.z)[0];
    },
    X = wide + ROUND,
    deep = [-1, 1].map(k => rim(k * X)); // where each corner's curve begins
  /** How wide it is d metres out, on its left (-1) or right (1): opening to the main road in a quarter circle */
  const mouth = (d, k) => {
    const u = d - deep[k < 0 ? 0 : 1];
    return u >= ROUND ? wide : u <= 0 ? 40 : wide + ROUND - sqrt(max(0, ROUND * ROUND - (ROUND - u) ** 2));
  };
  const half = (s, k = 1) => max(mouth(s - LEAD, k), wide + (7.75 - wide) * ease(LEAD + out - 34, LEAD + out - 4, s));
  /** The line of a corner from the main road's edge round into the side road: places in the world. k: -1 left, 1 right */
  function corner(k, n = 6) {
    const pts = [],
      put = (d, x) => pts.push([o.x + way[0] * d + right[0] * k * x, o.z + way[1] * d + right[1] * k * x]),
      d0 = deep[k < 0 ? 0 : 1];
    for (const x of [X + 9, X + 5]) put(rim(k * x), x);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (PI / 2);
      put(d0 + ROUND - ROUND * cos(t), X - ROUND * sin(t));
    }
    return pts;
  }
  // the ground behind each corner as a shape without hollows, in the metres of either road
  const blocks = [-1, 1].map(k => {
    const pts = corner(k),
      last = [FAR, k * wide],
      far = [FAR, k * (X + 9)];
    for (const [d, x] of [last, far]) pts.push([o.x + way[0] * d + right[0] * x, o.z + way[1] * d + right[1] * x]);
    return {
      side: pts.map(([x, z]) => {
        const [d, l] = local(x, z);
        return [LEAD + d, l];
      }),
      main: pts.map(([x, z], i) => {
        if (i < pts.length - 2) {
          const q = onMain(x, z);
          return [q.s, q.lat];
        }
        const [d, l] = local(x, z);
        return [at - side * l, side * d]; // (far from the road: as if it were straight)
      }),
    };
  });
  let hit = null,
    B = null;
  const meet = (depth, nx, ny) => {
    if (depth <= 0) return;
    B.s -= nx * depth;
    B.lat -= ny * depth;
    const t = B.touch(nx, ny);
    if (t && (!hit || t.v > hit.v)) hit = t;
  };
  /** The car against a shape given by its corners: apart along the way that takes least */
  function against(pts) {
    let depth = 1e9,
      nx = 0,
      ny = 0;
    const least = (ax, ay) => {
        let near = 1e9;
        for (const [s, l] of pts) near = min(near, (s - B.s) * ax + (l - B.lat) * ay);
        const d = B.reach(ax, ay) - near;
        if (d < depth) ((depth = d), (nx = ax), (ny = ay));
      },
      c = cos(B.psi),
      q = sin(B.psi);
    least(c, q);
    least(-c, -q);
    least(-q, c);
    least(q, -c);
    for (let i = 0; i < pts.length && depth > 0; i++) {
      const p = pts[i],
        r = pts[(i + 1) % pts.length],
        ex = r[0] - p[0],
        ey = r[1] - p[1],
        l = sqrt(ex * ex + ey * ey);
      least(ey / l, -ex / l);
      least(-ey / l, ex / l);
    }
    meet(depth, nx, ny);
  }
  /** Is the car on the main road where the mouth is, so that the walls here are the mouth's? */
  const before = b => abs(b.s - at) < X + 3;
  /** Walls while on the main road, for `own` of js/farroad.js: undefined where they are not the mouth's or it is shut */
  function mainWalls(b) {
    if (!before(b) || !road.open()) return undefined;
    ((hit = null), (B = b));
    meet(-side * b.lat - main.half(b.s, -side) + b.reach(0, -side), 0, -side);
    for (const k of blocks) against(k.main);
    return hit;
  }
  function walls(b) {
    ((hit = null), (B = b));
    const d = b.s - LEAD;
    if (d < 34) for (const k of blocks) against(k.side);
    if (d > 24) {
      const w = half(b.s),
        k = (half(b.s + 1) - half(b.s - 1)) / 2,
        c = 1 / Math.hypot(1, k);
      for (const e of [-1, 1]) meet((e * b.lat - w) * c + b.reach(-k * c, e * c), -k * c, e * c);
    }
    return hit;
  }
  const OVER = EDGE + 0.6; // a car goes over to the side road here, and back a little nearer
  /** Has the car changed roads? b: {s, lat, psi}, on: is it on the side road. Moves its numbers and returns what to add to its heading, or null */
  function pass(b, on) {
    if (on) {
      if (b.s - LEAD > OVER - 0.4) return null;
      const p = path.at(b.s),
        q = onMain(p.x + cos(p.a) * b.lat, p.z + sin(p.a) * b.lat),
        turn = p.a - q.a;
      ((b.s = q.s), (b.lat = q.lat), (b.psi = wrap(b.psi + turn)));
      return turn;
    }
    if (side * b.lat < EDGE - 2 || !before(b) || !road.open()) return null;
    const p = M.at(b.s),
      [d, l] = local(p.x + cos(p.a) * b.lat, p.z + sin(p.a) * b.lat);
    if (d < OVER) return null;
    ((b.s = LEAD + d), (b.lat = l), (b.psi = wrap(b.psi + p.a - a)));
    return p.a - a;
  }
  // what the traffic on the main road sees of a player who is in here: somebody standing off the road
  const eye = { s: at, lat: side * 14, u: 0, v: 0, speed: 0, psi: 0, length: 4.4, width: 1.8, along: () => 0 };
  const ghost = b => ((eye.lat = side * (b.s - LEAD)), eye);
  /** The nearest place on it: {s, d} or null */
  const nearest = (x, z) => {
    const [d, l] = local(x, z);
    return d > -4 && d < out && abs(l) < 32 ? { s: LEAD + d, d: abs(l) } : null;
  };
  path.tilt = lean;
  path.room = (s, k) => half(s, k) - 0.35;
  const road = {
    path,
    half,
    walls,
    pass,
    ghost,
    mainWalls,
    corner,
    nearest,
    lean,
    local,
    at,
    side,
    out,
    wide,
    spur: true,
    narrow: true,
    lane: () => 2.1,
    lanes: () => 1,
    laneAt: i => 2.1 + i * 3.3,
    grade: s => path.slope(s),
    ground: (x, z) => path.y(LEAD + local(x, z)[0]),
    mirror: () => 0,
    roofed: () => 0,
    mouth: LEAD,
    from: LEAD - 16,
    till: null,
    blocks: [],
    len: LEN,
    open: () => true,
  };
  return road;
}
