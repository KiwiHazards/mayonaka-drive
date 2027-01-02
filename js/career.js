// The campaign's book keeping: cars, parts, money, fans, events, rivals and speed traps. Pure logic, no DOM.

import { cleanRise, perkOf, paintsOf as risePaints } from './rise.js';
import * as again from './again.js';
import { frameOf } from './mastery.js';
import * as sale from './sell.js';
import * as sheet from './setup.js';
import * as zones from './zones.js';
import * as barn from './finds.js';
import { cleanTaxi } from './taxi.js';
import { cleanJumps } from './jumpin.js';
import { cleanStamps } from './stamps.js';
import { cleanLuck, paintsOf as luckPaints } from './luck.js';
import { cleanChase } from './chase.js';
import * as wanted from './wanted.js';
import { NAME as SCHOOL, JP as SCHOOL_JP, cleanSchool, paintsOf as schoolPaints } from './school.js';
import * as dawn from './dawn.js';
import * as book from './carbook.js';
import * as history from './history.js';
export { modelOf } from './finds.js';
import { cleanNights } from './nights.js';
import { cleanTyphoon } from './typhoon.js';
import { SEASONS, SNOW_TYRES, cleanSeason, cleanYear } from './seasons.js';
import { cleanDesign, prizeIn, firmsIn } from './livery.js';
import { NIGHT, cleanGen } from './gen.js';

/** Hiring Gen for a night (js/gen.js). About an eighth of a chapter 1 win, a sixteenth of a chapter 2 one */
export const HIRE = 60000;
import * as hot from './stash.js';
import { cleanCats } from './cats.js';
import { cleanFanclub, kept, FIRM } from './fanclub.js';
import * as dares from './dares.js';
import { clean as cleanHideouts } from './hideouts.js';
import { TOOLS, cleanTools } from './toolbox.js';
import * as force from './force.js';
import { cleanNightly, dayNo, isDay } from './nightly.js';
import * as proto from './proto.js';
export { SWAPS, swapOf } from './proto.js';
import { cleanMail, tell as tellMail } from './messages.js';
import * as cups from './cups.js';
import * as notes from './notes.js';
import { BAR, GIFT_PAINT, SCENES, cleanStory, jobById, next, played } from './story.js';
import * as shadow from './shadow.js';
import * as legend from './legend.js';
import * as myths from './myths.js';
import * as lot from './lot.js';
import * as rules from './rules.js';
import * as guard from './guard.js';
import * as kintsugi from './kintsugi.js';
import * as repairs from './mechanic.js';
import { cleanFuel } from './fuel.js';
import * as club from './club.js';
import { CLUB, carDue, cleanFloor } from './warehouse.js';
import { pack } from './livery.js';

export const CAR_STATS = lot.firstStats(); // each car's row is in its own file (js/cars, read by js/carlist.js)
export const CAR_IDS = Object.keys(CAR_STATS);
barn.registerFinds(CAR_STATS); // found cars: rows of their own, not in CAR_IDS
myths.registerMyths(CAR_STATS); // the three nobody sells (js/myths.js), the same way
lot.registerLot(CAR_STATS); // and the three on the second-hand lot (js/lot.js)
export const STARTERS = ['momo', 'tsubame'];
export const START_CASH = 300000;

const part = (name, desc, w) => ({ name, desc, w });
/** Levels money alone buys, and the prototype level above them, shown as X (js/proto.js) */
export const TOP_LEVEL = 3,
  X_LEVEL = proto.X;
export const PARTS = {
  engine: part('Engine', 'More power everywhere in the rev range.', 1.2),
  turbo: part('Turbo', 'Big extra push once the boost builds.', 1.2),
  gearbox: part('Gearbox', 'Faster shifts and a longer top gear.', 0.8),
  tyres: part('Tyres', 'More grip in corners, dry or wet.', 1),
  suspension: part('Suspension', 'Sharper steering and a little more grip.', 0.8),
  brakes: part('Brakes', 'Stop later and harder.', 0.6),
  weight: part('Weight', 'Strip it out. Lighter does everything better.', 0.9),
  aero: part('Aero', 'Presses the car down at high speed.', 0.6),
  nitro: part('Nitro', 'A bottle of boost on a button.', 0.8),
};
export const PART_IDS = Object.keys(PARTS);
/** The best of everything that money buys */
export const ALL3 = Object.fromEntries(PART_IDS.map(p => [p, 3]));
/** What each level of a part is, factory first. js/parts3d.js models them one by one */
export const PART_LEVELS = {
  engine: ['Factory engine', 'Sports intake and exhaust', 'Cams and throttle bodies', 'Built race engine', 'Titanium prototype engine'],
  turbo: ['Factory intake', 'Small turbo', 'Big turbo and intercooler', 'Twin turbos, race intercooler', 'Prototype twin turbos, no lag'],
  gearbox: ['Factory gearbox', 'Short shifter and clutch', 'Close-ratio six-speed', 'Race gearbox', 'Seamless prototype gearbox'],
  tyres: ['Factory tyres', 'Sports tyres', 'Semi-slicks', 'Wide semi-slicks', 'Prototype compound slicks'],
  suspension: ['Factory springs', 'Lowering springs', 'Coilovers', 'Race coilovers and arms', 'Active prototype suspension'],
  brakes: ['Factory discs', 'Slotted discs', 'Four-pot calipers', 'Six-pots and big discs', 'Carbon-ceramic brakes'],
  weight: ['Full interior', 'Bucket seat', 'Stripped cabin', 'Carbon bonnet', 'Carbon tub and doors'],
  aero: ['Factory bodywork', 'Front lip', 'Lip and side skirts', 'Splitter, canards, diffuser', 'Ground effect floor'],
  nitro: ['No nitro', 'Small bottle', 'Big bottle', 'Twin bottles', 'Pressurised twin bottles'],
};
const PART_RATE = [0.035, 0.058, 0.09];
/** What level n (1 to 4) of a part costs on this car. A prototype costs the same on a cheap car as on one of ¥4,000,000 */
const partPrice = (id, p, n) =>
  round((n === X_LEVEL ? Math.max(CAR_STATS[id].price, 4e6) * proto.X_RATE : CAR_STATS[id].price * PART_RATE[n - 1]) * PARTS[p].w);
export const LOOK_COST = { wheels: [0, 60000, 120000], wing: [0, 50000, 110000], glow: [0, 40000, 40000, 40000, 40000, 40000] };
// Gauges and GPS: bought once for the whole garage, fitted car by car. kind: cluster, light (its colour), extra (switched on and off)
// or gps (what the navigation puts on the road, js/guide.js)
const gauge = (kind, name, jp, price, desc) => ({ kind, name, jp, price, desc });
export const GAUGES = {
  std: gauge('cluster', 'Standard', '純正', 0, 'Digits and a bar of revs. Nothing in the way.'),
  taxi: gauge('cluster', 'Night taxi', '深夜タクシー', 40000, 'A ribbon of revs, a red meter, and a sign that knows if you are working.'),
  pods: gauge('cluster', 'Three pods', '三連メーター', 90000, 'Deep chrome dials with the revs in the middle. Shows boost.'),
  vfd: gauge('cluster', 'Blue digital', '蛍光デジタル', 160000, 'Glowing tubes under dark glass. Shows boost and nitro.'),
  moon: gauge('cluster', 'Half moon', '白い半月', 240000, 'A lit white face with dark numbers and a red needle. Shows nitro.'),
  bay: gauge('cluster', 'Bayshore 360', '湾岸', 420000, 'Matte black twin dials for people who need the last third.'),
  pit: gauge('cluster', 'Pit logger', '計測器', 900000, 'A racing display with rev lights and one big gear. Shows boost and nitro.'),
  vu: gauge('cluster', 'Last set', 'ジャズ喫茶', 2400000, 'Walnut, brass and two lit meters from an old amplifier.'),
  green: gauge('light', 'Green', '緑', 20000),
  amber: gauge('light', 'Amber', '橙', 20000),
  ice: gauge('light', 'Ice blue', '青', 20000),
  red: gauge('light', 'Red', '赤', 20000),
  white: gauge('light', 'White', '白', 20000),
  shift: gauge('extra', 'Shift light', 'シフト灯', 50000, 'A lamp for when to change up. The pit logger has its own.'),
  boost: gauge('extra', 'Boost gauge', '過給圧計', 70000, 'A small dial with a second hand that holds the peak.'),
  sweep: gauge(
    'extra',
    'Start-up sweep',
    '始動演出',
    30000,
    'Every needle runs to the top and back as you set off. Not for the standard cluster.',
  ),
  chime: gauge('extra', 'Speed chime', '速度警告音', 10000, 'Rings three times past 105 km/h, like the family car did.'),
  map: gauge('gps', 'Map only', '地図', 0, 'The minimap and the turn cards. Nothing on the road.'),
  line: gauge('gps', 'Road line', '路面ガイド', 150000, 'A blue line on the road itself, in your lane, all the way there.'),
  race: gauge(
    'gps',
    'Racing line',
    'レコードライン',
    600000,
    'The fastest way through every bend, for this car. Yellow: ease off. Red: brake.',
  ),
};
export const GAUGE_IDS = Object.keys(GAUGES);
const LOOK_MAX = { paint: 7, wheels: 2, wing: 2, glow: 5 };

/** YY and ZZ are past the end: only the cars of js/myths.js get there */
export const CLASSES = ['D', 'C', 'B', 'A', 'S', 'X', 'YY', 'ZZ'];
const CLASS_FROM = { D: 100, C: 380, B: 520, A: 660, S: 800, X: 900, YY: myths.YY, ZZ: myths.ZZ }; // on the shown scale, see shown()
export const classOf = pi => [...CLASSES].reverse().find(c => pi >= CLASS_FROM[c]) || 'D';
export const PAR_KMH = { D: 128, C: 142, B: 160, A: 176, S: 192, X: 205, YY: 214, ZZ: 222 };
export const LOOP_M = 6420;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v, n = 1000) => Math.round(v / n) * n;

/** The car as built. A level up to 3 adds `each`, the prototype level `x` in all */
export function specOf(id, parts = {}) {
  if (CAR_STATS[id].myth) return myths.mythSpec(CAR_STATS[id], parts);
  const c = parts.swap ? proto.swapped(id, CAR_STATS[id]) : CAR_STATS[id],
    L = k => clamp(parts[k] | 0, 0, X_LEVEL),
    add = (k, each, x) => (L(k) === X_LEVEL ? x : each * L(k)),
    x = k => +(L(k) === X_LEVEL);
  const power = c.kw * 1000 * (1 + add('engine', 0.1, 0.46)) * (1 + add('turbo', 0.14, 0.62));
  const top = (c.top / 3.6) * (1 + add('gearbox', 0.02, 0.08) + add('engine', 0.03, 0.105) + add('turbo', 0.0167, 0.056));
  const speeds = c.speeds === 6 || L('gearbox') >= 2 ? 6 : 5;
  const ratios = speeds === 6 ? [0.23, 0.37, 0.52, 0.68, 0.84, 1] : [0.27, 0.44, 0.62, 0.81, 1];
  return {
    power,
    mass: c.kg * (1 - add('weight', 0.13 / 3, 0.19) - 0.015 * x('brakes')), // carbon-ceramic discs are light
    grip: c.grip + add('tyres', 0.08, 0.35) + add('suspension', 0.08 / 3, 0.14) + 0.035 * x('aero'), // a ground effect floor holds at any speed
    drive: c.drive,
    drag: clamp(c.drag + 0.006 * L('aero'), 0.33, 0.42),
    aero: clamp(c.aero + add('aero', 0.2, 0.85), 0, x('aero') ? 1.9 : 1.6),
    brake: clamp(c.brake + add('brakes', 0.083, 0.36), 0.95, x('brakes') ? 1.9 : 1.7),
    steer: clamp(c.steer + 0.025 * L('suspension'), 0.85, 1.25),
    slide: c.slide,
    turbo: clamp(c.turbo + add('turbo', 0.15, 0.35), 0, 1), // lag: the prototype has less of it than the big twins
    nitro: [0, 2, 3, 4.5, 6.5][L('nitro')],
    gears: ratios.map(r => +(r * top).toFixed(2)),
    shift: +(0.32 - add('gearbox', 0.065, 0.25)).toFixed(3),
    redline: c.redline,
    voice: c.voice,
    ...(c.rearward ? { rearward: c.rearward } : null), // weight behind the back wheels (js/drive.js): the Falkner alone
  };
}
const score = s =>
  231 * Math.log(s.power / s.mass / 80) +
  294 * (s.grip - 1.04) +
  1.54 * (s.gears.at(-1) * 3.6 - 185) +
  40 * (s.brake - 1) +
  5 * s.aero +
  4 * s.nitro +
  (s.drive === 'awd' ? 35 : 0);
const stock = parts => Object.fromEntries(Object.entries(parts || {}).map(([p, n]) => [p, p === 'swap' ? n : Math.min(n, TOP_LEVEL)]));
/** How strong a car is, with no upper end. Upgrades count for a little over half of what they do, prototype parts for more; an engine
 *  swap counts whole, as if the car had been built with it. mods: hidden parts fitted (stash.js), if any */
export function strength(id, parts = {}, mods) {
  if (CAR_STATS[id].myth) {
    const all = score(specOf(id, parts));
    return 280 + all + (mods?.length ? 0.55 * (score(hot.withMods(specOf(id, parts), mods)) - all) : 0);
  }
  const base = score(specOf(id, parts.swap ? { swap: 1 } : {})),
    x = Object.values(parts).some(n => n >= X_LEVEL),
    most = score(specOf(id, x ? stock(parts) : parts)),
    all = x ? score(specOf(id, parts)) : most;
  let raw = 280 + base + 0.55 * (most - base);
  if (x) raw += 0.9 * (all - most);
  if (mods?.length) raw += 0.55 * (score(hot.withMods(specOf(id, parts), mods)) - all);
  return raw;
}
/** The number on the badge, always three digits. Up to 800 it is the strength itself; S takes 200 of it for its 100 points, and X
 *  (900 up) flattens out until only a car with everything on it reads 998 or 999 */
const FULL = 400;
export const shown = raw =>
  raw < 800
    ? Math.round(Math.max(100, raw))
    : raw < 1000
      ? Math.floor(800 + (raw - 800) / 2)
      : Math.floor(900 + 99 * (1 - (1 - Math.min(1, (raw - 1000) / FULL)) ** 2));
export function ratingOf(id, parts, mods) {
  const raw = strength(id, parts || {}, mods),
    pi = CAR_STATS[id].myth ? myths.mythShown(raw) : shown(raw);
  return { pi, class: classOf(pi) };
}
/** past: the longer scale of the cars nobody sells, which fill every bar of the ordinary one */
const bars = (s, past = false) => ({
  power: clamp(s.power / (past ? 1400000 : 600000), 0, 1),
  top: clamp(past ? (s.gears.at(-1) * 3.6 - 250) / 210 : (s.gears.at(-1) * 3.6) / 400, 0, 1),
  grip: clamp((s.grip - 0.8) / (past ? 1.55 : 1), 0, 1),
  brakes: clamp((s.brake - 0.7) / (past ? 1.45 : 1), 0, 1),
  weight: clamp(s.mass / 1600, 0, 1),
});
/** The same bars for any spec, a police car's too */
export const barsOf = spec => bars(spec);
/** The badge and bars of a car that is not one of yours */
export const ratingFor = (id, parts = {}) => ratingOf(id, parts);
export const barsFor = (id, parts = {}) => bars(specOf(id, parts));

// ---------------------------------------------------------------- rivals
// prototype parts on a Zero Hour car
const ZERO = { engine: 4, turbo: 4, gearbox: 4, tyres: 4, suspension: 4, brakes: 3, weight: 4, aero: 4, nitro: 3 };
const rival = (name, jp, crew, car, paint, wheels, wing, glow, skill, before, after) => ({
  name,
  jp,
  crew,
  car,
  look: { paint, wheels, wing, glow },
  skill,
  before,
  after,
});
const R = {
  riku: rival(
    'Riku Aoki',
    '青木陸',
    'Day Pass',
    'momo',
    2,
    0,
    0,
    0,
    0.8,
    'I deliver by bicycle all day. Four wheels feels like cheating.',
    'Okay, you are quick. Do not tell my boss I was out.',
  ),
  taichi: rival(
    'Taichi Mori',
    '森太一',
    'Last Bowl',
    'momo',
    4,
    1,
    0,
    1,
    0.82,
    'The broth needs two more hours. Plenty of time.',
    'Come by the stall. Winners get an extra egg.',
  ),
  saeko: rival(
    'Saeko Amamiya',
    '雨宮冴子',
    'Night Shift',
    'momo',
    1,
    1,
    1,
    2,
    0.85,
    'Off duty. Please nobody need a nurse tonight.',
    'My pulse is up. That has not happened since spring.',
  ),
  nao: rival(
    'Nao Ishikawa',
    '石川直',
    'Dawn Market',
    'tsubame',
    5,
    0,
    1,
    0,
    0.86,
    'The flower auction opens at five. I will be early.',
    'You drive gently with the throttle. I like that.',
  ),
  mari: rival(
    'Mari Kudo',
    '工藤真理',
    'Blue Hour',
    'tsubame',
    6,
    2,
    1,
    3,
    0.88,
    'Two sets at the club, then this. Keep time with me.',
    'Lovely phrasing through the tunnel.',
  ),
  hideo: rival(
    'Hideo Baba',
    '馬場秀夫',
    'Terminus',
    'royale',
    3,
    0,
    0,
    0,
    0.89,
    'Thirty years driving buses. I know every seam in this road.',
    'Smooth. Your passengers would have slept.',
  ),
  gen: rival(
    'Gen Tachibana',
    '橘源',
    'Meter Off',
    'royale',
    7,
    2,
    0,
    1,
    0.91,
    'Day off. The meter is not running, so do not waste my night.',
    'Hah. Where to next, boss?',
  ),
  yuki: rival(
    'Yuki Seno',
    '瀬野雪',
    'Late Show',
    'kagero',
    0,
    1,
    1,
    4,
    0.9,
    'This one goes out to whoever is chasing me.',
    'I will mention you on air. No surname, promise.',
  ),
  jun: rival(
    'Jun Nishida',
    '西田純',
    'Tube Glow',
    'kagero',
    4,
    2,
    2,
    5,
    0.92,
    'Half those signs are mine. Look, then lose.',
    'You outshone the lot. Annoying.',
  ),
  kaoru: rival(
    'Kaoru Shinohara',
    '篠原薫',
    'Closing Time',
    'kagero',
    6,
    2,
    2,
    3,
    0.94,
    'Last orders were an hour ago. One more for the road, no drinks.',
    'That was neat. No ice, no water.',
  ),
  shin: rival(
    'Shin Arakawa',
    '荒川慎',
    'Night Shift',
    'raiden',
    1,
    1,
    1,
    2,
    0.95,
    'Steady hands. It is the one thing I am paid for.',
    'A clean operation. I have no notes.',
  ),
  emi: rival(
    'Emi Hoshino',
    '星野絵美',
    'Skyline Studio',
    'suisei',
    2,
    1,
    2,
    4,
    0.97,
    'I drew half of these curves. I know where they lead.',
    'You found a line I never drew.',
  ),
  tetsuya: rival(
    'Tetsuya Kurose',
    '黒瀬哲也',
    'Tunnel Crew',
    'raiden',
    3,
    2,
    2,
    1,
    0.99,
    'I repair this road at night. Tonight I borrow it.',
    'You left it as you found it. Respect.',
  ),
  sayo: rival(
    'Sayo Tsukishima',
    '月島小夜',
    'Moonrise',
    'gekko',
    7,
    2,
    1,
    5,
    1.02,
    'The city is quiet. Show me why they keep saying your name.',
    'So there is someone else awake who loves it this much.',
  ),
  haruka: rival(
    'Haruka Mineta',
    '峰田遥',
    'First Snow',
    'suisei',
    2,
    1,
    0,
    2,
    0.95,
    'I learned to drive on this road. Follow my lamps, if you can still see them after the third bend.',
    'You braked where the road told you to. Nobody from down there does that.',
  ),
  // Zero Hour: the crew of the class X events
  tomo: {
    ...rival(
      'Tomo Asahina',
      '朝比奈智',
      'Zero Hour',
      'raiden',
      5,
      2,
      2,
      3,
      0.99,
      'My car was a drawing until March. Please be gentle with it. I will not be.',
      'I have eleven things to change before tomorrow. Thank you for all of them.',
    ),
    parts: ZERO,
  },
  kiko: {
    ...rival(
      'Kiko Nagase',
      '長瀬季子',
      'Zero Hour',
      'suisei',
      4,
      1,
      2,
      5,
      1,
      'By day I test lifts. They never let me do more than one floor a second.',
      'That was forty floors a second, I think. I counted.',
    ),
    parts: ZERO,
  },
  rei: {
    ...rival(
      'Rei Kuroda',
      '黒田零',
      'Zero Hour',
      'gekko',
      3,
      2,
      2,
      4,
      1.03,
      'There is a minute at midnight that belongs to neither day. That is where I drive.',
      'So this is what my tail lights look like to other people.',
    ),
    parts: { ...ZERO, swap: 1 },
  },
  // the keepers of the three cars nobody sells (js/myths.js). Met in their own events only
  domon: {
    ...rival(
      'Ibuki Domon',
      '土門伊吹',
      'The long drink',
      'shuten',
      0,
      0,
      0,
      4,
      1,
      'Four cups and still standing. Good. Now we see if you can drive.',
      'It never liked the way I changed gear. Go on. It has decided.',
    ),
    parts: { m4: 1 },
  },
  kiyo: {
    ...rival(
      'Kiyo Anzai',
      '安西清',
      'The mask shop',
      'hannya',
      0,
      0,
      0,
      1,
      1.01,
      'People say she looks angry. Look again when I am in front of you.',
      'There. From behind she is only sad. I did not want to be the one to see it.',
    ),
    parts: { m2: 1 },
  },
  teru: {
    ...rival(
      'Teru Miyako',
      '都照',
      'The bamboo hangar',
      'kaguya',
      0,
      0,
      0,
      2,
      1.03,
      'Everyone who brought the five gifts was lying about one of them. You were not, so I have run out of excuses.',
      'She always goes back to the moon in the end. Drive her until then.',
    ),
    parts: { m3: 1 },
  },
  // old iron (js/cars/fubuki.js): in no event. from: the chapter he is first out on the loop
  isao: {
    ...rival(
      'Isao Tachibana',
      '橘勲',
      'Six Throats',
      'fubuki',
      4,
      0,
      1,
      0,
      0.93,
      'Three carburettors and no computer. Listen at the lights and you will know what I am about to do.',
      'You heard it coming and went by all the same. She has not had a lesson like that in forty years.',
    ),
    parts: { engine: 2, tyres: 2, suspension: 1, brakes: 1 },
    from: 3,
  },
  // the long way home (js/cars/miyabi.js): in no event. from: the chapter she is first out on the loop
  chiaki: {
    ...rival(
      'Chiaki Mikage',
      '御影千秋',
      'Velvet Hour',
      'miyabi',
      5,
      1,
      0,
      0,
      0.95,
      'I close the club at three and take the long way home. Stay with me in fifth, if you have one.',
      'You went by where I hum the last song. Nobody does that. I shall have to learn a quicker one.',
    ),
    parts: { engine: 2, turbo: 2, tyres: 2, brakes: 2, suspension: 1 },
    from: 4,
  },
  // the man who brings them in by ship (js/cars/falkner.js): in no event. from: the chapter he is first out on the loop
  kuga: {
    ...rival(
      'Tatsuo Kuga',
      '久我辰雄',
      'Kuga Imports',
      'falkner',
      3,
      1,
      0,
      0,
      0.96,
      'I bring them in by ship and keep the one nobody can drive. Lift in a bend behind me and you will see why.',
      'You kept your foot in where I lifted. Thirty years with this car and it still tells on me.',
    ),
    parts: { engine: 2, turbo: 1, tyres: 2, brakes: 2, suspension: 2 },
    from: 4,
  },
  // who read the notes for the works team until the class was struck out (js/cars/oni.js): in no event
  natsuki: {
    ...rival(
      'Natsuki Shirase',
      '白瀬夏希',
      'Night Stage',
      'oni',
      4,
      2,
      0,
      0,
      0.95,
      'I read the notes for the driver who never got to start. Now I read them to myself. Left four, tightens.',
      'You were not in my notes at all. I will have to write that corner again.',
    ),
    parts: { engine: 1, tyres: 2, brakes: 1, suspension: 1 },
    from: 4,
  },
  // the first on Mt Kurokami (js/kurokami.js): he fetches the guests of his mother's inn up from the valley, in any weather
  ginji: {
    ...rival(
      'Ginji Yuasa',
      '湯浅銀次',
      'Sixth Bend',
      'raiden',
      0,
      1,
      0,
      0,
      0.95,
      'I drive guests up this road twice a day, and they are asleep by the fourth bend. You will not be.',
      'The bath is on the house. My mother says anybody who gets past me has earned the hot one.',
    ),
    parts: { engine: 1, tyres: 2, brakes: 2, suspension: 2 },
    from: 4,
  },
};
export const RIVALS = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { id, ...r }]));

