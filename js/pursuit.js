// Cars that hunt somebody on the road network: police, gangs, anyone. This file moves ONE car at a time and knows nothing about who sends it.
//
// How to use it
//   const h = new Chaser(camp, model, [length, width, off], spec)   model: {group, update({dt, t, speed, brake, steer, ...}), specs?}; spec: a plain
//                                                                   car spec as from specOf() in career.js (power, mass, grip, brake, gears ...)
//   h.join(road, s, lat, v, dir)      put it on the road (dir 1 drives towards higher s). It is then moved, collided, drawn and carried
//                                     through tunnels by hunt() and carry(), which campaign.js calls, until h.leave().
//   h.order = {...}                   what it should do; change the fields in place whenever you like:
//     mode   'chase' go for the target's side, 'go' drive to the target place and past it, 'hold' stand still with the brakes on
//            'lane' keep to one lane: dir which way along the road, lat where on it, top how fast; no target. bold: it does not care for its own (js/tactics.js)
//     t      the target {road, s, lat, v, dir}: v = speed along dir. aimAt(camp, out) fills one in for the player
//     ds dl  the place wanted beside the target, metres ahead of it and to its right: [-7, 0] on its tail, [0, 2] alongside, [9, 0] in front
//     push   how much faster than needed it comes at that place, m/s: 0 polite .. 6 rams
//     top    never faster than this, m/s
//   h.skill                           0.6 clumsy .. 1 sharp: late braking, slow eyes and ragged corners at the low end
// What you can read
//   h.on, h.road, h.s, h.lat, h.psi, h.speed (it is a drive.js Body), h.cs {x, z, h} in the world, h.gap metres from the player,
//   h.sees (nothing between it and the player, and near enough), h.spun seconds still spinning, h.out wrecked for good,
//   h.lost true when a fork or a swap of district left it on another road (it has then already left)
//   h.hit {v, by}: hardest knock since you last set h.hit.v = 0; by: 'player' (the player drove into it), 'ram' (it drove into the player),
//   'wall', 'car', 'mate'
// What a tool may do to it (tools.js): h.dead, seconds with no engine; h.flat, seconds on soft tyres. h.unlit: no lamps. h.eyes(h): one more thing
// that must be true before it sees the player
// What kind of thing it is (js/police.js KIND): h.margin, metres it leaves beside others; h.slim, narrow enough to ride between two lanes; h.frail,
// one touch and it is out: it rolls to the kerb and stands; h.tough, how much of a blow counts (0.3: a third of it, 0: nothing hurts it);
// h.quarry, the player hunts it: how hard the player's car hits (0: it does not); any blow between the two is then the player's
// h.harm: its damage, part by part (js/harm.js). It slows it, weakens it, makes it drag to one side, and in the end puts it out
// Real rules apply: grip limits its corners, it brakes for them and for traffic, it can be blocked, spun, wrecked, and it overshoots.
import { clamp, lean } from './kit.js';
import { Body, accel } from './drive.js';
import { box, collide } from './crash.js';
import { whole, force, strike, crush, cool } from './harm.js';
import { ROAD, DOWN, SWAP, WALL, FORK, town, crossAt, exits, reproject } from './net.js';
import { hill, stand } from './hills.js';
import { GARAGE, DOOR } from './garageroad.js';
import { PASS, walls as passWalls, grade } from './passroad.js';
import { GUTTERS } from './gutter.js';
import { lineAt } from './passdrive.js';
import { TUN } from './road.js';
import * as slip from './onramps.js';
import { contact as cityContact, clearView } from './city.js';

const { sin, cos, abs, min, max, hypot, sqrt, sign, atan2, PI } = Math,
  G = 9.81,
  Q = PI / 2,
  LOCK = 1 / 5, // tightest circle
  LINES = [-6.3, -4.9, -3.4, -1.7, 0, 1.7, 3.4, 4.9, 6.3],
  BETWEEN = [-3.75, 3.75], // the gaps between two lanes, for something narrow
  FAR = 210, // how far anyone sees on an open road
  KEEP = [-3.4, -2.3, -1.1, 0, 1.1, 2.3, 3.4], // places across the mountain pass, one lane each way
  RAIL = 0.45, // metres a car leaves to the edge there
  DRAIN = 1.6, // and to the edge beside a drain: those are not for them (js/gutter.js)
  sg = x => (x < 0 ? -1 : 1),
  wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI;

/** A place on a road in the world, without making anything new. Past the ends of a road its line goes straight on */
function locate(road, s, lat, out) {
  const p = ROAD[road].path,
    k = clamp(s, 0, p.len),
    i = k | 0,
    f = k - i,
    a = p.pt[i],
    b = p.pt[i + 1],
    h = a[2] + (b[2] - a[2]) * f,
    ex = s - k;
  out.x = a[0] + (b[0] - a[0]) * f + sin(h) * ex + cos(h) * lat;
  out.z = a[1] + (b[1] - a[1]) * f - cos(h) * ex + sin(h) * lat;
  out.a = h;
  return out;
}
/** Bend of a road at s. Beyond both ends of a road with tunnels the tunnel goes on */
function bend(road, s) {
  const p = ROAD[road].path;
  if (ROAD[road].ramp) return s < 5 || s > p.len - 5 ? 0 : p.curve(s);
  if (p.open || (p.dead && s > p.len - 5)) return 0;
  if (s < 5 || s > p.len - 5) return 1 / 200;
  const at = q => {
    const i = q | 0;
    return p.pt[i][2] + (p.pt[i + 1][2] - p.pt[i][2]) * (q - i);
  };
  return (at(s + 4) - at(s - 4)) / 8;
}
/** Is there a clear view along a road from s0 to s1? Bends hide what is round them, sooner in a tunnel */
function alongView(road, s0, s1, far = FAR) {
  const d = abs(s1 - s0),
    p = ROAD[road].path;
  if (d > far) return false;
  if ((p.open && !ROAD[road].ramp) || d < 30) return true;
  const n = 8,
    a = min(s0, s1);
  let turn = 0;
  for (let i = 0; i < n; i++) turn += bend(road, a + ((i + 0.5) * d) / n) * (d / n);
  const mid = (s0 + s1) / 2,
    tunnel = p.open ? p.top(mid) < 20 : mid < TUN || (mid > p.len - TUN && !p.dead);
  return (abs(turn) * d) / 8 < (tunnel ? 6.5 : 13);
}
const V0 = { x: 0, z: 0, a: 0 },
  V1 = { x: 0, z: 0, a: 0 };
