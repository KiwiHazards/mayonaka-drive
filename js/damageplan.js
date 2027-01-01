// The damage chart's drawing as data (js/damagechart.js shows it): a car from above, nose up, as paths by part. Pure (Node too).
// Metres become DOT units each; x to the right, y backwards, as the models are built (z).
const DOT = 20;

import * as rules from './harm.js';
// the parts of `harm`, and what is left of a car: the rules' own
export { PARTS, health } from './harm.js';
// what sits inside the car and never puts it out by itself, and how hot an engine is called hot: drawn as soon as the rules have them
const ALL = ['cooler', 'gearbox', 'brakes', 'steering', 'damper', 'shaft', 'tank', 'wires'],
  INNER = ALL.filter(k => rules.PARTS.includes(k));
export const HOT = rules.HOT ?? 0.6;
const num = v => (v > 0 ? Math.min(1, v) : 0); // missing or broken: whole
/** How a part is drawn: 0 whole, 1 scratched, 2 bad, 3 nearly gone, 4 gone */
export const level = v => ((v = num(v)), v < 0.04 ? 0 : v < 0.35 ? 1 : v < 0.7 ? 2 : v < 0.995 ? 3 : 4);
const mean = (h, ...k) => k.reduce((a, p) => a + num(h[p]), 0) / k.length;
/** The worst of the parts inside the car: [word, damage], no word while they are whole */
function inner(h) {
  let k = '';
  for (const p of INNER) if (level(h[p]) && num(h[p]) > num(h[k])) k = p;
  return [k && (rules.NAMES?.[k]?.[0] || k), num(h[k])];
}
/** The bars beside the drawing: [word, damage]. Body and wheels: all four taken together, the drawing says which. The fifth is there only
    when something inside the car is damaged */
export const rowsOf = h => [
  ['Engine', num(h.engine)],
  ['Frame', num(h.frame)],
  ['Body', mean(h, 'front', 'rear', 'left', 'right')],
  ['Wheels', mean(h, 'fl', 'fr', 'rl', 'rr')],
  inner(h),
];

/** The police: their shells are inside js/squad*.js. bar: where the lamps stand across the roof */
const POLICE = {
  Patrol: { axles: [-1.43, 1.33], zb: [-0.95, 1.45], zt: [-0.35, 0.95], bar: 0.1 },
  Interceptor: { axles: [-1.32, 1.22], zb: [-0.7, 1.6], zt: [0, 0.85], bar: 0.3 },
  'Pursuit Special': { axles: [-1.36, 1.24], zb: [-0.6, 1.7], zt: [0.1, 0.8], bar: 0.35 },
  Unmarked: { axles: [-1.43, 1.33], zb: [-0.95, 1.45], zt: [-0.35, 0.95] },
  'Heavy unit': { axles: [-1.4, 1.42], zb: [-0.85, 2.1], zt: [-0.4, 1.9], bar: 0, ram: true },
};
const n = v => Math.round(v * DOT * 10) / 10,
  line = (pts, shut) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + (shut ? 'Z' : ''),
  rect = (x, y, w, l) =>
    line(
      [
        [x - w / 2, y - l / 2],
        [x + w / 2, y - l / 2],
        [x + w / 2, y + l / 2],
        [x - w / 2, y + l / 2],
      ],
      true,
    ),
  // only what the rules know
  known = list => list.filter(l => !ALL.includes(l.part) || INNER.includes(l.part)),
  ring = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;

function bike([len]) {
  const f = -len / 2 + 0.34,
    r = len / 2 - 0.36;
  return {
    box: [-19, -33, 38, 66],
    list: known([
      {
        part: 'frame',
        cls: 'frame',
        d: line(
          [
            [0, f + 0.3],
            [-0.12, -0.1],
            [-0.12, 0.35],
            [0, r - 0.3],
            [0.12, 0.35],
            [0.12, -0.1],
          ],
          true,
        ),
      },
      { part: 'front2', cls: 'wheel', d: rect(0, f, 0.16, 0.6) },
      { part: 'rear2', cls: 'wheel', d: rect(0, r, 0.2, 0.62) },
      {
        part: 'front',
        d: line(
          [
            [-0.3, f + 0.42],
            [-0.12, f + 0.22],
            [0.12, f + 0.22],
            [0.3, f + 0.42],
            [0.42, f + 0.5],
            [-0.42, f + 0.5],
          ],
          true,
        ),
      },
      { part: 'left', d: rect(-0.32, 0.45, 0.16, 0.5) },
      { part: 'right', d: rect(0.32, 0.45, 0.16, 0.5) },
      { part: 'rear', d: rect(0, r + 0.42, 0.34, 0.12) },
      { part: 'engine', cls: 'engine', d: rect(0, 0.05, 0.42, 0.34) + ring(-0.1, 0.05, 0.06) + ring(0.1, 0.05, 0.06) },
      { part: 'cooler', cls: 'inner', d: rect(0, Math.min(f + 0.62, -0.2), 0.3, 0.07) },
      { part: 'gearbox', cls: 'inner', d: rect(0, 0.36, 0.2, 0.2) },
      { part: 'brakes', cls: 'inner', d: ring(0.17, f, 0.07) + ring(0.2, r, 0.07) },
      { part: 'damper', cls: 'inner', d: rect(-0.2, r - 0.32, 0.08, 0.26) },
      {
        part: 'shaft',
        cls: 'steer',
        d: line([
          [0.12, 0.48],
          [0.12, r],
        ]),
      },
      { part: 'tank', cls: 'inner', d: rect(0, -0.24, 0.3, 0.2) },
      { part: 'wires', cls: 'inner', d: rect(0.22, 0.42, 0.12, 0.12) },
      {
        part: 'steering',
        cls: 'steer',
        d: line([
          [-0.4, f + 0.6],
          [-0.2, f + 0.5],
          [0.2, f + 0.5],
          [0.4, f + 0.6],
        ]),
      },
    ]),
  };
}

