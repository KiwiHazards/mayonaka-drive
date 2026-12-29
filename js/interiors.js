// The seven campaign cabins: dash, hood over the gauges, steering wheel, centre stack and console, seats, door cards and
// the things left lying about. Everything goes into the meshes the cabin already had, so no car draws more than before.
// Cabin space is the first coupe's: the driver sits at x 0.36, -z is forward. heroCabin (cars.js) moves and narrows it to
// fit each shell and calls seat, front, door and odds; steering builds the wheel; hood is read by js/cockpit.js too.
import { THREE, lin } from './kit.js';
import { patch, span, pad as rounded, lathe, blob } from './cars.js';
import { recordOf, shapeOf } from './carlist.js';

const PI = Math.PI,
  CX = 0.36, // the driver
  BASE = 0.835, // where the hood over the gauges stands
  CHROME = [0.42, 0.43, 0.47],
  BRIGHT = [0.6, 0.6, 0.66],
  GOLD = [0.62, 0.42, 0.14],
  BLACK = '#0c090c',
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Rounded boxes: thin and small ones take half the steps, which is all that can be seen of their corners */
const pad = (m, x, y, z, w, h, d, r, seg = Math.min(w, h, d) < 0.06 || Math.max(w, h, d) < 0.15 ? 1 : 2) =>
  rounded(m, x, y, z, w, h, d, r, seg);

// ---------- the hood over the gauges ----------
// inner: a from -1 (left foot) over the top to 1 (right foot), gives [x from the driver, y] of the inside of the opening
const round =
  (w, top, n, bump = () => 0) =>
  a => {
    const t = (PI * (a + 1)) / 2,
      c = -Math.cos(t),
      s = Math.sin(t),
      k = 1 / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n),
      x = c * k * w;
    return [x, BASE + Math.max(0, s * k) * (top - BASE + bump(x))];
  };
/** A folded outline through corners [x, y] from the left foot to the right foot */
const folded = pts => {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[len.length - 1];
  const f = a => {
    const d = ((a + 1) / 2) * L;
    let i = 0;
    while (i < pts.length - 2 && d > len[i + 1]) i++;
    return mix(pts[i], pts[i + 1], clamp((d - len[i]) / (len[i + 1] - len[i]), 0, 1));
  };
  // sample at the corners, so they stay sharp
  f.at = len.map(d => (d / L) * 2 - 1);
  return f;
};
const samples = f => (f.at ? f.at.flatMap((v, i) => (i ? [(f.at[i - 1] + v) / 2, v] : [v])) : span(-1, 1, 22));
/** Height of the hood's outer skin above x from the driver: where the shift light stands */
export function hoodTop(hood, x) {
  let y = BASE;
  for (const a of span(-1, 1, 240)) {
    const p = hood.shape(a);
    if (Math.abs(p[0] - x) < 0.006) y = Math.max(y, p[1]);
  }
  return y + hood.thick;
}
/** The inside of the hood as a surface, for the hood itself and for the cluster's light in it (cockpit.js). lift: kept clear of it */
export function hoodInside(hood, lift = 0) {
  const top = hood.shape(0)[1] - BASE;
  return {
    us: samples(hood.shape),
    at: (a, b) => {
      const p = hood.shape(a),
        h = (p[1] - BASE) / top;
      return [
        CX + p[0] * (1 - lift / 0.214),
        BASE + (p[1] - BASE - lift * h) * (1 + 0.15 * (b - 1)),
        -0.36 + b * 0.122 + (1 - Math.min(1, h)) * 0.04 * b,
      ];
    },
  };
}
/** The hood: outer skin, lip, the dark inside with the display's own light on it, and the plate behind */
function binnacle(k, hood, { skin, lip, trim = null, glow = [0.05, 0.95, 0.78], back = -0.56 }) {
  const { m, st } = k,
    A = samples(hood.shape),
    t = hood.thick,
    top = hood.shape(0)[1] - BASE,
    outer = (a, b) => {
      const p = hood.shape(a),
        h = (p[1] - BASE) / top;
      return [
        CX + p[0] * (1 + t / 0.214),
        BASE + (p[1] - BASE + t * Math.min(1, h * 1.4)) * (1 + 0.3 * (b - 1)),
        THREE.MathUtils.lerp(back, -0.235, b) + (1 - Math.min(1, h)) * 0.05 * b,
      ];
    },
    inside = hoodInside(hood).at,
    flat = !!hood.shape.at;
  st(skin, 0.03, 0.15);
  if (flat)
    for (let i = 0; i + 1 < hood.shape.at.length; i++) {
      const [u, v] = [hood.shape.at[i], hood.shape.at[i + 1]];
      for (let j = 0; j < 3; j++) m.quad(outer(u, j / 3), outer(v, j / 3), outer(v, (j + 1) / 3), outer(u, (j + 1) / 3));
    }
  else patch(m, outer, A, span(0, 1, 5), [0, 1, 0]);
  st(...lip);
  patch(m, (a, v) => mix(outer(a, 1), inside(a, 1), v), A, [0, 1], [0, 0, 1]);
  patch(m, inside, A, span(0, 1, 5), [0, -1, 0], {
    shade: (a, b) =>
      st(
        mix(
          lin('#1a1418'),
          glow.map(v => v * 0.3),
          (1 - b) ** 1.5,
        ),
        0.5 * (1 - b) ** 1.4 + 0.02,
      ),
  });
  st('#050708', 0.1);
  patch(m, (a, v) => mix([inside(a, 0)[0], 0.828, -0.352], inside(a, 0), v), A, [0, 1], [0, 0, 1]);
  if (trim) {
    st(...trim);
    m.tube(
      A.map(a => {
        const p = mix(outer(a, 1), inside(a, 1), 0.35);
        return [p[0], p[1], p[2] + 0.004];
      }),
      0.0042,
      5,
    );
  }
}

// ---------- the dash ----------
const XS = [-0.71, -0.6, -0.45, -0.3, -0.19, -0.176, -0.09, 0, 0.122, 0.138, 0.25, 0.36, 0.47, 0.582, 0.598, 0.65, 0.71];
/**
 * The top, from the foot of the screen over the front edge. prof: seven [z, y] from the screen to under the lip, never
 * higher than the first coupe's. drop(x, v): lower here and there. facet: folded flat pieces in place of a smooth skin.
 * Returns the surface f(x, v).
 */
