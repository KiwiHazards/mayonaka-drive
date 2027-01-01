// Gold times for runs in the city: the shortest route as one line of bends, driven by the same simulated reference car as the loop's.
import { wetOf } from './seasons.js';
import { ROAD, DOWN, route, courseOpen } from './net.js';
import { lapTime } from './drive.js';
const CORNER = 11, // metres before and after a junction that a turn takes
  K = Math.PI / 2 / (2 * CORNER);

/** The way an event means you to go: its route, driving off along the road */
export const runRoute = e => route({ road: e.road, s: e.s, dir: e.dir || 1 }, e.to, courseOpen(e));

/** Seconds for gold. paths: the ring's own paths */
export function cityRun(e, spec, paths) {
  if (!e.to || e.city) return 0; // races have no clock (js/cityrace.js)
  const r = runRoute(e),
    turns = r.turns.filter(t => t.kind === 'left' || t.kind === 'right'),
    legs = [];
  let from = 0;
  for (const l of r.legs) {
    const R = ROAD[l.road];
    legs.push({ ...l, from, len: Math.abs(l.b - l.a), path: R.di < DOWN ? paths[R.di] : R.path });
    from += Math.abs(l.b - l.a);
  }
  const legAt = x => legs.find(q => x < q.from + q.len) || legs[legs.length - 1],
    bend = x => {
      if (turns.some(t => Math.abs(t.at - x) < CORNER)) return K;
      const l = legAt(x),
        s = l.a + (x - l.from) * Math.sign(l.b - l.a || 1),
        snow = ROAD[l.road].far?.snow?.(s); // a bend under snow is as fast as a tighter one that is dry
      return l.path.curve(s) / (snow ? 1 - 0.2 * snow : 1);
    },
    hilly = legs.some(l => l.path.hs && (ROAD[l.road].di !== DOWN || ROAD[l.road].ramp)), // the streets downtown are wide: only their slope counts
    slope = legs.some(l => l.path.hs)
      ? x => {
          const l = legAt(x),
            d = Math.sign(l.b - l.a || 1);
          return l.path.slope(l.a + (x - l.from) * d) * d;
        }
      : null,
    tofu = e.type === 'tofu';
  return (
    lapTime(spec, bend, r.len, r.len, {
      skill: tofu ? 0.82 : 0.9,
      line: tofu ? 1 : hilly ? 0.82 : 0.62, // a narrow road leaves little to cut
      wet: wetOf(e),
      slope,
    }) *
      ((hilly ? 1.04 : 1.09) + 0.45 * e.traffic) *
      (e.ease ?? 1) + // a narrow road taken fast leaves no room for a second try (js/tama.js)
    1
  );
}
