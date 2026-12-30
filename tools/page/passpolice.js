// PORT=8123 node tools/page.mjs OUT page/passpolice.js : nobody follows the player up the mountain pass, in a warning, a chase or a battle, and no patrol comes there. Only in its own event (js/passchase.js): there two of them do, and none stay afterwards.
D.shot({ d: 0, s: 478 });
D.enter(3);
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.career.state.done = { hello: { medal: 'gold', best: 1 }, clock1: { medal: 'gold', best: 1 } };
C.enterMode();
S.run = true;
C.save = () => {};
const out = [],
  b = C.body,
  said = [];
C.E.pop = t => said.push(t);
C.E.lesson = () => false;
const inp = C.inp;
C.read = () => Object.assign(inp, { steer: Math.max(-1, Math.min(1, (-5.2 * dir - b.lat) * 0.4 * dir - Math.sin(b.psi - (dir < 0 ? Math.PI : 0)) * 3)), gas: b.speed < 24 ? 1 : 0, brake: 0, hand: 0, nos: 0 });
let dir = 1;
for (const how of ['patrol', 'warn', 'chase']) {
  C.police.clear();
  C.roam();
  C.put(1, C.paths[1].len - 420, -5.4, 20);
  const u = C.police.unit(0);
  C.police.enlist(u, C.road, b.s - 14, -2.1, -2.1, 1, 11);
  C.police.patrol = u;
  step(0.2);
  if (how !== 'patrol' && C.police.patrol) C.police.warn('test');
  if (how === 'chase' && C.police.patrol) C.police.start(2);
  step(1);
  const was = C.police.state,
    n = C.police.units.filter(u => u.busy).length;
  const at = C.paths[1].len - 200,
    ds = at - b.s;
  b.place(at, -5.4, 22, 0);
  for (const x of C.police.units) {
    x.t.s += ds;
    x.h.s += ds;
  }
  let bad = 0,
    seen = 0;
  step(60, {}, () => {
    if (S.di === 4) seen += C.police.units.filter(u => u.busy && u.o.group.visible).length ? 1 : 0;
    if (![b.s, b.lat, b.u].every(Number.isFinite)) bad++;
  });
  out.push(`${how}: was ${was} with ${n} cars, now on ${C.road} at ${b.s.toFixed(0)}, state ${C.police.state}, frames with a police car on the pass ${seen}, bad ${bad}; ${said.splice(0).join(' / ')}`);
}
C.police.clear();
C.roam();
C.put(4, 1200, -2.2, 10);
C.police.wait = 0;
let cars = 0;
step(60, {}, () => (cars += C.police.units.some(u => u.busy) || C.rivals.length ? 1 : 0));
out.push(`a minute on the pass: police or battle cars in ${cars} frames`);
// its own event: two of them, all the way down, and nobody left on the road when it is over
const { EVENTS } = await import('/js/career.js');
for (const e of EVENTS.filter(e => e.hot?.hill)) {
  C.start(e.id);
  let most = 0,
    near = 0,
    odd = 0;
  dir = -1;
  C.read = () => Object.assign(inp, { steer: Math.max(-1, Math.min(1, -(-2.2 * dir - b.lat) * 0.4 - Math.sin(b.psi - Math.PI) * 3)), gas: b.speed < 14 ? 1 : 0, brake: 0, hand: 0, nos: 0 });
  step(45, {}, () => {
    const n = C.police.units.filter(u => u.busy);
    most = Math.max(most, n.length);
    near += n.some(u => u.h.on && u.h.gap < 60) ? 1 : 0;
    odd += n.some(u => u.h.road !== 'pass') ? 1 : 0;
  });
  C.roam();
  C.put(4, 1200, -2.2, 10);
  let after = 0;
  step(30, {}, () => (after += C.police.units.some(u => u.busy) || C.rivals.length ? 1 : 0));
  out.push(`${most === 2 && near > 1200 && !odd && !after ? 'ok' : 'WRONG'} ${e.id}: up to ${most} police cars, one within 60 m in ${near} of 2700 steps, on another road ${odd}; afterwards in ${after}`);
}
return out.join('\n');
