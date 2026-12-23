// Downtown's two garages and its car dealer, built at the kerb in the stretches shoplots.js keeps free for them.
// Each is its own two meshes (solid and additive light) and the dealer one pane of glass, drawn only when it is near.
// The lot frame: x along the street (the viewer's right), +z out to the road, y = 0 the pavement, z = 0 the front line.
// Nothing stands in front of z = 0 below head height: the pavement and the road stay clear.
import { THREE, Atlas, Mesher, nightMaterial, glowMaterial, glassMaterial, lin, rng } from '../../kit.js';
import { buildCar } from '../../fleet.js';
import * as K from './common.js';
import { LOTS } from './shoplots.js';

const Y = 0.16,
  NEAR = 420, // metres: further off, a shop is not drawn
  RY = { s: 0, e: Math.PI / 2 };
const { px, disc, poly, T, TC } = K;

// three.js takes random numbers to name what it makes: ours come from our own, so the game's sequence is untouched
let seed = 11;
const own = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function quietly(make) {
  const theirs = Math.random;
  Math.random = own;
  try {
    return make();
  } finally {
    Math.random = theirs;
  }
}

/** What differs between the two garages */
const GARAGE = {
  'garage-akiba': {
    wall: '#3c4466',
    trim: '#20243a',
    neon: '#40e8ff',
    second: '#ff3aa8',
    lamp: '#cfe6ff',
    light: '#dff2ff',
    lantern: false,
    board: { bg: '#101a34', fg: '#e8fbff', frame: '#40e8ff' },
    car: ['tsubame', '#e8d020'],
    lift: 1.35,
    upper: ['電装部品', '車高調整'],
    words: ['車検', '板金', 'オイル'],
  },
  'garage-shimbashi': {
    wall: '#6e3a2c',
    trim: '#2c1a18',
    neon: '#ff9a3c',
    second: '#ff4a2a',
    lamp: '#ffb060',
    light: '#ffe0b0',
    lantern: true,
    board: { bg: '#2c1210', fg: '#ffe8c0', frame: '#d09040' },
    car: ['momo', '#c83028'],
    lift: 0.42,
    upper: ['板金塗装', '夜間受付'],
    words: ['車検', '塗装', 'タイヤ'],
  },
};

