// Roppongi, 1980s: neon canyon, the elevated Shuto expressway at the crossing, and Tokyo Tower at the end of the street.
// Local frame used nearly everywhere: path.faceRoad(s, side * 12.4, .16) = the foot of a facade. +z looks at the road, -z goes into the building, +x is the viewer's right.
import { THREE, Mesher, Chunks, Atlas, nightMaterial, V3, rng, pick, lin, clamp, lerp } from '../kit.js';
import { doors, perches, lanes, courts, hush } from '../finds.js';

const Q = Math.PI / 2,
  TAU = Math.PI * 2,
  F0 = 12.4,
  Y0 = 0.16,
  XS = 760,
  START = 448;
const NEON = {
  red: '#ff3438',
  amber: '#ff9a2c',
  gold: '#ffc050',
  pink: '#ff4f96',
  teal: '#2ee6cc',
  cyan: '#52c4ff',
  blue: '#4574ff',
  green: '#4cf08a',
  violet: '#a868ff',
  white: '#ffeed0',
};

// ---------- mesher helpers ----------
/** Same results as Mesher.vert/quad, several times faster (no temporary vectors): this district is mostly quads. */
const UV1 = [0, 0, 1, 1];
function quick(m) {
  if (m.fast) return m;
  m.fast = true;
  m.vert = function (x, y, z, nx, ny, nz, u = 0, v = 0) {
    const e = this.M.elements,
      c = this.col,
      f = this.fx,
      a = e[0] * nx + e[4] * ny + e[8] * nz,
      b = e[1] * nx + e[5] * ny + e[9] * nz,
      d = e[2] * nx + e[6] * ny + e[10] * nz,
      l = 1 / (Math.sqrt(a * a + b * b + d * d) || 1);
    this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    this.n.push(a * l, b * l, d * l);
    this.u.push(u, v);
    this.c.push(c[0], c[1], c[2]);
    this.f.push(f[0], f[1], f[2], f[3]);
    return this.p.length / 3 - 1;
  };
  m.quad = function (a, b, c, d, uv = UV1) {
    const x1 = b[0] - a[0],
      y1 = b[1] - a[1],
      z1 = b[2] - a[2],
      x2 = d[0] - a[0],
      y2 = d[1] - a[1],
      z2 = d[2] - a[2],
      nx = y1 * z2 - z1 * y2,
      ny = z1 * x2 - x1 * z2,
      nz = x1 * y2 - y1 * x2;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, uv[0], uv[1]);
    this.vert(b[0], b[1], b[2], nx, ny, nz, uv[2], uv[1]);
    this.vert(c[0], c[1], c[2], nx, ny, nz, uv[2], uv[3]);
    this.vert(d[0], d[1], d[2], nx, ny, nz, uv[0], uv[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  };
  const box = Mesher.prototype.box;
  m.ds = 'd';
  m.box = function (x, y, z, w, h, d, skip = this.ds) {
    return box.call(this, x, y, z, w, h, d, skip);
  }; // ds: faces nobody can see here
  // sticks without end caps, and no more sides on a cylinder than its size on screen deserves
  m.bar = function (a, b, w) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1e-4) return this;
    dx /= l;
    dy /= l;
    dz /= l;
    let ux, uy, uz;
    if (Math.abs(dy) > 0.9) {
      const k = 1 / Math.hypot(dy, dz);
      ux = 0;
      uy = dz * k;
      uz = -dy * k;
    } else {
      const k = 1 / Math.hypot(dx, dz);
      ux = -dz * k;
      uy = 0;
      uz = dx * k;
    }
    const vx = dy * uz - dz * uy,
      vy = dz * ux - dx * uz,
      vz = dx * uy - dy * ux,
      h = w / 2,
      P = (p, i, j) => [p[0] + (ux * i + vx * j) * h, p[1] + (uy * i + vy * j) * h, p[2] + (uz * i + vz * j) * h];
    for (const [i, j, k, q] of STICK) this.quad(P(a, i, j), P(a, k, q), P(b, k, q), P(b, i, j));
    return this;
  };
  const cyl = Mesher.prototype.cyl;
  m.cyl = function (x, y, z, r0, r1, h, seg = 8, caps = true) {
    const R = Math.max(r0, r1);
    return cyl.call(this, x, y, z, r0, r1, h, Math.min(seg, R < 0.07 ? 4 : R < 0.15 ? 5 : R < 0.3 ? 7 : 12), caps);
  };
  return m;
}
const STICK = [
  [-1, -1, 1, -1],
  [1, -1, 1, 1],
  [1, 1, -1, 1],
  [-1, 1, -1, -1],
];
/** Quad whose bottom and top edges differ in colour and glow: baked light. lo/hi = [colour, emit] */
function grad(m, a, b, c, d, lo, hi, gloss = 0) {
  const c0 = typeof lo[0] === 'string' ? lin(lo[0]) : lo[0],
    c1 = typeof hi[0] === 'string' ? lin(hi[0]) : hi[0],
    i = m.p.length / 3;
  m.col = c0;
  m.fx = [lo[1], gloss, 0, 0];
  m.quad(a, b, c, d);
  const s = i * 3,
    f = i * 4;
  for (const k of [2, 3]) {
    m.c[s + k * 3] = c1[0];
    m.c[s + k * 3 + 1] = c1[1];
    m.c[s + k * 3 + 2] = c1[2];
    m.f[f + k * 4] = hi[1];
  }
  return m;
}
/** Turned shape: prof = [[y, radius], ...] upwards; sz squashes it front to back */
function lathe(m, x, y, z, prof, seg = 7, sz = 1, sx = 1) {
  const o = m.p.length / 3,
    n = prof.length,
    S = seg + 1;
  for (let r = 0; r < n; r++) {
    const p = prof[r],
      a = prof[Math.max(0, r - 1)],
      b = prof[Math.min(n - 1, r + 1)],
      sl = (a[1] - b[1]) / Math.max(0.001, b[0] - a[0]);
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * TAU,
        c = Math.cos(t),
        q = Math.sin(t);
      m.vert(x + c * p[1] * sx, y + p[0], z + q * p[1] * sz, c / sx, sl, q / sz, i / seg, r / (n - 1));
    }
  }
  for (let r = 0; r + 1 < n; r++)
    for (let i = 0; i < seg; i++) {
      const a = o + r * S + i,
        b = a + S;
      m.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  return m;
}
/** Glass tube along points in the local XY plane. dir 1 or -1: a half tube lying on a wall, seen from +z or -z; 0: closed, seen from anywhere */
function tube2(m, pts, r = 0.035, closed = false, dir = 1) {
  const n = pts.length,
    o = m.p.length / 3,
    B = dir ? 0 : 1;
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      a = pts[i - 1] || (closed ? pts[n - 1] : p),
      b = pts[i + 1] || (closed ? pts[0] : p),
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1,
      nx = -dy / l,
      ny = dx / l,
      z = p[2] || 0,
      D = dir || 1;
    m.vert(p[0] + nx * r, p[1] + ny * r, z - B * r * 0.5, nx, ny, 0);
    m.vert(p[0], p[1], z + r * D, 0, 0, D);
    m.vert(p[0] - nx * r, p[1] - ny * r, z - B * r * 0.5, -nx, -ny, 0);
  }
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < 2 + B; k++) {
      const a = o + i * 3 + k,
        b = o + i * 3 + ((k + 1) % 3),
        j = (i + 1) % n,
        c = o + j * 3 + ((k + 1) % 3),
        d = o + j * 3 + k;
      dir < 0 ? m.i.push(a, c, b, a, d, c) : m.i.push(a, b, c, a, c, d);
    }
  return m;
}
/** Sagging cable between two world points */
function cable(m, A, B, sag = 0.5, r = 0.03, n = 4) {
  m.M.identity();
  const o = m.p.length / 3,
    dx = B.x - A.x,
    dz = B.z - A.z,
    l = Math.hypot(dx, dz) || 1,
    sx = -dz / l,
    sz = dx / l;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      y = lerp(A.y, B.y, t) - sag * 4 * t * (1 - t),
      x = A.x + dx * t,
      z = A.z + dz * t;
    m.vert(x, y + r, z, 0, 1, 0);
    m.vert(x + sx * r, y - r * 0.6, z + sz * r, sx, -0.4, sz);
    m.vert(x - sx * r, y - r * 0.6, z - sz * r, -sx, -0.4, -sz);
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const a = o + i * 3 + k,
        b = o + i * 3 + ((k + 1) % 3);
      m.i.push(a, a + 3, b, b, a + 3, b + 3);
    }
  return m;
}
/** Soft additive light: gradient card (bright at the bottom edge a-b) and radial halo */
const wash = (g, a, b, c, d, color, k) => g.set(color, k).quad(a, b, c, d, [0, 1, 1, 0]);
const halo = (g, x, y, z, w, h, color, k) =>
  g.set(color, k, 0, 1).quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]);
const pool = (g, x, y, z, w, d, color, k) =>
  g.set(color, k, 0, 1).quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]);

// ---------- neon drawing ----------
const arc = (x, y, rx, ry, a0, a1, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
const ring = (x, y, r, n = 8) => {
  const p = arc(x, y, r, r, 0, 360, n);
  p.pop();
  p.closed = true;
  return p;
};
const outline = spine => {
  const L = [],
    Rr = [];
  spine.forEach(([x, y, w], i) => {
    const a = spine[Math.max(0, i - 1)],
      b = spine[Math.min(spine.length - 1, i + 1)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy);
    L.push([x - (dy / l) * w, y + (dx / l) * w]);
    Rr.unshift([x + (dy / l) * w, y - (dx / l) * w]);
  });
  const p = [...L, ...Rr];
  p.closed = true;
  return p;
};
const shut = p => ((p.closed = true), p);
const BASS = [
  [0.0, 0.08],
  [0.02, 0.19],
  [0.12, 0.255],
  [0.25, 0.225],
  [0.34, 0.15],
  [0.41, 0.145],
  [0.5, 0.195],
  [0.585, 0.17],
  [0.64, 0.06],
  [0.66, 0.022],
  [1.2, 0.018],
  [1.25, 0.045],
  [1.3, 0.03],
];
const ICON = {
  // each about one unit tall, standing on y = 0
  cocktail: [
    shut([
      [-0.42, 1],
      [0.42, 1],
      [0, 0.5],
    ]),
    [
      [0, 0.5],
      [0, 0.05],
    ],
    [
      [-0.24, 0.03],
      [0.24, 0.03],
    ],
    ring(0.13, 0.82, 0.07, 6),
    [
      [0.02, 0.68],
      [0.32, 1.2],
    ],
    [
      [-0.29, 0.86],
      [0.05, 0.86],
    ],
  ],
  sax: [
    outline([
      [-0.36, 0.9, 0.015],
      [-0.24, 0.99, 0.018],
      [-0.1, 0.99, 0.022],
      [-0.03, 0.9, 0.03],
      [0.0, 0.7, 0.04],
      [0.03, 0.45, 0.055],
      [0.07, 0.24, 0.07],
      [0.17, 0.11, 0.085],
      [0.3, 0.12, 0.09],
      [0.38, 0.26, 0.095],
      [0.42, 0.43, 0.12],
      [0.48, 0.58, 0.19],
    ]),
    ring(0.0, 0.62, 0.03, 5),
    ring(0.02, 0.5, 0.03, 5),
    ring(0.05, 0.37, 0.035, 5),
  ],
  bass: [
    shut([...BASS.map(([y, w]) => [w, y]), ...[...BASS].reverse().map(([y, w]) => [-w, y])]),
    [
      [0, 0.16],
      [0, 1.18],
    ],
    arc(0.1, 0.33, 0.04, 0.09, 120, -60, 4),
    arc(-0.1, 0.33, 0.04, 0.09, 60, 240, 4),
  ],
  notes: [
    ring(-0.24, 0.14, 0.12, 7),
    ring(0.28, 0.22, 0.12, 7),
    [
      [-0.12, 0.16],
      [-0.12, 0.86],
      [0.4, 0.98],
      [0.4, 0.24],
    ],
    [
      [-0.12, 0.74],
      [0.4, 0.86],
    ],
  ],
  note: [
    ring(-0.08, 0.14, 0.13, 7),
    [
      [0.05, 0.16],
      [0.05, 0.98],
      [0.2, 0.8],
      [0.28, 0.58],
      [0.2, 0.46],
    ],
  ],
  moon: [shut([...arc(0, 0.5, 0.48, 0.48, 60, 300, 12), ...arc(0.16, 0.5, 0.36, 0.4, 285, 75, 9)]), ring(0.3, 0.56, 0.05, 4)],
  star: [
    shut(
      Array.from({ length: 10 }, (_, i) => {
        const a = Q + (i * Math.PI) / 5,
          r = i % 2 ? 0.2 : 0.5;
        return [Math.cos(a) * r, 0.5 + Math.sin(a) * r];
      }),
    ),
  ],
  heart: [
    shut([
      [0, 0.06],
      [-0.42, 0.52],
      [-0.44, 0.76],
      [-0.28, 0.92],
      [-0.1, 0.9],
      [0, 0.74],
      [0.1, 0.9],
      [0.28, 0.92],
      [0.44, 0.76],
      [0.42, 0.52],
    ]),
  ],
  arrow: [
    shut([
      [-0.5, 0.62],
      [0.1, 0.62],
      [0.1, 0.84],
      [0.5, 0.5],
      [0.1, 0.16],
      [0.1, 0.38],
      [-0.5, 0.38],
    ]),
  ],
  cup: [
    shut([
      [-0.36, 0.56],
      [0.3, 0.56],
      [0.22, 0.14],
      [-0.26, 0.14],
    ]),
    arc(0.3, 0.4, 0.15, 0.13, 80, -80, 5),
    [
      [-0.44, 0.05],
      [0.42, 0.05],
    ],
    [
      [-0.16, 0.66],
      [-0.1, 0.78],
      [-0.18, 0.9],
      [-0.12, 1.02],
    ],
    [
      [0.08, 0.66],
      [0.14, 0.78],
      [0.06, 0.9],
      [0.12, 1.02],
    ],
  ],
  disc: [ring(0, 0.5, 0.48, 14), ring(0, 0.5, 0.33, 11), ring(0, 0.5, 0.14, 8)],
  heel: [
    shut([
      [-0.46, 0.1],
      [-0.2, 0.08],
      [0.12, 0.34],
      [0.3, 0.5],
      [0.36, 0.06],
      [0.42, 0.06],
      [0.46, 0.6],
      [0.3, 0.74],
      [0.1, 0.56],
      [-0.2, 0.24],
      [-0.46, 0.2],
    ]),
  ],
  cat: [
    shut([
      [-0.3, 0],
      [-0.34, 0.3],
      [-0.18, 0.52],
      [-0.24, 0.66],
      [-0.24, 0.94],
      [-0.1, 0.8],
      [0.08, 0.8],
      [0.22, 0.94],
      [0.22, 0.66],
      [0.14, 0.5],
      [0.28, 0.26],
      [0.26, 0],
    ]),
    arc(0.26, 0.12, 0.22, 0.26, -80, 110, 6),
  ],
  palm: [
    [
      [0.0, 0],
      [0.06, 0.3],
      [0.04, 0.62],
    ],
    arc(-0.2, 0.5, 0.25, 0.24, 25, 170, 5),
    arc(0.3, 0.5, 0.26, 0.24, 155, 10, 5),
    arc(-0.1, 0.62, 0.18, 0.3, 10, 110, 4),
    arc(0.2, 0.62, 0.18, 0.3, 170, 70, 4),
  ],
  fish: [
    shut([
      [-0.5, 0.5],
      [-0.3, 0.72],
      [0.05, 0.76],
      [0.28, 0.56],
      [0.5, 0.78],
      [0.46, 0.5],
      [0.5, 0.24],
      [0.28, 0.44],
      [0.05, 0.24],
      [-0.3, 0.28],
    ]),
    ring(-0.28, 0.54, 0.035, 4),
    arc(-0.14, 0.5, 0.08, 0.18, 70, -70, 4),
  ],
  bowl: [
    shut([
      [-0.46, 0.5],
      [0.46, 0.5],
      [0.3, 0.14],
      [0.16, 0.06],
      [-0.16, 0.06],
      [-0.3, 0.14],
    ]),
    [
      [-0.05, 0.52],
      [0.42, 1.02],
    ],
    [
      [0.08, 0.52],
      [0.5, 0.94],
    ],
    arc(-0.22, 0.5, 0.16, 0.14, 180, 0, 4),
  ],
};
const GLYPH = {
  A: ['0,0 2,6 4,0', '.7,2 3.3,2'],
  B: ['0,0 0,6 2.6,6 3.6,5.2 3.6,3.9 2.6,3.2 0,3.2', '2.6,3.2 4,2.4 4,.9 2.8,0 0,0'],
  C: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1'],
  D: ['0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0'],
  E: ['4,6 0,6 0,0 4,0', '0,3.1 3,3.1'],
  G: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.8 2.2,2.8'],
  H: ['0,0 0,6', '4,0 4,6', '0,3 4,3'],
  I: ['2,0 2,6'],
  J: ['3.4,6 3.4,1 2.4,0 1,0 0,1'],
  K: ['0,0 0,6', '4,6 0,2.6', '1.4,3.8 4,0'],
  L: ['0,6 0,0 3.8,0'],
  M: ['0,0 0,6 2,2.6 4,6 4,0'],
  N: ['0,0 0,6 4,0 4,6'],
  O: ['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0'],
  P: ['0,0 0,6 2.8,6 4,5 4,3.8 2.8,2.9 0,2.9'],
  R: ['0,0 0,6 2.8,6 4,5 4,3.8 2.8,2.9 0,2.9', '2,2.9 4,0'],
  S: ['4,5 3,6 1,6 0,5 0,3.9 1,3.1 3,2.9 4,2.1 4,1 3,0 1,0 0,1'],
  T: ['2,0 2,6', '0,6 4,6'],
  U: ['0,6 0,1 1,0 3,0 4,1 4,6'],
  V: ['0,6 2,0 4,6'],
  Y: ['0,6 2,3 4,6', '2,3 2,0'],
  Z: ['0,6 4,6 0,0 4,0'],
  '&': ['4,0 .8,4.4 .8,5.4 1.6,6 2.6,5.4 2.6,4.6 0,2 0,.8 1,0 2.4,0 4,2.4'],
};
function neon(m, name, x, y, z, s, color, { emit = 4.2, r = 0.035, mode = 0, seed = 0, dir = 1 } = {}) {
  m.set(color, emit, 0, mode, seed);
  for (const p of ICON[name])
    tube2(
      m,
      p.map(([a, b]) => [x + a * s, y + b * s, z]),
      r,
      !!p.closed,
      dir,
    );
  return m;
}
function neonText(m, str, x, y, z, h, color, { emit = 4.2, r = 0.035, mode = 0, seed = 0 } = {}) {
  m.set(color, emit, 0, mode, seed);
  const k = h / 6,
    adv = 5.6 * k;
  let q = x - (str.length * adv - 1.6 * k) / 2;
  for (const ch of str) {
    for (const st of GLYPH[ch] || [])
      tube2(
        m,
        st.split(' ').map(t => {
          const [a, b] = t.split(',').map(Number);
          return [q + a * k, y + b * k, z];
        }),
        r,
      );
    q += adv;
  }
  return m;
}

// ---------- people and props ----------
const SKIN = ['#e6b08c', '#d99e78', '#f0c09c'],
  HAIR = ['#17131b', '#2a1a16', '#0e0c14', '#3a2418'],
  COAT = ['#c9a06a', '#7a2f36', '#2c3a5a', '#5a5560', '#8a5a3c', '#d8cbb4', '#36503f', '#a84a3a', '#2a2430', '#b88a9a', '#40607a'];
/** Low-poly night walker, 1.75 m at h = 1, facing +z. sit: bar stool pose. Those indoors (e >= .3) are simpler. */
function person(m, x, y, z, ry, o = {}) {
  const {
      coat = '#5a4a52',
      legs = '#201c2a',
      hair = '#17131b',
      skin = '#e6b08c',
      e = 0.07,
      h = 1,
      long = 0,
      bag = 0,
      sit = 0,
      dress = 0,
      hat = 0,
      raise = 0,
      apron = null,
    } = o,
    E = e * 1.2,
    lo = e >= 0.3,
    S = 5;
  m.move(x, y, z, ry, 0, 0, h);
  if (sit) {
    m.set(legs, e)
      .bar([-0.1, 0.72, 0], [-0.11, 0.66, 0.4], 0.15)
      .bar([0.1, 0.72, 0], [0.11, 0.66, 0.4], 0.15)
      .bar([0, 0.7, 0.4], [0, 0.2, 0.42], 0.2);
    m.set(coat, E);
    lathe(
      m,
      0,
      0,
      0,
      lo
        ? [
            [0.62, 0.2],
            [1.3, 0.21],
            [1.46, 0.07],
          ]
        : [
            [0.62, 0.2],
            [0.95, 0.18],
            [1.3, 0.21],
            [1.46, 0.07],
          ],
      S,
      0.66,
    );
  } else {
    m.set(dress ? skin : legs, e)
      .bar([-0.1, 0.04, 0.03], [-0.09, 0.88, 0], 0.15)
      .bar([0.1, 0.04, -0.03], [0.09, 0.88, 0], 0.15);
    if (!lo) m.set('#120e16', e).box(-0.1, 0, 0.06, 0.11, 0.07, 0.24, 'fdlr').box(0.1, 0, 0.0, 0.11, 0.07, 0.24, 'fdlr');
    m.set(coat, E);
    lathe(
      m,
      0,
      0,
      0,
      dress
        ? [
            [0.62, 0.25],
            [0.98, 0.15],
            [1.3, 0.195],
            [1.46, 0.07],
          ]
        : lo
          ? [
              [0.5, 0.225],
              [0.9, 0.19],
              [1.32, 0.22],
              [1.47, 0.075],
            ]
          : [
              [0.5, 0.225],
              [0.9, 0.19],
              [1.32, 0.22],
              [1.47, 0.075],
            ],
      S,
      0.64,
    );
  }
  m.set(coat, e * 0.9)
    .bar([-0.215, 1.4, 0], raise ? [-0.34, 1.12, 0.2] : [-0.29, 0.84, 0.05], 0.11)
    .bar([0.215, 1.4, 0], raise ? [0.3, 1.2, 0.3] : [0.29, 0.84, 0.05], 0.11);
  if (raise) m.bar([0.3, 1.22, 0.3], [0.16, 1.44, 0.42], 0.08);
  m.set(skin, e * 1.3);
  lathe(
    m,
    0,
    0,
    0.012,
    lo
      ? [
          [1.44, 0.06],
          [1.6, 0.105],
          [1.74, 0.07],
        ]
      : [
          [1.43, 0.055],
          [1.6, 0.108],
          [1.75, 0.06],
        ],
    S,
  );
  m.set(hair, e * 0.5);
  lathe(
    m,
    0,
    0,
    -0.028,
    lo
      ? [
          [long ? 1.3 : 1.56, 0.11],
          [1.68, 0.124],
          [1.79, 0.005],
        ]
      : [
          [long ? 1.3 : 1.56, long ? 0.1 : 0.105],
          [1.65, 0.124],
          [1.755, 0.085],
          [1.79, 0.005],
        ],
    S,
  );
  if (apron) m.set(apron, E * 1.2).box(0, 0.55, 0.13, 0.32, 0.62, 0.03, 'fdt');
  if (hat) {
    m.set(hat, E);
    lathe(
      m,
      0,
      0,
      -0.01,
      [
        [1.7, 0.19],
        [1.715, 0.12],
        [1.82, 0.1],
        [1.84, 0.02],
      ],
      S,
    );
  }
  if (bag) m.set(bag, e).box(0.32, 0.5, 0.04, 0.1, 0.3, 0.36, 'd');
  return m.pop();
}
const folk = r => {
  const w = r() < 0.45;
  return {
    coat: pick(r, COAT),
    hair: pick(r, HAIR),
    skin: pick(r, SKIN),
    legs: pick(r, ['#201c2a', '#2b2833', '#3a3240', '#1a2030']),
    long: w ? 1 : 0,
    dress: w && r() < 0.7 ? 1 : 0,
    h: w ? 0.9 + r() * 0.06 : 0.96 + r() * 0.08,
    bag: r() < 0.4 ? pick(r, ['#5a2a1c', '#17131b', '#a83a34']) : 0,
    hat: !w && r() < 0.18 ? '#3a3038' : 0,
  };
};
function lantern(m, x, y, z, r, h, color, e = 1.5) {
  const big = r > 0.3,
    S = big ? 9 : r < 0.2 ? 5 : 6;
  if (r < 0.2) {
    m.set(color, e);
    return lathe(
      m,
      x,
      y,
      z,
      [
        [0, r * 0.5],
        [h * 0.5, r],
        [h, r * 0.5],
      ],
      5,
    );
  }
  m.set(color, e);
  lathe(
    m,
    x,
    y,
    z,
    [
      [0, r * 0.6],
      [h * 0.25, r * 0.96],
      [h * 0.75, r * 0.96],
      [h, r * 0.6],
    ],
    S,
  );
  m.set('#1a1216');
  lathe(
    m,
    x,
    y + h - 0.01,
    z,
    [
      [0, r * 0.62],
      [0.08, r * 0.3],
    ],
    S,
  );
  if (big) m.cyl(x, y - 0.05, z, r * 0.58, r * 0.6, 0.06, S, false);
  return m;
}
function awning(m, x, y, z, w, out, drop, cols, { e = 0.16, val = 0.22, n = Math.max(2, Math.round(w / 0.5)) } = {}) {
  const a = x - w / 2,
    q = w / n;
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length],
      l = a + i * q,
      r = l + q;
    grad(m, [l, y - drop, z + out], [r, y - drop, z + out], [r, y, z], [l, y, z], [c, e], [c, e * 0.6]);
    grad(
      m,
      [l, y - drop - val * (i % 2 ? 0.75 : 1), z + out],
      [r, y - drop - val * (i % 2 ? 0.75 : 1), z + out],
      [r, y - drop, z + out],
      [l, y - drop, z + out],
      [c, e * 1.6],
      [c, e * 1.2],
    );
  }
  const c = cols[0];
  grad(
    m,
    [a, y - 0.02, z],
    [a + w, y - 0.02, z],
    [a + w, y - drop - 0.02, z + out],
    [a, y - drop - 0.02, z + out],
    [c, e * 4],
    [c, e * 2.4],
  );
  m.set(c, e).tri([a, y - drop, z + out], [a, y, z], [a, y - drop, z]);
  m.tri([a + w, y - drop, z + out], [a + w, y - drop, z], [a + w, y, z]);
  return m;
}
const stool = (m, x, z, c = '#a83a2c', e = 0.35) => {
  m.set('#8a8490', e * 0.5)
    .box(x, 0, z, 0.07, 0.66, 0.07, 'dtf')
    .box(x, 0, z, 0.3, 0.04, 0.3, 'df');
  m.set(c, e).cyl(x, 0.66, z, 0.19, 0.19, 0.1, 6);
};
const pendant = (m, x, y, z, top, c = '#ffb450', shade = '#5a2418', r = 0.2) => {
  m.set('#17131b').box(x, y + 0.2, z, 0.03, top - y - 0.2, 0.03, 'tdlf');
  m.set(shade, 0.5);
  lathe(
    m,
    x,
    y,
    z,
    [
      [0, r],
      [0.12, r * 0.72],
      [0.22, 0.04],
    ],
    6,
  );
  m.set(c, 4.5).box(x, y - 0.05, z, r * 0.8, 0.07, r * 0.8, 'tf');
};
const plant = (m, x, z, r, h = 1.1, pot = '#8a4a30', leaf = '#3f7a48', e = 0.12) => {
  m.set(pot, e);
  lathe(
    m,
    x,
    0,
    z,
    [
      [0, 0.14],
      [0.3, 0.2],
      [0.34, 0.2],
    ],
    7,
  );
  m.set(leaf, e);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + r() * 0.8,
      q = 0.12 + r() * 0.2,
      y = h * (0.6 + r() * 0.45);
    m.quad(
      [x - 0.02, 0.3, z],
      [x + 0.02, 0.3, z],
      [x + Math.cos(a) * q + 0.13, y, z + Math.sin(a) * q],
      [x + Math.cos(a) * q - 0.1, y * 0.92, z + Math.sin(a) * q],
    ).quad(
      [x + 0.02, 0.3, z],
      [x - 0.02, 0.3, z],
      [x + Math.cos(a) * q - 0.1, y * 0.92, z + Math.sin(a) * q],
      [x + Math.cos(a) * q + 0.13, y, z + Math.sin(a) * q],
    );
  }
};
/** Upright bass, 1.85 m */
const bassFiddle = (m, x, y, z, ry, e = 0.5) => {
  m.move(x, y, z, ry, -0.12, 0.1);
  m.set('#b0591c', e);
  lathe(
    m,
    0,
    0.08,
    0,
    [
      [0, 0.1],
      [0.05, 0.28],
      [0.2, 0.36],
      [0.4, 0.3],
      [0.5, 0.21],
      [0.62, 0.22],
      [0.78, 0.28],
      [0.92, 0.23],
      [1, 0.06],
    ],
    9,
    0.42,
  );
  m.set('#2a140c', e * 0.5)
    .box(0, 0.95, 0.1, 0.06, 0.82, 0.05, 'd')
    .box(0, 0.5, 0.16, 0.07, 0.55, 0.02);
  m.set('#6a3414', e).box(0, 1.76, 0.06, 0.09, 0.16, 0.14);
  m.set('#1a0c08').box(-0.13, 0.5, 0.15, 0.03, 0.22, 0.02).box(0.13, 0.5, 0.15, 0.03, 0.22, 0.02);
  m.pop();
};
const ac = (m, x, y, z, e = 0.05) => {
  m.set('#a09aa2', e).box(x, y, z + 0.17, 0.82, 0.58, 0.32, 'ft');
  m.set('#3a3640', e).box(x - 0.12, y + 0.07, z + 0.335, 0.44, 0.44, 0.01, 'fdlrt');
  m.set('#6a6670', e).box(x - 0.12, y + 0.27, z + 0.345, 0.4, 0.03, 0.01, 'fdlrt');
};
/** Bicycle side-on along local x */
const bike = (m, x, z, ry, c = '#c84a3a') => {
  m.move(x, 0, z, ry, 0, 0.06);
  m.set('#23202a', 0.04);
  for (const q of [-0.52, 0.52]) {
    const p = arc(q, 0.34, 0.33, 0.33, 0, 360, 7);
    p.pop();
    tube2(m, p, 0.03, true, 0);
  }
  m.set(c, 0.1);
  tube2(
    m,
    [
      [-0.52, 0.34],
      [-0.12, 0.36],
      [0.3, 0.82],
      [-0.24, 0.8],
      [-0.52, 0.34],
    ],
    0.028,
    false,
    0,
  );
  tube2(
    m,
    [
      [-0.12, 0.36],
      [-0.28, 0.98],
    ],
    0.026,
    false,
    0,
  );
  tube2(
    m,
    [
      [0.52, 0.34],
      [0.32, 0.82],
      [0.27, 1.04],
    ],
    0.026,
    false,
    0,
  );
  m.set('#17131b').box(-0.29, 0.97, 0, 0.28, 0.06, 0.14).box(0.24, 1.03, 0, 0.07, 0.04, 0.5);
  m.set('#8a8690', 0.08).box(0.5, 0.78, 0, 0.32, 0.22, 0.3);
  m.pop();
};
const scooter = (m, x, z, ry, c = '#d8483a') => {
  m.move(x, 0, z, ry, 0, 0.05);
  m.set('#17141c');
  for (const q of [-0.5, 0.55]) m.move(q, 0.21, 0.06, 0, Q).cyl(0, 0, 0, 0.21, 0.21, 0.12, 9).pop();
  m.set(c, 0.1, 0.4)
    .box(-0.36, 0.3, 0, 0.78, 0.34, 0.3)
    .box(0.14, 0.24, 0, 0.5, 0.08, 0.34)
    .box(0.46, 0.3, 0, 0.1, 0.62, 0.34)
    .box(0.56, 0.4, 0, 0.2, 0.14, 0.14);
  m.set('#221c26').box(-0.32, 0.64, 0, 0.66, 0.1, 0.26).box(0.42, 0.98, 0, 0.06, 0.05, 0.6);
  m.set(c, 0.1, 0.4).box(0.45, 0.86, 0, 0.16, 0.16, 0.24);
  m.set('#fff0c8', 0.5).box(0.54, 0.9, 0, 0.04, 0.1, 0.14);
  m.set('#ff3020', 0.6).box(-0.77, 0.44, 0, 0.04, 0.08, 0.16);
  m.pop();
};
/** Simple 1980s saloon, 4.3 m, nose along local -z */
function saloon(m, x, z, ry, c = '#d8d0c0', { on = 1, taxi = 0 } = {}) {
  m.move(x, 0, z, ry);
  const W = 0.82,
    prof = [
      [-2.14, 0.32],
      [-2.14, 0.66],
      [-2.0, 0.74],
      [-0.92, 0.86],
      [-0.42, 1.3],
      [0.86, 1.32],
      [1.4, 0.9],
      [2.1, 0.84],
      [2.14, 0.36],
    ],
    inner = i => (i === 4 || i === 5 ? 0.66 : W);
  m.set(c, 0.05, 0.55);
  for (let i = 0; i + 1 < prof.length; i++) {
    const [z0, y0] = prof[i],
      [z1, y1] = prof[i + 1],
      a = inner(i),
      b = inner(i + 1),
      glass = i === 3 || i === 5;
    m.set(glass ? '#0c1018' : c, glass ? 0.02 : 0.05, 0.6);
    m.quad([a, y0, z0], [-a, y0, z0], [-b, y1, z1], [b, y1, z1]);
  }
  for (const q of [-1, 1]) {
    m.set(c, 0.05, 0.55);
    const P = [
      [-2.14, 0.32],
      [2.14, 0.32],
      [2.1, 0.84],
      [-2.0, 0.74],
    ];
    const A = P.map(([a, b]) => [q * W, b, a]);
    q > 0 ? m.quad(A[1], A[0], A[3], A[2]) : m.quad(A[0], A[1], A[2], A[3]);
    m.set('#0e131c', 0.03, 0.6);
    const G = [
      [-0.98, 0.82],
      [1.46, 0.84],
      [0.86, 1.31],
      [-0.42, 1.29],
    ].map(([a, b], i) => [q * (i < 2 ? W - 0.02 : 0.67), b, a]);
    q > 0 ? m.quad(G[1], G[0], G[3], G[2]) : m.quad(G[0], G[1], G[2], G[3]);
    m.set('#0e0c12');
    for (const w of [-1.32, 1.3])
      m.move(q * 0.72, 0.31, w, 0, 0, Q)
        .cyl(0, -0.1, 0, 0.31, 0.31, 0.2, 9)
        .pop();
  }
  m.set('#fff0cc', on ? 4 : 0.1)
    .box(-0.56, 0.52, -2.15, 0.36, 0.15, 0.04, '')
    .box(0.56, 0.52, -2.15, 0.36, 0.15, 0.04, '');
  m.set('#ff2a1c', on ? 2 : 0.2)
    .box(-0.56, 0.58, 2.15, 0.42, 0.15, 0.04, '')
    .box(0.56, 0.58, 2.15, 0.42, 0.15, 0.04, '');
  m.set('#2a2630').box(0, 0.34, -2.17, 1.62, 0.14, 0.08).box(0, 0.34, 2.17, 1.62, 0.14, 0.08);
  if (taxi) m.set('#ffd070', 2.4).box(0, 1.33, 0, 0.36, 0.16, 0.18);
  return m.pop();
}

