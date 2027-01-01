// The live house under the railway where the fan club meets, built once. Room space: x right, y up, the car at 0, 0 on the
// stage (y 0, which mirrors). The camera stands on the +z side, over the pit where the crowd is. The wall of fan photos is on
// the left, the sponsors' posters and the brass token counter on the right, the neon name at the back.
import { Mesher, Atlas, rng } from '../kit.js';

export const LEFT = -7,
  RIGHT = 7,
  FAR = -4.4,
  NEAR = 9.4,
  PIT = -0.85,
  FRONT = 2.7, // the stage's edge
  SPRING = 3.1, // where the vault begins
  RISE = 2.1,
  COUNTER = [5.1, 0.35],
  TRUSS = 3.75;
export const arch = x => SPRING + RISE * Math.sqrt(Math.max(0, 1 - (x / RIGHT) ** 2));

const WHITE = '#ffffff';

/** A polaroid of the night: a car under the lamps, a face, a banner, lights */
function polaroid(atlas, i, r) {
  return atlas.draw(56, 66, (g, w, h) => {
    const p = (c, x, y, a, b) => ((g.fillStyle = c), g.fillRect(x, y, a, b));
    p('#f2ead8', 0, 0, w, h);
    const sky = ['#1c1440', '#0d2a4a', '#3a1238', '#12202c'][i % 4];
    p(sky, 4, 4, 48, 48);
    for (let k = 0; k < 14; k++) p(['#ffd27a', '#ff6a9a', '#7fe6ff'][k % 3], 5 + ((r() * 44) | 0), 5 + ((r() * 18) | 0), 2, 2);
    const col = ['#e8403a', '#f2f0ea', '#3a9ae8', '#f0b43c', '#b85ae0', '#54c48a'][i % 6];
    if (i % 3 !== 2) {
      p('#2a2638', 4, 36, 48, 16);
      p(col, 10, 32, 36, 9);
      p(col, 18, 26, 18, 7);
      p('#101428', 20, 27, 6, 5);
      p('#101428', 28, 27, 6, 5);
      p('#0a0a10', 14, 39, 8, 6);
      p('#0a0a10', 34, 39, 8, 6);
      p('#ff4a40', 44, 34, 3, 3);
      p('#fff4c0', 9, 34, 3, 3);
    } else {
      // two friends with their arms up
      for (const [x, c] of [
        [10, col],
        [30, '#e9e2d6'],
      ]) {
        p(c, x, 34, 16, 18);
        p('#d8a07c', x + 4, 22, 8, 10);
        p('#17121a', x + 3, 19, 10, 6);
        p(c, x - 3, 20, 4, 18);
        p(c, x + 15, 20, 4, 18);
      }
    }
    p(['#c23a5c', '#2f6fb0', '#2f8f78'][i % 3], 8, 58, 30 + (i % 3) * 5, 2);
    p('#c8b890', 20, 0, 16, 5); // tape
  });
}
function poster(atlas, jp, en, top, bottom, ink, draw) {
  return atlas.draw(112, 160, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.fillRect(4, 4, w - 8, 2);
    g.fillRect(4, h - 6, w - 8, 2);
    draw(g, w, h);
    const line = (s, y, size) => {
      g.font = `${size}px DotGothic16, monospace`;
      const wide = g.measureText(s).width;
      Atlas.text(g, s, Math.max(3, (w - wide) / 2), y, ink, wide > w - 8 ? Math.floor((size * (w - 8)) / wide) : size);
    };
    line(jp, 108, 18);
    line(en, 132, 12);
  });
}

