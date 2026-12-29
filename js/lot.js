// The second-hand lot (中古車) at Harbour Motors: three more cars to buy, and an event for each. Data and rules only, no DOM and no
// three.js. Their bodies are in js/lotcars.js, their cabins in js/lotcabins.js. Each has a row in CAR_STATS like the seven, but one that cannot be listed,
// so CAR_IDS and every list of the seven stay lists of seven: name the three with LOT_IDS where they belong too.

const row = (name, jp, cls, price, kw, kg, grip, drive, top, more) => ({ name, jp, cls, price, kw, kg, grip, drive, top, ...more });
const LOT = {
  hakobi: row('Hoshi Hakobi 360', '星ハコビ360', 'D', 280000, 40, 570, 0.98, 'rwd', 182, {
    real: 149, // long gears, or it could not pull itself round out of a wet spin; the air stops it here
    drag: 0.42,
    aero: 0,
    brake: 0.96,
    steer: 1.2,
    slide: 0.95,
    turbo: 0,
    redline: 8500,
    speeds: 5,
    voice: 'kei',
  }),
  shirakaba: row('Hayama Shirakaba Turbo', '葉山シラカバ ターボ', 'C', 3600000, 170, 1400, 1.11, 'awd', 236, {
    drag: 0.38,
    aero: 0.15,
    brake: 1.14,
    steer: 0.96,
    slide: 0.35,
    turbo: 0.6,
    redline: 6800,
    speeds: 5,
    voice: 'four',
  }),
  shinkiro: row('Aoyama Shinkiro', '青山シンキロウ', 'A', 10800000, 258, 1260, 1.29, 'rwd', 290, {
    drag: 0.33,
    aero: 0.45,
    brake: 1.32,
    steer: 1.14,
    slide: 0.85,
    turbo: 0.1,
    redline: 8000,
    speeds: 5,
    voice: 'vee',
  }),
};
export const LOT_IDS = Object.keys(LOT);
export const isLot = id => Object.hasOwn(LOT, id);
/** The chapter from which each stands on the lot */
export const LOT_FROM = { hakobi: 1, shirakaba: 2, shinkiro: 4 };
/** What the dealer has to say about each */
export const LOT_SAYS = {
  hakobi: 'It has carried tofu, tatami and one very calm goat. Light, slow, and sideways before you have finished asking.',
  shirakaba: 'One careful owner, a doctor with a long way to work. She never said why it needed the big turbo.',
  shinkiro: 'The poster was on every wall in 1982. The engine is behind you, and so is the end that wants to come round first.',
};

/** Adds rows that no loop over the table will meet */
const aside = (table, rows) => {
  for (const id in rows) Object.defineProperty(table, id, { value: rows[id] });
};
export const registerLot = table => aside(table, LOT);

/** Engine swaps, as in js/proto.js */
export const registerSwaps = (table, swap) =>
  aside(table, {
    hakobi: swap(
      'Superbike four',
      '二輪の四発',
      3600000,
      'The engine of a racing motorcycle, under the bed. It screams all the way to the market.',
      {
        kw: 128,
        kg: 625,
        grip: 1.23,
        top: 262,
        aero: 0.35,
        brake: 1.25,
        steer: 1.14,
        slide: 0.6,
        redline: 10000,
        speeds: 6,
        voice: 'four',
      },
    ),
    shirakaba: swap('Snowline six', '雪線の直六', 6600000, 'Six cylinders and two turbos where the ski bags used to go.', {
      kw: 250,
      kg: 1430,
      grip: 1.2,
      top: 276,
      aero: 0.4,
      brake: 1.28,
      steer: 1.02,
      redline: 7800,
      speeds: 6,
      voice: 'six',
    }),
    shinkiro: swap('Mirage twelve', '蜃気楼V12', 13500000, 'The engine on the poster. The factory swore it was only ever a drawing.', {
      kw: 338,
      kg: 1290,
      grip: 1.35,
      top: 315,
      aero: 0.65,
      brake: 1.42,
      slide: 0.7,
      redline: 9200,
      speeds: 6,
      voice: 'vee',
    }),
  });

/** Pages in the car book (js/carbook.js). The title there still asks for the seven only */
export const registerPages = (table, g) =>
  aside(table, {
    hakobi: [g('km', 25), g('tofu', 3), g('slide', 400), g('limit', 2)],
    shirakaba: [g('km', 80), g('rain', 2), g('speed', 210), g('battle', 2)],
    shinkiro: [g('km', 70), g('slide', 1500), g('speed', 270), g('clock', 3)],
  });

/** Their events, put at the end of EVENTS. only: the one model that may enter. fleet: everybody else drives this model too.
 *  o: the helpers of js/career.js */
export const lotEvents = ({ ev, L, COURSE }) => [
  ev(
    1,
    'lot1',
    'race',
    'd1',
    COURSE('d1', 2, 1971, 'chuo', 'yasukuni', 'hibiya', 'harumi', 'chuo'),
    null,
    'First to market',
    '市場一番乗り',
    'Four Hakobi, two laps of closed streets, and the good parking space at the fish market.',
    ['riku', 'taichi', 'saeko'],
    0,
    400000,
    400,
    { only: 'hakobi', fleet: 'hakobi', keen: 1.12 },
  ),
  ev(
    2,
    'lot2',
    'time',
    'b2',
    L(1),
    null,
    'Early lift',
    '始発リフト',
    'One lap of the way to the snow. The lifts open at eight, and you left it very late.',
    [],
    0.4,
    900000,
    800,
    { only: 'shirakaba' },
  ),
  ev(
    4,
    'lot3',
    'time',
    's4',
    L(1),
    null,
    'The poster on the wall',
    '壁のポスター',
    'One empty lap, the way it looked on the bedroom wall. Bring it back with the paint on.',
    [],
    0,
    2800000,
    2000,
    { only: 'shinkiro', closed: true },
  ),
];
