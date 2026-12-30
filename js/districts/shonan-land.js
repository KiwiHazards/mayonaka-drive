// The Shonan coast (di 11): the shore, the island, the sea, the sky and what grows there. The coast is laid in strips along the
// road (js/shonan.js), as exact at its edge as the road itself: kerb, promenade, sea wall and beach on the left, the railway's
// bed, a wall and the hills on the right. The island is one function of the place in the world.
// Everything is written into arrays that are kept and used again, so that building it leaves little for the browser to clear away.
import { THREE, U, GLSL, clamp, rng } from '../kit.js';
import { TUN } from '../road.js';
import { path, half, HALF, SEA, PLACE, OPEN, TRACK, BESIDE } from '../shonan.js';
import { SEASIDE } from '../skyline.js';
import { noise } from './far.js';
import { plantGeometry } from './passland.js';

const { PI, sin, cos, abs, min, max, hypot, floor, ceil, sqrt, atan2 } = Math,
  L = path.len,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t,
  /** 1 between a and b, 0 beyond, with soft ends k metres long */
  span = (a, b, k, x) => step(a - k, a, x) * (1 - step(b, b + k, x));

// ---------------------------------------------------------------- arrays that stay
const MOST = 26000,
  VP = new Float32Array(MOST * 3),
  VN = new Float32Array(MOST * 3),
  VU = new Float32Array(MOST * 2),
  VM = new Float32Array(MOST * 4),
  IX = new Uint16Array(MOST * 6);
let nv = 0,
  ni = 0;
const begin = () => (nv = ni = 0);
function vert(x, y, z, a, b, c, u, v, k, p, q, r) {
  const i = nv * 3;
  VP[i] = x;
  VP[i + 1] = y;
  VP[i + 2] = z;
  VN[i] = a;
  VN[i + 1] = b;
  VN[i + 2] = c;
  VU[nv * 2] = u;
  VU[nv * 2 + 1] = v;
  VM[nv * 4] = k;
  VM[nv * 4 + 1] = p;
  VM[nv * 4 + 2] = q;
  VM[nv * 4 + 3] = r;
  return nv++;
}
function tri(a, b, c) {
  IX[ni++] = a;
  IX[ni++] = b;
  IX[ni++] = c;
}
function sheet(mat) {
  const g = new THREE.BufferGeometry(),
    F = (a, n) => new THREE.BufferAttribute(a.slice(0, nv * n), n);
  g.setAttribute('position', F(VP, 3));
  g.setAttribute('normal', F(VN, 3));
  g.setAttribute('uv', F(VU, 2));
  g.setAttribute('more', F(VM, 4));
  g.setIndex(new THREE.BufferAttribute(IX.slice(0, ni), 1));
  g.computeBoundingSphere();
  return new THREE.Mesh(g, mat);
}

// ---------------------------------------------------------------- the line of the shore
export const TURN = 5687; // where the road leaves the shore for the bridge: the shore goes straight on
const HEAD = 330, // where it comes to the shore out of the hill
  P = { x: 0, y: 0, z: 0, a: 0 };
const ends = [path.at(HEAD), path.at(TURN)].map(p => ({ ...p }));
/** The shore at q metres: as the road, and straight on past both its ends. Into P */
function shore(q) {
  const e = q < HEAD ? ends[0] : q > TURN ? ends[1] : null;
  if (!e) {
    const p = path.at(q);
    P.x = p.x;
    P.y = p.y;
    P.z = p.z;
    P.a = p.a;
    return P;
  }
  const d = q - (q < HEAD ? HEAD : TURN);
  P.x = e.x + sin(e.a) * d;
  P.z = e.z - cos(e.a) * d;
  P.y = 0;
  P.a = e.a;
  return P;
}
/** How far to that side the strips may reach before they cross in a bend */
function reach(q, side) {
  const d = 110,
    a0 = path.at(clamp(q - d, HEAD, TURN)).a,
    a1 = path.at(clamp(q + d, HEAD, TURN)).a,
    k = ((a1 - a0) / (2 * d)) * side;
  return k > 0.0008 ? 0.8 / max(k, abs(path.curve(clamp(q, HEAD, TURN))) * 0.98) : 1e9;
}
export const edge = (q, side) => (q < TUN + 60 || q > TURN - 1 ? HALF : half(q, side));

// what the shore is like, 0 to 1
export const rocks = q => max(1 - step(332, 372, q), span(1410, 2010, 46, q));
export const quay = q => span(PLACE.harbour[0], PLACE.harbour[1], 5, q);
export const town = q => step(4760, 5060, q);
/** Is the railway beside the road here? */
const railed = q => q > 505 && !(q > 1452 && q < 1922);
/** Metres from the sea wall to the water */
export const beach = q => mix(24 + 12 * noise(q / 260, 5) + 7 * noise(q / 60, 9), 21, rocks(q)) + 16 * town(q);
/** The rock at the mouth of the first tunnel, which stands out into the sea */
const nose = (q, d) => (q < 372 ? (1 - step(296, 366, q)) * (6 - d * 0.13) : -99);
// the side road to the mountain (js/skyline.js) cuts through the first houses and into a wooded knoll
const WAY = PLACE.mountain,
  AWAY = 96, // metres along the shore to either side in which the land is laid finer for it
  MOUTH = 13.2; // and in which the shore road's own kerb is left out
const beside = [0, 0, 0]; // [metres out, off its edge, its height]
function way(x, z) {
  const [d, l] = SEASIDE.across(x, z),
    q = clamp(d, 0, SEASIDE.out + 14);
  beside[0] = d;
  beside[1] = abs(l) - SEASIDE.reach(max(16, q), l < 0 ? -1 : 1);
  beside[2] = SEASIDE.path.y(SEASIDE.s(q));
  return beside;
}
/** The land with the cutting of the side road in it; `beside` then tells where that road is */
function cutting(q, lat, h) {
  if (abs(q - WAY) > AWAY || lat < 5 || lat > 330) return ((beside[1] = 1e3), h);
  const p = path.at(q),
    [d, out, y] = way(p.x + cos(p.a) * lat, p.z + sin(p.a) * lat);
  if (d < SEASIDE.out) return lat < 15 ? h : min(h, y - 0.06 + max(0, out) * 0.05 + max(0, out - 3) * 0.72);
  h = min(h, y + 11.8 + max(0, d - SEASIDE.out - 4) * 0.7 + max(0, out - 19) * 0.72); // a slope over its mouth, no steeper than the cutting
  return max(h, y + 9.7 + min(8, (d - SEASIDE.out) * 0.3) - max(0, out - 8) * 0.3);
}
/** How far the railway lies lower than elsewhere, so that its rails are level with the road that crosses them */
export const sink = q => 0.36 * (1 - step(16, 60, abs(q - WAY)));
/** Is this ground the side road's, k metres more on both sides? */
export const cleared = (q, lat, k = 6) => {
  if (abs(q - WAY) > AWAY || lat < 0 || lat > SEASIDE.out + 40) return false;
  cutting(q, max(5, lat), 0);
  return beside[0] < SEASIDE.out + 12 ? beside[1] < k : beside[1] < 12;
};
/** Height of the land beside the side road, at a place in the world */
export function besideWay(x, z) {
  let q = WAY - SEASIDE.side * SEASIDE.local(x, z)[1],
    lat = 0;
  for (let i = 0; i < 3; i++) {
    const p = path.at(q),
      dx = x - p.x,
      dz = z - p.z;
    q += dx * sin(p.a) - dz * cos(p.a);
    lat = dx * cos(p.a) + dz * sin(p.a);
  }
  return cutting(q, lat, hill(q, lat, 0));
}
/** How high the hill stands lat metres to the right of the road */
export function hill(q, lat, y) {
  const t = town(q),
    c = span(1460, 1910, 60, q),
    n = noise(q / 170, 3),
    m = noise(q / 47, 8),
    up = max(0, lat - 15),
    rise = 270 * (1 - Math.exp(-up / 270)),
    back = 1 - step(560, 850, lat); // the far side of the ridge
  const land =
      1 +
      rise * (0.13 + 0.2 * n) +
      24 * step(90, 330, lat) * (0.4 + n) +
      46 * step(260, 800, lat) * (0.45 + 0.8 * noise(q / 430, 17)) +
      (m - 0.5) * min(6, up * 0.1),
    flat = 0.7 + 5 * step(60, 260, lat) + 40 * step(330, 800, lat) * (0.4 + 0.8 * noise(q / 430, 17)),
    cape = max(0, lat - 5) * 0.62 + 7 * step(9, 34, lat) + (m - 0.5) * 5;
  const first = 1 - step(500, 506, q),
    knoll = lat > 55 && abs(q - WAY) < 230 ? 14 * Math.exp(-(((q - WAY) / 82) ** 2)) * step(58, 128, lat) * (1 - step(330, 520, lat)) : 0;
  let h = mix(mix(land, flat, t), y + min(cape, 30 + up * 0.08), max(c, 0)) + knoll;
  if (first) h = max(h, 2.4 * max(0, lat - 5.4) * (lat < 11 ? 1 : 0) + (lat >= 11 ? 13.4 + up * 0.14 : 0));
  // past the turn to the bridge the hills run out into the sea
  if (q > TURN + 260) h = mix(h, SEA - 4, step(TURN + 330, TURN + 860, q + 0.25 * lat));
  return back < 1 ? mix(-3, h, back) : h;
}

