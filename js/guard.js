// Tougher parts for your own car: they let less of a blow through to what lies behind them (js/harm.js `guard`), and they weigh something.
// And gear to carry (車載装備): it stops no blow, it makes a damaged car easier to live with (js/harm.js `gear`), each against one kind of trouble.
// Both change nothing of a car's class, its class only knows parts that make it faster. Pure data and rules, runs in Node (tools/bays.mjs).
// Some cars are armoured as they come (the six of js/cars/armour.js): `armour` in their record, which bought parts add to.
// Saved on the car as `guard`: { cage: { own: 2, on: 1 } }, only once one has been bought.
import { recordOf } from './carlist.js';
import { PARTS } from './harm.js';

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
  dampers: {
    name: 'Rally dampers',
    jp: 'ラリーダンパー',
    levels: ['None', 'Long travel', 'Twin tube, braced'],
    kg: [0, 10, 18],
    rate: [0, 0.03, 0.06],
    keeps: { damper: [1, 0.6, 0.35], ...Object.fromEntries(['fl', 'fr', 'rl', 'rr'].map(k => [k, [1, 0.92, 0.84]])) },
    text: 'Built to be thrown at things. The suspension keeps its shape, and spares the wheels.',
    what: 'Suspension',
    main: 'damper',
  },
  cell: {
    name: 'Fuel cell',
    jp: '安全燃料タンク',
    levels: ['None', 'Steel cradle', 'Foam-filled cell'],
    kg: [0, 9, 16],
    rate: [0, 0.03, 0.06],
    keeps: { tank: [1, 0.5, 0.2], rear: [1, 0.92, 0.85] },
    text: 'A tank that folds before it tears. Fewer leaks, and less to burn.',
    what: 'Fuel tank',
    main: 'tank',
  },
  loom: {
    name: 'Sealed wiring',
    jp: '防水配線',
    levels: ['None', 'Sealed plugs', 'Race loom'],
    kg: [0, 2, 4],
    rate: [0, 0.02, 0.04],
    keeps: { wires: [1, 0.5, 0.22] },
    text: 'Every plug sealed and tied down. The engine and the lamps stay on after a hit.',
    what: 'Wiring',
    main: 'wires',
  },
  shafts: {
    name: 'Forged shafts',
    jp: '鍛造シャフト',
    levels: ['None', 'Forged', 'Forged, braced gearbox'],
    kg: [0, 8, 15],
    rate: [0, 0.03, 0.06],
    keeps: { shaft: [1, 0.6, 0.35], gearbox: [1, 0.72, 0.48] },
    text: 'They bend later. The gearbox is held at both ends.',
    what: 'Driveline',
    main: 'shaft',
  },
  lines: {
    name: 'Braided lines',
    jp: 'ステンメッシュホース',
    levels: ['None', 'Braided brake lines', 'Lines and strong tie rods'],
    kg: [0, 3, 6],
    rate: [0, 0.02, 0.04],
    keeps: { brakes: [1, 0.65, 0.4], steering: [1, 0.85, 0.62] },
    text: 'Steel round the brake hoses, and rods that do not bend. It stops and steers for longer.',
    what: 'Brakes',
    main: 'brakes',
  },
  // ---- gear. helps: what it gives js/harm.js at each level; says: the same in words
  kit: {
    name: 'Repair kit',
    jp: '応急キット',
    levels: ['None', 'One kit', 'Two kits'],
    kg: [0, 6, 11],
    rate: [0, 0.04, 0.08],
    helps: [null, { kits: 1 }, { kits: 2 }],
    says: ['', 'One repair', 'Two repairs'],
    text: 'Patches the worst working part while you drive, down to 30% damage. Full again for every event, every chase and at the garage.',
    main: 'kit',
  },
  ducts: {
    name: 'Brake ducts',
    jp: 'ブレーキダクト',
    levels: ['None', 'Air hoses', 'Hoses and water spray'],
    kg: [0, 3, 7],
    rate: [0, 0.02, 0.04],
    helps: [null, { fade: 0.65, air: 1.6 }, { fade: 0.4, air: 2.5 }],
    says: ['', 'Hot brakes a third slower', 'Hot brakes 60% slower'],
    text: 'Cold air for damaged brakes. They take longer to get hot, and cool down faster.',
    main: 'brakes',
  },
  reserve: {
    name: 'Reserve tanks',
    jp: '予備タンク',
    levels: ['None', 'Water', 'Water and oil'],
    kg: [0, 6, 11],
    rate: [0, 0.03, 0.06],
    helps: [null, { heat: 0.6, oil: 0.6 }, { heat: 0.35, oil: 0.25 }],
    says: ['', 'Heats up 40% slower', 'Heats up 65% slower'],
    text: 'They refill what leaks out. A holed radiator and an oil leak give you far longer.',
    main: 'cooler',
  },
  ecu: {
    name: 'Backup computer',
    jp: '予備ECU',
    levels: ['None', 'Limp map', 'Second computer'],
    kg: [0, 1, 2],
    rate: [0, 0.03, 0.06],
    helps: [null, { miss: 0.6 }, { miss: 0.3, top: true }],
    says: ['', 'Cuts out 40% less', 'Cuts out 70% less, keeps top gear'],
    text: 'Takes over when something fails. The engine, the gears and the lamps drop out less often.',
    main: 'engine',
  },
  air: {
    name: 'Tyre inflator',
    jp: '車載コンプレッサー',
    levels: ['None', 'Small pump', 'Pump and sealant'],
    kg: [0, 5, 8],
    rate: [0, 0.025, 0.05],
    helps: [null, { flat: 0.35, rim: 0.85 }, { flat: 0, rim: 0.65 }],
    says: ['', 'Goes flat 65% slower', 'Never goes flat, drags a third less'],
    text: 'Keeps air in a tyre with a hole. A bad wheel holds you back less.',
    main: 'fl',
  },
  chassis: {
    name: 'Chassis control',
    jp: '車体制御',
    levels: ['None', 'Steering damper', 'Active chassis'],
    kg: [0, 4, 9],
    rate: [0, 0.035, 0.07],
    helps: [null, { play: 0.6, float: 0.7 }, { play: 0.35, float: 0.4 }],
    says: ['', 'Shakes and pulls 40% less', 'Shakes and pulls 65% less'],
    text: 'Holds a bent car straight. Less play in the wheel, less shaking, and it floats less in bends.',
    main: 'steering',
  },
  feed: {
    name: 'Fuel cut-off',
    jp: '燃料カット弁',
    levels: ['None', 'Cut-off valve', 'Valve and swirl pot'],
    kg: [0, 2, 5],
    rate: [0, 0.02, 0.04],
    helps: [null, { dry: 0.5, valve: 0.5 }, { dry: 0, valve: 0.2 }],
    says: ['', 'Fires last half as long', 'Fires out in 5 s, never runs dry'],
    text: 'Shuts a leaking tank off from the engine. Fires die sooner, and hard corners no longer starve the engine.',
    main: 'tank',
  },
};
export const GUARD_IDS = Object.keys(GUARDS);
/** The same in two lists, as the screen shows them */
export const TOUGH_IDS = GUARD_IDS.filter(id => GUARDS[id].keeps),
  GEAR_IDS = GUARD_IDS.filter(id => GUARDS[id].helps);
