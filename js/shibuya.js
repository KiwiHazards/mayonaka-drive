// Shibuya and Harajuku (di 12): from Aoyama down the avenue of trees, through Harajuku to the great crossing, under the railway, up
// Dogenzaka, over the hill of the small hotels and down to Yamate-dori. One road through all of it: the other ways into the crossing
// are there to look at, shut by rails with people behind them. Pure data and maths (Node too): its line, height and width, the places
// along it, the slip road that brings you here from Shinjuku. s counts from the Aoyama end: whoever comes in drives towards higher s.
// Its look: js/districts/shibuya.js
import { TUN } from './road.js';
import { farRoad, IN_TUNNEL, FIRST } from './farroad.js';
import { ringWalls, beside, edge } from './ramps.js';

export const SHIBUYA = 12;
const { PI, abs, min, max, round } = Math;

// ---------------------------------------------------------------- the line
/** Straight on so many metres, or round to a heading with a radius; a name marks where that piece begins. 0 north, 90 east */
const LINE = [
  [430],
  [66, 260],
  [150],
  [28, 95, 'omote'],
  [960, 0, 'avenue'], // Omotesando, between the trees
  [88, 58, 'jingu'], // the corner at Jingumae
  [330, 0, 'harajuku'],
  [142, 80],
  [150, 0, 'cat'], // a lane between small shops
  [104, 70],
  [120],
  [150, 78],
  [60],
  [128, 210, 'koen'], // Koen-dori falls to the crossing, the steps of Spain-zaka on its right
  [330],
  [120, 0, 'cross'], // the great crossing
  [130, 0, 'gado'], // under the railway
  [172, 105],
  [90],
  [222, 170, 'dogen'], // Dogenzaka climbs
  [280],
  [262, 120],
  [70, 0, 'hotels'], // the hill of the small hotels, narrow
  [196, 62],
  [90],
  [268, 58],
  [110],
  [232, 90],
  [90],
  [284, 120, 'down'],
  [300],
  [262, 230, 'yamate'], // Yamate-dori, wide again
  [430],
  [284, 420],
  [420],
];
/** s at the start of every named piece, and the length of it all, by the same sums as js/farroad.js */
const AT = {},
  LEN = (() => {
    let h = (TUN + 30) / 200,
      n = TUN + 30;
    for (const [a, r, name] of LINE) {
      if (name) AT[name] = n;
      if (!r) {
        n += a;
        continue;
      }
      const turn = (a * PI) / 180 - h;
      n += round(abs(turn) * r);
      h += turn;
    }
    return n + TUN + 30;
  })();
