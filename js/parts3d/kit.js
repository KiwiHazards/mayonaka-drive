// Modelling tools for the parts on the stand: metals, turned parts, swept pipes, bolts, springs, gears and printed faces.
import { THREE, Mesher, Atlas, V3, lin } from '../kit.js';
import { carMaterial, lathe, pad, patch, span } from '../cars.js';
export { THREE, V3, lin, lathe, pad, patch, span, Atlas };
export const PI = Math.PI,
  TAU = Math.PI * 2;

// ---------- finishes: [colour, glow, shine, mode] for Mesher.set ----------
export const FINISH = {
  chrome: [[0.34, 0.36, 0.4], 0, 0.9, 14],
  polish: [[0.22, 0.23, 0.27], 0, 0.75, 14],
  stainless: [[0.26, 0.21, 0.15], 0, 0.65, 14],
  titan: [[0.42, 0.29, 0.14], 0, 0.8, 14],
  blued: [[0.08, 0.12, 0.36], 0, 0.85, 14],
  purpled: [[0.24, 0.08, 0.26], 0, 0.85, 14],
  gold: [[0.66, 0.43, 0.13], 0, 0.85, 14],
  brass: [[0.46, 0.32, 0.11], 0, 0.75, 14],
  steel: ['#8a8c98', 0, 0.6, 0],
  alloy: ['#8e8d96', 0, 0.45, 0],
  cast: ['#77747a', 0, 0.22, 0],
  castDark: ['#55525a', 0, 0.2, 0],
  iron: ['#4a3c38', 0, 0.16, 0],
  rust: ['#6e4230', 0, 0.1, 0],
  black: ['#1b1a22', 0, 0.55, 0],
  satin: ['#24232b', 0, 0.3, 0],
  dark: ['#08080b', 0, 0.05, 0],
  rubber: ['#17161b', 0, 0.14, 0],
  plastic: ['#222128', 0, 0.28, 0],
  red: ['#c4141e', 0, 0.8, 0],
  blue: ['#1650c8', 0, 0.85, 0],
  teal: ['#0b9c92', 0, 0.8, 0],
  yellow: ['#f0b012', 0, 0.75, 0],
  purple: ['#6a2ab0', 0, 0.85, 0],
  anoRed: ['#d01830', 0, 0.95, 0],
  anoBlue: ['#1466e0', 0, 0.95, 0],
  white: ['#d8d6da', 0, 0.6, 0],
  cream: ['#c8bfa8', 0, 0.3, 0],
  amber: ['#ff9a18', 0.35, 0.9, 0],
  lens: ['#c8d4e0', 0.18, 1, 0],
  wood: ['#8a5e38', 0, 0.12, 0],
  velour: ['#6a1e30', 0, 0.04, 0],
  velour2: ['#8a2c40', 0, 0.04, 0],
  cloth: ['#1c1b24', 0, 0.02, 0],
  belt: ['#0f0e12', 0, 0.2, 0],
};
export const fin = (m, name) => m.set(...FINISH[name]);

// ---------- printed faces: one atlas and one material for every piece ----------
let atlas = null,
  mat = null;
export const art = () => (atlas ||= new Atlas(1536));
export function material() {
  if (!mat) mat = carMaterial({ map: art().tex }, 0.95);
  return mat;
}
const tiles = new Map();
/** A picture drawn once: fn(context, w, h) */
export function tile(key, w, h, fn) {
  if (!tiles.has(key)) tiles.set(key, art().draw(w, h, fn));
  return tiles.get(key);
}
/** Invented lettering on nothing (bg null) or on a plate */
export function word(text, { fg = '#e8e4ee', bg = null, size = 32, pad: p = 6, frame = null } = {}) {
  const w = Atlas.measure(text, size) + p * 2,
    h = size + p * 2;
  return tile(`w ${text} ${fg} ${bg} ${size} ${frame}`, w, h, g => {
    if (bg) {
      g.fillStyle = frame || bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = bg;
      g.fillRect(3, 3, w - 6, h - 6);
    }
    Atlas.text(g, text, p, p, fg, size);
  });
}
/** A printed face set: white tint, so the picture gives the colour */
export const inked = (m, shine = 0.4, glow = 0) => m.set([1, 1, 1], glow, shine, glow ? 1 : 8);
const uvAt = (rect, u, v) => [rect.uv[0] + (rect.uv[2] - rect.uv[0]) * u, rect.uv[1] + (rect.uv[3] - rect.uv[1]) * v];
export { uvAt };
/**
 * A printed rectangle w wide, centred on pos. face: 'front' (-z), 'back' (+z), 'left' (-x), 'right' (+x), 'top' (read from -z),
 * or [ry, rx, rz] turning a face that looks along +z.
 */
