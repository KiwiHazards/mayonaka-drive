// Traffic downtown: lanes on a grid, signals, queues, turns on arcs, and cars that are solid from every side.
// A car is in world space (x, z, heading). It runs straight along its road, or through a turn measured from the start of the arc.
// s, lat, v and dir always describe it against t.road, as on the ring.
import { NEAR } from './chains.js';
import { clamp } from './kit.js';
import { HALF, TUN } from './road.js';
import { ROAD, JUNCTIONS, DOWN, signal, WALL, streets, armOpen } from './net.js';
import { hill, stand } from './hills.js';
import { DOOR, AT, WAY } from './garageroad.js';
import { hull, box, collide } from './crash.js';
import { giveWay, crossing } from './siren.js';
import { share } from './gigtraffic.js';

export const LINE = 19; // a stopped car's front bumper, metres from the crossing: just short of the zebra
const Q = Math.PI / 2,
  CLEAR = 10, // a car's tail this far past the centre has left the box
  BRAKE = 4.5, // ordinary braking
  HARD = 7, // what a driver will do to stop at amber
  SIDE = 12.4, // buildings stand this far from a road's centre line
  RADIUS = { left: [3, 6], right: [11, 11] }, // [kerb lane, inner lane]
  { sin, cos, abs, sqrt, min, max, hypot, PI } = Math;
const sgn = x => (x < 0 ? -1 : 1);
const STRAIGHT = [];
for (const id in ROAD) if (ROAD[id].di === DOWN && !ROAD[id].ramp) STRAIGHT.push(ROAD[id]);
for (const R of STRAIGHT) {
  const a = R.gated ? TUN + 45 : 0,
    b = R.len - a,
    p = R.path.at(a),
    q = R.path.at(b);
  R.seg = [p.x, p.z, q.x - p.x, q.z - p.z, (q.x - p.x) ** 2 + (q.z - p.z) ** 2];
}

/** Path.at without the allocation */
function roadAt(R, s, lat, out) {
  const pt = R.path.pt,
    k = clamp(s, 0, R.len),
    i = k | 0,
    f = k - i,
    p = pt[i],
    q = pt[i + 1],
    a = p[2] + (q[2] - p[2]) * f,
    ex = s - k;
  out.x = p[0] + (q[0] - p[0]) * f + sin(a) * ex + cos(a) * lat;
  out.z = p[1] + (q[1] - p[1]) * f - cos(a) * ex + sin(a) * lat;
  out.h = a;
  return out;
}

/** A point of a movement through a crossing at (jx, jz). m: {h, turn, o1, o2, r, start, len, end}. w: metres past the start of the arc */
function turnAt(m, jx, jz, w, off, out) {
  const { o1, o2, r, turn } = m;
  let a,
    b,
    h = m.h;
  if (w < 0 || !turn) {
    a = w - m.start;
    b = -o1;
  } else if (w < m.len) {
    const th = w / r;
    h += turn * th;
    if (turn < 0) {
      a = -(o2 + r) + r * sin(th);
      b = -(o1 + r) + r * cos(th);
    } else {
      a = o2 - r + r * sin(th);
      b = r - o1 - r * cos(th);
    }
  } else {
    h += turn * Q;
    a = turn * o2;
    b = turn * (m.end + w - m.len);
  }
  const s = sin(m.h),
    c = cos(m.h);
  out.x = jx + s * a + c * b + cos(h) * off;
  out.z = jz - c * a + s * b + sin(h) * off;
  out.h = h;
  return out;
}
function movement(m, h, turn, o1, o2) {
  m.h = h;
  m.turn = turn;
  m.o1 = o1;
  m.o2 = o2;
  if (turn) {
    const r = (turn < 0 ? RADIUS.left : RADIUS.right)[o1 > 3 ? 0 : 1];
    m.r = r;
    m.start = turn < 0 ? o2 + r : r - o2; // the arc starts this far before the centre
    m.end = turn < 0 ? o1 + r : r - o1; // and ends this far after it, on the new road
    m.len = r * Q;
  } else {
    m.r = 0;
    m.start = m.end = m.len = 0;
  }
  return m;
}

// ---------------------------------------------------------------- which movements through a box cannot share it
const table = new Map(),
  A = { x: 0, z: 0, h: 0 },
  B = { x: 0, z: 0, h: 0 },
  T = { x: 0, z: 0, h: 0 },
  U = { x: 0, z: 0, h: 0 };
