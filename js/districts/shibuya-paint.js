// Everything painted for Shibuya and Harajuku: shops seen through their fronts, signs, posters, people, and the slow pictures of the
// big screens. Every business is invented. One piece a step, so that no frame waits for it.
import { THREE, U, GLSL, Atlas, rng, pick } from '../kit.js';
import * as K from './quarters/common.js';

const { px, disc, poly, T, TC, bands, goods, figure } = K;
const INK = '#140c18';
const COATS = ['#e8486a', '#3a78c8', '#f0b840', '#f4ece0', '#7a58b8', '#38a088', '#e87838', '#30344c', '#d8d0c8'];

/** Somebody in clothes, h pixels tall, feet at y */
const person = (g, x, y, h, coat, legs = '#242438', hair = '#1c1420', skin = '#e0a888') => {
  const k = h / 40;
  px(g, legs, x - 4 * k, y - 18 * k, 3 * k, 18 * k);
  px(g, legs, x + 1 * k, y - 18 * k, 3 * k, 18 * k);
  px(g, coat, x - 6 * k, y - 32 * k, 12 * k, 16 * k);
  px(g, 'rgba(10,6,24,.28)', x + 2 * k, y - 31 * k, 4 * k, 15 * k);
  px(g, skin, x - 3 * k, y - 39 * k, 6 * k, 7 * k);
  px(g, hair, x - 4 * k, y - 41 * k, 8 * k, 4 * k);
  px(g, hair, x - 4 * k, y - 39 * k, 2 * k, 6 * k);
};
/** A dressed figure without a face in a shop window */
const doll = (g, x, y, h, coat, legs) => person(g, x, y, h, coat, legs, '#5c4858', '#b09a98');

