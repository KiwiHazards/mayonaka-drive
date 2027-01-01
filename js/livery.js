// Custom paint: two-tone, stripes, a number and up to six stickers. A design is a short list of small whole numbers, kept
// with the car in the save; the code a player copies is the same numbers in text. It is painted into one 512 x 512 picture for
// each car, which the paint shader reads by projecting the body from the left, the right and above (nose and tail have their
// own strip). The data and the painting are pure, so Node can test them; only attach() touches three.js.
import { STICKERS, raster } from './stickers.js';

export const COLOURS = [
  ['White', '#f4efe4'],
  ['Cream', '#f0d9a8'],
  ['Red', '#d0242f'],
  ['Orange', '#f06a1c'],
  ['Amber', '#f5a020'],
  ['Yellow', '#f8d22a'],
  ['Green', '#2f9e52'],
  ['Teal', '#14857f'],
  ['Cyan', '#2cc8e8'],
  ['Blue', '#2458d0'],
  ['Navy', '#141c48'],
  ['Violet', '#6a32b0'],
  ['Pink', '#f0468c'],
  ['Grey', '#787c8c'],
  ['Black', '#100f16'],
  ['Gold', '#c8962c'],
];
export const INK = '#140d19';
export const TWO = ['None', 'Sills', 'Lower half', 'Roof', 'Bonnet', 'Tail', 'Nose', 'Roof and bonnet', 'Patrol'];
/** The last two-tone covers the whole car, white above its colour: only the design of wanted level 10 has it (js/wanted.js) */
export const PATROL = TWO.length - 1;
export const STRIPES = [
  'None',
  'Centre stripe',
  'Twin stripes',
  'Driver stripe',
  'Side line',
  'Double line',
  'Rising stripes',
  'Chequer sill',
  'Sunset lines',
];
export const NUMBER_STYLES = ['Block', 'Roundel', 'Racer'];
export const VIEWS = ['Left side', 'Right side', 'Top'];
export const SIZES = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3];
export const MAX_STICKERS = 6;
export const MAX_NUMBER = 999;
const PPM = 102.4, // canvas pixels a metre
  SIZE = 512;
/** Each view as the player sees it, in canvas pixels */
export const VIEW_SIZE = [
  [512, 128],
  [512, 128],
  [192, 512],
];

export const blank = () => ({ two: [0, 10], stripe: [0, 2], num: null, st: [] });
export const empty = d => !d.two[0] && !d.stripe[0] && !d.num && !d.st.length;
export const copy = d => ({
  two: [...d.two],
  stripe: [...d.stripe],
  num: d.num && { ...d.num },
  st: d.st.map(x => ({ ...x })),
});

// ---------- numbers and text ----------
/** The list that is saved. Null for a design with nothing on it */
export function pack(d) {
  if (empty(d)) return null;
  const a = [d.two[0], d.two[0] ? d.two[1] : 0, d.stripe[0], d.stripe[0] ? d.stripe[1] : 0, d.num ? 1 : 0],
    n = d.num;
  if (n) a.push(n.n, n.style, n.col, n.view, n.u, n.v, n.size, n.turn);
  a.push(d.st.length);
  for (const s of d.st) a.push(s.id, s.view, s.u, s.v, s.size, s.turn + (s.flip ? 16 : 0), s.col);
  return a;
}

/** A design from a saved list, or null if anything at all about it is wrong */
export function unpack(a) {
  if (!Array.isArray(a) || a.length < 6 || a.length > 6 + 8 + MAX_STICKERS * 7) return null;
  let i = 0,
    ok = true;
  const take = max => {
    const v = a[i++];
    if (!Number.isInteger(v) || v < 0 || v > max) ok = false;
    return v;
  };
  const d = blank();
  d.two = [take(TWO.length - 1), take(COLOURS.length - 1)];
  d.stripe = [take(STRIPES.length - 1), take(COLOURS.length - 1)];
  if (take(1) === 1)
    d.num = {
      n: take(MAX_NUMBER),
      style: take(NUMBER_STYLES.length - 1),
      col: take(COLOURS.length - 1),
      view: take(2),
      u: take(255),
      v: take(255),
      size: take(SIZES.length - 1),
      turn: take(15),
    };
  if (d.num?.view === 1) ok = false; // a number is on the doors or on top
  const count = take(MAX_STICKERS);
  for (let k = 0; ok && k < count; k++) {
    const id = take(STICKERS.length - 1),
      view = take(2),
      u = take(255),
      v = take(255),
      size = take(SIZES.length - 1),
      t = take(31),
      col = take(COLOURS.length); // 0 is the sticker's own
    d.st.push({ id, view, u, v, size, turn: t & 15, flip: t >> 4, col });
  }
  return ok && i === a.length && !empty(d) ? d : null;
}

