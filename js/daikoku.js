// Daikoku pier (di 8): off the Wangan line at s 12950, through a covered bend, down a helix beside the car park, round the
// car park, between the stacks of the container port, and up again on the far side of the Wangan on to its way to Tokyo.
// Pure data and maths (Node too): one line from the first covered bend to the second, cut into three roads, the two slip
// roads that hang on the Wangan, and the walls. It lies in the Wangan's own coordinates, 20 m lower. Its look: js/districts/daikoku.js
import { Path, clamp } from './kit.js';
import { make, HALF, EDGE, ringWalls, edge, project } from './ramps.js';
import * as wangan from './wangan.js';

export const DAIKOKU = 8;
const { PI, sin, cos, abs, min, max, hypot, round } = Math,
  rad = (deg, r) => [round((abs(deg) * PI * r) / 180), (deg < 0 ? -1 : 1) / r],
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  total = l => l.reduce((n, q) => n + q[0], 0);
export const HIGH = 20, // the Wangan stands this far over the pier
  AT = wangan.PLACE.daikoku, // where the lane to the pier ends and the two part
  BACK = 13230, // where the lane from the pier is one with the Wangan's kerb lane towards Tokyo
  SHIFT = wangan.half(AT) - EDGE; // the Wangan is this much wider out here than a road a slip road expects

// ---------------------------------------------------------------- the Wangan as a slip road sees it
/** A line beside a road that a slip road can hang on (js/ramps.js `make`): SHIFT to the left of its middle, the way of
 *  driving on that side. Along the way out its metres are the road's own. Along the way back they are counted back from
 *  FAR, a number no road reaches, so that nobody who walks the list of slip roads takes the entry for a lane on the left;
 *  only the stretch from lo to hi is there. */
const FAR = 40000;
function frame(path, lo, hi, flip) {
  const f = Object.create(Path.prototype),
    l = flip ? SHIFT : -SHIFT;
  f.step = 1;
  f.len = flip ? FAR : path.len;
  f.pt = [];
  for (let s = lo; s <= hi + 1; s++) {
    const p = path.at(s);
    f.pt[flip ? FAR - s : s] = [p.x + cos(p.a) * l, p.z + sin(p.a) * l, flip ? p.a + PI : p.a];
  }
  return {
    path: f,
    flip,
    /** the road's s and lat as the slip road counts them, and back */
    s: s => (flip ? FAR - s : s),
    lat: l_ => (flip ? SHIFT - l_ : l_ + SHIFT),
    real: s => (flip ? FAR - s : s),
    side: l_ => (flip ? SHIFT - l_ : l_ - SHIFT),
    /** A car on the road, counted the slip road's way while f_ runs */
    with(body, f_) {
      body.s = this.s(body.s);
      body.lat = this.lat(body.lat);
      if (flip) body.psi += PI;
      const r = f_(body);
      body.s = this.real(body.s);
      body.lat = this.side(body.lat);
      if (flip) body.psi -= PI;
      return r;
    },
  };
}
const OUT = frame(wangan.path, 0, wangan.path.len, false),
  HOME = frame(wangan.path, BACK - 420, BACK + 620, true);

// ---------------------------------------------------------------- the two covered bends, and the slip roads up on the Wangan
const BEND_IN = [[16, 0], rad(-110, 62), [16, 0]], // off the Wangan and round to the left, away from it
  BEND_OUT = [[16, 0], rad(-167, 50), [16, 0]], // round to the left on its far side, back along it
  V_IN = total(BEND_IN),
  V_OUT = total(BEND_OUT),
  TAIL = 40, // metres of open road each end road has beyond its bend
  LAP = 24, // and how far the three roads lie over one another
  dummy = new Path([[200, 0]]),
  level = X => {
    X.h.hs.fill(0);
    X.h.gs.fill(0);
    X.far = true;
    X.quiet = true; // no traffic of its own
    delete X.c;
    return X;
  };
