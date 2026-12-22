// The inside of Night Owl Tuning, built once. Room space: x right, z towards the back wall, y up, the car's bay at 0, 0.
// The shutter is the front wall (z = FRONT) and the lane runs beyond it. Walls are drawn in "wall space": x along the
// wall, z out from it, so the same helpers furnish any side.
import { THREE, Mesher, Atlas, V3, lin, rng } from '../kit.js';

export const LEFT = -5.2,
  RIGHT = 4.6,
  FRONT = -5.4,
  BACK = 6.2,
  HIGH = 3.6,
  OPEN = { x0: -4.1, x1: 3.5, y: 2.9 };
const CX = (LEFT + RIGHT) / 2,
  CZ = (FRONT + BACK) / 2;

/** Wall space for a side: origin at the middle of the wall's foot, +z into the room */
const SIDES = {
  back: { at: [CX, BACK], ry: Math.PI, half: (RIGHT - LEFT) / 2 },
  left: { at: [LEFT, CZ], ry: Math.PI / 2, half: (BACK - FRONT) / 2 },
  right: { at: [RIGHT, CZ], ry: -Math.PI / 2, half: (BACK - FRONT) / 2 },
};
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));

/** A tyre with a dark rim in it, its axle along local z */
function tyre(m, x, y, z, r, w) {
  m.set('#14131a', 0.02, 0.22).geo(new THREE.TorusGeometry(r - w * 0.5, w * 0.5, 7, 18), M4(x, y, z));
  m.set('#8d909c', 0.03, 0.75).geo(new THREE.TorusGeometry(r * 0.46, r * 0.07, 4, 16), M4(x, y, z));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.2832;
    m.bar([x, y, z], [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46, z], r * 0.09);
  }
  m.set('#55586a', 0.02, 0.7).geo(new THREE.CylinderGeometry(r * 0.12, r * 0.12, w * 0.7, 10), M4(x, y, z, Math.PI / 2));
}
/** A tin or drum with a lid rim and a label band */
function tin(m, x, y, z, r, h, color, band) {
  m.set(color, 0.04, 0.55).cyl(x, y, z, r, r, h, 10);
  m.set('#b9bcc8', 0.03, 0.8).cyl(x, y + h, z, r * 0.94, r * 0.94, 0.012, 10);
  if (band) m.set(band, 0.14, 0.35).cyl(x, y + h * 0.28, z, r + 0.004, r + 0.004, h * 0.36, 10, false);
}
/** An open spanner hung on the board: shaft, ring end, open jaws */
function spanner(m, x, y, z, len) {
  m.set('#cfd3e0', 0.07, 0.9).box(x, y, z, len * 0.1, len, 0.016, '');
  m.geo(new THREE.TorusGeometry(len * 0.11, len * 0.04, 4, 10), M4(x, y - len * 0.06, z));
  for (const s of [-1, 1]) m.box(x + s * len * 0.1, y + len * 0.96, z, len * 0.08, len * 0.2, 0.016, '');
  m.box(x, y + len * 0.93, z, len * 0.24, len * 0.08, 0.016, '');
}
/** A red rolling chest: drawers with bright pulls, a top with a mat and a lip, castors */
function chest(m, x, z, w, h, color = '#c8242c') {
  m.set('#17151c', 0.02, 0.3);
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.cyl(x + s * (w / 2 - 0.08), 0, z + t * 0.2, 0.05, 0.05, 0.09, 8);
  m.set(color, 0.045, 0.75).box(x, 0.09, z, w, h - 0.09, 0.52);
  let y = 0.15;
  const rows = [0.2, 0.2, 0.14, 0.12, 0.1];
  for (const d of rows) {
    if (y + d > h - 0.05) break;
    m.set(color, 0.07, 0.8).box(x, y, z + 0.268, w - 0.08, d - 0.02, 0.018, '');
    m.set('#d8dbe6', 0.1, 0.9).box(x, y + d - 0.06, z + 0.29, w - 0.2, 0.022, 0.022, '');
    y += d;
  }
  m.set('#20202a', 0.02, 0.45).box(x, h, z, w + 0.06, 0.035, 0.58);
  m.set('#d8dbe6', 0.05, 0.85).bar([x - w / 2 - 0.06, h - 0.1, z - 0.18], [x - w / 2 - 0.06, h - 0.1, z + 0.18], 0.03, 6);
}
/** Cardboard boxes and tins standing on a shelf from x0 to x1 */
function stock(m, r, x0, x1, y, z, labels) {
  let x = x0 + 0.05;
  while (x < x1 - 0.14) {
    const k = r();
    if (k < 0.5) {
      const w = Math.min(x1 - x, 0.22 + r() * 0.3),
        h = 0.14 + r() * 0.2,
        d = 0.22 + r() * 0.14;
      if (w < 0.15) break;
      const c = ['#9a6c42', '#86603e', '#5d6b86', '#a4453a', '#c9b48c'][(r() * 5) | 0];
      m.set(c, 0.04, 0.1).box(x + w / 2, y, z, w - 0.02, h, d);
      m.set('#ffffff', 0.18, 0, 1).sign(labels[(r() * labels.length) | 0], x + w / 2, y + h * 0.25, z + d / 2 + 0.014, w * 0.7, h * 0.45);
      x += w + 0.02;
    } else if (k < 0.8) {
      const h = 0.2 + r() * 0.1;
      tin(m, x + 0.08, y, z + (r() - 0.5) * 0.1, 0.07, h, ['#2b5aa8', '#c23a30', '#d8a21c', '#2c7a58'][(r() * 4) | 0], '#e8e2d0');
      x += 0.17;
    } else if (k < 0.92) {
      // spray cans in a row
      for (let i = 0; i < 3 && x + 0.07 < x1; i++, x += 0.085) {
        m.set(['#d8d4cc', '#d8364a', '#2a9ab0'][i], 0.06, 0.6).cyl(x + 0.04, y, z + 0.05, 0.033, 0.033, 0.19, 8);
        m.set('#1a1a22').cyl(x + 0.04, y + 0.19, z + 0.05, 0.016, 0.016, 0.035, 6);
      }
    } else x += 0.12;
  }
}
/** Steel shelving with stock */
function shelves(m, r, x, w, d, ys, labels) {
  m.set('#39475a', 0.03, 0.55);
  for (const s of [-1, 1]) for (const z of [0.04, d]) m.box(x + (s * w) / 2, 0, z, 0.05, ys[ys.length - 1] + 0.45, 0.05);
  for (const y of ys) {
    m.set('#4a5870', 0.04, 0.5).box(x, y, d / 2 + 0.02, w + 0.05, 0.035, d);
    stock(m, r, x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.035, d / 2 + 0.02, labels);
  }
}

