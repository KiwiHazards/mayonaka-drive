// The Wangan line (di 7): what stands along it. The road, its two end tunnels, walls, lamps and the ground beside it are made by
// js/districts/far.js from the data in js/wangan.js; here is everything that makes it a place: the sea, the container port, the
// toll gate, the airport and its planes, the tube under the water, the refinery, the two bridges, Yokohama, the way on to the coast.
import { THREE, Atlas, lin, rng, clamp } from '../kit.js';
import { Mason } from '../mason.js';
import { TUN, light } from '../road.js';
import { PLACES } from '../places.js';
import { RAMPS } from '../net.js';
import { project } from '../ramps.js';
import { WANGAN, PLACE, ISLE, path, half, road } from '../wangan.js';
import { farSteps, sample, board, gantry, noise } from './far.js';
import { buildEnd, hollowing, surfaceOf } from './ramps.js';
import { openAt, inWay, clearOf } from '../daikoku.js';
import { upThere, upRoads } from './daikoku.js';

const L = path.len,
  I = new THREE.Matrix4(),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = t => t * t * (3 - 2 * t),
  X = RAMPS.find(x => x.far && x.ring === 'wangan'), // the slip road from Odaiba, its end out here
  SEA = -4, // the water lies this far under the road
  SODIUM = '#ffb054',
  WARM = '#ffe2b0',
  RED = '#ff3a30',
  STEEL = '#59606c',
  [T0, T1] = PLACE.tube,
  [B0, B1] = PLACE.bridge,
  HIGH = [B0 - 760, B1 + 760]; // where the road stands on legs over the water
// which way the ground lies beside the road, from the city on: [s, left, right]. 1 a hill, 0 flat made land, -1 water
const SHAPE = [
  [0, 1, 1],
  [400, 1, 1],
  [560, 0.5, 0.5],
  [760, 0, 0],
  [1050, 0, 0],
  [1150, -1, 0],
  [1230, 0, 0],
  [2700, 0, 0],
  [2800, -1, -1],
  [3000, -1, -1],
  [3080, 0, -1],
  [4800, 0, -1],
  [4850, 0, 0],
  [5420, 0, 0],
  [5480, -1, -1],
  [6370, -1, -1],
  [6430, 0, 0],
  [8500, 0, 0],
  [8600, -1, -1],
  [11150, -1, -1],
  [11300, 0, -1],
  [12600, 0, -1],
  [12700, 0, 0],
  [L - 1100, 0, 0],
  [L - 380, 1, 1],
  [L, 1, 1],
];
function shape(s, side) {
  let i = 0;
  while (i < SHAPE.length - 2 && s > SHAPE[i + 1][0]) i++;
  const a = SHAPE[i],
    b = SHAPE[i + 1],
    k = side < 0 ? 1 : 2;
  return lerp(a[k], b[k], ease(clamp((s - a[0]) / (b[0] - a[0]), 0, 1)));
}
// made land is flat, a little under the road; a hill rises over the tunnels; the shore falls away under the water
const PLAIN = [0, -0.25, -0.45, -0.5, -0.5, -0.5],
  UP = [0, 0.4, 5, 18, 40, 70],
  DROP = [0, -1.6, -8, -16, -18, -18],
  // the slip road comes out of the hill on the left: level ground from its mouth to where its lane ends, a little under it
  BED = [-0.3, -0.35, -0.45, -0.5],
  level = s => ease(clamp((s - 440) / 30, 0, 1)) * (1 - ease(clamp((s - 700) / 45, 0, 1))),
  height = (s, side, k, r) => {
    const y = r > 0 ? lerp(PLAIN[k], UP[k], r) + r * k * (noise(s / 60 + k, side + 3) - 0.5) * 3 : lerp(PLAIN[k], DROP[k], -r);
    return side < 0 && k < BED.length ? lerp(y, Math.min(y, BED[k]), level(s)) : y;
  },
  /** The land hangs from the made ground, not from the road: under the bridges and over the tube there is only water */
  base = s => (Math.abs(path.y(s)) > 1.2 ? -16 : 0);
const GROUND = lin('#1b1d25'),
  HILL = lin('#121c18');
function tone(s, side, k, r) {
  const v = 0.8 + 0.4 * noise(s / 31 + k * 3.1, side + 5);
  return (r > 0.3 && k > 1 ? HILL : GROUND).map(c => c * v);
}

// ---------------------------------------------------------------- small helpers
/** A frame at a height over the made ground, whatever the road does there */
const F = (s, lat = 0, y = 0, yaw = 0) => path.frame(s, lat, y - path.y(s), yaw),
  P = (s, lat, y = 0) => {
    const v = path.pos(s, lat, y);
    return [v.x, v.y, v.z];
  },
  /** A small lamp, seen from every side */
  dot = (m, x, y, z, c = WARM, e = 4, r = 0.4) => m.set(c, e).box(x, y - r / 2, z, r, r, r, ''),
  /** A soft round glow about a point: two crossed sheets */
  halo = (g, x, y, z, c, r, k = 0.5) =>
    g
      .set(c, k, 0, 1)
      .quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z])
      .quad([x, y - r, z - r], [x, y - r, z + r], [x, y + r, z + r], [x, y + r, z - r]),
  /** Light lying on the water, broken by the swell: from x0 to x1 in the frame's own terms, y the water there */
  streak = (m, x0, x1, z, c, e = 0.5, w = 2.2, y = 0.12) => {
    m.set(c, e, 0.6);
    const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 14)),
      a = Math.min(x0, x1),
      d = Math.abs(x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const u = a + i * d,
        q = w * (0.5 + 0.5 * ((i * 7) % 3)) * 0.5;
      m.quad([u, y, z + q], [u + d * 0.62, y, z + q], [u + d * 0.62, y, z - q], [u, y, z - q]);
    }
  };
let SG = null; // the signs, drawn before anything else

/** Everything lettered: once, on the place's own sheet */
function* first(ctx) {
  const A = ctx.atlas,
    say = (c, t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size)),
    mid = (c, t, w, y, size, col) => say(c, t, (w - Atlas.measure(t, size)) / 2, y, size, col),
    plate = (w, h, bg, edge, rows) =>
      A.draw(w, h, c => {
        c.fillStyle = edge;
        c.fillRect(0, 0, w, h);
        c.fillStyle = bg;
        c.fillRect(3, 3, w - 6, h - 6);
        for (const [t, y, size, col] of rows) mid(c, t, w, y, size, col);
      }),
    km = (s, to) => Math.max(1, Math.round(Math.abs(to - s) / 1000));
  SG = { out: {}, back: {} };
  for (const s of PLACE.gantries) {
    // towards Yokohama what comes next, towards Tokyo the way home
    const next =
      s < 3000
        ? ['羽田空港', 'Haneda Airport', km(s, 3900)]
        : s < 6000
          ? ['川崎', 'Kawasaki', km(s, 7600)]
          : s < 9000
            ? ['ベイブリッジ', 'Bay Bridge', km(s, 10150)]
            : ['大黒ふ頭', 'Daikoku Pier', km(s, PLACE.daikoku)];
    SG.out[s] = board(A, [next, ['横浜', 'Yokohama', km(s, L) + 4]]);
    SG.back[s] = board(A, [
      ['お台場', 'Odaiba', km(s, 0) + 1],
      ['都心', 'City centre', km(s, 0) + 5],
    ]);
    yield;
  }
  SG.toll = plate(256, 72, '#1a3fa8', '#e8ecf4', [
    ['料金所', 8, 32, '#ffffff'],
    ['TOLL GATE', 48, 16, '#dfe8ff'],
  ]);
  SG.tube = plate(256, 72, '#0b5a3c', '#e4ece8', [
    ['川崎航路トンネル', 9, 24, '#ffffff'],
    [`Kawasaki Fairway Tunnel  ${T1 - T0} m`, 44, 12, '#d6efe2'],
  ]);

  SG.coast = plate(256, 72, '#0b5a3c', '#e4ece8', [
    ['湘南 海岸道路', 9, 24, '#ffffff'],
    ['Shonan coast  Two-way road ahead', 44, 12, '#d6efe2'],
  ]);
  SG.daikoku = plate(256, 96, '#0b5a3c', '#e4ece8', [
    ['大黒ふ頭 出口', 10, 28, '#ffffff'],
    ['Daikoku Pier exit', 44, 12, '#d6efe2'],
    ['パーキングエリア  Parking', 66, 16, '#ffd24a'],
  ]);
  yield;
  // lit boards of firms nobody has heard of
  SG.ads = [
    ['夜凪ビール', 'YONAGI BEER', '#ffd24a', '#3a1420'],
    ['星海倉庫', 'SEIKAI WAREHOUSE', '#9fe8ff', '#10203a'],
    ['ホテル潮路', 'HOTEL SHIOJI', '#ff8ab0', '#2a1030'],
    ['汐凪石油', 'SHIONAGI OIL', '#ffb054', '#1a1a22'],
    ['港南運輸', 'KONAN FREIGHT', '#e8ecf4', '#16324a'],
  ].map(([jp, en, fg, bg]) =>
    plate(256, 80, bg, fg, [
      [jp, 10, 32, fg],
      [en, 52, 16, fg],
    ]),
  );
}

