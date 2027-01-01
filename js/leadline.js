// Where a line to follow begins: at the nose of the car, whatever the car is doing, and from there into the way it should go.
// Pure maths (runs in Node, see tools/leadline.mjs), shared by the line on the road (js/guide.js) and the route on the maps (js/gps.js).
// `leadOn` walks from the nose, steering as a car would, never tighter than asked and never over the edge of the road, until it is on the way.
// `createTurn` decides when to turn round, to which side, and how far ahead the turn begins, and keeps to it.
// `createMapLine` does the same on a map, in its pixels. `createFollow` puts them together for the line on the road: it lays the way (js/racingline.js) and leads on to it, frame after frame.
import { ROAD, SWAP, town, armOpen, exits } from './net.js';
import { chart, lay, indexAt, edge, CAR } from './racingline.js';

export const NOSE = 2.2, // from the middle of a car to its front bumper
  ROUND = 5.6; // radius the nose takes in one sweep: a little more than full lock
const { sin, cos, atan, abs, min, max, floor, PI, sign, sqrt } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  ease = k => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)),
  wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI;

/** Room for a path of at most `size` points: place, heading, metres from the nose, and the place of the way beside it */
export const createPath = size => ({
  n: 0,
  x: new Float64Array(size),
  z: new Float64Array(size),
  h: new Float64Array(size),
  u: new Float64Array(size),
  m: new Float64Array(size),
  join: 0, // the point from which it lies on the way
});

// ---------------------------------------------------------------- the way, looked up between its places
// A way: {n, x, z, h, u, off, dl, dr}. h: heading, without jumps. u: metres along it. off: how far right of the middle of the road it lies,
// dl and dr: the edges, measured the same way (null: no edges).
const g = { slant: 0, x: 0, u: 0, z: 0, h: 0, k: 0, off: 0, lo: 0, hi: 0, gap: 1 };
function look(W, m) {
  const i = clamp(floor(m), 0, W.n - 2),
    f = m - i,
    c = clamp(f, 0, 1),
    a = max(0, i - 1),
    b = min(W.n - 1, i + 2);
  g.x = W.x[i] + (W.x[i + 1] - W.x[i]) * f;
  g.z = W.z[i] + (W.z[i + 1] - W.z[i]) * f;
  g.h = W.h[i] + (W.h[i + 1] - W.h[i]) * c;
  g.gap = max(0.2, W.u[i + 1] - W.u[i]);
  g.u = W.u[i] + f * g.gap;
  g.k = f < 0 || f > 1 ? 0 : (W.h[b] - W.h[a]) / max(0.5, W.u[b] - W.u[a]);
  if (W.dl) {
    g.off = W.off[i] + (W.off[i + 1] - W.off[i]) * c;
    g.slant = W.leg[i] === W.leg[i + 1] ? clamp((W.off[i + 1] - W.off[i]) / g.gap, -0.5, 0.5) : 0;
    g.lo = W.dl[i] + (W.dl[i + 1] - W.dl[i]) * c;
    g.hi = W.dr[i] + (W.dr[i + 1] - W.dr[i]) * c;
  }
}
/** The tightest bend of the way over the next dozen places */
function bend(W, m) {
  let k = 0;
  for (let i = max(0, floor(m)), e = min(W.n - 2, i + 12); i < e; i += 2)
    k = max(k, abs(W.h[i + 2] - W.h[i]) / max(0.5, W.u[i + 2] - W.u[i]));
  return k;
}
/** The place d metres on from place m, or back. Segment by segment: they are not all as long (a slip road begins some metres past where its street's leg ends) */
function move(W, m, d) {
  const way = sign(d);
  for (let left = abs(d); left > 1e-9;) {
    const i = clamp(way > 0 ? floor(m + 1e-9) : Math.ceil(m - 1e-9) - 1, 0, W.n - 2),
      gap = max(0.2, W.u[i + 1] - W.u[i]),
      end = way > 0 ? i + 1 : i,
      room = (end - m) * way * gap; // none left: past an end of the way, on along its last segment
    if (room <= 0 || left <= room) return m + (way * left) / gap;
    m = end;
    left -= room;
  }
  return m;
}
/** The place of the way right beside a point, near place m */
function beside(W, m, x, z) {
  for (let i = 0; i < 2; i++) {
    look(W, m);
    m = move(W, m, clamp((x - g.x) * sin(g.h) - (z - g.z) * cos(g.h), -2 * g.gap, 2 * g.gap));
  }
  look(W, m);
  return m;
}
/** The same without knowing where to look: the nearest of places a to b, rather one that runs the way the car faces where the way doubles back */
export function find(W, a, b, x, z, h) {
  let best = 1e18,
    m = clamp(Math.round(a), 0, W.n - 1);
  for (let i = max(0, Math.round(a)), e = min(W.n - 1, Math.round(b)); i <= e; i++) {
    const d = (W.x[i] - x) ** 2 + (W.z[i] - z) ** 2 + 30 * (1 - cos(W.h[i] - h));
    if (d < best) ((best = d), (m = i));
  }
  return m;
}

