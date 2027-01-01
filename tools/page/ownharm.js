// Your own car's damage: struck, kept, whole again at events and the garage, and nothing of the drive changed
const { career: c, body: b } = C, out = [], { health } = await import('./js/harm.js');
let bad = 0; const ok = (v, t, m = '') => { if (!v) bad++; out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`); };
c.pickStarter('tsubame'); C.enterMode(); S.run = true; C.save = () => {}; C.E.busy = () => false;
C.police.step = () => {}; C.legend.step = () => {}; C.battle.update = () => {};
const run = (sec, i = {}) => { C.read = () => Object.assign(C.inp, { gas: 0, brake: 0, steer: 0, hand: 0, nos: 0, ...i }); for (let k = 0; k < sec * 60; k++) C.update(1 / 60); };
C.traffic = () => {};
const h = C.harm;
ok(health(h) === 1, 'whole at the start');
C.put(0, 900, -2, 0); b.place(900, -2, 35, -0.95); run(1.2);
ok(h.front > 0.1 && h.fl > h.fr && h.hit > 0 && !h.out, 'into the left wall nose first', JSON.stringify(h));
const spec = JSON.stringify(b.spec), kept = h.front;
run(2); ok(h.front === kept, 'it stays'); ok(JSON.stringify(b.spec) === spec, 'the car itself is as before');
C.start('hello'); ok(health(h) === 1 && h.front === 0, 'an event starts with a sound car');
for (let i = 0; i < 400 && C.mode !== 'run'; i++) run(0.05);
b.place(b.s, -2, 35, 0.6); run(1.5); ok(h.front + h.right > 0.1, 'damaged in the event', JSON.stringify(h));
C.roam(); ok(Math.abs(h.front - kept) < 0.006, 'and after it the car is as it was before', `${h.front} ${kept}`); C.mend();
b.place(b.s, -2, 35, -0.95); run(1.2); ok(h.front > 0, 'damaged again');
C.near = { kind: 'garage', id: 'x' }; const shop = C.E.shop; C.E.shop = () => {}; C.action(); C.E.shop = shop; ok(h.front > 0, 'a look round the garage repairs nothing'); C.mend(); ok(h.front === 0 && !c.state.cars.tsubame.harm, 'an arrest does, the fine pays');
b.place(b.s, -2, 35, -0.95); Object.defineProperty(C.school, 'on', { value: true, configurable: true }); const sc = C.school.crash; C.school.crash = () => {}; C.crash(12, 1, 'wall', -2); C.school.crash = sc; delete C.school.on;
ok(h.front === 0, 'nothing in a borrowed car');
C.crash(12, 1, 'car', 2); ok(h.rear > 0 && h.front === 0 && !h.out, 'hit from behind', JSON.stringify(h));
C.tools.soft(); ok(h.fl >= 0.1 && h.fr >= 0.1, 'spikes cut your tyres');
C.E.lesson = () => true; for (let i = 0; i < 40; i++) { h.wait = 0; C.crash(40, 1, 'wall', -2); }
ok(!h.out && health(h) > 0, 'never out during the first lessons', String(health(h))); C.E.lesson = () => false; C.mend();

// ---- what it does: full, shown only, off
const { whole, settle, PARTS } = await import('./js/harm.js'),
  { EVENTS } = await import('./js/career.js');
let res = null;
const as = mode => (C.house?.force ? C.house.force({ damage: mode }) : (C.house = { damage: mode })); // js/rules.js, or a build without it
C.E.showResults = (e, r) => (res = r);
const go = id => { C.start(id); res = null; for (let i = 0; i < 400 && C.mode !== 'run'; i++) run(0.05); };
const speed = (mode, hurt) => {
  as(mode);
  C.roam(); C.put(1, 700, -2, 0); whole(h); Object.assign(h, hurt); settle(h);
  b.place(700, -2, 20, 0);
  const half = C.half; C.half = () => 400; C.hideouts?.set(false); C.ramps.open(false);
  run(3, { gas: 1 }); C.half = half; C.ramps.open(true); C.hideouts?.set(true);
  return [b.u, b.lat];
};
const sound = speed('show', {}), shown = speed('show', { engine: 0.9, fr: 0.9 }), full0 = speed('full', {}),
  eng = speed('full', { engine: 0.9 }), right = speed('full', { fr: 0.9 }), left = speed('full', { fl: 0.9 });
ok(shown[0] === sound[0] && shown[1] === sound[1], 'shown only: drives as a sound car', shown.join(' '));
ok(full0[0] === sound[0] && full0[1] === sound[1], 'full: a sound car is as before');
ok(eng[0] < sound[0] - 3, 'a bad engine is slower', `${eng[0].toFixed(1)} against ${sound[0].toFixed(1)}`);
ok(right[1] - left[1] > 1.5, 'a bad wheel pulls to its side', `${right[1].toFixed(1)} ${sound[1].toFixed(1)} ${left[1].toFixed(1)}`);
{
  // everything bad, and somebody at the wheel who only keeps to the lane: it can still be driven
  as('full'); C.roam(); C.put(1, 500, -2, 0); whole(h);
  for (const p of PARTS) h[p] = p === 'fl' ? 0.95 : p === 'front' ? 1 : 0.85;
  settle(h);
  let off = 0, top = 0, miss = 0;
  for (let i = 0; i < 60 * 30; i++) {
    C.read = () => Object.assign(C.inp, { gas: b.u < 30 ? 1 : 0, brake: 0, hand: 0, nos: 0, steer: Math.max(-1, Math.min(1, (-2 - b.lat) * 0.3 - b.psi * 4)) });
    C.update(1 / 60);
    off = Math.max(off, Math.abs(b.lat + 2)); top = Math.max(top, b.u); miss += h.miss;
  }
  ok(off < 1.6 && top > 15 && miss && !h.out, 'a battered car still gets home', `${off.toFixed(2)} m off, ${top.toFixed(1)} m/s, health ${health(h).toFixed(2)}`);
}
as('off'); C.roam(); whole(h); C.crash(30, 1, 'wall', -2); C.tools.soft();
ok(PARTS.every(k => !h[k]) && !h.hit, 'off: nothing is recorded');
const smash = n => { for (let i = 0; i < n; i++) { h.wait = 0; C.crash(40, 1, 'wall', -2); } };
as('show'); go('hello'); smash(20); run(3); ok(C.mode === 'run' && !h.out, 'shown only: never wrecked');
as('full');
const one = EVENTS.find(e => e.type === 'race' && !e.hot && !e.road).id;
go(one); smash(1); ok(!h.out && health(h) < 0.85, 'one crash, however hard, does not finish a sound car', String(health(h)));
smash(3); ok(!h.out && health(h) < 0.05, 'after four it only limps', String(health(h))); run(3, { gas: 1 }); ok(C.mode === 'run', 'and drives on'); smash(2); ok(h.out, 'one more ends it'); C.place = 1; run(1); ok(C.mode === 'run', 'it rolls first, time to rewind');
run(2); ok(C.mode === 'done' && C.result.why === 'Your car is wrecked' && C.result.place === undefined && !C.result.won, 'then the race is over, without a place', JSON.stringify(C.result));
run(4); ok(res && !res.medal, 'no medal', JSON.stringify(res && { medal: res.medal, cash: res.cash, pay: res.pay })); C.roam(); ok(!h.out && health(h) === 1, 'whole again after it');
C.career.state.fans = 1e6; C.career.state.cash = 1e8;
for (const pick of [e => e.type === 'duel' && !e.road && e.di < 3, e => e.type === 'tofu', e => e.type === 'drift', e => e.id === 'patrol1', e => e.hot && !e.hot.hill, e => e.type === 'shake', e => e.type === 'jump', e => e.type === 'train', e => e.id === 'lone1', e => e.id === 'join1', e => e.city]) {
  const e = EVENTS.find(pick);
  if (!e) { ok(false, 'no event', String(pick)); continue; }
  if (e.id === 'join1' || e.id === 'lone1') C.career.addCar('suisei');
  go(e.id); smash(8); run(3);
  ok(C.mode === 'done' && C.result.why === 'Your car is wrecked', `${e.id} ends`, `${C.mode} ${C.result?.why}`);
  run(3); ok(!res?.medal, `${e.id} no medal`, String(res?.medal)); C.roam(); run(0.1);
  ok(!h.out && health(h) === 1 && C.mode === 'roam', `${e.id} left clean`);
}
C.mend();
c.select('tsubame'); C.fit();
// a wreck in free roam: the truck, the fee, the police
const { towFee } = await import('./js/mechanic.js'), G = c.state;
let towed = null, pulled = 0;
C.save = () => C.stow(); C.E.towed = o => (towed = o); C.E.pulled = () => pulled++;
for (const [di, road, chase, cash] of [[1, undefined, false, 500000], [3, 'chuo', false, 0], [2, undefined, true, 80000]]) {
  C.mend(); C.put(di, 900, -2, 0, road); G.cash = cash; towed = null;
  if (chase) { C.police.start(2); C.police.state = 'chase'; C.police.heat = 2; }
  smash(20); run(1); ok(h.out && !towed, 'it rolls first'); run(2);
  const fine = towed?.fine ?? 0;
  ok(towed && C.towing && (chase ? fine > 0 : towed.fine == null), `wrecked in ${di}${chase ? ' in a chase' : ''}`, JSON.stringify({ shop: towed?.shop.id, fee: towed?.fee, fine }));
  ok(towed && towed.fee === towFee(cash - fine) && G.cash === cash - fine - towed.fee && G.cash >= 0, 'the money adds up', String(G.cash));
  ok(!C.police.busy && !pulled, 'the chase is over, once');
  const saved = JSON.stringify(G.cars.tsubame.harm);
  run(1); ok(C.towing, 'the truck comes once');
  C.towing = false; C.unstow('tsubame'); run(0.2);
  ok(!h.out && health(h) > 0 && health(h) < 0.5 && JSON.stringify(G.cars.tsubame.harm) === saved, 'it runs again, just about', String(health(h)));
}
// a wreck is finished: neither gas nor a held brake moves it, in free roam, in an event and after it
for (const where of ['roam', 'event', 'battle']) {
  C.mend(); if (where === 'event') go(one); else C.put(1, 900, -2, 0);
  C.towing = false; towed = null; b.place(b.s, -2, 0, 0); smash(20);
  if (where === 'battle') { C.battle.now = { r: C.rivals[0] || C.battle.now?.r || { r: C.career.constructor && { id: 'x', name: 'Test' } }, stake: 0, phase: 'run' }; C.battle.end = (won, why) => ((C.battle.now = null), (C.battle.last = { t: 6, won, why, name: 'Test' })); }
  const s = b.s; let fast = 0;
  for (const i of [{ gas: 1, nos: 1 }, { brake: 1 }, { gas: 1 }]) for (let k = 0; k < 8; k++) { run(0.25, i); fast = Math.max(fast, b.speed); if (C.mode === 'done' && !h.out) break; }
  ok(h.out && fast < 0.3 && Math.abs(b.s - s) < 0.5, `${where}: a wreck does not move`, `${fast.toFixed(2)} m/s, ${(b.s - s).toFixed(2)} m, ${C.mode}`);
  if (where !== 'event') ok(towed && (where === 'roam' || towed.lost === 'Test'), `${where}: and the truck comes`, JSON.stringify(towed));
  else { b.place(b.s, -2, 0, 0); run(2); ok(b.speed < 0.3, 'nor after the event has ended', String(b.speed)); C.roam(); }
  delete C.battle.end; C.towing = false; C.unstow('tsubame');
}
G.cash = 1e7; for (const x of c.bill('tsubame')) c.fixParts('tsubame', [x.part]); C.unstow('tsubame');
ok(health(h) === 1 && h.front === 0 && !G.cars.tsubame.harm, 'repaired part by part, as new');
out.push(bad ? 'FAILED ' + bad : 'all right'); return out.join('\n');
