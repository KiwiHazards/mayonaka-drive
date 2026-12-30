// node tools/page.mjs OUT page/haulers.js KINDS=[0,1,2,3,4] : the campaign's traffic models of js/haulers.js as stills at night: from the
// front, the side and the back, and from 80 m behind by the chase camera. Prints length, width and triangles of each.
const kinds = 'KINDS'.startsWith('[') ? KINDS : [0, 1, 2, 3, 4],
  { HULL } = await import('./js/crash.js'),
  types = C.E.haulers(),
  base = { d: 0, s: 690, car: 'royale', fit: { paint: 0 }, kmh: 0, traffic: [], t: 5 },
  out = [];
D.shot({ ...base, cam: 'orbit' });
const hero = C.E.hero().group,
  mine = [...hero.children];
for (const k of kinds) {
  const ty = types[k],
    o = ty.make();
  let tris = 0;
  o.group.traverse(m => m.geometry && (tris += ((m.geometry.index?.count || 0) / 3) * (m.count && m.isInstancedMesh ? m.count : 1)));
  out.push(`${ty.name}: ${ty.length} x ${ty.width}, hull ${HULL[ty.name]}, ${Math.round(tris)} triangles`);
  C.E.setLayer(o.group, 1);
  hero.add(o.group);
  for (const c of mine) c.traverse(x => (x.layers.mask = 0));
  for (let i = 0; i < 30; i++) o.update({ dt: 0.03, t: i, speed: 0, indicator: 0 });
  const id = ty.name.replace(/ /g, ''),
    L = ty.length,
    big = L > 6,
    still = (name, free, fov = 34) => save(`${id}-${name}`, D.shot({ ...base, cam: 'orbit', free, fov }).url);
  // free: metres right of the road's centre, height, metres ahead; the car stands at 2.1 m left of the centre
  const X = -2.1,
    e = L / 2;
  if (big) {
    await still('front', [X - 3.4, 1.7, e + 5.6, X + 0.2, 1.4, L * 0.22], 46);
    await still('side', [X + 9.4, 1.6, 0, X, 1.6, 0], 66);
    await still('back', [X + 3.2, 2, -e - 5.6, X - 0.1, 1.45, -L * 0.22], 46);
  } else {
    await still('front', [X - 1.9, 1.3, e + 2.8, X, 0.9, 0.1], 38);
    await still('side', [X + 4.6, 1.15, 0, X, 0.9, 0], 46);
    await still('back', [X + 1.9, 1.5, -e - 2.8, X, 0.9, -0.1], 38);
  }
  for (const c of mine) C.E.setLayer(c, 1);
  for (const m of [30, 80]) {
    o.group.position.set(-3.3, 0, -m);
    await save(`${id}-${m}m`, D.shot({ ...base, kmh: 60, cam: 'chase' }).url);
  }
  hero.remove(o.group);
}
return out.join('\n');
