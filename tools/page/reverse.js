// PORT=8123 node tools/page.mjs OUT page/reverse.js : reversing inside the game, from the keys and from a gamepad. Against a wall by the nose and by the
// tail, across the road, facing the wrong way, in a tunnel and downtown; the R in the display, the lights, manual gears, handbrake, nitro, recovery.
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.roam();
C.traffic = () => {};
C.fit();
const b = C.body,
  out = [];
let bad = 0,
  pad = null;
Object.defineProperty(navigator, 'getGamepads', { value: () => (pad ? [pad] : []), configurable: true });
const ok = (good, name, more = '') => {
    if (!good) bad++;
    out.push(`${good ? 'ok  ' : 'BAD '} ${name} ${more}`);
  },
  at = (s, lat, psi = 0, v = 0) => {
    C.put(0, s, lat);
    b.place(s, lat, v, psi);
    step(0.1);
  },
  f = x => x.toFixed(2),
  brk = { brake: true };
at(900, -2.1);
step(1.5, brk);
ok(b.u < -4 && S.gear === 'R' && !S.brake, 'keys, straight back', `${f(b.u * 3.6)} km/h, gear ${S.gear}`);
step(0.1, { gas: true });
ok(S.brake === 1, 'brake lights while the throttle stops it');
step(2.5, { gas: true });
ok(b.u > 5 && S.gear === 1, 'and away forwards', `${f(b.u * 3.6)} km/h, gear ${S.gear}`);
at(900, -2.1);
step(1.5, { brake: true, right: true });
ok(b.psi < -0.4 && b.lat > -2.1, 'wheel right, tail goes right', `heading ${f(b.psi)}, lat ${f(b.lat)}`);
at(900, -2.1, 0, 15);
let stops = 0;
step(3.2, brk, () => {
  if (Math.abs(b.u) < 0.02) stops++;
});
ok(b.u < -1 && stops > 8, 'braked to a stop, a pause, then back', `${stops} frames at rest`);
for (const [name, lat, psi] of [
  ['nose on the wall', 5, Math.PI / 2],
  ['nose on the wall at 40 degrees', 5.5, 0.7],
  ['nose on the left wall', -5.2, -1.2],
]) {
  at(900, lat, psi);
  step(1, { gas: true });
  const l = b.lat;
  step(1.6, { brake: true, [psi > 0 ? 'left' : 'right']: true });
  ok(Math.abs(b.lat) < Math.abs(l) - 1.5, name, `lat ${f(l)} to ${f(b.lat)}`);
}
at(900, -5.2, Math.PI / 2);
step(1.5, brk);
const l1 = b.lat;
step(1.6, { gas: true });
ok(b.lat > l1 + 2, 'tail on the wall, away forwards', `lat ${f(l1)} to ${f(b.lat)}`);
at(900, 2.1, Math.PI);
step(1.5, { brake: true, right: true });
ok(b.s > 902 && b.rev, 'facing the wrong way', `s ${f(b.s)}`);
at(120, -2.1);
step(1.5, { brake: true, left: true });
ok(b.u < -3, 'in a tunnel', `${f(b.u * 3.6)} km/h`);
// the pad: half a trigger, half a stick
at(900, -2.1);
pad = { connected: true, mapping: 'standard', axes: [0.6, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ value: i === 6 ? 0.5 : 0 })) };
step(1.5);
ok(b.u < -2 && b.psi < -0.05, 'gamepad, half pressed', `${f(b.u * 3.6)} km/h, heading ${f(b.psi)}`);
pad = null;
// handbrake holds it, nitro does nothing, manual stays in R
at(900, -2.1);
step(1.5, brk);
step(1.8, { hand: true });
ok(Math.abs(b.u) < 0.3, 'handbrake stops it', f(b.u));
const n = b.nitro;
step(1, { brake: true, nos: true });
ok(b.nitro === n, 'no nitro in reverse');
C.manual = true;
at(900, -2.1);
step(1.5, brk);
ok(S.gear === 'R' && b.u < -4, 'manual gears');
step(2, { gas: true });
ok(S.gear === 1 && b.u > 0, 'manual, away in first', `gear ${S.gear}`);
C.manual = false;
at(900, 6, 1.2);
C.recover();
step(0.5);
ok(!b.rev && Math.abs(b.lat + 2.1) < 0.1 && Math.abs(b.u) < 0.1, 'recovery', `lat ${f(b.lat)}`);
// let go of everything while rolling back, wheel turned: it comes to rest and stays
step(1.5, brk);
step(8, { left: true });
ok(Math.abs(b.u) < 0.02 && Math.abs(b.r) < 0.02, 'let go: rolls to rest', f(b.u));
// downtown: nose into a building corner at a crossing, and out again
D.enter(3, 'chuo');
const N = await import('./js/net.js'),
  c = N.ROAD.chuo.cross[1];
for (const psi of [0.79, 0.5, 1.1]) {
  C.put(3, c.s - 2, 0, 0, 'chuo');
  b.place(c.s - 2, 1, 14, psi);
  step(1, { gas: true });
  const p = C.path.pos(b.s, b.lat);
  step(1.6, brk);
  const q = C.path.pos(b.s, b.lat);
  ok(Math.hypot(p.x - q.x, p.z - q.z) > 2, 'off a building corner', `heading ${psi}`);
}
return out.join('\n') + `\n${bad} wrong`;