// ---------- painted textures (about 30 px per metre) ----------
const px = (g, c, x, y, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};
const disc = (g, c, x, y, r, ry = r) => {
  g.fillStyle = c;
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))));
    if (w) g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1);
  }
};
const bands = (g, w, h, cs, y0 = 0) =>
  cs.forEach((c, i) => {
    px(g, c, 0, y0 + (i * (h - y0)) / cs.length, w, (h - y0) / cs.length + 1);
    if (i) for (let x = i % 2; x < w; x += 2) px(g, c, x, y0 + (i * (h - y0)) / cs.length - 1);
  }); // dithered steps
const T = (g, s, x, y, c, size = 16, v = false) => Atlas.text(g, s, Math.round(x), Math.round(y), c, size, v);
const TC = (g, s, x, y, c, size = 16) => T(g, s, x - Atlas.measure(s, size) / 2, y, c, size);
const BOT = ['#e8a030', '#9a3a1c', '#3f7a48', '#f0d080', '#c85a2a', '#5a2a18', '#88b0a0', '#d8d0b0', '#7a1c24'];
const bottles = (g, r, x, y, w, pal = BOT) => {
  px(g, '#f0b050', x, y, w);
  px(g, '#4a2412', x, y + 1, w, 2);
  for (let i = x + 1; i < x + w - 4; i += 4 + (r() < 0.15 ? 3 : 0)) {
    const h = (7 + r() * 5) | 0,
      c = pick(r, pal);
    px(g, c, i, y - h, 3, h);
    px(g, c, i + 1, y - h - 3, 1, 3);
    px(g, '#ffe8b8', i, y - h + 1, 1, 2);
    if (r() < 0.5) px(g, '#e8dcc0', i, y - h * 0.6, 3, 2);
  }
};
const strips = (g, r, x, y, w, words, bg = '#f4e6c4', fg = '#8a1c18') => {
  let q = x;
  for (const t of words) {
    if (q + 13 > x + w) break;
    px(g, bg, q, y, 12, t.length * 11 + 4);
    T(g, t, q, y + 2, fg, 11, true);
    q += 15 + ((r() * 3) | 0);
  }
};
const frameP = (g, r, x, y, w, h, c = '#7a4a24') => {
  px(g, c, x, y, w, h);
  px(g, pick(r, ['#e8d8b0', '#c86a4a', '#4a6a8a', '#d8a050', '#8a3a4a']), x + 1, y + 1, w - 2, h - 2);
  px(g, pick(r, ['#5a2a2a', '#2a3a5a', '#e8c080']), x + 2, y + h * 0.5, w - 4, h * 0.4);
};
const figure = (g, r, x, y, c = '#1c1016', s = 1) => {
  disc(g, c, x, y - 34 * s, 4 * s, 5 * s);
  px(g, c, x - 7 * s, y - 28 * s, 14 * s, 28 * s);
  px(g, c, x - 2 * s, y - 31 * s, 4 * s, 5 * s);
};

const BACKS = {
  // back walls of the shops, 224 x 88 unless noted
  bar(g, w, h, r) {
    bands(g, w, h, ['#2a0f12', '#4a1c18', '#6a2c1a', '#4a1e14']);
    px(g, '#8a4218', w * 0.16, 10, w * 0.68, 56);
    px(g, '#c86a24', w * 0.18, 12, w * 0.64, 52);
    for (const y of [27, 44, 61]) bottles(g, r, (w * 0.19) | 0, y, w * 0.62);
    for (const x of [6, 18, w - 30, w - 16]) frameP(g, r, x, 18 + r() * 8, 11, 15);
    px(g, '#ffd890', w * 0.18, 10, w * 0.64, 2);
    px(g, '#2a120c', 0, h - 18, w, 18);
    px(g, '#7a3a1c', 0, h - 18, w, 2);
  },
  jazz(g, w, h, r) {
    bands(g, w, h, ['#1c1030', '#381430', '#6a1e2c', '#8a2e28', '#5a1c22']);
    for (let x = 0; x < w * 0.42; x += 7) {
      px(g, '#a02a30', x, 6, 4, h - 14);
      px(g, '#d04a3a', x + 1, 6, 1, h - 14);
      px(g, '#4a0f1c', x + 5, 6, 2, h - 14);
    }
    disc(g, '#e86a30', w * 0.21, 44, 34, 30);
    disc(g, '#ffb050', w * 0.21, 46, 23, 21);
    px(g, '#7a3a18', w * 0.46, 8, w * 0.5, 58);
    px(g, '#d88430', w * 0.47, 10, w * 0.48, 54);
    for (const y of [26, 43, 60]) bottles(g, r, (w * 0.48) | 0, y, w * 0.46);
    px(g, '#3a1410', 0, h - 12, w, 12);
    px(g, '#e8a040', w * 0.46, 8, w * 0.5, 2);
    for (const x of [6, 78]) frameP(g, r, x, 14, 12, 12);
  },
  cafe(g, w, h, r) {
    bands(g, w, h, ['#6a3a20', '#9a5c30', '#a86a38', '#8a5028']);
    for (let x = 0; x < w; x += 14) px(g, '#7a4422', x, 0, 1, h);
    for (const y of [24, 40]) {
      px(g, '#4a2412', 20, y, 96, 2);
      for (let x = 23; x < 112; x += 8) {
        const c = pick(r, ['#f4ead0', '#f4ead0', '#4a8aa0', '#d86a4a']);
        px(g, c, x, y - 5, 5, 5);
        px(g, c, x + 5, y - 4, 1, 2);
      }
    }
    disc(g, '#3a1c10', 146, 20, 11);
    disc(g, '#fff2d0', 146, 20, 9);
    px(g, '#3a1c10', 146, 13, 1, 8);
    px(g, '#3a1c10', 146, 20, 5, 1);
    for (let i = 0; i < 3; i++) {
      disc(g, '#8a3a1c', 34 + i * 26, 58, 5);
      px(g, '#e8d0b0', 32 + i * 26, 46, 4, 8);
      px(g, '#ffb050', 32 + i * 26, 64, 4, 2);
    }
    px(g, '#2a4a38', 168, 12, 44, 34);
    T(g, 'ブレンド', 171, 14, '#f0e8c8', 10);
    T(g, '三百円', 176, 28, '#f0d080', 10);
    frameP(g, r, 172, 52, 18, 14);
    frameP(g, r, 194, 52, 18, 14);
    px(g, '#5a2c18', 0, h - 20, w, 20);
  },
  ramen(g, w, h, r) {
    px(g, '#e8d4a8', 0, 0, w, h);
    for (let y = 34; y < h; y += 7) for (let x = ((y / 7) & 1) * 5; x < w; x += 10) px(g, r() < 0.5 ? '#f4ecd8' : '#dcd0b4', x, y, 9, 6);
    px(g, '#c0241c', 0, 32, w, 3);
    strips(
      g,
      r,
      6,
      3,
      w - 12,
      ['醤油', '味噌', '塩', '餃子', '炒飯', 'チャーシュー', '大盛', 'ビール', '半熟玉子', '冷奴', '替玉', '中華そば', '五目'].map(t =>
        t.slice(0, 2),
      ),
      '#fff6dc',
      '#b01c14',
    );
    px(g, '#8a8a90', 26, 54, 60, 5);
    for (const x of [32, 54, 72]) {
      px(g, '#b8b8c0', x, 42, 14, 12);
      px(g, '#f0f0f4', x + 1, 43, 2, 10);
    }
    for (let x = 104; x < w - 10; x += 9) {
      px(g, '#e8f0f4', x, 47, 7, 4);
      px(g, '#c0241c', x, 48, 7, 1);
    }
    px(g, '#7a4a28', 98, 51, w - 106, 2);
    px(g, '#6a6a72', 0, h - 16, w, 16);
  },
  sushi(g, w, h, r) {
    bands(g, w, h, ['#c89858', '#dcb070', '#d0a060', '#b8864a']);
    for (let x = 0; x < w; x += 18) px(g, '#a87840', x, 0, 1, h);
    strips(g, r, 10, 8, w * 0.62, ['鮪', '鯛', '烏賊', '海老', '穴子', '雲丹', '小肌', '玉子', '鮑', '蛸', '鰹'], '#f0d8a0', '#2a1810');
    disc(g, '#24406a', w * 0.84, 28, 17);
    disc(g, '#f0e8d0', w * 0.84, 28, 13);
    T(g, '寿', w * 0.84 - 8, 20, '#b02a20');
    px(g, '#8ac0c8', 14, 52, w - 60, 10);
    for (let x = 18; x < w - 54; x += 11) px(g, pick(r, ['#e84a3a', '#f0a080', '#f8f0e0', '#e8c040', '#d83a4a']), x, 56, 8, 4);
    px(g, '#e8f8ff', 14, 52, w - 60, 1);
    px(g, '#8a5a30', 0, h - 22, w, 22);
  },
  izakaya(g, w, h, r) {
    bands(g, w, h, ['#5a2a14', '#8a4a20', '#a05a28', '#7a4018']);
    strips(
      g,
      r,
      4,
      4,
      w - 60,
      ['焼鳥', '枝豆', '刺身', '冷奴', '煮込', '熱燗', '肉豆腐', '唐揚', '串揚', '塩辛', '漬物', '湯豆腐'].map(t => t.slice(0, 3)),
    );
    px(g, '#d02a20', w - 46, 6, 40, 30);
    disc(g, '#ffd060', w - 26, 20, 10);
    T(g, '生', w - 34, 12, '#b01c14');
    for (const y of [60]) {
      px(g, '#4a2412', 8, y, w - 16, 3);
      for (let x = 12; x < w - 16; x += 11) {
        px(g, pick(r, ['#f0e8d8', '#3a6a4a', '#f0e8d8', '#5a3018']), x, y - 14, 7, 14);
        px(g, '#d8d0c0', x + 2, y - 18, 3, 4);
        px(g, '#c02a20', x + 1, y - 9, 5, 4);
      }
    }
    px(g, '#3a1c10', 0, h - 18, w, 18);
  },
  konbini(g, w, h, r) {
    px(g, '#f4fbff', 0, 0, w, h);
    px(g, '#ffffff', 0, 0, w, 6);
    for (let i = 0; i < 4; i++) {
      const y = 26 + i * 15;
      px(g, '#b8c4cc', 0, y, w * 0.62, 2);
      for (let x = 2; x < w * 0.61; x += 6) {
        const c = pick(r, ['#e84a3a', '#f0b030', '#3a8ad0', '#4ab060', '#f4f0e8', '#e878a0', '#f07830']);
        px(g, c, x, y - 10 + r() * 3, 5, 10);
        px(g, '#ffffff', x + 1, y - 6, 3, 2);
      }
    }
    px(g, '#5a8aa8', w * 0.64, 10, w * 0.35, h - 18);
    for (let k = 0; k < 4; k++) {
      px(g, '#d8f4ff', w * 0.645 + k * 19, 12, 17, h - 22);
      for (const y of [28, 44, 60])
        for (let x = 0; x < 15; x += 4)
          px(g, pick(r, ['#e83a30', '#30a050', '#f0c030', '#3070d0', '#f4f4f4', '#f08030']), w * 0.65 + k * 19 + x, y - 9, 3, 9);
    }
    px(g, '#c8d0d4', 0, h - 7, w, 7);
  },
  record(g, w, h, r) {
    px(g, '#3a2a4a', 0, 0, w, h);
    for (let y = 4; y < 66; y += 21)
      for (let x = 3; x < w - 18; x += 21) {
        const a = pick(r, ['#e84a5a', '#2ab0a8', '#f0b040', '#2a4a9a', '#f0e0c8', '#d86aa0', '#1a1a2a', '#e87a3a']),
          b = pick(r, ['#ffe8b0', '#1a1a2a', '#ff6a5a', '#5ad0d8', '#f8f0e0']);
        px(g, '#f4ead8', x, y, 18, 18);
        px(g, a, x + 1, y + 1, 16, 16);
        const k = (r() * 4) | 0;
        k === 0
          ? disc(g, b, x + 9, y + 9, 5)
          : k === 1
            ? px(g, b, x + 1, y + 11, 16, 5)
            : k === 2
              ? (px(g, b, x + 4, y + 3, 4, 13), px(g, b, x + 10, y + 5, 4, 11))
              : [0, 4, 8].forEach(q => px(g, b, x + 2 + q, y + 2 + q, 5, 5));
      }
    px(g, '#5a3a28', 0, h - 18, w, 18);
    for (let x = 2; x < w; x += 5) px(g, pick(r, ['#e84a5a', '#f0e0c8', '#2ab0a8', '#f0b040', '#8a5aa0']), x, h - 22, 4, 8);
  },
  pachinko(g, w, h, r) {
    px(g, '#f8e8d0', 0, 0, w, h);
    px(g, '#e83a3a', 0, 0, w, 5);
    for (const oy of [10])
      for (let x = 2; x < w - 14; x += 17) {
        const c = pick(r, ['#e83a4a', '#2a6ad0', '#f0a020', '#20a080', '#d04aa0']);
        px(g, c, x, oy, 15, 58);
        px(g, '#fff6c8', x + 2, oy + 12, 11, 26);
        disc(g, pick(r, ['#5ad0f0', '#ff8a5a', '#8af0a0']), x + 7, oy + 24, 5);
        for (let k = 0; k < 6; k++) px(g, pick(r, ['#ffffff', '#ff4a3a', '#ffd040']), x + 3 + r() * 9, oy + 14 + r() * 22);
        px(g, '#ffffff', x + 3, oy + 3, 9, 5);
        px(g, '#e0e0e8', x + 2, oy + 42, 11, 5);
        disc(g, '#c0c0c8', x + 12, oy + 52, 2);
      }
    px(g, '#b83a30', 0, h - 18, w, 18);
  },
  flower(g, w, h, r) {
    bands(g, w, h, ['#4a7a50', '#6a9a60', '#8ab070', '#4a6a48']);
    for (let k = 0; k < 4; k++) {
      const y = 18 + k * 17;
      px(g, '#e8f0e0', 0, y + 9, w, 2);
      for (let x = 2; x < w; x += 9) {
        px(g, '#2f6a3c', x + 1, y, 6, 8);
        const c = pick(r, ['#ff5a6a', '#ffd040', '#ffffff', '#ff8ac0', '#ff8a30', '#c05ad0']);
        for (let i = 0; i < 6; i++) px(g, c, x + r() * 7, y - 5 + r() * 8, 2, 2);
      }
    }
    px(g, '#6a6a60', 0, h - 8, w, 8);
  },
  drug(g, w, h, r) {
    px(g, '#f4fff4', 0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const y = 24 + i * 15;
      px(g, '#a8c0b0', 0, y, w, 2);
      for (let x = 1; x < w - 5; x += 7) {
        px(g, pick(r, ['#38a868', '#f4f0e8', '#e8483a', '#3a80c8', '#f0c040', '#f4f0e8', '#f08aa0']), x, y - 9 + r() * 2, 6, 9);
        px(g, '#ffffff', x + 1, y - 5, 4, 1);
      }
    }
    for (let x = 10; x < w - 26; x += 46) {
      px(g, '#ffe030', x, 6, 26, 12);
      T(g, pick(r, ['特価', '風邪', '胃腸', '目薬']), x + 2, 6, '#d02018', 11);
    }
    px(g, '#c8d4c8', 0, h - 7, w, 7);
  },
  boutique(g, w, h, r) {
    bands(g, w, h, ['#f0d8c0', '#f8e8d4', '#ecd0b8']);
    px(g, '#c0a080', 12, 26, w - 24, 2);
    for (let x = 16; x < w - 24; x += 8) {
      const c = pick(r, ['#d83a4a', '#2a3a6a', '#f0f0f0', '#e8a040', '#3a8a80', '#1a1a24', '#d070a0']);
      px(g, c, x, 29, 7, 26 + r() * 12);
      px(g, '#fff', x + 2, 27, 1, 2);
    }
    px(g, '#8a5a40', 0, h - 8, w, 8);
    disc(g, '#d8b070', w * 0.8, 12, 9);
    disc(g, '#fff8e8', w * 0.8, 12, 7);
  },
  hotel(g, w, h, r) {
    bands(g, w, h, ['#8a6a48', '#c0986a', '#d8b484', '#b08858']);
    for (let x = 0; x < w; x += 32) {
      px(g, '#e8d0a8', x, 0, 6, h);
      px(g, '#9a7850', x + 6, 0, 1, h);
    }
    px(g, '#4a2a1c', w * 0.28, 20, w * 0.44, 34);
    for (let y = 23; y < 50; y += 7)
      for (let x = w * 0.3; x < w * 0.7; x += 8) {
        px(g, '#6a3a24', x, y, 6, 5);
        if (r() < 0.6) px(g, '#f0c050', x + 2, y + 1, 2, 3);
      }
    px(g, '#6a3820', w * 0.24, 58, w * 0.52, 22);
    px(g, '#f0c878', w * 0.24, 58, w * 0.52, 2);
    disc(g, '#e84a4a', w * 0.12, 52, 6);
    disc(g, '#f4d8c0', w * 0.14, 49, 4);
    px(g, '#3a6a8a', w * 0.1, 58, 8, 12);
    px(g, '#7a2a2a', 0, h - 8, w, 8);
  },
  disco(g, w, h, r) {
    bands(g, w, h, ['#1a0830', '#3a0e4a', '#7a1a5a', '#c03050']);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.globalAlpha = 0.35;
      g.fillStyle = pick(r, ['#ff5aa0', '#5ad0ff', '#ffd050', '#ff6a3a']);
      g.beginPath();
      const x = r() * w;
      g.moveTo(w * 0.5, 0);
      g.lineTo(x, h);
      g.lineTo(x + 16, h);
      g.fill();
      g.restore();
    }
    disc(g, '#e8f0ff', w * 0.5, 12, 9);
    for (let i = 0; i < 26; i++) px(g, pick(r, ['#8a9ac0', '#ffffff', '#ff8ac0']), w * 0.5 - 8 + r() * 15, 5 + r() * 14, 2, 2);
    for (let i = 0; i < 40; i++) px(g, pick(r, ['#ffe0f0', '#8af0ff', '#ffe080']), r() * w, r() * h * 0.6);
    for (let x = 8; x < w; x += 15) figure(g, r, x + r() * 6, h + r() * 6, '#180820', 0.9 + r() * 0.3);
  },
  arcade(g, w, h, r) {
    bands(g, w, h, ['#141c40', '#1c2a5a', '#22204a']);
    for (let x = 3; x < w - 16; x += 22) {
      px(g, pick(r, ['#e84a3a', '#2a9ad0', '#f0a030', '#30b080']), x, 16, 19, 66);
      px(g, '#0c1020', x + 2, 28, 15, 18);
      const c = pick(r, ['#5af08a', '#ff5a5a', '#5ad0ff', '#ffe050']);
      for (let i = 0; i < 9; i++) px(g, c, x + 3 + r() * 12, 30 + r() * 13, 2, 2);
      px(g, '#fff2c0', x + 1, 18, 17, 7);
      px(g, '#f0f0f0', x + 1, 50, 17, 5);
      px(g, '#e83a3a', x + 4, 47, 2, 4);
    }
    px(g, '#ff5aa0', 0, 6, w, 2);
    px(g, '#5ad0ff', 0, 10, w, 1);
  },
};
const MENU = (g, w, h, r, k) => {
  const [bg, fr, fg, a, b] = k;
  px(g, fr, 0, 0, w, h);
  px(g, bg, 2, 2, w - 4, h - 4);
  TC(g, a, w / 2, 4, fg, 12);
  for (let y = 20; y < h - 16; y += 5) {
    px(g, fg, 5, y, w - 18 - r() * 6, 2);
    px(g, fg, w - 9, y, 5, 2);
  }
  if (b) TC(g, b, w / 2, h - 15, fg, 10);
};
const VCOL = [
  ['#fff4e0', '#c8201e', '#ffb070', 0],
  ['#b81818', '#ffe9c4', '#e04a30', 0],
  ['#3a1408', '#ffb43a', '#ffe0a0', 0],
  ['#ffcf5a', '#3a0a10', '#ff5038', 1],
  ['#ff6a50', '#240810', '#ff9a4a', 1],
  ['#ff8ab8', '#2a0a20', '#ff4a8a', 1],
  ['#5af0d8', '#04202a', '#28b8a8', 1],
  ['#ffffff', '#1c4a96', '#8ac0ff', 0],
  ['#1a5a38', '#eafff0', '#3ab070', 0],
  ['#fff0c8', '#5a1a52', '#e09aff', 0],
  ['#ffd890', '#34140a', '#ffa040', 1],
  ['#fff6e0', '#d85a20', '#ffd0a0', 0],
  ['#ffe9c4', '#7a1220', '#ffb43a', 0],
  ['#2a1a40', '#ffd8c0', '#ff8a6a', 0],
];
function textures(atlas) {
  const r = rng(77),
    X = { back: {}, v: [], big: [], h: {}, lad: [], front: [], post: [], menu: [], bill: [], vend: [], strip: [] };
  for (const [k, f] of Object.entries(BACKS)) X.back[k] = atlas.draw(224, 88, (g, w, h) => f(g, w, h, r));
  X.back.bar2 = atlas.draw(224, 88, (g, w, h) => {
    BACKS.bar(g, w, h, r);
    g.globalCompositeOperation = 'multiply';
    px(g, '#7ac0e8', 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  });
  // vertical name signs
  const vs = (t, [fg, bg, fr, st], z = 16) => {
    const n = [...t].length,
      w = z + (z > 16 ? 14 : 12),
      h = n * (z + 1) + (z > 16 ? 18 : 14);
    return Object.assign(
      atlas.draw(w, h, g => {
        px(g, fr, 0, 0, w, h);
        px(g, bg, 2, 2, w - 4, h - 4);
        const y = z > 16 ? 9 : 7,
          x = (w - z) / 2,
          put = (dx, dy, c) => [...t].forEach((c0, i) => T(g, c0, x + dx, y + i * (z + 1) + dy, c, z, 'ー－'.includes(c0)));
        if (st) {
          px(g, fr, 0, 0, w, h);
          px(g, bg, 1, 1, w - 2, h - 2);
          px(g, fr, 3, 3, w - 6, h - 6);
          px(g, bg, 4, 4, w - 8, h - 8);
          g.globalAlpha = 0.4;
          for (const [a, b] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ])
            put(a, b, fr);
          g.globalAlpha = 1;
          put(0, 0, fg);
        } else {
          g.globalAlpha = 0.25;
          px(g, '#ffffff', 3, 3, w - 6, h * 0.35);
          g.globalAlpha = 0.35;
          put(1, 1, '#000000');
          g.globalAlpha = 1;
          put(0, 0, fg);
        }
      }),
      { dark: st, pale: !st && lin(bg)[1] > 0.4, col: st ? fr : bg, m: z > 16 ? 0.032 : 0.04 },
    );
  };
  const names = [
    'スナック恋文',
    'クラブ月影',
    'バー黒猫',
    'スナック紫苑',
    'ラウンジ夜会',
    'バーミモザ',
    'クラブ蘭',
    'スナックあけみ',
    'バー琥珀',
    'ピアノバー雨音',
    'スナック千鳥',
    'バー止まり木',
    'バーマティーニ',
    '会員制薔薇',
    'スナック花筏',
    'カラオケ歌姫',
    '麻雀東風',
    'サウナ極楽',
    '焼肉大門',
    'おでんお多福',
    '純喫茶ボレロ',
    'ビリヤード',
    '焼鳥よしの',
    '中華龍門',
    'ステーキ',
    'とんかつ',
    'うなぎ',
    '質',
    '歯科',
    '英会話',
    'ジャズ',
    '酒',
    'たばこ',
    '鮨',
    '珈琲',
    'レコード',
    'ダンスホール',
    'シャンソン',
    'ブルース',
    '天ぷら',
    'ピザ',
    'カレー',
  ];
  const seq = [0, 3, 1, 5, 10, 11, 4, 2, 6, 12, 13, 1, 10, 7, 0, 3, 8, 9, 4, 12];
  names.forEach((t, i) => X.v.push(vs(t, VCOL[seq[i % seq.length]])));
  [
    ['ジャズ', 6],
    ['クラブ銀河', 3],
    ['ディスコ', 5],
    ['酒場', 0],
    ['ホテル', 12],
    ['サウナ', 4],
    ['焼肉', 0],
    ['寿司', 1],
    ['バー', 10],
    ['パチンコ', 11],
    ['キャバレー', 3],
    ['喫茶', 2],
    ['カラオケ', 9],
    ['中華', 0],
    ['名曲', 10],
  ].forEach(([t, c]) => X.big.push(vs(t, VCOL[c], 32)));
  // tenants of a snack building, one panel per floor
  const ten = [
    '恋文',
    '黒猫',
    '紫苑',
    'あけみ',
    '琥珀',
    '雨音',
    '千鳥',
    '花筏',
    'ミモザ',
    '蘭の会',
    '月影',
    '銀河',
    'さくら',
    '夜間飛行',
    '舟唄',
    '茜',
    'ルナ',
    '白樺',
    '小夜子',
    'シャトー',
    'ひとみ',
    '乱歩',
    'ボレロ',
    '夢路',
  ];
  let ti = 0;
  for (let k = 0; k < 9; k++)
    X.lad.push(
      Object.assign(
        atlas.draw(50, 172, (g, w, h) => {
          px(g, '#1c1620', 0, 0, w, h);
          for (let i = 0; i < 8; i++) {
            const [fg, bg] = VCOL[[0, 1, 2, 12, 13, 1, 9, 11, 8, 7, 4, 10, 5, 0][(i * 3 + k * 5) % 14]],
              y = 2 + i * 21,
              t = ten[(ti++ * 7) % ten.length],
              z = [...t].length > 3 ? 11 : 14;
            px(g, bg, 2, y, w - 4, 19);
            g.globalAlpha = 0.22;
            px(g, '#fff', 2, y, w - 4, 6);
            g.globalAlpha = 1;
            TC(g, t, w / 2, y + (19 - z) / 2 - 0.5, fg, z);
          }
        }),
        { m: 0.036, col: '#ffb070', pale: true },
      ),
    );
  // horizontal panels
  X.H = (t, fg, bg, fr, sub = '', neonish = false, size = 16) =>
    (X.h[t + bg] ||= (() => {
      const tw = Atlas.measure(t, size),
        sw = sub ? Atlas.measure(sub, 11) + 10 : 0,
        w = tw + sw + 20,
        h = size + 12;
      return atlas.draw(w, h, g => {
        if (bg) {
          px(g, fr || bg, 0, 0, w, h);
          px(g, bg, 2, 2, w - 4, h - 4);
        }
        const put = (a, b, c) => {
          T(g, t, 10 + a, 6 + b, c, size);
          if (sub) T(g, sub, 14 + tw + a, 10 + b + (size - 16) / 2, c, 11);
        };
        if (neonish) {
          g.globalAlpha = bg ? 0.45 : 1;
          for (const [a, b] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ])
            put(a, b, fr);
          g.globalAlpha = 1;
        }
        put(0, 0, fg);
      });
    })());
  for (const [t, c] of [
    ['スナック  恋文', 0],
    ['麻雀  東風', 7],
    ['二階  喫茶室', 2],
    ['三階  英会話', 8],
    ['会員制  クラブ蘭', 12],
    ['ビリヤード', 1],
    ['歯科  四階', 7],
    ['カラオケ  歌姫', 9],
    ['貸衣装  二階', 13],
    ['碁会所', 1],
    ['囲碁  将棋', 11],
    ['占い  三階', 9],
  ])
    X.strip.push(X.H(t, VCOL[c][0], VCOL[c][1], VCOL[c][2]));
  // little bar fronts for the alleys
  const an = ['おふくろ', '一力', 'バー雫', 'どん底', '鳥源', 'スナック灯', 'もつ焼', 'おでん', 'バー三日月', '呑兵衛'];
  for (let k = 0; k < 10; k++)
    X.front.push(
      atlas.draw(150, 76, (g, w, h) => {
        const wall = pick(r, ['#5a3424', '#3a2a34', '#6a4a30', '#2a3040', '#4a2028', '#70604c']);
        px(g, wall, 0, 0, w, h);
        for (let y = 0; y < h; y += 6) px(g, '#00000030', 0, y, w, 1);
        const lit = pick(r, ['#ffb850', '#ff9a3a', '#ffd88a', '#ff7a4a']);
        px(g, '#1a1016', 8, 22, 82, 40);
        px(g, lit, 10, 24, 78, 36);
        for (let x = 10; x < 88; x += 11) px(g, k % 2 ? '#1a1016' : wall, x, 24, k % 3 ? 2 : 4, 36);
        px(g, '#00000040', 10, 46, 78, 14);
        figure(g, r, 30 + r() * 12, 62, '#3a1410', 0.8);
        figure(g, r, 62 + r() * 10, 64, '#2a1018', 0.8);
        px(g, '#120c12', 100, 20, 28, 54);
        px(g, pick(r, ['#8a3a20', '#a85a28', '#2a4a5a', '#7a2028']), 102, 22, 24, 52);
        px(g, lit, 106, 28, 16, 18);
        const [fg, bg] = pick(r, VCOL);
        px(g, bg, 6, 3, w - 12, 16);
        TC(g, an[k], w / 2, 4, fg, 14);
        px(g, '#d02a1c', 134, 24, 10, 16);
        px(g, '#ff8a5a', 136, 26, 3, 12);
        px(g, '#8a2018', 100, 18, 28, 3);
      }),
    );
  // posters, menus, noren, machines
  const pw = [
    ['夏祭', '#e8483a', '#ffe8b0'],
    ['映画', '#1c2a5a', '#ffb050'],
    ['歌謡ショー', '#d86a9a', '#fff4e0'],
    ['ジャズ', '#141020', '#ff9a40'],
    ['新曲', '#2ab0a0', '#fff4c8'],
    ['劇団', '#f0e0c0', '#a02018'],
    ['ボクシング', '#c02018', '#f8f0e0'],
    ['船旅', '#2a7ab0', '#fff0c0'],
    ['禁煙', '#f4f0e8', '#d02018'],
    ['求人', '#f0c840', '#1a1010'],
    ['寄席', '#5a2a5a', '#ffd890'],
    ['音楽祭', '#e87a30', '#fff8e0'],
  ];
  for (const [t, bg, fg] of pw)
    X.post.push(
      atlas.draw(34, 46, (g, w, h) => {
        px(g, '#f0e8d8', 0, 0, w, h);
        px(g, bg, 1, 1, w - 2, h - 2);
        const k = (r() * 4) | 0;
        k === 0
          ? disc(g, fg, w * 0.5, 28, 9)
          : k === 1
            ? figure(g, r, w * 0.5, h, fg, 0.85)
            : k === 2
              ? [20, 26, 32].forEach((y, i) => px(g, fg, 5 + i * 4, y, 18, 3))
              : (disc(g, fg, w * 0.35, 34, 6), px(g, fg, w * 0.5, 18, 3, 16));
        const z = [...t].length > 3 ? 7 : [...t].length > 2 ? 10 : 14;
        g.globalAlpha = 0.6;
        TC(g, t, w / 2 + 1, 4, '#000', z);
        g.globalAlpha = 1;
        TC(g, t, w / 2, 3, k === 1 ? '#fff' : fg, z);
      }),
    );
  [
    ['#1c2a20', '#7a4a24', '#f0ead0', 'お品書', ''],
    ['#fff4d8', '#b02018', '#3a1810', '定食', '五百円'],
    ['#241018', '#d8a040', '#ffd890', 'BAR', '二千円'],
    ['#ffe050', '#d02018', '#a01810', '大特価', ''],
    ['#f4f0ff', '#3a4a8a', '#1c2450', '本日', '珈琲'],
  ].forEach(k => X.menu.push(atlas.draw(44, 68, (g, w, h) => MENU(g, w, h, r, k))));
  X.noren = [
    ['らーめん', '#c8201a', '#fff4e0'],
    ['すし', '#1c3a6a', '#fff4e0'],
    ['居酒屋', '#24306a', '#f8f0d8'],
    ['やきとり', '#a82a18', '#ffe8b0'],
    ['酒処', '#5a2a18', '#f8e8c8'],
  ].map(([t, bg, fg]) =>
    atlas.draw(128, 26, (g, w, h) => {
      px(g, bg, 0, 0, w, h);
      const n = [...t].length,
        q = w / n;
      [...t].forEach((c, i) => {
        T(g, c, q * i + q / 2 - 8, 5, fg);
        if (i) g.clearRect(Math.round(q * i), 6, 1, h);
      });
      px(g, '#00000030', 0, 0, w, 3);
    }),
  );
  const vp = [
    ['#d82a22', '#f8f0e8'],
    ['#f4f4f0', '#2a6ac0'],
    ['#2458b0', '#f4f4f4'],
    ['#e87a20', '#fff4d8'],
    ['#f0f0ea', '#c02a20'],
  ];
  X.vend = vp.map(([a, b], k) =>
    Object.assign(
      atlas.draw(36, 62, (g, w, h) => {
        px(g, a, 0, 0, w, h);
        px(g, '#eefaff', 3, 9, w - 6, 27);
        for (const y of [12, 21, 29])
          for (let x = 5; x < w - 6; x += 5) {
            px(
              g,
              k === 3
                ? pick(r, ['#f0ead8', '#d8c070', '#f4f4f4'])
                : pick(r, ['#e03a2a', '#2a8a4a', '#f0c030', '#2a5ac0', '#f08020', '#7a3a1c']),
              x,
              y,
              3,
              6,
            );
            px(g, '#ffb030', x, y + 7, 3, 1);
          }
        T(g, k === 3 ? 'たばこ' : k === 4 ? 'お酒' : 'つめた〜い', 3, 1, b, 7);
        px(g, b, 3, 38, w - 6, 2);
        px(g, '#1a1a22', 5, 48, w - 10, 9);
        px(g, '#c8c8d0', w - 9, 40, 5, 6);
        px(g, '#ff4030', w - 8, 41, 3, 1);
      }),
      { side: a },
    ),
  );
  // rooftop advertising, all invented
  const bill = (f, w = 232) => X.bill.push(atlas.draw(w, 84, f));
  const big = (g, t, x, y, c, sh = '#00000060') => {
    T(g, t, x + 2, y + 2, sh, 32);
    T(g, t, x, y, c, 32);
  };
  bill((g, w, h) => {
    bands(g, w, h, ['#101a4a', '#1a2a6a', '#2c3a80', '#4a4a8a']);
    disc(g, '#ffe9b0', 42, 36, 25);
    disc(g, '#f4cf80', 36, 42, 5);
    disc(g, '#f4cf80', 50, 28, 4);
    px(g, '#e8f4ff', 26, 48, 24, 26);
    px(g, '#e88a28', 28, 58, 20, 14);
    px(g, '#ffd080', 30, 54, 7, 7);
    big(g, '月光', 76, 6, '#fff2cc');
    T(g, 'ウヰスキー', 78, 42, '#ffc860', 16);
    T(g, '夜は、これから。', 78, 64, '#d8e0ff', 11);
    px(g, '#ffc860', 164, 10, 56, 2);
    T(g, 'GEKKO', 166, 16, '#ffc860', 16);
  });
  bill((g, w, h) => {
    px(g, '#c81c18', 0, 0, w, h);
    px(g, '#e83a24', 0, 0, w, 30);
    g.fillStyle = '#ffd34a';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Q + (i * Math.PI) / 5,
        q = i % 2 ? 13 : 31;
      g.lineTo(40 + Math.cos(a) * q, 44 + Math.sin(a) * q);
    }
    g.fill();
    big(g, '星印', 78, 8, '#fff8e8');
    T(g, 'ビール', 148, 22, '#fff8e8', 16);
    T(g, '今夜も、もう一杯。', 80, 50, '#ffe080', 16);
    px(g, '#ffb020', 208, 48, 16, 30);
    px(g, '#fff8e8', 206, 42, 20, 9);
  });
  bill((g, w, h) => {
    px(g, '#0c1018', 0, 0, w, h);
    disc(g, '#8a96a8', 46, 42, 34);
    disc(g, '#1a2230', 46, 42, 30);
    disc(g, '#2a5a8a', 46, 42, 20);
    disc(g, '#0c1424', 46, 42, 11);
    disc(g, '#d8f0ff', 38, 33, 5);
    disc(g, '#8a4ad0', 53, 50, 4);
    big(g, '銀河', 90, 8, '#f4f8ff', '#3a6ad0');
    T(g, 'カメラ', 160, 22, '#f4f8ff', 16);
    T(g, 'GINGA  F1.4', 92, 50, '#ff5a40', 16);
  });
  bill((g, w, h) => {
    bands(g, w, h, ['#3a1c5a', '#8a2a60', '#e0504a', '#ff9040', '#ffc860']);
    disc(g, '#fff0a0', 176, 58, 22);
    px(g, '#14204a', 0, 68, w, 16);
    for (let i = 0; i < 6; i++) px(g, '#ffc860', 156 + i * 3, 70 + i * 2, 40 - i * 6, 1);
    g.fillStyle = '#1a0c28';
    g.beginPath();
    g.moveTo(118, 20);
    g.lineTo(216, 34);
    g.lineTo(222, 14);
    g.lineTo(230, 14);
    g.lineTo(228, 40);
    g.lineTo(140, 32);
    g.fill();
    big(g, '南国へ', 10, 6, '#ffffff');
    T(g, 'ミッドナイト航空', 12, 46, '#fff4d0', 12);
  });
  bill((g, w, h) => {
    px(g, '#0f5a60', 0, 0, w, h);
    for (let i = 0; i < 4; i++) px(g, ['#ff5a7a', '#ff9a4a', '#ffd860', '#4ae0c8'][i], 0, 56 + i * 7, w, 6);
    px(g, '#f4ead8', 12, 12, 84, 54);
    px(g, '#e84a6a', 16, 16, 76, 28);
    px(g, '#1a1a24', 28, 24, 52, 14);
    disc(g, '#f4f4f4', 40, 31, 5);
    disc(g, '#f4f4f4', 68, 31, 5);
    px(g, '#c8bca8', 28, 54, 52, 12);
    big(g, '夢音', 108, 4, '#ffffff');
    T(g, 'カセット 60', 110, 38, '#ffe080', 14);
    T(g, 'YUME-NE', 180, 14, '#4ae0c8', 11);
  });
  bill((g, w, h) => {
    px(g, '#f4f0e8', 0, 0, w, h);
    px(g, '#d02018', 0, 0, w, 8);
    px(g, '#d02018', 0, h - 8, w, 8);
    T(g, 'ナガレ', 12, 12, '#d02018', 32);
    T(g, '電機', 12, 46, '#1c2a5a', 28);
    px(g, '#2a2430', 128, 14, 90, 56);
    ['#f0f0f0', '#e8d020', '#20c0c8', '#20b040', '#d030a0', '#e03020', '#2040c0'].forEach((c, i) => px(g, c, 133 + i * 9, 19, 9, 46));
    px(g, '#8a8a90', 200, 22, 12, 40);
  });
  bill((g, w, h) => {
    bands(g, w, h, ['#ff7aa0', '#ff5a88', '#e03a70']);
    g.fillStyle = '#b01030';
    g.beginPath();
    g.moveTo(16, 44);
    g.lineTo(42, 20);
    g.lineTo(56, 28);
    g.lineTo(70, 20);
    g.lineTo(98, 44);
    g.lineTo(58, 70);
    g.fill();
    px(g, '#5a0818', 22, 43, 70, 3);
    px(g, '#ffb0c0', 40, 52, 26, 3);
    big(g, '口紅 茜', 104, 10, '#fff4f0', '#8a1030');
    T(g, '夜に咲く。', 124, 52, '#ffe8c0', 16);
  });
  bill((g, w, h) => {
    bands(g, w, h, ['#3a1a10', '#5a2c18', '#7a4020']);
    px(g, '#fff4e0', 22, 34, 46, 30);
    px(g, '#fff4e0', 68, 40, 10, 4);
    px(g, '#fff4e0', 74, 40, 4, 16);
    px(g, '#4a1c0c', 26, 36, 38, 5);
    px(g, '#fff4e0', 14, 66, 64, 4);
    for (const x of [34, 46, 58]) for (let y = 8; y < 30; y += 2) px(g, '#e8d0b0', x + Math.sin(y * 0.45) * 3, y, 2, 2);
    big(g, 'ボレロ', 96, 8, '#ffd890');
    T(g, '珈琲は、深煎り。', 96, 50, '#fff4e0', 14);
  });
  X.lan = ['酒', '祭', '鳥', '麺'].map(t =>
    atlas.draw(36, 22, g => {
      px(g, '#e8301c', 0, 0, 36, 22);
      for (let y = 0; y < 22; y += 4) px(g, '#b81c10', 0, y, 36, 1);
      T(g, t, 10, 3, '#1a0808');
    }),
  );
  X.leaf = [0, 1, 2].map(k =>
    atlas.draw(56, 56, (g, w, h) => {
      for (let i = 0; i < 210; i++) {
        const a = r() * TAU,
          q = Math.sqrt(r()) * 25,
          x = 28 + Math.cos(a) * q,
          y = 28 + Math.sin(a) * q * 0.9,
          c = pick(r, y > 30 ? ['#ffd24a', '#ffb42a', '#ffe07a', '#f0982a'] : ['#e8a024', '#c87818', '#ffc238', '#a85a14']);
        px(g, c, x, y, 3, 2);
        px(g, c, x + 1, y - 1, 1, 4);
      }
    }),
  );
  X.road = atlas.draw(150, 104, (g, w, h) => {
    px(g, '#f4f8ff', 0, 0, w, h);
    px(g, '#123a96', 2, 2, w - 4, h - 4);
    const W = '#f8fbff';
    px(g, W, 70, 18, 7, 78);
    px(g, W, 26, 54, 96, 7);
    g.fillStyle = W;
    g.beginPath();
    g.moveTo(73, 6);
    g.lineTo(84, 22);
    g.lineTo(62, 22);
    g.fill();
    g.beginPath();
    g.moveTo(14, 57);
    g.lineTo(28, 48);
    g.lineTo(28, 67);
    g.fill();
    g.beginPath();
    g.moveTo(136, 57);
    g.lineTo(122, 48);
    g.lineTo(122, 67);
    g.fill();
    T(g, '飯倉', 90, 8, W, 16);
    T(g, 'Iikura', 92, 24, W, 10);
    T(g, '渋谷', 10, 72, W, 16);
    T(g, 'Shibuya', 8, 88, W, 10);
    T(g, '溜池', 104, 72, W, 16);
    T(g, 'Tameike', 100, 88, W, 10);
  });
  X.shuto = atlas.draw(150, 34, (g, w, h) => {
    px(g, '#f0fff4', 0, 0, w, h);
    px(g, '#0c7a44', 1, 1, w - 2, h - 2);
    T(g, '首都高速  谷町', 8, 3, '#f8fff8', 16);
    T(g, 'SHUTO EXPWY', 10, 20, '#f8fff8', 11);
  });
  X.yoko = atlas.draw(150, 26, (g, w, h) => {
    px(g, '#ffd060', 0, 0, w, h);
    px(g, '#a81c18', 2, 2, w - 4, h - 4);
    TC(g, 'ねおん横丁', w / 2, 5, '#fff0c0', 16);
  });
  X.yoko3 = atlas.draw(150, 26, (g, w, h) => {
    px(g, '#ff9ac0', 0, 0, w, h);
    px(g, '#5a1440', 2, 2, w - 4, h - 4);
    TC(g, 'ほろよい通り', w / 2, 5, '#ffe4f0', 16);
  });
  X.yoko2 = atlas.draw(150, 26, (g, w, h) => {
    px(g, '#5af0d8', 0, 0, w, h);
    px(g, '#0c2a3a', 2, 2, w - 4, h - 4);
    TC(g, '六本木小路', w / 2, 5, '#d8fff4', 16);
  });
  return X;
}