/** Off the Wangan, towards Yokohama on the left: an exit like the city's, level all the way */
const A = level(
  make(
    {
      id: 'daikoku-off',
      exit: true,
      ring: 'wangan',
      at: OUT.s(AT),
      street: '-',
      name: 'Daikoku pier',
      jp: '大黒ふ頭',
      tint: '#ffb054',
      boards: [
        [-300, '300 m'],
        [-32, ''],
      ],
      high: [[40, 0]],
      cover: BEND_IN,
      low: [[TAIL + 30, 0]],
    },
    id => (id === 'wangan' ? OUT.path : dummy),
    100,
  ),
);
/** On to the Wangan towards Tokyo: an entry on its other side, so it hangs on the line that runs the other way */
const B = level(
  make(
    {
      id: 'daikoku-on',
      exit: false,
      ring: 'wangan',
      at: HOME.s(BACK),
      street: '-',
      name: 'Wangan, Tokyo',
      jp: '湾岸線 東京',
      tint: '#ffd24a',
      high: [[36, 0]],
      cover: BEND_OUT,
      low: [[TAIL, 0]],
    },
    id => (id === 'wangan' ? HOME.path : dummy),
    100,
  ),
);
A.fr = OUT;
B.fr = HOME;
A.drop = B.drop = HIGH; // the two worlds count their heights this far apart
A.shift = B.shift = SHIFT; // their lanes lie this much further out than their own sums say (js/racingline.js)

// ---------------------------------------------------------------- the line down on the pier
const start = A.h.at(A.cover[0] - A.uh),
  wide = 40, // between two legs among the stacks
  // compass heading of the Wangan at the exit: the pier lies to its left
  west = wangan.path.at(AT).a,
  // the helix turns left until the road points straight away from the Wangan
  after = start.a - (110 * PI) / 180,
  away = west - PI / 2,
  spin = ((after - away) * 180) / PI + 720;
export const HELIX = 42; // its radius
const S1 = 243,
  S2 = 113;
const SEGS = [
  ...BEND_IN,
  [40, 0], // out of the tube on a deck: the car park lies ahead and below
  rad(-spin, HELIX), // nearly two turns down
  [68, 0],
  rad(-90, 25), // into the car park
  [126, 0], // its first aisle
  rad(180, 17),
  [440, 0], // its second aisle, on through the gate and along the first row of stacks
  rad(180, wide / 2),
  [230, 0],
  rad(-180, wide / 2),
  [230, 0],
  rad(180, wide / 2),
  [196, 0], // the fourth row, and out of the port
  rad(-90, 30), // towards the Wangan, climbing
  [S1, 0], // and under it
  rad(-77, 30),
  [S2, 0], // beside it on its far side
  ...BEND_OUT,
];
/** The whole line: s = 0 where the first covered bend begins, up on the Wangan */
export const line = new Path(SEGS, start);
line.open = true;
const LEN = line.len,
  mark = [];
{
  let s = 0;
  for (const q of SEGS) mark.push((s += q[0]));
}
const N = BEND_IN.length,
  m = i => mark[N + i];
/** Places by metres along the whole line */
export const PLACE = {
  tube: [0, V_IN],
  deck: [V_IN, m(0)],
  helix: [m(0), m(1)],
  park: [m(2), m(5) + 160], // from the bend into the first aisle to the gate of the port
  aisle: [
    [m(3), m(4)],
    [m(5), m(5) + 160],
  ],
  gate: m(5) + 200,
  legs: [
    [m(5) + 200, m(6)],
    [m(7), m(8)],
    [m(9), m(10)],
    [m(11), m(12) - 20],
  ],
  turns: [
    [m(6), m(7)],
    [m(8), m(9)],
    [m(10), m(11)],
  ],
  ramp: [m(13) + 4, m(15) + S2 - 14], // the climb back up
  under: m(13) + 150, // about where it passes under the Wangan
  out: [LEN - V_OUT, LEN],
};
/** Level in both bends, down the helix and up the last ramp: both hills are HIGH */
function hills(kd, ku) {
  const P = PLACE;
  return line.climb([
    [0, 0],
    [P.deck[1] - 12, 0],
    [P.deck[1] + 14, -kd],
    [P.helix[1] - 26, -kd],
    [P.helix[1] + 4, 0],
    [P.ramp[0], 0],
    [P.ramp[0] + 30, ku],
    [P.ramp[1] - 30, ku],
    [P.ramp[1], 0],
    [LEN + 9, 0],
  ]);
}
{
  const foot = PLACE.helix[1] + 40,
    d = -hills(1, 1).hs[foot],
    u = line.hs[LEN] - line.hs[foot];
  hills(HIGH / d, HIGH / u);
  for (let i = 0; i < line.hs.length; i++) line.hs[i] += HIGH;
}