/** Can one place see another? Both on the district now shown */
export function sight(roadA, sA, latA, roadB, sB, latB, far = FAR) {
  // into the parking garage one sees from in front of its mouth only, as far as the ramp is straight
  if (roadB === 'garage' && roadA !== 'garage') return sight(roadB, sB, latB, roadA, sA, latA, far);
  if (roadA === 'garage') return roadB === roadA || (roadB === DOOR.road && sA < 55 && abs(sB - DOOR.s) < 9 + 240 / (sA + 12));
  if (ROAD[roadA].di !== ROAD[roadB].di) return false;
  if (roadA === roadB) return alongView(roadA, sA, sB, far);
  locate(roadA, sA, latA, V0);
  locate(roadB, sB, latB, V1);
  // from a slip road to the road it leaves: near by and both in the open
  for (const [r, s] of [
    [ROAD[roadA], sA],
    [ROAD[roadB], sB],
  ])
    if (r.ramp && r.path.top(clamp(s, 0, r.path.len)) < 20) return false;
  if (ROAD[roadA].ramp || ROAD[roadB].ramp) return hypot(V0.x - V1.x, V0.z - V1.z) < min(far, 130);
  return hypot(V0.x - V1.x, V0.z - V1.z) < far && clearView(V0.x, V0.z, V1.x, V1.z);
}
/** Fill in a target with where the player is */
export function aimAt(camp, out = {}) {
  const b = camp.body,
    v = b.along();
  if (camp.E.S.di === GARAGE) {
    // nobody follows up the ramp: they come to its mouth and wait there
    out.road = DOOR.road;
    out.s = DOOR.s;
    out.lat = -3.4;
    out.dir ||= 1;
    out.v = 0;
    return out;
  }
  out.road = camp.road;
  out.s = b.s;
  out.lat = b.lat;
  out.dir = abs(v) > 2 ? sg(v) : sg(cos(b.psi));
  out.v = v * out.dir;
  return out;
}

// what stands in the way, in the road frame of the car that is looking
const OB = Array.from({ length: 32 }, () => ({ s: 0, lat: 0, v: 0, len: 0, wid: 0, me: false }));
let obs = 0;
// the player, once a step
const me = { x: 0, z: 0, a: 0, road: '', s: 0, lat: 0, psi: 0 };

export class Chaser extends Body {
  constructor(camp, model, [length, width, off = 0], spec) {
    super(spec, width, length);
    this.off = off;
    this.camp = camp;
    this.far = FAR; // how far it can see
    this.o = model;
    this.on = false;
    this.road = 'roppongi';
    this.skill = 0.9;
    this.order = { mode: 'hold', t: null, ds: -7, dl: 0, push: 0, top: 60 };
    this.hit = { v: 0, by: '' };
    this.cs = { x: 0, z: 0, h: 0, a: 0 };
    this.aim = { s: 0, lat: 0 };
    // as traffic sees it (city.js, campaign.js)
    this.len = length;
    this.wid = width;
    this.dir = 1;
    this.yaw = 0;
    this.margin = 0.4;
    this.slim = this.frail = false;
    this.tough = 1;
    this.quarry = 0;
    this.harm = whole();
    this.id = 'hunt' + Chaser.n++;
    this.fxs = { m: model.group.matrixWorld, specs: model.specs, player: false, lock: 0, nitro: 0, shift: false };
  }
  static n = 0;
  join(road, s, lat, v = 0, dir = 1) {
    this.place(s, lat, v, dir > 0 ? 0 : PI);
    Object.assign(this, {
      on: true,
      road,
      spun: 0,
      out: false,
      dead: 0, // seconds without an engine
      held: 0, // seconds it stands before something that has just come down (js/hideouts-world.js)
      flat: 0, // seconds on soft tyres
      wary: null, // a strip it has seen
      unlit: false,
      signal: 0,
      still: 0,
      back: 0,
      eye: Math.random() * 0.12,
      to: lat,
      lost: false,
      brake: 0,
    });
    Object.assign(this, { late: 1, keen: 0, bent: 0, age: 0, gap: 1e9, sees: false, look: 0, smoke: 0, turnTo: '' });
    this.hit = { v: 0, by: '' }; // Body.place puts null here
    whole(this.harm);
    if (!this.camp.hostiles.includes(this)) this.camp.hostiles.push(this);
    this.locate();
    this.pose(0);
    return this;
  }
  leave() {
    this.on = false;
    this.o.group.visible = false;
  }
  locate() {
    locate(this.road, this.s, this.lat, this.cs);
    this.cs.h = this.cs.a + this.psi;
  }
  /** Which way along its road the car points */
  get face() {
    return sg(cos(this.psi));
  }
  half() {
    const R = ROAD[this.road];
    if (R.ramp || R.di === PASS) return R.half(this.s, sg(this.lat));
    if (R.di === DOWN || this.camp.E.defs[R.di].kind === 'street') return WALL;
    const t = max(1 - clamp((this.s - TUN + 24) / 30, 0, 1), clamp((this.s - (R.len - TUN) + 6) / 30, 0, 1));
    return 8.15 + (WALL - 8.15) * t;
  }

