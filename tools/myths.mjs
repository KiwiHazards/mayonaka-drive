// node tools/myths.mjs : the three cars nobody sells (js/myths.js). Ratings, the trials, the keepers, the duel that wins the car, extreme
// modifications, saves old and broken, and that nothing sells, stakes or upgrades them the ordinary way. A few seconds, no browser.
import { Career, CAR_IDS, CAR_STATS, CLASSES, EVENTS, RIVALS, TRAPS, PART_IDS, eventById, ratingOf, specOf, carValue } from '../js/career.js';
import { MYTHS, MOD_IDS, digits, progress, tuneKeeper } from '../js/myths.js';
import { canStake } from '../js/slips.js';
import { FINDS, DONE } from '../js/finds.js';
let bad = 0, n = 0;
const ok = (v, t) => { n++; if (!v) { bad++; console.log('FAIL ' + t); } return v; },
  ALL = { m1: 1, m2: 1, m3: 1, m4: 1 },
  gold = { medal: 'gold', best: 100 };

// ---------- ratings: past X, two digits, and only these cars
for (const id of CAR_IDS) {
  const top = ratingOf(id, { ...Object.fromEntries(PART_IDS.map(p => [p, 4])), swap: 1 });
  ok(top.pi <= 999 && CLASSES.indexOf(top.class) <= CLASSES.indexOf('X'), `${id} stays in X: ${top.pi}`);
}
let last = 0;
for (const m of MYTHS) {
  const a = ratingOf(m.id), b = ratingOf(m.id, ALL);
  ok(a.pi > 1000 && b.pi > a.pi && b.pi <= 1199 && a.pi > last, `${m.id} ${a.pi} ${b.pi}`);
  ok(digits(a.pi).length === 2 && digits(b.pi).length === 2, 'two digits');
  ok(a.class === (a.pi >= 1100 ? 'ZZ' : 'YY'), 'class follows the number');
  for (const p of MOD_IDS) ok(ratingOf(m.id, { [p]: 1 }).pi > a.pi, `${m.id} ${p} makes it stronger`);
  last = a.pi;
  console.log(`${m.name.padEnd(15)} ${a.class} ${digits(a.pi)}  to  ${b.class} ${digits(b.pi)}   ${Math.round(specOf(m.id).power / 745.7)} to ${Math.round(specOf(m.id, ALL).power / 745.7)} hp`);
}
ok(digits(999) === '999' && digits(1000) === '00' && digits(1107) === '07', 'digits');
ok(!Object.keys(CAR_STATS).some(k => CAR_STATS[k].myth), 'not among the seven');

// ---------- the way there
const chapter = k => Object.fromEntries(EVENTS.filter(e => e.boss && e.chapter < k).map(e => [e.id, gold])),
  // only events that count as golds for the trial, never the duels of the keepers
  goldsTo = k => Object.fromEntries(EVENTS.filter(e => !e.myth && !e.least).slice(0, k).map(e => [e.id, gold])),
  full = { escapes: 10, driftBest: 6000, skillBest: 15000, topKmh: 380 },
  traps = Object.fromEntries(TRAPS.map(t => [t.id, 999])),
  finds = { at: Object.fromEntries(FINDS.map(f => [f.id, DONE])) },
  base = { cash: 5e8, fans: 1e6, cars: { gekko: {} }, current: 'gekko' };
const fresh = new Career({ ...base });
for (const m of MYTHS) ok(fresh.mythState(m.id) === 'unheard' && fresh.status(m.event).status === 'locked' && !fresh.eligible(m.event).ok, 'nothing at the start');
const third = new Career({ ...base, done: chapter(3) });
ok(third.chapter() === 3 && third.mythState('shuten') === 'trials' && third.mythState('hannya') === 'unheard', 'heard of in chapter 3');
const rec = Object.fromEntries(Object.keys(RIVALS).slice(0, 4).map(r => [r, [3, 0]]));
const c = new Career({ ...base, done: { ...chapter(6), ...goldsTo(60) }, stats: full, traps, finds, rec, proto: { runs: 3 } });
for (const m of MYTHS) console.log(m.id, progress(m.id, c.state).rows.map(r => `${r.have}/${r.need}`).join(' '), c.mythState(m.id));
ok(c.mythState('shuten') === 'called' && c.mythState('hannya') === 'called', 'two keepers call');
ok(c.mythState('kaguya') !== 'called', 'the third waits for the others');
ok(c.mythCall() === 'shuten' && c.mythCall() === 'hannya' && c.mythCall() === null, 'each says so once');
ok(new Career(JSON.stringify(c.toJSON())).mythCall() === null, 'and not again after a reload');

