// Your own garage: a lock-up under the railway that grows in five steps. Pure data and rules (Node too), see js/rise.js for what is asked of it.
// The place itself is in js/home/*.js, its screen in js/home-ui.js. Saved as state.rise.home = { tier, has, own, wall, floor, light, cars, sign, told }.
import { recordOf } from './carlist.js';

/** The five steps. cars: how many stand in it, arches: how wide it is, says: the landlord, who has all of the arches */
export const STEPS = [
  {
    name: 'Lock-up',
    jp: 'ガード下',
    price: 120000,
    cars: 1,
    text: 'One arch under the tracks in Yurakucho. The roof drips, the shutter sticks, and it is yours.',
    says: 'Nobody has wanted this one since the fish smell. Pay me and I forget your face.',
  },
  {
    name: 'Double bay',
    jp: '二連アーチ',
    price: 600000,
    cars: 2,
    text: 'The wall to the arch next door comes down. Room for a second car, a lift and proper light.',
    says: 'The umbrella maker next door has retired. You can have his wall. Mind the bricks.',
  },
  {
    name: 'Workshop',
    jp: '三連工房',
    price: 1800000,
    cars: 3,
    text: 'Three arches, tiled like an old station, with a floor you could eat from.',
    says: 'People ask me who is under there. I say a very quiet dentist.',
  },
  {
    name: 'Clubhouse',
    jp: '根城',
    price: 4800000,
    cars: 4,
    text: 'Four arches, cedar on the walls and neon under the vaults. The place where the night starts.',
    says: 'You have more arches than the noodle shop now. He is jealous. Good.',
  },
  {
    name: 'Headquarters',
    jp: '本陣',
    price: 11000000,
    cars: 6,
    text: 'The whole row. Black lacquer, brass in the floor, and a turntable for the car you love.',
    says: 'Fifty years I had these arches. I never knew they could look like this.',
  },
];
export const TOP = STEPS.length;

