// The bodies of the three cars nobody sells (js/myths.js): their shells, what makes each itself, and the extreme modifications,
// every one of which can be seen. Hung on the same machinery as the seven (js/fleet.js). Car space as in cars.js: metres, origin on
// the ground under the middle, -z forward, +x right.
// Cost: the body is one mesh like any other car's. What a modification changes is a second one, merged, kept by car, build and mix.
import { THREE, Mesher, Atlas, clamp, lerp } from './kit.js';
import { patch, both, lathe, pad, span, norm, setCoarse, LAMP, RED, AMBER } from './cars.js';
import { showWear } from './wear.js';
import { MYTH, MOD_IDS } from './myths.js';
const PI = Math.PI;

// ---------- finishes: [colour, glow, gloss, mode] ----------
const PAINT = [[1, 1, 1], 0, 0.85, 7],
  DIM = [[0.3, 0.29, 0.31], 0, 0.7, 7],
  BLACK = [[0.012, 0.011, 0.014], 0, 0.6, 0],
  MATT = [[0.006, 0.006, 0.008], 0, 0.15, 0],
  CARBON = [[0.026, 0.028, 0.036], 0.05, 0.9, 0],
  CHROME = [[0.6, 0.62, 0.68], 0.06, 1, 14],
  STEEL = [[0.2, 0.2, 0.23], 0.05, 0.9, 14],
  GOLD = [[0.78, 0.5, 0.14], 0.16, 0.9, 14],
  LACQUER = [[0.5, 0.012, 0.012], 0.22, 0.9, 0],
  IVORY = [[0.72, 0.62, 0.42], 0.12, 0.8, 0],
  SMOKE = [[0.012, 0.006, 0.01], 0, 0.95, 0],
  EMBER = [[1, 0.17, 0.02], 2.2, 0.3, 0],
  COAL = [[1, 0.42, 0.08], 3.4, 0.3, 0],
  MOON = [[0.42, 0.72, 1], 2.3, 0.3, 0],
  FROST = [[0.8, 0.92, 1], 3.2, 0.3, 0];

// ---------- shapes ----------
const sub = (a, b) => a.map((v, i) => v - b[i]),
  X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let far = false; // a rival, seen from outside: fewer sides
/** A tapering tube through points, as horns, tusks and pipes are: radius(t) with t 0 to 1 along it. cap closes the end */
function horn(m, pts, radius, { seg = 10, cap = true, steps = 0 } = {}) {
  if (far) seg = Math.max(5, seg >> 1);
  const n = steps || pts.length - 1,
    at = t => {
      // a smooth line through the points
      const v = clamp(t, 0, 1) * (pts.length - 1),
        i = Math.min(pts.length - 2, Math.floor(v)),
        f = v - i,
        p = j => pts[clamp(j, 0, pts.length - 1)];
      return [0, 1, 2].map(k => {
        const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
      });
    },
    rings = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      c = at(t),
      d = norm(sub(at(t + 0.02), at(t - 0.02))),
      e = norm(X(d, Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])),
      f = X(d, e),
      r = radius(t);
    rings.push(
      Array.from({ length: seg }, (_, k) => {
        const a = (k / seg) * 2 * PI;
        return c.map((v, j) => v + r * (Math.cos(a) * e[j] + Math.sin(a) * f[j]));
      }),
    );
  }
  m.surface(rings, true);
  if (cap) {
    const r = rings[n],
      c = at(1);
    for (let k = 0; k < seg; k++) m.tri(c, r[k], r[(k + 1) % seg]);
  }
  return m;
}
/** A flat upright plate: its outline as [z, y] in order, at x (or x(y)), t thick. Outlines may not cross their own middle */
function plate(m, line, x, t = 0.012) {
  const at = typeof x === 'function' ? x : () => x,
    c = [0, 1].map(i => line.reduce((a, p) => a + p[i], 0) / line.length),
    P = (p, s) => [at(p[1]) + (s * t) / 2, p[1], p[0]];
  let area = 0;
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length];
    area += p[0] * q[1] - q[0] * p[1];
  });
  const L = area > 0 ? [...line].reverse() : line;
  L.forEach((p, i) => {
    const q = L[(i + 1) % L.length];
    m.tri(P(c, 1), P(p, 1), P(q, 1));
    m.tri(P(c, -1), P(q, -1), P(p, -1));
    m.quad(P(p, 1), P(p, -1), P(q, -1), P(q, 1));
  });
  return m;
}
/** A wing: half span w, chord ch at the middle and ce at the tips, tilted. sweep: how far the tips lie back. rise: how high the tips stand */
function blade(m, { x = 0, y, z, w, ch, ce = ch, tilt = 0.14, t = 0.026, sweep = 0, rise = 0, n = 10 }) {
  const P = [
      [0, 0],
      [0.05, 0.7],
      [0.3, 1],
      [0.75, 0.5],
      [1, 0],
    ],
    f = sg => (a, v) => {
      const j = Math.min(3, Math.floor(v)),
        s = v - j,
        q = lerp(P[j][0], P[j + 1][0], s),
        th = lerp(P[j][1], P[j + 1][1], s) * t,
        c = lerp(ch, ce, a * a);
      return [x + a * w, y + sg * th * (sg < 0 ? 0.5 : 1) + q * tilt * c + rise * a * a, z + (q - 0.5) * c + sweep * a * a];
    };
  patch(m, f(1), span(-1, 1, n), [0, 1, 2, 3, 4], [0, 1, 0], { full: true });
  patch(m, f(-1), span(-1, 1, n), [0, 1, 2, 3, 4], [0, -1, 0], { full: true });
  return m;
}
/** A flat sheet from a leading line to a trailing line, both [[x, y, z], ...] of the same length, th thick */
function sheet(m, A, B, th = 0.014) {
  const f = d => (i, v) => {
    const k = Math.min(A.length - 2, Math.floor(i)),
      s = i - k,
      p = j => lerp(lerp(A[k][j], A[k + 1][j], s), lerp(B[k][j], B[k + 1][j], s), v);
    return [p(0), p(1) + d, p(2)];
  };
  const I = A.map((_, i) => i);
  patch(m, f(0), I, [0, 1], [0, 1, 0], { full: true });
  patch(m, f(-th), I, [0, 1], [0, -1, 0], { full: true });
  return m;
}
/** The edge of such a sheet, as a rounded strip in the finish that is set */
const rimOf = (m, A, r = 0.009) => m.tube(A, r, far ? 4 : 6);
/** A ring standing upright and facing back, middle (0, y, z) */
function hoop(m, y, z, R, r, { seg = 30, from = 0, to = 2 * PI } = {}) {
  const n = far ? 16 : seg;
  horn(
    m,
    span(from, to, n).map(a => [Math.sin(a) * R, y + Math.cos(a) * R, z]),
    () => r,
    { seg: 8, cap: false },
  );
}
const mirrored = pts => pts.map(([x, y, z]) => [-x, y, z]);
/** The same horn on both sides */
const horns = (m, pts, r, o) => {
  horn(m, pts, r, o);
  horn(m, mirrored(pts), r, o);
};