// ---------------------------------------------------------------- shops: 200 x 84, painted as they look at midnight
const SHOP = {
  mode(g, w, h) {
    bands(g, w, h, ['#ffe8c8', '#e8c4b0', '#b89098']);
    px(g, '#a88890', 0, 74, w, 10);
    for (let x = 12; x < w; x += 44) px(g, '#ffffff', x, 3, 26, 3);
    for (const [x, c, l] of [[24, '#c82848', '#201828'], [58, '#28306a', '#28306a'], [98, '#f0c040', '#584068'], [140, '#1c1c28', '#8890a0'], [176, '#38907c', '#e8e0d0']]) doll(g, x, 76, 54, c, l); // prettier-ignore
    px(g, '#c0a0a0', 116, 14, 2, 60);
  },
  shoes(g, w, h, r) {
    bands(g, w, h, ['#f8c888', '#e8a868', '#b87048']);
    for (let y = 20; y < 70; y += 16) {
      px(g, '#fff0c8', 6, y - 13, 128, 1);
      for (let x = 10; x < 128; x += 13) {
        const c = pick(r, COATS);
        px(g, c, x, y - 5, 9, 4);
        px(g, c, x, y - 9, 4, 5);
        px(g, INK, x, y - 1, 9, 1);
      }
      px(g, '#6a3c28', 6, y, 128, 3);
    }
    person(g, 160, 76, 46, '#f4ece0', '#38304c');
    px(g, '#7a4830', 142, 58, 44, 18);
    px(g, '#8a5838', 0, 74, w, 10);
  },
  denim(g, w, h, r) {
    bands(g, w, h, ['#b8d0e0', '#88a8c8', '#586c98']);
    for (let x = 6; x < 124; x += 11) {
      const c = pick(r, ['#2c4478', '#4868a0', '#1c2c54', '#88a0c8', '#c84848']);
      px(g, c, x, 20, 9, 26);
      px(g, 'rgba(255,255,255,.25)', x + 2, 22, 1, 22);
    }
    px(g, '#e0e8f0', 4, 17, 122, 2);
    for (let y = 54; y < 74; y += 6) for (let x = 6; x < 124; x += 20) px(g, pick(r, ['#2c4478', '#4868a0', '#203460']), x, y, 18, 5);
    doll(g, 150, 76, 56, '#e85838', '#2c4478');
    doll(g, 180, 76, 56, '#f0ead8', '#1c2c54');
    px(g, '#48587c', 0, 74, w, 10);
  },
  crepe(g, w, h) {
    bands(g, w, h, ['#ffd0e0', '#ff9cc0', '#e8688c']);
    px(g, '#fff4e8', 0, 48, w, 5);
    px(g, '#ff70a0', 0, 53, w, 31);
    for (let x = 8; x < w; x += 24) px(g, '#ffd8e8', x, 56, 12, 26);
    person(g, 58, 50, 40, '#fff8f0', '#fff8f0', '#e84878');
    person(g, 104, 50, 40, '#fff8f0', '#fff8f0', '#e84878');
    for (let i = 0; i < 8; i++) {
      const x = 134 + (i % 4) * 16,
        y = 10 + ((i / 4) | 0) * 20;
      poly(g, '#e8b868', [[x, y], [x + 11, y], [x + 6, y + 15]]); // prettier-ignore
      disc(g, ['#ff4868', '#fff4e0', '#8a4828', '#f8d048'][i % 4], x + 5, y, 6, 4);
    }
    TC(g, 'クレープ', 26, 14, '#c82858', 11);
    TC(g, '焼きたて', 26, 28, '#c82858', 11);
  },
  records(g, w, h, r) {
    bands(g, w, h, ['#5a3878', '#442860', '#2c1a44']);
    for (let y = 4; y < 38; y += 17)
      for (let x = 5; x < w - 16; x += 19) {
        px(g, pick(r, COATS), x, y, 15, 15);
        disc(g, pick(r, ['#20182c', '#f8f0d8', '#ff7048']), x + 7, y + 7, 4);
      }
    for (let x = 4; x < w; x += 34) {
      px(g, '#a86838', x, 54, 30, 22);
      for (let i = 0; i < 9; i++) px(g, pick(r, COATS), x + 2 + i * 3, 46, 2, 10);
    }
    figure(g, 60, 84, '#100818', 1.2);
    figure(g, 142, 84, '#180c20', 1.2);
  },
  arcade(g, w, h, r) {
    bands(g, w, h, ['#1c1450', '#30207c', '#4828a0']);
    for (let x = 0; x < w; x += 8) px(g, x % 16 ? '#ff48b0' : '#48e0ff', x, 2, 4, 2);
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 25;
      px(g, ['#e83858', '#2870d8', '#f0b028'][i % 3], x, 24, 21, 52);
      px(g, '#0c1430', x + 3, 29, 15, 14);
      for (let q = 0; q < 9; q++) px(g, pick(r, ['#48ff98', '#ffe048', '#ff5878', '#58d8ff']), x + 4 + r() * 12, 30 + r() * 11, 2, 2);
      px(g, '#f8f0ff', x + 3, 46, 15, 3);
    }
    // the crane with its toys
    px(g, '#f8d8ff', 160, 12, 34, 40);
    for (let q = 0; q < 12; q++) disc(g, pick(r, ['#ffb0c8', '#a8e0ff', '#ffe890', '#c8ffb0']), 165 + r() * 24, 40 + r() * 9, 4);
    px(g, '#ff58a8', 157, 52, 40, 24);
    figure(g, 44, 84, '#080418', 1.1);
    figure(g, 118, 84, '#080418', 1.1);
  },
  ramen(g, w, h, r) {
    bands(g, w, h, ['#f8d898', '#e8a858', '#a85c30']);
    for (let i = 0; i < 9; i++) {
      px(g, '#fff4d8', 6 + i * 21, 6, 16, 24);
      T(g, ['塩', '醤', '味', '麺', '大', '餃', '酒', '飯', '湯'][i], 8 + i * 21, 11, '#a01c18', 12);
    }
    person(g, 52, 62, 40, '#f8f8f0', '#f8f8f0', '#f8f8f0');
    person(g, 132, 62, 40, '#f8f8f0', '#f8f8f0', '#f8f8f0');
    disc(g, '#f8f0e0', 92, 44, 12, 9);
    px(g, '#7a3820', 0, 56, w, 7);
    px(g, '#b81c18', 0, 63, w, 21);
    for (const x of [24, 74, 108, 168]) figure(g, x, 86, '#1c0c10', 0.95);
    for (const x of [40, 94, 146]) (px(g, '#f8f0e0', x, 51, 11, 5), px(g, '#c82820', x, 51, 11, 2));
  },
  karaoke(g, w, h) {
    bands(g, w, h, ['#481060', '#7c1c88', '#b83898']);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) disc(g, (i + k) % 2 ? '#ffd048' : '#ff80d0', 10 + i * 23, 8 + k * 11, 2);
    px(g, '#ffe8f8', 70, 22, 60, 54);
    px(g, '#e868b8', 73, 25, 26, 51);
    px(g, '#e868b8', 101, 25, 26, 51);
    person(g, 100, 76, 44, '#28183c', '#28183c');
    px(g, '#ffd048', 142, 54, 46, 22);
    TC(g, '受付', 165, 58, '#58104c', 13);
    TC(g, '歌い放題', 34, 58, '#ffe8a0', 13);
  },
  cafe(g, w, h, r) {
    bands(g, w, h, ['#a86838', '#885028', '#5c3018']);
    for (const x of [30, 90, 150]) {
      px(g, '#2c1810', x + 7, 0, 1, 12);
      disc(g, '#ffe098', x + 8, 16, 10, 6);
    }
    for (const x of [16, 76, 136]) {
      px(g, '#381c10', x, 56, 44, 4);
      px(g, '#381c10', x + 20, 60, 4, 18);
      px(g, '#a02828', x - 8, 48, 7, 28);
      px(g, '#a02828', x + 45, 48, 7, 28);
      if (r() < 0.75) figure(g, x + 4, 72, '#1c100c', 0.95);
      px(g, '#fff4e0', x + 22, 51, 6, 5);
    }
    px(g, '#381c10', 0, 78, w, 6);
  },
  mart(g, w, h, r) {
    bands(g, w, h, ['#f4fff8', '#dff4e8', '#b8d0cc']);
    for (let x = 4; x < w; x += 40) px(g, '#ffffff', x, 2, 32, 3);
    for (let y = 26; y < 72; y += 15) (goods(g, r, 5, y, 118, COATS, [6, 11], 4), px(g, '#90a8a8', 5, y, 118, 2));
    px(g, '#e86830', 134, 52, 60, 24);
    px(g, '#fff8f0', 134, 48, 60, 5);
    person(g, 160, 54, 40, '#3890c8', '#3890c8');
    px(g, '#98a8a8', 0, 76, w, 8);
  },
  books(g, w, h, r) {
    bands(g, w, h, ['#f8e8c0', '#e8cc98', '#b89060']);
    for (let y = 18; y < 72; y += 17) goods(g, r, 4, y, w - 8, ['#a83030', '#305890', '#308058', '#d8b040', '#604070', '#f0e8d8', '#383848'], [9, 14], 3), px(g, '#7a5030', 4, y, w - 8, 3); // prettier-ignore
    figure(g, 70, 84, '#201410', 1.1);
    figure(g, 154, 84, '#2c1c20', 1.15);
  },
  flower(g, w, h, r) {
    bands(g, w, h, ['#e8f4d8', '#b8d8a8', '#789868']);
    for (let i = 0; i < 15; i++) {
      const x = 8 + i * 13,
        c = pick(r, ['#ff5878', '#ffd048', '#ffffff', '#c878e8', '#ff9048']);
      px(g, '#5878a0', x - 4, 62, 9, 14);
      px(g, '#388048', x, 46, 1, 16);
      for (let k = 0; k < 6; k++) disc(g, c, x - 4 + r() * 9, 40 + r() * 12, 2.4);
    }
    for (let i = 0; i < 24; i++) disc(g, i % 3 ? '#58a060' : '#ffb0c8', 6 + r() * 188, 4 + r() * 16, 5);
    person(g, 100, 70, 40, '#38704c', '#28304c');
  },
  lobby(g, w, h) {
    bands(g, w, h, ['#e8a0c0', '#c86090', '#803868']);
    for (let x = 0; x < w; x += 20) px(g, '#ffd8e8', x, 0, 9, 56);
    px(g, '#48203c', 66, 14, 68, 62);
    px(g, '#ffe8c0', 70, 18, 29, 58);
    px(g, '#ffe8c0', 101, 18, 29, 58);
    disc(g, '#ffd060', 100, 8, 14, 5);
    for (const x of [26, 174]) {
      disc(g, '#3c8a58', x, 44, 13, 15);
      px(g, '#f8f0e8', x - 7, 58, 14, 16);
    }
    px(g, '#a82848', 60, 76, 80, 8);
  },
  gallery(g, w, h) {
    bands(g, w, h, ['#f8f8f4', '#e8e8ec', '#c0c4d0']);
    const F = (x, a, b, c) => {
      px(g, '#282838', x, 14, 44, 38);
      px(g, a, x + 2, 16, 40, 34);
      disc(g, b, x + 22, 32, 12);
      px(g, c, x + 8, 36, 28, 5);
    };
    F(12, '#284890', '#f0d060', '#e85848');
    F(76, '#e8d8c0', '#d83848', '#282838');
    F(140, '#184838', '#f0f0e0', '#58c8a0');
    figure(g, 66, 82, '#383448', 1.1);
    px(g, '#9094a4', 0, 76, w, 8);
  },
  shut(g, w, h) {
    px(g, '#6c7488', 0, 0, w, h);
    for (let y = 0; y < h; y += 5) px(g, y % 10 ? '#7c849a' : '#50586c', 0, y, w, 2);
    px(g, '#e8e0d0', 62, 26, 78, 30);
    TC(g, '本日閉店', 101, 32, '#a02828', 17);
  },
};
const ARCH = ['#ff5a9c', '#ffd048', '#58d0ff', '#8ae06a', '#c888ff'];
const NAMES = {
  mode: ['ハウス・マヌカン', 'ブティック 風', 'ミラベル', 'アトリエ 蒼', 'ルージュ館', 'メゾン 青山'],
  shoes: ['靴の銀星', 'くつ工房 歩', 'シューズ カナリヤ'],
  denim: ['古着 ブルーベル', 'ジーンズ 大陸', '古着屋 線路脇'],
  crepe: ['クレープ こりす', 'クレープ さくらんぼ'],
  records: ['レコード 円盤堂', '中古盤 夜想曲'],
  arcade: ['ゲームセンター 彗星', 'ゲーム キャロル', 'ゲームプラザ 銀河'],
  ramen: ['ラーメン 一心', '中華そば 坂下', 'らーめん 夜鳴き'],
  karaoke: ['カラオケ 夜空', 'カラオケ 歌姫'],
  cafe: ['喫茶 すばる', '珈琲 ノクターン', '喫茶 レモンの木', '珈琲館 琥珀'],
  mart: ['月見ストア', 'ミニマート ほし'],
  books: ['ブックス 山手', '古書 坂の途中'],
  flower: ['花 ひなげし', 'フラワー 小町'],
  gallery: ['ギャラリー 白', '画廊 三日月'],
  shut: ['理容 ナガイ', '鍵と靴 修理', '質 まるや'],
};
/** What stands on the tall signs: [side of the wall, one below the other] */
const TALL = {
  night: ['カラオケ', '焼肉', '麻雀', '居酒屋', 'サウナ', 'ビリヤード', 'ディスコ', '生ビール', '寿司', 'スナック', '占い', '酒場'],
  young: ['古着', 'クレープ', 'レコード', '美容室', '雑貨', 'ブーツ', '輸入盤', '貸スタジオ'],
  calm: ['歯科', '珈琲', '画廊', '洋書', '英会話', '時計', '写真館', '花'],
  hotel: ['空室あり', '月の舟', '竜宮', 'メルヘン', '白鳥の湖', 'お城'],
};
const ROOF = ['夜明珈琲', '銀河電機', '月光石鹸', 'ソーダ 青空', '大鳥観光', '東洋カメラ', '北斗石油', '星見生命'];