/** For the save: the list again, clean, or null */
export const cleanDesign = a => {
  const d = unpack(a);
  return d && pack(d);
};

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', // no I, L, O or U, so that nothing is mistaken for a digit
  crc = bytes => {
    let c = 0xffff;
    for (const b of bytes) {
      c ^= b << 8;
      for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff;
    }
    return c;
  };
/** Where the number's value stands in the list: it needs two bytes in a code */
const numberAt = a => (a[4] === 1 ? 5 : -1);

/** The code of a saved list: YK, then groups of letters and digits */
export function encode(a) {
  const d = unpack(a);
  if (!d) return '';
  const bytes = [1];
  pack(d).forEach((v, i, all) => (i === numberAt(all) ? bytes.push(v >> 8, v & 255) : bytes.push(v)));
  const c = crc(bytes);
  bytes.push(c >> 8, c & 255);
  let bits = 0,
    n = 0,
    out = '';
  for (const b of bytes) {
    bits = ((bits << 8) | b) & 0xfff;
    n += 8;
    while (n >= 5) out += ABC[(bits >> (n -= 5)) & 31];
  }
  if (n) out += ABC[(bits << (5 - n)) & 31];
  return 'YK-' + out.match(/.{1,5}/g).join('-');
}

/** The saved list a code stands for, or null. Spaces, dashes and small letters do not matter */
export function decode(text) {
  if (typeof text !== 'string' || text.length > 400) return null;
  const t = text.toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (!t.startsWith('YK') || t.length < 10) return null;
  const bytes = [];
  let bits = 0,
    n = 0;
  for (const ch of t.slice(2)) {
    const v = ABC.indexOf(ch);
    if (v < 0) return null;
    bits = ((bits << 5) | v) & 0xfff;
    n += 5;
    if (n >= 8) bytes.push((bits >> (n -= 8)) & 255);
  }
  if (n >= 5 || bits & ((1 << n) - 1)) return null; // a character too many, or something in the spare bits
  if (bytes.length < 9 || bytes[0] !== 1) return null;
  const c = crc(bytes.slice(0, -2));
  if (bytes.at(-2) !== c >> 8 || bytes.at(-1) !== (c & 255)) return null;
  const a = bytes.slice(1, -2);
  if (numberAt(a) >= 0) a.splice(5, 2, a[5] * 256 + a[6]);
  return cleanDesign(a);
}

// ---------- ready-made designs ----------
const st = (id, view, u, v, size, col = 0, turn = 0, flip = 0) => ({ id, view, u, v, size, turn, flip, col });
/** The same place on both sides: u is measured from the nose. mirror: a sticker that points somewhere, turned round with it */
const sides = (id, u, v, size, col = 0, turn = 0, mirror = 0) => [
  st(id, 0, u, v, size, col, turn),
  st(id, 1, 255 - u, v, size, col, (16 - turn) & 15, mirror),
];
const ID = Object.fromEntries(STICKERS.map((s, i) => [s.name, i]));
const num = (n, style, col, view, u, v, size, turn = 0) => ({ n, style, col, view, u, v, size, turn });
const design = (name, jp, two, stripe, st, n = null) => ({ name, jp, d: pack({ two, stripe, num: n, st }) });

