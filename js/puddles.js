// Puddles: where water stands on every road that can be rained on, how it fills and dries, how deep it is under each wheel, and what
// that does to a car. Pure numbers, no DOM and no scene: runs in Node too. `camp.puddles` holds one Puddles.
// The places are laid once per road from its own width, lanes, bends and hills, always the same ones, into a table of numbers. The road's
// shader draws from that same table (js/poolshape.js, js/splash.js), so what you see is what you hit.
// With the house rule for real handling (js/rules.js) js/campaign.js hangs this on the player's own body as `body.pool`, and js/drive.js
// asks `feel`. Without the rule puddles are looks, spray and sound only. The one number that changes the drive, `fill`, is on Rewind's tape.
import { clamp, rng } from './kit.js';
import { TUN } from './road.js';
import { ROAD, ROADS, DOWN, PASS } from './net.js';
import { GARAGE } from './garageroad.js';
import { CELL, SLOTS, REACH, DAMP, depthIn } from './poolshape.js';

const { abs, min, max, hypot, floor, ceil, sin, cos } = Math;
// ---------------------------------------------------------------- where they lie
/** The four avenues and the four streets, in the order of the rows of downtown's one table (one ground material draws them all) */
export const TOWN = ['hakusan', 'hibiya', 'chuo', 'showa', 'kuramae', 'yasukuni', 'harumi', 'sotobori'];
const TRACK = 0.76, // from the middle of a lane to where its tyres run
  STEEP = 0.05, // on a steeper road only short pools hold
  CROSS = 17, // metres from the middle of a crossing: its box has a surface of its own
  // how much there is, by kind of road: share of squares with a rut on each side, with water at the kerb, with a wide sheet across a lane
  WET = { city: [0.55, 0.62, 0.2], fast: [0.34, 0.42, 0.13], narrow: [0.42, 0.6, 0.1] };

