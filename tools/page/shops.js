// PORT=8123 node tools/page.mjs OUT page/shops.js
// Downtown's garages and dealer, and the garage on Mt Kurokami: clearance, guidance, then each is driven up to with the keys, opened, used
// and left. The one on the mountain from the lane down too.
// Stills of each from the chase camera by the kerb, from across the street, from 80 m, and of its showroom.
const wait = ms => new Promise(r => setTimeout(r, ms)),
  THREE = D.THREE,
  N = await import('./js/net.js'),
  K = await import('./js/career.js'),
  F = await import('./js/finds.js'),
  { LOTS } = await import('./js/districts/quarters/shoplots.js'),
  { BAYS } = await import('./js/districts/junction.js'),
  { CAMS } = await import('./js/cams.js'),
  bad = [],
  out = [],
  ok = (c, what) => c || bad.push(what),
  cam = id => D.rig.set(CAMS.findIndex(c => c.id === id)),
  still = async name => {
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    await snap(name);
  };
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
C.E.fade = f => f();
C.career.pickStarter('tsubame');
C.career.state.cash = 2e7;
C.career.state.finds.at.momo = F.FOUND; // a barn find waiting to be restored: its row must show in every garage
D.menu().close();
// The loop is off under ?dev, so a fade of the game's own never ends, and while one is under way every later one
// happens at once. Start one and leave it: the shops then open and close without waiting.
C.E.shop('garage');
C.roam();
C.E.pop = () => {};
S.run = true;
const shops = K.SHOPS.filter(q => q.road && (q.kind === 'garage' || q.kind === 'dealer'));
ok(shops.filter(q => q.kind === 'garage').length === 3 && shops.filter(q => q.kind === 'dealer').length === 1, 'three garages and a dealer');
ok(K.SHOPS[0].id === 'garage' && K.SHOPS[1].id === 'dealer', 'the first shops stay where they were');
C.put(3, 300, -5.4, 0, 'harumi');

// ---- clearance
const world = D.world[3].group,
  ours = new Set(LOTS.map(l => world.getObjectByName(l.shop.id))),
  v = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  tris = (root, skip, M0, fn) => {
    const visit = o => {
      if (o === skip || skip?.has?.(o)) return;
      o.children.forEach(visit);
      if (!o.isMesh || o.material.transparent || o.isInstancedMesh) return;
      const P = o.geometry.attributes.position,
        I = o.geometry.index;
      M.copy(o.matrixWorld).premultiply(M0);
      for (let t = 0; t < I.count; t += 3) {
        const box = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        for (let j = 0; j < 3; j++) {
          v.fromBufferAttribute(P, I.getX(t + j)).applyMatrix4(M);
          [v.x, v.y, v.z].forEach((q, a) => {
            box[2 * a] = Math.min(box[2 * a], q);
            box[2 * a + 1] = Math.max(box[2 * a + 1], q);
          });
        }
        fn(box, o);
      }
    };
    visit(root);
  };
world.updateMatrixWorld(true);
for (const l of LOTS) {
  const q = l.shop,
    inv = new THREE.Matrix4()
      .makeRotationY(l.face === 's' ? 0 : Math.PI / 2)
      .setPosition(l.x, 0.16, l.z)
      .invert();
  let out_ = 0,
    inside = 0;
  const what = new Set();
  // nothing of the shop over the pavement below 2.8 m
  tris(world.getObjectByName(q.id), null, inv, ([, , y0, , , z1]) => y0 < 2.8 && z1 > 0.2 && out_++);
  // nothing of anything else standing in the lot, or on the pavement before it
  tris(world, ours, inv, ([x0, x1, y0, y1, z0, z1], o) => {
    if (x1 < -l.w / 2 + 0.3 || x0 > l.w / 2 - 0.3 || y1 < 0.3 || y0 > 3 || z1 < -l.d + 0.3 || z0 > 2.5) return;
    inside++;
    what.add(`x ${x0.toFixed(1)}..${x1.toFixed(1)} y ${y0.toFixed(1)}..${y1.toFixed(1)} z ${z0.toFixed(1)}..${z1.toFixed(1)}`);
  });
  ok(!out_, `${q.id}: ${out_} triangles of its own over the pavement`);
  ok(!inside, `${q.id}: ${inside} triangles of others in the lot: ${[...what].slice(0, 6).join(' | ')}`);
  // markers, junctions, parking bays, shutdown fences, tunnel ends
  const at = N.ROAD[q.road].path.pos(q.s, -5.4),
    marks = [...K.EVENTS, ...K.SHOPS, ...K.TRAPS].filter(o => o.road && o.id !== q.id).map(o => [o.id, o.road, o.s]);
  for (const f of F.FINDS) if (N.ROAD[f.place.road].di === 3) marks.push([f.id, f.place.road, f.place.s]);
  const near = marks
      .map(([id, road, s]) => [N.ROAD[road].path.pos(s, -5.4), id])
      .map(([p, id]) => [Math.hypot(p.x - at.x, p.z - at.z), id])
      .sort((a, b) => a[0] - b[0])[0],
    cross = Math.min(...N.ROAD[q.road].cross.map(c => Math.abs(c.s - q.s)));
  ok(near[0] > 40, `${q.id}: ${near[0] | 0} m from ${near[1]}`);
  ok(cross > 55 + l.w / 2, `${q.id}: ${cross} m from a junction`);
  ok(!BAYS.some(b => b.road === q.road && b.side < 0 && b.to > q.s - l.w && b.from < q.s + l.w), `${q.id}: on a parking bay`);
  for (const e of K.EVENTS.filter(e => e.course))
    for (const f of N.fences(N.courseOpen(e)))
      ok(f.road !== q.road || Math.abs(f.s + f.dir * 8.7 - q.s) > l.w / 2 + 6, `${q.id}: a fence of ${e.id} before it`);
  const R = N.ROAD[q.road];
  ok(q.s > (R.gated ? 320 : 30) && q.s < R.len - (R.gated ? 320 : 30), `${q.id}: at the end of its road`);
  out.push(`${q.id}: ${q.road} s${q.s}, nearest marker ${near[1]} ${near[0] | 0} m, junction ${cross} m`);
}