// ---------------------------------------------------------------- the three roads it is cut into
/** A stretch of a line as a line of its own */
function cut(p, a, b) {
  const q = Object.create(Path.prototype);
  q.step = 1;
  q.len = b - a;
  q.pt = p.pt.slice(a, b + 2);
  q.hs = p.hs.slice(a, b + 2);
  q.gs = p.gs.slice(a, b + 2);
  q.open = true;
  q.from = a;
  return q;
}
const D0 = V_IN + TAIL - LAP, // where the road `daikoku` begins on the line
  D1 = LEN - V_OUT - TAIL + LAP; // and ends
export const path = cut(line, D0, D1),
  down = cut(line, 0, V_IN + TAIL),
  up = cut(line, LEN - V_OUT - TAIL, LEN);
/** s on the road `daikoku` for a place on the whole line */
export const at = l => l - D0;
export const SPOT = Object.fromEntries(
  Object.entries(PLACE).map(([k, v]) => [k, Array.isArray(v) ? v.map(q => (Array.isArray(q) ? q.map(at) : at(q))) : at(v)]),
);

/** The bays beside the two aisles: their lines lie at whole multiples of BAY along the whole line, and they are DEEP */
export const BAY = 2.7,
  DEEP = 5.4;
/** The middle of the bay nearest to s on the road `daikoku` */
export const bayAt = s => (Math.floor((s + D0) / BAY) + 0.5) * BAY - D0;
/** The rows the car meet fills (js/meet-daikoku.js): metres of the road `daikoku`, both sides of the second aisle */
export const ROWS = [851, 933];

/** The gates of the stack gymkhana (js/gymkhana.js): [s on the road `daikoku`, lat of the middle, width]. Each is wide enough for
 *  the lines of js/racingline.js and the gold ghost at that place: after a change to the road look at them again (tools/places.mjs) */
export const GATES = [
  [1090, -3, 8.8],
  [1175, -3, 8.8],
  [1232, -3, 8.8],
  [1312, -0.6, 7],
  [1411, -1.2, 5.6],
  [1555, -1.2, 6.5],
  [1603, -1.2, 6.5],
  [1735, -1.1, 5.6],
  [1844, -0.9, 7],
  [1900, -0.9, 7],
  [1985, -3, 8.8],
];

/** Half the width at l metres along the whole line: a tube's in the bends, wide among the bays and wider among the stacks */
export function wideAt(l) {
  const P = PLACE;
  let w = HALF;
  w += (5.5 - HALF) * step(V_IN - 4, V_IN + 30, l) * (1 - step(P.out[0] - 40, P.out[0] - 6, l)); // deck, helix and the ramps
  w += 2.5 * step(P.helix[1] - 4, P.helix[1] + 30, l) * (1 - step(P.ramp[0] - 10, P.ramp[0] + 40, l)); // on the pier
  w += 3 * step(P.gate - 30, P.gate + 10, l) * (1 - step(P.legs[3][1] - 20, P.legs[3][1] + 20, l)); // among the stacks
  return w;
}
const halfOf = from => s => wideAt(s + from);
export const half = halfOf(D0);

// ---------------------------------------------------------------- walls
const meet = (b, hit, deep, nx, ny) => {
  if (deep <= 0) return hit;
  b.s -= nx * deep;
  b.lat -= ny * deep;
  const h = b.touch(nx, ny);
  return h && (!hit || h.v > hit.v) ? h : hit;
};
const gates = { open: () => false };
/** The road `daikoku`: its two sides, and a row of blocks across each end while its slip roads are shut */
export function walls(b) {
  let hit = null;
  for (const side of [-1, 1]) {
    const w = half(b.s, side),
      k = (half(b.s + 1, side) - half(b.s - 1, side)) / 2,
      c = 1 / hypot(1, k),
      nx = -k * c,
      ny = side * c;
    hit = meet(b, hit, (side * b.lat - w) * c + b.reach(nx, ny), nx, ny);
  }
  if (!gates.open()) {
    hit = meet(b, hit, SHUT[0] + b.reach(-1, 0) - b.s, -1, 0);
    hit = meet(b, hit, b.s + b.reach(1, 0) - SHUT[1], 1, 0);
  }
  return hit;
}
/** Where those blocks stand, on the road `daikoku`: at its two ends, just outside the covered bends. Between them the
 *  whole pier is open in an event of its own */
