// What the car wears and what it carries: seats and trim for the weight that comes out, and the aero that goes on.
import { TAU, PI, fin, box, pad, patch, span, turn, rod, bolt, sweep, cut, beam, carbon, word, print, inked, uvAt } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t;
/** A straight-line run through [[x, y, ...], ...] rows, v in 0..rows-1 */
const run = (rows, v) => {
  const i = Math.max(0, Math.min(rows.length - 2, Math.floor(v))),
    t = v - i;
  return rows[i].map((q, k) => lerp(q, rows[i + 1][k], t));
};
/** A patch wound both ways, for thin shells */
function sheet(m, f, us, vs, finish, back = finish, thick = 0.012, offset = [0, 0, 1]) {
  const d = typeof offset === 'function' ? offset : () => offset;
  fin(m, finish);
  patch(
    m,
    f,
    us,
    vs,
    d(0, 0).map(v => -v),
    { full: true },
  );
  fin(m, back);
  patch(m, (u, v) => f(u, v).map((q, k) => q + d(u, v)[k] * thick), us, vs, d(0, 0), { full: true });
}

// ---------- seats ----------
/** The spine of a seat from the front of the squab to the top of the back: [z, y, half width, bolster height] */
const BUCKET = [
  [-0.26, 0.2, 0.2, 0.04],
  [-0.22, 0.225, 0.23, 0.08],
  [-0.02, 0.17, 0.24, 0.11],
  [0.13, 0.17, 0.235, 0.14],
  [0.2, 0.27, 0.23, 0.14],
  [0.25, 0.45, 0.205, 0.075],
  [0.3, 0.64, 0.27, 0.13],
  [0.34, 0.76, 0.25, 0.1],
  [0.355, 0.82, 0.14, 0.03],
  [0.37, 0.93, 0.125, 0.015],
  [0.375, 0.96, 0.08, 0.008],
];
/** A one-piece shell seat facing -z */
function bucket(m, x, y0, z0, { shell = 'black', insert = 'red', weave = false } = {}) {
  const N = BUCKET.length,
    // the way the sitter faces at each step of the spine
    face = v => {
      const a = run(BUCKET, Math.max(0, v - 0.5)),
        b = run(BUCKET, Math.min(N - 1, v + 0.5)),
        dz = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dz, dy);
      return [0, dz / l, -dy / l];
    },
    f = (u, v) => {
      const [z, y, w, h] = run(BUCKET, v),
        k = Math.abs(u),
        lift = k < 0.55 ? 0 : h * Math.sin((Math.min(1, (k - 0.55) / 0.4) * PI) / 2),
        n = face(v);
      return [x + u * w, y0 + y + n[1] * lift, z0 + z + n[2] * lift];
    },
    us = [-1, -0.93, -0.8, -0.62, -0.5, -0.3, 0, 0.3, 0.5, 0.62, 0.8, 0.93, 1],
    vs = span(0, N - 1, N - 1),
    out = (u, v) => face(v).map(q => -q);
  // the padded face: fabric down the middle, the bolsters around it
  patch(m, f, us, vs, face(3), {
    full: true,
    shade: (u, v) => fin(m, Math.abs(u) < 0.52 && v > 0.5 && v < N - 2.5 ? insert : 'cloth'),
  });
  // the shell behind
  fin(m, shell);
  const rect = weave ? carbon() : null;
  if (rect) inked(m, 0.85);
  patch(
    m,
    (u, v) => f(u, v).map((q, k) => q + out(u, v)[k] * (0.035 - 0.022 * Math.abs(u) ** 4)),
    us,
    vs,
    out(0, 3),
    rect ? { full: true, uv: (u, v) => uvAt(rect, (u + 1) / 2, v / (N - 1)) } : { full: true },
  );
  // rim joining the two
  const edge = [...vs.map(v => [-1, v]), ...vs.map(v => [1, v]).reverse()],
    pts = edge.map(([u, v]) => f(u, v).map((q, k) => q + out(u, v)[k] * 0.007));
  fin(m, shell);
  sweep(m, pts, 0.016, { seg: 6, n: 56, closed: true });
  return f;
}
/** Black webbing lying along points, its width across x */
function strap(m, pts, w, finish) {
  fin(m, finish);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    m.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]]);
    m.quad([a[0] + w, a[1], a[2]], [a[0] - w, a[1], a[2]], [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]]);
  }
}
/** A four-point harness threaded through the shoulder slots */
function harness(m, f, finish = 'blue') {
  const on = (u, v, up = 0.014) => {
    const p = f(u, v);
    return [p[0], p[1] + up * 0.5, p[2] - up];
  };
  for (const s of [-1, 1]) {
    // the slot, with its bezel
    const slot = on(s * 0.34, 6.6, 0.005);
    fin(m, 'chrome');
    box(m, slot[0], slot[1], slot[2], 0.072, 0.036, 0.008, 0);
    fin(m, 'dark');
    box(m, slot[0], slot[1], slot[2] - 0.0045, 0.056, 0.022, 0.003, 0);
    const chest = on(s * 0.3, 4.6, 0.045);
    strap(
      m,
      [on(s * 0.34, 6.6, 0.014), on(s * 0.34, 6, 0.03), chest, [f(0, 2.6)[0] + s * 0.02, f(0, 2.6)[1] + 0.07, f(0, 2.6)[2] - 0.02]],
      0.024,
      finish,
    );
    strap(m, [on(s * 0.66, 2.4, 0.02), [f(0, 2.6)[0] + s * 0.05, f(0, 2.6)[1] + 0.065, f(0, 2.6)[2] - 0.03]], 0.024, finish);
    // adjuster
    fin(m, 'chrome');
    box(m, chest[0], chest[1] - 0.01, chest[2] - 0.004, 0.058, 0.026, 0.01, 0);
    print(
      m,
      word('NAGI', { fg: '#ffffff', size: 16, pad: 1 }),
      [on(s * 0.32, 5.4, 0.05)[0], on(s * 0.32, 5.4, 0.05)[1], on(s * 0.32, 5.4, 0.05)[2] - 0.002],
      0.044,
      [PI, 0, s * 0.1],
      0.3,
    );
  }
  const c = [f(0, 2.6)[0], f(0, 2.6)[1] + 0.07, f(0, 2.6)[2] - 0.03];
  fin(m, 'chrome');
  turn(
    m,
    c,
    [PI / 2, 0, 0.4],
    [
      [0, 0],
      [0.042, 0],
      [0.042, 0.016],
      [0.028, 0.022],
      [0, 0.022],
    ],
    14,
  );
  fin(m, 'red');
  turn(
    m,
    [c[0], c[1] + 0.009, c[2] - 0.021],
    [PI / 2, 0, 0.4],
    [
      [0, 0],
      [0.018, 0],
      [0.012, 0.006],
      [0, 0.006],
    ],
    10,
  );
}
/** Runners and side brackets under a seat */
function rails(m, x, z, h) {
  for (const s of [-1, 1]) {
    fin(m, 'steel');
    box(m, x + s * 0.19, 0.022, z, 0.035, 0.028, 0.46, 0.006);
    fin(m, 'black');
    box(m, x + s * 0.19, 0.005, z, 0.055, 0.01, 0.5, 0);
    box(m, x + s * 0.205, (h + 0.03) / 2, z + 0.02, 0.012, h - 0.03, 0.26, 0.004);
    for (const d of [-0.07, 0.1]) bolt(m, [x + s * 0.212, h - 0.035, z + d], s > 0 ? 'x' : '-x', 0.012, 'chrome');
  }
}
/** The seat the car was sold with */
function plush(m, x, z) {
  const soft = (finish, p, size, r, rx = 0) => {
    fin(m, finish);
    m.move(p[0] + x, p[1], p[2] + z, 0, rx);
    pad(m, 0, 0, 0, size[0], size[1], size[2], r, 2);
    m.pop();
  };
  soft('velour', [0, 0.16, -0.02], [0.52, 0.14, 0.52], 0.065);
  soft('velour2', [0, 0.235, -0.04], [0.3, 0.05, 0.44], 0.025);
  for (const s of [-1, 1]) soft('velour', [s * 0.205, 0.245, -0.03], [0.1, 0.085, 0.47], 0.042);
  soft('velour', [0, 0.52, 0.27], [0.5, 0.6, 0.13], 0.063, 0.22);
  soft('velour2', [0, 0.5, 0.21], [0.29, 0.48, 0.05], 0.024, 0.22);
  for (const s of [-1, 1]) soft('velour', [s * 0.195, 0.5, 0.23], [0.095, 0.53, 0.09], 0.044, 0.22);
  // stitched channels
  for (const y of [0.4, 0.52, 0.64]) {
    fin(m, 'velour');
    m.move(x, y, z + 0.1825 + (y - 0.5) * 0.224, 0, 0.22);
    box(m, 0, 0, 0, 0.29, 0.009, 0.006, 0);
    m.pop();
  }
  for (const s of [-1, 1]) {
    fin(m, 'chrome');
    rod(m, [x + s * 0.07, 0.8, z + 0.33], [x + s * 0.07, 0.9, z + 0.352], 0.009, 8);
  }
  soft('velour', [0, 0.93, 0.355], [0.3, 0.14, 0.11], 0.05, 0.22);
  // recliner wheel and plastic side trim
  fin(m, 'plastic');
  box(m, x - 0.265, 0.19, z + 0.14, 0.03, 0.11, 0.22, 0.012);
  turn(
    m,
    [x - 0.28, 0.21, z + 0.19],
    [PI, 0, 0],
    [
      [0, 0],
      [0.042, 0],
      [0.042, 0.022],
      [0.03, 0.03],
      [0, 0.03],
    ],
    14,
  );
  rails(m, x, z, 0.1);
}
/** A door card standing on its lower edge and leaning back. bare: trim off, a pull strap for a handle */
function doorCard(m, x, z, ry, bare) {
  m.move(x, 0.02, z, ry, 0.16);
  const outline = [
    [-0.42, 0],
    [0.42, 0],
    [0.42, 0.5],
    [0.3, 0.56],
    [-0.3, 0.52],
    [-0.42, 0.42],
  ];
  if (!bare) {
    fin(m, 'satin');
    cut(m, outline, 0.035, [], 0.01);
    fin(m, 'velour');
    box(m, -0.02, 0.33, -0.022, 0.62, 0.17, 0.014, 0.006);
    fin(m, 'plastic');
    box(m, 0.02, 0.22, -0.048, 0.46, 0.055, 0.06, 0.022);
    box(m, 0.14, 0.25, -0.066, 0.2, 0.03, 0.035, 0.012);
    fin(m, 'chrome');
    box(m, 0.24, 0.43, -0.026, 0.11, 0.028, 0.012, 0.005);
    turn(
      m,
      [-0.19, 0.19, -0.02],
      [PI / 2, 0, 0],
      [
        [0, 0],
        [0.03, 0],
        [0.03, 0.016],
        [0.012, 0.02],
        [0, 0.02],
      ],
      14,
    );
    rod(m, [-0.19, 0.19, -0.035], [-0.25, 0.15, -0.042], 0.008, 6);
    fin(m, 'black');
    turn(
      m,
      [-0.25, 0.15, -0.036],
      [PI / 2, 0, 0],
      [
        [0, 0],
        [0.014, 0],
        [0.014, 0.03],
        [0, 0.034],
      ],
      10,
    );
    // speaker grille
    fin(m, 'black');
    turn(
      m,
      [-0.26, 0.09, -0.0175],
      [PI / 2, 0, 0],
      [
        [0.075, 0],
        [0.07, 0.008],
        [0.06, 0.008],
        [0, 0.004],
      ],
      24,
    );
    fin(m, 'steel');
    for (const r of [0.018, 0.036])
      turn(
        m,
        [-0.26, 0.09, -0.022],
        [PI / 2, 0, 0],
        [
          [r, 0],
          [r + 0.006, 0],
        ],
        18,
      );
  } else {
    // bare painted steel with its big openings, and a webbing strap
    fin(m, 'alloy');
    cut(
      m,
      outline,
      0.012,
      [
        [
          [-0.34, 0.08],
          [-0.08, 0.08],
          [-0.08, 0.3],
          [-0.28, 0.3],
        ],
        [
          [0.02, 0.08],
          [0.34, 0.08],
          [0.34, 0.24],
          [0.02, 0.3],
        ],
        { x: -0.28, y: 0.41, r: 0.035 },
        { x: 0.33, y: 0.4, r: 0.028 },
      ],
      0,
    );
    fin(m, 'satin');
    box(m, 0, 0.475, -0.008, 0.56, 0.022, 0.012, 0);
    for (const bx of [-0.36, -0.12, 0.12, 0.36]) bolt(m, [bx, 0.035, -0.006], '-z', 0.01, 'brass');
    const P = [
      [-0.04, 0.4, -0.01],
      [0.04, 0.37, -0.05],
      [0.17, 0.36, -0.058],
      [0.25, 0.39, -0.01],
    ];
    fin(m, 'red');
    sweep(m, P, 0.007, { seg: 8, n: 14, flat: 3.4 });
    for (const p of [P[0], P[3]]) bolt(m, [p[0], p[1], -0.012], '-z', 0.013, 'chrome');
  }
  m.pop();
}
/** A rolled-up carpet lying on the floor */
function carpet(m, x, z, ry) {
  m.move(x, 0, z, ry);
  m.set('#7a3048', 0, 0.02);
  turn(
    m,
    [-0.29, 0.085, 0],
    'x',
    [
      [0.02, 0.01],
      [0.075, 0],
      [0.085, 0.012],
      [0.085, 0.568],
      [0.075, 0.58],
      [0.02, 0.57],
    ],
    20,
  );
  // the spiral at the end
  const pts = [];
  for (let i = 0; i <= 34; i++) {
    const a = (i / 34) * TAU * 2.4,
      r = 0.016 + (i / 34) * 0.058;
    pts.push([-0.295, 0.085 + Math.sin(a) * r, Math.cos(a) * r]);
  }
  fin(m, 'cream');
  sweep(m, pts, 0.0065, { seg: 5, n: 60 });
  for (const bx of [-0.15, 0.15]) {
    fin(m, 'cloth');
    turn(
      m,
      [bx, 0.085, 0],
      'x',
      [
        [0.086, 0],
        [0.09, 0.004],
        [0.09, 0.028],
        [0.086, 0.032],
      ],
      20,
    );
  }
  m.pop();
}
/** A roll hoop with its diagonal, harness bar and bolted feet */
function hoop(m, z) {
  fin(m, 'white');
  const W = 0.6,
    H = 1.1;
  sweep(
    m,
    [
      [-W, 0.02, z],
      [-W + 0.035, 0.55, z],
      [-W + 0.1, H - 0.1, z],
      [-W + 0.22, H, z],
      [0, H + 0.015, z],
      [W - 0.22, H, z],
      [W - 0.1, H - 0.1, z],
      [W - 0.035, 0.55, z],
      [W, 0.02, z],
    ],
    0.028,
    { seg: 10, n: 40 },
  );
  rod(m, [-W + 0.015, 0.14, z + 0.01], [W - 0.16, H - 0.035, z + 0.01], 0.022, 8);
  rod(m, [-W + 0.035, 0.62, z], [W - 0.035, 0.62, z], 0.022, 8);
  for (const s of [-1, 1]) {
    rod(m, [s * (W - 0.11), H - 0.09, z + 0.02], [s * (W - 0.06), 0.02, z + 0.34], 0.022, 8);
    for (const pz of [z, z + 0.34]) {
      const px = s * (pz === z ? W : W - 0.06);
      fin(m, 'steel');
      box(m, px, 0.008, pz, 0.12, 0.016, 0.1, 0.005);
      for (const a of [-1, 1]) bolt(m, [px + a * 0.042, 0.016, pz - 0.03], 'y', 0.01, 'black');
    }
  }
  // padding where a head might find it
  fin(m, 'black');
  rod(m, [-0.3, H + 0.012, z], [0.3, H + 0.012, z], 0.043, 12);
  print(m, word('KOSHIKAKE', { fg: '#ffd23a', size: 24, pad: 2 }), [0, H + 0.012, z - 0.045], 0.3, 'front', 0.3);
}
/** A thin seat: a tube frame with webbing over it */
function thinSeat(m, x, z) {
  const side = s => [
    [x + s * 0.18, 0.19, z - 0.25],
    [x + s * 0.2, 0.15, z + 0.08],
    [x + s * 0.2, 0.19, z + 0.17],
    [x + s * 0.2, 0.55, z + 0.27],
    [x + s * 0.16, 0.8, z + 0.33],
  ];
  fin(m, 'chrome');
  sweep(m, [...side(-1), [x - 0.08, 0.85, z + 0.34], [x + 0.08, 0.85, z + 0.34], ...side(1).reverse()], 0.015, {
    seg: 8,
    n: 60,
    closed: true,
  });
  const slat = (y, zz, w, h, rx) => {
    fin(m, 'cloth');
    m.move(x, y, zz, 0, rx);
    box(m, 0, 0, 0, w, h, 0.012, 0);
    m.pop();
  };
  for (let i = 0; i < 4; i++) slat(0.185 - i * 0.007, z - 0.2 + i * 0.09, 0.37, 0.072, -PI / 2);
  for (let i = 0; i < 5; i++) slat(0.29 + i * 0.11, z + 0.197 + i * 0.028, 0.39 - (i > 3 ? 0.06 : 0), 0.085, 0.25);
  fin(m, 'red');
  for (const s of [-1, 1]) sweep(m, [side(s)[0], [x + s * 0.2, 0.25, z - 0.06], side(s)[2]], 0.012, { seg: 6 });
  rails(m, x, z, 0.16);
}
/** The carbon bonnet, propped on a tube frame: two humps, vents and pin holes */
function bonnet(m, z) {
  const rect = carbon(),
    f = (u, v) => {
      // u across, v up the panel, which leans back
      const w = lerp(0.66, 0.6, v),
        hump = 0.05 * Math.exp(-(((Math.abs(u) - 0.42) / 0.17) ** 2)) * Math.sin(Math.min(1, v * 1.3) * PI) ** 0.5 + 0.02 * (1 - u * u),
        t = v * 1.05;
      return [u * w, 0.16 + t * 0.93 + hump * 0.34, z + t * 0.36 - hump];
    },
    us = [-1, -0.94, -0.75, -0.58, -0.42, -0.26, -0.1, 0, 0.1, 0.26, 0.42, 0.58, 0.75, 0.94, 1],
    vs = span(0, 1, 8),
    n = [0, 0.36, -0.93];
  inked(m, 0.45);
  patch(m, f, us, vs, n, { full: true, uv: (u, v) => uvAt(rect, (u + 1) / 2, v) });
  fin(m, 'satin');
  patch(
    m,
    (u, v) => f(u, v).map((q, k) => q - n[k] * 0.016),
    us,
    vs,
    n.map(q => -q),
    { full: true },
  );
  fin(m, 'black');
  sweep(
    m,
    [
      ...span(0, 1, 6).map(v => f(-1, v)),
      ...span(-1, 1, 6).map(u => f(u, 1)),
      ...span(1, 0, 6).map(v => f(1, v)),
      ...span(1, -1, 6).map(u => f(u, 0)),
    ].filter((p, i) => i % 7),
    0.012,
    { seg: 6, n: 60, closed: true },
  );
  // louvred vents
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const v = 0.34 + i * 0.075,
        a = f(s * 0.32, v),
        b = f(s * 0.62, v);
      fin(m, 'dark');
      rod(m, [a[0], a[1], a[2] - 0.022], [b[0], b[1], b[2] - 0.022], 0.012, 6);
      fin(m, 'satin');
      rod(m, [a[0], a[1] + 0.02, a[2] - 0.022], [b[0], b[1] + 0.02, b[2] - 0.022], 0.008, 6);
    }
  // bonnet pins
  for (const s of [-1, 1]) {
    const p = f(s * 0.78, 0.9);
    fin(m, 'chrome');
    turn(
      m,
      p,
      [PI / 2, 0, 0],
      [
        [0, 0.02],
        [0.03, 0.022],
        [0.034, 0.008],
        [0.045, 0],
      ],
      16,
    );
    fin(m, 'red');
    rod(m, [p[0] - 0.02, p[1], p[2] - 0.028], [p[0] + 0.02, p[1], p[2] - 0.028], 0.005, 6);
  }
  const p = f(0, 0.86);
  print(m, word('KOSHIKAKE CARBON', { fg: '#e8e4ee', size: 24, pad: 2 }), [p[0], p[1], p[2] - 0.03], 0.55, [PI, 0.36, 0], 0.3, 0.5);
  // the frame it leans on
  for (const s of [-1, 1]) {
    const x = s * 0.5;
    beam(m, [x, 0.02, z - 0.06], [x, 0.02, z + 0.62], 0.035);
    beam(m, [x, 0.02, z + 0.62], [x, 0.8, z + 0.3], 0.03);
    fin(m, 'rubber');
    box(m, x, 0.15, z - 0.008, 0.07, 0.035, 0.05, 0.012);
    beam(m, [x, 0.02, z - 0.008], [x, 0.14, z - 0.008], 0.03);
  }
  beam(m, [-0.5, 0.02, z + 0.62], [0.5, 0.02, z + 0.62], 0.035);
}
export function weight(m, level) {
  if (level === 0) {
    doorCard(m, -0.34, 0.4, 0.28, false);
    plush(m, 0.16, -0.02);
    carpet(m, -0.36, -0.26, 0.5);
    return;
  }
  if (level === 1) {
    rails(m, 0, 0, 0.19);
    harness(m, bucket(m, 0, 0.03, -0.03, { shell: 'black', insert: 'red' }));
    return;
  }
  if (level === 2) {
    hoop(m, 0.26);
    thinSeat(m, 0.23, -0.12);
    doorCard(m, -0.55, -0.1, 0.42, true);
    return;
  }
  bonnet(m, 0.14);
  rails(m, 0.2, -0.3, 0.19);
  harness(m, bucket(m, 0.2, 0.03, -0.33, { weave: true, insert: 'blue' }), 'red');
}