export function print(m, rect, pos, w, face = 'front', shine = 0.5, glow = 0) {
  const h = (w * rect.h) / rect.w,
    r = { front: [PI], back: [0], left: [-PI / 2], right: [PI / 2], top: [PI, -PI / 2] }[face] || face;
  inked(m, shine, glow);
  m.move(pos[0], pos[1], pos[2], r[0] || 0, r[1] || 0, r[2] || 0);
  m.sign(rect, 0, -h / 2, 0, w, h);
  return m.pop();
}
/** A printed ring facing -z (flip: +z) at depth z: the square picture is laid over the outer circle. through keeps holes lined up */
export function ringFace(m, rect, cx, cy, z, r0, r1, seg = 48, flip = false, shine = 0.3, through = false) {
  inked(m, shine);
  const nz = flip ? 1 : -1,
    s = m.p.length / 3;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU,
      c = Math.cos(a),
      q = Math.sin(a);
    // seen from the front (-z) the picture's right is -x
    for (const r of [r0, r1])
      m.vert(cx + c * r, cy + q * r, z, 0, 0, nz, ...uvAt(rect, 0.5 + ((c * r) / r1 / 2) * (through ? -1 : nz), 0.5 + (q * r) / r1 / 2));
  }
  for (let i = 0; i < seg; i++) {
    const a = s + i * 2;
    // wound to face -z
    if (flip) m.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    else m.i.push(a, a + 3, a + 1, a, a + 2, a + 3);
  }
  return m;
}
/** A printed band round an upright or lying cylinder: axis along y, centred on the angle facing -z */
export function band(m, rect, r, y0, y1, arc = PI, seg = 16, shine = 0.6) {
  inked(m, shine);
  const s = m.p.length / 3;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg,
      a = -PI / 2 + arc / 2 - u * arc,
      c = Math.cos(a),
      q = Math.sin(a);
    m.vert(c * r, y0, q * r, c, 0, q, ...uvAt(rect, u, 0));
    m.vert(c * r, y1, q * r, c, 0, q, ...uvAt(rect, u, 1));
    if (i) {
      const o = s + i * 2 - 2;
      m.i.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
    }
  }
  return m;
}
/** Twill carbon weave */
export const carbon = () =>
  tile('carbon', 256, 256, g => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const over = (x + y) % 4 < 2,
          k = over ? 1 : 0;
        g.fillStyle = over ? '#34343f' : '#121218';
        g.fillRect(x * 8, y * 8, 8, 8);
        g.fillStyle = over ? '#4c4c5a' : '#1e1e26';
        g.fillRect(x * 8 + (k ? 1 : 2), y * 8 + (k ? 2 : 1), k ? 6 : 3, k ? 3 : 6);
      }
  });

// ---------- boxes ----------
/** A box centred on x, y, z with its edges and corners cut at 45 degrees: 44 triangles, crisp at any size */
export function box(m, x, y, z, w, h, d, r = 0.008) {
  if (r <= 0 || Math.min(w, h, d) < 0.016) return m.box(x, y - h / 2, z, w, h, d, '');
  const H = [w / 2, h / 2, d / 2],
    c = [x, y, z],
    R = Math.min(r, H[0] * 0.95, H[1] * 0.95, H[2] * 0.95),
    // the point of corner (i, j, k) that lies on the face across axis a
    P = (s, a) => c.map((v, i) => v + s[i] * (i === a ? H[i] : H[i] - R)),
    poly = (pts, n) => {
      const e = i => pts[i].map((v, k) => v - pts[0][k]),
        [u, v] = [e(1), e(2)],
        out = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
      if (out < 0) pts.reverse();
      pts.length === 3 ? m.tri(...pts) : m.quad(...pts);
    },
    S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3,
      d2 = (a + 2) % 3;
    for (const sa of S) {
      const q = (sb, sc) => {
        const s = [0, 0, 0];
        s[a] = sa;
        s[b] = sb;
        s[d2] = sc;
        return P(s, a);
      };
      poly(
        [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)],
        [0, 1, 2].map(i => (i === a ? sa : 0)),
      );
    }
    // the four edges running along axis a
    for (const sb of S)
      for (const sc of S) {
        const q = (sa, on) => {
          const s = [0, 0, 0];
          s[a] = sa;
          s[b] = sb;
          s[d2] = sc;
          return P(s, on);
        };
        poly(
          [q(-1, b), q(1, b), q(1, d2), q(-1, d2)],
          [0, 1, 2].map(i => (i === b ? sb : i === d2 ? sc : 0)),
        );
      }
  }
  for (const i of S) for (const j of S) for (const k of S) poly([P([i, j, k], 0), P([i, j, k], 1), P([i, j, k], 2)], [i, j, k]);
  return m;
}

