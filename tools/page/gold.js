// PORT=8123 node tools/page.mjs OUT page/gold.js : the gold ghost in the game. Every timed event: the figure on the card, the
// drawn car at the finish at that time and in the player's world all the way, the time it takes to make; then choosing between
// your best, gold and none, the gap and result lines, retry, quit, and nothing of it ever stored.
window.keepui = true;
const G = await import('./js/ghost.js'),
  N = await import('./js/net.js'),
  { EVENTS, eventLength } = await import('./js/career.js'),
  { profile } = await import('./js/drive.js'),
  { router } = await import('./tools/router.js');
window.D_ = D;
eval(PILOT);
let bad = 0;
const out = [],
  ok = (c, m) => {
    if (!c) bad++;
    out.push((c ? 'ok    ' : 'FAIL  ') + m);
  };
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const k of ['mayonaka.ghosts', 'mayonaka.ghost', 'mayonaka.ghost.pick']) localStorage.removeItem(k);
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
for (const id of ['kagero', 'suisei', 'raiden']) C.career.addCar(id);
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const read = C.read.bind(C),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  still = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0 }),
  CAR = { 1: 'tsubame', 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'raiden' },
  timed = EVENTS.filter(e => e.type === 'time');
const begin = id => {
  C.roam();
  res = null;
  const t0 = performance.now();
  C.start(id);
  return performance.now() - t0;
};

// ---------- every timed event, in the slowest and fastest of the cars ----------
for (const e of timed)
  for (const car of [CAR[e.chapter], 'tsubame', 'raiden']) {
    C.career.state.current = car;
    C.ghost.golds = {};
    const ms = begin(e.id),
      gh = C.ghost,
      gold = C.career.par(e);
    ok(gh.gold && gh.car && gh.time === gold && C.par[0] === gold, `${e.id} ${car}: a gold ghost for ${gold.toFixed(2)} s, event start ${ms.toFixed(0)} ms`);
    if (!gh.run) continue;
    // the player's world goes where the ghost is: the drawn car must be there at every moment, and move smoothly
    const o = {};
    let hidden = 0,
      jump = 0,
      was = null,
      wdi = -1;
    const at = t => {
      G.sample(gh.run, t * G.RATE, o);
      if (e.road) {
        const R = N.ROADS[o.road];
        S.di = R.di;
        if (R.di === 3) S.road = R.id;
        C.body.s = o.s;
      } else {
        const [di, s] = C.where(C.g0 + o.s);
        S.di = di;
        C.body.s = s;
      }
      C.body.lat = -o.lat; // out of the way, so that the fade says nothing
      gh.clock = t;
      gh.pose(1 / 30);
      return gh.car.group;
    };
    for (let t = 0; t <= gold; t += 1 / 30) {
      const g = at(t);
      if (!g.visible) hidden++;
      else if (was && wdi === S.di) jump = Math.max(jump, Math.hypot(g.position.x - was[0], g.position.z - was[1]));
      was = g.visible ? [g.position.x, g.position.z] : null;
      wdi = S.di;
    }
    const g = at(gold);
    let off;
    if (e.road) off = o.road === N.ROADS.indexOf(N.ROAD[e.to.road]) ? Math.abs(Math.abs(o.s - e.to.s) - 14) : 999;
    else off = Math.abs(o.s - eventLength(e));
    ok(off < 1.5 && !hidden && jump < 3, `${e.id} ${car}: at gold time ${off.toFixed(2)} m from the finish line, hidden ${hidden} times, longest step ${jump.toFixed(2)} m in 1/30 s`);
    gh.pose(0);
  }

// ---------- driven: the gap, the result, what is kept ----------
function drive(id, { top = 34, stop = 1e9, every } = {}) {
  const e = EVENTS.find(e => e.id === id);
  C.read = read;
  delete C.read;
  begin(id);
  C.ev = { ...C.ev, traffic: 0 };
  const auto = e.road ? router(D, C, S, N, top, false) : null;
  let set = false;
  for (let t = 0; t < 420 && !res && C.time < stop; t += 1 / 60) {
    C.update(1 / 60);
    if (auto) {
      if (C.mode === 'run' && !set) set = auto.trip(e.to);
      auto.tick();
    } else window.pilot(C, S, { prof });
    every?.();
  }
  return res;
}
const career = () => JSON.stringify([C.career.state.cash, C.career.state.fans, C.career.state.done]),
  menu = D.menu(),
  btn = v => document.querySelector(`[data-k="ghost-${v}"]`),
  pressed = () => ['own', 'gold', 'off'].filter(v => btn(v)?.getAttribute('aria-pressed') === 'true').join(),
  card = id => {
    C.read = still;
    C.roam();
    menu.event(id);
    return document.querySelector('.cm-ghost')?.textContent;
  },
  facts = () => [...document.querySelectorAll('.cm-facts > div')].map(d => d.textContent).filter(t => /ghost/i.test(t));

