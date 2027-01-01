// Selling a car: what it is worth to the dealer, which may go, and the record a sold one leaves behind. Data and rules only, no DOM
// and no three.js (tools/sell.mjs). The money and the car move in Career.sellCar (js/career.js).
// Saved as state.sold, and only once something has been sold: {carId: {tale?}}. The last sale of each car is the one kept.
import { STEPS, findOf, stepCost } from './finds.js';
import * as history from './history.js';

export const SHARE = 0.6;

/**
 * What the dealer gives. value(id, parts): career.carValue. owned: every part level that goes with the car.
 * A found car is worth what has gone into it: the restoring, as js/finds.js prices its steps, and parts it did not come with.
 * more: your rise betters the share (js/perks.js `resale`), 15% at most: 0.69 of what the car cost, so that buying to sell never pays.
 */
export function salePrice(id, owned, stats, value, more = 0) {
  const f = findOf(id);
  const worth = f
    ? STEPS.reduce((a, _, k) => a + stepCost(stats[f.model].price, k), 0) + Math.max(0, value(id, owned) - value(id, f.parts))
    : value(id, owned);
  return Math.round((worth * SHARE * (1 + more)) / 1000) * 1000;
}

/** May this car be sold? {ok} or {ok: false, why}. A car of the three nobody sells never is */
export function canSell(state, id, stats) {
  const no = why => ({ ok: false, why });
  if (!state.cars[id]) return no('You do not own it');
  if (stats[id].myth) return no('Nobody sells one of these');
  if (state.current === id) return no('You are in it');
  if (Object.keys(state.cars).length < 2) return no('Your only car stays with you');
  if (state.slip?.stake?.mine === id) return no('It is on a pink slip');
  if (state.slip?.prize?.car === id) return no('A pink slip is waiting on it');
  if (state.cup?.car === id) return no('It is entered in a cup');
  return { ok: true };
}

/** The saved field made safe, or null. A car that cannot be sold has no place in it. Never throws */
export function cleanSold(raw, stats) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const [id, x] of Object.entries(raw)) {
    if (!Object.hasOwn(stats, id) || stats[id].myth) continue; // found cars have rows there too
    const tale = history.clean(x?.tale);
    out[id] = tale ? { tale } : {};
  }
  return Object.keys(out).length ? out : null;
}

/** Sold, and not bought again since: how the car book and the notes mark it */
export const gone = (state, id) => !!state.sold?.[id] && !state.cars[id];