/** What can be bought for it. from: the step it needs, perk: {effect: value} of js/perks.js, use: the button that does something, and what it is told */
export const THINGS = [
  {
    id: 'tools',
    name: 'Tool wall',
    jp: '工具壁',
    kind: 'work',
    from: 1,
    price: 90000,
    perk: { repair: -0.08 },
    text: 'Every spanner on its hook, with its shadow painted behind it. You can see at once what Gen has borrowed.',
  },
  {
    id: 'sofa',
    name: 'Sofa',
    jp: 'ソファ',
    kind: 'rest',
    from: 1,
    price: 70000,
    perk: { chain: 0.08 },
    text: 'Red leather, out of a club that closed. Whoever sleeps well keeps a calm hand.',
  },
  {
    id: 'cat',
    name: "The cat's bed",
    jp: '猫の寝床',
    kind: 'rest',
    from: 1,
    price: 20000,
    text: 'She was here before you. A blanket on a crate, and the matter is settled. She does nothing for you at all.',
    use: 'Stroke the cat',
    said: [
      'She looks at you, then at the wall.',
      'A purr. It sounds like an idling Momo.',
      'She has moved to the other side of the blanket.',
    ],
  },
  {
    id: 'phone',
    name: 'Pink telephone',
    jp: 'ピンク電話',
    kind: 'rest',
    from: 1,
    price: 50000,
    perk: { rumour: 0.15 },
    text: 'Ten yen a call, and it rings by itself. People who have seen a car under a sheet know the number.',
    use: 'Pick it up',
    said: [
      'A long tone. Nobody yet.',
      'Someone breathes, says “sorry, wrong arch” and hangs up.',
      'The time, every ten seconds, in a very kind voice.',
    ],
  },
  {
    id: 'tyres',
    name: 'Tyre rack',
    jp: 'タイヤ棚',
    kind: 'work',
    from: 1,
    price: 130000,
    perk: { exit: 0.05 },
    text: 'Old slicks and half worn sets, sorted by how they let go. You learn when to put the power down.',
  },
  {
    id: 'bench',
    name: 'Workbench',
    jp: '作業台',
    kind: 'work',
    from: 1,
    price: 180000,
    perk: { bay: 0.15 },
    text: 'Oak, a vice and a good lamp. What you prepare here is quick to fit when you roll through a repair bay.',
  },
  {
    id: 'neon',
    name: 'Neon sign',
    jp: 'ネオン看板',
    kind: 'show',
    from: 1,
    price: 240000,
    perk: { fans: 0.06 },
    text: 'Bent by the last man in Shimbashi who still does it by hand. It hangs in the big window, so the street sees it too.',
    use: 'Change the words',
  },
  {
    id: 'clock',
    name: 'Station clock',
    jp: '駅の時計',
    kind: 'show',
    from: 2,
    price: 160000,
    text: 'From a platform that is gone. It shows the right time, which nobody here ever asked for.',
  },
  {
    id: 'vending',
    name: 'Drinks machine',
    jp: '自販機',
    kind: 'rest',
    from: 2,
    price: 380000,
    perk: { cash: 0.03 },
    text: 'Hot coffee in winter, melon soda in summer. The neighbours buy from it too, and the coins are yours.',
  },
  {
    id: 'jukebox',
    name: 'Jukebox',
    jp: 'ジュークボックス',
    kind: 'rest',
    from: 2,
    price: 460000,
    perk: { points: 0.05 },
    text: 'Eighty singles and one that sticks. Things go better with the right tune in your head.',
    use: 'Choose the music',
  },
  {
    id: 'scanner',
    name: 'Police scanner',
    jp: '無線機',
    kind: 'work',
    from: 2,
    price: 540000,
    perk: { sight: -0.06 },
    text: 'Three receivers, one of them legal. You know where the patrols are before you turn the key.',
    use: 'Listen',
    said: ['“…nothing on the bay, over.” That is good news.', '“…has anyone seen my hat, over.”', '“…going for noodles, all units, over.”'],
  },
  {
    id: 'bottles',
    name: 'Bottle rack',
    jp: 'ボンベ棚',
    kind: 'work',
    from: 2,
    price: 680000,
    perk: { nitro: 0.06 },
    text: 'Blue bottles on a chain, weighed and filled to the last gram.',
  },
  {
    id: 'lift',
    name: 'Two-post lift',
    jp: '二柱リフト',
    kind: 'work',
    from: 2,
    price: 900000,
    perk: { repair: -0.08 },
    text: 'The car in the last arch goes up, and you look at it from where the road does.',
  },
  {
    id: 'map',
    name: 'Map table',
    jp: '地図台',
    kind: 'work',
    from: 3,
    price: 820000,
    perk: { hide: -0.08 },
    text: 'All of Tokyo under glass, lit from below. Someone has marked the streets where nobody looks.',
  },
  {
    id: 'fan',
    name: 'Big fan',
    jp: '大換気扇',
    kind: 'show',
    from: 3,
    price: 1100000,
    perk: { draft: 0.08 },
    text: 'Out of a tunnel, still turning. Stand in front of it with a strip of paper and you see what air does.',
  },
  {
    id: 'tank',
    name: 'Fish tank',
    jp: '水槽',
    kind: 'show',
    from: 3,
    price: 1500000,
    perk: { nearnos: 0.1 },
    text: 'Goldfish that pass each other all night with a finger of room and never touch.',
  },
  {
    id: 'sim',
    name: 'Racing cabinet',
    jp: '体感ゲーム機',
    kind: 'rest',
    from: 3,
    price: 1900000,
    perk: { xp: 0.1 },
    text: 'Out of the arcade in Shinjuku. It tilts, it shouts, and it is harder than the real thing.',
  },
  {
    id: 'press',
    name: 'Panel press',
    jp: '鈑金プレス',
    kind: 'work',
    from: 4,
    price: 2300000,
    perk: { hurt: -0.06 },
    text: 'Forty tons. Panels made here are a little thicker than the ones the factory uses.',
  },
  {
    id: 'locker',
    name: 'Steel lockers',
    jp: '鋼の棚',
    kind: 'work',
    from: 4,
    price: 2200000,
    perk: { tool: -0.07 },
    text: 'For what the police would like to have back. Charged, checked and next to the door.',
  },
  {
    id: 'bar',
    name: 'Bar',
    jp: 'カウンター',
    kind: 'rest',
    from: 4,
    price: 2900000,
    perk: { bounty: 0.1, fans: 0.04 },
    text: 'Four stools and a shelf of bottles. What is told here gets bigger each time it is told.',
  },
];
export const THING = Object.fromEntries(THINGS.map(t => [t.id, t]));
export const KINDS = { work: '工具', rest: '休憩', show: '飾り' };