export const PRESETS = [
  design('Midnight cruise', '真夜中', [1, 10], [5, 12], [...sides(ID['Midnight'], 122, 150, 3), st(ID['Crescent moon'], 2, 128, 52, 6)]),
  design('Sunset drive', '夕日', [0, 0], [8, 0], [...sides(ID['Palm evening'], 122, 146, 4), st(ID['Palm evening'], 2, 128, 52, 6)]),
  design('Great wave', '大波', [2, 10], [0, 0], [...sides(ID['Great wave'], 110, 146, 4, 0, 0, 1), st(ID['Wave crest'], 2, 128, 52, 6)]),
  design('Jazz bar', 'ジャズ', [3, 14], [4, 15], [...sides(ID['Saxophone'], 112, 150, 4), ...sides(ID['Music notes'], 154, 142, 2, 16)]),
  design(
    'Paper crane',
    '鶴',
    [7, 2],
    [6, 2],
    [...sides(ID['Crane in flight'], 122, 142, 4, 0, 0, 1), st(ID['Paper crane'], 2, 128, 52, 6)],
  ),
  design(
    'Tanuki night',
    '月見',
    [1, 6],
    [4, 1],
    [...sides(ID['Tanuki'], 112, 152, 4), ...sides(ID['Red lantern'], 156, 150, 2), st(ID['Moon and cloud'], 2, 128, 54, 5)],
  ),
  design('Racing 27', '走る', [0, 0], [2, 2], [...sides(ID['Chequered flag'], 174, 154, 2, 0, 0, 1)], num(27, 1, 0, 0, 118, 150, 3)),
  design('Wangan flame', '炎', [4, 14], [0, 0], [...sides(ID['Flame'], 96, 148, 5, 0, 0, 1), st(ID['Lightning'], 2, 128, 52, 6)]),
  design('Last train', '終電', [2, 6], [5, 1], [...sides(ID['Last train'], 122, 140, 4), st(ID['Night city'], 2, 128, 54, 5)]),
  design(
    'Spring night',
    '桜',
    [0, 0],
    [4, 12],
    [
      ...sides(ID['Sakura'], 106, 146, 4),
      ...sides(ID['Sakura'], 140, 166, 2, 1, 2),
      st(ID['Sakura'], 2, 108, 46, 5),
      st(ID['Sakura'], 2, 156, 72, 3, 1, 3),
    ],
  ),
  design('Lucky cat', '招き猫', [3, 2], [5, 15], [...sides(ID['Lucky cat'], 122, 150, 4), st(ID['Daruma'], 2, 128, 52, 6)]),
  design('Night wind', '夜風', [5, 7], [6, 8], [...sides(ID['Night wind'], 112, 148, 4), st(ID['Radio tower'], 2, 128, 52, 5)]),
];

/** Black and white, as a patrol car wears it, with its number in gold on the doors: the prize of wanted level 10, for any car */
export const POLICE = design('Black and white', 'パンダ', [PATROL, 14], [0, 0], [], num(110, 0, 15, 0, 118, 160, 2));
/** What in a saved design is a prize of js/wanted.js: 'design', 'sticker' or null */
export function prizeIn(a) {
  const d = unpack(a);
  if (!d) return null;
  return d.two[0] === PATROL ? 'design' : d.st.some(s => STICKERS[s.id].prize === 'wanted') ? 'sticker' : null;
}

/** The fan club's sponsors whose stickers a design carries */
export const firmsIn = a => (unpack(a)?.st || []).map(s => STICKERS[s.id].prize).filter(p => p && p !== 'wanted');

// ---------- painting ----------
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const abgr = hex => {
  const [r, g, b] = rgb(hex);
  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
};
const PAL = COLOURS.map(c => abgr(c[1])),
  DARK = abgr(INK),
  SUNSET = [abgr('#d0242f'), abgr('#f06a1c'), abgr('#f8d22a')];

/** Two-tone at a point of the body. top: seen from above (y is not known there), else y from the side or an end */
function toned(kind, S, top, x, y, z) {
  const g = S.g,
    roofed = top ? z > g.zt[0] - 0.12 && z < g.zt[1] + 0.14 && Math.abs(x) < g.xt((g.zt[0] + g.zt[1]) / 2) + 0.06 : null;
  switch (kind) {
    case 1:
      return !top && y < 0.42;
    case 2:
      return !top && y < S.C(z) - 0.03;
    case 3:
      return top ? roofed : y > S.Y(z) + 0.015 && z > g.zb[0] - 0.1 && z < g.zb[1] + 0.1;
    case 4:
      return top && z < g.zb[0] - 0.1 && Math.abs(x) < S.W(z) - 0.14;
    case 5:
      return z + (top ? 0 : (y - 0.6) * 0.9) > 1.05;
    case 6:
      return z + (top ? 0 : (0.6 - y) * 0.9) < -1.25;
    case 7:
      return toned(3, S, top, x, y, z) || toned(4, S, top, x, y, z);
  }
  return false;
}
/** The patrol car's two colours: its own below the waist and on the bonnet's and boot's sides, white everywhere else */
const patrol = (S, top, y, z) => (!top && y < S.C(z) - 0.03 ? 1 : 2);