// ---------- shopfronts. c = { m, g, X, r, w, H, sd, k, light, D } in the facade frame; each returns its accent light ----------
const tex = (m, e = 1, mode = 1, tint = '#ffffff', seed = 0) => m.set(tint, e, 0, mode, seed);
const HALF = [0.5, 0.5, 0.5]; // rooms glow by themselves and take only half of the street light
const flipUV = q => ({ ...q, uv: [q.uv[2], q.uv[1], q.uv[0], q.uv[3]] });
/** Recessed room, open to the street: lit floor, walls, ceiling and a painted back wall */
function room(c, x0, x1, z0, z1, { back, floor = '#6a4028', wall = '#8a5030', ceil = '#d8a060', e = 0.6, h = 3, bk = 1 } = {}) {
  const { m } = c;
  e *= 1.44;
  [floor, wall, ceil] = [floor, wall, ceil].map(q => lin(q).map(v => v * 0.5));
  grad(m, [x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1], [floor, e * 0.55], [floor, e * 0.8], 0.2);
  grad(m, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [ceil, e], [ceil, e * 0.5]);
  grad(m, [x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], [wall, e * 0.5], [wall, e * 1.05]);
  grad(m, [x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], [wall, e * 0.5], [wall, e * 1.05]);
  tex(m, e * 1.25 * bk, 1, HALF).quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], back.uv);
}
const wallB = (c, x, y, w, h, col, e = 0.05, z = 0.02, d = 0.3) => c.m.set(col, e).box(x, y, z - d / 2, w, h, d, y > 0.05 ? 'f' : 'fd');
const shell = (c, col, h = c.H) => {
  const { m, w, D } = c,
    q = lin(c.wall);
  m.set(
    q.map(v => v * 0.6),
    0.03,
  ).box(0, 0, -D / 2, w, h, D, 'btd');
};
const sheen = (g, x, y0, y1, w = 0.5, k = 0.07) => {
  g.set('#a8c0ff', k).quad([x, y0, 0.03], [x + w, y0, 0.03], [x + w + 0.8, y1, 0.03], [x + 0.8, y1, 0.03], [0, 0.3, 1, 1]);
};
const spill = (c, col, k = 0.3, w = c.w, z = 4.4) => {
  k *= 0.7;
  wash(c.g, [-w / 2, 0.03, 0.1], [w / 2, 0.03, 0.1], [w / 2 + 0.5, 0.03, z], [-w / 2 - 0.5, 0.03, z], col, k);
};
const bulbs = (m, a, b, n, col, k = 3, per = 4, s = 0.09) => {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    m.set(col, k, 0, 6, (i % per) / per);
    m.box(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s / 2, lerp(a[2], b[2], t), s, s, s, 'fdt');
  }
};
const board = (c, x, z, i, e = 0.7) => {
  const { m, X } = c,
    q = X.menu[i % X.menu.length];
  m.move(x, 0, z, c.sd * 0.5);
  m.set('#4a2a18', 0.1);
  m.push(new THREE.Matrix4().makeRotationX(-0.16));
  tex(m, e).sign(q, 0, 0.06, 0.2, 0.62, 0.95);
  m.set('#5a3420', 0.15).box(0, 0, 0.16, 0.7, 1.06, 0.05, 'b');
  m.pop();
  m.push(new THREE.Matrix4().makeRotationX(0.16));
  m.set('#5a3420', 0.1).box(0, 0, -0.16, 0.7, 1.06, 0.05);
  m.pop();
  m.pop();
};
const door = (m, x, y, z, w, h, col, glow, e = 0.15) => {
  m.set(col, e).box(x, y, z, w, h, 0.1, 'fd');
  m.set(glow, 1.1).box(x, y + h * 0.5, z + 0.05, w * 0.5, h * 0.34, 0.03, 'f');
  m.set('#e0b050', 0.6).box(x + w * 0.36, y + h * 0.42, z + 0.09, 0.05, 0.2, 0.06);
};
const JNAMES = [
  ['ブルー・ノクターン', '#c8e4ff', '#2a6aff'],
  ['夜想曲', '#ffd8b0', '#ff5a30'],
  ['ミントンの午後', '#d0fff0', '#12b8a0'],
  ['サテン・ドール', '#ffd0e4', '#ff3a80'],
];

