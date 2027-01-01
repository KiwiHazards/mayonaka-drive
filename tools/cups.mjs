// Night cups without the game: points, ties, tables, the rounds, the save through every round, leaving and closing at each moment, broken
// saves, pay exactly once. node tools/cups.mjs (exits with 1)
import { CLASSES, CAR_IDS, Career, EVENTS, RIVALS, eventById } from '../js/career.js';
import * as K from '../js/cups.js';
import { CUP_FACES as cupFaceIds } from '../js/cup-faces.js';
import { reads } from '../js/readable.js';
import { courseTrack, openRects, limits } from '../js/cityrace.js';
import { courseOpen, fences, streets } from '../js/net.js';

let bad = 0,
  n = 0;
const ok = (v, what) => {
  n++;
  if (!v) {
    bad++;
    console.log('FAIL', what);
  }
  return v;
};
let seed = 7;
const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
  shuffle = () => {
    const a = [...'012345'];
    for (let i = 5; i; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.join('');
  };
const all = (upTo = 5) => Object.fromEntries(EVENTS.filter(e => e.chapter <= upTo).map(e => [e.id, { medal: 'gold', best: 0 }])),
  fresh = (car = 'tsubame', upTo = 5) => new Career({ cash: 1e6, fans: 0, cars: { [car]: {} }, current: car, done: all(upTo) }),
  again = c => new Career(JSON.stringify(c.state)),
  flat = o => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, flat(o[k])])) : o), // keys in any order
  same = (a, b) => JSON.stringify(flat(a)) === JSON.stringify(flat(b));

// ---------- data ----------
const events = JSON.stringify(EVENTS);
ok(K.CUPS.length === 7 && new Set(K.CUPS.map(c => c.id)).size === 7, 'seven cups');
ok(K.CUPS.map(c => c.id).join() === 'sodium,neon,touge,wangan,moonrise,oldtown,snowsea', 'the new ones at the end');
for (const [i, c] of K.CUPS.entries()) {
  ok(c.field.length === 5 && new Set(c.field.map(f => f[0])).size === 5, `${c.id}: five different rivals`);
  ok(CLASSES.includes(c.cls) && c.rounds.length === [3, 4, 3, 4, 5, 3, 3][i], `${c.id}: class and rounds`);
  ok(c.pay[0] > c.pay[1] && c.pay[1] > c.pay[2] && c.fans.length === 3, `${c.id}: pay falls by place`);
  const least = Math.min(...EVENTS.filter(e => e.chapter === c.chapter && e.reward?.cash).map(e => e.reward.cash));
  ok(c.pay[2] >= least, `${c.id}: third pays ${c.pay[2]}, the cheapest event of its chapter ${least}`);
  for (const [id, form] of c.field) {
    ok(RIVALS[id] && K.FORM[form], `${c.id}: ${id} ${form}`);
    ok(cupFaceIds.includes(id), `${id} has a portrait`);
    // the car they race fits the class of the cup
    ok(CLASSES.indexOf(fresh().rivalRating(id).class) <= CLASSES.indexOf(c.cls), `${c.id}: the car of ${id} fits class ${c.cls}`);
  }
  for (const [j, r] of c.rounds.entries()) {
    ok(/^[A-Z][^—–]*[a-z]$/.test(r.name) && r.jp, `${c.id} ${j + 1}: name`);
    ok(c.base[r.kind === 'ring' && r.rain ? 'wet' : r.kind], `${c.id} ${j + 1}: a pace for ${r.kind}`);
    if (r.kind === 'street') {
      streets.open = courseOpen(r);
      const t = courseTrack(r);
      ok(Math.abs(t.finish - t.start - r.dist) < 3, `${c.id} ${j + 1}: ${r.dist} m, is ${(t.finish - t.start).toFixed(0)}`);
      ok(Math.min(...limits(t.line, openRects()).map(a => a[1] - a[0])) > 8, `${c.id} ${j + 1}: wide enough`);
      ok(fences(streets.open).length > 0, `${c.id} ${j + 1}: fenced`);
      streets.open = null;
    } else if (r.type === 'time') ok(Math.abs(Math.abs(r.to.s - r.s) - r.dist) < 1 && Math.sign(r.to.s - r.s) === r.dir, `${c.id} ${j + 1}: length`);
  }
}
for (const id of new Set(K.CUPS.flatMap(c => c.field.map(f => f[0]))))
  for (const done of [['123450'], ['012345']])
    for (const c of K.CUPS) {
      const q = K.says(c, done, 3);
      ok(q && q.text && !/[—–]/.test(q.text) && q.ahead === (done[0] !== '012345'), `${c.id}: a line`);
    }