/** From the nose at (x, z) with heading h, beside place m of way W, into the way and along it. Fills P and returns it.
 *  o: {R, tightest radius where there is room; l, metres it takes to settle; len, how far to go; step; side, 1 to turn round to the right,
 *  -1 to the left, 0 the way is ahead; ahead, metres still to drive before the turn; rmin, tightest radius of all; swing, 0 when there are no edges} */
export function leadOn(W, m, x, z, h, o, P) {
  const { R, l, side, step, rmin } = o,
    size = P.x.length;
  m = beside(W, m, x, z);
  // the heading against the way, counted so that it runs to 0 by the chosen side
  let th = wrap(h - g.h);
  if (side > 0 && th > 1) th -= 2 * PI;
  if (side < 0 && th < -1) th += 2 * PI;
  const base = h - g.h - th;
  let e = (x - g.x) * cos(g.h) + (z - g.z) * sin(g.h),
    out = side !== 0 && o.ahead > 0,
    run = 0,
    u = 0,
    n = 0,
    q = 0; // how far the last step was put back from over the edge
  const y0 = g.off + e;
  for (; n < size && u < o.len; n++) {
    P.x[n] = x;
    P.z[n] = z;
    P.h[n] = h;
    P.u[n] = u;
    P.m[n] = m;
    if ((!out && abs(e) < 0.06 && abs(th) < 0.03) || (m >= W.n - 1 && !out && abs(th) < 1.6)) break;
    const c = cos(th),
      with_ = (g.k * c) / max(0.4, 1 - g.k * e), // bending along with the way
      near = bend(W, m),
      calm = min(l, 0.5 / max(0.01, near));
    let k, to; // how it bends besides, and the heading it wants
    if (out) {
      // on down the road, over to the side with the room for the turn
      let y = g.off;
      if (W.dl) y = side > 0 ? max(min(y0, g.hi), min(g.hi, g.lo + 2 * R + 0.3)) : min(max(y0, g.lo), max(g.lo, g.hi - 2 * R - 0.3));
      else y = y0;
      to = -PI * side + atan((g.off + e - y) / 8);
      k = (to - th) / 2;
    } else {
      to = -clamp(atan(e / (4 * calm)), -1, 1);
      k = (to - th) / calm;
    }
    let most = max(1 / R, 1.4 * near);
    if (W.dl && (out ? c < -0.2 : c > 0.2 && abs(th) < 1.6)) {
      // where the road narrows or a corner stands out: past it in time, whichever way he drives along it
      const go = sign(c),
        lean = go > 0 ? th : wrap(PI * sign(th) - th); // to the right of straight on
      let aim = go > 0 ? to : wrap(-PI * side - to),
        hard = 0; // how sharply he has to turn for it
      const here = max(0, e > 0 ? e - g.hi + g.off : g.lo - g.off - e) + 0.1; // over the edge already: no corner, see below
      for (let j = 1; j < 20; j++) {
        const i = floor(m) + j * go + (go > 0 ? 0 : 1);
        if (i < 0 || i >= W.n) break;
        const d = max(1.5, abs(W.u[i] - g.u));
        if (out && d > o.ahead - run) break; // he turns before that
        const over = e > 0 ? e - max(0, W.dr[i] - W.off[i] - 0.1) : e - min(0, W.dl[i] - W.off[i] + 0.1);
        if (over * e <= 0) continue;
        const by = -atan(over / (0.8 * d)),
          s = -sign(e);
        if (by * s > aim * s) aim = by;
        if (by * s > lean * s) hard = max(hard, ((2 * abs(by - lean)) / d) * ease((abs(over) - here - 0.1) / 0.6));
      }
      const want = go > 0 ? aim : -PI * side - aim;
      if (abs(want - to) > 1e-9) {
        to = want;
        k = (to - th) / min(calm, 2.5);
        if (hard > most) ((most = min(1 / rmin, hard)), (k = sign(to - th) * most));
      }
    }
    k = clamp(k + with_, -most, most) - with_;
    const tw = th + g.slant / max(1, 1 - g.k * e), // the heading against the edges (on the outside of a bend the way passes more slowly)
      sw = sin(tw),
      cw = cos(tw);
    if (W.dl && abs(sw) > 0.01) {
      // the edge it runs towards: as tight as it takes to be along it in time
      const y = g.off + e,
        i = clamp(floor(m + 8 * c), 0, W.n - 1), // and what comes of it a few metres on
        on = W.leg[i] === W.leg[clamp(floor(m), 0, W.n - 1)] ? 0 : W.off[i] - g.off, // another road has another middle
        room = max(0.22, sw > 0 ? min(g.hi, max(W.dr[i], W.off[i]) - on) - y : y - max(g.lo, min(W.dl[i], W.off[i]) - on)) - 0.1,
        dir = out ? -sign(cw * sw) : abs(th) < 1.2 ? -sign(sw) : sign(to - th) || 1, // driving on: back along the edge the short way
        past = sw > 0 ? y - g.hi : g.lo - y, // over it already: no further than he must
        need = min(1 / rmin, max((dir * sw > 0 ? 1 + cw : 1 - cw) / room, abs(sw) * clamp(3 * past - 0.3, 0, 2.2))),
        // no hurry while a wide curve would still do, and none beside a way that runs along the edge itself
        soon = ease(need * R * 1.6) * max(ease((abs(th) - 0.4) / 0.4), e * sw > 0 ? ease((abs(e) - 0.3) / 0.7) : 0),
        least = need - ((1 - soon) * 3) / R;
      if (k * dir < least) k = dir * least;
    }
    k += with_;
    // (finer where the turn is a tight fit: the hook must not depend on where the steps fall)
    let ds = min(W.dl && side && u < 40 && g.hi - g.lo < 2 * R ? 0.25 : q ? 0.94 * step : step, 0.24 / max(1e-6, abs(k)));
    if (out) ds = min(ds, max(0.01, (o.ahead - run) / max(0.2, -c)));
    x += sin(h + (k * ds) / 2) * ds;
    z -= cos(h + (k * ds) / 2) * ds;
    h += k * ds;
    u += ds;
    if (out && (run -= c * ds) >= o.ahead - 1e-6) out = false;
    m = beside(W, m, x, z);
    if (W.dl && u > 2) {
      // over the edge all the same (the road narrows, a corner): gently back along it
      const y = g.off + (x - g.x) * cos(g.h) + (z - g.z) * sin(g.h);
      const far = min(0.15 * ds, max(0, 0.98 - ds)); // no two points a metre apart
      q = clamp(g.lo - y, 0, far) - clamp(y - g.hi, 0, far);
      x += cos(g.h) * q;
      z += sin(g.h) * q;
    }
    th = h - g.h - base;
    e = (x - g.x) * cos(g.h) + (z - g.z) * sin(g.h);
  }
  P.join = n;
  // on along the way itself; what little is left of the distance to it goes within a few metres
  if (n < size && u < o.len) n++;
  for (let v = 0; n < size && u < o.len && m < W.n - 1; n++) {
    for (let left = step; left > 1e-9 && m < W.n - 1;) {
      look(W, m);
      const f = floor(m + 1e-9) + 1 - m,
        d = min(left, f * g.gap);
      m = min(W.n - 1, d < left ? floor(m + 1e-9) + 1 : m + d / g.gap);
      left -= d;
    }
    look(W, m);
    v += step;
    u += step;
    const q = e * max(0, 1 - v / (4 * step));
    P.x[n] = g.x + cos(g.h) * q;
    P.z[n] = g.z + sin(g.h) * q;
    P.h[n] = g.h + base;
    P.u[n] = u;
    P.m[n] = m;
  }
  P.n = n;
  return P;
}

