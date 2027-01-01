// Slip roads between the expressways and the streets downtown, as pure data and maths: no DOM and no scene, so it also runs in Node.
// One slip road is two roads, because the expressway and the city are two worlds: `x-h` in the world of the expressway and `x-c` in the
// city. Both hold the whole covered bend in the middle, metre for metre the same, and the world changes half way round it, where neither
// end can be seen (js/onramps.js). u = metres along the whole slip road the way traffic goes: roads[0] holds u from 0, roads[1] ends it.
import { Path, clamp } from './kit.js';

export const HALF = 4.2, // half the width of a slip road
  EDGE = 8.15; // the expressway's own edge
const KERB = 7.75, // where a car's side meets the kerb downtown
  SIDE = -8.4, // the slip lane's middle beside the expressway
  WIDE = HALF - SIDE, // its outer edge
  FAN = 1 / 300, // how sharply the two part
  TAPER = 55, // the slip lane opens over this far
  LANE = 45, // and runs beside the others this far
  FORK = 74, // then the two part: long enough to be clear of each other
  JOIN = 26, // the mouth on the street narrows over this far
  ASIDE = -3.1, // it meets the street left of the middle, seen the way traffic goes
  { sin, cos, abs, min, max, hypot, PI } = Math,
  sg = x => (x < 0 ? -1 : 1);
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const rad = (deg, r) => [Math.round((abs(deg) * PI * r) / 180), sg(deg) / r];

/** exit: off the expressway, else on to it. at: s on the ring where the slip lane ends (exit) or begins. street, c: the street and s of its
 *  last crossing; the slip road carries that street on. high: the open part up there, cover: the covered bend, low: the open part in the
 *  city, all in the order of driving: [metres, bend] */
export const SITES = [
  {
    id: 'chuo-exit',
    exit: true,
    ring: 'shinjuku',
    at: 1745,
    street: 'chuo',
    name: 'Chuo-dori',
    jp: '中央通り',
    tint: '#ff5aa8',
    high: [rad(-14, 110), [44, 0]],
    cover: [[16, 0], rad(-196, 46), [16, 0]],
    low: [[64, 0]],
  },
  {
    id: 'hakusan-entry',
    exit: false,
    ring: 'shinjuku',
    at: 925,
    street: 'hakusan',
    name: 'Shinjuku',
    jp: '新宿',
    tint: '#ffb04a',
    high: [[36, 0], rad(-16, 110)],
    cover: [[16, 0], rad(-178, 52), [16, 0]],
    low: [[64, 0]],
  },
  {
    id: 'kuramae-exit',
    exit: true,
    ring: 'bay',
    at: 742,
    street: 'kuramae',
    name: 'Kuramaebashi-dori',
    jp: '蔵前橋通り',
    tint: '#4ad8e8',
    high: [rad(-20, 90), [40, 0]],
    cover: [[16, 0], rad(-206, 50), [16, 0]],
    low: [[64, 0]],
  },
  {
    id: 'showa-entry',
    exit: false,
    ring: 'bay',
    at: 455,
    street: 'showa',
    name: 'Tokyo Bay',
    jp: '東京湾',
    tint: '#8ae06a',
    high: [[30, 0], rad(-18, 90)],
    cover: [[16, 0], rad(-172, 48), [16, 0]],
    low: [[64, 0]],
  },
];