ok(K.says(K.CUPS[0], [], 1) === null, 'nothing to say before the first round');

// ---------- points and ties ----------
let t = K.table(['012345', '102345', '012345']);
ok(t[0].who === 0 && t[0].points === 27 && t[1].points === 24 && t[1].gap === 3 && t[5].points === 3, 'points add up');
// two rounds, first and third against second and second: 15 to 14. first and fourth against second and third is not level either
t = K.table(['0123', '1023'].map(s => s + '45'));
ok(t[0].points === 17 && t[1].points === 17 && t[0].who === 1, 'level with the same places: the last round decides');
// 10 + 2 = 12 against 5 + 7 = 12: one win counts for more
t = K.table(['012345', '231405']);
const a0 = t.find(r => r.who === 0),
  a1 = t.find(r => r.who === 1);
ok(a0.points === 12 && a1.points === 12 && a0.place < a1.place, 'level on points: the one with a win is in front');
t = K.table(['12345']);
ok(t.at(-1).who === 0 && t.at(-1).points === 0 && t.at(-1).places[0] === -1 && t[0].points === 10, 'a round you left: nothing for you, points for them');
for (let i = 0; i < 3000; i++) {
  const done = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => (rnd() < 0.2 ? shuffle().replace('0', '') : shuffle())),
    rows = K.table(done);
  ok(rows.length === 6 && rows.every((r, k) => r.place === k + 1 && (!k || rows[k - 1].points >= r.points) && r.gap === rows[0].points - r.points), 'table in order');
  ok(rows.reduce((a, r) => a + r.points, 0) === done.reduce((a, o) => a + (o.length === 6 ? 28 : 27), 0), 'no points lost');
  ok(same(rows, K.table([...done])), 'the same every time');
}
ok(K.byTime(100, [99, 101, 102, 103, 104]) === '102345' && K.byTime(null, [5, 4, 3, 2, 1]) === '543210', 'order by times');

// ---------- rounds as events ----------
for (const cup of K.CUPS) {
  const c = fresh('tsubame');
  ok(K.enter(c, cup.id, 'tsubame', 1234).ok, `${cup.id}: enter`);
  const seen = new Set();
  for (let i = 0; i < cup.rounds.length; i++) {
    const e = K.raceFor(c.state),
      b = K.raceFor(again(c).state);
    ok(same(e, b), `${e.id}: the same race after a reload`);
    ok(!eventById(e.id) && !seen.has(e.id) && e.late, `${e.id}: not one of the events`);
    seen.add(e.id);
    if (e.type === 'race') ok(e.rivals.length === 5 && Object.keys(e.skills).length === 5 && e.dist > 3000, `${e.id}: a field`);
    else {
      // the long roads of the big map take longer: by their speed there
      const fair = x => (e.far ? e.dist / x > 15 && e.dist / x < 70 : x > 30 && x < 200);
      ok(e.times.length === 5 && e.times.every(fair) && !e.rivals.length, `${e.id}: times ${e.times.map(Math.round)}`);
      const quick = new Career(JSON.stringify(c.state));
      quick.state.cars.tsubame.setup = { final: 5 };
      ok(same(K.raceFor(quick.state).times, e.times), `${e.id}: their times do not follow your setup`);
      quick.state.cars.tsubame.parts = { engine: 3, tyres: 3 };
      ok(K.raceFor(quick.state).times.every((x, j) => x < e.times[j]), `${e.id}: parts bring them along a little`);
    }
    K.settle(c.state, shuffle());
  }
}
for (let g = -200; g < 600; g += 5) ok(K.follow(g) <= 1.03 && K.follow(g) >= 0.9 && K.follow(g) >= K.follow(g + 5), 'following');

