// The line for the GPS upgrades: where to drive along a route, and how fast. Pure data (runs in Node, see tools/line.mjs).
// `lay` turns a stretch of a route into places a metre and a half apart. First a plain middle line on one flat plan (road centres,
// arcs at junctions, half circles where the route turns round), each place with the room there is to either side. Then how far
// to either side to drive, so that the whole bends as little as it can. The lane guide has little room and so stays in its lane; the
// racing line has the whole side of the road, or the whole road when nobody comes the other way.
import { edge as lane3, beside, HALF as SLIP } from './ramps.js';
import { clamp } from './kit.js';
import { ROAD, FORK, PASS, GARAGE, DOWN, WALL, RAMPS, streets, exits } from './net.js';
import { half, lane } from './passroad.js';

export const H = 1.5; // metres from one place to the next
const ARC = 12, // radius of the middle line at a junction
  MOUTH = 7, // the ramp of the parking garage begins this far from the middle of its street
  KERB = -5.4,
  LANE = -2.1,
  SIDE = 5.9, // as far from the middle of a road as the line goes
  OWN = -1.15, // and as near to it, with oncoming traffic
  BOX = 6.5, // inside a junction, this far from its middle, both sides may be used
  ROUND = 2 * Math.PI,
  G = 9.81,
  BRAKING = 0.78;
export const MARGIN = 0.87, // the driver the speeds are for: a little short of the limit
  EASY = 0.45, // yellow begins where this share of the brakes would already have to be on
  TOUCH = 0.05; // and holds while the car is no more than this share of its speed too fast, on a dry road
const WETTER = 2.5, // that share goes this many times as fast as the grip: with less lock in the wet, less can be put right
  LEAST = 0.4, // but never below this part of it
  SPIN = 1.15, // full throttle that asks this much of what the back tyres can push with spins them
  REAR = 0.55, // the share of the car's weight on them while it gathers speed
  TURNING = 0.25, // share of the brakes counted on where a bend takes all the grip
  STRAIGHT = 0.6; // below this share of the cornering grip a spinning wheel does no harm
export const BIN = 5; // metres that share one speed
export const CAR = 0.9; // half a car and a hand's breadth: a line keeps this far from the edge of the road
/** How far the road can be driven from its middle at s, on the left (side -1) or the right (1) as s grows */
export const edge = (R, s, side) => {
  if (R.half) {
    const w = R.half(s, side);
    return R.ramp && w > 20 ? SLIP : w; // the open side of a slip lane: the expressway is not its own road. A big crossing really is that wide
  }
  return R.di === DOWN ? 7.75 : side < 0 && R.ring && streets.ramps ? besideRing(R, s) : 8.17;
};
/** Which slip road a leg is beside at s: the one it leaves by, or the one it came by */
const slipAt = (l, s) => (l.came && beside(l.came, along(l.came, s)) ? l.came : l.slip);
/** A road's metres as a slip road counts them: one that joins the far side of a road counts them backwards (`fr`, js/daikoku.js) */
const along = (X, s) => (X.fr ? X.fr.s(s) : s);
/** A road that a slip road runs beside: the ring, or a road of the big map with one */
const ringy = R => R.ring || !!R.far?.slip?.X;
/** The left edge of a ring road, a lane further out beside a slip road until its tip */
function besideRing(R, s) {
  for (const X of RAMPS) if (X.ring === R.id && beside(X, s)) return (X.n - s) * X.f > 6 ? Math.max(8.17, lane3(X, s, -99)) : 8.17;
  return 8.17;
}
const wrap = a => a - Math.round(a / ROUND) * ROUND,
  ease = k => {
    k = clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  };

/** What a route looks like to `lay`: its legs with how each one ends, where it lies on the plan and which places are on it.
 *  legs: [{road, a, b}]. forks: may the car leave the loop at a tunnel fork? */