// ---------- the shells ----------
/** G: fleet.js's maker of glasshouses */
export const mythSpecs = G => ({
  // the drinking demon: a works racer's square flares on a street gang's coupe
  shuten: {
    L: 5.0,
    Wd: 2.06,
    tyre: 0.335,
    kw: 1.5,
    wx: [0.875, 0.905],
    plate: ['横浜33', 'お', '00-04', '#0c0a0d', '#e0a33c'],
    stock: 'oni',
    mirror: 'tsubame',
    cabin: 'raiden',
    shell: {
      ZF: -2.24,
      ZR: 2.2,
      rc: 0.11,
      bowF: 0.09,
      bowR: 0.03,
      sill: 0.13,
      leanF: -0.16,
      leanR: -0.05,
      flare: 0.02,
      arch: 0.39,
      axles: [-1.36, 1.28],
      hub: 0.335,
      lip: 0.035,
      roll: 0.04,
      sideLean: 0.12,
      underLean: 0.02,
      twoTone: 0.2,
      W: [
        [-2.24, 0.82],
        [-1.36, 0.86],
        [-0.4, 0.845],
        [0.5, 0.855],
        [1.28, 0.885],
        [2.2, 0.85],
      ],
      Y: [
        [-2.24, 0.72],
        [-1.7, 0.79],
        [-0.9, 0.865],
        [0.3, 0.9],
        [1.3, 0.945],
        [2.2, 0.93],
      ],
      C: [
        [-2.24, 0.56],
        [-1.3, 0.68],
        [0, 0.74],
        [2.2, 0.78],
      ],
      crown: [
        [-2.24, 0.02],
        [-1, 0.03],
        [2.2, 0.012],
      ],
      bulge: (x, z) => {
        const s = t => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
        return 0.055 * s((0.42 - Math.abs(x)) / 0.09) * s((z + 1.95) / 0.5) * s((-0.5 - z) / 0.25);
      },
      g: G(
        {
          zb: [-0.52, 1.72],
          zt: [0.14, 0.72],
          crownF: 0.022,
          crownM: 0.032,
          crownR: 0.02,
          bowB: 0.1,
          bowT: 0.05,
          bowBr: 0.06,
          bowTr: 0.03,
        },
        [
          [-0.52, 0.735],
          [0.5, 0.745],
          [1.72, 0.63],
        ],
        [
          [0.14, 0.56],
          [0.45, 0.565],
          [0.72, 0.545],
        ],
        [
          [0.14, 1.185],
          [0.45, 1.2],
          [0.72, 1.185],
        ],
      ),
    },
    door: [-0.5, 0.62],
    pillars: [[0.5, 0.545, BLACK]],
    c: 0.84,
    belt: BLACK,
    roof: PAINT,
    trim: { VELOUR: '#4a0d10', VELOUR2: '#7a1c1c', DASH: '#2a2024', DASH2: '#4a363a' },
    exhaust: [],
    hood: [0, 1.12, -1.78],
    pipes: [
      [-0.62, 1.42, 2.74],
      [0.62, 1.42, 2.74],
    ],
    tail: { s: 0.78, y: 0.6 },
    lamps: { head: [0.62, 0.585], tail: [0.55, 0.66] },
  },
  // the mask: a mid-engined wedge with horns, gold eyes and a mouth
  hannya: {
    L: 4.72,
    Wd: 2.02,
    tyre: 0.335,
    kw: 1.42,
    wx: [0.85, 0.87],
    plate: ['品川33', 'は', '10-08', '#0c0a0d', '#e8dcc0'],
    stock: 'claw',
    mirror: 'gekko',
    cabin: 'gekko',
    shell: {
      ZF: -2.28,
      ZR: 2.24,
      rc: 0.24,
      bowF: 0.24,
      bowR: 0.05,
      sill: 0.11,
      leanF: 0.62,
      leanR: 0.05,
      flare: 0.025,
      arch: 0.385,
      axles: [-1.34, 1.3],
      hub: 0.335,
      lip: 0.03,
      roll: 0.05,
      soft: 2e-4,
      sideLean: 0.3,
      underLean: 0.1,
      twoTone: 0.2,
      W: [
        [-2.28, 0.86],
        [-1.34, 0.96],
        [-0.45, 0.89],
        [0.35, 0.93],
        [1.3, 1.0],
        [2.24, 0.95],
      ],
      Y: [
        [-2.28, 0.4],
        [-1.85, 0.52],
        [-1.34, 0.64],
        [-0.9, 0.66],
        [0, 0.72],
        [0.7, 0.83],
        [1.3, 0.87],
        [2.24, 0.88],
      ],
      C: [
        [-2.28, 0.34],
        [-1.3, 0.5],
        [0, 0.55],
        [1.3, 0.68],
        [2.24, 0.7],
      ],
      crown: [
        [-2.28, 0.01],
        [2.24, 0.01],
      ],
      bulge: (x, z) => {
        // the brow over each front wheel, and the hollow between them
        const a = Math.abs(x),
          s = t => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
        return (
          0.085 * Math.exp(-(((z + 1.34) / 0.42) ** 2)) * s((a - 0.42) / 0.2) -
          0.03 * s((-0.9 - z) / 0.3) * s((0.4 - a) / 0.2) * s((z + 2.2) / 0.3)
        );
      },
      g: G(
        {
          zb: [-1.12, 1.22],
          zt: [-0.32, 0.34],
          crownF: 0.022,
          crownM: 0.03,
          crownR: 0.02,
          belly: 0.02,
          bellyR: 0,
          bowB: 0.18,
          bowT: 0.09,
          bowBr: 0.04,
          bowTr: 0.03,
        },
        [
          [-1.12, 0.62],
          [-0.2, 0.7],
          [0.5, 0.66],
          [1.22, 0.5],
        ],
        [
          [-0.32, 0.46],
          [0, 0.475],
          [0.34, 0.44],
        ],
        [
          [-0.32, 1.045],
          [0, 1.06],
          [0.34, 1.04],
        ],
      ),
    },
    door: [-0.84, 0.36],
    pillars: [],
    c: 0.62,
    ar: 0.9,
    belt: BLACK,
    roof: [[0.01, 0.01, 0.013], 0, 0.9, 0],
    trim: { VELOUR: '#5a1014', VELOUR2: '#8a1c20', DASH: '#2a2226', DASH2: '#463a40' },
    exhaust: [
      [0.13, 0.52, 2.27, 0.058],
      [0.28, 0.52, 2.27, 0.058],
    ],
    rear: 'hatch',
    fit: { pa: [0.965, 0.022, 0.03] },
    tail: { s: 0.85, y: 0.64 },
    lamps: { head: [0.6, 0.5], tail: [0.66, 0.7] },
  },
  // the princess: a long tail built for one straight that never ends
  kaguya: {
    L: 5.24,
    Wd: 2.02,
    tyre: 0.33,
    kw: 1.4,
    wx: [0.85, 0.76],
    plate: ['京都33', 'か', '15-15', '#f2f4ff', '#27408a'],
    stock: 'moon',
    mirror: 'gekko',
    cabin: 'gekko',
    shell: {
      ZF: -2.5,
      ZR: 2.56,
      rc: 0.36,
      bowF: 0.42,
      bowR: 0.22,
      sill: 0.1,
      leanF: 0.7,
      leanR: 0.12,
      flare: 0.0,
      arch: 0.375,
      axles: [-1.5, 1.34],
      hub: 0.33,
      lip: 0.03,
      roll: 0.07,
      soft: 1e-3,
      sideLean: 0.34,
      underLean: 0.14,
      twoTone: 0.16,
      W: [
        [-2.5, 0.86],
        [-1.5, 0.99],
        [-0.4, 0.93],
        [0.4, 0.95],
        [1.34, 0.99],
        [2.0, 0.9],
        [2.56, 0.72],
      ],
      Y: [
        [-2.5, 0.33],
        [-2.0, 0.44],
        [-1.5, 0.53],
        [-0.8, 0.53],
        [0.3, 0.56],
        [1.34, 0.63],
        [2.0, 0.6],
        [2.56, 0.52],
      ],
      C: [
        [-2.5, 0.27],
        [-1.4, 0.4],
        [0.5, 0.42],
        [2.56, 0.4],
      ],
      crown: [
        [-2.5, 0.01],
        [0, 0.02],
        [2.56, 0.02],
      ],
      bulge: (x, z) => {
        // two long waves over the wheels
        const a = Math.abs(x),
          s = t => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t)),
          w = s((a - 0.4) / 0.22);
        return w * (0.17 * Math.exp(-(((z + 1.46) / 0.46) ** 2)) + 0.15 * Math.exp(-(((z - 1.28) / 0.62) ** 2)));
      },
      g: G(
        {
          zb: [-1.16, 1.78],
          zt: [-0.3, 0.22],
          crownF: 0.05,
          crownM: 0.06,
          crownR: 0.05,
          belly: 0.03,
          bellyR: 0.05,
          bowB: 0.26,
          bowT: 0.12,
          bowBr: 0.1,
          bowTr: 0.04,
        },
        [
          [-1.16, 0.5],
          [-0.3, 0.6],
          [0.5, 0.52],
          [1.78, 0.16],
        ],
        [
          [-0.3, 0.36],
          [0, 0.37],
          [0.22, 0.33],
        ],
        [
          [-0.3, 0.985],
          [0, 0.995],
          [0.22, 0.98],
        ],
      ),
    },
    door: [-0.78, 0.36],
    pillars: [],
    c: 0.58,
    ar: 0.86,
    belt: BLACK,
    roof: [[0.012, 0.013, 0.02], 0, 0.95, 0],
    trim: { VELOUR: '#d8d2e8', VELOUR2: '#f0ecfa', DASH: '#3a3c58', DASH2: '#5a5e84' },
    exhaust: [],
    pipes: [[0, 0.5, 2.66]],
    belly: [0.9, 4.5],
    rear: 'hatch',
    fit: { pa: [0.965, 0.022, 0.03] },
    tail: { s: 0.6, y: 0.44 },
    lamps: { head: [0.66, 0.44], tail: [0.24, 0.52] },
  },
});