// ---------- painting ----------
function paint(atlas) {
  const r = rng(77);
  const signBoard = (name, jp, { bg, fg, frame }) =>
    atlas.draw(270, 52, (g, w, h) => {
      px(g, frame, 0, 0, w, h);
      px(g, bg, 2, 2, w - 4, h - 4);
      TC(g, jp, w / 2, 6, fg, 24);
      TC(g, name.toUpperCase(), w / 2, 33, frame, 16);
    });
  const tall = (t, { bg, fg, frame }) =>
    atlas.draw(28, 22 * [...t].length + 10, (g, w, h) => {
      px(g, frame, 0, 0, w, h);
      px(g, bg, 2, 2, w - 4, h - 4);
      T(g, t, 4, 6, fg, 20, true);
    });
  const toolWall = accent =>
    atlas.draw(276, 126, (g, w, h) => {
      px(g, '#c8c4b4', 0, 0, w, h);
      for (let y = 4; y < 90; y += 6) for (let x = 4; x < w; x += 6) px(g, '#98948a', x, y);
      px(g, accent, 0, 0, w, 5);
      // spanners, largest first
      for (let i = 0; i < 9; i++) {
        const x = 10 + i * 9,
          len = 34 - i * 2;
        px(g, '#3a3e48', x, 16, 3, len);
        disc(g, '#3a3e48', x + 1, 15, 3);
        disc(g, '#3a3e48', x + 1, 16 + len, 3);
        px(g, '#c8c4b4', x, 11, 3, 3);
      }
      // hammers and saw
      for (let i = 0; i < 3; i++) {
        px(g, '#8a5a30', 100 + i * 12, 18, 3, 26 + i * 4);
        px(g, '#30323c', 95 + i * 12, 14, 13, 7);
      }
      poly(g, '#8890a0', [
        [138, 20],
        [182, 24],
        [182, 30],
        [138, 40],
      ]);
      px(g, '#8a3020', 180, 20, 10, 16);
      // a coiled air hose and a clock
      for (const rad of [17, 13, 9]) {
        disc(g, '#c83828', 212, 34, rad);
        disc(g, '#c8c4b4', 212, 34, rad - 2);
      }
      disc(g, '#20222c', 252, 24, 13);
      disc(g, '#f8f4e8', 252, 24, 11);
      px(g, '#20222c', 251, 15, 2, 10);
      px(g, '#20222c', 252, 23, 7, 2);
      // a calendar with the sea on it
      px(g, '#f8f4e8', 238, 46, 30, 38);
      px(g, '#3a78c0', 240, 48, 26, 14);
      px(g, '#f0c060', 240, 62, 26, 6);
      disc(g, '#f8e080', 258, 53, 3);
      for (let y = 71; y < 82; y += 3) for (let x = 241; x < 264; x += 4) px(g, '#484450', x, y, 2, 1);
      // notice
      px(g, '#f8f4e8', 110, 56, 66, 22);
      px(g, '#1e7a48', 112, 58, 62, 18);
      TC(g, '安全第一', 143, 59, '#ffffff', 16);
      // shelves of tins and boxes
      for (const [y, lo, hi] of [
        [104, 8, 15],
        [124, 10, 17],
      ]) {
        K.goods(g, r, 4, y, w - 8, ['#c83028', '#e0a020', '#2868b0', '#3a3a44', '#e8e4d8', '#2a8a50'], [lo, hi], 9);
        px(g, '#4a4248', 0, y, w, 3);
      }
    });
  /** the whole floor in one picture: concrete, lines and oil */
  const floor = (w, d, line) =>
    atlas.draw(w * 20, d * 20, (g, W, H) => {
      px(g, '#77737a', 0, 0, W, H);
      for (let i = 0; i < 900; i++) px(g, r() < 0.5 ? '#6a666e' : '#85818a', r() * W, r() * H, 2 + r() * 3, 1 + r() * 2);
      for (let x = 0; x < W; x += 60) px(g, '#5a5660', x, 0, 1, H);
      for (let y = 0; y < H; y += 60) px(g, '#5a5660', 0, y, W, 1);
      for (let i = 0; i < 20; i++) {
        const x = 16 + r() * (W - 32),
          y = 20 + r() * (H - 32),
          s = 3 + r() * 10;
        disc(g, '#4a4650', x, y, s, s * 0.6);
        disc(g, '#302c34', x + r() * 3, y, s * 0.6, s * 0.35);
        for (let k = 0; k < 4; k++) disc(g, '#3a3640', x + (r() - 0.5) * s * 4, y + (r() - 0.5) * s * 2.5, 1 + r() * 2);
      }
      // yellow and black along the front edge, white lines of the bay
      for (let x = 0; x < W; x += 16)
        poly(g, line, [
          [x, H - 9],
          [x + 8, H - 9],
          [x + 14, H - 1],
          [x + 6, H - 1],
        ]);
      for (const x of [14, W * 0.4, W * 0.7]) px(g, '#d8d4c8', x, H - 62, 2, 46);
    });
  const office = atlas.draw(96, 66, (g, w, h) => {
    K.bands(g, w, h, ['#ffe0a0', '#e8b870', '#c08850']);
    px(g, '#5a3a28', 0, 46, w, 20);
    px(g, '#8a5a38', 6, 40, 54, 8);
    px(g, '#2a2830', 14, 24, 22, 16);
    px(g, '#80e8c0', 16, 26, 18, 11);
    K.figure(g, 66, 66, '#3a2420', 1.15);
    K.goods(g, r, 4, 16, w - 8, ['#c84830', '#2870a0', '#e8e0c8', '#508050'], [7, 12], 5);
    px(g, '#6a4830', 0, 16, w, 2);
    px(g, '#3a2c28', w / 2, 0, 2, h);
  });
  const menu = (words, { bg, fg, frame }) =>
    atlas.draw(58, 66, (g, w, h) => {
      px(g, frame, 0, 0, w, h);
      px(g, bg, 2, 2, w - 4, h - 4);
      words.forEach((t, i) => TC(g, t, w / 2, 6 + i * 20, fg, 16));
    });
  return { signBoard, tall, toolWall, floor, office, menu };
}

