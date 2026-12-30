// PORT=8123 node tools/page.mjs OUT page/hull.js : measures every model's bodywork and compares it with HULL in js/crash.js.
// The outline is taken between the sills and the waist, 0.15 to 0.62 m up for the width: mirrors and flat glow on the road do not count.
// A scooter is as wide as its handlebar, so it is measured up to 1.1 m.
const { HULL } = await import('./js/crash.js'),
  { CAR_IDS } = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  v = new D.THREE.Vector3(),
  out = [];
let bad = 0;
const measure = (name, g) => {
  g.position.set(0, 0, 0);
  g.rotation.set(0, 0, 0);
  g.updateMatrixWorld(true);
  let z0 = 99,
    z1 = -99,
    x1 = 0;
  g.traverse(o => {
    const P = o.geometry?.attributes.position;
    if (!P || o.isInstancedMesh || P.count < 2000) return; // the body is one big mesh, the glow a small one
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      z0 = Math.min(z0, v.z);
      z1 = Math.max(z1, v.z);
      if (v.y > 0.15 && v.y < (name === 'Scooter' ? 1.1 : 0.62)) x1 = Math.max(x1, Math.abs(v.x));
    }
  });
  const [len, wid, off] = HULL[name],
    ok = Math.abs(z1 - z0 - len) < 0.03 && Math.abs(2 * x1 - wid) < 0.03 && Math.abs(-(z0 + z1) / 2 - off) < 0.02;
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'BAD '} ${name}: model ${(z1 - z0).toFixed(2)} x ${(2 * x1).toFixed(2)}, middle ${(-(z0 + z1) / 2).toFixed(2)} ahead; hitbox ${len} x ${wid}, ${off}`);
};
for (const id of [...CAR_IDS, ...LOT_IDS, 'shuten', 'hannya', 'kaguya']) measure(id, D.camp().E.buildCar(id, {}).group);
const seen = new Set();
for (const t of D.traffic())
  if (!seen.has(t.ty.name)) {
    seen.add(t.ty.name);
    measure(t.ty.name, t.o.group);
  }
for (const k of C.E.haulers?.() || []) measure(k.name, k.make().group);
for (const id of ['margrave', 'regent']) measure(id, C.E.black(id).group);
for (const k of D.camp().E.squad()) measure(k.name, k.make().group);
return out.join('\n') + `\n${bad} wrong`;