/** The stripe colour at a point, or 0 */
function striped(kind, col, top, end, x, y, z) {
  const c = PAL[col],
    ax = Math.abs(x);
  if (kind >= 1 && kind <= 3) {
    if (!top && !end) return 0;
    if (end && y < 0.3) return 0;
    if (kind === 1) return ax < 0.17 || (ax > 0.205 && ax < 0.235) ? c : 0;
    if (kind === 2) return ax > 0.055 && ax < 0.2 ? c : 0;
    return (x > 0.24 && x < 0.42) || (x > 0.45 && x < 0.49) ? c : 0; // the driver sits on the right
  }
  if (top) return 0;
  switch (kind) {
    case 4:
      return y > 0.52 && y < 0.58 ? c : 0;
    case 5:
      return (y > 0.49 && y < 0.545) || (y > 0.575 && y < 0.6) ? c : 0;
    case 6: {
      if (end && z < 0) return 0;
      const t = y - 0.3 - Math.max(0, z + 0.1) * 0.32;
      return (t > 0 && t < 0.07) || (t > 0.1 && t < 0.145) || (t > 0.175 && t < 0.195) ? c : 0;
    }
    case 7:
      return !end && y > 0.29 && y < 0.41 && z > -0.95 && z < 0.82 && (Math.floor(z / 0.06 + 100) + Math.floor(y / 0.06)) & 1
        ? c
        : !end && y > 0.29 && y < 0.41 && z > -0.95 && z < 0.82
          ? DARK
          : 0;
    case 8:
      return y > 0.585 && y < 0.625 ? SUNSET[2] : y > 0.525 && y < 0.57 ? SUNSET[1] : y > 0.455 && y < 0.51 ? SUNSET[0] : 0;
  }
  return 0;
}

/** Racing digits, 7 wide and 11 high */
const DIGITS = [
  '0111110111111111000111100011110001111000111100011110001111111110111110',
  '0001100001110011111000011000001100000110000011000001100011111101111110',
  '0111110111111110000110000011000011100011100011100011100001111111111111',
  '1111110111111100000110000111011111001111100000111000001111111111111110',
  '0001110001111001101101100110110011011111111111111000011000001100000110',
  '1111111111111111000001100000111111011111100000110000011110111111111100',
  '0011110011111011000001100000111111011111111100011110001111111110111110',
  '1111111111111100000110000110000011000011000001100001100000110000011000',
  '0111110111111111000111100011011111001111101100011110001111111110111110',
  '0111110111111111000111100011111111101111110000011000001101111100111100',
];

/** The number as a sticker: {w, h, px} with 1 main, 2 white, 3 ink */
export function numberRaster(n, style) {
  const text = String(n),
    K = 3,
    lean = style === 2 ? 8 : 0,
    gap = 3,
    tw = text.length * 7 * K + (text.length - 1) * gap,
    th = 11 * K,
    disc = Math.max(tw, th) + 18,
    w = style === 1 ? disc : tw + lean + (style === 2 ? 22 : 6),
    h = style === 1 ? disc : th + 8,
    px = new Uint8Array(w * h),
    ink = new Uint8Array(w * h),
    x0 = style === 1 ? (w - tw) >> 1 : style === 2 ? 18 : 3,
    y0 = (h - th) >> 1;
  for (let i = 0; i < text.length; i++)
    for (let y = 0; y < th; y++)
      for (let x = 0; x < 7 * K; x++)
        if (DIGITS[+text[i]][Math.floor(y / K) * 7 + Math.floor(x / K)] === '1') {
          const X = x0 + i * (7 * K + gap) + x + Math.round(lean * (1 - y / th) - (style === 2 ? 3 : 0));
          ink[(y0 + y) * w + X] = 1;
        }
  const near = (x, y, r) => {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h && ink[(y + j) * w + x + i]) return true;
    return false;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (style === 1) {
        const r = Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2),
          R = w / 2;
        px[i] = ink[i] ? 2 : near(x, y, 2) ? 3 : r > R - 1.5 ? (r > R ? 0 : 3) : r > R - 4 ? 2 : r > R - 5.5 ? 3 : 1;
      } else if (style === 2) {
        px[i] = ink[i] ? 1 : near(x, y, 2) ? 2 : near(x, y, 3) ? 3 : 0;
        // three lines of speed behind
        const row = y - y0;
        if (!px[i] && x < 15 && ((row >= 4 && row < 8) || (row >= 14 && row < 18 && x > 4) || (row >= 24 && row < 28 && x > 8))) px[i] = 1;
      } else px[i] = ink[i] ? 1 : near(x, y, 2) ? 3 : 0;
    }
  return { w, h, px };
}

