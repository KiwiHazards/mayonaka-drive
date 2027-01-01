// node tools/mastery.mjs [SHOW=1]
// Car mastery (js/mastery.js) without the game: the data of every car, levels, gifts paid once, the choice, the last test, sets, saves old, new and
// broken, cars sold, found, won and lent, and how long it takes. Exits with 1.
import { Career, CAR_STATS, eventById } from '../js/career.js';
import * as M from '../js/mastery.js';
import { EFFECTS } from '../js/perks.js';
import { perkOf } from '../js/rise.js';
import { reads } from '../js/readable.js';
import { race } from '../js/rise-ui.js';
import { modelOf } from '../js/finds.js';
import { goals } from '../js/carbook.js';

let bad = 0;
const ok = (v, t) => v || (bad++, console.log('BAD', t)),
  same = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), `${t}: ${JSON.stringify(a)} for ${JSON.stringify(b)}`),
  back = c => ok(reads(JSON.parse(JSON.stringify(c.toJSON()))), 'the save cannot be read back'),
  fresh = (id = 'momo') => {
    const c = new Career(null);
    c.pickStarter?.(id);
    if (c.state.current !== id) (c.addCar(id), c.select(id));
    return c;
  };

// ---------------------------------------------------------------- the data
ok(M.IDS.length === 25 && M.SHELF.length === 22, 'cars on the shelf');
const words = new Set();
for (const id of M.IDS) {
  const r = M.rowOf(id),
    t = M.testOf(id);
  ok(r, 'no row for ' + id);
  ok(r.likes.length === 2 && r.likes.every(k => M.LIKES[k]), 'likes of ' + id);
  for (const e of [r.own, ...r.pick]) ok(EFFECTS[e], `${id}: no effect ${e}`);
  ok(new Set([r.own, ...r.pick]).size === 3, 'the same effect twice on ' + id);
  ok(r.horn.length > 1 && r.horn.every(f => f > 180 && f < 1200), 'horn of ' + id);
  ok(['pop', 'flutter'].includes(r.pipe), 'pipe of ' + id);
  for (const w of [r.hello, r.done, t.name, t.jp, t.data.goal]) {
    ok(w && !words.has(w) && !/[—–]/.test(w), `${id}: missing, said twice or with a dash: ${w}`);
    words.add(w);
  }
  ok(r.hello.length < 120 && r.done.length < 130 && t.data.goal.length < 130, 'too long: ' + id);
  for (let n = 1; n <= 10; n++) ok(!/undefined|NaN/.test(M.stepText(id, n)), `${id} step ${n}: ${M.stepText(id, n)}`);
  ok(M.gift(id, 3) >= 30000 && M.gift(id, 9) > M.gift(id, 3) && M.gift(id, 10) <= 1500000 && M.gift(id, 10) >= M.gift(id, 9), 'gifts of ' + id);
  // the test can be made, and keeps nothing that belongs to the event it borrows
  const ev = race({ ...t, ...(t.to ? { to: { ...eventById(t.like).to, ...t.to } } : null) });
  ok(ev.rise === 'mastery' && ev.id === 'mastery-' + id, 'race of ' + id);
  for (const k of ['only', 'duty', 'unit', 'from', 'train', 'myth', 'shadow', 'least', 'needFans']) ok(ev[k] == null, `${id} still has ${k}`);
  ok(ev.type !== 'race' || ev.rivals.length > 1, 'rivals of ' + id);
  ok(!['drift', 'jump'].includes(ev.type) || ev.target[0] === ev.data.target, 'target of ' + id);
}
const tests = new Set(M.IDS.map(id => M.testOf(id).like));
ok(tests.size === M.IDS.length, 'two cars have the same last test');

