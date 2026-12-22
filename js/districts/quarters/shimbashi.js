// Shimbashi: smoke and red lanterns. Grills under brick arches, office blocks with a few late windows.
import { pick } from '../../kit.js';
import * as K from './common.js';

const { px, disc, poly, T, TC, goods, figure, Q } = K;
const BOT = ['#e8a030', '#9a3a1c', '#3f7a48', '#f0d080', '#c85a2a', '#5a2a18', '#d8d0b0'];
const menus = (g, r, x, y, w, words) => {
  for (let i = 0; x + i * 15 + 12 <= w; i++) {
    const t = words[i % words.length];
    px(g, '#f4e6c4', x + i * 15, y, 12, t.length * 11 + 4);
    T(g, t, x + i * 15, y + 2, i % 3 ? '#3a1408' : '#b01c14', 11, true);
  }
};
const noren = (g, x, y, w, c, word) => {
  px(g, '#2a140c', x - 2, y - 3, w + 4, 3);
  for (let u = 0; u < w; u += 24) px(g, c, x + u, y, 22, 24);
  TC(g, word, x + w / 2, y + 4, '#fff0d0', 16);
};
const TILES = {
  yakitori(g, w, h, r) {
    K.bands(g, w, h, ['#c8682c', '#e89038', '#a84c20']);
    menus(g, r, 6, 4, w, ['ねぎま', 'つくね', 'かわ', 'レバー', 'ぼんじり', 'ハツ']);
    for (const x of [40, 122, 204]) figure(g, x, 72, '#2a100c', 1.1);
    px(g, '#3a1c10', 0, 62, w, 5);
    px(g, '#181014', 16, 67, 208, 9);
    for (let x = 20; x < 220; x += 5) {
      px(g, r() < 0.5 ? '#ff5a1c' : '#ffb040', x, 72, 3, 3);
      if (x % 10 === 0) px(g, '#7a3418', x, 63, 3, 9);
    }
    px(g, '#5a2a14', 0, 76, w, 14);
  },
  bar(g, w, h, r) {
    px(g, '#d89048', 0, 0, w, h);
    for (let y = 20; y <= 44; y += 24) {
      goods(g, r, 4, y, w - 8, BOT, [12, 18], 5);
      px(g, '#4a2412', 0, y, w, 3);
    }
    menus(g, r, 8, 48, 90, ['煮込み', 'お新香', '冷や奴']);
    px(g, '#8a4a20', 0, 72, w, 4);
    px(g, '#4a2010', 0, 76, w, 14);
    for (const x of [112, 148, 186, 220]) figure(g, x, 90, x % 3 ? '#1c0c0c' : '#2a1420');
  },
  oden(g, w, h, r) {
    K.bands(g, w, h, ['#b86028', '#e8a048', '#8a4018']);
    noren(g, 24, 10, 192, '#8a1c18', 'おでん 熱燗');
    figure(g, 120, 66, '#2a140c', 1.2);
    px(g, '#c8a070', 40, 58, 160, 14);
    for (let x = 46; x < 194; x += 17) {
      disc(g, pick(r, ['#f4e8c0', '#c89048', '#e8d8a0', '#7a5028']), x, 58, 6, 4);
      px(g, '#8a5a30', x - 8, 56, 2, 14);
    }
    px(g, '#6a3418', 30, 72, 180, 18);
    for (const x of [62, 100, 160]) figure(g, x, 94, '#160a0a');
  },
  sliding(g, w, h) {
    px(g, '#3a2014', 0, 0, w, h);
    for (let x = 4; x < w - 30; x += 40) {
      px(g, '#f0b860', x, 8, 36, 74);
      for (let u = x + 9; u < x + 36; u += 9) px(g, '#5a3018', u, 8, 2, 74);
      for (let v = 28; v < 82; v += 20) px(g, '#5a3018', x, v, 36, 2);
      if (x % 80 === 4) {
        g.globalAlpha = 0.55;
        figure(g, x + 20, 78, '#4a2010', 1.2);
        g.globalAlpha = 1;
      }
    }
    noren(g, 72, 8, 96, '#1c2c5a', '酒処');
  },
  mahjong(g, w, h, r) {
    K.bands(g, w, h, ['#3a5a48', '#4a7a5a', '#28403a']);
    for (let x = 6; x < w - 20; x += 24) {
      px(g, '#f4f0dc', x, 10, 18, 26);
      px(g, '#d8d0b0', x, 33, 18, 3);
      TC(g, ['東', '南', '西', '北', '中', '發'][(x / 24) | 0] || '中', x + 9, 14, x % 48 < 24 ? '#b01818' : '#186038', 14);
    }
    for (const x of [44, 100, 180]) figure(g, x, 74, '#10201a', 1.1);
    px(g, '#1c6a48', 20, 66, 200, 8);
    px(g, '#5a3018', 26, 74, 8, 16);
    px(g, '#5a3018', 200, 74, 8, 16);
  },
};
const NAMES = {
  yakitori: ['焼鳥 鳥よし', 'やきとん 大将', '焼鳥 火の番', '串焼き 源さん'],
  bar: ['大衆酒場 とんぼ', 'もつ焼き 丸松', '立ち飲み いっぱい', '酒場 ふくろう'],
  oden: ['おでん お福', '串かつ だるま屋', '小料理 なぎさ'],
  sliding: ['居酒屋 ゆうやけ', '酒処 北の宿', 'ホルモン 力'],
  mahjong: ['麻雀 南風', '麻雀 白樺'],
};
const DECK = ['yakitori', 'bar', 'oden', 'yakitori', 'sliding', 'bar', 'mahjong'];
const TALL = [
  '焼鳥',
  '大衆酒場',
  'もつ焼き',
  '立ち飲み',
  'おでん',
  '麻雀',
  '生ビール',
  'サウナ',
  'ホルモン',
  '串かつ',
  '赤ちょうちん',
  '横丁',
];
const ROOF = ['夕霧生命', '北斗電器', 'まるふく胃腸薬', '旅は大鳥観光', '南海汽船', '金鶴の酒', '朝日和不動産'];

