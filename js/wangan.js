// The Wangan line (di 7): from Tokyo Bay along the water to Yokohama, 14 km, three lanes each way. Pure data: its line, height,
// lanes, the toll gate's islands, where things stand, and the slip road that brings you here from Odaiba. Its look: js/districts/wangan.js
import { TUN } from './road.js';
import { farRoad } from './farroad.js';
import { ringWalls } from './ramps.js';

export const WANGAN = 7;
/** The open road from the tunnel under the city (s = 0, the way back) to Yokohama: 0 is north, 90 east. Bends for 300 km/h and more */
const LINE = [
  [770],
  [112, 1500],
  [900],
  [97, 2000],
  [1700],
  [118, 1800],
  [1300],
  [100, 2200],
  [1100],
  [124, 1600],
  [1900],
  [108, 2000],
  [1200],
  [128, 1500],
  [900],
];
const LEN = 14515; // tools/places.mjs measures it
/** Places by metres from the city */
export const PLACE = {
  join: 590, // the slip road from Odaiba is one with the kerb lane from here
  three: 700, // three lanes each way from here on
  port: [1250, 2150], // container quays on the left
  toll: 2330, // the toll gate: islands between the lanes
  airport: [3100, 4750], // the runway beside the road, planes coming in across it
  tube: [5330, 6520], // the tunnel under the water
  works: [6750, 8450], // the refinery
  bridge: [9443, 10850], // the two bridges in a row, 26 m up
  towers: [9600, 10000, 10300, 10700],
  city: [11200, 12700], // Yokohama across the water
  daikoku: 12950, // the way off to Daikoku pier will leave here, on the left
  shut: LEN - TUN - 72, // in an event the road ends here: blocks right across, before the tunnel to the coast road (js/shonan.js)
  gantries: [1050, 2900, 4900, 6640, 8700, 11050, 12500],
  traps: [3600, 5925, 10150],
};
/** The toll gate's islands: one in the middle and one on each lane line, short and narrow, a booth on each */
export const ISLE = [-7.05, -3.75, 0, 3.75, 7.05].map(l => [PLACE.toll - 7, PLACE.toll + 7, l - (l ? 0.3 : 0.45), l + (l ? 0.3 : 0.45)]);
// No wall between the two ways on the bridges: as everywhere in the campaign the middle is open, so that a car facing the
// wrong way can turn round where the line says, and nothing stands a hand from the inner lane at top speed
/** The slip road from Tokyo Bay (js/ramps.js `link`): off the boulevard on Odaiba, round a covered bend, on to the kerb lane here */
export const LINK = {
  id: 'wangan',
  name: 'Wangan, Yokohama',
  jp: '湾岸線 横浜',
  tint: '#ffd24a',
  // The one stretch of the boulevard's kerb with room: after the drift zone's last gate (2070) and before the cat by the
  // tunnel (2245), 30 m clear of both. So the lane opens in 50 m and does not run beside the others first, and the boards
  // stand where they hide no gate: [metres before the opening, what it says]
  from: {
    ring: 'bay',
    at: 2153,
    lane: 0,
    taper: 50,
    boards: [
      [-250, '250 m'],
      [-15, ''], // behind that gate, so that its own board is read first
    ],
    high: [[36, 0]],
  },
  to: { ring: 'wangan', at: PLACE.join, high: [[30, 0]] },
  cover: [
    [16, 0],
    [-90, 90],
    [16, 0],
  ],
  // level beside both roads, down under the cover and a little more beyond it: [metres before the cover, gradient...]
  drop: [0.032, 0.05],
};
const slip = { X: null, open: () => false, more: [] };
export const road = farRoad({
  line: LINE,
  // level but for two places: down under the water and up over the bridges
  climb: [
    [0, 0],
    [5250, 0],
    [5400, -0.04],
    [5700, -0.04],
    [5850, 0],
    [5950, 0],
    [6100, 0.04],
    [6400, 0.04],
    [6550, 0],
    [8600, 0],
    [8700, 0.035],
    [9343, 0.035],
    [9443, 0],
    [10850, 0],
    [10950, -0.035],
    [11593, -0.035],
    [11693, 0],
    [LEN + 9, 0],
  ],
  zero: 400,
  lanes: [[PLACE.three, LEN - TUN, 3, 120]],
  // as wide as the ring where the slip road joins, so that one set of sums does for both; a little room round the toll gate
  more: [
    [TUN + 30, PLACE.three + 40, 0.4, 40],
    [PLACE.toll - 150, PLACE.toll + 150, 0.9, 110],
  ],
  roof: [PLACE.tube],
  blocks: ISLE,
  gates: [[PLACE.shut, 1]],
  own(b) {
    const { X } = slip;
    // (other lanes that open off it further out: js/daikoku.js)
    for (const f of slip.more) {
      const h = f(b, slip.open());
      if (h !== undefined) return h;
    }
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
/** Where the traffic comes to an end while those blocks stand there, or null (js/fartraffic.js) */
road.stop = () => (road.open() ? null : PLACE.shut);
/** js/net.js tells the road which slip road joins it, and whom to ask whether slip roads are open */
road.joined = (X, open) => Object.assign(slip, { X, open });
road.slip = slip;
/** Somebody else's lane beside it: f(b, open) gives the hit or null where it has a say, undefined elsewhere */
road.beside = f => slip.more.push(f);
export const { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror, roofed } = road;
/** Brighter than the hills: the glow of two cities over the water, haze low down */
export const LOOK = {
  sky: ['#c8787a', '#6a5aa0', '#2c3a84', '#101a52', '#060a28'],
  amb: ['#5a66aa', '#3c3a58'],
  fog: [0.00062, 1.4, 0.6],
  moon: [-0.5, 0.36, -0.79],
};