export function chart(legs, forks) {
  let d = 0, // metres of route before this leg
    n = 0, // places before it
    T = { r: 0, x: 0, z: 0 }; // how the road's own plan is turned and moved
  const out = [];
  legs.forEach((l, i) => {
    const q = legs[i + 1],
      p = out[i - 1],
      R = ROAD[l.road],
      dir = Math.sign(l.b - l.a) || 1,
      len = Math.abs(l.b - l.a);
    const arc = ARC - (R.di === GARAGE ? MOUTH : R.ramp ? WALL : 0); // of this leg, in a turn: a slip road begins at the edge of the junction, the others in its middle
    let end = null;
    if (q) {
      if (R.ramp && ROAD[q.road].ramp && q.road !== l.road) end = 'gate';
      else if (q.road !== l.road && (R.tip ?? ROAD[q.road].tip) != null)
        end = 'gate'; // a road that begins and ends in a covered bend
      else if (
        q.road !== l.road &&
        [R, ROAD[q.road]].some(r => r.ramp && [r.ramp.ring, r.ramp.street].some(x => x === l.road || x === q.road))
      )
        end = 'slip'; // on to a slip road or off it: the same world goes on
      else if (R.gated && (Math.abs(l.b - R.to) < 0.5 || Math.abs(l.b - R.from) < 0.5) && exits(l.road, dir).includes(q.road)) end = 'gate';
      else end = q.road === l.road ? 'back' : 'turn';
    }
    const o = { ...l, i, R, dir, len, d, end, T, n };
    // the kerb lane of a tunnel leads to the branch, the inner one stays on the main road
    if (end === 'slip') o.slip = R.ramp || ROAD[q.road].ramp;
    if (p?.end === 'slip') o.slip ||= p.slip;
    if (p?.end === 'slip' && o.slip !== p.slip) o.came = p.slip; // on by one slip road and off by the next
    if (end === 'gate' && !R.ramp && forks && exits(l.road, dir)[1]) o.fork = exits(l.road, dir)[1] === q.road ? 'branch' : 'main';
    o.cut = p?.end === 'turn' ? arc : 0;
    o.stop = len - (end === 'turn' ? arc : 0);
    o.straight = o.stop > o.cut ? Math.max(1, Math.round((o.stop - o.cut) / H)) : 0;
    o.bend = end === 'turn' ? Math.round((ARC * Math.PI) / 2 / H) : end === 'back' ? 10 : 0;
    n += o.straight + o.bend;
    d += len;
    if (end === 'gate') {
      // the next road carries on where this one stops
      const a = place(o, l.b),
        b = place({ ...o, R: ROAD[q.road], dir: Math.sign(q.b - q.a) || 1, T: { r: 0, x: 0, z: 0 } }, q.a),
        r = a.a - b.a,
        c = Math.cos(r),
        s = Math.sin(r);
      T = { r, x: a.x - (b.x * c - b.z * s), z: a.z - (b.x * s + b.z * c) };
      if (R.ramp || o.T.y) T.y = R.path.y(l.b) + (o.T.y || 0) - ROAD[q.road].path.y(q.a);
    }
    out.push(o);
  });
  out.len = d;
  out.n = n;
  return out;
}
/** The place of a chart that is d metres along the route */
export function indexAt(C, d) {
  const l = C.find(q => d < q.d + q.len) || C[C.length - 1],
    x = d - l.d;
  if (l.i && x < l.cut) return l.n; // still in the junction before it: its arc is drawn there
  return clamp(l.n + Math.round(((x - l.cut) / Math.max(1, l.stop - l.cut)) * l.straight), l.n, C.n - 1);
}
/** Middle of the road and heading of travel at s of a leg, on the plan of the route */
function place(l, s) {
  const p = l.R.path.at(s),
    c = Math.cos(l.T.r),
    q = Math.sin(l.T.r);
  return { x: p.x * c - p.z * q + l.T.x, z: p.x * q + p.z * c + l.T.z, a: p.a + l.T.r + (l.dir < 0 ? Math.PI : 0) };
}

