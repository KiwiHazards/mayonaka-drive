// The arches of your own garage: brick vaults on piers, shutters, the street and the other line behind them, and what each step brings with it.
// Built into Meshers by `shell(P, plan, looks)`; room space is in js/home/plan.js.
import { THREE, Mesher, rng } from '../kit.js';
import { TILE } from './paint.js';
import { FAR, NEAR, HALF, SPRING, RISE, PITCH, TABLE } from './plan.js';

export const PIER = PITCH - HALF * 2, // how wide a pier is
  HIP = 1.25, // where the lower part of a wall ends
  OUT = FAR - 5.4, // the houses over the way
  LINE = FAR - 9.4; // the middle of the other railway
const DARK = ['#17151c', 0.01, 0.35],
  STEEL = ['#8d93a3', 0.02, 0.75],
  NEONS = ['#ff4a98', '#38d0ff', '#ffb040', '#b070ff', '#5affb0'];
/** Colour of the light that comes in from the street at arch i */
export const leak = i => NEONS[i % NEONS.length];
/** How far each shutter is up: the one before your car most, its neighbours shut */
export const openAt = (p, i) => (p.n === 1 ? 1.75 : ([2.1, 0, 1.35][Math.abs(i - p.first)] ?? (i % 2 ? 0 : 2.1)));

/** A wall of tiles. a: its corner at the bottom left as seen, u: to the right, v: up (both unit vectors) */
function tiled(m, a, u, v, w, h, rect, y0 = 0) {
  const [U0, V0, U1, V1] = rect.uv;
  for (let y = 0; y < h - 1e-4;) {
    const fy = ((y + y0) / TILE) % 1,
      dy = Math.min(h - y, (1 - fy) * TILE);
    for (let x = 0; x < w - 1e-4;) {
      const fx = (x / TILE) % 1,
        dx = Math.min(w - x, (1 - fx) * TILE),
        p = (i, j) => [0, 1, 2].map(k => a[k] + u[k] * (x + i * dx) + v[k] * (y + j * dy)),
        lu = t => U0 + (U1 - U0) * t,
        lv = t => V0 + (V1 - V0) * t;
      m.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1), [lu(fx), lv(fy), lu(fx + dx / TILE), lv(fy + dy / TILE)]);
      x += Math.max(dx, 0.01);
    }
    y += Math.max(dy, 0.01);
  }
}
const UP = [0, 1, 0];
const arc = t => [Math.cos(t) * HALF, SPRING + Math.sin(t) * RISE];

