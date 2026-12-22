// The engine: an inline four on a stand. Crank along x, belts at -x, exhaust to -z (the good side), intake to +z and up.
import {
  TAU,
  fin,
  box,
  pad,
  turn,
  rod,
  along,
  bolt,
  bolts,
  sweep,
  clamp,
  braid,
  beam,
  castor,
  word,
  print,
  carbon,
  uvAt,
  inked,
} from './kit.js';

const CYL = [-0.18, -0.06, 0.06, 0.18];

function stand(m, level) {
  const paint = level === 3 ? 'black' : 'red';
  for (const x of [-0.24, 0.27]) {
    beam(m, [x, 0.09, -0.3], [x, 0.09, 0.3], 0.042, paint);
    for (const z of [-0.29, 0.29]) castor(m, x, z, 0.033);
    // an upright up to the engine mount, with its brace
    for (const s of [-1, 1]) {
      beam(m, [x, 0.09, s * 0.2], [x, 0.33, s * 0.175], 0.035, paint);
      beam(m, [x, 0.33, s * 0.175], [x, 0.34, s * 0.125], 0.035, paint);
      box(m, x, 0.345, s * 0.13, 0.07, 0.04, 0.035, 0.008);
      if (level < 3) bolt(m, [x + Math.sign(x) * 0.035, 0.345, s * 0.13], x < 0 ? '-x' : 'x', 0.01);
    }
  }
  beam(m, [-0.24, 0.09, 0.02], [0.27, 0.09, 0.02], 0.042, paint);
}
function block(m, level) {
  const race = level === 3,
    body = race ? 'alloy' : 'castDark';
  // sump: deep and finned on the road engine, a shallow ribbed pan when the oil lives in a tank
  fin(m, race ? 'alloy' : 'black');
  if (race) {
    box(m, 0, 0.29, 0, 0.53, 0.06, 0.24, 0.012);
    for (const x of [-0.18, -0.06, 0.06, 0.18]) box(m, x, 0.258, 0, 0.018, 0.02, 0.22, 0.004);
  } else {
    box(m, 0.02, 0.29, 0, 0.5, 0.07, 0.22, 0.02);
    box(m, 0.11, 0.235, 0, 0.26, 0.07, 0.19, 0.025);
    bolt(m, [0.245, 0.23, 0], 'x', 0.012);
  }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) bolt(m, [-0.23 + i * 0.23, 0.324, s * 0.122], '-y', 0.007);
  // block, with the cylinders showing as swellings and a flange top and bottom
  fin(m, body);
  box(m, 0, 0.445, 0, 0.53, 0.23, 0.23, 0.018);
  box(m, 0, 0.335, 0, 0.56, 0.024, 0.26, 0.006);
  box(m, 0, 0.562, 0, 0.555, 0.018, 0.25, 0.005);
  for (const x of CYL) for (const s of [-1, 1]) box(m, x, 0.455, s * 0.105, 0.085, 0.17, 0.05, 0.022);
  if (race) {
    // machined webbing and cap screws: a bare race block
    fin(m, 'polish');
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) for (const s of [-1, 1]) box(m, x, 0.45, s * 0.126, 0.014, 0.2, 0.022, 0.004);
    for (const x of [-0.24, 0, 0.24]) for (const s of [-1, 1]) bolt(m, [x, 0.38, s * 0.136], s < 0 ? '-z' : 'z', 0.009);
  } else for (const x of [-0.12, 0, 0.12]) bolt(m, [x, 0.4, -0.115], '-z', 0.016, 'brass');
  // gearbox face at +x with its bolt ring, and the flywheel
  fin(m, body);
  turn(
    m,
    [0.265, 0.43, 0],
    'x',
    [
      [0, 0],
      [0.13, 0],
      [0.13, 0.024],
      [0, 0.024],
    ],
    14,
  );
  fin(m, 'steel');
  turn(
    m,
    [0.29, 0.43, 0],
    'x',
    [
      [0.115, 0],
      [0.115, 0.022],
      [0.098, 0.022],
      [0.098, 0.012],
      [0.035, 0.012],
      [0, 0.03],
    ],
    14,
  );
  for (let i = 0; i < 4; i++)
    bolt(m, [0.302, 0.43 + Math.cos((i / 4) * TAU) * 0.055, Math.sin((i / 4) * TAU) * 0.055], 'x', 0.009, 'black');
  // cylinder head, gasket line, and the oil filter
  fin(m, 'dark');
  box(m, 0, 0.575, 0, 0.54, 0.01, 0.238, 0.003);
  fin(m, race ? 'alloy' : 'cast');
  box(m, 0, 0.635, 0, 0.54, 0.11, 0.22, 0.02);
  if (!race) for (const x of CYL) for (const s of [-1, 1]) bolt(m, [x + 0.055, 0.6, s * 0.11], s < 0 ? '-z' : 'z', 0.008);
  turn(
    m,
    [0.17, 0.4, 0.115],
    'z',
    [
      [0, 0],
      [0.03, 0],
      [0.04, 0.012],
      [0.04, 0.09],
      [0, 0.1],
    ],
    12,
  );
}
/** A toothed or flat belt round pulleys, drawn as a flat band just behind their faces */
function belt(m, x, pts, w) {
  sweep(
    m,
    pts.map(([y, z]) => [x, y, z]),
    w,
    { closed: true, seg: 3, n: 28 },
  );
}
function front(m, level) {
  // pulleys face -x
  const x = -0.305,
    face = (y, z, r, finish, spokes) => {
      fin(m, finish);
      turn(
        m,
        [x, y, z],
        'x',
        [
          [0, -0.012],
          [r * 0.6, -0.004],
          [r * 0.68, -0.014],
          [r, -0.014],
          [r - 0.007, 0],
          [r, 0.014],
          [0, 0.014],
        ],
        10,
      );
      fin(m, 'dark');
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * TAU + 0.4;
        turn(
          m,
          [x - 0.0075, y + Math.cos(a) * r * 0.4, z + Math.sin(a) * r * 0.4],
          'x',
          [
            [0, 0],
            [r * 0.13, 0.001],
          ],
          4,
        );
      }
      bolt(m, [x - 0.008, y, z], '-x', 0.012, 'black');
    };
  fin(m, level === 3 ? 'gold' : 'satin');
  box(m, -0.275, 0.48, 0, 0.022, 0.3, 0.2, 0.01);
  const crank = level === 3 ? 'gold' : 'steel',
    cam = level >= 2 ? (level === 3 ? 'gold' : 'anoBlue') : 'alloy';
  face(0.38, 0, 0.07, crank, 5);
  face(0.63, -0.055, 0.052, cam, 5);
  face(0.63, 0.055, 0.052, cam, 5);
  face(0.5, 0.012, 0.035, 'steel', 3);
  fin(m, 'belt');
  belt(
    m,
    x + 0.002,
    [
      [0.311, 0],
      [0.33, -0.05],
      [0.48, -0.09],
      [0.64, -0.108],
      [0.683, -0.055],
      [0.66, 0],
      [0.683, 0.055],
      [0.64, 0.108],
      [0.49, 0.07],
      [0.36, 0.065],
    ],
    0.008,
  );
  // alternator on its bracket, with cooling slots, and the second belt
  fin(m, 'alloy');
  turn(
    m,
    [-0.245, 0.43, -0.17],
    'x',
    [
      [0, 0],
      [0.05, 0],
      [0.062, 0.016],
      [0.062, 0.035],
      [0.056, 0.035],
      [0.056, 0.075],
      [0.062, 0.075],
      [0.062, 0.095],
      [0.045, 0.11],
      [0, 0.11],
    ],
    12,
  );
  fin(m, 'dark');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    box(m, -0.19, 0.43 + Math.cos(a) * 0.054, -0.17 + Math.sin(a) * 0.054, 0.04, 0.009, 0.009, 0.002);
  }
  beam(m, [-0.22, 0.37, -0.11], [-0.22, 0.385, -0.16], 0.025, 'steel');
  fin(m, 'steel');
  turn(
    m,
    [-0.29, 0.43, -0.17],
    'x',
    [
      [0, 0],
      [0.03, 0],
      [0.023, 0.009],
      [0.03, 0.018],
      [0.012, 0.02],
      [0.012, 0.045],
    ],
    12,
  );
  bolt(m, [-0.29, 0.43, -0.17], '-x', 0.012);
  fin(m, 'belt');
  belt(
    m,
    -0.28,
    [
      [0.38, -0.205],
      [0.46, -0.19],
      [0.445, -0.1],
      [0.4, 0.02],
      [0.34, 0.045],
      [0.33, -0.04],
    ],
    0.0075,
  );
}
const PORT = x => [x, 0.625, -0.11];
/** The log manifold the car left the works with: iron, with half a heat shield */
function log(m) {
  fin(m, 'rust');
  sweep(
    m,
    [
      [-0.2, 0.575, -0.19],
      [0.0, 0.565, -0.2],
      [0.19, 0.575, -0.19],
    ],
    0.034,
    { seg: 10 },
  );
  for (const x of CYL) {
    fin(m, 'rust');
    sweep(m, [PORT(x), [x, 0.62, -0.165], [x * 0.95, 0.575, -0.19]], 0.026, { seg: 8, caps: false });
    fin(m, 'iron');
    box(m, x, 0.625, -0.116, 0.07, 0.07, 0.014, 0.006);
    bolts(
      m,
      [
        [x - 0.028, 0.65, -0.122],
        [x + 0.028, 0.6, -0.122],
      ],
      '-z',
      0.007,
      'rust',
    );
  }
  fin(m, 'rust');
  sweep(
    m,
    [
      [0.12, 0.565, -0.2],
      [0.21, 0.5, -0.21],
      [0.23, 0.38, -0.2],
      [0.25, 0.22, -0.18],
    ],
    0.032,
    { seg: 10 },
  );
  fin(m, 'steel');
  box(m, -0.03, 0.62, -0.215, 0.33, 0.055, 0.012, 0.005);
  for (const x of [-0.14, -0.03, 0.08]) {
    fin(m, 'satin');
    box(m, x, 0.62, -0.223, 0.07, 0.012, 0.006, 0.002);
    bolt(m, [x + 0.04, 0.6, -0.222], '-z', 0.006, 'rust');
  }
}
/** Four tubes of equal length into one: big ones for the race engine */
function header(m, level) {
  const race = level === 3,
    r = race ? 0.033 : 0.022,
    reach = race ? 0.35 : 0.26,
    low = race ? 0.3 : 0.36,
    ex = 0.24;
  CYL.forEach((x, i) => {
    const c = [ex - 0.08 + (i % 2) * r * 1.7, low + (i < 2 ? r * 1.7 : 0), -0.22 - (i % 2) * 0.01];
    const heat = (k, j, t) =>
      race ? (t < 0.16 ? 'gold' : t < 0.3 ? 'purpled' : t < 0.46 ? 'blued' : 'titan') : t < 0.2 ? 'titan' : 'chrome';
    sweep(
      m,
      [
        PORT(x),
        [x, 0.632, -0.17],
        [x + (ex - 0.1 - x) * 0.12, 0.59, -reach + i * 0.006],
        [x + (c[0] - x) * 0.55, 0.45, -reach - 0.005],
        [c[0] - 0.05, c[1], c[2] - 0.02],
        c,
      ],
      r,
      { seg: 6, n: 14, col: heat, caps: false },
    );
    fin(m, race ? 'gold' : 'steel');
    box(m, x, 0.628, -0.117, r * 3, r * 3, 0.016, 0.01);
    bolts(
      m,
      [
        [x - r * 1.25, 0.628 + r * 1.25, -0.124],
        [x + r * 1.25, 0.628 - r * 1.25, -0.124],
      ],
      '-z',
      0.007,
      'black',
    );
  });
  // the collector and its tail
  const y = low + r * 0.85;
  fin(m, race ? 'titan' : 'chrome');
  turn(
    m,
    [ex - 0.09, y, -0.225],
    'x',
    [
      [0, 0],
      [r * 2.1, 0],
      [r * 2.1, 0.03],
      [r * 1.35, 0.11],
      [r * 1.35, 0.17],
    ],
    9,
  );
  turn(
    m,
    [ex + 0.08, y, -0.225],
    'x',
    [
      [r * 1.35, 0],
      [r * 1.75, 0],
      [r * 1.75, 0.014],
      [r * 1.35, 0.014],
      [r * 1.35, 0.1],
      [r * 1.5, 0.108],
      [r * 1.5, 0.12],
      [r * 1.15, 0.12],
      [r * 1.15, 0.09],
    ],
    9,
  );
  fin(m, 'dark');
  turn(
    m,
    [ex + 0.17, y, -0.225],
    'x',
    [
      [0, 0],
      [r * 1.15, 0.001],
    ],
    9,
  );
}
function cover(m, level) {
  if (level === 2) {
    // red crackle: the finish is speckled, the ribs and letters are polished
    m.set('#a80e16', 0, 0.3);
  } else if (level === 3) inked(m, 0.85);
  else fin(m, level ? 'polish' : 'cast');
  const rect = level === 3 ? carbon() : null,
    s = m.p.length / 3;
  pad(m, 0, 0.713, 0, 0.52, 0.055, 0.2, 0.026, 1);
  if (rect)
    for (let i = s; i < m.p.length / 3; i++) {
      const [u, v] = uvAt(rect, (m.p[i * 3] + 0.27) / 0.54, (m.p[i * 3 + 2] + 0.11 + m.p[i * 3 + 1] - 0.69) / 0.3);
      m.u[i * 2] = u;
      m.u[i * 2 + 1] = v;
    }
  for (let i = 0; i < 4; i++)
    for (const sz of [-1, 1]) bolt(m, [-0.23 + i * 0.153, 0.692, sz * 0.101], 'y', 0.0075, level === 3 ? 'gold' : 'chrome');
  if (level === 0) {
    fin(m, 'cast');
    box(m, 0, 0.744, 0, 0.46, 0.014, 0.12, 0.006);
    print(m, word('KAZE 1600', { fg: '#2a2830', bg: '#a8a6ae', size: 24 }), [0.02, 0.752, -0.008], 0.2, 'top', 0.3);
  } else {
    fin(m, level === 1 ? 'chrome' : level === 2 ? 'polish' : 'gold');
    for (const z of [-0.058, 0.058]) box(m, 0.03, 0.742, z, 0.4, 0.012, 0.016, 0.004);
    const [fg, bg] = level === 2 ? ['#f4f0f8', '#8a0a12'] : level === 3 ? ['#f0c860', '#15151c'] : ['#181820', '#c8c8d0'];
    fin(m, level === 3 ? 'gold' : 'chrome');
    box(m, 0.03, 0.744, 0, 0.3, 0.012, 0.074, 0.003);
    print(
      m,
      word(level === 1 ? 'KAZE 16V' : level === 2 ? '夜鷹 16 VALVE' : '夜鷹 RACING', { fg, bg, size: 32 }),
      [0.03, 0.7515, 0],
      0.27,
      'top',
      0.7,
    );
  }
  // oil filler
  fin(m, level === 3 ? 'gold' : level === 2 ? 'chrome' : 'black');
  turn(
    m,
    [-0.21, 0.738, 0],
    'y',
    [
      [0, 0],
      [0.026, 0],
      [0.026, 0.01],
      [0.033, 0.012],
      [0.033, 0.028],
      [0.024, 0.032],
      [0, 0.032],
    ],
    10,
  );
}
function leads(m, level) {
  if (level === 3) {
    // a coil on every plug, and a loom joining them
    for (const x of CYL) {
      fin(m, 'satin');
      box(m, x + 0.01, 0.752, -0.055, 0.04, 0.03, 0.04, 0);
      fin(m, 'anoRed');
      box(m, x + 0.01, 0.77, -0.055, 0.03, 0.01, 0.028, 0.003);
    }
    fin(m, 'black');
    sweep(
      m,
      [
        [-0.17, 0.768, -0.055],
        [-0.05, 0.775, -0.05],
        [0.07, 0.768, -0.055],
        [0.19, 0.775, -0.05],
        [0.27, 0.72, -0.02],
        [0.3, 0.6, 0.06],
      ],
      0.008,
      { seg: 6 },
    );
    return;
  }
  const c = level === 2 ? 'anoBlue' : level === 1 ? 'red' : 'black';
  // distributor at the back of the head
  fin(m, 'satin');
  turn(
    m,
    [0.265, 0.65, -0.02],
    'x',
    [
      [0, 0],
      [0.038, 0],
      [0.038, 0.035],
      [0.048, 0.04],
      [0.042, 0.075],
      [0, 0.082],
    ],
    10,
  );
  CYL.forEach((x, i) => {
    fin(m, 'black');
    turn(
      m,
      [x + 0.045, 0.73, -0.03],
      'y',
      [
        [0, 0],
        [0.016, 0],
        [0.012, 0.035],
        [0, 0.04],
      ],
      6,
    );
    fin(m, c);
    sweep(
      m,
      [
        [x + 0.045, 0.765, -0.03],
        [x + 0.07, 0.8 + i * 0.006, -0.045],
        [0.25, 0.785 + i * 0.008, -0.05 + i * 0.012],
        [0.34, 0.71, -0.045 + i * 0.016],
      ],
      0.0065,
      { seg: 5, n: 8 },
    );
  });
}
function intake(m, level) {
  if (level < 2) {
    // runners down into a plenum on the far side
    const shine = level ? 'polish' : 'satin';
    for (const x of CYL) {
      fin(m, level ? 'chrome' : 'cast');
      sweep(
        m,
        [
          [x, 0.63, 0.11],
          [x, 0.66, 0.17],
          [x, 0.73, 0.2],
          [x, 0.775, 0.16],
        ],
        level ? 0.028 : 0.026,
        { seg: 8, n: 7, caps: false },
      );
      box(m, x, 0.628, 0.117, 0.068, 0.068, 0.016, 0.008);
    }
    fin(m, shine);
    turn(
      m,
      [-0.24, 0.79, 0.13],
      'x',
      [
        [0, 0],
        [0.035, 0],
        [0.05, 0.015],
        [0.05, 0.465],
        [0.035, 0.48],
        [0, 0.48],
      ],
      14,
    );
    if (level) {
      fin(m, 'chrome');
      for (const x of [-0.12, 0, 0.12])
        turn(
          m,
          [x - 0.006, 0.79, 0.13],
          'x',
          [
            [0.05, 0],
            [0.056, 0.002],
            [0.056, 0.012],
            [0.05, 0.014],
          ],
          14,
        );
      print(m, word('KAZE', { fg: '#181820', bg: '#c8c8d0', size: 24 }), [0.06, 0.8403, 0.13], 0.12, 'top', 0.7);
      // a polished pipe out past the belt end to a pleated cone
      fin(m, 'chrome');
      const c = sweep(
        m,
        [
          [-0.23, 0.79, 0.13],
          [-0.32, 0.79, 0.11],
          [-0.37, 0.77, 0.03],
          [-0.385, 0.765, -0.03],
        ],
        0.036,
        { seg: 10, n: 10, caps: false },
      );
      fin(m, 'blue');
      sweep(m, [c.getPointAt(0.62).toArray(), c.getPointAt(0.76).toArray()], 0.04, { seg: 10, n: 2, caps: false });
      clamp(m, c, 0.645, 0.04);
      clamp(m, c, 0.735, 0.04);
      cone(m, [-0.385, 0.765, -0.03], [-0.4, 0.755, -0.18], 0.078);
    } else {
      // corrugated rubber duct and the plastic filter box
      fin(m, 'rubber');
      sweep(
        m,
        [
          [-0.23, 0.79, 0.13],
          [-0.32, 0.8, 0.11],
          [-0.37, 0.79, 0.02],
          [-0.37, 0.76, -0.04],
        ],
        0.038,
        { seg: 8, ribbed: 0.016 },
      );
      fin(m, 'plastic');
      box(m, -0.37, 0.735, -0.1, 0.11, 0.09, 0.13, 0.015);
      box(m, -0.37, 0.782, -0.1, 0.118, 0.012, 0.138, 0.004);
      for (let i = 0; i < 4; i++) box(m, -0.37, 0.791, -0.14 + i * 0.027, 0.09, 0.008, 0.009, 0.002);
      beam(m, [-0.34, 0.69, -0.08], [-0.27, 0.62, -0.07], 0.018, 'steel');
    }
    return;
  }
  // four throttle bodies and open trumpets, up and out
  CYL.forEach(x => {
    fin(m, level === 3 ? 'alloy' : 'cast');
    sweep(
      m,
      [
        [x, 0.63, 0.1],
        [x, 0.655, 0.17],
        [x, 0.695, 0.205],
      ],
      0.032,
      { seg: 8, n: 4, caps: false },
    );
    box(m, x, 0.628, 0.117, 0.075, 0.075, 0.016, 0.008);
    fin(m, level === 3 ? 'alloy' : 'polish');
    along(m, [x, 0.69, 0.202], [x, 0.76, 0.232], L => {
      turn(
        m,
        [0, 0, 0],
        'x',
        [
          [0.036, 0],
          [0.04, 0.005],
          [0.04, L],
          [0.036, L],
        ],
        10,
      );
      bolt(m, [L / 2, 0, -0.038], '-z', 0.008, 'brass');
    });
    // the bell: outside, rolled lip, and inside
    fin(m, level === 3 ? 'gold' : 'chrome');
    along(m, [x, 0.755, 0.23], [x, 0.905, 0.292], L => {
      turn(
        m,
        [0, 0, 0],
        'x',
        [
          [0.034, 0],
          [0.034, L * 0.45],
          [0.038, L * 0.7],
          [0.046, L * 0.88],
          [0.057, L * 0.99],
          [0.05, L * 1.02],
        ],
        12,
        false,
      );
      fin(m, level === 3 ? 'brass' : 'satin');
      turn(
        m,
        [0, 0, 0],
        'x',
        [
          [0.05, L * 1.02],
          [0.036, L * 0.8],
          [0, L * 0.45],
        ],
        10,
        false,
      );
    });
  });
  // linkage shaft and fuel rail
  fin(m, 'steel');
  rod(m, [-0.24, 0.74, 0.265], [0.24, 0.74, 0.265], 0.007, 8);
  fin(m, level === 3 ? 'anoBlue' : 'anoRed');
  rod(m, [-0.22, 0.69, 0.14], [0.22, 0.69, 0.14], 0.016, 10);
  braid(
    m,
    [
      [-0.22, 0.69, 0.14],
      [-0.31, 0.69, 0.13],
      [-0.34, 0.6, 0.15],
      [-0.2, 0.48, 0.17],
      [-0.05, 0.44, 0.15],
    ],
    0.011,
  );
  if (level === 3) {
    // carbon tray under the trumpets
    const rect = carbon();
    inked(m, 0.85);
    const a = [-0.26, 0.738, 0.19],
      b = [0.26, 0.738, 0.19],
      c = [0.26, 0.82, 0.3],
      d = [-0.26, 0.82, 0.3];
    m.quad(a, d, c, b, rect.uv);
    m.quad(a, b, c, d, rect.uv);
  }
}
/** A pleated cone filter from a to b, with its chrome cap */
export function cone(m, a, b, r) {
  along(m, a, b, L => {
    fin(m, 'chrome');
    turn(
      m,
      [0, 0, 0],
      'x',
      [
        [0, 0],
        [r * 0.62, 0],
        [r * 0.62, L * 0.1],
        [r * 1.04, L * 0.12],
      ],
      14,
    );
    const n = 22,
      y0 = L * 0.12,
      y1 = L * 0.9;
    for (let i = 0; i < n; i++) {
      const p = (k, R, x) => [x, Math.cos((k / n) * TAU) * R, Math.sin((k / n) * TAU) * R],
        A = [p(i, r, y0), p(i + 0.5, r * 1.09, y0), p(i + 1, r, y0)],
        B = [p(i, r * 0.72, y1), p(i + 0.5, r * 0.79, y1), p(i + 1, r * 0.72, y1)];
      fin(m, 'anoRed');
      m.quad(A[0], A[1], B[1], B[0]);
      fin(m, 'red');
      m.quad(A[1], A[2], B[2], B[1]);
    }
    fin(m, 'chrome');
    turn(
      m,
      [y1, 0, 0],
      'x',
      [
        [r * 0.82, 0],
        [r * 0.8, L * 0.07],
        [r * 0.55, L * 0.1],
        [0, L * 0.1],
      ],
      14,
    );
    turn(
      m,
      [y1 + L * 0.1, 0, 0],
      'x',
      [
        [0, 0],
        [r * 0.3, 0.001],
        [r * 0.2, 0.012],
        [0, 0.012],
      ],
      6,
    );
  });
}
function drySump(m) {
  // the tank stands behind the flywheel on its own bracket
  fin(m, 'polish');
  turn(
    m,
    [0.39, 0.22, 0.06],
    'y',
    [
      [0, 0],
      [0.05, 0],
      [0.066, 0.016],
      [0.066, 0.4],
      [0.05, 0.43],
      [0, 0.44],
    ],
    12,
  );
  fin(m, 'gold');
  for (const y of [0.29, 0.56])
    turn(
      m,
      [0.39, y, 0.06],
      'y',
      [
        [0.066, 0],
        [0.072, 0.003],
        [0.072, 0.022],
        [0.066, 0.025],
      ],
      12,
    );
  turn(
    m,
    [0.39, 0.66, 0.06],
    'y',
    [
      [0, 0],
      [0.028, 0],
      [0.028, 0.02],
      [0.018, 0.028],
      [0, 0.028],
    ],
    8,
  );
  print(m, word('OIL', { fg: '#f0c860', bg: '#15151c', size: 24 }), [0.39, 0.45, -0.0075], 0.07, 'front', 0.6);
  beam(m, [0.27, 0.1, 0.06], [0.39, 0.22, 0.06], 0.035, 'black');
  // three-stage pump on the sump side, driven off the crank, with its lines
  fin(m, 'gold');
  for (const x of [-0.19, -0.12, -0.05]) box(m, x, 0.33, -0.155, 0.062, 0.075, 0.07, 0);
  for (const x of [-0.19, -0.12, -0.05]) bolt(m, [x, 0.33, -0.19], '-z', 0.011, 'black');
  fin(m, 'steel');
  rod(m, [-0.26, 0.33, -0.155], [-0.22, 0.33, -0.155], 0.012);
  braid(
    m,
    [
      [-0.19, 0.29, -0.18],
      [-0.17, 0.17, -0.24],
      [0.05, 0.15, -0.23],
      [0.3, 0.17, -0.12],
      [0.38, 0.23, 0.0],
    ],
    0.016,
    undefined,
    8,
  );
  braid(
    m,
    [
      [-0.05, 0.29, -0.18],
      [0.02, 0.21, -0.27],
      [0.25, 0.23, -0.3],
      [0.45, 0.4, -0.1],
      [0.43, 0.6, 0.02],
    ],
    0.013,
    ['anoRed', 'anoBlue'],
    8,
  );
  // gold foil over the block behind the headers
  fin(m, 'gold');
  box(m, 0.04, 0.54, -0.126, 0.42, 0.045, 0.006, 0.002);
}
export function engine(m, level) {
  stand(m, level);
  block(m, level);
  front(m, level);
  cover(m, level);
  leads(m, level);
  intake(m, level);
  if (level === 0) log(m);
  else header(m, level);
  if (level === 3) drySump(m);
}
