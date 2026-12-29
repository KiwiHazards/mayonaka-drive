// The gold ghost: a run at exactly the gold time of a timed event, worked out when the event starts and never stored.
// Pure data (runs in Node, see tools/ghost.mjs). It gives the same points as a stored ghost, so js/ghost.js plays it back the same way.
// First the line: where the car goes, a metre at a time (lanes, the racing line in bends, the turns at junctions, the kerb lane
// for a tunnel fork). Then the speed: the profile of the rivals' simulated driver on that line, with the same braking and pull.
// Last, the clock is stretched or squeezed so that the finish falls on the gold time. In the city and on closed streets it
// only ever slows the car. On the loop, where gold assumes the whole width of the road and the ghost keeps to its side, it can
// quicken it by up to a seventh in the fastest classes; tools/ghost.mjs checks the result against what the car can do.
import { wetOf } from './seasons.js';
import { clamp } from './kit.js';
import { ROADS, ROAD, DOWN, SWAP, exits } from './net.js';
import { profile, accel } from './drive.js';
import { runRoute } from './runs.js';
import { into, RATE } from './ghost.js';
import { specOf } from './career.js';

/** The stock car of each class that gold times are found with (campaign.js) */
export const REF = { D: 'tsubame', C: 'kagero', B: 'suisei', A: 'raiden', S: 'gekko', X: 'gekko', YY: 'shuten', ZZ: 'kaguya' };
/** Class X has no stock car: it is measured by a Gekko that has only just got there */
const REF_X = Object.fromEntries(['engine', 'turbo', 'gearbox', 'tyres', 'suspension', 'brakes', 'weight', 'aero'].map(p => [p, 2]));
export const refSpec = cls => specOf(REF[cls], cls === 'X' ? REF_X : {});
/** The car the gold ghost is seen as, by the event's chapter */
export const GOLD_CAR = { 1: 'tsubame', 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'gekko' };

const DELAY = 0.35, // seconds before it moves off, as a person would
  SKILL = 0.93,
  FINISH = 14, // a city run ends this far short of its goal (campaign.js)
  RUNOUT = 30, // the line goes on this far, past the finish
  LANE = 2.1,
  KERB = 5.4,
  EDGE = 5.6, // as far as it goes to either side on an empty road
  G = 9.81,
  ARC = 12, // radius of a turn at a junction
  STEP = 0.05,
  ROUND = 2 * Math.PI,
  BRAKE = 2; // as in ghost.js
export const wrap = a => a - Math.round(a / ROUND) * ROUND,
  ease = k => {
    k = clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  };

// ---------------------------------------------------------------- turns at junctions, shared with js/cityrace.js
/** An arc of radius r from the line through (ax, az) with heading h0 to the line through (bx, bz) with heading h1, the two being
 *  square to each other. before: metres short of (ax, az) where it starts; after: metres past (bx, bz) where it ends */
export function turnArc(ax, az, h0, bx, bz, h1, r) {
  const fx = Math.sin(h0),
    fz = -Math.cos(h0),
    gx = Math.sin(h1),
    gz = -Math.cos(h1),
    along = (bx - ax) * fx + (bz - az) * fz,
    kx = ax + fx * along,
    kz = az + fz * along, // where the two lines meet
    side = wrap(h1 - h0) > 0 ? 1 : -1,
    nx = -fz * side, // towards the inside of the turn
    nz = fx * side;
  return {
    fx,
    fz,
    h0,
    side,
    nx,
    nz,
    r,
    cx: kx - fx * r + nx * r,
    cz: kz - fz * r + nz * r,
    before: r - along,
    after: r + (kx - bx) * gx + (kz - bz) * gz,
  };
}
/** The point and heading th radians round such an arc */
export function arcAt(a, th) {
  const c = Math.cos(th) * a.r,
    q = Math.sin(th) * a.r;
  return [a.cx - a.nx * c + a.fx * q, a.cz - a.nz * c + a.fz * q, a.h0 + a.side * th];
}
/** A place on the map of downtown as seen from a road. Measured from a crossing: the two roads with tunnels are straight only downtown */
export function onRoad(id, x, z, h = 0) {
  const R = ROAD[id],
    c = R.cross[0].s,
    p = R.path.at(c),
    dx = x - p.x,
    dz = z - p.z;
  return { s: c + dx * Math.sin(p.a) - dz * Math.cos(p.a), lat: dx * Math.cos(p.a) + dz * Math.sin(p.a), psi: wrap(h - p.a) };
}