// ---------- pieces ----------
/** A stack of n tyres with their wheel holes, standing at x, z: rounded shoulders, and none sits quite true */
function tyres(m, x, z, n, y = 0) {
  for (let i = 0; i < n; i++) {
    const h = y + i * 0.27,
      u = x + [0, 0.05, -0.035, 0.02][i % 4],
      t = 0.06;
    m.set('#1e1c24', 0.02, 0.35)
      .cyl(u, h, z, 0.3, 0.37, t, 14, false)
      .cyl(u, h + 0.2 - t, z, 0.37, 0.3, t, 14);
    m.set('#34323c', 0.04, 0.3).cyl(u, h + t, z, 0.37, 0.37, 0.2 - 2 * t, 14, false);
    m.set('#7a7886', 0.1, 0.5).cyl(u, h + 0.195, z, 0.21, 0.21, 0.01, 12);
    m.set('#08080c').cyl(u, h + 0.2, z, 0.14, 0.14, 0.012, 10);
  }
}
/** A tyre leaning on a wall, seen face on */
function leaning(m, x, y, z, turn) {
  m.move(x, y, z, turn, Math.PI / 2 - 0.18);
  m.set('#201e26', 0.02, 0.3).cyl(0, 0, 0, 0.33, 0.33, 0.2, 12);
  m.set('#b8bcc8', 0.12, 0.7).cyl(0, 0.2, 0, 0.19, 0.19, 0.02, 10);
  m.set('#2a2830').cyl(0, 0.22, 0, 0.06, 0.06, 0.02, 6);
  m.pop();
}
function drum(m, x, z, col) {
  m.set(col, 0.06, 0.4).cyl(x, 0, z, 0.29, 0.29, 0.86, 12);
  for (const y of [0.24, 0.6]) m.set('#3a3840', 0, 0.4).cyl(x, y, z, 0.305, 0.305, 0.05, 12, false);
}
/** The red tool trolley with its drawers, facing +z */
function trolley(m, x, z) {
  m.set('#b82820', 0.08, 0.5).box(x, 0.12, z, 1.0, 0.82, 0.5);
  for (let i = 0; i < 4; i++) m.set('#d8d4cc', 0.15, 0.6).box(x, 0.2 + i * 0.18, z + 0.255, 0.86, 0.035, 0.02, '');
  for (const s of [-0.4, 0.4]) m.set('#16141a').box(x + s, 0, z, 0.1, 0.12, 0.3);
  m.set('#2a2830').box(x, 0.94, z, 1.05, 0.04, 0.55);
  ['#e0a020', '#3060a8', '#c8c8d0'].forEach((c, i) => m.set(c, 0.1, 0.5).cyl(x - 0.3 + i * 0.28, 0.98, z, 0.06, 0.06, 0.16 + i * 0.03, 7));
}

/**
 * One of the game's own cars, its shape and materials taken from the model and folded into mesher m, so it costs no
 * draw call of its own. col: its paint. wheels false: up on stands with the wheels off.
 */
export function car(m, id, col, wheels = true) {
  const h = buildCar(id, { detail: 'rival', spare: true }),
    paintLin = lin(col),
    M = new THREE.Matrix4(),
    I = new THREE.Matrix4(),
    N = new THREE.Matrix3(),
    v = new THREE.Vector3();
  h.group.position.set(0, 0, 0);
  h.group.rotation.set(0, 0, 0);
  h.group.updateMatrixWorld(true);
  h.group.traverse(o => {
    if (!o.isMesh || o.material.blending === THREE.AdditiveBlending) return;
    const A = o.geometry.attributes,
      glass = !A.fx;
    if (!A.tint && !(o.material.transparent && !o.material.map && A.position && A.normal)) return;
    if (glass && !A.normal) return;
    if (o.isInstancedMesh && !wheels) return;
    const index = o.geometry.index;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      if (o.isInstancedMesh) (o.getMatrixAt(k, I), M.multiplyMatrices(o.matrixWorld, I));
      else M.copy(o.matrixWorld);
      M.premultiply(m.M);
      N.getNormalMatrix(M);
      const flip = M.determinant() < 0,
        base = m.p.length / 3;
      for (let i = 0; i < A.position.count; i++) {
        v.fromBufferAttribute(A.position, i).applyMatrix4(M);
        m.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize();
        m.n.push(v.x, v.y, v.z);
        m.u.push(0, 0);
        if (glass) {
          m.c.push(0.012, 0.016, 0.03);
          m.f.push(0, 0.95, 0, 0);
        } else {
          const mode = Math.round(A.fx.getZ(i)),
            body = mode === 7,
            dim = mode === 1 || mode === 5 || mode === 8 ? 0.35 : 1,
            c = [A.tint.getX(i), A.tint.getY(i), A.tint.getZ(i)].map((q, j) => q * (body ? paintLin[j] : dim));
          m.c.push(...c);
          // paint shines and holds a little of the showroom light; lamps are off
          m.f.push(body ? 0.09 : 0.02, body ? 0.85 : A.fx.getY(i), 0, 0);
        }
      }
      const n = index ? index.count : A.position.count;
      for (let t = 0; t < n; t += 3) {
        const [a, b, c] = [0, 1, 2].map(j => base + (index ? index.getX(t + j) : t + j));
        m.i.push(a, flip ? c : b, flip ? b : c);
      }
    }
  });
  return h;
}

