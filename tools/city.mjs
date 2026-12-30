// node tools/city.mjs [minutes per seed] [seeds] : downtown traffic without a browser. A fake campaign, and a player who drives round
// the grid, turns, stops, blocks crossings and rams cars. NEW=1: with the flower van and the scooter of js/haulers.js among them. Checks NaN, red lights, overlaps, kerbs, standstills, popping and cost.
import { performance } from 'perf_hooks';
import { cityTraffic, clearCity, boxGap, LINE } from '../js/city.js';
import { Campaign } from '../js/campaign.js';
import { Body } from '../js/drive.js';
import * as N from '../js/net.js';

const MIN = +process.argv[2] || 4,
  SEEDS = +process.argv[3] || 4,
  DT = 1 / 60,
  { sin, cos, abs, hypot, atan2, sqrt, min, max, PI } = Math,
  VERBOSE = process.env.V;
const TYPES = [
  [4.7, 1.69, 42, 62],
  [4.95, 1.72, 50, 72],
  [3.2, 1.42, 38, 55],
  [8.6, 2.42, 42, 58],
  [4.2, 1.64, 52, 78],
  [10.6, 2.5, 38, 52],
];
if (process.env.NEW) TYPES.push([3.25, 1.42, 40, 56, 'Flower van'], [1.9, 0.7, 34, 46, 'Scooter', 260], [1.9, 0.7, 34, 46, 'Scooter', 260]);
const AVE = [-370, -130, 120, 350],
  STR = [-350, -120, 130, 370],
  CITY = N.ROADS.filter(r => r.di === N.DOWN && !r.ramp);
let rnd;
const mulberry = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- the test's own idea of the streets ----------
const segs = CITY.map(R => {
  const a = R.path.at(R.gated ? 345 : 0),
    b = R.path.at(R.len - (R.gated ? 345 : 0));
  return [a.x, a.z, b.x - a.x, b.z - a.z];
});
const roadDist = (x, z) =>
  min(
    ...segs.map(([ax, az, ux, uz]) => {
      const t = max(0, min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)));
      return hypot(x - ax - ux * t, z - az - uz * t);
    }),
  );
/** metres outside the drivable strip of the nearest road */
function off(x, z, R, s) {
  if (R.gated && (s < 360 || s > R.len - 360)) {
    let best = 1e9;
    for (let q = s - 8; q <= s + 8; q += 0.25) {
      const p = R.path.at(q);
      best = min(best, hypot(x - p.x, z - p.z));
    }
    return best - 7.75;
  }
  let best = 1e9;
  for (const [ax, az, ux, uz] of segs) {
    const L = hypot(ux, uz),
      a = ((x - ax) * ux + (z - az) * uz) / L,
      c = ((x - ax) * uz - (z - az) * ux) / L;
    if (a > -0.1 && a < L + 0.1) best = min(best, abs(c) - 7.75);
  }
  return best;
}
/** in sight of the player: near, in front (or close behind), no building between */
function inSight(x, z, eye, R, s) {
  const dx = x - eye.x,
    dz = z - eye.z,
    d = hypot(dx, dz);
  if (R.gated && (s < 300 || s > R.len - 300)) return false;
  if (d > 370 || (d > 90 && (dx * eye.fx + dz * eye.fz) / d < 0.5)) return false;
  for (let i = 1, n = Math.ceil(d / 3); i < n; i++) if (roadDist(eye.x + (dx * i) / n, eye.z + (dz * i) / n) > 12.3) return false;
  return true;
}