export function shimbashi(atlas, r) {
  const tiles = {},
    next = K.cycler();
  for (const [k, f] of Object.entries(TILES)) tiles[k] = K.shopTile(atlas, (g, w, h) => f(g, w, h, r));
  const board = (t, i) =>
    atlas.sign(t, {
      size: 24,
      pad: 7,
      ...K.inkOf(t, [
        { fg: '#fff0d0', bg: '#a81c14', frame: '#ffb050' },
        { fg: '#2a0c04', bg: '#ffc850', frame: '#a83018' },
        { fg: '#fff0d0', bg: '#241008', frame: '#d87028' },
      ]),
    });
  const tall = (t, i) =>
    atlas.sign(t, {
      vertical: true,
      size: 20,
      pad: 5,
      ...K.inkOf(t, [
        { fg: '#fff0d0', bg: '#c02018', frame: '#ffd070' },
        { fg: '#a81408', bg: '#ffe8b0', frame: '#e83820' },
        { fg: '#ffd040', bg: '#2a1008', frame: '#ff6020' },
      ]),
    });
  const roof = (t, i) =>
    atlas.sign(t, {
      size: 24,
      pad: 9,
      ...K.inkOf(t, [
        { fg: '#ffffff', bg: '#10386a', frame: '#70b0ff' },
        { fg: '#ffe0a0', bg: '#7a1420', frame: '#ffb060' },
        { fg: '#0a2a1c', bg: '#d8f0c8', frame: '#3a8a58' },
      ]),
    });
  const paper = atlas.draw(40, 58, g => {
    px(g, '#ff4a24', 0, 0, 40, 58);
    px(g, '#ff7a34', 8, 0, 24, 58);
    for (let y = 4; y < 58; y += 6) px(g, '#c82a14', 0, y, 40, 1);
    T(g, '酒', 8, 8, '#1c0804', 24);
    T(g, '処', 8, 32, '#1c0804', 24);
  });
  const emblem = fn => atlas.draw(160, 160, fn);
  const E = [
    emblem(g => {
      // a cold beer
      K.bands(g, 160, 160, ['#8a1810', '#a82414', '#c83818']);
      disc(g, '#f8f0e0', 118, 94, 28);
      disc(g, '#a82414', 118, 94, 16);
      px(g, '#ffb828', 40, 54, 78, 82);
      for (const x of [54, 76, 98]) px(g, '#ffd860', x, 62, 8, 66);
      for (let i = 0; i < 20; i++) px(g, '#fff0a0', 44 + ((i * 37) % 70), 62 + ((i * 23) % 70), 3, 3);
      for (const [x, y, q] of [[48, 52, 16], [70, 44, 20], [96, 48, 18], [114, 56, 12], [40, 68, 9]]) disc(g, '#fffaf0', x, y, q); // prettier-ignore
      TC(g, '生ビール', 80, 138, '#fff0c0', 20);
    }),
    emblem(g => {
      // a skewer over charcoal
      K.bands(g, 160, 160, ['#1c0c10', '#3a1410', '#7a2408']);
      poly(g, '#e8c890', [
        [14, 126],
        [146, 26],
        [149, 30],
        [18, 131],
      ]);
      for (let i = 0; i < 4; i++) {
        const x = 46 + i * 27,
          y = 102 - i * 20.5;
        disc(g, i % 2 ? '#8ac84a' : '#c86a20', x, y, 15, 13);
        disc(g, i % 2 ? '#d8f090' : '#ffa840', x - 4, y - 4, 6, 4);
      }
      for (let i = 0; i < 26; i++) disc(g, i % 2 ? '#ff6a18' : '#ffc040', 8 + ((i * 41) % 146), 134 + ((i * 7) % 14), 4);
      TC(g, '焼鳥', 46, 14, '#ffe8b0', 36);
    }),
    emblem(g => {
      // the lucky raccoon dog with his flask
      K.bands(g, 160, 160, ['#101838', '#182858', '#283c70']);
      disc(g, '#f8e8a0', 130, 26, 17);
      disc(g, '#8a5a30', 80, 108, 44, 42);
      disc(g, '#f0d8a8', 80, 114, 28, 30);
      disc(g, '#8a5a30', 80, 62, 34, 28);
      for (const x of [52, 108]) disc(g, '#6a3c1c', x, 40, 11);
      for (const x of [66, 94]) {
        disc(g, '#3a1c0c', x, 60, 12, 9);
        disc(g, '#ffffff', x, 59, 5);
        disc(g, '#100804', x, 60, 3);
      }
      disc(g, '#f0d8a8', 80, 76, 15, 10);
      disc(g, '#180a04', 80, 71, 5, 4);
      poly(g, '#d8a830', [
        [24, 34],
        [80, 20],
        [136, 34],
        [80, 40],
      ]);
      disc(g, '#e8e0d0', 126, 120, 15, 18);
      px(g, '#e8e0d0', 121, 94, 10, 12);
      TC(g, '酒', 126, 112, '#a81c14', 16);
      TC(g, 'たぬき横丁', 80, 141, '#ffd890', 18);
    }),
  ];
  const WALL = ['#6a5a58', '#5a5260', '#74645a', '#4c4a58', '#786a6a'];
  const BRICK = ['#8a4230', '#7a3828', '#964c34'];

  const lanterns = (c, w, y, z, n) => {
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      K.lantern(c.m, x, y, z, 0.2, 0.52);
    }
  };
  const stools = (c, w) => {
    for (let x = -w / 2 + 1; x < w / 2 - 0.8; x += 1.3) {
      c.d.set('#a82818', 0.25).cyl(x, 0.45, -0.45, 0.22, 0.22, 0.1, 6);
      c.d.set('#3a2418', 0.1).box(x, 0, -0.45, 0.1, 0.45, 0.1, 'd');
    }
    c.d
      .set('#d8a030', 0.3)
      .box(w / 2 - 0.55, 0, -0.45, 0.6, 0.4, 0.5)
      .set('#c02818', 0.3)
      .box(w / 2 - 0.55, 0.4, -0.45, 0.6, 0.4, 0.5);
  };

  /** grill under a brick arch */
  function arch(c, w, type) {
    const R = (w - 0.9) / 2,
      spring = 2.3,
      rise = Math.min(R, 2),
      top = 5,
      brick = pick(c.r, BRICK);
    K.recess(c, w - 0.9, spring + rise, 1.4, tiles[type], { wall: '#6a2c1c', ceil: '#a85a30', e: 1 });
    const pts = K.arc(0, spring, R, Math.PI, 0, 10, rise);
    c.m.set(brick, 0.14).quad([-w / 2, 0, 0], [-R, 0, 0], [-R, spring, 0], [-w / 2, spring, 0]).quad([R, 0, 0], [w / 2, 0, 0], [w / 2, spring, 0], [R, spring, 0]); // prettier-ignore
    for (let i = 0; i < 10; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      c.m.set(brick, 0.14).quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], top, 0], [a[0], top, 0]);
      c.m.set(i % 2 ? '#d8a878' : '#b87858', 0.3).bar([a[0], a[1], 0.05], [b[0], b[1], 0.05], 0.22);
    }
    c.m.set(brick, 0.14).quad([-w / 2, spring, 0], [-R, spring, 0], [-R, top, 0], [-w / 2, top, 0]).quad([R, spring, 0], [w / 2, spring, 0], [w / 2, top, 0], [R, top, 0]); // prettier-ignore
    for (let y = 0.8; y < top; y += 0.9)
      for (const s of [-1, 1]) c.d.set('#4a1c14', 0.08).box(s * (w / 2 - 0.22), y, 0.01, 0.44, 0.06, 0.02, 'lrtdb');
    c.m.set('#c8a088', 0.14).box(0, top, -0.05, w, 0.28, 0.4, '');
    stools(c, w - 1);
  }
  function open(c, w, type) {
    K.recess(c, w - 0.4, 2.85, 1.2, tiles[type], { wall: '#7a3c22', ceil: '#c87a40', e: 1 });
    K.posts(c, w, 3.15, '#3a1c10');
    c.m.set('#2a140c', 0.1).box(0, 2.85, -0.14, w, 0.3, 0.28, '');
    stools(c, w);
  }
  const smoke = (c, x, y = 2.2) => c.steam(x, y, 0.3, 1);

  function front(c, i) {
    const w = c.w,
      j = i + c.shift,
      type = DECK[j % DECK.length],
      style = [0, 2, 1, 0, 2, 1][j % 6],
      name = board(next(NAMES[type]), j),
      wall = WALL[j % WALL.length];
    if (style === 0) {
      // the arches, with a flat deck over them
      const h = 7 + c.r() * 1.5;
      arch(c, w, type);
      K.body(c, 0, 5.2, w, h, c.D, { wall: '#4a3c44', style: 1, seed: c.r(), bright: 0.45, fh: 2.6 }, -0.3);
      K.plate(c, name, 0, 4.42, 0.2, 0.66, { max: w * 0.7 });
      lanterns(c, w - 0.8, 3.62, 0.55, Math.round(w / 1.15));
      c.m.set('#2a1a14', 0.1).box(0, 4.22, 0.55, w, 0.07, 0.07, '');
      c.m.set('#5a5660', 0.1).box(0, 5.28, 0.1, w, 0.55, 0.4, '');
      for (let x = -w / 2 + 0.5; x < w / 2; x += 1.4) c.d.set('#8a8690', 0.12).box(x, 5.35, 0.32, 0.12, 0.42, 0.06, 'b');
      K.rooftop(c, 0, h, w, c.D, c.r, false);
      smoke(c, c.r() * 2 - 1);
    } else if (style === 1) {
      // an old narrow tavern
      const h = 7.6 + c.r() * 3;
      open(c, w, type);
      K.body(c, 0, 3.15, w, h, c.D, { wall: '#7a4a36', style: 0, seed: c.r(), bright: 0.85, fh: 2.9 }, -0.02);
      K.awning(c, 0, 3.6, w - 0.2, 1.1, 0.5, ['#a81c14', '#8a140e']);
      lanterns(c, w - 0.4, 2.45, 1.02, Math.round(w / 1.05));
      K.plate(c, name, 0, 3.9, 0.18, 1.05, { max: w - 0.8 });
      K.blade(c, tall(pick(c.r, TALL), j), (j % 2 ? 1 : -1) * (w / 2 - 0.4), 5.2, Math.max(3, h - 5), { col: '#ff5028' });
      K.eave(c, 0, h - 0.1, w, 0.8, 0.6, '#3a2c38');
      if (j % 2) smoke(c, w * 0.2);
    } else {
      // office block over a bar, a few people still at their desks
      const h = 17 + c.r() * 12;
      open(c, w, type);
      K.body(c, 0, 3.15, w, h, c.D, { wall, style: j % 4 < 2 ? 1 : 0, seed: c.r(), bright: 0.55, fh: 3.3 }, -0.02);
      K.plate(c, name, 0, 3.3, 0.2, 1.05, { max: w - 0.6 });
      lanterns(c, w - 0.4, 2.35, 0.35, Math.round(w / 1.4));
      for (let y = 4.6; y < h; y += 3.3) c.m.set('#9a8a80', 0.1).box(0, y, 0.08, w, 0.16, 0.2, '');
      K.blade(c, tall(pick(c.r, TALL), j + 1), (j % 2 ? -1 : 1) * (w / 2 - 0.35), 5.4, 6 + c.r() * 4, { col: '#ff5028' });
      if (c.r() < 0.6) {
        c.m.set('#1c1820', 0.05).box(0, h + 0.7, -0.5, w * 0.86, 2.7, 0.2, 'd');
        K.plate(c, roof(pick(c.r, ROOF), j), 0, h + 0.95, -0.32, 2.2, { max: w * 0.82, box: null, e: 1.2 });
      }
      K.rooftop(c, 0, h, w, c.D, c.r);
      services(c, w, h, j);
    }
    K.pool(c.g, 0, 1.6, w, 3.6, '#ff6028', 0.2);
  }
  const services = (c, w, h, j) => K.services(c, (j % 2 ? 1 : -1) * (w / 2 - 1.2), Math.min(h, 14), 0.08, c.r);

  function corner(c, k) {
    const S = c.w,
      v = k % 3,
      h = [22, 11, 27][v] + c.r() * 2,
      y0 = 5,
      walls = K.prism(c, S, 4.4, y0, h, {
        wall: WALL[(k + 2) % WALL.length],
        style: [1, 0, 0][v],
        seed: c.r(),
        bright: v === 1 ? 0.95 : 0.55,
        fh: 3.1,
      });
    walls.forEach((f, q) =>
      K.onWall(c, f, w => {
        const type = DECK[(k * 2 + q) % DECK.length];
        arch(c, w, type);
        lanterns(c, w - 0.6, 3.75, 0.6, Math.max(4, Math.round(w / 1.05)));
        c.m.set('#2a1a14', 0.1).box(0, 4.35, 0.6, w, 0.07, 0.07, '');
        K.plate(c, board(next(NAMES[type]), k + q), 0, 5.35, 0.22, 1.2, { max: w - 0.6 });
        c.m.set('#c8a088', 0.14).box(0, h, 0.02, w, 0.4, 0.3, '');
        if (q === 1) {
          if (v === 1) {
            // one enormous lantern on the cut corner
            K.lantern(c.m, 0, 6.8, 0.2, 1.5, 3.4, '#ff3a18', 1.15);
            K.panel(c.m, paper, -0.72, 7.4, 0.72, 9.6, 1.72, 1.15);
            K.halo(c.g, 0, 8.4, 1.9, 8, 8, '#ff4018', 0.32);
          } else K.plate(c, tall(TALL[(k + 4) % TALL.length], k), 0, 7, 0.3, Math.min(h - 9, 11), { max: w - 2 });
          smoke(c, -w / 4, 2.6);
        } else {
          K.blade(c, tall(TALL[(k + q * 4) % TALL.length], k + q), (q ? 1 : -1) * (w / 2 - 0.4), 7, Math.min(h - 7.5, 6), {
            col: '#ff5028',
          });
          if (v !== 1) K.blade(c, tall(TALL[(k + q * 4 + 3) % TALL.length], k + q + 1), (q ? -1 : 1) * 1.2, 7, 5, { col: '#ffa030' });
        }
      }),
    );
    if (v !== 1) {
      K.sub(c, -3.2, h + 0.8, -3.2, Q / 2, () => {
        c.m.set('#1c1820', 0.05).box(0, -0.2, -0.3, 8, 3.6, 0.25, '');
        K.plate(c, roof(ROOF[k % ROOF.length], k), 0, 0.15, -0.1, 2.8, { max: 7.6, box: null, e: 1.25 });
        for (const x of [-3, 3]) c.d.set('#2a2630').box(x, -0.9, -0.3, 0.15, 0.8, 0.15);
      });
    } else c.m.set('#3a2c38', 0.1, 0.2).cyl(-S / 2, h, -S / 2, S * 0.62, 0.3, 3, 4);
    c.lamp(-0.6, 3.3, 1.6, { color: '#ff6830', reach: 17, power: 1.4 });
  }

  function end(c, k) {
    const w = c.w,
      h = 24 + (k % 3) * 2;
    for (const s of [-1, 0, 1]) K.sub(c, (s * w) / 3, 0, 0, 0, () => arch(c, w / 3, DECK[(k + s + 8) % DECK.length]));
    K.body(c, 0, 5.2, w, 8, c.D, { wall: '#5a3830', style: 0, seed: c.r(), bright: 0.9, fh: 2.6 }, -0.3);
    lanterns(c, w - 0.6, 3.75, 0.6, 22);
    lanterns(c, w - 1, 6.1, 0.3, 14);
    c.m.set('#2a1a14', 0.1).box(0, 4.35, 0.6, w, 0.07, 0.07, '').box(0, 6.7, 0.3, w, 0.07, 0.07, '');
    K.body(c, 0, 8, 17, h, 8, { wall: '#4c3c50', style: 1, seed: c.r(), bright: 0.5 }, -0.9);
    c.m.set('#140c10', 0.05).box(0, 8.6, -0.45, 14.4, 14.4, 0.3, 'd');
    K.panel(c.m, E[k % 3], -7, 8.8, 7, 22.8, -0.27, 1.2);
    K.tubes(c.m, -7.4, 8.5, 7.4, 23.2, -0.2, '#ff5020', 3.6, 0.2);
    K.tubes(c.m, -7.9, 8, 7.9, 23.7, -0.3, '#ffb040', 3, 0.1);
    for (const s of [-1, 1]) {
      K.lantern(c.m, s * 10.2, 9.4, 0.3, 1.25, 3, '#ff3a18', 1.2);
      K.lantern(c.m, s * 10.2, 13, 0.3, 1.25, 3, '#ff3a18', 1.2);
      K.blade(c, tall(['赤ちょうちん', '大衆酒場', '横丁'][k % 3], k + (s > 0)), s * (w / 2 - 0.5), 17, 7, { col: '#ff5028' });
      smoke(c, (s * w) / 3, 3);
    }
    smoke(c, 0, 3);
    K.halo(c.g, 0, 15, 0.6, 24, 21, '#ff4818', 0.2);
    K.pool(c.g, 0, 3, w, 7, '#ff6028', 0.25);
    c.lamp(0, 8, 5, { color: '#ff6830', reach: 30, power: 2 });
  }

  return {
    front,
    corner,
    end,
    width: [6, 9.8],
    depth: 10.5,
    size: 13,
    mid: { walls: ['#4c3c48', '#584848', '#3e3848', '#64504c'], h: [15, 32], style: 1, bright: 0.45 },
    alley: { lantern: '#ff4a2a', word: tall('横丁', 0), smoke: true },
  };
}
