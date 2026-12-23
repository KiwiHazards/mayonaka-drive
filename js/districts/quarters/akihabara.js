// Akihabara: tall and electric. Stacked signs, radio parts stalls and arcades in cyan, magenta and green.
import { pick } from '../../kit.js';
import * as K from './common.js';

const { px, disc, poly, T, TC, goods, figure, Q } = K;
const CYAN = '#38e8ff',
  MAG = '#ff3aa8',
  GREEN = '#4affa0',
  YEL = '#ffe04a';
const HUES = [CYAN, MAG, GREEN, YEL, '#8a6aff'];
const BITS = ['#38e8ff', '#ff3aa8', '#4affa0', '#ffe04a', '#e8ecf4', '#ff7a3a', '#3a4a8a'];

const TILES = {
  parts(g, w, h, r) {
    px(g, '#b8d8d0', 0, 0, w, h);
    for (let y = 26; y <= 56; y += 10) {
      goods(g, r, 2, y, w - 4, BITS, [4, 8], 4);
      px(g, '#3a4858', 0, y, w, 2);
    }
    for (let x = 0; x < w; x += 48) px(g, '#283444', x, 14, 2, 44);
    px(g, '#ffe04a', 0, 0, w, 13);
    TC(g, '真空管・部品・電線', w / 2, 1, '#c01830', 11);
    for (let x = 6; x < w - 30; x += 40) {
      px(g, '#3a4050', x, 66, 34, 24);
      goods(g, r, x + 2, 66, 30, BITS, [3, 9], 5);
    }
    figure(g, 70, 90, '#141c28');
    figure(g, 172, 90, '#201428');
  },
  arcade(g, w, h, r) {
    K.bands(g, w, h, ['#180a34', '#2c1058', '#4a1a70']);
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 39,
        c = [CYAN, MAG, GREEN, YEL][i % 4];
      px(g, c, x, 22, 30, 68);
      px(g, '#100820', x + 3, 34, 24, 24);
      for (let k = 0; k < 9; k++) px(g, pick(r, BITS), x + 5 + r() * 18, 36 + r() * 18, 3, 3);
      px(g, '#ffffff', x + 3, 25, 24, 6);
      px(g, '#201038', x + 3, 62, 24, 6);
      disc(g, '#ff3040', x + 9, 63, 2);
      px(g, '#100820', x + 8, 74, 14, 10);
    }
    for (let x = 4; x < w; x += 12) disc(g, x % 24 ? '#ff80d0' : '#80f0ff', x, 8, 3);
    figure(g, 62, 90, '#0a0414', 1.1);
    figure(g, 180, 90, '#0a0414', 1.1);
  },
  screens(g, w, h, r) {
    px(g, '#dce8f4', 0, 0, w, h);
    for (let y = 6; y < 60; y += 27)
      for (let x = 6; x < w - 34; x += 46) {
        px(g, '#20242c', x, y, 40, 24);
        K.bands(g, x + 37, y + 21, ['#4aa8ff', '#8ad0ff', '#f0a0c0'], y + 3);
        px(g, '#20242c', x, y, 3, 24);
        disc(g, '#ffe070', x + 12 + r() * 14, y + 11, 4);
        poly(g, '#2a6a50', [
          [x + 3, y + 21],
          [x + 16, y + 12],
          [x + 30, y + 21],
        ]);
      }
    px(g, '#8a94a8', 0, 62, w, 3);
    goods(g, r, 4, 84, w - 8, ['#30343c', '#c8ccd4', '#e83a5a'], [8, 16], 14);
    px(g, '#ff3060', 0, 84, w, 6);
    figure(g, 120, 88, '#1a1e2a');
  },
  audio(g, w, h, r) {
    K.bands(g, w, h, ['#102438', '#184058', '#206070']);
    for (let x = 6; x < w - 30; x += 36) {
      const tall = 34 + (((x / 36) | 0) % 2) * 20;
      px(g, '#10141c', x, 82 - tall, 28, tall);
      disc(g, '#3a4458', x + 14, 70, 10);
      disc(g, '#8a98b0', x + 14, 70, 4);
      disc(g, '#3a4458', x + 14, 90 - tall, 5);
    }
    for (let x = 10; x < w - 20; x += 26) px(g, pick(r, [CYAN, GREEN, MAG]), x, 10 + r() * 8, 18, 3);
    px(g, '#e8f8ff', 0, 82, w, 3);
    px(g, '#0c1018', 0, 85, w, 5);
  },
  capsule(g, w, h, r) {
    px(g, '#f8d8ec', 0, 0, w, h);
    for (let y = 8; y < 86; y += 26)
      for (let x = 4; x < w - 20; x += 24) {
        px(g, pick(r, [MAG, CYAN, '#ff7a3a', GREEN]), x, y, 22, 24);
        disc(g, '#ffffff', x + 11, y + 9, 8);
        for (let k = 0; k < 7; k++) disc(g, pick(r, BITS), x + 6 + r() * 10, y + 7 + r() * 7, 2);
        px(g, '#28203c', x + 7, y + 19, 8, 3);
      }
    figure(g, 100, 90, '#28102c', 1.1);
  },
};
const NAMES = {
  parts: ['ハヤテ電子部品', '無線の北村', '真空管 灯屋', '電線と工具 丸八'],
  arcade: ['ゲーム銀河', '遊技場ネオン', 'ゲームセンター星雲', 'ゲーム流星'],
  screens: ['虹色電機', '家電の大空堂', 'ビデオ天国'],
  audio: ['オーディオ響', '音響の葵堂', 'ステレオ波止場'],
  capsule: ['おもちゃの月見', 'カプセル横丁'],
};
const DECK = ['parts', 'arcade', 'screens', 'parts', 'audio', 'capsule'];
const TALL = [
  '電子部品',
  '無線機',
  'ゲーム',
  'コンピュータ',
  '家電',
  '免税店',
  'オーディオ',
  '電気街',
  'ビデオ',
  '真空管',
  'パソコン',
  '時計と電卓',
];
const WIDE = ['虹色電機', '電気の大空堂', 'ゲーム銀河', 'ハヤテ無線', '星雲コンピュータ', '免税 安売り', 'ラジオ横丁'];

