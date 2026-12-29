// node tools/sell.mjs [SEQUENCES] : selling cars, in Node. Random sequences of buying, selling, parts, paint, found cars, pink slips,
// reloads and broken saves, through the real Career. A second, separate ledger says which cars there are and where every yen should be,
// and each step is compared with it. Exits with 1 on any failure.
import { Career, CAR_IDS, CAR_STATS, PART_IDS, RIVALS, EVENTS, START_CASH, carValue, ownedParts, specOf } from '../js/career.js';
import { FINDS, STEPS, DONE, FOUND, stepCost } from '../js/finds.js';
import * as history from '../js/history.js';
import { keeps } from '../js/sync.js';
import { reads } from '../js/readable.js';

const RUNS = +process.argv[2] || 3000,
  MOVES = 80;
let seed = 1;
const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
  int = n => Math.floor(rnd() * n),
  pick = l => l[int(l.length)],
  copy = o => JSON.parse(JSON.stringify(o));
const tally = {},
  count = k => (tally[k] = (tally[k] || 0) + 1),
  failures = [];
/** The same whatever order the keys stand in */
const sorted = o => JSON.stringify(o || null, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
let where = '';
const check = (ok, what) => {
  if (!ok) {
    count('FAILED');
    if (failures.length < 20) failures.push(`${where}: ${what}`);
  }
};
/** What the dealer should give, worked out again here from the price lists */
const price = (career, id) => {
  const c = career.state.cars[id],
    f = FINDS.find(x => x.car === id),
    all = carValue(id, ownedParts(c));
  const worth = f ? STEPS.reduce((a, _, k) => a + stepCost(CAR_STATS[f.model].price, k), 0) + Math.max(0, all - carValue(id, f.parts)) : all;
  return Math.round((worth * 0.6) / 1000) * 1000;
};
/** Nothing points at a car that is not there */
function sound(career, told) {
  const s = career.state,
    ids = Object.keys(s.cars);
  check(Number.isFinite(s.cash) && s.cash >= 0, 'money is a number, ' + s.cash);
  check(!ids.length || !!s.cars[s.current], 'the car driven is there, ' + s.current);
  check(!s.slip?.stake || !!s.cars[s.slip.stake.mine], 'the staked car is there');
  for (const id of ids) {
    check(Number.isFinite(career.rating(id).pi), 'rated ' + id);
    check(!!career.spec(id).power, 'spec ' + id);
  }
  for (const id of Object.keys(s.sold || {})) check(Object.hasOwn(CAR_STATS, id) && !CAR_STATS[id].myth, 'sold holds only real cars');
  for (const id of told) {
    const f = FINDS.find(x => x.car === id);
    if (f) check(!s.cars[id] && s.finds.at[f.id] === DONE, 'a sold find stays sold: ' + id);
  }
  career.rivalCar('riku');
  career.tokens;
  career.chapter();
}
function reload(career, told) {
  const saved = copy(career.toJSON()),
    next = new Career(copy(saved));
  const a = career.state,
    b = next.state;
  check(JSON.stringify(Object.keys(a.cars).sort()) === JSON.stringify(Object.keys(b.cars).sort()), `cars over a reload: ${Object.keys(a.cars)} / ${Object.keys(b.cars)}`);
  if (!a.slip?.stake) {
    check(a.cash === b.cash, `money over a reload: ${a.cash} / ${b.cash}`);
    check(sorted(a.sold) === sorted(b.sold), 'what was sold over a reload');
    check(reads(saved), 'this copy reads its own save whole');
  }
  sound(next, told);
  return next;
}

for (let run = 0; run < RUNS; run++) {
  seed = 1 + run * 7919;
  let career = new Career(),
    cash = START_CASH,
    // cars sold that were found: they must never come back
    told = new Set();
  career.pickStarter(pick(['momo', 'tsubame']));
  for (let move = 0; move < MOVES; move++) {
    where = `run ${run}, move ${move}`;
    const s = career.state,
      ids = Object.keys(s.cars),
      op = int(12);
    if (op === 0) {
      const id = pick(CAR_IDS),
        had = !!s.cars[id],
        r = career.buyCar(id);
      check(r.ok === (!had && cash >= CAR_STATS[id].price), 'buying ' + id);
      if (r.ok) {
        cash -= CAR_STATS[id].price;
        const c = s.cars[id];
        check(!Object.keys(c.parts).length && !c.had && !c.setup && !c.design && !c.snow, 'bought again, it is a new car');
        check(history.entries(c.tale).length === 1, 'with a new book');
        count('bought');
      }
    } else if (op <= 3) {
      const id = pick([...ids, ...ids, pick(CAR_IDS), 'find-momo', 'nonsense']),
        staked = s.slip?.stake?.mine === id || s.slip?.prize?.car === id,
        may = !!s.cars[id] && !CAR_STATS[id].myth && s.current !== id && ids.length > 1 && !staked,
        want = may ? price(career, id) : 0,
        before = may ? copy(s.cars[id]) : null,
        tokens = career.tokens,
        r = career.sellCar(id);
      check(r.ok === may, `selling ${id}: ${r.ok}, should be ${may} (${r.why})`);
      if (r.ok) {
        check(r.price === want, `price of ${id}: ${r.price}, not ${want}`);
        cash += want;
        check(!s.cars[id] && !!s.sold?.[id], 'gone, and kept as sold');
        check(!before.tale || s.sold[id].tale.l.startsWith(before.tale.l.split(' ')[0]), 'its story stays');
        check(history.entries(s.sold[id].tale).at(-1)?.kind === 'd', 'and ends with the sale');
        check(career.tokens >= tokens, 'no token is lost');
        if (id.startsWith('find-')) told.add(id);
        count('sold');
        if (id.startsWith('find-')) count('sold a found car');
      }
    } else if (op === 4 && ids.length) {
      career.select(pick(ids));
    } else if (op === 5 && ids.length) {
      const id = pick(ids),
        p = pick(PART_IDS),
        cost = career.partCost(id, p),
        lack = career.partLack(id, p),
        r = career.buyPart(id, p);
      if (r.ok) ((cash -= cost), count('part'));
      else check(cost == null || !!lack || cash < cost, 'a part refused for no reason: ' + r.why);
    } else if (op === 6) {
      // money from driving
      const n = int(8) * 250000;
      s.cash += n;
      cash += n;
    } else if (op === 7) {
      // a barn find, restored a step at a time
      const f = pick(FINDS);
      s.finds.at[f.id] ??= FOUND;
      const n = s.finds.at[f.id],
        r = career.restore(f.id);
      if (r.ok) ((cash -= r.cost), count('restored a step'));
      check(!(n >= DONE && r.ok), 'a finished find is not restored again');
    } else if (op === 8 && ids.length > 1) {
      const rival = pick(Object.keys(RIVALS).filter(r => !CAR_STATS[RIVALS[r].car].myth)),
        mine = pick(ids),
        n = career.stake(rival, mine, { car: RIVALS[rival].car, kept: { parts: {}, look: { paint: 0, wheels: 0, wing: 0, glow: 0 }, owned: [] } });
      if (n) {
        check(!career.sellCar(mine).ok, 'the car on the line cannot be sold');
        career.settle(n, pick(['win', 'lose', 'void']));
        count('pink slip');
        for (const id of Object.keys(s.cars)) told.delete(id);
        if (s.slip?.prize) {
          const car = s.slip.prize.car,
            kept = s.slip.prize.kept,
            waiting = s.current !== car && !!s.cars[car];
          if (waiting) check(!career.sellCar(car).ok, 'a car a pink slip is waiting on cannot be sold');
          const choice = pick(['money', 'look']);
          if (choice === 'money') cash += carValue(car, ownedParts(kept));
          career.take(choice);
        }
        cash = career.state.cash;
      }
    } else if (op === 9) {
      career = reload(career, told);
    } else if (op === 10 && ids.length) {
      const id = pick(ids),
        def = career.setupDefaults(id),
        key = pick(Object.keys(def));
      career.setSetup(id, key, def[key] * pick([0.9, 1, 1.1]));
    }
    check(career.state.cash === cash, `money: ${career.state.cash}, the ledger says ${cash}`);
    sound(career, told);
  }
  reload(career, told);
}

// ---------------------------------------------------------------- old and broken saves
where = 'old save';
const old = { cash: 500000, fans: 3, cars: { momo: { parts: { engine: 2 } }, tsubame: {} }, current: 'momo' };
let c = new Career(copy(old));
check(!('sold' in c.state), 'an old save gains nothing');
check(keeps(old, c.toJSON()), 'and loses nothing');
where = 'broken save';
const junk = [null, 5, 'x', [], {}, { momo: 7 }, { nonsense: {} }, { gekko: { tale: 'no' } }, { __proto__: 1, toString: {} }, { momo: { tale: { s: 'a', l: 7 } } }, { [CAR_IDS[0]]: null }, { 'mouth': {} }];
for (const sold of junk) {
  c = new Career({ ...copy(old), sold });
  check(c.owns('momo') && c.owns('tsubame') && c.state.cash === 500000, 'nothing is lost over ' + JSON.stringify(sold));
  sound(c, new Set());
  reload(c, new Set());
}
// a save that says both: the car in the garage wins
c = new Career({ cars: { 'find-momo': {} }, sold: { 'find-momo': {} }, finds: { at: { momo: DONE } } });
check(c.owns('find-momo'), 'a car that is in the garage stays there');
// sold while other things remember it: notes, Gen's night, tonight's list
where = 'references';
c = new Career({ ...copy(old), cash: 0, gen: { left: 100, cars: {}, fit: { tsubame: { aim: 'grip', from: {}, to: {} } } }, notes: { [EVENTS[0].id]: { n: 1, car: 'tsubame', cls: 'D' } } });
check(c.sellCar('tsubame').ok, 'sold');
check(!c.state.gen?.fit?.tsubame, 'Gen forgets it');
reload(c, new Set());
check(new Career(c.toJSON()).state.notes?.[EVENTS[0].id]?.car === 'tsubame', 'the note keeps the car');
check(!new Career({ cars: { momo: {} }, current: 'momo' }).sellCar('momo').ok, 'the only car stays');

console.log(Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', '));
if (failures.length) console.log(failures.join('\n'));
console.log(tally.FAILED ? `${tally.FAILED} FAILED` : `sell: all right over ${RUNS} sequences of ${MOVES} moves`);
process.exit(tally.FAILED ? 1 : 0);
