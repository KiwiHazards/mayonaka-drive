// Downtown's streets: everything within 12.4 m of a road centre, what spans the roads, and the far skyline.
import { THREE, Mesher, Atlas, lin, rng } from '../kit.js';
import { TUN, buildTunnels } from '../road.js';
import { hill } from '../hills.js';
import { SET, BOX, XS, ZS, QUARTERS, quarterAt } from './grid.js';
import { ARMS, BAYS, groundMaterial, buildGround, buildSignals, between } from './junction.js';
import { buildViaduct, VIA } from './viaduct.js';
import { shopFront } from './quarters/shoplots.js';
import { atMouth } from './mouth.js';
import { DOOR } from '../garageroad.js';

const UP = 0.16;
const GATE = { n: ['湾岸', 'Bay'], s: ['湾岸', 'Bay'], w: ['新宿', 'Shinjuku'], e: ['六本木', 'Roppongi'] };

/** A line of lettering with no background, kept at a chosen height in metres */
function words(atlas) {
  const made = {};
  return (m, s, x, y, z, h, color = '#ffffff', { emit = 0.9, mode = 1, size = 16, seed = 0 } = {}) => {
    const key = s + color + size,
      // struck twice a pixel apart, so thin strokes survive distance
      r = (made[key] ||= atlas.draw(Atlas.measure(s, size) + 3, size + 3, g => {
        Atlas.text(g, s, 1, 1, color, size);
        Atlas.text(g, s, 2, 1, color, size);
      }));
    m.set('#ffffff', emit, 0, mode, seed).sign(r, x, y, z, (h * r.w) / r.h, h);
  };
}

/** Where a driver leaving junction j by arm k gets to: [japanese, english] */
function bound(j, k, grid) {
  const [dx, dz] = ARMS[k],
    road = dx ? j.st : j.av,
    end = dx ? (dx > 0 ? road.hi - j.x : j.x - road.lo) : dz > 0 ? road.hi - j.z : j.z - road.lo;
  if (road.gated && !grid.JUNCTIONS.some(q => (dx ? q.st : q.av) === road && (dx ? (q.x - j.x) * dx : (q.z - j.z) * dz) > 1))
    return GATE[k];
  for (const d of [Math.min(end, 260), end]) {
    const q = QUARTERS[quarterAt(j.x + dx * d, j.z + dz * d)];
    if (q.id !== j.quarter) return [q.jp, q.name];
  }
  return [road.jp, road.name];
}

const BLUE = '#1c50a8',
  RIM = '#d8dce0',
  PX = 32; // painted pixels per metre of a board

/** Japanese centred on cx, high pixels tall and no wider than max. Drawn at the font's own 16 px, then
 * stretched without smoothing: enlarging that way loses no stroke, where asking the font for an odd size does. */
function big(g, s, cx, y, high, max, color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = Atlas.measure(s, 16);
  c.height = 18;
  Atlas.text(c.getContext('2d'), s, 0, 0, color, 16);
  const w = Math.round(Math.min(max, (c.width * high) / 16));
  g.drawImage(c, Math.round(cx - w / 2), y, w, Math.round((18 * high) / 16));
}
/** The small English line, narrowed if it would be wider than max */
function small(g, s, cx, y, max, color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = Atlas.measure(s, 12);
  c.height = 13;
  Atlas.text(c.getContext('2d'), s, 0, 0, color, 12);
  const w = Math.min(max, c.width);
  g.drawImage(c, Math.round(cx - w / 2), y, w, c.height);
}

