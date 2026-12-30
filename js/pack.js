// District geometry in less memory.
// release(): once the graphics card has its copy, the page drops its own of everything but positions and indices, which
// are still read. Nothing is drawn differently. Only from the first start of the campaign on (letGo): casual mode keeps them.
// pack(): colour and material settings (tint and fx, 28 bytes a vertex) repeat, a few thousand combinations to a place.
// They go into a small float texture, bit for bit, and each vertex keeps its number in it (4 bytes). Only for what casual
// mode never builds: drawing through a second material moved single pixels there, although every value is the same.
import { THREE } from './kit.js';

const WIDE = 2048; // texels in a row of the table, two to an entry

const twins = new Map();
/** A second material for packed meshes, sharing every setting. It is sorted as the first one is (see `order`). */
function twin(mat) {
  let t = twins.get(mat);
  if (t) return t;
  t = new THREE.ShaderMaterial({
    vertexShader: mat.vertexShader,
    fragmentShader: mat.fragmentShader,
    side: mat.side,
    defines: { ...mat.defines, PACKED: 1 },
    uniforms: { ...mat.uniforms, uPal: { value: null } },
  });
  t.userData.order = mat.id;
  twins.set(mat, t);
  return t;
}
/** three.js's own order for solid things, except that a twin stands where its original stands: what lies at exactly
 * the same depth is then settled as before. */
export function order(a, b) {
  return (
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    (a.material.userData.order ?? a.material.id) - (b.material.userData.order ?? b.material.id) ||
    a.z - b.z ||
    a.id - b.id
  );
}

/** A place is taken down again: its material's twin, no longer kept here, or undefined */
export function forget(mat) {
  const t = twins.get(mat);
  twins.delete(mat);
  return t;
}

let gone = false;
const waiting = []; // on the card already, but kept until the campaign starts
function drop() {
  if (gone) this.array = new this.array.constructor(0);
  else waiting.push(this);
}
/** The campaign starts: drop what is on the card, and from now on everything as it gets there.
 * With the arrays gone, a lost graphics context cannot be refilled: start the page again (progress is saved). */