// ---------- the two garages ----------
function garage(S, { shop, w, d }, A) {
  const { m, g, lamp } = S,
    o = GARAGE[shop.id],
    X = w / 2,
    F = -3.2, // where the building proper begins: in front of it is the forecourt
    TOP = 4.45,
    bayR = X - 3.4;
  m.set('#ffffff', 0, 0, 1).quad([-X, 0.035, 0], [X, 0.035, 0], [X, 0.035, -d], [-X, 0.035, -d], A.floor(w, d, o.neon).uv);
  // party walls, the back wall and the bay's ceiling
  for (const s of [-1, 1]) m.set(o.wall, 0.04).box(s * (X - 0.1), 0, -d / 2, 0.2, TOP, d);
  m.set(o.trim, 0.02).box(0, 0, -d - 0.1, w, TOP, 0.2);
  K.panel(m, A.toolWall(o.neon), -X + 0.2, 0.05, bayR, 4.2, -d + 0.02, 0.5);
  m.set('#d8d4cc', 0.12).quad([-X, TOP - 0.1, -d], [X, TOP - 0.1, -d], [X, TOP - 0.1, F], [-X, TOP - 0.1, F]);
  // the wall of light: battens on the ceiling and tubes up the sides of the bay
  const mid = (bayR - X) / 2;
  for (const z of [F - 1.6, F - 4.2, -d + 1])
    for (const x of [mid - 2.2, mid + 2.2]) {
      m.set('#3a3844').box(x, TOP - 0.24, z, 2.3, 0.08, 0.3, '');
      m.set(o.light, 3.4).box(x, TOP - 0.29, z, 2.1, 0.05, 0.14, '');
    }
  for (const x of [-X + 0.24, bayR - 0.24])
    for (let z = F - 0.9; z > -d + 0.6; z -= 1.5) m.set(o.light, 2.2).box(x, 0.8, z, 0.05, 2.6, 0.09, '');
  K.pool(g, mid, F - 3, bayR + X - 0.6, 7, o.light, 0.16, 0.07);
  K.pool(g, mid, -1.5, bayR + X, 3.4, o.light, 0.2, 0.075);
  K.halo(g, mid, 2.3, F + 0.1, bayR + X + 0.5, 4.6, o.light, 0.08);
  // the roller shutter, mostly up: its box, the hanging slats and the bottom rail
  const bw = bayR + X - 0.4;
  m.set('#4a4858', 0.04, 0.5).box(mid, 3.78, F + 0.06, bw + 0.3, 0.5, 0.34, '');
  for (let i = 0; i < 4; i++) m.set(i % 2 ? '#9a96a8' : '#817d92', 0.06, 0.5).box(mid, 3.3 + i * 0.12, F + 0.02, bw, 0.11, 0.05, '');
  m.set('#e8b020', 0.4).box(mid, 3.24, F + 0.04, bw, 0.07, 0.07, '');
  for (const x of [-X + 0.28, bayR]) m.set('#8a8698', 0.05, 0.5).box(x, 0, F + 0.06, 0.16, 3.8, 0.16);
  m.set(o.wall, 0.06).box(mid, 4.25, F - 0.02, bw + 0.3, TOP - 4.25, 0.1, '');
  // the office beside the bay
  const ox = (bayR + X - 0.2) / 2,
    ow = X - 0.2 - bayR;
  m.set(o.wall, 0.07).box(ox, 0, F - 0.1, ow, TOP, 0.2);
  m.set('#c8c4bc', 0.2, 0.5).box(ox - 0.5, 0.95, F + 0.02, 1.86, 1.34, 0.04, '');
  K.panel(m, A.office, ox - 1.38, 1.0, ox + 0.38, 2.22, F + 0.07, 0.95);
  m.set('#2c2a34', 0.03, 0.4).box(ox + 1.05, 0, F + 0.03, 0.85, 2.3, 0.05, '');
  m.set('#ffe0a0', 1.3).box(ox + 1.05, 1.3, F + 0.07, 0.55, 0.7, 0.02, '');
  K.panel(m, A.menu(o.words, o.board), ox + 0.55, 2.55, ox + 1.55, 3.69, F + 0.06, 0.85);
  m.set(o.light, 2.6).box(ox - 0.5, 2.55, F + 0.14, 1.9, 0.07, 0.1, '');
  // posts at the front corners carry the board over the forecourt
  for (const s of [-1, 1]) {
    const x = s * (X - 0.14);
    m.set(o.trim, 0.04, 0.3).box(x, 0, -0.14, 0.24, TOP, 0.24);
    for (let y = 0.3; y < 1.7; y += 0.42) m.set('#e8b020', 0.4).box(x, y, -0.14, 0.26, 0.2, 0.26, '');
  }
  m.set(o.trim, 0.03).box(0, TOP, F / 2, w, 0.2, -F, '');
  m.set(o.neon, 3.2).box(0, TOP + 0.02, 0.02, w, 0.07, 0.04, '');
  for (const x of [-3.8, 0, 3.8]) m.set(o.light, 3).box(x, TOP - 0.03, -1.4, 0.7, 0.03, 0.3, '');
  // the board, one picture, and its neon
  const board = A.signBoard(shop.name, shop.jp, o.board),
    bh = 1.7,
    bW = (bh * board.w) / board.h;
  m.set(o.trim, 0.05).box(0, TOP + 0.26, -0.18, bW + 0.24, bh + 0.16, 0.2, 'd');
  K.panel(m, board, -bW / 2, TOP + 0.34, bW / 2, TOP + 0.34 + bh, -0.02, 1.15);
  K.tubes(m, -bW / 2 - 0.16, TOP + 0.24, bW / 2 + 0.16, TOP + 0.44 + bh, -0.02, o.second, 2.8, 0.06);
  K.halo(g, 0, TOP + 1.2, 0.06, bW + 2.4, bh + 1.8, o.neon, 0.14);
  // a blade sign the length of the pavement can read, well over their heads
  const word = A.tall('整備工場', o.board);
  K.blade({ m, g }, word, -X + 0.25, 3.3 + 1.2, 2.9, { z: 0.05, col: o.neon });
  // upper floors and the roof, close behind the board, with a sign up either side
  const back = -1.3;
  m.building(0, TOP + 0.2, (back - d) / 2, w - 0.1, 6.6, d + back, { wall: o.wall, style: 1, seed: o.lantern ? 0.31 : 0.67, bright: 0.8 });
  o.upper.forEach((t, i) => {
    const x = (i ? 1 : -1) * (X - 0.8),
      pic = A.tall(t, o.board),
      h = 3.2,
      half = (h * pic.w) / pic.h / 2;
    m.set(o.trim, 0.05).box(x, TOP + 2.7, back + 0.07, half * 2 + 0.16, h + 0.16, 0.12, 'd');
    K.panel(m, pic, x - half, TOP + 2.78, x + half, TOP + 2.78 + h, back + 0.18, 1.2);
    K.halo(g, x, TOP + 4.4, back + 0.25, 2.6, h + 1.4, i ? o.second : o.neon, 0.16);
  });
  m.set('#4a4652', 0.08).cyl(X - 2, TOP + 7.5, -6, 0.8, 0.8, 1.3, 8);
  for (const s of [-0.5, 0.5]) m.set('#1c1a24').box(X - 2 + s, TOP + 6.8, -6, 0.1, 0.75, 0.1);
  m.set('#24222c').box(-X + 2, TOP + 6.8, -5, 0.09, 3, 0.09);
  m.set('#ff3030', 4, 0, 4, 0.2).box(-X + 2, TOP + 9.8, -5, 0.16, 0.16, 0.16);
  // the car: side on in the bay
  const cx = mid + 0.1,
    cz = F - 3.6,
    up = o.lift;
  m.move(cx, up, cz, Math.PI / 2 - 0.12);
  car(m, o.car[0], o.car[1], up > 1);
  m.pop();
  if (up > 1) {
    // two post lift: posts behind and before the car, arms under its sills
    for (const s of [-1, 1]) {
      m.set('#e8b020', 0.14, 0.4).box(cx + 0.55, 0, cz + s * 1.3, 0.26, 3.4, 0.26);
      m.set('#2a2830', 0, 0.4).box(cx + 0.55, 0, cz + s * 1.3, 0.55, 0.08, 0.55);
      for (const a of [-1, 1])
        m.set('#3a3844', 0.04, 0.5).bar([cx + 0.55, up + 0.12, cz + s * 1.25], [cx + a * 1.1, up + 0.12, cz + s * 0.5], 0.11);
    }
    m.set('#e8b020', 0.14).box(cx + 0.55, 3.38, cz, 0.22, 0.18, 2.9, '');
    // the inspection lamp under it
    m.set('#fff0c0', 3.4).box(cx - 0.4, 0.05, cz + 0.2, 0.7, 0.07, 0.14);
    K.pool(g, cx, cz, 3.4, 2.4, '#ffd890', 0.3, 0.08);
  } else {
    for (const a of [-1.25, 1.25])
      for (const b of [-0.55, 0.55]) {
        m.set('#d83828', 0.12, 0.4).cyl(cx + a, 0, cz + b, 0.19, 0.07, up + 0.06, 4);
        m.set('#2a2830').box(cx + a, up + 0.04, cz + b, 0.16, 0.07, 0.16);
      }
    // its wheels, off and leaning along the side wall
    for (let i = 0; i < 4; i++) leaning(m, -X + 0.55, 0.36, F - 1.7 - i * 0.78, Math.PI / 2 + (i - 1.5) * 0.05);
  }
  // tools and stock: the forecourt's two sides, and inside
  tyres(m, -X + 0.75, -0.75, 5);
  tyres(m, -X + 1.55, -0.65, 3);
  tyres(m, -X + 0.95, -1.55, 4);
  drum(m, X - 0.65, -0.7, '#2a60a8');
  drum(m, X - 1.3, -0.95, '#c83828');
  drum(m, X - 0.7, -1.4, '#d8a020');
  trolley(m, -X + 1.1, F - 0.5);
  trolley(m, bayR - 0.9, F - 1.2);
  tyres(m, bayR - 0.75, -d + 0.8, 6);
  // a floor jack and a cone on the forecourt
  m.set('#c82820', 0.1, 0.5).box(1.0, 0.08, -1.1, 0.95, 0.18, 0.34);
  m.set('#2a2830', 0, 0.5).bar([1.45, 0.24, -1.1], [2.15, 0.78, -1.1], 0.05);
  for (const s of [-0.34, 0.34]) m.set('#16141a').box(1.0 + s, 0.04, -1.1, 0.12, 0.12, 0.42);
  m.set('#ff5a18', 0.5).cyl(-1.6, 0.04, -0.6, 0.17, 0.04, 0.62, 8);
  m.set('#f4ece0', 0.5).cyl(-1.6, 0.3, -0.6, 0.11, 0.085, 0.12, 8, false);
  if (o.lantern) {
    // Shimbashi: brick, a striped awning over the office and lanterns under the board
    for (const s of [-1, 1])
      for (let y = 1.8; y < TOP - 0.3; y += 0.3)
        m.set((y * 10) % 6 < 3 ? '#8a4230' : '#a05a3c', 0.08).box(s * (X - 0.14), y, -0.01, 0.3, 0.26, 0.05, '');
    for (let x = -X + 1.2; x < X - 0.6; x += 1.55) K.lantern(m, x, 3.62, -0.3, 0.2, 0.52, '#ff4a2a', 1.4);
    K.sub({ m, d: m, g }, ox - 0.3, 0, F + 0.02, 0, () => K.awning({ m }, 0, 2.95, 2.6, 0.7, 0.3, ['#c83828', '#f0e0c0'], 0.2));
  } else {
    // Akihabara: a bench of screens reading the engine, and a neon bolt
    for (let i = 0; i < 3; i++) {
      const x = -X + 0.8 + i * 0.62;
      m.set('#1c1a24').box(x, 1.55 + (i % 2) * 0.12, -d + 0.2, 0.56, 0.44, 0.24);
      m.set(['#30e890', '#40d8ff', '#ff5ab0'][i], 1.5).box(x, 1.6 + (i % 2) * 0.12, -d + 0.33, 0.46, 0.33, 0.01, '');
    }
    K.stroke(
      m,
      [
        [X - 0.9, TOP + 2.3],
        [X - 1.5, TOP + 1.3],
        [X - 1.0, TOP + 1.3],
        [X - 1.6, TOP + 0.35],
      ],
      -0.02,
      '#ffe040',
      3.6,
      0.1,
    );
  }
  lamp(mid, 3.6, F - 2, { color: o.lamp, reach: 13, power: 1.3 });
  lamp(mid, 3.6, F - 5.6, { color: o.lamp, reach: 11, power: 1.0, down: 0.4 });
  lamp(0, 3.9, -0.9, { color: o.lamp, reach: 12, power: 1.1, down: 0.8 });
}

