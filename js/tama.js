// The Tama valley and the lake (di 9): from the far end of the Chuo Expressway through rice fields and a village, up beside the
// river to the dam, round Lake Okutama, and by the old forest road back towards the city. One country road, one lane each way.
// Pure data and maths (Node too): its line, height and width, the places along it, its short tunnels, the level crossing with
// its late train, and who may drive in at its two ends. s counts from the city's side: whoever comes from the Chuo drives
// towards lower s. Its look: js/districts/tama.js
import { clamp } from './kit.js';
import { TUN } from './road.js';
import { farRoad, IN_TUNNEL } from './farroad.js';
import { Crossing } from './levelcrossing.js';

export const TAMA = 9;
const { PI, sin, cos, tan, abs, atan2, hypot, round, min, max } = Math,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

// ---------------------------------------------------------------- the line
/** The corners of the road and how round each is: [x, z, radius, name]. Metres from the mouth of the city's tunnel, where the
 *  road runs along +x. On the map all this is turned by half a circle: +x is west, +z is north. */
const HEAD = (TUN + 30) / 200; // the way it leaves its first tunnel
const CORNERS = [
  [0, 0, 0, 'out'],
  [330, 26, 260],
  [640, -130, 170],
  [980, -70, 190, 'yard'],
  [1290, 170, 150],
  [1640, 130, 170, 'steps'],
  [1960, -70, 160],
  [2290, 20, 150, 'saddle'],
  [2590, 190, 140, 'shore'],
  [2700, 480, 170],
  [2610, 760, 130],
  [2770, 1040, 160, 'inn'],
  [2700, 1330, 130],
  [2890, 1630, 150],
  [3190, 1730, 130, 'north'],
  [3420, 1580, 120],
  [3650, 1750, 120],
  [3900, 1580, 140],
  [3890, 1280, 160, 'inlet'],
  [4060, 1030, 130],
  [3890, 770, 130],
  [3990, 480, 150, 'west'],
  [3800, 230, 150],
  [3650, 10, 120, 'damwest'],
  [2905, 10, 75, 'dameast'],
  [2830, -300, 150],
  [2950, -590, 140],
  [2810, -880, 130, 'gorge'],
  [2930, -1170, 150],
  [2790, -1470, 150],
  [2920, -1780, 170, 'foot'],
  [2840, -2130, 210],
  [2870, -2560, 400, 'village'],
  [2820, -3000, 260],
  [2960, -3420, 220, 'grove'],
  [2900, -3880, 240],
  [3040, -4320, 260, 'fields'],
  [2990, -4760, 0, 'in'],
];
const AT = {}; // s of the middle of each named corner
const LINE = (() => {
  const out = [],
    n = CORNERS.length;
  let x = 0,
    z = 0,
    s = TUN + 30,
    h = HEAD; // the heading so far, counted on without wrapping
  let cut = 0; // how much of this straight the last bend has used up
  for (let i = 0; i + 1 < n; i++) {
    const [ax, az] = CORNERS[i],
      [bx, bz, r, name] = CORNERS[i + 1],
      L = hypot(bx - ax, bz - az);
    if (!i) AT.out = s;
    let turn = 0,
      t = 0,
      to = h;
    if (i + 2 < n) {
      const [cx, cz] = CORNERS[i + 2];
      to = atan2(cx - bx, -(cz - bz));
      while (to - h > PI) to -= 2 * PI;
      while (to - h < -PI) to += 2 * PI;
      turn = to - h;
      t = r * tan(abs(turn) / 2);
    }
    const run = L - cut - t;
    if (run < 0) throw new Error(`Tama: no room between the bends before ${bx}, ${bz} (${run.toFixed(0)} m)`);
    out.push([round(run)]);
    s += round(run);
    if (turn) {
      const a = round(abs(turn) * r);
      out.push([(to * 180) / PI, r]);
      if (name) AT[name] = s + a / 2;
      s += a;
    }
    h = to;
    cut = t;
  }
  AT.in = s;
  return out;
})();
const LEN = AT.in + TUN + 30;
export { AT };
/** Places by metres from the city's side */
export const PLACE = {
  yard: AT.yard, // a timber yard in the cedars
  shrine: AT.steps, // stone steps and a gate at the roadside
  saddle: [AT.saddle - 88, AT.saddle + 72], // the old tunnel under the ridge
  inn: AT.inn, // a tea house on the lake, its lamps on the water
  mountain: AT.north + 40, // where the road up Mt Kurokami leaves, on the right
  inlet: [AT.inlet - 60, AT.inlet + 50], // the red bridge over an arm of the lake
  dam: [AT.damwest + 70, AT.dameast - 66], // the road runs along the top of it
  gorge: [AT.dameast + 40, AT.foot + 150],
  village: [10700, 11420],
  tofu: 10842, // the tofu maker's, on the left
  cross: 11150, // the level crossing
  fields: [11440, LEN - TUN - 40],
  vending: 11985, // two machines and a bench at a bend, nothing else for a kilometre
  grove: 12330, // a shrine in a clump of cedars, out in the fields
};
/** The short tunnels: [from, to, name, reading] */
export const TUBES = [
  [...PLACE.saddle, '旧青梅隧道', 'Old Ome tunnel'],
  [3318, 3422, '女の湯隧道', 'Menoyu tunnel'],
  [4392, 4512, '室沢隧道', 'Murosawa tunnel'],
  [5398, 5486, '大麦代隧道', 'Omugishiro tunnel'],
  [6540, 6648, '峰谷隧道', 'Mineya tunnel'],
];
export const HIGH = 96, // the road over the dam
  LAKE = 91.5, // the water
  HALF = 4; // from the centre line to the edge: one lane each way