// ---------------------------------------------------------------- turning round
const AGAINST = 2, // facing this far away from the way, in radians, you have to turn round
  DONE = 1.05; // and until this little is left the turn goes on
/** Crossways in the lane of an exit, right before the tip where it leaves, the nose past it already: nobody gets round that forwards.
 *  Is it so, and is there room to go round the other way, over the road? */
function blind(R, car, dir, rel) {
  const a = abs(rel);
  if (a < 1.2 || a > AGAINST) return false;
  const out = sign(rel) * dir, // the side the nose points to
    s = car.s + dir * NOSE * cos(rel),
    y = car.lat * out + NOSE * sin(a),
    room = edge(R, s, out) - CAR - y;
  if (room < ROUND * (1 + cos(a))) return false;
  for (let d = 1; d < ROUND; d++) if (edge(R, s + dir * d, out) - CAR < y) return true;
  return false;
}
/** How hard the road ahead pushes a car outwards, m/s2: positive in a bend to the right, seen from the car. go: the way it drives along s */
function push(R, car, go) {
  const v = abs(car.v);
  let most = 0;
  for (let d = 0; d < v * 1.6 + 4; d += 4) {
    const k = R.path.curve(clamp(car.s + go * d, 0, R.len)) * go;
    if (abs(k) > abs(most)) most = k;
  }
  return v * v * most;
}
/** Keeps one turn: on, side (1 right, -1 left as the car goes), ahead (metres from the nose to where it begins), left (radians still to turn).
 *  update() may be called more than once a frame: only the car's own movement counts. */