/** One board's whole face as one picture, so it shrinks cleanly with distance. ways: {n, w, e} of [japanese, english] */
function face(atlas, ways) {
  return atlas.draw(196, 100, (g, w, h) => {
    const bar = (x, y, bw, bh) => g.fillRect(x, y, bw, bh),
      head = (x, y, dx, dy) => {
        g.beginPath();
        g.moveTo(x + dx * 10, y + dy * 10);
        g.lineTo(x - dy * 8, y + dx * 8);
        g.lineTo(x + dy * 8, y - dx * 8);
        g.fill();
      };
    g.fillStyle = RIM;
    bar(0, 0, w, h);
    g.fillStyle = BLUE;
    bar(3, 3, w - 6, h - 6);
    g.fillStyle = '#ffffff';
    // the junction: our way in from below, a branch to each road we may take. With no road ahead the names go up top.
    const arm = ways.n ? 55 : 72;
    bar(95, ways.n ? 52 : arm, 6, h - 4 - (ways.n ? 52 : arm));
    if (ways.n) head(98, 54, 0, -1);
    for (const [k, q] of [
      ['w', -1],
      ['e', 1],
    ])
      if (ways[k]) {
        bar(q < 0 ? 52 : 98, arm, 46, 6);
        head(98 + q * 46, arm + 3, q, 0);
      }
    if (ways.n) {
      big(g, ways.n[0], 98, 3, 32, w - 10);
      small(g, ways.n[1], 98, 36, w - 10);
    }
    for (const [k, x] of [
      ['w', 49],
      ['e', 147],
    ])
      if (ways[k]) {
        const y = ways.n ? 61 : 24;
        big(g, ways[k][0], x, y, ways.n ? 22 : 28, 92);
        small(g, ways[k][1], x, y + (ways.n ? 22 : 30), 90, '#d8e8ff');
      }
  });
}

/** Blue overhead direction boards before each junction */
function boards(layer, grid) {
  const made = {};
  for (const r of grid.ROADS)
    for (const { a, b, ja, jb } of between(grid, r, BOX))
      for (const [j, from, s, side] of [
        [jb, r.axis === 'z' ? 's' : 'w', b - 34, -1],
        [ja, r.axis === 'z' ? 'n' : 'e', a + 34, 1],
      ]) {
        if (!j || b - a < 90) continue;
        const [ux, uz] = ARMS[from],
          ways = { n: null, w: null, e: null };
        for (const [k, [dx, dz]] of Object.entries(ARMS))
          if (j.arms[k] && k !== from) ways[dx === -ux && dz === -uz ? 'n' : dx === uz && dz === -ux ? 'e' : 'w'] = bound(j, k, grid);
        const p = r.path.pos(s, side * 8.3, 0);
        if (Math.abs(p.x - VIA.x) < 8 && r.axis === 'x') continue;
        // local +x is the driver's right, +z faces the driver
        const m = layer.solid(p.x, p.z).at(new THREE.Matrix4().makeRotationY(Math.atan2(ux, uz)).setPosition(p.x, 0, p.z));
        m.set('#77767e', 0.05, 0.3).cyl(0, UP, 0, 0.16, 0.13, 7.6, 7);
        m.bar([0, 7.7, -0.12], [6.6, 7.7, -0.12], 0.14).bar([0, 6, -0.12], [2, 7.7, -0.12], 0.07);
        // a dark back and the face, rim and all
        m.set('#4a4c58', 0.08).box(4.1, 5.5, -0.02, 6.1, 3, 0.08, '');
        m.set('#77767e', 0.08).box(4.1, 6.2, -0.09, 5.9, 0.1, 0.07, '').box(4.1, 7.7, -0.09, 5.9, 0.1, 0.07, '');
        const key = JSON.stringify(ways),
          rect = (made[key] ||= face(layer.atlas, ways));
        m.set('#ffffff', 0.75, 0, 1).sign(rect, 4.1, 5.53, 0.05, 6.04, 2.94);
      }
}

/** Street-name plate hung under a signal arm: the name of the road being crossed */
const plate = atlas => {
  const made = {};
  return (m, j, k) => {
    const road = k === 'n' || k === 's' ? j.st : j.av,
      rect = (made[road.name] ||= atlas.draw(110, 30, (g, w, h) => {
        g.fillStyle = BLUE;
        g.fillRect(0, 0, w, h);
        big(g, road.jp, w / 2, 0, 16, w - 2);
        small(g, road.name, w / 2, 18, w - 2, '#d8e8ff');
      }));
    m.set(BLUE, 0.4).box(2.3, 5.45, 0, 2.5, 0.68, 0.08, 'bd'); // its back and edges; the face is the picture
    m.set('#ffffff', 0.8, 0, 1).sign(rect, 2.3, 5.45, 0.04, 2.5, 0.68);
  };
};

