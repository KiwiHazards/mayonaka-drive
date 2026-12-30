// The houses of Asakusa: wooden fronts of two storeys under tiled eaves, white storehouses, narrow shop houses, the units of the shopping
// street with their painted shutters, the red gate, the hall, the pagoda, the public bath, boats, trees. Drawn in a lot's own frame, as
// downtown's quarters are (js/districts/quarters/common.js): x along the street, +z out to the road, y = 0 the pavement, the front wall at
// z = 0. A context c = {A: what is painted (asakusa-paint.js), m: solid, d: small things only seen from near, g: light in the air, w, D, r}.
import { pick } from '../kit.js';
import * as K from './quarters/common.js';

const { PI, min, max, round, sin, cos } = Math,
  Q = PI / 2;
/** Draw in a frame standing in the current one */
export function into(c, x, y, z, ry, fn) {
  for (const k of [c.m, c.d, c.g]) k.move(x, y, z, ry);
  fn();
  for (const k of [c.m, c.d, c.g]) k.pop();
}
const next = K.cycler();
const between = (r, [a, b]) => a + r() * (b - a);
/** A painted thing that is lit by the lamps, not by itself */
const face = (m, rect, x0, y0, x1, y1, z, tint = '#ffffff', e = 0) =>
  m.set(tint, e, 0.1, 8).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], rect.uv);
/** The same over a long wall: the picture again and again, each `step` metres wide */
function wall(m, rect, x0, y0, x1, y1, z, step, tint, e) {
  const n = max(1, round((x1 - x0) / step)),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) face(m, rect, x0 + i * w, y0, x0 + (i + 1) * w, y1, z, tint, e);
}
/** A slope of tiles from the eave (y0, z0) up to (y1, z1), seen from outside; with its dark underside and a thick edge */
export function tiles(c, x0, x1, y0, z0, y1, z1, { tint = '#c8cce8', step = 3.4, flip = false } = {}) {
  const { m, A } = c,
    n = max(1, round((x1 - x0) / step)),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w,
      b = a + w;
    m.set(tint, 0.06, 0.35, 8);
    flip
      ? m.quad([b, y0, z0], [a, y0, z0], [a, y1, z1], [b, y1, z1], A.tile.uv)
      : m.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], A.tile.uv);
  }
  const x = (x0 + x1) / 2,
    len = x1 - x0;
  m.set('#4a2e22', 0.1);
  flip
    ? m.quad([x0, y0 - 0.06, z0], [x1, y0 - 0.06, z0], [x1, y1 - 0.1, z1], [x0, y1 - 0.1, z1])
    : m.quad([x1, y0 - 0.06, z0], [x0, y0 - 0.06, z0], [x0, y1 - 0.1, z1], [x1, y1 - 0.1, z1]);
  m.set('#585e80', 0.06, 0.3).box(x, y0 - 0.1, z0, len, 0.14, 0.12, '');
}
/** A gable roof whose ridge runs along x */
function gable(c, w, y, D, rise, out = 0.7, tint = '#c8cce8') {
  const { m } = c,
    a = -w / 2 - 0.12,
    b = w / 2 + 0.12,
    mid = -D / 2;
  tiles(c, a, b, y, out, y + rise, mid, { tint });
  tiles(c, a, b, y, -D - 0.4, y + rise, mid, { tint, flip: true });
  m.set('#767ca4', 0.06, 0.3).box(0, y + rise - 0.08, mid, b - a, 0.3, 0.34, '');
  for (const x of [a, b]) m.box(x, y + rise - 0.08, mid, 0.2, 0.62, 0.5, '');
  m.set('#5a4438', 0.06);
  for (const x of [-w / 2, w / 2])
    x < 0 ? m.tri([x, y, -D], [x, y, 0], [x, y + rise, mid]) : m.tri([x, y, 0], [x, y, -D], [x, y + rise, mid]);
}
const LIT = ['#ff5a30', '#ffc070', '#ff8040', '#fff0c8'];
/** A long paper lantern with a word on it, seen from three sides */
export function paperLamp(c, x, y, z, h, rect, e = 1.3) {
  const w = (h * rect.w) / rect.h / 1.25,
    { m } = c;
  m.set('#ffffff', e, 0, 1, 0.3);
  m.quad([x - w / 2, y, z + w / 2], [x + w / 2, y, z + w / 2], [x + w / 2, y + h, z + w / 2], [x - w / 2, y + h, z + w / 2], rect.uv);
  m.quad([x + w / 2, y, z + w / 2], [x + w / 2, y, z - w / 2], [x + w / 2, y + h, z - w / 2], [x + w / 2, y + h, z + w / 2], rect.uv);
  m.quad([x - w / 2, y, z - w / 2], [x - w / 2, y, z + w / 2], [x - w / 2, y + h, z + w / 2], [x - w / 2, y + h, z - w / 2], rect.uv);
  m.set('#181018')
    .box(x, y + h, z, w * 0.8, 0.07, w * 0.8, '')
    .box(x, y - 0.06, z, w * 0.8, 0.07, w * 0.8, '');
}

/** How each part of town builds. w: width of a lot, kinds: which houses stand there, shut: how many shops are shut */
export const STYLE = {
  start: { w: [7, 11], kinds: ['wood', 'shop', 'shop', 'tower', 'kura'], shut: 0.7, h: [9, 17] },
  lanes: { w: [5.4, 8.6], kinds: ['wood', 'wood', 'wood', 'kura', 'shop'], shut: 0.6, h: [8, 10] },
  avenue: { w: [8, 12], kinds: ['shop', 'tower', 'shop', 'wood'], shut: 0.35, h: [12, 22] },
  south: { w: [6, 9.4], kinds: ['wood', 'shop', 'wood', 'tower', 'kura'], shut: 0.45, h: [9, 14] },
  river: { w: [8, 13], kinds: ['tower', 'wood', 'kura', 'shop', 'tower'], shut: 0.6, h: [12, 26] },
  tower: { w: [10, 15], kinds: ['tower', 'shop', 'tower', 'wood'], shut: 0.5, h: [14, 30] },
};
const OPEN = ['izakaya', 'sembei', 'noodles', 'sweets', 'cloth', 'toys', 'izakaya', 'fans'];

