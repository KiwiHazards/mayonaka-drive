// Hayama Kamome: a two-seat roadster with the roof down, rear drive. The first open car: the driver and the cabin are in plain sight.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  BRIGHT = [[0.42, 0.43, 0.47], 0, 0.95, 14],
  HOOD = ['#0e0d12', 0, 0.22, 0],
  dim = (c, k) => c.map(v => v * k);
/** Where the cockpit ends and the cover of the folded roof begins, behind the seats */
const COVER = 0.175;
export default {
  id: 'kamome',
  /** Its place in every list. A new car takes the next number */
  no: 11,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'No roof, no back seats, no excuses. Take it up the pass on a clear night and you will not want the big ones.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hayama Kamome',
    jp: '葉山カモメ',
    cls: 'D',
    price: 680000,
    kw: 85,
    kg: 890,
    grip: 1.08,
    drive: 'rwd',
    top: 194,
    drag: 0.39,
    aero: 0,
    brake: 1.03,
    steer: 1.2,
    slide: 0.85,
    turbo: 0,
    redline: 7600,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Trade wind twin cam',
    jp: '貿易風ツインカム',
    price: 4600000,
    desc: 'A racing two litre on four open throttles. It only breathes properly with the roof down.',
    stats: { kw: 168, kg: 925, grip: 1.25, top: 268, aero: 0.3, brake: 1.25, slide: 0.7, redline: 8800, speeds: 6 },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 40],
    ['clock', 2],
    ['slide', 450],
    ['limit', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      2,
      'kamome1',
      'time',
      'p3',
      { to: { name: 'Foot of the pass', jp: '月見峠の麓', road: 'pass', s: 372 }, dist: 2834 },
      null,
      'Wind in your hair',
      '風まかせ',
      'Down from the lookout with the roof off. Every hairpin, and nothing over your head but the moon.',
      [],
      0,
      900000,
      800,
      { dir: -1, only: 'kamome' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.08, 1.67, -0.02],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): with no roof it is the rail over the
   *  screen: its height, how far behind the origin its middle is, and half its width there */
  roof: { y: 1.22, z: -0.08, half: 0.54 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 4.3, camberF: -1.2, springF: 90, springR: 88 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.9,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.47, 0.52],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.16, h: 0.095, d: 0.1, n: 2.6, nose: [0.03, -0.012], toe: 0.14, arms: 1, thick: [0.016, 0.034], rim: 'chrome' },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.175, 0.075],
    rear: [0.2, 0.075],
    core: [
      [0.258, 0.03, 0, 0.26, 0.079, 0.079, 0.03],
      [0.258, 0.036, 0, 0.3, 0.079, 0.079, 0.03],
    ],
    pipe: 1.985,
    plate: [0.25, 0.077, 0.3],
    thin: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.18 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['横浜55', 'か', '46-49'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 3.95,
      Wd: 1.66,
      tyre: 0.29,
      kw: 0.9,
      wx: [0.705, 0.705],
      stock: 'cross',
      /** The roof is down: no roof, no glass but the screen (js/fleet.js) */
      open: true,
      shell: {
        ZF: -1.92,
        ZR: 1.92,
        rc: 0.26,
        bowF: 0.19,
        bowR: 0.06,
        sill: 0.17,
        leanF: 0.3,
        leanR: 0.12,
        flare: 0.02,
        arch: 0.33,
        axles: [-1.2, 1.1],
        hub: 0.29,
        lip: 0.03,
        roll: 0.045,
        sideLean: 0.2,
        underLean: 0.03,
        twoTone: 0.3,
        W: [
          [-1.92, 0.755],
          [-1.2, 0.805],
          [0, 0.82],
          [1.1, 0.815],
          [1.92, 0.77],
        ],
        Y: [
          [-1.92, 0.585],
          [-1.5, 0.675],
          [-1.1, 0.745],
          [-0.55, 0.8],
          [0.3, 0.795],
          [1.1, 0.815],
          [1.92, 0.775],
        ],
        C: [
          [-1.92, 0.5],
          [-1.2, 0.56],
          [0, 0.585],
          [1.92, 0.6],
        ],
        crown: [
          [-1.92, 0.012],
          [-1.1, 0.034],
          [-0.6, 0.016],
          [1.92, 0.012],
        ],
        g: G(
          {
            zb: [-0.55, 1.14],
            zt: [-0.05, 1.08],
            crownF: 0.012,
            crownM: 0.014,
            crownR: 0.01,
            belly: 0.004,
            bowB: 0.07,
            bowT: 0.03,
            bowBr: 0.03,
            bowTr: 0.01,
          },
          [
            [-0.55, 0.69],
            [0.3, 0.7],
            [1.14, 0.68],
          ],
          [
            [-0.05, 0.56],
            [1.08, 0.56],
          ],
          [
            [-0.05, 1.19],
            [1.08, 1.19],
          ],
        ),
      },
      door: [-0.47, 0.52],
      pillars: [],
      c: 1,
      roof: BRIGHT,
      belt: BRIGHT,
      trim: { VELOUR: '#8a5a34', VELOUR2: '#b07a48', DASH: '#1c1a20', DASH2: '#2c2930' },
      exhaust: [[0.46, 0.205, 1.94, 0.03]],
      rear: 'cab',
      fit: { pa: [0.965, 0.022, 0.03] },
      tail: { s: 0.52, y: 0.56 },
      lamps: { head: [0.52, 0.525], tail: [0.52, 0.66] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        g = S.g,
        NR = k.noseRound(-1.6),
        TR = k.tailRound(1.62);
      /** How far round the tail from its middle a place u is */
      const sOf = u => (u >= 4 ? (5 - u) * S.R.xc : S.R.xc + (4 - u) * S.R.len),
        /** The gull: a line across the tail, low in the middle, rising to each wing tip, where it grows thick */
        yc = u => 0.588 + 0.07 * Math.min(1, sOf(u) / 0.6) ** 1.3,
        fat = u => 0.019 + 0.024 * Math.min(1, Math.max(0, (sOf(u) - 0.36) / 0.1));
      both(sx => {
        const gull = (a, b, n, grow, off, o) => {
          const us = uR(a, b, n);
          S.band(
            m,
            sx,
            us,
            u => yc(u) - fat(u) * grow - (o?.more || 0),
            u => yc(u) + fat(u) * grow + (o?.more || 0),
            off,
            { caps: false, ...o },
          );
        };
        // bumpers in the body's colour, one clean piece at each end, with a dark lip along the front one
        k.hi();
        k.sweep(sx, NR, [
          [0, 0.175],
          [0.045, 0.18],
          [0.07, 0.21],
          [0.075, 0.315],
        ]);
        k.sweep(sx, NR, [
          [0.075, 0.343],
          [0.07, 0.405],
          [0.045, 0.43],
          [0, 0.435],
        ]);
        k.sweep(sx, TR, [
          [0, 0.2],
          [0.045, 0.205],
          [0.07, 0.235],
          [0.075, 0.4],
          [0.07, 0.46],
          [0.045, 0.48],
          [0, 0.485],
        ]);
        // red reflectors at the corners of the rear one
        m.set([0.5, 0.02, 0.02], 0.35, 0.8);
        k.sweep(sx, uR(0.5, 0.68, 3), [
          [0.0755, 0.34],
          [0.078, 0.341],
          [0.078, 0.372],
          [0.0755, 0.373],
        ]);
        k.blk();
        k.sweep(sx, uR(0, 0.3, 3), [
          [0.0755, 0.214],
          [0.078, 0.216],
          [0.078, 0.236],
          [0.0755, 0.238],
        ]);
        k.sweep(sx, NR, [
          [0.075, 0.315],
          [0.08, 0.319],
          [0.08, 0.339],
          [0.075, 0.343],
        ]);
        // the mouth: one wide slot under the lip
        k.chrome();
        k.sweep(sx, uF(0, 0.31, 4), [
          [0.0755, 0.204],
          [0.079, 0.206],
          [0.079, 0.306],
          [0.0755, 0.308],
        ]);
        m.set('#040406');
        k.sweep(sx, uF(0, 0.298, 4), [
          [0.0795, 0.214],
          [0.081, 0.215],
          [0.081, 0.297],
          [0.0795, 0.298],
        ]);
        m.set('#1c1b22', 0, 0.5);
        for (let i = 0; i < 2; i++)
          k.sweep(sx, uF(0, 0.29, 4), [
            [0.0815, 0.238 + i * 0.03],
            [0.083, 0.239 + i * 0.03],
            [0.083, 0.247 + i * 0.03],
            [0.0815, 0.248 + i * 0.03],
          ]);
        // indicators in the bumper
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.sweep(sx, uF(0.44, 0.66, 3), [
          [0.0755, 0.362],
          [0.078, 0.363],
          [0.078, 0.397],
          [0.0755, 0.398],
        ]);
        // round lamps set into the nose, each in a bright ring: the face
        const eye = (r, off, o) => k.oval(sx, s => S.uF(s), 0.5, 0.49, r, r, off, { n: coarse ? 14 : 18, ...o });
        k.chrome();
        eye(0.082, 0.016, { t0: 0.8 });
        m.set(...DARK);
        eye(0.069, 0.006);
        m.set(LAMP, 1.8, 0.9, 10);
        eye(0.062, 0.014, { dome: 0.014 });
        m.set(LAMP, 5.5, 0.9, 10);
        eye(0.03, 0.03);
        // the gull across the tail: dark behind, red along it, the brake lamps in the wing tips, amber at their ends
        m.set(...DARK);
        gull(0, 0.71, 10, 1, 0.006, { more: 0.012 });
        m.set(
          RED.map(v => v * 0.3 + 0.004),
          1.2,
          0.6,
          11,
        );
        gull(0, 0.4, 6, 1, 0.012);
        m.set([RED[0], RED[1] + 0.085, RED[2] + 0.045], 2.5, 0.4, 11);
        gull(0, 0.39, 6, 0.4, 0.015, { lid: false });
        m.set(
          RED.map(v => v * 0.3 + 0.004),
          1.2,
          0.6,
          12,
        );
        gull(0.415, 0.575, 3, 1, 0.013);
        m.set([RED[0], RED[1] + 0.085, RED[2] + 0.045], 2.5, 0.4, 12);
        gull(0.44, 0.55, 2, 0.5, 0.016, { lid: false });
        m.set(dim(AMBER, 0.3), 2.4, 0.6, 13);
        gull(0.59, 0.7, 3, 1, 0.013);
        m.set([AMBER[0], AMBER[1] + 0.085, AMBER[2] + 0.045], 5, 0.4, 13);
        gull(0.61, 0.68, 2, 0.5, 0.016, { lid: false });
        // a bright strip along the sill, repeaters on the wings
        k.chrome();
        k.band(sx, uz(-0.84, 0.74), 0.172, 0.198, 0.008);
        k.face(sx, uz(-0.82, 0.72), 0.452, 0.466, 0.004);
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uz(-1.63, -1.55, 1), 0.52, 0.545, 0.007);
        // a small gull on the nose, in bright metal
        k.chrome();
        const P = (s, y) => {
          const p = S.skin(S.uF(s), y, 0.007);
          return [sx * p[0], p[1], p[2]];
        };
        m.bar(P(0.004, 0.482), P(0.06, 0.512), 0.011);
        m.bar(P(0.06, 0.512), P(0.105, 0.498), 0.009);
        // fuel flap
        if (sx > 0) {
          m.set(...CUT);
          S.line(
            m,
            1,
            [
              [1.46, 0.62],
              [1.46, 0.73],
              [1.58, 0.73],
              [1.58, 0.62],
              [1.46, 0.62],
            ],
            0.008,
          );
        }
        // a hoop behind each seat
        k.chrome();
        const x = sx * 0.345,
          z = g.zb[1] - 0.075,
          y0 = S.top(x, z) - 0.04,
          y1 = 1.085;
        m.tube(
          [
            [x - 0.125, y0, z],
            [x - 0.125, y1 - 0.08, z],
            [x - 0.108, y1 - 0.025, z],
            [x - 0.065, y1, z],
            [x + 0.065, y1, z],
            [x + 0.108, y1 - 0.025, z],
            [x + 0.125, y1 - 0.08, z],
            [x + 0.125, y0, z],
          ],
          0.016,
          coarse ? 5 : 8,
        );
      });
      // the screen stands alone: a bright rail across its top
      const rail = (a, y, z) => {
          const p = S.screen(a, 1);
          return [p[0], p[1] + y, p[2] + z];
        },
        AS = span(-1, 1, 12);
      k.chrome();
      patch(m, (a, v) => rail(a, 0.016, -0.012 + 0.05 * v), AS, [0, 1], [0, 1, 0]);
      patch(m, (a, v) => rail(a, -0.012 + 0.028 * v, -0.012), AS, [0, 1], [0, 0, -1]);
      // dark towards the seats, so it does not glare at the driver
      m.set('#121116', 0, 0.3);
      patch(m, (a, v) => rail(a, 0.016 - 0.028 * v, 0.038), AS, [0, 1], [0, 0, 1]);
      patch(m, (a, v) => rail(a, -0.012, -0.012 + 0.05 * v), AS, [0, 1], [0, -1, 0]);
      // the folded roof under its cover, and the wall it stands on behind the seats
      const z0 = g.zb[1] - COVER,
        cover = (a, v) => {
          const z1 = k.bak(a * g.xb(g.zb[1])) - 0.044,
            z = lerp(z0, z1, v),
            x = a * (g.xb(z) - 0.047);
          return [x, S.top(x, z) - 0.014 + 0.034 * Math.sin(v * PI) * (1 - 0.5 * a ** 4), z];
        };
      m.set(...HOOD);
      patch(m, cover, span(-1, 1, 10), span(0, 1, 6), [0, 1, 0]);
      m.set('#0b0a0e');
      patch(
        m,
        (a, v) => {
          const p = cover(a, 0);
          return [p[0], p[1] - 0.52 * v, z0];
        },
        span(-1, 1, 4),
        [0, 1],
        [0, 0, -1],
      );
      // press studs along the cover
      m.set(...BRIGHT);
      if (!coarse)
        for (const a of span(-0.9, 0.9, 6)) {
          const p = cover(a, 0.93);
          m.box(p[0], p[1], p[2], 0.014, 0.004, 0.014, '');
        }
      k.plate(0.25, 0.077, 0.3);
      k.plateF(0.222, S.F.zE - 0.086);
    },
    wheels: { cross: { sp: [[0.56, 0.57, 0.6], 0, 0.9, 14], lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // eight short fat spokes, as on a club racer
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI + 0.1;
        spoke(a, 0.035, 0.2, 0.034, 0.03, 0.07, X + 0.008);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.075, 0.074],
            [0.06, 0.082],
            [0, 0.082],
          ],
          16,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, CHROME, CX, STACK, span } = t,
      WOOD = '#6a3c1c',
      TAN = '#b07a48',
      cream = [1, 0.86, 0.6];
    return {
      // two humps, one over each dial
      hood: {
        shape: t.round(0.226, 0.995, 2.6, x => -0.03 * Math.exp(-((x / 0.07) ** 2))),
        thick: 0.016,
      },
      radio: { ...STACK, rect: [-0.07, 0.2, 0.07, 0.236], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        t.console_(k, 0.17, 0.15, V.DASH);
        // a short lever with a wooden ball, in a leather boot
        st('#14110f', 0.04, 0.2);
        m.cyl(0, 0.54, 0.02, 0.045, 0.02, 0.05, 8);
        t.lever(k, 0, 0.58, 0.02, 0.085, 0.004, CHROME, [WOOD, 0.1, 0.7], 0.024);
        t.handbrake(k, 0.05, 0.55, V.DASH2);
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.905], [-0.4, 0.905], [-0.35, 0.898], [-0.322, 0.878], [-0.312, 0.85]],
          colour: V.DASH,
        });
        t.face(k, f, V.DASH, V.DASH);
        // a plank of wood right across, with everything on it
        st(WOOD, 0.12, 0.5);
        m.box(-0.2, 0.69, -0.336, 0.98, 0.14, 0.012, '');
        st('#8a5226', 0.14, 0.5);
        for (const y of [0.712, 0.752, 0.796]) m.box(-0.2, y, -0.3295, 0.98, 0.004, 0.002, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.1, 0.2], trim: [CHROME, 0.25, 0.9], glow: [1, 0.8, 0.5] });
        // three small dials in bright rings on the plank, in a row towards the passenger
        for (const [i, x] of [-0.13, -0.225, -0.32].entries()) {
          st(CHROME, 0.14, 0.9);
          t.turned(m, x, 0.76, -0.329, [
            [0.036, 0],
            [0.034, 0.008],
            [0.029, 0.006],
          ]);
          st('#07080a', 0.1);
          t.turned(m, x, 0.76, -0.327, [
            [0.03, 0.002],
            [0, 0.003],
          ]);
          st(cream, 1.2);
          const a = (150 - i * 50) * RAD;
          m.bar([x, 0.76, -0.322], [x + Math.cos(a) * 0.022, 0.76 + Math.sin(a) * 0.022, -0.322], 0.003, 4);
          for (let j = 0; j < 5; j++) {
            const b = (210 - j * 60) * RAD;
            m.box(x + Math.cos(b) * 0.024, 0.759 + Math.sin(b) * 0.024, -0.323, 0.003, 0.003, 0.002, '');
          }
        }
        // toggle switches under them
        for (let i = 0; i < 4; i++) {
          st(CHROME, 0.1, 0.9);
          m.bar([-0.3 + i * 0.045, 0.704, -0.33], [-0.3 + i * 0.045, 0.716 + (i % 2) * 0.004, -0.312], 0.007, 5);
        }
        // a grab handle for whoever sits beside you
        st(CHROME, 0.1, 0.9);
        m.bar([-0.62, 0.755, -0.3], [-0.42, 0.755, -0.3], 0.016, 8);
        for (const x of [-0.62, -0.42]) m.bar([x, 0.755, -0.3], [x, 0.752, -0.332], 0.013, 6);
        // round vents at the ends of the plank
        for (const x of [-0.655, 0.665]) {
          st(CHROME, 0.12, 0.9);
          t.turned(m, x, 0.8, -0.325, [
            [0.036, 0],
            [0.034, 0.01],
            [0.028, 0.008],
          ]);
          st('#060406');
          t.turned(m, x, 0.8, -0.323, [
            [0.028, 0.004],
            [0, 0.004],
          ]);
          st('#6a5a50', 0.12);
          for (const y of [-0.012, 0, 0.012]) m.box(x, 0.8 + y - 0.002, -0.317, 0.044 - Math.abs(y) * 1.4, 0.004, 0.004, '');
        }
        // a small radio low in the middle, two knobs and a slot
        t.stackAt(k, STACK, () => {
          st(V.DASH2, 0.08);
          t.pad(m, 0, 0.13, -0.05, 0.25, 0.25, 0.1, 0.02);
          t.glass(k, this.radio.rect, [CHROME, 0.14, 0.9], 0.004);
          for (const s of [-1, 1]) t.knob(k, s * 0.1, 0.216, 0.004, 0.017, cream, 0.3);
          st('#060406');
          m.box(0, 0.166, 0.009, 0.14, 0.012, 0.004, '');
          t.keys(k, -0.07, 0.07, 0.13, 0.008, 0.016, ['#20242c', '#20242c', '#20242c', '#20242c', '#20242c'], cream);
          t.vent_(k, 0, 0.045, 0.2, 0.045);
        });
        // sunglasses left on the dash, for the drive home at dawn
        st('#0a0a0e', 0.02, 0.9);
        m.move(-0.42, 0.908, -0.47, 0.3);
        for (const s of [-1, 1]) m.box(s * 0.034, 0, 0, 0.056, 0.004, 0.04, '');
        m.box(0, 0.002, -0.012, 0.014, 0.003, 0.008, '');
        st([0.7, 0.5, 0.2], 0.1, 0.9);
        for (const s of [-1, 1]) m.bar([s * 0.062, 0.003, -0.012], [s * 0.066, 0.003, 0.09], 0.005, 4);
        m.pop();
      },
      odds(k) {
        const { m, st } = k;
        t.demist(k, 3);
        // a rolled blanket behind the seats, for the top of the pass
        st('#7a2c30', 0.12, 0.1);
        m.move(-0.36, 0.64, 0.99, PI / 2);
        m.cyl(0, 0, 0, 0.075, 0.075, 0.001, 10);
        m.pop();
        m.bar([-0.56, 0.7, 0.98], [-0.16, 0.7, 0.98], 0.15, 10);
        st('#d8cdb0', 0.14, 0.1);
        for (const x of [-0.46, -0.26]) m.bar([x - 0.012, 0.7, 0.98], [x + 0.012, 0.7, 0.98], 0.156, 10);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.075, 0.15],
          // fluted leather: upright pipes
          mark(m, st) {
            st('#6a4224', 0.1);
            for (let i = 0; i < 6; i++) m.box(-0.125 + i * 0.05, 0.03, -0.054, 0.006, 0.46, 0.004, '');
            st('#e8d8b8', 0.2);
            m.box(0, 0.5, -0.054, 0.26, 0.006, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        // a plain card, a strap to pull it shut, a pocket
        st(V.VELOUR2, 0.1);
        t.onDoor(m, sx, 0.78, 0.035, -0.3, 0.56);
        st(TAN, 0.12);
        m.bar([sx * 0.642, 0.74, -0.05], [sx * 0.642, 0.74, 0.25], 0.026, 4);
        st(CHROME, 0.1, 0.9);
        for (const z of [-0.05, 0.25]) m.box(sx * 0.645, 0.73, z, 0.006, 0.022, 0.03, '');
        st('#14110f', 0.03);
        m.box(sx * 0.64, 0.42, 0.12, 0.02, 0.13, 0.5, '');
        t.speaker(k, sx, 0.56, -0.16, 0.06, [CHROME, 0.1, 0.9]);
      },
      wheel: {
        R: 0.182,
        r: 0.0125,
        make(m, R, r) {
          // a thin wooden rim on three drilled spokes
          t.rim(m, R, r, () => [WOOD, 0.1, 0.6]);
          for (const a of [0, 180, 270]) {
            const p = t.polar(a * RAD, R * 0.97),
              q = t.polar(a * RAD, 0.03);
            m.set(CHROME, 0.12, 0.9);
            t.spoke(m, q, p, 0.03, 0.02);
            t.holes(m, q, p, [0.35, 0.55, 0.75], 0.008);
          }
          t.boss(m, 0.04, ['#111014', 0.04, 0.5]);
          // the gull, in bright metal on the boss
          m.set(CHROME, 0.3, 0.9);
          m.bar([-0.02, 0.004, 0.0145], [0, -0.006, 0.0145], 0.004, 4);
          m.bar([0, -0.006, 0.0145], [0.02, 0.004, 0.0145], 0.004, 4);
        },
      },
    };
  },
};
