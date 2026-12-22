// What holds the car up and stops it: struts and arms, discs and calipers.
import { TAU, PI, fin, box, turn, rod, bolt, circle, sweep, coil, cut, sector, braid, word, print, tile, ringFace, along } from './kit.js';

// ---------- suspension ----------
/** The puck a strut stands in */
function puck(m, x, z) {
  fin(m, 'satin');
  turn(
    m,
    [x, 0, z],
    'y',
    [
      [0.098, 0],
      [0.098, 0.016],
      [0.082, 0.028],
      [0.045, 0.028],
      [0.045, 0.02],
      [0, 0.02],
    ],
    20,
  );
}
/** Lower eye: a fork and a rubber or ball bush with its bolt */
function eye(m, x, z, finish, joint) {
  fin(m, finish);
  for (const s of [-1, 1]) box(m, x + s * 0.032, 0.065, z, 0.016, 0.085, 0.052, 0.006);
  box(m, x, 0.11, z, 0.08, 0.026, 0.056, 0.008);
  fin(m, joint);
  rod(m, [x - 0.028, 0.055, z], [x + 0.028, 0.055, z], 0.019, 12);
  bolt(m, [x + 0.04, 0.055, z], 'x', 0.013, 'chrome');
  bolt(m, [x - 0.04, 0.055, z], '-x', 0.013, 'chrome');
}
function studs(m, x, y, z, R, finish = 'chrome') {
  for (const p of circle([x, y, z], 'y', R, 3, -PI / 2)) {
    fin(m, finish);
    rod(m, p, [p[0], y + 0.036, p[2]], 0.0065, 6);
    bolt(m, p, 'y', 0.009, 'steel');
  }
}
/** A body threaded from y0 to y1 */
function thread(m, x, z, y0, y1, r) {
  const n = Math.round((y1 - y0) / 0.009),
    prof = [[0, 0]];
  for (let i = 0; i < n; i++) prof.push([r, (i / n) * (y1 - y0)], [r * 1.1, ((i + 0.5) / n) * (y1 - y0)]);
  prof.push([r, y1 - y0], [0, y1 - y0]);
  turn(m, [x, y0, z], 'y', prof, 14);
}
/** A knurled ring nut with its notches */
function ring(m, x, y, z, r, finish) {
  fin(m, finish);
  turn(
    m,
    [x, y, z],
    'y',
    [
      [r * 0.7, 0],
      [r * 0.94, 0],
      [r, 0.004],
      [r, 0.02],
      [r * 0.94, 0.024],
      [r * 0.7, 0.024],
    ],
    20,
  );
  fin(m, 'dark');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.2;
    box(m, x + Math.cos(a) * r, y + 0.012, z + Math.sin(a) * r, 0.009, 0.014, 0.009, 0);
  }
}
function factoryStrut(m, x, z) {
  puck(m, x, z);
  eye(m, x, z, 'black', 'rubber');
  fin(m, 'black');
  turn(
    m,
    [x, 0.12, z],
    'y',
    [
      [0, 0],
      [0.042, 0],
      [0.042, 0.25],
      [0.034, 0.27],
      [0.018, 0.275],
      [0, 0.275],
    ],
    18,
  );
  // spring seat, stamped
  turn(
    m,
    [x, 0.215, z],
    'y',
    [
      [0.042, 0],
      [0.098, 0.022],
      [0.104, 0.038],
      [0.088, 0.032],
      [0.042, 0.018],
    ],
    24,
  );
  fin(m, 'chrome');
  rod(m, [x, 0.38, z], [x, 0.63, z], 0.015, 10);
  // gaiter
  fin(m, 'rubber');
  const g = [];
  for (let i = 0; i < 8; i++) g.push([0.026, i * 0.02], [0.038, i * 0.02 + 0.01]);
  turn(m, [x, 0.42, z], 'y', [...g, [0.026, 0.16]], 14);
  coil(m, [x, 0.245, z], [x, 0.625, z], 0.078, 0.0095, 6.2, 'satin', 6, 16);
  fin(m, 'black');
  turn(
    m,
    [x, 0.622, z],
    'y',
    [
      [0.02, 0],
      [0.098, 0],
      [0.104, 0.014],
      [0.092, 0.026],
      [0.05, 0.03],
    ],
    24,
  );
  fin(m, 'rubber');
  turn(
    m,
    [x, 0.648, z],
    'y',
    [
      [0.066, 0],
      [0.066, 0.018],
      [0.045, 0.028],
      [0, 0.028],
    ],
    20,
  );
  studs(m, x, 0.672, z, 0.045, 'steel');
  print(m, word('純正', { fg: '#181820', bg: '#c8c4b8', size: 24 }), [x, 0.17, z - 0.0435], 0.05, 'front', 0.2);
}
function lowered(m, x, z) {
  puck(m, x, z);
  eye(m, x, z, 'black', 'yellow');
  fin(m, 'alloy');
  turn(
    m,
    [x, 0.12, z],
    'y',
    [
      [0, 0],
      [0.044, 0],
      [0.044, 0.19],
      [0.03, 0.21],
      [0, 0.21],
    ],
    18,
  );
  fin(m, 'black');
  turn(
    m,
    [x, 0.17, z],
    'y',
    [
      [0.044, 0],
      [0.1, 0.016],
      [0.106, 0.032],
      [0.09, 0.028],
      [0.044, 0.016],
    ],
    24,
  );
  fin(m, 'chrome');
  rod(m, [x, 0.3, z], [x, 0.46, z], 0.017, 10);
  fin(m, 'yellow');
  turn(
    m,
    [x, 0.33, z],
    'y',
    [
      [0.018, 0],
      [0.038, 0.008],
      [0.028, 0.026],
      [0.038, 0.044],
      [0.018, 0.054],
    ],
    14,
    false,
  );
  coil(m, [x, 0.197, z], [x, 0.455, z], 0.078, 0.0145, 4.6, 'red', 8, 18);
  fin(m, 'black');
  turn(
    m,
    [x, 0.452, z],
    'y',
    [
      [0.02, 0],
      [0.1, 0],
      [0.106, 0.014],
      [0.092, 0.026],
      [0.05, 0.03],
    ],
    24,
  );
  studs(m, x, 0.484, z, 0.05, 'steel');
  print(m, word('NAGI', { fg: '#f8f0f0', bg: '#a0101c', size: 24 }), [x, 0.15, z - 0.0455], 0.064, 'front', 0.6);
}
function coilover(m, x, z, { body, spring, nut, top, height = 0.56 }) {
  puck(m, x, z);
  eye(m, x, z, body === 'gold' ? 'polish' : 'alloy', 'chrome');
  fin(m, body);
  thread(m, x, z, 0.12, 0.34, 0.038);
  ring(m, x, 0.15, z, 0.06, nut);
  ring(m, x, 0.215, z, 0.068, nut);
  ring(m, x, 0.24, z, 0.068, nut);
  fin(m, 'chrome');
  rod(m, [x, 0.34, z], [x, height, z], 0.015, 10);
  fin(m, 'steel');
  turn(
    m,
    [x, 0.264, z],
    'y',
    [
      [0.038, 0],
      [0.084, 0],
      [0.084, 0.012],
      [0.05, 0.02],
    ],
    24,
  );
  coil(m, [x, 0.276, z], [x, height - 0.046, z], 0.064, 0.0115, 7, spring, 7, 16);
  fin(m, nut);
  turn(
    m,
    [x, height - 0.047, z],
    'y',
    [
      [0.02, 0],
      [0.084, 0],
      [0.084, 0.014],
      [0.04, 0.018],
    ],
    24,
  );
  // pillow-ball top mount
  fin(m, top);
  m.move(x, height - 0.018, z);
  m.move(0, 0, 0, 0, -PI / 2);
  cut(
    m,
    circle([0, 0, 0], 'z', 0.094, 6, PI / 6).map(p => [p[0], p[1]]),
    0.022,
    [{ x: 0, y: 0, r: 0.026 }],
    0.006,
  );
  m.pop();
  m.pop();
  fin(m, 'chrome');
  turn(
    m,
    [x, height - 0.03, z],
    'y',
    [
      [0.016, 0],
      [0.026, 0.01],
      [0.026, 0.026],
      [0.014, 0.036],
      [0, 0.036],
    ],
    14,
    false,
  );
  bolt(m, [x, height + 0.004, z], 'y', 0.015, 'gold');
  studs(m, x, height - 0.006, z, 0.066);
  return height;
}
/** A spring label on the body */
const tag = (m, x, z, fg, bg) => print(m, word('NAGI', { fg, bg, size: 24 }), [x, 0.19, z - 0.043], 0.062, 'front', 0.7);
/** A heim joint: eye, ball and its threaded neck, pointing from the ball at p towards q */
function joint(m, p, q, finish) {
  fin(m, 'chrome');
  turn(
    m,
    [p[0], p[1] - 0.018, p[2]],
    'y',
    [
      [0.012, 0],
      [0.028, 0.006],
      [0.031, 0.018],
      [0.028, 0.03],
      [0.012, 0.036],
    ],
    14,
  );
  bolt(m, [p[0], p[1] + 0.018, p[2]], 'y', 0.012, 'gold');
  const d = q.map((v, i) => v - p[i]),
    L = Math.hypot(...d),
    at = t => p.map((v, i) => v + (d[i] / L) * t);
  fin(m, 'steel');
  rod(m, at(0.025), at(0.085), 0.009, 8);
  fin(m, finish);
  along(m, at(0.062), at(0.078), l =>
    turn(
      m,
      [0, 0, 0],
      'x',
      [
        [0, 0],
        [0.017, 0],
        [0.017, l],
        [0, l],
      ],
      6,
    ),
  );
}
function arm(m) {
  const y = 0.034,
    A = [-0.25, y, -0.16],
    B = [0.25, y, -0.16],
    C = [0.02, y, -0.34];
  for (const [p, q] of [
    [A, C],
    [B, C],
    [C, [0.02, y, -0.16]],
  ]) {
    joint(m, p, q, 'anoBlue');
  }
  const M = [0.02, y, -0.29];
  fin(m, 'gold');
  const near = (p, q, t) => {
    const d = q.map((v, i) => v - p[i]),
      L = Math.hypot(...d);
    return p.map((v, i) => v + (d[i] / L) * t);
  };
  rod(m, near(A, C, 0.08), M, 0.019, 10);
  rod(m, near(B, C, 0.08), M, 0.019, 10);
  rod(m, M, near(C, M, 0.06), 0.024, 10);
  rod(m, near(A, C, 0.13), near(B, C, 0.13), 0.013, 8);
}
export function suspension(m, level) {
  if (level === 0) return factoryStrut(m, 0, 0);
  if (level === 1) return lowered(m, 0, 0);
  if (level === 2) {
    coilover(m, 0, 0, { body: 'alloy', spring: 'teal', nut: 'anoBlue', top: 'polish' });
    tag(m, 0, 0, '#e8fffc', '#08564e');
    return;
  }
  const x = -0.05;
  const h = coilover(m, x, 0, { body: 'gold', spring: 'white', nut: 'anoRed', top: 'gold', height: 0.6 });
  // remote reservoir beside it on its own post
  const rx = 0.17;
  fin(m, 'satin');
  turn(
    m,
    [rx, 0, 0.02],
    'y',
    [
      [0, 0],
      [0.06, 0],
      [0.06, 0.018],
      [0.02, 0.024],
      [0.016, 0.1],
      [0, 0.1],
    ],
    16,
  );
  fin(m, 'gold');
  turn(
    m,
    [rx, 0.1, 0.02],
    'y',
    [
      [0, 0],
      [0.032, 0],
      [0.046, 0.016],
      [0.046, 0.25],
      [0.05, 0.255],
      [0.05, 0.285],
      [0.03, 0.3],
      [0, 0.3],
    ],
    20,
  );
  fin(m, 'anoRed');
  turn(
    m,
    [rx, 0.4, 0.02],
    'y',
    [
      [0.016, 0],
      [0.016, 0.022],
      [0, 0.026],
    ],
    8,
  );
  for (const y of [0.15, 0.3]) {
    fin(m, 'black');
    turn(
      m,
      [rx, y, 0.02],
      'y',
      [
        [0.046, 0],
        [0.054, 0],
        [0.054, 0.02],
        [0.046, 0.02],
      ],
      20,
    );
  }
  print(m, word('NAGI R', { fg: '#f0c860', bg: '#15151c', size: 24 }), [rx, 0.23, -0.0275], 0.074, 'front', 0.7);
  braid(
    m,
    [
      [x + 0.045, h - 0.66 + 0.19, 0],
      [x + 0.1, 0.07, -0.02],
      [x + 0.16, 0.085, -0.06],
      [rx + 0.06, 0.11, -0.04],
      [rx + 0.04, 0.12, 0.02],
    ],
    0.011,
    ['anoRed', 'anoBlue'],
    14,
  );
  arm(m);
}

