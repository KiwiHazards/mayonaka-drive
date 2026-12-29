// The bodies and wheels of the three cars on the second-hand lot (js/lot.js), hung on the same machinery as the seven
// (js/fleet.js). Their cabins are in js/lotcabins.js. Car space as in cars.js: metres, origin on the ground under the middle, -z forward, +x right.
import { clamp, lerp } from './kit.js';
import { Shell, patch, both, lathe, span, LAMP, RED, AMBER } from './cars.js';
const PI = Math.PI;

// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.012, 0.004, 0.006], 0, 0.95, 0],
  FRAME = [[0.03, 0.028, 0.032], 0, 0.3, 0],
  CREAM = [[0.62, 0.55, 0.42], 0.02, 0.85, 0],
  IRON = [[0.2, 0.2, 0.22], 0, 0.6, 14],
  dim = (c, k) => c.map(v => v * k);

// ---------- shells ----------
/** The bed of the truck: half width inside, floor, front and back */
export const BED = { x: 0.598, y: 0.645, z0: 0.075, z1: 1.545 };
/** Where the load floor of the estate meets its tailgate */
export const S_BACK = 2.15;
const BEDS = BED.z0 - 0.015; // where the open frame begins, behind the cab
/** G: fleet.js's glasshouse helper */
export const lotSpecs = G => ({
  // a box on a box: cab over the front wheels, an open bed, nothing else
  hakobi: {
    L: 3.24,
    Wd: 1.36,
    tyre: 0.25,
    kw: 0.72,
    wx: [0.565, 0.565],
    plate: ['築地40', 'は', '3-60', '#f2c81e', '#17130a'],
    stock: 'steel',
    bed: true,
    cowl: 0.02,
    shell: {
      ZF: -1.6,
      ZR: 1.6,
      rc: 0.13,
      bowF: 0.035,
      bowR: 0.004,
      sill: 0.27,
      leanF: 0.1,
      leanR: 0.02,
      flare: 0,
      arch: 0.31,
      axles: [-0.96, 0.98],
      hub: 0.25,
      lip: 0.018,
      roll: 0.016,
      sideLean: 0.05,
      underLean: 0.04,
      twoTone: 0.56,
      W: [
        [-1.6, 0.655],
        [-1.2, 0.665],
        [0, 0.668],
        [1.6, 0.664],
      ],
      Y: [
        [-1.6, 0.885],
        [1.6, 0.885],
      ],
      C: [
        [-1.6, 0.745],
        [1.6, 0.745],
      ],
      crown: () => 0,
      bulge: (x, z) => (Math.abs(x) < BED.x && z > BED.z0 && z < BED.z1 ? BED.y - 0.889 : 0),
      // behind the cab the skin is only the sides of the bed: the frame and the wheel under it are open
      low(u) {
        return this.out(u)[1] > BEDS ? this.twoTone : Shell.prototype.low.call(this, u);
      },
      cols(n) {
        const c = Shell.prototype.cols.call(this, n).map(o => (o.z > BEDS ? { ...o, yb: this.twoTone } : o)),
          i = c.findIndex(o => o.u >= 2 && o.z > BEDS);
        c.splice(
          i,
          0,
          { u: this.uz(BEDS - 0.001), z: BEDS - 0.001, yb: this.sill },
          { u: this.uz(BEDS + 0.001), z: BEDS + 0.001, yb: this.twoTone },
        );
        return c;
      },
      drawArches(m, st, depth, inner) {
        const front = Object.assign(Object.create(this), { axles: [this.axles[0]] });
        return Shell.prototype.drawArches.call(front, m, st, depth, inner);
      },
      g: G(
        {
          zb: [-1.36, -0.03],
          zt: [-1.2, -0.09],
          crownF: 0.02,
          crownM: 0.034,
          crownR: 0.016,
          belly: 0.012,
          bowB: 0.05,
          bowT: 0.035,
          bowBr: 0.012,
          bowTr: 0.01,
        },
        [
          [-1.36, 0.595],
          [-0.8, 0.615],
          [-0.03, 0.612],
        ],
        [
          [-1.2, 0.53],
          [-0.6, 0.545],
          [-0.09, 0.535],
        ],
        [
          [-1.2, 1.5],
          [-0.6, 1.525],
          [-0.09, 1.51],
        ],
      ),
    },
    door: [-1.28, -0.1],
    pillars: [],
    c: 0.9,
    ar: 0.6,
    belt: BLACK,
    roof: CREAM,
    belly: [0.5, 2.7],
    trim: { VELOUR: '#3a3f3c', VELOUR2: '#7d8a76', DASH: '#6f7f78', DASH2: '#8b9a90' },
    exhaust: [[0.42, 0.24, 1.6, 0.022]],
    rear: 'cab',
    fit: { dz: -0.82, pa: [0.95, 0.03, 0.04] },
    tail: { s: 0.52, y: 0.42 },
    lamps: { head: [0.44, 0.66], tail: [0.48, 0.47] },
  },
  // a long straight box for five people, their skis and a turbo nobody mentions
  shirakaba: {
    L: 4.72,
    Wd: 1.7,
    tyre: 0.31,
    kw: 0.98,
    wx: [0.735, 0.735],
    plate: ['長野52', 'ゆ', '88-08'],
    stock: 'web',
    shell: {
      ZF: -2.32,
      ZR: 2.32,
      rc: 0.13,
      bowF: 0.07,
      bowR: 0.03,
      sill: 0.18,
      leanF: 0.09,
      leanR: 0.05,
      flare: 0.022,
      arch: 0.355,
      axles: [-1.4, 1.27],
      hub: 0.31,
      lip: 0.034,
      roll: 0.036,
      sideLean: 0.15,
      underLean: 0.03,
      twoTone: 0.42,
      W: [
        [-2.32, 0.795],
        [-1.4, 0.83],
        [0, 0.838],
        [1.3, 0.835],
        [2.32, 0.805],
      ],
      Y: [
        [-2.32, 0.715],
        [-1.6, 0.8],
        [-0.85, 0.862],
        [0.5, 0.888],
        [2.32, 0.905],
      ],
      C: [
        [-2.32, 0.6],
        [-1.4, 0.675],
        [0, 0.7],
        [2.32, 0.72],
      ],
      crown: [
        [-2.32, 0.012],
        [-1.2, 0.03],
        [-0.8, 0.012],
        [2.32, 0.008],
      ],
      g: G(
        { zb: [-0.8, 2.17], zt: [-0.12, 1.83], bowB: 0.09, bowT: 0.045, bowBr: 0.035, bowTr: 0.02, crownM: 0.03, belly: 0.012 },
        [
          [-0.8, 0.705],
          [0.5, 0.725],
          [2.17, 0.695],
        ],
        [
          [-0.12, 0.575],
          [0.8, 0.59],
          [1.83, 0.57],
        ],
        [
          [-0.12, 1.335],
          [0.7, 1.368],
          [1.83, 1.352],
        ],
      ),
    },
    lo: [[0.2, 0.19, 0.2], 0, 0.45, 0],
    door: [-0.68, 0.45],
    pillars: [
      [0.425, 0.46, BLACK],
      [0.715, 0.765, BLACK],
    ],
    c: 0.945,
    belt: BLACK,
    trim: { VELOUR: '#2c3442', VELOUR2: '#8a93a6', DASH: '#3c4454', DASH2: '#56617a' },
    exhaust: [
      [0.52, 0.22, 2.36, 0.032],
      [0.44, 0.22, 2.36, 0.032],
    ],
    tail: { s: 0.76, y: 0.6 },
    lamps: { head: [0.58, 0.62], tail: [0.72, 0.78] },
  },
  // a wedge drawn with a ruler: one line from the nose to the roof, one line down again, the engine between
  shinkiro: {
    L: 4.26,
    Wd: 1.86,
    tyre: 0.315,
    kw: 1.18,
    wx: [0.775, 0.79],
    plate: ['神戸33', 'し', '19-82'],
    stock: 'aero',
    shell: {
      ZF: -2.1,
      ZR: 2.1,
      rc: 0.07,
      bowF: 0.06,
      bowR: 0.012,
      sill: 0.14,
      leanF: 0.55,
      leanR: 0.02,
      flare: 0.012,
      arch: 0.355,
      axles: [-1.24, 1.2],
      hub: 0.315,
      lip: 0.016,
      roll: 0.018,
      sideLean: 0.34,
      underLean: 0.1,
      twoTone: 0.49,
      W: [
        [-2.1, 0.86],
        [-1.24, 0.895],
        [0, 0.9],
        [1.2, 0.915],
        [2.1, 0.905],
      ],
      Y: [
        [-2.1, 0.47],
        [-1.3, 0.655],
        [-0.8, 0.735],
        [-0.2, 0.775],
        [0.6, 0.82],
        [1.3, 0.855],
        [2.1, 0.88],
      ],
      C: [
        [-2.1, 0.4],
        [-1.3, 0.5],
        [2.1, 0.6],
      ],
      crown: () => 0.006,
      // the nose is folded: it leans back over the lamps and tucks in under them
      inset(z, y, nx) {
        const d = Shell.prototype.inset.call(this, z, y, nx);
        return z < 0 && y < 0.345 ? d + (1 - nx * nx) * 0.95 * (0.345 - y) : d;
      },
      g: G(
        {
          zb: [-1.22, 1.24],
          zt: [-0.3, 0.42],
          crownF: 0.008,
          crownM: 0.014,
          crownR: 0.006,
          belly: 0.002,
          bowB: 0.05,
          bowT: 0.025,
          bowBr: 0.012,
          bowTr: 0.008,
        },
        [
          [-1.22, 0.72],
          [-0.2, 0.765],
          [0.5, 0.74],
          [1.24, 0.62],
        ],
        [
          [-0.3, 0.5],
          [0.1, 0.51],
          [0.42, 0.49],
        ],
        [
          [-0.3, 1.1],
          [0.1, 1.112],
          [0.42, 1.098],
        ],
      ),
    },
    lo: [[0.014, 0.013, 0.016], 0, 0.5, 0],
    door: [-0.95, 0.36],
    pillars: [],
    c: 0.6,
    ar: 0.86,
    belt: BLACK,
    trim: { VELOUR: '#1e1c22', VELOUR2: '#c8b48c', DASH: '#2a272e', DASH2: '#57503f' },
    exhaust: [
      [0.2, 0.25, 2.14, 0.036],
      [0.3, 0.25, 2.14, 0.036],
    ],
    rear: 'hatch',
    fit: { pa: [0.965, 0.022, 0.03] },
    tail: { s: 0.82, y: 0.52 },
    lamps: { head: [0.56, 0.4], tail: [0.62, 0.66] },
  },
});

