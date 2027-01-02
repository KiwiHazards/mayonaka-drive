// node tools/laptop.mjs : what the onboard computer (js/laptop.js) calls news, and that its words fit their windows. Exits with 1 if anything is wrong.
import { FUEL, SAYS, Watch, says } from '../js/laptop.js';
import { PARTS, whole } from '../js/harm.js';

let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  console.log((c ? 'ok    ' : 'FAIL  ') + m);
};
ok(
  PARTS.every(p => SAYS[p]?.length === 3 && SAYS[p].every(t => t.length <= 20)),
  'every part has its three errors, none longer than its window',
);
ok(new Set(PARTS.map(p => says(p, 0.5).code)).size === PARTS.length, 'a code of its own for every part');
ok(Object.values(FUEL).every(w => w.stay && w.text.length <= 20 && w.near.length <= 10), 'the two fuel windows stay, and their words fit');
const h = whole(),
  w = new Watch(),
  step = (n = 1) => {
    const all = [];
    for (let i = 0; i < n; i++) all.push(...w.step(h, 1 / 60));
    return all;
  };
step();
ok(!step(60).length, 'nothing on a sound car');
h.fl = 0.3;
h.front = 0.5;
h.hit++;
ok(step().join() === 'fl,front', 'a blow: everything it touched, the worst last');
ok(!step(120).length, 'and only once');
h.fl = 0.1;
h.hit--;
ok(!step(60).length, 'a rewind is no news');
h.fl = 0.3;
h.hit++;
ok(step().join() === 'fl', 'the same blow again after it is');
step(60);
let n = 0;
for (let i = 0; i < 600; i++) {
  h.brakes = Math.min(1, h.brakes + 1 / 600);
  n += step().length;
}
ok(n >= 3 && n <= 8, `brakes worn down from new to nothing: ${n} errors`);
w.step(whole(), 1 / 60);
ok(w.was.front === 0, 'another car starts from what it is');
console.log(bad ? `${bad} wrong` : 'all as it should be');
process.exit(bad ? 1 : 0);
