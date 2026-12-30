// node tools/force.mjs : the police garage without a browser: prices, steps, which car is open when, what an upgrade does, saves good and broken,
// and that a night patrol with nothing bought is the one it always was. Exits with 1.
import { Career, EVENTS, specOf } from '../js/career.js';
import * as F from '../js/force.js';
import { HULL } from '../js/crash.js';
import { TOOLS, POLICE } from '../js/toolbox.js';
import { reads } from '../js/readable.js';
let bad = 0;
const ok = (what, v, more = '') => {
  if (!v) bad++;
  console.log(`${v ? 'ok ' : 'BAD'} ${what} ${more}`);
};
const patrols = EVENTS.filter(e => e.type === 'patrol'),
  copy = x => JSON.parse(JSON.stringify(x)),
  fresh = () => {
    const c = new Career();
    c.pickStarter('tsubame');
    c.state.cash = 1e8;
    return c;
  };
const c = fresh();
ok('nothing saved before the first', !('force' in c.state));
ok('every event its own car', patrols.every(e => F.unitFor(c.state, e, patrols) === (e.unit || 0)));
ok(
  'and the same car as ever',
  JSON.stringify(specOf(F.UNITS[0].like, F.UNITS[0].parts)) === JSON.stringify(specOf('royale', { engine: 2, tyres: 2, brakes: 2, nitro: 1 })) &&
    JSON.stringify(specOf(F.UNITS[1].like, F.UNITS[1].parts)) === JSON.stringify(specOf('suisei', { engine: 1, tyres: 2, brakes: 2, nitro: 1 })),
);
for (const u of F.UNITS) ok(`${u.id} has a hitbox and opens in time`, HULL[u.hull] && (u.need < patrols.length || u.rank < 10));
const base = specOf('royale');
ok('nothing bought: the very same spec, tool and knock', F.tuned(base, c.state) === base && F.better(TOOLS.spikes, c.state) === TOOLS.spikes && F.ram(c.state) === 1);
// buying
ok('no such part', !c.buyForce('wings').ok);
let cash = c.state.cash,
  sum = 0;
for (const k of F.KEYS)
  for (let i = 0; i < F.TOP; i++) {
    const p = F.price(c.state, k);
    sum += p;
    ok(`${k} step ${i + 1}`, p > 0 && c.buyForce(k).ok && F.level(c.state, k) === i + 1 && c.state.cash === cash - p, p.toLocaleString('en'));
    cash = c.state.cash;
  }
ok('not a fourth time', F.KEYS.every(k => !c.buyForce(k).ok) && c.state.cash === cash);
const poor = fresh();
poor.state.cash = 1000;
ok('too dear', !poor.buyForce('engine').ok && poor.state.cash === 1000 && !('force' in poor.state));
const top = F.tuned(base, c.state);
ok('all of it: quicker, and not absurd', top.power > base.power && top.power < base.power * 1.3 && top.gears.at(-1) > base.gears.at(-1) && top.grip > base.grip && top.grip < base.grip * 1.15);
ok('tools still rest longer than they work', POLICE.every(k => F.better(TOOLS[k], c.state).cool > (k === 'tracker' ? 25 : TOOLS[k].time)), POLICE.map(k => F.better(TOOLS[k], c.state).cool.toFixed(0)).join(' '));
// cars
const d = fresh();
ok('locked cars stay locked', !d.chooseForce('special').ok && !d.chooseForce('interceptor').ok && !('force' in d.state));
patrols.forEach((e, i) => {
  d.state.done[e.id] = { medal: 'bronze', best: 99 };
  const may = F.UNITS.filter((u, k) => F.open(d.state, k, patrols)).map(u => u.id);
  ok(`${i + 1} medals`, may.length === F.UNITS.filter(u => u.need <= i + 1 || F.rank(c.state, patrols) >= u.rank).length, may.join(' '));
});
ok('the special for every night', d.chooseForce('special').ok && patrols.every(e => F.UNITS[F.unitFor(d.state, e, patrols)].id === 'special'));
ok('it survives a save', new Career(copy(d.state)).state.force.car === 'special');
ok('back to their own', d.chooseForce('').ok && !('force' in d.state));
// saves
const again = new Career(copy(c.state));
ok('kept', JSON.stringify(again.state.force) === JSON.stringify(c.state.force), JSON.stringify(again.state.force));
ok('read back whole', reads(copy(c.state)));
for (const x of [null, 3, 'a', [], {}, { car: 'tank' }, { up: 4 }, { up: { engine: 99, wings: 2, bar: -1, radio: 'x' } }, { car: 'special', up: null }, { up: { engine: 1.7 } }]) {
  const v = new Career({ ...copy(c.state), force: x }).state.force;
  ok('broken save: ' + JSON.stringify(x), !v || ((!v.car || F.UNITS.some(u => u.id === v.car)) && Object.entries(v.up || {}).every(([k, n]) => F.KEYS.includes(k) && Number.isInteger(n) && n > 0 && n <= F.TOP)), JSON.stringify(v));
}
console.log(`all steps together ¥${sum.toLocaleString('en')}`);
console.log(bad ? `FAILED ${bad}` : 'ok');
process.exit(bad ? 1 : 0);
