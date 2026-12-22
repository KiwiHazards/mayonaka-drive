// PORT=8123 node tools/page.mjs OUT page/together.js : ghosts, changing nights and barn finds at once. A find opened on each kind of
// night keeps that night from the stop to the road again; a time trial started in it is clear, has its ghost and pays the 4 a.m.
// bonus only at 4 a.m.; a rumour heard on a bad night; leaving puts everything away.
const G = await import('./js/ghost.js'),
  F = await import('./js/finds.js'),
  { profile } = await import('./js/drive.js'),
  { eventById, eventLength } = await import('./js/career.js'),
  wait = ms => new Promise(r => setTimeout(r, ms));
window.D_ = D;
eval(PILOT);
let bad = 0,
  seed = 9;
const out = [],
  ok = (c, m) => {
    if (!c) bad++;
    out.push((c ? 'ok    ' : 'FAIL  ') + m);
  },
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
C.career.pickStarter('tsubame');
C.career.addCar('kagero');
C.career.state.current = 'kagero';
C.career.state.fans = 1e6;
D.menu().close();
C.roam();
S.run = true;
C.save = () => {};
let fades = [],
  res = null;
C.E.fade = f => fades.push(f); // held back, to look at what shows before the screen is dark
C.E.showResults = (e, r) => (res = r);
const dark = () => fades.splice(0).forEach(f => f()),
  drive = C.read;
localStorage.removeItem('mayonaka.ghosts');
const rec = new G.Recorder();
rec.reset(false);
for (let t = 0; t < 60; t += 1 / 20) rec.add(t, 45 * t, -2.1, 0, 0, 0, 45);
G.store('clock1', { p: G.PHYSICS, n: eventLength(eventById('clock1')), t: 60, at: 1, car: 'find-tsubame', look: [0, 0, 0], d: G.pack(rec) });

for (const [night, id] of [
  ['rain', 'momo'],
  ['fog', 'kagero'],
  ['4am', 'tsubame'],
  ['fog', 'raiden'],
]) {
  const f = F.FIND[id],
    { ROAD } = await import('./js/net.js');
  delete C.read;
  C.roam();
  C.nights.choose(night);
  C.career.state.finds.at = { [id]: F.HEARD };
  C.put(ROAD[f.place.road].di, f.place.s, -5.2, 0, f.place.road);
  C.clearTraffic(120);
  let left = 0;
  const same = () => C.nights.on === night || left++;
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
  step(1, {}, same);
  ok(C.finds.busy && fades.length === 1, `${night}, ${id}: stopping opens it`);
  dark();
  step(5.5, {}, same);
  await snap(`${night}-${id}`);
  step(5, {}, same);
  dark();
  step(1, {}, same);
  ok(!C.finds.busy && C.mode === 'roam' && !left, `${night}, ${id}: the night holds from the stop to the road again (${left} steps without it)`);
  if (id === 'raiden') break;
  // a time trial from here
  C.read = drive;
  res = null;
  C.start('clock1');
  ok(C.nights.on === 'clear' && C.ghost.car, `${night}: a time trial is clear and has its ghost, set in a found car`);
  for (let t = 0; t < 200 && !res; t++) step(1, {}, () => window.pilot(C, S, { prof }));
  // no medal, no bonus on any night; the 4 a.m. run has to win one, or it shows nothing
  ok(res && !!res.bonus === (night === '4am' && !!res.medal) && (night !== '4am' || res.medal), `${night}: medal ${res?.medal}, 4 a.m. bonus ${res?.bonus}`);
  delete C.read;
  C.roam();
  ok(C.nights.on === night, `${night}: back on the road the night is back`);
}
// a rumour comes on any night
C.career.state.finds = { at: {}, visits: 0, km: 0 };
C.career.state.stats.km = 30;
C.put(0, 700, -2.1);
step(3);
ok('momo' in C.career.state.finds.at, 'a rumour is heard on a foggy night');
C.leaveMode();
ok(C.nights.on === 'clear' && !C.ghost.car && !C.finds.busy && Object.values(C.finds.places).every(p => !p.group.visible), 'leaving puts it all away');
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nall passed');