// ---------------------------------------------------------------- places
export const CHAPTERS = [
  { n: 1, name: 'First lights', jp: '宵の口' },
  { n: 2, name: 'Neon miles', jp: 'ネオン街道' },
  { n: 3, name: 'Deep night', jp: '丑三つ時' },
  { n: 4, name: 'Before dawn', jp: '夜明け前' },
  { n: 5, name: 'Moonset', jp: '月の入り' },
];
export const DISTRICTS = [
  { name: 'Roppongi', jp: '六本木', len: 2220 },
  { name: 'Shinjuku', jp: '新宿', len: 2520 },
  { name: 'Tokyo Bay', jp: '東京湾', len: 2580 },
];
export const SHOPS = [
  { id: 'garage', kind: 'garage', name: 'Night Owl Tuning', jp: 'ふくろう整備', di: 0, s: 800 },
  { id: 'dealer', kind: 'dealer', name: 'Harbour Motors', jp: '港モータース', di: 2, s: 1130 },
  { id: 'meet-bay', kind: 'meet', name: 'Shiokaze Parking', jp: '潮風パーキング', di: 2, s: 2030 },
  // the second meet (js/meet-roof.js), at the near end of the roof of Hoshimi Parking. quiet: tonight's list sends nobody up
  {
    id: 'meet-roof',
    kind: 'meet',
    name: 'Hoshimi Rooftop',
    jp: '星見屋上',
    di: 5,
    road: 'garage',
    s: 874,
    lat: -6, // not at the rail like a marker at a kerb: one comes back from the meet into our lane, and it is there
    chapter: 2,
    quiet: true,
    note: 'Shin and the drifters, five floors up. Wind, tyre marks and a radio cassette.',
  },
  // downtown: built by districts/quarters/shops.js, on the left of the road as s grows
  {
    id: 'garage-akiba',
    kind: 'garage',
    name: 'Spark Alley Garage',
    jp: 'ひばな整備',
    di: 3,
    road: 'yasukuni',
    s: 1048,
    note: 'Parts and paint under blue light. The radio never stops.',
  },
  {
    id: 'garage-shimbashi',
    kind: 'garage',
    name: 'Night Shift Garage',
    jp: '夜勤整備',
    di: 3,
    road: 'harumi',
    s: 170,
    note: 'Parts and paint. Open until the first train.',
  },
  {
    id: 'dealer-ginza',
    kind: 'dealer',
    name: 'Moonlit Motors',
    jp: '月夜モータース',
    di: 3,
    road: 'chuo',
    s: 128,
    note: 'Two cars in the window, all seven on the books.',
  },
  BAR,
  // licence tests (js/school.js)
  {
    id: 'school',
    kind: 'school',
    name: SCHOOL,
    jp: SCHOOL_JP,
    di: 0,
    s: 1585, // clear of the cat at 1165, the zone gate at 1170 and everything else on this crowded street
    quiet: true,
    note: 'Fifteen short tests in the school’s own cars. Open all night.',
  },
  // the third meet (js/meet-daikoku.js), before the rest house of Daikoku parking area. far: a place of the big map
  {
    id: 'meet-daikoku',
    kind: 'meet',
    name: 'Daikoku PA',
    jp: '大黒パーキング',
    di: 8,
    road: 'daikoku',
    s: 870,
    far: true,
    quiet: true,
    note: 'Under the ramps of the Wangan, an exit before its end. Every bay is taken by one o’clock.',
  },
  // the garage of the hot spring town on Mt Kurokami (js/districts/kurokami.js draws it)
  {
    id: 'garage-kurokami',
    kind: 'garage',
    name: 'Kurokami Motors',
    jp: '黒髪自動車整備',
    di: 10,
    road: 'kurokami',
    s: 3641, // PLACE.garage of js/kurokami.js
    reach: 11, // metres across the road: one lane each way, so from the lane down the mountain too
    far: true,
    quiet: true,
    note: 'Between two inns, half way up. They ask about your tyres before they ask your name.',
  },
];
export const TRAPS = [
  { id: 'trap-gaien', name: 'Gaien straight', di: 0, s: 1090, stars: [140, 180, 225] },
  { id: 'trap-crossing', name: 'Crossing dash', di: 0, s: 1690, stars: [150, 195, 240] },
  { id: 'trap-route4', name: 'Route 4 flyer', di: 1, s: 830, stars: [170, 220, 275] },
  { id: 'trap-towers', name: 'Tower row', di: 1, s: 1730, stars: [180, 235, 295] },
  { id: 'trap-deck', name: 'Bridge deck', di: 2, s: 830, stars: [190, 250, 310] },
  { id: 'trap-pylon', name: 'Under the pylon', di: 2, s: 1730, stars: [200, 260, 325] },
  { id: 'trap-moat', name: 'Moat mile', di: 3, road: 'hibiya', s: 805, stars: [150, 195, 240] },
  { id: 'trap-books', name: 'Bookshop blast', di: 3, road: 'yasukuni', s: 805, stars: [150, 195, 240] },
  { id: 'trap-glide', name: 'Ginza glide', di: 3, road: 'chuo', s: 373, stars: [120, 150, 180] },
  { id: 'trap-tracks', name: 'Under the tracks', di: 3, road: 'harumi', s: 373, stars: [120, 150, 180] },
  { id: 'trap-pass', name: 'Under the ridge', di: 4, road: 'pass', s: 2745, stars: [120, 150, 180] },
  // the Wangan line (js/wangan.js): under the planes, at the bottom of the tube, between the two bridges
  { id: 'trap-haneda', name: 'Runway lights', di: 7, road: 'wangan', s: 3600, stars: [210, 270, 330], far: true },
  { id: 'trap-tube', name: 'Under the fairway', di: 7, road: 'wangan', s: 5925, stars: [220, 285, 345], far: true },
  { id: 'trap-span', name: 'Between the towers', di: 7, road: 'wangan', s: 10150, stars: [230, 295, 355], far: true },
  // the Tama valley (js/tama.js): along the top of the dam, and between the rice fields
  { id: 'trap-dam', name: 'Over the dam', di: 9, road: 'tama', s: 7915, stars: [140, 175, 210], far: true },
  { id: 'trap-paddy', name: 'Frog chorus', di: 9, road: 'tama', s: 12560, stars: [140, 180, 220], far: true },
  // Mt Kurokami (js/kurokami.js): out of the cedars, and where the snow begins
  { id: 'trap-cedars', name: 'Cedar mile', di: 10, road: 'kurokami', s: 2100, stars: [130, 165, 200], far: true },
  { id: 'trap-snow', name: 'White mile', di: 10, road: 'kurokami', s: 8010, stars: [120, 150, 185], far: true },
  // the Shonan coast (js/shonan.js): along the long beach, and out on the bridge
  { id: 'trap-sands', name: 'Salt in the air', di: 11, road: 'shonan', s: 2240, stars: [150, 190, 235], far: true },
  { id: 'trap-causeway', name: 'Out to the island', di: 11, road: 'shonan', s: 6190, stars: [140, 180, 220], far: true },
  // Shibuya and Harajuku (js/shibuya.js): down the avenue under the trees, and along Yamate-dori
  { id: 'trap-zelkova', name: 'Under the zelkovas', di: 12, road: 'shibuya', s: 1850, stars: [140, 180, 225], far: true },
  { id: 'trap-yamate', name: 'Past the diner', di: 12, road: 'shibuya', s: 5880, stars: [140, 180, 225], far: true },
  // Asakusa (js/asakusa.js): between the closed shops, and down at the river
  { id: 'trap-lanterns', name: 'Lantern street', di: 13, road: 'asakusa', s: 2050, stars: [85, 105, 130], far: true },
  { id: 'trap-sumida', name: 'Water level', di: 13, road: 'asakusa', s: 3060, stars: [125, 155, 185], far: true },
];

myths.useTraps(TRAPS);

