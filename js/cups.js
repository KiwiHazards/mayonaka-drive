// Night cups: the same five rivals over several rounds, points after each, a cup at the end. Data and rules only, no page (Node too).
// On the road and in the menus: js/cups-ui.js. Tested by tools/cups.mjs and tools/page/cups.js.
import { cleanHarm } from './mechanic.js';
import { PARTS, whole, health, settle as settleHarm } from './harm.js';
import { CLASSES, RIVALS, specOf } from './career.js';
import { cityRun } from './runs.js';
import { pay as byRules } from './rules.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  lerp = (a, b, t) => a + (b - a) * t;

export const POINTS = [10, 7, 5, 3, 2, 1];
export const PLACES = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
const YOU = 0; // in every order of finish 0 is you and 1 to 5 are the cup's rivals

// Places to line up. A round is one of these with its own names
const ring = (name, jp, di, s, dist, o = {}) => ({ kind: 'ring', type: 'race', name, jp, di, s, dist, traffic: 0, ...o }),
  street = (name, jp, road, s, rounds, dist, course, o = {}) => ({
    kind: 'street',
    type: 'race',
    name,
    jp,
    di: 3,
    road,
    s,
    city: true,
    closed: true,
    rounds,
    dist,
    course,
    to: { name: 'Finish', jp: 'ゴール', road, s },
    traffic: 0,
    ...o,
  }),
  timed = (kind, name, jp, di, road, s, to, dist, dir, o = {}) => ({
    kind,
    type: 'time',
    name,
    jp,
    di,
    road,
    s,
    to,
    dist,
    dir,
    traffic: 0,
    ...o,
  });
// The old town and the coast out on the big map, each driven as its own time event is (js/career.js): an open road beside the ring
const OUT = (ease, o) => ({ far: true, beside: true, ease, ...o }),
  TO = (name, jp, road, s) => ({ name, jp, road, s }),
  SHIBUYA = [12, 'shibuya', 720, TO('Yamate-dori', '山手通り', 'shibuya', 5560), 4840, 1],
  ASAKUSA = [13, 'asakusa', 730, TO('Azumabashi', '吾妻橋', 'asakusa', 2540), 1810, 1],
  COAST = [11, 'shonan', 6950, TO('Foot of the hill', '坂の下', 'shonan', 440), 6510, -1],
  SNOW_UP = [10, 'kurokami', 620, TO('Summit car park', '山頂駐車場', 'kurokami', 8560), 7940, 1],
  SNOW_DOWN = [10, 'kurokami', 8620, TO('Toll gate', '料金所', 'kurokami', 560), 8060, -1];
const ROOF = [5, 'garage', 904, { name: 'Ramp foot', jp: '一階', road: 'garage', s: 66 }, 838, -1],
  UP = [4, 'pass', 384, { name: 'Tsukimi lookout', jp: '月見峠展望台', road: 'pass', s: 3230 }, 2846, 1],
  DOWN = [4, 'pass', 3206, { name: 'Foot of the pass', jp: '月見峠の麓', road: 'pass', s: 372 }, 2834, -1],
  SQUARE = ['chuo', 'kuramae', 'showa', 'sotobori', 'chuo'],
  LONG = ['harumi', 'showa', 'yasukuni', 'chuo', 'kuramae', 'hibiya', 'harumi'];

/** What a rival is known for. It holds through a cup. Added to how well they drive (0.01 is about half a second a kilometre) */
export const FORM = {
  steady: { text: 'The same every time', on: () => 0 },
  rain: { text: 'Quick in the rain', on: r => (r.rain ? 0.03 : -0.006) },
  dry: { text: 'Careful in the rain', on: r => (r.rain ? -0.03 : 0.008) },
  fade: { text: 'Starts fast, then fades', on: (r, i, n) => lerp(0.022, -0.026, i / (n - 1)) },
  late: { text: 'Wakes up late', on: (r, i, n) => lerp(-0.022, 0.018, i / (n - 1)) },
  street: { text: 'At home downtown', on: r => (r.kind === 'street' || r.kind === 'town' ? 0.026 : -0.008) },
  ring: { text: 'At home on the ring', on: r => (r.kind === 'ring' ? 0.012 : -0.016) },
  hill: { text: 'At home on the mountain', on: r => (r.kind === 'pass' || r.kind === 'snow' ? 0.022 : -0.01) },
  walls: { text: 'At home in tight places', on: r => (['garage', 'street', 'town'].includes(r.kind) ? 0.022 : -0.01) },
};