const SHOPS = {
  jazz(c) {
    const { m, g, X, r, w, H, k } = c,
      col = ['#262c5c', '#5a2028', '#1e4644', '#46284a'][k % 4],
      brass = '#d8a050',
      x1 = w / 2 - 2.6,
      x0 = -w / 2 + 0.4,
      mid = (x0 + x1) / 2,
      xd = w / 2 - 1.35,
      [name, fg, fr] = JNAMES[k % 4];
    shell(c, col);
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.3, -5.4, {
      back: flipUV(X.back.jazz),
      floor: '#6a3018',
      wall: '#8a3226',
      ceil: '#5a2420',
      e: 0.85,
    });
    // stage: spotlit bassist and a pianist; bar with regulars on the other side
    bassFiddle(m, x1 - 0.75, 0.2, -2.2, -0.5, 0.85);
    person(m, x1 - 1.05, 0.2, -2.65, -0.2, { coat: '#2a2c4a', legs: '#1a1828', hair: '#17131b', e: 0.5, raise: 1 });
    m.set('#4a1c14', 0.7).box(x1 - 0.6, 0, -2.6, 2.6, 0.2, 2.2);
    m.set('#1a0e14', 0.5)
      .box(x1 - 2.5, 0.2, -3.0, 1.3, 1.05, 0.6)
      .set('#fff4e0', 0.8)
      .box(x1 - 2.5, 0.92, -2.62, 1.2, 0.05, 0.2);
    person(m, x1 - 2.5, -0.1, -2.15, Math.PI, { coat: '#7a2f36', e: 0.4, sit: 1 });
    g.set('#ffb060', 0.3).cyl(x1 - 0.9, 0.2, -2.3, 0.85, 0.12, 2.7, 10, false);
    m.set('#4a2010', 0.6)
      .box(mid - 1.5, 0, -3.3, w * 0.4, 1.05, 0.6)
      .set('#d88a48', 0.8)
      .box(mid - 1.5, 1.05, -3.25, w * 0.42, 0.06, 0.75);
    for (let i = 0; i < 4; i++) stool(m, mid - 3.1 + i * 1, -2.55);
    person(m, mid - 2.1, 0, -2.6, Math.PI, { coat: '#c9a06a', e: 0.4, sit: 1 });
    person(m, mid - 1.1, 0, -2.6, Math.PI + 0.5, { coat: '#a84a5a', long: 1, e: 0.4, sit: 1 });
    person(m, mid - 1.5, 0, -3.9, 0, { coat: '#f0e4d0', e: 0.5, legs: '#1a1420' });
    for (const x of [-3, -1.8, -0.6]) pendant(m, mid + x, 2.2, -3.1, 3);
    // front: panelled bulkhead, brass mullions, door with porthole
    wallB(c, mid, 0, x1 - x0, 0.72, col, 0.08);
    m.set(brass, 0.5).box(mid, 0.72, 0.04, x1 - x0, 0.06, 0.14);
    for (let i = 0; i < 5; i++) m.set(col, 0.16).box(x0 + ((i + 0.5) * (x1 - x0)) / 5, 0.14, 0.03, (x1 - x0) / 5 - 0.18, 0.44, 0.05);
    for (let i = 0; i <= 4; i++) m.set('#17121c', 0.1).box(lerp(x0, x1, i / 4), 0.74, -0.04, 0.08, 2.1, 0.1);
    m.set('#17121c', 0.1).box(mid, 2.25, -0.04, x1 - x0, 0.07, 0.1);
    for (let i = 0; i < 3; i++) sheen(g, x0 + 0.6 + i * 2.1, 0.8, 2.7);
    for (const x of [-w / 2 + 0.2, x1 + 0.2, w / 2 - 0.2]) {
      wallB(c, x, 0, 0.4, 2.86, col, 0.09, 0.1, 0.4);
      m.set(brass, 0.5).box(x, 2.72, 0.06, 0.46, 0.08, 0.14).box(x, 0.1, 0.06, 0.46, 0.06, 0.14);
    }
    wallB(c, 0, 2.84, w, H - 2.84, col, 0.1, 0.12, 0.44);
    m.set(brass, 0.7)
      .box(0, 2.84, 0.14, w, 0.07, 0.08)
      .box(0, H - 0.1, 0.14, w, 0.1, 0.1);
    m.set('#2a1420', 0.2).box(xd, 0, -0.35, 1.7, 2.86, 0.1);
    m.move(xd, 1.62, -0.24, 0, Q)
      .set('#ffb060', 2)
      .cyl(0, 0, 0, 0.3, 0.3, 0.05, 10)
      .set(brass, 0.8)
      .cyl(0, -0.02, 0, 0.37, 0.37, 0.04, 10)
      .pop();
    m.set(brass, 1).box(xd + 0.55, 0.95, -0.24, 0.06, 0.5, 0.08);
    m.set('#8a2a2a', 0.25).box(xd, 0, 0.6, 1.5, 0.02, 1.6);
    const s = X.H(name, fg, '', fr, '', true, 32),
      q = Math.min(w - 1.4, (((H - 3.05) * s.w) / s.h) * 1.15);
    tex(m, 2.7).sign(s, -0.5, 2.92, 0.16, q);
    halo(g, -0.5, 3.4, 0.2, w * 0.95, 2.4, fr, 0.5);
    awning(m, xd, 2.8, 0.1, 2, 1.15, 0.4, [['#1c2a6a', '#3a1420', '#123a3a', '#3a1c4a'][k % 4]], { e: 0.35, n: 4 });
    neon(m, 'cocktail', x1 + 0.22, 1.35, 0.2, 0.8, NEON.pink, { r: 0.028 });
    halo(g, x1 + 0.22, 1.8, 0.22, 1.6, 1.8, NEON.pink, 0.25);
    board(c, x1 - 0.2, 1.25, 2);
    plant(m, -w / 2 + 0.5, 0.75, r, 1.3);
    plant(m, w / 2 - 0.25, 0.8, r, 1.5);
    spill(c, '#ff9a50', 0.34);
    return { col: '#ff9a50', p: 1.3 };
  },
  kissa(c) {
    const { m, g, X, r, w, H, k } = c,
      brick = ['#9a4a30', '#7a5a3a', '#8a3a34'][k % 3],
      cr = '#f0dcb8',
      stripe = [
        ['#8a2a20', cr],
        ['#2a5a48', cr],
        ['#6a3a1c', '#e8b060'],
      ][k % 3],
      n = ['珈琲 ロマン', '純喫茶 ボレロ', '喫茶 マーブル', '珈琲館 月曜'][k % 4];
    shell(c, brick);
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.3, -4.4, { back: X.back.cafe, floor: '#7a4a2a', wall: '#a86a3c', ceil: '#c89058', e: 0.8 });
    const x1 = w / 2 - 1.9;
    for (let i = 0; i < Math.floor(w / 2.4); i++) {
      const x = -w / 2 + 1.5 + i * 2.3;
      m.set('#a82c28', 0.5)
        .box(x - 0.7, 0, -1.6, 0.22, 1.15, 1.1)
        .box(x + 0.7, 0, -1.6, 0.22, 1.15, 1.1);
      m.set('#d89a58', 0.7).box(x, 0.68, -1.6, 0.8, 0.06, 0.8).set('#4a2a18', 0.4).box(x, 0, -1.6, 0.1, 0.68, 0.1);
      m.set('#fff4e0', 1).box(x - 0.15, 0.74, -1.5, 0.12, 0.1, 0.12);
      pendant(m, x, 1.95, -1.6, 3, '#ffc060', ['#3aa088', '#d8582c', '#c83a3a'][i % 3], 0.27);
      if (i !== 1) person(m, x - 0.48, -0.12, -1.7, Q, { ...folk(r), e: 0.42, sit: 1 });
      if (r() < 0.6) person(m, x + 0.48, -0.12, -1.7, -Q, { ...folk(r), e: 0.42, sit: 1 });
    }
    wallB(c, 0, 0, w, 0.62, brick, 0.08);
    for (let y = 0.1; y < 0.6; y += 0.16) m.set(cr, 0.05).box(0, y, 0.03, w, 0.02, 0.02, 'fd');
    wallB(c, 0, 2.7, w, H - 2.7, cr, 0.14, 0.08, 0.4);
    for (const x of [-w / 2 + 0.22, x1, w / 2 - 0.22]) wallB(c, x, 0, 0.44, 2.75, brick, 0.1, 0.1, 0.42);
    m.set(cr, 0.25);
    for (let i = 1; i < 6; i++) m.box(lerp(-w / 2 + 0.44, x1 - 0.2, i / 6), 0.62, -0.02, 0.07, 2.1, 0.1);
    m.box((x1 - w / 2) / 2, 1.75, -0.02, x1 + w / 2 - 0.4, 0.06, 0.1);
    m.box((x1 - w / 2) / 2, 0.62, 0.06, x1 + w / 2 - 0.4, 0.08, 0.26);
    sheen(g, -w / 2 + 1, 0.7, 2.6);
    sheen(g, 0, 0.7, 2.6);
    door(m, (x1 + w / 2) / 2, 0, -0.2, 1.3, 2.5, '#6a3018', '#ffc070');
    awning(m, 0, 3.05, 0.1, w - 0.3, 1.25, 0.5, stripe, { e: 0.28 });
    const s = X.H(n, '#4a1c10', '#f0cc88', '#b06a30', 'COFFEE');
    tex(m, 1.3, 1, HALF).sign(s, -0.3, 3.08, 0.14, Math.min(w - 1.4, 4.6), 0.62);
    neon(m, 'cup', w / 2 - 1, 3.0, 0.2, 0.85, NEON.amber);
    halo(g, 0, 3.4, 0.2, w, 1.8, '#ffb050', 0.22);
    for (let i = 0; i < 3; i++) plant(m, -w / 2 + 0.5 + i * 0.55, 0.62, r, 0.9 + r() * 0.3);
    board(c, x1 - 0.5, 1.1, 4);
    bike(m, -w / 2 + 2.4, 1.15, 0.1, '#3a7a6a');
    spill(c, '#ffb060', 0.32);
    return { col: '#ffb060', p: 1.15 };
  },
  ramen(c) {
    const { m, g, X, r, w, H, k } = c,
      red = '#b8281c',
      n = ['らーめん 一番星', '中華そば 銀龍', '手打そば 満月'][k % 3];
    shell(c, '#5a2a1c');
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.2, -3.8, { back: X.back.ramen, floor: '#7a5a4a', wall: '#e0b070', ceil: '#e8c890', e: 0.8 });
    m.set('#c83020', 0.55)
      .box(0, 0, -1.7, w - 1, 0.95, 0.5)
      .set('#f0c080', 0.9)
      .box(0, 0.95, -1.65, w - 0.8, 0.07, 0.66);
    m.set('#d8d8dc', 0.7).box(0.6, 1.0, -3.2, 1.4, 0.3, 0.6);
    for (let i = 0; i < 2; i++)
      lathe(
        m.set('#c8c8d0', 0.8),
        0.2 + i * 0.8,
        1.0,
        -3.0,
        [
          [0, 0.28],
          [0.5, 0.3],
          [0.52, 0.26],
        ],
        8,
      );
    const ns = Math.floor((w - 1.4) / 0.8);
    for (let i = 0; i < ns; i++) {
      const x = -w / 2 + 1.1 + i * 0.8;
      stool(m, x, -1.05, '#d83020');
      if (r() < 0.42) person(m, x, 0, -1.05, Math.PI + (r() - 0.5) * 0.5, { ...folk(r), e: 0.42, sit: 1 });
      m.set('#fff', 0.9).cyl(x, 1.02, -1.62, 0.06, 0.1, 0.08, 6);
    }
    person(m, 0.3, 0, -2.5, 0, { coat: '#f4f0e8', apron: '#f4f0e8', hair: '#f4f4f4', legs: '#e0e0e0', e: 0.6, raise: 1 });
    person(m, -1.5, 0, -2.6, 0.3, { coat: '#f4f0e8', apron: '#c8302a', e: 0.55 });
    m.set('#fff8e0', 3.2).box(0, 2.9, -1.8, w * 0.7, 0.06, 0.16, '');
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) wallB(c, x, 0, 0.4, 2.9, '#6a2a1a', 0.1, 0.08, 0.4);
    wallB(c, 0, 2.85, w, H - 2.85, red, 0.22, 0.12, 0.45);
    wallB(c, -w / 2 + 0.75, 0, 0.8, 0.9, '#6a3420', 0.1);
    m.set('#6a3a20', 0.3).box(0, 2.42, 0.1, w - 0.5, 0.06, 0.06);
    tex(m, 0.85);
    const nq = X.noren[0];
    m.quad([-w / 2 + 0.5, 1.72, 0.14], [w / 2 - 0.5, 1.72, 0.14], [w / 2 - 0.5, 2.42, 0.1], [-w / 2 + 0.5, 2.42, 0.1], nq.uv).quad(
      [w / 2 - 0.5, 1.72, 0.13],
      [-w / 2 + 0.5, 1.72, 0.13],
      [-w / 2 + 0.5, 2.42, 0.09],
      [w / 2 - 0.5, 2.42, 0.09],
      [nq.uv[2], nq.uv[1], nq.uv[0], nq.uv[3]],
    );
    const s = X.H(n, '#fff4d8', '#c0201a', '#ffd060', '', false, 32);
    tex(m, 1.05).sign(s, 0, 2.95, 0.16, Math.min(w - 0.5, 6.4), H - 3.05);
    const nl = Math.floor(w / 0.95);
    for (let i = 0; i < nl; i++)
      lantern(m, -w / 2 + 0.5 + (i * (w - 1)) / (nl - 1), 2.28 - (i % 2) * 0.08, 0.62, 0.23, 0.52, '#ff3a20', 1.5);
    m.set('#1a1216').box(0, 2.86, 0.62, w - 0.4, 0.05, 0.05);
    neon(m, 'bowl', w / 2 - 0.7, H + 0.1, 0.3, 1.15, NEON.amber);
    m.set('#2a1a1c').box(w / 2 - 0.7, H, 0.26, 1.3, 1.5, 0.05);
    halo(g, 0, 2.5, 0.8, w + 1.5, 2.6, '#ff5a28', 0.16);
    spill(c, '#ff7a3a', 0.4);
    board(c, w / 2 - 0.6, 1.2, 1);
    c.steam?.(0.4, 3.0, 0.3);
    return { col: '#ff7a3c', p: 1.15 };
  },
  sushi(c) {
    const { m, g, X, r, w, H, k } = c,
      wood = '#a8743c',
      n = ['寿司 銀次', '江戸前 鮨よし乃', '天ぷら 花むら'][k % 3];
    shell(c, '#4a3a30');
    room(c, -w / 2 + 0.3, w / 2 - 0.3, -0.5, -3.8, { back: X.back.sushi, floor: '#5a4a40', wall: '#d0a060', ceil: '#e8c890', e: 0.85 });
    m.set('#d8a860', 0.7).box(0, 0, -2.4, w - 1.6, 1.05, 0.6);
    person(m, 0.4, 0, -3.1, 0, { coat: '#f4f4f4', hair: '#f4f4f4', e: 0.6 });
    for (let i = 0; i < 4; i++) {
      stool(m, -w / 2 + 1.6 + i * 1.2, -1.7, '#3a5a7a');
      if (i % 2) person(m, -w / 2 + 1.6 + i * 1.2, 0, -1.7, Math.PI, { ...folk(r), e: 0.4, sit: 1 });
    }
    const xd = w * 0.16;
    m.set(wood, 0.3);
    for (let x = -w / 2 + 0.35; x < xd - 0.9; x += 0.19) m.box(x, 0.5, -0.12, 0.07, 2.05, 0.09, 'fd');
    for (let x = xd + 1; x < w / 2 - 0.3; x += 0.19) m.box(x, 0.5, -0.12, 0.07, 2.05, 0.09, 'fd');
    m.set(wood, 0.22)
      .box((-w / 2 + xd - 0.9) / 2, 0, -0.1, xd - 0.9 + w / 2, 0.5, 0.24)
      .box((xd + 1 + w / 2) / 2, 0, -0.1, w / 2 - xd - 1, 0.5, 0.24)
      .box(0, 1.5, -0.1, w - 0.5, 0.06, 0.1, '');
    for (const x of [-w / 2 + 0.15, xd - 0.95, xd + 0.95, w / 2 - 0.15]) m.set('#6a4424', 0.2).box(x, 0, -0.02, 0.24, 2.7, 0.3);
    m.set('#6a4424', 0.25).box(0, 2.55, 0, w, 0.22, 0.4);
    tex(m, 0.75).sign(X.noren[1], xd, 1.65, 0.16, 1.75, 0.85); // tiled eaves
    for (let i = 0; i < 4; i++) m.set('#3c4252', 0.07).box(0, 3.12 - i * 0.1, 0.12 + i * 0.28, w + 0.1, 0.12, 0.34);
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.36) m.set('#525a6c', 0.08).box(x, 2.8, 1.12, 0.1, 0.12, 0.12);
    m.set('#ffb860', 1.3).box(0, 2.76, 0.5, w * 0.7, 0.03, 0.1, '');
    wallB(c, 0, 3.2, w, H - 3.2, '#e8d8b8', 0.12, 0.02, 0.3);
    const s = X.H(n, '#2a1810', '#e8c888', '#7a4a24', '', false, 16);
    tex(m, 0.95).sign(s, -0.4, H - 0.72, 0.12, Math.min(w - 1.5, 4.4), 0.66);
    lantern(m, xd + 1.35, 1.75, 0.5, 0.24, 0.62, '#ffe8b8', 1.7);
    lantern(m, xd - 1.35, 1.75, 0.5, 0.24, 0.62, '#ffe8b8', 1.7);
    for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) {
      m.set('#5a6a3a', 0.16);
      for (let i = 0; i < 6; i++)
        m.bar([x + (i - 2.5) * 0.09, 0, 0.3 + (i % 2) * 0.1], [x + (i - 2.5) * 0.14, 1.9 + ((i * 0.37) % 0.6), 0.28], 0.045);
      m.set('#8a8480', 0.1).box(x, 0, 0.34, 0.7, 0.3, 0.4);
    }
    m.set('#f4f0e8', 0.5);
    lathe(
      m,
      xd + 1.2,
      0,
      0.9,
      [
        [0, 0.1],
        [0.12, 0.0],
      ],
      6,
    );
    spill(c, '#ffc070', 0.3);
    return { col: '#ffc078', p: 1.1 };
  },
  konbini(c) {
    const { m, g, X, r, w, H, k } = c,
      [ca, cb, n] = [
        ['#0f8a4a', '#ff7a20', 'ナイトマート'],
        ['#1c5ac0', '#ff3a3a', 'ムーンストア'],
        ['#e84a20', '#ffc830', 'スター２４'],
      ][k % 3];
    shell(c, '#c8ccd0');
    room(c, -w / 2 + 0.15, w / 2 - 0.15, -0.15, -5.5, {
      back: X.back.konbini,
      floor: '#d8dce0',
      wall: '#f0f6fa',
      ceil: '#e8f0f4',
      e: 0.5,
      h: 2.95,
    });
    for (let i = 0; i < 3; i++) m.set('#ffffff', 1.9).box(0, 2.9, -1 - i * 1.6, w * 0.84, 0.05, 0.2, '');
    for (let q = 0; q < 2; q++) {
      const z = -2.1 - q * 1.7;
      m.set('#98a0a8', 0.8).box(-1.2, 0, z, w - 5, 1.45, 0.5);
      tex(m, 1.5, 1, HALF).quad(
        [-w / 2 + 1.3, 0.1, z + 0.26],
        [w / 2 - 3.7, 0.1, z + 0.26],
        [w / 2 - 3.7, 1.45, z + 0.26],
        [-w / 2 + 1.3, 1.45, z + 0.26],
        [
          X.back.konbini.uv[0],
          X.back.konbini.uv[1] + 0.012,
          lerp(X.back.konbini.uv[0], X.back.konbini.uv[2], 0.6),
          X.back.konbini.uv[3] - 0.01,
        ],
      );
    }
    m.set('#f4f4f4', 0.9).box(w / 2 - 1.9, 0, -2.6, 0.8, 1, 3);
    m.set(ca, 0.7).box(w / 2 - 2.32, 0.3, -2.6, 0.05, 0.4, 3);
    person(m, w / 2 - 1.2, 0, -2.4, -Q, { coat: ca, e: 0.7 });
    person(m, -w / 2 + 2.4, 0, -0.9, Math.PI + 0.1, { ...folk(r), e: 0.6 });
    person(m, -w / 2 + 3.6, 0, -0.8, 0, { ...folk(r), e: 0.6, raise: 1 }); // magazine rack in the window
    m.set('#c8ccd4', 0.7).box(-w / 2 + 3, 0, -0.45, 4.4, 0.6, 0.35);
    for (let i = 0; i < 16; i++)
      m.set(pick(r, ['#e84a5a', '#3a7ad0', '#ffd040', '#f4f4f4', '#30a878', '#f08ab0']), 1).box(
        -w / 2 + 0.95 + i * 0.27,
        0.62 + (i % 2) * 0.2,
        -0.42 - (i % 2) * 0.1,
        0.23,
        0.34,
        0.03,
      );
    m.set('#8a9098', 0.3);
    const nx = Math.round(w / 1.7);
    for (let i = 0; i <= nx; i++) m.box(lerp(-w / 2 + 0.1, w / 2 - 0.1, i / nx), 0, 0, 0.07, 2.95, 0.12);
    m.box(0, 0.04, 0, w, 0.1, 0.14).box(0, 2.2, 0, w, 0.05, 0.1);
    for (let i = 0; i < 3; i++) sheen(g, -w / 2 + 1 + i * 3.4, 0.1, 2.9, 0.7, 0.05);
    tex(m, 1)
      .sign(X.post[k % 12], -w / 2 + 0.75, 1.35, 0.03, 0.7)
      .sign(X.post[(k + 5) % 12], w / 2 - 0.7, 1.35, 0.03, 0.7);
    wallB(c, 0, 2.95, w, H - 2.95, '#a8b2bc', 0.5, 0.3, 0.8);
    m.set('#b8c0c8', 1.05).box(0, 3.0, 0.32, w, 0.62, 0.06);
    m.set(ca, 1.2).box(0, 3.06, 0.36, w, 0.2, 0.05);
    m.set(cb, 1.6).box(0, 3.3, 0.36, w, 0.1, 0.05);
    const s = X.H(n, '#ffffff', ca, cb, '', false, 32);
    tex(m, 1.15).sign(s, 0, 2.98, 0.42, Math.min(6.4, w - 3), 0.72);
    m.set('#ffffff', 1.1).box(0, 2.93, 0.5, w * 0.9, 0.04, 0.3, '');
    m.set('#4a86c0', 0.3)
      .box(w / 2 - 1.3, 0, 0.75, 0.5, 0.85, 0.5)
      .set('#d8583a', 0.3)
      .box(w / 2 - 1.85, 0, 0.75, 0.5, 0.85, 0.5)
      .set('#e8e8ea', 0.4)
      .box(-w / 2 + 0.9, 0, 0.75, 1.3, 0.8, 0.7)
      .set('#5ab0e0', 0.9)
      .box(-w / 2 + 0.9, 0.8, 0.75, 1.2, 0.06, 0.6);
    spill(c, '#d4e6ff', 0.6, w, 5);
    halo(g, 0, 2.2, 1, w + 4, 5, '#c8e0ff', 0.06);
    return { col: '#dcebff', p: 0.95 };
  },
  record(c) {
    const { m, g, X, r, w, H, k } = c,
      col = ['#d8582c', '#2a8a86', '#5a3a7a'][k % 3],
      n = ['レコード 夜盤堂', 'レコード社 トーン', '中古盤 ハーモニー'][k % 3];
    shell(c, col);
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.2, -4.6, { back: X.back.record, floor: '#7a5a48', wall: '#c88a50', ceil: '#ffe8c0', e: 0.9 });
    m.set('#fff4d8', 3)
      .box(0, 2.9, -1.8, w * 0.7, 0.05, 0.14, '')
      .box(0, 2.9, -3.2, w * 0.7, 0.05, 0.14, '');
    for (let q = 0; q < 2; q++) {
      const z = -1.5 - q * 1.5;
      m.set('#8a5a34', 0.5).box(-0.6, 0, z, w - 3, 0.85, 0.8);
      for (let x = -w / 2 + 1.1; x < w / 2 - 2.2; x += 0.14)
        m.set(pick(r, ['#e84a5a', '#f0e0c8', '#2ab0a8', '#f0b040', '#2a2a4a', '#d86aa0']), 0.8).box(x, 0.85, z, 0.06, 0.26, 0.62, 'd');
    }
    person(m, -0.8, 0, -0.75, Math.PI + 0.1, { ...folk(r), e: 0.5 });
    person(m, 1, 0, -2.3, -0.2, { ...folk(r), e: 0.5 });
    const xd = w / 2 - 1.3;
    wallB(c, -0.75, 0, w - 2.5, 0.5, col, 0.15);
    for (const x of [-w / 2 + 0.15, xd - 0.85, w / 2 - 0.15]) wallB(c, x, 0, 0.3, 2.9, '#f0e0c0', 0.2, 0.06, 0.36);
    m.set('#2a2030', 0.2).box((xd - 0.85 - w / 2) / 2, 2.2, -0.03, w - 2.5, 0.06, 0.08);
    for (let i = 0; i < 5; i++) {
      const a = X.back.record,
        x = -w / 2 + 0.9 + (i * (w - 3.4)) / 4,
        u = a.uv[0] + (((i * 2) % 9) * 21) / 2048 + 3 / 2048;
      tex(m, 1.05).quad(
        [x - 0.3, 0.62, -0.12],
        [x + 0.3, 0.62, -0.12],
        [x + 0.3, 1.22, -0.16],
        [x - 0.3, 1.22, -0.16],
        [u, a.uv[3] - 22 / 2048, u + 18 / 2048, a.uv[3] - 4 / 2048],
      );
    }
    wallB(c, 0, 2.85, w, H - 2.85, '#1c1424', 0.2, 0.16, 0.5);
    const s = X.H(n, '#fff0c0', '#1c1424', col, '', false, 16);
    tex(m, 1.7).sign(s, 0.5, 3.02, 0.19, Math.min(w - 1.8, 5), 0.78);
    neon(m, 'disc', -w / 2 + 0.75, 2.95, 0.24, 0.95, NEON.teal);
    neon(m, 'notes', w / 2 - 0.7, H + 0.15, 0.3, 1.5, NEON.pink, { r: 0.045 });
    m.set('#17121c').box(w / 2 - 0.7, H, 0.24, 1.4, 1.75, 0.06);
    halo(g, w / 2 - 0.7, H + 0.9, 0.34, 3, 3.4, NEON.pink, 0.35);
    awning(m, 0, 2.86, 0.2, w - 0.2, 0.9, 0.3, [col, '#f0e0c0'], { e: 0.3 });
    sheen(g, -w / 2 + 1, 0.6, 2.6);
    m.set('#8a5a34', 0.3).box(-w / 2 + 1.1, 0, 0.9, 1.3, 0.7, 0.6);
    for (let i = 0; i < 8; i++)
      m.set(pick(r, ['#e84a5a', '#f0e0c8', '#2ab0a8', '#f0b040']), 0.5).box(-w / 2 + 0.6 + i * 0.14, 0.7, 0.9, 0.05, 0.28, 0.5);
    tex(m, 0.9).sign(X.post[3], xd, 1.2, -0.1, 0.8);
    spill(c, '#ffc890', 0.36);
    return { col: '#ffc088', p: 1.2 };
  },
  pachinko(c) {
    const { m, g, X, r, w, H, k } = c,
      n = ['パチンコ 大銀座', 'パチンコ エース', 'パチンコ 宝船'][k % 3],
      col = ['#c8202e', '#d04a14', '#b01846'][k % 3];
    shell(c, '#6a2434');
    room(c, -w / 2 + 0.3, w / 2 - 0.3, -0.6, -5, {
      back: X.back.pachinko,
      floor: '#a83a34',
      wall: '#e8c8a0',
      ceil: '#e8c890',
      e: 0.5,
      h: 3.1,
    });
    for (let i = 0; i < 4; i++) m.set(['#ffffff', '#ff5a9a', '#ffe060', '#5ae0ff'][i], 2.4).box(0, 3.04, -1.1 - i, w * 0.9, 0.05, 0.14, '');
    const rows = Math.floor(w / 3);
    for (let i = 0; i < rows; i++) {
      const x = -w / 2 + 1.9 + i * 3;
      m.set('#a89c94', 0.5).box(x, 0, -3, 0.5, 2.3, 3);
      for (let q = 0; q < 4; q++)
        for (const sg of [-1, 1]) {
          m.set(pick(r, ['#ff4a5a', '#3a9aff', '#ffc030', '#40e0a0', '#f070c0']), 0.8).box(
            x + sg * 0.27,
            0.85,
            -1.75 - q * 0.58,
            0.04,
            1,
            0.48,
            sg > 0 ? 'lfdt' : 'rfdt',
          );
          m.set('#ffe8a0', 0.9).box(x + sg * 0.295, 1.1, -1.75 - q * 0.58, 0.03, 0.5, 0.32, sg > 0 ? 'lfdt' : 'rfdt');
        }
      if (i % 2 === 0) person(m, x + 0.85, -0.05, -1.9, -Q, { ...folk(r), e: 0.6, sit: 1 });
      if (r() < 0.6) person(m, x - 0.85, -0.05, -2.5, Q, { ...folk(r), e: 0.6, sit: 1 });
    }
    for (let i = 0; i <= rows; i++) {
      const x = lerp(-w / 2 + 0.3, w / 2 - 0.3, i / rows);
      m.set('#b88a48', 0.35, 0.3).cyl(x, 0, -0.2, 0.2, 0.2, 3.1, 9, false);
      bulbs(m, [x, 0.3, 0.03], [x, 3, 0.03], 8, i % 2 ? '#ffe080' : '#ff6a9a', 3);
    }
    const top = H + 1.6;
    wallB(c, 0, 3.05, w, top - 3.05, col, 0.3, 0.5, 1);
    m.set('#ffe0a0', 0.9)
      .box(0, 3.05, 0.54, w, 0.12, 0.1)
      .box(0, top - 0.14, 0.54, w, 0.14, 0.1);
    const s = X.H(n, '#fff8e0', '', '#ffd040', '', true, 32);
    tex(m, 1.6).sign(s, 0, 3.4, 0.56, Math.min(w - 2.4, 9.5), top - 3.85);
    bulbs(m, [-w / 2, 3.22, 0.6], [w / 2, 3.22, 0.6], Math.round(w * 1.6), '#ffe08a', 3);
    bulbs(m, [w / 2, top - 0.26, 0.6], [-w / 2, top - 0.26, 0.6], Math.round(w * 1.6), '#ffe08a', 3);
    for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) {
      neon(m, 'star', x + (x < 0 ? 0.3 : -0.3), 3.75, 0.6, 1.1, NEON.gold, { r: 0.05 });
    }
    m.set('#ffe0b0', 1.6).box(0, 3.0, 0.1, w * 0.94, 0.05, 0.7, '');
    halo(g, 0, 4.2, 0.7, w + 3, 5, col, 0.16);
    for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) {
      m.set('#d8b070', 0.3)
        .bar([x - 0.4, 0, 1.1], [x, 2.3, 0.95], 0.06)
        .bar([x + 0.4, 0, 1.1], [x, 2.3, 0.95], 0.06);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 26) * 0.55;
        m.set(pick(r, ['#ff4a5a', '#ffd040', '#ffffff', '#ff8ac0']), 0.75).box(
          x + Math.cos(a) * q,
          1.65 + Math.sin(a) * q,
          1.06 + (i % 3) * 0.03,
          0.16,
          0.16,
          0.1,
          'f',
        );
      }
    }
    spill(c, '#ff8a70', 0.4, w, 5);
    return { col: '#ff8a68', p: 1.05, top };
  },
  flower(c) {
    const { m, g, X, r, w, H, k } = c,
      n = ['花 みどり', '花屋 すずらん', '生花 春日'][k % 3];
    shell(c, '#3a5a44');
    room(c, -w / 2 + 0.15, w / 2 - 0.15, -0.1, -4, { back: X.back.flower, floor: '#8a8a80', wall: '#9ab888', ceil: '#fff4d8', e: 0.85 });
    m.set('#fff6dc', 3)
      .box(0, 2.85, -1.2, w * 0.75, 0.05, 0.16, '')
      .box(0, 2.85, -2.8, w * 0.75, 0.05, 0.16, '');
    person(m, 0.8, 0, -2, 0.2, { coat: '#d8704a', apron: '#3a8a5a', long: 1, e: 0.55 });
    m.set('#a87848', 0.5).box(w / 2 - 1.2, 0, -2.8, 1.4, 0.95, 0.7);
    const FL = ['#ff4a5a', '#ffd23c', '#fff6ee', '#ff86bc', '#ff8a2c', '#c868e0', '#ff6a8a'];
    for (let row = 0; row < 4; row++)
      for (let x = -w / 2 + 0.5; x < w / 2 - 0.4; x += 0.66) {
        if (row < 2 && Math.abs(x - 0.6) < 0.7) continue;
        const z = -1.2 + row * 0.55,
          y = [0.75, 0.5, 0.28, 0][row],
          cc = FL[(r() * 7) | 0],
          e = [0.6, 0.55, 0.4, 0.3][row];
        m.set(['#8a9aa0', '#d8d0c0', '#5a7a8a'][(r() * 3) | 0], e * 0.7);
        lathe(
          m,
          x,
          y,
          z,
          [
            [0, 0.13],
            [0.32, 0.19],
          ],
          5,
        );
        m.set('#3a8a48', e * 0.7);
        lathe(
          m,
          x,
          y + 0.3,
          z,
          [
            [0, 0.16],
            [0.26, 0.22],
          ],
          5,
        );
        m.set(cc, e * 1.5);
        for (let i = 0; i < 4; i++) {
          const a = i * 2.4 + r(),
            q = i ? 0.12 + r() * 0.08 : 0;
          m.box(x + Math.cos(a) * q, y + 0.52 + r() * 0.16, z + Math.sin(a) * q, 0.16, 0.12, 0.15, 'fd');
        }
      }
    m.set('#7a6a50', 0.3)
      .box(0, 0, -1.2, w - 0.4, 0.75, 0.5)
      .box(0, 0, -0.65, w - 0.4, 0.5, 0.55)
      .box(0, 0, -0.1, w - 0.4, 0.28, 0.5);
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) wallB(c, x, 0, 0.24, 2.9, '#e8e4d0', 0.2, 0.05, 0.3);
    wallB(c, 0, 2.85, w, H - 2.85, '#24523c', 0.16, 0.1, 0.4);
    awning(m, 0, 2.95, 0.1, w - 0.1, 1.4, 0.5, ['#2f8a54', '#f4f0dc'], { e: 0.32 });
    const s = X.H(n, '#fff8e0', '#1c5a38', '#8ae0a0', '', false, 16);
    tex(m, 1.2).sign(s, 0, 3.02, 0.14, Math.min(w - 1, 4), 0.72);
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.8 + (i * (w - 1.6)) / 3;
      m.set('#3a8a4a', 0.35);
      lathe(
        m,
        x,
        1.95,
        0.7,
        [
          [0, 0.05],
          [0.12, 0.2],
          [0.3, 0.16],
        ],
        6,
      );
      m.set(FL[i], 0.7)
        .box(x - 0.08, 2.1, 0.84, 0.12, 0.1, 0.1)
        .box(x + 0.1, 2.04, 0.82, 0.1, 0.1, 0.1);
    }
    spill(c, '#ffe0a8', 0.42);
    return { col: '#ffdca0', p: 1.4 };
  },
  izakaya(c) {
    const { m, g, X, r, w, H, k } = c,
      wood = '#6a3a20',
      n = ['居酒屋 よいどれ', '炉端焼 北の灯', '酒処 おかめ', '焼鳥 鳥勝'][k % 4];
    shell(c, '#4a2a1c');
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.25, -4, { back: X.back.izakaya, floor: '#5a3420', wall: '#a8602c', ceil: '#c87a38', e: 0.9 });
    for (let i = 0; i < Math.floor(w / 2.6); i++) {
      const x = -w / 2 + 1.6 + i * 2.5;
      m.set('#c88848', 0.7).box(x, 0.62, -1.6, 1.3, 0.08, 0.9).set('#6a3a1c', 0.4).box(x, 0, -1.6, 0.9, 0.62, 0.5);
      m.set('#ffd050', 1.1)
        .cyl(x - 0.25, 0.7, -1.5, 0.07, 0.07, 0.17, 6)
        .cyl(x + 0.3, 0.7, -1.7, 0.07, 0.07, 0.17, 6);
      person(m, x - 0.8, -0.12, -1.6, Q, { ...folk(r), e: 0.42, sit: 1, raise: r() < 0.4 });
      person(m, x + 0.8, -0.12, -1.6, -Q, { ...folk(r), e: 0.42, sit: 1, raise: r() < 0.4 });
      pendant(m, x, 2.0, -1.6, 3, '#ffb050', '#a03018', 0.22);
    }
    const xd = -w * 0.2;
    m.set(wood, 0.25);
    for (const x of [-w / 2 + 0.15, xd - 0.9, xd + 0.9, w / 2 - 0.15]) m.box(x, 0, 0, 0.26, 2.75, 0.34);
    m.box((xd + 0.9 + w / 2) / 2, 0, -0.05, w / 2 - xd - 1, 0.8, 0.2).box(0, 2.5, 0, w, 0.22, 0.36);
    for (let i = 1; i < 6; i++) m.box(lerp(xd + 0.9, w / 2 - 0.15, i / 6), 0.8, -0.04, 0.06, 1.75, 0.08);
    tex(m, 0.75).sign(X.noren[k % 4 === 3 ? 3 : 2], xd, 1.62, 0.18, 1.75, 0.8);
    wallB(c, 0, 2.7, w, H - 2.7, '#3a2018', 0.15, 0.08, 0.4);
    const s = X.H(n, '#fff0d0', '#7a1c14', '#ffb050', '', false, 32);
    tex(m, 1.3).sign(s, 0, 2.95, 0.14, Math.min(w - 0.6, 6.6), H - 3.1);
    const nl = Math.floor(w / 0.8);
    for (let i = 0; i < nl; i++) {
      const x = -w / 2 + 0.45 + (i * (w - 0.9)) / (nl - 1);
      lantern(m, x, 2.2, 0.55, 0.22, 0.5, i % 3 === 1 ? '#fff0c8' : '#ff3c1e', 1.45);
    }
    m.set('#241418').box(0, 2.78, 0.55, w - 0.3, 0.05, 0.05);
    lantern(m, w / 2 - 0.55, 0.75, 0.9, 0.42, 1.05, '#ff3a1c', 1.3);
    tex(m, 1.5).sign(X.lan[k % 2 ? 2 : 0], w / 2 - 0.55, 1.02, 1.33, 0.74, 0.46);
    for (let i = 0; i < 5; i++)
      m.set(['#c89030', '#d8b860', '#a83a28'][i % 3], 0.2).box(
        -w / 2 + 0.5 + (i % 2) * 0.55,
        Math.floor(i / 2) * 0.32,
        0.55,
        0.5,
        0.3,
        0.38,
      );
    for (let i = 0; i < 3; i++) {
      const x = xd + 1.7 + i * 0.8;
      if (x > w / 2 - 1.2) break;
      lathe(
        m.set('#f0e8d0', 0.4),
        x,
        0,
        0.6,
        [
          [0, 0.3],
          [0.3, 0.36],
          [0.6, 0.3],
          [0.62, 0.05],
        ],
        9,
      );
      m.set('#c02a20', 0.6).box(x, 0.2, 0.94, 0.3, 0.22, 0.04);
    }
    halo(g, 0, 2.4, 0.8, w + 1.4, 2.4, '#ff5a24', 0.16);
    spill(c, '#ff8038', 0.46);
    c.steam?.(-1, 3.2, 0.5);
    return { col: '#ff8040', p: 1.15 };
  },
  drug(c) {
    const { m, g, X, r, w, H, k } = c,
      gr = '#18a058',
      n = ['くすり 六本木薬局', 'ドラッグ ミネ', '薬局 健康堂'][k % 3];
    shell(c, '#c0c8c0');
    room(c, -w / 2 + 0.15, w / 2 - 0.15, -0.1, -4.6, { back: X.back.drug, floor: '#d0d4cc', wall: '#d8ead8', ceil: '#e8f0e8', e: 0.6 });
    m.set('#ffffff', 3.6)
      .box(0, 2.86, -1.2, w * 0.8, 0.05, 0.18, '')
      .box(0, 2.86, -2.8, w * 0.8, 0.05, 0.18, '');
    for (let q = 0; q < 2; q++) {
      const x = -w / 2 + 2 + q * 3;
      m.set('#f0f0ea', 0.8).box(x, 0, -1.7, 1.8, 1.2, 0.8);
      for (let i = 0; i < 18; i++)
        m.set(pick(r, ['#ff4a4a', '#2a9a5a', '#ffd040', '#3a80d0', '#ffffff', '#ff8ab0']), 1).box(
          x - 0.75 + (i % 6) * 0.3,
          [0.3, 0.7, 1.2][(i / 6) | 0],
          -1.26 - (i > 11 ? 0.3 : 0),
          0.24,
          0.26,
          0.1,
        );
    }
    m.set('#f8f8f8', 0.9).box(w / 2 - 1.5, 0, -3, 1.6, 1, 0.7);
    person(m, w / 2 - 1.5, 0, -3.7, 0, { coat: '#ffffff', e: 0.75 });
    person(m, 0.8, 0, -1.1, 2.4, { ...folk(r), e: 0.5 });
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.9 + i * 1.15;
      m.set('#ffe040', 0.7).box(x, 0, 0.5, 0.95, 0.6, 0.7);
      for (let j = 0; j < 6; j++)
        m.set(pick(r, ['#ffffff', '#ff6a6a', '#5ab0ff', '#8ae0a0']), 0.7).box(
          x - 0.3 + (j % 3) * 0.3,
          0.6,
          0.35 + ((j / 3) | 0) * 0.3,
          0.26,
          0.2,
          0.26,
        );
    }
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) wallB(c, x, 0, 0.24, 2.95, '#f4f8f4', 0.3, 0.06, 0.3);
    wallB(c, 0, 2.9, w, H - 2.9, '#98a89c', 0.3, 0.4, 0.8);
    const s = X.H(n, '#ffffff', gr, '#d8ffe0', '', false, 32);
    tex(m, 1.4).sign(s, -0.3, 3.0, 0.44, Math.min(w - 1.8, 6), H - 3.15);
    m.set('#ffe030', 1.2).box(0, 2.88, 0.46, w, 0.1, 0.06);
    m.set('#30f080', 3.4)
      .box(w / 2 - 0.65, 3.35, 0.46, 0.72, 0.22, 0.08)
      .box(w / 2 - 0.65, 3.1, 0.46, 0.22, 0.72, 0.08);
    for (let i = 0; i < 4; i++) tex(m, 1).sign(X.menu[3], -w / 2 + 1.2 + (i * (w - 2.4)) / 3, 2.2, 0.3, 0.42);
    halo(g, w / 2 - 0.65, 3.4, 0.6, 3, 3, '#30f080', 0.3);
    spill(c, '#e8ffe8', 0.55);
    return { col: '#e4ffe0', p: 1.25 };
  },
  disco(c) {
    const { m, g, X, r, w, H, k } = c,
      n = ['MOEBIUS', 'ZODIAC', 'LUNA PARK'][k % 3].replace('X', 'X'),
      n2 = n === 'ZODIAC' ? 'ZODIAC' : n === 'LUNA PARK' ? 'LUNA' : 'MIRAGE',
      A = [NEON.pink, NEON.violet, NEON.cyan][k % 3],
      B = [NEON.cyan, NEON.gold, NEON.pink][k % 3],
      top = H + 3.4;
    shell(c, '#241830', top);
    room(c, -2.6, 2.6, -1.2, -7, { back: X.back.disco, floor: '#7a2a6a', wall: '#8a2a7a', ceil: '#4a1a5a', e: 0.95, h: 3.2 });
    for (let i = 0; i < 6; i++) {
      m.set([A, B][i % 2], 2.6, 0, 6, i / 6).box(0, 0.16 * i, -2.6 - i * 0.55, 5, 0.04, 0.05, '');
      m.set('#4a1a4a', 0.4).box(0, 0, -2.9 - i * 0.55, 5.1, 0.16 * i + 0.001, 0.55, 'd');
    }
    m.set('#ffffff', 1.1);
    lathe(
      m,
      0,
      2.2,
      -3.4,
      [
        [0, 0.05],
        [0.12, 0.3],
        [0.38, 0.4],
        [0.64, 0.3],
        [0.76, 0.05],
      ],
      8,
    ); // portal frames of neon
    for (let i = 0; i < 4; i++) {
      const q = 2.7 + i * 0.42,
        h = 3.1 + i * 0.42;
      tube2(
        m.set(i % 2 ? B : A, 4.4, 0, 6, i / 4),
        [
          [-q, 0, 0.1 - i * 0.02],
          [-q, h, 0.1 - i * 0.02],
          [q, h, 0.1 - i * 0.02],
          [q, 0, 0.1 - i * 0.02],
        ],
        0.045,
      );
    }
    for (const sg of [-1, 1]) {
      const x = sg * (w / 4 + 1.25),
        ww = w / 2 - 2.5;
      wallB(c, x, 0, ww, top, '#2a1838', 0.12, 0, 0.3);
      for (let i = 0; i < Math.floor(ww / 0.5); i++)
        grad(
          m,
          [x - ww / 2 + 0.1 + i * 0.5, 0.2, 0.06],
          [x - ww / 2 + 0.4 + i * 0.5, 0.2, 0.06],
          [x - ww / 2 + 0.4 + i * 0.5, top - 0.3, 0.06],
          [x - ww / 2 + 0.1 + i * 0.5, top - 0.3, 0.06],
          [A, 0.55],
          ['#2a1838', 0.06],
        );
    }
    wallB(c, 0, 3.4, 5.1, top - 3.4, '#1c1028', 0.1, 0, 0.3);
    neonText(m, n2, 0, 5.3, 0.22, 1.35, B, { r: 0.055, emit: 5 });
    neonText(m, 'DISCO', 0, 4.35, 0.2, 0.62, A, { r: 0.04 });
    halo(g, 0, 5.5, 0.3, 10, 5, A, 0.4);
    neon(m, 'star', -w / 2 + 1.2, 5, 0.24, 1.3, NEON.gold, { seed: 0.1, r: 0.045 });
    neon(m, 'heel', w / 2 - 1.3, 5, 0.24, 1.2, NEON.red, { r: 0.045 });
    m.set('#c02040', 0.5).box(0, 0.01, 1.4, 2.4, 0.02, 3.2);
    for (let i = 0; i < 4; i++)
      for (const sg of [-1, 1]) {
        const z = 0.7 + i * 0.8;
        m.set('#e8c060', 0.7).cyl(sg * 1.35, 0, z, 0.04, 0.04, 0.95, 6);
        m.set('#e8c060', 1).box(sg * 1.35, 0.95, z, 0.1, 0.1, 0.1);
        if (i)
          m.set('#c82040', 0.6)
            .bar([sg * 1.35, 0.85, z], [sg * 1.35, 0.66, z - 0.4], 0.05)
            .bar([sg * 1.35, 0.66, z - 0.4], [sg * 1.35, 0.85, z - 0.8], 0.05);
      }
    person(m, 1.7, 0, 0.5, 0.1, { coat: '#17141f', legs: '#17141f', h: 1.1, e: 0.25 });
    for (let i = 0; i < 9; i++) {
      const f = folk(r);
      person(m, -1.95 - i * 0.62, 0, 0.75 + (i % 2) * 0.25, Q + (r() - 0.5) * 1.6, {
        ...f,
        coat: pick(r, ['#ff4a7a', '#2ab0c0', '#f0c040', '#e8e0f0', '#7a3ac0', '#e86a30']),
        dress: i % 2,
        long: i % 2,
        bag: 0,
        e: 0.2,
      });
      if (-1.95 - i * 0.62 < -w / 2 + 0.6) break;
    }
    spill(c, A, 0.5, w, 4.8);
    return { col: A, p: 1.7, top };
  },
  hotel(c) {
    const { m, g, X, r, w, H, k } = c,
      n = ['ホテル ルミエール六本木', 'ホテル 青い鳥', 'ホテル アストリア東京'][k % 3],
      st = '#c8a878';
    shell(c, st, H + 0.8);
    const h = H + 0.3;
    room(c, -w / 2 + 1.4, w / 2 - 1.4, -0.5, -7, { back: X.back.hotel, floor: '#c8a070', wall: '#d8b080', ceil: '#ffe8c0', e: 0.85, h });
    for (const x of [-2.6, 2.6]) {
      m.set('#fff0d0', 2.2);
      lathe(
        m,
        x,
        h - 1.3,
        -3,
        [
          [0, 0.05],
          [0.2, 0.5],
          [0.45, 0.62],
          [0.7, 0.2],
        ],
        9,
      );
      m.set('#ffd890', 1.4).box(x, h - 0.6, -3, 0.05, 0.6, 0.05);
    }
    m.set('#a83a3a', 0.5).box(-3.2, 0, -4, 1.7, 0.75, 0.7).box(3.2, 0, -4, 1.7, 0.75, 0.7);
    person(m, 1, 0, -5.6, 0, { coat: '#2a2a3a', e: 0.5 });
    m.set('#d8b070', 0.5).cyl(0, 0, -0.8, 1.05, 1.05, 2.5, 12, false).set('#8a5a30', 0.3).cyl(0, 2.5, -0.8, 1.2, 1.2, 0.3, 12);
    for (let i = 0; i < 4; i++)
      m.move(0, 0.1, -0.1, 0)
        .set('#ffe0a8', 0.9)
        .box(-0.75 + i * 0.5, 0, 0.36 - Math.abs(i - 1.5) * 0.12, 0.4, 2.3, 0.03)
        .pop();
    for (const sg of [-1, 1]) {
      for (const q of [1.5, w / 2 - 1.1]) {
        m.set(st, 0.22).box(sg * q, 0, 0.1, 0.7, h, 0.7);
        m.set('#8a6a48', 0.2).box(sg * q, 0, 0.1, 0.84, 0.4, 0.84);
      }
      wallB(c, sg * (w / 2 - 0.35), 0, 0.7, h, st, 0.2, 0.1, 0.5);
      for (let i = 1; i < 4; i++) m.set('#8a6a3c', 0.4).box(sg * lerp(1.85, w / 2 - 1.45, i / 4), 0, -0.3, 0.06, h, 0.08);
      lathe(
        m.set('#ffd890', 2.4),
        sg * 1.5,
        2.2,
        0.62,
        [
          [0, 0.08],
          [0.15, 0.18],
          [0.35, 0.16],
          [0.42, 0.05],
        ],
        7,
      );
      plant(m, sg * 2.2, 0.9, r, 1.7, '#d8c8a8', '#3f7a48', 0.25);
    }
    wallB(c, 0, h, w, H + 0.8 - h, st, 0.22, 0.16, 0.5);
    m.set('#5a1c24', 0.35).box(0, h - 0.55, 1.7, 5, 0.5, 3.2, '');
    m.set('#ffd890', 1.2)
      .box(0, h - 0.55, 3.32, 5.04, 0.08, 0.06)
      .box(0, h - 0.12, 3.32, 5.04, 0.07, 0.06);
    for (let i = 0; i < 12; i++) m.set('#ffe0a0', 4).box(-2.2 + (i % 6) * 0.88, h - 0.6, 1 + ((i / 6) | 0) * 1.4, 0.16, 0.05, 0.16, '');
    const s = X.H(n, '#ffe8b8', '#4a141c', '#e8b860', '', false, 16);
    tex(m, 1.3).sign(s, 0, h - 0.53, 3.33, 4.6, 0.46);
    for (const x of [-2.3, 2.3]) m.set('#d8a850', 0.6).cyl(x, 0, 3.1, 0.07, 0.07, h - 0.55, 7, false);
    m.set('#a02430', 0.3).box(0, 0.015, 1.9, 2.6, 0.02, 3.6);
    person(m, 1.9, 0, 2.2, 0.2, { coat: '#8a1c2a', legs: '#1c1824', hat: '#8a1c2a', e: 0.25 });
    person(m, -1.2, 0, 1.6, 2.7, { ...folk(r), bag: '#5a3a24', e: 0.15 });
    spill(c, '#ffd090', 0.5, w, 5);
    return { col: '#ffd090', p: 1.7, top: H + 0.8 };
  },
  shutter(c) {
    const { m, g, X, r, w, H, k } = c,
      col = ['#6a7480', '#7a6a58', '#56706a'][k % 3],
      n = ['貸店舗', '山田時計店', '洋品 ナカムラ', '不動産'][k % 4];
    shell(c, '#4a4450');
    const x1 = w / 2 - 1.5;
    for (let y = 0; y < 2.8; y += 0.2)
      grad(
        m,
        [-w / 2 + 0.3, y, -0.22],
        [x1, y, -0.22],
        [x1, y + 0.13, -0.2],
        [-w / 2 + 0.3, y + 0.13, -0.2],
        [col, 0.04 + y * 0.035],
        [col, 0.1 + y * 0.05],
        0.15,
      );
    m.set('#2a2630', 0.05).box((x1 - w / 2) / 2, 0, -0.3, x1 + w / 2, 2.85, 0.1);
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + 1 + i * 1.05;
      if (x > x1 - 0.5) break;
      m.move(x, 0, -0.17, 0, 0, (r() - 0.5) * 0.12);
      tex(m, 0.32).sign(X.post[(k * 5 + i * 3) % 12], 0, 0.95 + r() * 0.3, 0, 0.72);
      m.pop();
    }
    for (const x of [-w / 2 + 0.15, x1 + 0.1, w / 2 - 0.15]) wallB(c, x, 0, 0.3, 2.9, '#6a5a58', 0.07, 0.04, 0.3);
    door(m, w / 2 - 0.75, 0, -0.1, 0.95, 2.2, '#4a5a64', '#ffc880', 0.1);
    m.set('#e8f0ff', 2.6).box(w / 2 - 0.75, 2.45, 0.12, 0.6, 0.1, 0.12, '');
    wallB(c, 0, 2.85, w, H - 2.85, '#5a4e54', 0.08, 0.06, 0.36);
    const s = X.H(n, '#3a2a20', '#d8c8a8', '#8a7a60', '', false, 16);
    tex(m, 0.3).sign(s, -0.5, 3.05, 0.09, Math.min(w - 2, 3.6), 0.7);
    awning(m, (x1 - w / 2) / 2, 2.95, 0.08, x1 + w / 2 - 0.4, 0.5, 0.4, ['#5a5a60', '#8a8478'], { e: 0.06 });
    g.set('#e8f0ff', 0.16).quad([w / 2 - 1.7, 0.1, 0.1], [w / 2 + 0.1, 0.1, 0.1], [w / 2 - 0.45, 2.5, 0.1], [w / 2 - 1.05, 2.5, 0.1]);
    c.vend?.(-w / 2 + 0.75, 2);
    m.set('#8a7a5a', 0.06)
      .box(w / 2 - 1.75, 0, 0.4, 0.6, 0.45, 0.45)
      .box(w / 2 - 1.7, 0.45, 0.4, 0.5, 0.35, 0.4);
    return { col: '#cfe0ff', p: 0.7 };
  },
  bars(c) {
    const { m, g, X, r, w, H, k } = c,
      col = ['#7a3040', '#3a4a6a', '#8a6038', '#4a3a5a', '#356058'][k % 5],
      glow = [NEON.pink, NEON.amber, NEON.teal, NEON.red, NEON.violet][k % 5];
    shell(c, col);
    const xs = w * 0.22; // lit stair hall on one side, a basement bar door on the other
    room(c, xs - 1.1, xs + 1.1, -0.1, -5, { back: X.front[k % 10], floor: '#8a7060', wall: '#d8b088', ceil: '#fff4d8', e: 0.8, h: 2.8 });
    for (let i = 0; i < 9; i++) m.set('#a89080', 0.5).box(xs, 0, -1.4 - i * 0.3, 2.1, 0.18 * (i + 1), 0.3, 'd');
    m.set('#fff4e0', 3.4).box(xs, 2.74, -1.6, 1.2, 0.05, 0.2, '');
    m.set('#d8a850', 0.6).bar([xs + 1, 0.95, -1.2], [xs + 1, 2.5, -4], 0.05);
    person(m, xs - 0.3, 0, -0.9, Math.PI, { ...folk(r), e: 0.3 });
    const xb = -w * 0.24,
      ww = w / 2 + xs - 1.3;
    wallB(c, xb, 0, ww, 2.9, col, 0.1, 0.02, 0.25);
    m.set('#120c14', 0.1).box(xb + ww / 2 - 0.95, 0, 0.0, 1.2, 2.3, 0.14);
    door(m, xb + ww / 2 - 0.95, 0, 0.06, 1, 2.2, ['#8a2430', '#2a3a6a', '#5a2a18', '#24604e'][k % 4], glow);
    awning(m, xb + ww / 2 - 0.95, 2.72, 0.04, 1.7, 0.85, 0.32, [glow], { e: 0.4, n: 4 });
    if (ww > 3) {
      m.set('#ffb860', 1).box(xb - ww / 2 + 0.85, 1.0, 0.03, 1.1, 1.2, 0.03);
      m.set('#241420', 0.1)
        .box(xb - ww / 2 + 0.85, 1.58, 0.06, 1.2, 0.06, 0.04)
        .box(xb - ww / 2 + 0.85, 1.0, 0.06, 0.06, 1.2, 0.04);
    }
    for (let i = 0; i < 7; i++) {
      const s = X.H(['バー雫', 'クラブ蘭', '灯', 'ルナ', '小夜子', '月影', '夜会'][(i + k) % 7], ...VCOL[(i * 3 + k) % 14].slice(0, 3));
      tex(m, 1).sign(s, xs - 1.42, 0.75 + i * 0.28, 0.16, 0.5, 0.25);
    }
    m.set('#2a2230', 0.1).box(xs - 1.42, 0.68, 0.06, 0.6, 2.05, 0.16);
    wallB(c, w / 2 - 0.2, 0, 0.4, 2.9, col, 0.1, 0.06, 0.3);
    wallB(c, 0, 2.85, w, H - 2.85, col, 0.13, 0.08, 0.4);
    const sb = X.H(
      ['地下一階 バー', '会員制 倶楽部', 'スナック街', '酒場ビル', '第三 夜光ビル'][k % 5],
      ...VCOL[[4, 12, 9, 0, 3][k % 5]].slice(0, 3),
      '',
      false,
      16,
    );
    tex(m, 1.25).sign(sb, -0.2, 3.0, 0.12, Math.min(w - 1, 4.6), 0.74);
    neon(m, ['cocktail', 'moon', 'note', 'heart', 'cat'][k % 5], xb - ww / 2 + 0.75, 1.15, 0.14, 0.95, glow, {
      mode: k % 5 === 3 ? 3 : 0,
      seed: 0.3,
    });
    halo(g, xb - ww / 2 + 0.75, 1.7, 0.2, 2.6, 2.8, glow, 0.4);
    halo(g, xs, 1.4, 0.1, 4, 4, '#ffd8a0', 0.14);
    board(c, xs + 1.0, 0.9, 2);
    spill(c, '#ffb878', 0.3);
    return { col: k % 2 ? glow : '#ffb070', p: 1.1 };
  },
  boutique(c) {
    const { m, g, X, r, w, H, k } = c,
      col = ['#e8d8c8', '#2a2430', '#c04a4a'][k % 3],
      n = ['ブティック シエル', 'メンズ アルファ', '靴と鞄 トキワ'][k % 3];
    shell(c, col);
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.3, -4.4, { back: X.back.boutique, floor: '#c8a888', wall: '#f0dcc8', ceil: '#fff8ec', e: 0.85 });
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + 1 + (i * (w - 2)) / 5;
      m.set('#fff4e0', 4).box(x, 2.88, -0.9, 0.2, 0.05, 0.2, '');
      g.set('#ffe8c8', 0.14).cyl(x, 0.5, -0.9, 0.55, 0.08, 2.4, 8, false);
    }
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 1.1 + (i * (w - 4.2)) / 3;
      m.set('#f4ece0', 0.6).box(x, 0, -0.95, 0.9, 0.36, 0.8);
      person(m, x, 0.36, -0.95, (i - 1.5) * 0.3, {
        coat: ['#d83048', '#2a4a9a', '#f0c040', '#1c1c28'][(i + k) % 4],
        legs: '#2a2434',
        skin: '#f0e4d8',
        hair: '#f0e4d8',
        dress: (i + k) % 2,
        e: 0.6,
      });
    }
    const xd = w / 2 - 1.15;
    for (const x of [-w / 2 + 0.15, xd - 0.75, w / 2 - 0.15]) wallB(c, x, 0, 0.3, 2.95, col, 0.16, 0.06, 0.34);
    door(m, xd, 0, -0.15, 1.2, 2.5, '#3a3040', '#fff0d8', 0.2);
    m.set(col, 0.2).box((xd - 0.75 - w / 2) / 2, 0, 0, w - 2, 0.3, 0.24);
    wallB(c, 0, 2.9, w, H - 2.9, col, 0.2, 0.12, 0.4);
    const s = X.H(n, ['#8a2a3a', '#fff4e0', '#ffe8c0'][k % 3], '', ['#ffb0a0', '#5ac8ff', '#ff5030'][k % 3], '', true, 16);
    tex(m, k % 3 ? 2.2 : 1.1).sign(s, 0, 3.0, 0.15, Math.min(w - 1, 5.4), 0.86);
    sheen(g, -w / 2 + 1, 0.4, 2.8, 0.9, 0.07);
    sheen(g, 0.6, 0.4, 2.8, 0.4, 0.07);
    neon(m, 'heel', w / 2 - 1, 3.05, 0.2, 0.8, NEON.pink);
    spill(c, '#fff0d8', 0.4);
    return { col: '#ffecd0', p: 1.3 };
  },
  arcade(c) {
    const { m, g, X, r, w, H, k } = c,
      n = ['ゲーム コスモ', 'ゲームセンター 彗星'][k % 2];
    shell(c, '#1c2450');
    room(c, -w / 2 + 0.2, w / 2 - 0.2, -0.2, -5, { back: X.back.arcade, floor: '#3a2a6a', wall: '#2a4a9a', ceil: '#1a1c40', e: 0.85 });
    for (let i = 0; i < 3; i++) m.set([NEON.pink, NEON.cyan, NEON.gold][i], 3.6).box(0, 2.85, -1 - i * 1.3, w * 0.85, 0.06, 0.08, '');
    const nn = Math.floor((w - 2.6) / 1.05);
    for (let i = 0; i < nn; i++) {
      const x = -w / 2 + 1 + i * 1.05,
        cc = pick(r, ['#e84a3a', '#2a9ad0', '#f0a030', '#30b080', '#d04aa0']);
      m.set(cc, 0.5).box(x, 0, -2.1, 0.8, 0.95, 0.7).box(x, 1.5, -2.2, 0.8, 0.4, 0.6);
      m.set(cc, 0.5)
        .box(x - 0.38, 0.95, -2.2, 0.05, 0.6, 0.55)
        .box(x + 0.38, 0.95, -2.2, 0.05, 0.6, 0.55);
      m.set(['#5af08a', '#ff7a5a', '#5ad0ff', '#ffe050'][i % 4], 1.6).box(x, 0.98, -2.2, 0.68, 0.52, 0.3);
      m.set('#fff2c0', 1.8).box(x, 1.56, -1.9, 0.7, 0.26, 0.05);
      if (r() < 0.6) person(m, x, -0.1, -1.45, Math.PI, { ...folk(r), e: 0.4, sit: 1 });
    }
    for (const x of [-w / 2 + 0.15, w / 2 - 2, w / 2 - 0.15]) wallB(c, x, 0, 0.3, 2.95, '#28306a', 0.2, 0.06, 0.34);
    wallB(c, 0, 2.9, w, H - 2.9, '#141a3a', 0.25, 0.3, 0.6);
    const s = X.H(n, '#fff8d0', '', '#ff4a8a', '', true, 32);
    tex(m, 2.2).sign(s, 0, 3.0, 0.34, Math.min(w - 1, 6.4), H - 3.1);
    bulbs(m, [-w / 2, 2.96, 0.38], [w / 2, 2.96, 0.38], Math.round(w * 2.4), '#ffe080', 3.4);
    tube2(
      m.set(NEON.cyan, 4),
      [
        [-w / 2 + 0.1, H - 0.06, 0.36],
        [w / 2 - 0.1, H - 0.06, 0.36],
      ],
      0.04,
    );
    m.set('#f0d040', 0.5)
      .box(w / 2 - 1.1, 0, 0.9, 0.9, 1.7, 0.8)
      .set('#d8f4ff', 1.3)
      .box(w / 2 - 1.1, 0.75, 1.31, 0.74, 0.8, 0.03);
    halo(g, 0, 3.4, 0.5, w + 1, 2.6, '#5a7aff', 0.3);
    spill(c, '#8aa0ff', 0.4);
    return { col: '#90a4ff', p: 1.3 };
  },
  karaoke(c) {
    const { m, g, X, r, w, H, k } = c,
      col = '#8a1c3a';
    shell(c, col);
    room(c, -w / 2 + 1.2, w / 2 - 1.2, -0.4, -4.4, {
      back: X.back[k % 2 ? 'bar2' : 'bar'],
      floor: '#8a2a3a',
      wall: '#c85a5a',
      ceil: '#ffc890',
      e: 0.85,
    });
    m.set('#c83a4a', 0.6)
      .box(0, 0, -2.8, w - 4, 1.05, 0.6)
      .set('#ffd890', 1)
      .box(0, 1.05, -2.75, w - 3.8, 0.06, 0.75);
    person(m, 0.5, 0, -3.5, 0, { coat: '#3a2a6a', long: 1, e: 0.5 });
    person(m, -1, 0, -1.8, Math.PI, { ...folk(r), e: 0.4 });
    for (const x of [-1.5, 0, 1.5]) pendant(m, x, 2.3, -2.4, 3, '#ffc878', '#e0b060', 0.16);
    for (const sg of [-1, 1]) {
      wallB(c, sg * (w / 2 - 0.65), 0, 1.3, 3, col, 0.16, 0.1, 0.5);
      for (let i = 0; i < 3; i++)
        tube2(
          m.set([NEON.gold, NEON.pink, NEON.gold][i], 4),
          [
            [sg * (w / 2 - 0.3 - i * 0.3), 0.3, 0.16],
            [sg * (w / 2 - 0.3 - i * 0.3), 2.7, 0.16],
          ],
          0.035,
        );
    }
    wallB(c, 0, 2.95, w, H - 2.95, '#4a0e24', 0.2, 0.3, 0.7);
    const s = X.H(['カラオケ 歌姫', 'カラオケ 夢ひらく', '歌声 ふたり'][k % 3], '#fff4d0', '', '#ff3a70', '', true, 32);
    tex(m, 2.2).sign(s, 0.5, 3.0, 0.34, Math.min(w - 2, 6), H - 3.1);
    neon(m, 'notes', -w / 2 + 0.8, 3.0, 0.4, 0.9, NEON.gold);
    m.set('#d8d0c8', 0.3).box(1.6, 0, 1, 0.7, 0.5, 0.5);
    halo(g, 0, 3.4, 0.5, w + 2, 3, '#ff4a78', 0.32);
    spill(c, '#ff8a80', 0.4);
    person(m, -0.6, 0, 1.3, 0.3, { ...folk(r), e: 0.16 });
    return { col: '#ff8a7a', p: 1.4 };
  },
};

