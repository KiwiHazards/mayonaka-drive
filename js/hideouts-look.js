// How the hiding places and the things that can fall look (js/hideouts.js says where they are): everything built in code. One mesh for all
// that stands of a district, and for each thing that can fall one that tips and one that lies. A small sea-green lantern hangs at both ends
// of every hiding place: that is the mark to look for from the road. A leg painted red and white under a work lamp is one to hit.
// Nothing here flashes.
import { THREE, Mesher, Atlas } from './kit.js';
import { ROAD } from './net.js';
import { SCREEN, LONG, FULL, INNER, shape, width, edge } from './hideouts.js';

const { abs, sin, cos, PI, max, min, floor } = Math;

// ---------------------------------------------------------------- signs
/** Every picture used, drawn once into one atlas */
export function signs() {
  const atlas = new Atlas(1024),
    text = (g, s, w, y, c, size) => Atlas.text(g, s, (w - Atlas.measure(s, size)) >> 1, y, c, size),
    fill = (g, c, x, y, w, h) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
  return {
    atlas,
    safety: atlas.draw(150, 40, (g, w, h) => {
      fill(g, '#f2f0e8', 0, 0, w, h);
      fill(g, '#1f8a4c', 0, 0, w, 5);
      fill(g, '#1f8a4c', 0, h - 5, w, 5);
      fill(g, '#1f8a4c', 8, 17, 18, 6);
      fill(g, '#1f8a4c', 14, 11, 6, 18);
      Atlas.text(g, '安全第一', 34, 7, '#1f8a4c', 26);
    }),
    under: atlas.draw(110, 34, (g, w, h) => {
      fill(g, '#f0b428', 0, 0, w, h);
      fill(g, '#1a1410', 2, 2, w - 4, h - 4);
      text(g, '工事中', w, 3, '#ffc83c', 28);
    }),
    stall: [
      ['おでん', '#fff0d8', '#a81e1c'],
      ['中華そば', '#fff0d8', '#1d3f78'],
      ['やきとり', '#ffe9a8', '#7a1712'],
      ['お好み焼', '#fff0d8', '#1f5c3c'],
    ].map(([s, c, b]) =>
      atlas.draw(112, 30, (g, w, h) => {
        fill(g, b, 0, 0, w, h);
        text(g, s, w, 3, c, 24);
        for (let i = 1; i < 4; i++) fill(g, 'rgba(0,0,0,.35)', (i * w) / 4 - 1, 14, 2, 16);
      }),
    ),
    lane: atlas.draw(150, 40, (g, w, h) => {
      fill(g, '#ff9a3c', 0, 0, w, h);
      fill(g, '#2a0f10', 3, 3, w - 6, h - 6);
      text(g, 'あかり横丁', w, 7, '#ffd27a', 26);
    }),
    bars: ['スナック', 'バー', '小料理', '酒'].map((s, i) =>
      atlas.draw(20, 18 * [...s].length + 6, (g, w, h) => {
        fill(g, ['#7a1f4e', '#1d4a78', '#8a3a14', '#1c5a44'][i], 0, 0, w, h);
        Atlas.text(g, s, 2, 3, '#fff2dc', 16, true);
      }),
    ),
    lay: atlas.draw(92, 92, (g, w, h) => {
      fill(g, '#e8eef4', 0, 0, w, h);
      fill(g, '#1a50b0', 3, 3, w - 6, h - 6);
      fill(g, '#e8eef4', 18, 14, 56, 40);
      fill(g, '#1a50b0', 26, 24, 40, 14);
      fill(g, '#1a50b0', 32, 18, 28, 8);
      fill(g, '#1a50b0', 28, 38, 9, 8);
      fill(g, '#1a50b0', 55, 38, 9, 8);
      text(g, '非常駐車帯', w, 64, '#e8eef4', 16);
    }),
    sos: atlas.draw(46, 26, (g, w, h) => {
      fill(g, '#0f7a44', 0, 0, w, h);
      text(g, 'SOS', w, 4, '#f4fff4', 18);
    }),
    // what the billboard shows: a bottle of soda on the beach at night
    board: atlas.draw(420, 120, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#141a5c');
      sky.addColorStop(0.55, '#8a3a9a');
      sky.addColorStop(0.8, '#ff8a6a');
      sky.addColorStop(1, '#ffd08a');
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      fill(g, '#ffe9b0', 286, 52, 44, 44);
      for (let i = 0; i < 6; i++) fill(g, '#ff8a6a', 280, 62 + i * 7, 56, 1 + i);
      fill(g, '#1a2a7a', 0, 96, w, 24);
      for (let i = 0; i < 26; i++) fill(g, i % 3 ? '#4a7ad8' : '#ffd08a', (i * 53) % w, 99 + ((i * 7) % 18), 16 + ((i * 11) % 14), 1.5);
      // the bottle
      g.save();
      g.translate(366, 62);
      g.rotate(0.22);
      fill(g, '#d8fff4', -13, -20, 26, 66);
      fill(g, '#58d8c4', -10, -16, 20, 58);
      fill(g, '#d8fff4', -6, -44, 12, 26);
      fill(g, '#ff4a5a', -7, -50, 14, 8);
      fill(g, '#fff8e8', -13, 2, 26, 20);
      Atlas.text(g, '潮風', -12, 5, '#d8342c', 12);
      g.restore();
      Atlas.text(g, '潮風サイダー', 20, 24, '#0c1040', 40);
      Atlas.text(g, '潮風サイダー', 17, 21, '#fff6e0', 40);
      Atlas.text(g, 'SHIOKAZE SODA', 20, 72, '#ffd84a', 20);
    }),
    arrow: atlas.draw(96, 48, (g, w, h) => {
      fill(g, '#14120e', 0, 0, w, h);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 14; x++) {
          const on = (y === 3 && x < 13) || (x >= 9 && abs(y - 3) === 12 - x);
          fill(g, on ? '#ffb428' : '#2c241a', 5 + x * 6.2, 4 + y * 6, 4, 4);
        }
    }),
    road: atlas.draw(120, 30, (g, w, h) => {
      fill(g, '#f0f0e8', 0, 0, w, h);
      fill(g, '#d83a2c', 2, 2, w - 4, h - 4);
      text(g, '道路工事', w, 3, '#fff6e8', 24);
    }),
    haul: ['夜鷹運送', '潮見急便'].map((s, i) =>
      atlas.draw(180, 50, (g, w, h) => {
        fill(g, ['#1c3f8a', '#b8bcc8'][i], 0, 0, w, h);
        fill(g, ['#f0b428', '#c82c34'][i], 0, h - 10, w, 5);
        text(g, s, w, 4, ['#f6f2e4', '#1c2a5a'][i], 32);
      }),
    ),
    boxes: ['TSUKIMI LINE', 'NAMI', '港湾海運'].map((s, i) =>
      atlas.draw(150, 34, (g, w, h) => {
        fill(g, ['#8e2f24', '#1f5c7a', '#2c6a48'][i], 0, 0, w, h);
        text(g, s, w, 6, '#f2ead8', 20);
      }),
    ),
    rail: atlas.draw(110, 34, (g, w, h) => {
      fill(g, '#e8e0cc', 0, 0, w, h);
      fill(g, '#20303c', 2, 2, w - 4, h - 4);
      text(g, 'ガード下', w, 4, '#ffd87a', 24);
    }),
    height: atlas.draw(84, 26, (g, w, h) => {
      fill(g, '#f0d030', 0, 0, w, h);
      text(g, '高さ 2.3m', w, 5, '#181410', 16);
    }),
    wash: atlas.draw(190, 46, (g, w, h) => {
      fill(g, '#dff6ff', 0, 0, w, h);
      fill(g, '#1660c0', 3, 3, w - 6, h - 6);
      text(g, '洗車 24時間', w, 8, '#eafcff', 30);
    }),
    shrine: atlas.draw(26, 88, (g, w, h) => {
      fill(g, '#caa24a', 0, 0, w, h);
      fill(g, '#1a1414', 2, 2, w - 4, h - 4);
      Atlas.text(g, '月読社', 3, 13, '#f2d284', 20, true);
    }),
    shop: ['喫茶 夜汽車', 'カメラの三光'].map((s, i) =>
      atlas.draw(100, 150, (g, w, h) => {
        fill(g, ['#ffb84a', '#58d0ff'][i], 0, 0, w, h);
        fill(g, ['#3a1420', '#0f1a3a'][i], 4, 4, w - 8, h - 8);
        const [a, b] = i ? ['カメラ', '三光'] : ['喫茶', '夜汽車'];
        text(g, a, w, 12, ['#ffd890', '#f2fbff'][i], i ? 28 : 40);
        text(g, b, w, 58, ['#fff2dc', '#ffe04a'][i], i ? 40 : 28);
        if (i) {
          fill(g, '#cfd8e4', 26, 106, 48, 30);
          fill(g, '#0f1a3a', 40, 110, 20, 20);
          fill(g, '#58d0ff', 45, 115, 10, 10);
        } else {
          fill(g, '#fff2dc', 32, 112, 32, 20);
          fill(g, '#fff2dc', 64, 116, 8, 10);
          for (let k = 0; k < 3; k++) fill(g, '#ffd890', 38 + k * 9, 98, 3, 9);
        }
      }),
    ),
    crate: ['取扱注意', '電子部品'].map((s, i) =>
      atlas.draw(76, 60, (g, w, h) => {
        fill(g, ['#8a6238', '#9a7042'][i], 0, 0, w, h);
        for (let y = 0; y < h; y += 15) fill(g, '#54391f', 0, y, w, 2);
        fill(g, '#54391f', 0, 0, 4, h);
        fill(g, '#54391f', w - 4, 0, 4, h);
        text(g, s, w, 22, ['#c22820', '#2a1a10'][i], 16);
      }),
    ),
  };
}

