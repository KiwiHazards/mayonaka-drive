// Hoshi Momo Turbo: a boxy kei hatch, front drive, the cheapest way in.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'momo',
  /** Its place in every list. A new car takes the next number */
  no: 1,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hoshi Momo Turbo',
    jp: '星モモ ターボ',
    cls: 'D',
    price: 480000,
    kw: 52,
    kg: 650,
    grip: 1.04,
    drive: 'fwd',
    top: 185,
    drag: 0.33,
    aero: 0,
    brake: 1,
    steer: 1.18,
    slide: 0.2,
    turbo: 0.55,
    redline: 8000,
    speeds: 5,
    voice: 'kei',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Lunchbox rotary',
    jp: '弁当箱ロータリー',
    price: 4200000,
    desc: 'A small twin rotary where the back seat was. It drives the rear wheels now.',
    stats: {
      kw: 145,
      kg: 705,
      grip: 1.24,
      drive: 'rwd',
      top: 272,
      aero: 0.35,
      brake: 1.25,
      steer: 1.12,
      slide: 0.35,
      turbo: 0.3,
      redline: 9500,
      speeds: 6,
      voice: 'rotary',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 30],
    ['tofu', 2],
    ['limit', 3],
    ['chain', 4000],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [3.47, 1.53, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.37, z: 0.56, half: 0.6 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 4.45, diffPower: 20, camberF: -1.2, presF: 2, presR: 1.9 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.845,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.74, 0.38],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.15, h: 0.112, d: 0.08, n: 2.7, nose: [0.012, -0.004], toe: 0.1, arms: 1, thick: [0.017, 0.026], rim: 'chrome' },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.2, 0.078],
    rear: [0.23, 0.074],
    core: [
      [0.246, 0.026, 0, 0.2, 0.058, 0.069, 0.04],
      [0.246, 0.03, 0, 0.215, 0.055, 0.069, 0.04],
    ],
    pipe: 1.778,
    plate: [0.545, 0, 0.3],
    small: true,
    scoopAt: [-1.375, 0.45, 0.27, 0.088],
    hatch: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { hatch: true },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.5, 0.615], tail: [0.63, 0.72] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.7, y: 0.52 },
};