// ---------------------------------------------------------------- events
// Twenty start spots, at least 250 m apart. Events from different chapters share them.
const SPOT = {
  r1: [0, 380],
  r2: [0, 660],
  r3: [0, 940],
  r4: [0, 1240],
  r5: [0, 1540],
  r6: [0, 1840],
  hp1: [0, 485], // the starts of the hot pursuit races
  hp2: [2, 465],
  hp3: [1, 480],
  hp4: [0, 625],
  hp5: [1, 1465],
  hp6: [2, 1470],
  hp7: [4, 3274, 'pass'], // and of the one down the mountain
  pc1: [1, 900], // the starts of the second pack for the police side
  pc2: [2, 1200],
  pc3: [2, 620],
  pc4: [0, 1050],
  pc5: [1, 1670],
  pc6: [2, 2105],
  pc7: [1, 2070],
  pc8: [3, 870, 'yasukuni'],
  pc9: [2, 2145, 'bay'],
  pc10: [3, 620, 'hibiya'],
  pc11: [3, 462, 'kuramae'],
  gl: [2, 1320, 'bay'], // the start and finish of the grand loop (js/grandloop.js)
  s1: [1, 380],
  s2: [1, 680],
  s3: [1, 980],
  s4: [1, 1280],
  s5: [1, 1580],
  s6: [1, 1880],
  s7: [1, 2150],
  b1: [2, 380],
  b2: [2, 680],
  b3: [2, 980],
  b4: [2, 1280],
  b5: [2, 1580],
  b6: [2, 1880],
  b7: [2, 2180],
  // the city centre: [3, s, road]
  c1: [3, 80, 'chuo'],
  c2: [3, 640, 'kuramae'],
  c3: [3, 80, 'harumi'],
  c4: [3, 80, 'sotobori'],
  c5: [3, 330, 'kuramae'],
  c6: [3, 80, 'showa'],
  // the mountain pass: at its foot, below the first hairpins, and at the lookout
  p1: [4, 384, 'pass'],
  p2: [4, 850, 'pass'],
  p3: [4, 3206, 'pass'],
  p4: [4, 3246, 'pass'],
  d1: [3, 320, 'chuo'],
  d2: [3, 300, 'showa'],
  d3: [3, 200, 'kuramae'],
  d4: [3, 300, 'hakusan'],
  // the rival who learns you
  d5: [3, 800, 'hibiya'],
  d6: [3, 1050, 'yasukuni'],
  d7: [3, 500, 'yasukuni'], // a little past the shutter of the engine works (js/legend.js)
  // pick your own way (js/openrace.js): three starts of their own
  o1: [3, 345, 'hakusan'],
  o2: [3, 130, 'chuo'],
  o3: [3, 570, 'showa'],
  // Hoshimi Parking: at the foot of its ramp, and up on the roof
  g1: [5, 30, 'garage'],
  g2: [5, 904, 'garage'],
  // above the second hairpins of the pass
  p5: [4, 2344, 'pass'],
  // the hot pursuit pack
  n1: [3, 540, 'hakusan'],
  n2: [3, 540, 'showa'],
  n3: [3, 540, 'chuo'],
  n4: [3, 540, 'sotobori'],
  n5: [3, 560, 'harumi'],
  n6: [3, 545, 'yasukuni'],
  n7: [0, 520],
  // the seasons' events (only one season's are ever out)
  h1: [4, 1400, 'pass'],
  h2: [0, 1355],
  h3: [2, 1360],
  h4: [1, 1070],
  h5: [3, 360, 'yasukuni'],
  // straight roads for drag races, and the run-up to the bridge jump
  q1: [0, 450],
  q2: [2, 830],
  q3: [2, 760],
  q4: [2, 550],
  // the Wangan line: past its toll gate, and out of its tube
  w1: [7, 2480, 'wangan'],
  w2: [7, 6700, 'wangan'],
  // Daikoku pier: at the top of the way down, and at the gate of the container terminal
  k1: [8, 30, 'daikoku'],
  k2: [8, 990, 'daikoku'],
  // the Tama valley: out of the old tunnel at the lake, among the rice fields, at the tofu maker's, and at both ends of the dam
  v1: [9, 2930, 'tama'],
  v2: [9, 12980, 'tama'],
  v3: [9, 10790, 'tama'],
  v4: [9, 8325, 'tama'],
  v5: [9, 7470, 'tama'],
  // Mt Kurokami: past the toll gate, two at the top, in the hot spring town, at the lay-by with the view and below it
  mk1: [10, 620, 'kurokami'],
  mk2: [10, 8620, 'kurokami'],
  mk3: [10, 8350, 'kurokami'],
  mk4: [10, 3560, 'kurokami'],
  mk5: [10, 6990, 'kurokami'],
  mk6: [10, 7130, 'kurokami'],
  // the Shonan coast: under the lighthouse, at the first halt, and where the vending machines hum above the beach
  e1: [11, 6950, 'shonan'],
  e2: [11, 905, 'shonan'],
  e3: [11, 1265, 'shonan'],
  // Shibuya and Harajuku: at Aoyama, above the great crossing, at the top of the avenue, among the small hotels, on Yamate-dori
  y1: [12, 720, 'shibuya'],
  y2: [12, 3280, 'shibuya'],
  y3: [12, 1250, 'shibuya'],
  y4: [12, 4340, 'shibuya'],
  y5: [12, 6060, 'shibuya'],
  // Asakusa: in Mukojima's back street, before the first lane, on the avenue, at the red bridge, by the water, under the tower
  as1: [13, 730, 'asakusa'],
  as2: [13, 800, 'asakusa'],
  as3: [13, 1700, 'asakusa'],
  as4: [13, 2590, 'asakusa'],
  as5: [13, 4660, 'asakusa'],
};
const L = laps => ({ laps });
const M = dist => ({ dist });
// fit: no limit, but the class the rival was made for. A faster car is your advantage, theirs does not grow with it; from chapter 3 on in a slower
// one theirs is as much slower too (js/campaign.js addRival). In the first two chapters a slow car always had a chance, and that stays as it was
const ev = (chapter, id, type, spot, len, cls, name, jp, blurb, rivals, traffic, cash, fans, more) => ({
  id,
  type,
  chapter,
  name,
  jp,
  blurb,
  spot,
  di: SPOT[spot][0],
  s: SPOT[spot][1],
  ...(SPOT[spot][2] ? { road: SPOT[spot][2] } : {}),
  ...len,
  cls,
  rivals,
  traffic,
  rain: false,
  reward: { cash: round(cash * 1.15, 10000), fans },
  ...more,
});
/** A run in the city centre: be at a place on any road, by any way. dist is the shortest way there, checked by tools/net.mjs */
const TO = (name, jp, road, s, dist) => ({ to: { name, jp, road, s }, dist });
/** Or as much as you can before the clock stops */
const LIMIT = limit => ({ limit });
const drift = d => ({ target: [round(d, 100), round(d * 2.6, 100), round(d * 4.4, 100)] });
export const EVENTS = [
  ev(
    1,
    'hello',
    'race',
    'r1',
    M(2600),
    'C',
    'Welcome loop',
    'はじめの一周',
    'A friendly sprint up the neon street.',
    ['riku', 'taichi', 'saeko'],
    0.2,
    420000,
    400,
  ),
  ev(1, 'clock1', 'time', 's2', M(3000), 'B', 'Expressway clock', '首都高タイム', 'Just you and the stopwatch.', [], 0.25, 380000, 350),
  ev(
    1,
    'tofu1',
    'tofu',
    'r3',
    M(2200),
    'B',
    'Breakfast tofu',
    '朝の豆腐',
    'Deliver it whole. Brake like you mean it, gently.',
    [],
    0.25,
    450000,
    400,
  ),
  ev(
    1,
    'drift1',
    'drift',
    'b2',
    M(700),
    'B',
    'Bridge slides',
    '橋の横滑り',
    'Keep it sideways and keep it clean.',
    [],
    0,
    400000,
    450,
    drift(700),
  ),
  ev(
    1,
    'race2',
    'race',
    's4',
    M(4200),
    'B',
    'Flower run',
    '花市ラン',
    'Across the expressway before the auction.',
    ['nao', 'saeko', 'riku', 'taichi'],
    0.3,
    550000,
    500,
  ),
  ev(
    1,
    'boss1',
    'duel',
    'r5',
    M(4000),
    null,
    'Meter off',
    'メーター切り',
    'Gen knows the short way everywhere.',
    ['gen'],
    0.25,
    900000,
    900,
    { fit: 'B', boss: true, needFans: 1200 },
  ),

  ev(
    2,
    'race3',
    'race',
    'b1',
    L(1),
    'B',
    'Harbour lights',
    '港の灯り',
    'A full lap with the bay on your left.',
    ['mari', 'nao', 'hideo', 'saeko'],
    0.35,
    1000000,
    800,
  ),
  ev(2, 'duel1', 'duel', 's1', M(3200), 'B', 'Two sets', '二部演奏', 'Mari keeps perfect time. Break it.', ['mari'], 0.3, 900000, 800),
  ev(
    2,
    'drift2',
    'drift',
    'r2',
    M(900),
    'B',
    'Crossing rhythm',
    '交差点の拍子',
    'Link the slides past the crossing.',
    [],
    0.1,
    850000,
    800,
    drift(900),
  ),
  ev(
    2,
    'clock2',
    'time',
    'b4',
    M(4800),
    'B',
    'Pylon to pylon',
    '主塔から主塔へ',
    'Beat the clock over the big span.',
    [],
    0.35,
    900000,
    750,
  ),
  ev(2, 'tofu2', 'tofu', 's6', M(3400), 'A', 'Rain soft tofu', '雨の絹ごし', 'Wet road, silk tofu, patient foot.', [], 0.35, 1000000, 800, {
    rain: true,
  }),
  ev(
    2,
    'boss2',
    'duel',
    'r4',
    L(1),
    null,
    'Closing time',
    '閉店間際',
    'Kaoru locks up and comes looking for you.',
    ['kaoru'],
    0,
    1900000,
    1800,
    { closed: true, fit: 'B', boss: true, needFans: 5000 },
  ),

  ev(
    3,
    'race4',
    'race',
    'r6',
    L(1),
    'A',
    'Late show',
    '深夜放送',
    'Yuki is broadcasting. Give her something to say.',
    ['yuki', 'jun', 'kaoru', 'hideo'],
    0.45,
    1800000,
    1300,
  ),
  ev(
    3,
    'drift3',
    'drift',
    's3',
    M(1000),
    'A',
    'Tube glow',
    'ネオン管',
    'Draw light down the expressway.',
    [],
    0.1,
    1500000,
    1300,
    drift(1000),
  ),
  ev(
    3,
    'duel2',
    'duel',
    'b3',
    M(5000),
    'A',
    'Sign maker',
    '看板職人',
    'Jun wants to see your tail lights. Briefly.',
    ['jun'],
    0.4,
    1700000,
    1300,
  ),
  ev(3, 'clock3', 'time', 's5', L(1), 'A', 'Small hours lap', '丑三つの一周', 'One whole lap. No excuses.', [], 0.45, 1600000, 1200),
  ev(
    3,
    'tofu3',
    'tofu',
    'b6',
    M(5200),
    'A',
    'Chef order',
    '料理長の注文',
    'A full tray for a very strict kitchen.',
    [],
    0.5,
    1800000,
    1300,
    { rain: true },
  ),
  ev(
    3,
    'boss3',
    'duel',
    's7',
    L(1),
    null,
    'Drawn curves',
    '設計された曲線',
    'Emi drew the road. Draw over it.',
    ['emi'],
    0.35,
    3400000,
    2800,
    { fit: 'A', boss: true, needFans: 11500 },
  ),

  ev(
    4,
    'race5',
    'race',
    'b5',
    L(2),
    null,
    'Graveyard grand prix',
    '真夜中杯',
    'Two laps against the best of the night.',
    ['shin', 'emi', 'kaoru', 'jun', 'yuki'],
    0,
    3600000,
    2400,
    { closed: true },
  ),
  ev(4, 'duel3', 'duel', 'r1', L(1), null, 'Steady hands', '確かな手', 'The surgeon does not blink.', ['shin'], 0.5, 3000000, 2200),
  ev(
    4,
    'drift4',
    'drift',
    'b7',
    M(1200),
    null,
    'Last span',
    '最後の橋',
    'The longest slide in the city.',
    [],
    0,
    2700000,
    2200,
    drift(1200),
  ),
  ev(4, 'clock4', 'time', 'r2', L(2), null, 'Two lap dash', '二周勝負', 'Beat the clock twice round.', [], 0.5, 3000000, 2000, {
    rain: true,
  }),
  ev(
    4,
    'boss4',
    'duel',
    's1',
    L(2),
    null,
    'Tunnel keeper',
    'トンネルの番人',
    'Tetsuya knows what waits past every mouth.',
    ['tetsuya'],
    0.45,
    5600000,
    4000,
    { fit: 'S', boss: true, needFans: 20000 },
  ),

  ev(
    5,
    'final',
    'duel',
    'b1',
    L(2),
    null,
    'Moonrise',
    '月の出',
    'One car is still awake. It has been waiting.',
    ['sayo'],
    0,
    10000000,
    8000,
    { closed: true, fit: 'S', boss: true, needFans: 28000, rain: true },
  ),
];
// City runs come last, so the order of the others stays as it was
EVENTS.push(
  ev(
    1,
    'city1',
    'time',
    'c1',
    TO('Jimbocho', '神保町', 'yasukuni', 520, 828),
    'B',
    'Across the centre',
    '都心横断',
    'Ginza to the bookshops. Any road you like.',
    [],
    0.4,
    420000,
    400,
  ),
  ev(
    2,
    'city2',
    'tofu',
    'c2',
    TO('Yurakucho', '有楽町', 'harumi', 330, 966),
    'A',
    'Tofu for Yurakucho',
    '有楽町へ豆腐',
    'The stand under the tracks has run out. Mind the corners.',
    [],
    0.4,
    900000,
    750,
  ),
  ev(
    2,
    'city3',
    'drift',
    'c3',
    LIMIT(75),
    'A',
    'Corner study',
    '曲がり角の稽古',
    'Sixteen junctions, seventy-five seconds. Slide through as many as you can.',
    [],
    0.15,
    850000,
    800,
    { target: [2100, 5500, 9000] },
  ),
  ev(
    3,
    'city4',
    'time',
    'c4',
    TO('Harbour Motors', '港モータース', 'bay', 1000, 1888),
    'A',
    'Harbour in a hurry',
    '港へ急げ',
    'Out of the centre, through the tunnel and onto the bridge.',
    [],
    0.45,
    1600000,
    1200,
  ),
  ev(
    4,
    'city5',
    'tofu',
    'c5',
    TO('Night Owl Tuning', 'ふくろう整備', 'roppongi', 860, 1628),
    null,
    'Night shift supper',
    '夜勤の夜食',
    'The mechanics are hungry and it is raining.',
    [],
    0.45,
    2800000,
    2000,
    { rain: true },
  ),
  ev(
    4,
    'city6',
    'time',
    'c6',
    TO('Suidobashi', '水道橋', 'hakusan', 660, 1300),
    null,
    'Beat the last train',
    '終電より早く',
    'Corner to corner in the thick of it. The train does not stop for lights either.',
    [],
    0.6,
    2800000,
    2000,
  ),
  // the police have closed the streets: one fixed way through the centre and nobody else on it
  ev(
    2,
    'shut1',
    'time',
    'c1',
    TO('Showa-dori', '昭和通り', 'showa', 640, 1290),
    'B',
    'Closed circuit',
    '封鎖コース',
    'Four corners through the centre, and nobody else on the road.',
    [],
    0,
    900000,
    800,
    { closed: true, course: ['chuo', 'harumi', 'hibiya', 'yasukuni', 'showa'] },
  ),
  ev(
    3,
    'shut2',
    'time',
    'c4',
    TO('Kuramaebashi-dori', '蔵前橋通り', 'kuramae', 640, 2720),
    'A',
    'Whole city to yourself',
    '街を独り占め',
    'Shiodome to Suehirocho by the long way round. Every side street is shut.',
    [],
    0,
    1700000,
    1300,
    { closed: true, course: ['sotobori', 'showa', 'harumi', 'hakusan', 'yasukuni', 'chuo', 'kuramae'] },
  ),
  ev(
    4,
    'shut3',
    'time',
    'c6',
    TO('Sotobori-dori', '外堀通り', 'sotobori', 400, 2480),
    null,
    'Empty and wet',
    '雨の無人街',
    'The long way round again, the other way, in the rain.',
    [],
    0,
    2900000,
    2100,
    { closed: true, rain: true, course: ['showa', 'kuramae', 'hibiya', 'harumi', 'hakusan', 'sotobori'] },
  ),
  // the mountain pass: up it, sideways through its hairpins, down it with tofu, down it in the wet, and down it against someone who lives there
  ev(
    2,
    'pass1',
    'time',
    'p1',
    TO('Tsukimi lookout', '月見峠展望台', 'pass', 3230, 2846),
    'A',
    'Up to the moon',
    '月へ登る',
    'Six hairpins and a hundred and forty metres of climb. The view at the top is free.',
    [],
    0.15,
    1000000,
    850,
  ),
  ev(
    3,
    'pass2',
    'drift',
    'p2',
    { ...TO('Sixth bend', '六の曲がり', 'pass', 2330, 1480), limit: 120 },
    'A',
    'I, ro, ha',
    'いろは坂の稽古',
    'Six bends, named like the first lines of a song. Take every one of them sideways.',
    [],
    0,
    1700000,
    1300,
    { closed: true, target: [1000, 2000, 3200] },
  ),
  ev(
    3,
    'pass3',
    'tofu',
    'p3',
    TO('Foot of the pass', '月見峠の麓', 'pass', 372, 2834),
    'A',
    'Breakfast in the valley',
    '麓の朝豆腐',
    'The tea house makes it at three in the morning. Brake early, turn gently, let the hill do the work.',
    [],
    0.12,
    1800000,
    1400,
    { dir: -1 },
  ),
  ev(
    4,
    'pass4',
    'time',
    'p3',
    TO('Foot of the pass', '月見峠の麓', 'pass', 372, 2834),
    null,
    'Rain on the moon',
    '雨月',
    'Wet leaves, low cloud, downhill all the way.',
    [],
    0.12,
    3000000,
    2100,
    { dir: -1, rain: true },
  ),
  ev(
    4,
    'pass5',
    'duel',
    'p4',
    TO('Foot of the pass', '月見峠の麓', 'pass', 372, 2874),
    null,
    'Last one down',
    '下り一番',
    'Haruka has the road closed for you both. First to the tunnel.',
    ['haruka'],
    0,
    3200000,
    2300,
    { dir: -1, closed: true },
  ),
);
/** Shake them: the police are already behind you, and each group you lose is followed by another. heat 1 to 4, waves: how many groups, times: seconds for gold, silver and bronze. Any way through the city is open */
const SHAKE = (heat, road, waves, ...times) => ({ heat, road, waves, times, dist: 0 });
EVENTS.push(
  ev(
    2,
    'shake1',
    'shake',
    'r6',
    SHAKE(2, 'roppongi', 2, 75, 120, 240),
    null,
    'Shake them',
    '振り切れ',
    'Two patrol cars behind you, and more on the way. Be somewhere else, twice.',
    [],
    0.4,
    900000,
    850,
  ),
  ev(
    3,
    'shake2',
    'shake',
    'c3',
    SHAKE(3, 'harumi', 3, 120, 180, 290),
    null,
    'Ginza sirens',
    '銀座サイレン',
    'Interceptors this time, in three groups. Use the corners.',
    [],
    0.4,
    1700000,
    1300,
  ),
  ev(
    4,
    'shake3',
    'shake',
    'b3',
    SHAKE(3, 'bay', 4, 180, 260, 400),
    null,
    'The whole precinct',
    '総動員',
    'Every car they have, four times over, and road blocks. Wreck one and the clock goes back.',
    [],
    0.4,
    2900000,
    2100,
  ),
);
// races and duels on closed streets downtown (js/cityrace.js). course: one round of it, from the start line back to it
const COURSE = (spot, rounds, dist, ...course) => ({
  city: true,
  closed: true,
  rounds,
  dist,
  course,
  to: { name: 'Finish', jp: 'ゴール', road: SPOT[spot][2], s: SPOT[spot][1] },
});
EVENTS.push(
  ev(
    2,
    'street1',
    'race',
    'd1',
    COURSE('d1', 4, 3942, 'chuo', 'yasukuni', 'hibiya', 'harumi', 'chuo'),
    'B',
    'Ginza square',
    '銀座の四つ角',
    'The same four left turns, four times over. Nowhere to rest.',
    ['mari', 'nao', 'saeko'],
    0,
    950000,
    800,
  ),
  ev(
    2,
    'street2',
    'duel',
    'd2',
    COURSE('d2', 2, 5705, 'showa', 'kuramae', 'chuo', 'yasukuni', 'hibiya', 'harumi', 'hakusan', 'sotobori', 'showa'),
    'B',
    'Lightning stairs',
    '稲妻の階段',
    'Hideo takes the steps home, left, right, left. Get there first.',
    ['hideo'],
    0,
    900000,
    800,
  ),
  ev(
    3,
    'street3',
    'race',
    'd3',
    COURSE('d3', 2, 5731, 'kuramae', 'showa', 'sotobori', 'hakusan', 'kuramae'),
    'A',
    'Outer streets',
    '外回り',
    'Round the whole centre on its widest corners. Keep your foot in.',
    ['yuki', 'jun', 'kaoru', 'gen'],
    0,
    1800000,
    1300,
  ),
  ev(
    4,
    'street4',
    'duel',
    'd4',
    COURSE('d4', 2, 7622, 'hakusan', 'kuramae', 'hibiya', 'harumi', 'chuo', 'kuramae', 'showa', 'sotobori', 'hakusan'),
    null,
    'Switchbacks',
    'つづら折り',
    'Down one avenue, up the next. Emi has drawn this one too.',
    ['emi'],
    0,
    3000000,
    2200,
  ),
);
// The last night (chapter 5) beside the finale: none of these is needed for it, and none is a boss. They come at the very end,
// so the order of the others stays as it was. beside: not counted when a highway battle's pay is worked out (prize below).
// lift: how much faster than usual the rivals drive here. says: a new line before and after for a rival of this event.
// from: the same from someone who is not on the road.
const BESIDE = EVENTS.length;
EVENTS.push(
  ev(
    5,
    'friends5',
    'race',
    'r4',
    L(1),
    null,
    'Still up',
    'みんな起きてる',
    'Everyone you met on the way, one more lap before anyone goes home.',
    ['taichi', 'riku', 'saeko', 'nao', 'mari'],
    0.3,
    3600000,
    2400,
    {
      lift: 0.09,
      says: {
        taichi: ['I closed early. Nobody tell the regulars.', 'Two extra eggs. Do not argue.'],
        riku: ['I bought a scooter. Still brought the car.', 'Still faster than my scooter.'],
        saeko: ['Day off tomorrow. My pulse can do what it likes.', 'Resting rate ninety. Worth it.'],
        nao: ['The flower auction can start without me. Once.', 'I saved you a flower. It is slightly squashed.'],
        mari: ['The band is listening on the radio. Play something fast.', 'No encore tonight. Soon.'],
      },
    },
  ),
  ev(
    5,
    'gen5',
    'duel',
    'r5',
    L(1),
    null,
    'Off duty again',
    'また非番',
    'Gen wants the long way round, and he knows where it is quickest.',
    ['gen'],
    0.4,
    3500000,
    2300,
    {
      lift: 0.06,
      says: { gen: ['I switched the meter off again. This one goes on no receipt.', 'No charge. Get home safe, boss.'] },
    },
  ),
  ev(
    5,
    'wet5',
    'drift',
    'r3',
    M(1200),
    null,
    'Wet neon',
    '濡れたネオン',
    'A rainy evening on the neon street. Paint it sideways.',
    [],
    0,
    3000000,
    2200,
    {
      ...drift(1300),
      rain: true,
      from: {
        who: 'jun',
        before: 'It is raining on my new signs. Go and splash some light on them.',
        after: 'All that spray, and my signs still looked good. So did you.',
      },
    },
  ),
  ev(
    5,
    'last5',
    'tofu',
    'c2',
    TO('the noodle stall', '屋台', 'shinjuku', 1900, 3938),
    null,
    'Last order',
    '最後の注文',
    'Silk tofu from the north side to Shinjuku, for the last bowl of the night.',
    [],
    0.35,
    3300000,
    2300,
    {
      from: {
        who: { name: 'Chiyo Sawada', jp: '沢田千代' },
        before: 'Taichi has parked his stall in Shinjuku. My last block of the night. If it breaks, you eat it.',
        after: 'Not one corner broken. Come for breakfast.',
      },
    },
  ),
  ev(
    5,
    'lap5',
    'time',
    's7',
    L(1),
    null,
    'Before moonset',
    '月が沈む前に',
    'The whole loop in one go, with nobody else on it. Every bend once, properly.',
    [],
    0,
    3400000,
    2300,
    {
      closed: true,
      from: {
        who: 'emi',
        before: 'I drew half of these curves. Tonight nobody is standing on them.',
        after: 'That is how I drew it. Very nearly.',
      },
    },
  ),
  ev(
    5,
    'dawn5',
    'time',
    'c4',
    TO('Suidobashi', '水道橋', 'hakusan', 618, 3398),
    null,
    'First train',
    '始発電車',
    'The streets are shut for the sweepers. Cross the city before the first train does.',
    [],
    0,
    3500000,
    2400,
    {
      closed: true,
      course: ['sotobori', 'showa', 'harumi', 'chuo', 'yasukuni', 'showa', 'kuramae', 'hibiya', 'harumi', 'hakusan'],
      from: {
        who: 'hideo',
        before: 'My first bus leaves at five. I have always wanted to see the first train beaten.',
        after: 'You got there with time to sit down. Very good.',
      },
    },
  ),
);
// drag races (js/drag.js): duels down a straight road. pace: the rival's time against a good run in a car like yours, 1 is as quick.
// The bridge jump (js/leap.js): lip is where the road ends, gap the metres to the other side, target metres flown.
const DRAG = (dist, pace) => ({ dist, pace, drag: true, closed: true });
const JUMP = (lip, gap, ...target) => ({ dist: lip + gap - 550 + 90, lip, gap, target, closed: true });
EVENTS.push(
  ev(
    1,
    'drag1',
    'duel',
    'q1',
    DRAG(402, 1.015),
    'C',
    'Four hundred metres',
    'ゼロヨン',
    'No corners and nowhere to hide. Taichi swears the noodle car is quick off the line.',
    ['taichi'],
    0,
    480000,
    400,
  ),
  ev(
    2,
    'drag2',
    'duel',
    'q2',
    DRAG(402, 0.99),
    'B',
    'Night shift',
    '夜勤の直線',
    'Hideo has driven a bus for thirty years. He never misses a gear.',
    ['hideo'],
    0,
    1050000,
    800,
  ),
  ev(
    2,
    'jump1',
    'jump',
    'q4',
    JUMP(1256, 26, 26, 48, 66),
    null,
    'The bridge is up',
    '跳ね橋',
    'A ship is coming through and the bridge is open. Do not lift.',
    [],
    0,
    1100000,
    900,
  ),
  ev(
    3,
    'drag3',
    'duel',
    'q3',
    DRAG(804, 0.985),
    'A',
    'Half a mile',
    '八百の夜',
    'Twice as far, twice as many ways to get it wrong.',
    ['yuki'],
    0,
    1900000,
    1250,
  ),
  ev(
    4,
    'drag4',
    'duel',
    'q2',
    DRAG(402, 0.975),
    null,
    'Green light',
    '青信号',
    'Rain on the bridge and Emi in the other lane. Breathe out, then go.',
    ['emi'],
    0,
    3300000,
    2050,
    { rain: true },
  ),
  ev(
    4,
    'jump2',
    'jump',
    'q4',
    JUMP(1248, 42, 42, 70, 98),
    null,
    'A bigger ship',
    '大きな船',
    'The same bridge, opened wider. It looks impossible from the driving seat too.',
    [],
    0,
    3400000,
    2100,
  ),
);
// The hot pursuit pack: night patrols in a police car (patrol.js), and three events in a blackout (blackout.js). After everything else and
// needed for nothing. late: never on tonight's list, and not counted for the title that all dawn times give.
// runners: who runs, unit: which police car, tools: what each of them carries, times: medals. dark: the street lamps are out, all of them.
const LATE = EVENTS.length;
const PATROL = (unit, times, runners, tools) => ({ unit, times, runners, tools, dist: 0 });
EVENTS.push(
  ev(
    2,
    'patrol1',
    'patrol',
    'n1',
    PATROL(0, [25, 50, 120], ['momo']),
    null,
    'On patrol',
    'パトロール',
    'Tonight the car with the red lamps is yours. One little racer, one city block at a time.',
    [],
    0.25,
    900000,
    850,
    {
      from: {
        who: { name: 'Sergeant Okabe', jp: '岡部巡査部長' },
        before: 'Half my officers are ill and you know every corner. One night only. Hit his car or box him in until he stops.',
        after: 'He says he is sorry. They always do. The car goes back where you found it.',
      },
    },
  ),
  ev(
    3,
    'patrol2',
    'patrol',
    'n2',
    PATROL(0, [45, 90, 210], ['tsubame', 'kagero'], [[], ['decoy']]),
    null,
    'Two at once',
    '二台同時',
    'Two of them, and they will not stay together. One carries false tail lights.',
    [],
    0.25,
    1600000,
    1300,
    {
      from: {
        who: { name: 'Sergeant Okabe', jp: '岡部巡査部長' },
        before: 'Take the nearer one first. The other always slows down to see what happened.',
        after: 'Two in one night. I will write that it was me.',
      },
    },
  ),
  ev(
    4,
    'patrol3',
    'patrol',
    'n3',
    PATROL(1, [70, 120, 270], ['kagero', 'suisei', 'tsubame'], [['decoy'], ['pulse'], ['jammer']]),
    null,
    'Clean sweep',
    '一斉取締',
    'Three racers with toys of their own, and an interceptor to catch them with.',
    [],
    0.25,
    2900000,
    2200,
    {
      from: {
        who: { name: 'Sergeant Okabe', jp: '岡部巡査部長' },
        before: 'One of them can switch your engine off. Do not ask me how. Keep your distance until he has used it.',
        after: 'Three. The tow truck driver asked for your name. I said you did not have one.',
      },
    },
  ),
  ev(
    5,
    'patrol4',
    'patrol',
    'n4',
    PATROL(1, [90, 140, 380], ['gekko', 'suisei', 'kagero', 'tsubame'], [['pulse', 'jammer'], ['decoy'], ['jammer'], ['pulse']]),
    null,
    'Lights out',
    '消灯',
    'The power is gone and four of them are driving without lamps. Look for brake lights, and call the helicopter.',
    [],
    0.15,
    3400000,
    2300,
    {
      dark: true,
      from: {
        who: { name: 'Sergeant Okabe', jp: '岡部巡査部長' },
        before: 'I cannot see my own shoes out here. Somebody will ring in when one of them goes by.',
        after: 'The lights came back and there you were with all four. I nearly saluted.',
      },
    },
  ),
  ev(
    3,
    'dark3',
    'race',
    'n5',
    COURSE('n5', 2, 3811, 'harumi', 'showa', 'kuramae', 'hibiya', 'harumi'),
    'A',
    'By headlight',
    '前照灯だけ',
    'Not one street lamp in the whole centre. Two laps by the light you brought with you.',
    ['jun', 'yuki', 'nao'],
    0,
    1600000,
    1300,
    {
      dark: true,
      says: {
        jun: ['All my signs are off. I feel ill.', 'You found the corners. I found a flower bed.'],
        yuki: ['Follow my lamps, if you can keep up with them.', 'Next time I bring bigger bulbs.'],
        nao: ['I deliver at four in the morning. This is bright.', 'You drive like you know where the kerb is.'],
      },
    },
  ),
  ev(
    3,
    'shake4',
    'shake',
    'n6',
    SHAKE(2, 'yasukuni', 2, 90, 140, 250),
    null,
    'Shake them in the dark',
    '闇に紛れて',
    'Patrol cars behind you and no light in the streets. Turn a corner, switch your lamps off and roll.',
    [],
    0.2,
    1650000,
    1300,
    { dark: true },
  ),
  ev(
    4,
    'dark4',
    'drift',
    'n7',
    M(1300),
    null,
    'Sparks in the dark',
    '闇夜の火花',
    'The neon street without its neon. Your lamps swing with the car, so you will see where you were going.',
    [],
    0,
    2750000,
    2200,
    { ...drift(1150), dark: true },
  ),
);
for (const e of EVENTS.slice(BESIDE)) e.beside = true;
for (const e of EVENTS.slice(LATE)) e.late = true;
/** Hoshimi Parking and drifting for two (js/garageroad.js, js/tandem.js). At the very end, so that the order of the others stays as it was.
 *  long: scored as one long slide. lead: the rival who drifts with you; swap: where he lets you by, and the side he moves to for it;
 *  pace: how much slower than his recorded run he goes. */