/**
 * cls: the best class let in. base: how well the middle of the field drives, for each kind of round, wet: the ring in the rain (tools/page/cups.js PART=rate).
 * field: who, their form, and how far above or below the middle. pay and fans: first, second, third
 */
export const CUPS = [
  {
    id: 'sodium',
    name: 'Sodium cup',
    jp: 'ナトリウム杯',
    chapter: 1,
    cls: 'C',
    color: '#ffa53c',
    blurb: 'Three rounds on the ring, all of it under orange lamps.',
    pay: [1400000, 800000, 450000],
    fans: [900, 500, 300],
    base: { ring: 0.794, wet: 0.803 },
    field: [
      ['mari', 'late', 0.016],
      ['nao', 'steady', 0.002],
      ['saeko', 'rain', -0.014],
      ['taichi', 'fade', -0.028],
      ['riku', 'dry', -0.042],
    ],
    rounds: [
      ring('Under the lamps', '灯の下', 0, 380, 3400, { closed: true }),
      ring('Orange rain', '橙の雨', 1, 1280, 3600, { closed: true, rain: true }),
      ring('Home by the bridge', '橋を渡って', 2, 380, 4800, { closed: true }),
    ],
  },
  {
    id: 'neon',
    name: 'Neon cup',
    jp: 'ネオン杯',
    chapter: 2,
    cls: 'B',
    color: '#ff5fa8',
    blurb: 'Two rounds on the ring, two between the signs downtown.',
    pay: [3200000, 1800000, 1000000],
    fans: [1700, 1000, 600],
    base: { ring: 0.815, wet: 0.86, street: 0.86 },
    field: [
      ['gen', 'street', 0.016],
      ['kaoru', 'fade', 0.014],
      ['hideo', 'steady', 0],
      ['mari', 'rain', -0.004],
      ['nao', 'late', -0.018],
    ],
    rounds: [
      ring('Signs on', '点灯', 1, 1280, 4200, { closed: true }),
      street('Four right turns', '右折四つ', 'chuo', 320, 2, 3771, SQUARE),
      ring('Neon in a puddle', '水たまりのネオン', 0, 1840, 4200, { closed: true, rain: true }),
      street('Behind the signs', '看板の裏', 'harumi', 560, 2, 3798, LONG),
    ],
  },
  {
    id: 'touge',
    name: 'Touge cup',
    jp: '峠杯',
    chapter: 3,
    cls: 'A',
    color: '#8fd06a',
    blurb: 'One car at a time against the clock: up the pass, down it, then five floors of concrete.',
    pay: [4400000, 2600000, 1750000],
    fans: [2300, 1400, 900],
    base: { pass: 0.9, garage: 0.9 },
    field: [
      ['haruka', 'hill', 0.012],
      ['yuki', 'fade', 0.012],
      ['kaoru', 'dry', 0.008],
      ['jun', 'walls', 0.004],
      ['hideo', 'steady', -0.02],
    ],
    rounds: [
      timed('pass', 'First to the moon', '月へ一番乗り', ...UP),
      timed('pass', 'Down through the cloud', '雲の下り', ...DOWN, { rain: true }),
      timed('garage', 'Roof to street', '屋上から一階', ...ROOF),
    ],
  },
  {
    id: 'wangan',
    name: 'Wangan cup',
    jp: '湾岸杯',
    chapter: 4,
    cls: 'A',
    color: '#4cc8ea',
    blurb: 'Long nights at full speed. The last round is two laps of the whole ring.',
    pay: [10000000, 5500000, 3200000],
    fans: [3600, 2200, 1400],
    base: { ring: 0.77, wet: 0.81 },
    field: [
      ['tetsuya', 'ring', 0.004],
      ['emi', 'late', 0.012],
      ['shin', 'steady', 0.002],
      ['kaoru', 'fade', -0.004],
      ['jun', 'rain', -0.018],
    ],
    rounds: [
      ring('Bay breeze', '湾の風', 2, 380, 5200, { closed: true }),
      ring('Salt and rain', '潮と雨', 1, 1280, 5200, { closed: true, rain: true }),
      ring('Once around', '一周', 0, 1240, 6420, { closed: true }),
      ring('Twice around', '二周', 2, 1580, 12840, { closed: true }),
    ],
  },
  {
    id: 'moonrise',
    name: 'Moonrise cup',
    jp: '月の出杯',
    chapter: 5,
    after: 'final',
    cls: 'S',
    color: '#e6dcff',
    blurb: 'Five rounds over everything there is: the ring, the streets, the pass, the parking house, and two laps to end it.',
    pay: [14000000, 8000000, 4500000],
    fans: [5000, 3000, 2000],
    base: { ring: 0.803, street: 0.85, pass: 0.9, garage: 0.9 },
    field: [
      ['sayo', 'steady', 0.014],
      ['tetsuya', 'ring', 0.006],
      ['haruka', 'hill', 0],
      ['emi', 'walls', -0.004],
      ['shin', 'rain', -0.014],
    ],
    rounds: [
      ring('The moon comes up', '月の出', 0, 380, 6420, { closed: true }),
      street('By its light alone', '月明かり', 'harumi', 560, 2, 3798, LONG, { dark: true }),
      timed('pass', 'Nearer to it', '月に近く', ...UP, { rain: true }),
      timed('garage', 'Back to earth', '地上へ', ...ROOF),
      ring('Until it sets', '沈むまで', 2, 1580, 12840, { closed: true }),
    ],
  },
  {
    id: 'oldtown',
    name: 'Old town cup',
    jp: '下町杯',
    chapter: 4,
    cls: 'B',
    color: '#ff8a62',
    blurb: 'The great crossing, the back streets and paper lanterns by the river. The town stays up for you.',
    pay: [7500000, 4200000, 3200000],
    fans: [2900, 1800, 1100],
    base: { town: 0.9, street: 0.842 },
    field: [
      ['gen', 'street', 0.014],
      ['jun', 'walls', 0.008],
      ['yuki', 'fade', 0],
      ['saeko', 'steady', -0.01],
      ['taichi', 'late', -0.022],
    ],
    rounds: [
      timed('town', 'Still wide awake', '宵っ張り', ...SHIBUYA, OUT(1.12)),
      street('Corner shop lights', '角の灯り', 'chuo', 320, 2, 3771, SQUARE),
      timed('town', 'Lanterns by the river', '川辺の提灯', ...ASAKUSA, OUT(1.12)),
    ],
  },
  {
    id: 'snowsea',
    name: 'Snow and sea cup',
    jp: '雪と海の杯',
    chapter: 5,
    cls: 'A',
    color: '#9fe4ea',
    blurb: 'Salt air along the coast, then up Mt Kurokami into the snow, and all the way down again.',
    pay: [12000000, 6800000, 4000000],
    fans: [4200, 2600, 1700],
    base: { coast: 0.9, snow: 0.9 },
    field: [
      ['haruka', 'hill', 0.012],
      ['shin', 'fade', 0.008],
      ['emi', 'late', 0.004],
      ['tetsuya', 'steady', -0.006],
      ['hideo', 'steady', -0.02],
    ],
    rounds: [
      timed('coast', 'Salt on the window', '窓に潮風', ...COAST, OUT(1.24)),
      timed('snow', 'Toward first snow', '初雪へ', ...SNOW_UP, OUT(1.05)),
      timed('snow', 'Down out of the white', '白から下る', ...SNOW_DOWN, OUT(1.05)),
    ],
  },
];
export const CUP = Object.fromEntries(CUPS.map(c => [c.id, c]));