/** Gap between two boxes (negative when they overlap). Each: centre, heading, half length, half width */
export function boxGap(ax, az, ah, al, aw, bx, bz, bh, bl, bw) {
  const as = sin(ah),
    ac = cos(ah),
    bs = sin(bh),
    bc = cos(bh),
    dx = bx - ax,
    dz = bz - az,
    c = abs(as * bs + ac * bc),
    s = abs(as * bc - ac * bs);
  return max(
    abs(dx * as - dz * ac) - al - bl * c - bw * s,
    abs(dx * ac + dz * as) - aw - bl * s - bw * c,
    abs(dx * bs - dz * bc) - bl - al * c - aw * s,
    abs(dx * bc + dz * bs) - bw - al * s - aw * c,
  );
}
function sweep(m, len, out) {
  // every place the body passes while inside the box
  const half = len / 2,
    from = m.turn ? m.start - LINE + 2 - half : -LINE + 2 - half,
    to = m.turn ? m.len + CLEAR + half - m.end : CLEAR + half;
  for (let w = from; w <= to; w += 1.2) {
    turnAt(m, 0, 0, w + len * 0.3, 0, T);
    turnAt(m, 0, 0, w - len * 0.3, 0, U);
    out.push((T.x + U.x) / 2, (T.z + U.z) / 2, Math.atan2(T.x - U.x, U.z - T.z));
  }
  return out;
}
function conflicts(a, b) {
  const p = a.m,
    q = b.m,
    arm = m => Math.round(m.h / Q) & 3;
  if (arm(p) === arm(q) && p.o1 === q.o1) return false; // one behind the other: queueing handles it
  // the models all differ in length, so length stands for the size
  const code = m => arm(m) * 6 + (m.turn + 1) * 2 + (m.o1 > 3 ? 1 : 0),
    key = ((code(p) * 128 + Math.round(a.len * 10)) * 32 + code(q)) * 128 + Math.round(b.len * 10);
  let hit = table.get(key);
  if (hit === undefined) {
    const u = sweep(p, a.len, []),
      v = sweep(q, b.len, []);
    hit = false;
    for (let i = 0; i < u.length && !hit; i += 3)
      for (let j = 0; j < v.length; j += 3)
        if (boxGap(u[i], u[i + 1], u[i + 2], a.len / 2, a.wid / 2 + 0.25, v[j], v[j + 1], v[j + 2], b.len / 2, b.wid / 2 + 0.25) < 0) {
          hit = true;
          break;
        }
    table.set(key, hit);
  }
  return hit;
}

// ---------------------------------------------------------------- state
const state = () => ({
  road: null, // what t.road and t.s were left at: anything else moved the car and it is taken over afresh
  s: 0,
  arc: false,
  w: 0,
  off: 0,
  vo: 0,
  next: -1, // the crossing ahead: its junction number
  cs: 0, // and its s on this road
  to: null, // road taken out of it, and its crossing entry
  tc: null,
  d2: 1,
  passed: -1,
  lock: false, // may be in the box
  m: {},
  len: 0,
  wid: 0,
  x: 0,
  z: 0,
  h: 0,
  lx: 0,
  lz: 0,
  still: 0,
  mine: false, // the player is what holds it up
  close: 9,
  dist: 1e9,
  unseen: 0,
});

// the player, in world terms, refreshed every step
const me = {
  x: 0,
  z: 0,
  h: 0,
  roadH: 0,
  len: 4.4,
  wid: 1.7,
  vx: 0,
  vz: 0,
  fx: 0,
  fz: -1,
  rx: 1,
  rz: 0,
  ex: 0,
  ez: 0,
  lx: 0,
  lz: -1,
  high: false,
};
const player = me,
  P0 = { x: 0, z: 0, h: 0 };
function watch(camp) {
  const b = camp.body,
    R = ROAD[camp.E.S.road],
    at = roadAt(R, b.s, 0, P0),
    fx = sin(at.h),
    fz = -cos(at.h),
    vs = b.along(),
    vl = b.across();
  me.ghost = !!camp.jump?.ghost; // jump into traffic: nobody is in the player's car
  me.fx = fx;
  me.fz = fz;
  me.rx = -fz;
  me.rz = fx;
  me.x = at.x + me.rx * b.lat;
  me.z = at.z + me.rz * b.lat;
  me.h = at.h + b.psi;
  me.roadH = at.h;
  me.len = b.length;
  me.wid = b.width;
  me.vx = fx * vs + me.rx * vl;
  me.vz = fz * vs + me.rz * vl;
  const cam = camp.E.rig?.cam;
  if (cam) {
    const e = cam.matrixWorld.elements,
      k = hypot(e[8], e[10]) || 1;
    me.ex = cam.position.x;
    me.ez = cam.position.z;
    me.lx = -e[8] / k;
    me.lz = -e[10] / k;
    me.high = cam.position.y - hill(me.ex, me.ez) > 14;
  } else {
    me.ex = me.x;
    me.ez = me.z;
    me.lx = sin(me.h);
    me.lz = -cos(me.h);
    me.high = false;
  }
}

