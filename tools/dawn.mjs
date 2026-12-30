// node tools/dawn.mjs : dawn times and the car book (js/dawn.js, js/carbook.js), their rules and saves, in Node.
const { Career, CAR_IDS, CAR_STATS, EVENTS, specOf } = await import('../js/career.js'),
  D = await import('../js/dawn.js'),
  B = await import('../js/carbook.js');
let bad = 0;
const ok = (c, what) => {
  if (!c) (bad++, console.log('FAIL', what));
};
const sorted = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v);
const J = c => JSON.stringify(sorted(c.toJSON())); // the order of the fields does not matter
const SCORED = e => e.type === 'drift' || e.type === 'jump' || e.type === 'train' || e.duty === 'join';
const gold = e => ({ place: 1, time: 1, score: SCORED(e) ? 1e6 : 1, won: true, lead: 1e5 });

// ---- every event has a target, harder than gold and not beyond reason
const c = new Career({ cars: { gekko: {} }, current: 'gekko' });
for (const e of EVENTS) {
  const t = c.dawnTarget(e),
    par = c.par(e, D.dawnClass(e));
  if (e.type === 'time' || e.type === 'tofu') ok(t.kind === 'time' && t.value < par && t.value > par * 0.75, `${e.id}: ${t.value} against gold ${par}`);
  else if (e.times) ok(t.kind === 'time' && t.value < e.times[0] && t.value > e.times[0] * 0.6, e.id);
  else if (e.type === 'drift') ok(t.kind === 'score' && t.value > e.target[2] && t.value < e.target[2] * 2, e.id);
  else if (e.type === 'jump') ok(t.kind === 'metres' && t.value > e.target[2] && t.value < e.target[2] * 1.3, e.id);
  else if (e.type === 'train') ok(t.kind === 'score' && t.value > e.target[2] && t.value < e.target[2] * 1.3, e.id);
  else if (e.duty === 'join') ok(t.kind === 'stops' && t.value === e.racers.length && t.value >= e.target[2], e.id);
  else ok(t.kind === 'lead' && t.value >= (e.drag ? 20 : 30) && t.value < D.length(e) * 0.1, `${e.id}: lead ${t.value} of ${D.length(e)}`);
  // a run that only just meets it, and one that just misses
  const near = d => (t.kind === 'time' ? { ...gold(e), time: t.value + d } : t.kind === 'score' || t.kind === 'metres' || t.kind === 'stops' ? { ...gold(e), score: t.value - d } : { ...gold(e), lead: t.value - d });
  ok(D.meets(t, D.measure(e, near(0))) && !D.meets(t, D.measure(e, near(1))), e.id + ': met at the value, not one past it');
  ok(D.measure(e, { ...near(0), won: false, place: 2, score: e.type === 'drift' ? t.value : 0 }) === null || e.type === 'drift', e.id + ': a lost run counts for nothing');
}
ok(D.measure({ type: 'tofu' }, { time: 1, score: 0.89, won: true }) === null, 'tofu spilled too much');

// ---- the car book: four goals for each of the seven cars, all within what the car can do
ok(B.MODELS.join() === CAR_IDS.join(), 'seven books');
for (const m of CAR_IDS) {
  const q = B.BOOK[m];
  ok(q.length === 4 && new Set(q.map(x => x.kind)).size === 4 && q.every(x => x.need > 0 && B.TEXT[x.kind]), m + ': four goals');
  const speed = q.find(x => x.kind === 'speed');
  if (speed) ok(speed.need < specOf(m, { engine: 3, turbo: 3, gearbox: 3 }).gears.at(-1) * 3.6 - 5, `${m}: ${speed.need} km/h`);
}
ok(['km', 'slide', 'chain', 'speed', 'limit', 'tofu', 'slides', 'clock', 'rain', 'battle'].every(k => CAR_IDS.some(m => B.BOOK[m].some(x => x.kind === k))), 'every kind used');

// ---- old saves: nothing new, byte for byte
const done = Object.fromEntries(EVENTS.filter(e => e.id !== 'final').map(e => [e.id, { medal: 'gold', best: 60 }]));
const old = new Career({ cash: 5, cars: { tsubame: { parts: { engine: 2 } } }, current: 'tsubame', done: { ...done } });
const was = J(old);
ok(!['dawn', 'dawnTold', 'book'].some(x => x in old.state), 'an old save gains nothing');
ok(J(new Career(was)) === was, 'and comes back byte for byte');

// ---- before the finale: no dawn
let k = new Career(was);
let r = k.finish('clock1', { time: 1, won: true });
ok(!r.dawn && !k.state.dawn, 'no dawn before the finale');
r = k.finish('final', { won: true, lead: 1e4 });
ok(r.medal === 'gold' && !r.dawn && !k.state.dawn, 'the win that opens them does not count');