export function createTurn() {
  let road = null,
    way = 0,
    was = 0,
    loop = false; // the long way round, past facing the wrong way
  const T = { on: false, side: 0, ahead: 0, start: 0, left: 0, fed: false, update, off }; // fed: whoever draws the road has updated it this frame
  function off() {
    T.on = false;
    T.side = T.ahead = T.start = T.left = 0;
    road = null;
  }
  /** The car on its road, and dir, 1 or -1: the way it should go there; 0 when there is none */
  function update(car, dir) {
    const R = ROAD[car.road];
    if (!dir || !R) return (off(), T);
    if (road !== car.road || way !== dir) {
      // through a tunnel the turn stays where it is, seen from the car
      if (!(road && way === dir && exits(road, was > SWAP * 1.5 ? 1 : -1).includes(car.road))) T.on = false;
      road = car.road;
      way = dir;
      was = car.s;
    }
    const rel = wrap(car.psi - (dir < 0 ? PI : 0)),
      go = -dir, // the way the car drives, while it is the wrong one
      y = car.lat * go, // right of the middle, seen from the car
      right = edge(R, car.s, go) - y,
      left = edge(R, car.s, -go) + y,
      fresh = !T.on;
    if (fresh) loop = blind(R, car, dir, rel);
    if (loop && fresh) {
      T.on = true;
      T.side = sign(rel);
    } else if (fresh) {
      if (abs(rel) < AGAINST) return ((was = car.s), (T.side = 0), (T.ahead = T.start = 0), T);
      T.on = true;
      // over the oncoming lane, as you would, unless the room is on the other side or the car has begun to turn
      T.side = PI - abs(rel) > 0.35 ? -sign(rel) : left > right + 3 ? -1 : 1;
      // one way only (there is no oncoming lane), and fast in a bend, which carries the car to its outside: round towards the inside
      const out = R.far?.island && PI - abs(rel) < 0.35 ? push(R, car, go) : 0;
      if (abs(out) > 1) T.side = sign(out);
      // begun, but with the nose at the very edge there: the other way, while that is not much further
      const free = side => (side > 0 ? right : left) - CAR - NOSE * sin(PI - abs(rel)) * (side === T.side ? 1 : -1);
      if (PI - abs(rel) > 0.35 && PI - abs(rel) < 1 && free(T.side) < 0.9 && free(-T.side) > 2 * ROUND - 4) T.side = -T.side;
    } else if (abs(rel) < DONE) {
      T.on = false;
      T.side = T.ahead = T.start = 0;
      was = car.s;
      return T;
    }
    const rest = side => (side > 0 ? (rel < 0 ? -rel : 2 * PI - rel) : rel > 0 ? rel : 2 * PI + rel);
    if (!loop && rest(T.side) > PI + 0.9) T.side = -T.side; // he is plainly turning the other way
    T.left = rest(T.side);
    const v = abs(car.v),
      width = left + right - 2 * CAR,
      nose = car.s + go * NOSE;
    let end =
      go > 0
        ? R.gated && !R.path.dead && !R.far?.flip
          ? 1e9
          : (R.path.dead || R.id === 'garage' ? R.to + 6 : R.far?.flip ? R.to + 8 : R.len) - nose
        : R.far?.from != null
          ? nose - R.far.from
          : R.gated
            ? 1e9
            : nose;
    for (const c of R.cross) if ((c.s - nose) * go > 0 && !armOpen(R.id, c, go)) end = min(end, (c.s - nose) * go + 7.75);
    end = max(0, end - CAR - min(ROUND, width / 2));
    const moved = (car.s - was) * go;
    was = car.s;
    if (fresh) {
      // how wide it is at the narrowest from here to where the turn will be
      const there = (v * v) / 15 + v * 0.35 + 25;
      let [r, l] = [right, left];
      for (let d = 4; d < min(there, end); d += 4) {
        r = min(r, edge(R, nose + go * d, go) - y);
        l = min(l, edge(R, nose + go * d, -go) + y);
      }
      // room to swing out first, where the turn needs it (on a road narrower than a city street all of it is, and it takes longer to get right over)
      const want = 2 * ROUND + 0.3 - (T.side > 0 ? r : l) + CAR,
        swing = (r + l - 2 * CAR < 2 * ROUND + 2 ? 10 : 5.5) * sqrt(clamp(want, 0, max(0, (T.side > 0 ? l : r) - CAR)));
      T.start = (v * v) / 15 + v * 0.35 + 2 + swing;
      // a narrow road: at the next wider place, when there is one close by
      if (width < 2 * ROUND)
        for (let d = T.start, best = width + 1.5; d < T.start + 40; d += 2) {
          const s = nose + go * d,
            w = edge(R, s, 1) + edge(R, s, -1) - 2 * CAR;
          if (w > best && d < end) ((best = min(w, 2 * ROUND)), (T.start = d));
          if (best >= 2 * ROUND) break;
        }
    } else if (abs(moved) < 12) T.start -= moved;
    // driven past, or much too fast for it: it goes on ahead of the car
    const soon = max((v * v - 100) / 17, 0);
    T.start = max(T.start, soon);
    // not into the islands of a toll gate: before them, or when it is too late for that, once past them
    for (const [s0, s1] of R.far?.blocks || []) {
      const from = go > 0 ? s0 - nose : nose - s1,
        before = from - ROUND - CAR - 0.3,
        past = from + s1 - s0 + 8;
      if (past < 0 || T.start < before || T.start > past) continue;
      if (before >= soon) T.start = before;
      else if (fresh) T.start = past;
    }
    T.start = min(T.start, end, 130);
    // already turning: from here
    T.ahead = loop ? 0 : T.start * (1 - ease((PI - T.left - 0.2) / 0.6));
    return T;
  }
  return T;
}

