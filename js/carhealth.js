// How healthy and how tough a car is (車両診断), worked out from the game's own rules: nothing here is a number somebody made up. Health is
// what is left of it (js/harm.js). Toughness is a crash test: the same blows as on the road, on a whole car with everything that is fitted,
// beside a car as anybody else has it. Gear (js/guard.js) stops no blow, so it is counted apart. What the player's gold seams do is left out:
// they belong to the driver and not to the car. Also here: where the names round the drawing stand. Pure (Node too, tools/carhealth.mjs).
// The screen: js/carhealth-ui.js.
import { PARTS, whole, bruise, cool, health, settle } from './harm.js';
import { GUARDS, TOUGH_IDS, GEAR_IDS, shares, armourOf, fitted, owned } from './guard.js';
import { BODY, unpack } from './mechanic.js';

export const HARD = 12, // m/s straight into a wall, again and again: the count until a wreck
  TEST = 20, // m/s, once at each side of the car: how much less than usual it does
  SHIELDS = 5;
const PLACES = { nose: [[1, 0]], sides: [[0, 1]], tail: [[-1, 0]] },
  ROUND = [
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, 0],
  ],
  WHEELS = ['fl', 'fr', 'rl', 'rr'],
  WORK = PARTS.filter(p => !BODY.includes(p)),
  weight = p => (p === 'engine' || p === 'frame' ? 1.3 : BODY.includes(p) ? 0.35 : 1); // as `worst` in js/harm.js sees it

/** A whole car of this kind with what is bolted to it. id: null for anybody else's */
function fresh(car, id) {
  const h = whole();
  h.guard = shares(car, id);
  h.plate = id ? armourOf(id) : null;
  return h;
}
/** What one round of blows does to each part, all together */
function beaten(car, id) {
  const out = Object.fromEntries(PARTS.map(p => [p, 0]));
  for (const [f, r] of ROUND) {
    const h = bruise(fresh(car, id), TEST, f, r, 'any');
    for (const p of PARTS) out[p] += h[p];
  }
  return out;
}
/** Hard crashes at one place until the car is a wreck */
function crashes(car, id, [f, r]) {
  const h = fresh(car, id);
  let n = 1;
  while (!bruise(h, HARD, f, r, 'any').out && n < 999) (n++, cool(h, 1, 0));
  return n;
}
const sum = o => PARTS.reduce((a, p) => a + o[p] * weight(p), 0),
  count = (car, id) => Object.fromEntries(Object.entries(PLACES).map(([k, [at]]) => [k, crashes(car, id, at)])),
  STOCK = beaten(null, null);
export const STOCK_CRASHES = count(null, null);

/** How much less damage than an ordinary car, 0 to 1 */
const spared = got => Math.max(0, 1 - sum(got) / sum(STOCK));
const WORDS = ['Ordinary', 'Ordinary', 'Sturdy', 'Tough', 'Very tough', 'Like a tank'];
/**
 * car: as it is saved, id: which one. { less: 0 to 1, how much less damage than an ordinary car; shields: 1 to 5 in halves; word;
 * parts: { part: how much less it takes }; crashes: { nose, sides, tail } }
 */
export function toughness(car, id) {
  const got = beaten(car, id),
    less = spared(got),
    shields = Math.min(SHIELDS, Math.round((1 + less * SHIELDS) * 2) / 2);
  return {
    less,
    shields,
    word: WORDS[Math.floor(shields)],
    parts: Object.fromEntries(PARTS.map(p => [p, Math.max(0, 1 - got[p] / STOCK[p])])),
    crashes: count(car, id),
  };
}
/** The same car with one part at another level */
export const withLevel = (car, g, n) => ({ ...car, guard: { ...car?.guard, [g]: { own: Math.max(n, owned(car, g)), on: n } } });
/** The tougher part to buy next: the most for the money, or null when all of them are bought. price(g): of its next level */
export function bestNext(car, id, price) {
  const now = spared(beaten(car, id));
  let best = null,
    most = 0;
  for (const g of TOUGH_IDS) {
    const n = owned(car, g) + 1;
    if (n > 2) continue;
    const v = (spared(beaten(withLevel(car, g, n), id)) - now) / price(g);
    if (v > most) ((best = g), (most = v));
  }
  return best;
}

const STATE = [
  [0.96, 'As good as new', 0],
  [0.75, 'In good shape', 1],
  [0.5, 'Worn down', 2],
  [0.25, 'Badly hurt', 3],
  [-1, 'Nearly a wreck', 3],
];
/** { harm, left: 0 to 1 as the bars on the road show it, word, level: 0 to 3 as js/damageplan.js, worst: the part to see to first, or null } */
export function condition(car) {
  const harm = unpack(car?.harm, {}),
    left = health(harm);
  let worst = null,
    most = 0;
  for (const p of PARTS) if (harm[p] * weight(p) > most) ((worst = p), (most = harm[p] * weight(p)));
  let [, word, level] = STATE.find(([from]) => left >= from);
  // the bar only knows engine, frame and wheels: a car without brakes is not as good as new
  if (!level && WORK.some(p => harm[p] >= 0.04))
    [word, level] = WORK.some(p => harm[p] >= 0.35) ? ['Runs, with faults', 2] : ['In good shape', 1];
  else if (!level && worst) [word, level] = [harm[worst] >= 0.35 ? 'Runs well, looks battered' : 'Scratched', 1];
  return { harm: settle(harm), left, word, level, worst };
}

