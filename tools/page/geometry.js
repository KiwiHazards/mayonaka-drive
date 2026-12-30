// PORT=8123 node tools/page.mjs OUT page/geometry.js ONLY=all
// Every mesh of every place of the big map (and of the four city worlds with the slip roads open, and the old pass) as one line of sums: positions,
// normals, colours, indices, the thinner lists, tables, textures, shaders, where it stands, the lamps. Whole, and with the room made
// for a slip road's covered bend. Written to OUT-meshes.png, which is a text file: run it on two builds and compare the two with cmp.
// ONLY: ids of js/places.js joined with "+", and city; or all. About 2 minutes.
const { THREE } = await import('/js/kit.js'),
  PL = await import('/js/places.js');
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
THREE.BufferAttribute.prototype.onUpload = function () {
  return this; // the page keeps its copy, to be read here
};
D.shot({ d: 1, s: 900 });
D.enter(4);
D.enter(3);
D.shot({ d: 1, s: 500 });
D.places.prime();
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.chapter = () => 5;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
C.roam();
C.traffic = () => {};
C.ramps.traffic = () => {};
const only = 'ONLY' === 'all' ? null : 'ONLY'.split('+'),
  lines = [],
  /** Two sums over the bits, and how many numbers */
  sum = a => {
    const whole = a.byteLength % 4 || a.byteOffset % 4,
      l = whole ? new Uint8Array(a.buffer, a.byteOffset, a.byteLength) : new Uint32Array(a.buffer, a.byteOffset, a.byteLength / 4);
    let h = 2166136261,
      g = 5381;
    for (let i = 0; i < l.length; i++) {
      h = Math.imul(h ^ l[i], 16777619);
      g = (Math.imul(g ^ (g >>> 13), 33) + l[i]) | 0;
    }
    return `${(h >>> 0).toString(36)}${(g >>> 0).toString(36)}:${a.length}`;
  },
  shape = g =>
    g
      ? [
          ...Object.entries(g.attributes).map(([k, a]) => `${k}=${sum(a.array || a.data.array)}`),
          `index=${g.index ? sum(g.index.array) : '-'}`,
          `range${g.drawRange.start},${g.drawRange.count}`,
          `ball${g.boundingSphere ? [g.boundingSphere.radius, ...g.boundingSphere.center.toArray()] : '-'}`,
          `box${g.boundingBox ? [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()] : '-'}`,
        ].join(' ')
      : '-',
  picture = t => {
    const m = t?.image;
    if (!m) return '-';
    if (m.data) return sum(m.data);
    return m.getContext ? 'canvas' + sum(m.getContext('2d').getImageData(0, 0, m.width, m.height).data) : '?';
  },
  look = m =>
    m
      ? `${m.transparent ? 't' : 's'}${sum(new TextEncoder().encode((m.vertexShader || '') + (m.fragmentShader || '')))} map${picture(m.uniforms?.uMap?.value)} table${picture(m.uniforms?.uPal?.value)}`
      : '',
  dump = (tag, root) => {
    let n = 0;
    root.updateMatrixWorld(true);
    root.traverse(o => {
      const u = o.userData;
      lines.push(
        `${tag} ${n++} ${o.type} order${o.renderOrder} at${u.at} near${u.near} stands${sum(new Float64Array(o.matrixWorld.elements))} ${shape(o.geometry)} ${(u.lod || []).map(shape).join(' | ')} ${look(o.material)} ${o.isInstancedMesh ? sum(o.instanceMatrix.array) : ''}`,
      );
    });
  };
for (const p of PL.FAR) {
  if (only && !only.includes(p.id)) continue;
  C.put(p.di, p.road.len / 2, -2.1, 5, p.roads[0]);
  C.body.place(p.road.len / 2, -2.1, 5, 0);
  D.pose(0.016);
  for (let i = 0; i < 60000 && !D.places.jobs[p.di]?.done; i++) D.places.tend(1 / 60);
  const w = D.world[p.di];
  lines.push(
    `${p.id} lamps ${w.lights.length} ${sum(new Float64Array(w.lights.flatMap(l => Object.values(l).filter(v => typeof v === 'number'))))}`,
  );
  dump(p.id, w.group);
  for (const [i, e] of (w.ends || []).entries())
    if (e.core) {
      e.core.on(true);
      dump(`${p.id} room${i}`, w.group);
      e.core.on(false);
    }
}
if (!only || only.includes('city'))
  for (const [di, road] of ['roppongi', 'shinjuku', 'bay', 'showa', 'pass'].entries()) {
    C.put(di, 900, -2.1, 5, road);
    C.body.place(900, -2.1, 5, 0);
    D.pose(0.016);
    for (let i = 0; i < 40; i++) {
      S.t += 1 / 60;
      C.update(1 / 60);
      D.places.tend(1 / 60);
    }
    dump(`city${di}`, D.world[di].group);
  }
await save('meshes', 'a,' + btoa(unescape(encodeURIComponent(lines.join('\n')))));
return `${lines.length} lines in OUT-meshes.png`;
