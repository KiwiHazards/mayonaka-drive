// Races and duels on the streets downtown. The loop's rivals drive by metres round the loop; here the course is a list of streets
// (ev.course, ev.rounds), made into one racing line a metre at a time: out wide, in to the corner, out wide again. A rival is
// a place along that line (u) and a distance to the right of it (e), held inside the open streets, with its own engine, brakes
// and tyres (profile and accel in js/drive.js). The player's progress is measured along the same line, so places, gaps and the
// finish are decided by the loop's rules (campaign.js). The line and its limits are plain data and run in Node.
import { clamp, lerp } from './kit.js';
import { ROAD, WALL, streets, route } from './net.js';
import { stand, hill } from './hills.js';
import { turnArc, arcAt, onRoad, wrap, ease } from './goldghost.js';
import { profile, accel } from './drive.js';
import { HULL, box, collide } from './crash.js';
import { limp } from './takedown.js';
import { follow } from './cups.js';

const RADIUS = 30, // of the racing line through a junction
  WIDE = 4.6, // how far from the middle of the street the line runs between corners, on the outside of the next one
  BACK = 30, // the line starts this far behind the grid slots' front
  RUNOUT = 170, // and goes on this far past the finish
  ROOM = [2.45, 1.3], // half the length and width a car keeps clear inside the open streets
  OFF = 14, // the player is off the course this far from the line
  SIDE = 3.2, // sideways speed at most
  LINE = 0.86, // how much of a corner's curve a rival's braking counts (the loop's rivals: 0.62 of the road's)
  // by chapter, so that a race here asks as much of you as one on the loop: its rivals corner harder for the same skill
  KEEN = { 2: 1.025, 3: 1.025, 4: 1 },
  { abs, min, max, hypot, sin, cos, sqrt, sign, floor, atan2, PI } = Math;

/** Metres of one event, line to line: {line: [{x, z, h, k, road}] a metre apart, start, finish, turns, lap} */
export function courseTrack(ev) {
  const [first, ...round] = ev.course,
    rounds = ev.rounds || 1,
    roads = [first];
  for (let n = 0; n < rounds; n++) roads.push(...round);
  const at = (road, s, lat) => ROAD[road].path.pos(s, lat),
    legs = [];
  let s = ev.s - BACK;
  roads.forEach((road, i) => {
    const c = ROAD[road].cross.find(x => x.road === roads[i + 1]),
      b = c ? c.s : ev.s + RUNOUT;
    legs.push({ road, a: s, b, dir: sign(b - s) || 1 });
    s = c?.cs;
  });
  const { line, turns, map } = lineOf(legs);
  for (const t of turns) t.u = map[t.i];
  const N = line.length;
  // the finish is where the start is, `rounds` times round
  let finish = N - 1;
  const F = at(first, ev.s, 0),
    f = ROAD[first].path.at(ev.s).a;
  for (let i = max(0, N - RUNOUT - 40); i < N; i++) {
    const p = line[i];
    if ((p.x - F.x) * sin(f) - (p.z - F.z) * cos(f) >= 0) {
      finish = i;
      break;
    }
  }
  const start = BACK; // the line is straight here, so metres of road are metres of line
  return { line, start, finish, turns, lap: (finish - start) / rounds, rounds };
}
/** The racing line along legs [{road, a, b, dir}], each a street from a to b, a corner between each two. A point every metre;
 *  turns: the corners, at point i of the unresampled line, map[i] in metres */
