// Less to draw for the same picture (campaign only, see render.js). Every district mesh gets two thinner index lists
// over its own vertices: small or thin unlit parts, which are under a pixel from far enough away, are left out.
// Anything that glows (windows, signs, lamps, neon) is always kept. A pass borrows a list and gives the mesh back after it.
import { THREE } from './kit.js';

/** Metres covered by one pixel from which each thinner list is used */
export const STEPS = [0.35, 1];
const DIRS = 8; // headings tried when measuring a part, so that a slanted rail is still seen to be thin
const COS = [],
  SIN = [];
for (let k = 0; k < DIRS; k++) {
  COS.push(Math.cos((k * Math.PI) / DIRS));
  SIN.push(Math.sin((k * Math.PI) / DIRS));
}
const meshes = [],
  hidden = [],
  swapped = [];

// room to work in, used again for every mesh: a place of the big map has hundreds, and what each one leaves has to be cleared up
let room = {};
const scratch = (name, Type, n) => {
  const a = room[name];
  return a?.length >= n ? a : (room[name] = new Type(Math.max(n, a ? a.length * 2 : 4096)));
};
/** That room is let go, when nothing is being built */
export const tidy = () => (room = {});

/** Vertices at one place count as one; triangles that share any of them are one part. Returns the part of every vertex.
 *  up: where to write it (at least n long), if the answer need not be kept */
export function parts(P, I, n, up = new Int32Array(n)) {
  const find = i => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  let size = 1;
  while (size < n * 2) size *= 2;
  const table = scratch('table', Int32Array, size).fill(-1, 0, size);
  for (let i = 0; i < n; i++) {
    const x = Math.round(P[i * 3] * 500),
      y = Math.round(P[i * 3 + 1] * 500),
      z = Math.round(P[i * 3 + 2] * 500);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1);
    for (;;) {
      const j = table[h];
      if (j < 0) {
        table[h] = up[i] = i;
        break;
      }
      if (Math.round(P[j * 3] * 500) === x && Math.round(P[j * 3 + 1] * 500) === y && Math.round(P[j * 3 + 2] * 500) === z) {
        up[i] = j;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  for (let t = 0; t < I.length; t += 3) {
    const a = find(I[t]);
    up[find(I[t + 1])] = a;
    up[find(I[t + 2])] = a;
  }
  for (let i = 0; i < n; i++) up[i] = find(i);
  return up;
}

/** Longest and middle measure of every part, written at its root vertex */
function measure(P, part, n) {
  const id = scratch('id', Int32Array, n).fill(-1, 0, n);
  let count = 0;
  for (let i = 0; i < n; i++) if (part[i] === i) id[i] = count++;
  const W = 2 + DIRS * 2,
    box = scratch('box', Float64Array, count * W);
  for (let i = 0; i < count; i++) for (let k = 0; k < W; k += 2) ((box[i * W + k] = Infinity), (box[i * W + k + 1] = -Infinity));
  for (let i = 0; i < n; i++) {
    const o = id[part[i]] * W,
      x = P[i * 3],
      y = P[i * 3 + 1],
      z = P[i * 3 + 2];
    if (y < box[o]) box[o] = y;
    if (y > box[o + 1]) box[o + 1] = y;
    for (let k = 0; k < DIRS; k++) {
      const v = x * COS[k] + z * SIN[k],
        q = o + 2 + k * 2;
      if (v < box[q]) box[q] = v;
      if (v > box[q + 1]) box[q + 1] = v;
    }
  }
  const long = scratch('long', Float32Array, n), // (only a part's root has a number in them)
    mid = scratch('mid', Float32Array, n);
  for (let i = 0; i < n; i++) {
    if (part[i] !== i) continue;
    const o = id[i] * W;
    let w = 0,
      d = 0,
      best = Infinity;
    for (let k = 0; k < DIRS; k++) {
      const a = box[o + 2 + k * 2 + 1] - box[o + 2 + k * 2],
        q = (k + DIRS / 2) % DIRS,
        b = box[o + 2 + q * 2 + 1] - box[o + 2 + q * 2];
      if (a * b < best) ((best = a * b), (w = a), (d = b));
    }
    const h = box[o + 1] - box[o];
    long[i] = Math.max(w, d, h);
    mid[i] = w + d + h - long[i] - Math.min(w, d, h);
  }
  return { long, mid };
}

/** A geometry drawing only the triangles in `list`, over the same vertices as `g`. `list` is copied */
function share(g, list) {
  const s = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a);
  const I = new g.index.array.constructor(list);
  s.setIndex(new THREE.BufferAttribute(I, 1));
  const box = new THREE.Box3(),
    P = g.attributes.position,
    v = new THREE.Vector3();
  for (const i of I) box.expandByPoint(v.fromBufferAttribute(P, i));
  s.boundingBox = box;
  s.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return s;
}

function thin(g) {
  const P = g.attributes.position.array,
    F = g.attributes.fx.array,
    I = g.index.array,
    n = g.attributes.position.count,
    part = parts(P, I, n, scratch('part', Int32Array, n)),
    { long, mid } = measure(P, part, n),
    out = [g];
  const list = scratch('list', Uint32Array, I.length);
  for (const f of STEPS) {
    let k = 0;
    for (let t = 0; t < I.length; t += 3) {
      const i = I[t],
        r = part[i];
      // mode 0 with little or no glow of its own: it only shows what lamps throw on it
      const unlit = Math.round(F[i * 4 + 2]) === 0 && F[i * 4] < 0.35;
      if (!(unlit && (mid[r] < f * 0.5 || long[r] < f * 1.5))) {
        list[k++] = i;
        list[k++] = I[t + 1];
        list[k++] = I[t + 2];
      }
    }
    const last = out[out.length - 1];
    out.push(k === last.index.count ? last : share(g, list.subarray(0, k)));
  }
  return out;
}

/** Call once a district is built, before it is first drawn (its vertex data is read here). */
export function tag(root, part = root) {
  // three.js names every geometry from Math.random: keep that sequence as it was, so that seeded runs do not move
  const theirs = Math.random;
  let s = 1;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  part.traverse(o => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !o.material.uniforms?.uPaint || o.material.transparent || o.material.userData.whole) return;
    if (!g.index || !g.attributes.fx || g.attributes.position.count < 24) return;
    const levels = thin(g);
    if (levels[2] === g) return;
    g.boundingBox || g.computeBoundingBox();
    o.userData.lod = levels;
    meshes.push({ o, root, levels, box: g.boundingBox });
  });
  Math.random = theirs;
}

/** A place is taken down again: forget its meshes. Its thinner lists are in each mesh's userData.lod, for whoever frees them. */
export function untag(root) {
  for (let i = meshes.length - 1; i >= 0; i--) if (meshes[i].root === root) meshes.splice(i, 1);
}

/** Give every mesh the list that suits one view: eye position, pixels per radian, and the least level wanted. */
export function borrow(eye, ppr, least = 0) {
  for (const m of meshes) {
    if (!m.root.visible || !m.o.visible) continue;
    const metres = m.box.distanceToPoint(eye) / ppr,
      level = Math.max(least, metres >= STEPS[1] ? 2 : metres >= STEPS[0] ? 1 : 0),
      g = m.levels[level];
    if (!level || g === m.levels[0]) continue;
    if (g.index.count) {
      m.o.geometry = g;
      swapped.push(m);
    } else {
      m.o.visible = false;
      hidden.push(m);
    }
  }
}
export function give() {
  for (const m of swapped) m.o.geometry = m.levels[0];
  for (const m of hidden) m.o.visible = true;
  swapped.length = hidden.length = 0;
}
