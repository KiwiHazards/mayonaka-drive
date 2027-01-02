// Tekkotsu Kamoshika: the one for bad roads. The serow is the goat-antelope of the Japanese mountains, which stands on a cliff and looks
// at you. A tall two-door wagon on long springs, its air drawn in through two horns beside the windscreen. Kerbs, ditches, snow and
// walls of rock do very little to it: wheels, springs and shafts are those of a lorry.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { BLACK, DARK, HOLE, CUT, MATT, TUBE, STEEL, HOOK, BRIGHT, PALE, dim, forge, steelWheel, cabin } from './armour.js';
export default {
  id: 'kamoshika',
  /** Its place in every list. A new car takes the next number */
  no: 26,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 3,
  /** What the dealer has to say about it */
  says: 'The last owner drove it home from Nagano without using any roads. He apologised for the mud. We found nothing else.',
  /** Built to be hit (js/guard.js): all that stands on the ground */
  armour: {
    job: 'Bad roads',
    all: 0.42,
    keeps: { fl: 0.3, fr: 0.3, rl: 0.3, rr: 0.3, damper: 0.2, shaft: 0.3, steering: 0.5, gearbox: 0.6 },
    skin: 3,
    most: 0.6,
    ram: 1.35,
  },
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Tekkotsu Kamoshika',
    jp: '鉄骨カモシカ',
    cls: 'B',
    price: 6600000,
    kw: 214,
    kg: 1680,
    grip: 1.22,
    drive: 'awd',
    top: 226,
    drag: 0.41,
    aero: 0.1,
    brake: 1.2,
    steer: 1.06,
    slide: 0.55,
    turbo: 0.55,
    redline: 6800,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Desert six, twin turbo',
    jp: '砂漠の直六ツインターボ',
    price: 9400000,
    desc: 'It finished a race across a desert that eleven others started. There is still sand in the sump. Leave it there.',
    stats: { kw: 352, kg: 1700, grip: 1.33, top: 262, aero: 0.5, brake: 1.36, turbo: 0.5, redline: 7400, speeds: 6, voice: 'six' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 70],
    ['rain', 3],
    ['clock', 3],
    ['battle', 4],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      3,
      'kamoshika1',
      'time',
      'p5',
      { to: { name: 'Foot of the pass', jp: '月見峠の麓', road: 'pass', s: 372 }, dist: 1972 },
      null,
      'Goat path',
      'けもの道',
      'Down the lower hairpins in the rain, and somebody is timing it. Use the rock if you need something to lean on.',
      [],
      0,
      1700000,
      1400,
      { dir: -1, rain: true, only: 'kamoshika' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.29, 1.84, 0.01],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.74, z: 0.72, half: 0.58 },
  /** How much higher the outside cameras look, for a car this tall (js/main.js) */
  tall: 0.32,
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 4.5, diffPower: 45, split: 45, camberF: -1, camberR: -0.6, springF: 98, springR: 100, arbF: 4, arbR: 4 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 94,
  soft: true,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.62, 0.5],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.18, h: 0.16, d: 0.1, n: 4.4, nose: [0.014, -0.008], toe: 0.1, lift: 0.03, out: 0.03, arms: 1, thick: [0.02, 0.03] },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.4, 0.07],
    rear: [0.42, 0.05],
    core: [
      [0.46, 0.03, 0, 0.28, 0.03, 0.03, 0.03],
      [0.46, 0.036, 0, 0.34, 0.03, 0.03, 0.03],
    ],
    pipe: 2.02,
    plate: [0.56, 0.02],
    hatch: true,
  },
  /** Wings (js/fleet.js): hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number */
  tag: ['松本33', 'か', '30-99'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { both, lathe, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 4.1,
        Wd: 1.84,
        tyre: 0.385,
        kw: 1.12,
        wx: [0.765, 0.77],
        stock: 'hoof',
        shell: {
          ZF: -1.98,
          ZR: 1.94,
          rc: 0.13,
          bowF: 0.05,
          bowR: 0.025,
          sill: 0.37,
          leanF: 0.1,
          leanR: 0.05,
          flare: 0,
          arch: 0.435,
          axles: [-1.26, 1.24],
          hub: 0.385,
          lip: 0.035,
          roll: 0.04,
          sideLean: 0.1,
          underLean: 0.03,
          twoTone: 0.56,
          W: [
            [-1.98, 0.79],
            [-1.2, 0.84],
            [0, 0.845],
            [1.2, 0.85],
            [1.94, 0.825],
          ],
          Y: [
            [-1.98, 0.92],
            [-1.3, 1.0],
            [-0.7, 1.04],
            [0, 1.05],
            [1.94, 1.07],
          ],
          C: [
            [-1.98, 0.77],
            [0, 0.84],
            [1.94, 0.86],
          ],
          crown: [
            [-1.98, 0.012],
            [-1.1, 0.028],
            [-0.6, 0.012],
            [1.94, 0.01],
          ],
          g: G(
            { zb: [-0.68, 1.84], zt: [-0.2, 1.58], crownM: 0.03, bowB: 0.06, bowT: 0.035, bowBr: 0.03, bowTr: 0.02, belly: 0.008 },
            [
              [-0.68, 0.755],
              [0.4, 0.77],
              [1.84, 0.745],
            ],
            [
              [-0.2, 0.635],
              [0.6, 0.655],
              [1.58, 0.635],
            ],
            [
              [-0.2, 1.645],
              [0.6, 1.675],
              [1.58, 1.655],
            ],
          ),
        },
        lo: MATT,
        door: [-0.62, 0.5],
        pillars: [[0.49, 0.54, BLACK]],
        c: 0.9,
        ar: 0.84,
        belt: BLACK,
        belly: [1.0, 3.6],
        trim: { VELOUR: '#39404a', VELOUR2: '#8a4a22', DASH: '#3c424a', DASH2: '#2a2e35' },
        exhaust: [[0.54, 0.4, 1.96, 0.036]],
        rear: 'hatch',
        tail: { s: 0.66, y: 0.66 },
        lamps: { head: [0.57, 0.77], tail: [0.69, 0.9] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE,
          n = coarse ? 10 : 20;
        both(sx => {
          f.arches(sx, { w: 0.58, h: 0.56, off: 0.055, n: 4.5 }, MATT);
          // the face: long and narrow in the middle, two round lamps a side, the outer ones under a lid
          m.set(...DARK);
          k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.78, 5).slice(1)], 0.67, 0.87, 0.005);
          const eye = (s, r, off, o) => k.oval(sx, q => S.uF(q), s, 0.77, r, r, off, { n, ...o });
          for (const [s, r, glow, core] of [
            [0.57, 0.086, 1.8, 5.6],
            [0.37, 0.07, 1.2, 3],
          ]) {
            k.chrome();
            eye(s, r + 0.01, 0.012, { t0: 0.84 });
            m.set(LAMP, glow, 0.9, 10);
            eye(s, r, 0.011, { dome: 0.01 });
            m.set(LAMP, core, 0.9, 10);
            eye(s, r * 0.45, 0.024);
          }
          m.set(...STEEL);
          for (let i = 0; i < 3; i++) k.band(sx, uF(0.02 + i * 0.085, 0.06 + i * 0.085, 1), 0.69, 0.85, 0.018);
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.band(sx, uF(0.69, 0.79, 4), 0.72, 0.82, 0.012);
          // bumpers of folded plate, cut away at the corners for the tyres
          m.set(...MATT);
          for (const [us, y] of [
            [k.noseRound(-1.74), 0.46],
            [k.tailRound(1.72), 0.46],
          ])
            k.sweep(sx, us, [
              [0, y],
              [0.05, y],
              [0.09, y + 0.05],
              [0.09, y + 0.15],
              [0.06, y + 0.17],
              [0, y + 0.17],
            ]);
          // a hoop over the winch
          m.set(...TUBE);
          f.hoop(
            [
              [sx * 0.42, 0.6, F - 0.06],
              [sx * 0.36, 0.95, F - 0.1],
              [0, 0.95, F - 0.12],
            ],
            0.026,
          );
          f.hook(sx * 0.5, 0.53, F - 0.1);
          f.hook(sx * 0.5, 0.53, R + 0.1, 1);
          // rails along the sills, strong enough to stand the whole car on
          m.set(...TUBE);
          f.hoop(
            [
              [sx * 0.72, 0.4, -0.62],
              [sx * 0.885, 0.4, -0.54],
              [sx * 0.885, 0.4, 0.52],
              [sx * 0.72, 0.4, 0.6],
            ],
            0.034,
          );
          f.plate(sx, -0.6, 0.58, 0.59, 0.72, 0.012, MATT, 0.2);
          // the horns: air for the engine, up beside the screen and back over the roof's edge, ringed like a serow's
          const P = [
            [0.795, 1.02, -0.86],
            [0.8, 1.2, -0.72],
            [0.765, 1.46, -0.44],
            [0.725, 1.68, -0.3],
            [0.7, 1.84, -0.16],
          ];
          m.set(...MATT);
          for (let i = 0; i + 1 < P.length; i++) {
            const [a, b] = [P[i], P[i + 1]];
            m.bar([sx * a[0], a[1], a[2]], [sx * b[0], b[1], b[2]], 0.09 - i * 0.012, coarse ? 6 : 10);
          }
          m.set(...STEEL);
          if (!coarse)
            for (const [i, t] of [
              [2, 0.3],
              [2, 0.8],
              [3, 0.3],
              [3, 0.7],
            ]) {
              const p = P[i].map((v, j) => v + (P[i + 1][j] - v) * t),
                q = P[i].map((v, j) => v + (P[i + 1][j] - v) * (t + 0.1));
              m.bar([sx * p[0], p[1], p[2]], [sx * q[0], q[1], q[2]], 0.09 - i * 0.008, 10);
            }
          // mud flaps, red
          for (const q of S.axles) {
            m.set([0.5, 0.03, 0.03], 0.05, 0.3, 0);
            const z = q + S.arch + 0.07;
            f.card([sx * 0.62, 0.12, z + 0.02], [sx * 0.88, 0.12, z + 0.02], [sx * 0.88, 0.4, z], [sx * 0.62, 0.4, z]);
          }
          // the tail: tall lamps in the corners
          m.set(...DARK);
          k.band(sx, uR(0.61, 0.79, 3), 0.74, 1.01, 0.005);
          k.cell(sx, uR(0.63, 0.77, 2), 0.88, 0.995, RED, 1.4, 11, 0.012);
          k.cell(sx, uR(0.63, 0.77, 2), 0.755, 0.86, AMBER, 2.3, 13, 0.012);
          // the rack on the roof: rails on feet, slats across, four lamps along its front edge
          const y = 1.735;
          m.set(...TUBE);
          m.tube(
            [
              [sx * 0.56, y, 0.02],
              [sx * 0.58, y, 0.7],
              [sx * 0.56, y, 1.42],
            ],
            0.018,
            6,
          );
          for (const z of [0.1, 0.72, 1.34]) m.bar([sx * 0.57, y, z], [sx * 0.58, 1.655, z], 0.026, 5);
          for (const x of [0.15, 0.41]) f.lamp(sx * x, y + 0.075, -0.02, 0.066, { glow: 1.4, core: 3.8 });
        });
        m.set(...TUBE);
        for (const z of [0.02, 0.37, 0.72, 1.07, 1.42]) m.bar([-0.57, 1.735, z], [0.57, 1.735, z], 0.024, 5);
        // what is carried up there: a shovel and two cans
        m.set(...HOOK);
        for (const x of [-0.34, -0.16]) m.box(x, 1.75, 1.18, 0.15, 0.13, 0.34, '');
        m.set(...PALE);
        m.bar([0.12, 1.765, 0.4], [0.42, 1.765, 1.2], 0.028, 6);
        m.set(...STEEL);
        m.box(0.44, 1.752, 1.25, 0.17, 0.012, 0.2, '');
        // the winch: a drum between two cheeks, the cable's hook
        m.set(...STEEL);
        m.bar([-0.17, 0.685, F - 0.06], [0.17, 0.685, F - 0.06], 0.09, coarse ? 6 : 10);
        m.set(...HOLE);
        m.box(0, 0.5, F - 0.093, 0.3, 0.06, 0.006, '');
        f.skid(0.56, 0.45, F - 0.05, 0.27, F + 0.4);
        // the spare wheel on the back door
        m.move(0.05, 0.93, R, -Math.PI / 2);
        m.set('#121116', 0, 0.22);
        lathe(
          m,
          [
            [0.3, 0.02],
            [0.345, 0.05],
            [0.345, 0.17],
            [0.31, 0.2],
            [0.2, 0.2],
          ],
          coarse ? 14 : 28,
        );
        m.set(...PALE);
        lathe(
          m,
          [
            [0.2, 0.19],
            [0.13, 0.15],
            [0, 0.15],
          ],
          coarse ? 12 : 22,
        );
        m.set(...CUT);
        lathe(
          m,
          [
            [0.05, 0.152],
            [0, 0.16],
          ],
          10,
        );
        m.pop();
        // an air scoop in the bonnet
        m.set(...MATT);
        m.box(0, S.top(0, -1.2), -1.2, 0.56, 0.05, 0.34, 'f');
        m.set(...HOLE);
        m.box(0, S.top(0, -1.2), -1.34, 0.52, 0.04, 0.02, '');
        k.plate(0.5, 0.1, 0.3);
        k.plateF(0.53, F - 0.1);
      },
      wheels: { hoof: { sp: PALE, lip: BRIGHT } },
      wheel: steelWheel(kit, { holes: 10, r: 0.021 }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#2a2e35',
      belt: '#a33c14',
      glow: [0.05, 0.95, 0.78],
      dials: [
        [-0.05, 0.05, 0.04, [0.3, 1, 0.45], 1.9],
        [0.05, 0.05, 0.04, [1, 0.55, 0.12], 1.1],
        [0, -0.03, 0.03, [0.85, 0.06, 0.05], 0.7],
      ],
      lever: [0.03, 0.3],
      wheel: { R: 0.19, r: 0.019, spokes: [0, 180, 250, 290], mark: [0.9, 0.35, 0.05] },
      // a compass in oil on top of the dashboard
      extra({ m, st }) {
        st('#15161a', 0.05, 0.5);
        m.cyl(-0.18, 0.905, -0.42, 0.036, 0.03, 0.02, 12);
        st([0.3, 0.75, 0.9], 0.5, 1);
        m.cyl(-0.18, 0.925, -0.42, 0.027, 0.012, 0.026, 12);
      },
      charm({ m, st }) {
        // a rope, coiled
        st('#a33c14', 0.08, 0.2);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 2 * Math.PI,
            b = ((i + 1) / 12) * 2 * Math.PI;
          m.bar(
            [-0.4 + Math.cos(a) * 0.1, 0.46, 0.25 + Math.sin(a) * 0.1],
            [-0.4 + Math.cos(b) * 0.1, 0.46, 0.25 + Math.sin(b) * 0.1],
            0.035,
            5,
          );
        }
      },
    }),
};