// ---------- kerbside things, local +z toward the road, +x along the kerb ----------
function bicycle(m, x, z, c) {
  const ring = cx => {
    const P = Array.from({ length: 9 }, (_, i) => [cx + Math.cos((i / 8) * 6.283) * 0.31, UP + 0.32 + Math.sin((i / 8) * 6.283) * 0.31, z]);
    m.set('#1c1a22', 0.04).tube(P, 0.028, 3);
  };
  ring(x - 0.52);
  ring(x + 0.52);
  const p = (a, b) => [x + a, UP + b, z];
  m.set(c, 0.14).tube([p(-0.52, 0.32), p(-0.1, 0.34), p(0.32, 0.8), p(-0.24, 0.78), p(-0.52, 0.32)], 0.025, 3);
  m.tube([p(-0.1, 0.34), p(-0.28, 0.95)], 0.025, 3).tube([p(0.52, 0.32), p(0.3, 1.02)], 0.025, 3);
  m.set('#15121a')
    .box(x - 0.29, UP + 0.93, z, 0.26, 0.06, 0.13)
    .box(x + 0.27, UP + 1.02, z, 0.07, 0.04, 0.46);
  m.set('#8a8690', 0.08).box(x + 0.52, UP + 0.74, z, 0.3, 0.22, 0.28);
}

/** Vending machine faces, drawn once */
function machines(atlas) {
  return [
    ['#c8342c', 'つめたい', '#4ad0ff'],
    ['#e8e4d8', 'あったか〜い', '#ff6a4a'],
    ['#2858a8', 'のみもの', '#fff0a0'],
  ].map(([body, label, ink], i) =>
    atlas.draw(72, 128, g => {
      g.fillStyle = body;
      g.fillRect(0, 0, 72, 128);
      g.fillStyle = '#f4fbff';
      g.fillRect(5, 6, 62, 70);
      const r = rng(i + 3),
        cans = ['#d83828', '#28a060', '#e8a020', '#3060c0', '#804828', '#f0f0f0', '#d86890'];
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 6; x++) {
          g.fillStyle = cans[(r() * cans.length) | 0];
          g.fillRect(8 + x * 10, 10 + y * 22, 6, 13);
          g.fillStyle = '#30343c';
          g.fillRect(8 + x * 10, 25 + y * 22, 6, 3);
        }
      g.fillStyle = '#10141c';
      g.fillRect(5, 79, 62, 17);
      Atlas.text(g, label, Math.round(36 - Atlas.measure(label, 10) / 2), 82, ink, 10);
      g.fillStyle = '#20242c';
      g.fillRect(14, 108, 44, 12);
      g.fillStyle = '#c8ccd4';
      g.fillRect(54, 99, 9, 6);
    }),
  );
}
function vending(m, faces, x, z, i) {
  m.set(['#8a2420', '#a8a498', '#1c3c70'][i], 0.08, 0.3).box(x, UP, z, 0.98, 1.86, 0.62);
  m.set('#ffffff', 1.15, 0, 1).sign(faces[i], x, UP + 0.08, z + 0.32, 0.92, 1.72);
}

