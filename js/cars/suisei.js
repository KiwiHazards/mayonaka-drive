// Musashi Suisei RS: the rotary coupe.
// The figures and sizes that are this car's alone. Its body is in js/fleet.js and its cabin in js/interiors.js, under the same name.
// Listed in js/cars/index.js.
export default {
  id: 'suisei',
  /** Its place in every list. A new car takes the next number */
  no: 5,
  /** One of the first seven: the story, the titles and CAR_IDS count these */
  first: true,
  /** Where Harbour Motors lists it: new, used or import */
  group: 'new',
  /** Its row in CAR_STATS (js/career.js) */
  stats: {
    name: 'Musashi Suisei RS',
    jp: '武蔵スイセイRS',
    cls: 'B',
    price: 5200000,
    kw: 210,
    kg: 1260,
    grip: 1.24,
    drive: 'rwd',
    top: 275,
    drag: 0.34,
    aero: 0.45,
    brake: 1.25,
    steer: 1.16,
    slide: 0.65,
    turbo: 0.5,
    redline: 9000,
    speeds: 6,
    voice: 'rotary',
  },
  /** The engine swap (js/proto.js): what it changes in the row above */
  swap: {
    name: 'Comet four rotor',
    jp: '彗星4ローター',
    price: 8400000,
    desc: 'Two rotors were a good start. This one has four, and it sings.',
    stats: { kw: 262, kg: 1270, grip: 1.27, top: 290, aero: 0.6, brake: 1.33, redline: 10000, voice: 'rotary' },
  },
  /** Its page in the car book (js/carbook.js): [kind, how much] */
  book: [
    ['km', 60],
    ['speed', 250],
    ['chain', 12000],
    ['clock', 3],
  ],
  /** Bodywork as drawn, without mirrors: length, width, how far its middle is ahead of the origin (js/crash.js) */
  hull: [4.41, 1.78, 0.02],
  /** Where a lamp bar or a taxi sign would stand, measured on the model (tools/page/car.js): the roof's height, how far behind the
   *  origin its middle is, and half its width there */
  roof: { y: 1.19, z: 0.28, half: 0.46 },
  /** What differs from the standard setup sheet (js/setup.js) */
  setup: { lock: 40, fd: 4.45, camberF: -2, camberR: -1.4, springF: 110, springR: 110 },
  /** How stiff its springs are for a passenger, 100 the usual (js/taxi.js) */
  comfort: 110,
  /** A pink slip rival's engine beside yours when this car is put up (js/slips.js) */
  hand: 0.98,
  /** The front door's shut lines, z along the car (js/wear.js) */
  door: [-0.66, 0.52],
  /** Door mirrors (js/mirrors.js) */
  mirror: { w: 0.18, h: 0.112, d: 0.165, n: 2.3, nose: [0.026, -0.006], toe: 0.12, lift: 0.012, arms: 2, thick: [0.01, 0.017] },
  /** Where bought parts go (js/fitted.js): the bumpers' lower edges, the intercooler, the end of a new tailpipe, the rear plate [y, extra z, width];
   *  and what kind of car it is for them */
  parts: {
    front: [0.16, 0.045],
    rear: [0.17, 0.008],
    core: [
      [0.272, 0.043, 0, 0.24, 0.005, 0.005, 0.04],
      [0.272, 0.058, 0, 0.3, 0.006, 0.006, 0.05],
    ],
    pipe: 2.215,
    plate: [0.35],
  },
  /** Wings (js/fleet.js): tall is the height of the big one, hatch puts it on the roof's edge */
  wing: { tall: 0.26 },
  /** Lamps on the body, [half width, height] (js/fleet.js) */
  lamps: { head: [0.55, 0.6], tail: [0.6, 0.585] },
  /** The breath of the tail lamps on the bumper */
  tail: { s: 0.8, y: 0.5 },
};
