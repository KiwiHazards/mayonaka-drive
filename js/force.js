// The police garage: which car you are given on a night patrol and what has been done to it. Data, prices and the saved part; no DOM and no three.js,
// so it runs in Node (tools/force.mjs). js/patrol.js drives with it, js/force-ui.js is the screen.
// An event keeps the car it always had until you choose another, and a car with nothing bought drives exactly as it did.

/** kind: as in squad.js. like, parts: what it drives like, for specOf. seat: whose cabin you sit in. need: medals from patrol events before you get the keys, rank: or this rank.
 *  mass: its own weight, with the power to go with it. knock: how much more one of its knocks takes out of him */
export const UNITS = [
  {
    id: 'patrol',
    name: 'Patrol car',
    jp: 'パトカー',
    kind: 0,
    hull: 'Patrol',
    seat: 'royale',
    need: 0,
    text: 'Heavy and honest. Every officer learns in one.',
    like: 'royale',
    parts: { engine: 2, tyres: 2, brakes: 2, nitro: 1 },
  },
  {
    id: 'interceptor',
    name: 'Interceptor',
    jp: '高速隊',
    kind: 1,
    hull: 'Interceptor',
    seat: 'suisei',
    need: 1,
    text: 'Light, quick, and made for the expressway.',
    like: 'suisei',
    parts: { engine: 1, tyres: 2, brakes: 2, nitro: 1 },
  },
  {
    id: 'plain',
    name: 'Unmarked car',
    jp: '覆面',
    kind: 3,
    hull: 'Unmarked',
    seat: 'royale',
    need: 2,
    rank: 2,
    text: 'They do not run flat out, or use their toys, until they know who you are.',
    like: 'suisei',
    parts: { engine: 2, tyres: 2, brakes: 2, nitro: 1 },
  },
  {
    id: 'special',
    name: 'Pursuit Special',
    jp: '特別追跡車',
    kind: 2,
    hull: 'Pursuit Special',
    seat: 'gekko',
    need: 3,
    rank: 3,
    text: 'Low, wide and faster than anything they drive. Only two were built.',
    like: 'gekko',
    parts: { engine: 2, tyres: 2, brakes: 2, nitro: 2 },
  },
  {
    id: 'heavy',
    name: 'Heavy unit',
    jp: '大型車',
    kind: 4,
    hull: 'Heavy unit',
    seat: 'yadokari',
    need: 3,
    rank: 3,
    text: 'Slow to turn and slow to stop, with its own bar on the nose. Nobody likes the second knock.',
    like: 'royale',
    parts: { engine: 3, turbo: 1, tyres: 2, brakes: 3, nitro: 1 },
    mass: 2300,
    knock: 1.5,
  },
  {
    id: 'second',
    name: 'Special no. 2',
    jp: '特別追跡車 二号',
    kind: 2,
    hull: 'Pursuit Special',
    seat: 'gekko',
    need: Infinity,
    rank: 8,
    text: 'The other of the two. They never stopped working on this one.',
    like: 'gekko',
    parts: { engine: 3, turbo: 1, tyres: 3, brakes: 3, nitro: 3 },
  },
];
// ---------------------------------------------------------------- rank
/** Your rank with the police, 1 to 10. Read from the medals of the patrol events each time, never saved. at: points for it, see POINTS */
export const RANKS = [
  { at: 0, name: 'Officer', jp: '巡査', says: 'Everybody starts with a whistle.' },
  { at: 2, name: 'Senior officer', jp: '巡査長', says: 'The whistle is yours to keep.' },
  { at: 4, name: 'Sergeant', jp: '巡査部長', says: 'The same as me. I will not call you sir.' },
  { at: 8, name: 'Assistant inspector', jp: '警部補', says: 'I may have to call you sir.' },
  { at: 12, name: 'Inspector', jp: '警部', says: 'You have a desk. Somebody else is sitting at it.' },
  { at: 17, name: 'Superintendent', jp: '警視', says: 'The canteen has asked what you like.' },
  { at: 23, name: 'Senior superintendent', jp: '警視正', says: 'People stand up when your car comes in.' },
  { at: 29, name: 'Chief superintendent', jp: '警視長', says: 'They have given you the key to the second garage.' },
  { at: 35, name: 'Superintendent supervisor', jp: '警視監', says: 'I have stopped telling them at home. They think I made you up.' },
  { at: 41, name: 'Superintendent general', jp: '警視総監', says: 'On paper only. Please do not come to the meetings.' },
];
export const POINTS = { gold: 3, silver: 2, bronze: 1 };
export const points = (state, patrols) => patrols.reduce((n, e) => n + (POINTS[state.done[e.id]?.medal] || 0), 0);
/** 1 to 10 */
export const rank = (state, patrols) => {
  const n = points(state, patrols);
  return RANKS.reduce((a, r, i) => (n >= r.at ? i + 1 : a), 1);
};
/** From which rank a tool works at level two and three */
export const TOOL_AT = { spikes: [4, 7], block: [4, 7], lamp: [5, 9], tracker: [5, 9], lock: [6, 10] };
export const toolLevel = (id, r) => 1 + (TOOL_AT[id] || []).filter(at => r >= at).length;
/** What this rank brings: { cars: UNITS, tools: [[id, level]] } */
export const brings = r => ({
  cars: UNITS.filter(u => u.rank === r),
  tools: Object.keys(TOOL_AT).flatMap(id => (TOOL_AT[id].includes(r) ? [[id, 2 + TOOL_AT[id].indexOf(r)]] : [])),
});
/** What can be done to the police cars, all of them at once: three steps each */
export const UPGRADES = {
  engine: {
    name: 'Engine',
    jp: '機関',
    price: [600000, 1200000, 2200000],
    text: 'More power and a longer top gear.',
    step: ['+7%', '+14%', '+21%'],
    unit: 'power',
  },
  chassis: {
    name: 'Tyres and brakes',
    jp: '足回り',
    price: [450000, 900000, 1700000],
    text: 'Later on the brakes, and quicker round the corner after them.',
    step: ['+3%', '+6%', '+9%'],
    unit: 'grip',
  },
  bar: {
    name: 'Ram bar',
    jp: 'バンパー',
    price: [400000, 800000, 1500000],
    text: 'Steel in front of the nose. Every knock costs them more nerve.',
    step: ['+25%', '+50%', '+75%'],
    unit: 'a knock',
  },
  radio: {
    name: 'Radio and tools',
    jp: '無線',
    price: [500000, 1000000, 1900000],
    text: 'Tools are ready again sooner and reach further.',
    step: ['−12%', '−24%', '−36%'],
    unit: 'waiting time',
  },
};
export const KEYS = Object.keys(UPGRADES);
export const TOP = 3;

