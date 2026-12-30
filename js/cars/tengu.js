// Aoyama Tengu LM: the car that ran twenty-four hours, with number plates. The rules said a road car had to exist, so one does:
// a bubble of glass between four wheels, the back ones under covers, and a tail a metre longer than anybody needs in town.
// The air only starts to hold it down where other cars have stopped pulling. Below that it is light, nervous and bored.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.02, 0.022, 0.03], 0, 1, 0],
  IRON = [[0.03, 0.03, 0.034], 0, 0.3, 0],
  BRIGHTW = [[0.66, 0.67, 0.72], 0, 1, 14],
  dim = (c, k) => c.map(v => v * k);
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
export default {
  id: 'tengu',
  /** Its place in every list. A new car takes the next number */
  no: 20,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** The chapter from which it stands there */
  from: 5,
  /** What the dealer has to say about it */
  says: 'It ran a day and a night without stopping, and then somebody bolted plates to it. Under two hundred it has no idea what it is for. Nor will you.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Aoyama Tengu LM',
    jp: '青山テングLM',
    cls: 'S',
    price: 23800000,
    kw: 430,
    kg: 1080,
    grip: 1.1,
    drive: 'rwd',
    top: 368,
    drag: 0.33,
    aero: 1.2,
    brake: 1.4,
    steer: 1,
    slide: 0.46,
    turbo: 0.5,
    redline: 8000,
    speeds: 6,
    voice: 'vee',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Qualifying engine, 3.5 twelve',
    jp: '予選用3.5リッターV12',
    price: 26000000,
    desc: 'Built to last one lap of qualifying and then be thrown away. Somebody kept this one, and wrote the mileage on the cam cover in pencil.',
    stats: { kw: 520, kg: 1060, grip: 1.16, top: 392, aero: 1.5, brake: 1.5, turbo: 0, redline: 11200, speeds: 6, voice: 'v12' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 100],
    ['speed', 340],
    ['clock', 3],
    ['battle', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      5,
      'tengu1',
      'time',
      'w2',
      { to: { name: 'Yokohama side', jp: '横浜側', road: 'wangan', s: 11200 }, dist: 4500 },
      null,
      'Long tail',
      'ロングテール',
      'Out of the tube, past the works and flat over both bridges. The tail was made that long for one straight far from here. This one will do.',
      [],
      0.1,
      3400000,
      2400,
      { far: true, only: 'tengu' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.94, 2.01, 0.03],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.08, z: 0.08, half: 0.48 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 32, fd: 3.3, diffPower: 70, camberF: -2.4, camberR: -1.8, springF: 140, springR: 145, arbF: 7 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 140,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.93,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.92, 0.3],
  /** Door mirrors (js/mirrors.js): small, on one arm, more for the look of it */
  mirror: { w: 0.15, h: 0.08, d: 0.12, n: 5, nose: [0.03, -0.02], toe: 0.14, lift: 0.012, out: 0.02, arms: 1, thick: [0.014, 0.04] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.12, 0.1],
    rear: [0.15, 0.006],
    core: [
      [0.2, 0.034, 0.2, 0.5, 0.006, 0.006, 0],
      [0.2, 0.046, 0.2, 0.6, 0.006, 0.006, 0],
    ],
    pipe: 2.43,
    lz: -0.3,
    seat: 0.5,
    plate: [0.36, 0.006],
    mid: true,
    deck: { scoop: [1.72, 0.42, 0.2, 0.07], slats: [0.45, 1.87, 0.26, 0.24] },
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.34 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['品川33', 'て', '・・24'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.76,
      Wd: 1.98,
      tyre: 0.315,
      kw: 1.25,
      wx: [0.79, 0.79],
      stock: 'lm',
      shell: {
        ZF: -2.38,
        ZR: 2.38,
        rc: 0.12,
        bowF: 0.1,
        bowR: 0.012,
        sill: 0.12,
        leanF: 0.6,
        leanR: 0.03,
        flare: 0.02,
        arch: 0.342,
        axles: [-1.48, 1.18],
        hub: 0.315,
        lip: 0.014,
        roll: 0.02,
        sideLean: 0.26,
        underLean: 0.1,
        twoTone: 0.2,
        W: [
          [-2.38, 0.87],
          [-1.48, 0.965],
          [-0.4, 0.95],
          [1.18, 0.985],
          [2.38, 0.95],
        ],
        // the wings stand higher than the nose between them; behind the cabin one long line runs level to the end of the tail
        Y: [
          [-2.38, 0.37],
          [-1.9, 0.57],
          [-1.48, 0.672],
          [-0.9, 0.675],
          [0, 0.73],
          [0.9, 0.79],
          [1.6, 0.8],
          [2.38, 0.79],
        ],
        C: [
          [-2.38, 0.33],
          [-1.48, 0.46],
          [2.38, 0.6],
        ],
        crown: () => 0.008,
        // a low round nose that tucks in under its edge, and no lip round the back wheel: its cover lies there
        inset(z, y, nx) {
          const d = Shell.prototype.inset.call(z > 0 ? { ...this, flare: 0 } : this, z, y, nx);
          return z < 0 && y < 0.3 ? d + (1 - nx * nx) * 0.8 * (0.3 - y) : d;
        },
        // a bubble: narrow, round in plan, no flat pane in it
        g: G(
          {
            zb: [-1.12, 0.98],
            zt: [-0.3, 0.5],
            crownF: 0.02,
            crownM: 0.03,
            crownR: 0.015,
            belly: 0.004,
            bowB: 0.12,
            bowT: 0.06,
            bowBr: 0.03,
            bowTr: 0.02,
          },
          [
            [-1.12, 0.64],
            [-0.3, 0.72],
            [0.4, 0.7],
            [0.98, 0.56],
          ],
          [
            [-0.3, 0.46],
            [0.05, 0.47],
            [0.5, 0.44],
          ],
          [
            [-0.3, 1.03],
            [0.05, 1.052],
            [0.5, 1.035],
          ],
        ),
      },
      door: [-0.92, 0.3],
      pillars: [],
      c: 0.67,
      ar: 0.84,
      belt: BLACK,
      trim: { VELOUR: '#141418', VELOUR2: '#b4201c', DASH: '#151519', DASH2: '#2a2a30' },
      exhaust: [
        [0.1, 0.3, 2.41, 0.044],
        [0.22, 0.3, 2.41, 0.044],
      ],
      rear: 'hatch',
      tail: { s: 0.8, y: 0.62 },
      lamps: { head: [0.62, 0.5], tail: [0.6, 0.67] },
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
          ),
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
        // the face: a long pane of clear cover let into each wing, two lamps one behind the other under it
        m.set(...SMOKE);
        lie(sx, 0.5, 0.84, -2.2, -1.76, 0.004, 4);
        for (const [a, b, glow, core] of [
          [-2.17, -1.99, 1.9, 5.8],
          [-1.96, -1.79, 1.3, 3.2],
        ]) {
          m.set([0.3, 0.32, 0.38], 0, 1, 14);
          lie(sx, 0.53, 0.81, a, b, 0.006);
          m.set(LAMP, glow, 0.9, 10);
          lie(sx, 0.545, 0.795, a + 0.012, b - 0.012, 0.0075);
          m.set(LAMP, core, 0.9, 10);
          lie(sx, 0.61, 0.73, a + 0.05, b - 0.05, 0.009);
        }
        // amber round the corner of the nose, and a thin white thread beside it
        m.set(dim(AMBER, 0.6), 2.6, 0.9, 13);
        k.face(sx, uF(0.74, 0.95, 4), 0.3, 0.335, 0.007);
        // one low mouth right across, a splitter under it, a brake duct in each end
        m.set('#040405', 0, 0.12);
        k.band(sx, uF(0, 0.56, 5), 0.165, 0.255, 0.004);
        m.set('#1e1d25', 0, 0.5);
        k.band(sx, uF(0, 0.54, 4), 0.205, 0.213, 0.009, { caps: false });
        m.set('#030304', 0, 0.1);
        k.face(sx, uF(0.64, 0.8, 2), 0.175, 0.245, 0.006);
        k.blk();
        k.sweep(sx, k.noseRound(-1.9), [
          [0, 0.1],
          [0.09, 0.1],
          [0.1, 0.11],
          [0.06, 0.13],
          [-0.02, 0.145],
        ]);
        // louvres over the front wheel, where the air it drags round gets out
        m.set('#040405', 0, 0.3);
        for (let i = 0; i < 5; i++) lie(sx, 0.6, 0.86, -1.64 + i * 0.07, -1.6 + i * 0.07, 0.003);
        // black sills, and the duct ahead of the back wheel: a tall slot cut into the flank, one blade across it
        k.blk();
        k.band(sx, uz(-1.1, 0.8), 0.11, 0.17, 0.02);
        m.set('#030304', 0, 0.2);
        sheet(sx, uz(0.36, 0.72, 3), 0.3, z => S.C(S.out(z)[1]) + 0.12, 0.006);
        k.hi();
        k.band(sx, uz(0.35, 0.73, 2), 0.42, 0.45, 0.014, { caps: false });
        // the back wheel is under a cover in the body's colour, held by four quick fasteners
        // it is as round as the wheel it hides, and a dark line runs all the way round it
        const q = S.axles[1],
          lid = grow => {
            const a = S.arch + 0.03 + grow;
            return [
              uz(q - a, q + a, coarse ? 8 : 16),
              u => S.hub + (S.arch + 0.02 + grow) * (1 - Math.min(1, Math.abs(S.out(u)[1] - q) / a) ** 5) ** 0.2,
            ];
          };
        m.set(...CUT);
        sheet(sx, lid(0.012)[0], S.sill - 0.004, lid(0.012)[1], 0.016);
        k.hi();
        sheet(sx, lid(0)[0], S.sill + 0.004, lid(0)[1], 0.022);
        m.set(...BRIGHTW);
        for (const [dz, y] of [
          [-0.29, 0.24],
          [0.29, 0.24],
          [-0.2, 0.6],
          [0.2, 0.6],
        ])
          k.face(sx, uz(q + dz - 0.014, q + dz + 0.014, 1), y - 0.014, y + 0.014, 0.026);
        // the tail: black from side to side, one red bar a side with the brake lamp inside it, amber at the corner
        m.set(...DARK);
        k.band(sx, [...span(5, 4, 4), ...uR(S.R.xc, 0.95, 4).reverse().slice(1)].reverse(), 0.52, 0.76, 0.006);
        k.cell(sx, uR(0.3, 0.72, 4), 0.6, 0.69, RED, 1.4, 11, 0.012);
        k.cell(sx, uR(0.36, 0.56, 2), 0.62, 0.67, RED, 2.6, 12, 0.015);
        k.cell(sx, uR(0.75, 0.9, 2), 0.6, 0.69, AMBER, 2.3, 13, 0.012);
        // under it everything is open: black, with four fins where the air comes out from under the floor
        m.set('#040405', 0, 0.15);
        k.band(sx, uR(0, 0.92, 4), 0.14, 0.42, 0.006);
        m.set(...IRON);
        for (const s of [0.34, 0.6]) k.band(sx, uR(s, s + 0.012, 1), 0.13, 0.36, 0.05);
        // a fin on each corner of the tail, the wing between them
        const xf = S.xi(2.1) * 0.95,
          y0 = z => S.top(xf, z),
          z0 = 1.56,
          z1 = k.eR(xf) + 0.02,
          hf = 0.2;
        k.hi();
        for (const o of [-0.011, 0.011])
          card(
            m,
            [sx * (xf + o), y0(z0), z0],
            [sx * (xf + o), y0(z1), z1],
            [sx * (xf + o), y0(z1) + hf, z1 + 0.05],
            [sx * (xf + o), y0(z1) + hf, z1 - 0.34],
          );
        m.quad(
          ...(sx > 0
            ? [
                [xf - 0.011, y0(z1) + hf, z1 - 0.34],
                [xf + 0.011, y0(z1) + hf, z1 - 0.34],
                [xf + 0.011, y0(z1) + hf, z1 + 0.05],
                [xf - 0.011, y0(z1) + hf, z1 + 0.05],
              ]
            : [
                [-xf - 0.011, y0(z1) + hf, z1 - 0.34],
                [-xf + 0.011, y0(z1) + hf, z1 - 0.34],
                [-xf + 0.011, y0(z1) + hf, z1 + 0.05],
                [-xf - 0.011, y0(z1) + hf, z1 + 0.05],
              ]),
        );
        card(
          m,
          [sx * xf, y0(z1), z1],
          [sx * (xf - 0.011), y0(z1), z1],
          [sx * (xf - 0.011), y0(z1) + hf, z1 + 0.05],
          [sx * (xf + 0.011), y0(z1) + hf, z1 + 0.05],
        );
      });
      // the wing: one plank from fin to fin, a strip turned up along its back edge
      const xw = S.xi(2.1) * 0.95,
        zw = k.eR(xw) - 0.1,
        yw = S.top(xw, zw + 0.12) + 0.17;
      k.hi();
      m.box(0, yw, zw, 2 * xw, 0.02, 0.3, '');
      m.set(...IRON);
      m.box(0, yw + 0.022, zw + 0.142, 2 * xw, 0.026, 0.012, '');
      // the air box: it rises from the roof behind the driver's head and runs out into the deck
      const A = S.roof(0, 0.62),
        B = S.roof(0, 1),
        zc = 1.72,
        C = [0, S.top(0, zc) + 0.01, zc],
        w = 0.15,
        h = 0.085,
        mid = [0, B[1] + h * 0.9, B[2] + 0.1];
      k.hi();
      for (const [p, r, hp, hr] of [
        [A, mid, h, 0],
        [mid, C, 0, 0],
      ]) {
        const py = p === A ? A[1] + hp : p[1],
          ry = r[1] + hr;
        card(m, [-w, py, p[2]], [w, py, p[2]], [w * (r === C ? 0.4 : 1), ry, r[2]], [-w * (r === C ? 0.4 : 1), ry, r[2]]);
        for (const s of [-1, 1]) {
          const lo0 = p === A ? A[1] - 0.01 : S.top(w, p[2]) - 0.01,
            lo1 = r === C ? C[1] - 0.02 : S.top(w, r[2]) - 0.01;
          card(m, [s * w, py, p[2]], [s * w * (r === C ? 0.4 : 1), ry, r[2]], [s * w * (r === C ? 0.4 : 1), lo1, r[2]], [s * w, lo0, p[2]]);
        }
      }
      m.set('#030304', 0, 0.1);
      card(
        m,
        [-w + 0.014, A[1] + h - 0.012, A[2] - 0.002],
        [w - 0.014, A[1] + h - 0.012, A[2] - 0.002],
        [w - 0.014, A[1] + 0.006, A[2] - 0.002],
        [-w + 0.014, A[1] + 0.006, A[2] - 0.002],
      );
      k.hi();
      card(m, [-w, A[1] + h, A[2]], [w, A[1] + h, A[2]], [w, A[1] + h - 0.012, A[2]], [-w, A[1] + h - 0.012, A[2]]);
      // the engine cover either side of it: dark slats across the deck
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const z = 1.12 + i * 0.1;
          m.set('#030304', 0, 0.3);
          patch(
            m,
            (u, b) => {
              const x = s * lerp(0.2, 0.62, u),
                q = z + b * 0.07;
              return [x, S.top(x, q) + 0.004 + 0.016 * b, q];
            },
            [0, 1],
            [0, 1],
            [0, 1, -0.3],
            { full: true },
          );
        }
      // a tow hook, red, and the two filler caps bright on the deck
      m.set([0.8, 0.05, 0.04], 0.3, 0.5);
      m.box(-0.5, 0.2, S.F.zE - 0.02, 0.03, 0.05, 0.05, '');
      m.set(...BRIGHTW);
      for (const s of [-1, 1]) m.box(s * 0.74, S.top(0.74, 0.62) + 0.004, 0.62, 0.07, 0.008, 0.07, '');
      k.plate(0.36, 0.006);
      k.plateF(0.225, S.skin(0, 0.225)[2] - 0.012);
    },
    wheels: { lm: { sp: [[0.72, 0.6, 0.2], 0, 0.9, 14], lip: BRIGHTW } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { spoke, coarse, X }) {
      // gold, sixteen thin blades to draw the heat out of the brake, one big nut in the middle
      const n = coarse ? 8 : 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        spoke(a, 0.06, 0.205, 0.016, 0.022, 0.05, X + 0.006, 0, 0.12);
      }
      if (!coarse)
        lathe(
          m,
          [
            [0.075, 0.05],
            [0.06, 0.074],
            [0.03, 0.08],
            [0, 0.08],
          ],
          6,
        );
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BRIGHT, CHROME } = t,
      red = [1, 0.1, 0.05],
      amber = [1, 0.6, 0.15],
      green = [0.3, 1, 0.45];
    return {
      // a low black box with rounded shoulders, no wider than the wheel: there is no room for more
      hood: {
        shape: t.folded([
          [-0.21, BASE],
          [-0.21, 0.965],
          [-0.17, 0.994],
          [0.17, 0.994],
          [0.21, 0.965],
          [0.21, BASE],
        ]),
        thick: 0.014,
        cup: [-0.01, 0.03, 0.04],
      },
      radio: { at: [-0.01, 0.6, -0.3], ry: 0.16, rx: -0.3, rect: [-0.08, 0.2, 0.08, 0.236], z: 0.012 },
      front(k) {
        const { m, st, V } = k;
        // the tunnel is a beam of the chassis, bare metal, the lever on its right-hand edge on a short rod
        t.console_(k, 0.3, 0.2, '#3a3a42');
        st(BRIGHT, 0.14, 0.95);
        for (let i = 0; i < 6; i++) m.box(-0.1, 0.632, -0.16 + i * 0.09, 0.012, 0.004, 0.012, '');
        t.lever(k, 0.1, 0.63, 0.04, 0.11, 0.004, BRIGHT, [[0.5, 0.36, 0.2], 0.06, 0.6], 0.022);
        t.handbrake(k, -0.06, 0.63, '#0c0b0e');
        const f = t.dashTop(k, {
          prof: [null, [0, 0.9], [-0.5, 0.9], [-0.44, 0.896], [-0.345, 0.88], [-0.322, 0.86], [-0.318, 0.83]],
          colour: V.DASH,
          facet: true,
        });
        t.face(k, f, V.DASH, V.DASH);
        t.column(k, '#24242a');
        t.binnacle(k, this.hood, { skin: '#16161a', lip: ['#2c2c32', 0.08, 0.3], trim: null, glow: amber });
        // a panel of switches and lamps where a radio would be, every one labelled with white tape
        st('#1a1a1f', 0.05, 0.3);
        t.pad(m, -0.02, 0.79, -0.31, 0.26, 0.09, 0.05, 0.008);
        for (let i = 0; i < 5; i++) {
          const x = -0.12 + i * 0.05;
          st(BRIGHT, 0.2, 0.95);
          m.bar([x, 0.772, -0.283], [x, 0.76, -0.262], 0.005, 5);
          st(i === 0 ? green : i === 4 ? red : amber, 1.2);
          m.box(x, 0.806, -0.2835, 0.01, 0.006, 0.002, '');
          st('#e6e2d8', 0.3);
          m.box(x, 0.79, -0.2835, 0.03, 0.007, 0.002, '');
        }
        // in front of the passenger: bare, a red pull for the extinguisher, a plate with the chassis number
        st(red, 0.5, 0.5);
        t.turned(m, -0.3, 0.78, -0.325, [
          [0.02, 0],
          [0.02, 0.022],
          [0, 0.026],
        ]);
        st(BRIGHT, 0.16, 0.95);
        m.box(-0.52, 0.78, -0.3235, 0.12, 0.04, 0.002, '');
        st('#141418', 0);
        for (let i = 0; i < 2; i++) m.box(-0.52, 0.772 + i * 0.016, -0.3225, 0.09, 0.004, 0.001, '');
        t.eyeVent(k, -0.68, 0.862, 0.022, '#2a2a31');
        t.eyeVent(k, 0.68, 0.862, 0.022, '#2a2a31');
        t.stackAt(k, this.radio, () => {
          st('#1a1a1f', 0.05, 0.2);
          m.box(0, 0.06, -0.05, 0.26, 0.2, 0.11, '');
          t.glass(k, this.radio.rect, [BRIGHT, 0.14, 0.9], 0.003);
          // three small dials in a row: oil, water, fuel
          for (const [i, x] of [-0.07, 0, 0.07].entries()) {
            st(BRIGHT, 0.14, 0.95);
            t.turned(m, x, 0.11, 0.004, [
              [0.03, 0],
              [0.033, 0.008],
              [0.026, 0.012],
            ]);
            st('#050506', 0.05, 0.6);
            t.turned(m, x, 0.11, 0.004, [
              [0.026, 0.009],
              [0, 0.009],
            ]);
            st(i === 1 ? red : amber, 1.3);
            const a = [2.3, 1.2, 0.7][i];
            m.bar([x, 0.11, 0.015], [x + 0.02 * Math.cos(a), 0.11 + 0.02 * Math.sin(a), 0.015], 0.0028, 4);
          }
        });
      },
      odds(k) {
        t.demist(k, 2);
        // the sill is a box as wide as a hand: you climb over it
        const { m, st } = k;
        st('#3a3a42', 0.06, 0.4);
        for (const s of [-1, 1]) m.box(s * 0.66, 0.5, 0.1, 0.1, 0.16, 0.9, '');
      },
      seat(k, x) {
        const { V } = k;
        // the bulkhead is right behind it: more upright than other seats, and a hand further forward
        k.m.move(0, 0.5, 0.68, 0, -0.14);
        k.m.move(0, -0.5, -0.72);
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: '#1c1c22',
          bolster: [0.11, 0.22],
          head: 'posts',
          w: 0.44,
          // a shell with a thin pad: two red belts over the shoulders
          mark(m, st) {
            st('#b4201c', 0.16);
            for (const s of [-0.07, 0.07]) m.box(s, 0.28, -0.053, 0.046, 0.44, 0.004, '');
            st('#b8b8c0', 0.2, 0.9);
            m.box(0, 0.1, -0.055, 0.18, 0.03, 0.004, '');
          },
        });
        k.m.pop();
        k.m.pop();
      },
      door(k, sx) {
        const { m, st, V } = k;
        // nothing on the door but a cord to pull it shut
        st(V.DASH, 0.04);
        t.onDoor(m, sx, 0.62, 0.2, -0.3, 0.55);
        st(V.VELOUR2, 0.2, 0.4);
        m.bar([sx * 0.63, 0.78, -0.05], [sx * 0.63, 0.74, 0.2], 0.006, 5);
      },
      wheel: {
        R: 0.182,
        r: 0.015,
        make(m, R, r) {
          // small, flat at nothing, three bare spokes, a red mark at the top
          t.rim(m, R, r, () => ['#0e0d11', 0.03, 0.2]);
          t.band(m, R, r, 86 * RAD, 94 * RAD, [red, 0.6, 0.5]);
          m.set('#b8b8c0', 0.12, 0.9);
          for (const a of [0, 180, 270]) t.spoke(m, t.polar(a * RAD, 0.03), t.polar(a * RAD, R * 0.97), 0.04, 0.026, -0.012);
          m.set('#050406', 0, 0.5);
          for (const a of [0, 180, 270]) t.holes(m, t.polar(a * RAD, 0), t.polar(a * RAD, R), [0.4, 0.58, 0.76], 0.008, -0.004);
          t.boss(m, 0.036, ['#1a1a1f', 0.04, 0.4], 0.004);
        },
      },
    };
  },
};