// ---------------------------------------------------------------- the cross-sections
// Runs of points that belong together: [metres, height, what it is, how much rock, how much concrete]. A new run has an edge of its own
const row = [],
  spare = [];
let used = 0;
const pt = (d, y, k, a = 0, b = 0, tall = 0) => {
  const p = (spare[used] ||= [0, 0, 0, 0, 0, 0, 0]);
  used++;
  p[0] = d;
  p[1] = y;
  p[2] = k;
  p[3] = a;
  p[4] = b;
  p[5] = tall;
  p[6] = 0;
  row.push(p);
};
const CUT = [0, 0, 0, 0, 0, 0, -1]; // a new run begins
const GRASS = 0,
  CONC = 2,
  SAND = 3,
  PAVE = 4,
  STONES = 5;
function seaward(q, y) {
  const e = edge(q, -1),
    r = rocks(q),
    h = quay(q),
    B = beach(q),
    plaza = span(TURN - 6, TURN + 128, 8, q), // the road to the bridge crosses the promenade here
    f = q < 300 ? 0 : 1,
    top = mix(0.13, -0.09, plaza),
    foot = mix(mix(SEA + 3, y - 2.2, r), -1.2, h),
    lip = d => max(-99, nose(q, d));
  row.length = used = 0;
  if (!f) {
    // over the first tunnel: the hill runs out into the sea
    for (const [d, v] of [
      [0, 12.5],
      [14, 11.5],
      [24, 8.4],
      [34, 3],
      [44, -1.4],
      [60, SEA - 1],
      [70, SEA - 3],
    ])
      pt(d, v + (d > 14 ? 2 * (noise(q / 11, d) - 0.5) : 0), GRASS, d > 18 ? 1 : 0);
    return;
  }
  pt(e + 0.02, y - 0.35, CONC);
  pt(e + 0.02, y + top + 0.03, CONC);
  row.push(CUT);
  pt(e + 0.02, y + top + 0.03, CONC);
  pt(e + 0.3, y + top + 0.03, CONC);
  row.push(CUT);
  pt(e + 0.3, y + top, PAVE, 0, 0, 0.3);
  pt(e + 3.2, y + top, PAVE, 0, 0, 3.2);
  row.push(CUT);
  pt(e + 3.2, y + top + 0.12, CONC);
  pt(e + 3.6, y + top + 0.12, CONC);
  row.push(CUT);
  const w = e + 3.6,
    rough = (d, k) => r * (noise(q / 7 + d, d * 3) - 0.35) * k;
  pt(w, y + top + 0.12, CONC, r, 0, y + top - foot);
  pt(w + 0.35 + r, max(foot, lip(4)), CONC, r, 0, y + top - foot);
  row.push(CUT);
  const at = (d, v, k = 1) => pt(w + d, max(mix(v, -1.2, h), lip(d)) + rough(d, 2.2 * k), SAND, r, h);
  at(0.35 + r, foot, 0);
  at(3, mix(SEA + 2.8, mix(y - 3.4, SEA + 2, 0.4), r));
  at(8, mix(SEA + 2.35, SEA + 1.7, r));
  at(B * 0.45, mix(SEA + 1.35, SEA + 1.1, r));
  at(B * 0.75, mix(SEA + 0.62, SEA + 0.6, r));
  at(B, SEA + 0.02);
  if (h > 0.5) {
    pt(w + B + 0.1, SEA - 2, CONC, 0, 1, 3.4);
    pt(w + B + 0.2, SEA - 3, CONC, 0, 1, 3.4);
  } else {
    pt(w + B + 14, SEA - 0.9, SAND, r, 0);
    pt(w + B + 26, SEA - 3, SAND, r, 0);
  }
}
const FARTHER = [15.4, 20, 27, 37, 52, 74, 104, 146, 205, 290, 420, 600, 860],
  FINER = [15.4, 20, 27, 37, 52, 63, 74, 84, 94, 104, 113, 119, 123.2, 123.9, 125, 134, 146, 160, 180, 205, 240, 290, 420, 600, 860];
/** What the land is between two metres of the coarse list, as its flat triangles have it */
function flat(q, d, y) {
  let i = 1;
  while (FARTHER[i] < d) i++;
  const [a, b] = [FARTHER[i - 1], FARTHER[i]];
  return mix(hill(q, a, y), hill(q, b, y), (d - a) / (b - a));
}
function landward(q, y) {
  const e = edge(q, 1),
    on = railed(q),
    cape = q > 1430 && q < 1945,
    r = max(span(1452, 1922, 1, q), 1 - step(500, 506, q)) * 0.9,
    fine = abs(q - WAY) < AWAY,
    open = abs(q - WAY) < MOUTH,
    low = on ? sink(q) : 0,
    hy = lat => hill(q, lat, y),
    wall = on
      ? fine
        ? mix(cutting(q, 15.4, hill(q, 15.4, y)), max(0.5, hill(q, 15.4, y)), step(9, 15, abs(q - WAY) - 4.8))
        : max(0.5, hill(q, 15.4, y))
      : 0;
  row.length = used = 0;
  if (q < 300) {
    for (const d of [0, 7, 15, ...FARTHER.slice(1)]) pt(d, max(12.4, hill(q, d + 6, 0)), GRASS, 0);
    pt(861, -3, GRASS);
    return;
  }
  if (q > TURN + 1) {
    // where the road has gone to the bridge: a square with palms, level with it
    pt(-HALF - 0.05, -0.09, PAVE, 0, 0, 0);
    pt(8.6, -0.06, PAVE, 0, 0, 13);
  } else if (open) {
    // the mouth of the side road: its asphalt and its kerbs lie over this (js/districts/skyline.js)
    for (const d of [0.02, 0.03]) pt(e + d, -0.35, CONC);
    row.push(CUT);
    for (const d of [0.02, 0.28]) pt(e + d, -0.35, CONC);
    row.push(CUT);
    for (const d of [e + 0.28, 7.2, 8.6]) pt(d, d > 8 ? -low : -0.24, GRASS);
  } else {
    pt(e + 0.02, y - 0.35, CONC);
    pt(e + 0.02, y + 0.13, CONC);
    row.push(CUT);
    pt(e + 0.02, y + 0.13, CONC);
    pt(e + 0.28, y + 0.13, CONC);
    row.push(CUT);
    const m = max(e + 0.4, 6.9);
    pt(e + 0.28, y + 0.1, GRASS, 0, 0);
    pt(m, on ? y + 0.05 : hy(m), GRASS, 0, 0);
    pt(max(m + 0.1, 8.6), on ? -low : hy(8.6), GRASS, r, r > 0.5 ? 1 : 0);
  }
  row.push(CUT);
  const bed = [
    [8.6, 0],
    [9.2, 0.2],
    [12, 0.2],
    [12.6, 0],
  ];
  for (const [d, v] of bed) pt(d, on ? v - low : hy(d), on ? STONES : GRASS, r, r > 0.5 ? 1 : 0);
  row.push(CUT);
  const foot = open ? -0.2 : 0.04;
  pt(12.6, on ? -low : hy(12.6), GRASS, r, r > 0.5 ? 1 : 0);
  pt(15, on ? foot : hy(15), GRASS, r, r > 0.5 ? 1 : 0);
  row.push(CUT);
  pt(15, on ? foot : hy(15), CONC, cape || !on ? 1 : 0, 0, wall);
  pt(15.1, on ? wall : hy(15.1), CONC, cape || !on ? 1 : 0, 0, wall);
  row.push(CUT);
  pt(15.1, on ? wall : hy(15.1), GRASS, r);
  const far = reach(q, 1);
  let last = 0;
  const soft = step(AWAY - 2, AWAY - 26, abs(q - WAY));
  for (const d of fine ? FINER : FARTHER) {
    const k = min(d, max(16, far) + d * 0.01);
    if (k <= last) continue;
    last = k;
    if (!fine) {
      pt(k, hy(k), GRASS, d < 30 ? r * 0.8 : 0);
      continue;
    }
    // (the last strip before the tunnel hangs level with the land above it: the front wall stands under it)
    const h = cutting(q, k === 123.9 ? 125 : k, soft < 1 && !FARTHER.includes(d) ? mix(flat(q, k, y), hy(k), soft) : hy(k)),
      [m, out] = beside;
    // its own banks lie over this, and the front of the tunnel is open
    pt(k, m < SEASIDE.out ? h - 1.3 * (1 - step(9, 10.4, out)) : h, GRASS);
    row[row.length - 1][6] = d === 123.2 && out < 2.4 ? 1 : 0;
  }
  // and down to the water behind, wherever it ends; but not where the tunnel to the mountain comes out under it
  pt(last + 1, q > WAY - 330 && q < WAY + 100 ? hy(last) : -3, GRASS);
  while (row.length < (fine ? 52 : 40)) {
    // (always the same number of points, so that rows can be joined)
    const p = row[row.length - 1];
    pt(p[0] + 0.01, p[1], GRASS);
  }
}
/** The shore from a to b on one side, 8 m to a row, finer in the bends of the cape */
export function* coast(add, a, b, side) {
  const cut = side < 0 ? seaward : landward,
    marks = [
      300,
      505,
      1452,
      1922,
      PLACE.harbour[0] - 5,
      PLACE.harbour[0],
      PLACE.harbour[1],
      PLACE.harbour[1] + 5,
      TURN + 1,
      WAY - AWAY,
      WAY - MOUTH,
      WAY + MOUTH,
      WAY + AWAY,
    ],
    slit = m => (abs(m - WAY) === AWAY ? 0.002 : 0.05),
    holes = [new Uint8Array(64), new Uint8Array(64)],
    was = new Int32Array(64),
    now = new Int32Array(64);
  for (let s0 = a; s0 < b; s0 += 240) {
    const s1 = min(b, s0 + 240);
    begin();
    let before = -1,
      s = s0;
    for (;;) {
      shore(s);
      const { x, z } = P,
        y = P.y,
        rx = cos(P.a) * side,
        rz = sin(P.a) * side;
      cut(s, y);
      const n = row.length;
      for (let i = 0; i < n; i++) {
        const p = row[i];
        if (p === CUT) {
          now[i] = -1;
          continue;
        }
        const l = i && row[i - 1] !== CUT ? row[i - 1] : p,
          r = i + 1 < n && row[i + 1] !== CUT ? row[i + 1] : p,
          dx = r[0] - l[0],
          dy = r[1] - l[1],
          k = hypot(dx, dy) || 1;
        holes[1][i] = p[6];
        if (side > 0 && p[0] > 15 && abs(s - WAY) < AWAY) {
          // in the cutting the ground also falls along the shore
          const f = (a, b) => cutting(a, b, hill(a, b, 0)),
            u = (f(s, p[0] - 0.8) - f(s, p[0] + 0.8)) / 1.6,
            v = (f(s - 0.8, p[0]) - f(s + 0.8, p[0])) / 1.6,
            w = hypot(u, 1, v);
          now[i] = vert(
            x + rx * p[0],
            p[1],
            z + rz * p[0],
            (u * rx + v * sin(P.a)) / w,
            1 / w,
            (u * rz - v * cos(P.a)) / w,
            s,
            p[1],
            p[2],
            p[3],
            p[4],
            p[5],
          );
          continue;
        }
        now[i] = vert(x + rx * p[0], p[1], z + rz * p[0], (-dy / k) * rx, dx / k, (-dy / k) * rz, s, p[1], p[2], p[3], p[4], p[5]);
      }
      if (n === before)
        for (let i = 0; i + 1 < n; i++) {
          const p = was[i],
            q = was[i + 1],
            t = now[i + 1],
            u = now[i];
          if (p < 0 || q < 0 || t < 0 || u < 0 || (holes[0][i] && holes[1][i])) continue;
          side > 0 ? (tri(p, q, t), tri(p, t, u)) : (tri(p, t, q), tri(p, u, t));
        }
      was.set(now);
      holes[0].set(holes[1]);
      before = n;
      if (s >= s1) break;
      // the next row; two rows right behind one another where the shore changes at a stroke
      const near = side > 0 ? abs(s + 1 - WAY) : 1e9;
      let to = min(s1, s + (near < 27 ? 1.4 : near < 60 ? 3 : s > 1400 && s < 2020 ? 5 : 8));
      for (const m of marks) if (s < m - slit(m) * 1.2 && to > m - slit(m)) to = m - slit(m);
      for (const m of marks) if (abs(s - (m - slit(m))) < 1e-6) to = m + slit(m);
      s = to;
    }
    add(sheet(landMaterial()), (s0 + s1) / 2);
    yield;
  }
}
/** Height of the ground beside the shore road at q, lat metres right of it (what stands there asks) */
export function groundAt(q, lat) {
  shore(q);
  (lat < 0 ? seaward : landward)(q, P.y);
  const d = abs(lat);
  let y = row[0][1];
  for (let i = 0; i + 1 < row.length; i++) {
    const p = row[i],
      n = row[i + 1];
    if (p === CUT || n === CUT) continue;
    if (d >= p[0]) y = mix(p[1], n[1], clamp((d - p[0]) / max(1e-6, n[0] - p[0]), 0, 1));
  }
  return y;
}
/** A frame on that ground, its +z looking at the road */
export function stand(q, lat, turn = 0, up = 0, y = groundAt(q, lat)) {
  shore(q);
  return new THREE.Matrix4()
    .makeRotationY(-P.a + (lat > 0 ? -PI / 2 : PI / 2) + turn)
    .setPosition(P.x + cos(P.a) * lat, y + up, P.z + sin(P.a) * lat);
}
export const shoreAt = q => ({ ...shore(q) });

