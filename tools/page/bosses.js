// PORT=8123 node tools/page.mjs OUT page/bosses.js
// Bosses can be damaged (js/takedown.js): each of their duels, a pink slip, a rematch and a highway battle, wrecked by shoves into the wall. It must
// take more than an ordinary rival does, count as a win, leave no dawn lead, and leave free roam in order. The two who are never damaged stay whole.
const { EVENTS, RIVALS } = await import('./js/career.js'),
  { BOSSES, SAFE } = await import('./js/takedown.js'),
  { raceFor } = await import('./js/slips.js');
const T = C.takedown,
  b = C.body,
  out = [],
  pops = [];
let bad = 0;
const ok = (v, what, more = '') => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'BAD '} ${what} ${more}`);
};
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.career.state.fans = 1e6;
C.E.pop = t => pops.push(t);
C.E.showResults = () => {};
C.E.shop = () => {};
C.E.lesson = () => false;
const run = sec => {
  for (let i = 0; i < sec * 60; i++) C.update(1 / 60);
};
const go = e => {
  C.roam();
  C.start(e);
  for (let i = 0; i < 1500 && C.mode !== 'run'; i++) C.update(1 / 60);
};
/** The push and the wall of js/takedown.js, again and again. Returns how many it took */
const shove = r => {
  for (let n = 1; n < 40; n++) {
    r.push = 2;
    r.shove = 1;
    T.struck(r, 6);
    if (r.harm?.out) return n;
    run(0.5);
    if (C.mode === 'done') return -1;
  }
  return 99;
};
for (const e of EVENTS.filter(e => e.type === 'duel' && !e.drag && !e.lead && BOSSES.has(e.shadow ? 'shadow' : e.legend ? 'onda' : e.rivals[0]))) {
  go(e.id);
  const r = C.rivals[0];
  if (!r || C.mode !== 'run') {
    ok(false, e.id, 'did not start ' + C.mode);
    continue;
  }
  if (SAFE.has(r.r.id)) {
    r.push = 2;
    T.struck(r, 6);
    ok(!r.harm && r.down === undefined, `${e.id}: ${r.r.id} takes nothing`);
    continue;
  }
  const n = shove(r),
    down = r.down;
  run(0.2);
  ok(n > 5 && n < 20 && down === undefined && C.mode === 'done' && C.result.won && !(C.result.lead > 0), `${e.id}: ${r.r.name} wrecked, won`, `${n} shoves, medal ${C.result?.medal}, ${C.result?.why}`);
}
// an ordinary duel stays as it was
go('duel1');
ok(C.rivals[0].harm === null, 'an ordinary duel: no damage');
// a pink slip and a rematch, made on the fly
for (const [what, more] of [['pink slip', { slip: false }], ['rematch', {}]]) {
  const e = { ...raceFor('gen', 0), ...more };
  if (what === 'rematch') Object.assign(e, { slip: false, id: 'mail' });
  ok(T.mortal({ r: RIVALS.gen }, { ...e, slip: what !== 'rematch', mail: what === 'rematch' }) && !T.mortal({ r: RIVALS.mari }, { ...e, slip: true }), `${what}: against a boss, and no one else`);
}
// a battle on the loop
C.roam();
C.put(0, 700, -5.4, 20);
C.read = () => Object.assign(C.inp, { steer: 0, gas: 0.45, brake: 0, hand: 0, nos: 0, up: 0, down: 0 });
C.battle.challenge('gen');
C.battle.now && (C.battle.now.phase = 'run');
for (let i = 0; i < 3000 && C.battle.now?.phase !== 'run'; i++) C.update(1 / 60);
if (C.battle.now) {
  // no time passes between the shoves, so that nobody drives out of the battle meanwhile
  const r = C.battle.now.r;
  let n = 0;
  while (!r.harm.out && n++ < 40) {
    r.harm.wait = 0;
    r.push = 2;
    r.shove = 1;
    T.struck(r, 6);
  }
  const before = C.battle.now;
  run(0.1);
  ok(n === 9 && before && !C.battle.now?.r?.v, 'a highway battle: wrecked, won', `${n} shoves; ${JSON.stringify(C.career.state.rec?.gen)}; ${pops.slice(-3).join(' / ')}`);
} else ok(false, 'no battle');
C.roam();
run(1);
ok(C.mode === 'roam', 'free roam afterwards');
out.push(bad ? 'FAILED ' + bad : 'all right');
return out.join('\n');