export const SHUT = [16, path.len - 20];
const grade = (s, lat) => path.slope(s) / (1 - path.curve(s) * lat);
// ground by place: the helix lies over itself, so the height asked for is the one nearest the last answer
let last = 0;
const CELL = 24,
  cells = new Map(),
  key = (x, z) => Math.floor(x / CELL) * 8192 + Math.floor(z / CELL);
for (let l = 0; l <= LEN; l += 3) {
  const p = line.at(l),
    k = key(p.x, p.z);
  cells.has(k) ? cells.get(k).push([p.x, p.z, p.y]) : cells.set(k, [[p.x, p.z, p.y]]);
}
/** Height of the ground under a point, for smoke and tyre marks: the road where there is one near, else the pier */
function ground(x, z) {
  let best = 0,
    d = 1e9,
    flat = 1e9;
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      for (const c of cells.get(key(x + i * CELL, z + j * CELL)) || []) {
        const far = hypot(c[0] - x, c[1] - z),
          q = far + abs(c[2] - last) * 3;
        if (far < 12.5 && q < d) ((d = q), (flat = far), (best = c[2]));
      }
  return flat < 12.5 ? (last = best) : 0;
}
/** The car is at s of the road `daikoku`: the floor asked about next is the one at its height (the world says so every frame) */
const floor = s => (last = path.y(clamp(s, 0, path.len)));
/** The mirror in the road is level: only down on the pier */
const mirror = s => step(SPOT.helix[1] + 20, SPOT.helix[1] + 90, s) * (1 - step(SPOT.ramp[0] - 80, SPOT.ramp[0] - 10, s));
/** Under a roof? Only in the two bends, which the slip roads' own ends look after */
const roofed = () => 0;
for (const p of [path, down, up, line]) {
  const w = halfOf(p.from || 0);
  p.room = (s, side) => w(s, side) - 0.35;
  // the chase cameras stand higher on the deck and the first turn of the helix: the car park below is what one comes here for
  p.rise = s => {
    const l = s + (p.from || 0),
      P = PLACE;
    return 2.7 * step(P.deck[0] + 6, P.deck[1] + 6, l) * (1 - step(P.helix[0] + 200, P.helix[0] + 262, l));
  };
  // the camera at a wheel stays inside the wall, and over its foot when the car leans on it
  p.keep = (q, s) => {
    let c = p.at(s);
    c = p.at(s + (q.x - c.x) * sin(c.a) - (q.z - c.z) * cos(c.a));
    const lat = (q.x - c.x) * cos(c.a) + (q.z - c.z) * sin(c.a),
      over = abs(lat) - w(s, 1) + 0.1;
    if (over <= 0) return;
    q.x -= (lat < 0 ? -1 : 1) * cos(c.a) * over;
    q.z -= (lat < 0 ? -1 : 1) * sin(c.a) * over;
  };
  p.top = s => {
    const l = s + (p.from || 0);
    if (l < V_IN + 2 || l > LEN - V_OUT - 2) return 4.6;
    // under the turn above, under the deck at the foot of the helix and under the Wangan: nothing higher than a lorry
    const P = PLACE,
      TURN = 2 * PI * HELIX,
      low = max(
        step(P.helix[0] + TURN - 40, P.helix[0] + TURN - 10, l) * (1 - step(P.helix[1] + 30, P.helix[1] + 60, l)),
        1 - min(1, abs(l - P.under) / 40),
      );
    return 4.6 + (60 - 56.4 * min(1, low * 2)) * min(1, min(l - V_IN, LEN - V_OUT - l) / 14);
  };
}
/** What js/places.js and the campaign ask of a road of the big map */
export const road = {
  path,
  half,
  lane: () => 2.1,
  lanes: () => 1,
  laneAt: i => 2.1 + i * 3.3,
  walls,
  grade,
  ground,
  floor,
  mirror,
  roofed,
  nearest: () => null,
  blocks: [],
  from: null,
  till: null,
  len: path.len,
  quiet: true, // no traffic down here
  island: true, // no way in or out but its slip roads
  slip: true, // ask the slip roads after every step (js/campaign.js `drive`)
};

