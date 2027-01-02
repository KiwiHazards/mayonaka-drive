// The skill floor: the loading hall of Warehouse 88 (di 14, road `warehouse`), an oval indoors where the moves of js/chains.js are taught one
// at a time. Pure (Node too): its line, the ramp, the moves and what counts as done, the cars that come out for each, and the save.
// In the game: js/skillfloor.js. How it looks: js/districts/warehouse.js.
// Its road is found by name (`ROAD.warehouse`) but stands in no list: maps, routes, ghosts and every place by number never see it.
import { Path } from './kit.js';
import { bitOf, kindsOf } from './chains.js';

const { PI, min } = Math;
export const HALL = 88, // its `di`, far above those of js/places.js, which are numbered as they come
  NAME = 'Warehouse 88',
  JP = '八八倉庫',
  STRAIGHT = 360,
  BEND = 126, // metres round each end
  R = BEND / PI, // 40 m
  WIDE = 7.6, // from the middle of the road to the blocks on either side, as in the city
  AT = { x: 9000, z: 9000 }; // the middle of the hall, far from everything in the city

/** Starts in the middle of the left straight, heading north; the bends go right, so your lanes are on the outside */
export const path = new Path(
  [
    [STRAIGHT / 2, 0],
    [BEND, 1 / R],
    [STRAIGHT, 0],
    [BEND, 1 / R],
    [STRAIGHT / 2, 0],
  ],
  { x: AT.x - R, z: AT.z, a: 0 },
);
path.open = true; // no tunnels at its ends
path.room = () => 10.5; // for the cameras: the people stand behind that
path.top = () => 9.6;
export const LEN = path.len,
  STARTS = [STRAIGHT / 2 + BEND, LEN - STRAIGHT / 2], // where each straight begins
  MIDS = [STRAIGHT / 2 + BEND / 2, LEN - STRAIGHT / 2 - BEND / 2]; // the middle of each bend: the line across the floor
export const half = () => WIDE,
  lane = () => -2.1;
export const wrap = s => ((s % LEN) + LEN) % LEN;
/** How far b is ahead of a along the oval, from minus half a lap to half a lap */
export const ahead = (a, b) => wrap(b - a + LEN / 2) - LEN / 2;
/** The side of the oval between two lines across the floor: 0 left, 1 right. Changing it is what a corner is in the city */
export const sideOf = s => (wrap(s) >= MIDS[0] && wrap(s) < MIDS[1] ? 1 : 0);
/** The straight the car is on, or comes to next: { at: where it begins, in: metres since then, negative before it } */
export function straight(s, late = 70) {
  const near = STARTS.map(at => ({ at, in: -ahead(s, at) })).filter(q => q.in < late);
  return near.sort((a, b) => b.in - a.in)[0];
}

// ---------------------------------------------------------------- the ramp, out only for the jump: one on each straight
const KNOTS = [
  [0, 0],
  [4, 0.11],
  [14, 0.13],
  [17, -0.02],
  [20, -0.13],
  [30, -0.11],
  [34, 0],
];
export const RAMP = { len: 34, at: STARTS.map(s => wrap(s + 135)) };
let hills = null;
/** Put the ramps out, or away */
export function ramps(on) {
  if (!hills) {
    const k = [[0, 0]];
    for (const at of [...RAMP.at].sort((a, b) => a - b)) k.push(...KNOTS.map(([s, g]) => [at + s, g]));
    path.climb([...k, [LEN + 1, 0]]);
    // down to the floor again to the millimetre
    for (const at of RAMP.at) {
      const end = path.hs[at + RAMP.len];
      for (let i = 0; i <= RAMP.len; i++) path.hs[at + i] -= (end * i) / RAMP.len;
      for (let i = at + RAMP.len + 1; i < path.hs.length; i++) path.hs[i] -= end;
    }
    hills = { hs: path.hs, gs: path.gs };
  }
  path.hs = on ? hills.hs : null;
  path.gs = on ? hills.gs : null;
}

// ---------------------------------------------------------------- the moves
/* id; name and jp; keys: the controls to show, in order (js/lessons.js `word`); how: what to do; tip: what helps when it will not come;
   win: the names of js/chains.js that count; need: how many, or seconds with `secs`; cars: who is out on the floor (CARS);
   flat: done on a straight, so that is where it begins */
