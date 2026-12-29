// Hayama Tsubame GT: a light coupe with pop-up lamps, rear drive.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'tsubame',
  /** Its place in every list. A new car takes the next number */
  no: 2,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Hayama Tsubame GT',
    jp: '葉山ツバメGT',
    cls: 'D',
    price: 900000,
    kw: 98,
    kg: 940,
    grip: 1.06,
    drive: 'rwd',
    top: 205,
    drag: 0.36,
    aero: 0,
    brake: 1.02,
    steer: 1.08,
    slide: 0.8,
    turbo: 0.1,
    redline: 7200,
    speeds: 5,
    voice: 'four',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Swallowtail six',
    jp: '燕尾の直六',
    price: 4800000,
    desc: 'A straight six out of a racing saloon. The nose had to grow by a hand.',
    stats: {
      kw: 172,
      kg: 985,
      grip: 1.24,
      top: 276,
      aero: 0.35,
      brake: 1.25,
      slide: 0.65,
      turbo: 0.2,
      redline: 8200,
      speeds: 6,
      voice: 'six',
    },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 40],
    ['slide', 500],
    ['limit', 3],
    ['slides', 2],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.39, 1.65, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.3, z: 0.52, half: 0.54 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 38, fd: 4.3 },
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.92,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.56, 0.62],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.19, h: 0.1, d: 0.115, n: 4.6, nose: [0.03, -0.022], toe: 0.12, arms: 1, thick: [0.02, 0.042] },
  /** Pop-up lamps (js/popups.js) */
  popup: { nose: 0.86, clip: 0.022, round: 0, bow: 0, crease: 0.009, dome: 0, taper: 0.9, lean: 0.24 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.19, 0.074],
    rear: [0.25, 0.07],
    core: [
      [0.272, 0.028, 0.214, 0.308, 0.075, 0.075, 0],
      [0.272, 0.036, 0.228, 0.325, 0.075, 0.075, 0],
    ],
    pipe: 2.19,
    plate: [0.3, 0.068],
    thin: true,
    slats: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.2 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.475, 0.76], tail: [0.6, 0.72] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.74, y: 0.58 },
};
