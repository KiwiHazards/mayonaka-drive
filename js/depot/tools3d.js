// The tools of a night patrol as things you could pick up, for the stand in the police garage (js/depot.js): the five of the police, the three that were taken off
// racers, and the radio of the upgrades. Made like the parts of js/parts3d.js: metres, true to size, the best side to -z.
import { THREE, Mesher } from '../kit.js';
import {
  PI,
  TAU,
  fin,
  material,
  tile,
  word,
  print,
  box,
  turn,
  rod,
  bolt,
  bolts,
  circle,
  sweep,
  coil,
  cut,
  pad,
  Atlas,
} from '../parts3d/kit.js';

const RED = [1, 0.035, 0.03],
  AMBER = [1, 0.42, 0.03],
  GREEN = [0.12, 1, 0.42],
  BLUE = [0.2, 0.62, 1];
const lamp = (m, c, k = 3, mode = 0, seed = 0) => m.set(c, k, 0.6, mode, seed);
/** A label plate: Japanese over English */
const label = (jp, en, bg = '#16171d', fg = '#f1e6c8', size = 30) =>
  tile(
    `l ${jp} ${en} ${bg} ${fg} ${size}`,
    Math.max(Atlas.measure(jp, size), Atlas.measure(en, size * 0.5)) + 16,
    size * 1.7 + 12,
    (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fg;
      g.fillRect(0, 0, w, 2);
      g.fillRect(0, h - 2, w, 2);
      Atlas.text(g, jp, (w - Atlas.measure(jp, size)) / 2, 5, fg, size);
      Atlas.text(g, en, (w - Atlas.measure(en, Math.round(size * 0.5))) / 2, size + 9, fg, Math.round(size * 0.5));
    },
  );
/** Red and white, slanting */
const chevrons = () =>
  tile('chevrons', 512, 64, (g, w, h) => {
    g.fillStyle = '#eceae2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4141e';
    for (let x = -64; x < w; x += 96) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 48, h);
      g.lineTo(x + 96, 0);
      g.lineTo(x + 48, 0);
      g.fill();
    }
  });
/** A round meter: arc, marks, needle */
const meter = (key, value, unit, bg = '#efe9d6') =>
  tile('meter' + key, 128, 128, (g, w) => {
    g.fillStyle = '#0c0c10';
    g.fillRect(0, 0, w, w);
    g.fillStyle = bg;
    g.beginPath();
    g.arc(64, 64, 60, 0, TAU);
    g.fill();
    const at = (t, r) => [64 + Math.cos(PI * 0.8 + t * PI * 1.4) * r, 64 + Math.sin(PI * 0.8 + t * PI * 1.4) * r];
    for (let i = 0; i <= 20; i++) {
      g.strokeStyle = i > 15 ? '#c4141e' : '#20222c';
      g.lineWidth = i % 5 ? 2 : 4;
      g.beginPath();
      g.moveTo(...at(i / 20, 54));
      g.lineTo(...at(i / 20, i % 5 ? 46 : 40));
      g.stroke();
    }
    Atlas.text(g, unit, 64 - Atlas.measure(unit, 18) / 2, 84, '#20222c', 18);
    g.strokeStyle = '#c4141e';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(...at(value, 48));
    g.stroke();
    g.fillStyle = '#20222c';
    g.beginPath();
    g.arc(64, 64, 8, 0, TAU);
    g.fill();
  });