function dashTop(k, { prof, drop = () => 0, colour, emit = 0.02, gloss = 0.12, facet = false, xs = XS }) {
  const { m, st, S, front, dy, dz, kx } = k,
    F0 = front ?? -0.86,
    top = [[F0, 0.895], [front == null ? -0.72 : F0 + 0.39 * (-0.5 - F0), prof[1][1]], ...prof.slice(2)];
  const f = (x, v) => {
    const i = Math.min(top.length - 2, Math.floor(v)),
      p = mix(top[i], top[i + 1], v - i);
    if (front != null && v < 3) p[1] = Math.min(p[1], S.top(x * kx, p[0] + dz) - 0.012 - dy);
    const q = Math.max(clamp((0.256 - Math.abs(x - CX)) / 0.012, 0, 1), clamp((0.176 - Math.abs(x + 0.012)) / 0.012, 0, 1));
    return [
      x,
      p[1] - 0.012 * (x / 0.7) ** 4 - drop(x, v) * clamp(v - 1, 0, 1) - q * 0.03 * clamp(v - 2, 0, 1),
      p[0] + 0.05 * (x / 0.7) ** 4 * (v / 6) - q * 0.1 * clamp(v - 2, 0, 1),
    ];
  };
  st(colour, emit, gloss);
  if (facet)
    for (let i = 0; i + 1 < xs.length; i++)
      for (let j = 0; j < 6; j++) m.quad(f(xs[i], j + 1), f(xs[i + 1], j + 1), f(xs[i + 1], j), f(xs[i], j));
  else patch(m, f, xs, span(0, 6, 18), [0, 1, 0.3]);
  return f;
}
/** A line along the dash from x0 to x1: v down the profile (4 to 5 is the front edge), off lifts it clear of the skin */
function edge(k, f, x0, x1, v, r, off = [0, 0, 0], n = 6, seg = 6) {
  k.m.tube(
    span(x0, x1, n).map(x => {
      const p = f(x, v);
      return [p[0] + off[0], p[1] + off[1], p[2] + off[2]];
    }),
    r,
    seg,
  );
}
/** Under the lip: the shadow line, the face down to the heater and the padded lower edge */
function face(k, f, colour, lower) {
  const { m, st } = k;
  st('#0e0a0d');
  for (const [a, b] of [
    [-0.71, -0.19],
    [0.65, 0.71],
  ]) {
    const y = Math.min(f(a, 6)[1], f(b, 6)[1]) + 0.001;
    m.quad([a, y, -0.345], [b, y, -0.345], [b, y, -0.31], [a, y, -0.31]);
  }
  st(colour, 0.02);
  const xs = [-0.71, -0.45, -0.19, 0.13, 0.36, 0.59, 0.71];
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]],
      h = x => (x > 0.13 && x < 0.59 ? 0.832 : Math.min(0.856, f(x, 6)[1] + 0.006));
    m.quad([a, 0.6, -0.35], [b, 0.6, -0.35], [b, h((a + b) / 2), -0.338], [a, h((a + b) / 2), -0.338]);
  }
  st(lower);
  pad(m, 0, 0.55, -0.3, 1.42, 0.16, 0.14, 0.05);
}
/** Column and the two stalks behind the wheel */
function column(k, colour) {
  const { m, st } = k;
  st(colour);
  m.bar([CX, 0.8, -0.33], [CX, 0.835, -0.1], 0.075, 8);
  st('#0e0b0e', 0, 0.4);
  m.bar([CX + 0.03, 0.842, -0.17], [CX + 0.165, 0.868, -0.19], 0.013, 6);
  m.bar([CX - 0.03, 0.842, -0.17], [CX - 0.165, 0.862, -0.19], 0.013, 6);
}
/** A square vent: a dark mouth with slats in a frame */
function vent(k, x, y, w, h, n, ry = 0, slat = '#8a7074', frame = '#7d686c', upright = false) {
  const { m, st } = k;
  m.move(x, y, -0.325, ry);
  st('#060406');
  m.box(0, 0, 0, w, h, 0.008, '');
  st(slat, 0.22);
  for (let i = 0; i < n; i++)
    if (upright) m.box(-w / 2 + (w * (i + 0.5)) / n, 0.003, 0.007, (w / n) * 0.35, h - 0.006, 0.006, '');
    else m.box(0, (h * (i + 0.3)) / n, 0.007, w - 0.008, (h / n) * 0.4, 0.006, '');
  st(frame, 0.16);
  for (const yy of [-0.004, h]) m.box(0, yy, 0.005, w + 0.008, 0.005, 0.016, '');
  for (const s of [-1, 1]) m.box((s * w) / 2, 0, 0.005, 0.005, h, 0.016, '');
  m.pop();
}
/** A round disc or collar facing the seats, turned from a profile of [radius, towards the driver] */
function turned(m, x, y, z, prof, seg = 12) {
  m.push(new THREE.Matrix4().makeRotationY(-PI / 2).setPosition(x, y, z));
  lathe(m, prof, seg);
  m.pop();
}
/** A round vent, with a coloured collar */
function eyeVent(k, x, y, r, collar, emit = 0.12) {
  const { m, st } = k;
  st('#060406');
  turned(m, x, y, -0.33, [
    [r, 0],
    [r, 0.008],
    [0, 0.008],
  ]);
  st(collar, emit, 0.8);
  turned(m, x, y, -0.33, [
    [r + 0.009, 0],
    [r + 0.009, 0.018],
    [r, 0.022],
    [r - 0.003, 0.012],
  ]);
  st('#8a7a80', 0.18);
  for (const d of [-0.45, 0, 0.45]) m.box(x, y + r * d - 0.002, -0.319, 1.8 * r * Math.sqrt(1 - d * d), 0.004, 0.003, '');
}
/** A knob with a cap, on the stack's face */
function knob(k, x, y, z, r, cap, emit = 0.25, body = '#241d22') {
  const { m, st } = k;
  st(body, 0.05, 0.5);
  turned(m, x, y, z, [
    [r * 1.25, 0],
    [r, 0.005],
    [r * 0.92, 0.019],
    [0, 0.019],
  ]);
  st(cap, emit, 0.6);
  turned(m, x, y, z, [
    [r * 0.62, 0.019],
    [r * 0.55, 0.022],
    [0, 0.022],
  ]);
  st([1, 0.62, 0.2], 1.6);
  m.box(x, y + r * 0.68, z + 0.0196, 0.0028, r * 0.26, 0.001, '');
}
/** Keys in a row: each colour one key, with a lit mark */
function keys(k, x0, x1, y, z, h, colours, mark = [1, 0.62, 0.2]) {
  const { m, st } = k,
    w = (x1 - x0) / colours.length;
  colours.forEach((c, i) => {
    st(c, 0.12, 0.5);
    m.box(x0 + w * (i + 0.5), y, z, w * 0.82, h, 0.01, '');
    if (mark) {
      st(mark, 1.1);
      m.box(x0 + w * (i + 0.5), y + h * 0.3, z + 0.0056, w * 0.34, Math.min(0.004, h * 0.3), 0.001, '');
    }
  });
}
/** A cassette lying on something, label up */
function cassette(k, x, y, z, ry, body, label) {
  const { m, st } = k;
  m.move(x, y, z, ry, 0, 0, 0.85);
  st(body, 0.06, 0.5);
  m.box(0, 0, 0, 0.108, 0.015, 0.068, '');
  st(label, 0.08, 0.3);
  m.box(0, 0.0155, 0.004, 0.09, 0.002, 0.036, '');
  st('#171017');
  for (const s of [-1, 1]) m.cyl(s * 0.022, 0.0168, 0.004, 0.008, 0.008, 0.002, 8);
  m.pop();
}
/** The centre stack's own frame: the face is at z 0.005, the part seen from the seat is y 0.13 to 0.31 */
function stackAt(k, s, body) {
  const { m } = k;
  m.move(...s.at, s.ry, s.rx);
  body();
  m.pop();
}
const STACK = { at: [-0.01, 0.615, -0.32], ry: 0.16, rx: -0.05 };
/** Black glass round the radio's display (the display itself is drawn by the gauges) */
function glass(k, rect, frame = null, grow = 0.007) {
  const { m, st } = k,
    [x0, y0, x1, y1] = rect,
    x = (x0 + x1) / 2,
    w = x1 - x0;
  st('#050305', 0, 0.8);
  m.box(x, y0 - 0.004, 0.008, w + 0.008, y1 - y0 + 0.008, 0.006, '');
  if (!frame) return;
  st(...frame);
  for (const y of [y0 - grow - 0.004, y1 + 0.004]) m.box(x, y, 0.011, w + grow * 2 + 0.008, grow, 0.01, '');
  for (const s of [-1, 1]) m.box(x + s * (w / 2 + 0.004 + grow / 2), y0 - 0.004, 0.011, grow, y1 - y0 + 0.008, 0.01, '');
}
/** Console between the seats */
function console_(k, w, h, colour, top = BLACK) {
  const { m, st } = k;
  st(colour);
  pad(m, 0, 0.39 + h / 2, 0.3, w, h, 1.1, 0.03);
  st(top, 0, 0.4);
  m.box(0, 0.39 + h - 0.001, 0.02, w * 0.62, 0.004, 0.2);
}
/** A lever with a knob, its foot at (x, y, z) */
function lever(k, x, y, z, len, lean, shaft, knobC, r = 0.025) {
  const { m, st } = k;
  st(shaft, 0, 0.9);
  m.bar([x, y, z], [x + lean, y + len, z + 0.02], 0.014, 6);
  st(...knobC);
  blob(m, x + lean, y + len + r * 0.6, z + 0.022, r, r * 1.15, r, 10, 7);
}
function handbrake(k, x, y, colour) {
  const { m, st } = k;
  st(colour);
  m.bar([x, y, 0.22], [x, y + 0.06, 0.4], 0.03);
  st(CHROME, 0, 0.9);
  m.bar([x, y + 0.06, 0.4], [x, y + 0.072, 0.435], 0.016, 6);
}
/** Demister slot and speaker slots on the top of the dash */
function demist(k, rows = 4) {
  const { m, st } = k;
  st('#120d11');
  if (k.front == null) for (const x of [-0.42, -0.14, 0.14, 0.42]) m.box(x, 0.897, -0.7, 0.24, 0.012, 0.035);
  for (const x of [-0.6, 0.62]) for (let i = 0; i < rows; i++) m.box(x, 0.878, -0.52 - i * 0.025, 0.1, 0.012, 0.01);
}

// ---------- seats ----------
/**
 * One front seat. bolster [width, depth]; head 'posts', 'tall', 'ring' or 'bar'; main, mid: the colours;
 * mark(m, st): the pattern, drawn on the back panel whose face is at z -0.05 (x -0.15..0.15, y 0.03..0.5)
 */
function seatOf(k, x, { main, mid, bolster = [0.08, 0.14], head = 'posts', mark, base, w = 0.5 }) {
  const { m, st } = k;
  st(main);
  pad(m, x, 0.44, 0.46, w, 0.17, 0.52, 0.06);
  for (const s of [-1, 1]) pad(m, x + s * 0.225, 0.48, 0.46, bolster[0], 0.2, 0.5, 0.04);
  base?.(x);
  m.move(x, 0.5, 0.72, 0, 0.2);
  st(main);
  pad(m, 0, 0.3, 0.06, w, 0.6, 0.15, 0.06);
  st(mid);
  pad(m, 0, 0.27, -0.025, 0.3, 0.5, 0.05, 0.03);
  for (const s of [-1, 1]) {
    st(main);
    pad(m, s * 0.22, 0.26, -0.02, bolster[0], 0.5, bolster[1], 0.04);
  }
  mark?.(m, st);
  if (head === 'tall') {
    st(main);
    pad(m, 0, 0.66, 0.06, 0.28, 0.2, 0.12, 0.07);
    st(mid);
    pad(m, 0, 0.66, -0.006, 0.17, 0.1, 0.03, 0.014);
  } else {
    st('#1c171c');
    for (const s of [-1, 1]) m.box(s * 0.06, 0.56, 0.07, 0.014, 0.1, 0.014);
    if (head === 'ring') {
      st(main);
      for (const [hx, hy, hw, hh] of [
        [0, 0.73, 0.27, 0.055],
        [0, 0.615, 0.27, 0.055],
        [-0.108, 0.672, 0.055, 0.1],
        [0.108, 0.672, 0.055, 0.1],
      ])
        pad(m, hx, hy, 0.075, hw, hh, 0.085, 0.027);
    } else if (head === 'bar') {
      st(main);
      pad(m, 0, 0.66, 0.075, 0.34, 0.095, 0.085, 0.045);
    } else {
      st(main);
      pad(m, 0, 0.66, 0.075, 0.25, 0.13, 0.09, 0.045);
    }
  }
  m.pop();
}
/** A stripe on the back panel, from [x, y] to [x, y] */
function stripe(m, a, b, w, z = -0.053) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    L = Math.hypot(dx, dy);
  m.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0, 0, Math.atan2(dy, dx));
  m.box(0, -w / 2, 0, L, w, 0.012, '');
  m.pop();
}

// ---------- door cards: the card's face is about x 0.665 on each side ----------
function armrest(k, sx, colour, len = 0.6, y = 0.72, h = 0.05) {
  const { m, st } = k;
  st(colour, 0.04);
  pad(m, sx * 0.635, y, 0.2, 0.07, h, len, 0.02);
}
function lockKnob(k, sx, colour = '#0d0a0d') {
  const { m, st } = k;
  st(colour, 0, 0.6);
  m.cyl(sx * 0.705, 0.915, 0.42, 0.007, 0.009, 0.03, 6);
}
/** A flat strip on the card from z0 to z1 */
function onDoor(m, sx, y, h, z0, z1) {
  m.box(sx * 0.657, y, (z0 + z1) / 2, 0.03, h, z1 - z0, '');
}
/** A round speaker low in the door */
function speaker(k, sx, y, z, r, ring) {
  const { m, st } = k;
  m.move(sx * 0.65, y, z, (-sx * PI) / 2);
  st('#0b090c');
  turned(m, 0, 0, 0, [
    [r, 0],
    [r * 0.8, 0.012],
    [0, 0.016],
  ]);
  st(...ring);
  turned(m, 0, 0, 0, [
    [r * 1.18, 0],
    [r * 1.12, 0.014],
    [r, 0.004],
  ]);
  m.pop();
}

