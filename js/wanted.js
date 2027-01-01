// Bounty and the wanted board: a reason to let a chase run. Pure data and rules, no DOM and no chance (tools/wanted.mjs
// runs it in Node). A chase you get away from in free roam is worth a bounty, worked out from its report (js/chase.js).
// It is fame, not money: the total gives a wanted level of 1 to 10, and each level something that changes no race.
// state.wanted, only once there has been a bounty:
//   total  every bounty ever, yen
//   n      chases that had one
//   best   the five best, highest first: [bounty, seconds, heat, units put out, road blocks passed]
//   m, top the month of the board your best chase stands on, and that chase's bounty
//   rang   who has sent word after you passed them on the board (each once)
//   off    1: the plate frame is switched off
// What the game shows of it: js/wanted-ui.js. The police boxes and the poster: js/wanted-world.js.
import { TOOLS } from './toolbox.js';
import { CAR_STATS, RIVALS } from './career.js';
import { BOARD_LINES } from './wanted-lines.js';

// ---------------------------------------------------------------- what a chase is worth
/** For the heat reached: what getting away is worth by itself */
export const BASE = [0, 30000, 70000, 130000, 210000, 320000];
export const PER_S = 300, // yen a second, times the heat reached
  LONG = 300, // seconds that count: after five minutes a chase is worth no more for going on
  UNIT = [50000, 10000], // a unit put out, and more for each level of heat
  BLOCK = 40000, // a road block passed
  STRIP = 15000, // a strip of spikes missed
  MANY = { out: 10, blocks: 8, spikes: 8 }; // of each, what counts at most
const MOST = 999990000,
  KEEP = 5;
const int = (v, top) => {
  const n = Math.floor(Number(v));
  return n > 0 ? Math.min(top, n) : 0;
};
const thousand = v => Math.round(v / 1000) * 1000;
/** The bounty of a chase you got away from, from its report {t, heat, out, blocks, spikes}. 0 for none */
export function bountyOf(r) {
  const heat = Math.min(5, int(r?.heat, 5));
  if (!heat) return 0;
  return thousand(
    BASE[heat] +
      PER_S * heat * int(r.t, LONG) +
      (UNIT[0] + UNIT[1] * heat) * int(r.out, MANY.out) +
      BLOCK * int(r.blocks, MANY.blocks) +
      STRIP * int(r.spikes, MANY.spikes),
  );
}

/** Does the end of a chase count? Only getting away, and only in free roam: an event has its own pay, and caught is caught */
export const counts = (how, inEvent) => how === 'away' && !inEvent;

// ---------------------------------------------------------------- levels and what they give
/** The total each level begins at */
export const LEVELS = [60000, 250000, 600000, 1200000, 2000000, 3000000, 4300000, 5900000, 7800000, 10000000];
export const TOP = LEVELS.length;
export const levelOf = total => LEVELS.filter(v => total >= v).length;
export const level = state => levelOf(state.wanted?.total || 0);
/** What is still missing to the next level, or 0 at the top */
export const toNext = state => (level(state) < TOP ? LEVELS[level(state)] - (state.wanted?.total || 0) : 0);

export const STICKER = 'Wanted', // its name in js/stickers.js
  PAINT = 14, // in js/fleet.js PAINTS: after the story's 8, the mystery rival's 9, the far engine's 10 and the school's 11 to 13
  POSTER = 3, // the level your car hangs at the police boxes from
  FRAME = 3;