/** The tougher part that does most for this part of the car */
export const guardFor = part =>
  TOUGH_IDS.filter(g => GUARDS[g].keeps[part]).sort((a, b) => GUARDS[a].keeps[part][2] - GUARDS[b].keeps[part][2])[0];
/** Which troubles each piece of gear eases */
const EASES = {
  kit: WORK,
  ducts: ['brakes'],
  reserve: ['cooler', 'engine'],
  ecu: ['engine', 'gearbox', 'wires'],
  air: WHEELS,
  chassis: ['steering', 'damper', 'shaft'],
  feed: ['tank'],
};
/** The parts of the car that something of js/guard.js is about */
export const about = g => (GUARDS[g]?.keeps ? Object.keys(GUARDS[g].keeps) : EASES[g] || []);
/** The gear made for this part, the kit where there is no better, or null: nothing on board mends bodywork */
export const gearFor = part =>
  GEAR_IDS.find(g => g !== 'kit' && EASES[g][0] === part) ||
  GEAR_IDS.find(g => g !== 'kit' && EASES[g].includes(part)) ||
  (WORK.includes(part) ? 'kit' : null);
/** { fitted, of, kits } */
export const aboard = car => ({ fitted: GEAR_IDS.filter(g => fitted(car, g)).length, of: GEAR_IDS.length, kits: fitted(car, 'kit') });

// ---------------------------------------------------------------- the names round the drawing
const LEFT = ['front', 'cooler', 'fl', 'engine', 'gearbox', 'left', 'frame', 'damper', 'rl'];
/** Every point of a path of js/damageplan.js, piece by piece: a ring is its middle */
const pieces = d =>
  d
    .split('M')
    .slice(1)
    .map(s => {
      const ring = s.match(/^(\S+) (\S+?)a(\S+)/);
      if (ring) return [[+ring[1] + +ring[3], +ring[2]]];
      return s
        .replace('Z', '')
        .split('L')
        .map(p => p.split(' ').map(Number));
    });
/** How far the drawing reaches: [x, y, width, height] */
export function bounds(list) {
  const pts = list.flatMap(l => pieces(l.d).flat()),
    [xs, ys] = [0, 1].map(i => pts.map(p => p[i]));
  const x = Math.min(...xs),
    y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}
const middle = pts => [0, 1].map(i => (Math.min(...pts.map(p => p[i])) + Math.max(...pts.map(p => p[i]))) / 2);
/** Does the line from a to p cross the one from b to q? */
export function crosses(a, p, b, q) {
  const side = (o, d, e) => Math.sign((d[0] - o[0]) * (e[1] - o[1]) - (d[1] - o[1]) * (e[0] - o[0])),
    [P, Q] = [p, q].map(o => [o.x, o.y]);
  return side(a, P, b) !== side(a, P, Q) && side(b, Q, a) !== side(b, Q, P);
}
/** list: of `drawing`. { left: [{ part, x, y }], right }: where each name's line ends on the car, from front to back, so that no two cross */
export function callouts(list) {
  const out = { left: [], right: [] };
  for (const part of PARTS) {
    const d = list.find(l => l.part === part)?.d;
    if (!d) continue;
    const side = LEFT.includes(part) ? 'left' : 'right',
      sg = side === 'left' ? -1 : 1,
      all = pieces(d);
    let at;
    if (part === 'front' || part === 'rear') {
      const pts = all[0],
        ends = pts.map(p => p[1]),
        wide = Math.max(...pts.map(p => p[0]));
      at = [sg * wide * 0.45, part === 'front' ? Math.min(...ends) + 1.9 : Math.max(...ends) - 1.9];
    } else if (part === 'frame')
      at = all[0][3]; // the left rail, ahead of the rear axle
    else {
      // of four the one on the name's side: the front one of the brakes, the rear one of the springs
      const c = all.map(middle).sort((a, b) => sg * (b[0] - a[0]) || (part === 'damper' ? b[1] - a[1] : a[1] - b[1]));
      const near = c.filter(p => Math.abs(p[0] - c[0][0]) < 3).sort((a, b) => (part === 'damper' ? b[1] - a[1] : a[1] - b[1]));
      at = part === 'engine' ? middle(all[0]) : near[0];
    }
    out[side].push({ part, x: at[0], y: at[1] });
  }
  const [, top, , tall] = bounds(list);
  for (const s in out) {
    const l = out[s].sort((a, b) => a.y - b.y),
      sg = s === 'left' ? -1 : 1;
    // from front to back, and two whose lines would cross change places
    for (let again = 0; again < l.length; again++)
      for (let i = 1; i < l.length; i++) {
        const row = k => top + ((k + 0.5) / l.length) * tall;
        if (crosses([sg * tall * 0.34, row(i - 1)], l[i - 1], [sg * tall * 0.34, row(i)], l[i])) [l[i - 1], l[i]] = [l[i], l[i - 1]];
      }
  }
  return out;
}
