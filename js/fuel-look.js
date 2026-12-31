// How the petrol stations look, all of it built in code. One model per chain, used again at each of its stations (`buildStation`), the
// ground of each (`buildGround`), what stands round it there (`buildSite`), and the people (`buildStaff`).
// In the model's own space the kerb is z = 0 and the road lies towards +z: x runs along it, the forecourt goes in towards -z.
import { THREE, Atlas, Mesher, rng, lin, pick, nightMaterial, glowMaterial, glassMaterial, V3 } from './kit.js';
import { ROAD } from './net.js';
import { roadMaterial } from './road.js';
import * as K from './districts/quarters/common.js';
import { car } from './districts/quarters/shops.js';
import { CHAINS, DEEP, ISLAND, ROOF, kerb, lift } from './fuel.js';

const { PI, sin, cos, abs, max, min, round, floor } = Math,
  { px, disc, poly, T, TC, bands } = K;
const FACE = 10.5; // how far in the fronts of the office and the workshop stand
export const BACK = 15.4; // where the land ends

// ---------------------------------------------------------------- painted
/** The mark of a chain, in a square of side q: a sun coming up over the sea, or three waves */
function mark(g, chain, x, y, q) {
  const C = CHAINS[chain],
    u = q / 40;
  if (chain === 'akatsuki') {
    disc(g, C.main, x + q / 2, y + q / 2, q / 2);
    disc(g, C.second, x + q / 2, y + q * 0.6, q * 0.27);
    for (let i = 0; i < 7; i++) {
      const a = PI + (PI * (i + 0.5)) / 7;
      for (let k = 0; k < 6 * u; k++)
        px(g, C.second, x + q / 2 + cos(a) * (q * 0.33 + k), y + q * 0.6 + sin(a) * (q * 0.33 + k), 2.4 * u, 2.4 * u);
    }
    for (let i = 0; i < 3; i++) {
      const wy = y + q * (0.62 + i * 0.1),
        w = q * (0.43 - i * 0.06);
      px(g, i % 2 ? C.main : C.paper, x + q / 2 - w, wy, 2 * w, q * 0.055);
    }
    return;
  }
  disc(g, C.paper, x + q / 2, y + q / 2, q / 2);
  disc(g, '#0f3f6e', x + q / 2, y + q / 2, q / 2 - 1.6 * u);
  for (let i = 0; i < 3; i++)
    for (let k = -q * 0.42; k < q * 0.42; k++) {
      const wy = q * (0.42 + i * 0.17) + sin((k / q) * 11 + i * 1.7) * q * 0.06,
        r = (k / q) ** 2 + (wy / q - 0.5) ** 2;
      if (r < 0.19) px(g, [C.paper, C.main, C.second][i], x + q / 2 + k, y + wy, 1.5, q * 0.075);
    }
}
const NUM = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
/** A row of seven-segment figures */
function digits(g, s, x, y, h, on, off) {
  const w = h * 0.52,
    t = max(2, round(h * 0.13));
  for (const c of s) {
    const n = NUM[+c];
    [
      [t, 0, w - 2 * t, t],
      [0, t, t, h / 2 - 1.5 * t],
      [w - t, t, t, h / 2 - 1.5 * t],
      [t, h / 2 - t / 2, w - 2 * t, t],
      [0, h / 2 + t / 2, t, h / 2 - 1.5 * t],
      [w - t, h / 2 + t / 2, t, h / 2 - 1.5 * t],
      [t, h - t, w - 2 * t, t],
    ].forEach(([a, b, p, q], i) => px(g, n & (1 << i) ? on : off, x + a, y + b, p, q));
    x += w + t * 1.4;
  }
}
/** Everything painted for both chains, on one sheet. prices: [regular, high] of each station */
export function paint(stations) {
  const atlas = new Atlas(1024, { bold: true }),
    A = { atlas, board: {} };
  for (const id in CHAINS) {
    const C = CHAINS[id],
      a = (A[id] = {});
    // the front of the roof: mark, name, and the name again in Latin letters
    a.fascia = atlas.draw(460, 44, (g, w, h) => {
      px(g, C.paper, 0, 0, w, h);
      mark(g, id, 6, 3, 38);
      T(g, C.jp, 54, 3, C.main, 36);
      T(g, C.jp, 55, 3, C.main, 36);
      const s = C.name.toUpperCase();
      T(g, s, w - Atlas.measure(s, 28) - 10, 9, id === 'akatsuki' ? '#c8391e' : '#0f3f6e', 28);
      px(g, C.second, 54 + Atlas.measure(C.jp, 36) + 12, 20, w - 54 - Atlas.measure(C.jp, 36) - Atlas.measure(s, 28) - 34, 4);
    });
    a.top = atlas.draw(132, 132, (g, w, h) => {
      px(g, C.paper, 0, 0, w, h);
      px(g, C.main, 0, 0, w, 5);
      px(g, C.main, 0, h - 27, w, 27);
      mark(g, id, 24, 11, 86);
      TC(g, C.jp, w / 2, h - 24, C.paper, 20);
    });
    a.flags = ['満タン', '洗車', '灯油', 'オイル'].map((s, i) =>
      atlas.draw(26, 104, (g, w, h) => {
        px(g, i % 2 ? C.paper : C.main, 0, 0, w, h);
        px(g, i % 2 ? C.main : C.second, 0, 0, w, 9);
        px(g, i % 2 ? C.main : C.second, 0, h - 9, w, 9);
        const n = [...s].length,
          q = min(21, floor(80 / n));
        T(g, s, (w - q) / 2, 12 + (80 - n * q) / 2, i % 2 ? C.main : C.paper, q, true);
        T(g, s, (w - q) / 2 + 1, 12 + (80 - n * q) / 2, i % 2 ? C.main : C.paper, q, true);
      }),
    );
    a.office = atlas.draw(300, 96, (g, w, h) => {
      const r = rng(id === 'namima' ? 5 : 9);
      bands(g, w, h, ['#fff2d8', '#f6dfb4', '#e8c890', '#d8b078']);
      px(g, '#8a5a3a', 0, h - 7, w, 7);
      // shelves of oil and things for the glove box
      for (let i = 0; i < 3; i++) {
        px(g, '#7a4a30', 8, 30 + i * 19, 92, 3);
        K.goods(g, r, 10, 30 + i * 19, 90, [C.main, C.second, '#f4f0e8', '#2a5ad8', '#e8b030', '#3a3444'], [8, 14], 6);
      }
      // the clock, a calendar, a map of the city
      disc(g, '#3a2c28', 122, 18, 10);
      disc(g, '#fffdf4', 122, 18, 8);
      px(g, '#1a1014', 121, 12, 2, 7);
      px(g, '#1a1014', 122, 17, 5, 2);
      px(g, '#fffdf4', 110, 36, 24, 30);
      px(g, C.main, 110, 36, 24, 8);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) px(g, '#8a7a88', 112 + x * 3.6, 48 + y * 4, 2, 2);
      px(g, '#d8e8e0', 146, 14, 58, 44);
      for (let i = 0; i < 7; i++) px(g, i % 3 ? '#c8a070' : C.main, 148 + r() * 20, 18 + i * 5.6, 26 + r() * 10, 1);
      px(g, '#6a98c8', 184, 38, 18, 18);
      // counter, till, the small television, somebody behind it
      K.figure(g, 236, h - 12, C.suit, 1.25);
      disc(g, '#e8b890', 236, h - 54, 6);
      px(g, C.main, 229, h - 62, 14, 5);
      px(g, '#a86a40', 206, h - 36, 88, 30);
      px(g, '#c88850', 206, h - 38, 88, 4);
      px(g, '#4a4454', 262, h - 54, 22, 16);
      px(g, '#8af0ff', 265, h - 51, 13, 9);
      px(g, '#f4f0e8', 212, h - 46, 12, 8);
      T(g, 'レジ', 214, h - 27, '#fff2d8', 13);
    });
    a.poster = ['#ff8ac0', '#5ad0ff'].map((c, i) =>
      atlas.draw(48, 66, (g, w, h) => {
        bands(g, w, h, i ? ['#1a2a6a', '#3a5ab0', '#e88a9a', '#ffd08a'] : ['#ffd8a0', '#ff9a8a', '#c85aa0', '#5a3a8a']);
        disc(g, i ? '#ffe8b0' : '#fff4d8', 33, 20, 9);
        poly(g, '#12203a', [[0, 48], [14, 34], [25, 45], [36, 36], [48, 47], [48, 52], [0, 52]]); // prettier-ignore
        px(g, '#fffdf4', 0, 50, w, 16);
        TC(g, i ? '夏の海へ' : '冬じたく', w / 2, 52, C.main, 11);
      }),
    );
    a.duty = atlas.draw(218, 26, (g, w, h) => {
      px(g, C.main, 0, 0, w, h);
      T(g, 'オイル交換・タイヤ・洗車', 7, 4, C.paper, 17);
    });
    a.room = atlas.draw(150, 26, (g, w, h) => {
      px(g, id === 'akatsuki' ? '#7a1f14' : '#0f3f6e', 0, 0, w, h);
      T(g, '24時間営業', 9, 3, C.second, 19);
      px(g, C.second, 112, 5, 30, 16);
      T(g, 'OPEN', 114, 7, '#1a1420', 12);
    });
  }
  A.fire = atlas.sign('火気厳禁', { fg: '#fff4ec', bg: '#c8281c', frame: '#fff4ec', size: 20, pad: 6 });
  A.toilet = atlas.sign('お手洗い', { fg: '#eafcff', bg: '#1a4a8a', frame: '#eafcff', size: 14, pad: 4 });
  A.vend = [0, 1].map(i =>
    atlas.draw(40, 74, (g, w, h) => {
      const r = rng(i + 3);
      px(g, i ? '#2a5ad8' : '#e8402a', 0, 0, w, h);
      px(g, '#fffdf4', 3, 9, w - 6, 40);
      T(g, i ? 'お茶' : 'コーヒー', 4, 0, '#fffdf4', i ? 9 : 8);
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 6; x++)
          px(g, pick(r, ['#c8281c', '#2a5ad8', '#1a8a4a', '#e8a020', '#5a3a2a', '#f07a9a']), 5 + x * 5.2, 12 + y * 12.5, 4, 8);
      for (let x = 0; x < 6; x++) px(g, '#ffb040', 5 + x * 5.2, 45, 4, 2);
      px(g, '#1a1420', 6, 58, w - 12, 9);
      px(g, '#c8c4d0', 28, 51, 8, 5);
    }),
  );
  A.shutter = atlas.draw(64, 40, (g, w, h) => {
    for (let y = 0; y < h; y += 4) (px(g, '#8a90a4', 0, y, w, 2), px(g, '#6a7086', 0, y + 2, w, 1), px(g, '#4e5468', 0, y + 3, w, 1));
  });
  // the small bars beside the one in Lantern Row, and the two next to them
  A.bar = [
    ['やきとり 宵月', 'やきとり', '#ffe9c0', '#8a1c14'],
    ['おでん 夜風', 'おでん', '#fff4d8', '#1c3a6a'],
    ['立ち飲み 千鳥', '立ち飲み', '#ffe9c0', '#2a5a3a'],
    ['串かつ 福', '串かつ', '#1a1014', '#ffc23a'],
  ].map(([board, word, fg, bg], n) => ({
    board: atlas.draw(150, 26, (g, w, h) => {
      px(g, bg, 0, 0, w, h);
      px(g, fg, 2, 2, w - 4, 1);
      px(g, fg, 2, h - 3, w - 4, 1);
      TC(g, board, w / 2, 3, fg, 18);
    }),
    blade: atlas.draw(26, 96, (g, w, h) => {
      px(g, fg, 0, 0, w, h);
      px(g, bg, 2, 2, w - 4, h - 4);
      const q = min(21, floor(84 / [...word].length));
      T(g, word, (w - q) / 2, (h - q * [...word].length) / 2, fg, q, true);
    }),
    noren: [0, 1].map(i =>
      atlas.draw(30, 34, (g, w, h) => {
        px(g, bg, 0, 0, w, h);
        px(g, '#1a1014', 0, 0, w, 3);
        disc(g, fg, w / 2, 19, 10);
        TC(g, ['宵月', 'お酒', '千鳥', '大福'][n][i], w / 2, 11, bg, 14);
        px(g, '#1a1014', w - 1, 5, 1, h);
      }),
    ),
    room: atlas.draw(180, 96, (g, w, h) => {
      const r = rng(n + 31);
      bands(g, w, h, ['#6a3a20', '#a85a28', '#e89a48', '#ffcf80', '#e8a050']);
      for (let i = 0; i < 3; i++)
        (px(g, '#5a2c18', 8, 24 + i * 15, w - 16, 3),
          K.goods(g, r, 10, 24 + i * 15, w - 20, ['#e8dcc0', '#5a8a4a', '#c8402a', '#7a4a2a', '#f4e8d0'], [7, 12], 5));
      for (let i = 0; i < 9; i++) (px(g, '#fff4dc', 12 + i * 18, 4, 9, 17), px(g, '#8a1c14', 15 + i * 18, 6, 2, 12));
      for (const [u, col] of [[36, '#2a2a4a'], [82, '#f4f0e8'], [140, '#3a2430']]) K.figure(g, u, h - 8, col, 1.15); // prettier-ignore
      px(g, '#8a4a24', 0, h - 26, w, 26);
      px(g, '#c87a40', 0, h - 28, w, 4);
    }),
  }));
  for (const P of stations) {
    const C = CHAINS[P.chain];
    A.board[P.id] = atlas.draw(96, 120, (g, w, h) => {
      px(g, '#14101c', 0, 0, w, h);
      [
        ['レギュラー', P.yen, '#ff4a36'],
        ['ハイオク', P.yen + 18, '#ffb52a'],
        ['軽油', P.yen - 34, '#4ae07a'],
      ].forEach(([s, n, c], i) => {
        const y = 5 + i * 38;
        px(g, i ? '#241c30' : C.main, 3, y, w - 6, 13);
        T(g, s, 6, y, '#fffaf0', 12);
        digits(g, String(n), 30, y + 15, 19, c, '#2a1c26');
        T(g, '円', 78, y + 21, '#fffaf0', 12);
      });
    });
  }
  return A;
}