/** Where a turn round begins and ends, metres left of the middle: at the kerb, which on a side road in the hills is nearer */
const kerb = (l, s) => Math.min(5, Math.min(edge(l.R, s, -1), edge(l.R, s, 1)) - CAR - 0.4);
/** The room at s of a leg, as metres to the right of the middle: [from, to, where a lane guide drives] */
function room(l, prev, s, x, o) {
  let lo = -SIDE,
    hi = o.wide ? SIDE : OWN,
    want = LANE;
  if (l.R.di === PASS) {
    lo = -Math.min(SIDE + 0.4, half(s, -l.dir) - 1.35);
    hi = o.wide ? Math.min(SIDE, half(s, l.dir) - 1.35) : -1.05;
    want = clamp(-lane(s), lo, hi);
  }
  if (l.R.di === GARAGE || l.R.far?.narrow) {
    lo = -Math.min(SIDE + (l.R.far ? 0 : 0.4), l.R.half(s, -l.dir) - 1.35);
    hi = o.wide ? Math.min(SIDE, l.R.half(s, l.dir) - 1.35) : -1.05;
    // (a narrow road's tunnels are as wide as the city's: the line stays in the inner lane there, where it leaves and joins the wider road)
    want = clamp(l.R.far ? Math.max(-l.R.lane(s), LANE) : -l.R.lane(s), lo, hi);
  }
  if (l.R.far?.island) {
    // one road with nobody coming the other way: its middle, and all its width for a racing line
    lo = -Math.min(SIDE, l.R.half(s, -l.dir) - 1.35);
    hi = Math.min(SIDE, l.R.half(s, l.dir) - 1.35);
    want = 0;
  }
  if (l.R.ramp) {
    lo = 1.35 - l.R.half(s, -l.dir);
    hi = Math.min(SLIP, l.R.half(s, l.dir)) - 1.35;
    // at the street: into the lane there
    const X = l.R.ramp,
      j = ease((40 - (X.exit ? X.len - l.R.u0 - s : l.R.u0 + s)) / 34);
    want = j;
    lo += (0.2 - lo) * j;
    hi += (1.8 - hi) * j;
  } else if (l.slip && ringy(l.R)) {
    // beside the expressway: over into the slip lane while it runs along, or out of it
    const X = slipAt(l, s),
      sx = along(X, s),
      e = lane3(X, sx, -99) + (X.shift || 0),
      c = SLIP - e;
    want += (c - want) * ease(((sx - X.at) * X.f + 75) / 60);
    lo = Math.min(lo, 1.35 - e);
    if ((X.n - sx) * X.f < 40) hi = Math.min(hi, c + 1.4);
  }
  // into the branch by the kerb lane and out of it again. x: metres of the leg
  const near = l.len - x;
  if (l.fork === 'branch') want += (KERB - want) * ease((190 - near) / 110);
  if (prev?.fork === 'branch') want += (KERB - want) * (1 - ease((x - 20) / 110));
  if ((l.fork === 'branch' && near < 60) || (prev?.fork === 'branch' && x < 12)) hi = Math.min(hi, KERB + 0.7);
  if ((l.fork === 'main' && near < 60) || (prev?.fork === 'main' && x < 12)) lo = Math.max(lo, 0.8 - FORK.lat);
  if (!o.race) {
    lo = Math.max(lo, want - 0.4);
    hi = Math.min(hi, want + 0.4);
  }
  return [lo, hi, want];
}

/** Lay the line over places i0 to i1 of a chart. o: {race, wide}. was: the line laid before, whose first `keep` metres of route stay as they are.
 *  Returns {i0, n, x, z, d, u, k, g, y, leg}: the place on the plan, metres of route, metres along the line, how sharply it bends, the slope, the height,
 *  and for js/leadline.js {h, off, dl, dr}: the heading, metres right of the middle, and as far as a car can go to the left and right of it. */
