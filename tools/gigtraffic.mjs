// node tools/gigtraffic.mjs : the traffic patterns of the house nights (js/gigtraffic.js) in Node, exits with 1. Every floor has a plan with fewer
// cars than free roam; what a pattern is for can be done in it, at several speeds, in any car: judged by js/chains.js itself.
import { PLANS, START, END, wave, step } from '../js/gigtraffic.js';
import { FLOORS } from '../js/clubnights.js';
import { Moves, NEAR } from '../js/chains.js';
import { HULL } from '../js/crash.js';

let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  console.log(x ? 'ok  ' : 'FAIL', what);
};
const KINDS = ['pair', 'weave', 'line', 'file', 'tow', 'one'];
for (const f of FLOORS) {
  const p = PLANS[f.like];
  ok(p && p.share < 0.8 * 0.7 && p.street < 0.7 && p.street >= p.share - 0.01 && p.waves.every(k => KINDS.includes(k)), `${f.name} (${f.like}): at most ${Math.round(13 * p?.share)} cars, ${p?.waves.join(', ')}`);
}
const widths = [1.53, 1.75, 2.05],
  theirs = ['Taxi', 'Saloon', 'Kei van', 'Coupe'].map(n => HULL[n]?.[1] || 1.75);
/** Drive through a wave at v, lat as a function of the car being passed. Returns the moves told, and the smallest gap */
function drive(w, v, width, wide, lat) {
  const got = [],
    m = new Moves(n => got.push(n));
  let t = 0,
    least = 9;
  for (const [u, x] of w.cars) {
    const at = u / (v - w.own),
      y = lat(x),
      gap = Math.abs(x - y) - (width + wide) / 2;
    m.step(at - t, { v, deg: 0, room: 3, draft: 0, road: 'ring', grid: false, train: null });
    t = at;
    least = Math.min(least, gap);
    m.pass(Math.sign(x - y), gap, false, gap < NEAR);
  }
  return { got, least };
}
let pair = true,
  weave = true,
  road = true,
  far = true;
for (const width of widths)
  for (const wide of theirs)
    for (const v of [30, 38, 46, 55, 65])
      for (const pace of [16, 20])
        for (const flip of [0, 1]) {
          const o = { v, pace, flip, width, wide, beat: 0.48 };
          if (v - pace > 12)
            for (const miss of [-0.35, 0, 0.35]) {
              const d = drive(wave('pair', o), v, width, wide, () => -3.8 + miss);
              if (!d.got.includes('Between two cars') || d.least < 0.3) pair = false;
            }
          // from lane to lane, a metre from each
          const d = drive(wave('weave', o), v, width, wide, x => (x < -3.4 ? x + (width + wide) / 2 + 0.9 : x - (width + wide) / 2 - 0.9));
          if (v - pace > 12 && (!d.got.includes('Weave') || d.least < 0.3)) weave = false; // slower past them than that no pass counts
          for (const k of KINDS)
            for (const [u, x] of wave(k, o).cars) {
              if (x - wide / 2 < -7.6 || x + wide / 2 > 0) road = false;
              if (k !== 'line' && START + u > END) far = false;
            }
        }
ok(pair, 'a pair: between the two, also 35 cm off the middle, in narrow cars and wide ones');
ok(weave, 'a slalom: one weave from its three cars at any speed');
ok(road, 'everybody on their own side and off the wall');
ok(far, 'no pattern is longer than the road that is kept');
for (const beat of [0.42, 0.48, 0.53])
  for (const dv of [14, 25, 40]) {
    const n = step(dv, beat) / dv / beat;
    ok(Math.abs(n - Math.round(n)) < 0.01 || step(dv, beat) === 90, `a line at ${dv} m/s past it: one every ${n.toFixed(1)} beats, ${step(dv, beat).toFixed(0)} m`);
  }
ok([30, 40, 60, 80].every(v => wave('tow', { v, pace: 16 }).own > 24 && wave('tow', { v, pace: 16 }).own < v), 'the quick one is quick enough for a slipstream, and can be caught');
console.log(bad ? `${bad} wrong` : 'all right');
process.exit(bad ? 1 : 0);
