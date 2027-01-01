// Class X: prototype tokens, the parts and the engine swaps they pay for. Data and rules only, no DOM and no three.js.
// How many tokens there are to spend is never stored: it is what has been earned (read from the save itself, so nothing can pay
// twice and an older save has its share) less what has been spent (state.proto.spent).
import { DONE, FINDS, modelOf } from './finds.js';
import { MOD_IDS } from './myths.js';
import { firstSwaps, registerSwaps } from './lot.js';

export const BOSSES = ['boss1', 'boss2', 'boss3', 'boss4', 'final'];
/** The level of a prototype part, and its price as a share of the car's */
export const X = 4,
  X_RATE = 0.15;
/** Getting away at this heat in free roam is worth a token, once a night */
export const RUN_HEAT = 5;
const MOST = 999;

// ---------------------------------------------------------------- engine swaps
// What the swap changes in the car's row of CAR_STATS; every part goes on top as before. Rated as if the car had been built this way.
export const SWAPS = firstSwaps(); // each car's is in its own file (js/cars)
registerSwaps(SWAPS); // those of the later cars, not listed with the seven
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
  // bought at the fan club and won on the prize wheel: named only once there is one
  ...(s.proto?.bought ? [{ name: 'Bought at the fan club', have: s.proto.bought, of: 0 }] : []),
  ...(s.proto?.won ? [{ name: 'Won with prize tickets', have: s.proto.won, of: 0 }] : []),
];
/** Tokens that came another way. how: 'bought' or 'won' */
export function gain(s, how, n = 1) {
  const p = (s.proto ||= {});
  p[how] = whole((p[how] || 0) + n);
}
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
    runs = whole(d.runs),
    bought = whole(d.bought),
    won = whole(d.won);
  if (spent) out.spent = spent;
  if (runs) out.runs = runs;
  if (bought) out.bought = bought;
  if (won) out.won = won;
  if (isDay(d.night)) out.night = d.night;
  if (d.seen === 1) out.seen = 1; // class X has been reached and said so: its events stay open
  return Object.keys(out).length ? out : null;
}