export function lay(C, i0, i1, o, was = null, keep = 0) {
  i0 = Math.max(0, i0);
  i1 = Math.min(C.n, i1);
  const n = i1 - i0,
    f = () => new Float64Array(n),
    L = { i0, n, x: f(), z: f(), d: f(), u: f(), k: f(), g: f(), y: f(), leg: new Uint16Array(n), off: f(), h: f(), dl: f(), dr: f() },
    cx = f(), // the middle line and which way is right of it
    cz = f(),
    nx = f(),
    nz = f(),
    lo = f(),
    hi = f(),
    want = f();
  for (const l of C) {
    const prev = C[l.i - 1],
      next = C[l.i + 1];
    if (l.n >= i1) break;
    if (l.n + l.straight + l.bend <= i0) continue;
    for (let j = Math.max(0, i0 - l.n); j < l.straight; j++) {
      const m = l.n + j - i0;
      if (m >= n) break;
      const x = l.cut + ((j + 0.5) / l.straight) * (l.stop - l.cut),
        s = l.a + l.dir * x,
        p = place(l, s),
        r = room(l, prev, s, x, o);
      cx[m] = p.x;
      cz[m] = p.z;
      nx[m] = Math.cos(p.a);
      nz[m] = Math.sin(p.a);
      [lo[m], hi[m], want[m]] = r;
      // about to turn round, or just turned: at the kerb
      const near = Math.min(l.end === 'back' ? l.stop - x : 99, prev?.end === 'back' ? x : 99);
      if (near < 40) {
        const k = kerb(l, s);
        if (near < 4) [lo[m], hi[m], want[m]] = [-k - 0.4, 0.4 - k, -k];
        else if (!o.race) [lo[m], want[m]] = [-k - 0.4, (want[m] + k) * ease((near - 4) / 36) - k];
      }
      L.d[m] = l.d + x;
      L.g[m] = l.R.path.slope(s) * l.dir;
      L.y[m] = l.R.path.y(s) + (l.T.y || 0);
      L.leg[m] = l.i;
      const X = l.slip && ringy(l.R) ? slipAt(l, s) : null;
      L.dl[m] = CAR - (X && beside(X, along(X, s)) ? lane3(X, along(X, s), -99) + (X.shift || 0) : edge(l.R, s, -l.dir));
      L.dr[m] = edge(l.R, s, l.dir) - CAR;
    }
    if (!l.bend) continue;
    const O = l.R.ramp ? place({ ...l, R: ROAD[l.R.ramp.street], dir: -1 }, l.R.ramp.cross) : place(l, l.b),
      A = [Math.sin(O.a), -Math.cos(O.a)], // the way in, and what is right of it
      Ar = [Math.cos(O.a), Math.sin(O.a)];
    let side = 1,
      B,
      Br;
    if (l.end === 'turn') {
      const q = place({ ...next, T: l.T }, next.a);
      side = wrap(q.a - O.a) > 0 ? 1 : -1;
      B = [Math.sin(q.a), -Math.cos(q.a)];
      Br = [Math.cos(q.a), Math.sin(q.a)];
      if (l.R.di === GARAGE) ((O.x += A[0] * MOUTH), (O.z += A[1] * MOUTH));
    }
    for (let j = 0; j < l.bend; j++) {
      const m = l.n + l.straight + j - i0;
      if (m < 0 || m >= n) continue;
      const t = (j + 0.5) / l.bend;
      L.leg[m] = l.i;
      if (l.end === 'back') {
        // a half circle to the right round the middle of the junction
        const a = O.a + t * Math.PI;
        cx[m] = O.x;
        cz[m] = O.z;
        nx[m] = Math.cos(a);
        nz[m] = Math.sin(a);
        const k = kerb(l, l.b);
        [lo[m], hi[m], want[m]] = [-k - 0.4, 0.4 - k, -k];
        L.d[m] = l.d + l.len + (t - 0.5) * 0.01;
        L.y[m] = l.R.path.y(l.b);
        L.dl[m] = -6.8;
        L.dr[m] = 9;
        continue;
      }
      const a = (t * Math.PI) / 2,
        h = O.a + side * a,
        // from the middle of the junction
        fx = ARC * (Math.sin(a) - 1),
        fr = side * ARC * (1 - Math.cos(a));
      cx[m] = O.x + A[0] * fx + Ar[0] * fr;
      cz[m] = O.z + A[1] * fx + Ar[1] * fr;
      nx[m] = Math.cos(h);
      nz[m] = Math.sin(h);
      L.d[m] = l.d + l.len + (2 * t - 1) * (t < 0.5 ? l.len - l.stop : next.cut);
      // the room: our side of either road, and the junction itself. Look to both sides for how far it goes on
      const to = o.wide ? SIDE : OWN,
        free = (y, a = -SIDE, b = to) => {
          const x = cx[m] + nx[m] * y - O.x,
            z = cz[m] + nz[m] * y - O.z,
            p = x * Ar[0] + z * Ar[1],
            q = x * Br[0] + z * Br[1];
          return (p >= a && p <= b) || (q >= a && q <= b) || (Math.abs(p) < BOX && Math.abs(q) < BOX);
        };
      let c = LANE;
      for (let e = 0; e < 6 && !free(c); e += 0.2) c = free(LANE - e) ? LANE - e : free(LANE + e) ? LANE + e : LANE;
      let p = c,
        q = c;
      while (p > -9 && free(p - 0.2)) p -= 0.2;
      while (q < 9 && free(q + 0.2)) q += 0.2;
      lo[m] = p;
      hi[m] = q;
      want[m] = c;
      const most = edge(l.R, l.b, 1) - CAR,
        mouth = l.R.far?.clear || next.R.far?.clear,
        far = mouth ? 20 : 9,
        // where a side road opens on to a road of the big map (js/turnoff.js), with round corners: as far as either road really goes
        fits = y => {
          if (!mouth) return free(y, -most, most);
          const x = cx[m] + nx[m] * y - O.x,
            z = cz[m] + nz[m] * y - O.z;
          for (const [r, s0, way, right, go] of [
            [l, l.b, A, Ar, -1],
            [next, next.a, B, Br, 1],
          ]) {
            const along = x * way[0] + z * way[1],
              across = x * right[0] + z * right[1];
            if (r.R.far?.clear && along * go < 0) continue; // it ends on the other one's middle
            if (Math.abs(across) < edge(r.R, s0 + r.dir * along, Math.sign(across) * r.dir) - CAR) return true;
          }
          return false;
        };
      while (p > -far && fits(p - 0.2)) p -= 0.2;
      while (q < far && fits(q + 0.2)) q += 0.2;
      L.dl[m] = p;
      L.dr[m] = q;
      L.y[m] = l.R.path.y(l.b);
    }
  }
  // what was already laid and can be seen stays where it is
  if (was)
    for (let m = 0; m < n; m++) {
      const w = m + i0 - was.i0;
      if (w >= 0 && w < was.n && L.d[m] < keep) lo[m] = hi[m] = want[m] = was.off[w];
    }
  const y = straighten(cx, cz, nx, nz, lo, hi, want, o.race ? 220 : 14);
  for (let m = 0; m < n; m++) {
    L.off[m] = y[m];
    L.x[m] = cx[m] + nx[m] * y[m];
    L.z[m] = cz[m] + nz[m] * y[m];
    if (m) L.u[m] = L.u[m - 1] + Math.hypot(L.x[m] - L.x[m - 1], L.z[m] - L.z[m - 1]);
  }
  for (let m = 0; m < n; m++) {
    const a = Math.max(0, m - 1),
      b = Math.min(n - 1, m + 1),
      h = Math.atan2(L.x[b] - L.x[a], L.z[a] - L.z[b]);
    L.h[m] = m ? L.h[m - 1] + wrap(h - L.h[m - 1]) : h;
  }
  for (let m = 2; m < n - 2; m++) {
    const a = Math.atan2(L.x[m] - L.x[m - 2], L.z[m - 2] - L.z[m]),
      b = Math.atan2(L.x[m + 2] - L.x[m], L.z[m] - L.z[m + 2]);
    L.k[m] = Math.abs(wrap(b - a)) / Math.max(0.5, (L.u[m + 2] - L.u[m - 2]) / 2);
    if (C[L.leg[m]].end === 'back' && L.off[m] < 0 && Math.abs(L.d[m] - C[L.leg[m]].d - C[L.leg[m]].len) < 3) L.k[m] = 0.45; // turning round is done at a jog
  }
  return L;
}

