// Tekkotsu Yajiri: the fast one. An arrowhead of steel plate: a nose that comes to an edge, a roof no higher than your hip, louvres where
// the back window was, and three feathers on the tail to keep it straight. At three hundred an ordinary car ends at the first wall.
// This one is meant to go on. Its worst crash does a third of anybody else's.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { DARK, HOLE, CUT, MATT, STEEL, BOLT, HOOK, BRIGHT, dim, forge, steelWheel, cabin } from './armour.js';
export default {
  id: 'yajiri',
  /** Its place in every list. A new car takes the next number */
  no: 28,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 5,
  /** What the dealer has to say about it */
  says: 'You do not stop an arrow, you wait until it has arrived. Three hundred and ten, through whatever there is. Sign here, and here.',
  /** Built to be hit (js/guard.js): the one big crash at speed, and the brakes, tyres and radiator that speed asks most of */
  armour: {
    job: 'High speed',
    all: 0.45,
    keeps: { brakes: 0.4, cooler: 0.5, tank: 0.4, fl: 0.5, fr: 0.5, rl: 0.5, rr: 0.5 },
    skin: 3,
    most: 0.33,
    ram: 1.3,
  },
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Tekkotsu Yajiri',
    jp: '鉄骨ヤジリ',
    cls: 'S',
    price: 21600000,
    kw: 452,
    kg: 1720,
    grip: 1.26,
    drive: 'rwd',
    top: 336,
    drag: 0.34,
    aero: 0.8,
    brake: 1.36,
    steer: 0.96,
    slide: 0.4,
    turbo: 0.5,
    redline: 7600,
    speeds: 6,
    voice: 'v12',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Wind tunnel twelve',
    jp: '風洞用V12',
    price: 22400000,
    desc: 'It used to turn the fan of a wind tunnel. Now it makes its own wind.',
    stats: { kw: 640, kg: 1740, grip: 1.36, top: 372, aero: 1.3, brake: 1.52, turbo: 0.4, redline: 8200, speeds: 6, voice: 'v12' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 90],
    ['speed', 300],
    ['clock', 4],
    ['chain', 18000],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      5,
      'yajiri1',
      'time',
      'w2',
      { to: { name: 'Yokohama side', jp: '横浜側', road: 'wangan', s: 11200 }, dist: 4500 },
      null,
      'Loosed',
      '放たれた矢',
      'The Wangan at night with everybody going home on it. Once the string is let go there is no more steering to speak of.',
      [],
      0.3,
      3300000,
      2400,
      { far: true, only: 'yajiri' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [5.12, 1.9, 0.08],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.14, z: 0.32, half: 0.52 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 33, fd: 3.3, diffPower: 60, camberF: -2, camberR: -1.6, springF: 138, springR: 140, arbF: 7 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 130,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.94,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.74, 0.46],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.17, h: 0.09, d: 0.16, n: 2.6, nose: [0.034, -0.01], toe: 0.1, lift: 0.02, out: 0.01, arms: 1, thick: [0.012, 0.03] },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.14, 0.03],
    rear: [0.2, 0.02],
    core: [
      [0.23, 0.03, 0, 0.26, 0.03, 0.03, 0.02],
      [0.23, 0.036, 0, 0.32, 0.03, 0.03, 0.02],
    ],
    pipe: 2.44,
    plate: [0.42, 0.01],
    hatch: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one */
  wing: { tall: 0.3 },
  /** The number plate: area, kana, number */
  tag: ['横浜33', 'や', '31-00'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { lerp, patch, both, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 4.9,
        Wd: 1.96,
        tyre: 0.335,
        kw: 1.28,
        wx: [0.795, 0.81],
        stock: 'disc',
        shell: {
          ZF: -2.46,
          ZR: 2.42,
          rc: 0.1,
          bowF: 0.34,
          bowR: 0.03,
          sill: 0.13,
          leanF: 0.5,
          leanR: 0.14,
          flare: 0.01,
          arch: 0.375,
          axles: [-1.42, 1.34],
          hub: 0.335,
          lip: 0.025,
          roll: 0.03,
          sideLean: 0.32,
          underLean: 0.06,
          twoTone: 0.26,
          W: [
            [-2.46, 0.76],
            [-1.9, 0.86],
            [-1.42, 0.91],
            [-0.3, 0.9],
            [0.6, 0.92],
            [1.34, 0.95],
            [2.42, 0.9],
          ],
          Y: [
            [-2.46, 0.4],
            [-1.9, 0.56],
            [-1.42, 0.69],
            [-0.9, 0.73],
            [0, 0.77],
            [0.9, 0.84],
            [1.5, 0.87],
            [2.42, 0.86],
          ],
          C: [
            [-2.46, 0.33],
            [-1.42, 0.54],
            [0, 0.6],
            [2.42, 0.66],
          ],
          crown: [
            [-2.46, 0.01],
            [-1.2, 0.02],
            [-0.8, 0.01],
            [2.42, 0.01],
          ],
          g: G(
            {
              zb: [-0.92, 1.9],
              zt: [-0.08, 0.52],
              crownF: 0.014,
              crownM: 0.02,
              crownR: 0.012,
              belly: 0.004,
              bowB: 0.07,
              bowT: 0.03,
              bowBr: 0.03,
              bowTr: 0.015,
            },
            [
              [-0.92, 0.71],
              [0, 0.745],
              [0.7, 0.73],
              [1.9, 0.52],
            ],
            [
              [-0.08, 0.505],
              [0.25, 0.515],
              [0.52, 0.49],
            ],
            [
              [-0.08, 1.11],
              [0.25, 1.125],
              [0.52, 1.11],
            ],
          ),
        },
        lo: MATT,
        door: [-0.74, 0.46],
        pillars: [[0.5, 0.535, [[0.012, 0.011, 0.014], 0, 0.6, 0]]],
        c: 0.68,
        ar: 0.9,
        belt: [[0.012, 0.011, 0.014], 0, 0.6, 0],
        trim: { VELOUR: '#16161b', VELOUR2: '#2a2a33', DASH: '#1d1d24', DASH2: '#3a3a46' },
        exhaust: [
          [0.2, 0.3, 2.4, 0.05],
          [0.32, 0.3, 2.4, 0.05],
        ],
        rear: 'hatch',
        tail: { s: 0.6, y: 0.58 },
        lamps: { head: [0.58, 0.42], tail: [0.6, 0.72] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE,
          NR = k.noseRound(-1.95),
          /** A flat plate lying on top of the body, from four corners [x, z] on the right, with its twin on the left */
          slab = (sx, P, dy, st) => {
            m.set(...st);
            patch(
              m,
              (a, b) => {
                const x = lerp(lerp(P[0][0], P[1][0], a), lerp(P[3][0], P[2][0], a), b),
                  z = lerp(lerp(P[0][1], P[1][1], a), lerp(P[3][1], P[2][1], a), b);
                return [sx * x, S.top(x, z) + dy, z];
              },
              [0, 0.5, 1],
              span(0, 1, coarse ? 2 : 6),
              [0, 1, 0],
              { full: true },
            );
          };
        both(sx => {
          // the edge: a blade of bare steel round the nose
          m.set(...STEEL);
          k.sweep(sx, NR, [
            [0, 0.215],
            [0.05, 0.215],
            [0.095, 0.235],
            [0.05, 0.262],
            [0, 0.268],
          ]);
          m.set(...MATT);
          k.sweep(sx, NR, [
            [0, 0.12],
            [0.06, 0.12],
            [0.07, 0.13],
            [0.03, 0.15],
            [0, 0.15],
          ]);
          m.set(...HOLE);
          k.face(sx, uF(0.06, 0.66, 5), 0.155, 0.212, 0.006);
          // lamps: one slit a side under a steel lid, two cold points in it
          m.set(...DARK);
          k.band(sx, uF(0.3, 0.84, 6), 0.33, 0.4, 0.004, { caps: false });
          m.set(LAMP, 2.2, 0.9, 10);
          k.face(sx, uF(0.36, 0.8, 5), 0.345, 0.385, 0.007);
          m.set(LAMP, 6, 0.9, 10);
          for (const s of [0.46, 0.66]) k.face(sx, uF(s, s + 0.09, 1), 0.352, 0.378, 0.01);
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.face(sx, uF(0.85, 0.96, 3), 0.345, 0.385, 0.006);
          // the facets: plates lying over the bonnet, each ending before the next begins
          slab(
            sx,
            [
              [0.05, -1.98],
              [0.5, -1.82],
              [0.56, -1.34],
              [0.05, -1.5],
            ],
            0.008,
            STEEL,
          );
          slab(
            sx,
            [
              [0.05, -1.46],
              [0.56, -1.3],
              [0.52, -1.06],
              [0.05, -1.1],
            ],
            0.008,
            MATT,
          );
          // a gill behind the front wheel, and the mouth of the intercooler ahead of the back one
          m.set(...HOLE);
          k.face(sx, uz(-1.0, -0.78, 2), 0.3, 0.56, 0.004);
          k.face(sx, uz(0.56, 0.92, 3), 0.42, u => 0.66, 0.004);
          k.hi();
          for (let i = 0; i < 4; i++) k.band(sx, uz(-1.0 + i * 0.055, -0.975 + i * 0.055, 1), 0.3, 0.56, 0.014);
          for (const y of [0.49, 0.57]) k.band(sx, uz(0.56, 0.93, 2), y, y + 0.02, 0.014, { caps: false });
          f.plate(sx, -0.72, 0.52, 0.28, 0.42, 0.012, MATT, 0.2);
          m.set(...STEEL);
          k.band(sx, uz(S.axles[0] + 0.4, S.axles[1] - 0.4, 6), 0.135, 0.175, 0.05);
          // the tail: a red line right across, broken once on each side
          m.set(...DARK);
          k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.88, 4).slice(1)], 0.64, 0.8, 0.004);
          k.cell(sx, uR(0.02, 0.5, 4), 0.695, 0.745, RED, 1.3, 12, 0.01);
          k.cell(sx, uR(0.53, 0.86, 4), 0.695, 0.745, RED, 1.6, 11, 0.01);
          k.cell(sx, uR(0.62, 0.86, 3), 0.655, 0.685, AMBER, 2.2, 13, 0.01, 0);
          // under it a dark mouth with upright blades
          m.set(...HOLE);
          k.face(sx, uR(0, 0.74, 3), 0.16, 0.38, 0.004);
          m.set(...MATT);
          for (const x of [0.1, 0.44, 0.68]) m.box(sx * x, 0.13, R - 0.02, 0.016, 0.24, 0.15, '');
          f.hook(sx * 0.56, 0.5, R - 0.02, 1);
          // a feather on each corner of the tail, its edge bright
          const fx = 0.74,
            y = S.top(fx, 2.1),
            T = 0.011,
            q = [
              [1.62, S.top(fx, 1.62) - 0.01],
              [2.36, S.top(fx, 2.3) - 0.01],
              [2.44, y + 0.23],
              [2.12, y + 0.23],
            ];
          k.hi();
          for (const s of [-1, 1]) {
            const P = q.map(([z, h], i) => [sx * (fx + (i > 1 ? 0.05 : 0)) + s * T, h, z]);
            m.quad(...(s > 0 ? [P[1], P[0], P[3], P[2]] : P));
          }
          m.set(...STEEL);
          m.bar([sx * (fx + 0.05), q[3][1], q[3][0]], [sx * (fx + 0.05), q[2][1], q[2][0]], 0.026, 5);
          m.bar([sx * fx, q[0][1] + 0.005, q[0][0]], [sx * (fx + 0.05), q[3][1], q[3][0]], 0.024, 5);
          m.bar([sx * fx, q[1][1] + 0.01, q[1][0]], [sx * (fx + 0.05), q[2][1], q[2][0]], 0.024, 5);
        });
        // the third feather, down the middle from the roof
        {
          const z0 = 1.2,
            r = h => S.rear(0, h);
          const a = r(0.72),
            b = r(0.0),
            T = 0.01;
          k.hi();
          for (const s of [-1, 1]) {
            const P = [
              [s * T, a[1] - 0.01, a[2]],
              [s * T, b[1] - 0.01, b[2] + 0.34],
              [s * T, b[1] + 0.3, b[2] + 0.44],
              [s * T, b[1] + 0.3, b[2] + 0.14],
            ];
            m.quad(...(s > 0 ? [P[1], P[0], P[3], P[2]] : P));
          }
          m.set(...STEEL);
          m.bar([0, a[1], a[2]], [0, b[1] + 0.3, b[2] + 0.14], 0.024, 5);
          m.bar([0, b[1] + 0.3, b[2] + 0.14], [0, b[1] + 0.3, b[2] + 0.44], 0.026, 5);
          m.bar([0, b[1], b[2] + 0.34], [0, b[1] + 0.3, b[2] + 0.44], 0.022, 5);
        }
        f.louvres(9, 0.1, 0.93, 0.84);
        // one yellow line over the roof: this side up
        m.set(...HOOK);
        patch(
          m,
          (a, b) => {
            const p = S.roof(a * 0.07, b);
            return [p[0], p[1] + 0.003, p[2]];
          },
          [-1, 0, 1],
          span(0.02, 0.98, 5),
          [0, 1, 0],
          { full: true },
        );
        // rivets along the blade
        if (!coarse) {
          m.set(...BOLT);
          for (const s of span(-0.6, 0.6, 9)) {
            const p = S.skin(S.uF(Math.abs(s)), 0.3, 0.004);
            m.box(Math.sign(s) * p[0], p[1] - 0.007, p[2], 0.014, 0.014, 0.012, '');
          }
          m.set(...CUT);
          m.box(0, S.top(0, -1.28) + 0.001, -1.28, 0.03, 0.006, 0.8, '');
        }
        k.plate(0.44, 0.01);
        k.plateF(0.115, F - 0.183);
      },
      wheels: { disc: { sp: [[0.3, 0.3, 0.34], 0, 0.8, 14], lip: BRIGHT } },
      wheel: steelWheel(kit, { holes: 5, r: 0.018 }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#2c2c36',
      belt: '#b01818',
      glow: [0.85, 0.12, 0.08],
      dials: [
        [0, 0.055, 0.056, [0.85, 0.06, 0.05], 2.4],
        [-0.055, -0.035, 0.03, [1, 0.55, 0.12], 1.2],
        [0.055, -0.035, 0.03, [1, 0.55, 0.12], 1.9],
      ],
      lever: [0.02, 0.18],
      wheel: { R: 0.182, r: 0.019, spokes: [0, 180, 270], mark: [0.9, 0.08, 0.05] },
      // an arrowhead under glass, on the passenger's side
      extra({ m, st }) {
        st('#6a6a74', 0.2, 0.9);
        m.tri([-0.53, 0.785, -0.312], [-0.42, 0.765, -0.312], [-0.42, 0.805, -0.312]);
        m.box(-0.385, 0.781, -0.315, 0.07, 0.008, 0.004, '');
      },
    }),
};
