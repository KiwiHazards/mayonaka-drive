// The slip roads between the expressways and downtown in the campaign: when they are open, the way from one road to the next, the
// change of world half way round the covered bend, the traffic on them, and what a car that hunts you needs to know to follow.
// The line and its walls: js/ramps.js. The looks: js/districts/ramps.js. They are open in free roam only. An event finds the old walls:
// beside the ring's expressways the slip road still stands there then, behind a row of blocks (`keep`).
import { U, clamp, lerp } from './kit.js';
import { ROAD, RAMPS, RING, DOWN, WALL, streets, signal } from './net.js';
import * as M from './ramps.js';
import { buildEnd, carve, reachOf, hollow, blocksAcross } from './districts/ramps.js';
import { hull, box } from './crash.js';
import { lonely, homeRoad } from './places.js';

const { sin, cos, abs, min, max, hypot, PI } = Math,
  sg = x => (x < 0 ? -1 : 1),
  wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI,
  BLIND = 78, // this far into the covered bend nothing outside can be seen
  Q = {};
const GIVE = 28, // an entry's car is this far along the kerb lane before it is over its edge: until here it can wait for a gap
  AT = {},
  KERB = [],
  SEEN = [];

/** The slip road whose lane opens beside this s of a ring road, or null */
export function beside(road, s, back) {
  if (!streets.ramps) return null;
  // (back: also a lane on the far side of the road, whose slip road counts the other way: js/daikoku.js)
  for (const X of RAMPS) if (X.ring === road && (X.fr?.flip ? back && s > X.real.zone[0] && s < X.real.zone[1] : M.beside(X, s))) return X;
  return null;
}
/** Push b off the walls of a slip road, or of the ring beside one. Undefined where this file has no say, else the hit or null */
export function hold(b, road) {
  const R = ROAD[road];
  if (R.ramp) return M.walls(b, R);
  if (!R.ring) return undefined;
  const X = beside(road, b.s);
  return X ? M.ringWalls(b, X) : undefined;
}
/** The road b belongs on now, its s, lat and psi changed to match, or null if nothing changes. The two halves of a slip road are left to
 *  the one who shows the world. turn.a: what was added to psi */
export const turn = { a: 0, from: 0 };
export function move(b, road) {
  if (!streets.ramps) return null;
  const R = ROAD[road];
  let to = null,
    near = 0;
  if (R.next) {
    // roads that are parts of one line (js/daikoku.js): only the counting changes
    const id = R.next(b);
    if (id || R.end !== 'h') return id && ((turn.a = 0), (turn.from = b.lat), id);
  }
  if (R.ramp) {
    const X = R.ramp,
      u = R.u0 + b.s;
    if (R.end === 'h') {
      if (!M.toRing(b, X)) return null;
      to = ROAD[X.ring];
      near = X.at + X.f * (X.exit ? u : X.len - u);
      if (X.fr) near = X.fr.real(near); // (it hangs on a line beside its road, which counts its own way)
    } else {
      const j = X.exit ? X.len - u : u;
      if (j > -0.3) return null;
      to = ROAD[X.street];
      near = to.len - 4;
      // the street's line is straight: no search needed, and it goes on past its end
      const d = X.exit ? -1 : 1,
        lat = (b.lat - 3.1) * d,
        s = X.cross + 7.75 + j;
      turn.a = X.exit ? PI : 0;
      turn.from = b.lat;
      b.s = s;
      b.lat = lat;
      b.psi = wrap(b.psi + turn.a);
      return to.id;
    }
  } else if (R.ring || R.far?.slip) {
    const X = beside(road, b.s, true);
    if (!X) return null;
    const at = X.fr ? { s: X.fr.s(b.s), lat: X.fr.lat(b.lat) } : b;
    if (!M.offRing(at, X)) return null;
    to = X.rh;
    near = (X.exit ? (at.s - X.at) * X.f : X.len - (at.s - X.at) * X.f) - X.uh;
  } else if (R.di === DOWN) {
    const c = R.cross[R.cross.length - 1],
      X = c.ramp;
    if (!X || b.s < c.s + WALL + 0.3) return null;
    const j = b.s - c.s - WALL,
      d = X.exit ? -1 : 1;
    turn.a = X.exit ? PI : 0;
    turn.from = b.lat;
    b.lat = b.lat * d + 3.1;
    b.s = X.exit ? X.rc.len - j : j;
    b.psi = wrap(b.psi + turn.a);
    return X.rc.id;
  } else return null;
  turn.from = b.lat;
  turn.a = M.carry(b, R.path, to.path, near);
  return to.id;
}

/** For the cameras: metres of slip lane beyond the ring's left edge, given back a little before the tip */
const beyond = list => (s, lat) => {
  if (lat > -7) return 0;
  for (const X of list) if (M.beside(X, s)) return max(0, M.edge(X, s, -99) - 8.15) * clamp(((X.n - s) * X.f) / 14, 0, 1);
  return 0;
};
export class Onramps {
  constructor(camp) {
    this.camp = camp;
    this.sets = {}; // what is built of each world, by di
    this.shown = false;
    this.cars = []; // traffic on the slip roads
    this.eye = { s: 0, lat: -14, u: 0, v: 0, speed: 0, psi: 0, length: 4.4, width: 1.8, along: () => this.eye.v };
    this.best = [];
    // the outside cameras may use the lane beside the expressway
    for (const X of RAMPS)
      X.ringPath.extra = (s, lat) => {
        const Y = lat < 0 && beside(X.ring, s);
        return Y ? max(0, M.edge(Y, s, lat) - M.EDGE) : 0;
      };
  }
  /** The slip road the player is on, or null */
  get on() {
    const { S } = this.camp.E;
    return (S.camp && ROAD[S.road]?.ramp) || null;
  }
  /** u of the player on it */
  get u() {
    const { S } = this.camp.E;
    return ROAD[S.road].u0 + this.camp.body.s;
  }