// ---------------------------------------------------------------- the pieces
/** The water on both sides, and under the road where it stands on legs */
function* sea(ctx, a, b) {
  const col = lin('#0a1330');
  for (let s0 = a; s0 < b; s0 += 120) {
    const s1 = Math.min(b, s0 + 120),
      m = ctx.lands.at(s0).at(I);
    m.set(col, 0, 0.9);
    for (const side of [-1, 1]) {
      const k = path.curve((s0 + s1) / 2) * side, // the inside of a bend: not past its middle point
        out = k > 1e-5 ? Math.min(3600, 1 / k - 200) : 3600,
        at = (s, d) => P(s, side * d, SEA - path.y(s)),
        cols = s => [half(s, side) + 1.3, 90, 600, out];
      const c0 = cols(s0),
        c1 = cols(s1);
      for (let i = 0; i < 3; i++) {
        const q = [at(s0, c0[i]), at(s0, c0[i + 1]), at(s1, c1[i + 1]), at(s1, c1[i])];
        side > 0 ? m.quad(q[0], q[1], q[2], q[3]) : m.quad(q[1], q[0], q[3], q[2]);
      }
    }
    if (path.y(s0) > 1.2 || path.y(s1) > 1.2) {
      const w0 = half(s0) + 1.3,
        w1 = half(s1) + 1.3;
      m.quad(P(s0, -w0, SEA - path.y(s0)), P(s0, w0, SEA - path.y(s0)), P(s1, w1, SEA - path.y(s1)), P(s1, -w1, SEA - path.y(s1)));
    }
  }
  yield;
}
/** Where the road leaves the ground: a beam under each edge and a pair of legs every 44 m */
function* legs(ctx, a, b) {
  for (let s = Math.ceil(a / 22) * 22; s < b; s += 22) {
    const y = path.y(s);
    if (y < 1.2) continue;
    const w = half(s),
      m = ctx.chunks.at(s).at(path.frame(s, 0, 0));
    m.set('#3a3f4a', 0, 0.1);
    for (const x of [-w - 0.75, w + 0.75]) m.box(x, -1.9, -11, 0.5, 1.9, 22.2, 't');
    if (s % 44) continue;
    // (not where the towers stand: they carry it there)
    if (PLACE.towers.some(t => Math.abs(t - s) < 30)) continue;
    m.box(0, -2.6, 0, w * 2 + 2, 0.9, 2.4, 't');
    for (const x of [-w * 0.6, w * 0.6]) m.box(x, SEA - 2 - y, 0, 2.2, y - SEA - 0.6, 2.2, 'td');
  }
  yield;
}
/** The low wall between the two ways, on the bridges only */
function* median(ctx, a, b) {
  if (!ISLE[5]) return; // no such wall today (js/wangan.js)
  const [m0, m1] = ISLE[5];
  for (let s = Math.max(m0, Math.ceil(a / 20) * 20); s < Math.min(m1, b); s += 20) {
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0)),
      l = Math.min(20, m1 - s);
    m.set('#8a8c94', 0, 0.1)
      .box(0, 0, -l / 2, 0.44, 0.5, l, 'd')
      .box(0, 0.5, -l / 2, 0.26, 0.32, l, 'd');
    for (const x of [-0.24, 0.24]) m.set('#ffb030', 1.6).box(x, 0.55, -1, 0.04, 0.12, 0.3, '');
  }
  // its two ends: a board of steady arrows, a lamp, and a row of small lights on the centre line that leads up to it
  for (const [s, dir] of [
    [m0, 1],
    [m1, -1],
  ]) {
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(path.frame(s, 0, 0, dir > 0 ? 0 : Math.PI)),
      g = ctx.glows.at(s).at(path.frame(s, 0, 0, dir > 0 ? 0 : Math.PI));
    m.set('#f2c230', 0.5).box(0, 0, -0.6, 0.9, 1.1, 1.2, 'd');
    m.set('#16141c').box(0, 1.1, 0, 1.5, 1.5, 0.16, '');
    for (const e of [-1, 1])
      for (let i = 0; i < 3; i++) m.set('#ffb030', 3.5).bar([e * 0.12, 2.3 - i * 0.42, 0.12], [e * 0.6, 1.95 - i * 0.42, 0.12], 0.1, 4);
    dot(m, 0, 2.95, 0, '#ffb030', 7, 0.34);
    halo(g, 0, 2.95, 0.4, '#ffb030', 3.2, 0.7);
    for (let d = 14; d <= 150; d += 8) m.set('#ffb030', 4).box(0, 0, d, 0.16, 0.07, 0.5, 'd');
    light(ctx.lights, path, s - dir * 6, 0, 3, { color: '#ffb030', reach: 22, power: 1.5, down: 0.6 });
  }
  yield;
}
/** A cable-stayed bridge's tower: two legs that lean together, one mast, cables down to the deck on both sides */
function tower(ctx, s) {
  const w = half(s) + 2.6,
    y = path.y(s),
    m = ctx.chunks.at(s).at(path.frame(s, 0, 0)),
    g = ctx.glows.at(s).at(path.frame(s, 0, 0)),
    TOP = 118,
    FORK = 62,
    white = '#c9d2e6';
  m.set(white, 0.16, 0.15);
  for (const e of [-1, 1]) {
    m.bar([e * (w + 4), SEA - y - 2, 0], [e * (w + 0.4), 0, 0], 4.6, 4);
    m.bar([e * (w + 0.4), 0, 0], [e * 2.2, FORK, 0], 3.6, 4);
    // lamps at its foot wash it from below
    dot(m, e * (w + 1.5), 1.2, 2.2, '#dfe8ff', 5, 0.7);
    m.set(white, 0.16, 0.15);
  }
  m.box(0, -3.4, 0, w * 2 + 6, 2.6, 4.4, '');
  m.box(0, FORK - 4, 0, 9, 4, 3.4, '');
  m.box(0, FORK, 0, 4.4, TOP - FORK, 3.6, 'd');
  m.box(0, 38, 0, w * 1.1, 2.4, 2.8, '');
  // the cables: lit a little, so that the fan reads against the sky
  m.set('#9fb4ff', 0.42);
  for (const dir of [-1, 1])
    for (let i = 1; i <= 8; i++) {
      const z = dir * (12 + i * 21.5),
        top = FORK + 6 + (i * (TOP - FORK - 10)) / 8;
      for (const e of [-1, 1]) m.bar([e * 1.6, top, 0], [e * (w - 1.1), 0.9, z], 0.2, 4);
    }
  for (const e of [-1, 1]) dot(m, e * 1.9, TOP + 0.6, 0, RED, 6, 0.9);
  halo(g, 0, TOP + 1, 0, RED, 7, 0.55);
  halo(g, 0, FORK - 2, 0, '#8fa8ff', 22, 0.14);
  light(ctx.lights, path, s, 0, 9, { color: '#cfd8ff', reach: 44, power: 1.6, down: 1 });
}
/** A sign bridge with its two boards */
const signs = (ctx, s) => gantry(ctx, s, { back: SG.out[s], out: SG.back[s] });
/** A lit board on two legs beside the road, facing whoever comes along that side */
function ad(ctx, s, side, i, h = 13) {
  const m = ctx.chunks.at(s).at(F(s, side * (half(s, side) + 16), 0, side < 0 ? 0 : Math.PI)),
    w = 17,
    hh = (w * 80) / 256;
  m.set(STEEL, 0, 0.2);
  for (const x of [-5, 5]) m.box(x, -1, 0, 0.7, h + 1, 0.7);
  m.set('#20242c').box(0, h - 0.3, -0.3, w + 0.6, hh + 0.6, 0.5, '');
  for (const turn of [0, Math.PI]) {
    m.move(0, 0, -0.3, turn);
    m.set('#ffffff', 1.5, 0, 1).sign(SG.ads[(i + (turn ? 2 : 0)) % SG.ads.length], 0, h, 0.32, w, hh);
    for (const x of [-6, 0, 6]) dot(m, x, h - 0.6, 1.4, '#fff0d0', 3, 0.35);
    m.pop();
  }
}
/** A ship: hull, deck house with lit rooms, funnel, lamps fore and aft, and what it throws on the water */
function ship(ctx, s, lat, len, yaw, col = '#3a2226') {
  const m = ctx.chunks.at(s).at(F(s, lat, SEA, yaw));
  m.set(col, 0.05, 0.2).box(0, -1, 0, len * 0.14, 8, len, 'd');
  m.set('#1c1e26').box(0, 7, -len * 0.5 + 4, len * 0.1, 1.5, 9, 'd');
  m.building(0, 7, len * 0.33, len * 0.12, 13, len * 0.16, {
    wall: '#d8dce6',
    style: 0,
    seed: (s % 97) / 97,
    bright: 1.4,
    cw: 2.6,
    fh: 2.8,
  });
  m.set('#c8453a', 0.2).cyl(0, 20, len * 0.36, 2.2, 1.9, 7, 8);
  for (const z of [-len * 0.42, -len * 0.15, len * 0.1]) dot(m, 0, 15, z, WARM, 5, 0.6);
  dot(m, 0, 28, len * 0.36, RED, 5, 0.6);
  streak(m, -len * 0.07 - 50, -len * 0.07, len * 0.33, lin(WARM), 0.5, 3);
  streak(m, len * 0.07, len * 0.07 + 40, len * 0.33, lin(WARM), 0.4, 3);
}
/** A container crane: four legs, a boom far out over the water, lamps along it */
function crane(ctx, s, lat) {
  const m = ctx.chunks.at(s).at(F(s, lat, 0, Math.PI / 2)), // its boom points away from the road
    g = ctx.glows.at(s).at(F(s, lat, 0, Math.PI / 2)),
    red = '#c8453a';
  m.set(red, 0.14, 0.1);
  for (const x of [-9, 9]) for (const z of [-13, 13]) m.box(x, -1, z, 1.6, 43, 1.6);
  m.box(0, 20, -13, 19, 1.4, 1.4, '').box(0, 20, 13, 19, 1.4, 1.4, '');
  m.box(0, 41, 0, 20, 2.2, 28, '');
  m.box(0, 43, -22, 3.2, 2.6, 96, ''); // the boom
  m.set('#e8e4dc', 0.14).box(0, 45.6, 8, 8, 6, 12, '');
  m.set(red, 0.14).bar([0, 66, 2], [0, 46, -62], 0.7).bar([0, 66, 2], [0, 46, 24], 0.7).box(0, 45, 2, 1.4, 21, 1.4, '');
  for (let z = -66; z <= 20; z += 14) dot(m, 0, 42.6, z, SODIUM, 5, 0.6);
  dot(m, 0, 66.8, 2, RED, 6, 0.8);
  halo(g, 0, 43, -30, SODIUM, 26, 0.2);
  g.set(lin(SODIUM), 0.09, 1).cyl(0, 0.2, -20, 26, 2, 42, 10, false);
}
const BOX = ['#b5443a', '#3a72a8', '#c98a35', '#4a8a6a', '#8a8f98', '#d8d4c8'];
/** Containers stacked in rows on the quay, and the tall lamps over them */
function* stacks(ctx, a, b, r) {
  for (let s = Math.max(PLACE.port[0], Math.ceil(a / 16) * 16); s < Math.min(PLACE.port[1], b); s += 16) {
    const m = ctx.chunks.at(s).at(F(s, 0, -0.45));
    for (let lat = -half(s) - 12; lat > -half(s) - 52; lat -= 3.2) {
      const n = Math.floor(r() * 4.6);
      for (let k = 0; k < n; k++) m.set(BOX[(r() * BOX.length) | 0], 0.05, 0.1).box(lat, k * 2.6, 0, 2.5, 2.58, 12.2, 'd');
    }
    if (s % 96 === 0) {
      // a lamp mast
      const g = ctx.glows.at(s).at(F(s, -half(s) - 9, 0));
      m.set(STEEL, 0, 0.2).cyl(-half(s) - 9, 0, 0, 0.35, 0.2, 27, 6, false);
      m.box(-half(s) - 9, 27, 0, 3.4, 0.5, 1.2, '');
      for (const x of [-1.2, 0, 1.2]) dot(m, -half(s) - 9 + x, 26.9, 0, SODIUM, 7, 0.6);
      g.set(lin(SODIUM), 0.12, 1).cyl(0, 0.2, 0, 15, 1, 26.6, 12, false);
      light(ctx.lights, path, s, -half(s) - 3, 12, { color: SODIUM, reach: 40, power: 1.3, down: 0.6 });
    }
    if (s % 32 === 0) yield;
  }
}
/** Sheds and offices along one side: every one lit */
function* sheds(ctx, a, b, from, to, side, r, tall = 0) {
  for (let s = Math.max(from, Math.ceil(a / 70) * 70); s < Math.min(to, b); s += 70) {
    if (r() < 0.12) continue;
    const d = 26 + r() * 30,
      wd = 22 + r() * 22,
      h = 9 + r() * 9 + (r() < tall ? 14 + r() * 30 : 0),
      at = F(s, side * (half(s, side) + d + wd / 2), -1),
      // (none where the ways to and from Daikoku pier run: it is made all the same, so that the others stay as they were)
      m = clearOf(at.elements[12], at.elements[14]) < 50 ? new Mason().at(at) : ctx.chunks.at(s).at(at);
    m.building(0, 0, 0, wd, h + 1, 44 + r() * 18, {
      wall: ['#3a3848', '#42404c', '#35394a', '#4a4450'][(r() * 4) | 0],
      style: h > 22 ? 1 + ((r() * 3) | 0) : r() < 0.5 ? 3 : 0,
      seed: r(),
      bright: 0.8 + r() * 0.6,
      cw: 3.2,
      fh: 3.4,
    });
    // a lamp over its yard
    dot(m, -side * (wd / 2 + 3), 9, 0, SODIUM, 5, 0.5);
    m.set(STEEL).cyl(-side * (wd / 2 + 3), 0, 0, 0.14, 0.1, 9, 5, false);
    if (s % 210 === 0) yield;
  }
}
/** The toll gate: a roof over all six lanes, a booth on every island, a lamp over every lane */
function toll(ctx) {
  const s = PLACE.toll,
    w = half(s),
    m = ctx.chunks.at(s).at(path.frame(s, 0, 0)),
    g = ctx.glows.at(s).at(path.frame(s, 0, 0));
  m.set('#d8dce6', 0.08, 0.2).box(0, 6.4, 0, w * 2 + 7, 1, 20, '');
  m.set('#e0562c', 0.25)
    .box(0, 6.5, 10.05, w * 2 + 7, 0.8, 0.12, '')
    .box(0, 6.5, -10.05, w * 2 + 7, 0.8, 0.12, '');
  for (const e of [-1, 1]) m.set('#9aa0ac', 0, 0.2).box(e * (w + 2.4), 0, 0, 1.2, 6.4, 3);
  for (const [, , l0, l1] of ISLE.slice(0, 5)) {
    const x = (l0 + l1) / 2,
      wd = l1 - l0;
    m.set('#9a9aa2', 0, 0.1).box(x, 0, 0, wd, 0.24, 14, 'd');
    for (const z of [-5, 5]) m.set('#c8ccd6', 0, 0.2).box(x, 0.24, z, 0.36, 6.2, 0.36);
    // the booth: a strip of window all round
    m.set('#e8e4dc', 0.1).box(x, 0.24, 0, wd - 0.04, 1.0, 3.2, 'd');
    m.set('#bfe6ff', 2.2).box(x, 1.24, 0, wd - 0.08, 0.9, 3.1, 'td');
    m.set('#e0562c', 0.2).box(x, 2.14, 0, wd, 0.3, 3.4, 'd');
    for (const z of [-6.8, 6.8]) {
      m.set('#f2c230', 0.3).cyl(x, 0.24, z, 0.22, 0.22, 0.9, 6);
      dot(m, x, 1.3, z, '#ffb030', 4, 0.26);
    }
  }
  // over each lane: a strip of light under the roof, and a steady lamp on the edge that says whose lane it is
  for (const x of [-9.5, -5.4, -1.95, 1.95, 5.4, 9.5]) {
    m.set('#fff1d0', 5).box(x, 6.3, 0, 1.1, 0.1, 13, 't');
    m.set(x < 0 ? '#40ff90' : RED, 4)
      .box(x, 5.75, 10.2, 0.7, 0.7, 0.1, '')
      .set(x > 0 ? '#40ff90' : RED, 4)
      .box(x, 5.75, -10.2, 0.7, 0.7, 0.1, '');
    g.set(lin('#fff1d0'), 0.07, 1).cyl(x, 0.1, 0, 2.6, 0.5, 6.1, 8, false);
  }
  for (const turn of [0, Math.PI]) {
    m.move(0, 0, 0, turn);
    m.set('#20242c').box(-w / 2, 7.4, 10, 15, 4.5, 0.4, '');
    m.set('#ffffff', 1.3, 0, 1).sign(SG.toll, -w / 2, 7.55, 10.24, 14.4, 4.05);
    m.pop();
  }
  for (const x of [-6, 6]) light(ctx.lights, path, s, x, 6, { color: '#fff1d0', reach: 30, power: 3, down: 1 });
}
/** One airliner into a mesher: nose towards -z */
function airliner(m, tail = '#ff8a5a') {
  m.push(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
    .set('#cfd6e4', 0.2, 0.2)
    .cyl(0, -16, 0, 1.2, 2.3, 9, 8, false)
    .cyl(0, -7, 0, 2.3, 2.3, 21, 8, false)
    .cyl(0, 14, 0, 2.3, 0.7, 8, 8)
    .pop();
  m.set('#ffe9c0', 1.1).box(0, 0.5, -2, 4.62, 0.7, 26, 'td'); // the row of windows
  m.set('#aab4c8', 0.18);
  for (const e of [-1, 1]) {
    const wing = (x, z0, z1, z2, z3, y0, y1) => {
      const a = [e * 2, y0, z0],
        b = [e * 2, y0, z1],
        c = [e * x, y1, z3],
        d = [e * x, y1, z2];
      m.quad(a, b, c, d).quad(b, a, d, c);
    };
    wing(22, -5, 3.4, 5, 7.2, -0.8, 0.9);
    wing(8, 12, 15.4, 15.6, 17.4, 0.8, 1.3);
    m.set('#8890a4', 0.16)
      .box(e * 7, -2.7, -2.4, 2, 2, 4.4, '')
      .set('#aab4c8', 0.18);
  }
  m.set(tail, 0.6).box(0, 2, 13.8, 0.4, 6.4, 4, '');
}
/** The airport: its runway runs away from the road on the left, the lights that lead a pilot in stand across the road in the water */
function* airport(ctx, a, b) {
  const RW = 3900, // the runway's line crosses the road here
    inn = s => s >= a && s < b,
    w = half(RW);
  if (inn(RW)) {
    const m = ctx.chunks.at(RW).at(F(RW, 0, 0)),
      g = ctx.glows.at(RW).at(F(RW, 0, 0)),
      flat = (x0, x1, z0, z1, y) => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    // the field itself, out past the made land beside the road, and the runway on it with its paint
    m.set('#14161c', 0, 0.2);
    flat(-2150, -290, -820, 760, -0.62);
    m.set('#23252d', 0, 0.5);
    flat(-2060, -480, -32, 32, -0.56);
    m.set('#d8d8d0', 0.25);
    for (let d = 560; d < 2000; d += 60) flat(-d - 30, -d, -0.5, 0.5, -0.5);
    for (let z = -26; z <= 26; z += 5.2) flat(-540, -505, z - 1, z + 1, -0.5);
    // the runway: edge lamps every 60 m, a green bar where it begins, red where it ends
    for (let d = 520; d <= 2020; d += 60) for (const z of [-30, 30]) dot(m, -d, 0.5, z, '#fff6e0', 4, 0.7);
    for (let z = -27; z <= 27; z += 6) (dot(m, -500, 0.5, z, '#40ff90', 4, 0.6), dot(m, -2040, 0.5, z, RED, 4, 0.6));
    for (let d = 560; d <= 1400; d += 30) dot(m, -d, 0.4, 0, '#ffffff', 2.5, 0.4);
    // the lead-in: bars of white lamps on masts, in the water on the right and on the made land on the left
    for (let d = 90; d <= 900; d += 90) {
      const y = 2.5 + d * 0.012,
        wide = d % 270 === 0;
      m.set(STEEL, 0, 0.1).cyl(w + d, SEA - 1, 0, 0.25, 0.2, y - SEA + 1, 5, false);
      m.box(w + d, y, 0, 0.3, 0.3, wide ? 23 : 9, '');
      for (let i = wide ? -3 : -1; i <= (wide ? 3 : 1); i++) dot(m, w + d, y + 0.45, i * 3.7, '#ffffff', 5, 0.5);
      halo(g, w + d, y + 0.5, 0, '#dfe8ff', 6, 0.3);
      streak(m, w + d - 30, w + d - 4, 0, lin('#dfe8ff'), 0.35, 2.4, SEA + 0.12);
    }
    for (let d = 100; d <= 440; d += 85) {
      m.set(STEEL, 0, 0.1).box(-w - d, 0, 0, 0.3, 1.6, 13, '');
      for (let z = -6; z <= 6; z += 3) dot(m, -w - d, 1.8, z, '#ffffff', 5, 0.5);
    }
    // the tower, with a ring of window and one steady red lamp
    m.set('#aeb6c6', 0.1, 0.1).cyl(-300, -1, -420, 4.6, 4, 52, 10, false);
    m.set('#bfe6ff', 2.2).cyl(-300, 51, -420, 7.5, 8.6, 4.4, 10, false);
    m.set('#2a2e3a').cyl(-300, 55.4, -420, 8.8, 5, 2.2, 10).cyl(-300, 50, -420, 6, 7.5, 1, 10);
    dot(m, -300, 59.5, -420, RED, 6, 0.9);
    halo(g, -300, 53, -420, '#9fd8ff', 16, 0.25);
    yield;
  }
  // the terminal: one long hall of glass, piers, aircraft at the gates
  for (let s = 4150; s <= 4650; s += 100) {
    if (!inn(s)) continue;
    const m = ctx.chunks.at(s).at(F(s, 0, -0.5)),
      x = -half(s) - 250;
    m.building(x, 0, 0, 46, 21, 100.5, { wall: '#3c4660', style: 2, seed: s / 977, bright: 1.5, cw: 4, fh: 5 });
    m.set('#2a2e3a').box(x, 21.5, 0, 52, 0.8, 100.5, 'd');
    m.set('#3c4660', 0.1).box(x + 46, 0, -20, 46, 9, 9);
    m.set('#bfe6ff', 1.8).box(x + 46, 4, -20, 46.2, 2.6, 9.2, 'td');
    m.push(new THREE.Matrix4().makeTranslation(x + 88, 5.4, -20).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)));
    airliner(m, ['#ff8a5a', '#5a9aff', '#ffd24a', '#40c890'][((s / 100) | 0) % 4]);
    m.pop();
    // blue lamps along the taxiway, amber over the apron
    for (let z = -50; z < 50; z += 25) dot(m, x + 150, 0.9, z, '#3a6cff', 4, 0.5);
    m.set(STEEL).cyl(x + 30, 0, 40, 0.3, 0.2, 24, 6, false);
    for (const e of [-1, 0, 1]) dot(m, x + 30 + e, 24, 40, SODIUM, 6, 0.6);
    ctx.glows
      .at(s)
      .at(F(s, x + 30, 0))
      .set(lin(SODIUM), 0.1, 1)
      .cyl(0, 0.2, 40, 16, 1, 23.6, 10, false);
    yield;
  }
  // the apron beside the road: aircraft parked for the night, a mast of lamps over each
  for (const [s, yaw, tail] of [
    [4010, 0.35, '#ffd24a'],
    [4270, -0.3, '#ff8a5a'],
    [4530, 0.3, '#5a9aff'],
  ]) {
    if (!inn(s)) continue;
    const x = -half(s) - 78,
      m = ctx.chunks.at(s).at(F(s, x, -0.5));
    m.move(0, 5.4, 0, yaw);
    airliner(m, tail);
    m.pop();
    m.set(STEEL).cyl(26, 0, 30, 0.35, 0.22, 27, 6, false);
    m.box(26, 27, 30, 0.4, 0.5, 5, '');
    for (const e of [-2, -0.7, 0.7, 2]) dot(m, 26, 26.8, 30 + e, SODIUM, 6, 0.6);
    for (let z = -60; z <= 60; z += 20) dot(m, 44, 0.9, z, '#3a6cff', 4, 0.45);
    const g = ctx.glows.at(s).at(F(s, x, -0.5));
    g.set(lin(SODIUM), 0.1, 1).cyl(26, 0.2, 30, 19, 1, 26.4, 10, false);
    halo(g, 26, 26.8, 30, SODIUM, 7, 0.5);
  }
  yield;
  // hangars with their doors open
  for (const s of [3300, 3480, 3660]) {
    if (!inn(s)) continue;
    const m = ctx.chunks.at(s).at(F(s, -half(s) - 150, -0.5, Math.PI / 2));
    m.set('#4a5060', 0.04, 0.1).box(0, 0, 0, 90, 24, 70, 'b');
    m.set('#ffdca0', 1.3).quad([-40, 0.4, 34.6], [40, 0.4, 34.6], [40, 19, 34.6], [-40, 19, 34.6]);
    m.set('#2a2e3a').box(0, 24, 0, 94, 1.4, 74);
    m.move(0, 5.4, 54, s === 3480 ? 0.5 : -0.3);
    airliner(m, s === 3480 ? '#5a9aff' : '#ff8a5a');
    m.pop();
    for (const x of [-30, 0, 30]) dot(m, x, 21, 36.2, WARM, 5, 0.7);
  }
  // a fence along the road with small red lamps: nothing taller may stand under the planes
  for (let s = Math.max(3160, Math.ceil(a / 40) * 40); s < Math.min(4700, b); s += 40) {
    const m = ctx.chunks.at(s).at(F(s, -half(s) - 6, -0.5));
    m.set('#4a5060', 0, 0.1).box(0, 0, 0, 0.12, 3, 0.12).box(0, 2.9, -20, 0.06, 0.06, 40, '').box(0, 1.5, -20, 0.06, 0.06, 40, '');
    if (s % 120 === 0) dot(m, 0, 3.2, 0, RED, 3.5, 0.3);
  }
  yield;
}
/** Three windmills on the made land before the tube: white, still, a red lamp each */
function mills(ctx, a, b) {
  for (const [s, d] of [
    [4930, 120],
    [5090, 170],
    [5250, 110],
  ]) {
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(F(s, half(s) + d, 0)),
      H = 78;
    m.set('#d0d6e2', 0.14, 0.2).cyl(0, -1, 0, 2.4, 1.3, H + 1, 9, false);
    m.box(0, H - 1.4, 1, 3, 3, 9, '');
    for (let i = 0; i < 3; i++) {
      const q = i * 2.094 + s * 0.01;
      m.bar([0, H, -3.6], [Math.sin(q) * 40, H + Math.cos(q) * 40, -3.6], 1.7, 4);
    }
    dot(m, 0, H + 2.2, 2, RED, 6, 0.8);
    halo(ctx.glows.at(s).at(F(s, half(s) + d, 0)), 0, H + 2.2, 2, RED, 6, 0.5);
  }
}
/** The tube under the water: walls, roof, two rows of sodium lamps 11 m apart, fans, a mouth at each end with its air tower */
function* tube(ctx, a, b) {
  const H = 5.9,
    BAY = 11;
  for (let s = Math.max(T0, Math.ceil(a / BAY) * BAY); s < Math.min(T1, b); s += BAY) {
    const e = Math.min(T1, s + BAY),
      m = ctx.chunks.at(s).at(I),
      w0 = half(s) + 0.55,
      w1 = half(e) + 0.55,
      n = Math.round(s / BAY);
    for (const side of [-1, 1]) {
      const q = (y0, y1) => {
        const A = P(s, side * w0, y0),
          B = P(e, side * w1, y0),
          C = P(e, side * w1, y1),
          D = P(s, side * w0, y1);
        side < 0 ? m.quad(A, B, C, D) : m.quad(B, A, D, C);
      };
      m.set('#c2b896', 0.05, 0.35);
      q(0, 1.5); // tiles
      m.set(lin(SODIUM), 0.9);
      q(1.5, 1.62); // the line that leads the eye
      m.set('#2b2a33', 0, 0.1);
      q(1.62, H);
    }
    m.set('#24232b');
    m.quad(P(s, w0, H), P(s, -w0, H), P(e, -w1, H), P(e, w1, H));
    const f = ctx.chunks.at(s).at(path.frame(s + BAY / 2, 0, 0));
    // a rib, then the lamps
    f.set('#3a3944').box(0, H - 0.5, BAY / 2 - 0.2, w0 * 2, 0.5, 0.4, 't');
    for (const x of [-w0 + 0.2, w0 - 0.2]) f.box(x, 0, BAY / 2 - 0.2, 0.4, H, 0.4, 'td');
    for (const x of [-5.5, 5.5]) f.set(lin(SODIUM), 6.5).box(x, H - 0.24, 0, 0.7, 0.14, 2.6, 't');
    if (n % 2 === 0) light(ctx.lights, path, s + BAY / 2, 0, H - 0.4, { color: SODIUM, reach: 26, power: 2.5, down: 1 });
    if (n % 10 === 0) for (const x of [-w0 + 0.12, w0 - 0.12]) f.set('#40ff90', 2.2).box(x, 2.1, 0, 0.1, 0.5, 0.9, ''); // the way out, steady green
    if (n % 20 === 7)
      for (const x of [-7.5, 7.5]) {
        f.set('#7a808c', 0, 0.3).bar([x, H - 0.95, -2.4], [x, H - 0.95, 2.4], 1.15, 8);
        f.box(x, H - 0.45, 0, 0.2, 0.45, 3.4, 't');
      }
    if (n % 6 === 0) yield;
  }
  // the mouths
  for (const [s, yaw] of [
    [T0, 0],
    [T1, Math.PI],
  ]) {
    if (s < a || s >= b) continue;
    const w = half(s) + 0.55,
      m = ctx.chunks.at(s).at(path.frame(s, 0, 0, yaw)),
      g = ctx.glows.at(s).at(path.frame(s, 0, 0, yaw));
    m.set('#3a3d4a', 0.03, 0.1);
    for (const e of [-1, 1]) m.box(e * (w + 9), -5, -15, 18, 19, 30);
    m.box(0, H, -15, w * 2, 14 - H, 30, '');
    // louvres with light behind them, the name over our own side
    for (let y = 8.2; y < 13; y += 1.1) m.set('#ffcf8a', 1.4).box(w * 0.5, y, 0.06, w * 0.8, 0.34, 0.1, '');
    m.set('#ffffff', 1.3, 0, 1).sign(SG.tube, -w * 0.5, 7.2, 0.08, 17, 4.8);
    m.set(lin(SODIUM), 3).box(0, H - 0.12, 0.3, w * 2, 0.12, 0.3, '');
    // the air tower beside it
    m.set('#4a4e5c', 0.04, 0.1).box(-w - 26, -5, -34, 15, 57, 15);
    for (let y = 30; y < 50; y += 2.2) m.set('#ffcf8a', 1.2).box(-w - 26, y, -26.4, 11, 0.6, 0.1, '');
    for (const x of [-6.5, 6.5]) dot(m, -w - 26 + x, 52.6, -34, RED, 6, 0.8);
    halo(g, -w - 26, 52.6, -34, RED, 7, 0.45);
    g.set(lin(SODIUM), 0.2, 1).cyl(0, 0.2, 6, 16, 3, 7, 10, false);
  }
}
/** The refinery: columns hung with lamps, pipes on trestles along the road, tanks, striped chimneys, two flares */
function* works(ctx, a, b) {
  const [W0, W1] = PLACE.works;
  for (let s = Math.max(W0, Math.ceil(a / 12) * 12); s < Math.min(W1, b); s += 12) {
    // pipes beside the road on the left, a lamp under every fourth trestle
    const x = -half(s) - 7,
      m = ctx.chunks.at(s).at(F(s, 0, -0.5));
    m.set('#4a505c', 0, 0.2)
      .box(x, 0, 0, 0.3, 6.4, 0.3)
      .box(x - 4, 0, 0, 0.3, 6.4, 0.3)
      .box(x - 2, 5.2, 0, 4.6, 0.25, 0.3, '');
    m.set('#8a8f98', 0.03, 0.35)
      .box(x - 0.9, 5.45, -6, 0.7, 0.7, 12.1, '')
      .box(x - 3.1, 5.45, -6, 0.5, 0.5, 12.1, '');
    m.set('#c98a35', 0.05, 0.3).box(x - 2, 6.2, -6, 0.4, 0.4, 12.1, '');
    if (s % 48 === 0) {
      dot(m, x - 2, 5, 0, WARM, 5, 0.4);
      ctx.glows
        .at(s)
        .at(F(s, x - 2, -0.5))
        .set(lin(WARM), 0.1, 1)
        .cyl(0, 0.2, 0, 5, 0.4, 4.7, 8, false);
    }
    if (s % 120 === 0) yield;
  }
  // the plant: whatever stands at s is drawn from the same numbers on every visit
  const q = rng(4407);
  let made = 0;
  for (let s = W0 + 30; s < W1 - 20; s += 27) {
    if (made && made % 4 === 0) (yield, made++);
    const side = q() < 0.62 ? -1 : 1,
      d = 30 + q() * q() * 170,
      kind = q(),
      hgt = 34 + q() * 44,
      seed = q();
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(F(s, side * (half(s, side) + d), -0.5)),
      g = ctx.glows.at(s).at(F(s, side * (half(s, side) + d), -0.5));
    made++;
    // (what makes a refinery at night: small lamps everywhere, on stairs, valves and walkways)
    for (let i = 0; i < 11; i++) {
      const u = ((seed * 977 + i * 0.618) % 1) * 2 - 1,
        v = ((seed * 613 + i * 0.382) % 1) * 2 - 1;
      dot(m, u * 26, 2.5 + ((i * 5) % 17), v * 13, i % 5 === 4 ? '#bfe6ff' : i % 3 ? WARM : SODIUM, 4, 0.34);
    }
    if (kind < 0.5) {
      // a column: platforms every 9 m, a lamp on each towards the road and two round its sides
      const rad = 1.8 + seed * 2;
      m.set('#8f97a3', 0.07, 0.3).cyl(0, 0, 0, rad, rad, hgt, 9, false).cyl(0, hgt, 0, rad, 0.4, 2.4, 9);
      for (let y = 8; y < hgt; y += 9) {
        m.set('#4a505c', 0, 0.1).cyl(0, y, 0, rad + 1.3, rad + 1.3, 0.25, 9);
        dot(m, -side * (rad + 1.2), y + 1.9, 0, WARM, 5, 0.42);
        dot(m, 0, y + 1.9, rad + 1.2, WARM, 4, 0.36);
        dot(m, 0, y + 1.9, -rad - 1.2, WARM, 4, 0.36);
      }
      // a smaller one beside it, and the frame that holds both
      m.set('#7a828e', 0.06, 0.3).cyl(rad + 5, 0, 3, 1.3, 1.3, hgt * 0.6, 7);
      m.set('#4a505c')
        .box(rad + 2.4, hgt * 0.3, 1.5, 5, 0.3, 0.3, '')
        .box(rad + 2.4, hgt * 0.55, 1.5, 5, 0.3, 0.3, '');
      for (let y = 6; y < hgt * 0.6; y += 7) dot(m, rad + 5, y, 4.5, '#dfe8ff', 4, 0.34);
      halo(g, 0, hgt * 0.5, 0, WARM, hgt * 0.42, 0.1);
    } else if (kind < 0.78) {
      // a tank: a ring of lamps round its rim, a band of colour
      const rad = 11 + seed * 9,
        h = 12 + seed * 6;
      m.set('#c4c8d0', 0.09, 0.25).cyl(0, 0, 0, rad, rad, h, 16, false).cyl(0, h, 0, rad, 0.5, 1.6, 16);
      m.set('#e0562c', 0.14).cyl(0, h - 2.2, 0, rad + 0.04, rad + 0.04, 1.1, 16, false);
      for (let i = 0; i < 8; i++) dot(m, Math.sin(i * 0.785) * (rad + 0.3), h + 0.5, Math.cos(i * 0.785) * (rad + 0.3), WARM, 4, 0.4);
    } else if (kind < 0.9) {
      // gas in balls on legs
      for (const z of [-13, 13]) {
        m.set('#d0d4dc', 0.1, 0.3).geo(new THREE.SphereGeometry(8.5, 10, 7), new THREE.Matrix4().makeTranslation(0, 11.5, z));
        for (const e of [-1, 1])
          m.set('#4a505c')
            .box(e * 5.5, 0, z, 0.5, 9, 0.5)
            .box(0, 0, z + e * 5.5, 0.5, 9, 0.5);
        dot(m, 0, 20.4, z, RED, 5, 0.5);
        dot(m, -side * 8.8, 11.5, z, WARM, 4, 0.4);
      }
    } else {
      // a chimney in red and white, lamps half way up and on top
      const H = 96 + seed * 40;
      for (let i = 0; i < 6; i++)
        m.set(i % 2 ? '#e8e4dc' : '#c8453a', 0.16, 0.1).cyl(0, (i * H) / 6, 0, 3.4 - i * 0.3, 3.1 - i * 0.3, H / 6, 9, false);
      for (const y of [H * 0.5, H]) for (const e of [-1, 1]) dot(m, e * 2.6, y, 0, RED, 6, 0.8);
      halo(g, 0, H, 0, RED, 8, 0.5);
    }
  }
  // two bridges of pipes over the road, a row of lamps under each
  for (const s of [7520, 7980]) {
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(F(s, 0, -0.5)),
      g = ctx.glows.at(s).at(F(s, 0, -0.5)),
      w = half(s) + 3.2;
    for (const e of [-1, 1])
      m.set('#4a505c', 0, 0.2)
        .box(e * w, 0, -1.6, 0.5, 10.6, 0.5)
        .box(e * w, 0, 1.6, 0.5, 10.6, 0.5)
        .bar([e * w, 3, -1.6], [e * w, 9, 1.6], 0.2)
        .bar([e * w, 9, -1.6], [e * w, 3, 1.6], 0.2);
    m.box(0, 9.2, -1.6, w * 2, 0.4, 0.4, '').box(0, 9.2, 1.6, w * 2, 0.4, 0.4, '');
    m.set('#8a8f98', 0.03, 0.35)
      .box(0, 9.7, -0.8, w * 2 + 1, 0.8, 0.8, '')
      .box(0, 9.7, 0.5, w * 2 + 1, 0.6, 0.6, '');
    m.set('#c98a35', 0.05, 0.3).box(0, 10.6, 0, w * 2 + 1, 0.45, 0.45, '');
    for (let x = -w + 2.6; x <= w - 2; x += 3.5) {
      dot(m, x, 9, 0, SODIUM, 6, 0.36);
      halo(g, x, 9, 0, SODIUM, 1.5, 0.5);
    }
    light(ctx.lights, path, s, 0, 8.6, { color: SODIUM, reach: 26, power: 1.6, down: 0.7 });
  }
  // two flares: a tall thin stack with a steady flame, and its glow
  for (const [s, d] of [
    [7250, -210],
    [8120, 190],
  ]) {
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(F(s, d, -0.5)),
      g = ctx.glows.at(s).at(F(s, d, -0.5));
    m.set('#5a5f6a', 0.05, 0.1).cyl(0, 0, 0, 1.1, 0.7, 84, 6, false);
    for (const e of [-1, 1]) m.bar([e * 14, 0, 0], [0, 50, 0], 0.3).bar([0, 0, e * 14], [0, 50, 0], 0.3);
    m.set('#ffb040', 7).cyl(0, 84, 0, 1.5, 0.1, 9, 7, false);
    m.set('#fff0a0', 9).cyl(0, 84, 0, 0.8, 0.1, 5, 6, false);
    halo(g, 0, 88, 0, '#ff9a3a', 46, 0.5);
    halo(g, 0, 88, 0, '#ffd27a', 14, 0.9);
  }
  yield;
}
/** Yokohama across the water on the right: towers, the tall one, the big wheel, old brick sheds on the pier, all doubled in the sea */
function* yokohama(ctx, a, b) {
  const q = rng(8121),
    [C0, C1] = PLACE.city;
  for (let i = 0; i < 64; i++) {
    const s = C0 - 500 + q() * (C1 - C0 + 900),
      d = 330 + q() * q() * 900,
      wd = 26 + q() * 34,
      h = 36 + q() * q() * 150,
      st = (q() * 5) | 0,
      seed = q(),
      br = 1 + q() * 0.7;
    if (s < a || s >= b) continue;
    const m = ctx.chunks.at(s).at(F(s, half(s) + d, SEA));
    m.building(0, 0, 0, wd, h, wd * (0.7 + seed * 0.6), {
      wall: ['#2e2c3c', '#343246', '#2a3040', '#3a3448'][(seed * 4) | 0],
      style: st,
      seed,
      bright: br,
      cw: 3.4,
      fh: 3.8,
    });
    if (h > 110) dot(m, 0, h + 1.6, 0, RED, 6, 1);
    if (i % 3 === 0) streak(m, -d * 0.5, -wd, 0, lin(['#ffd9a0', '#9fd8ff', '#ff8ab0'][i % 9 === 0 ? 2 : i % 2]), 0.32, wd * 0.5);
    if (i % 6 === 5) yield;
  }
  const at = (s, d, yaw = 0) => [ctx.chunks.at(s).at(F(s, half(s) + d, SEA, yaw)), ctx.glows.at(s).at(F(s, half(s) + d, SEA, yaw))];
  if (a <= 11900 && b > 11900) {
    // the tall one: three steps, a crown of light
    const [m, g] = at(11900, 520);
    m.building(0, 0, 0, 62, 150, 62, { wall: '#343a52', style: 2, seed: 0.31, bright: 1.5, cw: 3.4, fh: 3.8 });
    m.building(0, 150, 0, 50, 80, 50, { wall: '#343a52', style: 2, seed: 0.62, bright: 1.5, cw: 3.4, fh: 3.8 });
    m.building(0, 230, 0, 38, 52, 38, { wall: '#343a52', style: 2, seed: 0.12, bright: 1.6, cw: 3.4, fh: 3.8 });
    m.set('#ffe9c0', 3).box(0, 283, 0, 39, 1.6, 39, 'd');
    for (const e of [-1, 1]) for (const f of [-1, 1]) dot(m, e * 18, 286, f * 18, RED, 7, 1.4);
    halo(g, 0, 286, 0, RED, 16, 0.5);
    streak(m, -470, -40, 0, lin('#ffe9c0'), 0.45, 18);
  }
  if (a <= 12250 && b > 12250) {
    // the big wheel: a ring of steady lamps in two colours, a disc of light at its hub
    const [m, g] = at(12250, 300, Math.PI / 2),
      R = 52,
      Y = 62;
    for (let i = 0; i < 48; i++) {
      const p = (i * Math.PI) / 24,
        n = ((i + 1) * Math.PI) / 24;
      m.set('#c9d2e6', 0.3).bar([Math.sin(p) * R, Y + Math.cos(p) * R, 0], [Math.sin(n) * R, Y + Math.cos(n) * R, 0], 0.7);
      dot(m, Math.sin(p) * R, Y + Math.cos(p) * R, 0.6, i % 2 ? '#ff6ab0' : '#6ad8ff', 6, 1.5);
      if (i % 4 === 0) m.set('#8fa8ff', 0.5).bar([0, Y, 0], [Math.sin(p) * R, Y + Math.cos(p) * R, 0], 0.3);
    }
    m.set('#ffe9c0', 4)
      .push(new THREE.Matrix4().makeTranslation(0, Y, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)))
      .cyl(0, -0.6, 0, 6, 6, 1.2, 12)
      .pop();
    for (const e of [-1, 1]) m.set('#c9d2e6', 0.2).bar([e * 26, 0, 0], [0, Y, 0], 1.6);
    halo(g, 0, Y, 0, '#c08aff', R * 1.5, 0.2);
    streak(m, -30, 30, 150, lin('#c08aff'), 0.4, 190);
  }
  if (a <= 12480 && b > 12480) {
    // the hotel like a sail
    const [m] = at(12480, 400);
    for (let i = 0; i < 7; i++)
      m.building(i * 3.2 - 10, i * 19, 0, 54 - i * 6.4, 19, 30, {
        wall: '#3a3448',
        style: 4,
        seed: 0.2 + i * 0.1,
        bright: 1.6,
        cw: 3,
        fh: 3.2,
      });
    dot(m, 9, 135, 0, RED, 6, 1);
    streak(m, -330, -30, 0, lin('#ffd9a0'), 0.4, 12);
  }
  // old brick sheds on the pier, lit warm from below
  for (const s of [11500, 11640]) {
    if (s < a || s >= b) continue;
    const [m] = at(s, 170);
    m.set('#2a2e3a').box(0, -2, 0, 60, 6.2, 150, 'd');
    m.building(0, 4.2, 0, 26, 13, 120, { wall: '#6a3a30', style: 3, seed: s / 31, bright: 1.3, cw: 4, fh: 4.2, roof: '#2a1c1c' });
    for (let z = -50; z <= 50; z += 25) dot(m, -15.5, 5.4, z, '#ffcf8a', 5, 0.5);
    streak(m, -150, -32, 0, lin('#ffcf8a'), 0.35, 60);
  }
  yield;
}
/** Where the way off to Daikoku pier leaves: its loops stand out there, and a board names it (the lane itself: js/districts/daikoku.js) */
function daikoku(ctx, a, b) {
  const s = PLACE.daikoku;
  if (s < a || s >= b) return;
  const m = ctx.chunks.at(s).at(F(s, -half(s) - 150, -0.5)),
    g = ctx.glows.at(s).at(F(s, -half(s) - 150, -0.5));
  // two rings of road one over the other, on legs
  for (const [R, y] of [
    [74, 9],
    [60, 18],
  ])
    for (let i = 0; i < 40; i++) {
      const p = (i * Math.PI) / 20,
        n = ((i + 1) * Math.PI) / 20,
        A = [Math.sin(p) * R, y, Math.cos(p) * R],
        B = [Math.sin(n) * R, y, Math.cos(n) * R];
      m.set('#5a5f6a', 0.03, 0.1).bar(A, B, 1.5, 4);
      m.bar([A[0] * 1.13, y, A[2] * 1.13], [B[0] * 1.13, y, B[2] * 1.13], 1.5, 4);
      if (i % 5 === 0) m.set('#4a4e5a').box(A[0] * 1.06, -1, A[2] * 1.06, 2, y + 0.4, 2, 'td');
      if (i % 4 === 0) {
        dot(m, A[0] * 1.2, y + 8, A[2] * 1.2, SODIUM, 6, 0.6);
        m.set(STEEL).cyl(A[0] * 1.2, y, A[2] * 1.2, 0.14, 0.1, 8, 5, false);
      }
    }
  halo(g, 0, 22, 0, SODIUM, 80, 0.07);
  // the board, and a row of blocks where the lane will leave
  const f = ctx.chunks.at(s - 220).at(F(s - 220, -half(s - 220) - 3.4, 0));
  f.set(STEEL, 0, 0.2).box(0, 0, 0, 0.4, 9, 0.4);
  f.set('#20242c').box(0, 4.3, -0.25, 9.4, 3.9, 0.3, '');
  f.set('#ffffff', 1.3, 0, 1).sign(SG.daikoku, 0, 4.5, 0.02, 9, 3.4);
}
/** The far end: what comes after the tunnel, for those who drive on */
function roadEnd(ctx, a, b) {
  const s = PLACE.shut - 30;
  if (s < a || s >= b) return;
  const f = path.frame(s, -half(s, -1) - 2.7, 0),
    m = ctx.chunks.at(s).at(f);
  m.set(STEEL, 0, 0.2);
  for (const x of [-2, 2]) m.box(x, -0.5, -0.15, 0.2, 6, 0.2);
  m.set('#20242c').box(0, 3.2, -0.2, 6.3, 2, 0.16, '');
  m.set('#ffffff', 1.1, 0, 8).sign(SG.coast, 0, 3.3, -0.08, 6.1, 1.72);
  light(ctx.lights, path, s - 4, -half(s, -1) - 1, 6.4, { color: '#fff0d0', reach: 13, power: 1, down: 0.3 });
}
/** The blocks across it in an event, with steady amber lamps */
function shutEnd(m) {
  const w = half(PLACE.shut);
  m.at(path.frame(PLACE.shut + 1.3, 0, 0));
  for (let x = -w + 0.9, i = 0; x < w - 0.5; x += 1.9, i++) {
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.2, 0.1).box(x, 0, 0, 1.8, 1, 0.9);
    if (i % 2) dot(m, x, 1.16, 0, '#ffb030', 5, 0.3);
  }
}