// ---------------------------------------------------------------- tools
/** Puts the pen at x along the kerb and `out` metres from the middle of the road: +z looks at the road, +x runs along it */
function penOf(m, P) {
  const path = ROAD[P.road].path;
  return {
    m,
    put: (x, out, y = 0) => m.at(path.faceRoad(P.s + x, P.side * out, y)),
    /** A wall along the road from x0 to x1, in pieces that follow a bend. Its middle is at `out` */
    wall(x0, x1, out, y, h, t, skip = 'd') {
      const n = max(1, Math.ceil((x1 - x0) / 2.6)),
        w = (x1 - x0) / n;
      for (let i = 0; i < n; i++) this.put(x0 + (i + 0.5) * w, out).box(0, y, 0, w + 0.02, h, t, skip);
    },
    /** A rail or a wall between two points */
    bar(a, b, w) {
      m.at(ID);
      const p = path.pos(P.s + a[0], P.side * a[1], a[2]),
        q = path.pos(P.s + b[0], P.side * b[1], b[2]);
      m.bar([p.x, p.y, p.z], [q.x, q.y, q.z], w);
    },
  };
}
const ID = new THREE.Matrix4();
/** The lantern that marks a hiding place, on a bracket: x, out: where it hangs */
function lantern(p, x, out, y = 2.5) {
  const m = p.put(x, out);
  m.set('#262a34', 0, 0.3).box(0, y + 0.3, 0, 0.05, 0.05, 0.42, '');
  m.set('#10241f')
    .box(0, y + 0.24, 0.2, 0.2, 0.05, 0.2, '')
    .box(0, y - 0.09, 0.2, 0.2, 0.04, 0.2, '');
  m.set('#4ce8c4', 2.8).box(0, y - 0.05, 0.2, 0.15, 0.29, 0.15, '');
}
const stripes = (m, x, y, z, w, h, a = '#e8b428', b = '#17151a', step = 0.28, emit = 0.25) => {
  for (let k = 0; k * step < h - 0.01; k++)
    m.set(k % 2 ? b : a, k % 2 ? 0 : emit).box(x, y + k * step, z, w, min(step, h - k * step), w, '');
};
/** Where the lane narrows to the road again there is something to see: a low rail along the kerb of the way in and out */
function mouths(p, P, high) {
  const { half } = shape(P),
    m = p.m;
  for (const e of [-1, 1]) {
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const x = e * (FULL + ((LONG - FULL) * i) / n),
        out = width(P, abs(x)) + 0.14;
      if (high) {
        // on the elevated roads: the parapet goes out round the bay
        if (i === n) continue;
        const x1 = e * (FULL + ((LONG - FULL) * (i + 1)) / n),
          o1 = width(P, abs(x1)) + 0.14;
        for (const [y, w, c] of [
          [0.42, 0.24, '#7c7884'],
          [0.16, 0.34, '#6a6672'],
          [0.86, 0.12, '#a8a6b4'],
        ]) {
          m.set(c, 0.02, 0.2);
          p.bar([x, out, y], [x1, o1, y], w);
        }
      } else {
        m.set(i % 2 ? '#e9e6dc' : '#d8432e', 0.12, 0.2);
        p.put(x, out).cyl(0, 0.14, 0, 0.07, 0.07, 0.78, 7);
        if (i < n) {
          const x1 = e * (FULL + ((LONG - FULL) * (i + 1)) / n),
            o1 = width(P, abs(x1)) + 0.14;
          m.set('#c8c4bc', 0.05, 0.4);
          p.bar([x, out, 0.74], [x1, o1, 0.74], 0.06);
          p.bar([x, out, 0.46], [x1, o1, 0.46], 0.05);
        }
      }
    }
    // the kerb is cut down where one turns in: a yellow edge on the ground
    if (!high) {
      m.set('#d8a828', 0.18);
      for (let i = 0; i < 5; i++) p.put(e * (SCREEN + 2.1 + i * 2.3), half + 0.02).box(0, 0.02, 0, 1.5, 0.15, 0.1, 'd');
    }
  }
}
/** The deck of a bay beside an elevated road: floor, girders under it, the parapet at the back */
function deck(p, P) {
  const m = p.m,
    half = shape(P).half;
  for (let x = -LONG; x < LONG; x += 2.2) {
    const a = x,
      b = min(LONG, x + 2.2),
      wa = max(half + 0.4, width(P, a)),
      wb = max(half + 0.4, width(P, b)),
      path = ROAD[P.road].path,
      at = (x_, o, y) => (path.pos(P.s + x_, P.side * o, y, V), [V.x, V.y, V.z]);
    m.at(ID).set('#34323c', 0, 0.35);
    const A = at(a, half + 0.3, 0.0),
      B = at(b, half + 0.3, 0.0),
      C = at(b, wb + 0.3, 0.0),
      D = at(a, wa + 0.3, 0.0),
      up = P.side < 0 ? [A, B, C, D] : [B, A, D, C];
    m.quad(...up);
    m.set('#2a2832')
      .quad(at(a, wa + 0.3, -0.9), at(b, wb + 0.3, -0.9), C, D)
      .quad(at(b, wb + 0.3, -0.9), at(a, wa + 0.3, -0.9), D, C);
    // painted lines across the bay
    if (abs(x + 1.1) < FULL + 5)
      m.set('#c8c4b8', 0.05).quad(
        ...(P.side > 0
          ? [at(a + 0.3, wa - 0.35, 0.015), at(a, wa - 0.35, 0.015), at(a, wa - 0.22, 0.015), at(a + 0.3, wa - 0.22, 0.015)]
          : [at(a, wa - 0.35, 0.015), at(a + 0.3, wa - 0.35, 0.015), at(a + 0.3, wa - 0.22, 0.015), at(a, wa - 0.22, 0.015)]),
      );
  }
  for (let x = -16; x <= 16; x += 5.3)
    p.put(x, half + 2)
      .set('#23212b')
      .box(0, -1.5, -(width(P, abs(x)) - half) / 2 + 1.7, 0.4, 1.4, width(P, abs(x)) - half, '');
  m.set('#7c7884', 0.02, 0.2);
  p.wall(-FULL, FULL, P.deep + 0.14, 0, 0.55, 0.26);
  m.set('#a8a6b4', 0.03, 0.4);
  p.wall(-FULL, FULL, P.deep + 0.14, 0.8, 0.1, 0.1, '');
  for (let x = -FULL; x <= FULL; x += 2.8) p.put(x, P.deep + 0.14).box(0, 0.5, 0, 0.09, 0.36, 0.09);
}
const V = new THREE.Vector3();
/** A paper lantern or a bulb */
const bulb = (m, x, y, z, r, c, e = 2.4) =>
  m
    .set(c, e)
    .cyl(x, y, z, r * 0.7, r, r * 0.8, 8, false)
    .cyl(x, y + r * 0.8, z, r, r * 0.7, r * 0.8, 8);
/** A tree of light and shade is what makes a wall: panels with a rib between them */
function panels(p, x0, x1, out, y, h, t, a, b, w = 1.0) {
  const n = Math.round((x1 - x0) / w),
    q = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const m = p.put(x0 + (i + 0.5) * q, out);
    m.set(i % 2 ? a : b, 0.03, 0.25).box(0, y, 0, q - 0.06, h, t * 0.7);
    m.set('#2a2c36', 0, 0.3).box(q / 2 - 0.02, y, 0, 0.07, h + 0.08, t);
  }
}