  // ---------- open and shut ----------
  /** Everything of world di, built once */
  build(di) {
    const w = this.camp.E.worlds()[di];
    if (di > DOWN) {
      // a place of the big map builds its own end of a slip road, and is taken down again: what it has now
      if (!w?.ends) return (this.sets[di] = undefined);
      if (this.sets[di]?.w !== w) this.sets[di] = { w, ends: w.ends, lights: null, rms: w.rms, was: w.lights, open: null };
      return this.sets[di];
    }
    if (this.sets[di] || !w) return this.sets[di];
    const ends = [],
      roads = w.rms || [w.rm]; // the roads keep their surface
    for (const X of RAMPS) {
      const R = [X.rh, X.rc].find(r => r.di === di);
      if (!R || (X.far && R !== X.rh)) continue;
      const e = buildEnd(X, R.end, X.ringPath, (x, z) => this.busy(X, di, x, z));
      e.X = X;
      e.R = R;
      e.group.visible = false;
      if (di < DOWN) e.group.add((e.shut = blocksAcross(X, X.ringPath, e.mats[0])));
      ends.push(e);
      // room for it: the road and what stands round its mouth
      const near =
          R.end === 'h'
            ? X.exit
              ? [X.un, X.cover[0] + 70]
              : [X.cover[1] - 70, X.un]
            : X.exit
              ? [X.cover[1] - 70, X.len]
              : [0, X.cover[0] + 70],
        pts = [];
      for (let u = near[0]; u <= near[1]; u += 3) {
        const p = R.path.at(u - R.u0);
        pts.push([p.x, p.z, p.a, p.y, u]);
      }
      const b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 },
        grow = (x, z, r) => ((b.x0 = min(b.x0, x - r)), (b.x1 = max(b.x1, x + r)), (b.z0 = min(b.z0, z - r)), (b.z1 = max(b.z1, z + r)));
      for (const p of pts) grow(p[0], p[1], 34);
      if (R.end === 'h') for (let s = min(X.z0, X.n); s < max(X.z0, X.n); s += 10) (p => grow(p.x, p.z, 26))(X.ringPath.at(s));
      const mouth = X.exit === (R.end === 'h') ? X.cover[0] : X.cover[1],
        way = X.exit === (R.end === 'h') ? 1 : -1, // along u, into the cover
        g = R.path.at(mouth - R.u0),
        ring = X.ringPath,
        span = [min(X.z0, X.n) - 1, max(X.z0, X.n) + (X.exit ? 8 : 1), X.exit ? 0 : 8];
      // where any of the questions below can have a yes
      const reach = reachOf(b).add(g.x, g.z, 30);
      for (const p of pts) reach.add(p[0], p[1], 30);
      if (R.end === 'h') {
        let wide = 0;
        for (let s = span[0] - span[2]; s <= span[1]; s += 2) wide = max(wide, M.edge(X, s, -99));
        for (let s = span[0] - span[2] - 4; s <= span[1] + 4; s += 4) (p => reach.add(p.x, p.z, wide + 5))(ring.at(s));
      }
      e.gap = carve(
        w.group,
        b,
        (x, y, z) => {
          if (!reach.has(x, z)) return false;
          // the building at the mouth
          const dx = x - g.x,
            dz = z - g.z,
            along = (dx * sin(g.a) - dz * cos(g.a)) * way,
            across = dx * cos(g.a) + dz * sin(g.a);
          if (along > -2 && along < 17 && abs(across) < (R.end === 'h' ? 17.5 : 24))
            return y > (R.end === 'h' ? max(g.y - 9, -11.5) : -0.2);
          // the slip road
          let q = null,
            d = 900;
          for (const p of pts) {
            const e_ = (p[0] - x) ** 2 + (p[1] - z) ** 2;
            if (e_ < d) ((d = e_), (q = p));
          }
          if (q) {
            const lat = (x - q[0]) * cos(q[2]) + (z - q[1]) * sin(q[2]),
              go = (x - q[0]) * sin(q[2]) - (z - q[1]) * cos(q[2]);
            if (abs(go) < 4) {
              if (R.end === 'h') {
                if (abs(lat) < M.HALF + 1.3 && y > q[3] - 1.6 && y < q[3] + 7.5) return !(lat > 0 && this.inRing(ring, x, z, X) > -8.6);
              } else {
                const j = X.exit ? X.len - q[4] : q[4];
                if (j < 5)
                  return (
                    j >= 0 &&
                    go * way >= -1.6 &&
                    lat > -M.half(X, q[4], -1) - 0.02 &&
                    lat < M.half(X, q[4], 1) + 0.02 &&
                    y > -0.5 &&
                    y < 7.5
                  );
                if (abs(lat) < 25) return y > -0.5;
              }
            }
          }
          // the lane beside the expressway
          if (R.end === 'h' && y > -0.7 && y < 9.5) {
            const p = M.project(ring, x, z, X.n, 130, Q);
            if (p.s > span[0] - span[2] && p.s < span[1] && p.lat < -8.05 && p.lat > -M.edge(X, p.s, -99) - 1.1) return true;
          }
          return false;
        },
        roads,
      );
      e.gap.on(true); // two of them can cut the same mesh: the next one starts from this one's cut
    }
    // under the cover: laid over all of the gaps, so one at a time and only while they are open
    for (const e of ends) e.core = hollow(w.group, e.X, e.R, roads);
    for (const e of [...ends].reverse()) e.gap.on(false);
    for (const e of ends) w.group.add(e.group); // now, or they would be cut away as well
    return (this.sets[di] = { w, ends, lights: null, rms: w.rms, was: w.lights, open: false });
  }
  /** Does another slip road than X need this place in world di: its open part, or the house it runs into? */
  busy(X, di, x, z) {
    for (const Y of RAMPS) {
      const R = [Y.rh, Y.rc].find(r => r.di === di);
      if (Y === X || !R) continue;
      const q = M.project(R.path, x, z, R.path.len / 2, R.path.len, Q),
        u = R.u0 + q.s;
      if (q.s < 0 || q.s > R.path.len || (u > Y.cover[0] + 17 && u < Y.cover[1] - 17)) continue;
      const house = u > Y.cover[0] && u < Y.cover[1];
      if (abs(q.lat) < (house ? 24 : min(12, M.half(Y, u, q.lat < 0 ? -1 : 1)) + 1.6)) return true;
    }
    return false;
  }
  inRing(ring, x, z, X) {
    return M.project(ring, x, z, X.n, 130, Q).lat;
  }
  /** Everything built and in sight, for the first draw before the campaign starts. Returns the worlds they are in */
  prepare() {
    this.open(true);
    const l = [];
    for (const di in this.sets) {
      if (!this.sets[di]) continue;
      for (const e of this.sets[di].ends) e.deep.visible = true;
      if (this.sets[di].ends.length) l.push(this.sets[di].w);
    }
    return l;
  }
  /** Open or shut those of every world there is. keep: shut, those beside the ring stay in sight behind their blocks */
  open(v, keep = false) {
    this.shown = streets.ramps = v;
    this.keep = keep;
    if (v) this.order ||= [...this.camp.E.traffic];
    for (let di = 0; di < this.camp.E.worlds().length; di++) if (di <= DOWN || this.camp.E.worlds()[di]?.ends) this.dress(di);
    if (!v) this.give();
  }
  /** Bring one world up to date */
  dress(di) {
    const { E } = this.camp;
    if (!E.worlds()[di] || (!this.shown && !this.sets[di])) return;
    const o = this.build(di);
    const there = this.shown || (this.keep && di < DOWN);
    if (!o || !o.ends.length || (o.open === this.shown && o.there === there)) return;
    o.open = this.shown;
    this.dig(o, null);
    if (o.there !== there)
      for (const e of there ? o.ends : [...o.ends].reverse()) {
        e.group.visible = there || di > DOWN; // out there the lane stays, shut by a row of blocks
        e.gap.on(there);
      }
    o.there = there;
    for (const e of o.ends) if (e.shut) e.shut.visible = !o.open;
    const { w } = o;
    if (di < DOWN) (w.own || w.path).extra = o.open ? beyond(o.ends.map(e => e.X)) : null;
    if (there) {
      w.rms = [...(o.rms || [w.rm]), ...o.ends.map(e => e.rm)];
      if (di < DOWN) {
        // their lamps among the ring's, by the s of the ring they are nearest to
        o.lights ||= [
          ...o.was,
          ...o.ends.flatMap(e =>
            e.lights.map(l => {
              l.s = M.project(e.X.ringPath, l.x, l.z, e.X.n, 170, Q).s;
              return l;
            }),
          ),
        ].sort((a, b) => a.s - b.s);
        w.lights = o.lights;
      }
    } else {
      w.rms = o.rms;
      w.lights = o.was;
    }
  }

  // ---------- where the player is ----------
  /** How to drive here: {grade, walls} for the loop in campaign.js `drive`, or null for the ordinary road */
  hill() {
    if (!streets.ramps) return null;
    const { camp } = this,
      road = camp.road,
      R = ROAD[road];
    if (R.ramp) {
      const h = (this.h_ ||= { grade: (s, lat) => M.grade(this.p_, s, lat), walls: b => M.walls(b, this.r_) });
      this.p_ = R.path;
      this.r_ = R;
      return h;
    }
    const X = R.ring && beside(road, camp.body.s);
    if (!X) return null;
    this.x_ = X;
    return (this.b_ ||= { grade: () => 0, walls: b => M.ringWalls(b, this.x_) });
  }
  /** After a small step of the car: is it on another road now? */
  step() {
    if (!streets.ramps) return false;
    const { camp } = this,
      b = camp.body,
      lat = b.lat,
      to = move(b, camp.road);
    if (!to) return false;
    camp.E.rig.turn(turn.a, lat, b.lat);
    this.last = ROAD[to].ramp || ROAD[camp.road].ramp;
    camp.E.setRoad(to);
    camp.passed = {};
    camp.marks();
    camp.E.fx.setGround(ROAD[to].ramp ? this.ground : camp.E.worlds()[camp.E.S.di]?.ground || null);
    return true;
  }
  /** Height of the road under a point, for smoke and tyre marks */
  ground = (x, z) => {
    const R = ROAD[this.camp.E.S.road];
    if (!R?.ramp) return 0;
    const q = M.project(R.path, x, z, this.camp.body.s, 40, Q);
    return abs(q.lat) < M.HALF + 6 ? R.path.y(q.s) : 0;
  };
  /** Half way round the covered bend the other world takes over. Everything the eye can see is the same there, metre for metre */
  swap() {
    const X = this.on;
    if (!X) return;
    const { camp } = this,
      { S, rig, fx } = camp.E,
      b = camp.body,
      R = ROAD[S.road],
      u = R.u0 + b.s,
      first = R === X.roads[0];
    this.last = X;
    if (first ? u < X.mid + 1.5 : u > X.mid - 1.5) return;
    const T = first ? X.roads[1] : X.roads[0],
      p = R.path.at(b.s);
    b.s = u - T.u0;
    const q = T.path.at(b.s),
      a = q.a - p.a,
      c = cos(a),
      n = sin(a),
      put = v => {
        const x = v.x - p.x,
          z = v.z - p.z;
        v.set(q.x + x * c - z * n, v.y - p.y + q.y, q.z + x * n + z * c);
      };
    for (const t of camp.E.traffic) if (t.on) camp.drop(t);
    // between two expressways the same cars drive on: they are on the other half now
    if (X.other) for (const q of this.cars) if (q.X === X) q.X = X.other;
    camp.E.enter(T.di, T.id);
    this.dress(T.di);
    put(rig.pos);
    put(rig.look);
    rig.shot = null;
    fx.shift ? fx.shift(put, a) : fx.reset();
    fx.setGround(this.ground);
    camp.lastG = null;
    this.follow();
    camp.E.worlds().forEach(w => w && (w.mid.visible = false));
    camp.E.shutdown?.at(T.di);
    camp.finds.arrive();
    camp.stash.arrive();
    camp.marks();
  }
  /** Once a step: what is hidden, and the light under the cover */
  look() {
    const X = this.on,
      { E } = this.camp,
      { S } = E;
    for (const di in this.sets) {
      const o = this.sets[di];
      if (!o) continue;
      let inside = null;
      for (const e of o.ends) {
        const here = o.open && +di === S.di && X === e.X,
          u = here ? this.u : 0,
          deep = here && u > X.cover[0] + 4 && u < X.cover[1] - 4;
        if (e.deep.visible !== deep) e.deep.visible = deep;
        if (here && u > X.cover[0] + 12 && u < X.cover[1] - 12) inside = e;
      }
      this.dig(o, inside);
    }
    const w = E.worlds()[S.di],
      dark = !!X && this.u > X.cover[0] + BLIND && this.u < X.cover[1] - BLIND;
    if (w && (this.dark || null) !== (dark ? w : null)) {
      if (this.dark) this.lift();
      if (dark) {
        this.dark = w;
        this.hid = [];
        const mine = this.sets[S.di].ends.find(e => e.X === X)?.group;
        for (const o of w.group.children)
          if (o !== mine && o.visible) {
            o.visible = false;
            this.hid.push(o);
          }
      }
    }
    if (X) this.tint(X, w);
    else if (this.tinted) {
      this.tinted = false;
      w && this.sky(w, w, 0);
    }
  }
  /** Empty the covered bend the player is in, and fill the one they have left: what the city has standing there comes and goes unseen */
  dig(o, e) {
    if ((o.dug || null) === e) return;
    o.dug?.core?.on(false);
    e?.core?.on(true);
    o.dug = e;
  }
  lift() {
    for (const o of this.hid) o.visible = true;
    this.dark = null;
  }
  /** The colour of the air goes over from one world's to the other's under the cover */
  tint(X, w) {
    const A = w,
      T = this.camp.E.worlds()[X.other ? X.other.rh.di : w === this.camp.E.worlds()[DOWN] ? X.rh.di : DOWN];
    if (!T) return;
    this.tinted = true;
    this.sky(A, T, 0.5 * (1 - clamp((abs(this.u - X.mid) - 4) / 50, 0, 1)));
  }
  sky(A, B, k) {
    if (this.camp.nights.now && this.camp.nights.now !== 'clear' && k === 0) return;
    for (let i = 0; i < 5; i++) U.uSky.value[i].set(...A.sky[i].map((v, j) => lerp(v, B.sky[i][j], k)));
    for (const [i, f] of [
      [0, 0.8],
      [1, 0.7],
    ])
      U.uAmb.value[i].set(...A.amb[i].map((v, j) => lerp(v, B.amb[i][j], k) * f));
    U.uFog.value.set(...A.def.fog.map((v, j) => lerp(v, B.def.fog[j], k)));
  }
  /** How much of the car is under the cover, as in a tunnel */
  get covered() {
    return M.covered(this.on, this.u);
  }
  /** s on the ring beside the player, for lamps and moving scenery */
  get ringS() {
    const X = this.on,
      u = this.u;
    return X.at + X.f * (X.exit ? u : X.len - u);
  }
  /** Lamps of the slip roads downtown, or all lamps near while on one: [distance, lamp, strength] for main.js pickLights */
  lamps(out, cam) {
    const o = this.sets[this.camp.E.S.di];
    if (!o?.open) return;
    const c = cam.position;
    for (const e of o.ends) {
      const p = e.R.path.at(e.R.path.len / 2);
      if (hypot(p.x - c.x, p.z - c.z) > 420) continue;
      for (const l of e.lights) {
        const d = hypot(l.x - c.x, l.y - c.y, l.z - c.z);
        if (d < 170) out.push([d - l.r * 0.5, l, clamp((170 - d) / 40, 0, 1)]);
      }
    }
  }
  /** The expressway's own lamps, seen from the slip road beside it. None under the cover */
  ringLamps(c, r) {
    const o = this.sets[this.camp.E.S.di],
      out = this.best;
    out.length = 0;
    if (!this.dark) for (const l of o?.was || []) if ((l.x - c.x) ** 2 + (l.z - c.z) ** 2 < r * r) out.push(l);
    return out;
  }
  leave() {
    const { S, setRoad } = this.camp.E;
    if (this.dark) this.lift();
    this.open(false);
    this.last = null;
    // casual mode takes the first few of the list: leave it as it was
    const { traffic } = this.camp.E,
      at = t => (this.order.includes(t) ? this.order.indexOf(t) : 99);
    if (this.order) traffic.sort((p, q) => at(p) - at(q));
    this.order = null;
    if (ROAD[S.road]?.ramp) setRoad(S.di < DOWN ? RING[S.di] : homeRoad(S.di));
    this.arrive();
  }
  /** Somewhere else all at once */
  arrive() {
    const { S, worlds, fx } = this.camp.E;
    if (this.dark) this.lift();
    this.dress(S.di);
    this.give();
    fx.setGround(ROAD[S.road]?.ramp ? this.ground : worlds()[S.di]?.ground);
  }
  /** Back on the wheels, in the middle, the way it was facing */
  recover(face) {
    const { camp } = this,
      b = camp.body;
    b.place(clamp(b.s, 6, ROAD[camp.road].len - 6), 0, 0, face > 0 ? 0 : PI);
    camp.dropSkill();
    camp.E.rig.snap = true;
    camp.E.fx.reset();
    camp.marks();
  }

  // ---------- traffic ----------
  /** While the player is on the upper road the ring's traffic runs on by itself, and sees a ghost of him far to the side */
  ghost() {
    if (!this.on || (this.camp.E.S.di >= DOWN && !this.on.far && !this.on.out)) return null;
    const e = this.eye,
      b = this.camp.body;
    e.s = this.on.fr ? this.on.fr.real(this.ringS) : clamp(this.ringS, 0, this.on.ringPath.len);
    e.v = b.along();
    e.speed = b.speed;
    e.psi = 0;
    return e;
  }
  /** Cars on the slip roads. A car is {t: from the pool, X, u, v}: before the tip of an exit, or past that of an entry, u goes on along the ring */
  traffic(dt) {
    const { camp } = this,
      { S, traffic } = camp.E;
    if (!streets.ramps) return;
    if (S.di === RING.indexOf('shinjuku') || S.di === RING.indexOf('bay')) this.leaveRing(traffic, dt);
    if (this.cars.length < 3 && Math.random() < dt * 0.25 * camp.nights.dens) this.rise(traffic);
    for (let i = this.cars.length - 1; i >= 0; i--) if (!this.drive(this.cars[i], dt)) this.cars.splice(i, 1);
  }
  /** Some of the cars in the kerb lane take the exit */
  leaveRing(traffic, dt) {
    const b = this.camp.body,
      road = RING[this.camp.E.S.di];
    for (const X of RAMPS) {
      if (X.ring !== road || !X.exit) continue;
      const from = X.z0 - 6;
      for (const t of traffic) {
        if (!t.on || t.dir < 0 || t.parked || t.stun > 0 || t.lane > -4 || !t.ty || t.out) continue;
        if (t.s < from - 12 || t.s > from || t.v < 5) continue;
        if (t.asked === X.id) continue;
        t.asked = X.id;
        if (Math.random() > 0.4 || t.len > 8 || !t.ty.kmh || abs(t.s - b.s) < 9) continue;
        traffic.splice(traffic.indexOf(t), 1);
        this.cars.push({ t, X, u: t.s - X.at, v: t.v, own: min(t.own, 17), lat: t.lat, off: 0, ring: true });
        break;
      }
    }
  }
  /** One that comes out of the covered bend, out of sight */
  rise(traffic) {
    const { S } = this.camp.E,
      b = this.camp.body,
      down = S.di === DOWN,
      ring = RING[S.di] || (this.sets[S.di] ? homeRoad(S.di) : null); // the expressway here, out on the big map too
    const X = RAMPS.find(x => (down ? x.exit && !x.far : !x.exit && x.ring === ring));
    let best = null,
      d = 1e9;
    for (const x of RAMPS) {
      if (down ? !x.exit || x.far : x.exit || x.ring !== ring) continue;
      if (x.quiet) continue; // nobody but the player uses this one
      if (this.on === x) return;
      const R = down ? x.rc : x.rh,
        p = R.path.at(down ? R.len : R.len),
        me = this.camp.path.at(b.s),
        q = hypot(p.x - me.x, p.z - me.z);
      if (q < d) ((d = q), (best = x));
    }
    if (!X || !best || d > 330 || d < 40) return;
    const u = best.cover[1] - 40;
    if (this.cars.some(c => c.X === best && abs(c.u - u) < 40)) return;
    const t = traffic.find(q => !q.on && q.ty?.kmh && q.len < 7 && !q.parked && !q.siren);
    if (!t) return;
    traffic.splice(traffic.indexOf(t), 1);
    const own = 12 + Math.random() * 5;
    Object.assign(t, hull(t), {
      on: true,
      parked: false,
      dir: 1,
      vl: 0,
      yaw: 0,
      stun: 0,
      spin: 0,
      brake: 0,
      side: 0,
      mad: 0,
      mass: t.ty.mass || (t.len > 6 ? 5200 : t.len < 3.6 ? 850 : 1350),
      cs: undefined,
    });
    this.cars.push({ t, X: best, u, v: own, own, lat: 0, off: 0, ring: false });
  }
  /** Where a car on slip road X is: road and place in the world now shown, or null */
  where(c, u = c.u, out = {}) {
    const { X } = c,
      { S } = this.camp.E;
    let path, s, lat;
    const past = X.exit ? -u : u - X.len; // along the ring, before the line begins or after it ends
    if (past > 0 && X.rh.di === S.di) {
      path = X.ringPath;
      s = X.at + (X.exit ? -past : past);
      const t = clamp(past / 95, 0, 1);
      lat = -8.4 + 3 * t * t * (3 - 2 * t);
    } else {
      const R = X.rh.di === S.di ? X.rh : X.rc.di === S.di ? X.rc : null;
      if (!R || u < R.u0 - 0.5 || (u > R.u0 + R.len + 0.5 && R === X.rh)) return null;
      path = R.path;
      s = u - R.u0;
      lat = 0;
    }
    const p = path.at(s);
    lat += c.off;
    out.x = p.x + cos(p.a) * lat;
    out.z = p.z + sin(p.a) * lat;
    out.y = p.y;
    out.a = p.a;
    out.k = path.slope(s);
    out.s = s;
    out.lat = lat;
    out.ring = path === X.ringPath; // along the kerb lane, in the ring's own s and lat
    return out;
  }
  /** For the ring's own traffic, which does not have these cars in its list: those along its kerb lane, as [{s, lat, v, len}] */
  kerb() {
    let n = 0;
    for (const c of this.cars)
      if (this.where(c, c.u, AT) && AT.ring) {
        const o = (KERB[n] = SEEN[n] ||= {});
        n++;
        o.s = AT.s;
        // an entry's car that has begun to move over counts as in the lane: who comes from behind makes room for it
        o.lat = c.X.exit || c.u - c.X.len < GIVE ? AT.lat : -5.4 + c.off;
        o.v = c.v;
        o.len = c.t.len;
      }
    KERB.length = n;
    return KERB;
  }
  drive(c, dt) {
    const { camp } = this,
      { t, X } = c,
      { S, traffic } = camp.E,
      b = camp.body,
      back = lose => {
        // into the ordinary traffic again
        if (lose) camp.drop(t);
        traffic.push(t);
        return false;
      };
    const p = this.where(c, c.u, (c.cs ||= {}));
    if (!p) return back(true);
    const me = camp.path.at(b.s),
      mx = me.x + cos(me.a) * b.lat,
      mz = me.z + sin(me.a) * b.lat,
      dx = mx - p.x,
      dz = mz - p.z,
      ahead = dx * sin(p.a) - dz * cos(p.a),
      aside = dx * cos(p.a) + dz * sin(p.a),
      dist = hypot(dx, dz);
    // hidden in the bend, or far away: gone
    const cover = c.u > X.cover[0] + 30 && c.u < X.cover[1] - 30;
    if (dist > 460 || (cover && this.on !== X && c.u < X.mid && X.exit === S.di < DOWN)) return back(true);
    let want = c.own;
    const pathK = abs(X.exit === c.u < X.cover[1] ? 0 : 0);
    if (c.u > X.cover[0] - 20 && c.u < X.cover[1]) want = min(want, (X.pace || 12.5) + pathK);
    const stopFor = (gap, v) => {
      if (gap > -1 && gap < 8 + c.v * 1.1) want = min(want, max(0, v + (gap - 5) * 0.5));
    };
    if (abs(aside) < 2 && ahead > 0 && ahead < 60)
      stopFor(ahead - (t.len + b.length) / 2, sin(me.a + b.psi - p.a) ** 2 > 0.5 ? 0 : b.speed * sg(cos(me.a + b.psi - p.a)));
    for (const o of this.cars) if (o !== c && o.X === X && o.u > c.u) stopFor(o.u - c.u - (t.len + o.t.len) / 2, o.v);
    const past = X.exit ? -1 : c.u - X.len;
    if (X.exit && c.u > X.len - 60 && S.di === DOWN) {
      // the end of an exit: like any other arm of the crossing
      const j = ROAD[X.street].cross[ROAD[X.street].cross.length - 1].j,
        gap = X.len - 12 - c.u - t.len / 2;
      if (signal(j, ROAD[X.street].axis, S.t) !== 'go' && gap > -1) want = min(want, max(0, gap * 0.45));
      // no faster to its line than it could stop there: from the line on it is one of the street's own cars, who know whose turn it is.
      // Behind the one that waits there already
      want = min(want, Math.sqrt(9 * max(0, gap + 0.5)));
      for (const o of traffic)
        if (o.on && o.road === X.street && o.dir < 0 && abs(o.lat - 3.1 + c.off) < 2.2)
          stopFor(X.len + X.cross + 7.75 - o.s - c.u - (o.len + t.len) / 2, -o.v);
    }
    if (!X.exit && c.u > X.un - 25) {
      // merging: behind whoever is alongside in the kerb lane
      const s = X.at - (X.len - c.u);
      for (const o of traffic)
        if (o.on && o.dir > 0 && o.lat < -3.6 && abs(o.s - s) < 26) {
          const gap = o.s - s - (o.len + t.len) / 2;
          if (gap > -o.len - t.len - 6 && past < 60) want = min(want, max(3, o.v + min(gap, 8) * 0.4 - 1));
        }
    }
    if (p.ring)
      for (const o of traffic)
        if (o.on && o.dir > 0 && (X.exit ? abs(o.lat - p.lat) < (o.wid + t.wid) / 2 + 0.2 : o.lat < -3.6)) {
          // along the kerb lane, whose own cars see it only when it is in their way: behind the one ahead, and an entry's car does
          // not move over beside one, or so close before one that he could not slow down. then: the gap when it gets there
          const gap = o.s - p.s - (o.len + t.len) / 2,
            then = gap + ((o.v - c.v) * max(0, GIVE - past)) / max(c.v, 3);
          stopFor(gap, o.v);
          if (past > 0 && past < GIVE && min(gap, then) < 2 && max(gap, then) > -o.len - t.len - 4 - max(0, o.v - c.v) ** 2 / 12)
            want = min(want, Math.sqrt(12 * max(0, GIVE - 2 - past)));
        }
    if (t.stun > 0) {
      t.stun -= dt;
      want = 0;
      t.yaw += t.spin * dt;
      t.spin *= Math.exp(-dt * 2.4);
    } else t.yaw *= Math.exp(-dt * 2);
    t.brake = want < c.v - 0.8 || want < 0.3 ? 1 : 0;
    c.v = max(0, c.v + clamp(want - c.v, -8 * dt, 2.6 * dt));
    c.side = (c.side || 0) + (clamp(-c.off * 1.2, -1.6, 1.6) * min(1, c.v / 4) - (c.side || 0)) * (1 - Math.exp(-dt * 4));
    c.off = clamp(c.off + c.side * dt, -2.4, 2.4);
    c.u += c.v * dt;
    if (!this.where(c, c.u, p)) return back(true);
    // meet the player, in his own frame
    if (dist < 14 && abs(me.y - p.y) < 3) {
      const ex = p.x - me.x,
        ez = p.z - me.z,
        q = p.a - me.a,
        vs = c.v * cos(q) - c.side * sin(q),
        vl = c.v * sin(q) + c.side * cos(q);
      box.s = b.s + ex * sin(me.a) - ez * cos(me.a);
      box.lat = ex * cos(me.a) + ez * sin(me.a);
      box.v = vs;
      box.vl = vl;
      box.psi = wrap(q + t.yaw);
      box.r = 0;
      box.len = t.body || t.len;
      box.wid = t.wid;
      box.off = t.off || 0;
      box.mass = t.mass || 1350;
      const s0 = box.s,
        l0 = box.lat,
        hard = camp.bump(box, dt),
        ds = box.s - s0,
        dl = box.lat - l0;
      if (hard || ds || dl) {
        c.u += ds * cos(q) + dl * sin(q);
        c.off = clamp(c.off - ds * sin(q) + dl * cos(q), -2.4, 2.4);
        c.v = max(0, box.v * cos(q) + box.vl * sin(q));
        c.side = -box.v * sin(q) + box.vl * cos(q);
        if (hard > 2.5) {
          t.stun = 2.2 + Math.random() * 2;
          t.spin = box.r;
        }
      }
    }
    p.h = p.a + t.yaw;
    // for everybody else: where it is, in the terms of the road it is on
    t.s = p.s;
    t.lat = p.lat;
    t.v = c.v;
    // back to the others: past the end of the lane, or at the line before the crossing, where the street's cars wait as well
    if (past > 95) {
      t.lane = -5.4;
      t.lat = -5.4 + c.off;
      t.dir = 1;
      t.own = max(t.own || 0, 15);
      t.asked = null;
      return back(false);
    }
    if (X.exit && c.u > X.len - 14 - t.len / 2 && S.di === DOWN) {
      const R = ROAD[X.street];
      Object.assign(t, {
        road: X.street,
        dir: -1,
        s: R.cross[R.cross.length - 1].s + 7.75 + X.len - c.u,
        lane: 2.1,
        lat: 3.1 - c.off,
        v: -c.v,
        vl: 0,
        cs: undefined,
        own: c.own,
      });
      return back(false);
    }
    this.pose(c, p, dt);
    return true;
  }
  /** Its model where it is: p from `where`. Rewind (js/rewind.js) draws with it too */
  pose(c, p, dt) {
    const { t, X } = c,
      { S } = this.camp.E,
      past = X.exit ? -1 : c.u - X.len,
      g = t.o.group;
    g.visible = true;
    g.rotation.order = 'YXZ';
    g.position.set(p.x, p.y, p.z);
    g.rotation.set(Math.atan(p.k), -p.a - t.yaw, 0);
    const o = (this.show ||= {});
    o.dt = dt;
    o.speed = c.v;
    o.brake = t.brake;
    o.t = S.t;
    o.rain = S.rain;
    o.indicator = t.stun > 0 && c.v < 1.5 ? 2 : c.u < 0 ? -1 : !X.exit && c.u > X.un && past < 80 ? 1 : 0;
    t.o.update(o);
  }
  /** Every car back into the pool */
  give() {
    for (const c of this.cars) {
      this.camp.drop(c.t);
      this.camp.E.traffic.push(c.t);
    }
    this.cars.length = 0;
  }

  // ---------- those who follow ----------
  /** Metres along the slip road for a place on it, or on the two roads it joins: below 0 or above its length out there. Null elsewhere */
  along(X, road, s) {
    const R = ROAD[road];
    if (R.ramp === X) return R.u0 + s;
    if (R.ramp) return null;
    if (road === X.ring) return X.exit ? s - X.at : X.len + s - X.at;
    if (R.di !== DOWN) return null;
    // downtown: as the streets go
    const a = ROAD[X.street].path.at(X.cross),
      p = R.path.at(s),
      d = abs(p.x - a.x) + abs(p.z - a.z) + 8;
    return X.exit ? X.len + d : -d;
  }
  /** Metres between a hunter and the player when they are not in the same world */
  gap(h) {
    const X = this.link(h.road, this.camp.road);
    if (!X) return null;
    const a = this.along(X, h.road, h.s),
      b = this.along(X, this.camp.road, this.camp.body.s);
    return a === null || b === null ? null : abs(a - b);
  }
  /** The slip road between two roads: the one either is on, else the one the player used last */
  link(a, b) {
    const X = ROAD[b].ramp || ROAD[a].ramp || this.last;
    return X && [a, b].every(r => ROAD[r].ramp === X || r === X.ring || (!ROAD[r].ramp && ROAD[r].di === DOWN)) ? X : null;
  }
  /** After the player's world changed: count everybody's place in it where the two overlap; too far off, and they have lost him */
  follow() {
    const far = lonely(this.camp.E.S.di); // nobody hunts out there
    for (const h of this.camp.hostiles) {
      if (!h.on) continue;
      if (!far) this.relabel(h);
      const g = far ? null : this.gap(h);
      if (g === null || g > 420) {
        h.lost = true;
        h.leave();
      } else h.locate();
    }
  }
  /** On a slip road: use the half that belongs to the world now shown, if it reaches that far */
  relabel(h) {
    const R = ROAD[h.road],
      X = R.ramp;
    if (!X) return;
    const T = X.rh.di === this.camp.E.S.di ? X.rh : X.rc,
      T2 = T === X.rh ? X.rc : X.rh,
      u = R.u0 + h.s,
      fits = q => u >= q.u0 && u <= q.u0 + q.len,
      to = fits(T) ? T : fits(T2) ? T2 : R;
    if (to === R) return;
    h.s = u - to.u0;
    h.road = to.id;
  }
  /** A place for one more of them d metres behind the player on his slip road, out of his sight, or null. dir: which way he drives on it */
  behind(dir, d) {
    const X = this.on,
      di = this.camp.E.S.di,
      u = this.u - dir * d;
    if (di === X.rh.di && u < X.un === X.exit) {
      const s = X.at + X.f * (X.exit ? u : X.len - u);
      return { road: X.ring, s, lat: -5.4 * dir, dir };
    }
    for (const R of [X.rh, X.rc])
      if (R.di === di && u > R.u0 + 4 && u < R.u0 + R.len - 4 && u > X.cover[0] && u < X.cover[1])
        return { road: R.id, s: u - R.u0, lat: 0, dir };
    return null;
  }
  /** The middle of the slip lane a little ahead of a hunter on the ring, or null where there is none */
  lane(h) {
    const X = beside(h.road, h.s + h.face * 12);
    if (!X || (X.n - h.s) * X.f < 0) return null;
    return min(-6.4, M.HALF - M.edge(X, h.s + h.face * 12, -99));
  }
  /** Where to go to reach target T from road `road`: {road, s, lat, dir} a place on the hunter's own road to drive to and past, or null
   *  when this file has nothing to say */
  way(h, T, out) {
    if (h.road === T.road || !streets.ramps) return null;
    const A = ROAD[h.road],
      B = ROAD[T.road];
    if (!A.ramp && !B.ramp && A.di === B.di) return null;
    const X = this.link(h.road, T.road);
    if (!X) return null;
    const a = this.along(X, h.road, h.s),
      b = this.along(X, T.road, T.s);
    if (a === null || b === null) return null;
    const d = b > a ? 1 : -1; // along the slip road
    out.road = h.road;
    out.v = T.v;
    out.calm = 0;
    if (A.ramp) {
      out.s = h.s + d * 60;
      out.lat = 0;
      out.dir = d;
      return out;
    }
    if (h.road === X.ring) {
      const left = (X.n - h.s) * X.f;
      // past it: turn round and come again
      h.missed = left < (h.missed ? 90 : -4);
      out.dir = h.missed ? -X.f : X.f;
      out.s = X.n + X.f * 30;
      if (h.missed) {
        out.lat = 5.4 * X.f;
        return out;
      }
      // over to the slip lane as soon as it is there
      const by = h.s + X.f * 12;
      out.lat = (h.s - X.z0) * X.f > 22 && left > -40 ? M.HALF - M.edge(X, by, -99) : -5.4;
      out.calm = left < 260 ? 24 + max(0, left) * 0.09 : 0; // no faster at the tip
      return out;
    }
    out.road = X.street;
    out.s = X.cross + 60;
    out.lat = X.exit ? 3.1 : -3.1;
    out.dir = 1;
    return out;
  }
}