// ---------- steering wheels ----------
/** The rim's tube. col(a) may give another [colour, emit, gloss] for an arc */
function rim(m, R, r, col, seg = 40, fat = () => 0) {
  const f = (a, b) => {
    const q = r + fat(a);
    return [Math.cos(a) * (R + Math.cos(b) * q), Math.sin(a) * (R + Math.cos(b) * q), Math.sin(b) * q];
  };
  patch(m, f, span(0, 2 * PI, seg), span(0, 2 * PI, 9), [1, 0, 0], {
    nf: (a, b) => [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
    shade: a => m.set(...col(a)),
  });
}
/** A coloured sleeve on the rim from angle a0 to a1 */
function band(m, R, r, a0, a1, col) {
  m.set(...col);
  patch(
    m,
    (a, b) => [Math.cos(a) * (R + Math.cos(b) * (r + 0.0022)), Math.sin(a) * (R + Math.cos(b) * (r + 0.0022)), Math.sin(b) * (r + 0.0022)],
    span(a0, a1, Math.max(2, Math.round((a1 - a0) * 8))),
    span(0, 2 * PI, 9),
    [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0],
  );
}
/** A flat spoke from p0 to p1 [x, y], w0 wide at the hub and w1 at the rim, a little dished */
function spoke(m, p0, p1, w0, w1, z = -0.008) {
  const d = [p1[0] - p0[0], p1[1] - p0[1]],
    L = Math.hypot(...d),
    n = [-d[1] / L, d[0] / L],
    f = (t, v) => {
      const w = (w0 + (w1 - w0) * t) * (v - 0.5);
      return [p0[0] + d[0] * t + n[0] * w, p0[1] + d[1] * t + n[1] * w, z * (1 - t) + 0.004 * Math.sin(v * PI)];
    };
  patch(m, f, span(0, 1, 3), span(0, 1, 4), [0, 0, 1]);
}
const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r],
  RAD = PI / 180;
/** Round dark marks along a spoke: drilled holes */
function holes(m, p0, p1, ts, r, z = 0.001) {
  m.set('#050406');
  for (const t of ts) {
    const x = p0[0] + (p1[0] - p0[0]) * t,
      y = p0[1] + (p1[1] - p0[1]) * t;
    turned(
      m,
      x,
      y,
      z,
      [
        [r, 0],
        [0, 0.0015],
      ],
      7,
    );
  }
}
/** A round centre pad */
function boss(m, r, col, z = 0.012) {
  m.set(...col);
  turned(
    m,
    0,
    -0.006,
    -0.02,
    [
      [r * 1.12, 0],
      [r, 0.02 + z * 0.3],
      [r * 0.8, 0.026 + z * 0.6],
      [0, 0.028 + z],
    ],
    18,
  );
}
function collar(m, r0, r1, z, col) {
  m.set(...col);
  turned(
    m,
    0,
    -0.006,
    0,
    [
      [r1, z],
      [(r0 + r1) / 2, z + 0.006],
      [r0, z],
    ],
    18,
  );
}

// ---------- the seven ----------
/** Folded paper: a small crane */
function crane(k, x, y, z, ry) {
  const { m, st } = k;
  m.move(x, y, z, ry, 0, 0, 1.15);
  const tri = (a, b, c) => {
    m.tri(a, b, c);
    m.tri(a, c, b);
  };
  st('#e8e2d8', 0.12, 0.2);
  tri([-0.022, 0.012, 0], [0.022, 0.012, 0], [0, 0.036, 0]); // body
  tri([-0.022, 0.012, 0], [0, 0, 0.012], [0.022, 0.012, 0]);
  tri([0, 0.022, 0], [0.012, 0.022, -0.008], [0.03, 0.062, -0.055]); // wings
  tri([0, 0.022, 0], [0.012, 0.022, 0.008], [0.03, 0.062, 0.055]);
  st('#d8404c', 0.14, 0.2);
  tri([-0.018, 0.012, 0], [-0.006, 0.022, 0], [-0.056, 0.062, 0]); // neck
  tri([-0.056, 0.062, 0], [-0.052, 0.05, 0], [-0.072, 0.048, 0]); // head
  tri([0.018, 0.012, 0], [0.006, 0.022, 0], [0.064, 0.06, 0]); // tail
  m.pop();
}