/** Better tools for a player's own, in free roam chases only: [level it comes at, what changes] */
export const BETTER = {
  jammer: [
    [2, { time: 12 }],
    [7, { time: 15 }],
  ],
  pulse: [
    [4, { range: 60 }],
    [8, { range: 75 }],
  ],
  decoy: [
    [6, { time: 10 }],
    [9, { time: 10, two: true }],
  ],
};
const ROMAN = ['', 'I', 'II', 'III'];
/** One for each level, in order. kind: sticker, tool (id, n: its level), frame, paint, design. text: what the card says */
export const PRIZES = [
  { kind: 'sticker', text: 'A sticker for the paint shop: Wanted', jp: '手配中' },
  { kind: 'tool', id: 'jammer', n: 2, text: 'Jammer II: quiet for 12 seconds' },
  { kind: 'frame', text: 'A black plate frame, and your car on the board at the police boxes downtown', jp: '交番' },
  { kind: 'tool', id: 'pulse', n: 2, text: 'Short pulse II: reaches 60 metres' },
  { kind: 'paint', text: 'A paint nobody sells: Getaway', jp: '逃げ足' },
  { kind: 'tool', id: 'decoy', n: 2, text: 'Decoy lights II: they drive on for 10 seconds' },
  { kind: 'tool', id: 'jammer', n: 3, text: 'Jammer III: quiet for 15 seconds' },
  { kind: 'tool', id: 'pulse', n: 3, text: 'Short pulse III: reaches 75 metres' },
  { kind: 'tool', id: 'decoy', n: 3, text: 'Decoy lights III: two sets, and the car right behind falls for them' },
  { kind: 'design', text: 'A design for any car: Black and white, as a patrol car wears it', jp: 'パンダ' },
];
/** Which level of a tool a wanted level gives: 1 to 3 */
export const toolLevel = (lv, id) => 1 + (BETTER[id] || []).filter(([from]) => lv >= from).length;
export const toolName = (id, n) => (n > 1 ? `${TOOLS[id].name} ${ROMAN[n]}` : TOOLS[id].name);
const tuned = {};
/** The tool as this player has it: the plain one, or a better one made once and kept. Never in an event */
export function toolOf(state, id) {
  const n = toolLevel(level(state), id);
  if (n < 2 || !TOOLS[id]) return TOOLS[id];
  return (tuned[id + n] ||= { ...TOOLS[id], ...BETTER[id][n - 2][1], level: n });
}
/** The level a tool's next step comes at, or 0 */
export const toolNext = (lv, id) => (BETTER[id] || []).find(([from]) => lv < from)?.[0] || 0;
/** The level a kind of prize comes at (sticker, frame, paint, design), and whether this save has it */
export const levelFor = kind => PRIZES.findIndex(p => p.kind === kind) + 1;
export const has = (state, kind) => levelFor(kind) > 0 && level(state) >= levelFor(kind);
export const hasPaint = state => has(state, 'paint');
export const hasPoster = state => level(state) >= POSTER;
/** The plate frame is on from its level unless it was switched off */
export const framed = state => level(state) >= FRAME && !state.wanted.off;
export function toggleFrame(state) {
  if (level(state) < FRAME) return false;
  if (state.wanted.off) delete state.wanted.off;
  else state.wanted.off = 1;
  return true;
}

// ---------------------------------------------------------------- the board
/** Who may stand on it: the people who leave messages (js/messages.js), in the order they are met */
export const CAST = Object.keys(BOARD_LINES);
/** Nine sums of a month in the last chapter, the best first, and how much of them an earlier chapter sees */
export const SUMS = [1180000, 960000, 790000, 640000, 500000, 380000, 270000, 180000, 100000],
  SHARE = [0.45, 0.55, 0.7, 0.85, 1];
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
/** A month as one number, from the player's own date */
export const monthOf = date => date.getFullYear() * 12 + date.getMonth();
export const monthName = m => MONTHS[((m % 12) + 12) % 12];
/** The same number for the same words, 0 to 1 */
function chance(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}
/** The nine others of a month: {id, name, jp, car, sum}, the best first. Later chapters know bigger chases */
export function others(month, chapter) {
  const k = SHARE[Math.min(5, Math.max(1, chapter | 0)) - 1],
    // who was out this month, and how well: those met later tend to stand higher
    cast = CAST.map((id, i) => ({ id, in: chance(`in ${month} ${id}`), rank: i + 9 * chance(`rank ${month} ${id}`) }))
      .sort((a, b) => a.in - b.in)
      .slice(0, SUMS.length)
      .sort((a, b) => b.rank - a.rank);
  return cast.map(({ id }, i) => ({
    id,
    name: RIVALS[id].name,
    jp: RIVALS[id].jp,
    car: CAR_STATS[RIVALS[id].car].name,
    sum: thousand(SUMS[i] * k * (0.94 + 0.12 * chance(`sum ${month} ${id}`))),
  }));
}
/** Your best chase of this month, or 0 */
export const topOf = (state, month) => (state.wanted?.m === month ? state.wanted.top || 0 : 0);
/** The ten rows, the best first: the nine and you ({you: true, sum: 0 while there has been no chase this month}) */
export function board(state, month, chapter) {
  const mine = { you: true, sum: topOf(state, month) },
    rows = others(month, chapter),
    at = rows.findIndex(r => mine.sum > r.sum);
  rows.splice(at < 0 ? rows.length : at, 0, mine);
  return rows.map((r, i) => ({ ...r, place: i + 1 }));
}