// ---------- the two cups on the big map ----------
{
  const far = c => K.CUP[c].rounds.filter(r => r.far);
  ok(far('oldtown').length === 2 && far('snowsea').length === 3, 'rounds out there');
  for (const r of [...far('oldtown'), ...far('snowsea')]) {
    const e = EVENTS.find(x => x.far && x.road === r.road && x.s === r.s && x.to?.s === r.to.s);
    ok(e && e.dist === r.dist && (e.dir || 1) === r.dir && e.ease === r.ease && e.di === r.di, `${r.name}: as a time event there`);
  }
  ok(K.CUP.oldtown.chapter === 4 && K.CUP.oldtown.cls === 'B' && K.CUP.snowsea.chapter === 5 && K.CUP.snowsea.cls === 'A', 'chapters and classes');
  const c = fresh('tsubame');
  ok(!K.waits(c, K.CUP.snowsea) && !K.CUP.snowsea.after, 'snow and sea needs no finale');
  ok(!!K.waits(fresh('tsubame', 2), K.CUP.oldtown) && !!K.waits(fresh('tsubame', 3), K.CUP.snowsea), 'and they wait for their chapter');
  for (const id of ['oldtown', 'snowsea']) {
    const s = { id, car: 'tsubame', n: 5, done: ['012345', '102345'] };
    ok(same(K.cleanCup(s, c.state.cars), s), `${id}: a cup under way is kept`);
    ok(!K.cleanCup({ ...s, car: 'gekko' }, c.state.cars), `${id}: not without its car`);
    ok(same(K.cleanCups({ [id]: [2, 3, 0] }), { [id]: [2, 3, 0] }), `${id}: best finish kept`);
  }
  ok(!K.cleanCup({ id: 'oldtowns', car: 'tsubame', done: [] }, c.state.cars), 'no such cup');
  // an older save loads as it was
  const old = fresh('tsubame');
  old.state.cups = { sodium: [1, 2, 1] };
  old.state.cup = { id: 'wangan', car: 'tsubame', n: 7, done: ['012345'] };
  ok(same(again(old).state, old.state), 'an older save is unchanged');
}

// ---------- when it opens, which car ----------
{
  const c = new Career({ cars: { momo: {} }, current: 'momo' });
  ok(K.waits(c, K.CUP.sodium) === '' && K.waits(c, K.CUP.neon) && K.waits(c, K.CUP.moonrise), 'only the first cup at the start');
  ok(!K.enter(c, 'neon', 'momo', 1).ok && !c.state.cup, 'a shut cup cannot be entered');
  const almost = fresh('tsubame', 4);
  ok(!K.waits(almost, K.CUP.wangan) && K.waits(almost, K.CUP.moonrise), 'the last one waits for Moonrise');
  almost.state.done.final = { medal: 'gold', best: 0 };
  ok(!K.waits(almost, K.CUP.moonrise), 'and opens with it');
  const big = fresh('gekko');
  ok(!K.enter(big, 'sodium', 'gekko', 1).ok && K.enter(big, 'moonrise', 'gekko', 1).ok, 'class limits');
  ok(!K.enter(big, 'sodium', 'momo', 1).ok && big.state.cup.id === 'moonrise', 'a car you do not own, and the other cup stays');
  ok(!K.enter(big, 'nonsense', 'gekko', 1).ok, 'no such cup');
  // parts in the middle of a cup
  const p = fresh('tsubame');
  K.enter(p, 'sodium', 'tsubame', 1);
  p.state.cars.tsubame.parts = { engine: 3, turbo: 3, tyres: 3, weight: 3, nitro: 3, gearbox: 3, suspension: 3, brakes: 3 };
  ok(K.refuses(p, K.CUP.sodium, 'tsubame') && p.state.cup, 'tuned over the class: refused, the cup waits');
  ok(K.holds(p.state, 'tsubame') && !K.holds(p.state, 'momo'), 'the car is held');
}

