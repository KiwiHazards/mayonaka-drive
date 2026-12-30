// Everything painted for Asakusa: shutters with their pictures, the few shops still open, lattice and paper windows, boards of wood
// with gold letters, the great lantern, the temple's doors, people in summer cotton. Every business, boat and picture is invented.
// One piece a step, so that no frame waits for it.
import { Atlas, rng, pick } from '../kit.js';
import * as K from './quarters/common.js';

const { px, disc, poly, T, TC, bands, goods, figure } = K;
const { PI, sin, cos, sqrt, round, max, min, floor } = Math;
const INK = '#140c18',
  CLOTH = ['#28407c', '#e8e4dc', '#b83848', '#38707c', '#e0b048', '#7c4878', '#4c6c48', '#30344c', '#d87848'];

/** Somebody seen from the side in a summer kimono, feet at y, h pixels tall */
const person = (g, x, y, h, robe, sash, hair = '#18121c', skin = '#e0a888', fan = 0) => {
  const k = h / 40;
  poly(g, robe, [[x - 5 * k, y - 32 * k], [x + 5 * k, y - 32 * k], [x + 5 * k, y - 4 * k], [x - 5 * k, y - 4 * k]]); // prettier-ignore
  px(g, 'rgba(10,6,24,.3)', x + 2 * k, y - 31 * k, 3 * k, 27 * k);
  px(g, robe, x - 8 * k, y - 30 * k, 16 * k, 9 * k); // the sleeves
  px(g, sash, x - 5 * k, y - 21 * k, 10 * k, 4 * k);
  px(g, skin, x - 3 * k, y - 4 * k, 2 * k, 3 * k);
  px(g, skin, x + 1 * k, y - 4 * k, 2 * k, 3 * k);
  px(g, '#6a4028', x - 4 * k, y - 1.5 * k, 8 * k, 1.5 * k);
  px(g, skin, x - 3 * k, y - 39 * k, 6 * k, 7 * k);
  px(g, hair, x - 4 * k, y - 41 * k, 8 * k, 4 * k);
  px(g, hair, x - 4 * k, y - 39 * k, 2.4 * k, 5 * k);
  if (fan) disc(g, '#f4ead0', x + 9 * k, y - 25 * k, 3.4 * k);
};
/** The slats of a rolled shutter over whatever is painted on it */
const slats = (g, w, h) => {
  for (let y = 3; y < h; y += 4) {
    px(g, 'rgba(12,8,28,.30)', 0, y, w, 1);
    px(g, 'rgba(255,255,255,.10)', 0, y + 1, w, 1);
  }
  px(g, '#39364a', 0, h - 3, w, 3);
  px(g, '#1c1a28', w / 2 - 7, h - 6, 14, 3);
};
const waves = (g, y0, w, h, cs) => {
  for (let r = 0, y = y0; y < h; y += 9, r++)
    for (let x = r % 2 ? -10 : 0; x < w + 10; x += 20) for (const [q, c] of [[10, cs[0]], [8, cs[1]], [5, cs[2]], [2.5, cs[1]]]) disc(g, c, x, y + 9, q, q * 0.9); // prettier-ignore
};
// ---------------------------------------------------------------- the pictures on the shutters: 132 x 84
const SHUTTER = [
  // the mountain and a red sun
  (g, w, h) => {
    bands(g, w, h, ['#e86a48', '#f09858', '#f4c478', '#f4dca0']);
    disc(g, '#d82c30', 98, 26, 15);
    poly(g, '#2c4a88', [[6, 74], [56, 18], [70, 18], [124, 74]]); // prettier-ignore
    poly(g, '#f4f0ec', [[46, 29], [56, 18], [70, 18], [81, 29], [73, 34], [67, 28], [61, 37], [54, 29]]); // prettier-ignore
    waves(g, 64, w, h, ['#e8ecf0', '#2860a0', '#e8ecf0']);
  },
  // the great wave
  (g, w, h) => {
    bands(g, w, h, ['#e8dcb8', '#d8c8a0', '#c0b090']);
    poly(g, '#1c3c78', [[0, 84], [0, 34], [18, 14], [44, 8], [66, 18], [74, 34], [62, 30], [54, 40], [60, 58], [84, 70], [132, 60], [132, 84]]); // prettier-ignore
    poly(g, '#4c84b8', [[0, 84], [4, 46], [22, 26], [42, 22], [38, 44], [50, 66], [80, 78], [132, 72], [132, 84]]); // prettier-ignore
    for (let i = 0; i < 26; i++) disc(g, '#f8f8f0', 34 + i * 1.7 + 4 * sin(i), 10 + i * 1.05 + 5 * cos(i * 1.7), 3);
    poly(g, '#38609c', [[92, 60], [108, 42], [124, 60]]); // prettier-ignore
    poly(g, '#f8f8f0', [[102, 49], [108, 42], [114, 49]]); // prettier-ignore
  },
  // two carp
  (g, w, h) => {
    px(g, '#18486c', 0, 0, w, h);
    for (let i = 0; i < 9; i++) for (let a = 0; a < 40; a++) px(g, '#3c7c9c', 14 + i * 14 + cos(a / 6.4) * 9, ((i * 37) % 80) + sin(a / 6.4) * 4, 2, 1); // prettier-ignore
    for (const [x, y, d, c] of [
      [44, 30, 1, '#e84828'],
      [88, 54, -1, '#f4ece0'],
    ]) {
      for (let i = 0; i < 40; i++) disc(g, i % 11 < 5 ? c : '#f8f0e8', x + d * (i - 20), y + 6 * sin(i / 9), max(1.5, 8 - Math.abs(i - 24) * 0.33)); // prettier-ignore
      poly(g, c, [[x - d * 18, y - 3], [x - d * 32, y - 12], [x - d * 28, y], [x - d * 32, y + 9]]); // prettier-ignore
      px(g, INK, x + d * 14, y - 1, 2, 2);
    }
  },
  // cranes over pines
  (g, w, h) => {
    bands(g, w, h, ['#f0d068', '#ecc050', '#e0a840']);
    for (const [x, y] of [[20, 70], [52, 78], [104, 72]]) for (let k = 0; k < 4; k++) disc(g, ['#1c5444', '#2c7058'][k % 2], x + (k - 1.5) * 11, y - (k % 2) * 8, 12, 7); // prettier-ignore
    for (const [x, y, s] of [
      [50, 30, 1],
      [96, 42, 0.8],
    ]) {
      poly(g, '#fbf8f4', [[x, y], [x - 26 * s, y - 16 * s], [x - 10 * s, y + 6 * s]]); // prettier-ignore
      poly(g, '#fbf8f4', [[x, y], [x + 22 * s, y - 20 * s], [x + 12 * s, y + 5 * s]]); // prettier-ignore
      disc(g, '#fbf8f4', x, y + 3 * s, 11 * s, 5 * s);
      px(g, '#fbf8f4', x + 9 * s, y + 2 * s, 20 * s, 2);
      px(g, '#d82830', x + 27 * s, y + 1 * s, 4, 2);
      px(g, INK, x - 24 * s, y - 15 * s, 8 * s, 2);
    }
  },
  // a painted face from the stage
  (g, w, h) => {
    bands(g, w, h, ['#28284c', '#28284c', '#b82c30', '#38705c']);
    for (let x = 0; x < w; x += 22) px(g, ['#1c1a24', '#b84830', '#38684c'][(x / 22) % 3], x, 0, 22, h);
    disc(g, '#f8f0e4', 66, 46, 29, 33);
    poly(g, INK, [[34, 34], [40, 8], [92, 8], [98, 34], [86, 20], [46, 20]]); // prettier-ignore
    for (const d of [-1, 1]) {
      poly(g, '#d02028', [[66 + d * 6, 40], [66 + d * 28, 26], [66 + d * 26, 32], [66 + d * 8, 45]]); // prettier-ignore
      poly(g, INK, [[66 + d * 6, 36], [66 + d * 26, 22], [66 + d * 24, 28], [66 + d * 7, 40]]); // prettier-ignore
      px(g, '#ffffff', 66 + d * 13 - 4, 40, 8, 5);
      px(g, INK, 66 + d * 11 - 1, 40, 3, 5);
      poly(g, '#d02028', [[66 + d * 16, 50], [66 + d * 24, 70], [66 + d * 20, 70], [66 + d * 12, 52]]); // prettier-ignore
    }
    px(g, '#d02028', 58, 65, 16, 4);
    px(g, INK, 60, 67, 12, 2);
  },
  // goldfish and a paper scoop
  (g, w, h) => {
    bands(g, w, h, ['#78c8d8', '#58b0cc', '#4090b8']);
    for (let i = 0; i < 11; i++) {
      const x = 12 + ((i * 31) % 112),
        y = 14 + ((i * 23) % 60),
        d = i % 2 ? 1 : -1,
        c = ['#e83c20', '#f07828', '#1c1a2c', '#f8f0e8'][i % 4];
      disc(g, c, x, y, 7, 4);
      poly(g, c, [[x - d * 5, y], [x - d * 13, y - 6], [x - d * 11, y], [x - d * 13, y + 6]]); // prettier-ignore
      px(g, '#ffffff', x + d * 4, y - 2, 2, 2);
    }
    disc(g, '#f8f4ec', 98, 26, 13);
    disc(g, '#a8d8e0', 98, 26, 10);
    px(g, '#f8f4ec', 96, 38, 4, 26);
  },
  // the cat that calls guests in
  (g, w, h) => {
    bands(g, w, h, ['#c8283c', '#b02034']);
    for (let i = 0; i < 14; i++) disc(g, '#e8b040', 8 + ((i * 29) % 120), 6 + ((i * 41) % 74), 3);
    disc(g, '#f8f4ec', 66, 66, 24, 22);
    disc(g, '#f8f4ec', 66, 34, 20, 17);
    for (const d of [-1, 1]) {
      poly(g, '#f8f4ec', [[66 + d * 18, 28], [66 + d * 16, 8], [66 + d * 5, 20]]); // prettier-ignore
      poly(g, '#e87878', [[66 + d * 15, 24], [66 + d * 14, 13], [66 + d * 8, 20]]); // prettier-ignore
      px(g, INK, 66 + d * 8 - 3, 32, 6, 2);
      px(g, INK, 66 + d * 13, 40, 9 * d, 1);
    }
    disc(g, '#f8f4ec', 93, 26, 7, 14);
    px(g, '#e87878', 64, 38, 4, 3);
    px(g, '#c82838', 48, 50, 36, 4);
    disc(g, '#f0c040', 66, 55, 4);
    disc(g, '#f0c040', 66, 70, 10, 12);
    TC(g, '福', 66, 61, '#8a2018', 16);
  },
  // fireworks over the river
  (g, w, h) => {
    bands(g, w, h, ['#101438', '#181c4c', '#28245c']);
    for (const [x, y, q, c] of [[36, 26, 22, '#ffb040'], [84, 20, 17, '#ff5878'], [108, 44, 14, '#68d8ff']]) for (let a = 0; a < 18; a++) for (let k = 3; k < q; k += 3) px(g, k > q - 5 ? '#ffffff' : c, x + cos((a * PI) / 9) * k, y + sin((a * PI) / 9) * k, 2, 2); // prettier-ignore
    px(g, '#0c1028', 0, 66, w, 18);
    for (let x = 8; x < w; x += 26)
      (px(g, '#e84838', x, 62, 18, 5), px(g, '#ffd070', x + 2, 67, 14, 2), px(g, '#a87838', x + 4, 72, 10, 1));
  },
  // plain, with the shop's crest
  (g, w, h) => {
    px(g, '#5c7080', 0, 0, w, h);
    disc(g, '#e8e4d8', 66, 40, 24);
    disc(g, '#5c7080', 66, 40, 19);
    for (let i = 0; i < 5; i++) disc(g, '#e8e4d8', 66 + cos((i * 2 * PI) / 5 - 1.57) * 10, 40 + sin((i * 2 * PI) / 5 - 1.57) * 10, 6);
  },
];
// ---------------------------------------------------------------- the few that are open: 176 x 80
const SHOP = {
  sembei(g, w, h, r) {
    bands(g, w, h, ['#f8d090', '#e8a858', '#b87038']);
    for (let y = 16; y < 48; y += 15) {
      for (let x = 6; x < w - 14; x += 17) {
        px(g, '#d8ecec', x, y - 9, 13, 14);
        for (let i = 0; i < 4; i++)
          disc(g, pick(r, ['#b06828', '#8a4a1c', '#d89048', '#4c3018']), x + 4 + (i % 2) * 5, y - 4 + (i >> 1) * 5, 3);
        px(g, '#c83028', x, y - 11, 13, 3);
      }
      px(g, '#6a3818', 0, y + 5, w, 2);
    }
    person(g, 88, 62, 40, '#f4f0e8', '#28407c');
    px(g, '#7a4020', 0, 58, w, 22);
    px(g, '#a86030', 0, 56, w, 4);
    TC(g, '手焼き', 40, 62, '#f8e8c0', 14);
    TC(g, '草加', 140, 62, '#f8e8c0', 14);
  },
  izakaya(g, w, h, r) {
    bands(g, w, h, ['#f0b060', '#d88838', '#8a4820']);
    for (let i = 0; i < 9; i++) {
      px(g, '#fbf0d0', 4 + i * 19, 4, 13, 24);
      T(g, '焼鳥酒肴枝豆冷奴刺'[i], 5 + i * 19, 9, '#8a1c14', 11);
    }
    goods(g, r, 4, 44, w - 10, ['#28503c', '#e8e0d0', '#6a3c20', '#a83028', '#304878'], [8, 12], 5);
    px(g, '#5c3018', 0, 44, w, 3);
    person(g, 60, 62, 38, '#28407c', '#f4f0e8');
    person(g, 124, 62, 38, '#28407c', '#f4f0e8');
    px(g, '#8a5028', 0, 56, w, 5);
    for (const x of [22, 46, 92, 152]) figure(g, x, 84, '#1a0e10', 0.95);
  },
  sweets(g, w, h, r) {
    bands(g, w, h, ['#ffe4c0', '#f4c8a0', '#d89878']);
    px(g, '#7a2830', 0, 0, w, 9);
    for (let i = 0; i < 9; i++) px(g, '#f8e8d0', 6 + i * 20, 9, 10, 12);
    for (let y = 40; y < 60; y += 12) for (let x = 6; x < w - 8; x += 9) (disc(g, pick(r, ['#f4a8b8', '#a8c880', '#f8f0e0', '#784030', '#e8b858']), x + 3, y, 3), px(g, '#d8c8a8', x - 1, y + 4, 9, 1)); // prettier-ignore
    person(g, 46, 40, 34, '#e8a8b0', '#7a2830');
    px(g, '#f8f8f4', 0, 62, w, 18);
    px(g, '#c0a890', 0, 60, w, 2);
    TC(g, '人形焼', 122, 64, '#a02030', 14);
  },
  fans(g, w, h) {
    bands(g, w, h, ['#d8c8e0', '#b098c8', '#7860a0']);
    for (let i = 0; i < 6; i++) {
      const x = 22 + (i % 3) * 56,
        y = 32 + floor(i / 3) * 34,
        c = ['#e84858', '#f0c048', '#3878b8', '#f4ece0', '#38907c', '#d878a0'][i];
      for (let a = 0; a <= 26; a++) {
        const q = PI + (a / 26) * PI;
        for (let k = 8; k < 24; k += 1.4) px(g, a % 3 ? c : '#6a4830', x + cos(q) * k, y + sin(q) * k, 2, 2);
      }
      disc(g, '#ffffff', x, y - 15, 4);
    }
  },
  cloth(g, w, h, r) {
    bands(g, w, h, ['#f4e4c8', '#e0c8a0', '#b89878']);
    for (let x = 6; x < w - 14; x += 21) {
      const c = pick(r, ['#28508c', '#e8e4dc', '#c83848', '#388070', '#e0a838']),
        d = c === '#e8e4dc' ? '#28508c' : '#f4f0e4',
        k = floor(r() * 3);
      px(g, c, x, 8, 16, 48);
      for (let y = 12; y < 54; y += 6) k === 0 ? px(g, d, x, y, 16, 2) : k === 1 ? disc(g, d, x + 5 + ((y / 6) % 2) * 6, y, 2) : poly(g, d, [[x, y], [x + 8, y - 4], [x + 16, y], [x + 8, y + 1]]); // prettier-ignore
    }
    px(g, '#6a4830', 2, 6, w - 4, 2);
    px(g, '#8a6040', 0, 62, w, 18);
    for (let x = 4; x < w - 8; x += 12) px(g, pick(r, CLOTH), x, 57, 10, 5);
  },
  toys(g, w, h, r) {
    bands(g, w, h, ['#f8dca0', '#e8b870', '#b87c48']);
    for (let y = 22; y < 62; y += 19) {
      for (let x = 10; x < w - 8; x += 18) {
        const k = floor(r() * 3);
        if (k === 0)
          (disc(g, '#d02c28', x, y - 7, 7), disc(g, '#f8ece0', x, y - 7, 4), px(g, INK, x - 2, y - 8, 1, 2), px(g, INK, x + 2, y - 8, 1, 2)); // prettier-ignore
        else if (k === 1)
          (px(g, '#f4e8d0', x - 4, y - 9, 8, 9), disc(g, '#f4e8d0', x, y - 12, 4), px(g, pick(r, CLOTH), x - 4, y - 7, 8, 4));
        else (px(g, pick(r, CLOTH), x - 6, y - 6, 12, 6), px(g, INK, x - 5, y - 1, 3, 2), px(g, INK, x + 2, y - 1, 3, 2));
      }
      px(g, '#8a5028', 0, y, w, 3);
    }
    person(g, 140, 80, 44, '#38707c', '#e0b048');
  },
  noodles(g, w, h) {
    bands(g, w, h, ['#e8c898', '#c89868', '#7a5038']);
    for (let x = 0; x < w; x += 6) px(g, '#5c3c24', x, 0, 2, 46);
    px(g, '#ffe8b8', 60, 8, 56, 38);
    for (let x = 60; x < 118; x += 11) px(g, '#6a4428', x, 8, 1, 38);
    px(g, '#6a4428', 60, 26, 56, 1);
    for (const x of [30, 88, 146]) (px(g, '#8a5830', x - 18, 60, 36, 4), px(g, '#e8e4dc', x - 5, 55, 10, 5));
    figure(g, 26, 82, '#1c1016', 0.95);
    figure(g, 94, 82, '#1c1016', 0.95);
  },
};
const NAMES = {
  sembei: ['せんべい 松風堂', '手焼き煎餅 ひのや'],
  izakaya: ['居酒屋 川なみ', '焼鳥 とり平', '酒処 たぬき亭', 'おでん 灯屋'],
  sweets: ['人形焼 花川堂', '甘味処 すみれ', '江戸だんご 花むら'],
  fans: ['扇子 涼風舎', 'うちわ 竹や'],
  cloth: ['手ぬぐい 藍月', '染物 青柳'],
  toys: ['おもちゃ だるま屋', '民芸 赤とんぼ'],
  noodles: ['そば処 やぶ椿', 'うなぎ 川瀬屋', 'どぜう 舟文'],
  shut: [
    '足袋 白瀬屋',
    '仏具 金蓮堂',
    '桐箪笥 田原工芸',
    '三味線 音羽',
    '鰹節 浜甚',
    '傘と下駄 雨宮',
    '和菓子 月見堂',
    '佃煮 磯平',
    '帽子のモリタ',
    '写真のヒカリ',
    '時計 今井',
  ],
};
const TALL = ['天ぷら', 'すき焼き', '寄席', '釜めし', '甘味処', '旅館', '喫茶ロマン', '鰻', '花火問屋', '人力車', '純喫茶', '居酒屋'];

