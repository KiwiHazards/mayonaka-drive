// PORT=8123 node tools/page.mjs OUT page/car.js [ID=tsubame] [PART=check|stills|memory|roof] [VISITS=10]
// The one test in the game that knows what a whole car is (its Node half is tools/car.mjs). Without a car: every car that can be bought.
// check (the default): the model against its hitbox and its roof spot, bought parts on and off again inside the hitbox, the cabin
//   (gauges and wheel in view from the seat), mirrors, paint and a design, wear, the car book's frame, the dealer's and the
//   garage's cameras, a race and its film with the car as a rival, and that it is freed again. Prints one table, FAIL lines count.
// stills: four pictures of each car (stock, everything fitted, from the seat, as a rival), to compare two builds:
//   python3 tools/same.py A B counts the pixels that differ. Also runs on a build from before js/carlist.js.
// memory: geometries and textures at start-up, in the campaign, and after 1 and VISITS visits to the dealer looking at every car.
// roof: the roof spot of each model as measured, to paste into its record.
const K = await import('./js/career.js'),
  T = D.THREE,
  list = await import('./js/carlist.js').catch(() => null),
  lot = await import('./js/lot.js').catch(() => null),
  every = list ? list.RECORDS.map(r => r.id) : [...Object.keys(K.CAR_STATS), ...(lot ? lot['LOT_I' + 'DS'] : [])],
  one = 'ID',
  ids = every.includes(one) ? [one] : every,
  out = [],
  r = D.pipe.r,
  mem = () => `${r.info.memory.geometries} geometries, ${r.info.memory.textures} textures`,
  wait = (ms = 300) => new Promise(k => setTimeout(k, ms));
let bad = 0;
const say = (ok, text) => {
  if (!ok) bad++;
  out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
};
const ALL = { engine: 3, turbo: 3, tyres: 3, suspension: 3, brakes: 3, weight: 3, aero: 3, nitro: 3 },
  car = C.career,
  ready0 = `ready after ${Math.round(performance.now())} ms: ${mem()}`;

/** The roof of a model, from its triangles: how high the top is where it is at least 0.5 m wide (an aerial or a rail does not count),
 *  the middle of that stretch along the car, and how far out the roof stays within 4 cm of that height there */
const roofOf = group => {
  const DX = 0.02,
    DZ = 0.04,
    NX = 60,
    NZ = 80, // x to 1.2 m either side, z to 3.2 m either way
    top = new Float32Array((2 * NX + 1) * (2 * NZ + 1)),
    at = (ix, iz) => (ix + NX) * (2 * NZ + 1) + iz + NZ,
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  group.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(group.matrixWorld).invert(),
    m = new T.Matrix4();
  group.traverse(o => {
    const P = o.geometry?.attributes.position,
      I = o.geometry?.index;
    if (!P || o.isInstancedMesh || P.count < 2000) return; // the body is one big mesh
    m.multiplyMatrices(inv, o.matrixWorld);
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m);
      b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(m);
      c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(m);
      const d = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      if (Math.abs(d) < 1e-9) continue;
      const x0 = Math.max(-NX, Math.ceil(Math.min(a.x, b.x, c.x) / DX)),
        x1 = Math.min(NX, Math.floor(Math.max(a.x, b.x, c.x) / DX)),
        z0 = Math.max(-NZ, Math.ceil(Math.min(a.z, b.z, c.z) / DZ)),
        z1 = Math.min(NZ, Math.floor(Math.max(a.z, b.z, c.z) / DZ));
      for (let ix = x0; ix <= x1; ix++)
        for (let iz = z0; iz <= z1; iz++) {
          const x = ix * DX,
            z = iz * DZ,
            u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / d,
            v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / d;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          const y = a.y + u * (b.y - a.y) + v * (c.y - a.y);
          if (y > top[at(ix, iz)]) top[at(ix, iz)] = y;
        }
    }
  });
  // the lowest point across the middle half metre of each slice: what a bar 0.5 m wide would rest on
  const wide = iz => {
    let y = 9;
    for (let ix = -12; ix <= 12; ix++) y = Math.min(y, top[at(ix, iz)]);
    return y;
  };
  let y = 0;
  for (let iz = -NZ; iz <= NZ; iz++) y = Math.max(y, wide(iz));
  const on = [];
  for (let iz = -NZ; iz <= NZ; iz++) if (wide(iz) > y - 0.03) on.push(iz);
  const iz = Math.round((on[0] + on.at(-1)) / 2);
  let half = 0;
  for (let ix = 0; ix <= NX && Math.min(top[at(ix, iz)], top[at(-ix, iz)]) > y - 0.04; ix++) half = ix * DX;
  return { y: +y.toFixed(2), z: +(iz * DZ).toFixed(2), half: +half.toFixed(2) };
};
const still = h => {
  h.group.position.set(0, 0, 0);
  h.group.rotation.set(0, 0, 0);
  return h;
};