const D = PLACE.dam,
  [S0, S1] = PLACE.saddle;
/** Gradients: up and over the ridge (times a), rolling round the lake, the last slope down to the dam (times l), down beside the river (times g) */
const hills = (a, l, g) => [
  [0, 0],
  [TUN + 40, 0],
  [TUN + 130, 0.05 * a],
  [820, 0.05 * a],
  [910, 0.018 * a],
  [1010, 0.018 * a],
  [1110, 0.066 * a],
  [1540, 0.066 * a],
  [1630, 0.03 * a],
  [1730, 0.03 * a],
  [1830, 0.07 * a],
  [2330, 0.07 * a],
  [2440, 0.035 * a],
  [S0 - 60, 0.03 * a],
  [S0 + 40, 0.002],
  [S1 - 40, 0.002],
  [S1 + 60, -0.055],
  [3110, -0.055],
  [3220, 0],
  [3330, 0.03],
  [3560, 0.03],
  [3680, -0.036],
  [3890, -0.036],
  [4000, 0],
  [4110, 0],
  [4230, 0.042],
  [4460, 0.042],
  [4600, -0.03],
  [4800, -0.03],
  [4910, 0.012],
  [5100, 0.012],
  [5210, 0.036],
  [5400, 0.036],
  [5530, -0.045],
  [5800, -0.045],
  [5920, 0],
  [6200, 0],
  [6320, 0.04],
  [6520, 0.04],
  [6650, -0.034],
  [6860, -0.034],
  [6980, 0.02],
  [7130, 0.02],
  [7240, -0.028 * l],
  [D[0] - 110, -0.028 * l],
  [D[0] - 20, 0],
  [D[1] + 10, 0],
  [D[1] + 120, -0.07 * g],
  [8900, -0.07 * g],
  [9010, -0.03 * g],
  [9130, -0.03 * g],
  [9240, -0.062 * g],
  [9640, -0.062 * g],
  [9750, -0.034 * g],
  [9880, -0.034 * g],
  [9990, -0.05 * g],
  [10320, -0.05 * g],
  [10480, 0],
  [LEN + 9, 0],
];
/** How much a list of gradients climbs between two places, as Path.climb adds it up */
function rise(knots, from, to) {
  let k = 0,
    sum = 0,
    was = 0;
  for (let s = 0; s <= to; s++) {
    while (k < knots.length - 2 && s > knots[k + 1][0]) k++;
    const [a, p] = knots[k],
      [b, q] = knots[k + 1],
      g = p + (q - p) * step(a, b, s);
    if (s > from) sum += (g + was) / 2;
    was = g;
  }
  return sum;
}
const factors = (() => {
  // up to the lake's shore, round it back to the height of the dam, and down to the fields: three sums, one factor each
  const mid = round(S0 + 90),
    top = rise(hills(1, 1, 1), 0, mid),
    over = rise(hills(1, 1, 1), mid, 3210),
    down = rise(hills(1, 1, 1), D[1], 10600),
    TOP = HIGH + 6; // the road where it first meets the lake
  return { a: (TOP - over) / top, g: -HIGH / down, over, mid, TOP };
})();
const { a: up, g: fall } = factors;
export const road = farRoad({
  line: LINE,
  climb: (() => {
    // the rolling round the lake must lose the last six metres on its own: one stretch of it is made to
    let lo = 0.3,
      hi = 2.5;
    const left = l => rise(hills(up, l, fall), 3210, D[0] + 60) + 6;
    for (let i = 0; i < 40; i++) ((lo + hi) / 2, left((lo + hi) / 2) > 0 === left(lo) > 0 ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2));
    return hills(up, (lo + hi) / 2, fall);
  })(),
  zero: LEN,
  // narrower than its two tunnels all the way, with a few places to pull over and turn round in
  more: [
    [TUN + 4, LEN - TUN - 4, HALF - IN_TUNNEL, 56],
    ...[PLACE.yard, PLACE.inn - 20, PLACE.mountain, (D[0] + D[1]) / 2, 9330, PLACE.tofu + 6, PLACE.vending, PLACE.grove].map(s => [
      s - 38,
      s + 38,
      2.5,
      22,
    ]),
  ],
  own: b => road.turnoff?.mainWalls(b), // where the road up Mt Kurokami leaves (js/turnoff.js, joined by js/net.js)
  roof: TUBES.map(t => t.slice(0, 2)),
  // in an event nobody drives out at either end
  gates: [
    [TUN - 40, -1],
    [LEN - TUN + 40, 1],
  ],
});
export const { path, half, lane, lanes, laneAt, grade, nearest, ground } = road;
Object.assign(road, {
  narrow: true, // what stands at the kerb elsewhere stands closer in here (js/campaign.js)
  thin: 0.42, // few people are about, and they take their time
  calm: 0.88,
  most: 19,
});
// these tunnels are lower at the sides than the motorway's, and a hill lies on them right up to the mouth: cameras come down before it
path.top = s => 4.5 + 60 * (1 - step(0, 1, max(...TUBES.map(([a, b]) => min((s - a + 27) / 13, (b + 27 - s) / 13)))));
/** Where the corners above are counted from, in the world of this place */
export const ZERO = [path.at(TUN + 30).x, path.at(TUN + 30).z];
{
  // both tunnels stand at height 0 to the last millimetre: what the sums left over is spread along the first hill
  const { hs } = path,
    off = hs[0];
  for (let s = 0; s < hs.length; s++) hs[s] -= off * (1 - step(TUN + 60, 2400, s));
}
// ---------------------------------------------------------------- the mirror in the road
/** The level run through the fields and the village shows it, and the city's tunnel; at the Chuo's end there is none, as on the other side */
road.mirror = s => max(1 - clamp((s - TUN) / 38, 0, 1), min(clamp((s - 10560) / 150, 0, 1), clamp((LEN - TUN - 30 - s) / 110, 0, 1)));