// ---------- the save, at every moment ----------
for (const cup of K.CUPS)
  for (let run = 0; run < 60; run++) {
    let c = fresh('tsubame');
    const cash0 = c.state.cash;
    ok(reads(c.toJSON()), 'a save without a cup');
    K.enter(c, cup.id, 'tsubame', rnd() * 1e6);
    let paid = 0,
      ended = null,
      mine = [];
    for (let i = 0; i < cup.rounds.length; i++) {
      ok(c.state.cup?.done.length === i, 'the right round');
      c = again(c); // between rounds
      ok(same(c.state.cup?.done, mine) && reads(c.toJSON()), 'the cup is there after a reload');
      const what = rnd();
      if (what < 0.2) {
        // the page crashed in the middle: the round is driven again
        c.state.cup.live = 1;
        ok(reads(c.toJSON()), 'a save from the middle of a round is not a newer game');
        c = again(c);
        ok(c.state.cup.done.length === i && !c.state.cup.live && !c.cupNews, 'a crash costs nothing');
      }
      let o;
      if (what > 0.85) {
        // closed in the middle
        Object.assign(c.state.cup, { live: 1, left: 1 });
        ok(reads(c.toJSON()), 'nor one that was closed');
        const text = JSON.stringify(c.state);
        c = new Career(text);
        o = c.cupNews;
        ok(o?.left && o.round === i + 1, 'closing the page leaves the round');
        const twin = new Career(text);
        ok(same(twin.state, c.state), 'and the same comes out every time');
      } else o = K.settle(c.state, what > 0.75 ? null : shuffle());
      mine = o.done;
      if (o.end) {
        ended = o;
        paid += o.cash;
        ok(i === cup.rounds.length - 1 && !c.state.cup, 'over after the last round');
      } else ok(i < cup.rounds.length - 1, 'not over yet');
    }
    ok(!!ended && c.state.cash === cash0 + paid && paid === (ended.end <= 3 && mine.some(o => o.length === 6) ? cup.pay[ended.end - 1] : 0), `${cup.id}: paid once`);
    ok(K.settle(c.state, '012345') === null && c.state.cash === cash0 + paid, 'nothing more to settle');
    const r = c.state.cups[cup.id];
    ok(r[0] === ended.end && r[1] === 1 && r[2] === (ended.end === 1 ? 1 : 0), 'written down');
    c = again(c);
    ok(c.state.cash === cash0 + paid && same(c.state.cups[cup.id], r) && !c.cupNews && reads(c.toJSON()), 'and stays so');
    ok(!!K.wins(c.state).length === (ended.end === 1), 'on the shelf only when won');
    // once more: smaller
    K.enter(c, cup.id, 'tsubame', 5);
    const before = c.state.cash;
    let e2;
    for (let i = 0; i < cup.rounds.length; i++) e2 = K.settle(c.state, '012345');
    ok(e2.end === 1 && c.state.cash - before === e2.cash && e2.cash <= cup.pay[0] && e2.cash >= cup.pay[0] * 0.34, 'a second time');
    if (ended.end === 1) ok(e2.cash < cup.pay[0] * 0.36 && !e2.first, 'won before: about a third');
    ok(paid + e2.cash <= cup.pay[0] * 1.36, 'never twice the whole sum');
  }