/** Their own signs, on the sheet the cars share */
export const mythArt = atlas => {
  return {
    sake: atlas.draw(34, 34, g => {
      g.fillStyle = '#f4e6c8';
      for (let y = 0; y < 34; y++) {
        const r = Math.sqrt(Math.max(0, 16.5 ** 2 - (y - 16.5) ** 2));
        g.fillRect(Math.round(17 - r), y, Math.round(r * 2), 1);
      }
      Atlas.text(g, '酒', 5, 4, '#8a0c10', 24);
    }),
  };
};

// ---------- what makes each car itself ----------
/** Drawn into the body by coach() in fleet.js, after everything a car has in common */
export const MYTH_DETAIL = {
  shuten(k, S, c, at) {
    const { m, uF, uR, uz } = k,
      [af, ar] = S.axles;
    both(sx => {
      // the face: a black mouth from side to side, two round eyes under one angry brow, tusks
      m.set(...MATT);
      k.band(sx, [...uF(0, S.F.xc, 4), ...span(1, 2, 5).slice(1)], 0.33, 0.655, 0.004);
      m.set(...STEEL);
      for (let i = 0; i < 5; i++) k.band(sx, uF(0, 0.33, 2), 0.375 + i * 0.04, 0.381 + i * 0.04, 0.012, { caps: false });
      for (const [s, r] of [
        [0.62, 0.088],
        [0.42, 0.07],
      ]) {
        m.set(...CHROME);
        k.oval(sx, S.uF.bind(S), s, 0.565, r + 0.014, r + 0.014, 0.022, { t0: 0.8 });
        m.set(LAMP, s > 0.5 ? 5.5 : 3.2, 0.9, 10);
        k.oval(sx, S.uF.bind(S), s, 0.565, r, r, 0.018, { dome: 0.012 });
      }
      m.set(...PAINT);
      k.band(
        sx,
        [...uF(0.2, S.F.xc, 5), ...span(1, 1.8, 4).slice(1)],
        u => lerp(0.555, 0.655, clamp((S.out(u)[0] - 0.2) / 0.55, 0, 1)),
        0.705,
        0.055,
      );
      m.set(...GOLD);
      k.band(
        sx,
        [...uF(0.2, S.F.xc, 5), ...span(1, 1.8, 4).slice(1)],
        u => lerp(0.545, 0.645, clamp((S.out(u)[0] - 0.2) / 0.55, 0, 1)),
        u => lerp(0.555, 0.655, clamp((S.out(u)[0] - 0.2) / 0.55, 0, 1)),
        0.058,
      );
      m.set(
        AMBER.map(v => v * 0.6),
        2.8,
        0.9,
        13,
      );
      k.band(sx, uF(0.52, 0.76, 4), 0.42, 0.45, 0.016);
      // the chin: a deep dam with a mouthful of cooler
      m.set(...DIM);
      k.sweep(sx, k.noseRound(-1.78), [
        [0.012, 0.33],
        [0.05, 0.325],
        [0.1, 0.16],
        [0.02, 0.13],
      ]);
      m.set(...MATT);
      k.face(sx, uF(0, 0.5, 4), 0.16, 0.3, 0.09);
      m.set(...STEEL);
      for (let i = 0; i < 4; i++) k.band(sx, uF(0, 0.48, 3), 0.175 + i * 0.03, 0.183 + i * 0.03, 0.105, { caps: false });
      // square flares, bolted on, that stop dead behind the wheels
      const box = (z0, z1, q, out, top) => {
        const us = [...uz(z0, q - S.arch + 0.001, 5), ...uz(q - S.arch + 0.002, q + S.arch - 0.002, 18), ...uz(q + S.arch - 0.001, z1, 4)];
        m.set(...PAINT);
        k.band(sx, us, u => S.low(u), top, out);
        m.set(...MATT);
        k.band(
          sx,
          us,
          u => S.low(u) - 0.012,
          u => S.low(u) + 0.012,
          out + 0.004,
          { lid: false, caps: false },
        );
        m.set(...GOLD);
        for (let i = 0; i < 9; i++) {
          const z = lerp(z0 + 0.05, z1 - 0.05, i / 8),
            u = S.uz(z),
            p = S.skin(u, top(u) - 0.028, out + 0.004);
          m.box(sx * p[0], p[1], p[2], 0.01, 0.014, 0.014, '');
        }
      };
      box(-1.98, af + 0.5, af, 0.135, u => lerp(0.735, 0.775, u - 2) + 0.02);
      box(ar - 0.52, 2.06, ar, 0.15, u => lerp(0.78, 0.8, u - 2) + 0.03);
      // three slots behind the front wheel, a black blade under the door
      m.set(...MATT);
      for (const z of [-0.86, -0.8, -0.74]) k.band(sx, uz(z, z + 0.03, 1), 0.34, 0.62, 0.006, { lid: false });
      m.set(...DIM);
      k.band(sx, uz(af + 0.5, ar - 0.52, 8), 0.12, 0.25, 0.13);
      m.set(...GOLD);
      k.band(sx, uz(af + 0.5, ar - 0.52, 8), 0.25, 0.258, 0.134);
      // four round lamps in a black tail
      m.set(...MATT);
      k.band(sx, [...uR(0, 0.8, 6)], 0.42, 0.85, 0.006);
      for (const [s, r] of [
        [0.63, 0.098],
        [0.38, 0.098],
      ]) {
        m.set(...CHROME);
        k.oval(sx, S.uR.bind(S), s, 0.66, r + 0.012, r + 0.012, 0.016, { t0: 0.86 });
        m.set(
          RED.map(v => v * 0.35 + 0.004),
          1.7,
          0.6,
          11,
        );
        k.oval(sx, S.uR.bind(S), s, 0.66, r, r, 0.02, { t0: 0.52 });
        m.set([1, 0.1, 0.05], 2.6, 0.5, 11);
        k.oval(sx, S.uR.bind(S), s, 0.66, r * 0.86, r * 0.86, 0.022, { t0: 0.8 });
        m.set(
          RED.map(v => v * 0.3 + 0.004),
          1.4,
          0.6,
          12,
        );
        k.oval(sx, S.uR.bind(S), s, 0.66, r * 0.42, r * 0.42, 0.022);
      }
      m.set(
        AMBER.map(v => v * 0.5),
        3,
        0.8,
        13,
      );
      k.band(sx, uR(0.3, 0.74, 3), 0.475, 0.505, 0.014);
      // no bumper: a diffuser with fins as tall as a hand
      m.set(...DIM);
      k.sweep(sx, k.tailRound(1.98), [
        [0.0, 0.42],
        [0.05, 0.4],
        [0.05, 0.3],
        [-0.02, 0.28],
      ]);
      m.set(...CARBON);
      for (const x of [0.12, 0.34, 0.8])
        plate(
          m,
          [
            [1.9, 0.12],
            [2.33, 0.1],
            [2.3, 0.3],
            [2.05, 0.3],
          ],
          sx * x,
        );
    });
    k.sideSign(at.myth.sake, 0.08, 0.41, 0.42, [1, 1, 1], 0.12, 0.007, span(0, 1, 12));
    m.set(...GOLD);
    both(sx =>
      S.line(
        m,
        sx,
        span(af + 0.55, ar - 0.55, 8).map(z => [z, 0.33 + 0.02 * z]),
        0.012,
      ),
    );
    k.plate(0.28, 0.03, 0.3);
    k.plateF(0.4, S.F.zE - 0.1);
  },

  hannya(k, S, c) {
    const { m, uF, uR, uz } = k;
    both(sx => {
      // the eyes: deep black sockets that run up to the temples, a gold slit in each
      m.set(...SMOKE);
      k.topOval(sx, 0.55, -1.84, 0.33, 0.115, 0.66, 0.004, { e: 2.6, n: 24, taper: -0.3 });
      m.set(...GOLD);
      k.topOval(sx, 0.55, -1.84, 0.33, 0.115, 0.66, 0.007, { e: 2.6, n: 24, taper: -0.3, t0: 0.92 });
      m.set([1, 0.72, 0.22], 5.5, 0.9, 10);
      k.topOval(sx, 0.55, -1.84, 0.22, 0.034, 0.66, 0.012, { e: 2.4, n: 18, taper: -0.3 });
      m.set(LAMP, 7, 0.9, 10);
      k.topOval(sx, 0.5, -1.882, 0.045, 0.034, 0.66, 0.016, { e: 2, n: 14 });
      // brow lines, black, as painted on the mask
      m.set(...BLACK);
      for (const d of [0, 0.07, 0.14])
        k.top(
          [
            [sx * (0.2 + d * 0.5), -1.72 + d],
            [sx * (0.34 + d * 0.5), -1.6 + d],
            [sx * (0.52 + d * 0.3), -1.55 + d * 0.9],
          ],
          0.014,
          0.005,
        );
      // the mouth: red inside, black lips, from cheek to cheek
      const mouth = [...uF(0, S.F.xc, 6), ...span(1, 1.75, 6).slice(1)],
        w = u => clamp(u / 1.75, 0, 1),
        lo = u => lerp(0.135, 0.2, w(u) ** 2),
        hi = u => lerp(0.262, 0.33, w(u) ** 1.6);
      m.set([0.28, 0.004, 0.004], 0.5, 0.5, 0);
      k.face(sx, mouth, lo, hi, 0.004);
      m.set(...BLACK);
      k.band(
        sx,
        mouth,
        u => hi(u) - 0.004,
        u => hi(u) + 0.014,
        0.022,
      );
      k.band(sx, mouth, u => lo(u) - 0.02, lo, 0.03);
      m.set(
        AMBER.map(v => v * 0.6),
        2.8,
        0.9,
        13,
      );
      k.band(sx, span(1.3, 1.72, 4), 0.352, 0.368, 0.006);
      // flanks: a black hollow behind the door that swallows air
      m.set('#030304', 0, 0.2);
      patch(
        m,
        (z, v) => {
          const t = (z - 0.36) / 0.5,
            p = S.skin(S.uz(z + (v - 0.5) * 0.16), lerp(lerp(0.24, 0.4, t), lerp(0.6, 0.74, t), v), 0.006);
          return [sx * p[0], p[1], p[2]];
        },
        span(0.36, 0.84, 4),
        span(0, 1, 10),
        [sx, 0, 0],
      );
      m.set(...LACQUER);
      S.line(
        m,
        sx,
        [
          [0.29, 0.24],
          [0.33, 0.42],
          [0.42, 0.6],
          [0.62, 0.7],
          [0.86, 0.755],
        ],
        0.02,
        0.012,
      );
      m.set(...CARBON);
      k.band(sx, uz(-0.92, 0.88), 0.1, 0.17, 0.05);
      m.set(...LACQUER);
      k.band(sx, uz(-0.92, 0.88), 0.17, 0.176, 0.052);
      // tail: a black panel, a red tear down each side, a slit joining them
      const all = [...uR(0, 0.84, 7)];
      m.set(...MATT);
      k.band(sx, all, 0.36, 0.815, 0.006);
      m.set(...SMOKE);
      k.band(sx, uR(0.0, 0.84, 6), 0.72, 0.79, 0.012);
      m.set([1, 0.09, 0.04], 2.8, 0.5, 11);
      k.band(sx, uR(0.0, 0.82, 6), 0.748, 0.764, 0.016);
      const tear = (a, b, off) =>
        patch(
          m,
          (t, v) => {
            const y = lerp(0.76, 0.4, v),
              r = lerp(a, b, Math.sin(v * PI * 0.9 + 0.25)),
              p = S.skin(S.uR(lerp(0.76, 0.66, v) + t * r), y, off);
            return [sx * p[0], p[1], p[2]];
          },
          [-1, 0, 1],
          span(0, 1, 9),
          [0, 0, 1],
          { full: true },
        );
      m.set(
        RED.map(v => v * 0.35 + 0.004),
        1.6,
        0.6,
        11,
      );
      tear(0.02, 0.07, 0.014);
      m.set([1, 0.12, 0.06], 3, 0.5, 12);
      tear(0.004, 0.024, 0.017);
      m.set(
        AMBER.map(v => v * 0.5),
        3,
        0.8,
        13,
      );
      k.band(sx, uR(0.4, 0.6, 2), 0.66, 0.684, 0.014);
      m.set(...DIM);
      k.sweep(sx, k.tailRound(1.95), [
        [0.0, 0.36],
        [0.05, 0.35],
        [0.055, 0.27],
        [-0.02, 0.25],
      ]);
      m.set(...CARBON);
      for (const x of [0.24, 0.42, 0.6, 0.78])
        plate(
          m,
          [
            [1.92, 0.1],
            [2.38, 0.085],
            [2.34, 0.28],
            [2.08, 0.28],
          ],
          sx * x,
        );
      // buttresses from the roof to the tail
      m.set(...PAINT);
      sheet(
        m,
        span(0, 1, 6).map(t => [sx * lerp(0.44, 0.56, t), lerp(1.035, 0.905, t ** 1.3), lerp(0.36, 1.95, t)]),
        span(0, 1, 6).map(t => [sx * lerp(0.5, 0.7, t), lerp(0.98, 0.885, t ** 1.3), lerp(0.36, 1.95, t)]),
        0.02,
      );
    });
    // the engine glows through the deck
    m.set(...MATT);
    patch(
      m,
      (a, b) => {
        const z = lerp(1.28, 1.98, b),
          x = a * 0.46;
        return [x, S.top(x, z) + 0.004, z];
      },
      [-1, 0, 1],
      [0, 1],
      [0, 1, 0],
    );
    for (let i = 0; i < 6; i++) {
      const z = 1.32 + i * 0.11;
      m.set(...EMBER);
      patch(m, (a, b) => [a * 0.42, S.top(a * 0.42, z) + 0.006, z + b * 0.03], [-1, 0, 1], [0, 1], [0, 1, 0]);
      m.set(...CARBON);
      patch(m, (a, b) => [a * 0.45, S.top(a * 0.45, z) + 0.008 + 0.04 * b, z + 0.02 + b * 0.085], [-1, 0, 1], [0, 1], [0, 1, -0.3], {
        full: true,
      });
    }
    k.plate(0.16, 0.05, 0.28);
  },

  kaguya(k, S) {
    const { m, uF, uR, uz } = k,
      q = S.axles[1];
    both(sx => {
      // one line of light round the nose, and a lamp like a sliver of moon over each wheel
      const round = [...uF(0, S.F.xc, 6), ...span(1, 2, 8).slice(1), S.uz(-1.96)];
      m.set(...SMOKE);
      k.band(sx, round, 0.232, 0.262, 0.004);
      m.set([0.75, 0.88, 1], 2.6, 0.9, 10);
      k.band(sx, round, 0.241, 0.253, 0.009);
      m.set(...SMOKE);
      k.topOval(sx, 0.68, -1.98, 0.21, 0.06, 1.05, 0.004, { e: 2.4, n: 24 });
      m.set(LAMP, 6.5, 0.9, 10);
      k.topOval(sx, 0.665, -1.985, 0.16, 0.018, 1.05, 0.01, { e: 2.4, n: 16 });
      m.set([0.8, 0.9, 1], 3.4, 0.9, 10);
      k.topOval(sx, 0.725, -1.96, 0.1, 0.012, 1.05, 0.01, { e: 2.4, n: 12 });
      m.set(
        AMBER.map(v => v * 0.6),
        2.8,
        0.9,
        13,
      );
      k.band(sx, span(1.55, 1.95, 3), 0.285, 0.3, 0.008);
      // a mouth low down, and the floor standing out under the nose
      m.set(...MATT);
      k.face(sx, uF(0.1, 0.62, 5), 0.115, 0.19, 0.004);
      m.set(...CARBON);
      k.sweep(sx, k.noseRound(-1.93), [
        [-0.02, 0.105],
        [0.09, 0.1],
        [0.09, 0.085],
        [-0.02, 0.08],
      ]);
      // the rear wheels are behind a lid, with a crescent cut in it
      m.set(...PAINT);
      k.band(sx, uz(q - S.arch - 0.04, q + S.arch + 0.04, 14), S.sill + 0.01, u => S.hub + S.arch + 0.02, 0.016);
      m.set(...MOON);
      patch(
        m,
        (a, v) => {
          const o = [Math.cos(a) * 0.2, Math.sin(a) * 0.2],
            i = [Math.cos(a) * 0.17 + 0.075, Math.sin(a) * 0.17],
            z = q + lerp(o[0], i[0], v),
            y = 0.4 + lerp(o[1], i[1], v),
            p = S.skin(S.uz(z), y, 0.019);
          return [sx * p[0], p[1], p[2]];
        },
        span(0.62, 2 * PI - 0.62, 18),
        [0, 1],
        [sx, 0, 0],
      );
      // a long hollow along the flank
      m.set('#040406', 0, 0.3);
      patch(
        m,
        (z, v) => {
          const t = clamp((z + 0.9) / 1.6, 0, 1),
            p = S.skin(S.uz(z), lerp(0.18, lerp(0.42, 0.3, t), v), 0.005);
          return [sx * p[0], p[1], p[2]];
        },
        span(-0.96, 0.74, 9),
        [0, 1],
        [sx, 0, 0],
      );
      m.set(...PAINT);
      k.band(
        sx,
        uz(-0.96, 0.8),
        u => lerp(0.285, 0.21, (S.out(u)[1] + 0.96) / 1.76),
        u => lerp(0.31, 0.235, (S.out(u)[1] + 0.96) / 1.76),
        0.06,
      );
      m.set(...CARBON);
      k.band(sx, uz(-1.06, 0.9), 0.085, 0.11, 0.05);
      // gills on the front fenders
      m.set(...MATT);
      for (let i = 0; i < 5; i++) k.topOval(sx, 0.72, -1.34 + i * 0.06, 0.1, 0.016, 0, 0.004, { e: 5, n: 10 });
    });
    k.plateF(0.1, S.F.zE - 0.1);
    m.set(...BLACK);
    m.box(0, 0.13, 2.6, 0.3, 0.16, 0.014, '');
    m.set('#ffffff', 0.5, 0.1, 1);
    m.sign(k.at.plates.kaguya, 0, 0.14, 2.609, 0.28);
  },
};