// ---------------------------------------------------------------- the station
const down = (m, x0, z0, x1, z1, y) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); // seen from below, z0 < z1
/** A wall of height h along points on the ground, seen from the outside when they run anticlockwise seen from above */
function band(m, pts, y0, y1) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = pts[i],
      [c, d] = pts[i + 1];
    m.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b]);
  }
}
/** The outline of the roof with round corners */
function outline(grow = 0) {
  const x = ROOF.x + 0.4 + grow,
    z0 = -ROOF.from + grow,
    z1 = -ROOF.to - 0.6 - grow,
    r = 0.9 + grow,
    pts = [];
  const corner = (cx, cz, a0) => {
    for (let i = 0; i <= 4; i++) {
      const a = a0 - (i / 4) * (PI / 2);
      pts.push([cx + cos(a) * r, cz + sin(a) * r]);
    }
  };
  corner(-x + r, z0 - r, PI);
  corner(x - r, z0 - r, PI / 2);
  corner(x - r, z1 + r, 0);
  corner(-x + r, z1 + r, -PI / 2);
  pts.push(pts[0]);
  return pts;
}
export const HOSES = [
  [-4.7, -4.1],
  [4.7, -4.1],
  [-4.7, -7.3],
  [4.7, -7.3],
];
const HOSE = ['#d83a2a', '#e8b428', '#2aa05a'];