// ---------- winning, losing
const win = (k, id, won = true) => k.finish(id, { won, place: won ? 1 : 2, time: 100, score: 0 });
const l = win(c, 'myth1', false);
ok(!c.owns('shuten') && c.mythState('shuten') === 'called', 'a lost duel can be tried again');
const r = win(c, 'myth1');
ok(c.owns('shuten') && c.state.current === 'gekko' && r.unlocked.some(u => u.kind === 'car'), 'the duel wins the car: ' + JSON.stringify(r.unlocked.map(u => u.name)));
ok(EVENTS.filter(e => e.least === 'YY').every(e => c.status(e.id).status === 'open') && r.unlocked.some(u => u.id === 'parade1'), 'the parade opens');
ok(!c.eligible('parade1').ok, 'and not for a gekko');
ok(c.select('shuten').ok && c.eligible('parade1').ok && c.parClass(eventById('parade2')) === 'YY' && c.parClass(eventById('clock1')) === 'S', 'but for this');
win(c, 'myth2');
for (const id of ['zero1', 'zero2', 'zero3', 'zero4', 'zero5', 'zero6']) c.state.done[id] = gold;
ok(c.mythState('kaguya') === 'called', 'then the last keeper calls: ' + JSON.stringify(progress('kaguya', c.state).rows.map(r => [r.have, r.need])));
win(c, 'myth3');
ok(c.owns('kaguya'), 'all three');
const cash = c.state.cash, cars = Object.keys(c.state.cars).length;
win(c, 'myth3');
ok(Object.keys(c.state.cars).length === cars && c.state.cash >= cash, 'a second win gives no second car');

// ---------- modifications
c.state.cash = 1e9;
const before = c.tokens;
ok(before > 4, 'tokens to spend: ' + before);
ok(!c.buyPart('shuten', 'engine').ok && !c.buyMod('gekko', 'm1').ok && !c.buyMod('shuten', 'm9').ok, 'nothing mixes');
ok(c.partCost('shuten', 'engine') === null, 'no ordinary part has a price');
const pay = c.state.cash, b1 = c.buyMod('shuten', 'm1');
ok(b1.ok && c.tokens === before - 1 && pay - c.state.cash === MYTHS[0].mods[0].price && c.level('shuten', 'm1') === 1, 'one paid for');
ok(!c.buyMod('shuten', 'm1').ok, 'once');
const on = c.rating('shuten').pi;
ok(c.fitPart('shuten', 'm1', 0).ok && c.rating('shuten').pi < on && c.fitPart('shuten', 'm1', 1).ok && c.rating('shuten').pi === on, 'on and off for nothing');
ok(carValue('shuten', { m1: 1 }) > carValue('shuten', {}), 'worth more');
const again = new Career(JSON.stringify(c.toJSON()));
ok(JSON.stringify(new Career(JSON.stringify(again.toJSON())).toJSON()) === JSON.stringify(again.toJSON()) && again.state.cash === c.state.cash && again.tokens === c.tokens && again.level('shuten', 'm1') === 1, 'kept in the save');
const poor = new Career(JSON.stringify(c.toJSON()));
poor.state.cash = 5;
ok(!poor.buyMod('shuten', 'm2').ok && poor.tokens === c.tokens, 'no money, no token gone');

// ---------- what may not happen
ok(!c.buyCar('hannya').ok && !new Career({ ...base }).buyCar('shuten').ok, 'not for sale');
ok(!canStake(c, 'riku', 'shuten').ok, 'not on the line');
const cheat = new Career({ ...base, cars: { gekko: { parts: { m1: 1 } }, kaguya: { parts: ALL } }, current: 'kaguya' });
ok(!cheat.owns('kaguya') && cheat.state.current === 'gekko' && !cheat.level('gekko', 'm1'), 'a save cannot just say so');
const lost = new Career({ ...base, done: { ...chapter(5), myth1: gold } });
ok(lost.owns('shuten'), 'won and missing: given back');
const mixed = new Career({ ...base, done: { myth1: gold }, cars: { gekko: {}, shuten: { parts: { engine: 4, swap: 1, m2: 7, m3: 'x', m4: 1 } } } });
ok(!mixed.level('shuten', 'engine') && !mixed.level('shuten', 'swap') && !mixed.level('shuten', 'm3') && mixed.level('shuten', 'm4') === 1, 'only its own: ' + JSON.stringify(mixed.state.cars.shuten.parts));

// ---------- keepers: a race for any car
for (const id of ['momo', 'gekko']) for (const m of MYTHS) {
  const me = specOf(id), k = specOf(m.id, ALL), g = k.gears.length;
  tuneKeeper(k, me);
  ok(Math.abs(k.power / k.mass / (me.power / me.mass) - 1.03) < 1e-6 && k.grip < me.grip && k.gears.length === g && Object.values(k).flat().every(v => typeof v !== 'number' || Number.isFinite(v)), `${m.keeper} against ${id}`);
}
for (const m of MYTHS) ok(eventById(m.event).rivals[0] === m.keeper && RIVALS[m.keeper].car === m.id, m.event);
console.log(`${n} checks, ${bad ? bad + ' FAILED' : 'all passed'}`);
process.exit(bad ? 1 : 0);