/** Looks for walls, floor and light. Number n comes with step n + 1 and can be bought before that */
export const LOOKS = {
  wall: [
    ['Old brick', '赤煉瓦', 'As the railway left it.'],
    ['Whitewash', '白塗り', 'Paint over brick, green to the hip.'],
    ['Station tile', '駅タイル', 'Cream and bottle green, with a dark band.'],
    ['Cedar', '杉板', 'Warm boards that smell of rain.'],
    ['Night lacquer', '漆黒', 'Deep blue and black, with a line of gold.'],
  ],
  floor: [
    ['Damp concrete', '土間', 'Cracks, puddles and forty years of oil.'],
    ['Sealed grey', '塗り床', 'Smooth, with lines for the cars.'],
    ['Workshop green', '緑の床', 'Epoxy, white lines, a deep shine.'],
    ['Chequered', '市松', 'Black and cream, like a good café.'],
    ['Black mirror', '黒御影', 'Polished stone with brass let into it.'],
  ],
  light: [
    ['Bare bulbs', '裸電球', 'Warm, low, and never quite still.'],
    ['Tubes', '蛍光灯', 'Cool white. You see everything.'],
    ['Arc lamps', '投光器', 'Ribs of light under the vaults.'],
    ['Neon', 'ネオン管', 'Pink and blue along every arch.'],
    ['Golden hour', '間接照明', 'Light with no lamp to be seen.'],
  ],
};
export const PARTS = { wall: 'Walls', floor: 'Floor', light: 'Light' };
const LOOK_PRICE = [0, 120000, 300000, 750000, 1500000];
/** What the neon sign can say */
export const SIGNS = [
  ['真夜中', 'MIDNIGHT'],
  ['秘密基地', 'SECRET BASE'],
  ['月夜', 'MOONLIT NIGHT'],
  ['夜明け前', 'BEFORE DAWN'],
];

// ---------------------------------------------------------------- the save
const isObj = v => v && typeof v === 'object' && !Array.isArray(v),
  int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null),
  read = state => state?.rise?.home || {},
  write = state => ((state.rise ||= {}).home ||= {});
/** How far your own garage has grown: 0 while you have none */
export const tier = state => read(state).tier || 0;
export const has = (state, id) => !!read(state).has?.includes(id);
export const count = state => read(state).has?.length || 0;
/** Its part of the save made safe. Keeps all it wrote itself; what nobody can have written goes */
export function clean(raw) {
  if (!isObj(raw)) return null;
  const out = {},
    t = int(raw.tier, 1, TOP);
  if (int(raw.told, 1, TOP)) out.told = raw.told;
  if (t) {
    out.tier = t;
    const list = (v, ok) => (Array.isArray(v) ? [...new Set(v.filter(ok))] : []),
      things = list(raw.has, id => typeof id === 'string' && Object.hasOwn(THING, id) && THING[id].from <= t),
      own = list(raw.own, k => typeof k === 'string' && lookOf(k)),
      cars = list(raw.cars, id => typeof id === 'string' && id.length < 40) // the cars are read after this: parked() leaves out what is not yours
        .slice(0, STEPS[TOP - 1].cars);
    if (things.length) out.has = things;
    if (own.length) out.own = own;
    if (cars.length) out.cars = cars;
    for (const k in LOOKS) {
      const n = int(raw[k], 0, LOOKS[k].length - 1);
      if (n != null && (n < t || own.includes(k + n))) out[k] = n;
    }
    if (int(raw.sign, 1, SIGNS.length - 1)) out.sign = raw.sign;
  }
  return Object.keys(out).length ? out : null;
}
/** 'wall3' as [part, number], or null */
const lookOf = k => {
  const m = /^(wall|floor|light)([1-4])$/.exec(k);
  return m && [m[1], +m[2]];
};
/** {effect: value} of everything in the room */
export function perks(state) {
  const out = {};
  for (const id of read(state).has || [])
    for (const k in THING[id]?.perk || {}) out[k] = Math.round((out[k] || 0) * 1000 + THING[id].perk[k] * 1000) / 1000;
  return Object.keys(out).length ? out : null;
}

// ---------------------------------------------------------------- buying. career has state and pay(n)
const no = reason => ({ ok: false, reason }),
  yes = { ok: true };
