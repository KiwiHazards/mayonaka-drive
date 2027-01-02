// The cars that can be bought, as one record each (js/cars/<id>.js, listed in js/cars/index.js). The tables the game keeps by car
// (CAR_STATS, HULL, swaps, book pages, setup sheets, mirrors, where bought parts go) read their rows from here, so a new car is
// one file and one line. Data only, no DOM and no three.js: a record's body and cabin are functions that js/fleet.js and
// js/interiors.js call with their tools, the first time that car is shown.
import * as files from './cars/index.js';

/** Every record, in the order of their numbers */
export const RECORDS = Object.values(files).sort((a, b) => a.no - b.no);
const BY = Object.fromEntries(RECORDS.map(r => [r.id, r]));
/** The record of a car, or null: found cars, the three nobody sells and traffic have none */
export const recordOf = id => (Object.hasOwn(BY, id) ? BY[id] : null);
/** The first seven, which the story and the titles count (CAR_IDS), and the ones that came later */
export const FIRST_IDS = RECORDS.filter(r => r.first).map(r => r.id),
  EXTRA_IDS = RECORDS.filter(r => !r.first).map(r => r.id);
/** Everything Harbour Motors may sell */
export const BUY_IDS = [...FIRST_IDS, ...EXTRA_IDS];
/** How the dealer groups them. from: the chapter a whole group opens with; a car's own `from` may be later */
export const GROUPS = [
  { id: 'new', name: 'New', jp: '新車', from: 1 },
  { id: 'used', name: 'Second-hand', jp: '中古車', from: 1 },
  { id: 'import', name: 'Imports', jp: '輸入車', from: 4 },
  { id: 'armour', name: 'Armoured', jp: '装甲車', from: 1 }, // built to be hit: js/cars/armour.js, js/guard.js
];
export const groupOf = id => GROUPS.find(g => g.id === recordOf(id)?.group) || GROUPS[0];
/** The chapter from which a car is for sale */
export const fromOf = id => Math.max(groupOf(id).from, recordOf(id)?.from || 1);
/** The cars of one group, in order */
export const inGroup = g => RECORDS.filter(r => (r.group || 'new') === g).map(r => r.id);
/** Whose body, wheels and cabin a car wears: its own, but for a record that names another's with `shape` */
export const shapeOf = id => recordOf(id)?.shape || id;

/** One field of every record that has it, by car: { id: value }. pick: what to make of the field */
export const rows = (key, pick = v => v) => {
  const t = {};
  for (const r of RECORDS) if (r[key] != null) t[r.id] = pick(r[key], r);
  return t;
};
/** Adds rows that no loop over the table will meet */
export const aside = (table, more) => {
  for (const id in more) Object.defineProperty(table, id, { value: more[id] });
  return table;
};
/** A table with the first seven as rows to list and the later cars beside them, as CAR_STATS and SWAPS are */
export const seven = (key, pick = v => v) => {
  const all = rows(key, pick),
    t = {};
  for (const id of FIRST_IDS) if (id in all) t[id] = all[id];
  return aside(t, Object.fromEntries(EXTRA_IDS.filter(id => id in all).map(id => [id, all[id]])));
};
