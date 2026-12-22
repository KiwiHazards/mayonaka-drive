// What feeds the engine: the airbox and the turbos, and the nitrous bottles.
import {
  TAU,
  PI,
  fin,
  box,
  turn,
  rod,
  along,
  bolt,
  circle,
  sweep,
  clamp,
  braid,
  beam,
  word,
  print,
  tile,
  inked,
  uvAt,
  Atlas,
} from './kit.js';

// ---------- turbochargers ----------
/**
 * A snail shell in the plane across z, centred on c, its mouth facing -z when dir is 1. The tube grows from nothing round to the outlet,
 * which leaves upwards on the side given by side (1 right, -1 left).
 */
function snail(m, [x, y, z], R, r, finish, side = 1) {
  fin(m, finish);
  const pts = [],
    turns = 0.94;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10,
      a = -t * turns * TAU * side + (side > 0 ? 0.05 : PI - 0.05) + side * turns * TAU,
      q = R + r * (0.25 + 0.75 * t);
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z]);
  }
  const end = pts.at(-1);
  pts.push([end[0] + side * r * 0.1, end[1] + r * 1.7, z]);
  sweep(m, pts, r, { seg: 10, n: 26, rad: t => Math.min(1, 0.36 + t * 0.78), caps: false });
  // the outlet's lip and bore
  const e = pts.at(-1);
  turn(
    m,
    [e[0], e[1] - r * 0.25, z],
    'y',
    [
      [r, 0],
      [r * 1.16, r * 0.1],
      [r * 1.16, r * 0.32],
      [r * 0.82, r * 0.32],
      [r * 0.8, r * 0.05],
    ],
    16,
  );
  fin(m, 'dark');
  turn(
    m,
    [e[0], e[1] + r * 0.04, z],
    'y',
    [
      [r * 0.82, 0],
      [0, 0.001],
    ],
    16,
  );
}
/** The compressor inlet: a bell standing out towards -z with its wheel inside */
function mouth(m, x, y, z, R, depth, finish) {
  // along is measured towards -z
  const at = [PI / 2, 0, 0];
  fin(m, finish);
  turn(
    m,
    [x, y, z],
    at,
    [
      [R * 1.5, -depth * 0.35],
      [R * 1.5, 0],
      [R * 1.08, depth * 0.3],
      [R * 1.06, depth * 0.85],
      [R * 1.18, depth],
      [R, depth * 1.02],
      [R * 0.9, depth * 0.85],
    ],
    18,
  );
  fin(m, 'dark');
  turn(
    m,
    [x, y, z],
    at,
    [
      [R * 0.9, depth * 0.85],
      [R * 0.86, depth * 0.1],
      [0, depth * 0.1],
    ],
    24,
  );
  // compressor wheel: swept blades and the nut
  const zz = z - depth * 0.55;
  fin(m, 'chrome');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      P = (q, b, d) => [x + Math.cos(a + b) * q * R, y + Math.sin(a + b) * q * R, zz - d * depth],
      A = P(0.2, 0, 0.18),
      B = P(0.86, 0.2, -0.18),
      C = P(0.82, 0.7, 0.14),
      D = P(0.18, 0.55, 0.24);
    m.quad(A, B, C, D);
    m.quad(A, D, C, B);
  }
  turn(
    m,
    [x, y, zz + depth * 0.25],
    at,
    [
      [R * 0.3, 0],
      [R * 0.18, depth * 0.4],
      [R * 0.1, depth * 0.45],
      [R * 0.1, depth * 0.58],
      [0, depth * 0.6],
    ],
    8,
  );
}
/**
 * A whole turbo with its shaft along z and the middle of the compressor at p: polished snail in front, oil-fed cartridge, iron turbine
 * behind, and the wastegate can. size is the shell's radius.
 */