const CARS = {
  // tiny upright city turbo: a shelf to put things on, candy colours, a square little hood
  momo: {
    trim: { VELOUR: '#23232c', VELOUR2: '#c23a50', DASH: '#4a4250', DASH2: '#8a3644' },
    hood: { shape: round(0.2, 0.99, 7), thick: 0.02 },
    radio: { ...STACK, rect: [-0.085, 0.253, 0.085, 0.297], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        red = [0.62, 0.035, 0.06],
        cream = '#f2e2c4';
      console_(k, 0.17, 0.14, V.DASH);
      st(CHROME, 0, 0.9);
      lever(k, 0, 0.53, 0.02, 0.15, 0.004, CHROME, [red, 0.2, 0.7], 0.026);
      handbrake(k, 0, 0.54, V.DASH2);
      // a flat board that stops short, on a fat bright roll
      const f = dashTop(k, {
        prof: [null, [0, 0.908], [-0.5, 0.91], [-0.4, 0.908], [-0.37, 0.902], [-0.358, 0.89], [-0.356, 0.875]],
        colour: V.DASH,
      });
      st(red, 0.3, 0.7);
      edge(k, f, -0.71, -0.2, 5, 0.013, [0, -0.002, 0.006], 5, 8);
      edge(k, f, 0.64, 0.71, 5, 0.013, [0, -0.002, 0.006], 1, 8);
      // the open shelf under it, right across the passenger side
      st('#08060a');
      m.box(-0.45, 0.768, -0.334, 0.5, 0.088, 0.006, '');
      st(V.DASH2, 0.1, 0.3);
      pad(m, -0.45, 0.762, -0.312, 0.52, 0.018, 0.06, 0.008);
      st(red, 0.25, 0.7);
      m.box(-0.45, 0.759, -0.281, 0.5, 0.006, 0.004, '');
      st('#e8b23a', 0.14, 0.4);
      m.box(-0.32, 0.771, -0.31, 0.09, 0.05, 0.03, '');
      for (const [i, c] of ['#2aa6a0', '#d2405a', '#e8d8c0', '#3a6ac0'].entries()) {
        st(c, 0.14, 0.4);
        m.box(-0.62 + i * 0.022, 0.771, -0.31, 0.017, 0.068, 0.045, '');
      }
      face(k, f, V.DASH2, V.DASH);
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: '#3c3644', lip: ['#5a5262', 0.1, 0.2], trim: [red, 0.4, 0.7], glow: [1, 0.25, 0.2] });
      // round eyes at both ends
      eyeVent(k, -0.62, 0.814, 0.022, red);
      eyeVent(k, 0.655, 0.828, 0.028, red);
      // one tall narrow deck, everything stacked
      stackAt(k, STACK, () => {
        st(cream, 0.06, 0.4);
        pad(m, 0, 0.15, -0.05, 0.228, 0.33, 0.11, 0.028);
        glass(k, this.radio.rect);
        knob(k, -0.058, 0.217, 0.004, 0.024, red, 0.5);
        knob(k, 0.058, 0.217, 0.004, 0.024, [0.75, 0.5, 0.03], 0.5);
        st('#0b080b');
        m.box(0, 0.196, 0.006, 0.05, 0.044, 0.006, '');
        st('#d2405a', 0.3, 0.3);
        m.box(0, 0.209, 0.018, 0.038, 0.013, 0.022, ''); // a tape left in
        keys(k, -0.092, 0.092, 0.15, 0.008, 0.026, [
          [0.55, 0.04, 0.06],
          [0.68, 0.42, 0.04],
          [0.02, 0.34, 0.3],
          [0.04, 0.12, 0.5],
        ]);
        vent_(k, 0, 0.085, 0.18, 0.04);
      });
      // a peach that smells of one
      m.move(-0.235, 0.899, -0.47, 0.4);
      st('#f2889a', 0.16, 0.35);
      blob(m, -0.011, 0.028, 0, 0.026, 0.03, 0.028, 12, 9);
      blob(m, 0.011, 0.028, 0, 0.026, 0.03, 0.028, 12, 9);
      st('#3c8c48', 0.12, 0.3);
      blob(m, 0.012, 0.059, 0, 0.018, 0.004, 0.008, 8, 4);
      m.pop();
    },
    odds(k) {
      demist(k, 3);
      cassette(k, -0.47, 0.903, -0.45, -0.3, '#e8d8c0', '#d2405a');
    },
    seat(k, x) {
      const { V } = k;
      seatOf(k, x, {
        main: V.VELOUR,
        mid: '#d8d0c4',
        head: 'ring',
        // gingham
        mark(m, st) {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 7; j++) {
              if ((i + j) % 2) continue;
              st('#c23a50', 0.16);
              m.box(-0.1125 + i * 0.075, 0.03 + j * 0.068, -0.05, 0.072, 0.066, 0.01, '');
            }
        },
      });
    },
    door(k, sx) {
      const { m, st } = k;
      armrest(k, sx, '#8a3644', 0.42);
      lockKnob(k, sx, '#c8303c');
      st([0.62, 0.035, 0.06], 0.3, 0.6);
      onDoor(m, sx, 0.8, 0.03, -0.3, 0.55);
      speaker(k, sx, 0.56, -0.12, 0.075, [[0.62, 0.035, 0.06], 0.25, 0.6]);
    },
    wheel: {
      R: 0.183,
      r: 0.0135,
      make(m, R, r) {
        rim(m, R, r, () => ['#17121a', 0.03, 0.4]);
        band(m, R, r, 80 * RAD, 100 * RAD, [[0.8, 0.05, 0.07], 0.5, 0.6]);
        // two fat spokes that smile
        m.set('#3a323e', 0.05, 0.3);
        for (const a of [27, 153]) spoke(m, [0, -0.01], polar(a * RAD, R), 0.052, 0.032);
        m.set([0.62, 0.035, 0.06], 0.3, 0.7);
        for (const a of [27, 153]) {
          const p = polar(a * RAD, R * 0.93),
            q = polar(a * RAD, R * 0.42);
          m.bar([q[0], q[1] - 0.004, 0.001], [p[0], p[1], 0.007], 0.007, 6);
        }
        // one big round button in the middle
        boss(m, 0.052, [[0.62, 0.035, 0.06], 0.25, 0.7]);
        m.set('#f2e2c4', 0.25, 0.5);
        turned(
          m,
          0,
          -0.006,
          0.02,
          [
            [0.024, 0],
            [0.016, 0.005],
            [0, 0.006],
          ],
          16,
        );
      },
    },
  },

  // folded paper: every surface a flat facet, one crease running across, a bar for a wheel
  tsubame: {
    trim: null,
    hood: {
      shape: folded([
        [-0.226, BASE],
        [-0.204, 0.958],
        [-0.13, 0.99],
        [0.13, 0.99],
        [0.204, 0.958],
        [0.226, BASE],
      ]),
      thick: 0.016,
    },
    radio: { at: [-0.01, 0.615, -0.32], ry: 0.2, rx: -0.2, rect: [-0.15, 0.246, -0.004, 0.284], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        amber = [1, 0.38, 0.02];
      console_(k, 0.18, 0.16, V.DASH);
      lever(k, 0, 0.55, 0.02, 0.12, 0.006, CHROME, ['#141014', 0, 0.7], 0.022);
      handbrake(k, 0, 0.56, V.DASH2);
      // the passenger side steps down along a diagonal
      const f = dashTop(k, {
        prof: [null, [0, 0.915], [-0.5, 0.918], [-0.4, 0.912], [-0.34, 0.902], [-0.314, 0.874], [-0.31, 0.85]],
        drop: (x, v) => clamp((-0.3 - x + (v - 4) * 0.07) / 0.02, 0, 1) * 0.036,
        colour: V.DASH,
        facet: true,
        xs: [-0.71, -0.45, -0.34, -0.3, -0.26, -0.19, -0.176, 0, 0.122, 0.138, 0.25, 0.47, 0.582, 0.598, 0.71],
      });
      st(amber, 0.65, 0.4);
      edge(k, f, -0.71, -0.22, 4.5, 0.0032, [0, 0.004, 0.004], 11, 5);
      edge(k, f, 0.64, 0.71, 4.5, 0.0032, [0, 0.004, 0.004], 1, 5);
      face(k, f, V.DASH2, V.DASH);
      // a folded panel across the passenger's knees
      st(V.DASH2, 0.1, 0.2);
      m.tri([-0.7, 0.65, -0.33], [-0.2, 0.65, -0.33], [-0.2, 0.815, -0.33]);
      st(V.DASH, 0.14, 0.2);
      m.tri([-0.7, 0.65, -0.329], [-0.2, 0.815, -0.329], [-0.7, 0.77, -0.329]);
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.16, 0.2], trim: [amber, 0.55, 0.4], glow: [1, 0.5, 0.1] });
      // the switches on two folded ears beside the hood, where the fingers are
      for (const s of [-1, 1]) {
        m.move(CX + s * 0.25, 0.842, -0.27, -s * 0.35, -0.12, s * 0.18);
        st(V.DASH2, 0.14, 0.2);
        m.box(0, 0, 0, 0.058, 0.07, 0.05, '');
        st(BLACK);
        m.box(0, 0.012, 0.026, 0.042, 0.048, 0.004, '');
        st(amber, 1.1);
        for (let i = 0; i < 2; i++) m.box(0, 0.022 + i * 0.022, 0.029, 0.028, 0.006, 0.004, '');
        m.pop();
      }
      vent(k, 0.665, 0.79, 0.075, 0.055, 5, -0.32, '#9a7a50', '#9a7a50', true);
      // a wide slab, tipped back, thin radio on the left and sliders under it
      stackAt(k, this.radio, () => {
        st(V.DASH2, 0.1);
        const P = [
          [-0.175, -0.01],
          [0.135, -0.01],
          [0.172, 0.305],
          [-0.172, 0.305],
        ].map(p => [p[0], p[1], 0.005]);
        m.quad(...P);
        for (let i = 0; i < 4; i++) {
          const a = P[i],
            b = P[(i + 1) % 4];
          m.quad([a[0], a[1], -0.09], [b[0], b[1], -0.09], b, a);
        }
        glass(k, this.radio.rect, [amber, 0.35, 0.4], 0.004);
        st(BLACK);
        m.box(0.082, 0.245, 0.008, 0.118, 0.04, 0.006, '');
        st(BRIGHT, 0.1, 0.9);
        for (let i = 0; i < 7; i++) m.box(0.034 + i * 0.016, 0.249, 0.012, 0.005, 0.03, 0.004, '');
        for (const [i, t] of [0.3, 0.7, 0.45, 0.6].entries()) {
          const y = 0.214 - i * 0.022;
          st(BLACK);
          m.box(-0.02, y, 0.007, 0.23, 0.005, 0.004, '');
          st(amber, 1);
          m.box(-0.13 + t * 0.22, y - 0.005, 0.012, 0.022, 0.015, 0.012, '');
        }
        knob(k, 0.128, 0.198, 0.004, 0.019, amber, 0.5);
        vent_(k, 0, 0.07, 0.24, 0.045);
      });
      // a road map left open, folded in three
      for (const [i, c, e] of [
        [0, '#d8cdb0', 0.1],
        [1, '#b8ae98', 0.08],
        [2, '#d8cdb0', 0.1],
      ]) {
        st(c, e, 0.1);
        const x = -0.57 + i * 0.045,
          a = i % 2 ? 0.012 : 0,
          b = i % 2 ? 0 : 0.012;
        m.quad([x, 0.868 + a, -0.385], [x + 0.045, 0.868 + b, -0.39], [x + 0.052, 0.874 + b, -0.47], [x + 0.007, 0.874 + a, -0.465]);
        if (i === 1) {
          st('#c0404a', 0.2);
          m.bar([x, 0.884, -0.42], [x + 0.045, 0.874, -0.44], 0.004);
        }
      }
      crane(k, -0.235, 0.885, -0.45, 0.5);
    },
    odds(k) {
      demist(k);
    },
    seat(k, x) {
      const { V } = k,
        side = Math.sign(x);
      seatOf(k, x, {
        main: V.VELOUR,
        mid: V.VELOUR2,
        bolster: [0.085, 0.16],
        // creases: diagonals
        mark(m, st) {
          st('#e8c890', 0.14);
          for (const y of [0.04, 0.14, 0.24]) stripe(m, [-0.14 * side, y], [0.14 * side, y + 0.2], 0.022);
          st('#2a1c14', 0.05);
          stripe(m, [-0.14 * side, 0.09], [0.14 * side, 0.29], 0.01);
        },
      });
    },
    door(k, sx) {
      const { m, st, V } = k;
      lockKnob(k, sx);
      st(V.DASH2, 0.06, 0.2);
      m.tri([sx * 0.645, 0.66, -0.25], [sx * 0.645, 0.66, 0.55], [sx * 0.645, 0.81, 0.55]);
      m.tri([sx * 0.645, 0.66, -0.25], [sx * 0.645, 0.81, 0.55], [sx * 0.645, 0.66, 0.55]);
      st([1, 0.38, 0.02], 1.2);
      m.bar([sx * 0.642, 0.662, -0.25], [sx * 0.642, 0.812, 0.55], 0.008);
      armrest(k, sx, '#2a1c14', 0.34, 0.64);
    },
    wheel: {
      R: 0.184,
      r: 0.012,
      make(m, R, r) {
        rim(m, R, r, () => ['#17121a', 0.03, 0.4]);
        // two spokes: one straight bar right across, folded at the pad
        m.set('#2c2430', 0.06, 0.3);
        for (const s of [-1, 1]) spoke(m, [s * 0.06, 0.018], [s * R * 0.98, 0.04], 0.036, 0.022);
        m.set([1, 0.38, 0.02], 0.55);
        for (const s of [-1, 1]) m.bar([s * 0.085, 0.022, 0.003], [s * 0.16, 0.037, 0.004], 0.005, 4);
        // the pad: a trapezoid, wide at the top
        m.set('#241c28', 0.06, 0.2);
        const Q = [
            [-0.052, -0.062],
            [0.052, -0.062],
            [0.085, 0.052],
            [-0.085, 0.052],
          ],
          F = Q.map(p => [p[0] * 0.86, p[1] * 0.82, 0.018]),
          B = Q.map(p => [p[0], p[1], -0.012]);
        m.quad(...F);
        for (let i = 0; i < 4; i++) m.quad(B[i], B[(i + 1) % 4], F[(i + 1) % 4], F[i]);
        m.set([1, 0.38, 0.02], 1, 0.3);
        m.tri([-0.022, 0.012, 0.0195], [0.022, 0.012, 0.0195], [0, 0.034, 0.0195]);
        m.set('#d8d0c4', 0.1);
        m.box(0, -0.016, 0.019, 0.066, 0.006, 0.002, '');
      },
    },
  },

  // the grand lounge: a wide soft roll, a full band of wood, a warm lamp under the edge, chrome
  royale: {
    trim: null,
    hood: { shape: round(0.236, 0.992, 2.6), thick: 0.018 },
    radio: { ...STACK, rect: [-0.084, 0.243, 0.084, 0.286], z: 0.012 },
    front(k) {
      const { m, st, V, ca } = k,
        warm = [1, 0.55, 0.2],
        wood = (x0, x1, y0, y1, z) => {
          st('#ffffff', 0.24, 0.55, 1);
          m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], ca.wood.uv);
        };
      console_(k, 0.22, 0.17, V.DASH);
      st('#ffffff', 0.3, 0.5, 1);
      for (const z of [-0.18, 0.2])
        m.quad([-0.09, 0.5615, z + 0.14], [0.09, 0.5615, z + 0.14], [0.09, 0.5615, z - 0.06], [-0.09, 0.5615, z - 0.06], ca.wood.uv);
      lever(k, 0, 0.56, 0.06, 0.11, 0.004, CHROME, [GOLD, 0.2, 0.9], 0.024);
      const f = dashTop(k, {
        prof: [null, [0, 0.912], [-0.5, 0.916], [-0.4, 0.913], [-0.34, 0.903], [-0.304, 0.882], [-0.3, 0.854]],
        colour: V.DASH,
        gloss: 0.25,
      });
      face(k, f, V.DASH2, V.DASH);
      // wood right across, chrome above and below it
      for (const [x0, x1] of [
        [-0.71, -0.19],
        [0.6, 0.71],
      ]) {
        wood(x0, x1, 0.792, 0.846, -0.318);
        st(CHROME, 0.14, 0.9);
        for (const y of [0.789, 0.846]) m.box((x0 + x1) / 2, y, -0.317, x1 - x0, 0.005, 0.008, '');
      }
      // the lamp under the edge
      st(warm, 1.5);
      m.box(-0.45, 0.778, -0.312, 0.5, 0.005, 0.006, '');
      for (let i = 0; i < 5; i++) {
        st(warm, 0.5 - i * 0.09, 0.1);
        m.quad(
          [-0.7, 0.758 - i * 0.022, -0.3335],
          [-0.2, 0.758 - i * 0.022, -0.3335],
          [-0.2, 0.778 - i * 0.022, -0.3335],
          [-0.7, 0.778 - i * 0.022, -0.3335],
        );
      }
      // a clock with hands
      st(CHROME, 0.14, 0.9);
      turned(
        m,
        -0.29,
        0.822,
        -0.318,
        [
          [0.036, 0],
          [0.034, 0.014],
          [0.028, 0.016],
        ],
        24,
      );
      st('#f0e4c8', 0.7);
      turned(m, -0.29, 0.822, -0.318, [
        [0.028, 0.012],
        [0, 0.012],
      ]);
      st('#14100c');
      m.bar([-0.29, 0.822, -0.3045], [-0.29, 0.842, -0.3045], 0.0038);
      m.bar([-0.29, 0.822, -0.3045], [-0.276, 0.814, -0.3045], 0.005);
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: V.DASH, lip: ['#5a3018', 0.3, 0.6], trim: [GOLD, 0.45, 0.9], glow: [1, 0.55, 0.2] });
      vent(k, 0.66, 0.808, 0.082, 0.04, 4, -0.32, '#c8b8a0', '#b09a70');
      // a wooden radio: big chrome knobs, a tuning dial that glows
      stackAt(k, STACK, () => {
        st(V.DASH2, 0.1);
        pad(m, 0, 0.15, -0.05, 0.35, 0.32, 0.11, 0.05);
        wood(-0.158, 0.158, 0.148, 0.298, 0.0075);
        glass(k, this.radio.rect, [CHROME, 0.2, 0.9], 0.005);
        for (const s of [-1, 1]) knob(k, s * 0.124, 0.264, 0.008, 0.021, CHROME, 0.2, [0.32, 0.33, 0.36]);
        st([0.9, 0.5, 0.12], 0.85);
        m.box(0, 0.192, 0.01, 0.196, 0.03, 0.004, '');
        st('#3a1c0a');
        for (let i = 0; i <= 16; i++) m.box(-0.088 + i * 0.011, 0.209, 0.0125, 0.002, i % 4 ? 0.006 : 0.011, 0.001, '');
        st([1, 0.02, 0.01], 1.5);
        m.box(0.026, 0.193, 0.014, 0.003, 0.028, 0.002, '');
        keys(k, -0.098, 0.098, 0.156, 0.012, 0.018, Array(6).fill(CHROME), null);
        vent_(k, 0, 0.08, 0.24, 0.04);
      });
      // a matchbox from a jazz bar
      m.move(-0.47, 0.902, -0.45, -0.45);
      st('#1a1c46', 0.12, 0.3);
      m.box(0, 0, 0, 0.072, 0.02, 0.048, '');
      st(GOLD, 0.4, 0.8);
      m.box(0, 0.0205, -0.006, 0.05, 0.002, 0.007, '');
      turned(m, -0.016, 0.022, 0.01, [
        [0.008, 0],
        [0, 0.001],
      ]);
      m.pop();
    },
    odds(k) {
      const { m, st } = k;
      demist(k);
      // the gold crown, freshening the air
      m.move(-0.235, 0.908, -0.47, 0.4, 0, 0, 0.78);
      st([0.75, 0.35, 0.08], 0.1, 0.9);
      m.cyl(0, 0, 0, 0.026, 0.028, 0.034, 8);
      st([0.7, 0.5, 0.18], 0.05, 1);
      m.cyl(0, 0.034, 0, 0.03, 0.03, 0.008, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI;
        m.bar([Math.cos(a) * 0.026, 0.04, Math.sin(a) * 0.026], [Math.cos(a) * 0.031, 0.064, Math.sin(a) * 0.031], 0.008);
      }
      blob(m, 0, 0.058, 0, 0.012, 0.014, 0.012, 6, 4);
      m.pop();
    },
    seat(k, x) {
      const { V, m, st } = k;
      seatOf(k, x, {
        main: V.VELOUR,
        mid: V.VELOUR2,
        bolster: [0.11, 0.16],
        w: 0.52,
        // deep buttons, and a white lace cover over the head of the seat
        mark() {
          for (let j = 0; j < 4; j++) {
            st('#3c0e1a', 0.05);
            stripe(m, [-0.145, 0.08 + j * 0.1], [0.145, 0.08 + j * 0.1], 0.008, -0.049);
            for (let i = 0; i < 3; i++) {
              st(GOLD, 0.3, 0.8);
              m.box(-0.085 + i * 0.085, 0.07 + j * 0.1, -0.053, 0.018, 0.018, 0.01, '');
            }
          }
          st('#efe8da', 0.22);
          pad(m, 0, 0.485, -0.045, 0.31, 0.13, 0.03, 0.012);
          for (let i = 0; i < 6; i++) blob(m, -0.125 + i * 0.05, 0.415, -0.047, 0.022, 0.016, 0.014, 8, 5);
        },
      });
    },
    door(k, sx) {
      const { m, st, ca } = k;
      armrest(k, sx, '#7a2636', 0.66, 0.715, 0.065);
      lockKnob(k, sx, '#8a8a90');
      st('#ffffff', 0.34, 0.5, 1);
      const x = sx * 0.645,
        q = [
          [x, 0.79, -0.3],
          [x, 0.79, 0.55],
          [x, 0.838, 0.55],
          [x, 0.838, -0.3],
        ];
      m.quad(...(sx < 0 ? q : [q[1], q[0], q[3], q[2]]), ca.wood.uv);
      st([1, 0.55, 0.2], 1.3);
      onDoor(m, sx, 0.776, 0.006, -0.3, 0.55);
      st(GOLD, 0.25, 0.9);
      for (const z of [-0.02, 0.04, 0.1]) m.box(sx * 0.63, 0.7495, z, 0.016, 0.003, 0.03, '');
    },
    wheel: {
      R: 0.19,
      r: 0.0165,
      make(m, R, r) {
        // a wooden rim with leather where the hands go
        rim(m, R, r, a => (Math.sin(a * 23) > 0.2 ? ['#8a4e24', 0.32, 0.85] : ['#6a3818', 0.28, 0.85]), 48);
        for (const [a, b] of [
          [8, 46],
          [134, 172],
        ])
          band(m, R, r, a * RAD, b * RAD, ['#1c1418', 0.04, 0.3]);
        // four thin chrome spokes and a ring to sound the horn
        m.set(BRIGHT, 0.04, 0.95);
        for (const a of [6, 174, -34, 214]) spoke(m, [0, -0.012], polar(a * RAD, R), 0.02, 0.013);
        m.tube(
          span(12, 168, 18).map(a => [...polar(a * RAD, 0.098), 0.006]),
          0.0045,
          6,
        );
        for (const s of [-1, 1]) m.bar([s * 0.096, 0.02, 0.006], [s * 0.05, 0, 0.004], 0.009, 6);
        // a soft wide cushion
        m.set('#7a2636', 0.1, 0.2);
        pad(m, 0, -0.008, -0.004, 0.19, 0.082, 0.044, 0.038);
        m.set('#ffffff', 0, 0);
        m.set(GOLD, 0.35, 0.9);
        turned(
          m,
          0,
          -0.008,
          0.014,
          [
            [0.019, 0],
            [0.015, 0.006],
            [0, 0.007],
          ],
          16,
        );
      },
    },
  },

  // the driver's car: everything turned to the seat, a wing of the console up beside it
  kagero: {
    trim: null,
    hood: { shape: round(0.224, 0.99, 3.4), thick: 0.018 },
    radio: { at: [-0.002, 0.615, -0.29], ry: 0.44, rx: -0.08, rect: [-0.076, 0.252, 0.076, 0.291], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        blue = [0.04, 0.4, 1];
      console_(k, 0.2, 0.17, V.DASH);
      lever(k, 0.05, 0.56, 0.02, 0.1, 0.01, CHROME, ['#101018', 0, 0.8], 0.022);
      handbrake(k, 0.04, 0.57, V.DASH2);
      // the top falls away from the driver to the passenger's side
      const f = dashTop(k, {
        prof: [null, [0, 0.915], [-0.5, 0.918], [-0.39, 0.912], [-0.336, 0.899], [-0.31, 0.876], [-0.308, 0.85]],
        drop: x => clamp((-0.08 - x) / 0.42, 0, 1) * 0.05,
        colour: V.DASH,
      });
      st(blue, 1.1);
      edge(k, f, -0.71, -0.2, 4.6, 0.003, [0, 0.003, 0.004], 9, 5);
      face(k, f, V.DASH2, V.DASH);
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.18, 0.3], trim: [blue, 0.9, 0.4], glow: [0.05, 0.55, 1] });
      // a pod of switches built into each shoulder of the hood
      for (const s of [-1, 1]) {
        m.move(CX + s * 0.256, 0.892, -0.285, -s * 0.3, -0.1);
        st(V.DASH2, 0.14, 0.3);
        pad(m, 0, 0, 0, 0.062, 0.07, 0.07, 0.022);
        st(BLACK);
        m.box(0, -0.024, 0.036, 0.044, 0.048, 0.004, '');
        for (let i = 0; i < 3; i++) {
          st(i === 1 ? [1, 0.38, 0.02] : blue, 1.3);
          m.box(0, -0.018 + i * 0.015, 0.04, 0.03, 0.006, 0.004, '');
        }
        m.pop();
      }
      vent(k, 0.668, 0.79, 0.075, 0.042, 4, -0.34);
      // the stack, turned hard to the driver, with an equaliser
      stackAt(k, this.radio, () => {
        st(V.DASH2, 0.14);
        pad(m, 0, 0.15, -0.055, 0.262, 0.33, 0.11, 0.026);
        glass(k, this.radio.rect, [blue, 0.5, 0.4], 0.003);
        st(BLACK);
        m.box(0, 0.168, 0.007, 0.2, 0.072, 0.006, '');
        for (const [i, t] of [0.55, 0.75, 0.5, 0.3, 0.4, 0.68, 0.8].entries()) {
          const x = -0.084 + i * 0.028;
          st('#4a5060', 0.2);
          m.box(x, 0.174, 0.011, 0.003, 0.06, 0.003, '');
          st(blue, 1.6);
          m.box(x, 0.172 + t * 0.05, 0.014, 0.018, 0.01, 0.008, '');
        }
        for (const s of [-1, 1]) knob(k, s * 0.11, 0.215, 0.004, 0.012, blue, 0.6);
        keys(k, -0.1, 0.1, 0.135, 0.01, 0.018, Array(5).fill('#20242e'), blue);
      });
      // the wing: from under the hood down to the tunnel on the passenger's side of the knees
      st(V.DASH2, 0.12, 0.25);
      m.tube(
        [
          [0.15, 0.838, -0.31],
          [0.138, 0.79, -0.21],
          [0.122, 0.7, -0.14],
          [0.11, 0.58, -0.04],
          [0.1, 0.555, 0.2],
        ],
        0.017,
        8,
      );
      st(blue, 1.2);
      m.tube(
        [
          [0.15, 0.856, -0.308],
          [0.138, 0.806, -0.203],
          [0.122, 0.718, -0.132],
          [0.11, 0.598, -0.034],
        ],
        0.003,
        5,
      );
      // a small camera, and sunglasses folded beside it
      m.move(-0.24, 0.889, -0.45, 0.3);
      st('#17151a', 0.04, 0.6);
      m.box(0, 0, 0, 0.09, 0.045, 0.035, '');
      st(CHROME, 0.1, 0.9);
      m.box(0, 0.045, 0, 0.09, 0.011, 0.035, '');
      turned(m, 0.008, 0.023, 0.018, [
        [0.019, 0],
        [0.017, 0.022],
        [0.012, 0.024],
      ]);
      st('#122036', 0.2, 1);
      turned(m, 0.008, 0.023, 0.018, [
        [0.012, 0.022],
        [0, 0.022],
      ]);
      st([1, 0.02, 0.01], 0.8);
      m.box(-0.03, 0.028, 0.019, 0.01, 0.01, 0.002, '');
      m.pop();
    },
    odds(k) {
      const { m, st } = k;
      demist(k);
      m.move(-0.42, 0.89, -0.44, -0.25);
      st('#1a2440', 0.14, 1);
      for (const s of [-1, 1]) blob(m, s * 0.028, 0.006, 0, 0.023, 0.004, 0.017, 10, 5);
      st(GOLD, 0.25, 0.9);
      m.bar([-0.05, 0.008, -0.004], [0.05, 0.008, -0.004], 0.004);
      m.bar([-0.05, 0.008, -0.004], [-0.03, 0.009, 0.05], 0.004);
      m.pop();
    },
    seat(k, x) {
      const { V } = k;
      seatOf(k, x, {
        main: V.VELOUR,
        mid: V.VELOUR2,
        bolster: [0.1, 0.18],
        head: 'tall',
        // pinstripes and a blue chevron
        mark(m, st) {
          st('#8aa0d8', 0.16);
          for (let i = -2; i <= 2; i++) stripe(m, [i * 0.055, 0.04], [i * 0.055, 0.34], 0.007);
          st([0.04, 0.4, 1], 0.7);
          for (const s of [-1, 1]) stripe(m, [s * 0.14, 0.45], [0, 0.375], 0.026, -0.0545);
        },
      });
    },
    door(k, sx) {
      const { m, st } = k;
      armrest(k, sx, '#2a3048', 0.5, 0.7);
      lockKnob(k, sx);
      st('#46588c', 0.06, 0.2);
      onDoor(m, sx, 0.74, 0.085, -0.28, 0.02);
      st([0.04, 0.4, 1], 0.6);
      onDoor(m, sx, 0.832, 0.007, -0.3, 0.55);
      st(BRIGHT, 0.1, 0.9);
      m.bar([sx * 0.615, 0.738, -0.03], [sx * 0.615, 0.738, 0.11], 0.012, 6);
    },
    wheel: {
      R: 0.185,
      r: 0.0145,
      make(m, R, r) {
        // stitched leather, thumb rests at ten and two
        const thumb = a => [36, 144].reduce((s, d) => s + 0.006 * Math.exp(-(((a - d * RAD) / 0.09) ** 2)), 0);
        rim(m, R, r, () => ['#17151e', 0.03, 0.35], 48, thumb);
        m.set('#5a70b0', 0.35);
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 2 * PI,
            p = polar(a, R - r - thumb(a) + 0.001);
          m.box(p[0], p[1] - 0.002, 0.008, 0.004, 0.004, 0.002, '');
        }
        // four spokes in a cross, a small square pad
        m.set('#2a2c3a', 0.06, 0.4);
        for (const a of [23, 157, -40, 220]) spoke(m, polar(a * RAD, 0.03), polar(a * RAD, R), 0.038, 0.019);
        m.set('#1a1c28', 0.05, 0.3);
        pad(m, 0, -0.008, -0.002, 0.098, 0.09, 0.036, 0.016);
        m.set([0.04, 0.4, 1], 1);
        m.box(0, 0.018, 0.0172, 0.062, 0.006, 0.002, '');
        m.set(BRIGHT, 0.2, 0.9);
        m.box(0, -0.016, 0.0172, 0.028, 0.016, 0.002, '');
      },
    },
  },

  // round everything: a hood with a hump, pods, three slotted spokes
  suisei: {
    trim: null,
    hood: { shape: round(0.222, 0.974, 2.9, x => 0.018 * Math.exp(-((x / 0.085) ** 2))), thick: 0.022 },
    radio: { ...STACK, rect: [-0.072, 0.228, 0.072, 0.265], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        orange = [1, 0.22, 0.015];
      console_(k, 0.21, 0.15, V.DASH);
      lever(k, 0, 0.54, 0.02, 0.11, 0.004, CHROME, [BRIGHT, 0.2, 0.95], 0.028);
      handbrake(k, 0, 0.55, V.DASH2);
      // two soft waves
      const f = dashTop(k, {
        prof: [null, [0, 0.912], [-0.5, 0.915], [-0.4, 0.91], [-0.34, 0.898], [-0.305, 0.874], [-0.302, 0.848]],
        drop: x => 0.04 * Math.sin(clamp((-0.15 - x) / 0.5, 0, 1) * PI) ** 2,
        colour: V.DASH,
        gloss: 0.3,
      });
      st(BRIGHT, 0.14, 0.95);
      edge(k, f, -0.71, -0.2, 4.7, 0.0055, [0, 0, 0.004], 14, 6);
      face(k, f, V.DASH2, V.DASH);
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.14, 0.3], trim: [BRIGHT, 0.25, 0.95], glow: [1, 0.3, 0.1] });
      // round pods: two vents each side
      eyeVent(k, -0.6, 0.806, 0.027, BRIGHT, 0.14);
      eyeVent(k, -0.245, 0.81, 0.027, BRIGHT, 0.14);
      eyeVent(k, 0.668, 0.826, 0.028, BRIGHT, 0.14);
      // three little dials on stalks over the stack, looking at the driver
      for (let i = -1; i <= 1; i++) {
        m.move(-0.008 + i * 0.076, 0.928 - Math.abs(i) * 0.004, -0.36 + Math.abs(i) * 0.012, 0.3);
        st(V.DASH2, 0.1, 0.4);
        turned(
          m,
          0,
          0,
          0,
          [
            [0.012, -0.055],
            [0.03, -0.03],
            [0.035, 0],
            [0.033, 0.016],
          ],
          20,
        );
        st(BRIGHT, 0.2, 0.95);
        turned(
          m,
          0,
          0,
          0,
          [
            [0.033, 0.016],
            [0.029, 0.019],
            [0.028, 0.012],
          ],
          20,
        );
        st('#120c10', 0.1);
        turned(m, 0, 0, 0, [
          [0.028, 0.012],
          [0, 0.012],
        ]);
        st(orange, 1.5);
        for (let t = 0; t < 7; t++) {
          const a = PI * (1.15 - t * 0.217);
          m.box(Math.cos(a) * 0.022, Math.sin(a) * 0.022 - 0.0015, 0.0135, 0.0035, 0.0035, 0.001, '');
        }
        const a = PI * (0.8 - (i + 1) * 0.2);
        st([1, 0.02, 0.01], 1.6);
        m.bar([0, 0, 0.0142], [Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.0142], 0.0035);
        m.pop();
        st(V.DASH, 0.02);
        m.bar([-0.008 + i * 0.076, 0.87, -0.39], [-0.008 + i * 0.076, 0.91, -0.385], 0.022, 6);
      }
      // a rounded deck: the display in a capsule, two big round knobs
      stackAt(k, STACK, () => {
        st(V.DASH2, 0.12, 0.35);
        pad(m, 0, 0.145, -0.05, 0.32, 0.29, 0.11, 0.054);
        glass(k, this.radio.rect);
        st(BRIGHT, 0.2, 0.95);
        const [x0, y0, x1, y1] = this.radio.rect,
          y = (y0 + y1) / 2,
          h = (y1 - y0) / 2 + 0.006;
        const ring = [];
        for (const [cx, from] of [
          [x1, -90],
          [x0, 90],
        ])
          for (const a of span(from, from + 180, 8)) ring.push([cx + Math.cos(a * RAD) * h, y + Math.sin(a * RAD) * h, 0.012]);
        m.tube([...ring, ring[0]], 0.0042, 5);
        for (const s of [-1, 1]) knob(k, s * 0.118, 0.19, 0.004, 0.024, BRIGHT, 0.2);
        for (let i = 0; i < 4; i++) {
          st(i === 1 ? orange : BRIGHT, i === 1 ? 1.2 : 0.2, 0.9);
          turned(m, -0.045 + i * 0.03, 0.19, 0.005, [
            [0.01, 0],
            [0.009, 0.007],
            [0, 0.009],
          ]);
        }
        vent_(k, 0, 0.085, 0.2, 0.045);
      });
      // a can of coffee in a ring, warm from the machine
      m.move(-0.232, 0.82, -0.3);
      st(BLACK, 0, 0.5);
      m.cyl(0, 0.028, 0, 0.034, 0.034, 0.012, 14);
      st('#c2262e', 0.2, 0.6);
      m.cyl(0, 0.038, 0, 0.027, 0.027, 0.062, 14);
      st('#efe4c8', 0.2, 0.4);
      m.cyl(0, 0.058, 0, 0.0278, 0.0278, 0.018, 14, false);
      st(BRIGHT, 0.15, 0.95);
      m.cyl(0, 0.1, 0, 0.027, 0.022, 0.008, 14);
      m.pop();
      // a little comet
      m.move(-0.5, 0.886, -0.44, 0.3);
      st(GOLD, 0.6, 0.9);
      for (let i = 0; i < 5; i++) {
        const a = PI / 2 + (i * 2 * PI) / 5,
          p = polar(a, 0.03),
          q = polar(a + 0.63, 0.012),
          r = polar(a - 0.63, 0.012);
        for (const z of [0.006, -0.006]) {
          const t = [
            [p[0], 0.034 + p[1], 0],
            [q[0], 0.034 + q[1], z],
            [r[0], 0.034 + r[1], z],
          ];
          m.tri(...(z > 0 ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]]));
          m.tri([0, 0.034, z * 1.4], ...(z > 0 ? [t[2], t[1]] : [t[1], t[2]]));
        }
      }
      st(CHROME, 0.1, 0.9);
      m.bar([0, 0, 0], [0, 0.022, 0], 0.005);
      m.pop();
    },
    odds(k) {
      demist(k, 3);
    },
    seat(k, x) {
      const { V } = k,
        side = Math.sign(x);
      seatOf(k, x, {
        main: V.VELOUR,
        mid: '#2c1a1c',
        bolster: [0.12, 0.18],
        head: 'tall',
        // two comet tails swept up one side
        mark(m, st) {
          for (const [o, w, c] of [
            [0, 0.042, [1, 0.22, 0.015]],
            [0.07, 0.02, '#f0e4c8'],
          ]) {
            st(c, 0.35);
            const p = span(0, 1, 6).map(t => [side * (-0.12 + o + 0.16 * t * t), 0.04 + 0.44 * t]);
            for (let i = 0; i < 6; i++) stripe(m, p[i], p[i + 1], w * (0.4 + i * 0.12));
          }
        },
      });
    },
    door(k, sx) {
      const { m, st } = k;
      armrest(k, sx, '#3a1a16', 0.46, 0.7);
      lockKnob(k, sx, '#8a8a90');
      st([1, 0.22, 0.015], 0.5);
      const p = span(0, 1, 8).map(t => [sx * 0.648, 0.66 + 0.17 * t * t, -0.3 + 0.85 * t]);
      m.tube(p, 0.009, 6);
      speaker(k, sx, 0.62, -0.08, 0.085, [BRIGHT, 0.14, 0.95]);
    },
    wheel: {
      R: 0.184,
      r: 0.014,
      make(m, R, r) {
        rim(m, R, r, () => ['#1a1216', 0.04, 0.45]);
        // three slotted spokes, ten, two and six
        for (const a of [30, 150, 270]) {
          const p = polar(a * RAD, 0.03),
            q = polar(a * RAD, R);
          m.set(BRIGHT, 0.2, 0.9);
          spoke(m, p, q, 0.05, 0.03);
          holes(m, p, q, [0.42, 0.6, 0.77], 0.0085, -0.0005);
        }
        boss(m, 0.042, ['#20161a', 0.05, 0.4]);
        collar(m, 0.046, 0.056, 0.004, [BRIGHT, 0.3, 0.95]);
        m.set([1, 0.22, 0.015], 1);
        turned(
          m,
          0,
          -0.006,
          0.0185,
          [
            [0.012, 0],
            [0, 0.004],
          ],
          14,
        );
      },
    },
  },

  // the serious grand tourer: square, broad, switches in rows and a telephone
  raiden: {
    trim: null,
    hood: { shape: round(0.228, 0.988, 11), thick: 0.014 },
    radio: { at: [-0.008, 0.615, -0.318], ry: 0.18, rx: -0.04, rect: [-0.088, 0.245, 0.088, 0.29], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        red = [1, 0.03, 0.01],
        amber = [1, 0.38, 0.02],
        green = [0.04, 0.9, 0.35];
      console_(k, 0.27, 0.18, V.DASH);
      st(CHROME, 0.1, 0.9);
      for (const s of [-1, 1]) m.box(s * 0.11, 0.572, 0.14, 0.006, 0.006, 0.7, '');
      lever(k, 0, 0.57, 0.02, 0.13, 0.002, CHROME, ['#101014', 0, 0.7], 0.024);
      handbrake(k, 0.075, 0.58, '#101014');
      // squared, with a step along the front
      const f = dashTop(k, {
        prof: [null, [0, 0.916], [-0.5, 0.918], [-0.38, 0.91], [-0.33, 0.908], [-0.322, 0.874], [-0.32, 0.85]],
        colour: V.DASH,
        facet: true,
      });
      st(V.DASH2, 0.1, 0.2);
      for (const [x0, x1] of [
        [-0.71, -0.2],
        [0.63, 0.71],
      ])
        m.box((x0 + x1) / 2, 0.85, -0.306, x1 - x0, 0.022, 0.036, '');
      st(amber, 0.9);
      m.box(-0.455, 0.866, -0.2865, 0.49, 0.0045, 0.004, '');
      face(k, f, V.DASH2, V.DASH);
      // a handle for the passenger
      st('#101014', 0.04, 0.5);
      m.tube(
        [
          [-0.6, 0.79, -0.33],
          [-0.59, 0.79, -0.285],
          [-0.33, 0.79, -0.285],
          [-0.32, 0.79, -0.33],
        ],
        0.012,
        8,
      );
      column(k, V.DASH);
      binnacle(k, this.hood, { skin: V.DASH, lip: [V.DASH2, 0.18, 0.2], trim: [CHROME, 0.3, 0.9] });
      // switch banks down both sides of the hood
      for (const s of [-1, 1]) {
        const x = CX + s * 0.268;
        st(V.DASH2, 0.14, 0.2);
        m.box(x, 0.828, -0.29, 0.05, 0.072, 0.06, '');
        for (let i = 0; i < 3; i++) {
          st(BLACK);
          m.box(x, 0.835 + i * 0.022, -0.257, 0.038, 0.017, 0.008, '');
          st(s < 0 ? (i ? amber : red) : i === 2 ? green : amber, 1.2);
          m.box(x, 0.846 + i * 0.022, -0.2522, 0.016, 0.004, 0.002, '');
        }
      }
      vent(k, 0.668, 0.77, 0.072, 0.04, 3, -0.34, '#9aa0b0', '#8a90a0');
      // a wide console full of switches
      stackAt(k, this.radio, () => {
        st(V.DASH2, 0.12);
        pad(m, 0, 0.15, -0.05, 0.385, 0.318, 0.11, 0.008);
        glass(k, this.radio.rect, [CHROME, 0.25, 0.9], 0.004);
        for (const s of [-1, 1]) {
          knob(k, s * 0.135, 0.272, 0.004, 0.016, CHROME, 0.2);
          keys(k, s * 0.135 - 0.038, s * 0.135 + 0.038, 0.236, 0.009, 0.014, Array(3).fill('#282c36'), green);
        }
        for (const [r, y] of [0.196, 0.158].entries())
          for (let i = 0; i < 7; i++) {
            const x = -0.15 + i * 0.05;
            st(BLACK);
            m.box(x, y, 0.008, 0.038, 0.03, 0.006, '');
            st('#4a505e', 0.16, 0.6);
            m.box(x, y + (i % 3 === r ? 0.004 : 0.012), 0.015, 0.028, 0.016, 0.008, '');
            st((i + r) % 4 === 0 ? red : amber, (i + r) % 3 ? 0.35 : 1.5);
            m.box(x, y + (i % 3 === r ? 0.011 : 0.019), 0.0196, 0.012, 0.004, 0.002, '');
          }
        vent_(k, 0, 0.08, 0.3, 0.05);
      });
      // the car telephone, on its cradle
      m.move(-0.25, 0.8, -0.27, 0.34, -0.16, 0.14);
      st('#101014', 0.05, 0.5);
      m.box(0, 0, -0.018, 0.075, 0.1, 0.02, '');
      st('#b4ada0', 0.08, 0.45);
      pad(m, 0, 0.055, 0.012, 0.055, 0.19, 0.03, 0.014);
      for (const y of [-0.028, 0.14]) pad(m, 0, y, 0.022, 0.06, 0.035, 0.042, 0.016);
      st(green, 1.1);
      m.box(0, 0.098, 0.0285, 0.034, 0.016, 0.002, '');
      st('#30343c', 0.1, 0.4);
      for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) m.box(j * 0.014, 0.022 + i * 0.016, 0.0285, 0.01, 0.01, 0.003, '');
      st('#101014');
      m.tube(
        [
          [0, -0.045, 0.02],
          [0.02, -0.085, 0.03],
          [0.055, -0.08, 0.01],
          [0.06, -0.04, -0.015],
        ],
        0.0045,
        5,
      );
      m.pop();
    },
    odds(k) {
      const { m, st } = k;
      demist(k);
      // the evening paper, folded
      m.move(-0.46, 0.903, -0.45, -0.3);
      st('#cfc8b8', 0.1, 0.1);
      m.box(0, 0, 0, 0.15, 0.01, 0.095, '');
      st('#1a1a20', 0.02);
      m.box(0, 0.0105, -0.03, 0.12, 0.002, 0.018, '');
      for (let i = 0; i < 4; i++) for (const x of [-0.035, 0.035]) m.box(x, 0.0105, -0.006 + i * 0.012, 0.058, 0.002, 0.004, '');
      st('#c0303a', 0.2);
      m.box(0.055, 0.0105, -0.03, 0.022, 0.0025, 0.018, '');
      m.pop();
    },
    seat(k, x) {
      const { V } = k;
      seatOf(k, x, {
        main: V.VELOUR,
        mid: V.VELOUR2,
        bolster: [0.09, 0.15],
        head: 'bar',
        // broad ribs
        mark(m, st) {
          for (let i = 0; i < 6; i++) {
            st('#767c8c', 0.14);
            pad(m, 0, 0.07 + i * 0.076, -0.048, 0.28, 0.056, 0.03, 0.014);
          }
          st([1, 0.03, 0.01], 0.6);
          stripe(m, [-0.14, 0.513], [0.14, 0.513], 0.012);
        },
      });
    },
    door(k, sx) {
      const { m, st } = k;
      armrest(k, sx, '#2c2e38', 0.64, 0.73, 0.06);
      lockKnob(k, sx, '#8a8a90');
      // switches in the armrest, a long pocket below
      for (let i = 0; i < 3; i++) {
        st(BLACK);
        m.box(sx * 0.635, 0.758, -0.04 + i * 0.045, 0.035, 0.008, 0.03, '');
        st([1, 0.38, 0.02], 1.2);
        m.box(sx * 0.635, 0.766, -0.04 + i * 0.045, 0.012, 0.002, 0.012, '');
      }
      st('#0e0c10');
      onDoor(m, sx, 0.55, 0.08, -0.22, 0.45);
      st(CHROME, 0.14, 0.9);
      onDoor(m, sx, 0.63, 0.01, -0.22, 0.45);
      onDoor(m, sx, 0.815, 0.008, -0.3, 0.55);
    },
    wheel: {
      R: 0.188,
      r: 0.017,
      make(m, R, r) {
        rim(m, R, r, () => ['#141418', 0.03, 0.4]);
        // two pairs of spokes, level, and a broad pad with buttons
        m.set('#3c404c', 0.1, 0.55);
        for (const s of [-1, 1])
          for (const [y0, y1] of [
            [0.026, 0.05],
            [-0.022, -0.012],
          ]) {
            const x1 = s * Math.sqrt(R * R - y1 * y1);
            spoke(m, [s * 0.07, y0], [x1, y1], 0.024, 0.018);
          }
        m.set('#202228', 0.06, 0.25);
        pad(m, 0, -0.002, -0.004, 0.18, 0.105, 0.042, 0.012);
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            m.set('#4a505e', 0.2, 0.6);
            m.box(s * 0.066, -0.03 + i * 0.024, 0.0186, 0.028, 0.016, 0.004, '');
            m.set(s < 0 && i === 2 ? [1, 0.03, 0.01] : [1, 0.38, 0.02], 1.1);
            m.box(s * 0.066, -0.024 + i * 0.024, 0.0212, 0.012, 0.003, 0.001, '');
          }
        m.set(BRIGHT, 0.25, 0.9);
        m.box(0, -0.004, 0.0185, 0.06, 0.012, 0.003, '');
      },
    },
  },

  // the low exotic: a flat plank in tan leather, a gate for the lever, nothing that is not needed
  gekko: {
    trim: { VELOUR: '#8a6238', VELOUR2: '#b48450', DASH: '#8a6440', DASH2: '#a87c50' },
    hood: { shape: round(0.228, 0.984, 5), thick: 0.008, back: -0.4 },
    radio: { at: [-0.006, 0.615, -0.318], ry: 0.2, rx: -0.03, rect: [-0.066, 0.258, 0.066, 0.292], z: 0.012 },
    front(k) {
      const { m, st, V } = k,
        stitch = '#f0dcb4';
      // a high tunnel with the open gate on top of it
      console_(k, 0.25, 0.25, V.DASH, V.DASH2);
      st(BRIGHT, 0.14, 0.95);
      m.box(0, 0.64, 0.04, 0.15, 0.008, 0.19, '');
      st('#050405');
      for (const x of [-0.042, 0, 0.042]) m.box(x, 0.6485, 0.04, 0.012, 0.002, 0.14, '');
      m.box(0, 0.6488, 0.04, 0.096, 0.002, 0.012, '');
      st(CHROME, 0.1, 0.9);
      for (const x of [-0.064, 0.064]) for (const z of [-0.04, 0.12]) m.cyl(x, 0.648, z, 0.005, 0.005, 0.004, 8);
      lever(k, -0.042, 0.645, 0.09, 0.13, 0, BRIGHT, [BRIGHT, 0.2, 0.95], 0.022);
      handbrake(k, 0.085, 0.65, V.DASH);
      // flat, one sharp edge
      const f = dashTop(k, {
        prof: [null, [0, 0.904], [-0.5, 0.905], [-0.4, 0.902], [-0.33, 0.897], [-0.306, 0.882], [-0.318, 0.866]],
        colour: V.DASH,
        facet: true,
        gloss: 0.18,
      });
      // stitched along the edge and across the top
      for (const [v, dy, dz] of [
        [3.6, 0.0025, 0],
        [4.55, 0.001, 0.0035],
      ])
        for (let i = 0; i < 24; i++) {
          const x = -0.69 + i * 0.022,
            p = f(x, v);
          if (x > -0.19) break;
          st(stitch, 0.35);
          m.box(x, p[1] + dy - 0.001, p[2] + dz, 0.012, 0.0025, 0.0028, '');
        }
      face(k, f, V.DASH2, V.DASH);
      // a plain padded slab for the passenger
      st(V.DASH2, 0.1, 0.2);
      pad(m, -0.45, 0.76, -0.33, 0.52, 0.12, 0.028, 0.012);
      st(stitch, 0.3);
      for (let i = 0; i < 16; i++) m.box(-0.69 + i * 0.032, 0.805, -0.3155, 0.016, 0.003, 0.002, '');
      column(k, '#2a1e16');
      // the gauges stand alone in a thin shell on a neck
      binnacle(k, this.hood, {
        skin: '#4a3422',
        lip: ['#5a4028', 0.18, 0.2],
        trim: [BRIGHT, 0.3, 0.95],
        glow: [1, 0.5, 0.1],
        back: -0.4,
      });
      // slots, not vents
      for (const [x, w] of [
        [-0.45, 0.3],
        [0.665, 0.07],
      ]) {
        st('#060406');
        m.box(x, 0.832, -0.3, w, 0.016, 0.004, '');
        st(BRIGHT, 0.14, 0.95);
        for (const y of [0.828, 0.848]) m.box(x, y, -0.299, w + 0.012, 0.004, 0.006, '');
      }
      // a narrow leather tower: the radio and four toggles
      stackAt(k, this.radio, () => {
        st(V.DASH, 0.08);
        pad(m, 0, 0.155, -0.05, 0.2, 0.32, 0.11, 0.006);
        st(stitch, 0.3);
        for (const x of [-0.088, 0.088]) for (let i = 0; i < 9; i++) m.box(x, 0.14 + i * 0.019, 0.006, 0.0028, 0.01, 0.002, '');
        glass(k, this.radio.rect);
        st(BRIGHT, 0.14, 0.9);
        m.box(0, 0.15, 0.007, 0.15, 0.086, 0.005, '');
        for (let i = 0; i < 4; i++) {
          const x = -0.051 + i * 0.034;
          st('#17121a', 0, 0.6);
          turned(m, x, 0.206, 0.008, [
            [0.011, 0],
            [0.009, 0.006],
            [0, 0.006],
          ]);
          st(BRIGHT, 0.25, 0.95);
          const to = [x, 0.206 + (i === 1 ? -0.022 : 0.022), 0.034];
          m.bar([x, 0.206, 0.014], to, 0.007, 6);
          blob(m, ...to, 0.0055, 0.0055, 0.0055, 8, 5);
          st(i === 1 ? [1, 0.38, 0.02] : [0.06, 0.04, 0.03], i === 1 ? 1.4 : 0);
          m.box(x, 0.166, 0.011, 0.011, 0.007, 0.002, '');
        }
      });
      // a pair of driving gloves
      for (const [x, z, a] of [
        [-0.27, -0.45, 0.5],
        [-0.215, -0.425, 0.15],
      ]) {
        m.move(x, 0.893 + (a < 0.3 ? 0.007 : 0), z, a);
        st('#2a1a12', 0.08, 0.4);
        pad(m, 0, 0.01, 0.01, 0.06, 0.018, 0.075, 0.008);
        for (let i = 0; i < 4; i++) pad(m, -0.0225 + i * 0.015, 0.009, -0.047 + Math.abs(i - 1.5) * 0.006, 0.013, 0.014, 0.052, 0.006, 1);
        pad(m, 0.04, 0.008, -0.004, 0.016, 0.014, 0.045, 0.007, 1);
        st(stitch, 0.3);
        m.box(0, 0.0195, 0.028, 0.05, 0.002, 0.004, '');
        m.pop();
      }
    },
    odds(k) {
      demist(k, 2);
    },
    seat(k, x) {
      const { V } = k;
      seatOf(k, x, {
        main: V.VELOUR,
        mid: '#a87844',
        bolster: [0.09, 0.19],
        head: 'tall',
        w: 0.47,
        // ribbed tan hide: deep channels across
        mark(m, st) {
          for (let i = 0; i < 6; i++) {
            st('#3c2414', 0.06);
            stripe(m, [-0.14, 0.055 + i * 0.076], [0.14, 0.055 + i * 0.076], 0.014);
            st('#c89460', 0.14);
            pad(m, 0, 0.093 + i * 0.076, -0.047, 0.27, 0.05, 0.024, 0.012);
          }
        },
      });
    },
    door(k, sx) {
      const { m, st, V } = k;
      lockKnob(k, sx);
      st(V.DASH2, 0.08, 0.2);
      onDoor(m, sx, 0.66, 0.11, -0.3, 0.5);
      st('#f0dcb4', 0.3);
      for (let i = 0; i < 14; i++) m.box(sx * 0.641, 0.752, -0.27 + i * 0.055, 0.003, 0.003, 0.025, '');
      // a bar to pull it shut with, and a slim chrome handle
      st('#2a1a12', 0.06, 0.3);
      m.bar([sx * 0.62, 0.71, -0.12], [sx * 0.62, 0.8, 0.3], 0.028, 8);
      st(BRIGHT, 0.2, 0.95);
      m.bar([sx * 0.63, 0.82, 0.34], [sx * 0.63, 0.82, 0.48], 0.012, 6);
    },
    wheel: {
      R: 0.184,
      r: 0.0105,
      make(m, R, r) {
        rim(m, R, r, () => ['#2a1a12', 0.06, 0.5]);
        // three drilled spokes, dished deep
        for (const a of [20, 160, 270]) {
          const q = polar(a * RAD, R);
          m.set(BRIGHT, 0.22, 0.95);
          spoke(m, [0, -0.008], q, 0.042, 0.022, -0.03);
          for (const t of [0.45, 0.63, 0.8]) holes(m, [0, -0.008], q, [t], 0.0085 - t * 0.004, -0.03 * (1 - t) + 0.0046);
        }
        boss(m, 0.03, ['#1c120c', 0.05, 0.5], -0.014);
        collar(m, 0.032, 0.039, -0.012, [BRIGHT, 0.3, 0.95]);
        // a little crescent moon
        m.set(GOLD, 0.8, 0.9);
        for (let i = 0; i <= 8; i++) {
          const a = (70 + i * 27.5) * RAD,
            w = 0.0018 + 0.003 * Math.sin((i / 8) * PI);
          m.box(Math.cos(a) * 0.012, -0.006 + Math.sin(a) * 0.012 - w / 2, -0.002, w, w, 0.002, '');
        }
      },
    },
  },
};

/** Slats low on a stack's face */
function vent_(k, x, y, w, h) {
  const { m, st } = k;
  st('#0a070a');
  m.box(x, y, 0.006, w, h, 0.006, '');
  st('#6a575c', 0.14);
  for (let i = 0; i < 4; i++) m.box(x, y + 0.004 + (i * (h - 0.006)) / 4, 0.011, w - 0.012, h / 10, 0.004, '');
}

// a later car's cabin is in its own file (js/cars), made with the same tools the first time that car is shown
const TOOLS = {
  BASE,
  BLACK,
  BRIGHT,
  CHROME,
  CX,
  GOLD,
  STACK,
  armrest,
  band,
  binnacle,
  boss,
  cassette,
  collar,
  column,
  console_,
  dashTop,
  demist,
  edge,
  eyeVent,
  face,
  folded,
  glass,
  handbrake,
  holes,
  keys,
  knob,
  lever,
  lockKnob,
  onDoor,
  pad,
  polar,
  rim,
  round,
  seatOf,
  speaker,
  spoke,
  stackAt,
  stripe,
  turned,
  vent,
  vent_,
  span,
  rounded,
};
export const interiorOf = id => (CARS[shapeOf(id)] ||= recordOf(id)?.cabin?.(TOOLS));
