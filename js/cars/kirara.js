// Hoshi Kirara 16V: a hot hatch, front drive, sixteen valves and white wheels. Made for downtown: short, square and quick to turn.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = ['#0b0a0f', 0, 0.35, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  GREY = [[0.085, 0.085, 0.095], 0, 0.3, 0],
  LINE = [[0.85, 0.05, 0.06], 0.3, 0.4],
  WHITE = [[0.8, 0.8, 0.78], 0.03, 0.6, 0],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'kirara',
  /** Its place in every list. A new car takes the next number */
  no: 12,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'Sixteen valves and the shopping still fits. Lift off in a corner and the tail comes round to help: mind that downtown.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hoshi Kirara 16V',
    jp: '星キララ16V',
    cls: 'C',
    price: 1350000,
    kw: 100,
    kg: 900,
    grip: 1.1,
    drive: 'fwd',
    top: 208,
    drag: 0.36,
    aero: 0.05,
    brake: 1.08,
    steer: 1.22,
    slide: 0.3,
    turbo: 0,
    redline: 8000,
    speeds: 5,
    voice: 'triple',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Group B leftover',
    jp: 'グループBの忘れ物',
    price: 5200000,
    desc: 'A rally engine nobody collected, with four driven wheels to carry it. The shopping no longer fits.',
    stats: {
      kw: 235,
      kg: 1010,
      grip: 1.3,
      drive: 'awd',
      top: 262,
      aero: 0.4,
      brake: 1.3,
      slide: 0.45,
      turbo: 0.6,
      redline: 7800,
      speeds: 6,
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 50],
    ['chain', 6000],
    ['tofu', 2],
    ['limit', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, COURSE }) => [
    ev(
      2,
      'kirara1',
      'race',
      'd6',
      COURSE('d6', 2, 2851, 'yasukuni', 'showa', 'sotobori', 'chuo', 'yasukuni'),
      null,
      'Sixteen valve cup',
      '16バルブ杯',
      'Four Kirara, two laps of closed streets, and every one of them lifts a rear wheel at the same corner.',
      ['nao', 'saeko', 'taichi'],
      0,
      1000000,
      900,
      { only: 'kirara', fleet: 'kirara', keen: 1.02 },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.83, 1.68, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.39, z: 0.64, half: 0.6 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 38, fd: 4.4, diffPower: 25, camberF: -1.6, springF: 105, springR: 112, arbR: 7 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.95,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.72, 0.4],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.18, h: 0.115, d: 0.1, n: 4.2, nose: [0.026, -0.014], toe: 0.1, arms: 1, thick: [0.02, 0.04], foot: -0.3 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.19, 0.076],
    rear: [0.215, 0.076],
    core: [
      [0.275, 0.032, 0, 0.28, 0.079, 0.081, 0.03],
      [0.275, 0.04, 0, 0.32, 0.079, 0.081, 0.03],
    ],
    pipe: 1.895,
    plate: [0.59, 0.008, 0.3],
    hatch: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['品川54', 'き', '16-16'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 3.8,
      Wd: 1.65,
      tyre: 0.285,
      kw: 0.9,
      wx: [0.715, 0.71],
      stock: 'star',
      shell: {
        ZF: -1.83,
        ZR: 1.83,
        rc: 0.11,
        bowF: 0.06,
        bowR: 0.035,
        sill: 0.17,
        leanF: 0.2,
        leanR: 0.07,
        flare: 0.04,
        arch: 0.325,
        axles: [-1.2, 1.22],
        hub: 0.285,
        lip: 0.036,
        roll: 0.035,
        sideLean: 0.14,
        underLean: 0.03,
        twoTone: 0.36,
        W: [
          [-1.83, 0.765],
          [-1.2, 0.8],
          [0, 0.805],
          [1.22, 0.8],
          [1.83, 0.775],
        ],
        Y: [
          [-1.83, 0.7],
          [-1.4, 0.765],
          [-0.82, 0.83],
          [0, 0.845],
          [1.83, 0.86],
        ],
        C: [
          [-1.83, 0.575],
          [1.83, 0.635],
        ],
        crown: [
          [-1.83, 0.012],
          [-1.1, 0.026],
          [-0.75, 0.012],
          [1.83, 0.01],
        ],
        g: G(
          { zb: [-0.8, 1.72], zt: [-0.3, 1.3], bowB: 0.05, bowT: 0.025, bowBr: 0.04, bowTr: 0.015 },
          [
            [-0.8, 0.685],
            [0.4, 0.705],
            [1.72, 0.685],
          ],
          [
            [-0.3, 0.585],
            [0.5, 0.6],
            [1.3, 0.585],
          ],
          [
            [-0.3, 1.33],
            [0.4, 1.355],
            [1.3, 1.34],
          ],
        ),
      },
      lo: GREY,
      door: [-0.72, 0.4],
      pillars: [[0.47, 0.515, BLACK]],
      c: 0.84,
      belt: BLACK,
      trim: { VELOUR: '#1d1d24', VELOUR2: '#b3262e', DASH: '#24232a', DASH2: '#35343c' },
      exhaust: [[0.44, 0.215, 1.86, 0.036]],
      tail: { s: 0.62, y: 0.67 },
      lamps: { head: [0.5, 0.6], tail: [0.6, 0.67] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        g = S.g,
        NR = k.noseRound(-1.52),
        TR = k.tailRound(1.55);
      both(sx => {
        // deep grey bumpers right round the corners, a red line let into each
        for (const [us, y, low] of [
          [NR, 0, 0.19],
          [TR, 0.025, 0.19],
        ]) {
          m.set(...GREY);
          k.sweep(sx, us, [
            [0, low + y],
            [0.05, low + 0.005 + y],
            [0.072, low + 0.035 + y],
            [0.076, 0.44 + y],
            [0.07, 0.49 + y],
            [0.045, 0.51 + y],
            [0, 0.515 + y],
          ]);
          m.set(...LINE);
          k.sweep(sx, us, [
            [0.0765, 0.452 + y],
            [0.079, 0.453 + y],
            [0.079, 0.464 + y],
            [0.0765, 0.465 + y],
          ]);
        }
        // the air dam: a slot, and a square fog lamp each side
        m.set('#040406');
        k.sweep(sx, uF(0, 0.26, 3), [
          [0.0765, 0.24],
          [0.079, 0.242],
          [0.079, 0.33],
          [0.0765, 0.332],
        ]);
        m.set('#1e1d24', 0, 0.5);
        for (let i = 0; i < 2; i++)
          k.sweep(sx, uF(0, 0.25, 3), [
            [0.0795, 0.262 + i * 0.03],
            [0.081, 0.263 + i * 0.03],
            [0.081, 0.272 + i * 0.03],
            [0.0795, 0.273 + i * 0.03],
          ]);
        m.set(...DARK);
        k.sweep(sx, uF(0.32, 0.58, 3), [
          [0.0765, 0.25],
          [0.08, 0.252],
          [0.08, 0.33],
          [0.0765, 0.332],
        ]);
        m.set([1, 0.93, 0.7], 2.4, 0.9, 10);
        k.sweep(sx, uF(0.34, 0.56, 3), [
          [0.0805, 0.262],
          [0.083, 0.263],
          [0.083, 0.319],
          [0.0805, 0.32],
        ]);
        // the face: one black band, wide lamps, the indicators round the corners
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.78, 5).slice(1)], 0.535, 0.668, 0.004);
        m.set('#23222a', 0, 0.5);
        for (let i = 0; i < 4; i++) k.band(sx, uF(0, 0.27, 3), 0.552 + i * 0.029, 0.564 + i * 0.029, 0.009, { caps: false });
        m.set(...LINE);
        k.band(sx, uF(0, 0.27, 3), 0.538, 0.546, 0.009, { caps: false });
        k.chrome();
        k.band(sx, uF(0.3, 0.665, 3), 0.545, 0.66, 0.01);
        m.set([0.35, 0.37, 0.42], 0, 1, 14);
        k.face(sx, uF(0.31, 0.655, 3), 0.553, 0.652, 0.0125);
        m.set(LAMP, 1.8, 0.9, 10);
        k.face(sx, uF(0.32, 0.645, 3), 0.561, 0.644, 0.014);
        m.set(LAMP, 5.5, 0.9, 10);
        k.face(sx, uF(0.4, 0.6, 2), 0.578, 0.628, 0.016);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.68, 0.78, 4), 0.548, 0.656, 0.011);
        // the tail: a black panel right across with the plate in it, lamps in three colours at its ends
        m.set(...DARK);
        k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.76, 5).slice(1)], 0.585, 0.765, 0.005);
        k.cell(sx, uR(0.56, 0.745, 4), 0.6, 0.75, AMBER, 2.4, 13);
        k.cell(sx, uR(0.37, 0.55, 3), 0.68, 0.75, RED, 1.2, 11);
        k.cell(sx, uR(0.37, 0.55, 3), 0.6, 0.67, RED, 1.2, 12);
        m.set([0.45, 0.45, 0.47], 0.1, 0.9);
        k.face(sx, uR(0.25, 0.36, 2), 0.6, 0.75, 0.014);
        // red glass between the lamps and the plate
        m.set([0.34, 0.012, 0.016], 0.25, 0.9);
        k.face(sx, uR(0.165, 0.24, 2), 0.6, 0.75, 0.012);
        // black sills, a rubbing strip with the red line in it, black lips on the arches
        m.set(...GREY);
        k.band(sx, uz(-0.86, 0.88), 0.165, 0.23, 0.014);
        k.band(sx, uz(-0.84, 0.86), 0.465, 0.515, 0.012);
        m.set(...LINE);
        k.face(sx, uz(-0.84, 0.86), 0.477, 0.489, 0.0135);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uz(-1.02, -0.94, 1), 0.6, 0.63, 0.007);
        // vents behind the back window, as the fast ones have
        m.set(...BLACK);
        for (let i = 0; i < 3; i++) {
          const z = 1.41 + i * 0.045;
          S.line(
            m,
            sx,
            [
              [z, 0.71],
              [z + 0.03, 0.8],
            ],
            0.012,
          );
        }
      });
      // the spoiler on the roof's edge, black, with a lip
      const z0 = g.zt[1] - 0.05,
        z1 = g.zt[1] + 0.17,
        wing = (a, v) => {
          const z = z0 + (z1 - z0) * v,
            x = a * (g.xt(g.zt[1]) - 0.012 - 0.03 * v);
          return [x, g.yt(g.zt[1]) + 0.008 + 0.03 * v * v - 0.012 * a * a, z];
        };
      m.set(...BLACK);
      patch(m, wing, span(-1, 1, 8), span(0, 1, 4), [0, 1, 0]);
      patch(
        m,
        (a, v) => {
          const p = wing(a, 1);
          return [p[0], p[1] - 0.03 * v, p[2] - 0.012 * v];
        },
        span(-1, 1, 8),
        [0, 1],
        [0, 0, 1],
      );
      patch(
        m,
        (a, v) => {
          const p = wing(a, v);
          return [p[0], p[1] - 0.03 - 0.03 * v, p[2] - 0.012];
        },
        span(-1, 1, 4),
        [0, 1],
        [0, -1, 0],
      );
      both(sx =>
        patch(
          m,
          (u, v) => {
            const p = wing(sx, u);
            return [p[0], p[1] - (0.03 + 0.03 * u) * v, p[2] - 0.012 * v];
          },
          [0, 0.5, 1],
          [0, 1],
          [sx, 0, 0],
        ),
      );
      // a twinkle on the nose and the tail: the maker's star, with four points
      const star = (z, y, r, n) => {
        k.chrome();
        m.bar([-r, y, z], [r, y, z], 0.012 * n, 4);
        m.bar([0, y - r, z], [0, y + r, z], 0.012 * n, 4);
        m.box(0, y - 0.011 * n, z, 0.022 * n, 0.022 * n, 0.012, '');
      };
      star(S.skin(0, 0.6, 0.014)[2], 0.6, 0.036, 1);
      star(S.R.zE + 0.01, 0.82, 0.03, 0.9);
      // the wiper on the back window, the aerial over the screen
      m.set(...BLACK);
      const wy = S.top(0, g.zb[1]) + 0.012;
      m.bar([-0.02, wy, g.zb[1] - 0.02], [0.3, wy + 0.03, g.zb[1] - 0.05], 0.012);
      m.bar([0, g.yt(-0.2), -0.2], [0, g.yt(-0.2) + 0.3, 0.18], 0.007);
      // fuel flap
      m.set(...CUT);
      S.line(
        m,
        1,
        [
          [1.3, 0.6],
          [1.3, 0.71],
          [1.42, 0.71],
          [1.42, 0.6],
          [1.3, 0.6],
        ],
        0.008,
      );
      k.plate(0.59, 0.008, 0.3);
      k.plateF(0.36, S.F.zE - 0.088);
    },
    wheels: { star: { sp: WHITE, lip: WHITE } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // white, five fat points: a star
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI + PI / 2;
        spoke(a, 0.03, 0.205, 0.105, 0.04, 0.066, X + 0.006);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.062, 0.07],
            [0.05, 0.078],
            [0, 0.078],
          ],
          14,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { CHROME, STACK } = t,
      red = [0.62, 0.035, 0.06],
      amber = [1, 0.62, 0.2];
    return {
      // square, with the corners knocked off
      hood: { shape: t.round(0.225, 0.992, 5.5), thick: 0.022 },
      radio: { ...STACK, rect: [-0.085, 0.215, 0.085, 0.257], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.18, 0.16, V.DASH);
        // a short lever with a dimpled ball on it
        st('#0c0b0f', 0.04, 0.2);
        m.cyl(0, 0.55, 0.02, 0.05, 0.022, 0.045, 8);
        t.lever(k, 0, 0.585, 0.02, 0.1, 0.004, CHROME, ['#17161c', 0.08, 0.5], 0.028);
        st(red, 0.5, 0.6);
        m.box(0, 0.712, 0.024, 0.012, 0.004, 0.012, '');
        t.handbrake(k, 0.055, 0.56, V.DASH2);
        // a square shelf of a dashboard, a hard edge towards the seats
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.908], [-0.4, 0.91], [-0.345, 0.905], [-0.33, 0.885], [-0.328, 0.85]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH2, V.DASH);
        // the red line that runs round the whole car, inside too
        st(red, 0.45, 0.6);
        m.box(-0.2, 0.842, -0.3245, 1.0, 0.007, 0.004, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.1, 0.2], trim: [red, 0.45, 0.6], glow: [1, 0.5, 0.2] });
        // square vents: two in the middle, one at each end
        t.vent(k, -0.075, 0.862, 0.11, 0.042, 4, 0, '#5a5a66', '#3a3a44');
        t.vent(k, 0.075, 0.862, 0.11, 0.042, 4, 0, '#5a5a66', '#3a3a44');
        t.vent(k, -0.63, 0.862, 0.11, 0.042, 4, 0.2, '#5a5a66', '#3a3a44');
        t.vent(k, 0.665, 0.862, 0.07, 0.042, 3, -0.2, '#5a5a66', '#3a3a44');
        // the glove box lid, and what the car is called on it
        st(V.DASH2, 0.06, 0.2);
        t.pad(m, -0.45, 0.7, -0.33, 0.4, 0.12, 0.014, 0.006);
        st(red, 0.5, 0.6);
        m.box(-0.33, 0.795, -0.321, 0.05, 0.013, 0.003, '');
        st('#d8d8dc', 0.35, 0.8);
        for (let i = 0; i < 3; i++) m.box(-0.385 + i * 0.016, 0.795, -0.321, 0.01, 0.013, 0.003, '');
        // warning lamps in a row over the stack
        for (const [i, col] of [red, amber, [0.1, 0.8, 0.3], [0.2, 0.4, 1]].entries()) {
          st(col, 0.7, 0.5);
          m.box(-0.036 + i * 0.024, 0.826, -0.322, 0.014, 0.008, 0.003, '');
        }
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.06);
          t.pad(m, 0, 0.12, -0.05, 0.26, 0.31, 0.1, 0.012);
          t.glass(k, this.radio.rect);
          for (const s of [-1, 1]) t.knob(k, s * 0.108, 0.236, 0.004, 0.014, amber, 0.4);
          // three sliders for the heater, red, blue and white
          for (const [i, col] of [red, [0.1, 0.3, 0.9], [0.8, 0.8, 0.8]].entries()) {
            st('#060406');
            m.box(0, 0.168 - i * 0.022, 0.006, 0.17, 0.006, 0.004, '');
            st(col, 0.4, 0.5);
            m.box(-0.05 + i * 0.045, 0.165 - i * 0.022, 0.012, 0.014, 0.012, 0.01, '');
          }
          t.keys(k, -0.09, 0.09, 0.088, 0.008, 0.02, ['#22222a', '#22222a', '#22222a', '#22222a', [0.62, 0.035, 0.06]], amber);
          st('#060406');
          m.box(0, 0.05, 0.006, 0.17, 0.026, 0.004, ''); // a tray for coins
        });
      },
      odds(k) {
        t.demist(k, 3);
        t.cassette(k, -0.5, 0.905, -0.45, 0.35, '#1a1a20', '#d8b23a');
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: '#2c2c36',
          bolster: [0.095, 0.17],
          head: 'tall',
          // two red stripes off centre, down the back
          mark(m, st) {
            st(red, 0.2);
            m.box(-0.07, 0.03, -0.054, 0.026, 0.5, 0.004, '');
            m.box(-0.03, 0.03, -0.054, 0.012, 0.5, 0.004, '');
            st('#55555f', 0.1);
            for (let j = 0; j < 6; j++) m.box(0.05, 0.05 + j * 0.075, -0.054, 0.12, 0.006, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.armrest(k, sx, V.DASH2, 0.46);
        t.lockKnob(k, sx);
        st(red, 0.35, 0.6);
        t.onDoor(m, sx, 0.8, 0.012, -0.3, 0.55);
        st('#2c2c36', 0.06);
        t.onDoor(m, sx, 0.6, 0.17, -0.25, 0.5);
        t.speaker(k, sx, 0.5, -0.14, 0.07, ['#3a3a44', 0.1, 0.4]);
      },
      wheel: {
        R: 0.178,
        r: 0.016,
        make(m, R, r) {
          // small and thick, three spokes, a red mark at the top
          t.rim(m, R, r, () => ['#141318', 0.03, 0.35]);
          t.band(m, R, r, 84 * RAD, 96 * RAD, [red, 0.5, 0.6]);
          m.set('#1c1b22', 0.05, 0.3);
          for (const a of [0, 180, 270]) t.spoke(m, t.polar(a * RAD, 0.03), t.polar(a * RAD, R * 0.97), 0.05, a === 270 ? 0.045 : 0.036);
          t.boss(m, 0.05, ['#17161c', 0.05, 0.3]);
          // the star, in bright metal on the pad
          m.set(CHROME, 0.3, 0.9);
          m.bar([-0.016, -0.006, 0.0245], [0.016, -0.006, 0.0245], 0.005, 4);
          m.bar([0, -0.022, 0.0245], [0, 0.01, 0.0245], 0.005, 4);
        },
      },
    };
  },
};
