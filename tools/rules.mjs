// House rules and the pay rate (js/rules.js), Node only: every set of rules, where each counts, money at 100 % untouched, broken saves,
// what every event, job, battle, cup, trap, zone and chain pays. Exits with 1.   node tools/rules.mjs
globalThis.matchMedia ??= () => ({ matches: false });
const R = await import('../js/rules.js'),
  { Career, EVENTS, RIVALS, TRAPS } = await import('../js/career.js'),
  { JOBS } = await import('../js/story.js'),
  { ZONES } = await import('../js/zones.js'),
  K = await import('../js/cups.js');
let bad = 0,
  n = 0;
const ok = (is, what) => {
  n++;
  if (!is) (bad++, console.log('BAD', what));
};
// ---- the sums
let sets = [{}];
// the finer damage rules are tried by themselves below: all together would be a million sets
const fine = ['blows', 'faults', 'spread', 'wreck'];
for (const r of R.RULES.filter(r => !fine.includes(r.id))) sets = sets.flatMap(s => r.options.map(o => ({ ...s, [r.id]: o[0] })));
const seen = [Infinity, 0];
for (const s of sets)
  for (const at of [R.RACE, 'road', 'battle']) {
    const p = R.rate(s, at);
    seen[0] = Math.min(seen[0], p);
    seen[1] = Math.max(seen[1], p);
    ok(Number.isInteger(p) && p >= 20 && p <= 260, `rate ${p}`);
  }
for (const id of fine)
  for (const [o, , pct] of R.RULES.find(r => r.id === id).options)
    for (const damage of ['off', 'show', 'full']) {
      const base = R.rate({ ...R.STANDARD, damage }, R.RACE);
      ok(R.rate({ ...R.STANDARD, damage, [id]: o }, R.RACE) === base + (damage === 'full' ? pct : 0), `${id} ${o} under ${damage}`);
    }
const least = Object.fromEntries(R.RULES.map(r => [r.id, r.options.reduce((a, o) => (o[2] < a[2] ? o : a))[0]]));
const easy = { ...R.STANDARD, ...Object.fromEntries(fine.map(id => [id, least[id]])) };
ok(R.rate(easy, R.RACE) >= R.rate({ ...R.STANDARD, damage: 'show' }, R.RACE), 'the mildest damage pays no less than none');
for (const at of [R.RACE, 'road', 'battle', ...EVENTS, ...JOBS]) ok(R.rate(R.STANDARD, at) === 100, 'standard is not 100');
for (const r of R.RULES) ok(r.options.filter(o => !o[2]).length === 1, `${r.id}: one standard option`);
for (let i = 0; i < 1e6; i += 1237) ok(R.pay(i, 100) === i, 'money at 100 %');
// ---- where a rule counts
const time = EVENTS.find(e => e.type === 'time' && !e.far),
  counts = at => R.parts(R.STANDARD, at).map(p => p.id);
ok(!counts(time).includes('rivals') && counts(time).includes('rewinds'), 'a time trial has no rivals');
ok(!counts('road').includes('rivals') && counts('road').includes('police'), 'the open road');
for (const e of EVENTS) {
  if (counts(e).includes('rivals')) ok(e.rivals.length || e.shadow || e.legend || e.myth, `${e.id}: rivals count but there are none`);
  ok(!counts(e).includes('police'), `${e.id}: police counts`);
}
ok(!R.paced({ type: 'duel', slip: {} }), 'pink slips keep their pace');
// ---- the save
for (const d of [null, 0, 'x', [], {}, { rivals: 'x' }, { rivals: {} }, { damage: 'full' }, { rivals: 'normal', __proto__: { damage: 'off' } }])
  ok(!R.cleanRules(d) || R.cleanRules(d).damage === 'off', `cleaned ${JSON.stringify(d)}`);
const fresh = rules => {
  const c = new Career(rules ? { rules } : undefined);
  c.addCar('suisei');
  return c;
};
ok(!('rules' in fresh().state), 'nothing in a save without rules');
ok(!R.cleanRules({ police: 'off' }) && R.cleanRules({ police: 'strict' }).police === 'strict', 'police off is not kept here');
for (const e of EVENTS) ok(counts(e).includes('traffic') === ((e.traffic ?? 0.5) > 0 && !e.drag), `${e.id}: traffic`);
ok(R.rate({ ...R.STANDARD, ...R.REALISTIC }, R.RACE) > R.rate({ ...R.STANDARD, rivals: 'demon' }, R.RACE), 'realistic pays best');
const all = { rivals: 'demon', damage: 'show', rewinds: "none", gears: "manual", traffic: "heavy", police: "strict", brakes: "lock", view: "seat", aids: "off" };
for (const [id, v] of [['handling', 'real'], ['traction', 'off'], ['fuel', 'on']]) if (R.RULES.some(r => r.id === id)) all[id] = v;
const kept = new Career(fresh(all).toJSON()).state.rules;
ok(Object.keys(kept).length === Object.keys(all).length && Object.keys(all).every(k => kept[k] === all[k]), 'rules survive a save');
// ---- what is paid: two careers, one with a rate
const pair = pct => {
  const a = fresh(),
    b = fresh();
  b.payRate = () => pct;
  return [a, b];
};
const same = (what, pct, run) => {
  const [a, b] = pair(pct),
    before = [a.state.cash, a.state.fans],
    out = [run(a), run(b)],
    got = [a, b].map(c => c.state.cash - before[0]);
  ok(got[1] === R.pay(got[0], pct) || Math.abs(got[1] - (got[0] * pct) / 100) <= 100, `${what} at ${pct}: ${got}`);
  ok(a.state.fans === b.state.fans, `${what}: fans changed`);
  ok(JSON.stringify(a.state.done) === JSON.stringify(b.state.done), `${what}: medals changed`);
  return [got, out];
};
for (const pct of [35, 75, 100, 125, 205]) {
  for (const e of EVENTS)
    same(e.id, pct, c => [c.finish(e.id, { place: 1, time: 1, score: 1e6, won: true }), c.finish(e.id, { place: 1, time: 1, score: 1e6, won: true })]);
  same('last place', pct, c => c.finish('race2', { place: 6, time: 1 }));
  for (const id of Object.keys(RIVALS).slice(0, 12)) {
    const [, [, out]] = same('battle ' + id, pct, c => ((c.shown = c.prize(id).cash), c.battle(id, true)));
    ok(out.cash > 0, 'a battle pays');
  }
  same('chain', pct, c => c.bankSkill(4321));
  same('trap', pct, c => c.trap(TRAPS[0].id, 400));
  same('zone', pct, c => c.zone(ZONES[0].id, 9e6));
  for (const cup of K.CUPS)
    same('cup ' + cup.id, pct, c => {
      c.state.cup = { id: cup.id, car: 'suisei', n: 1, done: [] };
      let out;
      for (const _ of cup.rounds) out = K.settle(c.state, '012345', c.payPct(R.RACE));
      return out;
    });
}
// a stake is what was agreed
{
  const [, b] = pair(205),
    was = b.state.cash;
  b.battle('kei' in RIVALS ? 'kei' : Object.keys(RIVALS)[0], true, 50000);
  ok(b.state.cash - was === 50000, 'an agreed stake stays');
}
console.log(`${n} checks, ${sets.length} sets of rules, pay rate from ${seen[0]} to ${seen[1]} %, ${bad} bad`);
process.exit(bad ? 1 : 0);
