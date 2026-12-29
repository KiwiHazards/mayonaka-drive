// Falkner 93 Turbo: a small round coupe from Germany with its engine behind the back wheels and one big turbo on it. Two round
// lamps on wings that stand higher than the bonnet, hips much wider than its shoulders, a tray of a wing with a rubber edge
// over the engine. Lift off in a bend and the heavy end comes round: the one that bites.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  RUBBER = [[0.02, 0.02, 0.024], 0, 0.25, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'falkner',
  /** Its place in every list. A new car takes the next number */
  no: 18,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'import',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'The engine hangs out behind the back wheels. Brake in a straight line, turn, then stay on the gas, whatever you see coming.',
  /** Its row in CAR_STATS (js/career.js). rearward: how much of its weight hangs behind the back wheels (js/drive.js): no other car has any */
  stats: {
    name: 'Falkner 93 Turbo',
    jp: 'ファルクナー93ターボ',
    cls: 'A',
    price: 12400000,
    kw: 235,
    kg: 1195,
    grip: 1.27,
    drive: 'rwd',
    top: 268,
    drag: 0.36,
    aero: 0.3,
    brake: 1.34,
    steer: 1.12,
    slide: 0.7,
    turbo: 0.9,
    redline: 6800,
    speeds: 5,
    voice: 'flat6',
    rearward: 1,
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Works 3.3 flat six, two turbos',
    jp: 'ワークス3.3ツインターボ',
    price: 14200000,
    desc: 'From the long-tailed car the works ran at night for twenty-four hours. Two smaller turbos, so it wakes up a second sooner.',
    stats: { kw: 345, kg: 1180, grip: 1.36, top: 312, aero: 0.6, brake: 1.44, turbo: 0.7, redline: 7800, speeds: 6, voice: 'flat6' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['slide', 1200],
    ['speed', 250],
    ['clock', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      4,
      'falkner1',
      'time',
      'p5',
      { to: { name: 'Foot of the pass', jp: '月見峠の麓', road: 'pass', s: 372 }, dist: 1972 },
      null,
      'Do not lift',
      'アクセルを戻すな',
      'Down the lower hairpins with the engine behind you. Slow before the bend, and once you have turned, keep your foot in.',
      [],
      0,
      2400000,
      1900,
      { dir: -1, only: 'falkner' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.44, 1.83, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.34, z: 0.24, half: 0.46 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 39, fd: 4.2, diffPower: 60, camberF: -1.4, camberR: -2, springF: 96, springR: 118, arbF: 5 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 112,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.97,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.6, 0.42],
  /** Door mirrors (js/mirrors.js): a round bullet on a short arm */
  mirror: { w: 0.15, h: 0.11, d: 0.13, n: 2.3, nose: [0.03, -0.01], toe: 0.1, out: 0.05, arms: 1, thick: [0.016, 0.03] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.2, 0.06],
    rear: [0.21, 0.06],
    core: [
      [0.27, 0.032, 0, 0.3, 0.062, 0.062, 0.03],
      [0.27, 0.04, 0, 0.34, 0.062, 0.062, 0.03],
    ],
    pipe: 2.24,
    plate: [0.42, 0.06],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.3 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['品川33', 'ふ', '9-30'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ clamp, lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.24,
      Wd: 1.8,
      tyre: 0.315,
      kw: 1.14,
      wx: [0.7, 0.765],
      stock: 'leaf',
      shell: {
        ZF: -2.1,
        ZR: 2.1,
        rc: 0.4,
        bowF: 0.15,
        bowR: 0.13,
        sill: 0.16,
        leanF: 0.3,
        leanR: 0.24,
        flare: 0.026,
        arch: 0.358,
        axles: [-1.16, 1.12],
        hub: 0.315,
        lip: 0.06,
        roll: 0.085,
        soft: 3e-3,
        sideLean: 0.26,
        underLean: 0.1,
        twoTone: 0.19,
        // shoulders of a small car, hips of a big one
        W: [
          [-2.1, 0.75],
          [-1.5, 0.8],
          [-1.16, 0.815],
          [-0.3, 0.795],
          [0.3, 0.815],
          [1.12, 0.9],
          [1.6, 0.89],
          [2.1, 0.82],
        ],
        Y: [
          [-2.1, 0.635],
          [-1.7, 0.715],
          [-1.16, 0.765],
          [-0.6, 0.785],
          [0.2, 0.8],
          [1.0, 0.85],
          [1.5, 0.81],
          [2.1, 0.67],
        ],
        C: [
          [-2.1, 0.46],
          [0, 0.53],
          [2.1, 0.56],
        ],
        crown: [
          [-2.1, 0.02],
          [-0.7, 0.02],
          [1.4, 0.03],
          [2.1, 0.05],
        ],
        // over the bumper the middle of the nose leans far back: the bonnet comes down between the wings to meet it
        inset(z, y, nx) {
          const d = Shell.prototype.inset.call(this, z, y, nx),
            w = clamp(1 - nx / 0.5, 0, 1);
          return z < 0 && y > 0.41 ? d + w * w * 1.25 * (y - 0.41) : d;
        },
        // the bonnet lies low between two wings, each a tube that ends in a lamp
        bulge: (x, z) => {
          const s = t => {
            t = clamp(t, 0, 1);
            return t * t * (3 - 2 * t);
          };
          return -0.078 * s((0.46 - Math.abs(x)) / 0.15) * s((-0.72 - z) / 0.36);
        },
        g: G(
          {
            zb: [-0.74, 1.88],
            zt: [-0.12, 0.52],
            crownF: 0.036,
            crownM: 0.06,
            crownR: 0.05,
            belly: 0.03,
            bellyR: 0.05,
            bowB: 0.15,
            bowT: 0.1,
            bowBr: 0.16,
            bowTr: 0.1,
          },
          [
            [-0.74, 0.655],
            [0, 0.7],
            [0.6, 0.685],
            [1.88, 0.5],
          ],
          [
            [-0.12, 0.5],
            [0.2, 0.515],
            [0.52, 0.47],
          ],
          [
            [-0.12, 1.265],
            [0.2, 1.29],
            [0.52, 1.262],
          ],
        ),
      },
      door: [-0.6, 0.42],
      pillars: [],
      c: 0.6,
      ar: 0.9,
      belt: BRIGHT,
      trim: { VELOUR: '#1b1a20', VELOUR2: '#8c2a22', DASH: '#17161b', DASH2: '#26252c' },
      exhaust: [[0.5, 0.215, 2.14, 0.045]],
      rear: 'hatch',
      fit: { pa: [0.965, 0.022, 0.03] },
      tail: { s: 0.6, y: 0.47 },
      lamps: { head: [0.58, 0.495], tail: [0.6, 0.555] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        NR = k.noseRound(-1.56),
        TR = k.tailRound(1.52),
        N = coarse ? 16 : 22,
        back = [...span(4, 5, 5).reverse(), ...span(3, 4, 6).reverse().slice(1)].reverse();
      both(sx => {
        // the face: one big round lamp in the end of each wing, in a bright ring
        const eye = (r, off, o) => k.oval(sx, q => S.uF(q), 0.575, 0.495, r, r, off, { n: N, ...o });
        k.chrome();
        eye(0.094, 0.012, { t0: 0.84 });
        m.set(LAMP, 1.8, 0.9, 10);
        eye(0.08, 0.01, { dome: 0.012 });
        m.set(LAMP, 5.6, 0.9, 10);
        eye(0.036, 0.024);
        // deep bumpers in the body's colour with a black pad along them, black bellows where they meet the wings
        k.hi();
        const bumper = [
          [0, 0.405],
          [0.045, 0.4],
          [0.062, 0.38],
          [0.066, 0.3],
          [0.05, 0.28],
          [0, 0.275],
        ];
        k.sweep(sx, NR, bumper);
        k.sweep(
          sx,
          TR,
          bumper.map(([d, y]) => [d, y + 0.035]),
        );
        m.set(...RUBBER);
        k.sweep(sx, NR, [
          [0.0655, 0.33],
          [0.074, 0.333],
          [0.074, 0.357],
          [0.0655, 0.36],
        ]);
        k.sweep(sx, TR, [
          [0.0655, 0.365],
          [0.074, 0.368],
          [0.074, 0.392],
          [0.0655, 0.395],
        ]);
        k.band(sx, uz(-1.56, -1.52, 1), 0.285, 0.4, 0.012);
        k.band(sx, uz(1.48, 1.52, 1), 0.32, 0.435, 0.012);
        // in the front bumper: a long amber lamp at each end, a round driving lamp further in, a low mouth under it all
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.sweep(sx, uF(0.5, 0.78, 3), [
          [0.0665, 0.308],
          [0.07, 0.31],
          [0.07, 0.326],
          [0.0665, 0.328],
        ]);
        m.set(...DARK);
        k.band(sx, uF(0, 0.5, 4), 0.185, 0.255, 0.004);
        const fog = (r, off, o) => k.oval(sx, q => S.uF(q), 0.3, 0.222, r, r, off, { n: 14, ...o });
        k.chrome();
        fog(0.04, 0.008, { t0: 0.8 });
        m.set([1, 0.86, 0.5], 1.6, 0.9, 10);
        fog(0.033, 0.007);
        k.blk();
        k.sweep(sx, NR, [
          [0, 0.165],
          [0.02, 0.165],
          [0.03, 0.175],
          [0.01, 0.2],
        ]);
        // the tail: one red band from side to side, the lamps in its ends, the maker's name in the dark middle
        m.set(...DARK);
        k.band(sx, back, 0.495, 0.615, 0.005);
        m.set(dim(RED, 0.2), 0.5, 0.9, 11);
        k.face(sx, uR(0, 0.36, 4), 0.508, 0.602, 0.0075);
        k.cell(sx, uR(0.37, 0.56, 3), 0.508, 0.602, RED, 1.3, 11, 0.008);
        k.cell(sx, uR(0.57, 0.7, 2), 0.508, 0.602, RED, 1.2, 12, 0.008);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uR(0.71, 0.86, 4), 0.508, 0.602, 0.008);
        // a black sill, a bright thread on it, a stone guard on the hip ahead of the back wheel
        m.set(...RUBBER);
        k.band(sx, uz(-0.78, 0.74), 0.165, 0.2, 0.01);
        k.face(sx, uz(0.62, 0.745, 3), 0.21, 0.44, 0.004);
        // a black strip along the door
        k.face(sx, uz(-0.86, 0.6, 5), 0.4, 0.425, 0.004);
        // the script on the hip
        m.set([0.5, 0.5, 0.52], 0.1, 0.9, 14);
        k.face(sx, uz(1.55, 1.82, 2), 0.6, 0.625, 0.004);
      });
      // a grille across the bonnet's foot, where the cabin breathes
      m.set('#040405', 0, 0.3);
      for (let i = 0; i < 2; i++)
        patch(
          m,
          (a, b) => {
            const x = a * 0.36,
              z = k.scr(x) - 0.2 + i * 0.04 + b * 0.022;
            return [x, S.top(x, z) + 0.002, z];
          },
          span(-1, 1, 4),
          [0, 1],
          [0, 1, 0],
        );
      // the engine's lid: the lower half of the slope behind the glass, in the body's colour, a grille let into it
      const lid = (a, h, up = 0.006) => {
        const p = S.rear(a * 0.9, h);
        return [p[0], p[1] + up, p[2] + up * 0.5];
      };
      k.hi();
      patch(m, (a, h) => lid(a, h), span(-1, 1, 8), span(0, 0.46, 4), [0, 1, 0.5], { full: true });
      m.set('#040405', 0, 0.3);
      for (let i = 0; i < 4; i++) patch(m, (a, h) => lid(a * 0.5, h, 0.009), [-1, 0, 1], [0.3 + i * 0.035, 0.32 + i * 0.035], [0, 1, 0.5]);
      // the whale tail: a tray standing over the engine, its edge turned up, black rubber all round it
      const lead = S.rear(0, 0.13),
        z0 = lead[2],
        z1 = S.ZR + 0.03,
        zf = S.ZR - 0.15,
        wide = v => lerp(0.56, 0.71, Math.min(1, v * 1.7)),
        T = (a, v) => [
          a * wide(v),
          lead[1] + 0.012 + 0.035 * v + (0.04 * Math.max(0, v - 0.75)) / 0.25 - 0.02 * a * a * (1 - v),
          lerp(z0, z1, v),
        ],
        // where a point of its edge would stand on the body under it
        foot = p => {
          const x = p[0] * 0.96,
            z = Math.min(p[2], zf);
          return [x, Math.min(p[1], S.top(x, z)) - 0.01, z];
        },
        down = (p, d) => {
          const q = foot(p);
          return [lerp(p[0], q[0], d), lerp(p[1], q[1], d), lerp(p[2], q[2], d)];
        },
        A = span(-1, 1, 8),
        V = [0, 0.2, 0.45, 0.7, 0.86, 1];
      k.hi();
      patch(m, T, A, V, [0, 1, 0], { full: true });
      both(sx => patch(m, (v, d) => down(T(sx, v), d), V, [0, 1], [sx, 0, 0], { full: true }));
      patch(m, (a, d) => down(T(a, 1), d), A, [0, 1], [0, -0.4, 1], { full: true });
      m.set(...RUBBER);
      m.tube(
        [
          ...V.map(v => T(-1, v)),
          ...A.slice(1).map(a => T(a, 1)),
          ...V.slice(0, -1)
            .reverse()
            .map(v => T(1, v)),
        ].map(p => [p[0], p[1] + 0.004, p[2]]),
        0.02,
        5,
      );
      k.plate(0.42, 0.06);
      k.plateF(0.34, S.skin(0, 0.34)[2] - 0.075);
    },
    wheels: { leaf: { sp: [[0.03, 0.03, 0.036], 0.02, 0.6, 0], lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // five broad black leaves that widen to a bright rim
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI + PI / 2;
        spoke(a, 0.03, 0.196, 0.05, 0.105, 0.06, X + 0.004, 0, 0.02);
      }
      m.set([0.62, 0.63, 0.68], 0, 1, 14);
      lathe(
        m,
        [
          [0.2, X + 0.012],
          [0.186, X + 0.02],
          [0.18, X + 0.008],
        ],
        coarse ? 14 : 28,
      );
      if (!coarse)
        lathe(
          m,
          [
            [0.062, 0.062],
            [0.05, 0.07],
            [0, 0.07],
          ],
          14,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BRIGHT, CHROME, CX, STACK } = t,
      green = [0.45, 1, 0.5],
      red = [1, 0.12, 0.06];
    return {
      // five dials in a row under one low brow, the big one in the middle
      hood: {
        shape: t.round(0.252, 0.968, 3.2, x => 0.03 * Math.exp(-((x / 0.14) ** 2))),
        thick: 0.014,
      },
      radio: { ...STACK, rect: [-0.075, 0.19, 0.075, 0.226], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // no console to speak of: a tunnel, a long lever growing out of the floor, a handbrake and two small levers for the heater
        t.console_(k, 0.13, 0.1, V.DASH);
        st('#0c0b0e', 0.03, 0.2);
        m.cyl(0, 0.5, 0.0, 0.05, 0.03, 0.05, 8);
        t.lever(k, 0, 0.5, 0.0, 0.2, 0.01, '#0c0b0e', ['#0c0b0e', 0.03, 0.6], 0.024);
        t.handbrake(k, -0.02, 0.495, '#0c0b0e');
        st(red, 0.3, 0.5);
        for (const x of [-0.05, 0.035]) m.bar([x, 0.49, 0.26], [x, 0.53, 0.3], 0.008, 5);
        // a flat upright dash, a soft roll along its top and its bottom, a band of black between
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.91], [-0.4, 0.912], [-0.345, 0.9], [-0.326, 0.872], [-0.322, 0.84]],
          colour: V.DASH,
        });
        t.face(k, f, '#0b0a0d', V.DASH2);
        st(V.DASH2, 0.04, 0.3);
        t.pad(m, -0.2, 0.66, -0.315, 1.02, 0.05, 0.06, 0.02);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.08, 0.3], trim: null, glow: green });
        // the key is on the far side of the wheel, where the other hand can reach it while this one finds first gear
        st(BRIGHT, 0.2, 0.95);
        t.turned(m, CX + 0.3, 0.8, -0.325, [
          [0.02, 0],
          [0.02, 0.012],
          [0, 0.014],
        ]);
        st('#0c0b0e', 0.03, 0.4);
        m.box(CX + 0.3, 0.8, -0.3, 0.008, 0.03, 0.03, '');
        // in front of the passenger: a lid, a clock, the car's name in bright letters
        st(V.DASH2, 0.04, 0.3);
        t.pad(m, -0.42, 0.775, -0.325, 0.4, 0.11, 0.02, 0.01);
        st(BRIGHT, 0.2, 0.95);
        m.box(-0.42, 0.716, -0.312, 0.05, 0.008, 0.006, '');
        m.box(-0.32, 0.8, -0.312, 0.12, 0.012, 0.003, '');
        t.eyeVent(k, -0.655, 0.86, 0.026, '#26252c');
        t.eyeVent(k, 0.68, 0.86, 0.026, '#26252c');
        t.vent(k, -0.02, 0.868, 0.2, 0.026, 3, 0, '#2c2b33', '#1c1b20');
        t.stackAt(k, STACK, () => {
          st('#0b0a0d', 0.04, 0.3);
          t.pad(m, 0, 0.17, -0.04, 0.24, 0.17, 0.08, 0.012);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.1, 0.208, 0.006, 0.014, '#b8b8c0', 0.25);
          t.keys(k, -0.07, 0.07, 0.15, 0.008, 0.014, ['#17161b', '#17161b', '#17161b', '#17161b', '#17161b'], green);
        });
      },
      odds(k) {
        t.demist(k, 3);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: '#22212a',
          bolster: [0.085, 0.16],
          head: 'tall',
          w: 0.47,
          // a red and green check on black cloth
          mark(m, st) {
            st('#8c2a22', 0.1);
            for (let j = 0; j < 6; j++) m.box(0, 0.06 + j * 0.08, -0.053, 0.27, 0.012, 0.004, '');
            for (const s of [-0.09, 0, 0.09]) m.box(s, 0.26, -0.053, 0.012, 0.44, 0.004, '');
            st('#2c6a44', 0.08);
            for (let j = 0; j < 6; j++) m.box(0, 0.1 + j * 0.08, -0.054, 0.27, 0.004, 0.004, '');
            for (const s of [-0.045, 0.045]) m.box(s, 0.26, -0.054, 0.004, 0.44, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx, '#b8b8c0');
        st(V.DASH2, 0.06);
        t.onDoor(m, sx, 0.6, 0.22, -0.3, 0.55);
        // a strap for a door handle, as the light ones had, and a deep pocket with a lid
        st(V.VELOUR2, 0.2, 0.4);
        m.box(sx * 0.63, 0.74, 0.1, 0.008, 0.026, 0.2, '');
        st('#0b0a0d', 0.03, 0.3);
        t.onDoor(m, sx, 0.5, 0.012, -0.28, 0.5);
        t.armrest(k, sx, V.DASH, 0.34, 0.7, 0.04);
        t.speaker(k, sx, 0.52, -0.16, 0.06, [CHROME, 0.14, 0.9]);
      },
      wheel: {
        R: 0.183,
        r: 0.013,
        make(m, R, r) {
          // four spokes in a flat X and a soft pad the size of a hand
          t.rim(m, R, r, () => ['#0e0d11', 0.03, 0.3]);
          m.set('#17161b', 0.04, 0.3);
          for (const a of [28, 152, 208, 332]) t.spoke(m, t.polar(a * RAD, 0.04), t.polar(a * RAD, R * 0.98), 0.05, 0.034, -0.02);
          t.pad(m, 0, 0, -0.008, 0.16, 0.1, 0.04, 0.02);
          m.set(BRIGHT, 0.2, 0.95);
          m.box(0, 0.006, 0.0135, 0.036, 0.022, 0.002, '');
        },
      },
    };
  },
};
