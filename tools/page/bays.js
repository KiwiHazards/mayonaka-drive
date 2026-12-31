// Repair bays, tougher parts and a cup's damage in the game: node tools/page.mjs OUT page/bays.js PART=rules|shots ONLY=all
// rules: every bay driven through slowly in a chase, too fast, twice; nothing of it in an event; the engine that runs hot; the top gear.
// shots: each bay from the chase camera and from above. (Also TOUCH=1 W=390 H=844)
const part = 'PART',
  only = 'ONLY';
const { BAYS } = await import('./js/bays.js'),
  { ROAD } = await import('./js/net.js'),
  { settle, whole } = await import('./js/harm.js');
const out = [];
let bad = 0;
const ok = (v, what) => (v || bad++, out.push((v ? 'ok    ' : 'WRONG ') + what));
await D.startCampaign();
for (let i = 0; i < 400 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.career.state.nights = { off: true };
S.run = true;
D.cutTo('chase');
C.roam();
C.police.step = () => {};
C.legend.step = () => {};
C.traffic = () => {};
const go = (b, d, v) => {
  const face = -b.side,
    R = ROAD[b.road];
  C.put(R.di, b.s + d * face, b.side * 5.4, v, b.road);
  C.body.place(b.s + d * face, b.side * 5.4, v, face > 0 ? 0 : Math.PI);
  C.police.state = 'chase'; // `put` ends one
  C.sync(0);
};
const hurt = () => {
  whole(C.harm);
  C.harm.engine = 0.5;
  C.harm.brakes = 0.4;
  settle(C.harm);
};
if (part === 'rules') {
  C.police.state = 'chase';
  for (const b of BAYS) {
    hurt();
    C.bays.crew.reset();
    const run = v => {
      go(b, -30, v);
      for (let t = 0; t < 70 / v; t += 1 / 60) {
        C.body.u = v;
        C.body.lat = b.side * 5.4;
        C.body.psi = b.side < 0 ? 0 : Math.PI;
        step(1 / 60);
      }
    };
    run(25);
    const fast = C.harm.engine === 0.5;
    run(9);
    const first = C.harm.engine === 0 && C.harm.brakes === 0.4;
    run(9);
    ok(fast && first && C.harm.brakes === 0.4 && C.road === b.road, `${b.id}: too fast nothing, slowly the engine, a second time nothing`);
  }
  go(BAYS[0], -100, 20);
  hurt();
  C.bays.crew.reset();
  step(0.1);
  ok(/Repair on the left/.test(C.bays.hint()), 'the Heat box says: ' + C.bays.hint());
  C.police.state = 'calm';
  step(0.1);
  ok(!C.bays.hint(), 'without police it is the mechanic’s work');
  // the engine that runs hot
  whole(C.harm);
  C.harm.cooler = 1;
  settle(C.harm);
  C.put(1, 400, -2.1, 40);
  step(0.05);
  let hot = 0;
  for (let i = 0; i < 40; i++) (step(0.5, { gas: true }), (hot = Math.max(hot, C.harm.heat)));
  const e = C.harm.engine;
  ok(hot > 0.6 && e > 0.02, `flat out for 20 s with no radiator: heat ${hot.toFixed(2)}, engine ${e.toFixed(3)}`);
  step(6);
  ok(C.harm.heat < 0.6, `six seconds off the gas: heat ${C.harm.heat.toFixed(2)}`);
  // an event begins with a sound car and has no bays
  C.police.state = 'calm';
  hurt();
  C.start('clock1');
  ok(C.harm.engine === 0 && !C.bays.hint(), 'an event: a sound car');
  step(0.1);
  ok(!C.bays.group?.visible, 'and no bays');
}
if (part === 'shots') {
  C.police.state = 'chase';
  for (const b of BAYS) {
    if (only !== 'all' && !only.split('+').includes(b.id)) continue;
    hurt();
    go(b, -34, 9);
    step(0.4);
    D.rig.snap = true;
    await snap(b.id);
    if (b.side > 0) out.push(b.id + ' psi ' + C.body.psi.toFixed(2));
    go(b, -9, 6);
    step(0.3);
    D.rig.snap = true;
    await snap(b.id + '-in');
  }
}
return (bad ? 'FAILED ' + bad : 'all right') + '\n' + out.join('\n');
