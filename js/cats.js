// Lucky cats: thirty small beckoning cats about the city. Drive up to one and it is yours. Places, pay and the save.
// Data and rules only, no DOM and no three.js, so career.js can use it and Node can test it. The cat itself, the finding
// and the minimap's paw are in cats-world.js.
import { ROAD, plan, town } from './net.js';
import { half } from './passroad.js';

export const NEAR = 2.5, // metres from the middle of the car
  PACE = 40 / 3.6, // at under this speed
  PAW = 80, // the minimap shows a paw within this
  BONUS = { 10: 60000, 20: 150000, 30: 400000 };

// side: -1 left of the road going towards higher s, 1 right. set: what it stands by (cats-world.js)
const at = (id, road, s, side, set, name, o) => ({ id, road, s, side, set, name, ...o });
// street pavements stand 8.4 m out, raised so that the cat looks over the guard rails. Elevated roads: on a ledge on the
// parapet. The pass: just past the edge of the road
const street = (...a) => at(...a, { lat: a[3] * 8.4, lift: 0.55 }),
  high = (...a) => at(...a, { lat: a[3] * 8.6, lift: 1.02 }),
  pass = (...a) => at(...a, { lat: a[3] * +(half(a[2], a[3]) + 0.65).toFixed(2), lift: a[4] === 'vending' ? 0 : 0.5 });

export const CATS = [
  // Roppongi
  street('tofu', 'roppongi', 325, -1, 'crate', 'Behind the tofu shop'),
  street('neon', 'roppongi', 715, 1, 'vending', 'By the night vending'),
  street('stair', 'roppongi', 870, -1, 'stair', 'Under the jazz stair'),
  street('flower', 'roppongi', 1165, -1, 'lamp', 'Florist\u2019s lamp post'),
  street('lastbus', 'roppongi', 1465, 1, 'mat', 'Last bus stop'),
  street('noodle', 'roppongi', 1630, -1, 'crate', 'Noodle shop crates'),
  // Shinjuku expressway
  high('ledge', 'shinjuku', 520, -1, 'mat', 'First ledge'),
  high('tower', 'shinjuku', 610, -1, 'lamp', 'Lamp by the towers'),
  high('curve', 'shinjuku', 1205, -1, 'mat', 'Long curve'),
  high('office', 'shinjuku', 1355, 1, 'mat', 'Late office windows'),
  high('rail', 'shinjuku', 1505, -1, 'lamp', 'Over the tracks'),
  high('exit', 'shinjuku', 2000, -1, 'mat', 'Before the tunnel'),
  // Tokyo Bay
  high('gull', 'bay', 900, -1, 'mat', 'Gull perch'),
  high('pylon', 'bay', 1055, -1, 'lamp', 'Foot of the pylon'),
  high('ferry', 'bay', 1522, 1, 'mat', 'Ferry watcher'),
  high('wind', 'bay', 1655, -1, 'lamp', 'Windy span'),
  high('crane', 'bay', 1955, -1, 'mat', 'Crane lights'),
  high('harbour', 'bay', 2245, -1, 'lamp', 'Harbour side'),
  // downtown
  street('temple', 'hakusan', 100, -1, 'stair', 'Shrine steps'),
  street('books', 'hibiya', 990, -1, 'crate', 'Outside the bookshop'),
  street('chuo', 'chuo', 44, -1, 'vending', 'Warm drinks corner'),
  street('cafe', 'showa', 135, 1, 'mat', 'Cafe doorstep'),
  street('kura', 'kuramae', 145, -1, 'crate', 'Old storehouse'),
  street('kanda', 'yasukuni', 740, -1, 'lamp', 'Under the old lamp'),
  street('ginza', 'harumi', 310, -1, 'mat', 'Ginza window'),
  street('moat', 'sotobori', 435, 1, 'stair', 'Moat side steps'),
  // Tsukimi Pass
  pass('foot', 'pass', 602, 1, 'mat', 'Foot of the climb'),
  pass('cola', 'pass', 1650, 1, 'vending', 'Lonely vending machine'),
  pass('shrine', 'pass', 2145, -1, 'lamp', 'Shrine lantern'),
  pass('moon', 'pass', 2920, 1, 'mat', 'Moon viewing bend'),
];
export const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
export const TOTAL = CATS.length;

export const payOf = n => 4000 + 600 * (n - 1) + (BONUS[n] || 0);

/** The saved field, made safe: ids of the cats found, in the order they were, or null for none. A list or a string of them */
export function cleanCats(saved) {
  const list = Array.isArray(saved) ? saved : typeof saved === 'string' ? saved.split(/[\s,]+/) : [],
    out = [...new Set(list.filter(id => typeof id === 'string' && Object.hasOwn(CAT, id)))];
  return out.length ? out : null;
}
export const has = (state, id) => !!state.cats?.includes(id);
export const count = state => state.cats?.length || 0;
/** Pick one up: {n, cash}, or null if it was found before or is no cat. The money is for keeps */
export function take(state, id) {
  if (!Object.hasOwn(CAT, id) || has(state, id)) return null;
  (state.cats ||= []).push(id);
  const n = state.cats.length,
    cash = payOf(n);
  state.cash += cash;
  return { n, cash };
}

let places = null;
/** Every cat on the map: {cat, x, y, t: which part of the city} */
export const onMap = () =>
  (places ||= CATS.map(c => {
    const p = plan(c.road, c.s, c.lat);
    return { cat: c, x: p.x, y: p.y, t: town(ROAD[c.road].di) };
  }));
/** The nearest cat not yet found within PAW metres of a car on `road` at plan place (x, y), or null */
export function pawNear(state, road, x, y) {
  const t = town(ROAD[road].di);
  let best = null,
    d = PAW;
  for (const p of onMap()) {
    if (p.t !== t) continue;
    const q = Math.hypot(p.x - x, p.y - y);
    if (q < d && !has(state, p.cat.id)) ((d = q), (best = p));
  }
  return best;
}