/** What they say between rounds: when they are just in front of you, and just behind */
const SAYS = {
  riku: [
    ['I am in front of you? Please take a photo.', 'I have ridden further than this today. Uphill.'],
    ['Right behind you. I am used to following vans.', 'You brake later than any taxi. Noted.'],
  ],
  taichi: [
    ['Still ahead. The broth taught me patience.', 'I left the stove on low. No reason to hurry.'],
    ['You are one ladle ahead of me. That is all.', 'Keep my place warm. I am coming.'],
  ],
  saeko: [
    ['Pulse steady, points steady. You look pale.', 'I am ahead, and I have been awake for thirty hours.'],
    ['Do not look back. It is bad for the neck.', 'I will catch you at the next round. Hospital humour, sorry.'],
  ],
  nao: [
    ['The early flowers get the best price.', 'I am only ahead because I never hurry.'],
    ['You are in front. Mind the petals on the road.', 'I drive to the market behind lorries. I can wait.'],
  ],
  mari: [
    ['I am half a beat ahead of you. Listen for it.', 'You rush the slow parts. I was the same once.'],
    ['You took that solo well. I come in on the next one.', 'Close behind. That is where the bass always stands.'],
  ],
  hideo: [
    ['Next stop, first place. Please hold on.', 'On time and ahead of you. As the company likes it.'],
    ['You pulled out before I closed the doors.', 'I am one stop behind. It will not stay that way.'],
  ],
  gen: [
    ['I know a shortcut. It is called being faster.', 'Follow me, boss. No charge tonight.'],
    ['Behind you, reading your number plate. Again.', 'You drive like a fare who is late. It works.'],
  ],
  yuki: [
    ['And in front of you tonight, live, it is me.', 'This lead goes out to a listener just behind.'],
    ['You have the lead. I have the microphone.', 'Stay tuned. The second half is mine.'],
  ],
  jun: [
    ['My tail lights are my best work. Enjoy.', 'You are close. Do not touch the glass.'],
    ['You shine a little too much up there.', 'I only need one tube to light up. Just one.'],
  ],
  kaoru: [
    ['I am ahead. Drink some water.', 'Same again next round? I thought so.'],
    ['You are leading and I am counting. Every glass, every point.', 'I close late. You should know that by now.'],
  ],
  shin: [
    ['No complications so far. For me.', 'I am ahead by a clean margin. It will heal.'],
    ['You lead. Do not celebrate before the stitches are in.', 'Close behind. My hands are not shaking.'],
  ],
  emi: [
    ['I drew that bend for exactly this.', 'You use a third of the road I gave you.'],
    ['Your lines are good. I am taking notes behind you.', 'I have one more drawing to show you.'],
  ],
  tetsuya: [
    ['I know where the road is smooth. You found the rest.', 'Ahead of you, and nothing broken. Good night so far.'],
    ['You leave a clean road behind you. I noticed.', 'I am right there in your mirror. Working.'],
  ],
  sayo: [
    ['I thought you would be closer. Come closer.', 'Someone has to be in front. Let me enjoy it.'],
    ['So this is what the city looks like from behind you.', 'You lead. I do not mind as much as I expected.'],
  ],
  haruka: [
    ['The road told me first. It always does.', 'You are quick for someone from down there.'],
    ['You are ahead. Do not follow the lamps, follow the trees.', 'I will be behind you until it snows.'],
  ],
};