/** One of the hanging units: a box under the ceiling, three reels with their hoses, each in its colour, and its figures */
function unit(m, g, x, z, C, r) {
  const y = ROOF.high;
  m.set('#d8d4dc', 0.3, 0.5).box(x, y - 0.62, z, 1.7, 0.62, 0.62, 't');
  m.set(C.main, 0.75, 0.4).box(x, y - 0.68, z, 1.74, 0.13, 0.66, 't');
  for (const e of [-1, 1]) {
    m.set('#0c0a12', 0.02).box(x, y - 0.47, z + e * 0.32, 1.24, 0.3, 0.03, '');
    for (let i = 0; i < 3; i++)
      m.set(['#ff4a36', '#ffb52a', '#4ae07a'][i], 2.2).box(x - 0.4 + i * 0.4, y - 0.41, z + e * 0.345, 0.28, 0.17, 0.02, 'l r t d');
  }
  HOSE.forEach((c, i) => {
    const u = x - 0.55 + i * 0.55,
      low = 2.55 + r() * 0.25;
    m.set('#4a4658', 0.1, 0.5).cyl(u, y - 0.86, z, 0.13, 0.16, 0.2, 8);
    // down, a loop, and up to the hook with the nozzle
    const pts = [[u, y - 0.8, z]];
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * PI;
      pts.push([u + sin(a) * 0.02, low + 0.55 - sin(a) * 0.55, z - 0.2 + cos(a) * 0.2]);
    }
    pts.push([u, 3.25, z - 0.4]);
    m.set(c, 0.16, 0.6).tube(pts, 0.035, 5);
    m.set('#1c1a24', 0.05, 0.6).box(u, 3.15, z - 0.4, 0.07, 0.3, 0.1, '');
    m.set(c, 0.25, 0.6).box(u, 3.38, z - 0.36, 0.09, 0.13, 0.2, '');
    m.set('#c8c8d4', 0.1, 0.9).bar([u, 3.18, z - 0.42], [u, 2.92, z - 0.5], 0.035);
    m.set('#4a4658', 0.05).bar([u, y - 0.7, z - 0.28], [u, 3.45, z - 0.4], 0.02);
  });
}
function tyre(m, x, y, z, r = 0.31) {
  m.push(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, y, z));
  m.set('#1c1b22', 0.03, 0.25).cyl(0, -0.1, 0, r, r, 0.2, 14);
  m.set('#3a3846', 0.05, 0.3).cyl(0, 0.1, 0, r * 0.6, r * 0.55, 0.012, 12);
  m.pop();
}
/** The lamps under the roof do most of the work: what the colours glow by themselves is only what comes back from the walls */
function shaded(m) {
  const { set } = m;
  m.set = (c, e = 0, gloss, mode = 0, seed) => set.call(m, c, mode ? e * 0.72 : e < 1.6 ? e * 0.3 : e * 0.6, gloss, mode, seed);
  return m;
}
/** A whole station of one chain: {m: solid, g: glow, w: panes} */
export function buildStation(chain, A) {
  const C = CHAINS[chain],
    a = A[chain],
    m = shaded(new Mesher()),
    g = new Mesher(),
    w = new Mesher(),
    r = rng(chain === 'akatsuki' ? 21 : 84),
    Y = ROOF.high,
    paper = lin(C.paper);

  // ---- the roof
  const edge = outline(),
    lip = outline(0.05),
    T0 = Y - 0.02,
    T1 = Y + 1.24;
  m.set(C.paper, 0.5, 0.35);
  band(m, edge, T0, T1);
  m.set(C.main, 1.0, 0.3);
  band(m, lip, Y + 0.02, Y + 0.17);
  m.set(C.second, 1.5);
  band(m, lip, Y + 0.21, Y + 0.27);
  m.set(C.main, 0.9, 0.3);
  band(m, lip, T1 - 0.13, T1 + 0.03);
  // its name on the front, the mark on both ends
  m.set('#ffffff', 0.62, 0, 1).sign(a.fascia, 0, Y + 0.29, -ROOF.from + 0.07, (0.8 * a.fascia.w) / a.fascia.h, 0.8);
  for (const e of [-1, 1]) {
    m.move(e * (ROOF.x + 0.47), 0, -(ROOF.from + ROOF.to) / 2, (e * PI) / 2);
    m.set('#ffffff', 0.62, 0, 1).sign(a.fascia, 0, Y + 0.29, 0, (0.8 * a.fascia.w) / a.fascia.h, 0.8);
    m.pop();
  }
  m.set('#2a2834', 0.02);
  for (let i = 1; i + 2 < edge.length; i++)
    m.tri([edge[0][0], T1, edge[0][1]], [edge[i][0], T1, edge[i][1]], [edge[i + 1][0], T1, edge[i + 1][1]]);
  // seen from below: boards with a joint between them, and the lights let into them
  const x1 = ROOF.x + 0.36,
    za = -ROOF.to - 0.55,
    zb = -ROOF.from - 0.04;
  m.set('#4a4854', 0.25);
  down(m, -x1, za, x1, zb, Y - 0.005);
  const nx = 10,
    nz = 4,
    dx = (2 * x1) / nx,
    dz = (zb - za) / nz;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const u = -x1 + i * dx,
        v = za + j * dz,
        near = (i % 3 === 1 ? 1 : 0) + (j === 1 || j === 2 ? 0.4 : 0);
      m.set(paper, 0.62 + near * 0.16 + r() * 0.05, 0.3);
      down(m, u + 0.03, v + 0.03, u + dx - 0.03, v + dz - 0.03, Y - 0.03);
    }
  for (const i of [1, 4, 5, 8])
    for (let j = 0; j < nz; j++) {
      const u = -x1 + (i + 0.5) * dx,
        v = za + (j + 0.5) * dz;
      m.set('#8a8896', 0.5).box(u, Y - 0.1, v, 1.5, 0.08, 0.92, 't');
      m.set(C.light, 3.1);
      down(m, u - 0.66, v - 0.38, u + 0.66, v + 0.38, Y - 0.11);
      m.set('#fff', 1.2);
      for (const e of [-0.22, 0.22]) down(m, u - 0.66, v + e - 0.01, u + 0.66, v + e + 0.01, Y - 0.115);
    }
  g.set(C.light, 0.2, 0, 1);
  for (const x of [-6.6, 0, 6.6]) K.pool(g, x, -5.8, 11, 11, C.light, 0.05, Y - 0.35); // light in the damp air under it
  // posts: two at the back, two on the kerbstones
  for (const x of [-7.4, 7.4]) {
    m.set('#ece8ee', 0.3, 0.4).box(x, -0.8, -DEEP - 0.35, 0.42, Y + 0.8, 0.42, 't d');
    m.set(C.main, 0.6, 0.4).box(x, 0.2, -DEEP - 0.35, 0.45, 1.05, 0.45, 'd');
    m.set(C.second, 0.7, 0.4).box(x, 1.31, -DEEP - 0.35, 0.45, 0.09, 0.45, '');
  }
  const I = ISLAND;
  for (const x of [-1.7, 1.7]) {
    m.set('#ece8ee', 0.3, 0.5).cyl(x, -0.6, -I.d - 0.18, 0.13, 0.13, Y + 0.6, 10, false);
    m.set(C.main, 0.6, 0.4).cyl(x, 0.95, -I.d - 0.18, 0.15, 0.15, 0.45, 10, true);
  }
  for (const [x, z] of HOSES) unit(m, g, x, z, C, r);

  // ---- the kerbstones in the opening: yellow and black round the edge, low bushes, a lamp in them
  m.set('#a8a4ae', 0.12).box(0, -0.5, -I.d, I.hx * 2 - 0.1, 0.84, I.hd * 2 - 0.1);
  for (let i = 0; i < 12; i++) {
    const x = -I.hx + ((i + 0.5) * 2 * I.hx) / 12;
    m.set(i % 2 ? '#1c1a22' : '#f0b820', i % 2 ? 0.03 : 0.5, 0.3);
    m.box(x, 0.02, -I.d + I.hd - 0.03, (2 * I.hx) / 12, 0.28, 0.06, 'd l r').box(
      x,
      0.02,
      -I.d - I.hd + 0.03,
      (2 * I.hx) / 12,
      0.28,
      0.06,
      'd l r',
    );
  }
  for (const e of [-1, 1]) m.set('#f0b820', 0.5, 0.3).box(e * (I.hx - 0.03), 0.02, -I.d, 0.06, 0.28, 2 * I.hd, 'd');
  for (let i = 0; i < 17; i++) {
    const x = -2.3 + (i / 16) * 4.6,
      q = 0.2 + r() * 0.13;
    m.set(['#2c5a3a', '#234c34', '#3a6c40'][i % 3], 0.2).cyl(x, 0.33, -I.d + (r() - 0.5) * 0.4, q, q * 0.45, 0.3 + r() * 0.16, 6);
    if (r() < 0.6)
      m.set(pick(r, ['#ff7ab0', '#ffd0e0', '#ff5a8a']), 0.55).box(x + r() * 0.1, 0.66 + r() * 0.08, -I.d + 0.1, 0.09, 0.06, 0.09, 'd');
  }
  // ropes of little flags from the roof to the posts of the way in
  for (const e of [-1, 1]) {
    const A0 = [e * 9.2, Y + 0.1, -ROOF.from],
      A1 = [e * 11.55, 3.1, -0.85],
      n = 9;
    let last = A0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        p = [0, 1, 2].map(k => A0[k] + (A1[k] - A0[k]) * t);
      p[1] -= sin(t * PI) * 0.35;
      m.set('#8a8494', 0.1).bar(last, p, 0.015);
      const q = [0, 1, 2].map(k => (last[k] + p[k]) / 2);
      m.set([C.main, C.second, '#f4f0e8', '#2a8ad8'][i % 4], 0.7);
      m.tri([last[0], last[1], last[2]], [q[0], q[1] - 0.3, q[2]], [p[0], p[1], p[2]]).tri(
        [p[0], p[1], p[2]],
        [q[0], q[1] - 0.3, q[2]],
        [last[0], last[1], last[2]],
      );
      last = p;
    }
    m.set('#d8d4dc', 0.2, 0.5).cyl(e * 11.55, 0, -0.85, 0.045, 0.045, 3.2, 6);
  }

  // ---- the office: a lit room behind glass
  const oz = -FACE,
    od = BACK - FACE - 0.2,
    H = 3.55;
  const wall = (x, z, wd, h, d, col, e, y = 0) => m.set(col, e, 0.15).box(x, y, z, wd, h, d);
  // shell: left x -11.4 to -1.2
  const L = -11.4,
    R = -1.1,
    M = (L + R) / 2,
    W = R - L;
  wall(M, oz - od + 0.1, W, H, 0.2, '#e4d8c8', 0.08, -0.6);
  wall(L + 0.1, oz - od / 2, 0.2, H + 0.6, od, '#e8e2e6', 0.2, -0.6);
  wall(R - 0.1, oz - od / 2, 0.2, H + 0.6, od, '#e8e2e6', 0.2, -0.6);
  // inside
  m.set('#c8a880', 0.75).quad([L + 0.2, 0.16, oz], [R - 0.2, 0.16, oz], [R - 0.2, 0.16, oz - 3.1], [L + 0.2, 0.16, oz - 3.1]);
  m.set('#fff4e0', 1.0);
  down(m, L + 0.2, oz - 3.1, R - 0.2, oz, 2.78);
  m.set('#ffffff', 1.15, 0, 1).quad(
    [L + 0.2, 0.16, oz - 3.05],
    [R - 0.2, 0.16, oz - 3.05],
    [R - 0.2, 2.78, oz - 3.05],
    [L + 0.2, 2.78, oz - 3.05],
    a.office.uv,
  );
  for (const x of [L + 0.21, R - 0.21])
    m.set('#f0d8b0', 0.85).quad(
      ...(x < M
        ? [[x, 0.16, oz], [x, 0.16, oz - 3.1], [x, 2.78, oz - 3.1], [x, 2.78, oz]] // prettier-ignore
        : [[x, 0.16, oz - 3.1], [x, 0.16, oz], [x, 2.78, oz], [x, 2.78, oz - 3.1]]), // prettier-ignore
    );
  for (const x of [L + 2.4, M, R - 2.4]) {
    m.set('#fffaf0', 3).box(x, 2.68, oz - 1.5, 2.1, 0.06, 0.2, 't');
  }
  // two armchairs, a low table with an ashtray, a rack of cans, a paraffin stove
  for (const [x, ry] of [
    [L + 3.1, 0.5],
    [L + 5.2, -0.5],
  ]) {
    // prettier-ignore
    m.move(x, 0.16, oz - 1.5, ry);
    m.set('#8a3a2a', 0.5, 0.4)
      .box(0, 0, 0, 0.8, 0.42, 0.75)
      .box(0, 0.42, -0.3, 0.8, 0.5, 0.18)
      .box(-0.36, 0.42, 0, 0.12, 0.2, 0.7)
      .box(0.36, 0.42, 0, 0.12, 0.2, 0.7);
    m.pop();
  }
  m.set('#c89a60', 0.6, 0.5).box(L + 4.15, 0.16, oz - 1.1, 0.8, 0.4, 0.5);
  m.set('#d8dce8', 0.6, 0.8).cyl(L + 4.1, 0.56, oz - 1.1, 0.09, 0.11, 0.05, 8);
  for (let y = 0; y < 3; y++)
    for (let i = 0; i < 6; i++)
      m.set(pick(r, [C.main, C.second, '#f4f0e8', '#2a5ad8']), 0.75, 0.6).box(
        L + 0.62 + i * 0.25,
        0.3 + y * 0.55,
        oz - 0.55,
        0.19,
        0.3,
        0.15,
      );
  for (let y = 0; y < 3; y++) m.set('#b8b0bc', 0.5).box(L + 1.25, 0.26 + y * 0.55, oz - 0.55, 1.7, 0.04, 0.3, '');
  // front: sill, mullions, door, posters on the panes, head with the lit line
  m.set('#d8d2da', 0.42, 0.3).box((L + R - 1.5) / 2, -0.6, oz + 0.02, W - 1.5, 1.05, 0.12);
  for (let i = 0; i <= 5; i++) {
    const x = L + 0.1 + ((W - 1.7) * i) / 5;
    m.set('#7a7688', 0.2, 0.6).box(x, 0.45, oz + 0.02, 0.08, 2.4, 0.1, 'd');
  }
  m.set('#7a7688', 0.2, 0.6).box(M, 1.95, oz + 0.02, W, 0.06, 0.08, '');
  for (const x of [R - 1.55, R - 0.12]) m.box(x, 0, oz + 0.02, 0.09, 2.85, 0.12);
  m.set('#ffd070', 1.1).box(R - 0.42, 1.0, oz + 0.1, 0.05, 0.45, 0.05, '');
  a.poster.forEach((p, i) => m.set('#ffffff', 0.8, 0, 1).sign(p, L + 2.1 + i * 3.4, 0.62, oz + 0.07, 0.85));
  w.set('#ffffff').quad([L + 0.1, 0.45, oz + 0.06], [R - 1.6, 0.45, oz + 0.06], [R - 1.6, 2.8, oz + 0.06], [L + 0.1, 2.8, oz + 0.06]);
  w.quad([R - 1.5, 0.1, oz + 0.05], [R - 0.15, 0.1, oz + 0.05], [R - 0.15, 2.8, oz + 0.05], [R - 1.5, 2.8, oz + 0.05]);
  m.set(C.paper, 0.4, 0.3).box(M, 2.82, oz - 0.05, W + 0.2, 0.95, 0.5, '');
  m.set(C.main, 1.1).box(M, 2.84, oz + 0.22, W + 0.2, 0.1, 0.04, '');
  m.set('#ffffff', 1.2, 0, 1).sign(a.room, L + 2.4, 3.07, oz + 0.215, 3.2);
  m.set('#ffffff', 0.9, 0, 1).sign(A.toilet, R - 0.95, 3.12, oz + 0.215, 1.25);
  m.set('#4a4654', 0.03).box(M, 3.55, oz - od / 2, W, 0.2, od);
  m.set('#8a8694', 0.05)
    .box(L + 2.5, 3.75, oz - 2.6, 1.2, 0.8, 0.9)
    .box(L + 5.2, 3.75, oz - 3, 0.9, 0.6, 0.6);

  // ---- the workshop: one door up with a car on the lift, one down
  const l2 = -0.05,
    r2 = 11.4,
    m2 = (l2 + r2) / 2,
    w2 = r2 - l2,
    H2 = 4.25;
  wall(l2 + 0.1, oz - od / 2, 0.2, H2 + 0.6, od, '#dcd6de', 0.16, -0.6);
  wall(r2 - 0.1, oz - od / 2, 0.2, H2 + 0.6, od, '#dcd6de', 0.16, -0.6);
  wall(m2, oz - od + 0.1, w2, H2, 0.2, '#b8b0ac', 0.4, -0.6);
  m.set('#5a5662', 0.35, 0.5).quad(
    [l2 + 0.2, 0.14, oz],
    [r2 - 0.2, 0.14, oz],
    [r2 - 0.2, 0.14, oz - od + 0.2],
    [l2 + 0.2, 0.14, oz - od + 0.2],
  );
  m.set('#d8d8dc', 0.6);
  down(m, l2 + 0.2, oz - od + 0.2, r2 - 0.2, oz, 3.42);
  for (const x of [2.6, 4.7]) m.set('#f4fbff', 3).box(x, 3.3, oz - 2.2, 0.14, 0.08, 3.2, 't');
  m.set('#dcd6de', 0.32, 0.2)
    .box(m2, -0.6, oz - 0.02, 0.5, 4.1, 0.3)
    .box(m2, 3.3, oz - 0.02, w2, 0.95, 0.3, '');
  m.set(C.main, 1.1).box(m2, 3.32, oz + 0.15, w2, 0.09, 0.04, '');
  m.set('#ffffff', 1.15, 0, 1).sign(a.duty, m2, 3.5, oz + 0.135, 5.4);
  // the door that is down, with the bottom rail
  m.set('#ffffff', 0.34, 0, 1);
  const sx0 = m2 + 0.25,
    sx1 = r2 - 0.2;
  for (let k = 0; k < 2; k++)
    m.quad([sx0 + ((sx1 - sx0) * k) / 2, 0.2, oz - 0.02], [sx0 + ((sx1 - sx0) * (k + 1)) / 2, 0.2, oz - 0.02], [sx0 + ((sx1 - sx0) * (k + 1)) / 2, 3.3, oz - 0.02], [sx0 + ((sx1 - sx0) * k) / 2, 3.3, oz - 0.02], A.shutter.uv); // prettier-ignore
  m.set('#3a3846', 0.1, 0.5).box((sx0 + sx1) / 2, 0.08, oz, sx1 - sx0, 0.14, 0.1);
  mark3(m, A, chain, (sx0 + sx1) / 2, 1.2, oz + 0.01);
  // the lift and what is on it
  const cx = 2.85;
  for (const e of [-1, 1]) {
    m.set('#e8b020', 0.55, 0.5).box(cx + e * 1.45, 0.14, oz - 2.5, 0.26, 2.9, 0.32);
    m.set('#3a3846', 0.2, 0.5)
      .box(cx + e * 0.95, 1.42, oz - 2.1, 0.9, 0.1, 0.12, '')
      .box(cx + e * 0.95, 1.42, oz - 2.9, 0.9, 0.1, 0.12, '');
  }
  m.move(cx, 1.5, oz - 2.5, PI);
  car(m, chain === 'akatsuki' ? 'kagero' : 'suisei', chain === 'akatsuki' ? '#e8e4f0' : '#2a6ac8');
  m.pop();
  // tool chests, drums, a bench with a lamp, tyres on the wall
  for (const [x, col] of [
    [0.55, '#c8281c'],
    [5.05, '#c8281c'],
  ]) {
    // prettier-ignore
    m.set(col, 0.45, 0.6).box(x, 0.14, oz - 3.9, 0.7, 1, 0.5);
    for (let i = 0; i < 4; i++) m.set('#e8e4ec', 0.4, 0.8).box(x, 0.36 + i * 0.2, oz - 3.64, 0.5, 0.03, 0.03, '');
  }
  for (let i = 0; i < 4; i++) tyre(m, 1.5 + i * 0.72, 2.95, oz - 4.45, 0.3);

  // ---- along the front, on the metre the cars do not use
  const F = -DEEP - 0.62;
  // tyres in a rack
  for (let y = 0; y < 2; y++) {
    m.set(C.main, 0.4, 0.5).box(-10.1, 0.3 + y * 0.74, F - 0.12, 2.6, 0.05, 0.42, '');
    for (let i = 0; i < 9; i++) {
      m.push(new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(-11.2 + i * 0.275, 0.66 + y * 0.74, F - 0.12));
      m.set('#201f27', 0.07, 0.35).cyl(0, -0.105, 0, 0.32, 0.32, 0.21, 14);
      if (i === 8) m.set('#4a4856', 0.1).cyl(0, -0.115, 0, 0.19, 0.19, 0.01, 12);
      m.pop();
    }
  }
  for (const x of [-11.38, -8.82]) m.set(C.main, 0.4, 0.5).box(x, 0.1, F - 0.12, 0.05, 1.9, 0.42);
  // vending machines before the wall between office and workshop
  A.vend.forEach((v, i) => {
    const x = -0.98 + i * 0.98;
    m.set(i ? '#2a5ad8' : '#e8402a', 0.35, 0.5).box(x, 0.1, F - 0.18, 0.92, 1.78, 0.6);
    m.set('#ffffff', 1.35, 0, 1).sign(v, x, 0.14, F + 0.125, 0.9, 1.7);
    K.halo(g, x, 1.1, F + 0.35, 2.4, 2.6, i ? '#a8c8ff' : '#ffd8c0', 0.1);
  });
  // a stand of oil cans, a bucket with squeegees, the red box of the fire extinguisher, the air hose
  for (let y = 0; y < 3; y++)
    for (let i = 0; i < 4 - y; i++)
      m.set([C.main, C.second, C.main][y], 0.5, 0.7).cyl(6.35 + (i + y / 2) * 0.27, 0.1 + y * 0.32, F, 0.12, 0.12, 0.3, 9);
  m.set('#c8281c', 0.6, 0.5).box(10.6, 0.1, F, 0.6, 0.95, 0.4);
  m.set('#ffffff', 0.8, 0, 1).sign(A.fire, 10.0, 1.35, oz + 0.02, 1.9);
  m.set('#2a5ad8', 0.4, 0.5).cyl(5.75, 0.1, F, 0.17, 0.21, 0.36, 10, false);
  m.set('#c89a60', 0.3)
    .bar([5.7, 0.2, F], [5.62, 1.35, F - 0.1], 0.03)
    .bar([5.8, 0.2, F], [5.95, 1.3, F - 0.12], 0.03);
  m.set('#2a2834', 0.2)
    .box(5.62, 1.33, F - 0.1, 0.4, 0.06, 0.05, '')
    .box(5.95, 1.28, F - 0.12, 0.36, 0.06, 0.05, '');
  m.set('#e8e4ec', 0.4, 0.5).cyl(8.3, 0.1, F, 0.05, 0.05, 1.2, 6).cyl(8.3, 1.3, F, 0.2, 0.2, 0.12, 12);
  m.set('#e8602a', 0.3, 0.5).tube([[8.3, 1.2, F], [8.5, 0.5, F + 0.05], [8.8, 0.18, F], [9.1, 0.2, F - 0.05]], 0.02, 4); // prettier-ignore
  // light on the ground and in the air
  K.pool(g, 0, -5.8, 27, 17, C.light, 0.05, 0.34);
  K.pool(g, 0, 3.4, 24, 9, C.light, 0.07, 0.1);
  K.halo(g, 0, 4.2, -1, 32, 12, C.light, 0.045);
  K.halo(g, M, 1.6, oz + 0.7, W + 3, 4.4, '#ffdca0', 0.07);
  return { m, g, w };
}
function mark3(m, A, chain, x, y, z) {
  m.set('#ffffff', 0.5, 0, 1).sign(A[chain].top, x, y, z, 1.35);
}

