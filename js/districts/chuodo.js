// The Chuo Expressway (di 6): what stands along it. The road itself, its tunnels, walls, lamps and land are made by
// js/districts/far.js from the data in js/chuodo.js; here are its hills and valleys, woods, the houses at the edge of the city,
// the sign bridges, the noise walls and the end of the road, where the next part of the map will go on.
import { THREE, Atlas, lin, rng, clamp } from '../kit.js';
import { TUN } from '../road.js';
import { PLACES } from '../places.js';
import { CHUODO, PLACE, path, half } from '../chuodo.js';
import { farSteps, sample, board, gantry, landY, noise } from './far.js';

const L = path.len,
  OUT = L - TUN, // the mouth of the tunnel to the city
  lerp = (a, b, t) => a + (b - a) * t,
  ease = t => t * t * (3 - 2 * t);
// which way the land lies beside the road, from its far end to the city: [s, left, right], 1 rises, -1 falls away
const SHAPE = [
  [0, 1, 1],
  [470, 1, 1],
  [620, 0.9, -0.8], // the long hill: the mountain on one side, the valley on the other
  [1450, 0.9, -0.8],
  [1700, 0.3, 0.3],
  [1950, 0.85, 0.85], // the crest runs through a cutting
  [2650, 0.85, 0.85],
  [2950, -0.7, 0.7],
  [3650, -0.7, 0.7],
  [3950, -1, -1], // the valley
  [4250, -1, -1],
  [4500, 0.15, -0.3],
  [5300, 0.1, 0.1],
  [5600, 0, 0], // level ground at the edge of the city
  [OUT - 170, 0, 0],
  [OUT - 50, 1, 1],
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
const WOOD = lin('#0d1a13'),
  GRASS = lin('#16241a'),
  FIELD = lin('#1b2319'),
  LOT = lin('#1d1c23'),
  BANK = lin('#23262a');
/** The colour of the land: banks by the road, woods where it rises, fields where it is level, yards near the city */
function tone(s, side, k, r) {
  const town = ease(clamp((s - 5200) / 500, 0, 1)),
    far = k > 2 ? (r > 0.3 ? WOOD : FIELD) : GRASS,
    base = k < 2 ? BANK : far,
    v = 0.75 + 0.5 * noise(s / 31 + k * 3.1, side + 5);
  return base.map((c, i) => lerp(c, LOT[i], town * (k > 1 ? 0.7 : 0)) * v);
}
/** Height of the land d metres beyond the wall, against the road */
function landAt(s, side, d) {
  const D = [0.9, 3, 12, 40, 110, 300],
    r = shape(s, side);
  let k = 0;
  while (k < D.length - 2 && d > D[k + 1]) k++;
  return lerp(landY(s, side, k, r), landY(s, side, k + 1, r), clamp((d - D[k]) / (D[k + 1] - D[k]), 0, 1));
}

/** Noise walls: a concrete foot, panels that let the sky through, a post every 8 m */
function* noiseWalls(ctx, stretches) {
  const I = new THREE.Matrix4();
  for (const [from, to, sides] of stretches)
    for (let a = from; a < to; a += 8) {
      const b = Math.min(to, a + 8),
        m = ctx.chunks.at(a);
      for (const side of sides) {
        const p = (q, y) => {
            const v = path.pos(q, side * (half(q, side) + 0.44), y);
            return [v.x, v.y, v.z];
          },
          face = (y0, y1, col, emit = 0, gloss = 0) => {
            const q = [p(a, y0), p(b, y0), p(b, y1), p(a, y1)];
            m.at(I).set(col, emit, gloss);
            side > 0 ? m.quad(q[1], q[0], q[3], q[2]) : m.quad(...q);
          },
          odd = Math.round(a / 8) % 2;
        face(1.02, 2.5, odd ? '#4a545c' : '#444e56');
        face(2.5, 2.62, '#8a929a', 0, 0.3);
        face(2.62, 4.3, odd ? '#3c5560' : '#42606a', 0.07, 0.5); // glass: a little of the sky's light
        face(4.3, 4.44, '#9aa2aa', 0, 0.3);
        m.at(path.frame(a, side * (half(a, side) + 0.5), 0))
          .set('#5a626c', 0, 0.2)
          .box(0, 1.02, 0, 0.2, 3.5, 0.24);
      }
      if (Math.round(a / 8) % 30 === 29) yield;
    }
}

/** Where the road stops for now: blocks right across, steady amber lamps, a board, and the tunnel mouth behind boarded up */
function roadEnd(ctx) {
  const s = PLACE.shut,
    w = half(s),
    m = ctx.chunks.at(s).at(path.frame(s - 1.3, 0, 0, Math.PI)), // local +z now faces a driver coming up the road
    big = ctx.atlas.draw(256, 96, c => {
      const say = (t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size));
      c.fillStyle = '#16141c';
      c.fillRect(0, 0, 256, 96);
      c.fillStyle = '#f2c230';
      c.fillRect(3, 3, 250, 90);
      // chevrons along the foot
      c.fillStyle = '#16141c';
      for (let x = -8; x < 256; x += 24) {
        c.beginPath();
        c.moveTo(x, 93);
        c.lineTo(x + 12, 93);
        c.lineTo(x + 24, 77);
        c.lineTo(x + 12, 77);
        c.fill();
      }
      say('この先 工事中', 128 - Atlas.measure('この先 工事中', 32) / 2, 10, 32, '#16141c');
      say('Road ends here', 128 - Atlas.measure('Road ends here', 16) / 2, 50, 16, '#16141c');
    }),
    hoard = ctx.atlas.draw(256, 96, c => {
      const say = (t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size));
      c.fillStyle = '#d8d4c8';
      c.fillRect(0, 0, 256, 96);
      // steel sheets with their seams, a green band, rust at the foot
      for (let x = 0; x < 256; x += 16) {
        c.fillStyle = x % 32 ? '#cfcbc0' : '#dedad0';
        c.fillRect(x, 0, 15, 96);
      }
      c.fillStyle = '#2f7a5c';
      c.fillRect(0, 26, 256, 30);
      c.fillStyle = '#8a6a50';
      for (let x = 3; x < 256; x += 7) c.fillRect(x, 90 - ((x * 7) % 5), 3, 6 + ((x * 7) % 5));
      say('中央道 延伸工事', 128 - Atlas.measure('中央道 延伸工事', 16) / 2, 29, 16, '#ffffff');
      say('Chuo Expressway extension', 128 - Atlas.measure('Chuo Expressway extension', 12) / 2, 44, 12, '#dff2e8');
    });
  for (let x = -w + 0.9, i = 0; x < w - 0.5; x += 1.9, i++)
    m.set(i % 2 ? '#e8b428' : '#2a2830', 0, 0.1)
      .box(x, 0, 0, 1.7, 0.85, 0.6)
      .set(i % 2 ? '#2a2830' : '#e8b428')
      .box(x, 0.85, 0, 1.7, 0.12, 0.5);
  // the board on two legs, and the lamps: they burn steadily
  m.set('#4a4f5a').box(-2.4, 0, -0.9, 0.14, 1.5, 0.14).box(2.4, 0, -0.9, 0.14, 1.5, 0.14);
  m.set('#3a3d46', 0.03).quad([3.2, 1.3, -0.95], [-3.2, 1.3, -0.95], [-3.2, 3.7, -0.95], [3.2, 3.7, -0.95]);
  m.set('#ffffff', 1.1, 0, 1).sign(big, 0, 1.3, -0.85, 6.4, 2.4);
  for (const x of [-w + 1.4, -w / 3, w / 3, w - 1.4]) {
    m.set('#4a4f5a').cyl(x, 0.97, 0, 0.05, 0.05, 0.5, 6);
    m.set('#ffa830', 4).cyl(x, 1.47, 0, 0.13, 0.13, 0.2, 8);
  }
  // across the mouth of the tunnel, out in the open
  const h = ctx.chunks.at(TUN + 2).at(path.frame(TUN + 1.2, 0, 0, Math.PI));
  h.set('#ffffff', 0.5, 0, 1).sign(hoard, 0, 0, 0, 17.2, 6.45);
  ctx.lights.push(
    ...[0].map(() => {
      const p = path.pos(s + 7, 0, 5);
      return { s: s + 7, x: p.x, y: p.y, z: p.z, r: 30, c: lin('#ffb050').map(v => v * 4.2), down: 0.5 };
    }),
  );
}

