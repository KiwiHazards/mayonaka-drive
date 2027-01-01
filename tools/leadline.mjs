// node tools/leadline.mjs [N=4000] [SEED=1] : how the lines begin at the car (js/leadline.js), Node only. Exits with 1 when something is wrong.
// 1. Random places, angles and speeds on every road, with a way to follow from there: the line starts at the nose the way the car points, has no gap
//    and no kink, keeps half a car from the edge of the road, and ends up on the way, in its lane and direction.
// 2. A simple driver who only follows the line, in the game's own car physics, set off the wrong way on every road: he gets round, and meanwhile
//    the line neither jumps nor changes sides.
// 4. The route on the maps begins at the point of the car's arrow.
// 3. The same car sliding, spinning and driving on past the turn: the line stays calm.
import { createTurn, createFollow, createMapLine, NOSE } from '../js/leadline.js';
import { ROAD, ROADS, LINES, plan, route, streets, PASS, GARAGE, DOWN } from '../js/net.js';
import { edge, CAR } from '../js/racingline.js';
import { Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import { WAYS } from '../js/places.js';
import * as pass from '../js/passroad.js';
import * as tower from '../js/garageroad.js';
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))),
  N = +(arg.N || 4000),
  { sin, cos, abs, max, min, hypot, PI, sign } = Math,
  wrap = a => Math.atan2(sin(a), cos(a)),
  deg = a => ((a * 180) / PI).toFixed(1);
streets.ramps = true; // the slip roads are open, as in free roam
/** In the bend under cover both halves of a slip road are there: is a car on this one? */
const mine = (R, s) => {
  const X = R.ramp,
    u = s + R.u0;
  // (and beyond the tip it is on the expressway)
  return !X || ((R === X.roads[0] ? u < X.mid : u > X.mid) && (R !== X.rh || (X.exit ? u > X.un : u < X.un)));
};
let seed = +(arg.SEED || 1),
  bad = 0;
const rnd = (a = 1, b) => ((seed = (seed * 16807) % 2147483647), b === undefined ? (seed / 2147483647) * a : a + ((b - a) * seed) / 2147483647),
  ok = (c, m) => (c || bad++, console.log((c ? '  ok   ' : '  FAIL ') + m));