// ---------------------------------------------------------------- pictures
/** Every flat thing: posters, labels, the calendar, the clock, signs outside */
function pictures(atlas) {
  const P = {},
    text = Atlas.text;
  const card = (w, h, bg, fn) =>
    atlas.draw(w, h, g => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      fn(g);
    });
  const centre = (g, s, w, y, c, size) => text(g, s, Math.round((w - Atlas.measure(s, size)) / 2), y, c, size);
  P.tyres = card(96, 132, '#141a3c', g => {
    g.strokeStyle = '#f4c030';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(48, 58, 27, 0, 6.3);
    g.stroke();
    g.strokeStyle = '#e8e4da';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.moveTo(48, 58);
      g.lineTo(48 + Math.cos(i * 0.785) * 22, 58 + Math.sin(i * 0.785) * 22);
      g.stroke();
    }
    centre(g, 'ミナミ', 96, 4, '#ffffff', 20);
    centre(g, 'タイヤ', 96, 92, '#f4c030', 20);
    centre(g, 'MINAMI GRIP', 96, 116, '#8ab0ff', 10);
  });
  P.oil = card(96, 132, '#c4342c', g => {
    g.fillStyle = '#f2e6c8';
    g.fillRect(26, 34, 44, 62);
    g.fillRect(52, 24, 12, 12);
    g.fillStyle = '#1c2a5a';
    g.fillRect(26, 56, 44, 22);
    centre(g, 'ツキヨ', 96, 4, '#fff2d8', 22);
    centre(g, '10W-40', 96, 60, '#f4c030', 14);
    centre(g, 'オイル', 96, 102, '#fff2d8', 18);
  });
  P.race = card(128, 96, '#102a30', g => {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = ['#f4527a', '#f4844a', '#f4c030'][i % 3];
      g.fillRect(0, 40 + i * 7, 128, 3);
    }
    g.fillStyle = '#0a0c18';
    g.fillRect(22, 56, 84, 14);
    g.fillRect(40, 45, 42, 13);
    g.fillRect(30, 68, 14, 9);
    g.fillRect(84, 68, 14, 9);
    centre(g, 'BAYSIDE 12', 128, 6, '#f8f0dc', 18);
    centre(g, '湾岸ナイト', 128, 26, '#7ff0e0', 14);
  });
  P.safety = card(128, 36, '#f0ead8', g => {
    g.fillStyle = '#2a7a4a';
    g.fillRect(4, 4, 28, 28);
    g.fillStyle = '#f0ead8';
    g.fillRect(15, 8, 6, 20);
    g.fillRect(8, 15, 20, 6);
    text(g, '安全第一', 42, 7, '#1c4a30', 20);
  });
  P.fire = card(96, 36, '#c02a2a', g => centre(g, '火気注意', 96, 8, '#fff4e4', 20));
  P.rates = card(96, 120, '#ede6d2', g => {
    centre(g, '工賃表', 96, 6, '#201c30', 18);
    g.fillStyle = '#c02a2a';
    g.fillRect(8, 28, 80, 2);
    ['オイル', 'タイヤ', 'ブレーキ', '車検', '板金'].forEach((s, i) => {
      text(g, s, 8, 36 + i * 16, '#201c30', 11);
      text(g, ['¥2,500', '¥6,000', '¥9,800', '相談', '相談'][i], 56, 36 + i * 16, '#201c30', 11);
    });
  });
  P.calendar = card(96, 128, '#f2eee2', g => {
    g.fillStyle = '#10204a';
    g.fillRect(0, 0, 96, 58);
    g.fillStyle = '#f8e6a0';
    g.beginPath();
    g.arc(70, 18, 9, 0, 6.3);
    g.fill();
    g.fillStyle = '#0a1028';
    for (let i = 0; i < 9; i++) g.fillRect(i * 11, 40 - ((i * 37) % 19), 10, 20 + ((i * 37) % 19));
    text(g, '12月', 6, 62, '#c02a2a', 16);
    text(g, '1986', 56, 63, '#201c30', 13);
    for (let d = 0; d < 31; d++) {
      const c = (d + 1) % 7,
        row = ((d + 1) / 7) | 0;
      text(g, String(d + 1), 5 + c * 13, 80 + row * 10, c === 0 ? '#c02a2a' : '#302c44', 8);
    }
    g.strokeStyle = '#c02a2a';
    g.strokeRect(5 + 2 * 13 - 2, 80 + 3 * 10 - 1, 12, 10);
  });
  P.clock = card(64, 64, '#2a1c14', g => {
    g.fillStyle = '#f0e8d4';
    g.beginPath();
    g.arc(32, 32, 28, 0, 6.3);
    g.fill();
    g.fillStyle = '#201c28';
    for (let i = 0; i < 12; i++) g.fillRect(31 + Math.cos(i * 0.5236) * 23, 31 + Math.sin(i * 0.5236) * 23, 2, 2);
    g.strokeStyle = '#201c28';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(32, 32);
    g.lineTo(44, 36);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(32, 32);
    g.lineTo(28, 10);
    g.stroke();
  });
  P.radio = card(64, 24, '#1a1a20', g => {
    g.fillStyle = '#f4b23c';
    g.fillRect(6, 4, 52, 8);
    g.fillStyle = '#201008';
    for (let i = 8; i < 56; i += 4) g.fillRect(i, 5, 1, 4);
    g.fillStyle = '#e04030';
    g.fillRect(34, 4, 2, 8);
    g.fillStyle = '#8a8a9a';
    for (let i = 8; i < 56; i += 3) g.fillRect(i, 15, 1, 6);
  });
  P.labels = [
    ['KUMA', '#e8e2d0', '#a02828'],
    ['部品', '#f4ecd8', '#203060'],
    ['HOSHI', '#203a6a', '#f4d050'],
    ['ベルト', '#e8c040', '#201c28'],
  ].map(([s, bg, fg]) => card(48, 20, bg, g => centre(g, s, 48, 3, fg, 13)));
  P.name = card(192, 48, '#201428', g => {
    g.fillStyle = '#f4b23c';
    g.fillRect(0, 0, 192, 3);
    g.fillRect(0, 45, 192, 3);
    centre(g, 'ふくろう整備', 192, 6, '#ffe8c0', 24);
    centre(g, 'NIGHT OWL TUNING', 192, 33, '#7ff0e0', 12);
  });
  const sign = (s, fg, bg, size, vertical) => atlas.sign(s, { fg, bg, size, pad: 6, vertical });
  P.snack = sign('スナック', '#ff8ac0', '#2a0c24', 22, true);
  P.ramen = sign('ラーメン', '#ffe0a0', '#8a1c14', 24);
  P.coffee = sign('喫茶 月', '#8ff5dc', '#0c2028', 22);
  P.sake = sign('酒場', '#ffcf70', '#1c0c10', 24, true);
  P.hotel = sign('HOTEL', '#8ab8ff', '#0c1030', 18);
  P.vend = atlas.draw(72, 112, g => {
    g.fillStyle = '#1c4a9a';
    g.fillRect(0, 0, 72, 112);
    g.fillStyle = '#eef6ff';
    g.fillRect(6, 8, 60, 58);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#d8362c', '#e8a020', '#2c8a5a', '#3a62c0', '#8a3ab0'][(i + j * 2) % 5];
        g.fillRect(9 + i * 11, 11 + j * 19, 8, 13);
        g.fillStyle = '#2a2a38';
        g.fillRect(9 + i * 11, 26 + j * 19, 8, 2);
      }
    centre(g, 'つめたい', 72, 72, '#f4f8ff', 12);
    g.fillStyle = '#10121c';
    g.fillRect(8, 92, 56, 12);
  });
  P.paint = card(64, 64, '#000000', () => {});
  return P;
}

