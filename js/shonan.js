// The Shonan coast (di 11): from the far end of the Wangan line along the sea to an island with a lighthouse, and through the old
// tunnel under it back to the city. One relaxed lane each way, a little above the beach. Pure data and maths (Node too): its line,
// height and width, the places along it, the shape of the land beside it, and the small train that runs next to it
// (js/coasttrain.js). s counts from Yokohama: whoever comes from the Wangan drives towards higher s, the sea on the left.
// Its look: js/districts/shonan.js
import { clamp } from './kit.js';
import { TUN } from './road.js';
import { farRoad, IN_TUNNEL } from './farroad.js';
import { CoastTrain } from './coasttrain.js';

export const SHONAN = 11;
const { PI, sin, cos, abs, min, max, hypot, floor } = Math,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- the line
/** Straight on so many metres, or round to a heading with a radius. 90 runs along the coast (west on the map), 0 out to sea */
const LINE = [
  [50],
  [76, 260],
  [590], // the first beach, the halt at the foot of the slope
  [96, 320],
  [330],
  [58, 175], // round the cape
  [60],
  [130, 160],
  [70],
  [88, 200],
  [820], // the long beach
  [80, 900],
  [900],
  [92, 700],
  [430],
  [70, 220], // round the fishing harbour
  [130],
  [106, 180],
  [150],
  [90, 260],
  [640], // the town, palms on both sides
  [3, 88], // left, on to the bridge
  [600],
  [-46, 130], // the island, round its hill
  [70],
  [60, 170],
  [60],
  [128, 190],
  [70],
  [178, 150],
  [40],
];
/** Hills: [from, to, metres up, metres it takes to bend]. Whole metres, so that the sums come out even */
const HILLS = [
  [1400, 1610, 12, 60],
  [1750, 1960, -12, 60],
  [5850, 6050, 7, 70], // up on to the bridge, high enough for a fishing boat
  [6540, 6840, 15, 80], // up the shoulder of the island
  [7010, 7440, -22, 90],
];
const climb = [[0, 0]];
for (const [a, b, h, k] of HILLS) {
  const g = h / (b - a - k);
  climb.push([a, 0], [a + k, g], [b - k, g], [b, 0]);
}
climb.push([20000, 0]);
export const HALF = 4.4; // from the centre line to the edge: one lane each way
export const SEA = -4.6; // the water; the road is 0 where it is level
/** Places by metres from the Wangan's side */
export const PLACE = {
  beach: [440, 1400],
  halt: 900, // the halt at the foot of the slope, with the crossing beside it
  cape: 1680, // the top of the cape: a place to pull over above the rocks
  sands: [2040, 3960], // the long beach
  diner: 2620, // the car park over the beach, its neon and a phone box
  middle: 3420, // the second halt, among the houses
  harbour: [4230, 4640],
  mountain: 4925, // where the road up Mt Kurokami leaves, on the right, over the railway: js/skyline.js
  stop: 5330, // the last halt, for the island
  bridge: [5872, 6424],
  torii: 6500, // the gate and the inns below the hill
  light: 6975, // the lookout under the lighthouse
};
const BAYS = [560, 1240, PLACE.cape, 2300, PLACE.diner, 3080, 3760, 4180, PLACE.mountain, 5560, PLACE.torii, PLACE.light, 7270];
/** The length of it all, by the same sums as js/farroad.js */
const LEN = (() => {
  let h = (TUN + 30) / 200,
    n = 2 * (TUN + 30);
  for (const [a, r] of LINE) {
    if (!r) {
      n += a;
      continue;
    }
    const turn = (a * PI) / 180 - h;
    n += Math.round(abs(turn) * r);
    h += turn;
  }
  return n;
})();
export const road = farRoad({
  line: LINE,
  climb,
  zero: 0,
  more: [[TUN + 4, LEN - TUN - 4, HALF - IN_TUNNEL, 56], ...BAYS.map(s => [s - 40, s + 40, 2.3, 22])],
  gates: [
    [TUN - 40, -1],
    [LEN - TUN + 40, 1],
  ],
  own: b => road.turnoff?.mainWalls(b), // where the road up Mt Kurokami leaves (js/skyline.js, joined by js/net.js)
});
export const { path, half, lane, lanes, laneAt, walls, grade, nearest, ground, mirror } = road;
Object.assign(road, {
  narrow: true, // what stands at the kerb elsewhere stands closer in here (js/campaign.js)
  thin: 0.4, // few people are about, and they take their time
  calm: 0.86,
  most: 18,
});

// ---------------------------------------------------------------- the railway
/** Its track runs level beside the road, on the land side, and through the cape by a tunnel of its own. u: metres along it */
export const BESIDE = 10.6; // from the middle of the road to the middle of the track
const FROM = 330, // on the road: where the track begins, inside the hill of the first tunnel
  TILL = 5676, // where the road turns off to the island and the track goes straight on
  CAPE = [1440, 1935]; // the two places it leaves the shore for its own tunnel