/** The green picture of a receiver: rings, streets, a dot */
const radar = () =>
  tile('radar', 200, 150, (g, w, h) => {
    g.fillStyle = '#03170e';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#0d6a40';
    g.lineWidth = 2;
    for (const r of [22, 46, 70, 96]) {
      g.beginPath();
      g.arc(100, 75, r, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#1a9a5e';
    g.lineWidth = 4;
    for (const p of [
      [0, 52, 88, 60, 130, 40, 200, 46],
      [52, 0, 60, 70, 44, 150, 40, 150],
      [0, 116, 100, 104, 150, 118, 200, 104],
      [140, 0, 134, 44, 150, 118, 156, 150],
    ]) {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < 8; i += 2) g.lineTo(p[i], p[i + 1]);
      g.stroke();
    }
    g.fillStyle = '#eafff2';
    g.fillRect(132, 58, 12, 12);
    g.fillStyle = '#4affa0';
    g.fillRect(60, 104, 8, 8);
    Atlas.text(g, '35.67N', 6, 4, '#4affa0', 16);
    Atlas.text(g, '312m', 150, 128, '#eafff2', 16);
  });
/** A hard case, open, its lid leaning back: outer size, lining */
function flightCase(m, x, z, w, d, h, plate, lining = '#1b1c24') {
  const t = 0.014;
  fin(m, 'black');
  box(m, x, t / 2, z, w, t, d, 0.004);
  for (const s of [-1, 1]) {
    box(m, x + s * (w / 2 - t / 2), h / 2, z, t, h, d, 0.004);
    box(m, x, h / 2, z + s * (d / 2 - t / 2), w, h, t, 0.004);
  }
  m.set(lining, 0, 0.04);
  box(m, x, h * 0.42, z, w - t * 2, h * 0.7, d - t * 2, 0.002);
  // the lid, hinged at the back
  m.move(x, h, z + d / 2, 0, -0.32);
  fin(m, 'black');
  box(m, 0, d / 2, 0.02, w, d, 0.05, 0.008);
  m.set(lining, 0, 0.04);
  box(m, 0, d / 2, -0.008, w - 0.05, d - 0.05, 0.012, 0.002);
  if (plate) print(m, plate, [0, d / 2, -0.0155], Math.min(w * 0.6, 0.34), 'front', 0.2, 0.25);
  m.pop();
  // aluminium edges, corners and catches
  fin(m, 'steel');
  for (const s of [-1, 1]) {
    rod(m, [x + (s * w) / 2, 0.01, z - d / 2], [x + (s * w) / 2, h, z - d / 2], 0.009, 8);
    rod(m, [x + (s * w) / 2, 0.01, z + d / 2], [x + (s * w) / 2, h, z + d / 2], 0.009, 8);
    rod(m, [x + (s * w) / 2, h, z - d / 2], [x + (s * w) / 2, h, z + d / 2], 0.007, 8);
  }
  rod(m, [x - w / 2, h, z - d / 2], [x + w / 2, h, z - d / 2], 0.007, 8);
  for (const s of [-1, 1]) {
    fin(m, 'chrome');
    box(m, x + s * w * 0.28, h * 0.72, z - d / 2 - 0.007, 0.045, 0.05, 0.012, 0.003);
  }
  fin(m, 'rubber');
  sweep(
    m,
    [
      [x - 0.07, h * 0.5, z - d / 2 - 0.004],
      [x - 0.06, h * 0.42, z - d / 2 - 0.035],
      [x + 0.06, h * 0.42, z - d / 2 - 0.035],
      [x + 0.07, h * 0.5, z - d / 2 - 0.004],
    ],
    0.01,
    { seg: 6 },
  );
}
/** A row of cooling slots in a face that looks to -z */
const slots = (m, x, y, z, w, n, step) => {
  fin(m, 'dark');
  for (let i = 0; i < n; i++) box(m, x, y - i * step, z, w, step * 0.45, 0.004, 0);
};
const knob = (m, x, y, z, r, finish = 'black') => {
  fin(m, finish);
  turn(
    m,
    [x, y, z],
    'z',
    [
      [0, -r * 0.9],
      [r * 0.86, -r * 0.9],
      [r, -r * 0.7],
      [r, 0],
    ].map(([a, b]) => [a, -b]),
    16,
  );
  fin(m, 'white');
  box(m, x, y + r * 0.55, z - r * 0.92, r * 0.14, r * 0.6, 0.003, 0);
};

// ---------- the five ----------
function spikes(m) {
  flightCase(m, 0, 0.24, 0.96, 0.32, 0.17, label('スパイク', 'SPIKE STRIP', '#1b1c24', '#ffd24a'));
  // the strip itself: a lattice of flat steel that shoots out sideways, seven crosses long
  const n = 7,
    step = 0.172,
    z = -0.17,
    half = 0.135,
    x0 = (-n * step) / 2,
    J = [];
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const a = [x0 + i * step, 0.024 + (s > 0 ? 0.009 : 0), z - s * half],
        b = [x0 + (i + 1) * step, 0.024 + (s > 0 ? 0.009 : 0), z + s * half];
      fin(m, s > 0 ? 'steel' : 'castDark');
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        L = Math.hypot(dx, dz);
      m.move((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, -Math.atan2(dz, dx));
      box(m, 0, 0, 0, L + 0.03, 0.007, 0.026, 0.002);
      m.pop();
      J.push([(a[0] + b[0]) / 2, z]);
      J.push([a[0], a[2]], [b[0], b[2]]);
      // spikes along each blade, hollow so that a tyre goes down slowly
      for (const t of [0.24, 0.42, 0.58, 0.76]) {
        const x = a[0] + dx * t,
          q = a[2] + dz * t;
        fin(m, 'anoRed');
        m.cyl(x, a[1] + 0.003, q, 0.0085, 0.0085, 0.007, 8);
        fin(m, 'chrome');
        m.cyl(x, a[1] + 0.01, q, 0.0062, 0.0008, 0.05, 8);
      }
    }
  const seen = new Set();
  for (const [x, q] of J) {
    const k = `${x.toFixed(2)} ${q.toFixed(2)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    fin(m, 'dark');
    m.cyl(x, 0.006, q, 0.011, 0.011, 0.036, 10);
    bolt(m, [x, 0.041, q], 'y', 0.0085, 'brass');
  }
  // feet of rubber, the grip and its cord
  for (const s of [-1, 1]) {
    fin(m, 'yellow');
    box(m, s * (-x0 + 0.045), 0.032, z, 0.05, 0.05, half * 2 + 0.05, 0.012);
    fin(m, 'dark');
    for (let i = -3; i <= 3; i += 2) box(m, s * (-x0 + 0.045), 0.0585, z + i * 0.036, 0.051, 0.003, 0.02, 0);
  }
  m.set('#e0552a', 0.05, 0.1);
  sweep(
    m,
    [
      [-x0 + 0.07, 0.03, z],
      [-x0 + 0.13, 0.012, z + 0.06],
      [-x0 + 0.06, 0.01, z + 0.2],
      [-x0 - 0.04, 0.012, z + 0.17],
      [-x0 - 0.02, 0.02, z + 0.24],
    ],
    0.006,
    { seg: 6 },
  );
}
function block(m) {
  // the barrier: two boards on folding feet, two lamps that flash on top
  for (const s of [-1, 1]) {
    fin(m, 'yellow');
    rod(m, [s * 0.47, 0.03, -0.2], [s * 0.44, 0.74, -0.012], 0.014, 10);
    rod(m, [s * 0.47, 0.03, 0.2], [s * 0.44, 0.74, 0.012], 0.014, 10);
    rod(m, [s * 0.46, 0.22, -0.15], [s * 0.46, 0.22, 0.15], 0.009, 8);
    fin(m, 'rubber');
    for (const q of [-1, 1]) box(m, s * 0.472, 0.02, q * 0.205, 0.05, 0.04, 0.06, 0.01);
    fin(m, 'black');
    box(m, s * 0.3, 0.84, 0, 0.09, 0.07, 0.07, 0.01);
    lamp(m, AMBER, 5, 4, s > 0 ? 0.5 : 0);
    turn(
      m,
      [s * 0.3, 0.945, 0],
      'z',
      [
        [0, -0.034],
        [0.05, -0.026],
        [0.062, -0.008],
        [0.062, 0.008],
        [0.05, 0.026],
        [0, 0.034],
      ],
      22,
      false,
    );
    fin(m, 'black');
    turn(
      m,
      [s * 0.3, 0.945, 0],
      'z',
      [
        [0.063, -0.014],
        [0.072, -0.014],
        [0.072, 0.014],
        [0.063, 0.014],
      ],
      22,
    );
  }
  for (const y of [0.7, 0.44]) {
    m.set('#e8e6de', 0.02, 0.4);
    box(m, 0, y, 0, 1.12, 0.15, 0.024, 0.004);
    for (const f of ['front', 'back']) print(m, chevrons(), [0, y, f === 'front' ? -0.0135 : 0.0135], 1.1, f, 0.5, 0.14);
    for (const s of [-1, 1]) bolts(m, [[s * 0.44, y, -0.016]], '-z', 0.012, 'steel');
  }
  // the sign of every Japanese stop: a red triangle on its point
  const tri = [
    [-0.27, 1.42],
    [0.27, 1.42],
    [0, 0.96],
  ];
  fin(m, 'steel');
  rod(m, [0, 0.72, 0.02], [0, 1.3, 0.02], 0.014, 10);
  m.set('#eceae2', 0.05, 0.5);
  cut(m, tri, 0.012, [], 0.002);
  m.set('#c4141e', 0.14, 0.6);
  m.move(0, 0, -0.009);
  cut(
    m,
    tri.map(([x, y]) => [x * 0.92, 1.268 + (y - 1.268) * 0.92]),
    0.006,
    [],
    0.001,
  );
  m.pop();
  print(m, word('止まれ', { fg: '#ffffff', bg: '#c4141e', size: 60, pad: 4 }), [0, 1.33, -0.0145], 0.27, 'front', 0.4, 0.5);
  // two cones and a torch
  for (const [x, z] of [
    [-0.66, -0.18],
    [0.68, -0.1],
  ]) {
    fin(m, 'rubber');
    box(m, x, 0.012, z, 0.26, 0.024, 0.26, 0.006);
    m.set('#e8551c', 0.05, 0.5);
    turn(
      m,
      [x, 0.024, z],
      'y',
      [
        [0.1, 0],
        [0.022, 0.44],
        [0, 0.44],
      ].map(([r, a]) => [r, a]),
      20,
    );
    m.set('#f4f1e6', 0.16, 0.5);
    turn(
      m,
      [x, 0.024, z],
      'y',
      [
        [0.078, 0.135],
        [0.058, 0.25],
      ],
      20,
    );
    turn(
      m,
      [x, 0.024, z],
      'y',
      [
        [0.049, 0.3],
        [0.036, 0.375],
      ],
      20,
    );
  }
}
function light(m) {
  // the helicopter's lamp in its yoke, lifted out of its mount
  fin(m, 'castDark');
  turn(
    m,
    [0, 0, 0],
    'y',
    [
      [0, 0],
      [0.19, 0],
      [0.19, 0.022],
      [0.15, 0.034],
      [0.085, 0.038],
      [0.085, 0.09],
      [0, 0.09],
    ],
    30,
  );
  bolts(m, circle([0, 0.028, 0], 'y', 0.17, 8), 'y', 0.011, 'steel');
  fin(m, 'steel');
  turn(
    m,
    [0, 0.09, 0],
    'y',
    [
      [0.062, 0],
      [0.062, 0.035],
      [0, 0.035],
    ],
    24,
  );
  for (const s of [-1, 1]) {
    fin(m, 'satin');
    box(m, s * 0.17, 0.145, 0, 0.34, 0.042, 0.075, 0.01);
    box(m, s * 0.335, 0.3, 0, 0.032, 0.34, 0.07, 0.008);
    fin(m, 'gold');
    turn(
      m,
      [s * 0.325, 0.44, 0],
      s > 0 ? 'x' : [PI, 0, 0],
      [
        [0.05, -0.02],
        [0.05, 0.03],
        [0.03, 0.04],
        [0, 0.04],
      ],
      20,
    );
  }
  // the drum, looking a little down
  m.move(0, 0.44, 0, 0, -0.1);
  fin(m, 'black');
  turn(
    m,
    [0, 0, 0],
    'z',
    [
      [0, -0.27],
      [0.1, -0.26],
      [0.2, -0.17],
      [0.245, -0.06],
      [0.262, 0.02],
      [0.262, 0.2],
      [0.285, 0.215],
      [0.285, 0.265],
      [0.262, 0.275],
      [0.25, 0.262],
    ].map(([r, a]) => [r, a]),
    40,
  );
  fin(m, 'castDark');
  for (let i = 0; i < 7; i++)
    turn(
      m,
      [0, 0, 0],
      'z',
      [
        [0.24, -0.14 + i * 0.027],
        [0.278 - (6 - i) * 0.012, -0.14 + i * 0.027],
        [0.278 - (6 - i) * 0.012, -0.13 + i * 0.027],
        [0.24, -0.13 + i * 0.027],
      ],
      40,
    );
  // reflector, burner and glass
  fin(m, 'chrome');
  turn(
    m,
    [0, 0, 0],
    'z',
    [
      [0.25, 0.262],
      [0.22, 0.15],
      [0.12, 0.05],
      [0, 0.03],
    ],
    36,
    false,
  );
  lamp(m, [1, 0.93, 0.78], 0.5);
  turn(
    m,
    [0, 0, 0],
    'z',
    [
      [0.205, 0.14],
      [0.11, 0.058],
      [0, 0.04],
    ],
    30,
    false,
  );
  lamp(m, [1, 0.96, 0.86], 5);
  turn(
    m,
    [0, 0, 0],
    'z',
    [
      [0.03, 0.05],
      [0.03, 0.17],
      [0.016, 0.19],
      [0, 0.19],
    ],
    18,
  );
  fin(m, 'steel');
  for (let i = 0; i < 5; i++) box(m, 0, -0.2 + i * 0.1, -0.272, Math.sqrt(0.0625 - (-0.2 + i * 0.1) ** 2) * 2, 0.006, 0.006, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    bolt(m, [Math.cos(a) * 0.275, Math.sin(a) * 0.275, -0.266], '-z', 0.009, 'chrome');
  }
  print(m, label('投光器', '30 000 000 cd', '#c9a21c', '#15151a'), [0.273, 0.02, 0.0], 0.15, 'right', 0.4);
  print(m, label('投光器', '30 000 000 cd', '#c9a21c', '#15151a'), [-0.273, 0.02, 0.0], 0.15, 'left', 0.4);
  m.pop();
  fin(m, 'rubber');
  sweep(
    m,
    [
      [0.02, 0.44, 0.27],
      [0.06, 0.36, 0.36],
      [0.12, 0.12, 0.33],
      [0.16, 0.03, 0.22],
      [0.3, 0.014, 0.16],
      [0.36, 0.014, -0.06],
      [0.28, 0.014, -0.2],
    ],
    0.014,
    { seg: 8, ribbed: 0.014 },
  );
  fin(m, 'chrome');
  rod(m, [0.28, 0.014, -0.2], [0.245, 0.014, -0.245], 0.019, 12);
}
// drums look along +z in `turn`; this one must look at the customer
function lampTool(m) {
  m.move(0, 0, 0, PI);
  light(m);
  m.pop();
}
function lock(m) {
  // the box behind the grille: a dish of copper rings that puts an engine to sleep
  fin(m, 'satin');
  box(m, 0, 0.17, 0.1, 0.56, 0.3, 0.3, 0.014);
  fin(m, 'black');
  box(m, 0, 0.17, -0.055, 0.52, 0.262, 0.016, 0.006);
  for (const s of [-1, 1]) {
    fin(m, 'rubber');
    box(m, s * 0.24, 0.011, 0.0, 0.05, 0.022, 0.05, 0.006);
    box(m, s * 0.24, 0.011, 0.2, 0.05, 0.022, 0.05, 0.006);
    fin(m, 'steel');
    sweep(
      m,
      [
        [s * 0.285, 0.1, 0.02],
        [s * 0.335, 0.12, 0.02],
        [s * 0.335, 0.24, 0.02],
        [s * 0.285, 0.26, 0.02],
      ],
      0.01,
      { seg: 8 },
    );
  }
  // the dish on its neck
  m.move(-0.1, 0.45, -0.06, 0.18);
  fin(m, 'castDark');
  rod(m, [0, -0.16, 0.12], [0, -0.02, 0.09], 0.028, 14);
  fin(m, 'black');
  const dish = [
    [0, 0.09],
    [0.07, 0.086],
    [0.15, 0.05],
    [0.215, -0.02],
    [0.225, -0.032],
  ];
  turn(m, [0, 0, 0], 'z', dish.map(([r, z]) => [r, z + 0.004]).reverse(), 40, false);
  fin(m, 'blued');
  turn(
    m,
    [0, 0, 0],
    'z',
    [
      [0, 0.082],
      [0.07, 0.076],
      [0.148, 0.04],
      [0.214, -0.03],
    ],
    40,
    false,
  );
  for (let i = 0; i < 6; i++) {
    const r = 0.055 + i * 0.027,
      z = -(0.02 - (r / 0.215) ** 2 * 0.075 + 0.03) + 0.095 - i * 0.004;
    fin(m, i % 2 ? 'brass' : 'gold');
    m.geo(new THREE.TorusGeometry(r, 0.0062, 8, 44), new THREE.Matrix4().makeTranslation(0, 0, z - 0.062 - i * 0.006));
  }
  fin(m, 'chrome');
  rod(m, [0, 0, 0.06], [0, 0, -0.13], 0.012, 12);
  lamp(m, BLUE, 7, 4);
  turn(
    m,
    [0, 0, -0.135],
    'z',
    [
      [0, -0.026],
      [0.02, -0.018],
      [0.027, 0],
      [0.02, 0.018],
      [0, 0.026],
    ],
    18,
    false,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    fin(m, 'steel');
    rod(m, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.012], [Math.cos(a) * 0.02, Math.sin(a) * 0.02, -0.12], 0.005, 8);
  }
  m.pop();
  // front: meter, switch under its cover, lamps
  print(m, meter('lock', 0.62, 'kV'), [0.15, 0.225, -0.066], 0.13, 'front', 0.6, 0.22);
  fin(m, 'chrome');
  m.geo(new THREE.TorusGeometry(0.068, 0.006, 8, 30), new THREE.Matrix4().makeTranslation(0.15, 0.225, -0.066));
  print(m, label('機関停止装置', 'ENGINE LOCK'), [-0.12, 0.235, -0.0645], 0.24, 'front', 0.3, 0.3);
  slots(m, -0.15, 0.175, -0.063, 0.18, 5, 0.014);
  fin(m, 'red');
  box(m, 0.02, 0.085, -0.075, 0.05, 0.062, 0.026, 0.006);
  for (const [i, c] of [GREEN, AMBER, RED].entries()) {
    lamp(m, c, i === 2 ? 5 : 2.4, i === 2 ? 4 : 0);
    m.cyl(0.1 + i * 0.045, 0.092, -0.066, 0.009, 0.009, 0.01, 10);
  }
  knob(m, -0.2, 0.082, -0.063, 0.022);
  knob(m, -0.13, 0.082, -0.063, 0.022);
  fin(m, 'red');
  sweep(
    m,
    [
      [0.2, 0.3, 0.16],
      [0.22, 0.42, 0.14],
      [0.1, 0.5, 0.1],
      [-0.04, 0.46, 0.02],
    ],
    0.011,
    { seg: 8 },
  );
  fin(m, 'gold');
  coil(m, [0.12, 0.32, 0.12], [0.12, 0.42, 0.12], 0.036, 0.006, 6, 'brass');
}
function tracker(m) {
  // the puck, in front: a magnet, a lamp and an aerial
  m.move(-0.2, 0, -0.16);
  fin(m, 'steel');
  turn(
    m,
    [0, 0, 0],
    'y',
    [
      [0, 0],
      [0.1, 0],
      [0.106, 0.012],
      [0.1, 0.022],
    ],
    36,
  );
  fin(m, 'black');
  turn(
    m,
    [0, 0.022, 0],
    'y',
    [
      [0.096, 0],
      [0.096, 0.026],
      [0.078, 0.046],
      [0.03, 0.052],
      [0, 0.052],
    ],
    36,
    false,
  );
  lamp(m, RED, 7, 4);
  turn(
    m,
    [0, 0.072, 0],
    'y',
    [
      [0.022, 0],
      [0.018, 0.012],
      [0, 0.018],
    ],
    18,
    false,
  );
  lamp(m, RED, 1.6);
  m.geo(new THREE.TorusGeometry(0.0965, 0.0035, 8, 44), new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 0.036, 0));
  bolts(m, circle([0, 0.062, 0], 'y', 0.062, 4, 0.78), 'y', 0.006, 'chrome');
  fin(m, 'rubber');
  rod(m, [0.066, 0.05, 0.03], [0.082, 0.2, 0.04], 0.005, 8);
  m.pop();
  // the receiver: a case with a green picture
  fin(m, 'satin');
  box(m, 0.1, 0.17, 0.12, 0.46, 0.34, 0.26, 0.018);
  fin(m, 'castDark');
  box(m, 0.1, 0.17, -0.014, 0.42, 0.3, 0.014, 0.006);
  fin(m, 'dark');
  box(m, 0.06, 0.2, -0.024, 0.27, 0.21, 0.016, 0.012);
  print(m, radar(), [0.06, 0.2, -0.0335], 0.236, 'front', 0.9, 1.1);
  for (let i = 0; i < 3; i++) knob(m, 0.258, 0.27 - i * 0.056, -0.022, 0.019);
  for (let i = 0; i < 4; i++) {
    lamp(m, i < 3 ? GREEN : AMBER, i < 3 ? 2.6 : 3.4, i < 3 ? 0 : 4);
    box(m, 0.243 + (i % 2) * 0.03, 0.12 - (i >> 1) * 0.026, -0.0225, 0.018, 0.01, 0.006, 0);
  }
  for (let i = 0; i < 6; i++) {
    fin(m, i === 5 ? 'red' : 'white');
    box(m, -0.055 + i * 0.045, 0.062, -0.025, 0.034, 0.022, 0.012, 0.003);
  }
  print(m, label('追跡受信機', 'TRACKER', '#55525a'), [0.33, 0.2, 0.12], 0.17, 'right', 0.3, 0.1);
  fin(m, 'rubber');
  sweep(
    m,
    [
      [-0.04, 0.34, 0.12],
      [-0.03, 0.4, 0.12],
      [0.23, 0.4, 0.12],
      [0.24, 0.34, 0.12],
    ],
    0.013,
    { seg: 8 },
  );
  fin(m, 'chrome');
  rod(m, [0.28, 0.34, 0.2], [0.36, 0.66, 0.24], 0.0045, 8);
  rod(m, [0.28, 0.34, 0.2], [0.315, 0.48, 0.2175], 0.007, 8);
  turn(
    m,
    [0.36, 0.66, 0.24],
    'y',
    [
      [0.0, -0.008],
      [0.009, 0],
      [0, 0.008],
    ],
    10,
    false,
  );
  fin(m, 'black');
  coil(m, [-0.135, 0.1, 0.02], [-0.26, 0.03, 0.08], 0.018, 0.005, 9, 'black');
}

// ---------- taken off racers ----------
/** The tag tied to whatever was seized */
function tag(m, x, y, z, no) {
  fin(m, 'cream');
  rod(m, [x, y + 0.1, z + 0.02], [x, y + 0.045, z], 0.0018, 6);
  m.move(x, y, z, 0.3, 0, 0.1);
  m.set('#e8d9ac', 0.06, 0.1);
  box(m, 0, 0, 0, 0.13, 0.09, 0.003, 0.001);
  print(m, label('押収品', 'No. ' + no, '#e8d9ac', '#7a1f18', 24), [0, 0, -0.0025], 0.11, 'front', 0.1, 0.12);
  m.pop();
}
function jammer(m) {
  fin(m, 'castDark');
  box(m, 0, 0.13, 0.02, 0.5, 0.2, 0.28, 0.012);
  fin(m, 'black');
  box(m, 0, 0.13, -0.124, 0.47, 0.17, 0.012, 0.004);
  for (let i = 0; i < 9; i++) {
    fin(m, 'steel');
    box(m, -0.2 + i * 0.05, 0.24, 0.05, 0.008, 0.03, 0.18, 0.002);
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.18 + i * 0.12,
      h = [0.42, 0.56, 0.48, 0.62][i];
    fin(m, 'gold');
    turn(
      m,
      [x, 0.232, 0.13],
      'y',
      [
        [0.016, 0],
        [0.016, 0.02],
        [0.01, 0.03],
        [0, 0.03],
      ],
      12,
    );
    fin(m, 'rubber');
    rod(m, [x, 0.25, 0.13], [x + (i - 1.5) * 0.03, 0.25 + h, 0.15], 0.0085, 10);
    lamp(m, RED, 4, 4, i * 0.25);
    m.cyl(x + (i - 1.5) * 0.03, 0.25 + h, 0.15, 0.009, 0.006, 0.014, 10);
  }
  // seven bars of light, four switches, a strip of tape with a name on it
  for (let i = 0; i < 12; i++) {
    lamp(m, i < 7 ? GREEN : i < 10 ? AMBER : RED, 2.8, 6, i / 12);
    box(m, -0.19 + i * 0.019, 0.175, -0.132, 0.013, 0.036, 0.006, 0);
  }
  for (let i = 0; i < 4; i++) {
    fin(m, 'steel');
    m.cyl(-0.18 + i * 0.055, 0.088, -0.136, 0.012, 0.012, 0.008, 6);
    rod(m, [-0.18 + i * 0.055, 0.094, -0.132], [-0.18 + i * 0.055, 0.112 - (i % 2) * 0.034, -0.158], 0.004, 8);
  }
  knob(m, 0.1, 0.15, -0.13, 0.034);
  knob(m, 0.185, 0.15, -0.13, 0.034, 'red');
  m.set('#e6e0c8', 0.04, 0.05);
  box(m, 0.14, 0.083, -0.131, 0.17, 0.026, 0.003, 0);
  print(m, word('さわるな', { fg: '#22222a', bg: '#e6e0c8', size: 22, pad: 2 }), [0.14, 0.083, -0.1335], 0.13, 'front', 0.05, 0.1);
  tag(m, 0.27, 0.14, -0.15, '114');
}
function pulse(m) {
  // four capacitors, a copper coil round a glass tube, wires that somebody was in a hurry with
  fin(m, 'wood');
  box(m, 0, 0.014, 0, 0.66, 0.028, 0.34, 0.004);
  for (let i = 0; i < 4; i++) {
    const x = -0.24 + i * 0.1;
    fin(m, i % 2 ? 'blue' : 'anoBlue');
    turn(
      m,
      [x, 0.028, 0.09],
      'y',
      [
        [0.042, 0],
        [0.042, 0.21],
        [0.036, 0.222],
        [0, 0.222],
      ],
      24,
    );
    fin(m, 'steel');
    m.cyl(x - 0.014, 0.25, 0.09, 0.006, 0.006, 0.018, 8);
    m.cyl(x + 0.014, 0.25, 0.09, 0.006, 0.006, 0.018, 8);
    fin(m, 'white');
    box(m, x, 0.14, 0.047, 0.016, 0.15, 0.003, 0);
  }
  for (const s of [-1, 1]) {
    fin(m, 'satin');
    box(m, s * 0.26, 0.12, -0.08, 0.022, 0.19, 0.12, 0.006);
  }
  lamp(m, BLUE, 5, 4);
  rod(m, [-0.24, 0.14, -0.08], [0.24, 0.14, -0.08], 0.021, 18);
  coil(m, [-0.23, 0.14, -0.08], [0.23, 0.14, -0.08], 0.052, 0.0075, 15, 'brass');
  fin(m, 'red');
  sweep(
    m,
    [
      [-0.26, 0.2, -0.06],
      [-0.3, 0.32, 0.0],
      [-0.26, 0.31, 0.07],
      [-0.254, 0.262, 0.09],
    ],
    0.007,
    { seg: 7 },
  );
  m.set('#14141a', 0, 0.3);
  sweep(
    m,
    [
      [0.26, 0.2, -0.06],
      [0.3, 0.33, 0.02],
      [0.12, 0.34, 0.09],
      [0.074, 0.262, 0.09],
    ],
    0.007,
    { seg: 7 },
  );
  fin(m, 'yellow');
  for (let i = 0; i < 3; i++)
    sweep(
      m,
      [
        [-0.226 + i * 0.1, 0.264, 0.09],
        [-0.19 + i * 0.1, 0.3, 0.09],
        [-0.154 + i * 0.1, 0.264, 0.09],
      ],
      0.005,
      { seg: 6 },
    );
  fin(m, 'castDark');
  box(m, 0.22, 0.09, 0.09, 0.16, 0.12, 0.13, 0.008);
  print(m, meter('pulse', 0.86, 'V'), [0.22, 0.096, 0.0235], 0.088, 'front', 0.6, 0.3);
  fin(m, 'red');
  turn(
    m,
    [0.22, 0.15, 0.09],
    'y',
    [
      [0.034, 0],
      [0.034, 0.016],
      [0.028, 0.024],
      [0, 0.026],
    ],
    22,
  );
  tag(m, -0.32, 0.11, -0.13, '207');
}
function decoy(m) {
  // two tail lamps on a little frame with wheels and a motor
  fin(m, 'steel');
  for (const z of [-0.12, 0.2]) rod(m, [-0.42, 0.11, z], [0.42, 0.11, z], 0.013, 10);
  for (const x of [-0.42, 0, 0.42]) rod(m, [x, 0.11, -0.12], [x, 0.11, 0.2], 0.013, 10);
  for (const s of [-1, 1])
    for (const z of [-0.1, 0.18]) {
      fin(m, 'rubber');
      m.geo(new THREE.TorusGeometry(0.055, 0.026, 12, 26), new THREE.Matrix4().makeRotationY(PI / 2).setPosition(s * 0.49, 0.081, z));
      fin(m, 'yellow');
      turn(
        m,
        [s * 0.49, 0.081, z],
        'x',
        [
          [0, -0.02],
          [0.04, -0.02],
          [0.04, 0.02],
          [0, 0.02],
        ],
        16,
      );
      fin(m, 'steel');
      rod(m, [s * 0.42, 0.081, z], [s * 0.47, 0.081, z], 0.007, 8);
    }
  for (const s of [-1, 1]) {
    rod(m, [s * 0.3, 0.11, 0.02], [s * 0.3, 0.27, 0.0], 0.011, 10);
    rod(m, [s * 0.3, 0.26, 0.0], [s * 0.18, 0.11, 0.14], 0.007, 8);
    fin(m, 'black');
    box(m, s * 0.3, 0.33, -0.01, 0.31, 0.14, 0.09, 0.016);
    lamp(m, RED, 1.2);
    box(m, s * 0.3, 0.33, -0.056, 0.285, 0.115, 0.012, 0.006);
    lamp(m, [1, 0.09, 0.05], 5.5);
    for (const k of [-1, 1]) box(m, s * 0.3 + k * 0.066, 0.33, -0.064, 0.108, 0.072, 0.012, 0.005);
    fin(m, 'chrome');
    box(m, s * 0.3, 0.392, -0.058, 0.29, 0.006, 0.014, 0);
    box(m, s * 0.3, 0.268, -0.058, 0.29, 0.006, 0.014, 0);
  }
  fin(m, 'black');
  box(m, 0, 0.19, 0.06, 0.24, 0.13, 0.17, 0.01);
  fin(m, 'red');
  m.cyl(-0.07, 0.255, 0.06, 0.013, 0.011, 0.022, 10);
  m.set('#2a62b8', 0, 0.5);
  m.cyl(0.07, 0.255, 0.06, 0.013, 0.011, 0.022, 10);
  print(m, label('蓄電池', '12V', '#1b1a22', '#ffd24a', 24), [0, 0.19, -0.0265], 0.15, 'front', 0.3, 0.1);
  fin(m, 'red');
  sweep(
    m,
    [
      [-0.07, 0.277, 0.06],
      [-0.1, 0.34, 0.09],
      [-0.22, 0.33, 0.07],
      [-0.27, 0.33, 0.034],
    ],
    0.006,
    { seg: 6 },
  );
  sweep(
    m,
    [
      [0.07, 0.277, 0.06],
      [0.1, 0.34, 0.09],
      [0.22, 0.33, 0.07],
      [0.27, 0.33, 0.034],
    ],
    0.006,
    { seg: 6 },
  );
  tag(m, 0.05, 0.4, -0.05, '361');
}

// ---------- the radio of the upgrades: more of it with each step ----------
function radio(m, level) {
  const unit = (y, h, fn) => {
    fin(m, 'satin');
    box(m, 0, y + h / 2, 0.06, 0.48, h - 0.006, 0.28, 0.006);
    fin(m, 'castDark');
    box(m, 0, y + h / 2, -0.086, 0.5, h - 0.004, 0.012, 0.004);
    for (const s of [-1, 1])
      bolts(
        m,
        [
          [s * 0.236, y + h - 0.016, -0.093],
          [s * 0.236, y + 0.016, -0.093],
        ],
        '-z',
        0.006,
        'chrome',
      );
    fn(y + h / 2);
  };
  const freq = (y, s, x = -0.08) => {
    fin(m, 'dark');
    box(m, x, y + 0.012, -0.094, 0.2, 0.05, 0.006, 0.002);
    print(m, word(s, { fg: '#ff7a2a', bg: '#1a0a06', size: 34, pad: 4 }), [x, y + 0.012, -0.0985], 0.17, 'front', 0.6, 1.6);
  };
  unit(0.02, 0.12, y => {
    freq(y, '154.350');
    knob(m, 0.09, y, -0.093, 0.024);
    knob(m, 0.16, y, -0.093, 0.024);
    lamp(m, GREEN, 3);
    box(m, -0.21, y + 0.03, -0.094, 0.012, 0.012, 0.006, 0);
    lamp(m, RED, 4, 4);
    box(m, -0.21, y + 0.004, -0.094, 0.012, 0.012, 0.006, 0);
    for (let i = 0; i < 5; i++) {
      fin(m, 'white');
      box(m, -0.165 + i * 0.04, y - 0.036, -0.096, 0.03, 0.014, 0.008, 0.002);
    }
  });
  if (level > 0)
    unit(0.14, 0.1, y => {
      freq(y - 0.01, 'SCAN 12ch', -0.1);
      for (let i = 0; i < 12; i++) {
        lamp(m, i === 4 ? RED : GREEN, i === 4 ? 4 : 1.8, i === 4 ? 4 : 6, i / 12);
        box(m, 0.05 + (i % 6) * 0.026, y + 0.016 - (i > 5 ? 0.03 : 0), -0.094, 0.014, 0.014, 0.006, 0);
      }
    });
  if (level > 1)
    unit(0.24, 0.2, y => {
      fin(m, 'dark');
      box(m, -0.08, y, -0.095, 0.24, 0.17, 0.008, 0.006);
      print(m, radar(), [-0.08, y, -0.1005], 0.21, 'front', 0.8, 1.2);
      knob(m, 0.1, y + 0.05, -0.093, 0.02);
      knob(m, 0.17, y + 0.05, -0.093, 0.02);
      slots(m, 0.135, y + 0.0, -0.0935, 0.13, 5, 0.015);
    });
  if (level > 2)
    unit(0.44, 0.09, y => {
      for (let i = 0; i < 24; i++) {
        lamp(m, i < 15 ? GREEN : i < 20 ? AMBER : RED, 2.6, 6, i / 24);
        box(m, -0.2 + i * 0.0174, y, -0.094, 0.011, 0.04, 0.006, 0);
      }
    });
  const top = [0.14, 0.24, 0.44, 0.53][level];
  print(m, label('基地局', 'KEISATSU', '#24232b', '#f1e6c8', 22), [0, top + 0.03, -0.02], 0.12, 'front', 0.2, 0.2);
  // hand microphone on its curly lead
  m.move(0.35, 0.0, -0.1, -0.5, -0.9);
  fin(m, 'black');
  pad(m, 0, 0.09, 0, 0.075, 0.12, 0.04, 0.014, 2);
  fin(m, 'steel');
  for (let i = 0; i < 5; i++) box(m, 0, 0.115 - i * 0.012, -0.0215, 0.048, 0.004, 0.003, 0);
  fin(m, 'red');
  box(m, 0.04, 0.095, 0, 0.01, 0.05, 0.022, 0.003);
  m.pop();
  coil(m, [0.32, 0.04, -0.05], [0.2, 0.05, -0.1], 0.013, 0.0035, 10, 'black');
  fin(m, 'chrome');
  rod(m, [-0.2, top, 0.14], [-0.24, top + 0.5, 0.18], 0.004, 8);
  for (let i = 0; i < level; i++) rod(m, [-0.12 + i * 0.09, top, 0.14], [-0.12 + i * 0.09, top + 0.34 + i * 0.06, 0.16], 0.004, 8);
}

const BUILD = { spikes, block, lamp: lampTool, lock, tracker, jammer, pulse, decoy, radio };
const made = new Map();
/** One of them, made once and kept: a group with userData.size [width, height, depth], standing on the ground over the origin */
export function gadget(id, level = 0) {
  if (!BUILD[id]) return null;
  const key = id + (id === 'radio' ? level : '');
  if (!made.has(key)) {
    const m = new Mesher();
    BUILD[id](m, level);
    const mesh = m.mesh(material()),
      g = mesh.geometry;
    g.computeBoundingBox();
    const b = g.boundingBox,
      size = b.getSize(new THREE.Vector3());
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const group = new THREE.Group();
    mesh.layers.set(1); // as js/parts3d.js: the reflection probe must not see what reads it
    group.add(mesh);
    group.name = key;
    group.userData.size = [size.x, size.y, size.z];
    made.set(key, group);
  }
  return made.get(key);
}