const LEAST = 1000000; // a cheap car's parts cost as much as this one's
const level = n => (Number.isInteger(n) && n > 0 ? Math.min(2, n) : 0);

/** What level n (1 or 2) costs for a car of this price */
export const priceOf = (id, n, price) => Math.round((GUARDS[id].rate[n] * Math.max(price || 0, LEAST)) / 1000) * 1000;
/** Bought and fitted level of one part on a car of the save */
export const owned = (car, id) => car?.guard?.[id]?.own || 0;
export const fitted = (car, id) => car?.guard?.[id]?.on || 0;
export const weight = car => GUARD_IDS.reduce((a, id) => a + GUARDS[id].kg[fitted(car, id)], 0);
/**
 * How a car is armoured as it comes, or null (most are not). all: share of a blow that reaches any part; keeps: { part: share of that };
 * skin: m/s more that do nothing; most: the hardest single blow, as a share of anybody else's; nose, side, tail: share of a blow landing
 * there; ram: how much harder it hits others; job: what it is for, in two words
 */
export const armourOf = id => recordOf(id)?.armour || null;
/** How much harder this car hits whoever it drives into: 1 for an ordinary one */
export const ramOf = id => armourOf(id)?.ram ?? 1;
/** The words at the dealer and in the garage, or '' for an ordinary car */
export function armourSays(id) {
  const a = armourOf(id);
  if (!a) return '';
  const less = Math.round((1 - a.all) * 100),
    where = [a.nose && ['nose', a.nose], a.side && ['sides', a.side], a.tail && ['tail', a.tail]].filter(Boolean),
    most = where.length ? Math.round((1 - a.all * where[0][1]) * 100) : 0;
  return [
    `${a.job}. Takes ${less}% less damage`,
    where.length ? `${most}% less on the ${where.map(w => w[0]).join(' and ')}` : null,
    a.most < 0.4 ? 'the worst crashes are cut to a third' : null,
    a.ram > 1.2 ? `hits ${a.ram}x as hard` : null,
  ]
    .filter(Boolean)
    .join(', ');
}
/** For js/harm.js: { part: share of a blow that gets through }, or null with nothing fitted. id: which car it is, for its own armour */
export function shares(car, id) {
  let out = null;
  const a = armourOf(id);
  if (a) out = Object.fromEntries(PARTS.map(p => [p, a.all * (a.keeps?.[p] ?? 1)]));
  for (const id of TOUGH_IDS) {
    const n = fitted(car, id);
    if (n)
      for (const [p, k] of Object.entries(GUARDS[id].keeps)) {
        out ||= {};
        out[p] = (out[p] ?? 1) * k[n]; // two may protect the same part
      }
  }
  return out;
}
/** For js/harm.js `gear`: everything on board that helps a damaged car, or null */
export function gear(car) {
  const on = GEAR_IDS.filter(id => fitted(car, id));
  return on.length ? Object.assign({}, ...on.map(id => GUARDS[id].helps[fitted(car, id)])) : null;
}
/** Everything bought for this car, in yen */
export const value = (car, price) =>
  GUARD_IDS.reduce((a, id) => a + [1, 2].reduce((b, n) => b + (owned(car, id) >= n ? priceOf(id, n, price) : 0), 0), 0);
/** The words under a level: what it does and what it weighs */
export const facts = (id, n) =>
  n
    ? GUARDS[id].helps
      ? `${GUARDS[id].says[n]}, +${GUARDS[id].kg[n]} kg`
      : `${GUARDS[id].what} takes ${Math.round((1 - GUARDS[id].keeps[GUARDS[id].main][n]) * 100)}% less, +${GUARDS[id].kg[n]} kg`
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
