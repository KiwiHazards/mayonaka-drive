// Your name: four ways to be known, and what being known brings. Pure data and rules (Node too), see js/rise.js for what is asked of it.
// Saved as state.rise.rep = { p: {way: points}, r: {way: points of late, older ones fade}, name: the way you are called by, won: {invitation: 1 kept, 2 kept perfectly},
//                             fame: ranks of fame that have paid, fresh: something new to look at }
// A save from before starts with what it has done (`seed`): worked out each time it is asked for, until the first thing is written.
import { EVENTS, TRAPS, eventById } from './career.js'; // used inside functions only: career.js reads this file first
import { ZONES, starsOf } from './zones.js';
import { NAMED } from './rep-lines.js';

const isObj = v => v && typeof v === 'object' && !Array.isArray(v),
  { min, max, round, floor } = Math;

export const WAYS = ['drift', 'outlaw', 'race', 'night'];
/** Points for the five ranks of a way. A drive that goes for one brings about 300 an hour, an invitation kept 100 at once */
export const RANKS = [60, 300, 900, 2200, 5000];
const MOST = 99999,
  CLEAR = 1.15, // how far ahead of the next one a way must be to become your name
  LATE = 600, // points after which most of what came before has faded: two hours of driving, so a name follows how you drive now
  SEED = 0.8 * RANKS[4]; // the top is always left to earn
export const WAY = {
  drift: {
    name: 'Drifter',
    jp: 'ドリフト',
    sign: '滑',
    color: '#ff5aa8',
    how: 'Slides, drift events, drift zones and skill in the bends.',
    titles: [
      ['Sideways', '横向き'],
      ['Smoke maker', '白い煙'],
      ['Wall painter', '壁すれすれ'],
      ['Line drawer', '角度の人'],
      ['The long slide', '滑りの王'],
    ],
    perk: { points: 0.03, slidenos: 0.12 },
  },
  outlaw: {
    name: 'Outlaw',
    jp: 'お尋ね者',
    sign: '逃',
    color: '#ff5a3c',
    how: 'Chases you get away from, takedowns and Shake them nights.',
    titles: [
      ['Known plate', '要注意'],
      ['Slippery', '逃げ上手'],
      ['Red light', '赤信号'],
      ['Gone again', 'また消えた'],
      ['The one they never got', '捕まらない影'],
    ],
    perk: { bounty: 0.05, hide: -0.04 },
  },
  race: {
    name: 'Racer',
    jp: '走り屋',
    sign: '速',
    color: '#4fe3ff',
    how: 'Races, duels, battles, time trials and speed traps.',
    titles: [
      ['Quick one', '速い人'],
      ['Front row', '最前列'],
      ['Pace of the ring', '環の速さ'],
      ['Hard to pass', '抜けない車'],
      ['The one in front', '先頭の人'],
    ],
    perk: { draft: 0.04, nearnos: 0.12 },
  },
  night: {
    name: 'Night driver',
    jp: '夜の運転手',
    sign: '夜',
    color: '#ffd27a',
    how: 'Taxi rides, clean kilometres under 120 km/h, tofu and jobs from the bar.',
    titles: [
      ['Good company', '良い連れ'],
      ['Soft foot', '静かな足'],
      ['Knows the way', '道を知る人'],
      ['Light in the window', '窓の灯り'],
      ['Friend of the night', '夜の友'],
    ],
    perk: { cash: 0.02, repair: -0.04 },
  },
};

// ---------------------------------------------------------------- points
const MEDAL = { bronze: 15, silver: 22, gold: 30 };
/** Which way an event belongs to, or null */
export const wayOf = e =>
  e.hot || e.type === 'shake'
    ? 'outlaw'
    : { drift: 'drift', race: 'race', duel: 'race', time: 'race', jump: 'race', tofu: 'night', train: 'night' }[e.type] || null;