// ---------- aero ----------
/** Plan outline of the nose: u -1..1 from the left end round to the right end; returns [x, z, outward x, outward z] */
function nose(u) {
  const s = Math.sign(u),
    a = Math.abs(u),
    X = 0.56,
    r = 0.2;
  if (a <= 0.62) {
    const x = (u / 0.62) * X,
      k = 0.035 * (x / X) ** 2;
    return [x, k, (0.07 * x) / X / X / 2, -1];
  }
  if (a <= 0.84) {
    const t = ((a - 0.62) / 0.22) * (PI / 2 - 0.06) + 0.06;
    return [s * (X + r * (Math.sin(t) - Math.sin(0.06))), 0.035 + r * (Math.cos(0.06) - Math.cos(t)), s * Math.sin(t), -Math.cos(t)];
  }
  const t = (a - 0.84) / 0.16;
  return [s * (X + r * (1 - Math.sin(0.06)) + t * 0.012), 0.035 + r * Math.cos(0.06) + t * 0.19, s, 0];
}
/** A point on a skin that follows the nose: o out from the outline, y up */
const skin = (u, o, y, at) => {
  const [x, z, nx, nz] = nose(u),
    l = Math.hypot(nx, nz);
  return [at[0] + x + (nx / l) * o, at[1] + y, at[2] + z + (nz / l) * o];
};
const US = [-1, -0.92, -0.84, -0.8, -0.73, -0.66, -0.62, -0.46, -0.3, -0.15, 0, 0.15, 0.3, 0.46, 0.62, 0.66, 0.73, 0.8, 0.84, 0.92, 1];
/** A band of the nose lofted through [[out, y], ...] */
function loft(m, rows, at, us = US, flip = false) {
  patch(m, (u, v) => skin(u, ...run(rows, v), at), us, span(0, rows.length - 1, rows.length - 1), flip ? [0, 0, 1] : [0, 0, -1], {
    full: true,
  });
}
/** The factory bumper with its grille, strip, lamps and plate */
function bumper(m, at, paint) {
  m.set(paint, 0, 0.85);
  loft(
    m,
    [
      [-0.05, 0],
      [-0.005, 0.012],
      [0.012, 0.06],
      [0.008, 0.13],
    ],
    at,
  );
  loft(
    m,
    [
      [0.008, 0.25],
      [0.02, 0.3],
      [-0.005, 0.34],
      [-0.07, 0.362],
      [-0.14, 0.368],
    ],
    at,
  );
  // the mouth between, set back and barred
  fin(m, 'dark');
  loft(
    m,
    [
      [-0.04, 0.13],
      [-0.04, 0.25],
    ],
    at,
  );
  for (const y of [0.162, 0.198]) {
    fin(m, 'satin');
    loft(
      m,
      [
        [-0.04, y],
        [-0.022, y + 0.006],
        [-0.022, y + 0.014],
        [-0.04, y + 0.018],
      ],
      at,
      US.filter(u => Math.abs(u) <= 0.62),
    );
  }
  for (const s of [-1, 1]) {
    // ends of the mouth are closed, with a turn signal in each corner
    const us = US.filter(u => u * s >= 0.62 - 1e-6).sort((a, b) => a - b);
    m.set(paint, 0, 0.85);
    loft(
      m,
      [
        [0.008, 0.13],
        [0.008, 0.25],
      ],
      at,
      us,
    );
    fin(m, 'amber');
    loft(
      m,
      [
        [0.014, 0.16],
        [0.022, 0.175],
        [0.022, 0.215],
        [0.014, 0.23],
      ],
      at,
      [0.66, 0.73, 0.8].map(u => u * s).sort((a, b) => a - b),
    );
  }
  // the inside of the moulding, seen from behind
  fin(m, 'satin');
  loft(
    m,
    [
      [-0.14, 0.368],
      [-0.08, 0.34],
      [-0.06, 0.02],
      [-0.05, 0],
    ],
    at,
    US,
    true,
  );
  // rubber strip
  fin(m, 'rubber');
  loft(
    m,
    [
      [0.016, 0.268],
      [0.036, 0.275],
      [0.036, 0.296],
      [0.018, 0.303],
    ],
    at,
  );
  // mounting brackets behind, and the towing eye
  for (const s of [-1, 1]) {
    fin(m, 'iron');
    box(m, at[0] + s * 0.4, at[1] + 0.09, at[2] + 0.11, 0.06, 0.05, 0.16, 0.008);
    box(m, at[0] + s * 0.4, at[1] + 0.09, at[2] + 0.19, 0.1, 0.11, 0.014, 0.004);
    for (const a of [-1, 1]) bolt(m, [at[0] + s * 0.4 + a * 0.032, at[1] + 0.09 + a * 0.032, at[2] + 0.198], 'z', 0.012);
    for (const a of [0.1, 0.55]) bolt(m, skin(s * a, 0.009, 0.075, at), '-z', 0.01, 'black');
  }
  fin(m, 'red');
  sweep(
    m,
    [
      [0.3, 0.05],
      [0.3, 0.005],
      [0.34, -0.015],
      [0.38, 0.005],
      [0.38, 0.05],
    ].map(([x, y]) => [at[0] + x, at[1] + y, at[2] + 0.005]),
    0.009,
    { seg: 6 },
  );
  // number plate on the chin
  fin(m, 'white');
  box(m, at[0], at[1] + 0.185, at[2] - 0.026, 0.34, 0.11, 0.012, 0.004);
  print(m, word('潮風 88-18', { fg: '#14502c', bg: '#eceae4', size: 32 }), [at[0], at[1] + 0.185, at[2] - 0.033], 0.31, 'front', 0.4);
}
function lip(m, at, deep) {
  fin(m, 'black');
  loft(
    m,
    [
      [-0.05, 0.004],
      [0.02, -0.025],
      [0.06, -0.075],
      [0.075, -0.082],
      [0.07, -0.092],
      [-0.03, deep],
    ],
    at,
  );
  fin(m, 'red');
  loft(
    m,
    [
      [0.062, -0.073],
      [0.08, -0.079],
      [0.077, -0.086],
    ],
    at,
  );
}
/** A trestle with a padded top */
function trestle(m, x, z, h) {
  for (const s of [-1, 1]) {
    beam(m, [x, 0.012, z + s * 0.12], [x, h - 0.03, z + s * 0.03], 0.028, 'yellow');
    fin(m, 'rubber');
    box(m, x, 0.009, z + s * 0.125, 0.06, 0.018, 0.05, 0.005);
  }
  beam(m, [x, h * 0.42, z - 0.08], [x, h * 0.42, z + 0.08], 0.02, 'yellow');
  beam(m, [x, h - 0.03, z - 0.06], [x, h - 0.03, z + 0.06], 0.028, 'yellow');
  fin(m, 'rubber');
  box(m, x, h - 0.008, z, 0.07, 0.016, 0.15, 0.006);
}
/** A side skirt lying along x, its outer face to -z */
function skirt(m, y, z, paint) {
  const P = [
      [0.035, 0.1],
      [-0.005, 0.095],
      [-0.025, 0.055],
      [-0.028, 0.02],
      [-0.06, 0.006],
      [-0.062, -0.006],
      [0.03, 0],
      [0.035, 0.1],
    ],
    xs = [-0.76, -0.73, -0.6, -0.3, 0, 0.3, 0.6, 0.73, 0.76],
    f = (x, v) => {
      const [o, h] = run(P, v),
        k = Math.abs(x) > 0.75 ? 0.6 : 1;
      return [x, y + h * k, z + o * k];
    };
  for (let i = 0; i + 1 < P.length; i++) {
    m.set(i >= 3 && i < 6 ? '#121217' : paint, 0, 0.85);
    const a = P[i],
      b = P[i + 1];
    patch(m, f, xs, [i, i + 1], [0, b[0] - a[0], -(b[1] - a[1])], { full: true });
  }
  // end caps and the vent near the back wheel
  for (const x of [-0.76, 0.76])
    for (let i = 1; i + 1 < P.length - 1; i++) {
      m.set(paint, 0, 0.85);
      const t = [f(x, 0), f(x, i), f(x, i + 1)];
      m.tri(...t);
      m.tri(t[0], t[2], t[1]);
    }
  for (let i = 0; i < 3; i++) {
    fin(m, 'dark');
    box(m, 0.5 + i * 0.055, y + 0.058, z - 0.0275, 0.032, 0.05, 0.005, 0);
  }
  print(m, word('SHIOKAZE', { fg: '#f4f0f8', size: 24, pad: 1 }), [-0.22, y + 0.048, z - 0.03], 0.4, 'front', 0.3, 0.35);
}
/** Flat carbon plate under the nose, on two adjustable stays */
function splitter(m, at) {
  const front = US.map(u => skin(u, 0.19, -0.105, at)),
    back = US.map(u => skin(u, -0.06, -0.105, at)),
    rect = carbon(),
    uv = p => uvAt(rect, (p[0] - at[0] + 1) / 2, (p[2] - at[2] + 0.3) / 0.9);
  for (const [dy, shine] of [
    [0.012, 0.9],
    [-0.012, 0.4],
  ]) {
    inked(m, shine);
    for (let i = 0; i + 1 < US.length; i++) {
      const q = [front[i], front[i + 1], back[i + 1], back[i]].map(p => [p[0], p[1] + dy, p[2]]);
      const s = m.p.length / 3;
      q.forEach(p => m.vert(...p, 0, Math.sign(dy), 0, ...uv(p)));
      dy > 0 ? m.i.push(s, s + 2, s + 1, s, s + 3, s + 2) : m.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  fin(m, 'red');
  loft(
    m,
    [
      [0.19, -0.117],
      [0.194, -0.105],
      [0.19, -0.093],
    ],
    at,
  );
  for (const u of [-0.45, 0.45]) {
    const a = skin(u, 0.15, -0.093, at),
      b = skin(u, 0.015, 0.075, at);
    fin(m, 'chrome');
    rod(m, a, b, 0.008, 8);
    for (const p of [a, b]) {
      fin(m, 'anoRed');
      turn(
        m,
        [p[0], p[1] - 0.012, p[2]],
        'y',
        [
          [0, 0],
          [0.018, 0],
          [0.018, 0.024],
          [0, 0.024],
        ],
        8,
      );
    }
  }
}
/** Two little wings on each corner */
function canards(m, at) {
  const rect = carbon();
  for (const s of [-1, 1])
    [0.085, 0.2].forEach((y, k) => {
      const us = [0.66, 0.73, 0.8, 0.84, 0.92].map(u => u * s).sort((a, b) => a - b),
        out = u => 0.015 + (0.11 - k * 0.025) * Math.sin(Math.min(1, (Math.abs(u) - 0.66) / 0.2) * (PI / 2)),
        f = (u, v) => skin(u, lerp(0, out(u), v), y + (Math.abs(u) - 0.66) * 0.3 + v * 0.02, at);
      inked(m, 0.85);
      patch(m, f, us, [0, 1], [0, 1, 0], { full: true, uv: (u, v) => uvAt(rect, Math.abs(u), v * 0.4) });
      patch(m, (u, v) => f(u, v).map((q, i) => q - (i === 1 ? 0.008 : 0)), us, [0, 1], [0, -1, 0], {
        full: true,
        uv: (u, v) => uvAt(rect, Math.abs(u), v * 0.4),
      });
      fin(m, 'red');
      sweep(
        m,
        us.map(u => f(u, 1).map((q, i) => q - (i === 1 ? 0.004 : 0))),
        0.007,
        { seg: 5, n: 10 },
      );
    });
}
/** The rear diffuser: a ramp with strakes, set down on the floor */
function diffuser(m, z) {
  const rect = carbon(),
    y = x => 0.075 + 0.02 * (1 - (x / 0.55) ** 2),
    f = (x, v) => [x * (1 - v * 0.08), lerp(0.02, y(x) + 0.09, v * v), z + lerp(-0.14, 0.16, v)],
    xs = [-0.55, -0.4, -0.2, 0, 0.2, 0.4, 0.55],
    vs = span(0, 1, 5);
  inked(m, 0.9);
  patch(m, f, xs, vs, [0, 1, -0.5], { full: true, uv: (x, v) => uvAt(rect, x + 0.55, v * 0.4) });
  fin(m, 'satin');
  patch(m, (x, v) => f(x, v).map((q, i) => q - (i === 1 ? 0.014 : 0)), xs, vs, [0, -1, 0.5], { full: true });
  for (const x of [-0.55, -0.33, -0.11, 0.11, 0.33, 0.55]) {
    fin(m, 'black');
    m.move(x, 0, z, -PI / 2);
    cut(
      m,
      [
        [-0.16, 0.012],
        [-0.04, 0.02],
        [0.06, 0.055],
        [0.175, 0.165],
        [0.185, 0.222],
        [0.11, 0.19],
        [-0.02, 0.085],
        [-0.16, 0.048],
      ],
      0.012,
      [],
      0.003,
    );
    m.pop();
    bolt(m, [x, lerp(0.02, y(x) + 0.09, 0.8) + 0.02, z + 0.08], 'y', 0.008, 'chrome');
  }
  fin(m, 'red');
  rod(m, f(-0.55, 1), f(0, 1), 0.008, 6);
  rod(m, f(0, 1), f(0.55, 1), 0.008, 6);
}
const PAINT = '#8e96ac';
export function aero(m, level) {
  if (level === 0) {
    const at = [0, 0.14, 0];
    for (const x of [-0.45, 0.45]) trestle(m, x, 0.06, 0.14);
    return bumper(m, at, PAINT);
  }
  if (level === 1) {
    const at = [0, 0.23, 0];
    for (const x of [-0.45, 0.45]) trestle(m, x, 0.07, 0.23);
    bumper(m, at, PAINT);
    return lip(m, at, -0.075);
  }
  if (level === 2) {
    const at = [0, 0.45, 0.12];
    for (const x of [-0.45, 0.45]) trestle(m, x, 0.19, 0.45);
    bumper(m, at, PAINT);
    lip(m, at, -0.075);
    for (const x of [-0.52, 0.52]) trestle(m, x, -0.3, 0.13);
    return skirt(m, 0.13, -0.3, PAINT);
  }
  const at = [0, 0.46, 0.14];
  for (const x of [-0.45, 0.45]) trestle(m, x, 0.21, 0.357);
  bumper(m, at, PAINT);
  lip(m, at, -0.09);
  splitter(m, at);
  canards(m, at);
  diffuser(m, -0.38);
}