EVENTS.push(
  ev(
    2,
    'climb2',
    'drift',
    'g1',
    TO('Roof', '屋上', 'garage', 858, 828),
    'B',
    'Five floors up',
    '五階建ての渦',
    'One bend, five floors, the whole city at the top. The longer a slide lasts, the more it is worth.',
    [],
    0,
    900000,
    800,
    { long: true, target: [2200, 5000, 8500] },
  ),
  ev(
    2,
    'tandem2',
    'drift',
    'g1',
    TO('Roof', '屋上', 'garage', 858, 828),
    'B',
    'Two in the spiral',
    'ふたりの螺旋',
    'Nao knows every pillar in here. Stay close, slide at the same angle, and do not touch. Then lead.',
    [],
    0,
    900000,
    800,
    { lead: 'nao', swap: { swap: 430, aside: -1 }, target: [600, 1400, 2300] },
  ),
  ev(
    3,
    'tandem3',
    'drift',
    'p5',
    TO('Below the bends', '坂の下', 'pass', 900, 1444),
    'A',
    'Moon and shadow',
    '月と影',
    'Down the hairpins with Kaoru, one behind the other. Close is good. Touching is worth nothing.',
    [],
    0,
    1750000,
    1300,
    { closed: true, dir: -1, lead: 'kaoru', swap: { swap: 1640, aside: 1 }, target: [250, 600, 1050] },
  ),
  ev(
    4,
    'tandem4',
    'drift',
    'g2',
    TO('Ramp foot', '一階', 'garage', 66, 838),
    null,
    'Falling in step',
    '落ちる二台',
    'Shin goes down from the roof without ever looking straight ahead. Match him, floor by floor.',
    [],
    0,
    3200000,
    2300,
    { dir: -1, lead: 'shin', pace: 0.92, swap: { swap: 480, aside: -1 }, target: [500, 1200, 2000] },
  ),
  ev(
    4,
    'down4',
    'time',
    'g2',
    TO('Ramp foot', '一階', 'garage', 66, 838),
    null,
    'Last car out',
    '最後の出庫',
    'The barrier comes down at closing time. Roof to street, as fast as the walls allow.',
    [],
    0,
    3200000,
    2300,
    { dir: -1 },
  ),
);
// Class X: the nights of Zero Hour. least: the class a car needs at least. They open with the finale won or the first class X car,
// whatever the chapter, and are needed for nothing: never on tonight's list, and not counted for the title of the dawn times.
const ONLY_X = { least: 'X', beside: true, late: true };
EVENTS.push(
  ev(
    5,
    'zero1',
    'race',
    'b5',
    L(2),
    null,
    'Zero hour',
    '零時',
    'Two laps on closed roads against cars that were never meant to leave the workshop.',
    ['kiko', 'tomo', 'sayo', 'tetsuya'],
    0,
    6000000,
    4000,
    { ...ONLY_X, closed: true, lift: -0.04 },
  ),
  ev(
    5,
    'zero2',
    'race',
    'd3',
    COURSE('d3', 2, 5731, 'kuramae', 'showa', 'sotobori', 'hakusan', 'kuramae'),
    null,
    'Concrete river',
    'コンクリートの川',
    'The widest corners in the centre, and three cars that need all of them.',
    ['tomo', 'kiko', 'emi'],
    0,
    6000000,
    4000,
    { ...ONLY_X, lift: -0.04 },
  ),
  ev(
    5,
    'zero3',
    'time',
    's4',
    L(2),
    null,
    'Stopped clock',
    '止まった時計',
    'Twice round an empty loop. The best time belongs to Rei, and Rei would like it to be harder to keep.',
    [],
    0,
    5500000,
    3600,
    {
      ...ONLY_X,
      closed: true,
      from: {
        who: 'rei',
        before: 'My watch stopped the night I set that time. I never had it mended.',
        after: 'It is ticking again. You may have that, too.',
      },
    },
  ),
  ev(
    5,
    'zero4',
    'shake',
    's1',
    SHAKE(4, 'shinjuku', 3, 75, 120, 220),
    null,
    'Nothing held back',
    '総力戦',
    'They have seen your car on the news. Interceptors from the first metre, in three groups, and road blocks.',
    [],
    0.4,
    6500000,
    4200,
    ONLY_X,
  ),
  ev(
    5,
    'zero5',
    'duel',
    'q3',
    DRAG(804, 1),
    null,
    'Thunder straight',
    '雷の直線',
    'Tomo has one question about his gearbox, and it takes eight hundred metres to ask.',
    ['tomo'],
    0,
    5000000,
    3200,
    ONLY_X,
  ),
  ev(
    5,
    'zero6',
    'duel',
    'b2',
    L(2),
    null,
    'Between two days',
    '日付の境目',
    'Rei Kuroda, two laps, nobody else on the road. It starts at midnight and ends when it ends.',
    ['rei'],
    0,
    12000000,
    9000,
    { ...ONLY_X, closed: true },
  ),
);
// A rival who learns you (js/shadow.js): six duels, one after another, from chapter 3. No rival of RIVALS is in them, so their
// driver is never met anywhere else. shadow: which of the six. late, so they count for nothing else.
const SHADOW = (n, id, spot, len, name, jp, blurb, lift = 0) =>
  ev(3, 'shadow' + n, 'duel', spot, len, null, name, jp, blurb, [], 0, 1800000 + n * 100000, 1300 + n * 100, {
    closed: true,
    beside: true,
    late: true,
    shadow: n,
    lift, // evens out what a road gives their car
  });
EVENTS.push(
  SHADOW(1, 'shadow1', 'r6', M(3000), 'First page', '一頁目', 'A message with no name on it. A time, a place, nobody else on the road.'),
  SHADOW(
    2,
    'shadow2',
    'd5',
    COURSE('d5', 2, 1971, 'hibiya', 'yasukuni', 'chuo', 'harumi', 'hibiya'),
    'Second page',
    '二頁目',
    'Closed streets, four corners, and somebody who has been counting.',
  ),
  SHADOW(3, 'shadow3', 'b4', M(3400), 'Third page', '三頁目', 'Out over the bay. The barrier is down and the lamps are all theirs.'),
  SHADOW(
    4,
    'shadow4',
    'd6',
    COURSE('d6', 2, 2851, 'yasukuni', 'showa', 'sotobori', 'chuo', 'yasukuni'),
    'Fourth page',
    '四頁目',
    'They chose the streets this time. They have clearly walked them.',
    -0.02,
  ),
  SHADOW(5, 'shadow5', 's6', M(4200), 'Fifth page', '五頁目', 'The expressway, emptied for you. The last pages are thin.', -0.025),
  SHADOW(6, 'shadow6', 'r2', L(1), 'Last page', '最後の頁', 'One whole lap. After it you may look at them.'),
);
// The last train (js/train.js): a race against its timetable, station by station, on the loop. late, as above: needed for nothing.
// target: bronze, silver, gold in seconds early, all stations added up. dist: to the last station, checked by tools/train.mjs.
// apart: metres at least between two cars going your way, so there is always a way through.
const TRAIN = (dist, stations, silver, gold) => ({ dist, stations, target: [1, silver, gold], beside: true, late: true, apart: 150 });
const TRAIN_WHO = (name, jp, before, after) => ({ from: { who: { name, jp }, before, after } });
EVENTS.push(
  ev(
    2,
    'train2',
    'train',
    'b1',
    { ...TRAIN(4720, 3, 17, 26), line: 'train2' },
    'B',
    'Last train: Shore line',
    '終電 潮風線',
    'Three stations before the doors close. The train is beside you all the way: do not let it leave without you.',
    [],
    0.08,
    900000,
    900,
    TRAIN_WHO(
      'Mrs. Endo',
      '遠藤さん',
      'My daughter is on the night shift at Tsukikagebashi and she forgot her keys. The car is faster than me.',
      'You made it. She will not have to sleep on the step, thank you.',
    ),
  ),
  ev(
    3,
    'train3',
    'train',
    'r1',
    { ...TRAIN(5260, 4, 20, 31), line: 'train3' },
    'A',
    'Last train: Moon line',
    '終電 月影線',
    'Four stations in the rain. The line runs high over Roppongi and comes down to your side by the water.',
    [],
    0.08,
    1600000,
    1500,
    {
      rain: true,
      ...TRAIN_WHO(
        'Kenji the sax player',
        'サックスの健二',
        'I left my reeds on a chair at Todaimae and the second set starts at one.',
        'Every one still dry. Come by the bar, this song is yours.',
      ),
    },
  ),
  ev(
    4,
    'train4',
    'train',
    's1',
    { ...TRAIN(7840, 5, 32, 50), line: 'train4' },
    null,
    'Last train: night loop',
    '終電 終夜環状線',
    'Five stations, once round the city and on. The very last train, and it waits for nobody for long.',
    [],
    0.08,
    2900000,
    2400,
    TRAIN_WHO(
      'Old Mr. Hayase',
      '早瀬の爺さん',
      'My wife takes the last train home from Asanagi. Fifty years today. I want to be on the platform.',
      'She pretended she was not pleased. Thank you, driver.',
    ),
  ),
);
// Pick your own way (js/openrace.js): checkpoints at junctions downtown and no road between them. checks: their names, the finish last;
// free: from which to which of them may be taken in any order. rivals: the careful one, the one who takes the short streets, the one
// who follows you. dist: about the quickest way. beside and late: needed for nothing and counted for nothing else
// keen: how hard their engines and nerve are, so that an average driver wins about half
const OPEN = (chapter, id, spot, dist, keen, cls, checks, free, name, jp, blurb, rivals, traffic, cash, fans) =>
  ev(chapter, id, 'race', spot, { open: true, dist, checks, free }, cls, name, jp, blurb, rivals, traffic, cash, fans, {
    keen,
    beside: true,
    late: true,
  });
EVENTS.push(
  OPEN(
    2,
    'open1',
    'o1',
    3230,
    1.03,
    'B',
    ['Ochanomizu', 'Higashi-Ginza', 'Shimbashi', 'Sudacho'],
    null,
    'Pick your own way',
    '道は自由',
    'Four lights in the centre and no road between them. Fewer corners can beat a shorter way.',
    ['saeko', 'hideo', 'mari'],
    0.35,
    900000,
    800,
  ),
  OPEN(
    3,
    'open2',
    'o2',
    4880,
    0.85,
    'A',
    ['Okachimachi', 'Jimbocho', 'Ginza 4-chome', 'Toranomon', 'Iwamotocho', 'Sudacho'],
    [3, 5],
    'Six lanterns',
    '六つの灯',
    'Three lights in order, then two in whichever order you like, then home.',
    ['kaoru', 'jun', 'yuki'],
    0.4,
    1750000,
    1300,
  ),
  OPEN(
    4,
    'open3',
    'o3',
    5410,
    0.75,
    null,
    ['Ochanomizu', 'Ginza 8-chome', 'Jimbocho', 'Suehirocho', 'Shiodome', 'Hibiya', 'Ogawamachi', 'Ginza 4-chome'],
    [3, 7],
    'The whole centre',
    '都心ぜんぶ',
    'Eight lights. The last four before the finish are yours to order. Nobody will tell you the best way.',
    ['emi', 'shin', 'tetsuya'],
    0.4,
    3200000,
    2300,
  ),
);
// Seasons (js/seasons.js): two events for each time of the year, there in that season only. On start spots of their own. late and
// beside, so they count for nothing else.
const SEASON = (season, id, type, at, len, cls, name, jp, blurb, rivals, traffic, more) =>
  ev(2, id, type, at, len, cls, name, jp, blurb, rivals, traffic, 900000, 800, { season, beside: true, late: true, ...more });
EVENTS.push(
  SEASON(
    'spring',
    'spring1',
    'time',
    'h1',
    TO('Tsukimi lookout', '月見峠展望台', 'pass', 3230, 1830),
    'A',
    'Blossom climb',
    '花見の峠',
    'The cherry trees on the pass are out. Up to the lookout while they last.',
    [],
    0.1,
  ),
  SEASON(
    'spring',
    'spring2',
    'drift',
    'h2',
    M(800),
    'B',
    'Petal slides',
    '花吹雪',
    'Sideways down a street of falling petals.',
    [],
    0.1,
    drift(800),
  ),
  SEASON(
    'summer',
    'summer1',
    'race',
    'h3',
    M(2600),
    'B',
    'Fireworks night',
    '花火の夜',
    'The whole bay is looking up. The bridge is yours and three others.',
    ['mari', 'nao', 'saeko'],
    0.15,
  ),
  SEASON(
    'summer',
    'summer2',
    'time',
    'h4',
    M(3000),
    'B',
    'Sudden shower',
    '夕立',
    'A warm downpour on the expressway, and a stopwatch.',
    [],
    0.3,
    { rain: true },
  ),
  SEASON(
    'autumn',
    'autumn1',
    'time',
    'h5',
    TO('Yasukuni-dori, east end', '靖国通り東', 'yasukuni', 1270, 910),
    'B',
    'Gold avenue',
    '銀杏並木',
    'The ginkgo are gold from end to end. Mind the leaves at the kerb.',
    [],
    0,
    { closed: true, course: ['yasukuni'] },
  ),
  SEASON(
    'autumn',
    'autumn2',
    'drift',
    'h2',
    M(800),
    'B',
    'Leaf sweeper',
    '落葉の舞',
    'Swing wide and the leaves will take you wider.',
    [],
    0.1,
    drift(850),
  ),
  SEASON(
    'winter',
    'winter1',
    'time',
    'h4',
    M(3000),
    'B',
    'First snow',
    '初雪',
    'The expressway before the ploughs. Less grip than rain: snow tyres earn their price here.',
    [],
    0.28,
  ),
  SEASON(
    'winter',
    'winter2',
    'drift',
    'h2',
    M(800),
    'B',
    'White slides',
    '雪の横滑り',
    'Snow asks very little of you to let go.',
    [],
    0.1,
    drift(800),
  ),
);
// The engine nobody sees (js/legend.js), once it has been followed home three times. late, as above, and secret: listed
// nowhere until then.
EVENTS.push(
  ev(
    1,
    'tonari',
    'duel',
    'd7',
    COURSE('d7', 2, 4811, 'yasukuni', 'showa', 'sotobori', 'hakusan', 'yasukuni'),
    null,
    'Follow the sound',
    '遠鳴り',
    'Two laps of closed streets against the engine you followed home. Listen for it in the corners.',
    [],
    0,
    2500000,
    1500,
    { closed: true, beside: true, late: true, legend: true, secret: true },
  ),
);
// The cars nobody sells (js/myths.js): a duel with the keeper of each, on the map only while the trials are done and the car is not
// yours, and the night parade, three events only those cars may enter. late and beside, as above; secret: not listed while locked.
const MYTH = { closed: true, beside: true, late: true, secret: true },
  PARADE = { ...MYTH, least: 'YY' };
EVENTS.push(
  ev(
    3,
    'myth1',
    'duel',
    's3',
    L(1),
    null,
    'The last cup',
    '最後の一献',
    'Ibuki Domon, one lap of the expressway, and the car nobody has ever bought from him. Win it and it is yours.',
    ['domon'],
    0,
    3000000,
    3000,
    { ...MYTH, myth: 'shuten' },
  ),
  ev(
    4,
    'myth2',
    'duel',
    'd4',
    COURSE('d4', 2, 5731, 'hakusan', 'kuramae', 'showa', 'sotobori', 'hakusan'),
    null,
    'Behind the mask',
    '面の裏',
    'Two laps of closed streets with Kiyo Anzai. Win, and the mask goes home with you.',
    ['kiyo'],
    0,
    4500000,
    4500,
    { ...MYTH, myth: 'hannya' },
  ),
  ev(
    5,
    'myth3',
    'duel',
    'b6',
    L(2),
    null,
    'Back to the moon',
    '月へ帰る',
    'Two laps with Teru Miyako before the moon goes down. Five gifts got you here. Only this gets you the car.',
    ['teru'],
    0,
    9000000,
    9000,
    { ...MYTH, myth: 'kaguya' },
  ),
  ev(
    5,
    'parade1',
    'race',
    's6',
    L(2),
    null,
    'The night parade',
    '百鬼夜行',
    'Once a year the three of them went out together. Now there are four, so there is a race.',
    ['domon', 'kiyo', 'teru'],
    0,
    9000000,
    6000,
    { ...PARADE, lift: -0.03 },
  ),
  ev(
    5,
    'parade2',
    'time',
    'r4',
    L(2),
    null,
    'Faster than its light',
    '光より先',
    'Two empty laps, timed for cars like yours. Nothing else in Tokyo has a time here.',
    [],
    0,
    8000000,
    5000,
    {
      ...PARADE,
      from: {
        who: 'teru',
        before: 'I was told that the headlamps have trouble keeping up. Would you check?',
        after: 'I saw the car, then I saw the light. I am going to sit down for a while.',
      },
    },
  ),
  ev(
    5,
    'parade3',
    'duel',
    'q3',
    DRAG(1200, 1),
    null,
    'Twelve hundred metres of thunder',
    '千二百米の雷',
    'Domon and his pipes, one straight line, and every window in Shinagawa.',
    ['domon'],
    0,
    8000000,
    5000,
    PARADE,
  ),
);
// The Wangan line (js/wangan.js), a road of the big map: a time trial in its traffic and a flat-out run on an empty road.
// far: out there; late and beside, as above: needed for nothing and counted for nothing else. Before the cars' own events,
// which come last (tools/car.mjs)
const WANGAN = { far: true, beside: true, late: true };
EVENTS.push(
  ev(
    3,
    'wangan1',
    'time',
    'w1',
    TO('Kawasaki works', '川崎の工場', 'wangan', 8300, 5820),
    'A',
    'Under the fairway',
    '航路の下',
    'Past the runway lights, down under the shipping lane and up among the chimneys. The lorries keep left. Mostly.',
    [],
    0.3,
    1700000,
    1300,
    WANGAN,
  ),
  ev(
    4,
    'wangan2',
    'time',
    'w2',
    TO('Daikoku', '大黒', 'wangan', 12900, 6200),
    null,
    'Top end',
    '湾岸最高速',
    'An empty Wangan from the tube to Daikoku: the works, both bridges, Yokohama on your right. Hold it flat and count.',
    [],
    0,
    3100000,
    2100,
    WANGAN,
  ),
);
// Daikoku pier (js/daikoku.js), down an exit of the Wangan: a run against the clock round the stacks of the container
// terminal, and one long slide down the loop to the car park. far, beside and late, as the Wangan's own
EVENTS.push(
  ev(
    3,
    'daikoku1',
    'time',
    'k2',
    TO('Berth four', '第四バース', 'daikoku', 2060, 1070),
    'B',
    'Stack gymkhana',
    'コンテナジムカーナ',
    'Eleven gates between the stacks, with a hairpin round each mast. A cone costs one second, a gate left out two.',
    [],
    0,
    1500000,
    1200,
    { ...WANGAN, gates: true }, // js/gymkhana.js
  ),
  ev(
    3,
    'daikoku2',
    'drift',
    'k1',
    TO('Car park', '駐車場', 'daikoku', 560, 530),
    'B',
    'Down the loop',
    '大黒ループ',
    'Two turns down to the car park, and everybody in it is watching. The longer a slide lasts, the more it is worth.',
    [],
    0,
    1400000,
    1300,
    { ...WANGAN, long: true, target: [1500, 3400, 5800] },
  ),
);
// The Tama valley (js/tama.js), past the end of the Chuo Expressway: the lake road, the whole valley in its light traffic, a long
// tofu run up to the lake, one slide after another down the gorge, and a run that a train cuts in two. far, beside and late, as
// the Wangan's own. train: the seconds after the start at which the bars of the level crossing are down
EVENTS.push(
  ev(
    3,
    'tama1',
    'time',
    'v1',
    TO('Far end of the dam', 'ダムの東', 'tama', 8250, 5320),
    'B',
    'Round the lake',
    '湖畔一周',
    'Bends, short tunnels, a red bridge, then the long straight over the dam. Nobody else is awake.',
    [],
    0,
    1600000,
    1300,
    { ...WANGAN, ease: 1.06 },
  ),
  ev(
    3,
    'tama2',
    'tofu',
    'v3',
    { ...TO('Tea house on the lake', '湖畔の茶屋', 'tama', 4085, 6705), dir: -1 },
    'B',
    'Last block of the night',
    '夜明け前の一丁',
    'The tea house serves breakfast at five. Up the gorge, over the dam and round the lake with a full tray.',
    [],
    0.1,
    1700000,
    1400,
    { ...WANGAN, ease: 1.05 },
  ),
  ev(
    3,
    'tama3',
    'drift',
    'v4',
    TO('Foot of the gorge', '渓谷の下', 'tama', 10180, 1855),
    'B',
    'River of smoke',
    '渓谷くだり',
    'Downhill from the dam, bend after bend beside the river. Keep the slide going and mind the rail.',
    [],
    0,
    1500000,
    1300,
    { ...WANGAN, target: [1400, 2600, 4200] },
  ),
  ev(
    4,
    'tama4',
    'time',
    'v5',
    TO('Shrine in the fields', '田んぼの社', 'tama', 12290, 4820),
    'A',
    'Beat the bell',
    '踏切まで',
    'The last train crosses the village road tonight. Be over the line before the bars come down, or wait for it like everybody else.',
    [],
    0,
    2100000,
    1600,
    { ...WANGAN, train: 90, ease: 1.08 },
  ),
  ev(
    4,
    'tama5',
    'time',
    'v2',
    { ...TO('Timber yard', '貯木場', 'tama', 1400, 11580), dir: -1 },
    null,
    'The whole valley',
    '多摩縦走',
    'Fields, village, gorge, dam, lake, and the old tunnel at the top. Twelve kilometres on one narrow road.',
    [],
    0.15,
    3000000,
    2200,
    { ...WANGAN, ease: 1.15 },
  ),
);
// Mt Kurokami (js/kurokami.js), up from the lake in the Tama valley: a run each way, a short one on the snow, tofu for the weather
// station, a slide round all six hairpins, and a duel down against the man who drives there every day (js/passdrive.js).
// far, beside and late, as the others out there
EVENTS.push(
  ev(
    3,
    'kuro1',
    'time',
    'mk1',
    TO('Summit car park', '山頂駐車場', 'kurokami', 8560, 7940),
    'A',
    'Up to the snow line',
    '雪線まで',
    'From the toll gate to the top: cedars, steam, six hairpins, grass. The last kilometre is white, so keep something back for it.',
    [],
    0,
    2000000,
    1500,
    { ...WANGAN, ease: 1.05 },
  ),
  ev(
    3,
    'kuro2',
    'time',
    'mk6',
    TO('Summit car park', '山頂駐車場', 'kurokami', 8560, 1430),
    'B',
    'White breath',
    '白い息',
    'Grass, then patches, then all of it white. A short one, to learn what the snow lets you do. Snow tyres help.',
    [],
    0,
    1300000,
    1100,
    { ...WANGAN, ease: 1.05 },
  ),
  ev(
    3,
    'kuro3',
    'tofu',
    'mk4',
    TO('Weather station', '山頂測候所', 'kurokami', 8340, 4780),
    'B',
    'Hot tofu, cold hands',
    '測候所へ一丁',
    'The man at the weather station has been alone up there for nine days. He asked for one thing.',
    [],
    0,
    1800000,
    1500,
    { ...WANGAN, ease: 1.05 },
  ),
  ev(
    3,
    'kuro4',
    'drift',
    'mk5',
    { ...TO('Top of the town', '湯の町の上', 'kurokami', 4790, 2200), dir: -1 },
    'A',
    'All six, sideways',
    '六連ヘアピン',
    'Six hairpins down to the steam. The locals number them, and wait at the fourth.',
    [],
    0,
    1900000,
    1500,
    { ...WANGAN, target: [1600, 3000, 4800] },
  ),
  ev(
    4,
    'kuro5',
    'time',
    'mk2',
    { ...TO('Toll gate', '料金所', 'kurokami', 560, 8060), dir: -1 },
    null,
    'All the way down',
    '黒髪くだり',
    'Snow first, while the tyres are cold. Then four hundred metres of mountain, and no reason to lift.',
    [],
    0,
    3000000,
    2200,
    { ...WANGAN, ease: 1.05 },
  ),
  ev(
    4,
    'kuro6',
    'duel',
    'mk3',
    { ...TO('Red bridge', '湯けむり橋', 'kurokami', 4240, 4110), dir: -1 },
    null,
    'Sixth bend',
    '六番カーブ',
    'Ginji has driven this road twice a day since he was eighteen. First over the red bridge, and the inns are asleep, so mind the horn.',
    ['ginji'],
    0,
    3400000,
    2300,
    { ...WANGAN, closed: true },
  ),
);
// The Shonan coast (js/shonan.js), past the end of the Wangan line, all three at an easy pace: back along the whole shore towards the
// light in the east, the first train of the day beside you, and breakfast for the inns on the island. As the valley's otherwise.
// train: the seconds after the start at which the train stands at the last halt
EVENTS.push(
  ev(
    3,
    'shonan1',
    'time',
    'e1',
    { ...TO('Foot of the hill', '坂の下', 'shonan', 440, 6510), dir: -1 },
    'B',
    'Into the light',
    '夜明けへ',
    'From the lighthouse back along the whole shore, with the sky turning pink ahead of you. No hurry. Well, a little.',
    [],
    0.12,
    1600000,
    1300,
    { ...WANGAN, ease: 1.24 },
  ),
  ev(
    3,
    'shonan3',
    'tofu',
    'e3',
    TO('Inns on the island', '島の宿', 'shonan', 6530, 5265),
    'B',
    'Breakfast on the island',
    '島の朝ごはん',
    'Four inns, one tray, and guests who get up with the fishermen. Over the cape, along the beach and across the bridge.',
    [],
    0.1,
    1700000,
    1400,
    { ...WANGAN, ease: 1.12 },
  ),
  ev(
    4,
    'shonan2',
    'time',
    'e2',
    TO('Isobe halt', '磯辺', 'shonan', 5330, 4425),
    null,
    'The first train',
    '始発と並んで',
    'It left while you were at the machine. Two green carriages, one track, and the sea on your left. Be at the last halt before it.',
    [],
    0.12,
    2100000,
    1600,
    { ...WANGAN, train: 142, ease: 1.24 },
  ),
);
// Shibuya and Harajuku (js/shibuya.js), one long street through both: a run through the traffic, a slide in front of everybody at the great
// crossing, another over the hill of the small hotels, tofu up Dogenzaka, the way back up the avenue, and all of it on an empty road.
// As the coast's otherwise
EVENTS.push(
  ev(
    3,
    'shibuya1',
    'time',
    'y1',
    TO('Yamate-dori', '山手通り', 'shibuya', 5560, 4840),
    'B',
    'Everybody is still up',
    '眠らない街',
    'Down the avenue, through Harajuku, over the great crossing and up the hill. The whole town is out, and half of it is driving.',
    [],
    0.15,
    1600000,
    1300,
    { ...WANGAN, ease: 1.12 },
  ),
  ev(
    3,
    'shibuya2',
    'drift',
    'y2',
    LIMIT(60),
    'B',
    'All eyes on the crossing',
    '交差点の主役',
    'For one minute every light is red but yours. Slide round the widest crossing in town, close to the rails, and they will cheer.',
    [],
    0,
    1500000,
    1300,
    { ...WANGAN, target: [1100, 2200, 3300] },
  ),
  ev(
    3,
    'shibuya3',
    'tofu',
    'y3',
    TO('Hotel Moon Boat', 'ホテル 月の舟', 'shibuya', 4700, 3450),
    'B',
    'Room service',
    '真夜中の冷やっこ',
    'Room 302 wants cold tofu at three in the morning and will not say why. Up Dogenzaka with a full tray.',
    [],
    0.12,
    1700000,
    1400,
    { ...WANGAN, ease: 1.1 },
  ),
  ev(
    4,
    'shibuya4',
    'drift',
    'y4',
    TO('Foot of the hill', '坂の下', 'shibuya', 5420, 1080),
    'A',
    'No vacancy',
    '満室御礼',
    'Over the hill between the small hotels, bend after bend. Quietly, they said. Nobody means it.',
    [],
    0,
    1900000,
    1500,
    { ...WANGAN, target: [900, 1700, 2700] },
  ),
  ev(
    4,
    'shibuya5',
    'time',
    'y5',
    { ...TO('Top of the avenue', '表参道', 'shibuya', 1130, 4930), dir: -1 },
    'A',
    'Under the zelkovas',
    '欅並木へ',
    'The other way round: the hill, the crossing, the back lane, and the lights in the trees at the end of it.',
    [],
    0.12,
    2100000,
    1600,
    { ...WANGAN, ease: 1.16 },
  ),
  ev(
    4,
    'shibuya6',
    'time',
    'y1',
    TO('End of Yamate-dori', '山手通り終点', 'shibuya', 6290, 5570),
    null,
    'Green all the way',
    '青信号の奇跡',
    'Once a year every signal between Aoyama and the hill agrees. Nobody else on the road, everybody at the rail.',
    [],
    0,
    3000000,
    2200,
    { ...WANGAN, ease: 1.16 },
  ),
);
// Asakusa and the river (js/asakusa.js): through the old town to the first bridge, a duel in lanes where a small car is worth more than a
// strong one, tofu for the boat houses, a slide from bank to bank, the way back up the river, and all three bridges on an empty road.
// As Shibuya's otherwise
EVENTS.push(
  ev(
    2,
    'asakusa1',
    'time',
    'as1',
    TO('Azumabashi', '吾妻橋', 'asakusa', 2540, 1810),
    'C',
    'Under the great lantern',
    '大提灯をくぐって',
    'The lanes, the red gate, the closed shops, the temple, and the river at the end of it. Six hundred years of town in a minute and a bit.',
    [],
    0.12,
    1000000,
    900,
    { ...WANGAN, ease: 1.12 },
  ),
  ev(
    3,
    'asakusa2',
    'duel',
    'as2',
    TO('Red gate', '川風門', 'asakusa', 1770, 970),
    'C',
    'Small is quick',
    '小さいが勝ち',
    'Shin brought a Raiden to a street as wide as a hospital corridor. In lanes like these a small, light car is enough to beat it.',
    ['shin'],
    0,
    1600000,
    1400,
    { ...WANGAN, closed: true, skill: 0.82 },
  ),
  ev(
    3,
    'asakusa3',
    'tofu',
    'as3',
    TO('Boat house Mizuki', '舟宿 みずき', 'asakusa', 3700, 2000),
    'B',
    'Supper on the water',
    '舟宿の冷やっこ',
    'The last pleasure boat of the night has guests and no tofu. Over the red bridge, down to the water, over the blue one.',
    [],
    0.1,
    1700000,
    1400,
    { ...WANGAN, ease: 1.1 },
  ),
  ev(
    3,
    'asakusa4',
    'drift',
    'as4',
    TO('Kuramaebashi', '蔵前橋', 'asakusa', 4090, 1500),
    'B',
    'Bank to bank',
    '川から川へ',
    'Off one bridge, along the water, on to the next, and back again. The boat people on the river give marks.',
    [],
    0,
    1800000,
    1500,
    { ...WANGAN, target: [1300, 2400, 3500] },
  ),
  ev(
    4,
    'asakusa5',
    'time',
    'as5',
    { ...TO('Temple road', '浅草寺通り', 'asakusa', 2260, 2400), dir: -1 },
    'A',
    'With the stream',
    '流れのままに',
    'From the tower back down the Sumida, three bridges in the other order, and the pagoda to steer by.',
    [],
    0.1,
    2000000,
    1600,
    { ...WANGAN, ease: 1.12 },
  ),
  ev(
    4,
    'asakusa6',
    'time',
    'as1',
    TO('Tower side', 'あかりタワー前', 'asakusa', 4900, 4170),
    null,
    'Three bridges before dawn',
    '夜明けの三橋',
    'Red, blue, yellow, and nobody on any of them. The whole river, once, before the first boats go out.',
    [],
    0,
    2800000,
    2100,
    { ...WANGAN, ease: 1.12 },
  ),
);
// Hot pursuit races: loop races that the police join (js/hotrace.js). late and beside, as above. `own`: how strong the field is
// (`band` there). Everything in metres driven: where they join, how, the heat at first and at the end, and the road blocks: which side the gap is on, and spikes in the easy one
const HOT = (chapter, id, spot, len, cls, name, jp, blurb, rivals, traffic, cash, fans, hot, more) =>
  ev(chapter, id, 'race', spot, len, cls, name, jp, blurb, rivals, traffic, cash, fans, { beside: true, late: true, hot, ...more });