// ---------------------------------------------------------------- the ends: each slip road has a twin down here
/** The other world's end of a slip road: the same covered bend metre for metre, on the line of the pier */
function twin(X, id, p, u0, first) {
  const R = {
    id,
    di: DAIKOKU,
    name: X.name,
    jp: X.jp,
    path: p,
    u0,
    end: 'c',
    half: halfOf(p.from),
    lane: () => 0,
  };
  const Y = {
    id,
    far: true,
    quiet: true,
    pier: true,
    exit: !X.exit,
    f: X.f,
    ring: 'daikoku',
    ringPath: line,
    street: '-',
    name: X.name,
    jp: X.jp,
    tint: X.tint,
    at: 0,
    n: -1e9,
    un: X.exit ? 1e9 : -1e9, // it has no tip: it never meets a road beside it
    uh: u0,
    z0: -1e9,
    zs: -1e9,
    ze: -1e9,
    edge: [0, 0],
    edge0: 0,
    len: X.len,
    cover: X.cover,
    mid: X.mid,
    H: X.H,
    V: X.V,
    L: X.L,
    h: p,
    rh: R,
    rc: X.rh,
    other: X,
    drop: HIGH,
  };
  R.ramp = Y;
  X.other = Y;
  X.pier = true;
  X.roads = Y.roads = first ? [R, X.rh] : [X.rh, R];
  return Y;
}
const road7 = (X, id) => ({
  id,
  di: wangan.WANGAN,
  name: `${X.name} ${X.exit ? 'exit' : 'ramp'}`,
  jp: X.jp,
  path: X.h,
  ramp: X,
  u0: X.uh,
  end: 'h',
  half: (s, sd) => (sd > 0 && (X.un - X.uh - s) * X.f > 0 ? HALF + 40 : HALF),
  lane: () => 0,
});
A.rh = road7(A, 'daikoku-off');
B.rh = road7(B, 'daikoku-on');
A.rc = null;
const A8 = twin(A, 'daikoku-down', down, A.cover[0], false),
  B8 = twin(B, 'daikoku-up', up, B.cover[0] - TAIL, true);
A.rc = A8.rh;
B.rc = B8.rh;
/** The slip roads and their twins, for RAMPS, and all their roads, for ROADS (js/net.js) */
export const SLIPS = [A, A8, B8, B],
  UP = [A, B], // the two up on the Wangan
  DOWN8 = [A8, B8], // and their twins on the pier
  ENDS = [A.rh, A8.rh, B8.rh, B.rh];
// real places on the Wangan, for the route and the map
A.real = { n: OUT.real(A.n), z0: OUT.real(A.z0), zone: [OUT.real(A.zs) - 3, OUT.real(A.ze)] };
B.real = { n: HOME.real(B.n), z0: HOME.real(B.z0), zone: [HOME.real(B.ze), HOME.real(B.zs) + 3] };
// and where each twin's road is one with the road `daikoku`
A8.real = { n: LAP / 2 };
B8.real = { n: path.len - LAP / 2 };
A8.rh.tip = down.len - LAP / 2;
B8.rh.tip = LAP / 2;
A8.un = 1e9;

/** From the Wangan: metres to the middle of the first covered bend, where the world changes, and whether one is driving there */
export function towards(road, s, face) {
  if (road === A.rh.id) return { d: A.mid - s, toward: face > 0 };
  if (road !== 'wangan' || s > A.real.n + 5) return { d: Infinity, toward: false };
  return { d: A.real.n - s + A.mid - A.un, toward: face > 0 };
}
/** From the pier: the same to the middle of the second one */
export function homewards(road, s, face) {
  const l = road === B8.rh.id ? s + up.from : road === 'daikoku' ? s + D0 : -1;
  return l < 0 ? { d: Infinity, toward: false } : { d: LEN - V_OUT / 2 - l, toward: face > 0 };
}