/** The families, in the order they are taught: all of one pays a bonus */
export const FAMILIES = [
  { id: 'slides', name: 'Slides', jp: '滑り', has: ['drift', 'switch', 'hold', 'corner', 'wall'] },
  { id: 'close', name: 'Close calls', jp: 'すれすれ', has: ['near', 'whisker', 'pair', 'weave', 'head'] },
  { id: 'tail', name: 'Tail work', jp: '尻さばき', has: ['whip', 'fish', 'save', 'askew'] },
  { id: 'spins', name: 'Spins', jp: '回転', has: ['half', 'spin', 'twice', 'donut', 'jturn'] },
  { id: 'nerve', name: 'Nerve', jp: '度胸', has: ['slip', 'sling', 'wrong', 'air', 'chain'] },
];
const ORDER = FAMILIES.flatMap(f => f.has);
const move = (id, name, jp, keys, how, tip, win, o = {}) => ({ id, name, jp, keys, how, tip, win: [win].flat(), need: 1, ...o });
export const MOVES = [
  move(
    'drift',
    'Drift',
    'ドリフト',
    ['hand', 'steer'],
    'Come into the bend at about 70 km/h, turn in and tap this. Keep the gas on and hold the slide.',
    'Too much angle and it spins. Steer the other way to hold it.',
    'Drift',
    { need: 1.5, secs: true },
  ),
  move(
    'near',
    'Near miss',
    'ニアミス',
    ['steer'],
    'Pass the slow cars close, about a metre off, at 70 km/h or more. It gives nitro too.',
    'Aim for their mirror, not their bumper.',
    'Near miss',
    { cars: 'loose' },
  ),
  move(
    'switch',
    'Clean switch',
    '切り返し',
    ['hand', 'steer'],
    'Slide one way, then steer hard the other way and let the car swing straight into a second slide.',
    'Hold the first slide for a moment. A short lift off the gas helps it swing over.',
    'Clean switch',
  ),
  move(
    'hold',
    'Clean hold',
    '角度キープ',
    ['steer', 'gas'],
    'Keep one slide at the same angle for a second and a half. Small moves of the wheel, steady gas.',
    'The bend is long enough. Start the slide early and not too deep.',
    'Clean hold',
  ),
  move(
    'corner',
    'Slide round the corner',
    '角を流す',
    ['hand', 'steer'],
    'Be sliding when you cross the bright line in the middle of the bend. In the city: sideways from one street into the next.',
    'Turn in well before the line.',
    'Slide round the corner',
  ),
  move(
    'wall',
    'Close to the wall',
    '壁ぎわ',
    ['hand', 'steer'],
    'Let a slide run wide until the tail is less than a metre from the blocks, without touching.',
    'The outside of the bend is the easy side: use all of the road on the way out.',
    'Close to the wall',
  ),
  move(
    'slip',
    'Slipstream',
    'スリップ',
    ['gas'],
    'Sit right behind the car ahead at 80 km/h or more. Two car lengths, same line.',
    'Get on the gas early out of the bend. It waits for you on the straight.',
    'Slipstream',
    { need: 1, secs: true, cars: 'lead' },
  ),
  move(
    'sling',
    'Slingshot',
    'スリングショット',
    ['gas', 'steer'],
    'Sit in the slipstream for a second, then pull out and be past within two and a half.',
    'Leave it late: come out when you are almost on its bumper.',
    'Slingshot',
    { cars: 'lead' },
  ),
  move(
    'weave',
    'Weave',
    '縫い走り',
    ['steer'],
    'Three slow cars, one after the other: pass left, right, left without a pause.',
    'Look at the next gap, not at the car beside you.',
    'Weave',
    { cars: 'slalom' },
  ),
  move(
    'pair',
    'Between two cars',
    'すり抜け',
    ['steer'],
    'Two cars side by side. Go through the middle.',
    'Line up early and keep the wheel still.',
    'Between two cars',
    { cars: 'gate' },
  ),
  move(
    'whisker',
    'By a whisker',
    '紙一重',
    ['steer'],
    'A near miss with less than a hand’s width of luck: 40 cm between the two of you.',
    'The cars hold their line. Come from behind, already on yours.',
    'By a whisker',
    { cars: 'loose' },
  ),
  move(
    'wrong',
    'Wrong side',
    '逆走レーン',
    ['gas', 'steer'],
    'Cross the yellow line and stay over it at 90 km/h or more.',
    'The far side is empty this time.',
    'Wrong side',
    { need: 1.5, secs: true, flat: true },
  ),
  move(
    'head',
    'Head-on near miss',
    '正面すれすれ',
    ['steer'],
    'Cars come towards you now. Pass one within a metre. It is worth twice as much.',
    'Put your wheels on the yellow line and hold it there. They will not move.',
    'Near miss, head-on',
    { cars: 'oncoming' },
  ),
  move(
    'air',
    'Airtime',
    'ジャンプ',
    ['gas', 'steer'],
    'The ramp is out. Hit it straight at 90 km/h or more and land on all four.',
    'Gas all the way out of the bend, and no steering in the air.',
    'Airtime',
    { flat: true },
  ),
  move(
    'whip',
    'Tail whip',
    'テールウィップ',
    ['hand', 'steer'],
    'On the straight: a short pull of the handbrake with the wheel turned. The tail swings out, and you catch it at once.',
    'Let go after half a second and steer the other way until it is straight.',
    'Tail whip',
    { flat: true },
  ),
  move(
    'fish',
    'Fishtail',
    '尻振り',
    ['hand', 'steer'],
    'Swing the tail out to one side, then the other, then back again. Three swings, no pause.',
    'Short pulls, one for each swing. It is easier at 60 km/h than at 100.',
    'Fishtail',
    { flat: true },
  ),
  move(
    'save',
    'Spinout save',
    '立て直し',
    ['hand', 'steer', 'gas'],
    'Throw the car far sideways, nearly round, and bring it back before it spins.',
    'Let go of the handbrake before you are square to the road, steer the other way and stay on the gas.',
    'Spinout save',
    { flat: true },
  ),
  move(
    'half',
    'Handbrake turn',
    'サイドターン',
    ['hand', 'steer', 'gas'],
    'Turn the wheel, hold the handbrake until you face where you came from, then drive away.',
    'Let go when you are nearly round. It takes a little over a second.',
    'Handbrake turn',
    { flat: true },
  ),
  move(
    'spin',
    '360',
    '一回転',
    ['hand', 'steer', 'gas'],
    'Once round and on your way. At 80 km/h or more, hold handbrake and wheel until you face forwards again, then gas.',
    'It takes about two and a half seconds. Begin in the middle of the road.',
    '360',
    { flat: true },
  ),
  move(
    'twice',
    '720',
    '二回転',
    ['gas', 'hand', 'steer'],
    'Twice round in one go. Come in at 100 km/h and keep the gas on all the way.',
    'Hold everything for about five seconds and count: once, twice, off you go.',
    '720',
    { flat: true },
  ),
  move(
    'donut',
    'Donut',
    'ドーナツターン',
    ['gas', 'steer', 'hand'],
    'Nearly stop. Full gas, full lock, a pull of the handbrake to let the tail go, and round and round on the spot.',
    'Once it turns, let go of the handbrake. Only gas and steering keep it going.',
    'Donut',
    { flat: true },
  ),
  move(
    'jturn',
    'J-turn',
    'Jターン',
    ['brake', 'hand', 'steer'],
    'Stop and keep the brake held to reverse. At speed, turn and pull the handbrake, then drive off forwards.',
    'Get up to 30 km/h backwards first. Gas once the nose has come round.',
    'J-turn',
    { flat: true },
  ),
  move(
    'askew',
    'Sideways pass',
    '横向き通過',
    ['hand', 'steer'],
    'Pass a slow car within two metres or so while your own is sliding, tail out.',
    'Use the lane beside it and start the slide two car lengths before. Sideways you are wide.',
    'Sideways pass',
    { cars: 'loose' },
  ),
  move(
    'chain',
    'Put it together',
    'コンボ',
    ['gas', 'steer', 'hand'],
    'Four different moves in one chain. Every new kind raises the multiplier. Three quiet seconds and it is paid out.',
    'Slide out of the bend close to the wall, then straight into the traffic.',
    [],
    { need: 4, kinds: true, cars: 'mix' },
  ),
].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const moveOf = id => MOVES.find(m => m.id === id);
/** What needs more room than the hall has: told, not taught */
export const OUTSIDE = [
  ['Flat out', '全開', 'Hold over 210 km/h. The Wangan line is the place.'],
  ['Clean kilometre', '無傷の1キロ', 'A thousand metres over 90 km/h without touching anything.'],
  ['Past the train', '電車を抜く', 'Overtake the green train where the road runs beside the line.'],
  ['Clean hook', '溝落とし', 'Inside wheels in the gutter of Tsukimi Pass, out again without a knock.'],
];

