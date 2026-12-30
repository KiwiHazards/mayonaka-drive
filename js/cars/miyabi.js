// Ginza Miyabi GT: a long, low grand tourer with two turbos and every switch the decade could think of. Heavy and slow to
// turn, and very fast once fifth gear has it: a car for the expressways. No pillar between its side windows, a dark band of
// glass across the nose with six small lamps in it, three red lines right across the tail.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.012, 0.012, 0.016], 0, 0.95, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  GUN = [[0.12, 0.12, 0.135], 0, 0.8, 0],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'miyabi',
  /** Its place in every list. A new car takes the next number */
  no: 15,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'The dashboard talks, the seats remember you and the aerial goes up by itself. Somewhere past two hundred it stops being polite.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Ginza Miyabi GT',
    jp: '銀座 雅 GT',
    cls: 'B',
    price: 6400000,
    kw: 206,
    kg: 1560,
    grip: 1.16,
    drive: 'rwd',
    top: 282,
    drag: 0.34,
    aero: 0.2,
    brake: 1.1,
    steer: 0.9,
    slide: 0.6,
    turbo: 0.7,
    redline: 6600,
    speeds: 5,
    voice: 'six',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Export four litre V8',
    jp: '輸出仕様4リッターV8',
    price: 8200000,
    desc: 'The engine it was sold with abroad, where nobody had agreed how much power was polite. Two bigger turbos came in the same crate.',
    stats: { kw: 330, kg: 1590, grip: 1.3, top: 318, aero: 0.5, brake: 1.36, steer: 0.96, redline: 7000, speeds: 6, voice: 'vee' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 120],
    ['speed', 270],
    ['clock', 1],
    ['battle', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, L }) => [
    ev(
      4,
      'miyabi1',
      'race',
      's2',
      L(1),
      null,
      'Grand touring',
      'グランドツーリング',
      'Four Miyabi, one lap of the ring. Nobody here brakes late. Everybody here has a fifth gear.',
      ['hideo', 'gen', 'kaoru'],
      0.1,
      2800000,
      2000,
      // how strong each of them is: set so that a driver who touches a wall now and then can still come second
      { only: 'miyabi', fleet: 'miyabi', skills: { hideo: 0.78, gen: 0.8, kaoru: 0.83 } },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [5.05, 1.78, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.3, z: 0.68, half: 0.6 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 35, fd: 3.6, diffPower: 35, camberF: -1, springF: 92, springR: 90, arbF: 5 },
  /** How it rides for a passenger (js/taxi.js) */
  comfort: 90,
  soft: true,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.97,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.42, 0.78],
  /** Door mirrors (js/mirrors.js): wide and flat, body colour over black */
  mirror: { w: 0.2, h: 0.1, d: 0.12, n: 3.6, nose: [0.03, -0.014], toe: 0.1, arms: 1, thick: [0.024, 0.046], foot: -0.4 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.19, 0.07],
    rear: [0.2, 0.07],
    core: [
      [0.285, 0.034, 0, 0.32, 0.071, 0.073, 0.03],
      [0.285, 0.044, 0, 0.36, 0.071, 0.073, 0.03],
    ],
    pipe: 2.47,
    plate: [0.4, 0.068],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.17 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['品川33', 'み', '28-00'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.86,
      Wd: 1.8,
      tyre: 0.318,
      kw: 1.06,
      wx: [0.765, 0.77],
      stock: 'disc',
      shell: {
        ZF: -2.42,
        ZR: 2.42,
        rc: 0.13,
        bowF: 0.07,
        bowR: 0.04,
        sill: 0.17,
        leanF: 0.2,
        leanR: 0.1,
        flare: 0.03,
        arch: 0.352,
        axles: [-1.47, 1.34],
        hub: 0.318,
        lip: 0.034,
        roll: 0.04,
        sideLean: 0.17,
        underLean: 0.04,
        twoTone: 0.37,
        W: [
          [-2.42, 0.8],
          [-1.47, 0.852],
          [0, 0.86],
          [1.34, 0.858],
          [2.42, 0.82],
        ],
        Y: [
          [-2.42, 0.615],
          [-1.9, 0.69],
          [-1.2, 0.76],
          [-0.4, 0.806],
          [0.6, 0.83],
          [1.6, 0.856],
          [2.42, 0.84],
        ],
        C: [
          [-2.42, 0.53],
          [-1.4, 0.6],
          [0, 0.635],
          [2.42, 0.66],
        ],
        crown: [
          [-2.42, 0.008],
          [-1.3, 0.024],
          [-0.5, 0.012],
          [2.42, 0.008],
        ],
        g: G(
          { zb: [-0.42, 1.72], zt: [0.2, 1.08], bowB: 0.07, bowT: 0.035, bowBr: 0.04, bowTr: 0.018, crownM: 0.024, belly: 0.008 },
          [
            [-0.42, 0.745],
            [0.6, 0.76],
            [1.72, 0.715],
          ],
          [
            [0.2, 0.585],
            [0.65, 0.595],
            [1.08, 0.575],
          ],
          [
            [0.2, 1.262],
            [0.62, 1.282],
            [1.08, 1.268],
          ],
        ),
      },
      lo: GUN,
      door: [-0.42, 0.78],
      pillars: [],
      c: 0.7,
      ar: 0.9,
      belt: BRIGHT,
      trim: { VELOUR: '#3b1420', VELOUR2: '#5c2233', DASH: '#24151b', DASH2: '#40242e' },
      exhaust: [
        [0.3, 0.215, 2.45, 0.03],
        [0.38, 0.215, 2.45, 0.03],
      ],
      tail: { s: 0.6, y: 0.66 },
      lamps: { head: [0.6, 0.522], tail: [0.6, 0.66] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        NR = k.noseRound(-2.0),
        TR = k.tailRound(2.0),
        full = [...span(0, 1, 5), ...span(1, 2, 6).slice(1)],
        back = [...span(4, 5, 5).reverse(), ...span(3, 4, 6).reverse().slice(1)].reverse();
      both(sx => {
        // bumpers in the body's colour, smooth and deep, a bright thread along their middle
        k.hi();
        const front = [
          [0, 0.47],
          [0.05, 0.468],
          [0.07, 0.45],
          [0.074, 0.36],
          [0.064, 0.345],
        ];
        k.sweep(sx, NR, front);
        k.sweep(
          sx,
          TR,
          front.map(([d, y]) => [d, y + 0.075]),
        );
        k.chrome();
        k.sweep(sx, NR, [
          [0.0745, 0.4],
          [0.078, 0.402],
          [0.078, 0.414],
          [0.0745, 0.416],
        ]);
        k.sweep(sx, TR, [
          [0.0745, 0.475],
          [0.078, 0.477],
          [0.078, 0.489],
          [0.0745, 0.491],
        ]);
        m.set(...GUN);
        k.sweep(sx, NR, [
          [0.064, 0.345],
          [0.07, 0.33],
          [0.066, 0.23],
          [0.085, 0.185],
          [0.05, 0.165],
          [0, 0.165],
        ]);
        k.sweep(sx, TR, [
          [0.064, 0.42],
          [0.07, 0.405],
          [0.066, 0.24],
          [0.04, 0.2],
          [0, 0.2],
        ]);
        // the nose: one band of dark glass from corner to corner, three small lamps a side behind it, a white thread between
        m.set(...SMOKE);
        k.band(sx, full, 0.478, 0.568, 0.005);
        k.chrome();
        k.face(sx, full, 0.568, 0.576, 0.006);
        for (const [i, s] of [0.43, 0.56, 0.69].entries()) {
          m.set([0.3, 0.32, 0.37], 0, 1, 14);
          k.face(sx, uF(s - 0.052, s + 0.052, 1), 0.49, 0.556, 0.0065);
          m.set(LAMP, i ? 1.9 : 1.2, 0.9, 10);
          k.face(sx, uF(s - 0.044, s + 0.044, 1), 0.497, 0.549, 0.008);
          m.set(LAMP, i ? 5.4 : 2.8, 0.9, 10);
          k.face(sx, uF(s - 0.02, s + 0.02, 1), 0.509, 0.537, 0.0095);
        }
        m.set(LAMP, 0.9, 0.9, 10);
        k.face(sx, uF(0, 0.36, 3), 0.519, 0.527, 0.008);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, span(1.45, 2, 4), 0.484, 0.562, 0.0075);
        // slim lamps in the bumper and a slot of a mouth
        m.set(...DARK);
        k.sweep(sx, uF(0, 0.34, 3), [
          [0.067, 0.25],
          [0.07, 0.252],
          [0.07, 0.318],
          [0.067, 0.32],
        ]);
        m.set(LAMP, 1.5, 0.9, 10);
        k.sweep(sx, uF(0.45, 0.68, 2), [
          [0.068, 0.262],
          [0.071, 0.264],
          [0.071, 0.306],
          [0.068, 0.308],
        ]);
        // the tail: dark glass right across and round the corners, three red lines in it
        m.set(...SMOKE);
        k.band(sx, back, 0.6, 0.73, 0.005);
        k.chrome();
        k.face(sx, back, 0.73, 0.737, 0.006);
        for (const [i, y] of [0.618, 0.657, 0.696].entries()) {
          const mode = i === 1 ? 12 : 11;
          m.set(dim(RED, 0.32), 1.3, 0.6, mode);
          k.face(sx, uR(0, 0.66, 5), y, y + 0.018, 0.0075);
          m.set([RED[0], RED[1] + 0.085, RED[2] + 0.045], 2.7, 0.4, mode);
          k.face(sx, uR(0.02, 0.64, 5), y + 0.005, y + 0.013, 0.0085);
          m.set(dim(i === 1 ? AMBER : RED, i === 1 ? 0.5 : 0.32), i === 1 ? 2.4 : 1.3, 0.6, i === 1 ? 13 : 11);
          k.face(sx, span(3.5, 4, 3).reverse(), y, y + 0.018, 0.0075);
        }
        m.set([0.45, 0.45, 0.47], 0.1, 0.9);
        k.face(sx, uR(0.68, 0.76, 1), 0.618, 0.714, 0.0075);
        // a bright thread where the two colours meet, and a sill plate
        k.chrome();
        k.face(sx, uz(-1.05, 0.95), S.twoTone - 0.004, S.twoTone + 0.008, 0.005);
        k.band(sx, uz(-0.4, 0.76), 0.172, 0.19, 0.008);
        // a flush handle let into the door
        m.set(...DARK);
        const hy = S.C(0.6) + 0.05;
        k.face(sx, uz(0.52, 0.72, 2), hy - 0.02, hy + 0.02, 0.0035);
        k.chrome();
        k.face(sx, uz(0.535, 0.705, 2), hy - 0.004, hy + 0.012, 0.005);
        // a small bright crest on the pillar behind the glass
        const p = S.side(0.84, 0.45);
        k.chrome();
        m.box(sx * (p[0] + 0.004), p[1], p[2], 0.006, 0.05, 0.034, '');
        m.set([0.55, 0.42, 0.12], 0.25, 0.8, 14);
        m.box(sx * (p[0] + 0.006), p[1], p[2], 0.006, 0.034, 0.02, '');
      });
      // a long low rise down the middle of the bonnet, where the six lies
      k.hi();
      const rise = (a, v) => {
        const z = -2.05 + v * 1.45,
          w = 0.2 + 0.1 * v,
          x = a * w,
          e = Math.min(1, (1 - Math.abs(a)) * 5) * Math.min(1, v * 5);
        return [x, S.top(x, z) + 0.016 * e, z];
      };
      patch(m, rise, [-1, -0.8, -0.4, 0, 0.4, 0.8, 1], span(0, 1, 8), [0, 1, 0]);
      // a lip folded into the boot lid
      const zl = S.R.zE - 0.03,
        lip = (a, v) => {
          const x = a * (S.W(zl - 0.1) - 0.06),
            z = zl - 0.2 + 0.2 * v;
          return [x, S.top(x, z) + 0.035 * v * v, z];
        };
      patch(m, lip, span(-1, 1, 8), span(0, 1, 3), [0, 1, 0]);
      patch(
        m,
        (a, v) => {
          const q = lip(a, 1),
            x = q[0];
          return [x, q[1] - (q[1] - S.top(x, zl + 0.005)) * v, zl + 0.012 * v];
        },
        span(-1, 1, 8),
        [0, 1],
        [0, 0, 1],
      );
      // the aerial that goes up by itself, on the rear wing
      k.chrome();
      const ax = S.W(1.95) - 0.14;
      m.bar([ax, S.top(ax, 1.95), 1.95], [ax, S.top(ax, 1.95) + 0.36, 1.99], 0.006, 4);
      // fuel flap
      m.set(...CUT);
      S.line(
        m,
        1,
        [
          [1.82, 0.66],
          [1.82, 0.77],
          [1.95, 0.77],
          [1.95, 0.66],
          [1.82, 0.66],
        ],
        0.008,
      );
      k.plate(0.4, 0.068);
      k.plateF(0.285, S.F.zE - 0.095);
    },
    wheels: { disc: { sp: [[0.52, 0.53, 0.57], 0, 0.95, 14], lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // a flat bright disc cut by many thin slots, a gold cap in the middle
      const n = coarse ? 12 : 20;
      lathe(
        m,
        [
          [0.2, X + 0.008],
          [0.19, X + 0.016],
          [0.07, 0.07],
        ],
        coarse ? 12 : 28,
      );
      m.set('#060508');
      for (let i = 0; i < n; i++) spoke((i / n) * 2 * PI, 0.095, 0.182, 0.0045, 0.008, 0.0665, X + 0.0195, 0.12, 0.001);
      m.set([0.6, 0.44, 0.14], 0.1, 0.9, 14);
      lathe(
        m,
        [
          [0.07, 0.07],
          [0.06, 0.082],
          [0, 0.084],
        ],
        coarse ? 8 : 16,
      );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { CHROME, STACK } = t,
      teal = [0.1, 0.95, 0.8],
      green = [0.35, 1, 0.5],
      amber = [1, 0.6, 0.15],
      red = [0.9, 0.08, 0.06];
    return {
      // wide, flat and square: a screen, not a dial
      hood: {
        shape: t.folded([
          [-0.255, 0.835],
          [-0.255, 0.948],
          [-0.235, 0.97],
          [0.235, 0.97],
          [0.255, 0.948],
          [0.255, 0.835],
        ]),
        thick: 0.016,
      },
      radio: { ...STACK, rect: [-0.09, 0.135, 0.09, 0.17], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.22, 0.17, V.DASH);
        // a T-handle for the automatic that most of them had, in a bright gate
        st(CHROME, 0.08, 0.9);
        m.box(0.02, 0.566, 0.1, 0.07, 0.004, 0.2, '');
        t.lever(k, 0.02, 0.566, 0.06, 0.09, 0.004, CHROME, [V.DASH2, 0.06, 0.4], 0.012);
        st(V.DASH2, 0.06, 0.4);
        t.pad(m, 0.024, 0.675, 0.082, 0.085, 0.03, 0.04, 0.012);
        t.handbrake(k, -0.07, 0.565, V.DASH2);
        // a deep padded dash, a soft roll towards the seats
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.915], [-0.4, 0.918], [-0.352, 0.908], [-0.328, 0.884], [-0.322, 0.846]],
          colour: V.DASH,
        });
        t.face(k, f, V.DASH, V.DASH2);
        // a band of dark glass across the whole dash: everything it has to say, it says in light
        st('#040507', 0.02, 0.8);
        m.box(-0.2, 0.795, -0.326, 1.0, 0.07, 0.006, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.1, 0.2], trim: [CHROME, 0.14, 0.9], glow: teal });
        // a pod of keys at each side of the hood, each with its own small lamp
        for (const s of [-1, 1]) {
          const x = 0.36 + s * 0.325;
          st(V.DASH2, 0.05, 0.3);
          t.pad(m, x, 0.895, -0.3, 0.085, 0.1, 0.06, 0.012);
          for (let i = 0; i < 3; i++) {
            st('#0b0b0e', 0.05, 0.5);
            m.box(x, 0.867 + i * 0.028, -0.268, 0.06, 0.02, 0.006, '');
            st(i === 1 ? amber : green, 1.2);
            m.box(x - 0.018, 0.867 + i * 0.028, -0.264, 0.008, 0.006, 0.002, '');
          }
        }
        // in the glass: bars that rise and fall for the heater, the clock, the trip
        for (let i = 0; i < 12; i++) {
          st(i < 8 ? teal : i < 10 ? amber : red, 1.3);
          m.box(-0.14 - i * 0.017, 0.782 + i * 0.0018, -0.322, 0.011, 0.016 + i * 0.0036, 0.002, '');
        }
        st(teal, 1.4);
        for (const [x, w] of [
          [-0.42, 0.016],
          [-0.445, 0.016],
          [-0.478, 0.016],
          [-0.503, 0.016],
        ])
          m.box(x, 0.797, -0.322, w, 0.026, 0.002, '');
        for (const y of [0.79, 0.804]) m.box(-0.4615, y, -0.322, 0.004, 0.004, 0.002, '');
        st(green, 1.1);
        for (let i = 0; i < 5; i++) m.box(-0.56 - i * 0.022, 0.797, -0.322, 0.014, 0.008, 0.002, '');
        // slim vents the whole width, over the glass
        t.vent(k, -0.07, 0.868, 0.11, 0.03, 3, 0, '#4a2c36', '#2c1a20');
        t.vent(k, 0.075, 0.868, 0.11, 0.03, 3, 0, '#4a2c36', '#2c1a20');
        t.vent(k, -0.63, 0.868, 0.12, 0.03, 3, 0.2, '#4a2c36', '#2c1a20');
        t.vent(k, 0.668, 0.868, 0.064, 0.03, 3, -0.2, '#4a2c36', '#2c1a20');
        // the stack: a small screen with the map of a road on it, touch keys, the stereo with its ten sliders
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.06);
          t.pad(m, 0, 0.13, -0.05, 0.27, 0.33, 0.1, 0.014);
          st('#030405', 0.02, 0.85);
          m.box(0, 0.24, 0.006, 0.17, 0.09, 0.006, '');
          st(green, 1.1);
          m.bar([-0.07, 0.205, 0.011], [-0.02, 0.24, 0.011], 0.003, 4);
          m.bar([-0.02, 0.24, 0.011], [0.03, 0.235, 0.011], 0.003, 4);
          m.bar([0.03, 0.235, 0.011], [0.07, 0.275, 0.011], 0.003, 4);
          st(amber, 1.5);
          m.box(0.03, 0.235, 0.012, 0.008, 0.008, 0.002, '');
          st(teal, 0.9);
          for (let i = 0; i < 6; i++) m.box(-0.075 + i * 0.03, 0.185, 0.008, 0.022, 0.008, 0.004, '');
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          for (let i = 0; i < 10; i++) {
            st('#050506');
            m.box(-0.0765 + i * 0.017, 0.092, 0.006, 0.004, 0.05, 0.004, '');
            st([0.75, 0.75, 0.78], 0.3, 0.8);
            m.box(-0.0765 + i * 0.017, 0.092 + Math.sin(i * 1.3) * 0.016, 0.01, 0.01, 0.007, 0.006, '');
          }
          t.keys(k, -0.085, 0.085, 0.04, 0.008, 0.014, ['#1a1216', '#1a1216', '#1a1216', '#1a1216', '#1a1216', '#1a1216'], teal);
        });
        // a telephone between the seats, because it could have one
        st('#101014', 0.05, 0.5);
        t.pad(m, -0.04, 0.585, 0.36, 0.06, 0.03, 0.2, 0.01);
        st(green, 0.8);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.box(-0.055 + i * 0.015, 0.602, 0.32 + j * 0.016, 0.008, 0.002, 0.008, '');
      },
      odds(k) {
        t.demist(k, 4);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.085, 0.13],
          // deep velour sewn into soft squares, a button in each
          mark(m, st) {
            st('#2a0e17', 0.05);
            for (let j = 0; j < 5; j++) m.box(0, 0.06 + j * 0.1, -0.054, 0.28, 0.005, 0.004, '');
            for (const s of [-0.07, 0.07]) m.box(s, 0.26, -0.054, 0.005, 0.44, 0.004, '');
            st([0.7, 0.55, 0.3], 0.3, 0.8);
            for (let j = 0; j < 4; j++) for (const s of [-0.14, 0, 0.14]) m.box(s, 0.11 + j * 0.1, -0.056, 0.012, 0.012, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.armrest(k, sx, V.DASH2, 0.62, 0.72, 0.06);
        t.lockKnob(k, sx, '#b8b8c0');
        st(V.VELOUR, 0.1);
        t.onDoor(m, sx, 0.6, 0.2, -0.3, 0.55);
        st(CHROME, 0.14, 0.9);
        t.onDoor(m, sx, 0.82, 0.01, -0.3, 0.55);
        // window keys with lamps, on the armrest
        st('#0b0b0e', 0.05, 0.5);
        m.box(sx * 0.61, 0.752, 0.02, 0.04, 0.006, 0.12, '');
        st(teal, 1);
        for (let i = 0; i < 3; i++) m.box(sx * 0.61, 0.756, -0.02 + i * 0.04, 0.02, 0.003, 0.01, '');
        t.speaker(k, sx, 0.5, -0.14, 0.075, [CHROME, 0.14, 0.9]);
      },
      wheel: {
        R: 0.19,
        r: 0.014,
        make(m, R, r) {
          // two wide spokes straight across, a pad with keys on it that stays level in the mind if not in the hand
          t.rim(m, R, r, () => ['#1f1318', 0.03, 0.3]);
          m.set('#2a1920', 0.05, 0.3);
          for (const a of [0, 180]) t.spoke(m, t.polar(a * RAD, 0.04), t.polar(a * RAD, R * 0.97), 0.075, 0.05, -0.012);
          m.set('#1f1318', 0.05, 0.3);
          t.pad(m, 0, -0.012, 0.004, 0.17, 0.085, 0.03, 0.014);
          for (const [i, col] of [teal, teal, amber, green].entries()) {
            m.set('#0b0b0e', 0.05, 0.5);
            m.box(-0.054 + i * 0.036, -0.03, 0.022, 0.026, 0.016, 0.004, '');
            m.set(col, 1.1);
            m.box(-0.054 + i * 0.036, -0.024, 0.0245, 0.012, 0.003, 0.002, '');
          }
          m.set(CHROME, 0.3, 0.9);
          m.box(0, 0.006, 0.02, 0.05, 0.012, 0.003, '');
        },
      },
    };
  },
};
