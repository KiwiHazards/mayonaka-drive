// Shared pieces for the downtown blocks. Every builder draws in a lot's own frame:
// x runs along the street (to the viewer's right), +z points out to the road, y = 0 is the pavement and the front wall stands at z = 0.
import { THREE, Atlas, V3, lin, pick, lerp } from '../../kit.js';

export const Q = Math.PI / 2;

// ---------- painting (about 30 px per metre) ----------
export const px = (g, c, x, y, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};
export const disc = (g, c, x, y, rx, ry = rx) => {
  g.fillStyle = c;
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry))));
    if (w) g.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1);
  }
};
export const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
export const T = (g, s, x, y, c, size = 16, v = false) => Atlas.text(g, s, Math.round(x), Math.round(y), c, size, v);
export const TC = (g, s, x, y, c, size = 16) => T(g, s, x - Atlas.measure(s, size) / 2, y, c, size);
/** colour steps from the top down, with a dithered seam */
export const bands = (g, w, h, cs, y0 = 0) => {
  const d = (h - y0) / cs.length;
  cs.forEach((c, i) => {
    px(g, c, 0, y0 + i * d, w, d + 1);
    if (i) for (let x = i % 2; x < w; x += 2) px(g, c, x, y0 + i * d - 1);
  });
};
/** a shelf of small coloured things standing on y */
export const goods = (g, r, x, y, w, pal, [lo, hi] = [6, 11], tw = 3) => {
  for (let i = x; i < x + w - tw; i += tw + (r() < 0.2 ? 2 : 0)) {
    const h = lo + r() * (hi - lo);
    px(g, pick(r, pal), i, y - h, tw - (r() < 0.3 ? 1 : 0), h);
    if (r() < 0.4) px(g, '#f8ecd0', i, y - h * 0.6, tw - 1, 1);
  }
};
export const figure = (g, x, y, c = '#1c1016', s = 1) => {
  disc(g, c, x, y - 34 * s, 5 * s);
  px(g, c, x - 7 * s, y - 29 * s, 14 * s, 17 * s);
  px(g, c, x - 5 * s, y - 13 * s, 4 * s, 13 * s);
  px(g, c, x + 1 * s, y - 13 * s, 4 * s, 13 * s);
};

/** A painted shop interior, 240 x 90, seen through its open front */
/** one colour scheme per wording, so each sign is painted only once */
export const inkOf = (t, list) => list[[...t].reduce((n, ch) => n + ch.charCodeAt(0), 0) % list.length];

/** hands out names in turn, so neighbours never share one */
export const cycler = () => {
  const at = new Map();
  return list => {
    const i = at.get(list) ?? 0;
    at.set(list, i + 1);
    return list[i % list.length];
  };
};

export const shopTile = (atlas, fn) => atlas.draw(240, 90, fn);

// ---------- frames ----------
/** draw fn in a frame standing at x, y, z of the current one, turned by ry */
export function sub(c, x, y, z, ry, fn) {
  c.m.move(x, y, z, ry);
  c.d.move(x, y, z, ry);
  c.g.move(x, y, z, ry);
  fn();
  c.m.pop();
  c.d.pop();
  c.g.pop();
}

// ---------- flat pieces ----------
/** textured, self-lit panel facing +z */
export const panel = (m, rect, x0, y0, x1, y1, z, e = 1, mode = 1, seed = 0, tint = '#ffffff') =>
  m.set(tint, e, 0, mode, seed).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], rect.uv);
/** a lit board of height h (width from its painting, never wider than max) on a shallow box. Returns its width. */
export function plate(c, rect, x, y, z, h, { e = 1.3, max = 1e9, box = '#1a1420', mode = 1 } = {}) {
  let w = (h * rect.w) / rect.h;
  if (w > max) {
    h *= max / w;
    w = max;
  }
  if (box) c.m.set(box, 0.05).box(x, y - 0.06, z - 0.08, w + 0.12, h + 0.12, 0.14, 'fd');
  panel(c.m, rect, x - w / 2, y, x + w / 2, y + h, z, e, mode, (x * 0.173 + y * 0.31) % 1);
  return w;
}
/** two-sided sign standing out from the wall, read by traffic coming either way */
export function blade(c, rect, x, y, h, { e = 1.35, z = 0.2, col = '#ff5a6e', halo: k = 0.22, mode = 1 } = {}) {
  let w = (h * rect.w) / rect.h;
  if (w > 1.35) {
    h *= 1.35 / w;
    w = 1.35;
  }
  const z1 = z + w,
    m = c.m;
  m.set('#1c1822', 0.05).box(x, y - 0.08, z + w / 2, 0.16, h + 0.16, w + 0.08, '');
  m.set('#ffffff', e, 0, mode, (x * 0.37 + y * 0.11) % 1);
  m.quad([x + 0.09, y, z1], [x + 0.09, y, z], [x + 0.09, y + h, z], [x + 0.09, y + h, z1], rect.uv);
  m.quad([x - 0.09, y, z], [x - 0.09, y, z1], [x - 0.09, y + h, z1], [x - 0.09, y + h, z], rect.uv);
  m.set(col, 1.6)
    .box(x, y - 0.14, z1 + 0.05, 0.1, h + 0.28, 0.05, 'd')
    .set('#1c1822')
    .box(x, y + h * 0.5, z / 2, 0.08, 0.08, z, 'fbd');
  if (k) {
    halo(c.g, x + 0.14, y + h / 2, z + w / 2, w + 1.6, h + 1.6, col, k, Q);
    halo(c.g, x - 0.14, y + h / 2, z + w / 2, w + 1.6, h + 1.6, col, k, Q);
  }
  return h;
}