// ---- after it
const medals = JSON.stringify(k.state.done.clock1);
const t = k.dawnTarget(EVENTS.find(e => e.id === 'clock1'));
r = k.finish('clock1', { time: t.value + 3, won: true });
ok(r.dawn && !r.dawn.met && !k.state.dawn, 'missed');
r = k.finish('clock1', { time: t.value - 0.25, won: true });
ok(r.dawn.met && r.dawn.first && k.state.dawn.clock1 === t.value - 0.25, 'reached');
r = k.finish('clock1', { time: t.value - 0.1, won: true });
ok(r.dawn.met && !r.dawn.first && k.state.dawn.clock1 === t.value - 0.25, 'the better one is kept');
ok(k.state.done.clock1.medal === JSON.parse(medals).medal, 'medals as they were');
let title = false;
for (const e of EVENTS) {
  const v = k.dawnTarget(e).value;
  const out = k.finish(e.id, { place: 1, won: true, lead: v, time: SCORED(e) ? 1 : v, score: SCORED(e) ? v : 1 });
  ok(out.dawn.met, e.id + ' can be recorded');
  title ||= out.unlocked.some(u => u.id === 'dawn');
}
ok(title && D.all(k.state, EVENTS), 'the title, once all are reached');
ok(!k.finish('clock1', { time: 1, won: true }).unlocked.some(u => u.id === 'dawn'), 'only once');
ok(J(new Career(k.toJSON())) === J(k), 'saved and loaded');

// ---- the book's rules
k = new Career({ cars: { momo: {}, 'find-momo': {}, royale: {} }, current: 'find-momo' });
ok(!('book' in k.state), 'no book yet');
k.note('speed', 300);
ok(!('book' in k.state), 'nothing for a goal the car has not');
for (let i = 0; i < 4000; i++) k.note('km', 0.01);
ok(k.state.book.momo.km === 30, 'a found car counts as its model, and stops at the goal');
ok(!B.framed(k.state, 'momo') && !B.toggle(k.state, 'momo'), 'no frame yet');
k.note('tofu', 1);
k.note('tofu', 1);
for (let i = 0; i < 5; i++) k.note('limit', 1);
k.note('chain', 900);
k.note('chain', 500);
ok(k.state.book.momo.chain === 900, 'the best chain, not the sum');
ok(k.note('chain', 9000) && B.complete(k.state, 'momo') && B.complete(k.state, 'find-momo'), 'complete');
ok(k.worn('momo', { engine: 1 }).frame === 1 && k.worn('find-momo', {}).frame === 1, 'the frame is worn');
ok(B.toggle(k.state, 'momo') && !k.worn('momo', {}).frame && B.toggle(k.state, 'momo'), 'and can be taken off');
ok(!k.worn('royale', {}).frame, 'not on the others');
ok(J(new Career(k.toJSON())) === J(k), 'book saved and loaded');
ok(!B.all(k.state), 'not all');
for (const m of CAR_IDS) for (const q of B.BOOK[m]) B.note(k.state, m, q.kind, q.need);
ok(B.all(k.state), 'all seven');

// ---- the finishes and battles that write in it
k = new Career({ cars: { suisei: {}, raiden: {} }, current: 'suisei', done: { ...done } });
k.finish('clock1', { time: 1, won: true });
ok(k.state.book.suisei.clock === 1, 'a time trial gold');
k.state.current = 'raiden';
k.battle('riku', true);
k.battle('riku', false);
k.finish('tofu2', { time: 1, won: true, score: 1 });
ok(k.state.book.raiden.battle === 1 && k.state.book.raiden.rain === 1, 'a battle won and a gold in the rain');

// ---- broken saves load, and keep only what is sound
for (const junk of [null, 1, 'x', [], {}, { x: 1 }, { momo: null }, { momo: { km: -5, tofu: 'two', chain: NaN, off: 1 } }, { momo: [1] }, { __proto__: 1 }]) {
  for (const d of [junk, { final: { medal: 'gold' } }]) {
    const s = { cars: { momo: {} }, current: 'momo', book: junk, dawn: junk, dawnTold: junk, done: d };
    let out;
    try {
      out = new Career(s);
    } catch (e) {
      ok(false, 'throws: ' + JSON.stringify(junk) + e.message);
      continue;
    }
    ok(!('dawn' in out.state) && ('dawnTold' in out.state) === (junk === 1 && !!d.final) && !('book' in out.state), 'junk kept: ' + JSON.stringify(junk));
  }
}
k = new Career({ dawn: { clock1: 50, nothing: 3, hello: -1, drift1: '9' }, dawnTold: 1, book: { momo: { km: 999, off: 1 } } });
ok(!k.state.dawn && !k.state.dawnTold, 'no dawn without the finale');
ok(k.state.book.momo.km === 30 && !k.state.book.momo.off, 'clamped, and no switch without a frame');
k = new Career({ dawn: { clock1: 50, nothing: 3, hello: -1, drift1: '9' }, dawnTold: 1, done: { final: { medal: 'gold' } } });
ok(JSON.stringify(k.state.dawn) === '{"clock1":50}' && k.state.dawnTold === 1, 'only sound entries');

console.log(bad ? `FAILED ${bad}` : `ok: ${EVENTS.length} events, ${B.MODELS.length} books`);
process.exit(bad ? 1 : 0);