// giving up, and another in its place
{
  const c = fresh('tsubame');
  K.enter(c, 'sodium', 'tsubame', 3);
  K.settle(c.state, '012345');
  const cash = c.state.cash;
  K.enter(c, 'neon', 'tsubame', 4);
  ok(c.state.cup.id === 'neon' && !c.state.cup.done.length && !c.state.cups && c.state.cash === cash, 'another cup: the first one is gone, nothing paid');
  K.giveUp(c.state);
  ok(!('cup' in c.state), 'given up');
  // all rounds left
  K.enter(c, 'sodium', 'tsubame', 3);
  let o;
  for (let i = 0; i < 3; i++) o = K.settle(c.state, null);
  ok(o.end === 6 && c.state.cash === cash && o.cash === 0, 'all rounds left: last, no pay');
  // another save in place of this one
  c.replace({ cars: { momo: {} }, current: 'momo' });
  ok(!c.state.cup && !c.state.cups, 'nothing left behind by another save');
}

// ---------- broken saves ----------
const base = JSON.parse(JSON.stringify(fresh('tsubame').state)),
  ROT = [null, 0, 1, -1, 1e9, NaN, '', 'x', [], {}, [[]], { id: 'sodium' }, true, '012345', ['012345'], '__proto__', 'constructor'];
const load = (cup, cups) => {
  let c = null;
  try {
    c = new Career(JSON.stringify({ ...base, cup, cups }));
  } catch (e) {
    ok(false, `threw on ${JSON.stringify({ cup, cups })}: ${e.message}`);
    return null;
  }
  ok(c.state.cash === base.cash + (c.cupNews?.cash || 0) && c.state.current === 'tsubame' && Object.keys(c.state.done).length === Object.keys(base.done).length, `nothing lost by ${JSON.stringify(cup)}`);
  const s = c.state.cup;
  if (s) {
    const cup_ = K.CUP[s.id];
    ok(cup_ && c.state.cars[s.car] && s.done.length < cup_.rounds.length && s.done.every(o => new Set(o).size === o.length), `sound: ${JSON.stringify(s)}`);
    ok(!!K.raceFor(c.state) && K.table(s.done).length === 6, 'and can be driven');
  }
  ok(same(new Career(JSON.stringify(c.state)).state, c.state), 'and settled');
  return c;
};
for (const x of ROT) {
  load(x, x);
  for (const k of ['id', 'car', 'n', 'done', 'live', 'left']) load({ id: 'sodium', car: 'tsubame', n: 5, done: ['012345'], [k]: x });
  for (const c of K.CUPS) load(undefined, { [c.id]: x });
  load(undefined, { sodium: [x, x, x] });
  load({ id: 'sodium', car: 'tsubame', n: 5, done: [x] });
}
ok(load({ id: 'sodium', car: 'tsubame', n: 5, done: Array(9).fill('012345') }).state.cup.done.length === 2, 'too many rounds: the last is driven again');
ok(!load({ id: 'sodium', car: 'gekko', n: 5, done: [] }).state.cup, 'a car that is not there any more');
for (let i = 0; i < 2000; i++)
  load(
    { id: ['sodium', 'neon', 'oldtown', 'snowsea', 'touge', 'x'][Math.floor(rnd() * 6)], car: CAR_IDS[Math.floor(rnd() * 3)], n: Math.floor(rnd() * 2e6) - 10, done: Array.from({ length: Math.floor(rnd() * 7) }, () => (rnd() < 0.8 ? shuffle() : ROT[Math.floor(rnd() * ROT.length)])), ...(rnd() < 0.3 ? { live: 1, left: 1 } : {}) },
    { neon: [Math.floor(rnd() * 9) - 1, Math.floor(rnd() * 5), Math.floor(rnd() * 3)] },
  );
ok(JSON.stringify(EVENTS) === events, 'the events are untouched');
console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