// ---------------------------------------------------------------- the route on a map
const TIP = 7.5, // pixels from the middle of the car's arrow to its point
  HOOK = 5, // radius of a turn on the map, so that the way back lies beside the arrow
  SOFT = 230, // pixels in which the line comes from the arrow on to the route, with a place to turn round on the way
  BACK = 32;
/** On a map the car is an arrow and a street a line, both far bigger than they are: from the arrow's point on to the route.
 *  lead(): points: the route as [x, y] in metres of the plan; i0, i1: where on it to look for the car; (x, y, a): the car, a the way it points;
 *  m: metres in a pixel; tip: pixels from its middle to its point; turn: from createTurn, or null to tell by itself.
 *  Returns true and fills P in PIXELS (metres / m); from its end the route goes on at points[next]. arrow: the place just round the turn, or 0 */
export function createMapLine() {
  const n = SOFT + BACK + 1,
    W = {
      n: 0,
      x: new Float64Array(n),
      z: new Float64Array(n),
      h: new Float64Array(n),
      u: new Float64Array(n),
      off: new Float64Array(n),
      dl: null,
      dr: null,
    },
    P = createPath(340),
    o = { R: HOOK, l: 2.6, side: 0, ahead: 0, len: 320, step: 1, rmin: 1 },
    M = { P, next: 0, arrow: 0, turned: false, lead };
  function lead(points, i0, i1, x, y, a, m, tip = TIP, turn = null) {
    let best = 1e18,
      at = -1,
      f0 = 0;
    const fx = sin(a),
      fy = -cos(a);
    for (let i = max(0, i0), e = min(points.length - 1, i1); i < e; i++) {
      const p = points[i],
        q = points[i + 1],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        d2 = dx * dx + dy * dy;
      if (d2 < 1e-6) continue;
      const f = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / d2, 0, 1),
        // where the route passes twice, rather the piece that runs the way the car points
        d = (p[0] + dx * f - x) ** 2 + (p[1] + dy * f - y) ** 2 + 60 * m * m * (1 - (dx * fx + dy * fy) / sqrt(d2)) * (turn?.on ? 0 : 1);
      if (d < best) ((best = d), (at = i), (f0 = f));
    }
    M.turned = false;
    M.arrow = 0;
    if (at < 0) return false;
    // the route in pixels: some of it before the car, drawn on straight, then as it goes
    let i = at,
      [px, py] = points[i],
      [qx, qy] = points[i + 1],
      long = Math.hypot(qx - px, qy - py) / m,
      along = f0 * long,
      h = Math.atan2(qx - px, py - qy);
    const against = abs(wrap(a - h)),
      on = against > (turn?.on ? 0.9 : AGAINST),
      side = on ? turn?.side || 1 : 0;
    let k = 0,
      turned = false,
      fold = 0; // the place where the route itself turns round
    W.n = 0;
    for (; k < n; k++) {
      let d = k - BACK;
      if (d > 0) {
        // (round to the right, the way back beside the way there)
        if (fold && k - fold <= PI * HOOK) {
          const v = (k - fold) / HOOK;
          W.x[k] = W.x[fold] + (cos(h) * (1 - cos(v)) + sin(h) * sin(v)) * HOOK;
          W.z[k] = W.z[fold] + (sin(h) * (1 - cos(v)) - cos(h) * sin(v)) * HOOK;
          W.h[k] = h + v;
          W.u[k] = k;
          continue;
        }
        if (fold && !turned) ((h += PI), (turned = true));
        along += 1;
        while (along > long && i + 2 < points.length) {
          along -= long;
          i++;
          [px, py] = points[i];
          [qx, qy] = points[i + 1];
          long = Math.hypot(qx - px, qy - py) / m;
          if (!fold && !on && k < n - 70 && long > 1e-6 && cos(Math.atan2(qx - px, py - qy) - h) < -0.9) {
            fold = k;
            along = -1;
          }
        }
        if (fold === k) {
          W.x[k] = px / m;
          W.z[k] = py / m;
          W.h[k] = h;
          W.u[k] = k;
          continue;
        }
        if (along > long) break;
        d = 0;
        if (long > 1e-6) h += wrap(Math.atan2(qx - px, py - qy) - h);
      }
      const c = long > 1e-6 ? (along + d) / long : 0;
      W.x[k] = (px + (qx - px) * c) / m;
      W.z[k] = (py + (qy - py) * c) / m;
      W.h[k] = h;
      W.u[k] = k;
    }
    W.n = k;
    M.next = k < n ? points.length : i + 1;
    if (W.n < BACK + 2) return false;
    // corners a little round
    for (let j = BACK; j + 1 < W.n; j++) {
      const v = W.h[j + 1] - W.h[j];
      if (abs(v) > 0.2) ((W.h[j] += v / 2), j++);
    }
    // the way back beside the arrow, then on to the street
    const back = floor(fold + PI * HOOK) + 1,
      past = fold ? max(back, min(2 * fold - BACK + 20, n - 40)) : BACK + 10; // the place beside the car again, and a little
    if (on || (fold && W.n > back))
      for (let j = fold ? back : 0, a = W.h[j]; j < W.n; j++) {
        a += (W.h[j] - a) * 0.12; // round corners without a jump
        const w = -(side || 1) * 2 * HOOK * (1 - ease((j - past) / 34));
        W.x[j] += cos(a) * w;
        W.z[j] += sin(a) * w;
      }
    o.side = side;
    o.ahead = on ? clamp((turn?.on ? turn.ahead : 0) / m, abs(wrap(a - h - PI)) < 0.6 ? 3 : 0, 34) : 0;
    const nx = x / m + fx * tip,
      ny = y / m + fy * tip;
    leadOn(W, BACK + (on ? -tip : tip), nx, ny, a, o, P);
    M.turned = on || !!fold;
    // the arrowhead: where the line first runs as the way does beside it, which may bend right there
    const from = on ? BACK - 2 : back;
    if (M.turned)
      for (let j = 1; j < P.n && !M.arrow; j++)
        if (P.m[j] > from && abs(wrap(P.h[j] - W.h[min(W.n - 1, floor(P.m[j]))])) < 0.25) M.arrow = j;
    return P.n > 1;
  }
  return M;
}