// ---------------------------------------------------------------- the shell of the building
function shell(m, g) {
  // walls: painted blockwork below, ribbed steel above, a rail between, columns with bolts
  for (const [name, s] of Object.entries(SIDES)) {
    const h = s.half;
    m.move(s.at[0], 0, s.at[1], s.ry);
    m.set('#2f5a5c', 0.02, 0.3).quad([-h, 0, 0], [h, 0, 0], [h, 1.12, 0], [-h, 1.12, 0]);
    m.set('#6a5a66', 0.02, 0.15).quad([-h, 1.12, 0], [h, 1.12, 0], [h, HIGH, 0], [-h, HIGH, 0]);
    // block joints as proud mortar lines, ribs in the sheet above
    m.set('#24464a', 0.02, 0.2);
    for (let y = 0.28; y < 1.1; y += 0.28) m.box(0, y, 0.004, h * 2, 0.018, 0.012, 'db');
    m.set('#7a6874', 0.02, 0.35);
    for (let x = -h + 0.2; x < h; x += 0.4) m.box(x, 1.16, 0.018, 0.07, HIGH - 1.16, 0.036, 'dtb');
    m.set('#c89428', 0.04, 0.5).box(0, 1.1, 0.03, h * 2, 0.07, 0.06, 'b');
    m.set('#2a2630', 0.02, 0.4).box(0, 0, 0.03, h * 2, 0.1, 0.06, 'db');
    for (const x of [-h + 0.07, -h / 3, h / 3, h - 0.07]) {
      m.set('#3c3444', 0.02, 0.55).box(x, 0, 0.07, 0.04, HIGH, 0.14, 'd');
      m.box(x - 0.07, 0, 0.14, 0.18, HIGH, 0.03, 'd').set('#8a8090', 0.03, 0.7);
      for (let y = 0.3; y < HIGH; y += 0.55) m.box(x - 0.11, y, 0.165, 0.03, 0.03, 0.02, '');
    }
    // conduit and a pipe running round at head height
    m.set('#8a8e9c', 0.03, 0.8).bar([-h, 2.78, 0.2], [h, 2.78, 0.2], 0.05, 6);
    m.set('#a8402c', 0.04, 0.6).bar([-h, 3.02, 0.12], [h, 3.02, 0.12], 0.09, 8);
    m.pop();
  }
  // ceiling: dark sheet, steel beams, a duct
  m.set('#2a2432', 0.02, 0.1).quad([LEFT, HIGH, FRONT], [RIGHT, HIGH, FRONT], [RIGHT, HIGH, BACK], [LEFT, HIGH, BACK]);
  m.set('#3c3040', 0.02, 0.4);
  for (let z = FRONT + 1.3; z < BACK; z += 2.3) {
    m.box(CX, HIGH - 0.14, z, RIGHT - LEFT, 0.03, 0.16, 't').box(CX, HIGH - 0.11, z, RIGHT - LEFT, 0.11, 0.04, 'td');
  }
  m.set('#7a7e8c', 0.02, 0.75).bar([LEFT + 0.6, 3.3, FRONT], [LEFT + 0.6, 3.3, BACK], 0.34, 10);

  // the front wall: piers either side of the opening and a deep lintel over it
  const lintel = (x0, x1, y0, y1) => {
    m.set('#6a5a66', 0.02, 0.15).quad([x0, y0, FRONT], [x1, y0, FRONT], [x1, y1, FRONT], [x0, y1, FRONT]);
    m.set('#2a2430', 0.02, 0.3).quad([x1, y0, FRONT - 0.3], [x0, y0, FRONT - 0.3], [x0, y1, FRONT - 0.3], [x1, y1, FRONT - 0.3]);
  };
  lintel(LEFT, OPEN.x0, 0, HIGH);
  lintel(OPEN.x1, RIGHT, 0, HIGH);
  lintel(OPEN.x0, OPEN.x1, OPEN.y, HIGH);
  // reveals
  m.set('#4a3e4a', 0.03, 0.3);
  m.quad([OPEN.x0, 0, FRONT - 0.3], [OPEN.x0, 0, FRONT], [OPEN.x0, OPEN.y, FRONT], [OPEN.x0, OPEN.y, FRONT - 0.3]);
  m.quad([OPEN.x1, 0, FRONT], [OPEN.x1, 0, FRONT - 0.3], [OPEN.x1, OPEN.y, FRONT - 0.3], [OPEN.x1, OPEN.y, FRONT]);
  m.quad([OPEN.x0, OPEN.y, FRONT], [OPEN.x1, OPEN.y, FRONT], [OPEN.x1, OPEN.y, FRONT - 0.3], [OPEN.x0, OPEN.y, FRONT - 0.3]);
  // hazard paint down the two jambs
  for (const x of [OPEN.x0 - 0.09, OPEN.x1 + 0.09]) {
    for (let i = 0; i < 14; i++)
      m.set(i % 2 ? '#e0a820' : '#1a1820', i % 2 ? 0.12 : 0.02, 0.35).box(x, i * 0.2, FRONT + 0.02, 0.16, 0.2, 0.04, 'db');
    m.set('#9a9eaa', 0.05, 0.8).box(x + (x < 0 ? 0.11 : -0.11), 0, FRONT + 0.02, 0.05, OPEN.y, 0.07);
  }
  // the roll-up shutter, most of the way up: slats and the drum they wind on
  const w = OPEN.x1 - OPEN.x0,
    mid = (OPEN.x0 + OPEN.x1) / 2;
  for (let i = 0; i < 4; i++)
    m.set(i % 2 ? '#8b8f9e' : '#777b8a', 0.04, 0.65).box(mid, OPEN.y - 0.08 * (i + 1), FRONT + 0.05, w, 0.072, 0.035, '');
  m.set('#3a3844', 0.03, 0.5).box(mid, OPEN.y - 0.4, FRONT + 0.05, w, 0.07, 0.07, '');
  m.set('#565a68', 0.03, 0.6).bar([OPEN.x0, 3.08, FRONT + 0.12], [OPEN.x1, 3.08, FRONT + 0.12], 0.26, 12);
  m.set('#d8dbe6', 0.1, 0.9).box(mid, OPEN.y - 0.42, FRONT + 0.09, 0.3, 0.02, 0.04, '');
}

