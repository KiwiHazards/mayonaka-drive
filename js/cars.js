// The cars: the hero coupe (body, cabin, wheels, lamps) and the Tokyo traffic. Everything is lofted by code.
// Car space: metres, origin on the ground under the middle, -z forward, +x right. Right-hand drive.
import { THREE, U, GLSL, Mesher, Atlas, V3, nightMaterial, glowMaterial, glassMaterial, lin, clamp, lerp, rng } from './kit.js';
import { blackCars } from './blackcars.js';
import { squad } from './squad.js';
import { haulers } from './haulers.js';
const PI = Math.PI,
  M4 = THREE.Matrix4,
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const CHROME = [0.42, 0.43, 0.47],
  RUB = '#15131b',
  LAMP = [1, 0.84, 0.58],
  RED = [1, 0.007, 0.006],
  AMBER = [1, 0.34, 0.02];

/** Monotone smooth curve through [x, y] pairs */
const curve = pts => {
  const n = pts.length;
  if (n === 1) return () => pts[0][1];
  const d = [],
    m = [];
  for (let i = 0; i + 1 < n; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++)
    m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0;
    while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0],
      t = (x - pts[i][0]) / h,
      t2 = t * t,
      t3 = t2 * t;
    return pts[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm = a => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

/** Coarse mode keeps every other sample of a patch and fewer sides on turned parts: for cars seen from outside only */
let coarse = false;
const setCoarse = on => {
    coarse = on;
  },
  thin = a => (a.length < 5 ? a : a.filter((_, i) => i % 2 === 0 || i === a.length - 1));
/** Smooth patch of f(u, v) = [x, y, z] sampled at the given parameters. ref tells which way is out. shade(u, v) may set the state per vertex. */
function patch(m, f, us, vs, ref, { nf = null, shade = null, uv = null, full = false } = {}) {
  if (coarse && !full) {
    us = thin(us);
    vs = thin(vs);
  }
  const e0 = (us[us.length - 1] - us[0]) * 2e-3,
    e1 = (vs[vs.length - 1] - vs[0]) * 2e-3,
    u0 = us[0],
    u1 = us[us.length - 1],
    v0 = vs[0],
    v1 = vs[vs.length - 1],
    nv =
      nf ||
      ((u, v) =>
        cross(sub(f(Math.min(u1, u + e0), v), f(Math.max(u0, u - e0), v)), sub(f(u, Math.min(v1, v + e1)), f(u, Math.max(v0, v - e1)))));
  const um = us[us.length >> 1],
    vm = vs[vs.length >> 1],
    c = cross(sub(f(um + e0, vm), f(um - e0, vm)), sub(f(um, vm + e1), f(um, vm - e1))),
    sg = dot(c, ref) < 0 ? -1 : 1,
    s = m.p.length / 3,
    C = us.length;
  vs.forEach((v, r) =>
    us.forEach((u, k) => {
      shade?.(u, v);
      const p = f(u, v);
      let n = norm(nv(u, v));
      if (!nf && sg < 0) n = [-n[0], -n[1], -n[2]];
      const q = uv ? uv(u, v) : [k / (C - 1), r / (vs.length - 1)];
      m.vert(...p, ...n, ...q);
    }),
  );
  for (let r = 0; r + 1 < vs.length; r++)
    for (let k = 0; k + 1 < C; k++) {
      const a = s + r * C + k,
        b = a + 1,
        d = a + C,
        g = d + 1;
      sg > 0 ? m.i.push(a, b, g, a, g, d) : m.i.push(a, g, b, a, d, g);
    }
  return m;
}
/** The same patch on both flanks: fn(sx) draws one side */
const both = fn => {
  fn(1);
  fn(-1);
};
/** Strip of width w lying on a surface along P with normals N */
function ribbon(m, P, N, w, off = 0.004) {
  const s = m.p.length / 3;
  P.forEach((p, i) => {
    const t = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])),
      n = norm(N[i] || N[0]),
      b = cross(t, n);
    for (const k of [-0.5, 0.5])
      m.vert(
        p[0] + n[0] * off + b[0] * w * k,
        p[1] + n[1] * off + b[1] * w * k,
        p[2] + n[2] * off + b[2] * w * k,
        ...n,
        k + 0.5,
        i / (P.length - 1),
      );
    if (i) {
      const a = s + i * 2 - 2;
      m.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  });
  return m;
}
/** Turn a profile [[radius, x], ...] round the x axis. hard keeps the edges crisp */
function lathe(m, prof, seg = 24, hard = true) {
  if (coarse) seg = Math.ceil(seg / 2);
  const sm = i => {
    const a = prof[Math.max(0, i - 1)],
      b = prof[Math.min(prof.length - 1, i + 1)];
    return norm([-(b[0] - a[0]), b[1] - a[1], 0]);
  };
  for (let i = 0; i + 1 < prof.length; i++) {
    const a = prof[i],
      b = prof[i + 1],
      n = norm([-(b[0] - a[0]), b[1] - a[1], 0]),
      na = hard ? n : sm(i),
      nb = hard ? n : sm(i + 1),
      s = m.p.length / 3;
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * 2 * PI,
        c = Math.cos(t),
        q = Math.sin(t);
      m.vert(a[1], a[0] * c, a[0] * q, na[0], na[1] * c, na[1] * q, k / seg, 0);
      m.vert(b[1], b[0] * c, b[0] * q, nb[0], nb[1] * c, nb[1] * q, k / seg, 1);
      if (k) {
        const o = s + k * 2 - 2;
        m.i.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
      }
    }
  }
  return m;
}
/** Box with softened long edges, for pads, seats and housings: centre, size, corner radius */
function pad(m, x, y, z, w, h, d, r = 0.03, seg = 2) {
  const R = Math.min(r, w / 2, h / 2, d / 2),
    P = (a, b, c) => {
      const q = [clamp(a, -w / 2 + R, w / 2 - R), clamp(b, -h / 2 + R, h / 2 - R), clamp(c, -d / 2 + R, d / 2 - R)],
        n = norm([a - q[0], b - q[1], c - q[2]]);
      return [q, n];
    };
  const g = l => {
      const o = span(-l / 2, -l / 2 + R, seg);
      return [...o, ...o.map(v => -v).reverse()];
    },
    gx = g(w),
    gy = g(h),
    gz = g(d);
  const face = (A, B, mk) => {
    const s = m.p.length / 3,
      C = A.length;
    B.forEach(b =>
      A.forEach(a => {
        const [q, n] = P(...mk(a, b));
        m.vert(x + q[0] + n[0] * R, y + q[1] + n[1] * R, z + q[2] + n[2] * R, ...n, 0, 0);
      }),
    );
    for (let i = 0; i + 1 < B.length; i++)
      for (let k = 0; k + 1 < C; k++) {
        const a = s + i * C + k;
        m.i.push(a, a + 1, a + C + 1, a, a + C + 1, a + C);
      }
  };
  face(gx, gy, (a, b) => [a, b, d / 2]);
  face(gx, gy, (a, b) => [-a, b, -d / 2]);
  face(gz, gy, (a, b) => [w / 2, b, -a]);
  face(gz, gy, (a, b) => [-w / 2, b, a]);
  face(gx, gz, (a, b) => [a, h / 2, -b]);
  face(gx, gz, (a, b) => [a, -h / 2, b]);
  return m;
}
/** Blob: stretched sphere */
function blob(m, x, y, z, rx, ry, rz, seg = 10, rings = 7, from = 0, to = 1) {
  const s = m.p.length / 3;
  for (let i = 0; i <= rings; i++) {
    const t = (from + ((to - from) * i) / rings) * PI,
      c = Math.cos(t),
      q = Math.sin(t);
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * 2 * PI,
        n = [Math.cos(a) * q, c, Math.sin(a) * q];
      m.vert(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz, n[0] / rx, n[1] / ry, n[2] / rz, k / seg, i / rings);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < seg; k++) {
      const a = s + i * (seg + 1) + k,
        b = a + seg + 1;
      m.i.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return m;
}
/** Elliptic limb through rings [[x, y, z, rx, rz], ...] going up */
function limb(m, R, seg = 9) {
  const f = (a, v) => {
    const i = Math.min(R.length - 2, Math.floor(v)),
      t = v - i,
      p = mix(R[i], R[i + 1], t);
    return [p[0] + Math.cos(a) * p[3], p[1], p[2] + Math.sin(a) * p[4]];
  };
  const s = m.p.length / 3;
  R.forEach((q, r) => {
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * 2 * PI;
      m.vert(
        q[0] + Math.cos(a) * q[3],
        q[1],
        q[2] + Math.sin(a) * q[4],
        Math.cos(a) / q[3],
        r === 0 ? -2 : r === R.length - 1 ? 9 : 0,
        Math.sin(a) / q[4],
        k / seg,
        r,
      );
    }
  });
  for (let r = 0; r + 1 < R.length; r++)
    for (let k = 0; k < seg; k++) {
      const a = s + r * (seg + 1) + k,
        b = a + seg + 1;
      m.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  return m;
}

/** A car's outer skin as one continuous function: plan outline, flanks with crease and wheel arches, rolled shoulder, bonnet and boot planes, and the glasshouse. */
class Shell {
  constructor(o) {
    Object.assign(
      this,
      {
        rc: 0.12,
        bowF: 0.03,
        bowR: 0.02,
        sill: 0.17,
        leanF: 0.12,
        leanR: 0.06,
        flare: 0.02,
        arch: 0.35,
        axles: [-1.4, 1.26],
        hub: 0.31,
        lip: 0.045,
        roll: 0.05,
        sideLean: 0.2,
        underLean: 0.035,
        crown: () => 0.025,
        bulge: () => 0,
        twoTone: 0.43,
        soft: 6e-5,
      },
      o,
    );
    for (const k of ['W', 'Y', 'C', 'crown']) if (Array.isArray(this[k])) this[k] = curve(this[k]);
    const end = (zE, bow, sg) => {
      let xc = this.W(zE) - this.rc,
        th = 0;
      for (let k = 0; k < 5; k++) {
        th = Math.atan2(2 * bow, xc);
        xc = this.W(zE + sg * (bow + this.rc)) - this.rc * (1 - Math.sin(th));
      }
      return {
        zE,
        bow,
        sg,
        xc,
        th,
        cx: xc - this.rc * Math.sin(th),
        cz: zE + sg * (bow + this.rc * Math.cos(th)),
        len: (PI / 2 - th) * this.rc,
      };
    };
    this.F = end(this.ZF, this.bowF, 1);
    this.R = end(this.ZR, this.bowR, -1);
  }
  /** Plan outline of the right half: u 0..1 front face from the middle, 1..2 corner, 2..3 flank, 3..4 rear corner, 4..5 rear face to the middle */
  out(u) {
    const { F, R, rc } = this;
    if (u < 1) return [u * F.xc, F.zE + F.bow * u * u];
    if (u < 2) {
      const t = lerp(F.th, PI / 2, u - 1);
      return [F.cx + rc * Math.sin(t), F.cz - rc * Math.cos(t)];
    }
    if (u <= 3) {
      const z = lerp(F.cz, R.cz, u - 2);
      return [this.W(z), z];
    }
    if (u <= 4) {
      const t = lerp(PI / 2, R.th, u - 3);
      return [R.cx + rc * Math.sin(t), R.cz + rc * Math.cos(t)];
    }
    return [(5 - u) * R.xc, R.zE - R.bow * (5 - u) * (5 - u)];
  }
  nrm(u) {
    const e = 1e-3,
      a = this.out(Math.max(0, u - e)),
      b = this.out(Math.min(5, u + e)),
      x = b[0] - a[0],
      z = b[1] - a[1],
      l = Math.hypot(x, z) || 1;
    return [z / l, -x / l];
  }
  uz(z) {
    return 2 + (z - this.F.cz) / (this.R.cz - this.F.cz);
  }
  uR(s) {
    const { R } = this;
    return s <= R.xc ? 5 - s / R.xc : s < R.xc + R.len ? 4 - (s - R.xc) / R.len : this.uz(R.cz - (s - R.xc - R.len));
  } // distance from the middle of the tail, round the corner
  uF(s) {
    const { F } = this;
    return s <= F.xc ? s / F.xc : s < F.xc + F.len ? 1 + (s - F.xc) / F.len : this.uz(F.cz + (s - F.xc - F.len));
  }
  inset(z, y, nx) {
    const fw = nx * nx,
      s = y - this.C(z),
      a = (this.sideLean - this.underLean) / 2,
      b = (this.sideLean + this.underLean) / 2,
      t = clamp((this.sill + 0.17 - y) / 0.17, 0, 1);
    let d = (a * s + b * Math.sqrt(s * s + this.soft) + 0.055 * t * t) * fw + (z < 0 ? this.leanF : this.leanR) * (y - 0.5) * (1 - fw);
    if (this.flare && fw > 0.5)
      for (const q of this.axles) {
        const r = Math.hypot(z - q, y - this.hub),
          k = r < this.arch ? 1 : Math.exp(-(((r - this.arch) / 0.05) ** 2));
        d -= this.flare * k * fw;
      }
    return d;
  }
  skin(u, y, off = 0) {
    const [x, z] = this.out(u),
      [nx, nz] = this.nrm(u),
      d = this.inset(z, y, nx) - off;
    return [x - nx * d, y, z - nz * d];
  }
  skinN(u, y) {
    const e = 2e-3,
      a = this.skin(Math.max(0, u - e), y),
      b = this.skin(Math.min(5, u + e), y),
      c = this.skin(u, y - 0.002),
      d = this.skin(u, y + 0.002);
    return cross(sub(d, c), sub(b, a));
  }
  low(u) {
    const [, z] = this.out(u);
    if (u > 2 && u < 3)
      for (const q of this.axles) {
        const d = z - q;
        if (Math.abs(d) < this.arch) return this.hub + Math.sqrt(this.arch ** 2 - d * d);
      }
    return this.sill;
  }
  /** Rolled shoulder: t 0..1 the bend, 1..2 on to the flat */
  ring(u, t) {
    const [x, z] = this.out(u),
      [nx, nz] = this.nrm(u),
      Y = this.Y(z),
      d0 = this.inset(z, Y - this.lip, nx),
      sl = (nx * nx * this.sideLean + (1 - nx * nx) * (z < 0 ? this.leanF : this.leanR)) * this.lip,
      P = d => {
        const X = x - nx * d,
          Z = z - nz * d;
        return [X, this.top(X, Z), Z];
      };
    if (t >= 1) return P(d0 + sl + this.roll + (t - 1) * 0.03);
    const p2 = P(d0 + sl + this.roll),
      p0 = [x - nx * d0, Y - this.lip, z - nz * d0],
      p1 = [x - nx * (d0 + sl), lerp(Y, p2[1], 0.5), z - nz * (d0 + sl)],
      a = (1 - t) * (1 - t),
      b = 2 * t * (1 - t),
      c = t * t;
    return [0, 1, 2].map(i => p0[i] * a + p1[i] * b + p2[i] * c);
  }
  top(x, z) {
    const w = this.W(z);
    return this.Y(z) + 0.004 + this.crown(z) * (1 - (x / w) ** 2) + this.bulge(x, z);
  }
  xi(z) {
    return this.W(z) - this.inset(z, this.Y(z) - this.lip, 1) - this.lip * this.sideLean - this.roll - 0.028;
  }
  /** Column parameters along the flank with the wheel openings resolved */
  cols(n = 1) {
    const us = [];
    for (const [a, b, k] of [
      [0, 1, 5],
      [1, 2, 5],
      [2, 3, 26],
      [3, 4, 5],
      [4, 5, 5],
    ])
      for (let i = 0; i < Math.max(2, Math.round(k * n)); i++) us.push(a + ((b - a) * i) / Math.max(2, Math.round(k * n)));
    us.push(5);
    let c = us.map(u => ({ u, yb: this.low(u), z: this.out(u)[1] }));
    const k = Math.max(7, Math.round(16 * n));
    for (const q of this.axles) {
      c = c.filter(o => o.u < 2 || o.u > 3 || Math.abs(o.z - q) > this.arch + 0.015);
      const A = [];
      for (let i = 0; i <= k; i++) {
        const t = PI - (PI * i) / k,
          z = q + Math.cos(t) * this.arch;
        A.push({ u: this.uz(z), z, yb: this.hub + Math.sin(t) * this.arch });
      }
      A.unshift({ u: A[0].u, z: A[0].z, yb: this.sill });
      A.push({ u: A[k + 1].u, z: A[k + 1].z, yb: this.sill });
      for (const g of [0.03, 0.07, 0.13]) {
        A.unshift({ u: this.uz(q - this.arch - g), z: q - this.arch - g, yb: this.sill });
        A.push({ u: this.uz(q + this.arch + g), z: q + this.arch + g, yb: this.sill });
      }
      c = c.filter(o => o.u < 2 || o.u > 3 || Math.abs(o.z - q) > this.arch + 0.13).concat(A);
    }
    return c
      .map((o, i) => [o, i])
      .sort((a, b) => a[0].u - b[0].u || a[1] - b[1])
      .map(o => o[0]);
  }
  /** Flanks, nose and tail skins plus the shoulder. low/high are Mesher states */
  drawSkin(
    m,
    low,
    high,
    { n = coarse ? 0.5 : 1, u0 = 0, u1 = 5, rows = null, ringRows = coarse ? [0, 0.5, 1, 2] : [0, 0.25, 0.5, 0.75, 1, 2] } = {},
  ) {
    const c = this.cols(n).filter(o => o.u >= u0 - 1e-6 && o.u <= u1 + 1e-6),
      T = this.twoTone;
    both(sx => {
      const put = (Rf, st) => {
        m.set(...st);
        const s = m.p.length / 3,
          C = c.length;
        let R = 0;
        const col = c.map(o => {
          const r = Rf(o);
          R = r.length;
          return r;
        });
        for (let r = 0; r < R; r++)
          c.forEach((o, k) => {
            const p = this.skin(o.u, col[k][r]),
              q = norm(this.skinN(o.u, col[k][r]));
            m.vert(sx * p[0], p[1], p[2], sx * q[0], q[1], q[2]);
          });
        for (let r = 0; r + 1 < R; r++)
          for (let k = 0; k + 1 < C; k++) {
            const a = s + r * C + k,
              b = a + 1,
              d = a + C,
              g = d + 1;
            if (col[k][r] === col[k][r + 1] && col[k + 1][r] === col[k + 1][r + 1]) continue;
            sx > 0 ? m.i.push(a, g, b, a, d, g) : m.i.push(a, b, g, a, g, d);
          }
      };
      put(o => {
        const b = Math.min(o.yb, T);
        return [b, Math.max(b, this.sill + 0.05), Math.max(b, this.sill + 0.11), Math.max(b, this.sill + 0.17), T].map(y => Math.min(y, T));
      }, low);
      put(o => {
        const b = Math.max(o.yb, T),
          cr = this.C(o.z),
          t = this.Y(o.z) - this.lip;
        return (rows ? rows(o, cr, t) : [T, 0.55, cr - 0.03, cr - 0.008, cr + 0.008, cr + 0.03, t]).map(y => clamp(y, b, t));
      }, high);
      m.set(...high);
      patch(
        m,
        (u, t) => {
          const p = this.ring(u, t);
          return [sx * p[0], p[1], p[2]];
        },
        c.map(o => o.u).filter((u, i, a) => i === 0 || u > a[i - 1] + 1e-5),
        ringRows,
        [sx, 1, 0],
        { full: true },
      );
    });
    return m;
  }
  /** Rolled edge of the wheel openings and the dark wells behind them */
  drawArches(m, st, depth = 0.06, inner = 0.58) {
    const k = 14;
    both(sx => {
      for (const q of this.axles) {
        const e = i => {
            const t = (PI * i) / k,
              z = q - Math.cos(t) * this.arch,
              y = this.hub + Math.sin(t) * this.arch;
            return [y, z, this.skin(this.uz(z), y)[0]];
          },
          I = span(0, k, k),
          f = d => (i, v) => {
            const [y, z, x] = e(i);
            return [sx * lerp(x, Math.min(x, d), v), y, z];
          };
        m.set(...st);
        const down = [0, -1, 0];
        patch(
          m,
          (i, v) => {
            const [y, z, x] = e(i);
            return [sx * (x - v * depth), y, z];
          },
          I,
          [0, 1],
          down,
        );
        m.set('#0a090d', 0, 0);
        patch(
          m,
          (i, v) => {
            const [y, z, x] = e(i);
            const q = lerp(x - depth, inner, v);
            return [sx * q, Math.min(y, this.top(q, z) - 0.02), z]; // stays under a low bonnet
          },
          I,
          [0, 1],
          down,
        );
        const cap = z => Math.min(0.7, this.top(inner, z) - 0.02);
        m.quad(
          ...(sx > 0
            ? [
                [inner, 0.16, q + 0.37],
                [inner, 0.16, q - 0.37],
                [inner, cap(q - 0.37), q - 0.37],
                [inner, cap(q + 0.37), q + 0.37],
              ]
            : [
                [-inner, 0.16, q - 0.37],
                [-inner, 0.16, q + 0.37],
                [-inner, cap(q + 0.37), q + 0.37],
                [-inner, cap(q - 0.37), q - 0.37],
              ]),
        );
      }
    });
    return m;
  }
  /** Raised strip on the skin between heights a and b, from u0 to u1, standing off by o */
  band(m, sx, us, a, b, o, { base = 0, caps = true, lid = true } = {}) {
    const A = typeof a === 'function' ? a : () => a,
      B = typeof b === 'function' ? b : () => b,
      mid = this.nrm(us[us.length >> 1]),
      P = (u, y, k) => {
        const p = this.skin(u, y, k);
        return [sx * p[0], p[1], p[2]];
      },
      r = [sx * mid[0], 0, mid[1]];
    patch(m, (u, v) => P(u, lerp(A(u), B(u), v), o), us, [0, 1], r);
    if (lid) {
      patch(m, (u, v) => P(u, B(u), lerp(o, base, v)), us, [0, 1], [0, 1, 0]);
      patch(m, (u, v) => P(u, A(u), lerp(o, base, v)), us, [0, 1], [0, -1, 0]);
    }
    if (caps)
      for (const [u, s] of [
        [us[0], 1],
        [us[us.length - 1], -1],
      ]) {
        const a0 = this.skin(u, 0.5),
          b0 = this.skin(u + s * 0.01, 0.5);
        const d = [sx * (a0[0] - b0[0]), 0, a0[2] - b0[2]];
        patch(m, (k, v) => P(u, lerp(A(u), B(u), v), lerp(base, o, k)), [0, 1], [0, 1], d);
      }
    return m;
  }
  /** Sweep a closed-over profile [[off, y], ...] along the skin (bumpers) */
  sweep(m, sx, us, prof, k = () => 1) {
    const mid = this.nrm(us[us.length >> 1]);
    for (let i = 0; i + 1 < prof.length; i++) {
      const [a, ya] = prof[i],
        [b, yb] = prof[i + 1],
        dir = norm([yb - ya, -(b - a)]);
      patch(
        m,
        (u, v) => {
          const [x, z] = this.out(u),
            [nx, nz] = this.nrm(u),
            o = lerp(a, b, v) * k(nz * nz);
          return [sx * (x + nx * o), lerp(ya, yb, v), z + nz * o];
        },
        us,
        [0, 1],
        [sx * mid[0] * dir[0], dir[1], mid[1] * dir[0]],
      );
    }
    return m;
  }
  /** Ribbon drawn on the flank: list of [z, y] */
  line(m, sx, zy, w, off = 0.004) {
    const P = [],
      N = [];
    for (const [z, y] of zy) {
      const u = this.uz(z),
        p = this.skin(u, y),
        n = norm(this.skinN(u, y));
      P.push([sx * p[0], p[1], p[2]]);
      N.push([sx * n[0], n[1], n[2]]);
    }
    return ribbon(m, P, N, w, off);
  }

  // ---- glasshouse: g = {zb:[front, rear] base, zt:[front, rear] roof line, xb, xt: half widths [z, x], yt: height of the roof line, crownF, crown, crownR, bowB, bowT, bowBr, bowTr}
  gb(s) {
    const g = this.g,
      z = lerp(g.zb[0], g.zb[1], s),
      x = g.xb(z);
    return [x, this.top(x, z) + 0.004, z];
  }
  gt(s) {
    const g = this.g,
      z = lerp(g.zt[0], g.zt[1], s);
    return [g.xt(z), g.yt(z), z];
  }
  side(s, h) {
    const p = mix(this.gb(s), this.gt(s), h);
    p[0] += this.g.belly * 4 * h * (1 - h);
    return p;
  }
  roofY(a, b) {
    const g = this.g;
    return (b < 0.5 ? lerp(g.crownF, g.crownM, Math.sin(b * PI)) : lerp(g.crownR, g.crownM, Math.sin(b * PI))) * (1 - Math.abs(a) ** 2.6);
  }
  screen(a, h) {
    const g = this.g,
      B = this.gb(0),
      T = this.gt(0),
      z0 = B[2] - g.bowB * (1 - a * a),
      z1 = T[2] - g.bowT * (1 - a * a),
      x0 = a * B[0],
      p = [x0, this.top(x0, z0) + 0.004, z0],
      q = [a * T[0], T[1] + this.roofY(a, 0), z1],
      r = mix(p, q, h),
      k = (g.bellyF ?? g.belly) * 4 * h * (1 - h);
    r[1] += k * 0.8;
    r[2] -= k * 0.6;
    return r;
  }
  rear(a, h) {
    const g = this.g,
      B = this.gb(1),
      T = this.gt(1),
      z0 = B[2] + g.bowBr * (1 - a * a),
      z1 = T[2] + g.bowTr * (1 - a * a),
      x0 = a * B[0],
      p = [x0, this.top(x0, z0) + 0.004, z0],
      q = [a * T[0], T[1] + this.roofY(a, 1), z1],
      r = mix(p, q, h),
      k = (g.bellyR ?? g.belly) * 4 * h * (1 - h);
    r[1] += k * 0.8;
    r[2] += k * 0.6;
    return r;
  }
  roof(a, b) {
    const g = this.g,
      zf = g.zt[0] - g.bowT * (1 - a * a),
      zr = g.zt[1] + g.bowTr * (1 - a * a),
      z = lerp(zf, zr, b),
      ze = lerp(g.zt[0], g.zt[1], b);
    return [a * g.xt(ze), g.yt(ze) + this.roofY(a, b), z];
  }
}

// ---------- materials ----------
/** How bright an indicator lamp is at this vertex. uGlow[3]: -1 left, 1 right, 2 both (hazard lights), 2 to 3 both at 0 to 1 (police) */
const SIDED = '(abs(uGlow[3])>2.?abs(uGlow[3])-2.:abs(uGlow[3])>1.5?1.:step(0.,vO.x*uGlow[3])*abs(uGlow[3]))',
  INDICATOR = [1, 0.36, 0],
  BLINKS = 85 / 60; // flashes a second

/** nightMaterial for bodywork: adds mode 14 (chrome) and rain beads on paint. If the shared shader changes, the extra touches simply drop out. */
function carMaterial(o = {}, env = 2.1) {
  const m = nightMaterial({ car: true, ...o });
  m.uniforms.uNoHead.value = 1;
  m.uniforms.uEnv.value = env;
  const swap = (a, b) => {
    if (!m.fragmentShader.includes(a)) throw new Error('car shader patch no longer matches kit.js: ' + a);
    m.fragmentShader = m.fragmentShader.replace(a, b);
  };
  swap('e*(gloss*(.1+.75*fr))*uEnv', 'e*(mode==14.?.8:gloss*(mode==7.?.13+.9*fr:.1+.75*fr))*uEnv');
  swap('if(uNoHead<.5) l+=headLight(vP,N);', 'if(uNoHead<.5) l+=headLight(vP,N); if(mode==14.) spec*=1.6;');
  m.sided = m.fragmentShader.includes('uGlow[int(mode)-10]');
  swap('uGlow[int(mode)-10]', `(mode==13.?${SIDED}:uGlow[int(mode)-10])`);
  swap('col+=spec*mix', 'col+=min(spec,vec3(1.1))*mix');
  swap('l=l/(1.+.32', 'l*=mix(.6,1.,smoothstep(.12,.8,vO.y)); l=l/(1.+.32'); // the road shades the sills
  swap(
    'vec3 spec,amb=',
    `if(uRain>.03&&gloss>.5&&(mode==7.||mode==14.)){ vec2 q=(abs(N.y)>.6?vO.xz:vec2(vO.z+vO.x,vO.y+uTime*.02))*30.,id=floor(q),f=fract(q)-.5; float b=step(h21(id),.42*uRain)*smoothstep(.4,.2,length(f)); N=normalize(N+vec3(f.x,.0,f.y)*b*1.6); alb*=1.-b*.12; }
  vec3 spec,amb=`,
  );
  return m;
}
const carGlass = o => {
  const m = glassMaterial(o);
  m.fragmentShader = m.fragmentShader.replace('+sp*.4;', '+min(sp*.25,vec3(.55));');
  return m;
};
/** Windscreen: drops gather again after each pass of the wipers. piv = blade pivots (xyz), sweep = phase 0..1 */
const screenGlass = piv => {
  const m = carGlass({ alpha: 0.08, drops: 1 });
  m.uniforms.uPiv = { value: piv };
  m.uniforms.uSweep = { value: 0 };
  m.fragmentShader = m.fragmentShader
    .replace(
      'void main(){',
      `uniform vec3 uPiv[2]; uniform float uSweep;
  float wet(vec3 p){ float w=1.; for(int i=0;i<2;i++){ vec3 d=p-uPiv[i]; vec2 q=vec2(-d.x,length(d.yz)*sign(d.y)); float r=length(q),a=atan(q.y,q.x)/1.55; if(r>.05&&r<.565&&a>-.02&&a<1.){ float s=acos(clamp(1.-2.*a,-1.,1.))/6.2832; float t=min(fract(uSweep-s),fract(uSweep+s)); w=min(w,smoothstep(.0,.9,t)); } } return w; }
  void main(){`,
    )
    .replace('step(h,.34*uRain)', 'step(h,.34*uRain*wet(vO))');
  return m;
};
/** Soft black patch on the road that seats a car on the ground */
let shadowMat;
const shadow = (w, l) => {
  shadowMat ||= new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMirror: U.uMirror, uTun: U.uTun },
    vertexShader:
      'varying vec2 v; attribute vec2 half2; varying vec2 h; void main(){ v=position.xz; h=half2; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 v,h; uniform float uMirror,uTun; void main(){ if(uMirror>.5) discard; vec2 q=abs(v)-h+.35; float d=length(max(q,0.))+min(max(q.x,q.y),0.); gl_FragColor=vec4(0.,0.,.004,.78*smoothstep(.62,-.12,d));
#ifdef HEADSHADOW
      // HEADCONTACT, campaign only: almost no light under the floor, black where the tyres stand, and a wide soft edge around it all
      vec2 w=(abs(v)-vec2(h.x-.13,h.y*.59))/vec2(.17,.3); float tyre=exp(-dot(w,w)*1.4), floor_=smoothstep(.5,-.16,d), air=smoothstep(.95,.05,d); gl_FragColor.a=1.-(1.-.8*floor_)*(1.-.42*air*air)*(1.-.72*tyre);
#endif
      }`,
  });
  const g = new THREE.PlaneGeometry(w + 1.2, l + 1.2).rotateX(-PI / 2).translate(0, 0.012, 0);
  g.setAttribute('half2', new THREE.Float32BufferAttribute([w / 2, l / 2, w / 2, l / 2, w / 2, l / 2, w / 2, l / 2], 2));
  const s = new THREE.Mesh(g, shadowMat);
  s.renderOrder = 1;
  return s;
};
/** Oval pool of light on the road; bright in the middle */
function pool(m, x, z, rx, rz, y = 0.02, seg = 20, zc = z) {
  const c = m.vert(x, y, zc, 0, 1, 0, 0.5, 1);
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * 2 * PI;
    m.vert(x + Math.cos(a) * rx, y, z + Math.sin(a) * rz, 0, 1, 0, 0.5, 0);
    if (i) m.i.push(c, c + i + 1, c + i);
  }
  return m;
}
/** Cone of light from a towards b, radius r0 to r1 */
function beam(m, a, b, r0, r1, seg = 12) {
  const A = V3(...a),
    B = V3(...b),
    d = A.clone().sub(B),
    L = d.length();
  m.push(new M4().compose(B, new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)))
    .cyl(0, 0, 0, r1, r0, L, seg, false)
    .pop();
  return m;
}

// ---------- the hero's bodywork ----------
const heroShell = () =>
  new Shell({
    ZF: -2.21,
    ZR: 2.2,
    twoTone: 0.415,
    W: [
      [-2.2, 0.79],
      [-1.4, 0.832],
      [-0.5, 0.845],
      [0.6, 0.845],
      [1.4, 0.838],
      [2.2, 0.812],
    ],
    Y: [
      [-2.2, 0.725],
      [-1.5, 0.83],
      [-0.85, 0.902],
      [0.3, 0.912],
      [1.4, 0.94],
      [2.2, 0.945],
    ],
    C: [
      [-2.2, 0.635],
      [-1.4, 0.72],
      [0, 0.757],
      [2.2, 0.79],
    ],
    crown: [
      [-2.2, 0.02],
      [-0.95, 0.034],
      [-0.7, 0.012],
      [1.2, 0.012],
      [1.5, 0.02],
      [2.2, 0.016],
    ],
    bulge: (x, z) => {
      const s = t => {
        t = clamp(t, 0, 1);
        return t * t * (3 - 2 * t);
      };
      return z < -0.8 ? 0.016 * s((0.43 - Math.abs(x)) / 0.045) * s((z + 2.12) / 0.3) : 0;
    },
    g: {
      zb: [-0.74, 1.37],
      zt: [-0.06, 0.8],
      xb: curve([
        [-0.74, 0.725],
        [0.3, 0.735],
        [1.37, 0.672],
      ]),
      xt: curve([
        [-0.06, 0.575],
        [0.4, 0.585],
        [0.8, 0.562],
      ]),
      yt: curve([
        [-0.06, 1.288],
        [0.35, 1.31],
        [0.8, 1.29],
      ]),
      crownF: 0.028,
      crownM: 0.05,
      crownR: 0.026,
      bowB: 0.1,
      bowT: 0.05,
      bowBr: 0.09,
      bowTr: 0.04,
      belly: 0.01,
    },
  });
/** The coupe's first door mirrors. Casual mode keeps them; the campaign has those of mirrors.js */
function plainMirrors(at) {
  const m = new Mesher();
  both(sx => {
    m.set([1, 1, 1], 0, 0.85, 7);
    pad(m, sx * 0.885, 0.985, -0.6, 0.185, 0.115, 0.085, 0.03);
    m.set(RUB, 0, 0.4);
    m.bar([sx * 0.8, 0.935, -0.6], [sx * 0.74, 0.918, -0.6], 0.05);
    m.box(sx * 0.885, 0.935, -0.556, 0.165, 0.098, 0.006, '');
    m.set('#ffffff', 0.8, 0, 1);
    m.sign(at.back, sx * 0.885, 0.942, -0.549, 0.15, 0.084);
  });
  return m;
}
function heroBody(S, at) {
  const m = new Mesher(),
    hi = [[1, 1, 1], 0, 0.85, 7],
    lo = [[0.2, 0.19, 0.215], 0, 0.7, 7],
    W = [1, 1, 1],
    blk = (g = 0.35) => m.set(RUB, 0, g),
    chrome = () => m.set(CHROME, 0, 0.95, 14),
    A11 = span(-1, 1, 10);
  S.drawSkin(m, lo, hi);
  S.drawArches(m, [[0.5, 0.5, 0.5], 0, 0.6, 7]);
  // bonnet, boot lid, cowl
  const g = S.g,
    edgeF = x => S.F.zE + S.F.bow * (x / S.F.xc) ** 2 + 0.108,
    edgeR = x => S.R.zE - S.R.bow * (x / S.R.xc) ** 2 - 0.104,
    scr = x => g.zb[0] - g.bowB * (1 - Math.min(1, Math.abs(x) / 0.725) ** 2),
    bak = x => g.zb[1] + g.bowBr * (1 - Math.min(1, Math.abs(x) / 0.672) ** 2);
  const plane =
      (z0, z1, dy = 0, w = 1) =>
      (a, b) => {
        let x = a * 0.72 * w,
          z = lerp(z0(x), z1(x), b);
        x = a * S.xi(z) * w;
        z = lerp(z0(x), z1(x), b);
        return [x, S.top(x, z) + dy, z];
      },
    fine = [-1, -0.9, -0.75, -0.62, -0.585, -0.56, -0.535, -0.4, -0.2, 0, 0.2, 0.4, 0.535, 0.56, 0.585, 0.62, 0.75, 0.9, 1];
  m.set(...hi);
  patch(
    m,
    plane(edgeF, x => scr(x) - 0.085),
    fine,
    span(0, 1, 14),
    [0, 1, 0],
  );
  patch(
    m,
    plane(x => bak(x) - 0.05, edgeR),
    A11,
    span(0, 1, 8),
    [0, 1, 0],
  );
  blk(0.15);
  patch(
    m,
    plane(
      x => scr(x) - 0.1,
      x => scr(x) + 0.05,
      -0.014,
      0.99,
    ),
    A11,
    [0, 1],
    [0, 1, 0],
  );
  m.set('#08070b');
  for (let x = -0.62; x < 0.63; x += 0.062) {
    const z = scr(x) - 0.045;
    m.box(x, S.top(x, z) - 0.012, z, 0.034, 0.004, 0.05);
  }
  both(sx => {
    m.set(...hi);
    patch(
      m,
      (z, v) => {
        const x = lerp(S.xi(z) + 0.004, g.xb(z) - 0.05, v);
        return [sx * x, S.top(x, z) - 0.001, z];
      },
      span(-0.86, 1.45, 12),
      [0, 1],
      [0, 1, 0],
    );
  });
  // shut lines
  const lineTop = (pts, w = 0.012) =>
      ribbon(
        m,
        pts.map(([x, z]) => [x, S.top(x, z), z]),
        pts.map(() => [0, 1, 0]),
        w,
        0.004,
      ),
    cut = () => m.set('#060509', 0, 0.1);
  cut();
  both(sx => {
    lineTop(span(-2.02, -0.86, 8).map(z => [sx * (S.xi(z) - 0.035), z]));
    lineTop([
      [sx * 0.63, 1.4],
      [sx * 0.665, 1.52],
      [sx * 0.66, 1.8],
      [sx * 0.655, 2.09],
    ]);
    const yb = z => S.ring(S.uz(z), 0)[1];
    for (const z of [-0.68, 0.54]) {
      S.line(
        m,
        sx,
        [
          [z, 0.24],
          [z, 0.4],
          [z + 0.01, 0.55],
          [z + 0.02, 0.75],
          [z + 0.02, yb(z)],
        ],
        0.013,
      );
      ribbon(
        m,
        [0, 0.5, 1, 2].map(t => {
          const p = S.ring(S.uz(z + 0.02), t);
          return [sx * p[0], p[1], p[2]];
        }),
        [
          [sx, 0.2, 0],
          [sx, 1, 0],
          [0, 1, 0],
          [0, 1, 0],
        ],
        0.013,
      );
    }
    S.line(
      m,
      sx,
      span(-0.68, 0.54, 6).map(z => [z, 0.24]),
      0.012,
    );
    S.line(
      m,
      sx,
      [
        [-1.76, 0.52],
        [-1.76, 0.7],
      ],
      0.009,
    );
  });
  lineTop(span(-0.64, 0.64, 10).map(x => [x, bak(x) + 0.035]));
  ribbon(
    m,
    span(-1, 1, 12).map(a => {
      const x = a * 0.66;
      return [x, S.top(x, edgeF(x) + 0.02), edgeF(x) + 0.02];
    }),
    [[0, 1, 0]],
    0.012,
  );
  both(sx => {
    const u = S.uR(0.655);
    ribbon(
      m,
      [2, 1, 0.5, 0]
        .map(t => {
          const p = S.ring(u, t);
          return [sx * p[0], p[1], p[2]];
        })
        .concat(
          [0.86].map(y => {
            const p = S.skin(u, y);
            return [sx * p[0], p[1], p[2]];
          }),
        ),
      [
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 1],
        [0, 0, 1],
        [0, 0, 1],
      ],
      0.012,
    );
    if (sx < 0)
      S.line(
        m,
        sx,
        [
          [1.74, 0.74],
          [1.74, 0.86],
          [1.88, 0.86],
          [1.88, 0.74],
          [1.74, 0.74],
        ],
        0.008,
      );
  });
  // boot spoiler
  m.set(...hi);
  {
    const h = [
        [1.965, 0.002],
        [2.02, 0.016],
        [2.115, 0.046],
        [2.135, 0.044],
        [2.142, 0.03],
        [2.142, 0],
      ],
      w = 0.735,
      f = (a, v) => {
        const i = Math.min(h.length - 2, Math.floor(v)),
          t = v - i,
          x = a * w,
          tap = Math.min(1, (1 - Math.abs(a)) * 9 + 0.15),
          z = lerp(h[i][0], h[i + 1][0], t) - 0.055 * a * a;
        return [x, S.top(Math.min(x, 0.7), z) + lerp(h[i][1], h[i + 1][1], t) * tap, z];
      };
    const as = [-1, -0.97, -0.93, -0.88, -0.6, -0.3, 0, 0.3, 0.6, 0.88, 0.93, 0.97, 1];
    patch(m, f, as, [0, 1, 2, 2.99], [0, 1, 0]);
    patch(m, f, as, [3.01, 3.99, 4.99], [0, 0, 1]);
    cut();
    ribbon(
      m,
      as.map(a => {
        const p = f(a, 0);
        return [p[0], p[1] + 0.002, p[2]];
      }),
      [[0, 1, 0]],
      0.01,
    );
  }
  // roof and pillars
  m.set(...hi);
  patch(m, (a, b) => S.roof(a, b), [-1, -0.96, -0.88, -0.7, -0.4, 0, 0.4, 0.7, 0.88, 0.96, 1], span(0, 1, 8), [0, 1, 0]);
  both(sx => {
    const F = (s, h) => {
      const p = S.side(s, h);
      return [sx * p[0], p[1], p[2]];
    };
    m.set(...hi);
    patch(m, F, [0, 0.022, 0.045], span(0, 1, 4), [sx, 0.3, 0]);
    patch(m, F, [0.835, 0.9, 0.96, 1], span(0, 1, 4), [sx, 0.3, 0]);
    patch(m, (a, h) => S.screen(sx * a, h), [0.955, 1], span(0, 1, 4), [0, 1, -1]);
    patch(m, (a, h) => S.rear(sx * a, h), [0.93, 0.965, 1], span(0, 1, 4), [0, 1, 1]);
    blk(0.4);
    patch(m, F, [0.485, 0.53], span(0, 1, 4), [sx, 0.3, 0]);
    const e = (s0, s1, h, n = 10) =>
      span(s0, s1, n).map(s => {
        const p = S.side(s, h);
        return [sx * (p[0] + 0.006), p[1], p[2]];
      });
    chrome();
    m.tube(e(0.0, 0.99, 0.02), 0.011, 4);
    m.tube(e(0.04, 0.85, 0.975), 0.008, 4);
    m.tube(
      span(0.02, 0.975, 3).map(h => {
        const p = S.side(0.838, h);
        return [sx * (p[0] + 0.005), p[1], p[2]];
      }),
      0.008,
      4,
    );
    m.tube(
      span(0, 1, 9).map(s => {
        const p = S.gt(s);
        return [sx * (p[0] + 0.008), p[1] + 0.006, p[2]];
      }),
      0.009,
      4,
    );
    blk(0.3);
    m.tube(
      span(0.02, 0.97, 3).map(h => {
        const p = S.side(0.048, h);
        return [sx * (p[0] + 0.003), p[1], p[2]];
      }),
      0.012,
      4,
    );
    m.set([0.62, 0.5, 0.24], 0, 0.9, 14);
    patch(
      m,
      (s, h) => {
        const p = F(s, h);
        p[0] += sx * 0.006;
        return p;
      },
      [0.895, 0.925],
      [0.42, 0.56],
      [sx, 0.3, 0],
    );
  });
  const rim = (f, a0, h0, h1, w) => {
      const P = [],
        N = [];
      const add = (a, h) => {
        const p = f(a, h);
        P.push(p);
        const q = f(a * 0.96, clamp(h + 0.04, 0, 1)),
          r = f(a * 0.9, h);
        N.push(cross(sub(q, p), sub(r, p)));
      };
      for (const a of span(-a0, a0, 14)) add(a, h1);
      const n0 = [0, 1, f === R1 ? 1 : -1];
      ribbon(
        m,
        P,
        P.map(() => n0),
        w,
        0.004,
      );
      const Q = span(-a0, a0, 14).map(a => f(a, h0));
      ribbon(
        m,
        Q,
        Q.map(() => n0),
        w,
        0.004,
      );
      for (const s of [-1, 1]) {
        const E = span(h0, h1, 4).map(h => f(s * a0, h));
        ribbon(
          m,
          E,
          E.map(() => n0),
          w,
          0.004,
        );
      }
    },
    R1 = (a, h) => S.rear(a, h),
    F1 = (a, h) => S.screen(a, h);
  blk(0.4);
  rim(F1, 0.945, 0.015, 0.965, 0.034);
  rim(R1, 0.915, 0.02, 0.955, 0.036);
  chrome();
  rim(R1, 0.93, 0.004, 0.985, 0.011);
  rim(F1, 0.957, 0.002, 0.99, 0.01);
  // sills, side moulding, handles, repeaters
  const zr = (a, b, n = 8) => span(S.uz(a), S.uz(b), n);
  both(sx => {
    blk(0.25);
    S.band(m, sx, zr(-1.03, 0.89), 0.165, 0.2, 0.008);
    blk(0.45);
    S.band(m, sx, zr(-1.035, 0.895), 0.385, 0.445, 0.018);
    chrome();
    S.band(m, sx, zr(-1.03, 0.89), 0.41, 0.421, 0.021, { lid: false, caps: false });
    m.set('#0b0a0f', 0, 0.5);
    S.band(m, sx, zr(0.27, 0.47, 2), 0.775, 0.822, 0.003, { lid: false, caps: false });
    chrome();
    S.band(m, sx, zr(0.285, 0.455, 2), 0.792, 0.82, 0.016);
    m.set('#0b0a0f');
    S.band(m, sx, zr(0.48, 0.5, 1), 0.79, 0.812, 0.004, { lid: false, caps: false });
    m.set(
      AMBER.map(v => v * 0.5),
      3,
      0.8,
      13,
    );
    S.band(m, sx, zr(-0.98, -0.9, 1), 0.52, 0.55, 0.012);
  });
  // bumpers
  const wrap = q => lerp(0.17, 1, q),
    R = [...span(5, 4, 6), ...span(4, 3, 6).slice(1), S.uz(1.8), S.uz(1.62)].reverse(),
    F = [...span(0, 1, 6), ...span(1, 2, 6).slice(1), S.uz(-1.85), S.uz(-1.765)];
  both(sx => {
    for (const [us, o, y] of [
      [R, 0, 0],
      [F, 0, -0.05],
    ]) {
      const Y = a => a.map(([d, h]) => [d, h + y]);
      m.set(...lo);
      S.sweep(
        m,
        sx,
        us,
        Y([
          [0, 0.268],
          [0.07, 0.27],
          [0.093, 0.286],
          [0.104, 0.318],
          [0.106, 0.37],
        ]),
        wrap,
      );
      m.set(...hi);
      S.sweep(
        m,
        sx,
        us,
        Y([
          [0.106, 0.452],
          [0.104, 0.515],
          [0.095, 0.54],
          [0.075, 0.554],
          [0, 0.56],
        ]),
        wrap,
      );
      blk(0.5);
      S.sweep(
        m,
        sx,
        us,
        Y([
          [0.106, 0.37],
          [0.112, 0.374],
          [0.114, 0.448],
          [0.106, 0.452],
        ]),
        wrap,
      );
      chrome();
      S.sweep(
        m,
        sx,
        us,
        Y([
          [0.1145, 0.404],
          [0.1165, 0.404],
          [0.1165, 0.414],
          [0.1145, 0.414],
        ]),
        wrap,
      );
    }
    blk(0.2);
    S.band(m, sx, span(5, 3, 8).reverse(), 0.165, 0.27, -0.02, { caps: false });
    S.band(m, sx, span(0, 2, 8), 0.165, 0.225, 0.045, { caps: false, base: -0.05 });
  });
  m.set('#0b0a0f');
  m.box(0, 0.16, 0, 1.15, 0.05, 4.1, '');
  m.box(0, 0.2, -1.6, 1.15, 0.5, 1.1, '');
  m.box(0, 0.2, 1.75, 1.15, 0.6, 0.7, '');
  // twin exhausts
  for (const x of [-0.47, 0.47]) {
    m.move(x, 0.232, 2.13, -PI / 2);
    chrome();
    lathe(
      m,
      [
        [0.036, -0.12],
        [0.037, 0.15],
        [0.034, 0.156],
        [0.029, 0.15],
      ],
      12,
    );
    m.set('#050406');
    lathe(
      m,
      [
        [0.029, 0.15],
        [0.026, 0.02],
        [0, 0.02],
      ],
      12,
    );
    m.pop();
  }
  // tail lamps: a full-width panel of cells, chrome-lined
  const uR = (a, b, n) => span(S.uR(b), S.uR(a), n),
    y0 = 0.632,
    y1 = 0.846,
    ym = (y0 + y1) / 2;
  both(sx => {
    const all = [...span(5, 4, 5), ...span(4, 3, 6).slice(1), S.uR(0.985)].reverse();
    m.set('#0a0508', 0, 0.6);
    S.band(m, sx, all, y0, y1, 0.008);
    chrome();
    S.band(m, sx, all, y1, y1 + 0.013, 0.017);
    S.band(m, sx, all, y0 - 0.012, y0, 0.017);
    S.band(m, sx, uR(0.975, 0.987, 1), y0, y1, 0.016);
    const cell = (a, b, c, d, col, e, mode, hot = 0.5) => {
        m.set(
          col.map(v => v * 0.3 + 0.004),
          e,
          0.6,
          mode,
        );
        S.band(m, sx, uR(a, b, 2), c, d, 0.014);
        if (hot) {
          m.set([col[0], col[1] + 0.085, col[2] + 0.045], e * 2.1, 0.4, mode);
          const i = (b - a) * 0.2,
            j = (d - c) * 0.24;
          S.band(m, sx, uR(a + i, b - i, 1), c + j, d - j, 0.0165, { lid: false, caps: false });
        }
      },
      gap = 0.015,
      rowsY = [
        [y0 + 0.012, ym - 0.005],
        [ym + 0.005, y1 - 0.012],
      ];
    for (const [c, d] of rowsY) {
      for (let i = 0; i < 4; i++) {
        const a = 0.455 + i * 0.0765;
        cell(a, a + 0.0765 - gap, c, d, RED, 1.05, 11);
      }
      for (let i = 0; i < 2; i++) {
        const a = 0.763 + i * 0.102;
        cell(a, a + 0.102 - gap, c, d, RED, 0.85, 11);
      }
      cell(0.352, 0.443, c, d, AMBER, 2.4, 13);
    }
    cell(0.248, 0.34, ...rowsY[1], RED, 1, 12);
    m.set([0.22, 0.21, 0.23], 0.02, 0.95);
    S.band(m, sx, uR(0.248, 0.34, 2), ...rowsY[0], 0.014);
    chrome();
    for (const s of [0.2415, 0.3465, 0.4495, 0.7575]) S.band(m, sx, uR(s - 0.003, s + 0.003, 1), y0, y1, 0.0185, { caps: false });
    for (let i = 0; i < 6; i++) {
      const c = y0 + 0.02 + i * 0.0305;
      m.set(
        RED.map(v => v * 0.4 + 0.004),
        0.75,
        0.8,
        11,
      );
      S.band(m, sx, uR(0, 0.233, 2), c, c + 0.017, 0.013, { lid: false, caps: false });
    }
  });
  chrome();
  m.box(0, 0.69, 2.212, 0.085, 0.1, 0.012);
  m.set(...hi);
  m.box(0, 0.702, 2.216, 0.062, 0.076, 0.012);
  m.set([0.7, 0.55, 0.2], 0, 0.9, 14);
  m.box(0, 0.72, 2.226, 0.03, 0.04, 0.006);
  chrome();
  m.box(0, 0.872, 2.19, 0.05, 0.02, 0.02);
  // number plate and its lamps
  blk(0.2);
  m.box(0, 0.325, 2.313, 0.36, 0.185, 0.012);
  m.set('#ffffff', 0.62, 0.1, 1);
  m.sign(at.plate, 0, 0.335, 2.3215, 0.33);
  both(sx => {
    chrome();
    m.box(sx * 0.1, 0.513, 2.318, 0.06, 0.02, 0.035);
    m.set([1, 0.9, 0.7], 3, 0, 11);
    m.box(sx * 0.1, 0.509, 2.32, 0.045, 0.005, 0.025, 't');
  });
  // nose: grille, four square lamps, corner lamps, fogs
  const uF = (a, b, n) => span(S.uF(a), S.uF(b), n),
    n0 = 0.522,
    n1 = 0.676;
  both(sx => {
    m.set('#08070b', 0, 0.4);
    S.band(m, sx, [...span(0, 1, 4), ...span(1, 2, 5).slice(1), S.uF(0.93)], n0, n1, 0.003);
    chrome();
    S.band(m, sx, uF(0, 0.93, 14), n1, n1 + 0.009, 0.013);
    S.band(m, sx, uF(0, 0.93, 14), n0 - 0.009, n0, 0.013);
    for (let i = 0; i < 5; i++) S.band(m, sx, uF(0, 0.295, 3), n0 + 0.014 + i * 0.029, n0 + 0.024 + i * 0.029, 0.01);
    S.band(m, sx, uF(0.29, 0.302, 1), n0, n1, 0.014);
    for (const [a, b, e] of [
      [0.312, 0.488, 0.9],
      [0.502, 0.682, 5],
    ]) {
      chrome();
      S.band(m, sx, uF(a, b, 2), n0 + 0.008, n1 - 0.008, 0.011);
      m.set([0.35, 0.37, 0.42], 0, 1, 14);
      S.band(m, sx, uF(a + 0.01, b - 0.01, 2), n0 + 0.018, n1 - 0.018, 0.013, { lid: false });
      m.set(LAMP, e * 0.35, 0.9, 10);
      S.band(m, sx, uF(a + 0.016, b - 0.016, 2), n0 + 0.024, n1 - 0.024, 0.0145, { lid: false, caps: false });
      m.set(LAMP, e, 0.9, 10);
      S.band(m, sx, uF(a + 0.035, b - 0.035, 1), n0 + 0.042, n1 - 0.04, 0.016, { lid: false, caps: false });
    }
    m.set(
      AMBER.map(v => v * 0.6),
      1.1,
      0.9,
      10,
    );
    S.band(m, sx, uF(0.698, 0.91, 5), n0 + 0.07, n1 - 0.01, 0.012);
    m.set(
      AMBER.map(v => v * 0.6),
      4,
      0.9,
      13,
    );
    S.band(m, sx, uF(0.698, 0.91, 5), n0 + 0.01, n0 + 0.062, 0.012);
    chrome();
    S.band(m, sx, uF(0.688, 0.694, 1), n0, n1, 0.016);
    m.set([1, 0.62, 0.12], 2.6, 0.9, 10);
    S.band(m, sx, uF(0.36, 0.5, 2), 0.242, 0.3, 0.112);
    chrome();
    S.band(m, sx, uF(0.352, 0.508, 2), 0.236, 0.306, 0.106);
    m.set(
      AMBER.map(v => v * 0.5),
      3.4,
      0.8,
      13,
    );
    S.band(m, sx, uF(0.54, 0.66, 2), 0.336, 0.388, 0.118);
  });
  m.set('#050407');
  m.box(0, 0.228, -2.3, 0.56, 0.06, 0.03);
  m.set('#ffffff', 0.1, 0.1, 1);
  m.move(0, 0, -2.33, PI).sign(at.plate, 0, 0.3, 0, 0.33).pop();
  chrome();
  m.box(0, n0 + 0.01, -2.226, 0.03, n1 - n0 - 0.02, 0.02);
  // aerial
  chrome();
  m.cyl(-0.735, 0.945, 1.66, 0.014, 0.012, 0.02, 8);
  m.bar([-0.735, 0.95, 1.66], [-0.745, 1.5, 1.78], 0.011);
  return m;
}
/** How far the roof lining is lifted for the view from the seat, across the car: 1 in the middle, 0 at the pillars */
const lifts = a => 1 - Math.abs(a) ** 5;
/** The top edge of the opening under the lifted lining, as a height on the screen (1: the edge of the roof) */
const brow = a => 0.985 + 0.185 * lifts(a);
/** The windscreen for that view, up to the lifted lining: its columns are the lining's, so no gap is left between the two */
function tallScreen(S, { af = 0.95 } = {}) {
  const m = new Mesher();
  m.set('#fff');
  patch(m, (a, h) => S.screen(clamp(a * 0.985, -af, af), h * (brow(a) + 0.006)), span(-1, 1, 14), span(0.005, 1, 6), [0, 1, -1]);
  return m;
}
function heroGlass(S, { af = 0.95, ar = 0.93, s0 = 0.045, s1 = 0.838 } = {}) {
  const w = new Mesher(),
    o = new Mesher(),
    l = new Mesher();
  w.set('#fff');
  patch(w, (a, h) => S.screen(a, h), span(-af, af, 10), span(0.005, 0.985, 5), [0, 1, -1]);
  o.set('#fff');
  patch(o, (a, h) => S.rear(a, h), span(-ar, ar, 10), span(0.01, 0.98, 5), [0, 1, 1]);
  both(sx =>
    patch(
      o,
      (s, h) => {
        const p = S.side(s, h);
        return [sx * p[0], p[1], p[2]];
      },
      span(s0, s1, 10),
      [0.0, 0.5, 0.98],
      [sx, 0.3, 0],
    ),
  );
  l.set([0.2, 0.075, 0.045], 0.04);
  for (let i = 1; i < 9; i++) {
    const h = 0.06 + i * 0.098;
    const P = span(-0.86, 0.86, 10).map(a => S.rear(a, h));
    ribbon(
      l,
      P,
      P.map(() => [0, 0.7, 0.7]),
      0.0055,
      0.002,
    );
  }
  both(sx => {
    const P = span(0.13, 0.87, 4).map(h => S.rear(sx * 0.87, h));
    ribbon(
      l,
      P,
      P.map(() => [0, 0.7, 0.7]),
      0.011,
      0.002,
    );
  });
  return { w, o, l };
}
/** Mesh alloy: outer face towards +x */
function heroWheel() {
  const t = new Mesher(),
    s = new Mesher();
  t.set('#121116', 0, 0.22);
  lathe(
    t,
    [
      [0.2, -0.09],
      [0.26, -0.1],
      [0.302, -0.082],
      [0.31, -0.05],
      [0.31, 0.03],
      [0.308, 0.066],
      [0.298, 0.085],
      [0.278, 0.097],
      [0.25, 0.1],
      [0.222, 0.09],
      [0.2, 0.062],
    ],
    30,
    false,
  );
  t.set('#3a3842', 0, 0.2);
  lathe(
    t,
    [
      [0.247, 0.101],
      [0.243, 0.101],
      [0.236, 0.0995],
    ],
    30,
  );
  t.set('#060507');
  for (const x of [-0.03, 0.032])
    lathe(
      t,
      [
        [0.3115, x - 0.006],
        [0.3115, x + 0.006],
      ],
      30,
    );
  t.set([0.62, 0.63, 0.68], 0, 1, 14);
  lathe(
    t,
    [
      [0.2, 0.064],
      [0.214, 0.09],
      [0.212, 0.098],
      [0.202, 0.098],
      [0.194, 0.086],
      [0.188, 0.05],
    ],
    36,
  );
  t.set([0.3, 0.3, 0.34], 0, 0.9, 14);
  lathe(
    t,
    [
      [0.188, 0.05],
      [0.181, 0.02],
      [0.178, -0.05],
    ],
    30,
  );
  t.set('#0a0a0e');
  lathe(
    t,
    [
      [0.18, -0.03],
      [0, -0.03],
    ],
    20,
  );
  t.set([0.3, 0.29, 0.3], 0, 0.7, 14);
  lathe(
    t,
    [
      [0.135, -0.012],
      [0.135, -0.004],
      [0.06, -0.004],
    ],
    24,
  );
  const gold = [0.62, 0.45, 0.2];
  s.set(gold, 0, 0.8, 14);
  const N = 16,
    q = (r, a, x) => [x, Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < N; i++)
    for (const d of [-1, 1]) {
      const a = (i / N) * 2 * PI,
        P = [q(0.052, a, 0.072), q(0.12, a + d * 0.11, 0.068), q(0.19, a + d * 0.24, 0.055)];
      for (let k = 0; k < 2; k++) s.bar(P[k], P[k + 1], 0.0105);
    }
  lathe(
    s,
    [
      [0.19, 0.04],
      [0.192, 0.058],
      [0.183, 0.058],
      [0.183, 0.04],
    ],
    36,
  );
  lathe(
    s,
    [
      [0.062, 0.04],
      [0.06, 0.076],
      [0.045, 0.08],
    ],
    18,
  );
  s.set([0.6, 0.61, 0.66], 0, 1, 14);
  lathe(
    s,
    [
      [0.045, 0.08],
      [0.036, 0.088],
      [0.0, 0.09],
    ],
    12,
  );
  s.set('#1a1820', 0, 0.5);
  lathe(
    s,
    [
      [0.047, 0.081],
      [0.043, 0.083],
    ],
    18,
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI;
    s.set('#1a1820', 0, 0.4);
    s.bar(q(0.055, a, 0.07), q(0.055, a, 0.083), 0.009);
  }
  const b = new Mesher();
  for (const [r0, r1, c] of [
    [0.05, 0.09, 0.62],
    [0.09, 0.14, 0.42],
    [0.14, 0.186, 0.34],
  ]) {
    b.set(
      gold.map(v => v * c),
      0,
      0.5,
    );
    lathe(
      b,
      [
        [r1, 0.064],
        [r0, 0.074],
      ],
      28,
    );
  }
  return { t, s, b };
}

// ---------- the cabin ----------
const VELOUR = '#5a1a28',
  VELOUR2 = '#7a2636',
  DASH = '#4a3d44',
  DASH2 = '#5b4a50',
  TEAL = [0.05, 0.95, 0.78];
const TRIM = { VELOUR, VELOUR2, DASH, DASH2 };
/** Painted panels: 1 texel is about 2.4 mm, one screen pixel from the driver's eye */
function cabinArt(A) {
  const amber = '#ffb14a',
    dim = '#a8642a',
    dark = '#120d12';
  const stack = A.draw(124, 118, (g, w, h) => {
    // radio, cassette deck, vents, heater
    const box = (x, y, a, b, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, a, b);
    };
    box(0, 0, w, h, '#2a2026');
    box(0, 0, w, 1, '#5a484e');
    box(3, 3, 118, 32, '#0c090c');
    box(3, 3, 118, 1, '#5a484e');
    for (const x of [6, 103]) {
      box(x, 11, 15, 15, '#2a2226');
      box(x + 2, 13, 11, 11, '#4b3e43');
      box(x + 7, 13, 1, 5, amber);
    }
    for (let i = 0; i < 6; i++) {
      box(26 + i * 12, 25, 10, 7, '#3b3034');
      box(26 + i * 12, 25, 10, 1, '#6a575c');
      box(29 + i * 12, 28, 4, 2, i === 2 ? '#7dffe0' : amber);
    }
    box(3, 38, 118, 25, '#0c090c');
    box(20, 41, 66, 13, '#050305');
    box(20, 41, 66, 1, '#6a575c');
    box(24, 44, 58, 8, '#3a1c22');
    box(24, 44, 58, 1, dim);
    box(34, 47, 12, 3, '#9a8480');
    box(60, 47, 12, 3, '#9a8480');
    box(26, 45, 54, 1, '#c8a27a');
    for (let i = 0; i < 5; i++) {
      box(22 + i * 13, 57, 11, 4, '#4b3e43');
      box(26 + i * 13, 58, 3, 2, i === 1 ? '#ff5a3c' : amber);
    }
    for (const [x, k] of [
      [91, 2],
      [106, 1],
    ]) {
      box(x, 41, 13, 19, '#1a1418');
      for (let i = 0; i < 8; i++) box(x + 3, 43 + i * 2, 7, 1, i < k ? '#ff5a3c' : '#59ffb8');
    }
    box(3, 66, 118, 24, '#0a070a');
    for (const x of [6, 64])
      for (let i = 0; i < 5; i++) {
        box(x, 68 + i * 4, 54, 2, '#4b3e43');
        box(x, 68 + i * 4, 54, 1, '#6a575c');
      }
    box(3, 93, 118, 22, '#0f0b0e');
    for (let i = 0; i < 40; i++)
      box(
        10 + i * 2,
        97,
        2,
        2,
        i < 20
          ? `rgb(${40 + i * 6},${90 + i * 3},${255 - i * 6})`
          : `rgb(${160 + (i - 20) * 4},${150 - (i - 20) * 6},${135 - (i - 20) * 5})`,
      );
    box(56, 95, 4, 6, '#e8dcd0');
    for (let i = 0; i < 6; i++) {
      box(8 + i * 14, 105, 11, 7, '#332a2e');
      box(11 + i * 14, 108, 5, 1, i === 3 ? '#7dffe0' : amber);
    }
  });
  const sw = A.draw(40, 14, (g, w, h) => {
    g.fillStyle = '#140f13';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#2f262b';
      g.fillRect(2 + i * 13, 2, 10, 10);
      g.fillStyle = i === 1 ? '#7dffe0' : amber;
      g.fillRect(5 + i * 13, 6, 4, 2);
    }
  });
  const wood = A.draw(96, 8, (g, w, h) => {
    g.fillStyle = '#5a3018';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 3 ? '#6d3d1f' : '#432010';
      g.fillRect((i * 37) % w, (i * 5) % h, 8 + ((i * 7) % 14), 1);
    }
  });
  const back = A.draw(44, 26, (g, w, h) => {
    g.fillStyle = '#241536';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a2350';
    g.fillRect(0, 7, w, 5);
    g.fillStyle = '#17121f';
    g.fillRect(0, 12, w, 14);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['#ffcf8a', '#ff6a8a', '#8ad0ff', '#ffb050'][i % 4];
      const x = (i * 17) % 44,
        d = Math.abs(x - 26);
      g.fillRect(x, 10 - ((i * 7) % ((3 + d * 0.4) | 0)), 1, 1 + (d > 10 ? 1 : 0));
    }
    g.fillStyle = '#fff2cc';
    g.fillRect(23, 12, 2, 2);
    g.fillRect(27, 12, 2, 2);
    g.fillStyle = '#8a7a5a';
    g.fillRect(23, 15, 6, 1);
    g.fillStyle = '#6a6070';
    for (let i = 0; i < 6; i++) g.fillRect(18 - i * 3, 14 + i * 2, 1 + i / 2, 1);
  });
  return { stack, sw, wood, back };
}
/** Vacuum-fluorescent gauges and radio display on one small canvas, redrawn at most 12 times a second */
class Gauges {
  constructor() {
    this.cv = document.createElement('canvas');
    this.cv.width = 176;
    this.cv.height = 84;
    this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.magFilter = THREE.NearestFilter;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    this.last = -9;
    const s = (this.still = document.createElement('canvas')),
      q = s.getContext('2d'),
      T = '#3dffdc',
      A = '#ffb347';
    s.width = 176;
    s.height = 84;
    q.fillStyle = '#030908';
    q.fillRect(0, 0, 176, 84);
    q.fillStyle = '#2aa893';
    for (let i = 0; i <= 8; i++) q.fillRect(6 + i * 14.6, 22, 1, 2);
    Atlas.text(q, 'km/h', 82, 43, T, 9);
    Atlas.text(q, 'F', 110, 31, T, 8);
    Atlas.text(q, 'H', 110, 38, A, 8);
    q.fillStyle = '#123f86';
    q.fillRect(132, 47, 13, 6);
    q.fillStyle = '#6ab8ff';
    q.fillRect(134, 49, 4, 2);
    for (let i = 0; i < 3; i++) q.fillRect(140, 48 + i * 2, 4, 1);
    q.fillStyle = '#04120f';
    q.fillRect(0, 60, 104, 18);
    Atlas.text(q, 'FM', 3, 65, A, 8);
    this.key = '';
    this.gauge = [0, 1 - 56 / 84, 1, 1];
    this.radio = [0, 1 - 78 / 84, 104 / 176, 1 - 60 / 84];
  }
  digit(x, y, n, w, h, s, on, off) {
    const g = this.g,
      S = [119, 36, 93, 109, 46, 107, 123, 37, 127, 111][n] ?? 0,
      m = h / 2 - s / 2,
      R = [
        [1, 0, w - 2, s],
        [0, 1, s, m],
        [w - s, 1, s, m],
        [1, m, w - 2, s],
        [0, m + s - 1, s, m],
        [w - s, m + s - 1, s, m],
        [1, h - s, w - 2, s],
      ];
    R.forEach((r, i) => {
      g.fillStyle = (S >> i) & 1 ? on : off;
      if ((S >> i) & 1 || off) g.fillRect(Math.round(x + r[0]), Math.round(y + r[1]), Math.round(r[2]), Math.round(r[3]));
    });
  }
  draw(o) {
    if (o.t > this.last && o.t - this.last < 1 / 12) return;
    const kmh = Math.round(o.kmh),
      rp = clamp(Math.round((o.rpm / 8000) * 40), 0, 40),
      blink = o.indicator && o.on ? o.indicator : 0,
      lv = o.lights
        ? span(0, 8, 8).map(
            i =>
              2 + Math.round((Math.sin(o.t * (5.1 + i * 0.7) + i * 2.1) * 0.5 + 0.5) * (Math.sin(o.t * (2.3 + i * 0.31)) * 0.4 + 0.6) * 9),
          )
        : [],
      key = [kmh, rp, blink, o.lights, lv, o.clock, o.freq].join();
    if (key === this.key) return;
    this.key = key;
    this.last = o.t;
    const g = this.g,
      T = '#3dffdc',
      D = '#0d3a37',
      A = '#ffb347',
      R = '#ff4a35';
    if (!o.lights) {
      g.fillStyle = '#030908';
      g.fillRect(0, 0, 176, 84);
    } else {
      g.drawImage(this.still, 0, 0);
      for (let i = 0; i < 40; i++) {
        const x = 6 + i * 3,
          up = Math.round(5 + 9 * Math.pow(i / 39, 1.6));
        g.fillStyle = i < rp ? (i > 34 ? R : i > 28 ? A : T) : i > 34 ? '#3c1210' : D;
        g.fillRect(x, 20 - up, 2, up);
      }
      Atlas.text(g, o.clock || '0:07', 130, 14, T, 10);
      Atlas.text(g, o.freq || '80.0', 17, 61, '#8dffe9', 15);
      const s = String(kmh).padStart(3, ' ');
      for (let i = 0; i < 3; i++) this.digit(22 + i * 19, 26, s[i] === ' ' ? -1 : +s[i], 15, 26, 3, '#8dffe9', '#0a2624');
      for (const [y, v, c] of [
        [33, 7, T],
        [40, 5, A],
      ])
        for (let i = 0; i < 9; i++) {
          g.fillStyle = i < v ? c : D;
          g.fillRect(118 + i * 5, y, 4, 4);
        }
      const arrow = (x, d, on) => {
        g.fillStyle = on ? '#59ff6a' : '#0e3416';
        for (let i = 0; i < 6; i++) g.fillRect(x + d * i, 31 + i, 1, 11 - i * 2);
      };
      arrow(13, -1, blink < 0);
      arrow(166, 1, blink > 0);
      lv.forEach((v, i) => {
        for (let k = 0; k < 11; k += 2) {
          g.fillStyle = k < v ? (k > 7 ? R : T) : '#0a2a26';
          g.fillRect(56 + i * 5, 74 - k, 4, 1);
        }
      });
    }
    this.tex.needsUpdate = true;
  }
}
/** Seats, dash, doors and roof lining, in one mesh. Seen through the glass and from the driver's seat */
/** The first coupe's console, dash, centre stack and binnacle: the casual mode car keeps them as they are */
function coupeDash(m, st, S, ca, { dy, dz, kx, front, DASH, DASH2 }) {
  // console between the seats
  st(DASH);
  pad(m, 0, 0.47, 0.3, 0.2, 0.16, 1.1, 0.03);
  st('#0d0a0d', 0, 0.4);
  m.box(0, 0.552, 0.02, 0.12, 0.004, 0.2);
  st(CHROME, 0, 0.9);
  m.bar([0, 0.55, 0.0], [0.005, 0.68, 0.02], 0.014, 6);
  st('#1a1216', 0, 0.6);
  blob(m, 0.005, 0.7, 0.022, 0.024, 0.03, 0.024, 8, 6);
  st(DASH2);
  m.bar([0.0, 0.56, 0.22], [0, 0.62, 0.4], 0.03);
  // dash top, rolled front edge, face
  const F0 = front ?? -0.86,
    top = [
      [F0, 0.895],
      [front == null ? -0.72 : lerp(F0, -0.5, 0.39), 0.915],
      [-0.5, 0.918],
      [-0.38, 0.912],
      [-0.335, 0.9],
      [-0.312, 0.878],
      [-0.31, 0.85],
    ],
    f = (x, v) => {
      const i = Math.min(top.length - 2, Math.floor(v)),
        p = mix(top[i], top[i + 1], v - i);
      if (front != null && v < 3) p[1] = Math.min(p[1], S.top(x * kx, p[0] + dz) - 0.012 - dy);
      const k = Math.max(clamp((0.236 - Math.abs(x - 0.36)) / 0.012, 0, 1), clamp((0.176 - Math.abs(x + 0.012)) / 0.012, 0, 1));
      return [
        x,
        p[1] - 0.012 * (x / 0.7) ** 4 - k * 0.03 * clamp(v - 2, 0, 1),
        p[0] + 0.05 * (x / 0.7) ** 4 * (v / 6) - k * 0.1 * clamp(v - 2, 0, 1),
      ];
    };
  st(DASH, 0.02, 0.12);
  patch(
    m,
    f,
    [-0.71, -0.6, -0.45, -0.3, -0.19, -0.176, 0, 0.122, 0.138, 0.25, 0.36, 0.47, 0.582, 0.598, 0.65, 0.71],
    span(0, 6, 18),
    [0, 1, 0.3],
  );
  st('#0e0a0d');
  for (const [a, b] of [
    [-0.71, -0.18],
    [0.596, 0.71],
  ])
    m.quad([a, 0.851, -0.345], [b, 0.851, -0.345], [b, 0.851, -0.31], [a, 0.851, -0.31]);
  st(DASH2, 0.02);
  for (const [a, b, h] of [
    [-0.71, 0.13, 0.856],
    [0.13, 0.59, 0.832],
    [0.59, 0.71, 0.856],
  ])
    m.quad([a, 0.6, -0.35], [b, 0.6, -0.35], [b, h, -0.338], [a, h, -0.338]);
  st(DASH);
  pad(m, 0, 0.55, -0.3, 1.42, 0.16, 0.14, 0.05);
  // passenger side: wood strip, glovebox, vents; warm light washes out from the console
  const warm = (x0, x1, y0, y1, z, c, e0, e1) => {
    const n = [0, 0, 1],
      a = [];
    for (const [x, y, e] of [
      [x0, y0, e0],
      [x1, y0, e1],
      [x1, y1, e1],
      [x0, y1, e0],
    ]) {
      st(c, e, 0.1);
      a.push(m.vert(x, y, z, ...n));
    }
    m.i.push(a[0], a[1], a[2], a[0], a[2], a[3]);
  };
  warm(-0.7, -0.17, 0.64, 0.85, -0.334, DASH2, 0.02, 0.42);
  st('#0c090b');
  for (const y of [0.652, 0.775]) m.box(-0.44, y, -0.333, 0.46, 0.004, 0.004, '');
  for (const x of [-0.67, -0.21]) m.box(x, 0.652, -0.333, 0.004, 0.127, 0.004, '');
  st(CHROME, 0, 0.9);
  m.box(-0.44, 0.752, -0.33, 0.06, 0.014, 0.008, '');
  st('#ffffff', 0.3, 0.5, 1);
  m.move(-0.435, 0, 0);
  m.quad([-0.265, 0.786, -0.329], [0.265, 0.786, -0.329], [0.265, 0.806, -0.328], [-0.265, 0.806, -0.328], ca.wood.uv);
  m.pop();
  st(CHROME, 0.1, 0.9);
  m.box(-0.435, 0.8065, -0.328, 0.53, 0.003, 0.004, '');
  m.box(-0.435, 0.783, -0.328, 0.53, 0.003, 0.004, '');
  const vent = (x, y, w, h, n, ry = 0) => {
    m.move(x, y, -0.325, ry);
    st('#060406');
    m.box(0, 0, 0, w, h, 0.006, '');
    st('#8a7074', 0.22);
    for (let i = 0; i < n; i++) {
      const yy = (h * (i + 0.5)) / n;
      m.quad(
        [-w / 2 + 0.004, yy - (h / n) * 0.3, 0.004],
        [w / 2 - 0.004, yy - (h / n) * 0.3, 0.004],
        [w / 2 - 0.004, yy + (h / n) * 0.15, 0.012],
        [-w / 2 + 0.004, yy + (h / n) * 0.15, 0.012],
      );
    }
    st('#140f13');
    for (const k of [-1 / 6, 1 / 6]) m.box(k * w, 0.001, 0.01, 0.003, h - 0.002, 0.006, '');
    st('#7d686c', 0.16);
    for (const yy of [-0.003, h]) m.box(0, yy, 0.003, w + 0.008, 0.004, 0.014, '');
    for (const s of [-1, 1]) m.box((s * w) / 2, 0, 0.003, 0.004, h, 0.014, '');
    m.pop();
  };
  vent(-0.61, 0.812, 0.14, 0.036, 4, 0.1);
  // centre stack, tipped towards the driver
  m.move(-0.01, 0.615, -0.32, 0.16, -0.05);
  st(DASH2, 0.1);
  pad(m, 0, 0.15, -0.05, 0.325, 0.32, 0.11, 0.02);
  st('#ffffff', 0.95, 0, 1);
  m.sign(ca.stack, 0, 0.012, 0.0065, 0.3, 0.286);
  const rad = (x, y, r, z = 0.024) => {
    m.push(new M4().makeRotationY(-PI / 2).setPosition(x, y, 0));
    st('#2c2328', 0.25, 0.5);
    lathe(
      m,
      [
        [r, 0.004],
        [r * 0.9, z],
        [0, z],
      ],
      12,
    );
    m.pop();
    st([1, 0.55, 0.16], 1.6);
    m.box(x, y + r * 0.3, z + 0.001, 0.003, r * 0.55, 0.001, '');
  };
  for (const x of [-0.117, 0.118]) rad(x, 0.253, 0.0165);
  m.pop();

  // driver's binnacle: an arched hood, dark inside with the gauges' own light on it
  const cx = 0.36,
    hood = (r, y0, y1, w, z0, z1, lipDrop) => (a, b) => {
      const t = (PI * (a + 1)) / 2,
        c = -Math.cos(t),
        s = Math.sin(t),
        k = 1 / Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, 1 / 3.4);
      return [cx + c * k * w, y0 + s * k * (y1 - y0 + lipDrop * (b - 1)), lerp(z0, z1, b) + (1 - s * k) * 0.05 * b];
    };
  const A = span(-1, 1, 22);
  st(DASH, 0.03, 0.15);
  patch(m, hood(0, 0.835, 0.998, 0.232, -0.56, -0.235, 0.062), A, span(0, 1, 5), [0, 1, 0]);
  {
    const o = hood(0, 0.835, 0.998, 0.232, -0.56, -0.235, 0.062),
      i = hood(0, 0.835, 0.984, 0.214, -0.36, -0.238, 0.022);
    st('#453840', 0.12, 0.2);
    patch(m, (a, v) => mix(o(a, 1), i(a, 1), v), A, [0, 1], [0, 0, 1]);
    patch(m, i, A, span(0, 1, 5), [0, -1, 0], {
      shade: (a, b) =>
        st(
          mix(
            lin('#1a1418'),
            TEAL.map(v => v * 0.3),
            (1 - b) ** 1.5,
          ),
          0.5 * (1 - b) ** 1.4 + 0.02,
        ),
    });
  }
  {
    const i = hood(0, 0.835, 0.984, 0.214, -0.36, -0.238, 0.022);
    st('#050708', 0.1);
    patch(m, (a, v) => mix([i(a, 0)[0], 0.828, -0.352], i(a, 0), v), A, [0, 1], [0, 0, 1]);
  }
  st('#ffffff', 0.9, 0, 1);
  m.move(0.665, 0.8, -0.33, -0.3);
  m.sign(ca.sw, 0, -0.045, 0.012, 0.085);
  m.pop();
  vent(0.655, 0.815, 0.085, 0.042, 5, -0.32);
  // column and stalks
  st(DASH);
  m.bar([cx, 0.8, -0.33], [cx, 0.835, -0.1], 0.075, 8);
  st('#0e0b0e', 0, 0.4);
  m.bar([cx + 0.03, 0.842, -0.17], [cx + 0.165, 0.868, -0.19], 0.013, 6);
  m.bar([cx - 0.03, 0.842, -0.17], [cx - 0.165, 0.862, -0.19], 0.013, 6);
}
/** Demister slot, speaker grilles, the crown air freshener and two cassettes on the coupe's dash */
function coupeOdds(m, st, front) {
  // odds and ends on the dash: demister slot, speaker grilles, a crown air freshener, two cassettes
  st('#120d11');
  if (front == null) for (const x of [-0.42, -0.14, 0.14, 0.42]) m.box(x, 0.905, -0.7, 0.24, 0.012, 0.035);
  for (const x of [-0.6, 0.62]) for (let i = 0; i < 4; i++) m.box(x, 0.893, -0.52 - i * 0.025, 0.1, 0.012, 0.01);
  m.move(-0.235, 0.912, -0.47, 0.4, 0, 0, 0.78);
  st([0.75, 0.35, 0.08], 0.1, 0.9);
  m.cyl(0, 0, 0, 0.026, 0.028, 0.034, 8);
  st([0.7, 0.5, 0.18], 0.05, 1);
  m.cyl(0, 0.034, 0, 0.03, 0.03, 0.008, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI;
    m.bar([Math.cos(a) * 0.026, 0.04, Math.sin(a) * 0.026], [Math.cos(a) * 0.031, 0.064, Math.sin(a) * 0.031], 0.008);
  }
  blob(m, 0, 0.058, 0, 0.012, 0.014, 0.012, 6, 4);
  m.pop();
  m.move(-0.47, 0.917, -0.44, -0.5, 0, 0, 0.85);
  st('#e8d8c0', 0.04, 0.5);
  m.box(0, 0, 0, 0.108, 0.015, 0.068);
  st('#d2405a', 0.08, 0.3);
  m.box(0, 0.0155, 0, 0.092, 0.002, 0.05);
  m.pop();
  m.move(-0.46, 0.931, -0.45, 0.15, 0, 0, 0.85);
  st('#1f8f93', 0.06, 0.6);
  m.box(0, 0, 0, 0.108, 0.015, 0.068);
  st('#f0d8a0', 0.06, 0.3);
  m.box(0, 0.0155, 0.008, 0.08, 0.002, 0.02);
  m.pop();
}
/** fit places the furniture in another shell: dx dy dz moves, kx narrows, front = where the dash meets the screen, pb and pc = side pillars, rear 'bench' or 'hatch', trim = colours.
 *  inside: a car's own cabin (js/interiors.js), which takes the place of the coupe's seats, dash, armrests and odds and ends */
function heroCabin(
  S,
  ca,
  { dy = 0, dz = 0, kx = 1, front = null, pb = [0.48, 0.535], pc = 0.83, pa = [0.935, 0.035, 0.055], rear = 'bench', trim = null } = {},
  inside = null,
) {
  const colours = { ...TRIM, ...trim, ...inside?.trim },
    { VELOUR, VELOUR2, DASH, DASH2 } = colours,
    T = new M4().makeScale(kx, 1, 1).setPosition(0, dy, dz),
    ly = g => g.yt(g.zt[0]) - 1.288,
    lz = g => g.zt[0] + 0.06;
  const m = new Mesher(),
    g = S.g,
    st = (c, e = 0, gl = 0, md = 0) => m.set(c, e || (c === VELOUR || c === VELOUR2 ? 0.16 : 0), gl, md),
    k = inside && { m, st, S, ca, front, dy, dz, kx, V: colours };
  // floor, seats, rear bench, parcel shelf with speakers
  st('#120d11').box(0, 0.22, 0.3 + dz, 1.36 * kx, 0.06, 2.1);
  m.push(T);
  for (const x of [-0.36, 0.36]) {
    if (inside) {
      inside.seat(k, x);
      continue;
    }
    st(VELOUR);
    pad(m, x, 0.44, 0.46, 0.5, 0.17, 0.52, 0.06);
    for (const s of [-1, 1]) pad(m, x + s * 0.225, 0.48, 0.46, 0.09, 0.2, 0.5, 0.04);
    m.move(x, 0.5, 0.72, 0, 0.2);
    st(VELOUR);
    pad(m, 0, 0.3, 0.06, 0.5, 0.6, 0.15, 0.06);
    st(VELOUR2);
    pad(m, 0, 0.27, -0.025, 0.3, 0.5, 0.05, 0.03);
    for (const s of [-1, 1]) {
      st(VELOUR);
      pad(m, s * 0.22, 0.26, -0.02, 0.08, 0.5, 0.14, 0.04);
    }
    st('#1c171c');
    for (const s of [-1, 1]) m.box(s * 0.06, 0.56, 0.07, 0.014, 0.1, 0.014);
    st(VELOUR);
    pad(m, 0, 0.66, 0.075, 0.25, 0.13, 0.09, 0.045);
    m.pop();
  }
  if (rear === 'bench') {
    m.move(0, 0.5, 0.95, 0, 0.16);
    for (const x of [-0.31, 0.31]) {
      st(VELOUR);
      pad(m, x, 0.19, 0, 0.58, 0.44, 0.1, 0.04);
      st(VELOUR2);
      pad(m, x, 0.2, -0.045, 0.36, 0.34, 0.04, 0.02);
    }
    m.pop();
    st('#1b1318');
    m.quad([-0.66, 0.915, 1.44], [0.66, 0.915, 1.44], [0.62, 0.905, 1.0], [-0.62, 0.905, 1.0]);
    m.quad([-0.62, 0.3, 1.02], [0.62, 0.3, 1.02], [0.62, 0.9, 1.02], [-0.62, 0.9, 1.02]);
    for (const s of [-1, 1]) {
      st('#17131a', 0, 0.3);
      pad(m, s * 0.4, 0.965, 1.2, 0.24, 0.095, 0.15, 0.02);
      st('#2b2430', 0, 0.4);
      m.box(s * 0.4, 0.93, 1.277, 0.2, 0.07, 0.004, '');
      st(TEAL, 1.5);
      m.box(s * 0.4, 0.996, 1.279, 0.12, 0.008, 0.004, '');
      st(RED, 2.2);
      m.box(s * 0.4 + s * 0.075, 0.996, 1.279, 0.012, 0.008, 0.004, '');
    }
  } else if (rear !== 'cab') {
    // dark bulkhead, then carpet under the rear glass down to the tail
    st('#1b1318');
    m.quad([-0.68, 0.2, 0.92], [0.68, 0.2, 0.92], [0.68, 0.84, 0.92], [-0.68, 0.84, 0.92]);
    m.pop();
    const zb = a => g.zb[1] + g.bowBr * (1 - a * a);
    st('#1a1419', 0.15);
    patch(
      m,
      (a, b) => {
        const z = lerp(0.9 + dz, zb(a) + 0.02, b),
          x = a * (g.xb(z) - 0.01);
        return [x, S.top(x, z) - lerp(0.05, 0.012, b), z];
      },
      span(-1, 1, 6),
      span(0, 1, 6),
      [0, 1, 0],
    );
    m.push(T);
  }
  if (inside) inside.front(k);
  else coupeDash(m, st, S, ca, { dy, dz, kx, front, DASH, DASH2 });
  // doors, pillars, roof lining, visors, room lamp
  m.pop();
  const zA = g.zb[0] - 0.06,
    zB = Math.min(1.2 + dz, g.zb[1] - 0.17);
  both(sx => {
    const P = (z, v) => {
      const Q = [
          [g.xb(z) - 0.004, S.top(g.xb(z), z) + 0.012],
          [g.xb(z) - 0.055, S.top(g.xb(z), z) + 0.006],
          [g.xb(z) - 0.075, 0.86 + dy],
          [g.xb(z) - 0.07, 0.77 + dy],
          [g.xb(z) - 0.06, 0.3 + dy * 0.5],
        ],
        i = Math.min(3, Math.floor(v)),
        p = mix(Q[i], Q[i + 1], v - i);
      return [sx * p[0], p[1], z];
    };
    st(DASH, 0.02, 0.15);
    patch(m, P, span(zA, zB, 10), [0, 0.5, 1, 1.5, 2], [-sx, 1, 0]);
    st(VELOUR, 0.03);
    patch(m, P, span(zA + 0.2, zB, 8), [2, 3], [-sx, 0, 0]);
    st(DASH2, 0.02);
    patch(m, P, span(zA, zB, 8), [3, 4], [-sx, 0, 0]);
    st(CHROME, 0, 0.9);
    m.tube(
      span(-0.32 + dz, 0.55 + dz, 5).map(z => [sx * (g.xb(z) - 0.076), 0.862 + dy, z]),
      0.005,
      4,
    );
    m.push(T);
    if (inside) inside.door(k, sx);
    else {
      st(DASH2, 0.04);
      pad(m, sx * 0.635, 0.72, 0.2, 0.07, 0.05, 0.6, 0.02);
      st([1, 0.6, 0.2], 1.6);
      for (const z of [-0.02, 0.03, 0.08]) m.box(sx * 0.635, 0.7455, z, 0.012, 0.002, 0.022, 't'.replace('t', ''));
      st('#0d0a0d', 0, 0.6);
      m.cyl(sx * 0.705, 0.915, 0.42, 0.007, 0.009, 0.03, 6);
    }
    m.pop();
    const pil = (fa, a0, a1, h0, h1, dx, dz, ref) =>
      patch(
        m,
        (a, h) => {
          const p = fa(a, h);
          return [sx * (p[0] - dx), p[1] - 0.004, p[2] + dz];
        },
        [a0, a1],
        span(h0, h1, 4),
        ref,
      );
    st('#4b3f42', 0.12);
    const q = (s, h) => S.side(s, h),
      w = (a, h) => S.screen(a, h); // front pillar as a boxed section facing the seats
    patch(
      m,
      (k, h) => {
        const a = q(0.052, h),
          b = w(pa[0], h),
          r = [Math.min(a[0], b[0]) - pa[1], (a[1] + b[1]) / 2 - 0.01, (a[2] + b[2]) / 2 + pa[2]],
          p = k < 1 ? mix(a, r, k) : mix(r, b, k - 1);
        return [sx * (p[0] - 0.003), p[1], p[2]];
      },
      [0, 0.5, 0.85, 1.15, 1.5, 2],
      span(0, 1.05, 5),
      [-sx, 0, 1],
    );
    pil(q, pc, 1, 0, 1, 0.012, -0.004, [-sx, 0, 0]);
    if (pb) pil(q, ...pb, 0, 1, 0.012, 0, [-sx, 0, 0]);
  });
  st('#161116');
  m.move(0, 1.232 + ly(g), -0.2 + lz(g), 0.33, -0.06);
  pad(m, 0, 0, -0.014, 0.236, 0.08, 0.03, 0.014);
  m.pop();
  m.push(T);
  if (inside) inside.odds(k);
  else coupeOdds(m, st, front);
  m.pop();
  return m;
}
/** Roof lining, visors and room lamp. up = 1 lifts it for the view from the driver's seat, so the screen feels taller */
function heroLining(S, up) {
  const m = new Mesher(),
    g = S.g,
    T = new M4().setPosition(0, g.yt(g.zt[0]) - 1.288, g.zt[0] + 0.06),
    st = (c, e = 0, gl = 0, md = 0) => m.set(c, e, gl, md);
  const lift = a => up * lifts(a),
    top = (a, b) => {
      const p = S.roof(a * 0.985, b);
      return [p[0] * (1 + 0.045 * up), p[1] - 0.024 + 0.07 * lift(a) - (0.012 + 0.003 * up) * Math.abs(a) ** 6, p[2]];
    };
  st('#6b585a', 0.16);
  patch(
    m,
    (a, b) => (b >= 0.12 ? top(a, b) : mix(S.screen(a * 0.985, 0.985 + 0.185 * lift(a)), top(a, 0.12), b / 0.12)),
    span(-1, 1, 14),
    [0, 0.04, 0.08, 0.12, 0.3, 0.5, 0.7, 0.85, 1],
    [0, -1, 0],
  );
  m.push(T);
  for (const x of up ? [-0.34] : [-0.3, 0.3]) {
    st('#7d686a', 0.2);
    m.move(x, 1.291 + up * 0.075, -0.03 + up * 0.06, 0, 0.13);
    pad(m, 0, 0, 0, 0.36, 0.018, 0.12, 0.009);
    m.pop();
  }
  st('#221b20', 0.05);
  st('#161116');
  m.bar([0, 1.31 + up * 0.09, -0.135 + up * 0.035], [0, 1.262, -0.217], 0.014, 6);
  st('#221b20', 0.05);
  m.move(0, up * 0.07, up * 0.06);
  pad(m, 0, 1.293, 0.02, 0.16, 0.03, 0.14, 0.012);
  st([0.2, 1, 0.5], 2);
  m.box(-0.03, 1.2765, 0.02, 0.012, 0.002, 0.012, '');
  st([1, 0.7, 0.3], 0.8);
  m.box(0.02, 1.2765, 0.02, 0.04, 0.002, 0.03, '');
  m.pop();
  m.pop();
  return m;
}
/** Two people out for the night */
function figure(kind) {
  const m = new Mesher(),
    her = kind === 'her',
    skin = '#b57d5e',
    top = her ? '#c42a44' : '#d9cbb0',
    hair = her ? '#43231c' : '#1c1518',
    x = her ? -0.36 : 0.36;
  m.set(top, 0.02);
  limb(
    m,
    [
      [x, 0.5, 0.6, 0.17, 0.13],
      [x, 0.62, 0.62, her ? 0.125 : 0.15, 0.105],
      [x, 0.78, 0.63, her ? 0.15 : 0.185, 0.115],
      [x, 0.9, 0.63, her ? 0.165 : 0.205, 0.1],
      [x, 0.955, 0.625, 0.13, 0.08],
      [x, 0.985, 0.62, 0.055, 0.05],
    ],
    12,
  );
  if (!her) {
    m.set('#2a4a6a', 0.02);
    m.quad([x + 0.035, 0.8, 0.508], [x - 0.035, 0.8, 0.508], [x - 0.06, 0.97, 0.55], [x + 0.06, 0.97, 0.55]);
    m.set(top, 0.03);
  }
  for (const s of [-1, 1]) {
    m.set(top, 0.02);
    blob(m, x + s * (her ? 0.155 : 0.19), 0.915, 0.62, 0.06, 0.065, 0.065, 8, 6);
    m.set(her ? skin : top, 0.02);
    m.bar([x + s * (her ? 0.165 : 0.205), 0.91, 0.61], her ? [x + s * 0.16, 0.66, 0.5] : [x + s * 0.235, 0.7, 0.42], her ? 0.06 : 0.085, 7);
    if (her) m.bar([x + s * 0.16, 0.66, 0.5], [x + s * 0.06, 0.6, 0.3], 0.05, 7);
    m.set(her ? '#d9cbb0' : '#23283a', 0.01);
    m.bar([x + s * 0.08, 0.56, 0.5], [x + s * 0.09, 0.6, 0.05], 0.13, 7);
  }
  m.set(skin, 0.02);
  m.cyl(x, 0.97, 0.61, 0.045, 0.042, 0.1, 8, false);
  blob(m, x, 1.115, 0.585, 0.07, 0.095, 0.083, 12, 9);
  m.tri([x - 0.012, 1.095, 0.507], [x + 0.012, 1.095, 0.507], [x, 1.122, 0.492]);
  for (const s of [-1, 1]) {
    m.set('#efe2d4', 0.04);
    m.box(x + s * 0.027, 1.118, 0.5055 + (her ? 0 : 0.001), 0.02, 0.011, 0.004, '');
    m.set('#1a0f10');
    m.box(x + s * 0.025, 1.118, 0.5035, 0.009, 0.011, 0.004, '');
    m.box(x + s * 0.028, her ? 1.13 : 1.134, 0.504, 0.026, her ? 0.004 : 0.007, 0.006, '');
  }
  m.set(her ? '#c22a3c' : '#94523f', 0.03);
  m.box(x, 1.069, 0.5115, her ? 0.026 : 0.03, her ? 0.01 : 0.006, 0.006, '');
  m.set(hair, 0.06, 0.12);
  blob(m, x, 1.15, 0.615, 0.081, 0.083, 0.09, 12, 8, 0, 0.56);
  blob(m, x, 1.115, 0.64, 0.076, 0.085, 0.066, 12, 8);
  for (const s of [-1, 1]) blob(m, x + s * 0.064, 1.12, 0.617, 0.02, her ? 0.09 : 0.045, 0.045, 7, 6);
  if (her) {
    limb(
      m,
      [
        [x, 0.8, 0.705, 0.09, 0.03],
        [x, 0.87, 0.7, 0.115, 0.045],
        [x, 1.0, 0.672, 0.108, 0.055],
        [x, 1.12, 0.645, 0.09, 0.06],
      ],
      11,
    );
    for (const s of [-1, 1])
      limb(
        m,
        [
          [x + s * 0.088, 0.84, 0.6, 0.02, 0.026],
          [x + s * 0.088, 0.96, 0.61, 0.028, 0.036],
          [x + s * 0.066, 1.12, 0.625, 0.026, 0.044],
        ],
        7,
      );
    blob(m, x + 0.02, 1.18, 0.53, 0.06, 0.035, 0.045, 8, 6);
    m.set([1, 0.75, 0.25], 0, 1);
    for (const s of [-1, 1]) blob(m, x + s * 0.078, 1.045, 0.55, 0.012, 0.016, 0.012, 6, 4);
  }
  return m;
}
const HAND = '#b48d74';
/** The first coupe's wheel: two spokes and a pad */
function coupeWheel(m, R, r) {
  const f = (a, b) => [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (R + Math.cos(b) * r), Math.sin(b) * r];
  m.set('#17121a', 0.03, 0.4);
  patch(m, f, span(0, 2 * PI, 40), span(0, 2 * PI, 9), [1, 0, 0], {
    nf: (a, b) => [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
  });
  m.set('#1f181e', 0.05, 0.25);
  for (const s of [-1, 1]) {
    patch(
      m,
      (t, v) => [
        s * lerp(0.05, R, t),
        -0.012 - 0.03 * t * t + lerp(-0.032 + 0.016 * t, 0.03 - 0.012 * t, v),
        -0.012 + 0.004 * Math.sin(v * PI),
      ],
      span(0, 1, 5),
      span(0, 1, 4),
      [0, 0, 1],
    );
    m.set([0.6, 0.6, 0.65], 0, 0.9);
    m.bar([s * 0.07, -0.014, -0.005], [s * 0.165, -0.038, -0.005], 0.006);
    m.set('#1f181e', 0.05, 0.25);
  }
  pad(m, 0, -0.012, -0.01, 0.15, 0.1, 0.04, 0.02);
  m.set([0.7, 0.55, 0.25], 0.1, 0.9);
  m.box(0, -0.016, 0.0095, 0.03, 0.018, 0.003, '');
  m.set('#0c090c', 0, 0.3);
  for (const s of [-1, 1]) for (const y of [-0.03, 0.012]) m.box(s * 0.05, y, 0.0095, 0.026, 0.01, 0.003, '');
}
/** Steering wheel facing +z about its own hub, with the driver's hands on the rim. own: a car's own wheel { R, r, make(m, R, r) } */
function heroSteering(own = null) {
  const m = new Mesher(),
    h = new Mesher(),
    R = own?.R ?? 0.183,
    r = own?.r ?? 0.0135,
    grip = r - 0.0135; // the hands sit further out on a fatter rim
  if (own) own.make(m, R, r);
  else coupeWheel(m, R, r);
  h.set(HAND, 0.02, 0.1);
  const hands = [];
  for (const [s, a] of [
    [-1, PI - 0.52],
    [1, 0.46],
  ]) {
    const x = Math.cos(a) * R,
      y = Math.sin(a) * R;
    h.move(x, y, grip, 0, 0, a - PI / 2); // local x runs along the rim's tangent
    h.set('#6a4d3e', 0.02);
    pad(h, 0, 0.012, 0.006, 0.074, 0.044, 0.034, 0.014);
    h.set(HAND, 0.02, 0.1);
    for (let i = 0; i < 4; i++) {
      h.move(-0.0285 + i * 0.019, 0.014 - Math.abs(i - 1.4) * 0.0025, 0.012, 0, -0.35);
      pad(h, 0, 0, 0, 0.0165, 0.046, 0.032, 0.008, 2);
      h.pop();
    }
    h.bar([s * 0.03, -0.012, 0.018], [s * -0.002, -0.024, 0.02], 0.018, 6);
    h.pop();
    hands.push(V3(x + s * 0.006, y - 0.035, 0.045 + grip));
  }
  return { m, h, hands };
}
const forearm = () => {
  const m = new Mesher();
  m.push(new M4().makeRotationX(PI / 2));
  m.set(HAND, 0.02, 0.1);
  limb(
    m,
    [
      [0, 0.82, 0, 0.027, 0.024],
      [0, 0.9, 0, 0.024, 0.02],
      [0, 1.0, 0, 0.025, 0.019],
    ],
    9,
  );
  m.set('#a89a80', 0.02);
  limb(
    m,
    [
      [0, 0, 0, 0.05, 0.05],
      [0, 0.4, 0, 0.048, 0.046],
      [0, 0.8, 0, 0.037, 0.034],
      [0, 0.845, 0, 0.037, 0.034],
      [0, 0.85, 0, 0.03, 0.028],
    ],
    10,
  );
  m.set('#e8e2d4', 0.03);
  limb(
    m,
    [
      [0, 0.845, 0, 0.0325, 0.0295],
      [0, 0.862, 0, 0.0325, 0.0295],
      [0, 0.864, 0, 0.025, 0.022],
    ],
    10,
  );
  m.set([0.75, 0.58, 0.25], 0.03, 0.9);
  limb(
    m,
    [
      [0, 0.892, 0, 0.0262, 0.0222],
      [0, 0.912, 0, 0.0262, 0.0222],
      [0, 0.914, 0, 0.02, 0.017],
    ],
    10,
  );
  m.pop();
  return m;
};

const HERO_PAINTS = [
  { name: 'Pearl', hex: '#f0e6dc' },
  { name: 'Wine', hex: '#b3202e' },
  { name: 'Lagoon', hex: '#1f8f93' },
  { name: 'Champagne', hex: '#d6aa62', lit: '#cdb086' },
  { name: 'Midnight', hex: '#20264f' },
];
const heroArt = A => ({
  plate: A.draw(66, 33, (g, w, h) => {
    g.fillStyle = '#e9efe6';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1c6b44';
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    Atlas.text(g, '品川33', 17, 1, '#0a4a2c', 10);
    Atlas.text(g, 'ま', 2, 16, '#0a4a2c', 10);
    Atlas.text(g, '19-82', 12, 11, '#0a4a2c', 20);
  }),
});
const mirrorMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:
      'precision highp float; varying vec2 v; uniform sampler2D uTex; void main(){ vec2 q=abs(v-.5)*2.; vec3 c=texture2D(uTex,vec2(1.-v.x,v.y)).rgb*vec3(.8,.88,1.)*.95+vec3(.004,.005,.01); c*=1.-.45*smoothstep(.75,1.,max(q.x,q.y)); gl_FragColor=vec4(c,1.); }',
  });
const newArt = () => {
  const atlas = new Atlas(512);
  return { atlas, at: heroArt(atlas), ca: cabinArt(atlas) };
};
/** Headlamp beams from lamps at (+-x, y, z), their pool on the road and the red wash behind */
function roadLight(x = 0.56, y = 0.6, z = -2.2, tail = 2.7) {
  const m = new Mesher();
  for (const s of [-1, 1]) {
    m.set(LAMP, 0.05, 1, 10);
    beam(m, [s * x, y, z], [s * 1.15, 0.2, -11], 0.1, 1.5, 14);
  }
  m.set(LAMP, 0.05, 0, 10);
  pool(m, 0, -7.4, 2.7, 5, 0.02, 24, -5.4);
  m.set(RED, 0.1, 0, 11);
  pool(m, 0, tail + 0.9, 2.1, 2.2, 0.02, 24, tail);
  return m;
}
/** The coupe. Other cars pass their own shell, body, glass, cabin fit, wheels and lamps (see fleet.js); everything that moves or lights up is shared. */
export function createHero(o = {}) {
  const S = o.S || heroShell(),
    { atlas, at, ca } = o.art || newArt(),
    q = o.fit || {},
    { dy = 0, dz = 0, kx = 1 } = q,
    ly = S.g.yt(S.g.zt[0]) - 1.288,
    lz = S.g.zt[0] + 0.06,
    place = m => {
      m.position.set(0, dy, dz);
      m.scale.x = kx;
      return m;
    },
    group = new THREE.Group(),
    body = new THREE.Group();
  group.add(body);
  group.userData.throws = true; // a shadow, in the player's headlamps (js/headshadow.js)
  const add = (m, mat, to = body) => {
    const o = m.mesh ? m.mesh(mat) : m;
    to.add(o);
    return o;
  };
  const skin = carMaterial({ map: atlas.tex }),
    glassM = carGlass({ alpha: 0.3 }),
    screenM = screenGlass([0.47, -0.13].map(x => V3(...S.screen(x / 0.725, 0.012)))),
    trim = carMaterial({ map: atlas.tex }, 0.8),
    gauges = o.gauges || new Gauges(),
    vfd = nightMaterial({ map: gauges.tex, own: true });
  vfd.uniforms.uNoHead.value = 1;
  add(o.body || heroBody(S, { ...at, ...ca }), skin);
  const plain = o.S ? null : add(plainMirrors(ca), skin);
  const gl = heroGlass(S, o.glass),
    panes = add(gl.o, glassM),
    screen = add(gl.w, screenM),
    wires = add(gl.l, trim),
    spare = add(tallScreen(S, o.glass), screenM); // never drawn: it keeps whichever of the two windscreens is not in use
  spare.visible = false;
  let tall = false;
  // o.open: a car with its roof down has the screen and nothing behind it
  if (o.open) panes.visible = wires.visible = false;
  const shade = shadow(...(o.shadow || [1.7, 4.6]));
  group.add(shade);
  const cabin = add(heroCabin(S, ca, q, o.inside), trim),
    lining = add(heroLining(S, 0), trim),
    lifted = add(heroLining(S, 1), trim);
  lifted.visible = false;
  if (!o.S) add(figure('her'), trim);
  const him = add(figure('him'), trim);
  him.position.set(0.36 * (kx - 1), dy, dz);
  him.userData.hideInside = true;
  // gauges and radio display. The gauges are a piece of their own: a cluster from the garage takes their place (js/cockpit.js)
  const screens = inside => {
    const g = new Mesher(),
      m = new Mesher(),
      r = inside?.radio;
    g.set('#ffffff', 1.5, 0, 1);
    g.quad([0.18, 0.835, -0.338], [0.54, 0.835, -0.338], [0.54, 0.952, -0.35], [0.18, 0.952, -0.35], gauges.gauge);
    const dash = place(add(g, vfd));
    m.set('#ffffff', 1.5, 0, 1);
    if (r) {
      const [x0, y0, x1, y1] = r.rect;
      m.move(...r.at, r.ry, r.rx);
      m.quad([x0, y0, r.z], [x1, y0, r.z], [x1, y1, r.z], [x0, y1, r.z], gauges.radio);
    } else {
      m.move(-0.01, 0.615, -0.32, 0.16, -0.05);
      m.quad([-0.088, 0.241, 0.0085], [0.088, 0.241, 0.0085], [0.088, 0.286, 0.0085], [-0.088, 0.286, 0.0085], gauges.radio);
    }
    m.pop();
    return [dash, place(add(m, vfd))];
  };
  const [dash, radio] = screens(o.inside);
  // steering wheel, hands and forearms
  const hub = new THREE.Group(),
    wheel = new THREE.Group();
  hub.position.set(0.36 * kx, 0.868 + dy, -0.075 + dz);
  hub.rotation.x = -0.44;
  body.add(hub);
  hub.add(wheel);
  const steering = inside => {
      const s = heroSteering(inside?.wheel);
      return { objs: [add(s.m, trim, wheel), add(s.h, trim, wheel)], hands: s.hands };
    },
    st = steering(o.inside);
  const armG = forearm().build(),
    arms = [-1, 1].map((s, i) => {
      const a = new THREE.Mesh(armG, trim);
      a.position.set(0.36 * kx + s * 0.235, 0.69 + dy, 0.4 + dz);
      body.add(a);
      return { a, hand: st.hands[i] };
    });
  hub.updateMatrix();
  const hv = V3(0, 0, 0),
    fwd = V3(0, 0, 1);
  // rear-view mirror
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.215, (0.215 * 72) / 256), mirrorMaterial());
  {
    const h = new THREE.Group();
    h.position.set(0, 1.232 + ly, -0.2 + lz);
    h.rotation.set(-0.06, 0.33, 0, 'YXZ');
    mirror.position.z = 0.0015;
    h.add(mirror);
    body.add(h);
  }
  // wipers lie on the glass and swing about its normal
  const wipers = [0.47, -0.13].map(x => {
    const a = x / 0.725,
      p = V3(...S.screen(a, 0.012)),
      up = V3(...S.screen(a, 0.6))
        .sub(p)
        .normalize(),
      rt = V3(...S.screen(a + 0.05, 0.012))
        .sub(V3(...S.screen(a - 0.05, 0.012)))
        .normalize(),
      n = (
        o.S
          ? rt
              .copy(p)
              .sub(V3(...S.screen(a - 0.56 / S.g.xb(S.g.zb[0]), 0.03)))
              .normalize()
          : rt
      )
        .clone()
        .cross(up)
        .normalize(),
      g = new THREE.Group(),
      w = new THREE.Group();
    up.crossVectors(n, rt);
    g.matrixAutoUpdate = false;
    g.matrix.makeBasis(rt, up, n).setPosition(p.addScaledVector(n, o.S ? 0.022 : 0.02));
    const m = new Mesher();
    m.set('#0b0a0e', 0, 0.4);
    m.bar([0, 0, 0.006], [-0.27, 0, 0.01], 0.013);
    m.bar([-0.06, 0, -0.004], [-0.56, 0, -0.004], 0.009);
    m.cyl(0, -0.012, 0, 0.014, 0.014, 0.024, 7);
    add(m, trim, w);
    g.add(w);
    body.add(g);
    return w;
  });
  let sweep = 0;
  // wheels
  const geo = o.wheelGeo || (W => [W.t.build(), W.s.build(), W.b.build()])(heroWheel()),
    wb = geo[geo.length - 1],
    R = o.tyreR || 0.31,
    blurM = carMaterial();
  blurM.transparent = true;
  blurM.depthWrite = false;
  const wheels = [];
  for (const [x, z] of o.wheels || [
    [-0.728, -1.4],
    [0.728, -1.4],
    [-0.728, 1.26],
    [0.728, 1.26],
  ]) {
    const p = new THREE.Group(),
      r = new THREE.Group();
    p.position.set(x, R, z);
    r.rotation.y = x < 0 ? PI : 0;
    const spin = new THREE.Group();
    spin.add(...geo.slice(0, -1).map(g => new THREE.Mesh(g, skin)));
    r.add(spin);
    r.add(new THREE.Mesh(wb, blurM));
    p.add(r);
    group.add(p);
    wheels.push({ p, r, spin, x: Math.sign(x), front: z < 0 });
  }
  // light thrown on the road and through the damp air
  const glowM = glowMaterial({ own: true });
  const [, lampY, lampZ] = o.lamps || [0.56, 0.6, -2.2],
    light = add(roadLight(...(o.lamps || [0.56, 0.6, -2.2])), glowM, group);
  let aimed = 0,
    level = null; // the light as built, for a level car
  /** The beams go up and down with the nose (radians, + up): their light on the road reaches further, or falls short */
  const aim = beam => {
    const at = light.geometry.attributes.position,
      p = at.array;
    level ||= p.slice();
    const far = 1 + Math.max(-0.42, Math.min(0.5, beam * 9));
    for (let i = 0; i < p.length; i += 3) {
      const z = level[i + 2] - lampZ,
        y = level[i + 1];
      if (z >= -0.3) continue; // the lamps themselves and the red light behind
      p[i + 2] = lampZ + z * far;
      if (y > 0.05) p[i + 1] = Math.max(0.03, lampY + (y - lampY) * (1 + (far - 1) * 0.3) - beam * z * 0.8);
    }
    if (!beam) p.set(level);
    at.needsUpdate = true;
    aimed = beam;
  };
  if (o.haze) add(o.haze, glowM);
  else {
    const m = new Mesher(),
      us = span(S.uR(0.96), 5, 12);
    m.set(RED, 0.5, 0, 11);
    both(sx => {
      const s = m.p.length / 3;
      us.forEach((u, i) => {
        const [x, z] = S.out(u),
          [nx, nz] = S.nrm(u);
        for (const [o, v] of [
          [0.006, 1],
          [0.1, 0.0],
        ]) {
          const k = o * lerp(0.17, 1, nz * nz) + 0.003;
          m.vert(sx * (x + nx * k), 0.5625, z + nz * k, 0, 1, 0, 0.5, v);
        }
        if (i) {
          const a = s + i * 2 - 2;
          m.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
      });
    });
    m.set([1, 0.8, 0.5], 0.12, 0, 11);
    m.quad([-0.17, 0.335, 2.323], [0.17, 0.335, 2.323], [0.17, 0.5, 2.323], [-0.17, 0.5, 2.323]);
    add(m, glowM);
  }
  const seat = {
      cockpit: V3(0.36 * kx, 1.155 + dy, 0.27 + dz),
      hood: V3(...(o.hood || [0, 1.13, -0.74])),
      bumper: V3(...(o.bumper || [0, 0.5, -2.42])),
    },
    anchors = {
      cockpit: seat.cockpit.clone(),
      hood: seat.hood.clone(),
      bumper: seat.bumper.clone(),
      wheel: V3(...(o.wheelCam || [-1.27, 0.4, 2.02])),
    };
  let roll = 0,
    turn = 0,
    tail = 1;
  return {
    group,
    shade,
    anchors,
    parts: { S, body, skin, glowM, wheels, blurM },
    paints: HERO_PAINTS,
    mirror,
    plainMirrors: plain,
    cabin: { dy, dz, kx, dash, hood: o.inside?.hood },
    /** A second cabin beside the one built, hidden, for the coupe: casual mode keeps the first. Returns the switch between them */
    furnish(inside) {
      const mine = [add(heroCabin(S, ca, q, inside), trim), ...screens(inside)],
        own = steering(inside),
        sets = [
          { objs: [cabin, dash, radio, ...st.objs], hands: st.hands, dash, hood: o.inside?.hood },
          { objs: [...mine, ...own.objs], hands: own.hands, dash: mine[1], hood: inside.hood },
        ];
      return on => {
        for (const [i, set] of sets.entries()) for (const x of set.objs) x.visible = i === (on ? 1 : 0);
        const set = sets[on ? 1 : 0];
        arms.forEach((a, i) => (a.hand = set.hands[i]));
        this.cabin.dash = set.dash;
        this.cabin.hood = set.hood;
      };
    },
    length: o.length || 4.65,
    width: o.width || 1.69,
    setPaint(i) {
      skin.uniforms.uPaint.value.set(
        ...lin(HERO_PAINTS[i % HERO_PAINTS.length].lit || HERO_PAINTS[i % HERO_PAINTS.length].hex).map(v => v * (1 - 0.3 * v)),
      );
    },
    update({
      dt = 0,
      t = 0,
      speed = 0,
      kmh = speed * 3.6,
      rpm = 0,
      steer = 0,
      brake = 0,
      indicator = 0,
      lights = true,
      rain = 0,
      pitch = 0,
      roll: lean = 0,
      heave = 0,
      beam = 0,
      camp = false, // casual mode keeps its first windscreen
      cam,
      clock,
      freq,
    }) {
      const inside = cam === 'cockpit';
      lining.visible = !inside && !o.open;
      lifted.visible = inside && !o.open;
      if (tall !== (lifted.visible && camp)) {
        tall = !tall;
        [screen.geometry, spare.geometry] = [spare.geometry, screen.geometry];
      }
      const idle = lights ? Math.sin(t * 61) * 0.0006 * (1 - clamp(speed / 6, 0, 1)) : 0;
      body.rotation.set(pitch, 0, lean + idle);
      body.position.set(lean * 0.35, heave, 0);
      if (beam !== aimed) aim(beam);
      body.updateMatrix();
      for (const k in seat) anchors[k].copy(seat[k]).applyMatrix4(body.matrix);
      roll = (roll + (speed / R) * dt) % (2 * PI);
      for (const w of wheels) {
        w.spin.rotation.x = -roll * w.x;
        if (w.front) w.p.rotation.y = -steer * 0.42;
      }
      blurM.uniforms.uAlpha.value = clamp((speed - 5) / 14, 0, 1) * 0.62;
      turn = -steer * 1.15;
      wheel.rotation.z = turn;
      wheel.updateMatrix();
      for (const { a, hand } of arms) {
        hv.copy(hand).applyMatrix4(wheel.matrix).applyMatrix4(hub.matrix);
        const L = hv.distanceTo(a.position);
        a.quaternion.setFromUnitVectors(fwd, hv.sub(a.position).divideScalar(L));
        a.scale.set(1, 1, L);
      }
      const on = (t * 1.45) % 1 < 0.55,
        g = skin.uniforms.uGlow.value,
        L = lights ? 1 : 0;
      tail += (L + brake * 2 - tail) * (dt > 0.01 && dt < 0.02 && t === 5 ? 1 : 1 - Math.exp(-dt * 26));
      g[0] = L;
      g[1] = tail;
      g[2] = brake * 4;
      g[3] = indicator && on ? (skin.sided ? indicator : 1) : 0;
      glowM.uniforms.uGlow.value = g;
      trim.uniforms.uGlow.value = g;
      if (rain > 0.2 || sweep > 0.02) sweep = (sweep + dt / 1.25) % 1;
      const q = rain > 0.2 || sweep > 0.02 ? 0.5 - 0.5 * Math.cos(sweep * 2 * PI) : 0;
      screenM.uniforms.uSweep.value = sweep;
      wipers.forEach((w, i) => (w.rotation.z = 0.02 - q * (i ? 1.62 : 1.5)));
      gauges.draw({ t, kmh, rpm, indicator, on, lights, clock, freq });
    },
  };
}

// ---------- traffic ----------
/** Note where a traffic car's mirror needs its glass: middle of the back face, size, and where an arm meets the door */
const pane = (m, x, y, z, w, h, arm = null) => (m.panes ||= []).push([x, y, z, w, h, arm]);
/** Dark rim, reflecting glass and arm for each. They come last in the mesh, so that casual mode can leave them out */
function panes(m) {
  for (const [x, y, z, w, h, arm] of m.panes || []) {
    m.set('#0b0a0f', 0, 0.4);
    m.box(x, y - h * 0.46, z + 0.004, w * 0.94, h * 0.92, 0.012, 'f');
    if (arm) m.bar([x - Math.sign(x) * w * 0.3, y - h * 0.34, z - 0.045], arm, 0.03);
    m.set([0.36, 0.42, 0.54], 0, 1, 14);
    const a = w * 0.4,
      b = h * 0.38,
      q = z + 0.0135,
      s = Math.sign(x) * 0.006; // turned a little towards the driver
    m.quad([x - a, y - b, q + s], [x + a, y - b, q - s + 0.006], [x + a, y + b, q - s + 0.006], [x - a, y + b, q + s]);
  }
  return m;
}
/** Painted tiles for the traffic: cabins behind glass, lettering, the bus's passengers, the decorated truck's pictures */
function trafficArt(A) {
  const R = (g, x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    },
    head = (g, x, y, r, c, body = c) => {
      if (body) {
        g.fillStyle = body;
        g.beginPath();
        g.moveTo(x - r * 2, y + r * 4);
        g.quadraticCurveTo(x - r * 1.9, y + r * 1.3, x, y + r * 1.15);
        g.quadraticCurveTo(x + r * 1.9, y + r * 1.3, x + r * 2, y + r * 4);
        g.fill();
      }
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
  const screen = (tall = 30, bright = 0) =>
    A.draw(64, tall, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#232b44');
      q.addColorStop(1, '#0c0e18');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      if (bright) R(g, 0, 0, w, h, 'rgba(255,214,150,.5)');
      R(g, 0, h * 0.82, w, h, '#07070c');
      R(g, 14, h * 0.3, 9, h, '#0a0b12');
      R(g, 41, h * 0.3, 9, h, '#0a0b12');
      head(g, 46, h * 0.47, h * 0.125, '#a87a5c', '#39405a');
      R(g, 45, h * 0.64, 3, 4, '#c8c4bc');
      R(g, 38, h * 0.73, 16, 2, '#1c1c26');
      head(g, 46, h * 0.37, h * 0.115, '#17121a', 0);
      R(g, 28, h * 0.12, 9, 3, '#0a0a10');
    });
  const rear = lace =>
    A.draw(64, 30, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#1c2338');
      q.addColorStop(1, '#0b0d16');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      R(g, 8, 6, 48, 11, '#2c3a58');
      for (const x of [12, 40]) {
        R(g, x, 9, 11, h, lace ? '#d9d2c4' : '#0a0b12');
        if (lace) for (let i = 0; i < 5; i++) R(g, x + 1 + i * 2, 16, 1, 2, '#8a8276');
      }
      head(g, 45, 11, 4.4, '#0b0a10', 0);
      R(g, 0, h - 6, w, 6, lace ? '#cfc7b8' : '#0a0a10');
      if (lace) for (let i = 0; i < 16; i++) R(g, i * 4 + 1, h - 6, 2, 2, '#8a8276');
    });
  const flank = lace =>
    A.draw(64, 24, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#222b45');
      q.addColorStop(1, '#0c0e18');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (const x of [26, 48]) {
        R(g, x, 5, 6, h, lace ? '#d9d2c4' : '#090a11');
      }
      head(g, 20, 10, 4, '#96705a', '#39405a');
      head(g, 20.6, 8.4, 3.8, '#120d12', 0);
    });
  const flankR = lace => {
    const r = flank(lace);
    return r;
  };
  const txt = (s, o) => A.sign(s, o),
    blank = (fg, bg) => ({ fg, bg, frame: bg });
  const plate = (a, b, n, bg = '#e6ebe2', fg = '#0d4c2f') =>
    A.draw(50, 25, g => {
      R(g, 0, 0, 50, 25, bg);
      Atlas.text(g, a, 12, 0, fg, 8);
      Atlas.text(g, b, 1, 12, fg, 8);
      Atlas.text(g, n, 9, 8, fg, 16);
    });
  // night bus: panes with passengers under warm light
  const people = [
    ['#5a3a44', '#d8a27a'],
    ['#33506a', '#c8906c'],
    ['#74523a', '#d6a684'],
    ['#3c4438', '#b98262'],
    ['#7a2f3c', '#e0ac88'],
  ];
  const pane = seed =>
    A.draw(44, 36, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#fff0c8');
      q.addColorStop(0.35, '#ffdc9a');
      q.addColorStop(1, '#c98a4c');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      R(g, 0, 0, w, 3, '#fffbe8');
      R(g, 0, 7, w, 1, '#8a5a38');
      for (const x of [8, 22, 36]) {
        R(g, x, 8, 1, 4, '#8a5a38');
        R(g, x - 1, 12, 3, 3, '#6a3f2a');
      }
      const r = rng(seed * 77 + 5);
      for (const x of [11, 32]) {
        R(g, x - 7, 22, 14, h, '#2f5a4c');
        R(g, x - 5, 19, 10, 4, '#e8e0cc');
        if (r() < 0.72) {
          const p = people[(r() * 5) | 0];
          head(g, x + r() * 3 - 1, 17 + r() * 2, 4.3, p[0]);
          g.fillStyle = p[1];
          g.fillRect(x - 3, 17, 4, 5);
          head(g, x, 15.5, 4.2, '#1c1114', 0);
        }
      }
      if (seed % 3 === 1) {
        head(g, 22, 13, 4, '#1c1114');
        R(g, 17, 18, 10, h, '#3d3a4c');
        R(g, 26, 9, 2, 12, '#c8906c');
      }
    });
  const blind = red =>
    A.draw(96, 20, g => {
      R(g, 0, 0, 96, 20, red ? '#c22018' : '#f4f1e4');
      R(g, 2, 2, 92, 16, '#f7f4e8');
      R(g, 4, 3, 20, 14, '#1f7a4c');
      Atlas.text(g, '夜12', 4, 5, '#ffffff', 9);
      Atlas.text(g, '渋谷駅', 34, 2, '#14101a', 16);
    });
  // decorated truck
  const petals = (g, w, h, n, seed) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w,
        y = r() * h;
      R(g, x, y, 2, 1, '#ffc2d2');
      R(g, x + 1, y + 1, 1, 1, '#ff8fb0');
    }
  };
  const wave = A.draw(300, 128, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    [
      [0, '#140a3c'],
      [0.45, '#4a1766'],
      [0.75, '#c2346e'],
      [1, '#ff8a4a'],
    ].forEach(a => q.addColorStop(...a));
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const disc = (x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    for (const [r, c] of [
      [44, 'rgba(255,220,140,.16)'],
      [38, 'rgba(255,220,140,.3)'],
      [31, '#ffe9a8'],
      [27, '#ffd873'],
    ])
      disc(206, 46, r, c);
    for (let i = 0; i < 5; i++) {
      R(g, 120 + i * 11, 30 + i * 9, 150 - i * 6, 2, i % 2 ? '#ff9ab0' : '#ffd8a0');
    }
    const crest = (base, amp, len, ph, c, foam) => {
      const y = x => base - amp * Math.pow(Math.abs(Math.sin(x / len + ph)), 1.6);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 2) g.lineTo(x, y(x));
      g.lineTo(w, h);
      g.fill();
      g.strokeStyle = foam;
      g.lineWidth = 2;
      g.beginPath();
      for (let x = 0; x <= w; x += 2) g.lineTo(x, y(x));
      g.stroke();
      for (let x = 0; x < w; x += 5) {
        const a = y(x);
        if (a < base - amp * 0.55) {
          R(g, x, a - 3, 3, 3, foam);
          R(g, x + 2, a + 5, 2, 2, foam);
        }
      }
    };
    crest(108, 30, 30, 0.4, '#1b3f8f', '#a8dcff');
    crest(118, 34, 41, 1.7, '#14306f', '#d8f2ff');
    // the big curling wave on the left
    g.fillStyle = '#1a56b0';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, 40);
    g.bezierCurveTo(26, 6, 78, 2, 104, 34);
    g.bezierCurveTo(86, 26, 66, 34, 66, 58);
    g.bezierCurveTo(68, 88, 104, 104, 150, 118);
    g.lineTo(150, h);
    g.fill();
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = k % 2 ? '#7cc4f4' : '#0f3a86';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(2 + k * 9, h);
      g.bezierCurveTo(4 + k * 9, 60, 26 + k * 7, 26 + k * 5, 62 + k * 3, 20 + k * 4);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    const r = rng(4);
    for (let i = 0; i < 70; i++) {
      const t = i / 70,
        a = -2.9 + t * 3.1,
        x = 58 + Math.cos(a) * 52 + r() * 6,
        y = 40 + Math.sin(a) * 34 + r() * 7;
      R(g, x, y, 3 + r() * 3, 3, r() < 0.7 ? '#ffffff' : '#bfe6ff');
    }
    for (let i = 0; i < 26; i++) R(g, 96 + r() * 26, 34 + r() * 30, 2, 2, '#ffffff');
    // leaping carp
    g.save();
    g.translate(178, 78);
    g.rotate(-0.62);
    const E = (x, y, a, b, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.fill();
    };
    g.fillStyle = '#ff5a34';
    g.beginPath();
    g.moveTo(-40, 0);
    g.lineTo(-66, -20);
    g.lineTo(-58, 0);
    g.lineTo(-66, 19);
    g.fill();
    g.fillStyle = '#ffd0a8';
    g.beginPath();
    g.moveTo(6, 12);
    g.lineTo(-6, 30);
    g.lineTo(20, 16);
    g.fill();
    g.beginPath();
    g.moveTo(-16, -14);
    g.lineTo(2, -28);
    g.lineTo(18, -14);
    g.fill();
    E(0, 0, 46, 16, '#fff4e6');
    E(-20, -5, 17, 10, '#f0381f');
    E(10, -6, 14, 9, '#f0381f');
    E(34, -4, 9, 8, '#f0381f');
    g.fillStyle = '#e0b89c';
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.fillRect(-32 + i * 6 + (j % 2) * 3, -4 + j * 5, 3, 1);
    E(37, -2, 2.6, 2.6, '#14080c');
    R(g, 42, 5, 8, 2, '#ffd0a8');
    g.restore();
    petals(g, w, h, 60, 9);
    g.strokeStyle = '#ffd873';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  const fuji = A.draw(116, 116, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    [
      [0, '#1a0c4a'],
      [0.5, '#8a2470'],
      [1, '#ff9a4a'],
    ].forEach(a => q.addColorStop(...a));
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff3a2c';
    g.beginPath();
    g.arc(80, 36, 20, 0, 7);
    g.fill();
    g.fillStyle = '#23408f';
    g.beginPath();
    g.moveTo(-10, 100);
    g.quadraticCurveTo(34, 78, 46, 34);
    g.lineTo(64, 34);
    g.quadraticCurveTo(78, 80, 126, 100);
    g.fill();
    g.fillStyle = '#f4f8ff';
    g.beginPath();
    g.moveTo(46, 34);
    g.lineTo(64, 34);
    g.lineTo(72, 57);
    g.lineTo(65, 51);
    g.lineTo(60, 60);
    g.lineTo(54, 50);
    g.lineTo(47, 60);
    g.lineTo(43, 52);
    g.lineTo(37, 58);
    g.fill();
    R(g, 0, 98, w, 18, '#14306f');
    for (let i = 0; i < 24; i++) R(g, (i * 23) % w, 100 + ((i * 7) % 14), 9, 1, i % 2 ? '#6ab4f0' : '#ffb080');
    const crane = (x, y, s) => {
      g.save();
      g.translate(x, y);
      g.scale(s, 1);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(-3, 0);
      g.quadraticCurveTo(-14, -18, -28, -15);
      g.quadraticCurveTo(-16, -8, -4, 6);
      g.fill();
      g.beginPath();
      g.moveTo(2, 0);
      g.quadraticCurveTo(8, -20, 22, -23);
      g.quadraticCurveTo(15, -8, 6, 5);
      g.fill();
      g.beginPath();
      g.ellipse(0, 3, 9, 4, 0.1, 0, 7);
      g.fill();
      R(g, 8, 1, 11, 2, '#ffffff');
      R(g, 18, -1, 4, 3, '#1a1020');
      R(g, 18, -2, 3, 1, '#ff3a2c');
      R(g, -28, -15, 6, 2, '#1a1020');
      R(g, 18, -23, 5, 2, '#1a1020');
      R(g, -20, 5, 12, 1, '#1a1020');
      g.restore();
    };
    crane(36, 82, 1);
    crane(80, 68, -0.8);
    petals(g, w, h, 26, 3);
    g.strokeStyle = '#ffd873';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  const andon = A.draw(144, 36, (g, w, h) => {
    R(g, 0, 0, w, h, '#ffcf5a');
    R(g, 2, 2, w - 4, h - 4, '#3a0a5a');
    Atlas.text(g, '夜桜丸', 24, 1, '#ffe9a0', 32);
    for (const [x, y] of [
      [4, 2],
      [4, 16],
      [122, 2],
      [122, 16],
    ]) {
      R(g, x + 6, y + 2, 4, 12, '#ff7aa8');
      R(g, x + 2, y + 6, 12, 4, '#ff7aa8');
      R(g, x + 6, y + 6, 4, 4, '#ffe9a0');
    }
  });
  const tofu = A.draw(112, 54, g => {
      Atlas.text(g, '豆 腐', 16, 1, '#1b2f6b', 32);
      Atlas.text(g, '月島 三日月堂', 3, 36, '#1b2f6b', 16);
    }),
    tofuBack = A.draw(66, 34, g => Atlas.text(g, '豆腐', 1, 0, '#1b2f6b', 32));
  return {
    screen: screen(),
    vanScreen: screen(36),
    rear: rear(0),
    rearLace: rear(1),
    flank: flank(0),
    flankLace: flankR(1),
    panes: [1, 2, 3, 4, 5].map(pane),
    blind: blind(0),
    blindRed: blind(1),
    wave,
    fuji,
    andon,
    tofu,
    tofuBack,
    vacant: txt('空車', { fg: '#ff4a2e', bg: '#1a0505', frame: '#4a1410', size: 16, pad: 3 }),
    yokaze: A.draw(66, 18, g => Atlas.text(g, '夜風交通', 1, 1, '#ffffff', 16)),
    fare: A.draw(66, 18, g => Atlas.text(g, '夜風交通', 1, 1, '#ffffff', 16)),
    lamp: A.draw(44, 18, (g, w, h) => {
      R(g, 0, 0, w, h, '#ffe9a8');
      Atlas.text(g, '夜風', 6, 1, '#a01020', 16);
    }),
    wish: txt('一路平安', { fg: '#fff2c0', bg: '#8a1426', frame: '#ffcf5a', size: 16, pad: 4 }),
    busno: A.draw(56, 18, g => Atlas.text(g, 'Y-1982', 3, 1, '#1d5a40', 16)),
    busco: A.draw(130, 18, g => {
      let x = 2;
      for (const c of '東京夜風バス') {
        Atlas.text(g, c, x, 1, '#1d5a40', 16);
        x += 21;
      }
    }),
    stopLamp: txt('とまります', { fg: '#ffd9a0', bg: '#5a1010', size: 8, pad: 2 }),
    plates: [
      plate('品川55', 'お', '88-08', '#1f6b45', '#f4f6ee'),
      plate('品川33', 'さ', '30-05'),
      plate('足立40', 'と', '10-28', '#e8c22c', '#16120c'),
      plate('青森11', 'い', '56-78', '#1f6b45', '#f4f6ee'),
      plate('多摩57', 'せ', '86-05'),
      plate('品川22', 'か', '19-83', '#1f6b45', '#f4f6ee'),
    ],
  };
}
const HI = [[1, 1, 1], 0, 0.8, 7],
  WHITE = '#ffffff',
  flipU = ([a, b, c, d]) => [c, b, a, d];
/** Textured panel lying on the skin. face 'l' | 'r' flank between z0 and z1, 'f' | 'b' nose or tail with a = half width */
function panel(m, S, face, a, b, y0, y1, o, rect, n = 2) {
  const [u0, v0, u1, v1] = rect.uv,
    side = face === 'l' || face === 'r';
  const P = side
      ? (t, y) => {
          const p = S.skin(S.uz(lerp(a, b, t)), y, o);
          return [face === 'r' ? p[0] : -p[0], p[1], p[2]];
        }
      : (t, y) => {
          const x = lerp(a, b, t),
            u = face === 'f' ? S.uF(Math.abs(x)) : S.uR(Math.abs(x)),
            p = S.skin(u, y, o);
          return [Math.sign(x) * p[0], p[1], p[2]];
        },
    back = face === 'r' || face === 'f';
  return patch(
    m,
    P,
    span(0, 1, n),
    y1 - y0 > 0.5 && n < 2 ? [y0, y1] : span(y0, y1, 4),
    face === 'r' ? [1, 0, 0] : face === 'l' ? [-1, 0, 0] : face === 'f' ? [0, 0, -1] : [0, 0, 1],
    { uv: (t, y) => [back ? lerp(u1, u0, t) : lerp(u0, u1, t), lerp(v0, v1, (y - y0) / (y1 - y0))] },
  );
}
/** Lamps in a row that light in turn */
function marquee(m, a, b, n, cols, s = 0.09, k = 4.5, step = 0.17, seed = 0) {
  for (let i = 0; i < n; i++) {
    const p = mix(a, b, n > 1 ? i / (n - 1) : 0.5);
    m.set(cols[i % cols.length], k, 0, 6, (seed + i * step) % 1);
    m.box(p[0], p[1] - s / 2, p[2], s, s, s, '');
  }
}
function wheelGeo(R, w, cap, dish = 0.02, seg = 16) {
  const m = new Mesher(),
    x = w / 2;
  m.set('#121116', 0, 0.2);
  lathe(
    m,
    [
      [R * 0.62, -x],
      [R * 0.96, -x],
      [R, -x * 0.7],
      [R, x * 0.7],
      [R * 0.95, x],
      [R * 0.64, x],
    ],
    seg,
    false,
  );
  m.set(...cap);
  lathe(
    m,
    [
      [R * 0.64, x],
      [R * 0.6, x + 0.006],
      [R * 0.5, x - dish],
      [R * 0.3, x - dish * 0.6],
      [R * 0.22, x + 0.012],
      [0, x + 0.02],
    ],
    seg,
  );
  m.set('#0c0b10', 0, 0.2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI;
    m.bar(
      [x - dish * 0.7, Math.cos(a) * R * 0.44, Math.sin(a) * R * 0.44],
      [x - dish * 0.5 + 0.006, Math.cos(a) * R * 0.44, Math.sin(a) * R * 0.44],
      R * 0.1,
    );
  }
  return m.build();
}
/** Bonnet, boot lid and scuttle of a three-box or hatch body */
Shell.prototype.decks = function (m, st, { bonnet = true, boot = true, n = 6 } = {}) {
  const S = this,
    g = S.g,
    eF = x => S.F.zE + S.F.bow * (x / S.F.xc) ** 2 + 0.108,
    eR = x => S.R.zE - S.R.bow * (x / S.R.xc) ** 2 - 0.104,
    wf = g.xb(g.zb[0]),
    wr = g.xb(g.zb[1]),
    scr = x => g.zb[0] - g.bowB * (1 - Math.min(1, Math.abs(x) / wf) ** 2),
    bak = x => g.zb[1] + g.bowBr * (1 - Math.min(1, Math.abs(x) / wr) ** 2),
    pl =
      (z0, z1, dy = 0) =>
      (a, b) => {
        let x = a * 0.72,
          z = lerp(z0(x), z1(x), b);
        x = a * S.xi(z);
        z = lerp(z0(x), z1(x), b);
        return [x, S.top(x, z) + dy, z];
      },
    A = span(-1, 1, n);
  m.set(...st);
  if (bonnet)
    patch(
      m,
      pl(eF, x => scr(x) - 0.06),
      A,
      span(0, 1, 4),
      [0, 1, 0],
    );
  if (boot)
    patch(
      m,
      pl(x => bak(x) - 0.04, eR),
      A,
      [0, 0.5, 1],
      [0, 1, 0],
    );
  m.set(RUB, 0, 0.2);
  patch(
    m,
    pl(
      x => scr(x) - 0.07,
      x => scr(x) + 0.05,
      -0.01,
    ),
    span(-1, 1, 4),
    [0, 1],
    [0, 1, 0],
  );
  both(sx => {
    m.set(...st);
    patch(
      m,
      (z, v) => {
        const x = lerp(S.xi(z) + 0.004, g.xb(z) - 0.03, v);
        return [sx * x, S.top(x, z), z];
      },
      span(g.zb[0] - 0.1, g.zb[1] + 0.06, 5),
      [0, 1],
      [0, 1, 0],
    );
  });
  m.set('#060509');
  if (bonnet)
    both(sx => {
      const P = span(S.ZF + 0.2, g.zb[0] - 0.1, 2).map(z => [sx * (S.xi(z) - 0.04), S.top(S.xi(z), z), z]);
      ribbon(m, P, [[0, 1, 0]], 0.013);
    });
  if (boot) {
    const P = span(-0.62, 0.62, 4).map(x => [x, S.top(x, bak(x) + 0.04), bak(x) + 0.04]);
    ribbon(m, P, [[0, 1, 0]], 0.013);
  }
  return m;
};
/** Roof, pillars and painted glass. pil = [end of front pillar, [middle pillars], start of rear pillar] */
Shell.prototype.greenhouse = function (
  m,
  st,
  A,
  { roof = st, pil = [0.05, [[0.48, 0.525]], 0.84], lace = false, trim = CHROME, screen = A.screen } = {},
) {
  const S = this,
    [p0, mids, p1] = pil,
    H = [0, 0.5, 1],
    ruv = r => (u, v) => [lerp(r.uv[0], r.uv[2], u), lerp(r.uv[1], r.uv[3], v)];
  m.set(...roof);
  patch(m, (a, b) => S.roof(a, b), [-1, -0.93, -0.6, 0, 0.6, 0.93, 1], span(0, 1, 4), [0, 1, 0]);
  m.set(...st);
  both(sx => {
    const F = (s, h) => {
      const p = S.side(s, h);
      return [sx * p[0], p[1], p[2]];
    };
    m.set(...st);
    patch(m, F, [0, p0], H, [sx, 0.3, 0]);
    patch(m, F, [p1, (p1 + 1) / 2, 1], H, [sx, 0.3, 0]);
    patch(m, (a, h) => S.screen(sx * a, h), [0.95, 1], H, [0, 1, -1]);
    patch(m, (a, h) => S.rear(sx * a, h), [0.93, 1], H, [0, 1, 1]);
    m.set(RUB, 0, 0.3);
    for (const [a, b] of mids) patch(m, F, [a, b], H, [sx, 0.3, 0]);
    let a = p0;
    for (const [b, c] of [...mids, [p1, 1]]) {
      const r = lace ? A.flankLace : A.flank,
        k0 = a,
        k1 = b,
        uv = (s, h) => [lerp(r.uv[0], r.uv[2], (s - p0) / (p1 - p0)), lerp(r.uv[1], r.uv[3], h)];
      m.set(WHITE, 0.18, 0.9, 1);
      patch(m, F, span(k0, k1, 2), H, [sx, 0.3, 0], { uv });
      a = c;
    }
    m.set(trim, 0, 0.9, 14);
    const e = (h, n) =>
      span(0, 1, n).map(s => {
        const p = S.side(s, h);
        return [sx * (p[0] + 0.006), p[1], p[2]];
      });
    m.tube(e(0.015, 5), 0.011, 4);
    m.tube(e(1, 5), 0.01, 4);
  });
  m.set(WHITE, 0.22, 0.9, 1);
  patch(m, (a, h) => S.screen(a, h), span(-0.95, 0.95, 4), H, [0, 1, -1], { uv: (a, h) => ruv(screen)((a + 0.95) / 1.9, h) });
  const q = lace ? A.rearLace : A.rear;
  patch(m, (a, h) => S.rear(a, h), span(-0.93, 0.93, 4), H, [0, 1, 1], { uv: (a, h) => ruv(q)((a + 0.93) / 1.86, h) });
  return m;
};
/** Everything a small car has: skins, arches, bumpers, shut lines, handles, lamps. Lamps are lists of [from, to, y0, y1, colour, power, mode] measured from the middle */
function smallCar(S, A, o) {
  const m = new Mesher(),
    hi = o.hi || HI,
    lo = o.lo || hi,
    bl = (a, b, n) => span(S.uR(b), S.uR(a), n),
    fl = (a, b, n) => span(S.uF(a), S.uF(b), n),
    zr = (a, b, n = 3) => span(S.uz(a), S.uz(b), n);
  S.drawSkin(m, lo, hi, { n: 0.42, rows: (q, cr, t) => [S.twoTone, cr - 0.02, cr + 0.02, t], ringRows: [0, 0.5, 1, 2] });
  S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.5, 7]);
  S.decks(m, hi, o.decks);
  S.greenhouse(m, hi, A, o.house);
  m.set('#08070b');
  m.box(0, S.sill - 0.01, 0, 1.1, 0.06, S.ZR - S.ZF - 0.3, '');
  m.box(0, 0.2, S.ZF + 0.6, 1.1, 0.4, 0.9, '');
  m.box(0, 0.2, S.ZR - 0.5, 1.1, 0.5, 0.7, '');
  const wrap = q => lerp(0.2, 1, q),
    B = o.bumper || {},
    by = B.y ?? 0.3,
    bh = B.h ?? 0.16,
    bd = B.d ?? 0.1;
  both(sx => {
    for (const us of [
      [S.uz(S.R.cz - (B.wrap ?? 0.32)), 3, 3.35, 3.7, 4, 5],
      [0, 1, 1.3, 1.65, 2, S.uz(S.F.cz + (B.wrap ?? 0.22))],
    ]) {
      m.set(...(B.st || [CHROME, 0, 0.95, 14]));
      S.sweep(
        m,
        sx,
        us,
        [
          [0, by - 0.01],
          [bd * 0.8, by],
          [bd, by + bh * 0.3],
          [bd, by + bh * 0.75],
          [bd * 0.75, by + bh],
          [0, by + bh],
        ],
        wrap,
      );
      m.set(RUB, 0, 0.4);
      S.sweep(
        m,
        sx,
        us,
        [
          [bd + 0.004, by + bh * 0.32],
          [bd + 0.012, by + bh * 0.4],
          [bd + 0.012, by + bh * 0.6],
          [bd + 0.004, by + bh * 0.68],
        ],
        wrap,
      );
    }
    if (o.strip) {
      m.set(...o.strip.st);
      S.band(m, sx, zr(S.axles[0] + S.arch + 0.03, S.axles[1] - S.arch - 0.03, 3), o.strip.y0, o.strip.y1, 0.012, {
        lid: false,
        caps: false,
      });
    }
    m.set('#060509');
    for (const z of o.cuts || [])
      S.line(
        m,
        sx,
        [
          [z, S.sill + 0.06],
          [z, 0.55],
          [z, S.Y(z) - S.lip],
        ],
        0.013,
      );
    for (const z of o.handles || []) {
      m.set(CHROME, 0, 0.9, 14);
      S.band(m, sx, zr(z, z + 0.15, 1), S.Y(z) - 0.15, S.Y(z) - 0.118, 0.016);
    }
    for (const [a, b, c, d, col, e, mode, off = 0.012] of o.tail) {
      m.set(col, e, 0.7, mode);
      S.band(m, sx, bl(a, b, 2), c, d, off, { caps: false });
    }
    for (const [a, b, c, d, col, e, mode, off = 0.012] of o.nose) {
      m.set(col, e, mode === 14 || mode === 0 ? 0.8 : 0.5, mode);
      S.band(m, sx, fl(a, b, 2), c, d, off, { caps: false });
    }
  });
  const P = A.plates[o.plate ?? 1],
    py = o.plateY || [by, by];
  m.set(WHITE, 0.75, 0.1, 1);
  m.sign(P, 0, py[1], S.ZR + (o.plateZ ?? bd + 0.016), 0.33);
  m.set(WHITE, 0.25, 0.1, 1);
  m.move(0, 0, S.ZF - bd - 0.016, PI)
    .sign(P, 0, py[0], 0, 0.33)
    .pop();
  if (o.mirrors === 'fender')
    both(sx => {
      const z = S.axles[0] + 0.12,
        x = S.W(z) - 0.1,
        y = S.top(x, z);
      m.set(CHROME, 0, 0.9, 14);
      m.bar([sx * x, y - 0.01, z], [sx * (x + 0.02), y + 0.13, z - 0.03], 0.016);
      pad(m, sx * (x + 0.03), y + 0.165, z - 0.03, 0.15, 0.085, 0.07, 0.03, 1);
      pane(m, sx * (x + 0.03), y + 0.165, z + 0.005, 0.15, 0.085);
    });
  else
    both(sx => {
      const z = S.g.zb[0] + 0.16,
        x = S.W(z);
      m.set(...(o.mirrorSt || hi));
      pad(m, sx * (x + 0.05), S.Y(z) + 0.08, z, 0.17, 0.11, 0.08, 0.03, 1);
      pane(m, sx * (x + 0.05), S.Y(z) + 0.08, z + 0.04, 0.17, 0.11, [sx * (x - 0.02), S.Y(z) - 0.01, z - 0.01]);
    });
  return m;
}
/** Light on the road and in the air for one vehicle: x = lamp spacing, y = lamp height */
function carGlow({ x, y, zf, zr, w = 1, beam: k = 0.05, tail = 0.12, extra }) {
  const m = new Mesher();
  for (const s of [-1, 1]) {
    m.set(LAMP, k, 1, 10);
    beam(m, [s * x, y, zf], [s * x * 1.6, 0.15, zf - 7], 0.09, 1.2, 9);
  }
  m.set(LAMP, 0.14, 0, 10);
  pool(m, 0, zf - 3.2, 1.7 * w, 2.9, 0.022, 16, zf - 1.7);
  m.set(RED, tail, 0, 11);
  pool(m, 0, zr + 1, 1.5 * w, 1.6, 0.022, 16, zr + 0.4);
  extra?.(m);
  return m;
}

export function createTraffic() {
  const atlas = new Atlas(1024),
    A = trafficArt(atlas),
    bodyM = carMaterial({ map: atlas.tex }, 1.7),
    wheelM = carMaterial({}, 1.7),
    glowM = glowMaterial({ own: true }),
    one = V3(1, 1, 1),
    im = new M4(),
    iq = new THREE.Quaternion(),
    ie = new THREE.Euler(),
    ip = V3(0, 0, 0);
  {
    // indicator light on the road, one side at a time
    const a = 'a*=uGlow[int(vF.z+.5)-10];';
    if (glowM.fragmentShader.includes(a))
      glowM.fragmentShader = glowM.fragmentShader.replace(a, `a*=vF.z>12.5?${SIDED}:uGlow[int(vF.z+.5)-10];`);
  }
  let flashers = 0;
  /** Amber lamps wrapped round both corners of one end of a shell, so that they read from ahead, behind and the side */
  const corners = (m, S, front, y, h = 0.09, off = 0.032) => {
    const E = front ? S.F : S.R,
      a = E.xc - 0.13,
      b = E.xc + E.len + 0.17,
      us = front ? span(S.uF(a), S.uF(b), 6) : span(S.uR(b), S.uR(a), 6);
    m.set(INDICATOR, 4.2, 0.7, 13);
    both(sx => S.band(m, sx, us, y, y + h, off));
  };
  /** A stop lamp up high, dark until the brakes are on */
  const stopLamp = (m, y, z, w = 0.34) => {
    m.set(RED, 2.6, 0.7, 12);
    m.box(0, y, z, w, 0.05, 0.05, '');
  };
  /** Road light of the indicators and the stop lamp, for one model */
  const extraGlow = (m, width, length) => {
    for (const sx of [-1, 1])
      for (const z of [-1, 1]) {
        m.set(INDICATOR, 0.5, 0, 13);
        pool(m, sx * (width / 2 + 0.2), z * (length / 2 - 0.05), 0.8, 0.95, 0.025, 12);
      }
    m.set(RED, 0.16, 0, 12);
    pool(m, 0, length / 2 + 0.9, 1.25, 1.3, 0.027, 14, length / 2 + 0.2);
  };
  /** def: {name, length, width, kmh, paints, body(): Mesher, glow(): Mesher, wheel: [radius, width, cap, dish], at: [[x, z], ...],
   *  lamps(m): indicators and stop lamps, drawn in the campaign only} */
  const kind = def => {
    let made = 0,
      shared;
    const build = () => {
      const m = def.body(),
        plain = m.i.length;
      panes(m);
      def.lamps?.(m); // the police and the black cars have their own
      const light = def.glow(),
        plainLight = light.i.length;
      if (def.lamps) extraGlow(light, def.width, def.length);
      return { bg: m.build(), plain, gg: light.build(), plainLight, wg: wheelGeo(...def.wheel), R: def.wheel[0] };
    };
    return {
      name: def.name,
      length: def.length,
      width: def.width,
      kmh: def.kmh,
      shell: def.shell, // the police cars': js/squad-dress.js hangs finer things on it
      /** Glass in the mirrors, indicator and stop lamps: in the campaign, not in casual mode. */
      campaign(on) {
        shared?.bg.setDrawRange(0, on ? Infinity : shared.plain);
        shared?.gg.setDrawRange(0, on ? Infinity : shared.plainLight);
      },
      make() {
        shared ||= build();
        const paint = def.paints[made++ % def.paints.length],
          tint = V3(...lin(paint).map(v => v * (1 - 0.25 * v))),
          glow = [1, 1, 0, 0],
          air = def.siren ? [1, 1, 0, 0] : glow, // light in the air and on the road has no left and right
          group = new THREE.Group(),
          car = new THREE.Group(),
          body = new THREE.Mesh(shared.bg, bodyM),
          beamM = new THREE.Mesh(shared.gg, glowM),
          wheels = new THREE.InstancedMesh(shared.wg, wheelM, def.at.length);
        const sway = { on: false, pitch: 0, roll: 0, heave: 0 }; // js/sway.js: how it moves on its springs, in the campaign
        const phase = flashers++ * 0.618; // each car flashes in its own time
        let roll = made,
          tail = 1,
          nod = 0;
        body.onBeforeRender = () => {
          bodyM.uniforms.uGlow.value = glow;
          bodyM.uniforms.uPaint.value = tint;
          bodyM.uniformsNeedUpdate = true;
        };
        beamM.onBeforeRender = () => {
          glowM.uniforms.uGlow.value = air;
          glowM.uniformsNeedUpdate = true;
        };
        beamM.renderOrder = 2;
        const sh = shadow(def.width, def.length);
        car.add(body);
        group.add(car, wheels, beamM, sh);
        group.userData.throws = true; // a shadow, in the player's headlamps (js/headshadow.js)
        wheels.frustumCulled = false;
        const turn = () => {
          def.at.forEach(([x, z], i) => {
            ie.set(x < 0 ? roll : -roll, x < 0 ? PI : 0, 0, 'YXZ');
            wheels.setMatrixAt(i, im.compose(ip.set(x, shared.R, z), iq.setFromEuler(ie), one));
          });
          wheels.instanceMatrix.needsUpdate = true;
        };
        turn();
        return {
          group,
          /** for js/squad-dress.js: what leans, the wheels, and how bright each kind of lamp is */
          fine: { car, wheels, glow, sway },
          /** indicator: -1 left, 1 right, 2 hazard lights. siren, flash, pitch, roll: the police (squad.js) */
          update({ dt = 0, speed = 0, brake = 0, t = 0, indicator = 0, siren = 0, flash = 1, pitch = 0, roll: lean = 0, heave = 0 }) {
            roll = (roll + (speed / shared.R) * dt) % (2 * PI);
            tail += (1 + brake * 2 - tail) * (1 - Math.exp(-dt * 20));
            nod += ((brake ? -0.012 : 0) - nod) * (1 - Math.exp(-dt * 6));
            glow[1] = tail;
            glow[2] = brake * 3.5;
            glow[3] = siren || (indicator && (t * BLINKS + phase) % 1 < 0.5 ? indicator : 0);
            if (def.siren) {
              air[0] = glow[0] = flash;
              air[1] = tail;
              air[3] = siren && 2 + Math.abs(siren);
            }
            car.rotation.z = lean + sway.roll;
            car.position.x = car.rotation.z * 0.35;
            car.rotation.x = (sway.on ? 0 : nod) + pitch + sway.pitch;
            car.position.y = Math.sin(t * 9 + made) * 0.003 * Math.min(1, speed / 8) + sway.heave + heave;
            turn();
          },
        };
      },
    };
  };
  let black; // the Yosame-kai's cars, built when a job wants them
  const lampY = [1, 0.8, 0.5],
    BLACKST = [RUB, 0, 0.4],
    hub = [CHROME, 0, 0.9, 14],
    STEEL = [[0.5, 0.5, 0.54], 0, 0.6];

  // 1. taxi: upright four-door with a lit andon, 空車 in the screen and fender mirrors
  const sedan = (o = {}) =>
    new Shell({
      ZF: -2.27,
      ZR: 2.27,
      rc: 0.1,
      bowF: 0.015,
      bowR: 0.015,
      leanF: 0.05,
      leanR: 0.05,
      twoTone: 0.6,
      flare: 0.012,
      arch: 0.345,
      axles: [-1.38, 1.3],
      sill: 0.19,
      W: [
        [-2.3, 0.8],
        [-1.2, 0.84],
        [1.2, 0.84],
        [2.3, 0.81],
      ],
      Y: [
        [-2.3, 0.82],
        [-0.9, 0.935],
        [1.4, 0.965],
        [2.3, 0.95],
      ],
      C: [
        [-2.3, 0.72],
        [2.3, 0.79],
      ],
      crown: () => 0.02,
      g: {
        zb: [-0.86, 1.45],
        zt: [-0.3, 0.98],
        xb: curve([
          [-0.86, 0.735],
          [0.3, 0.745],
          [1.45, 0.7],
        ]),
        xt: curve([
          [-0.3, 0.6],
          [0.3, 0.615],
          [0.98, 0.595],
        ]),
        yt: curve([
          [-0.3, 1.4],
          [0.3, 1.43],
          [0.98, 1.4],
        ]),
        crownF: 0.025,
        crownM: 0.05,
        crownR: 0.025,
        bowB: 0.07,
        bowT: 0.04,
        bowBr: 0.06,
        bowTr: 0.03,
        belly: 0.012,
      },
      ...o,
    });
  const four = { cuts: [-0.72, 0.28, 1.0], handles: [0.08, 0.9] },
    taxiS = sedan(),
    cream = [lin('#f1e6c8'), 0, 0.8];
  const taxi = kind({
    name: 'Taxi',
    length: 4.7,
    width: 1.69,
    kmh: [42, 62],
    paints: ['#e8641c', '#1f8a4c', '#f0b21a'],
    wheel: [0.31, 0.17, hub, 0.012],
    at: [
      [-0.74, -1.38],
      [0.74, -1.38],
      [-0.74, 1.3],
      [0.74, 1.3],
    ],
    lamps(m) {
      corners(m, taxiS, true, 0.68);
      corners(m, taxiS, false, 0.805);
      stopLamp(m, 0.955, 2.2);
    },
    body() {
      const S = taxiS,
        m = smallCar(S, A, {
          ...four,
          lo: cream,
          plate: 0,
          mirrors: 'fender',
          bumper: { h: 0.13, y: 0.33 },
          house: { pil: [0.05, [[0.44, 0.475]], 0.86] },
          strip: { st: BLACKST, y0: 0.585, y1: 0.612 },
          tail: [
            [0.3, 0.7, 0.6, 0.78, [0.08, 0.004, 0.004], 0.3, 11, 0.008],
            [0.32, 0.47, 0.62, 0.76, RED, 1.2, 11],
            [0.33, 0.46, 0.64, 0.74, [1, 0.1, 0.05], 2.2, 11, 0.014],
            [0.485, 0.59, 0.62, 0.76, AMBER.map(v => v * 0.5), 3, 13],
            [0.605, 0.69, 0.62, 0.76, [0.24, 0.23, 0.25], 0.03, 0],
            [0.7, 0.88, 0.6, 0.78, RED, 0.8, 11],
            [0, 0.29, 0.62, 0.74, [0.05, 0.045, 0.05], 0, 0, 0.006],
            [0, 0.9, 0.785, 0.797, CHROME, 0, 14, 0.016],
            [0, 0.9, 0.585, 0.597, CHROME, 0, 14, 0.016],
          ],
          nose: [
            [0, 0.33, 0.52, 0.7, [0.02, 0.02, 0.025], 0, 0, 0.004],
            ...[0.545, 0.58, 0.615, 0.65].map(y => [0, 0.33, y, y + 0.014, CHROME, 0, 14, 0.012]),
            [0.34, 0.74, 0.52, 0.7, CHROME, 0, 14, 0.008],
            [0.36, 0.53, 0.54, 0.68, LAMP, 1.2, 10, 0.014],
            [0.55, 0.72, 0.54, 0.68, LAMP, 5.5, 10, 0.014],
            [0.75, 0.9, 0.54, 0.68, AMBER.map(v => v * 0.6), 1.4, 10, 0.012],
          ],
        });
      // andon on the roof, 空車 lamp behind the screen, livery
      m.set(CHROME, 0, 0.9, 14);
      m.box(0, 1.472, 0.2, 0.3, 0.02, 0.14, '');
      m.set([1, 0.72, 0.3], 1.5);
      pad(m, 0, 1.55, 0.2, 0.4, 0.14, 0.16, 0.06, 2);
      m.set(WHITE, 1.9, 0, 1);
      m.sign(A.lamp, 0, 1.495, 0.2815, 0.28, 0.115);
      m.move(0, 0, 0.1185, PI).sign(A.lamp, 0, 1.495, 0, 0.28, 0.115).pop();
      {
        const p = S.screen(-0.52, 0.16),
          q = S.rear(-0.5, 0.2);
        m.move(p[0], p[1] - 0.02, p[2] - 0.03, PI, 0.5);
        m.set(WHITE, 3.2, 0, 1);
        m.sign(A.vacant, 0, 0, 0, 0.3);
        m.pop();
        m.set([1, 0.12, 0.04], 1.6);
        m.box(q[0], q[1], q[2] + 0.012, 0.16, 0.05, 0.01, '');
      }
      m.set(WHITE, 0.12, 0.3, 1);
      for (const f of ['l', 'r']) panel(m, S, f, -0.4, 0.4, 0.625, 0.84, 0.014, A.yokaze);
      m.set(WHITE, 0.1, 0.3, 1);
      panel(m, S, 'b', -0.24, 0.24, 0.8, 0.9, 0.012, A.fare);
      m.set(RUB, 0, 0.4);
      m.bar([-0.62, 0.96, 1.9], [-0.63, 1.6, 2.1], 0.012);
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.62,
        y: 0.61,
        zf: -2.3,
        zr: 2.3,
        extra: m => {
          m.set([1, 0.7, 0.3], 0.5, 0, 11);
          pool(m, 0, 0.2, 0.5, 0.4, 1.485, 12);
        },
      }),
  });

  // 2. black executive saloon with chrome and lace seat covers
  const execS = sedan({
    ZF: -2.38,
    ZR: 2.36,
    twoTone: 0.4,
    W: [
      [-2.4, 0.81],
      [-1.2, 0.85],
      [1.2, 0.85],
      [2.4, 0.82],
    ],
    axles: [-1.45, 1.34],
  });
  const exec = kind({
    name: 'Saloon',
    length: 4.95,
    width: 1.72,
    kmh: [50, 72],
    paints: ['#0c0d12', '#1b1420', '#0d1420'],
    wheel: [0.315, 0.18, hub, 0.02],
    at: [
      [-0.75, -1.45],
      [0.75, -1.45],
      [-0.75, 1.34],
      [0.75, 1.34],
    ],
    lamps(m) {
      corners(m, execS, true, 0.69);
      corners(m, execS, false, 0.815);
      stopLamp(m, 0.955, 2.29);
    },
    body() {
      const S = execS,
        m = smallCar(S, A, {
          cuts: [-0.72, 0.3, 1.02],
          handles: [0.1, 0.92],
          plate: 1,
          mirrors: 'fender',
          bumper: { h: 0.17, y: 0.3, d: 0.12 },
          house: { pil: [0.05, [[0.46, 0.49]], 0.86], lace: true },
          strip: { st: [CHROME, 0, 0.9, 14], y0: 0.4, y1: 0.43 },
          plateY: [0.31, 0.6],
          plateZ: 0.03,
          tail: [
            [0.2, 0.92, 0.59, 0.8, [0.05, 0.003, 0.003], 0.2, 11, 0.008],
            [0.22, 0.9, 0.6, 0.69, RED, 0.95, 11],
            [0.24, 0.88, 0.615, 0.675, [1, 0.09, 0.05], 1.7, 11, 0.015],
            [0.22, 0.9, 0.705, 0.745, AMBER.map(v => v * 0.5), 3, 13],
            [0.22, 0.9, 0.755, 0.79, RED, 0.6, 11],
            [0, 0.93, 0.805, 0.82, CHROME, 0, 14, 0.018],
            [0.2, 0.93, 0.575, 0.59, CHROME, 0, 14, 0.018],
            [0.193, 0.205, 0.58, 0.81, CHROME, 0, 14, 0.018],
          ],
          nose: [
            [0, 0.34, 0.5, 0.77, CHROME, 0, 14, 0.03],
            [0, 0.31, 0.52, 0.745, [0.015, 0.015, 0.02], 0, 0, 0.034],
            ...[0, 0.06, 0.12, 0.18, 0.24, 0.3].map(x => [x, x + 0.014, 0.52, 0.745, CHROME, 0, 14, 0.04]),
            [0.36, 0.78, 0.54, 0.71, CHROME, 0, 14, 0.008],
            [0.38, 0.56, 0.56, 0.69, LAMP, 1.4, 10, 0.014],
            [0.58, 0.76, 0.56, 0.69, LAMP, 5.5, 10, 0.014],
            [0.79, 0.93, 0.56, 0.69, AMBER.map(v => v * 0.6), 1.4, 10, 0.012],
          ],
        });
      both(sx => {
        m.set(CHROME, 0, 0.95, 14);
        S.band(m, sx, span(S.uz(-1.05), S.uz(0.95), 3), 0.775, 0.787, 0.01, { lid: false, caps: false });
      });
      m.set(CHROME, 0, 0.95, 14);
      m.box(0, 0.83, -2.27, 0.02, 0.08, 0.04, '');
      m.bar([-0.6, 0.96, 1.95], [-0.62, 1.5, 2.12], 0.012);
      return m;
    },
    glow: () => carGlow({ x: 0.66, y: 0.62, zf: -2.42, zr: 2.4 }),
  });

  // 3. the tofu maker's kei van
  const vanS = new Shell({
    ZF: -1.58,
    ZR: 1.58,
    rc: 0.13,
    roll: 0.07,
    lip: 0.07,
    bowF: 0.04,
    bowR: 0.01,
    leanF: 0.2,
    leanR: 0.035,
    sideLean: 0.085,
    underLean: 0.01,
    twoTone: 0.52,
    flare: 0.008,
    arch: 0.29,
    axles: [-0.95, 0.98],
    hub: 0.265,
    sill: 0.19,
    W: [
      [-1.6, 0.69],
      [0, 0.7],
      [1.6, 0.695],
    ],
    Y: () => 1.8,
    C: () => 0.98,
    crown: () => 0.035,
  });
  const van = kind({
    name: 'Kei van',
    length: 3.2,
    width: 1.42,
    kmh: [38, 55],
    paints: ['#efe9da', '#cfe0e6', '#e9dcb4'],
    wheel: [0.265, 0.145, STEEL, 0.02],
    at: [
      [-0.62, -0.95],
      [0.62, -0.95],
      [-0.62, 0.98],
      [0.62, 0.98],
    ],
    lamps(m) {
      corners(m, vanS, true, 0.85, 0.11);
      corners(m, vanS, false, 0.88, 0.12);
      stopLamp(m, 1.66, 1.585);
    },
    body() {
      const S = vanS,
        m = new Mesher();
      S.drawSkin(m, [lin('#2a3f78'), 0, 0.6], HI, {
        n: 0.42,
        rows: (q, cr, t) => [S.twoTone, cr - 0.02, cr + 0.02, t],
        ringRows: [0, 0.5, 1, 2],
      });
      S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.4, 7], 0.05, 0.48);
      m.set(...HI);
      patch(
        m,
        (a, b) => {
          const x = a * 0.6,
            z = lerp(-1.58 + 0.4, 1.58 - 0.14, b);
          return [x, S.top(x, z), z];
        },
        span(-1, 1, 4),
        span(0, 1, 3),
        [0, 1, 0],
      );
      m.set('#08070b');
      m.box(0, 0.18, 0, 0.96, 0.08, 2.9, '');
      m.box(0, 0.2, -0.95, 0.96, 0.4, 0.8, '');
      m.box(0, 0.2, 0.98, 0.96, 0.4, 0.8, '');
      m.set(RUB, 0, 0.5);
      panel(m, S, 'f', -0.66, 0.66, 1.02, 1.64, 0.004, A.vanScreen, 6);
      m.set(WHITE, 0.24, 0.9, 1);
      panel(m, S, 'f', -0.62, 0.62, 1.05, 1.61, 0.009, A.vanScreen, 6);
      m.set(RUB, 0, 0.5);
      panel(m, S, 'b', -0.56, 0.56, 1.1, 1.58, 0.004, A.rear);
      m.set(WHITE, 0.22, 0.9, 1);
      panel(m, S, 'b', -0.53, 0.53, 1.13, 1.55, 0.008, A.rear);
      for (const f of ['l', 'r']) {
        for (const [a, b] of [[-1.12, -0.42]]) {
          m.set(RUB, 0, 0.5);
          panel(m, S, f, a - 0.03, b + 0.03, 1.04, 1.6, 0.004, A.flank, 1);
          m.set(WHITE, 0.2, 0.9, 1);
          panel(m, S, f, a, b, 1.07, 1.57, 0.008, A.flank, 1);
        }
        m.set(WHITE, 0.16, 0.2, 1);
        panel(m, S, f, -0.26, 1.26, 0.74, 1.5, 0.012, A.tofu, 4);
        const sx = f === 'r' ? 1 : -1;
        m.set('#060509');
        for (const z of [-1.2, -0.32, 1.3])
          S.line(
            m,
            sx,
            [
              [z, 0.26],
              [z, 1],
              [z, 1.7],
            ],
            0.013,
          );
        m.set('#4a4550', 0, 0.4);
        S.band(m, sx, span(S.uz(-0.3), S.uz(1.4), 1), 0.955, 0.975, 0.01);
        m.set(RUB, 0, 0.4);
        S.band(m, sx, span(S.uz(-0.28), S.uz(-0.14), 1), 0.84, 0.87, 0.016);
      }
      m.set(WHITE, 0.14, 0.2, 1);
      panel(m, S, 'b', -0.32, 0.32, 0.72, 1.05, 0.012, A.tofuBack, 2);
      both(sx => {
        const uR = (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
          uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n);
        m.set(RED, 1.1, 0.6, 11);
        S.band(m, sx, uR(0.5, 0.66), 0.62, 0.78, 0.014);
        m.set([1, 0.1, 0.05], 2.2, 0.6, 11);
        S.band(m, sx, uR(0.53, 0.63, 1), 0.65, 0.75, 0.02);
        m.set(
          AMBER.map(v => v * 0.5),
          3,
          0.6,
          13,
        );
        S.band(m, sx, uR(0.5, 0.66), 0.79, 0.86, 0.014);
        m.set([0.24, 0.23, 0.25], 0.03, 0.6);
        S.band(m, sx, uR(0.5, 0.66), 0.55, 0.61, 0.014);
        m.set(CHROME, 0, 0.9, 14);
        S.band(m, sx, uF(0.38, 0.64, 3), 0.6, 0.82, 0.014);
        m.set(LAMP, 1.5, 0.5, 10);
        S.band(m, sx, uF(0.41, 0.61, 3), 0.625, 0.795, 0.02);
        m.set(LAMP, 6, 0.5, 10);
        S.band(m, sx, uF(0.45, 0.57, 1), 0.655, 0.765, 0.026);
        m.set(
          AMBER.map(v => v * 0.6),
          1.4,
          0.6,
          10,
        );
        S.band(m, sx, uF(0.4, 0.62, 2), 0.53, 0.58, 0.02);
        m.set('#2a2733', 0, 0.4);
        for (const us of [span(5, 3, 4).reverse(), span(0, 2, 5)])
          S.sweep(
            m,
            sx,
            us,
            [
              [0, 0.3],
              [0.06, 0.31],
              [0.075, 0.36],
              [0.07, 0.45],
              [0, 0.47],
            ],
            q => lerp(0.3, 1, q),
          );
        m.set(RUB, 0, 0.4);
        pad(m, sx * 0.8, 1.18, -1.36, 0.1, 0.2, 0.05, 0.02, 1);
        pane(m, sx * 0.8, 1.18, -1.335, 0.1, 0.2);
        m.bar([sx * 0.69, 1.12, -1.28], [sx * 0.79, 1.16, -1.35], 0.02);
      });
      m.set(...HI);
      for (const z of [-0.9, 0.2, 1.2]) m.box(0, 1.84, z, 1.1, 0.03, 0.05, '');
      m.set(CHROME, 0, 0.8, 14);
      for (const x of [-0.5, 0.5]) m.box(x, 1.87, 0.15, 0.04, 0.035, 2.3, '');
      m.set('#5a3a28');
      m.box(0.05, 1.905, 0.3, 0.8, 0.12, 1.1);
      m.set('#8a6a48');
      for (const z of [-0.1, 0.3, 0.7]) m.box(0.05, 1.94, z, 0.84, 0.1, 0.06);
      m.set(WHITE, 0.7, 0.1, 1);
      m.sign(A.plates[2], 0, 0.34, 1.665, 0.3);
      m.set(WHITE, 0.25, 0.1, 1);
      m.move(0, 0, -1.665, PI).sign(A.plates[2], 0, 0.34, 0, 0.3).pop();
      return m;
    },
    glow: () => carGlow({ x: 0.5, y: 0.7, zf: -1.62, zr: 1.62, w: 0.85 }),
  });

  // 4. dekotora: chrome, painted sides and marker lamps that chase
  const cabS = new Shell({
    ZF: -4.05,
    ZR: -2.32,
    rc: 0.16,
    roll: 0.1,
    lip: 0.1,
    bowF: 0.05,
    bowR: 0,
    leanF: 0.07,
    leanR: 0,
    sideLean: 0.05,
    underLean: 0.01,
    twoTone: 0.95,
    flare: 0.01,
    arch: 0.56,
    axles: [-3.05],
    hub: 0.48,
    sill: 0.42,
    W: () => 1.12,
    Y: () => 2.55,
    C: () => 1.3,
    crown: () => 0.03,
  });
  const GEM = [
    [1, 0.1, 0.06],
    [1, 0.5, 0.04],
    [1, 0.85, 0.1],
    [0.1, 1, 0.25],
    [0.08, 0.6, 1],
    [0.75, 0.15, 1],
  ].map(c => c.map(v => v * 0.9));
  const deko = kind({
    name: 'Decorated truck',
    length: 8.6,
    width: 2.42,
    kmh: [42, 58],
    paints: ['#7a1430', '#123a8a'],
    wheel: [0.48, 0.3, hub, 0.06, 18],
    at: [
      [-0.95, -3.05],
      [0.95, -3.05],
      [-0.95, 2.35],
      [0.95, 2.35],
    ],
    lamps(m) {
      // big ones: they have to be seen among all the marker lamps
      m.set(INDICATOR, 6, 0.7, 13);
      for (const s of [-1, 1]) {
        m.box(s * 1.09, 0.6, -4.49, 0.26, 0.24, 0.07, '');
        m.box(s * 1.16, 1.08, 4.17, 0.24, 0.42, 0.12, '');
        m.box(s * 1.1, 0.66, 4.28, 0.24, 0.18, 0.04, '');
      }
      m.set(RED, 2.8, 0.7, 12);
      for (const s of [-1, 1]) m.box(s * 1.1, 0.48, 4.28, 0.2, 0.14, 0.04, '');
      stopLamp(m, 3.23, 4.13, 0.7);
    },
    body() {
      const S = cabS,
        m = new Mesher(),
        chrome = () => m.set(CHROME, 0, 0.95, 14),
        uR = (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
        uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n);
      S.drawSkin(m, HI, HI, { n: 0.4, rows: (q, cr, t) => [S.twoTone, 1.7, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [[0.4, 0.4, 0.4], 0, 0.4, 7], 0.06, 0.75);
      m.set(...HI);
      m.quad([-1, 2.57, -2.4], [1, 2.57, -2.4], [1, 2.57, -3.8], [-1, 2.57, -3.8]);
      m.set('#0b0a10');
      m.box(0, 0.45, -0.2, 0.9, 0.4, 7.6, '');
      m.box(0, 0.5, 2.35, 1.4, 0.4, 1.3, '');
      m.set(RUB, 0, 0.5);
      panel(m, S, 'f', -1.04, 1.04, 1.5, 2.3, 0.006, A.screen, 6);
      m.set(WHITE, 0.5, 0.9, 1);
      panel(m, S, 'f', -1, 1, 1.54, 2.26, 0.012, A.screen, 6);
      for (const f of ['l', 'r']) {
        m.set(RUB, 0, 0.5);
        panel(m, S, f, -3.78, -2.72, 1.42, 2.28, 0.006, A.flank, 1);
        m.set(WHITE, 0.4, 0.9, 1);
        panel(m, S, f, -3.74, -2.76, 1.46, 2.24, 0.012, A.flank, 1);
      }
      // box with painted walls in chrome frames
      const x = 1.19,
        z0 = -2.12,
        z1 = 4.12,
        y0 = 1.02,
        y1 = 3.2;
      m.set('#1a1030', 0, 0.3);
      m.box(0, y0, (z0 + z1) / 2, x * 2, y1 - y0, z1 - z0, 'd');
      m.set(WHITE, 0.62, 0.25, 1);
      const uv = A.wave.uv,
        fv = A.fuji.uv;
      m.quad(
        [x + 0.012, y0 + 0.12, z1 - 0.14],
        [x + 0.012, y0 + 0.12, z0 + 0.14],
        [x + 0.012, y1 - 0.12, z0 + 0.14],
        [x + 0.012, y1 - 0.12, z1 - 0.14],
        uv,
      );
      m.quad(
        [-x - 0.012, y0 + 0.12, z0 + 0.14],
        [-x - 0.012, y0 + 0.12, z1 - 0.14],
        [-x - 0.012, y1 - 0.12, z1 - 0.14],
        [-x - 0.012, y1 - 0.12, z0 + 0.14],
        uv,
      );
      m.quad(
        [-x + 0.1, y0 + 0.12, z1 + 0.012],
        [x - 0.1, y0 + 0.12, z1 + 0.012],
        [x - 0.1, y1 - 0.12, z1 + 0.012],
        [-x + 0.1, y1 - 0.12, z1 + 0.012],
        fv,
      );
      chrome();
      for (const s of [-1, 1]) {
        for (const y of [y0 + 0.04, y1 - 0.04]) {
          m.bar([s * x, y, z0], [s * x, y, z1], 0.09);
        }
        for (const z of [z0 + 0.04, z1 - 0.04]) m.bar([s * x, y0, z], [s * x, y1, z], 0.1);
        m.box(s * 0.03, y0 + 0.1, z1 + 0.02, 0.03, 1.95, 0.03, '');
        m.box(s * 0.25, 1.7, z1 + 0.03, 0.04, 0.5, 0.05, '');
      }
      m.bar([-x, y0 + 0.04, z1], [x, y0 + 0.04, z1], 0.1);
      m.bar([-x, y1 - 0.04, z1], [x, y1 - 0.04, z1], 0.1);
      // chrome skirts, rear step, front bumper in tiers
      for (const s of [-1, 1]) {
        chrome();
        m.box(s * 1.13, 0.52, -0.15, 0.06, 0.36, 3.2, '');
        m.box(s * 1.13, 0.52, 3.55, 0.06, 0.36, 0.95, '');
        for (let i = 0; i < 9; i++) m.box(s * 1.165, 0.56, -1.6 + i * 0.36, 0.02, 0.28, 0.05, '');
        m.set('#0b0a10', 0, 0.3);
        m.box(s * 0.95, 0.1, 2.98, 0.5, 0.5, 0.03, '');
        chrome();
        m.box(s * 0.95, 0.16, 3.0, 0.34, 0.1, 0.012, '');
      }
      chrome();
      m.box(0, 0.5, 4.2, 2.3, 0.34, 0.16, '');
      m.box(0, 0.36, 4.12, 2.0, 0.1, 0.2, '');
      pad(m, 0, 0.62, -4.28, 2.46, 0.5, 0.42, 0.08, 1);
      pad(m, 0, 0.34, -4.2, 2.2, 0.16, 0.3, 0.05, 1);
      m.box(0, 0.98, -4.12, 1.7, 0.34, 0.06, '');
      m.set('#0b0a10');
      for (let i = 0; i < 5; i++) m.box(0, 1.01 + i * 0.06, -4.155, 1.5, 0.028, 0.02, '');
      for (const s of [-1, 1]) {
        m.set(LAMP, 1.6, 0.5, 10);
        m.box(s * 0.88, 0.52, -4.5, 0.42, 0.2, 0.02, '');
        m.set(LAMP, 6.5, 0.5, 10);
        m.box(s * 0.96, 0.55, -4.515, 0.16, 0.14, 0.02, '');
        m.box(s * 0.75, 0.55, -4.515, 0.12, 0.14, 0.02, '');
        m.set([1, 0.6, 0.08], 3, 0.5, 10);
        m.box(s * 0.4, 0.4, -4.37, 0.2, 0.08, 0.04, '');
      }
      // visor, andon and mirrors
      chrome();
      m.move(0, 2.42, -4.16, 0, 0.45);
      m.box(0, 0, 0, 2.3, 0.05, 0.46, '');
      m.pop();
      m.box(0, 2.6, -3.3, 1.9, 0.1, 1.3, '');
      m.box(0, 2.7, -3.55, 1.72, 0.42, 0.5, '');
      m.set(WHITE, 1.7, 0, 1);
      m.move(0, 0, -3.812, PI).sign(A.andon, 0, 2.735, 0, 1.6, 0.35).pop();
      for (const s of [-1, 1]) {
        chrome();
        m.bar([s * 1.1, 2.1, -3.85], [s * 1.36, 2.0, -4.1], 0.03);
        m.box(s * 1.36, 1.5, -4.1, 0.16, 0.5, 0.06, '');
        pane(m, s * 1.36, 1.75, -4.07, 0.16, 0.5);
        m.cyl(s * 0.8, 2.6, -2.5, 0.07, 0.06, 0.9, 8);
      }
      m.set(WHITE, 1.2, 0.1, 1);
      m.sign(A.wish, 0, 0.545, 4.285, 0.95);
      m.set(WHITE, 0.6, 0.1, 1);
      m.sign(A.plates[3], 0.72, 0.56, 4.285, 0.36);
      m.move(0, 0, -4.5, PI).sign(A.plates[3], 0, 0.5, 0, 0.36).pop();
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          chrome();
          m.move(s * (0.66 + i * 0.19), 0.43, 4.27).push(new M4().makeRotationY(-PI / 2));
          lathe(
            m,
            [
              [0.092, 0],
              [0.092, 0.03],
              [0.075, 0.034],
            ],
            12,
          );
          m.set(i === 2 ? AMBER : RED, i === 2 ? 2.5 : 1.8, 0.4, i === 2 ? 13 : 11);
          lathe(
            m,
            [
              [0.075, 0.034],
              [0.0, 0.045],
            ],
            12,
          );
          m.pop().pop();
        }
      // marker lamps
      const zz = [z0 + 0.15, z1 - 0.15];
      for (const s of [-1, 1]) {
        marquee(m, [s * 1.215, y0 - 0.07, zz[0]], [s * 1.215, y0 - 0.07, zz[1]], 17, GEM, 0.1, 4.6, 0.19);
        marquee(m, [s * 1.22, y1 + 0.02, zz[0]], [s * 1.22, y1 + 0.02, zz[1]], 13, [GEM[1], GEM[2]], 0.085, 4.2, 0.25);
        marquee(m, [s * 1.18, 0.46, -1.6], [s * 1.18, 0.46, 1.3], 8, [GEM[4], GEM[3]], 0.085, 4.2, 0.25, 0.3);
        marquee(m, [s * 1.215, y0 + 0.2, z1 + 0.03], [s * 1.215, y1 - 0.15, z1 + 0.03], 8, GEM, 0.09, 4.4, 0.19, 0.2);
        marquee(m, [s * 1.2, 1.0, -4.05], [s * 1.18, 2.3, -4.0], 6, [GEM[1]], 0.08, 4, 0.25);
      }
      marquee(m, [-1.05, y1 + 0.06, z1], [1.05, y1 + 0.06, z1], 9, [GEM[0], GEM[2]], 0.1, 4.6, 0.22);
      marquee(m, [-1.05, 0.93, z1 + 0.1], [1.05, 0.93, z1 + 0.1], 9, [GEM[4], GEM[5], GEM[4], GEM[3]], 0.09, 4.4, 0.22, 0.4);
      marquee(m, [-1.08, 2.36, -4.42], [1.08, 2.36, -4.42], 11, [GEM[2], GEM[1]], 0.09, 4.8, 0.2);
      marquee(m, [-0.9, 3.18, -3.6], [0.9, 3.18, -3.6], 9, GEM, 0.1, 4.8, 0.19);
      marquee(m, [-1.1, 0.9, -4.44], [1.1, 0.9, -4.44], 11, [GEM[5], GEM[4], GEM[3]], 0.085, 4.4, 0.21);
      marquee(m, [-1, 0.3, -4.36], [1, 0.3, -4.36], 7, [GEM[0], GEM[1]], 0.08, 4.2, 0.25);
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.88,
        y: 0.62,
        zf: -4.5,
        zr: 4.3,
        w: 1.3,
        extra: m => {
          for (const s of [-1, 1]) {
            const c = [
              [1, 0.25, 0.1],
              [0.2, 0.5, 1],
              [1, 0.6, 0.1],
              [0.6, 0.15, 1],
            ];
            c.forEach((q, i) => {
              m.set(q, 0.16, 0);
              pool(m, s * 1.75, -1.6 + i * 1.7, 1.15, 1.3, 0.024, 12);
            });
          }
          m.set([0.9, 0.3, 1], 0.12, 0);
          pool(m, 0, 5.4, 1.8, 1.5, 0.026, 14, 4.6);
        },
      }),
  });

  // 5. fastback coupe
  const hatS = new Shell({
    ZF: -2.0,
    ZR: 2.0,
    rc: 0.11,
    bowF: 0.03,
    bowR: 0.015,
    leanF: 0.1,
    leanR: 0.1,
    twoTone: 0.5,
    flare: 0.02,
    arch: 0.335,
    axles: [-1.25, 1.15],
    hub: 0.3,
    sill: 0.17,
    W: [
      [-2, 0.775],
      [-1.2, 0.815],
      [1.1, 0.82],
      [2, 0.79],
    ],
    Y: [
      [-2, 0.66],
      [-0.85, 0.86],
      [0.3, 0.875],
      [1.5, 0.9],
      [2, 0.885],
    ],
    C: [
      [-2, 0.57],
      [2, 0.74],
    ],
    crown: () => 0.025,
    g: {
      zb: [-0.78, 1.72],
      zt: [-0.14, 0.62],
      xb: curve([
        [-0.78, 0.7],
        [0.3, 0.71],
        [1.72, 0.64],
      ]),
      xt: curve([
        [-0.14, 0.56],
        [0.3, 0.565],
        [0.62, 0.55],
      ]),
      yt: curve([
        [-0.14, 1.245],
        [0.2, 1.265],
        [0.62, 1.245],
      ]),
      crownF: 0.025,
      crownM: 0.045,
      crownR: 0.025,
      bowB: 0.08,
      bowT: 0.04,
      bowBr: 0.05,
      bowTr: 0.04,
      belly: 0.014,
    },
  });
  const hatch = kind({
    name: 'Coupe',
    length: 4.2,
    width: 1.64,
    kmh: [52, 78],
    paints: ['#c8202a', '#f2ede2', '#e8b81c', '#2a5fb0'],
    wheel: [0.3, 0.19, [[0.62, 0.62, 0.66], 0, 0.9, 14], 0.05],
    at: [
      [-0.71, -1.25],
      [0.71, -1.25],
      [-0.71, 1.15],
      [0.71, 1.15],
    ],
    lamps(m) {
      corners(m, hatS, true, 0.52);
      corners(m, hatS, false, 0.755);
      stopLamp(m, 0.9, 1.95);
    },
    body() {
      const S = hatS,
        black = [lin('#17151c'), 0, 0.7],
        m = smallCar(S, A, {
          cuts: [-0.62, 0.5],
          handles: [0.3],
          lo: black,
          plate: 4,
          bumper: { st: black, h: 0.22, y: 0.25, d: 0.1, wrap: 0.3 },
          house: { pil: [0.05, [[0.47, 0.505]], 0.8] },
          plateY: [0.32, 0.34],
          strip: { st: BLACKST, y0: 0.47, y1: 0.515 },
          mirrorSt: black,
          tail: [
            [0, 0.9, 0.57, 0.76, [0.03, 0.004, 0.006], 0, 0, 0.008],
            [0.3, 0.7, 0.585, 0.745, RED, 0.8, 11],
            ...[0.32, 0.415, 0.51, 0.605].map(x => [x, x + 0.075, 0.6, 0.73, [1, 0.09, 0.05], 1.9, 11, 0.016]),
            [0.71, 0.89, 0.585, 0.66, RED, 0.8, 11],
            [0.71, 0.89, 0.67, 0.745, AMBER.map(v => v * 0.5), 3, 13],
            [0.2, 0.29, 0.6, 0.73, [0.24, 0.23, 0.25], 0.03, 0],
            [0, 0.9, 0.765, 0.776, [0.8, 0.1, 0.08], 0, 0, 0.014],
          ],
          nose: [
            [0, 0.78, 0.5, 0.615, [0.02, 0.02, 0.025], 0, 0, 0.006],
            [0.32, 0.7, 0.51, 0.61, LAMP, 1.6, 10, 0.012],
            [0.5, 0.69, 0.52, 0.6, LAMP, 5.5, 10, 0.016],
            [0.715, 0.86, 0.51, 0.61, AMBER.map(v => v * 0.6), 1.4, 10, 0.012],
            [0.3, 0.5, 0.3, 0.36, [1, 0.62, 0.12], 2.6, 10, 0.112],
          ],
        });
      m.set(...black);
      {
        const Q = [
            [0, 0],
            [0.075, 0.12],
            [0.08, 0.17],
            [0, 0.165],
          ],
          g = (a, v) => {
            const i = Math.min(2, Math.floor(v)),
              q = mix(Q[i], Q[i + 1], v - i);
            return [a * 0.64, 0.925 + q[0] - 0.02 * a * a, 1.78 + q[1] - 0.03 * a * a];
          };
        patch(m, g, span(-1, 1, 6), [0, 1, 1.99], [0, 1, -0.4]);
        patch(m, g, span(-1, 1, 6), [2.01, 3], [0, 0, 1]);
      }
      m.set(CHROME, 0, 0.9, 14);
      m.move(0.45, 0.22, 1.95, -PI / 2);
      lathe(
        m,
        [
          [0.035, 0],
          [0.036, 0.17],
          [0.026, 0.172],
        ],
        10,
      );
      m.pop();
      return m;
    },
    glow: () => carGlow({ x: 0.6, y: 0.56, zf: -2.05, zr: 2.05 }),
  });

  // 6. the last bus to Shibuya
  const busS = new Shell({
    ZF: -5.15,
    ZR: 5.15,
    rc: 0.2,
    roll: 0.16,
    lip: 0.16,
    bowF: 0.06,
    bowR: 0.03,
    leanF: 0.035,
    leanR: 0.02,
    sideLean: 0.02,
    underLean: 0.01,
    twoTone: 1.05,
    flare: 0,
    arch: 0.56,
    axles: [-3.0, 2.35],
    hub: 0.48,
    sill: 0.36,
    W: () => 1.23,
    Y: () => 2.95,
    C: () => 1.22,
    crown: () => 0.05,
  });
  const bus = kind({
    name: 'City bus',
    length: 10.6,
    width: 2.5,
    kmh: [38, 52],
    paints: ['#f0e6c4'],
    wheel: [0.48, 0.27, STEEL, 0.06, 18],
    at: [
      [-1.05, -3.0],
      [1.05, -3.0],
      [-1.05, 2.35],
      [1.05, 2.35],
    ],
    lamps(m) {
      corners(m, busS, true, 1.02, 0.15);
      corners(m, busS, false, 1.14, 0.16, 0.045);
    },
    body() {
      const S = busS,
        m = new Mesher(),
        green = [lin('#1d6a48'), 0, 0.7],
        uR = (a, b, n = 2) => span(S.uR(b), S.uR(a), n),
        uF = (a, b, n = 2) => span(S.uF(a), S.uF(b), n),
        chrome = () => m.set(CHROME, 0, 0.95, 14);
      S.drawSkin(m, green, HI, { n: 0.4, rows: (q, cr, t) => [S.twoTone, 1.4, t], ringRows: [0, 0.5, 1, 2] });
      S.drawArches(m, [lin('#123f2c'), 0, 0.4], 0.06, 0.85);
      m.set(...HI);
      m.quad([-1.02, 2.97, 4.95], [1.02, 2.97, 4.95], [1.02, 2.97, -4.9], [-1.02, 2.97, -4.9]);
      m.set(...green);
      m.quad([-0.5, 3.004, 4.7], [0.5, 3.004, 4.7], [0.5, 3.004, -4.7], [-0.5, 3.004, -4.7]);
      for (const z of [-2, 2.2]) pad(m, 0, 3.05, z, 1.1, 0.14, 1.3, 0.05, 1);
      m.set('#0b0a10');
      m.box(0, 0.34, 0, 1.6, 0.1, 10, '');
      m.box(0, 0.4, -3, 1.6, 0.6, 1.3, '');
      m.box(0, 0.4, 2.35, 1.6, 0.6, 1.3, '');
      // lit panes down both sides; the doors are on the left
      both(sx => {
        const f = sx > 0 ? 'r' : 'l';
        m.set('#1a1c1a', 0, 0.5);
        S.band(m, sx, span(S.uz(-4.75), S.uz(4.8), 4), 1.48, 2.42, 0.006, { lid: false });
        for (let i = 0; i < 8; i++) {
          const a = -4.65 + i * 1.18,
            door = sx < 0 && (i === 0 || i === 4);
          if (sx > 0 && i === 0) {
            m.set(WHITE, 0.5, 0.8, 1);
            panel(m, S, f, a, a + 1.08, 1.53, 2.37, 0.012, A.flank, 1);
            continue;
          }
          m.set(WHITE, 0.95, 0.5, 1);
          panel(m, S, f, a, a + 1.08, door ? 1.35 : 1.53, 2.37, 0.012, A.panes[(i * 3 + (sx > 0 ? 1 : 0)) % 5], 1);
          if (door) {
            m.set([1, 0.62, 0.3], 0.22);
            S.band(m, sx, span(S.uz(a), S.uz(a + 1.08), 1), 0.6, 1.3, 0.012, { lid: false });
            m.set('#23463a', 0, 0.5);
            for (const z of [a + 0.5]) S.band(m, sx, span(S.uz(z), S.uz(z + 0.06), 1), 0.5, 2.4, 0.02, { lid: false });
          } else {
            m.set('#1a1c1a', 0, 0.5);
            S.band(m, sx, span(S.uz(a), S.uz(a + 1.08), 1), 2.06, 2.09, 0.018, { lid: false });
          }
        }
        m.set(...green);
        S.band(m, sx, span(S.uz(-4.9), S.uz(4.95), 4), 2.52, 2.6, 0.008, { lid: false });
        m.set(WHITE, 0.1, 0.2, 1);
        panel(m, S, f, -0.95, 1.05, 1.13, 1.42, 0.014, A.busco, 2);
        chrome();
        S.band(m, sx, span(S.uz(-2.3), S.uz(1.7), 1), 0.93, 0.965, 0.02);
        m.set(WHITE, 1.5, 0, 1);
        if (sx < 0) panel(m, S, f, -3.35, -2.45, 2.44, 2.63, 0.02, A.blindRed, 1);
      });
      // front: big screens, blind, four lamps
      m.set('#101214', 0, 0.6);
      panel(m, S, 'f', -1.16, 1.16, 1.32, 2.78, 0.008, A.screen, 6);
      m.set(WHITE, 0.9, 0.8, 1);
      panel(m, S, 'f', -1.1, 1.1, 1.38, 2.36, 0.014, A.screen, 6);
      m.set('#101214', 0, 0.6);
      S.band(m, 1, uF(0, 0.03, 1), 1.38, 2.36, 0.02, { lid: false });
      S.band(m, -1, uF(0, 0.03, 1), 1.38, 2.36, 0.02, { lid: false });
      m.set(WHITE, 1.7, 0, 1);
      panel(m, S, 'f', -0.72, 0.72, 2.43, 2.73, 0.016, A.blindRed, 2);
      m.set(WHITE, 0.25, 0.2, 1);
      panel(m, S, 'f', -0.42, 0.42, 1.08, 1.29, 0.012, A.busno, 1);
      // back: window, blind, lamp clusters, grille
      m.set('#101214', 0, 0.6);
      panel(m, S, 'b', -0.95, 0.95, 1.6, 2.4, 0.008, A.panes[0], 2);
      m.set(WHITE, 1.2, 0.5, 1);
      panel(m, S, 'b', -0.9, -0.02, 1.65, 2.35, 0.014, A.panes[1], 1);
      panel(m, S, 'b', 0.02, 0.9, 1.65, 2.35, 0.014, A.panes[3], 1);
      m.set(WHITE, 1.6, 0, 1);
      panel(m, S, 'b', -0.6, 0.6, 2.46, 2.71, 0.014, A.blindRed, 1);
      m.set(WHITE, 1, 0, 1);
      panel(m, S, 'b', 0.45, 0.95, 1.42, 1.56, 0.014, A.stopLamp, 1);
      m.set('#0f3a28', 0, 0.3);
      for (let i = 0; i < 6; i++)
        (S.band(m, 1, uR(0, 0.5, 1), 0.62 + i * 0.07, 0.65 + i * 0.07, 0.012),
          S.band(m, -1, uR(0, 0.5, 1), 0.62 + i * 0.07, 0.65 + i * 0.07, 0.012));
      both(sx => {
        for (const [a, b, c, d, col, e, mode] of [
          [0.78, 0.98, 1.12, 1.3, AMBER.map(v => v * 0.5), 3, 13],
          [0.78, 0.98, 0.92, 1.1, RED, 1.9, 11],
          [0.78, 0.98, 0.72, 0.9, RED, 2, 12],
          [1.02, 1.1, 2.5, 2.62, RED, 1.6, 11],
        ]) {
          m.set(CHROME, 0, 0.9, 14);
          S.band(m, sx, uR(a - 0.015, b + 0.015, 1), c - 0.012, d + 0.012, 0.014);
          m.set(
            col.map(v => v * 0.5 + 0.01),
            e * 0.6,
            0.6,
            mode,
          );
          S.band(m, sx, uR(a, b, 1), c, d, 0.02);
          m.set([col[0], col[1] + 0.05, col[2] + 0.03], e, 0.6, mode);
          S.band(m, sx, uR(a + 0.03, b - 0.03, 1), c + 0.035, d - 0.035, 0.026, { lid: false });
        }
        for (const [a, b, e] of [
          [0.52, 0.72, 2],
          [0.76, 0.98, 6],
        ]) {
          chrome();
          S.band(m, sx, uF(a - 0.02, b + 0.02, 1), 0.74, 0.98, 0.016);
          m.set(LAMP, e * 0.4, 0.5, 10);
          S.band(m, sx, uF(a, b, 1), 0.76, 0.96, 0.022);
          m.set(LAMP, e, 0.5, 10);
          S.band(m, sx, uF(a + 0.04, b - 0.04, 1), 0.8, 0.92, 0.028, { lid: false });
        }
        m.set(
          AMBER.map(v => v * 0.6),
          1.6,
          0.5,
          10,
        );
        S.band(m, sx, uF(1.02, 1.2, 2), 0.8, 0.92, 0.02);
        m.set([1, 0.5, 0.1], 2.2);
        for (const x of [0.5, 0.95]) m.box(sx * x, 2.99, -4.95, 0.14, 0.05, 0.08, '');
        chrome();
        m.bar([sx * 1.18, 2.5, -5.0], [sx * 1.42, 2.3, -5.3], 0.035);
        m.set(RUB, 0, 0.4);
        pad(m, sx * 1.43, 2.08, -5.3, 0.2, 0.42, 0.08, 0.03, 1);
        pane(m, sx * 1.43, 2.08, -5.26, 0.2, 0.42);
        for (const us of [span(5, 3, 5).reverse(), span(0, 2, 6)]) {
          m.set(lin('#e6dcc0'), 0, 0.6);
          S.sweep(
            m,
            sx,
            us,
            [
              [0, 0.36],
              [0.1, 0.37],
              [0.12, 0.44],
              [0.11, 0.6],
              [0, 0.63],
            ],
            q => lerp(0.25, 1, q),
          );
        }
      });
      m.set(WHITE, 0.6, 0.1, 1);
      m.sign(A.plates[5], 0, 0.41, 5.285, 0.4);
      m.move(0, 0, -5.285, PI).sign(A.plates[5], 0, 0.41, 0, 0.4).pop();
      return m;
    },
    glow: () =>
      carGlow({
        x: 0.87,
        y: 0.86,
        zf: -5.2,
        zr: 5.2,
        w: 1.3,
        extra: m => {
          m.set([1, 0.72, 0.38], 0.11, 0);
          for (const s of [-1, 1]) for (const z of [-3, 0, 3]) pool(m, s * 2.1, z, 1.3, 2, 0.024, 12);
        },
      }),
  });
  const all = [taxi, exec, van, deko, hatch, bus];
  /** The police cars, only built for the campaign */
  all.squad = () =>
    (all.police ||= squad({
      ...{ kind, sedan, Shell, smallCar, carGlow, pool, pad, panel, both, span, curve },
      ...{ A, atlas, Atlas, LAMP, CHROME, WHITE, AMBER, RUB, Mesher, blob, limb },
    }));
  /** The campaign's own models (js/haulers.js), built when asked for the first time */
  all.night = () =>
    (all.haulers ||= haulers({
      ...{ kind, Shell, carGlow, pool, pad, blob, limb, panel, both, span, lathe, patch, corners, stopLamp, pane },
      ...{ A, atlas, Atlas, Mesher, LAMP, CHROME, WHITE, AMBER, RUB, RED, INDICATOR, HI },
    }));
  all.black = () =>
    (black ||= blackCars({ kind, smallCar, sedan, carGlow, A, atlas, span, both, pad, pool, CHROME, RUB, LAMP, RED, AMBER }));
  return all;
}

// ---------- shared with the campaign cars in fleet.js ----------
export {
  Shell,
  setCoarse,
  patch,
  both,
  ribbon,
  lathe,
  panel,
  pad,
  blob,
  limb,
  curve,
  span,
  cross,
  norm,
  LAMP,
  RED,
  AMBER,
  heroShell,
  heroBody,
  heroWheel,
  Gauges,
  newArt,
  carMaterial,
  carGlass,
  shadow,
  roadLight,
};
