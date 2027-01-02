// Flow state, part of house mode: the rules (how it fills, how long it lasts, what the car gets) and the driver who takes the wheel
// meanwhile. In the game, with its meter: js/flow-ui.js (`camp.flow`). Runs in Node too. Nothing in here draws by chance.
//
// The driver (`Driver`) plans in time: along the way that lies ahead (js/racingline.js lays it) he looks at some five seconds, one step
// of a third of a second after the other, and at every place across the road, knows where each car will be by then, and takes the cheapest
// way through. He does that for several speeds, and brakes only where no way through is as good at full speed.
import { ROAD, DOWN, GARAGE, FORK, armOpen, exits, route } from './net.js';
import { chart, lay, H } from './racingline.js';
import { clamp, lerp } from './kit.js';
import { accel } from './drive.js';

const { sin, cos, abs, min, max, sqrt, atan2, hypot, round, sign, PI } = Math,
  G = 9.81,
  wrap = a => a - round(a / (2 * PI)) * 2 * PI;

// ---------------------------------------------------------------- the rules
const MOVE = 0.046, // what one move of a chain fills, more for a big one
  WHILE = 1e-4, // and a point of one that goes on (a slide, the slipstream)
  BEAT = 1.5, // on the beat
  KNOCK = 3; // m/s: a touch below this takes nothing away
export const CUPS = 3; // how many may be saved up
export const SECS = [12, 18], // how long it lasts: with no chain, with a full one
  FULL = 5; // a chain with this multiplier is full
export const HALF = 0.5; // what moves count while it lasts
/** What a move fills. once: done and over, not one that goes on */
export const gain = (pts, once, beat) => (once ? MOVE * clamp(pts / 200, 0.7, 1.8) * (beat ? BEAT : 1) : WHILE * pts);
/** What a knock at v m/s takes away */
export const loss = v => (v <= KNOCK ? 0 : clamp(0.06 + (v - KNOCK) * 0.012, 0, 0.3));
/** Seconds it lasts with a chain of that multiplier */
export const lasts = (mult = 1) => lerp(SECS[0], SECS[1], clamp((mult - 1) / (FULL - 1), 0, 1));
/** Metres the traffic of the ring keeps further to its kerb meanwhile, so that the middle of the road opens (js/campaign.js) */
export const PART = 0.55;
/** What the car has more of at the height of it */
export const EXTRA = { grip: 1.35, steer: 1.8, brake: 1.35, power: 1.2 };
/** The car's spec while it lasts, k 0 to 1. The same object as handed in when there is nothing of it */
export function tuned(spec, k, out = {}) {
  if (!(k > 0)) return spec;
  Object.assign(out, spec);
  for (const q in EXTRA) out[q] = spec[q] * lerp(1, EXTRA[q], k);
  if (k > 0.5) out.drive = 'awd'; // all four wheels pull, so that the tail stays where it belongs
  return out;
}

// ---------------------------------------------------------------- the way ahead
/** Straight on from {road, s, dir}: legs as `route` gives them, for about `long` metres. Keeps to its road, goes straight over crossings, by
 *  the main way through a tunnel, and turns only where a street ends. dead: it ends there. null on roads it does not know */
export function onward(road, s, dir, long = 1500) {
  const legs = [];
  let left = long;
  for (let n = 0; n < 8 && left > 0; n++) {
    const R = ROAD[road];
    if (!R || R.ramp || R.di === GARAGE || R.far?.spur) return legs.length ? { legs, dead: false } : null;
    if (R.gated) {
      const next = exits(road, dir)[0],
        wall = dir > 0 ? R.far?.till : R.far?.from,
        b = wall ?? (dir > 0 ? R.to : R.from);
      legs.push({ road, a: s, b });
      left -= abs(b - s);
      if (wall != null || !next || (dir > 0 && R.path.dead) || ROAD[next].ramp) return { legs, dead: true };
      const q = ROAD[next];
      road = next;
      s = dir > 0 ? q.from : q.to;
      if (q.far?.spur) return { legs, dead: false };
      continue;
    }
    // a street: as far as one may go straight on
    const list = R.cross.filter(c => !c.spur && (c.s - s) * dir > 0.5).sort((a, b) => (a.s - b.s) * dir);
    const end = list.find(c => !(dir > 0 ? c.on : c.back) || !armOpen(road, c, dir));
    if (!end) return legs.length ? { legs, dead: false } : null;
    legs.push({ road, a: s, b: end.s });
    left -= abs(end.s - s);
    const q = ROAD[end.road],
      x = q.cross.find(c => c.j === end.j),
      room = d => ((d > 0 ? x.on : x.back) && armOpen(end.road, x, d) ? (d > 0 ? q.len - x.s : x.s) : 0),
      to = room(1) > room(-1) ? 1 : -1;
    if (!room(to)) return { legs, dead: true };
    road = end.road;
    s = x.s;
    dir = to;
  }
  return { legs, dead: false };
}