// ---------- the storeys above the shops ----------
const WALLS = [
  '#8a5a4a',
  '#6a5a6a',
  '#a08068',
  '#5a6a7a',
  '#7a4a4a',
  '#b09a88',
  '#4a5a5a',
  '#94705a',
  '#6a4a5a',
  '#8a8a90',
  '#a8604a',
  '#50506a',
];
/** Double-sided sign standing out over the pavement, facing the traffic. Returns its height. */
function blade(c, x, y, q, { k = 1, e = q.dark ? 2.1 : 1.25, out = 0.28, mode = 1 } = {}) {
  const { m, g, sd } = c;
  if (q.pale) e *= 0.74;
  const w = q.w * q.m * k,
    h = q.h * q.m * k,
    o = -sd,
    cx = o * (out + w / 2);
  m.move(x, y, 0, sd * Q);
  m.set('#241e2a', 0.05).box(cx, -0.05, 0, w + 0.02, h + 0.1, 0.2, 'fb');
  m.set(q.col, 0.9).box(cx + o * (w / 2 + 0.05), 0.02, 0, 0.03, h - 0.04, 0.12, o > 0 ? 'lfbtd' : 'rfbtd');
  tex(m, e, mode, '#ffffff', (x * 0.37) % 1)
    .sign(q, cx, -0.05, 0.1, w + 0.04, h + 0.1)
    .quad(
      [cx + w / 2 + 0.02, -0.05, -0.1],
      [cx - w / 2 - 0.02, -0.05, -0.1],
      [cx - w / 2 - 0.02, h + 0.05, -0.1],
      [cx + w / 2 + 0.02, h + 0.05, -0.1],
      q.uv,
    );
  m.set('#1c1822')
    .box(o * out * 0.5, h * 0.12, 0, out, 0.08, 0.08, 'lrt')
    .box(o * out * 0.5, h * 0.85, 0, out, 0.08, 0.08, 'lrt');
  m.pop();
  halo(g, x, y + h / 2, 0.14, w + 3.4, h + 2.6, q.col, 0.2);
  return h;
}
/** Free-standing neon on a dark plate over the pavement */
function neonBlade(c, x, y, icon, s, color, word) {
  const { m, g, sd } = c,
    o = -sd,
    W = s * 1.25,
    cx = o * (0.3 + W / 2);
  m.move(x, y, 0, sd * Q);
  m.set('#191320', 0.04).box(cx, 0, 0, W, s * 1.42, 0.14, '');
  m.set(color, 1.4);
  for (const z of [1, -1]) {
    tube2(
      m,
      [
        [cx - W / 2, 0.02, z * 0.08],
        [cx + W / 2, 0.02, z * 0.08],
        [cx + W / 2, s * 1.4, z * 0.08],
        [cx - W / 2, s * 1.4, z * 0.08],
      ],
      0.03,
      true,
      z,
    );
    neon(m, icon, cx, s * 0.16, z * 0.1, s, color, { r: 0.05, emit: 5, dir: z });
  }
  if (word) {
    m.set('#191320', 0.04).box(cx, -s * 0.52, 0, W, s * 0.46, 0.14, '');
    neonText(m, word, cx, -s * 0.42, 0.1, s * 0.26, NEON.gold, { r: 0.035 });
  }
  m.set('#1c1822').box(o * 0.15, s, 0, 0.3, 0.08, 0.08, '');
  m.pop();
  halo(g, x, y + s * 0.7, 0.16, s * 3, s * 3, color, 0.34);
}

/** Windowed block with a cheap roof edge; nobody sees its back */
function block(m, x, y, z, w, h, d, o) {
  m.building(x, y, z, w, h, d, { ...o, skip: 'ft' });
  const a = x - w / 2,
    b = x + w / 2,
    f = z + d / 2,
    k = z - d / 2,
    t = y + h;
  m.set('#1c1a26').quad([a, t, f], [b, t, f], [b, t, k], [a, t, k]);
  m.set(o.wall, 0.04)
    .box(x, t, f - 0.15, w, 0.7, 0.3, 'dlr')
    .box(a + 0.15, t, z, 0.3, 0.7, d, 'dfb')
    .box(b - 0.15, t, z, 0.3, 0.7, d, 'dfb');
  return m;
}
function upper(c, y0, Htot, kind) {
  const { m, g, X, r, w, sd } = c,
    D = c.D,
    fh = 3.1 + r() * 0.35,
    n = Math.max(1, Math.round((Htot - y0) / fh)),
    hh = n * fh,
    wall = c.wall,
    bright = 0.8 + r() * 0.5,
    seed = r(),
    sb = kind === 'balcony' ? 0.9 : kind === 'glass' ? 0 : r() < 0.3 ? 0.5 : 0,
    z = -sb,
    st = { tile: 0, ribbon: 1, glass: 2, slots: 3, balcony: 4, stairs: 0, blank: 0 }[kind],
    bay = kind === 'stairs' ? 2.5 : 0,
    side = sd < 0 ? 1 : -1; // stairs on the edge that faces the driver from afar
  const W = w - bay,
    bx = (-side * bay) / 2,
    cw = { tile: 2.1, ribbon: 1.7, glass: 1.4, slots: 1.35, balcony: 2.9, stairs: 1.9, blank: 2.4 }[kind],
    nx = Math.max(1, Math.round(W / cw)),
    q = W / nx,
    wl = lin(wall),
    lit = '#ffb890';
  block(m, bx, y0, z - (D - sb) / 2, W, hh, D - sb, { wall, style: st, seed, bright, cw, fh });
  if (sb) m.set(wall, 0.06).box(0, y0 - 0.12, -sb / 2, w, 0.14, sb, 'f');
  const Y = i => y0 + i * fh;
  if (kind === 'tile' || kind === 'stairs') {
    for (let i = 0; i < n; i++) {
      if (kind === 'tile')
        m.set(
          wl.map(v => v * 1.3),
          0.07,
        ).box(bx, Y(i) - 0.1, z + 0.08, W + 0.04, 0.2, 0.22, 'flr');
      for (let j = 0; j < nx; j++) {
        const x = bx - W / 2 + (j + 0.5) * q;
        if (i < 5) m.set('#d8cabc', 0.07).box(x, Y(i) + fh * 0.22, z + 0.07, q * 0.68, 0.09, 0.16, 'flrt');
        if (i < 2)
          m.set(
            wl.map(v => v * 0.7),
            0.05,
          ).box(x, Y(i) + fh * 0.81, z + 0.1, q * 0.7, 0.1, 0.24, 'flrt');
        if (r() < 0.16 && i >= 1) ac(m, x, Y(i) + fh * 0.8, z + 0.02, 0.06);
      }
    }
  }
  if (kind === 'ribbon')
    for (let i = 0; i <= n; i++)
      m.set(
        wl.map(v => v * 1.25),
        0.08,
      ).box(bx, Y(i) - 0.32, z + 0.1, W + 0.06, i ? 0.62 : 0.4, 0.24, 'flr');
  if (kind === 'glass') {
    for (let j = 0; j <= nx; j += 2) m.set('#a8b0bc', 0.07, 0.4).box(bx - W / 2 + j * q, y0, z + 0.06, 0.09, hh, 0.14, 'fd');
    for (let i = 0; i <= n; i++) m.set('#8a92a0', 0.07, 0.3).box(bx, Y(i) - 0.06, z + 0.06, W, 0.12, 0.12, 'flrt');
  }
  if (kind === 'slots') {
    for (let j = 0; j <= nx; j++)
      m.set(
        wl.map(v => v * 1.2),
        0.07,
      ).box(bx - W / 2 + j * q, y0, z + 0.14, 0.34, hh + 0.3, 0.3, 'f');
    for (let i = 1; i <= n; i += 2) m.set(wall, 0.06).box(bx, Y(i) - 0.1, z + 0.1, W, 0.16, 0.2, 'f');
  }
  if (kind === 'balcony')
    for (let i = 0; i < n; i++) {
      m.set('#c8bcae', 0.08).box(0, Y(i) - 0.08, z + sb / 2 + 0.05, w - 0.1, 0.16, sb + 0.1, '');
      if (i % 2 || n < 4) {
        m.set(
          wl.map(v => v * 1.5),
          0.1,
        ).box(0, Y(i) + 0.05, z + sb + 0.04, w - 0.1, 0.82, 0.07, '');
      } else {
        m.set('#a8a0a8', 0.1).box(0, Y(i) + 0.9, z + sb + 0.04, w - 0.1, 0.07, 0.07, '');
        for (let x = -w / 2 + 0.15; x < w / 2; x += 0.3) m.box(x, Y(i) + 0.08, z + sb + 0.04, 0.05, 0.84, 0.04, 'fdtr');
      }
      for (let j = 1; j < nx; j += 2) m.set('#b8aca4', 0.07).box(-w / 2 + j * q, Y(i), z + sb / 2, 0.08, 2.5, sb, 'f');
      if (r() < 0.6) ac(m, -w / 2 + (0.5 + ((r() * nx) | 0)) * q, Y(i) + 0.1, z + 0.1, 0.08);
      if (r() < 0.35) {
        const x = (r() - 0.5) * (w - 3);
        for (let j = 0; j < 4; j++)
          m.set(pick(r, ['#f0e8e0', '#8ab0d8', '#e89a9a', '#f0d890']), 0.13).box(
            x + j * 0.5,
            Y(i) + 1.05,
            z + sb - 0.12,
            0.38,
            0.75,
            0.04,
            'f',
          );
      }
    }
  if (kind === 'blank') {
    m.set(wall, 0.06).box(0, y0, z + 0.12, w, hh, 0.26, 'f');
    for (let i = 1; i < 5; i++)
      m.set(
        wl.map(v => v * 0.6),
        0.03,
      ).box(-w / 2 + (i * w) / 5, y0, z + 0.27, 0.08, hh, 0.05, 'f');
  }
  if (bay) {
    // open stair tower: every landing lit, doors of the bars behind
    const x = side * (w / 2 - bay / 2),
      warm = pick(r, ['#ffd8a0', '#e8ffd8', '#ffc890']);
    m.set(wall, 0.07).box(side * (w / 2 - 0.1), y0, -0.9, 0.2, hh + 0.8, 2, 'f');
    grad(m, [x - 1.25, y0, -1.9], [x + 1.25, y0, -1.9], [x + 1.25, y0 + hh, -1.9], [x - 1.25, y0 + hh, -1.9], [warm, 0.42], [warm, 0.3]);
    for (let i = 0; i < n; i++) {
      const y = Y(i),
        a = i % 2 ? 1 : -1;
      m.set('#8a7e78', 0.2).box(x, y - 0.1, -0.95, 2.5, 0.14, 1.9, '');
      m.set('#fff6e0', 3).box(x, y + fh - 0.2, -1, 0.9, 0.05, 0.14, '');
      m.set(['#a8323a', '#2a5a8a', '#8a5a2a', '#2a7a5a'][(i + n) % 4], 0.55).box(x - 0.45 * a, y + 0.04, -1.84, 0.85, 2, 0.08, 'f');
      m.set(pick(r, ['#ffb040', '#ff6a8a', '#7af0d8']), 1.6).box(x + 0.55 * a, y + 1.35, -1.84, 0.55, 0.34, 0.06, 'f');
      m.set('#5a4e58', 0.2)
        .bar([x - 1.1 * a, y + 0.1, -0.45], [x + 1.1 * a, y + fh - 0.1, -0.45], 0.16)
        .bar([x - 1.1 * a, y + 1.05, -0.2], [x + 1.1 * a, y + fh + 0.85, -0.2], 0.05);
      m.set('#c8bcb4', 0.14)
        .box(x, y + 0.95, -0.04, 2.3, 0.06, 0.06, '')
        .box(x, y + 0.5, -0.04, 2.3, 0.04, 0.04, '');
    }
    m.set(wall, 0.06).box(x, y0 + hh, -1, 2.5, 0.8, 2.1, '');
  }
  // light climbing the wall from the street, a drain pipe, name strips under the windows
  wash(g, [-w / 2, y0 - 0.4, 0.34], [w / 2, y0 - 0.4, 0.34], [w / 2, y0 + 8, 0.34], [-w / 2, y0 + 8, 0.34], c.glow || lit, 0.075);
  m.set('#5a5460', 0.04).bar([side * (w / 2 - 0.22), y0, 0.3], [side * (w / 2 - 0.22), y0 + hh, 0.3], 0.11);
  if (!c.calm && kind !== 'glass' && kind !== 'balcony' && kind !== 'blank' && w > 7)
    for (let i = 0; i < Math.min(n, 4); i++)
      if (r() < 0.5) {
        const s = X.strip[(r() * X.strip.length) | 0];
        tex(m, 0.72).sign(s, bx + (r() - 0.5) * 1.4, Y(i) + 0.08, z + 0.22, Math.min(W * 0.62, 3.8), 0.58);
      }
  return y0 + hh;
}
function rooftop(c, y, tall) {
  const { m, g, X, r, w, D, sd } = c,
    u = r();
  m.set('#5a5464', 0.03).box(w * (r() - 0.5) * 0.3, y, -D * 0.6, 3.4, 2.7, 3.6);
  m.set('#4a4452', 0.03)
    .box(-w * 0.25, y, -3, 1.6, 1.2, 1.2)
    .box(-w * 0.25 + 1.9, y, -3, 1.4, 1, 1.1);
  if (u < 0.55) {
    const x = w * 0.22;
    m.set('#4a4658');
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      m.box(x + a * 0.9, y, -4 + b * 0.9, 0.1, 1.7, 0.1, 'dtf');
    m.set(pick(r, ['#8a8a94', '#6a7a8a', '#9a7a64']), 0.05)
      .cyl(x, y + 1.6, -4, 1.25, 1.25, 1.9, 8, false)
      .cyl(x, y + 3.5, -4, 1.3, 0.1, 0.4, 8, false);
  }
  if (u > 0.3) {
    const x = -w * 0.36,
      z = -1.6;
    m.set('#7a7682', 0.06).bar([x, y, z], [x, y + 4.2, z], 0.07);
    for (let i = 0; i < 5; i++)
      m.bar([x - 0.8 + i * 0.1, y + 3 + i * 0.26, z - 0.35 + i * 0.18], [x + 0.8 - i * 0.1, y + 3 + i * 0.26, z - 0.35 + i * 0.18], 0.035);
  }
  if (tall) {
    m.set('#ff2a18', 4, 0, 4, r()).box(w / 2 - 0.5, y + 0.7, -0.5, 0.26, 0.3, 0.26);
  }
}
function billboard(c, y, i, W = Math.min(11, c.w)) {
  const { m, g, X, sd } = c,
    q = X.bill[i % X.bill.length],
    h = (W * q.h) / q.w;
  m.move(-sd * 0, y + 0.7, -1.6, sd * 0.62);
  m.set('#3a3644', 0.05);
  for (let x = -W / 2 + 0.3; x <= W / 2; x += (W - 0.6) / 4) {
    m.box(x, 0, -0.3, 0.14, h + 1.6, 0.14);
    m.bar([x, 0.2, -2.2], [x, h * 0.8 + 1, -0.35], 0.09);
    m.bar([x, 1, -0.3], [Math.min(W / 2 - 0.3, x + (W - 0.6) / 4), 1.7 + h * 0.6, -0.3], 0.07);
  }
  m.box(0, 1.1, -0.18, W + 0.3, h + 0.3, 0.16, '');
  tex(m, 1.15).sign(q, 0, 1.25, -0.08, W, h);
  m.set('#2a2632').box(0, 0.9, 0.6, W, 0.06, 0.08, '');
  for (let x = -W / 2 + 1; x < W / 2; x += 2) {
    m.set('#fff0d0', 4).box(x, 0.98, 0.56, 0.3, 0.12, 0.16, '');
    m.set('#2a2632').box(x, 0.9, 0.2, 0.05, 0.05, 0.8, '');
  }
  tube2(
    m.set([NEON.amber, NEON.red, NEON.cyan, NEON.pink][i % 4], 3.4),
    [
      [-W / 2 - 0.12, 1.13, 0],
      [W / 2 + 0.12, 1.13, 0],
      [W / 2 + 0.12, h + 1.38, 0],
      [-W / 2 - 0.12, h + 1.38, 0],
    ],
    0.05,
    true,
  );
  m.pop();
  g.push(new THREE.Matrix4().makeRotationY(sd * 0.62).setPosition(0, y + 0.7, -1.6));
  halo(g, 0, h / 2 + 1.2, 0.4, W * 1.7, h * 2.6, '#ffc890', 0.16);
  g.pop();
}