export function buildRoom() {
  const atlas = new Atlas(1024),
    m = new Mesher(),
    g = new Mesher(),
    r = rng(1986);
  const word = (s, size, color, pad = 4, bg = null) =>
    atlas.draw(Atlas.measure(s, size) + pad * 2, size + pad * 2, (c, w, h) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
      }
      Atlas.text(c, s, pad, pad, color, size);
    });
  const lit = (k = 1.3) => m.set(WHITE, k, 0, 1),
    painted = (gloss = 0.25) => m.set(WHITE, 0, gloss, 8);
  const halo = (x, y, z, w, h, color, k) =>
    g.set(color, k, 0, 1).quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]);
  const onWall = (side, fn) => {
    const mid = (FAR + NEAR) / 2,
      [x, z, ry] = {
        far: [0, FAR, 0],
        left: [LEFT, mid, Math.PI / 2],
        right: [RIGHT, mid, -Math.PI / 2],
        near: [0, NEAR, Math.PI],
      }[side];
    m.move(x, 0, z, ry);
    g.move(x, 0, z, ry);
    // x along the wall: on the left wall it runs towards -z, on the right towards +z
    fn(mid);
    m.pop();
    g.pop();
  };

  // ---------- brick walls under a brick vault ----------
  const BRICK = ['#6a2f2a', '#75382c', '#5c2a28', '#7e4230', '#63302e', '#522426'];
  const bricks = (x0, x1, top) => {
    const bw = 0.46,
      bh = 0.2;
    m.set('#2a1a1c', 0.004, 0.02).quad([x0, PIT, -0.005], [x1, PIT, -0.005], [x1, SPRING, -0.005], [x0, SPRING, -0.005]);
    for (let j = 0, y = PIT; y < RISE + SPRING; j++, y += bh)
      for (let x = x0 - (j % 2) * bw * 0.5; x < x1; x += bw) {
        const a = Math.max(x0, x + 0.015),
          b = Math.min(x1, x + bw - 0.015),
          t = y + bh - 0.025;
        if (b - a < 0.05 || t > top((a + b) / 2)) continue;
        m.set(BRICK[(r() * BRICK.length) | 0], 0.006, 0.08).quad([a, y, 0], [b, y, 0], [b, t, 0], [a, t, 0]);
      }
  };
  const half = (NEAR - FAR) / 2;
  onWall('far', () => bricks(LEFT, RIGHT, x => arch(x) - 0.05));
  onWall('left', () => bricks(-half, half, () => SPRING));
  onWall('right', () => bricks(-half, half, () => SPRING));
  onWall('near', () => bricks(LEFT, RIGHT, x => arch(x) - 0.05));
  const N = 18;
  for (let i = 0; i < N; i++) {
    const x0 = LEFT + ((RIGHT - LEFT) * i) / N,
      x1 = LEFT + ((RIGHT - LEFT) * (i + 1)) / N;
    for (let k = 0; k < 10; k++) {
      const z0 = FAR + ((NEAR - FAR) * k) / 10,
        z1 = FAR + ((NEAR - FAR) * (k + 1)) / 10;
      m.set(BRICK[(i * 3 + k) % 6], 0.002, 0.04).quad([x0, arch(x0), z0], [x1, arch(x1), z0], [x1, arch(x1), z1], [x0, arch(x0), z1]);
    }
    // steel ribs that carry the track above
    for (const z of [FAR + 0.15, -1.2, 2.2, 5.6])
      m.set('#2b2c38', 0.01, 0.6).bar([x0, arch(x0) - 0.06, z], [x1, arch(x1) - 0.06, z], 0.13, 6);
  }
  for (const s of [-1, 1]) {
    m.set('#3a3c4a', 0.01, 0.6).box(s * (RIGHT - 0.14), SPRING - 0.12, (FAR + NEAR) / 2, 0.28, 0.2, NEAR - FAR, '');
    m.set('#7a7f92', 0.01, 0.6).bar([s * (RIGHT - 0.85), SPRING + 0.9, FAR], [s * (RIGHT - 0.85), SPRING + 0.9, NEAR], 0.14, 8);
  }

  // ---------- red lanterns along the walls ----------
  for (const s of [-1, 1])
    for (let z = FAR + 0.9; z < NEAR - 1; z += 1.05) {
      const x = s * (RIGHT - 0.45),
        y = SPRING + 0.2 - 0.06 * Math.sin((z - FAR) * 3);
      m.set('#e8402a', 0.95)
        .cyl(x, y, z, 0.1, 0.15, 0.13, 10, false)
        .cyl(x, y + 0.13, z, 0.15, 0.1, 0.13, 10, false);
      m.set('#141018', 0)
        .cyl(x, y - 0.03, z, 0.09, 0.09, 0.03, 8)
        .cyl(x, y + 0.26, z, 0.09, 0.09, 0.03, 8);
      m.set('#0e0c12', 0).bar([x, y + 0.29, z], [x, arch(x), z], 0.01, 4);
      g.set('#ff5a30', 0.12, 0, 1).quad(
        [x - s * 0.06, y - 0.35, z + 0.4],
        [x - s * 0.06, y - 0.35, z - 0.4],
        [x - s * 0.06, y + 0.6, z - 0.4],
        [x - s * 0.06, y + 0.6, z + 0.4],
      );
    }

  // ---------- the stage: its face, the lit edge, the truss, speakers ----------
  m.set('#14101a', 0.006, 0.3).quad([LEFT, PIT, FRONT], [RIGHT, PIT, FRONT], [RIGHT, -0.02, FRONT], [LEFT, -0.02, FRONT]);
  m.set('#c8a050', 0.1, 0.85).box(0, -0.05, FRONT + 0.02, RIGHT - LEFT, 0.05, 0.06, '');
  m.set('#ff3a8a', 2.6).box(0, -0.115, FRONT + 0.045, RIGHT - LEFT, 0.028, 0.02, '');
  m.set('#30d8ff', 2.0).box(0, -0.7, FRONT + 0.045, RIGHT - LEFT, 0.018, 0.02, '');
  for (let i = 0; i < 15; i++) {
    const x = LEFT + 0.47 + i * 0.93;
    m.set('#08070c', 0).cyl(x, -0.02, FRONT - 0.16, 0.1, 0.08, 0.075, 10);
    m.set('#ffdca0', 2.4).cyl(x, 0.052, FRONT - 0.17, 0.05, 0.05, 0.012, 8);
    g.set('#ffc878', 0.09, 0, 1).quad(
      [x - 0.3, -0.1, FRONT - 0.15],
      [x + 0.3, -0.1, FRONT - 0.15],
      [x + 0.3, 0.6, FRONT - 0.15],
      [x - 0.3, 0.6, FRONT - 0.15],
    );
  }
  const speaker = (x, z, ry) => {
    m.move(x, 0, z, ry);
    for (const [y, h] of [
      [0, 0.85],
      [0.88, 0.7],
      [1.61, 0.45],
    ]) {
      m.set('#0c0b10', 0.004, 0.35).box(0, y, 0, 0.86, h, 0.6, '');
      m.set('#2a2a34', 0.01, 0.7);
      const rr = Math.min(0.3, h * 0.36);
      m.push(new m.M.constructor().makeRotationX(Math.PI / 2).setPosition(0, y + h / 2, 0.3));
      m.cyl(0, 0, 0, rr, rr * 0.8, 0.04, 16)
        .set('#08080c', 0, 0.8)
        .cyl(0, 0.02, 0, rr * 0.45, rr * 0.2, 0.05, 12);
      m.pop();
      m.set('#ff3a8a', 1.4).box(0.36, y + h - 0.09, 0.305, 0.035, 0.035, 0.01, '');
    }
    m.pop();
  };
  speaker(-4.2, -2.9, 0.35);
  speaker(4.0, -3.3, -0.3);
  for (const z of [1.7, -2.6]) {
    for (const dy of [0, 0.22]) m.set('#8d93a8', 0.01, 0.7).bar([-5.2, TRUSS + dy, z], [5.2, TRUSS + dy, z], 0.05, 6);
    for (let x = -5.2; x < 5.1; x += 0.4)
      m.set('#6a7088', 0.01, 0.6)
        .bar([x, TRUSS, z], [x + 0.2, TRUSS + 0.22, z], 0.022, 4)
        .bar([x + 0.2, TRUSS + 0.22, z], [x + 0.4, TRUSS, z], 0.022, 4);
  }
  // microphone and monitor wedges at the front of the stage
  m.set('#9aa0b4', 0.04, 0.9).bar([-3.0, 0, 1.6], [-3.0, 1.3, 1.6], 0.03, 8).cyl(-3.0, 0, 1.6, 0.18, 0.16, 0.03, 14);
  m.set('#15141c', 0.01, 0.8).cyl(-3.0, 1.28, 1.6, 0.06, 0.075, 0.15, 10);
  for (const x of [-2.4, 2.4]) {
    m.move(x, 0, FRONT - 0.62, x * -0.12);
    m.set('#121118', 0.008, 0.4).quad([-0.36, 0.02, 0.22], [0.36, 0.02, 0.22], [0.36, 0.12, 0.22], [-0.36, 0.12, 0.22]);
    m.quad([-0.36, 0.12, 0.22], [0.36, 0.12, 0.22], [0.36, 0.3, -0.18], [-0.36, 0.3, -0.18]);
    m.quad([0.36, 0.02, -0.18], [-0.36, 0.02, -0.18], [-0.36, 0.3, -0.18], [0.36, 0.3, -0.18]);
    m.pop();
  }

  // ---------- the back wall: the name in neon over a velvet curtain ----------
  onWall('far', () => {
    for (let x = -3.4, i = 0; x < 3.4; x += 0.2, i++)
      m.set(i % 2 ? '#3a0c2a' : '#52123a', 0.006, 0.12).box(x + 0.1, 0, 0.08 + (i % 2) * 0.05, 0.2, 2.35, 0.08, 'd');
    m.set('#c8a050', 0.1, 0.8).box(0, 2.35, 0.14, 7.0, 0.07, 0.14, '');
    m.set('#0b0712', 0.002, 0.2).box(0, 2.62, 0.04, 6.0, 1.75, 0.08, '');
    lit(2.1);
    m.sign(word('ファンクラブ', 96, '#ff5aa4'), 0, 3.22, 0.11, 5.3);
    lit(1.6);
    m.sign(word('MIDNIGHT LOOP LIVE HOUSE', 48, '#7fe6ff'), 0, 2.76, 0.11, 4.9);
    // tube frame round the sign
    m.set('#ffb040', 2.6);
    const W = 2.95;
    for (const y of [2.66, 4.28]) m.bar([-W, y, 0.12], [W, y, 0.12], 0.035, 6);
    for (const x of [-W, W]) m.bar([x, 2.66, 0.12], [x, 4.28, 0.12], 0.035, 6);
    halo(0, 3.45, 0.14, 9.5, 3.6, '#ff3a90', 0.17);
    halo(0, 2.9, 0.16, 7.0, 1.4, '#40d0ff', 0.08);
    halo(0, 0.9, 0.24, 6.6, 2.6, '#a040ff', 0.1);
    painted(0.15);
    for (const s of [-1, 1]) {
      const rect = word(s < 0 ? '真夜中' : '応援中', 40, '#fff1cf', 6, s < 0 ? '#7a1c3a' : '#1c4a6a');
      lit(0.9);
      m.sign(rect, s * 4.9, 2.55, 0.03, 1.5);
      halo(s * 4.9, 2.76, 0.06, 2.6, 1.2, s < 0 ? '#ff4a70' : '#4ab0ff', 0.12);
    }
  });

  // ---------- left: the wall of fan photos ----------
  const shots = Array.from({ length: 12 }, (_, i) => polaroid(atlas, i, r));
  onWall('left', mid => {
    const X = z => mid - z; // along the wall, by the room's z
    m.set('#c8a050', 0.06, 0.6).box(X(-0.5), 0.34, 0.03, 4.9, 2.12, 0.04, '');
    m.set('#5a3a28', 0.004, 0.02).box(X(-0.5), 0.42, 0.05, 4.74, 1.96, 0.04, '');
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 11; i++) {
        const x = X(-0.5) - 2.12 + i * 0.425 + (r() - 0.5) * 0.08,
          y = 0.48 + j * 0.47 + (r() - 0.5) * 0.06;
        m.move(x, y + 0.2, 0.076 + r() * 0.012, 0, 0, (r() - 0.5) * 0.28);
        painted(0.1);
        m.sign(shots[(i * 5 + j * 7) % 12], 0, -0.2, 0, 0.34);
        m.set(['#ff4a6a', '#ffd04a', '#4ac8ff'][(i + j) % 3], 0.8).box(0, 0.17, 0.008, 0.03, 0.03, 0.02, '');
        m.pop();
      }
    // fairy lights looped over the board
    for (let i = 0; i < 40; i++) {
      const x = X(-0.5) - 2.4 + i * 0.123,
        y = 2.52 - Math.abs(Math.sin(i * 0.39)) * 0.16;
      m.set(['#ffd27a', '#ff6a9a', '#7fe6ff'][i % 3], 2.6).box(x, y, 0.12, 0.035, 0.045, 0.035, '');
      m.set('#0d0b12', 0).bar([x, y + 0.03, 0.11], [x + 0.123, 2.52 - Math.abs(Math.sin((i + 1) * 0.39)) * 0.16 + 0.03, 0.11], 0.008, 4);
    }
    lit(1.4);
    m.sign(word('みんなの写真', 40, '#ffd9a0'), X(-0.5), 2.66, 0.09, 2.2);
    halo(X(-0.5), 1.5, 0.14, 6.4, 3.2, '#ffb060', 0.07);
    // a shelf of presents under it
    m.set('#4a2a1c', 0.01, 0.4).box(X(-0.5), 0.14, 0.24, 4.4, 0.06, 0.44, '');
    for (let i = 0; i < 12; i++) {
      const x = X(-0.5) - 2 + i * 0.36,
        c = ['#c23a5c', '#2f6fb0', '#e0b13c', '#2f8f78', '#7a4ab8'][i % 5],
        h = 0.14 + r() * 0.18;
      m.set(c, 0.08, 0.3).box(x, 0.2, 0.28, 0.24, h, 0.22, '');
      m.set('#f4efe4', 0.2, 0.3).box(x, 0.2, 0.283, 0.04, h + 0.004, 0.224, '');
    }
  });

  // ---------- right: the sponsors' posters ----------
  const posters = [
    poster(atlas, '星屑サイダー', 'STARDUST CIDER', '#5a1450', '#160a2a', '#ffb0d8', (c, w) => {
      c.fillStyle = '#6ae0ff';
      c.fillRect(46, 34, 20, 62);
      c.fillRect(51, 16, 10, 20);
      c.fillStyle = '#fff4c0';
      c.fillRect(46, 56, 20, 20);
      for (let i = 0; i < 22; i++) c.fillRect(((i * 37) % (w - 10)) + 5, ((i * 23) % 88) + 10, 2, 2);
    }),
    poster(atlas, '風花タイヤ', 'KAZAHANA TYRES', '#0c4a50', '#06161c', '#b0fff0', c => {
      c.beginPath();
      c.fillStyle = '#07070a';
      c.arc(56, 56, 40, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#e8f0f0';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(56, 56, 23, 0, Math.PI * 2);
      for (let i = 0; i < 5; i++) {
        c.moveTo(56, 56);
        c.lineTo(56 + Math.cos(i * 1.2566) * 23, 56 + Math.sin(i * 1.2566) * 23);
      }
      c.stroke();
    }),
    poster(atlas, '日の出写真機', 'HINODE CAMERA', '#c8541c', '#3a0c14', '#fff0c0', c => {
      c.fillStyle = '#ffd04a';
      c.beginPath();
      c.arc(56, 52, 38, Math.PI, 0);
      c.fill();
      c.fillStyle = '#141018';
      c.fillRect(24, 46, 64, 42);
      c.fillRect(38, 38, 24, 10);
      c.fillStyle = '#8ad8ff';
      c.beginPath();
      c.arc(56, 67, 15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fff';
      c.fillRect(48, 59, 6, 6);
    }),
  ];
  onWall('right', mid => {
    const X = z => z - mid;
    posters.forEach((p, i) => {
      const x = X(-2.9 + i * 1.45);
      m.set('#c8a050', 0.08, 0.8).box(x, 0.86, 0.03, 1.16, 1.62, 0.05, '');
      lit(0.75);
      m.sign(p, x, 0.92, 0.062, 1.04);
      m.set('#fff2d0', 2.6).box(x, 2.57, 0.22, 0.7, 0.05, 0.08, '');
      m.set('#1a1820', 0.01).bar([x, 2.6, 0.02], [x, 2.6, 0.22], 0.025, 5);
      halo(x, 1.9, 0.075, 1.7, 1.9, '#ffe0a8', 0.075);
    });
    lit(1.4);
    m.sign(word('スポンサー', 40, '#8fe8ff'), X(-1.45), 2.7, 0.09, 1.9);
  });

  // ---------- the brass counter with its violet tokens under glass ----------
  const [cx, cz] = COUNTER;
  m.move(cx, 0, cz, -0.62);
  g.move(cx, 0, cz, -0.62);
  m.set('#3a1c14', 0.008, 0.6).box(0, 0, 0, 2.0, 0.78, 0.74, '');
  for (let i = 0; i < 9; i++) m.set('#c8a050', 0.1, 0.9).box(-0.88 + i * 0.22, 0.08, 0.376, 0.028, 0.62, 0.012, '');
  for (const y of [0.04, 0.7, 0.78]) m.set('#e0b860', 0.14, 0.9).box(0, y, 0, 2.06, 0.045, 0.8, '');
  m.set('#2a0c34', 0.05, 0.1).box(0, 0.825, 0.02, 1.4, 0.03, 0.56, ''); // velvet
  for (const x of [-0.72, 0.72]) for (const z of [-0.26, 0.3]) m.set('#e0b860', 0.15, 0.9).bar([x, 0.82, z], [x, 1.17, z], 0.026, 6);
  for (const z of [-0.26, 0.3]) m.bar([-0.72, 1.17, z], [0.72, 1.17, z], 0.024, 6);
  for (const x of [-0.72, 0.72]) m.bar([x, 1.17, -0.26], [x, 1.17, 0.3], 0.024, 6);
  // the glass: only its shine
  g.set('#c8d8ff', 0.07, 0, 0).quad([-0.72, 0.84, 0.31], [0.72, 0.84, 0.31], [0.72, 1.17, 0.31], [-0.72, 1.17, 0.31], [0, 0, 1, 1]);
  g.set('#c08aff', 0.4, 0, 1).quad([-0.8, 0.845, 0.34], [0.8, 0.845, 0.34], [0.8, 0.845, -0.3], [-0.8, 0.845, -0.3]);
  // a banker's lamp and an old cash register
  m.set('#e0b860', 0.15, 0.9).bar([-0.86, 0.82, -0.05], [-0.86, 1.28, -0.05], 0.03, 8);
  m.set('#1c7a50', 0.35, 0.7).box(-0.86, 1.26, 0.03, 0.3, 0.09, 0.2, '');
  m.set('#fff0c0', 3).box(-0.86, 1.245, 0.03, 0.24, 0.015, 0.14, '');
  m.set('#a87c3c', 0.08, 0.85).box(0.85, 0.82, -0.08, 0.28, 0.26, 0.4, '');
  for (let i = 0; i < 9; i++) m.set('#f4ead8', 0.5).cyl(0.76 + (i % 3) * 0.085, 1.09, -0.18 + ((i / 3) | 0) * 0.09, 0.022, 0.022, 0.03, 8);
  // the sign over it, on two brass stems
  for (const x of [-0.6, 0.6]) m.set('#e0b860', 0.15, 0.9).bar([x, 0.8, -0.38], [x, 1.86, -0.38], 0.03, 6);
  m.set('#150a1c', 0.005, 0.4).box(0, 1.62, -0.38, 1.5, 0.42, 0.06, '');
  lit(1.7);
  m.sign(word('試作コイン', 48, '#d8a8ff'), 0, 1.68, -0.345, 1.32);
  halo(0, 1.83, -0.33, 2.4, 1.1, '#a860ff', 0.06);
  g.pop();
  m.pop();

  return { atlas, m, g };
}
