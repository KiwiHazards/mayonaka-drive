// Scars, gold seams and the damage inside the car, in the game: earned by a medal in a battered car, spent, felt on the road, fire put out
const { career: c, body: b } = C, out = [], { health, whole, settle } = await import('./js/harm.js'), T = await import('./js/kintsugi.js');
let bad = 0; const ok = (v, t, m = '') => { if (!v) bad++; out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`); };
c.pickStarter('tsubame'); C.enterMode(); S.run = true; C.save = () => {}; C.E.busy = () => false;
C.police.step = () => {}; C.legend.step = () => {}; C.battle.update = () => {}; C.traffic = () => {};
const run = (sec, i = {}) => { C.read = () => Object.assign(C.inp, { gas: 0, brake: 0, steer: 0, hand: 0, nos: 0, ...i }); for (let k = 0; k < sec * 60; k++) C.update(1 / 60); };
const h = C.harm;
let res = null; C.E.showResults = (e, r) => (res = r);
const go = id => { C.start(id); res = null; for (let i = 0; i < 400 && C.mode !== 'run'; i++) run(0.05); };
const won = hurt => { go('hello'); Object.assign(h, hurt); settle(h); C.place = 1; C.time = 1; C.end(true); run(3); return res?.scars || 0; };
ok(won({}) === 0 && !c.state.kintsugi, 'a sound car brings no scars');
ok(won({ engine: 0.5 }) === 2 && c.scars === 2, 'a battered one does', String(c.scars));
ok(won({ engine: 0.5 }) === 0 && won({ engine: 0.8 }) === 1 && c.scars === 3, 'the same event again only for more');
for (let i = 0; i < 30; i++) c.scarred('x' + i, { ...whole(), engine: 0.8 });
// all of it, in any order that is open
for (let n = 0; n < 30; n++) for (const x of T.NODES) if (!T.has(c.state, x.id)) c.fillSeam(x.id);
ok(T.NODES.every(x => T.has(c.state, x.id)), 'the whole bowl can be filled');
C.roam(); C.fit(); ok(!!h.kin && h.kin.gold === 1, 'and the car knows it');
whole(h); b.nitro = 0; C.crash(14, 1, 'wall', -2); ok(b.nitro > 0 || !b.spec.nitro, 'a hard hit brings nitro', String(b.nitro));
go('hello'); let n = 0; while (!h.out && n < 60) { h.wait = 0; C.crash(40, 1, 'wall', -2); n++; }
const gold = n; const kin = h.kin; whole(h); h.kin = null; n = 0; while (!h.out && n < 60) { h.wait = 0; C.crash(40, 1, 'wall', -2); n++; }
ok(gold > n + 2, 'heavy crashes until it is a wreck', `${gold} with the gold, ${n} without`); h.kin = kin; C.roam();
// fire: on the gas it burns, off it dies
const burn = gas => { C.put(1, 700, -2, 0); whole(h); h.kin = null; h.tank = 0.7; h.engine = 0.6; settle(h); b.place(700, -2, 25, 0); run(1, { gas: 1 }); const lit = h.fire > 0; run(3.5, { gas }); return [lit, h.fire, h.engine]; };
const on = burn(1), off = burn(0); ok(on[0] && on[1] > 0 && off[1] === 0 && off[2] < on[2], 'fire', JSON.stringify([on, off]));
b.place(700, -2, 25, 0); h.lit = 0; h.fire = 0; run(1, { gas: 1 }); for (const p of ['front', 'left', 'right']) h[p] = 0.6; settle(h); h.kin = kin; D.rig.set(0); D.rig.snap = true; D.frame(0.016, true); for (let i = 0; i < 20; i++) { C.update(1 / 60); D.pose(1 / 60); } await snap('car');
return out.join('\n') + (bad ? `\nFAILED ${bad}` : '\nall right');