const inStreet = (x, z) => {
  if (x > AT.x - 40 && x < AT.x && abs(z - AT.z) < WAY) return true; // one sees out of the way into the parking garage
  for (const R of STRAIGHT) {
    const g = R.seg,
      t = clamp(((x - g[0]) * g[2] + (z - g[1]) * g[3]) / g[4], 0, 1);
    if (hypot(x - g[0] - g[2] * t, z - g[1] - g[3] * t) < SIDE) return true;
  }
  return false;
};
/** Could the player see a car there: near enough, in front of the camera or close behind, and no building between */
function seen(x, z, R, s) {
  const dx = x - me.ex,
    dz = z - me.ez,
    d = hypot(dx, dz),
    pd = hypot(x - me.x, z - me.z);
  if (min(pd, d) > 100 && (d > 370 || (dx * me.lx + dz * me.lz) / d < 0.5)) return false;
  if (R.gated && (s < TUN || s > R.len - TUN)) return d < 200 && R.id === me.road;
  if (me.high) return true;
  return clearView(me.ex, me.ez, x, z);
}
/** No building between two places */
export function clearView(x0, z0, x1, z1) {
  const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 6);
  for (let i = 1; i < n; i++) if (!inStreet(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
  return true;
}

// ---------------------------------------------------------------- where a car is, and will be
/** The car's centre path u metres ahead of it */
function routeAt(t, u, out) {
  const c = t.cs;
  if (c.arc) return turnAt(c.m, JUNCTIONS[c.next].x, JUNCTIONS[c.next].z, c.w + u, c.off, out);
  if (c.next >= 0 && c.m.turn) {
    const w = (t.s - c.cs) * t.dir + c.m.start + u;
    if (w >= 0) return turnAt(c.m, JUNCTIONS[c.next].x, JUNCTIONS[c.next].z, w, (t.lat - t.lane) * t.dir, out);
  }
  roadAt(ROAD[t.road], t.s + u * t.dir, t.lat, out);
  if (t.dir < 0) out.h += PI;
  return out;
}
/** Heading and position from two points under the car, so long bodies follow their arcs */
function settle(t) {
  const c = t.cs;
  routeAt(t, t.len * 0.3, T);
  routeAt(t, -t.len * 0.3, U);
  c.x = (T.x + U.x) / 2;
  c.z = (T.z + U.z) / 2;
  c.h = Math.atan2(T.x - U.x, U.z - T.z);
}

/** First thing on the car's way within `look` metres of its front bumper. slow: only things barely moving, from u0.
 *  Returns the gap, and leaves the thing's speed along our way in hit.v and whether it is the player in hit.me */
let hostile = []; // camp.hostiles, see pursuit.js
const near = [],
  hit = { v: 0, me: false, car: null };
function obstacle(t, traffic, u0, look, slow) {
  const hw = t.wid / 2,
    c = t.cs;
  let n = 0;
  for (const o of traffic)
    if (o !== t && o.on && o.cs && abs(o.cs.x - c.x) < look + u0 + 16 && abs(o.cs.z - c.z) < look + u0 + 16) {
      if ((slow && abs(o.v) > 2) || (o.parked && !slow)) continue; // round one that stands at the kerb: see `aside`
      near[n++] = o;
    }
  for (const o of hostile)
    if (o.on && abs(o.cs.x - c.x) < look + u0 + 16 && abs(o.cs.z - c.z) < look + u0 + 16 && !(slow && abs(o.v) > 2)) near[n++] = o;
  const mine = !me.ghost && abs(me.x - c.x) < look + u0 + 16 && abs(me.z - c.z) < look + u0 + 16 && !(slow && hypot(me.vx, me.vz) > 2);
  if (!n && !mine) return 1e9;
  for (let u = u0; u <= u0 + look; u += 1.5) {
    routeAt(t, u, A);
    for (let i = mine ? -1 : 0; i < n; i++) {
      const o = i < 0 ? null : near[i],
        k = o ? o.cs : me,
        ol = (o ? o.len : me.len) / 2,
        ow = (o ? o.wid : me.wid) / 2,
        h = o ? k.h + o.yaw : k.h,
        dx = A.x - k.x,
        dz = A.z - k.z;
      if (abs(dx) > ol + 3 || abs(dz) > ol + 3) continue;
      const s = sin(h),
        q = cos(h),
        cd = abs(cos(A.h - h)),
        sd = abs(sin(A.h - h));
      if (abs(dx * s - dz * q) < ol + sd * hw && abs(dx * q + dz * s) < ow + cd * hw + 0.15) {
        const fx = sin(A.h),
          fz = -cos(A.h);
        hit.v = o ? o.v * o.dir * (sin(k.h) * fx - cos(k.h) * fz) : me.vx * fx + me.vz * fz;
        hit.me = !o;
        hit.car = o;
        return u - u0;
      }
    }
  }
  return 1e9;
}

// ---------------------------------------------------------------- the crossing ahead
/** Choose the way through the next crossing */
function plan(t, camp) {
  const c = t.cs,
    R = ROAD[t.road];
  let next = null,
    d = 1e9;
  for (const x of R.cross) {
    const q = (x.s - t.s) * t.dir;
    if (x.j.n !== c.passed && q > -CLEAR - t.len / 2 && q < d) {
      next = x;
      d = q;
    }
  }
  if (!next || d > 90) {
    c.next = -1;
    c.m.turn = 0;
    return;
  }
  if (next.j.n === c.next) return;
  const h = roadAt(R, next.s, 0, B).h + (t.dir < 0 ? PI : 0),
    C = ROAD[next.road],
    tc = C.cross.find(x => x.j === next.j),
    ch = roadAt(C, tc.s, 0, B).h,
    d2 = turn => sgn(cos(h + turn * Q - ch)),
    // streets closed for an event: the two tunnels' arms in a race of your own way (js/openrace.js)
    free = (road, x, d) => (d > 0 ? x.on : x.back) && (!streets.open || armOpen(road, x, d)) && !(TOWN(t) && outward(ROAD[road], x.s, d)),
    arm = turn => free(next.road, tc, d2(turn)),
    on = free(t.road, next, t.dir),
    o = abs(t.lane),
    kerb = o > 3;
  let turn = 0;
  if (!on) turn = arm(-1) && arm(1) ? (kerb ? -1 : 1) : arm(-1) ? -1 : 1;
  else if (kerb && arm(-1) && d > 18 && Math.random() < (next.road === me.road ? 0.45 : 0.2)) turn = -1;
  c.next = next.j.n;
  c.cs = next.s;
  c.to = C;
  c.tc = tc;
  c.d2 = turn ? d2(turn) : t.dir;
  movement(c.m, Math.atan2(sin(h), cos(h)), turn, o, o);
}
/** May the car have the box: nothing crossing its way is in there, and there is room to get out again */
function free(t, traffic) {
  const c = t.cs;
  let queue = 0;
  for (const o of traffic) {
    const k = o.cs;
    if (o === t || !o.on || !k || !k.lock || k.next !== c.next) continue;
    if (conflicts(c.pub, k.pub)) return false;
    if (k.to === c.to && k.m.o2 === c.m.o2 && k.d2 === c.d2 && k.m.turn === c.m.turn) queue += o.len + 2;
  }
  const d = (c.cs - t.s) * t.dir, // metres to the centre
    exit = c.m.turn ? d - c.m.start + c.m.len + (CLEAR - c.m.end) : d + CLEAR;
  return obstacle(t, traffic, exit, t.len + 3 + queue, true) > 1e8;
}
const held = (j, road) => {
  const o = j.roads[j.roads[0].road === road ? 1 : 0];
  return crossing(o.road, o.s);
};
/** The speed the signal and the box allow, taking or giving up the box on the way */
function junction(t, traffic, camp) {
  const c = t.cs;
  if (c.next < 0) return 1e9;
  const j = JUNCTIONS[c.next],
    d = (c.cs - t.s) * t.dir,
    gap = d - LINE - t.len / 2, // front bumper to the line
    sp = max(0, t.v * t.dir),
    light = j.lights ? signal(j, ROAD[t.road].axis, camp.E.S.t) : 'go',
    canStop = (sp * sp) / (2 * HARD) <= gap + 0.05;
  if (c.arc) return 1e9;
  if (c.lock && gap > 0 && light !== 'go' && canStop) c.lock = false;
  if (!c.lock) {
    if (gap > (sp * sp) / (2 * BRAKE) + 7) return 1e9;
    if (gap < -2.5)
      c.lock = true; // shoved past the line: it is in the box whether it likes it or not
    else if (gap > 0 && canStop && held(j, t.road))
      return gap < 0.25 ? 0 : sqrt(2 * BRAKE * (gap - 0.2)); // a siren on the other road goes first
    else if ((light === 'go' || (light === 'amber' && !canStop) || (gap > 0 && !canStop && sp > 3)) && free(t, traffic)) c.lock = true;
    else return gap < 0.25 ? 0 : sqrt(2 * BRAKE * (gap - 0.2));
  }
  return 1e9;
}

// ---------------------------------------------------------------- spawning
function start(t, road, s, dir, lane, v) {
  const c = (t.cs ||= state());
  t.road = road;
  t.s = s;
  t.dir = dir;
  t.lane = lane;
  t.v = v * dir;
  c.road = road;
  c.s = s;
  c.arc = false;
  c.next = -1;
  c.passed = -1;
  c.lock = false;
  c.m.turn = 0;
  c.still = 0;
  c.mine = false;
  c.close = 9;
  c.dist = 1e9;
  c.unseen = 0;
  c.len = t.len;
  c.wid = t.wid;
  c.pub = c.pub || { m: c.m, len: 0, wid: 0 };
  c.pub.len = t.len;
  c.pub.wid = t.wid;
}
const nextCross = (R, s, dir) => {
  let d = 1e9;
  for (const c of R.cross) {
    const q = (c.s - s) * dir;
    if (q > -30 && q < d) d = q;
  }
  return d;
};
/** A scooter: only downtown, and never out through a tunnel */
const TOWN = t => t.ty?.name === 'Scooter',
  outward = (R, s, d) => !!R.gated && !R.cross.some(c => (c.s - s) * d > 1);
const ahead = [null, null],
  outside = { road: DOOR.road, s: DOOR.s, psi: 0 }; // the player is in the parking garage: cars come by on the street outside
/** Put t somewhere on the player's road or one that crosses it, out of view. False when the place it tried would not do */
export function spawn(t, camp, traffic) {
  const slip = ROAD[camp.E.S.road].ramp,
    inside = !slip && !ROAD[camp.E.S.road].cross.length,
    b = inside ? outside : camp.body,
    mine = ROAD[slip ? slip.street : inside ? outside.road : camp.E.S.road],
    bs = slip ? slip.cross : b.s, // from a slip road: where it meets the street
    face = slip ? -1 : cos(b.psi) < 0 ? -1 : 1;
  // his own road, or one that crosses it at the next two crossings
  let n = 0;
  for (let i = 0; i < mine.cross.length; i++) {
    const c = mine.cross[face > 0 ? i : mine.cross.length - 1 - i];
    if ((c.s - bs) * face > -10 && n < 2) ahead[n++] = c;
  }
  let R = mine,
    s;
  const pickRoad = Math.random();
  if (n && pickRoad < 0.55) {
    const c = ahead[(Math.random() * n) | 0];
    R = ROAD[c.road];
    s = R.cross.find(x => x.j === c.j).s + (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 260);
  } else if (pickRoad < 0.9) s = bs + face * (Math.random() < 0.75 ? 100 + Math.random() * 420 : -100 - Math.random() * 120);
  else {
    R = STRAIGHT[(Math.random() * STRAIGHT.length) | 0];
    s = Math.random() * R.len;
  }
  if (s < 16 || s > R.len - 16) return false;
  for (const c of R.cross) if (abs(c.s - s) < LINE + 12) return false;
  if (streets.open && !streets.open.has(`${R.id}:${R.cross.findLastIndex(c => c.s <= s)}`)) return false;
  const dir = Math.random() < 0.5 ? -1 : 1,
    lane = (Math.random() < 0.5 || TOWN(t) ? -5.4 : -2.1) * dir,
    at = roadAt(R, s, lane, B),
    d = hypot(at.x - me.x, at.z - me.z);
  if (d < 45 || d > 430 || seen(at.x, at.z, R, s) || (TOWN(t) && (outward(R, s, 1) || outward(R, s, -1)))) return false;
  if (camp.hideouts?.lying.some(k => k.T.road === R.id && abs(k.T.s - s) < 50)) return false;
  for (const o of traffic)
    if (o !== t && o.on && o.cs) {
      if (hypot(o.cs.x - at.x, o.cs.z - at.z) < (o.len + t.len) / 2 + 9) return false;
      if (o.road === R.id && abs(o.lat - lane) < 2 && abs(o.s - s) < 30) return false;
      if (o.road === R.id && o.dir === dir && abs(o.s - s) < 40 && share(camp) != null) return false; // a house night: never two abreast, one lane is free
    }
  const own = (t.ty.kmh[0] + Math.random() * (t.ty.kmh[1] - t.ty.kmh[0])) / 3.6,
    room = nextCross(R, s, dir) - LINE - t.len / 2;
  Object.assign(t, hull(t), {
    on: true,
    lat: lane,
    own,
    vl: 0,
    brake: 0,
    mass: t.ty.mass || (t.len > 8 ? 9500 : t.len > 6 ? 5200 : t.len < 3.6 ? 850 : 1350),
    yaw: 0,
    stun: 0,
    spin: 0,
    mad: 0,
    side: 0,
  });
  start(t, R.id, s, dir, lane, min(own, sqrt(2 * 3 * max(0, room))));
  settle(t);
  t.o.group.visible = true;
  return true;
}

// ---------------------------------------------------------------- the player
/** b, me: the car it may touch and that car in the world; without them, the player's. Returns how hard, in m/s */
export function contact(t, camp, dt, b = camp.body, me = player) {
  const c = t.cs,
    dx = c.x - me.x,
    dz = c.z - me.z;
  if (abs(dx) > 14 || abs(dz) > 14) return 0;
  const sp = t.v * t.dir,
    side = c.arc ? c.vo : t.vl * t.dir, // towards the driver's right
    hx = sin(c.h),
    hz = -cos(c.h),
    vx = hx * sp - hz * side,
    vz = hz * sp + hx * side;
  box.s = b.s + dx * me.fx + dz * me.fz;
  box.lat = b.lat + dx * me.rx + dz * me.rz;
  box.v = vx * me.fx + vz * me.fz;
  box.vl = vx * me.rx + vz * me.rz;
  box.psi = c.h + t.yaw + Math.atan2(side, max(6, abs(t.v))) - me.roadH; // as it is drawn
  box.len = t.body;
  box.wid = t.wid;
  box.off = t.off;
  box.r = 0;
  box.mass = t.mass;
  const s0 = box.s,
    l0 = box.lat,
    v0 = box.v,
    w0 = box.vl,
    mine = me === player,
    hard = mine ? camp.bump(box, dt) : collide(b, box, dt)?.v || 0;
  if (box.s === s0 && box.lat === l0 && box.v === v0 && box.vl === w0) return 0;
  const px = (box.s - s0) * me.fx + (box.lat - l0) * me.rx,
    pz = (box.s - s0) * me.fz + (box.lat - l0) * me.rz,
    ux = box.v * me.fx + box.vl * me.rx,
    uz = box.v * me.fz + box.vl * me.rz,
    da = px * hx + pz * hz,
    dr = -px * hz + pz * hx;
  t.v = (ux * hx + uz * hz) * t.dir;
  const nv = -ux * hz + uz * hx;
  if (c.arc) {
    c.w += da;
    c.off += dr;
    c.vo = nv;
  } else {
    t.s += da * t.dir;
    t.lat += dr * t.dir;
    t.vl = nv * t.dir;
  }
  if (mine) t.struck = 3; // seconds since the player touched it, counting down
  if (hard > 2.5) {
    t.stun = 2.2 + Math.random() * 2;
    t.spin = box.r;
    c.close = -1;
  }
  keep(t);
  settle(t);
  if (mine) watch(camp); // we have been moved too
  return hard;
}
/** Never beyond the kerb */
function keep(t) {
  const c = t.cs;
  if (c.arc) c.off = clamp(c.off, -0.6, 0.9);
  else {
    const reach = (abs(cos(t.yaw)) * t.wid) / 2 + (abs(sin(t.yaw)) * t.body) / 2,
      lim = max(0, min(HALF - t.wid / 2, WALL - reach));
    t.lat = clamp(t.lat, -lim, lim);
  }
}
/** Near misses: judged at the closest point, so cars on crossing roads count too */
function pass(t, camp) {
  const c = t.cs,
    b = camp.body,
    { P } = camp.E,
    dx = c.x - me.x,
    dz = c.z - me.z,
    d = hypot(dx, dz);
  if (d > 16) c.close = 9;
  else {
    const gap = boxGap(me.x, me.z, me.h, me.len / 2, me.wid / 2, c.x, c.z, c.h + t.yaw, t.body / 2, t.wid / 2);
    if (d < c.dist) {
      if (c.close >= 0) c.close = min(c.close, gap);
    } else if (c.close >= 0 && c.close < 3) {
      const sp = t.v * t.dir,
        hx = sin(c.h),
        hz = -cos(c.h),
        dv = hypot(me.vx - hx * sp, me.vz - hz * sp),
        headOn = me.vx * hx + me.vz * hz < -0.7 * hypot(me.vx, me.vz) && sp > 1;
      if (dv > 4) P.whoosh?.(clamp((dx * cos(me.h) + dz * sin(me.h)) * 0.3, -0.9, 0.9), clamp(dv / 55, 0.3, 1));
      const near = c.close < NEAR && dv > 12 && b.speed > 14;
      if (near)
        camp.feat(headOn ? 'Near miss, head-on' : 'Near miss', Math.round((headOn ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 'near');
      // cars on a crossing road, or coming the other way, are no part of a weave
      camp.moves?.pass(dx * cos(me.h) + dz * sin(me.h) < 0 ? -1 : 1, c.close, headOn || t.road !== camp.road, near);
      c.close = -1; // once per meeting
    }
  }
  c.dist = d;
}

// ---------------------------------------------------------------- one car, one step
const look = { dt: 0, speed: 0, brake: 0, t: 0, rain: 0, indicator: 0 };
const AHEAD = 42; // metres before a turn that a car starts to signal, or three seconds if that is further
/** What its indicators show: -1 left, 1 right, 2 hazard lights after a hard hit, 0 nothing. Looks only: nothing here moves a car */
export function indicatorOf(t) {
  const c = t.cs;
  if (t.stun > 0 && abs(t.v) < 1.5) return 2;
  if (t.parked || c.next < 0 || !c.m.turn) return 0;
  return c.arc || (c.cs - t.s) * t.dir - c.m.start < max(AHEAD, 3 * abs(t.v)) ? c.m.turn : 0;
}
function move(t, dt, camp, traffic) {
  const c = t.cs,
    dir = t.dir,
    sp = t.v * dir;
  if (!c.arc) plan(t, camp);
  let want = t.parked ? 0 : t.own;
  if (c.next >= 0) {
    want = min(want, junction(t, traffic, camp));
    if (c.m.turn) {
      const to = c.arc ? max(0, -c.w) : max(0, (c.cs - t.s) * dir - c.m.start),
        vt = sqrt(5 * c.m.r);
      if (!c.arc || c.w < c.m.len) want = min(want, sqrt(vt * vt + 2 * 3 * to));
    }
  }
  const front = t.len / 2,
    gap = obstacle(t, traffic, front, clamp((sp * sp) / 8 + 10, 10, 90), false);
  c.mine = false;
  if (gap < 1e8) {
    const v = max(0, hit.v),
      keepUp = gap < 1.2 ? 0 : sqrt(v * v + 2 * BRAKE * (gap - 1.8 > 0 ? gap - 1.8 : 0));
    if (keepUp < want) {
      want = keepUp;
      c.mine = hit.me;
    }
    // somebody coming at us, or cutting across: the horn
    if (hit.me && (hit.v < -6 || (abs(sin(me.h - c.h)) > 0.7 && hypot(me.vx, me.vz) > 8)) && !t.mad) {
      t.mad = 1;
      camp.E.P.horn?.();
    }
  }
  const fallen = !c.arc && !t.parked && camp.hideouts.slot(t); // something lies across a side of the street: one line past it (js/hideouts-world.js)
  if (fallen) want = min(want, fallen.want);
  const give = c.arc || t.parked ? null : giveWay(t.road, t.s, t.lane, dir); // a siren on this road (js/siren.js)
  if (give) want = min(want, t.own * give.slow);
  const dodge = gap < 1e8 && hit.me && hit.v < 4 && !c.arc ? -min(0.95, 1.85 - t.wid / 2) : 0; // edge towards the kerb, clear of the next lane
  if (t.stun > 0) {
    t.stun -= dt;
    want = 0;
    t.yaw += t.spin * dt;
    t.spin *= Math.exp(-dt * 2.4);
  } else t.yaw *= Math.exp(-dt * 2);
  t.brake = want < sp - 0.8 || want < 0.3 ? 1 : 0;
  let nv = sp + clamp(want - sp, -(t.stun > 0 ? 7 : 10) * dt, 3 * dt);
  if (gap < 1.2 && nv > max(0, hit.v)) nv = max(0, hit.v, nv - 14 * dt);
  t.v = nv * dir;
  c.still = abs(nv) < 0.3 ? c.still + dt : 0;

  // a police car standing at the kerb: over to the side a little, the inner lane too
  let aside = 0;
  if (!c.arc && !t.parked)
    for (const o of traffic)
      if (o.parked && o.on && o.road === t.road && o.lat * t.lane > 0) {
        const q = (o.s - t.s) * dir;
        if (q > -9 && q < 45) aside = abs(t.lane) > 4 ? 1.2 : 0.25;
      }
  if (give && !aside) aside = give.aside;
  if (fallen?.aside) aside = fallen.aside;
  // sideways: back into the lane, but only while rolling
  const k = 1 - Math.exp(-dt * (t.stun > 0 ? 2.5 : 5)),
    roll = t.stun > 0 ? 0 : min(1, max(abs(nv) / 4, fallen || give ? 0.5 : 0));
  if (c.arc) {
    c.vo += (clamp(-c.off * 1.6, -2.4, 2.4) * roll - c.vo) * k;
    c.off += c.vo * dt;
    c.w += nv * dt;
  } else {
    const aim = t.lane + dodge * dir - sgn(t.lane) * (aside || (TOWN(t) && abs(t.lane) > 4 ? -0.7 : 0)); // a scooter keeps to the kerb
    t.vl += (clamp((aim - t.lat) * 1.6, -2.4, 2.4) * roll - t.vl) * k;
    if (abs(t.vl) > 0.05 && beside(t, traffic, aside ? 0.15 : 0.9)) t.vl = 0; // round a standing car there is room for two abreast
    t.lat += t.vl * dt;
    t.s += nv * dir * dt;
    if (c.next >= 0 && c.m.turn) {
      const w = (t.s - c.cs) * dir + c.m.start;
      if (w >= 0) {
        c.arc = true;
        c.lock = true;
        c.w = w;
        c.off = (t.lat - t.lane) * dir;
        c.vo = t.vl * dir;
      }
    }
  }
  keep(t);
  if (c.arc) follow(t);
  else if (c.next >= 0 && (c.cs - t.s) * dir < -CLEAR - front) {
    c.passed = c.next;
    c.next = -1;
    c.lock = false;
  }
  settle(t);
}
/** Somebody is alongside on the side the car wants to move to */
function beside(t, traffic, room) {
  const side = sgn(t.vl);
  for (const o of traffic)
    if (o !== t && o.on && o.road === t.road) {
      const d = (o.lat - t.lat) * side;
      if (d > 0 && d < (t.wid + o.wid) / 2 + room && abs(o.s - t.s) < (t.len + o.len) / 2 + max(3, abs(o.v - t.v))) return true;
    }
  return false;
}
/** Keep s, lat, dir and road true while turning, and come out onto the new road */
function follow(t) {
  const c = t.cs,
    m = c.m,
    j = JUNCTIONS[c.next];
  if (c.w > m.len + t.len / 2) {
    const d2 = c.d2,
      sp = t.v * t.dir;
    t.lane = -m.o2 * d2;
    t.s = c.tc.s + d2 * (m.end + c.w - m.len);
    t.lat = t.lane + c.off * d2;
    t.vl = c.vo * d2;
    t.road = c.to.id;
    t.dir = d2;
    t.v = sp * d2;
    c.arc = false;
    c.cs = c.tc.s;
    movement(c.m, Math.atan2(sin(m.h + m.turn * Q), cos(m.h + m.turn * Q)), 0, m.o1, m.o2);
    return;
  }
  // past halfway the car belongs to the new road
  if (c.w > m.len / 2 && t.road !== c.to.id) {
    const sp = t.v * t.dir;
    t.road = c.to.id;
    t.dir = c.d2;
    t.v = sp * t.dir;
  }
  const R = ROAD[t.road],
    s0 = t.road === c.to.id ? c.tc.s : c.cs,
    a = roadAt(R, s0, 0, B).h;
  turnAt(m, j.x, j.z, c.w, c.off, A);
  t.s = s0 + (A.x - j.x) * sin(a) - (A.z - j.z) * cos(a);
  t.lat = (A.x - j.x) * cos(a) + (A.z - j.z) * sin(a);
  t.vl = 0;
}
function pose(t, dt, camp) {
  const c = t.cs,
    g = t.o.group,
    side = c.arc ? c.vo : t.vl * t.dir;
  stand(g, c.x, c.z, c.h + t.yaw + Math.atan2(side, max(6, abs(t.v))));
  look.dt = dt;
  look.speed = abs(t.v);
  look.brake = t.brake;
  look.t = camp.E.S.t;
  look.rain = camp.E.S.rain;
  look.indicator = indicatorOf(t);
  t.o.update(look);
}

/** Cars campaign.js carried over from the ring through a tunnel, or cars that have none of our state yet */
function adopt(t) {
  const R = ROAD[t.road];
  if (!R || R.di !== DOWN) return false;
  if (!t.body) Object.assign(t, hull(t));
  t.yaw ||= 0;
  t.stun ||= 0;
  t.spin ||= 0;
  t.vl ||= 0;
  t.own ||= abs(t.v) || 12;
  t.mass ||= 1350;
  t.lane ||= (abs(t.lat) > 3.75 ? -5.4 : -2.1) * t.dir;
  start(t, t.road, t.s, t.dir, t.lane, t.v * t.dir);
  settle(t);
  return true;
}

export function cityTraffic(camp, dt) {
  const { traffic, S } = camp.E,
    dens = camp.mode === 'show' ? 0 : camp.ev ? (camp.ev.traffic ?? 0.5) : (share(camp) ?? camp.nights?.dens ?? 0.8),
    most = Math.round(traffic.length * (camp.house?.busy(dens) ?? dens)),
    spawning = camp.mode !== 'show' && camp.mode !== 'grid';
  me.road = S.road;
  hostile = camp.hostiles || []; // tools/city.mjs has none
  watch(camp);
  let n = 0;
  for (const t of traffic) {
    if (!t.on) continue;
    if (!t.cs || t.cs.road !== t.road || t.cs.s !== t.s) {
      if (!adopt(t)) {
        camp.drop(t);
        continue;
      }
    }
    n++;
  }
  for (const t of traffic) {
    if (!t.on) {
      if (t.taken || !spawning || n >= most || Math.random() >= dt * 6) continue;
      camp.mix?.wear(t, S.road);
      if (!spawn(t, camp, traffic)) {
        camp.mix?.bare(t);
        continue;
      }
      n++;
    }
    const c = t.cs;
    if (t.struck > 0) t.struck -= dt;
    move(t, dt, camp, traffic);
    const R = ROAD[t.road];
    // the end of a tunnel, or far enough off that nobody will miss it
    let gone = R.gated && (t.s < 5 || t.s > R.len - 5);
    if (!gone) {
      const dx = c.x - me.x,
        dz = c.z - me.z,
        d = hypot(dx, dz);
      if (d < 140 || seen(c.x, c.z, R, t.s)) c.unseen = 0;
      else {
        c.unseen += dt;
        const away = sin(c.h) * dx - cos(c.h) * dz > 0,
          behind = dx * sin(me.h) - dz * cos(me.h) < -130;
        gone = d > 420 || (behind && (away || d > 220)) || (away && d > 230 && c.unseen > 3) || c.unseen > 25;
      }
    }
    if (gone) {
      camp.drop(t);
      n--;
      continue;
    }
    contact(t, camp, dt);
    pass(t, camp);
    pose(t, dt, camp);
    c.road = t.road;
    c.s = t.s;
  }
}

/** Drop the cars within r metres of the player (no r: all of them) */
export function clearCity(camp, r) {
  if (r !== undefined) watch(camp);
  for (const t of camp.E.traffic)
    if (t.on) {
      if (r !== undefined && ROAD[t.road]) {
        const p = t.cs && t.cs.road === t.road ? t.cs : roadAt(ROAD[t.road], t.s, t.lat, B);
        if (hypot(p.x - me.x, p.z - me.z) > r) continue;
      }
      camp.drop(t);
    }
}
