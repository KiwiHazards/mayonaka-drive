// node tools/school.mjs [IDS=b1,s5] [ONLY=rules|drive] : the driving school in Node (exits with 1). Rules, medals, pay, saves; then
// every test driven with on/off keys (tools/schooldriver.js) on the game's own physics and walls: each gold has to be reached, a
// careful driver has to get a medal, and a slide driven round without sliding must not get more than nothing.
const S = await import('../js/school.js'),
  { Career, EVENTS, SHOPS, TRAPS, CAR_STATS } = await import('../js/career.js'),
  { PAINTS } = await import('../js/fleet.js').catch(() => ({})),
  { ROAD, RING } = await import('../js/net.js'),
  T = await import('../js/taxi.js'),
  F = await import('../js/finds.js'),
  H = await import('../js/stash.js'),
  { Body } = await import('../js/drive.js'),
  { reads } = await import('../js/readable.js'),
  { go } = await import('./school-sim.mjs'),
  { PLANS, STRAIGHT } = await import('./schooldriver.js');
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')));
let bad = 0,
  n = 0;
const ok = (c, what) => {
  n++;
  if (!c) (bad++, console.log('FAIL', what));
};

// ---- the list
ok(S.TESTS.length === 15 && S.LICENCES.every(l => S.testsOf(l.id).length === 5), 'three licences of five tests');
for (const t of S.TESTS) {
  ok(t.times[0] < t.times[1] && t.times[1] < t.times[2] && S.limitOf(t) > t.times[2], t.id + ': medal times in order');
  ok(t.task.length <= 38 && t.tip.length <= 110 && !/[—–]/.test(t.task + t.tip + t.name), `${t.id}: short words (${t.task.length}, ${t.tip.length})`);
  ok(CAR_STATS[S.licence(t.licence).car], t.id + ': its car');
  const { cones, steps } = S.lay(t);
  for (const c of cones) {
    const half = t.road === 'pass' || t.road === 'garage' ? 18 : 7.75;
    ok(Math.abs(c.lat) < half && c.s > 0 && c.s < ROAD[c.road].path.len, `${t.id}: a cone on the road (${c.road} ${c.s} ${c.lat})`);
  }
  ok(steps.length > 0 && steps.at(-1).kind, t.id + ': an end');
  // nothing within reach of the car as it starts
  ok(!cones.some(c => c.road === t.road && Math.abs(c.s - t.s) < 3.8 && Math.abs(c.lat - t.lat) < 1.3), t.id + ': room at the start');
}
if (PAINTS) for (const l of S.LICENCES) ok(PAINTS[l.paint]?.name, l.id + ': its paint');
ok(new Set(S.LICENCES.map(l => l.paint)).size === 3 && S.LICENCES.every(l => l.paint > 10), 'three paints nobody else gives');
// the place at the kerb is clear of everything else
const me = SHOPS.find(q => q.kind === 'school'),
  mine = me.road || RING[me.di];
for (const [o, what] of [
  ...[...EVENTS, ...TRAPS, ...SHOPS.filter(q => q !== me)].map(o => [{ road: o.road || RING[o.di], s: o.s }, o.id]),
  ...T.PLACES.map(p => [p, p.id]),
  ...F.FINDS.map(f => [f.place, f.id]),
  ...Object.values(H.HOT).map(f => [f.place, f.id]),
])
  if (o.road === mine) ok(Math.abs(o.s - me.s) >= 30, `the school is ${Math.abs(o.s - me.s)} m from ${what}`);
ok(new Career({}).welcome(me), 'open from chapter 1');

// ---- the rules, with a car moved by hand
const flat = o => ({ id: 'x', licence: 'b', road: 'bay', s: 800, lat: 0, times: [5, 6, 8], v: 10, ...o }),
  DT = 1 / 60,
  car = () => Object.assign(new Body({ ...spec, gears: [20, 40] }, 1.6, 4), { off: 0 });
const { specOf } = await import('../js/career.js'),
  spec = specOf('momo', {});