  /** On the mountain pass: how far out a car may drive to that side between here and x metres on, clear of the rail and of the drains */
  brim(side, x) {
    let most = 6.2 - RAIL - this.width / 2; // as wide as a hairpin: the lay-bys are not for driving
    const R = ROAD[this.road];
    for (let i = 0; i < 4; i++) {
      const s = this.s + (x * i) / 3;
      most = min(most, R.half(s, side) - RAIL - this.width / 2);
    }
    for (const g of GUTTERS)
      if (g.side === side && max(this.s, this.s + x) > g.from - 8 && min(this.s, this.s + x) < g.to + 8)
        most = min(most, R.half((g.from + g.to) / 2, side) - DRAIN - this.width / 2);
    return max(0, most);
  }

  // ---------- eyes ----------
  /** Everything solid nearby in this car's road frame. The player is only in the list as something to go round, not to stop for */
  look_() {
    const { traffic } = this.camp.E,
      R = ROAD[this.road],
      down = R.di === DOWN;
    obs = 0;
    if (R.di === this.camp.E.S.di && (down || !R.ramp))
      for (const t of traffic)
        if (t.on) down ? this.see(t.cs, t.v * t.dir, t.body || t.len, t.wid || 1.75) : this.near(t.s, t.lat, t.v, t.len, t.wid || 1.75);
    const alone = this.order.mode === 'lane' && this.order.bold;
    for (const o of this.camp.hostiles)
      if (o !== this && o.on && !alone) {
        if (o.road === this.road)
          this.near(
            o.s,
            o.lat,
            o.along(),
            o.length * abs(cos(o.psi)) + o.width * abs(sin(o.psi)),
            o.width * abs(cos(o.psi)) + o.length * abs(sin(o.psi)),
          );
        else if (down && ROAD[o.road].di === DOWN) this.see(o.cs, o.u, o.length, o.width);
      }
    // in a race they have joined, those they are not after
    const hot = this.camp.hot;
    if (hot) for (const q of this.camp.rivals) this.near(hot.place(q), q.lat, hot.speed(q), q.len, q.wid);
    // those on the slip roads
    if (R.di === this.camp.E.S.di)
      for (const c of this.camp.ramps.cars) if (R.ramp === c.X || R.ring) this.see(c.cs, c.v, c.t.len, c.t.wid || 1.75);
    for (const { T, g } of this.camp.hideouts?.lying || []) if (T.road === this.road) this.near(g.s, g.lat, 0, g.hl * 2, g.hw * 2); // it came down across a side of the road
    if (this.wary?.on && this.wary.road === this.road) this.near(this.wary.s, this.wary.lat, 0, 0.4, 5);
  }
  near(s, lat, v, len, wid) {
    if (abs(s - this.s) > 160 || obs > 30) return;
    const o = OB[obs++];
    o.s = s;
    o.lat = lat;
    o.v = v;
    o.len = len;
    o.wid = wid;
  }
  /** The same from the world: c {x, z, h}, v along its own heading */
  see(c, v, len, wid) {
    if (!c) return;
    const dx = c.x - this.cs.x,
      dz = c.z - this.cs.z;
    if (abs(dx) > 90 || abs(dz) > 90) return;
    const a = this.cs.a,
      q = c.h - a,
      along = dx * sin(a) - dz * cos(a),
      across = dx * cos(a) + dz * sin(a);
    this.near(this.s + along, this.lat + across, v * cos(q), abs(cos(q)) * len + abs(sin(q)) * wid, abs(cos(q)) * wid + abs(sin(q)) * len);
  }

