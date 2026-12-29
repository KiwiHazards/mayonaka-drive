// PORT=8123 node tools/page.mjs OUT page/cats.js PART=reach|flow|shots [ONLY=id,id] : the lucky cats in the game.
// reach: every cat stands clear of the world and the road, and an automatic driver picks each up from 100 m away.
// flow: the paw on the minimap, the line, pay, pins, the gold cat, hidden in events, rewind, a reload. shots: a still of every cat.
const wait = ms => new Promise(r => setTimeout(r, ms)),
  THREE = D.THREE,
  N = await import('./js/net.js'),
  K = await import('./js/cats.js'),
  out = [],
  ok = (c, what) => c || out.push('FAIL ' + what),
  part = 'PART',
  only = 'ONLY'.startsWith('ON') ? null : 'ONLY'.split(',');
ok(!C.cats.meshes, 'cats built before the campaign');
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.roam();
const pops = [],
  sounds = [];
C.E.pop = (m, k) => pops.push(m);
C.E.P.sfx = n => sounds.push(n);
C.career.tips = () => [];
C.career.rumour = () => null;
C.police.due = () => false;
S.run = true;
const b = C.body,
  drive = (steer, gas, brake) => (C.read = () => Object.assign(C.inp, { steer, gas, brake, hand: 0, nos: 0 })),
  stop = () => drive(0, 0, 1),
  diOf = c => N.ROAD[c.road].di,
  pathOf = c => (diOf(c) < 3 ? C.paths[diOf(c)] : N.ROAD[c.road].path),
  halfAt = c => (c.road === 'pass' ? N.ROAD.pass.half(c.s, Math.sign(c.lat)) : diOf(c) === 3 || diOf(c) === 0 ? 7.75 : 8.15),
  cats = K.CATS.filter(c => !only || only.includes(c.id));
/** Put the car `back` metres short of a cat, in our lane, coming the way the cat looks */
const before = (c, back, lane) => {
  const dir = diOf(c) >= 3 && c.lat > 0 ? -1 : 1,
    s = c.s - dir * back;
  C.put(diOf(c), s, lane ?? (c.road === 'pass' ? dir * -2.3 : dir * -2.1), 0, c.road);
  if (dir < 0) b.psi = Math.PI;
  C.clearTraffic(300);
  C.sync(0);
  return dir;
};
const v = new THREE.Vector3(),
  M = new THREE.Matrix4();
/** Triangles of the world inside the space a cat and its setting take */
function inside(c) {
  const spot = C.cats.spot(c),
    inv = spot.M.clone().invert(),
    world = D.world[diOf(c)].group,
    what = new Set(),
    box = { vending: [-1, 0.45, 1.75, -0.68], lamp: [-0.65, 0.45, 1.9, -0.36], stair: [-1, 0.4, 1.5, -0.95], mat: [-0.4, 0.4, 1.15, -0.34], crate: [-0.4, 0.4, 1.3, -0.3] }[c.set];
  let n = 0;
  world.updateMatrixWorld(true);
  const mine = C.cats.meshes || [];
  const visit = o => {
    o.children.forEach(visit);
    if (!o.isMesh || !o.visible || mine.includes(o) || o.material.transparent) return;
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      count = I ? I.count : P.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) (o.getMatrixAt(k, M), M.premultiply(o.matrixWorld));
      else M.copy(o.matrixWorld);
      M.premultiply(inv);
      for (let t = 0; t < count; t += 3) {
        const tri = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(t + j) : t + j).applyMatrix4(M));
        if (tri.every(p => p.x < box[0]) || tri.every(p => p.x > box[1]) || tri.every(p => p.y < 0.24) || tri.every(p => p.y > box[2])) continue;
        if (tri.every(p => p.z < box[3]) || tri.every(p => p.z > 0.34)) continue;
        const B = new THREE.Box3(new THREE.Vector3(box[0], 0.24, box[3]), new THREE.Vector3(box[1], box[2], 0.34));
        if (!B.intersectsTriangle(new THREE.Triangle(...tri))) continue;
        n++;
        const y = tri.map(p => p.y),
          z = tri.map(p => p.z),
          x = tri.map(p => p.x),
          r = a => Math.min(...a).toFixed(1) + '..' + Math.max(...a).toFixed(1);
        what.add(`x ${r(x)} y ${r(y)} z ${r(z)}`);
      }
    }
  };
  // the setting is lifted on the elevated roads: its parapet below is meant
  visit(world);
  return n ? `${n}: ${[...what].slice(0, 3).join(' | ')}` : '';
}

