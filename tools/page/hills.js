// PORT=8123 node tools/page.mjs OUT page/hills.js : what was built for flat roads, on the mountain pass and with the police about.
// Ghosts up and down the pass on the asphalt, every kind of night up there and clear again, the ending and the speed test from the
// lookout, a barn find that waits for the police, and no building where the bar is.
const F = await import('./js/finds.js'),
  { EVENTS } = await import('./js/career.js'),
  { U } = await import('./js/kit.js'),
  { ROAD, PASS } = await import('./js/net.js'),
  c = C.career,
  b = C.body,
  bad = [],
  out = [],
  ok = (v, what) => (out.push((v ? 'ok   ' : 'FAIL ') + what), v || bad.push(what), v),
  wait = ms => new Promise(r => setTimeout(r, ms)),
  vec = v => v.toArray().map(x => +x.toFixed(4)),
  sky = () => JSON.stringify([U.uSky.value.map(vec), U.uAmb.value.map(vec), vec(U.uFog.value), U.uStorm.value, U.uMist.value, U.uLate.value, U.uDay.value]);
window.D_ = D;
for (const k of ['mayonaka.ghosts', 'mayonaka.ghost', 'mayonaka.ghost.pick']) localStorage.removeItem(k);
D.shot({ d: 0, s: 478 });
c.state.cash = 1e9;
c.pickStarter('tsubame');
c.addCar('raiden');
c.state.fans = 1e6;
C.enterMode();
S.run = true;
C.save = () => {};
D.enter(3, 'chuo');

// ---- ghosts, all the way
const path = ROAD.pass.path;
for (const e of EVENTS.filter(e => e.road === 'pass' && e.type === 'time')) {
  C.start(e.id);
  const g = C.ghost;
  if (e.hot) {
    // the police are company enough: js/passchase.js
    ok(!g.car?.visible && !g.gold && !g.on, `${e.id}: no ghost`);
    continue;
  }
  ok(g.car && g.gold, `${e.id}: a gold ghost`);
  let off = 0,
    tilt = 0,
    wide = -99,
    seen = 0,
    low = 1e9,
    high = -1e9;
  for (let t = 0; t < g.time - 0.3; t += 0.5) {
    g.clock = t;
    g.pose(1 / 60);
    if (!g.car || !g.car.group.visible) continue;
    seen++;
    const o = g.at,
      p = g.car.group.position;
    off = Math.max(off, Math.abs(p.y - path.y(o.s)));
    g.car.group.updateMatrixWorld(true);
    const nose = -g.car.group.matrixWorld.elements[9]; // how far its front points up
    tilt = Math.max(tilt, Math.abs(nose - Math.sin(Math.atan(path.slope(o.s) * Math.cos(o.psi)))));
    wide = Math.max(wide, Math.abs(o.lat) + 0.9 - ROAD.pass.half(o.s, Math.sign(o.lat)));
    low = Math.min(low, p.y);
    high = Math.max(high, p.y);
  }
  ok(seen > 150 && high - low > 100, `${e.id}: seen ${seen} times, from ${low.toFixed(0)} to ${high.toFixed(0)} m up`);
  ok(off < 0.1 && tilt < 0.03 && wide < 0, `${e.id}: on the road, ${off.toFixed(3)} m off its height, ${tilt.toFixed(3)} off its slope, ${(-wide).toFixed(2)} m from the edge`);
  C.end(false, 'Quit');
  C.roam();
}

// ---- nights
C.put(PASS, 1500, -2.3, 0, 'pass');
step(0.5);
C.nights.choose('clear');
const clear = sky();
for (const night of ['fog', 'rain', '4am']) {
  C.nights.choose(night);
  step(1);
  ok((night === 'rain' ? S.wantRain : sky() !== clear) && Number.isFinite(U.uFog.value.x), `${night} on the pass`);
  await snap('pass-' + night);
  C.nights.choose('clear');
  ok(sky() === clear, `${night}: exactly clear again`);
}

// ---- the ending and the speed test from the lookout
c.state.done.final = { medal: 'gold', best: 180 };
C.put(PASS, 3240, -2.3, 0, 'pass');
step(0.3);
const place = () => JSON.stringify([S.di, C.road, +b.s.toFixed(2), +b.lat.toFixed(2), +b.psi.toFixed(3), C.mode]);
let was = place(),
  light = sky();
ok(C.ending.play(), 'the ending plays from the pass');
step(3);
ok(S.di === 2 && D.hero().group.position.y < 1, 'on the bridge, level');
C.ending.stop(true);
ok(place() === was && sky() === light, `back at the lookout: ${place()}`);
const sp = D.speed;
let now = 1000;
was = place();
sp.open();
document.querySelector('#speed button.go').click();
for (let i = 0; i < 80 && sp.state !== 'run'; i++) await wait(20);
for (let n = 0; n < 400 && sp.state === 'run'; n++) sp.tick((now += 500));
ok(sp.results.length === 6, 'the speed test runs from the pass');
sp.close();
D.frame(0, true);
ok(place() === was && sky() === light && D.world[PASS].group.visible, 'and puts you back');

// ---- the police and a barn find
for (const id of ['roof1', 'time1', 'x', 'y']) c.state.done[id] ||= { medal: 'gold', best: 100 };
const f = F.FINDS.find(f => f.place.road === 'roppongi');
c.state.finds.at[f.id] = F.HEARD;
C.roam();
C.put(0, f.place.s, -5.2, 0);
C.police.on = true;
C.police.start(1);
ok(C.police.busy, 'the police are behind you');
C.finds.open(f.id);
ok(!C.finds.busy && !C.ending.can(), 'neither a find nor the ending in a chase');
C.police.quiet(40);
C.police.patrol = null;
C.finds.open(f.id);
ok(C.finds.busy, 'a find once they are gone');
step(2);
ok(!C.police.units.some(u => u.busy) && !C.hostiles.some(h => h.on), 'no patrol in the picture');
for (let k = 0; k < 900 && C.finds.busy; k++) step(1 / 60);

// ---- no broken shapes anywhere
D.enter(3, 'sotobori');
const broken = [];
D.scene.traverse(o => {
  const p = o.geometry?.attributes?.position;
  if (p && p.array.some(v => !Number.isFinite(v))) broken.push(o.parent?.name || o.name || o.type);
});
ok(!broken.length, 'every shape has real corners' + (broken.length ? ': ' + broken : ''));
C.put(3, 352, -5.4, 0, 'sotobori');
step(0.5);
await snap('bar');
out.push(bad.length ? `${bad.length} failed` : 'all good');
return out.join('\n');