/** How far to the right of the middle to drive at each place, between lo and hi, so that the line bends least, and least of all where it
 *  bends most. reach: over how many metres it comes back to `want` where nothing else decides.
 *  A least squares problem with edges, solved from the inside: every step weighs the edges less, until the line lies right against them. */
function straighten(cx, cz, nx, nz, lo, hi, want, reach) {
  const n = cx.length,
    f = () => new Float64Array(n),
    y = Float64Array.from(want, (w, i) => clamp(w, lo[i] + 0.1 * (hi[i] - lo[i]), hi[i] - 0.1 * (hi[i] - lo[i])));
  if (n < 5) return y;
  const d0 = f(), // the problem as a matrix with five diagonals, and its right side
    d1 = f(),
    d2 = f(),
    r = f(),
    e0 = f(), // the same, taken apart
    e1 = f(),
    e2 = f(),
    v = f(),
    zl = f().fill(0.02), // how hard each edge pushes back
    zh = f().fill(0.02),
    pull = (H / reach) ** 4;
  let mu = 0.01;
  for (let pass = 0; pass < 26; pass++) {
    if (pass < 14) {
      d0.fill(pull);
      d1.fill(0);
      d2.fill(0);
      for (let i = 0; i < n; i++) r[i] = pull * want[i];
      for (let i = 1; i < n - 1; i++) {
        // the bend at i: how far the place lies out of the straight between its neighbours, measured square to the line as it is now
        const gx = cx[i + 1] + nx[i + 1] * y[i + 1] - cx[i - 1] - nx[i - 1] * y[i - 1],
          gz = cz[i + 1] + nz[i + 1] * y[i + 1] - cz[i - 1] - nz[i - 1] * y[i - 1],
          far = Math.hypot(gx, gz) || 1,
          mx = -gz / far,
          mz = gx / far,
          a = nx[i - 1] * mx + nz[i - 1] * mz,
          o = -2 * (nx[i] * mx + nz[i] * mz),
          b = nx[i + 1] * mx + nz[i + 1] * mz,
          c = (cx[i - 1] - 2 * cx[i] + cx[i + 1]) * mx + (cz[i - 1] - 2 * cz[i] + cz[i + 1]) * mz,
          // places are closer together on the inside of a bend: there the same step aside is a sharper bend
          gap = Math.max(0.5, far / 2),
          bend = (a * y[i - 1] + o * y[i] + b * y[i + 1] + c) / (gap * gap),
          w = clamp(H / gap, 0.6, 2) ** 3 * Math.sqrt(1 + (bend / 0.006) ** 2);
        d0[i - 1] += w * a * a;
        d0[i] += w * o * o;
        d0[i + 1] += w * b * b;
        d1[i - 1] += w * o * a;
        d1[i] += w * o * b;
        d2[i - 1] += w * a * b;
        r[i - 1] -= w * a * c;
        r[i] -= w * o * c;
        r[i + 1] -= w * b * c;
      }
    }
    for (let i = 0; i < n; i++) {
      const fixed = hi[i] - lo[i] < 1e-6,
        s = y[i] - lo[i],
        t = hi[i] - y[i],
        p1 = i > 0 ? e1[i - 1] : 0,
        p2 = i > 1 ? e2[i - 2] : 0,
        q1 = i > 0 ? e0[i - 1] : 0,
        q2 = i > 1 ? e0[i - 2] : 0;
      let g =
        r[i] -
        d0[i] * y[i] -
        (i > 0 ? d1[i - 1] * y[i - 1] : 0) -
        (i > 1 ? d2[i - 2] * y[i - 2] : 0) -
        (i < n - 1 ? d1[i] * y[i + 1] : 0) -
        (i < n - 2 ? d2[i] * y[i + 2] : 0);
      if (!fixed) g += mu / s - mu / t;
      e0[i] = d0[i] + (fixed ? 1e12 : zl[i] / s + zh[i] / t) - p1 * p1 * q1 - p2 * p2 * q2;
      e1[i] = (d1[i] - (i > 0 ? e2[i - 1] * p1 * q1 : 0)) / e0[i];
      e2[i] = d2[i] / e0[i];
      v[i] = g - p1 * (i > 0 ? v[i - 1] : 0) - p2 * (i > 1 ? v[i - 2] : 0);
    }
    for (let i = n - 1; i >= 0; i--) v[i] = v[i] / e0[i] - (i < n - 1 ? e1[i] * v[i + 1] : 0) - (i < n - 2 ? e2[i] * v[i + 2] : 0);
    // as far as it can go without touching an edge
    let go = 1,
      ease = 1;
    for (let i = 0; i < n; i++) {
      if (hi[i] - lo[i] < 1e-6) continue;
      const s = y[i] - lo[i],
        t = hi[i] - y[i],
        l = mu / s - zl[i] - (zl[i] / s) * v[i],
        h = mu / t - zh[i] + (zh[i] / t) * v[i];
      if (v[i] < 0) go = Math.min(go, (-0.95 * s) / v[i]);
      if (v[i] > 0) go = Math.min(go, (0.95 * t) / v[i]);
      if (l < 0) ease = Math.min(ease, (-0.95 * zl[i]) / l);
      if (h < 0) ease = Math.min(ease, (-0.95 * zh[i]) / h);
    }
    for (let i = 0; i < n; i++) {
      if (hi[i] - lo[i] < 1e-6) continue;
      const s = y[i] - lo[i],
        t = hi[i] - y[i];
      zl[i] += ease * (mu / s - zl[i] - (zl[i] / s) * v[i]);
      zh[i] += ease * (mu / t - zh[i] + (zh[i] / t) * v[i]);
      y[i] += go * v[i];
    }
    if (go > 0.5) mu = Math.max(1e-11, mu * (pass < 14 ? 0.3 : 0.1));
  }
  return y;
}