/** What something that happened is worth: [way, points] or null. kind and data: docs/tasks/60-rise.md */
export function worth(kind, d) {
  switch (kind) {
    case 'event': {
      const way = wayOf(d.e),
        m = d.out?.medal || d.r?.medal;
      if (!way || !m) return null;
      return [way, d.r?.first || d.out?.first ? MEDAL[m] || 0 : 6];
    }
    case 'battle':
      return d.won ? ['race', 14] : null;
    case 'trap':
      return d.stars ? ['race', 2 * d.stars] : null;
    case 'zone': {
      const z = ZONES.find(x => x.id === d.id),
        n = z ? starsOf(z, d.value) : 0;
      return n ? [z.kind === 'drift' ? 'drift' : 'race', 4 * n] : null;
    }
    case 'escape':
      return ['outlaw', 10 + 7 * max(1, d.report?.heat || 1) + min(10, 3 * (d.report?.out || 0))];
    case 'takedown':
      return ['outlaw', 5];
    case 'taxi':
      return ['night', d.good ? 22 : 8];
    case 'job':
      return ['night', d.first ? 25 : 8];
    case 'cleankm':
      return ['night', 4];
    case 'slide':
      return ['drift', min(8, d.pts / 90)];
    case 'near':
      return ['race', 0.4];
    case 'overtake':
      return ['race', 1.5];
  }
  return null;
}
/** What a save from before is known for */
export function seed(state) {
  const p = { drift: 0, outlaw: 0, race: 0, night: 0 },
    add = q => q && (p[q[0]] += q[1]);
  for (const id in state.done || {}) {
    const e = eventById(id),
      way = e && wayOf(e);
    if (way) p[way] += MEDAL[state.done[id].medal] || 0;
  }
  for (const id in state.rec || {}) p.race += 14 * min(6, state.rec[id]?.[0] || 0);
  for (const t of TRAPS) p.race += 2 * t.stars.filter(v => (state.traps?.[t.id] || 0) >= v).length;
  for (const z of ZONES) if (state.zones?.[z.id]) add(worth('zone', { id: z.id, value: state.zones[z.id] }));
  p.outlaw += (state.wanted?.total || 0) / 3500;
  p.night += 22 * (state.taxi?.good || 0);
  p.night += 25 * Object.values(state.story?.best || {}).length + min(400, (state.stats?.km || 0) * 0.4);
  for (const w of WAYS) p[w] = round(min(SEED, p[w]));
  return p;
}
/** The points now */
export const points = state => state.rise?.rep?.p || seed(state);
export const rankOf = n => RANKS.filter(v => n >= v).length;
export const rank = (state, way) => rankOf(points(state)[way]);
/** How you have driven of late: what the needle of the compass follows */
const lately = p => {
  const all = WAYS.reduce((a, w) => a + p[w], 0),
    k = all > LATE ? LATE / all : 1;
  return Object.fromEntries(WAYS.map(w => [w, round(p[w] * k * 100) / 100]));
};
export const late = state => state.rise?.rep?.r || lately(points(state));
/** Which way leads of late, once it is clear, or null. was: the name so far, kept until another is clearly ahead of it */
function lead(p, r, was) {
  const [a, b] = WAYS.filter(w => p[w] >= RANKS[0]).sort((x, y) => r[y] - r[x]);
  if (!a) return null;
  if (was && p[was] >= RANKS[0]) return r[a] >= r[was] * CLEAR ? a : was;
  return !b || r[a] >= r[b] * CLEAR ? a : null;
}
/** What you are known as: 'drift', 'outlaw', 'race', 'night', or null while nobody knows you */
export function known(state) {
  const b = state.rise?.rep;
  if (b) return b.name;
  const p = seed(state);
  return lead(p, lately(p), null);
}
/** {way, rank 1 to 5, title, jp} of your name, or null */
export function title(state, way = known(state)) {
  const n = way ? rank(state, way) : 0;
  return n ? { way, rank: n, title: WAY[way].titles[n - 1][0], jp: WAY[way].titles[n - 1][1] } : null;
}
/** The part of the save, written for the first time with what was there before */
export const book = state =>
  ((state.rise ||= {}).rep ||= (p => ({ p, r: lately(p), name: lead(p, lately(p), null), won: {}, fame: 0 }))(seed(state)));
/** Points for a way. Returns {up: the new rank or 0, name: your new name or null} */
export function gain(state, way, n) {
  if (!WAYS.includes(way) || !(n > 0)) return { up: 0, name: null };
  const b = book(state),
    was = rankOf(b.p[way]),
    old = b.name;
  b.p[way] = min(MOST, round((b.p[way] + n) * 100) / 100);
  const fade = 1 - min(1, n / LATE);
  for (const w of WAYS) b.r[w] = min(LATE, round((b.r[w] * fade + (w === way ? n : 0)) * 100) / 100);
  b.name = lead(b.p, b.r, old);
  const up = rankOf(b.p[way]) > was ? rankOf(b.p[way]) : 0,
    name = b.name !== old ? b.name : null;
  if (up || name) b.fresh = 1;
  return { up, name };
}

