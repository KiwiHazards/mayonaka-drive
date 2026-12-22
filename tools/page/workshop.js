// node tools/page.mjs OUT page/workshop.js : Night Owl Tuning from the inside. Thirty visits by every way out (road, map
// travel, event, dealer, title); every view at both ends of the size range, with the piece and the car inside the part of
// the picture the panel leaves and nothing between them and the eye; the stand's changes; drawing cost. Run it at the
// three sizes: W=1280 H=720, W=390 H=844, W=844 H=390. Prints ok and FAIL lines and ends with a count.
const { EVENTS, PART_IDS } = await import('./js/career.js');
const { piece } = await import('./js/parts3d.js');
const { HULL } = await import('./js/crash.js');
const T = D.THREE,
  R = C.workshop,
  c = C.career,
  out = [];
let bad = 0;
const ok = (v, what) => {
  out.push((v ? 'ok   ' : 'FAIL ') + what);
  if (!v) bad++;
};
document.getElementById('title')?.remove();
D.shot({ d: 0, s: 448 });
c.replace({ cash: 9e6, cars: { momo: {}, royale: {}, gekko: {} }, current: 'royale' });
C.enterMode();
S.run = true;
document.body.classList.add('driving');
C.roam();
const m = D.menu();
const click = k => {
  const b = document.querySelector(`[data-k="${k}"]`);
  b?.click();
  return !!b;
};
const run = (n = 3, dt = 0.5) => {
  for (let i = 0; i < n; i++) D.frame(dt, false);
};
const garage = () => {
  m.close();
  m.open('garage');
  run(1);
};
// with the loop off a fade never finishes: after one has been left hanging, every later one runs at once
garage();
click('back');
if (R.on) {
  garage();
  click('back');
}

// ---------- every way out, thirty visits ----------
const worlds = () => C.E.worlds();
const amb = () => D.U.uAmb.value[0].toArray().join();
const event = EVENTS.find(e => !e.road && c.status(e.id).status !== 'locked');
const ways = {
  road: () => click('back'),
  travel: () => {
    m.open('map');
    return click('ev-garage') && click('travel');
  },
  event: () => {
    m.event(event.id);
    return click('start');
  },
  dealer: () => {
    m.open('dealer');
    return true;
  },
  title: () => {
    D.toTitle();
    return true;
  },
};
const wrong = [];
for (let i = 0; i < 30; i++) {
  const name = Object.keys(ways)[i % 5];
  garage();
  if (!R.on || !R.group.visible || worlds()[0].group.visible) wrong.push(`${i}: not in the room`);
  run(1);
  m.open('tune', c.state.current);
  run(2);
  if (!ways[name]()) wrong.push(`${i} ${name}: no button`);
  run(1);
  if (R.on || R.group.visible) wrong.push(`${i} ${name}: still in the room`);
  const shown = worlds()
    .map((w, k) => (w?.group.visible ? k : null))
    .filter(k => k !== null);
  if (shown.join() !== String(S.di)) wrong.push(`${i} ${name}: districts shown ${shown}, on ${S.di}`);
  if (D.U.uAmb.value[0].x > 0.0849 && D.U.uAmb.value[0].x < 0.0851) wrong.push(`${i} ${name}: the room's ambient left on`);
  if (name === 'title') {
    C.enterMode();
    S.run = true;
    document.body.classList.add('driving');
  }
  m.close();
  C.roam();
}
ok(!wrong.length, `30 visits, out by road, travel, event, dealer and title${wrong.length ? ': ' + wrong.slice(0, 6).join('; ') : ''}`);
// then nothing but in and out, looking at the same things: what the drive's own lazy loading added is not counted
const shapes = () => {
  const set = new Set();
  R.group.traverse(o => o.geometry && set.add(o.geometry));
  return set.size;
};
const counts = [],
  mine = [];