  // ---------- where to ----------
  /** Works out this.aim, a point on (or beyond) this road to steer at, and returns the speed wanted */
  think(dt) {
    const o = this.order,
      way = o.t?.road && o.mode !== 'hold' && this.camp.ramps.way(this, o.t, (this.via ||= {})), // over a slip road
      T = way || (o.t?.road ? o.t : null),
      S = this.camp.E.S,
      R = ROAD[this.road],
      face = this.face,
      ld = clamp(abs(this.u) * 0.75, 7, 40),
      grip = this.spec.grip * G * (R.di === PASS ? 0.96 : 0.85) * (0.75 + 0.25 * this.skill) * (1 - 0.18 * this.wet); // the pass is their training ground
    let d = face,
      want = o.top * this.harm.pace,
      near = false,
      lat = null;
    this.look_();
    if (o.mode === 'lane') {
      this.turnTo = '';
      d = o.dir;
      lat = o.lat;
      near = true;
    } else if (T && T.road === this.road) {
      this.turnTo = '';
      const ds = T.s - this.s,
        goal = T.s + T.dir * o.ds;
      if (way) ((d = way.dir), (lat = way.lat));
      else if (o.mode === 'go') d = abs(ds) > 12 ? sg(ds) : T.dir || face;
      else {
        const ahead = -ds * T.dir; // how far in front of the target we are
        near = abs(ds) < 60;
        if (ahead > 0 && face === T.dir && T.v > 3 && ahead < 160) {
          // in front and going the same way: let it come to us
          d = face;
          want = max(5, T.v - clamp((this.s - goal) * T.dir * 0.35, -8, 16));
        } else {
          d = abs(ds) < 9 ? T.dir : sg(ds);
          if (d === T.dir) {
            const e = (goal - this.s) * d;
            want = max(0, T.v + sg(e) * min(sqrt(8 * abs(e)), e > 0 ? 16 : 10) + (abs(e) < 14 ? o.push : 0));
            if (T.v < 2 && e < 2) want = 0;
          } else if (abs(ds) < 170) {
            // it is coming at us: slow down and stand in its way
            want = 11;
            lat = T.lat;
          }
        }
        if (near && lat === null && d === T.dir) lat = clamp(T.lat + T.dir * o.dl, -6.4, 6.4);
        // over into a slip lane after it
        if (T.lat < -6.6 && near && R.ring) lat = this.camp.ramps.lane(this) ?? lat;
      }
    } else if (T && R.di === DOWN && ROAD[T.road].di === DOWN) {
      const r = this.corner(T, ld, grip);
      if (r >= 0) {
        this.keen = min(o.top * this.harm.pace, r);
        return min(this.keen, this.room(sg(this.aim.s - this.s)));
      }
      d = this.aim.s > this.s ? 1 : -1;
      lat = this.aim.lat;
      want = min(want, -r);
    }
    const pass = R.di === PASS;
    if (pass) {
      // one lane each way: the line through the bends, and beside its target only when it is there. Never off the edge or into a drain
      if (o.fix < 50)
        lat = o.fix; // js/passchase.js
      else if (!(near && abs(T.s - this.s) < 16 && d === T.dir)) lat = lineAt(this.s + d * ld);
      lat = clamp(lat, -this.brim(-1, d * ld), this.brim(1, d * ld));
      near = true;
    }
    if ((this.eye -= dt) <= 0) {
      this.eye = 0.12 + 0.1 * (1 - this.skill);
      this.to = this.line(d, lat, near);
    }
    if (way && way.calm) want = min(want, way.calm);
    // bends
    if (!R.path.open || R.ramp)
      for (let i = pass ? 0 : 1; i < (pass ? 11 : 6); i++) {
        const x = (i * i * ld) / (pass ? 24 : 6), // closer together there: a short bend must not slip through
          c = bend(this.road, this.s + d * x),
          k = pass ? abs(c / max(0.5, 1 - c * this.lat)) : abs(c); // on so tight a road the inside is a tighter bend
        if (k > 1e-4)
          want = min(want, sqrt((grip / k) * (pass ? min(this.late, k < 0.02 ? 0.85 : 1) : this.late) + 2 * (pass ? 6 : 6) * x));
      }
    want = min(want, (this.flat > 0 ? min(o.top, 19) : o.top) * this.harm.pace); // no faster than its damage lets it
    this.aim.s = this.s + d * ld;
    this.aim.lat = pass ? clamp(this.to, -this.brim(-1, d * 12), this.brim(1, d * 12)) : this.to;
    this.keen = want;
    return min(want, this.room(d));
  }
  /** The best line across the road. want: the one it would like, or null */
  line(d, want, near) {
    this.narrow = !!ROAD[this.road].ramp;
    const home = want ?? (this.narrow ? 0 : -3.4 * d),
      v = abs(this.along());
    const pass = ROAD[this.road].di === PASS,
      lines = pass ? KEEP : LINES,
      left = pass ? this.brim(-1, d * 24) : 0,
      right = pass ? this.brim(1, d * 24) : 0;
    let best = 1e9,
      to = this.to;
    for (let i = want === null ? 0 : -1, n = lines.length + (this.slim ? 2 : 0); i < n; i++) {
      const l = i < 0 ? want : (lines[i] ?? BETWEEN[i - lines.length]);
      if (i >= 0 && this.narrow && abs(l) > 2.4) continue;
      if (i >= 0 && pass && (l < -left || l > right)) continue;
      let c = abs(l - home) * (want === null ? 0.35 : 0.9) + abs(l - this.lat) * 0.25 + (near ? 0 : l * d > 0 ? 1 + l * d * 0.3 : 0);
      for (let k = 0; k < obs; k++) {
        const o = OB[k],
          g = (o.s - this.s) * d - (o.len + this.length) / 2,
          cl = v - o.v * d;
        if (g < -o.len - this.length) continue;
        if (abs(o.lat - l) > (o.wid + this.width) / 2 + this.margin) {
          // somebody alongside, in between
          if (g < 1 + max(0, cl) * 0.4 && (o.lat - this.lat) * (l - o.lat) > 0) c += 12;
          continue;
        }
        const t = g / max(cl, 0.5);
        if (g < 5) c += abs(o.lat - this.lat) < 1.6 ? 6 : 13;
        else if (cl > 0 && t < 2.4 + this.skill) c += (2.4 + this.skill - t) * 8;
      }
      if (c < best) {
        best = c;
        to = l;
      }
    }
    return to;
  }
  /** The speed that the car in front allows. Less skill, later on the brakes */
  room(d) {
    let want = 1e9;
    const v = this.along() * d,
      late = 0.55 + 0.6 * this.skill;
    for (let k = 0; k < obs; k++) {
      const o = OB[k],
        g = (o.s - this.s) * d - (o.len + this.length) / 2,
        ov = o.v * d,
        cl = max(0, v - ov);
      if (
        g > -1 &&
        g < 5 + cl * late * 0.55 + (cl * cl) / 15 &&
        abs(o.lat - this.lat - this.across() * 0.25) < (o.wid + this.width) / 2 + 0.05
      )
        want = min(want, max(0, ov + (g < 5 ? g * 0.9 : sqrt(14 * (g - 3.55)))));
    }
    return want;
  }
  /** On the way to another road downtown. Returns the speed for the corner with this.aim set, or minus the speed when only heading for it */
  corner(T, ld, grip) {
    const R = ROAD[this.road],
      E = ROAD[T.road];
    let c = null,
      d2 = 1;
    if (R.axis !== E.axis) {
      for (const x of R.cross) if (x.road === T.road) c = x;
      d2 = abs(T.s - c.cs) > 10 ? sg(T.s - c.cs) : T.dir;
    } else {
      // side by side: over whichever crossing road costs least
      let best = 1e9;
      for (const x of R.cross) {
        const X = ROAD[x.road];
        let sg_ = 0;
        for (const y of X.cross) if (y.road === T.road) sg_ = y.s;
        for (const y of E.cross)
          if (y.road === x.road) {
            const there = abs(T.s + T.dir * T.v * 2 - y.s),
              turn = (x.s - this.s) * this.face < -6 ? 70 : 0,
              cost = abs(x.s - this.s) + there + turn - (this.turnTo === x.road ? 45 : 0);
            if (cost < best) {
              best = cost;
              c = x;
              d2 = sg(sg_ - x.cs);
            }
          }
      }
    }
    if (this.turnTo !== c.road) {
      this.turnTo = c.road;
      this.late = 0.85 + 0.35 * this.skill + (Math.random() < (1 - this.skill) * 0.8 ? 0.9 : 0); // now and then it comes in far too fast
    }
    const face = this.face,
      off = this.s - c.s,
      d1 = abs(off) < 10 ? face : -sg(off),
      x = off * d1,
      y = this.lat * d1,
      a2 = ROAD[c.road].path.pt[min(ROAD[c.road].path.len, c.cs) | 0][2] + (d2 < 0 ? PI : 0),
      turn = sin(a2 - (R.path.pt[c.s | 0][2] + (d1 < 0 ? PI : 0))) > 0 ? 1 : -1,
      r = turn < 0 ? 17 : 26,
      e1 = turn < 0 ? 0.8 : -4.6,
      x0 = turn * 3 - r; // the arc begins here and ends on the line of the lane over there
    const vt = sqrt(grip * r) * sqrt(this.late),
      v = sqrt(vt * vt + 2 * 5.5 * max(0, x0 - x));
    if (x < x0 - 12) {
      this.aim.s = this.s + d1 * ld;
      this.aim.lat = e1 * d1;
      return -v;
    }
    let w = x < x0 ? x - x0 : r * clamp(atan2(x - x0, r - turn * (y - e1)), 0, Q);
    w += min(ld, 12);
    let ax, ay;
    if (w < 0) ((ax = x0 + w), (ay = e1));
    else if (w < r * Q) ((ax = x0 + r * sin(w / r)), (ay = e1 + turn * r * (1 - cos(w / r))));
    else ((ax = x0 + r), (ay = e1 + turn * (r + w - r * Q)));
    this.aim.s = c.s + ax * d1;
    this.aim.lat = ay * d1;
    return v;
  }

