// The houses of Shibuya and Harajuku: lots along the kerb in the manner of each quarter, side lanes, the small hotels, and what
// everybody knows the place by. Drawn in a lot's own frame, as downtown's quarters are (js/districts/quarters/common.js): x along the
// street, +z out to the road, y = 0 the pavement, the front wall at z = 0. A context c = {m: solid, d: small things only seen from near,
// g: light in the air, v: screens, w, D, r}.
import { pick } from '../kit.js';
import * as K from './quarters/common.js';
import { art } from './shibuya-paint.js';

const { PI, abs, min, max, round, floor, hypot, atan2, sin, cos } = Math,
  Q = PI / 2;
/** Draw in a frame standing in the current one */
export function into(c, x, y, z, ry, fn) {
  for (const k of [c.m, c.d, c.g, c.v]) k.move(x, y, z, ry);
  fn();
  for (const k of [c.m, c.d, c.g, c.v]) k.pop();
}
const TUBES = ['#ff4a9c', '#48d8ff', '#ffb040', '#8a6aff', '#5affc0', '#ff5a48'];

/** How each quarter builds. h: height, w: width of a lot, shop: what is at street level, blades: how many tall signs */
export const STYLE = {
  aoyama: {
    w: [11, 16],
    h: [15, 32],
    walls: ['#5a5c78', '#77738a', '#4a5474', '#8a8494', '#5c4c64'],
    style: [1, 2, 2, 3],
    shop: ['mode', 'gallery', 'cafe', 'flower', 'mode', 'books', 'gallery'],
    tall: 'calm',
    blades: [0, 1],
    bright: 1.05,
    sign: 1.15,
  },
  omote: {
    w: [10, 15],
    h: [9, 17],
    walls: ['#a89888', '#8a7a78', '#c0b0a0', '#6a5a68', '#94867e'],
    style: [2, 0, 3, 2],
    shop: ['mode', 'gallery', 'mode', 'cafe', 'shoes', 'flower', 'mode'],
    tall: 'calm',
    blades: [0, 1],
    bright: 1.25,
    sign: 1.05,
    awn: 0.35,
  },
  harajuku: {
    w: [7, 10],
    h: [7, 14],
    walls: ['#e86a98', '#f0b050', '#58b8c8', '#e8dcc8', '#a878d0', '#78c088', '#e87858'],
    style: [0, 2, 1, 0],
    shop: ['crepe', 'denim', 'shoes', 'records', 'mode', 'crepe', 'arcade', 'cafe'],
    tall: 'young',
    blades: [1, 2],
    bright: 1.15,
    sign: 1.3,
    awn: 0.6,
    poster: 0.35,
  },
  cat: {
    w: [6.5, 9],
    h: [6.4, 9.6],
    walls: ['#a86a58', '#6a7a88', '#d8c8a8', '#58685c', '#b88a6a', '#8a5a70'],
    style: [0, 0, 4, 2],
    shop: ['denim', 'records', 'cafe', 'shoes', 'mode', 'crepe', 'shut', 'books'],
    tall: 'young',
    blades: [0, 1],
    bright: 1.1,
    sign: 1.15,
    awn: 0.5,
  },
  koen: {
    w: [11, 17],
    h: [17, 31],
    walls: ['#7a6a88', '#a08a90', '#54587c', '#8c6478', '#c8b8b0'],
    style: [1, 0, 2, 3],
    shop: ['mode', 'records', 'shoes', 'cafe', 'mode', 'arcade', 'denim'],
    tall: 'young',
    blades: [1, 2],
    bright: 1.1,
    sign: 1.3,
    poster: 0.5,
    roof: 0.35,
  },
  dogen: {
    w: [6, 9.5],
    h: [15, 32],
    walls: ['#6a4a5c', '#4c4468', '#8a6a5c', '#5a5a74', '#7a4448'],
    style: [0, 1, 4, 0, 3],
    shop: ['ramen', 'karaoke', 'arcade', 'mart', 'cafe', 'ramen', 'shut', 'karaoke'],
    tall: 'night',
    blades: [3, 5],
    bright: 1.1,
    sign: 1.45,
    neon: 0.5,
    roof: 0.3,
    plate: 0.45,
    poster: 0.12,
  },
  down: {
    w: [10, 15],
    h: [10, 22],
    walls: ['#6a6478', '#8a7c78', '#54607a', '#7a6a60'],
    style: [4, 4, 0, 4],
    shop: ['shut', 'cafe', 'mart', 'shut', 'flower', 'shut', 'books'],
    tall: 'calm',
    blades: [0, 1],
    bright: 1,
    sign: 0.95,
    awn: 0.3,
  },
  yamate: {
    w: [12, 18],
    h: [16, 34],
    walls: ['#5c5c74', '#7a7484', '#4a5670', '#8c7c74'],
    style: [4, 1, 4, 2, 0],
    shop: ['mart', 'shut', 'ramen', 'cafe', 'books', 'gallery', 'flower'],
    tall: 'night',
    blades: [0, 2],
    bright: 1.05,
    sign: 1.1,
    roof: 0.3,
  },
};
const next = K.cycler();
const between = (r, [a, b]) => a + r() * (b - a);

