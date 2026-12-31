// Asakusa and the river (di 13): in from Higashi-Ginza among the small houses, through lanes one car wide each way, under the red gate
// with its great lantern, along the street of closed shops to the temple, and then three times over the Sumida, by a red, a blue and
// a yellow bridge, with a road down at the water between each two. One road through all of it. Pure data and maths (Node too): its
// line, height and width, the places along it, the slip road that brings you here from Harumi-dori, the night of the paper lanterns.
// s counts from the north west end: whoever comes in drives towards higher s. Its look: js/districts/asakusa.js
import { TUN } from './road.js';
import { farRoad, IN_TUNNEL, FIRST } from './farroad.js';
import { ringWalls, beside, edge } from './ramps.js';

export const ASAKUSA = 13;
const { PI, abs, min, max, round } = Math;

// ---------------------------------------------------------------- the line
/** Half the river's width, and how far from the middle of it the road along the water lies */
export const RIVER = 38,
  BANK = 50;
const TURN = 30, // the corner at either end of a bridge
  OFF = 66; // it begins so far from the middle of the river
const SWAY = 42.09; // from the corner (96 m out) to the water (50 m out): two bends of 90 m, one against the other
/** Straight on so many metres, or round to a heading (degrees) with a radius; the name marks where that piece begins.
 *  0 is across the river, -90 along it */
const go = (m, name) => ({ m, name }),
  to = (deg, r, name) => ({ deg, r, name });
const LINE = [
  go(420, 'start'),
  to(80, 260),
  go(70, 'lanes'), // between small houses, corner after corner
  to(14, 25),
  go(74),
  to(106, 24),
  go(88),
  to(52, 30),
  go(44),
  to(128, 24),
  go(70),
  to(34, 27),
  go(92),
  to(112, 25),
  go(116),
  to(0, 36),
  go(152, 'avenue'), // wide, straight at the red gate
  go(296, 'shops'), // the street of closed shops
  to(90, 36, 'temple'), // round the temple, which lies on the left
  go(92),
  to(0, 36, 'south'),
  go(292, 'red'), // past the pagoda and up on to the red bridge
  to(-90, TURN),
  to(-90 - SWAY, 90),
  to(-90, 90),
  go(330, 'east'), // down at the water, the tower ahead
  to(-90 + SWAY, 90),
  to(-90, 90),
  to(-180, TURN),
  go(2 * OFF, 'blue'),
  to(-90, TURN),
  to(-90 + SWAY, 90),
  to(-90, 90),
  go(270, 'west'), // the terrace on the other bank
  to(-90 - SWAY, 90),
  to(-90, 90),
  to(0, TURN),
  go(2 * OFF + 40, 'yellow'),
  to(-72, 70, 'tower'), // round the foot of the tower
  go(150),
  to(-20, 120),
  go(200),
  to(-76, 160),
  go(150),
];
/** s at the start of every named piece, and the length of it all, by the same sums as js/farroad.js */
const AT = {},
  LEN = (() => {
    let h = (TUN + 30) / 200,
      n = TUN + 30;
    for (const { m, deg, r, name } of LINE) {
      if (name) AT[name] = n;
      if (m) {
        n += m;
        continue;
      }
      const turn = (deg * PI) / 180 - h;
      n += round(abs(turn) * r);
      h += turn;
    }
    return n + TUN + 30;
  })();
/** The middle of each bridge */
const RED = AT.red + 292 - OFF,
  BLUE = AT.blue + OFF,
  YELLOW = AT.yellow + OFF;
