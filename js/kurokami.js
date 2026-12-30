// Kurokami mountain (di 10): a toll road that leaves the lake road of the Tama valley and climbs 420 m in nine kilometres.
// Two lanes, wide enough to be quick: a toll gate, sweeping bends through cedars, a hot spring town on a shelf half way up,
// six hairpins out of the trees, silver grass and wind, and snow on the last kilometre. Pure data and maths, so it also runs in
// Node. The metres grow from the valley up to the top.
// Its line and its height are drawn after nobody's: the mountain is made up.
import { clamp } from './kit.js';
import { TUN } from './road.js';
import { farRoad, IN_TUNNEL } from './farroad.js';
import { turnoff, LEAD } from './turnoff.js';
import * as tama from './tama.js';

export const KUROKAMI = 10,
  HALF = 5.2, // from the centre line to the edge: one lane each way and room to use it
  TOP = 420; // how much it climbs
const { abs, max, min, round, PI } = Math,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
// ---------------------------------------------------------------- its line
/** [metres straight on] or [heading in degrees, radius of the bend to it, name]. The tunnel lets one out at 94.5 degrees */
const WAY = [
  [300, 0, 'gate'],
  // the cedars: long bends one can see round
  [58, 200],
  [95, 0],
  [126, 210, 'cedars'],
  [120, 0],
  [82, 170],
  [100, 0],
  [128, 240],
  [70, 0],
  [90, 165],
  [60, 0],
  [138, 160],
  [135, 0],
  [98, 220, 'spring'],
  [55, 0],
  [44, 140],
  [110, 0],
  [112, 190],
  [70, 0],
  [76, 230],
  [95, 0],
  [132, 150, 'steps'],
  [85, 0],
  [96, 240],
  // the shelf the town stands on
  [230, 0, 'town'],
  [80, 230],
  [210, 0, 'bath'],
  [104, 200],
  [150, 0, 'bridge'],
  [92, 260],
  [150, 0],
  // six hairpins up the open side
  [12, 110],
  [235, 0],
  [172, 46, 'h1'],
  [245, 0],
  [18, 48, 'h2'],
  [240, 0],
  [176, 46, 'h3'],
  [250, 0],
  [10, 50, 'h4'],
  [235, 0],
  [170, 46, 'h5'],
  [220, 0],
  [30, 52, 'h6'],
  [120, 0],
  // the grass: quick again, over the shoulder of the mountain
  [84, 130, 'view'],
  [130, 0],
  [48, 170],
  [90, 0, 'grass'],
  [110, 150],
  [110, 0],
  [74, 190],
  // and the snow
  [110, 0, 'snow'],
  [120, 140],
  [120, 0],
  [66, 120],
  [110, 0],
  [94, 170],
  [270, 0, 'park'],
];
export const AT = {}, // where each named piece begins
  LINE = WAY.map(([a, r]) => (r ? [a, r] : [a]));
{
  let s = TUN + 30,
    h = (TUN + 30) / 200;
  for (const [a, r, name] of WAY) {
    if (name) AT[name] = s;
    if (r) {
      const t = (a * PI) / 180 - h;
      s += round(abs(t) * r);
      h += t;
    } else s += a;
  }
  AT.end = s;
}
const LEN = AT.end + TUN + 30;
/** Places by metres from the valley's side */
export const PLACE = {
  gate: AT.gate + 170, // the toll gate: a roof over the road, booths beside it
  spring: AT.spring + 60, // water from a rock, a shrine to it
  steps: AT.steps + 150, // stone steps up to a gate among the cedars
  town: [AT.town - 30, AT.bridge + 170], // Yukemuri: inns, a bath house, steam
  garage: AT.town + 118, // a garage that never closes
  bath: AT.bath + 105, // the public bath, the tallest house of the town
  bridge: [AT.bridge + 36, AT.bridge + 104], // the red bridge over the hot river
  chains: AT.h1 - 95, // where one puts the chains on
  view: AT.view + 150, // a lay-by: the whole valley and the glow of the city
  grass: AT.grass + 40,
  white: AT.snow + 60, // from here on the road is white
  station: AT.end - 330, // the weather station
  park: AT.park + 165, // the car park at the top
  coast: AT.park + 34, // the road down to the sea leaves here, on the left, into the hill: js/skyline.js
};
const UP = [
  // [until s, gradient], eased over 90 m from one to the next
  [AT.gate + 60, 0.004],
  [AT.gate + 250, 0.012],
  [AT.cedars, 0.052],
  [AT.spring, 0.066],
  [AT.steps - 330, 0.054],
  [AT.steps + 200, 0.068],
  [AT.town - 60, 0.048],
  [AT.bridge + 200, 0.017],
  [AT.h1 - 40, 0.062],
  [AT.h1 + 130, 0.04],
  [AT.h2 - 30, 0.07],
  [AT.h2 + 140, 0.04],
  [AT.h3 - 30, 0.07],
  [AT.h3 + 140, 0.04],
  [AT.h4 - 30, 0.07],
  [AT.h4 + 150, 0.04],
  [AT.h5 - 30, 0.07],
  [AT.h5 + 140, 0.04],
  [AT.h6 - 30, 0.068],
  [AT.h6 + 130, 0.04],
  [AT.view + 60, 0.05],
  [AT.view + 250, 0.024],
  [AT.grass, 0.052],
  [AT.snow, 0.056],
  [AT.park - 110, 0.036],
  [AT.park + 80, 0.012],
  [AT.end + 10, 0.004],
];
const knots = f => {
  const out = [
    [0, 0],
    [TUN + 20, 0],
  ];
  let g = 0,
    s = TUN + 20;
  for (const [to, k] of UP) {
    const e = min(90, (to - s) / 2);
    if (g !== k) out.push([s + e, k * f]);
    out.push([to - e, k * f]);
    ((g = k), (s = to));
  }
  out.push([LEN - TUN, 0], [LEN + 9, 0]);
  return out;
};
export const road = farRoad({
  line: LINE,
  climb: (() => {
    // one factor for all of them, so that the top is where it is said to be
    const sum = k => {
      let h = 0,
        i = 0;
      for (let s = 0; s < LEN; s++) {
        while (i < k.length - 2 && s > k[i + 1][0]) i++;
        h += k[i][1] + (k[i + 1][1] - k[i][1]) * step(k[i][0], k[i + 1][0], s);
      }
      return h;
    };
    return knots(TOP / sum(knots(1)));
  })(),
  zero: 0,
  single: [TUN, LEN - TUN], // the lay-bys and the toll gate are no second lane: nobody overtakes in them
  more: [
    [TUN + 4, LEN - TUN - 4, HALF - IN_TUNNEL, 56],
    [PLACE.gate - 60, PLACE.gate + 60, 2.6, 34],
    ...[PLACE.garage, PLACE.chains, PLACE.view, PLACE.park].map(s => [s - 42, s + 42, 2.6, 24]),
  ],
  // in an event nobody drives out at either end
  gates: [
    [TUN - 40, -1],
    [LEN - TUN + 40, 1],
  ],
  own: b => road.turnoff?.mainWalls(b), // where the road to the sea leaves (js/skyline.js, joined by js/net.js)
});
export const { path, half, lane, lanes, laneAt, grade, nearest, ground, walls } = road;
Object.assign(road, {
  narrow: true,
  thin: 0.36, // hardly anybody drives up here at night
  calm: 0.95,
  most: 21,
});
/** No mirror in the road: at its foot it stands 100 m over the valley's, and the valley shows none there either */
road.mirror = () => 0;

