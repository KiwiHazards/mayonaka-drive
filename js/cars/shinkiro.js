// Aoyama Shinkiro: a mid-engined wedge of 1982 from the second-hand lot.
// Everything that is this car: figures, sizes, where bought parts go, its body, wheels and cabin. No imports: the tools come as
// arguments (js/fleet.js for the body, js/interiors.js for the cabin), so Node can read the figures too. Listed in js/cars/index.js.
const PI = Math.PI,
  RAD = PI / 180;
// ---------- finishes: [colour, glow, gloss, mode] ----------
const BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  DARK = ['#08070b', 0, 0.4, 0],
  CUT = ['#060509', 0, 0.1, 0],
  SMOKE = [[0.012, 0.004, 0.006], 0, 0.95, 0],
  FRAME = [[0.03, 0.028, 0.032], 0, 0.3, 0],
  CREAM = [[0.62, 0.55, 0.42], 0.02, 0.85, 0],
  IRON = [[0.2, 0.2, 0.22], 0, 0.6, 14],
  dim = (c, k) => c.map(v => v * k);
/** A flat plate of [x, y, z] corners, seen from both sides */
const card = (m, a, b, c, d) => m.quad(a, b, c, d).quad(d, c, b, a);
const up = (y, prof) => prof.map(([d, h]) => [d, h + y]);
export default {
  id: 'shinkiro',
  /** Its place in every list. A new car takes the next number */
  no: 10,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'used',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'The poster was on every wall in 1982. The engine is behind you, and so is the end that wants to come round first.',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Aoyama Shinkiro',
    jp: '青山シンキロウ',
    cls: 'A',
    price: 10800000,
    kw: 258,
    kg: 1260,
    grip: 1.29,
    drive: 'rwd',
    top: 290,
    drag: 0.33,
    aero: 0.45,
    brake: 1.32,
    steer: 1.14,
    slide: 0.85,
    turbo: 0.1,
    redline: 8000,
    speeds: 5,
    voice: 'vee',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Mirage twelve',
    jp: '蜃気楼V12',
    price: 13500000,
    desc: 'The engine on the poster. The factory swore it was only ever a drawing.',
    stats: { kw: 338, kg: 1290, grip: 1.35, top: 315, aero: 0.65, brake: 1.42, slide: 0.7, redline: 9200, speeds: 6, voice: 'vee' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 70],
    ['slide', 1500],
    ['speed', 270],
    ['clock', 3],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, L, COURSE }) => [
    ev(
      4,
      'lot3',
      'time',
      's4',
      L(1),
      null,
      'The poster on the wall',
      '壁のポスター',
      'One empty lap, the way it looked on the bedroom wall. Bring it back with the paint on.',
      [],
      0,
      2800000,
      2000,
      { only: 'shinkiro', closed: true },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.33, 1.85, 0.02],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.12, z: 0.16, half: 0.52 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 41, fd: 4, diffPower: 55, camberF: -2.2, camberR: -1.6, springF: 115, springR: 120 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 118,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 1,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.95, 0.36],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.19, h: 0.085, d: 0.13, n: 5, nose: [0.036, -0.02], toe: 0.16, lift: 0.01, out: 0.02, arms: 1, thick: [0.014, 0.05] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.13, 0.08],
    rear: [0.15, 0.006],
    core: [
      [0.258, 0.036, 0.22, 0.5, 0.006, 0.006, 0],
      [0.26, 0.05, 0.215, 0.62, 0.006, 0.006, 0],
    ],
    pipe: 2.165,
    lz: -0.32,
    seat: 0.56,
    plate: [0.385, 0.006],
    mid: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.24 },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['神戸33', 'し', '19-82'],
  /** The body, drawn with the tools of js/cars.js and js/kit.js, which js/fleet.js hands over. spec: the shell and what hangs on it,
   *  detail: what makes it itself, wheels and wheel: its own wheel */
  body: ({ clamp, lerp, Shell, patch, both, lathe, span, LAMP, RED, AMBER, G }) => ({
    spec: {
      L: 4.26,
      Wd: 1.86,
      tyre: 0.315,
      kw: 1.18,
      wx: [0.775, 0.79],
      stock: 'aero',
      shell: {
        ZF: -2.1,
        ZR: 2.1,
        rc: 0.07,
        bowF: 0.06,
        bowR: 0.012,
        sill: 0.14,
        leanF: 0.55,
        leanR: 0.02,
        flare: 0.012,
        arch: 0.355,
        axles: [-1.24, 1.2],
        hub: 0.315,
        lip: 0.016,
        roll: 0.018,
        sideLean: 0.34,
        underLean: 0.1,
        twoTone: 0.49,
        W: [
          [-2.1, 0.86],
          [-1.24, 0.895],
          [0, 0.9],
          [1.2, 0.915],
          [2.1, 0.905],
        ],
        Y: [
          [-2.1, 0.47],
          [-1.3, 0.655],
          [-0.8, 0.735],
          [-0.2, 0.775],
          [0.6, 0.82],
          [1.3, 0.855],
          [2.1, 0.88],
        ],
        C: [
          [-2.1, 0.4],
          [-1.3, 0.5],
          [2.1, 0.6],
        ],
        crown: () => 0.006,
        // the nose is folded: it leans back over the lamps and tucks in under them
        inset(z, y, nx) {
          const d = Shell.prototype.inset.call(this, z, y, nx);
          return z < 0 && y < 0.345 ? d + (1 - nx * nx) * 0.95 * (0.345 - y) : d;
        },
        g: G(
          {
            zb: [-1.22, 1.24],
            zt: [-0.3, 0.42],
            crownF: 0.008,
            crownM: 0.014,
            crownR: 0.006,
            belly: 0.002,
            bowB: 0.05,
            bowT: 0.025,
            bowBr: 0.012,
            bowTr: 0.008,
          },
          [
            [-1.22, 0.72],
            [-0.2, 0.765],
            [0.5, 0.74],
            [1.24, 0.62],
          ],
          [
            [-0.3, 0.5],
            [0.1, 0.51],
            [0.42, 0.49],
          ],
          [
            [-0.3, 1.1],
            [0.1, 1.112],
            [0.42, 1.098],
          ],
        ),
      },
      lo: [[0.014, 0.013, 0.016], 0, 0.5, 0],
      door: [-0.95, 0.36],
      pillars: [],
      c: 0.6,
      ar: 0.86,
      belt: BLACK,
      trim: { VELOUR: '#1e1c22', VELOUR2: '#c8b48c', DASH: '#2a272e', DASH2: '#57503f' },
      exhaust: [
        [0.2, 0.25, 2.14, 0.036],
        [0.3, 0.25, 2.14, 0.036],
      ],
      rear: 'hatch',
      fit: { pa: [0.965, 0.022, 0.03] },
      tail: { s: 0.82, y: 0.52 },
      lamps: { head: [0.56, 0.4], tail: [0.62, 0.66] },
    },
    detail(k, S, c, at, coarse) {
      const { m, uF, uR, uz } = k,
        all = (b, n = 4) => [...span(5, 4, 4), ...uR(S.R.xc, b, n).reverse().slice(1)].reverse();
      both(sx => {
        // the nose: one strip of dark glass with four square lamps behind it, burning day and night
        m.set(...SMOKE);
        k.band(sx, [...span(0, 1, 5), ...uF(S.F.xc, 0.885, 4).slice(1)], 0.352, 0.452, 0.005);
        for (const [a, b] of [
          [0.4, 0.53],
          [0.555, 0.685],
        ]) {
          m.set([0.32, 0.34, 0.4], 0, 1, 14);
          k.face(sx, uF(a, b, 2), 0.362, 0.443, 0.008);
          m.set(LAMP, 1.8, 0.9, 10);
          k.face(sx, uF(a + 0.007, b - 0.007, 2), 0.368, 0.437, 0.0095);
          m.set(LAMP, 5.6, 0.9, 10);
          k.face(sx, uF(a + 0.03, b - 0.03, 1), 0.384, 0.421, 0.011);
        }
        m.set(dim(AMBER, 0.6), 2.6, 0.9, 13);
        k.face(sx, uF(0.71, 0.875, 5), 0.372, 0.433, 0.008);
        // chin: black, with two wide mouths and a sharp blade under them
        m.set('#040405', 0, 0.12);
        k.band(sx, uF(0.13, 0.78, 5), 0.205, 0.315, 0.004);
        m.set('#1e1d25', 0, 0.5);
        for (const y of [0.235, 0.275]) k.band(sx, uF(0.15, 0.76, 4), y, y + 0.007, 0.009, { caps: false });
        k.blk();
        k.sweep(sx, k.noseRound(-1.66), [
          [0, 0.12],
          [0.075, 0.12],
          [0.085, 0.13],
          [0.06, 0.15],
          [-0.02, 0.165],
        ]);
        // one crease from lamp to lamp along the whole flank, a thread of red in it
        m.set([0.85, 0.05, 0.06], 0.3, 0.4);
        for (const [a, b] of [
          [-1.95, -1.62],
          [-0.87, 0.83],
          [1.57, 1.99],
        ])
          k.face(sx, uz(a, b, 4), 0.494, 0.502, 0.003);
        // the scoop: a long triangle let into the door, open to the intake behind it
        m.set('#030304', 0, 0.2);
        patch(
          m,
          (t, v) => {
            const z = lerp(-0.52, 0.42, t),
              p = S.skin(S.uz(z), lerp(0.615 - 0.075 * t, 0.63 + 0.075 * t, v), 0.004);
            return [sx * p[0], p[1], p[2]];
          },
          span(0, 1, 6),
          [0, 1],
          [sx, 0, 0],
        );
        patch(
          m,
          (z, v) => {
            const p = S.skin(S.uz(z + (v - 0.5) * 0.1), lerp(0.3, 0.72, v), 0.006);
            return [sx * p[0], p[1], p[2]];
          },
          span(0.46, 0.72, 3),
          span(0, 1, 8),
          [sx, 0, 0],
        );
        k.st([[0.05, 0.05, 0.06], 0, 0.7, 0]);
        for (let i = 0; i < 4; i++)
          k.band(sx, uz(0.47 + i * 0.012, 0.71 + i * 0.012, 2), 0.36 + i * 0.09, 0.375 + i * 0.09, 0.014, { caps: false });
        k.blk();
        k.band(sx, uz(-0.86, 0.82), 0.125, 0.185, 0.02);
        // buttresses: the pillar runs on over the deck as a thin fin
        const B = (t, h) => {
          const p = S.side(lerp(0.62, 1, t), 0);
          const z = lerp(0.5, 1.86, t),
            x = lerp(0.64, 0.74, t),
            y = S.top(x, z) + h * lerp(0.2, 0.012, t);
          return [sx * (x - h * lerp(0.13, 0.01, t)), y, z];
        };
        k.hi();
        patch(m, B, span(0, 1, 5), [0, 1], [sx, 0.5, 0]);
        patch(
          m,
          (t, h) => {
            const p = B(t, h);
            return [p[0] - sx * 0.02, p[1], p[2]];
          },
          span(0, 1, 5),
          [0, 1],
          [-sx, 0, 0],
        );
        patch(
          m,
          (t, v) => {
            const p = B(t, 1);
            return [p[0] - sx * 0.02 * v, p[1], p[2]];
          },
          span(0, 1, 5),
          [0, 1],
          [0, 1, 0],
        );
        // tail: black from side to side, each lamp a grid of six behind bars
        m.set(...DARK);
        k.band(sx, all(0.885), 0.5, 0.835, 0.006);
        m.set(...SMOKE);
        k.band(sx, all(0.87), 0.575, 0.76, 0.01);
        for (let i = 0; i < 4; i++) {
          const a = 0.335 + i * 0.13,
            col = i === 2 ? AMBER : RED,
            mode = i === 0 ? 12 : i === 2 ? 13 : 11;
          for (const [y0, y1] of [
            [0.585, 0.662],
            [0.673, 0.75],
          ])
            k.cell(sx, uR(a, a + 0.118, 2), y0, y1, i === 2 && y0 < 0.6 ? RED : col, 1.25, i === 2 && y0 < 0.6 ? 11 : mode, 0.014);
        }
        m.set(dim(RED, 0.4), 0.5, 0.9, 11);
        for (let i = 0; i < 4; i++) k.band(sx, uR(0, 0.315, 2), 0.592 + i * 0.041, 0.602 + i * 0.041, 0.013, { caps: false });
        m.set(...DARK);
        k.band(sx, uR(0, 0.86, 4), 0.15, 0.36, 0.006);
        k.hi();
        for (const s of [0.42, 0.62]) k.band(sx, uR(s, s + 0.014, 1), 0.14, 0.33, 0.03);
        // vents on the front lid
        m.set('#040405', 0, 0.3);
        for (let i = 0; i < 3; i++)
          k.top(
            [
              [sx * 0.2, -1.52 + i * 0.07],
              [sx * 0.5, -1.47 + i * 0.07],
            ],
            0.03,
            0.004,
          );
      });
      // engine lid: slats over the glass and two long grilles beside the spine
      k.blk();
      for (let i = 0; i < 5; i++) {
        const h = 0.06 + i * 0.165,
          f = (a, v, l) => {
            const p = S.rear(a, h + v * 0.13);
            return [p[0], p[1] + 0.01 + 0.026 * v * l, p[2] + 0.004];
          };
        patch(m, (a, v) => f(a, v, 1), span(-0.84, 0.84, 4), [0, 1], [0, 1, 1]);
        patch(m, (a, v) => f(a, 1, v), span(-0.84, 0.84, 4), [0, 1], [0, 0, -1]);
      }
      both(sx => {
        m.set('#030304', 0, 0.3);
        const D = (dy, x0, x1, za, zb) =>
          patch(
            m,
            (a, b) => {
              const x = sx * lerp(x0, x1, a),
                z = lerp(za, zb, b);
              return [x, S.top(x, z) + dy, z];
            },
            [0, 1],
            [0, 1],
            [0, 1, 0],
          );
        D(0.004, 0.09, 0.55, 1.36, 1.96);
        m.set([0.035, 0.034, 0.04], 0, 0.7);
        for (let i = 0; i < 7; i++) {
          const z = 1.375 + i * 0.084;
          patch(
            m,
            (a, b) => {
              const x = sx * lerp(0.1, 0.54, a),
                q = z + b * 0.058;
              return [x, S.top(x, q) + 0.005 + 0.018 * b, q];
            },
            [0, 1],
            [0, 1],
            [0, 1, -0.2],
          );
        }
      });
      // a little upturned edge along the tail
      k.hi();
      const E = [
          [-0.1, 0.001],
          [-0.02, 0.03],
          [-0.004, 0.028],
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
      k.plate(0.385, 0.006);
      k.plateF(0.205, S.F.zE - 0.075);
    },
    wheels: { aero: { sp: [[0.36, 0.37, 0.42], 0, 0.9, 14], lip: [[0.55, 0.56, 0.62], 0, 1, 14] } },
    /** The face of one: q(r, angle, x) a point, spoke(...) a bar */
    wheel(m, style, { q, spoke, coarse, X }) {
      const n = coarse ? 14 : 36,
        ring = pts => lathe(m, pts, n);
      // a flat disc with five long slots, square cut
      ring([
        [0.2, X + 0.012],
        [0.15, X + 0.022],
        [0.05, X + 0.026],
      ]);
      m.set('#050408');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI;
        patch(
          m,
          (t, r) => q(r, a + t, X + lerp(0.0265, 0.0145, clamp((r - 0.05) / 0.15, 0, 1)) + 0.002),
          span(-0.42, 0.42, coarse ? 2 : 5),
          [0.138, 0.182],
          [1, 0, 0],
        );
        m.set([0.62, 0.63, 0.68], 0, 1, 14);
        spoke(a + PI / 5, 0.075, 0.19, 0.004, 0.006, X + 0.027, X + 0.0165, 0, 0.002);
        m.set('#050408');
      }
    },
  }),
  /** The cabin from the seat. t: the helpers of js/interiors.js. Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward */
  cabin: t => {
    const { BASE, BLACK, BRIGHT, CHROME, CX, GOLD, STACK, span, rounded } = t;
    return {
      hood: {
        shape: t.folded([
          [-0.23, BASE],
          [-0.206, 0.999],
          [0.206, 0.999],
          [0.23, BASE],
        ]),
        thick: 0.015,
        cup: [0.015, 0.015, 0.02],
      },
      radio: { at: [-0.01, 0.615, -0.32], ry: 0.18, rx: -0.16, rect: [-0.085, 0.246, 0.085, 0.29], z: 0.012 },
      front(k) {
        const { m, st, V } = k,
          red = [1, 0.08, 0.04],
          sand = '#c8b48c';
        t.console_(k, 0.26, 0.2, V.DASH);
        // gate for the lever, cut in metal
        st(BRIGHT, 0.12, 0.95);
        m.box(0, 0.589, 0.04, 0.1, 0.005, 0.13, '');
        st('#050406');
        for (const x of [-0.028, 0, 0.028]) m.box(x, 0.5945, 0.04, 0.009, 0.001, 0.1, '');
        m.box(0, 0.5945, 0.04, 0.064, 0.001, 0.009, '');
        t.lever(k, 0, 0.59, 0.03, 0.1, 0.006, BRIGHT, ['#0c0b0e', 0.02, 0.9], 0.022);
        const f = t.dashTop(k, {
          prof: [null, [0, 0.905], [-0.5, 0.905], [-0.42, 0.895], [-0.33, 0.868], [-0.318, 0.852], [-0.316, 0.83]],
          colour: V.DASH,
          facet: true,
        });
        st(red, 0.7, 0.4);
        t.edge(k, f, -0.71, -0.2, 4.6, 0.0028, [0, 0.002, 0.004], 4, 4);
        t.edge(k, f, 0.62, 0.71, 4.6, 0.0028, [0, 0.002, 0.004], 1, 4);
        t.face(k, f, V.DASH2, V.DASH);
        // the passenger looks at a step of sand cloth and the car's name in steel
        st(sand, 0.1);
        m.quad([-0.7, 0.67, -0.322], [-0.2, 0.67, -0.322], [-0.2, 0.8, -0.332], [-0.7, 0.8, -0.332]);
        st(BRIGHT, 0.2, 0.95);
        m.box(-0.45, 0.806, -0.322, 0.5, 0.006, 0.01, '');
        t.column(k, V.DASH);
        t.binnacle(k, this.hood, { skin: '#26232a', lip: ['#38343c', 0.08, 0.3], trim: [red, 0.6, 0.4], glow: [1, 0.12, 0.06] });
        // the pods: rows of rocker switches standing out from the hood
        for (const s of [-1, 1]) {
          m.move(CX + s * 0.262, 0.85, -0.235, -s * 0.5, -0.1);
          st('#26232a', 0.05, 0.3);
          t.pad(m, 0, 0.03, -0.03, 0.062, 0.12, 0.09, 0.008);
          for (let i = 0; i < 4; i++) {
            st('#0b0a0d', 0, 0.5);
            m.box(0, -0.018 + i * 0.026, 0.0155, 0.046, 0.021, 0.006, '');
            st(i === 2 && s < 0 ? [0.3, 1, 0.4] : i === 3 ? sand : red, i === 3 ? 0.5 : 1.2);
            m.box(-0.012, -0.011 + i * 0.026, 0.019, 0.012, 0.006, 0.002, '');
          }
          m.pop();
        }
        t.vent(k, 0.665, 0.775, 0.07, 0.05, 6, -0.32, '#5a5247', '#8a7c60', true);
        t.stackAt(k, this.radio, () => {
          st('#2a272e', 0.06, 0.2);
          m.box(0, -0.02, -0.05, 0.33, 0.33, 0.11, '');
          t.glass(k, this.radio.rect, [red, 0.4, 0.5], 0.003);
          // a graphic equaliser, every one of its bars lit
          st('#060507', 0, 0.7);
          m.box(0, 0.172, 0.006, 0.2, 0.058, 0.004, '');
          for (let i = 0; i < 9; i++)
            for (let j = 0; j < [3, 5, 4, 2, 4, 5, 3, 2, 1][i]; j++) {
              st(j > 3 ? red : [1, 0.62, 0.2], 1.3);
              m.box(-0.08 + i * 0.02, 0.178 + j * 0.0095, 0.0105, 0.014, 0.005, 0.001, '');
            }
          for (const s of [-1, 1]) t.knob(k, s * 0.128, 0.268, 0.006, 0.017, sand, 0.3);
          t.vent_(k, 0, 0.07, 0.25, 0.05);
        });
        // sunglasses, folded, for reasons of style only
        m.move(-0.4, 0.888, -0.44, 0.3);
        st('#0a090c', 0.02, 0.95);
        for (const s of [-1, 1]) t.pad(m, s * 0.034, 0.014, 0, 0.056, 0.026, 0.008, 0.004);
        st(GOLD, 0.2, 0.9);
        m.bar([-0.062, 0.022, 0], [0.062, 0.022, 0], 0.004, 5);
        m.bar([-0.062, 0.02, 0], [-0.03, 0.004, -0.05], 0.003, 4);
        m.bar([0.062, 0.02, 0], [0.03, 0.004, -0.054], 0.003, 4);
        m.pop();
      },
      odds(k) {
        t.demist(k, 2);
        t.cassette(k, -0.6, 0.884, -0.45, 0.4, '#1c1a20', '#d8405a');
      },
      seat(k, x) {
        const { V } = k;
        t.seatOf(k, x, {
          main: V.VELOUR,
          mid: V.VELOUR2,
          bolster: [0.085, 0.17],
          head: 'tall',
          w: 0.48,
          // sand cloth cut into blocks, one of them red
          mark(m, st) {
            for (let i = 0; i < 5; i++) {
              st(i === 4 ? '#b02c30' : i % 2 ? '#a08e6a' : V.VELOUR2, 0.14);
              t.pad(m, 0, 0.075 + i * 0.094, -0.048, 0.27, 0.082, 0.022, 0.008);
            }
          },
        });
      },
      door(k, sx) {
        const { m, st, V } = k;
        t.lockKnob(k, sx);
        st(V.VELOUR2, 0.08);
        t.onDoor(m, sx, 0.66, 0.1, -0.3, 0.55);
        st([1, 0.08, 0.04], 0.9);
        m.box(sx * 0.641, 0.775, 0.12, 0.003, 0.004, 0.8, '');
        t.armrest(k, sx, '#1a181d', 0.44, 0.735, 0.04);
      },
      wheel: {
        R: 0.184,
        r: 0.0145,
        make(m, R, r) {
          t.rim(m, R, r, () => ['#141217', 0.03, 0.35]);
          t.band(m, R, r, 86 * RAD, 94 * RAD, [[1, 0.08, 0.04], 0.6, 0.5]);
          // one broad spoke straight down, and a pad like a letterbox
          m.set('#221f26', 0.05, 0.3);
          t.spoke(m, [0, 0.01], [0, -R], 0.11, 0.07);
          for (const s of [-1, 1]) t.spoke(m, [s * 0.04, 0.0], [s * R * 0.985, 0.012], 0.02, 0.014);
          t.pad(m, 0, 0.004, -0.002, 0.17, 0.05, 0.034, 0.01);
          m.set(BRIGHT, 0.2, 0.95);
          m.box(0, 0.001, 0.0155, 0.07, 0.006, 0.002, '');
          m.set(BLACK, 0, 0.5);
          t.holes(m, [0, 0], [0, -R], [0.5, 0.66], 0.013, 0.002);
        },
      },
    };
  },
};
