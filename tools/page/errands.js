// PORT=8123 node tools/page.mjs OUT page/errands.js : city runs at the edges. Quit, retry, recover, results on the way down a road,
// your own destination kept through a run, a drift run that ends in a tunnel, rain, old saves, and loop events that still never fork.
const { EVENTS, Career } = await import('./js/career.js'),
  N = await import('./js/net.js');
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
let res = null,
  bad = 0;
C.E.showResults = (e, r) => (res = r);
C.save = () => {};
const out = [],
  b = C.body,
  gps = D.menu().gps,
  ok = (c, m) => (c || bad++, out.push((c ? 'ok   ' : 'FAIL ') + m)),
  hud = () => gps.hud(C.hud()),
  go = id => {
    res = null;
    C.start(id);
    step(4);
    hud();
  };
// guidance
C.roam();
gps.setTarget('garage');
hud();
go('city1');
ok(gps.target?.name === 'Jimbocho', 'the run leads to its goal');
gps.setTarget('dealer');
hud();
ok(gps.target?.name === 'Jimbocho', 'a destination picked on the way does not replace it');
C.roam();
hud();
ok(gps.target?.key === 'dealer', 'and is there after quitting');
go('city1');
gps.clear();
C.roam();
hud();
ok(!gps.target, 'clearing during a run clears your own');
ok(!C.ev && C.mode === 'roam' && C.free, 'quit goes back to free roam');
// arrival facing down the road, then the coast to a stop
go('city5');
ok(S.wantRain, 'rain');
C.put(0, 900, 2.1, 0, 'roppongi');
b.place(900, 2.1, 30, Math.PI);
step(6, { gas: true });
ok(res?.medal && Math.abs(Math.abs(b.psi) - Math.PI) < 0.4 && b.lat > 0, `arrive downhill: ${res?.medal}, psi ${b.psi.toFixed(2)}, lat ${b.lat.toFixed(1)}`);
ok(C.ret?.road === 'roppongi', 'carry on at the goal');
// retry forgets it
go('city5');
ok(!C.ret && C.road === 'kuramae' && Math.abs(b.s - 330) < 20, 'retry starts at the start');
// off the route, recover facing back, out of time
go('city6');
b.place(150, 3, 5, Math.PI);
C.recover();
ok(Math.cos(b.psi) < 0 && b.lat > 0, 'recover keeps the way you faced');
C.time = C.par[2] * 1.3 + 1;
step(3);
ok(res && !res.medal && C.ret.road === 'showa', 'out of time, back at the start');
// drift run ending in a tunnel after a swap
go('city3');
C.put(3, 1440, -2.1, 25, 'yasukuni');
C.time = 73;
step(5, { gas: true });
ok(res && [b.s, b.lat, b.psi].every(Number.isFinite), `clock stops anywhere: ${C.road} ${b.s | 0}`);
ok(C.hud().time === 0, 'the clock shows zero');
// events on the loop keep to it, in every tunnel
for (const e of EVENTS.filter(e => !e.road)) {
  C.start(e.id);
  if (C.free) ok(false, e.id + ' may fork');
}
C.start('hello');
ok(!C.free && N.pick('bay', 1, -5.4, !C.free) === 'roppongi', 'loop events do not fork');
C.roam();
// saves
const c = new Career({ cash: 5, done: { city1: { medal: 'gold', best: 30 }, hello: { medal: 'silver', best: 0 }, nonsense: { medal: 'gold' } }, traps: { 'trap-moat': 201 } });
ok(c.state.done.city1 && c.state.traps['trap-moat'] === 201 && !c.state.done.nonsense, 'saved and read back');
ok(new Career({ cash: 5, done: { boss1: { medal: 'gold', best: 0 } } }).chapter() === 2, 'an older save opens the same chapter');
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nerrands ok');