/** A 1980s taxi, nose along local +x */
function taxi(m, g, c) {
  const side = (pts, z) => {
    const P = pts.map(([x, y]) => [x, y, z]);
    z > 0 ? m.quad(P[0], P[1], P[2], P[3]) : m.quad(P[1], P[0], P[3], P[2]);
  };
  m.set(c, 0.06, 0.6).box(0, 0.32, 0, 4.4, 0.52, 1.68);
  m.set('#e8e4da', 0.06, 0.5).box(0, 0.84, 0, 4.36, 0.06, 1.66);
  m.set('#5a7090', 0.22, 0.7);
  for (const sd of [-1, 1])
    side(
      [
        [-1.25, 0.9],
        [1.05, 0.9],
        [0.55, 1.4],
        [-0.85, 1.4],
      ],
      sd * 0.79,
    );
  m.quad([1.05, 0.9, 0.79], [1.05, 0.9, -0.79], [0.55, 1.4, -0.79], [0.55, 1.4, 0.79]);
  m.quad([-1.25, 0.9, -0.79], [-1.25, 0.9, 0.79], [-0.85, 1.4, 0.79], [-0.85, 1.4, -0.79]);
  m.set(c, 0.06, 0.6).box(-0.15, 1.38, 0, 1.45, 0.07, 1.6, '');
  for (const z of [-0.8, 0.8])
    m.bar([1.05, 0.9, z], [0.55, 1.4, z], 0.08).bar([-0.15, 0.9, z], [-0.15, 1.4, z], 0.08).bar([-1.25, 0.9, z], [-0.85, 1.4, z], 0.12);
  m.set('#ffe0a0', 2.6).box(-0.15, 1.45, 0, 0.3, 0.18, 0.56);
  m.set('#14121a');
  for (const x of [-1.4, 1.4])
    for (const z of [-0.74, 0.74])
      m.move(x, 0.31, z, 0, Math.PI / 2)
        .cyl(0, -0.1, 0, 0.31, 0.31, 0.2, 9)
        .pop();
  for (const q of [-0.58, 0.58]) {
    m.set('#fff0cc', 0.7).box(2.21, 0.56, q, 0.03, 0.14, 0.34, '');
    m.set('#ff2a1c', 1.8).box(-2.21, 0.6, q, 0.03, 0.14, 0.4, '');
  }
  g.set('#ff3020', 0.18, 0, 1).quad([-3.1, 0.18, 0.9], [-2.0, 0.18, 0.9], [-2.0, 0.18, -0.9], [-3.1, 0.18, -0.9]);
}