/** Places by metres from the north west end */
export const PLACE = {
  join: 560, // the slip road from Harumi-dori is one with the kerb lane from here
  lanes: [AT.lanes, AT.avenue - 30],
  bath: AT.lanes + 150, // the public bath with its chimney
  avenue: AT.avenue,
  gate: AT.avenue + 136, // the red gate with the great lantern
  shops: [AT.shops + 4, AT.temple - 6],
  temple: AT.temple,
  south: AT.south,
  pagoda: AT.south + 78,
  red: RED,
  blue: BLUE,
  yellow: YELLOW,
  east: [AT.east, AT.east + 330],
  west: [AT.west, AT.west + 270],
  tower: AT.tower,
};
/** A bridge: metres up, and how far from its middle the slope begins and ends */
export const DECK = 4.6,
  RISE = [26, 150];
const climb = [[0, 0]];
for (const c of [RED, BLUE, YELLOW]) {
  const k = 40,
    g = DECK / (RISE[1] - RISE[0] - k);
  climb.push([c - RISE[1], 0], [c - RISE[1] + k, g], [c - RISE[0] - k, g], [c - RISE[0], 0]);
  climb.push([c + RISE[0], 0], [c + RISE[0] + k, -g], [c + RISE[1] - k, -g], [c + RISE[1], 0]);
}
climb.push([20000, 0]);
/** Narrower than two lanes each way: one lane, and a car's width to the kerb */
const NARROW = 5 - IN_TUNNEL;
const slip = { X: null, open: () => false };
export const road = farRoad({
  line: LINE.map(({ m, deg, r }) => (m ? [m] : [deg, r])),
  climb,
  zero: 0,
  more: [
    [TUN + 30, 780, 0.4, 40], // as wide as the ring where the slip road joins, so that one set of sums does for both
    [AT.lanes - 10, AT.avenue + 6, NARROW, 40],
    [AT.avenue + 30, AT.avenue + 126, 2.2, 46], // a square in front of the gate
    [AT.avenue + 96, AT.red + 40, NARROW, 36], // through the gate, between the shops, round the temple
  ],
  gates: [
    [TUN - 40, -1],
    [LEN - TUN + 40, 1],
  ],
  own(b) {
    const { X } = slip;
    if (!X || b.s < X.zs - 3 || b.s > X.ze) return undefined;
    let hit = ringWalls(b, X);
    // in an event the slip road is shut: a row of blocks across its mouth
    if (!slip.open() && b.lat < -8.5) {
      const deep = X.n + 0.6 - b.s + b.reach(-1, 0);
      if (deep > 0 && deep < 3) {
        b.s += deep;
        hit = b.touch(-1, 0) || hit;
      }
    }
    return hit;
  },
});
/** js/net.js tells the road which slip road joins it, and whom to ask whether slip roads are open */
road.joined = (X, open) => Object.assign(slip, { X, open });
road.slip = slip;
// the camera may stand over the lane from Harumi-dori, as the car does
road.path.room = (s, side) =>
  road.half(s, side) - 0.35 + (side < 0 && slip.X && beside(slip.X, s) ? max(0, edge(slip.X, s, -99) - road.half(s, -1)) : 0);
// under the great lantern, under the arches of the red bridge (js/cams.js: only the drone flies that high)
{
  const { path } = road,
    { top } = path,
    past = (s, a, b) => max(a - s, s - b, 0);
  path.top = s => min(top ? top(s) : 99, 4.5 + past(s, PLACE.gate - 5, PLACE.gate + 5) * 0.3);
}
Object.assign(road, {
  narrow: true, // what stands at the kerb elsewhere stands closer in here (js/campaign.js)
  lane: () => FIRST,
  thin: 1.35, // a quiet part of town
  calm: 0.62,
  most: 12,
});
// where the street is level it shows what stands on it. The river does everywhere (js/districts/asakusa.js): it lies below the bridges
const HIGH = [RED, BLUE, YELLOW].map(c => [c - RISE[1], c + RISE[1]]);
/** 1 where the road is level, 0 up on a bridge */
export const level = s => min(1, ...HIGH.map(([a, b]) => max(0, min(1, max((a - s) / 30, (s - b) / 30)))));
road.mirror = () => 1;
export const { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror } = road;