// ---------------------------------------------------------------- the twelve
const LOOKS = {
  site(p, P, S, mid) {
    const m = p.m;
    panels(p, -SCREEN, SCREEN, mid, 0.14, 2.75, 0.28, '#dcdcd2', '#c9cabf', 1.05);
    for (const x of [-4.6, 4.6]) {
      p.put(x, mid).set('#ffffff', 0.55, 0, 1).sign(S.safety, 0, 1.45, 0.17, 3.1);
    }
    p.put(0, mid).set('#ffffff', 0.9, 0, 1).sign(S.under, 0, 1.3, 0.17, 2.7);
    // scaffolding over the hoarding, open to the lane behind, a green net across half of it
    const y0 = 2.9;
    m.set('#a8a294', 0.03, 0.5);
    for (let x = -SCREEN; x <= SCREEN; x += 3.2) {
      p.put(x, mid).cyl(0, y0, 0, 0.05, 0.05, 6.2, 6);
      p.put(x, P.deep + 0.2).cyl(0, 0.14, 0, 0.05, 0.05, 9, 6);
      for (const y of [5.0, 7.1]) p.bar([x, mid, y], [x, P.deep + 0.2, y], 0.07);
    }
    for (const y of [4.2, 5.0, 6.2, 7.1, 8.9]) p.bar([-SCREEN, mid, y], [SCREEN, mid, y], 0.07);
    for (let x = -SCREEN; x < SCREEN; x += 6.4) p.bar([x, mid, 3], [x + 6.4, mid, 8.9], 0.05);
    m.set('#8a6a42', 0.02).at(ID);
    for (const y of [5.06, 7.16]) p.wall(-SCREEN, SCREEN, mid + 0.75, y, 0.07, 1.0, '');
    for (let x = -SCREEN + 1; x < 1.5; x += 2) p.put(x, mid).set('#1f6a58', 0.07).box(0, 5.2, 0.09, 1.94, 3.5, 0.03, '');
    for (let x = -7; x <= 7; x += 3.5) p.put(x, mid).set('#ff5a34', 2.6).box(0, 2.95, 0, 0.16, 0.22, 0.16, 'd');
    p.put(5.5, mid + 0.7)
      .set('#ffe2a0', 3)
      .box(0, 6.6, 0.1, 0.9, 0.1, 0.2, '');
  },
  stalls(p, P, S, mid) {
    const m = p.m,
      wood = ['#6a4228', '#58351f', '#73492c', '#5e3a22'];
    for (let i = 0; i < 4; i++) {
      const x = -SCREEN + 2 + i * 4;
      p.put(x, mid);
      m.set(wood[i], 0.02, 0.1).box(0, 0.45, 0, 3.6, 0.65, 0.95);
      m.set('#2a1a12').box(0, 1.1, 0, 3.8, 0.07, 1.05, '');
      // the back is boarded up to the roof, with light in the gaps
      for (let k = 0; k < 9; k++) m.set(k % 2 ? '#4e301d' : '#5f3b24', 0.02).box(-1.6 + k * 0.4, 1.17, -0.4, 0.36, 1.25, 0.05, '');
      m.set('#ffb45a', 1.1).box(0, 1.2, -0.34, 3.4, 1.15, 0.03, '');
      for (const e of [-1, 1])
        m.set('#3a2417')
          .box(e * 1.75, 0.14, 0.42, 0.1, 2.4, 0.1)
          .box(e * 1.75, 0.14, -0.42, 0.1, 2.4, 0.1);
      // roof: two slopes of tin, and the cloth in front
      m.move(0, 2.52, 0.28, 0, 0.32).set(['#9c2a22', '#2a4a7c', '#7c2c20', '#2c5a44'][i], 0.04, 0.3).box(0, 0, 0, 4, 0.06, 0.95, '').pop();
      m.move(0, 2.52, -0.32, 0, -0.3).set('#4a2a22', 0.02, 0.3).box(0, 0, 0, 4, 0.06, 0.6, '').pop();
      m.set('#ffffff', 0.95, 0, 1).sign(S.stall[i], 0, 1.72, 0.5, 2.9, 0.62);
      for (const e of [-1, 1]) bulb(m, e * 1.62, 1.72, 0.62, 0.2, i % 2 ? '#ffc46a' : '#ff5a3a', 2.2);
      // wheels, stools, a crate of bottles, steam
      for (const e of [-1, 1]) m.set('#1c1620').cyl(e * 1.2, 0.14, -0.1, 0.05, 0.05, 0.3, 6);
      for (const k of [-0.9, 0, 0.9]) m.set('#c23a2c', 0.05).cyl(k, 0.14, 0.62, 0.13, 0.15, 0.36, 8);
    }
  },
  lane(p, P, S, mid) {
    const m = p.m;
    for (let i = 0; i < 5; i++) {
      const x = -SCREEN + 1.6 + i * 3.2,
        c = ['#5a2f2a', '#2e3a4c', '#5c4426', '#3c2c46', '#2c4438'][i],
        h = [2.7, 2.95, 2.65, 2.9, 2.75][i];
      p.put(x, mid);
      m.set(c, 0.03, 0.15).box(0, 0.14, 0, 3.16, h, 0.46);
      // door and window to the street, warm light behind them
      m.set('#2a1812', 0, 0.2).box(-0.85, 0.14, 0.02, 0.95, 2.05, 0.5, 'df');
      m.set('#ffbe68', 1.3).box(-0.85, 1.2, 0.04, 0.6, 0.75, 0.5, 'lrtdf');
      m.set('#241612').box(0.75, 0.95, 0.02, 1.35, 1.05, 0.5, 'df');
      m.set(i % 2 ? '#ff9a6a' : '#ffd890', 1.4).box(0.75, 1.02, 0.04, 1.2, 0.9, 0.5, 'lrtdf');
      m.set('#1a1214');
      for (const k of [-0.4, 0, 0.4]) m.box(0.75 + k, 1.02, 0.31, 0.05, 0.9, 0.03, '');
      m.move(0, h + 0.12, 0.12, 0, 0.3)
        .set('#2c2a38', 0.02, 0.35)
        .box(0, 0, 0, 3.3, 0.09, 1.05, '')
        .pop();
      if (i < 4) {
        const r = S.bars[i];
        m.set('#ffffff', 1.5, 0, 1);
        const hh = (0.5 * r.h) / r.w;
        m.move(1.5, h - 0.25 - hh * 0.5 + 0.75, 0.62, 0)
          .sign(r, 0, -hh / 2, 0, 0.5)
          .pop();
        m.set('#15121a').box(1.5, h - 0.28 - hh + 0.75, 0.59, 0.56, hh + 0.06, 0.05, 'b');
      }
      m.set('#e8e0d0', 0.04).box(-0.25, 0.14, 0.42, 0.34, 0.5, 0.24);
      // the back, to the lane: a kitchen door with a lamp over it, a fan and its pipe, beer crates
      m.set('#1d1418', 0, 0.2).box(0.8, 0.14, -0.26, 0.86, 2.0, 0.06, '');
      m.set('#ffc070', 1.2).box(0.8, 1.35, -0.3, 0.5, 0.55, 0.03, '');
      m.set('#1d1418').box(0.8, 1.6, -0.32, 0.5, 0.04, 0.03, '');
      m.set('#ffdca0', 2.6).box(0.8, 2.26, -0.34, 0.24, 0.12, 0.16, '');
      m.set('#7a7884', 0.04, 0.4).box(-0.75, 1.55, -0.3, 0.6, 0.6, 0.16, '');
      m.set('#23202a').box(-0.75, 1.63, -0.39, 0.44, 0.44, 0.02, '');
      m.set('#7a7884', 0.04, 0.4).box(-0.75, 2.15, -0.3, 0.16, h - 1.9, 0.14, '');
      for (let k = 0; k <= i % 3; k++) m.set(k % 2 ? '#e8b428' : '#c23a2c', 0.08).box(-0.7, 0.14 + k * 0.32, -0.42, 0.44, 0.29, 0.34, '');
    }
    // the gates of the lane at both ends, its name over them, and lanterns on a line between
    for (const e of [-1, 1]) {
      const x = e * (SCREEN + 0.3);
      m.set('#7a2018', 0.06, 0.3);
      p.put(x, mid).box(0, 0.14, 0, 0.26, 3.9, 0.26);
      p.put(x, P.deep + 0.16).box(0, 0.14, 0, 0.22, 3.9, 0.22);
      p.bar([x, mid - 0.3, 3.85], [x, P.deep + 0.25, 3.85], 0.24);
      p.bar([x, mid, 3.2], [x, P.deep + 0.15, 3.2], 0.12);
      // its name, read along the lane from outside
      const q = p.put(x, (mid + P.deep) / 2);
      q.push(new THREE.Matrix4().makeRotationY((e * PI) / 2));
      q.set('#1a0d10').box(0, 3.24, 0, 2.9, 0.6, 0.12, 'b');
      q.set('#ffffff', 1.5, 0, 1).sign(S.lane, 0, 3.24, 0.065, 2.9, 0.6);
      q.pop();
    }
    for (let k = 0; k < 9; k++) {
      const x = -SCREEN + 1 + k * 1.75,
        y = 3.35 - 0.25 * sin((PI * (k + 0.5)) / 9);
      bulb(p.put(x, mid + 1.0 + (k % 2) * 1.6), 0, y, 0, 0.2, k % 3 ? '#ff6a3c' : '#ffd07a', 2.3);
    }
    m.set('#15121a');
    p.bar([-SCREEN, mid + 1, 3.75], [SCREEN, mid + 1, 3.75], 0.03);
    p.bar([-SCREEN, mid + 2.6, 3.75], [SCREEN, mid + 2.6, 3.75], 0.03);
  },
  lay(p, P, S, mid) {
    const m = p.m;
    // a wall against the noise: steel posts, dull panels, clear ones over them that bend towards the road
    for (let i = 0; i < 8; i++) {
      const x = -SCREEN + 1 + i * 2;
      p.put(x, mid);
      m.set(i % 2 ? '#5c6470' : '#565e6a', 0.03, 0.25).box(0, 0, 0, 1.92, 1.7, 0.16);
      for (let k = 0; k < 6; k++) m.set('#3c424e').box(0, 0.2 + k * 0.25, 0.085, 1.8, 0.05, 0.02, 'd');
      m.set('#6fb0b8', 0.2, 0.7).box(0, 1.74, 0, 1.9, 0.9, 0.06, '');
      m.move(0, 2.64, 0, 0, 0.55).box(0, 0, 0, 1.9, 0.75, 0.05, '').pop();
      m.set('#2c3038', 0, 0.4).box(1, 0, 0, 0.14, 2.7, 0.26);
      m.move(1, 2.62, 0, 0, 0.55).box(0, 0, 0, 0.12, 0.85, 0.14).pop();
    }
    p.put(0, mid).set('#d8d8d0', 0.1).box(0, 1.72, 0.1, 1.9, 0.06, 0.04, '');
    // the blue sign and the telephone on the way in, both ways
    for (const e of [-1, 1]) {
      p.put(e * (SCREEN + 1.4), P.deep + 0.12)
        .set('#8a8a94', 0.02, 0.5)
        .cyl(0, 0, 0, 0.05, 0.05, 4.2, 7);
      m.set('#ffffff', 0.85, 0, 1).sign(S.lay, 0, 2.7, 0.08, 1.5);
      m.set('#14284e').box(0, 2.68, 0.02, 1.54, 1.54, 0.08, 'b');
    }
    p.put(2.5, P.deep + 0.02)
      .set('#0f8a4c', 0.25, 0.3)
      .box(0, 0.9, 0, 0.55, 1.0, 0.3);
    m.set('#5a5a64').box(0, 0, 0, 0.12, 0.9, 0.12);
    m.set('#ffffff', 1.4, 0, 1).sign(S.sos, 0, 1.95, 0.02, 0.8);
    m.set('#0a3a22').box(0, 1.93, -0.04, 0.84, 0.5, 0.08, 'b');
  },
  board(p, P, S, mid) {
    const m = p.m;
    // the board itself in four flat pieces round the bend, one picture over all of them
    const n = 4,
      w = (SCREEN * 2) / n,
      y0 = 1.5,
      h = 4.6,
      flip = P.side < 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const x = -SCREEN + (i + 0.5) * w;
      p.put(x, mid);
      m.set('#1c1a26', 0, 0.2).box(0, y0 - 0.12, -0.05, w + 0.04, h + 0.24, 0.3, 'b');
      const u = S.board.uv,
        a = (flip * (i + 0.5 - n / 2)) / n + 0.5,
        du = (u[2] - u[0]) / n,
        u0 = u[0] + (u[2] - u[0]) * a - du / 2;
      m.set('#ffffff', 0.95, 0, 1).quad(
        [-w / 2, y0, 0.11],
        [w / 2, y0, 0.11],
        [w / 2, y0 + h, 0.11],
        [-w / 2, y0 + h, 0.11],
        [u0, u[1], u0 + du, u[3]],
      );
      // lamps that lean over it from the top edge
      m.set('#30303a').box(0, y0 + h + 0.1, 0.5, 0.05, 0.05, 1.0, '');
      m.set('#fff0c8', 3.4).box(0, y0 + h + 0.02, 0.98, 0.8, 0.07, 0.16, '');
      // a skirt of slats down to the ground
      for (let k = 0; k < 5; k++) m.set(k % 2 ? '#3a3846' : '#454254', 0.02, 0.2).box(-w / 2 + 0.4 + k * 0.8, 0, 0, 0.7, y0 - 0.1, 0.12);
      // behind: posts, struts and a walk for whoever changes the picture
      m.set('#4a4856', 0.02, 0.4).box(-w / 2 + 0.2, 0, -0.2, 0.16, y0 + h, 0.16);
      m.bar([-w / 2 + 0.2, y0, -0.22], [w / 2 - 0.2, y0 + h, -0.22], 0.07);
      m.bar([w / 2 - 0.2, y0, -0.22], [-w / 2 + 0.2, y0 + h, -0.22], 0.07);
    }
    for (const y of [2.9, 5.0]) (m.set('#6a6676', 0.02, 0.4), p.wall(-SCREEN, SCREEN, mid + 0.5, y, 0.06, 0.55, ''));
    for (const x of [-5.5, 0, 5.5]) p.put(x, mid).set('#ffcf80', 2.6).box(0, 2.75, -0.5, 0.7, 0.07, 0.1, '');
    for (const x of [-3, 3.2])
      p.put(x, mid).set('#8a5a30', 0.04).box(0, 0, -0.42, 1.5, 0.9, 0.4, '').set('#c8a878', 0.06).box(0, 0.9, -0.42, 1.6, 0.06, 0.5, '');
  },
  works(p, P, S, mid) {
    const m = p.m;
    // barriers in front, and behind them a pump, sacks under a sheet, a generator and a lighting mast
    for (let i = 0; i < 8; i++) {
      p.put(-SCREEN + 1 + i * 2, mid - 0.42);
      for (let k = 0; k < 6; k++) m.set(k % 2 ? '#f0eee4' : '#ff7a1c', 0.35).box(-0.83 + k * 0.33, 0.62, 0, 0.33, 0.26, 0.05, '');
      for (const e of [-0.8, 0.8]) m.set('#b8b4a8').bar([e, 0, 0.16], [e, 0.95, 0], 0.05);
    }
    const heap = (x, w, h, c) => {
      p.put(x, mid + 0.12);
      m.set(c, 0.03, 0.12).surface(
        Array.from({ length: 7 }, (_, r) =>
          Array.from({ length: 9 }, (_, k) => {
            const a = (r / 6) * PI,
              e = k / 4 - 1,
              q = 1 - 0.22 * abs(e) ** 3 + 0.05 * sin(k * 2.7 + r * 1.9);
            return [(e * w) / 2, h * sin(a) ** 0.55 * q, -cos(a) * 0.48 * q];
          }),
        ),
      );
      m.set('#8a8478');
      for (const e of [-0.3, 0.3]) m.bar([e * w, 0.05, 0.5], [e * w, h * 0.95, 0.22], 0.04);
    };
    heap(-6.1, 3.6, 2.35, '#2a5a8c');
    heap(-2.3, 3.6, 2.6, '#2f6496');
    heap(1.4, 3.2, 2.3, '#28547f');
    // the generator
    p.put(4.3, mid + 0.1);
    m.set('#e0a01c', 0.08, 0.35).box(0, 0.3, 0, 2.1, 1.6, 0.85);
    m.set('#2a261e').box(0, 0, 0, 1.9, 0.3, 0.7).box(0, 1.9, 0, 2.16, 0.08, 0.9, '');
    for (let k = 0; k < 6; k++) m.set('#3a3220').box(-0.75 + k * 0.3, 0.6, 0.43, 0.16, 0.9, 0.02, 'd');
    m.set('#ff3a20', 2.2).box(0.82, 1.5, 0.44, 0.09, 0.09, 0.03, '');
    // the mast with four lamps
    p.put(6.4, mid + 0.1);
    m.set('#e0a01c', 0.05).box(0, 0.2, 0, 1.0, 0.8, 0.8);
    m.set('#b8b4a8', 0.03, 0.5).cyl(0, 1, 0, 0.07, 0.05, 6, 7);
    m.box(0, 6.9, 0, 1.7, 0.1, 0.1, '');
    for (const e of [-0.65, -0.22, 0.22, 0.65])
      m.set('#2a2a32').box(e, 6.5, 0.02, 0.36, 0.36, 0.2, 'b').set('#fff4d4', 4).box(e, 6.54, 0.03, 0.3, 0.28, 0.2, 'lrtdf');
    // the arrow board and the name of the thing
    p.put(-7.9, mid - 0.1);
    m.set('#22201c').box(0, 1.2, 0, 1.7, 0.95, 0.16, 'b').box(-0.6, 0, 0, 0.08, 1.2, 0.08).box(0.6, 0, 0, 0.08, 1.2, 0.08);
    m.set('#ffffff', 1.6, 0, 1).sign(S.arrow, 0, 1.24, 0.082, 1.66, 0.86);
    p.put(1.4, mid - 0.5);
    m.set('#8a8478').box(0, 0, 0, 0.08, 1.1, 0.08);
    m.set('#3a1410').box(0, 1.05, 0, 2.0, 0.54, 0.06, 'b');
    m.set('#ffffff', 0.8, 0, 1).sign(S.road, 0, 1.06, 0.035, 1.96, 0.5);
    for (const e of [-1, 1])
      for (let k = 0; k < 3; k++) {
        p.put(e * (SCREEN + 0.6 + k * 1.0), mid - 0.5 + k * 0.02);
        m.set('#ff5a1c', 0.3).cyl(0, 0.04, 0, 0.17, 0.04, 0.68, 8);
        m.set('#fff4e8', 0.5).cyl(0, 0.3, 0, 0.115, 0.085, 0.16, 8, false);
        m.set('#ff5a1c', 0.1).box(0, 0, 0, 0.4, 0.05, 0.4);
      }
  },
  boats(p, P, S, mid) {
    const m = p.m;
    for (let i = 0; i < 2; i++) {
      const x = -4.1 + i * 8.2,
        e = i ? -1 : 1,
        hull = ['#e4e4e0', '#23407a'][i],
        band = ['#c8342c', '#f0e8d8'][i];
      p.put(x, mid);
      // the hull on its trailer: sections from the stern to the bow
      const rows = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10,
          z = (t - 0.5) * 7.4 * e,
          w = 1.08 * (t < 0.55 ? 1 : max(0.03, 1 - ((t - 0.55) / 0.45) ** 2)),
          top = 2.0 + 0.55 * t * t,
          keel = 0.75 + (0.5 * max(0, t - 0.7)) / 0.3;
        rows.push([
          [z, top, w],
          [z, top - 0.55, w * 0.96],
          [z, keel + 0.28, w * 0.7],
          [z, keel, 0],
          [z, keel + 0.28, -w * 0.7],
          [z, top - 0.55, -w * 0.96],
          [z, top, -w],
        ]);
      }
      m.set(hull, 0.05, 0.55).surface(rows, false, e < 0);
      m.set(band, 0.12, 0.4);
      for (const s of [-1, 1]) m.box(-0.8 * e, 1.62, s * 1.075, 5.0, 0.16, 0.03, '');
      // the cover over it, or its cabin
      if (i) {
        m.set('#d8d4c8', 0.04, 0.3).box(0.4, 2.1, 0, 2.6, 0.95, 1.5);
        m.set('#141c30', 0, 0.8).box(0.4, 2.5, 0, 2.64, 0.4, 1.54, '');
        m.set('#d8d4c8', 0.04).box(0.4, 3.05, 0, 3.0, 0.1, 1.75, '');
      } else {
        m.set('#2c5c78', 0.03).surface(
          [0, 1, 2, 3, 4].map(r =>
            Array.from({ length: 9 }, (_, k) => {
              const a = (r / 4) * PI,
                q = k / 4 - 1;
              return [q * 3.3, 2.1 + 0.85 * sin(a) * (1 - 0.35 * q * q), -cos(a) * 1.12 * (1 - 0.4 * abs(q) ** 4)];
            }),
          ),
        );
      }
      m.set('#c8c8d0', 0.03, 0.6).cyl(-0.6 * e, 2.5, 0, 0.07, 0.04, 6.2, 7);
      m.bar([-0.6 * e, 3.6, 0], [2.6 * e, 3.4, 0], 0.09);
      m.set('#8a8a96')
        .bar([-0.6 * e, 8.6, 0], [3.6 * e, 2.6, 0], 0.02)
        .bar([-0.6 * e, 8.6, 0], [-3.6 * e, 2.1, 0], 0.02);
      m.set('#ffe8b0', 3).box(-0.6 * e, 8.7, 0, 0.12, 0.14, 0.12, '');
      // trailer and chocks, and a skirt of tyres so that nobody sees through under it
      m.set('#5a5f6c', 0.02, 0.4).box(0, 0.42, 0, 6.8, 0.16, 1.5, '');
      for (const k of [-2.4, -1.2, 0, 1.2, 2.4])
        m.set('#17161c', 0, 0.2).box(k, 0.15, 0.7, 1.1, 0.62, 0.24).box(k, 0.15, -0.7, 1.1, 0.62, 0.24);
    }
    p.put(0, mid);
    m.set('#6a4c30', 0.02).box(0, 0.15, 0, 0.9, 1.9, 1.5);
    for (let k = 0; k < 4; k++)
      m.set(['#ff8a2c', '#f4f0e4'][k % 2], 0.25).cyl(-0.3 + (k % 2) * 0.6, 2.05, k < 2 ? -0.35 : 0.35, 0.24, 0.24, 0.3, 9);
  },
  lorries(p, P, S, mid) {
    const m = p.m;
    for (let i = 0; i < 2; i++) {
      const e = P.side < 0 ? -1 : 1, // nose down the road
        x = -4.05 + i * 8.1,
        c = ['#1c3f8a', '#b8bcc8'][i];
      p.put(x, mid);
      m.move(0, 0, 0, e > 0 ? 0 : PI);
      // from here +x is the back; the box, the cab in front of it
      const h = [3.35, 3.05][i];
      m.set(c, 0.04, 0.35).box(-0.95, 1.0, 0, 5.6, h - 1.0, 2.25);
      m.set('#8a90a0', 0.03, 0.5).box(-0.95, 0.94, 0, 5.7, 0.1, 2.3, '').box(-0.95, h, 0, 5.7, 0.09, 2.3, '');
      for (let k = 0; k <= 5; k++) m.set('#9aa0ae', 0.02, 0.5).box(-3.7 + k * 1.1, 1.0, 0, 0.05, h - 1, 2.29, '');
      for (const s of [-1, 1])
        m.push(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI))
          .set('#ffffff', 0.45, 0, 1)
          .sign(S.haul[i], s * -0.95, 1.45, 1.15, 4.1)
          .pop();
      m.set(['#d8dce4', '#c4342c'][i], 0.05, 0.5).box(2.95, 0.75, 0, 1.75, 2.0, 2.2);
      m.set('#10141e', 0, 0.9).box(3.4, 1.75, 0, 0.9, 0.8, 2.23, 'd').box(3.84, 1.7, 0, 0.03, 0.85, 1.95, '');
      m.set('#1a1a20').box(0, 0.42, 0, 7.4, 0.36, 0.9);
      for (const wx of [-3.0, -1.9, 2.8])
        for (const s of [-1, 1])
          m.move(wx, 0.47, s * 0.92, 0, PI / 2)
            .set('#121218', 0, 0.2)
            .cyl(0, -0.17, 0, 0.46, 0.46, 0.34, 12)
            .set('#8a8e98', 0.02, 0.6)
            .cyl(0, -0.18, 0, 0.2, 0.2, 0.36, 10)
            .pop();
      // side skirts, so that the gap under it shows nothing; the marker lamps of a proud driver
      m.set('#2a2c36', 0, 0.4).box(0.4, 0.3, 1.02, 3.6, 0.62, 0.06, '').box(0.4, 0.3, -1.02, 3.6, 0.62, 0.06, '');
      for (let k = 0; k < 8; k++)
        for (const s of [-1, 1])
          m.set(['#ffb428', '#ff4a3a', '#58e0ff', '#b8ff7a'][(k + i) % 4], 2.2).box(-3.5 + k * 0.72, 0.82, s * 1.15, 0.12, 0.09, 0.05, '');
      for (let k = 0; k < 5; k++) m.set('#ffcf6a', 2.4).box(2.95, h - 0.42 + (i ? -0.2 : -0.35), -0.8 + k * 0.4, 0.4, 0.1, 0.12, '');
      m.set('#5a0c0a', 0.3).box(-3.78, 0.7, 0.85, 0.05, 0.16, 0.3, '').box(-3.78, 0.7, -0.85, 0.05, 0.16, 0.3, '');
      m.pop();
    }
  },
  boxes(p, P, S, mid) {
    const m = p.m;
    const box = (x, y, w, c, name) => {
      p.put(x, mid);
      m.set(c, 0.04, 0.2).box(0, y, 0, w, 2.5, 2.3);
      const n = Math.round(w / 0.42);
      for (let k = 0; k < n; k++) for (const s of [-1, 1]) m.box(-w / 2 + (k + 0.5) * (w / n), y + 0.14, s * 1.17, 0.2, 2.2, 0.06, 'd');
      m.set('#1c1a22', 0, 0.2);
      for (const e of [-1, 1]) for (const s of [-1, 1]) m.box(e * (w / 2 - 0.07), y, s * 1.12, 0.16, 2.52, 0.16, '');
      for (const k of [0, 2.42]) for (const s of [-1, 1]) m.box(0, y + k, s * 1.14, w, 0.13, 0.12, '');
      if (name)
        for (const s of [0, PI])
          m.push(new THREE.Matrix4().makeRotationY(s))
            .set('#ffffff', 0.35, 0, 1)
            .sign(name, 0, y + 1.25, 1.22, 2.6)
            .pop();
    };
    box(-4.95, 0.15, 6.05, '#8e2f24', S.boxes[0]);
    box(1.2, 0.15, 6.05, '#1f5c7a', S.boxes[1]);
    box(6.2, 0.15, 3.6, '#2c6a48', null);
    box(-3.1, 2.7, 6.05, '#2c6a48', S.boxes[2]);
    box(3.4, 2.7, 6.05, '#b06a22', null);
    box(-4.0, 5.25, 6.05, '#4a4a58', null);
    p.put(6.9, mid).set('#c8c4bc', 0.03, 0.5).cyl(0, 2.7, 0.9, 0.06, 0.05, 4.6, 7);
    m.set('#fff0c8', 3.6).box(0, 7.2, 1.2, 0.7, 0.09, 0.3, '');
  },
  rail(p, P, S, mid) {
    const m = p.m;
    // a brick wall with blind arches, as under every old line in town; a lean-to of tin along its back
    const brick = '#7a4032';
    for (let i = 0; i < 4; i++) {
      p.put(-SCREEN + 2 + i * 4, mid);
      m.set(brick, 0.03, 0.12).box(0, 0.14, 0, 4.02, 2.9, 0.4);
      for (let k = 0; k < 9; k++) m.set('#5c2e25').box(0, 0.4 + k * 0.3, 0.205, 4, 0.03, 0.015, 'd');
      m.set('#8a4c3a', 0.03).box(1.95, 0.14, 0.04, 0.5, 3.0, 0.48);
      // the arch: dark, a lit shop front in every second one
      const lit = i === 1 || i === 2;
      m.set(lit ? '#ffb86a' : '#1a1418', lit ? 1.1 : 0).box(-0.2, 0.2, 0.17, 2.6, 1.7, 0.09, '');
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * PI,
          b = ((k + 1) / 8) * PI;
        if (k < 8) {
          m.set(lit ? '#ffb86a' : '#1a1418', lit ? 1.1 : 0).tri(
            [-0.2, 1.9, 0.215],
            [-0.2 + 1.3 * cos(a), 1.9 + 0.7 * sin(a), 0.215],
            [-0.2 + 1.3 * cos(b), 1.9 + 0.7 * sin(b), 0.215],
          );
          m.set('#a86850', 0.05).bar(
            [-0.2 + 1.36 * cos(a), 1.9 + 0.76 * sin(a), 0.24],
            [-0.2 + 1.36 * cos(b), 1.9 + 0.76 * sin(b), 0.24],
            0.13,
          );
        }
      }
      if (lit) {
        m.set('#2a1812');
        for (const k of [-0.9, 0, 0.9]) m.box(-0.2 + k * 0.7, 0.2, 0.24, 0.07, 2.2, 0.06, '');
        m.box(-0.2, 1.1, 0.24, 2.5, 0.07, 0.06, '');
      } else
        for (let k = 0; k < 3; k++)
          m.set(['#d8c8a0', '#c86a5a', '#8ab0b8'][k], 0.1).box(-0.9 + k * 0.62, 0.9 + (k % 2) * 0.2, 0.24, 0.5, 0.7, 0.02, 'd');
      m.set('#c8a878', 0.03).box(0, 3.04, 0, 4.06, 0.14, 0.56, '');
      // its back: ribs, a door with a small lit pane, a rain pipe, bins
      m.set('#8a4c3a', 0.03).box(-1.9, 0.14, -0.24, 0.4, 2.9, 0.12, '').box(0, 0.14, -0.22, 4, 0.5, 0.06, '');
      m.set(i % 2 ? '#2c4a44' : '#4a3a26', 0.05, 0.2).box(-0.6, 0.14, -0.25, 1.0, 2.1, 0.08, '');
      m.set('#ffca7a', 1.3).box(-0.6, 1.55, -0.3, 0.6, 0.4, 0.03, '');
      m.set('#6c7480', 0.04, 0.4).box(1.0, 0.14, -0.3, 0.12, 3.1, 0.12, '');
      m.set(i % 2 ? '#3a6ab0' : '#c8b048', 0.06).cyl(0.45, 0.14, -0.42, 0.2, 0.23, 0.75, 9);
    }
    m.set('#5a5e6a', 0.02, 0.35);
    p.wall(-SCREEN, SCREEN, mid + 0.75, 3.32, 0.06, 1.15, '');
    for (let x = -7; x <= 7; x += 3.5) {
      p.put(x, mid + 0.95)
        .set('#2a2a30')
        .box(0, 3.1, 0, 0.3, 0.2, 0.3, '');
      m.set('#ffd890', 3).box(0, 2.98, 0, 0.16, 0.14, 0.16, '');
    }
    p.put(-7.4, mid).set('#15202a').box(0, 3.3, 0.1, 2.5, 0.84, 0.16, 'b');
    m.set('#ffffff', 1.2, 0, 1).sign(S.rail, 0, 3.32, 0.185, 2.44, 0.78);
  },
  wash(p, P, S, mid) {
    const m = p.m,
      X = 5.6,
      top = 3.55;
    // tiles to the street, a band of glass bricks with light behind
    for (let i = 0; i < 8; i++) {
      p.put(-SCREEN + 1 + i * 2, mid);
      m.set(i % 2 ? '#d4e4ec' : '#c6dae4', 0.05, 0.5).box(0, 0.14, 0, 2.02, 1.35, 0.3);
      m.set('#1660c0', 0.15, 0.5).box(0, 0.62, 0.02, 2.02, 0.16, 0.3, 'lrdt');
      m.set('#7fd8f0', 0.75, 0.6).box(0, 1.5, 0, 2.02, 0.75, 0.24);
      for (let k = 0; k < 4; k++) m.set('#9ab8c4', 0.04).box(-0.76 + k * 0.5, 1.5, 0, 0.06, 0.75, 0.27, '');
      m.set('#9ab8c4', 0.04).box(0, 1.85, 0, 2.02, 0.05, 0.27, '');
      m.set('#d4e4ec', 0.05, 0.5).box(0, 2.25, 0, 2.02, top - 2.25, 0.3);
    }
    // the roof over the lane, a strip of light under it
    m.set('#3a4a5e', 0.02, 0.3);
    p.wall(-X, X, (mid + P.deep) / 2 + 0.05, top, 0.22, P.deep - mid + 0.5, '');
    p.wall(-SCREEN, SCREEN, mid - 0.1, top, 0.3, 0.55, '');
    m.set('#bfe8ff', 1.5);
    p.wall(-4.4, 4.4, mid + 0.55, top - 0.07, 0.06, 0.12, '');
    // the shutter at both ends, half down, its bottom edge striped
    for (const e of [-1, 1]) {
      const q = p.put(e * X, (mid + P.deep) / 2 + 0.05);
      q.push(new THREE.Matrix4().makeRotationY(PI / 2));
      const w = P.deep - mid + 0.2;
      for (let k = 0; k < 6; k++) q.set(k % 2 ? '#8a98a4' : '#a2b0bc', 0.03, 0.4).box(0, 2.42 + k * 0.2, 0, w, 0.19, 0.09, '');
      for (let k = 0; k < 8; k++)
        q.set(k % 2 ? '#17151a' : '#f0c02c', k % 2 ? 0 : 0.5).box(-w / 2 + ((k + 0.5) * w) / 8, 2.3, 0, w / 8, 0.13, 0.12, '');
      q.set('#2a3444', 0, 0.3).box(0, top - 0.06, 0, w + 0.1, 0.34, 0.4, '');
      q.push(new THREE.Matrix4().makeRotationY(e > 0 ? 0 : PI))
        .set('#ffffff', 0.8, 0, 1)
        .sign(S.height, 0, 2.72, 0.06, 1.5)
        .pop();
      q.pop();
      // a big brush stands folded away outside
      p.put(e * (SCREEN + 0.55), mid + 0.1);
      for (let k = 0; k < 7; k++) m.set(k % 2 ? '#d83a4a' : '#2a6ad8', 0.12).cyl(0, 0.3 + k * 0.3, 0, 0.34, 0.3, 0.29, 10);
      m.set('#c8ccd4', 0.03, 0.6).cyl(0, 0.14, 0, 0.06, 0.06, 2.6, 7);
    }
    p.put(0, mid - 0.2);
    m.set('#0c2a5c').box(0, top + 0.28, 0, 5.4, 1.35, 0.2, 'b');
    m.set('#ffffff', 1.5, 0, 1).sign(S.wash, 0, top + 0.3, 0.105, 5.3, 1.29);
  },
  shrine(p, P, S, mid) {
    const m = p.m;
    // a base of stone, red posts and lattice close together, and a roofed top rail
    m.set('#6e6a70', 0.03, 0.1);
    p.wall(-SCREEN, SCREEN, mid, 0.14, 0.62, 0.4);
    for (let i = 0; i <= 26; i++) {
      p.put(-SCREEN + (i * SCREEN * 2) / 26, mid);
      m.set(i % 13 ? '#a82a1c' : '#8a2016', 0.07, 0.25).box(0, 0.7, 0, i % 13 ? 0.34 : 0.4, 1.75, i % 13 ? 0.16 : 0.38);
      if (i % 13 === 0) m.set('#c8a04a', 0.2, 0.6).cyl(0, 2.95, 0, 0.13, 0.02, 0.32, 8);
    }
    m.set('#a82a1c', 0.07, 0.25);
    p.wall(-SCREEN, SCREEN, mid, 1.0, 0.14, 0.24, '');
    p.wall(-SCREEN, SCREEN, mid, 2.1, 0.16, 0.26, '');
    m.set('#23303a', 0.02, 0.3);
    p.wall(-SCREEN - 0.2, SCREEN + 0.2, mid, 2.5, 0.12, 0.95, '');
    p.wall(-SCREEN - 0.1, SCREEN + 0.1, mid, 2.62, 0.14, 0.5, '');
    // a gate over the lane at each end
    for (const e of [-1, 1]) {
      const x = e * (SCREEN + 0.75),
        a = mid + 0.05,
        b = P.deep + 0.16;
      m.set('#c03420', 0.12, 0.3);
      p.put(x, a).cyl(0, 0.14, 0, 0.17, 0.14, 4.1, 10);
      p.put(x, b).cyl(0, 0.14, 0, 0.17, 0.14, 4.1, 10);
      p.bar([x, a - 0.45, 3.45], [x, b + 0.15, 3.45], 0.2);
      p.bar([x, a - 0.85, 4.3], [x, b + 0.2, 4.3], 0.26);
      m.set('#1c1a20', 0, 0.3);
      p.bar([x, a - 1.0, 4.5], [x, b + 0.25, 4.5], 0.2);
      const q = p.put(x, (a + b) / 2);
      q.push(new THREE.Matrix4().makeRotationY((e * PI) / 2));
      q.set('#ffffff', 0.9, 0, 1).sign(S.shrine, 0, 3.42, 0.13, 0.27);
      q.set('#1a1414').box(0, 3.4, 0.06, 0.32, 0.98, 0.1, 'b');
      q.pop();
    }
    for (const x of [-5.2, 0, 5.2]) {
      p.put(x, mid);
      m.set('#8a8688', 0.03).box(0, 2.76, 0, 0.5, 0.1, 0.5, '').box(0, 3.22, 0, 0.66, 0.12, 0.66, '').cyl(0, 3.34, 0, 0.3, 0.05, 0.26, 6);
      m.set('#ffb45a', 2.4).box(0, 2.86, 0, 0.32, 0.36, 0.32, '');
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        m.set('#8a8688', 0.03).box(a * 0.17, 2.86, b * 0.17, 0.08, 0.36, 0.08, '');
    }
  },
};
/** Build one hiding place into m */
export function buildPlace(m, P, S) {
  const p = penOf(m, P),
    { from, to } = shape(P),
    mid = (from + to) / 2,
    high = ROAD[P.road].di === 1;
  if (high) deck(p, P);
  mouths(p, P, high);
  LOOKS[P.look](p, P, S, mid);
  for (const e of [-1, 1]) lantern(p, e * (SCREEN + 0.25), from + 0.05, 2.35);
}