// ---------------------------------------------------------------- chance that is the same however often a page is loaded
const mixed = (...n) => {
  let h = 2166136261;
  for (const x of n) {
    h = Math.imul(h ^ (x | 0), 16777619);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const nth = id => CUPS.findIndex(c => c.id === id);

/** How well each of the five drives this round, best number is fastest */
export function skills(cup, i, seed) {
  const r = cup.rounds[i],
    all = (mixed(seed, nth(cup.id), 99) - 0.5) * 0.03; // some nights the whole field is awake, some nights none of it
  return cup.field.map(
    ([, form, off], k) =>
      cup.base[r.kind === 'ring' && r.rain ? 'wet' : r.kind] +
      off +
      all +
      FORM[form].on(r, i, cup.rounds.length) +
      (mixed(seed, nth(cup.id), k) - 0.5) * 0.026 + // the night they are having
      (mixed(seed, nth(cup.id), k, i + 1) - 0.5) * 0.026, // and this round
  );
}
/** Their car beside yours, as in the races of the story (campaign.js addRival): your parts count, your setup does not */
export function theirSpec(id, me, skill = RIVALS[id].skill) {
  const own = specOf(RIVALS[id].car, {}),
    mix = (a, b) => a ** 0.6 * b ** 0.4,
    s = { ...own };
  s.power = mix(me.power / me.mass, own.power / own.mass) * own.mass * lerp(0.94, 1.04, clamp((skill - 0.8) / 0.22, 0, 1));
  s.grip = mix(me.grip, own.grip);
  s.aero = lerp(me.aero, own.aero, 0.4);
  s.brake = mix(me.brake, own.brake);
  const top = mix(me.gears.at(-1), own.gears.at(-1)) / own.gears.at(-1);
  s.gears = own.gears.map(g => g * top);
  return s;
}
/** A round against the clock: their times are the reference driver's (js/runs.js) times this, for one who drives 0.9. climb: up in the rain */
export const CLOCK = { up: 1.075, climb: 1.025, down: 1.025, garage: 0.945, town: 0.927, coast: 0.873, snowUp: 1.067, snowDown: 1.069 };
const clockOf = r =>
  CLOCK[
    r.kind === 'pass' ? (r.dir < 0 ? 'down' : r.rain ? 'climb' : 'up') : r.kind === 'snow' ? (r.dir < 0 ? 'snowDown' : 'snowUp') : r.kind
  ];
/** Seconds of the five in a round against the clock. They follow from your parts and the seed, never from how you drive */
export function times(cup, i, seed, car, parts) {
  const r = cup.rounds[i],
    me = specOf(car, parts);
  return skills(cup, i, seed).map((k, j) => cityRun(r, theirSpec(cup.field[j][0], me), []) * clockOf(r) * (1 + (0.9 - k) * 1));
}

// ---------------------------------------------------------------- orders, points, table
/** Who finished where without you: a round you left */
export const without = (cup, i, seed) =>
  skills(cup, i, seed)
    .map((k, j) => [k, j + 1])
    .sort((a, b) => b[0] - a[0])
    .map(x => x[1])
    .join('');
/** An order from times: yours, or null when it was not finished in time (last place), and the five others' */
export function byTime(mine, theirs) {
  const list = theirs.map((t, j) => [t, j + 1]);
  list.push([mine ?? Infinity, YOU]);
  return list
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(x => x[1])
    .join('');
}
const legal = o => typeof o === 'string' && /^[0-5]{5,6}$/.test(o) && new Set(o).size === o.length && (o.length === 6 || !o.includes('0'));

/** The table after these rounds, best first. who: 0 is you. Level on points: more wins, then more second places and so on, then the last round */
export function table(done) {
  const rows = [0, 1, 2, 3, 4, 5].map(who => {
    const places = done.map(o => o.indexOf(String(who))); // -1: left it
    return { who, places, points: places.reduce((a, p) => a + (POINTS[p] || 0), 0) };
  });
  const count = (r, p) => r.places.filter(x => x === p).length;
  rows.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    for (let p = 0; p < 6; p++) if (count(a, p) !== count(b, p)) return count(b, p) - count(a, p);
    for (let i = done.length - 1; i >= 0; i--)
      if (a.places[i] !== b.places[i]) return (a.places[i] < 0 ? 9 : a.places[i]) - (b.places[i] < 0 ? 9 : b.places[i]);
    return a.who - b.who;
  });
  rows.forEach((r, i) => Object.assign(r, { place: i + 1, gap: rows[0].points - r.points }));
  return rows;
}
export const nameOf = (cup, who) => (who ? RIVALS[cup.field[who - 1][0]].name : 'You');
/** One line from the rival just in front of you in the table, or just behind when you lead */
export function says(cup, done, seed) {
  if (!done.length) return null;
  const t = table(done),
    at = t.findIndex(r => r.who === YOU),
    other = t[at ? at - 1 : 1],
    id = cup.field[other.who - 1][0],
    lines = SAYS[id][at ? 0 : 1];
  return { id, text: lines[(done.length + (seed & 1)) % lines.length], ahead: at > 0 };
}