export function shell(P, p, looks) {
  const m = new Mesher(),
    g = new Mesher(),
    r = rng(88),
    W = P.walls[looks.wall],
    { L, R, n } = p,
    paint = (gloss = W.gloss) => m.set('#ffffff', 0, gloss, 8),
    trim = (k = 0.02) => m.set(W.trim[0], k, W.trim[1]),
    halo = (x, y, z, w, h, color, k) =>
      g
        .set(color, k, 0, 1)
        .quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]),
    pool = (x, z, w, d, color, k) =>
      g
        .set(color, k, 0, 1)
        .quad([x - w / 2, 0.012, z + d / 2], [x + w / 2, 0.012, z + d / 2], [x + w / 2, 0.012, z - d / 2], [x - w / 2, 0.012, z - d / 2]);
  /** Both halves of a wall, its skirting and the rail between them */
  const wall = (a, u, w, top = SPRING) => {
    paint();
    tiled(m, [a[0], 0, a[2]], u, UP, w, Math.min(HIP, top), W.low);
    if (top > HIP) tiled(m, [a[0], HIP, a[2]], u, UP, w, top - HIP, W.up, HIP);
    const out = [-u[2], 0, u[0]], // u x up
      mid = [a[0] + (u[0] * w) / 2, a[2] + (u[2] * w) / 2],
      along = Math.abs(u[0]) > 0.5,
      box = (y, h, d) => m.box(mid[0] + out[0] * (d / 2), y, mid[1] + out[2] * (d / 2), along ? w : d, h, along ? d : w, 'd');
    trim(looks.wall === 4 ? 0.05 : 0.02);
    box(HIP - 0.04, looks.wall === 0 ? 0.05 : 0.075, 0.045);
    m.set('#131118', 0.01, 0.4);
    box(0, 0.12, 0.035);
  };

  // ---------- the vaults ----------
  const SEG = 14;
  p.arches.forEach(x => {
    paint(W.gloss * 0.8);
    const [U0, V0, U1, V1] = W.vault.uv;
    for (let k = 0; k < SEG; k++) {
      const t0 = (k / SEG) * Math.PI,
        t1 = ((k + 1) / SEG) * Math.PI,
        A = arc(t0),
        B = arc(t1),
        v0 = V0 + ((V1 - V0) * (k % 3)) / 3,
        v1 = V0 + ((V1 - V0) * ((k % 3) + 1)) / 3,
        N = t => [-Math.cos(t) / HALF, -Math.sin(t) / RISE, 0];
      for (let z = FAR; z < NEAR - 1e-4; z += TILE) {
        const z1 = Math.min(NEAR, z + TILE),
          u1 = U0 + ((U1 - U0) * (z1 - z)) / TILE,
          na = N(t0),
          nb = N(t1),
          s = m.vert(x + A[0], A[1], z, ...na, U0, v0);
        m.vert(x + A[0], A[1], z1, ...na, u1, v0);
        m.vert(x + B[0], B[1], z1, ...nb, u1, v1);
        m.vert(x + B[0], B[1], z, ...nb, U0, v1);
        m.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
      }
    }
    // ribs that stand out from the vault: at the piers, and at both ends
    for (const z of [FAR + 0.12, -0.4, NEAR - 0.12])
      for (let k = 0; k < SEG; k++) {
        const A = arc((k / SEG) * Math.PI),
          B = arc(((k + 1) / SEG) * Math.PI),
          d = 0.94;
        trim();
        const a = [x + A[0] * d, SPRING + (A[1] - SPRING) * d],
          b = [x + B[0] * d, SPRING + (B[1] - SPRING) * d],
          w = z === -0.4 ? 0.5 : 0.24;
        m.quad([a[0], a[1], z - w / 2], [a[0], a[1], z + w / 2], [b[0], b[1], z + w / 2], [b[0], b[1], z - w / 2]);
        for (const s of [-1, 1]) {
          const q = [
            [x + A[0], A[1], z + (s * w) / 2],
            [a[0], a[1], z + (s * w) / 2],
            [b[0], b[1], z + (s * w) / 2],
            [x + B[0], B[1], z + (s * w) / 2],
          ];
          if (s > 0) m.quad(q[3], q[2], q[1], q[0]);
          else m.quad(...q);
        }
      }
  });

  // ---------- piers with the way through between them, and steel over it ----------
  for (const x of p.piers) {
    const a = x - PIER / 2,
      b = x + PIER / 2;
    for (const [z0, z1] of [
      [FAR, FAR + 0.75],
      [-0.95, 0.15],
      [NEAR - 0.3, NEAR],
    ]) {
      if (z1 < NEAR) wall([a, 0, z1], [1, 0, 0], PIER);
      if (z0 > FAR) wall([b, 0, z0], [-1, 0, 0], PIER);
      wall([b, 0, z1], [0, 0, -1], z1 - z0);
      wall([a, 0, z0], [0, 0, 1], z1 - z0);
      if (looks.wall === 1 && z0 === -0.95)
        for (let i = 0; i < 8; i++)
          m.set(i % 2 ? '#17151c' : '#e0a81c', 0.03, 0.4).box(x, 0.1 + i * 0.14, (z0 + z1) / 2, PIER + 0.05, 0.14, z1 - z0 + 0.05, 'dt');
    }
    // riveted girders
    m.set(...(looks.wall === 4 ? ['#1a1c2e', 0.01, 0.8] : looks.wall === 3 ? ['#3a2218', 0.01, 0.6] : ['#39424c', 0.01, 0.55]));
    for (const [z0, z1] of [
      [FAR + 0.75, -0.95],
      [0.15, NEAR - 0.3],
    ]) {
      const c = (z0 + z1) / 2,
        d = z1 - z0;
      m.box(x, 2.17, c, PIER, 0.045, d, '').box(x, 2.45, c, PIER, 0.05, d, '').box(x, 2.2, c, 0.08, 0.26, d, '');
      for (let z = z0 + 0.4; z < z1; z += 0.8) m.box(x, 2.2, z, PIER - 0.06, 0.26, 0.03, '');
    }
    trim(looks.wall === 4 ? 0.12 : 0.03);
    for (const s of [-1, 1]) m.box(x + s * (PIER / 2 + 0.005), 2.17, (FAR + NEAR) / 2, 0.015, 0.045, NEAR - FAR - 1.4, '');
  }

  // ---------- the two ends and the near wall ----------
  wall([L, 0, NEAR], [0, 0, -1], NEAR - FAR);
  wall([R, 0, FAR], [0, 0, 1], NEAR - FAR);
  for (const x of p.arches) {
    wall([x + HALF, 0, NEAR], [-1, 0, 0], HALF * 2);
    paint();
    const S = 12;
    for (let k = 0; k < S; k++) {
      // the half round over it, in strips
      const x0 = -HALF + (k / S) * HALF * 2,
        x1 = -HALF + ((k + 1) / S) * HALF * 2,
        y = q => SPRING + RISE * Math.sqrt(Math.max(0, 1 - (q / HALF) ** 2)),
        [U0, V0, U1, V1] = W.up.uv,
        u = q => U0 + ((U1 - U0) * ((q + HALF) % TILE)) / TILE,
        u0 = u(x0 + 1e-3),
        u1 = u0 + ((U1 - U0) * (x1 - x0)) / TILE,
        h0 = y(x0) - SPRING,
        h1 = y(x1) - SPRING,
        s = m.vert(x + x1, SPRING, NEAR, 0, 0, -1, Math.min(u1, U1), V0);
      m.vert(x + x0, SPRING, NEAR, 0, 0, -1, u0, V0);
      m.vert(x + x0, SPRING + h0, NEAR, 0, 0, -1, u0, V0 + (Math.min(h0, TILE) / TILE) * (V1 - V0));
      m.vert(x + x1, SPRING + h1, NEAR, 0, 0, -1, Math.min(u1, U1), V0 + (Math.min(h1, TILE) / TILE) * (V1 - V0));
      m.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }

  // ---------- the street side: a shutter in each arch, the big window over it ----------
  p.arches.forEach((x, i) => {
    const open = openAt(p, i),
      c = leak(i);
    for (const s of [-1, 1]) {
      wall([s < 0 ? x - HALF : x + 2.05, 0, FAR], [1, 0, 0], HALF - 2.05, 2.8);
      m.set('#2c2a34', 0.01, 0.5).box(x + s * 2.05, 0, FAR + 0.02, 0.12, 2.5, 0.2, 'd');
      m.set('#0e0d14', 0.01).quad(
        ...(s < 0
          ? [
              [x - 2.05, 0, FAR],
              [x - 2.05, 0, FAR - 0.4],
              [x - 2.05, 2.5, FAR - 0.4],
              [x - 2.05, 2.5, FAR],
            ]
          : [
              [x + 2.05, 0, FAR - 0.4],
              [x + 2.05, 0, FAR],
              [x + 2.05, 2.5, FAR],
              [x + 2.05, 2.5, FAR - 0.4],
            ]),
      );
    }
    // slats, and the light of the street in the gaps between them
    const worn = p.n === 1;
    for (let y = open, k = 0; y < 2.4; y += 0.105, k++) {
      m.set(worn ? (k % 5 === 2 ? '#6b5a50' : '#5d6470') : k % 2 ? '#7d8494' : '#6d7484', 0.015, worn ? 0.35 : 0.6).box(
        x,
        y,
        FAR - 0.05,
        4.05,
        0.093,
        0.03 + (k % 2) * 0.012,
        'd',
      );
      if (!open || k < 2 || worn)
        m.set(c, open ? 0.5 : 0.9).box(x + (r() - 0.5) * 0.4, y + 0.094, FAR - 0.055, 3.5 - r() * 0.8, 0.007, 0.01, 'dtlr');
    }
    m.set('#e0a81c', 0.04, 0.5).box(x, Math.max(0.02, open - 0.06), FAR - 0.04, 4.05, 0.07, 0.07, '');
    m.set('#3c3a48', 0.01, 0.6).box(x, 2.4, FAR - 0.02, 4.3, 0.4, 0.34, '');
    trim();
    m.box(x, 2.38, FAR + 0.16, 4.3, 0.035, 0.03, '').box(x, 2.78, FAR + 0.16, 4.5, 0.05, 0.05, '');
    if (!open) {
      m.set('#ffffff', 0.05, 0.3, 1).sign(P.no[i], x, 0.62, FAR - 0.018, 0.9);
      halo(x, 1.2, FAR + 0.12, 5, 2.6, c, 0.05);
      pool(x, FAR + 0.7, 4, 1.3, c, 0.12);
    } else {
      pool(x, FAR + 1.6, 4.4, 4.2, c, 0.1);
      halo(x, open * 0.5, FAR - 0.6, 5, open * 1.9, c, 0.07);
    }
    // the window: a frame of steel like a fan, thin glass that only shows as a shine
    m.set('#15141c', 0.01, 0.5);
    const foot = 2.82,
      rim = t => [Math.cos(t) * (HALF - 0.12), SPRING + Math.sin(t) * (RISE - 0.1)];
    for (let k = 0; k < 14; k++) {
      const A = rim(0.14 + (k / 14) * (Math.PI - 0.28)),
        B = rim(0.14 + ((k + 1) / 14) * (Math.PI - 0.28));
      m.bar([x + A[0], A[1], FAR], [x + B[0], B[1], FAR], 0.09);
      if (k % 2 === 1 && k < 13) {
        const C = [B[0] * 0.42, foot + (B[1] - foot) * 0.42];
        m.bar([x + C[0], C[1], FAR], [x + B[0], B[1], FAR], 0.035);
      }
    }
    for (let k = 0; k < 8; k++) {
      const q = t => [Math.cos(t) * (HALF - 0.12) * 0.42, foot + Math.sin(t) * (RISE - 0.42) * 0.42],
        A = q((k / 8) * Math.PI),
        B = q(((k + 1) / 8) * Math.PI);
      m.bar([x + A[0], A[1], FAR], [x + B[0], B[1], FAR], 0.035);
    }
    halo(x, 3.4, FAR - 0.3, 5.4, 2.2, c, 0.06);
  });

  street(m, g, P, p, r, halo);
  lights(m, g, p, looks.light, halo, pool);
  fittings(m, g, P, p, r, looks, halo, pool);
  return { m, g };
}