// ---------- the extreme modifications ----------
// Each draws what a car shows with a mix of them: on(i) says whether number i (1 to 4) is fitted, so what a modification
// replaces is drawn only without it.
const KIT = {
  shuten(k, on) {
    const { m, S, seg } = k,
      { uz } = S;
    // ---- 1, the barrel: eight trumpets and a blower through the bonnet ----
    if (on(1)) {
      const y = z => S.top(0, z);
      m.set(...MATT);
      patch(
        m,
        (a, b) => [a * 0.3, S.top(a * 0.3, lerp(-1.62, -0.78, b)) + 0.006, lerp(-1.62, -0.78, b)],
        [-1, 0, 1],
        [0, 0.5, 1],
        [0, 1, 0],
      );
      m.set(...STEEL);
      pad(m, 0, y(-1.2) + 0.055, -1.2, 0.34, 0.13, 0.66, 0.035);
      m.set(...GOLD);
      for (let i = 0; i < 6; i++) m.box(0, y(-1.2) + 0.118, -1.46 + i * 0.104, 0.3, 0.012, 0.03, '');
      for (let i = 0; i < 4; i++)
        for (const sx of [-1, 1]) {
          const z = -1.43 + i * 0.155,
            b = y(z) + 0.075;
          m.set(...CHROME);
          m.push(new THREE.Matrix4().makeRotationZ(PI / 2 - sx * 0.2).setPosition(sx * 0.15, b, z));
          lathe(
            m,
            [
              [0.036, 0],
              [0.038, 0.1],
              [0.05, 0.145],
              [0.066, 0.162],
              [0.05, 0.15],
              [0.034, 0.09],
            ],
            seg(14),
          );
          m.set(...EMBER);
          lathe(
            m,
            [
              [0.034, 0.09],
              [0, 0.08],
            ],
            seg(10),
          );
          m.pop();
        }
      // the belt drive at the front of it
      m.set(...GOLD);
      for (const [dy, r] of [
        [0.05, 0.075],
        [0.17, 0.045],
      ]) {
        m.push(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(0, y(-1.55) + dy, -1.55));
        lathe(
          m,
          [
            [r, -0.02],
            [r, 0.03],
            [r * 0.7, 0.035],
            [0, 0.02],
          ],
          seg(16),
        );
        m.pop();
      }
    } else {
      // a scoop, open to the front
      m.set(...PAINT);
      patch(
        m,
        (a, b) => {
          const z = lerp(-1.5, -0.82, b),
            h = 0.085 * (1 - b) ** 0.7 * (1 - Math.abs(a) ** 4);
          return [a * 0.24, S.top(a * 0.24, z) + 0.004 + h, z];
        },
        span(-1, 1, 10),
        span(0, 1, 8),
        [0, 1, 0],
        { full: true },
      );
      m.set(...MATT);
      patch(
        m,
        (a, b) => [a * 0.24, S.top(a * 0.24, -1.5) + 0.004 + b * 0.085 * (1 - Math.abs(a) ** 4), -1.497],
        span(-1, 1, 10),
        [0, 1],
        [0, 0, -1],
        { full: true },
      );
    }
    // ---- 2, the demon's face: tusks, horns, a chin like a shovel, wider still ----
    const reach = on(2) ? 0.5 : 0.3,
      wide = on(2) ? 1.03 : 0.98,
      lead = span(-1, 1, 10).map(a => [a * wide, 0.112, S.ZF - reach + 0.34 * Math.abs(a) ** 1.8]),
      trail = span(-1, 1, 10).map(a => [a * wide, 0.135, -1.78]);
    m.set(...(on(2) ? LACQUER : CARBON));
    sheet(m, lead, trail, 0.018);
    m.set(...(on(2) ? GOLD : LACQUER));
    rimOf(m, lead, 0.011);
    both(sx => {
      m.set(...CARBON);
      plate(
        m,
        [
          [lead[0][2] - 0.02, 0.1],
          [-1.8, 0.1],
          [-1.8, on(2) ? 0.42 : 0.26],
          [lead[0][2] + 0.1, on(2) ? 0.3 : 0.2],
        ],
        sx * wide,
        0.016,
      );
      m.set(...CHROME);
      for (const x of [0.24, 0.62]) m.bar([sx * x, 0.32, S.ZF - 0.02], [sx * x, 0.115, S.ZF - reach + 0.13 + x * 0.16], 0.016, 6);
      // tusks
      m.set(...(on(2) ? IVORY : GOLD));
      const h = on(2) ? 0.36 : 0.2;
      horn(
        m,
        [
          [sx * 0.33, 0.3, S.ZF - 0.05],
          [sx * 0.345, 0.34, S.ZF - 0.16],
          [sx * 0.36, 0.32 + h * 0.6, S.ZF - 0.19],
          [sx * 0.335, 0.32 + h, S.ZF - 0.13],
        ],
        t => 0.034 * (1 - t) ** 0.7 + 0.003,
        { steps: 9 },
      );
      if (on(2)) {
        m.set(...GOLD);
        lathe(
          (m.push(new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(sx * 0.343, 0.335, S.ZF - 0.14)), m),
          [
            [0.036, 0],
            [0.043, 0.012],
            [0.036, 0.026],
          ],
          seg(12),
        );
        m.pop();
        // horns growing back out of the bonnet's corners
        m.set(...IVORY);
        horn(
          m,
          [
            [sx * 0.55, 0.77, -1.86],
            [sx * 0.62, 0.92, -1.86],
            [sx * 0.7, 1.06, -1.72],
            [sx * 0.7, 1.14, -1.46],
          ],
          t => 0.052 * (1 - t) ** 0.8 + 0.003,
          { steps: 10, seg: 12 },
        );
        m.set(...GOLD);
        horn(
          m,
          [
            [sx * 0.546, 0.755, -1.86],
            [sx * 0.565, 0.8, -1.863],
          ],
          () => 0.058,
        );
        // a second flare on the first
        m.set(...LACQUER);
        for (const [q, z0, z1, o] of [
          [S.axles[0], -1.86, -0.92, 0.138],
          [S.axles[1], 0.82, 1.92, 0.153],
        ])
          S.band(
            m,
            sx,
            span(uz.call(S, z0), uz.call(S, z1), 22),
            u => S.low(u) + 0.002,
            u => Math.max(S.low(u) + 0.045, 0.2),
            o + 0.045,
          );
      }
    });
    // ---- 3, pipes: two bamboo spears as it comes, six that reach over the roof ----
    const spears = on(3)
      ? [
          [0.4, 0.5, 1.3, 2.78],
          [0.57, 0.71, 1.52, 2.9],
          [0.74, 0.92, 1.74, 3.02],
        ]
      : [[0.55, 0.62, 1.42, 2.72]];
    both(sx => {
      for (const [x0, x1, y1, z1] of spears) {
        const r = on(3) ? 0.044 : 0.05,
          foot = [sx * x0, 0.3, 2.1],
          knee = [sx * x0, 0.3, 2.28],
          tip = [sx * x1, y1, z1];
        m.set(...(on(3) ? GOLD : CHROME));
        horn(m, [foot, knee, [lerp(knee[0], tip[0], 0.12), 0.44, 2.33]], () => r, { steps: 8, cap: false });
        horn(m, [[lerp(knee[0], tip[0], 0.12), 0.44, 2.33], tip], () => r, { cap: false });
        // joints, as bamboo has, and the slanting cut
        m.set(...(on(3) ? LACQUER : STEEL));
        for (const t of [0.12, 0.42, 0.72]) {
          const a = [0, 1, 2].map(i => lerp([lerp(knee[0], tip[0], 0.12), 0.44, 2.33][i], tip[i], t)),
            b = [0, 1, 2].map(i => lerp([lerp(knee[0], tip[0], 0.12), 0.44, 2.33][i], tip[i], t + 0.025));
          horn(m, [a, b], () => r + 0.007, { cap: false });
        }
        m.set(...(on(3) ? COAL : EMBER));
        const d = [0, 1, 2].map(i => tip[i] - 0.03 * norm(sub(tip, knee))[i]);
        horn(m, [d, tip], t => lerp(r * 0.9, r * 0.86, t));
      }
      if (on(3)) {
        // a brace holds the three together
        m.set(...STEEL);
        m.bar([sx * 0.45, 1.0, 2.6], [sx * 0.8, 1.2, 2.69], 0.02, 6);
      }
    });
    // ---- 4, the wing ----
    m.set(...PAINT);
    const flip = on(4) ? 0.16 : 0.27,
      lip = (h, z) => span(-1, 1, 12).map(a => [a * 0.9, 0.945 + h - 0.03 * a ** 8, z]);
    sheet(m, lip(0.002, 1.66), lip(flip, 2.3), 0.02);
    m.set(...BLACK);
    rimOf(m, lip(flip, 2.3), 0.012);
    m.set(...PAINT);
    both(sx =>
      plate(
        m,
        [
          [1.66, 0.9],
          [2.3, 0.9],
          [2.31, 0.945 + flip],
        ],
        sx * 0.89,
        0.02,
      ),
    );
    if (on(4)) {
      m.set(...LACQUER);
      blade(m, { y: 1.4, z: 2.28, w: 1.0, ch: 0.42, tilt: 0.2, t: 0.034 });
      blade(m, { y: 1.6, z: 2.4, w: 1.0, ch: 0.26, tilt: 0.42, t: 0.026 });
      m.set(...GOLD);
      m.box(0, 1.485, 2.492, 2.0, 0.012, 0.01, '');
      m.box(0, 1.712, 2.532, 2.0, 0.012, 0.01, '');
      both(sx => {
        m.set(...CARBON);
        plate(
          m,
          [
            [2.02, 1.3],
            [2.48, 1.24],
            [2.6, 1.4],
            [2.58, 1.8],
            [2.34, 1.76],
            [2.08, 1.52],
          ],
          sx * 1.0,
          0.018,
        );
        m.set(...GOLD);
        for (const x of [0.4]) {
          plate(
            m,
            [
              [1.9, 0.96],
              [2.2, 1.0],
              [2.4, 1.41],
              [2.22, 1.41],
            ],
            sx * x,
            0.018,
          );
        }
      });
    }
  },

  hannya(k, on) {
    const { m, S, seg } = k,
      hornsTo = on(2) ? 1.36 : 1.02;
    both(sx => {
      // the horns: gold at the root, swept back over the wheels. The full mask has them twice as long
      m.set(...IVORY);
      horn(
        m,
        on(2)
          ? [
              [sx * 0.5, 0.6, -1.62],
              [sx * 0.58, 0.8, -1.68],
              [sx * 0.76, 1.02, -1.56],
              [sx * 0.86, 1.22, -1.24],
              [sx * 0.8, hornsTo, -0.86],
            ]
          : [
              [sx * 0.5, 0.6, -1.62],
              [sx * 0.56, 0.75, -1.66],
              [sx * 0.68, 0.9, -1.54],
              [sx * 0.72, hornsTo, -1.3],
            ],
        t => (on(2) ? 0.07 : 0.05) * (1 - t) ** 0.75 + 0.003,
        { steps: on(2) ? 16 : 10, seg: 12 },
      );
      m.set(...GOLD);
      horn(
        m,
        [
          [sx * 0.495, 0.585, -1.615],
          [sx * 0.525, 0.67, -1.645],
        ],
        t => (on(2) ? 0.078 : 0.057) - t * 0.004,
        { seg: 12 },
      );
      // teeth: gold, four above, two long ones below
      const nose = x => S.skin(S.uF(x), 0.22)[2];
      m.set(...GOLD);
      for (const x of on(2) ? [0.09, 0.21, 0.33, 0.45, 0.57] : [0.12, 0.27, 0.42]) {
        const z = nose(x) - 0.012,
          y = 0.262 + 0.045 * x;
        horn(
          m,
          [
            [sx * x, y, z],
            [sx * x, y - 0.045, z - 0.018],
            [sx * x, y - 0.092, z - 0.006],
          ],
          t => 0.032 * (1 - t) + 0.002,
          { seg: 6 },
        );
      }
      m.set(...(on(2) ? IVORY : GOLD));
      horn(
        m,
        [
          [sx * 0.36, 0.14, nose(0.36) - 0.02],
          [sx * 0.37, 0.18, nose(0.36) - 0.075],
          [sx * 0.36, on(2) ? 0.36 : 0.25, nose(0.36) - 0.07],
        ],
        t => (on(2) ? 0.032 : 0.022) * (1 - t) ** 0.8 + 0.002,
        { steps: 7 },
      );
      if (on(2)) {
        // the jaw drops: a red tongue of a splitter, and blades on the cheeks
        m.set(...LACQUER);
        for (const [y, r, z] of [
          [0.3, 0.17, -1.98],
          [0.41, 0.13, -1.9],
        ])
          sheet(
            m,
            [
              [sx * 0.72, y - 0.05, z - 0.12],
              [sx * (0.86 + r * 0.6), y - 0.02, z + 0.04],
              [sx * (0.84 + r), y + 0.05, z + 0.24],
            ],
            [
              [sx * 0.72, y + 0.04, z + 0.3],
              [sx * 0.86, y + 0.06, z + 0.3],
              [sx * (0.84 + r), y + 0.08, z + 0.32],
            ],
            0.012,
          );
      }
    });
    const reach = on(2) ? 0.3 : 0.12,
      lead = span(-1, 1, 12).map(a => [a * 0.87, 0.098, S.ZF - reach + 0.5 * Math.abs(a) ** 2.2]),
      trail = lead.map(p => [p[0], 0.11, -1.7]);
    m.set(...(on(2) ? LACQUER : CARBON));
    sheet(m, lead, trail, 0.016);
    m.set(...GOLD);
    rimOf(m, lead, 0.009);
    // ---- 1, two hearts: both cam covers out in the open and burning, four more pipes ----
    if (on(1)) {
      const z0 = 1.24,
        z1 = 1.96;
      m.set(...EMBER);
      patch(m, (a, b) => [a * 0.36, S.top(a * 0.36, lerp(z0, z1, b)) + 0.052, lerp(z0, z1, b)], [-1, 0, 1], [0, 1], [0, 1, 0], {
        full: true,
      });
      both(sx => {
        m.set(...LACQUER);
        m.push(new THREE.Matrix4().makeRotationZ(-sx * 0.35).setPosition(sx * 0.25, 0.985, 1.6));
        pad(m, 0, 0, 0, 0.17, 0.1, 0.7, 0.03);
        m.set(...GOLD);
        for (let i = 0; i < 5; i++) m.box(0, 0.05, -0.28 + i * 0.14, 0.12, 0.012, 0.06, '');
        m.pop();
        // six short pipes a side, out of the deck
        for (let i = 0; i < 6; i++) {
          const z = 1.3 + i * 0.115;
          m.set(...GOLD);
          horn(
            m,
            [
              [sx * 0.34, 0.95, z],
              [sx * 0.44, 1.0, z + 0.02],
              [sx * 0.52, 1.06, z + 0.09],
            ],
            () => 0.026,
            { steps: 5, cap: false },
          );
          m.set(...COAL);
          horn(
            m,
            [
              [sx * 0.505, 1.047, z + 0.075],
              [sx * 0.518, 1.058, z + 0.088],
            ],
            () => 0.023,
          );
        }
      });
      m.set(...CHROME);
      horn(
        m,
        [
          [0, 0.98, 1.24],
          [0, 1.06, 1.4],
          [0, 1.06, 1.8],
          [0, 0.96, 1.98],
        ],
        () => 0.055,
        { steps: 10 },
      );
      for (const x of [-0.42, 0.42]) {
        m.push(new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(x, 0.52, 2.28));
        m.set(...GOLD);
        lathe(
          m,
          [
            [0.062, -0.1],
            [0.064, 0.08],
            [0.054, 0.08],
          ],
          seg(14),
        );
        m.set(...COAL);
        lathe(
          m,
          [
            [0.054, 0.02],
            [0, 0.02],
          ],
          seg(12),
        );
        m.pop();
      }
    }
    // ---- 3, iron wings ----
    if (on(3)) {
      m.set(...CARBON);
      blade(m, { y: 1.33, z: 2.2, w: 1.0, ch: 0.36, ce: 0.3, tilt: 0.2, t: 0.03, sweep: 0.12, rise: 0.05 });
      m.set(...LACQUER);
      blade(m, { y: 1.5, z: 2.38, w: 1.0, ch: 0.2, ce: 0.16, tilt: 0.45, t: 0.022, sweep: 0.1, rise: 0.05 });
      both(sx => {
        // necks that hold it from above, and fins that run on down the tail
        m.set(...GOLD);
        plate(
          m,
          [
            [1.72, 0.88],
            [1.94, 0.88],
            [2.1, 1.3],
            [2.3, 1.42],
            [2.16, 1.48],
            [1.94, 1.36],
          ],
          sx * 0.36,
          0.022,
        );
        m.set(...PAINT);
        plate(
          m,
          [
            [1.5, 0.87],
            [2.2, 0.87],
            [2.62, 1.3],
            [2.6, 1.72],
            [2.36, 1.62],
            [2.06, 1.2],
          ],
          sx * 0.99,
          0.022,
        );
        m.set(...LACQUER);
        m.tube(
          [
            [sx * 0.99, 0.88, 1.5],
            [sx * 0.99, 1.2, 2.06],
            [sx * 0.99, 1.62, 2.36],
            [sx * 0.99, 1.72, 2.6],
          ],
          0.014,
          5,
        );
      });
    } else {
      m.set(...PAINT);
      const Z = a => 2.2 - 0.05 * a * a;
      sheet(
        m,
        span(-1, 1, 12).map(a => [a * 0.88, 0.888, Z(a) - 0.34]),
        span(-1, 1, 12).map(a => [a * 0.88, 0.985 + 0.05 * a * a, Z(a) + 0.05]),
        0.016,
      );
      m.set(...LACQUER);
      rimOf(
        m,
        span(-1, 1, 12).map(a => [a * 0.88, 0.98 + 0.05 * a * a, Z(a) + 0.05]),
        0.008,
      );
    }
    // ---- 4, the grudge: cracks in the lacquer, and the fire behind them ----
    if (on(4)) {
      const crack = (pts, w, set = COAL) => {
        m.set(...EMBER);
        both(sx => S.line(m, sx, pts, w * 1.9, 0.005));
        m.set(...set);
        both(sx => S.line(m, sx, pts, w * 0.8, 0.0075));
      };
      crack(
        [
          [-0.86, 0.52],
          [-0.7, 0.47],
          [-0.58, 0.5],
          [-0.36, 0.42],
          [-0.18, 0.46],
          [0.06, 0.37],
          [0.24, 0.4],
        ],
        0.017,
      );
      crack(
        [
          [-0.58, 0.5],
          [-0.5, 0.56],
          [-0.3, 0.585],
          [-0.22, 0.64],
        ],
        0.012,
      );
      crack(
        [
          [-0.36, 0.42],
          [-0.28, 0.33],
          [-0.1, 0.29],
          [0, 0.22],
        ],
        0.012,
      );
      crack(
        [
          [1.74, 0.7],
          [1.82, 0.62],
          [1.96, 0.6],
          [2.02, 0.5],
        ],
        0.013,
      );
      const tops = (P, w) => {
        for (const [f, s, dy] of [
          [EMBER, 1.9, 0.006],
          [COAL, 0.8, 0.009],
        ]) {
          m.set(...f);
          for (const sx of [1, -1]) {
            const Q = P.map(([x, z]) => [sx * x, z]);
            for (let i = 0; i + 1 < Q.length; i++) {
              const [a, b] = [Q[i], Q[i + 1]],
                d = Math.hypot(b[0] - a[0], b[1] - a[1]),
                n = [(-(b[1] - a[1]) / d) * w * s * 0.5, ((b[0] - a[0]) / d) * w * s * 0.5],
                V = (p, g) => [p[0] + n[0] * g, S.top(p[0] + n[0] * g, p[1] + n[1] * g) + dy, p[1] + n[1] * g];
              patch(m, (t, g) => V([lerp(a[0], b[0], t), lerp(a[1], b[1], t)], g), [0, 0.5, 1], [-1, 1], [0, 1, 0], { full: true });
            }
          }
        }
      };
      tops(
        [
          [0.04, -2.1],
          [0.1, -1.95],
          [0.05, -1.8],
          [0.16, -1.62],
          [0.12, -1.48],
          [0.24, -1.36],
        ],
        0.016,
      );
      tops(
        [
          [0.16, -1.62],
          [0.27, -1.66],
          [0.34, -1.78],
        ],
        0.011,
      );
      tops(
        [
          [0.7, -1.62],
          [0.78, -1.48],
          [0.72, -1.36],
          [0.8, -1.2],
          [0.76, -1.06],
        ],
        0.014,
      );
      // the eyes run
      m.set(...COAL);
      both(sx => S.band(m, sx, span(1.2, 1.32, 1), 0.27, 0.4, 0.008, { lid: false, caps: false }));
    }
  },

  kaguya(k, on) {
    const { m, S, seg } = k;
    // ---- the fin, taller with the robe ----
    m.set(...PAINT);
    const top = on(2) ? 1.22 : 1.06;
    plate(
      m,
      [
        [0.5, 0.96],
        [1.3, top - 0.02],
        [2.42, top],
        [2.62, top - 0.08],
        [2.5, 0.55],
        [1.7, 0.6],
        [1.0, 0.78],
      ],
      0,
      0.026,
    );
    m.set(...(on(3) ? FROST : GOLD));
    m.tube(
      [
        [0, 0.965, 0.52],
        [0, top - 0.012, 1.3],
        [0, top + 0.004, 2.42],
      ],
      0.01,
      5,
    );
    // ---- the moon in the tail ----
    const y = 0.53,
      z = 2.64;
    m.set(...STEEL);
    hoop(m, y, z - 0.02, 0.275, 0.034);
    m.set([1, 0.09, 0.05], 2.6, 0.5, 11);
    hoop(m, y, z + 0.008, 0.268, 0.018);
    m.set([1, 0.16, 0.09], 2.6, 0.5, 12);
    hoop(m, y, z + 0.012, 0.228, 0.01);
    m.set(...MATT);
    m.push(new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(0, y, z - 0.03));
    lathe(
      m,
      [
        [0.262, -0.16],
        [0.262, 0.0],
        [0.21, 0.01],
        [0.18, -0.12],
        [0, -0.12],
      ],
      seg(26),
    );
    m.pop();
    if (on(1)) {
      // 1, the moon drive: blades, and a cold fire behind them
      m.push(new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(0, y, z - 0.03));
      m.set(...MOON);
      lathe(
        m,
        [
          [0.182, -0.1],
          [0.06, -0.1],
        ],
        seg(24),
      );
      m.set(...FROST);
      lathe(
        m,
        [
          [0.205, 0.004],
          [0.196, 0.02],
          [0.184, 0.004],
        ],
        seg(24),
      );
      m.set(...CHROME);
      lathe(
        m,
        [
          [0.062, -0.1],
          [0.05, 0.02],
          [0.0, 0.11],
        ],
        seg(16),
      );
      m.pop();
      m.set(...STEEL);
      const n = far ? 9 : 14;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI,
          p = (r, b, d) => [Math.sin(a + b) * r, y + Math.cos(a + b) * r, z - 0.06 + d],
          q = [p(0.055, 0, 0.03), p(0.055, 0.35, 0), p(0.186, 0.24, 0), p(0.186, 0.08, 0.05)];
        m.quad(...q).quad(...[...q].reverse());
      }
      // and an intake on each shoulder to feed it
      both(sx => {
        m.set(...PAINT);
        pad(m, sx * 0.36, 0.78, 0.98, 0.2, 0.17, 0.62, 0.05);
        m.set(...MATT);
        m.box(sx * 0.36, 0.72, 0.665, 0.15, 0.115, 0.01, '');
        m.set(...MOON);
        m.box(sx * 0.36, 0.71, 0.66, 0.15, 0.008, 0.012, '');
      });
    } else {
      m.push(new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(0, y, z - 0.03));
      m.set(...GOLD);
      lathe(
        m,
        [
          [0.1, -0.12],
          [0.1, 0.0],
          [0.082, 0.0],
          [0.075, -0.08],
        ],
        seg(20),
      );
      m.set(...EMBER);
      lathe(
        m,
        [
          [0.078, -0.07],
          [0, -0.07],
        ],
        seg(14),
      );
      m.pop();
    }
    // ---- 2, the robe of feathers: five a side, each its own small wing ----
    const feathers = on(2) ? 6 : 0;
    both(sx => {
      for (let i = 0; i < feathers; i++) {
        const t = i / 5,
          z0 = lerp(0.98, 2.24, t),
          x0 = lerp(0.84, 0.66, t ** 2),
          y0 = S.top(x0, z0) - 0.015,
          out = lerp(0.2, 0.34, t),
          up = lerp(0.16, 0.5, t ** 1.2),
          A = span(0, 1, 5).map(v => [sx * (x0 + out * v ** 1.4), y0 + up * v ** 0.8, z0 + 0.42 * v ** 1.6]),
          B = span(0, 1, 5).map(v => [
            sx * (x0 + 0.015 + out * v ** 1.4),
            y0 + up * v ** 0.8 - 0.02,
            z0 + 0.26 * (1 - v ** 3) + 0.42 * v ** 1.6,
          ]);
        m.set(...PAINT);
        for (const d of [0, 1])
          patch(
            m,
            (v, w) => {
              const j = Math.min(4, Math.floor(v)),
                s = v - j;
              return [0, 1, 2].map(
                q => lerp(lerp(A[j][q], A[j + 1][q], s), lerp(B[j][q], B[j + 1][q], s), w) + (q === 0 ? (d ? -sx * 0.012 : 0) : 0),
              );
            },
            [0, 1, 2, 3, 4, 5],
            [0, 1],
            d ? [-sx, 0.4, 0] : [sx, -0.4, 0],
            { full: true },
          );
        m.set(...(on(3) ? FROST : GOLD));
        rimOf(m, A, 0.007);
      }
      if (!on(2)) {
        // a plain lip between the fin and the shoulder
        m.set(...PAINT);
        sheet(
          m,
          span(0, 1, 6).map(v => [sx * lerp(0.03, 0.7, v), 0.6 + 0.05 * v, 2.02]),
          span(0, 1, 6).map(v => [sx * lerp(0.03, 0.66, v), 0.7 + 0.02 * v, 2.44]),
          0.014,
        );
      } else {
        m.set(...CARBON);
        // blades at the front wheels too
        for (const [yy, o] of [
          [0.26, 0.13],
          [0.36, 0.1],
        ])
          sheet(
            m,
            [
              [sx * 0.8, yy, -2.16],
              [sx * (0.94 + o), yy + 0.05, -1.92],
            ],
            [
              [sx * 0.86, yy + 0.05, -1.86],
              [sx * (0.94 + o), yy + 0.08, -1.84],
            ],
            0.012,
          );
      }
    });
    // ---- 3, bamboo light: every seam is a stalk with the moon in it ----
    if (on(3)) {
      const seam = (pts, w) =>
        both(sx => {
          m.set(...MOON);
          S.line(m, sx, pts, w * 1.7, 0.02);
          m.set(...FROST);
          S.line(m, sx, pts, w * 0.7, 0.0225);
        });
      seam(
        span(-1.08, 0.92, 12).map(q => [q, 0.455 + 0.012 * Math.sin(q * 2)]),
        0.013,
      );
      seam(
        span(1.76, 2.1, 5).map(q => [q, 0.42 + 0.03 * (q - 1.76)]),
        0.012,
      );
      // the joints of the stalk
      for (const q of [-0.96, -0.42, 0.12, 0.66])
        seam(
          [
            [q, 0.36],
            [q + 0.01, 0.5],
          ],
          0.01,
        );
      both(sx => {
        for (const [f, w, dy] of [
          [MOON, 0.02, 0.006],
          [FROST, 0.008, 0.009],
        ]) {
          m.set(...f);
          const P = span(-2.2, -1.3, 12).map(q => [sx * (0.3 + 0.16 * Math.sin(((q + 2.2) / 0.9) * PI * 0.5)), q]);
          patch(
            m,
            (i, v) => {
              const j = Math.min(P.length - 2, Math.floor(i)),
                x = lerp(P[j][0], P[j + 1][0], i - j) + (v - 0.5) * w,
                q = lerp(P[j][1], P[j + 1][1], i - j);
              return [x, S.top(x, q) + dy, q];
            },
            P.map((_, i) => i),
            [0, 1],
            [0, 1, 0],
            { full: true },
          );
        }
        m.set(...MOON);
        S.band(m, sx, span(S.uz(-1.04), S.uz(0.88), 8), 0.112, 0.12, 0.052, { caps: false });
      });
    }
    // ---- 4, silk: the body lets go of all it does not need, and shows its bones ----
    if (on(4)) {
      both(sx => {
        m.set(...CARBON);
        S.band(m, sx, span(S.uz(-0.74), S.uz(0.34), 8), 0.32, 0.44, 0.012);
        m.set(...GOLD);
        for (const q of [-0.6, -0.36, -0.12, 0.12])
          S.line(
            m,
            sx,
            [
              [q, 0.325],
              [q + 0.12, 0.435],
            ],
            0.012,
            0.016,
          );
      });
      // gold wire over the glass, as thin as thread
      m.set(...GOLD);
      const roof = (a, b) => S.roof(a, b);
      for (const a of [-0.5, 0, 0.5]) {
        m.tube(
          [...span(0.1, 0.9, 4).map(b => roof(a, b)), ...span(0.98, 0.1, 6).map(h => S.rear(a, h))].map(p => [p[0], p[1] + 0.007, p[2]]),
          0.006,
          4,
        );
      }
      m.set(...CARBON);
      sheet(
        m,
        span(-1, 1, 10).map(a => [a * 0.8, 0.105, S.ZF - 0.08 + 0.66 * Math.abs(a) ** 2.1]),
        span(-1, 1, 10).map(a => [a * 0.8, 0.12, -1.9]),
        0.012,
      );
      m.set(...GOLD);
      rimOf(
        m,
        span(-1, 1, 10).map(a => [a * 0.8, 0.1, S.ZF - 0.08 + 0.66 * Math.abs(a) ** 2.1]),
        0.007,
      );
    }
  },
};

