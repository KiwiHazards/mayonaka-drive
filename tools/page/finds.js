// PORT=8123 node tools/page.mjs OUT page/finds.js
// Barn finds in the game. Each place: nothing built in casual mode; nothing of the world inside its walls; clear of event
// lights, shops, traps and forks. Then each is reached from its rumour: the automatic driver follows the route to the
// search area's destination and on to the street, and the last stretch is driven to the kerb, where the scene opens.
const wait = ms => new Promise(r => setTimeout(r, ms)),
  THREE = D.THREE,
  N = await import('./js/net.js'),
  F = await import('./js/finds.js'),
  K = await import('./js/career.js'),
  { router } = await import('./tools/router.js'),
  bad = [],
  out = [],
  ok = (c, what) => c || bad.push(what);
ok(!Object.keys(C.finds.places).length, 'places exist before the campaign');
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.roam();
C.E.pop = () => {};
S.run = true;
for (let di = 0; di < 3; di++) C.put(di, 400, -2.1, 0);
ok(Object.keys(C.finds.places).length === F.FINDS.length, 'not every place was built');

// ---- clearance: triangles of the world whose box reaches into a place, in the place's own frame
const ours = new Set(Object.values(C.finds.places).map(p => p.group)),
  v = new THREE.Vector3(),
  M = new THREE.Matrix4();
for (const f of F.FINDS) {
  const p = C.finds.places[f.id],
    inv = p.group.matrix.clone().invert(),
    world = D.world[p.di].group;
  world.updateMatrixWorld(true);
  let inside = 0;
  const what = new Set();
  const visit = o => {
    if (ours.has(o)) return;
    o.children.forEach(visit);
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position,
      I = o.geometry.index,
      n = I ? I.count : P.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) (o.getMatrixAt(k, M), M.premultiply(o.matrixWorld));
      else M.copy(o.matrixWorld);
      M.premultiply(inv);
      for (let t = 0; t < n; t += 3) {
        let ax = 1e9,
          bx = -1e9,
          ay = 1e9,
          by = -1e9,
          az = 1e9,
          bz = -1e9;
        for (let j = 0; j < 3; j++) {
          v.fromBufferAttribute(P, I ? I.getX(t + j) : t + j).applyMatrix4(M);
          ((ax = Math.min(ax, v.x)), (bx = Math.max(bx, v.x)), (ay = Math.min(ay, v.y)));
          ((by = Math.max(by, v.y)), (az = Math.min(az, v.z)), (bz = Math.max(bz, v.z)));
        }
        if (bx < -3.85 || ax > 3.85 || by < 0.45 || ay > 3.45 || bz < -3.65 || az > 0.3) continue;
        inside++;
        what.add(`${o.name || o.type} x ${ax.toFixed(1)}..${bx.toFixed(1)} y ${ay.toFixed(1)}..${by.toFixed(1)} z ${az.toFixed(1)}..${bz.toFixed(1)}`);
      }
    }
  };
  visit(world);
  // how far along its road to anything else that stops you, or a fork
  const road = f.place.road,
    di = N.ROAD[road].di,
    on = o => (o.road ? o.road === road : di < 3 && o.di === di),
    near = [...K.EVENTS, ...K.SHOPS, ...K.TRAPS].filter(on).map(o => Math.abs(o.s - f.place.s)),
    path = di < 3 ? C.paths[di] : N.ROAD[road].path,
    ends = Math.min(f.place.s, path.len - f.place.s);
  const clear = Math.min(...near, 999);
  ok(clear > 24, `${f.id}: ${clear} m from a marker`);
  ok(ends > (di < 3 ? 320 : 30), `${f.id}: ${ends | 0} m from the end of its road`);
  ok(front(f) - 7.75 > 0.6, `${f.id}: door inside the reach of the car`);
  out.push(`${f.id}: ${road} s${f.place.s}, ${inside} triangles inside, nearest marker ${clear} m, road end ${ends | 0} m`);
  if (inside) out.push('   ' + [...what].slice(0, 6).join(' | '));
  ok(!inside, f.id + ': something inside');
}
function front(f) {
  return f.place.front;
}