// ---------- additive light (haze mesher) ----------
export function halo(g, x, y, z, w, h, color, k, ry = 0) {
  const c = (Math.cos(ry) * w) / 2,
    s = (-Math.sin(ry) * w) / 2;
  g.set(color, k, 0, 1).quad(
    [x - c, y - h / 2, z - s],
    [x + c, y - h / 2, z + s],
    [x + c, y + h / 2, z + s],
    [x - c, y + h / 2, z - s],
    [0, 0, 1, 1],
  );
}
/** light lying on the ground */
export const pool = (g, x, z, w, d, color, k, y = 0.04) =>
  g
    .set(color, k, 0, 1)
    .quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 0, 1, 1]);

// ---------- building parts ----------
/** neon tube round a rectangle */
export function tubes(m, x0, y0, x1, y1, z, color, e = 3.2, t = 0.07, mode = 0, seed = 0) {
  m.set(color, e, 0, mode, seed)
    .box((x0 + x1) / 2, y0, z, x1 - x0, t, t, 'fd')
    .box((x0 + x1) / 2, y1 - t, z, x1 - x0, t, t, 'fd');
  m.box(x0, y0, z, t, y1 - y0, t, 'fdt').box(x1, y0, z, t, y1 - y0, t, 'fdt');
}
/** neon drawn along points in the front plane */
export function stroke(m, pts, z, color, e = 3.4, t = 0.12, mode = 0, seed = 0) {
  m.set(color, e, 0, mode, seed);
  for (let i = 0; i + 1 < pts.length; i++) m.bar([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], t);
}
export const arc = (x, y, r, a0, a1, n = 8, ry = r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(a0, a1, i / n);
    return [x + Math.cos(a) * r, y + Math.sin(a) * ry];
  });
/** striped canvas awning with a hanging edge */
export function awning(c, x, y, w, out, drop, cols, e = 0.22) {
  const n = Math.max(2, Math.round(w / 0.7)),
    s = w / n;
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + i * s,
      b = a + s;
    c.m.set(cols[i % cols.length], e);
    c.m.quad([a, y - drop, out], [b, y - drop, out], [b, y, 0], [a, y, 0]);
    c.m.quad([a, y - drop - 0.25, out], [b, y - drop - 0.25, out], [b, y - drop, out], [a, y - drop, out]);
    c.m.quad([a, y, 0], [b, y, 0], [b, y - drop, out], [a, y - drop, out]);
  }
}
/** pitched eave of clay tiles standing out from the wall */
export function eave(c, x, y, w, out, rise, col = '#2c3248') {
  const a = x - w / 2,
    b = x + w / 2,
    m = c.m;
  m.set(col, 0.06, 0.3).quad([a, y, out], [b, y, out], [b, y + rise, -0.05], [a, y + rise, -0.05]);
  m.set('#4a2e20', 0.12).quad([a, y - 0.05, -0.05], [b, y - 0.05, -0.05], [b, y - 0.05, out], [a, y - 0.05, out]);
  m.set('#171a28', 0.05).box(x, y - 0.1, out, w, 0.12, 0.1, 'd');
  for (let u = a + 0.3; u < b; u += 1.15) c.d.set('#454e70', 0.1).bar([u, y + 0.04, out], [u, y + rise + 0.04, -0.05], 0.09);
  m.set(col, 0.08).box(x, y + rise - 0.06, 0.02, w, 0.14, 0.14, 'd');
}
/** paper lantern, lit from inside */
export function lantern(m, x, y, z, r, h, col = '#ff4a2a', e = 1.35) {
  m.set(col, e * 1.1).cyl(x, y, z, r * 0.62, r, h * 0.5, 6, false);
  m.set(col, e * 0.9).cyl(x, y + h * 0.5, z, r, r * 0.62, h * 0.5, 6, false);
  m.set('#1a1014', 0.1).box(x, y + h, z, r, h * 0.1, r, 'd');
}
/** recessed shop: painted back wall, reveals, floor and ceiling, open to the street */
export function recess(c, w, h, depth, tile, { wall = '#6a4430', floor = '#4a3224', ceil = '#c89a68', e = 0.95 } = {}) {
  const m = c.m,
    a = -w / 2,
    b = w / 2,
    z = -depth;
  // half tint and twice the glow: the room lights itself and takes little of the street lamps
  panel(m, tile, a, 0, b, h, z, e * 2, 1, 0, [0.5, 0.5, 0.5]);
  m.set(floor, 0.35).quad([a, 0.01, 0], [b, 0.01, 0], [b, 0.01, z], [a, 0.01, z]);
  m.set(ceil, 0.5).quad([a, h, z], [b, h, z], [b, h, 0], [a, h, 0]);
  m.set(wall, 0.3).quad([a, 0, z], [a, 0, 0], [a, h, 0], [a, h, z]).quad([b, 0, 0], [b, 0, z], [b, h, z], [b, h, 0]);
}
/** posts either side of a shop */
export const posts = (c, w, h, col, t = 0.3, e = 0.08) =>
  c.m
    .set(col, e)
    .box(-w / 2 + t / 2, 0, -t / 2, t, h, t, 'fd')
    .box(w / 2 - t / 2, 0, -t / 2, t, h, t, 'fd');