// ---------------------------------------------------------------- the line: {road (index), s, lat, psi, d}; d = metres of the event covered
/** With the road to itself: from edge to edge, the way that bends least. k: the road's own bend at every metre. Returns lat at every metre. */
function wideLine(k) {
  const H = 10,
    n = Math.ceil(k.length / H) + 3,
    c = new Float64Array(n), // how far the bend pushes the line aside over one step
    y = new Float64Array(n).fill(-LANE);
  for (let j = 0; j < n; j++) {
    let sum = 0;
    for (let i = 0; i < H; i++) sum += k[clamp(j * H + i - H / 2, 0, k.length - 1)];
    c[j] = sum * H;
  }
  // least squares of the bend that is left, one point after another until it settles. The first two points hold the start in our lane
  for (let pass = 0; pass < 300; pass++)
    for (let j = 2; j < n - 2; j++) {
      const before = y[j - 2] - 2 * y[j - 1] + y[j] + c[j - 1],
        here = y[j - 1] - 2 * y[j] + y[j + 1] + c[j],
        after = y[j] - 2 * y[j + 1] + y[j + 2] + c[j + 1];
      y[j] = clamp(y[j] - ((before - 2 * here + after) * 1.75) / 6, -EDGE, EDGE);
    }
  return Float64Array.from(k, (_, x) => {
    const j = Math.floor(x / H),
      f = x / H - j,
      p = y[Math.max(0, j - 1)],
      q = y[j],
      r = y[j + 1],
      s = y[j + 2];
    return ((1 - f) ** 3 * p + (3 * f ** 3 - 6 * f * f + 4) * q + (-3 * f ** 3 + 3 * f * f + 3 * f + 1) * r + f ** 3 * s) / 6;
  });
}
/** Round the loop: our side of the road, a little towards the inside of each bend; all of it where the road is closed */
function loopLine(e, dist) {
  const off = [];
  let loop = 0;
  for (let i = 0; i < 3; i++) {
    off.push(loop);
    loop += ROADS[i].len - 2 * SWAP;
  }
  const g0 = off[e.di] + e.s - SWAP,
    n = Math.ceil(dist) + RUNOUT,
    k = new Float64Array(n + 1);
  for (let x = 0; x <= n; x++) {
    const g = (((g0 + x) % loop) + loop) % loop;
    let i = 2;
    while (off[i] > g) i--;
    k[x] = ROADS[i].path.curve(g - off[i] + SWAP);
  }
  // the bend ahead and behind, smoothed twice over so that the car never changes lane with a kink
  const mean = v => {
      const sum = new Float64Array(n + 2);
      for (let x = 0; x <= n; x++) sum[x + 1] = sum[x] + v[x];
      return v.map((_, x) => {
        const a = Math.max(0, x - 45),
          b = Math.min(n, x + 45);
        return (sum[b + 1] - sum[a]) / (b + 1 - a);
      });
    },
    bend = mean(mean(k)),
    wide = e.closed && wideLine(k);
  const line = [];
  for (let x = 0; x <= n; x++) {
    const want = clamp(-3.6 + 420 * bend[x], -5.2, -2),
      lat = wide ? wide[x] : -LANE + (want + LANE) * ease(x / 150);
    line.push({ road: 0, s: x, lat, psi: 0, d: x });
  }
  for (let x = 0; x < n; x++) line[x].psi = Math.atan(line[x + 1].lat - line[x].lat);
  line[n].psi = line[n - 1].psi;
  // how sharply the line itself bends: the road, and the lane change on top
  line.forEach((p, x) => (p.k = Math.abs(k[x] + (x ? p.psi - line[x - 1].psi : 0))));
  return line;
}