// ---------------------------------------------------------------- the snow
/** How much snow lies beside the road at s, 0 to 1: patches under the grass long before it reaches the asphalt */
export const drift = s => step(PLACE.white - 620, PLACE.white + 40, s);
/** How white the road itself is: first its edges, then between the wheels. The tracks stay darker to the top */
export const white = s => step(PLACE.white - 40, PLACE.white + 170, s) * (1 - step(LEN - TUN - 14, LEN - TUN + 6, s));
/** What it takes from the grip, as env.wet of js/drive.js: only where the road has been white for a while */
export const SLIP = 0.8;
road.snow = s => SLIP * step(PLACE.white + 90, PLACE.white + 290, s) * (1 - step(LEN - TUN - 30, LEN - TUN, s));

// ---------------------------------------------------------------- which part is built first: the one the player comes to
const spot = { put: null, s: 0 };
road.expect = s => (spot.put = s);
export const begin = () => ((spot.s = spot.put ?? 0), (spot.put = null));
export const nextPart = rest => {
  const far = ([a, b]) => max(a - spot.s, spot.s - b, 0);
  return rest.reduce((k, p, i) => (far(p) < far(rest[k]) ? i : k), 0);
};
road.tick = camp => (spot.s = camp.mainS ?? camp.body.s);

// ---------------------------------------------------------------- the way there
/** The side road out of the valley: from the lay-by on the lake through a tunnel into this one */
export const WAYIN = turnoff({ main: tama.road, at: tama.PLACE.mountain, side: 1, wide: HALF, out: 112, climb: 0.035 });
const OUT = WAYIN.len - TUN / 2; // where the world changes
/** From the valley: how far it is, and whether one is driving there (js/worlds.js) */
export const towards = (id, s, face) => {
  road.expect(null); // its foot first
  return id === 'kurokami-way'
    ? { d: OUT - s, toward: face > 0 }
    : { d: abs(WAYIN.at - s) + OUT - LEAD, toward: (WAYIN.at - s) * face > -30 };
};
/** And back */
export const homewards = (id, s, face) => {
  if (id !== 'kurokami') return { d: Infinity, toward: false }; // on the side road down to the sea
  const toward = face < 0 && s < 3000;
  if (toward) tama.road.expect(WAYIN.at); // that end of the valley first
  return { d: s - TUN / 2, toward };
};

/** Higher and clearer than the valley: deep blue, the city a low glow far off */
export const LOOK = {
  sky: ['#5c5a92', '#36427f', '#1a2658', '#0b1336', '#040616'],
  amb: ['#6476b4', '#363a58'],
  fog: [0.00052, 1.25, 0.8],
  moon: [-0.42, 0.5, -0.76],
};