// ---------- brakes ----------
/** The disc's working face as one picture: swept steel, its holes cut clean through and its slots milled dark */
function face(key, inner, { slots = 0, holes = 0, rust = false }) {
  return tile('disc ' + key, 256, 256, g => {
    const c = 128;
    g.translate(c, c);
    for (let r = 127; r > 0; r -= 2) {
      const k = 150 + ((r * 37) % 29) - (r % 7) * 4;
      g.fillStyle = `rgb(${k},${k},${k + 8})`;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    }
    const ring = (r, w, col) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    };
    ring(124.5, 5, rust ? '#6a4636' : '#6c6c76');
    ring(inner * 127 + 4, 8, rust ? '#5a3a2c' : '#4c4c56');
    for (let i = 0; i < slots; i++) {
      g.save();
      g.rotate((i / slots) * TAU);
      g.strokeStyle = '#1c1c24';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(inner * 127 + 16, 0);
      g.quadraticCurveTo((inner * 127 + 124) / 2 + 6, 8, 112, 26);
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < holes; i++)
      for (let k = 0; k < 3; k++) {
        const a = ((i + k * 0.27 + 0.5) / holes) * TAU,
          r = inner * 127 + 17 + (k * (127 - inner * 127 - 32)) / 2,
          x = Math.cos(a) * r,
          y = Math.sin(a) * r;
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#2a2a32';
        g.beginPath();
        g.arc(x, y, 7.5, 0, TAU);
        g.fill();
        g.globalCompositeOperation = 'destination-out';
        g.beginPath();
        g.arc(x, y, 5.5, 0, TAU);
        g.fill();
      }
    g.globalCompositeOperation = 'source-over';
  });
}
/** A vented disc (or a solid one) standing across z, its middle at height y */
function disc(m, y, R, inner, rect, { thick = 0.026, vented = true, edge = 'steel' }) {
  const t = thick / 2;
  ringFace(m, rect, 0, y, -t, R * inner, R, 48, false, 0.65);
  ringFace(m, rect, 0, y, t, R * inner, R, 48, true, 0.65, true);
  if (!vented) {
    fin(m, edge);
    turn(
      m,
      [0, y, 0],
      'z',
      [
        [R, -t],
        [R, t],
      ],
      48,
    );
    return;
  }
  // two rims with the cooling vanes between
  fin(m, edge);
  turn(
    m,
    [0, y, 0],
    'z',
    [
      [R, -t],
      [R, -t + 0.007],
      [R - 0.004, -t + 0.007],
    ],
    48,
  );
  turn(
    m,
    [0, y, 0],
    'z',
    [
      [R - 0.004, t - 0.007],
      [R, t - 0.007],
      [R, t],
    ],
    48,
  );
  fin(m, 'castDark');
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU,
      P = (r, b, z) => [Math.cos(a + b) * r, y + Math.sin(a + b) * r, z],
      A = P(R * inner, 0, -t + 0.001),
      B = P(R - 0.006, 0.12, -t + 0.001),
      C = P(R - 0.006, 0.12, t - 0.001),
      D = P(R * inner, 0, t - 0.001);
    m.quad(A, B, C, D);
    m.quad(A, D, C, B);
  }
}
/** The middle of the disc: a bell with its wheel studs */
function hat(m, y, r, finish, nStud, thick) {
  fin(m, finish);
  turn(
    m,
    [0, y, 0],
    'z',
    [
      [0, -thick / 2 - 0.035],
      [r * 0.32, -thick / 2 - 0.035],
      [r * 0.34, -thick / 2 - 0.042],
      [r * 0.82, -thick / 2 - 0.042],
      [r * 0.88, -thick / 2 - 0.006],
      [r, -thick / 2 - 0.004],
      [r, thick / 2],
      [0, thick / 2],
    ],
    32,
  );
  fin(m, 'dark');
  turn(
    m,
    [0, y, -thick / 2 - 0.0428],
    'z',
    [
      [0, 0],
      [r * 0.3, 0.0005],
    ],
    24,
  );
  for (const p of circle([0, y, -thick / 2 - 0.042], 'z', r * 0.57, nStud, PI / 2)) {
    fin(m, 'steel');
    rod(m, p, [p[0], p[1], p[2] - 0.028], 0.0065, 8);
    bolt(m, p, '-z', 0.008, 'black');
  }
}
/** A caliper wrapped over the disc's edge around angle a. pots are pistons a side */
function caliper(m, y, R, a, { finish, span, pots, deep = 0.036, name = null, ink = '#f4f0f8', paint = '#a0101c', thick = 0.026 }) {
  m.move(0, y, 0, 0, 0, a);
  const inr = R * 0.64,
    out = R + 0.026,
    half = thick / 2;
  for (const s of [-1, 1]) {
    fin(m, finish);
    m.move(0, 0, s * (half + 0.006 + deep / 2));
    cut(m, sector(inr, out, -span, span, 12), deep, [], 0.01, 4);
    m.pop();
    // pad and its backing plate
    fin(m, 'rust');
    m.move(0, 0, s * (half + 0.004));
    cut(m, sector(inr + 0.008, R - 0.004, -span * 0.82, span * 0.82, 8), 0.007, [], 0);
    m.pop();
  }
  // bridge over the edge
  fin(m, finish);
  for (const b of [-span * 0.72, 0, span * 0.72]) {
    m.move(0, 0, 0);
    cut(m, sector(R + 0.008, out + 0.006, b - span * 0.2, b + span * 0.2, 3), thick + 0.03, [], 0.004);
    m.pop();
  }
  const z = -(half + 0.006 + deep);
  const mid = (inr + out) / 2;
  for (let i = 0; i < pots; i++) {
    const b = pots === 1 ? 0 : -span * 0.62 + (i / (pots - 1)) * span * 1.24,
      r = pots === 1 ? 0.034 : Math.min(0.024, (mid * span) / pots);
    fin(m, finish);
    turn(
      m,
      [Math.cos(b) * (mid - 0.006), Math.sin(b) * (mid - 0.006), z],
      [PI / 2, 0, 0],
      [
        [r, -0.002],
        [r, 0.01],
        [r * 0.75, 0.014],
        [0, 0.014],
      ],
      14,
    );
  }
  // hoses and bleed nipples
  fin(m, 'brass');
  const e = span - 0.06;
  rod(m, [Math.cos(e) * out, Math.sin(e) * out, z + 0.02], [Math.cos(e) * (out + 0.025), Math.sin(e) * (out + 0.025), z + 0.02], 0.006, 6);
  // lettering along the outer edge of the face
  if (name)
    print(
      m,
      word(name, { fg: ink, bg: paint, size: 24, frame: paint }),
      [out - 0.015, 0, z - 0.0015],
      Math.min(0.085, span * out * 1.3),
      [PI, 0, PI / 2],
      0.7,
    );
  m.pop();
}
/** Cradle the disc rests in */
function rest(m, y, R, thick) {
  fin(m, 'satin');
  box(m, 0, 0.011, 0.01, R * 1.5, 0.022, 0.13, 0.008);
  for (const s of [-1, 1]) {
    const x = s * R * 0.5,
      top = y - Math.sqrt(R * R - x * x);
    fin(m, 'satin');
    box(m, x, top / 2, 0, 0.035, top, thick + 0.03, 0.006);
    for (const z of [-1, 1]) box(m, x, top + 0.006, z * (thick / 2 + 0.01), 0.035, 0.024, 0.01, 0);
    bolt(m, [s * R * 0.66, 0.022, -0.035], 'y', 0.008, 'chrome');
  }
}
export function brakes(m, level) {
  const R = [0.128, 0.14, 0.158, 0.19][level],
    y = R + 0.04,
    inner = level === 3 ? 0.66 : 0.52,
    thick = [0.016, 0.022, 0.03, 0.034][level],
    rect = face(level, inner, [{ rust: true }, { slots: 6 }, { slots: 6, holes: 12 }, { slots: 10, holes: 16 }][level]);
  disc(m, y, R, inner, rect, { thick, vented: level > 0, edge: level ? 'steel' : 'rust' });
  rest(m, y, R, thick);
  if (level < 3) hat(m, y, R * inner + 0.004, ['rust', 'castDark', 'satin'][level], level ? 5 : 4, thick);
  else {
    // two-piece: an anodised bell floating on bobbins
    hat(m, y, R * 0.46, 'gold', 5, thick);
    fin(m, 'gold');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31;
      m.move(0, y, -thick / 2 - 0.006, 0, 0, a);
      cut(
        m,
        [
          [R * 0.4, -0.017],
          [R * 0.69, -0.01],
          [R * 0.69, 0.01],
          [R * 0.4, 0.017],
        ],
        0.01,
        [],
        0.002,
      );
      m.pop();
      bolt(m, [Math.cos(a) * R * 0.685, y + Math.sin(a) * R * 0.685, -thick / 2 - 0.009], '-z', 0.01, 'chrome');
    }
  }
  const at = 0.55;
  if (level === 0) {
    caliper(m, y, R, at, { finish: 'iron', span: 0.42, pots: 1, deep: 0.046, thick });
    // slider pins in their rubber boots
    for (const s of [-1, 1]) {
      const a = at + s * 0.52,
        p = z => [Math.cos(a) * (R + 0.012), y + Math.sin(a) * (R + 0.012), z];
      fin(m, 'iron');
      box(m, p(0)[0], p(0)[1], 0.03, 0.032, 0.032, 0.03, 0.006);
      fin(m, 'steel');
      rod(m, p(-0.062), p(0.02), 0.008, 8);
      fin(m, 'rubber');
      rod(m, p(-0.035), p(-0.012), 0.013, 10);
      bolt(m, p(-0.062), '-z', 0.01, 'rust');
    }
  } else if (level === 1) caliper(m, y, R, at, { finish: 'alloy', span: 0.45, pots: 1, deep: 0.042, thick });
  else if (level === 2) caliper(m, y, R, at, { finish: 'red', span: 0.56, pots: 2, deep: 0.04, name: 'TOMARIGI', thick });
  else
    caliper(m, y, R, at, {
      finish: 'purple',
      span: 0.7,
      pots: 3,
      deep: 0.044,
      name: 'TOMARIGI 6',
      ink: '#f8e8a0',
      paint: '#3c1470',
      thick,
    });
  if (level >= 2)
    braid(
      m,
      [
        [R * 0.62, y + R * 0.95, -0.03],
        [R * 0.9, y + R * 1.12, 0.02],
        [R * 1.16, y + R * 0.55, 0.06],
        [R * 1.08, 0.04, 0.05],
      ],
      0.0075,
      ['brass', 'brass'],
      14,
    );
}
