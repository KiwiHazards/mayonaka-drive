// node tools/xclass.mjs [OLD_DIR] : class X, Node only. Ratings over all cars and part mixes, prototype tokens, engine swaps, saves, prices, events and
// par times. With an older build beside it, also that nothing below 800 moved and that no car lost an event. Exits with 1.
import { resolve } from 'path';
const here = new URL('..', import.meta.url).pathname,
  load = async d => ({ ...(await import(resolve(d, 'js/career.js'))), drive: await import(resolve(d, 'js/drive.js')) }),
  K = await load(here),
  Old = process.argv[2] ? await load(process.argv[2]) : null,
  P = await import('../js/proto.js'),
  F = await import('../js/finds.js'),
  M = await import('../js/stash.js'),
  slips = await import('../js/slips.js');
const { Career, CAR_IDS, CAR_STATS, CLASSES, EVENTS, PART_IDS, PART_LEVELS, SWAPS, carValue, eventById, ownedParts, ratingOf, shown, specOf, strength } = K;
let bad = 0;
const seen = new Map(),
  ok = (v, what) => {
    if (v) return;
    bad++;
    if (!seen.has(what)) console.log('FAIL', what);
    seen.set(what, 1);
  },
  all = n => Object.fromEntries(PART_IDS.map(p => [p, n])),
  flat = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)),
  round = v => flat(JSON.parse(JSON.stringify(v)));
let r0 = 7;
const rnd = () => (r0 = (r0 * 48271) % 2147483647) / 2147483647;
ok(PART_IDS.every(p => PART_LEVELS[p].length === 5) && CAR_IDS.every(id => SWAPS[id]), 'five names for every part, a swap for every car');

// ---------- the scale
for (let raw = 100, was = 100; raw < 1500; raw += 0.25) {
  const v = shown(raw);
  ok(v >= was && v - was <= 1 && v >= 100 && v <= 999 && Number.isInteger(v), 'the scale rises by single steps, three digits');
  ok(K.classOf(v) === (raw < 379.5 ? 'D' : raw < 519.5 ? 'C' : raw < 659.5 ? 'B' : raw < 800 - 0.5 ? 'A' : raw < 1000 ? 'S' : 'X') , 'class borders at ' + raw);
  if (raw < 799.5) ok(v === Math.round(raw), 'below 800 the number is the strength');
  was = v;
}
ok(shown(1000) === 900 && shown(936) === 868 && Math.abs(shown(1119) - 950) < 2, 'the examples');

// ---------- every car, random mixes: each step up of anything is stronger and never shows less
let most = 0;
const MODS = [[], ['chip'], ['chip', 'slicks', 'box'], ['pipe', 'fuel', 'nitrous']];
for (const id of [...CAR_IDS, ...F.FINDS.map(f => f.car)])
  for (let i = 0; i < 4000; i++) {
    const parts = {};
    for (const p of PART_IDS) parts[p] = (rnd() * 5) | 0;
    if (rnd() < 0.5) parts.swap = 1;
    const mods = MODS[(rnd() * 4) | 0],
      raw = strength(id, parts, mods),
      now = ratingOf(id, parts, mods);
    ok(now.pi === shown(raw) && now.class === K.classOf(now.pi) && String(now.pi).length === 3, 'one number, three digits');
    most = Math.max(most, now.pi);
    for (const p of PART_IDS)
      if (parts[p] < 4) {
        const up = { ...parts, [p]: parts[p] + 1 };
        ok(strength(id, up, mods) > raw + 0.3, `${id}: ${p} ${parts[p] + 1} is stronger`);
        ok(ratingOf(id, up, mods).pi >= now.pi, `${id}: ${p} never shows less`);
        // a prototype part moves the number on the badge, until the very top of the scale
        if (parts[p] === 3 && raw < 1290) ok(ratingOf(id, up, mods).pi > now.pi, `${id}: prototype ${p} shows on the badge at ${raw.toFixed(0)}`);
      }
    if (!parts.swap) ok(strength(id, { ...parts, swap: 1 }, mods) > raw + 20, id + ': the swap is stronger');
    // two builds that differ clearly
    const b = { ...parts };
    for (const p of PART_IDS) if (rnd() < 0.3) b[p] = (rnd() * 5) | 0;
    if (Math.abs(strength(id, b, mods) - raw) > 26 && Math.max(raw, strength(id, b, mods)) < 1330) ok(ratingOf(id, b, mods).pi !== now.pi, 'two different builds, two numbers');
    if (Old && !parts.swap) {
      const low = Object.fromEntries(PART_IDS.map(p => [p, Math.min(3, parts[p])])),
        a = Old.ratingOf(id, low, mods).pi;
      ok(a >= 800 ? ratingOf(id, low, mods).pi >= 800 : ratingOf(id, low, mods).pi === a, 'below 800 as before');
      ok(JSON.stringify(Old.specOf(id, low)) === JSON.stringify(specOf(id, low)), 'the car as before');
    }
  }