/** Where fire comes out, by car and what is fitted: for the nitro and the pops (js/fx.js) */
const tips = (id, on) =>
  id === 'shuten'
    ? on(3)
      ? [-0.92, -0.71, -0.5, 0.5, 0.71, 0.92].map((x, i) => [
          x,
          [1.74, 1.52, 1.3, 1.3, 1.52, 1.74][i],
          [3.02, 2.9, 2.78, 2.78, 2.9, 3.02][i],
        ])
      : null
    : id === 'hannya' && on(1)
      ? [-0.42, -0.28, -0.13, 0.13, 0.28, 0.42].map(x => [x, 0.52, 2.37])
      : null;

const cache = new Map();
/** setParts for one of the three, in place of js/fitted.js: which modifications are on it, and its wear */
export function mythKit(id, kit) {
  const { group, body, skin, S, specs, coarse } = kit,
    stock = specs.exhausts.map(p => [...p]);
  let mesh = null,
    now = -1;
  return (parts = {}) => {
    showWear(skin, parts.wear, id, S);
    const bits = MOD_IDS.reduce((a, k, i) => a | (parts[k] ? 1 << i : 0), 0);
    if (bits === now) return;
    now = bits;
    const on = i => !!(bits & (1 << (i - 1))),
      key = `${id} ${coarse ? 1 : 0} ${bits}`;
    if (!cache.has(key)) {
      far = !!coarse;
      if (coarse) setCoarse(true);
      const m = new Mesher();
      try {
        KIT[id]({ m, S, seg: n => (coarse ? Math.max(8, n) : n) }, on);
      } finally {
        far = false;
        if (coarse) setCoarse(false);
      }
      cache.set(key, m.build());
      cache.get(key).userData.kept = true; // shared: letting one car go (js/fleet.js) leaves it
    }
    if (!mesh) {
      mesh = new THREE.Mesh(cache.get(key), skin);
      mesh.name = 'myth';
      mesh.layers.mask = group.layers.mask;
      body.add(mesh);
    }
    mesh.geometry = cache.get(key);
    specs.exhausts.splice(0, Infinity, ...(tips(id, on) || stock).map(p => [...p]));
  };
}
export const mythPaint = id => MYTH[id]?.paint;