function furniture(layer, grid, say, faces) {
  const r = rng(4481),
    at = (road, s, side, lat) => {
      const M = road.path.faceRoad(s, side * lat),
        p = road.path.pos(s, side * lat),
        gone = atMouth(road.id, s, side, 3); // not across the drive of the parking garage
      return {
        M,
        p,
        gone,
        m: (gone ? new Mesher() : layer.solid(p.x, p.z)).at(M),
        g: (gone ? new Mesher() : layer.haze(p.x, p.z)).at(M),
        q: quarterAt(p.x, p.z),
      };
    };
  const clear = (road, p, pad) => !(road.axis === 'x' && Math.abs(p.x - VIA.x) < pad);
  for (const road of grid.ROADS)
    for (const { a, b } of between(grid, road, SET)) {
      const lo = road.gated ? Math.max(a, TUN + 4) : a,
        hi = road.gated ? Math.min(b, road.path.len - TUN - 4) : b,
        len = hi - lo;
      if (len < 8) continue;
      // street lamps, alternating sides
      const n = Math.max(1, Math.round(len / 30));
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        let s = lo + ((i + 0.5) * len) / n;
        if (atMouth(road.id, s, side, 3)) s = DOOR.s + 12.5; // beside the drive
        const { p, m, g, q } = at(road, s, side, 8.15);
        if (!clear(road, p, 9)) continue;
        const color = QUARTERS[q].lamp,
          c = lin(color);
        m.set('#4b4a5e', 0, 0.3).cyl(0, UP, 0, 0.14, 0.11, 0.9, 7).cyl(0, 0.9, 0, 0.08, 0.055, 5.7, 6, false);
        m.tube(
          [
            [0, 6.6, 0],
            [0, 7.05, 0.3],
            [0, 7.2, 0.9],
            [0, 7.28, 2.2],
          ],
          0.042,
          5,
        );
        m.set('#2c2b3a').box(0, 7.16, 2.2, 0.34, 0.16, 0.9, '');
        m.set(
          c.map(v => v * 0.8 + 0.2),
          7,
        ).quad([-0.14, 7.15, 1.8], [0.14, 7.15, 1.8], [0.14, 7.15, 2.6], [-0.14, 7.15, 2.6]);
        g.set(c, 0.13, 1).cyl(0, 0.05, 2.2, 3.3, 0.22, 7.05, 12, false);
        const l = road.path.pos(s, side * 5.95);
        layer.lamp(l.x, 7.1, l.z, { color, reach: 27, power: 2.5, down: 1 });
      }
      for (const side of [-1, 1]) {
        const bay = BAYS.find(q => q.road === road.id && q.side === side && q.from < hi && q.to > lo);
        // guard rails on the wide avenues, with a gap now and then
        if (road.axis === 'z' || road.gated) {
          for (let s = lo + 3; s + 6 < hi - 2; s += 6) {
            if (Math.floor((s - lo) / 6) % 7 === 5 || (bay && s + 6 > bay.from && s < bay.to) || shopFront(road.id, s + 3, side, 3))
              continue;
            const { p, m } = at(road, s + 3, side, 7.9);
            if (Math.abs(p.z - 5) < 5 && road.axis === 'z') continue;
            m.set(quarterAt(p.x, p.z) === 'ginza' ? '#c8b890' : '#d0d4d8', 0.1, 0.4);
            for (const x of [-2.6, 0, 2.6]) m.box(x, UP, 0, 0.08, 0.72, 0.08, 'dt');
            m.box(0, UP + 0.68, 0, 5.5, 0.08, 0.07, 'd').box(0, UP + 0.38, 0, 5.5, 0.05, 0.05, 'dlr');
          }
        }
        // clusters: vending machines, bicycles, a post box or a planter
        for (let s = lo + 8 + r() * 14; s < hi - 6; s += 26 + r() * 22) {
          const kind = r(),
            { p, m, g, q, gone } = at(road, s, side, 11.6);
          if (!clear(road, p, 7) || shopFront(road.id, s, side, 4)) continue;
          if (kind < 0.42) {
            const k = 1 + ((r() * 2.6) | 0);
            for (let i = 0; i < k; i++) vending(m, faces, i * 1.05, 0, (r() * 3) | 0);
            g.set('#cfe8ff', 0.22, 0, 1).quad(
              [-0.9, UP + 0.02, 2.2],
              [k + 0.1, UP + 0.02, 2.2],
              [k + 0.1, UP + 0.02, 0.2],
              [-0.9, UP + 0.02, 0.2],
            );
            if (r() < 0.6 && !gone) layer.lamp(p.x, 1.6, p.z, { color: '#d8ecff', reach: 7, power: 0.7 });
          } else if (kind < 0.8) {
            const at2 = at(road, s, side, 8.75);
            const k = 2 + ((r() * 3) | 0);
            for (let i = 0; i < k; i++)
              bicycle(at2.m, i * 1.35 - k * 0.6, r() * 0.14, ['#c84a3a', '#3a70b0', '#d8d0b0', '#3a8a60'][(r() * 4) | 0]);
          } else if (kind < 0.9) {
            m.set('#c02820', 0.14, 0.5)
              .box(0, UP + 0.45, 0.2, 0.5, 0.75, 0.45)
              .box(0, UP, 0.2, 0.14, 0.45, 0.14);
            m.set('#e05040', 0.14, 0.5).box(0, UP + 1.2, 0.2, 0.56, 0.1, 0.5);
          } else
            for (let i = 0; i < 3; i++) {
              m.set('#4a3c38').box(i * 0.9, UP, 0.2, 0.7, 0.42, 0.55);
              m.set('#2f6a40', 0.16).box(i * 0.9, UP + 0.42, 0.2, 0.62, 0.4 + r() * 0.3, 0.46);
            }
        }
      }
      // utility poles and their wires in the older quarters
      for (const side of road.axis === 'x' ? [-1] : [1]) {
        let last = null;
        for (let s = lo + 5; s < hi - 3; s += 27) {
          const { p, m, q } = at(road, s, side, 11.95);
          if (q === 'ginza' || !clear(road, p, 7) || shopFront(road.id, s, side, 1)) {
            last = null;
            continue;
          }
          m.set('#5a5058', 0.04).cyl(0, UP, 0, 0.17, 0.11, 10.4, 6);
          m.set('#3a3440').box(0, 9.9, 0, 0.1, 0.1, 1.3, '').box(0, 9.2, 0, 0.1, 0.1, 1, '');
          if (r() < 0.4) m.set('#8a8a90', 0.05).cyl(0, 8.1, 0.32, 0.26, 0.26, 0.8, 7);
          const top = [p.x, p.z];
          if (last) {
            const nx = road.axis === 'x' ? 0 : 1,
              nz = 1 - nx;
            m.at(new THREE.Matrix4()).set('#0c0a10');
            for (const [o, y] of [
              [-0.55, 9.96],
              [0.5, 9.96],
              [0, 9.26],
              [0, 7.9],
            ]) {
              const mid = [(last[0] + top[0]) / 2 + o * nx, y - 0.45, (last[1] + top[1]) / 2 + o * nz];
              m.tube([[last[0] + o * nx, y, last[1] + o * nz], mid, [top[0] + o * nx, y, top[1] + o * nz]], 0.016, 3);
            }
            const e = road.path.pos(s - 9, -side * 12.3);
            if (r() < 0.6)
              m.tube(
                [
                  [top[0], 9.3, top[1]],
                  [e.x, 8.2, e.z],
                ],
                0.014,
                3,
              );
          }
          last = top;
        }
      }
    }
  // junctions are brighter than the streets between: a mast on two opposite corners
  for (const j of grid.JUNCTIONS)
    for (const q of [-1, 1]) {
      const x = j.x + q * 11.2,
        z = j.z + q * 11.2,
        color = QUARTERS[j.quarter].lamp,
        c = lin(color),
        m = layer.solid(x, z).at(new THREE.Matrix4().makeRotationY(Math.atan2(-q, -q)).setPosition(x, 0, z));
      if (Math.abs(x - VIA.x) < 6) continue;
      m.set('#4b4a5e', 0, 0.3).cyl(0, UP, 0, 0.17, 0.11, 8.6, 7).bar([0, 8.6, 0], [0, 9, 2.6], 0.11);
      m.set('#2c2b3a').box(0, 8.9, 2.8, 0.7, 0.2, 0.7, '');
      m.set(
        c.map(v => v * 0.8 + 0.2),
        7,
      ).quad([-0.3, 8.89, 2.5], [0.3, 8.89, 2.5], [0.3, 8.89, 3.1], [-0.3, 8.89, 3.1]);
      layer.haze(x, z).at(m.M).set(c, 0.09, 1).cyl(0, 0.05, 2.8, 4.4, 0.35, 8.8, 14, false);
      layer.lamp(x - q * 3.4, 8.8, z - q * 3.4, { color, reach: 28, power: 2.6, down: 1 });
    }
  // taxi ranks
  for (const bay of BAYS) {
    const road = grid.road(bay.road);
    for (let s = bay.from + 4, i = 0; s < bay.to - 3; s += 6.4, i++) {
      const p = road.path.pos(s, bay.side * 8.8);
      const M = road.path.faceRoad(s, bay.side * 8.8); // local +x then runs the way that side's traffic goes
      taxi(layer.solid(p.x, p.z).at(M), layer.haze(p.x, p.z).at(M), ['#e8b020', '#287858', '#e8b020', '#b83828'][i % 4]);
    }
    const s = bay.to + 2.2,
      p = road.path.pos(s, bay.side * 9.2),
      m = layer.solid(p.x, p.z).at(road.path.frame(s, bay.side * 9.2, 0, road.axis === 'x' && bay.side < 0 ? 0 : Math.PI));
    m.set('#8a8890', 0.05).cyl(0, UP, 0, 0.06, 0.06, 2.6, 6);
    m.set('#1a5a48', 0.5).box(0, 2.5, 0, 1.5, 0.62, 0.1, '');
    for (const [z, ry] of [
      [0.06, 0],
      [-0.06, Math.PI],
    ]) {
      m.move(0, 0, z, ry);
      say(m, 'タクシーのりば', 0, 2.66, 0, 0.3, '#fff4d8', { emit: 1.4 });
      m.pop();
    }
  }
}

