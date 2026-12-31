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
C.roam(); ok(h.front === 0, 'and whole after it');
b.place(b.s, -2, 35, -0.95); run(1.2); ok(h.front > 0, 'damaged again');
C.near = { kind: 'garage', id: 'x' }; const shop = C.E.shop; C.E.shop = () => {}; C.action(); C.E.shop = shop; ok(h.front === 0, 'the garage puts it right');
b.place(b.s, -2, 35, -0.95); Object.defineProperty(C.school, 'on', { value: true, configurable: true }); const sc = C.school.crash; C.school.crash = () => {}; C.crash(12, 1, 'wall', -2); C.school.crash = sc; delete C.school.on;
ok(h.front === 0, 'nothing in a borrowed car');
C.crash(12, 1, 'car', 2); ok(h.rear > 0 && h.front === 0 && !h.out, 'hit from behind', JSON.stringify(h));
C.tools.soft(); ok(h.fl >= 0.1 && h.fr >= 0.1, 'spikes cut your tyres');
for (let i = 0; i < 40; i++) { h.wait = 0; C.crash(40, 1, 'wall', -2); }
ok(!h.out && health(h) > 0, 'never out', String(health(h)));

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
as('off'); C.roam(); whole(h); C.crash(30, 1, 'wall', -2); C.tools.soft();
ok(PARTS.every(k => !h[k]) && !h.hit, 'off: nothing is recorded');
const smash = n => { for (let i = 0; i < n; i++) { h.wait = 0; C.crash(40, 1, 'wall', -2); } };
as('show'); go('hello'); smash(20); run(3); ok(C.mode === 'run' && !h.out, 'shown only: never wrecked');
as('full');
const one = EVENTS.find(e => e.type === 'race' && !e.hot && !e.road).id;
go(one); smash(1); ok(!h.out && health(h) < 0.85, 'one crash, however hard, does not finish a sound car', String(health(h)));
smash(3); ok(h.out, 'four do'); C.place = 1; run(1); ok(C.mode === 'run', 'it rolls first, time to rewind');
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
smash(20); run(3); ok(!h.out && C.mode === 'roam' && health(h) > 0, 'free roam: it limps on');
out.push(bad ? 'FAILED ' + bad : 'all right'); return out.join('\n');
