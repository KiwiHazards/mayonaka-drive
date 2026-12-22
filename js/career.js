// The campaign's book keeping: cars, parts, money, fans, events, rivals and speed traps. Pure logic, no DOM.

import * as sheet from './setup.js';
import { BAR, GIFT_PAINT, SCENES, cleanStory, jobById, next } from './story.js';

const car = (name, jp, cls, price, kw, kg, grip, drive, top, more) => ({ name, jp, cls, price, kw, kg, grip, drive, top, ...more });
export const CAR_STATS = {
  momo: car('Hoshi Momo Turbo', '星モモ ターボ', 'D', 480000, 52, 650, 1.04, 'fwd', 185, {
    drag: 0.33,
    aero: 0,
    brake: 1.0,
    steer: 1.18,
    slide: 0.2,
    turbo: 0.55,
    redline: 8000,
    speeds: 5,
    voice: 'kei',
  }),
  tsubame: car('Hayama Tsubame GT', '葉山ツバメGT', 'D', 900000, 98, 940, 1.06, 'rwd', 205, {
    drag: 0.36,
    aero: 0,
    brake: 1.02,
    steer: 1.08,
    slide: 0.8,
    turbo: 0.1,
    redline: 7200,
    speeds: 5,
    voice: 'four',
  }),
  royale: car('Ginza Royale', '銀座ロイヤル', 'C', 1800000, 150, 1380, 1.08, 'rwd', 230, {
    drag: 0.39,
    aero: 0.1,
    brake: 1.08,
    steer: 0.9,
    slide: 0.45,
    turbo: 0.2,
    redline: 6500,
    speeds: 5,
    voice: 'six',
  }),
  kagero: car('Kitano Kagero 180', '北野カゲロウ180', 'C', 2600000, 155, 1200, 1.12, 'rwd', 240, {
    drag: 0.37,
    aero: 0.15,
    brake: 1.12,
    steer: 1.12,
    slide: 0.95,
    turbo: 0.5,
    redline: 7400,
    speeds: 5,
    voice: 'four',
  }),
  suisei: car('Musashi Suisei RS', '武蔵スイセイRS', 'B', 5200000, 210, 1260, 1.24, 'rwd', 275, {
    drag: 0.34,
    aero: 0.45,
    brake: 1.25,
    steer: 1.16,
    slide: 0.65,
    turbo: 0.5,
    redline: 9000,
    speeds: 6,
    voice: 'rotary',
  }),
  raiden: car('Kitano Raiden R', '北野ライデンR', 'A', 7800000, 232, 1450, 1.3, 'awd', 285, {
    drag: 0.37,
    aero: 0.8,
    brake: 1.35,
    steer: 1.0,
    slide: 0.3,
    turbo: 0.65,
    redline: 8000,
    speeds: 6,
    voice: 'six',
  }),
  gekko: car('Aoyama Gekko', '青山ゲッコー', 'S', 14500000, 315, 1230, 1.42, 'rwd', 325, {
    drag: 0.33,
    aero: 1.0,
    brake: 1.45,
    steer: 1.1,
    slide: 0.4,
    turbo: 0.2,
    redline: 8500,
    speeds: 6,
    voice: 'vee',
  }),
};
export const CAR_IDS = Object.keys(CAR_STATS);
export const STARTERS = ['momo', 'tsubame'];
export const START_CASH = 300000;

const part = (name, desc, w) => ({ name, desc, w, levels: 3 });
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
const PART_RATE = [0.035, 0.058, 0.09];
export const LOOK_COST = { wheels: [0, 60000, 120000], wing: [0, 50000, 110000], glow: [0, 40000, 40000, 40000, 40000, 40000] };
// Gauges: bought once for the whole garage, fitted car by car. kind: cluster, light (its colour) or extra (switched on and off)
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
};
export const GAUGE_IDS = Object.keys(GAUGES);
const LOOK_MAX = { paint: 7, wheels: 2, wing: 2, glow: 5 };

export const CLASSES = ['D', 'C', 'B', 'A', 'S'];
const CLASS_FROM = { D: 100, C: 380, B: 520, A: 660, S: 800 };
export const classOf = pi => [...CLASSES].reverse().find(c => pi >= CLASS_FROM[c]) || 'D';
export const PAR_KMH = { D: 128, C: 142, B: 160, A: 176, S: 192 };
export const LOOP_M = 6420;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = (v, n = 1000) => Math.round(v / n) * n;

