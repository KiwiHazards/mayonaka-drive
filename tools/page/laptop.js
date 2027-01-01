// PORT=8123 node tools/page.mjs OUT page/laptop.js [WHAT='"rules"'] [CARS='["momo"]'] [VIEW='"road"'] : the onboard computer.
// WHAT rules (no pictures): an error opens for the part that was hurt and for no other, shuts by itself, goes with a rewind, one window
// for one part; the three choices of Damage display; none in a borrowed car; the key; the laptop in the cabin and only there; the
// gauges are not hidden by it. WHAT looks, near: every screen of it in the three colours, as one sheet,
// for the road and for the cabin. WHAT cabin: CARS from the seat.
const what = typeof WHAT === 'undefined' ? 'rules' : WHAT,
  cars = typeof CARS === 'undefined' ? ['momo', 'tsubame'] : CARS,
  out = [];
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  out.push((c ? 'ok    ' : 'FAIL  ') + m);
};
const { choose, look } = await import('./js/damagelook.js');
C.career.pickStarter('tsubame');
for (const c of cars) C.career.addCar(c);
C.enterMode();
C.E.shop?.(0);
D.menu().close();
S.run = true;
const pc = D.menu().laptop,
  sit = car => {
    C.career.state.current = car;
    C.fit();
    C.put(0, 690, -2.1, 0);
    C.clearTraffic(1);
  },
  run = (sec, cab = false, live = true) => {
    for (let i = 0; i < sec * 30; i++) pc.tick(1 / 30, C, live, cab);
  },
  hurt = (part, v) => {
    C.harm[part] = v;
    C.harm.hit++;
  };
sit('tsubame');
run(6);
if (what === 'rules') {
  ok(!pc.open && !pc.state.wins.length, 'a sound car: shut');
  hurt('fl', 0.5);
  run(0.2);
  ok(pc.open && pc.state.wins.length === 1 && pc.state.wins[0].part === 'fl', 'a hit on a wheel opens it with that wheel');
  hurt('fl', 0.6);
  hurt('front', 0.3);
  run(0.3);
  ok(pc.state.wins.length === 2, 'the same part again is the same window, another part is a second one');
  run(8);
  ok(!pc.open && !pc.state.wins.length, 'it shuts by itself');
  hurt('engine', 0.5);
  run(0.2);
  C.harm.engine = 0;
  C.harm.hit--;
  run(1.2);
  ok(!pc.open && !pc.state.wins.length, 'a rewind takes the error back');
  for (let i = 0; i < 20; i++) {
    C.harm.brakes += 0.005;
    run(0.1);
  }
  ok(pc.state.wins.length <= 1, 'slow wear is not an error for every bit of it');
  run(8);
  choose('pc', 'cabin');
  hurt('rear', 0.5);
  run(0.3);
  ok(!pc.open, 'cockpit only: nothing on the road');
  run(0.3, true);
  ok(pc.state.wins.length > 0 && !pc.open, 'but the error is on the dash');
  choose('pc', 'always');
  run(8);
  ok(pc.open, 'always: open without an error');
  run(0.1, false, false);
  ok(!pc.open, 'not in a menu');
  choose('pc', 'off');
  hurt('left', 0.5);
  run(0.3);
  ok(!pc.open && !pc.state.wins.length && !pc.press(), 'off: nothing, and the key does nothing');
  choose('pc', 'hit');
  run(0.2);
  pc.press();
  run(0.1);
  const seen = [pc.app];
  for (let i = 0; i < 2; i++) {
    pc.press();
    seen.push(pc.app);
  }
  pc.press();
  run(1);
  ok(seen.join() === 'diag,log,band' && !pc.open, 'the key goes through the programs and shuts it');
  const { school } = C;
  C.school = Object.create(school, { on: { value: true } });
  hurt('right', 0.5);
  run(0.3);
  ok(!pc.open, 'none in a borrowed car');
  C.school = school;
  // in the cabin
  D.shot({ s: 690, kmh: 60, rpm: 4000, traffic: [], cam: 'chase' });
  const held = () => {
    let n = 0;
    D.hero().group.traverse(o => (n += o.material?.uniforms?.uTex?.value?.image === pc.canvas ? 1 : 0));
    return n;
  };
  ok(!held(), 'not in the car as seen from outside');
  D.shot({ s: 690, kmh: 60, rpm: 4000, traffic: [], cam: 'cockpit' });
  ok(held() === 1, 'on the dash from the seat');
  choose('pc', 'off');
  D.shot({ s: 690, kmh: 60, rpm: 4000, traffic: [], cam: 'cockpit' });
  ok(!held(), 'off: not on the dash either');
  choose('pc', 'hit');
}
if (what === 'looks' || what === 'near') {
  const cab = what === 'near'; // the large print of the cabin
  const sheet = document.createElement('canvas'),
    k = sheet.getContext('2d'),
    scenes = [
      () => ((pc.state.boot = 0), run(3.4, cab)),
      () => run(3, cab),
      () => (pc.press(cab), run(1, cab)),
      () => (pc.press(cab), run(1, cab)),
      () => (hurt('fl', 0.55), run(0.2, cab)),
      () => (hurt('front', 0.95), hurt('engine', 0.8), run(0.05, cab), run(1.8, cab)),
      () => ((C.harm.patch = 1.2), run(6, cab)),
      () => ((C.harm.patch = 0), run(30, cab)),
      () => ((C.harm.out = true), run(0.3, cab)),
    ];
  if (!cab) choose('pc', 'always'); // open all the time
  sheet.width = 224 * 2 * 3;
  sheet.height = 140 * 2 * 9;
  k.imageSmoothingEnabled = false;
  ['grey', 'green', 'amber'].forEach((id, x) => {
    choose('pcLook', id);
    C.harm.out = false;
    for (const p of ['fl', 'front', 'engine']) C.harm[p] = 0;
    run(0.1, true, false);
    while (pc.app !== 'diag') pc.press(cab);
    scenes.forEach((f, y) => {
      f();
      k.drawImage(pc.canvas, x * 448, y * 280, 448, 280);
    });
  });
  choose('pcLook', 'grey');
  choose('pc', 'hit');
  save(what, sheet.toDataURL());
}
if (what === 'road') {
  // the whole page: TAKE with tools/page/overlap.js for the rest of the HUD
  sit(cars[0]);
  run(5);
  hurt('fl', 0.6);
  hurt('front', 0.4);
  run(0.3);
  D.shot({ s: 690, kmh: 90, rpm: 5200, traffic: [], cam: 'chase' });
}
if (what === 'cabin')
  for (const c of cars) {
    sit(c);
    run(5, true);
    hurt('fl', 0.6);
    hurt('front', 0.4);
    run(0.1, true);
    D.shot({ s: 690, kmh: 90, rpm: 5200, traffic: [], cam: 'cockpit' });
    save(c, document.getElementById('view').toDataURL());
  }
return out.join('\n') + (bad ? `\n${bad} wrong` : '\nall as it should be');