/** One lot: a shop open to the street, its name, rooms over it, signs that stick out, something on the roof */
export function house(c, Z, H = between(c.r, Z.h)) {
  const { m, w, r } = c,
    A = art(),
    D = c.D,
    wall = pick(r, Z.walls),
    kind = next(Z.shop),
    half = w / 2,
    wide = w - 0.7,
    neon = pick(r, TUBES),
    y1 = 3.75;
  // street level: a painted room behind the front, the walls either side of it, a board with the name over it
  K.recess({ m }, wide, 3, 1.5, A.shop[kind], { wall: '#6a5058', floor: '#5a4a50', ceil: '#d8c0a8', e: kind === 'shut' ? 0.32 : 0.92 });
  m.set(wall, 0.05);
  for (const x of [-half + 0.175, half - 0.175]) m.box(x, 0, -0.8, 0.35, 3, 1.62, 'fdt');
  m.box(0, 3, -0.8, w, 0.85, 1.62, 'ftd'); // (its underside is the ceiling of the room: never two in one plane)
  m.box(0, 0, -(D + 1.6) / 2, w, 3.86, D - 1.6, 'bdt');
  const name = next(A.name[kind]),
    plate = K.plate(c, name, 0, 3.04, 0.14, 0.84, { e: kind === 'shut' ? 0.55 : Z.sign, max: w - 1 });
  if (Z.awn && r() < Z.awn && kind !== 'shut')
    K.awning(c, 0, 2.98, wide, 1.15, 0.5, pick(r, [['#e84868', '#fff4e8'], ['#2c78b8', '#fff4e8'], ['#38906c', '#f8f0d8'], ['#e89030', '#fff4e0'], ['#8858a8', '#f8e8f4']]), 0.3); // prettier-ignore
  // the rooms above
  const st = pick(r, Z.style);
  c.m.building(0, y1, -D / 2 - 0.02, w, H - y1, D, {
    wall,
    style: st,
    seed: r(),
    bright: Z.bright,
    cw: st === 3 ? 2.2 : 2.8,
    fh: 3.2,
    skip: 'f',
  });
  // a ledge between the floors, or neon along them
  if (Z.neon && r() < Z.neon) for (let y = 7; y < H - 1; y += 6.4) m.set(neon, 2.6).box(0, y, 0.05, w - 0.6, 0.09, 0.09, 'fd');
  else m.set(wall, 0.12).box(0, y1 - 0.02, 0.14, w, 0.2, 0.34, 'f');
  // signs one above the other, at the edges of the front
  const n = round(between(r, Z.blades));
  let y = 4.3,
    k = r() < 0.5 ? -1 : 1;
  for (let i = 0; i < n && y < H - 3; i++) {
    const t = next(A.tall[Z.tall]),
      h = min(1.35 * (t.h / t.w), H - y - 0.5, 4.4);
    if (h < 1.8) break;
    K.blade(c, t, k * (half - 0.25), y, h, { e: 1.35, col: pick(r, TUBES), halo: i ? 0 : 0.16 });
    if (n > 2) k = -k;
    y += n > 2 ? h * 0.52 + 0.3 : h + 0.5;
  }
  if (Z.plate && r() < Z.plate) {
    const p = next(A.plate);
    K.plate(c, p, (r() < 0.5 ? -1 : 1) * (half - 1.5), 4.6, 0.16, 3, { e: 1.15 });
  }
  if (Z.poster && r() < Z.poster && w > 7 && H > 11) {
    const p = next(A.poster),
      h = min(H - 5.6, 7.5);
    K.plate(c, p, 0, 4.7, 0.16, h, { e: 0.95, max: w - 3 });
    m.set('#fff0d0', 2.4).box(0, 4.7 + h + 0.4, 0.75, min(w - 3.4, 3.6), 0.08, 0.16, '');
  }
  // a board on the roof, or the usual tank and aerial
  if (Z.roof && r() < Z.roof && H > 12) {
    const p = next(A.roof),
      h = (min(w - 1.5, 9) * p.h) / p.w;
    c.m.set('#2a2838');
    for (const x of [-w * 0.3, 0, w * 0.3]) m.box(x, H, -0.7, 0.14, 1 + h, 0.14, 'd');
    K.plate(c, p, 0, H + 1, -0.4, h, { e: 1.5 });
    K.halo(c.g, 0, H + 1 + h / 2, 0.2, min(w, 9) + 5, h + 5, pick(r, TUBES), 0.13);
  } else K.rooftop(c, 0, H, w, D, r, false);
  if (kind !== 'shut') K.pool(c.g, 0, 1.6, w + 1.5, 6, Z.sign > 1.2 ? '#ffb890' : '#ffd8a8', 0.2, 0.05);
  // small things on the pavement and the wall
  if (r() < 0.4) K.services(c, half - 0.3, H, -0.05, r);
  if (r() < 0.22) {
    const x = (r() < 0.5 ? -1 : 1) * (half - 1);
    c.d.set('#30303c', 0.03).box(x, 0, 0.42, 1.1, 1.95, 0.72, 'fd');
    c.d.set('#ffffff', 1.15, 0, 1).sign(pick(r, A.vend), x, 0.05, 0.8, 1.04, 1.86);
  }
  return { plate, kind, H, neon };
}

