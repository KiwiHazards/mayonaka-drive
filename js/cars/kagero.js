// Kitano Kagero 180: a turbo coupe with pop-up lamps, the one that slides.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'kagero',
  /** Its place in every list. A new car takes the next number */
  no: 4,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Kitano Kagero 180',
    jp: '北野カゲロウ180',
    cls: 'C',
    price: 2600000,
    kw: 155,
    kg: 1200,
    grip: 1.12,
    drive: 'rwd',
    top: 240,
    drag: 0.37,
    aero: 0.15,
    brake: 1.12,
    steer: 1.12,
    slide: 0.95,
    turbo: 0.5,
    redline: 7400,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Heat haze twin six',
    jp: '陽炎ツインシックス',
    price: 6000000,
    desc: 'The six from a Raiden works car, with two turbos and no patience.',
    stats: {
      kw: 236,
      kg: 1225,
      grip: 1.2,
      top: 280,
      aero: 0.4,
      brake: 1.27,
      slide: 0.85,
      turbo: 0.6,
      redline: 8000,
      speeds: 6,
      voice: 'six',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 50],
    ['slide', 1000],
    ['chain', 10000],
    ['slides', 3],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.6, 1.73, 0.01],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.29, z: 0.4, half: 0.56 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 42, fd: 4.1, diffPower: 55 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.975,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.62, 0.58],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.185, h: 0.1, d: 0.135, n: 3.1, nose: [0.034, -0.012], toe: 0.14, arms: 1, thick: [0.017, 0.044] },
  /** Pop-up lamps (js/popups.js) */
  popup: { nose: 0.93, clip: 0, round: 0.075, bow: 0.022, crease: 0, dome: 0.011, taper: 0.86, lean: 0.34 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.165, 0.04],
    rear: [0.17, 0.004],
    core: [
      [0.285, 0.032, 0.2, 0.34, 0.005, 0.005, 0.03],
      [0.285, 0.042, 0.195, 0.385, 0.005, 0.005, 0.05],
    ],
    pipe: 2.325,
    plate: [0.375],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.24 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.5, 0.745], tail: [0.6, 0.68] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.8, y: 0.59 },
};