const top = ratingOf('gekko', { ...all(4), swap: 1 }, ['chip', 'slicks', 'box']).pi;
ok(top >= 998 && most <= 999, 'only the very best reads ' + top);
for (const id of CAR_IDS) ok(ratingOf(id, { ...all(4), swap: 1 }).class === 'X', id + ' can reach X');
for (const id of ['suisei', 'raiden']) {
  // the seven strongest prototype parts are enough
  const by = PART_IDS.map(p => [p, strength(id, { ...all(3), [p]: 4 })]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const n = by.findIndex((_, i) => ratingOf(id, { ...all(3), ...Object.fromEntries(by.slice(0, i + 1).map(p => [p, 4])) }).class === 'X') + 1;
  console.log(`${id}: class X with ${n} prototype parts`);
  ok(n > 1 && n < 9, id + ' reaches X with most of them');
}

// ---------- no event is lost
ok(!EVENTS.some(e => e.cls === 'S' || e.cls === 'X'), 'no event is limited to class S, so none shuts out a car that is class X now');
if (Old)
  for (const id of CAR_IDS)
    for (let i = 0; i < 60; i++) {
      const parts = Object.fromEntries(PART_IDS.map(p => [p, (rnd() * 4) | 0])),
        save = { cash: 1e6, fans: 1e6, cars: { [id]: { parts } }, current: id, done: Object.fromEntries(['boss1', 'boss2', 'boss3', 'boss4', 'final'].map(k => [k, { medal: 'gold', best: 100 }])) },
        a = new Old.Career(save),
        b = new Career(save);
      for (const e of Old.EVENTS) {
        ok(a.eligible(e.id).ok === b.eligible(e.id).ok, 'the same events are open: ' + e.id);
        if (e.type === 'time' || e.type === 'tofu') ok(a.par(e) === b.par(e), 'the same gold time: ' + e.id);
      }
      ok(round({ ...a.state, proto: 0 }) === round({ ...b.state, proto: 0 }), 'an old save loads unchanged');
      ok(b.tokens === 5 && !b.state.proto, 'five bosses, five tokens, nothing written down');
    }

// ---------- tokens
const boss = { boss1: { medal: 'gold', best: 60 } };
let c = new Career({ cash: 1e9, fans: 1e6, cars: { raiden: { parts: all(3) } } });
ok(c.tokens === 0 && !c.buyPart('raiden', 'engine').ok && c.state.cash === 1e9 && c.level('raiden', 'engine') === 3, 'no token, no prototype, no money taken');
for (let i = 0; i < 5; i++) c.finish('boss1', { won: true, time: 100 });
ok(c.tokens === 1, 'a boss is worth one token however often he is beaten');
c.state.cash = 5;
ok(!c.buyPart('raiden', 'engine').ok && c.tokens === 1, 'no money, no token taken');
c.state.cash = 1e9;
ok(c.buyPart('raiden', 'engine').ok && c.tokens === 0 && c.level('raiden', 'engine') === 4, 'both, and it is fitted');
ok(!c.buyPart('raiden', 'engine').ok && c.state.proto.spent === 1, 'nothing above X');
c.fitPart('raiden', 'engine', 2);
ok(c.ownedLevel('raiden', 'engine') === 4 && c.tokens === 0 && c.fitPart('raiden', 'engine', 4).ok, 'off and on again for nothing');
ok(round(new Career(JSON.stringify(c)).state) === round(c.state) && new Career(JSON.stringify(c)).tokens === 0, 'the save comes back the same');
{
  const cut = JSON.parse(JSON.stringify(c));
  delete cut.proto;
  ok(new Career(cut).tokens === 0, 'a save without its count: what sits in the cars is spent');
}
// the police: once a night, only at heat 5
const day = n => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
c = new Career({ cash: 1e9, cars: { gekko: {} } });
ok(!c.outrun(4, day(0)) && c.tokens === 0 && !c.state.proto, 'heat 4 is not enough');
ok(c.outrun(5, day(0)) && !c.outrun(5, day(0)) && c.tokens === 1, 'once a night');
ok(!new Career(JSON.stringify(c)).outrun(5, day(0)), 'nor after loading again');
ok(c.outrun(5, day(1)) && c.tokens === 2, 'the next night again');
ok(!c.outrun(5, day(0)) && c.tokens === 2, 'a clock put back pays nothing');
ok(!c.outrun(5, 'rubbish') && c.tokens === 2, 'nor does a bad date');
// finds
c = new Career({ cash: 1e9, cars: { momo: {} }, finds: { at: { momo: 4, tsubame: 2 } } });
ok(c.tokens === 0 && c.restore('momo').ok && c.tokens === 1 && !c.restore('momo').ok && c.tokens === 1, 'a find finished is one token, once');
// the swap
c = new Career({ cash: 1e9, fans: 1e6, cars: { momo: { parts: all(3) } }, done: boss });
ok(c.swapLack('momo') === 'Win Moonrise first' && !c.buySwap('momo').ok, 'the swap waits for the finale');
c.state.done.final = { medal: 'gold', best: 200 };
const plain = JSON.stringify(c.spec('momo'));
ok(c.buySwap('momo').ok && c.tokens === 1 && c.level('momo', 'swap') === 1 && c.spec('momo').voice === 'rotary' && !c.buySwap('momo').ok, 'bought once');
ok(c.fitPart('momo', 'swap', 0).ok && JSON.stringify(c.spec('momo')) === plain && c.ownedLevel('momo', 'swap') === 1, 'taken out, the car is what it was');
ok(round(new Career(JSON.stringify(c)).state) === round(c.state), 'and saved so');
ok(c.fitPart('momo', 'swap', 1).ok && c.tokens === 1, 'back in for nothing');
ok(carValue('momo', ownedParts(c.state.cars.momo)) - carValue('momo', all(3)) === SWAPS.momo.price, 'worth what was paid');

// ---------- long random play: money and tokens always add up
for (let run = 0; run < 600; run++) {
  const k = new Career({ cash: 5e8, fans: 1e6, cars: { suisei: {}, tsubame: {}, gekko: {} }, current: 'suisei' });
  let n = 0,
    got = 0;
  for (let i = 0; i < 120; i++) {
    const id = Object.keys(k.state.cars)[(rnd() * Object.keys(k.state.cars).length) | 0],
      x = rnd(),
      was = k.tokens,
      inCars = () => Object.values(k.state.cars).reduce((a, q) => a + P.tokensIn(ownedParts(q), PART_IDS), 0),
      had = inCars();
    if (x < 0.5) k.buyPart(id, PART_IDS[(rnd() * 9) | 0]);
    else if (x < 0.62) k.fitPart(id, [...PART_IDS, 'swap'][(rnd() * 10) | 0], (rnd() * 5) | 0);
    else if (x < 0.68) k.buySwap(id);
    else if (x < 0.8) k.outrun(3 + ((rnd() * 3) | 0), day((rnd() * 3 + n++ / 8) | 0));
    else if (x < 0.9) k.finish(P.BOSSES[(rnd() * 5) | 0], { won: true, time: 100 });
    else if (Object.keys(k.state.cars).length > 1) {
      // pink slips: lose the car, or win one of a kind already owned
      const lose = rnd() < 0.3,
        back = k.state.slip?.lost.find(q => !q.tried),
        t = back ? { car: back.car, kept: back.kept, back: true } : { car: 'gekko', kept: { parts: { engine: 3 }, look: {}, owned: [] } },
        s = k.stake(back ? back.r : 'sayo', id, t);
      if (s) {
        const before = k.tokens;
        k.settle(s, lose ? 'lose' : 'win');
        ok(k.tokens === before, 'a slip race moves no tokens by itself');
        if (k.state.slip?.prize) {
          const back = P.tokensIn(ownedParts(k.state.slip.prize.kept), PART_IDS);
          k.take(rnd() < 0.5 ? 'money' : 'look');
          ok(k.tokens === before + back, 'tokens in a car traded in come back');
          got += back;
        }
      }
      continue;
    }
    ok(k.tokens - was === had - inCars() || (x >= 0.68 && k.tokens - was <= 1 && k.tokens >= was), 'a token buys one thing');
    if (rnd() < 0.05) {
      const l = new Career(JSON.stringify(k));
      const has = q => round([q.state.proto, q.state.cash, Object.fromEntries(Object.entries(q.state.cars).map(([id, x]) => [id, x.parts, x.had]))]);
      ok(l.tokens === k.tokens && has(l) === has(k), 'any state comes back the same');
    }
  }
  const s = P.sources(k.state).reduce((a, q) => a + q.have, 0);
  ok(k.tokens === s - (k.state.proto?.spent || 0) && k.tokens >= 0, 'they add up');
}

// ---------- broken saves
for (const proto of [null, 1, 'x', [], { spent: -5 }, { spent: 'a', runs: NaN }, { runs: 1e9 }, { night: 7, seen: 'yes' }, { runs: -1, night: '2026-13-40' }]) {
  const k = new Career({ cash: 9, cars: { momo: { parts: { engine: 4, turbo: 99, swap: 7, aero: -1 }, had: { swap: 1, engine: 'x' } } }, proto });
  ok(k.state.cash === 9 && k.level('momo', 'engine') === 4 && k.level('momo', 'turbo') === 3 && !k.level('momo', 'swap') && !k.level('momo', 'aero'), 'bad parts: ' + JSON.stringify(proto));
  ok(k.tokens >= 0 && k.tokens <= 999 && Number.isInteger(k.tokens) && Number.isInteger(k.rating('momo').pi), 'a bad count: ' + JSON.stringify(proto));
}

// ---------- the events
const zero = EVENTS.filter(e => e.least === 'X');
ok(zero.length === 6 && zero.every(e => e.least === 'X' && e.late && e.beside && !e.boss), 'six events for class X');
c = new Career({ cash: 1, cars: { gekko: { parts: all(3) }, momo: {} }, current: 'gekko' });
ok(zero.every(e => c.eligible(e.id).ok), 'the first class X car opens them');
ok(c.firstX() && !c.firstX() && c.xOpen, 'said once');
c.fitPart('gekko', 'engine', 0);
c.fitPart('gekko', 'tyres', 0);
c.fitPart('gekko', 'turbo', 0);
ok(c.rating('gekko').class === 'S' && c.xOpen && !c.eligible('zero1').ok && c.status('zero1').status === 'open', 'they stay open, for class X cars');
c = new Career({ cash: 1, cars: { momo: {} } });
ok(zero.every(e => c.status(e.id).status === 'locked') && !c.firstX(), 'shut until then');
ok(['tomo', 'kiko', 'rei'].every(id => K.rivalsFor(5).indexOf(id) < 0 && c.rivalRating(id).class === 'X'), 'Zero Hour drives class X and stays out of highway battles');
// a class X car goes on being asked what class S was: battles, pink slips
c = new Career({ cash: 1, fans: 1e6, stats: { km: 500 }, cars: { gekko: {}, momo: {} }, current: 'gekko', done: Object.fromEntries(P.BOSSES.map(k => [k, { medal: 'gold', best: 9 }])) });
ok(slips.canStake(c, 'sayo', 'gekko').ok, 'a stock Gekko is still good enough for Sayo');

// ---------- prices
const last = EVENTS.filter(e => e.chapter >= 4 && !e.least).reduce((a, e) => a + e.reward.cash, 0),
  paid = zero.reduce((a, e) => a + e.reward.cash, 0);
for (const id of CAR_IDS) {
  const proto = PART_IDS.reduce((a, p) => a + carValue(id, { ...all(3), [p]: 4 }) - carValue(id, all(3)), 0);
  console.log(`${id.padEnd(8)} parts to 3: ¥${((carValue(id, all(3)) - CAR_STATS[id].price) / 1e6).toFixed(1)}M  prototypes: ¥${(proto / 1e6).toFixed(1)}M  swap: ¥${(SWAPS[id].price / 1e6).toFixed(1)}M`);
}
console.log(`chapters 4 and 5 pay ¥${(last / 1e6).toFixed(0)}M once, class X ¥${(paid / 1e6).toFixed(0)}M`);
ok(Math.min(...zero.map(e => e.reward.cash)) > Math.max(...EVENTS.filter(e => e.chapter === 5 && !e.least && !e.myth && e.id !== 'final').map(e => e.reward.cash)), 'they pay more than the last night');

// ---------- how the cars drive: figures, and nothing that spins by itself
const { Body } = K.drive,
  idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 },
  open = { curve: () => 0, half: 1e9, wet: 0, draft: 0 };