// ---------------------------------------------------------------- fame, once the last boss is beaten
export const FAME = [
  { fans: 60000, name: 'Talk of the kerb', jp: '道端の噂', cash: 3000000, perk: { rumour: 0.1 }, text: 'Rumours find you sooner.' },
  {
    fans: 100000,
    name: 'Face on the wall',
    jp: '壁のポスター',
    cash: 6000000,
    perk: { fans: 0.04 },
    text: 'Somebody has put up a poster.',
  },
  {
    fans: 160000,
    name: 'Name on the air',
    jp: '電波に乗る名',
    cash: 10000000,
    perk: { resale: 0.03 },
    text: 'Yuki says your name between two songs.',
  },
  {
    fans: 240000,
    name: 'Song at the club',
    jp: 'あなたの歌',
    cash: 15000000,
    perk: { cash: 0.04 },
    text: 'Mari has written a tune about your lights.',
  },
  {
    fans: 350000,
    name: 'Legend of the night',
    jp: '真夜中の伝説',
    cash: 25000000,
    perk: { points: 0.05, xp: 0.1 },
    text: 'Children draw your car.',
  },
];
export const fameOf = state => (state.done?.final ? FAME.filter(f => state.fans >= f.fans).length : 0);
/** Pays for ranks of fame that have been reached. Returns the last one, with what all of them paid, or null */
export function famed(state) {
  const n = fameOf(state),
    was = state.rise?.rep?.fame || 0;
  if (n <= was) return null;
  const cash = FAME.slice(was, n).reduce((a, f) => a + f.cash, 0),
    b = book(state);
  b.fame = n;
  b.fresh = 1;
  state.cash += cash;
  return { ...FAME[n - 1], n, paid: cash };
}

export function perks(state) {
  const t = title(state),
    f = state.rise?.rep?.fame || 0;
  if (!t && !f) return null;
  const out = {};
  if (t) for (const [id, v] of Object.entries(WAY[t.way].perk)) out[id] = v * t.rank;
  for (const x of FAME.slice(0, f)) for (const [id, v] of Object.entries(x.perk)) out[id] = (out[id] || 0) + v;
  return out;
}
export const PAINT = 18;
export const paints = state => (state.rise?.rep && WAYS.some(w => rank(state, w) >= 5) ? [PAINT] : []);

// ---------------------------------------------------------------- invitations
/**
 * Four for each way, one for each of its first four ranks. like: the event whose place it borrows. rule, checked in js/rep-ui.js:
 *   touch   knocks allowed (a wall or a car, harder than a brush)   cap  km/h not to be passed for long   floor  km/h not to fall under
 *   head    metres the others are given at the start                chain  points in a single slide, pauses under a second left out      spill   share of the tray
 *   own     everybody drives your model                             first  only the win counts
 * fine: what it takes to keep it perfectly
 */
