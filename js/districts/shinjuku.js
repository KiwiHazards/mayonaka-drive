// Shinjuku: the elevated Shuto Expressway swooping between roofs, billboards and the skyscraper cluster. City floor at y = -12.
import { THREE, V3, lin, rng, pick, clamp, lerp, Atlas, Mesher } from '../kit.js';
const PI = Math.PI,
  FLOOR = -12,
  ID = new THREE.Matrix4(),
  SODIUM = '#ffa23e';
const sm = (a, b, x) => {
  x = clamp((x - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};
const T = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const mul = (hex, k) => lin(hex).map(v => v * k);

// ---------- painted tiles ----------
const R = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const disc = (g, c, x, y, r) => {
  g.fillStyle = c;
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r + r * 0.6 - j * j));
    if (w > 0) g.fillRect(x - w, y + j, w * 2 + 1, 1);
  }
};
const mid = (g, s, x, y, c, size, v) => Atlas.text(g, s, Math.round(x - (v ? size : Atlas.measure(s, size)) / 2), y, c, size, v);
const line = (g, c, x0, y0, x1, y1, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
};
const man = (g, x, y, h, c, skin = '#d9a27c') => {
  const b = Math.max(2, Math.round(h * 0.3));
  R(g, skin, x + ((b - 2) >> 1), y - h, 2, 2);
  R(g, '#1c1218', x + ((b - 2) >> 1), y - h - 1, 2, 1);
  R(g, c, x, y - h + 2, b, Math.round(h * 0.42));
  R(g, '#1d1a28', x, y - h + 2 + Math.round(h * 0.42), 1, Math.ceil(h * 0.5));
  R(g, '#1d1a28', x + b - 1, y - h + 2 + Math.round(h * 0.42), 1, Math.ceil(h * 0.5));
};

/** What goes on behind third-floor windows after midnight, 72 x 40 px each */
const SCENES = [
  g => {
    R(g, '#cfe4e2', 0, 0, 72, 40);
    R(g, '#f4fff8', 4, 2, 26, 2);
    R(g, '#f4fff8', 40, 2, 26, 2);
    R(g, '#8fb0b4', 0, 30, 72, 10);
    for (const x of [8, 26, 44, 60]) {
      R(g, '#39424e', x - 4, 31, 12, 3);
      R(g, '#39424e', x + 7, 20, 1, 12);
      R(g, '#e8543e', x + 5, 19, 4, 2);
    }
    man(g, 9, 31, 15, '#e8543e');
    man(g, 27, 31, 15, '#2f6fb0');
    man(g, 45, 31, 15, '#f0b63c');
  },
  g => {
    R(g, '#d8dcc4', 0, 0, 72, 40);
    for (let i = 0; i < 3; i++) R(g, '#ffffff', 3 + i * 24, 2, 17, 2);
    R(g, '#a9a78f', 0, 31, 72, 9);
    R(g, '#8d8a78', 0, 14, 72, 1);
    for (let i = 0; i < 4; i++) {
      R(g, '#6b5a48', 2 + i * 18, 27, 15, 2);
      R(g, '#2b2f34', 6 + i * 18, 20, 7, 6);
      R(g, i == 2 ? '#7dffb0' : '#3a4a48', 7 + i * 18, 21, 5, 4);
    }
    man(g, 49, 36, 17, '#f2f2f2');
    R(g, '#c84a3a', 60, 8, 8, 9);
  },
  g => {
    R(g, '#4a1c12', 0, 0, 72, 40);
    R(g, '#7a3414', 0, 5, 72, 14);
    const c = ['#ffb545', '#7de0a0', '#ff6a4a', '#ffe9b0', '#6fb8d8', '#c8762a'];
    for (let y = 0; y < 2; y++) for (let i = 0; i < 23; i++) R(g, c[(i * 7 + y * 3) % 6], 2 + i * 3, 6 + y * 7, 2, 5);
    R(g, '#ffca6a', 0, 12, 72, 1);
    R(g, '#a45420', 0, 26, 72, 3);
    R(g, '#2a0f0c', 0, 29, 72, 11);
    for (const x of [14, 36, 58]) {
      R(g, '#1a0a0a', x, 0, 1, 14);
      R(g, '#ffe6a0', x - 2, 14, 5, 3);
    }
    for (const x of [8, 22, 30, 52]) man(g, x, 38, 17, pick(Math.random, ['#2c3350', '#5a2438', '#20202c']));
  },
  g => {
    R(g, '#5a1450', 0, 0, 72, 40);
    for (let i = 0; i < 40; i++) R(g, ['#ff5ab0', '#7de8ff', '#ffe070'][i % 3], (i * 29) % 72, (i * 17) % 24, 1, 1);
    R(g, '#101830', 4, 8, 20, 14);
    R(g, '#5ad0ff', 5, 9, 18, 12);
    R(g, '#ff8ac0', 8, 13, 7, 8);
    R(g, '#8a2a6a', 0, 30, 72, 10);
    R(g, '#b03a5a', 40, 25, 30, 6);
    man(g, 30, 36, 19, '#ffe9d0');
    R(g, '#d0d0d8', 35, 21, 2, 2);
    man(g, 46, 32, 12, '#3a5ac0');
    man(g, 56, 32, 12, '#f0a03c');
  },
  g => {
    R(g, '#16342c', 0, 0, 72, 40);
    R(g, '#0d2019', 0, 28, 72, 12);
    for (const x of [6, 42]) {
      R(g, '#ffeeb0', x + 5, 6, 14, 2);
      R(g, '#d8b860', x + 6, 8, 12, 1);
      R(g, '#7a4a24', x, 24, 25, 6);
      R(g, '#1fa05c', x + 1, 23, 23, 3);
      R(g, '#ffe05a', x + 6, 23, 1, 1);
      R(g, '#ff5a4a', x + 14, 23, 1, 1);
    }
    man(g, 33, 36, 19, '#e8dcc8');
    line(g, '#d8a860', 36, 24, 46, 21);
    man(g, 67, 36, 19, '#8a3040');
  },
  g => {
    R(g, '#ffd9a0', 0, 0, 72, 40);
    R(g, '#fff2d0', 0, 0, 72, 5);
    R(g, '#c98a50', 0, 32, 72, 8);
    R(g, '#8a5a34', 0, 21, 72, 1);
    for (const x of [8, 24, 40, 56]) {
      man(g, x, 34, 18, '#f7f3f0');
      line(g, '#d9a27c', x + 4, 19, x + 9, 12);
      R(g, '#f3b8c8', x - 1, 24, 7, 2);
    }
  },
  g => {
    R(g, '#30402c', 0, 0, 72, 40);
    R(g, '#e8ffd0', 8, 3, 20, 2);
    R(g, '#e8ffd0', 44, 3, 20, 2);
    for (const x of [8, 44]) {
      man(g, x - 4, 34, 15, '#5a5a70');
      man(g, x + 21, 34, 15, '#9a4a3a');
      man(g, x + 8, 28, 13, '#d8d0b8');
      R(g, '#2f8a52', x, 25, 20, 3);
      R(g, '#f7f3e0', x + 3, 24, 13, 1);
      R(g, '#5a3a24', x + 2, 28, 16, 6);
    }
    for (let i = 0; i < 6; i++) R(g, '#8a9a80', 30 + i * 2, 8 + ((i * 5) % 7), 3, 1);
  },
  g => {
    R(g, '#e6e2cc', 0, 0, 72, 40);
    R(g, '#ffffff', 6, 1, 60, 2);
    R(g, '#1f4a3c', 14, 6, 44, 13);
    Atlas.text(g, '必勝', 28, 7, '#f2f2e0', 10);
    man(g, 8, 30, 17, '#3a4a78');
    R(g, '#9a9684', 0, 34, 72, 6);
    for (let i = 0; i < 9; i++) {
      R(g, '#1c1218', 3 + i * 8, 27, 4, 3);
      R(g, '#23304e', 2 + i * 8, 30, 6, 6);
    }
  },
  g => {
    R(g, '#3a0f1c', 0, 0, 72, 40);
    R(g, '#6a1c2c', 0, 4, 72, 18);
    for (const x of [6, 30, 54]) {
      R(g, '#ffd07a', x + 5, 8, 2, 3);
      R(g, '#f7f0e4', x, 28, 13, 2);
      R(g, '#ffb545', x + 6, 24, 1, 4);
      man(g, x - 4, 37, 16, '#1c2038');
      man(g, x + 14, 37, 16, '#e0506a');
    }
    R(g, '#1c070e', 0, 37, 72, 3);
  },
  g => {
    R(g, '#142440', 0, 0, 72, 40);
    R(g, '#23406a', 0, 0, 72, 24);
    R(g, '#8ad8ff', 6, 14, 14, 11);
    R(g, '#e8faff', 8, 16, 6, 5);
    R(g, '#101424', 5, 25, 16, 6);
    R(g, '#8a4a34', 38, 25, 26, 8);
    man(g, 46, 32, 13, '#e8e0d0');
    R(g, '#ffce80', 64, 10, 5, 4);
    R(g, '#0c1424', 0, 33, 72, 7);
  },
];
const SCENE_E = [0.5, 0.5, 1.1, 1.15, 1.35, 0.5, 1.1, 0.45, 1.15, 1.2];
/** Billboards: invented brands, 1980s neon. All 152 x 76 px */
const ADS = {
  sound: [
    '#ff4fa0',
    g => {
      R(g, '#180a2c', 0, 0, 152, 76);
      for (let i = 0; i < 24; i++) {
        const h = 5 + ((i * 37) % 11) * 2 + (i % 5) * 2;
        for (let y = 0; y < h; y += 3) R(g, y > 20 ? '#ff4a6a' : y > 12 ? '#ffc23c' : '#3cf0c8', 5 + i * 6, 71 - y, 4, 2);
      }
      mid(g, 'サウンド', 76, 5, '#ff5ab0', 32);
      R(g, '#3cf0ff', 6, 40, 140, 1);
    },
  ],
  beer: [
    '#ffb030',
    g => {
      R(g, '#2c0f06', 0, 0, 152, 76);
      for (let i = 0; i < 9; i++) R(g, i % 2 ? '#6a2408' : '#8a340a', i * 17, 0, 17, 76);
      R(g, '#1c0a04', 58, 6, 90, 64);
      R(g, '#ffd98a', 60, 8, 86, 60);
      R(g, '#8a1a10', 62, 10, 82, 56);
      mid(g, '麦酒', 103, 14, '#fff0c0', 34);
      mid(g, '冷えてます', 103, 51, '#ffc23c', 12);
      R(g, '#ffaa1c', 12, 24, 30, 46);
      R(g, '#ffd45a', 15, 27, 5, 40);
      R(g, '#e8890c', 35, 27, 5, 40);
      for (const [x, y, r] of [
        [15, 20, 6],
        [24, 16, 8],
        [35, 19, 7],
        [40, 25, 4],
      ])
        disc(g, '#fffbe8', x, y, r);
      R(g, '#ffe9b0', 42, 34, 8, 4);
      R(g, '#ffe9b0', 47, 34, 4, 24);
      R(g, '#ffe9b0', 42, 56, 8, 4);
    },
  ],
  camera: [
    '#ff5040',
    g => {
      R(g, '#b01414', 0, 0, 152, 76);
      R(g, '#d82418', 0, 0, 152, 40);
      disc(g, '#f4f0ea', 38, 38, 31);
      disc(g, '#1c1420', 38, 38, 27);
      disc(g, '#2c4a9a', 38, 38, 20);
      disc(g, '#5a2a9a', 38, 38, 14);
      disc(g, '#140a20', 38, 38, 8);
      disc(g, '#ffffff', 30, 28, 4);
      disc(g, '#9ad8ff', 45, 46, 2);
      mid(g, 'カメラ', 110, 14, '#ffffff', 26);
      R(g, '#ffd23c', 74, 46, 72, 18);
      mid(g, '下取り歓迎', 110, 48, '#b01414', 13);
    },
  ],
  denshi: [
    '#48c8ff',
    g => {
      R(g, '#061a4a', 0, 0, 152, 76);
      g.fillStyle = '#1450a8';
      for (let i = 0; i < 9; i++) {
        const y = 6 + i * 8;
        g.fillRect(0, y, 20 + ((i * 31) % 90), 1);
        g.fillRect(20 + ((i * 31) % 90), y, 1, 8);
        g.fillRect(152 - ((i * 23) % 60), y + 3, 60, 1);
      }
      R(g, '#061a4a', 8, 14, 136, 46);
      mid(g, '東京電子', 76, 14, '#e8fbff', 32);
      mid(g, 'TOKYO DENSHI', 76, 49, '#58d8ff', 11);
      R(g, '#ff4a3c', 8, 63, 136, 3);
    },
  ],
  watch: [
    '#ffe0a0',
    g => {
      R(g, '#0a1a24', 0, 0, 152, 76);
      disc(g, '#e8c070', 38, 38, 33);
      disc(g, '#fff8e4', 38, 38, 29);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        R(g, '#2a1a14', Math.round(38 + Math.sin(a) * 24) - 1, Math.round(38 - Math.cos(a) * 24) - 1, 3, 3);
      }
      line(g, '#2a1a14', 38, 38, 45, 25, 3);
      line(g, '#2a1a14', 38, 38, 38, 18, 2);
      line(g, '#d8301c', 38, 38, 20, 48, 1);
      mid(g, '時計', 110, 10, '#ffd98a', 32);
      mid(g, '夜を刻む', 110, 50, '#9ad8d0', 14);
    },
  ],
  fly: [
    '#ff9a6a',
    g => {
      const c = ['#2a1a5a', '#4a2470', '#8a2e78', '#d8486e', '#ff7a5a', '#ffae58', '#ffd880'];
      c.forEach((k, i) => R(g, k, 0, i * 7, 152, 7));
      disc(g, '#fff0b0', 112, 44, 15);
      R(g, '#143a6a', 0, 49, 152, 27);
      for (let i = 0; i < 9; i++) R(g, i % 2 ? '#ffce80' : '#ff8a6a', 112 - 14 + i, 51 + i * 3, 28 - i * 2, 1);
      line(g, '#1a0c20', 20, 76, 28, 30, 3);
      for (const [x, y] of [
        [8, 26],
        [12, 18],
        [44, 18],
        [48, 28],
        [30, 14],
      ])
        line(g, '#1a0c20', 29, 30, x, y, 3);
      mid(g, '南の島へ', 92, 6, '#ffffff', 20);
      mid(g, '夜間飛行', 104, 60, '#fff0d0', 13);
    },
  ],
  whisky: [
    '#ffa850',
    g => {
      R(g, '#0c1420', 0, 0, 152, 76);
      R(g, '#1c2c3c', 0, 58, 152, 18);
      R(g, '#c8d8e0', 16, 24, 32, 42);
      R(g, '#23323e', 18, 24, 28, 38);
      R(g, '#e8861c', 18, 38, 28, 24);
      R(g, '#ffc058', 20, 40, 6, 20);
      R(g, '#e0f0f4', 26, 32, 10, 10);
      R(g, '#a8c8d4', 34, 36, 9, 9);
      mid(g, 'ウイスキー', 100, 12, '#ffc668', 18);
      mid(g, '夜はこれから', 100, 40, '#e8dcc0', 14);
    },
  ],
  lips: [
    '#ff4a6a',
    g => {
      R(g, '#f0b8b0', 0, 0, 152, 76);
      R(g, '#e09a98', 0, 0, 60, 76);
      g.fillStyle = '#c8102c';
      for (let x = -30; x <= 30; x++) {
        const u = Math.min(12, 13 * Math.sqrt(1 - (x / 31) ** 2)) - (Math.abs(x) < 7 ? (7 - Math.abs(x)) * 0.6 : 0),
          d = 15 * Math.sqrt(1 - (x / 31) ** 2);
        g.fillRect(48 + x, Math.round(36 - u), 1, Math.round(u + d));
      }
      R(g, '#5a0414', 20, 36, 56, 3);
      R(g, '#ff8a94', 38, 42, 14, 3);
      mid(g, '口紅', 118, 8, '#8a0a2c', 28, true);
    },
  ],
  record: [
    '#8affe0',
    g => {
      R(g, '#0c3a3c', 0, 0, 152, 76);
      disc(g, '#0a0a12', 40, 38, 33);
      for (const q of [29, 24, 19]) {
        disc(g, '#24243a', 40, 38, q);
        disc(g, '#0a0a12', 40, 38, q - 1);
      }
      disc(g, '#ff7a3c', 40, 38, 11);
      disc(g, '#0a0a12', 40, 38, 2);
      line(g, '#e8e8f0', 76, 6, 62, 40, 2);
      mid(g, 'レコード', 112, 12, '#8affe0', 18);
      mid(g, '深夜三時まで', 112, 42, '#fff0c0', 11);
      mid(g, '中古・輸入盤', 112, 56, '#ff9a5a', 11);
    },
  ],
};
const SLEEVES = [
  ['麻雀', '#8dffb0'],
  ['喫茶', '#ffc060'],
  ['サウナ', '#ff6a5a'],
  ['カラオケ', '#ff6ac0'],
  ['歯科', '#58dcff'],
  ['質', '#ffd23c'],
  ['英会話', '#6a90ff'],
  ['占い', '#d890ff'],
  ['焼鳥', '#ff7a4a'],
  ['居酒屋', '#ffa040'],
  ['ホテル', '#ff5a9a'],
  ['囲碁将棋', '#ffd080'],
  ['ビリヤード', '#6affb8'],
  ['書店', '#ffd850'],
  ['予備校', '#4aa8ff'],
  ['酒場', '#ff8a5a'],
  ['スナック', '#ff70a0'],
  ['レコード', '#7dffe0'],
  ['寿司', '#ffb050'],
  ['薬', '#7dff9a'],
];

