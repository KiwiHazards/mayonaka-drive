// Jump into traffic without the game: node tools/jumpin.mjs (exits with 1). Run it under --import ./tools/reads.mjs too.
// The kinds feel different from the first metre, the words, the rules of the four challenges, the pay, broken saves, and that over
// many random runs the save changes by fans and the list of drivers and by nothing else.
const J = await import('../js/jumpin.js'),
  { Body } = await import('../js/drive.js'),
  { Career, CAR_IDS } = await import('../js/career.js');
let bad = 0,
  n = 0;
const ok = (c, what) => {
  n++;
  if (!c && bad++ < 30) console.log('FAIL', what);
};

// ---- fourteen people, eight kinds of car: two to a kind, one each for the lorry and the night bus
const ONE = ['lorry', 'coach'];
ok(J.PEOPLE.length === 14 && new Set(J.PEOPLE.map(p => p.id)).size === 14, 'fourteen people');
for (const k in J.KINDS) ok(J.PEOPLE.filter(p => p.kind === k).length === (ONE.includes(k) ? 1 : 2), k + ': its drivers');
for (const p of J.PEOPLE) ok(J.KINDS[p.kind], p.id + ': a kind there is');
for (const k in J.KINDS) for (let i = 0; i < 6; i++) for (const last of [null, ...J.PEOPLE.map(p => p.id)]) ok(J.personFor(k, [], i, last)?.kind === k, k + ': somebody at the wheel');
const { RULES } = await import('../js/mix.js'),
  { HULL } = await import('../js/crash.js');
for (const n in J.KIND_OF) ok(HULL[n] && J.KINDS[J.KIND_OF[n]], n + ': has a size and a kind');
for (const k of ONE) ok(RULES[J.KINDS[k].ty]?.heavy, k + ': keeps out of the city');
for (const p of J.PEOPLE) {
  ok(J.TASKS[p.id], p.id + ': a task');
  for (const t of [p.hi, p.win, p.lose, p.task]) ok(t && t.length <= 90 && !/[—–]/.test(t), p.id + ': line ' + t);
  ok(p.stops.length >= (p.rule === 'stops' ? 3 : 1), p.id + ': places');
}

// ---- every kind from the first metre: pulling away, stopping from 60, and a flick of the wheel
const env = { curve: () => 0, half: 1e6, wet: 0, draft: 0 };
function car(kind, kmh) {
  const b = new Body(J.KINDS[kind].spec);
  b.set(J.KINDS[kind].spec, 1.7, 4.5);
  b.place(0, 0, kmh / 3.6);
  return b;
}
const go = (b, inp, until, max = 30) => {
  let t = 0;
  for (; t < max && !until(b, t); t += 1 / 120) b.step(1 / 120, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, ...inp }, env);
  return t;
};
const feel = {};
for (const k in J.KINDS) {
  const a = car(k, 0),
    away = go(a, { gas: 1 }, b => b.u >= 50 / 3.6),
    s = car(k, 60),
    s0 = s.s,
    stop = go(s, { brake: 1 }, b => b.u <= 0.3),
    way = s.s - s0,
    w = car(k, 40);
  go(w, { steer: 1, gas: 0.4 }, (b, t) => t >= 1);
  feel[k] = { away, way, stop, turn: Math.abs((w.psi * 180) / Math.PI), lag: 1 / J.KINDS[k].lag };
  console.log(`${k.padEnd(7)} 0-50 ${away.toFixed(1)} s, 60-0 ${way.toFixed(1)} m, turned in 1 s ${feel[k].turn.toFixed(0)} deg, wheel ${feel[k].lag.toFixed(2)} s`);
}
for (const big of ['truck', 'bus', 'lorry', 'coach'])
  for (const small of ['kei', 'taxi', 'saloon', 'coupe']) {
    ok(feel[big].way > feel[small].way * 1.35, `${big} stops much later than ${small}`);
    ok(feel[big].away > feel[small].away * 1.3, `${big} is slower away than ${small}`);
    ok(feel[big].lag > feel[small].lag * 2, `${big}: a slower wheel than ${small}`);
  }
