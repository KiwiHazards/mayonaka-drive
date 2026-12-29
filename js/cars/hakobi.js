// Hoshi Hakobi 360: a kei truck from the second-hand lot. A box on a box: cab over the front wheels, an open bed.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.012, 0.004, 0.006], 0, 0.95, 0],
  FRAME = [[0.03, 0.028, 0.032], 0, 0.3, 0],
  CREAM = [[0.62, 0.55, 0.42], 0.02, 0.85, 0],
  IRON = [[0.2, 0.2, 0.22], 0, 0.6, 14],
  dim = (c, k) => c.map(v => v * k);
/** The bed of the truck: half width inside, floor, front and back */
const BED = { x: 0.598, y: 0.645, z0: 0.075, z1: 1.545 };
const BEDS = BED.z0 - 0.015; // where the open frame begins, behind the cab
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
const up = (y, prof) => prof.map(([d, h]) => [d, h + y]);
export default {
  id: 'hakobi',
  /** Its place in every list. A new car takes the next number */
  no: 8,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'used',
  /** The chapter from which it stands there */
  from: 1,
  /** What the dealer has to say about it */
  says: 'It has carried tofu, tatami and one very calm goat. Light, slow, and sideways before you have finished asking.',
  /** Its row in CAR_STATS (js/career.js). top is its gearing, real what it reaches */
  stats: {
    name: 'Hoshi Hakobi 360',
    jp: '星ハコビ360',
    cls: 'D',
    price: 280000,
    kw: 40,
    kg: 570,
    grip: 0.98,
    drive: 'rwd',
    top: 182,
    real: 149,
    drag: 0.42,
    aero: 0,
    brake: 0.96,
    steer: 1.2,
    slide: 0.95,
    turbo: 0,
    redline: 8500,
    speeds: 5,
    voice: 'kei',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Superbike four',
    jp: '二輪の四発',
    price: 3600000,
    desc: 'The engine of a racing motorcycle, under the bed. It screams all the way to the market.',
    stats: {
      kw: 128,
      kg: 625,
      grip: 1.23,
      top: 262,
      aero: 0.35,
      brake: 1.25,
      steer: 1.14,
      slide: 0.6,
      redline: 10000,
      speeds: 6,
      voice: 'four',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 25],
    ['tofu', 3],
    ['slide', 400],
    ['limit', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, L, COURSE }) => [
    ev(
      1,
      'lot1',
      'race',
      'd1',
      COURSE('d1', 2, 1971, 'chuo', 'yasukuni', 'hibiya', 'harumi', 'chuo'),
      null,
      'First to market',
      '市場一番乗り',
      'Four Hakobi, two laps of closed streets, and the good parking space at the fish market.',
      ['riku', 'taichi', 'saeko'],
      0,
      400000,
      400,
      { only: 'hakobi', fleet: 'hakobi', keen: 1.12 },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.34, 1.39, 0.01],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.55, z: -0.6, half: 0.56 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: {
    lock: 44,
    fd: 4.7,
    diffPower: 15,
    camberF: -0.6,
    camberR: 0,
    springF: 80,
    springR: 105,
    arbF: 3,
    arbR: 2,
    presF: 1.9,
    presR: 2.2,
  },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.757,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-1.28, -0.1],
  /** Door mirrors (js/mirrors.js) */
  mirror: {
    w: 0.115,
    h: 0.19,
    d: 0.05,
    n: 4.2,
    nose: [0.004, -0.002],
    toe: 0.12,
    lift: 0.13,
    out: 0.045,
    arms: 2,
    thick: [0.007, 0.008],
    rim: 'chrome',
  },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.33, 0.062],
    rear: [0.33, 0.004],
    core: [
      [0.318, 0.026, 0, 0.24, 0.006, 0.006, 0.04],
      [0.316, 0.034, 0, 0.32, 0.006, 0.006, 0.05],
    ],
    pipe: 1.652,
    lz: -1.1,
    plate: [0.415, 0.022, 0.26],
    small: true,
    bed: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['築地40', 'は', '3-60', '#f2c81e', '#17130a'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ clamp, lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 3.24,
      Wd: 1.36,
      tyre: 0.25,
      kw: 0.72,
      wx: [0.565, 0.565],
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
    detail(k, S, c, at, coarse) {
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
    wheels: { steel: { sp: ['#cfc8b8', 0, 0.6, 0], lip: ['#cfc8b8', 0, 0.6, 0] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { q, spoke, coarse, X }) {
      const n = coarse ? 14 : 36,
        ring = pts => lathe(m, pts, n);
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
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BLACK, BRIGHT, CHROME, CX, GOLD, STACK, span, rounded } = t;
    return {
      trim: { VELOUR: '#39443f', VELOUR2: '#93a08a', DASH: '#8d9c8c', DASH2: '#728277' },
      hood: {
        shape: t.folded([
          [-0.212, BASE],
          [-0.204, 0.972],
          [0.204, 0.998],
          [0.212, BASE],
        ]),
        thick: 0.014,
        cup: [0.035, 0.035, 0.04],
      },
      radio: { ...STACK, rect: [-0.085, 0.253, 0.085, 0.297], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          cream = '#e6dcc2',
          red = [0.62, 0.035, 0.06];
        // no console: a rubber mat over the hump, a long lever straight out of the floor
        st('#1a1a1c', 0, 0.2);
        t.pad(m, 0, 0.3, 0.1, 0.34, 0.1, 1.1, 0.03);
        st('#0e0d10');
        t.turned(m, 0, 0.36, 0.1, [
          [0.05, 0],
          [0, 0.03],
        ]);
        t.lever(k, 0, 0.38, 0.04, 0.32, 0.01, CHROME, [cream, 0.12, 0.6], 0.024);
        t.handbrake(k, -0.09, 0.42, '#2a2a2e');
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.902], [-0.4, 0.9], [-0.362, 0.896], [-0.35, 0.882], [-0.348, 0.862]],
          colour: V.DASH,
          gloss: 0.5,
          facet: true,
        });
        st(cream, 0.14, 0.4);
        t.edge(k, f, -0.71, -0.2, 5, 0.008, [0, 0, 0.004], 3, 6);
        t.edge(k, f, 0.62, 0.71, 5, 0.008, [0, 0, 0.004], 1, 6);
        t.face(k, f, V.DASH, V.DASH2);
        // the tray that holds a working day: slips on a clip, a pencil, a tin of tea
        st('#101210');
        m.box(-0.45, 0.745, -0.334, 0.48, 0.1, 0.006, '');
        st(V.DASH2, 0.1, 0.4);
        m.box(-0.45, 0.735, -0.3, 0.5, 0.012, 0.09, '');
        m.box(-0.45, 0.747, -0.258, 0.5, 0.022, 0.008, '');
        m.move(-0.56, 0.752, -0.3, 0.12);
        st('#7a4a24', 0.1);
        m.box(0, 0, 0, 0.13, 0.005, 0.07, '');
        st('#e8e2d2', 0.2);
        m.box(0, 0.006, 0.004, 0.115, 0.004, 0.06, '');
        st('#3a5a9a', 0.2);
        for (let i = 0; i < 3; i++) m.box(-0.01, 0.0102, -0.008 + i * 0.013, 0.08, 0.001, 0.003, '');
        st(BRIGHT, 0.1, 0.9);
        m.box(0, 0.007, -0.03, 0.04, 0.008, 0.012, '');
        m.pop();
        st('#2f7d4a', 0.18, 0.7);
        m.cyl(-0.31, 0.747, -0.29, 0.022, 0.022, 0.075, 12);
        st('#e8d9a0', 0.25, 0.6);
        m.cyl(-0.31, 0.768, -0.29, 0.0225, 0.0225, 0.022, 12);
        t.column(k, '#2a2c2c');
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [cream, 0.16, 0.4], glow: [0.5, 0.9, 0.5] });
        // one box under the dash: a wireless, two heater levers, an ashtray
        t.stackAt(k, STACK, () => {
          st('#1c1e1e', 0.05, 0.4);
          m.box(0, 0.1, -0.06, 0.226, 0.215, 0.12, '');
          t.glass(k, this.radio.rect, [CHROME, 0.18, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.072, 0.222, 0.004, 0.017, cream, 0.3);
          st('#0b080b');
          for (const y of [0.186, 0.166]) m.box(0, y, 0.006, 0.17, 0.006, 0.005, '');
          st(red, 0.5, 0.6);
          m.box(-0.045, 0.18, 0.012, 0.018, 0.016, 0.014, '');
          st([0.1, 0.25, 0.7], 0.5, 0.6);
          m.box(0.03, 0.16, 0.012, 0.018, 0.016, 0.014, '');
          st(CHROME, 0.1, 0.9);
          m.box(0, 0.112, 0.004, 0.12, 0.036, 0.008, '');
        });
        t.vent(k, 0.665, 0.79, 0.06, 0.04, 3, -0.3, '#cfc6ae', cream);
      },
      odds(k) {
        const { m, st, S, dy, dz, kx } = k,
          P = (a, h) => {
            const p = S.rear(a, h);
            return [p[0] / kx, p[1] - dy, p[2] - dz - 0.02];
          };
        t.demist(k, 3);
        // the back wall, close behind the seat: vinyl below, painted steel round the little window
        st('#39443f', 0.12);
        m.quad([-0.7, 0.05, 0.765], [0.7, 0.05, 0.765], P(0.99, 0), P(-0.99, 0));
        st('#a9a68f', 0.16, 0.2);
        for (const [a0, a1, h0, h1] of [
          [-1, 1, 0, 0.35],
          [-1, -0.59, 0.35, 1],
          [0.59, 1, 0.35, 1],
        ])
          m.quad(P(a0, h0), P(a1, h0), P(a1, h1), P(a0, h1));
        // a charm for safe roads, from Namiyoke in the market
        st('#c8303c', 0.3);
        m.box(0.05, 1.085, -0.215, 0.03, 0.045, 0.006, '');
        st('#f0d070', 0.4);
        m.box(0.05, 1.095, -0.2115, 0.012, 0.026, 0.002, '');
        m.bar([0.05, 1.13, -0.215], [0.012, 1.235, -0.215], 0.002, 4);
      },
      seat(k, x) {
        const { m, st, V } = k,
          s = Math.sign(x);
        // one bench in two halves, piped, upright, no headrest to speak of
        st('#232826');
        m.box(x, 0.3, 0.44, 0.6, 0.12, 0.5, '');
        st(V.VELOUR);
        t.pad(m, x - s * 0.02, 0.475, 0.43, 0.63, 0.13, 0.54, 0.045);
        m.move(x - s * 0.02, 0.5, 0.685, 0, 0.07);
        st(V.VELOUR);
        t.pad(m, 0, 0.3, 0, 0.63, 0.56, 0.11, 0.045);
        for (let i = 0; i < 5; i++) {
          st(V.VELOUR2, 0.12);
          t.pad(m, -0.2 + i * 0.1, 0.29, -0.052, 0.088, 0.42, 0.024, 0.01);
        }
        st('#e6dcc2', 0.14, 0.4);
        m.bar([-0.28, 0.555, -0.045], [0.28, 0.555, -0.045], 0.008, 5);
        // a towel over the driver's half
        if (s > 0) {
          st('#e4ded2', 0.12);
          rounded(m, 0, 0.5, -0.004, 0.34, 0.17, 0.136, 0.05, 2);
          st('#3a62a8', 0.16);
          m.box(0, 0.445, -0.0745, 0.33, 0.014, 0.003, '');
        }
        m.pop();
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx, '#e6dcc2');
        st(V.DASH, 0.1, 0.5);
        t.onDoor(m, sx, 0.62, 0.17, -0.3, 0.42);
        // window winder and a strap
        st(CHROME, 0.14, 0.9);
        m.bar([sx * 0.632, 0.72, 0.02], [sx * 0.622, 0.66, -0.05], 0.011, 6);
        st('#e6dcc2', 0.12, 0.5);
        m.bar([sx * 0.622, 0.66, -0.05], [sx * 0.59, 0.66, -0.05], 0.017, 7);
        st('#17181a', 0.04);
        t.pad(m, sx * 0.635, 0.79, 0.16, 0.035, 0.03, 0.3, 0.012);
      },
      wheel: {
        R: 0.192,
        r: 0.0095,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#1c1f1e', 0.04, 0.6]);
          m.set('#1c1f1e', 0.05, 0.5);
          for (const a of [-14, 194]) t.spoke(m, [0, -0.006], t.polar(a * RAD, R), 0.03, 0.016, -0.02);
          m.set(CHROME, 0.14, 0.95);
          m.tube(
            span(200 * RAD, 340 * RAD, 14).map(a => [Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, 0.004]),
            0.0045,
            6,
          );
          t.boss(m, 0.04, ['#e6dcc2', 0.16, 0.5], 0.004);
          m.set([0.62, 0.035, 0.06], 0.5, 0.6);
          t.turned(m, 0, -0.006, 0.013, [
            [0.016, 0],
            [0, 0.004],
          ]);
        },
      },
    };
  },
};
