// What turns the power into road: gearboxes and clutch, and the tyres.
import { TAU, PI, fin, box, turn, rod, bolt, circle, sweep, coil, cut, sector, gear, word, print, tile, ringFace, Atlas } from './kit.js';

// ---------- gearboxes ----------
const AXIS_Y = 0.2;
/** Two wooden bearers the case rests on */
function bearers(m, at, top) {
  for (const x of at) {
    fin(m, 'wood');
    box(m, x, top / 2, 0, 0.07, top, 0.3, 0.012);
    fin(m, 'dark');
    box(m, x, top + 0.004, 0, 0.074, 0.008, 0.16, 0);
  }
}
function bellhousing(m, finish) {
  fin(m, finish);
  turn(
    m,
    [-0.36, AXIS_Y, 0],
    'x',
    [
      [0.1, 0.03],
      [0.1, 0],
      [0.178, 0],
      [0.178, 0.028],
      [0.165, 0.04],
      [0.12, 0.14],
      [0.11, 0.17],
      [0, 0.17],
    ],
    20,
  );
  fin(m, 'dark');
  turn(
    m,
    [-0.33, AXIS_Y, 0],
    'x',
    [
      [0, 0],
      [0.1, 0.001],
    ],
    20,
  );
  fin(m, 'steel');
  rod(m, [-0.385, AXIS_Y, 0], [-0.33, AXIS_Y, 0], 0.018, 10);
  for (const p of circle([-0.332, AXIS_Y, 0], 'x', 0.15, 7, 0.2)) bolt(m, p, '-x', 0.012, 'black');
  // stiffening webs
  fin(m, finish);
  for (const a of [-0.9, 0, 0.9, 2.2, -2.2]) {
    const c = Math.cos(a),
      s = -Math.sin(a);
    rod(m, [-0.325, AXIS_Y + c * 0.17, s * 0.17], [-0.2, AXIS_Y + c * 0.12, s * 0.12], 0.011, 6);
  }
}
function tail(m, finish, x = 0.14) {
  fin(m, finish);
  turn(
    m,
    [x, AXIS_Y, 0],
    'x',
    [
      [0, 0],
      [0.11, 0],
      [0.11, 0.025],
      [0.075, 0.05],
      [0.058, 0.17],
      [0.068, 0.175],
      [0.068, 0.205],
      [0, 0.205],
    ],
    16,
  );
  fin(m, 'steel');
  turn(
    m,
    [x + 0.2, AXIS_Y, 0],
    'x',
    [
      [0, 0],
      [0.028, 0],
      [0.028, 0.03],
      [0.062, 0.03],
      [0.062, 0.048],
      [0, 0.048],
    ],
    14,
  );
  for (const p of circle([x + 0.248, AXIS_Y, 0], 'x', 0.042, 4, 0.4)) bolt(m, p, 'x', 0.01, 'black');
}
/** The road car's case: cast, split down the middle, lightly ribbed */
function castCase(m, finish) {
  fin(m, finish);
  box(m, -0.02, AXIS_Y - 0.005, 0, 0.34, 0.2, 0.19, 0.055);
  box(m, -0.02, AXIS_Y - 0.005, 0, 0.35, 0.215, 0.02, 0.006);
  box(m, -0.183, AXIS_Y, 0, 0.022, 0.235, 0.225, 0.008);
  for (const x of [-0.12, 0.0, 0.1]) box(m, x, AXIS_Y - 0.01, 0, 0.016, 0.21, 0.198, 0.005);
  for (let i = 0; i < 6; i++) bolt(m, [-0.15 + i * 0.056, AXIS_Y + 0.085, -0.012], '-z', 0.009, 'steel');
  for (let i = 0; i < 6; i++) bolt(m, [-0.15 + i * 0.056, AXIS_Y - 0.095, -0.012], '-z', 0.009, 'steel');
  bolt(m, [0.05, AXIS_Y - 0.01, -0.097], '-z', 0.022, 'brass');
  bolt(m, [-0.06, AXIS_Y - 0.055, -0.097], '-z', 0.016, 'brass');
}
function lever(m, x, base, height, short) {
  // gaiter, stalk and knob
  fin(m, 'black');
  turn(
    m,
    [x, base - 0.01, 0],
    'y',
    [
      [0.05, 0],
      [0.05, 0.012],
      [0, 0.012],
    ],
    14,
  );
  fin(m, 'rubber');
  turn(
    m,
    [x, base, 0],
    'y',
    [
      [0.044, 0],
      [0.03, 0.018],
      [0.036, 0.026],
      [0.022, 0.044],
      [0.027, 0.052],
      [0.013, 0.07],
      [0, 0.07],
    ],
    14,
  );
  fin(m, short ? 'chrome' : 'satin');
  const top = [x + (short ? 0.012 : 0.06), base + height, short ? 0 : -0.015];
  sweep(m, [[x, base + 0.05, 0], [x, base + height * 0.55, 0], top], short ? 0.012 : 0.009, { seg: 8, n: 8 });
  if (short) {
    fin(m, 'chrome');
    turn(
      m,
      [top[0], top[1] - 0.008, top[2]],
      'y',
      [
        [0.012, 0],
        [0.022, 0.012],
        [0.034, 0.038],
        [0.033, 0.056],
        [0.022, 0.07],
        [0, 0.074],
      ],
      16,
      false,
    );
    fin(m, 'red');
    turn(
      m,
      [top[0], top[1] + 0.064, top[2]],
      'y',
      [
        [0.016, 0],
        [0.012, 0.008],
        [0, 0.009],
      ],
      12,
    );
  } else {
    fin(m, 'black');
    turn(
      m,
      [top[0], top[1] - 0.01, top[2]],
      'y',
      [
        [0.008, 0],
        [0.026, 0.012],
        [0.033, 0.034],
        [0.026, 0.056],
        [0, 0.064],
      ],
      16,
      false,
    );
    print(m, word('H', { fg: '#181820', bg: '#d8d6da', size: 24, pad: 4 }), [top[0], top[1] + 0.0555, top[2]], 0.024, 'top', 0.4);
  }
}
/** The clutch: a friction disc with sprung hub and sintered pucks, and its pressure-plate cover, both propped up facing the room */
function clutch(m) {
  const disc = [-0.14, 0.135, -0.27],
    cover = [0.17, 0.14, -0.23];
  m.move(...disc, 0.12, 0.2, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    fin(m, 'steel');
    cut(m, sector(0.055, 0.1, a - 0.09, a + 0.09, 2), 0.006, [], 0);
    for (const s of [-1, 1]) {
      fin(m, 'brass');
      m.move(0, 0, s * 0.008);
      cut(m, sector(0.085, 0.132, a - 0.3, a + 0.3, 4), 0.009, [], 0);
      m.pop();
    }
    for (const r of [0.097, 0.12]) bolt(m, [Math.cos(a) * r, Math.sin(a) * r, -0.0125], '-z', 0.006, 'steel');
  }
  fin(m, 'black');
  turn(
    m,
    [0, 0, -0.01],
    'z',
    [
      [0.02, 0],
      [0.066, 0],
      [0.066, 0.02],
      [0.02, 0.02],
    ],
    20,
  );
  fin(m, 'steel');
  turn(
    m,
    [0, 0, -0.026],
    'z',
    [
      [0.012, 0.004],
      [0.022, 0],
      [0.028, 0.008],
      [0.028, 0.05],
    ],
    12,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + PI / 4,
      c = Math.cos(a),
      s = Math.sin(a),
      P = t => [c * 0.045 - s * t, s * 0.045 + c * t, -0.014];
    coil(m, P(-0.017), P(0.017), 0.0095, 0.0028, 4, 'yellow', 4, 8);
  }
  m.pop();
  // pressure plate cover: stamped ring, straps and the diaphragm fingers
  m.move(...cover, -0.3, 0.16, 0);
  fin(m, 'anoRed');
  turn(
    m,
    [0, 0, -0.022],
    'z',
    [
      [0.085, 0],
      [0.108, 0],
      [0.118, 0.016],
      [0.128, 0.022],
      [0.146, 0.022],
      [0.146, 0.045],
      [0.112, 0.045],
    ],
    28,
  );
  for (const p of circle([0, 0, 0], 'z', 0.136, 6, 0.3)) bolt(m, p, '-z', 0.008, 'steel');
  fin(m, 'steel');
  turn(
    m,
    [0, 0, 0.018],
    'z',
    [
      [0, 0],
      [0.11, 0.001],
    ],
    24,
  );
  fin(m, 'chrome');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    cut(m, sector(0.028, 0.086, a - 0.17, a + 0.17, 2), 0.006, [], 0);
  }
  print(m, word('HAGURUMA', { fg: '#f8f0f0', size: 16, pad: 2 }), [0, 0.102, -0.031], 0.09, 'front', 0.5);
  m.pop();
}
/** A shaft of gear pairs seen from the front */
function train(m, z, finish, pairs) {
  const top = AXIS_Y + 0.038,
    low = AXIS_Y - 0.052;
  fin(m, 'steel');
  rod(m, [-0.19, top, z], [0.16, top, z], 0.016, 10);
  rod(m, [-0.19, low, z], [0.14, low, z], 0.014, 10);
  for (const [x, r, w = 0.026] of pairs) {
    m.move(x, 0, z, PI / 2);
    gear(m, 0, top, 0, r, Math.round(r * 340), w, { finish, skew: finish === 'polish' ? 0.22 : 0 });
    gear(m, 0, low, 0, 0.09 - r, Math.round((0.09 - r) * 340), w, { finish, skew: finish === 'polish' ? -0.22 : 0 });
    m.pop();
  }
}
/** A half case sawn open: back wall, floor, roof and end walls, the sawn edges painted red */
function cutaway(m) {
  fin(m, 'cast');
  box(m, -0.015, AXIS_Y, 0.078, 0.36, 0.25, 0.028, 0.008);
  box(m, -0.015, AXIS_Y - 0.118, 0.025, 0.36, 0.026, 0.13, 0.008);
  box(m, -0.015, AXIS_Y + 0.12, 0.04, 0.36, 0.024, 0.1, 0.008);
  for (const x of [-0.183, 0.153]) box(m, x, AXIS_Y, 0.02, 0.026, 0.25, 0.135, 0.008);
  for (let i = 0; i < 5; i++) box(m, -0.14 + i * 0.066, AXIS_Y + 0.137, 0.04, 0.016, 0.018, 0.11, 0.004);
  fin(m, 'red');
  box(m, -0.015, AXIS_Y - 0.118, -0.043, 0.36, 0.027, 0.006, 0);
  box(m, -0.015, AXIS_Y + 0.12, -0.013, 0.36, 0.025, 0.006, 0);
  for (const x of [-0.183, 0.153]) box(m, x, AXIS_Y, -0.05, 0.027, 0.25, 0.006, 0);
  for (const x of [-0.14, -0.05, 0.04, 0.12]) bolt(m, [x, AXIS_Y - 0.118, -0.047], '-z', 0.008);
}
/** The billet case: a machined skeleton with pockets milled out of it, open to the front */
function billet(m) {
  const plate = (x, w) => {
    fin(m, 'polish');
    m.move(x, AXIS_Y, 0, PI / 2);
    cut(
      m,
      [
        [-0.075, -0.13],
        [0.075, -0.13],
        [0.115, -0.08],
        [0.115, 0.085],
        [0.07, 0.135],
        [-0.07, 0.135],
        [-0.115, 0.085],
        [-0.115, -0.08],
      ],
      w,
      [],
      0.006,
    );
    m.pop();
    fin(m, 'anoBlue');
    for (const [y, z] of [
      [0.038, 0],
      [-0.052, 0],
    ])
      turn(
        m,
        [x - w / 2 - 0.008, AXIS_Y + y, z],
        'x',
        [
          [0, 0],
          [0.026, 0],
          [0.026, w + 0.016],
          [0, w + 0.016],
        ],
        12,
      );
  };
  plate(-0.176, 0.036);
  plate(0.136, 0.036);
  fin(m, 'alloy');
  box(m, -0.02, AXIS_Y, 0.082, 0.28, 0.22, 0.03, 0.01);
  for (let i = 0; i < 4; i++) {
    fin(m, 'dark');
    box(m, -0.118 + i * 0.066, AXIS_Y, 0.0985, 0.045, 0.16, 0.004, 0);
  }
  fin(m, 'polish');
  for (const [y, z] of [
    [0.122, -0.092],
    [-0.118, -0.092],
    [0.133, 0.05],
  ]) {
    rod(m, [-0.16, AXIS_Y + y, z], [0.12, AXIS_Y + y, z], 0.017, 6);
    bolt(m, [-0.194, AXIS_Y + y * 0.93, z * 0.92], '-x', 0.014, 'gold');
  }
  print(m, word('HAGURUMA SEQ-6', { fg: '#f0c860', bg: '#15151c', size: 24 }), [-0.02, AXIS_Y - 0.118, -0.11], 0.2, 'front', 0.6);
}
export function gearbox(m, level) {
  if (level === 0) {
    bearers(m, [-0.1, 0.17], 0.09);
    bellhousing(m, 'castDark');
    castCase(m, 'castDark');
    tail(m, 'castDark');
    fin(m, 'castDark');
    box(m, 0.19, AXIS_Y + 0.07, 0, 0.09, 0.05, 0.09, 0.016);
    lever(m, 0.19, AXIS_Y + 0.1, 0.34, false);
    return;
  }
  if (level === 1) {
    bearers(m, [-0.1, 0.17], 0.09);
    bellhousing(m, 'cast');
    castCase(m, 'cast');
    tail(m, 'cast');
    fin(m, 'polish');
    box(m, 0.19, AXIS_Y + 0.072, 0, 0.1, 0.05, 0.1, 0.012);
    for (const p of [-1, 1]) for (const q of [-1, 1]) bolt(m, [0.19 + p * 0.035, AXIS_Y + 0.097, q * 0.035], 'y', 0.008, 'black');
    lever(m, 0.19, AXIS_Y + 0.105, 0.12, true);
    clutch(m);
    return;
  }
  if (level === 2) {
    bearers(m, [-0.1, 0.17], 0.055);
    bellhousing(m, 'cast');
    cutaway(m);
    train(m, -0.008, 'polish', [
      [-0.14, 0.058, 0.032],
      [-0.085, 0.032],
      [-0.035, 0.041],
      [0.025, 0.048],
      [0.075, 0.055],
      [0.122, 0.062, 0.02],
    ]);
    // synchro rings between the pairs, in brass
    fin(m, 'brass');
    for (const x of [-0.06, 0.0, 0.05])
      turn(
        m,
        [x - 0.006, AXIS_Y + 0.038, -0.008],
        'x',
        [
          [0, 0],
          [0.028, 0],
          [0.033, 0.006],
          [0.028, 0.012],
          [0, 0.012],
        ],
        14,
      );
    tail(m, 'cast', 0.165);
    lever(m, 0.215, AXIS_Y + 0.08, 0.14, true);
    print(m, word('6 SPEED CLOSE RATIO', { fg: '#181820', bg: '#d8d6da', size: 16 }), [-0.015, AXIS_Y + 0.12, -0.0175], 0.2, 'front', 0.4);
    return;
  }
  bearers(m, [-0.12, 0.16], 0.07);
  bellhousing(m, 'alloy');
  billet(m);
  train(m, -0.01, 'steel', [
    [-0.12, 0.062, 0.034],
    [-0.066, 0.036, 0.03],
    [-0.016, 0.044, 0.03],
    [0.036, 0.052, 0.03],
    [0.09, 0.06, 0.03],
  ]);
  tail(m, 'polish', 0.155);
  // selector drum on top, and the tall pull lever with its reverse trigger
  fin(m, 'gold');
  turn(
    m,
    [-0.1, AXIS_Y + 0.17, 0.02],
    'x',
    [
      [0, 0],
      [0.032, 0],
      [0.032, 0.02],
      [0.022, 0.03],
      [0.022, 0.17],
      [0.032, 0.18],
      [0.032, 0.2],
      [0, 0.2],
    ],
    14,
  );
  fin(m, 'polish');
  box(m, 0.13, AXIS_Y + 0.165, 0.02, 0.07, 0.07, 0.08, 0.014);
  for (const s of [-1, 1]) box(m, 0.13, AXIS_Y + 0.225, 0.02 + s * 0.028, 0.05, 0.07, 0.01, 0);
  rod(m, [0.13, AXIS_Y + 0.23, -0.02], [0.13, AXIS_Y + 0.23, 0.06], 0.009, 8);
  fin(m, 'chrome');
  rod(m, [0.13, AXIS_Y + 0.2, 0.02], [0.13, AXIS_Y + 0.54, 0.02], 0.014, 10);
  fin(m, 'anoRed');
  turn(
    m,
    [0.13, AXIS_Y + 0.52, 0.02],
    'y',
    [
      [0.014, 0],
      [0.026, 0.008],
      [0.026, 0.11],
      [0.018, 0.125],
      [0, 0.128],
    ],
    14,
  );
  sweep(
    m,
    [
      [0.098, AXIS_Y + 0.62, 0.02],
      [0.078, AXIS_Y + 0.57, 0.02],
      [0.096, AXIS_Y + 0.51, 0.02],
    ],
    0.006,
    { seg: 6 },
  );
  rod(m, [0.098, AXIS_Y + 0.62, 0.02], [0.13, AXIS_Y + 0.62, 0.02], 0.006, 6);
  // a spare ratio set on its peg
  fin(m, 'black');
  box(m, -0.23, 0.012, -0.22, 0.16, 0.024, 0.16, 0.006);
  fin(m, 'steel');
  rod(m, [-0.23, 0.02, -0.22], [-0.23, 0.18, -0.22], 0.013, 8);
  [0.07, 0.058, 0.046].forEach((r, i) => {
    m.move(-0.23, 0.043 + i * 0.038, -0.22, 0, -PI / 2);
    gear(m, 0, 0, 0, r, Math.round(r * 340), 0.028, { finish: 'polish' });
    m.pop();
  });
}