// ---------------------------------------------------------------- the save
export const under = state => state.cup || null;
export const cupOf = state => CUP[state.cup?.id] || null;
export const wins = state => CUPS.filter(c => state.cups?.[c.id]?.[2]);
export const bestOf = (state, id) => state.cups?.[id]?.[0] || 0;
/** Is this cup open yet? Returns '' or what it waits for */
export const waits = (career, cup) =>
  cup.after
    ? career.state.done[cup.after]
      ? ''
      : 'Win Moonrise first'
    : career.chapter() >= cup.chapter
      ? ''
      : `Opens in chapter ${cup.chapter}`;
const over = (cup, cls) => CLASSES.indexOf(cls) > CLASSES.indexOf(cup.cls);
/** May this car enter, or go on? Returns '' or why not */
export function refuses(career, cup, id) {
  const c = career.state.cars[id];
  if (!c) return 'You do not own it';
  if (over(cup, career.rating(id).class)) return `Class ${cup.cls} or lower. Change car or fit older parts in the garage.`;
  return '';
}
const PRIZE = (cup, place) => cup.pay[place - 1] || 0;
/** What a place pays, seeing what this cup has paid before */
export function prize(state, cup, place) {
  const full = PRIZE(cup, place),
    best = bestOf(state, cup.id),
    fans = cup.fans[place - 1] || 0;
  if (!best) return { cash: full, fans };
  const cash = Math.max(full - PRIZE(cup, best), full * 0.35);
  return { cash: Math.round(cash / 10000) * 10000, fans: Math.round(fans * (place < best ? 1 : 0.35)) };
}
/** Enter a cup with a car. Any other cup under way is given up */
export function enter(career, id, car, seed) {
  const cup = CUP[id];
  if (!cup) return { ok: false, why: 'No such cup' };
  const why = waits(career, cup) || refuses(career, cup, car);
  if (why) return { ok: false, why };
  career.state.cup = { id, car, n: 1 + (Math.floor(seed) % 999999), done: [] };
  return { ok: true };
}
// ---------------------------------------------------------------- damage stays on the car from round to round
const TOWED = 0.65; // a wreck is made fit to drive on, no more: no part of it beyond this
/** What the car of the cup brings home, written into the save: 0 to 100 for each of PARTS. Nothing is kept for a sound car */
export function keepHarm(state, harm) {
  if (!state.cup) return;
  const list = PARTS.map(p => Math.round(Math.min(harm.out ? TOWED : 1, harm[p] || 0) * 100));
  if (list.some(n => n > 0)) state.cup.harm = list;
  else delete state.cup.harm;
}
/** The same back into a car's `harm`, at the start of a round */
export function giveHarm(state, harm) {
  whole(harm);
  state.cup?.harm?.forEach((n, i) => (harm[PARTS[i]] = n / 100));
  harm.lit = harm.tank; // old damage does not catch fire at once
  harm.out = health(harm) <= 0;
  return settleHarm(harm);
}
const DEAR = {
  engine: 1,
  frame: 1,
  gearbox: 0.5,
  cooler: 0.35,
  brakes: 0.35,
  steering: 0.35,
  fl: 0.35,
  fr: 0.35,
  rl: 0.35,
  rr: 0.35,
  damper: 0.35,
  shaft: 0.35,
  tank: 0.35,
  wires: 0.3,
};
/** The cup's mechanics: [{ part, n: 0 to 1, cost }], what matters most first. The price goes with the prize of the cup */
export function bill(state) {
  const s = state.cup;
  if (!s?.harm) return [];
  return PARTS.map((part, i) => ({ part, n: s.harm[i] / 100 }))
    .filter(x => x.n > 0)
    .map(x => ({ ...x, cost: Math.max(1000, Math.round((CUP[s.id].pay[0] * 0.07 * x.n * (DEAR[x.part] || 0.15)) / 1000) * 1000) }))
    .sort((a, b) => b.cost - a.cost);
}
/** Pay for one part, or for all of them */
export function repair(career, part) {
  const st = career.state,
    list = bill(st).filter(x => !part || x.part === part),
    cost = list.reduce((a, x) => a + x.cost, 0);
  if (!list.length) return { ok: false, why: 'Nothing to repair' };
  if (st.cup.live) return { ok: false, why: 'Not during a round' };
  if (!career.pay(cost)) return { ok: false, why: 'Not enough money' };
  for (const x of list) st.cup.harm[PARTS.indexOf(x.part)] = 0;
  if (!st.cup.harm.some(n => n > 0)) delete st.cup.harm;
  return { ok: true, cost };
}
export function giveUp(state) {
  delete state.cup;
}
/**
 * A round is over: the only place where points are written, and money at the end of the cup. order: who finished where, or nothing
 * when you left it. Returns what the screens show
 */
