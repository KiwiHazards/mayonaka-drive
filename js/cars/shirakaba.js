// Hayama Shirakaba Turbo: an estate from the second-hand lot, four driven wheels and a big turbo.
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
/** Where the load floor of the estate meets its tailgate */
const S_BACK = 2.15;
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
const up = (y, prof) => prof.map(([d, h]) => [d, h + y]);
export default {
  id: 'shirakaba',
  /** Its place in every list. A new car takes the next number */
  no: 9,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'used',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'One careful owner, a doctor with a long way to work. She never said why it needed the big turbo.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hayama Shirakaba Turbo',
    jp: '葉山シラカバ ターボ',
    cls: 'C',
    price: 3600000,
    kw: 170,
    kg: 1400,
    grip: 1.11,
    drive: 'awd',
    top: 236,
    drag: 0.38,
    aero: 0.15,
    brake: 1.14,
    steer: 0.96,
    slide: 0.35,
    turbo: 0.6,
    redline: 6800,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Snowline six',
    jp: '雪線の直六',
    price: 6600000,
    desc: 'Six cylinders and two turbos where the ski bags used to go.',
    stats: { kw: 250, kg: 1430, grip: 1.2, top: 276, aero: 0.4, brake: 1.28, steer: 1.02, redline: 7800, speeds: 6, voice: 'six' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['rain', 2],
    ['speed', 210],
    ['battle', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, L, COURSE }) => [
    ev(
      2,
      'lot2',
      'time',
      'b2',
      L(1),
      null,
      'Early lift',
      '始発リフト',
      'One lap of the way to the snow. The lifts open at eight, and you left it very late.',
      [],
      0.4,
      900000,
      800,
      { only: 'shirakaba' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.81, 1.71, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.39, z: 0.96, half: 0.6 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 37, fd: 3.9, diffPower: 35, split: 42, camberF: -1.4, springF: 95, springR: 100 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.95,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.68, 0.45],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.19, h: 0.125, d: 0.1, n: 4, nose: [0.024, -0.014], toe: 0.1, arms: 1, thick: [0.022, 0.044], foot: -0.45 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.205, 0.076],
    rear: [0.205, 0.076],
    core: [
      [0.305, 0.034, 0, 0.3, 0.081, 0.083, 0.03],
      [0.303, 0.046, 0, 0.34, 0.081, 0.083, 0.03],
    ],
    pipe: 2.385,
    plate: [0.575, 0.002],
    hatch: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['長野52', 'ゆ', '88-08'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ clamp, lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.72,
      Wd: 1.7,
      tyre: 0.31,
      kw: 0.98,
      wx: [0.735, 0.735],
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
    detail(k, S, c, at, coarse) {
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
    wheels: { web: { sp: [[0.5, 0.51, 0.56], 0, 0.95, 14], lip: [[0.6, 0.61, 0.66], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { q, spoke, coarse, X }) {
      const n = coarse ? 14 : 36,
        ring = pts => lathe(m, pts, n);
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
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BLACK, BRIGHT, CHROME, CX, GOLD, STACK, span, rounded } = t;
    return {
      hood: {
        shape: t.folded([
          [-0.232, BASE],
          [-0.226, 0.975],
          [-0.19, 0.996],
          [0.19, 0.996],
          [0.226, 0.975],
          [0.232, BASE],
        ]),
        thick: 0.02,
      },
      radio: { ...STACK, rect: [-0.084, 0.243, 0.084, 0.286], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          ice = [0.45, 0.8, 1],
          orange = [1, 0.34, 0.05];
        t.console_(k, 0.2, 0.17, V.DASH);
        t.lever(k, 0, 0.56, 0.02, 0.12, 0.004, '#17181c', ['#22252c', 0.06, 0.5], 0.026);
        // the short lever for the other two wheels
        t.lever(k, 0.05, 0.56, 0.13, 0.05, 0.004, CHROME, [orange, 0.35, 0.6], 0.014);
        t.handbrake(k, 0, 0.56, V.DASH2);
        const f = t.dashTop(k, {
          prof: [null, [0, 0.912], [-0.5, 0.914], [-0.4, 0.91], [-0.336, 0.9], [-0.316, 0.878], [-0.312, 0.852]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH2, V.DASH);
        // cloth panel and a grab handle in front of the passenger
        st(V.VELOUR2, 0.1);
        t.pad(m, -0.45, 0.76, -0.325, 0.48, 0.085, 0.03, 0.012);
        st('#14161b', 0.05, 0.3);
        m.bar([-0.6, 0.83, -0.29], [-0.3, 0.83, -0.29], 0.022, 8);
        for (const x of [-0.6, -0.3]) m.bar([x, 0.83, -0.29], [x, 0.82, -0.34], 0.018, 6);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.12, 0.2], trim: [orange, 0.5, 0.5], glow: [1, 0.4, 0.1] });
        // height and tilt, in a box of their own on the dash
        m.move(-0.06, 0.898, -0.43, 0.22);
        st('#1c2029', 0.04, 0.2);
        t.pad(m, 0, 0.035, -0.02, 0.2, 0.08, 0.09, 0.016);
        m.pop();
        for (const [x, c] of [
          [-0.1, ice],
          [-0.012, orange],
        ]) {
          st(CHROME, 0.12, 0.9);
          t.turned(m, x, 0.934, -0.395 + (x + 0.06) * -0.22, [
            [0.036, 0],
            [0.034, 0.008],
            [0.03, 0.006],
          ]);
          st('#07080a', 0.1);
          t.turned(m, x, 0.934, -0.393 + (x + 0.06) * -0.22, [
            [0.031, 0.002],
            [0, 0.003],
          ]);
          st(c, 1.4);
          const z = -0.388 + (x + 0.06) * -0.22;
          m.bar([x, 0.934, z], [x + 0.014, 0.954, z], 0.003, 4);
          for (let i = 0; i < 5; i++) {
            const a = (200 - i * 55) * RAD;
            m.box(x + Math.cos(a) * 0.025, 0.933 + Math.sin(a) * 0.025, z, 0.003, 0.003, 0.002, '');
          }
        }
        t.vent(k, 0.66, 0.79, 0.075, 0.05, 4, -0.32, '#8f9bb0', '#6c778c');
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.08);
          t.pad(m, 0, 0.15, -0.05, 0.35, 0.33, 0.11, 0.02);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          t.keys(k, -0.09, 0.09, 0.212, 0.008, 0.018, ['#20242c', '#20242c', '#20242c', '#20242c', '#20242c'], ice);
          t.keys(k, -0.09, 0.03, 0.182, 0.008, 0.02, ['#20242c', '#20242c', '#20242c'], orange);
          t.knob(k, 0.066, 0.186, 0.006, 0.016, orange, 0.5);
          for (const s of [-1, 1]) t.knob(k, s * 0.132, 0.262, 0.004, 0.018, BRIGHT, 0.2);
          t.vent_(k, 0, 0.085, 0.24, 0.05);
        });
        // a lift pass on its string
        st('#e8e2d2', 0.25, 0.4);
        m.move(-0.33, 0.914, -0.44, 0.35);
        m.box(0, 0, 0, 0.055, 0.003, 0.085, '');
        st([0.1, 0.35, 0.75], 0.4);
        m.box(0, 0.0032, -0.025, 0.055, 0.001, 0.02, '');
        st('#c8303c', 0.2);
        m.box(0, 0.0032, 0.02, 0.035, 0.001, 0.006, '');
        m.pop();
      },
      odds(k) {
        const { m, st, dy, dz, kx, S } = k;
        t.demist(k, 4);
        // behind the bench: the cover runs on to the tailgate, with two pairs of skis on it
        const y = 0.915,
          z1 = S_BACK - dz;
        st('#23262e', 0.12);
        m.quad([-0.8, y, z1], [0.8, y, z1], [0.66, y, 1.43], [-0.66, y, 1.43]);
        for (const [x, c, d] of [
          [-0.3, [0.75, 0.05, 0.08], '#e8e2d2'],
          [-0.19, [0.75, 0.05, 0.08], '#e8e2d2'],
          [0.12, [0.04, 0.3, 0.55], '#e8b23a'],
          [0.23, [0.04, 0.3, 0.55], '#e8b23a'],
        ]) {
          m.move(x / kx, y + 0.006 - dy * 0, 1.32, 0.05);
          st(c, 0.2, 0.7);
          m.box(0, 0, 0, 0.075, 0.014, 1.36, '');
          st(d, 0.2, 0.6);
          m.box(0, 0.0145, -0.1, 0.03, 0.002, 1.0, '');
          st('#101114', 0.05, 0.5);
          t.pad(m, 0, 0.03, 0.14, 0.055, 0.035, 0.22, 0.01);
          m.pop();
        }
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.08, 0.15],
          // a ski jumper: bands of little diamonds and trees
          mark(m, st) {
            for (const [y, c] of [
              [0.06, '#c8303c'],
              [0.2, '#e8e2d2'],
              [0.34, '#c8303c'],
            ]) {
              st('#2c3442', 0.12);
              m.box(0, y, -0.051, 0.29, 0.09, 0.008, '');
              st(c, 0.18);
              for (let i = 0; i < 5; i++) {
                const a = -0.112 + i * 0.056;
                m.box(a, y + 0.034, -0.0565, 0.034, 0.02, 0.004, '');
                m.box(a, y + 0.018, -0.0565, 0.016, 0.052, 0.004, '');
              }
              m.box(0, y + 0.002, -0.0565, 0.28, 0.006, 0.004, '');
              m.box(0, y + 0.08, -0.0565, 0.28, 0.006, 0.004, '');
            }
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx);
        t.armrest(k, sx, '#1c2029', 0.6);
        st(V.VELOUR2, 0.1);
        t.onDoor(m, sx, 0.79, 0.045, -0.3, 0.55);
        t.speaker(k, sx, 0.54, -0.1, 0.075, [CHROME, 0.1, 0.9]);
      },
      wheel: {
        R: 0.186,
        r: 0.0135,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#1a1c22', 0.04, 0.35]);
          m.set('#2b303b', 0.06, 0.25);
          for (const a of [12, 168, 236, 304]) t.spoke(m, [0, -0.012], t.polar(a * RAD, R), 0.05, 0.028);
          m.set('#22262f', 0.06, 0.25);
          t.pad(m, 0, -0.014, -0.004, 0.15, 0.085, 0.036, 0.016);
          m.set([1, 0.34, 0.05], 0.7, 0.4);
          m.box(0, 0.016, 0.0145, 0.11, 0.004, 0.002, '');
          // a snow crystal in the middle
          m.set('#dfe6f0', 0.35, 0.6);
          for (const a of [0, 60, 120]) {
            const [x, y] = t.polar(a * RAD, 0.016);
            m.bar([-x, -0.018 - y, 0.0155], [x, -0.018 + y, 0.0155], 0.0032, 4);
          }
        },
      },
    };
  },
};