const POSTER = [
  // a cold drink on a hot day
  g => {
    bands(g, 120, 168, ['#2060c8', '#38a0e8', '#88e0f0', '#f8f4d8']);
    disc(g, '#fff8c0', 100, 62, 14);
    poly(g, '#e83850', [[40, 50], [78, 50], [84, 150], [34, 150]]); // prettier-ignore
    px(g, '#f8f0e8', 36, 84, 46, 32);
    TC(g, '青空', 59, 92, '#e83850', 18);
    px(g, '#ffffff', 44, 56, 5, 88);
    for (let i = 0; i < 26; i++) disc(g, '#e8ffff', 28 + ((i * 47) % 66), 54 + ((i * 31) % 96), 1.6);
    TC(g, 'ソーダ', 60, 8, '#ffffff', 26);
  },
  // the face with the sunglasses
  g => {
    bands(g, 120, 168, ['#ff4898', '#ff78a8', '#ffb0a8']);
    disc(g, '#2c1838', 58, 62, 44, 50);
    disc(g, '#f8c8a8', 60, 74, 29, 36);
    px(g, '#f8c8a8', 48, 104, 24, 22);
    poly(g, '#28b0c0', [[14, 168], [44, 120], [76, 120], [110, 168]]); // prettier-ignore
    px(g, '#180c28', 32, 62, 25, 15);
    px(g, '#180c28', 63, 62, 25, 15);
    px(g, '#180c28', 56, 65, 8, 3);
    px(g, '#ff70c0', 35, 64, 12, 4);
    px(g, '#58e0ff', 66, 64, 12, 4);
    disc(g, '#d82848', 60, 98, 8, 3);
    poly(g, '#2c1838', [[26, 24], [92, 20], [94, 54], [30, 58]]); // prettier-ignore
    TC(g, '夏の、つづき。', 60, 146, '#ffffff', 14);
  },
  // a tape for the road
  g => {
    bands(g, 120, 168, ['#181038', '#40206c', '#a83890', '#ff8858']);
    for (let i = 0; i < 5; i++) disc(g, '#ffd060', 60, 74, 34 - i * 0.1, 34);
    for (let y = 72; y < 108; y += 8) px(g, '#c84888', 20, y, 80, 3);
    px(g, '#e8e0f0', 18, 96, 84, 48);
    px(g, '#383048', 24, 102, 72, 24);
    for (const x of [44, 76]) (disc(g, '#f8f0ff', x, 114, 8), disc(g, '#383048', x, 114, 3));
    TC(g, 'NIGHT DRIVE', 60, 130, '#c82868', 12);
    TC(g, '真夜中の音', 60, 12, '#ffffff', 20);
  },
  // the picture show
  g => {
    bands(g, 120, 168, ['#0c1c30', '#144058', '#2c8080', '#e8c878']);
    disc(g, '#f8f0d0', 60, 62, 26);
    poly(g, '#0c1420', [[0, 168], [0, 116], [20, 96], [34, 108], [50, 84], [66, 104], [88, 90], [120, 120], [120, 168]]); // prettier-ignore
    figure(g, 46, 142, '#04080c', 1.3);
    figure(g, 74, 142, '#04080c', 1.2);
    TC(g, '最後の', 60, 8, '#f8e8b0', 18);
    TC(g, '夜間飛行', 60, 144, '#ff6848', 22);
  },
  // boots
  g => {
    bands(g, 120, 168, ['#f0e8d8', '#e8d0b0']);
    for (const [x, c] of [
      [22, '#a83020'],
      [62, '#c84828'],
    ]) {
      // prettier-ignore
      px(g, c, x, 46, 24, 72);
      poly(g, c, [[x, 104], [x + 24, 104], [x + 42, 122], [x + 42, 132], [x, 132]]); // prettier-ignore
      px(g, '#3c1810', x, 130, 42, 5);
      px(g, '#e88858', x + 4, 50, 4, 60);
    }
    TC(g, '歩こう、夜を。', 60, 12, '#3c1810', 15);
    TC(g, '靴の銀星', 60, 142, '#a83020', 20);
  },
  // the synthesizer
  g => {
    bands(g, 120, 168, ['#38e0d0', '#2890c0', '#283888']);
    poly(g, '#181828', [[6, 96], [106, 60], [116, 96], [16, 136]]); // prettier-ignore
    for (let i = 0; i < 13; i++) poly(g, i % 3 ? '#f8f8ff' : '#58ffe0', [[16 + i * 7.4, 112 - i * 2.7], [21 + i * 7.4, 110 - i * 2.7], [26 + i * 7.4, 122 - i * 2.8], [21 + i * 7.4, 124 - i * 2.8]]); // prettier-ignore
    for (let i = 0; i < 9; i++) disc(g, ['#ff5878', '#ffd048', '#58ff98'][i % 3], 20 + i * 10, 97 - i * 3.6, 2.4);
    TC(g, '光る音。', 60, 14, '#ffffff', 24);
    TC(g, '銀河電機', 60, 144, '#ffe878', 20);
  },
];