// ---------- the player ----------
const DIRS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]; // north, east, south, west
class Player {
  constructor() {
    this.i = 1;
    this.j = 1; // heading for the junction after (i, j)
    this.d = 1;
    this.pts = [];
    this.v = 12;
    this.off = 0;
    this.p = 0;
    this.mood = 'drive';
    this.t = 8;
    this.lane = 5.4;
    this.extend();
    this.extend();
  }
  extend() {
    // one leg: from junction (i, j) to the next, then pick the way on
    const [fx, fz] = DIRS[this.d],
      i = this.i + fx,
      j = this.j + fz;
    const opts = [this.d, (this.d + 1) % 4, (this.d + 3) % 4].filter(k => AVE[i + DIRS[k][0]] !== undefined && STR[j + DIRS[k][1]] !== undefined);
    const nd = opts[(rnd() * opts.length) | 0],
      o = this.lane,
      nl = rnd() < 0.5 ? 2.1 : 5.4,
      at = (x, z, d, a, lane) => [x + DIRS[d][0] * a + DIRS[d][1] * lane, z + DIRS[d][1] * a - DIRS[d][0] * lane]; // lane: to the driver's left
    const line = (a, b) => {
      const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]));
      for (let k = 1; k <= n; k++) this.pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    };
    const start = at(AVE[this.i], STR[this.j], this.d, 12, o),
      end = at(AVE[i], STR[j], this.d, -12, o),
      out = at(AVE[i], STR[j], nd, 12, nl);
    if (!this.pts.length) this.pts.push(start);
    line(this.pts[this.pts.length - 1], end);
    // corner: a curve through the point where the two lanes meet
    let c;
    if (nd === this.d) c = [(end[0] + out[0]) / 2, (end[1] + out[1]) / 2];
    else c = DIRS[this.d][0] ? [out[0], end[1]] : [end[0], out[1]];
    let prev = end;
    for (let k = 1; k <= 14; k++) {
      const t = k / 14,
        q = [0, 1].map(a => (1 - t) ** 2 * end[a] + 2 * t * (1 - t) * c[a] + t * t * out[a]);
      line(prev, q);
      prev = q;
    }
    this.i = i;
    this.j = j;
    this.d = nd;
    this.lane = nl;
  }
  place() {
    while (this.pts.length - this.p < 80) this.extend();
    while (this.p > 40) {
      this.pts.shift();
      this.p--;
    }
    const k = Math.floor(this.p),
      f = this.p - k,
      a = this.pts[k],
      b = this.pts[k + 1];
    let m = 3;
    while (hypot(this.pts[k + m][0] - a[0], this.pts[k + m][1] - a[1]) < 0.5) m++;
    const c = this.pts[k + m];
    this.h = atan2(c[0] - a[0], a[1] - c[1]);
    this.x = a[0] + (b[0] - a[0]) * f + cos(this.h) * this.off;
    this.z = a[1] + (b[1] - a[1]) * f + sin(this.h) * this.off;
  }
  step(dt, cars) {
    if ((this.t -= dt) <= 0) {
      const r = rnd();
      this.mood = r < 0.6 ? 'drive' : r < 0.72 ? 'stop' : r < 0.82 ? 'block' : 'ram';
      this.t = this.mood === 'drive' ? 10 + rnd() * 25 : this.mood === 'ram' ? 6 + rnd() * 8 : 5 + rnd() * 30;
      this.cruise = 8 + rnd() * 22;
      this.prey = null;
    }
    let want = this.cruise || 14,
      aim = 0;
    if (this.mood === 'stop') want = 0;
    if (this.mood === 'block') {
      // stop in the middle of the next crossing
      const near = hypot(this.x - AVE.reduce((a, b) => (abs(b - this.x) < abs(a - this.x) ? b : a)), this.z - STR.reduce((a, b) => (abs(b - this.z) < abs(a - this.z) ? b : a)));
      if (near < 6) want = 0;
    }
    if (this.mood === 'ram') {
      if (!this.prey?.on) this.prey = cars.filter(t => t.on).sort((a, b) => hypot(a.cs.x - this.x, a.cs.z - this.z) - hypot(b.cs.x - this.x, b.cs.z - this.z))[0];
      const t = this.prey;
      if (t && hypot(t.cs.x - this.x, t.cs.z - this.z) < 30) {
        const side = (t.cs.x - this.x) * cos(this.h) + (t.cs.z - this.z) * sin(this.h);
        aim = max(-9, min(9, this.off + side));
        want = 22;
      }
    } else if (this.mood === 'drive') {
      // a sensible driver most of the time: brakes for what is straight ahead
      for (const t of cars)
        if (t.on) {
          const dx = t.cs.x - this.x,
            dz = t.cs.z - this.z,
            f = dx * sin(this.h) - dz * cos(this.h),
            s = dx * cos(this.h) + dz * sin(this.h);
          if (f > 0 && f < 30 && abs(s) < 2) want = min(want, max(0, (f - 8) * 0.8));
        }
    }
    this.off += max(-4 * dt, min(4 * dt, aim - this.off));
    this.v += max(-9 * dt, min(5 * dt, want - this.v));
    this.p = max(0, this.p + this.v * dt);
    this.place();
  }
}

