// Your own garage as a plan (Node too): how wide each step is, where the cars stand and where each thing has its place.
// Room space: x right, y up, the street and its shutters at z = FAR, the lounge at z = NEAR. Arches run along z, side by side.
import { THING } from '../home.js';

export const PITCH = 5.6, // from pier to pier
  FAR = -6.4,
  NEAR = 7.4,
  HALF = 2.45, // half the span of a vault
  SPRING = 2.5, // where a vault begins
  RISE = 1.75, // and how far it goes up from there
  DISC = 2.75, // the turntable's radius
  TABLE = [0, 2.1];
/** Width (along its wall), depth and height of each thing */
export const SIZE = {
  tools: [2.6, 0.3, 2.3],
  sofa: [2.2, 1.0, 1.0],
  cat: [0.9, 0.6, 0.95],
  phone: [0.6, 0.4, 1.7],
  tyres: [1.7, 0.6, 2.05],
  bench: [2.3, 0.8, 2.0],
  neon: [2.7, 0.2, 0.8],
  clock: [0.9, 0.5, 0.9],
  vending: [1.05, 0.8, 1.95],
  jukebox: [1.1, 0.75, 1.75],
  scanner: [1.1, 0.7, 1.9],
  bottles: [1.0, 0.45, 1.75],
  lift: [3.1, 0.6, 2.75],
  map: [2.1, 1.3, 2.2],
  fan: [2.0, 0.5, 2.0],
  tank: [2.1, 0.65, 1.8],
  sim: [1.3, 2.0, 2.0],
  press: [1.3, 0.85, 2.2],
  locker: [1.5, 0.6, 2.1],
  bar: [2.3, 1.75, 2.3],
};
/** How a wall is turned: its own space has x along it, z out of it into the room */
const TURN = { left: Math.PI / 2, right: -Math.PI / 2, near: Math.PI, far: 0 };

export function plan(tier) {
  const n = Math.max(1, Math.min(5, tier)),
    W = (n * PITCH) / 2,
    L = -W + PITCH / 2 - HALF,
    R = -L,
    arches = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * PITCH),
    first = [0, 0, 1, 1, 2][n - 1], // the arch of the car you drive
    order = arches.map((_, i) => i).sort((a, b) => (a === first ? -1 : b === first ? 1 : a - b)),
    bays = order.map(i => ({ x: arches[i], z: -2.7, ry: Math.sign(-arches[i]) * 0.1 - 0.32, arch: i }));
  if (n === 5) bays.unshift({ x: TABLE[0], z: TABLE[1], ry: -0.7, table: true });
  const at = {},
    put = (id, wall, along, y = 0, off = 0) => {
      if (THING[id].from > n) return;
      const [x, z] = { left: [L + off, along], right: [R - off, along], near: [along, NEAR - off], far: [along, FAR + off] }[wall];
      at[id] = { x, y, z, ry: TURN[wall], wall };
    };
  // the right wall: work
  put('bottles', 'right', -5.5);
  put('tyres', 'right', -3.8);
  put('tools', 'right', -1.3);
  put('bench', 'right', 1.5);
  put('locker', 'right', 3.75);
  put('press', 'right', 5.55);
  put('phone', 'right', n < 4 ? 5.7 : 6.85);
  // the left wall: the cat, the tank, and all you have won
  put('cat', 'left', -1.75);
  put('tank', 'left', -4.1);
  // the near wall: rest
  put('sofa', 'near', n === 1 ? 1.1 : -0.35);
  put('scanner', 'near', -2.25);
  put('jukebox', 'near', 1.6);
  put('vending', 'near', 2.85);
  put('sim', 'near', 4.4);
  put('map', 'near', 6.5);
  put('bar', 'near', 8.75);
  // the big window, the piers and the last arch
  put('neon', 'far', arches[first], 2.86, 0.32);
  put('fan', 'far', arches[n - 1], SPRING + 0.12, 0.05);
  if (n > 1) {
    const last = bays.findIndex(b => b.arch === n - 1),
      pier = arches[0] + PITCH / 2;
    bays[last].lift = true;
    at.lift = { x: arches[n - 1], y: 0, z: -2.7, ry: 0, wall: 'floor' };
    at.clock = { x: pier, y: 1.95, z: 0.42, ry: 0, wall: 'pier' };
  }
  return {
    n,
    L,
    R,
    arches,
    piers: arches.slice(0, -1).map(x => x + PITCH / 2),
    first,
    bays,
    at,
    wall: { x: L, z: 1.65, w: 4.9 }, // the trophy wall
    crew: { x: L + 1.25, z: NEAR - 1.35 },
  };
}
/** The way into the room from a thing: a unit vector */
export const outOf = a => [Math.sin(a.ry), Math.cos(a.ry)];
