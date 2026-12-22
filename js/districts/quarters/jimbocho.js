// Jimbocho: low, warm and wooden. Second-hand bookshops, jazz cafes, coffee and instrument shops.
import { pick } from '../../kit.js';
import * as K from './common.js';

const { px, disc, poly, T, TC, goods, figure, Q } = K;
const SPINES = ['#8a2a20', '#b8863a', '#2e5a48', '#e0cc9a', '#3a4a70', '#6a2a3a', '#c8603a', '#d8b878', '#4a3020'];

function shelves(g, r, x, y, w, rows, step = 14) {
  for (let i = 0; i < rows; i++) {
    const b = y + i * step;
    px(g, '#3a2012', x, b - step + 1, w, step - 1);
    goods(g, r, x + 1, b, w - 2, SPINES, [step - 6, step - 2], 3);
    px(g, '#c89050', x, b, w, 2);
  }
}
const lampShade = (g, x, y) => {
  px(g, '#2a1a10', x, 0, 1, y);
  poly(g, '#2e5a40', [
    [x - 7, y + 6],
    [x - 3, y],
    [x + 4, y],
    [x + 8, y + 6],
  ]);
  px(g, '#fff0b8', x - 5, y + 6, 11, 2);
};
const TILES = {
  books(g, w, h, r) {
    px(g, '#d89a52', 0, 0, w, h);
    shelves(g, r, 0, 22, w, 5);
    px(g, '#e8b468', 92, 14, 56, 76);
    shelves(g, r, 96, 34, 48, 3, 13);
    figure(g, 118, 86, '#241410', 1.15);
    px(g, '#6a3a1c', 96, 66, 48, 24);
    for (let i = 0; i < 14; i++) px(g, pick(r, SPINES), 98 + r() * 36, 56 + i * 0.8, 12, 3);
    lampShade(g, 66, 10);
    lampShade(g, 178, 10);
    px(g, '#8a5a2c', 30, 20, 2, 68);
    px(g, '#8a5a2c', 44, 20, 2, 68);
    for (let y = 26; y < 88; y += 9) px(g, '#c89050', 30, y, 16, 2);
  },
  maps(g, w, h, r) {
    K.bands(g, w, h, ['#c89058', '#e0b070', '#b87c48']);
    for (let i = 0; i < 9; i++) {
      const x = 8 + (i % 5) * 46 + (i > 4 ? 20 : 0),
        y = i > 4 ? 44 : 8,
        u = 30 + r() * 8;
      px(g, '#4a2a16', x, y, u, 30);
      px(g, '#f0e2bc', x + 2, y + 2, u - 4, 26);
      for (let k = 0; k < 7; k++)
        disc(g, pick(r, ['#7a9a70', '#c86a4a', '#6a8aa8']), x + 6 + r() * (u - 12), y + 6 + r() * 18, 1 + r() * 4);
    }
    px(g, '#5a3018', 0, 74, w, 16);
    for (let x = 6; x < w; x += 26) px(g, '#e8d4a0', x, 68, 18, 6);
    disc(g, '#5a8ab0', 214, 62, 9);
    px(g, '#3a2010', 213, 71, 3, 5);
  },
  jazz(g, w, h, r) {
    K.bands(g, w, h, ['#2a1428', '#4a2036', '#7a3430']);
    for (let x = 8; x < 108; x += 17)
      for (let y = 6; y < 40; y += 17) {
        px(g, pick(r, SPINES), x, y, 15, 15);
        disc(g, '#120a10', x + 7, y + 7, 5);
        px(g, '#f0c060', x + 7, y + 7);
      }
    px(g, '#e0903c', 6, 54, 108, 5);
    px(g, '#5a2a18', 6, 59, 108, 31);
    for (const x of [30, 64, 96]) figure(g, x, 80, '#180a10');
    poly(g, '#0c0608', [
      [128, 60],
      [168, 40],
      [200, 40],
      [208, 60],
    ]);
    px(g, '#0c0608', 130, 60, 78, 14);
    for (let x = 134; x < 204; x += 4) px(g, '#f0e8d0', x, 64, 3, 4);
    px(g, '#0c0608', 136, 74, 4, 16);
    px(g, '#0c0608', 200, 74, 4, 16);
    figure(g, 158, 90, '#1c0c14', 1.1);
    disc(g, '#ffd880', 185, 12, 7, 4);
    g.globalAlpha = 0.18;
    poly(g, '#ffe0a0', [
      [180, 14],
      [190, 14],
      [228, 88],
      [142, 88],
    ]);
    g.globalAlpha = 1;
    // the stair down to the basement floor
    px(g, '#f0b860', 210, 22, 28, 68);
    for (let i = 0; i < 7; i++) px(g, i % 2 ? '#8a4a24' : '#6a3418', 210 + i * 3, 44 + i * 7, 28 - i * 3, 7);
    px(g, '#2a140c', 210, 40, 3, 6);
    for (let i = 0; i < 26; i += 2) px(g, '#2a140c', 210 + i, 40 + i * 1.6, 3, 4);
  },
  coffee(g, w, h, r) {
    px(g, '#e8b870', 0, 0, w, h);
    for (let x = 0; x < w; x += 12) px(g, '#d8a460', x, 0, 2, 50);
    px(g, '#6a3a1c', 0, 30, w, 3);
    goods(g, r, 6, 30, 100, ['#f4ead0', '#c85a3a', '#3a5a6a'], [7, 9], 7);
    goods(g, r, 134, 30, 100, ['#6a3a20', '#d8c090', '#2e5a48'], [12, 15], 8);
    for (const x of [28, 52, 76]) {
      disc(g, '#f8e0b0', x, 46, 6);
      disc(g, '#8a3a18', x, 48, 4, 3);
      px(g, '#d0d8d8', x - 1, 50, 2, 8);
      disc(g, '#e8f0f0', x, 62, 5);
      px(g, '#4a2010', x - 6, 66, 12, 3);
    }
    px(g, '#8a4a24', 0, 69, w, 4);
    px(g, '#5a2c16', 0, 73, w, 17);
    figure(g, 120, 72, '#2a160c', 1.1);
    for (const x of [176, 206]) {
      disc(g, '#b89468', x, 76, 14, 13);
      px(g, '#8a6a44', x - 8, 62, 16, 5);
      TC(g, '珈琲', x, 70, '#5a2c16', 11);
    }
  },
  music(g, w, h, r) {
    K.bands(g, w, h, ['#e8b060', '#d89048', '#a85c30']);
    for (let i = 0; i < 5; i++) {
      const x = 22 + i * 28,
        c = pick(r, ['#8a2418', '#2a1a14', '#c87a28', '#2e4a70']);
      px(g, '#3a1c0c', x - 1, 8, 3, 34);
      px(g, '#e8d8b0', x - 3, 4, 7, 8);
      disc(g, c, x, 48, 9, 9);
      disc(g, c, x, 66, 12, 13);
      disc(g, '#f0c880', x, 58, 3);
    }
    for (const x of [176, 212]) {
      px(g, '#ffd860', x, 14, 6, 46);
      disc(g, '#ffd860', x - 6, 60, 11, 10);
      disc(g, '#a86818', x - 9, 56, 5);
      px(g, '#ffd860', x - 16, 42, 8, 14);
      for (let y = 20; y < 56; y += 6) px(g, '#fff0a0', x - 2, y, 4, 2);
    }
    px(g, '#4a2412', 0, 80, w, 10);
  },
  pens(g, w, h, r) {
    px(g, '#d0a466', 0, 0, w, h);
    for (let x = 4; x < w - 20; x += 40) {
      px(g, '#4a2a16', x, 8, 34, 46);
      px(g, '#f4e8c8', x + 2, 10, 30, 42);
      for (let k = 0; k < 6; k++) {
        const c = pick(r, ['#141418', '#8a2418', '#1c3a6a', '#2e5a40']);
        px(g, c, x + 5 + k * 4.5, 14 + (k % 2) * 3, 3, 30);
        px(g, '#e8c050', x + 5 + k * 4.5, 24, 3, 2);
      }
    }
    px(g, '#6a3818', 0, 60, w, 30);
    for (let x = 8; x < w; x += 24) {
      px(g, '#8a5028', x, 66, 18, 8);
      px(g, '#e8c050', x + 7, 69, 4, 2);
    }
  },
};
const NAMES = {
  books: ['古書 月舟堂', '青柳書房', '夕凪文庫', '古本の森', '古書 風見鶏', '白帆堂書店', '洋書 北斗社', '美術書 翠雲堂'],
  maps: ['古地図 浜風堂', '版画の汐見', '地図と版画'],
  jazz: ['ジャズ喫茶 藍', 'ジャズ喫茶 青猫', '喫茶 琥珀'],
  coffee: ['珈琲 灯台', '自家焙煎 栗の木', '喫茶 ひだまり'],
  music: ['三日月楽器', '弦と管 宮内', 'レコード 黒猫堂'],
  pens: ['万年筆 松葉屋', '文具の一葉堂'],
};
const DECK = ['books', 'jazz', 'books', 'coffee', 'maps', 'books', 'music', 'books', 'pens'];
const TALL = ['古書', '珈琲', '書房', '楽譜', '喫茶', '古本', 'ジャズ', 'レコード', '楽器', '万年筆', '絶版本'];

