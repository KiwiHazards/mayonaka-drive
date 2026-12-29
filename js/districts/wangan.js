// The Wangan line (di 7): what stands along it. The road, its two end tunnels, walls, lamps and the ground beside it are made by
// js/districts/far.js from the data in js/wangan.js; here is everything that makes it a place.
import { THREE, Atlas, Mesher, nightMaterial, lin, rng, clamp } from '../kit.js';
import { TUN, light } from '../road.js';
import { PLACES } from '../places.js';
import { RAMPS } from '../net.js';
import { project } from '../ramps.js';
import { WANGAN, PLACE, path, half, road } from '../wangan.js';
import { farSteps, sample, board, gantry, noise } from './far.js';
import { buildEnd, surfaceOf } from './ramps.js';

const L = path.len,
  lerp = (a, b, t) => a + (b - a) * t,
  ease = t => t * t * (3 - 2 * t),
  X = RAMPS.find(x => x.far && x.ring === 'wangan'); // the slip road from Odaiba, its end out here
// which way the ground lies beside the road, from the city on: [s, left, right], 1 rises, 0 level, -1 falls away to the water
const SHAPE = [
  [0, 1, 1],
  [400, 1, 1],
  [470, 0, 0.6],
  [900, 0, 0],
  [L, 0, 0],
];
function shape(s, side) {
  let i = 0;
  while (i < SHAPE.length - 2 && s > SHAPE[i + 1][0]) i++;
  const a = SHAPE[i],
    b = SHAPE[i + 1],
    k = side < 0 ? 1 : 2;
  return lerp(a[k], b[k], ease(clamp((s - a[0]) / (b[0] - a[0]), 0, 1)));
}
const QUAY = lin('#1f1e27'),
  BANK = lin('#23262a'),
  HILL = lin('#121c18');
function tone(s, side, k, r) {
  const v = 0.75 + 0.5 * noise(s / 31 + k * 3.1, side + 5),
    base = k < 2 ? BANK : r > 0.3 ? HILL : QUAY;
  return base.map(c => c * v);
}
let rm = null;
/** Where the slip road comes in: its own walls, lamps, covered bend and boards, as at its other end on Odaiba */
function junction(w, ctx) {
  const e = buildEnd(X, 'h', path, () => false, (rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } }))),
    shut = new THREE.Group(),
    m = new Mesher();
  // in an event nobody comes this way: a row of blocks across the lane, steady amber on each
  for (let i = 0; i < 4; i++) {
    m.at(path.frame(X.n + 1.6, -9.3 - i * 2.15, 0));
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
    m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
  }
  shut.add(m.mesh(ctx.mat));
  shut.visible = false;
  w.group.add(e.group, shut);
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
  w.ends = [{ X, R: X.rh, group: e.group, deep: e.deep, rm: e.rm, lights: under, gap: { on: v => (shut.visible = !v) } }];
}

const DRESS = {
  shape,
  tone,
  parts: [
    [TUN, 2000],
    [2000, 4200],
    [4200, 6600],
    [6600, 9000],
    [9000, 11400],
    [11400, L - TUN],
  ],
  lamps: [[TUN + 20, PLACE.shut - 14, { gap: 56 }]],
  // the slip lane has its own wall along its outer edge
  open: (s, side) => side < 0 && s > X.n - 2 && s < X.z0 + 2,
  done: junction,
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