ok(feel.kei.lag < feel.taxi.lag && feel.kei.turn >= feel.taxi.turn, 'the kei car is the eager one');
ok(feel.coupe.away < feel.taxi.away && feel.saloon.away < feel.taxi.away, 'coupe and saloon pull harder than the taxi');

ok(feel.coach.stop > feel.lorry.stop && feel.coach.lag > feel.lorry.lag && feel.coach.lag >= feel.bus.lag, 'the night bus is the slowest to answer');
ok(Math.abs(feel.lorry.away - feel.truck.away) > 0.8 && Math.abs(feel.coach.away - feel.bus.away) > 0.8, 'neither is an old one under a new name');

// ---- the four rules
const run = id => new J.Run(id, J.TASKS[id].len, J.PEOPLE.find(p => p.id === id).rule === 'gates' ? 8 : J.PEOPLE.find(p => p.id === id).rule === 'stops' ? 3 : 1);
for (const p of J.PEOPLE) {
  let r = run(p.id);
  ok(r.limit >= 45 && r.limit <= 190, `${p.id}: limit ${r.limit}`);
  while (!r.end) r.step(0.5);
  ok(!r.end.won && r.end.why === 'time', p.id + ': time runs out');
  r = run(p.id);
  r.step(1);
  if (p.rule === 'gates') for (let i = 0; i < 8; i++) r.gate(i > 1);
  else for (let i = 0; i < 3; i++) r.arrive();
  ok(r.end?.won, p.id + ': can be won');
  if (p.rule === 'gates') {
    r = run(p.id);
    for (let i = 0; i < 3; i++) r.gate(false);
    ok(r.end?.why === 'cones', p.id + ': three misses');
  }
  if (p.rule === 'care') {
    r = run(p.id);
    for (let i = 0; i < 600 && !r.end; i++) r.step(1 / 60, 0, -0.75);
    ok(r.end?.why === 'load' && r.time < 6, p.id + ': standing on the brake spoils it');
    r = run(p.id);
    for (let i = 0; i < 600; i++) r.step(1 / 60, 0.2, -0.18);
    ok(!r.end && r.load === 0, p.id + ': gentle is free');
    r.knock(5);
    const one = r.load;
    r.knock(5);
    ok(one > 0.3 && r.load === one, p.id + ': one scrape is one knock');
  }
}

// ---- the save: broken ones, and many random runs
for (const [d, want] of [
  [undefined, null],
  [null, null],
  ['ogata', null],
  [{}, null],
  [[], null],
  [['nobody', 3, null], null],
  [['ogata', 'ogata', 'x'], ['ogata']],
])
  ok(JSON.stringify(J.cleanJumps(d)) === JSON.stringify(want), 'clean ' + JSON.stringify(d));
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const strip = s => {
  const o = JSON.parse(JSON.stringify(s));
  delete o.fans;
  delete o.jumps;
  return JSON.stringify(o);
};
for (let k = 0; k < 400; k++) {
  const c = new Career();
  c.pickStarter(CAR_IDS[k % 3]);
  const before = strip(c.state);
  let fans = c.state.fans || 0;
  const done = new Set();
  ok(!('jumps' in c.state), 'no field before the first win');
  for (let i = 0, m = 1 + ((rnd() * 9) | 0); i < m; i++) {
    const p = J.PEOPLE[(rnd() * J.PEOPLE.length) | 0],
      r = run(p.id);
    while (!r.end) {
      const x = rnd();
      r.step(0.4, rnd() * 0.5, rnd() * -0.4);
      if (x < 0.05) r.knock(rnd() * 6);
      else if (x < 0.15) r.gate(rnd() < 0.8);
      else if (x < 0.2) r.arrive();
      else if (x < 0.21) r.finish(false, 'left');
    }
    if (r.end.won) {
      const got = J.pay(c.state, p.id);
      ok(got === (done.has(p.id) ? J.FANS.again : J.FANS.first), 'pay');
      done.add(p.id);
      fans += got;
    }
  }
  ok((c.state.fans || 0) === fans, 'fans add up');
  ok(strip(c.state) === before, 'nothing else in the save moved');
  const back = new Career(JSON.parse(JSON.stringify(c.state)));
  ok(JSON.stringify(back.state.jumps) === JSON.stringify(c.state.jumps) && (back.state.fans || 0) === fans, 'read back whole');
}
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
