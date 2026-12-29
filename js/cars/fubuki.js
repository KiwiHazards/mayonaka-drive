// Musashi Fubuki 2000: a boxy coupe from the early seventies, a straight six on three carburettors, mirrors out on the wings.
// Old iron: the steering is slow and a slide, once begun, goes on for a long time.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  GUN = [[0.11, 0.11, 0.125], 0, 0.6, 0],
  STRIPE = [[0.82, 0.8, 0.72], 0.03, 0.4, 0],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'fubuki',
  /** Its place in every list. A new car takes the next number */
  no: 13,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 3,
  /** What the dealer has to say about it */
  says: 'Built again from the last crate of parts. Three carburettors, no power steering: turn in early and wait for it.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Musashi Fubuki 2000',
    jp: '武蔵フブキ2000',
    cls: 'C',
    price: 2200000,
    kw: 118,
    kg: 1080,
    grip: 1.03,
    drive: 'rwd',
    top: 212,
    drag: 0.4,
    aero: 0,
    brake: 0.98,
    steer: 0.88,
    slide: 1,
    turbo: 0,
    redline: 7000,
    speeds: 5,
    voice: 'carb6',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Works twin cam six',
    jp: 'ワークス直六ツインカム',
    price: 6400000,
    desc: 'The racing six the factory built forty of, on slide throttles. It idles like gravel in a drum.',
    stats: { kw: 232, kg: 1060, grip: 1.24, top: 272, aero: 0.25, brake: 1.24, steer: 1, slide: 1.05, redline: 8600, speeds: 5 },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 60],
    ['slide', 900],
    ['slides', 1],
    ['battle', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      3,
      'fubuki1',
      'drift',
      'r4',
      { dist: 1000 },
      null,
      'Old iron sideways',
      '旧車は横向き',
      'A long slide in a car that takes its time to answer. Start early and stay on the throttle.',
      [],
      0.1,
      1400000,
      1200,
      { target: [1000, 2600, 4400], only: 'fubuki' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.35, 1.67, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.33, z: 0.44, half: 0.62 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 42, fd: 4.4, diffPower: 55, camberF: -0.8, springF: 88, springR: 85, arbF: 4 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.95,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.4, 0.64],
  /** Mirrors (js/mirrors.js): small bright bullets, far out on the front wings */
  mirror: { w: 0.12, h: 0.09, d: 0.13, n: 2.2, nose: [0.012, -0.004], toe: 0.07, arms: 1, thick: [0.011, 0.014], rim: 'chrome' },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.2, 0.004],
    rear: [0.215, 0.004],
    core: [
      [0.27, 0.03, 0, 0.3, 0.062, 0.062, 0.03],
      [0.27, 0.036, 0, 0.34, 0.062, 0.062, 0.03],
    ],
    pipe: 2.155,
    plate: [0.565, 0.006, 0.3],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.2 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['多摩52', 'ふ', '20-00'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.3,
      Wd: 1.65,
      tyre: 0.3,
      kw: 0.94,
      wx: [0.7, 0.705],
      stock: 'four',
      /** Mirrors on the front wings: how far along the car (js/fleet.js) */
      wingMirror: -1.2,
      shell: {
        ZF: -2.1,
        ZR: 2.1,
        rc: 0.07,
        bowF: 0.03,
        bowR: 0.025,
        sill: 0.18,
        leanF: 0.03,
        leanR: 0.08,
        flare: 0.035,
        arch: 0.345,
        axles: [-1.36, 1.24],
        hub: 0.3,
        lip: 0.032,
        roll: 0.03,
        sideLean: 0.1,
        underLean: 0.03,
        twoTone: 0.3,
        W: [
          [-2.1, 0.755],
          [-1.36, 0.795],
          [0, 0.8],
          [1.24, 0.8],
          [2.1, 0.765],
        ],
        Y: [
          [-2.1, 0.775],
          [-1.4, 0.805],
          [-0.5, 0.84],
          [0.5, 0.845],
          [1.2, 0.875],
          [1.7, 0.86],
          [2.1, 0.815],
        ],
        C: [
          [-2.1, 0.64],
          [1.0, 0.66],
          [2.1, 0.64],
        ],
        crown: [
          [-2.1, 0.01],
          [-1.2, 0.02],
          [-0.5, 0.012],
          [2.1, 0.01],
        ],
        g: G(
          { zb: [-0.5, 1.52], zt: [-0.1, 0.98], bowB: 0.04, bowT: 0.02, bowBr: 0.03, bowTr: 0.012 },
          [
            [-0.5, 0.7],
            [0.4, 0.71],
            [1.52, 0.68],
          ],
          [
            [-0.1, 0.6],
            [0.45, 0.61],
            [0.98, 0.595],
          ],
          [
            [-0.1, 1.285],
            [0.45, 1.3],
            [0.98, 1.285],
          ],
        ),
      },
      door: [-0.4, 0.64],
      pillars: [],
      c: 0.8,
      belt: BRIGHT,
      trim: { VELOUR: '#16151a', VELOUR2: '#2a2228', DASH: '#131217', DASH2: '#26252c' },
      exhaust: [
        [0.44, 0.2, 2.13, 0.027],
        [0.52, 0.2, 2.13, 0.027],
      ],
      tail: { s: 0.5, y: 0.645 },
      lamps: { head: [0.5, 0.62], tail: [0.5, 0.645] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        g = S.g,
        NR = k.noseRound(-1.86),
        TR = k.tailRound(1.88),
        N = coarse ? 16 : 18;
      both(sx => {
        // thin bright blades for bumpers, with an upright each side of the plate
        k.chrome();
        for (const [us, y] of [
          [NR, 0.415],
          [TR, 0.43],
        ]) {
          k.sweep(sx, us, [
            [0, y],
            [0.045, y + 0.004],
            [0.06, y + 0.022],
            [0.06, y + 0.068],
            [0.045, y + 0.086],
            [0, y + 0.09],
          ]);
        }
        k.sweep(sx, uF(0.24, 0.3, 1), [
          [0.06, 0.39],
          [0.078, 0.4],
          [0.078, 0.51],
          [0.06, 0.53],
        ]);
        k.sweep(sx, uR(0.24, 0.3, 1), [
          [0.06, 0.405],
          [0.078, 0.415],
          [0.078, 0.525],
          [0.06, 0.545],
        ]);
        // a black lip under the nose
        k.blk();
        k.sweep(sx, NR, [
          [0, 0.2],
          [0.03, 0.2],
          [0.045, 0.215],
          [0.01, 0.27],
          [0, 0.27],
        ]);
        // the face: a dark grille right across in a bright frame, four round lamps in it
        k.chrome();
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.74, 4).slice(1)], 0.535, 0.715, 0.004);
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.725, 4).slice(1)], 0.547, 0.703, 0.007);
        m.set('#25242c', 0, 0.6);
        for (let i = 0; i < 5; i++) k.band(sx, uF(0, 0.3, 3), 0.556 + i * 0.03, 0.566 + i * 0.03, 0.011, { caps: false });
        const lamp = (s, r, glow, core) => {
          const eye = (rr, off, o) => k.oval(sx, q => S.uF(q), s, 0.625, rr, rr, off, { n: N, ...o });
          k.chrome();
          eye(r + 0.011, 0.014, { t0: 0.8 });
          m.set(LAMP, glow, 0.9, 10);
          eye(r, 0.012, { dome: 0.01 });
          m.set(LAMP, core, 0.9, 10);
          eye(r * 0.45, 0.024);
        };
        lamp(0.615, 0.06, 1.8, 5.5);
        lamp(0.445, 0.052, 1.1, 2.6);
        // indicators under the blade, at the corners
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.5, 0.68, 3), 0.345, 0.39, 0.008);
        k.band(sx, uz(-1.86, -1.78, 1), 0.56, 0.6, 0.007);
        // the tail: a dark panel set in a bright frame, two round lamps a side
        k.chrome();
        k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.74, 4).slice(1)], 0.555, 0.735, 0.004);
        m.set(...DARK);
        k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.725, 4).slice(1)], 0.567, 0.723, 0.007);
        const back = (s, ring, mode, inner, imode, glow = 1.2) => {
          const eye = (rr, off, o) => k.oval(sx, q => S.uR(q), s, 0.645, rr, rr, off, { n: N, ...o });
          k.chrome();
          eye(0.066, 0.014, { t0: 0.82 });
          m.set(
            dim(ring, 0.3).map(v => v + 0.004),
            glow,
            0.6,
            mode,
          );
          eye(0.056, 0.012);
          m.set([inner[0], inner[1] + 0.085, inner[2] + 0.045], 2.5, 0.4, imode);
          eye(0.03, 0.016, { t0: 0.55 });
          m.set(
            dim(inner, 0.3).map(v => v + 0.004),
            glow,
            0.6,
            imode,
          );
          eye(0.016, 0.018);
        };
        back(0.6, RED, 11, RED, 12);
        back(0.455, RED, 11, AMBER, 13, 2.4);
        m.set([0.45, 0.45, 0.47], 0.1, 0.9);
        k.face(sx, uR(0.3, 0.37, 1), 0.61, 0.68, 0.012);
        // a bright strip on the sill, and the stripe every fast one wore: wide along the flank, a thin one over it
        k.chrome();
        k.band(sx, uz(-0.98, 0.84), 0.178, 0.2, 0.008);
        m.set(...STRIPE);
        k.face(sx, uz(-0.96, 0.82), 0.27, 0.33, 0.004);
        k.face(sx, uz(-0.96, 0.82), 0.345, 0.357, 0.004);
        // a round badge behind the back wheel
        k.chrome();
        k.oval(sx, q => S.uz(q), 1.72, 0.7, 0.032, 0.032, 0.007, { n: 12 });
        m.set([0.5, 0.03, 0.04], 0.3, 0.6);
        k.oval(sx, q => S.uz(q), 1.72, 0.7, 0.023, 0.023, 0.01, { n: 12 });
      });
      // the snowflake in the middle of the grille: three bright bars crossed
      k.chrome();
      const zf = S.skin(0, 0.625, 0.016)[2];
      for (let i = 0; i < 3; i++) {
        const a = (i * PI) / 3;
        m.bar([-Math.cos(a) * 0.04, 0.625 - Math.sin(a) * 0.04, zf], [Math.cos(a) * 0.04, 0.625 + Math.sin(a) * 0.04, zf], 0.011, 4);
      }
      // a small lip turned up on the boot's edge
      const zl = S.R.zE - 0.02,
        lip = (a, v) => {
          const x = a * (S.W(zl - 0.1) - 0.05),
            z = zl - 0.13 + 0.13 * v;
          return [x, S.top(x, z) + 0.045 * v * v * (1 - 0.3 * a ** 4), z];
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
      // louvres in the bonnet, for what three carburettors breathe out
      m.set(...CUT);
      both(sx => {
        for (let i = 0; i < 4; i++) {
          const z = -1.2 + i * 0.07;
          m.box(sx * 0.3, S.top(sx * 0.3, z) + 0.001, z, 0.26, 0.004, 0.028, '');
        }
      });
      // a bright filler cap on the tail panel, fuel flap line on the wing
      m.set(...CUT);
      S.line(
        m,
        1,
        [
          [1.5, 0.66],
          [1.5, 0.76],
          [1.61, 0.76],
          [1.61, 0.66],
          [1.5, 0.66],
        ],
        0.008,
      );
      k.plate(0.565, 0.006, 0.3);
      k.plateF(0.3, S.F.zE - 0.07);
    },
    wheels: { four: { sp: GUN, lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // four fat dark spokes deep inside a wide bright lip
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 2 * PI + PI / 4;
        spoke(a, 0.03, 0.2, 0.075, 0.095, 0.05, X - 0.012);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.07, 0.052],
            [0.055, 0.064],
            [0, 0.064],
          ],
          14,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { CHROME, STACK } = t,
      ALU = [0.5, 0.5, 0.53],
      green = [0.55, 1, 0.6],
      red = [0.75, 0.05, 0.05];
    return {
      // a long low cowl with square shoulders
      hood: {
        shape: t.folded([
          [-0.235, 0.835],
          [-0.225, 0.955],
          [-0.17, 0.99],
          [0.17, 0.99],
          [0.225, 0.955],
          [0.235, 0.835],
        ]),
        thick: 0.018,
      },
      radio: { ...STACK, rect: [-0.08, 0.176, 0.08, 0.212], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.15, 0.12, V.DASH);
        // a long thin lever with a black ball, straight out of the tunnel
        t.lever(k, 0, 0.5, 0.03, 0.22, 0.012, CHROME, ['#0c0b0f', 0.08, 0.6], 0.027);
        t.handbrake(k, 0.05, 0.52, V.DASH2);
        // a padded roll on top, a flat face under it
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.912], [-0.4, 0.915], [-0.35, 0.905], [-0.326, 0.88], [-0.32, 0.845]],
          colour: V.DASH,
        });
        t.face(k, f, V.DASH, V.DASH);
        // a strip of turned metal right across, the small dials let into it, turned towards the driver
        st(ALU, 0.1, 0.85);
        m.box(-0.2, 0.745, -0.332, 0.98, 0.095, 0.01, '');
        st('#2c2c32', 0.05, 0.6);
        for (const y of [0.745, 0.836]) m.box(-0.2, y, -0.326, 0.98, 0.004, 0.003, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.1, 0.2], trim: [CHROME, 0.2, 0.9], glow: [0.6, 1, 0.65] });
        for (const [i, x] of [-0.125, -0.215, -0.305].entries()) {
          m.move(x, 0.793, -0.326, -0.22);
          st('#0a0a0d', 0.06, 0.4);
          t.turned(m, 0, 0, 0, [
            [0.04, 0],
            [0.04, 0.03],
            [0.034, 0.032],
          ]);
          st('#050506', 0.1);
          t.turned(m, 0, 0, 0, [
            [0.034, 0.012],
            [0, 0.012],
          ]);
          st(green, 0.9);
          for (let j = 0; j < 7; j++) {
            const b = (215 - j * 42) * RAD;
            m.box(Math.cos(b) * 0.027, Math.sin(b) * 0.027 - 0.0015, 0.014, 0.003, 0.003, 0.002, '');
          }
          st([1, 0.35, 0.1], 1.4);
          const a = (200 - i * 55) * RAD;
          m.bar([0, 0, 0.015], [Math.cos(a) * 0.025, Math.sin(a) * 0.025, 0.015], 0.003, 4);
          m.pop();
        }
        // pull knobs in a row: choke, lamps, wipers, and one nobody remembers
        for (let i = 0; i < 4; i++) {
          st(CHROME, 0.1, 0.9);
          m.bar([-0.41 - i * 0.05, 0.775, -0.33], [-0.41 - i * 0.05, 0.775, -0.3 - (i === 0 ? 0.02 : 0)], 0.007, 5);
          st('#0c0b0f', 0.06, 0.5);
          m.bar([-0.41 - i * 0.05, 0.775, -0.3 - (i === 0 ? 0.02 : 0)], [-0.41 - i * 0.05, 0.775, -0.288 - (i === 0 ? 0.02 : 0)], 0.022, 8);
        }
        // a lighter, an ashtray
        st('#0c0b0f', 0.04, 0.4);
        m.box(-0.66, 0.76, -0.326, 0.07, 0.04, 0.006, '');
        st(CHROME, 0.1, 0.9);
        m.box(-0.66, 0.776, -0.321, 0.03, 0.008, 0.006, '');
        // a round vent at each end
        t.eyeVent(k, -0.66, 0.875, 0.024, CHROME);
        t.eyeVent(k, 0.67, 0.875, 0.024, CHROME);
        // a radio with five push buttons and nothing else
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.06);
          t.pad(m, 0, 0.1, -0.05, 0.24, 0.17, 0.1, 0.012);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.1, 0.194, 0.004, 0.016, [0.8, 0.8, 0.82], 0.25);
          t.keys(k, -0.07, 0.07, 0.14, 0.008, 0.02, ['#d8d4c8', '#d8d4c8', '#d8d4c8', '#d8d4c8', '#d8d4c8'], red);
        });
        // driving gloves on the dash
        st('#5a3a22', 0.1, 0.3);
        m.move(-0.4, 0.915, -0.47, -0.35);
        t.pad(m, 0, 0, 0, 0.09, 0.018, 0.15, 0.008);
        t.pad(m, 0.05, 0.008, 0.02, 0.09, 0.018, 0.15, 0.008);
        st('#e8d8b8', 0.12);
        for (let i = 0; i < 3; i++) m.box(-0.025 + i * 0.022, 0.019, -0.03, 0.012, 0.002, 0.012, '');
        m.pop();
      },
      odds(k) {
        t.demist(k, 2);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.07, 0.13],
          head: 'tall',
          // black vinyl in broad ribs, with bright eyelets to let it breathe
          mark(m, st) {
            st('#0b0a0e', 0.04);
            for (let j = 0; j < 7; j++) m.box(0, 0.04 + j * 0.068, -0.054, 0.3, 0.006, 0.004, '');
            st([0.6, 0.6, 0.64], 0.2, 0.9);
            for (let j = 0; j < 3; j++) for (const s of [-1, 1]) m.box(s * 0.05, 0.36 + j * 0.068, -0.054, 0.012, 0.012, 0.005, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.armrest(k, sx, V.DASH2, 0.4);
        t.lockKnob(k, sx, '#b8b8c0');
        st(ALU, 0.1, 0.85);
        t.onDoor(m, sx, 0.8, 0.02, -0.3, 0.55);
        // a window winder
        st(CHROME, 0.12, 0.9);
        m.bar([sx * 0.648, 0.6, 0.02], [sx * 0.64, 0.6, 0.02], 0.03, 8);
        m.bar([sx * 0.636, 0.6, 0.02], [sx * 0.636, 0.56, 0.1], 0.012, 5);
        st('#0c0b0f', 0.06, 0.5);
        m.bar([sx * 0.636, 0.56, 0.1], [sx * 0.615, 0.56, 0.1], 0.022, 8);
      },
      wheel: {
        R: 0.192,
        r: 0.011,
        make(m, R, r) {
          // big and thin, three slotted spokes dished deep, a horn button with the snowflake
          t.rim(m, R, r, () => ['#0e0d11', 0.04, 0.6]);
          for (const a of [-12, 192, 270]) {
            const p = t.polar(a * RAD, R * 0.97),
              q = t.polar(a * RAD, 0.03);
            m.set(ALU, 0.14, 0.85);
            t.spoke(m, q, p, 0.036, 0.022, -0.03);
            m.set('#050406');
            for (const s of [0.34, 0.54, 0.74]) {
              const c = [q[0] + (p[0] - q[0]) * s, q[1] + (p[1] - q[1]) * s],
                d = [(p[0] - q[0]) * 0.07, (p[1] - q[1]) * 0.07];
              m.bar([c[0] - d[0], c[1] - d[1], -0.03 * (1 - s) + 0.004], [c[0] + d[0], c[1] + d[1], -0.03 * (1 - s) + 0.004], 0.006, 4);
            }
          }
          t.boss(m, 0.036, ['#111014', 0.04, 0.5], -0.016);
          m.set(CHROME, 0.3, 0.9);
          for (let i = 0; i < 3; i++) {
            const a = (i * PI) / 3;
            m.bar(
              [-Math.cos(a) * 0.016, -0.006 - Math.sin(a) * 0.016, -0.003],
              [Math.cos(a) * 0.016, -0.006 + Math.sin(a) * 0.016, -0.003],
              0.004,
              4,
            );
          }
        },
      },
    };
  },
};