// ---------------------------------------------------------------- along the walls
function furnish(m, g, P, r, lamps) {
  const wall = name => m.move(SIDES[name].at[0], 0, SIDES[name].at[1], SIDES[name].ry);
  const hang = (rect, x, y, w, z = 0.075, k = 0.22) => {
    m.set('#ffffff', k, 0, 1).sign(rect, x, y, z, w);
  };
  const framed = (rect, x, y, w, color = '#1c1820', k = 0.24) => {
    const h = (w * rect.h) / rect.w;
    m.set(color, 0.02, 0.5).box(x, y - 0.03, 0.055, w + 0.06, h + 0.06, 0.03, 'b');
    hang(rect, x, y, w, 0.09, k);
  };

  // ---------- back wall: lockers, posters, the trolley jack. Only seen at the edges ----------
  wall('back'); // x runs from the right-hand corner of the room to the left
  framed(P.safety, -0.4, 2.3, 1.0);
  framed(P.rates, 1.55, 1.4, 0.55);
  framed(P.race, 2.55, 1.55, 1.05);
  framed(P.tyres, -3.35, 1.45, 0.72);
  // a tall locker and a gas bottle pair in the far corner
  for (const [x, c] of [
    [3.55, '#4a6a78'],
    [4.12, '#56788a'],
  ]) {
    m.set(c, 0.04, 0.55).box(x, 0, 0.36, 0.54, 1.9, 0.5);
    m.set('#1c2a34', 0.02);
    for (let i = 0; i < 4; i++) m.box(x, 1.6 + i * 0.055, 0.618, 0.34, 0.018, 0.01, 'b');
    m.set('#d8dbe6', 0.1, 0.9).box(x + 0.18, 1.0, 0.625, 0.025, 0.14, 0.025);
  }
  // trolley jack and axle stands
  m.set('#d8601c', 0.05, 0.6).box(-2.0, 0.08, 0.5, 0.75, 0.13, 0.34).box(-2.3, 0.21, 0.5, 0.14, 0.09, 0.2);
  m.set('#17151c', 0.02, 0.4);
  for (const x of [-2.3, -1.72])
    for (const s of [-1, 1]) m.geo(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), M4(x, 0.06, 0.5 + s * 0.18, Math.PI / 2));
  m.set('#cfd3e0', 0.05, 0.85).bar([-1.7, 0.18, 0.5], [-1.05, 0.72, 0.5], 0.035, 6);
  for (const x of [-0.5, 0.1]) {
    m.set('#d8a21c', 0.05, 0.55).cyl(x, 0, 0.6, 0.17, 0.05, 0.24, 4).cyl(x, 0.24, 0.6, 0.035, 0.035, 0.2, 8);
    m.box(x, 0.43, 0.6, 0.11, 0.035, 0.08);
  }
  m.pop();

  // ---------- right wall: the bench and board at the shutter end, then the red chests and the shelves ----------
  wall('right'); // x runs from the shutter end (negative) to the back
  m.move(-1.45, 0, 0);
  // workbench
  m.set('#4a5468', 0.03, 0.6);
  for (const x of [-2.55, -1.35, -0.15, 0.55]) for (const z of [0.2, 0.72]) m.box(x, 0, z, 0.07, 0.86, 0.07);
  m.box(-1, 0.22, 0.46, 3.1, 0.04, 0.55).box(-1, 0.78, 0.72, 3.1, 0.08, 0.04);
  m.set('#8a5a34', 0.05, 0.3).box(-1, 0.86, 0.46, 3.3, 0.07, 0.68);
  stock(m, r, -2.5, 0.4, 0.26, 0.45, P.labels);
  // vice
  m.set('#2a5a9a', 0.05, 0.7)
    .box(-2.35, 0.93, 0.66, 0.22, 0.09, 0.26)
    .box(-2.35, 1.02, 0.58, 0.24, 0.13, 0.07)
    .box(-2.35, 1.02, 0.74, 0.24, 0.13, 0.07);
  m.set('#cfd3e0', 0.05, 0.9).bar([-2.55, 1.04, 0.85], [-2.15, 1.04, 0.85], 0.022, 6).bar([-2.35, 1.04, 0.7], [-2.35, 1.04, 0.86], 0.05, 6);
  // radio
  m.set('#8c2c30', 0.06, 0.5).box(-1.35, 0.93, 0.34, 0.52, 0.27, 0.17);
  hang(P.radio, -1.35, 0.97, 0.46, 0.44, 0.9);
  m.set('#d8dbe6', 0.05, 0.9).bar([-1.57, 1.18, 0.34], [-1.82, 1.62, 0.34], 0.012);
  // kettle on its little stove
  m.set('#242028', 0.02, 0.4).box(0.25, 0.93, 0.42, 0.34, 0.07, 0.3);
  m.set('#c9ccd8', 0.05, 0.95).cyl(0.25, 1.0, 0.42, 0.13, 0.11, 0.17, 12).cyl(0.25, 1.17, 0.42, 0.11, 0.03, 0.05, 12);
  m.bar([0.36, 1.08, 0.42], [0.49, 1.19, 0.42], 0.035, 6);
  m.set('#1a1820', 0.02, 0.5).tube(
    [
      [0.15, 1.16, 0.42],
      [0.18, 1.3, 0.42],
      [0.32, 1.3, 0.42],
      [0.35, 1.16, 0.42],
    ],
    0.014,
    5,
  );
  m.set('#ff7a30', 1.6).box(0.25, 0.985, 0.575, 0.05, 0.02, 0.008, '');
  // parts and rags on the bench
  tin(m, -0.45, 0.93, 0.35, 0.07, 0.17, '#d8a21c', '#201c28');
  tin(m, -0.65, 0.93, 0.55, 0.05, 0.12, '#b8332c', '#e8e2d0');
  m.set('#d8d2c4', 0.04).box(-1.8, 0.93, 0.62, 0.3, 0.025, 0.2);
  for (let i = 0; i < 7; i++)
    m.set('#cfd3e0', 0.08, 0.9).box(-0.95 + i * 0.045, 0.933, 0.66 - (i % 3) * 0.02, 0.022, 0.014, 0.2 - i * 0.012);
  // stool
  m.set('#a8332c', 0.05, 0.35).cyl(1.05, 0.56, 0.62, 0.17, 0.17, 0.07, 14);
  m.set('#8a8e9c', 0.04, 0.8);
  for (let i = 0; i < 4; i++) {
    const a = 0.8 + i * 1.571;
    m.bar(
      [1.05 + Math.cos(a) * 0.09, 0.57, 0.62 + Math.sin(a) * 0.09],
      [1.05 + Math.cos(a) * 0.19, 0, 0.62 + Math.sin(a) * 0.19],
      0.035,
      6,
    );
  }
  m.geo(new THREE.TorusGeometry(0.14, 0.012, 4, 14), M4(1.05, 0.22, 0.62, Math.PI / 2));
  // pegboard: pale board, holes, every spanner with its painted outline
  m.set('#b98a52', 0.07, 0.1).box(-1.35, 1.28, 0.07, 2.5, 1.08, 0.04, 'b');
  m.set('#2a1a14', 0.02);
  for (let x = -2.5; x <= -0.15; x += 0.16) for (let y = 1.34; y < 2.34; y += 0.16) m.box(x, y, 0.096, 0.018, 0.018, 0.006, 'b');
  m.set('#3a2a34', 0.03).box(-1.35, 2.36, 0.09, 2.56, 0.04, 0.04).box(-1.35, 1.25, 0.09, 2.56, 0.04, 0.04);
  for (let i = 0; i < 9; i++) spanner(m, -2.45 + i * 0.135, 2.18 - (0.2 + i * 0.035), 0.13, 0.2 + i * 0.035);
  // hammer, saw, pliers, a hank of hose, a ring of tape
  m.set('#8a5030', 0.06, 0.3).box(-1.0, 1.55, 0.13, 0.04, 0.42, 0.03);
  m.set('#9a9eac', 0.06, 0.85).box(-1.0, 1.95, 0.13, 0.19, 0.08, 0.06);
  m.set('#cfd3e0', 0.07, 0.9).box(-0.72, 1.55, 0.12, 0.13, 0.5, 0.008);
  m.set('#c23a30', 0.08, 0.4).box(-0.72, 2.05, 0.12, 0.17, 0.14, 0.03);
  for (const s of [-1, 1]) m.set('#2a62c0', 0.08, 0.5).bar([-0.45 + s * 0.06, 1.55, 0.12], [-0.45, 1.82, 0.12], 0.03);
  m.set('#cfd3e0', 0.07, 0.9).bar([-0.45, 1.82, 0.12], [-0.42, 2.02, 0.12], 0.035);
  m.set('#c8401c', 0.08, 0.3);
  for (const rr of [0.17, 0.145, 0.12]) m.geo(new THREE.TorusGeometry(rr, 0.014, 5, 20), M4(-0.3, 1.55, 0.14 + rr * 0.1));
  m.set('#4a4a58', 0.03, 0.6).geo(new THREE.TorusGeometry(0.09, 0.035, 6, 16), M4(-1.65, 1.42, 0.13));
  // bench lamp on an arm, the one warm light back here
  m.set('#2c6a50', 0.06, 0.6).tube(
    [
      [-2.55, 0.93, 0.25],
      [-2.68, 1.5, 0.3],
      [-2.2, 1.72, 0.55],
    ],
    0.018,
    6,
  );
  m.cyl(-2.12, 1.58, 0.57, 0.15, 0.05, 0.13, 12, false);
  m.set('#ffd9a0', 3.2).cyl(-2.12, 1.585, 0.57, 0.09, 0.02, 0.05, 10);
  // calendar, clock, safety board, rate card, posters
  framed(P.calendar, 0.75, 1.3, 0.55);
  m.set('#5a3a24', 0.04, 0.45).geo(new THREE.TorusGeometry(0.22, 0.03, 6, 24), M4(-1.35, 2.62, 0.08));
  hang(P.clock, -1.35, 2.41, 0.42, 0.075, 0.45);
  framed(P.safety, 0.2, 2.42, 1.0);
  m.pop();
  chest(m, 0.3, 0.34, 1.15, 1.02);
  chest(m, 1.5, 0.34, 0.8, 0.86, '#b41e2a');
  m.set('#c8242c', 0.05, 0.75).box(0.3, 1.055, 0.28, 0.95, 0.42, 0.36);
  for (let i = 0; i < 3; i++) m.set('#d8dbe6', 0.1, 0.9).box(0.3, 1.11 + i * 0.12, 0.47, 0.8, 0.02, 0.02, '');
  tin(m, 1.32, 0.9, 0.3, 0.09, 0.24, '#2b5aa8', '#e8e2d0');
  tin(m, 1.64, 0.9, 0.36, 0.06, 0.18, '#d8a21c', '#201c28');
  shelves(m, r, 3.2, 2.1, 0.46, [0.35, 0.95, 1.55, 2.15], P.labels);
  shelves(m, r, 5.0, 1.1, 0.46, [0.35, 0.95, 1.55, 2.15], P.labels);
  // the shop's board over the chests, and the neon owl above it
  framed(P.name, 0.85, 1.72, 1.55, '#4a3420', 0.55);
  owl(m, g, 0.85, 2.76, 0.24, 0.85);
  framed(P.oil, -5.05, 1.5, 0.62);
  m.pop();

  // ---------- left wall: tyres, the compressor, drums ----------
  wall('left'); // x runs from the back (negative) to the shutter
  m.move(-3.0, 0, 0);
  // the rack: two rails of tyres over one on the floor
  m.set('#4a5468', 0.03, 0.6);
  for (const x of [-0.6, 0.95, 2.5]) for (const z of [0.06, 0.66]) m.box(x, 0, z, 0.06, 2.5, 0.06);
  for (const y of [0.98, 1.74]) for (const z of [0.14, 0.58]) m.bar([-0.6, y, z], [2.5, y, z], 0.045, 6);
  for (const [y, n] of [
    [0.34, 0],
    [1.28, 1],
    [2.04, 2],
  ])
    for (let i = 0; i < 9; i++) {
      if ((i + n * 2) % 8 === 7) continue;
      m.move(-0.4 + i * 0.335, y, 0.37, Math.PI / 2);
      tyre(m, 0, 0, 0, 0.31, 0.17 + ((i + n) % 3) * 0.018);
      m.pop();
    }
  m.pop();
  // a stack of worn ones
  for (let i = 0; i < 4; i++) {
    m.move(0.2 + (i % 2) * 0.03, 0.1 + i * 0.19, 0.48, 0, Math.PI / 2);
    tyre(m, 0, 0, 0, 0.32, 0.19);
    m.pop();
  }
  m.move(4.4, 0, 0);
  // compressor: a lying tank, the pump, its motor, gauge and coiled hose
  m.set('#2a62b0', 0.06, 0.7).bar([-3.6, 0.4, 0.42], [-2.3, 0.4, 0.42], 0.52, 16);
  for (const x of [-3.6, -2.3]) m.geo(new THREE.SphereGeometry(0.26, 14, 8), M4(x, 0.4, 0.42, 0, 0, 0, 0.45, 1, 1));
  m.set('#17151c', 0.02, 0.3).box(-3.45, 0, 0.42, 0.1, 0.16, 0.4).box(-2.45, 0, 0.42, 0.1, 0.16, 0.4);
  m.set('#3c3a48', 0.04, 0.6).box(-3.2, 0.66, 0.42, 0.4, 0.14, 0.32);
  for (let i = 0; i < 5; i++) m.set('#8a8e9c', 0.04, 0.75).box(-3.2, 0.8 + i * 0.045, 0.42, 0.34 - i * 0.012, 0.022, 0.26);
  m.set('#c23a30', 0.06, 0.6).bar([-2.75, 0.8, 0.42], [-2.45, 0.8, 0.42], 0.28, 14);
  m.set('#e8e4da', 0.4, 0.4).geo(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 14), M4(-2.72, 0.95, 0.66, Math.PI / 2));
  m.set('#8a8e9c', 0.04, 0.8).tube(
    [
      [-3.2, 1.02, 0.42],
      [-2.72, 1.12, 0.55],
      [-2.72, 0.66, 0.66],
    ],
    0.018,
    6,
  );
  m.set('#e8b020', 0.06, 0.45);
  for (let i = 0; i < 4; i++) m.geo(new THREE.TorusGeometry(0.19 - i * 0.008, 0.018, 5, 22), M4(-2.95, 1.75 - i * 0.012, 0.1 + i * 0.035));
  m.pop();
  // oil drums
  tin(m, 3.55, 0, 0.45, 0.29, 0.88, '#2a7a58', '#e8e2d0');
  tin(m, 4.2, 0, 0.42, 0.29, 0.88, '#c23a30', '#f4c030');
  tin(m, 3.9, 0.9, 0.42, 0.14, 0.28, '#2b5aa8');
  framed(P.fire, 3.85, 1.75, 0.8);
  framed(P.tyres, 4.7, 1.3, 0.62);
  framed(P.race, 1.3, 2.05, 0.95);
  framed(P.oil, -4.6, 1.4, 0.62);
  // exhaust pipes hung in loops, a bumper on hooks
  m.set('#b9bcc8', 0.05, 0.9).tube(
    [
      [-5.4, 1.5, 0.14],
      [-4.4, 2.35, 0.14],
      [-3.9, 2.4, 0.14],
      [-3.6, 2.15, 0.14],
    ],
    0.04,
    8,
  );
  m.set('#7a5a48', 0.04, 0.6).bar([-5.4, 1.5, 0.14], [-5.7, 1.3, 0.14], 0.17, 10);
  m.pop();

  // ---------- on the floor, in the corners ----------
  // engine hoist by the shutter, left
  m.move(LEFT + 1.05, 0, FRONT + 1.15, -0.8);
  m.set('#e0a018', 0.06, 0.6);
  for (const s of [-1, 1]) m.bar([s * 0.38, 0.09, -0.5], [s * 0.3, 0.09, 0.75], 0.09);
  m.bar([-0.34, 0.09, 0.55], [0.34, 0.09, 0.55], 0.09).box(0, 0.09, 0.55, 0.11, 1.55, 0.11);
  m.bar([0, 1.6, 0.6], [0, 2.3, -0.55], 0.1).bar([0, 0.55, 0.5], [0, 1.82, 0.14], 0.07);
  m.set('#cfd3e0', 0.05, 0.9).bar([0, 0.75, 0.45], [0, 1.45, 0.26], 0.085, 8);
  m.set('#8a8e9c', 0.03, 0.8).bar([0, 2.28, -0.55], [0, 1.72, -0.55], 0.015);
  m.set('#c23a30', 0.05, 0.6).geo(new THREE.TorusGeometry(0.06, 0.018, 5, 12), M4(0, 1.66, -0.55));
  m.set('#17151c', 0.02, 0.4);
  for (const [x, z] of [
    [-0.39, -0.52],
    [0.39, -0.52],
    [-0.3, 0.75],
    [0.3, 0.75],
  ])
    m.geo(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), M4(x, 0.07, z, 0, 0, Math.PI / 2));
  m.pop();
  // the work lamp on its tripod, warm, by the shutter on the right
  m.move(RIGHT - 0.75, 0, FRONT + 0.85, 0.75);
  m.set('#2a2830', 0.02, 0.5);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    m.bar([0, 0.55, 0], [Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35], 0.03, 6);
  }
  m.bar([0, 0.5, 0], [0, 1.5, 0], 0.035, 6);
  m.set('#e8b020', 0.06, 0.55).box(0, 1.48, 0, 0.42, 0.3, 0.14);
  m.set('#ffe2b0', 3.6).box(0, 1.51, 0.075, 0.35, 0.23, 0.012, 'b');
  m.set('#1a1820').box(0, 1.62, 0.083, 0.35, 0.014, 0.01, '').box(0, 1.51, 0.083, 0.014, 0.23, 0.01, '');
  m.pop();
  // cable from it across the floor
  m.set('#e8601c', 0.05, 0.4).tube(
    [
      [3.85, 0.02, -4.55],
      [4.2, 0.02, -3.6],
      [4.0, 0.02, -2.2],
      [4.35, 0.02, -1.0],
    ],
    0.014,
    5,
  );
  // waste can and a creeper
  m.set('#8a8e9c', 0.03, 0.7).cyl(RIGHT - 0.45, 0, 5.65, 0.2, 0.23, 0.55, 12);

  // ---------- fluorescent tubes, hung on chains ----------
  for (const [x, z, ry] of [
    [-2.6, -2.6, 0],
    [2.4, -2.6, 0],
    [-3.0, 1.6, 0],
    [2.9, 1.6, 0],
    [-0.4, 4.4, Math.PI / 2],
  ]) {
    m.move(x, 0, z, ry);
    m.set('#c9ccd8', 0.05, 0.8).box(0, 3.3, 0, 0.3, 0.07, 1.55);
    for (const s of [-1, 1]) {
      m.set('#e0eeff', 3.2).bar([s * 0.075, 3.285, -0.7], [s * 0.075, 3.285, 0.7], 0.045, 6);
      m.set('#5a5a68', 0.02, 0.6).bar([0, 3.36, s * 0.55], [0, HIGH, s * 0.55], 0.012);
    }
    m.pop();
  }
}