/** Metres along a path, and to the right of it, for a point in its world; looked for within r metres of s */
export function project(path, x, z, s, r = 40, out = {}) {
  const a = max(0, Math.floor(s - r)),
    b = min(path.len, Math.ceil(s + r));
  let best = a,
    d = 1e18;
  for (let i = a; i <= b; i += 4) {
    const p = path.pt[i],
      q = (p[0] - x) ** 2 + (p[1] - z) ** 2;
    if (q < d) ((d = q), (best = i));
  }
  let t = best;
  for (let k = 0; k < 4; k++) {
    const c = clamp(t, 0, path.len),
      i = c | 0,
      f = c - i,
      p = path.pt[i],
      q = path.pt[i + 1],
      h = p[2] + (q[2] - p[2]) * f,
      e = t - c,
      dx = x - p[0] - (q[0] - p[0]) * f - sin(h) * e,
      dz = z - p[1] - (q[1] - p[1]) * f + cos(h) * e,
      lat = dx * cos(h) + dz * sin(h),
      go = dx * sin(h) - dz * cos(h),
      bend = c === t ? q[2] - p[2] : 0;
    out.lat = lat;
    out.a = h;
    t += go / max(0.3, 1 - bend * lat);
  }
  out.s = t;
  return out;
}
/** segs laid so that the place `at` metres along them is where p {x, z, a} is */
function lay(segs, p, at) {
  const o = new Path(segs).at(at),
    r = p.a - o.a,
    c = cos(r),
    q = sin(r);
  return new Path(segs, { x: p.x - (o.x * c - o.z * q), z: p.z - (o.x * q + o.z * c), a: r });
}
/** Place on a path without its height */
const flat = (path, s, lat) => {
  const p = path.at(s);
  return { x: p.x + cos(p.a) * lat, z: p.z + sin(p.a) * lat, a: p.a };
};
const total = l => l.reduce((n, q) => n + q[0], 0);

