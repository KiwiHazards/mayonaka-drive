// PORT=8123 node tools/page.mjs OUT page/stash.js [PART=0 OF=2] : the hidden parts in the world. Nothing in casual mode or before the tip; nothing of the world inside
// one; found by stopping at the kerb. Saves a picture of each. What the police make of them: page/police.js WHAT=notice.
const wait = ms => new Promise(r => setTimeout(r, ms)),
  THREE = D.THREE,
  N = await import('./js/net.js'),
  H = await import('./js/stash.js'),
  out = [],
  ok = (c, what) => c || out.push('FAIL ' + what);
const places = () => Object.keys(C.stash.places);
ok(!places().length, 'places exist before the campaign');
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
C.E.fade = f => f();
C.career.pickStarter('tsubame');

D.menu().close();
C.workshop.leave();
C.roam();
C.E.pop = () => {};
C.career.state.fans = 1e6;
S.run = true;
ok(!places().length, 'places exist before a tip');
C.career.state.stash = Object.fromEntries(H.HOT.map(h => [h.id, 0]));
C.career.tips = () => [];
C.stash.arrive();
const v = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  b = C.body;
for (let n = 0; n < H.HOT.length; n++) {
  if (n % OF !== PART) continue;
  const h = H.HOT[n],
    di = N.ROAD[h.place.road].di,
    side = h.place.lat < 0 ? -1 : 1;
  C.put(di, h.place.s - 30, 0, 0, h.place.road);
  C.stash.arrive();
  const p = C.stash.places[h.id];
  if (!p) {
    out.push('FAIL ' + h.id + ' was not built');
    continue;
  }
  const inv = p.group.matrix.clone().invert(),
    world = D.world[di].group,
    what = new Set();
  let inside = 0;
  world.updateMatrixWorld(true);
  const visit = o => {
    if (o === p.group) return;
    o.children.forEach(visit);
    if (!o.isMesh || !o.visible) return;
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      n = I ? I.count : P.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) (o.getMatrixAt(k, M), M.premultiply(o.matrixWorld));
      else M.copy(o.matrixWorld);
      M.premultiply(inv);
      for (let t = 0; t < n; t += 3) {
        const q = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        for (let j = 0; j < 3; j++) {
          v.fromBufferAttribute(P, I ? I.getX(t + j) : t + j).applyMatrix4(M);
          ['x', 'y', 'z'].forEach((a, i) => ((q[i * 2] = Math.min(q[i * 2], v[a])), (q[i * 2 + 1] = Math.max(q[i * 2 + 1], v[a]))));
        }
        if (q[1] < -1.5 || q[0] > 1.4 || q[3] < 0.3 || q[2] > 2 || q[5] < -0.8 || q[4] > 0.15) continue;
        inside++;
        what.add(`${o.name || o.type} x ${q[0].toFixed(1)}..${q[1].toFixed(1)} y ${q[2].toFixed(1)}..${q[3].toFixed(1)} z ${q[4].toFixed(1)}..${q[5].toFixed(1)}`);
      }
    }
  };
  visit(world);
  if (inside) out.push(`FAIL ${h.id}: ${inside} triangles inside: ` + [...what].slice(0, 4).join(' | '));
  // to the kerb and stop
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0 });
  const path = di < 3 ? C.paths[di] : N.ROAD[h.place.road].path,
    kerb = di === 4 ? 3.4 : 5.6;
  C.put(di, h.place.s + 3.5, side * (kerb - 1.6), 0, h.place.road);
  C.clearTraffic(200);
  C.look();
  step(0.1);
  await snap(h.id);
  b.place(h.place.s - 1, side * kerb, 0, 0);
  C.sync(0);
  step(1);
  ok(C.career.state.stash[h.id] === 1 && !p.lamp.visible, h.id + ' not found by stopping');
  out.push(`${h.id}: ${h.place.road} s${h.place.s}, ${inside} inside, found ${C.career.state.stash[h.id]}, card "${document.querySelector('#tip').textContent.slice(0, 40)}"`);
}
return out.join('\n');