/** Everything of this place alone */
function* more(ctx) {
  const r = rng(660),
    out = (rows, s) => board(ctx.atlas, rows(s));
  // sign bridges: towards Tama on one side, back to the city on the other
  for (const s of PLACE.gantries) {
    gantry(ctx, s, {
      out: out(
        q => [
          ['多摩', 'Tama', Math.round((q - TUN) / 1000 + 14)],
          ['八王子', 'Hachioji', Math.round((q - TUN) / 1000 + 26)],
        ],
        s,
      ),
      back: out(
        q => [
          ['新宿', 'Shinjuku', Math.max(1, Math.round((L - q) / 1000 + 1))],
          ['都心', 'City centre', Math.round((L - q) / 1000 + 4)],
        ],
        s,
      ),
    });
    yield;
  }
  roadEnd(ctx);
  yield;
  yield* noiseWalls(ctx, [
    [5360, OUT - 24, [-1, 1]],
    [4520, 5360, [-1]],
    [1500, 1760, [1]],
  ]);
  // woods on every slope that rises
  let n = 0;
  for (let s = TUN - 30; s < OUT + 30; s += 11)
    for (const side of [-1, 1]) {
      const rise = shape(s, side);
      if (rise < 0.25 || r() > 0.35 + rise * 0.6) continue;
      const d = 7 + r() * r() * 95,
        y = landAt(s, side, d),
        hgt = 7 + r() * 8,
        m = ctx.chunks.at(s).at(path.frame(s + r() * 9, side * (half(s, side) + d), y - 0.5));
      m.set(r() < 0.5 ? '#0c1b12' : '#11231a', 0, 0, 0, 0.25).cyl(0, 1.2, 0, 2 + r() * 1.5, 0, hgt, 6, false);
      m.set('#1c1712').cyl(0, 0, 0, 0.22, 0.2, 1.6, 5, false);
      if (++n % 60 === 0) yield;
    }
  // the edge of the city: blocks of flats and small houses, taller towards the tunnel
  for (let s = 4420; s < OUT - 150; s += 30)
    for (const side of [-1, 1]) {
      if (r() > 0.72) continue;
      const near = clamp((s - 4400) / (OUT - 4400), 0, 1),
        d = 12 + r() * (30 + near * 90),
        wd = 9 + r() * 12,
        hgt = 5 + r() * 6 + near * near * r() * 34,
        y = landAt(s, side, d + wd / 2);
      ctx.chunks
        .at(s)
        .at(path.frame(s, side * (half(s, side) + d + wd / 2), Math.min(y, landAt(s, side, d)) - 1))
        .building(0, 0, 0, wd, hgt + 1, 9 + r() * 8, {
          wall: ['#3a3848', '#42404c', '#35394a', '#4a4450'][(r() * 4) | 0],
          style: hgt > 14 ? (r() < 0.5 ? 4 : 0) : 0,
          seed: r(),
          bright: 0.75 + r() * 0.5,
          cw: 2.6,
          fh: 3,
        });
      if (++n % 12 === 0) yield;
    }
  // a village in the valley: one lamp to a house
  for (let i = 0; i < 16; i++) {
    const s = PLACE.valley[0] - 180 + r() * (PLACE.valley[1] - PLACE.valley[0] + 360),
      side = r() < 0.5 ? -1 : 1,
      d = 34 + r() * 90,
      y = landAt(s, side, d),
      m = ctx.chunks.at(s).at(path.frame(s, side * (half(s, side) + d), y - 0.6, r() * 3));
    m.building(0, 0, 0, 7 + r() * 4, 4.2, 6 + r() * 3, {
      wall: '#3a3430',
      style: 0,
      seed: r(),
      bright: 0.9,
      cw: 2.4,
      fh: 2.8,
      roof: '#22262c',
    });
    m.set('#555466').cyl(5.5, 0, 2, 0.06, 0.05, 4.4, 5, false);
    m.set('#ffd9a0', 5).box(5.5, 4.4, 2, 0.3, 0.14, 0.3, '');
  }
  yield;
  // the city itself, over the hill the tunnel runs under
  for (let i = 0; i < 30; i++) {
    const s = OUT + 30 + r() * 250,
      lat = (r() < 0.5 ? -1 : 1) * (26 + r() * 330),
      wd = 16 + r() * 22;
    ctx.chunks
      .at(OUT + 100)
      .at(path.frame(s, lat, 4))
      .building(0, 0, 0, wd, 30 + r() * r() * 110, wd * (0.7 + r() * 0.5), {
        wall: ['#2e2c3c', '#343246', '#2a3040'][(r() * 3) | 0],
        style: (r() * 4) | 0,
        seed: r(),
        bright: 1 + r() * 0.5,
        cw: 3.2,
        fh: 3.6,
      });
    if (i % 10 === 9) yield;
  }
}

const DRESS = {
  shape,
  tone,
  lamps: [
    [PLACE.shut + 14, 600, { gap: 44 }],
    [600, 5300, { gap: 72, color: '#ffb866' }],
    [5300, OUT - 10, { gap: 44 }],
  ],
  more,
};
/** The steps that build it: js/worlds.js takes one a frame */
export const chuodoSteps = () => farSteps(PLACES[CHUODO], DRESS);
/** Its road shaders on two small pieces, for the start of the campaign */
export const chuodoSample = () => sample(PLACES[CHUODO], DRESS);