export function jimbocho(atlas, r) {
  const tiles = {},
    next = K.cycler();
  for (const [k, f] of Object.entries(TILES)) tiles[k] = K.shopTile(atlas, (g, w, h) => f(g, w, h, r));
  const spines = atlas.draw(96, 40, (g, w) => {
    px(g, '#2a160c', 0, 0, w, 40);
    shelves(g, r, 0, 18, w, 2, 18);
    shelves(g, r, 0, 38, w, 1, 18);
  });
  const shoji = atlas.draw(160, 46, (g, w, h) => {
    px(g, '#2a1a14', 0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 3 + i * 39,
        lit = i !== 2;
      px(g, lit ? '#f4c880' : '#4a4258', x, 3, 37, h - 6);
      if (lit) px(g, '#ffe0a0', x + 6, 8, 25, h - 16);
      for (let u = x; u < x + 37; u += 9) px(g, '#5a3420', u, 3, 1, h - 6);
      for (let v = 3; v < h - 3; v += 10) px(g, '#5a3420', x, v, 37, 1);
    }
  });
  const arched = atlas.draw(150, 56, (g, w, h) => {
    px(g, '#3e6a62', 0, 0, w, h);
    for (let y = 2; y < h; y += 5) px(g, '#355a54', 0, y, w, 1);
    for (let i = 0; i < 3; i++) {
      const x = 27 + i * 48;
      disc(g, '#c8d8b8', x, 20, 16);
      px(g, '#c8d8b8', x - 16, 20, 32, 32);
      disc(g, i === 1 ? '#ffd890' : '#e8a858', x, 20, 13);
      px(g, i === 1 ? '#ffd890' : '#e8a858', x - 13, 20, 26, 29);
      px(g, '#3e4a40', x - 1, 7, 2, 42);
      px(g, '#3e4a40', x - 13, 27, 26, 2);
    }
  });
  const board = t =>
    atlas.sign(
      t,
      K.inkOf(t, [
        { fg: '#ffe0a0', bg: '#3a2014', frame: '#a87840', size: 24, pad: 8 },
        { fg: '#f8f0d8', bg: '#1e3a30', frame: '#d0b060', size: 24, pad: 8 },
        { fg: '#3a1c10', bg: '#e8d0a0', frame: '#6a3a20', size: 24, pad: 8 },
      ]),
    );
  const tall = (t, i = 0) =>
    atlas.sign(t, {
      vertical: true,
      size: 20,
      pad: 6,
      ...K.inkOf(t, [
        { fg: '#fff0c8', bg: '#8a2c1c', frame: '#ffd070' },
        { fg: '#2a1408', bg: '#f4d890', frame: '#a86a28' },
        { fg: '#ffe8b0', bg: '#1c4034', frame: '#e0b860' },
      ]),
    });
  // emblems that close the long views
  const emblem = fn => {
    let done;
    return () => (done ||= atlas.draw(160, 160, fn)); // painted only if a road ends here
  };
  const E = [
    emblem(g => {
      // an open book under a lamp
      px(g, '#2a1610', 0, 0, 160, 160);
      disc(g, '#5a2c18', 80, 84, 74);
      disc(g, '#8a4a20', 80, 84, 62);
      poly(g, '#7a2418', [
        [12, 58],
        [80, 76],
        [148, 58],
        [148, 130],
        [80, 148],
        [12, 130],
      ]);
      for (const s of [-1, 1]) {
        poly(g, '#fff0c8', [
          [80, 68],
          [80 + s * 62, 46],
          [80 + s * 62, 120],
          [80, 140],
        ]);
        for (let i = 0; i < 7; i++) poly(g, '#8a6a48', [[80 + s * 9, 82 + i * 8], [80 + s * 53, 66 + i * 8], [80 + s * 53, 68 + i * 8], [80 + s * 9, 84 + i * 8]]); // prettier-ignore
      }
      px(g, '#c87838', 78, 68, 4, 72);
      TC(g, '本の館', 80, 8, '#ffe0a0', 32);
    }),
    emblem(g => {
      // a record and a tenor saxophone
      px(g, '#141028', 0, 0, 160, 160);
      disc(g, '#e8a040', 66, 76, 62);
      disc(g, '#100a14', 66, 76, 58);
      for (const q of [48, 38, 30]) {
        disc(g, '#3a2c48', 66, 76, q);
        disc(g, '#100a14', 66, 76, q - 2);
      }
      disc(g, '#d85a3a', 66, 76, 20);
      disc(g, '#fff0c0', 66, 76, 3);
      px(g, '#ffd860', 122, 22, 11, 100);
      disc(g, '#ffd860', 108, 122, 25, 21);
      disc(g, '#141028', 106, 115, 14, 10);
      disc(g, '#ffd860', 88, 104, 14, 9);
      disc(g, '#8a5418', 88, 104, 9, 5);
      poly(g, '#ffd860', [
        [122, 24],
        [106, 12],
        [110, 7],
        [133, 22],
      ]);
      for (let y = 42; y < 108; y += 13) disc(g, '#fff4b0', 127, y, 4);
      TC(g, 'ミッドナイト', 80, 143, '#ffd890', 16);
    }),
    emblem(g => {
      // a great cup of coffee
      px(g, '#3a1c14', 0, 0, 160, 160);
      disc(g, '#6a3420', 80, 82, 72);
      disc(g, '#f4e8d0', 122, 92, 22);
      disc(g, '#6a3420', 122, 92, 12);
      poly(g, '#f4e8d0', [
        [34, 70],
        [126, 70],
        [110, 126],
        [50, 126],
      ]);
      disc(g, '#f4e8d0', 80, 70, 46, 11);
      disc(g, '#7a3a18', 80, 71, 40, 8);
      disc(g, '#e8d8b8', 80, 130, 58, 8);
      for (const x of [58, 80, 102]) for (let y = 16; y < 58; y += 2) px(g, '#fff4e0', x + Math.sin(y / 7) * 7, y, 5, 3);
      TC(g, '自家焙煎', 80, 139, '#ffd890', 18);
    }),
    emblem(g => {
      // the moon over the rooftops
      px(g, '#1a1840', 0, 0, 160, 160);
      for (let i = 0; i < 40; i++) px(g, '#c8d0ff', (i * 67) % 158, (i * 41) % 96, 2, 2);
      disc(g, '#f8d880', 80, 68, 52);
      disc(g, '#1a1840', 102, 56, 44);
      disc(g, '#f8d880', 58, 96, 4);
      figure(g, 66, 112, '#3a2018', 1.1);
      px(g, '#f4ecd0', 56, 88, 18, 12);
      poly(g, '#8a3a24', [
        [0, 130],
        [50, 112],
        [110, 128],
        [160, 108],
        [160, 160],
        [0, 160],
      ]);
      TC(g, '月舟書店', 80, 134, '#ffe8b0', 24);
    }),
  ];

  const WALL = ['#8a5a3c', '#6a4634', '#9a7050', '#7a4a38', '#a08058'];
  const carts = (c, w) => {
    for (const x of [-w * 0.27, w * 0.27]) {
      const u = Math.min(2.2, w * 0.34);
      c.d.set('#5a3820', 0.15).box(x, 0, -0.55, u + 0.1, 0.35, 0.5);
      K.panel(c.d, spines, x - u / 2, 0.35, x + u / 2, 1.2, -0.32, 0.9);
      c.d.set('#7a5030', 0.2).box(x, 1.2, -0.45, u + 0.1, 0.07, 0.34);
    }
  };

  /** ground floor shared by shop fronts and corner walls */
  function ground(c, w, type) {
    K.recess(c, w - 0.4, 2.85, 1.15, tiles[type], { wall: '#6a4028', ceil: '#d0a060' });
    K.posts(c, w, 3.15, '#4a2c1c');
    c.m.set('#3a2216', 0.1).box(0, 2.85, -0.14, w, 0.3, 0.28, '');
    if (type === 'books') carts(c, w);
    if (type === 'jazz' || type === 'coffee') {
      c.d.set('#2a1a10', 0.1).box(w * 0.34, 0, -0.4, 0.6, 0.9, 0.08);
      K.lantern(c.m, -w * 0.38, 2.15, -0.25, 0.22, 0.6, '#ffc060', 1.2);
    }
    K.pool(c.g, 0, 1.4, w, 3.2, '#ffa850', 0.16);
  }

  function front(c, i) {
    const w = c.w,
      type = DECK[(i + c.shift) % DECK.length],
      style = (i + c.shift) % 3,
      wall = WALL[(i * 3 + c.shift) % WALL.length],
      name = next(NAMES[type]),
      h = style === 0 ? 7 + c.r() * 1.2 : style === 1 ? 7.8 + c.r() : 9.6 + c.r() * 2;
    ground(c, w, type);
    K.body(c, 0, 3.15, w, h, c.D, { wall, style: style === 2 ? 3 : 0, seed: c.r(), bright: 0.75, fh: 3.1, roof: '#232030' }, -0.02);
    if (style === 0) {
      // timber house under tiled eaves
      K.eave(c, 0, 3.05, w, 1.15, 0.55);
      K.plate(c, board(name, i), 0, 3.72, 0.16, 0.86, { max: w * 0.82 });
      K.panel(c.m, shoji, -w * 0.44, 4.85, w * 0.44, 6.45, 0.04, 0.85);
      c.d
        .set('#3a2216', 0.1)
        .box(0, 4.75, 0.3, w * 0.9, 0.1, 0.55, '')
        .box(0, 5.35, 0.55, w * 0.9, 0.08, 0.06, '');
      for (let x = -w * 0.43; x <= w * 0.44; x += 0.7) c.d.box(x, 4.8, 0.55, 0.05, 0.6, 0.05, 'lrtd');
      K.eave(c, 0, h - 0.25, w + 0.1, 1.0, 1.0, '#343c58');
      c.m.set('#262c42', 0.05).quad([-w / 2, h + 0.75, -0.05], [w / 2, h + 0.75, -0.05], [w / 2, h + 1.9, -c.D / 2], [-w / 2, h + 1.9, -c.D / 2]); // prettier-ignore
    } else if (style === 1) {
      // copper-clad shopfront with a shaped parapet
      c.m.set('#4a7a70', 0.16).box(0, 3.15, 0.06, w, h - 3.15, 0.14, 'fd');
      K.plate(c, board(name, i + 1), 0, 3.4, 0.24, 0.95, { max: w * 0.86 });
      K.panel(c.m, arched, -w * 0.42, 4.7, w * 0.42, 6.9, 0.16, 0.95);
      for (const x of [-w / 2 + 0.18, w / 2 - 0.18]) c.m.set('#76a898', 0.18).box(x, 3.15, 0.16, 0.3, h - 3.15, 0.1, 'd');
      c.m.set('#8ab8a4', 0.22).box(0, h - 0.5, 0.2, w + 0.1, 0.26, 0.45, '');
      c.m
        .set('#4a7a70', 0.16)
        .box(0, h - 0.24, 0.02, w * 0.6, 0.8, 0.2, 'd')
        .box(0, h + 0.56, 0.02, w * 0.28, 0.45, 0.2, 'd');
      c.m.set('#ffd890', 2).cyl(0, h + 0.1, 0.16, 0.22, 0.22, 0.1, 8);
    } else {
      // brick cafe: awning, stone sills, one tall sign
      K.awning(c, 0, 3.55, w - 0.3, 1.2, 0.55, i % 2 ? ['#8a2a20', '#e8d4a8'] : ['#1e4a3a', '#e8d4a8']);
      K.plate(c, board(name, i + 2), 0, 3.72, 0.16, 0.78, { max: w * 0.8 });
      for (let y = 6.2; y < h - 1; y += 3.1) c.m.set('#d8c098', 0.14).box(0, y - 0.55, 0.12, w, 0.18, 0.25, '');
      c.m.set('#c8a880', 0.12).box(0, h - 0.1, 0.12, w + 0.1, 0.3, 0.35, '');
      K.rooftop(c, 0, h, w, c.D, c.r, false);
    }
    if ((i + c.shift) % 2) K.blade(c, tall(pick(c.r, TALL), i), ((i % 4 < 2 ? -1 : 1) * w) / 2.5, 3.7, 3, { col: '#ffb050', z: 0.3 });
    c.d.set('#4a3a2c', 0.08).box(-w / 2 + 0.06, 3.15, 0.08, 0.09, h - 3.4, 0.09, 'd');
  }

  function corner(c, k) {
    const S = c.w,
      v = k % 3,
      h = [10.4, 13.6, 11.6][v],
      wall = ['#8a5a3c', '#a87858', '#5a6a58'][v],
      walls = K.prism(c, S, 4.2, 3.2, h, { wall, style: 0, seed: c.r(), bright: 0.9, fh: 3.1, roof: '#22202c', lip: 0.35 });
    const names = [next(NAMES.books), next(NAMES.jazz), next(NAMES.coffee)];
    walls.forEach((f, q) =>
      K.onWall(c, f, w => {
        ground(c, w, q === 1 ? ['books', 'jazz', 'coffee'][v] : DECK[(k + q) % DECK.length]);
        K.eave(c, 0, 3.05, w + (q === 1 ? 0.5 : 0), q === 1 ? 1.45 : 1.15, 0.6);
        if (q === 1) {
          K.plate(c, board(names[v], k), 0, 3.78, 0.2, 1.15, { max: w - 0.4 });
          K.lantern(c.m, -w / 2 + 0.3, 2.3, 0.5, 0.3, 0.8, '#ff6a30');
          K.lantern(c.m, w / 2 - 0.3, 2.3, 0.5, 0.3, 0.8, '#ff6a30');
          if (v !== 2) K.panel(c.m, shoji, -w * 0.45, 5.2, w * 0.45, 7.1, 0.06, 0.95);
          else K.panel(c.m, arched, -w * 0.45, 5, w * 0.45, 7.4, 0.06, 1);
        } else {
          K.plate(c, board(names[(v + q + 1) % 3], k + q), 0, 3.75, 0.16, 0.85, { max: w * 0.8 });
          K.panel(c.m, shoji, -w * 0.42, 5.3, w * 0.42, 7, 0.04, 0.8);
          K.blade(c, tall(TALL[(k + q * 3) % TALL.length], k + q), (q ? 1 : -1) * (w / 2 - 0.5), 3.9, 3.6, { col: '#ffb050', z: 0.3 });
        }
        for (let y = 7.6; y < h - 2; y += 3.1) K.eave(c, 0, y, w, 0.7, 0.35);
        K.eave(c, 0, h - 0.1, w, 1.1, 0.9, '#343c58');
      }),
    );
    const cx = -S * 0.46;
    if (v === 0) {
      // lantern turret
      c.m.set('#6a4230', 0.15).box(cx, h, cx, 3.4, 2.4, 3.4, 'd');
      for (const ry of [0, Q]) K.sub(c, cx, h, cx, ry, () => K.panel(c.m, shoji, -1.5, 0.4, 1.5, 2, 1.72, 1.1));
      c.m.set('#343c58', 0.1).cyl(cx, h + 2.4, cx, 3.2, 0.2, 2, 4);
      c.m.set('#ffd070', 3).cyl(cx, h + 4.4, cx, 0.25, 0.25, 0.5, 6);
    } else if (v === 1) {
      // copper dome
      c.m.set('#d8c098', 0.2).cyl(cx, h, cx, 3, 3, 1.6, 10);
      c.m.set('#ffd890', 1.6).cyl(cx, h + 0.4, cx, 3.04, 3.04, 0.6, 10, false);
      for (let i = 0; i < 4; i++)
        c.m.set('#5a9a88', 0.2, 0.4).cyl(cx, h + 1.6 + i * 0.75, cx, 3.1 * Math.cos(i * 0.38), 3.1 * Math.cos((i + 1) * 0.38), 0.75, 10);
      c.m.set('#e8c050', 1.2).box(cx, h + 4.6, cx, 0.14, 1.4, 0.14);
    } else {
      // roof sign: a cup, in tube
      K.sub(c, -3.4, h + 0.4, -3.4, Q / 2, () => {
        c.m.set('#1a1420', 0.05).box(0, 0, -0.1, 4.2, 3.4, 0.15, '');
        K.stroke(c.m, [[-1.3, 1.9], [-0.9, 0.5], [0.7, 0.5], [1.1, 1.9], [-1.3, 1.9]], 0.05, '#ffc060'); // prettier-ignore
        K.stroke(c.m, K.arc(1.15, 1.35, 0.45, -1.5, 1.5), 0.05, '#ffc060');
        K.stroke(c.m, [[-0.5, 2.2], [-0.2, 2.6], [-0.5, 3]], 0.05, '#fff0d0'); // prettier-ignore
        K.stroke(c.m, [[0.3, 2.2], [0.6, 2.6], [0.3, 3]], 0.05, '#fff0d0'); // prettier-ignore
        K.halo(c.g, 0, 1.7, 0.2, 7, 6, '#ffa040', 0.3);
      });
    }
    c.lamp(-1.2, 3.6, -1.2 + 2.6, { color: '#ffb060', reach: 17, power: 1.3 });
  }

  function end(c, k) {
    const w = c.w,
      h = [17, 15, 14, 16][k % 4];
    for (let x = -w * 0.33; x <= w * 0.34; x += w * 0.33)
      K.sub(c, x, 0, 0, 0, () => ground(c, w * 0.32, DECK[(Math.round(x) + k + 20) % DECK.length]));
    K.body(c, 0, 3.15, w, 7.4, c.D, { wall: '#7a5038', style: 3, seed: c.r(), bright: 0.9, fh: 2.8 }, -0.02);
    K.eave(c, 0, 3.05, w, 1.4, 0.7);
    K.eave(c, 0, 7.3, w, 1.3, 0.8, '#343c58');
    // the tall centre with its emblem, under a great gabled roof
    c.m.set('#4a2c1e', 0.12).box(0, 8.1, -2.2, 12.8, h - 8.1 + 1.4, 4, 'd');
    K.panel(c.m, E[k % 4](), -5.6, 8.6, 5.6, 19.8, -0.15, 1.25);
    K.tubes(c.m, -5.9, 8.4, 5.9, 20.1, -0.1, '#ffb050', 3, 0.16);
    for (const s of [-1, 1]) {
      c.m.set('#2c3452', 0.12, 0.3).bar([s * 8, 19.2, 0.4], [0, 24.4, 0.4], 0.55);
      c.m.set('#ffc868', 2.6).bar([s * 7.9, 18.75, 0.55], [0, 23.9, 0.55], 0.14);
      for (const y of [8.6, 12.6]) K.lantern(c.m, s * 7.4, y, 0.55, 0.65, 1.7, '#ff7030');
      K.blade(c, tall(['古書の町', '喫茶と本', '楽器横丁', '珈琲の香'][k % 4], k + (s > 0)), s * (w / 2 - 0.8), 8.4, 6, {
        col: '#ffb050',
        z: 0.4,
      });
      K.body(c, s * (w / 2 - 3), 7.4, 6, h - 3, 7, { wall: '#8a5a3c', style: 0, seed: c.r(), bright: 0.8 }, -0.6);
      K.eave(c, s * (w / 2 - 3), h - 3.4, 6.2, 1, 0.8);
    }
    c.m.set('#ffe0a0', 3).cyl(0, 24.2, 0.2, 0.45, 0.45, 0.9, 8);
    K.halo(c.g, 0, 14, 0.6, 22, 20, '#ff9838', 0.2);
    c.lamp(0, 9, 5, { color: '#ffae58', reach: 30, power: 2 });
  }

  return {
    front,
    corner,
    end,
    width: [6.6, 10.5],
    depth: 10,
    size: 13,
    mid: { walls: ['#6a4838', '#7a5a44', '#544050', '#806048'], h: [7, 13], style: 0, bright: 0.8 },
    alley: { lantern: '#ffb050', word: tall('喫茶', 0) },
  };
}