/** The colours of a placed thing's pixels, by role */
const roles = (main, a, b) => [0, main, PAL[0], DARK, a, b];
const stickerRoles = s => {
  const def = STICKERS[s.id];
  return roles(PAL[s.col ? s.col - 1 : def.m], PAL[def.a], PAL[def.b]);
};
/** A number on a pale colour is drawn in ink instead of white */
const numberRoles = n => {
  const r = roles(PAL[n.col], 0, 0),
    [R, G, B] = rgb(COLOURS[n.col][1]);
  if (n.style === 1 && R * 0.3 + G * 0.6 + B * 0.1 > 150) ((r[2] = DARK), (r[3] = PAL[0]));
  else if (n.style === 2 && R * 0.3 + G * 0.6 + B * 0.1 > 200) r[2] = PAL[2];
  return r;
};

/** Canvas pixel of the point X, Y of a view as the player sees it: left and right side by side rows, the top turned a quarter */
const toCanvas = (view, X, Y) => (view === 2 ? [Y, 448 - X] : [X, Y + view * 128]);

/** Draws raster r, its middle at view point (X, Y) */
function stamp(out, view, r, colour, X, Y, scale, turn, flip) {
  const [vw, vh] = VIEW_SIZE[view],
    a = (turn / 16) * Math.PI * 2,
    c = Math.cos(a),
    s = Math.sin(a),
    reach = (Math.hypot(r.w, r.h) / 2) * scale + 1;
  for (let y = Math.max(0, Math.floor(Y - reach)); y < Math.min(vh, Y + reach); y++)
    for (let x = Math.max(0, Math.floor(X - reach)); x < Math.min(vw, X + reach); x++) {
      const dx = x + 0.5 - X,
        dy = y + 0.5 - Y;
      let i = Math.floor((dx * c + dy * s) / scale + r.w / 2);
      const j = Math.floor((-dx * s + dy * c) / scale + r.h / 2);
      if (i < 0 || j < 0 || i >= r.w || j >= r.h) continue;
      if (flip) i = r.w - 1 - i;
      const p = r.px[j * r.w + i];
      if (!p) continue;
      const [cx, cy] = view === 2 ? [y, 447 - x] : toCanvas(view, x, y);
      out[cy * SIZE + cx] = colour[p];
    }
}

/** The things placed on a design, the number first, so that a sticker put on it shows. A number on view 0 is on both doors, the same place on each */
export const placed = d => {
  const n = d.num;
  if (!n) return d.st;
  return [n, ...(n.view === 0 ? [{ ...n, view: 1, u: 255 - n.u, turn: (16 - n.turn) & 15 }] : []), ...d.st];
};

/**
 * Paints design d for a car of shell S (zt, zb, W, Y, C of js/cars.js Shell) into out, a Uint32Array of 512 x 512:
 * alpha 0 where the car keeps its own paint. rast(i) gives sticker i.
 */
export function paint(d, S, out = new Uint32Array(SIZE * SIZE), rast = raster) {
  out.fill(0);
  const [two, tc] = d.two,
    [sk, sc] = d.stripe;
  const put = (cx, cy, top, end, x, y, z) => {
    let c = sk ? striped(sk, sc, top, end, x, y, z) : 0;
    if (!c && two === PATROL) c = patrol(S, top, y, z) === 1 ? PAL[tc] : PAL[0];
    else if (!c && two && toned(two, S, top, x, y, z)) c = PAL[tc];
    if (c) out[cy * SIZE + cx] = c;
  };
  if (two || sk) {
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 512; i++) {
        const y = 1.35 - (j + 0.5) / PPM,
          z = (i + 0.5) / PPM - 2.5;
        put(i, j, false, false, -0.8, y, z);
        put(i, j + 128, false, false, 0.8, y, -z);
      }
    for (let j = 0; j < 192; j++)
      for (let i = 0; i < 512; i++) put(i, 256 + j, true, false, 0.9375 - (j + 0.5) / PPM, 1, (i + 0.5) / PPM - 2.5);
    // nose in the first half of the strip, tail in the second
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 384; i++)
        put(i, 448 + j, false, true, ((i % 192) + 0.5) / PPM - 0.9375, 1.35 - (j + 0.5) / (PPM / 2), i < 192 ? -2.15 : 2.15);
  }
  for (const s of placed(d)) {
    const [vw, vh] = VIEW_SIZE[s.view],
      number = s.id === undefined;
    stamp(
      out,
      s.view,
      number ? numberRaster(s.n, s.style) : rast(s.id),
      number ? numberRoles(s) : stickerRoles(s),
      (s.u / 255) * vw,
      (s.v / 255) * vh,
      SIZES[s.size],
      s.turn,
      s.flip,
    );
  }
  return out;
}