const OUT = [0.9, 3, 12, 40, 110, 300]; // the columns of the land (js/districts/far.js)
/** How high the land lies d metres out from the wall */
function ground(s, side, d) {
  const r = shape(s, side);
  let k = 0;
  while (k < OUT.length - 2 && d > OUT[k + 1]) k++;
  return lerp(height(s, side, k, r), height(s, side, k + 1, r), clamp((d - OUT[k]) / (OUT[k + 1] - OUT[k]), 0, 1));
}
/** The hills the two end tunnels go into: houses up the slope, every one with a light on, a mast on top */
function* hills(ctx, a, b) {
  const q = rng(977);
  for (const [from, to] of [
    [330, 640],
    [L - 900, L - 300],
  ])
    for (let s = from; s < to; s += 13) {
      const side = q() < 0.5 ? -1 : 1,
        d = 16 + q() * q() * 200,
        wd = 7 + q() * 7,
        h = 5 + q() * 6 + (q() < 0.12 ? 12 : 0),
        seed = q(),
        y = ground(s, side, d);
      if (s < a || s >= b || shape(s, side) < 0.25) continue;
      // none on the slip road, nor right beside it
      const at = path.pos(s, side * (half(s, side) + d)),
        q0 = project(X.rh.path, at.x, at.z, X.rh.len / 2, X.rh.len, {});
      if (q0.s > X.cover[1] - X.uh - 20 && Math.abs(q0.lat) < 18) continue;
      const m = ctx.chunks.at(s).at(F(s, side * (half(s, side) + d), y - 2));
      m.building(0, 0, 0, wd, h + 2, wd * (0.8 + seed * 0.6), {
        wall: ['#2e2c3c', '#3a3448', '#2a3040'][(seed * 3) | 0],
        style: (seed * 5) | 0,
        seed,
        bright: 1.1 + seed * 0.6,
        cw: 2.4,
        fh: 2.7,
      });
      if (seed > 0.7) dot(m, 0, h + 5, 0, SODIUM, 5, 0.5);
      if (((s - from) / 13) % 8 === 7) yield;
    }
  for (const [s, side, d] of [
    [420, 1, 150],
    [L - 420, -1, 170],
    [L - 520, 1, 120],
  ]) {
    if (s < a || s >= b) continue;
    // a mast in red and white with steady lamps
    const m = ctx.chunks.at(s).at(F(s, side * (half(s, side) + d), ground(s, side, d) - 1));
    for (let i = 0; i < 6; i++) m.set(i % 2 ? '#e8e4dc' : '#c8453a', 0.2).cyl(0, i * 9, 0, 1.3 - i * 0.18, 1.12 - i * 0.18, 9, 5, false);
    for (const y of [27, 54.4]) dot(m, 0, y, 0, RED, 6, 0.8);
    halo(ctx.glows.at(s).at(F(s, side * (half(s, side) + d), ground(s, side, d) - 1)), 0, 54.4, 0, RED, 6, 0.5);
  }
  yield;
}