/** The saved part, only once there is something in it: { car: id of the car you chose, or none, up: { engine: 2 } } */
export function cleanForce(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const up = {};
  for (const k of KEYS) {
    const v = Math.floor(Number(d.up?.[k]));
    if (v >= 1) up[k] = Math.min(TOP, v);
  }
  const out = {};
  if (UNITS.some(u => u.id === d.car)) out.car = d.car;
  if (Object.keys(up).length) out.up = up;
  return Object.keys(out).length ? out : null;
}
export const level = (state, key) => state.force?.up?.[key] || 0;
/** The next step's price, or 0 when it is as good as it gets */
export const price = (state, key) => UPGRADES[key].price[level(state, key)] || 0;
/** Medals from night patrols. patrols: their events */
export const medals = (state, patrols) => patrols.filter(e => state.done[e.id]?.medal).length;
/** May this car be taken tonight? By medals as ever, or by rank, whichever comes first. own: the number of the car the event comes with, which is always there */
export const open = (state, i, patrols, own = -1) =>
  i === own || medals(state, patrols) >= UNITS[i].need || rank(state, patrols) >= (UNITS[i].rank || Infinity);
/** The car for tonight: the one you chose if you may have it, else the event's own */
export function unitFor(state, ev, patrols) {
  const own = ev.unit || 0,
    i = UNITS.findIndex(u => u.id === state.force?.car);
  return i >= 0 && open(state, i, patrols, own) ? i : own;
}
/** A police car's spec with what has been bought. Nothing bought: the very same numbers */
export function tuned(spec, state) {
  const e = level(state, 'engine'),
    c = level(state, 'chassis');
  if (!e && !c) return spec;
  return {
    ...spec,
    power: spec.power * (1 + 0.07 * e),
    gears: spec.gears.map(g => g * (1 + 0.025 * e)),
    grip: spec.grip * (1 + 0.03 * c),
    brake: spec.brake * (1 + 0.04 * c),
  };
}
/** How much more a knock takes out of him */
export const ram = state => 1 + 0.25 * level(state, 'bar');
/** A tool as it works in your police car: ready sooner and longer reach by the garage, and by rank (r) all of that and longer at work */
export function better(tool, state, r = 1, id = '') {
  const n = level(state, 'radio'),
    k = toolLevel(id, r) - 1;
  if (!n && !k) return tool;
  return {
    ...tool,
    cool: tool.cool * (1 - 0.12 * n) * (1 - 0.1 * k),
    range: tool.range * (1 + 0.12 * n) * (1 + 0.08 * k),
    time: tool.time * (1 + 0.15 * k),
  };
}
