// Kitano Raiden R: six cylinders, two turbos, four driven wheels.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'raiden',
  /** Its place in every list. A new car takes the next number */
  no: 6,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Kitano Raiden R',
    jp: '北野ライデンR',
    cls: 'A',
    price: 7800000,
    kw: 232,
    kg: 1450,
    grip: 1.3,
    drive: 'awd',
    top: 285,
    drag: 0.37,
    aero: 0.8,
    brake: 1.35,
    steer: 1,
    slide: 0.3,
    turbo: 0.65,
    redline: 8000,
    speeds: 6,
    voice: 'six',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Thunder drum V8',
    jp: '雷太鼓V8',
    price: 10500000,
    desc: 'A long distance racing engine, never meant to idle at a traffic light.',
    stats: { kw: 305, kg: 1445, grip: 1.33, top: 297, brake: 1.4, redline: 8600, voice: 'vee' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 80],
    ['speed', 260],
    ['rain', 3],
    ['battle', 3],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.75, 1.85, 0],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.36, z: 0.48, half: 0.6 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 36, fd: 4.1, diffPower: 45, split: 38, camberF: -2, camberR: -1.5, springF: 115, springR: 115 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 115,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.91,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.6, 0.6],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.196, h: 0.12, d: 0.118, n: 3.2, nose: [0.024, -0.012], toe: 0.12, arms: 1, thick: [0.022, 0.046], foot: -0.5 },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.155, 0.11],
    rear: [0.2, 0.072],
    core: [
      [0.31, 0.052, 0, 0.32, 0.087, 0.087, 0.05],
      [0.31, 0.068, 0, 0.4, 0.087, 0.087, 0.06],
    ],
    pipe: 2.378,
    plate: [0.33, 0.075],
    vents: 0.76,
    scoop: 0.14,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.3 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.6, 0.6], tail: [0.56, 0.73] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.8, y: 0.62 },
};
