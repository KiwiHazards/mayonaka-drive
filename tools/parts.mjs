// node tools/parts.mjs : buying parts and going back to older ones, Node only. Money moves only when a level is bought, nothing bought is ever
// lost, saves come back the same and bad saves do no harm. Exits with 1.
import { Career, PART_IDS, PART_LEVELS, PARTS, carValue, ownedParts } from '../js/career.js';
let bad = 0;
const seen = new Set();
const ok = (v, what) => {
  if (v) return;
  bad++;
  if (!seen.has(what)) console.log('FAIL', what);
  seen.add(what);
};
// the same whatever order the keys were written in
const flat = o =>
  JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
ok(PART_IDS.every(p => PART_LEVELS[p]?.length === 5 && PARTS[p]), 'five names for every part');

const c = new Career({ cash: 1e9, cars: { kagero: {} }, current: 'kagero' });
for (let i = 0; i < 3; i++) c.buyPart('kagero', 'engine');
const full = c.rating('kagero').pi,
  cash = c.state.cash;
ok(c.fitPart('kagero', 'engine', 1).ok && c.level('kagero', 'engine') === 1 && c.ownedLevel('kagero', 'engine') === 3, 'back to level 1, level 3 kept');
ok(c.rating('kagero').pi < full && c.state.cash === cash, 'a lower rating, no money');
ok(!c.buyPart('kagero', 'engine').ok && c.state.cash === cash, 'nothing to buy twice: the level above takes a token (tools/xclass.mjs)');
const again = new Career(JSON.stringify(c));
ok(flat(again.state) === flat(c.state), 'the save comes back the same');
ok(again.fitPart('kagero', 'engine', 3).ok && !again.state.cars.kagero.had && again.rating('kagero').pi === full, 'and up again for nothing');
for (const [id, p, n] of [['kagero', 'turbo', 1], ['kagero', 'engine', 1.5], ['kagero', 'engine', -1], ['kagero', 'engine', 4], ['kagero', 'engine', '2'], ['kagero', 'nope', 0], ['momo', 'engine', 0]])
  ok(!again.fitPart(id, p, n).ok, `refused: ${id} ${p} ${n}`);
ok(new Career({ cars: { momo: { parts: { engine: 2 } } } }).state.cars.momo.had === undefined, 'an older save gets no new key');

let s = 7;
const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
for (let run = 0; run < 3000; run++) {
  const k = new Career({ cash: 5e7, cars: { suisei: {} }, current: 'suisei' }),
    worth = () => carValue('suisei', ownedParts(k.car));
  for (let i = 0; i < 40; i++) {
    const p = PART_IDS[(rnd() * 9) | 0],
      was = [worth(), k.state.cash],
      had = PART_IDS.map(q => k.ownedLevel('suisei', q));
    if (rnd() < 0.4) k.buyPart('suisei', p);
    else k.fitPart('suisei', p, (rnd() * 4) | 0);
    if (rnd() < 0.2) k.setSetup('suisei', 'fd', 3 + rnd() * 2);
    ok(was[1] - k.state.cash === worth() - was[0], 'money spent is parts gained');
    ok(PART_IDS.every((q, j) => k.ownedLevel('suisei', q) >= had[j] && k.ownedLevel('suisei', q) >= k.level('suisei', q)), 'nothing bought is lost');
  }
  ok(flat(new Career(JSON.stringify(k)).state) === flat(k.state), 'any state comes back the same');
}
for (const had of [null, 1, 'x', [], { engine: 99, zz: 3, turbo: -1 }, { engine: NaN }, { engine: {} }]) {
  const k = new Career({ cash: 9, cars: { momo: { parts: { engine: 1 }, had } } });
  ok(k.state.cash === 9 && k.level('momo', 'engine') === 1 && [1, 3].includes(k.ownedLevel('momo', 'engine')) && !k.ownedLevel('momo', 'zz') && !k.ownedLevel('momo', 'turbo'), 'a bad save: ' + JSON.stringify(had));
}
console.log(bad ? bad + ' failed' : 'parts ok');
process.exit(bad ? 1 : 0);