for (const id of ['clock1', 'city1', 'city4']) {
  localStorage.removeItem('mayonaka.ghosts');
  localStorage.removeItem('mayonaka.ghost.pick');
  C.career.state.current = id === 'city4' ? 'suisei' : 'tsubame';
  C.career.state.done = {};
  const text = card(id);
  ok(pressed() === 'gold' && !btn('own'), `${id}, no run yet: "${text}"`);
  menu.close();
  const gaps = [];
  let last = null,
    hud = '';
  const first = drive(id, {
    every: () => {
      if (C.ghost.label !== last) {
        last = C.ghost.label;
        if (last) gaps.push(last);
      }
    },
  });
  const n = gaps.map(g => +g.text.replace('−', '-').replace('±', ''));
  ok(gaps.length > 20 && gaps.every(g => g.gold), `${id}: ${gaps.length} gaps, all gold, from ${Math.min(...n)} to ${Math.max(...n)}, last ${n.at(-1)} against a result of ${(first?.ghost?.time - first?.ghost?.gold).toFixed(2)}`);
  ok(Math.abs(n.at(-1) - (first.ghost.time - first.ghost.gold)) < 1.5, `${id}: the last gap agrees with the result`);
  const kept = G.load(id);
  ok(first.ghost.saved && kept && Math.abs(kept.t - first.ghost.time) < 0.01 && Object.keys(JSON.parse(localStorage['mayonaka.ghosts'])).length === 1, `${id}: your own run is kept, the gold one is not`);
  menu.results(
    EVENTS.find(e => e.id === id),
    { ...first, medal: 'gold', cash: 0 },
  );
  ok(facts().length === 2 && /^Gold ghost 金(Beaten by \d|\d)/.test(facts()[0]) && facts()[1] === 'GhostSaved for next time'.replace('Ghost', 'Your ghost'), `${id}: the result reads "${facts().join(' / ')}"`);
  menu.close();
}

// switching on the card, with a run of your own
drive('clock1');
card('clock1');
ok(pressed() === 'own', `with a run of your own: your best (${pressed()})`);
btn('gold').click();
ok(pressed() === 'gold', 'gold chosen');
menu.close();
drive('clock1', { stop: 20 });
ok(C.ghost.gold && C.ghost.label?.gold, `racing gold with a run of your own: gap "${C.ghost.label?.text}"`);
step(0.1);
card('clock1');
ok(pressed() === 'gold', 'remembered');
btn('own').click();
menu.close();
const own = drive('clock1');
menu.results(
  EVENTS.find(e => e.id === 'clock1'),
  { ...own, medal: 'gold', cash: 0 },
);
ok(!own.ghost.gold && facts().length === 1 && /^Ghost/.test(facts()[0]), `against your best, one line: "${facts().join(' / ')}"`);
menu.close();
drive('clock1', { stop: 20 });
ok(!C.ghost.gold && C.ghost.run && C.ghost.label && !C.ghost.label.gold, 'your best chosen: your car, and a plain gap');
card('clock1');
btn('off').click();
menu.close();
drive('clock1', { stop: 20 });
ok(!C.ghost.run && !C.ghost.car && !C.hud().ghost, 'off: none');
drive('clock2', { stop: 6 });
ok(!C.ghost.run, 'off holds for events with no run too');
card('clock2');
ok(pressed() === 'off', 'and the card says so');
btn('gold').click();
menu.close();

// retry and quit
const n0 = () => C.E.scene.children.length;
drive('clock2', { stop: 3 });
const before = n0(),
  stored = localStorage['mayonaka.ghosts'];
let slow = 0;
for (let i = 0; i < 20; i++) {
  begin('clock2');
  slow = Math.max(slow, begin('clock2'));
  step(0.2);
  C.roam();
}
ok(n0() === before && localStorage['mayonaka.ghosts'] === stored && !C.ghost.car && Object.values(C.ghost.pool).every(h => !h.group.visible), `20 retries and quits: nothing left behind, a retry takes ${slow.toFixed(0)} ms at most`);

// money and medals are the same whichever ghost is raced
const results = [];
for (const v of ['gold', 'own', 'off']) {
  const state = career();
  G.setChoice('clock1', v);
  const g = JSON.parse(localStorage['mayonaka.ghosts']);
  seed = 7;
  const r = drive('clock1');
  results.push(`${r.medal} ${r.time.toFixed(2)} ${r.cash}`);
  localStorage['mayonaka.ghosts'] = JSON.stringify(g);
  const [cash, fans, done] = JSON.parse(state);
  Object.assign(C.career.state, { cash, fans, done });
}
ok(new Set(results).size === 1, `the same result against gold, your best and none: ${results.join(' | ')}`);
C.leaveMode();
ok(!C.ghost.car, 'leaving the campaign hides it');
out.push(bad ? `${bad} FAILED` : 'all passed');
return out.join('\n');