export function lineOf(legs) {
  const at = (road, s, lat) => ROAD[road].path.pos(s, lat);
  // each corner: which way, and the arc
  legs.forEach((l, i) => {
    const q = legs[i + 1];
    if (!q) return;
    const h0 = ROAD[l.road].path.at(l.b).a + (l.dir < 0 ? PI : 0),
      h1 = ROAD[q.road].path.at(q.a).a + (q.dir < 0 ? PI : 0),
      side = wrap(h1 - h0) > 0 ? 1 : -1,
      // both lines run on the outside: to the left of a right turn
      A = at(l.road, l.b, -l.dir * side * WIDE),
      B = at(q.road, q.a, -q.dir * side * WIDE);
    l.arc = turnArc(A.x, A.z, h0, B.x, B.z, h1, RADIUS);
  });
  const raw = [],
    turns = [];
  legs.forEach((l, i) => {
    const prev = legs[i - 1]?.arc,
      next = l.arc,
      from = prev ? prev.after : 0,
      to = abs(l.b - l.a) - (next ? next.before : 0),
      in_ = -((prev || next)?.side ?? 0) * WIDE, // metres right of the middle of the street
      out = -((next || prev)?.side ?? 0) * WIDE;
    for (let d = from; d < to; d++) {
      // cross to the other side in the middle of the straight
      const k = ease((d - from - 0.2 * (to - from)) / (0.6 * (to - from))),
        p = at(l.road, l.a + l.dir * d, l.dir * lerp(in_, out, k));
      raw.push({ x: p.x, z: p.z, road: l.road });
    }
    if (next) {
      const n = Math.ceil((RADIUS * PI) / 2);
      for (let j = 0; j < n; j++) {
        const [x, z] = arcAt(next, ((j / n) * PI) / 2);
        if (j === n >> 1) {
          const R = ROAD[legs[i + 1].road];
          turns.push({ i: raw.length, kind: next.side > 0 ? 'right' : 'left', name: R.name, jp: R.jp, road: l.road, s: l.b });
        }
        raw.push({ x, z, road: j < n >> 1 ? l.road : legs[i + 1].road, arc: next.side });
      }
    }
  });
  // a point every metre of the line itself
  const line = [raw[0]],
    map = [0];
  let u = 0,
    want = 1;
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1],
      b = raw[i],
      d = hypot(b.x - a.x, b.z - a.z);
    while (d > 0 && u + d >= want) {
      const k = (want - u) / d;
      line.push({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), road: b.road, arc: b.arc });
      want++;
    }
    u += d;
    map[i] = u;
  }
  const N = line.length;
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      b = line[min(N - 1, i + 1)];
    p.h = atan2(b.x - a.x, a.z - b.z);
  });
  line.forEach((p, i) => (p.k = p.arc ? p.arc / RADIUS : wrap(line[min(N - 1, i + 1)].h - line[max(0, i - 1)].h) / 2));
  // up and down the streets
  line.forEach(
    (p, i) => (p.g = (hill(line[min(N - 1, i + 1)].x, line[min(N - 1, i + 1)].z) - hill(line[max(0, i - 1)].x, line[max(0, i - 1)].z)) / 2),
  );
  return { line, turns, map };
}