/** Along one line the car only changes the road it counts on: from the bend's road to the pier's and back. Returns the road
 *  to be on, with b.s counted on it, or null (js/onramps.js `move`) */
function hand(b, R) {
  const l = b.s + R.path.from;
  let to = null;
  if (R === A8.rh) to = l > D0 + LAP - 6 ? road_ : null;
  else if (R === B8.rh) to = l < D1 - LAP + 6 ? road_ : null;
  else if (l < D0 + 6) to = A8.rh;
  else if (l > D1 - 6) to = B8.rh;
  if (!to) return null;
  b.s = l - to.path.from;
  return to.id;
}
let road_ = null;
/** js/net.js gives the road `daikoku` its entry in ROADS, and says whom to ask whether slip roads are open */
road.joined = (R, open) => {
  road_ = R;
  gates.open = open;
  for (const r of [R, A8.rh, B8.rh]) r.next = b => hand(b, r);
};

// ---------------------------------------------------------------- the Wangan's own walls where the two lanes open
const blocked = (b, X) => {
  // slip roads are shut in an event: a row of blocks across the lane at its tip, as at the Wangan's other slip road.
  // (b is counted the slip road's way: the lane lies on its left, before the tip of an exit and after that of an entry)
  if (b.lat > -EDGE - 0.35) return null;
  const f = X.f,
    deep = 0.6 + f * (b.s - X.n) + b.reach(f, 0);
  if (deep <= 0 || deep >= 3) return null;
  b.s -= f * deep;
  return b.touch(f, 0);
};
/** For js/wangan.js: the hit or null near one of the two lanes, undefined elsewhere. A side without a lane keeps the Wangan's own wall */
export function beside(b, open) {
  const inA = b.s > A.real.zone[0] && b.s < A.real.zone[1],
    inB = b.s > B.real.zone[0] && b.s < B.real.zone[1];
  if (!inA && !inB) return undefined;
  let hit = null;
  for (const [X, on, side] of [
    [A, inA, -1],
    [B, inB, 1],
  ]) {
    let h;
    if (on)
      h = X.fr.with(b, q => {
        let t = ringWalls(q, X, true);
        if (!open) t = blocked(q, X) || t;
        return t;
      });
    else h = meet(b, null, side * b.lat + b.reach(0, side) - wangan.half(b.s), 0, side);
    if (h && (!hit || h.v > hit.v)) hit = h;
  }
  return hit;
}
wangan.road.beside(beside);
/** Up on the Wangan: is its own wall left out at this edge? (side -1 left, 1 right) */
export const openAt = (s, side) => {
  const X = side < 0 ? A : B;
  return s > min(X.real.z0, X.real.n) - 2 && s < max(X.real.z0, X.real.n) + 2;
};
const Q = {};
/** How far a point of the Wangan's world is from the nearer of the two slip roads up there */
export function clearOf(x, z) {
  let d = 1e9;
  for (const X of [A, B]) {
    const q = project(X.h, x, z, X.h.len / 2, X.h.len, Q);
    d = min(d, hypot(q.lat, max(0, -q.s, q.s - X.h.len)));
  }
  return d;
}
/** Would a lamp of the Wangan's own stand in one of the lanes, or in a slip road where it leaves? */
export function inWay(s, side) {
  const X = side < 0 ? A : B,
    p = wangan.path.pos(s, side * (wangan.half(s) + 0.85));
  return (s > min(X.real.z0, X.real.n) - 8 && s < max(X.real.z0, X.real.n) + 8) || clearOf(p.x, p.z) < HALF + 3;
}
/** The slip road whose lane is open beside this s of the Wangan, or null */
export const laneAt = s => [A, B].find(X => s > X.real.zone[0] && s < X.real.zone[1]) || null;
/** The Wangan's edge on the side of a lane, metres from its middle (for whoever draws it or keeps a camera inside) */
export const edgeAt = (X, s) => edge(X, X.fr.s(s), -99) + SHIFT;

/** Brighter than the open road: a pier under sodium lamps, haze over the water */
export const LOOK = {
  sky: ['#d08868', '#74589a', '#2e3a80', '#101a50', '#060a26'],
  amb: ['#5c66a8', '#403a56'],
  fog: [0.0011, 1.3, 0.7],
  moon: [-0.42, 0.4, -0.81],
};
