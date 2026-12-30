// The police garage: which car you are given on a night patrol and what has been done to it. Data, prices and the saved part; no DOM and no three.js,
// so it runs in Node (tools/force.mjs). js/patrol.js drives with it, js/force-ui.js is the screen.
// An event keeps the car it always had until you choose another, and a car with nothing bought drives exactly as it did.

/** kind: as in squad.js. like, parts: what it drives like, for specOf. seat: whose cabin you sit in. need: medals from night patrols before you get the keys.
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
    text: 'Slow to turn and slow to stop, with its own bar on the nose. Nobody likes the second knock.',
    like: 'royale',
    parts: { engine: 3, turbo: 1, tyres: 2, brakes: 3, nitro: 1 },
    mass: 2300,
    knock: 1.5,
  },
];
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
    text: 'Later on the brakes, and quicker round the corner after him.',
    step: ['+3%', '+6%', '+9%'],
    unit: 'grip',
  },
  bar: {
    name: 'Ram bar',
    jp: 'バンパー',
    price: [400000, 800000, 1500000],
    text: 'Steel in front of the nose. Every knock costs him more nerve.',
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
/** May this car be taken tonight? own: the number of the car the event comes with, which is always there */
export const open = (state, i, patrols, own = -1) => i === own || medals(state, patrols) >= UNITS[i].need;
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
/** A tool as it works in your police car: ready sooner, longer reach */
export function better(tool, state) {
  const n = level(state, 'radio');
  return n ? { ...tool, cool: tool.cool * (1 - 0.12 * n), range: tool.range * (1 + 0.12 * n) } : tool;
}
