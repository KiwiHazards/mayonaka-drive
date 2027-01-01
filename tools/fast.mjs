// node tools/fast.mjs : drag races and the bridge jump in Node. Every car in every class of the events, by a slow, a good and a perfect driver
import { EVENTS, CAR_STATS, RIVALS, PARTS, CLASSES, ratingOf, specOf } from '../js/career.js';
import { MYTHS, MOD_IDS } from '../js/myths.js';
import { Strip, run, plan, grade, SHIFT, LAUNCH } from '../js/drag.js';
import { reach, ground, slope, Flight, LEAF } from '../js/leap.js';
import { Body } from '../js/drive.js';
let bad = 0;
const ok = (x, what) => x || (bad++, console.log('WRONG', what)),
  how = { slow: { start: 0.3, at: 0.6 }, good: {}, perfect: { start: 0.65, at: 0.92 } };
ok(grade(0.65, LAUNCH) === 'perfect' && grade(0.2, LAUNCH) === 'low' && grade(1, LAUNCH) === 'high' && grade(0.92, SHIFT) === 'perfect', 'grades');
const cars = Object.keys(CAR_STATS),
  levels = [0, 1, 2, 3, 4].map(n => Object.fromEntries(['engine', 'turbo', 'tyres', 'nitro', 'gearbox', 'weight'].filter(k => PARTS[k]).map(k => [k, n]))),
  rank = c => CLASSES.indexOf(c),
  out = [];
for (const e of EVENTS.filter(e => e.drag)) {
  const won = { slow: 0, good: 0, perfect: 0 };
  let n = 0,
    lo = 99,
    hi = 0,
    gain = 0;
  // the night parade is for the three cars nobody sells: with no modification, one, two and so on
  const past = e.least === 'YY';
  for (const c of past ? MYTHS.map(m => m.id) : cars)
    for (const q of past ? [0, 1, 2, 3, 4].map(n => Object.fromEntries(MOD_IDS.slice(0, n).map(k => [k, 1]))) : levels) {
      const p = past ? q : e.least ? { ...q, suspension: 3, brakes: 3, aero: 3, swap: 1 } : q; // class X takes an engine swap in most cars
      if (e.least ? rank(ratingOf(c, p).class) < rank(e.least) : q === levels[4]) continue;
      if (e.cls && rank(ratingOf(c, p).class) > rank(e.cls)) continue;
      const me = specOf(c, p),
        him = plan(me, specOf(RIVALS[e.rivals[0]].car, (e.least && RIVALS[e.rivals[0]].parts) || {}), e.dist, e.pace, e.rain ? 1 : 0);
      n++;
      lo = Math.min(lo, him.time);
      hi = Math.max(hi, him.time);
      const t = {};
      for (const k in how) if ((t[k] = run(me, e.dist, { ...how[k], wet: e.rain ? 1 : 0 }).time) <= him.time) won[k]++;
      ok(t.perfect < t.good && t.good < t.slow, `${e.id} ${c}: ${JSON.stringify(t)}`);
      gain += (t.good - t.perfect) / n;
    }
  out.push(`${e.id} ${e.dist} m: rival ${lo.toFixed(1)} to ${hi.toFixed(1)} s, perfect gains ${gain.toFixed(2)} s, won by slow ${won.slow}, good ${won.good}, perfect ${won.perfect} of ${n}`);
  ok(n > 0, e.id + ' has no car that may enter');
  ok(won.perfect >= n * 0.75 && (won.good < n * 0.8 || e.chapter === 1) && won.slow <= n * 0.1, e.id + ' is too hard or too easy');
}
// a press with no revs changes nothing, and the car looks after itself on the limiter
{
  const b = new Body(specOf(cars[0], {})),
    s = new Strip(b);
  s.revs = 0.6;
  s.go();
  s.input(1 / 60, { steer: 0, gas: 1, brake: 0, nos: 0 }, true, 0);
  ok(!s.shifts.length, 'a gear change at a standstill');
  const r = run(specOf(cars[0], {}), 400, { at: 9 });
  ok(r.time < 60, 'never changes gear by itself');
}
for (const e of EVENTS.filter(e => e.type === 'jump')) {
  ok(ground(e, e.lip - LEAF - 5) === 0 && ground(e, e.lip + e.gap / 2) === null && ground(e, e.lip + e.gap + LEAF + 5) === 0, 'ground');
  for (let s = e.lip - LEAF - 2; s < e.lip - 0.5; s += 0.5) ok(Math.abs(ground(e, s + 0.5) - ground(e, s) - slope(e, s + 0.25) * 0.5) < 0.02, 'slope at ' + s);
  let need = 0;
  for (let v = 10; v < 100; v += 0.25) {
    const m = reach(e, v);
    if (m && !need) need = v;
    if (need) ok(m >= e.gap && m >= reach(e, v - 0.25) - 1, `${e.id} at ${v}: ${m}`);
  }
  const at = m => {
    for (let v = 10; v < 100; v += 0.25) if (reach(e, v) >= m) return Math.round(v * 3.6);
  };
  out.push(`${e.id} gap ${e.gap} m: needs ${Math.round(need * 3.6)} km/h, medals ${e.target.map(m => `${m} m at ${at(m)}`).join(', ')} km/h`);
  const f = new Flight(e);
  let s = e.lip + 0.01;
  for (let i = 0; i < 600; i++) f.step(1 / 60, (s += 0.2), 12);
  ok(f.lost, 'a slow car gets across');
}
console.log(out.join('\n'));
console.log(bad ? `${bad} WRONG` : 'drag races and the jump: all right');
process.exitCode = bad ? 1 : 0;
