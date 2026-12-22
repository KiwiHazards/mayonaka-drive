// Ginza: wide, calm and rich. Department stores, tall glass signs, white and gold light, and the clock tower.
import { pick } from '../../kit.js';
import * as K from './common.js';

const { px, disc, poly, T, TC, goods, figure, Q } = K;
const GOLD = '#ffd27a',
  WHITE = '#fff2d8';

const mannequin = (g, x, y, c) => {
  disc(g, '#e8d8c8', x, y - 52, 5);
  px(g, '#e8d8c8', x - 1, y - 47, 3, 5);
  poly(g, c, [
    [x - 9, y - 42],
    [x + 9, y - 42],
    [x + 5, y - 28],
    [x + 13, y - 6],
    [x - 13, y - 6],
    [x - 5, y - 28],
  ]);
  px(g, '#8a7a68', x - 1, y - 6, 2, 6);
};
const TILES = {
  fashion(g, w, h) {
    K.bands(g, w, h, ['#fff4d8', '#f4e0b8', '#e0c090']);
    for (let i = 0; i < 4; i++) mannequin(g, 34 + i * 58, 82, ['#8a1c28', '#1c2c50', '#c89838', '#2a2a30'][i]);
    px(g, '#b89060', 0, 82, w, 8);
    for (let x = 0; x < w; x += 60) px(g, '#6a5030', x, 0, 4, h);
    px(g, '#ffffff', 0, 0, w, 4);
  },
  jewels(g, w, h, r) {
    K.bands(g, w, h, ['#241c28', '#382830', '#4a3430']);
    for (let x = 12; x < w - 30; x += 46) {
      px(g, '#f8e8c0', x, 14, 32, 36);
      px(g, '#1c141c', x + 3, 17, 26, 30);
      for (let k = 0; k < 18; k++) disc(g, '#f4f0ff', x + 16 + Math.cos(k / 3) * 10, 30 + Math.sin(k / 3) * 10, 1.5);
      disc(g, pick(r, ['#60d8ff', '#ff6080', '#70ffa0', '#ffd860']), x + 16, 40, 4);
      px(g, '#c8a050', x + 6, 58, 20, 32);
      px(g, '#f0d080', x + 3, 56, 26, 3);
    }
    for (let x = 8; x < w; x += 23) px(g, '#ffe8b0', x, 4, 3, 3);
  },
  clocks(g, w, h, r) {
    px(g, '#e8d4a8', 0, 0, w, h);
    for (let x = 4; x < w; x += 8) px(g, '#dcc490', x, 0, 2, h);
    for (let i = 0; i < 9; i++) {
      const x = 16 + i * 26,
        y = 22 + (i % 3) * 12,
        q = 9 + (i % 2) * 3;
      disc(g, '#8a6428', x, y, q + 2);
      disc(g, '#fffaf0', x, y, q);
      px(g, '#1c140c', x, y - q + 3, 1, q - 3);
      px(g, '#1c140c', x, y, q - 4, 1);
    }
    px(g, '#4a3018', 0, 68, w, 22);
    goods(g, r, 8, 68, w - 16, ['#c8a050', '#fff0c0', '#8a6428'], [6, 12], 8);
    figure(g, 190, 90, '#2a1c14');
  },
  sweets(g, w, h, r) {
    K.bands(g, w, h, ['#fff0e0', '#f8dcd0', '#e8bcb0']);
    for (let y = 30; y <= 54; y += 24) {
      for (let x = 8; x < w - 16; x += 22) {
        const c = pick(r, ['#c85a6a', '#5a8a70', '#d8a040', '#8a4a30']);
        px(g, c, x, y - 14, 18, 14);
        px(g, '#f8e8b0', x, y - 9, 18, 2);
        px(g, '#f8e8b0', x + 8, y - 14, 2, 14);
      }
      px(g, '#b88858', 0, y, w, 3);
    }
    px(g, '#f8f4f0', 0, 62, w, 6);
    for (let x = 6; x < w; x += 14) disc(g, pick(r, ['#ff8098', '#ffd060', '#a0e0a0', '#8a4a30']), x, 74, 5, 4);
    px(g, '#8a5a48', 0, 80, w, 10);
    figure(g, 56, 80, '#4a2830');
  },
  gallery(g, w, h, r) {
    px(g, '#eee6d4', 0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const x = 14 + i * 78;
      px(g, '#c8a048', x, 16, 58, 44);
      K.bands(g, x + 55, 57, [['#2a4a8a', '#e8a060', '#3a6a50'], ['#a83a30', '#f0d0a0', '#2a3050'], ['#507080', '#c8d0c0', '#706048']][i], 19); // prettier-ignore
      px(g, '#c8a048', x, 16, 3, 44);
      disc(g, '#fff0c0', x + 18 + r() * 24, 32, 6);
      px(g, '#ffffff', x + 20, 6, 18, 4);
    }
    px(g, '#6a5a4a', 0, 76, w, 14);
    figure(g, 128, 88, '#201c24');
  },
};
const NAMES = {
  fashion: ['洋装 白百合', '紳士服 英光堂', '婦人服 すみれ会'],
  jewels: ['宝飾 月光堂', '真珠の汐路', '貴金属 鳳'],
  clocks: ['金星時計店', '時計の天賞苑'],
  sweets: ['洋菓子 ミラボー亭', '銘菓 松風堂', '洋菓子 白鳥'],
  gallery: ['画廊 青嵐', '画廊 雅', '香水 花の露'],
};
const DECK = ['fashion', 'jewels', 'sweets', 'fashion', 'clocks', 'gallery'];
const STORES = ['白鳳百貨店', '松風屋百貨店', '高嶺百貨店'];
const TALL = ['真珠', '宝飾', '呉服', '百貨店', '時計', '香水', '画廊', '紳士服', '洋菓子', '銀座本店'];

