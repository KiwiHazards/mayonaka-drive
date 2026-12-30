// Kitano Oni S4: a rally special for a class that was cancelled before its first stage. A hatchback's roof on a tube frame, the
// engine where the back seat was, four driven wheels, and two air scoops on the roof that everybody calls the horns. Nothing
// happens below four thousand revs. Then everything does. Short gears: it is out of breath where the expressway begins.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  MATT = [[0.028, 0.028, 0.032], 0, 0.25, 0],
  FLAP = [[0.5, 0.03, 0.03], 0.05, 0.3, 0],
  WHITE = ['#d9d8dc', 0, 0.7, 0],
  dim = (c, k) => c.map(v => v * k);
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
/** The box over a wheel: half width, height over the hub, how far it stands off the flank, how square its shoulders are */
const ARCH = { w: 0.5, h: 0.475, off: 0.034, n: 8 };
export default {
  id: 'oni',
  /** Its place in every list. A new car takes the next number */
  no: 21,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'Two hundred were built so that twenty could rally, and then the class was struck out. Keep it above four thousand. Below that nobody is home.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Kitano Oni S4',
    jp: '北野オニS4',
    cls: 'A',
    price: 9600000,
    kw: 200,
    kg: 1200,
    grip: 1.42,
    drive: 'awd',
    top: 250,
    drag: 0.39,
    aero: 0.4,
    brake: 1.3,
    steer: 1.14,
    slide: 0.5,
    turbo: 1,
    redline: 7600,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Evolution 1.8, blower and turbo',
    jp: 'エボリューション1.8ツインチャージ',
    price: 11800000,
    desc: 'The engine for the season that never came: a blower for the bottom, a turbo for the top, and no gap between them at all.',
    stats: { kw: 338, kg: 1130, grip: 1.48, top: 268, aero: 1.2, brake: 1.4, turbo: 0.45, redline: 8200, speeds: 6, voice: 'four' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 70],
    ['rain', 3],
    ['clock', 3],
    ['chain', 9000],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      4,
      'oni1',
      'time',
      'p1',
      { to: { name: 'Tsukimi lookout', jp: '月見峠展望台', road: 'pass', s: 3230 }, dist: 2846 },
      null,
      'The stage that never ran',
      '幻のステージ',
      'The class was struck out before its first rally. Run the stage anyway: up the pass, every hairpin on boost, the horns full of night air.',
      [],
      0,
      2300000,
      1800,
      { only: 'oni' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.98, 1.86, 0.01],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.37, z: 0.76, half: 0.58 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 4.9, diffPower: 26, split: 38, camberF: -1.8, camberR: -1.4, springF: 112, springR: 116, arbF: 6 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 118,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.95,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.66, 0.36],
  /** Door mirrors (js/mirrors.js): small, square and black, on a stout foot */
  mirror: { w: 0.16, h: 0.11, d: 0.1, n: 4.6, nose: [0.02, -0.01], toe: 0.1, out: 0.045, arms: 1, thick: [0.02, 0.04] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.19, 0.075],
    rear: [0.21, 0.065],
    core: [
      [0.3, 0.034, 0, 0.32, 0.076, 0.078, 0.03],
      [0.3, 0.044, 0, 0.36, 0.076, 0.078, 0.03],
    ],
    pipe: 1.93,
    lz: -0.3,
    seat: 0.6,
    plate: [0.46, 0.065],
    mid: true,
    hatch: true,
    deck: { scoop: [0.42, 0.6, 0.15, 0.085, true], slats: [0.24, -0.94, 0.3, 0.14] },
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['群馬33', 'お', '・・24'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 3.86,
      Wd: 1.84,
      tyre: 0.31,
      kw: 1.16,
      wx: [0.775, 0.8],
      stock: 'stage',
      shell: {
        ZF: -1.88,
        ZR: 1.88,
        rc: 0.09,
        bowF: 0.05,
        bowR: 0.03,
        sill: 0.17,
        leanF: 0.16,
        leanR: 0.06,
        flare: 0,
        arch: 0.352,
        axles: [-1.2, 1.28],
        hub: 0.31,
        lip: 0.03,
        roll: 0.03,
        sideLean: 0.12,
        underLean: 0.03,
        twoTone: 0.3,
        // a narrow cabin between two pairs of shoulders: the back ones are those of a much bigger car
        W: [
          [-1.88, 0.78],
          [-1.2, 0.835],
          [-0.6, 0.815],
          [0.25, 0.82],
          [0.62, 0.885],
          [1.28, 0.9],
          [1.88, 0.86],
        ],
        Y: [
          [-1.88, 0.7],
          [-1.45, 0.77],
          [-0.82, 0.84],
          [0, 0.86],
          [1.0, 0.9],
          [1.88, 0.9],
        ],
        C: [
          [-1.88, 0.6],
          [1.88, 0.66],
        ],
        crown: [
          [-1.88, 0.012],
          [-1.1, 0.026],
          [-0.75, 0.012],
          [1.88, 0.01],
        ],
        g: G(
          { zb: [-0.78, 1.68], zt: [-0.28, 1.24], bowB: 0.05, bowT: 0.025, bowBr: 0.035, bowTr: 0.015 },
          [
            [-0.78, 0.68],
            [0.3, 0.7],
            [1.68, 0.69],
          ],
          [
            [-0.28, 0.575],
            [0.5, 0.59],
            [1.24, 0.575],
          ],
          [
            [-0.28, 1.315],
            [0.4, 1.34],
            [1.24, 1.325],
          ],
        ),
      },
      lo: [[0.03, 0.028, 0.032], 0, 0.3, 0],
      door: [-0.66, 0.36],
      pillars: [],
      c: 0.5,
      belt: BLACK,
      trim: { VELOUR: '#17171c', VELOUR2: '#a81c1c', DASH: '#1b1b20', DASH2: '#2a2a31' },
      exhaust: [[0.11, 0.25, 1.9, 0.046]],
      rear: 'hatch',
      tail: { s: 0.62, y: 0.7 },
      lamps: { head: [0.56, 0.62], tail: [0.62, 0.7] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        g = S.g,
        NR = k.noseRound(-1.5),
        TR = k.tailRound(1.6),
        N = coarse ? 12 : 20,
        /** A piece of the flank between two heights, laid on its bulge in n steps */
        sheet = (sx, us, y0, y1, off, n = 6) =>
          patch(
            m,
            (u, v) => {
              const p = S.skin(u, lerp(y0, typeof y1 === 'function' ? y1(u) : y1, v), off);
              return [sx * p[0], p[1], p[2]];
            },
            us,
            span(0, 1, n),
            [sx, 0, 0],
          );
      both(sx => {
        // the box over each wheel: a flat face standing off the flank, square at the shoulders, open to the wheel
        const A = ARCH,
          rad = t => 1 / Math.pow((Math.abs(Math.cos(t)) / A.w) ** A.n + (Math.sin(t) / A.h) ** A.n, 1 / A.n),
          T = span(0, PI, coarse ? 6 : 20);
        for (const q of S.axles) {
          const P = (t, r, o) => {
            const p = S.skin(S.uz(q - Math.cos(t) * r), S.hub + Math.sin(t) * r, o);
            return [sx * p[0], p[1], p[2]];
          };
          k.hi();
          patch(m, (t, v) => P(t, lerp(S.arch + 0.004, rad(t), v), A.off), T, [0, 0.5, 1], [sx, 0, 0]);
          patch(m, (t, v) => P(t, rad(t), lerp(A.off, -0.002, v)), T, [0, 1], [0, 1, 0]);
          m.set([0.5, 0.5, 0.5], 0, 0.6, 7);
          patch(m, (t, v) => P(t, S.arch + 0.004, lerp(A.off, 0, v)), T, [0, 1], [0, -1, 0]);
          k.hi();
          k.band(sx, uz(q - A.w, q - S.arch - 0.004, 1), S.sill + 0.012, S.hub, A.off);
          k.band(sx, uz(q + S.arch + 0.004, q + A.w, 1), S.sill + 0.012, S.hub, A.off);
          // a red mud flap behind it
          m.set(...FLAP);
          const z = q + S.arch + 0.06;
          card(m, [sx * 0.62, 0.08, z + 0.02], [sx * 0.9, 0.08, z + 0.02], [sx * 0.9, 0.31, z], [sx * 0.62, 0.31, z]);
        }
        // the face: a black band right across with two round lamps a side in it, the inner pair smaller
        m.set(...DARK);
        k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.86, 5).slice(1)], 0.535, 0.705, 0.004);
        const eye = (s, r, off, o) => k.oval(sx, q => S.uF(q), s, 0.62, r, r, off, { n: N, ...o });
        for (const [s, r, glow, core] of [
          [0.56, 0.074, 1.8, 5.6],
          [0.37, 0.058, 1.3, 3.4],
        ]) {
          k.chrome();
          eye(s, r, 0.011, { t0: 0.84 });
          m.set(LAMP, glow, 0.9, 10);
          eye(s, r * 0.86, 0.01, { dome: 0.01 });
          m.set(LAMP, core, 0.9, 10);
          eye(s, r * 0.42, 0.022);
        }
        m.set('#26252d', 0, 0.5);
        for (let i = 0; i < 4; i++) k.band(sx, uF(0, 0.27, 3), 0.552 + i * 0.038, 0.566 + i * 0.038, 0.011, { caps: false });
        m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
        k.band(sx, uF(0.67, 0.84, 4), 0.55, 0.69, 0.01);
        // bumpers: body colour above, matt black below, and a mouth as wide as the car for the radiator
        k.hi();
        const high = [
          [0, 0.525],
          [0.05, 0.52],
          [0.072, 0.5],
          [0.075, 0.4],
          [0.066, 0.385],
        ];
        k.sweep(sx, NR, high);
        k.sweep(
          sx,
          TR,
          high.map(([d, y]) => [d * 0.85, y + 0.03]),
        );
        m.set(...MATT);
        k.sweep(sx, NR, [
          [0.066, 0.385],
          [0.074, 0.37],
          [0.07, 0.24],
          [0.086, 0.19],
          [0.056, 0.17],
          [0, 0.17],
        ]);
        k.sweep(sx, TR, [
          [0.056, 0.415],
          [0.064, 0.4],
          [0.06, 0.25],
          [0.04, 0.21],
          [0, 0.21],
        ]);
        m.set('#030304', 0, 0.2);
        k.face(sx, uF(0, 0.52, 4), 0.26, 0.36, 0.076);
        m.set('#26252d', 0, 0.5);
        for (const y of [0.285, 0.32]) k.band(sx, uF(0, 0.5, 3), y, y + 0.008, 0.08, { caps: false });
        // a round yellow lamp in each end of the bumper
        const fog = (r, off, o) => k.oval(sx, q => S.uF(q), 0.66, 0.455, r, r, off, { n: 12, ...o });
        m.set(...MATT);
        fog(0.056, 0.076);
        m.set([1, 0.82, 0.3], 2.2, 0.9, 10);
        fog(0.044, 0.079);
        // the tail: black from side to side, a square red lamp in each end, amber inside it, a mesh over the heat between
        m.set(...DARK);
        k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.84, 4).slice(1)], 0.61, 0.8, 0.004);
        k.cell(sx, uR(0.52, 0.8, 3), 0.625, 0.785, RED, 1.4, 11, 0.012);
        k.cell(sx, uR(0.38, 0.5, 1), 0.625, 0.785, AMBER, 2.3, 13, 0.012);
        m.set('#1e1d25', 0, 0.5);
        for (let i = 0; i < 5; i++) k.band(sx, uR(0, 0.35, 3), 0.628 + i * 0.033, 0.64 + i * 0.033, 0.009, { caps: false });
        // the shoulder ahead of the back wheel is open: a tall dark mouth with three blades, where the intercooler lives
        m.set('#030304', 0, 0.2);
        sheet(sx, uz(0.33, 0.62, 3), 0.44, z => S.Y(S.out(z)[1]) - 0.08, 0.008);
        k.hi();
        for (let i = 0; i < 3; i++) k.band(sx, uz(0.33, 0.63, 2), 0.5 + i * 0.1, 0.525 + i * 0.1, 0.016, { caps: false });
        // a black plank along the door between the boxes
        m.set(...MATT);
        k.band(sx, uz(S.axles[0] + ARCH.w, 0.3), 0.36, 0.42, 0.012);
        // where the back window was: a flat panel in the body's colour with a square duct let into it
        m.set('#030304', 0, 0.2);
        patch(m, (s, h) => k.sideF(sx)(s, h), [0.62, 0.86], [0.25, 0.75], [sx, 0.3, 0]);
        k.hi();
        for (const s of [0.68, 0.74, 0.8])
          patch(
            m,
            (a, h) => {
              const p = k.sideF(sx)(s + a * 0.02, h);
              return [p[0] + sx * (0.004 + 0.02 * a), p[1], p[2]];
            },
            [0, 1],
            [0.25, 0.75],
            [sx, 0.3, 0],
          );
        // the horns: an air scoop on each side of the roof, rising to its mouth
        const top = S.roof(sx * 0.52, 0.3),
          end = S.roof(sx * 0.52, 0.96),
          w = 0.15,
          h = 0.14,
          x = top[0];
        k.hi();
        m.quad(
          ...(sx > 0
            ? [
                [x - w, top[1] + h, top[2]],
                [x + w, top[1] + h, top[2]],
                [x + w, end[1] + 0.012, end[2]],
                [x - w, end[1] + 0.012, end[2]],
              ]
            : [
                [x + w, top[1] + h, top[2]],
                [x - w, top[1] + h, top[2]],
                [x - w, end[1] + 0.012, end[2]],
                [x + w, end[1] + 0.012, end[2]],
              ]),
        );
        for (const s of [-1, 1])
          card(
            m,
            [x + s * w, top[1] + h, top[2]],
            [x + s * w, end[1] + 0.012, end[2]],
            [x + s * w, end[1] - 0.01, end[2]],
            [x + s * w, top[1] - 0.01, top[2]],
          );
        m.set('#030304', 0, 0.1);
        card(
          m,
          [x - w + 0.012, top[1] + h - 0.012, top[2] + 0.006],
          [x + w - 0.012, top[1] + h - 0.012, top[2] + 0.006],
          [x + w - 0.012, top[1] + 0.004, top[2] + 0.006],
          [x - w + 0.012, top[1] + 0.004, top[2] + 0.006],
        );
        k.hi();
        m.box(x, top[1] + h + 0.004, top[2] + 0.004, 2 * w + 0.016, 0.014, 0.02, '');
      });
      // the bonnet: one wide slot where the radiator breathes out, slats across it
      m.set(...CUT);
      m.box(0, S.top(0, -1.22) - 0.002, -1.22, 0.9, 0.012, 0.3, '');
      k.hi();
      for (let i = 0; i < 5; i++) {
        const z = -1.34 + i * 0.06;
        m.box(0, S.top(0, z) + 0.003, z, 0.9, 0.008, 0.022, '');
      }
      // two bonnet pins and the tow eye, red
      m.set([0.8, 0.05, 0.04], 0.3, 0.5);
      for (const s of [-1, 1]) m.box(s * 0.56, S.top(0.56, -1.6) + 0.006, -1.6, 0.03, 0.012, 0.03, '');
      m.box(0.44, 0.29, S.F.zE - 0.09, 0.03, 0.06, 0.03, '');
      // a tray behind the roof's edge on two black legs, a little lower than the roof, with tall ends: the horns stay the highest thing
      const r0 = S.roof(0, 1),
        wy = r0[1] - 0.065,
        wz = r0[2] + 0.2,
        ww = g.xt(g.zt[1]) * 2 + 0.06;
      m.set(...MATT);
      m.box(0, wy, wz, ww, 0.024, 0.3, '');
      m.box(0, wy + 0.03, wz + 0.14, ww, 0.05, 0.02, '');
      for (const s of [-1, 1]) {
        m.box((s * ww) / 2, wy + 0.045, wz, 0.016, 0.21, 0.36, '');
        m.box(s * 0.3, wy - 0.04, wz - 0.04, 0.03, 0.07, 0.1, '');
      }
      k.plate(0.46, 0.065);
      k.plateF(0.3, S.F.zE - 0.1);
    },
    wheels: { stage: { sp: WHITE, lip: WHITE } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // white, eight short flat spokes, the kind that gets bent back straight between stages
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI + PI / 8;
        spoke(a, 0.045, 0.2, 0.026, 0.036, 0.058, X + 0.012);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.07, 0.056],
            [0.055, 0.068],
            [0, 0.068],
          ],
          12,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BRIGHT, CHROME, CX } = t,
      red = [0.85, 0.06, 0.05],
      amber = [1, 0.55, 0.12],
      green = [0.3, 1, 0.45];
    return {
      // a plain square box in sheet metal, as wide as the wheel, with a lip folded up along its front
      hood: {
        shape: t.folded([
          [-0.235, BASE],
          [-0.235, 0.975],
          [-0.215, 0.996],
          [0.215, 0.996],
          [0.235, 0.975],
          [0.235, BASE],
        ]),
        thick: 0.012,
        cup: [0.03, 0.035, 0.03],
      },
      radio: { at: [-0.01, 0.6, -0.31], ry: 0.14, rx: -0.22, rect: [-0.08, 0.2, 0.08, 0.236], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // bare tunnel, a long lever bent towards the driver, the handbrake upright beside it
        t.console_(k, 0.15, 0.13, '#24242a');
        t.lever(k, 0.02, 0.52, 0.02, 0.2, 0.03, CHROME, ['#0c0b0e', 0.03, 0.6], 0.024);
        st(CHROME, 0.05, 0.9);
        m.bar([0.08, 0.52, 0.22], [0.08, 0.76, 0.15], 0.012, 6);
        st(red, 0.4, 0.5);
        m.bar([0.08, 0.72, 0.162], [0.08, 0.78, 0.144], 0.02, 8);
        // a flat sheet of a dashboard, folded once, painted black, the rivets left bright
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.904], [-0.4, 0.906], [-0.34, 0.9], [-0.328, 0.88], [-0.326, 0.85]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH, V.DASH);
        st(BRIGHT, 0.14, 0.95);
        for (let i = 0; i < 9; i++) m.box(-0.68 + i * 0.07, 0.842, -0.323, 0.008, 0.008, 0.003, '');
        t.column(k, '#24242a');
        t.binnacle(k, this.hood, { skin: '#1e1e23', lip: ['#3a3a42', 0.1, 0.5], trim: null, glow: amber });
        // in the middle, turned to the driver: the boost gauge, as big as the rev counter, and two small ones under it
        m.move(-0.02, 0.8, -0.3, 0.16);
        st('#1e1e23', 0.05, 0.3);
        t.pad(m, 0, 0.02, -0.02, 0.2, 0.2, 0.06, 0.008);
        for (const [x, y, r, col, a] of [
          [0, 0.055, 0.058, red, 2.2],
          [-0.048, -0.045, 0.03, amber, 0.9],
          [0.048, -0.045, 0.03, green, 1.6],
        ]) {
          st(BRIGHT, 0.14, 0.95);
          t.turned(m, x, y, 0.01, [
            [r, 0],
            [r + 0.004, 0.01],
            [r - 0.004, 0.014],
          ]);
          st('#050506', 0.05, 0.6);
          t.turned(m, x, y, 0.01, [
            [r - 0.004, 0.01],
            [0, 0.01],
          ]);
          st(col, 1.3);
          m.bar([x, y, 0.022], [x + r * 0.7 * Math.cos(a), y + r * 0.7 * Math.sin(a), 0.022], 0.003, 4);
        }
        m.pop();
        // a row of toggles with guards and a red master switch, in front of the passenger a rack for the stage notes
        for (let i = 0; i < 5; i++) {
          const x = -0.2 - i * 0.05;
          st(BRIGHT, 0.2, 0.95);
          m.bar([x, 0.79, -0.322], [x, 0.776, -0.298], 0.005, 5);
          st(i === 0 ? red : i === 3 ? green : amber, 1.1);
          m.box(x, 0.816, -0.3225, 0.012, 0.006, 0.002, '');
        }
        st(red, 0.5, 0.5);
        t.turned(m, -0.5, 0.79, -0.325, [
          [0.022, 0],
          [0.022, 0.02],
          [0, 0.024],
        ]);
        st('#d8d2c0', 0.12, 0.2);
        m.quad([-0.68, 0.68, -0.31], [-0.46, 0.68, -0.31], [-0.46, 0.76, -0.326], [-0.68, 0.76, -0.326]);
        st('#3a3a42', 0.05);
        for (let i = 0; i < 3; i++) m.box(-0.57, 0.7 + i * 0.02, -0.312 - i * 0.004, 0.16, 0.003, 0.002, '');
        t.eyeVent(k, -0.66, 0.862, 0.024, '#2a2a31');
        t.eyeVent(k, 0.68, 0.862, 0.024, '#2a2a31');
        t.stackAt(k, this.radio, () => {
          st('#1e1e23', 0.05, 0.2);
          m.box(0, 0.06, -0.05, 0.26, 0.2, 0.11, '');
          t.glass(k, this.radio.rect, [BRIGHT, 0.14, 0.9], 0.003);
          // the trip meter: two rows of white wheels behind a window
          st('#050506', 0, 0.7);
          m.box(0, 0.12, 0.006, 0.16, 0.05, 0.004, '');
          st('#e6e2d8', 0.5);
          for (let j = 0; j < 2; j++)
            for (let i = 0; i < 5; i++) m.box(-0.056 + i * 0.028, 0.108 + j * 0.024, 0.009, 0.02, 0.016, 0.001, '');
        });
        // the cage: a tube up each screen pillar
        st('#b8b8c0', 0.08, 0.7);
        for (const s of [-1, 1]) m.bar([s * 0.7, 0.86, -0.42], [s * 0.6, 1.24, -0.04], 0.018, 6);
      },
      odds(k) {
        t.demist(k, 2);
        // an extinguisher lying at the passenger's feet
        const { m, st } = k;
        st(red, 0.25, 0.6);
        m.bar([-0.5, 0.44, -0.1], [-0.24, 0.44, -0.1], 0.045, 8);
        st(CHROME, 0.1, 0.9);
        m.bar([-0.24, 0.44, -0.1], [-0.2, 0.46, -0.1], 0.02, 6);
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: '#202026',
          bolster: [0.1, 0.2],
          head: 'tall',
          w: 0.46,
          // a bucket: two red belts over the shoulders, one buckle
          mark(m, st) {
            st('#a81c1c', 0.16);
            for (const s of [-0.075, 0.075]) m.box(s, 0.28, -0.053, 0.05, 0.44, 0.004, '');
            st('#b8b8c0', 0.2, 0.9);
            m.box(0, 0.1, -0.055, 0.2, 0.03, 0.004, '');
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        // a bare door: one sheet, a strap, a pocket of net
        st(V.DASH, 0.04);
        t.onDoor(m, sx, 0.62, 0.2, -0.3, 0.55);
        st(V.VELOUR2, 0.2, 0.4);
        m.box(sx * 0.63, 0.76, 0.1, 0.008, 0.024, 0.2, '');
        st('#2a2a31', 0.04, 0.3);
        t.onDoor(m, sx, 0.52, 0.012, -0.28, 0.5);
        t.onDoor(m, sx, 0.46, 0.012, -0.28, 0.5);
      },
      wheel: {
        R: 0.186,
        r: 0.016,
        make(m, R, r) {
          // deep, thick and plain: three drilled spokes far behind the rim, a yellow mark at the top
          t.rim(m, R, r, () => ['#111014', 0.03, 0.3]);
          t.band(m, R, r, 85 * RAD, 95 * RAD, [[1, 0.8, 0.1], 0.6, 0.5]);
          m.set('#26262c', 0.06, 0.5);
          for (const a of [0, 180, 270]) t.spoke(m, t.polar(a * RAD, 0.035), t.polar(a * RAD, R * 0.97), 0.05, 0.03, -0.03);
          m.set('#050406', 0, 0.5);
          for (const a of [0, 180, 270]) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.45, 0.62, 0.78], 0.009, -0.02);
          t.boss(m, 0.04, ['#26262c', 0.04, 0.4], -0.01);
        },
      },
    };
  },
};
