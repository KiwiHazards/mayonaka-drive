// Tekkotsu Tsumuji: the one for sliding. A square saloon with its back half made of tube, built for drivers who use the wall. A roller
// lies on its side at each of the four corners, as on a toy racer: touch a wall at an angle and it rolls along it instead of biting.
// Everything that is this car alone; what the six share is in js/cars/armour.js. Listed in js/cars/index.js.
import { BLACK, DARK, CUT, MATT, TUBE, STEEL, BOLT, HOOK, BRIGHT, dim, forge, steelWheel, cabin } from './armour.js';
const ROLL = [[0.95, 0.62, 0.02], 0.2, 0.35, 0]; // the rollers' rubber
export default {
  id: 'tsumuji',
  /** Its place in every list. A new car takes the next number */
  no: 24,
  /** Where Harbour Motors lists it */
  group: 'armour',
  /** The chapter from which it stands there */
  from: 2,
  /** What the dealer has to say about it */
  says: 'Tsumuji is the wind that turns on the spot. Put the tail against the wall and leave it there. The rollers are four thousand yen each.',
  /** Built to be hit (js/guard.js): the sides, the tail and everything in the wheels */
  armour: {
    job: 'Drifting',
    all: 0.45,
    keeps: { left: 0.6, right: 0.6, rear: 0.6, steering: 0.35, damper: 0.4, shaft: 0.4, fl: 0.45, fr: 0.45, rl: 0.35, rr: 0.35 },
    skin: 2.5,
    most: 0.6,
    side: 0.45,
    tail: 0.45,
    ram: 1.1,
  },
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Tekkotsu Tsumuji',
    jp: '鉄骨ツムジ',
    cls: 'C',
    price: 3200000,
    kw: 172,
    kg: 1390,
    grip: 1.07,
    drive: 'rwd',
    top: 232,
    drag: 0.39,
    aero: 0.1,
    brake: 1.1,
    steer: 1.14,
    slide: 1,
    turbo: 0.35,
    redline: 7800,
    speeds: 5,
    voice: 'six',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Whirlwind 3.0, one big turbo',
    jp: '旋風3.0シングルターボ',
    price: 7200000,
    desc: 'Three litres, one turbo the size of a rice cooker. It arrives late and then it does not leave.',
    stats: { kw: 292, kg: 1420, grip: 1.2, top: 276, aero: 0.5, brake: 1.3, turbo: 0.7, redline: 8400, speeds: 6, voice: 'six' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 50],
    ['slide', 1200],
    ['slides', 3],
    ['chain', 12000],
  ],
  /** Its event, put at the end of EVENTS, for this car alone. o: the helpers of js/career.js */
  events: ({ ev }) => [
    ev(
      2,
      'tsumuji1',
      'drift',
      's2',
      { dist: 900 },
      null,
      'Lean on it',
      '壁と友だち',
      'Nine hundred metres of expressway with a wall on each side. Other cars keep away from it. You brought rollers.',
      [],
      0.1,
      950000,
      950,
      { target: [900, 2300, 3900], only: 'tsumuji' },
    ),
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.41, 1.83, 0.02],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js) */
  roof: { y: 1.32, z: 0.48, half: 0.58 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 50, fd: 4.4, diffPower: 75, camberF: -3, camberR: -0.6, springF: 112, springR: 96, arbF: 6, arbR: 3 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 116,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.96,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.58, 0.44],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.16, h: 0.11, d: 0.11, n: 4, nose: [0.018, -0.008], toe: 0.1, out: 0.02, arms: 1, thick: [0.018, 0.03] },
  /** Where bought parts go (js/fitted.js) */
  parts: {
    front: [0.2, 0.05],
    rear: [0.24, 0.03],
    core: [
      [0.29, 0.036, 0, 0.32, 0.03, 0.03, 0.03],
      [0.29, 0.044, 0, 0.38, 0.03, 0.03, 0.03],
    ],
    pipe: 2.18,
    plate: [0.5, 0.02],
  },
  /** Wings (js/fleet.js): tall is the height of the big one */
  wing: { tall: 0.26 },
  /** The number plate: area, kana, number */
  tag: ['横浜33', 'つ', '90-00'],
  /** The body, drawn with the tools js/fleet.js hands over */
  body: kit => {
    const { both, lathe, span, AMBER, RED, LAMP, G } = kit;
    return {
      spec: {
        L: 4.3,
        Wd: 1.84,
        tyre: 0.315,
        kw: 1.15,
        wx: [0.785, 0.79],
        stock: 'bolted',
        shell: {
          ZF: -2.08,
          ZR: 2.08,
          rc: 0.1,
          bowF: 0.05,
          bowR: 0.03,
          sill: 0.17,
          leanF: 0.07,
          leanR: 0.05,
          flare: 0,
          arch: 0.358,
          axles: [-1.28, 1.26],
          hub: 0.315,
          lip: 0.03,
          roll: 0.035,
          sideLean: 0.13,
          underLean: 0.03,
          twoTone: 0.34,
          W: [
            [-2.08, 0.79],
            [-1.28, 0.845],
            [0, 0.835],
            [1.26, 0.86],
            [2.08, 0.82],
          ],
          Y: [
            [-2.08, 0.72],
            [-1.3, 0.8],
            [-0.7, 0.85],
            [0.4, 0.875],
            [1.4, 0.915],
            [2.08, 0.915],
          ],
          C: [
            [-2.08, 0.6],
            [0, 0.68],
            [2.08, 0.72],
          ],
          crown: [
            [-2.08, 0.01],
            [-1, 0.026],
            [-0.6, 0.01],
            [2.08, 0.01],
          ],
          g: G(
            { zb: [-0.64, 1.44], zt: [-0.06, 0.98], bowB: 0.07, bowT: 0.035, bowBr: 0.04, bowTr: 0.03 },
            [
              [-0.64, 0.71],
              [0.4, 0.725],
              [1.44, 0.67],
            ],
            [
              [-0.06, 0.565],
              [0.45, 0.575],
              [0.98, 0.555],
            ],
            [
              [-0.06, 1.265],
              [0.45, 1.285],
              [0.98, 1.265],
            ],
          ),
        },
        lo: MATT,
        door: [-0.58, 0.44],
        pillars: [[0.5, 0.545, BLACK]],
        c: 0.84,
        belt: BLACK,
        trim: { VELOUR: '#1b1b21', VELOUR2: '#3a2a10', DASH: '#22222a', DASH2: '#33333c' },
        exhaust: [[0.52, 0.24, 2.1, 0.05]],
        tail: { s: 0.62, y: 0.55 },
        lamps: { head: [0.58, 0.62], tail: [0.6, 0.78] },
      },
      detail(k, S, c, at, coarse) {
        const { m, uF, uR, uz } = k,
          f = forge(kit, k, S, coarse),
          F = S.F.zE,
          R = S.R.zE,
          roller = (x, y, z) => {
            // the arm it turns on, a bolt through its middle
            m.set(...STEEL);
            m.box(x * 0.93, y - 0.052, z * 0.985, 0.17, 0.014, 0.12, '');
            m.box(x * 0.93, y + 0.046, z * 0.985, 0.17, 0.014, 0.12, '');
            m.set(...ROLL);
            m.cyl(x, y - 0.038, z, 0.082, 0.088, 0.03, coarse ? 8 : 16);
            m.cyl(x, y - 0.008, z, 0.088, 0.088, 0.016, coarse ? 8 : 16);
            m.cyl(x, y + 0.008, z, 0.088, 0.082, 0.03, coarse ? 8 : 16);
            m.set(...BOLT);
            m.cyl(x, y - 0.06, z, 0.02, 0.02, 0.13, 6);
          };
        both(sx => {
          f.arches(sx, { w: 0.5, h: 0.468, off: 0.055, n: 7 });
          // the face: a slot from corner to corner, two square lamps a side behind a steel bar
          m.set(...DARK);
          k.band(sx, [...span(0, 1, 4), ...uF(S.F.xc, 0.84, 5).slice(1)], 0.53, 0.7, 0.004);
          for (const [a, b, glow, core] of [
            [0.5, 0.67, 1.8, 5.4],
            [0.31, 0.47, 1.2, 2.8],
          ]) {
            m.set(LAMP, glow, 0.9, 10);
            k.band(sx, uF(a, b, 2), 0.555, 0.675, 0.01, { caps: false });
            m.set(LAMP, core, 0.9, 10);
            k.face(sx, uF(a + 0.05, b - 0.05, 1), 0.59, 0.64, 0.013);
          }
          m.set(dim(AMBER, 0.6), 2.4, 0.9, 13);
          k.band(sx, uF(0.7, 0.82, 4), 0.555, 0.675, 0.01);
          m.set(...TUBE);
          k.band(sx, uF(0, 0.69, 5), 0.606, 0.624, 0.024);
          // in place of bumpers: two tubes round each end, tied together
          const ring = (z, way, y, x) =>
            f.hoop(
              [
                [sx * (x + 0.05), y, z - way * 0.16],
                [sx * x, y, z + way * 0.04],
                [0, y, z + way * 0.075],
              ],
              0.03,
            );
          m.set(...TUBE);
          for (const y of [0.27, 0.43]) ring(F, -1, y, 0.72);
          for (const y of [0.3, 0.46]) ring(R, 1, y, 0.74);
          for (const x of [0.3, 0.6]) {
            m.bar([sx * x, 0.27, F - 0.06], [sx * x, 0.43, F - 0.06], 0.04, 6);
            m.bar([sx * x, 0.3, R + 0.06], [sx * x, 0.46, R + 0.06], 0.04, 6);
          }
          m.set('#030304', 0, 0.2);
          k.face(sx, uF(0, 0.66, 4), 0.2, 0.48, 0.004);
          roller(sx * 0.815, 0.35, F - 0.0);
          roller(sx * 0.825, 0.38, R + 0.0);
          // a rubbing strip of steel along the sill and another at the height of other people's bumpers
          f.plate(sx, S.axles[0] + 0.5, S.axles[1] - 0.5, 0.2, 0.31, 0.05, STEEL, 0.2);
          f.plate(sx, S.axles[0] + 0.5, S.axles[1] - 0.5, 0.5, 0.58, 0.034, MATT, 0.3);
          // the tail: four round lamps in a row of holes
          m.set(...DARK);
          k.band(sx, [...span(4, 5, 4).reverse(), ...uR(S.R.xc, 0.84, 4).slice(1)], 0.66, 0.87, 0.004);
          for (const [s, r, col, glow, mode] of [
            [0.62, 0.075, RED, 1.5, 11],
            [0.43, 0.075, RED, 1.2, 12],
            [0.27, 0.05, AMBER, 2.3, 13],
          ]) {
            k.chrome();
            k.oval(sx, q => S.uR(q), s, 0.765, r + 0.012, r + 0.012, 0.01, { n: coarse ? 10 : 18, t0: 0.84 });
            m.set(
              col.map(v => v * 0.3 + 0.004),
              glow,
              0.6,
              mode,
            );
            k.oval(sx, q => S.uR(q), s, 0.765, r, r, 0.009, { n: coarse ? 10 : 18, dome: 0.006 });
            m.set([col[0], col[1] + 0.085, col[2] + 0.045], glow * 2.1, 0.4, mode);
            k.oval(sx, q => S.uR(q), s, 0.765, r * 0.5, r * 0.5, 0.018, { n: 10 });
          }
          f.hook(sx * 0.45, 0.35, F - 0.07);
          // the frame comes out through the boot: two stays from the roof's edge to the tail
          m.set(...TUBE);
          const a = S.rear(sx * 0.82, 0.97),
            b = [sx * 0.6, S.top(0.6, 1.9) + 0.02, 1.9];
          f.hoop([[a[0], a[1] + 0.01, a[2] + 0.02], [sx * 0.58, 1.16, 1.42], b], 0.026);
          m.set(...STEEL);
          m.cyl(b[0], b[1] - 0.02, b[2], 0.05, 0.05, 0.014, 8);
          // bonnet pins
          m.set(...BOLT);
          m.cyl(sx * 0.56, S.top(0.56, -1.84) + 0.002, -1.84, 0.022, 0.018, 0.014, 8);
          // a duct for the back brakes, cut into the door's edge
          m.set('#030304', 0, 0.2);
          k.face(sx, uz(0.5, 0.72, 2), 0.63, 0.74, 0.006);
          k.hi();
          for (const y of [0.655, 0.695]) k.band(sx, uz(0.5, 0.73, 2), y, y + 0.012, 0.016, { caps: false });
        });
        // the stays are tied across, and the back window is a sheet of louvres
        m.set(...TUBE);
        m.bar([-0.58, 1.16, 1.42], [0.58, 1.16, 1.42], 0.044, 8);
        f.louvres(6, 0.12, 0.9, 0.84);
        // a hole in the bonnet, with the filter of the turbo standing out of it
        m.set(...CUT);
        m.box(0.24, S.top(0.24, -1.3) - 0.004, -1.3, 0.4, 0.014, 0.42, '');
        m.move(0.24, S.top(0.24, -1.3) + 0.0, -1.3, 0, 0, 0);
        m.set(...HOOK);
        m.cyl(0, 0, 0, 0.11, 0.1, 0.075, coarse ? 10 : 18);
        m.set(...BRIGHT);
        m.cyl(0, 0.075, 0, 0.07, 0.05, 0.016, coarse ? 8 : 14);
        m.pop();
        k.plate(0.5, 0.055);
        k.plateF(0.3, F - 0.115);
      },
      wheels: { bolted: { sp: [[0.62, 0.45, 0.2], 0, 0.8, 14], lip: BRIGHT } },
      wheel: steelWheel(kit, { holes: 6, r: 0.032 }),
    };
  },
  /** The cabin from the seat */
  cabin: t =>
    cabin(t, {
      skin2: '#1a1a20',
      belt: '#d08a10',
      cage: '#d08a10',
      dials: [
        [0, 0.055, 0.056, [0.85, 0.06, 0.05], 2.2],
        [-0.055, -0.035, 0.03, [1, 0.55, 0.12], 0.9],
        [0.055, -0.035, 0.03, [0.3, 1, 0.45], 1.6],
      ],
      lever: [0.02, 0.22],
      wheel: { R: 0.184, r: 0.018, spokes: [0, 180, 270], mark: [1, 0.7, 0.05] },
      // a handbrake as long as an arm, upright beside the wheel
      extra({ m, st }) {
        st('#d08a10', 0.12, 0.5);
        m.bar([0.1, 0.52, 0.2], [0.1, 0.84, 0.12], 0.026, 8);
        st('#0c0b0e', 0.04, 0.3);
        m.bar([0.1, 0.84, 0.12], [0.1, 0.95, 0.092], 0.042, 8);
      },
      charm({ m, st }) {
        // a used roller, kept
        st('#d08a10', 0.1, 0.3);
        m.cyl(-0.38, 0.47, 0.3, 0.08, 0.08, 0.05, 14);
      },
    }),
};
