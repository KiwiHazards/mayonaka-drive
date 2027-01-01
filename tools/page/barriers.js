// PORT=8123 node tools/page.mjs OUT page/barriers.js WHERE=garage|down|ring|ramps|pass|far [DIS=1|2|3|7, or 13 for far] [OLD=1] : is anything you can see standing where you can drive?
// Straight feelers along and across the whole drivable width, 0.3 to 1.5 m over the road, against every solid triangle of the place.
const N = await import('/js/net.js'),
  P = await import('/js/garageroad.js'),
  { Path } = await import('/js/kit.js'),
  where = 'WHERE',
  out = [];
D.enter(0); // casual districts are built one by one
C.enterMode();
const HIGH = [0.3, 0.6, 0.9, 1.2, 1.5];
let bad = 0;
/** Triangles of a world by square of 6 m */
function hash(roots) {
  const cells = new Map(),
    big = [],
    T = [],
    G = 6,
    v = new (Object.getPrototypeOf(D.scene.position).constructor)();
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || !o.geometry.attributes.position) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.transparent || m.userData?.ghostly) return; // haze and beams of light
      const g = (o.userData.lod || [o.geometry]).at(-1) || o.geometry,
        p = g.attributes.position,
        ix = g.index,
        n = ix ? ix.count : p.count,
        P3 = new Float32Array(p.count * 3);
      if (!p.array?.length && !p.data?.array?.length) return out.push('no positions left in ' + (o.name || o.uuid));
      const copies = o.isInstancedMesh ? o.count : 1;
      for (let c = 0; c < copies; c++) {
        const mat = o.matrixWorld.clone();
        if (o.isInstancedMesh) {
          const im = mat.clone();
          o.getMatrixAt(c, im);
          mat.multiply(im);
        }
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(mat);
          P3[i * 3] = v.x;
          P3[i * 3 + 1] = v.y;
          P3[i * 3 + 2] = v.z;
        }
        for (let i = 0; i < n; i += 3) {
          const q = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k) * 3),
            t = [];
          for (const k of q) t.push(P3[k], P3[k + 1], P3[k + 2]);
          const x0 = Math.floor(Math.min(t[0], t[3], t[6]) / G),
            x1 = Math.floor(Math.max(t[0], t[3], t[6]) / G),
            z0 = Math.floor(Math.min(t[2], t[5], t[8]) / G),
            z1 = Math.floor(Math.max(t[2], t[5], t[8]) / G),
            id = T.push(t) - 1;
          if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) big.push(id);
          else
            for (let x = x0; x <= x1; x++)
              for (let z = z0; z <= z1; z++) {
                const key = x * 8192 + z;
                cells.has(key) ? cells.get(key).push(id) : cells.set(key, [id]);
              }
        }
      }
    });
  }
  return (a, b) => {
    // the first triangle between two points, or null
    const near = new Set(big);
    for (const [x, z] of [
      [a[0], a[2]],
      [b[0], b[2]],
      [a[0], b[2]],
      [b[0], a[2]],
    ])
      for (const id of cells.get(Math.floor(x / G) * 8192 + Math.floor(z / G)) || []) near.add(id);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (const id of near) {
      const t = T[id],
        e = [t[3] - t[0], t[4] - t[1], t[5] - t[2]],
        f = [t[6] - t[0], t[7] - t[1], t[8] - t[2]],
        h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]],
        k = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
      if (Math.abs(k) < 1e-9) continue;
      const s = [a[0] - t[0], a[1] - t[1], a[2] - t[2]],
        u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / k;
      if (u < 0 || u > 1) continue;
      const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]],
        w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / k;
      if (w < 0 || u + w > 1) continue;
      const r = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / k;
      if (r >= 0 && r <= 1) return t;
    }
    return null;
  };
}
/** left(s), right(s): how far the drivable part reaches */
function feel(name, hit, path, s0, s1, left, right, high = HIGH) {
  const found = [],
    at = (s, x, y) => path.pos(s, x, y).toArray();
  let n = 0;
  for (let s = s0; s < s1; s += 1) {
    for (const y of high) {
      const arch = y > 4 ? 1.2 : 0, // the corners of a tunnel are round
        l = left(s) - arch,
        r = right(s) - arch,
        C = Math.max(4, Math.ceil((l + r) / 0.5));
      let was = null;
      for (let i = 0; i <= C; i++) {
        const x = -l + ((l + r) * i) / C,
          p = at(s, x, y);
        for (const to of [at(Math.min(s1, s + 1), Math.max(arch - left(s + 1), Math.min(right(s + 1) - arch, x)), y), was])
          if (to) {
            n++;
            const t = hit(p, to);
            if (t) found.push([s, x, y, t]);
          }
        was = p;
      }
    }
  }
  bad += found.length;
  out.push(`${found.length ? 'FAIL' : 'ok  '} ${name}: ${n} feelers, ${found.length} blocked`);
  // together by place
  const by = {};
  for (const [s, x, y, t] of found) (by[Math.floor(s / 10) * 10] ||= []).push([s, x, y, t]);
  for (const [k, l] of Object.entries(by).slice(0, where === 'far' ? 60 : 14)) {
    const f = q => l.map(e => e[q]),
      m = (a, w) => Math[w](...a).toFixed(1);
    out.push(`    s ${m(f(0), 'min')}..${m(f(0), 'max')} lat ${m(f(1), 'min')}..${m(f(1), 'max')} high ${m(f(2), 'min')}..${m(f(2), 'max')} (${l.length}) first ${l[0][3].map(q => q.toFixed(1)).join(' ')}`);
  }
}
const IN = 0.12; // the skin of a wall is not in the way
if (where === 'garage') {
  D.enter(5, 'garage');
  // the stands of the drift nights too
  const { EVENTS } = await import('/js/career.js');
  C.career.pickStarter('tsubame');
  // from the middle of the street in at the open mouth, over the cut in the pavement
  const slant = s => P.WAY + P.SPLAY * Math.min(1, Math.max(0, (P.FACE - s) / (P.FACE - P.KERB)));
  feel('mouth', hash([D.world[5].group, D.world[3].group]), P.path, -7, 30, s => slant(s) - 0.2, s => slant(s) - 0.2);
  for (const id of [null, ...EVENTS.filter(e => e.road === 'garage').map(e => e.id)]) {
    if (id) C.start(id);
    const roots = [D.world[5].group, D.world[3].group];
    if (C.crowd.set) roots.push(C.crowd.set);
    feel(id || 'garage', hash(roots), P.path, P.PLACE.door, P.PLACE.roof[1], s => P.half(s, -1) - IN, s => P.half(s, 1) - IN);
  }
} else if (where === 'down') {
  const hit = hash([D.enter(5, 'garage'), D.world[3].group, D.world[5].group].filter(Boolean));
  for (const R of N.ROADS.filter(r => r.di === 3 && !r.ramp)) feel(R.id, hit, R.path, R.gated ? N.SWAP - 6 : 2, R.gated ? R.len - N.SWAP + 6 : R.len - 2, () => N.WALL - IN, () => N.WALL - IN);
} else if (where === 'ramps') {
  // the slip roads: the open parts among everything there, the covered bend among everything the district has there, and the lane beside the expressway
  const M = await import('/js/ramps.js');
  C.career.pickStarter('tsubame');
  D.enter(5, 'garage');
  for (const i of [1, 2, 3]) D.enter(i);
  C.roam();
  C.ramps.open(true);
  // the far end of the one to the Wangan line, built whole
  const far = N.RAMPS.filter(x => (x.far || x.out) && x.rh.di > 3).map(x => x.rh.di);
  for (const di of far) D.enter(di, N.ROADS.find(r => r.di === di && !r.ramp).id);
  C.ramps.open(false);
  C.ramps.open(true);
  // DIS=1 (or 2, 3, 7): one world alone, to run them side by side
  for (const i of [1, 2, 3, ...far].filter(i => !+'DIS' || i === +'DIS')) {
    const w = D.world[i];
    if (w.mid) w.mid.visible = false;
    for (const e of C.ramps.sets[i].ends) {
      const { X, R } = e,
        hs = s => M.half(X, s + R.u0, -1) - 0.18, // (a barrier in a bend is drawn in pieces of 3 m)
        // the lane beside the expressway is open to it, as far as its middle
        hd = s => (M.half(X, s + R.u0, 1) > 20 ? 4 : M.half(X, s + R.u0, 1) - IN);
      e.deep.visible = false;
      const all = hash([...w.group.children.filter(o => o !== w.mid), ...(i === 3 ? [D.world[5].group] : [])]);
      const [a, b] = X.cover.map(u => u - R.u0),
        // to just under the ceiling: a house standing in there hides the road long before you are at it
        tall = [...HIGH, 2.5, 3.5, 4.5];
      if (a > 4) feel(`${R.id} open`, all, R.path, 1, a + 4, hs, hd, tall);
      if (b < R.len - 4) feel(`${R.id} open`, all, R.path, b - 4, R.end === 'h' ? X.un - R.u0 - 2 : R.len - 1, hs, hd, tall);
      // as it is once you are in it. OLD=1 leaves the houses in, as they were before
      e.deep.visible = true;
      if ('OLD' !== '1') C.ramps.dig(C.ramps.sets[i], e);
      const within = hash([...w.group.children.filter(o => o !== w.mid), ...(i === 3 ? [D.world[5].group] : [])]);
      feel(`${R.id} under cover`, within, R.path, Math.max(1, a + 14), Math.min(R.len - 1, b - 14), hs, hd, tall);
      C.ramps.dig(C.ramps.sets[i], null);
      e.deep.visible = false;
      if (R.end === 'h') {
        const p = X.ringPath,
          s0 = Math.min(X.z0, X.n),
          s1 = Math.max(X.z0, X.n);
        feel(`${X.ring} beside ${X.id}`, all, p, s0 + (X.exit ? 1 : 3), s1 - (X.exit ? 3 : 0), s => M.edge(X, X.exit ? s : Math.max(s, X.n + 3), -99) - IN, () => N.WALL - IN);
      }
    }
  }
} else if (where === 'far') {
  // a whole road of the big map, DIS=its number: from wall to wall, whatever its width
  C.career.pickStarter('tsubame');
  C.roam();
  const { farOf } = await import('/js/places.js'),
    w = (D.enter(+'DIS'), D.world[+'DIS']),
    far = farOf(+'DIS'),
    L = far.path.len;
  for (let i = 0; i < 40000 && D.places.busy; i++) D.places.tend(1 / 60);
  C.put(+'DIS', 900, -2.1, 0);
  for (let i = 0; i < 40000 && D.places.busy; i++) D.places.tend(1 / 60);
  w.live.update(0, 0, { cam: C.E.rig?.cam || D.rig.cam }); // the blocks at its ends are there in an event only
  const seen = [];
  for (const o of w.group.children) {
    o.visible = true; // (what is far off is hidden, not gone)
    o.traverseVisible(q => q.isMesh && seen.push(q)); // without what is only seen from inside a covered bend
  }
  feel(N.ROADS.find(r => r.di === +'DIS').id, hash(seen.map(o => ({ updateMatrixWorld: () => o.updateWorldMatrix(true, false), traverse: f => f(o) }))), far.path, N.SWAP - 6, L - N.SWAP + 6, s => far.half(s, -1) - IN, s => far.half(s, 1) - IN, [...HIGH, 2]);
} else if (where === 'ring') {
  for (const i of [0, 1, 2]) {
    D.enter(i);
    const w = D.world[i];
    w.mid.visible = false;
    const seen = w.group.children.filter(o => o !== w.mid);
    feel(N.RING[i], hash(seen), w.path, N.SWAP - 6, w.path.len - N.SWAP + 6, () => N.WALL - IN, () => N.WALL - IN);
  }
} else {
  D.enter(4, 'pass');
  const Q = await import('/js/passroad.js');
  feel('pass', hash([D.world[4].group]), Q.path, 20, Q.path.len - 8, s => Q.half(s, -1) - IN, s => Q.half(s, 1) - IN);
}
out.push(bad ? `${bad} blocked` : 'nothing stands on the road');
return out.join('\n');