  // ---------- the car itself ----------
  /** steer: the bend asked for (1/m), want: the speed asked for */
  drive_(dt, steer, want) {
    if (this.dead > 0) this.dead -= dt;
    if (this.flat > 0) this.flat -= dt;
    const p = this.spec,
      mu = p.grip * (1 - 0.2 * this.wet) * G * (this.flat > 0 ? 0.6 : 1) * this.harm.hold, // soft tyres: js/tools.js
      loose = this.spun > 0,
      u = this.u;
    let ax;
    if ((this.out && !this.frail) || (loose && abs(u) + abs(this.w) > 1)) ax = -sg(u) * min(abs(u) / dt, mu * 0.5);
    else if (want < 0) ax = clamp((want - u) / dt, -4.5, 6);
    else {
      const dv = want - u;
      ax =
        dv > 0 && this.dead > 0
          ? -min(max(u, 0) / dt, 2.4)
          : dv > 0
            ? min(dv / dt, u < -0.2 ? 8 : max(0.1, accel(p, max(u, 0)) * this.harm.pull))
            : max(dv / dt, -min(p.brake * 9, mu));
    }
    this.brake = ax < -2 && want >= 0 ? 1 : 0;
    // the hill pulls: what the engine or the brakes have left makes up for it
    const R = ROAD[this.road],
      town = R.di === DOWN && !R.ramp;
    if ((R.di === PASS || town) && (abs(u) > 0.3 || want !== 0)) {
      const pull = -G * (town ? R.path.slope(this.s) : grade(this.s, this.lat)) * cos(this.psi);
      if (want - u > 0.5 || want < 0) ax += pull;
    }
    const side = mu * sqrt(max(0.3, 1 - (ax / mu) ** 2 * 0.7)) * (loose ? 0.45 : 1),
      most = (side * 0.94) / max(abs(u), 3);
    if (loose) {
      this.spun -= dt;
      this.r *= Math.exp(-dt * 1.1);
    } else {
      const r = clamp(u * clamp(steer + this.harm.veer * 0.004, -LOCK, LOCK), -most, most); // a bad wheel drags
      this.r += clamp(r - this.r, -9 * dt, 9 * dt);
    }
    // the tyres hold the car to where it points, as far as they can
    const hold = clamp(u * this.r - this.w * (loose ? 3 : 9), -side, side);
    this.w += (hold - u * this.r) * dt;
    this.u += (ax + this.w * this.r) * dt;
    if (abs(u) < 0.3 && want === 0 && !loose) this.u = this.w = this.r = 0;
    const k = bend(this.road, this.s),
      vs = this.along(),
      ds = vs / max(0.3, 1 - k * this.lat);
    this.s += ds * dt;
    this.lat += this.across() * dt;
    this.psi = wrap(this.psi + (this.r - k * ds) * dt);
    this.beta = atan2(this.w, max(abs(this.u), 3));
  }
  /** f, r: where on the car, from its middle: 1 forward is its nose, 1 right its right door */
  knock(v, by, f = 1, r = 0) {
    if (this.frail) {
      if (this.out) return;
      // a touch, and it gives up: over to the kerb, a foot down. Nobody falls
      this.hit.v = v;
      this.hit.by = by;
      strike(this.harm, 0.3, f, r, by === 'player');
      this.out = this.harm.out = true;
      this.spun = 0;
      this.r = 0;
      this.w *= 0.3;
      this.limp = 4;
      Object.assign(this.order, {
        mode: 'lane',
        t: null,
        dir: this.face,
        lat: 6.7 * (abs(this.lat) < 1 ? -this.face : sg(this.lat)),
        top: 12,
        push: 0,
      });
      return;
    }
    // shoved by the player into this wall or car? See js/takedown.js
    let slam = 0;
    if (by === 'player') this.camp.takedown?.shoved(this, v);
    else if (by !== 'ram') slam = this.camp.takedown?.slammed(this, v) || 0;
    if (v > this.hit.v) {
      this.hit.v = v;
      this.hit.by = by;
    }
    if (v > 3) this.camp.police.wire.tell('knock', this, v, by); // js/chase.js: only heard while a chase is on
    const mine = by === 'player' || (this.quarry && by === 'ram');
    if (by === 'fall') crush(this.harm);
    else
      strike(
        this.harm,
        max(slam * this.tough, force(v, mine ? 'player' : by, this.tough * ((mine && this.quarry) || 1))),
        f,
        r,
        mine || slam > 0,
      );
    if (this.harm.out && !this.out) this.finish(slam > 0);
  }
  /** Its car is finished: it slews across a lane and stops. shoved: by a push that was meant */
  finish(shoved = false) {
    this.out = true;
    this.tdOut = shoved;
    this.spun = max(this.spun, 1.5);
    this.r += (this.r < 0 ? -1 : 1) * 1.4;
  }
  step(dt) {
    const { S } = this.camp.E,
      R = ROAD[this.road],
      tunnel = R.ramp
        ? R.path.top(clamp(this.s, 0, R.path.len)) < 20
        : !R.path.open && (this.s < TUN || (this.s > R.len - TUN && !R.path.dead));
    this.age += dt;
    cool(this.harm, dt);
    if (this.harm.out && !this.out) this.finish(); // by spikes or an engine lock, without a blow
    this.wet = tunnel ? 0 : S.rain;
    let want = 0,
      steer = 0;
    if (this.out && this.frail) this.limp -= dt;
    if ((!this.out || (this.frail && this.limp > 0)) && this.order.mode !== 'hold') {
      want = this.think(dt);
      if (this.out) want = min(want, this.limp * 3.5);
      const dx = this.aim.s - this.s,
        dy = this.aim.lat - this.lat,
        a = wrap(atan2(dy, dx) - this.psi);
      if (abs(a) > 1.1) {
        // facing the wrong way: slow, then round on full lock
        want = min(want, 7);
        steer = sg(a) * LOCK;
        if (this.bent && abs(a) > 2.4) steer = this.bent * LOCK;
        else this.bent = sg(a);
      } else {
        this.bent = 0;
        steer = (2 * sin(a)) / hypot(dx, dy) + bend(this.road, this.s) * cos(this.psi);
        if (abs(a) > 0.5) want = min(want, 14);
      }
      // against a wall or somebody: back off with the wheel over, then try again
      if (this.back > 0) {
        this.back -= dt;
        want = -5;
        steer = -steer || LOCK * 0.5;
        if (abs(a) > 0.4) steer = -sg(a) * LOCK;
        if (this.back <= 0) this.still = 0;
      } else if (this.keen > 2.5 && this.speed < 1.2 && this.spun <= 0) {
        // longer when it is only waiting for somebody, and never all at once
        this.still += want > 2.5 ? dt : dt * (0.2 + 0.5 * Math.random());
        if (this.still > 0.7) this.back = 1.1 + Math.random() * 0.7 + (this.camp.hideouts?.close(this) ? 1.6 : 0); // more room for the way round
      } else this.still = max(0, this.still - dt);
    }
    if (this.held > 0) {
      this.held -= dt;
      want = this.still = this.back = 0;
    }
    const n = max(1, Math.ceil((this.speed * dt) / 0.6));
    for (let i = 0; i < n; i++) {
      this.drive_(dt / n, steer, want);
      this.walls_(dt);
      const to = slip.move(this, this.road);
      if (to) {
        this.road = to;
        this.to = this.lat;
        this.eye = 0;
        this.late = 1;
        this.turnTo = '';
      }
    }
    if (R.ramp) this.camp.ramps.relabel(this);
    // a bent frame wanders
    if (this.harm.frame > 0.4 && this.u > 8 && !this.out) this.r += sin(this.age * 2.3) * (this.harm.frame - 0.4) * 1.2 * dt;
    this.steerNow = clamp(steer * 9, -1, 1);
    this.locate();
    this.gap = ROAD[this.road].di === S.di ? hypot(this.cs.x - me.x, this.cs.z - me.z) : (this.camp.ramps.gap(this) ?? 1e9);
    if ((this.look -= dt) <= 0) {
      this.look = 0.18;
      this.sees =
        this.gap < 95 && ROAD[this.road].di !== S.di
          ? true
          : sight(this.road, this.s, this.lat, me.road, me.s, me.lat, this.far) && (!this.eyes || this.eyes(this));
    }
  }
  walls_(dt = 0) {
    const R = ROAD[this.road],
      side = sg(this.lat),
      half = this.half(),
      slipped = slip.hold(this, this.road),
      fallen = this.camp.hideouts?.block(this);
    if (fallen) this.wall(fallen.v);
    if (slipped !== undefined) {
      if (slipped) this.wall(slipped.v);
      return;
    }
    if (R.di === PASS) {
      const h = passWalls(this);
      if (h) this.wall(h.v);
      // knocked towards a drain it steps back out of it at once: those are the player's
      if (!this.out)
        for (const g of GUTTERS) {
          if (this.s < g.from || this.s > g.to) continue;
          const over = g.side * this.lat + this.width / 2 - R.half(this.s, g.side) + 1.3;
          if (over > 0) this.lat -= g.side * min(over, 2.5 * dt);
        }
      return;
    }
    if (R.di === DOWN) {
      const c = crossAt(this.road, this.s, 40);
      if (c) {
        if (abs(this.s - c.s) > 16 && abs(this.lat) + this.reach(0, side) < half) return;
        const h = this.camp.walls(c, this, this.road);
        if (h) this.wall(h.v);
        if (abs(this.lat) > 7.6 && abs(this.s - c.s) <= WALL) {
          const p = reproject(this.road, c.road, this.s, this.lat);
          this.s = p.s;
          this.lat = p.lat;
          this.psi = wrap(this.psi + p.turn);
          this.road = c.road;
          this.to = p.lat;
          this.eye = 0;
          this.late = 1;
        }
        return;
      }
    }
    const over = abs(this.lat) + this.reach(0, side) - half;
    if (over > 0) {
      this.lat -= side * over;
      const h = this.touch(0, side);
      if (h) this.wall(h.v);
    }
  }
  wall(v) {
    if (v < 1.5) return;
    // along the wall it is the side that suffers, nose on the front
    const side = sg(this.lat);
    this.knock(v, 'wall', side * sin(this.psi) + 0.25 * sg(this.u), side * cos(this.psi));
    if (v > 6) this.spun = max(this.spun, 0.4 + v * 0.05);
    this.noise(v);
    const { fx } = this.camp.E;
    if (this.gap < 120 && v > 3) fx.dust(tmp().set(this.cs.x, 0.4 + this.level, this.cs.z), clamp(v / 14, 0.2, 1));
  }
  /** How high the road lies under it, where that matters: the mountain pass and downtown */
  get level() {
    const R = ROAD[this.road];
    return R.di === PASS ? R.path.y(this.s) : R.di === DOWN && !R.ramp ? hill(this.cs.x, this.cs.z) : 0;
  }
  /** A crash heard from where the player is */
  noise(v) {
    const loud = clamp(1 - this.gap / 90, 0, 1) * clamp(v / 14, 0, 1);
    if (loud > 0.05 && this.gap > 6) this.camp.E.P.sfx?.(v > 3.5 ? 'hit' : 'scrape', loud);
  }
  pose(dt) {
    const S = this.camp.E.S,
      g = this.o.group,
      R = ROAD[this.road],
      seen = this.on && R.di === town(S.di) && (R.path.open || (this.s > 2 && this.s < R.len - 2));
    g.visible = seen;
    this.v = this.u; // for traffic, which looks at v * dir along the heading
    if (!seen) return;
    const k = R.ramp ? R.path.slope(clamp(this.s, 0, R.path.len)) : 0;
    g.position.set(this.cs.x, k || R.ramp ? R.path.y(clamp(this.s, 0, R.path.len)) : this.level, this.cs.z);
    g.rotation.order = 'YXZ';
    g.rotation.set(k ? atan2(k * cos(this.psi), 1) : 0, -this.cs.h, k ? atan2(-k * sin(this.psi), 1) : 0);
    if (R.di === PASS) lean(g, R.path, this.s, this.lat, this.psi);
    else if (R.di === DOWN && !R.ramp) stand(g, this.cs.x, this.cs.z, this.cs.h);
    g.updateMatrixWorld(true);
    pose_.dt = dt;
    pose_.t = S.t;
    pose_.speed = this.u;
    pose_.steer = this.steerNow || 0;
    pose_.brake = this.brake;
    pose_.lights = !this.unlit;
    pose_.indicator = this.signal || 0;
    pose_.rain = S.rain;
    pose_.roll = clamp(this.r * this.u * 0.004, -0.05, 0.05);
    pose_.turn = this.r * this.u;
    this.o.update(pose_);
    if (this.fxs.specs && this.gap < 140 && dt > 0) {
      const f = this.fxs,
        side = abs(this.w) / 9;
      f.speed = this.speed;
      f.slip = this.spun > 0 && this.speed > 3 ? 0.8 : clamp(side - 0.1, 0, 0.6) + (this.brake && this.u > 12 ? 0.25 : 0);
      f.throttle = this.brake ? 0 : 1;
      f.brake = this.brake;
      f.rain = S.rain;
      f.tun = S.tun;
      this.camp.E.fx.car(this.id, f, dt);
    }
    if ((this.out || this.harm.engine > 0.5) && !this.frail && (this.smoke -= dt) <= 0 && this.gap < 150) {
      this.smoke = this.out ? 0.35 : 0.9 - 0.55 * this.harm.engine;
      this.camp.E.fx.steam?.(this.cs.x + sin(this.cs.h) * 1.7, 0.95 + this.level, this.cs.z - cos(this.cs.h) * 1.7);
    }
  }
}
const pose_ = { dt: 0, t: 0, speed: 0, steer: 0, brake: 0, lights: true, rain: 0, pitch: 0, roll: 0, turn: 0, indicator: 0 };
let v3;
const tmp = () => (v3 ||= me.v3.clone());

