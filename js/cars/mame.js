// Hoshi Mame Sport: a kei sports car, 3.2 m long and 1.35 m wide, with three cylinders behind the seats and doors that take a piece
// of the roof with them when they open upward. Everything on it is a bean: the lamps, the scoop in the flank, the holes in the
// wheels. The smallest hull in the game: it goes through gaps nobody else fits.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  MATT = [[0.03, 0.03, 0.034], 0, 0.25, 0],
  SILVER = [[0.6, 0.61, 0.66], 0, 1, 14],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'mame',
  /** Its place in every list. A new car takes the next number */
  no: 22,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'You do not get into it. You put it on. The doors go up, so it opens in any gap it can drive through, and it drives through most.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hoshi Mame Sport',
    jp: '星マメ スポーツ',
    cls: 'D',
    price: 620000,
    kw: 58,
    kg: 690,
    grip: 1.14,
    drive: 'rwd',
    top: 174,
    drag: 0.33,
    aero: 0,
    brake: 1.1,
    steer: 1.25,
    slide: 0.6,
    turbo: 0.4,
    redline: 9000,
    speeds: 5,
    voice: 'kei',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Works 800 triple, twin cam, turbo',
    jp: 'ワークス800ツインカムターボ',
    price: 3900000,
    desc: 'Hoshi built it for a one-make series that the insurers stopped after two rounds. It does not fit. It was made to fit.',
    stats: {
      kw: 126,
      kg: 665,
      grip: 1.28,
      top: 252,
      aero: 0.3,
      brake: 1.25,
      slide: 0.7,
      turbo: 0.5,
      redline: 9800,
      speeds: 6,
      voice: 'triple',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 40],
    ['chain', 5000],
    ['limit', 2],
    ['clock', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      2,
      'mame1',
      'time',
      'c4',
      { to: { name: 'Kuramaebashi-dori', jp: '蔵前橋通り', road: 'kuramae', s: 360 }, dist: 1000 },
      null,
      'Between the mirrors',
      'すり抜け上手',
      'Across the centre in the evening rush, in a car narrower than a taxi door. Every queue has a gap. Most of them are yours alone.',
      [],
      0.5,
      700000,
      700,
      { only: 'mame' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.23, 1.36, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.18, z: 0.2, half: 0.46 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 42, fd: 4.7, diffPower: 35, camberF: -1.4, camberR: -1.2, springF: 104, springR: 108, presF: 1.8, presR: 2 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 112,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.8,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.6, 0.3],
  /** Door mirrors (js/mirrors.js): a bean on a short stalk */
  mirror: { w: 0.14, h: 0.095, d: 0.1, n: 2.6, nose: [0.026, -0.01], toe: 0.1, out: 0.03, arms: 1, thick: [0.014, 0.03] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.17, 0.05],
    rear: [0.19, 0.05],
    core: [
      [0.225, 0.026, 0, 0.2, 0.05, 0.05, 0.03],
      [0.225, 0.032, 0, 0.23, 0.05, 0.05, 0.03],
    ],
    pipe: 1.565,
    lz: -0.2,
    seat: 0.5,
    plate: [0.4, 0.05, 0.28],
    small: true,
    mid: true,
    deck: { scoop: [1.0, 0.44, 0.13, 0.075], slats: [0.47, 1.26, 0.1, 0.3] },
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.16 },
  /** The number plate: area, kana, number, ground, letters. A kei car's is yellow */
  tag: ['品川40', 'ま', '3-10', '#f2c81e', '#17130a'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 3.04,
      Wd: 1.33,
      tyre: 0.262,
      kw: 0.8,
      wx: [0.56, 0.57],
      stock: 'bean',
      shell: {
        ZF: -1.515,
        ZR: 1.51,
        rc: 0.2,
        bowF: 0.1,
        bowR: 0.06,
        sill: 0.15,
        leanF: 0.2,
        leanR: 0.14,
        flare: 0.022,
        arch: 0.298,
        axles: [-0.99, 1.02],
        hub: 0.262,
        lip: 0.035,
        roll: 0.05,
        soft: 2e-3,
        sideLean: 0.2,
        underLean: 0.06,
        twoTone: 0.33,
        W: [
          [-1.52, 0.6],
          [-0.99, 0.65],
          [0, 0.657],
          [1.02, 0.665],
          [1.52, 0.63],
        ],
        // a short nose that falls away, a deck that stays high to the tail
        Y: [
          [-1.6, 0.545],
          [-1.25, 0.6],
          [-0.8, 0.645],
          [-0.3, 0.69],
          [0.5, 0.74],
          [1.1, 0.765],
          [1.6, 0.745],
        ],
        C: [
          [-1.6, 0.42],
          [0, 0.49],
          [1.6, 0.54],
        ],
        crown: [
          [-1.6, 0.03],
          [-0.8, 0.022],
          [0.8, 0.012],
          [1.6, 0.016],
        ],
        g: G(
          {
            zb: [-0.76, 0.94],
            zt: [-0.2, 0.66],
            crownF: 0.03,
            crownM: 0.045,
            crownR: 0.03,
            belly: 0.02,
            bowB: 0.14,
            bowT: 0.07,
            bowBr: 0.05,
            bowTr: 0.04,
          },
          [
            [-0.76, 0.555],
            [0, 0.59],
            [0.5, 0.585],
            [0.94, 0.555],
          ],
          [
            [-0.2, 0.43],
            [0.2, 0.445],
            [0.66, 0.42],
          ],
          [
            [-0.2, 1.118],
            [0.15, 1.145],
            [0.66, 1.118],
          ],
        ),
      },
      lo: [[0.05, 0.05, 0.058], 0, 0.4, 0],
      door: [-0.6, 0.3],
      pillars: [],
      c: 0.62,
      ar: 0.88,
      belt: BLACK,
      trim: { VELOUR: '#1c1b21', VELOUR2: '#c23a2e', DASH: '#1a191e', DASH2: '#2c2b33' },
      exhaust: [[0.16, 0.2, 1.53, 0.034]],
      rear: 'hatch',
      fit: { pa: [0.965, 0.022, 0.03] },
      tail: { s: 0.46, y: 0.6 },
      lamps: { head: [0.36, 0.47], tail: [0.46, 0.6] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        NR = k.noseRound(-1.12),
        TR = k.tailRound(1.16),
        N = coarse ? 14 : 22,
        /** A flat piece lying on the bonnet or the deck between two lines across the car */
        lie = (sx, x0, x1, z0, z1, dy, n = 2) =>
          patch(
            m,
            (a, b) => {
              const x = sx * lerp(x0, x1, a),
                z = lerp(z0, z1, b);
              return [x, S.top(x, z) + dy, z];
            },
            [0, 1],
            span(0, 1, n),
            [0, 1, 0],
          );
      both(sx => {
        // the face: one bean a side, lying a little on its outer end, bright rim, a hot kernel
        const bean = (rx, ry, off, o) => k.oval(sx, q => S.uF(q), 0.36, 0.468, rx, ry, off, { n: N, e: 2.4, slant: 0.2 * rx, ...o });
        m.set(...DARK);
        bean(0.132, 0.076, 0.006);
        k.chrome();
        bean(0.118, 0.064, 0.01, { t0: 0.84 });
        m.set(LAMP, 1.7, 0.9, 10);
        bean(0.102, 0.053, 0.009, { dome: 0.012 });
        m.set(LAMP, 5.4, 0.9, 10);
        bean(0.046, 0.024, 0.022);
        // under each: a small amber bean in the bumper, and a smile of a mouth between them
        const pip = (s, y, rx, ry, off, o) => k.oval(sx, q => S.uF(q), s, y, rx, ry, off, { n: 12, e: 2.4, ...o });
        m.set(dim(AMBER, 0.6), 2.5, 0.9, 13);
        pip(0.5, 0.33, 0.06, 0.026, 0.056);
        // bumpers in the body's colour, soft, with a black pad
        k.hi();
        const bumper = [
          [0, 0.39],
          [0.035, 0.385],
          [0.05, 0.365],
          [0.052, 0.27],
          [0.04, 0.25],
          [0, 0.245],
        ];
        k.sweep(sx, NR, bumper);
        k.sweep(
          sx,
          TR,
          bumper.map(([d, y]) => [d, y + 0.045]),
        );
        m.set(...MATT);
        k.band(sx, uF(0, 0.3, 4), 0.268, 0.335, 0.054);
        m.set('#26252d', 0, 0.5);
        for (const y of [0.285, 0.31]) k.band(sx, uF(0, 0.28, 3), y, y + 0.007, 0.059, { caps: false });
        k.blk();
        k.sweep(sx, NR, [
          [0, 0.16],
          [0.03, 0.16],
          [0.04, 0.17],
          [0.012, 0.2],
        ]);
        // the tail: a black band from side to side, two beans in each end of it, red outside, amber inside
        m.set(...DARK);
        k.band(sx, [...span(5, 4, 4), ...uR(S.R.xc, 0.66, 4).reverse().slice(1)].reverse(), 0.535, 0.665, 0.005);
        const tail = (s, rx, ry, off, o) => k.oval(sx, q => S.uR(q), s, 0.6, rx, ry, off, { n: 14, e: 2.4, ...o });
        m.set(dim(RED, 0.3), 1.3, 0.6, 11);
        tail(0.47, 0.085, 0.05, 0.009);
        m.set([RED[0], RED[1] + 0.085, RED[2] + 0.045], 2.8, 0.4, 12);
        tail(0.47, 0.062, 0.036, 0.012);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        tail(0.3, 0.05, 0.036, 0.009);
        m.set([0.5, 0.5, 0.52], 0.1, 0.9, 14);
        k.face(sx, uR(0.02, 0.2, 2), 0.59, 0.612, 0.008);
        // the sill, and the scoop that feeds the engine: a bean let into the flank ahead of the back wheel
        m.set(...MATT);
        k.band(sx, uz(-0.72, 0.74), 0.15, 0.19, 0.012);
        m.set('#030304', 0, 0.2);
        const scoop = (rz, ry, off) =>
          patch(
            m,
            (a, t) => {
              const cs = Math.cos(a),
                sn = Math.sin(a),
                h = t / Math.pow(Math.abs(cs) ** 2.6 + Math.abs(sn) ** 2.6, 1 / 2.6),
                p = S.skin(S.uz(0.5 + cs * h * rz), 0.47 + sn * h * ry + 0.12 * cs * h * rz, off);
              return [sx * p[0], p[1], p[2]];
            },
            span(0, 2 * PI, N),
            [1, 0.5, 0.02],
            [sx, 0, 0],
          );
        scoop(0.17, 0.075, 0.004);
        k.hi();
        for (let i = 0; i < 2; i++)
          k.band(sx, uz(0.4 + i * 0.1, 0.42 + i * 0.1, 1), 0.415 + i * 0.012, 0.53 + i * 0.012, 0.012, { caps: false });
        // the doors go up: their cut runs over the roof to a spine down the middle, and the hinge shows as a dark pad on it
        m.set(...CUT);
        for (const h of [0.1, 0.9]) {
          const pts = span(0.14, 0.97, 6).map(a => S.roof(sx * a, h));
          for (let i = 0; i + 1 < pts.length; i++)
            m.bar([pts[i][0], pts[i][1] + 0.003, pts[i][2]], [pts[i + 1][0], pts[i + 1][1] + 0.003, pts[i + 1][2]], 0.009, 3);
        }
        {
          const a = S.roof(sx * 0.14, 0.1),
            b = S.roof(sx * 0.14, 0.9);
          m.bar([a[0], a[1] + 0.003, a[2]], [b[0], b[1] + 0.003, b[2]], 0.009, 3);
          m.set(...MATT);
          for (const h of [0.3, 0.7]) {
            const p = S.roof(sx * 0.14, h);
            m.box(p[0], p[1] + 0.004, p[2], 0.05, 0.008, 0.07, '');
          }
        }
        // the engine breathes out through two rows of slots in the deck
        m.set('#040405', 0, 0.3);
        for (let i = 0; i < 5; i++) lie(sx, 0.08, 0.4, 1.06 + i * 0.075, 1.1 + i * 0.075, 0.003);
        // a vent in the front lid
        lie(sx, 0.06, 0.26, -1.16, -1.11, 0.003);
      });
      // a small lip turned up along the tail
      k.hi();
      const E = [
          [-0.08, 0.001],
          [-0.02, 0.03],
          [-0.004, 0.028],
          [0, -0.005],
        ],
        W = S.xi(1.33) * 0.96;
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
      k.plate(0.4, 0.05, 0.28);
      k.plateF(0.3, S.skin(0, 0.3)[2] - 0.06);
    },
    wheels: { bean: { sp: SILVER, lip: SILVER } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { q, spoke, coarse, X }) {
      // a bright dish with four bean-shaped holes
      const DISH = [
          [0.2, 0.012],
          [0.14, 0.03],
          [0.05, 0.036],
        ],
        dish = r => (r > 0.14 ? 0.03 - (0.018 * (r - 0.14)) / 0.06 : 0.036 - (0.006 * (r - 0.05)) / 0.09);
      lathe(
        m,
        DISH.map(([r, x]) => [r, X + x]),
        coarse ? 14 : 28,
      );
      m.set('#050408');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 2 * PI + PI / 4;
        patch(m, (t, r) => q(r, a + t, X + dish(r) + 0.003), span(-0.52, 0.52, coarse ? 3 : 6), [0.085, 0.14, 0.175], [1, 0, 0]);
      }
      m.set(...SILVER);
      if (!coarse) for (let i = 0; i < 4; i++) spoke((i / 4) * 2 * PI, 0.05, 0.19, 0.012, 0.012, X + 0.038, X + 0.016, 0, 0.004);
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BRIGHT, CHROME, CX, STACK } = t,
      red = [1, 0.14, 0.08],
      white = '#e8e4da';
    return {
      // three round dials in three cans standing free on the dashboard, the middle one tallest: a motorcycle's
      hood: {
        shape: t.round(
          0.245,
          0.998,
          3,
          x => 0.02 * Math.exp(-((x / 0.09) ** 2)) - 0.014 * Math.exp(-(((Math.abs(x) - 0.125) / 0.025) ** 2)),
        ),
        thick: 0.012,
        cup: [0.02, 0.035, 0.03],
      },
      radio: { ...STACK, rect: [-0.07, 0.15, 0.07, 0.186], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // a high sill either side and a narrow tunnel: you sit in a bathtub
        t.console_(k, 0.12, 0.13, V.DASH);
        t.lever(k, 0, 0.52, 0.03, 0.12, 0.004, CHROME, [white, 0.1, 0.6], 0.022);
        t.handbrake(k, -0.03, 0.52, '#0c0b0e');
        // a round roll of a dashboard, red along its foot
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.905], [-0.41, 0.91], [-0.355, 0.895], [-0.335, 0.865], [-0.33, 0.83]],
          colour: V.DASH,
        });
        t.face(k, f, V.DASH, V.DASH2);
        st(red, 0.35, 0.4);
        t.edge(k, f, -0.71, 0.71, 5.4, 0.004, [0, 0.002, 0.004], 8, 4);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [white, 0.1, 0.4], trim: null, glow: [1, 0.5, 0.2] });
        // a grab handle for the passenger, who needs one
        st(CHROME, 0.14, 0.9);
        m.bar([-0.52, 0.8, -0.3], [-0.3, 0.8, -0.3], 0.01, 6);
        for (const x of [-0.52, -0.3]) m.bar([x, 0.8, -0.3], [x, 0.8, -0.33], 0.01, 6);
        st(V.DASH2, 0.04, 0.3);
        t.pad(m, -0.41, 0.72, -0.325, 0.34, 0.07, 0.02, 0.01);
        t.eyeVent(k, -0.64, 0.86, 0.03, white);
        t.eyeVent(k, 0.66, 0.86, 0.03, white);
        t.eyeVent(k, -0.14, 0.86, 0.03, white);
        t.stackAt(k, STACK, () => {
          st('#0b0a0d', 0.04, 0.3);
          t.pad(m, 0, 0.13, -0.04, 0.22, 0.16, 0.08, 0.012);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          // three round heater knobs in a row, white
          for (const s of [-1, 0, 1]) t.knob(k, s * 0.062, 0.098, 0.006, 0.02, white, 0.2);
        });
      },
      odds(k) {
        t.demist(k, 2);
        // a paper bag of roasted beans on the passenger's side of the shelf
        const { m, st } = k;
        st('#b89a6a', 0.08, 0.2);
        t.pad(m, -0.44, 0.93, -0.5, 0.09, 0.07, 0.06, 0.012);
        st(red, 0.2, 0.3);
        m.box(-0.44, 0.94, -0.468, 0.05, 0.02, 0.002, '');
      },
      seat(k, x) {
        const { V } = k;
        // the bulkhead is right behind it: more upright than other seats, and a hand further forward
        k.m.move(0, 0.5, 0.68, 0, -0.14);
        k.m.move(0, -0.5, -0.72);
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.09, 0.18],
          head: 'posts',
          w: 0.44,
          // red cloth with a white stripe off centre
          mark(m, st) {
            st(white, 0.14);
            m.box(0.06, 0.26, -0.053, 0.03, 0.46, 0.004, '');
            m.box(0.1, 0.26, -0.053, 0.008, 0.46, 0.004, '');
          },
        });
        k.m.pop();
        k.m.pop();
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx, white);
        // the door is mostly glass: a thin card with a strap to pull it down by
        st(V.VELOUR2, 0.1);
        t.onDoor(m, sx, 0.62, 0.16, -0.3, 0.5);
        st(white, 0.2, 0.4);
        m.box(sx * 0.63, 0.8, 0.05, 0.01, 0.012, 0.18, '');
        t.armrest(k, sx, V.DASH, 0.3, 0.7, 0.035);
      },
      wheel: {
        R: 0.183,
        r: 0.014,
        make(m, R, r) {
          // small and thick, three flat spokes with a slot in each, a red mark at the top
          t.rim(m, R, r, () => ['#111014', 0.03, 0.3]);
          t.band(m, R, r, 86 * RAD, 94 * RAD, [red, 0.6, 0.5]);
          m.set(BRIGHT, 0.16, 0.95);
          for (const a of [0, 180, 270]) t.spoke(m, t.polar(a * RAD, 0.03), t.polar(a * RAD, R * 0.97), 0.04, 0.028, -0.012);
          m.set('#050406', 0, 0.5);
          for (const a of [0, 180, 270]) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.5, 0.68], 0.008, 0.002);
          t.boss(m, 0.04, ['#111014', 0.04, 0.4]);
        },
      },
    };
  },
};