/** A city run: along the shortest route, the way the gold time was found */
function cityLine(e) {
  const r = runRoute(e),
    legs = r.legs.map(l => ({ ...l, dir: Math.sign(l.b - l.a) || 1 }));
  // what happens between one leg and the next: a tunnel (straight on or the kerb lane's branch) or a turn
  legs.forEach((l, i) => {
    const q = legs[i + 1],
      R = ROAD[l.road];
    l.gate = !!q && R.gated && (l.b === R.to || l.b === R.from) && exits(l.road, l.dir).includes(q.road);
    l.branch = l.gate && exits(l.road, l.dir)[1] === q.road;
    l.turn = !!q && !l.gate;
  });
  const line = [],
    xy = (road, s, lat) => {
      const a = ROAD[road].path.at(s);
      return [a.x + Math.cos(a.a) * lat, a.z + Math.sin(a.a) * lat, a.a];
    };
  let from = 0, // metres of route before this leg
    cut = 0; // how far into this leg the turn before it reaches
  legs.forEach((l, i) => {
    const id = ROADS.indexOf(ROAD[l.road]),
      len = Math.abs(l.b - l.a),
      prev = legs[i - 1],
      q = legs[i + 1];
    let end = len,
      arc = null;
    if (l.turn) {
      // the two lanes' lines meet; the arc leaves one ARC short of that point and joins the other ARC past it
      const [ax, az, aa] = xy(l.road, l.b, -l.dir * LANE),
        [bx, bz, ba] = xy(q.road, q.a, -q.dir * LANE);
      arc = turnArc(ax, az, aa + (l.dir < 0 ? Math.PI : 0), bx, bz, ba + (q.dir < 0 ? Math.PI : 0), ARC);
      arc.next = q.road;
      end = len - arc.before;
    }
    const lane = x => {
      let v = (ROAD[l.road].far ? null : ROAD[l.road].lane?.(l.a + l.dir * x)) ?? LANE; // a narrow road has its own; on a road of the big map `lane` is the lorries'
      if (l.branch) v += (KERB - LANE) * ease((x - (len - 190)) / 110);
      if (prev?.branch) v += (KERB - LANE) * (1 - ease((x - 20) / 110));
      return -l.dir * v;
    };
    const last = !q,
      stop = last ? len + RUNOUT - FINISH : end;
    for (let x = cut; x < stop; x++) {
      const lat = lane(x);
      line.push({ road: id, s: l.a + l.dir * x, lat, psi: wrap(Math.atan2(lane(x + 1) - lat, l.dir)), d: from + x });
    }
    cut = 0;
    if (arc) {
      const { before, after, next } = arc,
        n = Math.ceil((ARC * Math.PI) / 2),
        at = from + len;
      for (let j = 0; j < n; j++) {
        const [x, z, h] = arcAt(arc, ((j / n) * Math.PI) / 2),
          road = j < n / 2 ? l.road : next;
        line.push({ road: ROADS.indexOf(ROAD[road]), ...onRoad(road, x, z, h), d: at - before + ((before + after) * j) / n });
      }
      cut = after;
    }
    from += len;
  });
  return { line, len: r.len };
}

/** Distance actually driven to each point (u), and how sharply the line bends there (k) */
function measure(line) {
  let u = 0,
    k = 0;
  line.forEach((p, i) => {
    const o = line[i - 1];
    if (o) {
      const [s, lat] = into(o.road, p.road, p.s, p.lat, p.psi);
      u += Math.hypot(s - o.s, lat - o.lat);
      const A = ROADS[o.road],
        B = ROADS[p.road];
      // headings can be compared on one road, or anywhere downtown; a tunnel mouth bends the same on both sides
      if (o.road === p.road || (A.di === DOWN && B.di === DOWN)) {
        const h = wrap(B.path.at(p.s).a + p.psi - A.path.at(o.s).a - o.psi);
        k = Math.abs(h) / Math.max(0.5, u - o.u);
      }
    }
    p.u = u;
    p.k = k;
    p.g = ROADS[p.road].path.slope(p.s) * Math.cos(p.psi); // the hill, + = up
  });
}

// ---------------------------------------------------------------- the speed
/** e: the event. gold: seconds. spec: the car of REF for the player's class.
 *  Returns points like an unpacked ghost, with t in samples, and pt, pv (progress) as ghost.js measures it; time = gold. */