export function settle(state, order, pct = 100) {
  const s = state.cup,
    cup = CUP[s?.id];
  if (!cup) return null;
  const i = s.done.length,
    left = !legal(order) || order.length < 6;
  s.done.push(left ? without(cup, i, s.n) : order);
  delete s.live;
  delete s.left;
  const out = { id: cup.id, car: s.car, n: s.n, round: i + 1, left, done: [...s.done], place: left ? 0 : order.indexOf('0') + 1 };
  if (s.done.length < cup.rounds.length) return out;
  // the end
  const place = table(s.done).find(r => r.who === YOU).place,
    drove = s.done.some(o => o.length === 6),
    pay = drove ? prize(state, cup, place) : { cash: 0, fans: 0 },
    was = state.cups?.[cup.id];
  pay.cash = byRules(pay.cash, pct); // the house rules (js/rules.js)
  delete state.cup;
  state.cash += pay.cash;
  state.fans += pay.fans;
  const rec = was || [6, 0, 0];
  (state.cups ||= {})[cup.id] = [Math.min(rec[0], place), Math.min(999, rec[1] + 1), Math.min(999, rec[2] + (place === 1 ? 1 : 0))];
  return { ...out, end: place, first: place === 1 && !rec[2], ...pay };
}
const count = v => (Number.isInteger(v) && v > 0 ? Math.min(999, v) : 0);
/** Best finishes from a save: cup id to [best place, times driven, times won] */
export function cleanCups(d) {
  const out = {};
  for (const c of CUPS) {
    const r = d && typeof d === 'object' && Object.hasOwn(d, c.id) ? d[c.id] : null;
    if (!Array.isArray(r)) continue;
    const won = count(r[2]),
      best = won ? 1 : count(r[0]);
    if (!best || best > 6) continue;
    const n = Math.max(1, won, count(r[1]));
    out[c.id] = [best, n, won || (best === 1 ? 1 : 0)];
  }
  return Object.keys(out).length ? out : null;
}
/** The cup under way from a save, or null. Its last round is never taken as driven: it would have been paid */
export function cleanCup(d, cars) {
  if (!d || typeof d !== 'object' || !Object.hasOwn(CUP, d.id) || !Object.hasOwn(cars, d.car)) return null;
  const cup = CUP[d.id],
    done = [];
  for (const o of Array.isArray(d.done) ? d.done.slice(0, cup.rounds.length - 1) : []) {
    if (!legal(o)) break;
    done.push(o);
  }
  const out = { id: d.id, car: d.car, n: Number.isInteger(d.n) && d.n > 0 && d.n < 1e6 ? d.n : 1, done };
  const harm = cleanHarm(d.harm);
  if (harm) out.harm = harm;
  if (d.live && d.left) Object.assign(out, { live: 1, left: 1 }); // closed in the middle of a round: career.js settles it at once
  return out;
}