// ---------- the fake campaign ----------
function world() {
  const group = () => ({
    visible: false,
    x: 0,
    z: 0,
    a: 0,
    position: {
      set(x, y, z) {
        this.x = x;
        this.z = z;
      },
    },
    rotation: {
      set(x, y) {
        this.y = y;
      },
    },
  });
  const traffic = Array.from({ length: 13 }, (_, k) => {
    const [length, width, a, b, name, mass] = TYPES[k % TYPES.length];
    return { ty: { name, mass, length, width, kmh: [a, b] }, o: { group: group(), update() {} }, on: false, s: 0, lat: 0, v: 0, dir: 1, len: length };
  });
  const cam = { position: { x: 0, y: 2.5, z: 0 }, matrixWorld: { elements: new Array(16).fill(0) } },
    stats = { near: 0, horn: 0, whoosh: 0, hits: 0 },
    body = new Body({ mass: 1300, gears: [15, 25, 35, 45, 55], nitro: 0, redline: 7500 }, 1.7, 4.4);
  const camp = {
    mode: 'roam',
    ev: null,
    hideouts: { lying: [], slot: () => null }, // nothing lies across a street here (js/hideouts-world.js)
    body,
    E: {
      S: { road: 'kuramae', t: 0, rain: 0, di: 3 },
      traffic,
      rig: { cam },
      P: { horn: () => stats.horn++, whoosh: () => stats.whoosh++ },
    },
    crash: () => stats.hits++,
    jump: {}, // nobody has jumped into another car
    bump: Campaign.prototype.bump,
    drop: Campaign.prototype.drop,
    feat: () => stats.near++,
  };
  return { camp, traffic, cam, body, stats };
}
/** which road the player is on, as the game would have it */
function seat(P, body, S, cam) {
  let best, bd;
  for (const R of CITY) {
    const c = R.cross[0],
      a = R.path.at(c.s),
      s = c.s + (P.x - a.x) * sin(a.a) - (P.z - a.z) * cos(a.a),
      lat = (P.x - a.x) * cos(a.a) + (P.z - a.z) * sin(a.a);
    if (s < -20 || s > R.len + 20) continue;
    const q = abs(lat) - abs(cos(P.h - a.a)) * 3 + (R.id === S.road ? -1 : 0);
    if (abs(lat) < 14 && (best === undefined || q < bd)) {
      bd = q;
      best = { R, s, lat, a: a.a };
    }
  }
  best ||= { R: N.ROAD[S.road], s: body.s, lat: body.lat, a: N.ROAD[S.road].path.at(body.s).a };
  S.road = best.R.id;
  body.s = best.s;
  body.lat = best.lat;
  body.psi = P.h - best.a;
  body.u = P.v;
  body.w = 0;
  body.r = 0;
  const fx = sin(P.h),
    fz = -cos(P.h);
  cam.position.x = P.x - fx * 6;
  cam.position.z = P.z - fz * 6;
  cam.matrixWorld.elements[8] = -fx;
  cam.matrixWorld.elements[10] = -fz;
  return best;
}