/** Take the car along points [s, lat, psi] in so many steps each */
const walk = (run, b, pts, each = 60, v = 10) => {
  let [s0, l0, p0] = pts[0];
  for (const [s, l, p = 0] of pts.slice(1)) {
    for (let i = 1; i <= each && !run.end; i++) {
      const k = i / each;
      Object.assign(b, { s: s0 + (s - s0) * k, lat: l0 + (l - l0) * k, psi: (p0 || 0) + (p - (p0 || 0)) * k, u: v, hit: null });
      run.step(DT, b, 'bay', { gas: 1 });
    }
    [s0, l0, p0] = [s, l, p];
  }
  return run.end;
};
{
  const g = (s, lat, w, o) => ({ kind: 'gate', s, lat, w, ...o }),
    end = g(900, 0, 15.6, { bare: 1 }),
    t = flat({ steps: [g(830, 0, 4), g(860, 0, 4), end] });
  let r = new S.Run(t),
    e = walk(r, car(), [[800, 0], [910, 0]], 240);
  ok(e.won && !e.hits && !e.missed && e.time === Math.floor((100 / 110) * 4 * 100) / 100, `clean: ${JSON.stringify(e)}`);
  ok(e.medal === 3, 'gold for a quick one');
  r.reset();
  e = walk(r, car(), [[800, 1.5], [845, 1.5], [850, 0], [910, 0]], 80);
  ok(e.won && e.hits === 1 && !e.missed, `one cone on the right and still through: ${JSON.stringify(e)}`);
  ok(Math.abs(e.time - ((160 + (50 / 60) * 80) / 60 + S.COST.cone)) < 0.05, 'a cone costs a second');
  r.reset();
  ok(!r.cones.some(c => c.hit) && r.total === 0 && !r.end && r.i === 0, 'from the start again');
  e = walk(r, car(), [[800, 6], [910, 6]], 240);
  ok(e.won && e.missed === 2 && !e.hits && Math.abs(e.time - 3.63 - 2 * S.COST.gate) < 0.02, `two gates left out: ${JSON.stringify(e)}`);
  // the wrong way through does not count
  r.reset();
  walk(r, car(), [[840, 0], [820, 0]], 60);
  ok(r.i === 0, 'not backwards');
  // a wall
  r.reset();
  const b = car();
  walk(r, b, [[800, 0], [805, 0]], 5);
  b.hit = { v: 0.3 };
  r.step(DT, b, 'bay', { gas: 1 });
  ok(!r.end, 'leaning on a wall is let go');
  b.hit = { v: 1 };
  ok(r.step(DT, b, 'bay', { gas: 1 }) && !r.end.won && r.end.why === 'wall' && !r.end.medal, 'a wall fails');
  // too long
  r.reset();
  walk(r, car(), [[800, 0], [801, 0]], 60 * 60);
  ok(r.end && r.end.why === 'time', 'out of time');
  // strict cones
  const q = new S.Run(flat({ strict: 1, steps: [g(830, 0, 4), end] }));
  ok(walk(q, car(), [[800, 1.5], [910, 1.5]], 240)?.why === 'cone', 'a strict test ends at the first cone');
  // a standing start waits
  const w = new S.Run(flat({ v: 0, steps: [end] })),
    c = car();
  c.place(800, 0);
  for (let i = 0; i < 300; i++) w.step(DT, c, 'bay', { gas: 0 });
  ok(w.time === 0 && !w.end, 'the clock waits for the gas');
}
{
  const bx = (o = {}) => new S.Run(flat({ steps: [{ kind: 'box', s: 830, lat: 0, len: 6, wid: 3, turn: 0, face: 0, tol: 0.35, most: 0.3, ...o }] })),
    rest = (r, s, lat, psi = 0) => {
      const b = car();
      Object.assign(b, { s, lat, psi, u: 0, w: 0 });
      for (let i = 0; i < 12 && !r.end; i++) r.step(DT, b, 'bay', { gas: 1 });
      return r.end;
    };
  ok(rest(bx(), 830, 0)?.won, 'stopped in the box');
  ok(!rest(bx(), 831.1, 0), 'a corner over the end');
  ok(rest(bx(), 830.9, 0)?.won, 'just inside');
  ok(!rest(bx(), 830, 0.8), 'a corner over the side');
  ok(!rest(bx(), 830, 0, 0.45), 'askew');
  ok(!rest(bx({ face: Math.PI }), 830, 0), 'facing the wrong way');
  ok(rest(bx({ face: Math.PI }), 830, 0, Math.PI)?.won, 'facing back');
  ok(walk(bx(), car(), [[815, 0], [850, 0]], 120) === null, 'driving through is not stopping');
}
{
  // the clock of a slide
  const t = flat({ slide: [0, 1], steps: [{ kind: 'gate', s: 900, lat: 0, w: 15.6, bare: 1 }] }),
    a = new S.Run(t),
    b = car();
  Object.assign(b, { s: 810, lat: 0, u: 10, beta: 0 });
  for (let i = 0; i < 60; i++) a.step(DT, b, 'bay', {});
  ok(Math.abs(a.time - S.STRAIGHT) < 0.01, 'straight: three seconds for one');
  b.beta = 0.4;
  a.reset();
  for (let i = 0; i < 60; i++) a.step(DT, b, 'bay', {});
  ok(Math.abs(a.time - 1) < 0.01, 'sideways: the clock as it is');
}