/** Is anything of the world between a driver's eye, 12 m back in the kerb lane, and the cat's face? */
function hidden(c) {
  const spot = C.cats.spot(c),
    path = pathOf(c),
    dir = diOf(c) >= 3 && c.lat > 0 ? -1 : 1,
    lane = c.road === 'pass' ? Math.sign(c.lat) * 2.3 : Math.sign(c.lat) * 5.4,
    eye = path.pos(c.s - dir * 12, lane),
    top = { vending: 0.32, stair: 0.29, lamp: 0.34, mat: 0.39, crate: 0.57 }[c.set],
    face = new THREE.Vector3(0, top + 0.5, 0).applyMatrix4(spot.M),
    from = new THREE.Vector3(eye.x, eye.y + 1.7, eye.z),
    ray = new THREE.Raycaster(from, face.clone().sub(from).normalize(), 0.5, face.distanceTo(from) - 0.3),
    mine = C.cats.meshes || [];
  ray.layers.enableAll();
  const hit = ray
    .intersectObject(D.world[diOf(c)].group, true)
    .find(h => h.object.visible && !mine.includes(h.object) && !h.object.material.transparent);
  return hit ? `${hit.distance.toFixed(1)} of ${face.distanceTo(from).toFixed(1)} m` : '';
}

if (part === 'clear') {
  for (const c of cats) {
    before(c, 30);
    step(0.1);
    const why = inside(c),
      behind = hidden(c);
    ok(!why, `${c.id}: something of the world inside, ${why}`);
    ok(!behind, `${c.id}: hidden from the road at ${behind}`);
  }
  out.push(cats.length + ' looked at');
}

if (part === 'shots') {
  D.rig.set(0);
  for (const c of cats) {
    const side = Math.sign(c.lat),
      dir = diOf(c) >= 3 && side > 0 ? -1 : 1,
      lane = c.road === 'pass' ? side * 2.3 : side * 5.4;
    before(c, 7.5, lane);
    stop();
    step(0.5);
    await snap(c.id);
    out.push(c.id);
  }
}

if (part === 'reach') {
  let got = 0;
  for (const c of cats) {
    C.roam();
    before(c, 100);
    step(0.1);
    const why = inside(c),
      clear = Math.abs(c.lat) - 0.35 - halfAt(c);
    ok(!why, `${c.id}: something of the world inside, ${why}`);
    ok(clear > 0, `${c.id}: ${clear.toFixed(2)} m into the road`);
    const dir = before(c, 100),
      // the driver: up to 50 km/h in the lane, then over to the kerb and slow, stopping beside it
      edge = Math.sign(c.lat) * (halfAt(c) - 1.05);
    let t = 0,
      hit = 0,
      at = null;
    for (; t < 40 && !K.has(C.career.state, c.id); t += 0.05) {
      const togo = (c.s - b.s) * dir,
        want = togo < (Math.sign(c.lat) === dir ? 80 : 45) ? edge : c.road === 'pass' ? dir * -2.3 : dir * -2.1,
        head = dir > 0 ? b.psi : Math.atan2(Math.sin(b.psi - Math.PI), Math.cos(b.psi - Math.PI)),
        err = (want - b.lat) * dir * 0.15 - head * 1.8 + pathOf(c).curve(b.s + dir * 10) * dir * 7,
        top = togo > 45 ? 14 : togo > 1 ? 7 : 0;
      C.clearTraffic(80);
      drive(Math.max(-1, Math.min(1, err)), b.speed < top ? 0.55 : 0, b.speed > top + 1 || togo < 0.5 ? 0.8 : 0);
      step(0.05);
      if (b.hit) hit++;
      if (K.has(C.career.state, c.id)) at = [Math.hypot(b.s - c.s, b.lat - c.lat), b.speed * 3.6];
    }
    if (at) got++;
    ok(at && at[0] <= K.NEAR && at[1] < 40, `${c.id} not reached: car s ${b.s.toFixed(1)} lat ${b.lat.toFixed(1)}, cat s ${c.s} lat ${c.lat}`);
    out.push(`${c.id.padEnd(8)} ${c.road.padEnd(9)} s ${c.s} lat ${c.lat}: ${at ? `picked up at ${at[0].toFixed(2)} m, ${at[1].toFixed(0)} km/h, ${t.toFixed(0)} s` : 'NOT'}, wall touches ${hit}`);
  }
  out.push(`${got} of ${cats.length} reached`);
}