// ---- how far any place downtown is from a garage, by road
const far = [];
for (const R of N.ROADS.filter(r => r.di === 3 && !r.ramp))
  for (let s = R.from; s < R.to; s += 40) {
    const p = N.plan(R.id, s);
    if (R.gated && (s < 320 || s > R.len - 320)) continue;
    const d = Math.min(...shops.filter(q => q.kind === 'garage').map(q => N.route({ road: R.id, s }, q).len));
    far.push([d, R.id, s | 0]);
  }
far.sort((a, b) => b[0] - a[0]);
out.push(`farthest from a garage by road: ${far[0][0] | 0} m (${far[0][1]} s${far[0][2]}), median ${far[far.length >> 1][0] | 0} m`);

// ---- guidance from three places
for (const q of shops) {
  const gps = D.menu().gps,
    lens = [];
  for (const [road, s] of [
    ['kuramae', 100],
    ['showa', 100],
    ['roppongi', 900],
  ]) {
    const r = N.route({ road, s }, q);
    ok(r && r.legs.at(-1).road === q.road && Math.abs(r.legs.at(-1).b - q.s) < 1, `${q.id}: no way from ${road}`);
    lens.push(r?.len | 0);
  }
  ok(gps.setTarget(q.id) && gps.target.road === q.road && gps.target.name === q.name, `${q.id}: not a destination`);
  gps.clear();
  out.push(`${q.id}: by road from Kuramae ${lens[0]} m, Showa ${lens[1]} m, Roppongi ${lens[2]} m`);
}

// ---- drive up, open, use, leave
const click = k => {
    const b = document.querySelector(`#menus [data-k="${k}"]`);
    b?.click();
    return !!b;
  },
  // the bar at the foot asks once more, and does not listen to a double tap
  pay = async () => (await wait(400), click('pay')),
  saved = () => JSON.parse(localStorage['mayonaka.campaign'] || '{}');