/** A house of any plan. pts: [x, z] round it, either way. Returns its walls as frames {x, z, ry, w} with +z outwards */
export function block(
  c,
  pts,
  y0,
  y1,
  { wall = '#4a4860', style = 1, seed = 0.4, bright = 1, cw = 3, fh = 3.6, roof = '#1c1a26', lip = '#8a86a0' } = {},
) {
  const { m } = c,
    area = pts.reduce((t, a, i) => {
      const b = pts[(i + 1) % pts.length];
      return t + a[0] * b[1] - b[0] * a[1];
    }, 0),
    P = area > 0 ? [...pts].reverse() : pts;
  const walls = P.map((a, i) => {
    const b = P[(i + 1) % P.length],
      w = hypot(b[0] - a[0], b[1] - a[1]),
      n = max(1, round(w / cw)),
      ny = max(1, round((y1 - y0) / fh)),
      o = i * 23 + floor(seed * 40);
    m.set(wall, bright, style, 2, seed).quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [o, 0, o + n, ny]);
    m.set(lip, 0.1).bar([a[0], y1 + 0.3, a[1]], [b[0], y1 + 0.3, b[1]], 0.6);
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: atan2(a[1] - b[1], b[0] - a[0]), w };
  });
  m.set(roof);
  for (let i = 1; i + 1 < P.length; i++) m.tri([P[0][0], y1, P[0][1]], [P[i][0], y1, P[i][1]], [P[i + 1][0], y1, P[i + 1][1]]);
  return walls;
}
/** Shops along one wall of a big house: painted fronts between posts under a canopy with a line of light */
export function arcade(c, w, kinds, { h = 3.6, col = '#e8e0ea', tint = '#ffd8a0', y = 0.02 } = {}) {
  const { m } = c,
    A = art(),
    n = max(1, round(w / 8)),
    b = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * b,
      k = kinds[i % kinds.length];
    m.set('#17131c').box(x, y, 0.06, b, h, 0.1, 'fd');
    K.panel(m, A.shop[k], x - b / 2 + 0.3, y + 0.1, x + b / 2 - 0.3, y + h - 0.5, 0.16, 1.05);
    m.set(col, 0.1).box(x - b / 2, y, 0.2, 0.34, h, 0.4, 'fd');
  }
  m.set(col, 0.1).box(w / 2, y, 0.2, 0.34, h, 0.4, 'fd');
  m.set('#3a3448', 0.05).box(0, y + h, 0.95, w + 0.4, 0.42, 1.9, 'f');
  m.set(tint, 3).box(0, y + h + 0.1, 1.94, w + 0.2, 0.1, 0.06, 'fd');
  m.set('#fff0d0', 2.2).quad(
    [-w / 2, y + h - 0.02, 0.5],
    [w / 2, y + h - 0.02, 0.5],
    [w / 2, y + h - 0.02, 0.8],
    [-w / 2, y + h - 0.02, 0.8],
  );
  K.pool(c.g, 0, 2.4, w + 2, 8, '#ffd8b0', 0.26, 0.06);
}
/** A big screen in its frame, x and y of its middle foot. It shows js/districts/shibuya-paint.js `screens` */
export function screen(c, x, y, w, h, z = 0.5, which = 0, { col = '#c8a0ff', e = 1.25 } = {}) {
  c.m.set('#14121c', 0.05).box(x, y - 0.35, z - 0.3, w + 0.8, h + 0.7, 0.5, 'f');
  c.m
    .set('#6a6880', 0.1, 0.4)
    .box(x, y - 0.5, z - 0.02, w + 1.1, 0.16, 0.3, 'f')
    .box(x, y + h + 0.34, z - 0.02, w + 1.1, 0.16, 0.3, 'f');
  c.v.set('#ffffff', e, 0, 0, (which + 0.02) / 8).quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]);
  K.halo(c.g, x, y + h / 2, z + 0.7, w * 1.9, h * 2, col, 0.12);
}
/** A round tower, all glass, with bands of light: the landmark of the crossing */
export function drum(c, R, H, name) {
  const { m, g } = c,
    N = 28,
    a = i => (i / N) * 2 * PI;
  for (let i = 0; i < N; i++) {
    const p = [cos(a(i)) * R, sin(a(i)) * R],
      q = [cos(a(i + 1)) * R, sin(a(i + 1)) * R];
    // (anticlockwise seen from above is clockwise here: the outside is to the left of the way back)
    m.set('#6a6e98', 1.15, 2, 2, 0.61).quad(
      [q[0], 5, q[1]],
      [p[0], 5, p[1]],
      [p[0], H, p[1]],
      [q[0], H, q[1]],
      [i, 0, i + 1, round(H / 3.4)],
    );
    m.set('#e8e0f0', 0.14).quad([q[0], 4.2, q[1]], [p[0], 4.2, p[1]], [p[0], 5, p[1]], [q[0], 5, q[1]]);
    const k = ['mode', 'cafe', 'records', 'mode'][(i >> 1) % 4],
      t = art().shop[k].uv,
      u = i % 2 ? [t[0], (t[0] + t[2]) / 2] : [(t[0] + t[2]) / 2, t[2]];
    m.set('#ffffff', 1, 0, 1).quad([q[0], 0.2, q[1]], [p[0], 0.2, p[1]], [p[0], 4.2, p[1]], [q[0], 4.2, q[1]], [u[0], t[1], u[1], t[3]]);
  }
  for (const [y, col, r] of [
    [5.1, '#ff5ab0', 0.12],
    [H - 5.4, '#ff5ab0', 0.1],
    [H - 0.2, '#ffd0f0', 0.12],
    [H * 0.55, '#7ad8ff', 0.08],
  ])
    // prettier-ignore
    for (let i = 0; i < N; i++)
      m.set(col, 3.2).bar([cos(a(i)) * (R + 0.12), y, sin(a(i)) * (R + 0.12)], [cos(a(i + 1)) * (R + 0.12), y, sin(a(i + 1)) * (R + 0.12)], r * 2);
  m.set('#1c1a26').cyl(0, H - 0.4, 0, R, R, 0.4, N);
  // the crown: a smaller drum that glows, and the name all round on eight boards
  m.set('#d8c8f0', 0.5).cyl(0, H, 0, R * 0.55, R * 0.5, 3.2, 18);
  const nw = 7.4,
    nh = (nw * name.h) / name.w;
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * 2 * PI + 0.3;
    into(c, sin(t) * (R + 0.45), 0, cos(t) * (R + 0.45), t, () => K.plate(c, name, 0, H - 5, 0, nh, { e: 1.5 }));
  }
  K.halo(g, 0, H - 3, 0, 40, 22, '#ff70c0', 0.09);
}

