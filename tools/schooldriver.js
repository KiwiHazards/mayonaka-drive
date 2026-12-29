// The automatic driver of the driving school (js/school.js): on/off keys only, each held for a tenth of a second.
// Before it presses one it tries them out on an imagined copy of the car and looks a second ahead.
// Used by tools/school.mjs (Node) and tools/page/school.js (in the game). plan: what to do, a list of
//   ['way', points, o]     follow points [s, lat, road?] in a smooth line. o.stop: come to rest at the last one. o.dare, o.top
//   ['flip', side, o]      handbrake turn, until the nose has come round. side 1 right, -1 left
//   ['back', points, o]    the same line driven in reverse
//   ['drift', side, o]     sideways round a bend, o.want radians, o.till: s where it ends
//   ['orbit', ...]         round a cone
import { ROAD, crossAt } from '../js/net.js';
import { Body } from '../js/drive.js';
import { half as passHalf, grade as passGrade } from '../js/passroad.js';
import * as GARAGE from '../js/garageroad.js';

const { abs, min, max, cos, sin, sign, hypot, sqrt, atan2, PI } = Math,
  clamp = (x, a, b) => max(a, min(b, x)),
  wrap = a => atan2(sin(a), cos(a)),
  G = 9.81;
export const at = (road, s, lat) => {
  const p = ROAD[road].path.at(s);
  return [p.x + cos(p.a) * lat, p.z + sin(p.a) * lat];
};
/** A smooth line through points in the world, a point about every half metre: {p: [[x, z]...], k: curvature, d: metres} */
export function curveOf(pts, step = 0.5) {
  const p = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      d = pts[min(pts.length - 1, i + 2)],
      n = max(1, Math.round(hypot(c[0] - b[0], c[1] - b[1]) / step)),
      // chordal knots: no loops where points are unevenly spaced
      ta = sqrt(hypot(b[0] - a[0], b[1] - a[1])) || 1e-3,
      tb = sqrt(hypot(c[0] - b[0], c[1] - b[1])) || 1e-3,
      tc = sqrt(hypot(d[0] - c[0], d[1] - c[1])) || 1e-3,
      m = j => [
        tb * ((b[j] - a[j]) / ta - (c[j] - a[j]) / (ta + tb) + (c[j] - b[j]) / tb),
        tb * ((c[j] - b[j]) / tb - (d[j] - b[j]) / (tb + tc) + (d[j] - c[j]) / tc),
      ],
      m0 = [m(0), m(1)];
    if (a === b) for (const j of [0, 1]) m0[j][0] = c[j] - b[j];
    if (c === d) for (const j of [0, 1]) m0[j][1] = c[j] - b[j];
    for (let q = 0; q < n; q++) {
      const t = q / n,
        t2 = t * t,
        t3 = t2 * t;
      p.push([0, 1].map(j => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0[j][0] + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m0[j][1]));
    }
  }
  p.push(pts[pts.length - 1]);
  const k = p.map((_, i) => {
    const a = p[max(0, i - 4)],
      b = p[i],
      c = p[min(p.length - 1, i + 4)],
      h0 = atan2(b[0] - a[0], a[1] - b[1]),
      h1 = atan2(c[0] - b[0], b[1] - c[1]);
    return a === b || b === c ? 0 : wrap(h1 - h0) / ((hypot(b[0] - a[0], b[1] - a[1]) + hypot(c[0] - b[0], c[1] - b[1])) / 2);
  });
  return { p, k, step };
}

/** Along one road the points are joined in the road's own measures, so that a line follows its bends */
function lineOf(b, road, a, road0) {
  const pts = [[b.s, b.lat, road], ...a.map(([s, lat, r]) => [s, lat, r || road0])],
    out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[i + 1];
    out.push(at(p[2], p[0], p[1]));
    if (!q || q[2] !== p[2] || abs(q[0] - p[0]) < 9) continue;
    const o = pts[i - 1],
      r = pts[i + 2],
      d = q[0] - p[0],
      slope = (x, y, z) => (x && z && x[2] === z[2] && (y[0] - x[0]) * (z[0] - y[0]) > 0 ? (z[1] - x[1]) / (z[0] - x[0]) : 0),
      m0 = slope(o, p, q),
      m1 = slope(p, q, r),
      n = Math.ceil(abs(d) / 5);
    for (let j = 1; j < n; j++) {
      const t = j / n,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        at(p[2], p[0] + d * t, (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * d * m0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * d * m1),
      );
    }
  }
  return out;
}
/** The last point is meant for the middle of the bodywork */
function reached(pts, off) {
  const [x, z] = pts[pts.length - 1],
    [a, b] = pts[pts.length - 2],
    m = hypot(x - a, z - b) || 1;
  pts[pts.length - 1] = [x - ((x - a) / m) * off, z - ((z - b) / m) * off];
  return pts;
}