/** The shop's mark in bent glass: an owl. Drawn in wall space, z out from the wall */
function owl(m, g, x, y, z, k) {
  const at = ([px, py]) => [x + px * k, y + py * k, z];
  const line = (pts, color, power) => {
    m.set(color, power).tube(pts.map(at), 0.016 * k, 6);
  };
  const ring = (cx, cy, rr, color, power, n = 14) =>
    line(
      Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * rr, cy + Math.sin((i / n) * 6.2832) * rr]),
      color,
      power,
    );
  // a dark backing so the tubes read
  m.set('#181020', 0.02, 0.4).box(x, y - 0.5 * k, 0.11, 1.0 * k, 1.04 * k, 0.04, 'b');
  line(
    [
      [-0.42, 0.45],
      [-0.2, 0.3],
      [0, 0.36],
      [0.2, 0.3],
      [0.42, 0.45],
      [0.38, 0.1],
      [0.34, -0.22],
      [0.16, -0.42],
      [-0.16, -0.42],
      [-0.34, -0.22],
      [-0.38, 0.1],
      [-0.42, 0.45],
    ],
    '#ffb23c',
    3.4,
  );
  for (const s of [-1, 1]) {
    ring(s * 0.16, 0.1, 0.13, '#ffe9c0', 3.6);
    ring(s * 0.16, 0.1, 0.035, '#7ff0e0', 4.5, 8);
    line(
      [
        [s * 0.34, -0.05],
        [s * 0.22, -0.2],
        [s * 0.24, -0.33],
      ],
      '#ffb23c',
      3,
    );
    line(
      [
        [s * 0.06, -0.44],
        [s * 0.1, -0.5],
        [s * 0.18, -0.47],
      ],
      '#ff5a8a',
      3,
    );
  }
  line(
    [
      [-0.05, -0.02],
      [0, -0.12],
      [0.05, -0.02],
    ],
    '#ff5a8a',
    3.6,
  );
}

