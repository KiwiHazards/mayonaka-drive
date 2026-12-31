// Tougher parts for your own car: they let less of a blow through to what lies behind them (js/harm.js `guard`), and they weigh something.
// They change nothing of a car's class, its class only knows parts that make it faster. Pure data and rules, runs in Node (tools/guard.mjs).
// Saved on the car as `guard`: { cage: { own: 2, on: 1 } }, only once one has been bought.
export const GUARDS = {
  cage: {
    name: 'Roll cage',
    jp: 'ロールケージ',
    levels: ['None', 'Bolt-in cage', 'Welded cage'],
    kg: [0, 28, 52],
    rate: [0, 0.035, 0.07],
    keeps: { frame: [1, 0.72, 0.5], left: [1, 0.8, 0.62], right: [1, 0.8, 0.62], steering: [1, 0.85, 0.7] },
    text: 'Bars behind the panels. The frame and the sides take less.',
    what: 'Frame',
    main: 'frame',
  },
  runflat: {
    name: 'Run-flat tyres',
    jp: 'ランフラット',
    levels: ['None', 'Stiff side walls', 'Solid inner rings'],
    kg: [0, 14, 26],
    rate: [0, 0.025, 0.05],
    keeps: Object.fromEntries(['fl', 'fr', 'rl', 'rr'].map(k => [k, [1, 0.68, 0.42]])),
    text: 'They hold their shape with a hole in them. Kerbs, walls and spikes do less to the wheels.',
    what: 'Wheels',
    main: 'fl',
  },
  cooler: {
    name: 'Strong radiator',
    jp: '強化ラジエーター',
    levels: ['None', 'Steel guard', 'Race radiator and bar'],
    kg: [0, 12, 22],
    rate: [0, 0.03, 0.06],
    keeps: { cooler: [1, 0.6, 0.3], engine: [1, 0.84, 0.7], front: [1, 0.85, 0.7] },
    text: 'A bar behind the bumper. The radiator holds longer, and the engine behind it too.',
    what: 'Radiator',
    main: 'cooler',
  },
};
export const GUARD_IDS = Object.keys(GUARDS);
const LEAST = 1000000; // a cheap car's parts cost as much as this one's
const level = n => (Number.isInteger(n) && n > 0 ? Math.min(2, n) : 0);

/** What level n (1 or 2) costs for a car of this price */
export const priceOf = (id, n, price) => Math.round((GUARDS[id].rate[n] * Math.max(price || 0, LEAST)) / 1000) * 1000;
/** Bought and fitted level of one part on a car of the save */
export const owned = (car, id) => car?.guard?.[id]?.own || 0;
export const fitted = (car, id) => car?.guard?.[id]?.on || 0;
export const weight = car => GUARD_IDS.reduce((a, id) => a + GUARDS[id].kg[fitted(car, id)], 0);
/** For js/harm.js: { part: share of a blow that gets through }, or null with nothing fitted */
export function shares(car) {
  let out = null;
  for (const id of GUARD_IDS) {
    const n = fitted(car, id);
    if (n) for (const [p, k] of Object.entries(GUARDS[id].keeps)) (out ||= {})[p] = k[n];
  }
  return out;
}
/** Everything bought for this car, in yen */
export const value = (car, price) =>
  GUARD_IDS.reduce((a, id) => a + [1, 2].reduce((b, n) => b + (owned(car, id) >= n ? priceOf(id, n, price) : 0), 0), 0);
/** The words under a level: what it does and what it weighs */
export const facts = (id, n) =>
  n
    ? `${GUARDS[id].what} takes ${Math.round((1 - GUARDS[id].keeps[GUARDS[id].main][n]) * 100)}% less, +${GUARDS[id].kg[n]} kg`
    : 'Nothing extra to carry';
/** The saved field made safe, or null */
export function cleanGuard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  let out = null;
  for (const id of GUARD_IDS) {
    const x = Object.hasOwn(raw, id) ? raw[id] : null,
      own = level(x?.own);
    if (own) (out ||= {})[id] = { own, on: Math.min(own, level(x.on)) };
  }
  return out;
}