const seedOf = id => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
/** What the laying needs to know about a road: {len, half(s, side), lanes(s) (the middles of the lanes on one side), dry(s) (a roof), kind} or null */
function survey(R) {
  const { path, far, ramp } = R;
  if (R.di === GARAGE || far?.spur || R.id === 'daikoku-down' || R.id === 'daikoku-up') return null; // roofed, the short way into another place, the helix of the pier
  const len = path.len,
    roofs = [];
  if (!path.open) {
    roofs.push([0, TUN + 14]);
    if (!path.dead) roofs.push([len - TUN - 14, len]);
  }
  if (ramp) {
    const [a, b] = ramp.cover.map(u => u - R.u0);
    roofs.push([a - 8, b + 8]);
  }
  const cross = R.di === DOWN && !ramp ? R.cross : [],
    beside = ramp && (s => (ramp.un - (R.u0 + s)) * ramp.f > -14), // there it is the other road's surface
    dry = s =>
      roofs.some(([a, b]) => s > a && s < b) ||
      cross.some(c => abs(c.s - s) < CROSS) ||
      (ramp && ((R.end === 'h' && beside(s)) || s < 14 || s > len - 14)) ||
      (far ? far.roofed(s) > 0 || (far.snow?.(s) || 0) > 0.05 || !!far.blocks?.some(q => s > q[0] - 6 && s < q[1] + 6) : false),
    half = R.half ? (s, side) => R.half(s, side) : () => 7.6,
    lanes = far
      ? s => Array.from({ length: far.lanes(s) }, (_, i) => far.laneAt(i))
      : ramp
        ? () => [0]
        : R.lane
          ? s => [R.lane(s)]
          : () => [2.1, 5.4],
    kind = R.di === PASS || far?.narrow || ramp ? 'narrow' : far || R.di === 1 || R.di === 2 ? 'fast' : 'city';
  return { len, half, lanes, dry, kind, path, id: R.id, ramp };
}
/** The low places of a road, where water runs together: the feet of its hills, and downtown under the railway */
function hollows(R) {
  const { path } = R,
    out = [];
  if (R.di === DOWN && !R.ramp && R.axis) for (let s = 300; s < path.len; s++) if (path.at(s - 1).x < -5 && path.at(s).x >= -5) out.push(s);
  if (path.hs)
    for (let s = 12; s < path.len - 12; s++) {
      const a = path.slope(s - 8),
        b = path.slope(s + 8);
      if (path.slope(s - 1) < 0 && path.slope(s) >= 0 && b - a > 0.03) out.push(s);
      else if (abs(path.slope(s)) < 1e-4 && a < -0.03 && path.slope(s - 1) < -1e-4) out.push(s + 5);
    }
  return out;
}
const laid = {}; // by road: {width, data, list}
/** The puddles of a road: {width (squares), data (the table), list: [{s, lat, long, wide (half lengths), deep, seed, kind}]}, or null where none can be */
export function lay(id) {
  if (id in laid) return laid[id];
  const R = ROAD[id],
    q = R && survey(R);
  if (!q) return (laid[id] = null);
  const width = ceil(q.len / CELL),
    data = new Float32Array(width * SLOTS * 2 * 4),
    list = [],
    r = rng(seedOf(id)),
    [ruts, kerbs, sheets] = WET[q.kind],
    low = hollows(R);
  /** Puts one into square c, as near to its measures as it fits: clear of the square's ends, of roofs and of the road's edge */
  const put = (c, k, { s, lat, long, wide, deep, kind }) => {
    const a = c * CELL,
      seed = r(),
      steep = abs(q.path.slope(s));
    long = min(long / (1 + steep * 14), CELL / 2 / DAMP - 0.02);
    if (steep > STEEP) deep *= 0.7;
    s = clamp(s, a + long * DAMP + 0.01, a + CELL - long * DAMP - 0.01);
    const ends = [s - long * DAMP, s, s + long * DAMP];
    if (ends.some(x => x < 0 || x > q.len || q.dry(x))) return;
    const side = lat < 0 ? -1 : 1,
      room = min(...ends.map(x => q.half(x, side))) - 0.1;
    wide = min(wide, room / (2 * REACH));
    lat = side * min(abs(lat), room - wide * REACH);
    if (!(long > 0.6 && wide > 0.16)) return;
    const i = (k * 2 * width + c) * 4;
    data.set([s, lat, long, wide], i);
    data.set([deep, seed, 0, 0], i + width * 4);
    list.push({ s, lat, long, wide, deep, seed, kind });
  };
  for (let c = 0; c < width; c++) {
    const s = (c + 0.5) * CELL,
      rows = q.lanes(s),
      bend = q.path.curve ? q.path.curve(s) : 0;
    // every square draws the same number of chances, whatever it holds
    const n = Array.from({ length: 24 }, r);
    for (const side of [-1, 1]) {
      const o = side < 0 ? 0 : 6,
        lane = rows[floor(n[o + 1] * rows.length)],
        k = side < 0 ? 0 : 1;
      if (n[o] < ruts) {
        const both = n[o + 2] < 0.16; // now and then the two ruts of a lane run together
        put(c, k, {
          s: s + (n[o + 3] - 0.5) * 8,
          lat: side * (lane + (both ? 0 : n[o + 2] < 0.58 ? -TRACK : TRACK)),
          long: 1.7 + 3.4 * n[o + 4],
          wide: both ? 1.15 + 0.3 * n[o + 5] : 0.36 + 0.34 * n[o + 5],
          deep: 0.014 + 0.02 * n[o + 5] * n[o + 4],
          kind: 'rut',
        });
      }
    }
    const here = low.find(x => x >= c * CELL && x < (c + 1) * CELL),
      inner = bend > 0.002 ? 1 : bend < -0.002 ? -1 : 0; // in a bend the water runs to its inside
    if (here !== undefined) {
      for (const [k, side] of [
        [2, -1],
        [3, 1],
      ])
        put(c, k, {
          s: here,
          lat: side * (q.half(here, side) - 2.6),
          long: 4.4 + n[12 + k],
          wide: min(2.5, q.half(here, side) * 0.36) - 0.4 * n[14 + k],
          deep: 0.05 + 0.025 * n[16 + k],
          kind: 'low',
        });
      continue;
    }
    if (n[12] < kerbs * (inner ? 1.3 : 1)) {
      const side = inner && n[13] < 0.8 ? inner : n[13] < 0.5 ? -1 : 1,
        wide = 0.55 + 0.75 * n[14] * n[14];
      put(c, 2, {
        s: s + (n[15] - 0.5) * 8,
        lat: side * (q.half(s, side) - wide * REACH),
        long: 2.2 + 3 * n[16],
        wide,
        deep: 0.022 + 0.034 * n[17],
        kind: 'kerb',
      });
    }
    if (n[18] < sheets) {
      const side = n[19] < 0.5 ? -1 : 1,
        lane = rows[floor(n[20] * rows.length)];
      put(c, 3, {
        s: s + (n[21] - 0.5) * 6,
        lat: side * (lane + (n[22] - 0.5) * 1.2),
        long: 3.6 + 1.6 * n[21],
        wide: 1.25 + 0.6 * n[23],
        deep: 0.03 + 0.024 * n[22],
        kind: 'sheet',
      });
    }
  }
  return (laid[id] = { width, data, list });
}
/** The eight streets downtown in one table, a row each (TOWN) */
export function layTown() {
  const all = TOWN.map(lay),
    width = max(...all.map(q => q.width)),
    data = new Float32Array(width * SLOTS * 2 * 4 * TOWN.length);
  all.forEach((q, row) => {
    for (let y = 0; y < SLOTS * 2; y++)
      data.set(q.data.subarray(y * q.width * 4, (y + 1) * q.width * 4), (row * SLOTS * 2 + y) * width * 4);
  });
  return { width, data, rows: TOWN.length };
}
/** Which road a path belongs to */
export const roadOf = path => ROADS.find(r => r.path === path)?.id;

