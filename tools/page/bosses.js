// PORT=8123 node tools/page.mjs OUT page/bosses.js
// Everybody you race alone can be damaged (js/takedown.js): each duel and drag race, a pink slip, a rematch and a highway battle, wrecked by shoves
// into the wall. It must take a boss more than an ordinary rival, count as a win, leave no dawn lead, spin nobody, and leave free roam in order.
// Then the tandems, shoved for real, and a real shove down and up the mountain roads. ONLY=duels|tandems|hills|all
const { EVENTS, RIVALS } = await import('./js/career.js'),
  { BOSSES } = await import('./js/takedown.js'),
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
for (const e of 'ONLY' === 'duels' || 'ONLY' === 'all' ? EVENTS.filter(e => e.type === 'duel') : []) {
  go(e.id);
  const r = C.rivals[0];
  if (!r || C.mode !== 'run') {
    ok(false, e.id, 'did not start ' + C.mode);
    continue;
  }
  const boss = BOSSES.has(r.r.id),
    n = shove(r),
    down = r.down;
  run(0.2);
  ok(n === (boss ? 9 : 5) && down === undefined && C.mode === 'done' && C.result.won && C.result.lead === null && C.result.rewound, `${e.id}: ${r.r.name} wrecked, won`, `${n} shoves, ${C.result?.why}`);
}
const read = steer => () => Object.assign(C.inp, { steer, gas: 1, brake: 0, hand: 0, nos: 0, up: 0, down: 0 });
// a tandem: beside him, wheel over, again and again
for (const e of 'ONLY' === 'tandems' || 'ONLY' === 'all' ? EVENTS.filter(e => e.lead) : []) {
  go(e.id);
  const { foe, him } = C.duo,
    kept = C.read;
  C.result = null;
  C.score = C.duo.score = 5000;
  let n = 0;
  const seen = [];
  while (C.mode === 'run' && n++ < 60) {
    const gap = (foe.wid + b.width) / 2 + 0.1,
      way = him.dir;
    b.place(him.s, him.lat - gap * way, Math.max(12, him.v), (way < 0 ? Math.PI : 0) + 0.25);
    C.sync(0);
    C.read = read(0.9);
    const was = foe.harm.hit;
    run(0.5);
    if (foe.harm.hit > was) seen.push(+foe.harm.engine.toFixed(2));
  }
  ok(foe.harm.out && C.mode === 'done' && C.result.why && C.result.score >= 4000 && foe.harm.right > foe.harm.left, `${e.id}: ${foe.r.name} wrecked, run over`, `${n} goes, engine ${seen}, ${C.result?.score} points, ${C.result?.why}, pops ${pops.slice(-2)}`);
  C.read = kept;
}
// real shoves where the road is a hill, both ways across
for (const id of 'ONLY' === 'hills' || 'ONLY' === 'all' ? ['pass5', 'kuro6', 'asakusa2', 'drag1'] : [])
  for (const side of [-1, 1]) {
    go(id);
    const r = C.rivals[0],
      kept = C.read,
      dir = C.ev.dir || 1;
    run(3);
    for (let i = 0; i < 6 && C.mode === 'run'; i++) {
      const gap = (r.wid + b.width) / 2 + 0.1,
        s = r.sim || r.s === undefined ? C.local(r.g) : r.s;
      b.place(s, r.lat - side * dir * gap, Math.max(15, r.v), (dir < 0 ? Math.PI : 0) + 0.14 * side);
      C.sync(0);
      C.lastG = C.G(S.di, b.s);
      C.read = read(0.9 * side);
      run(0.9);
    }
    const [near, far] = side > 0 ? [r.harm.left, r.harm.right] : [r.harm.right, r.harm.left];
    ok(r.harm.hit > 0 && near > 0 && !(r.down > 0), `${id}, shoved to the ${side > 0 ? 'right' : 'left'}: damaged on the side you are on`, `near ${near.toFixed(2)}, far (the wall) ${far.toFixed(2)}, pace ${r.harm.pace.toFixed(2)}, blows ${r.harm.hit}`);
    C.read = kept;
  }
// a pink slip and a rematch, made on the fly
for (const [what, more] of [['pink slip', { slip: false }], ['rematch', {}]]) {
  const e = { ...raceFor('gen', 0), ...more };
  if (what === 'rematch') Object.assign(e, { slip: false, id: 'mail' });
  ok(T.mortal({ r: RIVALS.gen }, { ...e, slip: what !== 'rematch', mail: what === 'rematch' }) && T.mortal({ r: RIVALS.mari }, { ...e, slip: true }), `${what}: against anybody`);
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