/** The standard tunnel at each end of the two gated roads, built into the layer's cells */
function tunnels(layer, grid, say) {
  const trash = new Mesher();
  for (const road of grid.ROADS.filter(r => r.gated)) {
    const path = road.path,
      cells = kind => ({
        at(s) {
          const p = path.pos(s);
          return layer[kind](p.x, p.z);
        },
      });
    buildTunnels({ path, chunks: cells('solid'), glows: cells('haze'), lights: layer.lights, median: { at: () => trash } });
    // above each mouth: the road's name and a billboard, so the long view ends on light
    for (const [s, yaw, end] of [
      [TUN, Math.PI, road.axis === 'z' ? 's' : 'w'],
      [path.len - TUN, 0, road.axis === 'z' ? 'n' : 'e'],
    ]) {
      const p = path.pos(s),
        m = layer.solid(p.x, p.z).at(path.frame(s, 0, 0, yaw)),
        g = layer.haze(p.x, p.z).at(path.frame(s, 0, 0, yaw)),
        [jp, en] = GATE[end];
      m.set('#1d6a48', 0.5).box(0, 7.3, 0.95, 8.4, 1.6, 0.12, '');
      say(m, jp, -1.6, 7.65, 1.04, 0.95, '#ffffff', { emit: 1 });
      say(m, en, 2, 7.75, 1.04, 0.6, '#ffffff', { emit: 0.8, size: 12 });
      const ad =
        end === 'n' || end === 'w'
          ? ['星屑サイダー', 'STARDUST CIDER', '#ff4a8a', '#1a0a24']
          : ['夜間飛行', 'NIGHT FLIGHT WHISKY', '#ffc050', '#0a1430'];
      m.set('#2a2834');
      for (const x of [-8, 0, 8]) m.box(x, 10.2, -1.2, 0.3, 3.4, 0.3);
      m.set(ad[2], 1.6).box(0, 13.4, -1.2, 20.6, 6.4, 0.3, '');
      m.set(ad[3], 0.55).quad([-10, 13.7, -1.03], [10, 13.7, -1.03], [10, 19.5, -1.03], [-10, 19.5, -1.03]);
      say(m, ad[0], 0, 15.9, -0.98, 2.9, ad[2], { emit: 2.4 });
      say(m, ad[1], 0, 14.3, -0.98, 1.1, '#fff0d8', { emit: 1.6, size: 12 });
      g.set(ad[2], 0.12, 0, 1).quad([-16, 8, -0.6], [16, 8, -0.6], [16, 25, -0.6], [-16, 25, -0.6]);
    }
  }
}