function turbocharger(m, p, size, { side = 1, finish = 'alloy', gate = true } = {}) {
  const [x, y, z] = p,
    R = size * 0.66,
    r = size * 0.4;
  snail(m, p, R, r, finish, side);
  fin(m, finish);
  turn(
    m,
    [x, y, z - r * 0.5],
    'z',
    [
      [0, 0],
      [size * 1.02, 0],
      [size * 1.02, r * 0.9],
      [0, r * 0.9],
    ],
    24,
  );
  for (const q of circle([x, y, z - r * 0.55], 'z', size * 0.88, 5, 0.7)) bolt(m, q, '-z', size * 0.085, 'black');
  mouth(m, x, y, z - r * 0.5, R * 0.82, size * 0.8, finish);
  // cartridge with its oil fittings
  fin(m, 'cast');
  turn(
    m,
    [x, y, z + r * 0.4],
    'z',
    [
      [size * 0.75, 0],
      [size * 0.75, size * 0.1],
      [size * 0.36, size * 0.16],
      [size * 0.36, size * 0.6],
      [size * 0.62, size * 0.68],
      [size * 0.62, size * 0.8],
    ],
    16,
  );
  fin(m, 'brass');
  rod(m, [x, y + size * 0.35, z + r * 0.4 + size * 0.38], [x, y + size * 0.55, z + r * 0.4 + size * 0.38], size * 0.11, 6);
  braid(
    m,
    [
      [x, y + size * 0.55, z + r * 0.4 + size * 0.38],
      [x - side * size * 0.2, y + size * 0.9, z + r + size * 0.4],
      [x - side * size * 0.9, y + size * 0.55, z + r + size * 0.5],
      [x - side * size * 1.05, y - size * 0.6, z + r + size * 0.5],
    ],
    size * 0.065,
    ['anoRed', 'anoBlue'],
    8,
  );
  snail(m, [x, y, z + r * 0.4 + size * 1.05], R * 0.86, r * 0.92, 'rust', -side);
  fin(m, 'iron');
  turn(
    m,
    [x, y, z + r * 0.4 + size * 0.8],
    'z',
    [
      [0, 0],
      [size * 0.9, 0],
      [size * 0.9, size * 0.42],
      [size * 0.5, size * 0.5],
      [size * 0.5, size * 0.75],
      [size * 0.62, size * 0.75],
      [size * 0.62, size * 0.85],
      [0, size * 0.85],
    ],
    20,
  );
  if (gate) {
    // actuator can on its bracket, rod to the flap
    const gx = x - side * size * 1.15,
      gy = y - size * 0.65;
    fin(m, 'gold');
    turn(
      m,
      [gx, gy, z - size * 0.25],
      'z',
      [
        [0, 0],
        [size * 0.2, 0],
        [size * 0.38, size * 0.08],
        [size * 0.38, size * 0.2],
        [size * 0.42, size * 0.22],
        [size * 0.42, size * 0.28],
        [size * 0.38, size * 0.3],
        [size * 0.38, size * 0.45],
        [size * 0.15, size * 0.55],
        [0, size * 0.55],
      ],
      16,
    );
    fin(m, 'steel');
    rod(m, [gx, gy, z + size * 0.25], [gx + side * size * 0.25, gy - size * 0.1, z + size * 1.5], size * 0.05, 6);
    box(m, gx + side * size * 0.3, gy + size * 0.05, z + size * 0.15, size * 0.55, size * 0.16, size * 0.07, 0);
    bolt(m, [gx, gy, z - size * 0.25], '-z', size * 0.09);
  }
}
/** A wooden block with end grain for a part to sit on */
function chock(m, x, z, w, h, d) {
  fin(m, 'wood');
  box(m, x, h / 2, z, w, h, d, 0.012);
  m.set('#3a2414', 0, 0.1);
  for (const i of [-1, 0, 1]) box(m, x + i * w * 0.27, h + 0.0005, z, 0.006, 0.002, d * 0.9, 0);
}
/** A flange with studs on the end of a pipe, seen along axis y */
function flange(m, x, y, z, w, d, finish = 'iron') {
  fin(m, finish);
  box(m, x, y, z, w, 0.018, d, 0.006);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(m, [x + sx * w * 0.36, y + 0.009, z + sz * d * 0.33], 'y', 0.008, 'steel');
}
/** Intercooler core standing across z with its end tanks, centred on c */
function intercooler(m, [x, y, z], w, h, d, { tanks = 'alloy', name = null } = {}) {
  const rect = tile('core', 256, 128, g => {
    g.fillStyle = '#23232c';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#9a9aa8';
    for (let i = 0; i < 256; i += 4) g.fillRect(i, 0, 2, 128);
    g.fillStyle = '#d0d0dc';
    for (let j = 4; j < 128; j += 14) g.fillRect(0, j, 256, 4);
    g.fillStyle = '#0a0a10';
    for (let j = 8; j < 128; j += 14) g.fillRect(0, j, 256, 2);
  });
  inked(m, 0.6);
  for (const s of [-1, 1]) {
    const Z = z + (s * d) / 2,
      a = x + (s * w) / 2,
      b = x - (s * w) / 2;
    m.quad([b, y - h / 2, Z], [a, y - h / 2, Z], [a, y + h / 2, Z], [b, y + h / 2, Z], rect.uv);
  }
  fin(m, 'alloy');
  for (const s of [-1, 1]) box(m, x, y + s * (h / 2 + 0.006), z, w, 0.014, d * 1.05, 0.004);
  for (const s of [-1, 1]) {
    fin(m, tanks);
    box(m, x + s * (w / 2 + 0.035), y, z, 0.075, h + 0.03, d * 1.08, 0.03);
    for (const t of [-1, 1]) bolt(m, [x + s * (w / 2 + 0.035), y + (t * h) / 2 + t * 0.015, z], t > 0 ? 'y' : '-y', 0.009);
  }
  // feet
  fin(m, 'black');
  for (const s of [-1, 1]) {
    box(m, x + s * w * 0.36, (y - h / 2) / 2, z, 0.02, y - h / 2, 0.02, 0);
    box(m, x + s * w * 0.36, 0.008, z, 0.045, 0.016, d * 1.7, 0.004);
  }
  if (name) {
    fin(m, 'black');
    box(m, x, y, z - d / 2 - 0.004, w * 0.36, h * 0.24, 0.006, 0);
    print(m, word(name, { fg: '#e8e4ee', bg: '#14131a', size: 24 }), [x, y, z - d / 2 - 0.0085], w * 0.34, 'front', 0.5);
  }
}
/** Polished charge pipe with a silicone coupler and clamps at each end */
function charge(m, pts, r, hose = 'blue') {
  fin(m, 'polish');
  const c = sweep(m, pts, r, { seg: 9, n: 12, caps: true }),
    L = c.getLength(),
    k = Math.min(0.2, (r * 2) / L);
  for (const [a, b] of [
    [0, k],
    [1 - k, 1],
  ]) {
    fin(m, hose);
    sweep(m, [c.getPointAt(a).toArray(), c.getPointAt((a + b) / 2).toArray(), c.getPointAt(b).toArray()], r * 1.13, { seg: 9, n: 2 });
    clamp(m, c, (a + b) / 2, r * 1.13);
  }
}
function airbox(m) {
  // the box: two shells with the filter's pleats showing between them
  fin(m, 'plastic');
  box(m, -0.07, 0.085, 0, 0.3, 0.13, 0.22, 0.028);
  fin(m, 'cream');
  box(m, -0.07, 0.156, 0, 0.292, 0.018, 0.212, 0);
  m.set('#8a8270', 0, 0.1);
  for (let i = 0; i < 18; i++) for (const s of [-1, 1]) box(m, -0.205 + i * 0.016, 0.156, s * 0.107, 0.005, 0.018, 0.004, 0);
  fin(m, 'plastic');
  box(m, -0.07, 0.199, 0, 0.31, 0.068, 0.23, 0.028);
  for (let i = 0; i < 4; i++) box(m, -0.07, 0.236, -0.07 + i * 0.047, 0.22, 0.012, 0.016, 0.004);
  for (const x of [-0.17, 0.03])
    for (const s of [-1, 1]) {
      fin(m, 'steel');
      box(m, x, 0.158, s * 0.118, 0.026, 0.06, 0.007, 0);
      rod(m, [x - 0.016, 0.19, s * 0.119], [x + 0.016, 0.19, s * 0.119], 0.006, 6);
    }
  print(m, word('純正 AIR', { fg: '#181820', bg: '#c8c4b8', size: 24 }), [-0.07, 0.088, -0.1115], 0.15, 'front', 0.2);
  // snorkel on one side
  fin(m, 'plastic');
  box(m, -0.265, 0.1, 0, 0.1, 0.066, 0.13, 0.018);
  fin(m, 'dark');
  box(m, -0.3165, 0.1, 0, 0.004, 0.044, 0.1, 0);
  // the corrugated rubber pipe to a throttle flange
  fin(m, 'rubber');
  const c = sweep(
    m,
    [
      [0.08, 0.19, 0],
      [0.17, 0.21, 0],
      [0.25, 0.19, -0.03],
      [0.27, 0.11, -0.08],
      [0.27, 0.05, -0.1],
    ],
    0.043,
    { seg: 14, ribbed: 0.011 },
  );
  clamp(m, c, 0.04, 0.048);
  clamp(m, c, 0.9, 0.048);
  flange(m, 0.27, 0.035, -0.1, 0.11, 0.11, 'cast');
  chock(m, 0.27, -0.1, 0.13, 0.026, 0.13);
  braid(
    m,
    [
      [0.12, 0.225, 0],
      [0.1, 0.27, 0.05],
      [0, 0.25, 0.12],
      [-0.1, 0.17, 0.125],
    ],
    0.008,
    ['brass', 'brass'],
    8,
  );
}
export function turbo(m, level) {
  if (level === 0) return airbox(m);
  if (level === 1) {
    chock(m, 0, 0.07, 0.2, 0.07, 0.19);
    flange(m, 0.0, 0.079, 0.08, 0.11, 0.09);
    fin(m, 'iron');
    rod(m, [0, 0.085, 0.08], [0, 0.13, 0.09], 0.032, 14);
    turbocharger(m, [0, 0.2, -0.03], 0.085);
    print(m, word('TSUMUJI T2', { fg: '#181820', bg: '#c8c8d0', size: 24 }), [0, 0.035, -0.0255], 0.15, 'front', 0.6);
    return;
  }
  if (level === 2) {
    intercooler(m, [0.02, 0.22, 0.2], 0.5, 0.24, 0.07, { name: 'TSUMUJI' });
    chock(m, -0.08, -0.08, 0.2, 0.07, 0.2);
    flange(m, -0.08, 0.079, -0.06, 0.13, 0.11);
    turbocharger(m, [-0.08, 0.235, -0.18], 0.12);
    // outlet up and over into the near tank, and a second pipe lying ready
    charge(
      m,
      [
        [0.004, 0.39, -0.18],
        [0.04, 0.47, -0.17],
        [0.2, 0.47, -0.08],
        [0.32, 0.4, 0.06],
        [0.31, 0.28, 0.17],
      ],
      0.04,
    );
    charge(
      m,
      [
        [-0.27, 0.3, 0.19],
        [-0.37, 0.27, 0.12],
        [-0.39, 0.12, 0.02],
        [-0.33, 0.05, -0.12],
        [-0.22, 0.045, -0.24],
      ],
      0.04,
    );
    return;
  }
  // twins on a four-into-two manifold, over a deep race core
  intercooler(m, [0, 0.19, 0.21], 0.66, 0.29, 0.14, { tanks: 'polish', name: 'TSUMUJI R' });
  for (const s of [-1, 1]) {
    turbocharger(m, [s * 0.2, 0.3, -0.21], 0.105, { side: s, finish: 'polish' });
    for (const k of [0, 1]) {
      const x = s * (0.035 + k * 0.085);
      sweep(
        m,
        [
          [x, 0.115, 0.015],
          [x, 0.17, -0.02],
          [s * 0.13 + x * 0.25, 0.22, -0.05],
          [s * 0.2, 0.26, -0.052],
        ],
        0.026,
        { seg: 8, n: 10, col: (i, k2, t) => (t < 0.3 ? 'titan' : t < 0.55 ? 'blued' : t < 0.75 ? 'purpled' : 'titan') },
      );
    }
    charge(
      m,
      [
        [s * 0.28, 0.43, -0.21],
        [s * 0.34, 0.5, -0.19],
        [s * 0.42, 0.45, -0.04],
        [s * 0.42, 0.3, 0.12],
        [s * 0.38, 0.22, 0.19],
      ],
      0.034,
      'blue',
    );
  }
  fin(m, 'gold');
  box(m, 0, 0.105, 0.02, 0.36, 0.022, 0.085, 0.008);
  for (let i = 0; i < 5; i++) bolt(m, [-0.165 + i * 0.0825, 0.116, 0.02], 'y', 0.009, 'black');
  chock(m, 0, 0.02, 0.24, 0.092, 0.09);
  // screamer pipe: up between them and out, unsilenced
  fin(m, 'titan');
  sweep(
    m,
    [
      [0, 0.12, 0.0],
      [0, 0.28, -0.06],
      [0, 0.46, -0.04],
      [0, 0.56, 0.04],
      [0, 0.62, 0.02],
    ],
    0.03,
    { seg: 10, n: 16, col: (i, k, t) => (t > 0.88 ? 'blued' : t > 0.76 ? 'purpled' : 'stainless') },
  );
  fin(m, 'blued');
  turn(
    m,
    [0, 0.605, 0.026],
    [-0.25, 0, PI / 2],
    [
      [0.03, 0],
      [0.033, 0.03],
      [0.046, 0.075],
      [0.04, 0.078],
      [0.028, 0.05],
    ],
    16,
    false,
  );
}