/** Metres of water at a place on a road */
export function depth(id, s, lat, fill) {
  const q = fill > 0 ? lay(id) : null;
  return q ? depthIn(q.data, q.width, 0, s, lat, fill) : 0;
}

// ---------------------------------------------------------------- filling, drying, and what it does to a car
export const FILL = 55, // seconds of rain until they are nearly full
  DRY = 210, // seconds until they are gone when it has stopped
  FLOAT = 80 / 3.6, // m/s from which a tyre begins to ride up on the water, for a car of ordinary weight
  DEEP = 0.036; // metres in which it floats altogether
const WHOLE = 24, // m/s more until it does
  FRONT = 0.62, // the most of an axle's grip that goes with both wheels afloat
  REAR = 0.44, // less at the back, whose tyres run in the track the front ones have cleared: the nose goes wide, the tail stays
  PUSH = 70, // newtons for each metre of depth and (m/s)² of a tyre's push through water
  MOST = 0.95, // m/s² one wheel's water can cost
  HALF_TRACK = 0.74,
  TURN = 0.6; // rad/s² at most that the water on one side turns the car
const WHEELS = [
  [1.2, -HALF_TRACK],
  [1.2, HALF_TRACK],
  [-1.3, -HALF_TRACK],
  [-1.3, HALF_TRACK],
]; // forward, right: fl fr rl rr, as the axles in js/drive.js

export class Puddles {
  /** road(): the id of the road the car is on */
  constructor(road = () => '') {
    this.road = road;
    this.fill = 0; // 0 dry to 1 full: on the tape
    this.was = -1; // the rain a moment ago, -1: not known
    this.under = new Float64Array(4); // metres of water under each wheel, as last asked
    this.force = { up: [0, 0, 0, 0], deep: [0, 0, 0, 0], drag: 0, yaw: 0 };
  }
  /** Put on another night at once, behind a fade: it has rained for a while already, or not at all */
  set(rain) {
    this.fill = rain > 0.4 ? 0.9 : 0;
    this.was = -1; // the sky follows in its own time (js/main.js)
  }
  step(dt, rain) {
    // rain that is suddenly there, or suddenly not, belongs to another night (an event, a menu, a test)
    if (this.was >= 0 && abs(rain - this.was) > 0.4) this.set(rain);
    this.was = rain;
    if (rain > 0.25) this.fill += (1.04 - this.fill) * (1 - Math.exp((-dt * rain * 3) / FILL));
    else this.fill -= (dt / DRY) * (1 - rain * 2);
    this.fill = clamp(this.fill, 0, 1);
  }
  at(s, lat, id = this.road()) {
    return depth(id, s, lat, this.fill);
  }
  /** Water under the four wheels of a car at b {s, lat, psi} */
  wheels(b, out = this.under) {
    const c = cos(b.psi),
      n = sin(b.psi),
      id = this.road(),
      q = this.fill > 0 ? lay(id) : null;
    for (let i = 0; i < 4; i++) {
      const [f, r] = WHEELS[i];
      out[i] = q ? depthIn(q.data, q.width, 0, b.s + f * c - r * n, b.lat + f * n + r * c, this.fill) : 0;
    }
    return out;
  }
  /** What the water does to a body in this step, or null with none under it (js/drive.js, only with the house rule):
   *  {up: the share of its grip each wheel has lost, deep: 0 to 1, how far each stands in it (both for js/real.js `wade`),
   *  drag: m/s² against the way it goes, yaw: rad/s² towards the wet side} */
  feel(b) {
    const w = this.wheels(b);
    if (!(w[0] || w[1] || w[2] || w[3])) return null;
    const v = abs(b.u),
      m = b.spec.mass,
      from = FLOAT * clamp(Math.sqrt(m / 1250), 0.88, 1.15), // a heavy car presses the water away longer
      rise = clamp((v - from) / WHOLE, 0, 1),
      o = this.force,
      d = x => min(MOST, (PUSH * x * v * v) / m) * clamp(v / 6, 0, 1);
    for (let i = 0; i < 4; i++) {
      o.deep[i] = clamp((w[i] - 0.003) / DEEP, 0, 1);
      o.up[i] = (i < 2 ? FRONT : REAR) * rise * o.deep[i];
    }
    const l = d(w[0]) + d(w[2]) * 0.6,
      r = d(w[1]) + d(w[3]) * 0.6;
    o.drag = (l + r) * Math.sign(b.u);
    o.yaw = clamp(((r - l) * HALF_TRACK) / 1.55, -TURN, TURN) * Math.sign(b.u);
    return o;
  }
}
