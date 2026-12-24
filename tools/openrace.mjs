// Pick your own way, in Node (js/openrace.js): the events, every order and way between checkpoints, and the table of times.
// node tools/openrace.mjs [table]. Exits with 1.
import { JUNCTIONS } from '../js/net.js';
import * as O from '../js/openrace.js';
import { lapTime } from '../js/drive.js';
import { refSpec } from '../js/goldghost.js';
import { EVENTS } from '../js/career.js';
import { openRects, inRects } from '../js/cityrace.js';

let bad = 0;
const ok = (c, say) => {
  if (!c) bad++;
  console.log((c ? '  ok  ' : '  BAD ') + say);
};
const open = EVENTS.filter(e => e.open),
  rects = openRects(null, -0.15);
/** Seconds a way takes a stock car of class cls on an empty road, and its line */
export function time(start, seq, cls) {
  const T = O.track(start, seq),
    end = T.at[T.at.length - 1],
    len = T.line.length;
  return {
    T,
    t: lapTime(refSpec(cls), x => T.line[Math.min(len - 1, x | 0)].k, len, end - T.start, { from: T.start, skill: 0.9, line: 0.86 }),
    m: end - T.start,
    turns: T.turns.filter(t => t.u < end).length,
  };
}
const checksOf = e =>
  e.checks.map((name, i) => ({ n: O.junction(name), free: i >= (e.free?.[0] ?? 99) && i < (e.free?.[1] ?? 0) }));
const full = (e, from, seq) => time({ road: e.road, s: e.s, dir: 1 }, O.onward(seq, O.heading(seq.at(-2), seq.at(-1))), e.cls || 'A');
const names = seq => seq.map(n => JUNCTIONS[n].name.slice(0, 5)).join(' ');

for (const e of open) {
  console.log(`${e.id} ${e.name}: ${e.checks.join(', ')}${e.free ? ` (any order: ${e.checks.slice(...e.free).join(', ')})` : ''}`);
  const checks = checksOf(e),
    from = O.fromRoad(e.road, e.s, 1),
    orders = O.orders(checks, 0);
  let n = 0,
    missed = 0,
    off = 0,
    turnedBack = 0;
  // every order, three kinds of way: each one goes through every light in that order, never back on itself, its line in the streets
  for (const order of orders)
    for (const turn of Object.values(O.TURN)) {
      const w = O.solve(from, checks, 0, turn, null, [order]);
      n++;
      let k = 0;
      for (const j of w.seq) if (k < order.length && j === checks[order[k]].n) k++;
      if (k < order.length) missed++;
      for (let i = 2; i < w.seq.length; i++) if (w.seq[i] === w.seq[i - 2]) turnedBack++;
      const r = full(e, from, w.seq);
      for (const p of r.T.line) if (!inRects(rects, p.x, p.z)) off++;
    }
  ok(!missed && !off && !turnedBack, `${n} ways over ${orders.length} orders: ${missed} miss a light, ${off} metres off the streets, ${turnedBack} turn back on themselves`);
  // from every junction and heading to every light: there is always a way
  let none = 0;
  for (let a = 0; a < 16; a++)
    for (let h = 0; h < 4; h++)
      for (let c = 0; c < 16; c++) if (!O.solve({ n: a, h }, [{ n: c }], 0)) none++;
  ok(!none, `a way from every junction and heading to every other (${none} missing)`);

  console.log('  leg                                  fewest corners        shortest              quickest of all');
  let at = { ...from },
    got = 0;
  const best = O.solve(from, checks, 0),
    cls = e.cls || 'A';
  for (const i of best.order) {
    const only = [[i]],
      row = ['careful', 'short', 'time'].map(k => {
        const w = O.solve(at, checks, got, O.TURN[k], null, only),
          // from the start line or from the junction before, on the line of the whole way so far
          head = w.seq.length > 1 ? O.heading(w.seq.at(-2), w.seq.at(-1)) : at.h,
          start = at.road ? at : lead(at),
          r = time(start, O.onward(w.seq, head), cls);
        return { w, head, r };
      });
    const to = row[2];
    console.log(
      `  to ${JUNCTIONS[checks[i].n].name.padEnd(16)}`.padEnd(36) + row.map(q => `${q.r.m.toFixed(0)} m ${q.r.turns} c ${q.r.t.toFixed(1)} s`.padEnd(22)).join(''),
    );
    at = { n: checks[i].n, h: to.head };
    got |= 1 << i;
  }
  const whole = Object.entries(O.TURN).map(([k, turn]) => {
    const w = O.solve(from, checks, 0, turn),
      r = full(e, from, w.seq);
    return { k, r, order: w.order.map(i => e.checks[i].slice(0, 5)).join(' ') };
  });
  for (const q of whole)
    console.log(`  whole race, ${({ careful: 'fewest corners', short: 'shortest', time: 'quickest' })[q.k]}`.padEnd(36) + `${q.r.m.toFixed(0)} m ${q.r.turns} corners ${q.r.t.toFixed(1)} s   ${q.order}`);
  const [c, s, f] = whole;
  ok(s.r.m <= f.r.m + 1 && f.r.t < s.r.t - 3, `the shortest way is not the quickest: ${s.r.m.toFixed(0)} m in ${s.r.t.toFixed(1)} s against ${f.r.m.toFixed(0)} m in ${f.r.t.toFixed(1)} s`);
}
/** A start on the street that arrives at junction at.n heading at.h, 150 m before it: for a leg's time from a rolling start */
function lead(at) {
  const J = JUNCTIONS[at.n],
    road = J.roads[at.h & 1 ? 1 : 0],
    dir = at.h === 0 || at.h === 1 ? 1 : -1;
  return { road: road.road, s: road.s - dir * 150, dir };
}
process.exit(bad ? 1 : 0);
