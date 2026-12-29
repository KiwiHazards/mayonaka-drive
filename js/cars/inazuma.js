// Kitano Inazuma 4WD: a short saloon built to win rallies and sold so that it might. Box arches over wide wheels, a flap in
// the roof, two big lamps on the bumper. Four driven wheels and a turbo that wakes late: for wet nights, snow and the pass.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  MATT = [[0.03, 0.028, 0.032], 0, 0.3, 0],
  GOLD = [[0.6, 0.42, 0.13], 0, 0.85, 14],
  FLAP = [[0.5, 0.02, 0.03], 0.05, 0.3, 0],
  FOG = [1, 0.72, 0.16],
  dim = (c, k) => c.map(v => v * k);
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
/** The box over each wheel: how far it reaches fore and aft of the hub, how high above it, how far it stands off the flank */
const ARCH = { w: 0.5, h: 0.47, off: 0.042, n: 7 };
export default {
  id: 'inazuma',
  /** Its place in every list. A new car takes the next number */
  no: 14,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 3,
  /** What the dealer has to say about it */
  says: 'They had to sell five thousand before it could enter. The other four thousand nine hundred went to people who never found fourth gear in the wet.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Kitano Inazuma 4WD',
    jp: '北野イナズマ4WD',
    cls: 'B',
    price: 4300000,
    kw: 162,
    kg: 1190,
    grip: 1.2,
    drive: 'awd',
    top: 226,
    drag: 0.4,
    aero: 0.15,
    brake: 1.14,
    steer: 1.08,
    slide: 0.5,
    turbo: 0.8,
    redline: 7200,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Works rally engine',
    jp: 'ワークスラリーエンジン',
    price: 7200000,
    desc: 'The engine of the cars with numbers on their doors, with the restrictor taken out and left on the bench.',
    stats: { kw: 268, kg: 1170, grip: 1.3, top: 262, aero: 0.4, brake: 1.3, steer: 1.12, turbo: 0.9, redline: 7800, speeds: 6 },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['rain', 3],
    ['slides', 1],
    ['battle', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      3,
      'inazuma1',
      'time',
      'p1',
      { to: { name: 'Tsukimi lookout', jp: '月見峠展望台', road: 'pass', s: 3230 }, dist: 2846 },
      null,
      'Special stage',
      '雨のスペシャルステージ',
      'Up the pass in the rain, against the clock. Four wheels pull you out of every hairpin: let them.',
      [],
      0,
      1500000,
      1300,
      { rain: true, only: 'inazuma' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.41, 1.66, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.42, z: 0.44, half: 0.62 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 38, fd: 4.5, diffPower: 45, split: 45, camberF: -1.6, camberR: -1, springF: 108, springR: 104, arbF: 6 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.58, 0.4],
  /** Door mirrors (js/mirrors.js): square and black, on a stout foot */
  mirror: { w: 0.17, h: 0.115, d: 0.1, n: 4.6, nose: [0.02, -0.01], toe: 0.1, arms: 1, thick: [0.02, 0.04] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.2, 0.08],
    rear: [0.21, 0.07],
    core: [
      [0.3, 0.034, 0, 0.3, 0.081, 0.083, 0.03],
      [0.3, 0.044, 0, 0.34, 0.081, 0.083, 0.03],
    ],
    pipe: 2.14,
    plate: [0.44, 0.07],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.24 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['群馬55', 'い', '4-17'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.22,
      Wd: 1.7,
      tyre: 0.305,
      kw: 1,
      wx: [0.728, 0.728],
      stock: 'rally',
      shell: {
        ZF: -2.09,
        ZR: 2.09,
        rc: 0.075,
        bowF: 0.035,
        bowR: 0.025,
        sill: 0.18,
        leanF: 0.07,
        leanR: 0.05,
        flare: 0,
        arch: 0.345,
        axles: [-1.3, 1.24],
        hub: 0.305,
        lip: 0.03,
        roll: 0.03,
        sideLean: 0.1,
        underLean: 0.03,
        twoTone: 0.3,
        W: [
          [-2.09, 0.75],
          [-1.3, 0.785],
          [0, 0.79],
          [1.24, 0.79],
          [2.09, 0.76],
        ],
        Y: [
          [-2.09, 0.765],
          [-1.5, 0.822],
          [-0.6, 0.866],
          [0.5, 0.876],
          [1.3, 0.912],
          [2.09, 0.906],
        ],
        C: [
          [-2.09, 0.65],
          [2.09, 0.69],
        ],
        crown: [
          [-2.09, 0.01],
          [-1.2, 0.022],
          [-0.6, 0.012],
          [2.09, 0.01],
        ],
        g: G(
          { zb: [-0.66, 1.46], zt: [-0.2, 1.02], bowB: 0.05, bowT: 0.03, bowBr: 0.03, bowTr: 0.015 },
          [
            [-0.66, 0.7],
            [0.4, 0.715],
            [1.46, 0.69],
          ],
          [
            [-0.2, 0.6],
            [0.45, 0.61],
            [1.02, 0.595],
          ],
          [
            [-0.2, 1.365],
            [0.45, 1.385],
            [1.02, 1.37],
          ],
        ),
      },
      lo: [[0.03, 0.028, 0.032], 0, 0.3, 0],
      door: [-0.58, 0.4],
      pillars: [[0.5, 0.54, BLACK]],
      c: 0.84,
      belt: BLACK,
      trim: { VELOUR: '#1d1e24', VELOUR2: '#3d3f4a', DASH: '#191a1f', DASH2: '#2b2d35' },
      exhaust: [[0.5, 0.215, 2.12, 0.04]],
      tail: { s: 0.56, y: 0.7 },
      lamps: { head: [0.6, 0.625], tail: [0.56, 0.7] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        NR = k.noseRound(-1.72),
        TR = k.tailRound(1.66),
        N = coarse ? 14 : 22;
      both(sx => {
        // the box over each wheel: a flat face standing off the flank, square at the shoulders, open to the wheel
        const A = ARCH,
          rad = t => 1 / Math.pow((Math.abs(Math.cos(t)) / A.w) ** A.n + (Math.sin(t) / A.h) ** A.n, 1 / A.n),
          T = span(0, PI, coarse ? 10 : 20);
        for (const q of S.axles) {
          const P = (t, r, o) => {
            const p = S.skin(S.uz(q - Math.cos(t) * r), S.hub + Math.sin(t) * r, o);
            return [sx * p[0], p[1], p[2]];
          };
          k.hi();
          patch(m, (t, v) => P(t, lerp(S.arch + 0.004, rad(t), v), A.off), T, [0, 1], [sx, 0, 0]);
          patch(m, (t, v) => P(t, rad(t), lerp(A.off, -0.002, v)), T, [0, 1], [0, 1, 0]);
          m.set([0.5, 0.5, 0.5], 0, 0.6, 7);
          patch(m, (t, v) => P(t, S.arch + 0.004, lerp(A.off, 0, v)), T, [0, 1], [0, -1, 0]);
          // and down to the sill at each end
          k.hi();
          k.band(sx, uz(q - A.w, q - S.arch - 0.004, 1), S.sill + 0.012, S.hub, A.off);
          k.band(sx, uz(q + S.arch + 0.004, q + A.w, 1), S.sill + 0.012, S.hub, A.off);
          // a mud flap behind it
          m.set(...FLAP);
          const z = q + S.arch + 0.05;
          card(m, [sx * 0.6, 0.085, z + 0.02], [sx * 0.82, 0.085, z + 0.02], [sx * 0.82, 0.3, z], [sx * 0.6, 0.3, z]);
        }
        // deep bumpers: body colour above, matt black below with the air dam
        k.hi();
        const high = [
          [0, 0.535],
          [0.055, 0.53],
          [0.078, 0.505],
          [0.08, 0.4],
          [0.07, 0.385],
        ];
        k.sweep(sx, NR, high);
        k.sweep(
          sx,
          TR,
          high.map(([d, y]) => [d * 0.9, y + 0.02]),
        );
        m.set(...MATT);
        const low = [
          [0.07, 0.385],
          [0.078, 0.37],
          [0.074, 0.25],
          [0.09, 0.2],
          [0.06, 0.175],
          [0, 0.175],
        ];
        k.sweep(sx, NR, low);
        k.sweep(sx, TR, [
          [0.063, 0.405],
          [0.07, 0.39],
          [0.066, 0.24],
          [0.045, 0.21],
          [0, 0.21],
        ]);
        // the face: a black band right across, a square lamp at each end of it, slats and a red flash between
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.86, 5).slice(1)], 0.548, 0.71, 0.004);
        m.set('#26252d', 0, 0.5);
        for (let i = 0; i < 4; i++) k.band(sx, uF(0, 0.4, 3), 0.563 + i * 0.036, 0.577 + i * 0.036, 0.011, { caps: false });
        k.chrome();
        k.band(sx, uF(0.43, 0.72, 4), 0.556, 0.702, 0.009);
        m.set([0.35, 0.37, 0.42], 0, 1, 14);
        k.face(sx, uF(0.44, 0.71, 3), 0.565, 0.693, 0.0115);
        m.set(LAMP, 1.7, 0.9, 10);
        k.face(sx, uF(0.448, 0.702, 3), 0.573, 0.685, 0.013);
        m.set(LAMP, 5.2, 0.9, 10);
        k.face(sx, uF(0.5, 0.65, 2), 0.598, 0.66, 0.015);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.735, 0.85, 4), 0.56, 0.698, 0.01);
        // two big lamps on the bumper, yellow, each in a black can
        const lamp = (r, off, o) => k.oval(sx, q => S.uF(q), 0.25, 0.5, r, r, off, { n: N, ...o });
        m.set(...MATT);
        patch(
          m,
          (a, v) => {
            const p = S.skin(S.uF(0.25 + Math.cos(a) * 0.098), 0.5 + Math.sin(a) * 0.098, lerp(0.02, 0.118, v));
            return [sx * p[0], p[1], p[2]];
          },
          span(0, 2 * PI, N),
          [0, 1],
          [0, 0, 1],
        );
        k.chrome();
        lamp(0.098, 0.118, { t0: 0.86 });
        m.set(FOG, 1.6, 0.9, 10);
        lamp(0.086, 0.114, { dome: 0.012 });
        m.set(FOG, 4.6, 0.9, 10);
        lamp(0.04, 0.128);
        // the tail: a black panel, and on each side one lamp drawn as an outline, with the small ones inside it
        m.set(...DARK);
        k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.8, 4).slice(1)], 0.6, 0.8, 0.004);
        k.cell(sx, uR(0.36, 0.76, 4), 0.612, 0.788, RED, 1.5, 11, 0.012, 0);
        m.set(...DARK);
        k.face(sx, uR(0.405, 0.715, 4), 0.654, 0.746, 0.0135);
        k.cell(sx, uR(0.425, 0.525, 1), 0.668, 0.732, RED, 1.2, 12, 0.0145);
        k.cell(sx, uR(0.6, 0.695, 1), 0.668, 0.732, AMBER, 2.4, 13, 0.0145);
        m.set([0.45, 0.45, 0.47], 0.1, 0.9);
        k.face(sx, uR(0.535, 0.585, 1), 0.675, 0.725, 0.0145);
        // a black plank along the doors between the boxes, the sill under it
        m.set(...MATT);
        k.band(sx, uz(S.axles[0] + ARCH.w, S.axles[1] - ARCH.w), 0.4, 0.47, 0.014);
        // the rear door and its handle
        m.set(...CUT);
        const yb = z => S.ring(S.uz(z), 0)[1];
        S.line(
          m,
          sx,
          [
            [1.2, yb(1.2)],
            [1.18, 0.7],
            [1.02, 0.66],
            [0.92, 0.56],
            [0.9, 0.25],
          ],
          0.012,
        );
        m.set(...DARK);
        const hy = S.C(1.1) + 0.045;
        k.face(sx, uz(0.98, 1.17, 2), hy - 0.022, hy + 0.024, 0.003);
        k.blk();
        k.band(sx, uz(0.995, 1.155, 2), hy - 0.006, hy + 0.022, 0.014);
      });
      // the flash on the grille: a bolt in three strokes
      m.set([0.85, 0.06, 0.05], 0.5, 0.4);
      const zf = y => S.skin(0, y, 0.016)[2];
      for (const [a, b] of [
        [
          [0.05, 0.69],
          [-0.035, 0.632],
        ],
        [
          [-0.035, 0.632],
          [0.035, 0.632],
        ],
        [
          [0.035, 0.632],
          [-0.05, 0.572],
        ],
      ])
        m.bar([a[0], a[1], zf(a[1])], [b[0], b[1], zf(b[1])], 0.012, 4);
      // bonnet: a square vent each side with slats across it
      both(sx => {
        m.set(...CUT);
        m.box(sx * 0.36, S.top(sx * 0.36, -1.18) + 0.001, -1.18, 0.26, 0.004, 0.3, '');
        k.hi();
        for (let i = 0; i < 5; i++) {
          const z = -1.3 + i * 0.06;
          m.box(sx * 0.36, S.top(sx * 0.36, z) + 0.004, z, 0.26, 0.006, 0.022, '');
        }
      });
      // the flap in the roof, propped open towards the wind
      const rf = S.roof(0, 0.2),
        fw = 0.17,
        fl = 0.24;
      k.hi();
      m.quad([-fw, rf[1] + 0.05, rf[2]], [fw, rf[1] + 0.05, rf[2]], [fw, rf[1] + 0.012, rf[2] + fl], [-fw, rf[1] + 0.012, rf[2] + fl]);
      for (const s of [-1, 1])
        card(
          m,
          [s * fw, rf[1] + 0.05, rf[2]],
          [s * fw, rf[1] + 0.012, rf[2] + fl],
          [s * fw, rf[1] + 0.004, rf[2] + fl],
          [s * fw, rf[1] + 0.004, rf[2]],
        );
      m.set('#030304');
      m.quad(
        [fw, rf[1] + 0.046, rf[2] + 0.004],
        [-fw, rf[1] + 0.046, rf[2] + 0.004],
        [-fw, rf[1] + 0.004, rf[2] + 0.004],
        [fw, rf[1] + 0.004, rf[2] + 0.004],
      );
      // a lip turned up on the boot's edge, with black ends
      const zl = S.R.zE - 0.02,
        lip = (a, v) => {
          const x = a * (S.W(zl - 0.1) - 0.05),
            z = zl - 0.16 + 0.16 * v;
          return [x, S.top(x, z) + 0.07 * v * v, z];
        };
      k.hi();
      patch(m, lip, span(-1, 1, 8), span(0, 1, 3), [0, 1, 0]);
      patch(
        m,
        (a, v) => {
          const p = lip(a, 1),
            x = p[0];
          return [x, p[1] - (p[1] - S.top(x, zl + 0.005)) * v, zl + 0.012 * v];
        },
        span(-1, 1, 8),
        [0, 1],
        [0, 0, 1],
      );
      // tow eye, red, under the nose
      m.set([0.8, 0.05, 0.04], 0.3, 0.5);
      m.box(-0.42, 0.29, S.F.zE - 0.085, 0.03, 0.06, 0.03, '');
      // fuel flap
      m.set(...CUT);
      S.line(
        m,
        1,
        [
          [1.56, 0.72],
          [1.56, 0.82],
          [1.68, 0.82],
          [1.68, 0.72],
          [1.56, 0.72],
        ],
        0.008,
      );
      k.plate(0.44, 0.07);
      k.plateF(0.3, S.F.zE - 0.1);
    },
    wheels: { rally: { sp: GOLD, lip: GOLD } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // six flat spokes, wide at the rim, in gold
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI + PI / 6;
        spoke(a, 0.035, 0.2, 0.03, 0.052, 0.062, X + 0.01);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.062, 0.058],
            [0.05, 0.07],
            [0, 0.07],
          ],
          12,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { CHROME, STACK } = t,
      red = [0.75, 0.05, 0.05],
      amber = [1, 0.55, 0.12],
      green = [0.3, 1, 0.45];
    return {
      // a square box of a hood, as wide as the wheel
      hood: {
        shape: t.folded([
          [-0.24, 0.835],
          [-0.24, 0.965],
          [-0.2, 0.995],
          [0.2, 0.995],
          [0.24, 0.965],
          [0.24, 0.835],
        ]),
        thick: 0.02,
      },
      radio: { ...STACK, rect: [-0.085, 0.1, 0.085, 0.14], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.17, 0.15, V.DASH);
        // a short lever with a white ball, and the handbrake standing tall beside it, as the stages want it
        t.lever(k, 0, 0.54, 0.03, 0.16, 0.006, CHROME, ['#e6e2d8', 0.14, 0.6], 0.026);
        st(CHROME, 0.05, 0.9);
        m.bar([0.07, 0.54, 0.2], [0.07, 0.74, 0.14], 0.012, 6);
        st(red, 0.35, 0.5);
        m.bar([0.07, 0.7, 0.152], [0.07, 0.76, 0.134], 0.02, 8);
        // a flat shelf, a hard edge
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.906], [-0.4, 0.908], [-0.342, 0.9], [-0.33, 0.88], [-0.328, 0.85]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH, V.DASH2);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.1, 0.2], glow: [1, 0.55, 0.2] });
        // three more dials in a pod on top of the dash, turned to the driver: boost, oil, water
        for (const [i, x] of [-0.02, -0.105, -0.19].entries()) {
          m.move(x, 0.945, -0.42, -0.3);
          st('#0b0b0e', 0.05, 0.3);
          t.turned(m, 0, 0, -0.03, [
            [0.036, 0],
            [0.04, 0.05],
            [0.034, 0.054],
          ]);
          st('#050506', 0.1);
          t.turned(m, 0, 0, 0, [
            [0.034, 0.02],
            [0, 0.02],
          ]);
          st(amber, 0.9);
          for (let j = 0; j < 7; j++) {
            const b = (215 - j * 42) * RAD;
            m.box(Math.cos(b) * 0.026, Math.sin(b) * 0.026, 0.022, 0.003, 0.003, 0.002, '');
          }
          st([1, 1, 1], 1.2);
          const a = (190 - i * 60) * RAD;
          m.bar([0, 0, 0.023], [Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0.023], 0.003, 4);
          m.pop();
        }
        st('#0b0b0e', 0.05, 0.3);
        m.box(-0.105, 0.908, -0.43, 0.27, 0.014, 0.07, '');
        // the co-driver's side: a trip meter with red figures, a map lamp on a stalk
        st('#101014', 0.05, 0.4);
        m.box(-0.42, 0.79, -0.318, 0.2, 0.075, 0.03, '');
        st('#050506', 0.1);
        m.box(-0.42, 0.803, -0.302, 0.17, 0.03, 0.003, '');
        st(red, 1.6);
        for (let i = 0; i < 6; i++) m.box(-0.485 + i * 0.026, 0.803, -0.3, 0.015, 0.02, 0.002, '');
        st(V.DASH2, 0.1, 0.5);
        for (let i = 0; i < 4; i++) m.box(-0.48 + i * 0.04, 0.767, -0.3, 0.022, 0.012, 0.006, '');
        st(CHROME, 0.1, 0.9);
        m.tube(
          [
            [-0.62, 0.905, -0.4],
            [-0.6, 1.0, -0.36],
            [-0.52, 1.02, -0.3],
          ],
          0.005,
          5,
        );
        st([1, 0.3, 0.2], 1.2);
        m.cyl(-0.52, 1.012, -0.3, 0.014, 0.014, 0.02, 8);
        // square vents: one each end, two over the stack
        t.vent(k, -0.07, 0.862, 0.1, 0.04, 4, 0, '#4a4a55', '#2e2e36');
        t.vent(k, 0.07, 0.862, 0.1, 0.04, 4, 0, '#4a4a55', '#2e2e36');
        t.vent(k, -0.64, 0.862, 0.1, 0.04, 4, 0.2, '#4a4a55', '#2e2e36');
        t.vent(k, 0.668, 0.862, 0.064, 0.04, 3, -0.2, '#4a4a55', '#2e2e36');
        // the stack: three rocker switches with lamps, the heater's wheels, a radio nobody listens to
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.06);
          t.pad(m, 0, 0.12, -0.05, 0.25, 0.3, 0.1, 0.012);
          for (const [i, col] of [amber, green, red].entries()) {
            st('#0a0a0d', 0.04, 0.5);
            m.box(-0.06 + i * 0.06, 0.232, 0.008, 0.04, 0.03, 0.012, '');
            st(col, 1.1);
            m.box(-0.06 + i * 0.06, 0.24, 0.015, 0.02, 0.006, 0.002, '');
          }
          for (const s of [-1, 0, 1]) t.knob(k, s * 0.075, 0.18, 0.004, 0.018, [0.7, 0.7, 0.72], 0.2);
          t.glass(k, this.radio.rect);
          t.keys(k, -0.08, 0.08, 0.07, 0.008, 0.016, ['#22222a', '#22222a', '#22222a', '#22222a'], amber);
        });
        // a fire bottle on the floor in front of the passenger
        st([0.7, 0.04, 0.04], 0.12, 0.7);
        m.move(-0.36, 0.33, -0.05, 0, PI / 2);
        m.cyl(0, 0, 0, 0.05, 0.05, 0.3, 10);
        m.pop();
        st(CHROME, 0.05, 0.9);
        m.box(-0.36, 0.33, -0.2, 0.03, 0.03, 0.03, '');
      },
      odds(k) {
        t.demist(k, 3);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.11, 0.19],
          head: 'tall',
          // a bucket: the slots for the belts, a yellow flash across the shoulders
          mark(m, st) {
            st('#050507', 0.02);
            for (const s of [-1, 1]) m.box(s * 0.085, 0.5, -0.054, 0.05, 0.03, 0.004, '');
            st([0.9, 0.7, 0.1], 0.25);
            m.box(0, 0.42, -0.054, 0.26, 0.016, 0.004, '');
            st('#2a2b33', 0.1);
            for (let j = 0; j < 5; j++) m.box(0, 0.06 + j * 0.066, -0.054, 0.24, 0.005, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.armrest(k, sx, V.DASH2, 0.42);
        t.lockKnob(k, sx);
        st(V.VELOUR2, 0.08);
        t.onDoor(m, sx, 0.6, 0.18, -0.28, 0.5);
        st([0.9, 0.7, 0.1], 0.3, 0.4);
        t.onDoor(m, sx, 0.8, 0.01, -0.3, 0.55);
        // a net for the maps
        st('#0c0c10', 0.04);
        t.onDoor(m, sx, 0.42, 0.1, -0.2, 0.3);
      },
      wheel: {
        R: 0.175,
        r: 0.017,
        make(m, R, r) {
          // small, thick and dished: three bare metal spokes with holes, a yellow stitch at the top
          t.rim(m, R, r, () => ['#131318', 0.03, 0.3]);
          t.band(m, R, r, 85 * RAD, 95 * RAD, [[0.95, 0.75, 0.1], 0.5, 0.5]);
          for (const a of [0, 180, 270]) {
            const p = t.polar(a * RAD, R * 0.97),
              q = t.polar(a * RAD, 0.03);
            m.set([0.42, 0.42, 0.45], 0.14, 0.85);
            t.spoke(m, q, p, 0.05, 0.03, -0.035);
            m.set('#050406');
            t.holes(m, q, p, [0.4, 0.6, 0.8], 0.009, -0.02);
          }
          t.boss(m, 0.045, ['#111014', 0.04, 0.5], -0.02);
          m.set(red, 0.6, 0.5);
          m.bar([0.012, 0.004, -0.006], [-0.008, -0.006, -0.006], 0.004, 4);
          m.bar([-0.008, -0.006, -0.006], [0.008, -0.006, -0.006], 0.004, 4);
          m.bar([0.008, -0.006, -0.006], [-0.012, -0.018, -0.006], 0.004, 4);
        },
      },
    };
  },
};