// ---------- tyres ----------
/** Sidewall as one picture: rubber, a moulding ring and lettering round the circle */
function wall(key, text, under, colour, stripe) {
  return tile('wall ' + key, 384, 384, g => {
    g.scale(1.5, 1.5);
    g.fillStyle = '#1c1b21';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.strokeStyle = '#34323c';
    g.lineWidth = 3;
    for (const r of [126, 102]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    if (stripe) {
      g.strokeStyle = stripe;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, 103, 0, TAU);
      g.stroke();
    }
    const curved = (s, at, size, c, r) => {
      const w = Atlas.measure(s, size);
      let x = -w / 2;
      for (const ch of s) {
        const cw = Atlas.measure(ch, size);
        g.save();
        g.rotate(at + (x + cw / 2) / r);
        Atlas.text(g, ch, -cw / 2, -r - size / 2, c, size);
        g.restore();
        x += cw;
      }
    };
    curved(text, 0, 22, colour, 115);
    curved(under, PI, 18, '#a4a2ae', 115);
    curved('夜鳴', PI / 2, 18, '#7a7884', 115);
    curved('夜鳴', -PI / 2, 18, '#7a7884', 115);
  });
}
/** One tyre standing on the ground, its axle along z, centred on x, z */
function tyre(m, x, z, { R, rim, w, tread, sidewall }) {
  const y = R,
    N = 60,
    half = w / 2,
    shoulder = Math.min(0.035, w * 0.17),
    // across the tread: u from -1 to 1
    U = tread.u,
    crown = u => R - 0.008 * u * u,
    P = (i, u, r) => {
      const a = (i / N) * TAU;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + u * (half - shoulder)];
    },
    groove = (i, j) => tread.cut((U[j] + U[j + 1]) / 2, ((i % N) + N) % N, j),
    D = tread.depth;
  for (let i = 0; i < N; i++)
    for (let j = 0; j + 1 < U.length; j++) {
      const g = groove(i, j),
        u0 = U[j],
        u1 = U[j + 1],
        r0 = crown(u0) - (g ? D : 0),
        r1 = crown(u1) - (g ? D : 0);
      g ? m.set('#030304', 0, 0.02) : m.set('#403e4a', 0, 0.18);
      m.quad(P(i, u0, r0), P(i + 1, u0, r0), P(i + 1, u1, r1), P(i, u1, r1));
      if (!g) continue;
      // walls down into the groove, where the rubber beside it stands proud
      m.set('#141318', 0, 0.05);
      if (!groove(i - 1, j)) m.quad(P(i, u0, r0 + D), P(i, u0, r0), P(i, u1, r1), P(i, u1, r1 + D));
      if (!groove(i + 1, j)) m.quad(P(i + 1, u0, r0), P(i + 1, u0, r0 + D), P(i + 1, u1, r1 + D), P(i + 1, u1, r1));
      if (j && !groove(i, j - 1)) m.quad(P(i, u0, r0 + D), P(i + 1, u0, r0 + D), P(i + 1, u0, r0), P(i, u0, r0));
      if (j + 2 < U.length && !groove(i, j + 1)) m.quad(P(i, u1, r1), P(i + 1, u1, r1), P(i + 1, u1, r1 + D), P(i, u1, r1 + D));
    }
  // shoulders and sidewalls: the wall that faces the room is one printed ring
  const r2 = R - 0.02,
    r1 = rim + 0.012,
    front = z - half - 0.008;
  m.set('#1c1b21', 0, 0.14);
  // turned about z, the profile's second figure runs from z towards +z
  turn(
    m,
    [x, y, z],
    'z',
    [
      [r2, -half - 0.008],
      [R - 0.01, -half + 0.002],
      [crown(1) - 0.002, -half + shoulder * 0.55],
      [crown(1), -half + shoulder],
    ],
    N / 2,
    false,
  );
  turn(
    m,
    [x, y, z],
    'z',
    [
      [crown(1), half - shoulder],
      [crown(1) - 0.002, half - shoulder * 0.55],
      [R - 0.01, half - 0.002],
      [r2, half + 0.008],
      [r1, half + 0.008],
      [rim + 0.004, half - 0.008],
      [rim - 0.008, half - 0.02],
    ],
    N / 2,
    false,
  );
  turn(
    m,
    [x, y, z],
    'z',
    [
      [rim - 0.008, -half + 0.02],
      [rim + 0.004, -half + 0.008],
      [r1, -half - 0.008],
    ],
    N / 2,
    false,
  );
  ringFace(m, sidewall, x, y, front, r1, r2, N, false, 0.12);
}
function steelWheel(m, x, y, z, rim) {
  fin(m, 'white');
  m.set('#a8a8b2', 0, 0.55);
  turn(
    m,
    [x, y, z],
    'z',
    [
      [rim - 0.026, 0.035],
      [rim - 0.022, 0.004],
      [rim - 0.008, 0],
      [rim, 0.006],
      [rim - 0.008, 0.02],
    ],
    32,
  );
  turn(
    m,
    [x, y, z],
    'z',
    [
      [0, 0.02],
      [rim * 0.44, 0.02],
      [rim * 0.56, 0.042],
      [rim - 0.026, 0.035],
    ],
    32,
  );
  fin(m, 'dark');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    turn(
      m,
      [x + Math.cos(a) * rim * 0.71, y + Math.sin(a) * rim * 0.71, z + 0.033],
      'z',
      [
        [0, 0],
        [rim * 0.11, 0.001],
      ],
      12,
    );
    m.set('#6a6a74', 0, 0.4);
    turn(
      m,
      [x + Math.cos(a) * rim * 0.71, y + Math.sin(a) * rim * 0.71, z + 0.03],
      'z',
      [
        [rim * 0.11, 0.003],
        [rim * 0.135, 0],
        [rim * 0.14, 0.004],
      ],
      12,
    );
    fin(m, 'dark');
  }
  fin(m, 'chrome');
  turn(
    m,
    [x, y, z - 0.022],
    'z',
    [
      [0, 0],
      [rim * 0.16, 0.004],
      [rim * 0.33, 0.018],
      [rim * 0.4, 0.034],
      [rim * 0.42, 0.044],
    ],
    28,
    false,
  );
}
/** A plain graphite alloy: the wheels people buy are under Look */
function alloyWheel(m, x, y, z, rim, spokes) {
  m.set('#8c8c98', 0, 0.7);
  turn(
    m,
    [x, y, z],
    'z',
    [
      [rim - 0.024, 0.02],
      [rim - 0.018, 0.002],
      [rim - 0.006, 0],
      [rim, 0.01],
    ],
    36,
  );
  m.set('#4a4a55', 0, 0.6);
  const out = rim - 0.022;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU + PI / 2,
      at = (r, off) => [x + Math.cos(a) * r - Math.sin(a) * off, y + Math.sin(a) * r + Math.cos(a) * off],
      P = [at(0.035, -rim * 0.12), at(out, -rim * 0.085), at(out, rim * 0.085), at(0.035, rim * 0.12)];
    m.move(0, 0, z + 0.028);
    cut(m, P, 0.022, [], 0.005);
    m.pop();
  }
  turn(
    m,
    [x, y, z + 0.008],
    'z',
    [
      [0, 0],
      [0.036, 0],
      [0.06, 0.012],
      [0.066, 0.04],
    ],
    20,
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    bolt(m, [x + Math.cos(a) * 0.047, y + Math.sin(a) * 0.047, z + 0.014], '-z', 0.0095, 'chrome');
  }
  fin(m, 'chrome');
  turn(
    m,
    [x, y, z - 0.004],
    'z',
    [
      [0, 0],
      [0.018, 0.002],
      [0.024, 0.012],
    ],
    14,
    false,
  );
}
/** The dark inside of a wheel, and its back */
function barrel(m, x, y, z, rim, w) {
  m.set('#26252d', 0, 0.3);
  turn(
    m,
    [x, y, z],
    'z',
    [
      [rim - 0.008, w / 2 - 0.02],
      [rim - 0.03, w / 2 - 0.035],
      [rim - 0.03, -w / 2 + 0.05],
      [rim - 0.02, -w / 2 + 0.03],
    ],
    30,
  );
  fin(m, 'dark');
  turn(
    m,
    [x, y, z + 0.015],
    'z',
    [
      [0, 0],
      [rim - 0.03, 0.001],
    ],
    30,
  );
  // back face of the wheel
  m.set('#3a3944', 0, 0.4);
  turn(
    m,
    [x, y, z + w / 2 - 0.035],
    'z',
    [
      [rim - 0.03, 0],
      [0.05, 0.012],
      [0, 0.012],
    ],
    30,
  );
}
const SPEC = [
  {
    R: 0.29,
    rim: 0.183,
    w: 0.15,
    text: 'YONAKI',
    under: 'RADIAL 165/80R14',
    colour: '#9a98a4',
    tread: {
      u: [-1, -0.56, -0.44, -0.06, 0.06, 0.44, 0.56, 1],
      depth: 0.008,
      cut: (u, i, j) => j === 1 || j === 5 || (Math.abs(u) > 0.6 && i % 3 === 0),
    },
  },
  {
    R: 0.3,
    rim: 0.198,
    w: 0.2,
    text: 'YONAKI SPORT',
    under: '205/55R15 88V',
    colour: '#e8e6ee',
    tread: {
      u: [-1, -0.78, -0.56, -0.34, -0.1, 0.1, 0.34, 0.56, 0.78, 1],
      depth: 0.012,
      cut: (u, i, j) => j === 4 || (i + Math.round(Math.abs(u) * 9)) % 6 < 2,
    },
  },
  {
    R: 0.305,
    rim: 0.205,
    w: 0.23,
    text: 'YONAKI RS-01',
    under: '225/45R16 SEMI SLICK',
    colour: '#f4f2f8',
    stripe: '#d02838',
    tread: {
      u: [-1, -0.74, -0.46, -0.27, 0, 0.27, 0.46, 0.74, 1],
      depth: 0.012,
      cut: (u, i, j) => j === 2 || j === 5 || ((j === 0 || j === 7) && i % 6 === 0),
    },
  },
  {
    R: 0.32,
    rim: 0.218,
    w: 0.28,
    text: 'YONAKI RS-R',
    under: '255/40R17 COMPETITION',
    colour: '#ffd23a',
    stripe: '#ffd23a',
    tread: { u: [-1, -0.62, -0.57, 0, 0.57, 0.62, 1], depth: 0.006, cut: (u, i, j) => (j === 1 || j === 4) && i % 10 < 4 },
  },
];
/** x: the prototype, level 3 with other lettering */
export function tyres(m, level, x) {
  const s = x ? { ...SPEC[level], text: 'YONAKI ZERO', under: '255/40R17 PROTOTYPE', colour: '#c79bff', stripe: '#a45cff' } : SPEC[level],
    sidewall = wall(x ? 'x' : level, s.text, s.under, s.colour, s.stripe);
  const one = (x, z) => {
    tyre(m, x, z, { ...s, sidewall });
    barrel(m, x, s.R, z, s.rim, s.w);
    const face = z - s.w / 2 + 0.006;
    level === 0 ? steelWheel(m, x, s.R, face, s.rim) : alloyWheel(m, x, s.R, face, s.rim, [0, 8, 6, 5][level]);
  };
  if (level < 3) {
    m.move(0, 0, 0, -0.38);
    one(0, 0);
    m.pop();
    return;
  }
  for (const side of [-1, 1]) {
    m.move(side * 0.34, 0, side * 0.05, side * 0.3 - 0.2);
    one(0, 0);
    m.pop();
  }
}