// ---------------------------------------------------------------- what falls
/** How high a standing thing reaches: lying down it covers the lanes of its side */
const REACH = T => edge(T.road) + 0.3 - INNER;
const ringRod = (m, x, z, h, y = 0) => stripes(m, x, y, z, 0.17, h, '#f2ece0', '#d82c20', 0.32, 0.5);
/** What stays at the kerb: a footing, the work lamp over the leg */
export function buildBase(m, T) {
  const p = penOf(m, T),
    k = edge(T.road),
    high = ROAD[T.road].di === 1,
    y = high ? 0 : 0.15;
  // the lamp: a bright one on a yellow tripod, turned to the leg
  p.put(T.len / 2 + 0.9, k + 0.75);
  m.set('#e8b428', 0.1);
  for (const [a, b] of [
    [-0.4, 0.3],
    [0.4, 0.3],
    [0, -0.45],
  ])
    m.bar([a, y, b], [0, y + 1.7, 0], 0.05);
  m.set('#2a2a30').box(0, y + 1.7, 0, 0.5, 0.4, 0.24);
  m.set('#fff0c4', 4).box(0, y + 1.74, 0.03, 0.42, 0.32, 0.24, 'lrtdf');
  if (T.look === 'pipes') {
    // the trailer they lie on
    p.put(0, k + 1.75);
    m.set('#3a4a6a', 0.03, 0.3).box(0, y + 0.72, 0, 6.6, 0.18, 2.1);
    m.set('#20222a').box(0, y + 0.45, 0, 6.2, 0.28, 0.8, '');
    for (const e of [-2.1, -1.1, 2.2])
      for (const s of [-1, 1])
        m.move(e, y + 0.42, s * 0.85, 0, PI / 2)
          .set('#121218')
          .cyl(0, -0.15, 0, 0.42, 0.42, 0.3, 11)
          .set('#8a8e98', 0.02, 0.5)
          .cyl(0, -0.16, 0, 0.18, 0.18, 0.32, 9)
          .pop();
    for (const e of [-3.1, -1, 1, 3.1]) m.set('#e8b428', 0.12).box(e, y + 0.9, -0.98, 0.1, 1.9, 0.1);
    m.set('#ff3a20', 1.6).box(3.32, y + 0.6, 0.7, 0.05, 0.14, 0.3, '');
  } else if (high) {
    // beside the elevated road it stands on a ledge of its own
    p.put(0, k + 1.75)
      .set('#3c3a46', 0, 0.2)
      .box(0, -0.4, 0, T.len + 3.6, 0.4, 3.0, '');
    m.set('#2a2832');
    for (const e of [-1, 1]) m.box(e * (T.len / 2), -2.4, 0.6, 0.4, 2.0, 1.4, '');
    m.set('#a8a6b4', 0.03, 0.4).box(0, 0.95, -1.42, T.len + 3.4, 0.08, 0.08, '');
    for (let e = -3; e <= 3; e++) m.box((e * (T.len + 3.2)) / 6, 0, -1.42, 0.07, 1.0, 0.07);
  } else
    p.put(0, k + 1.5)
      .set('#55525c', 0.02)
      .box(0, y, 0, T.len + 0.4, 0.12, 2.2);
}
/** The thing as it stands, and as it lies. Both stand on their own origin at the kerb: +z looks at the road, +x runs along it. Standing up it
 *  reaches y = REACH, and tips over the line x at 0. Returns [standing, lying] as Meshers */