/** How the car stands to the next metres of the line, and what a driver who only follows it would press. m: the memory for this
 *  part of the plan, with the place on the line in m.i. Nothing but m is changed, so it can be asked about a car that is only imagined */
function follow(m, b, road, o, dt) {
  const { q, c } = m,
    rev = m.kind === 'back',
    P = ROAD[road].path.at(b.s),
    x = P.x + cos(P.a) * b.lat,
    z = P.z + sin(P.a) * b.lat,
    h = P.a + b.psi,
    N = c.p.length;
  let best = 1e9,
    n = m.i;
  for (let i = m.i; i < min(N, m.i + 14); i++) {
    const d = (c.p[i][0] - x) ** 2 + (c.p[i][1] - z) ** 2;
    if (d < best) ((best = d), (n = i));
  }
  m.i = n;
  const q0 = c.p[n],
    qa = c.p[max(0, n - 2)],
    qb = c.p[min(N - 1, n + 2)],
    dir = atan2(qb[0] - qa[0], qa[1] - qb[1]),
    e = (x - q0[0]) * cos(dir) + (z - q0[1]) * sin(dir), // metres right of the line
    past = n === N - 1 ? (x - q0[0]) * sin(dir) - (z - q0[1]) * cos(dir) : 0,
    left = (N - 1 - n) * c.step - past,
    v = q.stop && left < 0.15 ? 0 : m.v[min(N - 1, n + Math.round((b.speed * 0.06) / c.step))],
    turned = wrap(h + (rev ? PI : 0) - dir),
    mu = b.spec.grip * 1.16 * (1 - 0.2 * o.wet);
  m.e = e;
  m.left = left;
  m.turned = turned;
  let want;
  if (rev) {
    const k = c.k[min(N - 1, n + Math.round(1 / c.step))] - e * 0.3 - turned * 1.1;
    want = clamp(-k * 4.2, -1, 1);
  } else {
    const u2 = max(b.u * b.u, 10),
      turn = Math.atan((2.5 * mu * G) / u2),
      fast = clamp((b.speed - 22) / 45, 0, 1),
      tip = (0.125 - 0.095 * fast) * b.spec.steer,
      lock = min(0.56, turn + tip),
      T = clamp(3 + b.speed * 0.5, 4, 26),
      k = c.k[min(N - 1, n + Math.round((b.speed * 0.13) / c.step))] - (3.2 * e) / (T * T) - (2 * wrap(turned + b.beta)) / T,
      a = clamp((k * u2) / (mu * G), -1.2, 1.2);
    want = clamp((Math.atan(2.5 * k) + tip * a * abs(a) * 0.9) / lock - (b.r - k * b.speed) * 0.05 + (b.loose > 0.1 ? b.beta * 1.2 : 0), -1, 1);
  }
  return { steer: press(b, want, o.hold * dt), over: abs(b.u) - v };
}
/** The key that brings the wheel nearest to where it is wanted when it is next looked at */
function press(b, want, T) {
  let best = 0,
    miss = 9;
  for (const k of [0, -1, 1]) {
    const rate = k && k * b.steer >= 0 ? 4.4 * (1 + b.loose) : 8.5,
      d = abs(b.steer + clamp(k - b.steer, -rate * T, rate * T) - want) - (k ? 0 : 0.02);
    if (d < miss) ((miss = d), (best = k));
  }
  return best;
}
const KEYS = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 },
  PEDALS = [
    [1, 0],
    [0, 0],
    [0, 1],
  ],
  env = { curve: null, half: 1e9, wet: 0, draft: 0, manual: false, slope: 0, flow: 0 },
  /** How far the road is open to each side for the middle of a car */
  room = (road, s, side) =>
    road === 'pass' ? passHalf(s, side) : road === 'garage' ? GARAGE.half(s, side) : ROAD[road].di === 3 ? (crossAt(road, s, 1) ? 30 : 7.75) : 7.75;