export const INVITES = [
  // -------- drifter
  {
    id: 'd1',
    way: 'drift',
    who: 'nao',
    name: 'Petals on the ramp',
    jp: '花びらの坂',
    text: 'Five floors sideways, and leave the pillars as they are. Two touches, then I stop counting.',
    task: '1,800 points up to the roof, two touches at most',
    like: 'climb2',
    type: 'drift',
    rule: { touch: 2 },
    set: { target: [1800, 3800, 6500] },
    fine: 'No touch at all',
  },
  {
    id: 'd2',
    way: 'drift',
    who: 'yuki',
    name: 'Radio silence',
    jp: '放送事故',
    text: 'I will turn the street off for you. Slide down it with nothing but your own lamps, and I put the sound on air.',
    task: '2,400 points with the street lamps out',
    like: 'dark4',
    type: 'drift',
    set: { dark: true, target: [2400, 3600, 5100] },
    fine: '5,100 points',
  },
  {
    id: 'd3',
    way: 'drift',
    who: 'haruka',
    name: 'The bends by heart',
    jp: '峠の暗唱',
    text: 'All six, sideways, and the rail stays as straight as it is. One mistake is allowed. I made two.',
    task: '1,800 points through six bends, one touch at most',
    like: 'pass2',
    type: 'drift',
    rule: { touch: 1 },
    set: { target: [1800, 2600, 3400] },
    fine: 'No touch at all',
  },
  {
    id: 'd4',
    way: 'drift',
    who: 'emi',
    name: 'One long line',
    jp: '一筆書き',
    text: 'Do not give me ten small slides. I want one, across my bridge, drawn without lifting the pen.',
    task: 'One slide worth 1,600 points, linked without a pause',
    like: 'drift4',
    type: 'drift',
    rule: { chain: 1600 },
    set: { target: [0, 1600, 3000] },
    fine: 'A slide worth 3,000',
  },
  // -------- outlaw
  {
    id: 'o1',
    way: 'outlaw',
    who: 'riku',
    name: 'Special delivery',
    jp: '特急便',
    text: 'I may have ridden through a police box. Can you make them look at you instead? Two cars. Maybe four.',
    task: 'Lose two groups of police',
    like: 'shake1',
    type: 'shake',
    set: { heat: 2, waves: 2, times: [90, 140, 240] },
    fine: 'In under 1:30',
  },
  {
    id: 'o2',
    way: 'outlaw',
    who: 'jun',
    name: 'Blown fuse',
    jp: '停電の夜',
    text: 'I am wiring a sign in Ginza and I will need the whole street off for a while. Use it. They cannot see in the dark either.',
    task: 'Lose three groups with the street lamps out',
    like: 'shake2',
    type: 'shake',
    set: { dark: true, heat: 3, waves: 3, times: [140, 210, 330] },
    fine: 'In under 2:20',
  },
  {
    id: 'o3',
    way: 'outlaw',
    who: 'kuga',
    name: 'It must not cool down',
    jp: '冷ましてはならぬ',
    text: 'The car behind my gate has a thief-proof engine. Under a hundred and ten it locks itself. Bring me once round, please.',
    task: 'One lap in traffic without falling under 110 km/h',
    like: 'clock2',
    type: 'time',
    rule: { floor: 110 },
    set: { di: 0, s: 660, dist: 6420, laps: 1, traffic: 0.45, grades: [1, 1.5, 2] },
    fine: 'No touch at all',
  },
  {
    id: 'o4',
    way: 'outlaw',
    who: 'kaoru',
    name: 'Everybody out',
    jp: '全員退店',
    text: 'They are raiding my bar at three. Six guests, six cars, one road. Be the first one home and I will never charge you again.',
    task: 'Finish in the first three with the police behind all of you',
    like: 'hot3',
    type: 'race',
    set: { rain: false },
    hot: true,
    rivals: ['mari', 'jun', 'yuki', 'hideo'],
    fine: 'First place',
  },
  // -------- racer
  {
    id: 'r1',
    way: 'race',
    who: 'taichi',
    name: 'Before it boils',
    jp: '湯が沸く前に',
    text: 'I start when the pot goes on. You start when I am round the corner. Loser washes up.',
    task: 'Beat Taichi, who starts 110 m ahead',
    like: 'duel1',
    type: 'duel',
    rule: { head: 110 },
    rivals: ['taichi'],
    skill: 0.84,
    hand: 0.94,
    set: { di: 1, s: 1280, laps: undefined, dist: 4200 },
    fine: 'No touch at all',
  },
  {
    id: 'r2',
    way: 'race',
    who: 'hideo',
    name: 'Standing passengers',
    jp: '立ち席の客',
    text: 'You, me and the streets of my old line. Touch anything twice and you have dropped a passenger.',
    task: 'Beat Hideo downtown with one touch at most',
    like: 'street2',
    type: 'duel',
    rule: { touch: 1 },
    rivals: ['hideo'],
    skill: 0.9,
    hand: 0.94,
    fine: 'No touch at all',
  },
  {
    id: 'r3',
    way: 'race',
    who: 'shin',
    name: 'Control group',
    jp: '対照実験',
    text: 'An experiment. Four drivers, four cars, all of them yours to the last bolt. Only one thing is left to measure.',
    task: 'Win against three cars like your own',
    like: 'race2',
    type: 'race',
    rule: { own: true, first: true },
    rivals: ['shin', 'saeko', 'tetsuya'],
    skill: 0.88,
    hand: 0.96,
    set: { di: 2, s: 1580, laps: undefined, dist: 5400, traffic: 0, closed: true },
    fine: 'No touch at all',
  },
  {
    id: 'r4',
    way: 'race',
    who: 'sayo',
    name: 'From the very back',
    jp: '最後尾から',
    text: 'The five best of the ring, and they leave without you. I will be the first car you see last.',
    task: 'Win from 120 m behind five others',
    like: 'race5',
    type: 'race',
    rule: { head: 120, first: true },
    rivals: ['kaoru', 'jun', 'emi', 'tetsuya', 'sayo'],
    skill: 0.89,
    hand: 0.94,
    set: { laps: 1, dist: undefined },
    fine: 'No touch at all',
  },
  // -------- night driver
  {
    id: 'n1',
    way: 'night',
    who: 'gen',
    name: 'Fast asleep',
    jp: 'すやすや',
    text: 'My granddaughter only sleeps in a moving car. Under seventy, and like cotton. I cannot do it, I talk too much.',
    task: 'Across the city under 70 km/h without a single touch',
    like: 'city6',
    type: 'time',
    rule: { cap: 70, touch: 0 },
    set: { traffic: 0.4, grades: [1.9, 2.6, 3.6], rain: false },
    fine: 'Never over 60 km/h',
  },
  {
    id: 'n2',
    way: 'night',
    who: 'saeko',
    name: 'Night shift',
    jp: '夜勤の道',
    text: 'The ambulance is out and the blood bank is on the other side of town. Quick, please, and in one piece. Three knocks and the bags are gone.',
    task: 'Across the city in time, two touches at most',
    like: 'city4',
    type: 'time',
    rule: { touch: 2 },
    set: { traffic: 0.45, grades: [1.05, 1.2, 1.38] },
    fine: 'No touch at all',
  },
  {
    id: 'n3',
    way: 'night',
    who: 'mari',
    name: 'The big fiddle',
    jp: 'ベースのお供',
    text: 'It is a hundred years old and it is lying in your back seat. The roof club, all five floors. It does not like corners.',
    task: 'Up to the roof with 35% spilt at most',
    like: 'climb2',
    type: 'tofu',
    rule: { spill: 0.35 },
    set: { grades: [1.25, 1.6, 2.1] },
    fine: '10% or less',
  },
  {
    id: 'n4',
    way: 'night',
    who: 'tetsuya',
    name: 'Lamp round',
    jp: '灯りの見回り',
    text: 'I have the lamps off on the ring to change them. Somebody has to drive it once in the dark and tell me what is lying about. Slowly enough to look.',
    task: 'Once round in the dark under 130 km/h, one touch at most',
    like: 'clock2',
    type: 'time',
    rule: { cap: 130, touch: 1 },
    set: { di: 1, s: 1280, dist: 6420, laps: 1, dark: true, traffic: 0.4, grades: [1.6, 2.1, 3] },
    fine: 'No touch at all',
  },
];
export const INVITE = Object.fromEntries(INVITES.map(i => [i.id, i]));
/** The way's rank that opens an invitation: the first of a way comes with its first rank */
export const needs = i => INVITES.filter(x => x.way === i.way).indexOf(i) + 1;
export const open = (state, i) => rank(state, i.way) >= needs(i);
export const kept = (state, i) => state.rise?.rep?.won[i.id] || 0;
const CASH = [450000, 900000, 1600000, 2800000],
  FANS = [400, 800, 1400, 2200];