for (const q of shops) {
  const own = q.far ? -2.1 : -5.4; // the lane driven in
  C.put(q.di, q.s - 90, own, 0, q.road);
  C.clearTraffic();
  step(0.2);
  let went = 0;
  for (let i = 0; i < 2400 && !(C.near?.id === q.id && C.body.speed < 1); i++) {
    const left = q.s - C.body.s,
      v = C.body.speed;
    const slow = v * v > 2 * 4 * Math.max(left - 2, 0);
    step(1 / 30, { gas: !slow && v < 14 && left > 2, brake: slow && v > 0.6 });
    C.clearTraffic(40);
    went++;
    if (left < -10) break;
  }
  step(0.3);
  const stop = { road: S.road, s: C.body.s, lat: C.body.lat, psi: C.body.psi };
  ok(C.near?.id === q.id, `${q.id}: drove up (${went} steps) but no prompt: s ${stop.s | 0} lat ${stop.lat.toFixed(1)}`);
  // the three stills of the outside
  cam('chase');
  D.rig.drag.x = 0.55;
  D.rig.drag.t = 9;
  await still(q.id + '-kerb');
  C.put(q.di, q.s, -own, 0, q.road);
  C.clearTraffic(80);
  cam('chase');
  D.rig.drag.x = Math.PI / 2;
  D.rig.drag.t = 9;
  step(0.3);
  await still(q.id + '-across');
  C.put(q.di, q.s - 80, -2.1, 0, q.road);
  C.clearTraffic(120);
  cam('chase');
  step(0.3);
  await still(q.id + '-80m');
  C.put(q.di, stop.s, stop.lat, 0, stop.road);
  C.body.psi = stop.psi;
  cam('chase');
  step(0.3);

  const cash = C.career.state.cash;
  ok(C.action(), `${q.id}: would not open`);
  ok(D.menu().screen === q.kind && C.mode === 'show', `${q.id}: screen ${D.menu().screen}`);
  if (q.kind === 'garage') ok(C.workshop.on, `${q.id}: not in the workshop`);
  else ok(S.di === q.di && S.road === q.road && Math.abs(C.body.s - q.s) < 1, `${q.id}: showroom at ${S.road} ${C.body.s | 0}`);
  step(1);
  await still(q.id + '-showroom');
  if (q.kind === 'garage') {
    ok(!!document.querySelector('#menus [data-k="row-find-momo"]'), `${q.id}: no barn find row`);
    click('row-tsubame'); // the menu remembers the car last looked at
    ok(click('tune'), `${q.id}: no Tune button`);
    const part = C.career.level('tsubame', 'engine') < 3 ? 'engine' : 'tyres',
      cost = C.career.partCost('tsubame', part),
      lv = C.career.level('tsubame', part);
    click('row-' + part);
    ok(click('fit') && click('fit'), `${q.id}: no fit button`);
    ok(C.career.level('tsubame', part) === lv + 1 && C.career.state.cash === cash - cost, `${q.id}: part not fitted and paid`);
    ok(saved().cash === C.career.state.cash, `${q.id}: not saved (${saved().cash})`);
    click('back');
    const n = C.career.state.finds.at.momo,
      had = C.career.state.cash;
    if (n < F.DONE) {
      click('row-find-momo');
      ok(click('restore'), `${q.id}: no restore button`);
      ok(C.career.state.finds.at.momo === n + 1 && C.career.state.cash < had, `${q.id}: restoring step not done`);
      ok(saved().cash === C.career.state.cash, `${q.id}: restoring not saved`);
    }
    out.push(`${q.id}: fitted ${part} for ${cost}, restored a step for ${had - C.career.state.cash}`);
  } else {
    click('row-momo');
    ok(click('buy') && (await pay()), 'dealer: no buy button');
    ok(C.career.owns('momo') && C.career.state.cash < cash, 'dealer: car not bought');
    ok(saved().cash === C.career.state.cash && !!saved().cars.momo, 'dealer: not saved');
    out.push(`${q.id}: bought momo for ${cash - C.career.state.cash}`);
    ok(S.road === q.road && Math.abs(C.body.s - q.s) < 1, 'dealer: the preview moved away');
  }
  for (let i = 0; i < 5 && D.menu().isOpen; i++) click('back');
  const b = C.body;
  ok(C.mode === 'roam' && !D.menu().isOpen, `${q.id}: did not leave`);
  ok(
    S.di === q.di && S.road === stop.road && Math.abs(b.s - stop.s) < 0.5 && Math.abs(b.lat - stop.lat) < 0.5 && Math.abs(b.psi - stop.psi) < 0.05,
    `${q.id}: came out at ${S.road} ${b.s.toFixed(1)} ${b.lat.toFixed(1)} ${b.psi.toFixed(2)}, went in at ${stop.road} ${stop.s.toFixed(1)} ${stop.lat.toFixed(1)} ${stop.psi.toFixed(2)}`,
  );
}

// ---- the mountain's has one lane each way: it opens for those on their way down as well
for (const q of shops.filter(x => x.far)) {
  C.put(q.di, q.s + 4, 2.1, 0, q.road);
  C.body.psi = Math.PI;
  step(0.3);
  ok(C.near?.id === q.id && C.action() && D.menu().screen === 'garage', `${q.id}: does not open from the lane down`);
  for (let i = 0; i < 5 && D.menu().isOpen; i++) click('back');
  ok(S.di === q.di && Math.abs(C.body.lat - 2.1) < 0.5, `${q.id}: left at ${S.di} ${C.body.lat.toFixed(1)}`);
}

// ---- stopped the other way round, the heading is kept
const g = shops[0];
C.put(3, g.s + 3, -5.4, 0, g.road);
C.body.psi = Math.PI;
step(0.3);
C.action();
for (let i = 0; i < 5 && D.menu().isOpen; i++) click('back');
ok(Math.abs(Math.abs(C.body.psi) - Math.PI) < 0.05, 'heading not kept: ' + C.body.psi);

// ---- the first garage still uses its own showroom, and the menu's own entry does not use a downtown one
C.put(0, K.SHOPS[0].s, -5.4);
step(0.3);
C.action();
ok(S.di === 0 && Math.abs(C.body.s - 448) < 1, 'the first garage moved its showroom: ' + S.di + ' ' + C.body.s);
for (let i = 0; i < 5 && D.menu().isOpen; i++) click('back');
ok(S.di === 0 && Math.abs(C.body.s - K.SHOPS[0].s) < 0.5, 'did not come back to the first garage');

// ---- closed during events
C.start('shut1');
ok(!C.spots.some(p => p.kind === 'garage' || p.kind === 'dealer'), 'a shop marked during an event');
C.look();
ok(C.action() === false, 'a shop opened during an event');
C.roam();
return out.join('\n') + '\n' + (bad.length ? 'FAIL\n' + bad.join('\n') : 'all good');
