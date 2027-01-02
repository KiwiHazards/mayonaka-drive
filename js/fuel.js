// Fuel, as data and rules only (Node too): how much a car carries and burns, the eight petrol stations and their walls, what they ask,
// and the save. In the game: js/fuel-world.js, on the screen: js/fuel-ui.js. All of it counts only in free roam and only while the house
// rule `camp.house.fuel` is on; without it the stations are part of the city and nothing else.
import { ROAD, plan } from './net.js';
import { farOf } from './places.js';
import { half as passHalf } from './passroad.js';

const { abs, max, min, round, sin, cos } = Math,
  clamp = (v, a, b) => min(b, max(a, v));

// ---------------------------------------------------------------- the two chains
export const CHAINS = {
  // the morning red: cream, vermilion and yellow
  akatsuki: {
    name: 'Akatsuki',
    jp: 'アカツキ石油',
    kanji: '暁',
    main: '#ff4a2a',
    second: '#ffc23a',
    paper: '#fff4e2',
    suit: '#d8402a',
    light: [1, 0.95, 0.86],
  },
  // between the waves: white, sea green and navy
  namima: {
    name: 'Namima',
    jp: 'ナミマ石油',
    kanji: '波間',
    main: '#19b9b0',
    second: '#2a5ad8',
    paper: '#eefaff',
    suit: '#1a8f98',
    light: [0.88, 0.97, 1],
  },
};

/** The stations. side: which kerb, seen towards higher s. L: half the length of the opening. yen: a litre of regular */
export const STATIONS = [
  {
    id: 'fuel-tower',
    name: 'Akatsuki, Tower View',
    jp: '芝公園前給油所',
    road: 'roppongi',
    s: 1120,
    side: 1,
    L: 11.8,
    chain: 'akatsuki',
    yen: 152,
  },
  { id: 'fuel-pier', name: 'Namima, Harbour', jp: '港埠頭給油所', road: 'bay', s: 795, side: 1, L: 13, chain: 'namima', yen: 146 },
  {
    id: 'fuel-electric',
    name: 'Akatsuki, Electric Town',
    jp: '外神田給油所',
    road: 'yasukuni',
    s: 838,
    side: 1,
    L: 13,
    chain: 'akatsuki',
    yen: 149,
  },
  {
    id: 'fuel-lantern',
    name: 'Namima, Lantern Row',
    jp: '晴海通り給油所',
    road: 'harumi',
    s: 127,
    side: 1,
    L: 13,
    chain: 'namima',
    yen: 148,
  },
  {
    id: 'fuel-pass',
    name: 'Namima, Foot of the Pass',
    jp: '月見峠下給油所',
    road: 'pass',
    s: 490,
    side: 1,
    L: 13,
    chain: 'namima',
    yen: 156,
  },
  {
    id: 'fuel-yamate',
    name: 'Akatsuki, Yamate-dori',
    jp: '山手通り給油所',
    road: 'shibuya',
    s: 5612,
    side: 1,
    L: 13,
    chain: 'akatsuki',
    yen: 150,
  },
  {
    id: 'fuel-fields',
    name: 'Namima, Rice Fields',
    jp: '多摩田園給油所',
    road: 'tama',
    s: 11560,
    side: 1,
    L: 13,
    chain: 'namima',
    yen: 144,
  },
  {
    id: 'fuel-shore',
    name: 'Akatsuki, Shore Road',
    jp: '湘南海岸給油所',
    road: 'shonan',
    s: 3420,
    side: -1,
    L: 13,
    chain: 'akatsuki',
    yen: 155,
  },
];
export const stationOf = id => STATIONS.find(p => p.id === id) || null;
/** How far out the kerb is there: where the road ends and the forecourt begins */
export function kerb(P) {
  const { di } = ROAD[P.road];
  if (di === 4) return passHalf(P.s, P.side);
  const far = farOf(di);
  return far ? (ROAD[P.road].far || far).half(P.s) : di === 1 || di === 2 ? 8.15 : 7.75;
}
/** The forecourt: how deep one can drive, the kerbstones in its opening with the price board (x along the road, d in from the kerb) */
export const DEEP = 9.4;
export const ISLAND = { x: 0, d: 1.45, hx: 2.7, hd: 0.5 };
/** Under the roof, where the hoses reach */
export const ROOF = { x: 9.6, from: 1.6, to: 9.7, high: 4.9 };

/** How far the ground of the forecourt lies above the road at that place: ds along the road from the middle, d in from the kerb. In town it
 *  goes up over the dropped kerb. On a hill the forecourt is level, and comes away from the road little by little */