// ---------------------------------------------------------------- the island
export const ISLAND = [PLACE.bridge[1], L - TUN];
const loop = [],
  tubeLine = [];
for (let s = ISLAND[0]; s <= ISLAND[1]; s += 8) {
  const p = path.at(s);
  loop.push([p.x, p.z, p.y, s, cos(p.a), sin(p.a)]);
}
for (let s = L - TUN; s < L; s += 10) {
  const p = path.at(s);
  tubeLine.push([p.x, p.z]);
}
export const C = (() => {
  // the middle of the loop, and the top of the hill
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const p of loop) ((x0 = min(x0, p[0])), (x1 = max(x1, p[0])), (z0 = min(z0, p[1])), (z1 = max(z1, p[1])));
  return [(x0 + x1) / 2, (z0 + z1) / 2];
})();
const TURNS = 128,
  ring = new Float32Array(TURNS), // how far out the road runs, by the direction from the middle
  rim = new Float32Array(TURNS); // and the water's edge
{
  const way = (x, z) => ((atan2(z - C[1], x - C[0]) / (2 * PI)) * TURNS + TURNS) % TURNS;
  for (const p of loop) {
    const i = floor(way(p[0], p[1]));
    ring[i] = max(ring[i], hypot(p[0] - C[0], p[1] - C[1]));
  }
  for (let i = 0; i < TURNS; i++)
    if (!ring[i]) {
      let a = 1,
        b = 1;
      while (!ring[(i - a + TURNS) % TURNS] || a > i + TURNS) a++;
      while (!ring[(i + b) % TURNS]) b++;
      ring[i] = -mix(abs(ring[(i - a + TURNS) % TURNS]), abs(ring[(i + b) % TURNS]), a / (a + b));
    }
  const g = loop[0],
    door = way(g[0], g[1]),
    rg = hypot(g[0] - C[0], g[1] - C[1]);
  for (let i = 0; i < TURNS; i++) {
    ring[i] = abs(ring[i]);
    const off = abs(((i - door + TURNS * 1.5) % TURNS) - TURNS / 2),
      a = (i / TURNS) * 2 * PI,
      n = noise(8 + 3 * cos(a), 4) + noise(8 + 3 * sin(a), 6) + 0.5 * noise(20 + 9 * cos(a), 7) - 1;
    rim[i] = mix(ring[i] + 72 + 34 * n, rg + 8, 1 - step(5, 14, off));
  }
}
const around = (list, x, z) => {
  const t = ((atan2(z - C[1], x - C[0]) / (2 * PI)) * TURNS + TURNS * 2) % TURNS,
    i = floor(t);
  return mix(list[i % TURNS], list[(i + 1) % TURNS], t - i);
};
const TOP = 74;
export const near = { d: 0, s: 0, y: 0, cut: 0 };
const view = (p => [p.x, p.z, p.y])(path.at(PLACE.light));
/** Height of the island at a place in the world; `near` then tells how far the road is, and which place on it */
export function island(x, z) {
  let sum = 0,
    ys = 0,
    d2 = 1e12;
  for (const p of loop) {
    const q = (x - p[0]) ** 2 + (z - p[1]) ** 2,
      k = 1 / (q + 60) ** 2;
    sum += k;
    ys += k * p[2];
    if (q < d2) ((d2 = q), (near.s = p[3]));
  }
  const y = ys / sum,
    d = sqrt(d2),
    r = hypot(x - C[0], z - C[1]),
    R = around(ring, x, z),
    out = around(rim, x, z);
  near.d = d;
  near.y = y;
  let h;
  near.cut = 1e3;
  const n = noise(x / 37, z / 37) - 0.5,
    f = noise(x / 13, z / 13) - 0.5;
  if (r > R) {
    const t = clamp((r - R) / max(8, out - R), 0, 1.4);
    // a shelf, then a cliff into the sea
    h = mix(y, max(y * 0.55, 3.5), step(0, 0.7, t)) + (n * 7 + f * 2) * step(8, 30, d);
    h = mix(h, SEA - 3, step(0.72, 1.08, t));
    if (t < 1.02) h = max(h, SEA - 1);
  } else {
    h = mix(y + max(0, d - 7) * 0.6, TOP - 26 * step(0, 190, r), step(8, 175, d)) + (n * 12 + f * 3) * step(10, 40, d);
    h = min(h, TOP + 1);
    {
      // a cut in the wood opposite the lookout, so that one sees the lighthouse from its foot up
      const ax = C[0] - view[0],
        az = C[1] - view[1],
        q = clamp(((x - view[0]) * ax + (z - view[1]) * az) / (ax * ax + az * az), 0, 1),
        off = hypot(x - view[0] - ax * q, z - view[1] - az * q);
      near.cut = off;
      h = min(h, mix(view[2] + 1.6 + q * (TOP - 10 - view[2]), h, step(16, 52, off)));
    }
  }
  let td = 1e9;
  for (const p of tubeLine) td = min(td, hypot(x - p[0], z - p[1]));
  if (td < 30) h = max(h, 12 - max(0, td - 15) * 0.5);
  return h;
}
/** Its ground: a wheel of squares round the hill, lower where the road's own edge lies over it */
export function* isle(add) {
  const TURNED = 112,
    RINGS = 30;
  for (let part = 0; part < 4; part++) {
    begin();
    const t0 = (part * TURNED) / 4,
      t1 = ((part + 1) * TURNED) / 4;
    for (let i = t0; i <= t1; i++) {
      const a = (i / TURNED) * 2 * PI,
        c = cos(a),
        q = sin(a),
        R = around(rim, C[0] + c, C[1] + q) + 14;
      for (let k = 0; k <= RINGS; k++) {
        const r = R * (k / RINGS) ** 0.86,
          x = C[0] + c * r,
          z = C[1] + q * r,
          hx = island(x + 3, z) - island(x - 3, z),
          hz = island(x, z + 3) - island(x, z - 3);
        let h = island(x, z);
        if (near.d < 34) h -= 3.6 * (1 - step(21, 34, near.d));
        const l = hypot(hx / 6, 1, hz / 6),
          rock = r > R * 0.8 ? 1 : step(0.9, 1.5, l) * 0.6;
        vert(x, h, z, -hx / 6 / l, 1 / l, -hz / 6 / l, 0, 0, GRASS, rock, 0, 0);
      }
      if (i % 6 === 5) yield;
    }
    for (let i = 0; i < t1 - t0; i++)
      for (let k = 0; k < RINGS; k++) {
        const o = i * (RINGS + 1) + k,
          u = o + RINGS + 1;
        // (the mouth of the tunnel stays open)
        const m = path.at(L - TUN),
          cx = (VP[o * 3] + VP[(u + 1) * 3]) / 2 - m.x,
          cz = (VP[o * 3 + 2] + VP[(u + 1) * 3 + 2]) / 2 - m.z;
        if (abs(cx * cos(m.a) + cz * sin(m.a)) < 15 && abs(cx * sin(m.a) - cz * cos(m.a)) < 11) continue;
        tri(o, u + 1, o + 1);
        tri(o, u, u + 1);
      }
    const o = sheet(landMaterial());
    o.userData.always = true; // the shape one sees from the first beach on
    add(o, (ISLAND[0] + ISLAND[1]) / 2);
    yield;
  }
}
/** The edge of the island's road: a kerb, a low wall, and the ground out to where the wheel of squares takes over */
export function* verge(add) {
  const [a, b] = ISLAND,
    out = [1.6, 3, 5, 8, 12, 17, 23, 30, 37];
  for (const side of [-1, 1])
    for (let s0 = a; s0 < b; s0 += 180) {
      begin();
      const s1 = min(b, s0 + 180),
        n = ceil((s1 - s0) / 4),
        cols = 6 + out.length;
      for (let i = 0; i <= n; i++) {
        const s = s0 + ((s1 - s0) * i) / n,
          p = path.at(s),
          w = half(s, side),
          k = path.curve(s) * side,
          most = k > 0.002 ? 0.93 / k : 1e9,
          rx = cos(p.a) * side,
          rz = sin(p.a) * side,
          tall = side > 0 ? 1.5 + 1.4 * noise(s / 60, 3) : 0.55,
          put = (d, y, nx, ny, kind, rock) =>
            vert(p.x + rx * d, y, p.z + rz * d, nx * rx, ny, nx * rz, s, y - p.y, kind, rock, 0, side > 0 ? tall : 0);
        put(w + 0.02, p.y - 0.3, -1, 0, 1, 1);
        put(w + 0.1, p.y + tall, -1, 0, 1, 1);
        put(w + 0.1, p.y + tall, 0, 1, 1, 1);
        put(w + 0.5, p.y + tall, 0, 1, 1, 1);
        const g0 = side > 0 ? p.y + tall - 0.05 : p.y + 0.1;
        put(w + 0.5, side > 0 ? g0 : p.y + tall, side, 1, 1, 1);
        put(w + 0.55, g0, 0, 1, GRASS, 0);
        for (const o of out) {
          const d = min(w + o, most + o * 0.01),
            x = p.x + rx * d,
            z = p.z + rz * d,
            h = island(x, z),
            t = step(2, 20, o);
          put(
            d,
            mix(g0 + (side > 0 ? o * 0.45 : -o * 0.12), h, t) + (o > 36 ? -0.6 : 0),
            (side > 0 ? -0.4 : 0.15) * (1 - t * 0.5),
            1,
            GRASS,
            0,
          );
        }
      }
      for (let i = 0; i < n; i++)
        for (let c = 0; c + 1 < cols; c++) {
          if (c === 1 || c === 3) continue;
          const o = i * cols + c,
            u = o + cols;
          side > 0 ? (tri(o, o + 1, u + 1), tri(o, u + 1, u)) : (tri(o, u + 1, o + 1), tri(o, u, u + 1));
        }
      add(sheet(landMaterial()), (s0 + s1) / 2);
      yield;
    }
}
export const LAMP = 50; // the lighthouse's lantern over the top of the hill
/** The lighthouse: a tapered tower, a gallery, the lantern room */
export function lighthouse() {
  begin();
  const y0 = island(C[0], C[1]),
    N = 20,
    // [height, radius, dark]
    prof = [
      [-2, 6.2, 0],
      [1.6, 6, 0],
      [1.6, 5, 0],
      [LAMP - 6, 3, 0],
      [LAMP - 5.2, 4.6, 0],
      [LAMP - 4.7, 4.6, 0],
      [LAMP - 4.7, 2.5, 0],
      [LAMP - 2, 2.5, 0],
      [LAMP + 1.8, 2.5, 1],
      [LAMP + 1.9, 3, 1],
      [LAMP + 4, 1.1, 1],
      [LAMP + 5.4, 0.1, 1],
    ];
  for (let k = 0; k + 1 < prof.length; k++) {
    const [h0, r0, d0] = prof[k],
      [h1, r1, d1] = prof[k + 1],
      l = hypot(h1 - h0, r0 - r1) || 1;
    if (h0 === LAMP - 2) continue; // glass: the lantern's own light stands there
    const o = nv;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * 2 * PI,
        c = cos(a),
        q = sin(a);
      for (const [h, r, d] of [
        [h0, r0, d0],
        [h1, r1, d1],
      ])
        vert(C[0] + c * r, y0 + h, C[1] + q * r, (c * (h1 - h0)) / l, (r0 - r1) / l, (q * (h1 - h0)) / l, i, max(0, h), 6, d, 0, 0);
    }
    for (let i = 0; i < N; i++) {
      const u = o + i * 2;
      tri(u, u + 1, u + 3);
      tri(u, u + 3, u + 2);
    }
  }
  const o = sheet(landMaterial());
  o.userData.always = true;
  return o;
}
let starMat = null;
/** Lights that are seen from everywhere on the coast, however far: the lantern, boats at sea. at: [[x, y, z, metres, colour, strength]...] */
export function stars(at) {
  starMat ||= Object.assign(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U, uSwing: { value: 1 } },
      vertexShader: `attribute vec4 more; varying vec2 vU; varying vec3 vC; varying vec4 vK; uniform float uSwing; void main(){ vec4 m=viewMatrix*vec4(position,1.); float d=length(m.xyz); if(d>2250.) m.xyz*=2250./d; float r=max(more.x,d*.0032*more.x/(more.x+2.)); if(d>2250.) r*=2250./d; m.xy+=uv*r; vU=uv; vC=normal; vK=vec4(more.y*mix(1.,uSwing,more.z)*(more.w>.5?smoothstep(160.,420.,d):1.),d,position.y,0.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying vec3 vC; varying vec4 vK; ${GLSL} void main(){ if(uMirror>.5&&vK.z<.03) discard; float r=length(vU); if(r>1.) discard; float a=pow(1.-r,3.)*.5+smoothstep(.2,.05,r)*1.6; gl_FragColor=vec4(vC*a*vK.x*(1.-fogAmt(vK.y,vK.z)*.6)*mist(vK.y)*(1.-uTun)*(1.-uDay),1.); }`,
    }),
    { userData: { kept: true } },
  );
  begin();
  for (const [x, y, z, r, c, k, swing = 0, far = 0] of at) {
    const o = nv;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      vert(x, y, z, c[0], c[1], c[2], u, v, r, k, swing, far);
    tri(o, o + 1, o + 2);
    tri(o, o + 2, o + 3);
  }
  const o = sheet(starMat);
  o.frustumCulled = false;
  o.renderOrder = 12;
  o.userData.always = true;
  return o;
}
export const swing = k => starMat && (starMat.uniforms.uSwing.value = k);
/** What stands at s, lat on the island */
export function standOn(s, lat, turn = 0, up = 0) {
  const m = path.faceRoad(s, lat, 0),
    e = m.elements;
  e[13] = island(e[12], e[14]) + up;
  return turn ? m.multiply(new THREE.Matrix4().makeRotationY(turn)) : m;
}