/** Build one. pathOf(id): the path of a ring road or street, cross: s of the crossing on the street */
export function make(d, pathOf, cross) {
  const ring = pathOf(d.ring),
    street = pathOf(d.street),
    f = d.exit ? 1 : -1, // the way along the ring from where the two are one to where they part
    X = { ...d, f, cross };
  // the part beside the expressway bends as it does, a little more to the left
  const beside = [];
  for (let i = 0; i < FORK; i++) {
    const k = ring.curve(d.at + (d.exit ? i + 0.5 : i - FORK + 0.5)),
      on = d.exit ? i : FORK - i;
    beside.push([1, k / (1 - k * SIDE) - FAN * ease(0, 12, on)]);
  }
  const high = d.exit ? [...beside, ...d.high] : [...d.high, ...beside],
    H = total(high),
    V = total(d.cover),
    L = total(d.low),
    end = flat(ring, d.at, SIDE);
  X.ringPath = ring;
  X.streetPath = street;
  X.H = H;
  X.V = V;
  X.L = L;
  X.len = H + V + L;
  X.cover = d.exit ? [H, H + V] : [L, L + V]; // in u
  X.mid = (X.cover[0] + X.cover[1]) / 2;
  X.h = lay(d.exit ? [...high, ...d.cover] : [...d.cover, ...high], end, d.exit ? 0 : H + V);
  const gate = flat(street, cross + KERB, d.exit ? -ASIDE : ASIDE);
  if (d.exit) gate.a += PI;
  X.c = lay(d.exit ? [...d.cover, ...d.low] : [...d.low, ...d.cover], gate, d.exit ? V + L : 0);
  for (const p of [X.h, X.c]) p.open = true; // no tunnels of the ring's kind at the ends
  X.uh = d.exit ? 0 : L; // u where each of the two roads begins
  X.uc = d.exit ? H : 0;
  // where the two are clear of each other: 0.7 m of barrier between their edges
  const at = u => project(ring, ...(q => [q.x, q.z])(X.h.at(u - X.uh)), d.at + f * (d.exit ? u : X.len - u), 30);
  let u = d.exit ? 0 : X.len;
  while (at(u).lat + HALF > -EDGE - 0.7) u += f * 0.25;
  X.un = u; // the tip of the barrier in u
  X.n = at(u).s; // and on the ring
  // the expressway's left edge, metre by metre, from where the slip lane opens to well past the tip
  // (a site may ask for less of both where the road has no room for more: lane, taper)
  const taper = d.taper ?? TAPER;
  X.z0 = d.at - f * ((d.lane ?? LANE) + taper); // the far end of the opening
  X.zs = min(X.z0, X.n + f * 60);
  X.ze = max(X.z0, X.n + f * 60);
  X.edge = [];
  for (let s = Math.floor(X.zs); s <= X.ze + 1; s++) {
    const t = (s - X.z0) * f,
      open = EDGE + (WIDE - EDGE) * ease(0, taper, t);
    let e = open;
    const on = (s - d.at) * f;
    if (on > 0) {
      // the slip road's own left edge, seen from the ring
      const g = d.exit ? on : X.len - on,
        p = flat(X.h, g - X.uh, -HALF),
        q = project(ring, p.x, p.z, s, 40);
      e = max(open, -q.lat);
    }
    X.edge.push(e);
  }
  X.edge0 = Math.floor(X.zs);
  // the climb, as one line over the whole of it: level where it touches the others, steeper outside than in the bend
  const knots = [];
  const uh = d.exit ? X.un + 8 : X.un - 8,
    flatEnd = 14;
  if (d.exit)
    knots.push(
      [0, 0],
      [uh, 0],
      [uh + 24, -1],
      [H + 6, -1],
      [H + 34, -0.38],
      [H + V - 34, -0.38],
      [H + V - 4, -1],
      [X.len - flatEnd - 20, -1],
      [X.len - flatEnd, 0],
      [X.len + 9, 0],
    );
  else
    knots.push(
      [0, 0],
      [flatEnd, 0],
      [flatEnd + 20, 1],
      [L + 4, 1],
      [L + 34, 0.38],
      [L + V - 34, 0.38],
      [L + V - 6, 1],
      [uh - 24, 1],
      [uh, 0],
      [X.len + 9, 0],
    );
  const line = new Path([[X.len, 0]]).climb(knots),
    k = (d.deck ?? 12) / abs(line.hs[X.len]); // the deck stands 12 m over the street
  X.steep = k;
  for (const [p, u0, zero] of [
    [X.h, X.uh, d.exit ? 0 : X.len],
    [X.c, X.uc, d.exit ? X.len : 0],
  ]) {
    const n = p.len + 2,
      base = line.hs[zero];
    p.hs = new Float64Array(n);
    p.gs = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const j = min(u0 + i, X.len);
      p.hs[i] = (line.hs[j] - base) * k;
      p.gs[i] = u0 + i > X.len ? 0 : line.gs[j] * k;
    }
  }
  // looks and limits for the cameras
  for (const [p, u0] of [
    [X.h, X.uh],
    [X.c, X.uc],
  ]) {
    p.room = (s, side) => half(X, u0 + s, side) - 0.35;
    p.top = s => 4.6 + 60 * (1 - covered(X, u0 + s, 3));
  }
  return X;
}
/** How far the slip road reaches at u, on its left (side -1) or right (1). Beside the expressway its right side is open */
export function half(X, u, side) {
  const j = X.exit ? X.len - u : u; // metres from the street
  if (j < JOIN) {
    const k = 1 - ease(0, JOIN, j),
      kerb = KERB - side * ASIDE;
    return HALF + (kerb - HALF) * k;
  }
  if (side > 0 && (X.un - u) * X.f > 0) return HALF + 40;
  return HALF;
}
/** 1 under the cover, 0 in the open. soft: metres it takes at each mouth */
export const covered = (X, u, soft = 24) =>
  ease(X.cover[0] - soft * 0.3, X.cover[0] + soft * 0.7, u) * (1 - ease(X.cover[1] - soft * 0.7, X.cover[1] + soft * 0.3, u));
/** Is this s of the ring where its left edge is open? */
export const beside = (X, s) => s > X.zs - 3 && s < X.ze;
/** The ring's left edge at s, metres from its middle: beyond the tip its own again, for a car on the ring's side of it */
export function edge(X, s, lat = 0) {
  if ((s - X.n) * X.f > 0 && lat > -EDGE - 0.35) return EDGE;
  const i = clamp(s - X.edge0, 0, X.edge.length - 1.001),
    k = i | 0;
  return X.edge[k] + (X.edge[k + 1] - X.edge[k]) * (i - k);
}