export function ginza(atlas, r) {
  const tiles = {},
    next = K.cycler();
  for (const [k, f] of Object.entries(TILES)) tiles[k] = K.shopTile(atlas, (g, w, h) => f(g, w, h, r));
  const board = (t, i) =>
    atlas.sign(t, {
      size: 24,
      pad: 8,
      ...K.inkOf(t, [
        { fg: '#ffe2a0', bg: '#14100c', frame: '#c89c48' },
        { fg: '#3a2408', bg: '#fff4dc', frame: '#c89c48' },
        { fg: '#fff6e4', bg: '#3a1420', frame: '#e8c070' },
      ]),
    });
  // tall panes of glass lit from behind
  const tall = (t, i) =>
    atlas.sign(t, {
      vertical: true,
      size: 22,
      pad: 7,
      ...K.inkOf(t, [
        { fg: '#4a2c08', bg: '#fff0cc', frame: '#d8a850' },
        { fg: '#ffe0a0', bg: '#20180c', frame: '#e8c070' },
        { fg: '#ffffff', bg: '#b08c48', frame: '#fff0c8' },
      ]),
    });
  const arched = atlas.draw(160, 56, (g, w, h) => {
    px(g, '#b8a080', 0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 40;
      disc(g, '#e8d4ac', x, 19, 15);
      px(g, '#e8d4ac', x - 15, 19, 30, 34);
      disc(g, '#ffe4a8', x, 19, 11);
      px(g, '#ffe4a8', x - 11, 19, 22, 31);
      px(g, '#8a6c40', x - 1, 8, 2, 42);
      px(g, '#8a6c40', x - 11, 24, 22, 2);
      px(g, '#d8b878', x - 16, 51, 32, 3);
    }
  });
  const face = atlas.draw(96, 96, g => {
    px(g, '#d8c498', 0, 0, 96, 96);
    disc(g, '#8a6a30', 48, 48, 45);
    disc(g, '#fffaea', 48, 48, 40);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      disc(g, '#2a1c0c', 48 + Math.sin(a) * 33, 48 - Math.cos(a) * 33, i % 3 ? 2 : 4);
    }
    poly(g, '#1c140c', [
      [46, 50],
      [46, 24],
      [50, 24],
      [50, 50],
    ]); // twelve
    for (let t = 0; t < 34; t += 1) px(g, '#1c140c', 47 + t * 0.66, 47 - t * 0.74, 3, 3); // seven minutes past
    disc(g, '#c89c48', 48, 48, 4);
  });
  const emblem = fn => atlas.draw(160, 160, fn);
  const E = [
    emblem(g => {
      // a pearl in its shell
      K.bands(g, 160, 160, ['#141c3c', '#20284c', '#343060']);
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * (1.02 + i * 0.096);
        disc(g, i % 2 ? '#e8c070' : '#ffe0a0', 80 + Math.cos(a) * 58, 90 + Math.sin(a) * 58, 17);
      }
      for (let i = 0; i <= 10; i++) poly(g, i % 2 ? '#c89c48' : '#e8c070', [[80, 112], [80 + Math.cos(Math.PI * (1 + i * 0.091)) * 66, 90 + Math.sin(Math.PI * (1 + i * 0.091)) * 66], [80 + Math.cos(Math.PI * (1 + (i + 1) * 0.091)) * 66, 90 + Math.sin(Math.PI * (1 + (i + 1) * 0.091)) * 66]]); // prettier-ignore
      disc(g, '#c89c48', 80, 112, 30, 12);
      disc(g, '#f8f0ff', 80, 90, 24);
      disc(g, '#ffffff', 72, 82, 8);
      TC(g, '汐路真珠', 80, 132, '#ffe2a0', 24);
    }),
    emblem(g => {
      // the department store's phoenix
      px(g, '#5a1020', 0, 0, 160, 160);
      disc(g, '#e8c070', 80, 70, 64);
      disc(g, '#5a1020', 80, 70, 58);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
          poly(g, i % 2 ? '#ffe2a0' : '#d8a850', [[80 + s * 4, 70 + i * 3], [80 + s * (54 - i * 3), 26 + i * 13], [80 + s * (48 - i * 5), 42 + i * 13], [80 + s * 4, 84 + i]]); // prettier-ignore
      disc(g, '#ffe2a0', 80, 70, 9, 20);
      disc(g, '#ffe2a0', 80, 44, 8);
      poly(g, '#ff8a40', [
        [85, 42],
        [98, 46],
        [85, 49],
      ]);
      poly(g, '#d8a850', [
        [80, 86],
        [58, 126],
        [80, 112],
        [102, 126],
      ]);
      TC(g, '白鳳百貨店', 80, 134, '#ffe2a0', 22);
    }),
    emblem(g => {
      // a bottle of scent among petals
      K.bands(g, 160, 160, ['#2a1030', '#481848', '#6a2858']);
      for (let i = 0; i < 18; i++) disc(g, i % 2 ? '#f08cb0' : '#ffc8d8', 14 + ((i * 53) % 134), 14 + ((i * 31) % 108), 4, 3);
      px(g, '#e8c070', 68, 14, 24, 22);
      px(g, '#c89c48', 74, 36, 12, 16);
      disc(g, '#ffe2a0', 80, 90, 44, 40);
      disc(g, '#ffc860', 80, 96, 34, 28);
      disc(g, '#fff8e8', 62, 74, 8, 13);
      TC(g, '花の露', 80, 135, '#ffe2a0', 22);
    }),
    emblem(g => {
      // the draper's gold fan
      px(g, '#10243a', 0, 0, 160, 160);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (1.08 + i * 0.07),
          b = a + Math.PI * 0.07;
        poly(g, i % 2 ? '#d8a850' : '#ffe2a0', [[80, 118], [80 + Math.cos(a) * 76, 118 + Math.sin(a) * 92], [80 + Math.cos(b) * 76, 118 + Math.sin(b) * 92]]); // prettier-ignore
      }
      disc(g, '#c83820', 80, 62, 17);
      disc(g, '#10243a', 80, 118, 30, 16);
      disc(g, '#e8c070', 80, 118, 7);
      TC(g, '松風屋呉服', 80, 136, '#ffe2a0', 22);
    }),
  ];
  const STONE = ['#c8b498', '#a89890', '#d8ccb4', '#8a8088'];

  function ground(c, w, type) {
    K.recess(c, w - 0.7, 3.5, 0.55, tiles[type], { wall: '#a88c64', floor: '#b0a088', ceil: '#b8a888', e: 0.55 });
    K.posts(c, w, 3.95, '#2a2420', 0.36);
    for (const s of [-1, 1]) c.m.set(GOLD, 1.6).box(s * (w / 2 - 0.36), 0, 0.03, 0.06, 3.5, 0.06, 'd');
    c.m.set('#2a2420', 0.1).box(0, 3.5, -0.1, w, 0.45, 0.24, '');
    c.m.set(GOLD, 2).box(0, 3.55, 0.05, w - 0.6, 0.06, 0.06, 'd');
    for (let x = -w / 2 + 1.5; x < w / 2 - 1; x += 1.9) c.d.set('#b89050', 0.6).box(x, 0, -0.5, 0.06, 3.5, 0.06, 'd');
    K.pool(c.g, 0, 1.8, w, 4, '#ffdca0', 0.2);
  }
  const cornice = (c, y, w, out = 0.35, col = '#e0d0b0') => c.m.set(col, 0.2).box(0, y, out / 2 - 0.05, w + 0.1, 0.32, out + 0.1, '');

  function front(c, i) {
    const w = c.w,
      j = i + c.shift,
      type = DECK[j % DECK.length],
      style = j % 3,
      name = board(next(NAMES[type]), j),
      h = 18 + c.r() * 9;
    ground(c, w, type);
    if (style === 0) {
      // stone, rows of arched windows between pilasters
      const wall = STONE[j % 4];
      K.body(c, 0, 3.95, w, h, c.D, { wall, style: 3, seed: c.r(), bright: 0.7, fh: 3.6, roof: '#2c2832' }, -0.04);
      K.plate(c, name, 0, 4.2, 0.2, 1.05, { max: w - 1.6 });
      K.panel(c.m, arched, -w / 2 + 0.6, 5.7, w / 2 - 0.6, 8.9, 0.02, 0.68);
      cornice(c, 5.35, w, 0.3);
      cornice(c, 9.2, w, 0.4);
      cornice(c, h - 0.2, w, 0.7);
      for (let x = -w / 2 + 0.25; x <= w / 2; x += (w - 0.5) / 3) {
        c.m.set(wall, 0.26).box(x, 9.5, 0.14, 0.42, h - 9.7, 0.3, 'd');
        c.m.set(GOLD, 2.2).box(x, 9.5, 0.33, 0.07, h - 9.7, 0.05, 'd');
      }
      K.rooftop(c, 0, h, w, c.D, c.r, false);
    } else if (style === 1) {
      // dark glass with thin lines of light and one tall pane
      K.body(c, 0, 3.95, w, h + 3, c.D, { wall: '#1c2234', style: 2, seed: c.r(), bright: 0.6, fh: 3.4 }, -0.04);
      K.plate(c, name, 0, 4.25, 0.18, 1.0, { max: w - 1.4 });
      for (let y = 7.4; y < h + 3; y += 3.4) c.m.set(WHITE, 1.7).box(0, y, 0.05, w - 0.2, 0.06, 0.06, 'd');
      for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) c.m.set(GOLD, 2.4).box(x, 4, 0.07, 0.09, h - 1, 0.09, 'd');
      K.blade(c, tall(pick(c.r, TALL), j), (j % 2 ? 1 : -1) * (w / 2 - 0.7), 6, Math.min(14, h - 7), { col: GOLD, e: 1.0, halo: 0.14 });
    } else {
      // a pale front behind vertical fins, with its name up high
      K.body(c, 0, 3.95, w, h, c.D, { wall: '#d8ccb8', style: 1, seed: c.r(), bright: 0.85, fh: 3.5 }, -0.04);
      K.plate(c, name, 0, 4.2, 0.45, 0.95, { max: w - 1.6 });
      for (let x = -w / 2 + 0.3; x < w / 2; x += 0.95) c.m.set('#f4ead8', 0.3).box(x, 5.6, 0.2, 0.14, h - 7.6, 0.4, 'd');
      c.m.set('#14100c', 0.05).box(0, h - 1.85, 0.3, w - 0.3, 1.8, 0.3, '');
      K.plate(c, board(pick(c.r, TALL), 0), 0, h - 1.7, 0.47, 1.5, { max: w - 0.6, box: null });
      cornice(c, 5.3, w, 0.45, '#f4ead8');
      K.halo(c.g, 0, 5.8, 0.5, w + 1, 2.4, '#ffd890', 0.16);
      K.rooftop(c, 0, h, w, c.D, c.r, false);
    }
    c.d.set(GOLD, 1).box(0, h + 0.75, 0.0, w - 0.2, 0.08, 0.08, 'd');
  }

  function corner(c, k) {
    const S = c.w;
    if (c.clock) return clockCorner(c);
    const v = k % 3,
      h = [23, 27, 20][v],
      wall = STONE[(k + v) % 4],
      walls = K.prism(c, S, 5, 3.95, h, { wall: v === 1 ? '#202638' : wall, style: v === 1 ? 2 : 3, seed: c.r(), bright: 0.75, fh: 3.5 });
    walls.forEach((f, q) =>
      K.onWall(c, f, w => {
        ground(c, w, DECK[(k + q * 2) % DECK.length]);
        cornice(c, 5.4, w, 0.35);
        cornice(c, h - 0.3, w, 0.6);
        if (q === 1) {
          K.plate(c, board(STORES[k % 3], k), 0, 4.15, 0.22, 1.15, { max: w - 0.3 });
          if (v === 2) K.plate(c, board(TALL[k % TALL.length], 1), 0, h - 4.6, 0.3, 2.8, { max: w - 0.6 });
          K.plate(c, tall(TALL[(k + 3) % TALL.length], k), 0, 6.3, 0.35, v === 2 ? h - 11.6 : h - 8.2, { max: w - 1.6 });
          for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) c.m.set(GOLD, 2.6).box(x, 5.7, 0.1, 0.14, h - 6, 0.1, 'd');
          K.halo(c.g, 0, (h + 6) / 2, 0.55, w + 4, h - 3, '#ffd890', 0.1);
        } else {
          K.plate(c, board(next(NAMES[DECK[(k + q * 2) % DECK.length]]), k + q), 0, 4.2, 0.2, 1, { max: w - 1.4 });
          K.panel(c.m, arched, -w / 2 + 0.3, 5.9, w / 2 - 0.3, 8.9, 0.04, 0.68);
          cornice(c, 9.2, w, 0.4);
          for (let i = 0; i <= 3; i++) {
            const x = -w / 2 + 0.25 + (i * (w - 0.5)) / 3;
            c.m.set(v === 1 ? '#e8d8b0' : wall, 0.28).box(x, 9.5, 0.14, 0.36, h - 9.9, 0.3, 'd');
            c.m.set(GOLD, 2).box(x, 9.5, 0.32, 0.06, h - 9.9, 0.05, 'd');
          }
        }
        c.m.set(WHITE, 2.4).box(0, h + 0.62, 0.06, w, 0.09, 0.09, 'd');
      }),
    );
    const cx = -3.8;
    if (v === 0) {
      for (let i = 0; i < 3; i++) c.m.set(wall, 0.2).cyl(cx, h + i * 1.1, cx, 3 - i * 0.8, 3 - i * 0.8, 1.1, 10);
      c.m.set(GOLD, 3).cyl(cx, h + 3.3, cx, 0.5, 0.05, 2.4, 8);
    } else if (v === 2) {
      c.m
        .set('#5a9a88', 0.22, 0.4)
        .cyl(cx, h, cx, 3.2, 1.8, 2.2, 8)
        .cyl(cx, h + 2.2, cx, 1.8, 0.2, 1.4, 8);
      c.m.set(GOLD, 2.6).box(cx, h + 3.6, cx, 0.12, 1.6, 0.12);
    }
    c.lamp(-0.4, 4.4, 1.6, { color: '#ffe4b0', reach: 19, power: 1.3 });
  }

  /** the clock tower on the corner of the main junction */
  function clockCorner(c) {
    const S = c.w,
      h = 17,
      walls = K.prism(c, S, 6.4, 3.95, h, { wall: '#d8c8a8', style: 3, seed: 0.31, bright: 0.85, fh: 3.5 });
    walls.forEach((f, q) =>
      K.onWall(c, f, w => {
        ground(c, w, q === 1 ? 'clocks' : q ? 'jewels' : 'fashion');
        cornice(c, 5.4, w, 0.45);
        K.panel(c.m, arched, -w / 2 + 0.25, 6, w / 2 - 0.25, 9.2, 0.04, 0.75);
        cornice(c, 9.6, w, 0.45);
        cornice(c, h - 0.4, w, 0.9);
        K.plate(c, board(q === 1 ? '金星時計店' : '金星の時計と宝飾', 0), 0, 4.15, 0.24, 1.2, { max: w - 0.5 });
        for (let i = 0; i <= 4; i++) {
          const x = -w / 2 + 0.22 + (i * (w - 0.44)) / 4;
          c.m.set('#e8dcc0', 0.34).box(x, 10, 0.14, 0.34, h - 10.6, 0.3, 'd');
        }
        c.m.set(GOLD, 3).box(0, h + 0.62, 0.08, w, 0.1, 0.1, 'd');
      }),
    );
    // the tower stands just behind the cut corner and faces down both roads
    const t = -4.6;
    c.m.set('#e0d0ac', 0.22).box(t, h, t, 6.4, 7.4, 6.4, 'd');
    for (const ry of [0, Q, Math.PI, -Q])
      K.sub(c, t, h, t, ry, () => {
        K.panel(c.m, face, -2.6, 1.3, 2.6, 6.5, 3.24, 1.2);
        K.tubes(c.m, -2.8, 1.1, 2.8, 6.7, 3.24, GOLD, 2.6, 0.13);
        c.m.set('#c8b088', 0.3).box(0, 7.1, 3.25, 7, 0.45, 0.5, '').box(0, 0.3, 3.25, 7, 0.45, 0.5, '');
        for (const x of [-3, 3]) c.m.set(GOLD, 2).box(x, 0.7, 3.24, 0.12, 6.4, 0.08, 'd');
        K.halo(c.g, 0, 3.9, 3.5, 11, 11, '#ffd890', 0.16);
      });
    c.m.set('#d8c8a0', 0.3).cyl(t, h + 7.4, t, 2.9, 2.9, 2.2, 8);
    c.m.set('#ffe8b0', 2.2).cyl(t, h + 7.8, t, 2.94, 2.94, 1.2, 8, false);
    c.m
      .set('#5a9a88', 0.3, 0.4)
      .cyl(t, h + 9.6, t, 3.3, 1.6, 2.4, 8)
      .cyl(t, h + 12, t, 1.6, 0.15, 2, 8);
    c.m
      .set(GOLD, 4)
      .box(t, h + 14, t, 0.16, 2.6, 0.16)
      .box(t, h + 15.6, t, 0.5, 0.5, 0.5);
    c.lamp(-0.2, 4.6, 2, { color: '#ffe4b0', reach: 24, power: 1.8 });
    c.lamp(t + 4, h + 1, t + 9, { color: '#ffdc98', reach: 18, power: 1.6 });
  }

  function end(c, k) {
    const w = c.w,
      h = 27;
    for (const s of [-1, 0, 1]) K.sub(c, (s * w) / 3, 0, 0, 0, () => ground(c, w / 3, DECK[(k * 2 + s + 6) % DECK.length]));
    K.body(c, 0, 3.95, w, h - 4, c.D, { wall: '#c8b498', style: 3, seed: c.r(), bright: 0.75, fh: 3.6 }, -0.04);
    K.plate(c, board(['汐路真珠 銀座本店', '白鳳百貨店', '香水 花の露', '松風屋百貨店'][k % 4], 0), 0, 4.2, 0.3, 1.9, { max: w - 2 });
    cornice(c, 6.5, w, 0.6);
    // the great arch of light round the emblem
    c.m.set('#2a2018', 0.08).box(0, 8, 0.1, 15.4, 15.4, 0.3, '');
    K.panel(c.m, E[k % 4], -7, 8.6, 7, 22.6, 0.27, 1.2);
    K.stroke(c.m, [[-7.7, 7], [-7.7, 20], ...K.arc(0, 20, 7.7, Math.PI, 0, 14, 7.4), [7.7, 7]], 0.45, GOLD, 2.3, 0.26); // prettier-ignore
    K.stroke(c.m, [[-8.5, 7], [-8.5, 20], ...K.arc(0, 20, 8.5, Math.PI, 0, 14, 8.3), [8.5, 7]], 0.35, WHITE, 1.7, 0.12); // prettier-ignore
    for (const s of [-1, 1]) {
      K.plate(c, tall(['宝飾と真珠', '百貨店', '香水', '呉服'][k % 4], 0), s * 10.6, 8, 0.45, 15, { max: 2.4 });
      for (const x of [9, 12.2]) c.m.set(GOLD, 2.6).box(s * x, 6.8, 0.2, 0.16, h - 8, 0.12, 'd');
      c.m.set('#e8dcc0', 0.25).box(s * 8, h, -2, 4, 3.4, 4, 'd');
      c.m.set(GOLD, 3).cyl(s * 8, h + 3.4, -2, 0.9, 0.05, 3, 8);
    }
    cornice(c, h - 0.1, w, 0.9);
    c.m.set(WHITE, 3).box(0, h + 0.75, 0.35, w, 0.14, 0.14, 'd');
    K.halo(c.g, 0, 16, 0.7, 26, 24, '#ffd890', 0.17);
    c.lamp(0, 9, 5, { color: '#ffe4b0', reach: 30, power: 2 });
  }

  return {
    front,
    corner,
    end,
    width: [10, 16],
    depth: 12,
    size: 15,
    mid: { walls: ['#a89888', '#8a8494', '#c0ac90', '#6a6a80'], h: [19, 30], style: 3, bright: 0.65 },
    alley: { lantern: '#ffdca0', word: tall('画廊', 1) },
  };
}