/** What stands along one part of the road, from a to b */
function* part(ctx, a, b) {
  const r = rng(71 + Math.round(a)),
    inn = s => s >= a && s < b;
  yield* sea(ctx, a, b);
  yield* legs(ctx, Math.max(a, HIGH[0]), Math.min(b, HIGH[1]));
  yield* median(ctx, a, b);
  for (const s of PLACE.gantries) if (inn(s)) signs(ctx, s);
  for (const s of PLACE.towers)
    if (inn(s)) {
      tower(ctx, s);
      yield;
    }
  // harbour: sheds on the right all the way to the toll gate, quay and cranes on the left
  yield* sheds(ctx, a, b, 760, 2240, 1, r, 0.25);
  yield* sheds(ctx, a, b, 2420, 2700, 1, r, 0.6);
  yield* sheds(ctx, a, b, 2420, 2700, -1, r, 0.3);
  yield* stacks(ctx, a, b, r);
  for (const s of [1340, 1540, 1760, 1960]) if (inn(s)) crane(ctx, s, -half(s) - 86);
  for (const [s, lat, len, yaw] of [
    [1150, -230, 150, 0.2],
    [1650, -175, 210, 0],
    [2880, 260, 170, 1.2],
    [2940, -420, 120, 0.4],
    [8900, -380, 190, 0.5],
    [9800, 520, 160, 1.9],
    [10480, -460, 230, 0.3],
    [11020, -300, 140, 2.6],
    [12050, -340, 200, 0.1],
  ])
    if (inn(s)) ship(ctx, s, lat, len, yaw, ['#3a2226', '#1e2a3c', '#2c2c34'][s % 3]);
  yield;
  if (inn(PLACE.toll)) toll(ctx);
  for (const [s, side, i] of [
    [960, 1, 1],
    [2560, 1, 0],
    [2640, -1, 2],
    [4780, -1, 4],
    [6600, 1, 3],
    [8480, -1, 0],
    [12760, 1, 2],
    [13200, -1, 1],
    [13500, 1, 4],
  ])
    if (inn(s)) ad(ctx, s, side, i);
  yield* airport(ctx, a, b);
  mills(ctx, a, b);
  yield* tube(ctx, a, b);
  yield* works(ctx, a, b);
  yield* yokohama(ctx, a, b);
  daikoku(ctx, a, b);
  if (PLACE.daikoku >= a && PLACE.daikoku < b) yield* upThere(W, ctx); // the lane off to the pier and the one back from it
  // the last stretch: yards and sheds on both sides up to the hill
  yield* sheds(ctx, a, b, 12720, L - 960, 1, r, 0.4);
  yield* sheds(ctx, a, b, 13060, L - 960, -1, r, 0.4);
  roadEnd(ctx, a, b);
  yield* hills(ctx, a, b);
}