// ---------------------------------------------------------------- outside
function street(m, g, P, p, r, halo) {
  const half = (p.n * PITCH) / 2 + 7,
    S = 2.9;
  let k = 0;
  for (let x = -half; x < half; x += S, k++) {
    const c = x + S / 2,
      dark = ['#2a1c1a', '#1c1a26', '#26201c', '#1a2226'][k % 4],
      shop = k % 4 !== 3;
    m.set(dark, 0.02, 0.1).quad([x, 0, OUT], [x + S, 0, OUT], [x + S, 3.3, OUT], [x, 3.3, OUT]);
    m.set('#120e14', 0.01).box(c, 3.2, OUT + 0.2, S, 0.12, 0.55, '');
    if (shop) {
      m.set('#ffffff', 0.85, 0, 1).sign(P.shop[k % 3], c - 0.35, 0.55, OUT + 0.02, 1.9, 1.25);
      m.set('#ffcf8a', 0.7).box(c + 0.98, 0.1, OUT + 0.01, 0.62, 1.8, 0.02, 'd');
      m.set('#ffffff', 0.35, 0, 1).sign(P.noren, c + 0.98, 1.45, OUT + 0.06, 0.8);
      m.set(['#7a1c18', '#1c3a5a', '#2c4a2c'][k % 3], 0.1, 0.2).quad(
        [x + 0.1, 1.98, OUT + 0.75],
        [x + S - 0.1, 1.98, OUT + 0.75],
        [x + S - 0.1, 2.3, OUT + 0.02],
        [x + 0.1, 2.3, OUT + 0.02],
      );
      m.set('#ffffff', 1.5, 0, 1).sign(P.street[(k * 3 + 1) % 4 === 0 ? 7 : [1, 2, 3, 4][k % 4]], c - 0.2, 2.42, OUT + 0.08, 1.5, 0.6);
      halo(c, 1.2, OUT + 0.3, 3.4, 2.6, '#ffa050', 0.1);
      // a paper lantern at the door
      m.set('#ff5a2a', 1.7).cyl(c + 0.45, 1.62, OUT + 0.42, 0.13, 0.13, 0.34, 10);
      halo(c + 0.45, 1.8, OUT + 0.6, 0.9, 0.9, '#ff6a30', 0.25);
    } else {
      m.set('#3a3e48', 0.02, 0.4);
      for (let i = 0; i < 16; i++) m.box(c, 0.05 + i * 0.13, OUT + 0.02, 2.2, 0.11, 0.03, 'd');
      m.set('#dfeeff', 1.5).box(c - 0.55, 0.95, OUT + 0.46, 0.8, 0.8, 0.02, '');
      m.set('#b8232c', 0.12, 0.6).box(c - 0.55, 0.05, OUT + 0.25, 0.95, 1.85, 0.4);
      halo(c - 0.55, 1.3, OUT + 0.6, 2, 2, '#bcd8ff', 0.18);
    }
    if (k % 2 === 0) {
      // one that hangs out over the street
      const q = P.street[[0, 5, 6][((k / 2) % 3) | 0]];
      m.move(x + 0.12, 0, OUT + 0.5, 0.5);
      m.set('#100c12').box(0, 1.9, -0.03, 0.5, 1.35, 0.05, '');
      m.set('#ffffff', 1.7, 0, 1).sign(q, 0, 1.93, 0, 0.44, 1.28);
      m.pop();
      halo(x + 0.12, 2.5, OUT + 0.62, 1.7, 2.1, '#ff7a50', 0.12);
    }
    m.set('#2c2f38', 0.02, 0.3).box(c + 1.1, 2.62, OUT + 0.2, 0.55, 0.42, 0.3, '');
  }
  // the kerb, a pole with its wires, a bicycle leaning on it
  m.set('#4a4a55', 0.01, 0.2).box(0, 0, OUT + 1.0, half * 2, 0.1, 0.16);
  for (const x of p.arches.map(a => a + 1.35)) {
    m.set('#3a3438', 0.01, 0.15).cyl(x, 0, OUT + 1.35, 0.13, 0.1, 6, 10);
    m.set(...DARK);
    for (const y of [3.35, 3.62, 3.95])
      m.bar([x, y, OUT + 1.35], [x + PITCH, y - 0.06, OUT + 1.35], 0.022).box(x, y - 0.03, OUT + 1.35, 0.9, 0.06, 0.06, '');
    m.set('#e8e4da', 0.05, 0.5).cyl(x + 0.25, 3.0, OUT + 1.5, 0.17, 0.17, 0.42, 10);
  }
  {
    const x = p.arches[p.first] - 1.2,
      z = FAR - 1.15;
    m.set('#0c0b10', 0.01, 0.4);
    for (const s of [-0.5, 0.5])
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832,
          b = ((i + 1) / 16) * 6.2832;
        m.bar([x + s + Math.cos(a) * 0.31, 0.32 + Math.sin(a) * 0.31, z], [x + s + Math.cos(b) * 0.31, 0.32 + Math.sin(b) * 0.31, z], 0.03);
      }
    m.set('#b03a2c', 0.03, 0.6)
      .bar([x - 0.5, 0.32, z], [x - 0.15, 0.78, z], 0.035)
      .bar([x - 0.15, 0.74, z], [x + 0.36, 0.74, z], 0.035)
      .bar([x + 0.36, 0.86, z], [x + 0.5, 0.32, z], 0.035)
      .bar([x + 0.05, 0.3, z], [x + 0.36, 0.7, z], 0.035)
      .bar([x - 0.15, 0.86, z], [x + 0.05, 0.3, z], 0.035);
    m.set(...DARK)
      .box(x - 0.17, 0.86, z, 0.26, 0.06, 0.14, '')
      .bar([x + 0.34, 0.94, z - 0.25], [x + 0.34, 0.94, z + 0.25], 0.03);
  }
  // the other line on its own arches, and the city behind it
  m.set('#4a3530', 0.01, 0.1).box(0, 0, LINE, half * 2 + 20, 3.6, 2.6, 'd');
  m.set('#5a463e', 0.015, 0.15).box(0, 3.5, LINE, half * 2 + 20, 0.55, 3.0, '');
  m.set('#23222c', 0.01, 0.4);
  for (let x = -half - 8; x < half + 8; x += 1.4) m.box(x, 4.05, LINE + 1.4, 0.05, 0.62, 0.05, '');
  m.box(0, 4.62, LINE + 1.4, half * 2 + 18, 0.04, 0.05, '').box(0, 4.35, LINE + 1.4, half * 2 + 18, 0.03, 0.04, '');
  for (let x = -half - 4; x < half + 6; x += 7.5) {
    m.box(x, 4, LINE - 1.2, 0.18, 3.6, 0.18, '').box(x + 0.0, 7.3, LINE, 0.12, 0.12, 2.8, '');
    m.set('#ff3a2a', 2).box(x, 7.2, LINE + 1.35, 0.09, 0.09, 0.05, '');
    m.set('#23222c', 0.01, 0.4);
  }
  for (let i = 0, x = -half - 12; x < half + 12; i++) {
    const w = 5 + r() * 5,
      h = 9 + r() * 11,
      z = FAR - 17 - r() * 5;
    m.set(['#1a1a2c', '#22203a', '#161c2c'][i % 3], 0.9, i % 4, 2, r()).quad(
      [x, 0, z],
      [x + w, 0, z],
      [x + w, h, z],
      [x, h, z],
      [0, 0, Math.round(w / 1.5), Math.round(h / 1.5)],
    );
    if (i % 3 === 0) {
      m.set(NEONS[i % 5], 2).box(x + w / 2, h - 1.6, z + 0.1, w * 0.6, 0.14, 0.1, '');
      halo(x + w / 2, h - 1.5, z + 0.3, w * 1.6, 4, NEONS[i % 5], 0.12);
    }
    x += w + 0.4;
  }
}