EVENTS.push(
  HOT(
    2,
    'hot1',
    'hp1',
    M(5600),
    'B',
    'Uninvited',
    '招かれざる客',
    'Five cars, one road, and somebody has rung the police. They do not mind which of you they stop.',
    ['taichi', 'saeko', 'nao', 'mari'],
    0.25,
    1200000,
    850,
    {
      own: 0.89,
      from: 1100,
      how: 'behind',
      heat: [1, 2],
      blocks: [
        { at: 2495, side: 0 },
        { at: 4955, side: 1 },
      ],
    },
  ),
  HOT(
    3,
    'hot2',
    'hp2',
    L(1),
    'A',
    'Dark at the kerb',
    '路肩の影',
    'Two cars with their lamps off, waiting past the middle of the bridge. Hideo has brought something for them.',
    ['yuki', 'jun', 'hideo', 'mari'],
    0.3,
    1900000,
    1300,
    {
      own: 0.79,
      from: 1100,
      how: 'parked',
      heat: [2, 3],
      blocks: [
        { at: 2665, side: -1 },
        { at: 5135, side: 0 },
      ],
      tool: { who: 'hideo' },
    },
  ),
  HOT(
    3,
    'hot3',
    'hp3',
    M(5600),
    'A',
    'Rain check',
    '雨の検問',
    'Wet road, red lamps in every puddle, and Isao says he knows where the gaps are. He does not.',
    ['jun', 'yuki', 'isao', 'nao'],
    0.25,
    2000000,
    1350,
    {
      own: 0.88,
      from: 900,
      how: 'behind',
      heat: [2, 3],
      blocks: [
        { at: 2740, side: 1 },
        { at: 4870, side: -1 },
      ],
      tool: { who: 'isao' },
    },
    { rain: true },
  ),
  HOT(
    4,
    'hot4',
    'hp4',
    L(1),
    null,
    'The narrow side',
    '狭い方へ',
    'From tonight there are spikes in the easy gap. The other one is as wide as your car and a hand.',
    ['chiaki', 'shin', 'kaoru', 'yuki', 'isao'],
    0.3,
    3200000,
    1900,
    {
      own: 0.62,
      from: 1015,
      how: 'parked',
      heat: [3, 4],
      blocks: [
        { at: 2355, side: 1, spikes: true },
        { at: 4435, side: -1, spikes: true },
        { at: 5165, side: 0 },
      ],
      tool: { who: 'chiaki' },
    },
  ),
  HOT(
    4,
    'hot5',
    'hp5',
    M(7600),
    null,
    'All cars, all wards',
    '全車緊急',
    'The interceptors are out tonight, and there is more than a lap of it.',
    ['shin', 'chiaki', 'isao', 'yuki', 'jun'],
    0.3,
    3500000,
    2100,
    {
      own: 0.64,
      from: 700,
      how: 'behind',
      heat: [3, 4],
      blocks: [
        { at: 1675, side: -1 },
        { at: 3885, side: 1, spikes: true },
        { at: 6015, side: -1, spikes: true },
      ],
      tool: { who: 'shin' },
    },
  ),
  HOT(
    5,
    'hot6',
    'hp6',
    L(2),
    null,
    'Shiosai run',
    '潮騒ラン',
    'Two laps of everything, in the rain, with everybody they have behind you and one of them overhead.',
    ['rei', 'kiko', 'tomo', 'shin', 'yuki'],
    0.3,
    4300000,
    2700,
    {
      own: 0.53,
      from: 900,
      how: 'behind',
      heat: [2, 5],
      even: 0.97,
      blocks: [
        { at: 2450, side: 1, spikes: true },
        { at: 5870, side: 0 },
        { at: 8080, side: -1, spikes: true },
        { at: 10550, side: 1, spikes: true },
      ],
      tool: { who: 'kiko' },
      heli: true,
    },
    { rain: true },
  ),
  // the mountain has its own: against the clock, with js/passchase.js for the two behind you. grades: how much of the gold time each medal allows
  ev(
    4,
    'hot7',
    'time',
    'hp7',
    TO('Foot of the pass', '月見峠の麓', 'pass', 372, 2902),
    null,
    'Down the mountain',
    '下り一本',
    'Two interceptors have come up to see the view, and they have seen you instead. Six hairpins to the tunnel. They do not know about the drains.',
    [],
    0,
    3300000,
    2200,
    {
      dir: -1,
      beside: true,
      late: true,
      closed: true,
      ease: 1.04, // two cars behind you and a gap to go through: a little more time than the reference car alone
      grades: [1, 1.058, 1.442],
      hot: { hill: 'down', from: 36, heat: [3, 3], blocks: [{ at: 2268 }] },
    },
  ),
  // the same way down as a race: two rivals from the lookout beside you, and the police behind you (js/passchase.js `Over`)
  ev(
    5,
    'hot8',
    'race',
    'hp7',
    TO('Foot of the pass', '月見峠の麓', 'pass', 372, 2902),
    null,
    'Over the top',
    '峠越え',
    'Haruka and Rei are waiting at the lookout, and so are two interceptors. First to the tunnel. The police have picked you.',
    ['haruka', 'rei'],
    0,
    3600000,
    2400,
    {
      dir: -1,
      beside: true,
      late: true,
      closed: true,
      fit: 'A',
      hot: { hill: 'race', from: 36, heat: [3, 3], blocks: [{ at: 2268 }], own: 0.77 },
    },
  ),
);
// The second pack for the police side, medals of which count for your rank (js/force.js). late and beside, as above. duty:
//   lone  one runaway in a fast car, on the ring, to the last tunnel before the next prefecture (`out`). grit: how much of a blow gets through to them (js/harm.js)
//   call  no runaway: be there in time, lamps on (js/patrol.js)
//   join  a pursuit race from the other side (js/patrolrace.js): target is how many you stop for bronze, silver and gold
const DUTY = (chapter, id, spot, data, name, jp, blurb, traffic, cash, fans, [before, after], more) =>
  ev(chapter, id, 'patrol', spot, data, null, name, jp, blurb, [], traffic, cash, fans, {
    beside: true,
    late: true,
    from: { who: { name: 'Sergeant Okabe', jp: '岡部巡査部長' }, before, after },
    ...more,
  });
const LONE = (unit, dist, runner, tools, times, grit, name, jp) => ({
  ...{ duty: 'lone', unit, dist, runners: [runner], tools: [tools], times, grit },
  out: { name, jp },
});
const CALL = (unit, times, to) => ({ duty: 'call', unit, times, ...to });
const JOIN = (unit, dist, target, racers, raid) => ({ duty: 'join', unit, dist, target, racers, raid });
EVENTS.push(
  DUTY(
    2,
    'lone1',
    'pc1',
    LONE(1, 7700, 'raiden', ['jammer'], [65, 110, 270], 0.8, 'Saitama', '埼玉'),
    'The last tunnel',
    '最後のトンネル',
    "One big V8, once round the ring, then north. After the tunnel they are somebody else's.",
    0.25,
    900000,
    850,
    [
      'Past that tunnel it is Saitama, and Saitama does not answer my calls. Stop them on this side.',
      'I rang Saitama to tell them. They asked who I was.',
    ],
  ),
  DUTY(
    2,
    'call1',
    'pc8',
    CALL(0, [110, 135, 170], TO('the lift in Shinjuku', '新宿の昇降機', 'shinjuku', 905, 3255)),
    'Stuck between floors',
    '階の間',
    'Eleven people in a lift in Shinjuku, and it plays the same song. Lamps on. Do not touch anybody.',
    0.4,
    900000,
    850,
    [
      'The lift man is in your back seat and he gets car sick. Everybody will let you by. Do not make them sorry for it.',
      'They are out. They were all singing. The lift man says you corner very well.',
    ],
  ),
  DUTY(
    3,
    'lone2',
    'pc2',
    LONE(1, 9380, 'inazuma', ['jammer', 'pulse'], [60, 100, 300], 0.9, 'Yamanashi', '山梨'),
    'No signal',
    '圏外',
    'They jam the radio, the map and me. You will have to look out of the window.',
    0.25,
    1600000,
    1300,
    [
      'When the map goes, look for tail lights. That is how we did it before the map.',
      'I heard nothing but noise for four minutes. Then I heard you say 確保. Lovely.',
    ],
  ),
  DUTY(
    3,
    'call2',
    'pc9',
    CALL(1, [82, 98, 130], TO('the clinic in Shinjuku', '新宿の診療所', 'shinjuku', 905, 2960)),
    'The cool box',
    '保冷箱',
    'A cool box from the airport, off the bridge and through two tunnels. A doctor in Shinjuku is waiting for it.',
    0.4,
    1600000,
    1300,
    [
      'It does not mind speed. It minds walls. Two seconds for every car you touch, five for every wall. That is from the doctor.',
      'The doctor said thank you. Then the doctor said it was ice cream, and there had been a mix-up.',
    ],
  ),
  DUTY(
    3,
    'join1',
    'pc5',
    JOIN(0, 9600, [2, 3, 5], ['kirara', 'momo', 'kagero', 'tsubame', 'royale'], {
      own: 0.84,
      grit: 0.85,
      heat: 2,
      blocks: [
        { at: 2790, side: 0 },
        { at: 5250, side: 1 },
        { at: 7560, side: -1 },
      ],
    }),
    'The other side of it',
    '追う側',
    'You know these races. Tonight you wait at the kerb with the lamps off, and they come past you.',
    0.2,
    1600000,
    1300,
    [
      'Five of them, one road, and you. My people set up the blocks. The gap is where it always is. You used to complain about it.',
      'I have a full page and no pen left. Some of them asked if you were new.',
    ],
  ),
  DUTY(
    4,
    'lone3',
    'pc3',
    LONE(1, 12180, 'falkner', ['pulse', 'jammer'], [95, 150, 320], 0.85, 'Saitama', '埼玉'),
    'Twice round',
    '二周目',
    'The tail of that car goes light when they lift. They have been round once already to look at you.',
    0.25,
    2900000,
    2200,
    [
      'Wait until they have used the pulse. Then you have half a minute with a working engine. I counted.',
      'They said they were only going home. Home is the other way.',
    ],
  ),
  DUTY(
    4,
    'call3',
    'pc10',
    CALL(1, [120, 140, 180], TO('the last bus', '最終バス', 'shinjuku', 1670, 3570)),
    'The last bus',
    '最終バス',
    'The night bus has stopped across two lanes in Shinjuku, and the driver has lost the key.',
    0.5,
    2900000,
    2200,
    [
      'You have the spare key. There is one spare key. Please do not ask me how I know there is only one.',
      'It was in the lock the whole time. They would like you to have the spare.',
    ],
  ),
  DUTY(
    4,
    'join2',
    'pc6',
    JOIN(1, 11200, [3, 4, 6], ['suisei', 'raiden', 'inazuma', 'kamome', 'kagero', 'tengu'], {
      own: 0.8,
      grit: 0.95,
      heat: 3,
      blocks: [
        { at: 1600, side: 1 },
        { at: 4100, side: -1, spikes: true },
        { at: 6500, side: 0 },
        { at: 8900, side: 1, spikes: true },
      ],
    }),
    'Six on the bridge',
    '橋の六台',
    'Six fast ones over the bay, and an interceptor waiting under the last lamp.',
    0.2,
    2900000,
    2200,
    [
      'Take the last one first. The rest will slow down to see who it was. They always do.',
      'Six cars. The tow truck driver has started bringing sandwiches.',
    ],
  ),
  DUTY(
    5,
    'lone4',
    'pc4',
    LONE(3, 11750, 'tempesta', ['jammer', 'pulse'], [85, 135, 330], 0.65, 'Kanagawa', '神奈川'),
    'The wedge',
    '楔',
    'A red wedge as wide as the lane, wet road, and the south tunnel at the end of it.',
    0.25,
    3400000,
    2300,
    [
      'It is low enough to go under the barrier at the car park. I have seen it. Do not try that.',
      'It is in our yard now. Everybody walks past it slowly. So do I.',
    ],
    { rain: true },
  ),
  DUTY(
    5,
    'call4',
    'pc11',
    CALL(3, [145, 170, 215], TO('the ward in Shinjuku', '新宿の産院', 'shinjuku', 1805, 4141)),
    'Two in the back',
    '二人とも元気',
    'Someone in your back seat is about to have a baby. It is raining, it is Friday, and everybody is out.',
    0.6,
    3400000,
    2300,
    [
      'Smooth. Not slow. If anybody back there shouts, it is not about your driving.',
      'Both well. They asked for your name, for the baby. I had to say there was no name.',
    ],
    { rain: true },
  ),
  DUTY(
    5,
    'join3',
    'pc7',
    JOIN(3, 12840, [2, 3, 5], ['gekko', 'falkner', 'oni', 'tempesta', 'inazuma', 'suisei'], {
      own: 0.78,
      grit: 1.15,
      heat: 4,
      blocks: [
        { at: 2300, side: -1, spikes: true },
        { at: 4700, side: 1 },
        { at: 7000, side: 1, spikes: true },
        { at: 9200, side: 0 },
        { at: 11200, side: -1, spikes: true },
      ],
    }),
    'Everybody tonight',
    '今夜の全員',
    'Two laps, six cars, every unit that starts, and the helicopter if you ask for it.',
    0.2,
    3400000,
    2300,
    [
      'This is all of them. If you stop six I am putting in for a holiday, and you can have the desk.',
      'I put in for the holiday. They want you to sign it.',
    ],
  ),
);
// The grand loop (js/grandloop.js): once round the whole big map, by the route that file holds, back to its own start line.
// grand: slip roads, side roads and gates are open in it. late and beside, as above
EVENTS.push(
  ev(
    5,
    'loop1',
    'time',
    'gl',
    M(46990),
    null,
    'The grand loop',
    '大周遊',
    'Bay, shore, snow, valley, expressway and home again. Forty-seven kilometres without a stop. Fill the thermos first.',
    [],
    0.15,
    9000000,
    6000,
    { grand: true, beside: true, late: true },
  ),
);
// In the typhoon (js/typhoon.js): a storm of their own, the same each time, and its eye goes over after a minute. late and beside, as above
EVENTS.push(
  ...[
    ev(
      3,
      'storm1',
      'tofu',
      'b6',
      M(5200),
      null,
      'Typhoon takeaway',
      '台風の出前',
      'Somebody on the far side of the bay is hungry, and the wind has views on your tray.',
      [],
      0.15,
      2200000,
      1800,
    ),
    ev(
      4,
      'storm2',
      'time',
      'b4',
      L(1),
      null,
      'Ahead of the storm',
      '台風を背に',
      'One lap while the gates are still open. In the middle of it the sky clears. Do not trust it.',
      [],
      0.3,
      3200000,
      2600,
    ),
    ev(
      5,
      'storm3',
      'race',
      'r4',
      L(1),
      null,
      'The eyewall',
      '嵐の目',
      'Three who did not stay at home. Keep a hand ready for the bridge.',
      ['saeko', 'nao', 'riku'],
      0,
      5200000,
      3800,
    ),
  ].map(e => ({ ...e, rain: true, typhoon: true, beside: true, late: true })),
);
// One for each car from the second-hand lot, for that car only (js/lot.js). late and beside, as above
EVENTS.push(...lot.lotEvents({ ev, L, COURSE, SHAKE }).map(e => ({ ...e, beside: true, late: true })));
const BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));
/** Who is about at night: rivals first met in this chapter or the one before */
const FIRST = Object.fromEntries(
  Object.keys(RIVALS).map(id => [
    id,
    RIVALS[id].from ??
      Math.min(
        ...EVENTS.filter(e => e.rivals.includes(id) && e.road !== 'pass' && !e.least && !e.season && !e.myth && !e.only && !e.hot).map(
          e => e.chapter,
        ),
      ),
  ]),
);
export const rivalsFor = chapter => Object.keys(RIVALS).filter(id => FIRST[id] === chapter || FIRST[id] === chapter - 1);
export const eventById = id => BY_ID[id];
export const eventLength = e => (e.laps ? e.laps * LOOP_M : e.dist);

