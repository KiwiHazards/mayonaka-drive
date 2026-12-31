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
C.tools.soft(); ok(h.fl >= 0.3 && h.fr >= 0.3, 'spikes cut your tyres');
for (let i = 0; i < 40; i++) { h.wait = 0; C.crash(40, 1, 'wall', -2); }
ok(!h.out && health(h) > 0, 'never out', String(health(h)));
out.push(bad ? 'FAILED ' + bad : 'all right'); return out.join('\n');