/** Towers, rooftop signs and a red lattice mast beyond the outer plots: cheap, and lit enough to close every view */
function skyline(layer, grid, say) {
  const r = rng(9120),
    X0 = XS[0] - SET - 46,
    X1 = XS[3] + SET + 46,
    Z0 = ZS[0] - SET - 46,
    Z1 = ZS[3] + SET + 46,
    road = [];
  for (const q of grid.ROADS.filter(q => q.gated)) for (let s = 0; s <= q.path.len; s += 15) road.push(q.path.pos(s));
  const free = (x, z, pad) => road.every(p => Math.hypot(p.x - x, p.z - z) > pad) && Math.abs(x - VIA.x) > 18;
  const sides = [new Mesher(), new Mesher(), new Mesher(), new Mesher()],
    ADS = [
      ['月見ビール', '#ffd060'],
      ['あおば銀行', '#60e0c0'],
      ['ミナト電器', '#60c8ff'],
      ['ホテル汐風', '#ff6aa0'],
      ['パール化粧品', '#ffd8f0'],
      ['富士見生命', '#ff7048'],
    ],
    WALL = ['#2c2a44', '#34283e', '#252e46', '#3a3040'];
  for (let x = X0 - 280; x < X1 + 280; x += 46)
    for (let z = Z0 - 280; z < Z1 + 280; z += 46) {
      if (x > X0 - 30 && x < X1 + 30 && z > Z0 - 30 && z < Z1 + 30) continue;
      if (r() < 0.22) continue;
      const bx = x + (r() - 0.5) * 16,
        bz = z + (r() - 0.5) * 16,
        w = 16 + r() * 18,
        d = 16 + r() * 18;
      if (!free(bx, bz, 50 + Math.max(w, d) * 0.72)) continue; // clear of the gate plots
      const out = Math.max(X0 - bx, bx - X1, Z0 - bz, bz - Z1),
        h = 16 + r() * r() * 46 + out * 0.2 * r(),
        side = bx < X0 ? 0 : bx > X1 ? 1 : bz < Z0 ? 2 : 3,
        m = sides[side].at(new THREE.Matrix4());
      m.building(bx, 0, bz, w, h, d, {
        wall: WALL[(r() * 4) | 0],
        style: (r() * 4) | 0,
        seed: r(),
        bright: 0.7 + r() * 0.6,
        cw: 3.4,
        fh: 3.6,
      });
      if (h > 48) m.set('#ff2a20', 3, 0, 4, r()).box(bx, h + 0.7, bz, 0.7, 0.7, 0.7);
      const roll = r();
      if (roll < 0.22) {
        // a sign on the roof, turned to the city
        const [s, c] = ADS[(r() * ADS.length) | 0],
          yaw = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side];
        m.move(bx, h + 1.2, bz, yaw);
        m.set('#12101c', 0.2).box(0, 0, 0, w, 5.4, 0.4, '');
        say(m, s, 0, 0.8, 0.24, Math.min(3.8, (w - 1) / s.length), c, { emit: 2.6 });
        m.pop();
      } else if (roll < 0.5) {
        const c = ['#ff4a7a', '#40d8ff', '#ffb040', '#b070ff'][(r() * 4) | 0];
        m.set(c, 2.2).box(bx, h - 1.4, bz, w + 0.3, 0.5, d + 0.3, 'td');
      }
    }
  // the mast, away to the south
  const m = sides[3].at(new THREE.Matrix4().makeTranslation(-190, 0, Z1 + 330)),
    half = y => 34 * (1 - y / 190) ** 2 + 2.5;
  for (let y = 0; y < 170; y += 17) {
    const a = half(y),
      b = half(y + 17);
    m.set(y > 80 && y < 120 ? '#f4ead8' : '#ff5424', 2);
    for (const [i, k] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      m.bar([i * a, y, k * a], [i * b, y + 17, k * b], 1.1);
    m.bar([-a, y, -a], [b, y + 17, -b], 0.6).bar([a, y, -a], [-b, y + 17, -b], 0.6);
    m.bar([-a, y, -a], [a, y, -a], 0.7);
  }
  m.set('#ffd8a0', 2.6).box(0, 76, 0, 24, 5, 24, '').box(0, 138, 0, 10, 3, 10, '');
  m.set('#ff3020', 2.5).bar([0, 170, 0], [0, 215, 0], 0.9);
  for (const s of sides) if (!s.empty) layer.group.add(s.mesh(layer.mat));
  const ground = new Mesher().set('#17141f'),
    Y = -0.35,
    [x0, x1, z0, z1] = [-460, 440, -500, 20], // where there are hills it follows them, a little lower than the floors of the blocks
    n = 45,
    k = 26,
    under = (i, j) => {
      const x = x0 + ((x1 - x0) * i) / n,
        z = z0 + ((z1 - z0) * j) / k,
        h = hill(x, z);
      return [x, Math.abs(h) < 0.02 ? Y : h + 2 * Y, z];
    };
  for (const [a, b, c, d] of [
    [-900, 900, z1, 900],
    [-900, 900, -900, z0],
    [-900, x0, z0, z1],
    [x1, 900, z0, z1],
  ])
    ground.quad([a, Y, d], [b, Y, d], [b, Y, c], [a, Y, c]);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const p = [under(i, j + 1), under(i + 1, j + 1), under(i + 1, j), under(i, j)];
      ground.tri(p[0], p[1], p[2]).tri(p[0], p[2], p[3]);
    }
  layer.group.add(ground.mesh(layer.mat));
}

export function buildStreets(layer, grid) {
  const say = words(layer.atlas),
    faces = machines(layer.atlas),
    mat = groundMaterial();
  buildGround(grid, layer.group, mat);
  const signals = buildSignals(layer, grid, plate(layer.atlas));
  boards(layer, grid);
  furniture(layer, grid, say, faces);
  tunnels(layer, grid, say);
  const train = buildViaduct(layer, say);
  skyline(layer, grid, say);
  return {
    roads: [mat],
    update(dt, t, info) {
      signals(t);
      train(t, info);
    },
  };
}
