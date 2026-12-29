// Ginza Royale: the big saloon. Its body is the first coupe of js/cars.js, which casual mode drives.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and js/cars.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'royale',
  /** Its place in every list. A new car takes the next number */
  no: 3,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Ginza Royale',
    jp: '銀座ロイヤル',
    cls: 'C',
    price: 1800000,
    kw: 150,
    kg: 1380,
    grip: 1.08,
    drive: 'rwd',
    top: 230,
    drag: 0.39,
    aero: 0.1,
    brake: 1.08,
    steer: 0.9,
    slide: 0.45,
    turbo: 0.2,
    redline: 6500,
    speeds: 5,
    voice: 'six',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Last train V8',
    jp: '終電V8',
    price: 5600000,
    desc: 'Eight big cylinders that were meant for a night express coach.',
    stats: {
      kw: 305,
      kg: 1440,
      grip: 1.18,
      top: 276,
      aero: 0.35,
      brake: 1.28,
      steer: 0.98,
      turbo: 0.1,
      redline: 7200,
      speeds: 6,
      voice: 'vee',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['tofu', 3],
    ['speed', 200],
    ['battle', 2],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.68, 1.73, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.35, z: 0.36, half: 0.56 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 36, fd: 3.7, diffPower: 30, springF: 90, springR: 90, arbF: 4, arbR: 4 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js); soft: it forgives a sleeper */
  comfort: 90,
  soft: true,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.925,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.66, 0.55],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.186, h: 0.115, d: 0.1, n: 3.4, nose: [0.02, -0.006], toe: 0.1, arms: 1, thick: [0.02, 0.036], foot: -0.62, rim: 'chrome' },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.175, 0.072],
    rear: [0.22, 0.09],
    core: [
      [0.258, 0.026, 0, 0.29, 0.099, 0.115, 0],
      [0.257, 0.031, 0, 0.312, 0.099, 0.115, 0.015],
    ],
    pipe: 2.358,
    plate: [0.335, 0, 0.33, 2.3215],
    thin: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.2 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.56, 0.6], tail: [0.56, 0.74] },
};