/** All of them, and their roads for the network in js/net.js. find(id): a road there, FIRST: s of the outermost crossing */
export function build(find) {
  const list = SITES.map(d => off(d, find));
  return { list, roads: list.flatMap(X => [X.rh, X.rc]) };
}
/** One slip road off a street downtown, or on to one, with its two roads. The other end may lie out on the big map (js/asakusa.js `SITE`): `out` */
export function off(d, find) {
  const X = make(d, id => find(id).path, find(d.street).path.len - 8);
  {
    const mk = (end, di, path, u0) => {
      const R = {
        id: `${X.id}-${end}`,
        di,
        name: X.exit ? `${X.name} exit` : `${X.name} ramp`,
        jp: X.jp,
        path,
        ramp: X,
        u0,
        end,
        half: (s, side) => half(X, u0 + s, side),
        lane: () => 0,
      };
      return R;
    };
    X.rh = mk('h', find(X.ring).di, X.h, X.uh);
    X.rc = mk('c', find(X.street).di, X.c, X.uc);
    X.roads = X.exit ? [X.rh, X.rc] : [X.rc, X.rh];
    X.out = X.rh.di > 3;
  }
  return X;
}

/** A slip road between two expressways that lie in two worlds (js/wangan.js `LINK`): an exit from one, round a covered bend, an entry
 *  to the other. It is two slip roads that share the bend and count their metres alike, so that everything above holds for either
 *  half: A (an exit, its road `x-out` in the first world) and B (an entry, `x-in` in the second). find(id): a road of the network */
export function link(d, find) {
  const cover = d.cover.map(q => (q[1] ? rad(q[0], q[1]) : q)),
    dummy = { path: new Path([[200, 0]]) },
    of = id => (id === '-' ? dummy : find(id)).path,
    side = (q, exit, other) =>
      make(
        {
          ...d,
          id: `${d.id}-${exit ? 'out' : 'in'}`,
          exit,
          ring: q.ring,
          at: q.at,
          lane: q.lane,
          taper: q.taper,
          boards: q.boards,
          street: '-',
          high: q.high,
          cover,
          low: [[FORK + total(other.high), 0]],
        },
        of,
        100,
      ),
    A = side(d.from, true, d.to),
    B = side(d.to, false, d.from),
    len = A.len,
    [g1, g2] = d.drop,
    line = new Path([[len, 0]]).climb([
      [0, 0],
      [A.cover[0] - 6, 0],
      [A.cover[0] + 18, -g1],
      [A.cover[1] - 18, -g1],
      [A.cover[1] + 4, -g2],
      [len - FORK - 22, -g2],
      [len - FORK - 2, 0],
      [len + 9, 0],
    ]);
  for (const [X, zero] of [
    [A, 0],
    [B, len],
  ]) {
    const p = X.h;
    for (let i = 0; i < p.hs.length; i++) {
      const j = min(X.uh + i, len);
      p.hs[i] = line.hs[j] - line.hs[zero];
      p.gs[i] = X.uh + i > len ? 0 : line.gs[j];
    }
    X.far = true;
    X.name = d.name;
    X.jp = d.jp;
    delete X.c; // the half that would lie in the city: there is none
  }
  const road = (X, other) => ({
    id: X.id,
    di: find(X.ring).di,
    name: `${d.name} ${X.exit ? 'exit' : 'ramp'}`,
    jp: d.jp,
    path: X.h,
    ramp: X,
    u0: X.uh,
    end: 'h',
    half: (s, sd) => half(X, X.uh + s, sd),
    lane: () => 0,
    other,
  });
  A.rh = road(A);
  B.rh = road(B);
  A.rc = B.rh; // "the road of the other world", as the city's half is for a slip road downtown
  B.rc = A.rh;
  A.roads = B.roads = [A.rh, B.rh];
  A.other = B;
  B.other = A;
  A.drop = B.drop = -line.hs[len];
  return [A, B];
}

// ---------------------------------------------------------------- a car on them. b: a Body (js/drive.js): s, lat, psi, reach(), touch()
const P = {},
  wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI;
