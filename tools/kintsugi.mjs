// node tools/kintsugi.mjs : the bowl mended with gold (js/kintsugi.js): the way through it, what it costs, how scars are earned, the save. Exits with 1.
import * as K from '../js/kintsugi.js';
import { Career } from '../js/career.js';
import { reads } from '../js/readable.js';

let bad = 0;
const ok = (yes, what, more = '') => yes || (bad++, console.log('FAILED', what, more));
const copy = o => JSON.parse(JSON.stringify(o)),
  rich = () => ({ kintsugi: { got: [], from: {}, road: 54 } }),
  hurt = (left, out = false) => ({ engine: 1 - left, frame: 0, fl: 0, fr: 0, rl: 0, rr: 0, out });

ok(K.NODES.length === 21 && K.NODES.reduce((a, n) => a + n.cost, 0) === 54, '21 seams, 54 scars');
ok(K.NODES.every(n => Math.hypot(n.x - 50, n.y - 50) < 49), 'all on the plate');
for (const [a, b] of K.LINKS) ok(K.NODE[a] && K.NODE[b], 'a link leads somewhere', a + b);
// from any one root all but the other roots' own way in can be reached, and with everything bought nothing is left
for (const root of ['a1', 'e1', 'l1', 'h1']) {
  const st = rich();
  ok(!K.fill(st, 'z').ok && !K.fill(st, 'a5').ok && !K.fill(st, 'a2').ok, 'nothing but the roots at first');
  ok(K.fill(st, root).ok, root);
  let more = true;
  while (more) more = K.NODES.some(n => n.id[1] !== '1' && K.fill(st, n.id).ok);
  ok(st.kintsugi.got.length === 18 && K.has(st, 'z'), `everything from ${root}`, st.kintsugi.got.length);
  for (const n of K.NODES) K.fill(st, n.id);
  ok(K.left(st) === 0 && st.kintsugi.got.length === 21 && K.BRANCHES.every(b => K.whole(st, b.id)), 'and the whole bowl');
  ok(JSON.stringify(K.clean(copy(st.kintsugi))) === JSON.stringify(st.kintsugi), 'the save keeps it');
  const kin = K.effects(st);
  ok(kin.again === 2 && kin.wind === 2 && kin.gold === 1, 'unbroken: twice, in gold');
  ok(!K.toggleGold(st) && !('gold' in K.effects(st)) && K.toggleGold(st), 'gold off and on');
}
ok(K.effects({}) === null, 'nothing filled, nothing done');
for (const n of K.NODES) if (n.branch) ok(Object.keys(K.effects({ kintsugi: { got: [n.id], from: {}, road: 9 } })).length === 1, `${n.id} does something`);

// scars
ok([1, 0.8, 0.79, 0.55, 0.54, 0.3, 0.29].map(n => K.scarsOf(hurt(n))).join('') === '0011223' && !K.scarsOf(hurt(0, true)), 'the more broken, the more scars', [1, 0.8, 0.79, 0.55, 0.54, 0.3, 0.29].map(n => K.scarsOf(hurt(n))).join(''));
const st = {};
ok(K.earn(st, 'race1', hurt(1)) === 0 && !st.kintsugi, 'a sound car leaves nothing in the save');
ok(K.earn(st, 'race1', hurt(0.6)) === 1 && K.earn(st, 'race1', hurt(0.6)) === 0 && K.earn(st, 'race1', hurt(0.1)) === 2 && K.earn(st, 'race1', hurt(0.6)) === 0 && K.total(st) === 3, 'each event keeps its best');
ok(K.onRoad(st, hurt(0.1)) === 2 && K.onRoad(st, hurt(0.6)) === 1 && K.total(st) === 6, 'the road pays every time');

// saves
for (const raw of [null, 5, [], {}, 'x', { got: ['a1'] }, { road: -3 }, { road: 1.5 }, { from: { race1: 'x' } }, { from: 7 }]) ok(K.clean(raw) === null, 'broken', JSON.stringify(raw));
const mended = K.clean({ got: ['a1', 'a1', 'zz', 'toString', 7, 'l4', 'a2', 'a4'], from: { race1: 9 }, road: 1, plain: 'x' });
ok(JSON.stringify(mended) === '{"got":["a1","a2"],"from":{"race1":3},"road":1}', 'put right', JSON.stringify(mended));
const c = new Career();
c.pickStarter('tsubame');
ok(c.scars === 0 && c.seams() === null && !c.fillSeam('a1').ok, 'a new player');
ok(c.scarred('race1', hurt(0.2)) === 3 && c.scarred(null, hurt(0.2)) === 2 && c.scars === 5, 'earned');
ok(c.fillSeam('e1').ok && c.fillSeam('e3').ok && c.fillSeam('l2').ok && !c.fillSeam('h1').ok && c.scars === 0, 'spent across a crack');
ok(reads(copy(c.state)) && JSON.stringify(new Career(copy(c.state)).state.kintsugi) === JSON.stringify(c.state.kintsugi), 'the save reads back whole');
console.log(bad ? `${bad} FAILED` : 'kintsugi: all right');
process.exit(bad ? 1 : 0);