/** Does a car stand there without touching a wall? */
const fits = (R, q) => {
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const s = q.s + cos(q.psi) * 2.2 * x - sin(q.psi) * 0.85 * y,
        l = q.lat + sin(q.psi) * 2.2 * x + cos(q.psi) * 0.85 * y;
      if (l > edge(R, s, 1) || -l > edge(R, s, -1)) return false;
    }
  return true;
};
/** The nose on the flat plan of the chart's leg */
const nose = (F, q) => {
  const { T } = F.C[F.leg],
    c = ROAD[q.road].path.at(q.s),
    a = c.a + q.psi,
    x = c.x + cos(c.a) * q.lat + sin(a) * NOSE,
    z = c.z + sin(c.a) * q.lat - cos(a) * NOSE;
  return [T.x + x * cos(T.r) - z * sin(T.r), T.z + x * sin(T.r) + z * cos(T.r), a + T.r];
};
/** How far a place downtown is over the edge, less half a car: from the street it lies deepest in */
function street(T, x, z) {
  let least = 1e9;
  const wx = (x - T.x) * cos(T.r) + (z - T.z) * sin(T.r),
    wz = -(x - T.x) * sin(T.r) + (z - T.z) * cos(T.r);
  for (const R of ROADS)
    if (R.di === DOWN)
      for (const c of R.cross.slice(0, 1)) {
        const p = R.path.at(c.s),
          s = c.s + (wx - p.x) * sin(p.a) - (wz - p.z) * cos(p.a);
        if (s < -8 || s > R.len + 8) continue;
        // the roads with tunnels bend at their ends
        const q = R.path.at(s);
        least = min(least, abs((wx - q.x) * cos(q.a) + (wz - q.z) * sin(q.a)) - 7.75 + CAR);
      }
  return least;
}
/** The same where a side road opens on to a road of the big map (js/turnoff.js): from the one of the two it lies deepest in */
function mouth(id, T, x, z) {
  let least = 9;
  const wx = (x - T.x) * cos(T.r) + (z - T.z) * sin(T.r),
    wz = -(x - T.x) * sin(T.r) + (z - T.z) * cos(T.r);
  for (const w of WAYS) {
    if (w.id !== id && w.of !== id) continue;
    const [d, l] = w.road.local(wx, wz);
    if (d < -40 || d > 40 || abs(l) > 40) continue;
    const reach = w.road.reach(d, sign(l) || 1);
    if (reach < 20) least = min(least, abs(l) - reach + CAR); // (further in, where it says 40, the other road decides)
    const M = ROAD[w.of];
    let s = w.road.at;
    for (let i = 0; i < 6; i++) {
      const p = M.path.at(s);
      s += (wx - p.x) * sin(p.a) - (wz - p.z) * cos(p.a);
    }
    const p = M.path.at(s),
      lat = (wx - p.x) * cos(p.a) + (wz - p.z) * sin(p.a);
    least = min(least, abs(lat) - edge(M, s, sign(lat) || 1) + CAR);
  }
  return least;
}
const corner = (L, m) => {
  for (let i = max(1, Math.round(m) - 4); i < min(L.n, Math.round(m) + 5); i++) if (abs(L.h[i] - L.h[i - 1]) > 0.24 && L.k[i] !== 0.45) return true;
  return false;
};
/** Looks at one line. Returns what is wrong with it */
function look(F, q) {
  const { P, L } = F,
    [x, z, a] = nose(F, q),
    r = { start: hypot(P.x[0] - x, P.z[0] - z), step: 0, kink: 0, over: -9, off: 0, turn: 0, len: P.u[P.n - 1] };
  const first = Math.atan2(P.x[1] - P.x[0], P.z[0] - P.z[1]);
  r.aim = abs(wrap(first - a));
  for (let i = 1; i < P.n; i++) {
    const d = hypot(P.x[i] - P.x[i - 1], P.z[i] - P.z[i - 1]);
    if (d > r.step) ((r.step = d), (r.where = P.u[i]), (r.join = P.join - i), (r.leg = L.leg[Math.floor(P.m[i])]));
    // (the way itself may have a corner: through the door of the garage)
if (i > 1 && !corner(L, P.m[i])) r.kink = max(r.kink, abs(wrap(Math.atan2(P.x[i] - P.x[i - 1], P.z[i - 1] - P.z[i]) - Math.atan2(P.x[i - 1] - P.x[i - 2], P.z[i - 2] - P.z[i - 1]))));
    if (i >= P.join) continue;
    const m = max(0, min(L.n - 2, Math.floor(P.m[i]))),
      f = max(0, min(1, P.m[i] - m)),
      mix = v => v[m] + (v[m + 1] - v[m]) * f,
      h = mix(L.h),
      y = mix(L.off) + (P.x[i] - mix(L.x)) * cos(h) + (P.z[i] - mix(L.z)) * sin(h),
      o = min(max(y - mix(L.dr), mix(L.dl) - y), F.C[F.leg].R.di === DOWN ? street(F.C[F.leg].T, P.x[i], P.z[i]) : mouth(q.road, F.C[F.leg].T, P.x[i], P.z[i]));
    if (o > r.over) ((r.over = o), (r.at = P.u[i]), (r.way = F.C[F.leg].R.di === DOWN ? street(F.C[F.leg].T, mix(L.x), mix(L.z)) : max(mix(L.off) - mix(L.dr), mix(L.dl) - mix(L.off))), (r.e = y - mix(L.off)));
  }
  // where it ends up
  const e = P.n - 1,
    m = max(0, min(L.n - 2, Math.floor(P.m[e]))),
    f = P.m[e] - m,
    mid = v => v[m] + (v[m + 1] - v[m]) * f;
  r.off = hypot(P.x[e] - mid(L.x), P.z[e] - mid(L.z));
  r.turn = abs(wrap(P.h[e] - mid(L.h)));
  r.joined = P.join < P.n - 1;
  return r;
}