export default {
  id: 'shinjuku',
  name: 'Shinjuku',
  jp: '首都高 新宿',
  road: 'Shuto Expressway Route 4',
  kind: 'express',
  segs: [
    [100, 0],
    [205, -1 / 230],
    [50, 0],
    [240, 1 / 200],
    [130, 0],
    [230, -1 / 290],
    [120, 0],
    [180, 1 / 220],
    [230, -1 / 190],
    [110, 0],
    [190, 1 / 250],
    [75, 0],
  ],
  sky: ['#e59a5e', '#8c7468', '#25606c', '#102c4e', '#060d24'],
  amb: ['#587a98', '#74553f'],
  fog: [0.0017, 1.35, 0.5],
  moon: [0.62, 0.42, -0.55],
  lamp: { gap: 30, style: 'express', color: SODIUM, power: 0.85 },
  build(ctx) {
    const { path, T0, T1, chunks, glows, atlas, group, mat, glow, addLight } = ctx,
      L = path.len,
      r = rng(77);
    // ---------- where things are ----------
    const N = Math.floor(L / 4) + 1,
      px = new Float32Array(N),
      pz = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const p = path.at(i * 4);
      px[i] = p.x;
      pz[i] = p.z;
    }
    const near = (x, z) => {
      let b = 1e9,
        k = 0;
      for (let i = 0; i < N; i++) {
        const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2;
        if (d < b) {
          b = d;
          k = i;
        }
      }
      return [Math.sqrt(b), k * 4];
    };
    const cells = new Map(),
      key = (i, j) => i * 4096 + j,
      CELL = 48;
    const axes = q => [
        [Math.cos(q[2]), -Math.sin(q[2]), q[3]],
        [Math.sin(q[2]), Math.cos(q[2]), q[4]],
      ],
      sat = (a, b) => {
        const A = axes(a),
          B = axes(b),
          dx = b[0] - a[0],
          dz = b[1] - a[1];
        for (const [x, z] of [A[0], A[1], B[0], B[1]]) {
          let e = 0;
          for (const q of [...A, ...B]) e += Math.abs(q[0] * x + q[1] * z) * q[2];
          if (Math.abs(dx * x + dz * z) > e) return false;
        }
        return true;
      };
    const span = q => {
      const c = Math.hypot(q[3], q[4]);
      return [
        Math.floor((q[0] - c) / CELL) + 99,
        Math.floor((q[0] + c) / CELL) + 99,
        Math.floor((q[1] - c) / CELL) + 99,
        Math.floor((q[1] + c) / CELL) + 99,
      ];
    };
    const reg = (x, z, ry, hw, hd) => {
      const q = [x, z, ry, hw, hd],
        [a, b, c, d] = span(q);
      for (let i = a; i <= b; i++)
        for (let j = c; j <= d; j++) {
          const k = key(i, j);
          cells.has(k) ? cells.get(k).push(q) : cells.set(k, [q]);
        }
    };
    const taken = (x, z, ry, hw, hd) => {
      const q = [x, z, ry, hw, hd],
        [a, b, c, d] = span(q);
      for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const o of cells.get(key(i, j)) || []) if (sat(q, o)) return true;
      return false;
    };
    const clear = (x, z, ry, hw, hd, min) => {
      const c = Math.cos(ry),
        s = Math.sin(ry);
      for (const u of [-1, 0, 1])
        for (const v of [-1, 0, 1]) {
          const [d, at] = near(x + c * hw * u + s * hd * v, z - s * hw * u + c * hd * v);
          if (d < (at < T0 + 6 || at > T1 - 6 ? 40 : min)) return false;
        }
      return true;
    };
    // landmarks: name: [x, z, yaw, half size]
    const LM = {
      tocho: [1466, -33, -1.93, 58, 24],
      clock: [1594, -508, -1.17, 32, 32],
      cocoon: [1936, -735, 0, 26, 26],
      tri: [806, -587, 0.3, 34, 34],
      slab: [2032, -672, -0.77, 38, 33],
      cross: [1905, -255, -1.75, 30, 20],
    };
    for (const q of Object.values(LM)) reg(...q);
    const VIEWS = [
      [325, 'tocho'],
      [390, 'tocho'],
      [470, 'tocho'],
      [590, 'tri'],
      [650, 'tri'],
      [900, 'tocho'],
      [950, 'tocho'],
      [1000, 'tocho'],
      [1050, 'tocho'],
      [1100, 'tocho'],
      [1280, 'clock'],
      [1330, 'clock'],
      [1390, 'clock'],
      [1560, 'cross'],
      [1600, 'cross'],
      [1820, 'cocoon'],
      [1870, 'cocoon'],
      [1920, 'cocoon'],
    ].map(([s, n]) => {
      const p = path.pos(s, -2),
        q = LM[n],
        dx = q[0] - p.x,
        dz = q[1] - p.z,
        d = Math.hypot(dx, dz);
      return [p.x, p.z, dx / d, dz / d, d, (q[3] + 22) / d];
    });
    const cap = (x, z, rad) => {
      let h = 999;
      for (const [vx, vz, dx, dz, D, w] of VIEWS) {
        const ex = x - vx,
          ez = z - vz,
          f = ex * dx + ez * dz;
        if (f < 6 || f > D) continue;
        if (Math.abs(ex * dz - ez * dx) < w * f + rad) h = Math.min(h, 2 + f * 0.075);
      }
      return h;
    };

    // ---------- textures ----------
    const ad = {};
    for (const k in ADS) ad[k] = atlas.draw(152, 76, ADS[k][1]);
    const rr = rng(9),
      scenes = SCENES.map(f =>
        atlas.draw(72, 40, g => {
          f(g);
          R(g, '#1c1a24', 35, 0, 2, 40);
        }),
      );
    const window3 = (g, x, y, w, h, on) =>
      R(g, on ? pick(rr, ['#ffc476', '#ffe2a8', '#bfe8ea', '#ffb05a', '#ffd9a0']) : '#1c222e', x, y, w, h);
    const TX = {
      granite: atlas.draw(48, 96, g => {
        R(g, '#a79f9c', 0, 0, 48, 96);
        for (let y = 0; y < 96; y += 6)
          for (let x = 0; x < 48; x += 6) {
            R(g, '#c9c1ba', x, y, 6, 1);
            R(g, '#c9c1ba', x, y, 1, 6);
            window3(g, x + 2, y + 2, 3, 3, rr() < 0.22);
          }
        for (const x of [0, 24]) {
          R(g, '#e2d8cc', x, 0, 2, 96);
          R(g, '#5a5562', x + 11, 0, 2, 96);
        }
      }),
      ladder: atlas.draw(24, 48, g => {
        R(g, '#39404e', 0, 0, 24, 48);
        for (let y = 0; y < 48; y += 4) for (let x = 0; x < 24; x += 4) window3(g, x + 1, y + 1, 3, 2, rr() < 0.62);
      }),
      deco: atlas.draw(48, 64, g => {
        R(g, '#a88f78', 0, 0, 48, 64);
        for (let x = 0; x < 48; x += 8) {
          R(g, '#d8bc98', x, 0, 3, 64);
          for (let y = 0; y < 64; y += 5) window3(g, x + 4, y + 1, 3, 3, rr() < 0.34);
        }
        for (let y = 0; y < 64; y += 32) R(g, '#ecd2ac', 0, y, 48, 2);
      }),
      black: atlas.draw(48, 48, g => {
        R(g, '#14161f', 0, 0, 48, 48);
        for (let y = 0; y < 48; y += 4)
          for (let x = 0; x < 48; x += 4) window3(g, x + 1, y + 1, 3, 2, rr() < 0.4 && ((y / 4) | 0) % 5 != 2);
      }),
      white: atlas.draw(48, 64, g => {
        R(g, '#b8bcc4', 0, 0, 48, 64);
        for (let x = 0; x < 48; x += 6) {
          R(g, '#e4e6ea', x, 0, 2, 64);
          for (let y = 0; y < 64; y += 4) window3(g, x + 2, y + 1, 4, 2, rr() < 0.3);
        }
      }),
      teal: atlas.draw(48, 64, g => {
        R(g, '#0f2a36', 0, 0, 48, 64);
        for (let y = 0; y < 64; y += 5) {
          const on = rr() < 0.5;
          for (let x = 0; x < 48; x += 6) window3(g, x + 1, y + 1, 5, 3, on ? rr() < 0.75 : rr() < 0.1);
          R(g, '#24505c', 0, y, 48, 1);
        }
      }),
      clock: atlas.draw(64, 64, g => {
        R(g, '#3a2a22', 0, 0, 64, 64);
        disc(g, '#ffcf80', 32, 32, 30);
        disc(g, '#fff6dc', 32, 32, 27);
        for (let i = 0; i < 12; i++) {
          const a = (i * PI) / 6,
            q = i % 3 ? 3 : 5;
          R(g, '#33201a', Math.round(32 + Math.sin(a) * 22 - q / 2), Math.round(32 - Math.cos(a) * 22 - q / 2), q, q);
        }
      }),
      shops: [0, 1, 2].map(k =>
        atlas.draw(128, 22, g => {
          R(g, '#1a1420', 0, 0, 128, 22);
          let x = 1;
          const q = rng(40 + k);
          while (x < 122) {
            const w = (12 + q() * 16) | 0,
              c = pick(q, ['#ffcf80', '#ffe8b8', '#bff0e8', '#ff9a6a', '#ffc0d0', '#ffb050']);
            R(g, c, x, 8, w - 2, 14);
            R(g, pick(q, ['#d8302c', '#1c8a5a', '#2c5ac8', '#f0b030', '#e8508a', '#f4f0e8']), x, 3, w - 2, 5);
            for (let i = 2; i < w - 4; i += 4) R(g, '#fffbe8', x + i, 5, 2, 1);
            for (let i = 0; i < 3; i++) R(g, ['#7a3a28', '#3a4a5a', '#6a5a3a'][i], (x + 2 + q() * (w - 6)) | 0, (14 + q() * 4) | 0, 2, 7);
            x += w;
          }
        }),
      ),
      lot: atlas.draw(96, 96, g => {
        R(g, '#14121c', 0, 0, 96, 96);
        const q = rng(6);
        for (let i = 0; i < 70; i++) {
          const c = pick(q, ['#1d1b28', '#22202e', '#181622', '#262030']);
          R(g, c, (q() * 90) | 0, (q() * 90) | 0, (6 + q() * 16) | 0, (6 + q() * 16) | 0);
        }
        for (let i = 0; i < 30; i++) R(g, pick(q, ['#ffc060', '#c8f0e0', '#ff7a5a', '#ffe0a0']), (q() * 94) | 0, (q() * 94) | 0, 2, 1);
      }),
      street: [0, 1, 2].map(k =>
        atlas.draw(96, 40, g => {
          const q = rng(20 + k);
          R(g, '#3a2a24', 0, 0, 96, 40);
          for (let x = 0; x < 96; x++)
            for (let y = 7; y < 33; y++) {
              const d = Math.hypot(((x + 16) % 48) - 24, (y - 20) * 0.9),
                b = Math.max(0, 1 - d / 26);
              g.fillStyle = `rgb(${(46 + b * 120) | 0},${(32 + b * 66) | 0},${(32 + b * 22) | 0})`;
              g.fillRect(x, y, 1, 1);
            }
          R(g, '#a07a58', 0, 6, 96, 1);
          R(g, '#a07a58', 0, 33, 96, 1);
          for (let x = 3; x < 96; x += 12) R(g, '#d8c0a0', x, 20, 6, 1);
          for (const y of [0, 34])
            for (let x = 0; x < 96; x += 3) R(g, pick(q, ['#6a4430', '#8a5a38', '#b87840', '#5a4a58', '#c86a50']), x, y, 3, 6);
          for (let i = 0; i < 4; i++) {
            const x = (q() * 80) | 0,
              y = q() < 0.5 ? 9 : 26;
            R(g, pick(q, ['#c8a030', '#d8d8d8', '#30405a', '#8a2a24']), x, y, 11, 5);
            R(g, '#1a1c28', x + 3, y + 1, 4, 3);
          }
          for (let i = 0; i < 10; i++)
            R(g, pick(q, ['#f0e0d0', '#d85a4a', '#5a8ac8']), (q() * 94) | 0, q() < 0.5 ? 3 + q() * 3 : 34 + q() * 3, 1, 2);
          if (k == 1) for (let y = 8; y < 32; y += 4) R(g, '#e8dcc8', 40, y, 9, 2);
        }),
      ),
      avenue: [0, 1, 2].map(k =>
        atlas.draw(120, 80, g => {
          const q = rng(30 + k);
          R(g, '#241c22', 0, 0, 120, 80);
          for (let x = 0; x < 120; x++)
            for (let y = 0; y < 64; y++) {
              const d = Math.hypot(((x + 30) % 60) - 30, (y - 56) * 0.8),
                b = Math.max(0, 1 - d / 44);
              g.fillStyle = `rgb(${(40 + b * 150) | 0},${(30 + b * 84) | 0},${(34 + b * 26) | 0})`;
              g.fillRect(x, y, 1, 1);
            }
          R(g, '#c8b498', 0, 14, 120, 1);
          for (let x = 4; x < 120; x += 20) {
            R(g, '#e8d8b8', x, 30, 10, 1);
            R(g, '#e8d8b8', x, 46, 10, 1);
          }
          R(g, '#d0a868', 0, 63, 120, 1);
          for (let x = 0; x < 120; x += 4) for (let y = 64; y < 80; y += 4) R(g, ((x + y) >> 2) % 2 ? '#a86c40' : '#965e3a', x, y, 4, 4);
          R(g, '#e8b030', 0, 69, 120, 1);
          for (let i = 0; i < 16; i++) {
            const x = (q() * 118) | 0;
            R(g, pick(q, ['#f0e0d0', '#d85a4a', '#5a8ac8', '#2a2030', '#f0c050']), x, 65 + q() * 11, 2, 3);
          }
          if (k == 1) {
            for (let y = 2; y < 62; y += 6) R(g, '#efe6d4', 52, y, 16, 3);
            R(g, '#efe6d4', 74, 14, 2, 48);
          }
          if (k == 2) {
            for (let i = 0; i < 5; i++) {
              R(g, '#ffb030', 6 + i * 22, 52, 16, 8);
              R(g, '#241a20', 10 + i * 22, 53, 7, 6);
              R(g, '#fff6d0', 13 + i * 22, 55, 2, 2);
            }
          }
        }),
      ),
      alley: atlas.draw(40, 80, g => {
        R(g, '#2a1620', 0, 0, 40, 80);
        const q = rng(3);
        for (let y = 0; y < 80; y += 5) {
          R(g, pick(q, ['#ff8a4a', '#ff4a6a', '#ffc060', '#ff6ab0', '#6ae8d0']), 0, y, 7, 4);
          R(g, pick(q, ['#ffb060', '#ff5a5a', '#ffe0a0', '#7ab8ff']), 33, y, 7, 4);
        }
        for (let x = 7; x < 33; x++)
          for (let y = 0; y < 80; y++) {
            const b = Math.abs(x - 20) / 13;
            g.fillStyle = `rgb(${(60 + b * 130) | 0},${(26 + b * 40) | 0},${(34 + b * 30) | 0})`;
            g.fillRect(x, y, 1, 1);
          }
        for (let i = 0; i < 9; i++) R(g, pick(q, ['#1c1828', '#f0e4d0', '#3a5a8a']), (10 + q() * 20) | 0, (q() * 78) | 0, 2, 3);
      }),
      arch: atlas.draw(64, 64, g => {
        R(g, '#4a3a38', 0, 0, 64, 64);
        for (let y = 0; y < 64; y += 4) for (let x = ((y / 4) % 2) * 4; x < 64; x += 8) R(g, '#5c4640', x, y, 7, 3);
        g.fillStyle = '#1c1018';
        for (let x = 6; x < 58; x++) {
          const h = Math.sqrt(1 - ((x - 32) / 26) ** 2) * 22;
          g.fillRect(x, 34 - h, 1, 30 + h);
        }
        R(g, '#d8702c', 8, 44, 48, 20);
        R(g, '#ffc060', 10, 48, 44, 12);
        R(g, '#8a1c20', 8, 40, 48, 6);
        mid(g, '酒 焼鳥', 32, 40, '#ffe8c0', 6);
        for (let x = 11; x < 56; x += 9) {
          R(g, '#ff4a34', x, 47, 5, 6);
          R(g, '#ffd080', x + 2, 49, 1, 2);
        }
        man(g, 18, 62, 10, '#2a3050');
        man(g, 36, 62, 10, '#5a2430');
        man(g, 42, 62, 10, '#d8d0c0');
      }),
      train: [0, 1, 2].map(k =>
        atlas.draw(156, 30, g => {
          const q = rng(60 + k);
          R(g, '#c3cad0', 0, 0, 156, 30);
          R(g, '#e4eaee', 0, 0, 156, 2);
          R(g, '#9ed030', 0, 5, 156, 2);
          R(g, '#9ed030', 0, 18, 156, 3);
          R(g, '#8a929c', 0, 27, 156, 3);
          for (let i = 0; i < 4; i++) {
            const x = 11 + i * 38;
            R(g, '#5a626c', x - 1, 7, 18, 20);
            R(g, '#aab2ba', x, 7, 7, 20);
            R(g, '#aab2ba', x + 9, 7, 7, 20);
            R(g, '#fff0c4', x + 1, 9, 5, 8);
            R(g, '#fff0c4', x + 10, 9, 5, 8);
            if (i < 3) {
              R(g, '#4a5260', x + 18, 8, 18, 10);
              R(g, '#ffeab4', x + 19, 9, 16, 8);
            }
          }
          R(g, '#ffeab4', 2, 9, 6, 8);
          R(g, '#ffeab4', 146, 9, 7, 8);
          for (let i = 0; i < 26; i++) {
            const x = (3 + q() * 148) | 0,
              h = (3 + q() * 4) | 0;
            const d = g.getImageData(0, 0, 1, 1);
            R(g, pick(q, ['#2a2430', '#4a3038', '#2c3a50', '#5a4a40']), x, 17 - h, 3, h);
            R(g, '#2a1c20', x, 17 - h - 1, 2, 2);
          }
          for (let i = 0; i < 5; i++) R(g, '#c3cad0', [28, 47, 66, 104, 142][i], 7, 1, 11);
        }),
      ),
      face: atlas.draw(30, 34, g => {
        R(g, '#c9d0d6', 0, 0, 30, 34);
        R(g, '#1a1e2a', 2, 6, 26, 14);
        R(g, '#ffdf9a', 4, 8, 6, 8);
        R(g, '#2c3444', 12, 8, 14, 10);
        R(g, '#9ed030', 0, 21, 30, 4);
        R(g, '#1a0c08', 5, 1, 20, 5);
        mid(g, '新宿', 15, 0, '#ffb030', 6);
        R(g, '#fffbe0', 2, 27, 5, 3);
        R(g, '#fffbe0', 23, 27, 5, 3);
      }),
      fan: atlas.draw(12, 12, g => {
        R(g, '#8a8894', 0, 0, 12, 12);
        disc(g, '#1c1a24', 5, 5, 4);
        R(g, '#5a5864', 5, 2, 1, 8);
        R(g, '#5a5864', 2, 5, 8, 1);
      }),
      bath: atlas.draw(16, 90, g => {
        R(g, '#d8d0c4', 0, 0, 16, 90);
        mid(g, '富士の湯', 8, 8, '#1c3a8a', 14, true);
      }),
      noren: atlas.draw(40, 18, g => {
        R(g, '#1c3a8a', 0, 0, 40, 18);
        for (const x of [10, 20, 30]) R(g, '#0c1a40', x, 5, 1, 13);
        mid(g, 'ゆ', 20, 1, '#fff6e0', 16);
      }),
    };
    // expressway signs: white on green, amber dot matrix
    const G = '#0b6a3e',
      arrow = (g, x, y, dir, c = '#ffffff') => {
        if (dir === 'down') {
          R(g, c, x - 1, y - 7, 4, 9);
          for (let i = 0; i < 6; i++) R(g, c, x - 5 + i, y + 2 + i, 12 - i * 2, 1);
        } else if (dir === 'up') {
          R(g, c, x - 1, y, 4, 12);
          for (let i = 0; i < 6; i++) R(g, c, x - i, y - 6 + i, 2 + i * 2, 1);
        } else {
          line(g, c, x + 5, y + 5, x - 3, y - 3, 3);
          R(g, c, x - 5, y - 6, 9, 3);
          R(g, c, x - 5, y - 6, 3, 9);
        }
      };
    const guide = (w, h, f, bg = G) =>
      atlas.draw(w, h, g => {
        R(g, '#f4f6f0', 0, 0, w, h);
        R(g, bg, 2, 2, w - 4, h - 4);
        f(g, w, h);
      });
    const shield = (g, x, y, s) => {
      R(g, '#ffffff', x, y, 20, 19);
      R(g, G, x + 1, y + 1, 18, 17);
      R(g, '#ffffff', x + 3, y + 3, 14, 13);
      mid(g, s, x + 10, y + 3, G, 13);
    };
    const SG = {
      s1: guide(150, 58, g => {
        shield(g, 7, 7, '4');
        mid(g, '新宿', 74, 6, '#fff', 28);
        mid(g, 'Shinjuku', 74, 39, '#fff', 13);
        mid(g, '出口', 128, 8, '#ffe05a', 14);
        mid(g, '1km', 128, 32, '#fff', 16);
      }),
      s2: guide(120, 58, g => {
        arrow(g, 16, 28, 'exit');
        mid(g, '新宿', 68, 6, '#fff', 28);
        mid(g, 'Shinjuku', 68, 39, '#fff', 13);
        R(g, '#ffd23c', 98, 7, 16, 28);
        mid(g, '出口', 106, 7, '#1a1a1a', 13, true);
      }),
      s3: guide(150, 58, g => {
        shield(g, 7, 6, '4');
        mid(g, '中央道', 84, 5, '#fff', 25);
        mid(g, 'Chuo Expwy', 84, 32, '#fff', 12);
        arrow(g, 52, 47, 'down');
        arrow(g, 104, 47, 'down');
      }),
      s4: guide(130, 58, g => {
        arrow(g, 16, 28, 'exit');
        mid(g, '渋谷', 70, 4, '#fff', 25);
        mid(g, 'Shibuya', 70, 31, '#fff', 12);
        mid(g, '中央環状', 70, 44, '#ffe05a', 10);
        R(g, '#fff', 101, 7, 22, 17);
        mid(g, 'C2', 112, 8, G, 14);
      }),
      s5: guide(130, 58, g => {
        mid(g, '初台', 46, 6, '#fff', 28);
        mid(g, 'Hatsudai', 46, 39, '#fff', 13);
        mid(g, '出口', 102, 8, '#ffe05a', 15);
        mid(g, '600m', 102, 32, '#fff', 15);
      }),
      s6: guide(140, 72, g => {
        [
          ['永福', 'Eifuku', '2'],
          ['高井戸', 'Takaido', '5'],
          ['八王子', 'Hachioji', '35'],
        ].forEach(([a, b, c], i) => {
          Atlas.text(g, a, 6, 5 + i * 22, '#fff', 17);
          Atlas.text(g, b, 62, 11 + i * 22, '#fff', 11);
          Atlas.text(g, c + 'km', 112 - (c.length - 1) * 6, 7 + i * 22, '#fff', 14);
        });
      }),
      s7: guide(116, 58, g => {
        arrow(g, 14, 28, 'exit');
        mid(g, '永福', 66, 6, '#fff', 28);
        mid(g, 'Eifuku', 66, 39, '#fff', 13);
        R(g, '#ffd23c', 95, 7, 16, 28);
        mid(g, '出口', 103, 7, '#1a1a1a', 13, true);
      }),
      s8: guide(140, 58, g => {
        mid(g, '永福', 46, 6, '#fff', 28);
        mid(g, 'Eifuku', 46, 39, '#fff', 13);
        mid(g, '出口', 106, 8, '#ffe05a', 15);
        mid(g, '500m', 106, 32, '#fff', 15);
      }),
      pa: guide(
        66,
        66,
        g => {
          mid(g, 'P', 33, 4, '#fff', 36);
          mid(g, '非常駐車帯', 33, 48, '#fff', 11);
        },
        '#1450a8',
      ),
      sos: guide(40, 40, g => {
        mid(g, 'SOS', 20, 5, '#fff', 15);
        mid(g, '電話', 20, 22, '#ffe05a', 13);
      }),
      sp: atlas.draw(32, 32, g => {
        disc(g, '#ffffff', 16, 16, 15);
        disc(g, '#d01c1c', 16, 16, 14);
        disc(g, '#ffffff', 16, 16, 10);
        mid(g, '50', 16, 9, '#1c3a9a', 14);
      }),
    };
    const vms = (a, b) =>
        atlas.draw(132, 40, g => {
          R(g, '#0c0a0c', 0, 0, 132, 40);
          for (let y = 3; y < 38; y += 2) for (let x = 3; x < 130; x += 2) R(g, '#241306', x, y, 1, 1);
          mid(g, a, 66, 3, '#ffb028', 16);
          mid(g, b, 66, 21, a === '走行注意' ? '#ff5a30' : '#ffb028', 16);
        }),
      VM = [vms('夜間走行注意', '新宿まで 5分'), vms('この先カーブ', '速度落せ'), vms('永福まで 8分', '渋滞なし')];
    const letters = [
      ['ホテル', '#ff4a8a'],
      ['パチンコ', '#ffb42a'],
      ['サウナ', '#ff5a3c'],
      ['ボウリング', '#58dcff'],
      ['キャバレー', '#ff5ac8'],
      ['純喫茶', '#ffc850'],
      ['ディスコ', '#a070ff'],
      ['中華そば', '#ff7a3a'],
      ['旅館', '#5af0b0'],
    ].map(([s, c]) => [
      atlas.draw(Atlas.measure(s, 26) + 2, 28, g => {
        Atlas.text(g, s, 1, 0, c, 26);
      }),
      c,
    ]);
    const sleeve = ([s, c], size = 22) => atlas.sign(s, { fg: c, bg: '#160c18', vertical: true, size, pad: 5 });

    // ---------- helpers that build along the road ----------
    const layL = s => 3.7 * Math.min(sm(586, 596, s), 1 - sm(638, 652, s)),
      rampOpen = s => (s >= 949 ? 5.95 * (1 - sm(972, 1010, s)) : 0),
      wall = (s, sd) => 8.25 + (sd < 0 ? layL(s) + rampOpen(s) : 0);
    const pt = (s, lat, y) => {
      const p = path.pos(s, lat, y);
      return [p.x, p.y, p.z];
    };
    /** One slab of a swept surface: from |lat| a0,y0 to a1,y1; a's may differ at both ends; flip faces away from the road */
    const strip = (m, s, e, sd, a, y0, b, y1, flip = false, a2 = a, b2 = b, uv) => {
      const A = pt(s, sd * a, y0),
        B = pt(e, sd * a2, y0),
        C = pt(e, sd * b2, y1),
        D = pt(s, sd * b, y1);
      sd < 0 !== flip ? m.quad(A, B, C, D, uv) : m.quad(B, A, D, C, uv);
    };
    const pillar = (m, x, z, w, d, y0, y1) => m.box(x, y0, z, w, y1 - y0, d);

    // ---------- the expressway ----------
    const con = [mul('#8d8790', 1), mul('#847e88', 1), mul('#969098', 1)],
      steel = '#77808c';
    for (let s = T0; s < T1; s += 3) {
      const e = Math.min(T1, s + 3),
        m = chunks.at(s),
        k = (s - T0) / 3;
      m.at(ID);
      for (const sd of [-1, 1]) {
        const a = wall(s + 0.01, sd),
          b = wall(e, sd),
          c = con[((k * 7 + (sd > 0)) % 3) | 0];
        m.set(c, 0.012);
        strip(m, s, e, sd, a, 0, a + 0.13, 0.26, false, b, b + 0.13);
        strip(m, s, e, sd, a + 0.13, 0.26, a + 0.19, 0.84, false, b + 0.13, b + 0.19);
        strip(m, s, e, sd, a + 0.19, 0.84, a + 0.52, 0.84, false, b + 0.19, b + 0.52);
        m.set(c, 0.03);
        strip(m, s, e, sd, a + 0.52, -0.5, a + 0.52, 0.84, true, b + 0.52, b + 0.52);
        m.set('#5c6a6e', 0.04);
        strip(m, s, e, sd, a + 0.3, -2.1, a + 0.52, -0.5, true, b + 0.3, b + 0.52);
        m.set('#2c3038', 0.03);
        strip(m, s, e, sd, 0, -2.1, a + 0.3, -2.1, true, 0, b + 0.3);
        if (k % 2 === 0) {
          m.set('#3a3640');
          m.at(path.frame(s, sd * (a + 0.18), 0)).box(0, 0.02, 0, 0.1, 0.83, 0.07);
          m.at(ID);
        }
        // steel rail on short posts
        m.set(steel, 0.02, 0.45);
        const P0 = pt(s, sd * (a + 0.34), 1.12),
          P1 = pt(e, sd * (b + 0.34), 1.12);
        m.bar(P0, P1, 0.11);
        m.bar([P0[0], 0.82, P0[2]], P0, 0.08);
        if (a > 8.6 || b > 8.6) {
          m.set('#3c3638', 0.05, 0.4);
          strip(m, s, e, sd, 8.45, 0.001, a + 0.1, 0.001, false, 8.45, b + 0.1);
          if (a > 9.4 && b > 9.4) {
            m.set('#d8d4c8', 0.1);
            strip(m, s, e, sd, a - 0.6, 0.012, a - 0.45, 0.012, false, b - 0.6, b - 0.45);
          }
        }
        // delineators on the parapet
        if (k % 4 === 1) {
          const q = m.at(path.frame(s, sd * (a + 0.2), 0.84));
          q.set('#c8c8c8', 0.1).box(0, 0, 0, 0.1, 0.2, 0.06);
          q.set(sd < 0 ? '#ffffff' : '#ffb030', 2.4).box(0, 0.05, 0.04, 0.09, 0.11, 0.02);
        }
      }
      // low median with anti-glare fins
      const md = ctx.median.at(s);
      md.at(ID).set(con[(k % 3) | 0], 0.012);
      for (const sd of [-1, 1]) {
        strip(md, s, e, -sd, -0.3, 0, -0.17, 0.5);
      }
      md.set('#a39da4', 0.015);
      {
        const A = pt(s, -0.17, 0.5),
          B = pt(s, 0.17, 0.5),
          C = pt(e, 0.17, 0.5),
          D = pt(e, -0.17, 0.5);
        md.quad(A, B, C, D);
      }
      for (const o of [0.4, 1.9]) {
        const q = md.at(path.frame(s + o, 0, 0.5));
        q.set('#2f7a5c', 0.07).push(new THREE.Matrix4().makeRotationY(0.6)).box(0, 0, 0, 0.26, 0.46, 0.05).pop();
      }
      if (k % 2 === 0)
        md.at(path.frame(s + 1.1, 0, 0.5))
          .set('#ffb030', 1.7)
          .box(0, 0.02, 0, 0.09, 0.09, 0.07);
    }
    for (let s = T0 + 34; s < T1 - 10; s += 40) {
      // expansion joints, piers under the deck
      const m = chunks.at(s).at(path.frame(s, 0, 0));
      m.set('#6a6e78', 0.02, 0.6).box(0, 0, -0.22, 16.3, 0.014, 0.08).box(0, 0, 0.22, 16.3, 0.014, 0.08);
      m.set('#0b0a10');
      for (let x = -8; x <= 8; x += 0.5) m.box(x, 0, 0, 0.24, 0.012, 0.34);
      m.set('#5e5a66', 0.03);
      pillar(m, 0, 6, 3, 2.6, FLOOR, -4);
      m.box(0, -4, 6, 13, 1.8, 2.6, '').box(-4.5, -5.2, 6, 3.6, 1.2, 2.6, '').box(4.5, -5.2, 6, 3.6, 1.2, 2.6, '');
    }
    // noise barriers: steel posts, curved tops, panes glowing with the city behind them
    const barrier = (sd, a, b, hue) => {
      const c = lin(hue);
      for (let s = a; s < b; s += 3) {
        const e = Math.min(b, s + 3),
          m = chunks.at(s),
          q = glows.at(s),
          w = wall(s, sd) + 0.34,
          f = path.frame(s, sd * w, 0);
        m.at(f)
          .set('#59646e', 0.05)
          .box(0, 0.84, 0, 0.14, 1.75, 0.16)
          .bar([0, 2.55, 0], [-sd * 0.5, 3.15, 0], 0.13);
        m.at(ID).set('#7d8a92', 0.06);
        for (const [l, y] of [
          [w, 1.72],
          [w, 2.56],
          [w - 0.5, 3.16],
        ])
          m.bar(pt(s, sd * l, y), pt(e, sd * l, y), 0.07);
        q.at(ID);
        q.set(c, 0.2);
        strip(q, s, e, sd, w, 1.72, w, 0.86);
        q.set(c, 0.13);
        strip(q, s, e, sd, w, 2.56, w, 1.72, false, w, w, [0, 0.35, 1, 1]);
        q.set(c, 0.1);
        strip(q, s, e, sd, w - 0.5, 3.15, w, 2.56, false, w - 0.5, w, [0, 0.5, 1, 1]);
      }
    };
    barrier(1, T0 + 3, T0 + 48, '#5ad0c0');
    barrier(-1, T0 + 3, T0 + 30, '#5ad0c0');
    barrier(1, 648, 702, '#ffb060');
    barrier(-1, 720, 786, '#58c8d0');
    barrier(1, 1204, 1282, '#5ad0c0');
    barrier(-1, 1690, 1744, '#ff9a5a');
    barrier(1, 1960, 2030, '#5ad0c0');
    barrier(-1, T1 - 60, T1 - 3, '#5ad0c0');
    barrier(1, T1 - 42, T1 - 3, '#5ad0c0');
    // chevron light boards on the outside of the tight curves
    const chevrons = (a, b, sd) => {
      for (let s = a, i = 0; s < b; s += 9, i++) {
        const m = chunks.at(s).at(path.frame(s, sd * (wall(s, sd) + 0.34), 0, sd * 0.12));
        m.set('#17141c', 0.02).box(0, 1.14, 0, 1.5, 0.98, 0.1, '');
        m.set('#4a4858').box(0, 0.84, 0, 0.1, 0.32, 0.1);
        const d = -sd;
        m.set(lin('#ff8a1c'), 5, 0, 6, (i * 0.28) % 1);
        for (const o of [-0.34, 0.22])
          for (const q of [-1, 1]) {
            const x = d * (o - 0.14),
              t = d * (o + 0.2),
              y = 1.63,
              h = 0.38 * q;
            const A = [x, y + h, 0.06],
              B = [x + d * 0.2, y + h, 0.06],
              C = [t + d * 0.2, y, 0.06],
              D = [t, y, 0.06];
            d > 0 === q > 0 ? m.quad(D, C, B, A) : m.quad(A, B, C, D);
          }
      }
    };
    chevrons(446, 610, 1);
    chevrons(700, 905, -1);
    chevrons(1420, 1556, -1);
    chevrons(1596, 1790, 1);
    chevrons(1968, 2120, -1);

    // gantries. +z of path.frame looks at our traffic
    const gantry = (s, list, both = false) => {
      const m = chunks.at(s).at(path.frame(s, 0, 0)),
        xs = both ? [-9.3, 9.3] : [-9.3];
      m.set('#6c7680', 0.03, 0.2);
      for (const x of xs) {
        m.cyl(x, -2, 0, 0.26, 0.2, 11.2, 8).box(x + (x < 0 ? 0.3 : -0.3), 0.2, 0, 0.5, 1.1, 0.5);
      }
      const x1 = both ? 9.3 : -0.2;
      for (const y of [8.2, 9.1]) m.bar([-9.3, y, 0], [x1, y, 0], 0.16);
      for (let x = -9, i = 0; x < x1 - 0.6; x += 1.1, i++) m.bar([x, i % 2 ? 8.2 : 9.1, 0], [x + 1.1, i % 2 ? 9.1 : 8.2, 0], 0.08);
      for (const [rect, x, w, e = 0.74] of list) {
        const h = (w * rect.h) / rect.w,
          y = 5.5 + (2.9 - Math.min(h, 2.9)) / 2;
        m.set('#39424a').box(x, y - 0.08, 0.1, w + 0.16, h + 0.16, 0.14, '');
        m.set('#4d565e', 0.02);
        for (let q = -w / 2 + 0.5; q < w / 2; q += 1.4) m.box(x + q, y, 0, 0.08, h, 0.1);
        m.set('#ffffff', e, 0, 1).sign(rect, x, y, 0.19, w, h);
        if (e < 1.3) {
          m.set('#4a525a').box(x, y - 0.35, 0.75, w * 0.9, 0.1, 0.16, '');
          m.set('#fff4d8', 3).box(x, y - 0.24, 0.72, w * 0.86, 0.05, 0.08);
          glows
            .at(s)
            .at(path.frame(s, x, y))
            .set('#d8ffe8', 0.22)
            .quad([-w / 2, 1.8, 0.24], [w / 2, 1.8, 0.24], [w / 2, -0.1, 0.24], [-w / 2, -0.1, 0.24]);
        }
      }
    };
    gantry(402, [[VM[0], -4, 6.8, 2.2]]);
    gantry(476, [[SG.s1, -4, 7.2]]);
    gantry(
      664,
      [
        [SG.s2, -6.4, 5],
        [SG.s3, -0.9, 5.8],
      ],
      true,
    );
    gantry(700, [[VM[1], -4, 6.6, 2.2]]);
    gantry(1086, [[SG.s5, -4.2, 6.4]]);
    gantry(
      1310,
      [
        [SG.s4, -6.2, 5.6],
        [SG.s3, -0.6, 5.4],
      ],
      true,
    );
    gantry(1424, [[VM[2], -4, 6.6, 2.2]]);
    gantry(1570, [[SG.s6, -4.4, 5.6]]);
    gantry(1814, [[SG.s8, -4, 6.8]]);
    gantry(
      1976,
      [
        [SG.s7, -6.2, 5],
        [SG.s3, -0.8, 5.6],
      ],
      true,
    );
    gantry(2142, [[VM[1], -4, 6.6, 2.2]]);
    for (const s of [380, 770, 1130, 1500, 1900]) {
      const m = chunks.at(s).at(path.frame(s, -8.6, 0));
      m.set('#8a8f98', 0.03).cyl(0, 0.8, 0, 0.05, 0.05, 2.5, 6);
      m.set('#ffffff', 0.9, 0, 1).sign(SG.sp, 0, 2.5, 0.08, 1.1);
    }
    // the same things for the other carriageway, seen from behind
    for (const s of [560, 1240, 1746, 2060]) {
      const m = chunks.at(s).at(path.frame(s, 0, 0));
      m.set('#6c7680', 0.03, 0.2).cyl(9.3, -2, 0, 0.26, 0.2, 11.2, 8);
      for (const y of [8.2, 9.1]) m.bar([9.3, y, 0], [0.4, y, 0], 0.16);
      m.set('#4a535a', 0.03).box(4.4, 5.4, 0, 7, 2.8, 0.14, '');
      m.set('#69747c', 0.05);
      for (let x = 1.2; x < 8; x += 0.9) m.box(x, 5.4, 0.1, 0.1, 2.8, 0.1);
      for (const y of [5.9, 7.6]) m.box(4.4, y, 0.12, 7, 0.12, 0.1);
      m.set('#fff4d8', 2).box(4.4, 5.15, -0.6, 6, 0.06, 0.1, '');
    }

    // emergency lay-by with a service truck and its light arrow
    {
      const m = chunks.at(616);
      m.at(path.frame(616, -8.4, 0))
        .set('#b0a89c', 0.02)
        .box(0, 0, 0, 0.7, 0.2, 3.4)
        .set('#ffc23c', 0.5)
        .box(0, 0.2, 1.4, 0.5, 0.5, 0.16)
        .set('#1a1420')
        .box(0, 0.36, 1.49, 0.5, 0.14, 0.02);
      m.at(path.frame(642, -12, 0))
        .set('#8a8f98')
        .cyl(0, 0.8, 0, 0.06, 0.06, 3.4, 6)
        .set('#fff', 1, 0, 1)
        .sign(SG.pa, 0, 2.6, 0.08, 1.5);
      m.at(path.faceRoad(630, -12.1, 0))
        .set('#0d6a3c', 0.3)
        .box(0, 0.8, 0.1, 0.9, 1.6, 0.5)
        .set('#fff', 1.6, 0, 1)
        .sign(SG.sos, 0, 1.5, 0.37, 0.8);
      addLight(612, -10, 3, { color: '#ffb030', reach: 14, power: 0.7 });
      m.at(path.frame(612, -10.4, 0));
      m.set('#d8a020', 0.06, 0.4)
        .box(0, 0.5, 0, 1.9, 0.5, 5.4, '')
        .box(0, 1, -1.9, 1.85, 1.3, 1.5)
        .set('#10141c', 0, 0.8)
        .box(0, 1.5, -1.92, 1.88, 0.6, 1.2)
        .set('#2a2a32')
        .box(0, 1, 1, 1.85, 0.35, 3.2);
      for (const x of [-0.8, 0.8]) for (const z of [-1.8, 1.7]) m.set('#101014').box(x, 0, z, 0.28, 0.75, 0.75);
      m.set('#14141a').box(0, 1.5, 2.3, 1.9, 1.2, 0.1, '');
      for (let i = 0; i < 5; i++) m.set('#ffa01c', 6, 0, 6, i * 0.18).box(-0.7 + i * 0.35, 2.05, 2.37, 0.16, 0.16, 0.03);
      m.set('#ffa01c', 6, 0, 6, 0.1).box(0.45, 2.25, 2.37, 0.15, 0.15, 0.03).box(0.45, 1.85, 2.37, 0.15, 0.15, 0.03);
      m.set('#ff9a10', 6, 0, 4, 0.3).box(-0.5, 2.3, -1.9, 0.3, 0.2, 0.3).set('#ff9a10', 6, 0, 4, 0.8).box(0.5, 2.3, -1.9, 0.3, 0.2, 0.3);
      m.set('#f22', 2).box(-0.8, 0.7, 2.72, 0.25, 0.16, 0.03).box(0.8, 0.7, 2.72, 0.25, 0.16, 0.03);
      for (let i = 0; i < 4; i++)
        m.set('#ff6a1c', 0.5)
          .cyl(1.1, 0, 4 + i * 2.6, 0.2, 0.04, 0.75, 7)
          .set('#fff', 0.9)
          .cyl(1.1, 0.35, 4 + i * 2.6, 0.14, 0.11, 0.16, 7, false);
    }
    // on-ramp from the street, merging on the left just before the reveal of the towers
    const rin = s => 9.5 + Math.max(0, 925 - s) * 0.062,
      ry = s => -11.6 * (1 - sm(770, 912, s));
    for (let s = 770; s < 949; s += 4) {
      const e = Math.min(949, s + 4),
        m = chunks.at(s).at(ID),
        a = rin(s),
        b = rin(e),
        y0 = ry(s),
        y1 = ry(e),
        q = (l0, l1, h0, h1, front) => {
          const A = pt(s, -l0, y0 + h0),
            B = pt(e, -(l0 + b - a), y1 + h0),
            C = pt(e, -(l1 + b - a), y1 + h1),
            D = pt(s, -l1, y0 + h1);
          front ? m.quad(A, B, C, D) : m.quad(B, A, D, C);
        };
      m.set('#3a3230', 0.06, 0.3);
      q(a, a + 4.7, 0.004, 0.004, true);
      m.set('#d8d4c8', 0.12);
      q(a + 0.35, a + 0.5, 0.014, 0.014, true);
      q(a + 4.2, a + 4.35, 0.014, 0.014, true);
      m.set(con[(s % 3) | 0], 0.02);
      q(a + 4.7, a + 4.9, 0, 0.86, true);
      q(a + 4.9, a + 5.2, 0.86, 0.86, true);
      q(a + 5.2, a + 5.2, -1.6, 0.86, false);
      if (s < 925) {
        q(a - 0.05, a - 0.05, 0, 0.8, false);
        q(a - 0.3, a - 0.05, 0.8, 0.8, true);
        q(a - 0.3, a - 0.3, -1.6, 0.8, true);
      }
      m.set(steel, 0.02, 0.4).bar(pt(s, -(a + 5.05), y0 + 1.1), pt(e, -(b + 5.05), y1 + 1.1), 0.1);
      if (Math.round((s - 770) / 4) % 3 == 0) {
        m.at(path.frame(s, -(a + 5.05), y0 + 0.86))
          .set('#ffb030', 2.2)
          .box(0, 0, 0, 0.12, 0.16, 0.1);
      }
      if (y0 > -9 && Math.round((s - 770) / 4) % 6 == 0)
        m.at(path.frame(s, -(a + 2.4), 0))
          .set('#565260', 0.03)
          .box(0, FLOOR, 0, 1.6, y0 - 1.6 - FLOOR, 1.6);
    }
    {
      const m = chunks.at(946).at(path.frame(947, -8.6, 0));
      m.set('#ffc23c', 0.6)
        .cyl(0, 0, 0.6, 0.5, 0.5, 1.1, 10)
        .set('#1a1420', 0.1)
        .cyl(0, 0.3, 0.6, 0.52, 0.52, 0.22, 10, false)
        .cyl(0, 0.75, 0.6, 0.52, 0.52, 0.22, 10, false)
        .set('#ff9a10', 7, 0, 4, 0.2)
        .box(0, 1.1, 0.6, 0.3, 0.3, 0.3);
      m.at(ID).set('#d8d4c8', 0.1);
      for (let s = 926; s < 946; s += 3) {
        const a = 8.9,
          A = pt(s, -a, 0.012),
          B = pt(s + 0.7, -a, 0.012),
          C = pt(s + 2, -9.5, 0.012),
          D = pt(s + 1.3, -9.5, 0.012);
        m.quad(B, A, D, C);
      }
    }

    for (let s = 770; s < 950; s += 12) {
      const p = path.pos(s + 6, -(rin(s + 6) + 2.5));
      reg(p.x, p.z, -path.at(s + 6).a, 3.4, 7);
    }
    for (const s of [842, 884, 926]) {
      const l = -(rin(s) + 5.05),
        y = ry(s),
        m = chunks.at(s).at(path.frame(s, l, y));
      m.set('#4b4a5e')
        .cyl(0, 0.8, 0, 0.09, 0.06, 6, 6, false)
        .bar([0, 6.8, 0], [1.6, 7.1, 0], 0.09)
        .set(lin(SODIUM), 7)
        .box(1.7, 7, 0, 0.7, 0.12, 0.3, '');
      glows
        .at(s)
        .at(path.frame(s, l, y))
        .set(SODIUM, 0.15, 1)
        .cyl(1.7, 0, 0, 3, 0.2, 7, 12, false);
      addLight(s, l + 1.7, y + 6.9, { color: SODIUM, reach: 20, power: 2, down: 1 });
    }
    // ---------- railway: crosses overhead, comes down beside us, leaves again ----------
    const rlat = s => (s < 1300 ? lerp(98, -17.2, sm(960, 1240, s)) : lerp(-17.2, -105, sm(1455, 1690, s))),
      ryy = s => lerp(10.9, 1.9, sm(1190, 1392, s)),
      RL = [],
      RA = 880,
      RB = 1690;
    {
      let u = 0,
        q = null;
      for (let s = RA; s <= RB; s += 2) {
        const p = path.pos(s, rlat(s), ryy(s));
        if (q) u += Math.hypot(p.x - q.x, p.z - q.z);
        RL.push([u, p.x, p.y, p.z, s]);
        q = p;
      }
    }
    const RLEN = RL[RL.length - 1][0];
    const rail = u => {
      let a = 0,
        b = RL.length - 1;
      if (u <= 0 || u >= RLEN) {
        const i = u <= 0 ? 0 : b - 1,
          A = RL[i],
          B = RL[i + 1],
          t = (u - A[0]) / (B[0] - A[0]);
        return [lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t), A[4]];
      }
      while (b - a > 1) {
        const m = (a + b) >> 1;
        RL[m][0] <= u ? (a = m) : (b = m);
      }
      const A = RL[a],
        B = RL[b],
        t = (u - A[0]) / (B[0] - A[0]);
      return [lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t), A[4]];
    };
    const uAt = s => RL.find(q => q[4] >= s)[0],
      X0 = uAt(1126),
      X1 = uAt(1214);
    {
      let i = 0;
      for (let u = 0; u < RLEN - 1; u += 8, i++) {
        const A = rail(u),
          B = rail(Math.min(RLEN, u + 8)),
          len = Math.hypot(B[0] - A[0], B[2] - A[2]),
          h = Math.atan2(-(B[0] - A[0]), -(B[2] - A[2])),
          m = chunks.at(A[3]),
          mx = (A[0] + B[0]) / 2,
          mz = (A[2] + B[2]) / 2,
          pitch = Math.atan2(B[1] - A[1], len),
          M = T(mx, (A[1] + B[1]) / 2, mz, h).multiply(new THREE.Matrix4().makeRotationX(pitch)),
          truss = u > X0 && u < X1,
          inX = u + 8 > X0 && u < X1;
        reg(mx, mz, h, 5.6, 5);
        m.at(M)
          .set('#6e6873', 0.035)
          .box(0, -1.05, 0, 9.2, 0.75, len + 0.1, 'fb')
          .set('#3a3036')
          .box(0, -0.3, 0, 7.6, 0.12, len + 0.1, 'fbd');
        m.set('#a8b0b8', 0.06, 0.5);
        for (const x of [-2.75, -1.45, 1.45, 2.75]) m.box(x, -0.18, 0, 0.12, 0.16, len + 0.1, 'fbd');
        m.set('#8d8790', 0.035);
        for (const x of [-4.5, 4.5]) m.box(x, -0.3, 0, 0.25, 1.05, len + 0.1, 'fb');
        m.set('#c8b060', 0.3);
        if (i % 2) for (const x of [-4.5, 4.5]) m.box(x, 0.3, 0, 0.3, 0.08, 1.2, 'd');
        if (inX) {
          m.set('#7fa89a', 0.1, 0.2);
          for (const x of [-4.75, 4.75]) {
            m.box(x, 5.2, 0, 0.4, 0.45, len + 0.1, 'fb').box(x, -1.3, 0, 0.45, 0.9, len + 0.1, 'fb');
            m.bar([x, -0.6, len / 2], [x, 5.3, 0], 0.3)
              .bar([x, 5.3, 0], [x, -0.6, -len / 2], 0.3)
              .bar([x, -0.6, 0], [x, 5.3, 0], 0.16);
          }
          m.bar([-4.75, 5.4, 0], [4.75, 5.4, 0], 0.26).bar([-4.75, 5.4, len / 2], [4.75, 5.4, 0], 0.14);
          m.set('#ffd890', 5).box(-2.4, -1.12, 0, 0.25, 0.08, 1.6, '').box(2.4, -1.12, 0, 0.25, 0.08, 1.6, '');
        } else {
          if (i % 5 == 0) {
            m.at(T(mx, (A[1] + B[1]) / 2, mz, h)).set('#5a6670', 0.04);
            for (const x of [-4.7, 4.7]) m.box(x, -1, 0, 0.22, 7.2, 0.22);
            m.bar([-4.7, 5.8, 0], [4.7, 5.8, 0], 0.14).bar([-4.7, 5.2, 0], [4.7, 5.2, 0], 0.1);
          }
        }
        if (!inX || i % 99 == 0) {
          const deck = (A[1] + B[1]) / 2 - 1.05,
            H = deck - FLOOR;
          if (A[1] < 3.4) {
            m.at(T(mx, 0, mz, h));
            if (i % 2 == 0) {
              m.set('#ffffff', 0.95, 0, 1);
              m.push(T(-4.4, 0, -4, -PI / 2))
                .quad([-8, FLOOR, 0], [8, FLOOR, 0], [8, deck, 0], [-8, deck, 0], TX.arch.uv)
                .pop();
              m.push(T(4.4, 0, -4, PI / 2))
                .quad([-8, FLOOR, 0], [8, FLOOR, 0], [8, deck, 0], [-8, deck, 0], TX.arch.uv)
                .pop();
            }
          } else if (i % 3 == 0 && near(mx, mz)[0] > 12) {
            m.at(T(mx, 0, mz, h))
              .set('#6a6470', 0.03)
              .box(-3, FLOOR, 0, 1.5, H, 1.8)
              .box(3, FLOOR, 0, 1.5, H, 1.8)
              .box(0, deck - 1.1, 0, 9, 1.1, 2);
          }
        }
      }
      for (const u of [X0 - 2, X1 + 2]) {
        const A = rail(u),
          B = rail(u + 1),
          h = Math.atan2(-(B[0] - A[0]), -(B[2] - A[2]));
        chunks
          .at(A[3])
          .at(T(A[0], 0, A[2], h))
          .set('#7a747e', 0.04)
          .box(-3.4, FLOOR, 0, 1.8, 21.6, 2)
          .box(3.4, FLOOR, 0, 1.8, 21.6, 2)
          .box(0, 8.4, 0, 9.6, 1.3, 2.4, '');
      }
    }

    // ---------- other expressways overhead ----------
    const tracks = [];
    const overpass = (s0, ang, la, lb) => {
      const c = path.at(s0),
        h = c.a + ang,
        m = chunks.at(s0),
        gl = glows.at(s0),
        M = T(c.x, 0, c.z, -h),
        Y = 8;
      m.at(M);
      reg(c.x + (Math.sin(h) * (la - lb)) / 2, c.z - (Math.cos(h) * (la - lb)) / 2, -h, 7.4, (la + lb) / 2);
      const len = la + lb,
        zc = (lb - la) / 2;
      m.set('#25232c', 0.02, 0.2).box(0, Y - 0.35, zc, 9.4, 0.35, len, 'd');
      m.set('#6f8f8a', 0.05).box(0, Y - 0.5, zc, 10, 0.16, len, '');
      for (const x of [-4, -1.4, 1.4, 4]) m.set('#5f7d78', 0.05).box(x, 6.62, zc, 0.34, 0.9, len, 't');
      for (let z = -34; z <= 34; z += 5) m.box(0, 6.85, z, 8, 0.5, 0.24, 't');
      m.set('#8d8790', 0.04);
      for (const x of [-4.85, 4.85]) m.box(x, Y - 0.6, zc, 0.3, 1.1, len, '');
      m.set('#e8c24a', 0.25);
      for (let z = -10; z <= 10; z += 2) for (const x of [-5.02, 5.02]) m.box(x, 7.42, z, 0.06, 0.3, 1, '');
      m.set(steel, 0.04)
        .box(-4.85, Y + 0.95, zc, 0.1, 0.1, len)
        .box(4.85, Y + 0.95, zc, 0.1, 0.1, len);
      for (let z = -la + 4; z < lb; z += 6) {
        m.set('#ffb030', 2.5)
          .box(-4.85, Y + 0.5, z, 0.34, 0.12, 0.14, '')
          .box(4.85, Y + 0.5, z, 0.34, 0.12, 0.14, '');
      }
      for (let z = -la + 16, i = 0; z < lb - 8; z += 34, i++) {
        const x = i % 2 ? 4.8 : -4.8,
          q = -Math.sign(x);
        if (Math.abs(z) < 7) z += 12;
        m.set('#4b4a5e', 0.02)
          .cyl(x, Y + 0.8, z, 0.1, 0.07, 7.6, 6, false)
          .bar([x, Y + 8.2, z], [x + q * 2.2, Y + 8.7, z], 0.1);
        m.set(lin(SODIUM), 7).box(x + q * 2.2, Y + 8.55, z, 0.8, 0.12, 0.34, '');
        gl.at(M)
          .set(SODIUM, 0.15, 1)
          .cyl(x + q * 2.2, Y, z, 3, 0.2, 8.5, 12, false);
      }
      const g0 = 10.8 / Math.abs(Math.sin(ang)) + 5 / Math.abs(Math.tan(ang) || 1e9) + 1.2;
      for (const sg of [-1, 1])
        for (let z = g0; z < (sg < 0 ? la : lb) - 4; z += 30) {
          const p = V3(0, 0, sg * z).applyMatrix4(M);
          if (near(p.x, p.z)[0] < 9.6) continue;
          m.at(M)
            .set('#6e6a76', 0.035)
            .box(0, FLOOR, sg * z, 2.4, 17, 2.4)
            .box(0, 5.1, sg * z, 9, 1.5, 2.5, '');
        }
      m.at(M);
      for (const z of [-5.5, 0, 5.5])
        for (const x of [-2.7, 2.7]) m.set('#ffe0a0', 5).box(x, 6.75, z / Math.abs(Math.sin(ang)), 0.16, 0.08, 1.8, '');
      addLight(s0, 0, 6.3, { color: '#ffc880', reach: 17, power: 1.3, down: 0.5 });
      for (let u = -la; u < lb; u += 30) {
        m.at(M).push(T(0, FLOOR + 0.06, u + 15, 0));
        m.set('#fff', 0.55, 0, 1).quad([-8, 0, 15], [8, 0, 15], [8, 0, -15], [-8, 0, -15], TX.street[1].uv).pop();
      }
      for (const [lat, dir] of [
        [-2.2, 1],
        [2.2, -1],
      ])
        tracks.push({
          n: 7,
          len,
          v: 19 + (s0 % 5),
          y: Y + 0.15,
          f: u => {
            const z = dir > 0 ? lb - u : -la + u;
            return [c.x + Math.cos(h) * lat - Math.sin(h) * z, c.z + Math.sin(h) * lat + Math.cos(h) * z, h + (dir > 0 ? 0 : PI)];
          },
        });
    };
    overpass(511, 1.28, 210, 230);
    overpass(1651, -1.2, 150, 190);

    // ---------- portals: the road dives under a department store and a hotel ----------
    const podium = (a, b) => {
      for (let s = a, i = 0; s < b; s += 8, i++) {
        const e = Math.min(b, s + 8),
          m = chunks.at(s).at(ID);
        for (const sd of [-1, 1]) {
          m.set('#4a4048', 0.8, 1, 2, 0.31);
          strip(m, s, e, sd, 33, FLOOR, 33, 9.2, true, 33, 33, [i * 2, 0, i * 2 + 2, 6]);
          m.set('#1f1d28', 0.02);
          strip(m, s, e, sd, 33, 9.2, 0, 9.2, true, 33, 0);
        }
      }
      for (let s = a + 24; s < b - 20; s += 38)
        for (const sd of [-1, 1]) {
          const h = 12 + r() * 26;
          roofed(chunks.at(s).at(path.faceRoad(s, sd * 18, 9.2)), 30, h, 24, r);
        }
    };
    const roofed = (m, w, h, d, q) => {
      m.building(0, 0, 0, w, h, d, { style: (q() * 4) | 0, seed: q(), wall: pick(q, WALLS), cw: 3.4, fh: 3.6 });
      rooftop(m, w, d, h, q);
    };
    const WALLS = ['#81767e', '#94806f', '#64748a', '#a28e7a', '#727c84', '#8a6e74', '#a8a098', '#5f797c', '#8e5a4c'];

    // ---------- rooftops ----------
    const rails = (m, w, d, y) => {
      m.set('#70707c', 0.03);
      for (const [a, b, c, e] of [
        [-w / 2, -d / 2, w / 2, -d / 2],
        [w / 2, -d / 2, w / 2, d / 2],
        [w / 2, d / 2, -w / 2, d / 2],
        [-w / 2, d / 2, -w / 2, -d / 2],
      ])
        for (const k of [0.55, 1.1]) m.bar([a, y + k, b], [c, y + k, e], 0.06);
    };
    const tank = (m, x, y, z, k = 1) => {
      m.set('#565060', 0.02);
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * 0.8 * k, y, z + b * 0.8 * k, 0.14, 1.6 * k, 0.14);
      m.set('#9aa09c', 0.05, 0.1)
        .cyl(x, y + 1.6 * k, z, 1.25 * k, 1.25 * k, 2.1 * k, 12)
        .set('#b8beb8', 0.05)
        .cyl(x, y + 3.7 * k, z, 1.3 * k, 0.2, 0.5 * k, 12)
        .set('#6a7070', 0.03)
        .cyl(x, y + 2.5 * k, z, 1.28 * k, 1.28 * k, 0.12, 12, false)
        .bar([x + 1.3 * k, y, z], [x + 1.3 * k, y + 3.8 * k, z], 0.12);
    };
    const acs = (m, x, y, z, n) => {
      for (let i = 0; i < n; i++) {
        m.set('#8f8c96', 0.035).box(x + i * 1.5, y, z, 1.2, 1.25, 0.8);
        m.set('#ffffff', 0.12, 0, 1).sign(TX.fan, x + i * 1.5, y + 0.15, 0.42 + z, 0.95, 0.95);
      }
    };
    const hut = (m, x, y, z, q) => {
      m.set('#544c58', 0.03)
        .box(x, y, z, 3.4, 2.8, 3.2)
        .set('#6a606c', 0.03)
        .box(x, y + 2.8, z, 3.8, 0.2, 3.6, '');
      m.set('#ffd890', 1.1)
        .box(x - 0.5, y + 0.1, z + 1.62, 0.9, 2, 0.04)
        .set('#fff2c8', 5)
        .box(x - 0.5, y + 2.3, z + 1.7, 0.5, 0.14, 0.14);
    };
    const rooftop = (m, w, d, y, q) => {
      const k = q();
      rails(m, w - 0.6, d - 0.6, y);
      hut(m, (q() - 0.5) * (w - 5), y, -d / 2 + 2.4, q);
      if (k < 0.5) tank(m, (q() - 0.5) * (w - 5), y, (q() - 0.3) * (d - 5) * 0.5, 0.9 + q() * 0.5);
      else acs(m, -w / 2 + 1.6, y, (q() - 0.5) * (d - 5), Math.min(4, (w / 3) | 0));
      if (k > 0.3) acs(m, -w / 2 + 1.5, y, d / 2 - 2.6, Math.min(3, (w / 4) | 0));
      if (q() < 0.5) {
        const x = (q() - 0.5) * w * 0.7;
        m.set('#7a7a86', 0.03).bar([x, y, 0], [x, y + 5, 0], 0.1);
        for (let i = 0; i < 4; i++) m.bar([x - 0.7 + i * 0.1, y + 3.4 + i * 0.45, 0], [x + 0.7 - i * 0.1, y + 3.4 + i * 0.45, 0], 0.06);
      }
    };
    const beacon = (m, x, y, z, k = 1, seed = 0) => m.set('#ff2a1c', 7, 0, 4, seed).box(x, y, z, 0.7 * k, 0.7 * k, 0.7 * k, '');
    /** A billboard on its steel frame, local +z is the front */
    const board = (m, s, name, x, y, z, w, ry, o = {}) => {
      const h = w / 2,
        col = lin(ADS[name][0]);
      m.push(T(x, y, z, ry));
      m.set('#4a4654', 0.03);
      for (let q = -w / 2 + 0.6; q <= w / 2 - 0.5; q += (w - 1.2) / 3) {
        m.bar([q, 0, -0.5], [q, h + 1.6, -0.5], 0.22).bar([q, 0, -2.6], [q, h * 0.8 + 1.4, -0.6], 0.16);
      }
      for (const k of [0.4, 0.75]) m.bar([-w / 2, 1.4 + h * k, -0.55], [w / 2, 1.4 + h * k, -0.55], 0.14);
      m.set('#26222e', 0.02).box(0, 1.3, -0.25, w + 0.5, h + 0.5, 0.4, '');
      m.set('#ffffff', { lips: 0.75, watch: 0.85, camera: 1.15, beer: 1.2 }[name] || 1.45, 0, o.mode || 1, 0.3).sign(
        ad[name],
        0,
        1.55,
        -0.03,
        w,
        h,
      );
      if (o.lite) {
        m.set(
          col.map(v => v * 0.8 + 0.2),
          3,
        );
        for (const yy of [1.36, 1.6 + h]) m.box(0, yy, 0.02, w, 0.14, 0.1, 'df');
        for (const xx of [-w / 2 - 0.1, w / 2 + 0.1]) m.box(xx, 1.4, 0.02, 0.14, h + 0.3, 0.1, 'df');
        return m.pop();
      }
      const n = Math.round(w / 0.9),
        c = col.map(v => v * 0.8 + 0.2);
      for (let i = 0; i < n; i++)
        for (const yy of [1.36, 1.6 + h])
          m.set(c, 4.5, 0, 6, (i / 6) % 1).box(-w / 2 + ((i + 0.5) * w) / n, yy, 0.02, 0.22, 0.16, 0.12, 'df');
      for (let i = 0; i < n / 2; i++)
        for (const xx of [-w / 2 - 0.14, w / 2 + 0.14])
          m.set(c, 4.5, 0, 6, (i / 6) % 1).box(xx, 1.7 + (i * h) / (n / 2), 0.02, 0.16, 0.22, 0.12, 'df');
      m.pop();
    };

    // ---------- buildings right beside the deck ----------
    const stairs = (m, x, z, y1, q) => {
      const n = Math.floor(y1 / 3.4);
      for (let i = 1; i <= n; i++) {
        const y = i * 3.4,
          sg = i % 2 ? 1 : -1;
        m.set('#6a6672', 0.05)
          .box(x, y - 0.1, z + sg * 1.9, 1.5, 0.1, 1.1, '')
          .bar([x + 0.1, y - 3.4, z - sg * 1.4], [x + 0.1, y, z + sg * 1.4], 0.3)
          .bar([x + 0.7, y - 2.4, z - sg * 1.4], [x + 0.7, y + 1, z + sg * 1.4], 0.07)
          .box(x + 0.7, y, z + sg * 1.9, 0.05, 1, 1.1, '');
        if (i % 2) m.set('#e8ffe8', 3.2).box(x - 0.3, y + 2.4, z + sg * 2.1, 0.12, 0.12, 0.6, '');
      }
      for (const zz of [-2.4, 2.4]) m.set('#5a5662', 0.03).box(x + 0.7, 0, z + zz, 0.12, y1 + 1, 0.12);
    };
    const lowGlow = (s, M, w, d, c, h, e) => {
      glows
        .at(s)
        .at(M)
        .set(c, e)
        .quad([w / 2, h, d], [-w / 2, h, d], [-w / 2, 0, d], [w / 2, 0, d], [0, 0, 1, 1]);
    };
    const HAZE = ['#ff9a4a', '#ff7a5a', '#ff5a8a', '#3cc8c0', '#ffb860'];
    const front = (s, lat, w, d, h, kind) => {
      const m = chunks.at(s),
        M = path.faceRoad(s, lat, FLOOR),
        sd = Math.sign(lat),
        f = d / 2;
      m.at(M);
      const q = rng((s * 13 + (lat > 0) * 7) | 0),
        wl = pick(q, WALLS),
        seed = q(),
        deck = 12;
      if (kind === 'flat') {
        m.building(0, 0, 0, w, h, d, { style: 4, seed, wall: wl, cw: 3.2, fh: 3 });
        for (let y = 3; y < h - 1; y += 3) {
          m.set('#8a828c', 0.035).box(0, y - 0.12, f + 0.6, w, 0.14, 1.2, '');
          m.set(seed < 0.5 ? '#5a6a74' : '#86787a', 0.05).box(0, y, f + 1.15, w, 0.95, 0.08, '');
        }
        for (let x = -w / 2; x <= w / 2 + 0.1; x += w / Math.round(w / 6.4))
          m.set('#6c6470', 0.03).box(x, 2.8, f + 0.6, 0.14, h - 3, 1.2, '');
        for (let i = 0; i < (w * h) / 40; i++) {
          const x = (q() - 0.5) * (w - 2),
            y = 3 + ((q() * (h / 3 - 1)) | 0) * 3;
          q() < 0.5
            ? m.set('#a8a6b0', 0.05).box(x, y, f + 0.5, 0.9, 0.7, 0.4)
            : m.set(pick(q, ['#e8e0d8', '#c86a6a', '#6a8ac8', '#e8d08a']), 0.08).box(x, y + 0.9, f + 0.9, 1.6, 1, 0.06, '');
        }
      } else {
        m.building(0, 0, 0, w, h, d, {
          style: kind === 'pencil' ? (q() * 2) | 0 : 1 + ((q() * 3) | 0),
          seed,
          wall: wl,
          cw: kind === 'pencil' ? 2.6 : 3,
          fh: 3.4,
          bright: 1.1,
        });
        const trim = pick(q, ['#8a8290', '#7a7078', '#94888a']);
        m.set(trim, 0.035);
        if (kind === 'pencil') for (let y = 3.4; y < h; y += 3.4) m.box(0, y - 0.16, f + 0.08, w + 0.16, 0.32, 0.3, '');
        else
          for (let x = -w / 2; x <= w / 2 + 0.1; x += w / Math.max(2, Math.round(w / 6))) m.box(x, 0, f + 0.12, 0.55, h + 0.6, 0.36, 'd');
        let nr = (q() * 10) | 0; // rooms you can look into, at the height of the road
        for (let y = 10.2; y < Math.min(h - 2, 21); y += 3.4)
          if (q() < (kind === 'pencil' ? 0.72 : 0.42)) {
            const sw = Math.min(w - 0.8, 6.1),
              x = (w - sw - 0.6) * (q() - 0.5),
              ni = (nr = nr + 3) % scenes.length,
              rc = scenes[ni];
            m.set('#26222c', 0.02).box(x, y + 0.16, f + 0.1, sw + 0.3, 3.04, 0.12, '');
            m.set('#ffffff', SCENE_E[ni], 0, 1).sign(rc, x, y + 0.3, f + 0.18, sw, 2.8);
            m.set('#5a5460', 0.03).box(x, y + 0.12, f + 0.3, sw + 0.4, 0.14, 0.4, '');
          }
        if (h > 13) {
          const side = sd < 0 ? 1 : -1,
            n = h > 22 ? 3 : 2;
          let y = Math.min(h - 0.5, 26);
          for (let i = 0; i < n; i++) {
            const c = pick(q, SLEEVES),
              rc = sleeve(c),
              sw = 1.3,
              sh = (sw * rc.h) / rc.w;
            y -= sh + 0.3;
            if (y < 7) break;
            const x = -side * (w / 2 - 0.5);
            m.set('#2a2630', 0.02).box(x, y - 0.1, f + 0.95, 0.3, sh + 0.2, sw + 0.25, '');
            m.set('#fff', 1.75, 0, q() < 0.1 ? 5 : 1, q());
            m.push(T(x, y, f + 0.95, PI / 2))
              .sign(rc, 0, 0, 0.17, sw, sh)
              .pop()
              .push(T(x, y, f + 0.95, -PI / 2))
              .sign(rc, 0, 0, 0.17, sw, sh)
              .pop();
          }
        }
        if (kind === 'pencil') stairs(m, w / 2 + 0.15, -d * 0.1, Math.min(h, 27), q);
        for (let i = 0; i < 4; i++) m.set('#9a98a2', 0.04).box(-w / 2 - 0.3, 8 + i * 3.4, (q() - 0.5) * d * 0.7, 0.55, 0.75, 0.95, '');
        m.set('#5a5660', 0.03).box(-w / 2 - 0.12, 0, f - 1, 0.18, h, 0.18);
      }
      m.set('#ffffff', 1.25, 0, 1).sign(TX.shops[((s / 7) % 3) | 0], 0, 0, f + 0.1, w, 3.3);
      lowGlow(s, M, w, f + 0.25, pick(q, HAZE), 11, 0.3);
      return m;
    };

    podium(6, T0 - 2);
    podium(T1 + 2, L - 6);
    const gate = (s, dir, name, title, c) => {
      const m = chunks.at(clamp(s, T0 + 1, T1 - 1)).at(path.frame(s - dir * 15, 0, 0, dir > 0 ? PI : 0));
      m.building(0, 9.2, 0, 74, 34, 20, { style: 3, seed: 0.37, wall: '#74665c', cw: 3.6, fh: 3.8, bright: 1.25 });
      m.set('#8a7a6c', 0.06);
      for (let x = -36; x <= 36; x += 9) m.box(x, 9.2, 10.2, 1.1, 35, 0.7, 'd');
      m.set('#ffcf8a', 2.2).box(0, 43.4, 10.3, 74, 0.5, 0.5, '').box(0, 13.6, 10.4, 74, 0.25, 0.4, '');
      const rc = atlas.sign(title, { fg: c, bg: '#1c0a14', size: 28, pad: 7 }),
        w = 34,
        h = (w * rc.h) / rc.w;
      m.set('#2a2430').box(0, 44, 6, w + 1, h + 1.4, 1, '');
      m.set('#fff', 2.3, 0, 1).sign(rc, 0, 44.7, 6.6, w, h);
      board(m, s, name, -24, 26, 11.2, 16, 0);
      m.set('#ffffff', 1.2, 0, 1);
      m.at(path.frame(s, 0, 0, dir > 0 ? PI : 0));
      m.set('#5c5258', 0.9, 3, 2, 0.62).quad([-39, FLOOR, 0.3], [39, FLOOR, 0.3], [39, 0, 0.3], [-39, 0, 0.3], [0, 0, 24, 3]);
      m.set('#fff', 1.2, 0, 1);
      for (let x = -31; x < 39; x += 15.6) m.sign(TX.shops[((x + 31) % 3) | 0], x, FLOOR, 0.45, 15.6, 3.4);
      m.set('#6d6876', 0.03);
      for (const x of [-1, 1]) m.box(x * 24.2, 0, 0.1, 30, 0.5, 0.6);
    };
    gate(T0, 1, 'whisky', 'ホテル 新都心', '#ff9ad0');
    gate(T1, -1, 'watch', '夜光百貨店', '#ffc86a');
    for (const [s, sd] of [
      [T0 + 1, -1],
      [T0 + 1, 1],
      [T1 - 1, -1],
      [T1 - 1, 1],
    ]) {
      const p = path.pos(s < 900 ? T0 - 8 : T1 + 8, sd * 24, 0),
        a = path.at(s).a;
      reg(p.x, p.z, -a, 16, 10);
    }

    // set pieces, placed by hand before the crowd fills in: [s, lat of the front, w, d, h, kind, billboard, turn]
    const put = (s, lat, w, d, h, kind) => {
      const sd = Math.sign(lat),
        c = lat + (sd * d) / 2,
        p = path.pos(s, c),
        a = path.at(s).a,
        ry = -a + (sd < 0 ? PI / 2 : -PI / 2);
      if (taken(p.x, p.z, ry, w / 2 + 0.4, d / 2 + 0.4) || !clear(p.x, p.z, ry, w / 2, d / 2, 13)) return null;
      h = Math.min(h, cap(p.x, p.z, w / 2) - FLOOR);
      if (h < 5) h = 5;
      reg(p.x, p.z, ry, w / 2, d / 2);
      return [front(s, c, w, d, h, kind), h, c];
    };
    const SHOW = [
      [352, -15, 16, 14, 13, 'office', 'beer', 13],
      [384, 16, 17, 14, 12, 'pencil', 'denshi', 14],
      [432, 18, 14, 14, 16, 'office', 'fly', 12],
      [470, -14.5, 15, 13, 14, 'pencil', 'sound', 13],
      [560, 17, 16, 14, 15, 'office', 'camera', 14],
      [676, -16, 16, 14, 13, 'office', 'lips', 13],
      [716, 15, 16, 14, 15, 'pencil', 'record', 13],
      [820, 16, 18, 15, 14, 'office', 'sound', 15],
      [902, 15, 15, 13, 12, 'pencil', 'watch', 13],
      [1010, -19, 16, 13, 11, 'office', 'beer', 14],
      [1076, 17, 15, 13, 11, 'office', 'fly', 13],
      [1250, 15, 16, 14, 15, 'pencil', 'camera', 14],
      [1352, 15, 17, 14, 13, 'office', 'whisky', 15],
      [1440, 16, 16, 14, 14, 'pencil', 'record', 13],
      [1530, 15, 18, 15, 16, 'office', 'denshi', 16],
      [1590, -15, 16, 14, 14, 'office', 'fly', 14],
      [1700, -15, 15, 14, 13, 'pencil', 'beer', 14],
      [1722, 16, 17, 14, 15, 'office', 'sound', 15],
      [1800, -16, 15, 13, 12, 'pencil', 'lips', 13],
      [1862, 17, 16, 14, 12, 'office', 'camera', 14],
      [1950, 15, 16, 14, 14, 'pencil', 'watch', 13],
      [2030, -15, 17, 14, 14, 'office', 'denshi', 15],
      [2100, 16, 16, 14, 13, 'office', 'beer', 14],
      [2150, -15, 15, 13, 14, 'pencil', 'record', 13],
    ];
    for (const [s, lat, w, d, h, kind, name, bw] of SHOW) {
      const o = put(s, lat, w, d, h, kind);
      if (!o) continue;
      const sd = Math.sign(lat),
        [m, hh] = o;
      rails(m, w - 0.6, d - 0.6, hh);
      board(m, s, name, 0, hh, 1, bw, sd * 0.62);
      hut(m, sd * (w / 2 - 2.6), hh, -d / 2 + 2.2, r);
      addLight(s - 4, lat - sd * 5, 6, { color: ADS[name][0], reach: 24, power: 1.5 });
    }
    // golf practice range under green nets on a roof
    {
      const o = put(752, 17, 30, 26, 13, 'office');
      if (o) {
        const [m, h] = o;
        m.set('#2c8a54', 0.5).box(0, h, 0, 29, 0.1, 25);
        m.set('#8a9a90', 0.05);
        for (let x = -14.5; x <= 14.5; x += 7.25) for (const z of [-12.5, 12.5]) m.box(x, h, z, 0.24, 13, 0.24);
        for (const z of [-6, 0, 6]) for (const x of [-14.5, 14.5]) m.box(x, h, z, 0.24, 13, 0.24);
        for (const y of [4.4, 8.7, 13]) {
          m.bar([-14.5, h + y, 12.5], [14.5, h + y, 12.5], 0.1)
            .bar([-14.5, h + y, -12.5], [14.5, h + y, -12.5], 0.1)
            .bar([-14.5, h + y, -12.5], [-14.5, h + y, 12.5], 0.1)
            .bar([14.5, h + y, -12.5], [14.5, h + y, 12.5], 0.1);
        }
        const g = glows.at(752).at(path.faceRoad(752, o[2], FLOOR + h));
        g.set('#3cff90', 0.13);
        for (const z of [-12.5, 12.5]) g.quad([14.5, 13, z], [-14.5, 13, z], [-14.5, 0, z], [14.5, 0, z], [0, 0.3, 1, 1]);
        for (const x of [-14.5, 14.5]) g.quad([x, 13, 12.5], [x, 13, -12.5], [x, 0, -12.5], [x, 0, 12.5], [0, 0.3, 1, 1]);
        m.set('#f4fff0', 7);
        for (const x of [-10, 0, 10]) m.box(x, h + 12.6, 11.8, 1.2, 0.5, 0.3, '');
        m.set('#e8f0e0', 0.8);
        for (let i = 0; i < 5; i++) m.box(-10 + i * 5, h + 0.1, 6, 1.6, 0.06, 1.6);
        addLight(750, 15, 8, { color: '#5affa0', reach: 26, power: 1.3 });
      }
    }
    // bathhouse with its chimney
    const steam = [];
    {
      const o = put(1300, 15, 15, 14, 9, 'pencil');
      if (o) {
        const [m, h] = o;
        m.set('#5a6470', 0.05);
        m.quad([-8, h, 7.4], [8, h, 7.4], [8, h + 4, 0], [-8, h + 4, 0]).quad([8, h, -7.4], [-8, h, -7.4], [-8, h + 4, 0], [8, h + 4, 0]);
        m.set('#b8b0a4', 0.1).cyl(4.6, 0, -4, 1.1, 0.75, 32, 12);
        m.set('#fff', 0.75, 0, 1)
          .push(T(4.6, 14, -4, 0.5))
          .sign(TX.bath, 0, 0, 1.06, 1.7)
          .pop();
        m.set('#fff', 1.3, 0, 1).sign(TX.noren, -1.5, h - 2.4, 7.6, 4);
        beacon(m, 4.6, 32.2, -4, 0.8, 0.1);
        const p = V3(4.6, 32.5, -4).applyMatrix4(path.faceRoad(1300, o[2], FLOOR));
        for (let i = 0; i < 3; i++) steam.push([p.x, p.y, p.z, 3.4, i / 3]);
      }
    }

    // the crowd: a front row on both sides, pressed against the deck
    const KINDS = ['pencil', 'pencil', 'pencil', 'office', 'office', 'flat'];
    for (const sd of [-1, 1])
      for (let s = T0 + 14; s < T1 - 8; ) {
        const kind = pick(r, KINDS),
          w = kind === 'pencil' ? 7 + r() * 4 : kind === 'flat' ? 14 + r() * 8 : 11 + r() * 8,
          d = 11 + r() * 5,
          k = r();
        let h = k < 0.34 ? 7 + r() * 5 : k < 0.78 ? 13 + r() * 9 : 22 + r() * 16;
        const base = 13.6 + 3.4 * (0.5 + 0.5 * Math.sin(s * 0.021 + sd * 2)) + r() * 1.2;
        let o = null,
          lat = 0;
        const adv = 1 / Math.max(0.6, 1 - path.curve(s) * sd * base);
        for (const e of [0, 4, 8, 12, 16]) {
          lat = sd * (base + e);
          o = put(s + (w * adv) / 2, lat, w, d, h, kind);
          if (o) break;
        }
        if (o) {
          const [m, hh, c] = o;
          rooftop(m, w, d, hh, r);
          if (r() < 0.38 && hh > 7 && hh < 24 && !SHOW.some(q => q[1] * sd > 0 && q[0] - s > -12 && q[0] - s < 48)) {
            const [rc, cc] = pick(r, letters),
              ww = Math.min(w * 0.95, (2.7 * rc.w) / rc.h),
              h2 = (ww * rc.h) / rc.w;
            m.push(T(0, hh, d / 2 - 1.6, sd * 0.5)).set('#4a4654', 0.03);
            for (const y of [0.7, 1 + h2]) m.bar([-ww / 2, y, -0.2], [ww / 2, y, -0.2], 0.1);
            for (const x of [-ww / 2 + 0.2, 0, ww / 2 - 0.2])
              m.bar([x, 0, -0.2], [x, 1 + h2, -0.2], 0.1).bar([x, 0, -1.6], [x, 1 + h2 * 0.6, -0.2], 0.08);
            m.set('#ffffff', 2.6, 0, r() < 0.12 ? 5 : 1, r()).sign(rc, 0, 0.85, 0, ww, h2);
            m.set(cc, 4).box(0, 0.66, 0, ww, 0.1, 0.08, '').pop();
          }
          if (r() < 0.3 && hh < 22) {
            const p = V3((r() - 0.5) * w * 0.6, hh + 0.5, 0).applyMatrix4(path.faceRoad(s + (w * adv) / 2, c, FLOOR));
            steam.push([p.x, p.y, p.z, 1.5, r()]);
          }
          const gap = 1.2 + (r() < 0.4 ? r() * 5 : 0);
          s += (w + gap) * adv + 0.3;
          if (gap > 2.6) {
            const M = path.faceRoad(s - (gap * adv) / 2, c, FLOOR);
            m.at(M)
              .set('#fff', 1.3, 0, 1)
              .quad([-gap / 2, 0.1, d / 2], [gap / 2, 0.1, d / 2], [gap / 2, 0.1, -d / 2 - 14], [-gap / 2, 0.1, -d / 2 - 14], TX.alley.uv);
            const gc = pick(r, ['#ff5a7a', '#ff8a4a', '#ff4aa0', '#4ae0d0']);
            for (const z of [d / 2 - 1, -d / 2 + 2, -d / 2 - 10])
              glows
                .at(s)
                .at(M)
                .set(gc, 0.42)
                .quad([gap / 2 + 0.5, 15, z], [-gap / 2 - 0.5, 15, z], [-gap / 2 - 0.5, 0, z], [gap / 2 + 0.5, 0, z], [0, 0, 1, 1]);
            for (let i = 0; i < 4; i++) {
              const rc = sleeve(pick(r, SLEEVES)),
                sh = (1.1 * rc.h) / rc.w;
              m.set('#fff', 2.2, 0, 1)
                .push(T(0, 4 + r() * 4, d / 2 - i * 4 - 1, 0))
                .sign(rc, (i % 2 ? 1 : -1) * (gap / 2 - 0.7), 0, 0, 1.1, sh, true)
                .pop();
            }
          }
        } else s += 4;
      }

    // ---------- the avenue under the deck ----------
    for (let s = T0; s < T1; s += 24)
      for (const sd of [-1, 1]) {
        const m = chunks.at(s).at(ID),
          rc = TX.avenue[(((s / 24 + (sd > 0)) * 7) % 3) | 0].uv;
        m.set('#ffffff', 0.62, 0, 1);
        for (let k = 0; k < 3; k++) {
          const a = s + k * 8,
            e = Math.min(T1, a + 8),
            u0 = lerp(rc[0], rc[2], k / 3),
            u1 = lerp(rc[0], rc[2], (k + 1) / 3);
          strip(m, a, e, sd, 3, FLOOR + 0.05, 21, FLOOR + 0.05, false, 3, 21, [u0, rc[3], u1, rc[1]]);
        }
        if (Math.round(s / 24) % 2) {
          const M = path.frame(s, sd * 17.2, FLOOR);
          m.at(M)
            .set('#4a4858', 0.04)
            .cyl(0, 0, 0, 0.1, 0.07, 7, 6, false)
            .set('#ffe0b0', 6)
            .box(-sd * 0.8, 6.9, 0, 1, 0.16, 0.4, '');
          glows
            .at(s)
            .at(M)
            .set('#ffc080', 0.13, 1)
            .cyl(-sd * 0.8, 0, 0, 3, 0.2, 6.9, 10, false);
        }
      }
    // ---------- landmarks ----------
    const lm = new Mesher(),
      W = (m, x, y, z, w, h, d, rc, tw, th, e0, e1, tint = '#ffffff', skip = '') => {
        // box tiled with a painted facade, light fading from e0 (foot) to e1 (top)
        const ny = Math.max(1, Math.round(h / th));
        for (const [ry, ww, dd, n] of [
          [0, w, d, 'b'],
          [PI, w, d, 'f'],
          [PI / 2, d, w, 'r'],
          [-PI / 2, d, w, 'l'],
        ]) {
          if (skip.includes(n)) continue;
          m.push(T(x, y, z, ry));
          const nx = Math.max(1, Math.round(ww / tw));
          for (let j = 0; j < ny; j++) {
            m.set(tint, lerp(e0, e1, ny > 1 ? j / (ny - 1) : 1), 0, 1);
            for (let i = 0; i < nx; i++)
              m.quad(
                [-ww / 2 + (i * ww) / nx, (j * h) / ny, dd / 2],
                [-ww / 2 + ((i + 1) * ww) / nx, (j * h) / ny, dd / 2],
                [-ww / 2 + ((i + 1) * ww) / nx, ((j + 1) * h) / ny, dd / 2],
                [-ww / 2 + (i * ww) / nx, ((j + 1) * h) / ny, dd / 2],
                rc.uv,
              );
          }
          m.pop();
        }
        m.set('#2c2a34', 0.05).quad(
          [x - w / 2, y + h, z + d / 2],
          [x + w / 2, y + h, z + d / 2],
          [x + w / 2, y + h, z - d / 2],
          [x - w / 2, y + h, z - d / 2],
        );
        return m;
      };
    const at = n => lm.at(T(LM[n][0], FLOOR, LM[n][1], LM[n][2]));
    {
      // metropolitan government: one granite body, two notched towers
      const m = at('tocho'),
        g = TX.granite,
        l = TX.ladder;
      W(m, 0, 0, 0, 104, 96, 30, g, 26, 48, 0.5, 0.62);
      W(m, 0, 96, 0, 92, 34, 28, g, 23, 34, 0.62, 0.66);
      W(m, 0, 0, 3, 16, 122, 28, l, 8, 20, 0.8, 1);
      for (const x of [-44, 44]) W(m, x, 0, 0, 12, 112, 36, g, 12, 37, 0.55, 0.7);
      for (const sg of [-1, 1]) {
        const x = sg * 29;
        W(m, x, 130, 0, 34, 66, 24, g, 17, 33, 0.66, 0.8);
        W(m, x, 130, 0, 24, 66, 34, g, 12, 33, 0.7, 0.86);
        W(m, x, 130, 0, 7, 70, 34.8, l, 7, 14, 1, 1.2);
        m.set('#fff2d8', 2.6).box(x, 196, 0, 35, 2.4, 25, '').box(x, 196, 0, 25, 2.4, 35, '');
        m.push(T(x, 198.4, 0, PI / 4));
        W(m, 0, 0, 0, 25, 24, 25, g, 12.5, 24, 0.85, 0.95);
        m.pop();
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            W(m, x + a * 12.5, 196, b * 12.5, 7, 34, 7, g, 7, 34, 0.85, 1);
            beacon(m, x + a * 12.5, 230.5, b * 12.5, 3, sg * 0.2 + 0.4);
          }
        W(m, x, 222, 0, 15, 14, 15, g, 15, 14, 0.9, 1.05);
        m.set('#d8d0cc', 0.5).cyl(x, 236, 0, 6, 4, 3, 10).bar([x, 238, 0], [x, 251, 0], 0.9);
        beacon(m, x, 250, 0, 2.6, 0.9);
      }
      m.set('#ffb060', 0.5);
      m.box(0, 0, 0, 120, 7, 46);
      for (let i = 0; i < 9; i++) m.set('#ffd8a0', 2.4).box(-48 + i * 12, 3, 23.4, 7, 3, 0.6);
    }
    {
      // stepped clock tower
      const m = at('clock'),
        d = TX.deco;
      W(m, 0, 0, 0, 58, 74, 58, d, 29, 37, 0.42, 0.52);
      W(m, 0, 74, 0, 46, 44, 46, d, 23, 22, 0.52, 0.62);
      W(m, 0, 118, 0, 36, 60, 36, d, 18, 30, 0.62, 0.8);
      W(m, 0, 178, 0, 26, 22, 26, d, 13, 22, 0.85, 0.95);
      W(m, 0, 200, 0, 17, 14, 17, d, 17, 14, 0.95, 1.1);
      for (const [w, y] of [
        [58, 74],
        [46, 118],
        [36, 178],
        [26, 200],
      ]) {
        m.set('#ffdca8', 1.8).box(0, y - 0.4, 0, w + 1, 1, w + 1, '');
        for (const a of [-1, 1]) for (const b of [-1, 1]) m.set('#e0c09a', 0.8).box(a * (w / 2 - 2), y, b * (w / 2 - 2), 3.4, 7, 3.4);
      }
      m.set('#8adfc8', 0.55)
        .cyl(0, 214, 0, 9.5, 5, 10, 8)
        .set('#a8ffe8', 0.8)
        .cyl(0, 224, 0, 5, 1, 12, 8)
        .set('#ffe8c0', 1.2)
        .bar([0, 236, 0], [0, 262, 0], 1.2);
      beacon(m, 0, 261, 0, 3, 0.5);
      for (let k = 0; k < 4; k++) {
        m.push(T(0, 0, 0, (k * PI) / 2));
        m.set('#ffdca8', 1.6).box(0, 146.6, 18.2, 24.6, 24.6, 0.8, '');
        m.set('#ffffff', 1.55, 0, 1).sign(TX.clock, 0, 147.4, 18.9, 23, 23);
        m.pop();
      }
    }
    {
      // cocoon: bulging glass wrapped in white diagonals
      const m = at('cocoon'),
        H = 204,
        rad = (v, a) => {
          const b = Math.sqrt(Math.max(0, 1 - ((v - 0.42) / 0.6) ** 2));
          return 24.5 * Math.pow(b, 0.8) * (1 + 0.07 * Math.cos(3 * a));
        },
        P = (v, a, k = 0) => {
          const q = rad(v, a) + k;
          return [Math.cos(a) * q, v * H, Math.sin(a) * q];
        },
        nv = 26,
        na = 24;
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < na; i++) {
          const a0 = (i / na) * 2 * PI,
            a1 = ((i + 1) / na) * 2 * PI,
            v0 = j / nv,
            v1 = (j + 1) / nv;
          const t = TX.teal.uv,
            u = (i % 4) / 4,
            w = (j % 5) / 5;
          m.set('#c4dcff', 1.5 + 0.7 * v0, 0, 1).quad(P(v0, a1), P(v0, a0), P(v1, a0), P(v1, a1), [
            lerp(t[0], t[2], u),
            lerp(t[1], t[3], w),
            lerp(t[0], t[2], u + 0.25),
            lerp(t[1], t[3], w + 0.2),
          ]);
        }
      for (let k = 0; k < 9; k++)
        for (const dir of [-1, 1]) {
          let q = null;
          for (let j = 0; j <= 30; j++) {
            const v = (j / 30) * 0.985,
              a = (k / 9) * 2 * PI + dir * v * 2.5,
              p = P(v, a, 0.5);
            if (q) m.set('#e4ecff', 0.34 + v * 0.4).bar(q, p, 1.15);
            q = p;
          }
        }
      for (const v of [0.2, 0.5, 0.78]) {
        let q = null;
        for (let i = 0; i <= na; i++) {
          const p = P(v, (i / na) * 2 * PI, 0.3);
          if (q) m.set('#cfe0f4', 0.6).bar(q, p, 1);
          q = p;
        }
      }
      beacon(m, 0, 203, 0, 3.4, 0.2);
      beacon(m, 23, 100, 0, 3, 0.6);
      beacon(m, -23, 100, 0, 3, 0.6);
    }
    {
      // triangular tower, ribs from foot to crown
      const m = at('tri'),
        H = 210,
        pts = [];
      for (let k = 0; k < 3; k++) {
        const a = (k * 2 * PI) / 3 + 0.5;
        for (const o of [-0.22, 0.22]) pts.push([Math.cos(a + o) * 34, Math.sin(a + o) * 34]);
      }
      for (let k = 0; k < 6; k++) {
        const [ax, az] = pts[(k + 1) % 6],
          [bx, bz] = pts[k],
          n = k % 2 ? 2 : 1,
          ny = 3;
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < n; i++) {
            const f = (t, y) => [lerp(ax, bx, t), y, lerp(az, bz, t)];
            m.set('#ffe8d0', lerp(0.5, 0.85, j / 2), 0, 1).quad(
              f(i / n, (j * H) / ny),
              f((i + 1) / n, (j * H) / ny),
              f((i + 1) / n, ((j + 1) * H) / ny),
              f(i / n, ((j + 1) * H) / ny),
              (k % 2 ? TX.white : TX.ladder).uv,
            );
          }
        m.set('#7de8ff', 2.6)
          .bar([ax, H - 6, az], [bx, H - 6, bz], 1.4)
          .bar([ax, H, az], [bx, H, bz], 1.4);
      }
      for (let k = 1; k < 5; k++)
        m.set('#2c2a34', 0.05).tri([pts[0][0], H, pts[0][1]], [pts[k + 1][0], H, pts[k + 1][1]], [pts[k][0], H, pts[k][1]]);
      pts.forEach(([x, z], i) => i % 2 && beacon(m, x, H, z, 3, i * 0.3));
    }
    {
      // white slab whose foot flares out
      const m = at('slab');
      W(m, 0, 46, 0, 48, 150, 38, TX.white, 24, 37, 0.55, 0.95, '#eef2ff');
      m.set('#aeb6c6', 0.26);
      for (let k = 0; k < 6; k++) {
        const a = k / 6,
          b = (k + 1) / 6,
          f = t => 13 * (1 - Math.sin((t * PI) / 2));
        for (const sg of [-1, 1]) {
          const A = [-24 - f(a), a * 46, sg * (19 + f(a))],
            B = [24 + f(a), a * 46, sg * (19 + f(a))],
            C = [24 + f(b), b * 46, sg * (19 + f(b))],
            D = [-24 - f(b), b * 46, sg * (19 + f(b))];
          sg > 0 ? m.quad(A, B, C, D) : m.quad(B, A, D, C);
          const E = [sg * (24 + f(a)), a * 46, 19 + f(a)],
            F = [sg * (24 + f(a)), a * 46, -19 - f(a)],
            G2 = [sg * (24 + f(b)), b * 46, -19 - f(b)],
            H2 = [sg * (24 + f(b)), b * 46, 19 + f(b)];
          sg > 0 ? m.quad(E, F, G2, H2) : m.quad(F, E, H2, G2);
        }
      }
      m.set('#fff6e0', 2.4).box(0, 189, 0, 49, 2, 39, '');
      for (const x of [-22, 22]) beacon(m, x, 196, 17, 3, 0.7);
    }
    {
      // black tower braced with big crosses
      const m = at('cross');
      W(m, 0, 0, 0, 58, 214, 38, TX.black, 29, 27, 0.9, 1.25);
      m.set('#6a7484', 0.32);
      for (const sg of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const y = 6 + j * 52;
          for (const z of [19.6]) {
            m.bar([-29, y, sg * z], [29, y + 52, sg * z], 1.6).bar([29, y, sg * z], [-29, y + 52, sg * z], 1.6);
          }
          m.bar([sg * 29.6, y, -19], [sg * 29.6, y + 52, 19], 1.6).bar([sg * 29.6, y, 19], [sg * 29.6, y + 52, -19], 1.6);
        }
      m.set('#ff9a5a', 2.6).box(0, 214, 0, 59, 1.6, 39, '');
      for (const x of [-27, 27]) for (const z of [-17, 17]) beacon(m, x, 216, z, 3, x > 0 ? 0.1 : 0.6);
    }
    // the rest of the cluster
    // each: distance right of the landmark and behind it as seen from the road, height, width, skin, top
    const CL = [
        [
          'tocho',
          1.96,
          [
            [-128, -40, 168, 34, 'black', 2],
            [-182, 40, 122, 30, 'white', 3],
            [122, 20, 190, 36, 'teal', 5],
            [178, -70, 118, 32, 'black', 4],
            [-92, 150, 146, 32, 'teal', 1],
            [96, 170, 134, 30, 'deco', 2],
            [236, 60, 150, 32, 'granite', 3],
            [-240, -60, 104, 28, 'teal', 4],
          ],
        ],
        [
          'clock',
          1.17,
          [
            [-100, -40, 128, 32, 'black', 5],
            [-150, 40, 172, 32, 'teal', 2],
            [98, 50, 116, 30, 'granite', 1],
            [150, -40, 100, 28, 'white', 4],
            [-215, -90, 96, 28, 'black', 1],
          ],
        ],
        [
          'cocoon',
          0.77,
          [
            [-92, 30, 150, 32, 'deco', 3],
            [-150, -60, 120, 28, 'black', 1],
            [190, 10, 126, 30, 'teal', 4],
            [-215, 40, 160, 32, 'teal', 2],
          ],
        ],
        [
          'tri',
          0.76,
          [
            [-96, 20, 150, 32, 'teal', 3],
            [94, 40, 128, 30, 'black', 1],
            [150, -50, 104, 28, 'granite', 4],
            [-160, -80, 90, 28, 'deco', 2],
          ],
        ],
        [
          'cross',
          1.75,
          [
            [-110, 20, 150, 32, 'teal', 1],
            [96, 60, 128, 30, 'granite', 3],
            [170, -60, 104, 32, 'deco', 5],
            [-190, -40, 120, 30, 'white', 1],
          ],
        ],
      ],
      TW = [
        [560, 30, 110, 30, 'teal', 4],
        [760, -120, 92, 28, 'black', 3],
        [330, -420, 96, 28, 'deco', 1],
        [2330, -560, 160, 34, 'black', 2],
        [2240, -700, 130, 30, 'teal', 5],
        [950, -90, 96, 28, 'deco', 1],
        [1500, -120, 142, 30, 'granite', 2],
      ];
    for (const [n, a, l] of CL)
      for (const [q, f, ...o] of l)
        TW.push([LM[n][0] + Math.cos(a) * q + Math.sin(a) * f, LM[n][1] + Math.sin(a) * q - Math.cos(a) * f, ...o]);
    const blocks = (x, z, w) =>
      VIEWS.some(([vx, vz, dx, dz, D, half]) => {
        const ex = x - vx,
          ez = z - vz,
          f = ex * dx + ez * dz;
        return f > 20 && f < D + 30 && Math.abs(ex * dz - ez * dx) < (half - 14 / D) * f + w * 0.62;
      });
    for (const [x, z, h, w, tx, top] of TW) {
      const ry = ((Math.round(x) * 7 + Math.round(z)) % 10) * 0.08,
        d = w * 0.8,
        dn = near(x, z)[0];
      if (dn < w || blocks(x, z, w) || taken(x, z, ry, w / 2, d / 2)) continue;
      reg(x, z, ry, w / 2, d / 2);
      const m = lm.at(T(x, FLOOR, z, ry)),
        t = TX[tx],
        th = t.h * 0.62,
        e = tx === 'black' || tx === 'teal' ? 1 : 0.55;
      W(m, 0, 0, 0, w, h, d, t, t.w * 0.5, th, e * 0.8, e * 1.1);
      if (top === 1) {
        W(m, 0, h, 0, w * 0.7, h * 0.12, d * 0.7, t, t.w * 0.5, th, e, e);
        m.set('#ffd8a0', 2.4).box(0, h - 0.6, 0, w + 0.6, 1, d + 0.6, '');
      }
      if (top === 2) {
        m.set('#7fb8b0', 0.35)
          .cyl(0, h, 0, w * 0.62, 1, w * 0.7, 4)
          .set('#ffe8c0', 1.4)
          .bar([0, h + w * 0.7, 0], [0, h + w * 0.7 + 14, 0], 0.8);
      }
      if (top === 3) {
        m.set('#8f98a4', 0.2);
        m.quad([-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h + 16, -d / 2], [-w / 2, h + 16, -d / 2]).quad(
          [w / 2, h, -d / 2],
          [-w / 2, h, -d / 2],
          [-w / 2, h + 16, -d / 2],
          [w / 2, h + 16, -d / 2],
        );
        m.set('#7de8ff', 2.6).box(0, h + 15.6, -d / 2, w, 1, 1, '');
      }
      if (top === 4) {
        m.set('#3a3a48', 0.1).box(0, h, 0, w * 0.5, 6, d * 0.5);
        m.set('#ff7ab0', 2.6).box(0, h + 0.2, 0, w + 0.8, 1.2, d + 0.8, '');
        m.set('#c8c8d8', 0.4)
          .bar([w * 0.1, h + 6, 0], [w * 0.1, h + 26, 0], 0.8)
          .bar([-w * 0.1, h + 6, 0], [-w * 0.1, h + 20, 0], 0.8);
        beacon(m, w * 0.1, h + 25, 0, 2.6, 0.35);
      }
      if (top === 5) {
        m.set('#5a6478', 0.16)
          .cyl(0, h, 0, w * 0.36, w * 0.36, 5, 14)
          .set('#a8ffd8', 2.4)
          .cyl(0, h + 5, 0, w * 0.4, w * 0.4, 0.9, 14);
      }
      for (const sx of [-1, 1]) beacon(m, sx * (w / 2 - 1), h, d / 2 - 1, 2.8, (x * 0.013 + sx * 0.25 + 1) % 1);
    }
    group.add(lm.mesh(mat));

    // ---------- blocks, streets and towers of the city floor ----------
    const GA = 0.22,
      gc = Math.cos(GA),
      gs = Math.sin(GA),
      wx = (u, v) => u * gc + v * gs,
      wz = (u, v) => -u * gs + v * gc,
      BU = 58,
      BV = 46;
    const hot = [
      [1466, -33, 290],
      [1594, -508, 200],
      [1936, -735, 260],
      [806, -587, 220],
      [1905, -255, 200],
    ];
    for (let i = -2; i < 50; i++)
      for (let j = -26; j < 24; j++) {
        const u = i * BU,
          v = j * BV,
          X = wx(u, v),
          Z = wz(u, v),
          [d, s] = near(X, Z);
        if (d > 340 || d < 0) continue;
        const m = chunks.at(clamp(s, T0, T1 - 1));
        m.at(T(X, FLOOR, Z, GA));
        m.set('#ffffff', 0.8, 0, 1).quad([-BU / 2, 0, BV / 2], [BU / 2, 0, BV / 2], [BU / 2, 0, -BV / 2], [-BU / 2, 0, -BV / 2], TX.lot.uv);
        const st = TX.street,
          q = rng(i * 91 + j * 17 + 999),
          e = d < 160 ? 0.72 : 0.95;
        m.set('#ffffff', e, 0, 1)
          .quad(
            [-BU / 2, 0.02, BV / 2 + 5],
            [0, 0.02, BV / 2 + 5],
            [0, 0.02, BV / 2 - 5],
            [-BU / 2, 0.02, BV / 2 - 5],
            st[(q() * 3) | 0].uv,
          )
          .quad([0, 0.02, BV / 2 + 5], [BU / 2, 0.02, BV / 2 + 5], [BU / 2, 0.02, BV / 2 - 5], [0, 0.02, BV / 2 - 5], st[(q() * 3) | 0].uv);
        {
          const a = st[(q() * 3) | 0].uv,
            x = BU / 2,
            y = 0.03;
          const I = m.vert(x - 5, y, BV / 2, 0, 1, 0, a[0], a[3]);
          m.vert(x + 5, y, BV / 2, 0, 1, 0, a[0], a[1]);
          m.vert(x + 5, y, -BV / 2, 0, 1, 0, a[2], a[1]);
          m.vert(x - 5, y, -BV / 2, 0, 1, 0, a[2], a[3]);
          m.i.push(I, I + 1, I + 2, I, I + 2, I + 3);
        }
        const n = q() < 0.3 ? 1 : 2;
        for (let a = 0; a < n; a++)
          for (let b = 0; b < 2; b++) {
            const w = (BU - 13) / n - 1.5 - q() * 3,
              dd = (BV - 13) / 2 - 1 - q() * 2,
              cu = ((a - (n - 1) / 2) * (BU - 12)) / n,
              cv = ((b - 0.5) * (BV - 12)) / 2,
              x = wx(u + cu, v + cv),
              z = wz(u + cu, v + cv);
            if (taken(x, z, GA, w / 2, dd / 2) || (d < 110 && !clear(x, z, GA, w / 2, dd / 2, 21))) continue;
            let boost = 0;
            for (const [hx, hz, hr] of hot) boost = Math.max(boost, 1 - Math.hypot(x - hx, z - hz) / hr);
            const [dn] = near(x, z),
              k = q();
            let h = 9 + k * k * (dn < 80 ? 26 : dn < 180 ? 44 : 64) + Math.max(0, boost) * 40 * q();
            h = Math.max(6, Math.min(h, cap(x, z, w / 2) - FLOOR));
            m.at(T(x, FLOOR, z, GA));
            const far = dn > 130;
            if (dn > 150) m.set('#2a2833', 0.03).quad([-w / 2, h, dd / 2], [w / 2, h, dd / 2], [w / 2, h, -dd / 2], [-w / 2, h, -dd / 2]);
            m.building(0, 0, 0, w, h, dd, {
              skip: dn > 150 ? 't' : '',
              style: (q() * 5) | 0,
              seed: q(),
              wall: pick(q, WALLS),
              cw: far ? 4.4 : 3.4,
              fh: far ? 5 : 3.6,
              bright: far ? 1.3 : 1.05,
            });
            if (dn < 170) {
              const sh = TX.shops[(q() * 3) | 0];
              m.set('#ffffff', 1.2, 0, 1).sign(sh, 0, 0, dd / 2 + 0.12, w, 3.6);
              m.push(T(0, 0, 0, PI))
                .sign(sh, 0, 0, dd / 2 + 0.12, w, 3.6)
                .pop();
              if (w > 18)
                m.push(T(0, 0, 0, PI / 2))
                  .sign(sh, 0, 0, w / 2 + 0.12, dd, 3.6)
                  .pop()
                  .push(T(0, 0, 0, -PI / 2))
                  .sign(sh, 0, 0, w / 2 + 0.12, dd, 3.6)
                  .pop();
            }
            if (dn < 110) {
              if (k < 0.5) tank(m, w * 0.2, h, 0, 1.2);
              else hut(m, -w * 0.2, h, 0, q);
              acs(m, -w / 4, h, dd / 4, 2);
              const hz = pick(q, HAZE),
                g = glows
                  .at(clamp(s, T0, T1 - 1))
                  .at(T(x, FLOOR, z, GA))
                  .set(hz, 0.3);
              for (const sg of [-1, 1])
                g.quad(
                  [w / 2, 12, sg * (dd / 2 + 0.3)],
                  [-w / 2, 12, sg * (dd / 2 + 0.3)],
                  [-w / 2, 0, sg * (dd / 2 + 0.3)],
                  [w / 2, 0, sg * (dd / 2 + 0.3)],
                  [0, 0, 1, 1],
                );
            }
            if (h > 38) for (const sx of [-1, 1]) beacon(m, sx * (w / 2 - 0.5), h + 0.7, dd / 2 - 0.5, 1.5, q());
            if (dn < 220 && q() < 0.16 && h < 40) {
              const names = Object.keys(ADS),
                nm = pick(q, names),
                to = near(x, z)[1],
                pp = path.pos(clamp(to - 60, T0, T1));
              const ry = Math.atan2(pp.x - x, pp.z - z) - GA;
              board(m, s, nm, 0, h, 0, Math.min(18, w), ry, { lite: 1 });
            }
          }
      }

    // ---------- things that move ----------
    // small cars: the avenue below and the decks overhead share one mesh
    for (const [lat, dir, v] of [
      [-10.6, 1, 11],
      [-14, 1, 9],
      [10.6, -1, 11],
      [14, -1, 10],
    ])
      tracks.push({
        n: 15,
        len: T1 - T0 + 60,
        v,
        y: FLOOR + 0.05,
        f: u => {
          const s = dir > 0 ? T0 - 30 + u : T1 + 30 - u,
            p = path.at(s);
          return [p.x + Math.cos(p.a) * lat, p.z + Math.sin(p.a) * lat, p.a + (dir > 0 ? 0 : PI)];
        },
      });
    const cm = new Mesher();
    cm.set('#6a6e7c', 0.08, 0.3)
      .box(0, 0.3, 0, 1.75, 0.6, 4.3)
      .box(0, 0.9, 0.3, 1.5, 0.5, 2.1)
      .set('#141820', 0, 0.5)
      .box(0, 0.98, 0.3, 1.54, 0.3, 1.9, 'td')
      .set('#ffb84a', 3)
      .box(0, 1.4, 0.2, 0.5, 0.18, 0.25)
      .set('#fff4d8', 9)
      .box(-0.6, 0.5, -2.16, 0.4, 0.24, 0.06)
      .box(0.6, 0.5, -2.16, 0.4, 0.24, 0.06)
      .set('#ff2a1c', 5)
      .box(-0.62, 0.6, 2.16, 0.4, 0.2, 0.06)
      .box(0.62, 0.6, 2.16, 0.4, 0.2, 0.06);
    // every third one is taller: a decorated long-distance truck, strings of marker lights and all
    const tm = new Mesher();
    tm.set('#3a4a78', 0.1, 0.2)
      .box(0, 0.5, -3.2, 2.4, 2.3, 2)
      .set('#c8ccd8', 0.16)
      .box(0, 0.8, 1, 2.45, 2.6, 6.2, '')
      .set('#ffe0a0', 1.4)
      .box(0, 1.8, -4.22, 2, 0.7, 0.05)
      .set('#fff4d8', 9)
      .box(-0.85, 0.7, -4.24, 0.4, 0.28, 0.06)
      .box(0.85, 0.7, -4.24, 0.4, 0.28, 0.06)
      .set('#ff2a1c', 5)
      .box(-0.9, 0.8, 4.13, 0.4, 0.22, 0.06)
      .box(0.9, 0.8, 4.13, 0.4, 0.22, 0.06);
    ['#ffb030', '#4af0a0', '#ff5a9a', '#5ac8ff', '#ffb030', '#4af0a0', '#ff5a9a'].forEach((c, i) => {
      for (const x of [-1.27, 1.27])
        tm.set(c, 4.5)
          .box(x, 3.3, -1.7 + i * 0.92, 0.08, 0.18, 0.2, '')
          .set(c, 3)
          .box(x, 0.75, -1.7 + i * 0.92, 0.08, 0.16, 0.2, '');
      tm.set(c, 5).box(-0.96 + i * 0.32, 2.95, -4.1, 0.2, 0.16, 0.1, '');
    });
    const cg = new Mesher();
    cg.set('#ffe2b0', 0.75, 0, 1)
      .quad([-3.4, 0.1, -1], [3.4, 0.1, -1], [3.4, 0.1, -13], [-3.4, 0.1, -13])
      .set('#ff3a20', 0.5, 0, 1)
      .quad([-1.8, 0.1, 5], [1.8, 0.1, 5], [1.8, 0.1, 1.8], [-1.8, 0.1, 1.8]);
    const lorry = i => i % 3 === 1,
      count = tracks.reduce((a, t) => a + t.n, 0),
      nl = tracks.reduce((a, t) => {
        for (let i = 0; i < t.n; i++) a += lorry(i);
        return a;
      }, 0),
      inst = (g, mt, n) => {
        const o = new THREE.InstancedMesh(g, mt, n);
        o.frustumCulled = false;
        group.add(o);
        return o;
      },
      cars = inst(cm.build(), mat, count - nl),
      lorries = inst(tm.build(), mat, nl),
      pools = inst(cg.build(), glow, count);
    pools.renderOrder = 9;
    // trains: ten silver cars, two directions
    const box = (rects, end) => {
      const m = new Mesher(),
        l = 19.4;
      m.set('#ffffff', 1.05, 0, 1);
      for (const sg of [-1, 1]) {
        m.push(T(sg * 1.45, 0.95, 0, (sg * PI) / 2))
          .sign(rects, 0, 0, 0, l, 2.75)
          .pop();
      }
      m.set('#aab2ba', 0.08, 0.3)
        .box(0, 3.7, 0, 2.7, 0.22, l, 'd')
        .set('#8a929a', 0.06)
        .box(0, 3.9, -4, 2, 0.4, 4.6)
        .box(0, 3.9, 4, 2, 0.4, 4.6);
      m.set('#7a828c', 0.06).box(0, 0.95, 0, 2.9, 2.75, l, 'lrtd');
      m.set('#1c1e26', 0.02).box(0, 0.2, -6.5, 2.3, 0.75, 3.2).box(0, 0.2, 6.5, 2.3, 0.75, 3.2).box(0, 0.45, 0, 2.2, 0.5, 7);
      if (end) {
        m.push(T(0, 0.95, -l / 2 - 0.03, PI))
          .set('#fff', 1.1, 0, 1)
          .sign(TX.face, 0, 0, 0, 2.9, 2.95)
          .pop();
        m.set(end > 1 ? '#ff2a1c' : '#fff6d8', 8)
          .box(-1.05, 1.4, -l / 2 - 0.08, 0.4, 0.22, 0.06, '')
          .box(1.05, 1.4, -l / 2 - 0.08, 0.4, 0.22, 0.06, '');
      } else m.set('#8a7a50', 0.1).bar([0, 4.3, -3], [0, 5, -2], 0.08).bar([0, 5, -2], [0, 5.1, -2.9], 0.08);
      return m.build();
    };
    const mk = (geo, n) => {
        const o = new THREE.InstancedMesh(geo, mat, n);
        o.frustumCulled = false;
        group.add(o);
        return o;
      },
      carsA = mk(box(TX.train[0]), 8),
      carsB = mk(box(TX.train[1]), 8),
      noses = mk(box(TX.train[2], 1), 2),
      tails = mk(box(TX.train[2], 2), 2);
    const TL = 20.1,
      trains = [
        { off: 2.15 * -1, dir: 1, head: -50, v: 25 },
        { off: 2.15, dir: -1, head: 0, v: 28 },
      ];
    // airship with a light board, and a helicopter
    const am = new Mesher();
    {
      const g = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          q = 7.2 * Math.pow(Math.sin(Math.pow(t, 0.8) * PI), 0.62),
          row = [];
        for (let k = 0; k <= 16; k++) {
          const a = (k / 16) * 2 * PI;
          row.push([Math.cos(a) * q, Math.sin(a) * q, -30 + t * 60]);
        }
        g.push(row);
      }
      am.set('#d8c8d8', 0.34, 0.2).surface(g, false, true).surface(g, false, false);
      const sg = atlas.sign('今夜も安全運転  東京ナイトクルーズ', { fg: '#ffc24a', bg: '#1a0e14', frame: '#1a0e14', size: 18, pad: 4 });
      for (const q of [-1, 1])
        am.set('#fff', 2, 0, 1)
          .push(T(q * 7.4, -3, 0, (q * PI) / 2))
          .sign(sg, 0, 0, 0, 36)
          .pop();
      am.set('#6a607a', 0.2).box(0, -9.4, -4, 3, 2.6, 9, '');
      am.set('#ffe0a0', 2).box(0, -8.4, -4, 3.1, 0.8, 7, '');
      for (const [x, y, z, w, h, d] of [
        [0, 5, 26, 0.6, 9, 7],
        [0, -12, 26, 0.6, 9, 7],
        [7, -0.4, 26, 9, 0.6, 7],
        [-7, -0.4, 26, 9, 0.6, 7],
      ])
        am.set('#e0606a', 0.45).box(x, y, z, w, h, d, '');
      beacon(am, 0, -7.9, -20, 2.4, 0.3);
      beacon(am, 0, 7, 0, 2.4, 0.8);
    }
    const ship = am.mesh(mat);
    group.add(ship);
    const hm = new Mesher();
    hm.set('#20242e', 0.05).box(0, 0, 0, 2.2, 2.2, 5, '').box(0, 0.8, 5, 0.6, 0.6, 6, '').box(0, 2.4, 0, 9, 0.1, 0.4, '');
    beacon(hm, 0, -0.5, 2, 1.6, 0.1);
    hm.set('#fff', 8, 0, 4, 0.55).box(0, 1.6, 8, 1.2, 1.2, 1.2, '');
    const heli = hm.mesh(mat);
    group.add(heli);
    const bm = new Mesher();
    bm.set('#cfe8ff', 0.1, 1).cyl(0, -1, 0, 13, 0.5, 1, 14, false);
    const beam = bm.mesh(glow);
    beam.scale.set(1, 1, 1);
    beam.renderOrder = 9;
    heli.add(beam);
    // twin searchlights from a roof near the cocoon
    const sm2 = new Mesher();
    sm2
      .set('#9ad0ff', 0.16, 1)
      .push(new THREE.Matrix4().makeScale(1, -1, 1))
      .cyl(0, -420, 0, 17, 1.6, 420, 12, false);
    const sgeo = sm2.build(),
      sweeps = [0, 1].map(i => {
        const o = new THREE.Mesh(sgeo, glow);
        o.position.set(i ? 1760 : 1380, 40, i ? -640 : -20);
        o.frustumCulled = false;
        o.renderOrder = 9;
        group.add(o);
        return o;
      });
    // steam
    const pm = new Mesher();
    pm.set('#ffd2a8', 0.2, 0, 1).quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]);
    const NS = steam.length * 3,
      puffs = new THREE.InstancedMesh(pm.build(), glow, NS);
    puffs.frustumCulled = false;
    puffs.renderOrder = 12;
    group.add(puffs);
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < NS; i++) puffs.setColorAt(i, white);

    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      S1 = V3(1, 1, 1),
      A = V3(0, 0, 0),
      B = V3(0, 0, 0),
      UP = V3(0, 1, 0),
      col = new THREE.Color();
    let lastS = -1e4;
    const coach = (u, tr) => {
        const f = u + 6.8,
          b = u - 6.8,
          p = rail(f),
          q = rail(b),
          dx = p[0] - q[0],
          dz = p[2] - q[2],
          l = Math.hypot(dx, dz),
          rx = (-dz / l) * tr.off,
          rz = (dx / l) * tr.off;
        A.set((p[0] + q[0]) / 2 + rx, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2 + rz);
        Q.setFromEuler(EU.set(Math.atan2(p[1] - q[1], l), Math.atan2(-dx, -dz), 0, 'YXZ'));
        return M.compose(A, Q, S1);
      },
      EU = new THREE.Euler(),
      TURN = new THREE.Matrix4().makeRotationY(PI);
    return {
      update(dt, t, info) {
        let k = 0,
          kc = 0,
          kl = 0;
        const ap = pools.instanceMatrix.array,
          ac = cars.instanceMatrix.array,
          al = lorries.instanceMatrix.array,
          put16 = (o, i, c, s, x, y, z) => {
            i *= 16;
            o[i] = c;
            o[i + 1] = 0;
            o[i + 2] = s;
            o[i + 4] = 0;
            o[i + 5] = 1;
            o[i + 6] = 0;
            o[i + 8] = -s;
            o[i + 9] = 0;
            o[i + 10] = c;
            o[i + 12] = x;
            o[i + 13] = y;
            o[i + 14] = z;
            o[i + 15] = 1;
          };
        for (const tr of tracks)
          for (let i = 0; i < tr.n; i++) {
            const [x, z, a] = tr.f(((i * tr.len) / tr.n + ((i * 37) % 11) * 1.9 + t * tr.v) % tr.len),
              c = Math.cos(a),
              s = Math.sin(a);
            put16(ap, k++, c, s, x, tr.y, z);
            lorry(i) ? put16(al, kl++, c, s, x, tr.y, z) : put16(ac, kc++, c, s, x, tr.y, z);
          }
        for (const o of [cars, lorries, pools]) o.instanceMatrix.needsUpdate = true;
        // the inbound train waits until we come near, then runs beside us; the other keeps a timetable
        const ds = info.s - lastS,
          jump = Math.abs(ds) > 60,
          a = trains[0],
          b = trains[1];
        lastS = info.s;
        if (jump) a.head = info.s > 850 && info.s < 1700 ? (info.s - 850) * 1.2 : -10;
        else {
          if (dt > 0) a.v += (clamp((ds / dt) * 1.2, 15, 38) - a.v) * Math.min(1, dt);
          if (a.head > -10 || (info.s > 850 && info.s < 1500)) a.head += a.v * dt;
          if (a.head > RLEN + 210) a.head = -10;
        }
        b.head = RLEN + 205 - ((t * b.v + 420) % (RLEN + 420));
        for (let q = 0; q < 2; q++) {
          const tr = trains[q],
            sg = tr.dir;
          for (let i = 0; i < 10; i++) {
            const u = tr.head - sg * (i + 0.5) * TL;
            coach(clamp(u, -260, RLEN + 260), tr);
            if (u < -8 || u > RLEN + 8) M.makeScale(0, 0, 0);
            if (i === 0) {
              if (sg < 0) M.multiply(TURN);
              noses.setMatrixAt(q, M);
            } else if (i === 9) {
              if (sg > 0) M.multiply(TURN);
              tails.setMatrixAt(q, M);
            } else (i % 2 ? carsA : carsB).setMatrixAt(q * 4 + ((i - 1) >> 1), M);
          }
        }
        for (const o of [carsA, carsB, noses, tails]) o.instanceMatrix.needsUpdate = true;
        const w = t * 0.012 + 1.1;
        ship.position.set(1120 + Math.sin(w) * 420, 205 + Math.sin(t * 0.2) * 3, -440 + Math.cos(w) * 160);
        ship.rotation.set(0, -w * 1 + PI / 2 + PI + (PI / 2) * 0, 0);
        const hw = t * 0.07;
        heli.position.set(1300 + Math.cos(hw) * 330, 285, -260 + Math.sin(hw) * 210);
        heli.rotation.y = -hw + PI;
        beam.scale.set(1, 290, 1);
        beam.rotation.set(Math.sin(t * 0.31) * 0.12, 0, Math.cos(t * 0.23) * 0.12);
        sweeps.forEach((o, i) => o.rotation.set(0.35 * Math.sin(t * 0.17 + i * 2), 0, 0.5 * Math.cos(t * 0.13 + i * 1.7)));
        k = 0;
        const cq = info.cam.quaternion;
        for (const [x, y, z, sz, ph] of steam)
          for (let i = 0; i < 3; i++, k++) {
            const f = (t * 0.16 + ph + i / 3) % 1,
              g = sz * (0.8 + f * 2.4);
            A.set(x + f * f * 5 + Math.sin(t * 0.5 + ph * 9 + i) * 0.6, y + f * sz * 4.6, z + f * 2);
            B.set(g, g, 1);
            puffs.setMatrixAt(k, M.compose(A, cq, B));
            const e = Math.sin(f * PI) * 0.9;
            puffs.setColorAt(k, col.setRGB(e, e, e));
          }
        puffs.instanceMatrix.needsUpdate = true;
        if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
      },
    };
  },
};