/** o: {dare: share of the tyres used, brake: share of the brakes, hold: frames a key is held, think: false for one who only follows
 *  the line. cones: [{x, z, hit}]} */
export function driver(plan, o = {}) {
  o = { dare: 0.88, brake: 0.88, hold: 6, wet: 0, think: true, cones: [], ...o };
  let n = 0, // which part of the plan
    now = null,
    frame = 0,
    keys = { ...KEYS };
  const ghost = Object.create(Body.prototype);
  const start = ([kind, a, q = {}], b, road) => {
    if (kind === 'drift') q = { ...q, ...o.slide };
    now = { kind, q, t: 0, i: 0, a, di: ROAD[road].di };
    frame = 0;
    if (kind !== 'way' && kind !== 'back') return;
    const line = lineOf(b, road, a, q.road || o.road0),
      c = (now.c = curveOf(q.stop ? reached(line, kind === 'back' ? -b.off : b.off) : line)),
      mu = b.spec.grip * 1.16 * (1 - 0.2 * o.wet) * (q.dare || 1) * o.dare,
      v = (now.v = new Float32Array(c.k.length)),
      stop = kind === 'back' ? 5 : b.spec.brake * G * (q.brake || o.brake) * (1 - 0.2 * o.wet) * 0.95;
    for (let i = 0; i < v.length; i++) {
      const k = abs(c.k[i]) - (mu * b.spec.aero) / b.spec.mass;
      v[i] = min(k > 1e-5 ? sqrt((mu * G) / k) : 99, q.top || (kind === 'back' ? 4.5 : 99));
    }
    if (q.stop) v[v.length - 1] = 0;
    if (q.out) v[v.length - 1] = q.out;
    for (let i = v.length - 2; i >= 0; i--) v[i] = min(v[i], sqrt(v[i + 1] ** 2 + 2 * stop * c.step));
  };
  /** One moment of an imagined car, and what is bad about it */
  const imagine = (b, road, k, dt) => {
    env.curve = s => ROAD[road].path.curve(s);
    env.wet = o.wet;
    env.slope = road === 'pass' ? passGrade(b.s, b.lat) : road === 'garage' ? GARAGE.grade(b.s, b.lat) : 0;
    env.flow = road === 'garage' ? GARAGE.flow(b.s) : 0;
    b.step(dt, k, env);
    const side = b.lat < 0 ? -1 : 1,
      out = abs(b.lat) + b.reach(0, side) - room(road, b.s, side) + 0.25;
    return out > 0 ? 60 + out * 60 : 0;
  };
  const cones = (b, road, hit) => {
    const P = ROAD[road].path.at(b.s),
      fx = sin(P.a + b.psi),
      fz = -cos(P.a + b.psi),
      x = P.x + cos(P.a) * b.lat + fx * b.off,
      z = P.z + sin(P.a) * b.lat + fz * b.off;
    let bad = 0;
    for (const c of o.cones) {
      if (c.hit || c.di !== ROAD[road].di || abs(c.y - P.y) > 2.5) continue;
      const dx = c.x - x,
        dz = c.z - z;
      if (abs(dx) + abs(dz) > 9 || hit.includes(c)) continue;
      const l = abs(dx * fx + dz * fz) - b.length / 2 - 0.17,
        w = abs(-dx * fz + dz * fx) - b.width / 2 - 0.17;
      if (l < 0 && w < 0.12) (hit.push(c), (bad += w < 0 ? 40 : 8));
    }
    return bad;
  };
  /** What the next second is worth if these keys are pressed now */
  const worth = (body, road, first, dt, act) => {
    Object.assign(ghost, body);
    const m = { ...now },
      from = now.i,
      hit = [];
    let bad = 0,
      T = 0,
      k = first;
    const turns = now.kind === 'back' ? 14 : o.turns || 11;
    for (let i = 0; i < turns; i++) {
      if (i) k = act(m, ghost, road, dt);
      for (let j = 0; j < o.hold; j += 3) ((bad += imagine(ghost, road, k, dt * 3)), (T += dt * 3));
      bad += cones(ghost, road, hit);
      follow(m, ghost, road, o, dt);
      bad += m.e * m.e * (now.q.tight || (now.kind === 'back' ? 1.2 : 0.5));
      if (now.kind === 'back') bad += m.turned ** 2 * 6;
      else bad += max(0, abs(ghost.beta) - 0.16) * 30 + max(0, abs(m.turned) - 0.5) * 8;
      if (m.left < -0.4 && now.q.stop) bad += 20;
    }
    // far along the line, and still able to take what comes
    const v = now.v[min(now.v.length - 1, m.i)];
    return (m.i - from) * now.c.step * (now.kind === 'back' ? 3 : 1.4) - bad - max(0, abs(ghost.u) - v) * 2.5 + ghost.speed * 0.4;
  };
  const roll = (m, b, road, dt) => {
    const f = follow(m, b, road, o, dt);
    if (m.kind === 'back') return { ...KEYS, steer: f.steer, brake: f.over < 0 || b.u > 0.3 ? 1 : 0, gas: b.u <= 0.3 && f.over > 0.7 ? 1 : 0 };
    if (b.u < -0.2) return { ...KEYS, gas: 1, steer: -f.steer };
    // off the gas while the tail is coming round
    const loose = b.spec.drive !== 'fwd' && abs(b.beta) > 0.13 && b.speed > 5;
    return { ...KEYS, steer: f.steer, gas: f.over < 0 && !loose ? 1 : 0, brake: f.over > 0.35 ? 1 : 0 };
  };
  /** Sideways: the handbrake to begin with, then the angle by the wheel and the line by the gas */
  const slide = (m, b, road, dt) => {
    const { q, a: sd } = m,
      angle = -b.beta * sd,
      off = -(b.lat - (q.lat ?? 0)) * sd, // metres outside the line
      away = -b.across() * sd;
    if (angle > 0.3) m.pull = 0;
    if (angle < 0.16 && b.speed > 6 && (m.pull = (m.pull || 0) + dt * o.hold) < 0.7) return { ...KEYS, steer: sd, gas: 1, hand: 1 };
    const want = q.want ?? 0.5,
      aim = clamp(want + off * 0.05 + away * 0.06, want * 0.5, want + 0.25),
      wide = off + away * 0.7,
      k = abs(ROAD[road].path.curve(b.s + 4)),
      vmax = sqrt((b.spec.grip * 1.16 * G * (q.dare ?? 0.68)) / max(0.012, k));
    return {
      ...KEYS,
      steer: press(b, clamp((aim - angle) * 3.2 + 0.42, -1, 1) * sd, o.hold * dt),
      gas: 0.85 - (b.speed - vmax) * 0.12 - wide * 0.3 > 0.5 || b.speed < 7 ? 1 : 0,
      brake: (b.speed > vmax + 5 && angle < 0.3) || wide > 3.5 ? 1 : 0,
    };
  };
  return (b, road, dt) => {
    const done = () => {
      n++;
      now = null;
      return keys;
    };
    if (now?.q.over && ROAD[road].di !== now.di) done();
    if (!now) {
      if (!plan[n]) return (keys = { ...KEYS, gas: 1 });
      start(plan[n], b, road);
    }
    now.t += dt;
    const { q } = now;
    if (now.kind === 'way' || now.kind === 'back') {
      const rev = now.kind === 'back';
      follow(now, b, road, o, dt);
      if (q.stop && now.left < (q.near ?? 0.6) && abs(b.u) < 0.6) {
        now.rest = (now.rest || 0) + dt;
        return now.rest > (q.wait ?? 0.2) ? done() : (keys = { ...KEYS, brake: rev || b.u < -0.05 ? 0 : 1, gas: rev && b.u < -0.05 ? 1 : 0 });
      }
      if (!q.stop && now.left < (q.near ?? 1.5)) return done();
      if (frame++ % o.hold) return keys;
      const plain = roll(now, b, road, dt);
      if (!o.think || (rev && (b.u > -0.6 || plain.gas))) return (keys = plain);
      let most = worth(b, road, plain, dt, roll) + 0.05;
      keys = plain;
      for (const steer of [0, -1, 1])
        for (const [gas, brake] of PEDALS) {
          if ((rev && gas) || (b.speed < 3 && !rev && !gas && now.left > 3)) continue;
          const k = { ...KEYS, steer, gas, brake },
            w = worth(b, road, k, dt, roll);
          if (w > most) ((most = w), (keys = k));
        }
      return keys;
    }
    const P = ROAD[road].path.at(b.s);
    if (now.kind === 'flip') {
      now.h0 ??= P.a + b.psi;
      const sd = now.a;
      now.most = max(now.most || 0, abs(wrap(P.a + b.psi - now.h0)) * 57.3);
      if (now.most < (q.till ?? 148)) return (keys = { ...KEYS, steer: sd, brake: q.brake ? 1 : 0, hand: 1 });
      return done();
    }
    if (now.kind === 'drift') {
      if (b.s > q.till) return done();
      if (frame++ % o.hold) return keys;
      const plain = slide(now, b, road, dt),
        pick = k => {
          Object.assign(ghost, b);
          const m = { ...now },
            s0 = b.s,
            hit = [];
          let bad = 0;
          for (let i = 0; i < 12; i++) {
            const inp = i ? slide(m, ghost, road, dt) : k;
            for (let j = 0; j < o.hold; j += 3) bad += imagine(ghost, road, inp, dt * 3);
            bad += cones(ghost, road, hit);
            if (abs(ghost.beta) < 0.24) bad += 1.2;
            if (abs(ghost.beta) > 1.1) bad += 4;
          }
          return (ghost.s - s0) * 0.8 - bad;
        };
      keys = plain;
      if (!o.think) return keys;
      let most = pick(plain) + 0.05;
      for (const steer of [0, -1, 1])
        for (const [gas, brake, hand] of [...PEDALS, [1, 0, 1]]) {
          const k = { ...KEYS, steer, gas, brake, hand: hand || 0 },
            w = pick(k);
          if (w > most) ((most = w), (keys = k));
        }
      return keys;
    }
    return done();
  };
}