const MEDAL = { gold: 1, silver: 0.72, bronze: 0.52 };
const RANK = { bronze: 1, silver: 2, gold: 3 };
const num = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? +v : d);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** A part level out of a save. More than there is counts as the best that money buys */
const cleanLevel = (parts, p) => {
  const n = obj(parts)[p] | 0;
  return switched(p) ? +(n === 1) : n > X_LEVEL ? TOP_LEVEL : Math.max(0, n);
};
const FITTED = [...PART_IDS, 'swap'],
  /** What can be fitted to a car: the nine parts and the swap, or the four modifications of a car nobody sells */
  fitting = id => (CAR_STATS[id].myth ? myths.MOD_IDS : FITTED),
  /** On or off, not levels */
  switched = p => p === 'swap' || myths.MOD_IDS.includes(p);
// paints above LOOK_MAX are prizes: the story's (gift), the rival's who learns you (page) and the driving school's (lic)
/** The prize paints of the school and of wanted level 5 (js/wanted.js) that this save has */
const paintsOf = s => [...schoolPaints(s), ...(wanted.hasPaint(s) ? [wanted.PAINT] : []), ...risePaints(s), ...luckPaints(s)];
const cleanLook = (l, gift, page, far, lic) =>
  Object.fromEntries(
    Object.entries(LOOK_MAX).map(([k, m]) => {
      const n = obj(l)[k] | 0;
      const prize = k === 'paint' && ((page && n === shadow.SHADOW_PAINT) || (far && n === legend.PAINT) || lic?.includes(n));
      return [k, prize ? n : clamp(n, 0, k === 'paint' && gift ? GIFT_PAINT : m)];
    }),
  );
const fail = why => ({ ok: false, why });
/** Every part level that goes with a garage car: what is fitted, and better parts taken off and kept (had) */
export const ownedParts = c => ({ ...c.parts, ...c.had });
/** What a car is worth: its price and every part level fitted to it */
export function carValue(id, parts = {}) {
  const price = CAR_STATS[id].price;
  if (CAR_STATS[id].myth) return price + myths.MYTH[id].mods.reduce((a, m, i) => a + (parts[myths.MOD_IDS[i]] ? m.price : 0), 0);
  return PART_IDS.reduce(
    (a, p) => a + [1, 2, 3, X_LEVEL].reduce((b, n) => b + (parts[p] >= n ? partPrice(id, p, n) : 0), 0),
    price + (parts.swap ? proto.swapOf(id).price : 0),
  );
}
/** The pink slips record of a save, or null. Anything that does not add up is dropped, and the player keeps their cars */
function cleanSlip(raw, cars, gauges) {
  const d = obj(raw),
    has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k),
    int = v => Math.floor(num(v)),
    list = v => (Array.isArray(v) ? v : []),
    // a car that is not in the garage, cleaned exactly as a garage car is, with the gauges fitted to it
    kept = (id, c) => new Career({ gauges, cars: { [id]: obj(c) } }).state.cars[id],
    one = x => (has(RIVALS, x?.r) && has(CAR_STATS, x.car) && x.kept ? { r: x.r, car: x.car, kept: kept(x.car, x.kept) } : null);
  const slip = {
    n: int(d.n),
    after: num(d.after),
    won: [...new Set(list(d.won).filter(r => has(RIVALS, r)))],
    lost: list(d.lost)
      .map(x => one(x) && { ...one(x), tried: x.tried ? 1 : 0 })
      .filter(Boolean),
  };
  const prize = one(d.prize),
    st = obj(d.stake),
    theirs = one({ ...obj(st.theirs), r: st.r });
  if (prize) slip.prize = prize;
  if (
    theirs &&
    int(st.n) > 0 &&
    has(cars, st.mine) &&
    Object.keys(cars).length > 1 &&
    (!st.back || slip.lost.some(x => x.r === st.r && x.car === theirs.car && !x.tried))
  )
    slip.stake = {
      n: int(st.n),
      r: st.r,
      mine: st.mine,
      theirs: { car: theirs.car, kept: theirs.kept },
      ...(st.back ? { back: 1 } : {}),
      ...(st.live ? { live: 1 } : {}),
      ...(st.left ? { left: 1 } : {}),
    };
  return slip.n || slip.after || slip.won.length || slip.lost.length || slip.prize || slip.stake ? slip : null;
}
const slotName = (n, i) => (typeof n === 'string' && n.trim() ? n.trim().slice(0, 16) : 'Setup ' + (i + 1));

/** What a save says is fitted, without anything unknown or not owned. Null for the standard cluster with nothing added. */
function cleanGauge(v, own) {
  const o = obj(v),
    has = (k, kind) => typeof k === 'string' && own.includes(k) && GAUGES[k].kind === kind,
    out = {};
  if (has(o.cluster, 'cluster')) out.cluster = o.cluster;
  if (has(o.light, 'light')) out.light = o.light;
  if (has(o.gps, 'gps')) out.gps = o.gps;
  for (const k of GAUGE_IDS) if (o[k] === true && has(k, 'extra')) out[k] = true;
  return Object.keys(out).length ? out : null;
}

const PATROLS = EVENTS.filter(e => e.type === 'patrol'); // whose medals open the police cars of force.js
const GRADES = [1, 1.07, 1.16];
export class Career {
  constructor(saved) {
    if (typeof saved === 'string') {
      try {
        saved = JSON.parse(saved);
      } catch {
        saved = null;
      }
    }
    const d = obj(saved),
      st = obj(d.stats);
    const s = (this.state = {
      cash: num(d.cash, START_CASH),
      fans: num(d.fans),
      cars: {},
      current: null,
      done: {},
      traps: {},
      story: cleanStory(null, 1),
      gauges: Array.isArray(d.gauges) ? [...new Set(d.gauges)].filter(k => GAUGE_IDS.includes(k) && GAUGES[k].price) : [],
      stats: {
        km: num(st.km),
        topKmh: num(st.topKmh),
        driftBest: num(st.driftBest),
        skillBest: num(st.skillBest),
        escapes: num(st.escapes),
      },
    });
    for (const [id, r] of Object.entries(obj(d.done)))
      if (BY_ID[id] && MEDAL[obj(r).medal]) {
        const best = num(r.best);
        // times from when one group was all there was to shake off cannot be beaten now: the medal stays, the time goes
        s.done[id] = { medal: r.medal, best: best < (BY_ID[id].waves || 0) * 13 ? 0 : best };
      }
    s.story = cleanStory(d.story, this.chapter());
    const far = legend.cleanLegend(d.legend, s.done); // the engine you followed (js/legend.js): only once there is something
    if (far) s.legend = far;
    const stash = hot.cleanStash(d.stash, this.standing()); // hidden parts: kept only once one has been heard of
    if (stash) s.stash = stash;
    const cats = cleanCats(d.cats); // lucky cats: kept only once one is found
    if (cats) s.cats = cats;
    const clubbing = club.cleanClub(d.club); // house mode's switches: only what differs from the standard
    if (clubbing) s.club = clubbing;
    const dared = dares.cleanDares(d.dares); // dares met: the same
    if (dared) s.dares = dared;
    const hideouts = cleanHideouts(d.hideouts); // places you have hidden in: the same
    if (hideouts) s.hideouts = hideouts;
    const zoned = zones.clean(d.zones); // best of each speed and drift zone: kept only once there is one
    if (zoned) s.zones = zoned;
    const tools = cleanTools(d.tools); // from under the counter of the bar: kept only once there is one
    if (tools) s.tools = tools;
    const police = force.cleanForce(d.force); // the police garage, the same way
    if (police) s.force = police;
    const nightly = cleanNightly(d.nightly); // tonight's list: kept only once one has been dealt
    if (nightly) s.nightly = nightly;
    const sold = sale.cleanSold(d.sold, CAR_STATS); // cars sold to the dealer (js/sell.js): before the finds, which ask
    if (sold) s.sold = sold;
    const luck = cleanLuck(d.luck); // prize tickets and what Fukubiki Hall gave (js/luck.js). Before the cars too: its paints
    if (luck) s.luck = luck;
    const school = cleanSchool(d.school); // licence tests, once there is a medal. Before the cars: some wear its prizes
    if (school) s.school = school;
    const floor = cleanFloor(d.floor); // the skill moves learned in Warehouse 88 (js/warehouse.js)
    if (floor) s.floor = floor;
    const hunted = wanted.cleanWanted(d.wanted); // bounty and the wanted level (js/wanted.js): before the cars, one may wear its paint
    if (hunted) s.wanted = hunted;
    const risen = cleanRise(d.rise, s); // your rise (js/rise.js): before the cars, some wear its prizes
    if (risen) s.rise = risen;
    const seams = kintsugi.clean(d.kintsugi); // the bowl mended with gold (js/kintsugi.js), once a scar has been earned
    if (seams) s.kintsugi = seams;
    for (const [id, c] of Object.entries(obj(d.cars))) {
      if (!CAR_STATS[id] || (CAR_STATS[id].myth && !s.done[myths.MYTH[id].event])) continue; // one of the three is only ever won
      const parts = {};
      for (const p of fitting(id)) {
        const n = cleanLevel(obj(c).parts, p);
        if (n) parts[p] = n;
      }
      const look = cleanLook(obj(c).look, this.gift, this.page, this.far, paintsOf(s)),
        owned = Array.isArray(obj(c).owned) ? obj(c).owned.filter(x => typeof x === 'string') : [];
      s.cars[id] = { parts, look, owned };
      const design = cleanDesign(obj(c).design); // custom paint: kept only while there is something on the car
      if (design) s.cars[id].design = design;
      // parts taken off for older ones stay with the car: the best level bought, kept only where it is above the one fitted
      const had = {};
      for (const p of fitting(id)) {
        const n = cleanLevel(obj(c).had, p);
        if (n > (parts[p] || 0)) had[p] = n;
      }
      if (Object.keys(had).length) s.cars[id].had = had;
      // setups: keep only legal values that differ from this car's defaults
      const def = sheet.defaults(id, specOf(id, parts)),
        setup = sheet.clean(obj(c).setup, def),
        slots = Array.from({ length: 3 }, (_, i) => {
          const x = obj(Array.isArray(obj(c).slots) ? c.slots[i] : null);
          return x.setup ? { name: slotName(x.name, i), setup: sheet.clean(x.setup, def) } : null;
        });
      if (Object.keys(setup).length) s.cars[id].setup = setup;
      if (slots.some(Boolean)) s.cars[id].slots = slots;
      const fit = cleanGauge(obj(c).gauge, s.gauges);
      if (fit) s.cars[id].gauge = fit;
      const mods = hot.cleanMods(obj(c).mods, s);
      if (mods.length) s.cars[id].mods = mods;
      const tough = guard.cleanGuard(obj(c).guard); // tougher parts, only once bought
      if (tough) s.cars[id].guard = tough;
      const hurt = repairs.cleanHarm(obj(c).harm); // damage from free roam, until the mechanic has put it right
      if (hurt) s.cars[id].harm = hurt;
      const fuel = cleanFuel(obj(c).fuel); // what is in the tank, only while it is not full (js/fuel.js)
      if (fuel !== undefined) s.cars[id].fuel = fuel;
      if (obj(c).snow === 1) s.cars[id].snow = 1; // snow tyres, only once bought
      if (obj(c).snow === 1 && obj(c).snowOff === 1) s.cars[id].snowOff = 1; // and only while they are taken off
      const tale = history.clean(obj(c).tale); // what has happened to it: kept only once there is something
      if (tale) s.cars[id].tale = tale;
    }
    // one of the three nobody sells, won: it cannot be lost, whatever the save says
    for (const m of myths.MYTHS) if (s.done[m.event] && !s.cars[m.id]) s.cars[m.id] = { parts: {}, look: cleanLook(), owned: [] };
    const told = Array.isArray(d.myths) ? myths.MYTHS.map(m => m.id).filter(id => d.myths.includes(id)) : []; // whose keeper has called
    if (told.length) s.myths = told;
    const house = rules.cleanRules(d.rules); // the house rules, only where they differ from the standard
    if (house) s.rules = house;
    const taxi = cleanTaxi(d.taxi); // night taxi: kept only once a ride has been finished
    if (taxi) s.taxi = taxi;
    const jumps = cleanJumps(d.jumps); // jump into traffic: whose night you have driven, once there is one
    if (jumps) s.jumps = jumps;
    const stamps = cleanStamps(d.stamps); // the stamp book: what has been shown and paid, once there is any
    if (stamps) s.stamps = stamps;
    const followers = cleanFanclub(d.fanclub); // the fan club: kept only once something has happened in it
    if (followers) s.fanclub = followers;
    const chase = cleanChase(d.chase); // police chases in free roam: the best of each, once there has been one
    if (chase) s.chase = chase;
    if (hunted) (delete s.wanted, (s.wanted = hunted)); // after the chases, where a chase in play puts it
    Object.assign(s, dawn.clean(d, Object.keys(BY_ID), s.done)); // dawn times: only after the finale
    const pages = book.clean(d.book); // the car book: only once something is in it
    if (pages) s.book = pages;
    s.current = s.cars[d.current] ? d.current : Object.keys(s.cars)[0] || null;
    for (const t of TRAPS) if (num(obj(d.traps)[t.id])) s.traps[t.id] = num(d.traps[t.id]);
    s.finds = barn.cleanFinds(d.finds, s);
    s.ending = clamp(d.ending | 0, 0, 2); // the ending: not yet offered, offered once, watched
    // to the end of the save, where a win in play puts it: the cars above needed it for their colour
    if (far) (delete s.legend, (s.legend = far));
    const nights = cleanNights(d.nights); // only the switch in Settings, and only while it is off
    if (nights) s.nights = nights;
    const blown = cleanTyphoon(d.typhoon); // typhoons met, and the eyes stood in: once there has been one
    if (blown) s.typhoon = blown;
    const season = cleanSeason(d.season); // the switch in Settings, only while one season is picked
    if (season) s.season = season;
    const year = cleanYear(d.year); // how far the seasons have turned, once they have begun to
    if (year != null) s.year = year;
    // highway battles: wins and losses against each rival, kept only once there are any
    for (const [id, r] of Object.entries(obj(d.rec))) {
      const [won, lost] = Array.isArray(r) ? r.map(n => Math.min(999, Math.floor(num(n)))) : [];
      if (RIVALS[id] && (won || lost)) (s.rec ||= {})[id] = [won || 0, lost || 0];
    }
    if (d.gutter === 1) s.gutter = 1; // Haruka has told you about the drains of the pass
    // car meets: the distance driven when you last showed your car, kept only once you have
    if (typeof d.shown === 'number' && d.shown >= 0) s.shown = Math.min(d.shown, s.stats.km);
    if (typeof d.shownRoof === 'number' && d.shownRoof >= 0) s.shownRoof = Math.min(d.shownRoof, s.stats.km);
    if (typeof d.shownPier === 'number' && d.shownPier >= 0) s.shownPier = Math.min(d.shownPier, s.stats.km); // and at Daikoku (js/meet-daikoku.js)
    const own = notes.cleanNotes(d.notes, BY_ID, [...CAR_IDS, ...lot.LOT_IDS], CLASSES); // your notes on the events, once there are any
    if (own) s.notes = own;
    // the mechanic's night: kept only once he has been hired
    const gen = cleanGen(d.gen);
    if (gen) s.gen = gen;
    // pink slips. A race still open here was left behind: a loss if the page was closed on it, else it never happened
    const slip = cleanSlip(d.slip, s.cars, s.gauges);
    if (slip) s.slip = slip;
    if (slip?.stake) {
      const out = this.settle(slip.stake.n, slip.stake.left ? 'lose' : 'void');
      if (out?.outcome === 'lose') this.slipNews = out;
    }
    // prototype tokens: what was spent and what the police gave, kept only once there is any of it
    const held = Object.values(s.cars).reduce((a, c) => a + proto.tokensIn(ownedParts(c), PART_IDS), 0),
      tokens = proto.cleanProto(d.proto, held, isDay);
    if (tokens) s.proto = tokens;
    const mail = cleanMail(d.mail, s.stats.km); // messages from rivals: kept only once there are any
    if (mail) s.mail = mail;
    const shelf = cups.cleanCups(d.cups); // night cups: best finishes, and the one under way
    if (shelf) s.cups = shelf;
    const cup = cups.cleanCup(d.cup, s.cars);
    if (cup) s.cup = cup;
    if (cup?.left) this.cupNews = cups.settle(s, null, rules.rate(s.rules || {}, rules.RACE)); // the page was closed in the middle of a round
    const learnt = shadow.clean(d.shadow); // what the rival who learns you has counted
    if (learnt) s.shadow = learnt;
  }
  /** An effect of your rise in the garage and the shops (js/perks.js). On the road ask camp.perk */
  perk(id) {
    return perkOf(this.state, id);
  }
  /** What an event has come to: {medal, best} or undefined. In another night (js/again.js) the story's events begin again, and state.done keeps the best */
  now(id) {
    return again.now(this.state, id);
  }
  /** The chapter the story is in. chapter() is how far you ever came, and what is open in the city goes by that */
  storyChapter() {
    return again.chapter(this.state) ?? this.chapter();
  }
  /** The bar's story of this night */
  get story() {
    return again.story(this.state);
  }
  /** Take over another save whole: some keys exist only when there is something in them, so none may be left behind */
  replace(saved) {
    const next = new Career(saved);
    for (const k in this.state) delete this.state[k];
    Object.assign(this.state, next.state);
    this.slipNews = next.slipNews;
    this.cupNews = next.cupNews;
  }
  toJSON() {
    return JSON.parse(JSON.stringify(this.state));
  }