// How much of its tyres' grip a car can really turn with, by speed in steps of 10 m/s: measured with js/drive.js (tools/line.mjs grip).
// Fast, it answers to the wheel less and less.
const TURN = [0.8, 0.81, 0.88, 0.89, 0.84, 0.74, 0.57, 0.45, 0.4],
  turnAt = v => {
    const i = Math.min(TURN.length - 2, Math.floor(v / 10));
    return TURN[i] + (TURN[i + 1] - TURN[i]) * Math.min(1, v / 10 - i);
  };
/** What rain leaves of the grip, as in js/drive.js: bald tyres lose more */
const inRain = (spec, wet) => 1 - (0.2 + (spec.slick || 0)) * wet;
/** The most sideways push, m/s2, a car can take at speed v */
export const cornering = (spec, v, wet) => 1.05 * inRain(spec, wet) * spec.grip * turnAt(v) * (G + (spec.aero * v * v) / spec.mass);
/** The speeds of a laid line for a car: hard, as fast as it goes with the brakes used in full, and easy, where slowing would be gentle.
 *  One value every BIN metres of the line, and with them what else `advise` asks (js/guide.js hands it a copy of its own):
 *  bend, how sharply it turns there; brakes; touch, the share too fast that is only yellow; spins, would full throttle spin the back wheels. */