// ---------- small tools ----------
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
const up = (y, prof) => prof.map(([d, h]) => [d, h + y]);

// ---------- what makes each car itself ----------
export const LOT_DETAIL = {
  hakobi(k, S, c, at, coarse) {
    const { m, uF, uz, g } = k,
      { x: bx, y: fl, z0, z1 } = BED,
      top = 0.889;
    both(sx => {
      // a face: two round lamps in a cream mask, a slot of a mouth, amber cheeks
      m.set(...CREAM);
      k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.665, 5).slice(1)], 0.585, 0.735, 0.006);
      k.chrome();
      k.oval(sx, s => S.uF(s), 0.44, 0.66, 0.092, 0.092, 0.016, { n: 26, dome: 0.004 });
      m.set([0.35, 0.37, 0.42], 0, 1, 14);
      k.oval(sx, s => S.uF(s), 0.44, 0.66, 0.08, 0.08, 0.021, { n: 24 });
      m.set(LAMP, 1.8, 0.9, 10);
      k.oval(sx, s => S.uF(s), 0.44, 0.66, 0.074, 0.074, 0.024, { n: 24, dome: 0.006 });
      m.set(LAMP, 5.5, 0.9, 10);
      k.oval(sx, s => S.uF(s), 0.44, 0.66, 0.042, 0.042, 0.032, { n: 18 });
      m.set(...DARK);
      k.band(sx, uF(0, 0.3, 3), 0.625, 0.7, 0.009);
      m.set([0.34, 0.33, 0.33], 0, 0.8, 14);
      for (let i = 0; i < 3; i++) k.band(sx, uF(0, 0.285, 3), 0.634 + i * 0.022, 0.643 + i * 0.022, 0.014, { caps: false });
      m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
      k.oval(sx, s => S.uF(s), 0.44, 0.505, 0.05, 0.026, 0.016, { n: 16, e: 2.6, dome: 0.006 });
      // pressed line round the cab and a drip rail
      m.set(...CUT);
      k.face(sx, uz(-1.4, -0.02), 0.742, 0.75, 0.003);
      // bumper: a painted tube, thick as a fist
      m.set(...CREAM);
      k.sweep(sx, k.noseRound(-1.34), [
        [0, 0.33],
        [0.05, 0.335],
        [0.066, 0.36],
        [0.066, 0.405],
        [0.05, 0.43],
        [0, 0.435],
      ]);
      // door: over the wheel, so its line runs round the arch
      m.set(...CUT);
      const [a, b] = c.door,
        arc = span(0, 1, 9).map(t => {
          const q = lerp(PI * 0.93, 0.1, t);
          return [S.axles[0] + Math.cos(q) * 0.335, S.hub + Math.sin(q) * 0.335];
        });
      S.line(
        m,
        sx,
        [
          [a, 0.86],
          [a, 0.6],
          [a - 0.0, 0.42],
        ],
        0.012,
      );
      S.line(
        m,
        sx,
        [
          [b, 0.86],
          [b, 0.6],
          [b, 0.34],
          [b - 0.05, 0.315],
          [-0.6, 0.315],
        ],
        0.012,
      );
      S.line(m, sx, arc, 0.011);
      // the gap behind the cab
      m.set('#040305');
      k.face(sx, uz(0.012, 0.05), 0.3, 0.878, 0.0035);
      // bed: hinged side gates with ribs, latches and rope hooks
      const ends = [0.075, 1.545];
      m.set(...CUT);
      k.face(sx, uz(ends[0], ends[1]), 0.572, 0.58, 0.003);
      for (const z of [0.09, 0.79, 1.5])
        S.line(
          m,
          sx,
          [
            [z, 0.575],
            [z, 0.87],
          ],
          0.008,
        );
      k.hi();
      for (const [z, w] of [
        [0.44, 0.6],
        [1.145, 0.61],
      ])
        for (const y of [0.63, 0.735]) k.band(sx, uz(z - w / 2, z + w / 2, 4), y, y + 0.05, 0.012);
      m.set(...IRON);
      for (const z of [0.12, 0.76, 0.82, 1.47]) k.band(sx, uz(z - 0.014, z + 0.014, 1), 0.79, 0.86, 0.018);
      if (!coarse)
        for (const z of [0.25, 0.6, 0.95, 1.3])
          m.tube(
            [
              [sx * 0.66, 0.572, z - 0.03],
              [sx * 0.69, 0.55, z - 0.02],
              [sx * 0.69, 0.55, z + 0.02],
              [sx * 0.66, 0.572, z + 0.03],
            ],
            0.006,
            4,
          );
      // the bed inside: paint worn dull, posts between the gates
      m.set([0.6, 0.59, 0.6], 0, 0.55, 7);
      m.quad(
        ...(sx > 0
          ? [
              [bx, fl, z0],
              [bx, fl, z1],
              [bx, top, z1],
              [bx, top, z0],
            ]
          : [
              [-bx, fl, z1],
              [-bx, fl, z0],
              [-bx, top, z0],
              [-bx, top, z1],
            ]),
      );
      k.hi();
      for (const z of [0.09, 0.79, 1.525]) m.box(sx * (bx - 0.012), fl, z, 0.03, top - fl - 0.004, 0.045, '');
      // the open frame: rail, spring, mudguard, and what hangs from it on each side
      m.set(...FRAME);
      m.box(sx * 0.36, 0.42, 0.82, 0.05, 0.1, 1.5, '');
      m.box(sx * 0.6, 0.53, 0.82, 0.05, 0.045, 1.5, '');
      for (const z of [0.2, 0.56, 1.4]) m.box(sx * 0.48, 0.5, z, 0.26, 0.05, 0.05, '');
      m.tube(
        span(-1, 1, 6).map(t => [sx * 0.47, 0.3 + 0.13 * t * t, S.axles[1] + t * 0.34]),
        0.018,
        4,
      );
      m.set('#0d0c10', 0, 0.35);
      const guard = (t, v) => {
        const q = lerp(PI * 0.94, 0.02, t);
        return [sx * lerp(0.46, 0.655, v), S.hub + Math.sin(q) * 0.295, S.axles[1] - 0.0 + Math.cos(q) * -0.31];
      };
      patch(m, guard, span(0, 1, 9), [0, 1], [0, 1, 0]);
      patch(m, (t, v) => guard(t, v).map((q, i) => q - (i === 1 ? 0.008 : 0)), span(0, 1, 9), [0, 1], [0, -1, 0]);
      card(m, [sx * 0.47, 0.13, 1.3], [sx * 0.645, 0.13, 1.3], [sx * 0.645, 0.33, 1.292], [sx * 0.47, 0.33, 1.292]); // mud flap
    });
    // tank on the left with its cap, battery box on the right
    m.set([0.09, 0.09, 0.1], 0, 0.6, 14);
    m.move(-0.53, 0.385, 0.12, 0, PI / 2);
    m.cyl(0, 0, 0, 0.1, 0.1, 0.42, coarse ? 8 : 16);
    m.pop();
    m.set(...IRON);
    for (const z of [0.2, 0.46]) m.box(-0.53, 0.282, z, 0.212, 0.206, 0.02, '');
    m.set(...BLACK);
    m.box(0.53, 0.29, 0.3, 0.2, 0.2, 0.3, '');
    // rear axle
    m.set(...FRAME);
    m.bar([-0.46, S.hub, S.axles[1]], [0.46, S.hub, S.axles[1]], 0.045, 6);
    m.box(0, S.hub - 0.09, S.axles[1], 0.2, 0.19, 0.2, '');
    // floor of the bed: boards with worn paint
    const n = coarse ? 1 : 9;
    for (let i = 0; i < n; i++) {
      const w = (2 * bx) / n,
        x = -bx + w * (i + 0.5),
        q = 0.9 + 0.2 * (((i * 37) % 7) / 7 - 0.5);
      m.set([0.17 * q, 0.135 * q, 0.1 * q], 0, 0.25);
      m.quad([x - w / 2 + 0.004, fl, z1], [x + w / 2 - 0.004, fl, z1], [x + w / 2 - 0.004, fl, z0], [x - w / 2 + 0.004, fl, z0]);
    }
    m.set('#060508');
    m.quad([-bx, fl - 0.004, z1], [bx, fl - 0.004, z1], [bx, fl - 0.004, z0], [-bx, fl - 0.004, z0]);
    m.set([0.6, 0.59, 0.6], 0, 0.55, 7);
    m.quad([bx, fl, z1], [-bx, fl, z1], [-bx, top, z1], [bx, top, z1]);
    m.quad([-bx, fl, z0], [bx, fl, z0], [bx, top, z0], [-bx, top, z0]);
    // top edge of the front board and the tailgate, which the shoulder leaves open
    k.hi();
    m.quad([-bx, top, z0], [bx, top, z0], [bx, top, 0.045], [-bx, top, 0.045]);
    m.quad([-bx, top, 1.572], [bx, top, 1.572], [bx, top, z1], [-bx, top, z1]);
    // back of the cab under and beside its window
    m.set(...CREAM);
    patch(
      m,
      (a, h) => {
        const p = S.rear(a, h);
        return [p[0], p[1], p[2] + 0.005];
      },
      span(-0.66, 0.66, 4),
      [0, 0.34],
      [0, 0.1, 1],
    );
    // the gate frame: ropes go over it, ladders lean on it
    m.set(...BLACK);
    both(sx => {
      m.bar([sx * 0.55, 0.87, 0.13], [sx * 0.55, 1.44, 0.13], 0.034, 8);
      m.bar([sx * 0.55, 1.0, 0.13], [sx * 0.55, 0.75, 0.42], 0.022, 6);
      m.bar([sx * 0.2, 0.89, 0.13], [sx * 0.2, 1.4, 0.13], 0.02, 6);
    });
    m.bar([-0.6, 1.44, 0.13], [0.6, 1.44, 0.13], 0.04, 8);
    m.bar([-0.55, 1.12, 0.13], [0.55, 1.12, 0.13], 0.022, 6);
    // load: a yellow crate and a coil of rope
    m.set([0.72, 0.46, 0.05], 0.02, 0.45);
    for (const [x, z, w, d] of [
      [-0.34, 1.12, 0.4, 0.02],
      [-0.34, 1.42, 0.4, 0.02],
      [-0.53, 1.27, 0.02, 0.32],
      [-0.15, 1.27, 0.02, 0.32],
    ]) {
      m.box(x, fl + 0.004, z, w, 0.07, d, '');
      m.box(x, fl + 0.105, z, w, 0.06, d, '');
      m.box(x + (w > d ? 0.15 : 0), fl + 0.06, z + (w > d ? 0 : 0.12), w > d ? 0.05 : 0.02, 0.05, w > d ? 0.02 : 0.05, '');
      m.box(x - (w > d ? 0.15 : 0), fl + 0.06, z - (w > d ? 0 : 0.12), w > d ? 0.05 : 0.02, 0.05, w > d ? 0.02 : 0.05, '');
    }
    m.set([0.5, 0.4, 0.24], 0.02, 0.2);
    if (!coarse)
      for (let j = 0; j < 3; j++)
        m.tube(
          span(0, 2 * PI, 14).map(a => [
            0.36 + Math.cos(a) * (0.13 - j * 0.012),
            fl + 0.018 + j * 0.026,
            1.3 + Math.sin(a) * (0.13 - j * 0.012),
          ]),
          0.015,
          5,
        );
    // tail: a black bar under the bed with everything on it, ribs on the gate
    m.set(...FRAME);
    m.box(0, 0.415, 1.585, 1.24, 0.11, 0.035, '');
    both(sx => {
      m.set(dim(RED, 0.3), 1.2, 0.6, 11);
      m.box(sx * 0.545, 0.43, 1.61, 0.085, 0.08, 0.03, '');
      m.set([1, 0.1, 0.055], 2.6, 0.5, 11);
      m.box(sx * 0.545, 0.45, 1.624, 0.05, 0.04, 0.008, '');
      m.set(dim(AMBER, 0.5), 2.6, 0.8, 13);
      m.box(sx * 0.455, 0.43, 1.61, 0.075, 0.08, 0.03, '');
      m.set(dim(RED, 0.4), 1.2, 0.6, 12);
      m.box(sx * 0.375, 0.43, 1.61, 0.065, 0.08, 0.03, '');
      m.set([0.6, 0.6, 0.62], 0.1, 0.9);
      m.box(sx * 0.31, 0.43, 1.61, 0.045, 0.08, 0.03, '');
      k.hi();
      k.band(sx, k.uR(0, 0.6, 2), 0.63, 0.68, 0.01);
      k.band(sx, k.uR(0, 0.6, 2), 0.735, 0.785, 0.01);
      m.set(...IRON);
      k.band(sx, k.uR(0.56, 0.59, 1), 0.79, 0.865, 0.022);
      m.set(...CUT);
      k.face(sx, k.uR(0, 0.63, 2), 0.572, 0.58, 0.003);
    });
    k.plate(0.415, 0.022, 0.26);
    k.plateF(0.312, -1.685);
    // the star on its forehead
    k.chrome();
    both(sx =>
      patch(
        m,
        (a, t) => {
          const r = 0.034 * (Math.abs(((a / PI) * 5) % 2) < 0.5 || Math.abs(((a / PI) * 5) % 2) > 1.5 ? 1 : 0.45) * t,
            p = S.skin(S.uF(Math.max(0, Math.sin(a) * r)), 0.79 + Math.cos(a) * r, 0.006);
          return [sx * p[0], p[1], p[2]];
        },
        span(0, PI, 10),
        [1, 0.01],
        [0, 0, -1],
      ),
    );
    // rain gutter and three small lamps nobody needs on the roof edge
    m.set(...CREAM);
    both(sx =>
      m.tube(
        span(0, 1, 6).map(s => {
          const p = S.side(s, 1);
          return [sx * (p[0] + 0.012), p[1] - 0.004, p[2]];
        }),
        0.011,
        5,
      ),
    );
  },

  shirakaba(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      NR = k.noseRound(-1.9),
      TR = k.tailRound(1.8);
    both(sx => {
      // deep square bumpers, grey below and body colour above
      m.set(...c.lo);
      const low = [
        [0, 0.2],
        [0.05, 0.205],
        [0.075, 0.24],
        [0.08, 0.375],
        [0.07, 0.39],
      ];
      k.sweep(sx, NR, low);
      k.sweep(sx, TR, low);
      k.hi();
      const high = [
        [0.07, 0.395],
        [0.078, 0.4],
        [0.078, 0.475],
        [0.055, 0.5],
        [0, 0.505],
      ];
      k.sweep(sx, NR, high);
      k.sweep(sx, TR, up(0.02, high));
      m.set([0.75, 0.05, 0.06], 0.2, 0.4);
      for (const r of [NR, TR])
        k.sweep(sx, r, [
          [0.079, 0.383],
          [0.082, 0.384],
          [0.082, 0.394],
          [0.079, 0.395],
        ]);
      // wide square lamps either side of a slim grille
      m.set(...DARK);
      k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.86, 5).slice(1)], 0.535, 0.7, 0.004);
      m.set('#2a2932', 0, 0.5);
      for (let i = 0; i < 4; i++) k.band(sx, uF(0, 0.33, 3), 0.553 + i * 0.035, 0.565 + i * 0.035, 0.01, { caps: false });
      m.set([0.9, 0.06, 0.05], 0.5, 0.3);
      k.band(sx, uF(0.2, 0.3, 1), 0.6, 0.625, 0.014);
      k.chrome();
      k.band(sx, uF(0.35, 0.68, 4), 0.543, 0.694, 0.01);
      for (const [a, b] of [
        [0.36, 0.512],
        [0.522, 0.67],
      ]) {
        m.set([0.35, 0.37, 0.42], 0, 1, 14);
        k.face(sx, uF(a, b, 2), 0.552, 0.685, 0.0125);
        m.set(LAMP, 1.7, 0.9, 10);
        k.face(sx, uF(a + 0.008, b - 0.008, 2), 0.561, 0.676, 0.014);
        m.set(LAMP, 5, 0.9, 10);
        k.face(sx, uF(a + 0.036, b - 0.036, 1), 0.59, 0.648, 0.016);
      }
      m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
      k.band(sx, uF(0.7, 0.85, 5), 0.545, 0.692, 0.011);
      // square fog lamps in the bumper, yellow as they were
      k.blk();
      k.sweep(sx, uF(0.4, 0.62, 2), [
        [0.0805, 0.26],
        [0.083, 0.262],
        [0.083, 0.362],
        [0.0805, 0.364],
      ]);
      m.set([1, 0.72, 0.16], 2.6, 0.9, 10);
      k.sweep(sx, uF(0.43, 0.59, 2), [
        [0.084, 0.278],
        [0.086, 0.279],
        [0.086, 0.345],
        [0.084, 0.346],
      ]);
      // tall tail lamps up the corners
      m.set(...DARK);
      k.band(sx, uR(0.6, 0.84, 5), 0.53, 0.885, 0.006);
      k.cell(sx, uR(0.615, 0.825, 4), 0.765, 0.872, RED, 1.2, 11);
      k.cell(sx, uR(0.615, 0.825, 4), 0.66, 0.752, AMBER, 2.4, 13);
      m.set([0.42, 0.42, 0.44], 0.1, 0.9);
      k.face(sx, uR(0.615, 0.825, 4), 0.612, 0.648, 0.014);
      k.cell(sx, uR(0.615, 0.825, 4), 0.543, 0.6, RED, 1.2, 12);
      // cladding: a grey plank along the doors, a red thread over it
      m.set(...c.lo);
      k.band(sx, uz(-1.0, 0.88), 0.17, 0.24, 0.016);
      k.band(sx, uz(-1.02, 0.89), 0.425, 0.52, 0.018);
      m.set([0.75, 0.05, 0.06], 0.25, 0.4);
      k.face(sx, uz(-1.02, 0.89), 0.505, 0.513, 0.0195);
      // rear door: its lines and handle
      m.set(...CUT);
      const yb = z => S.ring(S.uz(z), 0)[1];
      S.line(
        m,
        sx,
        [
          [1.45, yb(1.45)],
          [1.44, 0.8],
          [1.36, 0.69],
        ],
        0.012,
      );
      S.line(
        m,
        sx,
        span(0.47, 0.9, 3).map(z => [z, 0.25]),
        0.012,
      );
      m.set(...DARK);
      const hy = S.C(1.3) + 0.045;
      k.face(sx, uz(1.2, 1.39, 2), hy - 0.022, hy + 0.024, 0.003);
      k.blk();
      k.band(sx, uz(1.215, 1.375, 2), hy - 0.006, hy + 0.022, 0.014);
      // roof rails on three feet
      const R = s => {
        const p = S.side(s, 1);
        return [sx * (p[0] - 0.045), p[1] + 0.062, p[2]];
      };
      m.tube(span(0.13, 0.93, coarse ? 3 : 9).map(R), 0.014, coarse ? 4 : 7);
      for (const s of [0.13, 0.53, 0.93]) {
        const p = R(s);
        m.bar([p[0], p[1] - 0.055, p[2]], p, 0.03, 6);
      }
      // fuel flap
      if (sx > 0) {
        m.set(...CUT);
        S.line(
          m,
          1,
          [
            [1.72, 0.66],
            [1.72, 0.78],
            [1.86, 0.78],
            [1.86, 0.66],
            [1.72, 0.66],
          ],
          0.008,
        );
      }
    });
    // the one thing that gives it away: a scoop on the bonnet
    const P = [
        [-1.33, 0],
        [-1.32, 0.05],
        [-1.27, 0.058],
        [-0.99, 0.016],
        [-0.97, 0],
      ],
      sc = (a, v) => {
        const i = Math.min(3, Math.floor(v)),
          t = v - i,
          z = lerp(P[i][0], P[i + 1][0], t),
          x = a * lerp(0.3, 0.27, v / 4),
          e = Math.min(1, (1 - Math.abs(a)) * 9);
        return [x, S.top(x, z) + lerp(P[i][1], P[i + 1][1], t) * e, z];
      };
    k.hi();
    patch(m, sc, [-1, -0.95, -0.88, -0.4, 0, 0.4, 0.88, 0.95, 1], [1, 2, 3, 4], [0, 1, 0], { full: true });
    m.set('#030304');
    patch(m, sc, [-0.94, -0.88, 0, 0.88, 0.94], [0.02, 0.98], [0, 0, -1], { full: true });
    k.hi();
    for (const x of [-0.1, 0.1]) m.box(x, S.top(x, -1.322) - 0.01, -1.322, 0.01, 0.054, 0.012, '');
    // tailgate: its cut, a garnish between the lamps, wiper
    m.set(...CUT);
    both(sx => S.band(m, sx, k.uR(0, 0.595, 3), 0.535, 0.543, 0.003, { lid: false, caps: false }));
    m.set(...DARK);
    both(sx => k.band(sx, k.uR(0, 0.59, 3), 0.755, 0.875, 0.006));
    k.sideSign(at.turbo, 0.68, 0.437, 0.3, [1, 1, 1], 0.4, 0.022);
    k.plate(0.575, 0.002);
    k.plateF(0.415, S.F.zE - 0.09);
    k.blk();
    m.bar([-0.05, 0.93, 2.215], [0.3, 1.03, 2.185], 0.013);
    // small lip over the rear glass
    k.hi();
    patch(
      m,
      (a, v) => {
        const p = S.roof(a * 0.96, 1);
        return [p[0], p[1] + 0.004 + 0.006 * v, p[2] - 0.02 + 0.09 * v];
      },
      span(-1, 1, 8),
      [0, 1],
      [0, 1, 0],
    );
    patch(
      m,
      (a, v) => {
        const p = S.roof(a * 0.96, 1);
        return [p[0], p[1] + 0.01 - 0.022 * v, p[2] + 0.07 - 0.07 * v];
      },
      span(-1, 1, 8),
      [0, 1],
      [0, -1, 0.5],
    );
  },

  shinkiro(k, S, c, at, coarse) {
    const { m, uF, uR, uz } = k,
      all = (b, n = 4) => [...span(5, 4, 4), ...uR(S.R.xc, b, n).reverse().slice(1)].reverse();
    both(sx => {
      // the nose: one strip of dark glass with four square lamps behind it, burning day and night
      m.set(...SMOKE);
      k.band(sx, [...span(0, 1, 5), ...uF(S.F.xc, 0.885, 4).slice(1)], 0.352, 0.452, 0.005);
      for (const [a, b] of [
        [0.4, 0.53],
        [0.555, 0.685],
      ]) {
        m.set([0.32, 0.34, 0.4], 0, 1, 14);
        k.face(sx, uF(a, b, 2), 0.362, 0.443, 0.008);
        m.set(LAMP, 1.8, 0.9, 10);
        k.face(sx, uF(a + 0.007, b - 0.007, 2), 0.368, 0.437, 0.0095);
        m.set(LAMP, 5.6, 0.9, 10);
        k.face(sx, uF(a + 0.03, b - 0.03, 1), 0.384, 0.421, 0.011);
      }
      m.set(dim(AMBER, 0.6), 2.6, 0.9, 13);
      k.face(sx, uF(0.71, 0.875, 5), 0.372, 0.433, 0.008);
      // chin: black, with two wide mouths and a sharp blade under them
      m.set('#040405', 0, 0.12);
      k.band(sx, uF(0.13, 0.78, 5), 0.205, 0.315, 0.004);
      m.set('#1e1d25', 0, 0.5);
      for (const y of [0.235, 0.275]) k.band(sx, uF(0.15, 0.76, 4), y, y + 0.007, 0.009, { caps: false });
      k.blk();
      k.sweep(sx, k.noseRound(-1.66), [
        [0, 0.12],
        [0.075, 0.12],
        [0.085, 0.13],
        [0.06, 0.15],
        [-0.02, 0.165],
      ]);
      // one crease from lamp to lamp along the whole flank, a thread of red in it
      m.set([0.85, 0.05, 0.06], 0.3, 0.4);
      for (const [a, b] of [
        [-1.95, -1.62],
        [-0.87, 0.83],
        [1.57, 1.99],
      ])
        k.face(sx, uz(a, b, 4), 0.494, 0.502, 0.003);
      // the scoop: a long triangle let into the door, open to the intake behind it
      m.set('#030304', 0, 0.2);
      patch(
        m,
        (t, v) => {
          const z = lerp(-0.52, 0.42, t),
            p = S.skin(S.uz(z), lerp(0.615 - 0.075 * t, 0.63 + 0.075 * t, v), 0.004);
          return [sx * p[0], p[1], p[2]];
        },
        span(0, 1, 6),
        [0, 1],
        [sx, 0, 0],
      );
      patch(
        m,
        (z, v) => {
          const p = S.skin(S.uz(z + (v - 0.5) * 0.1), lerp(0.3, 0.72, v), 0.006);
          return [sx * p[0], p[1], p[2]];
        },
        span(0.46, 0.72, 3),
        span(0, 1, 8),
        [sx, 0, 0],
      );
      k.st([[0.05, 0.05, 0.06], 0, 0.7, 0]);
      for (let i = 0; i < 4; i++)
        k.band(sx, uz(0.47 + i * 0.012, 0.71 + i * 0.012, 2), 0.36 + i * 0.09, 0.375 + i * 0.09, 0.014, { caps: false });
      k.blk();
      k.band(sx, uz(-0.86, 0.82), 0.125, 0.185, 0.02);
      // buttresses: the pillar runs on over the deck as a thin fin
      const B = (t, h) => {
        const p = S.side(lerp(0.62, 1, t), 0);
        const z = lerp(0.5, 1.86, t),
          x = lerp(0.64, 0.74, t),
          y = S.top(x, z) + h * lerp(0.2, 0.012, t);
        return [sx * (x - h * lerp(0.13, 0.01, t)), y, z];
      };
      k.hi();
      patch(m, B, span(0, 1, 5), [0, 1], [sx, 0.5, 0]);
      patch(
        m,
        (t, h) => {
          const p = B(t, h);
          return [p[0] - sx * 0.02, p[1], p[2]];
        },
        span(0, 1, 5),
        [0, 1],
        [-sx, 0, 0],
      );
      patch(
        m,
        (t, v) => {
          const p = B(t, 1);
          return [p[0] - sx * 0.02 * v, p[1], p[2]];
        },
        span(0, 1, 5),
        [0, 1],
        [0, 1, 0],
      );
      // tail: black from side to side, each lamp a grid of six behind bars
      m.set(...DARK);
      k.band(sx, all(0.885), 0.5, 0.835, 0.006);
      m.set(...SMOKE);
      k.band(sx, all(0.87), 0.575, 0.76, 0.01);
      for (let i = 0; i < 4; i++) {
        const a = 0.335 + i * 0.13,
          col = i === 2 ? AMBER : RED,
          mode = i === 0 ? 12 : i === 2 ? 13 : 11;
        for (const [y0, y1] of [
          [0.585, 0.662],
          [0.673, 0.75],
        ])
          k.cell(sx, uR(a, a + 0.118, 2), y0, y1, i === 2 && y0 < 0.6 ? RED : col, 1.25, i === 2 && y0 < 0.6 ? 11 : mode, 0.014);
      }
      m.set(dim(RED, 0.4), 0.5, 0.9, 11);
      for (let i = 0; i < 4; i++) k.band(sx, uR(0, 0.315, 2), 0.592 + i * 0.041, 0.602 + i * 0.041, 0.013, { caps: false });
      m.set(...DARK);
      k.band(sx, uR(0, 0.86, 4), 0.15, 0.36, 0.006);
      k.hi();
      for (const s of [0.42, 0.62]) k.band(sx, uR(s, s + 0.014, 1), 0.14, 0.33, 0.03);
      // vents on the front lid
      m.set('#040405', 0, 0.3);
      for (let i = 0; i < 3; i++)
        k.top(
          [
            [sx * 0.2, -1.52 + i * 0.07],
            [sx * 0.5, -1.47 + i * 0.07],
          ],
          0.03,
          0.004,
        );
    });
    // engine lid: slats over the glass and two long grilles beside the spine
    k.blk();
    for (let i = 0; i < 5; i++) {
      const h = 0.06 + i * 0.165,
        f = (a, v, l) => {
          const p = S.rear(a, h + v * 0.13);
          return [p[0], p[1] + 0.01 + 0.026 * v * l, p[2] + 0.004];
        };
      patch(m, (a, v) => f(a, v, 1), span(-0.84, 0.84, 4), [0, 1], [0, 1, 1]);
      patch(m, (a, v) => f(a, 1, v), span(-0.84, 0.84, 4), [0, 1], [0, 0, -1]);
    }
    both(sx => {
      m.set('#030304', 0, 0.3);
      const D = (dy, x0, x1, za, zb) =>
        patch(
          m,
          (a, b) => {
            const x = sx * lerp(x0, x1, a),
              z = lerp(za, zb, b);
            return [x, S.top(x, z) + dy, z];
          },
          [0, 1],
          [0, 1],
          [0, 1, 0],
        );
      D(0.004, 0.09, 0.55, 1.36, 1.96);
      m.set([0.035, 0.034, 0.04], 0, 0.7);
      for (let i = 0; i < 7; i++) {
        const z = 1.375 + i * 0.084;
        patch(
          m,
          (a, b) => {
            const x = sx * lerp(0.1, 0.54, a),
              q = z + b * 0.058;
            return [x, S.top(x, q) + 0.005 + 0.018 * b, q];
          },
          [0, 1],
          [0, 1],
          [0, 1, -0.2],
        );
      }
    });
    // a little upturned edge along the tail
    k.hi();
    const E = [
        [-0.1, 0.001],
        [-0.02, 0.03],
        [-0.004, 0.028],
        [0, -0.005],
      ],
      W = S.xi(1.9) * 0.985;
    patch(
      m,
      (a, v) => {
        const i = Math.min(2, Math.floor(v)),
          t = v - i,
          x = a * W,
          z = k.eR(x) + 0.03 + lerp(E[i][0], E[i + 1][0], t);
        return [x, S.top(x, z) + lerp(E[i][1], E[i + 1][1], t), z];
      },
      span(-1, 1, 6),
      [0, 1, 2, 3],
      [0, 1, 0.3],
      { full: true },
    );
    k.plate(0.385, 0.006);
    k.plateF(0.205, S.F.zE - 0.075);
  },
};