// ---------- street furniture ----------
function vending(m, g, X, x, z, i, ry = 0) {
  const q = X.vend[i % X.vend.length];
  m.move(x, 0, z, ry);
  m.set(q.side, 0.22).box(0, 0.06, 0, 1.02, 1.8, 0.7);
  tex(m, 0.82).sign(q, 0, 0.06, 0.355, 1.02, 1.8);
  m.set('#1a1620').box(0, 0, 0, 0.96, 0.06, 0.64);
  m.pop();
  g.set('#d8f0ff', 0.4, 0, 1).quad([x - 1.3, 0.035, z + 2], [x + 1.3, 0.035, z + 2], [x + 1.3, 0.035, z - 0.1], [x - 1.3, 0.035, z - 0.1]);
  halo(g, x, 1.1, z + 0.42, 2.4, 3, '#c8e8ff', 0.1);
}
function phoneBooth(m, g, x, z, who) {
  m.move(x, 0, z);
  m.set('#d8dcd8', 0.18);
  for (const [a, b] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ])
    m.box(a, 0, b, 0.07, 2.2, 0.07);
  m.set('#3a8a5a', 0.5).box(0, 2.2, 0, 1.04, 0.16, 1.04, '');
  m.set('#f0fff4', 2.6).box(0, 2.14, 0, 0.7, 0.05, 0.7, 't');
  m.set('#e8f4ec', 0.55).box(0, 0.9, -0.42, 0.84, 1.2, 0.03);
  m.set('#2fae62', 1.1).box(0, 1.05, -0.32, 0.36, 0.48, 0.2);
  m.set('#a8b0a8', 0.4).box(0, 0.84, -0.3, 0.8, 0.05, 0.26).box(0, 0.02, 0, 0.96, 0.06, 0.96);
  m.set('#ffffff', 1.5).box(0, 2.22, 0.53, 0.7, 0.12, 0.02);
  if (who) person(m, 0, 0.06, 0.1, Math.PI, { ...who, e: 0.4, raise: 1 });
  m.pop();
  g.set('#d0ffe0', 0.11).cyl(x, 0.1, z, 0.9, 0.4, 2.1, 8, false);
  pool(g, x, 0.035, z, 3.6, 3.6, '#c8ffe0', 0.35);
}
/** Ginkgo in full autumn gold, uplit. Trunk at the origin. */
const LEAF = [0.62, 0.62, 0.62],
  BLOB = new THREE.IcosahedronGeometry(1, 0);
function ginkgo(m, X, r, x, z, h = 6.6) {
  m.move(x, 0, z, r() * 6);
  m.set('#8a8078', 0.1).box(0, 0, 0, 1.15, 0.22, 1.15);
  m.set('#ffdc90', 3).box(0.4, 0.22, 0.4, 0.14, 0.1, 0.14, '');
  m.set('#6a4c38', 0.14);
  tube3(
    m,
    [
      [0, 0.1, 0],
      [0.05, h * 0.3, 0.03],
      [-0.05, h * 0.55, 0],
      [0, h * 0.85, 0],
    ],
    [0.15, 0.12, 0.09, 0.03],
    5,
  );
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + r();
    m.bar([0, h * (0.36 + i * 0.1), 0], [Math.cos(a) * 1, h * (0.5 + i * 0.1), Math.sin(a) * 1], 0.06);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1,
      y = h * (0.52 + i * 0.15),
      q = 0.5 - i * 0.14;
    m.set(['#a86a18', '#c88422', '#b87820', '#8a5614'][i], [0.3, 0.24, 0.16, 0.1][i], 0, 0.25); // a quarter: foliage, see kit.js
    m.geo(
      BLOB,
      new THREE.Matrix4().compose(
        V3(Math.cos(a) * q, y, Math.sin(a) * q),
        new THREE.Quaternion(),
        V3(1.05 - i * 0.16, 0.8, 1.05 - i * 0.16),
      ),
    );
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11,
      a = i * 2.4,
      y = h * lerp(0.42, 1, t),
      q = 1.35 * Math.sin(Math.PI * clamp(0.25 + t * 0.72, 0, 1)),
      s = 1.9 - t * 0.5,
      k = X.leaf[i % 3];
    m.move(Math.cos(a) * q, y - s / 2, Math.sin(a) * q, Q - a + (r() - 0.5), (r() - 0.5) * 0.7);
    tex(m, lerp(0.85, 0.22, t), 1.25, LEAF).sign(k, 0, 0, 0, s, s, true);
    m.pop();
  }
  m.pop();
}
function tube3(m, P, R, seg = 6) {
  const o = m.p.length / 3;
  P.forEach((p, i) => {
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * TAU;
      m.vert(p[0] + Math.cos(a) * R[i], p[1], p[2] + Math.sin(a) * R[i], Math.cos(a), 0, Math.sin(a));
    }
  });
  for (let i = 0; i + 1 < P.length; i++)
    for (let k = 0; k < seg; k++) {
      const a = o + i * (seg + 1) + k,
        b = a + seg + 1;
      m.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
}
function pole(m, X, r, x, big) {
  // x runs along the kerb, origin at the pole foot, +z towards the road
  m.set('#9a928e', 0.05).cyl(x, 0, 0, 0.17, 0.11, 11.2, 8);
  m.set('#f0c020', 0.16);
  for (let i = 0; i < 3; i++) m.cyl(x, 0.5 + i * 0.42, 0, 0.178, 0.176, 0.2, 8, false);
  m.set('#4a4652').box(x, 9.9, 0, 0.1, 0.1, 2.2, '').box(x, 9.1, 0, 0.1, 0.1, 1.7, '').box(x, 8.3, 0, 0.08, 0.08, 1.2, '');
  m.set('#e8e0d8', 0.1);
  for (const [y, z] of [
    [10, 1],
    [10, -0.9],
    [9.2, 0.75],
    [9.2, -0.75],
  ])
    m.box(x, y, z, 0.1, 0.2, 0.1, 'd');
  if (big) {
    m.set('#7a7884', 0.05, 0.2)
      .cyl(x + 0.42, 7.5, -0.05, 0.29, 0.29, 0.85, 9)
      .cyl(x - 0.42, 7.5, -0.05, 0.29, 0.29, 0.85, 9);
    m.set('#4a4652').box(x, 7.38, 0, 1.5, 0.1, 0.5, '');
  }
  m.set('#8a8690', 0.06)
    .box(x, 5, -0.22, 0.42, 0.62, 0.26, '')
    .box(x + 0.1, 3.7, -0.2, 0.26, 0.4, 0.2, '');
  const s = X.v[(r() * X.v.length) | 0];
  m.move(x, 1.75, 0, r() * 0.3);
  tex(m, 0.5, 8).sign(s, 0, 0, 0.2, 0.42, Math.min(1.5, (0.42 * s.h) / s.w));
  m.pop();
}
/** Horizontal Japanese signal on an arm. Local frame: path.frame(s, lat) with -z along the road */
function signal(m, g, sd, arm, face) {
  m.set('#8a8890', 0.06).cyl(0, 0, 0, 0.13, 0.1, 6.4, 8);
  m.bar([0, 5.9, 0], [-sd * arm, 6.25, 0], 0.09).bar([0, 5.2, 0], [-sd * arm * 0.5, 6.0, 0], 0.05);
  const x = -sd * (arm - 0.5);
  m.move(x, 0, 0, face > 0 ? 0 : Math.PI);
  m.set('#5a6a62', 0.1).box(0, 5.98, 0, 1.36, 0.46, 0.2, '');
  m.set('#20262a').box(0, 6.02, 0.1, 1.28, 0.38, 0.04, 'f');
  [
    ['#38ffc0', 5.5],
    ['#6a4a10', 0.12],
    ['#5a1410', 0.12],
  ].forEach(([c, e], i) => {
    m.set(c, e).box(-0.42 + i * 0.42, 6.08, 0.13, 0.27, 0.27, 0.03, 'f');
    m.set('#141a1c').box(-0.42 + i * 0.42, 6.35, 0.2, 0.31, 0.03, 0.2, '');
  });
  m.set('#141018', 0.1);
  m.pop();
  g.set('#38ffc0', 0.55, 0, 1);
  const z = face > 0 ? 0.3 : -0.3,
    q = x + (face > 0 ? -0.42 : 0.42);
  g.quad([q - 1.1, 5.1, z], [q + 1.1, 5.1, z], [q + 1.1, 7.3, z], [q - 1.1, 7.3, z]);
  m.move(-sd * 0.2, 2.7, 0, sd * Q);
  m.set('#2a2a32').box(0, 0, 0, 0.34, 0.72, 0.2, '');
  m.set('#ff3420', 2.6).box(0, 0.4, 0.11, 0.22, 0.24, 0.03, 'f');
  m.pop();
}

// ---------- Tokyo Tower, 333 m ----------
const HW = [
  [0, 42],
  [20, 33],
  [40, 26],
  [60, 21],
  [80, 17.2],
  [100, 14.4],
  [122, 12],
  [150, 9.4],
  [172, 7.9],
  [198, 6.4],
  [222, 5.3],
  [250, 4],
  [252, 2.3],
  [290, 1.5],
  [314, 1],
  [333, 0.3],
];
const hw = y => {
  for (let i = 1; i < HW.length; i++)
    if (y <= HW[i][0]) return lerp(HW[i - 1][1], HW[i][1], (y - HW[i - 1][0]) / (HW[i][0] - HW[i - 1][0]));
  return 0.3;
};
const WHITE = [
    [56, 78],
    [150, 172],
    [196, 222],
    [268, 286],
    [304, 318],
  ],
  isW = y => WHITE.some(([a, b]) => y >= a && y < b);
function tower(at, ang) {
  const m = quick(new Mesher()),
    g = quick(new Mesher()),
    M = new THREE.Matrix4().makeRotationY(ang).setPosition(at.x, 0, at.z);
  m.at(M);
  g.at(M);
  const OR = lin('#ff6420'),
    WH = lin('#ffdcae'),
    col = y => (isW(y) ? WH : OR),
    pow = y => (y < 122 ? lerp(1.5, 0.85, y / 122) : y < 222 ? lerp(1.35, 0.8, (y - 150) / 72) : 1.15),
    C = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  const beam = (a, b, t, k = 1) => {
    const y = (a[1] + b[1]) / 2;
    m.set(col(y), pow(y) * k);
    m.bar(a, b, t);
  };
  for (const [a, b] of C)
    for (let y = 0; y < 40; y += 8) {
      const w0 = lerp(6.5, 3.4, y / 40),
        w1 = lerp(6.5, 3.4, (y + 8) / 40),
        h0 = hw(y),
        h1 = hw(y + 8),
        P = (q, h, w, yy) => [a * (h - (q & 1) * w), yy, b * (h - (q >> 1) * w)];
      for (let q = 0; q < 4; q++) {
        beam(P(q, h0, w0, y), P(q, h1, w1, y + 8), 1.15);
        const n = [1, 3, 0, 2][q];
        beam(P(q, h0, w0, y), P(n, h1, w1, y + 8), 0.55, 0.8);
        beam(P(n, h0, w0, y), P(q, h1, w1, y + 8), 0.55, 0.8);
        beam(P(q, h1, w1, y + 8), P(n, h1, w1, y + 8), 0.5, 0.8);
      }
    }
  for (let f = 0; f < 4; f++) {
    const [a, b] = C[f],
      [c, d] = C[(f + 1) % 4],
      n = 10;
    for (let i = 0; i < n; i++) {
      const A = t => {
        const x = -1 + 2 * t,
          y = 14 + 25 * Math.sqrt(Math.max(0, 1 - x * x * 0.92)),
          h = hw(y) - 1.5;
        return [lerp(a, c, t) * h, y, lerp(b, d, t) * h];
      };
      beam(A(i / n), A((i + 1) / n), 1.3);
    }
  } // the great arches between the legs
  let y = 40;
  while (y < 330) {
    const st = y < 120 ? 10 : y < 222 ? 7.2 : y < 252 ? 7 : 9,
      y1 = Math.min(333, y + st),
      h0 = hw(y),
      h1 = hw(y1),
      t = lerp(1.7, 0.5, y / 333);
    for (let f = 0; f < 4; f++) {
      const [a, b] = C[f],
        [c, d] = C[(f + 1) % 4],
        P = (q, h, yy) => [q ? c * h : a * h, yy, q ? d * h : b * h],
        mid = (h, yy) => [((a + c) / 2) * h, yy, ((b + d) / 2) * h];
      beam(P(0, h0, y), P(0, h1, y1), t);
      if (y < 252) {
        beam(P(0, h0, y), P(1, h0, y), t * 0.55, 0.9);
        beam(P(0, h0, y), P(1, h1, y1), t * 0.45, 0.8);
        beam(P(1, h0, y), P(0, h1, y1), t * 0.45, 0.8);
        if (y < 122) {
          beam(mid(h0, y), mid(h1, y1), t * 0.4, 0.7);
        }
      } else if (f % 2) beam(P(0, h0, y), P(1, h1, y1), t * 0.5, 0.8);
    }
    m.set(col(y + 1), pow(y) * 0.32);
    if (y < 300) m.box(0, y, 0, h0 * 0.5, y1 - y, h0 * 0.5, 'td');
    y = y1;
  } // lift shaft in the middle
  // lattice reads as a warm solid from far off
  for (let q = 0; q < 330; q += 11) {
    const h0 = hw(q),
      h1 = hw(q + 11),
      c = isW(q + 5) ? lin('#ffb878') : lin('#ff4a10');
    g.set(c, q < 40 ? 0.1 : 0.3 * pow(q));
    if (q >= 40)
      for (let f = 0; f < 4; f++) {
        const [a, b] = C[f],
          [u, d] = C[(f + 1) % 4];
        g.quad([a * h0, q, b * h0], [u * h0, q, d * h0], [u * h1, q + 11, d * h1], [a * h1, q + 11, b * h1], [0, 0.8, 1, 0.8]);
      }
  }
  const deck = (y0, h, w, rows) => {
    m.set('#d8c0b0', 0.5).box(0, y0 - 2.2, 0, w * 1.7, 2.2, w * 1.7, 't');
    m.set('#fff0dc', 0.55).box(0, y0, 0, w * 2, h, w * 2);
    for (let i = 0; i < rows; i++) {
      const yy = y0 + ((i + 0.35) * h) / rows;
      m.set('#ffe6b0', 3).box(0, yy, 0, w * 2 + 0.3, (h / rows) * 0.42, w * 2 + 0.3, 'td');
      m.set('#6a5a58', 0.3);
      for (let k = -4; k <= 4; k++)
        m.box((k * w) / 4.5, yy, 0, 0.35, (h / rows) * 0.42, w * 2 + 0.5, 'td').box(
          0,
          yy,
          (k * w) / 4.5,
          w * 2 + 0.5,
          (h / rows) * 0.42,
          0.35,
          'td',
        );
    }
    m.set('#d8c8c0', 0.4).box(0, y0 + h, 0, w * 1.8, 1.2, w * 1.8);
  };
  deck(124, 9, 14.5, 1);
  deck(134, 12, 16, 2);
  deck(224, 9, 7.6, 1);
  m.set('#ffd8a0', 1.4).box(0, 233, 0, 12, 3, 12);
  for (const [yy, w] of [
    [148, 14],
    [236, 6],
    [270, 2.2],
    [304, 1.4],
    [333, 0.4],
  ])
    for (const [a, b] of w > 3 ? C : [[0, 0]]) m.set('#ff1c10', 7, 0, 4, yy > 300 ? 0.1 : 0.6).box(a * w, yy, b * w, 1.9, 1.9, 1.9, '');
  m.building(0, 0, 0, 46, 20, 46, { wall: '#c8a890', style: 1, seed: 0.37, bright: 1.6, cw: 3, fh: 4 });
  for (const [a, b] of C) {
    m.set('#fff0c8', 7).box(a * 30, 1, b * 30, 3, 1.2, 3, '');
    g.set('#ffb060', 0.8)
      .quad([a * 30 - 13, 1, b * 30], [a * 30 + 13, 1, b * 30], [a * 26 + 6, 62, b * 24], [a * 26 - 6, 62, b * 24], [0, 1, 1, 0])
      .quad([a * 30, 1, b * 30 - 13], [a * 30, 1, b * 30 + 13], [a * 24, 62, b * 26 + 6], [a * 24, 62, b * 26 - 6], [0, 1, 1, 0]);
  }
  for (const a of [0, Q]) {
    g.set('#ff7a34', 0.3, 2, 1).quad(
      [-Math.cos(a) * 190, -20, -Math.sin(a) * 190],
      [Math.cos(a) * 190, -20, Math.sin(a) * 190],
      [Math.cos(a) * 190, 340, Math.sin(a) * 190],
      [-Math.cos(a) * 190, 340, -Math.sin(a) * 190],
    );
    g.set('#ffb878', 0.3, 2, 1).quad(
      [-Math.cos(a) * 60, 85, -Math.sin(a) * 60],
      [Math.cos(a) * 60, 85, Math.sin(a) * 60],
      [Math.cos(a) * 60, 195, Math.sin(a) * 60],
      [-Math.cos(a) * 60, 195, -Math.sin(a) * 60],
    );
  }
  return [m, g];
}

// ---------- the district ----------
const SEGS = [
    [560, 0],
    [240, -1 / 300],
    [130, 0],
    [250, 1 / 300],
    [170, 0],
    [150, -1 / 420],
    [60, 0],
  ],
  TWR = { s: 890, f: 345, r: 16 };
export const STREETS = {
    '-1': [374, 446.5, 566, 662, 'X', 868, 992, 1124, 1262, 1398, 1532, 1668, 1800],
    1: [408, 508, 612, 694, 'X', 852, 946, 'P', 1206, 1336, 1466, 1592, 1732, 1846],
  },
  SW = 6,
  PARK = [1000, 1132],
  BRIDGE = 1604;
const CROSS = [558, 739, 781, 860, 1254, 1390, 1660, 1808];
const WIDTH = {
  jazz: [10.5, 13],
  kissa: [8.4, 11],
  ramen: [6.6, 8.4],
  sushi: [7.4, 9.4],
  konbini: [11, 14],
  record: [7.4, 9.6],
  pachinko: [14, 17.5],
  flower: [6.8, 8.6],
  izakaya: [8, 11],
  drug: [8.6, 11.4],
  disco: [12.5, 15.5],
  hotel: [13, 16.5],
  shutter: [6.4, 8.6],
  bars: [7, 9.4],
  boutique: [8, 11],
  arcade: [9, 12],
  karaoke: [9, 12],
};
const HEIGHT = {
  jazz: [3, 6],
  kissa: [2, 5],
  ramen: [2, 5],
  sushi: [2, 4],
  konbini: [3, 7],
  record: [3, 6],
  pachinko: [2, 5],
  flower: [2, 4],
  izakaya: [2, 6],
  drug: [3, 6],
  disco: [3, 6],
  hotel: [7, 10],
  shutter: [2, 5],
  bars: [5, 9],
  boutique: [3, 7],
  arcade: [3, 6],
  karaoke: [5, 8],
};
const KIND = {
  jazz: ['tile', 'slots'],
  kissa: ['tile', 'balcony'],
  ramen: ['balcony', 'stairs', 'tile'],
  sushi: ['tile', 'balcony'],
  konbini: ['balcony', 'ribbon', 'tile'],
  record: ['ribbon', 'tile', 'slots'],
  pachinko: ['blank', 'slots'],
  flower: ['balcony', 'tile'],
  izakaya: ['stairs', 'tile', 'balcony'],
  drug: ['ribbon', 'tile'],
  disco: ['blank', 'glass'],
  hotel: ['tile', 'slots'],
  shutter: ['tile', 'balcony', 'ribbon'],
  bars: ['stairs', 'tile', 'stairs'],
  boutique: ['glass', 'ribbon'],
  arcade: ['ribbon', 'slots', 'glass'],
  karaoke: ['slots', 'glass', 'blank'],
};