export function lift(P, ds, d) {
  const { di, path } = ROAD[P.road],
    up = clamp(d / 0.7, 0, 1) * (di === 0 || di === 3 || di === 12 ? 0.21 : 0.07);
  if (di !== 4) return up;
  const t = clamp(d / 4.5, 0, 1);
  return up + (path.y(P.s) - path.y(P.s + ds)) * t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------- walls
let hit = null;
function meet(b, deep, nx, ny, open = 0) {
  if (deep <= 0) return;
  b.s -= nx * deep;
  b.lat -= ny * deep;
  const h = b.touch(nx, ny, open);
  if (h && (!hit || h.v > hit.v)) hit = h;
}
/** Out of a corner or a box by the shortest way. axes: [nx, ny, how deep] */
function least(b, axes, bound) {
  let best = null;
  for (const [nx, ny] of axes) {
    const d = b.reach(nx, ny) - bound(nx, ny);
    if (!(d > 0)) return;
    if (!best || d < best[0]) best = [d, nx, ny];
  }
  if (best) meet(b, ...best);
}
const mine = b => {
  const c = cos(b.psi),
    q = sin(b.psi);
  return [
    [c, q],
    [-c, -q],
    [-q, c],
    [q, -c],
  ];
};
/** Does a station's own shape count for this car? */
export const at = (P, b) => abs(b.s - P.s) < P.L + 8;
/** The walls about a station that is open: the far kerb, the kerb on both sides of the opening, the back wall, the kerbstones in the
 *  middle. Returns the hardest blow, or null */
export function walls(b, P) {
  const q = P.side,
    k = kerb(P);
  hit = null;
  meet(b, b.reach(0, -q) - b.lat * q - k, 0, -q);
  meet(b, b.reach(0, q) + b.lat * q - k - DEEP, 0, q);
  // the two blocks beside the opening: each a corner with no end
  for (const e of [-1, 1])
    least(
      b,
      [[e, 0], [0, q], ...mine(b).filter(([x, y]) => x * e >= 0 && y * q >= 0)],
      (nx, ny) => nx * (P.s + e * P.L - b.s) + ny * (q * k - b.lat),
    );
  const I = ISLAND,
    cs = P.s + I.x,
    cl = q * (k + I.d);
  if (abs(b.s - cs) < I.hx + 4)
    least(
      b,
      [[1, 0], [-1, 0], [0, 1], [0, -1], ...mine(b)],
      (nx, ny) => nx * (cs - b.s) + ny * (cl - b.lat) - abs(nx) * I.hx - abs(ny) * I.hd,
    );
  return hit;
}
/** 0: not on the forecourt, 1: on it, 2: under the roof, where it can be filled up */
export function inside(P, b) {
  const x = abs(b.s - P.s),
    d = b.lat * P.side - kerb(P);
  if (x > P.L + 1 || d < 0.2) return 0;
  return x < ROOF.x - 1.2 && d > 1.7 ? 2 : 1;
}

// ---------------------------------------------------------------- what a car carries and burns
/** Litres in a full tank: a kei car 34, a light coupe about 45, a big saloon 80 */
export const tankOf = spec => (spec.mass < 820 ? 34 : round(clamp(44 + (spec.mass - 950) * 0.036, 40, 80)));
/** How bad it is: 0 enough, 1 low, 2 on the reserve, 3 nothing left and no engine */
export const stageOf = level => (level <= 0 ? 3 : level <= RESERVE ? 2 : level < LOW ? 1 : 0);
/** Litres a second. thr 0 to 1, revs 0 to 1 of the red line, u metres a second */
export function burn(spec, thr, revs, u) {
  const engine = (spec.power / 150000) ** 0.6,
    weight = (spec.mass / 1200) ** 0.5;
  return 0.05 * (engine * (0.1 + 0.9 * clamp(thr, 0, 1) * clamp(revs, 0, 1.1)) + 0.25 * weight * (abs(u) / 30) ** 1.5);
}
export const LOW = 0.2; // the lamp comes on
export const RESERVE = 0.08; // the last of the tank: about two minutes, 4 km. After it the engine stops
export const CHASE = 0.5; // a chase uses half
export const CAN = { fee: 5000, brings: 0.2 }; // somebody brings a can
export const FILL = 7.5; // seconds from empty to full
/** The kind a car takes: the strong ones want the good one */
export const kindOf = spec => (spec.power > 125000 ? 'high' : 'regular');
export const priceOf = (P, spec) => P.yen + (kindOf(spec) === 'high' ? 18 : 0);
export const costOf = (P, spec, share) => round(tankOf(spec) * share * priceOf(P, spec));

// ---------------------------------------------------------------- the save: `state.cars[id].fuel`, thousandths, only while not full
export const levelOf = car => (Number.isInteger(car?.fuel) ? clamp(car.fuel, 0, 999) / 1000 : 1);
export function setLevel(car, level) {
  const n = clamp(round(level * 1000), 0, 1000);
  if (n >= 1000) delete car.fuel;
  else car.fuel = n;
}
/** What a save says, or undefined for a full one */
export const cleanFuel = v => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : undefined);

// ---------------------------------------------------------------- maps and guidance
/** Written each step by js/fuel-world.js for the small map: on: the rule counts now, low: below a fifth, next: the nearest station then */
export const guide = { on: false, low: false, next: null };
let pinned = null;
export const onMap = () => (pinned ||= STATIONS.map(P => ({ P, ...plan(P.road, P.s, P.side * (kerb(P) + 5)) })));
/** The next station by road. way(P): metres, or null when there is no way. */
export function nearest(way) {
  let best = null;
  for (const P of STATIONS) {
    const d = way(P);
    if (d != null && (!best || d < best.d)) best = { P, d };
  }
  return best;
}

// ---------------------------------------------------------------- what they say
export const LINES = {
  hello: [
    ['いらっしゃいませ！', 'Welcome!'],
    ['オーライ、オーライ！', 'Come on in, keep coming!'],
    ['こんばんは！', 'Good evening!'],
  ],
  fill: [
    ['満タンですね！', 'Fill her up, right!'],
    ['窓、お拭きします。', 'I will do your windows.'],
    ['いい音ですね。', 'She sounds good.'],
    ['夜道、お気をつけて。', 'Mind the wet corners tonight.'],
  ],
  bye: [
    ['ありがとうございました！', 'Thank you, come again!'],
    ['お気をつけて！', 'Drive safely!'],
  ],
  can: [['お待たせしました！', 'Sorry to keep you waiting!']],
};
