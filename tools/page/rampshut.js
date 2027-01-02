// node tools/page.mjs OUT page/rampshut.js [ID=kuramae-exit|showa-entry|chuo-exit|hakusan-entry|shibuya-out|wangan-out] [EV=clock2] : a slip road of the
// expressways in free roam and in an event: still there, shut by a row of blocks, and the car stopped where it always was.
const N = await import('./js/net.js'),
  X = N.RAMPS.find(x => x.id === 'ID'),
  di = N.ROAD[X.ring].di,
  out = [],
  ok = (v, what) => out.push((v ? 'ok   ' : 'BAD  ') + what),
  b = C.body;
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
D.shot({ d: 3, s: 200, road: 'chuo' });
for (const d of [0, 2, 1]) D.shot({ d, s: 500 });
C.E.shop(null);
C.fuel.prepare(); // as the game does at its start: stations first, then the slip roads, which cut the same pieces
C.enterMode();
S.run = true;
C.roam();
C.E.pop = () => {};
C.traffic = C.ramps.traffic = () => {};
C.police.enabled = false;
const look = async name => {
  for (const d of [60, 10, -30]) {
    b.place(Math.min(X.z0, X.n) - d, -5.4, 0, 0);
    b.v = 0;
    C.E.rig.snap = true;
    step(0.2);
    await snap(`${name}${60 - d}`);
  }
};
C.put(di, Math.min(X.z0, X.n) - 60, -5.4, 0);
step(0.3);
await look('free');
/** the index list of every mesh of this district, as a number each: the same before and after, or something was not given back */
const lists = () => {
  const all = new Map();
  C.E.worlds()[di].group.traverse(o => {
    const I = o.isMesh && o.geometry.index?.array;
    if (!I) return;
    let h = I.length;
    for (let i = 0; i < I.length; i += 7) h = (Math.imul(h, 31) + I[i]) | 0;
    all.set(o, h);
  });
  return all;
};
const ends = C.ramps.sets[di].ends,
  e = ends.find(e => e.X === X);
ok(e.group.visible && e.shut && !e.shut.visible, 'free roam: there and open');
C.start('EV');
ok(S.di === di, 'the event is in the same place');
ok(e.group.visible, 'event: the slip road is still there');
ok(e.shut?.visible, 'event: the blocks are out');
ok(!N.streets.ramps, 'event: no way in for the rules');
C.mode = 'run';
await look('event');
// push against it all along the opening
let far = 0;
for (let s = Math.min(X.z0, X.n); s < Math.max(X.z0, X.n); s += 6) {
  b.place(s, -5.4, 0, -0.5);
  b.u = 14;
  for (let i = 0; i < 50; i++) {
    C.read = () => Object.assign(C.inp, { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 });
    C.update(1 / 60);
    far = Math.min(far, b.lat);
  }
}
ok(far > -8.15, 'a car pushed against them stays on the expressway, furthest ' + far.toFixed(2));
delete C.read;
C.roam();
const was = lists();
// the last train's track runs where the slip roads stand: there the old walls are back
C.start('train2');
ok(!e.group.visible, 'last train: the slip road is out of the way of its track');
C.start('EV');
ok(e.group.visible && e.shut.visible, 'straight into another event: there again');
C.roam();
ok(e.group.visible && !e.shut.visible && N.streets.ramps, 'free roam again: open');
const now = lists(),
  bad = [...was].filter(([o, h]) => now.get(o) !== h);
ok(!bad.length, `and all ${was.size} pieces of the district are as they were (${now.size - was.size} new ones)`);
for (const [o, h] of bad) {
  const q = [];
  for (let p = o; p; p = p.parent) q.push(p.name || p.type);
  out.push(`     ${q.join(' < ')}: ${h} became ${now.get(o)}, ${o.geometry.index.count} indices, visible ${o.visible}`);
}
return out.join('\n');
