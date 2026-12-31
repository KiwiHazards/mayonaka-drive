// node tools/page.mjs OUT page/squad.js [KINDS=[0,1,2,3] LIT=1 LEVEL=0 FINE=1] : the police cars as stills, on the street at night, lamps on or off: from the
// front, the side and the back. LEVEL 1 to 3 puts the ram bar of the police garage on them, FINE=1 what
// they wear in the police garage and on night patrol (js/squad-dress.js).
const { ramBar } = await import('./js/squad-fast.js').catch(() => ({})),
  { HULL } = await import('./js/crash.js'),
  { dress } = await import('./js/squad-dress.js').catch(() => ({}));
const kinds = 'KINDS'.startsWith('[') ? KINDS : [0, 1, 2, 3],
  lit = 'LIT' !== '0',
  level = +'LEVEL' || 0,
  types = C.E.squad();
const still = async (free, name) => {
  const url = D.shot({ d: 0, s: 690, car: 'royale', fit: { paint: 0 }, kmh: 0, traffic: [], cam: 'orbit', free, fov: 34, t: 5 }).url;
  await save(name, url);
};
D.shot({ d: 0, s: 690, car: 'royale', fit: { paint: 0 }, kmh: 0, traffic: [], cam: 'orbit', t: 5 });
const hero = C.E.hero().group;
for (const k of kinds) {
  const o = 'FINE' === '1' ? dress(types[k].make(), types[k]) : types[k].make(),
    set = o.update,
    [len, , off] = HULL[types[k].name];
  C.E.setLayer(o.group, 1);
  if (level) {
    const m = ramBar(level);
    m.position.z = -len / 2 - off - 0.03;
    m.layers.set(1);
    o.group.add(m);
  }
  hero.add(o.group);
  for (const c of hero.children) if (c !== o.group) c.layers.mask = 0;
  hero.traverse(c => {
    let p = c;
    while (p && p !== o.group) p = p.parent;
    if (!p) c.layers.mask = 0;
  });
  for (let i = 0; i < 30; i++) set({ dt: 0.03, t: i, siren: lit ? 0.95 : 0, flash: 1 });
  const id = types[k].name.replace(/ /g, '');
  await still([-3.6, 1.15, -5.6, 0, 0.55, -0.2], id + '-0');
  await still([-6.6, 0.95, 0.4, 0, 0.6, 0], id + '-1');
  await still([3.4, 1.75, 5.6, 0, 0.6, 0.2], id + '-2');
  hero.remove(o.group);
}
return types.map(t => t.name).join(', ');