// ---------------------------------------------------------------- the river, as a frame of its own
/** Its middle line runs through the middles of the three bridges: u metres up the river from the red one, v to its right (the tower's side) */
const O = path.at(RED),
  U0 = path.at(YELLOW),
  LONG = Math.hypot(U0.x - O.x, U0.z - O.z);
export const FLOW = { x: O.x, z: O.z, ux: (U0.x - O.x) / LONG, uz: (U0.z - O.z) / LONG, long: LONG, blue: 0 };
export const onRiver = (u, v) => ({ x: FLOW.x + FLOW.ux * u - FLOW.uz * v, z: FLOW.z + FLOW.uz * u + FLOW.ux * v });
export const riverAt = (x, z) => {
  const a = x - FLOW.x,
    b = z - FLOW.z;
  return { u: a * FLOW.ux + b * FLOW.uz, v: -a * FLOW.uz + b * FLOW.ux };
};
FLOW.blue = riverAt(path.at(BLUE).x, path.at(BLUE).z).u;
export const WATER = -1.15; // its surface

/** The slip road from Harumi-dori (js/ramps.js `make`): the street goes on past its last crossing at Showa-dori, runs into a house and
 *  under the city, and comes up beside the kerb lane out here. Level all the way: both ends are streets */
export const SITE = {
  id: 'asakusa-in',
  exit: false,
  ring: 'asakusa',
  at: PLACE.join,
  street: 'harumi',
  name: 'Asakusa',
  jp: '浅草',
  tint: '#ff7a4a',
  way: '浅草方面', // over its mouth
  sign: 60, // metres before the last crossing: the board that announces it
  deck: 0,
  lane: 45,
  high: [[30, 0]],
  cover: [
    [16, 0],
    [-60, 70],
    [350, 0], // the change of world is in the middle of this straight: a bend at either end hides both mouths
    [48, 90],
    [16, 0],
  ].map(q => (q[1] ? [round((abs(q[0]) * PI * q[1]) / 180), (q[0] < 0 ? -1 : 1) / q[1]] : q)),
  low: [[64, 0]],
  pace: 18, // how fast its traffic goes under the cover, m/s
  map: [1, 0.7], // how the map bends it
};

// ---------------------------------------------------------------- the night of the paper lanterns
export const LANTERNS = 5; // once a week, on Friday by the player's own date
const night = { forced: null };
/** For tests and stills: true, false, or null for the calendar */
export const force = v => (night.forced = v);
/** Do lanterns float on the river tonight? now: milliseconds; a night lasts until morning, as in js/nightly.js */
export function lanternNight(now) {
  if (night.forced != null) return night.forced;
  if (globalThis.location && new URLSearchParams(location.search).has('dev')) return false; // so that tests do not turn with the calendar
  return new Date(now - 6 * 36e5).getDay() === LANTERNS;
}
/** What the place's card says that night instead of its name alone (js/placecard.js) */
road.tonight = now => (lanternNight(now) ? 'Asakusa, night of paper lanterns' : '');

// where the player is or will be: what stands there is built first (js/districts/asakusa.js)
const spot = { put: null, s: 0 };
road.expect = s => (spot.put = s);
export const begin = () => ((spot.s = spot.put ?? PLACE.join - 60), (spot.put = null));
export const nextPart = rest => {
  const away = ([a, b]) => max(a - spot.s, spot.s - b, 0);
  return rest.reduce((k, p, i) => (away(p) < away(rest[k]) ? i : k), 0);
};
road.tick = camp => {
  spot.s = camp.body.s;
};

/** A clear summer night over low roofs: rose over the horizon, deep blue above, and more stars than in Shibuya */
export const LOOK = {
  sky: ['#c8786a', '#7c4c86', '#38347e', '#151c52', '#060a28'],
  amb: ['#565aa6', '#4a3650'],
  fog: [0.001, 1.25, 0.6],
  moon: [-0.52, 0.4, 0.75],
};