/** The open streets as rectangles [x0, x1, z0, z1], shrunk by m from the kerb walls */
export function openRects(open = streets.open, m = 0) {
  const out = [],
    w = WALL - m;
  for (const R of Object.values(ROAD))
    if (R.cross.length)
      for (let n = -1; n < R.cross.length; n++) {
        if (open && !open.has(`${R.id}:${n}`)) continue;
        const a = R.cross[n]?.s,
          b = R.cross[n + 1]?.s,
          p = R.path.at(a == null ? max(R.from, b - 260) : a - w),
          q = R.path.at(b == null ? min(R.to, a + 260) : b + w),
          side = R.axis ? [0, w] : [w, 0];
        out.push([min(p.x, q.x) - side[0], max(p.x, q.x) + side[0], min(p.z, q.z) - side[1], max(p.z, q.z) + side[1]]);
      }
  return out;
}
export const inRects = (rects, x, z) => rects.some(r => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
/** How far a car may be to the left (lo) and right (hi) of each metre of the line, its whole body staying off the corners */
export function limits(line, rects) {
  return line.map(p => {
    const near = rects.filter(r => p.x > r[0] - 20 && p.x < r[1] + 20 && p.z > r[2] - 20 && p.z < r[3] + 20),
      rx = cos(p.h),
      rz = sin(p.h),
      clear = e =>
        [-1, 0, 1].every(f =>
          [-1, 1].every(w => {
            const d = e + w * ROOM[1];
            return inRects(near, p.x + rx * d + rz * f * ROOM[0], p.z + rz * d - rx * f * ROOM[0]);
          }),
        ),
      reach = way => {
        let e = 0;
        while (e < 14 && clear((e + 0.25) * way)) e += 0.25;
        return e * way;
      };
    return [reach(-1), reach(1)];
  });
}

/** Where (x, z) falls on the line, looking from metre a to metre b: {u, e, d} (d: how far away) */
export function project(line, x, z, a, b) {
  let best = 0,
    d = 1e9;
  for (let i = max(0, floor(a)); i <= min(line.length - 1, b); i++) {
    const q = hypot(x - line[i].x, z - line[i].z);
    if (q < d) {
      d = q;
      best = i;
    }
  }
  const p = line[best],
    dx = x - p.x,
    dz = z - p.z,
    along = clamp(dx * sin(p.h) - dz * cos(p.h), -0.5, 0.5);
  return { u: clamp(best + along, 0, line.length - 1), e: dx * cos(p.h) + dz * sin(p.h), d };
}

export class CityRace {
  /** The player and the rivals are on their grid slots already (campaign.js). slots: [{s, lat}] for each rival, me: the player's */
  constructor(camp, ev, slots, me, own) {
    this.camp = camp;
    this.ev = ev;
    if (own) return; // js/openrace.js sets itself up: no one course
    const T = (this.T = courseTrack(ev)),
      line = T.line;
    this.lim = limits(line, openRects());
    this.dist = T.finish - T.start;
    const spot = (s, lat) => {
      const p = ROAD[ev.road].path.pos(s, lat);
      return project(line, p.x, p.z, 0, 90);
    };
    const m = spot(me.s, me.lat);
    this.u = m.u;
    this.e = m.e;
    this.gone = this.u - T.start;
    this.off = 0;
    this.back = null;
    this.wrong = false;
    this.against = 0;
    camp.rivals.forEach((r, i) => {
      const at = spot(slots[i].s, slots[i].lat),
        wet = camp.wet,
        curve = x => line[min(line.length - 1, x)].k,
        slope = x => line[min(line.length - 1, x)].g;
      r.city = {
        u: at.u,
        e: at.e,
        to: at.e,
        ve: 0,
        spin: 0,
        stuck: 0,
        back: 0,
        turn: -1,
        slip: 0,
        lift: 1,
        // the speed it aims at, and what its car could do there with a perfect driver
        prof: profile(r.spec, curve, line.length, { skill: r.skill, wet, line: LINE, slope }), // still under `most`
        most: profile(r.spec, curve, line.length, { skill: 1, wet, line: 1, slope }),
      };
      r.gone = at.u - T.start;
      this.put(r);
    });
  }
  /** The line rival r drives, how far to each side of it he may be, and his race metres. js/openrace.js has one for each */
  of() {
    return this.T;
  }
  limOf() {
    return this.lim;
  }
  progress(r) {
    r.gone = r.city.u - this.T.start;
  }
  /** The other rivals as rival r sees them */
  peers() {
    return this.camp.rivals.map(q => ({ u: q.city.u, e: q.city.e, v: q.v, len: q.len, wid: q.wid, who: q }));
  }
  /** Is there a corner within d metres of the player, on his way? (js/takedown.js) */
  bent(d) {
    const { line } = this.T,
      u = floor(this.u);
    for (let i = u; i < u + d && i < line.length; i++) if (line[i].arc) return true;
    return false;
  }
  /** World place, road place and heading of a rival from its u and e */
  put(r) {
    const c = r.city,
      { line } = this.of(r),
      i = floor(c.u),
      a = line[i],
      b = line[min(line.length - 1, i + 1)],
      k = c.u - i,
      h = a.h + wrap(b.h - a.h) * k;
    c.h = h;
    c.x = lerp(a.x, b.x, k) + cos(h) * c.e;
    c.z = lerp(a.z, b.z, k) + sin(h) * c.e;
    c.k = a.k;
    const q = onRoad(a.road, c.x, c.z);
    r.road = a.road;
    r.s = q.s;
    r.lat = q.lat;
  }
  speedAt(v, u) {
    const i = min(v.length - 1, floor(u / 5)),
      j = min(v.length - 1, i + 1);
    return v[i] + (v[j] - v[i]) * (u / 5 - i);
  }
  /** The player in world terms */
  me() {
    const b = this.camp.body,
      path = this.camp.path,
      road = path.at(b.s).a,
      p = path.pos(b.s, b.lat),
      h = road + b.psi,
      vs = b.along(),
      vl = b.across();
    return { x: p.x, z: p.z, h, road, vx: sin(road) * vs + cos(road) * vl, vz: -cos(road) * vs + sin(road) * vl };
  }
  /** The player's progress: the nearest place on the line close to where he was last, so no part of the course can be skipped */
  follow(dt) {
    const { line } = this.T,
      me = this.me(),
      p = project(line, me.x, me.z, this.u - 30, this.u + 55),
      b = this.camp.body;
    if (p.d < OFF) {
      this.u = p.u;
      this.e = p.e;
      this.off = 0;
      this.back = null;
    } else this.off += dt;
    this.gone = this.u - this.T.start;
    const against = this.off === 0 && cos(me.h - line[floor(this.u)].h) < -0.3 && b.speed > 4 && !b.rev;
    this.against = against ? this.against + dt : 0;
    this.wrong = this.against > 1.2;
    // off the course: the way back to it, from wherever he is
    if (this.off > 0.6 && (this.left = (this.left || 0) - dt) <= 0) {
      this.left = 0.5;
      const i = floor(min(line.length - 1, this.u + 20)),
        q = onRoad(line[i].road, line[i].x, line[i].z);
      this.back = route({ road: this.camp.road, s: b.s, dir: cos(b.psi) < 0 ? -1 : 1 }, { road: line[i].road, s: q.s });
    }
  }
  /** Put the player back on the course where he had got to, facing the right way, clear of corners and cars */
  recover() {
    const { camp, T } = this,
      { line } = T,
      busy = u => camp.rivals.some(r => abs(r.city.u - u) < 8),
      straight = u => {
        for (let i = u - 4; i <= u + 8; i++) if (line[clamp(i, 0, line.length - 1)].arc) return false;
        return true;
      };
    let u = floor(this.u);
    while (u > 2 && (!straight(u) || busy(u))) u--;
    const p = line[u],
      q = onRoad(p.road, p.x, p.z, p.h);
    camp.put(3, q.s, q.lat, 0, p.road);
    camp.body.place(q.s, q.lat, 0, q.psi);
    camp.sync(0);
    camp.E.rig.snap = true;
    this.u = u;
    this.off = 0;
    this.back = null;
    this.gone = camp.gone = u - T.start;
  }

  // ------------------------------------------------------------ one step
  step(dt) {
    const camp = this.camp,
      { traffic } = camp.E,
      b = camp.body,
      { line } = this.T,
      run = camp.mode === 'run' || camp.mode === 'done';
    if (camp.mode === 'run') camp.time += dt;
    if (camp.mode !== 'grid') this.follow(dt);
    camp.gone = this.gone;
    camp.draft = 0;
    // everything a rival might run into, seen from the line: {u, e, v (along the line), len, wid}
    const me = this.me(),
      at = (x, z, u, vx, vz, len, wid, who) => {
        const p = project(line, x, z, u - 40, u + 80);
        if (p.d > 16) return null;
        const l = line[floor(p.u)];
        return { u: p.u, e: p.e, v: vx * sin(l.h) - vz * cos(l.h), len, wid, who };
      },
      player = at(me.x, me.z, this.u, me.vx, me.vz, b.length, b.width, b),
      others = [];
    if (player) others.push(player);
    for (const t of traffic)
      if (t.on && t.cs) {
        const c = t.cs,
          v = t.v * t.dir;
        for (const r of camp.rivals) {
          if (hypot(c.x - r.city.x, c.z - r.city.z) > 70) continue;
          const o = at(c.x, c.z, r.city.u, sin(c.h) * v, -cos(c.h) * v, t.body, t.wid);
          if (o) others.push({ ...o, only: r });
        }
      }
    let ahead = 0;
    for (const r of camp.rivals) {
      const gapMe = r.gone - camp.gone;
      if (gapMe > 0 && !r.nicked) ahead++;
      if (run && camp.time > r.react) this.drive(dt, r, gapMe, others);
      else r.city.ve = 0;
      this.put(r);
    }
    this.hits(dt, me);
    this.after(dt, ahead);
  }
  /** How far ahead of the player rival r is, and how far to one side: for the slipstream */
  beside(r) {
    return [r.city.u - this.u, r.city.e - this.e];
  }
  /** Rival r's heading is set: a chance to straighten him (js/openrace.js) */
  square(r) {}
  /** After everyone has moved: the slipstream, the rivals drawn, places and rules */
  after(dt, ahead) {
    const camp = this.camp,
      { S, fx } = camp.E,
      b = camp.body;
    // the slipstream of whoever is just ahead
    const vs = b.along();
    for (const r of camp.rivals) {
      const [along, across] = this.beside(r),
        gap = along * sign(vs) - (r.len + b.length) / 2;
      if (gap > 0 && gap < 28 && abs(across) < 1.5 && abs(vs) > 22) camp.draft = max(camp.draft, 1 - gap / 28);
    }
    const here = this.me(),
      near = S.di === 3;
    for (const r of camp.rivals) {
      const c = r.city,
        g = r.o.group,
        vis = near && hypot(c.x - here.x, c.z - here.z) < 500;
      g.visible = vis;
      r.psi = c.h + clamp(atan2(c.ve, max(r.v, 5)), -0.25, 0.25) + c.spin + camp.takedown.angle(r);
      this.square(r);
      if (!vis) continue;
      stand(g, c.x, c.z, r.psi);
      g.updateMatrixWorld(true);
      r.o.update({
        dt,
        t: S.t,
        speed: r.v,
        steer: r.steer || 0,
        brake: r.brake,
        lights: true,
        rain: S.rain,
        pitch: 0,
        roll: clamp(c.k * r.v * r.v * 0.003, -0.04, 0.04),
        indicator: 0,
      });
      fx.car(
        r.r.id,
        {
          m: g.matrixWorld,
          specs: r.o.specs,
          speed: r.v,
          slip: clamp(abs(c.spin) * 2.2 - 0.2, 0, 0.6),
          lock: 0,
          throttle: r.brake ? 0 : 1,
          brake: r.brake,
          nitro: r.burn || 0,
          shift: false,
          rain: S.rain,
          tun: 0,
          player: false,
        },
        dt,
      );
    }
    if (camp.mode === 'run') {
      const was = camp.place;
      camp.place = ahead + 1;
      if (was && camp.place < was && camp.rivals.length > 1 && camp.time > 4) camp.feat('Overtake', 400, true, 'near');
      camp.rules(dt);
    } else if (camp.mode === 'grid') camp.place = camp.rivals.length + 1;
  }
  /** A rival's own driving: speed, then where across the street */
  drive(dt, r, gapMe, others) {
    const camp = this.camp,
      { line, turns } = this.T,
      c = r.city,
      ch = this.ev.chapter,
      // as the loop's rivals: a little kinder when you are far behind, a little keener when you lead
      slack = 0.68 + 0.045 * ch - clamp((gapMe - 140) / 400, 0, 1) * (0.24 - 0.03 * ch),
      band = this.ev.cup
        ? follow(gapMe)
        : clamp(1 - (gapMe - 10) * (0.0031 - 0.0004 * ch), slack, this.ev.type === 'duel' ? 1.05 : 1.04 + r.r.skill * 0.02),
      end = line.length - 4,
      done = r.done > 0;
    // at each corner a driver may get it wrong: run wide, or brake far too early
    const next = turns.findIndex(t => t.u > c.u - 25),
      t = turns[next];
    if (t && next !== c.turn && t.u - c.u < 90) {
      c.turn = next;
      const bad = Math.random() < (1.01 - r.skill) * 2;
      c.slip = bad && Math.random() < 0.6 ? (t.kind === 'right' ? -1 : 1) * (1.2 + Math.random() * 1.6) : 0;
      c.lift = bad ? 0.84 + Math.random() * 0.08 : 1;
    }
    if (!t || t.u - c.u > 90) {
      c.slip = 0;
      c.lift = 1;
    }
    let want = this.speedAt(c.prof, c.u) * r.pace * band * c.lift * (this.ev.keen || KEEN[ch] || 1);
    // never more than the car can do, and less on the inside, where the corner is tighter
    want = min(want, this.speedAt(c.most, c.u));
    const bend = line[floor(min(end, c.u + 8 + r.v * 0.5))].k;
    want *= sqrt(clamp(1 - bend * c.e, 0.55, 1));
    if (r.most) want = camp.shadow.street(r, want, dt, this.speedAt(c.most, c.u)); // the one who learns you
    if (done) want = min(want * 0.5, sqrt(max(0, 2 * 3 * (end - 6 - c.u))));
    const out = r.down > 0; // taken down: see js/takedown.js
    if (out) want = min(want, limp(camp.takedown.out(r), r.v, dt));
    if (r.harm) want *= r.harm.pace; // js/harm.js
    if (r.nicked) want = max(0, r.v - (c.e > this.lim[floor(c.u)][0] + 1 && r.v < 6 ? 0 : 5) * dt); // wrecked: to the kerb, and there it stands
    const mine = o => o.who === r || (o.only && o.only !== r),
      see = o => {
        if (mine(o)) return;
        const g = o.u - c.u - (o.len + r.len) / 2;
        if (g > -1.5 && g < 7 + (r.v - o.v) * 1.1 && abs(o.e - c.e) < (o.wid + r.wid) / 2 + 0.15)
          want = min(want, max(o.v + (g - 0.8) * 0.8, 0));
      },
      all = others.concat(this.peers(r));
    all.forEach(see);
    if ((r.think -= dt) <= 0) {
      r.think = 0.14;
      // where it can be over the next stretch
      let lo = -14,
        hi = 14;
      for (let i = floor(c.u); i <= min(end, c.u + 6 + r.v * 0.6); i += 3) {
        lo = max(lo, this.lim[i][0]);
        hi = min(hi, this.lim[i][1]);
      }
      const home = done || r.nicked ? this.lim[floor(c.u)][0] + 0.4 : c.slip;
      let best = 1e9,
        to = c.to;
      for (const aim of [home, c.e, -6.5, -4.5, -2.6, 2.6, 4.5, 6.5]) {
        const e = clamp(aim, lo, hi);
        let cost = abs(e - home) * 0.5 + abs(e - c.e) * 0.35;
        for (const o of all) {
          if (mine(o)) continue;
          const g = o.u - c.u - (o.len + r.len) / 2,
            close = r.v - o.v;
          if (g < -o.len - r.len || abs(o.e - e) > (o.wid + r.wid) / 2 + 0.5) continue;
          if (g < 6) cost += abs(o.e - c.e) < 1.7 ? 6 : 14;
          else if (close > 0 && g / close < 3.4) cost += (3.4 - g / close) * 9;
        }
        cost += camp.takedown.shy(r, e, this.u - c.u, this.e);
        if (cost < best) {
          best = cost;
          to = e;
        }
      }
      c.to = to;
    }
    // stuck against something: back off and go round
    if (!done && !out && !r.nicked && camp.mode === 'run' && camp.time > 3 && abs(r.v) < 1.5) c.stuck += dt;
    else c.stuck = max(0, c.stuck - dt * 2);
    if (c.stuck > 1.6 && c.back <= 0) {
      c.back = 1.3;
      c.stuck = 0.4;
    }
    if (c.back > 0) {
      c.back -= dt;
      const behind = others.some(o => c.u - o.u > 0 && c.u - o.u < (o.len + r.len) / 2 + 1.5 && abs(o.e - c.e) < 2);
      r.v = behind ? 0 : -3;
      r.brake = 0;
    } else {
      const dv = want - r.v,
        a =
          dv > 0
            ? min(
                dv / dt,
                (r.most ? camp.shadow.pull(r) : max(0, accel(r.spec, max(0, r.v))) * min(1, r.pull) * (r.harm?.pull ?? 1)) -
                  9.81 * line[floor(c.u)].g,
              )
            : max(dv / dt, -r.spec.brake * 9.81);
      r.brake = a < -2.5 ? 1 : 0;
      r.v += a * dt;
      if (r.v < 0) r.v = min(0, r.v + 9 * dt);
    }
    // sideways only as fast as it rolls
    const roll = c.stuck > 0.3 || c.back > 0 ? 1.6 : min(abs(r.v) * 0.14, SIDE),
      ve = out ? 0 : clamp(((r.veer ?? c.to) - c.e) * 1.5, -1, 1) * roll;
    c.ve += (ve - c.ve) * (1 - Math.exp(-dt * (out ? 2 : 5)));
    c.ve = camp.takedown.adrift(r) ?? c.ve; // shoved
    const i = floor(c.u);
    c.e = clamp(c.e + c.ve * dt, this.lim[i][0], this.lim[i][1]);
    if (out) {
      // turning round takes more room: he comes off the kerb
      const more = camp.takedown.room(r) - r.wid / 2,
        lo = min(0, this.lim[i][0] + more),
        hi = max(0, this.lim[i][1] - more);
      c.e += clamp(clamp(c.e, lo, hi) - c.e, -8 * dt, 8 * dt);
    }
    const k = line[i].k;
    c.u = clamp(c.u + (r.v * dt) / clamp(1 - k * c.e, 0.7, 1.4), 0, end);
    r.gone = c.u - this.T.start;
    r.steer = clamp(k * 30 + c.ve * 0.05, -1, 1);
    c.spin *= Math.exp(-dt * 2.5);
    if (!done && r.gone >= this.dist) r.done = camp.time;
  }
  /** Rivals into the player, each other and any traffic */
  hits(dt, me) {
    const camp = this.camp,
      b = camp.body,
      fx = sin(me.road),
      fz = -cos(me.road),
      rx = -fz,
      rz = fx,
      list = camp.rivals;
    // velocity of a rival, and its place and speed set again after a knock
    const vel = r => {
        const h = r.city.h;
        return [sin(h) * r.v + cos(h) * r.city.ve, -cos(h) * r.v + sin(h) * r.city.ve];
      },
      moved = (r, dx, dz, vx, vz, spin) => {
        const c = r.city,
          { line } = this.of(r),
          lim = this.limOf(r),
          p = project(line, c.x + dx, c.z + dz, c.u - 6, c.u + 6),
          i = floor(p.u),
          h = line[i].h;
        c.u = p.u;
        c.e = clamp(p.e, lim[i][0], lim[i][1]);
        r.v = vx * sin(h) - vz * cos(h);
        if (c.back <= 0) r.v = max(0, r.v);
        c.ve = clamp(vx * cos(h) + vz * sin(h), -8, 8);
        c.spin = clamp(c.spin + spin * 0.08, -0.6, 0.6);
        this.progress(r);
        this.put(r);
      };
    // against the player, in his road's frame
    for (const r of list) {
      const c = r.city,
        dx = c.x - me.x,
        dz = c.z - me.z;
      if (abs(dx) > 14 || abs(dz) > 14) continue;
      const [vx, vz] = vel(r);
      Object.assign(box, {
        s: b.s + dx * fx + dz * fz,
        lat: b.lat + dx * rx + dz * rz,
        v: vx * fx + vz * fz,
        vl: vx * rx + vz * rz,
        psi: r.psi - me.road,
        len: r.len,
        wid: r.wid,
        off: HULL[r.r.car][2],
        mass: r.mass,
        r: 0,
      });
      const s0 = box.s,
        l0 = box.lat,
        v0 = box.v,
        w0 = box.vl;
      camp.bump(box, dt, r);
      if (box.s === s0 && box.lat === l0 && box.v === v0 && box.vl === w0) continue;
      moved(
        r,
        (box.s - s0) * fx + (box.lat - l0) * rx,
        (box.s - s0) * fz + (box.lat - l0) * rz,
        box.v * fx + box.vl * rx,
        box.v * fz + box.vl * rz,
        box.r,
      );
      Object.assign(me, this.me());
    }
    // against each other and the traffic, the rival standing in for the player in collide(). North is s, east is lat
    const pair = (r, x, z, o) => {
      const c = r.city;
      if (abs(x - c.x) > 14 || abs(z - c.z) > 14) return null;
      let [vx, vz] = vel(r);
      const car = {
        s: -c.z,
        lat: c.x,
        psi: r.psi,
        r: 0,
        length: r.len,
        width: r.wid,
        off: HULL[r.r.car][2],
        spec: { mass: r.mass },
        along: () => -vz,
        across: () => vx,
        setRoad: (s, l) => ((vz = -s), (vx = l)),
      };
      Object.assign(box, o, { s: -z, lat: x, r: 0 });
      if (!collide(car, box, dt)) return null;
      moved(r, car.lat - c.x, -car.s - c.z, vx, vz, car.r);
      return box;
    };
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j],
          [vx, vz] = vel(q),
          out = pair(r, q.city.x, q.city.z, {
            v: -vz,
            vl: vx,
            psi: q.psi,
            len: q.len,
            wid: q.wid,
            off: HULL[q.r.car][2],
            mass: q.mass,
          });
        if (out) moved(q, out.lat - q.city.x, -out.s - q.city.z, out.vl, -out.v, out.r);
      }
      for (const t of camp.E.traffic)
        if (t.on && t.cs) {
          const k = t.cs,
            v = t.v * t.dir;
          if (pair(r, k.x, k.z, { v: cos(k.h) * v, vl: sin(k.h) * v, psi: k.h, len: t.body, wid: t.wid, off: t.off, mass: t.mass }))
            camp.takedown.struck(r, 9);
        }
    }
  }

  // ------------------------------------------------------------ for the maps and the HUD
  /** The way the course goes, in the shape route() gives: from where you are, one round of it at most */
  course() {
    const at = clamp(this.gone, 0, this.dist),
      key = `${this.ev.id}:${floor(this.u) >> 3}`;
    if (this.way?.key !== key) this.way = this.shape(key);
    return { ...this.way, at, left: this.dist - at, back: this.back };
  }
  /** The whole course as the legs of a route, corner to corner, for the line on the road (js/guide.js); u: where on the course each begins */
  get legs() {
    if (this.whole) return this.whole;
    const { T } = this,
      out = [],
      last = min(T.line.length - 1, T.finish + 40);
    for (let i = T.start; i <= last; i++) {
      const { road, x, z } = T.line[i],
        leg = out[out.length - 1],
        s = onRoad(road, x, z).s;
      if (leg?.road === road) {
        leg.b = s;
        continue;
      }
      if (leg) leg.b = ROAD[leg.road].cross.find(c => c.road === road).s;
      out.push({ road, a: leg ? ROAD[road].cross.find(c => c.road === leg.road).s : s, b: s, u: i });
    }
    return (this.whole = out);
  }
  /** How far along those legs the player is, metres */
  get along() {
    const { line, start, finish } = this.T,
      u = clamp(floor(this.u), start, finish),
      p = line[u];
    let d = 0;
    for (const [i, l] of this.legs.entries()) {
      if (u < (this.legs[i + 1]?.u ?? Infinity)) return d + clamp((onRoad(p.road, p.x, p.z).s - l.a) * sign(l.b - l.a), 0, abs(l.b - l.a));
      d += abs(l.b - l.a);
    }
    return d;
  }
  shape(key) {
    const { T } = this,
      { line, turns, lap } = T,
      here = clamp(floor(this.u), T.start, T.finish),
      end = min(T.finish, here + floor(lap)),
      legs = (a, b) => {
        const out = [];
        for (let i = a; i <= b; i = i === b ? b + 1 : min(b, i + 4)) {
          const p = line[i],
            s = onRoad(p.road, p.x, p.z).s,
            last = out[out.length - 1];
          if (last?.road === p.road) last.b = s;
          else out.push({ road: p.road, a: s, b: s });
        }
        return out;
      },
      f = line[T.finish];
    return {
      city: true,
      key,
      dist: this.dist,
      turns: turns.filter(t => t.u > T.start && t.u <= T.finish).map(t => ({ ...t, at: t.u - T.start })),
      ahead: legs(here, end),
      behind: legs(max(T.start, end - floor(lap)), here),
      finish: { road: f.road, s: onRoad(f.road, f.x, f.z).s },
    };
  }
  /** 'Lap 2/4', or nothing for a course driven once */
  get lap() {
    const { rounds, lap } = this.T;
    return rounds > 1 ? `Lap ${clamp(floor(this.gone / lap) + 1, 1, rounds)}/${rounds}` : '';
  }
}