// ---------- on a car ----------
const HEAD = `uniform sampler2D uDesign; uniform float uDesignOn; vec3 designDx, designDy;
vec3 designed(vec3 base){
  if(uDesignOn<.5) return base;
  if(abs(vO.x)<.15&&length(vO.yz)<.34) return base; // the wheels wear the same material
  vec3 n=normalize(vOn), a=abs(n); vec2 p; vec2 gx, gy;
  if(a.x>=a.y&&a.x>=a.z){ float s=vO.x<0.?1.:-1.; p=vec2((s*vO.z+2.5)*102.4, clamp((1.35-vO.y)*102.4,.5,127.5)+(s>0.?0.:128.));
    gx=vec2(s*designDx.z,-designDx.y)*102.4; gy=vec2(s*designDy.z,-designDy.y)*102.4; }
  else if(n.y>0.&&n.y>=a.z*.7){ p=vec2((vO.z+2.5)*102.4, 256.+clamp((.9375-vO.x)*102.4,.5,191.5));
    gx=vec2(designDx.z,-designDx.x)*102.4; gy=vec2(designDy.z,-designDy.x)*102.4; }
  else { p=vec2(clamp((vO.x+.9375)*102.4,.5,191.5)+(n.z>0.?192.:0.), 448.+clamp((1.35-vO.y)*51.2,.5,63.5));
    gx=vec2(designDx.x*102.4,-designDx.y*51.2); gy=vec2(designDy.x*102.4,-designDy.y*51.2); }
  vec4 t=textureGrad(uDesign,p/512.,gx/512.,gy/512.);
  vec3 c=t.rgb/max(t.a,1e-4); c*=1.-.3*c; // as the paint itself is toned down
  return mix(base,c*mix(vC,vec3(1.),.75),t.a); }
`;

/** Lets one car material wear a design. Done only when a car first gets one, so that other cars compile as they always did */
function wear(THREE, m) {
  if (m.uniforms.uDesign) return m.uniforms;
  const swap = (key, a, b) => {
    if (!m[key].includes(a)) throw new Error('design patch no longer matches: ' + a);
    m[key] = m[key].replace(a, b);
  };
  swap('vertexShader', 'varying vec3 vP,vN,vC,vO;', 'varying vec3 vP,vN,vC,vO,vOn;');
  swap('vertexShader', 'vC=tint;', 'vOn=normal; vC=tint;');
  swap('fragmentShader', 'varying vec3 vP,vN,vC,vO;', 'varying vec3 vP,vN,vC,vO,vOn;');
  swap('fragmentShader', 'alb=vC*uPaint;', 'alb=designed(vC*uPaint);');
  swap('fragmentShader', 'void main(){', HEAD + 'void main(){ designDx=dFdx(vO); designDy=dFdy(vO);');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.flipY = false;
  tex.premultiplyAlpha = true;
  tex.anisotropy = 4;
  m.uniforms.uDesign = { value: tex };
  m.uniforms.uDesignOn = { value: 0 };
  m.needsUpdate = true;
  return m.uniforms;
}

/** Gives car model h (js/fleet.js) setDesign(list): the saved list, or nothing to take the design off */
export function attach(THREE, h) {
  let u = null,
    image = null,
    shown = '';
  h.setDesign = list => {
    const key = list ? list.join() : '';
    if (key === shown) return;
    shown = key;
    const d = list && unpack(list);
    if (!d) {
      if (u) u.uDesignOn.value = 0;
      return;
    }
    u ||= wear(THREE, h.parts.skin);
    const canvas = u.uDesign.value.image,
      g = canvas.getContext('2d');
    image ||= g.createImageData(SIZE, SIZE);
    paint(d, h.parts.S, new Uint32Array(image.data.buffer));
    g.putImageData(image, 0, 0);
    u.uDesign.value.needsUpdate = true;
    u.uDesignOn.value = 1;
  };
}