// ---------------------------------------------------------------- the level crossing
export const cross = (road.cross = new Crossing(PLACE.cross));
/** The railway: a straight line across the road, a little askew. u runs along it, 0 in the middle of the road */
export const TRACK = (() => {
  const p = path.at(PLACE.cross),
    a = p.a + PI / 2 - 0.07;
  return { x: p.x, z: p.z, a, at: u => ({ x: p.x + sin(a) * u, z: p.z - cos(a) * u }) };
})();
const LEAD = 26; // seconds from calling a train to the bars being well down
// where the player is or will be: what stands there is built first (js/districts/tama.js). From the Chuo one comes in at its end
const spot = { put: null, s: LEN };
road.expect = s => (spot.put = s);
export const begin = () => ((spot.s = spot.put ?? LEN), (spot.put = null));
export const nextPart = rest => {
  const far = ([a, b]) => max(a - spot.s, spot.s - b, 0);
  return rest.reduce((k, p, i) => (far(p) < far(rest[k]) ? i : k), 0);
};
const plan = { n: 0, near: false, t: 0, ev: null };
/** Once a step: when a train comes, and the crossing itself. In free roam every other time somebody drives up to it, the first
 *  time too, and now and then for those who stay about; in an event only where the event says so (`train`: seconds) */
road.tick = (camp, dt, traffic) => {
  const b = camp.body,
    d = abs(b.s - PLACE.cross) - 6,
    toward = (PLACE.cross - b.s) * b.along() > 0,
    ev = camp.ev;
  spot.s = camp.mainS ?? b.s;
  road.sound = camp.E.P;
  if (ev !== plan.ev) {
    plan.ev = ev;
    plan.sent = false;
    cross.reset();
  }
  if (ev) {
    if (ev.train && camp.mode === 'run' && !plan.sent && camp.time >= ev.train - LEAD) plan.sent = cross.call();
  } else if (camp.mode === 'roam') {
    plan.t += dt;
    if (d > 900) plan.near = false;
    else if (!plan.near && toward && d < max(260, b.speed * LEAD)) {
      plan.near = true;
      if (plan.n++ % 2 === 0 && cross.call()) plan.t = 0;
    } else if (d < 700 && plan.t > 95 && cross.call()) plan.t = 0;
  }
  cross.step(
    dt,
    camp.mode === 'show' ? null : { s: b.s, fore: b.reach(1, 0), aft: b.reach(-1, 0) },
    traffic.filter(t => t.on).map(t => [t.s, t.len / 2]),
  );
};
road.halt = t => cross.halt(t.s, t.dir, t.len / 2, abs(t.v));
const sides = road.walls;
road.walls = b => {
  const bar = cross.walls(b),
    hit = sides(b);
  return bar && (!hit || bar.v > hit.v) ? bar : hit;
};
export const walls = road.walls;

/** Dark and clear: hardly any glow but low towards the city, a sky full of stars */
export const LOOK = {
  sky: ['#5a5486', '#333c78', '#182352', '#0a1132', '#040614'],
  amb: ['#5668a4', '#33364e'],
  fog: [0.0005, 1.25, 0.6],
  moon: [0.5, 0.42, -0.76],
};