/** A side lane that leaves the street at right angles: shops on both sides, a floor that may fall away in steps, something to end it.
 *  fall: metres down for each metre in. Drawn from z = 0 backwards */
export function alley(c, wide, long, Z, { fall = 0, ground = '#3a3444', steps = 0, end = 'house' } = {}) {
  const { m, r } = c,
    at = z => -z * fall;
  if (steps) {
    const n = round(long / steps);
    for (let i = 0; i < n; i++) {
      const z = i * steps,
        y = at(z);
      m.set(i % 2 ? '#8a7a70' : '#a08c7c', 0.05, 0.3).quad([-wide / 2, y, -z], [wide / 2, y, -z], [wide / 2, y, -z - steps], [-wide / 2, y, -z - steps]);
      // the edge of each step, with a strip of small lamps let into it
      m.set('#ffcf90', 1.1).quad([wide / 2, at(z + steps), -z - steps - 0.01], [-wide / 2, at(z + steps), -z - steps - 0.01], [-wide / 2, y, -z - steps - 0.01], [wide / 2, y, -z - steps - 0.01]); // prettier-ignore
    }
  } else
    for (let z = 0; z < long; z += 6) m.set(ground, 0.02, 0.45).quad([-wide / 2, at(z) + 0.02, -z], [wide / 2, at(z) + 0.02, -z], [wide / 2, at(z + 6) + 0.02, -z - 6], [-wide / 2, at(z + 6) + 0.02, -z - 6]); // prettier-ignore
  for (const side of [-1, 1])
    for (let z = 0.5; z < long;) {
      const w = min(5.5 + r() * 2.5, long - z + 2);
      into(c, (side * wide) / 2, at(z + w), -z - w / 2, side < 0 ? Q : -Q, () => {
        house({ ...c, w, D: 7 }, Z, 6.5 + r() * 5);
        m.set('#2a2632').box(0, -2.5, -0.4, w, 2.5, 1, 'fd');
      });
      z += w;
    }
  into(c, 0, at(long), -long, 0, () => house({ ...c, w: wide + 4, D: 8 }, Z, end === 'house' ? 15 : 22));
  K.halo(c.g, 0, at(long / 2) + 3, -long / 2, wide * 2.6, 9, '#ffb0c0', 0.16);
}
/** Strings of small paper lamps from side to side */
export function strings(c, wide, from, to, y, cols) {
  for (let z = from, k = 0; z < to; z += 5, k++) {
    const P = Array.from({ length: 9 }, (_, i) => [-wide / 2 + (i * wide) / 8, y - sin((i / 8) * PI) * 0.7, -z]);
    c.d.set('#1c1a26').tube(P, 0.015, 4);
    for (let i = 1; i < 8; i++) c.m.set(cols[(i + k) % cols.length], 1.9).box(P[i][0], P[i][1] - 0.34, P[i][2], 0.24, 0.3, 0.24, '');
  }
}