// ---------------------------------------------------------------- the planes that come in over the road
const FLY = { from: [3900, 3600, 318], down: [3900, -640, 8.1], end: [3900, -1900, 8.1], speed: 74, size: 1.5 }; // big ones, so that they read from the road
function planes(w, ctx) {
  const pm = new Mason(),
    gm = new Mason();
  airliner(pm);
  // lamps: red and green at the wing tips, white at the tail, two landing lamps that blind
  dot(pm, -22, 1, 6, RED, 7, 0.6);
  dot(pm, 22, 1, 6, '#40ff80', 7, 0.6);
  dot(pm, 0, 8.6, 15, '#ffffff', 6, 0.5);
  for (const e of [-3, 3]) {
    dot(pm, e, -1, -10, '#fff6e0', 9, 0.7);
    halo(gm, e, -1, -10, '#fff6e0', 11, 0.9);
  }
  halo(gm, -22, 1, 6, RED, 5, 0.6);
  halo(gm, 22, 1, 6, '#40ff80', 5, 0.6);
  const body = pm.build(),
    glow = gm.build(),
    V = (s, lat, y) => path.pos(s, lat, y - path.y(s)).clone(),
    A = V(...FLY.from),
    B = V(...FLY.down),
    C = V(...FLY.end),
    Ta = A.distanceTo(B) / FLY.speed,
    Tb = B.distanceTo(C) / FLY.speed,
    list = [0, 0.25, 0.5, 0.75].map(k => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(body, ctx.mat), new THREE.Mesh(glow, ctx.glow));
      g.children[1].renderOrder = 10;
      g.position.copy(A);
      g.scale.setScalar(FLY.size);
      g.lookAt(2 * A.x - C.x, A.y, 2 * A.z - C.z); // its nose is local -z
      g.visible = false;
      w.group.add(g);
      return { g, k };
    });
  return (t, s) => {
    const near = s > 1400 && s < 6400;
    for (const p of list) {
      p.g.visible = near;
      if (!near) continue;
      const u = ((t / (Ta + Tb) + p.k) % 1) * (Ta + Tb);
      u < Ta ? p.g.position.lerpVectors(A, B, u / Ta) : p.g.position.lerpVectors(B, C, (u - Ta) / Tb);
    }
  };
}

