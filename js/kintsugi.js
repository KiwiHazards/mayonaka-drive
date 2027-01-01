// Kintsugi (金継ぎ): a broken bowl mended with gold. Every seam is something your car learns from the blows it has taken. You pay with scars,
// and a scar comes only from a car brought home broken: an event won, a battle, the police shaken off. The seams go with the driver, into
// every car of his own. A sound car gains nothing from them. Pure (Node: tools/kintsugi.mjs). The screen: js/kintsugi-ui.js. What the
// effects do: `kin` in js/harm.js. Saved as `state.kintsugi`: { got: [ids in the order they were filled], from: { key: 1 to 3 }, road: n,
// plain: 1 for no gold on the car }, only once a scar has been earned.
import { health } from './harm.js';

// at: where on the plate, in degrees clockwise from the right
export const BRANCHES = [
  { id: 'a', name: 'Armour', jp: '装甲', at: 225 },
  { id: 'e', name: 'Heart', jp: '心臓', at: 315 },
  { id: 'l', name: 'Legs', jp: '足腰', at: 45 },
  { id: 'h', name: 'Hands', jp: '手当て', at: 135 },
];
// ---------------------------------------------------------------- the balance: [name, Japanese, scars, words, effects]
const SEAMS = {
  a1: ['Thick skin', '厚い皮', 1, 'Small knocks do nothing at all.', { skin: 1.5 }],
  a2: ['Crumple zones', 'つぶれしろ', 2, 'Smashed bodywork still protects the engine and frame behind it.', { deeper: 0.4 }],
  a3: ['Side beams', 'ドアビーム', 2, 'Blows to the doors do a quarter less.', { side: 0.75 }],
  a4: ['Strong bones', '頑丈な骨格', 3, 'The hardest crashes do a quarter less.', { most: 0.75 }],
  a5: ['Once more', 'もう一度', 4, 'The crash that would wreck you leaves you rolling. Once an event or chase.', { again: 1 }],
  e1: ['Spare spark', '予備点火', 1, 'A hurt engine and torn wiring cut out half as often.', { miss: 0.5 }],
  e2: ['Closed oil circuit', 'オイル止め', 2, 'An oil leak no longer gets worse while you drive.', { oil: true }],
  e3: ['Breathing room', '放熱', 2, 'With a holed radiator the engine heats up half as fast, and heat no longer wears it.', { heat: 0.5 }],
  e4: ['Limp home', '意地', 3, 'However badly it is hurt, the engine keeps three quarters of its power.', { floor: 0.75 }],
  e5: ['Blood up', '逆境', 4, 'Every hard hit you take puts nitro in the bottle.', { anger: 0.8 }],
  l1: ['Firm hands', '手応え', 1, 'Damaged steering has half the play, and a bent wheel shakes half as much.', { play: 0.5 }],
  l2: ['Sealant', 'パンク止め', 2, 'A tyre that loses air closes up again by itself.', { seal: true }],
  l3: ['Cold brakes', '冷えたブレーキ', 2, 'Damaged brakes heat up half as fast and pull half as much.', { fade: 0.5 }],
  l4: ['Level keel', '水平', 3, 'A bent frame, bad wheels and broken suspension cost half as much grip.', { keel: 0.5 }],
  l5: ['On the rims', '裸足', 4, 'A ruined wheel drags only a third as much. Drive on without the tyre.', { rim: 0.33 }],
  h1: ['Quick crew', '早い仕事', 1, 'Repair bays work at up to 60 km/h, in half the time.', { crew: { slow: 17, time: 0.75 } }],
  h2: ['Fire bottle', '消火器', 2, 'A fire under the bonnet goes out by itself within a second.', { bottle: true }],
  h3: ['Tape', 'ガムテープ', 2, 'Bodywork mends itself to half while you drive without a knock.', { tape: true }],
  h4: ['Mend as you go', '走りながら', 3, 'Eight seconds at speed without a knock, and the worst part begins to mend.', { mend: true }],
  h5: ['Second wind', '息を吹き返す', 4, 'Nearly wrecked, the car pulls itself together. Once an event or chase.', { wind: 1 }],
  z: ['Unbroken', '不屈', 6, 'Once more and Second wind work twice, and the creases of your car shine in full gold.', {}],
};
const GOLD = [0, 0.4, 0.55, 0.7, 0.85]; // in the creases of your bodywork, by whole branches
const SPOT = { 1: [15, 0], 2: [27, -27], 3: [27, 27], 4: [31, 0], 5: [43, 0] }; // [from the middle, degrees off the branch]

