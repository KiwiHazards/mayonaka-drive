// Tekkotsu Yokozuna: the heaviest. A long black-tie saloon built for a bank that moved its director every evening by a different road.
// Two and a half tonnes, steel behind every panel, and round its nose the white rope a grand champion wears, with the folded paper.
// Nothing about it is quick but the end of an argument. It takes the least damage of any car that can be bought.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { BLACK, DARK, CUT, MATT, STEEL, BRIGHT, PALE, dim, forge, steelWheel, cabin } from './armour.js';
const ROPE = [[0.8, 0.77, 0.68], 0.05, 0.15, 0],
  GROOVE = [[0.3, 0.27, 0.22], 0, 0.1, 0],
  PAPER = [[0.92, 0.91, 0.88], 0.14, 0.1, 0];
export default {
  id: 'yokozuna',
  /** Its place in every list. A new car takes the next number */
  no: 27,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 4,
  /** What the dealer has to say about it */
  says: 'A lorry ran into it once, in Kawasaki. We sent flowers to the lorry. Please do not lean on the doors: they are very heavy.',
  /** Built to be hit (js/guard.js): everything, from everywhere */
  armour: {
    job: 'Taking everything',
    all: 0.25,
    keeps: { front: 0.8, rear: 0.8, left: 0.8, right: 0.8, fl: 0.7, fr: 0.7, rl: 0.7, rr: 0.7 },
    skin: 4,
    most: 0.45,
    ram: 1.6,
  },
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Tekkotsu Yokozuna',
    jp: '鉄骨横綱',
    cls: 'B',
    price: 13800000,
    kw: 330,
    kg: 2560,
    grip: 1.17,
    drive: 'rwd',
    top: 254,
    drag: 0.39,
    aero: 0.1,
    brake: 1.18,
    steer: 0.86,
    slide: 0.4,
    turbo: 0.2,
    redline: 6400,
    speeds: 5,
    voice: 'v12',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Grand champion twelve',
    jp: '大横綱V12ツインターボ',
    price: 14600000,
    desc: 'The same twelve cylinders, with two turbos and nobody left to say no. It bows first. Then it moves.',
    stats: { kw: 560, kg: 2600, grip: 1.27, top: 292, aero: 0.4, brake: 1.36, turbo: 0.45, redline: 6800, speeds: 6, voice: 'v12' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['battle', 5],
    ['speed', 235],
    ['clock', 2],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, SHAKE }) => [
    ev(
      4,
      'yokozuna1',
      'shake',
      'c3',
      SHAKE(3, 'harumi', 3, 140, 210, 330),
      null,
      'Out of the ring',
      '押し出し',
      'Their heaviest cars, three times over. Whoever is pushed out of the ring has lost, and you weigh two and a half tonnes.',
      [],
      0.3,
      2900000,
      2100,
      { only: 'yokozuna' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [5.22, 1.96, 0.05],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.54, z: 0.6, half: 0.66 },
  /** How much higher the outside cameras look (js/main.js) */
  tall: 0.14,
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 36, fd: 3.6, diffPower: 35, camberF: -0.8, camberR: -0.6, springF: 126, springR: 124, arbF: 6, arbR: 5 },
  /** How it rides for a passenger (js/taxi.js) */
  comfort: 76,
  soft: true,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.66, 0.36],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.18, h: 0.13, d: 0.12, n: 3.4, nose: [0.018, -0.008], toe: 0.1, out: 0.02, arms: 1, thick: [0.02, 0.03], rim: 'chrome' },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.24, 0.07],
    rear: [0.26, 0.05],
    core: [
      [0.32, 0.03, 0, 0.3, 0.03, 0.03, 0.03],
      [0.32, 0.036, 0, 0.36, 0.03, 0.03, 0.03],
    ],
    pipe: 2.51,
    plate: [0.52, 0.02],
  },
  /** Wings (js/fleet.js): tall is the height of the big one */
  wing: { tall: 0.2 },
  /** The number plate: area, kana, number */
  tag: ['品川33', 'よ', '・・・1'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { lerp, both, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 5.1,
        Wd: 1.96,
        tyre: 0.35,
        kw: 1.15,
        wx: [0.81, 0.815],
        stock: 'bank',
        shell: {
          ZF: -2.47,
          ZR: 2.46,
          rc: 0.15,
          bowF: 0.04,
          bowR: 0.04,
          sill: 0.21,
          leanF: 0.02,
          leanR: 0.08,
          flare: 0.018,
          arch: 0.39,
          axles: [-1.64, 1.56],
          hub: 0.35,
          lip: 0.05,
          roll: 0.06,
          sideLean: 0.1,
          underLean: 0.03,
          twoTone: 0.36,
          W: [
            [-2.47, 0.9],
            [-1.6, 0.94],
            [0, 0.945],
            [1.5, 0.95],
            [2.46, 0.91],
          ],
          Y: [
            [-2.47, 0.9],
            [-1.4, 0.955],
            [-0.7, 0.985],
            [0.4, 1.0],
            [1.6, 1.0],
            [2.46, 0.96],
          ],
          C: [
            [-2.47, 0.74],
            [0, 0.79],
            [2.46, 0.79],
          ],
          crown: [
            [-2.47, 0.02],
            [-1.4, 0.035],
            [-0.7, 0.014],
            [2.46, 0.02],
          ],
          g: G(
            { zb: [-0.72, 1.76], zt: [-0.14, 1.3], crownM: 0.036, bowB: 0.08, bowT: 0.04, bowBr: 0.06, bowTr: 0.03 },
            [
              [-0.72, 0.795],
              [0.4, 0.815],
              [1.76, 0.76],
            ],
            [
              [-0.14, 0.635],
              [0.6, 0.65],
              [1.3, 0.625],
            ],
            [
              [-0.14, 1.475],
              [0.6, 1.505],
              [1.3, 1.48],
            ],
          ),
        },
        door: [-0.66, 0.36],
        pillars: [[0.415, 0.475, BLACK]],
        c: 0.8,
        ar: 0.88,
        belt: BRIGHT,
        trim: { VELOUR: '#4a1620', VELOUR2: '#6a2430', DASH: '#3a2018', DASH2: '#5a3424' },
        exhaust: [
          [0.36, 0.25, 2.46, 0.04],
          [0.48, 0.25, 2.46, 0.04],
        ],
        tail: { s: 0.68, y: 0.6 },
        lamps: { head: [0.66, 0.74], tail: [0.7, 0.74] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE;
        both(sx => {
          // the face: a tall grille like the gate of a bank, two square lamps a side in bright frames
          k.chrome();
          k.band(sx, uF(0, 0.36, 3), 0.5, 0.875, 0.03);
          m.set(...DARK);
          k.band(sx, uF(0, 0.325, 3), 0.535, 0.84, 0.033, { caps: false });
          m.set(...BRIGHT);
          for (let i = 0; i < 6; i++) k.band(sx, uF(0.018 + i * 0.053, 0.042 + i * 0.053, 1), 0.54, 0.835, 0.05);
          m.set(...DARK);
          k.band(sx, uF(0.4, 0.87, 5), 0.62, 0.85, 0.005);
          for (const [a, b, glow, core] of [
            [0.62, 0.8, 1.8, 5.4],
            [0.42, 0.59, 1.2, 2.8],
          ]) {
            k.chrome();
            k.band(sx, uF(a, b, 2), 0.645, 0.825, 0.011);
            m.set(LAMP, glow, 0.9, 10);
            k.face(sx, uF(a + 0.014, b - 0.014, 2), 0.66, 0.81, 0.014);
            m.set(LAMP, core, 0.9, 10);
            k.face(sx, uF(a + 0.055, b - 0.055, 1), 0.7, 0.77, 0.017);
          }
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.band(sx, uF(0.83, 0.95, 4), 0.66, 0.81, 0.012);
          // bumpers: a girder in chrome, and a black one under it
          for (const [us, y] of [
            [k.noseRound(-2.18), 0.37],
            [k.tailRound(2.16), 0.39],
          ]) {
            k.chrome();
            k.sweep(sx, us, [
              [0, y],
              [0.07, y],
              [0.095, y + 0.02],
              [0.095, y + 0.085],
              [0.07, y + 0.105],
              [0, y + 0.105],
            ]);
            m.set(...MATT);
            k.sweep(sx, us, [
              [0, y - 0.13],
              [0.05, y - 0.13],
              [0.07, y - 0.1],
              [0.07, y - 0.002],
              [0, y - 0.002],
            ]);
          }
          // the flank: two plates a hand wide from wheel to wheel, one bright line over them
          const [z0, z1] = [S.axles[0] + 0.47, S.axles[1] - 0.47];
          f.plate(sx, z0, z1, 0.37, 0.54, 0.022, null, 0.22);
          m.set(...MATT);
          k.band(sx, uz(z0, z1, 4), 0.235, 0.355, 0.03);
          k.chrome();
          k.band(sx, uz(S.axles[0] + 0.42, S.axles[1] - 0.42, 8), 0.6, 0.618, 0.014);
          k.band(sx, uz(-2.2, S.axles[0] - 0.42, 3), 0.6, 0.618, 0.014);
          k.band(sx, uz(S.axles[1] + 0.42, 2.18, 3), 0.6, 0.618, 0.014);
          // the back door, as the front one
          m.set(...CUT);
          for (const z of [1.16])
            S.line(
              m,
              sx,
              [
                [z, 0.55],
                [z, 0.94],
              ],
              0.013,
            );
          m.set(...DARK);
          k.face(sx, uz(0.86, 1.06, 2), 0.81, 0.855, 0.003);
          k.chrome();
          k.band(sx, uz(0.875, 1.045, 2), 0.825, 0.85, 0.014);
          // steel lids over the lower part of the side windows: what is left is a slit
          m.set(...BLACK);
          for (const [a, b] of [
            [0.1, 0.4],
            [0.49, 0.78],
          ])
            kit.patch(
              m,
              (s, h) => {
                const p = S.side(s, h);
                return [sx * (p[0] + 0.014), p[1], p[2]];
              },
              span(a, b, 3),
              [0.02, 0.26],
              [sx, 0.3, 0],
            );
          // the tail: a red bar across it in a bright frame, cut into blocks
          k.chrome();
          k.band(sx, uR(0.36, 0.9, 5), 0.63, 0.85, 0.005);
          m.set(...DARK);
          k.band(sx, uR(0.375, 0.885, 5), 0.645, 0.835, 0.008);
          for (const [a, b, col, glow, mode] of [
            [0.73, 0.87, RED, 1.4, 11],
            [0.57, 0.71, RED, 1.2, 12],
            [0.39, 0.55, AMBER, 2.2, 13],
          ])
            k.cell(sx, uR(a, b, 2), 0.66, 0.82, col, glow, mode, 0.014);
          // two small flags on the wings, as for an ambassador
          const fx = 0.8,
            fz = -2.17,
            fy = S.top(fx, fz);
          k.chrome();
          m.bar([sx * fx, fy - 0.01, fz], [sx * fx, fy + 0.27, fz], 0.01, 5);
          m.set(...PAPER);
          f.card([sx * fx, fy + 0.14, fz], [sx * fx, fy + 0.15, fz + 0.17], [sx * fx, fy + 0.26, fz + 0.17], [sx * fx, fy + 0.26, fz]);
          m.set([0.75, 0.03, 0.05], 0.14, 0.2, 0);
          for (const d of [-0.003, 0.003])
            kit.patch(
              m,
              (a, t) => [sx * fx + d, fy + 0.203 + Math.sin(a) * 0.033 * t, fz + 0.085 + Math.cos(a) * 0.033 * t],
              span(0, 2 * Math.PI, 10),
              [1, 0.02],
              [d, 0, 0],
              { full: true },
            );
        });
        // the rope: thick in the middle, thin at the ends, twisted, lying over the girder
        const n = coarse ? 9 : 22,
          at_ = t => {
            const x = lerp(-0.84, 0.84, t),
              u = Math.abs(x);
            return [x, 0.475 + 0.045 * (u / 0.84) ** 2, F - 0.1 + 0.05 * (u / 0.84) ** 2, 0.042 + 0.034 * (1 - (u / 0.84) ** 2)];
          };
        for (let i = 0; i < n; i++) {
          const a = at_(i / n),
            b = at_((i + 1) / n);
          m.set(...ROPE);
          m.bar([a[0], a[1], a[2]], [b[0] + 0.01, b[1], b[2]], (a[3] + b[3]) * 0.94, coarse ? 6 : 9);
          if (coarse) continue;
          // the lay of it: one raised strand across each turn, a dark groove beside it
          const r = (a[3] + b[3]) / 2;
          m.bar([a[0] - 0.01, a[1] - r * 0.85, a[2] - r * 0.62], [b[0], b[1] + r * 0.85, b[2] - r * 0.62], 0.034, 5);
          m.set(...GROOVE);
          m.bar([a[0] + 0.018, a[1] - r * 0.8, a[2] - r * 0.66], [b[0] + 0.028, b[1] + r * 0.8, b[2] - r * 0.66], 0.011, 4);
        }
        // five strips of folded paper hang from it
        m.set(...PAPER);
        for (const x of [-0.56, -0.28, 0, 0.28, 0.56]) {
          const [, y, z, r] = at_((x + 0.84) / 1.68);
          for (let i = 0; i < 3; i++) {
            const q = x + (i % 2 ? 0.022 : -0.022),
              t = y - r * 0.7 - i * 0.055;
            f.card(
              [q - 0.03, t - 0.066, z - r - 0.004 - i * 0.003],
              [q + 0.03, t - 0.05, z - r - 0.004 - i * 0.003],
              [q + 0.03, t + 0.012, z - r - 0.002],
              [q - 0.03, t - 0.004, z - r - 0.002],
            );
          }
        }
        // a bright spear down the middle of the bonnet
        k.chrome();
        k.top(
          span(k.eF(0) + 0.03, k.scr(0) - 0.12, 6).map(z => [0, z]),
          0.016,
          0.008,
        );
        m.bar([0, S.top(0, -2.31), -2.31], [0, S.top(0, -2.31) + 0.07, -2.27], 0.022, 6);
        // a steel lid over the lower half of the back window too
        m.set(...BLACK);
        kit.patch(
          m,
          (a, h) => {
            const p = S.rear(a, h);
            return [p[0], p[1] + 0.012, p[2] + 0.012];
          },
          span(-0.84, 0.84, 6),
          [0.03, 0.3],
          [0, 1, 1],
        );
        k.plate(0.52, 0.02);
        k.plateF(0.2, F - 0.08);
      },
      wheels: { bank: { sp: [[0.05, 0.05, 0.06], 0, 0.85, 14], lip: BRIGHT } },
      wheel: steelWheel(kit, { holes: 12, r: 0.016 }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#5a3424',
      belt: '#1c1a20',
      cage: '#2a1a14',
      glow: [1, 0.72, 0.35],
      dials: [
        [-0.055, 0.03, 0.045, [1, 0.72, 0.35], 2.1],
        [0.055, 0.03, 0.045, [1, 0.72, 0.35], 1.1],
      ],
      lever: null,
      wheel: { R: 0.198, r: 0.016, col: '#5a2c18', gloss: 0.8, spokes: [0, 180], mark: null },
      // a telephone, corded, in the director's colour
      extra({ m, st }) {
        st('#0e0c10', 0.05, 0.6);
        m.box(-0.17, 0.5, 0.16, 0.1, 0.05, 0.2, '');
        st('#4a1620', 0.08, 0.6);
        m.bar([-0.17, 0.575, 0.08], [-0.17, 0.575, 0.24], 0.032, 8);
        for (const z of [0.08, 0.24]) m.bar([-0.17, 0.55, z], [-0.17, 0.59, z], 0.046, 8);
      },
      charm({ m, st }) {
        // a referee's fan on the seat
        st('#2a1a14', 0.05, 0.7);
        m.cyl(-0.38, 0.47, 0.3, 0.085, 0.085, 0.01, 16);
        m.bar([-0.38, 0.475, 0.38], [-0.38, 0.475, 0.52], 0.014, 5);
        st([0.62, 0.42, 0.14], 0.2, 0.7);
        m.cyl(-0.38, 0.481, 0.3, 0.03, 0.03, 0.004, 12);
      },
    }),
};