// ---------- the dealer ----------
function dealer(S, { shop, w, d }, A, glass) {
  const { m, g, lamp } = S,
    X = w / 2,
    F = -0.6, // the glass
    TOP = 4.9;
  const floor = A.atlas.draw(w * 20, d * 20, (c, W, H) => {
    px(c, '#4a4650', 0, 0, W, H);
    for (let x = 0; x < W; x += 30) for (let y = 0; y < H; y += 30) px(c, ((x + y) / 30) % 2 ? '#524e5a' : '#423e4a', x + 1, y + 1, 29, 29);
    // the shine of the spotlights in the polish
    for (const x of [W * 0.27, W * 0.73])
      [
        [62, '#5c5660'],
        [48, '#736a68'],
        [32, '#8e8274'],
      ].forEach(([r, col]) => disc(c, col, x, H * 0.42, r, r * 0.62));
  });
  m.set('#ffffff', 0.08, 0.9, 1).quad([-X, 0.035, 0], [X, 0.035, 0], [X, 0.035, -d], [-X, 0.035, -d], floor.uv);
  // the back wall: a lit panel with the moon over the bay
  const mural = A.atlas.draw(360, 96, (c, W, H) => {
    K.bands(c, W, H, ['#182048', '#28306a', '#4a4484', '#a86c88', '#e8a878']);
    disc(c, '#fff4d0', 70, 30, 17);
    disc(c, '#202a5c', 78, 26, 14);
    for (let i = 0; i < 40; i++) px(c, '#ffffff', (i * 97) % W, (i * 41) % 46);
    for (let x = 0; x < W; x += 13) {
      const h = 10 + ((x * 7) % 23);
      px(c, '#141030', x, H - h, 11, h);
      for (let y = H - h + 3; y < H - 2; y += 5) if ((x + y) % 3) px(c, '#ffd078', x + 2 + ((y * 3) % 6), y, 2, 2);
    }
    TC(c, shop.jp, W / 2 + 40, 16, '#fff0d0', 24);
    TC(c, 'MOONLIT MOTORS', W / 2 + 40, 44, '#ffd890', 16);
  });
  for (const s of [-1, 1]) m.set('#b8a890', 0.12).box(s * (X - 0.12), 0, -d / 2 - 0.2, 0.24, TOP, d - 0.4);
  m.set('#2c2834', 0.05).box(0, 0, -d - 0.1, w, TOP, 0.2);
  K.panel(m, mural, -X + 0.24, 0.75, X - 0.24, 4.95 - 0.3, -d + 0.02, 0.9);
  m.set('#6a4630', 0.14, 0.4).box(0, 0, -d + 0.05, w - 0.5, 0.75, 0.06, '');
  m.set('#d8d0c4', 0.22).quad([-X, TOP - 0.05, -d], [X, TOP - 0.05, -d], [X, TOP - 0.05, F], [-X, TOP - 0.05, F]);
  // two cars on low plinths, each under its spots
  [
    [-4.3, -5.2, Math.PI / 2 + 0.62, 'raiden', '#c01828'],
    [4.3, -5.0, -Math.PI / 2 - 0.55, 'kagero', '#e8e4f0'],
  ].forEach(([x, z, turn, id, col]) => {
    m.set('#c8a860', 0.45, 0.8).cyl(x, 0.02, z, 2.6, 2.6, 0.08, 28, false);
    m.set('#24222c', 0.05, 0.9).cyl(x, 0.02, z, 2.52, 2.52, 0.11, 28);
    m.move(x, 0.13, z, turn);
    car(m, id, col);
    m.pop();
    m.set('#2c2a34').box(x, TOP - 0.22, z + 1.2, 2.4, 0.1, 0.1);
    for (const s of [-0.8, 0.8]) {
      m.set('#3a3844', 0, 0.5).cyl(x + s, TOP - 0.5, z + 1.2, 0.16, 0.1, 0.3, 8);
      m.set('#fff4d8', 4).box(x + s, TOP - 0.53, z + 1.2, 0.18, 0.03, 0.18, '');
    }
    g.set('#fff0d0', 0.09, 1).cyl(x, 0.2, z, 2.6, 0.3, TOP - 0.75, 14, false);
    K.pool(g, x, z, 6, 4.4, '#fff0d0', 0.16, 0.15);
    // the price card on its stand
    m.set('#8a8694', 0.1, 0.6).box(x + (x < 0 ? 2.3 : -2.3), 0, -2.4, 0.06, 0.95, 0.06);
    K.panel(m, A.card, x + (x < 0 ? 2.3 : -2.3) - 0.3, 0.95, x + (x < 0 ? 2.3 : -2.3) + 0.3, 1.35, -2.36, 0.9);
  });
  // the desk at the back with its lamp, and two plants
  m.set('#5a3624', 0.1, 0.5).box(0, 0, -d + 2.2, 2.2, 0.8, 0.8);
  m.set('#2a2830').box(0.3, 0.8, -d + 2.2, 0.4, 0.05, 0.3);
  m.set('#c8a860', 0.2, 0.7).box(-0.7, 0.8, -d + 2.2, 0.06, 0.45, 0.06);
  m.set('#40c890', 1.4).cyl(-0.7, 1.22, -d + 2.2, 0.24, 0.12, 0.16, 8);
  for (const s of [-1, 1]) {
    const x = s * (X - 0.9);
    m.set('#c8c0b0', 0.15, 0.4).cyl(x, 0, -1.4, 0.26, 0.34, 0.55, 8);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      m.set(i % 2 ? '#2f7a48' : '#3f9a58', 0.18).bar(
        [x, 0.55, -1.4],
        [x + Math.cos(a) * 0.5, 1.2 + (i % 3) * 0.28, -1.4 + Math.sin(a) * 0.4],
        0.09,
      );
    }
  }
  // the glass front: slim brass mullions, the door in the middle
  for (const x of [-X + 0.3, -5.6, -2.9, -1.0, 1.0, 2.9, 5.6, X - 0.3]) m.set('#c8a860', 0.25, 0.8).box(x, 0, F, 0.08, TOP - 0.4, 0.1);
  for (const y of [0.04, TOP - 0.45]) m.set('#c8a860', 0.25, 0.8).box(0, y, F, w - 0.5, 0.09, 0.12, '');
  m.set('#c8a860', 0.25, 0.8).box(0, 2.75, F, 2, 0.07, 0.1, '');
  for (const s of [-1, 1]) m.set('#f0d890', 0.8).box(s * 0.14, 1.0, F + 0.08, 0.05, 0.8, 0.05);
  glass.quad([-X + 0.3, 0.1, F], [X - 0.3, 0.1, F], [X - 0.3, TOP - 0.4, F], [-X + 0.3, TOP - 0.4, F]);
  // stone at the ends, the band with the name, and the floors above
  for (const s of [-1, 1]) {
    m.set('#c8b8a0', 0.1, 0.3).box(s * (X - 0.15), 0, -0.3, 0.3, TOP, 0.6);
    m.set('#fff0c8', 2.6).box(s * (X - 0.15), 1.2, 0.02, 0.07, 3, 0.03, '');
  }
  m.set('#181a30', 0.05, 0.5).box(0, TOP - 0.4, -0.35, w, 2.1, 0.7);
  const board = A.signBoard(shop.name, shop.jp, { bg: '#10142c', fg: '#fff2d0', frame: '#d8b868' }),
    bh = 1.75,
    bW = (bh * board.w) / board.h;
  K.panel(m, board, -bW / 2, TOP - 0.22, bW / 2, TOP - 0.22 + bh, 0.04, 1.15);
  // a crescent in neon either side of the name
  for (const x of [-bW / 2 - 1.5, bW / 2 + 1.5]) {
    const y = TOP + 0.65;
    K.stroke(m, K.arc(x, y, 0.65, 0.9, 5.4, 12), 0.05, '#ffe8a0', 3.2, 0.09);
    K.stroke(m, K.arc(x + 0.35, y + 0.05, 0.5, 1.35, 4.95, 10), 0.05, '#ffe8a0', 3.2, 0.07);
    K.halo(g, x, y, 0.1, 3, 3, '#ffd870', 0.16);
  }
  m.set('#e8c878', 2.4).box(0, TOP + 1.72, 0.02, w, 0.06, 0.05, '');
  m.set('#e8c878', 2.4).box(0, TOP - 0.42, 0.02, w, 0.05, 0.05, '');
  m.building(0, TOP + 1.7, -d / 2, w - 0.1, 9.4, d - 0.2, { wall: '#b8a48c', style: 3, seed: 0.43, bright: 0.65, cw: 2.6 });
  for (let x = -X + 0.1; x <= X; x += (w - 0.2) / 4) m.set('#d8c8a8', 0.12).box(x, TOP + 1.7, -0.1, 0.34, 9.4, 0.2);
  m.set('#d8c8a8', 0.14).box(0, TOP + 11.1, -0.1, w + 0.2, 0.45, 0.6, '');
  K.blade({ m, g }, A.tall('中古車', { bg: '#10142c', fg: '#fff2d0', frame: '#d8b868' }), -X + 0.25, 6.9, 2.6, { z: 0.05, col: '#ffd870' });
  // light out over the pavement
  K.pool(g, 0, -0.1, w, 1.2, '#ffe8c0', 0.22, 0.07);
  K.halo(g, 0, 2.4, F + 0.2, w + 1.5, 5.4, '#ffe8c0', 0.07);
  for (const x of [-4.3, 4.3]) {
    lamp(x, 4.0, -3.4, { color: '#fff0d8', reach: 12, power: 1.5, down: 0.5 });
  }
  lamp(0, 3.6, -9, { color: '#ffd8a8', reach: 11, power: 1.0 });
}