console.log(`${N} places, angles and speeds on ${ROADS.length} roads`);
{
  const worst = { start: 0, aim: 0, step: 0, kink: 0, over: -9, off: 0, turn: 0 },
    where = {};
  let n = 0,
    tight = 0,
    turns = 0,
    lost = 0,
    time = 0,
    bads = 0;
  for (let i = 0; i < N; i++) {
    const R = ROADS[i % ROADS.length],
      q = { road: R.id, s: rnd(R.from + 8, R.to - 8), lat: rnd(-9, 9), psi: rnd(-PI, PI), v: rnd() < 0.3 ? 0 : rnd(45) };
    if (!fits(R, q) || !mine(R, q.s)) continue;
    const B = ROADS[Math.floor(rnd(ROADS.length))],
      // as the GPS would lead him, or as an event does, whichever way he faces
      dir = rnd() < 0.5 ? (cos(q.psi) < 0 ? -1 : 1) : rnd() < 0.5 ? 1 : -1,
      r = route({ road: q.road, s: q.s, lat: q.lat, dir }, { road: B.id, s: rnd(B.from + 5, B.to - 5) }, null);
    if (!r || r.len < 60) continue;
    const race = rnd() < 0.5,
      F = createFollow(createTurn());
    if (!F.update({ key: 1, d: 0, dir, legs: () => r.legs }, { race, wide: race && rnd() < 0.5, forks: true }, q)) {
      lost++;
      continue;
    }
    const t0 = performance.now();
    F.update({ key: 1, d: 0, dir }, { race: F.C.race, wide: F.C.wide, forks: true }, q);
    time += performance.now() - t0;
    n++;
    if (F.turn.on) turns++;
    const c = look(F, q);
    // so near a wall and so square to it that nothing but reverse would help: the hook there may be tighter than a car
    const y = q.lat + sin(q.psi) * NOSE,
      s = q.s + cos(q.psi) * NOSE,
      sd = sign(sin(q.psi)),
      room = edge(R, s, sd) - CAR - y * sd,
      cramped = room < (1 + abs(cos(q.psi))) * 1.2,
      most = cramped ? max(0, -room) + 1.2 : 0.5;
    if (cramped) tight++;
    for (const k in worst) {
      if (k === 'over' && cramped) continue;
      if ((k === 'off' || k === 'turn') && !c.joined) continue;
      if (c[k] > worst[k]) ((worst[k] = c[k]), (where[k] = { ...q, side: F.turn.side, dir: F.C[F.leg].dir, at: c.at, leg: F.C[F.leg].end, to: B.id }));
    }
    if (c.over > most || c.kink > 0.42 || c.step > 1 || !Number.isFinite(c.len)) {
      bads++;
      if (arg.SHOW) console.log(JSON.stringify({ over: c.over, kink: c.kink, step: c.step, at: c.at, way: c.way, e: c.e, race: [F.C.race, F.C.wide], where: c.where, join: c.join, leg: c.leg, legs: r.legs.map(l => [l.road, l.a | 0, l.b | 0].join()),  ...q, side: F.turn.side, dir: F.C[F.leg].dir, end: F.C[F.leg].end }));
    }
  }
  if (arg.SHOW) console.log(where);
  ok(n > N * 0.35 && !lost, `${n} lines, ${turns} of them turn round, ${tight} from a place where you would have to reverse; ${((time / n) * 1000).toFixed(0)} µs each`);
  ok(worst.start < 0.3, `starts within ${worst.start.toFixed(3)} m of the nose`);
  ok(worst.aim < 0.21, `leaves it within ${deg(worst.aim)} degrees of the way the car points`);
  ok(worst.step <= 1, `longest step ${worst.step.toFixed(2)} m`);
  ok(worst.kink < 0.42, `sharpest corner from one step to the next ${deg(worst.kink)} degrees`);
  ok(worst.over < 0.5, `half a car from the edge everywhere, ${worst.over.toFixed(2)} m over at most`);
  ok(worst.off < 1 && worst.turn < 0.1, `ends on the way (${worst.off.toFixed(2)} m, ${deg(worst.turn)} degrees)`);
  ok(!bads, `${bads} lines with anything wrong`);
}