// ---------------------------------------------------------------- the tall sign, one per station for its own prices
export function buildPole(m, g, P, A, x) {
  const C = CHAINS[P.chain],
    top = A[P.chain].top,
    z = -1.75;
  m.set('#b8b4c0', 0.12, 0.5).box(x, -0.8, z, 0.34, 9.2, 0.34);
  m.set(C.main, 0.5, 0.4).box(x, 0, z, 0.38, 1.1, 0.38);
  // read by whoever comes along the road: its faces look both ways
  m.set('#d8d4de', 0.2, 0.5).box(x, 6.05, z, 0.42, 2.65, 2.62, '');
  m.set('#2a2634', 0.05, 0.5).box(x, 3.1, z, 0.36, 2.72, 2.14, '');
  m.set(C.second, 2.2).box(x, 5.92, z, 0.46, 0.06, 2.66, '');
  for (const e of [-1, 1]) {
    m.move(x + e * 0.225, 0, z, (e * PI) / 2);
    m.set('#ffffff', 1.3, 0, 1).sign(top, 0, 6.12, 0, 2.5, 2.5);
    m.pop();
    m.move(x + e * 0.195, 0, z, (e * PI) / 2);
    m.set('#ffffff', 1.55, 0, 1).sign(A.board[P.id], 0, 3.16, 0, 2.06, 2.6);
    m.pop();
    K.halo(g, x + e * 0.5, 6.2, z, 6, 8, C.light, 0.09, PI / 2);
  }
}
/** An upright flag on its pole */
export function flag(m, rect, x, z, ry) {
  m.move(x, 0, z, ry);
  m.set('#e8e4ec', 0.25, 0.4).cyl(-0.36, 0, 0, 0.022, 0.022, 2.75, 5).bar([-0.36, 2.7, 0], [0.36, 2.7, 0], 0.025);
  m.set('#8a8694', 0.1).box(-0.36, 0, 0, 0.4, 0.1, 0.3);
  m.set('#ffffff', 0.62, 0, 1).sign(rect, 0, 0.62, 0.01, 0.66, 2.06, true);
  m.pop();
}

