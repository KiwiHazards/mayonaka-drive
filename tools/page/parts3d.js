// W=500 H=500 PORT=8123 node tools/page.mjs OUT page/parts3d.js [PARTS=engine,turbo] [LEVELS=0,1,2,3,4] [LOOK=sharp] [YAW=-0.6]
// Draws the parts on the stand on a plain floor under two lamps, one still each (OUT-engine0.png ...), then prints for every piece its
// triangles, draw calls, materials and size, checked against the limits. Python: tools/sheet.py, or paste the stills four to a row.
const { piece } = await import('./js/parts3d.js'),
  { PART_IDS } = await import('./js/career.js'),
  { nightMaterial, Mesher, NL } = await import('./js/kit.js');
const T = D.THREE,
  U = D.U;
const arg = (v, d) => (v.startsWith('@') ? d : v);
const parts = arg('@PARTS', PART_IDS.join()).split(','),
  levels = arg('@LEVELS', '0,1,2,3,4').split(',').map(Number),
  yaw = +arg('@YAW', '-0.55'),
  elev = +arg('@ELEV', '0.42');
D.setLook(arg('@LOOK', 'sharp'));
const scene = new T.Scene();
scene.background = new T.Color(0.012, 0.01, 0.02);
const mat = nightMaterial(),
  floor = new Mesher();
floor.set('#3a3644', 0, 0.25).cyl(0, -0.06, 0, 2.2, 2.2, 0.059, 48);
const ground = floor.mesh(mat);
// kept out of the reflection probe too: one bad pixel in the probe spreads through its blur and washes a whole face white
ground.layers.set(1);
scene.add(ground);
// soft boxes out of the picture, so polished metal has something to show
const room = new Mesher();
for (const [x, y, z, w, h, c, k] of [
  [-4, 2.6, -2.5, 2.4, 1.6, '#ffc078', 0.8],
  [4, 2.0, -1.5, 0.35, 2.2, '#4ad8ff', 1.2],
  [2.5, 3.2, -4, 3.2, 0.5, '#e8f0ff', 0.9],
  [-1.5, 2.3, 4.5, 4, 0.35, '#ff4a90', 1.2],
  [0, 5, 0, 2.6, 1.2, '#fff0d8', 0.7],
]) {
  const m = new T.Matrix4().lookAt(new T.Vector3(x, y, z), new T.Vector3(0, 0.4, 0), new T.Vector3(0, 1, 0)).setPosition(x, y, z);
  room.set(c, k, 0, 0).push(m);
  room.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]);
  room.pop();
}
const soft = room.mesh(nightMaterial({ side: T.DoubleSide }));
scene.add(soft);
const lamps = [
  [-1.3, 1.8, -1.2, 7, [2.0, 1.35, 0.8]],
  [1.6, 1.3, -0.6, 6, [0.45, 0.9, 1.4]],
  [0.3, 1.6, 1.5, 6, [1.1, 0.45, 0.8]],
  [0.2, 2.6, -0.2, 6, [1.3, 1.2, 1.1]],
];
const light = () => {
  for (let i = 0; i < NL; i++) {
    const l = lamps[i];
    U.uLamp.value[i].set(...(l ? l.slice(0, 4) : [0, -99, 0, 0.1]));
    U.uLampCol.value[i].set(...(l ? [...l[4], 0] : [0, 0, 0, 0]));
  }
  U.uAmb.value[0].set(0.2, 0.19, 0.27);
  U.uAmb.value[1].set(0.11, 0.08, 0.1);
  U.uMoonCol.value.set(0.1, 0.1, 0.14);
  U.uHeadCol.value.set(0, 0, 0);
  U.uRain.value = 0;
  U.uTun.value = 0;
};
const cam = new T.PerspectiveCamera(28, innerWidth / innerHeight, 0.05, 60),
  lines = [];
let bad = 0;
cam.layers.enable(1); // where the pieces are, as the cars are
for (const part of parts)
  for (const level of levels) {
    const t0 = performance.now(),
      o = piece(part, level),
      ms = performance.now() - t0,
      size = o.userData.size;
    let tris = 0,
      calls = 0;
    const mats = new Set();
    o.traverse(c => {
      if (!c.isMesh) return;
      calls++;
      mats.add(c.material);
      tris += c.geometry.index.count / 3;
    });
    const box = new T.Box3().setFromObject(o),
      got = box.getSize(new T.Vector3());
    const fits = [got.x, got.y, got.z].every((v, i) => Math.abs(v - size[i]) < 0.002),
      grounded = Math.abs(box.min.y) < 0.002,
      centred = Math.abs(box.min.x + box.max.x) < 0.004 && Math.abs(box.min.z + box.max.z) < 0.004,
      ok = tris >= 1500 && tris <= 9000 && calls <= 3 && mats.size <= 3 && fits && grounded && centred && piece(part, level) === o;
    if (!ok) bad++;
    lines.push(
      `${ok ? 'ok  ' : 'FAIL'} ${part} ${level}: ${tris} triangles, ${calls} calls, ${mats.size} materials, ${size.map(v => v.toFixed(2)).join(' x ')} m, ${ms.toFixed(0)} ms${fits ? '' : ', size wrong'}${grounded ? '' : ', not on the ground'}${centred ? '' : ', off centre'}`,
    );
    scene.add(o);
    // stand back until every corner of the box is inside the picture
    const mid = new T.Vector3(0, size[1] * 0.47, 0),
      from = new T.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), -Math.cos(yaw) * Math.cos(elev));
    let dist = 0.3;
    const inside = () => {
      cam.position.copy(from).multiplyScalar(dist).add(mid);
      cam.lookAt(mid);
      cam.updateMatrixWorld();
      for (let i = 0; i < 8; i++) {
        const v = new T.Vector3((i & 1 ? 0.45 : -0.45) * size[0], (i >> 1) & 1 ? size[1] : 0, (i & 4 ? 0.45 : -0.45) * size[2]).project(cam);
        if (Math.abs(v.x) > 0.94 || Math.abs(v.y) > 0.94) return false;
      }
      return true;
    };
    while (!inside() && dist < 12) dist *= 1.05;
    cam.updateProjectionMatrix();
    light();
    D.pipe.render(scene, cam, { roads: [], probeAt: new T.Vector3(0, Math.max(0.5, size[1] + 0.15), -0.1), full: true });
    await save(part + level, document.getElementById('view').toDataURL('image/png'));
    scene.remove(o);
  }
return lines.join('\n') + `\n${bad} wrong`;