/** How far along a move is. `tell` takes what js/chains.js calls out, `dt` the time it went on for when it is not a single thing */
export class Lesson {
  constructor(id) {
    this.move = moveOf(id);
    this.n = 0;
    this.best = 0; // kinds in the best chain so far
  }
  tell(name, once, dt = 0) {
    const m = this.move;
    if (m.win.includes(name)) this.n += m.secs ? dt : 1;
  }
  /** seen: the kinds of the chain that is running, as bits (js/chains.js) */
  chain(seen) {
    if (this.move.kinds) this.n = kindsOf(seen);
  }
  get part() {
    return min(1, this.n / this.move.need);
  }
  get done() {
    return this.n >= this.move.need;
  }
}
for (const m of MOVES) for (const w of m.win) if (!bitOf(w)) throw new Error('No such move: ' + w);

// ---------------------------------------------------------------- the cars
/* at: metres after the beginning of a straight, lat: metres right of the middle, v: m/s, dir: -1 towards you. wake: how near you must be
   before it moves off. lead: it keeps in front of you and runs on the straight */
const slow = (at, lat, v = 8) => ({ at, lat, v, dir: 1, wake: 130 });
export const CARS = {
  loose: [slow(85, -4.9), slow(150, -2.4), slow(205, -4.6)],
  slalom: [slow(85, -4.9), slow(114, -1.9), slow(143, -4.9)],
  gate: [slow(100, -6.1, 7), slow(100, -1.3, 7)],
  lead: [{ at: 20, lat: -3.4, v: 25, dir: 1, lead: true }],
  oncoming: [
    { at: 330, lat: 2.1, v: 11, dir: -1, wake: 340 },
    { at: 395, lat: 2.3, v: 11, dir: -1, wake: 405 },
  ],
  mix: [slow(50, -4.9), slow(80, -1.9), slow(109, -4.9), { at: 330, lat: 2.1, v: 11, dir: -1, wake: 340 }],
};

