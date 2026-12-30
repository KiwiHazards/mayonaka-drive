// Downtown's hills as data and maths (Node too): how the streets climb, how high the ground lies anywhere in the city, how a thing
// stands on it, and a car that leaves the road over a crest. The city is drawn flat and lifted by these numbers (js/districts/grid.js).
// Every crossing is level for 20 m each way, and the railway keeps its height: the streets are level where they pass under it.
import { clamp } from './kit.js';

/** The top of the city, at the crossing of Ochanomizu */
export const TOP = 7.5;
/** A street that goes from one height to another between a and b, easing in and out over e metres. Returns knots for Path.climb */
const slant = (a, b, rise, e) => {
  const g = rise / (b - a - e);
  return [
    [a, 0],
    [a + e, g],
    [b - e, g],
    [b, 0],
  ];
};
/** Up at gradient g from a, over a top w metres long, and down again to b. With g below nothing it is a dip */
const hump = (a, b, g, e, w) => [
  [a, 0],
  [a + e, g],
  [(a + b - w) / 2, g],
  [(a + b + w) / 2, -g],
  [b - e, -g],
  [b, 0],
];
/** Road by road, in metres along it */
export const HILLS = {
  kuramae: [
    ...slant(40, 168, TOP, 26), // up from Suidobashi
    ...slant(268, 353, -TOP, 23), // and steeply down again to the railway
    ...hump(518, 636, -0.075, 20, 28), // the dip to the river
  ],
  hibiya: [...slant(962, 1118, TOP, 30), ...slant(1180, 1280, -TOP, 28)],
  hakusan: hump(518, 640, 0.088, 20, 35),
  yasukuni: [...hump(546, 660, 0.085, 20, 33), ...hump(702, 780, 0.05, 18, 30), ...hump(950, 1034, 0.05, 18, 34)],
};

const EDGE = 12.4, // from the middle of a street to the houses: as far as it lies level across
  roads = [], // {x, z (one of them set: which line it runs along), a, b, s (its metres at 0), way, hs, gs}
  FLAT = [{ x: -5 }, { z: 5 }]; // the lines of the two alleys and the railway stay down
let box = null; // outside it there is nothing but level ground

/** Gives the streets their height. Called once by js/net.js. list: every road downtown, {id, path, axis} */
export function raise(list) {
  for (const R of list) {
    const { path } = R,
      knots = HILLS[R.id];
    if (knots) {
      path.climb([[0, 0], ...knots, [path.len, 0]]);
      for (const q of [path.hs, path.gs]) for (let i = 0; i < q.length; i++) if (Math.abs(q[i]) < 1e-9) q[i] = 0; // level is level
    }
    path.ground = hill;
    const a = R.gated ? 300 : 0,
      b = path.len - a,
      p = path.at(a),
      q = path.at(b),
      along = R.axis ? 'x' : 'z';
    roads.push({
      id: R.id,
      along,
      at: R.axis ? p.z : p.x,
      lo: Math.min(p[along], q[along]),
      hi: Math.max(p[along], q[along]),
      s: R.axis ? a - p.x : a + p.z,
      way: R.axis ? 1 : -1,
      hs: path.hs || null,
      path,
    });
  }
  const hilly = roads.filter(r => r.hs);
  box = { x0: Math.min(...roads.map(r => (r.along === 'z' ? r.at : r.lo))) - 70, z0: -500, z1: 5 };
  box.x1 = Math.max(...roads.map(r => (r.along === 'z' ? r.at : r.hi))) + 70;
  return hilly;
}
/** The streets as they are drawn before they are lifted: fn runs with every road level */
export function level(fn) {
  for (const r of roads) ((r.path.hs = null), (r.path.ground = null));
  try {
    return fn();
  } finally {
    for (const r of roads) ((r.path.hs = r.hs), (r.path.ground = hill));
  }
}
const high = (r, u) => {
  if (!r.hs) return 0;
  const s = clamp(r.s + r.way * u, 0, r.path.len),
    i = Math.floor(s);
  return r.hs[i] + (r.hs[i + 1] - r.hs[i]) * (s - i);
};
/** Height of the ground at a place downtown: that of the street, as far as its houses; behind them it goes over from one street to the next */
export function hill(x, z) {
  if (!box || z > box.z1 || z < box.z0 || x < box.x0 || x > box.x1) return 0;
  let sum = 0,
    all = 0;
  for (const r of roads) {
    const x_ = r.along === 'x',
      u = x_ ? x : z,
      off = Math.abs((x_ ? z : x) - r.at) - EDGE,
      past = Math.max(r.lo - EDGE - u, u - r.hi - EDGE, 0);
    if (off <= 0.05 && !past) return high(r, u);
    const w = 1 / (Math.max(off, 0) + past + 0.3) ** 2;
    sum += w * high(r, u);
    all += w;
  }
  const rim = Math.min(1, (z - box.z0) / 30, (box.z1 - z) / 5, (x - box.x0) / 30, (box.x1 - x) / 30); // level again at the edge of the city
  for (const q of FLAT) all += 1 / (Math.max(0, Math.abs(q.x != null ? x - q.x : z - q.z) - 7) + 0.3) ** 2;
  return (rim * sum) / all;
}
/** Does a street climb or fall anywhere from a to b? For builders: what is level needs no more triangles than it had */
export function bumpy(id, a, b) {
  const { hs } = roads.find(r => r.id === id);
  if (hs) for (let s = Math.ceil(a); s < b; s++) if (hs[s] !== hs[s - 1]) return true;
  return false;
}