export function akihabara(atlas, r) {
  const tiles = {},
    next = K.cycler();
  for (const [k, f] of Object.entries(TILES)) tiles[k] = K.shopTile(atlas, (g, w, h) => f(g, w, h, r));
  const INK = [
    { fg: '#ffffff', bg: '#d81868', frame: '#ffd0e8' },
    { fg: '#04182c', bg: '#38e8ff', frame: '#ffffff' },
    { fg: '#ffe04a', bg: '#101838', frame: '#38e8ff' },
    { fg: '#062414', bg: '#4affa0', frame: '#ffffff' },
    { fg: '#a80020', bg: '#fff4e0', frame: '#ffe04a' },
    { fg: '#ff70c8', bg: '#180a28', frame: '#ff3aa8' },
  ];
  const tall = (t, i) => atlas.sign(t, { vertical: true, size: 20, pad: 5, ...K.inkOf(t, INK) });
  const wide = (t, i) => atlas.sign(t, { size: 24, pad: 7, ...K.inkOf(t, INK) });
  // big painted screens
  const robot = g => {
    K.bands(g, 144, 96, ['#1a0c48', '#3a1878', '#8a2a90']);
    for (let i = 0; i < 26; i++) px(g, '#ffffff', (i * 53) % 142, (i * 29) % 70, 2, 2);
    px(g, '#c8d4e8', 46, 26, 52, 40);
    px(g, '#8894b0', 40, 36, 6, 20);
    px(g, '#8894b0', 98, 36, 6, 20);
    px(g, '#101830', 54, 36, 36, 14);
    px(g, CYAN, 58, 40, 9, 6);
    px(g, CYAN, 77, 40, 9, 6);
    px(g, MAG, 70, 14, 4, 12);
    disc(g, YEL, 72, 12, 5);
    px(g, '#8894b0', 60, 56, 24, 4);
    TC(g, 'ロボット王国', 72, 74, '#ffffff', 18);
  };
  const sunset = g => {
    K.bands(g, 144, 96, ['#2a1468', '#a02a88', '#ff6a5a', '#ffb050']);
    disc(g, '#fff0a0', 72, 56, 30);
    for (let y = 56; y < 86; y += 7) px(g, '#ff6a5a', 40, y, 64, (2 + (y - 56) / 12) | 0);
    px(g, '#140a30', 0, 68, 144, 28);
    for (let x = -60; x < 210; x += 22) poly(g, CYAN, [[72, 68], [x, 96], [x + 2, 96], [73, 68]]); // prettier-ignore
    for (const y of [70, 75, 83, 93]) px(g, CYAN, 0, y, 144, 1);
    TC(g, '新型テレビ', 72, 6, '#ffffff', 18);
  };
  const tape = g => {
    px(g, '#08303c', 0, 0, 144, 96);
    px(g, '#e8ecf4', 16, 14, 112, 66);
    px(g, MAG, 22, 20, 100, 16);
    TC(g, '超高音質', 72, 20, '#ffffff', 16);
    px(g, '#202830', 30, 44, 84, 24);
    for (const x of [48, 96]) {
      disc(g, '#f0f4f8', x, 56, 10);
      disc(g, '#202830', x, 56, 4);
    }
    TC(g, 'カセット新発売', 72, 82, GREEN, 12);
  };
  const SCREEN = [robot, sunset, tape].map(f => atlas.draw(144, 96, f));
  const emblem = fn => atlas.draw(160, 160, fn);
  const E = [
    emblem(g => {
      K.bands(g, 160, 160, ['#10083a', '#2a0c60', '#601478']);
      for (let a = 0; a < 6.28; a += 0.524) poly(g, '#7a2a9a', [[80, 76], [80 + Math.cos(a) * 110, 76 + Math.sin(a) * 110], [80 + Math.cos(a + 0.2) * 110, 76 + Math.sin(a + 0.2) * 110]]); // prettier-ignore
      poly(g, '#e8ecf8', [
        [80, 8],
        [104, 44],
        [104, 104],
        [56, 104],
        [56, 44],
      ]);
      poly(g, MAG, [
        [56, 74],
        [32, 116],
        [56, 108],
      ]);
      poly(g, MAG, [
        [104, 74],
        [128, 116],
        [104, 108],
      ]);
      disc(g, '#10083a', 80, 56, 15);
      disc(g, CYAN, 80, 56, 11);
      poly(g, YEL, [
        [62, 106],
        [98, 106],
        [80, 134],
      ]);
      TC(g, 'ゲーム流星', 80, 135, '#ffffff', 22);
    }),
    emblem(g => {
      px(g, '#04202c', 0, 0, 160, 160);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        for (let t = 0; t < 6.29; t += 0.02) {
          const x = Math.cos(t) * 68,
            y = Math.sin(t) * 24;
          px(g, [CYAN, MAG, GREEN][i], 80 + x * Math.cos(a) - y * Math.sin(a), 70 + x * Math.sin(a) + y * Math.cos(a), 4, 4);
        }
      }
      disc(g, YEL, 80, 70, 16);
      disc(g, '#ffffff', 76, 66, 6);
      TC(g, '原子電機', 80, 130, '#ffffff', 26);
    }),
    emblem(g => {
      px(g, '#ffe04a', 0, 0, 160, 160);
      disc(g, '#d81830', 80, 70, 64);
      disc(g, '#fff4e0', 80, 70, 56);
      poly(g, '#d81830', [
        [92, 16],
        [48, 82],
        [76, 82],
        [62, 128],
        [116, 58],
        [86, 58],
      ]);
      px(g, '#101838', 0, 132, 160, 28);
      TC(g, '電気の大空堂', 80, 137, '#ffe04a', 18);
    }),
  ];
  const WALL = ['#3a3e5a', '#4a3458', '#2e4658', '#565066', '#30304a'];

  function ground(c, w, type) {
    K.recess(c, w - 0.3, 3, 1.3, tiles[type], { wall: '#3a4a60', floor: '#404858', ceil: '#98a8b8', e: 0.62 });
    K.posts(c, w, 3.3, '#20242c', 0.16);
    c.m.set('#d8f4ff', 1.7).box(0, 2.96, -0.1, w - 0.4, 0.07, 0.07, 'td');
    if (type === 'parts') {
      for (const x of [-w * 0.25, w * 0.2]) {
        c.d.set('#283848', 0.2).box(x, 0, -0.5, 1.6, 0.75, 0.6);
        for (let i = 0; i < 10; i++)
          c.d.set(BITS[(i + (x > 0)) % BITS.length], 0.8).box(x - 0.65 + (i % 5) * 0.32, 0.75, -0.62 + (i > 4) * 0.25, 0.24, 0.12, 0.18);
      }
    }
    K.pool(c.g, 0, 1.5, w, 3.4, pick(c.r, ['#60d8ff', '#ff70c8', '#70ffb8']), 0.14);
  }

  function front(c, i) {
    const w = c.w,
      j = i + c.shift,
      type = DECK[j % DECK.length],
      style = j % 3,
      wall = WALL[j % WALL.length],
      hue = HUES[j % HUES.length],
      h = 15 + c.r() * 13;
    ground(c, w, type);
    K.body(c, 0, 3.3, w, h, c.D, { wall, style: [1, 2, 0][style], seed: c.r(), bright: 0.75, fh: 3.2 }, -0.02);
    K.plate(c, wide(next(NAMES[type]), j), 0, 3.4, 0.2, 1.15, { max: w - 0.6, e: 1.25 });
    if (style === 0) {
      // bands of signs between the floors
      for (let y = 7.6, k = 0; y < h - 1.8; y += 3.2, k++) {
        K.plate(c, wide(pick(c.r, WIDE), j + k + 1), 0, y, 0.18, 1.2, { max: w - 0.7, e: 1.1, box: null });
        c.m.set(HUES[(j + k) % 3], 2.4).box(0, y - 0.22, 0.14, w - 0.2, 0.09, 0.09, 'd');
      }
      K.blade(c, tall(pick(c.r, TALL), j + 2), w / 2 - 0.35, 6, Math.min(9, h - 8), { col: hue });
    } else if (style === 1) {
      // a stack of tall signs up a glass front
      const n = w > 9 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = -w * 0.34 + (k * w * 0.68) / (n - 1),
          hh = Math.min(h - 6.5, 6 + c.r() * 6);
        if (k !== 1 || n === 2) K.blade(c, tall(pick(c.r, TALL), j + k), x, h - hh - 0.4, hh, { col: HUES[(j + k) % 4] });
        else K.plate(c, tall(pick(c.r, TALL), j + k), x, h - hh - 0.6, 0.16, hh, { max: w * 0.24 });
      }
      K.tubes(c.m, -w / 2 + 0.15, 4.8, w / 2 - 0.15, h - 0.1, 0.08, hue, 2.8);
    } else {
      // a screen over the shop
      const sw = Math.min(w - 0.8, 9),
        sh = sw * 0.66,
        y = Math.min(6 + c.r() * 2, h - sh - 1);
      c.m.set('#101018', 0.05).box(0, y - 0.3, 0.1, sw + 0.6, sh + 0.6, 0.3, '');
      K.panel(c.m, SCREEN[j % 3], -sw / 2, y, sw / 2, y + sh, 0.27, 1.15);
      for (let k = 0; k < 14; k++)
        c.m.set(HUES[j % 4], 3, 0, 6, (k % 4) / 4).box(-sw / 2 + ((k + 0.5) * sw) / 14, y + sh + 0.45, 0.2, 0.16, 0.16, 0.1, 'f');
      K.blade(c, tall(pick(c.r, TALL), j + 3), -w / 2 + 0.35, y + sh + 0.8, Math.max(3, h - y - sh - 1), { col: hue });
      K.halo(c.g, 0, y + sh / 2, 0.4, sw + 4, sh + 4, hue, 0.14);
    }
    // crown: a tube along the roof and whatever stands up there
    c.m.set(hue, 3).box(0, h + 0.55, 0.06, w - 0.1, 0.12, 0.12, 'd');
    if (j % 4 === 1) {
      c.m.set('#14141c', 0.05).box(0, h + 1, -0.4, w * 0.8, 2.6, 0.2, '');
      K.plate(c, wide(pick(c.r, WIDE), j + 4), 0, h + 1.2, -0.22, 2.2, { max: w * 0.76, box: null });
    }
    K.rooftop(c, 0, h, w, c.D, c.r);
  }

  function corner(c, k) {
    const S = c.w,
      v = k % 3,
      h = [30, 25, 35][v] + c.r() * 3,
      hue = [CYAN, MAG, GREEN][v],
      two = [MAG, GREEN, CYAN][v],
      walls = K.prism(c, S, 4.6, 3.3, h, { wall: WALL[k % WALL.length], style: [2, 1, 2][v], seed: c.r(), bright: 0.85, fh: 3.2 });
    walls.forEach((f, q) =>
      K.onWall(c, f, w => {
        ground(c, w, DECK[(k * 2 + q) % DECK.length]);
        K.plate(c, wide(WIDE[(k + q) % WIDE.length], k + q), 0, 3.45, 0.22, 1.25, { max: w - 0.3 });
        if (q === 1) {
          // the cut corner carries the big stack of signs
          if (v === 0) K.plate(c, tall(TALL[(k + 7) % TALL.length], k), 0, 5.4, 0.4, h - 8, { max: w - 1.2 });
          else if (v === 1) {
            for (let y = 5.4, i = 0; y < h - 4; y += 4.6, i++) {
              K.panel(c.m, SCREEN[(k + i) % 3], -w / 2 + 0.3, y, w / 2 - 0.3, y + 3.9, 0.18, 1.1);
              c.m.set(i % 2 ? MAG : CYAN, 2.6).box(0, y + 4.15, 0.2, w, 0.1, 0.1, 'd');
            }
          } else
            for (let y = 5.6, i = 0; y < h - 3; y += 2.3, i++)
              K.plate(c, wide(WIDE[(k + i + 2) % WIDE.length], k + i), 0, y, 0.25, 1.7, { max: w - 0.5 });
          K.tubes(c.m, -w / 2 + 0.08, 5, w / 2 - 0.08, h - 0.6, 0.5, hue, 3.4, 0.11);
        } else {
          K.blade(c, tall(TALL[(k + q * 2) % TALL.length], k + q), (q ? 1 : -1) * (w / 2 - 0.4), 6, 10, { col: two });
          K.blade(c, tall(TALL[(k + q * 2 + 5) % TALL.length], k + q + 3), (q ? 1 : -1) * (w / 2 - 0.4), 17, h - 20, { col: hue });
          for (let y = 9.6; y < h - 4; y += 6.4)
            K.plate(c, wide(WIDE[(k + q + (y | 0)) % WIDE.length], k + q + (y | 0)), (q ? -1 : 1) * 0.8, y, 0.18, 1.3, { max: w - 3 });
          c.m.set(two, 2.4).box(0, 5, 0.16, w, 0.1, 0.1, 'd');
        }
        c.m.set(hue, 3.2).box(0, h + 0.62, 0.12, w, 0.14, 0.14, 'd');
      }),
    );
    const cx = -3.6;
    if (v === 0) {
      // radio mast
      c.m.set('#c8ccd8', 0.3).cyl(cx, h, cx, 0.35, 0.12, 9, 6);
      for (let i = 0; i < 4; i++) {
        c.m.set(hue, 3.4, 0, 6, i / 4);
        for (const ry of [Q / 2, -Q / 2]) K.sub(c, cx, h + 2 + i * 1.8, cx, ry, () => c.m.box(0, 0, 0, 3.6 - i * 0.7, 0.12, 0.12, ''));
      }
      c.m.set('#ff3040', 5, 0, 4, 0.2).box(cx, h + 9, cx, 0.35, 0.35, 0.35);
    } else if (v === 1) {
      c.spin(cx, h + 2.6, cx, 1);
      c.m.set('#14141c', 0.05).cyl(cx, h, cx, 0.3, 0.3, 1.2, 6);
    } else {
      for (let i = 0; i < 3; i++)
        c.m.set(i % 2 ? GREEN : '#e8fff0', 2.6, 0, 6, i / 3).cyl(cx, h + 0.6 + i * 1.3, cx, 3 - i * 0.8, 3 - i * 0.8, 0.35, 12);
      c.m.set('#2a2c3c', 0.05).cyl(cx, h, cx, 0.4, 0.4, 4.4, 6);
    }
    c.lamp(-0.4, 4.2, 1.4, { color: hue, reach: 18, power: 1.2 });
  }

  function end(c, k) {
    const w = c.w,
      hue = [MAG, CYAN, YEL][k % 3],
      two = [CYAN, GREEN, MAG][k % 3];
    for (let x = -w / 3; x <= w / 3 + 0.1; x += w / 3)
      K.sub(c, x, 0, 0, 0, () => ground(c, w / 3 - 0.1, DECK[(Math.round(x) + k + 30) % DECK.length]));
    K.body(c, 0, 3.3, w, 8, c.D, { wall: '#30304a', style: 1, seed: c.r(), bright: 0.9 }, -0.02);
    K.plate(c, wide(['ゲームセンター星雲', '原子電機 本店', '電気の大空堂'][k % 3], k), 0, 4.4, 0.25, 2.4, { max: w - 2 });
    K.body(c, 0, 8, 16, 30, 9, { wall: '#3a2c58', style: 2, seed: c.r(), bright: 0.7 }, -0.8);
    c.m.set('#101020', 0.05).box(0, 9, -0.35, 14.6, 14.6, 0.3, 'd');
    K.panel(c.m, E[k % 3], -7, 9.3, 7, 23.3, -0.16, 1.25);
    for (let i = 0; i < 48; i++) {
      const t = i / 12,
        s = t % 1,
        q = t | 0,
        x = q === 0 ? -7.3 + s * 14.6 : q === 1 ? 7.3 : q === 2 ? 7.3 - s * 14.6 : -7.3,
        y = q === 0 ? 9 : q === 1 ? 9 + s * 14.6 : q === 2 ? 23.6 : 23.6 - s * 14.6;
      c.m.set(hue, 4, 0, 6, (i % 4) / 4).box(x, y - 0.18, 0, 0.36, 0.36, 0.2, 'f');
    }
    for (const s of [-1, 1]) {
      K.blade(c, tall(TALL[(k * 3 + (s > 0)) % TALL.length], k + (s > 0)), s * (w / 2 - 0.7), 9, 15, { col: two, z: 0.3 });
      K.plate(c, tall(TALL[(k * 3 + 6 + (s > 0)) % TALL.length], k + 3), s * 9.6, 12, 0.1, 13, { max: 2.2 });
    }
    K.panel(c.m, SCREEN[k % 3], -6, 24.6, 6, 29.6, -0.26, 1);
    for (const y of [24.2, 30]) c.m.set(two, 3).box(0, y, -0.2, 16, 0.16, 0.16, 'd');
    c.spin(0, 33, -3, 2);
    c.m.set('#ff3040', 5, 0, 4, 0.7).box(7, 31, -2, 0.4, 0.4, 0.4).box(-7, 31, -2, 0.4, 0.4, 0.4);
    K.halo(c.g, 0, 16, 0.6, 24, 22, hue, 0.17);
    c.lamp(0, 9, 5, { color: two, reach: 30, power: 2 });
  }

  return {
    front,
    corner,
    end,
    drum: wide('電気街', 2),
    width: [6.4, 11.5],
    depth: 11,
    size: 14,
    mid: { walls: ['#343654', '#44305c', '#2a4054', '#50485c'], h: [18, 40], style: 1, bright: 0.8 },
    alley: { lantern: '#60e8ff', word: tall('電子部品', 1) },
  };
}