/** The train on the other line: six cars of lit windows, its middle at x = 0. It is moved by js/home/den.js */
export function train() {
  const m = new Mesher(),
    LEN = 11;
  for (let c = 0; c < 6; c++) {
    const x = (c - 2.5) * (LEN + 0.35);
    m.set('#b9bec8', 0.05, 0.7).box(x, 4.35, LINE, LEN, 2.55, 2.3, '');
    m.set('#e8762a', 0.35, 0.5)
      .box(x, 5.0, LINE + 1.16, LEN, 0.2, 0.02, '')
      .box(x, 6.45, LINE + 1.16, LEN, 0.1, 0.02, '');
    m.set('#30323c', 0.01, 0.4).box(x, 6.9, LINE, LEN - 0.4, 0.2, 1.7, '');
    for (let i = 0; i < 8; i++) {
      const X = x - LEN / 2 + 0.75 + i * 1.36,
        door = i % 3 === 1;
      m.set('#ffe6b4', 2.3).box(X, door ? 4.6 : 5.3, LINE + 1.165, door ? 0.8 : 1.05, door ? 1.75 : 0.95, 0.02, '');
      // somebody on the way home
      if ((i * 7 + c * 3) % 4 < 2)
        m.set('#241a1e', 0.02)
          .box(X + 0.1, 5.3, LINE + 1.18, 0.3, 0.42, 0.01, '')
          .box(X + 0.1, 5.72, LINE + 1.18, 0.18, 0.2, 0.01, '');
    }
  }
  return m;
}