/** storeys above a shop: a box of lit rooms with a roof edge */
export function body(c, x, y0, w, y1, D, opts, z = 0) {
  c.m.building(x, y0, z - D / 2, w, y1 - y0, D, opts);
}
/** water tank, plant room, aerials and a red light: what breaks up a flat roof */
export function rooftop(c, x, y, w, D, r, red = true) {
  const m = c.d,
    u = x + (r() - 0.5) * w * 0.5,
    z = -D * (0.35 + r() * 0.4);
  c.m.set('#2a2634', 0.05).box(x - w * 0.2, y, -D * 0.6, Math.min(3, w * 0.35), 1.6, 2.6, 'd');
  if (r() < 0.5) {
    c.m.set('#4a4250', 0.08).cyl(u, y + 1, z, 0.9, 0.9, 1.5, 7);
    for (const s of [-0.6, 0.6]) m.set('#1c1a24').box(u + s, y, z, 0.12, 1.1, 0.12);
  } else {
    m.set('#24222c', 0.05).box(u, y, z, 0.1, 4, 0.1);
    for (let k = 0; k < 3; k++) m.box(u, y + 2.2 + k * 0.7, z, 1.3 - k * 0.3, 0.06, 0.06);
    if (red) m.set('#ff3030', 4, 0, 4, r()).box(u, y + 4, z, 0.18, 0.18, 0.18);
  }
}
/** air conditioner and drain pipe for side walls and alleys */
export function services(c, x, y1, z, r) {
  c.d.set('#5a5660', 0.05).box(x, 0, z, 0.12, y1, 0.12, 'd');
  for (let y = 3.4; y < y1 - 1; y += 3.1)
    if (r() < 0.7) {
      c.d.set('#8a8890', 0.08).box(x + 0.55, y, z + 0.14, 0.8, 0.55, 0.3);
      c.d.set('#2a2830').box(x + 0.45, y + 0.08, z + 0.3, 0.4, 0.4, 0.02);
    }
}

/**
 * A corner building's footprint: a square S on a side whose street corner is cut off at 45 degrees.
 * The lot frame here has the corner at the origin, one street along +z (x from -S to 0) and one along +x (z from -S to 0).
 * Draws the walls and roof from y0 to y1; returns the three street walls as frames {x, z, ry, w} for dressing.
 */
export function prism(c, S, cut, y0, y1, { wall, style = 0, seed = 0.4, bright = 1, cw = 3, fh = 3.4, roof = '#1c1a26', lip = 0.6 }) {
  const m = c.m,
    P = [
      [-S, 0],
      [-cut, 0],
      [0, -cut],
      [0, -S],
      [-S, -S],
    ];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(len / cw)),
      ny = Math.max(1, Math.round((y1 - y0) / fh)),
      o = i * 23 + Math.floor(seed * 40);
    m.set(wall, bright, style, 2, seed).quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [o, 0, o + n, ny]);
    if (lip && i < 3) m.set(wall, 0.12).bar([a[0], y1 + lip / 2, a[1]], [b[0], y1 + lip / 2, b[1]], lip);
  });
  m.set(roof);
  for (let i = 1; i + 1 < P.length; i++) m.tri([P[0][0], y1, P[0][1]], [P[i][0], y1, P[i][1]], [P[i + 1][0], y1, P[i + 1][1]]);
  return [
    { x: -(S + cut) / 2, z: 0, ry: 0, w: S - cut },
    { x: -cut / 2, z: -cut / 2, ry: Q / 2, w: cut * Math.SQRT2 },
    { x: 0, z: -(S + cut) / 2, ry: Q, w: S - cut },
  ];
}
export const onWall = (c, f, fn, y = 0) => sub(c, f.x, y, f.z, f.ry, () => fn(f.w));

export { THREE, V3, lin };