/** Stand a model whose place and heading h are known on the ground there, nose and side along the slope */
export function stand(g, x, z, h) {
  const y = hill(x, z);
  g.position.set(x, y, z);
  const a = (hill(x + 1, z) - hill(x - 1, z)) / 2,
    b = (hill(x, z + 1) - hill(x, z - 1)) / 2;
  if (!a && !b) return void g.rotation.set(0, -h, 0, 'YXZ');
  const c = Math.cos(h),
    q = Math.sin(h);
  g.rotation.set(Math.atan(a * q - b * c), -h, Math.atan(a * c + b * q), 'YXZ');
}

// ---------------------------------------------------------------- over a crest
const G = 9.81,
  LOOSE = 0.05; // metres of spring before the tyres have nothing to press on
/** The car's height over the road. While `air` its tyres do nothing: it goes on as it went, turns its nose to where it is going,
 *  and so comes down straight. The faster a car, the harder the air holds it down, as in js/drive.js */
export const FLIGHT = ['h', 'vy', 't', 'drop', 'seen']; // for js/rewind.js
export class Crest {
  constructor() {
    this.h = this.vy = this.t = this.drop = 0;
    this.air = false;
    this.seen = 0; // how far the nose points above the road, for the picture
  }
  rest() {
    this.h = this.vy = this.t = this.drop = this.seen = 0;
    this.air = false;
  }
  /** After the car has moved along a road: path, dt. True when it has just come down */
  step(b, path, dt) {
    const k = path.slope(b.s),
      v = b.along();
    if (!k && !this.h && !this.vy && !this.air) return false;
    const rise = k * v,
      u = this.vy - (G + (b.spec.aero * b.u * b.u) / b.spec.mass + 11 * Math.max(0, this.h - 1)) * dt; // nobody flies away
    this.h += (u - rise) * dt;
    this.vy = u;
    if (this.h > 0) {
      if (this.h > LOOSE) this.air = true;
      if (this.air) this.t += dt;
      return false;
    }
    const down = this.air;
    this.drop = down ? rise - u : 0;
    this.h = 0;
    this.vy = rise;
    this.air = false;
    if (!down) this.t = 0;
    return down;
  }
  /** One step in the air, in place of Body.step. half: how far the walls are, as there */
  fly(b, dt, inp, half) {
    const vs = b.along(),
      vl = b.across(),
      v = Math.hypot(vs, vl);
    b.hit = null;
    b.shifted = false;
    b.s += vs * dt;
    b.lat += vl * dt;
    // a car that flies backwards or sideways stays as it is
    const off = Math.atan2(vl, vs) - b.psi,
      turn = Math.atan2(Math.sin(off), Math.cos(off));
    if (v > 8 && Math.abs(turn) < 0.7) b.psi += turn * (1 - Math.exp(-dt * 2.2));
    b.r *= Math.exp(-dt * 3);
    b.psi += b.r * dt * 0.4;
    b.setRoad(vs, vl);
    b.steer += clamp(inp.steer - b.steer, -4 * dt, 4 * dt);
    b.slip = b.lock = 0;
    b.burning = 0;
    b.thr = inp.gas;
    b.ax *= Math.exp(-dt * 9);
    b.rpm += (Math.min(b.spec.redline * 0.97, b.rpm + 500 * inp.gas) - b.rpm) * (1 - Math.exp(-dt * 5));
    const side = Math.sign(b.lat),
      over = Math.abs(b.lat) + b.reach(0, side) - half;
    if (over > 0) {
      b.lat -= side * over;
      b.hit = b.touch(0, side);
    }
  }
  /** Nose up or down against the road, for the picture */
  nose(b, path, dt) {
    const v = Math.max(8, Math.abs(b.along())),
      want = this.h > 0.02 ? clamp(Math.atan(this.vy / v) * 0.75 - Math.atan(path.slope(b.s) * Math.sign(b.along() || 1)), -0.12, 0.2) : 0;
    this.seen += (want - this.seen) * (1 - Math.exp(-dt * (want ? 5 : 11)));
    if (!want && Math.abs(this.seen) < 1e-4) this.seen = 0;
    return this.seen;
  }
}