// ---- medals, pay, prizes, the save
{
  const c = new Career({}),
    s = c.state,
    t = S.byId('b1'),
    [gold, silver, bronze] = t.times,
    l = S.licence('b');
  const before = JSON.stringify(c.toJSON());
  ok(!('school' in s) && !before.includes('"school"'), 'no field before the first medal');
  let a = S.award(s, 'b1', bronze + 0.01);
  ok(!a.medal && !a.cash && JSON.stringify(c.toJSON()) === before, 'nothing for too slow');
  const cash = s.cash,
    fans = s.fans;
  a = S.award(s, 'b1', bronze);
  ok(a.medal === 1 && a.cash === l.cash[0] && s.cash === cash + l.cash[0] && a.best, 'bronze pays');
  a = S.award(s, 'b1', bronze - 0.1);
  ok(a.medal === 1 && a.cash === 0 && a.fans === 0 && a.best && s.cash === cash + l.cash[0], 'the same medal pays nothing');
  a = S.award(s, 'b1', gold);
  ok(a.medal === 3 && a.had === 1 && a.cash === l.cash[1] + l.cash[2], 'gold pays silver and gold');
  a = S.award(s, 'b1', silver);
  ok(a.cash === 0 && S.medalOf(s, 'b1') === 3 && S.bestOf(s, 'b1') === gold && !a.best, 'a worse go changes nothing');
  ok(s.cash === cash + l.cash[0] + l.cash[1] + l.cash[2] && s.fans === fans + 3 * l.fans, 'all three medals once');
  const direct = new Career({}).state;
  ok(S.award(direct, 'b1', gold).cash === l.cash.reduce((x, y) => x + y), 'gold at once pays all three');
  ok(S.award(s, 'nothing', 1).medal === 0 && S.award(s, 'constructor', 1).medal === 0, 'no such test');
  // licences open one after another
  ok(S.openTo(s, 'b') && !S.openTo(s, 'a') && !S.openTo(s, 's'), 'only B at first');
  for (const q of S.testsOf('b')) a = S.award(s, q.id, q.times[2]);
  ok(a.licence && a.opened.id === 'a' && S.openTo(s, 'a') && !S.openTo(s, 's') && a.prize === null, 'B done opens A');
  ok(!S.paintsOf(s).length, 'no paint for bronze');
  c.state.cars.tsubame = { parts: {}, look: { paint: 0, wheels: 0, wing: 0, glow: 0 }, owned: [] };
  c.setLook('tsubame', { paint: l.paint });
  ok(s.cars.tsubame.look.paint !== l.paint, 'and none to be had');
  for (const q of S.testsOf('b')) a = S.award(s, q.id, q.times[0]) || a;
  ok(S.paintsOf(s).join() === String(l.paint) && S.gradeOf(s, 'b') === 3, 'all gold: the paint');
  const cost = c.lookCost('tsubame', { paint: l.paint });
  ok(c.setLook('tsubame', { paint: l.paint }).ok && s.cars.tsubame.look.paint === l.paint && cost === 0, `worn, for nothing (${cost})`);
  const back = new Career(JSON.parse(JSON.stringify(c.toJSON())));
  ok(JSON.stringify(back.state.school) === JSON.stringify(s.school) && back.state.cars.tsubame.look.paint === l.paint, 'kept through a save');
  const whole = new Career({});
  whole.pickStarter('momo');
  for (const q of S.TESTS) S.award(whole.state, q.id, q.times[0]);
  whole.setLook('momo', { paint: S.licence('s').paint });
  ok(whole.state.cars.momo.look.paint === S.licence('s').paint && reads(whole.toJSON()), 'the save can be read back whole');
  const cheat = c.toJSON();
  delete cheat.school;
  ok(new Career(JSON.parse(JSON.stringify(cheat))).state.cars.tsubame.look.paint < 8, 'no paint without the medals');
  // the last one tells of the prize
  const p = new Career({}).state;
  let last;
  for (const q of S.testsOf('b')) last = S.award(p, q.id, q.times[0]);
  ok(last.prize === l.paint && last.licence, 'the prize is told once');
  ok(S.award(p, 'b5', 1).prize === null, 'and not again');
  for (const junk of [null, 1, 'x', [], [1], { b1: 1 }, { b1: [4, 10] }, { b1: [0, 10] }, { b1: [3, -1] }, { b1: [3, 1.5] }, { b1: [3] }, { zz: [3, 100] }, { b1: ['3', 100] }, { __proto__: [3, 5] }]) {
    const x = new Career({ school: junk });
    ok(!('school' in x.state), 'dropped: ' + JSON.stringify(junk));
  }
  const some = new Career({ school: { b1: [2, 2400], b2: [9, 1], extra: [1, 2] } }).state.school;
  ok(JSON.stringify(some) === '{"b1":[2,2400]}', 'the good half is kept');
  const old = { cash: 5, cars: { momo: {} }, current: 'momo' };
  ok(!('school' in new Career(old).toJSON()), 'an old save gets no field');
}
console.log(`${n} checks of the rules, ${bad} failed`);