/** What it pays now, before the pay rate: a perfect one a half more, once more a third, and a tenth more for each rank of fame */
export function pays(state, i, fine = false) {
  const n = needs(i) - 1,
    was = kept(state, i),
    k = (was ? 0.35 : 1) * (fine && was < 2 ? 1.5 : 1) * (1 + 0.1 * (state.rise?.rep?.fame || 0));
  return { cash: round((CASH[n] * k) / 10000) * 10000, fans: round(FANS[n] * k), points: (was ? 15 : 100) + (fine && was < 2 ? 40 : 0) };
}
/** Kept. Returns what it paid; money by driving goes through `rate` (js/rules.js pay). */
export function keepInvite(state, i, fine, rate = x => x) {
  const p = pays(state, i, fine),
    was = kept(state, i),
    cash = rate(p.cash);
  const got = gain(state, i.way, p.points);
  book(state).won[i.id] = max(was, fine ? 2 : 1);
  state.cash += cash;
  state.fans += p.fans;
  return { ...p, cash, first: !was, ...got };
}

// ---------------------------------------------------------------- what they say
/** What the city says of you: by way and rank */
export const CITY = {
  drift: [
    'Somebody saw you go round a corner the wrong way round. On purpose.',
    'The tyre shop in Kanda sends its regards, and a calendar.',
    'Taxi drivers point at the marks and say: that one, and that one.',
    'Kids run to the window when they hear it. It is always you.',
    'They have stopped painting over your lines. They are part of the road.',
  ],
  outlaw: [
    'Your number plate is written down somewhere. Twice.',
    'The young ones at the station draw lots for who has to follow you.',
    'When the sirens start, people at the counter say your name and go on eating.',
    'They have bought faster cars. It is flattering, really.',
    'There is an empty frame on the wall of every police box. It is for you.',
  ],
  race: [
    'You were first at the lights in Akasaka. Somebody was counting.',
    'At the meets, people leave a gap where you usually park.',
    'They have started to give themselves a head start when you are about.',
    'There is one time everybody on the ring knows by heart. It is yours.',
    'New drivers do not ask who is fast. They ask if you are out tonight.',
  ],
  night: [
    'A passenger told a friend, and the friend told Gen.',
    'The cat on the corner of the fish market no longer moves for you. It knows.',
    'The night bus lets you go first now. It never lets anybody go first.',
    'People leave a lamp on when they know that you will come past.',
    'Whoever is still awake in this city has been driven home by you once.',
  ],
};
export const NOBODY = 'Nobody knows your name yet. Drive the way you like to, and somebody will give you one.';
const sum = id => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
/** What one of them says of your name at a meet, every other visit, or null */
export function spoken(state, id, visit = 0) {
  const t = NAMED[id] && title(state);
  return t && (visit + sum(id)) % 2 === 0 ? NAMED[id][WAYS.indexOf(t.way)] : null;
}
/** Who leaves a message about it: somebody different for each way and rank */
export const caller = (way, n) =>
  ({
    drift: ['taichi', 'nao', 'jun', 'emi', 'ginji'],
    outlaw: ['riku', 'mari', 'yuki', 'kuga', 'kaoru'],
    race: ['hideo', 'saeko', 'shin', 'isao', 'sayo'],
    night: ['riku', 'gen', 'kaoru', 'chiaki', 'natsuki'],
  })[way][max(0, n - 1)];