// ---------------------------------------------------------------- the sea
/** Close to the land: strips that know how far the water's edge is (uv.x), for the surf */
export function* surf(add, a, b) {
  const cols = [-9, -3, 0, 3, 7, 12, 19, 30, 48, 80];
  if (b <= a) return;
  for (let s0 = a; s0 < b; s0 += 480) {
    begin();
    const s1 = min(b, s0 + 480),
      n = ceil((s1 - s0) / 8);
    for (let i = 0; i <= n; i++) {
      const q = s0 + ((s1 - s0) * i) / n;
      shore(q);
      const { x, z, a: h } = P,
        far = reach(q, -1),
        e = edge(q, -1) + 3.6 + (q < 300 ? 48 : beach(q));
      for (const c of cols) {
        const d = min(e + c, max(e + 1, far + c * 0.05));
        vert(x - cos(h) * d, SEA, z - sin(h) * d, 0, 1, 0, c, q, quay(q) > 0.5 ? 1 : 0, rocks(q), 0, 0);
      }
    }
    for (let i = 0; i < n; i++)
      for (let c = 0; c + 1 < cols.length; c++) {
        const o = i * cols.length + c,
          u = o + cols.length;
        tri(o, u + 1, o + 1);
        tri(o, u, u + 1);
      }
    const o = sheet(seaMaterial());
    add(o, (s0 + s1) / 2);
    yield;
  }
}
/** And round the island */
export function surfRound() {
  const cols = [-14, -5, 0, 4, 9, 16, 28, 48, 80],
    N = 128;
  begin();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 2 * PI,
      c = cos(a),
      q = sin(a),
      R = around(rim, C[0] + c, C[1] + q) - 5;
    for (const k of cols) vert(C[0] + c * (R + k), SEA, C[1] + q * (R + k), 0, 1, 0, k, a * 300, 0, 1, 0, 0);
  }
  for (let i = 0; i < N; i++)
    for (let c = 0; c + 1 < cols.length; c++) {
      const o = i * cols.length + c,
        u = o + cols.length;
      tri(o, u + 1, o + 1);
      tri(o, u, u + 1);
    }
  const o = sheet(seaMaterial());
  o.userData.always = true;
  return o;
}
/** The open sea: one round sheet that goes along with the camera, a little lower than the strips */
export function openSea() {
  begin();
  const R = [0, 60, 200, 600, 1400, 2560],
    N = 40;
  for (const r of R)
    for (let i = 0; i <= N; i++) vert(cos((i / N) * 2 * PI) * r, 0, sin((i / N) * 2 * PI) * r, 0, 1, 0, 999, 0, 0, 0, 0, 0);
  for (let k = 0; k + 1 < R.length; k++)
    for (let i = 0; i < N; i++) {
      const o = k * (N + 1) + i,
        u = o + N + 1;
      tri(o, o + 1, u + 1);
      tri(o, u + 1, u);
    }
  const o = sheet(seaMaterial());
  o.position.y = SEA - 0.22;
  o.frustumCulled = false;
  o.userData.always = true;
  o.renderOrder = 1; // (after the land, which hides most of it)
  return o;
}
/** heaven(r): what this place adds to the sky in direction r: the light before sunrise low in the east, thin clouds it catches,
 *  the mountain far in the west, the glow of the city behind the hills. a: how much of the sky it hides */