let ART = null;
export const art = () => ART;
/** All of it on to the sheet, a piece at a time */
export function* paint(atlas) {
  const A = (ART = { shop: {}, name: {}, tall: {}, roof: [], poster: [], plate: [], who: [] }),
    r = rng(1985);
  for (const [k, f] of Object.entries(SHOP)) {
    A.shop[k] = atlas.draw(200, 84, (g, w, h) => f(g, w, h, r));
    yield;
  }
  const INKS = [
    { fg: '#fff4e0', bg: '#c02858', frame: '#ffc0d8' },
    { fg: '#1c1430', bg: '#ffe070', frame: '#ff7838' },
    { fg: '#ffffff', bg: '#2048a0', frame: '#80c8ff' },
    { fg: '#e02850', bg: '#fff4e8', frame: '#e02850' },
    { fg: '#80ffe0', bg: '#101c38', frame: '#38c8c0' },
    { fg: '#fff0c8', bg: '#3c1c14', frame: '#d88840' },
    { fg: '#18402c', bg: '#d8f8b8', frame: '#409058' },
  ];
  let n = 0;
  for (const [k, list] of Object.entries(NAMES)) {
    A.name[k] = [];
    for (const s of list) {
      A.name[k].push(atlas.sign(s, { size: 24, pad: 7, ...INKS[n++ % 7] }));
      yield;
    }
  }
  for (const [k, list] of Object.entries(TALL)) {
    A.tall[k] = [];
    for (const s of list) {
      A.tall[k].push(atlas.sign(s, { size: 20, pad: 5, vertical: true, ...INKS[(n += 2) % 7] }));
      yield;
    }
  }
  for (const s of ROOF) {
    A.roof.push(atlas.sign(s, { size: 26, pad: 10, ...INKS[n++ % 5] }));
    yield;
  }
  for (const f of POSTER) {
    A.poster.push(atlas.draw(120, 168, f));
    yield;
  }
  // the boards beside a stair: a business on every floor
  const FLOORS = [['4F 麻雀 東風', '3F スナック 灯', '2F 焼肉 炎', '1F 酒場 とまり木', 'B1 バー 琥珀'], ['5F 英会話 ハロー', '4F 占い 星の間', '3F 美容室 エル', '2F 珈琲 すばる', 'B1 レコード'], ['4F ビリヤード 九', '3F サウナ 坂', '2F 居酒屋 三日月', '1F 立ち食い寿司', 'B1 ディスコ 海王']]; // prettier-ignore
  for (const list of FLOORS) {
    A.plate.push(
      atlas.draw(104, 132, g => {
        px(g, '#100c18', 0, 0, 104, 132);
        list.forEach((s, i) => {
          const [bg, fg] = [['#fff0c8', '#a01c28'], ['#2050a8', '#ffffff'], ['#c82850', '#ffe8f0'], ['#ffd040', '#281810'], ['#104830', '#a8ffc0']][(i + s.length) % 5]; // prettier-ignore
          px(g, bg, 3, 3 + i * 26, 98, 23);
          TC(g, s, 52, 8 + i * 26, fg, 12);
        });
      }),
    );
    yield;
  }
  // the names of the great houses at the crossing
  const big = (s, fg, bg, size, sub) => atlas.sign(s, { fg, bg, frame: fg, size, pad: 12, sub, subSize: 14 });
  A.orbit = big('オービット', '#ffffff', '#d01848', 34);
  yield;
  A.marusei = big('丸星百貨店', '#fff0d0', '#1c2c6c', 34);
  yield;
  A.mirage = big('ミラージュ', '#ffe0ff', '#7820a0', 34);
  yield;
  A.cinema = big('シネマ坂', '#fff8d0', '#a01820', 34);
  yield;
  A.zero = atlas.sign('PLAZA ZERO', { size: 30, pad: 12, fg: '#101830', bg: '#f0f0ff', frame: '#ff58b0' });
  yield;
  A.station = atlas.sign('渋谷駅', { size: 30, pad: 10, fg: '#ffffff', bg: '#186838', frame: '#e8f0e8', sub: 'SHIBUYA', subSize: 14 });
  yield;
  A.harajuku = atlas.sign('原宿駅', { size: 26, pad: 8, fg: '#2c1c14', bg: '#f8ecd0', frame: '#5c3c28', sub: 'HARAJUKU', subSize: 12 });
  yield;
  A.arch = atlas.draw(300, 46, g => {
    px(g, '#fff4f8', 0, 0, 300, 46);
    for (let i = 0; i < 38; i++) disc(g, ARCH[i % 5], 4 + i * 8, i % 2 ? 4 : 42, 5);
    TC(g, '竹下通り', 150, 9, '#e02868', 30);
  });
  yield;
  A.spain = atlas.draw(150, 40, g => {
    px(g, '#1c4888', 0, 0, 150, 40);
    px(g, '#f8f4e8', 3, 3, 144, 34);
    for (let x = 6; x < 144; x += 10) (px(g, '#2860a8', x, 5, 5, 3), px(g, '#e8a030', x, 32, 5, 3));
    TC(g, 'スペイン坂', 75, 11, '#1c4888', 20);
  });
  yield;
  A.gado = atlas.sign('ガード下 横丁', { size: 24, pad: 8, fg: '#ffe8b0', bg: '#981818', frame: '#ffb040' });
  yield;
  A.oil = atlas.sign('北斗石油', { size: 28, pad: 10, fg: '#ffffff', bg: '#c82020', frame: '#ffd030' });
  yield;
  A.diner = atlas.sign('ファミリー食堂 ココナツ', { size: 24, pad: 9, fg: '#fff8e0', bg: '#d85018', frame: '#ffe070' });
  yield;
  A.police = atlas.sign('交番', { size: 20, pad: 6, fg: '#ffffff', bg: '#1c3c88', frame: '#e8d060' });
  yield;
  // blue road signs, as they hang over the street in the city: what lies ahead, and how far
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
  A.way = {};
  for (const [k, rows] of [
    [
      'in',
      [
        ['渋谷', 'Shibuya', '3 km'],
        ['原宿', 'Harajuku', '2 km'],
      ],
    ],
    [
      'mid',
      [
        ['渋谷', 'Shibuya', '1 km'],
        ['新宿', 'Shinjuku', '4 km'],
      ],
    ],
    [
      'up',
      [
        ['道玄坂', 'Dogenzaka'],
        ['新宿', 'Shinjuku', '3 km'],
      ],
    ],
    ['north', [['新宿', 'Shinjuku', '1 km']]],
    ['back', [['六本木', 'Roppongi', '1 km']]],
    [
      'down',
      [
        ['渋谷', 'Shibuya', '2 km'],
        ['六本木', 'Roppongi', '5 km'],
      ],
    ],
  ])
    // prettier-ignore
    ((A.way[k] = way(rows)), yield);
  const street = (jp, en) =>
    atlas.draw(132, 34, g => {
      px(g, '#f4f8f4', 0, 0, 132, 34);
      px(g, '#1c3c78', 2, 2, 128, 30);
      TC(g, jp, 66, 5, '#ffffff', 15);
      TC(g, en, 66, 21, '#c8d8f0', 9);
    });
  A.street = {};
  for (const [k, jp, en] of [['aoyama', '青山通り', 'Aoyama-dori'], ['omote', '表参道', 'Omotesando'], ['cat', '裏通り', 'Back lane'], ['koen', '公園通り', 'Koen-dori'], ['cross', '渋谷駅前', 'Shibuya Sta.'], ['dogen', '道玄坂', 'Dogenzaka'], ['yamate', '山手通り', 'Yamate-dori'], ['jingu', '神宮前', 'Jingumae']]) ((A.street[k] = street(jp, en)), yield); // prettier-ignore
  // paving stones, four by four
  A.pave = atlas.draw(64, 64, g => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const v = 92 + ((r() * 26) | 0);
        px(g, `rgb(${v + 6},${v},${v + 12})`, x * 16, y * 16, 16, 16);
        px(g, '#4a4656', x * 16, y * 16, 16, 1);
        px(g, '#4a4656', x * 16 + (y % 2 ? 8 : 0), y * 16, 1, 16);
      }
  });
  yield;
  // a rail of white pipe, eight metres of it, and a taller steel one for the crossing
  const pipes = (h, bars, col, low) =>
    atlas.draw(160, h, g => {
      g.clearRect(0, 0, 160, h);
      for (const [y, t] of bars) (px(g, col, 0, y, 160, t), px(g, low, 0, y + t - 1, 160, 1));
      for (let x = 2; x < 160; x += 39) (px(g, col, x, 0, 4, h), px(g, low, x + 3, 0, 1, h));
    });
  A.pipe = pipes(18, [[1, 3], [9, 2]], '#e4e0e8', '#8c88a0'); // prettier-ignore
  A.steel = pipes(26, [[0, 3], [11, 2], [19, 2]], '#c8c8d8', '#74748c'); // prettier-ignore
  yield;
  // leaves of the avenue: dark above, warm where the lamps catch them, and a second one with the small lights in it
  for (const [k, dots] of [
    ['leaf', 0],
    ['lit', 46],
  ]) {
    // prettier-ignore
    A[k] = atlas.draw(112, 96, g => {
      g.clearRect(0, 0, 112, 96);
      for (let i = 0; i < 620; i++) {
        const a = r() * 6.283,
          d = Math.sqrt(r()),
          lump = 0.78 + 0.22 * Math.sin(a * 5 + 1),
          x = 55 + Math.cos(a) * d * 52 * lump,
          y = 47 + Math.sin(a) * d * 43 * lump,
          v = Math.min(3, Math.max(0, ((96 - y) / 26 + r() * 1.5 - 0.6) | 0));
        px(g, ['#6c9a4c', '#4a7a44', '#2f5a40', '#1e4038'][3 - v], x, y, 3 + r() * 3, 2 + r() * 2);
      }
      for (let i = 0; i < dots; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i / dots) * 0.86;
        px(g, i % 7 ? '#ffe8a8' : '#ffffff', 55 + Math.cos(a) * d * 50, 47 + Math.sin(a) * d * 41, 2, 2);
      }
    });
    yield;
  }
  // machines, a phone box, bicycles
  A.vend = ['#d02838', '#2868c8', '#f0f0f4'].map((c, k) =>
    atlas.draw(40, 72, g => {
      px(g, c, 0, 0, 40, 72);
      px(g, '#f8fcff', 4, 6, 32, 32);
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 6; x++)
          (px(g, COATS[(x * 3 + y + k) % 9], 6 + x * 5, 8 + y * 10, 3, 7), px(g, '#38b058', 6 + x * 5, 16 + y * 10, 3, 1));
      px(g, '#202030', 6, 54, 28, 10);
      TC(g, 'つめた〜い', 20, 42, k > 1 ? '#2858b0' : '#ffffff', 7);
    }),
  );
  yield;
  A.bikes = atlas.draw(120, 34, g => {
    g.clearRect(0, 0, 120, 34);
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 23,
        c = COATS[(i * 2) % 9];
      for (const w of [x + 5, x + 21])
        for (let a = 0; a < 24; a++) px(g, '#9094a8', w + Math.cos(a / 3.82) * 7, 25 + Math.sin(a / 3.82) * 7, 2, 2);
      poly(g, c, [[x + 4, 26], [x + 10, 12], [x + 14, 12], [x + 8, 26]]); // prettier-ignore
      poly(g, c, [[x + 10, 14], [x + 20, 9], [x + 22, 13], [x + 13, 25]]); // prettier-ignore
      px(g, '#d8d4e0', x + 17, 7, 7, 2);
      px(g, '#201c2c', x + 8, 9, 6, 3);
    }
  });
  yield;
  // people who wait: ten of them, each on a strip of their own
  for (let i = 0; i < 10; i++)
    A.who.push(
      atlas.draw(22, 48, g => {
        g.clearRect(0, 0, 22, 48);
        person(g, 11, 47, 44 - (i % 3) * 2, COATS[i % 9], ['#24284a', '#383040', '#5c5070'][i % 3], ['#1c1420', '#3c2420', '#141828'][i % 3], ['#e0a888', '#c88c70'][i % 2]); // prettier-ignore
        if (i % 4 === 1) px(g, '#f8f0e0', 3, 20, 4, 9); // a bag
        if (i % 4 === 3) px(g, '#ff70a0', 6, 15, 10, 2); // a scarf
      }),
    );
  yield;
}