// ---------- turned parts ----------
const AXIS = { x: [0, 0, 0], y: [0, 0, PI / 2], z: [-PI / 2, 0, 0] };
/** A profile [[radius, along], ...] turned round an axis through pos. Go outwards, along, then inwards so faces look out */
export function turn(m, pos, axis, profile, seg = 20, hard = true) {
  const r = AXIS[axis] || axis;
  m.move(pos[0], pos[1], pos[2], r[0], r[1], r[2]);
  lathe(m, profile, seg, hard);
  return m.pop();
}
const X = V3(1, 0, 0);
/** Local x runs from a to b; fn(length) draws there */
export function along(m, a, b, fn) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    L = d.length();
  m.push(new THREE.Matrix4().compose(V3(...a), new THREE.Quaternion().setFromUnitVectors(X, d.divideScalar(L || 1)), V3(1, 1, 1)));
  fn(L);
  return m.pop();
}
/** A round bar from a to b with closed, slightly eased ends */
export function rod(m, a, b, r, seg = 10) {
  return along(m, a, b, L =>
    lathe(
      m,
      [
        [0, 0],
        [r, 0],
        [r, L],
        [0, L],
      ],
      seg,
    ),
  );
}
/** A hex head on a washer, standing out along dir ('x', '-z' and so on) */
export function bolt(m, p, dir = 'y', r = 0.011, finish = 'steel') {
  const k = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] }[dir] || dir;
  fin(m, finish);
  return along(m, p, [p[0] + k[0], p[1] + k[1], p[2] + k[2]], () => {
    lathe(
      m,
      [
        [r * 1.05, 0],
        [r * 0.95, r * 1.2],
        [0, r * 1.3],
      ],
      5,
    );
  });
}
export const bolts = (m, list, dir, r, finish) => list.forEach(p => bolt(m, p, dir, r, finish));
/** n points on a circle in the plane across axis */
export const circle = (c, axis, R, n, turnBy = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = turnBy + (i / n) * TAU,
      u = Math.cos(a) * R,
      v = Math.sin(a) * R;
    return axis === 'x' ? [c[0], c[1] + u, c[2] + v] : axis === 'y' ? [c[0] + u, c[1], c[2] + v] : [c[0] + u, c[1] + v, c[2]];
  });

// ---------- swept parts ----------
/**
 * A pipe or cable swept smoothly through pts. rad(t) scales the radius, col(i, k) returns a finish per vertex (braid, heat colours),
 * ribbed > 0 corrugates it, flat squashes it.
 */