// ---------------------------------------------------------------- a round as an event made on the fly
/** Never in EVENTS: no medal, no best time, counts for nothing but the cup */
export function raceFor(state) {
  const s = state.cup,
    cup = CUP[s.id],
    i = s.done.length,
    r = cup.rounds[i],
    k = skills(cup, i, s.n),
    ids = cup.field.map(f => f[0]);
  const e = {
    id: `cup-${cup.id}-${i + 1}`,
    chapter: cup.chapter,
    cls: cup.cls,
    rain: false,
    ...r,
    rivals: r.type === 'race' ? [...ids].sort((a, b) => k[ids.indexOf(b)] - k[ids.indexOf(a)]) : [],
    late: true,
    cup: { id: cup.id, n: s.n, round: i + 1, of: cup.rounds.length },
  };
  if (r.type === 'race') {
    e.skills = Object.fromEntries(ids.map((id, j) => [id, k[j]]));
    e.keen = cup.keen;
  } else e.times = times(cup, i, s.n, s.car, state.cars[s.car].parts);
  return e;
}
/** A car in a cup is not put up in a race for keeps */
export const holds = (state, car) => state.cup?.car === car;
/** Rivals follow your pace a little: this many metres ahead of you they drive at this share of their own, nine tenths at the least. Never enough that waiting helps */
export const follow = gap => clamp(1 - (gap - 10) * 0.0011, 0.9, 1.03);