export default {
  id: 'roppongi',
  name: 'Roppongi',
  jp: '六本木',
  road: 'Gaien-Higashi Street',
  kind: 'street',
  segs: SEGS,
  sky: ['#cf7a52', '#9c4a56', '#50315e', '#1d2858', '#0a1130'],
  amb: ['#5c5e96', '#6a4448'],
  fog: [0.0019, 1.35, 0.5],
  moon: [0.931, 0.317, 0.182],
  lamp: { gap: 30, style: 'street', color: '#ffcf90', power: 0.8 },
  cross: CROSS,
  startAt: START,
  build(ctx) {
    const { path, group, atlas } = ctx,
      T0 = ctx.T0,
      T1 = ctx.T1,
      X = textures(atlas),
      r = rng(1984),
      steam = [];
    const det = new Chunks(90),
      proxy = new Chunks(90),
      lods = [],
      fakes = [],
      cq = s => quick(ctx.chunks.at(s)),
      gq = s => quick(ctx.glows.at(s)),
      cd = s => quick(det.at(s));
    const used = { '-1': [], 1: [] }; // kerb-side things already placed

    // det: small things, drawn only near the car. proxy: flat stand-ins for the shops further off
    const at = path.at(TWR.s),
      tw = { x: at.x + Math.sin(at.a) * TWR.f + Math.cos(at.a) * TWR.r, z: at.z - Math.cos(at.a) * TWR.f + Math.sin(at.a) * TWR.r };

    // ground beyond the pavement, so nothing floats over the sky
    for (let s = T0 - 40; s < T1 + 40; s += 30)
      for (const sd of [-1, 1]) {
        const m = cq(s).at(new THREE.Matrix4()),
          P = (a, l) => {
            const p = path.pos(a, sd * l, 0.1);
            return [p.x, p.y, p.z];
          },
          A = [P(s, 12.15), P(s + 30.2, 12.15), P(s + 30.2, 150), P(s, 150)];
        m.set('#1c1820', 0.02);
        sd < 0 ? m.quad(A[1], A[0], A[3], A[2]) : m.quad(A[0], A[1], A[2], A[3]);
      }

    // ---------- the two rows of buildings ----------
    const lot = (sd, sm, wl, type, o = {}) => {
      const F = path.faceRoad(sm, sd * F0, Y0),
        m = cq(sm).at(F),
        md = cd(sm).at(F),
        g = gq(sm).at(F),
        D = o.D || 14 + r() * 3,
        H = 3.75 + r() * 0.55,
        dir = -sd,
        k = o.k ?? (r() * 60) | 0;
      const c = {
        m: md,
        g,
        X,
        r,
        w: wl,
        H,
        sd,
        k,
        D,
        wall: o.wall || pick(r, WALLS),
        calm: o.calm,
        steam: (x, y, z) => steam.push([sm + dir * x, sd * (F0 - z), y + Y0]),
        vend: (x, n) => {
          for (let i = 0; i < n; i++) vending(md, g, X, x + i * 1.12, 0.45, k + i);
        },
      };
      md.ds = 'fd';
      const a = SHOPS[type](c);
      md.ds = 'd';
      c.glow = a.col;
      c.m = m;
      let y = a.top || H;
      {
        const p = quick(proxy.at(sm)).at(F),
          b =
            X.back[
              type === 'bars' || type === 'shutter' || type === 'karaoke'
                ? 'bar'
                : type === 'jazz'
                  ? 'jazz'
                  : type === 'kissa'
                    ? 'cafe'
                    : type
            ];
        p.set(c.wall, 0.05).box(0, 0, -D / 2, wl, y, D, 'btd');
        tex(p, type === 'shutter' ? 0.15 : 0.85).quad(
          [-wl / 2 + 0.3, 0.1, 0],
          [wl / 2 - 0.3, 0.1, 0],
          [wl / 2 - 0.3, 2.9, 0],
          [-wl / 2 + 0.3, 2.9, 0],
          b.uv,
        );
        p.set(a.col, 0.7).quad([-wl / 2, 2.9, 0.1], [wl / 2, 2.9, 0.1], [wl / 2, y, 0.1], [-wl / 2, y, 0.1]);
      }
      const fl = o.fl ?? (HEIGHT[type][0] + r() * (HEIGHT[type][1] - HEIGHT[type][0] + 1)) | 0,
        kind = o.kind || KIND[type][k % KIND[type].length],
        top = upper(c, y, y + fl * 3.3, kind);
      if (o.light !== 0) ctx.addLight(sm, sd * 9.2, 3, { color: a.col, reach: 15, power: a.p * 0.52 });
      // signs stacked up the near edge of the facade
      const near = dir > 0 ? -1 : 1,
        e1 = near * (wl / 2 - 0.55),
        e2 = -e1,
        z0 = y + 0.35;
      let q = z0;
      const lim = top - 0.3;
      if (o.signs) o.signs(c, z0, lim, e1, e2);
      else {
        if (type === 'jazz') {
          neonBlade(c, e2, q + 0.5, k % 2 ? 'bass' : 'sax', 1.9, k % 2 ? NEON.amber : NEON.gold, 'JAZZ');
        } else if (type === 'disco') {
          neonBlade(c, e1, q + 0.9, 'star', 1.8, NEON.cyan, 'DISCO');
          q += 4;
        } else if (type === 'kissa' && r() < 0.5) {
          neonBlade(c, e1, q + 0.3, 'cup', 1.4, NEON.amber);
          q += 2.6;
        } else if (type === 'bars' && r() < 0.5) {
          neonBlade(
            c,
            e1,
            q + 0.9,
            pick(r, ['cocktail', 'moon', 'heart', 'cat', 'palm']),
            1.5,
            pick(r, [NEON.pink, NEON.red, NEON.gold, NEON.teal]),
            'BAR',
          );
          q += 3.2;
        }
        const big = { pachinko: 9, hotel: 4, konbini: -1, izakaya: 3, sushi: 7, ramen: 13, karaoke: 12, jazz: 0, kissa: 11, disco: 2 }[
          type
        ];
        if (big >= 0 && lim - q > X.big[big].h * X.big[big].m && r() < 0.8) q += blade(c, e1, q, X.big[big]) + 0.3;
        let guard = 0;
        while (lim - q > 2.2 && guard++ < 5) {
          const s = r() < 0.3 && lim - q > 6.3 ? pick(r, X.lad) : r() < 0.14 && lim - q > 5 ? pick(r, X.big) : pick(r, X.v),
            h = s.h * s.m;
          if (h > lim - q) continue;
          if (r() < 0.12) {
            q += 1;
            continue;
          }
          q += blade(c, e1, q, s, { mode: r() < 0.05 ? 5 : 1 }) + 0.25;
        }
        if ((r() < 0.5 || type === 'bars') && type !== 'jazz') {
          let p = z0 + r() * 1.5,
            n = 0;
          while (lim - p > 2.4 && n++ < 3) {
            const s = r() < 0.3 && lim - p > 6.4 ? pick(r, X.lad) : pick(r, X.v),
              h = s.h * s.m;
            if (h > lim - p) break;
            p += blade(c, e2, p, s, { k: 0.9 }) + 0.3;
            if (r() < 0.4) break;
          }
        }
      }
      if ((kind === 'blank' || o.icon) && top - y > 5) {
        const ic = pick(r, ['cocktail', 'palm', 'moon', 'heel', 'notes', 'star']),
          cl = pick(r, [NEON.red, NEON.gold, NEON.pink, NEON.teal]),
          sz = Math.min(wl * 0.42, (top - y) * 0.62);
        neon(m, ic, 0.3, y + (top - y - sz) * 0.5, 0.42, sz, cl, { r: 0.08, emit: 4.6 });
        neon(m, ic, 0.3, y + (top - y - sz) * 0.5 + 0.06, 0.36, sz * 0.93, NEON.amber, { r: 0.04, emit: 3 });
        halo(g, 0.3, y + (top - y) / 2, 0.5, sz * 2.6, sz * 2.4, cl, 0.3);
      }
      rooftop(c, top, fl > 6);
      if (o.bill ?? (fl < 7 && wl > 8 && r() < 0.3)) billboard(c, top, o.bill ?? (r() * 8) | 0, Math.min(12, wl + 1));
      else if (r() < 0.22) {
        const ic = pick(r, ['star', 'moon', 'cocktail', 'notes', 'heart']),
          cl = pick(r, [NEON.red, NEON.gold, NEON.pink, NEON.cyan]);
        m.move(0, top + 0.8, -0.8, sd * 0.5);
        m.set('#3a3644').box(-0.9, 0, -0.2, 0.1, 3.2, 0.1).box(0.9, 0, -0.2, 0.1, 3.2, 0.1).box(0, 1.6, -0.2, 2.4, 0.08, 0.08, '');
        neon(m, ic, 0, 0.5, 0, 2.9, cl, { r: 0.07, emit: 5 });
        m.pop();
        halo(g, 0, top + 2.6, -0.4, 8, 8, cl, 0.3);
      }
      // pavement in front: vending machines, bikes, small talk
      const u = o.calm ? 0.55 : r();
      if (o.calm) {
        person(md, 3.2, 0, 1.5, -0.4, { coat: '#c9a878', legs: '#241f2c', hat: '#4a3a34' });
        person(md, 3.9, 0, 1.9, -1.4, { coat: '#b8323e', dress: 1, long: 1, bag: '#17131b' });
      }
      if (type !== 'shutter' && type !== 'konbini' && type !== 'pachinko' && u < 0.22) vending(md, g, X, e2 - near * 0.1, 0.5, k);
      if (u > 0.66 && !['disco', 'hotel'].includes(type)) {
        const n = 2 + ((r() * 2) | 0),
          x = (r() - 0.5) * (wl - 3);
        for (let i = 0; i < n; i++) {
          const t = (i / n) * TAU + r();
          person(md, x + Math.cos(t) * 0.55, 0, 1.75 + Math.sin(t) * 0.45, Q - t + Math.PI + (r() - 0.5) * 0.6, folk(r));
        }
      }
      if (u > 0.3 && u < 0.5) bike(md, e1 * 0.5, 1.5, (r() - 0.5) * 0.3, pick(r, ['#c84a3a', '#3a7a8a', '#d8b040', '#e0e0e0']));
      return top;
    };
    const widthAt = (s, w, sd) => w * (1 - sd * F0 * path.curve(s)) + 0.04,
      bag = [];
    let last = [];
    const nextType = () => {
      for (let t = 0; t < 40; t++) {
        if (!bag.length) {
          bag.push(
            'ramen',
            'bars',
            'izakaya',
            'kissa',
            'konbini',
            'record',
            'shutter',
            'sushi',
            'drug',
            'bars',
            'pachinko',
            'boutique',
            'jazz',
            'flower',
            'arcade',
            'hotel',
            'bars',
            'karaoke',
            'izakaya',
            'disco',
            'ramen',
            'kissa',
          );
          for (let i = bag.length - 1; i > 0; i--) {
            const j = (r() * (i + 1)) | 0;
            [bag[i], bag[j]] = [bag[j], bag[i]];
          }
        }
        const i = bag.findIndex(x => !last.includes(x));
        const x = bag.splice(Math.max(0, i), 1)[0];
        last.push(x);
        if (last.length > 5) last.shift();
        return x;
      }
    };
    const row = (sd, a, b, fixed = []) => {
      // fill a..b exactly
      const L = [];
      let left = b - a;
      for (const f of fixed) {
        L.push(f);
        left -= f.w;
      }
      while (left > 5.5) {
        const type = nextType(),
          [p, q] = WIDTH[type];
        let w = p + r() * (q - p);
        if (w > left - 6 && left < 19) w = left <= q + 2.5 ? left : left / 2;
        if (w < p * 0.86) {
          bag.unshift(type);
          last.pop();
          const alt = w < 6.4 ? 'shutter' : 'bars';
          L.push({ type: alt, w });
        } else L.push({ type, w });
        left -= w;
      }
      if (left > 0) L[L.length - 1].w += left;
      let s = a;
      L.forEach((l, i) => {
        const sm = s + l.w / 2,
          corner = i === 0 || i === L.length - 1,
          far = sm > 900 && sm < 1000 && sd > 0;
        const o = { ...l, D: corner ? 15 : undefined };
        if (far) o.fl = Math.min(4, l.fl ?? 3);
        if (far) o.bill = false;
        lot(sd, sm, widthAt(sm, l.w, sd), l.type, o);
        s += l.w;
      });
    };
    const FIX = {
      // hand-set stretches: the title view and the corners of the crossing
      '-1': {
        449.5: [
          { type: 'jazz', w: 13, k: 0, fl: 4, kind: 'tile', wall: '#6a4a5a', bill: false, calm: 1 },
          { type: 'flower', w: 7.6, k: 0, fl: 3, kind: 'balcony', wall: '#a08068', bill: false },
          { type: 'bars', w: 9, k: 0, fl: 7, kind: 'stairs', wall: '#8a5a4a' },
          { type: 'ramen', w: 8, k: 0, fl: 3, kind: 'stairs', wall: '#b09a88', bill: 1 },
          { type: 'record', w: 9, k: 1, fl: 5, kind: 'ribbon' },
          { type: 'konbini', w: 13, k: 0, fl: 4, kind: 'balcony' },
        ],
      },
      1: {
        411: [
          { type: 'hotel', w: 15, k: 0, fl: 7 },
          { type: 'bars', w: 8, k: 2, fl: 5 },
          { type: 'boutique', w: 9, k: 1, fl: 3 },
          { type: 'sushi', w: 8.6, k: 0, fl: 2, kind: 'tile', wall: '#b09a88', bill: 0 },
          { type: 'izakaya', w: 9.4, k: 0, fl: 4, kind: 'stairs' },
          { type: 'kissa', w: 9, k: 0, fl: 3, kind: 'balcony' },
          { type: 'pachinko', w: 16, k: 0, fl: 3, kind: 'blank', bill: 3 },
        ],
      },
    };
    const gaps = { '-1': [], 1: [] },
      blocks = { '-1': [], 1: [] };
    for (const sd of [-1, 1]) {
      let a = T0 + 1.5;
      for (const q of [...STREETS[sd], null]) {
        const [b, n] = q === 'X' ? [XS - 16, XS + 16] : q === 'P' ? PARK : q == null ? [T1 - 1.5, 0] : [q - SW / 2, q + SW / 2];
        const k = Object.keys(FIX[sd]).find(x => Math.abs(+x - a) < 1.2);
        row(sd, a, b, k ? FIX[sd][k] : []);
        blocks[sd].push([a, b]);
        if (typeof q === 'number') {
          gaps[sd].push(q);
          alley(sd, q);
        }
        a = n;
      }
    }

    // ---------- side streets ----------
    function alley(sd, s0) {
      const F = path.faceRoad(s0, sd * F0, Y0),
        mf = cq(s0).at(F),
        m = cd(s0).at(F),
        g = gq(s0).at(F),
        LEN = 60,
        hw2 = SW / 2 + 0.1;
      m.set('#232028', 0.03, 0.5).quad([-hw2, -0.03, 4.7], [hw2, -0.03, 4.7], [hw2, -0.03, -LEN], [-hw2, -0.03, -LEN]);
      for (let z = -4; z > -LEN; z -= 9)
        pool(g, (r() - 0.5) * 2, 0.0, z, 6, 11, pick(r, ['#ff9a50', '#ff6a40', '#ffc070', '#ff7a90', '#50d8c8']), 0.42);
      for (const sg of [-1, 1]) {
        // flanks of the corner buildings, then a row of tiny bars
        for (let i = 0; i < 2; i++) {
          const z = -3.2 - i * 6.2;
          m.move(sg * (SW / 2 - 0.02), 0, z, -sg * Q);
          if (r() < 0.6) {
            tex(m, 0.9).sign(X.front[(r() * 10) | 0], 0, 0, 0.04, 6.1, 3.1);
            m.set('#2a2028', 0.1).box(0, 3.05, 0.22, 6.1, 0.16, 0.5, 'f');
            const s = X.strip[(r() * 12) | 0];
            tex(m, 1.2).sign(s, 0, 3.4, 0.1, 3.4, 0.56);
          } else {
            door(m, -1, 0, 0.02, 0.95, 2.1, pick(r, ['#6a3024', '#2a4a5a', '#5a4a3a']), '#ffc070');
            m.set('#ffd090', 3).box(-1, 2.35, 0.16, 0.34, 0.16, 0.2, '');
          }
          tex(m, 0.5).sign(pick(r, X.post), 0.8, 1.1, 0.06, 0.75);
          if (r() < 0.7) ac(m, 1.4, 2.6 + r(), 0);
          m.set('#6a6470', 0.05).bar([2.5, 0, 0.1], [2.5, 9, 0.1], 0.12);
          m.pop();
          if (r() < 0.7) lantern(m, sg * (hw2 - 0.4), 2.4, z + 1.2, 0.24, 0.55, '#ff4024', 1.6);
        }
        let z = -15;
        while (z > -LEN) {
          const w = 6 + r() * 2,
            h = 3.1 + ((2 + r() * 3) | 0) * 3;
          m.move(sg * hw2, 0, z - w / 2, -sg * Q);
          mf.M.copy(m.M);
          block(mf, 0, 3, -4, w, h - 3, 8, { wall: pick(r, WALLS), style: pick(r, [0, 0, 4]), seed: r(), bright: 1, cw: 2, fh: 3 });
          tex(m, 0.95).sign(X.front[(r() * 10) | 0], 0, 0, 0.02, w, 3.05);
          m.set('#3a2a2c', 0.1).box(0, 2.95, 0.2, w, 0.14, 0.5, '');
          const n = 1 + ((r() * 3) | 0);
          for (let i = 0; i < n; i++) lantern(m, -w * 0.3 + i * 0.75, 2.2, 0.42, 0.2, 0.46, r() < 0.7 ? '#ff3c20' : '#ffe8b0', 1.6);
          if (r() < 0.12) person(m, (r() - 0.5) * 3, 0, 0.9, r() * 6, folk(r));
          m.pop();
          const c = { m, g, sd: 0, X }; // small blade signs across the lane
          const q = pick(r, X.v),
            sw = 0.72,
            sh = (sw * q.h) / q.w;
          if (r() < 0.85) {
            const x = sg * (hw2 - 0.2 - sw / 2),
              y = 3 + r() * 1.2;
            m.set('#241e2a').box(x, y - 0.04, z - 0.6, sw + 0.08, sh + 0.08, 0.16, '');
            tex(m, q.dark ? 2.1 : 1.3).sign(q, x, y, z - 0.51, sw, sh);
            halo(g, x, y + sh / 2, z - 0.4, 3.4, sh + 2.4, q.col, 0.2);
          }
          z -= w;
        }
      }
      // cap: a lit building across the end
      mf.M.copy(F);
      block(mf, 0, 0, -LEN - 7, 20, 15 + r() * 14, 13, {
        wall: pick(r, WALLS),
        style: (r() * 4) | 0,
        seed: r(),
        bright: 1.2,
        cw: 2.2,
        fh: 3.2,
      });
      tex(m, 1.15).sign(pick(r, X.front), 0, 0, -LEN + 0.1, 6.2, 3.1);
      const q = pick(r, X.big);
      tex(m, q.dark ? 2.2 : 1.4).sign(q, (r() - 0.5) * 2, 4, -LEN + 0.2, 1.7);
      halo(g, 0, 5, -LEN + 0.6, 12, 13, q.col, 0.3);
      for (let i = 0; i < 2; i++) person(m, (r() - 0.5) * 4, 0, -14 - r() * 30, r() * 6, folk(r));
      if (r() < 0.6) scooter(m, hw2 - 0.8, -5 - r() * 3, Q, pick(r, ['#d8483a', '#e8e0d0', '#2a7a8a']));
      // gate over the mouth and strings of lanterns
      if (r() < 0.55) {
        const v = (r() * 3) | 0,
          t = v !== 1;
        m.set('#7a2018', 0.3)
          .box(-hw2 + 0.2, 0, -0.6, 0.22, 5.2, 0.22)
          .box(hw2 - 0.2, 0, -0.6, 0.22, 5.2, 0.22)
          .box(0, 5.1, -0.6, SW, 0.2, 0.3, '');
        tex(m, 1.5).sign([X.yoko, X.yoko2, X.yoko3][v], 0, 4.1, -0.42, SW - 0.7, 0.96);
        m.set('#4a1814', 0.2).box(0, 4.06, -0.56, SW - 0.6, 1.04, 0.2, '');
        bulbs(m, [-hw2 + 0.4, 5.36, -0.45], [hw2 - 0.4, 5.36, -0.45], 16, t ? '#ffd060' : '#8affe8', 3.4);
        halo(g, 0, 4.6, -0.2, 8, 4, t ? '#ff7a30' : '#40e8c8', 0.3);
      }
      for (let k = 0; k < 3; k++) {
        const z = -5 - k * 13;
        for (let i = 0; i < 6; i++) {
          const t = (i + 0.5) / 6;
          lantern(
            m,
            lerp(-hw2, hw2, t),
            4.9 - Math.sin(t * Math.PI) * 0.7 + (k % 2) * 0.4,
            z,
            0.19,
            0.42,
            i % 2 ? '#ffe2a8' : '#ff4426',
            1.5,
          );
        }
      }
      m.M.copy(F);
      ctx.addLight(s0, sd * (F0 + 6), 3.4, { color: '#ff9050', reach: 17, power: 1.1 });
      used[sd].push([s0 - SW / 2 - 0.8, s0 + SW / 2 + 0.8]);
      if (r() < 0.6) steam.push([s0, sd * 14.5, 0.2]);
    }

    // ---------- blocks behind the front row, and the skyline ----------
    const second = (sd, a, b) => {
      let s = a + 9;
      while (s < b - 12) {
        const w = Math.min(b - 8 - s, 15 + r() * 14),
          sm = s + w / 2;
        const low = sd > 0 && sm > 880 && sm < 1200;
        const h = low ? 9 + r() * 5 : 20 + r() * r() * 46,
          F = path.faceRoad(sm, sd * (33 + r() * 7), 0),
          m = cq(sm).at(F);
        block(m, 0, 0, -9, w - 1, h, 18, {
          wall: pick(r, WALLS),
          style: (r() * 5) | 0,
          seed: r(),
          bright: 0.8 + r() * 0.45,
          cw: 2.4,
          fh: 3.3,
        });
        m.set('#4a4452', 0.03).box(w * 0.2, h, -9, 4, 2.6, 4);
        if (h > 34) m.set('#ff2a18', 4, 0, 4, r()).box(-w * 0.3, h + 0.7, -1, 0.4, 0.5, 0.4);
        if (h > 24 && r() < 0.5) {
          const q = pick(r, X.big);
          tex(m, q.dark ? 2.1 : 1.3).sign(q, (r() - 0.5) * w * 0.5, h - q.h * q.m * 1.6 - 1, 0.12, q.w * q.m * 1.6);
        }
        s += w + 1;
      }
    };
    for (const sd of [-1, 1]) for (const [a, b] of blocks[sd]) second(sd, a, b);
    const far = quick(new Mesher()),
      axis = path.at(TWR.s),
      inView = (x, z) => {
        const dx = x - axis.x,
          dz = z - axis.z,
          f = dx * Math.sin(axis.a) - dz * Math.cos(axis.a),
          l = dx * Math.cos(axis.a) + dz * Math.sin(axis.a);
        return Math.hypot(x - tw.x, z - tw.z) < 135 || (f > -60 && f < 420 && Math.abs(l - TWR.r) < 80);
      };
    for (let i = 0; i < 150; i++) {
      const s = T0 - 60 + r() * (T1 - T0 + 120),
        sd = r() < 0.5 ? -1 : 1,
        l = 78 + r() * r() * 380,
        p = path.pos(s, sd * l);
      let ok = !inView(p.x, p.z) && Math.abs(s - XS) > 34;
      for (let q = 0; ok && q <= path.len; q += 20) {
        const e = path.at(q);
        if (Math.hypot(e.x - p.x, e.z - p.z) < 62) ok = false;
      }
      if (!ok) continue;
      const h = 24 + r() * r() * (l > 160 ? 130 : 70),
        w = 18 + r() * 24;
      far.M.copy(path.faceRoad(s, sd * l, 0));
      block(far, 0, 0, 0, w, h, w * 0.8, { wall: pick(r, WALLS), style: (r() * 5) | 0, seed: r(), bright: 1.3, cw: 3, fh: 3.6 });
      far.set('#ff2a18', 5, 0, 4, r()).box(w / 2 - 1, h + 0.8, 0, 0.9, 0.9, 0.9, 'd');
    }

    // tunnel mouths: the city piles up over the hill
    for (const [s, dir] of [
      [T0, -1],
      [T1, 1],
    ])
      for (let i = 0; i < 13; i++) {
        const l = -66 + i * 11,
          h = [34, 22, 28, 18, 24, 14, 20, 12, 26, 17, 30, 24, 36][i],
          S = s + dir * (13 + (i % 3) * 5),
          p = path.frame(s + dir * 4, 0, 0, dir > 0 ? 0 : Math.PI),
          m = cq(s - dir * 2).at(p),
          g = gq(s - dir * 2).at(p);
        m.building(l, 9.4, -14 - (i % 3) * 5, 10.4, h, 11, {
          wall: WALLS[i % 12],
          style: [0, 4, 1, 3, 2][i % 5],
          seed: r(),
          bright: 1,
          cw: 2.1,
          fh: 3.2,
          skip: 'f',
        });
        if (i % 2 === 0) {
          const q = X.big[(i + (dir > 0 ? 3 : 8)) % 15];
          tex(m, q.dark ? 2.1 : 1.3).sign(q, l + 3, 12, -14 - (i % 3) * 5 + 5.7, 2);
          halo(g, l + 3, 16, -14 - (i % 3) * 5 + 6, 10, 14, q.col, 0.25);
        }
      }

    for (const [s, dir] of [
      [T0, -1],
      [T1, 1],
    ]) {
      // dress the portal: name board, road signs, ivy and a few machines at its foot
      const F = path.frame(s - dir * 0.1, 0, Y0, dir > 0 ? 0 : Math.PI),
        m = cq(s - dir * 2).at(F),
        g = gq(s - dir * 2).at(F);
      m.set('#2a2632').box(0, 7.4, 0.12, 6.4, 1.2, 0.2, '');
      tex(m, 1.05).sign(X.H('飯倉トンネル', '#fff0c8', '#2a4a3a', '#d8c890', '', false, 16), 0, 7.45, 0.24, 6.2, 1.08);
      for (const sg of [-1, 1]) {
        tex(m, 0.8).sign(X.bill[sg > 0 ? 0 : 5], sg * 15.4, 4.6, 0.1, 9.4, 3.4);
        m.set('#fff0d0', 3).box(sg * 15.4, 8.3, 0.6, 8, 0.08, 0.14, '');
        m.set('#2a2632').box(sg * 15.4, 8.36, 0.3, 8, 0.06, 0.7, '');
        for (let i = 0; i < 14; i++)
          m.set(pick(r, ['#2f5a3a', '#3f7048', '#274a34']), 0.09).geo(
            BLOB,
            new THREE.Matrix4().compose(
              V3(sg * (10.6 + r() * 15), 9.4 - r() * r() * 3.2, 0.1),
              new THREE.Quaternion(),
              V3(0.7 + r() * 0.7, 0.4 + r() * 0.5, 0.3),
            ),
          );
        tex(m, 0.6)
          .sign(X.post[sg > 0 ? 7 : 1], sg * 10.6, 1, 0.08, 0.9)
          .sign(X.post[sg > 0 ? 9 : 4], sg * 11.7, 1, 0.08, 0.9);
      }
    }
    crossing();
    park();
    footbridge();
    kerbs();
    const [tm, tg] = tower(tw, -at.a + 0.32);
    group.add(tm.mesh(ctx.mat), far.mesh(ctx.mat));
    {
      const o = tg.mesh(ctx.glow);
      o.renderOrder = 9;
      group.add(o);
    }

    // ---------- Roppongi crossing under the elevated expressway ----------
    function crossing() {
      const F = path.frame(XS, 0, 0),
        m = cq(XS + 2).at(F),
        g = gq(XS + 2).at(F),
        DK = 8.75,
        sod = '#ffb060';
      for (const sd of [-1, 1]) used[sd].push([XS - 23, XS + 23]);
      for (const sg of [-1, 1]) {
        const X0 = sg * 12.1,
          X1 = sg * 300,
          qx = (a, b, z0, z1, y) => {
            const l = Math.min(a, b),
              h = Math.max(a, b);
            m.quad([l, y, z1], [h, y, z1], [h, y, z0], [l, y, z0]);
          };
        m.set('#25222c', 0.02, 0.55);
        qx(X0, X1, -13, 13, 0.13);
        qx(sg * 7.75, X0, -12, 12, 0.185);
        m.set('#4a4450', 0.04);
        qx(X0, X1, -16.2, -12.6, 0.24);
        qx(X0, X1, 12.6, 16.2, 0.24);
        m.set('#d8d0c4', 0.06);
        for (const z of [-0.2, 0.2]) qx(sg * 19, X1, z - 0.07, z + 0.07, 0.15);
        for (let x = 20; x < 220; x += 10)
          for (const z of [-6.4, -3.3, 3.3, 6.4]) if (Math.abs(z) < 6) qx(sg * x, sg * (x + 5), z - 0.08, z + 0.08, 0.15);
        for (let z = -11.6; z < 11.6; z += 1.1) qx(sg * 13.2, sg * 16.8, z, z + 0.55, 0.2);
        m.set('#d8d0c4', 0.06);
        sg > 0 ? qx(18.2, 18.7, 0.4, 12, 0.15) : qx(-18.2, -18.7, -12, -0.4, 0.15);
        // both kerbs of the cross avenue
        for (const fl of [-1, 1]) {
          let x = 28.5;
          while (x < 262) {
            const w = 9 + r() * 7,
              h = 13 + r() * 22;
            m.move(sg * (x + w / 2), 0.1, fl * 16.4, fl > 0 ? Math.PI : 0);
            g.M.copy(m.M);
            m.building(0, 3.6, -7, w, h, 14, {
              wall: pick(r, WALLS),
              style: (r() * 5) | 0,
              seed: r(),
              cw: 2.1,
              fh: 3.3,
              bright: 1,
              skip: 'f',
            });
            tex(m, 1.05).sign(X.front[(r() * 10) | 0], 0, 0, 0.05, w, 3.65);
            m.set('#3a2a30', 0.1).box(0, 3.5, 0.3, w, 0.2, 0.7, '');
            const s = X.H(
              ['焼肉 牡丹', '中国料理 龍門', '酒場 一番', '麻雀 白', 'サウナ 泉', '喫茶 白樺', 'バー 灯台', '寿司 魚辰'][(r() * 8) | 0],
              ...VCOL[(r() * 14) | 0].slice(0, 3),
            );
            tex(m, 1.3).sign(s, 0, 3.8, 0.12, Math.min(w - 1, 6), 0.95);
            if (r() < 0.3) {
              const q = pick(r, X.bill);
              tex(m, 1.1).sign(q, 0, h + 4.6, -1, Math.min(w, 11));
            }
            wash(
              g,
              [-w / 2, 0.15, 0.3],
              [w / 2, 0.15, 0.3],
              [w / 2, 0.15, 6],
              [-w / 2, 0.15, 6],
              pick(r, ['#ffb060', '#ff8050', '#e8f0ff', '#ff90a0']),
              0.4,
            );
            g.M.copy(F);
            m.pop();
            {
              const q = r() < 0.35 ? pick(r, X.lad) : r() < 0.4 ? pick(r, X.big) : pick(r, X.v),
                sw = q.w * q.m * 1.15,
                sh = q.h * q.m * 1.15,
                bx = sg * x,
                z = fl * (15.9 - sw / 2);
              if (sh < h) {
                m.move(bx, 4.2, z, -sg * Q);
                m.set('#241e2a').box(0, -0.05, 0, sw + 0.1, sh + 0.1, 0.2, '');
                tex(m, q.dark ? 2.2 : 1.35).sign(q, 0, 0, 0.11, sw, sh);
                m.pop();
              }
            }
            x += w + 0.3;
          }
          for (let x = 34; x < 250; x += 30) {
            m.set('#5a5866', 0.04).cyl(sg * x, 0.2, fl * 12.3, 0.12, 0.08, 7.6, 6, false);
            m.bar([sg * x, 7.7, fl * 12.3], [sg * x, 8, fl * 10.4], 0.08);
            m.set(sod, 6).box(sg * x, 7.92, fl * 10.2, 0.5, 0.1, 0.9, '');
            g.set(sod, 0.16, 1).cyl(sg * x, 0.2, fl * 10.2, 3.6, 0.2, 7.7, 10, false);
            pool(g, sg * x, 0.27, fl * 9.6, 13, 13, sod, 0.3);
          }
          // the flanks of the corner blocks get their own shop windows
          for (let i = 0; i < 2; i++) {
            m.move(sg * (16.4 + i * 7.2), 0.17, fl * 15.95, fl > 0 ? Math.PI : 0);
            g.M.copy(m.M);
            tex(m, 1.1).sign(X.front[(i * 3 + fl + sg + 4) % 10], 0, 0, 0.06, 7.1, 3.5);
            m.set('#2a2030', 0.1).box(0, 3.45, 0.3, 7.1, 0.16, 0.8, '');
            const s = X.H(
              ['ビヤホール 星', '純喫茶 舟', '薬局 明星', '酒場 夜行列車'][(i + fl + sg + 4) % 4],
              ...VCOL[(i * 5 + fl + sg + 6) % 14].slice(0, 3),
            );
            tex(m, 1.4).sign(s, 0, 3.75, 0.1, 5.6, 0.95);
            for (let j = 0; j < 3; j++) {
              const q = pick(r, X.v);
              blade({ m, g, sd: -1 }, -3 + j * 2.7, 5.2 + (j % 2), q, { k: 0.95 });
            }
            wash(g, [-3.6, 0.06, 0.1], [3.6, 0.06, 0.1], [3.6, 0.06, 5], [-3.6, 0.06, 5], '#ffb070', 0.4);
            g.M.copy(F);
            m.pop();
          }
          for (let i = 0; i < 5; i++) {
            const f = folk(r);
            person(m, sg * (12.8 + r() * 3), 0.2, fl * (13 + r() * 2.6), r() * TAU, f);
          }
        }
        const cars =
          sg > 0
            ? [
                [21.5, 2.2, 1],
                [27.5, 2, 1],
                [22, 6, 1],
                [30, 6.2, 1],
                [44, -3, 0],
                [70, -6, 0],
                [58, 3, 1],
              ]
            : [
                [21.5, -2.2, 1],
                [22.4, -6, 1],
                [28.4, -2, 1],
                [46, 3, 0],
                [62, 6, 0],
                [80, -3, 1],
              ];
        cars.forEach(([x, z, to], i) => {
          saloon(m, sg * x, z, sg * (to ? Q : -Q), pick(r, ['#e8a020', '#d8d4cc', '#2a3a5a', '#7a2a30', '#e8e4dc', '#1c1c24']), {
            taxi: i % 3 === 0,
          });
          if (to) {
            pool(g, sg * (x - 4.5), 0.2, z, 5.4, 2.6, '#ffe8b8', 0.5);
          }
        });
        m.building(sg * 312, 0, 0, 24, 52, 60, { wall: '#5a5a6a', style: 2, seed: 0.3 + sg * 0.2, bright: 1.1, cw: 3, fh: 3.6 });
        halo(g, sg * 299, 20, 0, 1, 1, '#ff9050', 0);
        g.push(new THREE.Matrix4().makeRotationY(Q).setPosition(sg * 180, 0, 0));
        halo(g, 0, 8, 0, 60, 34, '#ff9a58', 0.3);
        g.pop();
        // piers
        for (let x = 16.4; x < 300; x += 32) {
          const c = '#a8b0a4';
          m.set(c, 0.1).box(sg * x, 0.1, 0, 2, 6.6, 2.2);
          m.set('#e8c030', 0.2).box(sg * x, 0.3, 0, 2.06, 0.5, 2.26, 'd');
          m.set('#26242c', 0.1).box(sg * x, 0.8, 0, 2.06, 0.5, 2.26, 'd');
          grad(
            m,
            [sg * x + (sg > 0 ? -1.01 : 1.01), 1.4, sg > 0 ? -1.1 : 1.1],
            [sg * x + (sg > 0 ? -1.01 : 1.01), 1.4, sg > 0 ? 1.1 : -1.1],
            [sg * x + (sg > 0 ? -1.01 : 1.01), 6.7, sg > 0 ? 1.1 : -1.1],
            [sg * x + (sg > 0 ? -1.01 : 1.01), 6.7, sg > 0 ? -1.1 : 1.1],
            [sod, 0.16],
            [c, 0.05],
          );
          m.set(c, 0.1).box(sg * x, 6.2, 0, 1.7, 0.9, 13, '');
        }
      }
      // steel box girders, deck, parapets
      const L = 300;
      for (const z of [-5.4, 0, 5.4]) {
        m.set('#7f9488', 0.1).box(0, 6.95, z, L * 2, 1.15, 1.7, 'lrt');
        m.set('#5f7068', 0.05);
        for (let x = -60; x <= 60; x += 3) m.box(x, 6.9, z, 0.12, 1.2, 1.86, 't');
      }
      grad(m, [-L, 8.1, -8.6], [L, 8.1, -8.6], [L, 8.1, 8.6], [-L, 8.1, 8.6], ['#8a7a68', 0.17], ['#8a7a68', 0.17]);
      m.set('#33313c', 0.03).box(0, 8.1, 0, L * 2, 0.65, 17.4, 'dlr');
      for (const sg of [-1, 1]) {
        m.set('#98a89c', 0.15).box(0, 7.5, sg * 8.75, L * 2, 1.95, 0.24, 'lr');
        m.set('#e8efe4', 0.3).box(0, 9.38, sg * 8.75, L * 2, 0.12, 0.34, 'lr');
        m.set('#5c6c64', 0.1);
        for (let x = -90; x <= 90; x += 3) m.box(x, 7.5, sg * 8.9, 0.1, 1.9, 0.1, 'td');
        m.set('#ffb050', 5);
        for (let x = -87; x <= 87; x += 6) m.box(x, 9.5, sg * 8.75, 0.28, 0.1, 0.16, 'd');
        m.move(0, 0, sg * 8.98, sg > 0 ? 0 : Math.PI);
        for (const x of [-7.4, 7.4]) neonText(m, 'ROPPONGI', x, 7.72, 0.1, 1.36, '#fff0d8', { r: 0.13, emit: 1.5 });
        m.pop();
        halo(g, 0, 8.4, sg * 9.2, 34, 7, '#ffe8c8', 0.16);
      }
      for (let x = -240; x <= 240; x += 34) {
        m.set('#6a6874', 0.05).cyl(x, 8.75, 0, 0.14, 0.09, 8.4, 6, false);
        for (const sg of [-1, 1]) {
          m.bar([x, 17, 0], [x, 17.5, sg * 3], 0.09);
          m.set('#ffb860', 6).box(x, 17.4, sg * 3.3, 0.34, 0.12, 1.1, '');
          g.set('#ffa850', 0.13, 1).cyl(x, 8.8, sg * 3.3, 3.4, 0.2, 8.5, 10, false);
          m.set('#6a6874', 0.05);
        }
      }
      m.set('#ffdca8', 1.7);
      for (let x = -57; x <= 57; x += 6) for (const z of [-2.7, 2.7]) m.box(x, 8, z, 1.3, 0.08, 0.2, 't'); // lamps under the deck
      tex(m, 1.1).sign(X.shuto, -30, 9.7, 8.9, 8, 1.9).sign(X.shuto, 30, 9.7, 8.9, 8, 1.9);
      for (const l of [-10, 10]) ctx.addLight(XS, l, 6.4, { color: '#ffb868', reach: 24, power: 0.65, down: 0.6 });
    }

    // ---------- the temple park in front of the tower ----------
    function park() {
      const [a, b] = PARK,
        mid = 1062;
      for (let s = a + 1; s < b; s += 6) {
        const e = Math.min(b, s + 6),
          sm = (s + e) / 2,
          m = cq(sm).at(path.faceRoad(sm, F0, Y0)),
          g = gq(sm).at(path.faceRoad(sm, F0, Y0)),
          w = widthAt(sm, e - s, 1) + 0.4;
        if (Math.abs(sm - mid) > 6) {
          for (let k = 0; k < 3; k++)
            for (let i = 0; i < 6; i++)
              m.set(pick(r, ['#8a8078', '#746c68', '#9a9086', '#665e60']), 0.07).box(
                -w / 2 + ((i + 0.5 + (k % 2) * 0.25) * w) / 6,
                k * 0.42,
                -0.3 + r() * 0.06,
                w / 6 - 0.05,
                0.39,
                0.6,
                'fd',
              );
          m.set('#a89c90', 0.09).box(0, 1.26, -0.3, w, 0.14, 0.8, 'f');
          m.set('#3c5a34', 0.12);
          for (let i = 0; i < 3; i++)
            m.geo(BLOB, new THREE.Matrix4().compose(V3(-w / 2 + ((i + 0.5) * w) / 3, 1.5, -1), new THREE.Quaternion(), V3(1.4, 0.65, 0.7)));
        }
        m.set('#5a4a40', 0.07).quad([-w / 2 - 1, 0.0, 0], [w / 2 + 1, 0.0, 0], [w / 2 + 3, 0.0, -48], [-w / 2 - 3, 0.0, -48]);
        m.set('#1c2a24', 0.06);
        for (let i = 0; i < 2; i++) {
          const h = 6 + r() * 5;
          m.geo(
            BLOB,
            new THREE.Matrix4().compose(V3((r() - 0.5) * 6, h * 0.5, -50 - r() * 9), new THREE.Quaternion(), V3(4.2, h * 0.62, 3.4)),
          );
        }
      }
      for (let i = 0; i < 19; i++) {
        const s = a + 5 + (i % 10) * 13.2 + (i > 9 ? 6 : 0),
          l = i > 9 ? 31 + r() * 9 : 16 + r() * 3;
        if (Math.abs(s - mid) < (i > 9 ? 13 : 9)) continue;
        const m = cq(s).at(path.faceRoad(s, l, Y0)),
          g = gq(s).at(path.faceRoad(s, l, Y0));
        ginkgo(m, X, r, 0, 0, 7.5 + r() * 3);
        pool(g, 0, 0.04, 0, 8, 8, '#ffb850', 0.4);
      }
      const F = path.faceRoad(mid, F0, Y0),
        m = cq(mid).at(F),
        g = gq(mid).at(F);
      m.set('#a89a88', 0.16).quad([-3, 0.03, 4], [3, 0.03, 4], [3, 0.03, -24], [-3, 0.03, -24]);
      wash(g, [-6, 0.05, -20], [6, 0.05, -20], [4, 0.05, 3], [-4, 0.05, 3], '#ffb060', 0.4);
      const toro = (x, z) => {
        m.set('#a8a098', 0.14).box(x, 0, z, 0.8, 0.24, 0.8);
        lathe(
          m,
          x,
          0.2,
          z,
          [
            [0, 0.3],
            [0.1, 0.16],
            [1.0, 0.15],
            [1.1, 0.34],
          ],
          6,
        );
        m.set('#ffc870', 3).box(x, 1.32, z, 0.4, 0.38, 0.4, 'td');
        m.set('#a8a098', 0.14);
        for (const [p, q] of [
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1],
        ])
          m.box(x + p * 0.21, 1.32, z + q * 0.21, 0.08, 0.38, 0.08);
        lathe(
          m,
          x,
          1.7,
          z,
          [
            [0, 0.58],
            [0.14, 0.4],
            [0.34, 0.12],
            [0.5, 0.1],
            [0.6, 0.01],
          ],
          6,
        );
        halo(g, x, 1.5, z + 0.4, 2.2, 2.2, '#ffb050', 0.5);
      };
      for (let i = 0; i < 4; i++) for (const sg of [-1, 1]) toro(sg * 4, -1.6 - i * 5.2);
      // vermilion gate, floodlit
      const V = '#d8401c';
      m.move(0, 0, -27);
      m.set('#8a8078', 0.16).box(0, 0, 0, 17, 0.7, 8);
      for (const x of [-6.6, -2.4, 2.4, 6.6])
        for (const z of [-2.4, 0, 2.4]) {
          m.set(V, 0.5).cyl(x, 0.7, z, 0.38, 0.36, 5, 9, false);
          m.set('#e8d0a0', 0.4).cyl(x, 0.7, z, 0.48, 0.46, 0.3, 9);
        }
      m.set('#c03a1a', 0.45).box(0, 5.1, 0, 14.4, 0.5, 5.8, '').box(0, 4.3, 2.4, 14, 0.3, 0.3, '');
      m.set('#f0dcc0', 0.5).box(-4.5, 0.9, 0, 3.6, 3.4, 0.3).box(4.5, 0.9, 0, 3.6, 3.4, 0.3);
      m.set('#ffd890', 2).box(0, 4.7, 1, 11, 0.08, 0.3, '');
      roof(m, 18.5, 10.5, 5.6, 1.5, 0.74);
      m.set(V, 0.5).box(0, 7.0, 0, 12.6, 0.5, 5.2, '');
      for (let x = -5.8; x <= 5.8; x += 1.93) m.set(V, 0.55).cyl(x, 7.4, 2.3, 0.22, 0.22, 2.4, 7, false);
      m.set('#f4e4cc', 0.55).box(0, 7.4, 0, 11.4, 2.4, 4.2);
      m.set('#5a2a1c', 0.3);
      for (let x = -4.8; x <= 4.8; x += 1.93) m.box(x, 7.7, 2.12, 1.1, 1.6, 0.06, '');
      m.set(V, 0.55).box(0, 7.9, 2.75, 13.2, 0.12, 0.12, '').box(0, 8.3, 2.75, 13.2, 0.1, 0.1, '');
      roof(m, 17, 10, 9.9, 3.4, 0.5);
      lantern(m, 0, 2.7, 1.2, 0.85, 1.7, '#ff4a24', 1.3);
      tex(m, 1.3).sign(X.lan[0], 0, 3.1, 2.06, 1.3, 0.8);
      m.pop();
      g.set('#ff9a50', 0.3, 0, 1).quad([-13, 0, -21], [13, 0, -21], [13, 15, -21], [-13, 15, -21]);
      for (let i = 0; i < 7; i++) person(m, (r() - 0.5) * 7, 0.03, -3 - r() * 18, r() * TAU, folk(r));
      ctx.addLight(mid, 32, 5, { color: '#ff9a50', reach: 26, power: 2.6 });
      ctx.addLight(mid - 20, 17, 3, { color: '#ffb860', reach: 20, power: 1.2 });
      ctx.addLight(mid + 24, 17, 3, { color: '#ffb860', reach: 20, power: 1.2 });
      // oden cart by the wall
      {
        const s = 1030,
          m = cq(s).at(path.faceRoad(s, 11.4, Y0)),
          g = gq(s).at(path.faceRoad(s, 11.4, Y0));
        m.set('#7a4a2a', 0.3).box(0, 0.5, 0, 2.6, 0.6, 1.2, '');
        m.set('#c8a878', 0.6).box(0, 1.1, 0, 2.8, 0.07, 1.4, '');
        m.set('#d8d8dc', 0.8).box(-0.4, 1.17, 0, 1.2, 0.18, 0.7);
        for (const [x, z] of [
          [-1.25, -0.55],
          [1.25, -0.55],
          [-1.25, 0.55],
          [1.25, 0.55],
        ])
          m.set('#5a3420', 0.3).box(x, 0, z, 0.09, 2.5, 0.09);
        awning(m, 0, 2.75, -0.7, 3, 1.5, 0.2, ['#c8281c', '#f0e0c0'], { e: 0.4 });
        tex(m, 0.85).sign(X.noren[4], 0, 2.0, 0.72, 2.6, 0.5);
        lantern(m, 1.5, 1.7, 0.5, 0.24, 0.6, '#ff3a20', 1.7);
        lantern(m, -1.5, 1.7, 0.5, 0.24, 0.6, '#ff3a20', 1.7);
        m.set('#ffd080', 4).box(0, 2.35, 0, 0.3, 0.12, 0.3, '');
        person(m, 0.3, 0, -1.1, 0, { coat: '#3a4a7a', apron: '#f0e8d8', e: 0.3 });
        person(m, -0.7, 0, 1.1, Math.PI, { ...folk(r), e: 0.16 });
        person(m, 0.5, 0, 1.15, Math.PI - 0.2, { ...folk(r), e: 0.16 });
        m.set('#8a8a90').move(0, 0.4, 0).pop();
        halo(g, 0, 1.8, 0.9, 5, 4, '#ff8a40', 0.35);
        pool(g, 0, 0.04, 0.8, 6, 5, '#ffa050', 0.5);
        steam.push([s, 11.4, 1.6]);
        used[1].push([s - 3, s + 3]);
      }
    }
    /** Temple roof: slopes that sag, corners that lift */
    function roof(m, w, d, y, h, rk) {
      const P = (u, t, sg, end) => {
        const lift = 0.7 * Math.pow(Math.abs(u), 5) * (1 - t) + 0,
          W = (w / 2) * (1 - t * (1 - rk)),
          D = (d / 2) * (1 - t);
        return end ? [sg * W, y + h * Math.pow(t, 1.35) + lift, u * D * -sg] : [u * W * sg, y + h * Math.pow(t, 1.35) + lift, sg * D];
      };
      const cols = [-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1],
        rows = [0, 0.2, 0.45, 0.72, 1];
      m.set('#46505a', 0.14);
      for (const sg of [-1, 1]) {
        m.surface(rows.map(t => cols.map(u => P(u, t, sg))));
        m.surface(rows.map(t => cols.map(u => P(u, t, sg, true))));
      }
      m.set('#c84a20', 0.5);
      for (const sg of [-1, 1])
        for (let i = 0; i + 1 < cols.length; i++)
          for (const e of [false, true]) {
            const A = P(cols[i], 0, sg, e),
              B = P(cols[i + 1], 0, sg, e);
            m.quad([A[0], A[1] - 0.34, A[2]], [B[0], B[1] - 0.34, B[2]], B, A);
          }
      m.set('#b8583a', 0.34).quad([-w / 2, y - 0.1, -d / 2], [w / 2, y - 0.1, -d / 2], [w / 2, y - 0.1, d / 2], [-w / 2, y - 0.1, d / 2]);
      m.set('#5a646e', 0.16).box(0, y + h - 0.1, 0, w * rk + 0.4, 0.5, 0.5, '');
      for (const sg of [-1, 1]) m.box(sg * ((w * rk) / 2 + 0.1), y + h, 0, 0.3, 1, 0.5, '');
    }

    // ---------- pedestrian bridge ----------
    function footbridge() {
      const F = path.frame(BRIDGE, 0, 0),
        m = cq(BRIDGE).at(F),
        g = gq(BRIDGE).at(F),
        c = '#7ab0a0',
        e = 0.14;
      for (const sd of [-1, 1]) used[sd].push([BRIDGE - 2.4, BRIDGE + 14.5]);
      m.set('#6a7a78', 0.1).box(0, 5.55, 0, 21.4, 0.5, 2.7, '');
      m.set(c, e).box(0, 5.45, -1.35, 21.4, 0.75, 0.12, '').box(0, 5.45, 1.35, 21.4, 0.75, 0.12, '');
      for (const z of [-1.35, 1.35]) {
        m.set(c, e).box(0, 7.1, z, 21.4, 0.09, 0.09, '').box(0, 6.6, z, 21.4, 0.05, 0.05, '');
        for (let x = -10.6; x <= 10.6; x += 0.55) m.box(x, 6.1, z, 0.05, 1.05, 0.05, 'td');
      }
      m.set('#fff2d8', 3.6);
      for (let x = -9; x <= 9; x += 3) m.box(x, 5.5, 0, 1.2, 0.06, 0.2, '');
      tex(m, 1.05).sign(X.H('六本木五丁目歩道橋', '#1c3a6a', '#f0f4f4', '#3a6a9a', '', false, 16), -3.4, 5.5, 1.45, 6.2, 0.68);
      tex(m, 0.95).sign(X.H('とび出すな 車は急に 止まれない', '#c02018', '#fff8e0', '#e8b030', '', false, 16), 4.6, 5.5, 1.45, 7.6, 0.68);
      for (const sg of [-1, 1]) {
        m.set(c, e).cyl(sg * 8.4, 0.16, 0, 0.26, 0.22, 5.4, 9, false);
        m.box(sg * 9.4, 5.2, 0, 2.6, 0.4, 2.4, '');
        const n = 22;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          m.set('#8a9490', 0.16).box(sg * 9.35, 5.9 - t * 5.7 - 0.16, -1.6 - t * 11, 1.8, 0.14, 0.56, '');
        }
        for (const q of [-0.95, 0.95]) {
          m.set(c, e)
            .bar([sg * 9.35 + q, 5.8, -1.3], [sg * 9.35 + q, 0.2, -12.6], 0.22)
            .bar([sg * 9.35 + q, 7.0, -1.3], [sg * 9.35 + q, 1.3, -12.6], 0.08);
          for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            m.box(sg * 9.35 + q, 5.8 - t * 5.6, -1.3 - t * 11.3, 0.05, 1.15, 0.05, 'td');
          }
        }
      }
      person(m, -3, 6.05, 0, 0.4, folk(r));
      person(m, -2.2, 6.05, 0.2, -0.5, folk(r));
      person(m, 5, 6.05, -0.3, Q, folk(r));
      pool(g, 0, 0.04, 0, 22, 9, '#ffe0b0', 0.16);
      ctx.addLight(BRIDGE, 0, 5.3, { color: '#ffe0b0', reach: 16, power: 0.5, down: 0.8 });
    }

    // ---------- kerbside: rails, poles, trees, phones, bikes, buses ----------
    function kerbs() {
      const lampAt = { '-1': [], 1: [] };
      for (let s = T0 + 16, i = 0; s < T1 - 8; s += 30, i++) lampAt[i % 2 ? 1 : -1].push(s);
      const free = (sd, a, b) => a > T0 + 3 && b < T1 - 3 && !used[sd].some(([p, q]) => a < q && b > p),
        take = (sd, a, b) => used[sd].push([a, b]);
      const poles = { '-1': [], 1: [] };
      for (const c of CROSS) for (const sd of [-1, 1]) take(sd, c - 2.3, c + 2.3);
      for (const sd of [-1, 1]) lampAt[sd].forEach(s => take(sd, s - 0.5, s + 0.5));
      const K = (s, lat, far) => {
        const F = path.faceRoad(s, lat, Y0);
        return [(far ? cq : cd)(s).at(F), gq(s).at(F)];
      };
      for (const c of CROSS)
        for (const [sd, ds, f] of [
          [-1, 3.4, 1],
          [1, -3.4, -1],
        ])
          if (Math.abs(c - XS) > 30 || c > XS === f > 0) {
            const F = path.frame(c + ds, sd * 8.35, Y0);
            signal(cq(c + ds).at(F), gq(c + ds).at(F), sd, 5.2, f);
          }
      for (const sd of [-1, 1])
        for (let s = T0 + (sd < 0 ? 12 : 26), i = 0; s < T1 - 10; s += 33, i++) {
          let q = s;
          for (const d of [0, 1.5, -1.5, 3, -3, 5, -5, 7])
            if (free(sd, s + d - 0.4, s + d + 0.4)) {
              q = s + d;
              break;
            }
          if (!free(sd, q - 0.3, q + 0.3)) continue;
          take(sd, q - 0.5, q + 0.5);
          pole(K(q, sd * 8.25, 1)[0], X, r, 0, r() < 0.45);
          poles[sd].push(q);
        }
      // cables: bundles from pole to pole, drops to the houses, a few across the street
      const cc = ['#15121b', '#1c1822', '#121018'];
      for (const sd of [-1, 1])
        for (let i = 0; i + 1 < poles[sd].length; i++) {
          const a = poles[sd][i],
            b = poles[sd][i + 1];
          if (b - a > 60) continue;
          const m = cd((a + b) / 2),
            P = (s, l, y) => path.pos(s, sd * l, y);
          for (const [l, y, g, t] of [
            [7.3, 10.2, 0.5, 0.025],
            [9.1, 10.2, 0.45, 0.025],
            [7.55, 9.4, 0.7, 0.03],
            [8.95, 9.4, 0.6, 0.03],
            [8.25, 8.45, 0.9, 0.055],
            [8.35, 7.4, 1.2, 0.035],
          ]) {
            m.set(pick(r, cc));
            cable(m, P(a, l, y), P(b, l, y + (r() - 0.5) * 0.3), g * (0.7 + r() * 0.6), t, 6);
          }
          for (let k = 0; k < 2; k++) {
            const s1 = a + (r() - 0.5) * 22;
            m.set(pick(r, cc));
            cable(m, P(a, 8.4, 8.2 + r() * 1.6), P(s1, 12.3, 5 + r() * 4), 0.4 + r() * 0.4, 0.025, 4);
          }
          if (sd < 0 && i % 2 === 1 && Math.abs(a - XS) > 35) {
            const e = poles[1].reduce((p, q) => (Math.abs(q - a) < Math.abs(p - a) ? q : p), 1e9);
            if (Math.abs(e - a) < 26)
              for (const y of [9.6, 8.9, 8.2]) {
                m.set(pick(r, cc));
                cable(m, path.pos(a, -8.2, y), path.pos(e, 8.2, y + 0.2), 0.7 + r() * 0.5, 0.028, 8);
              }
          }
        }
      // the blue direction board before the crossing
      {
        const s = 706,
          F = path.frame(s, -8.4, Y0),
          m = cq(s).at(F);
        m.set('#a0a4a8', 0.08).cyl(0, 0, 0, 0.16, 0.13, 7.6, 8);
        m.bar([0, 7.1, 0], [4.6, 7.4, 0], 0.12).bar([0, 6.1, 0], [4.6, 6.3, 0], 0.1);
        m.set('#8a9098', 0.1).box(3, 5.45, -0.06, 4.5, 3.1, 0.1, '');
        tex(m, 0.85).sign(X.road, 3, 5.5, 0.01, 4.4, 3.0);
        m.set('#fff0d8', 3).box(3, 5.36, 0.5, 3, 0.07, 0.14, '');
        take(-1, s - 0.6, s + 0.6);
      }
      // bus stops
      for (const [sd, s] of [
        [-1, 612],
        [1, 1396],
      ]) {
        take(sd, s - 4, s + 5);
        const [m, g] = K(s, sd * 8.9);
        m.set('#8a98a0', 0.12);
        for (const x of [-2.6, 2.6]) for (const z of [-0.55, 0.5]) m.box(x, 0, z, 0.08, 2.45, 0.08);
        m.set('#3a4a5a', 0.14).box(0, 2.45, 0, 5.9, 0.12, 1.7, '');
        m.set('#f0fff8', 2.6).box(0, 2.39, 0, 5, 0.05, 0.2, '');
        m.set('#7a5a3c', 0.25).box(-0.6, 0.42, -0.3, 3.4, 0.07, 0.42, '');
        for (const x of [-2, 0.8]) m.box(x, 0, -0.3, 0.08, 0.42, 0.36);
        tex(m, 1.3).sign(X.post[7], 2.05, 0.75, -0.5, 1.05, 1.42, true);
        m.set('#c8d8e0', 0.2).box(-0.6, 0.8, -0.58, 3.6, 0.05, 0.04, '').box(-0.6, 2, -0.58, 3.6, 0.05, 0.04, '');
        person(m, -1.4, -0.28, -0.3, 0, { ...folk(r), sit: 1, e: 0.14 });
        person(m, -0.2, -0.28, -0.3, 0.2, { ...folk(r), sit: 1, e: 0.14 });
        person(m, 3.3, 0, 0.2, -0.6, { ...folk(r), e: 0.12 });
        m.set('#8a98a0', 0.12).cyl(3.9, 0, 0.3, 0.05, 0.05, 2.7, 6);
        m.move(3.9, 2.5, 0.3, 0, Q).set('#f4f4f0', 0.9).cyl(0, 0, 0, 0.36, 0.36, 0.07, 12).pop();
        m.set('#d02a20', 0.9).box(3.9, 2.42, 0.38, 0.66, 0.16, 0.02, '');
        m.set('#f0ece0', 0.7).box(3.9, 1.2, 0.3, 0.44, 0.7, 0.06, '');
        pool(g, 0, 0.04, 0.3, 8, 5, '#e0fff0', 0.45);
        halo(g, 2, 1.5, -0.3, 3, 3, '#ffe8c0', 0.2);
      }
      for (const [sd, s] of [
        [-1, 472],
        [1, 480],
        [1, 640],
        [-1, 836],
        [-1, 1156],
        [1, 1300],
        [-1, 1470],
        [1, 1690],
        [-1, 1750],
      ])
        if (free(sd, s - 0.8, s + 0.8)) {
          take(sd, s - 0.9, s + 0.9);
          const [m, g] = K(s, sd * 9.0);
          phoneBooth(m, g, 0, 0, r() < 0.6 ? folk(r) : null);
          ctx.addLight(s, sd * 9, 2, { color: '#c8ffe0', reach: 8, power: 0.8 });
        }
      const tree = sd => {
        for (let s = T0 + 9 + (sd > 0 ? 8 : 0); s < T1 - 8; s += 15.5 + r() * 5)
          if (free(sd, s - 0.8, s + 0.8) && !(sd < 0 && s > 449 && s < 463)) {
            take(sd, s - 0.8, s + 0.8);
            const [m, g] = K(s, sd * 9.45, 1);
            ginkgo(m, X, r, 0, 0, 6 + r() * 1.4);
            pool(g, 0, 0.05, 0, 4.4, 4.4, '#ffb840', 0.5);
            halo(g, 0, 3.6, 0.2, 4.4, 4.4, '#ffa830', 0.1);
          }
      };
      tree(-1);
      tree(1);
      for (const sd of [-1, 1])
        for (let s = T0 + 20; s < T1 - 14; s += 32 + r() * 18) {
          const n = 2 + ((r() * 3) | 0),
            u = r();
          if (!free(sd, s - 0.6, s + n * 0.75 + 0.4)) continue;
          take(sd, s - 0.6, s + n * 0.75 + 0.4);
          for (let i = 0; i < n; i++) {
            const [m] = K(s + i * 0.75, sd * 8.75);
            u < 0.45
              ? scooter(m, 0, 0, Q + 0.25, pick(r, ['#d8483a', '#e8e0d0', '#2a7a8a', '#e0b030', '#2a2a34']))
              : bike(m, 0, 0, Q + 0.3 + (r() - 0.5) * 0.16, pick(r, ['#c84a3a', '#3a7a8a', '#d8b040', '#e0e0e0', '#5a5a9a']));
          }
        }
      for (const sd of [-1, 1])
        for (let s = T0 + 5; s < T1 - 6; s += 2)
          if (free(sd, s, s + 2.02)) {
            const [m] = K(s + 1, sd * 7.95);
            m.set('#e4ded2', 0.11)
              .box(-0.96, 0, 0, 0.1, 0.86, 0.1, 'd')
              .box(0, 0.74, 0, 2.02, 0.09, 0.08, 'dlr')
              .box(0, 0.42, 0, 2.02, 0.07, 0.06, 'dlr');
            if (((s / 2) | 0) % 3 === 0) m.set('#ff9a2a', 0.9).box(-0.96, 0.62, 0.06, 0.08, 0.1, 0.03, 'f');
          }
    }
    for (const s of [420, 531, 700, 882, 1185, 1290, 1445, 1575, 1715, 1840]) {
      const l = r() < 0.5 ? -8.5 : 8.5;
      steam.push([s, l, 0.18]);
      const m = cd(s).at(path.frame(s, l, Y0));
      m.set('#4a4650', 0.05).box(0, 0, 0, 0.8, 0.03, 0.8);
      m.set('#0c0a10', 0.02);
      for (let i = 0; i < 4; i++) m.box(-0.27 + i * 0.18, 0.03, 0, 0.09, 0.012, 0.66);
    } // pavement gratings breathe steam

    for (const [set, on] of [
      [det, 1],
      [proxy, 0],
    ])
      for (const [k, q] of set.map)
        if (!q.empty) {
          const o = q.mesh(ctx.mat);
          o.userData.k = k;
          (on ? lods : fakes).push(o);
          group.add(o);
        }
    // ---------- things that move ----------
    const add = (o, order = 0) => {
        o.frustumCulled = false;
        o.renderOrder = order;
        group.add(o);
        return o;
      },
      geo = f => {
        const m = quick(new Mesher());
        f(m);
        return m.build();
      };
    const walkMat = nightMaterial({ map: atlas.tex });
    walkMat.vertexShader = walkMat.vertexShader.replace(
      'p=instanceMatrix*p;',
      `{ float ph=dot(instanceMatrix[3].xz,vec2(3.9,2.1)),sg=p.x>0.?1.:-1.; float ax=abs(p.x),l=ax<.285?max(0.,.9-p.y):0.; if(ax>=.285||(ax>.23&&p.y>.7&&p.y<1.42)) p.z-=sin(ph)*sg*max(0.,1.4-max(p.y,.86))*.55; p.z+=sin(ph)*sg*l*.5; p.y+=max(0.,-cos(ph)*sg)*l*.12; p.y+=abs(cos(ph))*.03; } p=instanceMatrix*p;`,
    );
    const kinds = [
        { coat: '#c9a878', legs: '#241f2c', bag: '#4a2a1c' },
        { coat: '#b84a50', dress: 1, long: 1, hair: '#2a1a16', legs: '#2a1c24' },
        { coat: '#4a5a8a', legs: '#1c1c2a', hat: '#3a4468' },
        { coat: '#e8dcc8', dress: 1, long: 1, bag: '#8a2a30' },
      ],
      N = 13;
    const walkers = kinds.map(k =>
        add(
          new THREE.InstancedMesh(
            geo(m => person(m, 0, 0, 0, 0, { ...k, e: 0.09 })),
            walkMat,
            N,
          ),
        ),
      ),
      WK = kinds.flatMap((_, k) =>
        Array.from({ length: N }, (_, i) => ({
          k,
          i,
          s: r() * 270,
          sd: r() < 0.52 ? -1 : 1,
          dir: r() < 0.5 ? 1 : -1,
          v: 0.9 + r() * 0.55,
          l: 10.35 + r() * 0.95,
          h: k % 2 ? 0.93 : 1.01,
        })),
      );
    WK.forEach(w => Object.assign(w, { s0: w.s, dir0: w.dir, o: null, turned: -9 }));
    let cut = hush.cut;
    // where a walker is, in metres from the car (-70 to 200), round and round
    const along = (w, t, S) => ((((w.s + w.dir * w.v * t - S + 70) % 270) + 270) % 270) - 70;
    /** A car waits at a door (hush.at): walkers on that side turn back short of it. unseen: move one that is inside. */
    function keepOff(w, o, t, S, unseen) {
      const half = (hush.to - hush.from) / 2,
        rel = S + o - hush.at - (hush.from + half); // from the middle of the stretch
      if (Math.abs(rel) >= half) return o;
      const out = Math.sign(rel) || 1;
      if (w.dir !== out) {
        const u = w.s + w.dir * w.v * t;
        w.dir = out;
        w.s = u - w.dir * w.v * t;
        w.turned = unseen ? -9 : t;
      }
      // fresh from the far end of the loop, or behind a fade: as far outside as it was inside
      if (unseen || (w.o !== null && Math.abs(o - w.o) > 135)) w.s += out * 2 * (half - Math.abs(rel));
      return along(w, t, S);
    }
    const cv = new THREE.Color();
    walkers.forEach(w => {
      for (let i = 0; i < N; i++) w.setColorAt(i, cv.setRGB(0.65 + r() * 0.6, 0.65 + r() * 0.55, 0.65 + r() * 0.6));
    });
    const brolly = add(
      new THREE.InstancedMesh(
        geo(m => {
          m.set('#8a8a94', 0.1).bar([0.2, 0.95, 0.12], [0.16, 2.02, 0.05], 0.03);
          m.set('#ffffff', 0.16, 0.3);
          lathe(
            m,
            0.16,
            1.78,
            0.05,
            [
              [0, 0.62],
              [0.14, 0.5],
              [0.25, 0.26],
              [0.31, 0.02],
            ],
            8,
          );
          m.set('#8a8a94', 0.06);
          lathe(
            m,
            0.16,
            1.76,
            0.05,
            [
              [0, 0.02],
              [0.02, 0.3],
              [0.021, 0.62],
            ].map(([y, q]) => [y, q]),
            8,
          );
        }),
        ctx.mat,
        WK.length,
      ),
    );
    WK.forEach((_, i) =>
      brolly.setColorAt(i, cv.set(pick(r, ['#c83a3a', '#e8e4dc', '#3a5a9a', '#2a2a34', '#e0a040', '#4a8a7a', '#d87a9a', '#2a2a34']))),
    );
    brolly.visible = false;
    const deck = path.frame(XS, 0, 8.77),
      NC = 16,
      cars = add(
        new THREE.InstancedMesh(
          geo(m => saloon(m, 0, 0, 0, '#d8d0c8')),
          ctx.mat,
          NC,
        ),
      ),
      beams = add(
        new THREE.InstancedMesh(
          geo(m => {
            m.set('#ffe8b8', 0.8, 0, 1).quad([-2, 0.06, -1.5], [2, 0.06, -1.5], [2, 0.06, -13], [-2, 0.06, -13]);
            halo(m, 0, 0.6, -2.3, 3.4, 2.4, '#fff0cc', 0.9);
            halo(m, 0, 0.6, 2.3, 3, 2, '#ff3018', 0.8);
          }),
          ctx.glow,
          NC,
        ),
        11,
      ),
      CR = Array.from({ length: NC }, (_, i) => ({ x: r() * 560, z: [-6, -2.7, 2.7, 6][i % 4], v: 17 + r() * 8 + (i % 2) * 3 }));
    for (let i = 0; i < NC; i++) cars.setColorAt(i, cv.set(pick(r, ['#ffffff', '#e8a040', '#6a7aa0', '#a83a3a', '#5a5a64', '#d8d0c0'])));
    const NS = steam.length * 3,
      puffs = add(
        new THREE.InstancedMesh(new THREE.BufferGeometry().copy(geo(m => halo(m, 0, 0, 0, 1, 1, '#c8b8b8', 0.34))), ctx.glow, NS),
        12,
      );
    const search = add(
        new THREE.InstancedMesh(
          geo(m => {
            m.set('#b8a0ff', 0.22, 1);
            m.cyl(0, -1, 0, 5.5, 0.3, 1, 10, false);
          }),
          ctx.glow,
          3,
        ),
        13,
      ),
      SL = [
        [1690, -30],
        [592, 34],
        [1430, 36],
      ];
    const M = new THREE.Matrix4(),
      E = new THREE.Matrix4(),
      q4 = new THREE.Quaternion(),
      eu = new THREE.Euler(),
      v1 = V3(),
      v2 = V3(),
      HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
    return {
      update(dt, t, info) {
        const S = info.s;
        for (const [L, on] of [
          [lods, true],
          [fakes, false],
        ])
          for (const o of L) {
            const a = o.userData.k * 90 - S;
            o.visible = (a < 150 && a > -230) === on;
          }
        const wet = (brolly.visible = info.rain > 0.3);
        const unseen = cut !== hush.cut;
        cut = hush.cut;
        WK.forEach((w, n) => {
          if (!doors.length) ((w.s = w.s0), (w.dir = w.dir0)); // casual mode walks as it always has
          let o = along(w, t, S);
          if (hush.at !== null && w.sd < 0) o = keepOff(w, o, t, S, unseen);
          w.o = o;
          const s = S + o;
          if (s < T0 + 6 || s > T1 - 6) M.copy(HIDE);
          else {
            let out = w.l;
            // round a barn find's door, on the kerb side of it (campaign only)
            if (w.sd < 0) for (const d of doors) out += (8.2 - w.l) * Math.max(0, Math.min(1, (6 - Math.abs(s - d)) / 2));
            // and round the far side of a lucky cat (campaign only)
            for (const [at, side] of perches)
              if (w.sd === side) out += Math.max(0, 9.3 - out) * Math.max(0, Math.min(1, 2.5 - Math.abs(s - at)));
            // where a car may turn in to hide they are inside the houses (campaign only)
            for (const [at, side] of lanes)
              if (w.sd === side) out += Math.max(0, 14.5 - out) * Math.max(0, Math.min(1, (25 - Math.abs(s - at)) / 6));
            for (const [at, side] of courts)
              if (w.sd === side) out += Math.max(0, 25 - out) * Math.max(0, Math.min(1, (18 - Math.abs(s - at)) / 4));
            const p = path.at(s),
              l = w.sd * out;
            const turn = Math.PI * Math.max(0, 1 - Math.abs(t - w.turned) / 0.5); // half a second to turn round
            M.makeRotationY(-p.a + (w.dir > 0 ? Math.PI : 0) + turn);
            M.setPosition(p.x + Math.cos(p.a) * l, Y0, p.z + Math.sin(p.a) * l);
            if (w.h !== 1) M.scale(v2.set(w.h, w.h, w.h));
          }
          walkers[w.k].setMatrixAt(w.i, M);
          if (wet) brolly.setMatrixAt(n, M);
        });
        walkers.forEach(w => (w.instanceMatrix.needsUpdate = true));
        if (wet) brolly.instanceMatrix.needsUpdate = true;
        const near = S > XS - 420 && S < XS + 260;
        cars.visible = beams.visible = near;
        if (near) {
          CR.forEach((c, i) => {
            const d = c.z < 0 ? 1 : -1,
              x = d * (((c.x + c.v * t) % 560) - 280);
            E.makeRotationY(d > 0 ? -Q : Q).setPosition(x, 0, c.z);
            M.multiplyMatrices(deck, E);
            cars.setMatrixAt(i, M);
            beams.setMatrixAt(i, M);
          });
          cars.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
        }
        const cam = info.cam;
        steam.forEach(([s, l, y], k) => {
          const vis = Math.abs(s - S - 40) < 130;
          for (let j = 0; j < 3; j++) {
            const n = k * 3 + j;
            if (!vis) {
              puffs.setMatrixAt(n, HIDE);
              continue;
            }
            const a = (t * 0.28 + j / 3 + k * 0.37) % 1,
              z = 0.5 + a * 2,
              w = Math.sin(a * Math.PI) * z;
            path.pos(s, l + Math.sin(t * 0.5 + k + j) * a * 0.5, y + 0.2 + a * 2.6, v1);
            M.makeRotationY(Math.atan2(cam.position.x - v1.x, cam.position.z - v1.z))
              .scale(v2.set(w, z, 1))
              .setPosition(v1);
            puffs.setMatrixAt(n, M);
          }
        });
        puffs.instanceMatrix.needsUpdate = true;
        SL.forEach(([s, l], i) => {
          path.pos(s, l, 24, v1);
          eu.set(0.5 + Math.sin(t * 0.31 + i * 2) * 0.28, t * 0.17 + i * 2, 0);
          q4.setFromEuler(eu);
          M.compose(v1, q4, v2.set(1, -150, 1));
          search.setMatrixAt(i, M);
        });
        search.instanceMatrix.needsUpdate = true;
      },
    };
  },
};