const weave = (s, step, n, off, first = 1) => Array.from({ length: n }, (_, i) => [s + i * step, (i % 2 ? -1 : 1) * first * off]);
/** How the fifteen tests are driven by somebody who knows them */
export const PLANS = {
  b1: [
    ['way', [[500, -2.1], [532.4, -2.1]], { stop: 1 }],
    ['way', [[600, -2.1], [672.4, -2.1]], { stop: 1 }],
  ],
  b2: [['way', [[830, 0], ...weave(850, 20, 11, 1.6), [1080, 0], [1110, 0]]]],
  b3: [['way', [...Array.from({ length: 9 }, (_, i) => [0, 10].map(d => [1170 + i * 44 + d, i % 2 ? -0.2 : -4])).flat(), [1560, -4], [1600, -4]]]],
  b4: [['way', [[1400, 0], [1500, 2.6], [1535, 3], [1548, 2.6], [1610, -3], [1625, -3.6], [1640.4, -3.6]], { stop: 1 }]],
  b5: [
    ['way', [[580, -2.2], [590, -3.2], [596.5, -3.4]], { stop: 1, wait: 0, dare: 0.8 }],
    ['back', [[594.5, -3], [591.7, -1.4], [590.3, 1.2], [590, 3], [590, 4.4]], { stop: 1 }],
    ['way', [[590, 1], [592.5, -0.8], [602, 0.8], [626, 3], [636.5, 3.4]], { stop: 1, wait: 0, dare: 0.8 }],
    ['back', [[634.5, 3], [631.7, 1.4], [630.3, -1.2], [630, -3], [630, -4.4]], { stop: 1 }],
    ['way', [[630, -1], [633, 1], [650, 1], [670, 0], [680, 0]]],
  ],
  a1: [['way', [[430, 1.5], [480, -2], [540, -5], [600, -4.6], [650, -3], [690, -3], [750, 2], [815, 5.2], [890, 4], [950, 0], [1030, 0], [1060, 0]]]],
  a2: [
    [
      'way',
      [
        [200, 4.5],
        [222, 4.8],
        [236, 2],
        [243, -4.8],
        [696, -1.5, 'hibiya'],
        [720, 3.5, 'hibiya'],
        [780, 2, 'hibiya'],
        [860, -4.5, 'hibiya'],
        [902, -4.8, 'hibiya'],
        [916, -2, 'hibiya'],
        [925, 4.8, 'hibiya'],
        [696, 1.5, 'yasukuni'],
        [720, -3.5, 'yasukuni'],
        [830, 0, 'yasukuni'],
        [860, 0, 'yasukuni'],
      ],
    ],
  ],
  a3: [
    ['way', [[1050, -3.5], [1089, -3.5]], { out: 13 }],
    ['flip', 1],
    ['way', [[1080, -2.5], [1050, 2], [1022, 3.5]], { out: 13 }],
    ['flip', 1],
    ['way', [[1030, 2.5], [1050, 1], [1100, 0], [1120, 0]]],
  ],
  a4: [
    ['way', [[860, 0], [890, 1.5], [904, 1.5]], { out: 13 }],
    ['drift', -1, { till: 964, want: 0.6 }],
    ['way', [[980, 1], [1000, 0], [1020, 0]]],
  ],
  a5: [['way', [[2150, -4], [2220, -2], [2300, 4], [2370, 5.2], [2440, 5], [2500, 4.8]], { over: 1 }], ['way', [[200, 5.2], [270, 3], [335, -2], [360, -3]], { road: 'bay' }]],
  s1: [
    [
      'way',
      [[1500, 1.5], [1525, 3.5], [1551, -4], [1577, 3], [1610, 2], [1680, 2], [1720, -2], [1733, -3.5], [1766, 4], [1796, -3], [1830, 0], [1870, 0], [1885, 0]],
    ],
  ],
  s2: [
    ['way', [[200, 0], [219, -1]], { out: 13 }],
    ['drift', 1, { till: 374, want: 0.5 }],
    ['way', [[385, 0], [400, 0], [415, 0]]],
  ],
  s3: [['way', []]],
  s4: [
    ['way', [[850, 0], ...weave(866, 24, 6, 1.7), [1010, 0], [1034, -3.5]], { out: 13 }],
    ['flip', 1],
    ['way', [[1025, 0], ...weave(866, 24, 6, 1.7).reverse(), [850, 0], [831.8, 0]], { stop: 1 }],
  ],
  s5: [
    ['way', [[500, -2], [820, 4], [900, 4], [1015, -4.9], [1120, 0], [1220, -3.5], [1290, -2], [1390, 4.9], [1510, 0], [1640, 4], [1700, 2], [1760, -4.9], [1860, -3], [1930, 0], [2060, 5], [2200, 5]], { brake: 0.7, over: 1 }],
    [
      'way',
      [[180, 5], [270, 3], [400, 3], [450, 3], [540, -4.9], [625, 0], [700, -3], [810, 4.9], [920, 0], [1070, 4], [1175, -4.9], [1290, 0], [1420, -3.5], [1500, 4.9], [1590, 2], [1620, 3], [1705, -4.9], [1810, 1], [1940, -3.5], [2025, 4.9], [2120, 0], [2220, -2], [2300, 4], [2370, 5], [2500, 5]],
      { brake: 0.7, over: 1, road: 'shinjuku' },
    ],
    ['way', [[180, 5], [270, 3], [360, 3], [450, -4], [550, -4.9], [660, -4], [760, 0], [1000, -1], [1600, -4], [1740, -4], [1890, 4.9], [2050, -1], [2200, -3], [2360, 4], [2430, 5], [2560, 5]], { brake: 0.7, over: 1, road: 'bay' }],
    ['way', [[180, 5], [270, 3], [352, 0], [380, 0], [420, 0]], { brake: 0.7, road: 'roppongi' }],
  ],
};
/** The eight of s3, twice round */
{
  const pts = [],
    A = 3229,
    B = 3261,
    r = 6.5,
    ring = (s, from, to, n) => {
      for (let i = 0; i <= n; i++) {
        const a = ((from + ((to - from) * i) / n) * PI) / 180;
        pts.push([s + r * cos(a), -1 + r * sin(a)]);
      }
    };
  for (let i = 0; i < 2; i++) {
    ring(A, i ? 135 : 90, 45, i ? 2 : 1);
    ring(B, -135, 135, 6);
    ring(A, -45, -225, 4);
  }
  pts.push([A, 5.5], [A + 14, 5.5]);
  PLANS.s3 = [['way', pts]];
}

/** The two slides driven round without sliding: what the clock makes of that */
export const STRAIGHT = {
  a4: [['way', [[860, 0], [905, 3], [935, -2.5], [965, 3], [1000, 0], [1020, 0]]]],
  s2: [['way', [[200, 0], [222, -1], ...Array.from({ length: 15 }, (_, i) => [232 + i * 10, 1]), [385, 0], [415, 0]]]],
};
