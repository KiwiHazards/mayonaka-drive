// Your rise: driver level and skills, the city's crews, your own crew, car mastery, your own garage, your name and another night.
// Pure (Node too). Each part is a file of its own with the same few exports, all of them optional but `clean`:
//   clean(raw, state)  its part of the save made safe, or null while there is nothing in it. Must keep everything it wrote itself
//   perks(state)       {effect: value}, see js/perks.js
//   paints(state)      numbers of the prize paints it has given (PRIZE_PAINTS)
// Saved as state.rise = { skills, turf, crew, mastery, home, rep, again }, each only once there is something in it.
import { sum } from './perks.js';
import * as skills from './skills.js';
import * as turf from './turf.js';
import * as crew from './crew.js';
import * as mastery from './mastery.js';
import * as home from './home.js';
import * as rep from './rep.js';
import * as again from './again.js';

export const PARTS = { skills, turf, crew, mastery, home, rep, again };
/** Paints nobody sells (js/fleet.js PAINTS) and whose they are */
export const PRIZE_PAINTS = { 15: 'mastery', 16: 'turf', 17: 'again', 18: 'rep' };
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/** From a save, or null. state: what has been read so far, for parts that ask what is owned */
export function cleanRise(raw, state) {
  if (!isObj(raw)) return null;
  const out = {};
  for (const id of Object.keys(raw)) {
    if (!Object.hasOwn(PARTS, id)) continue;
    let v = null;
    try {
      v = PARTS[id].clean(raw[id], state);
    } catch {}
    if (v) out[id] = v;
  }
  return Object.keys(out).length ? out : null;
}
/** One part of the save, made when first written to: `part(state, 'crew', { ids: [] })`. Without `fresh` it may be undefined */
export const part = (state, id, fresh) => (fresh ? ((state.rise ||= {})[id] ||= fresh) : state.rise?.[id]);

/** Everything together, within the limits of js/perks.js */
export const perksOf = state => sum(Object.values(PARTS).map(p => p.perks?.(state)));
export const perkOf = (state, id) => perksOf(state)[id] || 0;
export const paintsOf = state => Object.values(PARTS).flatMap(p => p.paints?.(state) || []);
export const isPrizePaint = n => Object.hasOwn(PRIZE_PAINTS, n);