// ---------- wheels ----------
/** Colour of the spokes and the lip, and how many spokes fleet.js draws itself (none) */
export const LOT_WHEELS = {
  steel: { sp: ['#cfc8b8', 0, 0.6, 0], lip: ['#cfc8b8', 0, 0.6, 0] },
  web: { sp: [[0.5, 0.51, 0.56], 0, 0.95, 14], lip: [[0.6, 0.61, 0.66], 0, 1, 14] },
  aero: { sp: [[0.36, 0.37, 0.42], 0, 0.9, 14], lip: [[0.55, 0.56, 0.62], 0, 1, 14] },
};
/** The face of one, drawn as fleet.js does: q(r, angle, x) a point, spoke(...) a bar */
export function lotWheel(m, style, { q, spoke, coarse, X }) {
  const n = coarse ? 14 : 36,
    ring = pts => lathe(m, pts, n);
  if (style === 'steel') {
    // a pressed disc with a ring of slots and a chrome cap
    ring([
      [0.2, X + 0.006],
      [0.185, X - 0.01],
      [0.168, X + 0.004],
      [0.14, X + 0.022],
      [0.1, X + 0.016],
      [0.05, X + 0.026],
    ]);
    m.set('#050408');
    for (let i = 0; i < 12; i++) spoke((i / 12) * 2 * PI, 0.148, 0.166, 0.013, 0.015, X + 0.0225, X + 0.01, 0, 0.001);
    m.set([0.6, 0.61, 0.66], 0, 1, 14);
    lathe(
      m,
      [
        [0.082, X + 0.018],
        [0.08, X + 0.04],
        [0.06, X + 0.056],
        [0, X + 0.062],
      ],
      coarse ? 10 : 20,
    );
  } else if (style === 'web') {
    // ten pairs of thin spokes
    const N = coarse ? 10 : 11;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI;
      if (coarse) spoke(a, 0.03, 0.2, 0.016, 0.016, 0.066, X + 0.006);
      else for (const d of [-1, 1]) spoke(a + d * 0.05, 0.035, 0.2, 0.0075, 0.008, 0.068, X + 0.006, d * 0.045, 0.022);
    }
    ring([
      [0.2, X + 0.01],
      [0.19, X + 0.012],
      [0.186, X + 0.002],
    ]);
  } else {
    // a flat disc with five long slots, square cut
    ring([
      [0.2, X + 0.012],
      [0.15, X + 0.022],
      [0.05, X + 0.026],
    ]);
    m.set('#050408');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * PI;
      patch(
        m,
        (t, r) => q(r, a + t, X + lerp(0.0265, 0.0145, clamp((r - 0.05) / 0.15, 0, 1)) + 0.002),
        span(-0.42, 0.42, coarse ? 2 : 5),
        [0.138, 0.182],
        [1, 0, 0],
      );
      m.set([0.62, 0.63, 0.68], 0, 1, 14);
      spoke(a + PI / 5, 0.075, 0.19, 0.004, 0.006, X + 0.027, X + 0.0165, 0, 0.002);
      m.set('#050408');
    }
  }
}