for (let i = 0; i < 12; i++) {
  garage();
  m.open('tune', c.state.current);
  click('row-engine');
  run(2);
  counts.push(D.pipe.r.info.memory.geometries);
  mine.push(shapes());
  garage();
  click('back');
  run(1);
}
ok(new Set(counts.slice(2)).size === 1 && new Set(mine).size === 1, `geometry count steady: ${counts.join(' ')} (the room itself ${mine[0]})`);
R.leave();
R.leave();
ok(!R.on, 'leave() twice and when not in is harmless');

// ---------- every view, at both ends of the size range ----------
const cam = D.rig.cam,
  v = new T.Vector3(),
  eye = new T.Vector3(),
  ray = new T.Raycaster();
/** NDC bounds of some points, and how far they stick out of the free part of the picture */
const spill = pts => {
  const f = R.free,
    x0 = f.x * 2 - 1,
    x1 = (f.x + f.w) * 2 - 1,
    y1 = 1 - f.y * 2,
    y0 = 1 - (f.y + f.h) * 2;
  let worst = -9,
    hi = -9,
    lo = 9;
  for (const p of pts) {
    v.copy(p).project(cam);
    worst = Math.max(worst, x0 - v.x, v.x - x1, y0 - v.y, v.y - y1, v.z > 1 ? 9 : -9);
    hi = Math.max(hi, v.y);
    lo = Math.min(lo, v.y);
  }
  return { worst, tall: (hi - lo) / (y1 - y0) };
};
/** What of the room stands between the eye and a point */
const blocked = p => {
  eye.setFromMatrixPosition(cam.matrixWorld);
  const d = v.copy(p).sub(eye),
    far = d.length() - 0.05;
  ray.set(eye, d.normalize());
  ray.far = far;
  const inside = R.group.children[0],
    solid = inside.children.filter(o => o.isMesh && !o.material.transparent);
  return ray.intersectObjects(solid, false).length > 0;
};
const local = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(R.M);
const carPoints = () => {
  const [L, W] = HULL[c.state.current],
    a = 0.75,
    f = [Math.sin(a), Math.cos(a)],
    r = [-Math.cos(a), Math.sin(a)],
    list = [];
  for (let i = 0; i < 8; i++) {
    const x = ((i & 1 ? 1 : -1) * W) / 2,
      z = ((i & 4 ? 1 : -1) * L) / 2;
    list.push(local(x * r[0] - z * f[0], i & 2 ? 1.25 : 0.1, x * r[1] - z * f[1]));
  }
  return list;
};
const piecePoints = s => {
  const p = R.stand.position,
    rr = Math.max(0.24, Math.hypot(s[0], s[2]) / 2),
    list = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 8) * 6.2832;
    list.push(local(p.x + Math.cos(a) * rr * 0.98, i < 8 ? 0.42 : 0.42 + s[1], p.z + Math.sin(a) * rr * 0.98));
  }
  return list;
};
const inRoom = () => {
  eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(R.M.clone().invert());
  return eye.x > -5.2 && eye.x < 4.6 && eye.z > -5.4 && eye.z < 6.2 && eye.y > 0.1 && eye.y < 3.45;
};
let calls = 0,
  tris = 0;