// ---------------------------------------------------------------- outside the shutter
function lane(m, g, P, r) {
  const far = FRONT - 6.2;
  // the far kerb and pavement
  m.set('#5a5460', 0.02, 0.35).box(0, 0, far + 0.55, 30, 0.14, 1.1);
  m.set('#c89a30', 0.08, 0.3).box(0, 0, far + 1.14, 30, 0.04, 0.08);
  // shops across the lane, lit rooms upstairs
  const fronts = [
    [-11.5, 4.6, 7.4, '#4a3a4a', 1, 0.21],
    [-6.6, 5.0, 6.0, '#5a4048', 0, 0.47],
    [-1.4, 5.2, 8.2, '#3c3a52', 4, 0.73],
    [3.8, 4.8, 5.6, '#56443c', 0, 0.13],
    [8.8, 4.8, 7.0, '#384050', 1, 0.89],
    [13.2, 3.8, 6.0, '#4a3448', 3, 0.35],
  ];
  for (const [x, w, h, wall, style, seed] of fronts) {
    m.building(x, 2.7, far - 2, w - 0.12, h - 2.7, 4, { wall, style, seed, bright: 1.3, cw: 1.6, fh: 2.2 });
    // ground floor: a dark front with a lit window, a door and an awning
    m.set(wall, 0.03, 0.2).box(x, 0, far - 2, w - 0.12, 2.7, 4, 'd');
  }
  const window_ = (x, w, color, k) => {
    m.set(color, k).box(x, 0.55, far + 0.02, w, 1.55, 0.03, 'b');
    m.set('#201820', 0.02);
    for (let i = 0; i <= 3; i++) m.box(x - w / 2 + (i * w) / 3, 0.5, far + 0.05, 0.07, 1.65, 0.03, 'b');
    m.box(x, 0.48, far + 0.05, w + 0.1, 0.09, 0.05).box(x, 2.08, far + 0.05, w + 0.1, 0.09, 0.05);
    g.set(color, 0.2, 0, 1).quad([x - w, 0.02, far + 3], [x + w, 0.02, far + 3], [x + w, 0.02, far], [x - w, 0.02, far]);
  };
  window_(-6.5, 2.8, '#ffb062', 1.15);
  window_(-1.4, 2.2, '#b8e8ff', 0.95);
  window_(4.1, 2.6, '#ffc878', 1.05);
  window_(9.4, 2.4, '#ff8ab0', 0.8);
  // awnings
  for (const [x, w, c] of [
    [-6.5, 3.3, '#b8342c'],
    [4.1, 3.1, '#2a6a58'],
  ]) {
    for (let i = 0; i < 8; i++)
      m.set(i % 2 ? c : '#e8dcc0', 0.16, 0.25).box(x - w / 2 + (i + 0.5) * (w / 8), 2.22, far + 0.32, w / 8, 0.1, 0.66);
    m.set(c, 0.2).box(x, 2.1, far + 0.64, w, 0.14, 0.03);
  }
  m.set('#ffffff', 2.0, 0, 1).sign(P.ramen, -6.5, 2.45, far + 0.14, 2.3);
  m.set('#ffffff', 2.2, 0, 1).sign(P.coffee, 4.1, 2.46, far + 0.14, 1.8);
  // upright neon boxes standing off the walls
  const blade = (rect, x, y, w) => {
    const h = (w * rect.h) / rect.w;
    m.set('#1a1420', 0.02).box(x, y - 0.05, far + 0.22, w + 0.1, h + 0.1, 0.16);
    m.set('#ffffff', 2.3, 0, 1).sign(rect, x, y, far + 0.32, w);
  };
  blade(P.snack, 1.2, 1.5, 0.58);
  blade(P.sake, -3.7, 1.4, 0.66);
  blade(P.hotel, 7.0, 3.1, 1.5);
  blade(P.snack, -9.2, 2.2, 0.62);
  // vending machines
  for (const x of [-3.0, 1.95]) {
    m.set('#24344c', 0.05, 0.6).box(x, 0, far + 0.45, 0.98, 1.82, 0.6);
    m.set('#ffffff', 1.15, 0, 1).sign(P.vend, x, 0.14, far + 0.775, 0.92, 1.64);
    g.set('#a8d0ff', 0.22, 0, 1).quad(
      [x - 1.4, 0.16, far + 2.6],
      [x + 1.4, 0.16, far + 2.6],
      [x + 1.4, 0.16, far + 0.7],
      [x - 1.4, 0.16, far + 0.7],
    );
  }
  // pole and wires
  m.set('#4a4450', 0.02, 0.3).cyl(5.9, 0, far + 1.05, 0.15, 0.11, 8, 8);
  m.set('#8a8690', 0.02, 0.6)
    .box(5.9, 5.2, far + 1.05, 1.1, 0.09, 0.09)
    .box(5.9, 4.6, far + 1.05, 0.7, 0.08, 0.08);
  m.set('#0a0810', 0.02);
  for (const [y, z] of [
    [5.25, -0.5],
    [4.65, 0.2],
    [3.6, 0.6],
  ])
    m.tube(
      [
        [-15, y - 0.2, far + 0.5 + z],
        [-5, y - 0.55, far + 0.8 + z * 0.5],
        [5.9, y, far + 1.05],
      ],
      0.012,
      4,
    );
  // a street lamp head and its pool
  m.set('#3a3644', 0.02, 0.5)
    .cyl(-4.6, 0, far + 1.05, 0.07, 0.06, 3.4, 6)
    .bar([-4.6, 3.35, far + 1.05], [-4.6, 3.45, far + 1.7], 0.07);
  m.set('#ffb45a', 4).box(-4.6, 3.34, far + 1.7, 0.2, 0.08, 0.36, 't');
  g.set('#ffb45a', 0.22, 0, 1).quad([-6.8, 0.02, far + 4], [-2.4, 0.02, far + 4], [-2.4, 0.02, far + 1.2], [-6.8, 0.02, far + 1.2]);
  // a bicycle against the far wall
  m.set('#2a8a9a', 0.12, 0.6);
  for (const x of [-9.2, -8.2]) m.geo(new THREE.TorusGeometry(0.3, 0.025, 5, 20), M4(x, 0.46, far + 0.5));
  m.tube(
    [
      [-9.2, 0.46, far + 0.5],
      [-8.85, 0.85, far + 0.5],
      [-8.35, 0.82, far + 0.5],
      [-8.7, 0.46, far + 0.5],
      [-9.2, 0.46, far + 0.5],
    ],
    0.018,
    5,
  );
  // our own sign, seen from inside as a lit box over the pavement beyond the shutter
  for (const x of [OPEN.x0 - 0.6, OPEN.x1 + 0.6]) m.set('#4a4450', 0.02).box(x, 0, FRONT - 0.6, 0.12, 3.4, 0.12);
}