// ---------------------------------------------------------------- the ground
/** Wet concrete with the light of the roof on it. Drawn from where the place lies in the station's own space, so it follows the road's bend */
const SURFACE = `vec2 fq=vP.xz-uFr.xy; float X=dot(fq,uFr.zw),d=fq.x*uFr.w-fq.y*uFr.z; float walk=0.,paint=0.; vec3 pc=vec3(0.);
  float under=smoothstep(-.5,.5,10.-abs(X))*smoothstep(-.5,.5,d-1.6)*smoothstep(-.4,.4,10.3-d);
  float slab=smoothstep(.75,.95,d); vec3 con=vec3(.155,.15,.158)*(.72+.34*n2+.3*(n3-.5)*(1.-smoothstep(4.,16.,dist)));
  float jx=abs(fract(X/3.3+.5)-.5)*3.3,jd=abs(fract((d-.9)/2.9+.5)-.5)*2.9,fj=max(fwidth(jx),fwidth(jd)); con*=1.-.55*(1.-smoothstep(.012,.02+fj,min(jx,jd)));
  float oil=smoothstep(.6,.78,vnoise(vP.xz*.8+3.1))*smoothstep(3.6,2.,abs(abs(X)-4.7)); con*=1.-.42*oil; alb=mix(alb*1.15,con,slab);
  float gr=band(d,.78,.15); alb=mix(alb,mix(vec3(.2,.2,.22),vec3(.012),step(.5,fract(X*8.))),gr*smoothstep(26.,8.,dist)); alb=mix(alb,vec3(.1),gr*smoothstep(8.,26.,dist));
  float a1=band(d,2.72,.13)*step(abs(X),9.4),a2=band(d,3.0,.05)*step(abs(X),9.4),a3=band(d,9.05,.1)*step(abs(X),9.4);
  float ar=0.; { vec2 q=vec2(abs(X)-7.1,X<0.?d-1.55:1.75-d); float f=fwidth(q.x)+fwidth(q.y); ar=max((1.-smoothstep(.1,.1+f,abs(q.x)))*step(-.75,q.y)*step(q.y,.2),(1.-smoothstep(0.,f,abs(q.x)-max(0.,(.75-q.y)*.55)))*step(.15,q.y)*step(q.y,.75)); }
  float ring=band(length(vec2(abs(X)-4.7,d-5.7)),1.02,.045)*step(3.,abs(X));
  pc=uMain*a1+uSec*max(a2,ar)+vec3(.62)*max(a3,ring); paint=clamp(a1+a2+a3+ar+ring,0.,1.)*(.78+.22*n2)*(1.-.5*smoothstep(.55,.75,n3)); alb=mix(alb,pc*.62,paint);`;
