// Tekkotsu Kabuto: the small one. A kei four-wheel drive in the shape of a rhinoceros beetle: upright, short, a box on tall tyres, and
// over the bonnet the horn, which is the top of its bull bar. Cheap, slow, and hard to hurt. The first car of Tekkotsu Works.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { BLACK, DARK, MATT, TUBE, STEEL, HOOK, BRIGHT, PALE, dim, forge, steelWheel, cabin } from './armour.js';
export default {
  id: 'kabuto',
  /** Its place in every list. A new car takes the next number */
  no: 23,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 1,
  /** What the dealer has to say about it */
  says: 'Small boys keep them in jars. This one you keep in the garage. Drive it into things: that is what the horn is for.',
  /** Built to be hit (js/guard.js): how much of each blow gets through, and what it is best at */
  armour: {
    job: 'The first one',
    all: 0.5,
    keeps: { front: 0.7, cooler: 0.6 },
    skin: 2,
    most: 0.7,
    ram: 1.25,
  },
  /** Its row in CAR_STATS (js/career.js). top is its gearing, real what it reaches */
  stats: {
    name: 'Tekkotsu Kabuto',
    jp: '鉄骨カブト',
    cls: 'D',
    price: 980000,
    kw: 66,
    kg: 980,
    grip: 1.07,
    drive: 'awd',
    top: 184,
    real: 152,
    drag: 0.42,
    aero: 0,
    brake: 1.04,
    steer: 1.14,
    slide: 0.6,
    turbo: 0.5,
    redline: 8000,
    speeds: 5,
    voice: 'kei',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Fire pump triple',
    jp: '消防ポンプの三気筒',
    price: 3900000,
    desc: 'Three cylinders from a fire pump, and a blower that was never meant for the road. It still thinks there is a fire.',
    stats: { kw: 182, kg: 990, grip: 1.3, top: 256, aero: 0.3, brake: 1.25, turbo: 0.4, redline: 8600, speeds: 6, voice: 'triple' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 30],
    ['battle', 3],
    ['rain', 2],
    ['chain', 5000],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev, COURSE }) => [
    ev(
      1,
      'kabuto1',
      'race',
      'd1',
      COURSE('d1', 2, 1971, 'chuo', 'yasukuni', 'hibiya', 'harumi', 'chuo'),
      null,
      'Beetle wrestling',
      'カブト相撲',
      'Four Kabuto, two laps of closed streets, and one branch to sit on. Pushing is the whole idea.',
      ['riku', 'taichi', 'saeko'],
      0,
      480000,
      450,
      { only: 'kabuto', fleet: 'kabuto', keen: 1.05 },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.58, 1.49, 0.02],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.64, z: 0.56, half: 0.6 },
  /** How much higher the outside cameras look, for a car this tall (js/main.js) */
  tall: 0.2,
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 42, fd: 4.9, diffPower: 30, split: 42, camberF: -0.6, camberR: -0.2, springF: 92, springR: 98, arbF: 4, arbR: 3 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 112,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.9,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.56, 0.42],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.14, h: 0.17, d: 0.07, n: 5, nose: [0.006, -0.004], toe: 0.1, lift: 0.05, out: 0.03, arms: 2, thick: [0.012, 0.016] },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.36, 0.07],
    rear: [0.38, 0.05],
    core: [
      [0.46, 0.03, 0, 0.24, 0.006, 0.006, 0.04],
      [0.46, 0.036, 0, 0.3, 0.006, 0.006, 0.05],
    ],
    pipe: 1.68,
    plate: [0.56, 0.02, 0.28],
    small: true,
    hatch: true,
  },
  /** Wings (js/fleet.js): hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** The number plate: area, kana, number, ground, letters */
  tag: ['足立50', 'か', '・・64', '#f2c81e', '#17130a'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { both, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 3.3,
        Wd: 1.48,
        tyre: 0.33,
        kw: 0.86,
        wx: [0.615, 0.62],
        stock: 'beetle',
        shell: {
          ZF: -1.6,
          ZR: 1.6,
          rc: 0.09,
          bowF: 0.03,
          bowR: 0.02,
          sill: 0.34,
          leanF: 0.06,
          leanR: 0.03,
          flare: 0,
          arch: 0.37,
          axles: [-1.04, 1.06],
          hub: 0.33,
          lip: 0.025,
          roll: 0.03,
          sideLean: 0.05,
          underLean: 0.03,
          twoTone: 0.52,
          W: [
            [-1.6, 0.65],
            [-0.9, 0.685],
            [0, 0.69],
            [1.6, 0.68],
          ],
          Y: [
            [-1.6, 0.93],
            [-0.7, 0.99],
            [0, 1.005],
            [1.6, 1.01],
          ],
          C: [
            [-1.6, 0.79],
            [1.6, 0.82],
          ],
          crown: [
            [-1.6, 0.012],
            [-0.9, 0.022],
            [-0.5, 0.01],
            [1.6, 0.008],
          ],
          g: G(
            { zb: [-0.58, 1.52], zt: [-0.36, 1.45], crownM: 0.024, bowB: 0.04, bowT: 0.025, bowBr: 0.02, bowTr: 0.015, belly: 0.006 },
            [
              [-0.58, 0.62],
              [0.4, 0.635],
              [1.52, 0.625],
            ],
            [
              [-0.36, 0.565],
              [0.5, 0.58],
              [1.45, 0.57],
            ],
            [
              [-0.36, 1.59],
              [0.5, 1.615],
              [1.45, 1.6],
            ],
          ),
        },
        lo: MATT,
        door: [-0.56, 0.42],
        pillars: [[0.5, 0.55, BLACK]],
        c: 0.9,
        ar: 0.8,
        belt: BLACK,
        roof: PALE,
        belly: [0.9, 2.9],
        trim: { VELOUR: '#3b3a30', VELOUR2: '#6b5f35', DASH: '#4a4d42', DASH2: '#33352e' },
        exhaust: [[0.44, 0.33, 1.62, 0.026]],
        rear: 'hatch',
        tail: { s: 0.52, y: 0.62 },
        lamps: { head: [0.45, 0.76], tail: [0.56, 0.86] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE,
          N = coarse ? 12 : 22;
        both(sx => {
          f.arches(sx, { w: 0.5, h: 0.49, off: 0.05, n: 6 }, MATT);
          // the face: a pale mask with two round eyes set wide apart, teeth between them
          m.set(...DARK);
          k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.64, 4).slice(1)], 0.64, 0.88, 0.005);
          const eye = (r, off, o) => k.oval(sx, q => S.uF(q), 0.45, 0.76, r, r, off, { n: N, ...o });
          k.chrome();
          eye(0.108, 0.012, { t0: 0.84 });
          m.set(LAMP, 1.8, 0.9, 10);
          eye(0.092, 0.011, { dome: 0.012 });
          m.set(LAMP, 5.6, 0.9, 10);
          eye(0.042, 0.026);
          m.set(...PALE);
          for (let i = 0; i < 4; i++) k.band(sx, uF(0.03 + i * 0.075, 0.072 + i * 0.075, 1), 0.665, 0.855, 0.016);
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.band(sx, uF(0.585, 0.66, 3), 0.71, 0.81, 0.012);
          // bumpers: a length of steel channel at each end
          m.set(...TUBE);
          for (const us of [k.noseRound(-1.46), k.tailRound(1.46)])
            k.sweep(sx, us, [
              [0, 0.4],
              [0.07, 0.4],
              [0.085, 0.415],
              [0.085, 0.555],
              [0.07, 0.57],
              [0, 0.57],
            ]);
          // the bull bar stands on it, and grows into the horn
          f.hoop(
            [
              [sx * 0.34, 0.5, F - 0.08],
              [sx * 0.34, 0.86, F - 0.11],
              [sx * 0.24, 0.98, F - 0.09],
              [0, 0.98, F - 0.1],
            ],
            0.024,
          );
          // the flank: one riveted plate between the boxes, a step under the door
          f.plate(sx, -0.53, 0.55, 0.56, 0.72, 0.012, MATT);
          m.set(...TUBE);
          f.hoop(
            [
              [sx * 0.6, 0.34, -0.5],
              [sx * 0.72, 0.34, -0.44],
              [sx * 0.72, 0.34, 0.46],
              [sx * 0.6, 0.34, 0.52],
            ],
            0.026,
          );
          // the tail: a square lamp at each corner, red over amber
          m.set(...DARK);
          k.band(sx, uR(0.47, 0.65, 3), 0.72, 0.95, 0.005);
          k.cell(sx, uR(0.49, 0.63, 2), 0.83, 0.935, RED, 1.4, 11, 0.012);
          k.cell(sx, uR(0.49, 0.63, 2), 0.735, 0.815, AMBER, 2.3, 13, 0.012);
          f.hook(sx * 0.36, 0.43, F - 0.1);
          f.hook(sx * 0.36, 0.43, R + 0.1, 1);
          // gutters, as on a tin box
          m.set(...PALE);
          m.tube(
            span(0.02, 1, coarse ? 3 : 7).map(s => {
              const p = S.side(s, 1);
              return [sx * (p[0] + 0.014), p[1] - 0.006, p[2]];
            }),
            0.012,
            5,
          );
          // the horn's fork: two points, each forked again
          m.set(...TUBE);
          m.tube(
            [
              [0, 1.19, F - 0.16],
              [sx * 0.085, 1.29, F - 0.15],
              [sx * 0.15, 1.41, F - 0.1],
            ],
            0.022,
            7,
          );
          m.bar([sx * 0.085, 1.29, F - 0.15], [sx * 0.05, 1.4, F - 0.11], 0.032, 6);
        });
        // the horn: up from the bar, forward, and then back towards the glass
        m.set(...TUBE);
        m.tube(
          [
            [0, 0.56, F - 0.09],
            [0, 0.84, F - 0.13],
            [0, 1.04, F - 0.17],
            [0, 1.19, F - 0.16],
          ],
          0.032,
          8,
        );
        m.set(...HOOK);
        m.bar([0, 1.0, F - 0.163], [0, 1.05, F - 0.17], 0.076, 8);
        // two lamps on the bar, yellow
        for (const s of [-1, 1]) f.lamp(s * 0.17, 0.98 + 0.085, F - 0.12, 0.066, { glow: 1.4, core: 3.4, col: [1, 0.8, 0.3] });
        f.skid(0.5, 0.4, F - 0.05, 0.25, F + 0.34);
        // the spare wheel under its cover on the back door
        m.move(-0.1, 0.83, R + 0.0, -Math.PI / 2);
        m.set(...MATT);
        kit.lathe(
          m,
          [
            [0.27, 0.0],
            [0.29, 0.03],
            [0.29, 0.13],
            [0.25, 0.155],
          ],
          coarse ? 14 : 26,
        );
        m.set(...PALE);
        kit.lathe(
          m,
          [
            [0.25, 0.155],
            [0, 0.16],
          ],
          coarse ? 14 : 26,
        );
        m.pop();
        m.set(...STEEL);
        m.box(0, S.top(0, -1.1) + 0.001, -1.1, 0.34, 0.02, 0.26, '');
        k.plate(0.56, 0.085, 0.28);
        k.plateF(0.4, F - 0.09);
      },
      wheels: { beetle: { sp: PALE, lip: PALE } },
      wheel: steelWheel(kit, { holes: 8, ring: null, r: 0.022 }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#33352e',
      belt: '#c8a21c',
      glow: [0.3, 1, 0.45],
      dials: [
        [-0.05, 0.03, 0.042, [1, 0.55, 0.12], 2],
        [0.05, 0.03, 0.042, [0.3, 1, 0.45], 1.2],
      ],
      lever: [0.03, 0.26],
      knob: '#c8a21c',
      wheel: { R: 0.19, r: 0.016, spokes: [30, 150, 270], mark: null },
      // a beetle on the dashboard, a real one's shell
      extra({ m, st }) {
        st('#2a1208', 0.05, 0.9);
        m.box(-0.34, 0.905, -0.43, 0.05, 0.02, 0.07, '');
        m.box(-0.34, 0.905, -0.475, 0.03, 0.016, 0.03, '');
        m.bar([-0.34, 0.918, -0.485], [-0.34, 0.945, -0.52], 0.007, 5);
        for (const s of [-1, 1]) m.bar([-0.34, 0.945, -0.52], [-0.34 + s * 0.012, 0.958, -0.522], 0.005, 4);
      },
      charm({ m, st }) {
        // an insect net along the floor
        st('#b98a4a', 0.05, 0.3);
        m.bar([-0.56, 0.5, 0.35], [-0.3, 0.5, -0.2], 0.014, 6);
      },
    }),
};
