// PORT=8123 node tools/page.mjs OUT page/armour.js [ID=all] : the armoured cars in the running game (js/cars/armour.js).
// Each against a Raiden GT: the same walls, the same push into a police car. The armour is on your car, not on a borrowed
// one; an event mends it and keeps the armour; changing car changes it. Node half: tools/armour.mjs.
const { health } = await import('./js/harm.js'),
  { RECORDS } = await import('./js/carlist.js'),
  out = [],
  c = C.career,
  b = C.body;
let bad = 0;
const ok = (v, t, m = '') => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'FAIL'} ${t} ${m}`);
};
D.shot({ d: 0, s: 478 });
D.enter(3);
c.state.cash = 1e9;
C.enterMode();
S.run = true;
C.save = () => {};
C.E.pop = () => {};
C.E.busy = () => false;
C.police.step = () => {};
C.legend.step = () => {};
C.battle.update = () => {};
C.traffic = () => {};
const run = (sec, i = {}) => {
  C.read = () => Object.assign(C.inp, { gas: 0, brake: 0, steer: 0, hand: 0, nos: 0, ...i });
  for (let k = 0; k < sec * 60; k++) C.update(1 / 60);
};
const drive = id => {
  c.owns(id) || c.addCar(id);
  c.state.current = id;
  C.roam();
  C.fit?.();
  C.mend();
};
/** Into the left wall nose first at 35 m/s, until it is a wreck or eight times */
const walls = () => {
  let n = 0;
  for (; n < 8 && !C.harm.out; n++) {
    C.put(0, 900, -2, 0);
    b.place(900, -2, 35, -0.95);
    run(1.2);
  }
  return [n, health(C.harm)];
};
drive('raiden');
ok(!C.harm.plate && C.ramming === 1, 'a Raiden has no armour');
const plain = walls();
out.push(`     raiden: ${plain[0]} walls, health ${plain[1].toFixed(2)}`);
for (const r of RECORDS.filter(r => r.armour && ('ID' === 'all' || 'ID' === 'I' + 'D' || 'ID' === r.id))) {
  drive(r.id);
  ok(C.harm.plate === r.armour && C.ramming === r.armour.ram, r.id + ': wears its armour', `rams x${C.ramming}`);
  C.mend();
  const t = walls();
  ok(t[1] > plain[1] + 0.05 || t[0] > plain[0], r.id + ': the same walls do less', `${t[0]} walls, health ${t[1].toFixed(2)}`);
  C.start('hello');
  ok(C.harm.plate === r.armour && health(C.harm) === 1, r.id + ': an event starts with a sound car, armour on');
  C.roam();
}
/** The same push of 7 m/s into a police car: what is left of it, by the car you sit in */
const shove = id => {
  drive(id);
  const u = C.police.unit(0);
  C.police.sendOut(u, C.road, b.s + 40, -2.1, 0, 1);
  u.h.knock(7, 'player', 1, 0);
  const left = health(u.h.harm);
  return left;
};
{
  const before = shove('raiden'),
    boar = shove('inoshishi');
  ok(before < 1 && boar < before, 'a push into a police car does more in the Inoshishi', `${before.toFixed(3)} left after the Raiden, ${boar.toFixed(3)} after the Inoshishi`);
}
drive('raiden');
ok(!C.harm.plate && !C.harm.guard && C.ramming === 1, 'back in the Raiden: no armour left behind');
if (bad) throw new Error(out.join('\n'));
return out.join('\n');