const PUDDLE = `inTun=max(inTun,under); pud=mix(pud,max(pud*.8,.92*smoothstep(.36,.62,n1*.55+n2*.3+.12)),under); wet=mix(wet,.86,under*slab);
  { float ox=max(abs(X)-9.4,0.),od=max(max(1.8-d,d-10.),0.),k=1./(1.+.1*(ox*ox+od*od)); sg+=alb*uLit*k*(.75+.12*sin(X*1.3)*sin(d*1.1));
    float off=1.-.62*uRefOn; { vec3 rr=normalize(reflect(R,normalize(vec3((n2-.5)*.07,1.,(vnoise(vP.zx*2.7+9.)-.5)*.07)))); float t=(4.9-(vP.y-uFy))/max(rr.y,.03); vec2 h=fq+rr.xz*t; float hx=dot(h,uFr.zw),hd=h.x*uFr.w-h.y*uFr.z; float on=step(abs(hx),9.9)*step(1.6,hd)*step(hd,10.2); float gx=abs(fract((hx+10.)/2.-.5)-.5)*2.,lx=step(gx,.7)*step(abs(abs(abs(hx)-4.)-3.),1.2),lz=step(abs(fract((hd-1.6)/2.16)-.5)*2.16,.4);
      sg+=off*uLit*on*(.42+2.4*lx*lz)*(.06+.85*pow(1.-clamp(rr.y,0.,1.),3.))*mix(.5,1.,pud)*wet*(1.-.4*paint)*3.; } }`;