const HEAVEN = /* glsl */ `
  vec4 heaven(vec3 r){ vec2 a=normalize(r.xz+1e-5); float e=r.y/length(r.xz+1e-5), clear=(1.-uMist)*(1.-.85*uStorm)*(1.-uDay)*(1.-.75*uRain), up=max(e,0.);
    float east=max(dot(a,vec2(-.93,-.37)),0.), wide=pow(east,1.6), tight=pow(east,7.);
    vec3 c=(vec3(1.05,.30,.05)*exp(-up*19.)*tight+vec3(.62,.21,.13)*exp(-up*8.)*wide*.7+vec3(.26,.14,.20)*exp(-up*3.6)*wide)*.85;
    c+=vec3(.05,.03,.02)*exp(-up*9.)*max(dot(a,vec2(-.2,.98)),0.);
    // long thin clouds, their undersides lit from the east
    vec2 q=vec2(atan(a.x,-a.y)*2.1,e*26.); float b=vnoise(q*vec2(2.2,1.)+3.)*.6+vnoise(q*vec2(6.,2.3)+9.)*.4, sheet=smoothstep(.56,.8,b)*smoothstep(.015,.07,e)*(1.-smoothstep(.2,.42,e));
    vec3 cloud=mix(vec3(.05,.055,.11),vec3(.66,.24,.2),wide*exp(-up*4.)+.12); float hide=sheet*.62*clear;
    c=mix(c,cloud,sheet*.62);
    float st=step(.968,h21(floor(vec2(atan(r.x,r.z)*190.,r.y*210.))+17.)); vec2 sf=fract(vec2(atan(r.x,r.z)*190.,r.y*210.))-.5; c+=vec3(.8,.86,1.)*st*smoothstep(.34,.0,length(sf))*.4*smoothstep(.12,.5,r.y)*(1.-wide*.7)*(1.-sheet);
    c*=clear;
    // the mountain
    float x=atan(a.y,a.x)+.20, w=fwidth(e)+.0006, f=abs(x); float top=.112; float slope=max(0.,top*exp(-max(f-.010,0.)*5.8)-.012-.02*f); slope=min(slope,.0975+.0022*sin(x*140.+1.)); if(f>.55) slope=0.;
    float fuji=1.-smoothstep(slope-w,slope+w,e); float rag=vnoise(vec2(x*46.,2.))*.6+vnoise(vec2(x*110.,5.))*.4, cap=smoothstep(-.012,.012,e-(.040+.030*rag)); float lit=clamp(.62-x*3.5+.35*vnoise(vec2(x*60.+e*160.,e*40.)),0.,1.);
    vec3 fc=skyCol(vec3(r.x,.02,r.z)), body=mix(mix(vec3(.05,.055,.13),fc,.38),mix(vec3(.20,.2,.36),vec3(.78,.46,.5),lit),cap*.8); body=mix(body,fc,exp(-max(e,0.)*42.)*.8);
    fuji*=step(.0005,slope)*(1.-uMist)*(1.-.8*uRain)*(1.-uStorm);
    // low hills in front of it, across the bay
    float hx=atan(a.y,a.x), low=(.010+.022*vnoise(vec2(hx*9.,4.))+.006*vnoise(vec2(hx*41.,8.)))*smoothstep(-.52,-.30,hx)*smoothstep(1.5,1.1,abs(hx)), hills=1.-smoothstep(low-w,low+w,e); hills*=step(.004,low);
    vec3 hc=mix(vec3(.02,.026,.066),fc,.34); float lights=step(.965,h21(floor(vec2(hx*420.,e*560.))))*step(.0,e)*step(e,low*.6);
    c=mix(c,body,fuji); c=mix(c,hc+vec3(1.,.62,.3)*lights*.5,hills);
    return vec4(c,max(max(fuji,hills),hide))*vec4(vec3(1.-uTun),1.); }`;