// ---------------------------------------------------------------- lamps of each look, as things
const BULBS = [-4.2, -0.4, 3.2];
function lights(m, g, p, look, halo, pool) {
  const cone = (x, z, r0, r1, y1, color, k) => {
    g.set(color, k, 2.4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.2832,
        b = ((i + 1) / 18) * 6.2832,
        q = (t, rr, y) => [x + Math.cos(t) * rr, y, z + Math.sin(t) * rr];
      g.quad(q(a, r0, 0.05), q(b, r0, 0.05), q(b, r1, y1), q(a, r1, y1));
    }
  };
  const under = (x, z, w, k, color, th) => {
    // a rib of light just under the vault
    for (let i = 0; i < 16; i++) {
      const A = arc((i / 16) * Math.PI),
        B = arc(((i + 1) / 16) * Math.PI),
        q = c => [x + c[0] * w, SPRING + (c[1] - SPRING) * w, z];
      m.set(color, k).bar(q(A), q(B), th, 5);
    }
  };
  p.arches.forEach((x, i) => {
    if (look === 0)
      for (const z of BULBS) {
        m.set(...DARK).bar([x, 4.24, z], [x, 3.1, z], 0.014);
        m.set('#28443a', 0.05, 0.6).cyl(x, 2.96, z, 0.24, 0.06, 0.14, 14, false);
        m.set('#ffcf88', 4.5).cyl(x, 2.9, z, 0.05, 0.045, 0.1, 10);
        halo(x, 2.95, z + 0.02, 1.5, 1.5, '#ffb060', 0.3);
        cone(x, z, 1.5, 0.2, 2.95, '#ffb868', 0.03);
        pool(x, z, 4, 4, '#ffb060', 0.06);
      }
    if (look === 1)
      for (const z of [-3.6, 0.2, 4.2])
        for (const s of [-0.85, 0.85]) {
          m.set('#d9dbe2', 0.08, 0.4).box(x + s, 3.32, z, 0.24, 0.06, 2.3, '');
          m.set(...DARK)
            .bar([x + s, 3.38, z - 0.8], [x + s, 3.95, z - 0.8], 0.012)
            .bar([x + s, 3.38, z + 0.8], [x + s, 3.95, z + 0.8], 0.012);
          for (const q of [-0.05, 0.05]) m.set('#dfeaff', 4.2).box(x + s + q, 3.28, z, 0.035, 0.035, 2.2, '');
          pool(x + s, z, 2.6, 4, '#bcd2ff', 0.05);
        }
    if (look === 2)
      for (const z of [-5.0, -2.9, 1.8, 4.4]) {
        under(x, z, 0.965, 2.6, '#fff0d4', 0.045);
        m.set('#2a3438', 0.01, 0.5);
        halo(x, 3.6, z, 5.6, 2.6, '#ffe2b0', 0.05);
      }
    if (look === 3) {
      const [a, b] = i % 2 ? ['#38d8ff', '#ff4a98'] : ['#ff4a98', '#38d8ff'];
      for (const z of [-4.9, -2.6, 2.0, 4.5]) under(x, z, 0.965, 3, z < -3 || (z > 0 && z < 3) ? a : b, 0.032);
      for (const s of [-1, 1]) {
        const c = s < 0 ? a : b;
        m.set(c, 3.2).box(x + s * (HALF - 0.05), SPRING + 0.06, (FAR + NEAR) / 2, 0.035, 0.035, NEAR - FAR - 0.8, '');
        g.set(c, 0.12, 0, 1);
        for (let z = FAR + 1.5; z < NEAR; z += 2.4) {
          const q = x + s * (HALF - 0.02),
            t = x + s * (HALF - 0.5);
          g.quad([q, 1.5, z + 1.8], [q, 1.5, z - 1.8], [t, 3.6, z - 1.8], [t, 3.6, z + 1.8]);
        }
      }
    }
    if (look === 4) {
      for (const s of [-1, 1]) {
        m.set('#b88a3c', 0.04, 0.9).box(x + s * (HALF - 0.09), SPRING - 0.02, (FAR + NEAR) / 2, 0.18, 0.05, NEAR - FAR - 0.6, '');
        m.set('#ffdca0', 2.1).box(x + s * (HALF - 0.06), SPRING + 0.035, (FAR + NEAR) / 2, 0.05, 0.02, NEAR - FAR - 0.8, '');
        for (let z = FAR + 1.2; z < NEAR; z += 1.9) {
          const q = x + s * (HALF - 0.03),
            t = x + s * (HALF - 0.62);
          g.set('#ffb860', 0.15, 0, 1).quad([q, 2.1, z + 1.5], [q, 2.1, z - 1.5], [t, 4.0, z - 1.5], [t, 4.0, z + 1.5]);
        }
      }
      for (const z of [-4.3, 4.6]) {
        // a ring of brass with small lamps
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * 6.2832,
            b = ((k + 1) / 12) * 6.2832,
            q = (t, y, rr = 0.55) => [x + Math.cos(t) * rr, y, z + Math.sin(t) * rr];
          m.set('#d8a94a', 0.2, 0.9).bar(q(a, 3.3), q(b, 3.3), 0.03);
          m.set('#ffe0a0', 3.6).cyl(...q(a, 3.31), 0.028, 0.02, 0.07, 6);
        }
        m.set('#d8a94a', 0.1, 0.9);
        for (let k = 0; k < 3; k++) m.bar([x + Math.cos(k * 2.09) * 0.55, 3.31, z + Math.sin(k * 2.09) * 0.55], [x, 4.1, z], 0.012);
        halo(x, 3.35, z, 2.2, 1.6, '#ffcf80', 0.16);
      }
    }
  });
}
/** Where the light of a look comes from: [x, y, z, colour, reach, power, how much it only shines down] */
export function lampsOf(p, look) {
  const out = [];
  p.arches.forEach((x, i) => {
    if (look === 0) for (const z of BULBS) out.push([x, 2.85, z, '#ffb468', 6.6, 1.35, 0]);
    if (look === 1) for (const z of [-3.2, 0.6, 4.4]) out.push([x + (z > 0 ? 0.7 : -0.7), 3.2, z, '#c6dcff', 7.5, 1.7, 0.15]);
    if (look === 2) for (const z of [-3.9, 1.0, 4.4]) out.push([x, 3.55, z, '#ffe8c4', 8, 2.15, 0]);
    if (look === 3) {
      const [a, b] = i % 2 ? ['#38d0ff', '#ff4a98'] : ['#ff4a98', '#38d0ff'];
      out.push(
        [x - 1.7, 2.9, -3.4, a, 7, 2.6, 0],
        [x + 1.7, 2.9, -1.6, b, 7, 2.4, 0],
        [x - 1.2, 3.1, 4.2, b, 7, 2.0, 0],
        [x + 0.6, 3.3, 1.0, '#ffe2d0', 7.5, 1.5, 0],
      );
    }
    if (look === 4)
      out.push([x - 1.4, 3.0, -3.8, '#ffd7a4', 8, 1.9, 0], [x + 1.4, 3.0, 0.6, '#ffe4c4', 8, 1.6, 0], [x, 3.2, 4.6, '#ffd7a4', 8, 1.45, 0]);
  });
  return out;
}