// ---------------------------------------------------------------- levels
{
  const c = fresh(),
    s = c.state,
    cash = s.cash;
  ok(!s.rise && M.levelOf(s, 'momo') === 0 && !M.perks(s).nearnos, 'something before the first metre');
  let got = 0,
    levels = 0,
    fans = s.fans;
  for (let i = 0; i < 5000 && M.levelOf(s, 'momo') < 10; i++) {
    const before = s.cash,
      out = M.learn(s, 0.9);
    if (out) {
      levels += out.to - out.from;
      got += out.cash;
      ok(s.cash - before === out.cash, 'money that nobody was told of');
      back(c);
    }
  }
  ok(levels === 10, 'levels ' + levels);
  same(got, M.gift('momo', 3) + M.gift('momo', 9), 'gifts on the way');
  ok(s.cash === cash + got && s.fans > fans, 'the account');
  ok(!M.learn(s, 400) && s.cash === cash + got, 'something past the last level');
  // points fall by a rewind: nothing twice, and the level stays
  s.rise.mastery.c.momo.x = 100;
  ok(M.levelOf(s, 'momo') === 10, 'a level lost');
  for (let i = 0; i < 40; i++) M.learn(s, 300);
  ok(s.cash === cash + got, 'paid twice after a rewind');
  // the choice
  ok(!M.choose(s, 'momo', 3) && !M.choose(s, 'tsubame', 1), 'a choice that is not there');
  ok(M.waiting(s).includes('momo'), 'nothing waits');
  M.choose(s, 'momo', 1);
  const [a, b] = M.rowOf('momo').pick;
  ok(M.perks(s)[a] && !M.perks(s)[b], 'the first choice');
  M.choose(s, 'momo', 2);
  ok(M.perks(s)[b] && !M.perks(s)[a], 'the second choice');
  back(c);
  // only in that car
  c.addCar('tsubame');
  c.select('tsubame');
  same(M.perks(s), {}, 'a gift in another car');
  c.select('momo');
  // the last test
  ok(M.master(s, 'tsubame') === null, 'a test won at level 0');
  const n = s.cash,
    out = M.master(s, 'momo');
  ok(out.first && out.paint && s.cash === n + M.gift('momo', 10), 'the prize');
  same(M.master(s, 'momo'), { first: false, cash: 0, fans: 0, paint: false, set: null }, 'a second win');
  ok(s.cash === n + M.gift('momo', 10), 'paid twice');
  same(M.paints(s), [15], 'the paint');
  ok(M.perks(s)[a] && M.perks(s)[b], 'both choices once mastered');
  ok(c.worn('momo').frame === 4, 'the gold frame');
  M.toggleFrame(s, 'momo');
  ok(c.worn('momo').frame !== 4, 'the frame stays on');
  back(c);
  // sold: gone from the garage, still known; bought again: nothing twice
  c.select('tsubame');
  const known = JSON.stringify(s.rise.mastery);
  if (c.sellCar) c.sellCar('momo');
  delete s.cars.momo;
  ok(JSON.stringify(s.rise.mastery) === known && M.mastered(s, 'momo') && !M.ownedOf(s, 'momo'), 'a sold car forgotten');
  back(c);
  c.addCar('momo');
  c.select('momo');
  const m = s.cash;
  for (let i = 0; i < 20; i++) M.learn(s, 400);
  M.master(s, 'momo');
  ok(s.cash === m, 'paid again for a car bought again');
}
// a find is the car it is
{
  const c = fresh('tsubame'),
    s = c.state;
  ok(modelOf('find-momo') === 'momo', 'finds');
  s.cars['find-momo'] = JSON.parse(JSON.stringify(s.cars.tsubame));
  s.current = 'find-momo';
  M.learn(s, 100);
  ok(M.levelOf(s, 'momo') === 1 && M.levelOf(s, 'find-momo') === 1, 'a found car learns alone');
  ok(M.ownedOf(s, 'momo') === 'find-momo', 'the found car for the test');
  s.current = 'tsubame';
  same(M.perks(s), {}, 'its gift elsewhere');
}
// ---------------------------------------------------------------- saves
{
  // an old save: the kilometres of the book count, once
  const c = fresh('kagero'),
    s = c.state;
  s.cars.kagero.tale = { k: 180, n: 9 };
  c.addCar('momo');
  s.cars.momo.tale = { k: 12 };
  const lv = M.levelOf(s, 'kagero');
  ok(lv >= 4 && lv < 10, 'an old car at ' + lv);
  ok(!s.rise, 'looking has written something');
  const cash = s.cash,
    { old } = M.open(s);
  ok(old.cars === 2 && s.cash === cash + old.cash && old.cash > 0, 'the gifts of an old save');
  ok(!M.open(s).old && s.cash === cash + old.cash, 'credited twice');
  back(c);
  s.cars.kagero.tale.k = 9000;
  ok(M.levelOf(s, 'kagero') === lv, 'credited again as the book grows');
  const huge = fresh('kagero');
  huge.state.cars.kagero.tale = { k: 1e9 };
  ok(M.levelOf(huge.state, 'kagero') === 9, 'the last level is to be driven: ' + M.levelOf(huge.state, 'kagero'));
  ok(goals(s, 'kagero').length > 0, 'the car book');
  // begun, and nothing in it
  const e = fresh('gekko');
  ok(M.open(e.state).old === null && e.state.rise.mastery.v === 1, 'an empty start');
  back(e);
}
{
  const junk = [undefined, null, 7, 'x', [], {}, { c: 5 }, { c: [] }, { v: 1, c: { momo: 3, nobody: { x: 5 }, tsubame: { x: -5, g: 99, p: 9, m: true }, kagero: { x: NaN, g: '4' }, __proto__: { x: 3 } } }, { v: 1, c: { suisei: { x: 1e99, g: 3.7, p: 1, m: 1, f: 1, s: 1 } } }];
  for (const j of junk) {
    const out = M.clean(j);
    same(M.clean(out), out, 'cleaned twice');
    const c = new Career({ ...JSON.parse(JSON.stringify(fresh().toJSON())), rise: { mastery: j } });
    for (const id of M.IDS) ok(M.levelOf(c.state, id) >= 0 && Number.isFinite(M.standing(c.state, id).share), 'level of ' + id);
    M.perks(c.state);
    M.learn(c.state, 50);
    back(c);
  }
  same(M.clean({ v: 1, c: { suisei: { x: 1e99, g: 3.7, p: 1, m: 1, f: 1, s: 1 } } }).c.suisei, { x: M.FULL, g: 3 }, 'what level 3 may have');
  const full = { v: 1, c: Object.fromEntries(M.IDS.map(id => [id, { x: M.FULL, g: 10, p: 2, m: 1, s: 1, f: 1 }])) };
  same(M.clean(full), full, 'a full save');
  console.log(`everything mastered: ${JSON.stringify(full).length} bytes of save`);
}
// ---------------------------------------------------------------- sets
{
  const c = fresh(),
    s = c.state,
    opened = [];
  M.open(s);
  M.SHELF.forEach((id, i) => {
    s.rise.mastery.c[id] = { x: M.FULL, g: 10 };
    const o = M.master(s, id);
    if (o.set) opened.push([i + 1, o.set.name]);
  });
  same(opened, [[3, 'Three keys'], [6, 'Six keys'], [12, 'Twelve keys'], [22, 'The whole board']], 'the keys');
  s.current = 'tsubame';
  ok(M.perks(s).forgive === 1 && M.perks(s).cash >= 0.05, 'what they give');
  for (const [k, v] of Object.entries(M.perks(s))) {
    const e = EFFECTS[k];
    ok(e && Number.isFinite(v), 'effect ' + k);
    ok(Math.abs(perkOf(s, k)) > 0, 'an effect that is not asked for: ' + k);
  }
  c.addCar('mame');
  s.current = 'mame';
  s.rise.mastery.c.mame = { x: 0, g: 0 };
  M.learn(s, 10, []);
  ok(Math.abs(s.rise.mastery.c.mame.x - 13.3) < 0.01, 'learning faster');
  back(c);
}
// ---------------------------------------------------------------- how long: an evening of ordinary driving, twenty minutes at a time
{
  const rows = [];
  for (const id of M.IDS) {
    const c = fresh(M.SHELF.includes(id) ? id : 'momo'),
      s = c.state,
      top = (CAR_STATS[id].real || CAR_STATS[id].top || 200) / 3.6,
      likes = M.rowOf(id).likes,
      v = Math.min(45, 0.42 * top), // the mean of an open road with traffic
      when = [];
    s.current = id;
    s.cars[id] ||= { parts: {} };
    let t = 0;
    for (; t < 7200 && M.levelOf(s, id) < 10; t += 5) {
      const tags = t % 60 < 25 ? [likes[0]] : [];
      M.learn(s, ((v * 5) / 1000) * M.kmWorth(id), tags);
      if (t % 45 === 0) M.learn(s, M.GAIN.near, []);
      if (t % 90 === 0) M.learn(s, 500 * M.GAIN.slide, likes.includes('slide') ? ['slide'] : []);
      if (t % 180 === 0) M.learn(s, 25, []); // a chain
      if (t % 480 === 0 && t) M.learn(s, M.GAIN.medal.silver + M.GAIN.first, [likes[1]]);
      if (t % 700 === 0 && t) M.learn(s, M.GAIN.dare + M.GAIN.star, []);
      while (when.length < M.levelOf(s, id)) when.push(t);
    }
    rows.push([id, when]);
    ok(when[0] <= 420 && when.length === 10 && when[9] > 1200 && when[9] < 5400, `${id}: levels after ${when.map(x => Math.round(x / 60)).join(' ')} min`);
  }
  if (process.argv.includes('SHOW=1')) for (const [id, w] of rows) console.log(id.padEnd(10), w.map(x => (x / 60).toFixed(0).padStart(3)).join(' '), 'min');
  const all = rows.map(r => r[1][9] / 60);
  console.log(`level 1 after ${Math.min(...rows.map(r => r[1][0] / 60)).toFixed(1)} to ${Math.max(...rows.map(r => r[1][0] / 60)).toFixed(1)} min, level 10 after ${Math.min(...all).toFixed(0)} to ${Math.max(...all).toFixed(0)} min; all of them ${(all.reduce((a, b) => a + b) / 60).toFixed(1)} h`);
}
console.log(bad ? `${bad} FAILED` : 'mastery: all right');
process.exit(bad ? 1 : 0);