// ---- driven
if (arg.ONLY !== 'rules') {
  const NAMES = ['none', 'bronze', 'silver', 'gold'],
    BOLD = [{}, { dare: 1, brake: 0.95 }, { dare: 0.94, brake: 0.92 }, { dare: 0.82, brake: 0.82 }, { dare: 1.06, brake: 0.98 }],
    CAREFUL = [
      { dare: 0.55, brake: 0.55, hold: 8, slide: { want: 0.26, dare: 0.5 } }, // slide: a small angle, slowly
      { dare: 0.5, brake: 0.6, hold: 7, slide: { want: 0.25, dare: 0.6 } },
      { dare: 0.6, brake: 0.6, slide: { want: 0.32, dare: 0.55 } },
    ];
  for (const t of S.TESTS) {
    if (arg.IDS && !arg.IDS.split(',').includes(t.id)) continue;
    const say = r => (r.won ? `${r.time.toFixed(2)}${r.hits ? ` ${r.hits} cones` : ''}${r.missed ? ` ${r.missed} gates` : ''}` : r.why);
    let best = null,
      golds = 0;
    const all = BOLD.map(o => {
      const r = go(t, PLANS[t.id], o);
      if (r.won && (!best || r.time < best.time)) best = r;
      golds += r.medal === 3;
      return say(r);
    });
    ok(best?.medal === 3, `${t.id}: gold (${t.times[0]}) is not reached: ${all.join(', ')}`);
    // room to spare: not only the driver's one best go
    ok(best && best.time <= t.times[0] * 0.985, `${t.id}: gold ${t.times[0]} leaves no margin over ${best?.time}`);
    ok(golds >= 2, `${t.id}: gold only ${golds} times in ${BOLD.length}`);
    const slow = CAREFUL.map(o => go(t, PLANS[t.id], o)),
      sure = slow.filter(r => r.medal);
    ok(sure.length >= 2, `${t.id}: a careful driver without a medal: ${slow.map(say).join(', ')} (bronze ${t.times[2]})`);
    let note = '';
    if (STRAIGHT[t.id]) {
      const r = [0.7, 0.85, 1].map(dare => go(t, STRAIGHT[t.id], { dare }));
      ok(r.every(x => !x.medal), `${t.id}: a medal without sliding: ${r.map(say)}`);
      note = `, without sliding ${r.map(say).join(' ')}`;
    }
    console.log(
      `${t.id} ${t.name.padEnd(20)} gold ${t.times[0]} silver ${t.times[1]} bronze ${t.times[2]} | bold ${all.join(', ')} (${golds} gold) | careful ${slow.map(r => `${say(r)} ${NAMES[r.medal]}`).join(', ')}${note}`,
    );
  }
}
console.log(bad ? `${bad} FAILED` : 'all good');
process.exit(bad ? 1 : 0);