export function specOf(id, parts = {}) {
  const c = CAR_STATS[id],
    L = k => clamp(parts[k] | 0, 0, 3);
  const power = c.kw * 1000 * (1 + 0.1 * L('engine')) * (1 + 0.14 * L('turbo'));
  const top = (c.top / 3.6) * (1 + 0.02 * L('gearbox') + 0.03 * L('engine') + 0.0167 * L('turbo'));
  const speeds = c.speeds === 6 || L('gearbox') >= 2 ? 6 : 5;
  const ratios = speeds === 6 ? [0.23, 0.37, 0.52, 0.68, 0.84, 1] : [0.27, 0.44, 0.62, 0.81, 1];
  return {
    power,
    mass: c.kg * (1 - (0.13 / 3) * L('weight')),
    grip: c.grip + 0.08 * L('tyres') + (0.08 / 3) * L('suspension'),
    drive: c.drive,
    drag: clamp(c.drag + 0.006 * L('aero'), 0.33, 0.42),
    aero: clamp(c.aero + 0.2 * L('aero'), 0, 1.6),
    brake: clamp(c.brake + 0.083 * L('brakes'), 0.95, 1.7),
    steer: clamp(c.steer + 0.025 * L('suspension'), 0.85, 1.25),
    slide: c.slide,
    turbo: clamp(c.turbo + 0.15 * L('turbo'), 0, 1),
    nitro: [0, 2, 3, 4.5][L('nitro')],
    gears: ratios.map(r => +(r * top).toFixed(2)),
    shift: +(0.32 - 0.065 * L('gearbox')).toFixed(3),
    redline: c.redline,
    voice: c.voice,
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
function ratingOf(id, parts) {
  const base = score(specOf(id)),
    pi = Math.round(clamp(280 + base + 0.55 * (score(specOf(id, parts)) - base), 100, 999));
  return { pi, class: classOf(pi) };
}
const bars = s => ({
  power: clamp(s.power / 600000, 0, 1),
  top: clamp((s.gears.at(-1) * 3.6) / 400, 0, 1),
  grip: clamp((s.grip - 0.8) / 1, 0, 1),
  brakes: clamp((s.brake - 0.7) / 1, 0, 1),
  weight: clamp(s.mass / 1600, 0, 1),
});

// ---------------------------------------------------------------- rivals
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
  BAR,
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
];

// ---------------------------------------------------------------- events
// Twenty start spots, at least 250 m apart. Events from different chapters share them.
const SPOT = {
  r1: [0, 380],
  r2: [0, 660],
  r3: [0, 940],
  r4: [0, 1240],
  r5: [0, 1540],
  r6: [0, 1840],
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
};
const L = laps => ({ laps });
const M = dist => ({ dist });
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
    'B',
    'Meter off',
    'メーター切り',
    'Gen knows the short way everywhere.',
    ['gen'],
    0.25,
    900000,
    900,
    { boss: true, needFans: 1200 },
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
    'B',
    'Closing time',
    '閉店間際',
    'Kaoru locks up and comes looking for you.',
    ['kaoru'],
    0,
    1900000,
    1800,
    { closed: true, boss: true, needFans: 5000 },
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
    'A',
    'Drawn curves',
    '設計された曲線',
    'Emi drew the road. Draw over it.',
    ['emi'],
    0.35,
    3400000,
    2800,
    { boss: true, needFans: 11500 },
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
    { boss: true, needFans: 20000 },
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
    { closed: true, boss: true, needFans: 28000, rain: true },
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
);
/** Shake them: the police are already behind you. heat 1 to 4, times: seconds for gold, silver and bronze. Any way through the city is open */
const SHAKE = (heat, road, ...times) => ({ heat, road, times, dist: 0 });
EVENTS.push(
  ev(
    2,
    'shake1',
    'shake',
    'r6',
    SHAKE(2, 'roppongi', 45, 75, 130),
    null,
    'Shake them',
    '振り切れ',
    'Two patrol cars, one tunnel ahead. Be somewhere else.',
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
    SHAKE(3, 'harumi', 60, 95, 160),
    null,
    'Ginza sirens',
    '銀座サイレン',
    'An interceptor has joined them. Use the corners.',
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
    SHAKE(4, 'bay', 80, 125, 200),
    null,
    'The whole precinct',
    '総動員',
    'Every car they have and a road block. Out of sight is the only way out.',
    [],
    0.4,
    2900000,
    2100,
  ),
);
const BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));
export const eventById = id => BY_ID[id];
export const eventLength = e => (e.laps ? e.laps * LOOP_M : e.dist);