/** One of the small hotels on the hill: a castle, a ship, a temple of plaster, outlined in light */
export function hotel(c, kind) {
  const { m, g, w, D, r } = c,
    A = art(),
    H = 10 + r() * 5,
    [wall, tube, tone] = [['#8a6478', '#ff58b0', '#ffb8d8'], ['#66748c', '#58d0ff', '#c8e8ff'], ['#948262', '#ffb848', '#ffe4b0'], ['#746488', '#b078ff', '#e0c8ff']][kind % 4]; // prettier-ignore
  m.building(0, 0, -D / 2, w, H, D, { wall, style: 0, seed: r(), bright: 1.15, cw: 2.7, fh: 3.3, skip: 'f' });
  // the way in, behind a low wall and two round trees
  m.set('#17131c').box(0, 0, 0.1, 6.4, 3.7, 0.2, 'fd');
  K.panel(m, A.shop.lobby, -3, 0.1, 3, 3.3, 0.24, 0.78);
  m.set(wall, 0.1).box(0, 3.5, 0.9, 7.4, 0.4, 1.8, 'f');
  m.set(tone, 2.6).box(0, 3.62, 1.84, 7.2, 0.1, 0.06, 'fd');
  K.plate(c, next(A.tall.hotel), w / 2 - 1.1, 3.9, 0.24, min(5, H - 4.6), { e: 1.4 });
  const top = y => {
    if (kind % 4 === 0) {
      // battlements and two pointed towers
      m.set(wall, 0.12);
      for (let x = -w / 2 + 0.6; x < w / 2; x += 1.6) m.box(x, y, 0, 0.8, 0.9, 0.6);
      for (const x of [-w / 2 + 1.3, w / 2 - 1.3]) {
        m.set(wall, 0.05).cyl(x, 0, 0.5, 1.7, 1.7, y + 2.6, 12, false);
        // courses of stone round it, and narrow windows up its front
        m.set('#5c4456', 0.04);
        for (let q = 0.7; q < y + 2; q += 1.55) m.cyl(x, q, 0.5, 1.76, 1.76, 0.16, 12, false);
        for (let q = 4.4; q < y + 1.4; q += 3.1) m.set('#ffd890', 1.7).box(x, q, 2.2, 0.5, 1.3, 0.06, 'fd').set('#c8a0b4', 0.12).box(x, q - 0.14, 2.24, 0.9, 0.14, 0.2, 'f'); // prettier-ignore
        m.set('#58406c', 0.12, 0.3).cyl(x, y + 2.6, 0.5, 2.1, 0.02, 4.4, 12, false);
        m.set(tube, 3).cyl(x, y + 2.5, 0.5, 2.14, 2.14, 0.12, 12, false);
      }
    } else if (kind % 4 === 1) {
      // the bridge and funnel of a liner
      m.set('#f0f0f8', 0.12)
        .box(0, y, -3, w * 0.7, 2.6, 5)
        .box(0, y + 2.6, -3, w * 0.4, 1.6, 4);
      m.set('#e84848', 0.2).cyl(w * 0.14, y + 4.2, -3.4, 1, 0.9, 2.6, 12);
      for (let x = -w / 2 + 1.4; x < w / 2 - 1; x += 2) m.set('#ffe8b0', 1.7).cyl(x, y - 1.9, 0.05, 0.42, 0.42, 0.1, 10);
    } else if (kind % 4 === 2) {
      // a golden dome
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Q,
          b = ((k + 1) / 6) * Q;
        m.set('#d8a040', 0.35, 0.5).cyl(0, y + sin(a) * 3.6, -3, cos(a) * 3.6, max(0.05, cos(b) * 3.6), (sin(b) - sin(a)) * 3.6, 16, false);
      }
      m.set('#ffe8a0', 2.4).cyl(0, y + 3.5, -3, 0.08, 0.02, 2, 6);
    } else {
      // a crescent moon on a stand
      const P = K.arc(0, y + 3, 2.2, 0.9, 5.4, 12);
      K.stroke(m, P, 0, '#ffe070', 3.6, 0.24);
      m.set('#4a4458').box(0, y, -0.2, 0.2, 1, 0.2);
    }
  };
  top(H);
  K.tubes(m, -w / 2 + 0.3, 4.5, w / 2 - 0.3, H - 0.3, 0.12, tube, 3.2, 0.1);
  for (const x of [-4.2, 4.2]) {
    c.m.set('#7a5a50', 0.05).cyl(x, 0, 0.9, 0.42, 0.5, 0.7, 8);
    c.m.set('#3a7a50', 0.12, 0, 0.25).cyl(x, 0.7, 0.9, 0.7, 0.45, 0.8, 8, false).cyl(x, 1.5, 0.9, 0.45, 0.05, 0.7, 8, false);
  }
  K.halo(g, 0, H * 0.7, 0.8, w * 1.5, H * 1.3, tube, 0.14);
  K.pool(g, 0, 1.6, w, 6, tone, 0.3, 0.06);
  return tube;
}