/** A car with walls round it */
function carOn(road, s, lat, psi, v, id = 'tsubame') {
  const R = ROAD[road],
    b = new Body(specOf(id, {}));
  b.place(s, lat, v, psi);
  const hill = R.di === PASS ? pass : R.di === GARAGE ? tower : R.far || null, // a road with walls and hills of its own
    env = { curve: x => R.path.curve(x), half: hill ? 1e9 : R.di === DOWN ? 7.75 : 8.17, wet: 0, draft: 0, manual: false, slope: 0 },
    inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, pad: true };
  return {
    b,
    inp,
    step(dt) {
      for (let i = 0; i < 3; i++) {
        if (hill) env.slope = hill.grade(b.s, b.lat);
        b.step(dt / 3, inp, env);
        if (hill) hill.walls(b);
      }
    },
    get car() {
      return { road, s: b.s, lat: b.lat, psi: b.psi, v: b.speed };
    },
  };
}
/** How far the line moved since the last frame, away from the car's own path: the distance from points of the old line to the new one */
function drift(P, old) {
  let worst = 0;
  for (let i = 0; i < old.n; i += 3) {
    if (old.u[i] < 3 || old.u[i] > 60) continue;
    let d = 1e9;
    for (let j = 1; j < P.n && P.u[j] < 75; j++) {
      const ax = P.x[j - 1],
        az = P.z[j - 1],
        bx = P.x[j] - ax,
        bz = P.z[j] - az,
        t = max(0, min(1, ((old.x[i] - ax) * bx + (old.z[i] - az) * bz) / (bx * bx + bz * bz || 1)));
      d = min(d, hypot(old.x[i] - ax - bx * t, old.z[i] - az - bz * t));
    }
    if (d > worst) ((worst = d), (drift.at = [old.u[i].toFixed(1), i, old.n, P.n].join()));
  }
  return worst;
}
const copy = P => ({ n: P.n, x: P.x.slice(0, P.n), z: P.z.slice(0, P.n), u: P.u.slice(0, P.n) });
const legsOf = (road, s, dir) => [{ road, a: s, b: dir > 0 ? min(ROAD[road].to, s + 900) : max(ROAD[road].from, s - 900) }];

console.log('a driver who follows the line, facing the wrong way');
streets.ramps = false; // his walls know nothing of slip lanes
for (const R of ROADS) if (R.far) R.far.open = () => true; // the blocks across the far roads stand there in an event only, and nobody turns round beyond them
{
  const rows = {};
  for (const R of ROADS)
    for (let i = 0; i < 24; i++) {
      const dir = i % 2 || R.ramp ? 1 : -1, // a slip road is one way
        s = rnd(R.from + 60, R.to - 60),
        R2 = ROAD[R.id],
        lane = (R2.lane ? R2.lane(s) : 2.1) * dir, // his own lane, the wrong way
        lat = i % 3 ? lane : rnd(-1, 1) * (min(edge(R, s, 1), edge(R, s, -1)) - 1.2),
        v0 = i % 4 ? rnd(4, R.di === PASS ? 16 : R.di === GARAGE ? 9 : 30) : 0,
        c = carOn(R.id, s, lat, dir > 0 ? PI : 0, v0),
        turn = createTurn(),
        F = createFollow(turn),
        way = { key: 1, d: 0, dir, legs: () => legsOf(R.id, s, dir) },
        set = { race: i % 5 === 0, wide: false, forks: true },
        row = (rows[R.id] ||= { n: 0, done: 0, first: 0, time: 0, move: 0, flips: 0, hits: 0, far: 0 });
      let t = 0,
        old = null,
        side = 0,
        rev = 0,
        prev = '',
        still = 0,
        backs = 0,
        done = false,
        hits = 0;
      for (; t < 45 && !done; t += 1 / 60) {
        const q = c.car;
        way.d = max(0, (q.s - s) * dir);
        F.update(way, set, q);
        const { P } = F;
        if (turn.on && side && turn.side !== side) row.flips++;
        if (turn.on) side = turn.side;
        if (old && !rev && still < 0.1) {
          const d = drift(P, old);
          if (d > row.move) ((row.move = d), (row.at = [drift.at, 'at', t.toFixed(2), turn.on, turn.start.toFixed(1), turn.ahead.toFixed(1), turn.left.toFixed(2), prev, JSON.stringify(q)].join(' ')));
        }

        prev = [turn.on, turn.start.toFixed(1), turn.ahead.toFixed(1), turn.left.toFixed(2)].join();
        old = copy(P);
        // hands: to a place on the line a little ahead of the nose. Feet: a calm speed, slow for the turn
        const look = 2.2 + c.b.speed * 0.28;
        let a = 0;
        while (a < P.n - 1 && P.u[a] < look) a++;
        const [x, z, h] = nose(F, q),
          cx = x - sin(h) * NOSE,
          cz = z + cos(h) * NOSE,
          e = wrap(Math.atan2(P.x[a] - cx, cz - P.z[a]) - h),
          want = turn.on ? min(5, 99) : 11,
          vmax = turn.on ? Math.sqrt(4.5 ** 2 + 2 * 6 * max(0, turn.ahead - 1)) : want;
        c.inp.steer = max(-1, min(1, e * 2.6));
        c.inp.gas = c.b.speed < min(vmax, 12) ? 0.55 : 0;
        c.inp.brake = c.b.speed > vmax + 0.8 && c.b.u > 1 ? 0.9 : 0;
        // against the wall: back with the wheel the other way, then on
        still = c.b.speed < 0.4 && t > 1 ? still + 1 / 60 : 0;
        if (still > 0.35 && rev <= 0) ((rev = 1.5), backs++);
        if (rev > 0) {
          rev -= 1 / 60;
          Object.assign(c.inp, { gas: 0, brake: 1, steer: -(turn.side || sign(e)) });
          still = 0;
        }
        c.step(1 / 60);
        if (c.b.hit && c.b.hit.v > 1.5) hits++;
        const rel = abs(wrap(c.b.psi - (dir > 0 ? 0 : PI)));
        done = rel < 0.15 && !turn.on && F.off < 1.8;
      }
      row.n++;
      if (done) row.done++;
      else if (arg.SHOW) console.log('not round', R.id, s.toFixed(0), lat.toFixed(1), v0.toFixed(0), dir, JSON.stringify(c.car));
      if (done && !backs) row.first++;
      row.time = max(row.time, t);
      row.hits += hits ? 1 : 0;
    }
  for (const [id, r] of Object.entries(rows)) {
    const narrow = ROAD[id].di === PASS || ROAD[id].di === GARAGE || !!ROAD[id].ramp || !!ROAD[id].far?.narrow;
    ok(
      r.done === r.n && !r.flips && r.move < (ROAD[id].ramp ? 3 : 1.2) && (narrow || r.first === r.n),
      `${id.padEnd(9)} ${r.done} of ${r.n} round, ${r.first} in one sweep, ${r.time.toFixed(0)} s at most, line moved ${r.move.toFixed(2)} m in a frame at most, ${r.flips} changes of side`,
    );
    if (arg.SHOW) console.log('        ', r.at);
  }
}