export const NODES = Object.entries(SEAMS).map(([id, [name, jp, cost, text]]) => {
  const b = BRANCHES.find(x => x.id === id[0]),
    [r, off] = b ? SPOT[id[1]] : [0, 0],
    t = (((b?.at || 0) + off) * Math.PI) / 180;
  return { id, branch: b ? b.id : null, name, jp, cost, text, x: 50 + r * Math.cos(t), y: 50 + r * Math.sin(t) };
});
export const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
export const LINKS = [
  ...BRANCHES.flatMap(({ id }) => ['12', '13', '24', '34', '45'].map(([p, q]) => [id + p, id + q])),
  ...[
    ['a3', 'e2'],
    ['e3', 'l2'],
    ['l3', 'h2'],
    ['h3', 'a2'],
  ],
  ...BRANCHES.map(({ id }) => [id + 1, 'z']),
];

const known = id => Object.hasOwn(NODE, id),
  sum = (list, f) => list.reduce((a, x) => a + f(x), 0),
  KEY = /^[\w:.-]{1,48}$/;
/** May this seam be filled, with these filled already? */
function open(got, id) {
  if (id === 'z') return BRANCHES.every(b => got.includes(b.id + 5));
  if (id[1] === '1') return true;
  if (id[1] === '5') return got.includes(id[0] + 4);
  return LINKS.some(([p, q]) => (p === id && got.includes(q)) || (q === id && got.includes(p)));
}
const gotOf = state => state.kintsugi?.got || [];
/** Scars earned, spent and left */
export const total = state => (state.kintsugi ? sum(Object.values(state.kintsugi.from), n => n) + state.kintsugi.road : 0);
export const spent = state => sum(gotOf(state), id => NODE[id].cost);
export const left = state => total(state) - spent(state);
export const has = (state, id) => gotOf(state).includes(id);
export const isOpen = (state, id) => known(id) && open(gotOf(state), id);
/** Is every seam of a branch filled? */
export const whole = (state, branch) => NODES.every(n => n.branch !== branch || has(state, n.id));
export function fill(state, id) {
  if (!known(id)) return { ok: false, why: 'No such seam' };
  if (has(state, id)) return { ok: false, why: 'Already filled' };
  if (!isOpen(state, id)) return { ok: false, why: id === 'z' ? 'Fill all four branches first' : 'Fill a seam next to it first' };
  const short = NODE[id].cost - left(state);
  if (short > 0) return { ok: false, why: `${short} more ${short === 1 ? 'scar' : 'scars'} needed` };
  state.kintsugi.got.push(id);
  return { ok: true };
}
/** For js/harm.js `kin`: everything the filled seams do, or null */
export function effects(state) {
  const got = gotOf(state);
  if (!got.length) return null;
  const kin = Object.assign({}, ...got.map(id => SEAMS[id][4]));
  if (got.includes('z')) {
    kin.again = 2;
    kin.wind = 2;
  }
  const gold = got.includes('z') ? 1 : GOLD[BRANCHES.filter(b => whole(state, b.id)).length];
  if (gold && !state.kintsugi.plain) kin.gold = gold;
  return kin;
}
/** The gold on the car, on or off. True when it is on */
export function toggleGold(state) {
  const k = state.kintsugi;
  if (!k) return false;
  if (k.plain) delete k.plain;
  else k.plain = 1;
  return !k.plain;
}

/** What a car brought home like this is worth: 0 to 3. A wreck did not come home */
export function scarsOf(harm) {
  const n = health(harm);
  return !harm || harm.out || n >= 0.8 ? 0 : n >= 0.55 ? 1 : n >= 0.3 ? 2 : 3;
}
const book = state => (state.kintsugi ||= { got: [], from: {}, road: 0 });
/** An event, a round of a cup or a battle: each keeps its best, so that no short event can be driven into a wall for ever. Returns what is new */
export function earn(state, key, harm) {
  const n = scarsOf(harm),
    was = (Object.hasOwn(state.kintsugi?.from || {}, key) && state.kintsugi.from[key]) || 0;
  if (n <= was || !KEY.test(key)) return 0;
  book(state).from[key] = n;
  return n - was;
}
/** The police shaken off in free roam: every time, two at most */
export function onRoad(state, harm) {
  const n = Math.min(2, scarsOf(harm));
  if (n) book(state).road += n;
  return n;
}
/** The saved field made safe, or null */
export function clean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = { got: [], from: {}, road: Number.isSafeInteger(raw.road) && raw.road > 0 ? raw.road : 0 };
  if (raw.from && typeof raw.from === 'object')
    for (const [key, n] of Object.entries(raw.from)) if (KEY.test(key) && Number.isInteger(n) && n > 0) out.from[key] = Math.min(3, n);
  let purse = total({ kintsugi: out });
  if (!purse) return null;
  // in the order they were filled: what could not have been reached or paid for then goes
  for (const id of Array.isArray(raw.got) ? raw.got : [])
    if (typeof id === 'string' && known(id) && !out.got.includes(id) && open(out.got, id) && NODE[id].cost <= purse) {
      purse -= NODE[id].cost;
      out.got.push(id);
    }
  if (raw.plain === 1) out.plain = 1;
  return out;
}
