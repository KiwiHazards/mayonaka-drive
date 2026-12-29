// The cars beyond the first seven, as the rest of the game asks for them: the second-hand lot (中古車) of task 46 and every car
// that came after. Each is a record in its own file (js/cars, read by js/carlist.js); this file keeps the names older code knows.
// Data and rules only, no DOM and no three.js. CAR_IDS and every list of the seven stay lists of seven: name the others with
// LOT_IDS where they belong too.
import { EXTRA_IDS, FIRST_IDS, RECORDS, aside, fromOf, recordOf, rows } from './carlist.js';

const later = (key, pick = v => v) => {
  const all = rows(key, pick);
  return Object.fromEntries(EXTRA_IDS.filter(id => id in all).map(id => [id, all[id]]));
};
/** Every car that can be bought beside the seven, whichever part of the dealer's list it stands in */
export const LOT_IDS = EXTRA_IDS;
export const isLot = id => EXTRA_IDS.includes(id);
/** Bought second-hand: it has a past before you (js/history.js) */
export const isUsed = id => recordOf(id)?.group === 'used';
/** The chapter from which each stands at the dealer's */
export const LOT_FROM = Object.fromEntries(EXTRA_IDS.map(id => [id, fromOf(id)]));
/** What the dealer has to say about each */
export const LOT_SAYS = rows('says');

const first = (key, pick = v => v) => {
  const all = rows(key, pick);
  return Object.fromEntries(FIRST_IDS.filter(id => id in all).map(id => [id, all[id]]));
};
/** The seven's rows of CAR_STATS, SWAPS and the car book, to be listed */
export const firstStats = () => first('stats'),
  firstSwaps = () => first('swap'),
  firstPages = g => first('book', b => b.map(([kind, need]) => g(kind, need)));
/** The others' rows, which no loop over the table will meet */
export const registerLot = table => aside(table, later('stats'));
/** Engine swaps, as in js/proto.js */
export const registerSwaps = table => aside(table, later('swap'));
/** Pages in the car book (js/carbook.js). The title there still asks for the seven only */
export const registerPages = (table, g) =>
  aside(
    table,
    later('book', b => b.map(([kind, need]) => g(kind, need))),
  );

/** Their events, put at the end of EVENTS. only: the one model that may enter. fleet: everybody else drives this model too.
 *  o: the helpers of js/career.js */
export const lotEvents = o => RECORDS.flatMap(r => (r.events ? r.events(o) : []));