/** The wooden station: white plaster between dark beams, a steep roof, a small tower with a clock */
export function station(c) {
  const { m, g } = c,
    A = art(),
    w = 26,
    H = 4.6,
    D = 9;
  m.set('#e8dcc4', 0.16).box(0, 0, -D / 2, w, H, D);
  for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 13) m.set('#4a3020', 0.05).box(x, 0, 0.04, 0.26, H, 0.16, 'fd');
  m.set('#4a3020', 0.05)
    .box(0, 3.1, 0.05, w, 0.24, 0.18, 'f')
    .box(0, H - 0.2, 0.05, w, 0.24, 0.18, 'f');
  for (let i = 0; i < 12; i++)
    if (abs(i - 5.5) > 1.6) m.set('#ffd898', 1.3).box(-w / 2 + (i + 0.5) * (w / 13) + 0.95, 1.1, 0.06, 1.2, 1.7, 0.06, 'fd');
  // the roof, its gable over the door
  const R = (x0, x1, y, z0, z1, rise) => {
    m.set('#3c5048', 0.06, 0.2).quad([x0, y, z1], [x1, y, z1], [x1, y + rise, (z0 + z1) / 2], [x0, y + rise, (z0 + z1) / 2]);
    m.quad([x1, y, z0], [x0, y, z0], [x0, y + rise, (z0 + z1) / 2], [x1, y + rise, (z0 + z1) / 2]);
    m.set('#e0d4bc', 0.12)
      .tri([x0, y, z0], [x0, y, z1], [x0, y + rise, (z0 + z1) / 2])
      .tri([x1, y, z1], [x1, y, z0], [x1, y + rise, (z0 + z1) / 2]);
  };
  R(-w / 2 - 0.8, w / 2 + 0.8, H, -D - 0.8, 0.9, 4.2);
  into(c, 0, 0, 0, Q, () => R(-2.4, 7, H + 0.05, -4.4, 4.4, 3.8));
  m.set('#2c1c14').box(0, 0.05, 0.1, 5, 3.05, 0.1, 'fd');
  m.set('#ffe0a0', 1.35).quad([-2.2, 0.1, 0.18], [2.2, 0.1, 0.18], [2.2, 2.9, 0.18], [-2.2, 2.9, 0.18]);
  for (const x of [-1.1, 0, 1.1]) m.set('#4a3020', 0.05).box(x, 0.1, 0.22, 0.1, 2.8, 0.08, 'fd');
  K.plate(c, A.harajuku, 0, 3.3, 1.2, 1.15, { e: 1.2 });
  // the clock tower
  m.set('#e8dcc4', 0.16).box(0, H + 3.2, -4.4, 2.4, 3, 2.4);
  m.set('#3c5048', 0.06).cyl(0, H + 6.2, -4.4, 2.1, 0.05, 3.4, 4, false);
  m.set('#4a3020').box(0, H + 9.4, -4.4, 0.08, 1.4, 0.08);
  face(m, 0, H + 4.8, -3.16, 0.85);
  K.halo(g, 0, 3, 1.4, 20, 9, '#ffcf90', 0.15);
  K.pool(g, 0, 3, w, 8, '#ffd8a0', 0.28, 0.06);
}
/** A clock that stands at ten to three */
export function face(m, x, y, z, R) {
  const N = 16;
  m.set('#fff4d8', 1.5);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI,
      b = ((i + 1) / N) * 2 * PI;
    m.tri([x, y, z], [x + cos(a) * R, y + sin(a) * R, z], [x + cos(b) * R, y + sin(b) * R, z]);
  }
  const hand = (t, l, w) => m.set('#1c1420').bar([x, y, z + 0.04], [x + sin(t) * l, y + cos(t) * l, z + 0.04], w);
  hand((50 / 60) * 2 * PI, R * 0.82, 0.07);
  hand((2.83 / 12) * 2 * PI, R * 0.55, 0.11);
}
/** A petrol station: a bright roof on posts, four pumps, a shop behind */
export function fuel(c) {
  const { m, g } = c,
    A = art();
  m.set('#565260', 0.02, 0.5).quad([-15, 0.05, 1], [15, 0.05, 1], [15, 0.05, -20], [-15, 0.05, -20]);
  m.set('#f4f0f4', 0.14).box(0, 5.2, -8, 24, 0.9, 13, '');
  m.set('#e03028', 1.3).box(0, 5.35, -1.46, 24.1, 0.55, 0.12, 'f');
  m.set('#ffd030', 1.6).box(0, 5.25, -1.42, 24.1, 0.09, 0.12, 'f');
  for (const x of [-7, 0, 7]) for (const z of [-5, -11]) m.set('#fff8ec', 3).quad([x + 1.6, 5.19, z - 0.5], [x - 1.6, 5.19, z - 0.5], [x - 1.6, 5.19, z + 0.5], [x + 1.6, 5.19, z + 0.5]).quad([x - 1.6, 5.19, z - 0.5], [x + 1.6, 5.19, z - 0.5], [x + 1.6, 5.19, z + 0.5], [x - 1.6, 5.19, z + 0.5]); // prettier-ignore
  for (const x of [-7.5, 7.5]) {
    m.set('#d8d4dc', 0.08).box(x, 0, -8, 0.5, 5.2, 0.5);
    m.set('#c8c4cc', 0.05).box(x, 0, -8, 1.4, 0.2, 7);
    for (const z of [-5.6, -10.4]) {
      m.set('#e03028', 0.2).box(x, 0.2, z, 0.9, 1.7, 0.6);
      m.set('#e8fff0', 1.4).box(x + (x > 0 ? -0.46 : 0.46), 1.2, z, 0.04, 0.4, 0.4, '');
    }
  }
  m.set('#e8e4ea', 0.1).box(0, 0, -18, 20, 4, 5);
  into(c, 0, 0, -15.5, 0, () => arcade(c, 18, ['mart', 'mart'], { h: 3.4, tint: '#ff7050' }));
  // its board on a tall post at the kerb
  m.set('#a8a4b0', 0.05).box(12.6, 0, 0, 0.4, 7, 0.4);
  into(c, 12.6, 0, 0, Q, () => {
    m.set('#ffffff', 1.4, 0, 1).sign(A.oil, 0, 6.6, 0.3, 5.2, undefined);
    m.set('#ffffff', 1.4, 0, 1);
    m.move(0, 0, 0, PI).sign(A.oil, 0, 6.6, 0.3, 5.2).pop();
  });
  K.halo(g, 0, 4, -3, 34, 14, '#fff0e0', 0.14);
  K.pool(g, 0, -6, 30, 24, '#fff4e8', 0.4, 0.08);
}
/** The family restaurant on stilts, its long window full of people who do not want to go home */
export function diner(c) {
  const { m, g } = c,
    A = art();
  m.set('#4a4454', 0.02, 0.4).box(0, 0, -8, 22, 0.1, 14, 'd');
  for (const x of [-9, -3, 3, 9]) for (const z of [-3, -13]) m.set('#8a8490', 0.05).box(x, 0, z, 0.6, 3, 0.6);
  m.set('#d85a28', 0.14).box(0, 3, -8, 22, 1, 12, '').box(0, 6.9, -8, 23, 0.9, 13, '');
  for (let i = 0; i < 3; i++) K.panel(m, A.shop.cafe, -10.6 + i * 7.1, 4, -3.6 + i * 7.1, 6.9, -2, 1.25);
  m.set('#c04820', 0.1).box(-10.9, 4, -8, 0.3, 3, 12, '').box(10.9, 4, -8, 0.3, 3, 12, '');
  m.set('#ffe070', 3).box(0, 7.7, -1.44, 23, 0.1, 0.1, 'f');
  K.plate(c, A.diner, 0, 8.1, -2, 1.7, { e: 1.45 });
  K.halo(g, 0, 6, -1, 30, 14, '#ffb060', 0.16);
  K.pool(g, 0, 0, 24, 12, '#ffd090', 0.3, 0.12);
}