// ---------------------------------------------------------------- the big screens
const PIC = 256,
  HIGH = 192;
const SHOWS = [
  // a car on the coast road, the sun half down
  g => {
    bands(g, PIC, HIGH, ['#301060', '#7c2088', '#e04888', '#ff8858', '#ffc868'], 0);
    disc(g, '#fff0a0', 150, 104, 44);
    for (let y = 92; y < 150; y += 9) px(g, '#ff7868', 100, y, 100, 3);
    px(g, '#28185c', 0, 128, PIC, 64);
    for (let i = 0; i < 40; i++) px(g, '#ff98a0', 110 + ((i * 37) % 84), 130 + ((i * 13) % 44), 10 + (i % 5) * 3, 1);
    poly(g, '#140c30', [[0, 192], [0, 160], [256, 142], [256, 192]]); // prettier-ignore
    poly(g, '#e8f0ff', [[40, 160], [58, 146], [96, 142], [112, 152], [138, 154], [140, 166], [38, 170]]); // prettier-ignore
    poly(g, '#281c48', [[62, 148], [94, 144], [106, 152], [58, 154]]); // prettier-ignore
    for (const x of [58, 118]) (disc(g, '#100818', x, 168, 9), disc(g, '#a8a8c0', x, 168, 4));
    for (const [x, h] of [
      [214, 92],
      [236, 116],
    ]) {
      // prettier-ignore
      px(g, '#140c30', x, 150 - h * 0.7, 4, h * 0.7);
      for (let a = 0; a < 7; a++) poly(g, '#140c30', [[x + 2, 150 - h * 0.7], [x + Math.cos(a * 0.9) * 26, 146 - h * 0.7 + Math.sin(a * 0.9) * 13], [x + Math.cos(a * 0.9) * 22, 153 - h * 0.7 + Math.sin(a * 0.9) * 13]]); // prettier-ignore
    }
  },
  // a woman in the light of a sign
  g => {
    bands(g, PIC, HIGH, ['#0c1038', '#1c2068', '#4030a0']);
    for (let i = 0; i < 60; i++) disc(g, ['#ff58a8', '#58d8ff', '#ffd060'][i % 3], (i * 71) % PIC, (i * 43) % 150, 2 + (i % 5));
    disc(g, '#180c28', 132, 86, 62, 68);
    disc(g, '#f0b8a0', 136, 96, 40, 50);
    poly(g, '#ff88b0', [[138, 46], [176, 80], [174, 118], [144, 146]]); // prettier-ignore
    px(g, '#f0b8a0', 120, 136, 34, 32);
    poly(g, '#d02058', [[60, 192], [104, 156], [166, 156], [216, 192]]); // prettier-ignore
    poly(g, '#180c28', [[84, 36], [182, 34], [178, 72], [120, 62], [96, 96]]); // prettier-ignore
    for (const x of [116, 152])
      (px(g, '#f8f0ff', x - 8, 90, 17, 7), px(g, '#201038', x - 1, 89, 7, 8), px(g, '#201038', x - 10, 86, 21, 3));
    poly(g, '#e01848', [[120, 126], [135, 121], [150, 126], [135, 133]]); // prettier-ignore
    disc(g, '#ffe070', 88, 118, 5, 9);
  },
  // bubbles
  g => {
    bands(g, PIC, HIGH, ['#0868c0', '#18a0d8', '#58d8e0', '#c0fff0']);
    poly(g, '#f03848', [[92, 26], [164, 26], [172, 180], [84, 180]]); // prettier-ignore
    px(g, '#ffffff', 86, 74, 84, 54);
    TC(g, '青空', 128, 84, '#f03848', 34);
    px(g, '#ffb0b0', 100, 32, 8, 140);
    px(g, '#d8e8f0', 94, 18, 68, 9);
    for (let i = 0; i < 70; i++) {
      const x = (i * 89) % PIC,
        y = (i * 57) % HIGH;
      if (x < 80 || x > 176) (disc(g, '#e8ffff', x, y, 3 + (i % 5)), disc(g, '#58d0e0', x + 1, y + 1, 1 + (i % 5)));
    }
  },
  // the player on the roof
  g => {
    bands(g, PIC, HIGH, ['#080820', '#181848', '#382878', '#a03888']);
    disc(g, '#fff0c8', 72, 62, 38);
    for (let i = 0; i < 16; i++) {
      const h = 26 + ((i * 29) % 46);
      px(g, '#0c0c28', i * 16, HIGH - h, 15, h);
      for (let k = 0; k < 6; k++) if ((i * 7 + k * 3) % 4 === 0) px(g, '#ffd070', i * 16 + 3 + (k % 2) * 6, HIGH - h + 6 + k * 6, 3, 3);
    }
    disc(g, '#04040c', 176, 66, 14, 16);
    poly(g, '#04040c', [[152, 82], [200, 80], [208, 150], [148, 150]]); // prettier-ignore
    poly(g, '#04040c', [[150, 146], [176, 146], [172, 192], [150, 192]]); // prettier-ignore
    poly(g, '#04040c', [[182, 146], [208, 146], [214, 192], [190, 192]]); // prettier-ignore
    poly(g, '#ffc040', [[158, 78], [166, 80], [146, 132], [132, 138], [120, 126], [128, 120], [136, 126]]); // prettier-ignore
    px(g, '#04040c', 160, 60, 10, 6);
  },
  // the cat and the moon
  g => {
    bands(g, PIC, HIGH, ['#142850', '#285088', '#58a0b0']);
    disc(g, '#fff4c8', 160, 82, 62);
    disc(g, '#f0dca0', 180, 66, 13);
    disc(g, '#f0dca0', 142, 106, 9);
    px(g, '#0c1428', 0, 150, PIC, 42);
    for (let x = 0; x < PIC; x += 20) px(g, '#1c2c4c', x, 154, 18, 8);
    disc(g, '#101018', 146, 120, 26, 34);
    disc(g, '#101018', 146, 82, 20, 17);
    poly(g, '#101018', [[128, 78], [130, 54], [142, 70]]); // prettier-ignore
    poly(g, '#101018', [[164, 78], [162, 54], [150, 70]]); // prettier-ignore
    for (const x of [138, 154]) (disc(g, '#ffe048', x, 82, 5, 4), px(g, '#101018', x, 78, 2, 8));
    for (let a = 0; a < 26; a++) disc(g, '#101018', 176 + Math.sin(a / 5) * 14, 148 - a * 2.6, 4);
  },
  // two people and a mirror ball
  g => {
    bands(g, PIC, HIGH, ['#500878', '#a01890', '#f04898', '#ffa088']);
    for (let i = 0; i < 9; i++) poly(g, i % 2 ? 'rgba(255,230,120,.3)' : 'rgba(120,230,255,.3)', [[128, 34], [i * 34 - 20, 192], [i * 34 + 4, 192]]); // prettier-ignore
    disc(g, '#d8e8ff', 128, 34, 24);
    for (let y = 14; y < 56; y += 6) for (let x = 106; x < 152; x += 6) if ((x - 128) ** 2 + (y - 34) ** 2 < 480) px(g, (x + y) % 5 ? '#7888c8' : '#ffffff', x, y, 4, 4); // prettier-ignore
    for (const [x, c, d] of [
      [88, '#18042c', 1],
      [168, '#200834', -1],
    ]) {
      // prettier-ignore
      disc(g, c, x, 90, 13, 15);
      poly(g, c, [[x - 16, 104], [x + 16, 104], [x + 20 * d, 150], [x - 14, 150]]); // prettier-ignore
      poly(g, c, [[x - 12, 148], [x + 2, 148], [x - 10, 192], [x - 22, 192]]); // prettier-ignore
      poly(g, c, [[x + 2, 148], [x + 14, 148], [x + 26, 192], [x + 14, 192]]); // prettier-ignore
      poly(g, c, [[x + 12 * d, 106], [x + 40 * d, 66], [x + 47 * d, 71], [x + 17 * d, 122]]); // prettier-ignore
    }
  },
  // a cup of coffee before the day begins
  g => {
    bands(g, PIC, HIGH, ['#301810', '#603018', '#a86028', '#f0a848']);
    disc(g, '#fff0e0', 128, 158, 86, 16);
    poly(g, '#fff8f0', [[72, 86], [184, 86], [168, 154], [88, 154]]); // prettier-ignore
    disc(g, '#fff8f0', 128, 86, 56, 13);
    disc(g, '#401c0c', 128, 87, 49, 10);
    disc(g, '#8a4820', 118, 85, 22, 4);
    for (let a = 0; a < 30; a++) px(g, '#fff8f0', 182 + Math.sin(a / 9.5) * 22, 98 + a * 1.25, 9, 3);
    for (const x of [104, 128, 152]) for (let y = 0; y < 60; y += 2) px(g, 'rgba(255,244,224,.42)', x + Math.sin(y / 9 + x) * 6, 72 - y, 6, 2); // prettier-ignore
    TC(g, '夜明珈琲', 128, 164, '#5c2410', 24);
  },
  // over the bay at night
  g => {
    bands(g, PIC, HIGH, ['#040818', '#0c1c48', '#285088', '#f08870']);
    for (let i = 0; i < 70; i++) px(g, '#f8f8ff', (i * 97) % PIC, (i * 41) % 104, 1 + (i % 9 === 0), 1);
    poly(g, '#f0f4ff', [[34, 92], [58, 84], [196, 66], [226, 68], [214, 80], [70, 104], [42, 104]]); // prettier-ignore
    poly(g, '#c0c8e8', [[110, 88], [152, 80], [120, 134], [98, 136]]); // prettier-ignore
    poly(g, '#e02848', [[44, 92], [28, 56], [46, 54], [72, 84]]); // prettier-ignore
    for (let i = 0; i < 17; i++) px(g, '#ffd880', 74 + i * 7.4, 88 - i * 1.2, 4, 3);
    for (let i = 0; i < 90; i++) px(g, ['#ffc060', '#ff70a0', '#80e0ff'][i % 3], (i * 67) % PIC, 158 + ((i * 29) % 34), 2 + (i % 3), 2);
  },
];
/** The eight pictures on one sheet of their own. Returns the texture; the page's canvas is not kept */
export function* pictures() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  for (const [i, f] of SHOWS.entries()) {
    g.save();
    g.translate((i % 4) * PIC, (i >> 2) * 256);
    g.beginPath();
    g.rect(0, 0, PIC, 256);
    g.clip();
    g.scale(1, 256 / HIGH);
    f(g);
    g.restore();
    yield;
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  return t;
}
/** Seconds a picture stands, and how long it takes to go over into the next: slowly, so that no screen ever flashes */
export const STAND = 17,
  OVER = 5;