/**
 * id: a name of HULL (js/crash.js). S: a car's own shell from js/fleet.js `planOf`, or null. hull: [length, width, middle].
 * Returns { box: the viewBox, list: [{ part (none: only a line), d, cls }] }. A car fills the height; a very small one stays a little smaller
 */
export function drawing(id, S, hull) {
  if (id === 'White bike') return bike(hull);
  const [len, wid, off = 0] = hull,
    own = POLICE[id],
    ZF = S?.ZF ?? -len / 2 - off + 0.04,
    ZR = S?.ZR ?? len / 2 - off - 0.04,
    half = wid / 2 - 0.02,
    W = S?.W || (z => half * (1 - 0.05 * Math.max(0, Math.abs(z - (ZF + ZR) / 2) / (len / 2)) ** 2)),
    k = S?.axles || own?.axles || [ZF + len * 0.2, ZR - len * 0.21],
    zb = S?.zb || own?.zb || [ZF + len * 0.31, ZR - len * 0.18],
    zt = S?.zt || own?.zt || [zb[0] + 0.6, zb[1] - 0.5],
    corner = Math.min(0.32, Math.max(0.12, S?.rc || 0.16)),
    bow = [Math.max(0.05, S?.bowF ?? 0.06), Math.max(0.03, S?.bowR ?? 0.04)],
    ARCH = 0.4,
    BAND = 0.15,
    list = [],
    add = (part, d, cls) => list.push({ part, d, cls }),
    mid = S?.engine === 'mid',
    tail = S?.engine === 'rear';
  // the outline is the bodywork: open where the wheels are, a band as thick as a door
  const end = (e, sg) => {
    const z0 = e < 0 ? ZF : ZR,
      z1 = e < 0 ? k[0] - ARCH : k[1] + ARCH,
      w = W(z0),
      side = [z1, z0 - e * corner].map(z => [W(z), z]),
      nose = [
        [w - corner * 0.3, z0 - e * corner * 0.3],
        [w - corner, z0],
        [(w - corner) * 0.5, z0 + e * bow[sg] * 0.75],
        [0, z0 + e * bow[sg]],
      ],
      out = [...side, ...nose],
      inner = [
        [W(z1) - BAND, z1],
        [w - corner - BAND * 0.4, z0 - e * (corner + BAND * 0.4)],
        [w - corner - BAND, z0 - e * BAND],
        [(w - corner - BAND) * 0.5, z0 + e * bow[sg] * 0.75 - e * BAND],
        [0, z0 + e * bow[sg] - e * BAND],
      ],
      both = p => [
        ...p,
        ...p
          .slice(0, -1)
          .reverse()
          .map(([x, z]) => [-x, z]),
      ];
    return line([...both(out), ...both(inner).reverse()], true);
  };
  // glass and roof, only lines
  const xb = S?.xb || (z => W(z) - 0.12),
    xt = S?.xt || (() => half - 0.3),
    pane = (a, b, bend) =>
      line(
        [
          [-xb(a) + 0.04, a],
          [0, a - bend],
          [xb(a) - 0.04, a],
          [xt(b), b],
          [0, b - bend * 0.6],
          [-xt(b), b],
        ],
        true,
      );
  add('', pane(zb[0], zt[0], 0.08), 'glass');
  if (!S?.open && !S?.bed) add('', pane(zb[1], zt[1], -0.05), 'glass');
  if (S?.bed) add('', rect(0, (zt[1] + ZR) / 2, half * 1.5, ZR - zt[1] - 0.3), 'glass');
  // two rails, five cross members, both axles out to the wheels
  const rail = 0.34 * (half / 0.83),
    a = ZF + 0.34,
    b = ZR - 0.3;
  let d = '';
  for (const s of [-1, 1])
    d += line([
      [s * rail * 0.85, a],
      [s * rail, k[0]],
      [s * rail * 1.15, k[0] + 0.55],
      [s * rail * 1.15, k[1] - 0.55],
      [s * rail, k[1]],
      [s * rail * 0.85, b],
    ]);
  for (const z of [a, b])
    d += line([
      [-rail * 0.85, z],
      [rail * 0.85, z],
    ]);
  for (const t of [0.33, 0.67]) {
    const z = k[0] + (k[1] - k[0]) * t;
    d += line([
      [-rail * 1.15, z],
      [rail * 1.15, z],
    ]);
  }
  for (const z of k)
    d += line([
      [-half + 0.2, z],
      [half - 0.2, z],
    ]);
  add('frame', d, 'frame');
  // the engine: a block with its cylinders, where this car has it
  const el = 0.66,
    ez = tail ? Math.min(k[1] + 0.42, ZR - 0.55) : mid ? k[1] - 0.42 : k[0] + 0.02;
  let e = rect(0, ez, 0.46, el);
  for (let i = 0; i < 4; i++) e += ring(0, ez - el / 2 + (el * (i + 0.5)) / 4, 0.06);
  add('engine', e, 'engine');
  // inside: the radiator behind the nose, the rack with its rods, the gearbox behind the engine (ahead of one in the tail), four discs
  add('cooler', rect(0, Math.min(ZF + 0.3, mid || tail ? 9 : ez - el / 2 - 0.09), 0.84, 0.1), 'inner');
  add(
    'steering',
    line([
      [-half + 0.24, k[0] + 0.16],
      [-0.42, k[0] + 0.43],
      [0.42, k[0] + 0.43],
      [half - 0.24, k[0] + 0.16],
    ]),
    'steer',
  );
  const g0 = tail ? ez - el / 2 - 0.5 : ez + el / 2 + (mid ? 0.04 : 0.16),
    g1 = g0 + (mid ? 0.36 : 0.46),
    [w0, w1] = tail ? [0.09, 0.17] : [0.17, 0.09];
  add(
    'gearbox',
    line(
      [
        [-w0, g0],
        [w0, g0],
        [w1, g1],
        [-w1, g1],
      ],
      true,
    ),
    'inner',
  );
  add('brakes', k.map(z => ring(-W(z) + 0.36, z, 0.09) + ring(W(z) - 0.36, z, 0.09)).join(''), 'inner');
  // four spring legs, the shaft to the axle that is driven from afar, the tank ahead of the rear axle (in the nose with the engine behind), the battery
  add('damper', k.map(z => rect(-W(z) + 0.38, z - 0.24, 0.1, 0.2) + rect(W(z) - 0.38, z - 0.24, 0.1, 0.2)).join(''), 'inner');
  add(
    'shaft',
    line([
      [0, tail || mid ? g0 : g1],
      [0, tail || mid ? k[0] + 0.5 : k[1]],
    ]),
    'steer',
  );
  add('tank', rect(0, tail || mid ? k[0] + 0.12 : k[1] + 0.2, 0.6, 0.26), 'inner');
  add('wires', rect(0.42, tail || mid ? k[0] - 0.18 : ez - 0.1, 0.18, 0.24), 'inner');
  add('front', end(-1, 0));
  add('rear', end(1, 1));
  for (const [part, s] of [
    ['left', -1],
    ['right', 1],
  ]) {
    const zs = [k[0] + ARCH, (k[0] + k[1]) / 2, k[1] - ARCH];
    add(part, line([...zs.map(z => [s * W(z), z]), ...zs.reverse().map(z => [s * (W(z) - BAND), z])], true));
  }
  for (const [part, s, z] of [
    ['fl', -1, k[0]],
    ['fr', 1, k[0]],
    ['rl', -1, k[1]],
    ['rr', 1, k[1]],
  ])
    add(part, rect(s * (W(z) - 0.12), z, 0.22, 0.6), 'wheel');
  if (own?.bar != null) for (const s of [-1, 1]) add('', rect(s * 0.3, own.bar, 0.44, 0.16), s < 0 ? 'red' : 'blue');
  if (own?.ram)
    add(
      '',
      line([
        [-0.55, ZF - 0.16],
        [0.55, ZF - 0.16],
      ]),
      'ram',
    );
  const tall = Math.max(ZR - ZF, 3.7) * DOT + 8;
  return { box: [-tall * 0.29, n((ZF + ZR) / 2) - tall / 2, tall * 0.58, tall].map(v => Math.round(v * 10) / 10), list: known(list) };
}