export function letGo() {
  if (gone) return;
  gone = true;
  for (const a of new Set(waiting)) drop.call(a);
  waiting.length = 0;
  document.getElementById('view').addEventListener('webglcontextrestored', () => location.reload());
}
/** Call once a place is built (after lod.tag and pack, which read what goes) and before it is first drawn. */
export function release(root) {
  root.traverse(o => {
    for (const g of o.userData.lod || [o.geometry])
      for (const [name, a] of Object.entries(g?.attributes || {}))
        if (name !== 'position' && !a.isInterleavedBufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(drop);
  });
}

/** Are the `size` numbers from k on the same as the `size` before them? (0 and -0 are not: every bit counts) */
const same = (A, k, size) => {
  for (let i = k; i < k + size; i++) if (!Object.is(A[i], A[i - size])) return false;
  return true;
};
/** The combinations found so far, numbered as they come: seven numbers each, looked up by their bits */
class Table {
  constructor() {
    this.n = 0;
    this.list = new Float32Array(8 * 512); // seven and a blank
    this.bits = new Uint32Array(this.list.buffer);
    this.slots = new Int32Array(2048).fill(-1);
  }
  spot(b, k) {
    const mask = this.slots.length - 1;
    let h = 0;
    for (let i = 0; i < 7; i++) h = Math.imul(h ^ b[k + i], 0x9e3779b1) ^ (h >>> 15);
    return (h ^ (h >>> 13)) & mask;
  }
  /** The number of the seven in b, a new one if they were not there */
  number(b) {
    let h = this.spot(b, 0);
    const mask = this.slots.length - 1;
    for (; ; h = (h + 1) & mask) {
      const k = this.slots[h];
      if (k < 0) break;
      const o = k * 8,
        q = this.bits;
      if (
        q[o] === b[0] &&
        q[o + 1] === b[1] &&
        q[o + 2] === b[2] &&
        q[o + 3] === b[3] &&
        q[o + 4] === b[4] &&
        q[o + 5] === b[5] &&
        q[o + 6] === b[6]
      )
        return k;
    }
    const k = this.n++;
    if (this.n * 8 > this.list.length) {
      const l = new Float32Array(this.list.length * 2);
      this.bits = new Uint32Array(l.buffer);
      this.bits.set(new Uint32Array(this.list.buffer));
      this.list = l;
    }
    this.bits.set(b, k * 8);
    this.slots[h] = k;
    if (this.n * 2 > this.slots.length) {
      this.slots = new Int32Array(this.slots.length * 2).fill(-1);
      const m = this.slots.length - 1;
      for (let i = 0; i < this.n; i++) {
        let q = this.spot(this.bits, i * 8);
        while (this.slots[q] >= 0) q = (q + 1) & m;
        this.slots[q] = i;
      }
    }
    return k;
  }
}
/** The table's entries for one geometry, adding the new ones. Null if it has grown past what 16 bits can number. */
function index(g, table) {
  const T = g.attributes.tint.array,
    F = g.attributes.fx.array,
    n = g.attributes.position.count,
    out = new Uint16Array(n * 2),
    v = new Float32Array(7),
    bits = new Uint32Array(v.buffer);
  for (let i = 0; i < n; i++) {
    // the corners of one shape are alike: no need to look up the same thing again
    if (i && same(T, i * 3, 3) && same(F, i * 4, 4)) {
      out[i * 2] = out[i * 2 - 2];
      continue;
    }
    v[0] = T[i * 3];
    v[1] = T[i * 3 + 1];
    v[2] = T[i * 3 + 2];
    v[3] = F[i * 4];
    v[4] = F[i * 4 + 1];
    v[5] = F[i * 4 + 2];
    v[6] = F[i * 4 + 3];
    const k = table.number(bits);
    if (k > 65535) return null;
    out[i * 2] = k;
  }
  return out;
}

/** Call once a district is built (after lod.tag, which reads what is packed here) and before it is first drawn. */
export function pack(root) {
  for (const _ of packing(root));
}
/** The same one mesh at a time, for a place that is built while driving */
export function* packing(root) {
  // three.js names materials and textures from Math.random: keep that sequence as it was, so that seeded runs do not move
  let theirs = Math.random,
    seed = 1;
  const ours = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  Math.random = ours;
  const uses = new Map(); // geometry to the meshes that draw it
  root.traverse(o => o.geometry && (uses.get(o.geometry) || uses.set(o.geometry, []).get(o.geometry)).push(o));
  const tables = new Map();
  for (const [g, meshes] of uses) {
    const mat = meshes[0].material;
    // the world material only: glow, road and water read their vertices in their own ways
    if (!mat.uniforms?.uPaint || mat.transparent || !g.attributes.tint || !g.attributes.fx) continue;
    if (meshes.some(o => !o.isMesh || o.isInstancedMesh || o.material !== mat)) continue;
    const t = twin(mat);
    let table = tables.get(t);
    if (!table) tables.set(t, (table = new Table()));
    const ids = index(g, table);
    if (!ids) continue;
    const pal = new THREE.BufferAttribute(ids, 2);
    for (const o of meshes) {
      // the thinner copies of lod.js share the vertex attributes: they change with the geometry
      for (const x of o.userData.lod || [o.geometry]) {
        x.deleteAttribute('tint');
        x.deleteAttribute('fx');
        x.setAttribute('pal', pal);
      }
      o.material = t;
    }
    Math.random = theirs;
    yield;
    theirs = Math.random;
    Math.random = ours;
  }
  for (const [t, table] of tables) {
    const rows = Math.ceil((table.n * 2) / WIDE) || 1,
      data = new Float32Array(WIDE * rows * 4);
    data.set(table.list.subarray(0, table.n * 8));
    const tex = new THREE.DataTexture(data, WIDE, rows, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    t.uniforms.uPal.value = tex;
  }
  Math.random = theirs;
}