/** The street level of any house: an open shop, or a painted shutter under a lamp, or a lattice */
function shopfront(c, wide, h, shut) {
  const { m, A, r } = c,
    x0 = -wide / 2,
    x1 = wide / 2;
  if (!shut) {
    const kind = next(OPEN);
    K.recess(c, wide, h, 1.3, A.shop[kind], { wall: '#6a4430', floor: '#5a4030', ceil: '#d8a868', e: 1.05 });
    K.plate(c, next(A.name[kind]), 0, h + 0.1, 0.16, 0.72, { e: 1.05, max: wide });
    if (kind === 'izakaya' || kind === 'noodles') {
      const t = A.noren[kind === 'noodles' ? 2 : 0];
      for (let i = -1; i <= 1; i += 2) K.panel(m, t, i * wide * 0.24 - 1, h - 0.86, i * wide * 0.24 + 1, h - 0.16, 0.05, 0.62);
      for (let i = 0; i < 3; i++) K.lantern(m, x0 + 0.5 + i * 0.62, h - 0.9, 0.55, 0.2, 0.62, '#ff4a26', 1.5);
    }
    K.pool(c.g, 0, 1.4, wide + 1.5, 4.6, '#ffb870', 0.24, 0.05);
    return true;
  }
  if (r() < 0.62 || wide > 7.5) {
    // shutters, side by side, each with a picture
    const n = max(1, round(wide / 4)),
      w = wide / n,
      lit = 0.34;
    for (let i = 0; i < n; i++) K.panel(m, next(A.shutter), x0 + i * w + 0.08, 0, x0 + (i + 1) * w - 0.08, h, -0.06, lit, 1, 0);
    for (let i = 0; i <= n; i++) m.set('#5a5464', 0.04, 0.3).box(x0 + i * w, 0, 0, 0.14, h, 0.14, 'd');
    K.plate(c, next(A.name.shut), 0, h + 0.1, 0.16, 0.7, { e: 0.6, max: wide });
    m.set('#ffe0a8', 3.4).box(0, h + 0.98, 0.5, min(2.4, wide * 0.5), 0.07, 0.12, '');
  } else {
    const k = wide * (0.5 + r() * 0.16);
    wall(m, A.board, x0, 0, x1, h, -0.02, 3);
    K.panel(m, A.lattice, x0 + 0.3, 0.5, x0 + k, h - 0.3, 0.03, 0.8);
    m.set('#28160f', 0.05).box(x0 + k + 1.05, 0, 0.03, 1.5, h - 0.4, 0.08, 'd');
    K.panel(m, A.paper[1], x0 + k + 0.4, 0.4, x0 + k + 1.7, h - 0.55, 0.08, 0.72);
    paperLamp(c, x0 + k + 0.16, h - 1.5, 0.42, 0.8, A.lamp[2], 1.4);
  }
  return false;
}
/** A house of wood: shop below, an eave, paper windows behind a rail above, a roof of tiles */
function wooden(c, Z) {
  const { m, d, w, r, A } = c,
    D = c.D,
    h = 2.75,
    y1 = 3.9,
    y2 = y1 + 2.5 + r() * 0.35,
    shut = r() < Z.shut,
    open = shopfront(c, w - 0.6, h, shut);
  m.set('#5c4034', 0.05);
  for (const s of [-1, 1]) m.box(s * (w / 2 - 0.15), 0, -0.6, 0.3, y1, 1.24, 'fdt');
  m.box(0, h + 0.86, -0.1, w, y1 - h - 0.8, 0.2, 'ftd');
  m.set('#46342e', 0.04).box(0, 0, -(D + 1.3) / 2, w, y2, D - 1.3, 'bdt');
  // the eave over the pavement
  tiles(c, -w / 2 - 0.05, w / 2 + 0.05, y1 - 0.05, 1.05, y1 + 0.62, -0.02);
  for (let x = -w / 2 + 0.4; x < w / 2; x += 0.8) d.set('#4a2e22', 0.08).box(x, y1 - 0.2, 0.5, 0.08, 0.1, 1, 'd');
  // above it: boards, a long paper window, a rail to hang the bedding on
  const b = y1 + 0.5;
  m.set('#4c362c', 0.05).box(0, b, -0.62, w, y2 - b, 1.2, 'fd');
  wall(m, A.board, -w / 2, b, w / 2, y2, 0, 3);
  const win = pick(r, A.paper),
    ww = w - 1.5;
  K.panel(m, win, -ww / 2, b + 0.34, ww / 2, y2 - 0.32, 0.03, 0.95);
  m.set('#3c261c', 0.06)
    .box(0, b + 0.95, 0.42, ww + 0.5, 0.07, 0.07, '')
    .box(0, b + 0.3, 0.3, ww + 0.5, 0.08, 0.5, '');
  for (let x = -ww / 2 - 0.2; x <= ww / 2 + 0.2; x += 0.42) d.set('#3c261c', 0.06).box(x, b + 0.36, 0.42, 0.045, 0.6, 0.045, 'd');
  gable(c, w, y2, D, 1.7 + r() * 0.5, 0.75, pick(r, ['#c8cce8', '#b0b8d8', '#d0c8d8', '#a8b8c8']));
  if (r() < 0.45) paperLamp(c, (r() < 0.5 ? -1 : 1) * (w / 2 - 0.5), y1 - 1.35, 0.8, 0.95, pick(r, A.lamp), 1.5);
  return { open, h: y2 + 2 };
}
/** A storehouse with thick white walls, black tiles set in lozenges round its foot, one small window with heavy doors */
function storehouse(c) {
  const { m, d, w, r, A } = c,
    D = c.D,
    H = 6.6;
  m.set('#e4e0e4', 0.05, 0.1).box(0, 0, -D / 2, w, H, D, 'dt');
  m.set('#30344c', 0.03, 0.25).box(0, 0, 0.03, w + 0.06, 1.9, 0.1, 'd');
  for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.62) for (let y = 0.1; y < 1.7; y += 0.6) d.set('#e8e4ec', 0.07).bar([x, y, 0.1], [x + 0.56, y + 0.56, 0.1], 0.07).bar([x + 0.56, y, 0.1], [x, y + 0.56, 0.1], 0.07); // prettier-ignore
  for (const x of w > 7 ? [-w / 4, w / 4] : [0]) {
    m.set('#c8c2c8', 0.06).box(x, 3.6, 0.06, 1.9, 1.7, 0.14, 'd');
    K.panel(m, A.paper[r() < 0.6 ? 0 : 2], x - 0.45, 3.8, x + 0.45, 5.1, 0.15, 1);
    for (const s of [-1, 1]) m.set('#f0ecf0', 0.05).box(x + s * 1.02, 3.68, 0.3, 0.16, 1.54, 0.7, 'd').set('#28304c', 0.04).box(x + s * 1.02, 3.8, 0.66, 0.18, 1.3, 0.04, 'd'); // prettier-ignore
  }
  m.set('#2c2430', 0.05).box(0, 0, 0.1, 2.2, 2.5, 0.2, 'd');
  paperLamp(c, -1.5, 1.6, 0.4, 0.9, A.lamp[0], 1.4);
  gable(c, w, H, D, 2.1, 0.6, '#a8b0cc');
  return { open: false, h: H + 2 };
}
/** A house of concrete, three to seven storeys, with a shop, its tall sign and its balconies */
function plain(c, Z, tall) {
  const { m, d, w, r, A } = c,
    D = c.D,
    H = tall ? between(r, [max(11, Z.h[0]), Z.h[1]]) : between(r, [8.6, min(13, Z.h[1])]),
    tint = pick(r, ['#8a7a70', '#a89888', '#6a6478', '#94847c', '#5c6474', '#b0a090', '#7a5c54']),
    open = shopfront(c, w - 0.7, 2.9, r() < Z.shut),
    y1 = 3.9;
  m.set(tint, 0.06);
  for (const s of [-1, 1]) m.box(s * (w / 2 - 0.175), 0, -0.6, 0.35, 3, 1.24, 'fdt');
  m.box(0, 3, -0.6, w, 0.9, 1.24, 'ftd');
  m.box(0, 0, -(D + 1.3) / 2, w, 3.9, D - 1.3, 'bdt');
  m.building(0, y1, -D / 2 - 0.01, w, H - y1, D, { wall: tint, style: pick(r, [0, 4, 0, 1]), seed: r(), bright: 1.1, cw: 2.7, fh: 3, skip: 'f' }); // prettier-ignore
  if (r() < 0.6)
    K.awning(c, 0, 3, w - 0.8, 1.1, 0.5, pick(r, [['#b02838', '#f8f0e0'], ['#28508c', '#f8f0e0'], ['#387058', '#f8f0e0'], ['#c87828', '#f8f0e0']]), open ? 0.26 : 0.12); // prettier-ignore
  else m.set(tint, 0.14).box(0, y1 - 0.02, 0.16, w, 0.2, 0.36, 'f');
  if (r() < (tall ? 0.85 : 0.5)) {
    const t = next(A.tall),
      h = min(1.2 * (t.h / t.w), H - 5.4, 4);
    if (h > 1.6)
      K.blade(c, t, (r() < 0.5 ? -1 : 1) * (w / 2 - 0.3), 4.4, h, { e: 1.25, col: pick(r, ['#ff6a48', '#ffb050', '#58b8f0']), halo: 0.14 });
  }
  if (r() < 0.4) K.services(c, w / 2 - 0.3, H, -0.05, r);
  K.rooftop(c, 0, H, w, D, r, false);
  // washing on the roof, now and then
  if (r() < 0.3) for (let i = 0; i < 4; i++) d.set(pick(r, ['#e8e4dc', '#6888b8', '#c86870']), 0.05).box(-1.4 + i * 0.9, H + 1.3, -1.6, 0.6, 0.9, 0.04, ''); // prettier-ignore
  return { open, h: H };
}
/** One lot of a street */
export function house(c, Z) {
  const { m, d, A, r, w } = c,
    kind = w > 10 && r() < 0.6 ? 'tower' : next(Z.kinds),
    q = kind === 'wood' ? wooden(c, Z) : kind === 'kura' ? storehouse(c) : plain(c, Z, kind === 'tower');
  // what stands before it: pots of flowers, a machine, a bench, a banner, a poster
  const x = (r() < 0.5 ? -1 : 1) * (w / 2 - 1.1);
  if (r() < 0.42) d.set('#ffffff', 0.05, 0, 8.25).sign(A.pots, x * 0.6, 0, 0.42, 2.4, 1, true);
  if (r() < 0.16) {
    m.set('#30303c', 0.03).box(x, 0, 0.42, 1.06, 1.92, 0.66, 'fd');
    m.set('#ffffff', 1.1, 0, 1).sign(pick(r, A.vend), x, 0.04, 0.77, 1, 1.82);
    K.pool(c.g, x, 1.4, 2.6, 2.4, '#d0e4ff', 0.24, 0.05);
  } else if (r() < 0.2) {
    const b = pick(r, A.banner);
    d.set('#4a4a58').cyl(x, 0, 0.7, 0.03, 0.03, 2.6, 5, false);
    d.set('#ffffff', 0.28, 0, 8).sign(b, x + 0.32, 0.6, 0.7, 0.5, 2, true);
  } else if (!q.open && r() < 0.3) K.panel(m, pick(r, A.poster), x - 0.4, 1, x + 0.4, 2.13, 0.12, 0.5);
  return q;
}
/** A shop of the shopping street: low, red posts, a green roof, a shutter with its picture, a white lantern at each post */
export function unit(c, i) {
  const { m, d, g, w, A, r } = c,
    open = i % 7 === 3,
    h = 2.7,
    wide = w - 0.4;
  if (open) shopfront(c, wide, h, false);
  else {
    K.panel(m, next(A.shutter), -wide / 2, 0, wide / 2, h, -0.06, 0.44);
    K.plate(c, next(A.name.shut), 0, h + 0.1, 0.16, 0.66, { e: 0.75, max: wide - 0.4 });
    m.set('#ffe2b0', 3.6).box(0, h - 0.06, 0.34, wide * 0.55, 0.06, 0.1, '');
    K.pool(g, 0, 0.9, w, 3, '#ffcf98', 0.13, 0.05);
  }
  m.set('#b82420', 0.16, 0.2);
  for (const s of [-1, 1]) m.box(s * (w / 2 - 0.1), 0, -0.3, 0.24, 3.7, 0.9, 'fd');
  m.box(0, 3.5, 0.02, w, 0.34, 0.3, 'f');
  m.set('#e8b850', 0.3, 0.3).box(0, 3.84, 0.05, w, 0.08, 0.34, 'f');
  m.set('#3c3444', 0.04).box(0, 0, -3.1, w, 4.4, 4.6, 'bdt');
  // the eave of copper gone green, and the upper storey set back
  tiles(c, -w / 2, w / 2, 3.72, 1.15, 4.4, -0.1, { tint: '#88d8b8' });
  m.set('#e8dcc4', 0.09).box(0, 4.4, -1.5, w, 1.5, 0.3, 'fd');
  K.panel(m, A.paper[i % 3 === 1 ? 3 : 2], -w / 2 + 0.6, 4.7, w / 2 - 0.6, 5.6, -1.33, 0.75);
  tiles(c, -w / 2, w / 2, 5.8, -0.6, 7, -3.2, { tint: '#88d8b8' });
  m.set('#a8e8c8', 0.08, 0.3).box(0, 6.95, -3.2, w, 0.24, 0.3, '');
  paperLamp(c, -w / 2 + 0.02, 2.34, 0.72, 1.02, A.lamp[i % 2 ? 1 : 0], 1.5);
  if (r() < 0.2) d.set('#ffffff', 0.05, 0, 8.25).sign(A.pots, 0, 0, 0.5, 2.2, 0.9, true);
}
/** The red gate over the street with the great lantern in the middle of it. The frame: the middle of the road, +z to whoever comes */
export function gate(c, w) {
  const { m, g, A } = c,
    red = '#c8281c',
    X = [w + 0.95, w + 5.6],
    top = 10.4;
  for (const s of [-1, 1]) {
    for (const x of X)
      for (const z of [-2.6, 2.6]) {
        m.set('#a8a0a8', 0.03, 0.3).cyl(s * x, 0, z, 0.78, 0.62, 0.45, 12);
        m.set(red, 0.2, 0.35).cyl(s * x, 0.45, z, 0.46, 0.44, top - 0.45, 12, false);
        m.set('#e8b850', 0.3, 0.4)
          .cyl(s * x, 0.5, z, 0.49, 0.49, 0.3, 12, false)
          .cyl(s * x, top - 0.6, z, 0.5, 0.5, 0.3, 12, false);
      }
    // the bays at the sides, where the two guardians stand behind a lattice
    const x = (s * (X[0] + X[1])) / 2;
    m.set('#7a1814', 0.12).box(x, 0, 0, X[1] - X[0] - 0.8, 7, 3.4, 'd');
    for (const z of [1, -1]) {
      into(c, x, 0, z * 1.74, z > 0 ? 0 : PI, () => {
        m.set('#3c1410', 0.05).quad([-1.55, 1, 0], [1.55, 1, 0], [1.55, 5.6, 0], [-1.55, 5.6, 0]);
        // a figure in green and gold, one arm up
        m.set(s * z > 0 ? '#58b088' : '#b06048', 0.5, 0.3)
          .cyl(0, 1.3, 0.1, 0.9, 0.5, 2, 9)
          .cyl(0, 3.2, 0.1, 0.42, 0.36, 0.75, 9);
        m.set('#f0c050', 0.7, 0.4)
          .cyl(0, 3.95, 0.1, 0.5, 0.08, 0.5, 9)
          .bar([0.4, 2.9, 0.2], [1.1, 4.3, 0.2], 0.24, 6)
          .bar([-0.4, 2.9, 0.2], [-1.15, 2.3, 0.2], 0.24, 6);
        m.set('#d8a040', 0.25);
        for (let q = -1.5; q <= 1.5; q += 0.375) m.box(q, 1, 0.62, 0.07, 4.6, 0.07, '');
        for (const y of [1, 2.5, 4, 5.5]) m.box(0, y, 0.62, 3.1, 0.1, 0.09, '');
        m.set('#ffca80', 4).box(0, 5.55, 0.4, 1.8, 0.07, 0.12, '');
      });
      paperLamp(c, x, 7.1, z * 2.3, 1.9, A.lamp[2], 1.4);
    }
  }
  // beams across, painted ends, the board with the temple's name
  const W = 2 * X[1] + 1.6;
  for (const z of [-2.6, 2.6]) {
    m.set(red, 0.22, 0.3)
      .box(0, top - 0.7, z, W, 0.75, 0.6, '')
      .box(0, top - 2, z, W - 0.6, 0.5, 0.45, '');
    m.set('#e8b850', 0.45, 0.4).box(0, top - 0.02, z, W + 0.3, 0.12, 0.7, '');
    for (let x = -W / 2 + 0.8; x < W / 2; x += 1.55) m.set('#387858', 0.22).box(x, top + 0.1, z, 0.7, 0.34, 0.9, '').set('#f4ecd8', 0.3).box(x, top + 0.1, z + Math.sign(z) * 0.46, 0.6, 0.3, 0.05, ''); // prettier-ignore
  }
  m.set('#6a1814', 0.14).box(0, top + 0.4, 0, W - 0.4, 0.5, 5, '');
  into(c, 0, 0, 0, 0, () => {
    for (const z of [1, -1])
      m.move(0, 0, 0, z > 0 ? 0 : PI)
        .set('#ffffff', 0.95, 0, 1)
        .sign(A.gate, 0, top - 1.5, 2.95, 4.2)
        .pop();
  });
  // the roof: two slopes that swing out at the eaves, ridge with its ends turned up
  for (const z of [1, -1]) {
    const L = W / 2 + 1.7;
    into(c, 0, 0, 0, z > 0 ? 0 : PI, () => {
      tiles(c, -L, L, top + 0.85, 5.1, top + 1.75, 3, { tint: '#b8c0dc' });
      tiles(c, -L + 0.2, L - 0.2, top + 1.75, 3, top + 4.3, 0, { tint: '#b8c0dc' });
      m.set('#e87048', 0.24).box(0, top + 0.72, 4.7, 2 * L - 0.6, 0.12, 0.3, '');
    });
  }
  m.set('#8088a8', 0.08, 0.3).box(0, top + 4.2, 0, W + 2.6, 0.6, 0.6, '');
  for (const s of [-1, 1]) {
    m.set('#e8c060', 0.35, 0.4).box(s * (W / 2 + 1.1), top + 4.4, 0, 0.5, 1.3, 0.55, '');
    m.set('#7a2018', 0.16);
    const x = s * (W / 2 + 0.4);
    s > 0
      ? m.tri([x, top + 0.9, 3.4], [x, top + 0.9, -3.4], [x, top + 4, 0])
      : m.tri([x, top + 0.9, -3.4], [x, top + 0.9, 3.4], [x, top + 4, 0]);
  }
  greatLantern(c, 0, 5.1, 0, 1.75, 3.9);
  K.halo(g, 0, 7, 3.4, 13, 9, '#ff6a38', 0.13);
  K.halo(g, 0, 7, -3.4, 13, 9, '#ff6a38', 0.13, PI);
  K.pool(g, 0, 0, 11, 11, '#ff7a48', 0.16, 0.05);
}
/** The great lantern: a barrel of red paper with its name, black hoops with gold round both ends */
export function greatLantern(c, x, y, z, R, H) {
  const { m, A } = c,
    n = 20,
    U = A.great.uv,
    ring = [0.74, 0.93, 1, 1, 0.93, 0.74];
  m.set('#ffffff', 1.25, 0, 1, 0.3);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 5; k++) {
      const p = (q, j) => {
          const a = (q / n) * 2 * PI + PI / 4;
          return [x + sin(a) * R * ring[j], y + 0.35 + (j / 5) * (H - 0.7), z + cos(a) * R * ring[j]];
        },
        u = q => U[0] + ((U[2] - U[0]) * q) / n,
        v = j => U[1] + ((U[3] - U[1]) * j) / 5;
      m.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), [u(i), v(k), u(i + 1), v(k + 1)]);
    }
  for (const [q, t] of [
    [0, 0],
    [H - 0.42, 1],
  ]) {
    m.set('#17121a', 0.05, 0.4).cyl(x, y + q, z, R * 0.8, R * 0.8, 0.42, 20);
    m.set('#e8b850', 0.7, 0.5).cyl(x, y + q + (t ? 0.02 : 0.3), z, R * 0.83, R * 0.83, 0.1, 20, false);
  }
  m.set('#ff9050', 1.6).quad(
    [x - R * 0.6, y - 0.01, z - R * 0.6],
    [x + R * 0.6, y - 0.01, z - R * 0.6],
    [x + R * 0.6, y - 0.01, z + R * 0.6],
    [x - R * 0.6, y - 0.01, z + R * 0.6],
  );
  m.set('#17121a').cyl(x, y + H, z, 0.12, 0.12, 1.2, 6, false);
}
/** A square roof of the temple kind: four slopes that swing out, their corners turned up */
function pavilion(c, y, half, inner, rise, tint = '#a8b4d0') {
  const { m, A } = c,
    k = half * 0.74 + inner * 0.26,
    y1 = y + rise * 0.24;
  for (let i = 0; i < 4; i++)
    into(c, 0, 0, 0, i * Q, () => {
      const up = rise * 0.2;
      m.set(tint, 0.06, 0.3, 8);
      const n = max(2, round(half / 2.4));
      for (let j = 0; j < n; j++) {
        const f = q => -1 + (2 * q) / n,
          [a, b] = [f(j), f(j + 1)],
          lift = q => up * q * q * q * q;
        m.quad(
          [a * half, y + lift(a), half],
          [b * half, y + lift(b), half],
          [b * k, y1 + lift(b) * 0.4, k],
          [a * k, y1 + lift(a) * 0.4, k],
          A.tile.uv,
        );
        m.quad(
          [a * k, y1 + lift(a) * 0.4, k],
          [b * k, y1 + lift(b) * 0.4, k],
          [b * inner, y + rise, inner],
          [a * inner, y + rise, inner],
          A.tile.uv,
        );
      }
      m.set('#7a2418', 0.2).quad(
        [half * 0.98, y - 0.12, half * 0.98],
        [-half * 0.98, y - 0.12, half * 0.98],
        [-inner, y - 0.5, inner],
        [inner, y - 0.5, inner],
      );
      m.set('#e8b058', 0.4).box(0, y - 0.1, half - 0.08, half * 1.9, 0.14, 0.12, '');
      m.set('#6a7090', 0.06, 0.3).bar([half, y + up, half], [inner, y + rise, inner], 0.26);
      m.set('#f0c860', 0.6, 0.4).box(half - 0.14, y + up - 0.5, half - 0.14, 0.14, 0.34, 0.14, '');
    });
}
/** The pagoda, five storeys, lit from below; about 38 m with its spire */
export function pagoda(c) {
  const { m, g, A } = c;
  m.set('#c0b8bc', 0.05, 0.2).box(0, 0, 0, 13.5, 1.6, 13.5, 'd');
  m.set('#a83020', 0.2).box(0, 1.6, 0, 11.4, 0.2, 11.4, 'd');
  let y = 1.7;
  for (let i = 0; i < 5; i++) {
    const b = 4 - i * 0.42,
      H = i ? 2.5 : 3.7;
    for (let k = 0; k < 4; k++)
      into(c, 0, y, 0, k * Q, () => {
        K.panel(m, A.storey, -b, 0, b, H, b, 0.72, 1);
        for (const x of [-b, b]) m.set('#c8301c', 0.3, 0.3).box(x, 0, b, 0.3, H, 0.3, 'd');
        m.set('#d83824', 0.36)
          .box(0, 0.75, b + 0.95, 2 * b + 2, 0.12, 0.1, '')
          .box(0, 0, b + 0.55, 2 * b + 2, 0.16, 1, '');
        m.set('#ffcf88', 3.4).box(0, 0.2, b + 0.2, b, 0.07, 0.1, '');
      });
    y += H;
    pavilion(c, y + 0.45, 7.1 - i * 0.52, b - 0.3, 1.75);
    y += 1.95;
  }
  pavilion(c, y - 0.35, 3, 0.35, 1.7);
  m.set('#e8b850', 0.8, 0.5).cyl(0, y + 1.2, 0, 0.14, 0.07, 8.6, 8);
  for (let i = 0; i < 8; i++) m.cyl(0, y + 2.4 + i * 0.62, 0, 0.72 - i * 0.05, 0.72 - i * 0.05, 0.13, 12);
  m.cyl(0, y + 8, 0, 0.1, 0.5, 0.5, 8).cyl(0, y + 9.5, 0, 0.34, 0.05, 0.6, 8);
  for (let k = 0; k < 4; k++) into(c, 0, 0, 0, k * Q, () => K.halo(g, 0, 17, 8, 26, 34, '#ff9a58', 0.05));
}
/** The main hall: broad red front, stairs, a roof as high again as its walls */
export function hall(c, W = 38, D = 26) {
  const { m, g, A } = c,
    y = 3,
    H = 7.6;
  m.set('#b8b0b8', 0.05, 0.2).box(0, 0, -D / 2, W + 5, y, D + 5, 'd');
  for (let i = 0; i < 9; i++)
    m.set(i % 2 ? '#a8a0ac' : '#c0b8c0', 0.05, 0.25).box(0, 0, 2.5 + (9 - i) * 0.42, 15, ((i + 1) * y) / 9, 0.44, 'fd');
  wall(m, A.hall, -W / 2, y, W / 2, y + H, 0, W / 3, '#ffffff', 0);
  for (let i = 0; i < 3; i++) K.panel(m, A.hall, -W / 2 + (i * W) / 3, y, -W / 2 + ((i + 1) * W) / 3, y + H, 0.02, i === 1 ? 1.15 : 0.6);
  m.set('#a82c1c', 0.16).box(0, y, -D / 2 - 0.05, W, H, D, 'bdt');
  for (let i = 0; i <= 8; i++) {
    const x = -W / 2 + (i * W) / 8;
    m.set('#d0301c', 0.3, 0.35).cyl(x, y, 2.1, 0.42, 0.4, H, 10, false);
    m.set('#e8b850', 0.5, 0.4).cyl(x, y + 0.1, 2.1, 0.46, 0.46, 0.3, 10, false);
  }
  m.set('#d0301c', 0.26).box(0, y + H - 0.9, 2.1, W + 1.6, 0.8, 0.6, '');
  m.set('#e8b850', 0.5, 0.4).box(0, y + H - 0.1, 2.1, W + 2, 0.16, 0.7, '');
  for (let i = 0; i < 24; i++)
    m.set(i % 2 ? '#387858' : '#f0e4c8', 0.26).box(-W / 2 + 0.8 + (i * (W - 1.6)) / 23, y + H + 0.06, 2.3, 0.8, 0.4, 1, '');
  // rail
  m.set('#c02c1c', 0.24)
    .box(-W / 4 - 4, y + 0.8, 2.6, W / 2 - 8 + 2.5, 0.14, 0.14, '')
    .box(W / 4 + 4, y + 0.8, 2.6, W / 2 - 8 + 2.5, 0.14, 0.14, '');
  const e = y + H + 0.5,
    L = W / 2 + 4.6;
  for (const z of [1, -1])
    into(c, 0, 0, -D / 2, z > 0 ? 0 : PI, () => {
      tiles(c, -L, L, e, D / 2 + 5.4, e + 1.9, D / 2 + 1, { tint: '#b0b8d8', step: 4.2 });
      tiles(c, -L + 3, L - 3, e + 1.9, D / 2 + 1, e + 11.4, 0, { tint: '#b0b8d8', step: 4.2 });
      m.set('#f09858', 0.5).box(0, e - 0.16, D / 2 + 5, 2 * L - 1, 0.14, 0.3, '');
    });
  m.set('#8890b0', 0.1, 0.3).box(0, e + 11.2, -D / 2, 2 * L - 5, 1, 0.9, '');
  for (const s of [-1, 1]) {
    m.set('#f0c860', 0.6, 0.4).box(s * (L - 2.8), e + 11.6, -D / 2, 0.7, 2.4, 0.9, '');
    const x = s * (L - 4),
      q = [
        [x, e + 2.2, -D / 2 + D / 2],
        [x, e + 2.2, -D],
        [x, e + 11, -D / 2],
      ];
    m.set('#b03020', 0.26);
    s > 0 ? m.tri(...q) : m.tri(q[1], q[0], q[2]);
    m.set('#a82c1c', 0.16).quad(...(s > 0 ? [[x, y + H, 0], [x, y + H, -D], [x, e + 2.2, -D], [x, e + 2.2, 0]] : [[x, y + H, -D], [x, y + H, 0], [x, e + 2.2, 0], [x, e + 2.2, -D]])); // prettier-ignore
    // hipped ends of the lower roof
    m.set('#9aa4c8', 0.06, 0.3, 8);
    const b = -D - 5.4,
      p = [
        [s * L, e, 5.4],
        [s * L, e, b],
        [s * (L - 4), e + 1.9, -D - 1],
        [s * (L - 4), e + 1.9, 1],
      ];
    m.quad(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), A.tile.uv);
  }
  greatLantern(c, 0, y + 2.5, 3.4, 1.9, 3.8);
  for (const x of [-7.5, 7.5]) greatLantern(c, x, y + 3.6, 3.2, 1.1, 2.5);
  K.halo(g, 0, y + 4, 6, W + 14, 17, '#ff9048', 0.13);
  K.pool(g, 0, 11, W, 16, '#ff9a58', 0.2, 0.06);
}
/** The bronze bowl for incense under its own roof, a stone lantern on each side: before the hall */
export function burner(c) {
  const { m, g } = c;
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) m.set('#5c3a28', 0.06).box(x, 0, z, 0.3, 3.8, 0.3, 'd'); // prettier-ignore
  pavilion(c, 3.9, 3.4, 0.3, 1.6, '#98a4c0');
  m.set('#506858', 0.1, 0.5).cyl(0, 0.5, 0, 0.6, 1.25, 0.9, 14).cyl(0, 0, 0, 0.5, 0.5, 0.5, 8);
  m.set('#ffa050', 2.4).cyl(0, 1.41, 0, 0.9, 0.9, 0.04, 12);
  for (const [x, w, h, k] of [
    [0, 1.6, 3.4, 0.16],
    [0.4, 2.6, 5, 0.08],
  ])
    K.halo(g, x, 1.4 + h / 2, 0, w, h, '#d8c8d8', k);
}
export function stoneLamp(c, x, z, k = 1) {
  const { m, g } = c;
  m.set('#a8a4ae', 0.05, 0.15).cyl(x, 0, z, 0.42 * k, 0.36 * k, 0.3 * k, 6).cyl(x, 0.3 * k, z, 0.15 * k, 0.15 * k, 1.1 * k, 7, false).cyl(x, 1.4 * k, z, 0.2 * k, 0.4 * k, 0.24 * k, 6); // prettier-ignore
  m.set('#ffcf80', 2.6).cyl(x, 1.64 * k, z, 0.24 * k, 0.24 * k, 0.36 * k, 6, false);
  m.set('#a8a4ae', 0.05)
    .cyl(x, 2 * k, z, 0.54 * k, 0.12 * k, 0.34 * k, 6)
    .cyl(x, 2.34 * k, z, 0.1 * k, 0.03 * k, 0.24 * k, 6);
  K.halo(g, x, 1.8 * k, z + 0.1, 2.2 * k, 2 * k, '#ffb860', 0.22);
}
/** The public bath: a gable like a temple's over its door, curtains, a tall chimney behind */
export function bath(c) {
  const { m, g, A } = c,
    W = 15;
  m.set('#d8c8b0', 0.08).box(0, 0, -7, W, 5.4, 14, 'dt');
  wall(m, A.board, -W / 2, 0, W / 2, 2.2, 0.03, 3);
  for (const x of [-5.2, 5.2]) K.panel(m, A.paper[0], x - 1.7, 2.6, x + 1.7, 4.2, 0.04, 1);
  tiles(c, -W / 2 - 0.4, W / 2 + 0.4, 4.6, 1.1, 5.5, -0.1);
  gable(c, W, 5.5, 14, 3.6, 0.2);
  // the porch
  K.recess(c, 5, 2.9, 0.9, A.lattice, { e: 0.95 });
  for (const x of [-2.9, 2.9]) m.set('#5c3a28', 0.08).box(x, 0, 1.9, 0.36, 3.5, 0.36, 'd');
  for (const x of [-1.25, 1.25]) K.panel(m, A.noren[1], x - 1.2, 2, x + 1.2, 2.85, 0.1, 0.75);
  for (const s of [-1, 1]) {
    // its curved gable, in five pieces a side
    let p = [0, 6.4];
    for (let i = 1; i <= 5; i++) {
      const t = i / 5,
        q = [s * 4.3 * t, 6.4 - 2.7 * (t < 0.55 ? 1.32 * t * t + 0.2 * t : 1.05 * t - 0.05)],
        a = [p[0], p[1], 2.6],
        b = [q[0], q[1], 2.6],
        c2 = [q[0], q[1], -0.4],
        d2 = [p[0], p[1], -0.4];
      m.set('#c0c8e4', 0.07, 0.3, 8);
      s > 0 ? m.quad(b, c2, d2, a, A.tile.uv) : m.quad(c2, b, a, d2, A.tile.uv);
      m.set('#6a4430', 0.14).bar([a[0], a[1] - 0.1, 2.62], [b[0], b[1] - 0.1, 2.62], 0.3);
      m.set('#f0e0c0', 0.24);
      s > 0
        ? m.quad([p[0], 3.5, 2.3], [q[0], 3.5, 2.3], [q[0], q[1] - 0.1, 2.3], [p[0], p[1] - 0.1, 2.3])
        : m.quad([q[0], 3.5, 2.3], [p[0], 3.5, 2.3], [p[0], p[1] - 0.1, 2.3], [q[0], q[1] - 0.1, 2.3]);
      p = q;
    }
  }
  m.set('#5c3a28', 0.1).box(0, 3.35, 2.2, 7.4, 0.36, 0.4, '');
  K.plate(c, A.bath, 0, 3.86, 2.5, 1.25, { e: 1.1 });
  paperLamp(c, -2.4, 1.9, 2.4, 1, A.lamp[2], 1.5);
  paperLamp(c, 2.4, 1.9, 2.4, 1, A.lamp[2], 1.5);
  // the chimney with the name down it, steam against the sky
  m.set('#b8b0ac', 0.08).cyl(4.4, 0, -11, 0.95, 0.62, 23, 12, false);
  m.set('#a83828', 0.12).cyl(4.4, 21.6, -11, 0.68, 0.66, 1, 12, false);
  m.set('#ffffff', 0.6, 0, 1).sign(A.chimney, 4.4, 14, -10, 1.15);
  m.set('#ff4030', 3).box(4.4, 23.1, -11, 0.3, 0.3, 0.3); // steady
  K.halo(g, 5.6, 26.6, -11, 5, 7, '#9a94c0', 0.1);
  K.halo(g, 0, 3.4, 3, 11, 7, '#ffb868', 0.15);
  K.pool(g, 0, 3, 9, 5, '#ffb868', 0.24, 0.05);
}
/** A corner shrine: red arch, two stone lamps, a small hall behind */
export function shrine(c) {
  const { m, d, g, A } = c;
  for (let i = 0; i < 4; i++) {
    const z = 0.6 - i * 1.7,
      k = 1 - i * 0.06;
    m.set('#d83820', 0.3, 0.25);
    for (const s of [-1, 1]) m.cyl(s * 1.7 * k, 0, z, 0.19, 0.16, 3.7 * k, 9, false);
    m.box(0, 3 * k, z, 4 * k, 0.2, 0.2, '').box(0, 3.66 * k, z, 4.7 * k, 0.26, 0.3, '');
    m.set('#1c1822', 0.06).box(0, 3.9 * k, z, 4.9 * k, 0.12, 0.38, '');
  }
  stoneLamp(c, -2.6, 0.9, 0.95);
  stoneLamp(c, 2.6, 0.9, 0.95);
  into(c, 0, 0.5, -8.4, 0, () => {
    m.set('#a89ca0', 0.05).box(0, -0.5, -1.4, 5.4, 0.6, 4.6, 'd');
    K.panel(m, A.lattice, -1.7, 0.2, 1.7, 2.5, 0, 1.1);
    m.set('#8a3020', 0.14).box(0, 0.1, -1.4, 3.8, 2.6, 2.7, 'd');
    tiles(c, -2.8, 2.8, 2.7, 1.2, 4.3, -1.4, { tint: '#a8d8c0' });
    tiles(c, -2.8, 2.8, 2.7, -4, 4.3, -1.4, { tint: '#a8d8c0', flip: true });
  });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) d.set(i % 2 ? '#d02c28' : '#f4ece0', 0.3).box(s * 3.4, 0.4, -0.4 - i * 1.1, 0.05, 1.6, 0.5, ''); // prettier-ignore
  m.set('#5a5460', 0.02).quad([-4, 0.02, 1], [4, 0.02, 1], [4, 0.02, -12], [-4, 0.02, -12]);
  K.halo(g, 0, 2.4, -7.6, 6, 5, '#ffb060', 0.2);
}
/** Trees. kind 'round' or 'willow'; near the lamps the lower leaves are warm */
export function tree(c, x, z, h, kind = 'round') {
  const { m, d, r, A } = c,
    k = h / 9,
    a0 = r() * 3;
  m.set('#5a4a48', 0.03).cyl(x, 0, z, 0.26 * k, 0.15 * k, h * 0.55, 7, false);
  const cloud = (cx, cy, cz, w, hh, a, rect, e) => {
    m.set('#ffffff', e, 0, 8.25, r());
    m.move(cx, cy, cz, a);
    m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, hh, 0], [-w / 2, hh, 0], rect.uv).quad([w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, hh, 0], [w / 2, hh, 0], rect.uv); // prettier-ignore
    m.pop();
  };
  if (kind === 'willow') {
    for (let i = 0; i < 3; i++) cloud(x, h * 0.24, z, h * 0.86, h * 0.8, a0 + (i * PI) / 3, A.willow, 0.02);
    return;
  }
  const w = h * 0.85;
  for (let i = 0; i < 3; i++) cloud(x, h * 0.36, z, w, h * 0.66, a0 + (i * PI) / 3, i ? A.leaf : A.warm, i ? 0 : 0.1);
  for (let i = 0; i < 2; i++) {
    const a = a0 + i * 2.6;
    cloud(x + cos(a) * w * 0.26, h * 0.42, z + sin(a) * w * 0.26, w * 0.6, h * 0.42, a, A.warm, 0.08);
  }
  d.set('#2c2a36').box(x, 0, z, 1.3, 0.04, 1.3, 'd');
}
/** A pleasure boat with a roof and a row of red lanterns under its eaves; 15 m long, its bow to +x, the water at y = 0 */
export function boat(m, A, i = 0) {
  const hull = i % 2 ? '#5c2c20' : '#28304c';
  const P = [[-7.4, 1.35, 0.95], [-5.6, 1.75, 0.7], [0, 1.95, 0.62], [4.6, 1.6, 0.78], [7.8, 0.12, 1.5]]; // prettier-ignore
  for (let k = 0; k + 1 < P.length; k++) {
    const [a, b] = [P[k], P[k + 1]];
    for (const s of [-1, 1]) {
      const q = [[a[0], -0.3, s * a[1] * 0.7], [b[0], -0.3, s * b[1] * 0.7], [b[0], b[2], s * b[1]], [a[0], a[2], s * a[1]]]; // prettier-ignore
      m.set(hull, 0.06, 0.3);
      s > 0 ? m.quad(...q) : m.quad(q[1], q[0], q[3], q[2]);
      m.set('#e8c070', 0.35).bar([a[0], a[2], s * a[1]], [b[0], b[2], s * b[1]], 0.12);
    }
    m.set('#7a5838', 0.08).quad(
      [a[0], a[2] - 0.12, a[1]],
      [b[0], b[2] - 0.12, b[1]],
      [b[0], b[2] - 0.12, -b[1]],
      [a[0], a[2] - 0.12, -a[1]],
    );
  }
  m.set(hull, 0.06).quad([-7.4, -0.3, -0.95], [-7.4, -0.3, 0.95], [-7.4, 0.95, 1.35], [-7.4, 0.95, -1.35]);
  // the cabin: paper windows all along, lit
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      m.move(-4.1 + k * 3.1, 0.7, s * 1.5, s > 0 ? 0 : PI);
      m.set('#ffffff', 1.25, 0, 1).quad([-1.5, 0, 0], [1.5, 0, 0], [1.5, 1.2, 0], [-1.5, 1.2, 0], A.paper[0].uv);
      m.pop();
    }
  m.set('#5c3424', 0.1);
  for (const x of [-5.65, 3.65]) m.box(x, 0.6, 0, 0.12, 1.4, 3, 'd');
  m.set('#38404c', 0.07, 0.3)
    .quad([-6.2, 1.95, 1.95], [4.2, 1.95, 1.95], [4.2, 2.5, 0], [-6.2, 2.5, 0])
    .quad([4.2, 1.95, -1.95], [-6.2, 1.95, -1.95], [-6.2, 2.5, 0], [4.2, 2.5, 0]);
  m.set('#b83020', 0.3).box(-1, 1.86, 1.95, 10.4, 0.12, 0.1, '').box(-1, 1.86, -1.95, 10.4, 0.12, 0.1, '');
  for (const s of [-1, 1]) for (let k = 0; k < 11; k++) m.set(LIT[k % 2 ? 0 : 1], 1.7).cyl(-5.9 + k * 0.98, 1.34, s * 2.05, 0.15, 0.15, 0.42, 6); // prettier-ignore
  for (const s of [-1, 1]) m.move(6, 1.05, s * 0.9, s > 0 ? 0.35 : PI - 0.35).set('#ffffff', 1, 0, 1).sign(A.boat[i % 2], 0, 0, 0.1, 1.9).pop(); // prettier-ignore
}
/** The tower: storeys of paper light between dark hoops, each narrower than the one below, and a needle. About 260 m */
export const TALL = 262;
export function tower(m, A, half = false) {
  const n = half ? 12 : 24,
    warm = ['#ff7a38', '#ff8a40', '#ff9c50', '#ffb060', '#ffc070', '#ffd088', '#ffdc9c', '#ffe6b4'];
  // the foot: a drum of glass, eight legs that lean in
  m.set('#4a4460', 0.06, 0.3).cyl(0, 0, 0, 17, 16, 5, n);
  m.set('#ffd8a0', 1.5).cyl(0, 1, 0, 16.7, 16.4, 2.6, n, false);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    m.set('#c84828', 0.35, 0.3).bar([cos(a) * 15, 4, sin(a) * 15], [cos(a) * 9.4, 34, sin(a) * 9.4], 1.1);
    m.bar([cos(a) * 15, 4, sin(a) * 15], [cos(a + PI / 4) * 9.4, 34, sin(a + PI / 4) * 9.4], 0.45);
  }
  let y = 34;
  for (let k = 0; k < 8; k++) {
    const R = 10.4 - k * 1.02,
      H = 25 - k * 1.5,
      ring = [0.72, 0.94, 1, 0.94, 0.72];
    m.set('#241c38', 0.05, 0.3).cyl(0, y - 1.4, 0, R * 0.8, R * 0.8, 1.6, n);
    m.set('#ffe8c0', 3).cyl(0, y - 0.7, 0, R * 0.82, R * 0.82, 0.3, n, false);
    for (let j = 0; j < 4; j++) {
      m.set(warm[k], 0.95 + 0.1 * (k % 2)).cyl(0, y + (j * H) / 4, 0, R * ring[j], R * ring[j + 1], H / 4, n, false);
    }
    // ribs round it, as in a paper lantern
    if (!half)
      for (let j = 1; j < 8; j++) {
        const t = j / 8,
          q = R * (0.72 + 0.28 * sin(t * PI) ** 0.7) + 0.05;
        m.set('#7a2c18', 0.35).cyl(0, y + t * H - 0.16, 0, q, q, 0.36, n, false);
      }
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + k * 0.26;
      m.set('#5c2418', 0.25);
      for (let j = 0; j < 4; j++) m.bar([cos(a) * R * ring[j] * 1.01, y + (j * H) / 4, sin(a) * R * ring[j] * 1.01], [cos(a) * R * ring[j + 1] * 1.01, y + ((j + 1) * H) / 4, sin(a) * R * ring[j + 1] * 1.01], 0.34); // prettier-ignore
    }
    y += H + 1.4;
    if (k === 4) {
      // the gallery from which one sees the bay
      m.set('#2c2444', 0.08, 0.3)
        .cyl(0, y - 1.4, 0, 6, 11, 3.4, n)
        .cyl(0, y + 2, 0, 11, 11, 3.6, n);
      m.set('#9fe8ff', 1.7).cyl(0, y + 2.7, 0, 11.1, 11.1, 1.9, n, false);
      m.set('#ffb058', 3).cyl(0, y + 5.4, 0, 11.2, 11.2, 0.4, n, false);
      y += 7;
    }
  }
  m.set('#d8d0e8', 0.35, 0.4).cyl(0, y - 1.4, 0, 1.6, 0.9, 16, 10);
  m.set('#ffd890', 1.6).cyl(0, y + 14.6, 0, 0.7, 0.12, TALL - y - 14.6, 8);
  for (const q of [y + 6, y + 14]) m.set('#ff4838', 4).cyl(0, q, 0, 1.6, 1.6, 0.6, 8); // steady
}