export const kindOf = way => 'n' + WAYS.indexOf(way);

/** From a save, or null while there is nothing in it. Keeps everything it wrote itself */
export function clean(raw, state) {
  if (!isObj(raw) || !isObj(raw.p)) return null;
  const p = {};
  for (const w of WAYS) p[w] = Number.isFinite(raw.p[w]) && raw.p[w] > 0 ? min(MOST, raw.p[w]) : 0;
  const r = {};
  for (const w of WAYS) r[w] = Number.isFinite(raw.r?.[w]) && raw.r[w] > 0 ? min(LATE, raw.r[w]) : 0;
  if (!isObj(raw.r)) Object.assign(r, lately(p));
  const won = {};
  for (const id in isObj(raw.won) ? raw.won : {})
    if (Object.hasOwn(INVITE, id) && (raw.won[id] === 1 || raw.won[id] === 2)) won[id] = raw.won[id];
  const out = {
    p,
    r,
    name: WAYS.includes(raw.name) && p[raw.name] >= RANKS[0] ? raw.name : lead(p, r, null),
    won,
    fame: Number.isInteger(raw.fame) ? max(0, min(FAME.length, raw.fame)) : 0,
  };
  if (raw.fresh) out.fresh = 1;
  return out;
}
/** For tools/rep.mjs: does the event exist that an invitation borrows? */
export const missing = () => INVITES.filter(i => !eventById(i.like) || !EVENTS.length).map(i => i.id);
export const share = state => {
  const w = known(state),
    p = points(state),
    n = w ? p[w] : max(...WAYS.map(x => p[x])),
    r = rankOf(n);
  return r >= RANKS.length ? 1 : (n - (RANKS[r - 1] || 0)) / (RANKS[r] - (RANKS[r - 1] || 0));
};
export const whole = n => floor(n + 1e-6);
