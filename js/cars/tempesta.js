// Bellavia Tempesta: the import on every bedroom wall. Twelve cylinders behind the seats, as wide as a lane and barely higher than
// its own wheels, doors that open upward. Hard to see out of and hard to place: a flat wedge with lamps let into the bonnet, a box
// on each shoulder that feeds the engine, three red slashes a side across the tail.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.012, 0.008, 0.012], 0, 0.95, 0],
  IRON = [[0.05, 0.05, 0.06], 0, 0.7, 0],
  GOLDW = [[0.78, 0.52, 0.13], 0.06, 0.9, 14],
  dim = (c, k) => c.map(v => v * k);
export default {
  id: 'tempesta',
  /** Its place in every list. A new car takes the next number */
  no: 17,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'import',
  /** The chapter from which it stands there */
  from: 5,
  /** What the dealer has to say about it */
  says: 'Two metres wide and you sit in the middle of none of it. You cannot see behind you. Nobody behind you can see anything else.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Bellavia Tempesta',
    jp: 'ベラヴィア テンペスタ',
    cls: 'S',
    price: 19800000,
    kw: 335,
    kg: 1490,
    grip: 1.36,
    drive: 'rwd',
    top: 315,
    drag: 0.36,
    aero: 0.6,
    brake: 1.36,
    steer: 0.98,
    slide: 0.5,
    turbo: 0,
    redline: 8200,
    speeds: 5,
    voice: 'v12',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Corsa six litre, four valves',
    jp: 'コルサ6リッター4バルブ',
    price: 21000000,
    desc: 'The engine the factory kept for its own racing boats. Six carburettors became twelve throttles, and the neighbours moved.',
    stats: { kw: 405, kg: 1470, grip: 1.42, top: 334, aero: 0.8, brake: 1.44, steer: 1.02, redline: 9000, speeds: 6, voice: 'v12' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 90],
    ['speed', 300],
    ['clock', 3],
    ['battle', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      5,
      'tempesta1',
      'time',
      'w1',
      { to: { name: 'Daikoku', jp: '大黒', road: 'wangan', s: 12900 }, dist: 10420 },
      null,
      'Twelve on the Wangan',
      '湾岸の十二気筒',
      'The whole Bayshore line from the airport to Daikoku, with the lorries on it. It is as wide as its lane and you cannot see behind: pick your gaps early.',
      [],
      0.25,
      3600000,
      2600,
      { far: true, only: 'tempesta' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.31, 2.04, 0.04],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.07, z: 0.08, half: 0.5 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 36, fd: 3.7, diffPower: 60, camberF: -1.8, camberR: -1.4, springF: 122, springR: 128, arbF: 6 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 128,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.94,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.94, 0.4],
  /** Door mirrors (js/mirrors.js): small, on one arm, more for the look of it */
  mirror: { w: 0.17, h: 0.08, d: 0.13, n: 5, nose: [0.036, -0.02], toe: 0.16, lift: 0.012, out: 0.02, arms: 1, thick: [0.014, 0.046] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.13, 0.1],
    rear: [0.15, 0.006],
    core: [
      [0.2, 0.034, 0.2, 0.5, 0.006, 0.006, 0],
      [0.2, 0.046, 0.2, 0.6, 0.006, 0.006, 0],
    ],
    pipe: 2.15,
    lz: -0.3,
    seat: 0.54,
    plate: [0.36, 0.006],
    mid: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.25 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['品川33', 'て', '12-12'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.2,
      Wd: 2.0,
      tyre: 0.33,
      kw: 1.3,
      wx: [0.815, 0.835],
      stock: 'star',
      shell: {
        ZF: -2.07,
        ZR: 2.07,
        rc: 0.06,
        bowF: 0.05,
        bowR: 0.01,
        sill: 0.13,
        leanF: 0.6,
        leanR: 0.03,
        flare: 0.03,
        arch: 0.372,
        axles: [-1.24, 1.22],
        hub: 0.33,
        lip: 0.016,
        roll: 0.018,
        sideLean: 0.3,
        underLean: 0.1,
        twoTone: 0.2,
        W: [
          [-2.07, 0.89],
          [-1.24, 0.95],
          [0, 0.96],
          [1.22, 0.992],
          [2.07, 0.98],
        ],
        // one straight line from the nose to the roof, another from the roof to the tail
        Y: [
          [-2.07, 0.41],
          [-1.3, 0.585],
          [-0.9, 0.675],
          [-0.2, 0.735],
          [0.6, 0.8],
          [1.3, 0.85],
          [2.07, 0.872],
        ],
        C: [
          [-2.07, 0.36],
          [-1.3, 0.47],
          [2.07, 0.6],
        ],
        crown: () => 0.006,
        // the nose is a blade: it leans back over the lamps and tucks in under its edge
        inset(z, y, nx) {
          const d = Shell.prototype.inset.call(this, z, y, nx);
          return z < 0 && y < 0.3 ? d + (1 - nx * nx) * 1.0 * (0.3 - y) : d;
        },
        g: G(
          {
            zb: [-1.2, 0.86],
            zt: [-0.3, 0.46],
            crownF: 0.006,
            crownM: 0.012,
            crownR: 0.005,
            belly: 0.002,
            bowB: 0.05,
            bowT: 0.02,
            bowBr: 0.01,
            bowTr: 0.006,
          },
          [
            [-1.2, 0.735],
            [-0.2, 0.79],
            [0.4, 0.775],
            [0.86, 0.7],
          ],
          [
            [-0.3, 0.5],
            [0.1, 0.512],
            [0.46, 0.495],
          ],
          [
            [-0.3, 1.046],
            [0.1, 1.062],
            [0.46, 1.05],
          ],
        ),
      },
      door: [-0.94, 0.4],
      pillars: [],
      c: 0.66,
      ar: 0.84,
      belt: BLACK,
      trim: { VELOUR: '#b08a58', VELOUR2: '#d8b888', DASH: '#17161b', DASH2: '#8a6a42' },
      exhaust: [
        [0.09, 0.27, 2.11, 0.04],
        [0.2, 0.27, 2.11, 0.04],
      ],
      rear: 'hatch',
      fit: { pa: [0.965, 0.022, 0.03] },
      tail: { s: 0.8, y: 0.6 },
      lamps: { head: [0.58, 0.47], tail: [0.6, 0.69] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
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
        // the face: a pane of dark glass let into the bonnet's edge at each side, two square lamps under it
        m.set(...SMOKE);
        lie(sx, 0.4, 0.82, -1.99, -1.66, 0.004, 3);
        for (const [a, b, glow, core] of [
          [0.425, 0.6, 1.3, 3.2],
          [0.62, 0.795, 1.9, 5.8],
        ]) {
          m.set([0.3, 0.32, 0.38], 0, 1, 14);
          lie(sx, a, b, -1.965, -1.7, 0.006);
          m.set(LAMP, glow, 0.9, 10);
          lie(sx, a + 0.012, b - 0.012, -1.95, -1.715, 0.0075);
          m.set(LAMP, core, 0.9, 10);
          lie(sx, a + 0.05, b - 0.05, -1.91, -1.76, 0.009);
        }
        // the blade's edge: a white thread right across, amber round the corners
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 5), ...uF(S.F.xc, 0.95, 4).slice(1)], 0.305, 0.37, 0.004);
        m.set(LAMP, 1.3, 0.9, 10);
        k.face(sx, uF(0.36, 0.62, 3), 0.325, 0.35, 0.007);
        m.set('#1e1d25', 0, 0.5);
        k.face(sx, uF(0, 0.32, 3), 0.332, 0.343, 0.007);
        m.set(dim(AMBER, 0.6), 2.6, 0.9, 13);
        k.face(sx, uF(0.66, 0.93, 5), 0.318, 0.357, 0.007);
        // under it: a black chin, one wide mouth, a square lamp in each end of it, a splitter
        m.set('#040405', 0, 0.12);
        k.band(sx, uF(0, 0.8, 5), 0.175, 0.285, 0.004);
        m.set('#1e1d25', 0, 0.5);
        for (const y of [0.2, 0.235]) k.band(sx, uF(0, 0.52, 4), y, y + 0.007, 0.009, { caps: false });
        m.set([1, 0.86, 0.5], 1.6, 0.9, 10);
        k.face(sx, uF(0.6, 0.76, 2), 0.2, 0.262, 0.008);
        k.blk();
        k.sweep(sx, k.noseRound(-1.66), [
          [0, 0.115],
          [0.07, 0.115],
          [0.082, 0.126],
          [0.055, 0.148],
          [-0.02, 0.16],
        ]);
        // black sills with a step, and square black lips round the arches
        k.band(sx, uz(-0.84, 0.82), 0.12, 0.2, 0.022);
        m.set(...IRON);
        k.face(sx, uz(-0.84, 0.82), 0.2, 0.215, 0.006);
        // a black strip along the flank from wheel to wheel, and a dart cut into the door that feeds the gill
        m.set(...IRON);
        k.face(sx, uz(-0.84, 0.44, 5), 0.39, 0.415, 0.004);
        m.set('#030304', 0, 0.2);
        patch(
          m,
          (t, v) => {
            const z = lerp(-0.5, 0.44, t),
              mid = S.C(z) + 0.075,
              p = S.skin(S.uz(z), lerp(mid - 0.07 * t, mid + 0.07 * t, v), 0.004);
            return [sx * p[0], p[1], p[2]];
          },
          span(0, 1, 5),
          [0, 1],
          [sx, 0, 0],
        );
        // the gill ahead of the back wheel: a tall dark slot, three blades of the body's colour across it
        m.set('#030304', 0, 0.2);
        k.face(sx, uz(0.46, 0.78, 3), 0.27, z => S.C(S.out(z)[1]) + 0.1, 0.004);
        k.hi();
        for (let i = 0; i < 3; i++) k.band(sx, uz(0.45, 0.79, 2), 0.325 + i * 0.1, 0.35 + i * 0.1, 0.014, { caps: false });
        // the box on the shoulder: it rises out of the deck behind the door and opens forward, towards the air
        const z0 = 0.6,
          z1 = 1.56,
          xi = 0.6,
          xo = z => S.xi(z) + 0.02,
          hi = t => 0.15 * (1 - t) ** 0.8 + 0.004,
          P = (a, t) => {
            const z = lerp(z0, z1, t),
              x = lerp(xi, xo(z), a);
            return [sx * x, S.top(x, z) + hi(t), z];
          },
          foot = (a, t) => {
            const z = lerp(z0, z1, t),
              x = lerp(xi, xo(z), a);
            return [sx * x, S.top(x, z), z];
          };
        k.hi();
        patch(m, P, [0, 0.5, 1], span(0, 1, 5), [0, 1, 0.2]);
        const between = (p, q, v) => [lerp(p[0], q[0], v), lerp(p[1], q[1], v), lerp(p[2], q[2], v)];
        patch(m, (t, v) => between(foot(1, t), P(1, t), v), span(0, 1, 5), [0, 1], [sx, 0, 0]);
        patch(m, (t, v) => between(foot(0, t), P(0, t), v), span(0, 1, 5), [0, 1], [-sx, 0, 0]);
        m.set('#030304', 0, 0.2);
        patch(m, (a, v) => between(foot(a, 0), P(a, 0), v), [0, 1], [0, 1], [0, 0, -1]);
        m.set(...IRON);
        for (const h of [0.36, 0.68]) {
          const a = P(0, 0),
            b = P(1, 0),
            fa = foot(0, 0),
            fb = foot(1, 0);
          m.bar([a[0], lerp(fa[1], a[1], h), a[2] - 0.004], [b[0], lerp(fb[1], b[1], h), b[2] - 0.004], 0.009, 4);
        }
        // the tail: black from side to side, three red slashes a side leaning outward, the middle one amber
        m.set(...DARK);
        k.band(sx, [...span(5, 4, 4), ...uR(S.R.xc, 0.95, 4).reverse().slice(1)].reverse(), 0.545, 0.83, 0.006);
        const slash = (s, w, y0, y1, off) =>
          patch(
            m,
            (t, v) => {
              const p = S.skin(S.uR(s + t * w + 0.12 * v), lerp(y0, y1, v), off);
              return [sx * p[0], p[1], p[2]];
            },
            [0, 1],
            [0, 1],
            [0, 0, 1],
          );
        for (let i = 0; i < 3; i++) {
          const s = 0.3 + i * 0.17,
            col = i === 1 ? AMBER : RED,
            mode = i === 1 ? 13 : i === 0 ? 12 : 11;
          m.set(
            col.map(v => v * 0.3 + 0.004),
            i === 1 ? 2.2 : 1.3,
            0.6,
            mode,
          );
          slash(s, 0.115, 0.585, 0.795, 0.012);
          m.set([col[0], col[1] + 0.085, col[2] + 0.045], 2.7, 0.4, mode);
          slash(s + 0.03, 0.05, 0.615, 0.765, 0.014);
        }
        // the lower tail: a black valance, two fins either side of the pipes
        m.set(...DARK);
        k.band(sx, uR(0, 0.9, 4), 0.15, 0.37, 0.006);
        k.hi();
        for (const s of [0.36, 0.56]) k.band(sx, uR(s, s + 0.014, 1), 0.14, 0.32, 0.03);
        // vents on the front lid, where the radiator breathes out
        m.set('#040405', 0, 0.3);
        for (let i = 0; i < 2; i++) lie(sx, 0.1, 0.36, -1.56 + i * 0.1, -1.49 + i * 0.1, 0.003);
      });
      // the engine cover: dark slats across the deck between the boxes, a spine down the middle
      for (let i = 0; i < 8; i++) {
        const z = 0.98 + i * 0.118;
        m.set('#030304', 0, 0.3);
        patch(
          m,
          (a, b) => {
            const x = a * 0.5,
              q = z + b * 0.085;
            return [x, S.top(x, q) + 0.004 + 0.022 * b, q];
          },
          [-1, 0, 1],
          [0, 1],
          [0, 1, -0.3],
        );
        m.set([0.035, 0.034, 0.04], 0, 0.7);
        patch(
          m,
          (a, b) => {
            const x = a * 0.5,
              q = z + 0.085;
            return [x, S.top(x, q) + 0.026 - 0.022 * b, q + 0.004 * b];
          },
          [-1, 0, 1],
          [0, 1],
          [0, 0, 1],
        );
      }
      k.hi();
      m.box(0, S.top(0, 1.45) + 0.014, 1.45, 0.07, 0.03, 0.98, '');
      // a short blade turned up along the tail
      const E = [
          [-0.09, 0.001],
          [-0.02, 0.034],
          [-0.004, 0.032],
          [0, -0.005],
        ],
        W = S.xi(1.9) * 0.985;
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
      k.plate(0.36, 0.006);
      k.plateF(0.225, S.skin(0, 0.225)[2] - 0.012);
    },
    wheels: { star: { sp: GOLDW, lip: [[0.62, 0.63, 0.68], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // a gold star of five broad flat arms, deep inside a wide bright lip
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI + PI / 2;
        spoke(a, 0.02, 0.198, 0.062, 0.03, 0.058, X - 0.004, 0, 0.02);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.085, 0.057],
            [0.07, 0.066],
            [0, 0.066],
          ],
          16,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BRIGHT, CHROME, CX, GOLD } = t,
      red = [1, 0.1, 0.05],
      tan = '#b08a58';
    return {
      // a shoe box of dials: square, upright, taller than the wheel
      hood: {
        shape: t.folded([
          [-0.215, BASE],
          [-0.215, 0.975],
          [-0.19, 0.995],
          [0.19, 0.995],
          [0.215, 0.975],
          [0.215, BASE],
        ]),
        thick: 0.018,
        cup: [0.015, 0.015, 0.02],
      },
      radio: { at: [-0.01, 0.6, -0.3], ry: 0.16, rx: -0.3, rect: [-0.08, 0.2, 0.08, 0.24], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // the tunnel is as wide as a seat: the gearbox lies in it, ahead of the engine
        t.console_(k, 0.36, 0.23, V.DASH);
        st(tan, 0.08, 0.3);
        t.pad(m, 0, 0.618, 0.2, 0.3, 0.02, 0.5, 0.012);
        // an open gate cut in bright metal, a tall thin lever with a black ball
        st(BRIGHT, 0.14, 0.95);
        m.box(0.05, 0.632, 0.02, 0.12, 0.006, 0.15, '');
        st('#050406');
        for (const x of [0.016, 0.05, 0.084]) m.box(x, 0.6355, 0.02, 0.01, 0.001, 0.12, '');
        m.box(0.05, 0.6355, 0.02, 0.078, 0.001, 0.01, '');
        t.lever(k, 0.05, 0.634, 0.0, 0.13, 0.004, BRIGHT, ['#0c0b0e', 0.02, 0.9], 0.021);
        t.handbrake(k, -0.1, 0.63, '#0c0b0e');
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.9], [-0.44, 0.896], [-0.345, 0.88], [-0.322, 0.86], [-0.318, 0.83]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH, V.DASH2);
        // the passenger looks at a slab of tan leather with a grab handle, stitched in squares
        st(tan, 0.1, 0.3);
        m.quad([-0.7, 0.66, -0.324], [-0.2, 0.66, -0.324], [-0.2, 0.82, -0.334], [-0.7, 0.82, -0.334]);
        st('#6e5230', 0.05);
        for (const x of [-0.575, -0.45, -0.325]) m.box(x, 0.74, -0.322, 0.004, 0.15, 0.002, '');
        st(BRIGHT, 0.2, 0.95);
        m.bar([-0.56, 0.7, -0.3], [-0.34, 0.7, -0.3], 0.008, 6);
        for (const x of [-0.56, -0.34]) m.bar([x, 0.7, -0.3], [x, 0.7, -0.325], 0.008, 6);
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: '#1a191e', lip: ['#2c2a30', 0.08, 0.3], trim: [GOLD, 0.3, 0.8], glow: [1, 0.55, 0.2] });
        // a row of toggles under a brow, each with its own lamp, and three small dials turned towards the driver
        st('#1a191e', 0.05, 0.3);
        t.pad(m, -0.01, 0.79, -0.31, 0.3, 0.075, 0.05, 0.01);
        for (let i = 0; i < 6; i++) {
          const x = -0.13 + i * 0.048;
          st(BRIGHT, 0.2, 0.95);
          m.bar([x, 0.778, -0.283], [x, 0.768, -0.262], 0.005, 5);
          st(i === 1 ? [0.3, 1, 0.4] : i === 4 ? [1, 0.62, 0.2] : red, 1.2);
          m.box(x, 0.806, -0.2835, 0.01, 0.006, 0.002, '');
        }
        for (const [i, x] of [-0.33, -0.43, -0.53].entries()) {
          st(BRIGHT, 0.14, 0.95);
          t.turned(m, x, 0.86, -0.325, [
            [0.04, 0],
            [0.043, 0.012],
            [0.036, 0.016],
          ]);
          st('#050506', 0.05, 0.6);
          t.turned(m, x, 0.86, -0.325, [
            [0.036, 0.012],
            [0, 0.012],
          ]);
          st(i === 1 ? red : [1, 0.62, 0.2], 1.3);
          m.bar([x, 0.86, -0.311], [x + 0.022 * Math.cos(0.8 + i), 0.86 + 0.022 * Math.sin(0.8 + i), -0.311], 0.003, 4);
        }
        t.vent(k, 0.665, 0.79, 0.07, 0.045, 4, -0.3, '#3a3840', '#26252a');
        t.stackAt(k, this.radio, () => {
          st('#1a191e', 0.06, 0.2);
          m.box(0, -0.02, -0.05, 0.36, 0.34, 0.11, '');
          t.glass(k, this.radio.rect, [GOLD, 0.3, 0.8], 0.003);
          // three slides for the heater and an ashtray with a bright lid
          for (let i = 0; i < 3; i++) {
            st('#050506');
            m.box(0, 0.165 - i * 0.028, 0.006, 0.2, 0.006, 0.004, '');
            st(BRIGHT, 0.2, 0.95);
            m.box(-0.06 + i * 0.05, 0.165 - i * 0.028, 0.01, 0.016, 0.014, 0.008, '');
          }
          for (const s of [-1, 1]) t.knob(k, s * 0.125, 0.222, 0.006, 0.016, '#c8b48c', 0.3);
          st(BRIGHT, 0.14, 0.95);
          m.box(0, 0.05, 0.008, 0.16, 0.05, 0.006, '');
        });
      },
      odds(k) {
        t.demist(k, 2);
        // driving gloves on the tunnel
        const { m, st } = k;
        st('#6e4a2a', 0.06, 0.3);
        t.pad(m, -0.02, 0.636, 0.3, 0.09, 0.016, 0.16, 0.007);
        st('#4a3018', 0.05);
        for (let i = 0; i < 3; i++) m.box(-0.045 + i * 0.025, 0.646, 0.26, 0.004, 0.002, 0.05, '');
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.09, 0.18],
          head: 'tall',
          w: 0.46,
          // leather sewn into deep cross pleats
          mark(m, st) {
            st('#7c5c34', 0.06);
            for (let j = 0; j < 7; j++) m.box(0, 0.05 + j * 0.07, -0.052, 0.26, 0.006, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx);
        st(V.VELOUR, 0.08);
        t.onDoor(m, sx, 0.64, 0.14, -0.3, 0.55);
        st(GOLD, 0.2, 0.8);
        t.onDoor(m, sx, 0.72, 0.008, -0.3, 0.55);
        t.armrest(k, sx, '#17161b', 0.4, 0.73, 0.04);
        // a strap to pull the door down by
        st('#0c0b0e', 0.03, 0.3);
        m.box(sx * 0.63, 0.86, 0.05, 0.012, 0.012, 0.2, '');
      },
      wheel: {
        R: 0.172,
        r: 0.015,
        make(m, R, r) {
          // small, thick and deep: three bright spokes drilled with holes, a round boss with the bull's horns left out
          t.rim(m, R, r, () => ['#141217', 0.03, 0.35]);
          m.set(BRIGHT, 0.16, 0.95);
          for (const a of [0, 180, 270]) t.spoke(m, t.polar(a * RAD, 0.035), t.polar(a * RAD, R * 0.97), 0.05, 0.03, -0.014);
          m.set('#050406', 0, 0.5);
          for (const a of [0, 180, 270]) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.42, 0.6, 0.78], 0.009, 0.002);
          t.boss(m, 0.045, ['#141217', 0.04, 0.4]);
          m.set(GOLD, 0.4, 0.9, 14);
          m.box(0, 0, 0.0145, 0.03, 0.03, 0.002, '');
        },
      },
    };
  },
};