// ---------------------------------------------------------------- what it pays
export const EACH = 10000, // for a move, the first time
  FAMILY = 100000, // for the last of a family
  /** For all of them: the car of the club, just as it stands in the hall, and a colour for House mode (js/clubnights.js) */
  CLUB = {
    car: 'kagero',
    parts: { engine: 2, turbo: 1, tyres: 2, brakes: 2, suspension: 1 },
    look: { paint: 0, wheels: 2, wing: 1, glow: 1 },
    design: { two: [2, 14], stripe: [4, 12], num: { n: 88, style: 0, col: 12, view: 0, u: 32, v: 32, size: 2, turn: 0 }, st: [] },
  };

// the save: `floor: { done: [ids], cash: moves paid for, fam: [families paid for], car: 1 when it has been handed over }`, there once a move is learned
export function cleanFloor(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || !Array.isArray(d.done)) return null;
  const done = MOVES.filter(m => d.done.includes(m.id)).map(m => m.id);
  if (!done.length) return null;
  const out = { done },
    fam = FAMILIES.filter(f => Array.isArray(d.fam) && d.fam.includes(f.id)).map(f => f.id);
  if (Number.isInteger(d.cash) && d.cash > 0) out.cash = min(d.cash, done.length);
  if (fam.length) out.fam = fam;
  if (d.car === 1) out.car = 1;
  return out;
}
export const learned = (state, id) => !!state?.floor?.done.includes(id);
export const count = state => state?.floor?.done.length || 0;
export const hasAll = state => count(state) === MOVES.length;
/** How many of a family are known */
export const known = (state, f) => f.has.filter(id => learned(state, id)).length;
/** Is the club's car waiting to be fetched? */
export const carDue = state => hasAll(state) && !state.floor.car;
export const nextMove = (state, after) => {
  const from = after ? MOVES.findIndex(m => m.id === after) + 1 : 0,
    left = [...MOVES.slice(from), ...MOVES.slice(0, from)].filter(m => !learned(state, m.id));
  return left[0] || null;
};
/** Pays what is owed, moves learned before there was money for it too: { moves, families: [], cash } */
export function collect(state) {
  const f = state.floor;
  if (!f) return { moves: 0, families: [], cash: 0 };
  const moves = f.done.length - (f.cash || 0),
    families = FAMILIES.filter(x => !f.fam?.includes(x.id) && known(state, x) === x.has.length),
    cash = moves * EACH + families.length * FAMILY;
  f.cash = f.done.length;
  if (families.length) f.fam = [...(f.fam || []), ...families.map(x => x.id)];
  state.cash += cash;
  return { moves, families, cash };
}
/** A move is learned. Returns { first, all } and what `collect` paid */
export function learn(state, id) {
  const first = !learned(state, id);
  if (first) state.floor = cleanFloor({ ...state.floor, done: [...(state.floor?.done || []), id] });
  return { first, all: first && hasAll(state), ...collect(state) };
}