export function pace(L, spec, wet) {
  const U = L.u[L.n - 1] || 0,
    n = Math.ceil(U / BIN) + 1,
    bend = new Float32Array(n),
    hill = new Float32Array(n),
    hard = new Float32Array(n),
    easy = new Float32Array(n),
    top = spec.gears[spec.gears.length - 1],
    brakes = spec.brake * G * BRAKING * inRain(spec, wet),
    most = v => MARGIN * cornering(spec, v, wet);
  for (let i = 0; i < L.n; i++) {
    const a = Math.max(0, Math.floor((L.u[i] - 2) / BIN)),
      b = Math.min(n - 1, Math.floor((L.u[i] + 2) / BIN));
    for (let j = a; j <= b; j++) {
      bend[j] = Math.max(bend[j], L.k[i]);
      hill[j] = L.g[i];
    }
  }
  for (let j = 0; j < n; j++) {
    let lo = 3,
      hi = top;
    if (bend[j] * top * top <= most(top)) lo = top;
    else
      for (let i = 0; i < 12; i++) {
        const v = (lo + hi) / 2;
        if (bend[j] * v * v <= most(v)) lo = v;
        else hi = v;
      }
    hard[j] = easy[j] = lo;
  }
  // back from each bend: how fast it may still be before it. What the tyres turn with they cannot brake with, and red is the whole pedal,
  // which takes the weight off the back: hence less than the tyres alone would allow, or the tail comes round where a bend tightens
  for (const [v, share] of [
    [hard, 1],
    [easy, EASY],
  ])
    for (let j = n - 2; j >= 0; j--) {
      const q = v[j + 1],
        side = Math.min(1, (bend[j] * q * q) / most(q)),
        a = Math.max(0.5, brakes * share * Math.max(TURNING, (1 - side * side) ** 1.5) + G * hill[j]);
      v[j] = Math.min(v[j], Math.sqrt(q * q + 2 * a * BIN));
    }
  // a car driven by the back wheels: the push that spins them, m/s2 (1.16 as in js/drive.js)
  const push = spec.drive === 'rwd' ? SPIN * REAR * 1.16 * spec.grip * inRain(spec, wet) * G : Infinity,
    spins = (accel, v, k) => accel(v) + (spec.drag * v * v) / spec.mass + 0.16 > push && k * v * v > STRAIGHT * cornering(spec, v, wet);
  const touch = TOUCH * Math.max(LEAST, 1 - WETTER * (1 - inRain(spec, wet)));
  return { hard, easy, bend, brakes, spins, touch };
}