const cost = () => {
  calls = Math.max(calls, D.pipe.calls);
  tris = Math.max(tris, D.pipe.tris);
};
for (const car of ['momo', 'royale', 'gekko']) {
  c.state.current = car;
  C.fit();
  garage();
  const fails = [];
  let low = 9,
    high = 0;
  // the biggest and smallest thing a part could be
  for (const [tag, size] of [
    ['as made', null],
    ['big', [1.7, 1.2, 0.7]],
    ['tiny', [0.2, 0.15, 0.2]],
  ])
    for (const part of PART_IDS) {
      m.open('tune', car);
      click('row-' + part);
      const lv = document.querySelector('.cm-levels [aria-pressed="true"]')?.dataset.k.slice(5) | 0,
        o = piece(part, lv),
        was = o.userData.size.slice();
      if (size) o.userData.size.splice(0, 3, ...size);
      run(4);
      cost();
      const s = o.userData.size,
        got = spill(piecePoints(s));
      if (R.shown?.o !== o) fails.push(`${part} ${tag}: wrong piece on the stand`);
      if (got.worst > 0.005) fails.push(`${part} ${tag}: piece ${got.worst.toFixed(2)} outside the free area`);
      if (tag === 'as made') {
        low = Math.min(low, got.tall);
        high = Math.max(high, got.tall);
      }
      const p = R.stand.position;
      if (blocked(local(p.x, 0.42 + s[1] * 0.6, p.z))) fails.push(`${part} ${tag}: the room is in the way of the piece`);
      if (!inRoom()) fails.push(`${part} ${tag}: eye outside the room`);
      // the turntable clear of the bodywork
      const rr = Math.max(0.24, Math.hypot(s[0], s[2]) / 2) + 0.05,
        [L, W] = HULL[car],
        cx = p.x * -Math.cos(0.75) + p.z * Math.sin(0.75),
        cz = -(p.x * Math.sin(0.75) + p.z * Math.cos(0.75)),
        gap = Math.hypot(Math.max(Math.abs(cx) - W / 2, 0), Math.max(Math.abs(cz) - L / 2, 0));
      if (gap < rr) fails.push(`${part} ${tag}: turntable ${(rr - gap).toFixed(2)} m into the car`);
      o.userData.size.splice(0, 3, ...was);
    }
  for (const view of ['car', 'paint', 'wheels', 'wing', 'glow', 'gauges', 'setup']) {
    if (view === 'setup' || view === 'gauges') m.open(view, car);
    else {
      m.open(view === 'car' ? 'garage' : 'look', view === 'car' ? undefined : car);
      R.focus(view);
    }
    run(4);
    cost();
    if (['car', 'paint', 'glow', 'setup'].includes(view)) {
      const got = spill(carPoints());
      if (got.worst > 0.02) fails.push(`${view}: car ${got.worst.toFixed(2)} outside the free area`);
      if (blocked(local(0, 0.9, 0))) fails.push(`${view}: the room is in the way of the car`);
    }
    if (R.stand.visible) fails.push(`${view}: the stand is still out`);
    if (!inRoom()) fails.push(`${view}: eye outside the room`);
    // drag and zoom as far as they go: still indoors
    for (const [x, y, z] of [
      [9, 9, 9],
      [-9, -9, 0.1],
    ]) {
      Object.assign(D.rig.drag, { x, y, zoom: z });
      run(3);
      if (!inRoom()) fails.push(`${view}: dragged outside the room`);
    }
    Object.assign(D.rig.drag, { x: 0, y: 0, zoom: 1 });
  }
  ok(!fails.length, `${car}: nine parts at three sizes and seven views (piece ${(low * 100) | 0} to ${(high * 100) | 0}% of the free height)${fails.length ? ': ' + fails.slice(0, 8).join('; ') : ''}`);
}

// ---------- the changes ----------
m.open('tune', c.state.current);
click('row-engine');
run(4);
click('level0');
D.frame(0.05, false);
const mid = R.grow;
run(4);
ok(mid > 0 && mid < 1 && R.grow === 1 && R.shown.key === 'engine0', `a change of level shrinks and rises (${mid.toFixed(2)} on the way)`);
const still = R.still;
R.still = { matches: true };
click('row-nitro');
D.frame(0.016, false);
const az = R.pose.az;
run(2);
ok(R.grow === 1 && Math.abs(R.pose.az - az) < 1e-6, 'with reduced motion it cuts, and the turntable stands still');
R.still = still;
garage();
run(6);
cost();
ok(calls <= 220, `${calls} draw calls for the whole frame at most (limit 220)`);
ok(tris <= 9e5, `${tris} triangles at most (limit 900,000)`);
ok(R.lights.length <= 12, `${R.lights.length} lamps (limit 12)`);
out.push(bad ? `${bad} FAIL` : 'all ok');
return out.join('\n');