// ---- from the rumour to the car
const b = C.body,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  auto = router(D, C, S, N),
  driver = C.read,
  plan = f => N.plan(f.place.road, f.place.s, -f.place.front);
const follow = (goal, limit) => {
  C.read = auto.read;
  let t = 0,
    there = false;
  if (!auto.trip(goal)) return 'no route';
  while (t < limit && !there) {
    step(1, {}, () => {
      auto.tick();
      there ||= C.road === goal.road && Math.abs(b.s - goal.s) < 14;
    });
    t++;
  }
  return there ? t : `not there after ${t} s, at ${C.road} ${b.s | 0}`;
};
auto.read = driver;
for (const f of F.FINDS) {
  C.career.state.finds.at = { [f.id]: F.HEARD };
  const [a] = F.areas(C.career.state, N.plan),
    centre = N.nearest(a.x, a.y),
    off = Math.hypot(a.x - plan(f).x, a.y - plan(f).y);
  ok(off < a.r - 30 && off > 60, `${f.id}: true spot ${off | 0} m from the centre`);
  C.put(0, 800, -2.1, 0);
  const t1 = follow({ road: centre.road, s: centre.s }, 700),
    t2 = follow({ road: f.place.road, s: f.place.s - 45 }, 700);
  // by hand: ease to the kerb and stop beside the door
  let t = 0,
    speedIn = 0;
  C.read = () => {
    const i = C.inp,
      left = f.place.s - 1 - b.s,
      want = clamp(left * 0.45, 0, 8),
      lat = left > 30 ? -2.1 : -6.2;
    i.hand = i.nos = i.up = i.down = 0;
    i.steer = clamp((clamp((lat - b.lat) / 9, -0.35, 0.35) - b.psi) * 2.5, -1, 1);
    i.gas = b.speed < want && left > 0.5 ? 0.5 : 0;
    i.brake = b.u > 0.6 && (b.speed > want + 0.7 || left <= 0.5) ? 0.8 : 0;
    return i;
  };
  // only if the drive got there; if not, start just short of it so the last stretch is still tried
  if (typeof t2 !== 'number') C.put(N.ROAD[f.place.road].di, f.place.s - 45, -2.1, 0, f.place.road);
  // arrived the other way: a player turns round in the road first
  if (Math.cos(b.psi) < 0.7) (b.place(f.place.s - 45, -2.1, 0, 0), C.sync(0));
  C.clearTraffic(120);
  while (t < 60 && C.career.state.finds.at[f.id] === F.HEARD) {
    step(0.25);
    t += 0.25;
    speedIn = Math.max(speedIn, b.speed);
  }
  const opened = C.career.state.finds.at[f.id] === F.FOUND;
  out.push(`${f.id}: route to the circle ${t1} s (${centre.road}), on to the street ${t2} s, by hand ${t} s, stopped at lat ${b.lat.toFixed(1)} s ${b.s.toFixed(0)}: ${opened ? 'found' : 'NOT found'}`);
  ok(typeof t1 === 'number' && typeof t2 === 'number', f.id + ': the driver did not get there');
  ok(opened, f.id + ': not opened');
  // the first one is skipped with a key, the others run to their end
  let secs = 0;
  if (f === F.FINDS[0]) (step(1), dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })));
  for (let k = 0; k < 800 && C.finds.busy; k++, secs++) step(1 / 60);
  if (f === F.FINDS[0]) ok(secs < 30, 'Enter did not skip the scene');
  ok(!C.finds.busy && C.mode === 'roam' && Math.abs(b.lat + 5.4) < 0.5, f.id + ': not back on the road');
}
// ---- casual again: nothing to see
C.leaveMode();
ok(Object.values(C.finds.places).every(p => !p.group.visible) && !F.doors.length, 'places left showing in casual');
return out.join('\n') + '\n' + (bad.length ? 'FAIL\n' + bad.join('\n') : 'all good');