D.shot({ d: 0, s: 478 });
car.pickStarter('tsubame');
car.state.cash = 9e8;
car.state.fans = 1e6;
for (const e of K.EVENTS) if (e.chapter < 5 && !e.beside) car.state.done[e.id] = { medal: 'gold', best: 90 };
const t1 = performance.now();
C.enterMode();
D.frame(0.016, true);
const entered = `campaign entered in ${Math.round(performance.now() - t1)} ms: ${mem()}`;
await document.fonts.ready;
const M = D.menu(),
  row = k => document.querySelector(`[data-k="${k}"]`);

if ('PART' === 'roof') {
  const o = {};
  for (const id of ids) o[id] = roofOf(still(C.E.buildCar(id, {})).group);
  return JSON.stringify(o);
}

if ('PART' === 'memory') {
  out.push(ready0, entered);
  C.E.shop?.('garage');
  M.close();
  D.frame(0.016, true);
  out.push(`after the garage: ${mem()}`);
  const n = +'VISITS' || 10;
  for (let v = 1; v <= n; v++) {
    M.open('dealer');
    for (const id of every) {
      row('row-' + id)?.click();
      D.frame(0.016, true);
    }
    M.close();
    D.frame(0.016, true);
    if (v === 1 || v === n) out.push(`after ${v} visit${v > 1 ? 's' : ''} to the dealer, ${every.length} cars looked at: ${mem()}, ${D.scene.children.length} in the scene`);
  }
  return out.join('\n');
}

if ('PART' === 'stills') {
  const none = { traffic: [] };
  for (const id of ids) {
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 1 }, parts: {}, cam: 'orbit', dx: 0.9, zoom: 1.1 });
    await snap(id + '-stock');
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 2, wheels: 2, wing: 2, glow: 1 }, parts: { ...ALL, frame: 1 }, cam: 'orbit', dx: 3.9, zoom: 1.1 });
    await snap(id + '-fitted');
    D.shot({ ...none, d: 0, s: 478, car: id, fit: { paint: 3, wheels: 1, wing: 1 }, parts: {}, cam: 'cockpit' });
    await snap(id + '-seat');
    // as rivals see it: the light build, beside the player's own car
    const o = C.E.buildCar(id, { detail: 'rival' }),
      g = D.hero().group;
    C.E.setLayer(o.group, 1);
    D.scene.add(o.group);
    o.setLook({ paint: 5, wheels: 1, wing: 2 });
    o.setParts({ aero: 2, turbo: 3, brakes: 2 });
    D.shot({ ...none, d: 0, s: 478, car: 'royale', fit: { paint: 0 }, parts: {}, cam: 'orbit', dx: 0.6, zoom: 0.8 });
    o.group.position.copy(g.position);
    o.group.rotation.copy(g.rotation);
    o.group.translateX(-3.4);
    o.group.translateZ(-2.2);
    o.update({ dt: 0.016, t: 5 });
    await snap(id + '-rival');
    D.scene.remove(o.group);
  }
  return ids.length * 4 + ' stills';
}

return 'PART: check, stills, memory or roof';