// ---------------------------------------------------------------- the driver
const LOOK = 620, // metres of the way laid out ahead
  BACK = 30, // and behind
  RELAY = 300, // laid again when less than this is left
  EVERY = 0.085, // seconds between two plans
  DT = 0.33, // of one step of a plan
  N = 17, // steps
  DY = 0.4, // metres between two places across the road
  RATE = 3, // steps to the side a step of time may take, each way
  RATES = 2 * RATE + 1,
  TOP = 92, // m/s
  CITY = 56, // downtown
  USE = 0.58, // of the grip in a bend: the rest is for going round somebody
  STOP = 9.5, // m/s2 of the brakes he counts on
  PACES = [1, 0.84, 0.66, 0.48, 0.3, 0.14, 0], // the speeds he weighs, of the one he has
  HIT = 400,
  KP = 14, // how hard he keeps to his plan across the road, 1/s2 and 1/s
  KD = 6.5,
  NARROW = 0.16, // metres beside a car that count as a hit
  NEAT = 0.62, // and as near as he likes to go
  EDGE = 0.4, // metres he keeps from a wall
  EASY = 40, // m/s: he slows to this while he waits for a straight to hand over on
  SLACK = 0.07; // s: how wrong he may be about when he meets somebody

export class Driver {
  constructor() {
    this.C = this.L = null;
    this.cars = Array.from({ length: 48 }, () => ({}));
    this.still = Array.from({ length: 12 }, () => ({})); // what stands on the road
    this.out = { steer: 0, gas: 0, brake: 0, nos: 0 };
    this.plan = new Float32Array(N + 1);
    this.us = new Float32Array(N + 1);
    this.vs = new Float32Array(N + 1);
    this.tu = new Float32Array(N + 1);
    this.tv = new Float32Array(N + 1);
    this.ty = new Float32Array(N + 1);
    this.lean = 0;
    this.reset();
  }
  reset() {
    this.C = this.L = this.key = null;
    this.wait = this.lean = this.m = 0;
    this.dead = false;
    this.straight = true;
    this.ease = false;
    this.calm = true; // settling for the hand-over: into a lane of his own
    this.has = false;
  }
  /** Is there a way from here? */
  static way(camp) {
    const b = camp.body,
      dir = cos(b.psi) < 0 ? -1 : 1,
      road = camp.road,
      nav = camp.E.goal?.();
    if (camp.E.S.di === GARAGE) return null;
    if (nav) {
      const r = route({ road, s: b.s, dir, lat: b.lat }, nav);
      if (r && !r.back && r.legs.length) {
        const l = r.legs.at(-1),
          d = sign(l.b - l.a) || dir,
          on = r.len < 1500 ? onward(l.road, l.b, d, 1500 - r.len) : null, // and past the place it leads to
          legs = r.legs.map(q => ({ ...q }));
        if (on) {
          legs.at(-1).b = on.legs[0].b;
          legs.push(...on.legs.slice(1));
        }
        return { legs, dead: on ? on.dead : r.len < 1500 };
      }
    }
    return onward(road, b.s, dir);
  }
  /** Lay the way out. False when there is none */
  begin(camp) {
    const w = Driver.way(camp);
    if (!w) return false;
    const legs = w.legs.filter((l, i) => i || abs(l.b - l.a) > 0.5);
    if (!legs.length) return false;
    const l = legs[0],
      R = ROAD[l.road],
      dir = sign(l.b - l.a) || 1,
      a0 = l.a;
    l.a = clamp(l.a - dir * BACK, min(R.from ?? 0, a0), max(R.to ?? R.len, a0));
    this.C = chart(legs, camp.free && !!camp.E.forks);
    this.dead = w.dead;
    this.L = lay(this.C, 0, min(this.C.n, Math.ceil(LOOK / H)), { race: true, wide: false });
    if (this.L.n < 20) return ((this.L = null), false);
    this.m = round(abs(a0 - l.a) / H);
    this.shape(camp);
    return true;
  }
  /** How fast each place may be driven, how far to the sides, what stands there */
  shape(camp) {
    const { L, C } = this,
      n = L.n,
      cap = (this.cap = new Float32Array(n)),
      lo = (this.lo = new Float32Array(n)),
      hi = (this.hi = new Float32Array(n)),
      sp = tuned(camp.body.spec, 1, (this.sp ||= {})),
      { wet = 0 } = this,
      mu = sp.grip * 1.16 * (1 - (0.2 + (sp.slick || 0)) * wet) * USE;
    this.mu = mu;
    this.k = new Float32Array(n);
    // `off` is counted from the middle of each road: made one line of it (o), with how far each middle lies from the first (mid). Then the
    // heading of the road itself (r), which the line wanders across, and how it bends (b)
    const o = (this.o = new Float32Array(n)),
      mid = (this.mid = new Float32Array(n)),
      r = (this.r = new Float64Array(n)),
      bow = (this.b = new Float32Array(n));
    for (let i = 0, m = 0; i < n; i++) {
      if (i && abs(L.off[i] - L.off[i - 1]) > 0.5) m += L.off[i - 1] - L.off[i];
      mid[i] = m;
      o[i] = L.off[i] + m;
    }
    for (let i = 0; i < n; i++) {
      const a = max(0, i - 2),
        z = min(n - 1, i + 2);
      r[i] = L.h[i] - atan2(o[z] - o[a], max(1, L.u[z] - L.u[a]));
    }
    for (let i = 0; i < n; i++) {
      const a = max(0, i - 3),
        z = min(n - 1, i + 3);
      bow[i] = (r[z] - r[a]) / max(1, L.u[z] - L.u[a]);
    }
    let blocks = 0;
    for (const o of this.still) o.on = false;
    for (let i = 0; i < n; i++) {
      const l = C[L.leg[i]],
        x = L.d[i] - l.d,
        s = l.a + l.dir * clamp(x, 0, l.len),
        near = l.len - x,
        was = C[l.i - 1],
        slip = l.slip || l.came || l.R.ramp;
      lo[i] = L.dl[i] + EDGE;
      hi[i] = L.dr[i] - EDGE;
      if (!slip) {
        // never into a lane that only leads away
        const { far } = l.R,
          most = l.R.ring
            ? 7
            : far
              ? far.laneAt(min(far.lanes(s), far.lanes(clamp(s + 130, 0, l.R.len)), far.lanes(clamp(s - 130, 0, l.R.len))) - 1) + 1.5
              : 99;
        lo[i] = max(lo[i], -most);
        hi[i] = min(hi[i], most);
      }
      if ((l.fork === 'main' && near < 80) || (was?.fork === 'main' && x < 12)) lo[i] = max(lo[i], 0.9 - FORK.lat);
      if ((l.fork === 'branch' && near < 80) || (was?.fork === 'branch' && x < 12)) hi[i] = min(hi[i], -FORK.lat - 0.7);
      if (hi[i] < lo[i] + 0.2) lo[i] = hi[i] = (lo[i] + hi[i]) / 2;
      lo[i] += mid[i];
      hi[i] += mid[i];
      // over a crest the car must stay on the road: its bend upwards counts too
      const k = (this.k[i] = max(L.k[i], abs(bow[i]), 1e-5)), // he may be anywhere on the road, not just on the line
        down = (mu * sp.aero) / sp.mass;
      let v = k > down ? sqrt((mu * G * (k > 0.03 ? 0.8 : 1)) / (k - down)) : 999;
      if (l.R.di === DOWN) {
        v = min(v, CITY);
        const j = min(n - 1, i + 3),
          h = (L.g[max(0, i - 3)] - L.g[j]) / max(1, L.u[j] - L.u[max(0, i - 3)]);
        if (h > 1e-4) v = min(v, sqrt((0.9 * G) / h));
      }
      cap[i] = min(TOP, v);
      for (const q of l.R.far?.blocks || []) if (s > q[0] - 60 && s < q[1] + 10) cap[i] = min(cap[i], 46); // between the islands of a toll gate
    }
    if (this.dead) cap[n - 1] = L.i0 + n >= C.n ? 0 : cap[n - 1];
    for (let i = n - 2; i >= 0; i--) cap[i] = min(cap[i], sqrt(cap[i + 1] ** 2 + 2 * STOP * (L.u[i + 1] - L.u[i])));
    for (const l of C)
      for (const q of l.R.far?.blocks || []) {
        const a = l.d + (q[l.dir > 0 ? 0 : 1] - l.a) * l.dir,
          b = a + q[1] - q[0];
        if (b < l.d || a > l.d + l.len || b < L.d[0] || a > L.d[n - 1] || blocks >= this.still.length) continue;
        this.still[blocks++] = Object.assign(this.still[blocks - 1], {
          on: true,
          a: this.at(a),
          b: this.at(b),
          lo: l.dir > 0 ? q[2] : -q[3],
          hi: l.dir > 0 ? q[3] : -q[2],
        });
      }
    this.blocks = blocks;
  }
  /** Metres along the line for metres of the way */
  at(d) {
    const { L } = this;
    let a = 0,
      b = L.n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (L.d[m] > d) b = m;
      else a = m;
    }
    return L.u[a] + (d - L.d[a]);
  }
  /** The place of the line beside (x, z), from m on: writes u, y (metres right of the middle), a, i */
  beside(x, z, m, out, wide = 40) {
    const { L } = this;
    let best = 1e18,
      i = 0;
    for (let k = max(0, m - wide), e = min(L.n - 1, m + wide); k <= e; k++) {
      const q = (L.x[k] - x) ** 2 + (L.z[k] - z) ** 2;
      if (q < best) ((best = q), (i = k));
    }
    const h = L.h[i],
      dx = x - L.x[i],
      dz = z - L.z[i];
    out.i = i;
    out.a = this.r[i];
    out.u = L.u[i] + dx * sin(h) - dz * cos(h);
    out.y = this.o[i] + dx * cos(h) + dz * sin(h);
    out.d = sqrt(best);
    return out;
  }
  /** The car on the plan of the way: this.me. False when it is no longer on it */
  place(camp) {
    const { C, L } = this,
      b = camp.body,
      me = (this.me ||= {}),
      road = camp.road;
    let j = L.leg[clamp(this.m, 0, L.n - 1)];
    if (C[j].road !== road) {
      // over a crossing the car is on the next road a little before or after the line, and in a tunnel all at once
      j = [j + 1, j - 1, j + 2].find(q => C[q]?.road === road) ?? j;
    }
    const l = C[j],
      R = ROAD[road];
    if (R.di !== l.R.di && R.di !== DOWN) return false;
    if (C[j].road !== road && !(R.di === DOWN && l.R.di === DOWN) && !(R.ramp || l.R.ramp)) return false;
    const c = R.path.at(b.s),
      q = l.T,
      cs = cos(q.r),
      sn = sin(q.r),
      wx = c.x + cos(c.a) * b.lat,
      wz = c.z + sin(c.a) * b.lat;
    this.T = q;
    this.leg = j;
    me.x = q.x + wx * cs - wz * sn;
    me.z = q.z + wx * sn + wz * cs;
    me.h = c.a + b.psi + q.r;
    this.beside(me.x, me.z, this.m, me, 50);
    this.m = me.i;
    me.c = me.h + atan2(b.w, max(b.u, 1)); // where it is going
    return me.d < 14 && cos(wrap(me.h - me.a)) > 0.2;
  }
  /** Everybody near, on the line of the way */
  look(camp) {
    const { T, me, cars } = this,
      cs = cos(T.r),
      sn = sin(T.r),
      { S, traffic } = camp.E,
      q = (this.q ||= {});
    let n = 0;
    const add = (x, z, h, v, vl, len, wid) => {
      if (n >= cars.length) return;
      const px = T.x + x * cs - z * sn,
        pz = T.z + x * sn + z * cs;
      if (abs(px - me.x) + abs(pz - me.z) > 760) return;
      const ahead = (px - me.x) * sin(me.h) - (pz - me.z) * cos(me.h);
      if (ahead < -25) return;
      // first a rough look along the line, then the place itself
      const { L } = this;
      let best = 1e18,
        k0 = this.m;
      for (let k = max(0, this.m - 14); k < L.n; k += 10) {
        const d = (L.x[k] - px) ** 2 + (L.z[k] - pz) ** 2;
        if (d < best) ((best = d), (k0 = k));
      }
      if (best > 75 * 75) return;
      this.beside(px, pz, k0, q, 9);
      const a = wrap(h + T.r - q.a),
        o = cars[n],
        vu = cos(a) * v - sin(a) * vl,
        vy = sin(a) * v + cos(a) * vl;
      if (q.d > 11 && abs(vy) < 1.5) return; // on another road and staying there
      n++;
      o.u = q.u;
      o.y = q.y;
      o.vu = vu;
      o.vy = abs(vy) < 0.12 ? 0 : vy;
      o.l = (abs(cos(a)) * len + abs(sin(a)) * wid) / 2;
      o.w = (abs(cos(a)) * wid + abs(sin(a)) * len) / 2;
      o.turn = abs(sin(a)) > 0.3;
    };
    const R = ROAD[camp.road],
      on = (path, s, lat, v, vl, len, wid, yaw = 0) => {
        const p = path.at(s),
          back = v < 0 ? PI : 0;
        add(p.x + cos(p.a) * lat, p.z + sin(p.a) * lat, p.a + back + yaw, abs(v), back ? -vl : vl, len, wid);
      },
      main = R.ramp ? null : R.path;
    for (const t of traffic) {
      if (!t.on || t.taken) continue;
      const wid = t.wid || 1.8;
      if (S.di === DOWN) {
        const c = t.cs;
        if (c && t.road === c.road) add(c.x, c.z, c.h + (t.yaw || 0), abs(t.v), c.arc ? c.vo || 0 : t.vl * t.dir, t.body || t.len, wid);
      } else if (main) {
        // one that moves over will be there: half of it counts already
        const to = t.lane != null && S.di < DOWN ? t.lane + sign(t.lane) * PART : t.lane,
          goes = to != null && abs(to - t.lat) > 0.3 && abs(t.v) > 3 ? clamp(to - t.lat, -1, 1) * 1.1 : 0;
        on(main, t.s, t.lat, t.v || 0.001 * t.dir, abs(goes) > abs(t.vl) ? goes : t.vl, t.body || t.len, wid, t.yaw || 0);
      }
    }
    for (const h of camp.hostiles) if (h.on && ROAD[h.road].di === S.di) add(h.cs.x, h.cs.z, h.cs.h, h.u, h.w, h.length, h.width);
    if (main && S.di < DOWN) for (const r of camp.rivals) on(main, camp.local(r.g), r.lat, r.v || 0.001, r.vl || 0, r.len, r.wid);
    if (main) for (const o of camp.ramps.kerb()) on(main, o.s, o.lat, o.v || 0.001, 0, o.len, 1.9);
    for (const k of camp.hideouts?.lying || []) {
      const P = ROAD[k.T.road].path;
      if (ROAD[k.T.road].di === S.di) on(P, k.T.s, k.T.side * 4.6, 0.001, 0, k.T.len + 1, 7);
    }
    this.n = n;
    // the bars of a level crossing
    this.bar = R.far?.halt?.({ s: camp.body.s, dir: cos(camp.body.psi) < 0 ? -1 : 1, len: camp.body.length, v: camp.body.speed }) ?? null;
  }
  /** One plan: for each pace the cheapest way through the cars, and the best of them all */
  think(camp) {
    const { me, L } = this,
      b = camp.body,
      v0 = max(b.speed, 2),
      was = this.at_(this.age || 0), // he goes on from where he meant to be, as long as the car is near it
      on = this.has && abs(was.y - me.y) < 0.8 && abs(was.v - v0) < 6,
      y0 = on ? was.y : me.y,
      vy0 = on ? was.r : sin(wrap(me.c - me.a)) * v0,
      hw = b.width / 2,
      hl = b.length / 2;
    this.slip = me.y - y0; // he is not quite where he meant to be: until he is, both places count
    let least = 1e18,
      pick = 0;
    for (let p = 0; p < PACES.length; p++) {
      const c = this.weigh(PACES[p], v0, y0, vy0, hw, hl, b, least);
      if (c < least) {
        least = c;
        pick = p;
        this.plan.set(this.ty);
        this.us.set(this.tu);
        this.vs.set(this.tv);
      }
    }
    this.pace = PACES[pick];
    this.cost = least;
    this.has = true;
    this.age = 0;
    // is the road straight enough to give the wheel back?
    const to = min(L.n - 1, this.m + round((b.speed * 2.6) / H));
    let bend = 0;
    for (let i = this.m; i <= to; i++) bend = max(bend, this.k[i]);
    this.bend = bend * b.speed * b.speed;
    this.straight = this.bend < 4.5 && least < HIT * 0.2;
  }
  /** What the best way costs at that share of the speed; leaves it in ty, its places and speeds in tu, tv */
  weigh(share, v0, y0, vy0, hw, hl, b, stop) {
    const { L, me, tu, tv, ty, cap, cars, n } = this,
      goal = share === 1 ? 1e9 : v0 * share;
    // along the way first
    let u = me.u,
      v = v0,
      i = this.m,
      late = 0;
    tu[0] = u;
    tv[0] = v;
    const room = this.bar == null ? 1e9 : max(0, this.bar - 2);
    for (let j = 1; j <= N; j++) {
      const up = accel(this.sp, v) + this.push(v);
      let w = min(v + up * DT, max(goal, v - STOP * DT));
      while (i < L.n - 1 && L.u[i] < u + w * DT) i++;
      w = min(w, max(cap[i], v - STOP * 1.15 * DT), max(0, sqrt(2 * 8 * max(0, room - (u - me.u) - v * DT))));
      if (this.ease) w = min(w, max(EASY, v - 1.6 * DT));
      w = max(0, w);
      u += ((v + w) / 2) * DT;
      v = w;
      tu[j] = u;
      tv[j] = v;
      late += (cap[i] > v ? min(cap[i], 70) - v : 0) * (share === 1 ? 0 : 0.1) + (share === 1 ? 0 : 0.5);
    }
    if (late >= stop) return 1e18;
    // then across it
    const most = 7.9,
      cells = 2 * Math.ceil((2 * most) / DY) + 1,
      core = cells >> 1,
      size = cells * RATES;
    if (!this.val || this.val.length < size) {
      this.val = new Float64Array(size);
      this.nxt = new Float64Array(size);
      this.from = new Int8Array(size * (N + 1));
      this.cell = new Float64Array(cells);
    }
    let { val, nxt } = this;
    const { from, cell } = this;
    val.fill(1e15);
    const unit = DY / DT,
      r0 = clamp(round(vy0 / unit), -RATE, RATE);
    val[core * RATES + r0 + RATE] = 0;
    i = this.m;
    for (let j = 1; j <= N; j++) {
      while (i < L.n - 1 && L.u[i] < tu[j]) i++;
      const weight = 0.95 ** (j - 1),
        mid = this.mid[i],
        lo = this.lo[i],
        hi = this.hi[i],
        want = clamp(this.calm ? this.lane + mid : this.o[i] + this.lean, lo, hi),
        hold = this.calm ? 0.5 : abs(this.lean) > 0.3 ? 0.3 : 0.07,
        two = L.leg[i] >= 0 && !this.C[L.leg[i]].R.far?.island;
      const a0 = max(0, core - j * RATE),
        a1 = min(cells - 1, core + j * RATE);
      for (let y = a0; y <= a1; y++) {
        const at = y0 + (y - core) * DY;
        let c = hold * abs(at - want) * (1 + 0.25 * abs(at - want));
        if (two && at - mid > -0.4) c += 1 + (at - mid + 0.4) * 0.2;
        if (at < lo) c += 60 + (lo - at) * 300;
        if (at > hi) c += 60 + (at - hi) * 300;
        cell[y] = c;
      }
      const t = j * DT,
        slip = this.slip * 0.6 ** j,
        put = (y, w, blow) => {
          const k = w + hw + abs(slip) / 2;
          for (let q = a0; q <= a1; q++) {
            const gap = abs(y0 + slip / 2 + (q - core) * DY - y) - k;
            if (gap < NARROW) cell[q] += HIT * weight * blow * (1 + clamp(-gap, 0, 2));
            else if (gap < NEAT) cell[q] += (NEAT - gap) * 9 * weight;
          }
        },
        half = DT * 0.95; // the place before must be free until then, and this one from then on
      for (let k = 0; k < n; k++) {
        const o = cars[k],
          r = o.vu - tv[j],
          ext = o.l + hl + 0.8 + abs(r) * SLACK,
          du = o.u + o.vu * t - tu[j],
          a = du - r * half,
          z = du + r * half,
          near = min(a, z),
          far = max(a, z);
        if (near > ext || far < -ext) continue;
        const blow = 0.25 + abs(r) / 40; // the slower, the less it hurts
        // one that moves over may be there by then, or still here
        if (o.turn) put(o.y + o.vy * t, o.w + abs(o.vy) * half, blow);
        else {
          const drift = clamp(o.vy * min(t, 1.6), -3.3, 3.3) / 2;
          put(o.y + drift, o.w + abs(drift), blow);
        }
      }
      for (let k = 0; k < this.blocks; k++) {
        const o = this.still[k];
        if (tu[j] + hl + tv[j] * half > o.a - 2 && tu[j] - hl - tv[j] * half < o.b + 1)
          put((o.lo + o.hi) / 2 + mid, (o.hi - o.lo) / 2, 0.25 + tv[j] / 40);
      }
      // what is left of the grip, and how far to the side a slow car can go in one step
      const free = max(0.4, ((0.84 / USE) * this.mu * G - this.k[i] * tv[j] * tv[j]) / (unit / DT)),
        quick = clamp((tv[j] * 0.34) / unit, 0, RATE);
      nxt.fill(1e15);
      for (let y = a0; y <= a1; y++) {
        const c = cell[y];
        for (let r = 0; r < RATES; r++) {
          const was = y - (r - RATE);
          if (was < 0 || was >= cells) continue;
          const over = abs(r - RATE) - quick;
          let best = 1e15,
            how = -1;
          for (let d = -2; d <= 2; d++) {
            const q = r - d;
            if (q < 0 || q >= RATES) continue;
            const e = val[was * RATES + q];
            if (e >= 1e15) continue;
            const g = e + (d ? d * d * 1.2 + max(0, abs(d) - free) * 40 + (j < 2 && abs(d) > 1 ? 8 : 0) : 0);
            if (g < best) ((best = g), (how = q));
          }
          if (how < 0) continue;
          nxt[y * RATES + r] = best + c + (r - RATE) ** 2 * 0.14 + (over > 0 ? over * 20 : 0);
          from[j * size + y * RATES + r] = how;
        }
      }
      [val, nxt] = [nxt, val];
    }
    this.val = val;
    this.nxt = nxt;
    let best = 1e18,
      q = 0;
    for (let k = 0; k < size; k++) {
      const c = val[k] + abs((k % RATES) - RATE) * 0.4;
      if (c < best) ((best = c), (q = k));
    }
    if (best >= 1e15) return 1e18;
    for (let j = N; j >= 1; j--) {
      const y = (q / RATES) | 0,
        r = q % RATES;
      ty[j] = y0 + (y - core) * DY;
      q = (y - (r - RATE)) * RATES + from[j * size + q];
    }
    ty[0] = y0;
    return best + late;
  }
  /** What nitro adds, m/s2 */
  push(v) {
    return (0.42 * this.sp.power) / max(v, 24) / this.sp.mass + 1.3;
  }
  /** One step at the wheel. lean: -1 to 1, which way the player leans. calm: into a lane, to hand it back. Returns {steer, gas, brake, nos}, or
   *  null when he has lost his way */
  drive(camp, dt, lean = 0, calm = false) {
    const b = camp.body;
    if (!this.L || this.key !== camp.E.goal?.()) {
      this.key = camp.E.goal?.();
      if (!this.begin(camp)) return null;
    }
    if (!this.place(camp) && (!this.begin(camp) || !this.place(camp))) return null;
    const { L, me } = this;
    if (L.u[L.n - 1] - me.u < RELAY && !(this.dead && L.i0 + L.n >= this.C.n)) if (!this.begin(camp) || !this.place(camp)) return null;
    // the way is laid from where the player leans to
    if (lean) {
      this.lean = clamp(this.lean + lean * 9 * dt, -7, 9);
      this.held = 1.4;
    } else if ((this.held = (this.held || 0) - dt) < 0) this.lean *= Math.exp(-dt * 1.2);
    if (calm && !this.calm) {
      const l = this.C[L.leg[this.m]].R,
        far = l.far,
        lanes = far ? Array.from({ length: far.lanes(b.s) }, (_, i) => -far.laneAt(i)) : l.lane ? [-l.lane(b.s)] : [-2.1, -5.4];
      this.lane = lanes.sort((p, q) => abs(p - me.y) - abs(q - me.y))[0];
      this.wait = 0;
    }
    this.calm = calm;
    if ((this.wait -= dt) <= 0 || !this.has) {
      this.wait = EVERY;
      this.look(camp);
      this.think(camp);
    } else this.age += dt;
    return this.hands(camp, dt);
  }
  /** The plan t seconds after it was made: {y, r: metres a second to the side, v} */
  at_(t) {
    const w = (this.was ||= {}),
      j = clamp((t / DT) | 0, 0, N - 1),
      f = clamp(t / DT - j, 0, 1);
    w.y = lerp(this.plan[j], this.plan[j + 1], f);
    w.r = (this.plan[j + 1] - this.plan[j]) / DT;
    w.v = lerp(this.vs[j], this.vs[j + 1], f);
    return w;
  }
  /** The same, with its corners taken off */
  smooth(t) {
    let y = 0,
      r = 0;
    for (let k = 0; k < 5; k++) {
      const w = this.at_(max(0, t + (k - 2) * 0.085));
      y += w.y / 5;
      r += w.r / 5;
    }
    const w = this.was;
    w.y = y;
    w.r = r;
    return w;
  }
  /** Follow the plan: across the road like a weight on a spring, a moment ahead because a car answers late, and the lock for the bend that
   *  this and the road make together */
  hands(camp) {
    const { me, out, us, vs, sp, L } = this,
      b = camp.body,
      v = max(b.speed, 3),
      t = this.age || 0,
      LATE = 0.28,
      vy = sin(clamp(wrap(me.c - me.a), -1, 1)) * v,
      p = this.smooth(t + LATE + 0.06),
      ay = KP * (p.y - me.y - vy * LATE) + KD * (p.r - vy),
      i = clamp(this.m + round((v * LATE) / H), 0, L.n - 1),
      most = (sp.grip * 1.16 * (G + (sp.aero * v * v) / sp.mass)) / (v * v),
      bend = clamp(this.b[i] + clamp(ay, -13, 13) / (v * v), -0.92 * most, 0.92 * most);
    out.steer = clamp((bend / most) * 0.85 + (bend * v - b.r) * lerp(0.9, 2.4, clamp((v - 10) / 40, 0, 1)), -1, 1);
    // the speed a moment on
    let k = 1;
    const soon = me.u + v * 0.3;
    while (k < N && us[k] < soon) k++;
    const go = vs[k],
      cap = this.cap[min(this.L.n - 1, this.m + round((v * 0.15) / H))],
      want = min(go, cap + 1);
    out.gas = v < want + 0.4 ? 1 : 0;
    out.brake = v > want + 0.8 ? clamp((v - want) * 0.5, 0.3, 1) : 0;
    if (this.ease && this.pace === 1 && v < cap + 1) out.brake = 0; // off the gas is enough: brakes in a fast bend turn the car round
    out.nos = out.gas && v > 8 && v < cap - 2 && !this.calm && !this.ease && abs(bend) < most * 0.75 ? 1 : 0;
    return out;
  }
  /** Seconds to the end of a road that ends */
  get left() {
    if (!this.dead || !this.L || this.L.i0 + this.L.n < this.C.n) return 1e9;
    return (this.L.u[this.L.n - 1] - (this.me?.u ?? 0)) / max(5, this.v || 40);
  }
}