/** The forecourt's own piece of ground. matrix: the station's place */
export function buildGround(P, matrix) {
  const R = ROAD[P.road],
    C = CHAINS[P.chain],
    k = kerb(P),
    q = P.side,
    mat = roadMaterial({ kind: 'street', surface: SURFACE, puddle: PUDDLE, bare: 'under' }, R.path, []),
    e = matrix.elements;
  mat.uniforms.uEnds = { value: new THREE.Vector2(-1e6, 1e6) };
  mat.uniforms.uFr = { value: new THREE.Vector4(e[12], e[14], e[0], e[2]) };
  mat.uniforms.uFy = { value: e[13] };
  mat.uniforms.uMain = { value: V3(...lin(C.main)) };
  mat.uniforms.uSec = { value: V3(...lin(C.second)) };
  mat.uniforms.uLit = { value: V3(...C.light) };
  mat.fragmentShader = 'uniform vec4 uFr; uniform float uFy; uniform vec3 uMain,uSec,uLit; ' + mat.fragmentShader;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -4;
  mat.userData.kept = true;
  const rows = [0, 0.35, 0.7, 1.2, 2, 3, 4, 5.5, 7.5, 10, 12.5, BACK],
    half = P.L + 0.12,
    n = 18,
    p = [],
    u = [],
    nn = [],
    i = [],
    v = V3();
  for (let a = 0; a <= n; a++) {
    const ds = -half + (2 * half * a) / n;
    rows.forEach(d => {
      R.path.pos(P.s + ds, q * (k + d), 0, v);
      const y = lift(P, ds, d);
      p.push(v.x, v.y + y, v.z);
      u.push(d, ds);
      nn.push(0, 1, 0);
    });
    if (a)
      for (let j = 0; j + 1 < rows.length; j++) {
        const A0 = (a - 1) * rows.length + j,
          B0 = A0 + rows.length;
        q > 0 ? i.push(A0, A0 + 1, B0, A0 + 1, B0 + 1, B0) : i.push(A0, B0, A0 + 1, A0 + 1, B0, B0 + 1);
      }
  }
  const geo = new THREE.BufferGeometry(),
    F = (a, b) => new THREE.Float32BufferAttribute(a, b);
  geo.setAttribute('position', F(p, 3));
  geo.setAttribute('normal', F(nn, 3));
  geo.setAttribute('uv', F(u, 2));
  geo.setAttribute('wide', F(new Array(u.length).fill(20), 2));
  geo.setIndex(i);
  return new THREE.Mesh(geo, mat);
}

// ---------------------------------------------------------------- what stands round it
/** A wall of blocks beside or behind the land, with a cap and a stripe of the chain */
function blockwall(m, x0, z0, x1, z1, h, C, y = 0) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    ry = Math.atan2(-(z1 - z0), x1 - x0),
    n = max(1, round(L / 2));
  m.move((x0 + x1) / 2, y, (z0 + z1) / 2, ry);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + ((i + 0.5) * L) / n;
    m.set(i % 2 ? '#8e8a94' : '#96929c', 0.13).box(x, -1, 0, L / n - 0.03, h + 1, 0.16);
  }
  m.set('#6e6a76', 0.08).box(0, h, 0, L + 0.1, 0.1, 0.26, '');
  m.set(C.main, 0.4, 0.3).box(0, h - 0.62, 0, L, 0.26, 0.19, 'l r');
  m.set(C.second, 0.4, 0.3).box(0, h - 0.33, 0, L, 0.08, 0.19, 'l r');
  m.pop();
}
/** A narrow house in the room that is left beside a station, with a small bar open to the street: x0 to x1 along the kerb, its front at z */
function narrow(m, g, x0, x1, z, r, A, n) {
  const w = x1 - x0,
    x = (x0 + x1) / 2,
    D = 9.6,
    h = n ? 16.8 : 13.4,
    c = { m, d: new Mesher(), g, r };
  if (w < 0.8) return;
  m.building(x, 3.4, z - D / 2, w, h - 3.4, D, { wall: n ? '#4a3a40' : '#3c4050', style: n ? 1 : 4, seed: 0.31 + n * 0.4, cw: 1.7 });
  m.set('#2a2026', 0.05).box(x, 0, z - D / 2 - 0.9, w, 3.4, D - 1.8);
  if (w > 3) bar(c, x, z, w, A, n);
}
/** The front of a small bar, w wide. deep: how far its room goes in; next to nothing where it is hung before a house that stands there */
function bar(c, x, z, w, A, n, deep = 1.7) {
  const { m, g } = c,
    inner = w - 0.7,
    s = A.bar[n];
  K.sub(c, x, 0.16, z, 0, () => {
    K.recess(c, inner, 2.7, deep, s.room, { e: 0.62 });
    K.posts(c, w, 3.3, '#5a3424', 0.35, 0.12);
    m.set('#5a3424', 0.12).box(0, 2.7, 0.02, w, 0.55, 0.2, '');
    // the split curtain, two stools, a crate, three lanterns, the board over the door, the sign for whoever drives by
    for (let i = 0; i < 4; i++) K.panel(m, s.noren[i % 2], -1.45 + i * 0.74, 1.72, -0.75 + i * 0.74, 2.5, 0.06, 0.55);
    if (deep > 1)
      for (const u of [-1.2, -0.2, 0.9])
        m.set('#c8302a', 0.35, 0.4).cyl(u, 0.55, -0.55, 0.17, 0.17, 0.08, 9).set('#8a8494', 0.1).cyl(u, 0, -0.55, 0.03, 0.03, 0.55, 6);
    m.set('#e8b020', 0.25)
      .box(inner / 2 - 0.4, 0, 0.3, 0.5, 0.32, 0.36)
      .box(inner / 2 - 0.4, 0.33, 0.3, 0.5, 0.32, 0.36);
    const k = w > 7 ? 5 : 3;
    for (let i = 0; i < k; i++) {
      const u = -inner / 2 + 0.35 + (i * (inner - 0.7)) / (k - 1);
      K.lantern(m, u, 2.02, 0.42, 0.2, 0.52, '#ff4a2a', 1.1);
      K.halo(g, u, 2.3, 0.7, 1.9, 1.9, '#ff6a3a', 0.14);
    }
    K.plate(c, s.board, 0, 3.35, 0.2, 0.72, { max: w - 0.6, e: 1.05 });
    K.blade(c, s.blade, n % 2 ? w / 2 - 0.35 : -w / 2 + 0.35, 5.2, 3.2, { e: 1.1, col: n % 2 ? '#ffb040' : '#ff5a4a', halo: 0.12 });
    K.pool(g, 0, 1.6, w + 2, 4, '#ff9a50', 0.12, 0.06);
  });
}
/** What is a station's own: {m, g}. Local space as the model's. gap: [from, to], how far the houses were taken out along the kerb */
export function buildSite(P, A, kind) {
  const m = new Mesher(),
    g = new Mesher(),
    r = rng(round(P.s)),
    C = CHAINS[P.chain],
    a = A[P.chain],
    L = P.L;
  buildPole(m, g, P, A, L + 0.75);
  // flags along the opening
  const x = L + 0.45;
  flag(m, a.flags[0], -x, -0.6, 0.5);
  flag(m, a.flags[1], -x - 0.1, -2.2, 0.35);
  flag(m, a.flags[2], x + 1.6, -0.6, -0.4);
  const W = L + 0.25;
  if (kind.land) {
    // out in the open: a bed of made-up land with its own walls
    const y0 = -(kind.deep || 5);
    m.set('#5c5a68', 0.06);
    const H = -y0 - 0.02;
    m.box(0, y0, -BACK / 2 - 0.3, 2 * W + 0.9, H + 0.02, BACK, 'd t');
    for (let i = 0; i <= 12; i++) m.set('#6c6a78', 0.08).box(-W - 0.35 + (i * (2 * W + 0.7)) / 12, y0, -BACK - 0.36, 0.4, H, 0.25, 'd');
    m.set('#7e7a88', 0.12).box(0, -0.06, -BACK - 0.36, 2 * W + 1.2, 0.3, 0.5, 'd');
  }
  if (kind.rail) {
    // a white rail instead of walls, so that one sees past
    m.set('#e4e0ea', 0.26, 0.4);
    const post = (x, z) => m.box(x, 0, z, 0.09, 1.02, 0.09);
    for (const e of [-1, 1]) {
      for (let z = -1.1; z > -BACK; z -= 2.05) post(e * W, z);
      for (const y of [0.5, 0.98]) m.box(e * W, y, -BACK / 2 - 0.5, 0.08, 0.08, BACK - 1, '');
    }
    for (let q = -W; q <= W + 0.01; q += W / 6) post(q, -BACK);
    for (const y of [0.5, 0.98]) m.box(0, y, -BACK, 2 * W, 0.08, 0.08, '');
  } else {
    for (const e of [-1, 1]) blockwall(m, e * W, -0.9, e * W, -BACK, 2.1, C);
    blockwall(m, -W, -BACK, W, -BACK, 3.2, C);
  }
  if (kind.gap) {
    const z = kind.front || -4.65;
    narrow(m, g, kind.gap[0], -W - 0.15, z, r, A, 0);
    narrow(m, g, W + 1.35, kind.gap[1], z, r, A, 1);
    // the houses on both sides of those lost the front they shared with the ones taken away: they get one of their own
    for (const [i, [x0, x1]] of (kind.fronts || []).entries())
      bar({ m, d: new Mesher(), g, r }, (x0 + x1) / 2, z + 0.22, x1 - x0, A, 2 + i, 0.18);
  }
  return { m, g };
}
/** The cones and bars across the opening, while the forecourt cannot be used */
export function buildCones(P) {
  const m = new Mesher(),
    n = 9;
  for (let i = 0; i < n; i++) {
    const x = -P.L + 0.8 + ((2 * P.L - 1.6) * i) / (n - 1);
    m.set('#1c1a22', 0.03).box(x, 0.02, -0.75, 0.42, 0.05, 0.42);
    m.set('#ff5a24', 0.34, 0.3).cyl(x, 0.07, -0.75, 0.15, 0.03, 0.66, 10);
    m.set('#f8f4ee', 0.5).cyl(x, 0.33, -0.75, 0.107, 0.077, 0.17, 10, false);
    if (i)
      for (let k = 0; k < 6; k++)
        m.set(k % 2 ? '#1c1a22' : '#f0b820', k % 2 ? 0.05 : 0.4, 0.4).box(
          x - ((2 * P.L - 1.6) / (n - 1)) * ((k + 0.5) / 6),
          0.62,
          -0.75,
          (2 * P.L - 1.6) / (n - 1) / 6,
          0.05,
          0.05,
          '',
        );
  }
  return m;
}