const MEDAL = { gold: 1, silver: 0.72, bronze: 0.52 };
const RANK = { bronze: 1, silver: 2, gold: 3 };
const num = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? +v : d);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const cleanLook = (l, gift) =>
  Object.fromEntries(Object.entries(LOOK_MAX).map(([k, m]) => [k, clamp(obj(l)[k] | 0, 0, k === 'paint' && gift ? GIFT_PAINT : m)]));
const fail = why => ({ ok: false, why });
const slotName = (n, i) => (typeof n === 'string' && n.trim() ? n.trim().slice(0, 16) : 'Setup ' + (i + 1));

/** What a save says is fitted, without anything unknown or not owned. Null for the standard cluster with nothing added. */
function cleanGauge(v, own) {
  const o = obj(v),
    has = (k, kind) => typeof k === 'string' && own.includes(k) && GAUGES[k].kind === kind,
    out = {};
  if (has(o.cluster, 'cluster')) out.cluster = o.cluster;
  if (has(o.light, 'light')) out.light = o.light;
  for (const k of GAUGE_IDS) if (o[k] === true && has(k, 'extra')) out[k] = true;
  return Object.keys(out).length ? out : null;
}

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
      if (BY_ID[id] && MEDAL[obj(r).medal]) s.done[id] = { medal: r.medal, best: num(r.best) };
    s.story = cleanStory(d.story, this.chapter());
    for (const [id, c] of Object.entries(obj(d.cars))) {
      if (!CAR_STATS[id]) continue;
      const parts = {};
      for (const p of PART_IDS) {
        const n = clamp(obj(obj(c).parts)[p] | 0, 0, 3);
        if (n) parts[p] = n;
      }
      const look = cleanLook(obj(c).look, this.gift),
        owned = Array.isArray(obj(c).owned) ? obj(c).owned.filter(x => typeof x === 'string') : [];
      s.cars[id] = { parts, look, owned };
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
    }
    s.current = s.cars[d.current] ? d.current : Object.keys(s.cars)[0] || null;
    for (const t of TRAPS) if (num(obj(d.traps)[t.id])) s.traps[t.id] = num(d.traps[t.id]);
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
    return { ok: true };
  }
  pay(n) {
    if (this.state.cash < n) return false;
    this.state.cash -= n;
    return true;
  }
  buyCar(id) {
    if (!CAR_STATS[id]) return fail('No such car');
    if (this.owns(id)) return fail('Already in your garage');
    if (!this.pay(CAR_STATS[id].price)) return fail('Not enough money');
    this.addCar(id);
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
  /** Price of the next level, or null when maxed. */
  partCost(id, p) {
    const n = this.level(id, p);
    return n >= 3 || !PARTS[p] ? null : round(CAR_STATS[id].price * PART_RATE[n] * PARTS[p].w);
  }
  buyPart(id, p) {
    if (!this.owns(id)) return fail('You do not own it');
    if (!PARTS[p]) return fail('No such part');
    const cost = this.partCost(id, p);
    if (cost == null) return fail('Fully upgraded');
    if (!this.pay(cost)) return fail('Not enough money');
    this.state.cars[id].parts[p] = this.level(id, p) + 1;
    return { ok: true };
  }
  /** What applying this look would cost. Anything bought once on a car stays free. */
  lookCost(id, look) {
    const c = this.state.cars[id];
    if (!c) return 0;
    const l = cleanLook({ ...c.look, ...look }, this.gift);
    return Object.entries(LOOK_COST).reduce((a, [k, t]) => a + (l[k] === c.look[k] || c.owned.includes(k + l[k]) ? 0 : t[l[k]]), 0);
  }
  setLook(id, look) {
    const c = this.state.cars[id];
    if (!c) return fail('You do not own it');
    const cost = this.lookCost(id, look);
    if (!this.pay(cost)) return fail('Not enough money');
    c.look = cleanLook({ ...c.look, ...look }, this.gift);
    for (const k in LOOK_COST) if (c.look[k] && !c.owned.includes(k + c.look[k])) c.owned.push(k + c.look[k]);
    return { ok: true };
  }
  ownsGauge(k) {
    return !GAUGES[k]?.price || this.state.gauges.includes(k);
  }
  gaugeFitted(id, k) {
    const f = this.state.cars[id]?.gauge,
      kind = GAUGES[k]?.kind;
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
    return sheet.apply(id, specOf(id, this.state.cars[id]?.parts), this.state.cars[id]?.setup);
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
    return ratingOf(id, this.state.cars[id]?.parts);
  }
  compare(id, p) {
    const parts = this.state.cars[id]?.parts || {},
      next = { ...parts, [p]: Math.min(3, (parts[p] || 0) + 1) };
    return { before: bars(specOf(id, parts)), after: bars(specOf(id, next)), piBefore: ratingOf(id, parts), piAfter: ratingOf(id, next) };
  }
  bars(id) {
    return bars(specOf(id, this.state.cars[id]?.parts));
  }

  // ---------- the Yosame-kai story (story.js) ----------
  /** Whether a shop is on the map yet: the bar opens with chapter 2, the others always were */
  welcome(shop) {
    return !shop.chapter || this.chapter() >= shop.chapter;
  }
  /** What comes next: {scene | job, wait: the chapter it waits for or 0, done} */
  beat() {
    return next(this.state.story, this.chapter());
  }
  /** The story is over, so its paint is yours */
  get gift() {
    return !!this.state.story.side && next(this.state.story, 5).done;
  }
  /** A scene has been watched or skipped. side: the choice made in it */
  sawScene(id, side) {
    const b = this.beat(),
      story = this.state.story,
      { choose } = SCENES[id] || {};
    if (b.scene !== id || b.wait) return fail('Not now');
    if (choose && !choose.some(c => c.side === side)) return fail('Choose first');
    if (choose) story.side = side;
    story.step++;
    return { ok: true };
  }
  /** A job can be driven when it is the next one, or has been done before */
  jobOpen(id) {
    const b = this.beat();
    return !!jobById(id) && (Object.hasOwn(this.state.story.best, id) || (b.job === id && !b.wait));
  }
  finishJob(id, { won, time } = {}) {
    const j = jobById(id),
      s = this.state;
    if (!won || !this.jobOpen(id)) return { won: false, cash: 0, fans: 0, first: false };
    const old = s.story.best[id],
      first = old === undefined,
      share = first ? 1 : 0.35,
      cash = round(j.reward.cash * share),
      fans = Math.round(j.reward.fans * share);
    if (first) s.story.step++;
    s.story.best[id] = old && old <= num(time) ? old : num(time);
    s.cash += cash;
    s.fans += fans;
    return { won: true, cash, fans, first };
  }

  chapter() {
    let n = 1;
    for (const e of EVENTS) if (e.boss && this.state.done[e.id]) n = Math.max(n, Math.min(5, e.chapter + 1));
    return n;
  }
  status(eventId) {
    const e = BY_ID[eventId];
    if (!e) return { status: 'locked', reason: 'Unknown event' };
    if (this.state.done[eventId]) return { status: 'done', reason: '' };
    if (e.chapter > this.chapter()) return { status: 'locked', reason: `Beat the chapter ${e.chapter - 1} boss` };
    if (e.needFans > this.state.fans) return { status: 'locked', reason: `Needs ${e.needFans.toLocaleString('en-US')} fans` };
    return { status: 'open', reason: '' };
  }
  /** Can the current car enter? Separate from progress. */
  eligible(eventId) {
    const e = BY_ID[eventId],
      st = this.status(eventId);
    if (st.status === 'locked') return fail(st.reason);
    if (!this.car) return fail('Choose a car first');
    if (e.cls && CLASSES.indexOf(this.rating().class) > CLASSES.indexOf(e.cls))
      return fail(`Class ${e.cls} or lower. Change car in the garage.`);
    return { ok: true };
  }
  /** Gold time in seconds. Silver is 7% slower, bronze 16%. Tofu gets 25% more for care. */
  par(event, cls) {
    const e = typeof event === 'string' ? BY_ID[event] : event,
      c = cls || (this.car ? this.rating().class : 'D');
    if (this.parFn) return this.parFn(e, c);
    return (eventLength(e) / (PAR_KMH[c] / 3.6)) * (e.type === 'tofu' ? 1.25 : 1);
  }
  /** result: {place, time, score, won}. Race: place. Duel: won. Time: time. Drift: score. Tofu: time, score = share of cargo intact 0..1, won:false if spilled. */
  finish(eventId, { place, time, score: pts, won } = {}) {
    const e = BY_ID[eventId],
      s = this.state;
    if (!e) return { medal: null, cash: 0, fans: 0, first: false, unlocked: [] };
    let medal = null;
    const byTime = () => {
      const p = this.par(e);
      return !(time > 0) ? null : time <= p ? 'gold' : time <= p * 1.07 ? 'silver' : time <= p * 1.16 ? 'bronze' : null;
    };
    if (e.type === 'race')
      medal = won === false && place == null ? null : ['gold', 'silver', 'bronze'][(place ?? (won ? 1 : 9)) - 1] || null;
    else if (e.type === 'duel') medal = won ? 'gold' : null;
    else if (e.type === 'shake') medal = !won ? null : time <= e.times[0] ? 'gold' : time <= e.times[1] ? 'silver' : 'bronze';
    else if (e.type === 'drift') {
      const v = num(pts);
      medal = v >= e.target[2] ? 'gold' : v >= e.target[1] ? 'silver' : v >= e.target[0] ? 'bronze' : null;
      s.stats.driftBest = Math.max(s.stats.driftBest, Math.round(v));
    } else if (won !== false) {
      medal = byTime();
      if (medal && e.type === 'tofu' && pts != null) {
        const cap = pts >= 0.9 ? 3 : pts >= 0.6 ? 2 : 1;
        if (RANK[medal] > cap) medal = ['bronze', 'silver'][cap - 1];
      }
    }
    if (!medal) {
      // a little something for turning up to a race
      const cash = e.type === 'race' && place ? round(e.reward.cash * 0.1) : 0;
      s.cash += cash;
      return { medal: null, cash, fans: 0, first: false, unlocked: [] };
    }
    const before = EVENTS.filter(x => this.status(x.id).status === 'locked'),
      chap = this.chapter();
    const old = s.done[eventId],
      first = !old,
      m = MEDAL[medal],
      paid = old ? MEDAL[old.medal] : 0;
    const share = Math.max(m - paid, 0.35 * m),
      cash = round(e.reward.cash * share),
      fans = Math.round(e.reward.fans * share);
    s.cash += cash;
    s.fans += fans;
    const mine = e.type === 'drift' ? num(pts) : num(time),
      better = !old?.best || (e.type === 'drift' ? mine > old.best : mine > 0 && mine < old.best);
    s.done[eventId] = { medal: old && RANK[old.medal] > RANK[medal] ? old.medal : medal, best: better ? mine : old.best };
    const unlocked = [];
    if (this.chapter() > chap) {
      const c = CHAPTERS[this.chapter() - 1];
      unlocked.push({ kind: 'chapter', id: c.n, name: c.name });
      const b = this.beat();
      if (!b.done && !b.wait) unlocked.push({ kind: 'bar', id: 'bar', name: 'Someone is waiting at ' + BAR.name });
    }
    for (const x of before)
      if (this.status(x.id).status === 'open') unlocked.push({ kind: x.boss ? 'boss' : 'event', id: x.id, name: x.name });
    if (e.id === 'final' && first) unlocked.push({ kind: 'title', id: 'champion', name: 'Lord of the loop' });
    return { medal, cash, fans, first, unlocked };
  }
  bankSkill(points) {
    const p = clamp(num(points), 0, 200000),
      cash = round(p * 4, 100),
      fans = Math.floor(p / 60);
    this.state.cash += cash;
    this.state.fans += fans;
    this.state.stats.skillBest = Math.max(this.state.stats.skillBest, Math.round(p));
    return { cash, fans };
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
    this.state.traps[id] = v;
    this.state.cash += cash;
    this.state.stats.topKmh = Math.max(this.state.stats.topKmh, v);
    return { stars, cash };
  }
  /** Add distance and remember the fastest speed. */
  drive(km, kmh = 0) {
    this.state.stats.km += num(km);
    this.state.stats.topKmh = Math.max(this.state.stats.topKmh, Math.round(num(kmh)));
  }
}