export function buildThing(T, S) {
  const a = new Mesher(),
    b = new Mesher(),
    H = REACH(T),
    L = T.len;
  (FALLS[T.look] || FALLS.crates)(a, b, H, L, S, T);
  // the legs at the kerb: one to hit, striped, the other plain
  ringRod(a, 0, 0.55, 2.3);
  return [a, b];
}
const FALLS = {
  sign(a, b, H, L, S, T) {
    const r = S.shop[T.id === 'sign2' ? 1 : 0],
      w = L - 0.4;
    for (const e of [-1, 1]) a.set('#4a4a56', 0.02, 0.4).box(e * (w / 2 - 0.5), 0, -0.35, 0.22, 3, 0.22);
    a.set('#16141c', 0, 0.3).box(0, 2.1, -0.35, w, H - 2.1, 0.5, 'b');
    a.set('#ffffff', 1.35, 0, 1).sign(r, 0, 2.18, -0.09, w - 0.16, H - 2.26);
    a.set('#ffe0a0', 2.6);
    for (let k = 0; k < 7; k++) a.box(-w / 2 + 0.2 + (k * (w - 0.4)) / 6, H, -0.35, 0.16, 0.16, 0.16);
    // on the ground: broken across, the two halves leaning on each other, its other face up; one half still has light
    const Z = 4.4,
      top = 1.35,
      [u0, v0, u1, v1] = r.uv;
    for (const half of [0, 1]) {
      const z0 = half ? Z - 0.1 : 2.0,
        z1 = half ? H - 0.1 : Z + 0.1,
        d = z1 - z0,
        lean = Math.asin(top / d) * (half ? 1 : -1),
        vm = (v0 + v1) / 2;
      b.move(half ? 0.16 : -0.12, top / 2, (z0 + z1) / 2, half ? 0.07 : -0.05, lean, half ? -0.05 : 0.04);
      b.set('#23202c', 0, 0.3).box(0, -0.2, 0, w, 0.4, d, '');
      b.set('#ffffff', half ? 0.2 : 1.0, 0, 1).quad(
        [w / 2 - 0.1, 0.21, -d / 2 + 0.06],
        [-w / 2 + 0.1, 0.21, -d / 2 + 0.06],
        [-w / 2 + 0.1, 0.21, d / 2 - 0.06],
        [w / 2 - 0.1, 0.21, d / 2 - 0.06],
        half ? [u0, vm, u1, v1] : [u0, v0, u1, vm],
      );
      b.set('#ffb45a', half ? 0.2 : 1.6);
      for (const e of [-1, 1]) b.box(e * (w / 2 + 0.01), -0.08, 0, 0.05, 0.16, d * 0.9, '');
      b.pop();
    }
    for (const e of [-1, 1])
      b.set('#6a6a78', 0.03, 0.4)
        .bar([e * (w / 2 - 0.5), 0.1, 0], [e * (w / 2 - 0.9), 0.45, 2.5], 0.22)
        .bar([e * 0.9, 0.1, Z - 0.5], [e * 1.5, 2.0, Z + 0.5], 0.12);
    bits(b, w, H, ['#ffcf7a', '#cfd8e4', '#2a2834'], 26);
  },
  poles(a, b, H, L) {
    const w = L - 0.4,
      n = 4,
      d = 1.5;
    a.set('#b0aa9c', 0.04, 0.5);
    for (let k = 0; k <= n; k++) for (const z of [-0.15, -0.15 - d]) a.cyl(-w / 2 + (k * w) / n, 0, z, 0.06, 0.06, H, 6);
    for (let y = 1.8; y < H; y += 1.75) {
      for (const z of [-0.15, -0.15 - d]) a.set('#b0aa9c', 0.04, 0.5).bar([-w / 2, y, z], [w / 2, y, z], 0.08);
      a.set('#8a6a42', 0.03).box(0, y + 0.05, -0.15 - d / 2, w, 0.07, d - 0.1, '');
    }
    for (let k = 0; k < 2; k++) a.set('#b0aa9c', 0.04, 0.5).bar([-w / 2, 1.8 + k * 1.75, -0.12], [w / 2, 3.55 + k * 1.75, -0.12], 0.06);
    // a blue sheet over the upper half, a lamp on top
    a.set('#2a68a8', 0.09, 0.15)
      .box(0, 3.7, -0.04, w * 0.98, H - 3.8, 0.04, '')
      .box(0, 3.7, -0.2 - d, w * 0.98, H - 3.8, 0.04, '');
    a.set('#1c4a7c', 0.05);
    for (let k = 0; k < 5; k++) a.box(-w / 2 + 0.4 + k * (w / 5), 3.7, -0.01, 0.07, H - 3.8, 0.04, '');
    a.set('#ffe2a0', 2.6).box(w / 2 - 0.4, H - 0.3, 0.08, 0.5, 0.16, 0.12, '');
    // down: a tangle of poles, planks and the sheet across it
    const rnd = dice(7);
    for (let k = 0; k < 26; k++) {
      const x = (rnd() - 0.5) * w,
        z = 0.4 + rnd() * (H - 3),
        t = (rnd() - 0.5) * 0.9,
        l = 2.4 + rnd() * 1.6,
        y = 0.1 + rnd() * 1.0;
      b.set(k % 4 ? '#b0aa9c' : '#8a6a42', 0.04, 0.4);
      b.bar(
        [clampX(x - sin(t) * l * 0.5, w), y, z],
        [clampX(x + sin(t) * l * 0.5, w), y + (rnd() - 0.35) * 0.7, min(H - 0.1, z + cos(t) * l)],
        k % 4 ? 0.09 : 0.2,
      );
    }
    for (let k = 0; k < 6; k++)
      b.set('#8a6a42', 0.03)
        .move((rnd() - 0.5) * 2, 0.15 + k * 0.16, 1 + rnd() * (H - 2.4), rnd() * 2.6, (rnd() - 0.5) * 0.2)
        .box(0, 0, 0, 3.0, 0.08, 0.42, '')
        .pop();
    for (let k = 0; k < 7; k++) {
      const z = 0.8 + (k * (H - 1.8)) / 6,
        x = (rnd() - 0.5) * 2;
      b.set('#c4beb0', 0.05, 0.4).bar([x, 0.1, z], [x + (k % 2 ? 1.3 : -1.3), 1.5 + rnd() * 0.9, z + (rnd() - 0.5) * 1.6], 0.09);
    }
    b.set('#2a68a8', 0.14, 0.15).surface(
      Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 7 }, (_, k) => [
          (k / 6 - 0.5) * w * 0.9,
          0.5 + 1.15 * abs(sin(k * 1.7 + r * 2.3)) * (1 - abs(r / 5 - 0.5)),
          H - 0.4 - (r / 5) * 3.3,
        ]),
      ),
    );
    bits(b, w, H, ['#8a6a42', '#b0aa9c'], 14);
  },
  tank(a, b, H, L) {
    const w = L - 0.8,
      R = w / 2 - 0.1,
      y = H - 2.7;
    a.set('#6a6676', 0.03, 0.4);
    for (const e of [-1, 1]) for (const z of [-0.1, -2.0]) a.box(e * (w / 2 - 0.35), 0, z, 0.18, y, 0.18);
    for (const z of [-0.1, -2.0])
      a.bar([-w / 2 + 0.35, 0.3, z], [w / 2 - 0.35, y - 0.2, z], 0.08).bar([w / 2 - 0.35, 0.3, z], [-w / 2 + 0.35, y - 0.2, z], 0.08);
    a.box(0, y, -1.05, w, 0.16, 2.3, '');
    a.set('#a8b4bc', 0.05, 0.4).cyl(0, y + 0.16, -1.05, min(R, 1.05), min(R, 1.05), 2.0, 16);
    a.set('#8a969e', 0.04, 0.4).cyl(0, y + 2.16, -1.05, min(R, 1.1), 0.15, 0.38, 16);
    for (const k of [0.5, 1.1, 1.7]) a.set('#6a747c').cyl(0, y + 0.16 + k, -1.05, 1.08, 1.08, 0.06, 16, false);
    a.set('#ff4a30', 2.4).box(0, H - 0.16, -1.05, 0.16, 0.16, 0.16);
    // down: the drum on its side, split, water about, the legs folded under it
    const Z = H - 2.2;
    b.move(-1.3, 1.1, Z, 0.16, 0, 0);
    b.push(new THREE.Matrix4().makeRotationZ(-PI / 2));
    b.set('#a8b4bc', 0.05, 0.4).cyl(0, 0, 0, 1.08, 1.05, 2.5, 16);
    for (const k of [0.4, 1.2, 2.0]) b.set('#6a747c').cyl(0, k, 0, 1.12, 1.12, 0.07, 16, false);
    b.set('#8a969e', 0.04, 0.4).cyl(0, 2.5, 0, 1.05, 0.15, 0.34, 16);
    b.push(new THREE.Matrix4().makeRotationX(PI)).set('#c2ccd2', 0.05, 0.4).cyl(0, 0, 0, 1.08, 1.0, 0.06, 16);
    b.set('#6a747c').box(0, 0.05, 0, 1.7, 0.05, 0.16, '').box(0, 0.05, 0, 0.16, 0.05, 1.7, '').pop();
    b.pop().pop();
    b.set('#6a6676', 0.03, 0.4)
      .bar([-1.4, 0.1, 0], [-0.9, 0.5, 3.6], 0.2)
      .bar([1.4, 0.1, 0], [1.5, 0.35, 3.8], 0.2)
      .bar([-1.5, 0.5, 1.4], [1.6, 0.9, 2.4], 0.16)
      .bar([-0.6, 0.12, 0.8], [1.3, 0.6, H - 0.6], 0.16);
    b.set('#5a5666', 0.03).move(0.4, 0.25, 2.1, 0.3, 0.12).box(0, 0, 0, 2.7, 0.14, 1.9, '').pop();
    for (const [x, z, r] of [
      [0.2, H - 1.6, 2.1],
      [-0.9, 3.4, 1.5],
      [1.1, 1.8, 1.2],
    ])
      b.set('#20344a', 0.02, 0.95).cyl(x * 0.6, 0.02, z, r * 0.8, r * 0.75, 0.03, 14);
    bits(b, w, H, ['#a8b4bc', '#6a6676'], 16);
  },
  pipes(a, b, H, L) {
    // the load on the trailer behind the kerb, held by the stake that is hit; the lying ones are the same number
    const w = L + 0.6,
      z0 = -1.45,
      y0 = 1.05,
      c = ['#8a8e98', '#7a5a44', '#9a9ea8'];
    let n = 0;
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4 - (r % 2); k++) pipe(a, 0, y0 + 0.24 + r * 0.42, z0 - 0.75 + k * 0.5 + (r % 2) * 0.25, 0, w, c[n++ % 3]);
    for (const e of [-1, 1]) a.set('#e8b428', 0.12).box(e * 2.2, 0.8, -0.34, 0.1, 2.1, 0.1);
    a.set('#e0402c', 0.3).bar([-2.2, 2.75, -0.34], [2.2, 2.75, -0.34], 0.07);
    const rnd = dice(11);
    for (let i = 0; i < n; i++) {
      const row = i % 9;
      pipe(
        b,
        (rnd() - 0.5) * 0.5,
        0.23 + (i > 8 ? 0.42 : 0),
        0.5 + row * ((H - 0.9) / 8) + (i > 8 ? 0.35 : 0),
        (rnd() - 0.5) * 0.2,
        w - 0.6,
        c[i % 3],
      );
    }
    bits(b, w, H, ['#8a8e98', '#e8b428'], 8);
  },
  crates(a, b, H, L, S) {
    const q = 1.5,
      n = 3;
    let i = 0;
    for (let y = 0; y + q <= H + 0.3; y += q + 0.02)
      for (let k = 0; k < n; k++) {
        const j = i++;
        crate(a, -q - 0.02 + k * (q + 0.02) + ((j * 37) % 5) * 0.02, y, -0.95 + ((j * 13) % 5) * 0.03, 0, q - 0.04, S.crate[j % 2], j);
      }
    // a net over them and the rope that holds it
    a.set('#c8b890', 0.05);
    for (let k = -2; k <= 2; k++) a.bar([k * 1.1, 0, -0.13], [k * 1.1, H - 0.3, -0.13], 0.03);
    for (let y = 1; y < H; y += 1.1) a.bar([-2.2, y, -0.13], [2.2, y, -0.13], 0.03);
    const rnd = dice(23);
    for (let k = 0; k < i; k++) {
      const x = (((k * 5) % 3) - 1) * 1.45 + (rnd() - 0.5) * 0.4,
        z = 0.95 + (((k * 7) % 4) * (H - 1.9)) / 3 + (rnd() - 0.5) * 0.4,
        up = k > 8;
      b.move(x * (up ? 0.6 : 1), up ? 1.42 : 0.02, z * (up ? 0.92 : 1), rnd() * 1.4 - 0.7, up ? 0.35 : 0, (rnd() - 0.5) * 0.24);
      crate(b, 0, 0, 0, 0, q - 0.1, S.crate[k % 2], k);
      b.pop();
    }
    bits(b, L, H, ['#8a6238', '#54391f', '#d8d0bc'], 30);
  },
};
const clampX = (x, w) => max(-w / 2, min(w / 2, x));
/** A made-up die of its own for each heap */
const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function pipe(m, x, y, z, yaw, l, c) {
  m.move(x, y, z, yaw);
  m.push(new THREE.Matrix4().makeRotationZ(-PI / 2));
  m.set(c, 0.04, 0.4).cyl(0, -l / 2, 0, 0.2, 0.2, l, 9, false);
  m.set('#14141a').cyl(0, -l / 2 + 0.02, 0, 0.17, 0.17, l - 0.04, 9);
  m.push(new THREE.Matrix4().makeRotationX(PI))
    .cyl(0, -l / 2 + 0.02, 0, 0.17, 0.17, l - 0.04, 9)
    .pop();
  m.pop().pop();
}
function crate(m, x, y, z, yaw, q, face, j) {
  m.move(x, y, z, yaw);
  m.set(['#8a6238', '#7c5630', '#946a3e'][j % 3], 0.03, 0.08).box(0, 0, 0, q, q, q, 'b');
  m.set('#ffffff', 0.12, 0, 1).sign(face, 0, 0, q / 2, q, q);
  m.set('#54391f', 0.02);
  for (const e of [-1, 1]) m.box(e * (q / 2), 0, 0, 0.05, q, 0.14, '').box(0, q - 0.02, e * (q / 2 - 0.12), q, 0.05, 0.14, '');
  m.pop();
}
/** Small pieces about it: only on its own side of the road */
function bits(m, w, H, colours, n) {
  const rnd = dice(n * 7 + 3);
  for (let i = 0; i < n; i++) {
    const s = 0.12 + rnd() * 0.24;
    m.set(colours[i % colours.length], 0.05, 0.2)
      .move((rnd() - 0.5) * (w + 1.6), 0.01, 0.3 + rnd() * (H - 0.2), rnd() * 3, 0, 0)
      .box(0, 0, 0, s, s * (0.25 + rnd() * 0.5), s * (0.5 + rnd()), '')
      .pop();
  }
}
