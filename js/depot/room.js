// The police garage under the station, built once. Room space: x right, y up, the turntable at 0, 0; six bays along the far wall (z = FAR), the camera
// stands on the near side (+z). The equipment store is on the left wall, the workbench on the right one, the way out behind the bench.
import { Mesher, Atlas, rng } from '../kit.js';

export const LEFT = -9.4,
  RIGHT = 9.4,
  FAR = -9.4,
  NEAR = 9.2,
  HIGH = 4.7,
  /** Middle of bay i, where a parked car stands */
  BAY = i => -7.5 + i * 3,
  BAY_Z = -6.3,
  /** Where the stand is for the tools and for the parts, [x, z] */
  STORE = [-6.35, 2.6],
  BENCH = [6.35, 2.6],
  DISC = 2.95; // the turntable's radius

const WHITE = '#ffffff',
  STEEL = ['#8d93a3', 0.02, 0.75],
  DARK = ['#1a1a22', 0.01, 0.4],
  YELLOW = ['#e0a81c', 0.03, 0.4];

const pair = (atlas, jp, en, o = {}) => atlas.sign(jp, { size: 30, pad: 8, sub: en, subSize: 14, ...o });

export function buildRoom() {
  const atlas = new Atlas(1024),
    m = new Mesher(),
    g = new Mesher(),
    r = rng(77);
  const text = (s, size, color, pad = 4, bg = null) =>
    atlas.draw(Atlas.measure(s, size) + pad * 2, size + pad * 2, (c, w, h) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
      }
      Atlas.text(c, s, pad, pad, color, size);
    });
  const lit = (k = 1.3) => m.set(WHITE, k, 0, 1),
    painted = (gloss = 0.3) => m.set(WHITE, 0, gloss, 8);
  /** A wall's own space: x along it, z out of it into the room */
  const wall = (side, fn) => {
    const [x, z, ry] = { far: [0, FAR, 0], left: [LEFT, 0, Math.PI / 2], right: [RIGHT, 0, -Math.PI / 2], near: [0, NEAR, Math.PI] }[side];
    m.move(x, 0, z, ry);
    g.move(x, 0, z, ry);
    fn();
    m.pop();
    g.pop();
  };
  const halo = (x, y, z, w, h, color, k) =>
    g.set(color, k, 0, 1).quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]);
  const stripes = (x, y0, y1, z, w, d) => {
    // yellow and black round the foot of a pillar
    const n = Math.round((y1 - y0) / 0.17);
    for (let i = 0; i < n; i++) m.set(...(i % 2 ? DARK : YELLOW)).box(x, y0 + (i * (y1 - y0)) / n, z, w, (y1 - y0) / n, d, 'du');
  };

  // ---------- shell: painted below, bare concrete above, beams over it ----------
  for (const [side, half] of [
    ['far', RIGHT],
    ['left', NEAR + 0.1],
    ['right', NEAR + 0.1],
    ['near', RIGHT],
  ])
    wall(side, () => {
      m.set('#262c3a', 0.012, 0.35).quad([-half, 0, 0], [half, 0, 0], [half, 1.35, 0], [-half, 1.35, 0]);
      m.set('#4b4e5b', 0.012, 0.06).quad([-half, 1.35, 0], [half, 1.35, 0], [half, HIGH, 0], [-half, HIGH, 0]);
      m.set('#c9a24a', 0.05, 0.4).box(0, 1.33, 0.006, half * 2, 0.05, 0.012, '');
      m.set('#12131a', 0.01, 0.4).box(0, 0, 0.02, half * 2, 0.14, 0.04, '');
      m.set('#3a3c48', 0.008);
      for (let x = -half + 1.5; x < half; x += 3) m.box(x, 1.4, 0.004, 0.02, HIGH - 1.4, 0.008, ''); // joints of the shuttering
      m.set('#2b2d38', 0.006);
      for (let x = -half + 0.75; x < half; x += 1.5) for (const y of [2.1, 3.5]) m.cyl(x, y, 0.004, 0.03, 0.03, 0.02, 6);
    });
  m.set('#23242e', 0.008, 0.05).quad([LEFT, HIGH, NEAR], [LEFT, HIGH, FAR], [RIGHT, HIGH, FAR], [RIGHT, HIGH, NEAR]);
  m.quad([LEFT, HIGH, FAR], [LEFT, HIGH, NEAR], [RIGHT, HIGH, NEAR], [RIGHT, HIGH, FAR]);
  for (let i = -2; i <= 2; i++) m.set('#33353f', 0.008, 0.06).box(i * 3.76, HIGH - 0.42, 0, 0.36, 0.42, NEAR - FAR, '');
  for (const z of [-3.6, 3.4]) m.set('#2f313b', 0.008, 0.06).box(0, HIGH - 0.34, z, RIGHT * 2, 0.34, 0.4, '');

  // ---------- pillars ----------
  for (const x of [-4.5, 4.5])
    for (const z of [-3.7]) {
      m.set('#54576a', 0.012, 0.1).box(x, 0, z, 0.46, HIGH, 0.46);
      stripes(x, 0.02, 1.22, z, 0.5, 0.5);
      painted(0.2);
      const s = text(x < 0 ? 'A' : 'B', 60, '#f1e6c8', 6, '#2a3350');
      m.sign(s, x, 2.0, z + 0.235, 0.36);
      m.set('#c22018', 0.05, 0.6).cyl(x + 0.33, 0.5, z + 0.05, 0.08, 0.08, 0.46, 12); // extinguisher
      m.set(...DARK).cyl(x + 0.33, 0.96, z + 0.05, 0.03, 0.03, 0.07, 8);
    }

  // ---------- pipes, ducts and cable trays ----------
  const run = (y, z, rad, c) => m.set(...c).bar([LEFT, y, z], [RIGHT, y, z], rad * 2, 8);
  run(4.02, -8.6, 0.13, ['#6f7484', 0.01, 0.55]);
  run(3.86, -8.25, 0.06, ['#b2342c', 0.02, 0.5]);
  run(4.12, -8.0, 0.05, ['#6f7484', 0.01, 0.5]);
  for (const x of [-7, -1, 1, 7]) m.set(...DARK).box(x, 3.74, -8.3, 0.05, 0.6, 0.9, '');
  m.set('#7b8090', 0.012, 0.5);
  for (let i = 0; i < 9; i++) m.box(8.7, 3.6, -8 + i * 2 + 0.06, 0.7, 0.5, 1.94, ''); // the air duct
  m.set(...DARK);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) if (i % 3 === 1) m.box(8.34, 3.68 + k * 0.08, -8 + i * 2, 0.012, 0.03, 1.1, '');
  m.set('#4a4e5c', 0.01, 0.5);
  for (const s of [-1, 1]) m.box(-8.4 + s * 0.17, 3.9, 0, 0.02, 0.09, 17.6, '');
  for (let z = -8.6; z < 8.6; z += 0.6) m.box(-8.4, 3.9, z, 0.34, 0.014, 0.03, '');
  for (let i = 0; i < 4; i++)
    m.set(['#17181e', '#20222c', '#3a1c1c', '#17181e'][i], 0.01, 0.3).box(-8.5 + i * 0.07, 3.92, 0, 0.045, 0.04, 17.6, '');

  // ---------- light: tubes over the bays, a frame of light over the turntable ----------
  const tube = (x, z, len, along, color = '#dfe9ff', k = 5, y = 4.02) => {
    const w = along === 'x' ? [len, 0.05] : [0.05, len],
      c = along === 'x' ? [len + 0.1, 0.2] : [0.2, len + 0.1];
    m.set('#d6d8de', 0.05, 0.4).box(x, y + 0.045, z, c[0], 0.06, c[1], '');
    m.set(...DARK).box(x, y + 0.1, z, 0.04, HIGH - y - 0.1, 0.04, '');
    m.set(color, k).box(x, y, z, w[0], 0.05, w[1], '');
  };
  for (let i = 0; i < 6; i++) tube(BAY(i), -5.4, 1.5, 'x', '#cfe0ff', 4);
  for (const s of [-1, 1]) {
    tube(s * 1.55, 0, 4.4, 'z', '#fff2dc', 6, 3.72);
    tube(s * 2.35, 0, 4.4, 'z', '#fff2dc', 5, 3.72);
  }
  for (const z of [-2.6, 2.6]) tube(0, z, 3.4, 'x', '#fff2dc', 5, 3.72);
  for (const x of [-6.35, 6.35]) {
    tube(x, 1.1, 1.6, 'x', '#fff0d8', 3.6);
    tube(x, 6.4, 1.6, 'x', '#cfe0ff', 3);
  }

  // ---------- the far wall: six bays with their numbers, the garage's name ----------
  wall('far', () => {
    for (let i = 0; i < 6; i++) {
      const x = BAY(i);
      m.set('#0f1016', 0.01, 0.5).box(x, 2.42, 0.05, 1.0, 0.62, 0.1, '');
      lit(1.5);
      m.sign(text(String(i + 1), 72, '#ffe9b8', 6, '#20130a'), x - 0.24, 2.47, 0.115, 0.4, 0.52);
      lit(1.1);
      m.sign(
        atlas.sign('号車', { fg: '#ffd88a', bg: '#20130a', frame: '#20130a', size: 26, pad: 5, sub: 'BAY', subSize: 12 }),
        x + 0.22,
        2.5,
        0.115,
        0.42,
        0.46,
      );
      halo(x, 2.7, 0.14, 1.8, 1.3, '#ffb060', 0.09);
      // bump stop, charger, hose
      m.set('#1b1b22', 0.01, 0.2).box(x, 0.02, 1.02, 1.7, 0.13, 0.16, '');
      for (const s of [-1, 1]) m.set(...YELLOW).box(x + s * 0.55, 0.03, 1.02, 0.18, 0.125, 0.166, '');
      m.set('#39405a', 0.02, 0.5).box(x + 1.18, 1.0, 0.09, 0.3, 0.42, 0.18, '');
      m.set('#3ade80', 3).box(x + 1.1, 1.3, 0.185, 0.03, 0.03, 0.012, '');
      m.set('#f2b134', 2).box(x + 1.18, 1.3, 0.185, 0.03, 0.03, 0.012, '');
      m.set(...DARK).bar([x + 1.18, 1.02, 0.17], [x + 1.18, 0.5, 0.24], 0.022, 5);
      m.bar([x + 1.18, 0.5, 0.24], [x + 0.9, 0.1, 0.6], 0.022, 5);
    }
    // the name in light, over the middle
    m.set('#0d0e14', 0.01, 0.6).box(0, 3.18, 0.07, 6.3, 0.66, 0.14, '');
    m.set('#c9a24a', 0.1, 0.8, 0);
    for (const y of [3.18, 3.82]) m.box(0, y, 0.15, 6.3, 0.025, 0.02, '');
    lit(1.7);
    m.sign(text('警察車庫', 80, '#fff1cf'), -1.5, 3.24, 0.16, 2.3, 0.54);
    lit(1.4);
    m.sign(text('POLICE GARAGE', 60, '#ffb84a'), 1.35, 3.3, 0.16, 2.9, 0.44);
    halo(0, 3.5, 0.2, 8.4, 2.2, '#ffb45a', 0.12);
    // two red lamps that turn, one at each end of the sign
    for (const s of [-1, 1]) {
      m.set(...DARK).cyl(s * 3.5, 3.38, 0.2, 0.11, 0.11, 0.05, 12);
      m.set([1, 0.03, 0.02], 4, 0.5, 4, s > 0 ? 0 : 0.5).cyl(s * 3.5, 3.43, 0.2, 0.085, 0.07, 0.17, 12);
    }
    painted(0.2);
    m.sign(pair(atlas, '安全第一', 'SAFETY FIRST', { fg: '#1d7a46', bg: '#eceadf' }), -9.0 + 0.45, 1.75, 0.02, 0.8);
    m.sign(pair(atlas, '前進駐車禁止', 'BACK IN ONLY', { fg: '#b3261e', bg: '#eceadf', size: 22 }), 9.0 - 0.45, 1.75, 0.02, 0.8);
  });

  // ---------- left: the equipment store behind its mesh ----------
  wall('left', () => {
    // wall space: x along the wall. The stand is opposite x = -STORE[1]
    const X = -STORE[1];
    m.set('#10131c', 0.02, 0.2).box(X, 0.1, 0.03, 5.2, 3.0, 0.06, '');
    // back board with rows of kit
    for (const y of [0.55, 1.12, 1.72, 2.3]) {
      m.set('#5b6072', 0.03, 0.6).box(X, y, 0.36, 5.1, 0.04, 0.56, '');
      m.set('#fff0d0', 1.6).box(X, y - 0.012, 0.62, 4.9, 0.012, 0.02, ''); // a strip of light under each shelf
    }
    for (const s of [-1, 0, 1]) m.set('#454a5a', 0.02, 0.5).box(X + s * 2.52, 0.1, 0.36, 0.05, 3.0, 0.56, '');
    // helmets
    for (let i = 0; i < 9; i++) {
      const x = X - 2.25 + i * 0.27;
      m.set(i % 4 === 3 ? '#1b2c5e' : '#e8e6de', 0.03, 0.75).cyl(x, 2.34, 0.4, 0.105, 0.095, 0.1, 12);
      m.cyl(x, 2.44, 0.4, 0.095, 0.045, 0.06, 12);
      m.set('#0d0d12', 0.01, 0.8).box(x, 2.37, 0.5, 0.15, 0.07, 0.03, '');
      m.set('#c9a24a', 0.15, 0.8).box(x, 2.45, 0.488, 0.03, 0.03, 0.012, '');
    }
    // cones, radios on charge, lamps, cases
    for (let i = 0; i < 8; i++) {
      const x = X + 0.25 + i * 0.28;
      m.set('#16171e', 0.02, 0.5).box(x, 2.34, 0.42, 0.13, 0.2, 0.09, '');
      m.set('#16171e', 0.02, 0.3).bar([x + 0.04, 2.54, 0.42], [x + 0.04, 2.72, 0.42], 0.014, 5);
      m.set(i % 3 ? '#3ade80' : '#ff4030', 3).box(x - 0.03, 2.5, 0.468, 0.016, 0.016, 0.008, '');
      m.set('#6fd0ff', 0.8).box(x, 2.43, 0.468, 0.08, 0.05, 0.006, '');
    }
    for (let i = 0; i < 7; i++) {
      const x = X - 2.2 + i * 0.33;
      m.set('#e8551c', 0.05, 0.4).cyl(x, 1.76, 0.38, 0.12, 0.02, 0.4, 12);
      m.set('#f4f1e6', 0.12, 0.3).cyl(x, 1.9, 0.38, 0.087, 0.062, 0.09, 12, false);
    }
    for (let i = 0; i < 4; i++) {
      const x = X + 0.42 + i * 0.6;
      m.set(['#27324e', '#3b2a22', '#27324e', '#2e2f38'][i], 0.03, 0.4).box(x, 1.76, 0.38, 0.5, 0.36, 0.36, '');
      m.set('#c9ccd4', 0.04, 0.8);
      for (const s of [-1, 1]) m.box(x + s * 0.14, 1.96, 0.565, 0.05, 0.05, 0.012, '');
      painted(0.2);
      m.sign(text(['照明', '救急', '記録', '工具'][i], 26, '#f0e6cc', 3, '#151824'), x, 1.8, 0.565, 0.2);
    }
    for (let i = 0; i < 6; i++) {
      // vests, folded
      const x = X - 2.15 + i * 0.4;
      for (let k = 0; k < 3; k++)
        m.set(['#1b2c5e', '#c8d43a', '#1b2c5e'][(i + k) % 3], (i + k) % 3 === 1 ? 0.14 : 0.03, 0.1).box(
          x,
          1.16 + k * 0.1,
          0.4,
          0.33,
          0.09,
          0.36,
          '',
        );
      m.set('#e8e6de', 0.2, 0.5).box(x, 1.2, 0.582, 0.33, 0.03, 0.006, '');
    }
    for (let i = 0; i < 5; i++) {
      // batons of light
      const x = X + 0.35 + i * 0.44;
      m.set('#ff3a20', 1.9).bar([x - 0.15, 1.22, 0.42], [x + 0.12, 1.22, 0.42], 0.05, 8);
      m.set(...DARK).bar([x + 0.12, 1.22, 0.42], [x + 0.26, 1.22, 0.42], 0.045, 8);
    }
    for (let i = 0; i < 5; i++) {
      const x = X - 2.1 + i * 1.03;
      m.set(i % 2 ? '#2a2c36' : '#4a2f1c', 0.02, 0.3).box(x, 0.16, 0.36, 0.86, 0.36, 0.5, '');
      m.set('#c9ccd4', 0.04, 0.8).box(x, 0.32, 0.62, 0.2, 0.03, 0.02, '');
    }
    // the mesh doors, slid open to both sides
    for (const s of [-1, 1]) {
      const c = X + s * 3.5;
      m.set('#707688', 0.02, 0.6);
      for (const y of [0.08, 1.6, 3.1]) m.box(c, y, 0.75, 1.7, 0.05, 0.05, '');
      for (const q of [-0.85, 0, 0.85]) m.box(c + q, 0.08, 0.75, 0.05, 3.05, 0.05, '');
      for (let i = -11; i <= 11; i++) m.box(c + i * 0.075, 0.1, 0.75, 0.008, 3.0, 0.008, '');
      for (let i = 0; i < 26; i++) m.box(c, 0.2 + i * 0.115, 0.75, 1.68, 0.008, 0.008, '');
    }
    m.set('#0d0e14', 0.01, 0.6).box(X, 3.22, 0.42, 3.4, 0.5, 0.12, '');
    lit(1.5);
    m.sign(text('装備品保管庫', 60, '#dff3ff'), X - 0.62, 3.28, 0.49, 1.9, 0.38);
    lit(1.2);
    m.sign(text('EQUIPMENT', 44, '#6fc8ff'), X + 0.98, 3.33, 0.49, 1.1, 0.26);
    halo(X, 3.45, 0.52, 4.6, 1.4, '#7cc8ff', 0.1);
    painted(0.2);
    m.sign(pair(atlas, '無断持出禁止', 'SIGN IT OUT', { fg: '#b3261e', bg: '#eceadf', size: 22 }), X + 3.5, 1.72, 0.79, 0.72);
    // a drinks machine by the bays, because every garage has one
    const V = 3.4;
    m.set('#d8d9de', 0.03, 0.6).box(V, 0.06, 0.42, 1.0, 1.84, 0.72);
    m.set('#eaf4ff', 1.5).box(V, 1.02, 0.786, 0.88, 0.78, 0.012, '');
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 9; i++) {
        m.set(['#c8242c', '#2a62b8', '#e8b020', '#2c8a58', '#5a3420', '#e0e0e0'][(i * 5 + k * 7) % 6], 0.55, 0.5).cyl(
          V - 0.37 + i * 0.0925,
          1.05 + k * 0.255,
          0.81,
          0.03,
          0.03,
          0.15,
          8,
        );
        m.set(k === 2 ? '#ff5a40' : '#6fd0ff', 1.6).box(V - 0.37 + i * 0.0925, 1.22 + k * 0.255, 0.8, 0.05, 0.02, 0.012, '');
      }
    m.set(...DARK).box(V, 0.22, 0.786, 0.7, 0.2, 0.014, '');
    m.set('#1c4fa0', 0.12, 0.5).box(V, 0.5, 0.786, 0.88, 0.44, 0.012, '');
    lit(0.9);
    m.sign(text('つめた〜い', 30, '#ffffff'), V, 0.62, 0.8, 0.6);
    halo(V, 1.4, 1.0, 2.4, 2.4, '#bfe0ff', 0.12);
    // lockers beyond it
    for (let i = 0; i < 5; i++) {
      const x = 5 + i * 0.46;
      m.set('#5e6b86', 0.02, 0.5).box(x, 0.06, 0.26, 0.45, 1.9, 0.5);
      m.set('#2c3346', 0.01, 0.3);
      for (let k = 0; k < 4; k++) m.box(x, 1.66 + k * 0.05, 0.512, 0.24, 0.014, 0.006, '');
      m.set('#d8dbe6', 0.05, 0.9).box(x + 0.15, 1.05, 0.52, 0.02, 0.1, 0.02, '');
    }
  });

  // ---------- right: the bench where Okabe's people work, and the shutter to the street ----------
  wall('right', () => {
    const X = BENCH[1];
    // pegboard with tools
    m.set('#3c4458', 0.02, 0.15).box(X, 1.15, 0.03, 4.6, 1.5, 0.05, '');
    m.set('#20242f', 0.01);
    for (let i = 0; i < 38; i++)
      for (let k = 0; k < 11; k++) m.box(X - 2.2 + i * 0.119, 1.24 + k * 0.125, 0.056, 0.014, 0.014, 0.003, 'dulr');
    for (let i = 0; i < 9; i++) {
      const len = 0.52 - i * 0.034,
        x = X - 2.0 + i * 0.17;
      m.set('#cfd3e0', 0.06, 0.9).box(x, 2.45 - len, 0.08, len * 0.1, len, 0.016, '');
      m.cyl(x, 2.45 - len - 0.03, 0.08, len * 0.12, len * 0.12, 0.05, 10);
      m.box(x, 2.43, 0.08, len * 0.26, len * 0.14, 0.018, '');
    }
    for (let i = 0; i < 6; i++) {
      const x = X - 0.2 + i * 0.14;
      m.set(['#c8242c', '#e0a81c', '#2a62b8'][i % 3], 0.06, 0.6).cyl(x, 2.24, 0.09, 0.024, 0.02, 0.15, 8);
      m.set('#cfd3e0', 0.05, 0.9).bar([x, 2.24, 0.09], [x, 1.98 + (i % 3) * 0.05, 0.09], 0.014, 5);
    }
    // a car's light bar, open for repair, hung on the board; a loop of cable; tape
    m.set('#8d93a3', 0.03, 0.8).box(X + 1.45, 1.42, 0.13, 1.2, 0.04, 0.12, '');
    for (const s of [-1, 1]) m.set([0.5, 0.012, 0.012], 0.22, 0.8).box(X + 1.45 + s * 0.36, 1.46, 0.13, 0.42, 0.12, 0.14, '');
    m.set('#d9d8d2', 0.04, 0.6).box(X + 1.45, 1.46, 0.13, 0.26, 0.1, 0.12, '');
    for (let i = 0; i < 3; i++)
      m.set(['#17181e', '#b3261e', '#e0a81c'][i], 0.04, 0.4).cyl(X + 1.0 + i * 0.34, 2.02, 0.09, 0.13, 0.13, 0.05, 16);
    // the bench: steel top, red drawers, a vice, a lamp, an oscilloscope
    m.set('#6a6f7e', 0.02, 0.6).box(X, 0.86, 0.42, 4.6, 0.06, 0.78, '');
    for (const s of [-1.55, 0, 1.55]) {
      m.set('#a81f24', 0.03, 0.6).box(X + s, 0.1, 0.4, 1.4, 0.74, 0.66, '');
      for (let k = 0; k < 4; k++) {
        m.set('#c8242c', 0.04, 0.7).box(X + s, 0.14 + k * 0.175, 0.735, 1.32, 0.155, 0.014, '');
        m.set('#d8dbe6', 0.08, 0.9).box(X + s, 0.25 + k * 0.175, 0.75, 1.1, 0.02, 0.02, '');
      }
    }
    m.set('#2a5aa8', 0.03, 0.6)
      .box(X - 1.85, 0.92, 0.55, 0.22, 0.16, 0.3, '')
      .box(X - 1.85, 1.02, 0.78, 0.22, 0.12, 0.08, '');
    m.set('#23242c', 0.02, 0.4).box(X + 0.1, 0.92, 0.3, 0.56, 0.38, 0.36, '');
    m.set('#0c3a2a', 0.5).box(X, 0.98, 0.482, 0.28, 0.26, 0.008, '');
    m.set('#5affa0', 3);
    for (let i = 0; i < 16; i++) m.box(X - 0.125 + i * 0.0165, 1.1 + Math.sin(i * 0.8) * 0.07, 0.488, 0.013, 0.012, 0.004, '');
    for (let i = 0; i < 6; i++)
      m.set('#c9ccd4', 0.05, 0.7).cyl(X + 0.22 + (i % 2) * 0.1, 0.98 + (i >> 1) * 0.1, 0.484, 0.022, 0.022, 0.03, 8);
    for (let i = 0; i < 6; i++)
      m.set(['#e8e2d0', '#d8364a', '#2a9ab0'][i % 3], 0.04, 0.5).cyl(X + 0.75 + i * 0.12, 0.92, 0.2, 0.045, 0.045, 0.2, 10);
    m.set(...DARK)
      .bar([X + 1.9, 0.92, 0.2], [X + 1.9, 1.35, 0.35], 0.022, 6)
      .bar([X + 1.9, 1.35, 0.35], [X + 1.6, 1.42, 0.6], 0.022, 6);
    m.set('#e0a81c', 0.06, 0.6).cyl(X + 1.55, 1.3, 0.62, 0.11, 0.05, 0.13, 12, false);
    m.set('#ffe0b0', 4).cyl(X + 1.55, 1.3, 0.62, 0.08, 0.04, 0.03, 10);
    // engine on a hoist chain, seen beside the board
    m.set('#0d0e14', 0.01, 0.6).box(X, 3.0, 0.1, 2.9, 0.5, 0.16, '');
    lit(1.5);
    m.sign(text('整備場', 60, '#fff0d8'), X - 0.72, 3.06, 0.19, 1.1, 0.38);
    lit(1.2);
    m.sign(text('WORKSHOP', 44, '#ffb84a'), X + 0.62, 3.11, 0.19, 1.2, 0.26);
    halo(X, 3.25, 0.22, 4.2, 1.3, '#ffb45a', 0.1);
    // tyres on their racks at the near end
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 4; i++) {
        m.move(X + 3 + i * 0.3, 0.55 + k * 0.8, 0.4, 0, 0, Math.PI / 2);
        m.set('#14131a', 0.02, 0.25).cyl(0, -0.11, 0, 0.32, 0.32, 0.22, 18);
        m.set('#8d909c', 0.03, 0.75).cyl(0, 0.112, 0, 0.18, 0.16, 0.012, 14);
        m.pop();
      }
    // the shutter, half up, and the wet ramp behind it
    const S = -2.2;
    m.set('#0a0b12', 0.01).box(S, 0.0, 0.012, 3.9, 3.05, 0.02, '');
    for (const s of [-1, 1]) m.set('#5b6072', 0.02, 0.5).box(S + s * 1.98, 0, 0.09, 0.14, 3.2, 0.18, '');
    m.set('#6a7186', 0.02, 0.55);
    for (let i = 0; i < 9; i++) m.box(S, 2.0 + i * 0.118, 0.07, 3.8, 0.1, 0.05 + (i % 2) * 0.012, '');
    m.set(...YELLOW).box(S, 1.94, 0.085, 3.8, 0.07, 0.07, '');
    // what lies outside: the neon of the street at the top of the ramp
    [
      ['#ff3a86', -1.2, 1.1, 0.5, 0.42],
      ['#38d0ff', 0.2, 1.3, 0.7, 0.26],
      ['#ffb040', 1.25, 0.95, 0.5, 0.5],
      ['#8a5aff', -0.4, 0.8, 0.3, 0.34],
    ].forEach(([c, x, y, w, h]) => {
      m.set(c, 2.4).box(S + x, y, 0.03, w, 0.05, 0.01, '');
      m.set(c, 1.5).box(S + x, y + h * 0.6, 0.03, w * 0.7, 0.05, 0.01, '');
      halo(S + x, y, 0.06, w * 3, 1.4, c, 0.18);
    });
    m.set('#15161f', 0.03, 0.8).quad([S - 1.9, 0, 0.03], [S + 1.9, 0, 0.03], [S + 1.4, 0.62, 0.028], [S - 1.4, 0.62, 0.028]);
    for (let i = 0; i < 4; i++) m.set(...YELLOW).box(S, 0.08 + i * 0.15, 0.034, 0.1, 0.07, 0.004, '');
    lit(1.8);
    m.sign(pair(atlas, '出口', 'EXIT', { fg: '#eafff2', bg: '#0e7a46', frame: '#0e7a46' }), S, 3.3, 0.12, 0.62);
    halo(S, 3.5, 0.2, 2, 1.2, '#3affa0', 0.12);
    painted(0.2);
    m.sign(pair(atlas, '高さ制限 2.3m', 'HEADROOM', { fg: '#b3261e', bg: '#f0c63a', size: 22 }), S, 3.0, 0.1, 1.0);
    m.set([1, 0.45, 0.04], 3, 0.5, 4, 0.2).cyl(S + 1.98, 3.26, 0.14, 0.08, 0.06, 0.15, 12);
  });

  // ---------- near wall, seen in the paint and when somebody turns the camera ----------
  wall('near', () => {
    m.set('#e9e6da', 0.12, 0.2).box(0, 1.3, 0.04, 3.4, 1.7, 0.05, '');
    painted(0.1);
    m.sign(text('巡回予定', 34, '#20222c'), -1.0, 2.62, 0.07, 0.9);
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 6; k++)
        m.set(r() < 0.3 ? '#b3261e' : '#2a3c78', 0.05).box(-1.4 + k * 0.24, 1.5 + i * 0.2, 0.068, 0.12 + r() * 0.08, 0.02, 0.004, '');
    m.set('#23482f', 0.1, 0.1).box(0.95, 1.42, 0.066, 1.2, 1.4, 0.008, '');
    m.set('#e8d060', 0.2);
    for (let i = 0; i < 4; i++)
      m.box(0.95, 1.6 + i * 0.3, 0.072, 1.1, 0.02, 0.004, '').box(0.55 + i * 0.27, 1.5, 0.072, 0.02, 1.2, 0.004, '');
    for (const x of [-5, 5]) {
      m.set('#dfe9ff', 2.2).box(x, 2.6, 0.06, 2.6, 0.08, 0.04, '');
    }
  });

  // ---------- things standing about ----------
  // a mechanic's trolley, cones round the turntable, a coil of hose, jerry cans
  for (const [x, z] of [
    [-3.5, 2.3],
    [3.5, 2.3],
    [-3.55, -2.35],
    [3.55, -2.35],
  ]) {
    m.set('#17181e', 0.01, 0.2).box(x, 0, z, 0.32, 0.03, 0.32);
    m.set('#e8551c', 0.06, 0.45).cyl(x, 0.03, z, 0.125, 0.025, 0.56, 14);
    m.set('#f4f1e6', 0.16, 0.4).cyl(x, 0.2, z, 0.094, 0.07, 0.13, 14, false).cyl(x, 0.4, z, 0.059, 0.041, 0.1, 14, false);
  }
  m.move(-8.55, 0, -2.6, 0.35);
  for (const s of [-1, 1])
    m.set(...DARK)
      .cyl(s * 0.3, 0, 0.16, 0.05, 0.05, 0.09, 8)
      .cyl(s * 0.3, 0, -0.16, 0.05, 0.05, 0.09, 8);
  m.set('#1d4e9e', 0.03, 0.7).box(0, 0.09, 0, 0.76, 0.72, 0.46);
  for (let k = 0; k < 4; k++) m.set('#d8dbe6', 0.06, 0.9).box(0, 0.24 + k * 0.16, 0.24, 0.6, 0.02, 0.02, '');
  m.set(...STEEL).box(0, 0.81, 0, 0.8, 0.03, 0.5);
  m.set('#c8242c', 0.05, 0.6).box(-0.18, 0.84, 0, 0.3, 0.12, 0.2, '');
  m.pop();
  for (let i = 0; i < 3; i++) {
    m.set(i === 1 ? '#c8242c' : '#3e5a34', 0.03, 0.5).box(8.7, 0, -7.4 + i * 0.28, 0.4, 0.46, 0.2);
    m.set(...DARK).box(8.7, 0.46, -7.4 + i * 0.28, 0.2, 0.05, 0.04, '');
  }

  // light standing in the air under the lamps
  const cone = (x, z, r0, r1, y0, y1, color, k) => {
    g.set(color, k, 2.4);
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        p = (q, rr, y) => [x + Math.cos(q) * rr, y, z + Math.sin(q) * rr];
      g.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1));
    }
  };
  cone(0, 0, 3.4, 2.0, 0.05, 3.7, '#ffe6c0', 0.022);
  for (let i = 0; i < 6; i++) cone(BAY(i), -5.4, 1.5, 0.5, 0.05, 4.0, '#bcd4ff', 0.02);
  return { atlas, m, g };
}
/** Painted on the floor: the numbers of the bays, an arrow, a warning. Laid flat, read from the near side */
export function buildPaint(atlas) {
  const m = new Mesher();
  const flat = (rect, x, z, w) => {
    const h = (w * rect.h) / rect.w;
    m.set('#ffffff', 0, 0.25, 8);
    m.quad(
      [x - w / 2, 0.006, z + h / 2],
      [x + w / 2, 0.006, z + h / 2],
      [x + w / 2, 0.006, z - h / 2],
      [x - w / 2, 0.006, z - h / 2],
      rect.uv,
    );
  };
  const word = (s, size, color) => atlas.draw(Atlas.measure(s, size) + 4, size + 4, g => Atlas.text(g, s, 2, 0, color, size));
  for (let i = 0; i < 6; i++) flat(word(String(i + 1), 60, '#c9a24a'), BAY(i), -3.35, 0.55);
  flat(word('徐行', 60, '#b9bcc8'), 6.6, -1.2, 1.5);
  flat(word('警察専用', 50, '#b9bcc8'), 0, 4.35, 2.2);
  return m;
}