let glass = null;
/** One material for all the screens, kept between visits. uv: the place on the screen, seed: which picture it begins with.
 *  Close by one sees the lamps it is made of; far off they are gone, or they would shimmer */
export const screens = () =>
  (glass ||= Object.assign(
    new THREE.ShaderMaterial({
      uniforms: { ...U, uPics: { value: null } },
      vertexShader: `attribute vec4 fx; varying vec3 vP; varying vec2 vUv; varying float vSeed,vK; void main(){ vUv=uv; vSeed=fx.w; vK=fx.x; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vUv; varying float vSeed,vK; uniform sampler2D uPics; ${GLSL}
      vec3 shot(float n,vec2 q,vec2 dx,vec2 dy){ n=mod(n,8.); vec2 o=vec2(mod(n,4.),1.-floor(n/4.)); q=clamp(q,.006,.994); return textureGrad(uPics,(o+q)/vec2(4.,2.),dx,dy).rgb; }
      void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 I=vP-cameraPosition; float d=length(I); vec2 dx=dFdx(vUv)/vec2(4.,2.),dy=dFdy(vUv)/vec2(4.,2.);
        float t=uTime/${(17 + 5).toFixed(1)}+vSeed*8., n=floor(t), k=smoothstep(${(17 / 22).toFixed(4)},1.,fract(t)); vec3 c=mix(shot(n,vUv,dx,dy),shot(n+1.,vUv,dx,dy),k);
        vec2 g=vUv*vec2(160.,120.),fw=fwidth(g); float near=1.-smoothstep(.25,.7,max(fw.x,fw.y)); vec2 f=abs(fract(g)-.5); c*=mix(1.,1.18*(1.-smoothstep(.3,.5,max(f.x,f.y))*.55),near);
        c*=vK*power(vP); float fg=fogAmt(d,vP.y); gl_FragColor=vec4(mix(c,fogCol(I/d),fg*.35)*mist(d),1.); }`,
    }),
    { userData: { kept: true } },
  ));
export { ROOF, SHOP, TALL, pick };