/** Push the car off a wall. nx, ny: towards the wall in road terms */
function meet(b, hit, deep, nx, ny, open) {
  if (deep <= 0) return hit;
  b.s -= nx * deep;
  b.lat -= ny * deep;
  const h = b.touch(nx, ny, open);
  return h && (!hit || h.v > hit.v) ? h : hit;
}
/** The walls of a slip road. R: its entry in ROADS */
export function walls(b, R) {
  let hit = null;
  for (const side of [-1, 1]) {
    const w = R.half(b.s, side),
      k = (R.half(b.s + 1, side) - R.half(b.s - 1, side)) / 2;
    if (abs(k) > 1) continue; // where the barrier ends
    const c = 1 / hypot(1, k),
      nx = -k * c,
      ny = side * c;
    hit = meet(b, hit, (side * b.lat - w) * c + b.reach(nx, ny), nx, ny);
  }
  return hit;
}
/** The ring beside an open slip lane: its walls, and the barrier between the two. wide: the ring's other side is somebody else's */
export function ringWalls(b, X, wide) {
  let hit = null;
  const past = (b.s - X.n) * X.f;
  if (!wide) hit = meet(b, hit, b.lat + b.reach(0, 1) - EDGE, 0, 1);
  if (past <= 0) {
    const w = edge(X, b.s, -99),
      k = (edge(X, b.s + 1, -99) - edge(X, b.s - 1, -99)) / 2,
      c = 1 / hypot(1, k);
    hit = meet(b, hit, (-b.lat - w) * c + b.reach(-k * c, -c), -k * c, -c);
    // the tip: a block that begins at n, 0.7 m wide
    const f = X.f,
      lo = -EDGE - 0.7,
      front = past + b.reach(f, 0);
    if (front > 0) {
      const mid = (lo - EDGE) / 2,
        y = b.lat > mid ? -1 : 1, // the way it lies from us
        side = y < 0 ? -EDGE - (b.lat - b.reach(0, -1)) : b.lat + b.reach(0, 1) - lo;
      if (side > 0) {
        let deep = front,
          nx = f,
          ny = 0,
          open = 0;
        if (side < deep) ((deep = side), (nx = 0), (ny = y));
        const cs = cos(b.psi),
          sn = sin(b.psi),
          dx = X.n - b.s,
          dy = (y < 0 ? -EDGE : lo) - b.lat,
          out = -sg(dy * cs - dx * sn);
        for (const [ax, ay, way] of [
          [cs, sn, out],
          [-cs, -sn, -out],
          [-sn, cs, 0],
          [sn, -cs, 0],
        ])
          if (ax * f >= 0 && ay * y >= 0) {
            const q = b.reach(ax, ay) - dx * ax - dy * ay;
            if (q < deep) ((deep = q), (nx = ax), (ny = ay), (open = way));
          }
        hit = meet(b, hit, deep, nx, ny, open);
      }
    }
  } else if (b.lat > -EDGE - 0.35) hit = meet(b, hit, b.reach(0, -1) - b.lat - EDGE, 0, -1);
  return hit;
}
/** Count the car's place on another path of the same world. Speed, slip and spin are in its own frame and stay. Returns what was added to psi */
export function carry(b, from, to, near) {
  const a = from.at(b.s),
    q = project(to, a.x + cos(a.a) * b.lat, a.z + sin(a.a) * b.lat, near, 60, P),
    turn = wrap(a.a - q.a);
  b.s = q.s;
  b.lat = q.lat;
  b.psi = wrap(b.psi + turn);
  return turn;
}
/** From the ring on to the slip road, once the car is past the tip on its side. Returns the road to be on, or null */
export function offRing(b, X) {
  const past = (b.s - X.n) * X.f;
  return past > 0.4 && past < 45 && b.lat < -EDGE - 0.35 ? X.rh : null;
}
/** From the upper road back to the ring: before the tip */
export const toRing = (b, X) => (X.un - (X.uh + b.s)) * X.f > 0;
/** The gradient at s, lat */
export const grade = (path, s, lat) => path.slope(s) / (1 - path.curve(s) * lat);