const total = {
  steps: 0,
  cars: 0,
  close: 0,
  nan: 0,
  red: 0,
  amber: 0,
  line: 0,
  overlap: 0,
  overlapPlayer: 0,
  offRoad: 0,
  offHit: 0,
  still: 0,
  front: 99,
  stillFree: 0,
  spawn: 0,
  drop: 0,
  popSpawn: [],
  popDrop: [],
  turns: 0,
  ms: [],
  near: 0,
  horn: 0,
  whoosh: 0,
  hits: 0,
};
for (let seed = 1; seed <= SEEDS; seed++) {
  rnd = mulberry(seed * 977);
  Math.random = mulberry(seed * 31 + 7);
  const { camp, traffic, cam, body, stats } = world(),
    { S } = camp.E,
    P = new Player(),
    prev = traffic.map(() => ({})),
    pairs = new Set(),
    offs = new Set();
  P.place();
  const here = seat(P, body, S, cam);
  for (let step = 0; step < MIN * 3600; step++) {
    S.t += DT;
    P.step(DT, traffic);
    const at = seat(P, body, S, cam),
      was = [body.s, body.lat, body.u, body.w];
    const t0 = performance.now();
    cityTraffic(camp, DT);
    total.ms.push(performance.now() - t0);
    // what the bumps did to the player
    const ds = body.s - was[0],
      dl = body.lat - was[1];
    if (ds || dl) {
      const fx = sin(at.a),
        fz = -cos(at.a),
        x = ds * fx - dl * fz,
        z = ds * fz + dl * fx;
      P.off = max(-10, min(10, P.off + x * cos(P.h) + z * sin(P.h)));
      P.p = max(0, P.p + x * sin(P.h) - z * cos(P.h));
      P.v = max(-5, min(40, body.along() * cos(body.psi) + body.across() * sin(body.psi)));
      P.place();
    }
    const eye = { x: cam.position.x, z: cam.position.z, fx: sin(P.h), fz: -cos(P.h) };
    total.steps++;
    const boxes = [];
    traffic.forEach((t, k) => {
      const p = prev[k];
      if (t.on !== !!p.on) {
        const R = N.ROAD[t.road],
          g = t.o.group,
          x = t.on ? g.position.x : p.x,
          z = t.on ? g.position.z : p.z,
          sight = inSight(x, z, eye, R, t.s),
          d = hypot(x - eye.x, z - eye.z);
        total[t.on ? 'spawn' : 'drop']++;
        if (sight) total[t.on ? 'popSpawn' : 'popDrop'].push(Math.round(d));
        if (sight && VERBOSE) console.log('pop', t.on, seed, step, k, t.road, t.s.toFixed(0), x.toFixed(0), z.toFixed(0), 'eye', eye.x.toFixed(0), eye.z.toFixed(0), eye.fx.toFixed(2), eye.fz.toFixed(2), d | 0);
      }
      if (!t.on) {
        prev[k] = {};
        return;
      }
      total.cars++;
      if (hypot(t.cs.x - P.x, t.cs.z - P.z) < 150) total.close++;
      const g = t.o.group,
        h = -g.rotation.y,
        x = g.position.x,
        z = g.position.z,
        R = N.ROAD[t.road];
      if (![t.s, t.lat, t.v, x, z, h].every(Number.isFinite)) total.nan++;
      const hurt = t.struck > 0 || t.stun > 0 || abs(t.yaw) > 0.05;
      boxes.push({ k, t, x, z, h, hurt });
      // stop lines
      let front = null,
        J = null;
      for (const c of R.cross) {
        const d = (c.s - t.s) * t.dir - t.len / 2;
        if (d > -t.len - 14 && d < 40 && (front === null || d < front)) {
          front = d;
          J = c.j;
        }
      }
      if (J && p.on && p.J === J && p.road === t.road && p.front > LINE - 0.4 && front <= LINE - 0.4 && J.lights && !hurt) {
        const light = N.signal(J, R.axis, S.t);
        if (light === 'stop') {
          total.red++;
          if (VERBOSE) console.log('red', seed, step, k, t.road, J.id, t.v.toFixed(1));
        } else if (light === 'amber') total.amber++;
        total.line++;
      }
      if (p.arc && !t.cs.arc) total.turns++;
      // standing
      const stopped = abs(t.v) < 0.3;
      p.still = stopped ? (p.still || 0) + DT : 0;
      if (stopped && J && J.lights && !hurt && p.on && front > 14 && front < 24 && N.signal(J, R.axis, S.t) === 'stop') total.front = min(total.front, front);
      if (VERBOSE && stopped && J && J.lights && !hurt && front > 12 && front < 17 && N.signal(J, R.axis, S.t) === 'stop' && !p.low) (p.low = true), console.log('low', seed, step, k, t.road, front.toFixed(1), t.struck, t.cs.lock, t.cs.arc, t.cs.m.turn);
      const red = J && J.lights && front > 16 && front < 24 && N.signal(J, R.axis, S.t) !== 'go';
      let blocked = false;
      if (stopped) {
        const fx = sin(h),
          fz = -cos(h);
        for (const o of traffic)
          if (o !== t && o.on) {
            const dx = o.cs.x - x,
              dz = o.cs.z - z,
              f = dx * fx + dz * fz;
            if (f > 0 && f < (t.len + o.len) / 2 + 9 && abs(dx * -fz + dz * fx) < 5) blocked = true;
          }
        const dx = P.x - x,
          dz = P.z - z;
        if (hypot(dx, dz) < t.len / 2 + 12) blocked = true;
      }
      p.free = stopped && !red && !blocked && !hurt && hypot(P.x - x, P.z - z) > 40 ? (p.free || 0) + DT : 0;
      total.still = max(total.still, p.still);
      if (VERBOSE && p.still > 60 && !p.long) {
        p.long = true;
        console.log('long', seed, step, k, t.road, t.s.toFixed(0), 'player', P.mood, P.v.toFixed(1), hypot(P.x - x, P.z - z).toFixed(0), t.cs.next, t.cs.lock);
      }
      if (!stopped) p.long = false;
      if (VERBOSE && p.free > 6 && !p.said) {
        const q = traffic.filter(o => o.on && o !== t && hypot(o.cs.x - x, o.cs.z - z) < 40).map(o => [traffic.indexOf(o), o.road, o.s | 0, o.lat.toFixed(1), o.v.toFixed(1), o.cs.lock, o.cs.next, o.cs.m.turn].join(' '));
        console.log('near', q, 'player', P.x.toFixed(0), P.z.toFixed(0), x.toFixed(0), z.toFixed(0), t.cs.next, t.cs.m.turn, t.stun);
        p.said = true;
        console.log('stuck', seed, step, k, t.road, t.s.toFixed(1), t.lat.toFixed(1), t.dir, J?.id, front?.toFixed(1), t.cs.lock, t.cs.arc);
      }
      if (!p.free) p.said = false;
      total.stillFree = max(total.stillFree, p.free);
      // kerbs: every corner on a road
      const c = cos(h),
        s = sin(h);
      let worst = -9;
      for (const a of [-0.5, 0.5])
        for (const b of [-0.5, 0.5]) worst = max(worst, off(x + s * a * t.len + c * b * t.wid, z - c * a * t.len + s * b * t.wid, R, t.s));
      if (worst > 0.15) {
        if (!offs.has(k)) {
          total[hurt ? 'offHit' : 'offRoad']++;
          if (VERBOSE) console.log('off', seed, step, k, t.road, t.s.toFixed(1), t.lat.toFixed(2), t.len, worst.toFixed(2), t.cs.arc, t.cs.m.turn, hurt);
        }
        offs.add(k);
      } else offs.delete(k);
      Object.assign(p, { on: true, x, z, front, J, road: t.road, arc: t.cs.arc });
    });
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i],
          b = boxes[j],
          key = a.k * 100 + b.k;
        if (boxGap(a.x, a.z, a.h, a.t.len / 2, a.t.wid / 2, b.x, b.z, b.h, b.t.len / 2, b.t.wid / 2) < -0.1) {
          if (!pairs.has(key)) {
            const hurt = a.hurt || b.hurt;
            total[hurt ? 'overlapPlayer' : 'overlap']++;
            if (VERBOSE && !hurt)
              console.log('overlap', seed, step, a.k, b.k, a.t.road, a.t.s.toFixed(0), a.t.lat.toFixed(1), a.t.lane, a.t.dir, a.t.stun.toFixed(1), a.t.struck, a.t.cs.m.turn, a.t.cs.arc, a.t.v.toFixed(1), '|', b.t.road, b.t.s.toFixed(0), b.t.lat.toFixed(1), b.t.lane, b.t.dir, b.t.struck, b.t.cs.m.turn, b.t.cs.arc, b.t.v.toFixed(1));
          }
          pairs.add(key);
        } else pairs.delete(key);
      }
  }
  for (const k in stats) total[k] += stats[k];
  // clearing: near ones first, then all
  clearCity(camp, 60);
  if (traffic.some(t => t.on && hypot(t.cs.x - P.x, t.cs.z - P.z) < 58)) console.log('FAIL clearCity(r)');
  clearCity(camp);
  if (traffic.some(t => t.on)) console.log('FAIL clearCity()');
  // a car carried over from the ring by a swap: only road, s, lat, v, dir set
  S.road = 'hibiya';
  body.place(200, -5.4, 10);
  const t = traffic[1];
  delete t.cs;
  Object.assign(t, { on: true, road: 'hibiya', s: 260, lat: -2.1, lane: -2.1, v: 14, dir: 1, own: 15 });
  for (let i = 0; i < 1200; i++) {
    S.t += DT;
    cityTraffic(camp, DT);
    if (t.on && !Number.isFinite(t.s + t.lat + t.v)) total.nan++;
  }
  console.log(`seed ${seed} done; carried-over car ${t.on ? `at ${t.road} ${t.s.toFixed(0)}` : 'dropped'}`);
  // modes without traffic
  clearCity(camp);
  for (const m of ['show', 'grid']) {
    camp.mode = m;
    for (let i = 0; i < 300; i++) cityTraffic(camp, DT);
    if (traffic.some(t => t.on)) console.log('FAIL spawned in', m);
  }
}
// ---------- set pieces on Chuo-dori, between Harumi-dori and Sotobori-dori (the player heads north unless said) ----------
function scene(cars, psi, v) {
  const w = world(),
    { S } = w.camp.E,
    road = N.ROAD.chuo,
    s = 130,
    feats = [];
  Math.random = mulberry(5);
  S.road = 'chuo';
  w.body.place(s, -5.4, v, psi);
  w.camp.feat = n => feats.push(n);
  cars.forEach(([ds, lat, dir, cv, type = 0], i) => {
    const t = w.traffic[type + 6 * i];
    Object.assign(t, { on: true, road: 'chuo', s: s + ds, lat, lane: lat, v: cv * dir, own: cv, dir });
  });
  w.camp.ev = { traffic: 0 }; // no others
  const run = (sec, each) => {
    for (let i = 0; i < sec * 60; i++) {
      S.t += DT;
      each?.(w.body);
      const p = road.path.at(w.body.s),
        e = w.cam.matrixWorld.elements;
      w.cam.position.x = p.x + w.body.lat;
      w.cam.position.z = p.z + 6;
      e[10] = 1;
      cityTraffic(w.camp, DT);
    }
  };
  return { ...w, run, feats, s };
}
const say = (name, ok, info) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${info}`);
{
  const w = scene([[30, -2.1, 1, 8]], 0, 35);
  w.run(2, b => ((b.s += 35 * DT), (b.lat = -4.1), (b.u = 35), (b.w = 0)));
  say('near miss past a car', w.feats.includes('Near miss'), `${w.feats} whoosh ${w.stats.whoosh}`);
}
{
  const w = scene([[60, -2.1, -1, 12]], 0, 30);
  w.run(2, b => ((b.s += 30 * DT), (b.lat = -4.1), (b.u = 30), (b.w = 0)));
  say('near miss head-on', w.feats.includes('Near miss, head-on'), `${w.feats}`);
}
{
  const w = scene([[-30, -5.4, 1, 14]], 0, 0);
  w.run(8, b => (b.u = b.w = 0));
  const t = w.traffic[0];
  say('queues behind a stopped player', t.on && t.s < w.s - 4 && abs(t.v) < 0.1, `gap ${(w.s - t.s - (t.len + 4.4) / 2).toFixed(1)} m`);
}
for (const [name, place, vel, psi] of [
  ['rear-ended by the player', [-6, -5.4], [25, 0], 0],
  ['T-boned by the player', [0, -2.1], [0, 20], Math.PI / 2],
  ['hit head-on', [7, -5.4], [25, 0], 0],
]) {
  const w = scene([[20, -5.4, 1, 0.01, name[0] === 'h' ? 0 : 5]], psi, 0),
    t = w.traffic.find(t => t.on),
    b = w.body;
  w.run(1 / 60);
  t.s = w.s;
  t.cs.s = t.s;
  t.lat = -2.1;
  t.lane = -5.4;
  b.place(w.s + (psi ? 0 : name === 'hit head-on' ? -6 : -10), psi ? -7 : -2.1, vel[psi ? 1 : 0], psi);
  let worst = 0,
    stun = 0;
  w.run(3, () => {
    b.s += b.along() * DT;
    b.lat = max(-7, min(7, b.lat + b.across() * DT));
    stun = max(stun, t.stun);
    worst = max(worst, abs(t.lat) + (abs(cos(t.yaw)) * t.wid + abs(sin(t.yaw)) * t.len) / 2);
  });
  say(name, stun > 0 && worst < 7.8 && w.stats.hits > 0, `car moved to s+${(t.s - w.s).toFixed(1)} lat ${t.lat.toFixed(1)}, furthest side ${worst.toFixed(2)} m`);
}

const ms = total.ms.sort((a, b) => a - b),
  list = a => (a.length ? `${a.length} (${min(...a)} to ${max(...a)} m)` : '0');
console.log(`simulated ${((total.steps * DT) / 60).toFixed(1)} min, ${SEEDS} seeds; average cars on ${(total.cars / total.steps).toFixed(1)}, within 150 m of the player ${(total.close / total.steps).toFixed(1)}
NaN ${total.nan}
stop lines crossed ${total.line} (signalled), on amber ${total.amber}, on red ${total.red}; turns completed ${total.turns}
overlapping pairs ${total.overlap}; involving a car the player had hit ${total.overlapPlayer}
cars over the kerb ${total.offRoad}; after a player hit ${total.offHit}
closest a car stood to a crossing on red: ${total.front.toFixed(1)} m (zebra ends at 16.4)
longest standstill ${total.still.toFixed(1)} s; with no red or car ahead, player over 40 m off ${total.stillFree.toFixed(1)} s
spawned ${total.spawn}, in sight ${list(total.popSpawn)}; dropped ${total.drop}, in sight ${list(total.popDrop)}
near misses ${total.near}, whooshes ${total.whoosh}, horns ${total.horn}, player impacts ${total.hits}
ms per step: mean ${(ms.reduce((a, b) => a + b) / ms.length).toFixed(3)}, p99 ${ms[(ms.length * 0.99) | 0].toFixed(3)}, max ${ms[ms.length - 1].toFixed(2)}`);