/** Shop front seen from the inside: the lintel's own signs */
function lintelSigns(m, g, P) {
  m.move(0, 0, FRONT);
  owl(m, g, -1.9, 3.27, 0.2, 0.55);
  m.set('#4a3420', 0.02, 0.5).box(0.35, 2.98, 0.29, 2.55, 0.62, 0.04, 'b');
  m.set('#ffffff', 0.85, 0, 1).sign(P.name, 0.35, 3.01, 0.33, 2.45, 0.56);
  m.pop();
}

/** Returns {mesh source, glow source, atlas} */
export function buildRoom() {
  const atlas = new Atlas(1024),
    m = new Mesher(),
    g = new Mesher(),
    r = rng(19),
    P = pictures(atlas);
  shell(m, g);
  furnish(m, g, P, r);
  lintelSigns(m, g, P);
  lane(m, g, P, r);
  return { atlas, m, g };
}

/** Gen Tachibana's namesake, the mechanic: overalls, rolled sleeves, a cap, a towel, a spanner. Faces +z, feet at 0 */
export function mechanic(m) {
  const overall = '#2c4a7a',
    shirt = '#b8b2a4',
    skin = '#a06a4a',
    boot = '#1c1418';
  const ball = (x, y, z, rx, ry, rz, d = 1) => m.geo(new THREE.IcosahedronGeometry(1, d), M4(x, y, z, 0, 0, 0, rx, ry, rz));
  for (const s of [-1, 1]) {
    m.set(boot, 0.03, 0.4).box(s * 0.13, 0, 0.05, 0.14, 0.1, 0.27);
    m.set(overall, 0.06, 0.1)
      .bar([s * 0.13, 0.09, 0], [s * 0.115, 0.5, 0.01], 0.15, 8)
      .bar([s * 0.115, 0.5, 0.01], [s * 0.09, 0.92, 0], 0.18, 8);
    m.set('#1c2c48', 0.03).box(s * 0.12, 0.46, 0.085, 0.12, 0.14, 0.03);
  }
  // hips, belt, bib and straps
  m.set(overall, 0.06, 0.1);
  ball(0, 0.94, 0, 0.19, 0.12, 0.13);
  m.set('#181420', 0.02, 0.5).cyl(0, 0.98, 0, 0.165, 0.165, 0.055, 12, false);
  m.set(shirt, 0.04, 0.08).cyl(0, 1.0, 0, 0.155, 0.215, 0.44, 12);
  ball(0, 1.43, 0, 0.23, 0.1, 0.14);
  m.set(overall, 0.07, 0.1).box(0, 1.02, 0.155, 0.25, 0.28, 0.06).box(0, 1.02, -0.14, 0.26, 0.2, 0.05);
  for (const s of [-1, 1])
    m.bar([s * 0.1, 1.28, 0.19], [s * 0.13, 1.5, 0.08], 0.045).bar([s * 0.13, 1.5, 0.08], [s * 0.08, 1.2, -0.16], 0.045);
  m.set('#d8a830', 0.18, 0.6).box(-0.095, 1.25, 0.19, 0.03, 0.03, 0.015).box(0.095, 1.25, 0.19, 0.03, 0.03, 0.015);
  m.set('#cfd3e0', 0.1, 0.9).box(0.06, 1.13, 0.19, 0.02, 0.13, 0.012);
  // one hand on the hip, the other holding a spanner
  m.set(shirt, 0.04, 0.08).bar([-0.22, 1.42, 0], [-0.37, 1.17, -0.02], 0.115, 8).bar([0.22, 1.42, 0], [0.33, 1.14, 0.02], 0.115, 8);
  m.set(skin, 0.07, 0.15).bar([-0.37, 1.17, -0.02], [-0.17, 1.02, 0.07], 0.072, 8).bar([0.33, 1.14, 0.02], [0.29, 1.03, 0.27], 0.072, 8);
  ball(-0.16, 1.01, 0.09, 0.045, 0.045, 0.05);
  ball(0.29, 1.02, 0.29, 0.045, 0.045, 0.05);
  spanner(m, 0.29, 0.9, 0.33, 0.24);
  // head: face, ears, grey hair, moustache, the cap with its peak
  m.set(skin, 0.07, 0.15).cyl(0, 1.48, 0, 0.052, 0.05, 0.09, 10, false);
  ball(0, 1.64, 0.005, 0.095, 0.115, 0.105, 2);
  for (const s of [-1, 1]) ball(s * 0.097, 1.635, -0.005, 0.018, 0.032, 0.022);
  ball(0, 1.625, 0.112, 0.018, 0.024, 0.02);
  m.set('#b8b4bc', 0.06);
  ball(0, 1.655, -0.038, 0.102, 0.085, 0.09);
  m.box(0, 1.582, 0.104, 0.07, 0.018, 0.015).box(-0.038, 1.664, 0.101, 0.035, 0.012, 0.012).box(0.038, 1.664, 0.101, 0.035, 0.012, 0.012);
  m.set('#181018').box(-0.035, 1.642, 0.103, 0.018, 0.012, 0.008).box(0.035, 1.642, 0.103, 0.018, 0.012, 0.008);
  m.set('#a8332c', 0.08, 0.15);
  ball(0, 1.72, -0.005, 0.11, 0.062, 0.115, 2);
  m.box(0, 1.695, 0.125, 0.14, 0.022, 0.1);
  m.set('#f4ecd8', 0.3).box(0, 1.72, 0.108, 0.05, 0.035, 0.012);
  // towel round the neck
  m.set('#e8e4da', 0.08).geo(new THREE.TorusGeometry(0.085, 0.028, 6, 16), M4(0, 1.5, 0.01, Math.PI / 2 + 0.15));
  m.bar([-0.06, 1.49, 0.09], [-0.1, 1.28, 0.2], 0.06).bar([0.07, 1.49, 0.085], [0.09, 1.36, 0.18], 0.055);
  return m;
}
export { lin };