// ---------------------------------------------------------------- the line on the road
const AHEAD = 900, // places laid at a time
  LEFT = 560, // when fewer are left, more is laid
  KEEP = 330, // metres in front of the car that stay exactly as they were then
  BEHIND = 150, // and so many places behind it, for turning round
  LEAD = 170; // metres the way is drawn out before its start, for the same
const NONE = { on: false, side: 0, ahead: 0 };
/** Is the way still the one chart C was made from, only begun later (or, driving away from it, earlier)? Returns how far in, in metres, or null */
function same(C, legs) {
  const k = C.length - legs.length;
  if (k < 0) return null;
  for (let i = 0; i < legs.length; i++) {
    const p = C[k + i],
      q = legs[i],
      dir = sign(q.b - q.a) || p.dir;
    if (p.road !== q.road || p.dir !== dir || (abs(p.b - q.b) > 0.5 && i + 1 < legs.length) || abs(p.b - q.b) > 45) return null;
    if (i && abs(p.a - q.a) > 0.5) return null;
  }
  const d = C[k].d + (legs[0].a - C[k].a) * C[k].dir;
  return d < C[k].d - 0.5 ? null : d;
}
/** turn: from createTurn(). size: points of the line; long: metres of it */
export function createFollow(turn, size = 460, long = 235) {
  const P = createPath(size),
    o = { R: ROUND, l: 3, side: 0, ahead: 0, len: long, step: 0.88, rmin: 0.45 },
    F = { C: null, L: null, P, m: 0, at: 0, leg: 0, off: 0, turn, charts: 0, lays: 0, moved: 0, update, clear };
  let key = null,
    from = 0; // metres of the chart before the way as it was last given
  function clear() {
    F.C = F.L = key = null;
  }
  /** way: {key, d: metres along it, legs()} or null to stay on the last one. car: {road, s, lat, psi, v}. Returns true when there is a line in P,
   *  on the flat plan of the chart. F.moved: how much the metres of the line now laid differ from those of the one before */
  function update(way, set, car) {
    F.moved = 0;
    if (way) {
      let C = F.C;
      const other = !C || C.race !== set.race || C.wide !== set.wide || C.forks !== set.forks;
      if (other || way.key !== key) {
        const legs = way.legs();
        let d = other ? null : same(C, legs);
        if (d == null) {
          // the way begins some metres before its start: a car that has to turn round drives on from there
          const all = legs.map(l => ({ road: l.road, a: l.a, b: l.b })),
            l = all[0],
            R = ROAD[l.road],
            dir = sign(l.b - l.a) || way.dir || 1,
            lo = R.gated && R.far?.from == null ? 5 : R.from,
            hi = R.gated && !R.path.dead && !R.far?.flip ? R.len - 5 : R.to;
          l.a = dir > 0 ? max(min(lo, l.a), l.a - LEAD) : min(max(hi, l.a), l.a + LEAD);
          if (l.b === l.a) l.b += dir;
          F.C = C = Object.assign(chart(all, set.forks), set);
          d = abs(legs[0].a - l.a);
          F.L = null;
          F.charts++;
        }
        from = d;
        key = way.key;
      }
      F.at = indexAt(C, from + way.d);
    }
    const { C } = F;
    if (!C || C.n < 9) return false;
    let { L } = F;
    const fresh = !L || F.at < L.i0 || F.at > L.i0 + L.n;
    if (fresh || (F.at + LEFT > L.i0 + L.n && L.i0 + L.n < C.n) || (F.at - 50 < L.i0 && L.i0 > 0)) {
      const old = fresh ? null : L,
        q = F.at - (old ? old.i0 : 0);
      F.L = L = lay(C, F.at - BEHIND, F.at + AHEAD, C, old, old ? old.d[min(old.n - 1, q)] + KEEP : 0);
      if (old) {
        const i = max(0, F.at - L.i0);
        F.moved = old.u[min(old.n - 1, i + L.i0 - old.i0)] - L.u[i];
        F.m += old.i0 - L.i0;
      }
      F.lays++;
    }
    // the plan of the way over the road the car is on
    let j = L.leg[clamp(F.at - L.i0, 0, L.n - 1)];
    if (C[j].road !== car.road) j = [j + 1, j - 1].find(q => C[q]?.road === car.road) ?? j;
    const l = C[j],
      here = ROAD[car.road],
      R = town(here.di) === town(l.R.di) ? here : null;
    if (!R) return false;
    F.leg = j;
    const c = R.path.at(car.s),
      a = c.a + car.psi,
      wx = c.x + cos(c.a) * car.lat + sin(a) * NOSE,
      wz = c.z + sin(c.a) * car.lat - cos(a) * NOSE,
      cs = cos(l.T.r),
      sn = sin(l.T.r),
      x = l.T.x + wx * cs - wz * sn,
      z = l.T.z + wx * sn + wz * cs,
      h = a + l.T.r,
      i = F.at - L.i0,
      lost = fresh || abs(F.m - i) > 45, // (or he drives away from the start of it: then he is still where he was)
      a0 = fresh ? i - 25 : lost ? min(i - 25, F.m - 5) : F.m - 5,
      a1 = fresh ? i + 25 : lost ? max(i + 25, F.m + 9) : F.m + 9;
    F.m = beside(L, find(L, a0, a1, x, z, h), x, z);
    const v = abs(car.v),
      t = l.road === car.road ? turn.update(car, l.dir) : NONE;
    look(L, F.m);
    // the way may turn round by itself a few metres on, or go round a corner: where it already runs as the car faces, nobody has to turn
    const against = abs(wrap(h - g.h)),
      round = t.on && (against > AGAINST || against > abs(wrap(t.left)) - 0.8);
    // rather a wide curve at speed, but not to turn round
    const slow = ease((against - 0.8) / 1.2);
    o.R = ROUND + v * 0.15 * (1 - slow);
    o.l = 2.6 + v * 0.13 * (1 - slow);
    o.side = round ? t.side : 0;
    o.ahead = round ? t.ahead : 0;
    leadOn(L, F.m, x, z, h, o, P);
    look(L, F.m);
    F.off = abs((x - g.x) * cos(g.h) + (z - g.z) * sin(g.h));
    F.far = Math.hypot(x - g.x, z - g.z);
    return true;
  }
  return F;
}