/** What to do over the next stretch, for a car at speed v: out[i] for bin `from` + i of the line. 0 full speed, 1 ease off, 2 brake.
 *  accel(v): how fast the car gains speed. */
export function advise(P, accel, v, from, out) {
  let start = -1,
    v0 = 0;
  const close = (i, now) => {
    // a touch of the brakes that takes off next to nothing is only easing off
    if (start >= 0 && v0 - now < P.touch * v0) for (let j = start; j < i; j++) out[j] = 1;
    start = -1;
  };
  out[0] = 0;
  v = Math.max(v, 3);
  for (let i = 0; i < out.length; i++) {
    const h = P.hard[Math.min(P.hard.length - 1, from + i)],
      e = P.easy[Math.min(P.easy.length - 1, from + i)],
      next = Math.sqrt(v * v + 2 * BIN * Math.max(0, accel(v)));
    if (next <= e && P.spins(accel, v, P.bend[Math.min(P.bend.length - 1, from + i)])) {
      // still turning, with more power than the rear tyres can put down: do not floor it yet
      close(i, v);
      out[i] = 1;
    } else if (next <= e) {
      close(i, v);
      out[i] = 0;
      v = next;
    } else if (next <= h) {
      // it could still go on, but the bend is near: hold the speed
      close(i, v);
      out[i] = 1;
      v = Math.min(next, Math.max(v, e));
    } else {
      const least = Math.sqrt(Math.max(9, v * v - 2 * BIN * P.brakes)),
        to = Math.min(v, Math.max(h, least)),
        hardness = (v * v - to * to) / (2 * BIN * P.brakes);
      // (slow, a few km/h are little work for the brakes, but in a hairpin more than the tyres have to spare)
      if (hardness > 0.25 || to < v * (1 - P.touch)) {
        if (start < 0) ((start = i), (v0 = v));
        out[i] = 2;
      } else {
        close(i, v);
        out[i] = 1;
      }
      v = to;
    }
  }
  close(out.length, 0);
  return out;
}