/** A tree of the avenue: trunk, a few big limbs, clouds of leaves with small steady lights in them */
export function tree(c, x, z, h, lit = 0.62) {
  const { m, d, r } = c,
    A = art(),
    k = h / 11;
  m.set('#5a4a48', 0.03).cyl(x, 0, z, 0.3 * k, 0.19 * k, h * 0.5, 7, false);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + r(),
      q = h * 0.2;
    m.bar([x, h * 0.42, z], [x + cos(a) * q, h * 0.7, z + sin(a) * q], 0.16 * k);
  }
  const cloud = (cx, cy, cz, w, hh, a, rect, e) => {
    m.set('#ffffff', e, 0, rect === A.lit ? 1.25 : 8.25, r());
    m.move(cx, cy, cz, a);
    m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, hh, 0], [-w / 2, hh, 0], rect.uv).quad([w / 2, 0, 0], [-w / 2, 0, 0], [-w / 2, hh, 0], [w / 2, hh, 0], rect.uv); // prettier-ignore
    m.pop();
  };
  const w = h * 0.78,
    a0 = r() * 3;
  for (let i = 0; i < 3; i++) cloud(x, h * 0.36, z, w, h * 0.64, a0 + (i * PI) / 3, i ? A.leaf : A.lit, i ? 0 : lit);
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.1;
    cloud(
      x + cos(a) * w * 0.27,
      h * (0.42 + 0.1 * r()),
      z + sin(a) * w * 0.27,
      w * 0.6,
      h * 0.42,
      a,
      i === 1 ? A.lit : A.leaf,
      i === 1 ? lit : 0,
    );
  }
  // the grating at its foot, and a lamp in it that lights the trunk
  d.set('#2c2a36').box(x, 0, z, 1.4, 0.04, 1.4, 'd');
  c.g.set('#ffcf88', 0.16, 0, 1).quad([x - 2.4, h * 0.12, z], [x + 2.4, h * 0.12, z], [x + 2.4, h * 0.62, z], [x - 2.4, h * 0.62, z]);
}