export function sweep(m, pts, r, { seg = 8, n = 0, rad = null, col = null, ribbed = 0, closed = false, caps = true, flat = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(
      pts.map(p => V3(...p)),
      closed,
      'centripetal',
    ),
    L = c.getLength();
  n ||= Math.max(4, Math.ceil(L / 0.045) + pts.length);
  if (ribbed) n = Math.ceil(L / ribbed) * 2;
  const F = c.computeFrenetFrames(n, closed),
    s = m.p.length / 3,
    keep = [m.col, m.fx],
    P = V3(0, 0, 0),
    N = V3(0, 0, 0);
  const ends = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    c.getPointAt(t, P);
    let q = r * (rad ? rad(t) : 1);
    if (ribbed && i % 2) q *= 0.84;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * TAU;
      N.copy(F.normals[i])
        .multiplyScalar(Math.cos(a))
        .addScaledVector(F.binormals[i], Math.sin(a) * flat);
      if (col) fin(m, col(i, k, t));
      m.vert(P.x + N.x * q, P.y + N.y * q, P.z + N.z * q, N.x, N.y, N.z);
    }
    if (!i || i === n) ends.push({ p: P.clone(), t: F.tangents[i].clone(), q, i });
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < seg; k++) {
      const a = s + i * (seg + 1) + k,
        b = a + seg + 1;
      m.i.push(a, a + 1, b, a + 1, b + 1, b);
    }
  if (caps && !closed)
    ends.forEach((e, j) => {
      const d = e.t.multiplyScalar(j ? 1 : -1),
        o = m.p.length / 3,
        row = s + e.i * (seg + 1);
      m.vert(e.p.x, e.p.y, e.p.z, d.x, d.y, d.z);
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * TAU;
        N.copy(F.normals[e.i])
          .multiplyScalar(Math.cos(a))
          .addScaledVector(F.binormals[e.i], Math.sin(a) * flat);
        m.vert(e.p.x + N.x * e.q, e.p.y + N.y * e.q, e.p.z + N.z * e.q, d.x, d.y, d.z);
        if (k) j ? m.i.push(o, o + k, o + k + 1) : m.i.push(o, o + k + 1, o + k);
      }
      void row;
    });
  [m.col, m.fx] = keep;
  return c;
}
/** A worm-drive hose clamp round a pipe at fraction t of a swept curve, with its screw */
export function clamp(m, curve, t, r, finish = 'chrome') {
  const p = curve.getPointAt(t),
    d = curve.getTangentAt(t),
    w = Math.max(0.006, r * 0.32);
  fin(m, finish);
  along(m, [p.x - d.x * w, p.y - d.y * w, p.z - d.z * w], [p.x + d.x * w, p.y + d.y * w, p.z + d.z * w], L => {
    lathe(
      m,
      [
        [r * 0.98, 0],
        [r * 1.13, 0],
        [r * 1.13, L],
        [r * 0.98, L],
      ],
      14,
    );
    box(m, L / 2, 0, -r * 1.16, L * 1.1, r * 0.55, r * 0.3, r * 0.08);
  });
}
/** A braided line with its two coloured unions */
export function braid(m, pts, r = 0.011, ends = ['anoBlue', 'anoRed'], n = 0) {
  const c = sweep(m, pts, r, { seg: 6, n, col: (i, k) => ((i + k) % 2 ? 'steel' : 'satin') });
  [0.0, 1].forEach((t, j) => {
    const p = c.getPointAt(t),
      d = c.getTangentAt(t).multiplyScalar(j ? -1 : 1);
    fin(m, ends[j]);
    along(m, [p.x, p.y, p.z], [p.x + d.x, p.y + d.y, p.z + d.z], () =>
      lathe(
        m,
        [
          [0, -0.004],
          [r * 1.5, -0.004],
          [r * 1.5, r * 2],
          [r * 1.9, r * 2],
          [r * 1.9, r * 3.4],
        ],
        6,
      ),
    );
  });
  return c;
}
/** A coil spring between a and b: radius R, wire r, flattened closed coils at each end */
export function coil(m, a, b, R, r, turns, finish, seg = 6, per = 18) {
  return along(m, a, b, L => {
    fin(m, finish);
    const n = Math.round(turns * per),
      pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = t * turns * TAU,
        e = 1 / turns,
        // the end coils lie nearly flat, as on a real spring
        y = t < e ? (t / e) * r * 1.9 : t > 1 - e ? L - ((1 - t) / e) * r * 1.9 : r * 1.9 + ((t - e) / (1 - 2 * e)) * (L - r * 3.8);
      pts.push([y, Math.cos(w) * R, Math.sin(w) * R]);
    }
    const s = m.p.length / 3,
      P = pts.map(p => V3(...p)),
      T = V3(0, 0, 0),
      U = V3(0, 0, 0),
      W = V3(0, 0, 0);
    P.forEach((p, i) => {
      T.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize();
      U.set(0, p.y, p.z).normalize();
      W.crossVectors(T, U).normalize();
      U.crossVectors(W, T);
      for (let k = 0; k <= seg; k++) {
        const c = Math.cos((k / seg) * TAU),
          q = Math.sin((k / seg) * TAU),
          nx = U.x * c + W.x * q,
          ny = U.y * c + W.y * q,
          nz = U.z * c + W.z * q;
        m.vert(p.x + nx * r, p.y + ny * r, p.z + nz * r, nx, ny, nz);
      }
    });
    for (let i = 0; i < n; i++)
      for (let k = 0; k < seg; k++) {
        const o = s + i * (seg + 1) + k,
          q = o + seg + 1;
        m.i.push(o, o + 1, q, o + 1, q + 1, q);
      }
  });
}
/** A flat plate cut to an outline [[x, y], ...] with holes, depth thick along z and centred on z = 0, with a small chamfer */
export function cut(m, outline, depth, holes = [], bevel = 0.003, curveSegments = 8) {
  const path = (P, pts) => {
    pts.forEach((p, i) => (i ? P.lineTo(...p) : P.moveTo(...p)));
    return P;
  };
  const shape = path(new THREE.Shape(), outline);
  for (const h of holes) {
    if (h.r) {
      const p = new THREE.Path();
      p.absarc(h.x, h.y, h.r, 0, TAU, true);
      shape.holes.push(p);
    } else shape.holes.push(path(new THREE.Path(), h));
  }
  const b = Math.min(bevel, depth / 3),
    g = new THREE.ExtrudeGeometry(shape, {
      depth: depth - b * 2,
      bevelEnabled: b > 0,
      bevelSize: b,
      bevelOffset: -b,
      bevelThickness: b,
      bevelSegments: 1,
      curveSegments,
    });
  g.translate(0, 0, -depth / 2 + b);
  m.geo(g);
  g.dispose();
  return m;
}
/** Outline of an arc-shaped plate between radii r0 and r1, angles a0 to a1 */
export function sector(r0, r1, a0, a1, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([Math.cos(a) * r1, Math.sin(a) * r1]);
  }
  for (let i = n; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([Math.cos(a) * r0, Math.sin(a) * r0]);
  }
  return out;
}
/** A gear in the plane across z: n teeth, outer radius r, helical if skew (radians over its width) */
export function gear(m, x, y, z, r, n, width, { bore = 0.3, skew = 0, finish = 'polish', holes = 0 } = {}) {
  const tooth = Math.min(r * 0.14, 0.012),
    out = [];
  for (let i = 0; i < n; i++)
    for (const [f, q] of [
      [0, r - tooth],
      [0.2, r],
      [0.5, r],
      [0.7, r - tooth],
    ]) {
      const a = ((i + f) / n) * TAU;
      out.push([Math.cos(a) * q, Math.sin(a) * q]);
    }
  const H = [{ x: 0, y: 0, r: r * bore }];
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * TAU;
    H.push({ x: Math.cos(a) * r * 0.55, y: Math.sin(a) * r * 0.55, r: r * 0.15 });
  }
  fin(m, finish);
  const s = m.p.length / 3;
  m.move(x, y, z);
  cut(m, out, width, H, 0, 5);
  m.pop();
  if (skew)
    for (let i = s; i < m.p.length / 3; i++) {
      const a = ((m.p[i * 3 + 2] - z) / width) * skew,
        dx = m.p[i * 3] - x,
        dy = m.p[i * 3 + 1] - y;
      m.p[i * 3] = x + dx * Math.cos(a) - dy * Math.sin(a);
      m.p[i * 3 + 1] = y + dx * Math.sin(a) + dy * Math.cos(a);
    }
  return m;
}
/** A rubber-footed castor */
export function castor(m, x, z, r = 0.035) {
  fin(m, 'rubber');
  turn(
    m,
    [x, r, z],
    'x',
    [
      [0, -0.016],
      [r, -0.012],
      [r, 0.012],
      [0, 0.016],
    ],
    10,
  );
  fin(m, 'steel');
  for (const s of [-1, 1]) box(m, x + s * 0.022, r * 1.55, z, 0.006, r * 1.7, r * 0.9, 0);
  box(m, x, r * 2.45, z, 0.058, 0.012, r * 1.3, 0);
}
/** A square steel tube from a to b */
export function beam(m, a, b, w = 0.035, finish = 'black') {
  fin(m, finish);
  return along(m, a, b, L => box(m, L / 2, 0, 0, L + w * 0.5, w, w, w * 0.18));
}