let skyMat = null;
export function buildSky() {
  skyMat ||= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...U },
      vertexShader:
        'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
      fragmentShader: `precision highp float; varying vec3 d; ${GLSL} ${HEAVEN} void main(){ gl_FragColor=heaven(normalize(d)); }`,
    }),
    { userData: { kept: true } },
  );
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), skyMat);
  o.frustumCulled = false;
  o.renderOrder = -99;
  o.userData.always = true;
  return o;
}
// What stands beyond the camera's reach is drawn at its edge instead, in the same place on the screen
const DEPTH = `vec4 pull(vec3 w){ vec4 m=viewMatrix*vec4(w,1.); float d=length(m.xyz); if(d>2300.) m.xyz*=(2300.+(d-2300.)*.03)/d; return projectionMatrix*m; }`;
export const GLEAM = {
  uGleam: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -999, 0, 0)) },
  uGleamCol: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) },
  uBeam: { value: new THREE.Vector4(0, -999, 1, 0) }, // the lighthouse: where it stands (x, z) and which way it looks
};
let seaMat = null;
export function seaMaterial() {
  return (seaMat ||= Object.assign(
    new THREE.ShaderMaterial({
      uniforms: { ...U, ...GLEAM },
      vertexShader: `attribute vec4 more; varying vec3 vP; varying vec2 vU; varying vec2 vM; ${DEPTH} void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vU=uv; vM=more.xy; gl_Position=pull(vP); }`,
      fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU,vM; uniform vec4 uGleam[10],uBeam; uniform vec3 uGleamCol[10]; ${GLSL} ${HEAVEN}
    void main(){ if(uMirror>.5) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 R0=I/d; float t=uTime; vec2 q=vP.xz; float shy=step(vU.x,900.), x=vU.x;
      // swell from the open sea, ripples over it; far away only the swell is left, and it lies down
      float lie=1./(1.+d*.012), lie2=1./(1.+d*.004), n1=vnoise(q*.09+vec2(t*.16,-t*.22))-.5, n2=vnoise(q*.42+vec2(-t*.34,t*.42))-.5, n3=vnoise(q*1.7+vec2(t*.8,t*.6))-.5, n4=vnoise(q.yx*1.6-vec2(t*.7,-t*.5))-.5;
      vec3 N=normalize(vec3((n1*.16+n2*.22*lie2+n3*.3*lie)*(.25+lie),1.,(n1*.2-n2*.18*lie2+n4*.3*lie)*(.25+lie)));
      vec3 V=-R0,R=reflect(R0,N); R.y=abs(R.y); float c=clamp(dot(V,N),0.,1.), fr=.035+.965*pow(1.-c,4.6);
      vec4 hv=heaven(normalize(R+vec3(0.,.012,0.))); vec3 sk=skyCol(R)*(1.-hv.a)+hv.rgb; float md=max(dot(R,uMoon),0.); sk+=(vec3(1.,.88,.68)*(pow(md,900.)*2.4+pow(md,120.)*.28)+vec3(.42,.42,.55)*pow(md,18.)*.07)*(1.-uTun)*(1.-uMist)*(1.-hv.a);
      vec3 spec,l=lampLight(vP,N,V,.9,spec), lit=l+mix(uAmb[1],uAmb[0],.9);
      vec3 deep=vec3(.006,.018,.034), shoal=vec3(.02,.075,.085); vec3 body=mix(deep,shoal,shy*exp(-max(x,0.)*.06)*(1.-vM.y*.6));
      vec3 col=body*(1.+2.6*lit)+sk*fr+spec*.18;
      for(int i=0;i<10;i++){ vec3 D=uGleam[i].xyz-vP; float dl=length(D); D/=dl; if(dot(R0.xz,D.xz)<=0.) continue; float across=dot(R0,normalize(vec3(D.z,0.,-D.x)))+N.x*.05, along=R.y-D.y; float s=exp(-across*across*5200.-along*along*90.); col+=uGleamCol[i]*s*uGleam[i].w*(.35+.65*vnoise(vec2(q.x*1.1+q.y*.9,t*1.6)+q.yx*.4)); }
      // the surf: long low waves that rise, break and run up the sand
      if(shy>.5&&vM.x<.5){ float k=vU.y*.021, wob=vnoise(vec2(k,2.))*9.+vnoise(vec2(k*4.,7.))*2.4; float ph=(x+wob)/13.+t*.085, w=fract(ph), id=floor(ph); float in_=smoothstep(46.,26.,x)*smoothstep(-1.,2.,x), run=.55+.45*vnoise(vec2(k*7.+id*13.,id));
        float tex=vnoise(vec2(vU.y*.9,x*2.1+t*.7))*.55+vnoise(vec2(vU.y*2.7,x*5.+t*1.1))*.45; float crest=smoothstep(.0,.05,w)*(1.-smoothstep(.06,.2+.16*run,w)), lace=smoothstep(.0,.1,w)*(1.-smoothstep(.2,.9,w))*smoothstep(.52,.78,tex);
        float foam=(crest*smoothstep(.2,.55,tex+.3)*run+lace*.65)*in_; float swash=1.4+1.7*sin(t*.5+wob*.8)+1.2*tex; foam=max(foam,(1.-smoothstep(swash,swash+1.1,abs(x)))*smoothstep(.3,.6,tex)*.85); foam*=mix(1.,.75,vM.y);
        float dark=smoothstep(.72,.98,w)*in_; col*=1.-.55*dark; float seen=mix(1.,.55,smoothstep(120.,900.,d)); col=mix(col,sk*.8+vec3(.17,.18,.22)+lit*1.1,clamp(foam,0.,1.)*seen); }
      else if(shy<.5||vM.x>.5){ float cap=smoothstep(.80,.9,vnoise(q*vec2(.05,.11)+t*.05))*smoothstep(.6,.8,vnoise(q*.7+t*.3)); col=mix(col,vec3(.3,.34,.46)*(lit+.03),cap*.35*smoothstep(700.,60.,d)); }
      // where the lighthouse looks, softly
      vec2 b=q-uBeam.xy; float bl=length(b); col+=vec3(1.,.93,.74)*.05*pow(max(dot(b/bl,uBeam.zw),0.),60.)*smoothstep(900.,60.,bl);
      gl_FragColor=vec4(mix(col,fogCol(R0)*(1.-hv.a*0.)+hv.rgb*.4*step(R0.y,.02),fogAmt(d,vP.y)),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}

// ---------------------------------------------------------------- the ground
const AIR = /* glsl */ `vec3 airy(vec3 c,vec3 P){ vec3 I=P-cameraPosition; float d=length(I); vec3 r=I/d; float east=max(dot(normalize(r.xz+1e-5),vec2(-.93,-.37)),0.); vec3 f=fogCol(r)+vec3(.30,.11,.07)*pow(east,3.)*(1.-uTun)*(1.-uRain)*(1.-uDay); return mix(c,f,fogAmt(min(d,2300.),P.y)); }`;
let soil = null;
/** Grass and earth 0, laid stone 1, concrete 2, sand 3, paving 4, ballast 5. more: what it is, how much rock, how much concrete, the height
 *  of the wall it belongs to. uv: metres along and height */
export function landMaterial() {
  return (soil ||= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide, // some hills are also seen from behind
      uniforms: { ...U },
      vertexShader: `attribute vec4 more; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; ${DEPTH} void main(){ vP=position; vN=normal; vUv=uv; vM=more; gl_Position=pull(position); }`,
      fragmentShader: `precision highp float; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; ${GLSL} ${AIR}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,alb,F=normalize(cross(dFdx(vP),dFdy(vP))),N=normalize(vN); if(dot(F,V)<0.) F=-F; float near=1.-smoothstep(25.,90.,d), mid=1.-smoothstep(120.,420.,d), gloss=.05; vec2 g=vP.xz+vP.y*vec2(.8,-.7); float n1=vnoise(g*.21),n2=vnoise(g*1.7),n3=h21(floor(g*11.)); float k=vM.x;
      vec3 rock=mix(vec3(.10,.092,.095),vec3(.17,.15,.14),vnoise(vec2(g.x*.5,vP.y*2.6+n1*3.)))*(.55+.75*n2); float ledge=smoothstep(.42,.5,abs(fract(vP.y*.8+n1*1.3)-.5)); rock*=1.-.45*ledge*mid; float wetR=1.-smoothstep(${(SEA + 0.4).toFixed(1)},${(SEA + 2).toFixed(1)},vP.y); rock*=1.-.5*wetR;
      if(k<.5){ // grass and brushwood; the woods on the hills as clumps, lit from above
        float w=smoothstep(12.,42.,d*.2+max(vP.y-4.,0.)*2.); alb=mix(vec3(.055,.06,.03),vec3(.04,.075,.032),smoothstep(.25,.65,n1*.6+n2*.4)); alb*=.65+.7*n2; float cl=vnoise(g*.16),c2=vnoise(g*.43+5.); alb=mix(alb,mix(vec3(.018,.036,.024),vec3(.06,.088,.04),smoothstep(.25,.8,cl*.5+c2*.5))*(.6+.6*n2),w); N=normalize(N+vec3(cl-.5,0.,c2-.5)*1.5*w+vec3(n2-.5,0.,vnoise(g.yx*2.3+5.)-.5)*.6*near); alb=mix(alb,rock,vM.y); N=normalize(mix(N,F,vM.y*.8)); gloss+=.3*vM.y*wetR; if(vM.z>.01){ vec2 fq=vec2(vUv.x/2.6,vP.y/2.2); vec2 fe=min(fract(fq),1.-fract(fq))*vec2(2.6,2.2); float beam=1.-smoothstep(.20,.25+fwidth(fq.x)*2.,min(fe.x,fe.y)); float inn=smoothstep(.0,.9,min(fe.x,fe.y)); alb=mix(mix(alb*.75,vec3(.05,.075,.03)*(.5+n2),.7)*(.45+.55*inn),vec3(.23,.215,.21)*(.75+.35*n2),beam); } }
      else if(k<1.5){ vec2 q=vUv*vec2(1.5,2.3); q.x+=.5*mod(floor(q.y),2.)+.3*h11(floor(q.y)); vec2 id=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), gap=1.-smoothstep(.02,.10+fwidth(q.x),e), far=smoothstep(.25,.7,fwidth(q.x)); alb=vec3(.17,.16,.155)*(.55+.75*h21(id+3.))*(.8+.4*n2); alb*=1.-.7*mix(gap,.25,far); alb=mix(alb,vec3(.06,.085,.035),smoothstep(.5,.8,n1*.5+n2*.4)*.5); N=normalize(N+vec3(f.x-.5,0.,f.y-.5)*.3*(1.-far)); }
      else if(k<2.5){ // poured concrete: joints, streaks under its edge, weed at the foot
        alb=vec3(.20,.195,.205)*(.72+.34*n2); if(N.y<.6){ float j=min(fract(vUv.x/6.),1.-fract(vUv.x/6.))*6.; alb*=1.-.5*(1.-smoothstep(.03,.09,j)); float str=vnoise(vec2(vUv.x*2.3,vUv.y*.25)); alb*=1.-.4*smoothstep(.45,.8,str); alb=mix(alb,vec3(.05,.065,.035),(1.-smoothstep(${(SEA + 2.4).toFixed(1)},${(SEA + 3.6).toFixed(1)},vP.y+n2*.6))*.6); } alb=mix(alb,rock,vM.y); N=normalize(mix(N,F,vM.y*.8)); }
      else if(k<3.5){ // sand: dry and rippled, then wet and dark, and shining where the last wave ran off
        float h=vP.y-(${SEA.toFixed(1)}), wob=(vnoise(vec2(vUv.x*.06,3.))-.5)*.5, wet=1.-smoothstep(.45,.95,h+wob+.1*n2), film=1.-smoothstep(.05,.42,h+wob); alb=mix(vec3(.31,.27,.22),vec3(.23,.205,.18),n1)*(.82+.3*n2); float rip=sin((vP.x*.3+vP.z*1.)*5.+n1*14.); alb*=1.+.10*rip*near*(1.-wet); alb*=1.-.16*step(.88,n3)*near*(1.-wet); alb=mix(alb,vec3(.055,.052,.055),wet); float line=smoothstep(.09,.0,abs(h+wob*.7-1.25-.12*n2))*step(.35,n2); alb=mix(alb,vec3(.05,.045,.03),line*.7*mid); gloss=mix(.05,.75,film); gloss=mix(gloss,.25,vM.y); alb=mix(alb,rock,vM.y); alb=mix(alb,vec3(.19,.185,.19)*(.7+.4*n2)*(1.-.5*step(.97,fract(vUv.x/5.))),vM.z); N=normalize(mix(N,F,vM.y*.85)); N=normalize(N+vec3(rip*.06,0.,rip*.12)*near*(1.-wet)*(1.-vM.y)); }
      else if(k<4.5){ vec2 q=vec2(vUv.x,vM.w)*1.9; q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); alb=mix(vec3(.19,.17,.165),vec3(.225,.205,.19),h21(floor(q)))*(.85+.2*n2); alb*=1.-.4*(1.-smoothstep(.02,.07+fwidth(q.x),e))*near; }
      else if(k>5.5){ // the lighthouse: white, washed by lamps at its foot
        alb=vec3(.62,.6,.58)*(.86+.2*n2); float str=vnoise(vec2(vUv.x*3.,vUv.y*.2)); alb*=1.-.25*smoothstep(.5,.85,str); alb=mix(alb,vec3(.05,.05,.07),vM.y); }
      else { alb=mix(vec3(.17,.15,.135),vec3(.10,.09,.085),n1)*(.55+.8*n3); alb=mix(alb,rock,vM.y); }
      float snow=0.; if(season()){ snow=smoothstep(.45,.85,N.y)*smoothstep(.22,.42,n1*.5+n2*.3+.25)*uSeason.x*(k>2.5&&k<3.5?smoothstep(.9,1.6,vP.y-(${SEA.toFixed(1)})):1.); alb=mix(alb,vec3(.34,.39,.56),snow); if(k<.5){ alb=mix(alb,vec3(.13,.07,.02)*(.6+.6*n2),uSeason.y*.45*n1*(1.-vM.y)); } }
      vec3 s,l=mix(uAmb[1],uAmb[0],N.y*.5+.5)*(1.-.7*uTun)+uMoonCol*1.9*max(dot(N,uMoon),0.)*(1.-uTun)+vec3(.20,.085,.06)*max(dot(N,normalize(vec3(-.9,.18,-.36))),0.)*(1.-uTun)*(1.-uRain)*(1.-uDay)+lampLight(vP,N,V,.12,s)*1.15+headLight(vP,N)*1.35; l=l/(1.+.2*max(l.r,max(l.g,l.b)));
      vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; float fr=pow(1.-max(dot(V,N),0.),4.);
      vec3 c=alb*l*1.9+s*(alb*.6+gloss*.12)+skyCol(normalize(R))*gloss*(.10+.8*fr)*(1.-uTun)+vec3(.012,.018,.044)*snow; if(k>5.5) c+=vec3(1.,.72,.42)*alb*(1.-vM.y)*(.95*exp(-vUv.y*.05)+.16); gl_FragColor=vec4(airy(c,vP),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}

// ---------------------------------------------------------------- what grows here
const TILES = 5; // palm, tall palm, pine leaning from the wind, broad tree, beach grass
function paintPlants() {
  const W = 128,
    H = 256,
    cv = document.createElement('canvas');
  cv.width = W * TILES;
  cv.height = H;
  const g = cv.getContext('2d'),
    r = rng(23),
    tone = v => `rgb(${(v = Math.round(clamp(v, 0, 1) * 255))},${v},${v})`,
    into = (i, f) => {
      g.save();
      g.translate(W * i, 0);
      g.beginPath();
      g.rect(1, 0, W - 2, H);
      g.clip();
      f();
      g.restore();
    },
    /** one frond: a bowed rib with leaflets hanging from it */
    frond = (x, y, a, l, v, drop) => {
      for (let t = 0.08; t < 1; t += 0.03) {
        const px = x + cos(a) * l * t,
          py = y + sin(a) * l * t + drop * t * t,
          k = (1 - t * 0.55) * 11;
        g.strokeStyle = tone(v * (0.7 + 0.5 * r()));
        g.lineWidth = 1.5;
        for (const d of [-1, 1]) {
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + cos(a) * 5 + d * sin(a) * k * 0.5, py + sin(a) * 4 + k * (d > 0 ? 0.9 : 0.45));
          g.stroke();
        }
      }
    };
  for (const [i, thick, crown, size] of [
    [0, 9, 78, 62],
    [1, 5, 46, 42],
  ])
    into(i, () => {
      // the trunk with its rings
      for (let y = crown; y < H; y++) {
        const w = thick * (0.8 + (0.35 * (y - crown)) / (H - crown)),
          x = 64 + 2.5 * sin(y * 0.016 + i);
        g.fillStyle = tone(0.3 + 0.07 * (y % 6 < 2 ? 1 : 0) + 0.08 * r());
        g.fillRect(x - w / 2, y, w, 1);
        g.fillStyle = tone(0.62);
        g.fillRect(x - w / 2, y, 1.5, 1);
      }
      for (let k = 0; k < 14; k++) frond(64, crown, PI * (0.08 + 0.84 * r()) * (r() < 0.5 ? 1 : 1), size * 0.62, 0.3, 12); // old ones hang
      for (let k = 0; k < 26; k++) {
        const a = -PI * (k / 25) * 1.16 + 0.25;
        frond(64, crown - 3, a, size * (0.82 + 0.25 * r()), 0.5 + 0.45 * max(0, -sin(a)), 26 + 8 * r());
      }
    });
  into(2, () => {
    // a black pine: a bent trunk, flat clouds of needles, blown one way
    g.strokeStyle = tone(0.26);
    g.lineCap = 'round';
    const at = t => [50 + 34 * t * t + 8 * sin(t * 5), H - t * (H - 40)];
    for (let t = 0; t < 1; t += 0.04) {
      g.lineWidth = 11 * (1 - t) + 2;
      g.beginPath();
      g.moveTo(...at(t));
      g.lineTo(...at(t + 0.04));
      g.stroke();
    }
    for (let k = 0; k < 15; k++) {
      const t = 0.36 + (0.64 * k) / 14,
        [x, y] = at(t),
        sd = k % 2 ? 1 : -0.7,
        l = (50 - 30 * t) * (0.7 + 0.5 * r()),
        cx = x + sd * l * 0.6,
        cy = y - 4 - 6 * r();
      g.lineWidth = 2.4;
      g.strokeStyle = tone(0.24);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(cx, cy);
      g.stroke();
      for (let q = 0; q < 95; q++) {
        const a = r() * 6.283,
          d = sqrt(r()),
          px = cx + cos(a) * d * l * 0.72,
          py = cy + sin(a) * d * 10 - 4;
        g.fillStyle = tone(0.42 - sin(a) * d * 0.34 + r() * 0.22);
        g.fillRect(px, py, 3, 2);
      }
    }
  });
  into(3, () => {
    g.fillStyle = tone(0.24);
    g.fillRect(61, 150, 6, 106);
    for (let k = 0; k < 560; k++) {
      const q = k % 13,
        cx = 64 + sin(q * 2.4) * 38 * sqrt((q + 1) / 13),
        cy = 108 + cos(q * 2.4) * 66 * sqrt((q + 1) / 13),
        a = r() * 6.283,
        d = sqrt(r()) * 25,
        y = cy + sin(a) * d * 0.8;
      g.fillStyle = tone(0.42 - ((y - cy) / 25) * 0.36 + r() * 0.24 + (k < 200 ? -0.2 : 0));
      g.fillRect(cx + cos(a) * d, y, 4 + r() * 4, 3 + r() * 3);
    }
  });
  into(4, () => {
    for (let k = 0; k < 120; k++) {
      const x = 64 + (r() - 0.5) * 70,
        l = 90 + r() * 150,
        a = -PI / 2 + ((x - 64) / 70) * 1.1 + 0.25 + (r() - 0.5) * 0.4;
      g.strokeStyle = tone(0.32 + r() * 0.5);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, H);
      g.quadraticCurveTo(x + cos(a) * l * 0.4, H - l * 0.7, x + cos(a) * l, H + sin(a) * l + 34);
      g.stroke();
    }
  });
  const d = g.getImageData(0, 0, cv.width, H);
  for (let i = 0; i < d.data.length; i += 4)
    if (d.data[i + 3] < 90) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 100;
      d.data[i + 3] = 0;
    } else d.data[i + 3] = 255;
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 2;
  return t;
}
let leaves = null;
function leafMaterial() {
  return (leaves ||= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, uMap: { value: null } },
      vertexShader: `attribute vec4 inst; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform float uTime; ${DEPTH}
    void main(){ vec4 w=instanceMatrix*vec4(position,1.); vec3 o=instanceMatrix[3].xyz; float h=w.y-o.y; w.x+=(sin(uTime*.8+inst.y*40.+o.x*.05)+.5*sin(uTime*1.9+inst.y*70.))*h*h*(inst.x<1.5?.0016:.0008); vR=vec3(w.x-o.x,h*.12+.4,w.z-o.z); vH=uv.y; vUv=vec2((uv.x+floor(inst.x+.5))/${TILES}.,uv.y); vP=w.xyz; vI=inst; gl_Position=pull(w.xyz); }`,
      fragmentShader: `precision highp float; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform sampler2D uMap; ${GLSL} ${AIR}
    void main(){ if(uMirror>.5&&vP.y<.03) discard; vec4 t=texture2D(uMap,vUv); if(t.a<.42) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,N=normalize(normalize(vR)*1.1+V*.55); float k=vI.x,v=t.r; float crown=k<.5?smoothstep(.60,.66,vH):k<1.5?smoothstep(.74,.80,vH):1.;
      vec3 a= k<1.5?mix(vec3(.13,.105,.08),mix(vec3(.05,.105,.045),vec3(.085,.12,.05),vI.y),crown): k<2.5?mix(vec3(.028,.06,.04),vec3(.045,.08,.045),vI.y): k<3.5?mix(vec3(.04,.075,.03),vec3(.07,.09,.035),vI.y): vec3(.15,.16,.075);
      float frost=0.; if(season()){ if(k>2.5&&k<3.5) a=mix(a,mix(vec3(.26,.06,.015),vec3(.3,.16,.02),vI.y),uSeason.y*.7); frost=smoothstep(.42,.75,v+.25*vH-.1)*uSeason.x; a=mix(a,vec3(.26,.31,.48),frost); }
      vec3 alb=a*(.25+1.7*v*v+.25*v); vec3 s,l=(mix(uAmb[1],uAmb[0],N.y*.5+.5)+uMoonCol*2.4*max(dot(N,uMoon),0.)+vec3(.24,.10,.07)*max(dot(N,normalize(vec3(-.9,.18,-.36))),0.)*(1.-uRain)*(1.-uDay))*(1.-uTun)+lampLight(vP,N,V,0.,s)*1.3+headLight(vP,N)*1.5; l=l/(1.+.18*max(l.r,max(l.g,l.b)));
      gl_FragColor=vec4(airy(alb*l*2.1,vP),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}
/** The painted plants, on the card only while the coast stands: give the texture to the world's `owns` */
export const plantArt = () => (leafMaterial().uniforms.uMap.value = paintPlants());
const TREE = 2600,
  MT = new Float32Array(TREE * 16),
  AT = new Float32Array(TREE * 4),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0),
  A3 = new THREE.Vector3(),
  B3 = new THREE.Vector3();
let nt = 0;
function tree(kind, x, y, z, w, h, r) {
  if (nt >= TREE) return;
  M.compose(A3.set(x, y, z), Q.setFromAxisAngle(UP, r() * 3.14), B3.set(w, h, w)).toArray(MT, nt * 16);
  AT[nt * 4] = kind;
  AT[nt * 4 + 1] = r();
  nt++;
}
function grove(add, s, cards, near) {
  if (!nt) return;
  const g = plantGeometry(cards);
  g.setAttribute('inst', new THREE.InstancedBufferAttribute(AT.slice(0, nt * 4), 4));
  const o = new THREE.InstancedMesh(g, leafMaterial(), 0);
  o.instanceMatrix = new THREE.InstancedBufferAttribute(MT.slice(0, nt * 16), 16);
  o.count = nt;
  o.computeBoundingSphere();
  add(o, s, near);
  nt = 0;
}
/** Is a palm's place taken by something else? Filled by js/districts/shonan.js: [from, to, side] */
export const taken = [];
const clear = (q, side, k = 5) => !taken.some(([a, b, sd]) => sd === side && q > a - k && q < b + k);
/** Palms along the promenade, pines at the cape and among the houses, woods on the hills, grass at the edges */
export function* plant(add, a, b, seed) {
  const r = rng(seed);
  for (let s0 = max(a, 305); s0 < min(b, TURN + 420); s0 += 240) {
    const s1 = min(b, TURN + 420, s0 + 240);
    // rows of palms
    const put = (q, lat, kind, w, h, down = 0.1) => {
      if (cleared(q, lat, lat < 16 ? 9 : 5 + w * 0.3)) return;
      const y = groundAt(q, lat);
      shore(q);
      tree(kind, P.x + cos(P.a) * lat, y - down, P.z + sin(P.a) * lat, w, h, r);
    };
    for (let q = ceil(s0 / 22) * 22; q < s1; q += 22) {
      const grand = town(q) > 0.4 || (q > 2360 && q < 2880);
      if (q > 5665 && q < 5830) continue; // the bend to the bridge
      if (rocks(q) < 0.1 && quay(q) < 0.1 && (grand || q % 66 === 0) && clear(q, -1)) {
        const h = 8.5 + 2.4 * r();
        put(q, -(edge(q, -1) + 2.7), town(q) > 0.4 ? 1 : 0, h * 0.62, h + (town(q) > 0.4 ? 3 : 0));
      }
    }
    for (let q = s0; q < s1; q += 13) {
      if (rocks(q) > 0.6 && q > 400 && r() < 0.75) put(q, 11 + 18 * r(), 2, 6 + 3 * r(), 7 + 4 * r());
      if (rocks(q) > 0.6 && q > 400 && r() < 0.3) put(q, -(edge(q, -1) + 4.4 + r()), 2, 5, 5.5 + 2 * r(), 0.8);
    }
    grove(add, (s0 + s1) / 2, 3, 1500);
    yield;
    for (let q = s0; q < s1; q += 3.4) {
      if (q > TURN) break;
      if (rocks(q) < 0.4 && quay(q) < 0.1 && r() < 0.3) put(q, -(edge(q, -1) + 4.2 + 2.4 * r()), 4, 1.6, 0.7 + 0.5 * r());
      if (railed(q) && clear(q, 1, 2) && r() < 0.5) put(q, 13 + 1.6 * r(), 4, 1.5, 0.7 + 0.5 * r());
      if (!railed(q) && r() < 0.7) put(q, 6 + 4 * r(), 4, 1.6, 0.8 + 0.6 * r());
    }
    grove(add, (s0 + s1) / 2, 2, 190);
    yield;
    for (let q = s0; q < s1; q += 6.4) {
      const t = town(q),
        lim = reach(q, 1);
      for (const [from, to, chance, big] of [
        [17, 40, 0.32, 0.8],
        [40, 90, 0.5, 1],
        [90, 180, 0.6, 1.25],
        [180, 330, 0.55, 1.7],
        [330, 640, 0.5, 2.6],
      ]) {
        if (r() > chance * (1 - 0.75 * t * (to < 300 ? 1 : 0))) continue;
        const lat = from + (to - from) * r();
        if (lat > lim) continue;
        const h = (6 + 4 * r()) * big;
        put(q + 6 * r(), lat, r() < 0.3 ? 2 : 3, h * 0.95, h, 0.6);
      }
    }
    grove(add, (s0 + s1) / 2, 2, 1700);
    yield;
  }
}
/** The island's woods */
export function* wood(add) {
  const r = rng(77);
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 420; i++) {
      const a = ((k + r()) / 4) * 2 * PI,
        R = around(rim, C[0] + cos(a), C[1] + sin(a)) * 0.93,
        d = R * sqrt(r()),
        x = C[0] + cos(a) * d,
        z = C[1] + sin(a) * d,
        y = island(x, z);
      if (near.d < 12 || y < 1.5 || d < 22 || near.cut < 24) continue;
      const pine = r() < 0.4,
        lay = near.s > PLACE.light - 60 && near.s < PLACE.light + 60 && d > around(ring, x, z);
      if (lay && near.d < 90) continue; // the lookout keeps its view
      if (near.s < 6640 && near.d < 34 && d > around(ring, x, z)) continue;
      const h = (6 + 5 * r()) * (near.d < 24 ? 0.75 : 1);
      tree(pine ? 2 : 3, x, y - 0.6, z, h * 0.95, h, r);
      if (i % 60 === 59) yield;
    }
    grove(add, (ISLAND[0] + ISLAND[1]) / 2, 3, 1e9);
    yield;
  }
}
/** The materials of the land, for the start of the campaign: drawn once, so that no visit waits for a shader */
export function landSample() {
  const g = plantGeometry(2),
    o = new THREE.InstancedMesh(g, leafMaterial(), 1);
  g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  return [landMaterial(), o, seaMaterial(), buildSky().material, stars([[0, 0, 0, 1, [0, 0, 0], 0]]).material];
}
export { BESIDE, OPEN, TRACK, L };
