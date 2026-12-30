// A Mesher (js/kit.js) for places that are built while driving: the same calls and the same result, but the corners go straight into
// typed arrays that are used again and again. The plain lists of a Mesher are thrown away by the megabyte, and the browser stops the
// game to clear them up. Only what goes to the graphics card is made anew.
import { THREE, Mesher, Chunks } from './kit.js';

const FREE = []; // sets of arrays that nobody uses just now
const START = 6144; // corners a new set has room for
const make = n => ({
  n,
  p: new Float32Array(n * 3),
  q: new Float32Array(n * 3),
  u: new Float32Array(n * 2),
  c: new Float32Array(n * 3),
  f: new Float32Array(n * 4),
  i: new Uint32Array(n * 2),
});
const grow = (a, n) => {
  const b = new a.constructor(n);
  b.set(a);
  return b;
};
const WHOLE = [0, 0, 1, 1];

export class Mason extends Mesher {
  constructor() {
    super();
    const me = this;
    this.S = FREE.pop() || make(START);
    this.nv = 0;
    this.ni = 0;
    // what Mesher's own shapes ask for: how many numbers there are, and a list to push three corners at a time to
    this.p = {
      get length() {
        return me.nv * 3;
      },
    };
    this.i = {
      push(...l) {
        for (const k of l) me.add(k);
      },
      get length() {
        return me.ni;
      },
    };
    this.n = this.u = this.c = this.f = null;
  }
  add(k) {
    const { S } = this;
    if (this.ni === S.i.length) S.i = grow(S.i, S.i.length * 2);
    S.i[this.ni++] = k;
  }
  vert(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const { S, col, fx } = this,
      e = this.M.elements,
      k = this.nv++;
    if (k === S.n) {
      S.n *= 2;
      S.p = grow(S.p, S.n * 3);
      S.q = grow(S.q, S.n * 3);
      S.u = grow(S.u, S.n * 2);
      S.c = grow(S.c, S.n * 3);
      S.f = grow(S.f, S.n * 4);
    }
    const a = k * 3,
      b = k * 4;
    S.p[a] = e[0] * x + e[4] * y + e[8] * z + e[12];
    S.p[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    S.p[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    // (only turned, moved and scaled evenly: that needs no inverse)
    const p = e[0] * nx + e[4] * ny + e[8] * nz,
      q = e[1] * nx + e[5] * ny + e[9] * nz,
      r = e[2] * nx + e[6] * ny + e[10] * nz,
      l = Math.sqrt(p * p + q * q + r * r) || 1;
    S.q[a] = p / l;
    S.q[a + 1] = q / l;
    S.q[a + 2] = r / l;
    S.u[k * 2] = u;
    S.u[k * 2 + 1] = v;
    S.c[a] = col[0];
    S.c[a + 1] = col[1];
    S.c[a + 2] = col[2];
    S.f[b] = fx[0];
    S.f[b + 1] = fx[1];
    S.f[b + 2] = fx[2];
    S.f[b + 3] = fx[3];
    return k;
  }
  quad(a, b, c, d, uv = WHOLE) {
    const x1 = b[0] - a[0],
      y1 = b[1] - a[1],
      z1 = b[2] - a[2],
      x2 = d[0] - a[0],
      y2 = d[1] - a[1],
      z2 = d[2] - a[2],
      nx = y1 * z2 - z1 * y2,
      ny = z1 * x2 - x1 * z2,
      nz = x1 * y2 - y1 * x2,
      i = this.vert(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1]);
    this.vert(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[1]);
    this.vert(c[0], c[1], c[2], nx, ny, nz, uv[2], uv[3]);
    this.vert(d[0], d[1], d[2], nx, ny, nz, uv[0], uv[3]);
    this.add(i);
    this.add(i + 1);
    this.add(i + 2);
    this.add(i);
    this.add(i + 2);
    this.add(i + 3);
    return this;
  }
  get empty() {
    return !this.ni;
  }
  build() {
    const { S, nv, ni } = this,
      g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.BufferAttribute(a.slice(0, nv * n), n);
    g.setAttribute('position', F(S.p, 3));
    g.setAttribute('normal', F(S.q, 3));
    g.setAttribute('uv', F(S.u, 2));
    g.setAttribute('tint', F(S.c, 3));
    g.setAttribute('fx', F(S.f, 4));
    g.setIndex(new THREE.BufferAttribute(nv > 65535 ? S.i.slice(0, ni) : Uint16Array.from(S.i.subarray(0, ni)), 1));
    g.computeBoundingSphere();
    if (FREE.length < 24) FREE.push(S);
    this.S = this.p = this.i = null;
    this.ni = 0;
    return g;
  }
}
/** Chunks along the road made of these */
export class Yard extends Chunks {
  at(s) {
    const k = Math.floor(s / this.len);
    if (!this.map.has(k)) this.map.set(k, new Mason());
    return this.map.get(k);
  }
  /** Each as a mesh, one at a time; near: metres from which it is not drawn any more */
  *meshes(material, order, near) {
    for (const [k, m] of this.map) {
      if (m.empty) continue;
      const o = m.mesh(material);
      o.renderOrder = order;
      o.userData.at = (k + 0.5) * this.len;
      o.userData.near = near;
      yield o;
    }
    this.map.clear();
  }
}
/** The arrays kept for next time are let go: a few megabytes that nobody needs while no place is being built */
export const tidy = () => (FREE.length = 0);