let rm = null,
  W = null; // the world being built, for the parts that come after the first
/** Once the first part stands: where the slip road comes in, the planes, and what is hidden when it is far off */
function* done(w, ctx) {
  W = w;
  // the slip road's own walls, lamps, covered bend and boards, as at its other end on Odaiba
  const e = buildEnd(X, 'h', path, () => false, (rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } }))),
    shut = new THREE.Group(),
    last = new THREE.Group(),
    m = new Mason(),
    n = new Mason();
  // in an event nobody comes this way: a row of blocks across the lane, steady amber on each
  for (let i = 0; i < 4; i++) {
    m.at(path.frame(X.n + 1.6, -9.3 - i * 2.15, 0));
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
    m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
  }
  shut.add(m.mesh(ctx.mat));
  shut.visible = false;
  // and across the whole road before the tunnel to the coast (inside a group: js/worlds.js shows every top object of a part)
  shutEnd(n);
  const blocks = n.mesh(ctx.mat);
  blocks.visible = false;
  last.add(blocks);
  yield;
  const core = yield* hollowing(w.group, X, X.rh, w.rms);
  w.owns.push(core); // (its shorter lists)
  w.group.add(e.group, shut, last);
  w.owns.push(e.atlas.tex);
  // its lamps in the open count among the road's own; those under the cover only while you are in there
  const Q = {},
    under = [];
  for (const l of e.lights) {
    if (project(X.rh.path, l.x, l.z, X.rh.len / 2, X.rh.len, Q).s < X.cover[1] - X.uh - 2) under.push(l);
    else {
      l.s = project(path, l.x, l.z, X.n, 170, Q).s;
      w.lights.push(l);
    }
  }
  w.lights.sort((a, b) => a.s - b.s);
  w.rms.push(e.rm);
  w.ends = [{ X, R: X.rh, group: e.group, deep: e.deep, rm: e.rm, lights: under, core, gap: { on: v => (shut.visible = !v) } }];
  w.rms.push(...upRoads()); // the surfaces of Daikoku's two lanes: their ends are built with the last part
  // what stands more than three kilometres off along the road is not drawn: fourteen kilometres are too many at once
  let was = -1e9;
  const far = [],
    take = list => {
      for (const o of list) if (o.userData.at != null) far.push(o);
      was = -1e9;
    };
  take(w.group.children);
  w.added = take;
  const fly = planes(w, ctx);
  w.live.update = (dt, t, { s }) => {
    fly(t, s);
    blocks.visible = !road.open();
    if (Math.abs(s - was) < 60) return;
    was = s;
    for (const o of far) o.visible = Math.abs(o.userData.at - s) < 3300;
  };
}

const DRESS = {
  shape,
  tone,
  height,
  base,
  parts: [
    [TUN, 2000],
    [2000, 4200],
    [4200, 6600],
    [6600, 9000],
    [9000, 11400],
    [11400, L - TUN],
  ],
  lamps: [
    [TUN + 20, PLACE.toll - 24, { gap: 56 }],
    [PLACE.toll + 24, T0 - 8, { gap: 56 }],
    [T1 + 8, L - TUN - 14, { gap: 56, skip: inWay }],
  ],
  // no wall of the road's own where the slip lane has one further out, nor in the tube
  open: (s, side) => (side < 0 && s > X.n - 2 && s < X.z0 + 2) || (s >= T0 - 1 && s < T1) || openAt(s, side),
  first,
  part,
  done,
};
/** The steps that build it: js/worlds.js takes one a frame */
export const wanganSteps = () => farSteps(PLACES[WANGAN], DRESS);
/** Its road shaders on small pieces, for the start of the campaign */
export function wanganSample() {
  const g = sample(PLACES[WANGAN], DRESS),
    o = g.children[0].clone();
  o.material = rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } });
  g.add(o);
  return g;
}
