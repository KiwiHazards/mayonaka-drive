// The mechanic, in Node: what is broken, what it costs, the save, the truck. node tools/mechanic.mjs (exits with 1)
import { PARTS, whole, health } from '../js/harm.js';
import { pack, unpack, cleanHarm, bill, total, towFee, says, BODY } from '../js/mechanic.js';
import { Career, CAR_STATS, CAR_IDS } from '../js/career.js';
let bad = 0;
const ok = (v, what) => (v || bad++, console.log((v ? 'ok    ' : 'WRONG ') + what));
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fresh = () => {
  const c = new Career();
  c.pickStarter('tsubame');
  return c;
};
ok(pack(whole()) === null, 'a sound car leaves nothing in the save');
let same = 0,
  runs = 0;
for (let i = 0; i < 2000; i++) {
  const h = whole();
  for (const p of PARTS) if (rnd() < 0.5) h[p] = rnd() < 0.2 ? 1 : rnd();
  h.out = health(h) <= 0;
  const list = pack(h),
    back = unpack(list, whole());
  if (JSON.stringify(pack(back)) === JSON.stringify(list) && JSON.stringify(list && cleanHarm(list)) === JSON.stringify(list)) same++;
  if (health(back) > 0) runs++;
}
ok(same === 2000, 'saved and read back the same: ' + same);
ok(runs === 2000, 'whatever the truck brings in runs again: ' + runs);
for (const raw of [null, 5, [], [1, 2], Array(14).fill(0), Array(14).fill(101), Array(14).fill(0.5), Array(14).fill('9')])
  ok(cleanHarm(raw) === null, 'a broken save: ' + JSON.stringify(raw)?.slice(0, 30));
{
  const c = fresh(),
    s = c.state;
  s.cars.tsubame.harm = PARTS.map(() => 60);
  const again = new Career(JSON.parse(JSON.stringify(s)));
  ok(JSON.stringify(again.state.cars.tsubame.harm) === JSON.stringify(s.cars.tsubame.harm), 'it stays on the car over a reload');
  const all = c.bill('tsubame'),
    sum = total(all);
  ok(all.length === PARTS.length && all.filter(x => x.body).length === BODY.length, 'every part has its line');
  ok(
    all.every(x => says(x).length > 10 && x.cost > 0),
    'and its words',
  );
  s.cash = all[0].cost - 1;
  ok(!c.fixParts('tsubame', [all[0].part]).ok && s.cash === all[0].cost - 1, 'no money, no repair, nothing taken');
  s.cash = sum;
  ok(c.fixParts('tsubame', [all[0].part]).ok && s.cash === sum - all[0].cost && c.bill('tsubame').length === PARTS.length - 1, 'one part paid');
  ok(c.fixParts('tsubame', PARTS).ok && s.cash === 0 && !('harm' in s.cars.tsubame), 'the rest paid, and nothing left in the save');
  ok(!c.fixParts('tsubame', PARTS).ok, 'a sound car cannot be repaired');
}
for (const cash of [0, 1, 99, 1000, 50000, 1e6, 1e9]) {
  const n = towFee(cash);
  ok(n >= 0 && n <= Math.min(10000, cash * 0.1), `the truck, with ¥${cash}: ¥${n}`);
}
for (const id of CAR_IDS) {
  const n = total(bill({ harm: PARTS.map(p => (BODY.includes(p) ? 100 : 65)) }, CAR_STATS[id].price)),
    share = (n / CAR_STATS[id].price) * 100;
  ok(share < 6, `${id}: a whole wreck ¥${n}, ${share.toFixed(1)}% of the car`);
}
{
  const c = fresh();
  c.addCar('raiden');
  const p = c.salePrice('raiden');
  c.state.cars.raiden.harm = PARTS.map(() => 50);
  ok(c.salePrice('raiden') < p && c.salePrice('raiden') > 0, `sold with its dents: ¥${p}, then ¥${c.salePrice('raiden')}`);
}
process.exit(bad ? 1 : 0);