// ---------- contacts ----------
/** Car b as a box in the road frame of a (both {road, s, lat, psi, x, z, a}) */
function boxFor(a, b, o) {
  let turn = 0;
  if (a.road === b.road) {
    box.s = o.s;
    box.lat = o.lat;
  } else {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    turn = wrap(b.a - a.a);
    box.s = a.s + dx * sin(a.a) - dz * cos(a.a);
    box.lat = a.lat + dx * cos(a.a) + dz * sin(a.a);
  }
  const c = cos(turn),
    q = sin(turn),
    vs = o.along(),
    vl = o.across();
  box.v = vs * c - vl * q;
  box.vl = vs * q + vl * c;
  box.psi = o.psi + turn;
  box.len = o.length;
  box.wid = o.width;
  box.off = o.off;
  box.mass = o.spec.mass;
  box.r = 0;
  was.s = box.s;
  was.lat = box.lat;
  was.v = box.v;
  was.vl = box.vl;
  return turn;
}
const was = { s: 0, lat: 0, v: 0, vl: 0 };
/** What the box went through, back onto the car it stood for */
function answer(o, turn, hard, by, from) {
  if (box.s === was.s && box.lat === was.lat && box.v === was.v && box.vl === was.vl) return;
  const c = cos(turn),
    q = sin(turn),
    ds = box.s - was.s,
    dl = box.lat - was.lat;
  o.s += ds * c + dl * q;
  o.lat += -ds * q + dl * c;
  o.setRoad(box.v * c + box.vl * q, -box.v * q + box.vl * c);
  o.r += box.r;
  shaken(o, hard, box.r, by, from);
  o.walls_();
  o.locate();
}
/** from {x, z}: where whatever it was came from, in the world */
function shaken(o, hard, spin, by, from) {
  if (hard > 0.8) {
    const dx = from.x - o.cs.x,
      dz = from.z - o.cs.z,
      { h } = o.cs;
    o.knock(hard, by, (dx * sin(h) - dz * cos(h)) / o.length, (dx * cos(h) + dz * sin(h)) / o.width);
  }
  if (o.frail) return;
  if (hard > 3.2 || abs(spin) > 0.75) o.spun = max(o.spun, clamp(0.25 + hard * 0.09 + abs(spin) * 0.75, 0, 2.6));
}
/** One on a slip road and one on the road beside it: not when the one is far above the other */
const level = (h, camp) => (ROAD[h.road].ramp || ROAD[me.road].ramp) && abs(height(h.road, h.s) - height(me.road, camp.body.s)) < 2.5;
const height = (road, s) => (ROAD[road].ramp ? ROAD[road].path.y(clamp(s, 0, ROAD[road].path.len)) : 0);
/** Every car in camp.hostiles, one step: drive, hit things, draw. Call after the player and the traffic have moved */
export function hunt(camp, dt) {
  const list = camp.hostiles;
  if (!list.length) return;
  const b = camp.body,
    { traffic, S } = camp.E;
  me.v3 ||= camp.v3;
  me.road = camp.road;
  me.s = b.s;
  me.lat = b.lat;
  me.psi = b.psi;
  locate(me.road, b.s, b.lat, me);
  me.h = me.a + b.psi;
  let gone = false;
  for (const h of list) {
    if (!h.on) {
      gone = true;
      continue;
    }
    h.step(dt);
    if (!Number.isFinite(h.s + h.lat + h.u + h.w + h.r + h.psi)) {
      h.leave();
      continue;
    }
    // the player
    if (h.gap < 14 && town(ROAD[h.road].di) === town(S.di) && (h.road === me.road || town(S.di) === DOWN || level(h, camp))) {
      const A = h.cs;
      A.road = h.road;
      const dx = A.x - me.x,
        dz = A.z - me.z,
        fast = (sin(me.a) * b.along() + cos(me.a) * b.across()) * dx + (-cos(me.a) * b.along() + sin(me.a) * b.across()) * dz, // player towards it
        come = -((sin(A.a) * h.along() + cos(A.a) * h.across()) * dx + (-cos(A.a) * h.along() + sin(A.a) * h.across()) * dz),
        turn = boxFor(me, A, h),
        hard = camp.bump(box, dt);
      answer(h, turn, hard, fast > come ? 'player' : 'ram', me);
      me.s = b.s;
      me.lat = b.lat;
      locate(me.road, b.s, b.lat, me);
    }
    // the traffic is only where the player is
    for (const t of traffic)
      if (t.on && ROAD[h.road].di === town(S.di) && (town(S.di) === DOWN || ROAD[h.road].ring))
        town(S.di) === DOWN ? cityHit(camp, h, t, dt) : ringHit(h, t, dt);
    for (const o of list)
      if (o !== h && o.on && o.id > h.id && abs(o.cs.x - h.cs.x) < 12 && abs(o.cs.z - h.cs.z) < 12) {
        const A = h.cs,
          B = o.cs;
        A.road = h.road;
        A.s = h.s;
        A.lat = h.lat;
        B.road = o.road;
        const turn = boxFor(A, B, o),
          c = collide(h, box, dt);
        if (c) shaken(h, c.v, h.r * 0.5, 'mate', B);
        answer(o, turn, c ? c.v : 0, 'mate', A);
      }
    if (h.on) {
      if (ROAD[h.road].di === PASS) passWalls(h); // so narrow a road: a push from somebody may have put it over the rail
      h.locate();
      h.pose(dt);
    }
  }
  if (gone) for (let i = list.length - 1; i >= 0; i--) if (!list[i].on) list.splice(i, 1);
}
function ringHit(h, t, dt) {
  if (abs(t.s - h.s) > 14) return;
  box.s = t.s;
  box.lat = t.lat;
  box.v = t.v;
  box.vl = t.vl || 0;
  box.psi = (t.yaw || 0) + atan2(box.vl, max(6, abs(t.v))) * t.dir;
  box.len = t.body || t.len;
  box.wid = t.wid || 1.75;
  box.off = (t.off || 0) * t.dir;
  box.mass = t.mass || 1350;
  box.r = 0;
  const c = collide(h, box, dt);
  if (!c) return;
  const kerb = WALL - box.wid / 2;
  t.s = box.s;
  t.lat = clamp(box.lat, -kerb, kerb);
  t.v = box.v;
  t.vl = box.vl;
  if (c.v > 2.5) {
    t.stun = 2.2 + Math.random() * 2;
    t.spin = box.r;
    t.side = 9;
  }
  shaken(h, c.v, h.r * 0.4, 'car', locate(h.road, t.s, t.lat, V1));
  h.noise(c.v);
}
const who = { x: 0, z: 0, h: 0, fx: 0, fz: 0, rx: 0, rz: 0, roadH: 0 };
function cityHit(camp, h, t, dt) {
  const c = t.cs;
  if (!c || abs(c.x - h.cs.x) > 14 || abs(c.z - h.cs.z) > 14) return;
  who.x = h.cs.x;
  who.z = h.cs.z;
  who.roadH = h.cs.a;
  who.fx = who.rz = sin(h.cs.a);
  who.fz = -cos(h.cs.a);
  who.rx = -who.fz;
  const hard = cityContact(t, camp, dt, h, who);
  if (!hard) return;
  shaken(h, hard, h.r * 0.4, 'car', c);
  h.noise(hard);
  h.locate();
}
/** The player went through a tunnel and the district changed: from, to: road names, ds: what is added to s, dir: which way it drove */
export function carry(camp, from, to, ds, dir) {
  for (const h of camp.hostiles) {
    if (!h.on) continue;
    if (h.road !== from || ROAD[to].di > DOWN) {
      // elsewhere, or the player took the mountain road: nobody follows there
      h.lost = true;
      h.leave();
      continue;
    }
    const way = exits(from, dir),
      branch = way[1] === to ? 1 : 0,
      end = dir > 0 ? ROAD[from].len - SWAP : SWAP;
    // the lane at the fork picks the tunnel: one that got there before the player may be in the other
    if (camp.free && way[1] && (h.s - end) * dir > 0 && (h.lat * dir < -FORK.lat ? 1 : 0) !== branch) {
      h.lost = true;
      h.leave();
      continue;
    }
    h.s += ds;
    h.road = to;
    h.turnTo = '';
    h.locate();
  }
}
/** Take every one of them off the road */
export function callOff(camp) {
  for (const h of camp.hostiles) h.leave();
  camp.hostiles.length = 0;
}
