// Aoyama Gekko: the supercar, engine behind the seats.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'gekko',
  /** Its place in every list. A new car takes the next number */
  no: 7,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Aoyama Gekko',
    jp: '青山ゲッコー',
    cls: 'S',
    price: 14500000,
    kw: 315,
    kg: 1230,
    grip: 1.42,
    drive: 'rwd',
    top: 325,
    drag: 0.33,
    aero: 1,
    brake: 1.45,
    steer: 1.1,
    slide: 0.4,
    turbo: 0.2,
    redline: 8500,
    speeds: 6,
    voice: 'vee',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Full moon V12',
    jp: '満月V12',
    price: 16500000,
    desc: 'Aoyama built three of these for a car that was cancelled. This is the third.',
    stats: { kw: 372, kg: 1235, grip: 1.44, top: 332, brake: 1.48, redline: 9600, voice: 'vee' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 100],
    ['speed', 300],
    ['clock', 4],
    ['battle', 3],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.66, 1.9, 0.06],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.12, z: -0.04, half: 0.52 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 3.9, diffPower: 50, camberF: -2.4, camberR: -1.8, springF: 125, springR: 125 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 125,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.933,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.86, 0.4],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.18, h: 0.09, d: 0.17, n: 2.4, nose: [0.04, -0.014], toe: 0.16, lift: 0.022, out: 0.03, arms: 2, thick: [0.009, 0.019] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.12, 0.084],
    rear: [0.155, 0.032],
    core: [
      [0.205, 0.035, 0, 0.19, 0.006, 0.006, 0.04],
      [0.212, 0.05, 0, 0.22, 0.006, 0.006, 0.05],
    ],
    pipe: 2.315,
    plate: [0.47, 0.006],
    mid: true,
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.26 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.56, 0.52], tail: [0.6, 0.69] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.85, y: 0.6 },
};