console.log('calm while the car is not');
{
  // on past the turn at a steady speed: the turn goes on ahead
  for (const [road, dir, v] of [['bay', 1, 30], ['chuo', -1, 14], ['pass', 1, 14], ['roppongi', -1, 45]]) {
    const R = ROAD[road],
      s0 = dir > 0 ? R.to - 200 : R.from + 200,
      F = createFollow(createTurn());
    let old = null,
      move = 0,
      side = 0,
      flips = 0,
      s = road === 'chuo' ? 60 : road === 'pass' ? 1700 : s0;
    const s1 = s;
    for (let t = 0; t < 8 && s > R.from + 60 && s < R.to - 60; t += 1 / 60) {
      s -= (dir * v) / 60;
      const q = { road, s, lat: 2.1 * dir + 0.25 * sin(t * 2), psi: (dir > 0 ? PI : 0) + 0.04 * sin(t * 2.6), v };
      F.update({ key: 1, d: 0, dir, legs: () => legsOf(road, s1, dir) }, { race: false, wide: false, forks: true }, q);
      if (side && F.turn.side !== side) flips++;
      side = F.turn.side;
      if (old) move = max(move, drift(F.P, old));
      old = copy(F.P);
    }
    ok(!flips && move < v / 60 + 0.65, `${road} at ${v} m/s: the turn slides along in front, ${move.toFixed(2)} m a frame at most, ${flips} changes of side`);
  }
  // a slide with the nose swinging 50 degrees each way at speed, on the right way
  const F = createFollow(createTurn());
  let old = null,
    move = 0,
    on = 0,
    start = 0;
  for (let t = 0; t < 8; t += 1 / 60) {
    const q = { road: 'shinjuku', s: 600 + t * 28, lat: -2.1 + 2.5 * sin(t), psi: 0.87 * sin(t * 1.9), v: 28 };
    F.update({ key: 1, d: q.s - 600, dir: 1, legs: () => legsOf('shinjuku', 600, 1) }, { race: true, wide: true, forks: true }, q);
    if (F.turn.on) on++;
    start = max(start, look(F, q).start);
    if (old) move = max(move, drift(F.P, old));
    old = copy(F.P);
  }
  ok(!on && start < 0.01 && move < 1, `sliding with the nose swinging 50 degrees each way: always from the nose, no turn, ${move.toFixed(2)} m a frame at most`);
  // a full spin: one turn, one side
  const G = createFollow(createTurn());
  let n = 0,
    side = 0;
  for (let t = 0; t < 3; t += 1 / 60) {
    const q = { road: 'shinjuku', s: 900 + t * 8, lat: -1, psi: wrap(t * 2.6), v: 8 };
    G.update({ key: 1, d: q.s - 900, dir: 1, legs: () => legsOf('shinjuku', 900, 1) }, { race: false, wide: false, forks: true }, q);
    if (G.turn.side !== side) n++;
    side = G.turn.side;
  }
  ok(n <= 3, `a spin right round: ${n} changes (it appears, follows the spin round, goes)`);
}
console.log('the route on the maps, in pixels');
{
  const M = createMapLine(),
    lineOf = r =>
      r.legs.flatMap(({ road, a, b }) => {
        const mid = LINES.find(l => l.id === road).pts.filter(p => p[2] > min(a, b) && p[2] < max(a, b)),
          p = plan(road, a),
          q = plan(road, b);
        if (b < a) mid.reverse();
        return [[p.x, p.y], ...mid.map(m => [m[0], m[1]]), [q.x, q.y]];
      });
  let n = 0,
    start = 0,
    aim = 0,
    gap = 0,
    turned = 0,
    lost = 0,
    behind = 0;
  for (let i = 0; i < N; i++) {
    const A = ROADS[i % ROADS.length],
      B = ROADS[Math.floor(rnd(ROADS.length))],
      s = rnd(A.from + 8, A.to - 8),
      psi = rnd(-PI, PI),
      r = route({ road: A.id, s, dir: rnd() < 0.7 ? (cos(psi) < 0 ? -1 : 1) : rnd() < 0.5 ? 1 : -1 }, { road: B.id, s: rnd(B.from + 5, B.to - 5) }, null);
    if (!r || r.len < 60) continue;
    const p = plan(A.id, s, rnd(-6, 6)),
      a = p.a + psi,
      m = [2.4, 4, 7][i % 3], // small, large, the full map
      turn = i % 2 ? null : { on: false, side: 0, ahead: 0 },
      line = lineOf(r);
    n++;
    if (!M.lead(line, 0, 12, p.x, p.y, a, m, 7.5, turn)) {
      lost++;
      continue;
    }
    const { P } = M;
    start = max(start, hypot(P.x[0] - p.x / m - sin(a) * 7.5, P.z[0] - p.y / m + cos(a) * 7.5));
    aim = max(aim, abs(wrap(Math.atan2(P.x[1] - P.x[0], P.z[0] - P.z[1]) - a)));
    for (let j = 1; j < P.n; j++) {
 const g = hypot(P.x[j] - P.x[j - 1], P.z[j] - P.z[j - 1]);
 if (g > 4.5 && arg.SHOW) console.log(g, j, P.n, P.join, P.m[j], M.turned, M.arrow, r.legs, s, psi, m);
 gap = max(gap, g);}
    if (M.next < line.length) gap = max(gap, Number.isFinite(P.x[P.n - 1]) ? 0 : 99);
    if (M.turned) (turned++, M.arrow || behind++);
  }
  ok(lost < n * 0.02, `${n} routes, ${turned} with a place to turn round, ${lost} too short to lead on to`);
  ok(start < 0.01 && aim < 0.35, `from the arrow's point (${start.toFixed(3)} px), the way it points (within ${deg(aim)} degrees)`);
  ok(gap < 4.5, `no jump: longest piece ${gap.toFixed(2)} px`);
  ok(behind < turned * 0.02, `an arrowhead on every way back but ${behind}`);
}
console.log(bad ? bad + ' wrong' : 'all good');
process.exit(bad ? 1 : 0);
