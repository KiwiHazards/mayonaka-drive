// node tools/typhoon.mjs : the typhoon's way over the map, its strength and eye, the gusts, the push on a car, prizes and saves. Exits with 1 on a failure.
import * as T from '../js/typhoon.js';
import { plan, ROADS } from '../js/net.js';
import { Career, EVENTS } from '../js/career.js';
import { pickNight, NIGHTS } from '../js/nights.js';
let bad = 0;
const ok = (c, m) => (console.log((c ? '  ok   ' : '  FAIL ') + m), c || bad++);
// its way
T.TRACKS.forEach((_, w) => {
  const o = {},
    last = {};
  let top = 0,
    city = 0;
  const met = new Map();
  for (let t = 0; t <= T.LASTS[w]; t += 1) {
    T.eyeAt(w, t, o);
    if (t) top = Math.max(top, Math.hypot(o.x - last.x, o.y - last.y));
    Object.assign(last, o);
    let any = false;
    for (const R of ROADS) {
      if (R.ramp || R.far || R.id === 'garage') continue;
      for (let s = R.from; s < R.to; s += 40) {
        const p = plan(R.id, s);
        if (T.calm(Math.hypot(p.x - o.x, p.y - o.y)) > 0.6) {
          met.set(R.id, (met.get(R.id) || 0) + 1);
          any = true;
          break;
        }
      }
    }
    if (any) city++;
  }
  ok(top <= T.OUT + 0.6, `way ${w}: ${Math.round(T.LASTS[w])} s, never faster than ${top.toFixed(1)} m/s`);
  ok(city > 200, `way ${w}: a road lies in the eye for ${city} s: ${[...met].map(([k, v]) => k + ' ' + v).join(', ')}`);
});
ok(T.strength(0) === 0 && T.strength(T.EYE * 1.3) > 0.97 && T.strength(6000) > 0.49 && T.strength(6000) < 0.52, 'nothing in the middle, all of it at the wall, half of it far out');
ok(T.calm(0) === 1 && T.calm(T.EYE * 1.2) === 0, 'the eye ends at its wall');
// gusts: announced, never a jump
{
  const g = {};
  let was = null,
    jump = 0,
    blind = 0,
    hits = 0,
    warned = 0,
    up = false;
  for (let t = 0; t < 1200; t += 1 / 60) {
    T.gusts(t, 7, g);
    if (was != null) jump = Math.max(jump, Math.abs(g.gust - was));
    was = g.gust;
    if (g.warn > 0.4) warned = t;
    if (g.hit > 0.3 && !up) (hits++, (up = true), t - warned > 2 && blind++);
    if (g.hit < 0.05) up = false;
  }
  ok(jump < 0.06, `gusts swell, they do not jump (${jump.toFixed(3)} a step)`);
  ok(hits > 150 && !blind, `${hits} gusts in 20 minutes, each announced (${blind} not)`);
}
// an event's own storm
{
  let eye = 0,
    o = {};
  for (let t = 0; t < 160; t++) (T.scene(t, o), (eye += o.eye > 0.5));
  ok(eye >= 10 && eye <= 20, `the eye goes over an event for ${eye} s`);
}
// saves
ok(T.cleanTyphoon(null) === null && T.cleanTyphoon({ met: 'x' }) === null && T.cleanTyphoon([]) === null, 'rubbish in a save is dropped');
ok(JSON.stringify(T.cleanTyphoon({ met: 3, eyes: 9, rides: 2.5 })) === '{"met":3,"eyes":3,"rides":0}', 'more eyes than typhoons are not possible');
ok(!('typhoon' in new Career({}).state) && new Career({ typhoon: { met: 2, eyes: 1, rides: 0 } }).state.typhoon.eyes === 1, 'a save has it only once there was one');
// how often
for (const season of ['summer', 'autumn', 'winter', 'spring']) {
  let n = 0,
    r = 1;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) n += pickNight(rand, undefined, season) === 'typhoon';
  ok(season === 'winter' ? n === 0 : n > 800 && n < 4000, `${season}: ${(n / 200).toFixed(1)} % of nights`);
}
ok(NIGHTS.typhoon.name && EVENTS.filter(e => e.typhoon).length === 3 && EVENTS.filter(e => e.typhoon).every(e => e.rain && e.late && e.beside), 'its three events');
console.log(bad ? `${bad} FAILED` : 'typhoon: all right');
process.exit(bad ? 1 : 0);
