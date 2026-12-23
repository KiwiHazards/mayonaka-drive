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

// ---- people who move: every small upright instance of a district, where it stands at time t with the car at s
const Mi = new THREE.Matrix4(),
  isPerson = o => {
    if (!o.isInstancedMesh) return false;
    o.geometry.computeBoundingBox();
    const z = o.geometry.boundingBox.getSize(new THREE.Vector3());
    return z.y > 1.2 && z.y < 2.4 && z.x < 1.6 && z.z < 1.6;
  },
  people = (di, t, s, live = true) => {
    if (live) D.world[di].live.update?.(1 / 30, t, { s, lat: -2, rain: 0, beat: 0, cam: D.rig.cam });
    const out = [];
    D.world[di].group.traverse(o => {
      if (!isPerson(o)) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, Mi);
        const e = Mi.elements;
        // hidden ones have no size
        out.push(e[0] * e[0] + e[2] * e[2] > 0.01 ? new THREE.Vector3(e[12], e[13], e[14]) : null);
      }
    });
    return out;
  },
  // casual mode's walkers at a few times, to be the same after the campaign
  walk = () => [3, 90, 250].flatMap(t => people(0, t, 759).map(p => (p ? `${p.x.toFixed(3)},${p.z.toFixed(3)}` : '-')));
const casual = walk();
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
    if (!o.isMesh || isPerson(o)) return; // walkers have their own check below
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
// ---- walkers: none in the place, at the car or in front of the camera, over a whole walking cycle (300 s)
const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 600),
  CYCLE = 310,
  STEP = 0.25;
for (const f of F.FINDS) {
  const p = C.finds.places[f.id],
    di = p.di,
    road = N.ROAD[f.place.road];
  C.career.state.finds.at = { [f.id]: F.HEARD };
  C.put(road.di, f.place.s - 3, -5.4, 0, f.place.road);
  C.clearTraffic(90);
  C.finds.step(1 / 60);
  const inv = p.group.matrix.clone().invert();
  // the place with its barrels, the car, and the pavement out to the road, either way of the door
  const inPlace = w => {
    const q = w.clone().applyMatrix4(inv);
    return Math.abs(q.x) < 4.5 && q.y < 2.5 + (f.place.lift || 0) && q.y > -1.5 && q.z > -3.8 && q.z < 2.5;
  };
  // waiting with the rumour heard, seen from the road: nobody comes near, and nobody jumps
  let near = 0,
    pops = 0,
    movers = 0,
    last = null,
    t0 = 1000;
  // those already there when the rumour is heard are given half a minute to walk out
  for (let t = 0; t < CYCLE + 30; t += STEP) {
    const now = people(di, t0 + t, f.place.s - 3);
    movers = now.length;
    now.forEach((w, i) => {
      if (w && t > 30 && inPlace(w)) near++;
      const was = last?.[i];
      // the loop's two ends are 70 m behind and 200 m ahead: anything nearer than that moves smoothly
      if (w && was && w.distanceTo(was) > 1 && Math.min(w.distanceTo(p.group.position.setFromMatrixPosition(p.group.matrix)), 60) < 60) pops++;
    });
    last = now;
  }
  // the scene: the picture at four moments of it, on a wide screen and a very wide one
  ok(C.finds.open(f.id), f.id + ': scene did not open');
  const views = [];
  let at = 0;
  for (const when of [0.05, 3, 6, 8.9]) {
    while (at < when) (C.finds.step(0.05), (at += 0.05));
    for (const aspect of [16 / 9, 21 / 9]) {
      cam.aspect = aspect;
      C.finds.frame(cam);
      views.push(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    }
  }
  let seen = 0;
  const shown = w => {
    const q = w.clone().applyMatrix4(inv);
    if (q.z < -3.8 || q.z > 10.5) return false; // behind the place or behind the camera
    return views.some(m => {
      for (const y of [0.1, 0.9, 1.75]) {
        const n = w.clone().setY(w.y + y).applyMatrix4(m);
        if (Math.abs(n.x) < 1.04 && Math.abs(n.y) < 1.04 && n.z < 1) return true;
      }
      return false;
    });
  };
  const where = new Set();
  for (let t = 0; t < CYCLE; t += STEP)
    for (const w of people(di, 2000 + t, C.body.s))
      if (w && (inPlace(w) || shown(w))) {
        const q = w.clone().applyMatrix4(inv);
        where.add(`${q.x.toFixed(0)},${q.z.toFixed(0)}`);
        seen++;
      }
  if (seen) out.push('   at ' + [...where].slice(0, 30).join(' '));
  C.finds.finish();
  C.finds.step(0.05);
  out.push(`${f.id}: ${movers} moving figures; waiting: ${near} samples near, ${pops} jumps; scene: ${seen} samples in the picture`);
  ok(!near, f.id + ': walkers come near while the car waits');
  ok(!pops, f.id + ': a walker jumped');
  ok(!seen, f.id + ': walkers in the scene');
}

// ---- casual again: nothing to see
C.leaveMode();
const after = walk();
ok(casual.join() === after.join(), 'casual walkers are not as before');
ok(Object.values(C.finds.places).every(p => !p.group.visible) && !F.doors.length, 'places left showing in casual');
return out.join('\n') + '\n' + (bad.length ? 'FAIL\n' + bad.join('\n') : 'all good');