export const TRACK = (() => {
  const P = [],
    put = (x, z, s) => {
      const q = P[P.length - 1],
        u = q ? q.u + hypot(x - q.x, z - q.z) : 0;
      if (!q || u - q.u > 0.5) P.push({ x, z, s, u });
    },
    side = s => path.pos(s, BESIDE);
  for (let s = FROM; s < CAPE[0]; s += 4) {
    const p = side(s);
    put(p.x, p.z, s);
  }
  const a = side(CAPE[0]),
    b = side(CAPE[1]),
    ha = path.at(CAPE[0]).a,
    hb = path.at(CAPE[1]).a,
    k = hypot(b.x - a.x, b.z - a.z);
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      h1 = 2 * t ** 3 - 3 * t * t + 1,
      h2 = t ** 3 - 2 * t * t + t,
      h3 = -2 * t ** 3 + 3 * t * t,
      h4 = t ** 3 - t * t;
    put(
      h1 * a.x + h2 * k * sin(ha) + h3 * b.x + h4 * k * sin(hb),
      h1 * a.z - h2 * k * cos(ha) + h3 * b.z - h4 * k * cos(hb),
      mix(CAPE[0], CAPE[1], t),
    );
  }
  for (let s = CAPE[1] + 4; s <= TILL; s += 4) {
    const p = side(s);
    put(p.x, p.z, s);
  }
  const e = side(TILL),
    { a: he } = path.at(TILL);
  for (let q = 6; q <= 330; q += 6) put(e.x + sin(he) * q, e.z - cos(he) * q, TILL + q);
  for (let i = 0; i < P.length; i++) {
    const q = P[max(0, i - 1)],
      n = P[min(P.length - 1, i + 1)];
    P[i].a = Math.atan2(n.x - q.x, -(n.z - q.z));
    if (i) P[i].a = P[i - 1].a + Math.atan2(sin(P[i].a - P[i - 1].a), cos(P[i].a - P[i - 1].a)); // no jump at half a turn
  }
  const len = P[P.length - 1].u,
    find = (key, v) => {
      let lo = 0,
        hi = P.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        P[m][key] <= v ? (lo = m) : (hi = m);
      }
      return [P[lo], P[hi], clamp((v - P[lo][key]) / (P[hi][key] - P[lo][key]), 0, 1)];
    };
  return {
    len,
    /** Where it is u metres along: into `out` if given, so that nothing is made while driving */
    at(u, out = {}) {
      const [p, q, t] = find('u', clamp(u, 0, len));
      out.x = mix(p.x, q.x, t);
      out.z = mix(p.z, q.z, t);
      out.a = mix(p.a, q.a, t);
      out.s = mix(p.s, q.s, t);
      return out;
    },
    /** The metres along it beside the road at s */
    u: s => {
      const [p, q, t] = find('s', s);
      return mix(p.u, q.u, t);
    },
  };
})();
/** Where it is in the open: [from, to] in metres along the track; its tunnels lie between */
export const OPEN = [
  [TRACK.u(505), TRACK.u(1452)],
  [TRACK.u(1922), TRACK.u(TILL + 150)],
];
export const HALTS = [PLACE.halt, PLACE.middle, PLACE.stop].map(TRACK.u);
export const train = (road.cross = new CoastTrain(TRACK.len, HALTS)); // (a film asks a road's `cross` for its train: js/replay.js)
const spot = { put: null, s: 0 },
  plan = { ev: null, wait: 0 };
// where the player is or will be: what stands there is built first (js/districts/shonan.js)
road.expect = s => (spot.put = s);
export const begin = () => ((spot.s = spot.put ?? 0), (spot.put = null));
export const nextPart = rest => {
  const away = ([a, b]) => max(a - spot.s, spot.s - b, 0);
  return rest.reduce((k, p, i) => (away(p) < away(rest[k]) ? i : k), 0);
};
/** Once a step: the train. On a free drive one comes out of its tunnel as you come to the shore, from either end, and now and then
 *  for those who stay; in an event only where the event says so (`train`: the seconds at which it stands at the last halt) */
road.tick = (camp, dt) => {
  const b = camp.body,
    at = camp.mainS ?? b.s, // (on a side road: where it leaves)
    dir = at !== b.s ? 0 : b.along() < 0 ? -1 : 1,
    { ev } = camp;
  road.company = null; // metres you are ahead of the train beside you (js/chains.js)
  spot.s = at;
  road.sound = camp.E.P;
  if (ev !== plan.ev) {
    plan.ev = ev;
    plan.wait = 0;
    train.reset();
  }
  road.guard?.(camp, dt); // the level crossing of the side road, and whether the train may pass it
  if (ev) {
    if (ev.train && camp.mode !== 'done') train.due(HALTS[2], ev.train - (camp.mode === 'run' ? camp.time : 0));
    return;
  }
  if (camp.mode !== 'roam') return;
  const u = TRACK.u(clamp(at, FROM, TILL));
  if (!train.on) {
    plan.wait += dt;
    const v = b.speed;
    // beside you as you come out of the first tunnel, or down from the island; else out of the tunnel ahead of you
    if (v > 3 && dir > 0 && b.s > 400 - v * 2 && b.s < 700) train.call(1);
    else if (v > 3 && dir < 0 && b.s > 5500 && b.s < 5990) train.call(-1);
    else if (plan.wait > 40 && at > 700 && at < 5500) train.call(at > 3100 ? 1 : -1);
    if (train.on) plan.wait = 0;
  }
  // it keeps you company: hurries a little to draw level, holds back when it is ahead
  const gap = (u - train.u) * train.way;
  if (train.on && train.v > 5 && dir === train.way && abs(gap) < 120) road.company = gap;
  train.step(dt, abs(gap) < 600 && dir === train.way && b.speed > 6 ? b.speed + clamp((gap - 14) * 0.05, -5, 7) : null);
};

/** Clear and still, an hour before sunrise: a band of light low in the east, over the sea */
export const LOOK = {
  sky: ['#76709a', '#525c98', '#2c4080', '#132555', '#080f30'],
  amb: ['#6f7fb4', '#41405c'],
  fog: [0.00022, 1.1, 0.55],
  moon: [0.42, 0.3, -0.86],
};