export function goldRun(e, gold, spec) {
  let line,
    finish, // metres of the event at the line
    total = 0;
  if (e.road) {
    const c = cityLine(e);
    line = c.line;
    finish = c.len - FINISH;
    total = c.len;
  } else {
    finish = e.laps ? e.laps * loopLength() : e.dist;
    line = loopLine(e, finish);
  }
  if (e.road) measure(line);
  else line.forEach((p, i) => (p.u = i ? line[i - 1].u + Math.hypot(1, p.lat - line[i - 1].lat) : 0));
  const U = line[line.length - 1].u,
    bends = new Float32Array(Math.ceil(U) + 2),
    hills = line.some(p => p.g) && new Float32Array(Math.ceil(U) + 2),
    slope = hills ? x => hills[Math.min(hills.length - 1, Math.round(x))] : null;
  for (const p of line) bends[Math.round(p.u)] = Math.max(bends[Math.round(p.u)], p.k);
  if (hills) line.forEach((p, i) => hills.fill(p.g, Math.round(p.u), Math.round(line[i + 1]?.u ?? U) + 1));
  const v = profile(
      spec,
      x => {
        let k = 0;
        for (let i = Math.max(0, x - 3); i <= Math.min(bends.length - 1, x + 3); i++) k = Math.max(k, bends[i]);
        return k;
      },
      U,
      { skill: SKILL, wet: wetOf(e), line: 0.95, slope },
    ),
    vAt = u => {
      const i = Math.min(v.length - 1, Math.floor(u / 5)),
        j = Math.min(v.length - 1, i + 1);
      return v[i] + (v[j] - v[i]) * (u / 5 - i);
    };
  // where the line is, in driven metres, when it crosses the finish
  let f = 1;
  while (f < line.length - 1 && line[f].d < finish) f++;
  const F = line[f - 1].u + ((line[f].u - line[f - 1].u) * (finish - line[f - 1].d)) / (line[f].d - line[f - 1].d || 1);
  const us = [0]; // driven metres every STEP seconds of the unstretched run
  let u = 0,
    q = 0,
    raw = 0;
  while (u < U && us.length < 20000) {
    q = Math.max(1, Math.min(vAt(u), q + Math.max(0, accel(spec, q) - (slope ? G * slope(u) : 0)) * SKILL * STEP));
    const next = u + q * STEP;
    if (u < F && next >= F) raw = (us.length - 1 + (F - u) / (next - u)) * STEP;
    u = next;
    us.push(u);
  }
  const stretch = (gold - DELAY) / raw,
    driven = t => {
      const x = Math.max(0, (t - DELAY) / stretch) / STEP,
        i = Math.min(us.length - 2, Math.floor(x));
      return Math.min(U, us[i] + (us[i + 1] - us[i]) * (x - i));
    };
  const n = Math.ceil(gold * RATE) + 3,
    K = {
      n,
      t: new Int32Array(n),
      s: new Float64Array(n),
      lat: new Float64Array(n),
      psi: new Float64Array(n),
      road: new Uint8Array(n),
      flag: new Uint8Array(n),
      time: gold,
      stretch,
    },
    pt = [],
    pv = [];
  let i = 0,
    was = 0,
    top = 0;
  for (let m = 0; m < n; m++) {
    const t = m / RATE,
      at = driven(t);
    while (i < line.length - 2 && line[i + 1].u <= at) i++;
    const a = line[i],
      b = line[i + 1],
      w = clamp((at - a.u) / (b.u - a.u || 1), 0, 1),
      [s, lat, psi] = into(a.road, b.road, b.s, b.lat, b.psi),
      on = w < 0.5 ? a.road : b.road;
    let ps = a.s + (s - a.s) * w,
      pl = a.lat + (lat - a.lat) * w,
      pp = a.psi + wrap(psi - a.psi) * w;
    if (on !== a.road) [ps, pl, pp] = into(on, a.road, ps, pl, pp);
    K.t[m] = m;
    K.s[m] = ps;
    K.lat[m] = pl;
    K.psi[m] = wrap(pp);
    K.road[m] = on;
    // brake lamps: slowing by more than lifting off would
    const speed = (driven(t + 0.1) - at) / 0.1;
    K.flag[m] = m && (was - speed) * RATE > 1.5 ? BRAKE : 0;
    was = speed;
    // progress, as the player's is counted: metres driven on the loop, the event's length less the way still to go in the city
    const d = a.d + (b.d - a.d) * w;
    top = Math.max(top, e.road ? e.dist - (total - d) : d);
    if (m && m % 5 === 0 && t < gold) {
      pt.push(t);
      pv.push(top);
    }
  }
  pt.push(gold);
  pv.push(Math.max(top && pv.length ? pv[pv.length - 1] : 0, e.road ? e.dist - FINISH : finish));
  K.pt = Float64Array.from(pt);
  K.pv = Float64Array.from(pv);
  return K;
}
const loopLength = () => ROADS[0].len + ROADS[1].len + ROADS[2].len - 6 * SWAP;