if (part === 'flow') {
  const c = K.CAT.stair; // well clear of the tunnel, where the map is stretched
  const cash = () => C.career.state.cash;
  // far, then within 80 m: the paw
  const paw = () => {
    const car = { road: C.road, s: b.s, lat: b.lat, psi: b.psi },
      p = N.plan(car.road, car.s, car.lat);
    return K.pawNear(C.career.state, car.road, p.x, p.y)?.cat.id || null;
  };
  before(c, 120);
  stop();
  step(0.5);
  ok(paw() !== c.id, 'its paw from 120 m');
  before(c, 70);
  step(1);
  ok(paw() === c.id, 'no paw from 70 m: ' + paw());
  D.frame(0.016, true);
  await photo('paw');
  // not at speed
  before(c, 12, -5.4);
  const top = () => {
    const A = C.cats.meshes[0].geometry.attributes.position.array;
    let y = -1e9;
    for (let i = 1; i < 1500 * 3; i += 3) y = Math.max(y, A[i]);
    return y;
  };
  stop();
  step(0.5);
  const y0 = top();
  drive(0, 1, 0);
  b.place(c.s - 12, -6.9, 16);
  step(1.5);
  ok(!K.has(C.career.state, c.id), 'picked up at 58 km/h');
  // slowly
  const had = cash();
  pops.length = sounds.length = 0;
  stop();
  b.place(c.s - 0.5, -6.6, 0);
  step(0.05);
  ok(K.has(C.career.state, c.id) && cash() === had + K.payOf(1), 'not picked up beside it');
  ok(pops[0]?.startsWith('Lucky cat 1 of 30'), 'the line: ' + pops);
  ok(sounds.includes('chime'), 'no bell: ' + sounds);
  ok(paw() === null, 'paw stays after it is found');
  step(0.3);
  ok(top() > y0 + 0.2, 'no hop');
  step(0.6);
  ok(Math.abs(top() - y0) < 0.02, 'did not land');
  await snap('found');
  out.push('line: ' + pops[0]);
  step(1);
  ok(cash() === had + K.payOf(1), 'paid twice');
  // hidden in an event, back after
  C.start('hello');
  step(1);
  ok(C.cats.meshes.every(m => !m.visible), 'cats drawn in an event');
  C.roam();
  before(c, 8);
  step(0.5);
  ok(C.cats.meshes[0].visible, 'cats gone after an event');
  // a rewind does not take it back
  const n = C.career.state.cats.length,
    m = cash();
  stop();
  step(2);
  if (C.rewind.can?.() ?? true) {
    C.rewind.start?.();
    step(1);
    C.rewind.release?.();
    step(0.5);
  }
  ok(C.career.state.cats.length === n && cash() === m, 'rewind took the cat back');
  // the rest, the gold cat
  const last = K.CATS[29];
  for (const k of K.CATS) if (k !== last) K.take(C.career.state, k.id);
  pops.length = 0;
  before(last, 0.3);
  b.place(last.s, Math.sign(last.lat) * (halfAt(last) - 1.1), 0);
  stop();
  step(0.2);
  ok(C.career.state.cats.length === 30, 'the thirtieth: ' + C.career.state.cats.length);
  ok(pops.join(' ').includes('30 of 30') && pops.join(' ').includes('gold cat'), 'last lines: ' + pops);
  C.save();
  // the full map
  D.menu().open?.('map');
  await wait(1500);
  await photo('map');
  D.menu().close();
  // the shop
  C.workshop.enter();
  D.menu().open?.('garage');
  await wait(2500);
  D.frame(0.016, true);
  await photo('garage');
  ok(C.cats.shelf(C.workshop.inside)?.visible, 'no gold cat in the shop');
  // a reload: the game loaded afresh, from the save this one wrote
  const frame = Object.assign(document.createElement('iframe'), { src: 'index.html?dev', width: 320, height: 200 });
  document.body.append(frame);
  for (let i = 0; i < 900 && !frame.contentWindow.__drive?.ready; i++) await wait(100);
  const F = frame.contentWindow.__drive;
  await F.startCampaign();
  ok(F.camp().career.state.cats?.length === 30, 'after a reload: ' + F.camp().career.state.cats?.length);
  ok(F.camp().career.state.cash === C.career.state.cash, 'money after a reload');
  frame.remove();
  out.push('total earned from cats: ' + K.CATS.reduce((a, _, i) => a + K.payOf(i + 1), 0));
}
return out.join('\n');