// ---------------------------------------------------------------- the police boxes
/** Two small ones downtown, at the building line with their fronts to the road (js/wanted-world.js). lat: the middle of
 *  the floor. tools/wanted.mjs wants them 30 m clear of everything else that stands at a kerb */
export const BOXES = [
  { id: 'koban-jimbocho', road: 'hibiya', s: 1225, lat: -10.95 },
  { id: 'koban-akihabara', road: 'showa', s: 660, lat: -10.95 },
];

// ---------------------------------------------------------------- a chase goes into the save
/**
 * You got away: the bounty of this report is counted, and `more` of it with js/perks.js `bounty`. month: monthOf(the player's date), chapter: career.chapter().
 * Returns null for no bounty, else {b, total, was, level, prizes: what the new levels give, place: on this month's board,
 * first: your best chase ever, passed: who you went past on the board and has something to say (an id, once each) or null}
 */
export function bank(state, report, month, chapter, more = 0) {
  const b = more ? thousand(bountyOf(report) * (1 + more)) : bountyOf(report);
  if (!b) return null;
  const w = (state.wanted = cleanWanted(state.wanted) || { total: 0, n: 0, best: [] }),
    was = levelOf(w.total),
    row = [b, int(report.t, 86400), Math.min(5, int(report.heat, 5)), int(report.out, 999), int(report.blocks, 999)];
  w.total = Math.min(MOST, w.total + b);
  w.n = Math.min(999999, w.n + 1);
  const first = !w.best.length || b > w.best[0][0];
  w.best.push(row);
  w.best.sort((x, y) => y[0] - x[0]);
  w.best.length = Math.min(KEEP, w.best.length);
  // the board: a new month starts from nothing
  const old = w.m === month ? w.top || 0 : 0;
  w.m = month;
  w.top = Math.max(old, b);
  let passed = null;
  if (b > old) {
    const who = others(month, chapter).find(r => r.sum > old && r.sum < b && !w.rang?.includes(r.id));
    if (who) {
      passed = who.id;
      (w.rang ||= []).push(who.id);
    }
  }
  const now = levelOf(w.total);
  return {
    b,
    total: w.total,
    was,
    level: now,
    prizes: PRIZES.slice(was, now),
    place: board(state, month, chapter).find(r => r.you).place,
    first,
    passed,
  };
}
/** The rows of the best five for Records: {b, t, heat, out, blocks} */
export const bests = state => (state.wanted?.best || []).map(([b, t, heat, out, blocks]) => ({ b, t, heat, out, blocks }));

// ---------------------------------------------------------------- the save
/** state.wanted out of a save, or null when there is nothing in it. Whatever does not add up is dropped; nothing is lowered */
export function cleanWanted(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const best = (Array.isArray(d.best) ? d.best : [])
    .filter(r => Array.isArray(r) && int(r[0], MOST))
    .slice(0, KEEP)
    .map(r => [int(r[0], MOST), int(r[1], 86400), Math.min(5, int(r[2], 5)), int(r[3], 999), int(r[4], 999)])
    .sort((x, y) => y[0] - x[0]);
  // a total can only be what its chases were worth, or more
  const total = Math.max(
    int(d.total, MOST),
    Math.min(
      MOST,
      best.reduce((a, r) => a + r[0], 0),
    ),
  );
  if (!total) return null;
  const w = { total, n: Math.max(int(d.n, 999999), best.length, 1), best };
  if (Number.isInteger(d.m) && d.m > 0 && d.m < 1e6) {
    w.m = d.m;
    w.top = int(d.top, MOST);
  }
  const rang = Array.isArray(d.rang) ? [...new Set(d.rang.filter(id => CAST.includes(id)))] : [];
  if (rang.length) w.rang = rang;
  if (d.off === 1) w.off = 1;
  return w;
}