/** Builds them all. lights: downtown's lamp list, added to. update(cameraPosition) leaves the far ones out. */
export function buildShops(lights) {
  return quietly(() => {
    const group = new THREE.Group(),
      atlas = new Atlas(1024),
      mat = nightMaterial({ map: atlas.tex, town: true }),
      glow = glowMaterial(),
      pane = glassMaterial({ tint: [0.04, 0.06, 0.1], alpha: 0.06 }),
      A = { ...paint(atlas), atlas },
      shops = [];
    A.card = atlas.draw(38, 26, g => {
      px(g, '#f4ecd8', 0, 0, 38, 26);
      px(g, '#c81e14', 2, 2, 34, 6);
      for (const [y, n] of [
        [11, 26],
        [16, 30],
        [21, 18],
      ])
        px(g, '#24222c', 4, y, n, 2);
    });
    for (const lot of LOTS) {
      const M = new THREE.Matrix4().makeRotationY(RY[lot.face]).setPosition(lot.x, Y, lot.z),
        m = new Mesher().at(M),
        g = new Mesher().at(M),
        glass = new Mesher().at(M),
        v = new THREE.Vector3(),
        lamp = (x, y, z, { color = '#ffd79a', reach = 12, power = 1, down = 0 } = {}) => {
          v.set(x, y, z).applyMatrix4(M);
          lights.push({ x: v.x, y: v.y, z: v.z, r: reach, c: lin(color).map(q => q * power * 2.2), down });
        },
        S = { m, g, lamp },
        one = new THREE.Group();
      if (lot.shop.kind === 'garage') garage(S, lot, A);
      else dealer(S, lot, A, glass);
      one.name = lot.shop.id;
      one.add(m.mesh(mat));
      const haze = g.mesh(glow);
      haze.renderOrder = 10;
      one.add(haze);
      if (!glass.empty) {
        const o = glass.mesh(pane);
        o.renderOrder = 9;
        one.add(o);
      }
      group.add(one);
      shops.push({ one, x: lot.x, z: lot.z });
    }
    return {
      group,
      update(cam) {
        for (const s of shops) s.one.visible = Math.hypot(s.x - cam.x, s.z - cam.z) < NEAR;
      },
    };
  });
}
