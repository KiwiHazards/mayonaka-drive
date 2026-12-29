// Class X: prototype tokens, the parts and the engine swaps they pay for. Data and rules only, no DOM and no three.js.
// How many tokens there are to spend is never stored: it is what has been earned (read from the save itself, so nothing can pay
// twice and an older save has its share) less what has been spent (state.proto.spent).
import { DONE, FINDS, modelOf } from './finds.js';
import { MOD_IDS } from './myths.js';
import { registerSwaps } from './lot.js';

export const BOSSES = ['boss1', 'boss2', 'boss3', 'boss4', 'final'];
/** The level of a prototype part, and its price as a share of the car's */
export const X = 4,
  X_RATE = 0.15;
/** Getting away at this heat in free roam is worth a token, once a night */
export const RUN_HEAT = 5;
const MOST = 999;

// ---------------------------------------------------------------- engine swaps
// What the swap changes in the car's row of CAR_STATS; every part goes on top as before. Rated as if the car had been built this way.
const swap = (name, jp, price, desc, stats) => ({ name, jp, price, desc, stats });
export const SWAPS = {
  momo: swap(
    'Lunchbox rotary',
    '弁当箱ロータリー',
    4200000,
    'A small twin rotary where the back seat was. It drives the rear wheels now.',
    {
      kw: 145,
      kg: 705,
      grip: 1.24,
      drive: 'rwd',
      top: 272,
      aero: 0.35,
      brake: 1.25,
      steer: 1.12,
      slide: 0.35,
      turbo: 0.3,
      redline: 9500,
      speeds: 6,
      voice: 'rotary',
    },
  ),
  tsubame: swap('Swallowtail six', '燕尾の直六', 4800000, 'A straight six out of a racing saloon. The nose had to grow by a hand.', {
    kw: 172,
    kg: 985,
    grip: 1.24,
    top: 276,
    aero: 0.35,
    brake: 1.25,
    slide: 0.65,
    turbo: 0.2,
    redline: 8200,
    speeds: 6,
    voice: 'six',
  }),
  royale: swap('Last train V8', '終電V8', 5600000, 'Eight big cylinders that were meant for a night express coach.', {
    kw: 305,
    kg: 1440,
    grip: 1.18,
    top: 276,
    aero: 0.35,
    brake: 1.28,
    steer: 0.98,
    turbo: 0.1,
    redline: 7200,
    speeds: 6,
    voice: 'vee',
  }),
  kagero: swap('Heat haze twin six', '陽炎ツインシックス', 6000000, 'The six from a Raiden works car, with two turbos and no patience.', {
    kw: 236,
    kg: 1225,
    grip: 1.2,
    top: 280,
    aero: 0.4,
    brake: 1.27,
    slide: 0.85,
    turbo: 0.6,
    redline: 8000,
    speeds: 6,
    voice: 'six',
  }),
  suisei: swap('Comet four rotor', '彗星4ローター', 8400000, 'Two rotors were a good start. This one has four, and it sings.', {
    kw: 262,
    kg: 1270,
    grip: 1.27,
    top: 290,
    aero: 0.6,
    brake: 1.33,
    redline: 10000,
    voice: 'rotary',
  }),
  raiden: swap('Thunder drum V8', '雷太鼓V8', 10500000, 'A long distance racing engine, never meant to idle at a traffic light.', {
    kw: 305,
    kg: 1445,
    grip: 1.33,
    top: 297,
    brake: 1.4,
    redline: 8600,
    voice: 'vee',
  }),
  gekko: swap('Full moon V12', '満月V12', 16500000, 'Aoyama built three of these for a car that was cancelled. This is the third.', {
    kw: 372,
    kg: 1235,
    grip: 1.44,
    top: 332,
    brake: 1.48,
    redline: 9600,
    voice: 'vee',
  }),
};
registerSwaps(SWAPS, swap); // those of the second-hand lot, not listed with the seven
export const swapOf = id => SWAPS[modelOf(id)] || null;
const rows = {};
/** The car's row with the swapped engine in it */
export const swapped = (id, row) => (rows[id] ||= { ...row, ...SWAPS[modelOf(id)]?.stats });

// ---------------------------------------------------------------- tokens
const whole = v => (Number.isFinite(+v) && +v > 0 ? Math.min(MOST, Math.floor(+v)) : 0);
/** Prototype parts, swaps and extreme modifications (js/myths.js) among the parts of a car, fitted or kept: a token each */
export const tokensIn = (parts, ids) => ids.filter(p => parts[p] >= X).length + (parts.swap ? 1 : 0) + MOD_IDS.filter(p => parts[p]).length;
/** Where tokens come from, and how many each has given: [{ name, have, of }] (of: 0 for no end) */
export const sources = s => [
  { name: 'Chapter bosses beaten', have: BOSSES.filter(id => s.done[id]).length, of: BOSSES.length },
  { name: 'Barn finds fully restored', have: FINDS.filter(f => s.finds?.at[f.id] === DONE).length, of: FINDS.length },
  { name: `Police shaken off at heat ${RUN_HEAT}, once a night`, have: s.proto?.runs || 0, of: 0 },
];
export const tokens = s => Math.max(0, sources(s).reduce((a, x) => a + x.have, 0) - (s.proto?.spent || 0));
/** n below 0 gives tokens back */
export function spend(s, n = 1) {
  const p = (s.proto ||= {});
  p.spent = Math.max(0, (p.spent || 0) + n);
  if (!p.spent) delete p.spent;
  if (!Object.keys(p).length) delete s.proto;
}
/** Got away in free roam. day: the date as YYYY-MM-DD, no: its number (nightly.js). Says whether it was worth a token.
 *  A clock put forward and back again pays nothing by itself: the date is only taken over */
export function outrun(s, heat, day, no) {
  if (heat < RUN_HEAT || !Number.isFinite(no(day))) return false;
  const last = s.proto?.night;
  if (last === day) return false;
  const p = (s.proto ||= {});
  p.night = day;
  if (last && no(last) > no(day)) return false;
  p.runs = whole((p.runs || 0) + 1);
  return true;
}
/** The saved field, made safe, or null for none. held: tokens that sit in the cars of this save: they have been spent, whatever it says */
export function cleanProto(raw, held, isDay) {
  const d = raw && typeof raw === 'object' ? raw : {},
    out = {},
    spent = Math.max(whole(d.spent), held),
    runs = whole(d.runs);
  if (spent) out.spent = spent;
  if (runs) out.runs = runs;
  if (isDay(d.night)) out.night = d.night;
  if (d.seen === 1) out.seen = 1; // class X has been reached and said so: its events stay open
  return Object.keys(out).length ? out : null;
}