// ---------------------------------------------------------------- what each step brings with it
function fittings(m, g, P, p, r, looks, halo, pool) {
  const { L, R, n } = p,
    first = p.arches[p.first];
  // pipes along both ends, a meter, a tap: every railway arch has them
  m.set('#7a8290', 0.012, 0.6).bar([L + 0.11, 2.36, FAR + 0.8], [L + 0.11, 2.36, NEAR], 0.09, 8);
  m.set('#a4472e', 0.02, 0.5).bar([L + 0.1, 2.22, FAR + 0.8], [L + 0.1, 2.22, NEAR], 0.055, 7);
  m.set('#7a8290', 0.012, 0.6).bar([R - 0.11, 2.38, FAR + 0.8], [R - 0.11, 2.38, NEAR], 0.07, 8);
  m.set(...STEEL);
  for (let z = FAR + 1.4; z < NEAR; z += 2.2) m.box(L + 0.07, 2.15, z, 0.14, 0.3, 0.05, '').box(R - 0.07, 2.32, z, 0.14, 0.12, 0.05, '');
  m.set('#ffffff', 0.02, 0.2, 8);
  m.move(first - 2.27, 0, FAR + 0.03).sign(P.fire, 0, 1.5, 0, 0.36);
  m.pop();
  m.move(R - 0.02, 0, -6.05, -Math.PI / 2).sign(P.quiet, 0, 1.55, 0.02, 0.44);
  m.pop();
  // the extinguisher by the shutter
  m.set('#c22018', 0.04, 0.7).cyl(first + 2.28, 0.35, FAR + 0.14, 0.075, 0.075, 0.46, 12);
  m.set(...DARK).cyl(first + 2.28, 0.81, FAR + 0.14, 0.03, 0.03, 0.08, 8);

  if (n === 1) {
    // a leak and its bucket, crates, a chair with three legs, a sheet over something
    m.set('#6d8490', 0.02, 0.6).cyl(-1.75, 0, 3.7, 0.13, 0.17, 0.28, 14, false);
    m.set('#20303a', 0.05, 0.95).cyl(-1.75, 0.16, 3.7, 0.15, 0.15, 0.01, 14);
    const crate = (x, y, z, w, h, d, ry, c = '#8a6238') => {
      m.move(x, y, z, ry);
      m.set('#2a1c14', 0.01).box(0, 0.01, 0, w - 0.05, h - 0.04, d - 0.05, '');
      m.set(c, 0.015, 0.1);
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++)
          m.box(0, 0.02 + (k * h) / 3, (s * d) / 2, w, h / 3 - 0.03, 0.02, '').box(
            (s * w) / 2,
            0.02 + (k * h) / 3,
            0,
            0.02,
            h / 3 - 0.03,
            d,
            '',
          );
      m.pop();
    };
    crate(1.95, 0, -5.55, 0.7, 0.42, 0.5, 0.1);
    crate(1.9, 0.42, -5.6, 0.6, 0.36, 0.44, -0.2, '#7a5230');
    crate(-1.95, 0, -5.4, 0.62, 0.5, 0.62, 0.3, '#745030');
    m.set('#3c5a78', 0.02, 0.12);
    const cloth = [];
    for (let i = 0; i < 6; i++)
      cloth.push(
        Array.from({ length: 9 }, (_, k) => {
          const a = (k / 8) * 6.2832,
            q = 0.5 - i * 0.085 + Math.sin(a * 4 + i) * 0.03 * (6 - i) * 0.4;
          return [-1.85 + Math.cos(a) * q, i * 0.2 + (i === 5 ? -0.08 : 0), -4.15 - Math.sin(a) * q];
        }),
      );
    m.surface(cloth);
    for (let i = 0; i < 3; i++) m.set('#d8d2c0', 0.03, 0.1).box(2.1 - i * 0.02, 0, 3.9 + i * 0.32, 0.4, 0.3 + r() * 0.3, 0.28);
  }
  if (n >= 2) {
    // a line of steel shelves with tins on the wall beside the shutter
    m.set('#4a5870', 0.03, 0.5);
    for (const y of [1.45, 1.85]) m.box(L + 0.17, y, -5.45, 0.32, 0.03, 1.1, '');
    for (let i = 0; i < 9; i++)
      m.set(['#c8242c', '#e0a81c', '#2a62b8', '#e8e2d0', '#2c7a58'][(i * 3) % 5], 0.05, 0.5).cyl(
        L + 0.17,
        i < 5 ? 1.48 : 1.88,
        -5.88 + (i % 5) * 0.21,
        0.075,
        0.075,
        0.2,
        10,
      );
    // numbers for the bays, hung where the vault begins
    p.arches.forEach((x, i) => {
      m.set('#0f1016', 0.01, 0.6).box(x + 1.72, 2.52, -0.12, 0.5, 0.56, 0.06, '');
      m.set('#ffe0a0', 1.1, 0, 1).sign(P.no[i], x + 1.72, 2.55, -0.085, 0.36, 0.5);
      m.set(...DARK).bar([x + 1.72, 3.05, -0.12], [x + 1.72, 3.7, -0.12], 0.012);
    });
  }
  if (n >= 3) {
    // a rail along the vault with a hoist on it
    const x = p.arches[n - 2];
    m.set('#d8a21c', 0.03, 0.5)
      .box(x, 3.86, 0.6, 0.16, 0.03, 11.4, '')
      .box(x, 3.98, 0.6, 0.16, 0.03, 11.4, '')
      .box(x, 3.88, 0.6, 0.03, 0.12, 11.4, '');
    m.set('#c8242c', 0.05, 0.6).box(x, 3.55, 0.5, 0.26, 0.28, 0.4, '');
    m.set('#a9afbd', 0.03, 0.8);
    for (let i = 0; i < 12; i++) m.box(x + (i % 2 ? 0.012 : 0), 2.5 + i * 0.088, 0.5, 0.03, 0.07, 0.03, '');
    m.bar([x, 2.5, 0.5], [x + 0.09, 2.4, 0.5], 0.04, 6).bar([x + 0.09, 2.4, 0.5], [x, 2.32, 0.5], 0.04, 6);
    // bare stretches of wall get something to look at
    for (const [q, i] of [
      [p.arches[0] + 0.1, 0],
      [p.arches[n - 1] + (n > 3 ? -3.2 : 1.9), 1],
    ])
      if (Math.abs(q) < R - 0.6) framed(m, P.posters[i], q, 1.42, NEAR - 0.03, Math.PI, 0.72);
  }
  if (n >= 2) framed(m, P.posters[2], R - 0.03, 1.3, 6.75, -Math.PI / 2, 0.62);
  if (n >= 4) {
    // plants that like it here, a row of paper lanterns over the lounge
    for (const [x, z] of [
      [L + 0.55, -2.72],
      [3.65, NEAR - 0.5],
      [p.piers[0], 0.75],
    ])
      plant(m, r, x, z);
    for (let x = L + 1.2; x < R - 0.5; x += 1.55) {
      if (p.piers.some(q => Math.abs(q - x) < 0.4)) continue;
      const u = Math.min(...p.arches.map(a => Math.abs(x - a))),
        y = 2.62 + 0.9 * Math.sqrt(Math.max(0, 1 - (u / HALF) ** 2)) - 0.35;
      m.set(...DARK).bar([x, y + 0.36, NEAR - 0.5], [x, y + 0.9, NEAR - 0.5], 0.01);
      m.set('#ffb469', 1.5)
        .cyl(x, y, NEAR - 0.5, 0.11, 0.17, 0.12, 12, false)
        .cyl(x, y + 0.12, NEAR - 0.5, 0.17, 0.17, 0.12, 12, false)
        .cyl(x, y + 0.24, NEAR - 0.5, 0.17, 0.1, 0.12, 12, false);
      m.set('#1a1014', 0.01)
        .cyl(x, y + 0.35, NEAR - 0.5, 0.1, 0.1, 0.03, 10)
        .cyl(x, y - 0.03, NEAR - 0.5, 0.1, 0.1, 0.03, 10);
      halo(x, y + 0.18, NEAR - 0.35, 1.2, 1.2, '#ff9a50', 0.14);
    }
  }
  if (n === 5) {
    // over the turntable: two rings of light, one inside the other
    const [tx, tz] = TABLE;
    for (const [rr, y, k, c] of [
      [1.95, 3.42, 40, '#fff0d0'],
      [1.35, 3.7, 32, '#ffd890'],
    ])
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 6.2832,
          b = ((i + 1) / k) * 6.2832;
        m.set(c, 3.4).bar([tx + Math.cos(a) * rr, y, tz + Math.sin(a) * rr], [tx + Math.cos(b) * rr, y, tz + Math.sin(b) * rr], 0.05);
        m.set('#d8a94a', 0.1, 0.9).bar(
          [tx + Math.cos(a) * rr, y + 0.05, tz + Math.sin(a) * rr],
          [tx + Math.cos(b) * rr, y + 0.05, tz + Math.sin(b) * rr],
          0.07,
        );
      }
    g.set('#ffe2b0', 0.035, 2.4);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 6.2832,
        b = ((i + 1) / 28) * 6.2832,
        q = (t, rr, y) => [tx + Math.cos(t) * rr, y, tz + Math.sin(t) * rr];
      g.quad(q(a, 2.9, 0.05), q(b, 2.9, 0.05), q(b, 1.95, 3.4), q(a, 1.95, 3.4));
    }
  }
  // the floor of the lounge
  const rug = (x, z, w, d, cols) => {
    m.set(cols[0], 0.02, 0.02).box(x, 0, z, w, 0.018, d);
    m.set(cols[1], 0.03, 0.02).box(x, 0.004, z, w - 0.24, 0.018, d - 0.24, 'dlrfb');
    m.set(cols[2], 0.03, 0.02);
    for (let i = 0; i < 5; i++) m.box(x + (i - 2) * ((w - 0.6) / 5), 0.008, z, (w - 0.6) / 9, 0.018, d - 0.5, 'dlrfb');
  };
  if (n >= 2) rug(p.at.sofa.x, NEAR - 1.75, 3.0, 1.7, n >= 4 ? ['#5a1a24', '#7c2430', '#c79a4a'] : ['#23384a', '#2f4c62', '#c8b890']);
  // the crew's corner: a low round table and four places, whoever comes
  const { x, z } = p.crew;
  m.set('#2a1a14', 0.02, 0.5).cyl(x, 0, z, 0.06, 0.06, 0.5, 10);
  m.set(n >= 3 ? '#8a5230' : '#6a5038', 0.03, 0.5).cyl(x, 0.5, z, 0.48, 0.48, 0.045, 24);
  m.set('#d8d2c4', 0.05, 0.5)
    .cyl(x + 0.18, 0.545, z + 0.1, 0.045, 0.05, 0.08, 10)
    .cyl(x - 0.2, 0.545, z - 0.12, 0.045, 0.05, 0.08, 10);
  m.set('#b8862c', 0.12, 0.9).cyl(x + 0.05, 0.545, z - 0.18, 0.1, 0.1, 0.02, 14);
  // a bench round the corner with cushions, two stools, jackets on hooks, a dartboard, bottles: somebody is here most nights
  const plush = n >= 4 ? '#7c1c28' : n >= 2 ? '#24506a' : '#6a5a3c',
    seat = n >= 4 ? '#3a1c14' : '#5c3c24';
  m.set(seat, 0.02, 0.4)
    .box(L + 0.3, 0, z + 0.05, 0.56, 0.36, 2.5)
    .box(L + 1.55, 0, NEAR - 0.3, 1.9, 0.36, 0.56);
  m.set(plush, 0.025, n >= 4 ? 0.6 : 0.12);
  for (let i = 0; i < 4; i++)
    m.box(L + 0.32, 0.36, z - 0.88 + i * 0.62, 0.52, 0.12, 0.58).box(L + 0.11, 0.5, z - 0.88 + i * 0.62, 0.12, 0.4, 0.58);
  for (let i = 0; i < 3; i++)
    m.box(L + 0.92 + i * 0.62, 0.36, NEAR - 0.32, 0.58, 0.12, 0.52).box(L + 0.92 + i * 0.62, 0.5, NEAR - 0.11, 0.58, 0.4, 0.12);
  for (const [a, c] of [
    [0.4, '#c8442c'],
    [-0.75, '#d8a83c'],
  ]) {
    const sx = x + Math.cos(a) * 0.95,
      sz = z + Math.sin(a) * 0.95;
    m.set('#9aa0b0', 0.02, 0.8);
    for (let i = 0; i < 4; i++)
      m.bar(
        [sx + Math.cos(i * 1.57) * 0.19, 0, sz + Math.sin(i * 1.57) * 0.19],
        [sx + Math.cos(i * 1.57) * 0.1, 0.43, sz + Math.sin(i * 1.57) * 0.1],
        0.022,
      );
    m.set(c, 0.03, 0.5).cyl(sx, 0.43, sz, 0.17, 0.18, 0.07, 16);
  }
  m.set('#7a4a2c', 0.02, 0.4).box(L + 0.03, 1.5, z - 1.05, 0.03, 0.08, 1.0, '');
  ['#1c2c54', '#8a2430', '#2c4a3c'].forEach((c, i) => {
    const q = z - 1.38 + i * 0.33;
    m.set('#c79a4a', 0.08, 0.9).box(L + 0.08, 1.52, q, 0.08, 0.025, 0.025, '');
    m.set(c, 0.025, 0.2).surface([
      [
        [L + 0.05, 0.82, q + 0.16],
        [L + 0.17, 0.8, q],
        [L + 0.05, 0.82, q - 0.16],
      ],
      [
        [L + 0.05, 1.2, q + 0.15],
        [L + 0.2, 1.2, q],
        [L + 0.05, 1.2, q - 0.15],
      ],
      [
        [L + 0.05, 1.46, q + 0.09],
        [L + 0.13, 1.5, q],
        [L + 0.05, 1.46, q - 0.09],
      ],
    ]);
  });
  m.move(L + 1.5, 1.72, NEAR - 0.04, Math.PI);
  for (const [rr, c, k] of [
    [0.27, '#17131c', 0],
    [0.23, '#e8dcc0', 0.004],
    [0.17, '#c8242c', 0.008],
    [0.11, '#e8dcc0', 0.012],
    [0.05, '#2c8a58', 0.016],
  ]) {
    m.push(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    m.set(c, 0.12, 0.2).cyl(0, 0, 0, rr, rr, 0.03 + k, 24);
    m.pop();
  }
  for (const [a, b] of [
    [0.06, 0.04],
    [-0.12, 0.1],
    [0.02, -0.09],
  ])
    m.set('#ffd04a', 0.2, 0.7).bar([a, b, 0.04], [a + 0.01, b - 0.015, 0.16], 0.012);
  m.pop();
  if (n >= 2) framed(m, P.posters[0], L + 2.25, 1.28, NEAR - 0.03, Math.PI, 0.5);
  m.move(L + 0.02, 0, z, Math.PI / 2);
  m.set('#ffffff', 0.7, 0, 1).sign(P.crew, 0, 1.62, 0.04, 0.72);
  m.pop();
  g.set('#ffb35c', 0.12, 0, 1).quad([L + 0.06, 1.2, z + 1], [L + 0.06, 1.2, z - 1], [L + 0.06, 2.6, z - 1], [L + 0.06, 2.6, z + 1]);
  m.set(...DARK).bar([x, 1.95, z], [x, 3.6, z], 0.012);
  m.set(n >= 4 ? '#c89a3c' : '#2a5a48', 0.1, 0.8).cyl(x, 1.8, z, 0.26, 0.06, 0.16, 18, false);
  m.set('#ffe0a8', 3.4).cyl(x, 1.79, z, 0.06, 0.05, 0.05, 10);
  g.set('#ffc478', 0.05, 2.4);
  for (let i = 0; i < 16; i++) {
    const q = (a, rr, y) => [x + Math.cos((a / 16) * 6.2832) * rr, y, z + Math.sin((a / 16) * 6.2832) * rr];
    g.quad(q(i, 0.95, 0.5), q(i + 1, 0.95, 0.5), q(i + 1, 0.22, 1.82), q(i, 0.22, 1.82));
  }
  pool(x, z, 2.6, 2.6, '#ffb060', 0.09);
}
function framed(m, rect, x, y, z, ry, w) {
  const h = (w * rect.h) / rect.w;
  m.move(x, 0, z, ry);
  m.set('#17131c', 0.02, 0.6).box(0, y - 0.03, 0.012, w + 0.07, h + 0.06, 0.03, '');
  m.set('#ffffff', 0.12, 0.1, 1).sign(rect, 0, y, 0.032, w);
  m.pop();
}
function plant(m, r, x, z) {
  m.set('#7a3c28', 0.02, 0.3).cyl(x, 0, z, 0.17, 0.23, 0.36, 14);
  m.set('#1c1410').cyl(x, 0.34, z, 0.2, 0.2, 0.03, 14);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      h = 0.7 + r() * 0.75,
      q = 0.22 + r() * 0.35,
      tip = [x + Math.cos(a) * q * 1.5, 0.36 + h * 0.82, z + Math.sin(a) * q * 1.5],
      mid = [x + Math.cos(a) * q * 0.7, 0.36 + h, z + Math.sin(a) * q * 0.7],
      w = [-Math.sin(a) * 0.11, Math.cos(a) * 0.11];
    m.set(i % 3 ? '#1f6a44' : '#2f8a54', 0.05, 0.35).bar([x, 0.36, z], mid, 0.02);
    const base = [x + Math.cos(a) * q * 0.45, 0.36 + h * 0.8, z + Math.sin(a) * q * 0.45],
      l = [mid[0] + w[0], mid[1], mid[2] + w[1]],
      k = [mid[0] - w[0], mid[1], mid[2] - w[1]];
    m.tri(base, l, k).tri(k, l, tip).tri(base, k, l).tri(l, k, tip);
  }
}