  get car() {
    return this.state.cars[this.state.current] || null;
  }
  owns(id) {
    return !!this.state.cars[id];
  }
  addCar(id) {
    const fit = this.car?.gauge; // a new car starts with the gauges of the one you came in
    this.state.cars[id] = { parts: {}, look: cleanLook(), owned: [] };
    if (fit) this.state.cars[id].gauge = { ...fit };
    this.state.current = id;
  }
  pickStarter(id) {
    if (Object.keys(this.state.cars).length) return fail('You already have a car');
    if (!STARTERS.includes(id)) return fail('Not a starter car');
    this.addCar(id);
    history.add(this.state.cars[id], id, 'g');
    return { ok: true };
  }
  /** The pay rate in per cent for an event, 'road' or 'battle': js/rules.js sets payRate once there is a game */
  payPct(at) {
    const pct = this.payRate?.(at) ?? 100,
      more = at === 'road' && this.road ? this.road('cash') : 0; // js/perks.js, on the open road only
    return more ? pct * (1 + more) : pct;
  }
  /** Fans earned on the open road, with what your rise adds */
  moreFans(n) {
    const more = this.road ? this.road('fans') : 0;
    return more ? Math.round(n * (1 + more)) : n;
  }
  pay(n) {
    if (this.state.cash < n) return false;
    this.state.cash -= n;
    return true;
  }
  buyCar(id) {
    if (!CAR_STATS[id] || CAR_STATS[id].find || CAR_STATS[id].myth) return fail('No such car');
    if (this.owns(id)) return fail('Already in your garage');
    if (lot.LOT_FROM[id] > this.chapter()) return fail(`On the lot from chapter ${lot.LOT_FROM[id]}`);
    if (!this.pay(CAR_STATS[id].price)) return fail('Not enough money');
    this.addCar(id);
    history.add(this.state.cars[id], id, 'g', { value: lot.isUsed(id) ? 3 : 1 });
    return { ok: true };
  }
  /** What the dealer gives for a car you own (js/sell.js) */
  salePrice(id) {
    const c = this.state.cars[id];
    return c
      ? sale.salePrice(id, ownedParts(c), CAR_STATS, carValue, this.perk('resale')) +
          Math.round((guard.value(c, CAR_STATS[id].price) * sale.SHARE) / 1000) * 1000 -
          Math.ceil(repairs.total(this.bill(id)) / 1000) * 1000 // the buyer sees the dents
      : 0;
  }
  /** What the mechanic would do to a car, and for how much (js/mechanic.js) */
  bill(id) {
    return repairs.bill(this.state.cars[id], CAR_STATS[id]?.price || CAR_STATS[CAR_STATS[id]?.model]?.price, 1 + this.perk('repair'));
  }
  /** Pay for the repair of these parts */
  fixParts(id, parts) {
    const list = this.bill(id).filter(x => parts.includes(x.part));
    if (!list.length) return fail('Nothing to repair');
    if (!this.pay(repairs.total(list))) return fail('Not enough money');
    repairs.mended(
      this.state.cars[id],
      list.map(x => x.part),
    );
    return { ok: true };
  }
  canSell(id) {
    return sale.canSell(this.state, id, CAR_STATS);
  }
  /** The car, its parts, design and setup go. Its story stays, under sold. Buying the model again starts a new car */
  sellCar(id) {
    const s = this.state,
      can = this.canSell(id);
    if (!can.ok) return fail(can.why);
    const c = s.cars[id],
      price = this.salePrice(id),
      tokens = proto.tokensIn(ownedParts(c), PART_IDS);
    history.add(c, id, 'd', { value: price / 1000 });
    (s.sold ||= {})[id] = c.tale ? { tale: c.tale } : {};
    delete s.cars[id];
    // what Gen learnt of that car is of no use on the next
    delete s.gen?.cars?.[id];
    delete s.gen?.fit?.[id];
    if (tokens) proto.spend(s, -tokens); // as with a car taken for money: the car goes, the tokens in it do not
    s.cash += price;
    return { ok: true, price };
  }
  /** A rumour that has become due, now heard, or null */
  rumour() {
    const bosses = EVENTS.filter(e => e.boss && this.state.done[e.id]).length;
    return barn.hear(this.state, Object.keys(this.state.done).length, bosses, this.perk('rumour'));
  }
  /** The next step of restoring a found car */
  restore(id) {
    const r = barn.restore(this.state, id, CAR_STATS[barn.FIND[id]?.model]?.price),
      car = barn.FIND[id]?.car,
      got = r.ok && this.state.cars[car];
    if (got && !got.tale) {
      history.add(got, car, 'f', { where: id });
      history.add(got, car, 'z');
    }
    return r;
  }
  wearCost(id) {
    return history.repairCost(this.state.cars[id]);
  }
  /** The garage puts a car's wear right. It changes nothing but how it looks, and goes in its book */
  repair(id) {
    const c = this.state.cars[id],
      cost = history.repairCost(c);
    if (!cost) return fail('Nothing to put right');
    if (!this.pay(cost)) return fail('Not enough money');
    history.repair(c, id);
    return { ok: true };
  }
  select(id) {
    if (!this.owns(id)) return fail('You do not own it');
    this.state.current = id;
    return { ok: true };
  }
  level(id, p) {
    return this.state.cars[id]?.parts[p] || 0;
  }
  /** The best level ever bought: anything up to it can be fitted for nothing */
  ownedLevel(id, p) {
    return Math.max(this.level(id, p), this.state.cars[id]?.had?.[p] || 0);
  }
  /** Price of the next level to buy, or null when there is none. */
  partCost(id, p) {
    const n = this.ownedLevel(id, p);
    return n >= X_LEVEL || !PARTS[p] || CAR_STATS[id].myth ? null : partPrice(id, p, n + 1);
  }
  /** What level n of a part costs on this car, whatever is owned */
  partPrice(id, p, n) {
    return partPrice(id, p, n);
  }
  /** Prototype tokens to spend, and where they come from (proto.js) */
  get tokens() {
    return proto.tokens(this.state);
  }
  tokenSources() {
    return proto.sources(this.state);
  }
  /** What the next level to buy lacks besides money: null, or a reason in words */
  partLack(id, p) {
    return this.ownedLevel(id, p) === TOP_LEVEL && this.tokens < 1 ? 'Needs a prototype token. The fan club counter sells them' : null;
  }
  /** The engine swap of a car: what is in the way of buying it, money apart, or null */
  swapLack(id) {
    if (!this.state.done.final) return 'Win Moonrise first';
    return this.tokens < 1 ? 'Needs a prototype token. The fan club counter sells them' : null;
  }
  buySwap(id) {
    const x = proto.swapOf(id);
    if (!this.owns(id)) return fail('You do not own it');
    if (this.ownedLevel(id, 'swap')) return fail('Already yours');
    const lack = this.swapLack(id);
    if (lack) return fail(lack);
    if (!this.pay(x.price)) return fail('Not enough money');
    proto.spend(this.state);
    this.setLevel(id, 'swap', 1);
    return { ok: true };
  }
  /** An extreme modification, for one of the three only: money and a prototype token */
  modLack() {
    return this.tokens < 1 ? 'Needs a prototype token. The fan club counter sells them' : null;
  }
  buyMod(id, p) {
    const m = myths.MYTH[id]?.mods[myths.MOD_IDS.indexOf(p)];
    if (!m || !this.owns(id)) return fail('No such part');
    if (this.ownedLevel(id, p)) return fail('Already yours');
    const lack = this.modLack();
    if (lack) return fail(lack);
    if (!this.pay(m.price)) return fail('Not enough money');
    proto.spend(this.state);
    this.setLevel(id, p, 1);
    return { ok: true };
  }
  /** A keeper who has just asked for the duel, said once: the car's id, or null */
  mythCall() {
    const m = myths.MYTHS.find(x => !this.state.myths?.includes(x.id) && this.mythState(x.id) === 'called');
    if (!m) return null;
    this.state.myths = [...(this.state.myths || []), m.id];
    return m.id;
  }
  /** How far the way to one of the three has been walked: 'unheard', 'trials', 'called' (the duel is on the map) or 'yours' */
  mythState(id) {
    if (this.owns(id)) return 'yours';
    const n = this.chapter();
    return myths.called(id, this.state, n) ? 'called' : myths.heardOf(myths.MYTH[id], this.state, n) ? 'trials' : 'unheard';
  }
  /** Got away from the police in free roam. True if it was worth a token */
  outrun(heat, day) {
    return proto.outrun(this.state, heat, day, dayNo);
  }
  /** A class X car in the garage, or the finale won: the class X events are open, and stay open */
  get xOpen() {
    return !!(
      this.state.proto?.seen ||
      this.state.done.final ||
      Object.keys(this.state.cars).some(id => this.rating(id).pi >= CLASS_FROM.X)
    );
  }
  /** True once, the first time a car of yours is class X */
  firstX() {
    if (this.state.proto?.seen || !Object.keys(this.state.cars).some(id => this.rating(id).class === 'X')) return false;
    (this.state.proto ||= {}).seen = 1;
    return true;
  }
  buyPart(id, p) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!PARTS[p] || CAR_STATS[id].myth) return fail('No such part');
    const cost = this.partCost(id, p);
    if (cost == null) return fail('Fully upgraded');
    const lack = this.partLack(id, p),
      token = this.ownedLevel(id, p) === TOP_LEVEL;
    if (lack) return fail(lack);
    if (!this.pay(cost)) return fail('Not enough money');
    if (token) proto.spend(this.state);
    this.setLevel(id, p, this.ownedLevel(id, p) + 1);
    return { ok: true };
  }
  /** Fit any level already bought, or the factory part (0). Free, both ways. */
  fitPart(id, p, n) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!fitting(id).includes(p)) return fail('No such part');
    if (!Number.isInteger(n) || n < 0 || n > this.ownedLevel(id, p)) return fail('Buy it first');
    this.setLevel(id, p, n);
    return { ok: true };
  }
  setLevel(id, p, n) {
    const c = this.state.cars[id],
      best = Math.max(n, this.ownedLevel(id, p));
    if (n) c.parts[p] = n;
    else delete c.parts[p];
    const had = { ...c.had };
    delete had[p];
    if (best > n) had[p] = best;
    if (Object.keys(had).length) c.had = had;
    else delete c.had;
    // the setup counts from this car's defaults, which the part has just moved
    if (c.setup) this.writeSetup(id, sheet.clean(c.setup, this.setupDefaults(id)));
  }
  /** What applying this look would cost. Anything bought once on a car stays free. */
  lookCost(id, look) {
    const c = this.state.cars[id];
    if (!c) return 0;
    const l = cleanLook({ ...c.look, ...look }, this.gift, this.page, this.far, paintsOf(this.state));
    return Object.entries(LOOK_COST).reduce((a, [k, t]) => a + (l[k] === c.look[k] || c.owned.includes(k + l[k]) ? 0 : t[l[k]]), 0);
  }
  setLook(id, look) {
    const c = this.state.cars[id];
    if (!c) return fail('You do not own it');
    const cost = this.lookCost(id, look);
    if (!this.pay(cost)) return fail('Not enough money');
    c.look = cleanLook({ ...c.look, ...look }, this.gift, this.page, this.far, paintsOf(this.state));
    for (const k in LOOK_COST) if (c.look[k] && !c.owned.includes(k + c.look[k])) c.owned.push(k + c.look[k]);
    return { ok: true };
  }
  /** Tougher parts (js/guard.js): bought level by level, then fitted and taken off for nothing */
  guardCost(id, g) {
    const n = guard.owned(this.state.cars[id], g) + 1;
    return n > 2 ? null : guard.priceOf(g, n, CAR_STATS[id].price);
  }
  buyGuard(id, g) {
    const c = this.state.cars[id];
    if (!c) return fail('You do not own it');
    if (!guard.GUARDS[g]) return fail('No such part');
    const cost = this.guardCost(id, g);
    if (cost == null) return fail('Already yours');
    if (!this.pay(cost)) return fail('Not enough money');
    const n = guard.owned(c, g) + 1;
    (c.guard ||= {})[g] = { own: n, on: n };
    return { ok: true };
  }
  fitGuard(id, g, n) {
    const c = this.state.cars[id];
    if (!guard.GUARDS[g] || !Number.isInteger(n) || n < 0 || n > guard.owned(c, g)) return fail('Buy it first');
    if (c.guard?.[g]) c.guard[g].on = n;
    return { ok: true };
  }
  /** Kintsugi (js/kintsugi.js): scars left to spend */
  get scars() {
    return kintsugi.left(this.state);
  }
  fillSeam(id) {
    return kintsugi.fill(this.state, id);
  }
  /** A car brought home damaged. key: the event, battle or round, null for a chase in free roam. Returns the scars gained */
  scarred(key, harm) {
    return key == null ? kintsugi.onRoad(this.state, harm) : kintsugi.earn(this.state, key, harm);
  }
  /** What the filled seams do for your own car: `kin` of js/harm.js, or null */
  seams() {
    return kintsugi.effects(this.state);
  }
  /** Snow tyres go with one car: they change nothing off the snow */
  buySnow(id) {
    if (!this.owns(id)) return fail('You do not own it');
    if (this.state.cars[id].snow) return fail('Already yours');
    if (!this.pay(SNOW_TYRES.price)) return fail('Not enough money');
    this.state.cars[id].snow = 1;
    return { ok: true };
  }
  /** Take them off or put them back on, for nothing: they stay with the car */
  fitSnow(id, on) {
    const c = this.state.cars[id];
    if (!c?.snow) return fail('You have none for this car');
    if (on) delete c.snowOff;
    else c.snowOff = 1;
    return { ok: true };
  }
  ownsGauge(k) {
    return !GAUGES[k]?.price || this.state.gauges.includes(k);
  }
  gaugeFitted(id, k) {
    const f = this.state.cars[id]?.gauge,
      kind = GAUGES[k]?.kind;
    if (kind === 'gps') return (f?.gps || 'map') === k;
    return kind === 'extra' ? !!f?.[k] : kind === 'light' ? f?.light === k : (f?.cluster || 'std') === k;
  }
  /** Buying also fits it, except the chime, which stays off until it is switched on */
  buyGauge(id, k) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!GAUGE_IDS.includes(k)) return fail('No such gauge');
    if (this.ownsGauge(k)) return fail('Already yours');
    if (!this.pay(GAUGES[k].price)) return fail('Not enough money');
    this.state.gauges.push(k);
    return k === 'chime' ? { ok: true } : this.fitGauge(id, k);
  }
  /** Fit something owned. on = false takes a light colour or an extra off again. */
  fitGauge(id, k, on = true) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!GAUGE_IDS.includes(k)) return fail('No such gauge');
    if (!this.ownsGauge(k)) return fail('Buy it first');
    const c = this.state.cars[id],
      kind = GAUGES[k].kind,
      fit = cleanGauge({ ...c.gauge, [kind === 'extra' ? k : kind]: kind === 'extra' ? on : on ? k : null }, this.state.gauges);
    if (fit) c.gauge = fit;
    else delete c.gauge;
    return { ok: true };
  }
  /** The car as driven: parts and setup. Class rating and par times use specOf, which knows nothing of setups. */
  spec(id = this.state.current) {
    const s = hot.withMods(sheet.apply(id, specOf(id, this.state.cars[id]?.parts), this.state.cars[id]?.setup), this.mods(id)),
      kg = guard.weight(this.state.cars[id]); // tougher parts (js/guard.js) are carried along
    return kg ? { ...s, mass: s.mass + kg } : s;
  }
  /** Every slider's value for a car */
  setup(id = this.state.current) {
    return this.spec(id).setup;
  }
  setupDefaults(id = this.state.current) {
    return sheet.defaults(id, specOf(id, this.state.cars[id]?.parts));
  }
  setSetup(id, key, value) {
    if (!this.owns(id)) return fail('You do not own it');
    const def = this.setupDefaults(id),
      v = sheet.snap(key, value, def);
    if (v === null) return fail('No such setting');
    const next = { ...this.state.cars[id].setup, [key]: v };
    if (v === def[key]) delete next[key];
    this.writeSetup(id, next);
    return { ok: true, value: v };
  }
  writeSetup(id, stored) {
    const c = this.state.cars[id];
    if (Object.keys(stored).length) c.setup = stored;
    else delete c.setup;
  }
  resetSetup(id) {
    if (!this.owns(id)) return fail('You do not own it');
    delete this.state.cars[id].setup;
    return { ok: true };
  }
  applyPreset(id, name) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!sheet.PRESETS[name]) return fail('No such preset');
    this.writeSetup(id, sheet.preset(name, this.setupDefaults(id), CAR_STATS[id].drive));
    return { ok: true };
  }
  /** Hire Gen for a night. A new night replaces the last one's notes; the setups kept to put back stay */
  hireGen() {
    const s = this.state;
    if (s.gen?.left > 0) return fail('Gen is still riding with you');
    if (!this.pay(HIRE)) return fail('Not enough money');
    const fit = s.gen?.fit;
    s.gen = { left: NIGHT, cars: {}, ...(fit ? { fit } : {}) };
    return { ok: true };
  }
  /** Fit a whole stored setup at once, or with `slot` save it there without fitting it. Every value is held to the car's limits */
  applySheet(id, stored, slot, name) {
    if (!this.owns(id)) return fail('You do not own it');
    const set = sheet.clean(stored, this.setupDefaults(id));
    if (slot === undefined) this.writeSetup(id, set);
    else {
      if (![0, 1, 2].includes(slot)) return fail('No such slot');
      const slots = [...this.slots(id)];
      slots[slot] = { name: slotName(name, slot), setup: set };
      this.state.cars[id].slots = slots;
    }
    return { ok: true };
  }
  /** The three save slots of a car: each null or { name, setup } */
  slots(id = this.state.current) {
    return this.state.cars[id]?.slots || [null, null, null];
  }
  saveSlot(id, i, name) {
    if (!this.owns(id)) return fail('You do not own it');
    if (![0, 1, 2].includes(i)) return fail('No such slot');
    const slots = [...this.slots(id)];
    slots[i] = { name: slotName(name, i), setup: { ...this.state.cars[id].setup } };
    this.state.cars[id].slots = slots;
    return { ok: true };
  }
  loadSlot(id, i) {
    const slot = this.slots(id)[i];
    if (!slot) return fail('That slot is empty');
    this.writeSetup(id, sheet.clean(slot.setup, this.setupDefaults(id)));
    return { ok: true };
  }
  rating(id = this.state.current) {
    return ratingOf(id, this.state.cars[id]?.parts, this.mods(id));
  }
  /** The car now, and with this part at level n (the next one if not given) */
  compare(id, p, n) {
    const parts = this.state.cars[id]?.parts || {},
      next = { ...parts, [p]: switched(p) ? n : clamp(n ?? (parts[p] || 0) + 1, 0, X_LEVEL) };
    const mods = this.mods(id),
      now = p => bars(hot.withMods(specOf(id, p), mods), !!CAR_STATS[id].myth);
    return { before: now(parts), after: now(next), piBefore: ratingOf(id, parts, mods), piAfter: ratingOf(id, next, mods) };
  }
  bars(id, parts = this.state.cars[id]?.parts) {
    return bars(hot.withMods(specOf(id, parts), this.mods(id)), !!CAR_STATS[id].myth && !this.state.cars[id]);
  }
  /** The rating of any car with these parts, or as it is */
  ratingOf(id, parts = this.state.cars[id]?.parts) {
    return ratingOf(id, parts, this.mods(id));
  }

  // ---------- hidden parts (stash.js) ----------
  /** Your level with the Yosame-kai: jobs done for the bar */
  standing() {
    return played(this.state.story).length;
  }
  /** Tips that have come due, now heard */
  tips() {
    return hot.hear(this.state, this.standing());
  }
  /** Hidden parts fitted to a car */
  mods(id = this.state.current) {
    return this.state.cars[id]?.mods || [];
  }
  fitMod(id, part, on = true) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!hot.found(this.state, part)) return fail('Not found yet');
    const c = this.state.cars[id],
      rest = this.mods(id).filter(x => x !== part);
    if (on && rest.length >= hot.ROOM) return fail('No room for another');
    const mods = on ? [...rest, part] : rest;
    if (mods.length)
      c.mods = hot.cleanMods(mods, this.state); // in the list's order
    else delete c.mods;
    return { ok: true };
  }

  // ---------- chase tools from the bar (toolbox.js) ----------
  buyTool(id) {
    const t = TOOLS[id],
      s = this.state;
    if (!t?.price) return fail('No such tool');
    if (s.tools?.own.includes(id)) return fail('Already yours');
    if (!this.pay(t.price)) return fail('Not enough money');
    const k = (s.tools ||= { own: [], carry: [] });
    k.own.push(id);
    if (k.carry.length < 2) k.carry.push(id);
    return { ok: true };
  }
  /** Take one along or leave it at the bar. Two fit in the car */
  carryTool(id, on) {
    const k = this.state.tools;
    if (!k?.own.includes(id)) return fail('You do not own it');
    if (on && k.carry.length >= 2 && !k.carry.includes(id)) return fail('Two at a time. Leave one here first');
    k.carry = k.carry.filter(x => x !== id);
    if (on) k.carry.push(id);
    return { ok: true };
  }

  // ---------- the police garage (force.js) ----------
  /** The next step of an upgrade for the police cars */
  buyForce(key) {
    if (!force.UPGRADES[key]) return fail('No such part');
    const p = force.price(this.state, key);
    if (!p) return fail('As good as it gets');
    if (!this.pay(p)) return fail('Not enough money');
    const f = (this.state.force ||= {});
    (f.up ||= {})[key] = force.level(this.state, key) + 1;
    return { ok: true };
  }
  /** The car for the next nights: its id, or '' for the one each event comes with */
  chooseForce(id) {
    const i = force.UNITS.findIndex(u => u.id === id);
    if (id && (i < 0 || !force.open(this.state, i, PATROLS))) return fail('Not yours yet');
    const f = { ...this.state.force, car: id || undefined };
    const kept = force.cleanForce(f);
    if (kept) this.state.force = kept;
    else delete this.state.force;
    return { ok: true };
  }

  // ---------- bounty and the wanted board (js/wanted.js) ----------
  /** A chase in free roam that you got away from. month: wanted.monthOf(the player's date). Returns what `bank` there does */
  bounty(report, month) {
    const got = wanted.bank(this.state, report, month, this.chapter(), this.perk('bounty'));
    this.tell?.('escape', { report, got });
    if (got?.passed) tellMail(this.state, got.passed, 'board'); // whoever you went past on the board leaves a message
    return got;
  }
  /** The black plate frame of wanted level 3, on or off */
  wantedFrame() {
    return wanted.toggleFrame(this.state) ? { ok: true } : fail('That comes with wanted level 3');
  }

  // ---------- the Yosame-kai story (story.js) ----------
  /** Whether a shop is on the map yet: the bar opens with chapter 2, the others always were */
  welcome(shop) {
    return !shop.chapter || this.chapter() >= shop.chapter;
  }
  /** What comes next: {scene | job, wait: the chapter it waits for or 0, done} */
  beat() {
    return next(this.story, this.storyChapter());
  }
  /** All six pages won: their paint is yours */
  get page() {
    return shadow.revealed(this.state);
  }
  /** The story is over, so its paint is yours */
  /** The keeper's engine and colour are won */
  get far() {
    return !!this.state.legend?.won;
  }
  get gift() {
    return !!this.state.story.side && next(this.state.story, 5).done;
  }
  /** A scene has been watched or skipped. side: the choice made in it */
  sawScene(id, side) {
    const b = this.beat(),
      { story } = this,
      { choose } = SCENES[id] || {};
    if (b.scene !== id || b.wait) return fail('Not now');
    if (choose && !choose.some(c => c.side === side)) return fail('Choose first');
    if (choose) story.side = side;
    story.step++;
    again.heard(this.state);
    return { ok: true };
  }
  /** A job can be driven when it is the next one, or has been done before */
  jobOpen(id) {
    const b = this.beat();
    return !!jobById(id) && (Object.hasOwn(this.story.best, id) || (b.job === id && !b.wait));
  }
  finishJob(id, { won, time } = {}) {
    const j = jobById(id),
      s = this.state,
      { story } = this,
      more = again.worth(s, j);
    if (!won || !this.jobOpen(id)) return { won: false, cash: 0, fans: 0, first: false };
    const old = story.best[id],
      first = old === undefined,
      share = first ? 1 : 0.35,
      pct = this.payPct(j),
      cash = rules.pay(round(j.reward.cash * share * more), pct),
      fans = Math.round(j.reward.fans * share * more);
    if (first) story.step++;
    story.best[id] = old && old <= num(time) ? old : num(time);
    again.heard(s);
    s.cash += cash;
    s.fans += fans;
    this.tell?.('job', { id, first });
    return { won: true, cash, fans, first, pct };
  }

  chapter() {
    let n = 1;
    for (const e of EVENTS) if (e.boss && this.state.done[e.id]) n = Math.max(n, Math.min(5, e.chapter + 1));
    return n;
  }
  status(eventId) {
    const e = BY_ID[eventId];
    if (!e) return { status: 'locked', reason: 'Unknown event' };
    // a season's events are there in their season only. career.season is set by js/seasons.js, never saved
    if (e.season && e.season !== this.season) return { status: 'locked', reason: `Comes back in ${SEASONS[e.season].name.toLowerCase()}` };
    if (this.now(eventId)) return { status: 'done', reason: '' };
    if (e.myth) {
      const at = this.mythState(e.myth);
      return at === 'yours'
        ? { status: 'done', reason: '' }
        : at === 'called'
          ? { status: 'open', reason: '' }
          : { status: 'locked', reason: 'Not yet' };
    }
    if (e.least === 'YY')
      return myths.MYTHS.some(m => this.owns(m.id))
        ? { status: 'open', reason: '' }
        : { status: 'locked', reason: 'For the cars nobody sells' };
    if (e.least) return this.xOpen ? { status: 'open', reason: '' } : { status: 'locked', reason: 'Win Moonrise or own a class X car' };
    if (e.legend && !(this.state.legend?.n >= legend.NIGHTS)) return { status: 'locked', reason: 'Not yet' };
    if (e.shadow > 1 && !this.state.done['shadow' + (e.shadow - 1)]) return { status: 'locked', reason: 'Win the page before it' };
    if (e.chapter > (again.isStory(e) ? this.storyChapter() : this.chapter()))
      return { status: 'locked', reason: `Beat the chapter ${e.chapter - 1} boss` };
    if (e.needFans > this.state.fans) return { status: 'locked', reason: `Needs ${e.needFans.toLocaleString('en-US')} fans` };
    return { status: 'open', reason: '' };
  }
  /** Can the current car enter? Separate from progress. */
  eligible(eventId) {
    const e = BY_ID[eventId],
      st = this.status(eventId);
    if (st.status === 'locked') return fail(st.reason);
    if (!this.car) return fail('Choose a car first');
    if (e.only && this.state.current !== e.only)
      return fail(`For the ${CAR_STATS[e.only].name} only. ${this.owns(e.only) ? 'Yours is in the garage.' : 'Harbour Motors has one.'}`);
    if (e.least && CLASSES.indexOf(this.rating().class) < CLASSES.indexOf(e.least))
      return fail(
        e.least === 'YY'
          ? 'For the cars nobody sells. See Legends.'
          : `Class ${e.least} cars only. Prototype parts from the garage get you there.`,
      );
    if (e.cls && CLASSES.indexOf(this.rating().class) > CLASSES.indexOf(e.cls))
      return fail(`Class ${e.cls} or lower. Change car or fit older parts in the garage.`);
    return { ok: true };
  }
  /** The class an event's times are worked out for. Events from before class X ask of it what they ask of S */
  parClass(e, cls = this.car ? this.rating().class : 'D') {
    if (e.least === 'YY') return CLASSES.indexOf(cls) < CLASSES.indexOf('YY') ? 'YY' : cls;
    return CLASSES.indexOf(cls) >= CLASSES.indexOf('X') ? (e.least ? 'X' : 'S') : cls;
  }
  /** How much of the gold time each medal allows. A chase down the pass is looser: getting down at all is the thing */
  grades(e) {
    return e.grades || GRADES;
  }
  /** Gold time in seconds. Silver is 7% slower, bronze 16%. Tofu gets 25% more for care. */
  par(event, cls) {
    const e = typeof event === 'string' ? BY_ID[event] : event,
      c = this.parClass(e, cls);
    if (this.parFn) return this.parFn(e, c);
    return (eventLength(e) / (PAR_KMH[c] / 3.6)) * (e.type === 'tofu' ? 1.25 : 1);
  }
  /** The dawn target of an event, for the class it is set in (dawn.js) */
  dawnTarget(e) {
    return dawn.target(e, this.dawnPar(e));
  }
  dawnPar(e) {
    return e.type === 'time' || e.type === 'tofu' ? this.par(e, dawn.dawnClass(e)) : 0;
  }
  /** The parts to hand to a car's setParts, with the car book's plate frame when it is earned and on */
  worn(id, parts = this.state.cars[id]?.parts) {
    const { design } = this.state.cars[id] || {},
      wear = history.wearOf(this.state.cars[id]), // the marks of its life, see js/wear.js
      out = { ...parts };
    if (design) out.design = design;
    if (book.framed(this.state, id)) out.frame = 1;
    if (wanted.framed(this.state)) out.frame = 2; // the black one of wanted level 3, while it is switched on
    const ring = frameOf(this.state, id); // silver from mastery level 8, gold for a car mastered (js/mastery.js)
    if (ring) out.frame = ring;
    if (wear) out.wear = wear;
    return out;
  }
  /** Custom paint (js/livery.js): free, and nothing is kept for an empty design */
  setDesign(id, list) {
    const c = this.state.cars[id];
    if (!c) return fail('You do not own it');
    const design = cleanDesign(list);
    if (list && !design) return fail('That design cannot be read');
    const prize = design && prizeIn(design); // a sticker or the two-tone that a wanted level gives (js/wanted.js)
    if (prize && !wanted.has(this.state, prize)) return fail(`That one comes with wanted level ${wanted.levelFor(prize)}`);
    const firm = design && firmsIn(design).find(f => !kept(this.state, f)); // a sponsor's sticker before their deal is done
    if (firm) return fail(`That sticker comes with the ${FIRM[firm].name} deal`);
    if (design) c.design = design;
    else delete c.design;
    return { ok: true };
  }
  /** Progress in the car book for the car being driven */
  note(kind, v) {
    return book.note(this.state, this.state.current, kind, v);
  }
  /** result: {place, time, score, won}. Race: place. Duel: won. Time: time. Drift: score. Tofu: time, score = share of cargo intact 0..1, won:false if spilled. */
  finish(eventId, { place, time, score: pts, won, lead, rewound } = {}) {
    const e = BY_ID[eventId],
      s = this.state;
    if (!e) return { medal: null, cash: 0, fans: 0, first: false, unlocked: [] };
    let medal = null;
    const pct = this.payPct(e); // the house rules: money only, never fans, medals or bests
    const byTime = () => {
      const p = this.par(e),
        [, silver, bronze] = this.grades(e);
      return !(time > 0) ? null : time <= p ? 'gold' : time <= p * silver ? 'silver' : time <= p * bronze ? 'bronze' : null;
    };
    if (e.type === 'race')
      medal = won === false && place == null ? null : ['gold', 'silver', 'bronze'][(place ?? (won ? 1 : 9)) - 1] || null;
    else if (e.type === 'duel') medal = won ? 'gold' : null;
    else if (e.duty === 'join') {
      const v = won === false ? 0 : num(pts);
      medal = ['bronze', 'silver', 'gold'].filter((_, i) => v >= e.target[i]).at(-1) || null;
    } else if (e.times) medal = !won ? null : time <= e.times[0] ? 'gold' : time <= e.times[1] ? 'silver' : 'bronze';
    else if (e.type === 'drift' || e.type === 'jump' || e.type === 'train') {
      const v = won === false && e.type !== 'drift' ? 0 : num(pts);
      medal = v >= e.target[2] ? 'gold' : v >= e.target[1] ? 'silver' : v >= e.target[0] ? 'bronze' : null;
      if (e.type === 'drift' && !rewound) s.stats.driftBest = Math.max(s.stats.driftBest, Math.round(v));
    } else if (won !== false) {
      medal = byTime();
      if (medal && e.type === 'tofu' && pts != null) {
        const cap = pts >= 0.9 ? 3 : pts >= 0.6 ? 2 : 1;
        if (RANK[medal] > cap) medal = ['bronze', 'silver'][cap - 1];
      }
    }
    if (!medal) {
      // a little something for turning up to a race
      const cash = e.type === 'race' && place ? rules.pay(round(e.reward.cash * 0.1), pct) : 0;
      s.cash += cash;
      return {
        medal: null,
        cash,
        pct,
        fans: 0,
        first: false,
        unlocked: [],
        ...this.atDawn(e, { place, time, score: pts, won, lead, rewound }),
      };
    }
    if (medal === 'gold') {
      if (e.cls || (e.fit && CLASSES.indexOf(this.rating().class) <= CLASSES.indexOf(e.fit))) this.note('limit', 1);
      const kind = { drift: 'slides', time: 'clock' }[e.type];
      if (kind) this.note(kind, 1);
      if (e.rain) this.note('rain', 1);
    }
    if (e.type === 'tofu' && pts >= dawn.CARGO) this.note('tofu', 1);
    const dawned = this.atDawn(e, { place, time, score: pts, won, lead, rewound }); // before done changes: not the finale's own first win
    const tokens = this.tokens,
      before = EVENTS.filter(x => this.status(x.id).status === 'locked'),
      chap = this.storyChapter();
    const ever = s.done[eventId], // over all nights
      more = again.worth(s, e),
      old = this.now(eventId),
      first = !old,
      m = MEDAL[medal],
      paid = old ? MEDAL[old.medal] : 0;
    const share = Math.max(m - paid, 0.35 * m),
      cash = rules.pay(round(e.reward.cash * share * more), pct),
      fans = Math.round(e.reward.fans * share * more);
    s.cash += cash;
    s.fans += fans;
    const score = e.type === 'drift' || e.type === 'jump' || e.type === 'train' || e.duty === 'join',
      mine = score ? num(pts) : num(time),
      better = !rewound && (!ever?.best || (score ? mine > ever.best : mine > 0 && mine < ever.best)); // a rewound run sets no record
    s.done[eventId] = { medal: ever && RANK[ever.medal] > RANK[medal] ? ever.medal : medal, best: better ? mine : ever?.best || 0 };
    again.note(s, eventId, medal);
    const unlocked = [];
    if (!s.club?.told && club.setClub(s, 'told', true)) unlocked.push({ kind: 'style', id: 'club', name: 'House mode, in Settings' });
    if (this.storyChapter() > chap) {
      const c = CHAPTERS[this.storyChapter() - 1];
      unlocked.push({ kind: 'chapter', id: c.n, name: c.name });
      const b = this.beat();
      if (!b.done && !b.wait) unlocked.push({ kind: 'bar', id: 'bar', name: 'Someone is waiting at ' + BAR.name });
    }
    if (e.myth && first && !this.owns(e.myth)) {
      const c = (s.cars[e.myth] = { parts: {}, look: cleanLook(), owned: [] });
      if (this.car?.gauge) c.gauge = { ...this.car.gauge };
      history.add(c, e.myth, 'g', { value: 2 });
      unlocked.push({ kind: 'car', id: e.myth, name: `${CAR_STATS[e.myth].name} is yours. Class ${this.rating(e.myth).class}` });
    }
    for (const x of before)
      if (!x.least && this.status(x.id).status === 'open')
        unlocked.push({
          kind: x.boss ? 'boss' : 'event',
          id: x.id,
          name: x.myth ? `${CAR_STATS[x.myth].name}: its keeper is waiting` : x.name,
        });
    if (before.some(x => x.least === 'YY' && this.status(x.id).status === 'open'))
      unlocked.push({ kind: 'event', id: 'parade1', name: 'The night parade: three events for these cars alone' });
    if (before.some(x => x.least === 'X' && this.status(x.id).status === 'open'))
      unlocked.push({ kind: 'event', id: 'zero1', name: 'Six events for class X cars. A crew called Zero Hour is waiting' });
    if (e.legend && first) {
      s.legend = legend.cleanLegend({ ...s.legend, won: 1 }, s.done); // as a reload would read it
      unlocked.push({ kind: 'paint', id: 'tonari', name: 'His engine and his colour, in the garage' });
    }
    if (e.shadow === shadow.DUELS && first) unlocked.push({ kind: 'paint', id: 'page', name: 'Their paint, Last count' });
    if (e.id === 'final' && first && !ever) unlocked.push({ kind: 'title', id: 'champion', name: 'Lord of the loop' });
    if (e.id === 'final' && first) unlocked.push(...again.closing(s));
    if (this.tokens > tokens) unlocked.push({ kind: 'token', id: 'token', name: 'A prototype token for class X parts' });
    if (dawned.dawn?.first && dawn.all(s, EVENTS)) unlocked.push({ kind: 'title', id: 'dawn', name: dawn.TITLE });
    return { medal, cash, pct, fans, first, unlocked, ...dawned };
  }
  atDawn(e, result) {
    if (!dawn.open(this.state) || result.rewound) return {};
    return { dawn: dawn.finish(this.state, e, this.dawnPar(e), result) };
  }
  /** An event driven to its end: `finish`, and a line in your notes */
  ended(id, r) {
    const e = BY_ID[id];
    if (!e) return {}; // a race made on the fly
    const had = this.state.done[id]?.medal,
      out = this.finish(id, r),
      gold = e.times ? e.times[0] : e.target ? e.target[2] : this.par(e);
    out.note = notes.ended(this.state, e, r, {
      medal: out.medal,
      had,
      gold,
      car: e.type === 'patrol' ? null : barn.modelOf(this.state.current), // a police car, not one of yours
      cls: this.rating().class,
    });
    this.tell?.('event', { e, r, out, had });
    return out;
  }
  /** An event left before its end */
  left(id, time) {
    return notes.left(this.state, BY_ID[id], time);
  }
  /** Highway battles against a rival so far */
  record(id) {
    const [won, lost] = this.state.rec?.[id] || [0, 0];
    return { won, lost };
  }
  /** What beating this rival on the road pays now: near a short event of their chapter, less for a repeat, half again each time in one night */
  prize(id) {
    const short = EVENTS.filter(e => e.chapter === FIRST[id] && !e.beside).reduce((a, e) => (e.reward.cash < a.reward.cash ? e : a)).reward,
      share = (this.record(id).won ? 0.35 : 0.6) * 0.5 ** Math.min(3, this.tonight?.[id] || 0);
    return { cash: rules.pay(round(short.cash * share, 10000), this.payPct('battle')), fans: Math.round(short.fans * share) };
  }
  /** A highway battle is over. stake: yen agreed instead of the usual amount. Losing costs nothing. */
  battle(id, won, stake) {
    const pay = won ? this.prize(id) : { cash: 0, fans: 0 },
      rec = ((this.state.rec ||= {})[id] ||= [0, 0]);
    if (won && stake != null) pay.cash = Math.round(num(stake));
    rec[won ? 0 : 1] = Math.min(999, rec[won ? 0 : 1] + 1);
    if (won && this.car) history.add(this.car, this.state.current, 'v', { where: id });
    if (won) (this.tonight ||= {})[id] = (this.tonight[id] || 0) + 1;
    if (won) this.note('battle', 1);
    this.state.cash += pay.cash;
    this.state.fans += pay.fans;
    this.tell?.('battle', { id, won, pay });
    return pay;
  }
  rivalRating(id) {
    const { car, parts } = this.rivalCar(id);
    return ratingOf(car, parts);
  }
  /** The car a rival drives now, with its parts and look: yours, once they have won one. Not where it is over the class limit */
  rivalCar(id, cls) {
    const { car, look, parts = {} } = RIVALS[id],
      mine = this.state.slip?.lost.findLast(x => x.r === id);
    if (mine && !(cls && CLASSES.indexOf(ratingOf(mine.car, mine.kept.parts).class) > CLASSES.indexOf(cls)))
      return { car: mine.car, parts: { ...mine.kept.parts }, look: { ...mine.kept.look } };
    return { car, parts: { ...parts }, look };
  }
  /** Parts on a rival's own car: what you would win from them in this chapter. For the eye and for pink slips; how fast they race is set elsewhere */
  rivalParts() {
    const n = Math.min(3, this.chapter() - 1);
    return n > 0 ? { engine: n, tyres: n, brakes: n } : {};
  }
  /** Note a pink slips stake: your car against theirs ({car, kept, back}). No car moves yet. Returns the stake's number, or 0 */
  stake(rivalId, mine, theirs) {
    const s = this.state;
    if (
      !RIVALS[rivalId] ||
      !s.cars[mine] ||
      CAR_STATS[mine].find ||
      CAR_STATS[mine].myth ||
      Object.keys(s.cars).length < 2 ||
      s.slip?.stake ||
      s.slip?.prize
    )
      return 0;
    const slip = (s.slip ||= { n: 0, after: 0, won: [], lost: [] }),
      { car, kept, back } = JSON.parse(JSON.stringify(theirs));
    slip.stake = { n: ++slip.n, r: rivalId, mine, theirs: { car, kept }, ...(back ? { back: 1 } : {}) };
    return slip.n;
  }
  /** The one place where a pink slips car changes hands. outcome: 'win', 'lose' or 'void'. A second call for the same stake does nothing */
  settle(n, outcome) {
    const s = this.state,
      slip = s.slip,
      st = slip?.stake;
    if (!st || st.n !== n) return null;
    delete slip.stake;
    const { r, mine, back } = st,
      car = st.theirs.car,
      held = back ? slip.lost.findIndex(x => x.r === r && x.car === car && !x.tried) : -1,
      out = { outcome: 'void', r, mine, car, back: !!back };
    if (!s.cars[mine] || (back && held < 0) || (outcome !== 'win' && outcome !== 'lose')) return out;
    if (outcome === 'lose') {
      if (Object.keys(s.cars).length < 2) return out;
      if (back) slip.lost[held].tried = 1;
      history.add(s.cars[mine], mine, 'l', { where: r });
      slip.lost.push({ r, car: mine, kept: s.cars[mine], tried: 0 });
      delete s.cars[mine];
      if (s.current === mine) {
        const left = Object.keys(s.cars),
          next = EVENTS.find(e => !this.now(e.id) && this.status(e.id).status === 'open');
        s.current = left.find(id => !next?.cls || CLASSES.indexOf(this.rating(id).class) <= CLASSES.indexOf(next.cls)) || left[0];
      }
    } else {
      const kept = back ? slip.lost.splice(held, 1)[0].kept : st.theirs.kept;
      if (!back) slip.won.push(r);
      // the car comes with its pages: theirs for a new one, your own again for one won back
      if (back) history.add(kept, car, 'r', { where: r });
      else history.fromRival(kept, car, r);
      // a model already in the garage: the player chooses money or the look (take)
      if (s.cars[car]) slip.prize = { r, car, kept };
      else this.takeIn(car, kept, s.cars[mine]);
      out.prize = !!slip.prize;
    }
    slip.after = s.stats.km + 20; // not again for 20 km of driving
    out.outcome = outcome;
    return out;
  }
  /** A car comes into the garage. As with a bought one, it starts with the gauges of the car you came in, unless it has its own */
  takeIn(id, car, from) {
    if (!car.gauge && from?.gauge) car.gauge = { ...from.gauge };
    this.state.cars[id] = car;
  }
  /** The club's car, for every move of the skill floor (js/warehouse.js). Who has that model already chooses, as with a won one: 'look' puts
   *  the club's paint, fittings and parts on theirs, 'money' is what it is worth */
  floorCar(choice) {
    const s = this.state,
      { car: id, parts, look } = CLUB,
      c = s.cars[id],
      design = pack(CLUB.design);
    if (!carDue(s)) return fail('Learn every move first');
    if (c && choice !== 'money' && choice !== 'look') return fail('Money or the look');
    const owned = Object.keys(LOOK_COST).flatMap(k => (look[k] ? [k + look[k]] : []));
    s.floor.car = 1;
    if (!c) {
      this.takeIn(id, { parts: { ...parts }, look: { ...look }, owned, design }, this.car);
      history.add(s.cars[id], id, 'g', { value: 2 });
    } else if (choice === 'money') s.cash += carValue(id, parts);
    else {
      c.look = { ...look };
      c.design = design;
      for (const x of owned) if (!c.owned.includes(x)) c.owned.push(x);
      const mine = ownedParts(c);
      for (const p in parts) if (!(mine[p] >= parts[p])) c.parts[p] = parts[p];
    }
    return { ok: true, car: id, had: !!c };
  }
  /** A won car of a model already owned: 'money' for what it is worth, or 'look' to wear its paint and fittings */
  take(choice) {
    const s = this.state,
      prize = s.slip?.prize;
    if (!prize) return fail('Nothing to collect');
    if (choice !== 'money' && choice !== 'look') return fail('Money or the look');
    delete s.slip.prize;
    const c = s.cars[prize.car];
    const back = c || choice === 'money' ? proto.tokensIn(ownedParts(prize.kept), PART_IDS) : 0;
    if (back) proto.spend(s, -back); // that car goes, the tokens in it do not
    if (choice === 'money') s.cash += carValue(prize.car, ownedParts(prize.kept));
    else if (!c) this.takeIn(prize.car, prize.kept, this.car);
    else {
      c.look = { ...prize.kept.look };
      if (prize.kept.design) c.design = [...prize.kept.design];
      for (const k in LOOK_COST) if (c.look[k] && !c.owned.includes(k + c.look[k])) c.owned.push(k + c.look[k]);
    }
    return { ok: true };
  }
  bankSkill(points) {
    const p = clamp(num(points), 0, 200000),
      cash = rules.pay(round(p * 4, 100), this.payPct('road')),
      fans = this.moreFans(Math.floor(p / 60));
    this.state.cash += cash;
    this.state.fans += fans;
    this.state.stats.skillBest = Math.max(this.state.stats.skillBest, Math.round(p));
    this.tell?.('chain', { points: p, cash, fans });
    return { cash, fans };
  }
  /** A dare has been met on the road (js/dares.js). row: how many in a row before it; heat: of the chase it was met in, or 0 */
  dare(level, row, heat = 0) {
    const p = dares.pay(this.chapter(), level, row, heat);
    p.cash = rules.pay(p.cash, this.payPct('road'));
    p.fans = this.moreFans(p.fans);
    this.state.cash += p.cash;
    this.state.fans += p.fans;
    dares.met(this.state, row + 1);
    this.tell?.('dare', { level, row, heat, pay: p });
    return p;
  }
  trap(id, kmh) {
    const t = TRAPS.find(x => x.id === id),
      v = Math.round(num(kmh)),
      old = this.state.traps[id] || 0;
    if (!t || v <= old) return null;
    const count = x => t.stars.filter(n => x >= n).length,
      stars = count(v);
    let cash = 0;
    for (let i = count(old); i < stars; i++) cash += [80000, 160000, 320000][i];
    cash = rules.pay(cash, this.payPct('road'));
    this.state.traps[id] = v;
    this.state.cash += cash;
    this.state.stats.topKmh = Math.max(this.state.stats.topKmh, v);
    this.tell?.('trap', { id, v, stars, cash });
    return { stars, cash };
  }
  /** A speed or drift zone driven through: see js/zones.js */
  zone(id, value) {
    const out = zones.settle(this.state, id, value, this.payPct('road'));
    this.tell?.('zone', { id, value, out });
    return out;
  }
  /** Add distance and remember the fastest speed. */
  drive(km, kmh = 0) {
    this.state.stats.km += num(km);
    this.state.stats.topKmh = Math.max(this.state.stats.topKmh, Math.round(num(kmh)));
  }
}
