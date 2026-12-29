// Marlowe Stallion 7.0: seven litres of American V8 in a coupe with a bonnet as long as a small car. A live axle on leaf springs,
// drum brakes at the back, tyres that were made for going straight. All power, no brakes, no grip: it wins a quarter mile by a
// street and has to be talked round every bend. A nose that leans forward, a dome on the bonnet, hips over fat back wheels, a
// red comb of lamps right across the tail, a pipe along each sill.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  MATT = [[0.016, 0.016, 0.02], 0, 0.15, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  MAG = [[0.2, 0.2, 0.22], 0, 0.6, 14],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'stallion',
  /** Its place in every list. A new car takes the next number */
  no: 19,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'import',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'Seven litres. It came over on a ship and it corners like one. Point it down something straight and nothing we sell will see which way it went.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Marlowe Stallion 7.0',
    jp: 'マーロウ スタリオン7.0',
    cls: 'B',
    price: 6900000,
    kw: 300,
    kg: 1640,
    grip: 1,
    drive: 'rwd',
    top: 250,
    drag: 0.4,
    aero: 0,
    brake: 0.96,
    steer: 0.88,
    slide: 0.9,
    turbo: 0,
    redline: 5600,
    speeds: 5,
    voice: 'v8',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Blown 8.2 litre',
    jp: 'スーパーチャージャー8.2リッター',
    price: 7800000,
    desc: 'A drag strip engine with a blower that stands up through the bonnet. The man who built it kept the brakes as they were, for the weight.',
    stats: { kw: 470, kg: 1660, grip: 1.14, top: 292, aero: 0.1, brake: 1.12, redline: 6400, speeds: 5, voice: 'v8' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['slide', 2000],
    ['speed', 240],
    ['battle', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      4,
      'stallion1',
      'duel',
      'q3',
      { dist: 402, pace: 0.998, drag: true, closed: true },
      null,
      'A quarter mile, American',
      'アメリカ式ゼロヨン',
      'Yuki brought the Raiden and four driven wheels. You brought seven litres. Feed it in or it will only make smoke.',
      ['yuki'],
      0,
      2200000,
      1700,
      { only: 'stallion' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [5.02, 1.91, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.33, z: 0.72, half: 0.62 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 36, fd: 3.4, diffPower: 70, camberF: -0.4, springF: 84, springR: 96, arbF: 3 },
  /** How it rides for a passenger (js/taxi.js) */
  comfort: 86,
  soft: true,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.3, 0.86],
  /** Door mirrors (js/mirrors.js): a bright bullet on the door */
  mirror: { w: 0.15, h: 0.09, d: 0.14, n: 2.4, nose: [0.02, -0.006], toe: 0.08, arms: 1, thick: [0.012, 0.02], rim: 'chrome' },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.24, 0.004],
    rear: [0.26, 0.004],
    core: [
      [0.31, 0.03, 0, 0.32, 0.03, 0.03, 0.03],
      [0.31, 0.038, 0, 0.36, 0.03, 0.03, 0.03],
    ],
    pipe: 2.5,
    plate: [0.335, 0.006],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.2 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['横浜33', 'す', '70-00'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ clamp, lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.9,
      Wd: 1.9,
      tyre: 0.335,
      kw: 1.24,
      wx: [0.775, 0.8],
      stock: 'mag',
      shell: {
        ZF: -2.44,
        ZR: 2.44,
        rc: 0.1,
        bowF: 0.1,
        bowR: 0.035,
        sill: 0.21,
        // the nose leans forward over its grille
        leanF: -0.16,
        leanR: 0.1,
        flare: 0.02,
        arch: 0.375,
        axles: [-1.5, 1.34],
        hub: 0.335,
        lip: 0.035,
        roll: 0.035,
        sideLean: 0.14,
        underLean: 0.05,
        twoTone: 0.3,
        // a waist at the doors and hips over the back wheels
        W: [
          [-2.44, 0.87],
          [-1.5, 0.92],
          [-0.4, 0.895],
          [0.4, 0.9],
          [1.34, 0.948],
          [2.44, 0.905],
        ],
        Y: [
          [-2.44, 0.775],
          [-1.5, 0.815],
          [-0.4, 0.85],
          [0.5, 0.86],
          [1.0, 0.925],
          [1.6, 0.955],
          [2.44, 0.94],
        ],
        C: [
          [-2.44, 0.64],
          [0.4, 0.65],
          [1.3, 0.73],
          [2.44, 0.71],
        ],
        crown: [
          [-2.44, 0.01],
          [-1.4, 0.02],
          [-0.4, 0.012],
          [2.44, 0.01],
        ],
        // the dome over the engine: it rises out of the bonnet behind the nose and runs back to the screen
        bulge: (x, z) => {
          const s = t => {
            t = clamp(t, 0, 1);
            return t * t * (3 - 2 * t);
          };
          return 0.06 * s((0.3 - Math.abs(x)) / 0.07) * s((z + 2.25) / 0.5) * s((-0.32 - z) / 0.06);
        },
        g: G(
          { zb: [-0.28, 1.8], zt: [0.28, 1.0], bowB: 0.06, bowT: 0.03, bowBr: 0.04, bowTr: 0.02, crownM: 0.028, belly: 0.01 },
          [
            [-0.28, 0.76],
            [0.6, 0.775],
            [1.8, 0.7],
          ],
          [
            [0.28, 0.6],
            [0.65, 0.61],
            [1.0, 0.59],
          ],
          [
            [0.28, 1.28],
            [0.65, 1.3],
            [1.0, 1.285],
          ],
        ),
      },
      door: [-0.3, 0.86],
      pillars: [],
      c: 0.6,
      ar: 0.7,
      belt: BRIGHT,
      trim: { VELOUR: '#141318', VELOUR2: '#201f26', DASH: '#131217', DASH2: '#5a3a20' },
      // the pipes run along the sills and end ahead of the back wheels
      exhaust: [[0.86, 0.19, 0.86, 0.04]],
      pipes: [
        [-0.9, 0.19, 0.9],
        [0.9, 0.19, 0.9],
      ],
      tail: { s: 0.6, y: 0.52 },
      lamps: { head: [0.62, 0.6], tail: [0.5, 0.74] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        NR = k.noseRound(-2.2),
        TR = k.tailRound(2.2),
        N = coarse ? 14 : 18,
        full = [...span(0, 1, 5), ...uF(S.F.xc, 0.86, 3).slice(1)],
        back = [...span(5, 4, 5), ...uR(S.R.xc, 0.9, 3).reverse().slice(1)].reverse(),
        /** A flat piece lying on the bonnet, the roof or the boot between two lines across the car */
        lie = (x0, x1, z0, z1, dy, n = 2) =>
          patch(
            m,
            (a, b) => {
              const x = lerp(x0, x1, a),
                z = lerp(z0, z1, b);
              return [x, S.top(x, z) + dy, z];
            },
            [0, 0.5, 1],
            span(0, 1, n),
            [0, 1, 0],
          );
      both(sx => {
        // the face: a deep dark mouth right across under the brow, split by a beak in the body's colour
        m.set(...DARK);
        k.band(sx, full, 0.5, 0.71, 0.004, { base: -0.04 });
        m.set('#25242c', 0, 0.6);
        for (let i = 0; i < 6; i++) k.band(sx, uF(0.09, 0.4, 3), 0.515 + i * 0.032, 0.525 + i * 0.032, 0.008, { caps: false });
        k.hi();
        k.band(sx, uF(0, 0.07, 1), 0.49, 0.72, 0.03);
        // two round lamps a side, set deep, each in a bright ring
        const lamp = (s, r, glow, core) => {
          const eye = (rr, off, o) => k.oval(sx, q => S.uF(q), s, 0.605, rr, rr, off, { n: N, ...o });
          k.chrome();
          eye(r + 0.012, 0.012, { t0: 0.82 });
          m.set(LAMP, glow, 0.9, 10);
          eye(r, 0.01, { dome: 0.01 });
          m.set(LAMP, core, 0.9, 10);
          eye(r * 0.45, 0.022);
        };
        lamp(0.7, 0.07, 1.8, 5.6);
        lamp(0.515, 0.062, 1.1, 2.6);
        // a thin bright blade for a bumper, a body-coloured apron under it with a square amber lamp at each end
        k.chrome();
        for (const [us, y] of [
          [NR, 0.4],
          [TR, 0.43],
        ])
          k.sweep(sx, us, [
            [0, y],
            [0.05, y + 0.004],
            [0.068, y + 0.022],
            [0.068, y + 0.06],
            [0.05, y + 0.078],
            [0, y + 0.082],
          ]);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.52, 0.74, 3), 0.3, 0.355, 0.008);
        m.set(...DARK);
        k.band(sx, uF(0, 0.4, 3), 0.25, 0.36, 0.004);
        // the tail: a dark panel in a bright frame, a red comb of lamps from side to side
        k.chrome();
        k.band(sx, back, 0.655, 0.835, 0.004);
        m.set(...DARK);
        k.band(sx, back, 0.667, 0.823, 0.007);
        for (let i = 0; i < 6; i++) {
          const s = 0.1 + i * 0.125,
            amber = i === 5;
          k.cell(
            sx,
            uR(s, s + 0.1, 1),
            0.69,
            0.8,
            amber ? AMBER : RED,
            amber ? 2.2 : 1.3,
            amber ? 13 : i < 2 ? 12 : 11,
            0.011,
            i % 2 ? 0 : 0.5,
          );
        }
        // hips: a scoop that does nothing ahead of each back wheel, two bright bars across it
        m.set('#030304', 0, 0.2);
        k.face(sx, uz(0.62, 0.9, 3), 0.56, 0.7, 0.004);
        k.chrome();
        for (const y of [0.6, 0.65]) k.band(sx, uz(0.62, 0.9, 2), y, y + 0.012, 0.012, { caps: false });
        // the pipe along the sill, in a bright heat shield with slots
        const zs = span(-0.95, 0.92, 6),
          px = z => S.skin(S.uz(z), 0.21)[0] + 0.035;
        k.chrome();
        m.tube(
          zs.map(z => [sx * px(z), 0.19, z]),
          0.048,
          8,
        );
        m.set('#050406');
        m.bar([sx * px(0.92), 0.19, 0.9], [sx * px(0.92), 0.19, 0.925], 0.036, 8);
        m.set('#0b0a0e', 0, 0.3);
        for (let i = 0; i < 9; i++) {
          const z = -0.8 + i * 0.19;
          m.box(sx * (px(z) + 0.047), 0.205, z, 0.004, 0.02, 0.09, '');
        }
        // a stripe along the flank above the sill, broken by the car's name
        m.set(...MATT);
        k.face(sx, uz(-1.02, -0.1, 4), 0.33, 0.4, 0.004);
        k.face(sx, uz(0.26, 0.86, 4), 0.33, 0.4, 0.004);
        k.face(sx, uz(-0.08, 0.24, 2), 0.33, 0.342, 0.004);
        k.face(sx, uz(-0.08, 0.24, 2), 0.388, 0.4, 0.004);
        // bonnet pins
        k.chrome();
        m.bar([sx * 0.62, S.top(0.62, -2.2) + 0.002, -2.2], [sx * 0.62, S.top(0.62, -2.2) + 0.012, -2.2], 0.014, 6);
      });
      // two matt black stripes over the dome, the roof and the boot
      m.set(...MATT);
      for (const sx of [-1, 1]) {
        lie(sx * 0.05, sx * 0.25, k.eF(0.15) + 0.03, k.scr(0.15) - 0.1, 0.003, 10);
        patch(
          m,
          (a, b) => {
            const p = S.roof(sx * lerp(0.1, 0.42, a), b);
            return [p[0], p[1] + 0.003, p[2]];
          },
          [0, 1],
          span(0.02, 0.98, 4),
          [0, 1, 0],
        );
        lie(sx * 0.05, sx * 0.25, k.bak(0.15) + 0.06, k.eR(0.15) - 0.05, 0.003, 3);
      }
      // the mouth of the dome, facing the screen: that is where the air is
      m.set('#030304', 0, 0.2);
      patch(m, (a, v) => [a * 0.24, S.top(a * 0.24, -0.34) - 0.05 * (1 - v), -0.335 + 0.004 * v], [-1, 0, 1], [0, 1], [0, 0, 1]);
      // louvres over the back glass
      m.set(...MATT);
      for (let i = 0; i < 6; i++) {
        const h = 0.1 + i * 0.14,
          f = (a, v, l) => {
            const p = S.rear(a, h + v * 0.11);
            return [p[0], p[1] + 0.012 + 0.03 * v * l, p[2] + 0.006];
          };
        patch(m, (a, v) => f(a, v, 1), span(-0.92, 0.92, 4), [0, 1], [0, 1, 1]);
        patch(m, (a, v) => f(a, 1, v), span(-0.92, 0.92, 4), [0, 1], [0, 0, -1]);
      }
      // a duck's tail turned up on the boot's edge
      const zl = S.R.zE - 0.02,
        lip = (a, v) => {
          const x = a * (S.W(zl - 0.1) - 0.05),
            z = zl - 0.2 + 0.2 * v;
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
      // the fuel cap in the middle of the tail panel
      k.chrome();
      const zc = S.skin(5, 0.745, 0.012)[2];
      m.move(0, 0.745, zc, 0, 0);
      lathe(
        m,
        [
          [0.05, 0],
          [0.046, 0.01],
          [0, 0.012],
        ],
        12,
      );
      m.pop();
      k.plate(0.335, 0.006);
      k.plateF(0.3, S.skin(0, 0.3)[2] - 0.08);
    },
    wheels: { mag: { sp: MAG, lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // five short fat spokes of grey magnesium deep in a wide bright lip
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI + PI / 2;
        spoke(a, 0.03, 0.2, 0.07, 0.05, 0.03, X - 0.014);
      }
      if (!coarse) {
        m.set([0.62, 0.63, 0.68], 0, 1, 14);
        lathe(
          m,
          [
            [0.066, 0.034],
            [0.05, 0.05],
            [0, 0.05],
          ],
          14,
        );
      }
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BRIGHT, CHROME, CX, STACK } = t,
      WOOD = '#6a421f',
      white = [0.95, 0.95, 0.85],
      red = [1, 0.12, 0.06];
    return {
      // one wide flat brow with a bright edge, as long as the wheel is wide
      hood: { shape: t.round(0.255, 0.99, 4.5), thick: 0.02, cup: [0.02, 0.02, 0.02] },
      radio: { ...STACK, rect: [-0.08, 0.2, 0.08, 0.236], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.2, 0.15, V.DASH);
        // a lever like a pistol grip in a bright slot
        st(BRIGHT, 0.14, 0.95);
        m.box(0, 0.546, 0.06, 0.06, 0.005, 0.2, '');
        st('#050406');
        m.box(0, 0.5495, 0.06, 0.014, 0.001, 0.16, '');
        st(BRIGHT, 0.14, 0.95);
        m.bar([0, 0.546, 0.08], [0.01, 0.7, 0.03], 0.012, 6);
        st(WOOD, 0.08, 0.6);
        t.pad(m, 0.012, 0.735, 0.03, 0.03, 0.1, 0.05, 0.012);
        t.handbrake(k, -0.06, 0.545, V.DASH);
        // a long flat dash with a band of wood right across it
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.912], [-0.4, 0.914], [-0.35, 0.906], [-0.328, 0.886], [-0.322, 0.85]],
          colour: V.DASH,
        });
        t.face(k, f, V.DASH, V.DASH);
        st(WOOD, 0.08, 0.5);
        // the band stops at the hood, so that it never lies over a fitted cluster
        m.box(-0.31, 0.775, -0.33, 0.8, 0.1, 0.008, '');
        st(BRIGHT, 0.14, 0.95);
        for (const y of [0.722, 0.828]) m.box(-0.31, y, -0.327, 0.8, 0.006, 0.006, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [CHROME, 0.14, 0.9], trim: null, glow: white });
        // three round dials in the wood, a rally clock in front of the passenger, toggles under the dash
        for (const [i, x] of [-0.06, 0.02, -0.5].entries()) {
          const r = i === 2 ? 0.045 : 0.03;
          st(BRIGHT, 0.14, 0.95);
          t.turned(m, x, 0.778, -0.326, [
            [r + 0.006, 0],
            [r + 0.006, 0.008],
            [r, 0.01],
          ]);
          st('#050506', 0.05, 0.6);
          t.turned(m, x, 0.778, -0.326, [
            [r, 0.008],
            [0, 0.008],
          ]);
          st(i === 2 ? white : red, 1.2);
          m.bar([x, 0.778, -0.316], [x + r * 0.7 * Math.cos(1 + i), 0.778 + r * 0.7 * Math.sin(1 + i), -0.316], 0.003, 4);
        }
        for (let i = 0; i < 4; i++) {
          st(BRIGHT, 0.2, 0.95);
          m.bar([-0.13 + i * 0.04, 0.7, -0.32], [-0.13 + i * 0.04, 0.69, -0.298], 0.005, 5);
        }
        t.vent(k, -0.66, 0.778, 0.08, 0.05, 4, 0.2, '#3a3840', '#26252a');
        t.vent(k, 0.67, 0.778, 0.06, 0.05, 4, -0.2, '#3a3840', '#26252a');
        t.stackAt(k, STACK, () => {
          st('#0b0a0d', 0.04, 0.3);
          t.pad(m, 0, 0.16, -0.04, 0.24, 0.2, 0.08, 0.012);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.105, 0.218, 0.006, 0.016, '#b8b8c0', 0.25);
          // a slot for tapes the size of a paperback
          st('#050506', 0, 0.7);
          m.box(0, 0.12, 0.006, 0.16, 0.03, 0.004, '');
          st([0.8, 0.7, 0.4], 0.3, 0.4);
          m.box(0.03, 0.12, 0.012, 0.1, 0.022, 0.012, '');
        });
      },
      odds(k) {
        t.demist(k, 3);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.06, 0.08],
          head: 'posts',
          w: 0.54,
          // black vinyl in wide pleats that run up and down
          mark(m, st) {
            st('#07070a', 0.03);
            for (const s of [-0.1, -0.05, 0, 0.05, 0.1]) m.box(s, 0.26, -0.053, 0.005, 0.44, 0.004, '');
            st(BRIGHT, 0.2, 0.9);
            m.box(0, 0.47, -0.054, 0.05, 0.016, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.armrest(k, sx, V.DASH, 0.5, 0.71, 0.05);
        t.lockKnob(k, sx, '#b8b8c0');
        st(V.VELOUR2, 0.06);
        t.onDoor(m, sx, 0.6, 0.2, -0.3, 0.55);
        st(WOOD, 0.08, 0.5);
        t.onDoor(m, sx, 0.8, 0.03, -0.3, 0.55);
        st(BRIGHT, 0.14, 0.95);
        t.onDoor(m, sx, 0.52, 0.008, -0.3, 0.55);
        // a winder for the window
        m.bar([sx * 0.63, 0.62, -0.05], [sx * 0.62, 0.58, 0.0], 0.008, 5);
        t.speaker(k, sx, 0.46, -0.16, 0.07, [CHROME, 0.14, 0.9]);
      },
      wheel: {
        R: 0.19,
        r: 0.011,
        make(m, R, r) {
          // a big thin rim of wood, three bright spokes that hang low so the dials show over them, each cut by holes
          t.rim(m, R, r, () => [WOOD, 0.08, 0.6]);
          m.set(BRIGHT, 0.16, 0.95);
          for (const a of [198, 342, 270]) t.spoke(m, t.polar(a * RAD, 0.03), t.polar(a * RAD, R * 0.98), 0.045, 0.03, -0.03);
          for (const a of [198, 342, 270]) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.4, 0.55, 0.7], 0.009, 0.002);
          t.boss(m, 0.04, ['#0c0b0e', 0.04, 0.4]);
          m.set(red, 0.5, 0.6);
          m.box(0, -0.004, 0.012, 0.022, 0.022, 0.002, '');
        },
      },
    };
  },
};
