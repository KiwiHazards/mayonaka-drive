// Quick upgrades: which parts to buy next, for the garage's Tune screen. Pure (Node too): it only reads the career, and `fit` pays through
// the same buyPart as everything else. What counts is the rating on the badge for the money. Prototype parts take a token, so they are
// never in a bundle, and only recommended once money alone buys nothing more.
import { CLASSES, PARTS, PART_IDS, PART_LEVELS, TOP_LEVEL, X_LEVEL, CAR_STATS, strength } from './career.js';

const base = (career, id) => career.state.cars[id].parts,
  raw = (career, id, parts) => strength(id, parts, career.mods(id));

/** What it costs to own level n of a part, from what is owned now. Levels up to 3 only: those take no token */
function priceTo(career, id, p, n) {
  let sum = 0;
  for (let k = career.ownedLevel(id, p) + 1; k <= n; k++) sum += career.partPrice(id, p, k);
  return sum;
}
/** A set of levels as the screen wants it: what changes, what it costs, the rating afterwards */
function plan(career, id, kind, target) {
  const parts = { ...base(career, id) },
    changes = [];
  let cost = 0,
    bought = 0,
    token = false;
  for (const p of PART_IDS) {
    const from = career.level(id, p),
      to = target[p] ?? from,
      own = career.ownedLevel(id, p);
    if (to === from) continue;
    const price = priceTo(career, id, p, to);
    changes.push({ part: p, name: PARTS[p].name, from, to, price, label: PART_LEVELS[p][to] });
    parts[p] = to;
    cost += price;
    bought += Math.max(0, to - own);
    token ||= to === X_LEVEL && own < X_LEVEL;
  }
  return { kind, parts, changes, cost, bought, token, rating: career.ratingOf(id, parts) };
}
/**
 * Every set of parts worth having, cheapest first: no other set gives as much for less. What one part adds hardly depends on the
 * others, so they are put together one part after the other and the poor sets dropped on the way.
 */
function front(career, id, most) {
  const parts = base(career, id),
    now = raw(career, id, parts);
  let sets = [{ cost: 0, gain: 0, at: {} }];
  for (const p of PART_IDS) {
    const own = career.ownedLevel(id, p),
      ways = [];
    for (let n = own; n <= Math.max(own, TOP_LEVEL); n++) {
      ways.push({ n, cost: priceTo(career, id, p, n), gain: raw(career, id, { ...parts, [p]: n }) - now });
    }
    const all = [];
    for (const s of sets)
      for (const w of ways)
        if (s.cost + w.cost <= most) all.push({ cost: s.cost + w.cost, gain: s.gain + w.gain, at: { ...s.at, [p]: w.n } });
    all.sort((a, b) => a.cost - b.cost || b.gain - a.gain);
    sets = [];
    for (const s of all) if (!sets.length || s.gain > sets.at(-1).gain + 1e-9) sets.push(s);
  }
  return sets;
}
/** The one part to buy next: the most rating for its price among those there is money for, or among all if there is money for none */
function next(career, id) {
  const parts = base(career, id),
    now = raw(career, id, parts),
    all = PART_IDS.filter(p => career.partCost(id, p) != null && !career.partLack(id, p)).map(p => {
      const n = career.ownedLevel(id, p) + 1,
        cost = career.partCost(id, p);
      return { p, n, cost, worth: (raw(career, id, { ...parts, [p]: n }) - now) / cost };
    }),
    money = all.filter(x => x.n <= TOP_LEVEL),
    pool = money.length ? money : all,
    can = pool.filter(x => x.cost <= career.state.cash),
    best = (can.length ? can : pool).reduce((a, b) => (!a || b.worth > a.worth ? b : a), null);
  return best && plan(career, id, 'next', { [best.p]: best.n });
}
/**
 * What to offer for a car, in this order and only where there is something in it:
 * store: better parts taken off earlier, back on for nothing (then no single part: that comes first). next: the best single part. class: the cheapest way to the next class.
 * spend: the best that all the money there is buys.
 */
export function offers(career, id) {
  if (!career.owns(id) || CAR_STATS[id].myth) return [];
  const out = [],
    best = Object.fromEntries(PART_IDS.map(p => [p, career.ownedLevel(id, p)])),
    store = plan(career, id, 'store', best);
  if (store.changes.length) out.push(store);
  const one = store.changes.length ? null : next(career, id);
  if (one) out.push(one);
  const sets = front(career, id, Infinity),
    level = r => CLASSES.indexOf(r.class),
    want = level(store.rating) + 1;
  // the sets climb in price and in rating alike: halve the list until the first that gets there is found
  let a = 0,
    b = sets.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (level(career.ratingOf(id, { ...base(career, id), ...sets[m].at })) >= want) b = m;
    else a = m + 1;
  }
  const same = (x, y) => PART_IDS.every(p => (x.parts[p] || 0) === (y.parts[p] || 0)),
    add = x => x.cost && !out.some(y => same(x, y)) && out.push(x);
  if (a < sets.length) add(plan(career, id, 'class', sets[a].at));
  const spend = sets.filter(s => s.cost <= career.state.cash).at(-1);
  if (spend) add(plan(career, id, 'spend', spend.at));
  return out;
}
/** Does this set hold everything that money alone buys? */
export const complete = x => PART_IDS.every(p => (x.parts[p] || 0) >= TOP_LEVEL);

/** Buy and fit a set from `offers`. All of it or, without the money, none */
export function fit(career, id, x) {
  if (!career.owns(id)) return { ok: false, why: 'You do not own it' };
  const cost = x.changes.reduce((a, c) => a + priceTo(career, id, c.part, c.to), 0);
  if (cost > career.state.cash) return { ok: false, why: 'Not enough money' };
  for (const c of x.changes) {
    while (career.ownedLevel(id, c.part) < c.to) {
      const r = career.buyPart(id, c.part);
      if (!r.ok) return r;
    }
    const r = career.fitPart(id, c.part, c.to);
    if (!r.ok) return r;
  }
  return { ok: true };
}