/** Everything, onto the sheet of the place. Returns the pictures by name; a step each */
export function* paint(atlas) {
  const A = { shutter: [], shop: {}, name: {}, tall: [], who: [], street: {}, way: {}, vend: [] },
    r = rng(545);
  for (const f of SHUTTER) {
    A.shutter.push(
      atlas.draw(132, 84, (g, w, h) => {
        f(g, w, h);
        slats(g, w, h);
      }),
    );
    yield;
  }
  for (const [k, f] of Object.entries(SHOP)) {
    A.shop[k] = atlas.draw(176, 80, (g, w, h) => f(g, w, h, r));
    yield;
  }
  // boards of dark wood with letters in gold, white or red
  const WOOD = [['#3c2418', '#f0c860', '#8a5a30'], ['#f0dcb0', '#2c1810', '#8a5a30'], ['#1c1a24', '#f4e8d0', '#b83828'], ['#7a1c1c', '#f8e0a0', '#e0a850'], ['#28384c', '#f4f0e4', '#7090a8']]; // prettier-ignore
  let n = 0;
  for (const [k, list] of Object.entries(NAMES)) {
    A.name[k] = [];
    for (const s of list) {
      const [bg, fg, frame] = WOOD[n++ % 5];
      A.name[k].push(atlas.sign(s, { size: 22, pad: 7, bg, fg, frame }));
      yield;
    }
  }
  for (const s of TALL) {
    const [bg, fg, frame] = [['#fff4d8', '#a81c18', '#a81c18'], ['#b01c20', '#fff0c8', '#ffb860'], ['#1c2858', '#f4f0ff', '#88a8e8'], ['#f8e8c0', '#28180c', '#8a5a30']][n++ % 4]; // prettier-ignore
    A.tall.push(atlas.sign(s, { size: 20, pad: 5, vertical: true, bg, fg, frame }));
    yield;
  }
  // wood: weathered boards standing upright; a lattice with a lit room behind; paper windows, all lit and half dark
  A.board = atlas.draw(96, 64, g => {
    for (let x = 0; x < 96; x += 8) {
      const v = 58 + r() * 26;
      px(g, `rgb(${v + 10},${v - 8},${v - 18})`, x, 0, 8, 64);
      px(g, '#1c1216', x, 0, 1, 64);
      for (let i = 0; i < 7; i++) px(g, `rgba(${r() < 0.5 ? '20,10,10' : '150,110,80'},.25)`, x + 1 + r() * 6, r() * 60, 1, 4 + r() * 14);
    }
    for (const y of [2, 40]) px(g, 'rgba(20,12,16,.8)', 0, y, 96, 2);
  });
  yield;
  A.lattice = atlas.draw(96, 64, g => {
    bands(g, 96, 64, ['#ffd890', '#f0b060', '#d08840']);
    disc(g, '#fff0c0', 30, 14, 9, 6);
    px(g, 'rgba(90,40,20,.45)', 58, 30, 18, 34);
    for (let x = 0; x < 96; x += 4) px(g, '#34201a', x, 0, 2, 64);
    for (const y of [0, 20, 42, 61]) px(g, '#34201a', 0, y, 96, 3);
    for (const x of [0, 46, 92]) px(g, '#28160f', x, 0, 4, 64);
  });
  yield;
  const paper = (tones, seed) =>
    atlas.draw(96, 48, g => {
      for (let i = 0; i < 4; i++) {
        px(g, tones[i], i * 24, 0, 24, 48);
        if (tones[i] === '#ffdc9c' && (i + seed) % 3 === 1) figure(g, i * 24 + 12, 54, 'rgba(120,60,30,.55)', 0.9);
        for (let x = 6; x < 24; x += 6) px(g, 'rgba(70,40,26,.8)', i * 24 + x, 0, 1, 48);
        for (let y = 8; y < 48; y += 8) px(g, 'rgba(70,40,26,.8)', i * 24, y, 24, 1);
        px(g, '#3a2218', i * 24, 0, 2, 48);
      }
      for (const y of [0, 45]) px(g, '#3a2218', 0, y, 96, 3);
    });
  A.paper = [
    paper(['#ffdc9c', '#ffdc9c', '#f8cc88', '#ffdc9c'], 0),
    paper(['#3c3a54', '#ffdc9c', '#ffd490', '#3c3a54'], 1),
    paper(['#3c3a54', '#34324c', '#3c3a54', '#40405c'], 2),
    paper(['#ffdc9c', '#40405c', '#3c3a54', '#f4c078'], 2),
  ];
  yield;
  // roof tiles, running down the slope (u along the eave, v up it): four rows by eight columns
  A.tile = atlas.draw(96, 64, g => {
    for (let y = 0; y < 64; y += 8)
      for (let x = 0; x < 96; x += 8) {
        const v = 66 + r() * 22;
        px(g, `rgb(${v - 6},${v},${v + 20})`, x, y, 8, 8);
        px(g, `rgb(${v + 28},${v + 34},${v + 56})`, x + 1, y, 3, 7);
        px(g, '#1a1c2c', x + 6, y, 2, 8);
        px(g, '#14162a', x, y + 7, 8, 1);
      }
  });
  yield;
  A.pave = atlas.draw(64, 64, g => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 2; x++) {
        const v = 98 + ((r() * 30) | 0);
        px(g, `rgb(${v + 4},${v},${v + 6})`, x * 32 + (y % 2) * 16, y * 16, 32, 16);
        px(g, '#4c4854', x * 32 + (y % 2) * 16, y * 16, 1, 16);
        px(g, '#4c4854', 0, y * 16, 64, 1);
      }
    for (let i = 0; i < 60; i++) px(g, 'rgba(255,255,255,.08)', r() * 64, r() * 64, 2, 1);
  });
  // squared stone for the quay and the footings
  A.stone = atlas.draw(96, 48, g => {
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 5; x++) {
        const v = 84 + r() * 34,
          q = x * 24 + (y % 2) * 12;
        px(g, `rgb(${v + 4},${v + 2},${v + 8})`, q, y * 12, 24, 12);
        px(g, '#38343f', q, y * 12, 1, 12);
        px(g, '#38343f', 0, y * 12, 96, 1);
        px(g, `rgba(200,200,215,.25)`, q + 2, y * 12 + 1, 20, 1);
        if (r() < 0.4) px(g, 'rgba(60,90,60,.35)', q + r() * 14, y * 12 + 6, 9, 5);
      }
  });
  yield;
  // the great lantern: red paper on ribs, its name in black with a white edge, all the way round twice
  A.great = atlas.draw(300, 128, g => {
    bands(g, 300, 128, ['#c81c18', '#e02c20', '#f03c28', '#f04028', '#e02c20', '#c01814']);
    for (let y = 5; y < 128; y += 7) px(g, 'rgba(80,4,8,.42)', 0, y, 300, 2);
    for (const x of [75, 225])
      ['川', '風', '門'].forEach((c, i) => {
        for (const [a, b] of [[-2, 0], [3, 0], [0, -2], [0, 2], [2, 1], [-1, -1], [2, -1], [-1, 1]]) TC(g, c, x + a, 4 + i * 40 + b, '#ffcf90', 40); // prettier-ignore
        for (const a of [-1, 0, 1]) TC(g, c, x + a, 4 + i * 40, '#180810', 40);
      });
  });
  yield;
  A.gate = atlas.draw(150, 44, g => {
    px(g, '#c89838', 0, 0, 150, 44);
    px(g, '#1c2c28', 4, 4, 142, 36);
    for (const a of [0, 1]) TC(g, '隅田山', 75 + a, 8, '#f0c860', 28);
  });
  yield;
  // the two who keep the gate: one of wind with his sack, green, one of thunder with his drums, red; flames of gold behind them
  A.guard = [0, 1].map(k =>
    atlas.draw(104, 154, g => {
      const [skin, dark, light] = k ? ['#c8503c', '#7c2420', '#f08868'] : ['#4c9c80', '#205848', '#90d8b0'],
        gold = '#f0c050',
        shape = (col, ...p) => {
          g.fillStyle = col;
          g.beginPath();
          p.forEach(([x, y], i) => (i ? g.lineTo(k ? 104 - x : x, y) : g.moveTo(k ? 104 - x : x, y)));
          g.fill();
        },
        disc = (col, x, y, r) => {
          g.fillStyle = col;
          g.beginPath();
          g.arc(k ? 104 - x : x, y, r, 0, 7);
          g.fill();
        };
      bands(g, 104, 154, ['#2c0c10', '#3a1014', '#481418', '#3a1014', '#240a0e']);
      // the ring of flames, or of drums
      for (let i = 0; i < 11; i++) {
        const a = PI * (0.92 + (i / 10) * 1.16),
          x = 52 + cos(a) * 40,
          y = 62 + sin(a) * 42;
        if (k) (disc('#8c5418', x, y, 7), disc('#f4d890', x, y, 5), disc('#c83c28', x, y, 2));
        else shape(i % 2 ? '#e8a030' : gold, [x - 5, y + 5], [x + cos(a) * 13, y + sin(a) * 15], [x + 5, y + 4]);
      }
      // rock, legs, skirt, chest
      shape('#4c4458', [14, 154], [22, 136], [40, 130], [70, 132], [88, 142], [94, 154]);
      shape('#6c6478', [22, 136], [40, 130], [70, 132], [60, 137], [34, 139]);
      shape(dark, [34, 104], [50, 100], [48, 120], [40, 136], [28, 136]);
      shape(skin, [54, 100], [72, 104], [80, 120], [78, 137], [66, 137], [66, 122]);
      shape(gold, [26, 137], [42, 133], [42, 138], [26, 140]);
      shape(gold, [64, 134], [80, 134], [82, 139], [64, 139]);
      shape(k ? '#2c7060' : '#c84028', [32, 86], [72, 86], [82, 118], [62, 110], [52, 120], [42, 110], [24, 116]);
      shape(k ? '#48a088' : '#f07040', [52, 88], [72, 86], [80, 112], [62, 106]);
      shape(gold, [32, 84], [72, 84], [73, 90], [31, 90]);
      shape(skin, [32, 50], [72, 50], [74, 66], [68, 84], [36, 84], [30, 66]);
      shape(light, [54, 53], [70, 52], [70, 64], [56, 66]);
      shape(dark, [36, 68], [50, 66], [50, 70], [38, 74]);
      shape(dark, [54, 72], [66, 70], [66, 73], [54, 76]);
      // one arm up with a club, one down with the fist closed
      shape(skin, [70, 50], [80, 54], [92, 36], [88, 18], [80, 20], [82, 34]);
      shape(light, [84, 34], [88, 20], [91, 34], [80, 50]);
      shape(gold, [76, 22], [80, 4], [90, 4], [94, 22], [88, 24]);
      shape(skin, [34, 50], [24, 56], [12, 74], [20, 90], [28, 86], [24, 76], [36, 64]);
      disc(light, 23, 88, 6);
      // a scarf that flies, in gold
      g.strokeStyle = '#f8dc90';
      g.lineWidth = 4;
      g.beginPath();
      [[8, 116], [16, 98], [10, 76], [22, 44], [52, 36], [84, 46], [98, 72], [90, 96], [98, 118]].forEach(([x, y], i) => (i ? g.lineTo(k ? 104 - x : x, y) : g.moveTo(k ? 104 - x : x, y))); // prettier-ignore
      g.stroke();
      // the face: brows, eyes, a mouth that shouts or stays shut
      disc('#201018', 52, 30, 15);
      disc(skin, 52, 34, 13);
      shape('#201018', [38, 26], [44, 12], [52, 18], [60, 10], [66, 26]);
      shape(gold, [46, 14], [52, 6], [58, 14], [52, 19]);
      for (const s of [-1, 1]) {
        shape('#201018', [52 + s * 3, 31], [52 + s * 11, 26], [52 + s * 11, 29], [52 + s * 3, 34]);
        disc('#fff0c0', 52 + s * 6, 34, 2.4);
      }
      k ? shape('#fff0c0', [45, 42], [59, 42], [58, 44], [46, 44]) : (disc('#5c1018', 52, 43, 4), px(g, '#fff0c0', 49, 40, 6, 2));
    }),
  );
  yield;
  // side lanterns: white with a red band, a name down them
  A.lamp = ['奉納', '仲見世', '御神燈', '祭'].map((s, i) =>
    atlas.draw(28, 64, g => {
      bands(g, 28, 64, i % 2 ? ['#f05030', '#f86838', '#e84428'] : ['#ffe8b8', '#fff4d0', '#f8dca0']);
      for (let y = 3; y < 64; y += 5) px(g, 'rgba(90,30,10,.22)', 0, y, 28, 1);
      const c = [...s];
      c.forEach((q, k) => TC(g, q, 14, 32 - c.length * 8 + k * 16, i % 2 ? '#fff4e0' : '#b01c18', 16));
      px(g, '#181018', 0, 0, 28, 3);
      px(g, '#181018', 0, 61, 28, 3);
    }),
  );
  yield;
  // the hall's front between its columns: gold and black doors, light within; the pagoda's walls; a wall of wooden offering plaques
  A.hall = atlas.draw(160, 72, g => {
    bands(g, 160, 72, ['#e89840', '#f8b850', '#ffd070', '#f8b850']);
    for (let i = 0; i < 5; i++) {
      const x = i * 32;
      px(g, '#8a1c18', x, 0, 32, 72);
      px(g, '#ffc860', x + 4, 12, 24, 56);
      for (let k = 0; k < 6; k++) px(g, '#5c2014', x + 4 + k * 4.4, 12, 1.5, 56);
      for (let k = 0; k < 6; k++) px(g, '#5c2014', x + 4, 14 + k * 9, 24, 1.5);
      px(g, '#f0c048', x + 4, 3, 24, 5);
      disc(g, '#7a1814', x + 16, 5.5, 2);
    }
  });
  A.storey = atlas.draw(120, 40, g => {
    px(g, '#b42c20', 0, 0, 120, 40);
    for (let i = 0; i < 3; i++) {
      const x = 4 + i * 40;
      px(g, '#f8f0e0', x, 6, 32, 28);
      px(g, i === 1 ? '#f8b850' : '#386048', x + (i === 1 ? 6 : 8), 6, i === 1 ? 20 : 16, 28);
      if (i === 1) (px(g, '#6a2014', x + 15, 6, 2, 28), px(g, '#6a2014', x + 6, 19, 20, 2));
      else for (let k = 0; k < 4; k++) px(g, '#203c30', x + 9 + k * 4, 6, 1, 28);
    }
    for (let x = 0; x < 120; x += 6) (px(g, '#f0d8a0', x, 0, 4, 3), px(g, '#8a1c18', x, 3, 4, 2));
    px(g, '#e84838', 0, 35, 120, 5);
  });
  yield;
  // shop curtains, posters, a festival banner
  A.noren = [
    ['#28407c', '酒'],
    ['#a02428', '湯'],
    ['#38584c', 'そば'],
    ['#5c3870', '甘味'],
  ].map(([c, s]) =>
    atlas.draw(72, 24, g => {
      px(g, c, 0, 0, 72, 24);
      const q = [...s];
      q.forEach((t, i) => TC(g, t, 36 + (i - (q.length - 1) / 2) * 20, 4, '#f8f0e0', 16));
      for (let x = 17; x < 72; x += 18) px(g, INK, x, 5, 1, 19);
    }),
  );
  A.poster = [
    ['#e8d8a8', '#b82820', '納涼', '花火大会'],
    ['#28305c', '#f8d870', '寄席', '今夜満員'],
    ['#c83838', '#fff4d8', '夏', '大祭'],
  ].map(([bg, fg, a, b], i) =>
    atlas.draw(48, 68, g => {
      px(g, bg, 0, 0, 48, 68);
      if (!i)
        for (let k = 0; k < 12; k++) for (let q = 4; q < 17; q += 3) px(g, k % 2 ? '#e87828' : '#2868a8', 24 + cos((k * PI) / 6) * q, 24 + sin((k * PI) / 6) * q, 2, 2); // prettier-ignore
      else disc(g, i === 1 ? '#f8d870' : '#f8e8c8', 24, 23, 13);
      TC(g, a, 24, 38, fg, 15);
      TC(g, b, 24, 55, fg, 10);
      px(g, fg, 0, 0, 48, 2);
      px(g, fg, 0, 66, 48, 2);
    }),
  );
  yield;
  A.banner = ['隅田祭', '大売出し', '夏祭り'].map((s, i) =>
    atlas.draw(22, 88, g => {
      px(g, ['#b82028', '#28508c', '#f0e8d8'][i], 0, 0, 22, 88);
      [...s].forEach((c, k) => TC(g, c, 11, 8 + k * 19, i === 2 ? '#b82028' : '#fff8e8', 17));
      px(g, 'rgba(0,0,0,.25)', 0, 84, 22, 4);
    }),
  );
  yield;
  // names cut in the bridges, the public bath, the boats, the tower, the coffee house
  const cut = (s, sub, bg = '#30282c', fg = '#e8c878') => atlas.sign(s, { size: 24, pad: 8, bg, fg, frame: fg, sub, subSize: 11 });
  A.red = cut('吾妻橋', 'AZUMABASHI', '#7a1814', '#f8e0a8');
  A.blue = cut('駒形橋', 'KOMAGATABASHI', '#183c70', '#e0f0ff');
  A.yellow = cut('蔵前橋', 'KURAMAEBASHI', '#7c5410', '#fff4c0');
  yield;
  A.bath = atlas.sign('川風湯', { size: 30, pad: 9, bg: '#2c4870', fg: '#f8f4e8', frame: '#c8b070' });
  A.chimney = atlas.sign('川風湯', { size: 26, pad: 5, vertical: true, bg: '#c8c0b8', fg: '#28304c', frame: '#c8c0b8' });
  A.boat = ['舟宿 みずき', '屋形船 小波'].map(s => atlas.sign(s, { size: 18, pad: 5, bg: '#f8e4b0', fg: '#8a1c18', frame: '#8a1c18' }));
  A.tower = atlas.sign('あかりタワー', {
    size: 26,
    pad: 10,
    bg: '#28183c',
    fg: '#ffd890',
    frame: '#ff9850',
    sub: 'AKARI TOWER',
    subSize: 13,
  });
  A.park = atlas.sign('隅田川テラス', { size: 18, pad: 6, bg: '#1c4038', fg: '#e8f4e4', frame: '#88b8a0' });
  yield;
  // blue road signs: what lies ahead
  const way = rows =>
    atlas.draw(200, 26 + rows.length * 30, (g, w, h) => {
      px(g, '#e8f0f8', 0, 0, w, h);
      px(g, '#1448a0', 2, 2, w - 4, h - 4);
      rows.forEach(([jp, en, km], i) => {
        T(g, jp, 12, 11 + i * 30, '#ffffff', 20);
        T(g, en, 20 + Atlas.measure(jp, 20), 18 + i * 30, '#c8dcf8', 11);
        if (km) T(g, km, w - 12 - Atlas.measure(km, 16), 14 + i * 30, '#ffffff', 16);
      });
    });
  for (const [k, ...rows] of [
    ['in', ['浅草', 'Asakusa', '1 km'], ['隅田川', 'Sumida', '2 km']],
    ['mid', ['吾妻橋', 'Azumabashi'], ['東京湾', 'Tokyo Bay', '4 km']],
    ['out', ['東京湾', 'Tokyo Bay'], ['月見峠', 'Tsukimi Pass']],
    ['back', ['新宿', 'Shinjuku'], ['日比谷', 'Hibiya']],
    ['west', ['浅草', 'Asakusa', '1 km'], ['新宿', 'Shinjuku', '4 km']],
  ])
    ((A.way[k] = way(rows)), yield);
  for (const [k, jp, en] of [
    ['start', '向島', 'Mukojima'],
    ['lanes', '花川戸', 'Hanakawado'],
    ['avenue', '雷神通り', 'Raijin-dori'],
    ['temple', '浅草寺通り', 'Temple road'],
    ['river', '隅田川通り', 'River road'],
    ['tower', '業平', 'Narihira'],
  ])
    // prettier-ignore
    A.street[k] = atlas.draw(132, 34, g => {
      px(g, '#f4f8f4', 0, 0, 132, 34);
      px(g, '#1c3c78', 2, 2, 128, 30);
      TC(g, jp, 66, 5, '#ffffff', 15);
      TC(g, en, 66, 21, '#c8d8f0', 9);
    });
  yield;
  // leaves of a round tree, blossom beside the river, and a willow's hanging branches
  const leaves = (w, h, cs, count, drop) =>
    atlas.draw(w, h, g => {
      g.clearRect(0, 0, w, h);
      if (drop)
        for (let i = 0; i < 34; i++) {
          const x0 = w / 2 + (i - 17) * (w / 38),
            len = h * (0.55 + 0.4 * r()) * (1 - 0.35 * Math.abs((i - 17) / 17));
          for (let y = 0; y < len; y += 2) px(g, cs[min(3, floor((y / len) * 3 + r() * 1.4))], x0 + (i - 17) * 0.018 * y + sin(y / 9 + i) * 1.5 + r() * 2, y + Math.abs(i - 17) * 0.6, 2, 3); // prettier-ignore
        }
      else
        for (let i = 0; i < count; i++) {
          const a = r() * 6.283,
            d = sqrt(r()),
            lump = 0.78 + 0.22 * sin(a * 5 + 1),
            x = w / 2 + cos(a) * d * w * 0.46 * lump,
            y = h / 2 + sin(a) * d * h * 0.45 * lump;
          px(g, cs[min(3, max(0, floor((y / h) * 3.4 + r() * 1.5 - 0.6)))], x, y, 3 + r() * 3, 2 + r() * 2);
        }
    });
  A.leaf = leaves(104, 90, ['#6c9a4c', '#4a7a44', '#2f5a40', '#1e4038'], 560);
  A.warm = leaves(104, 90, ['#c8b060', '#94a050', '#5c8048', '#345c40'], 560);
  yield;
  A.willow = leaves(96, 110, ['#7ca05c', '#5c8c50', '#42744c', '#2c5844'], 0, true);
  yield;
  // people on their way home from the temple
  for (let i = 0; i < 9; i++) {
    A.who.push(
      atlas.draw(26, 48, g => {
        g.clearRect(0, 0, 26, 48);
        person(g, 12, 47, 44 - (i % 3) * 3, CLOTH[(i * 4) % 9], CLOTH[(i * 4 + 5) % 9], ['#18121c', '#3c2420', '#8a8890'][i % 3], ['#e0a888', '#c88c70'][i % 2], i % 3 === 0); // prettier-ignore
      }),
    );
  }
  yield;
  for (const [i, c] of ['#d02838', '#2868c8'].entries())
    A.vend.push(
      atlas.draw(40, 72, g => {
        px(g, c, 0, 0, 40, 72);
        px(g, '#f8fcff', 4, 6, 32, 32);
        for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) px(g, CLOTH[(x * 3 + y + i) % 9], 6 + x * 5, 8 + y * 10, 3, 7);
        px(g, '#202030', 6, 54, 28, 10);
        TC(g, 'つめたい', 20, 42, '#ffffff', 8);
      }),
    );
  A.rail = atlas.draw(128, 30, g => {
    // eight metres of the railing along the water: uprights, a rounded top, a panel with a wave cut in it
    g.clearRect(0, 0, 128, 30);
    px(g, '#a8b0bc', 0, 0, 128, 3);
    px(g, '#5c6470', 0, 3, 128, 1);
    px(g, '#8a929e', 0, 25, 128, 2);
    for (let x = 1; x < 128; x += 5) px(g, '#78808c', x, 4, 2, 22);
    for (let x = 0; x < 128; x += 32) px(g, '#a8b0bc', x, 0, 4, 30);
  });
  yield;
  A.pots = atlas.draw(96, 40, g => {
    g.clearRect(0, 0, 96, 40);
    for (let i = 0; i < 7; i++) {
      const x = 8 + i * 13;
      px(g, ['#a85838', '#5c6c88', '#c8c0b0'][i % 3], x - 4, 30, 9, 10);
      for (let k = 0; k < 16; k++) px(g, pick(r, ['#4a7a44', '#6c9a4c', '#2f5a40']), x - 6 + r() * 12, 12 + r() * 18, 3, 3);
      if (i % 2) for (let k = 0; k < 5; k++) disc(g, ['#6878d8', '#e86888', '#f0f0f8'][i % 3], x - 4 + r() * 9, 14 + r() * 10, 2);
    }
  });
  A.rick = atlas.draw(72, 56, g => {
    // a rickshaw waiting for tomorrow, seen from the side
    g.clearRect(0, 0, 72, 56);
    for (let a = 0; a < 60; a++) for (const q of [17, 18]) px(g, '#c8a060', 26 + cos(a / 9.5) * q, 37 + sin(a / 9.5) * q, 2, 2);
    for (let a = 0; a < 8; a++)
      for (let q = 2; q < 17; q += 1.5) px(g, '#8a6838', 26 + cos((a * PI) / 4) * q, 37 + sin((a * PI) / 4) * q, 1, 1);
    poly(g, '#181420', [[8, 30], [12, 4], [34, 2], [40, 12], [30, 12], [30, 30]]); // prettier-ignore
    poly(g, '#b82028', [[12, 30], [14, 16], [24, 16], [26, 24], [40, 24], [40, 30]]); // prettier-ignore
    poly(g, '#181420', [[30, 30], [70, 42], [70, 45], [28, 34]]); // prettier-ignore
  });
  yield;
  return A;
}