const figures = s => {
  const b = new Body(s);
  let t = 0,
    t100 = 0,
    t200 = 0;
  while (t < 90) {
    b.step(1 / 60, { ...idle, gas: 1 }, open);
    t += 1 / 60;
    if (!t100 && b.u > 27.8) t100 = t;
    if (!t200 && b.u > 55.6) t200 = t;
  }
  const v = b.u;
  b.place(0, 0, v);
  while (b.u > 0.5) b.step(1 / 60, { ...idle, brake: 1 }, open);
  const stop = b.s;
  // at top speed: a full second of full lock on the gas, then hands off. It must follow and settle, never spin
  let worst = 0;
  for (const wet of [0, 1])
    for (const at of [0.5, 0.8, 1]) {
      b.set(s);
      b.place(0, 0, v * at);
      for (let i = 0; i < 60 * 4; i++) {
        b.step(1 / 60, { ...idle, steer: i < 60 ? 1 : i < 90 ? -1 : 0, gas: 1 }, { ...open, wet });
        worst = Math.max(worst, Math.abs(b.beta));
      }
      ok(Math.abs(b.beta) < 0.03 && Math.abs(b.r) < 0.05, 'settles at speed');
    }
  return { t100, t200, v: v * 3.6, stop, slip: (worst * 180) / Math.PI };
};
console.log('car      build         rating   0-100  0-200   top  stop from top  most slip at speed');
for (const id of CAR_IDS)
  for (const [name, parts, mods] of [['stock', {}], ['level 3', all(3)], ['level X', all(4)], ['X and swap', { ...all(4), swap: 1 }], ['and hidden', { ...all(4), swap: 1 }, ['chip', 'slicks', 'box']]]) {
    const s = M.withMods(specOf(id, parts), mods),
      f = figures(s),
      r = ratingOf(id, parts, mods);
    ok(f.v < 440, 'no faster than the roads allow');
    console.log(id.padEnd(8), name.padEnd(12), `${r.class} ${r.pi}`.padStart(7), f.t100.toFixed(1).padStart(6), f.t200.toFixed(1).padStart(6), f.v.toFixed(0).padStart(6), (f.stop.toFixed(0) + ' m').padStart(8), (f.slip.toFixed(1) + '°').padStart(12));
  }
console.log(bad ? bad + ' failed' : 'class X ok');
process.exit(bad ? 1 : 0);