/** The next step, or null at the top */
export const nextStep = state => STEPS[tier(state)] || null;
export function grow(career) {
  const s = career.state,
    step = nextStep(s);
  if (!step) return no('There is no arch left');
  if (!career.pay(step.price)) return no('Not enough money');
  const h = write(s);
  h.tier = (h.tier || 0) + 1;
  // a look that was chosen gives way to what the new step brings: that is what was paid for
  for (const k in LOOKS) delete h[k];
  return yes;
}
/** Why a thing cannot be had, or '' */
export function lack(state, id) {
  const t = THING[id];
  if (!t) return 'There is no such thing';
  if (has(state, id)) return 'It is already here';
  if (tier(state) < t.from) return `Needs step ${t.from}, ${STEPS[t.from - 1].name.toLowerCase()}`;
  return state.cash < t.price ? 'Not enough money' : '';
}
export function buy(career, id) {
  const why = lack(career.state, id);
  if (why) return no(why);
  if (!career.pay(THING[id].price)) return no('Not enough money');
  (write(career.state).has ||= []).push(id);
  return yes;
}
/** The look on show: what was chosen, or what the step brings. t: another step, to look at it before it is yours */
export const look = (state, k, t = tier(state)) => (t === tier(state) ? read(state)[k] : null) ?? Math.max(0, t - 1);
export const looks = (state, t) => ({ wall: look(state, 'wall', t), floor: look(state, 'floor', t), light: look(state, 'light', t) });
export const ownsLook = (state, k, n) => n < tier(state) || !!read(state).own?.includes(k + n);
export const lookPrice = (state, k, n) => (ownsLook(state, k, n) ? 0 : LOOK_PRICE[n]);
/** Put a look on, paying for it if it is not yours yet */
export function setLook(career, k, n) {
  const s = career.state;
  if (!tier(s) || !LOOKS[k]?.[n]) return no('There is no such look');
  if (!ownsLook(s, k, n)) {
    if (!career.pay(LOOK_PRICE[n])) return no('Not enough money');
    (write(s).own ||= []).push(k + n);
  }
  if (n === tier(s) - 1) delete write(s)[k];
  else write(s)[k] = n;
  return yes;
}
export const sign = state => SIGNS[read(state).sign || 0];
export function nextSign(state) {
  const h = write(state),
    n = ((h.sign || 0) + 1) % SIGNS.length;
  if (n) h.sign = n;
  else delete h.sign;
}

// ---------------------------------------------------------------- cars
const worth = id => recordOf(id)?.stats?.price || 3000000;
/** Which of your cars stand in it, the one you drive first. t: as if it were step t */
export function parked(state, t = tier(state)) {
  const n = STEPS[t - 1]?.cars || 0,
    owned = Object.keys(state.cars || {}),
    chosen = (read(state).cars || []).filter(id => id !== state.current && owned.includes(id)),
    rest = owned.filter(id => id !== state.current && !chosen.includes(id)).sort((a, b) => worth(b) - worth(a));
  return [...(owned.includes(state.current) ? [state.current] : []), ...chosen, ...rest].slice(0, n);
}
/** A car out of storage takes the place of the last one, or of `instead` */
export function bringIn(state, id, instead) {
  if (!state.cars?.[id]) return no('You do not own it');
  const now = parked(state).filter(x => x !== state.current);
  if (id === state.current || now.includes(id)) return no('It is already here');
  if (STEPS[tier(state) - 1].cars < 2) return no('There is room for one car only: the one you drive');
  const at = now.includes(instead) ? now.indexOf(instead) : Math.min(now.length, STEPS[tier(state) - 1].cars - 2);
  now[at] = id;
  write(state).cars = now;
  return yes;
}

// ---------------------------------------------------------------- news
/** Something here can be paid for that takes it further: the next step */
export const ready = state => !!nextStep(state) && state.cash >= nextStep(state).price;
/** The step to tell of on the road, once: its number, or 0 */
export function news(state) {
  const n = tier(state) + 1;
  return ready(state) && (read(state).told || 0) < n ? n : 0;
}
export const told = (state, n) => (write(state).told = n);
/** 0 to 1: how much of it there is, steps and things together */
export const share = state => (tier(state) ? (tier(state) / TOP + count(state) / THINGS.length) / 2 : 0);
