// Hayama Yadokari: a one-box van, lowered, with the engine under the front seats and the driver over the front wheels.
// Tall, narrow and comic, and it drifts better than it has any right to. No windows behind the sliding door but one round
// one, a ladder up the back, and its tail lamps high beside the rear glass.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  SUN = [
    [[0.95, 0.72, 0.12], 0.06, 0.5, 0],
    [[0.92, 0.4, 0.06], 0.06, 0.5, 0],
    [[0.72, 0.1, 0.06], 0.05, 0.5, 0],
  ],
  dim = (c, k) => c.map(v => v * k);
/** Where the round window is: along the side of the box (0 front to 1 back) and up it */
const PORT = { s: 0.8, h: 0.5, r: 0.17 };
export default {
  id: 'yadokari',
  /** Its place in every list. A new car takes the next number */
  no: 16,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'Seven seats, or one futon and a surfboard. The engine is under you and the front wheels are behind you. It should not go sideways like that.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hayama Yadokari',
    jp: '葉山ヤドカリ',
    cls: 'C',
    price: 1120000,
    kw: 132,
    kg: 1160,
    grip: 1.05,
    drive: 'rwd',
    top: 200,
    drag: 0.42,
    aero: 0,
    brake: 1,
    steer: 1.06,
    slide: 1,
    turbo: 0.35,
    redline: 6800,
    speeds: 5,
    voice: 'triple',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Rotary under the seats',
    jp: '座席下ロータリー',
    price: 5200000,
    desc: 'Two rotors where the triple sat, because they fitted. The seats get warm. Nobody has complained twice.',
    stats: { kw: 236, kg: 1130, grip: 1.24, top: 262, aero: 0.2, brake: 1.24, steer: 1.1, redline: 8800, speeds: 5, voice: 'rotary' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 60],
    ['slide', 1200],
    ['slides', 2],
    ['chain', 3000],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      2,
      'yadokari1',
      'drift',
      'b2',
      { dist: 800 },
      null,
      'Shell game',
      '宿替えドリフト',
      'A van, sideways, on the bridge. The futon in the back slides too: keep it against the same wall all the way.',
      [],
      0.1,
      900000,
      900,
      { target: [800, 2100, 3500], only: 'yadokari' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.23, 1.6, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.78, z: 0.6, half: 0.66 },
  /** How much higher the outside cameras look, for a car this tall (js/main.js) */
  tall: 0.3,
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 44, fd: 4.6, diffPower: 60, camberF: -1.2, camberR: -0.4, springF: 96, springR: 110, arbF: 4, arbR: 3 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.95,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-1.78, -0.72],
  /** Door mirrors (js/mirrors.js): tall ones on two bright arms, as a van has */
  mirror: {
    w: 0.12,
    h: 0.2,
    d: 0.055,
    n: 4.2,
    nose: [0.004, -0.002],
    toe: 0.12,
    lift: 0.1,
    out: 0.05,
    arms: 2,
    thick: [0.008, 0.009],
    rim: 'chrome',
  },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.24, 0.07],
    rear: [0.25, 0.06],
    core: [
      [0.33, 0.03, 0, 0.26, 0.07, 0.07, 0.03],
      [0.33, 0.04, 0, 0.32, 0.07, 0.07, 0.03],
    ],
    pipe: 2.07,
    plate: [0.56, 0.004, 0.3],
    hatch: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['湘南44', 'や', '10-95'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.08,
      Wd: 1.6,
      tyre: 0.28,
      kw: 0.95,
      wx: [0.675, 0.68],
      stock: 'moon',
      // one box: no bonnet to draw shut lines on, and the doors are its own
      bed: true,
      cowl: 0.02,
      shell: {
        ZF: -2.03,
        ZR: 2.03,
        rc: 0.12,
        bowF: 0.04,
        bowR: 0.02,
        sill: 0.16,
        leanF: 0.12,
        leanR: 0.03,
        flare: 0.012,
        arch: 0.318,
        axles: [-1.3, 1.22],
        hub: 0.28,
        lip: 0.02,
        roll: 0.02,
        sideLean: 0.06,
        underLean: 0.04,
        twoTone: 0.3,
        W: [
          [-2.03, 0.755],
          [-1.4, 0.776],
          [0, 0.78],
          [2.03, 0.772],
        ],
        Y: [
          [-2.03, 0.955],
          [-1.6, 0.975],
          [2.03, 0.985],
        ],
        C: [
          [-2.03, 0.72],
          [2.03, 0.72],
        ],
        crown: () => 0,
        g: G(
          {
            zb: [-1.84, 1.985],
            zt: [-1.38, 1.95],
            crownF: 0.02,
            crownM: 0.03,
            crownR: 0.016,
            belly: 0.012,
            bowB: 0.055,
            bowT: 0.035,
            bowBr: 0.012,
            bowTr: 0.01,
          },
          [
            [-1.84, 0.715],
            [-1, 0.735],
            [1.985, 0.73],
          ],
          [
            [-1.38, 0.63],
            [0, 0.65],
            [1.95, 0.64],
          ],
          [
            [-1.38, 1.715],
            [0, 1.75],
            [1.95, 1.735],
          ],
        ),
      },
      door: [-1.78, -0.72],
      pillars: [[0.275, 0.305, BLACK]],
      c: 0.595,
      ar: 0.8,
      belt: BLACK,
      belly: [0.9, 3.6],
      trim: { VELOUR: '#4a4338', VELOUR2: '#b0703a', DASH: '#77705f', DASH2: '#57503f' },
      exhaust: [[0.5, 0.2, 2.03, 0.028]],
      rear: 'cab',
      fit: { dz: -1.0 },
      tail: { s: 0.62, y: 1.32 },
      lamps: { head: [0.57, 0.715], tail: [0.62, 1.32] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz, g } = k,
        NR = k.noseRound(-1.72),
        TR = k.tailRound(1.66);
      both(sx => {
        // bright blades for bumpers, with black rubber ends
        for (const [us, y] of [
          [NR, 0.34],
          [TR, 0.35],
        ]) {
          k.chrome();
          k.sweep(sx, us, [
            [0, y],
            [0.05, y + 0.004],
            [0.068, y + 0.024],
            [0.068, y + 0.1],
            [0.05, y + 0.12],
            [0, y + 0.124],
          ]);
        }
        k.blk();
        k.sweep(sx, span(1.25, 2, 4), [
          [0.069, 0.352],
          [0.074, 0.356],
          [0.074, 0.452],
          [0.069, 0.456],
        ]);
        k.sweep(sx, span(3, 3.75, 4), [
          [0.069, 0.362],
          [0.074, 0.366],
          [0.074, 0.462],
          [0.069, 0.466],
        ]);
        // an apron under the nose
        k.blk();
        k.sweep(sx, NR, [
          [0, 0.2],
          [0.03, 0.2],
          [0.04, 0.215],
          [0.012, 0.3],
          [0, 0.3],
        ]);
        // the face: a black mask from corner to corner, and in it two square lamps a side, one over the other
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.82, 5).slice(1)], 0.585, 0.845, 0.005);
        for (const [y0, y1, glow, core] of [
          [0.722, 0.83, 1.8, 5.4],
          [0.6, 0.708, 1.1, 2.4],
        ]) {
          k.chrome();
          k.band(sx, uF(0.46, 0.68, 3), y0, y1, 0.011);
          m.set([0.35, 0.37, 0.42], 0, 1, 14);
          k.face(sx, uF(0.47, 0.67, 3), y0 + 0.01, y1 - 0.01, 0.0135);
          m.set(LAMP, glow, 0.9, 10);
          k.face(sx, uF(0.478, 0.662, 3), y0 + 0.018, y1 - 0.018, 0.015);
          m.set(LAMP, core, 0.9, 10);
          k.face(sx, uF(0.53, 0.61, 1), y0 + 0.036, y1 - 0.036, 0.017);
        }
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.7, 0.8, 4), 0.6, 0.83, 0.011);
        // slats between the lamps, and a bright bar across them with the maker's shell on it
        m.set('#26252d', 0, 0.5);
        for (let i = 0; i < 5; i++) k.band(sx, uF(0, 0.43, 3), 0.605 + i * 0.046, 0.622 + i * 0.046, 0.012, { caps: false });
        k.chrome();
        k.band(sx, uF(0, 0.43, 3), 0.704, 0.726, 0.016);
        // the sunset down each flank: three bands, low along the doors, climbing to the roof behind the round window
        for (const [i, st] of SUN.entries()) {
          m.set(...st);
          const y = 0.5 + i * 0.062,
            rise = u => {
              const z = S.out(u)[1];
              return y + Math.max(0, z - 0.75) * 0.36;
            };
          k.face(sx, uz(-1.0, 1.9, 12), rise, u => rise(u) + 0.05, 0.004);
        }
        // the driver's door: over the wheel, so its line runs round the arch
        m.set(...CUT);
        const [a, b] = c.door,
          arc = span(0, 1, 9).map(t => {
            const q = lerp(PI * 0.96, 0.08, t);
            return [S.axles[0] + Math.cos(q) * (S.arch + 0.03), S.hub + Math.sin(q) * (S.arch + 0.03)];
          });
        S.line(
          m,
          sx,
          [
            [a, 0.95],
            [a, 0.6],
            [a + 0.02, 0.3],
          ],
          0.012,
        );
        S.line(
          m,
          sx,
          [
            [b, 0.95],
            [b, 0.3],
            [b - 0.06, 0.26],
            [S.axles[0] + S.arch + 0.03, 0.26],
          ],
          0.012,
        );
        S.line(m, sx, arc, 0.011);
        // the sliding door and the rail it runs on
        S.line(
          m,
          sx,
          [
            [0.62, 0.95],
            [0.62, 0.24],
          ],
          0.012,
        );
        S.line(
          m,
          sx,
          [
            [-0.68, 0.24],
            [0.62, 0.24],
          ],
          0.012,
        );
        m.set(...DARK);
        k.face(sx, uz(0.6, 1.85), 0.868, 0.888, 0.004);
        // handles
        for (const z of [-0.86, 0.48]) {
          m.set(...DARK);
          k.face(sx, uz(z - 0.09, z + 0.09, 2), 0.78, 0.83, 0.003);
          k.chrome();
          k.band(sx, uz(z - 0.075, z + 0.075, 2), 0.797, 0.823, 0.014);
        }
        // the round window in the blind side: a bright ring, a dark bubble
        const P = PORT,
          L = g.zb[1] - g.zb[0],
          H = g.yt(0.9) - S.Y(0.9),
          port =
            (r, off, bulge = 0) =>
            (q, v) => {
              const p = S.side(P.s + (Math.cos(q) * r * v) / L, P.h + (Math.sin(q) * r * v) / H);
              return [sx * (p[0] + off + bulge * (1 - v * v)), p[1], p[2]];
            },
          Q = span(0, 2 * PI, coarse ? 12 : 24);
        k.chrome();
        patch(m, port(P.r + 0.025, 0.012), Q, [1, 0.84], [sx, 0, 0]);
        patch(
          m,
          (q, v) => {
            const p = port(P.r + 0.025, 0.012)(q, 1);
            p[0] -= sx * 0.014 * v;
            return p;
          },
          Q,
          [0, 1],
          [0, 1, 0],
        );
        m.set([0.02, 0.022, 0.03], 0, 1, 14);
        patch(m, port(P.r, 0.008, 0.04), Q, [1, 0.6, 0.02], [sx, 0, 0]);
        // gutter along the roof's edge
        k.hi();
        m.tube(
          span(0.02, 1, coarse ? 4 : 8).map(s => {
            const p = S.side(s, 1);
            return [sx * (p[0] + 0.012), p[1] - 0.004, p[2]];
          }),
          0.011,
          5,
        );
        // the tail lamps: tall, up beside the glass. Red, amber, red
        const R = (a0, a1, h0, h1, dz) =>
          [
            [sx * a0, h0],
            [sx * a1, h0],
            [sx * a1, h1],
            [sx * a0, h1],
          ].map(([q, h]) => {
            const p = S.rear(q, h);
            return [p[0], p[1], p[2] + dz];
          });
        const lampAt = (h0, h1, col, glow, mode, hot = true) => {
          m.set(
            col.map(v => v * 0.3 + 0.004),
            glow,
            0.6,
            mode,
          );
          const A = R(0.845, 0.975, h0, h1, 0.012);
          m.quad(...(sx > 0 ? A : [A[1], A[0], A[3], A[2]]));
          if (hot) {
            m.set([col[0], col[1] + 0.085, col[2] + 0.045], glow * 2.1, 0.4, mode);
            const B = R(0.875, 0.945, h0 + (h1 - h0) * 0.2, h1 - (h1 - h0) * 0.2, 0.015);
            m.quad(...(sx > 0 ? B : [B[1], B[0], B[3], B[2]]));
          }
        };
        m.set(...DARK);
        {
          const A = R(0.825, 0.995, 0.06, 0.94, 0.008);
          m.quad(...(sx > 0 ? A : [A[1], A[0], A[3], A[2]]));
        }
        lampAt(0.6, 0.91, RED, 1.25, 11);
        lampAt(0.36, 0.57, AMBER, 2.4, 13);
        lampAt(0.09, 0.33, RED, 1.2, 12);
        // reflectors in the corners of the body
        m.set(dim(RED, 0.5), 0.5, 0.6, 11);
        k.band(sx, uR(0.5, 0.7, 2), 0.6, 0.65, 0.008);
      });
      // the shell on the bar of the grille: a bright spiral in three strokes
      k.chrome();
      const zf = S.skin(0, 0.715, 0.02)[2];
      m.tube(
        span(0, 1.6 * PI, 10).map(q => [Math.cos(q) * (0.012 + q * 0.006), 0.715 + Math.sin(q) * (0.012 + q * 0.006), zf]),
        0.004,
        4,
      );
      // the tailgate: its cut, a handle, the wiper, a small lip over the glass
      m.set(...CUT);
      both(sx => S.band(m, sx, k.uR(0, 0.72, 3), 0.5, 0.508, 0.003, { lid: false, caps: false }));
      k.chrome();
      both(sx => k.band(sx, k.uR(0, 0.09, 1), 0.69, 0.71, 0.014));
      k.hi();
      patch(
        m,
        (a, v) => {
          const p = S.roof(a * 0.97, 1);
          return [p[0], p[1] + 0.006 + 0.03 * v, p[2] - 0.03 + 0.17 * v];
        },
        span(-1, 1, 8),
        [0, 1],
        [0, 1, 0],
      );
      patch(
        m,
        (a, v) => {
          const p = S.roof(a * 0.97, 1);
          return [p[0], p[1] + 0.036 - 0.04 * v, p[2] + 0.14 - 0.1 * v];
        },
        span(-1, 1, 8),
        [0, 1],
        [0, -1, 0.5],
      );
      // a ladder up the back, on the kerb side
      k.chrome();
      const zb = S.ZR + 0.07;
      for (const x of [-0.5, -0.24]) {
        m.tube(
          [
            [x, 0.5, zb - 0.03],
            [x, 0.56, zb],
            [x, 1.66, zb - 0.04],
            [x, 1.76, zb - 0.16],
          ],
          0.012,
          5,
        );
      }
      if (!coarse)
        for (let i = 0; i < 5; i++)
          m.bar([-0.5, 0.7 + i * 0.2, zb - 0.005 - i * 0.007], [-0.24, 0.7 + i * 0.2, zb - 0.005 - i * 0.007], 0.01, 5);
      k.plate(0.56, 0.004, 0.3);
      k.plateF(0.4, S.F.zE - 0.085);
    },
    wheels: { moon: { sp: [[1, 1, 1], 0, 0.85, 7], lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // a steel wheel in the body's colour with a ring of slots, and a small bright dome over the nuts
      lathe(
        m,
        [
          [0.2, X + 0.004],
          [0.185, X - 0.012],
          [0.16, X + 0.006],
          [0.125, X + 0.022],
          [0.08, X + 0.03],
        ],
        coarse ? 12 : 28,
      );
      m.set('#050408');
      if (!coarse) for (let i = 0; i < 10; i++) spoke((i / 10) * 2 * PI, 0.132, 0.158, 0.014, 0.017, X + 0.0215, X + 0.0085, 0, 0.001);
      m.set([0.7, 0.71, 0.76], 0.06, 1, 14);
      lathe(
        m,
        [
          [0.086, X + 0.026],
          [0.08, X + 0.05],
          [0.05, X + 0.066],
          [0, X + 0.07],
        ],
        coarse ? 10 : 20,
      );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, CHROME, STACK, span } = t,
      cream = '#d8cfb4',
      orange = [0.92, 0.4, 0.06];
    return {
      // a low flat hood: the screen is right there, there is no room for more
      hood: {
        shape: t.folded([
          [-0.215, BASE],
          [-0.2, 0.955],
          [0.2, 0.955],
          [0.215, BASE],
        ]),
        thick: 0.014,
        cup: [0.035, 0.035, 0.04],
      },
      radio: { ...STACK, rect: [-0.085, 0.253, 0.085, 0.297], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // no console: the engine's cover between the seats, with a tray on it
        st(V.DASH2, 0.04, 0.2);
        t.pad(m, 0, 0.42, 0.36, 0.3, 0.26, 0.7, 0.04);
        st('#1a1a1c', 0, 0.2);
        t.pad(m, 0, 0.56, 0.3, 0.24, 0.02, 0.4, 0.01);
        st(orange, 0.25, 0.7);
        m.cyl(-0.05, 0.585, 0.24, 0.03, 0.03, 0.12, 10);
        st(cream, 0.2, 0.5);
        m.cyl(-0.05, 0.652, 0.24, 0.031, 0.026, 0.02, 10);
        t.handbrake(k, 0.08, 0.57, '#2a2a2e');
        // an upright shelf of a dash, close under the glass
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.902], [-0.4, 0.9], [-0.362, 0.896], [-0.35, 0.882], [-0.348, 0.862]],
          colour: V.DASH,
          gloss: 0.3,
          facet: true,
        });
        t.face(k, f, V.DASH, V.DASH2);
        // an open shelf right across under it, with a lip
        st('#15140f');
        m.box(-0.2, 0.75, -0.336, 1.0, 0.09, 0.006, '');
        st(V.DASH2, 0.08, 0.3);
        m.box(-0.2, 0.705, -0.3, 1.02, 0.012, 0.09, '');
        m.box(-0.2, 0.718, -0.258, 1.02, 0.024, 0.008, '');
        // on it: a map folded wrong, a torch, wax for the board
        st('#e8e2d2', 0.2);
        m.move(-0.5, 0.714, -0.3, 0.2);
        m.box(0, 0, 0, 0.14, 0.008, 0.07, '');
        st('#3a8a6a', 0.25);
        m.box(0.02, 0.005, 0, 0.06, 0.002, 0.07, '');
        m.pop();
        st([0.75, 0.1, 0.06], 0.2, 0.6);
        m.move(-0.24, 0.73, -0.3, 0, 0, PI / 2);
        m.cyl(0, 0, 0, 0.018, 0.018, 0.12, 8);
        m.pop();
        st(cream, 0.2, 0.3);
        m.cyl(-0.68, 0.714, -0.3, 0.03, 0.03, 0.018, 10);
        t.column(k, '#3a372e');
        // the gear lever grows out of the column
        st(CHROME, 0.1, 0.9);
        m.bar([0.3, 0.83, -0.2], [0.16, 0.9, -0.14], 0.007, 5);
        st('#16150f', 0.08, 0.6);
        m.bar([0.16, 0.9, -0.14], [0.13, 0.915, -0.127], 0.02, 8);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.12, 0.3], glow: [1, 0.6, 0.25] });
        // one box under the dash: the heater's three levers, a wireless with a round dial
        t.stackAt(k, STACK, () => {
          st('#2e2b23', 0.05, 0.4);
          m.box(0, 0.12, -0.06, 0.226, 0.25, 0.12, '');
          t.glass(k, this.radio.rect, [CHROME, 0.18, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.072, 0.222, 0.004, 0.017, cream, 0.3);
          for (const [i, col] of [[0.8, 0.12, 0.08], [0.1, 0.3, 0.8], cream].entries()) {
            st('#0b080b');
            m.box(0, 0.19 - i * 0.024, 0.006, 0.17, 0.006, 0.005, '');
            st(col, 0.5, 0.6);
            m.box(-0.05 + i * 0.045, 0.19 - i * 0.024, 0.012, 0.018, 0.014, 0.014, '');
          }
          st(CHROME, 0.1, 0.9);
          m.box(0, 0.09, 0.004, 0.12, 0.036, 0.008, '');
        });
        // a small fan on a clip, for August
        st('#1c1b17', 0.05, 0.5);
        m.move(-0.1, 0.94, -0.42, -0.4);
        m.cyl(0, 0, 0, 0.012, 0.016, 0.06, 6);
        st(CHROME, 0.12, 0.9);
        for (let i = 0; i < 6; i++) {
          const q = (i / 6) * 2 * PI;
          m.bar([0, 0.07, 0.01], [Math.cos(q) * 0.05, 0.07 + Math.sin(q) * 0.05, 0.01], 0.003, 3);
        }
        m.tube(
          span(0, 2 * PI, 12).map(q => [Math.cos(q) * 0.052, 0.07 + Math.sin(q) * 0.052, 0.01]),
          0.003,
          4,
        );
        st([0.3, 0.7, 0.9], 0.3, 0.5);
        for (let i = 0; i < 3; i++) {
          const q = (i / 3) * 2 * PI + 0.4;
          m.box(Math.cos(q) * 0.022, 0.07 + Math.sin(q) * 0.022, 0, 0.03, 0.03, 0.003, '');
        }
        m.pop();
        t.vent(k, 0.665, 0.8, 0.06, 0.04, 3, -0.3, '#a89f86', cream);
        t.vent(k, -0.64, 0.8, 0.1, 0.04, 4, 0.2, '#a89f86', cream);
      },
      odds(k) {
        const { m, st, S, dy, dz, kx } = k,
          g = S.g,
          zr = g.zb[1] - dz - 0.1,
          yf = 0.5;
        t.demist(k, 3);
        // behind the seats: one long flat floor to the tailgate, a futon rolled against the side, a board on it
        st('#2a2620', 0.1);
        m.quad([-0.7, yf, zr], [0.7, yf, zr], [0.7, yf, 0.8], [-0.7, yf, 0.8]);
        m.quad([-0.7, 0.2, 0.8], [0.7, 0.2, 0.8], [0.7, yf, 0.8], [-0.7, yf, 0.8]);
        st('#c9c2b0', 0.14);
        m.move(-0.45, yf + 0.11, 1.6, 0, PI / 2);
        m.cyl(0, 0, 0, 0.11, 0.11, 1.1, 10);
        m.pop();
        st(orange, 0.2, 0.6);
        t.pad(m, 0.3, yf + 0.03, 1.7, 0.42, 0.04, 1.7, 0.02);
        st(cream, 0.3, 0.6);
        m.box(0.3, yf + 0.052, 1.7, 0.05, 0.002, 1.6, '');
        // the blind sides, lined, and where the round windows are
        for (const s of [-1, 1]) {
          st('#3a352b', 0.08);
          m.quad(
            ...(s > 0
              ? [
                  [0.7, yf, 0.95],
                  [0.7, yf, zr],
                  [0.64, 1.25 - dy + 0.4, zr],
                  [0.64, 1.25 - dy + 0.4, 0.95],
                ]
              : [
                  [-0.7, yf, zr],
                  [-0.7, yf, 0.95],
                  [-0.64, 1.25 - dy + 0.4, 0.95],
                  [-0.64, 1.25 - dy + 0.4, zr],
                ]),
          );
        }
        // a hermit crab's shell on a string from the mirror
        st(cream, 0.3, 0.6);
        m.bar([0.05, 1.13, -0.215], [0.03, 1.235, -0.215], 0.002, 4);
        st([0.8, 0.5, 0.3], 0.35, 0.7);
        t.turned(m, 0.05, 1.1, -0.215, [
          [0.02, 0],
          [0.016, 0.014],
          [0.008, 0.026],
          [0, 0.034],
        ]);
        void kx;
      },
      seat(k, x) {
        const { m, st, V } = k,
          s = Math.sign(x);
        // upright chairs on a box, in a brown check, a thin headrest
        st('#26231d');
        m.box(x, 0.3, 0.44, 0.5, 0.14, 0.5, '');
        st(V.VELOUR);
        t.pad(m, x, 0.47, 0.43, 0.5, 0.12, 0.52, 0.045);
        m.move(x, 0.5, 0.69, 0, 0.09);
        st(V.VELOUR);
        t.pad(m, 0, 0.3, 0, 0.5, 0.56, 0.11, 0.045);
        st(V.VELOUR2, 0.14);
        for (let i = 0; i < 3; i++) t.pad(m, -0.13 + i * 0.13, 0.29, -0.052, 0.035, 0.44, 0.02, 0.008);
        for (let j = 0; j < 3; j++) t.pad(m, 0, 0.16 + j * 0.14, -0.053, 0.4, 0.03, 0.02, 0.008);
        st(V.VELOUR);
        t.pad(m, 0, 0.66, 0.01, 0.24, 0.12, 0.07, 0.03);
        // the driver's has a cover of wooden beads
        if (s > 0) {
          st('#a8703a', 0.2, 0.5);
          for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m.box(-0.15 + i * 0.06, 0.08 + j * 0.065, -0.062, 0.034, 0.04, 0.012, '');
        }
        m.pop();
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx, cream);
        st(V.DASH, 0.1, 0.4);
        t.onDoor(m, sx, 0.62, 0.17, -0.3, 0.42);
        st(orange, 0.3, 0.4);
        t.onDoor(m, sx, 0.72, 0.012, -0.3, 0.42);
        // a winder, and a pocket with a towel in it
        st(CHROME, 0.14, 0.9);
        m.bar([sx * 0.632, 0.72, 0.02], [sx * 0.622, 0.66, -0.05], 0.011, 6);
        st(cream, 0.12, 0.5);
        m.bar([sx * 0.622, 0.66, -0.05], [sx * 0.59, 0.66, -0.05], 0.017, 7);
        st('#17181a', 0.04);
        t.pad(m, sx * 0.635, 0.5, 0.16, 0.035, 0.1, 0.3, 0.012);
      },
      wheel: {
        R: 0.2,
        r: 0.0105,
        make(m, R, r) {
          // big and thin like a bus's, two spokes low down, a bright ring for the horn
          t.rim(m, R, r, () => ['#211f1a', 0.04, 0.5]);
          m.set('#211f1a', 0.05, 0.4);
          for (const a of [-24, 204]) t.spoke(m, [0, -0.01], t.polar(a * RAD, R), 0.034, 0.018, -0.02);
          m.set(CHROME, 0.14, 0.95);
          m.tube(
            span(0, 2 * PI, 20).map(a => [Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5 - 0.01, 0.002]),
            0.004,
            5,
          );
          for (const a of [-24, 204, 90])
            m.bar([0, -0.01, 0.002], [Math.cos(a * RAD) * R * 0.5, Math.sin(a * RAD) * R * 0.5 - 0.01, 0.002], 0.004, 4);
          t.boss(m, 0.042, [cream, 0.16, 0.5], 0.004);
          m.set(orange, 0.4, 0.6);
          t.turned(m, 0, -0.006, 0.013, [
            [0.014, 0],
            [0, 0.004],
          ]);
        },
      },
    };
  },
};