const C = AT.cross + 60; // the middle of the great crossing
/** Places by metres from Aoyama */
export const PLACE = {
  join: 560, // the slip road from Shinjuku is one with the kerb lane from here
  avenue: [AT.avenue + 10, AT.jingu - 24],
  bridge: AT.avenue + 520, // the footbridge over the avenue
  jingu: AT.jingu + 24, // the corner with the clock
  arch: AT.harajuku + 150, // the arch over the shopping lane, on the right
  station: AT.harajuku + 262, // the old wooden station, on the left
  cat: [AT.cat + 6, AT.koen - 20],
  steps: AT.koen + 150, // the steps of Spain-zaka, on the right
  cross: C,
  gado: [AT.gado + 14, AT.gado + 124], // under the tracks
  dogen: AT.dogen,
  hotels: [AT.hotels, AT.down + 20],
  yamate: AT.yamate,
  fuel: AT.yamate + 330, // the petrol station
};
export const CROSS = 17; // metres the crossing is wider than the street, on each side
/** Hills: [from, to, metres up, metres it takes to bend]. Whole metres, so that the sums come out even */
const HILLS = [
  [700, 900, 7, 60],
  [AT.avenue + 60, AT.avenue + 480, -9, 90], // the avenue dips
  [AT.avenue + 520, AT.jingu - 20, 11, 90],
  [AT.koen - 30, C - 130, -9, 90],
  [AT.dogen - 10, AT.hotels - 10, 24, 90],
  [AT.hotels + 90, AT.hotels + 330, 5, 60],
  [AT.down - 40, AT.yamate + 40, -29, 90],
];
const climb = [[0, 0]];
for (const [a, b, h, k] of HILLS) {
  const g = h / (b - a - k);
  climb.push([a, 0], [a + k, g], [b - k, g], [b, 0]);
}
climb.push([20000, 0]);
/** Narrower than two lanes each way: one lane, and a car's width to the kerb */
const NARROW = 5 - IN_TUNNEL;
const slip = { X: null, open: () => false };
export const road = farRoad({
  line: LINE.map(([a, r]) => (r ? [a, r] : [a])),
  climb,
  zero: 0,
  more: [
    [TUN + 30, 780, 0.4, 40], // as wide as the ring where the slip road joins, so that one set of sums does for both
    [AT.cat - 14, AT.koen - 4, NARROW, 34],
    [C - 62, C + 62, CROSS, 36],
    [AT.hotels - 20, AT.yamate + 10, NARROW, 44],
  ],
  roof: [PLACE.gado],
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
// the camera may stand over the lane from Shinjuku, as the car does
road.path.room = (s, side) =>
  road.half(s, side) - 0.35 + (side < 0 && slip.X && beside(slip.X, s) ? max(0, edge(slip.X, s, -99) - road.half(s, -1)) : 0);
// under the crowns of the avenue, and under its footbridge (js/cams.js: only the drone flies that high)
{
  const { path } = road,
    { top } = path,
    past = (s, a, b) => max(a - s, s - b, 0);
  path.top = s =>
    min(
      top ? top(s) : 99,
      5.6 + past(s, ...PLACE.avenue) * 0.3,
      5.6 + past(s, ...PLACE.gado) * 0.3,
      4.9 + past(s, PLACE.bridge - 4, PLACE.bridge + 4) * 0.16,
    );
}
const wide = road.lanes;
Object.assign(road, {
  narrow: true, // what stands at the kerb elsewhere stands closer in here (js/campaign.js)
  lanes: s => min(2, wide(s)), // nobody drives round the edge of the crossing
  lane: () => FIRST,
  thin: 1.25, // more people about than anywhere else, and slower
  calm: 0.6,
  most: 15,
});
// the crossing, the railway and Aoyama are level: there the wet street shows what stands on it, from a few steps on
const LEVEL = [
  [-1e4, 690],
  [C - 130, AT.dogen - 10],
];
road.mirror = s =>
  min(
    1,
    LEVEL.reduce((m, [a, b]) => max(m, min((s - a - 12) / 50, (b - 12 - s) / 50)), 0),
  );
export const { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror } = road;

/** The slip road from Shinjuku (js/ramps.js `link`): off the expressway in the bend after the first towers, round a covered bend and
 *  on to the kerb lane at Aoyama. The lane opens where the kerb of the expressway is free: after the cat at 1205, before the box at 1430 */
export const LINK = {
  id: 'shibuya',
  name: 'Shibuya',
  jp: '渋谷',
  tint: '#ff6ac8',
  from: {
    ring: 'shinjuku',
    at: 2108,
    lane: 0,
    taper: 50,
    boards: [
      [-200, '200 m'],
      [-60, ''],
    ],
    high: [[36, 0]],
  },
  to: { ring: 'shibuya', at: PLACE.join, high: [[30, 0]] },
  map: [0.48, 0.96], // how the map bends it
  cover: [
    [16, 0],
    [-60, 60],
    [300, 0], // the change of world is in the middle of this straight: a bend at either end hides both mouths
    [-30, 110],
    [16, 0],
  ],
  pace: 19, // how fast its traffic goes under the cover, m/s
  drop: [0.01, 0.045],
};

// where the player is or will be: what stands there is built first (js/districts/shibuya.js)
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

/** A clear night over a city that is still up: pink low down, violet, then blue */
export const LOOK = {
  sky: ['#c06aa8', '#7a4aa8', '#38308a', '#161c58', '#070a2c'],
  amb: ['#5c5cb0', '#48345c'],
  fog: [0.0011, 1.3, 0.55],
  moon: [0.5, 0.42, -0.76],
};
