// The front of Hoshimi Parking on Showa-dori: the open mouth of its ramp in the row of houses, with the garage's own face over it.
// js/districts/blocks.js leaves the houses out that would stand in the way and says how wide the gap is; the ramp behind it is
// js/districts/garage.js, and its line js/garageroad.js.
import { Atlas } from '../kit.js';
import { DOOR, AT, FACE, WAY, CORE, R, HALF, own } from '../garageroad.js';

const REACH = R + HALF + 1; // the round ramp, from its middle to its outside
/** Does a building of this size at x, z stand where the garage does? The way in, the round ramp and the floors behind it */
export function inGarage(x, z, w, d) {
  const [ox, oz] = own(x, z),
    hit = (x0, x1, z0, z1) => ox + d / 2 > x0 && ox - d / 2 < x1 && oz + w / 2 > z0 && oz - w / 2 < z1; // its depth lies along our x
  return hit(-7, 7, CORE.z, 0) || hit(CORE.x - R - 15, CORE.x + 31, -173, CORE.z + REACH);
}
/** Is a house on Showa-dori between z0 and z1 in the way of the mouth? */
export const inMouth = (z0, z1) => z1 > AT.z - WAY - 0.6 && z0 < AT.z + WAY + 0.6;
/** The low ground under the ramp, as [x0, z0, x1, z1] in the city: the block's own floor is a kerb higher and would lie over the road */
export const PITS = [
  [AT.x + CORE.z - REACH, AT.z - CORE.x - REACH, AT.x + CORE.z + REACH, AT.z - CORE.x + REACH],
  [AT.x + CORE.z + REACH, AT.z - WAY - 0.4, AT.x - FACE, AT.z + WAY + 0.4],
];
/** Pavement things keep clear of the drive. pad: their own size along the road */
export const atMouth = (road, s, side, pad = 0) => side < 0 && road === DOOR.road && Math.abs(s - DOOR.s) < WAY + 3.4 + pad;

/** c: a drawing context as in blocks.js, standing at the house line in the middle of the mouth, +z towards the street. from, to: the gap along x */
export function buildFront(c, atlas, from, to) {
  const { m, g } = c,
    H = 4.5, // height of the way in
    TOP = 14.2,
    w = WAY + 0.03,
    W = to - from,
    mid = (from + to) / 2;
  // the wall beside the mouth and over it, a hand's width behind the houses' fronts, with bands of lit parking floors between slabs
  for (const [a, b] of [
    [from, -w],
    [w, to],
  ])
    if (b - a > 0.05) m.set('#6b6572', 0.05).box((a + b) / 2, 0, -0.65, b - a, H + 0.2, 1.1);
  m.set('#57515f', 0.05).box(mid, H, -0.65, W, 1.9, 1.1, '');
  for (const y of [6.4, 9, 11.6]) {
    m.set('#191622').box(mid, y, -3.2, W - 0.1, 2.6, 0.2, 'f'); // the back of the open floor
    m.set('#e9f4e6', 1.5).box(mid, y + 2.2, -2.2, W * 0.72, 0.07, 0.12, 'fd');
    m.set('#8d8794', 0.05).box(mid, y - 0.1, -1.5, W, 1.15, 0.3, '');
    m.set('#6b6572', 0.05).box(mid, y + 2.3, -1.7, W, 0.35, 3.1, 'b');
    m.set('#a9a4b4', 0.03, 0.4).box(mid, y + 1.35, -1.5, W, 0.07, 0.07, '');
    for (const x of [from + 0.35, to - 0.35]) m.set('#57515f', 0.05).box(x, y - 0.1, -1.7, 0.7, 2.7, 3.1, 'db');
    // roofs of parked cars over the parapet
    for (let x = from + 2.2, i = y | 0; x < to - 2; x += 2.6, i++)
      if (i % 4) m.set(['#8a2430', '#c8c2d0', '#28486a', '#2a2c38'][i % 4], 0.16, 0.5).box(x, y + 1.05, -2.5, 1.5, 0.42, 1.1, 'd');
  }
  m.set('#57515f', 0.05).box(mid, TOP - 0.1, -1.8, W, 0.9, 3.4);
  // yellow and black jambs, a strip of light under the lintel, and the kerb stones of the drive
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) m.set(i % 2 ? '#17151c' : '#e0a21c', 0.25).box(s * (w + 0.3), i * 0.36, -0.1, 0.6, 0.36, 0.1, 'dt');
    m.set('#ff6fa8', 3).box(s * (w + 0.12), 2.3, -0.06, 0.09, H - 2.3, 0.09);
  }
  m.set('#ff6fa8', 3).box(0, H + 0.02, -0.06, 2 * w + 0.33, 0.09, 0.09, '');
  // the name over the mouth, the headroom under it
  const name = atlas.draw(300, 44, k => {
      k.fillStyle = '#1b1026';
      k.fillRect(0, 0, 300, 44);
      k.fillStyle = '#ff6fa8';
      k.fillRect(0, 0, 300, 3);
      k.fillRect(0, 41, 300, 3);
      Atlas.text(k, DOOR.jp, 12, 6, '#ffd9ea', 32);
      Atlas.text(k, 'P', 250, 3, '#8fe4ff', 38);
    }),
    limit = atlas.sign('高さ制限 2.1m', { fg: '#17151c', bg: '#ffd24a', frame: '#17151c', size: 16 }),
    blade = atlas.sign('P', { fg: '#ffffff', bg: '#1c4ea8', frame: '#dfe9ff', size: 40, pad: 8 });
  m.set('#ffffff', 1.25, 0, 1).sign(name, 0, H + 0.24, -0.07, 10.6, 1.56);
  m.set('#ffffff', 0.7, 0, 1).sign(limit, 0, H - 0.72, -0.62, 3.2);
  // room free, on the broader piece of wall beside it
  const free = atlas.sign('空車', { fg: '#8dffb8', bg: '#0e2a1c', frame: '#8dffb8', size: 32, pad: 8 }),
    wide = to - w > -w - from ? [w + 0.6, to] : [from, -w - 0.6];
  if (wide[1] - wide[0] > 2.6) m.set('#ffffff', 1.3, 0, 1).sign(free, (wide[0] + wide[1]) / 2, 2.1, -0.08, 2.1);
  // a tall P over the pavement that can be read a long way along the street, from both sides, high enough to walk and drive under
  const bx = w + 1.1;
  m.set('#23262f', 0.05).box(bx, 6.1, 1.25, 0.2, 2.5, 2.3, '');
  m.set('#4a4652').box(bx, 6.4, 0.05, 0.12, 0.12, 0.7).box(bx, 8.1, 0.05, 0.12, 0.12, 0.7);
  for (const s of [-1, 1]) {
    m.move(bx + s * 0.11, 6.2, 1.25, (s * Math.PI) / 2);
    m.set('#ffffff', 1.5, 0, 1).sign(blade, 0, 0, 0, 2.1, 2.3);
    m.pop();
  }
  m.set('#8fe4ff', 2.6).box(bx, 8.66, 1.25, 0.12, 0.09, 2.3).box(bx, 6.0, 1.25, 0.12, 0.09, 2.3, '');
  // its light on the drive
  g.set('#ff6fa8', 0.16, 0, 1).quad([-w, 0.05, 4.6], [w, 0.05, 4.6], [w, 0.05, 0.2], [-w, 0.05, 0.2]);
  c.lamp(0, 5.2, 1.6, { color: '#ff8ab4', reach: 17, power: 1.5, down: 0.3 });
}