// ---------------------------------------------------------------- the people
const SKIN = '#e8b890';
/** One attendant in pieces that move: {body, arm, leg, can} as Meshers, each round its own joint */
export function buildStaff(chain) {
  const C = CHAINS[chain],
    suit = C.suit;
  const body = new Mesher(), // from the hip up
    arm = new Mesher(), // from the shoulder down
    leg = new Mesher(); // from the hip down
  body.set(suit, 0.3, 0.2).cyl(0, 0, 0, 0.155, 0.185, 0.36, 10).cyl(0, 0.36, 0, 0.185, 0.14, 0.17, 10);
  body.set(C.second, 0.45, 0.2).cyl(0, -0.02, 0, 0.162, 0.16, 0.05, 10, false);
  body.set(C.paper, 0.45).box(0, 0.12, 0.165, 0.035, 0.34, 0.03, '').box(0.085, 0.33, 0.165, 0.09, 0.05, 0.02, '');
  body.set(C.paper, 0.45).cyl(0, 0.51, 0, 0.085, 0.07, 0.05, 8, false);
  body.set(SKIN, 0.3).cyl(0, 0.53, 0, 0.052, 0.052, 0.08, 8, false);
  // head: a round of rings, hair, the cap with its peak
  const ring = (y0, r0, y1, r1) => body.cyl(0, y0, 0, r0, r1, y1 - y0, 10, false);
  ring(0.59, 0.065, 0.63, 0.098);
  ring(0.63, 0.098, 0.72, 0.106);
  ring(0.72, 0.106, 0.79, 0.095);
  body.set('#1c1418', 0.06).box(0, 0.64, -0.055, 0.2, 0.13, 0.12, '');
  body.set('#1c1418', 0.05).box(-0.038, 0.695, 0.1, 0.018, 0.024, 0.012, '').box(0.038, 0.695, 0.1, 0.018, 0.024, 0.012, '');
  body.set('#b86a58', 0.2).box(0, 0.642, 0.096, 0.036, 0.01, 0.012, '');
  body.set(C.main, 0.42, 0.2).cyl(0, 0.755, 0, 0.116, 0.112, 0.055, 10, false).cyl(0, 0.81, 0, 0.112, 0.07, 0.045, 10);
  body.set(C.main, 0.35, 0.3).box(0, 0.757, 0.14, 0.17, 0.018, 0.13, '');
  body.set(C.paper, 0.7).box(0, 0.775, 0.113, 0.07, 0.04, 0.012, '');
  arm.set(suit, 0.3, 0.2).cyl(0, -0.29, 0, 0.044, 0.058, 0.31, 7).cyl(0, -0.52, 0, 0.038, 0.045, 0.24, 7);
  arm.set('#fbf8f2', 0.55).cyl(0, -0.62, 0, 0.034, 0.042, 0.11, 7);
  leg.set(suit, 0.27, 0.2).cyl(0, -0.44, 0, 0.066, 0.088, 0.46, 8).cyl(0, -0.82, 0, 0.056, 0.066, 0.39, 8);
  leg.set('#16141c', 0.05, 0.5).box(0, -0.9, 0.035, 0.105, 0.085, 0.25);
  return { body, arm, leg };
}
export function buildCan() {
  const m = new Mesher();
  m.set('#d8281c', 0.4, 0.6).box(0, -0.36, 0, 0.17, 0.34, 0.3, '');
  m.set('#ffd040', 0.5).box(0.088, -0.27, 0, 0.01, 0.13, 0.17, '').box(-0.088, -0.27, 0, 0.01, 0.13, 0.17, '');
  m.set('#a81c14', 0.3, 0.6)
    .box(0, 0, 0, 0.04, 0.03, 0.24, '')
    .box(0, -0.03, -0.1, 0.04, 0.05, 0.03, '')
    .box(0, -0.03, 0.1, 0.04, 0.05, 0.03, '');
  m.set('#e8c040', 0.4, 0.8).bar([0, -0.05, 0.13], [0, 0.08, 0.27], 0.035);
  return m;
}
export const materials = A => ({ night: nightMaterial({ map: A.atlas.tex }), people: nightMaterial() });
const once = {};
/** The panes and the glow of all stations share one material each */
export const panes = () => (once.panes ||= hold(glassMaterial({ alpha: 0.12 })));
export const glow = () => (once.glow ||= hold(glowMaterial()));
const hold = m => ((m.userData.kept = true), m);