// ---------- nitrous ----------
/** A bottle lying along x, its neck at +x, centred on c, with its wrapped label */
function bottle(m, [x, y, z], r, L, finish, name) {
  const a = x - L / 2;
  fin(m, finish);
  turn(
    m,
    [a, y, z],
    'x',
    [
      [0, 0],
      [r * 0.7, 0.004],
      [r * 0.94, r * 0.3],
      [r, r * 0.6],
      [r, L * 0.8],
      [r * 0.92, L * 0.86],
      [r * 0.65, L * 0.93],
      [r * 0.3, L * 0.965],
      [r * 0.3, L],
    ],
    22,
    false,
  );
  // label round the side that faces the room
  const rect = tile('nos ' + name, 256, 96, g => {
    g.fillStyle = '#e8e4ee';
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#d01830';
    g.fillRect(0, 0, 256, 14);
    g.fillRect(0, 82, 256, 14);
    Atlas.text(g, '稲妻', 14, 24, '#14131a', 48);
    Atlas.text(g, name, 126, 26, '#d01830', 24);
    Atlas.text(g, 'NITROUS', 126, 54, '#14131a', 20);
  });
  inked(m, 0.6);
  const n = 10,
    x0 = x - L * 0.3,
    x1 = x + L * 0.22,
    s0 = m.p.length / 3;
  for (let i = 0; i <= n; i++) {
    const t = -1.05 + (i / n) * 2.3, // from below the middle, facing -z, to the top
      c = Math.sin(t),
      q = -Math.cos(t),
      R = r * 1.012;
    // seen from -z, +x is on the left
    m.vert(x1, y + c * R, z + q * R, 0, c, q, ...uvAt(rect, 0, i / n));
    m.vert(x0, y + c * R, z + q * R, 0, c, q, ...uvAt(rect, 1, i / n));
    if (i) {
      const o = s0 + i * 2 - 2;
      m.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
}
/** Brass valve with its hand wheel on the neck of a bottle that ends at x */
function valve(m, [x, y, z], r) {
  fin(m, 'brass');
  turn(
    m,
    [x, y, z],
    'x',
    [
      [r * 0.34, 0],
      [r * 0.34, r * 0.2],
      [r * 0.24, r * 0.26],
      [r * 0.24, r * 0.9],
      [0, r * 0.9],
    ],
    8,
  );
  rod(m, [x + r * 0.55, y, z], [x + r * 0.55, y + r * 0.75, z], r * 0.12, 8);
  fin(m, 'black');
  turn(
    m,
    [x + r * 0.55, y + r * 0.72, z],
    'y',
    [
      [0, 0],
      [r * 0.36, 0],
      [r * 0.4, r * 0.08],
      [r * 0.36, r * 0.2],
      [0, r * 0.2],
    ],
    10,
  );
}
/** A cradle for a bottle of radius r at x: saddle, over-strap with its latch, and foot */
function cradle(m, x, y, z, r, open = false) {
  fin(m, 'black');
  box(m, x, y - r - 0.012, z, 0.04, 0.02, r * 1.7, 0.005);
  box(m, x, (y - r - 0.012) / 2, z, 0.028, Math.max(0.01, y - r - 0.012), r * 0.9, 0.004);
  box(m, x, 0.006, z, 0.065, 0.012, r * 2.4, 0.004);
  for (const s of [-1, 1]) bolt(m, [x, 0.012, z + s * r * 0.95], 'y', 0.008);
  fin(m, 'steel');
  // a flat steel strap: quads along points of the yz plane, seen from both sides
  const flat = pts => {
      for (let i = 1; i < pts.length; i++) {
        const [y0, z0] = pts[i - 1],
          [y1, z1] = pts[i],
          a = [x - 0.011, y0, z0],
          b = [x + 0.011, y0, z0],
          c = [x + 0.011, y1, z1],
          d = [x - 0.011, y1, z1];
        m.quad(a, b, c, d);
        m.quad(b, a, d, c);
      }
    },
    arc = (a0, a1, n = 9) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [y + Math.sin(a) * (r + 0.006), z + Math.cos(a) * (r + 0.006)];
      });
  if (open) {
    // the straps hinged back, waiting for a bottle
    flat(arc(PI * 1.04, PI * 1.96));
    for (const s of [-1, 1]) {
      flat([
        [y - r * 0.12, z + s * (r + 0.006)],
        [y + r * 0.55, z + s * (r + 0.022)],
        [y + r * 0.9, z + s * (r + 0.07)],
      ]);
      bolt(m, [x, y + r * 0.9, z + s * (r + 0.072)], s > 0 ? 'z' : '-z', 0.008);
    }
  } else {
    flat(arc(-0.3, PI + 0.3, 14));
    fin(m, 'chrome');
    box(m, x, y + r + 0.012, z, 0.03, 0.016, 0.03, 0.004);
  }
}
function gauge(m, x, y, z, r) {
  const rect = tile('nosgauge', 96, 96, g => {
    g.fillStyle = '#e8e4ee';
    g.fillRect(0, 0, 96, 96);
    g.translate(48, 48);
    g.strokeStyle = '#14131a';
    g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      const a = PI * 0.75 + (i / 8) * PI * 1.5;
      g.beginPath();
      g.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
      g.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
      g.stroke();
    }
    g.strokeStyle = '#d01830';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(22, -24);
    g.stroke();
    Atlas.text(g, 'psi', -12, 14, '#14131a', 18);
  });
  fin(m, 'chrome');
  turn(
    m,
    [x, y, z],
    [PI / 2, 0, 0],
    [
      [0, -r * 0.5],
      [r * 0.9, -r * 0.5],
      [r, -r * 0.3],
      [r, r * 0.3],
      [r * 0.86, r * 0.38],
      [r * 0.84, r * 0.22],
    ],
    20,
  );
  // the dial, set just inside the rim
  inked(m, 0.3, 0.25);
  const n = 18,
    s = m.p.length / 3,
    Z = z - r * 0.24;
  m.vert(x, y, Z, 0, 0, -1, ...uvAt(rect, 0.5, 0.5));
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU,
      c = Math.cos(a),
      q = Math.sin(a);
    m.vert(x + c * r * 0.85, y + q * r * 0.85, Z, 0, 0, -1, ...uvAt(rect, 0.5 - c * 0.5, 0.5 + q * 0.5));
    if (i) m.i.push(s, s + i + 1, s + i);
  }
  fin(m, 'brass');
  rod(m, [x, y - r * 1.5, z], [x, y - r * 0.9, z], r * 0.22, 8);
}
function solenoid(m, x, y, z, finish) {
  fin(m, finish);
  box(m, x, y, z, 0.048, 0.034, 0.048, 0.006);
  fin(m, 'satin');
  turn(
    m,
    [x, y + 0.017, z],
    'y',
    [
      [0, 0],
      [0.021, 0],
      [0.021, 0.04],
      [0.008, 0.045],
      [0.008, 0.055],
      [0, 0.055],
    ],
    12,
  );
  fin(m, 'brass');
  for (const s of [-1, 1]) rod(m, [x + s * 0.024, y, z], [x + s * 0.042, y, z], 0.01, 6);
  fin(m, 'red');
  sweep(
    m,
    [
      [x, y + 0.072, z],
      [x, y + 0.1, z + 0.01],
      [x + 0.03, y + 0.06, z + 0.06],
      [x + 0.05, 0.02, z + 0.08],
    ],
    0.0035,
    { seg: 5, n: 8 },
  );
}
/** A board of black plywood with rubber feet, that the plumbing is laid out on */
function board(m, w, d, z = 0) {
  fin(m, 'satin');
  box(m, 0, 0.02, z, w, 0.022, d, 0.006);
  fin(m, 'chrome');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bolt(m, [sx * (w / 2 - 0.02), 0.031, z + sz * (d / 2 - 0.02)], 'y', 0.007, 'chrome');
}
export function nitro(m, level) {
  if (level === 0) {
    board(m, 0.56, 0.32);
    const y = 0.12;
    for (const x of [-0.19, -0.02]) cradle(m, x, y, 0.02, 0.07, true);
    // a coil of braided hose, its end trailing
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU * 3.3,
        R = 0.088 - i * 0.0005;
      pts.push([0.16 + Math.cos(a) * R, 0.042 + i * 0.0006, -0.03 + Math.sin(a) * R]);
    }
    pts.push([0.08, 0.05, -0.11], [-0.08, 0.042, -0.13], [-0.22, 0.042, -0.12]);
    braid(m, pts, 0.0105, ['anoBlue', 'anoRed'], 130);
    return;
  }
  if (level === 1) {
    board(m, 0.48, 0.24);
    const r = 0.062,
      L = 0.36,
      y = 0.125;
    for (const x of [-0.09, 0.12]) cradle(m, x, y, 0, r);
    bottle(m, [0.02, y, 0], r, L, 'anoBlue', '2 LB');
    valve(m, [0.02 + L / 2, y, 0], r);
    braid(
      m,
      [
        [0.02 + L / 2 + r * 0.9, y, 0],
        [0.27, 0.11, -0.04],
        [0.2, 0.045, -0.095],
        [-0.1, 0.045, -0.1],
      ],
      0.009,
      ['anoBlue', 'anoRed'],
      30,
    );
    return;
  }
  if (level === 2) {
    board(m, 0.7, 0.32);
    const r = 0.088,
      L = 0.54,
      y = 0.155;
    for (const x of [-0.17, 0.13]) cradle(m, x, y, 0.02, r);
    bottle(m, [-0.03, y, 0.02], r, L, 'anoBlue', '10 LB');
    valve(m, [-0.03 + L / 2, y, 0.02], r);
    gauge(m, -0.03 + L / 2 + r * 0.3, y + r * 1.05, 0.02 - r * 0.2, 0.048);
    braid(
      m,
      [
        [-0.03 + L / 2 + r * 0.9, y, 0.02],
        [0.33, 0.1, -0.04],
        [0.25, 0.048, -0.11],
        [0.03, 0.048, -0.13],
        [-0.18, 0.048, -0.11],
        [-0.27, 0.048, -0.07],
      ],
      0.0125,
      ['anoBlue', 'anoRed'],
      40,
    );
    fin(m, 'anoRed');
    turn(
      m,
      [-0.31, 0.048, -0.07],
      'x',
      [
        [0, 0],
        [0.02, 0],
        [0.024, 0.012],
        [0.02, 0.04],
        [0, 0.04],
      ],
      8,
    );
    return;
  }
  board(m, 0.76, 0.46);
  const r = 0.085,
    L = 0.52;
  for (const [y, z] of [
    [0.15, -0.015],
    [0.27, 0.15],
  ]) {
    for (const x of [-0.17, 0.12]) cradle(m, x, y, z, r);
    bottle(m, [-0.035, y, z], r, L, 'anoBlue', '10 LB');
    valve(m, [-0.035 + L / 2, y, z], r);
    gauge(m, -0.035 + L / 2 + r * 0.3, y + r * 1.05, z - r * 0.2, 0.038);
  }
  solenoid(m, 0.04, 0.052, -0.16, 'anoRed');
  solenoid(m, -0.1, 0.052, -0.16, 'anoBlue');
  braid(
    m,
    [
      [0.3, 0.15, -0.015],
      [0.34, 0.09, -0.1],
      [0.22, 0.055, -0.17],
      [0.08, 0.052, -0.16],
    ],
    0.011,
    ['anoBlue', 'anoBlue'],
    16,
  );
  braid(
    m,
    [
      [0.3, 0.27, 0.15],
      [0.36, 0.17, 0.02],
      [0.3, 0.055, -0.1],
      [0.15, 0.04, -0.2],
      [-0.02, 0.04, -0.21],
      [-0.058, 0.052, -0.16],
    ],
    0.011,
    ['anoRed', 'anoRed'],
    22,
  );
  braid(
    m,
    [
      [-0.14, 0.052, -0.16],
      [-0.22, 0.05, -0.17],
      [-0.3, 0.06, -0.13],
      [-0.32, 0.1, -0.08],
    ],
    0.011,
    ['anoRed', 'brass'],
    10,
  );
  // the purge: a bent stainless tail up past the valves to its nozzle
  fin(m, 'chrome');
  sweep(
    m,
    [
      [-0.32, 0.1, -0.08],
      [-0.33, 0.24, -0.07],
      [-0.33, 0.42, -0.09],
      [-0.35, 0.49, -0.15],
    ],
    0.009,
    { seg: 8, n: 12 },
  );
  fin(m, 'anoRed');
  along(m, [-0.348, 0.485, -0.143], [-0.372, 0.525, -0.19], l =>
    turn(
      m,
      [0, 0, 0],
      'x',
      [
        [0.01, 0],
        [0.018, 0.012],
        [0.018, l * 0.6],
        [0.026, l],
        [0.014, l * 0.92],
      ],
      10,
    ),
  );
  fin(m, 'black');
  box(m, -0.32, 0.066, -0.08, 0.036, 0.07, 0.036, 0.008);
}
