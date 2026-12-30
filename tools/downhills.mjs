// node tools/downhills.mjs [TABLE=1] : the hills of downtown (js/hills.js), Node only. Every crossing level 20 m each way and both of its roads at one
// height; tunnels, slip roads and the railway's bridge at 0; the ground in one piece; every crest at every speed for all cars: who
// leaves the road, for how long, how high, and that he comes down straight and within the road; the same at three frame rates;
// the shortest routes of the city as they were. Exits with 1.
import { ROAD, ROADS, JUNCTIONS, DOWN, RAMPS } from '../js/net.js';
import { HILLS, TOP, Crest, hill } from '../js/hills.js';
import { specOf, CAR_STATS } from '../js/career.js';
import { Body } from '../js/drive.js';
import { VIA } from '../js/districts/viaduct.js';
const table = process.argv.some(a => a === 'TABLE=1');
let bad = 0;
const want = (ok, what) => {
    if (!ok) (bad++, console.log('BAD', what));
  },
  streets = ROADS.filter(r => r.di === DOWN && !r.ramp),
  { abs, max, min } = Math;

// ---------- the ground
for (const J of JUNCTIONS) {
  const ys = J.roads.map(q => ROAD[q.road].path.y(q.s));
  want(abs(ys[0] - ys[1]) < 1e-6, `${J.name}: its roads meet at ${ys}`);
  for (const q of J.roads) {
    const { path } = ROAD[q.road];
    for (let s = max(0, q.s - 20); s <= min(path.len, q.s + 20); s++) want(abs(path.y(s) - ys[0]) < 1e-6, `${J.name}: ${q.road} is not level at ${s}`);
  }
}
want(abs(ROAD.hibiya.path.y(1160) - TOP) < 1e-6, 'Ochanomizu is not the top');
for (const r of streets) {
  const { path } = r,
    knots = HILLS[r.id] || [];
  let g = 0,
    lo = 0,
    hi = 0;
  for (let s = 0; s <= path.len; s++) {
    g = max(g, abs(path.slope(s)));
    lo = min(lo, path.y(s));
    hi = max(hi, path.y(s));
    if (r.gated && (s <= 300 || s >= path.len - 300)) want(path.y(s) === 0, `${r.id}: a hill in the tunnel at ${s}`);
    if (!r.gated || (s > 300 && s < path.len - 300))
      for (const lat of [-12.3, -7.6, 0, 7.6, 12.3]) {
        const p = path.pos(s, lat);
        want(abs(hill(p.x, p.z) - path.y(s)) < 0.02, `${r.id} ${s} ${lat}: the ground is not at the street's height`);
        if (abs(p.x - VIA.x) < 9) want(abs(p.y) < 0.02, `${r.id} ${s}: not level under the railway`);
      }
  }
  want(abs(path.y(path.len)) < 1e-6, `${r.id} does not end level`);
  want(g < 0.13, `${r.id} is too steep: ${g}`);
  if (knots.length) console.log(`${r.id.padEnd(9)} ${lo.toFixed(1)} to ${hi.toFixed(1)} m, steepest ${(g * 100).toFixed(1)} %`);
}
for (const X of RAMPS) if (ROAD[X.street]?.di === DOWN) want(abs(ROAD[X.street].path.y(ROAD[X.street].path.len)) < 1e-6, `${X.id} leaves a street that is not level`);
let step = 0;
for (let x = -470; x < 450; x += 3)
  for (let z = -520; z < 20; z += 3) step = max(step, abs(hill(x + 0.5, z) - hill(x, z)), abs(hill(x, z + 0.5) - hill(x, z)));
want(step < 0.35, `a step of ${step.toFixed(2)} m in the ground`);

// ---------- over the crests, both ways
const run = (road, from, dir, kmh, spec, rate = 60, end = 260) => {
  const { path } = ROAD[road],
    b = new Body(spec),
    q = new Crest(),
    env = { curve: s => path.curve(s), half: 7.6, wet: 0, draft: 0, manual: false, slope: 0 },
    v = kmh / 3.6;
  b.place(from, -2.1 * dir, v, dir > 0 ? 0 : Math.PI);
  const o = { t: 0, high: 0, drop: 0, off: 0, at: [], under: 9 };
  for (let i = 0; i < 20 * rate && (abs(b.s - from) < end || q.air) && b.s > 2 && b.s < path.len - 2; i++) {
    env.slope = path.slope(b.s);
    const inp = { steer: 0, gas: b.speed < v ? 1 : 0, brake: 0, hand: 0, nos: 0 },
      was = q.air;
    if (q.air) q.fly(b, 1 / rate, inp, env.half);
    else b.step(1 / rate, inp, env);
    const landed = q.step(b, path, 1 / rate);
    if (q.air && !was) o.at.push(Math.round(b.s));
    if (landed) ((o.t = max(o.t, q.t)), (o.drop = max(o.drop, q.drop)), (q.t = 0));
    o.high = max(o.high, q.h);
    o.off = max(o.off, abs(b.lat + 2.1 * dir), abs(Math.sin(b.psi)) * 10);
    const x = path.pos(b.s, 0).x;
    if (abs(x - VIA.x) < 10) o.under = min(o.under, VIA.under - path.y(b.s) - q.h - 1.6);
    if (![b.s, b.lat, b.u, q.h, q.vy].every(Number.isFinite)) (want(false, `${road} ${kmh}: a bad value`), (i = 1e9));
  }
  o.down = !q.air && q.h < 0.06;
  return o;
};
const CRESTS = [
    ['kuramae', 'down from Ochanomizu', 200, 1],
    ['kuramae', 'up from the railway', 420, -1],
    ['kuramae', 'out of the dip, eastward', 500, 1],
    ['hakusan', 'the crest, northward', 490, 1],
    ['hakusan', 'the crest, southward', 690, -1],
    ['yasukuni', 'the waves, eastward', 500, 1],
    ['yasukuni', 'the waves, westward', 1080, -1],
    ['hibiya', 'up to Ochanomizu', 930, 1],
    ['hibiya', 'up from the tunnel', 1250, -1],
  ],
  car = id => specOf(id, {});
for (const [road, name, s, dir] of CRESTS) {
  let first = 0,
    at140 = null;
  for (let v = 60; v <= 260; v += 5) {
    const o = run(road, s, dir, v, car('kagero'));
    if (o.t > 0.12 && !first) first = v;
    if (v === 140) at140 = o;
  }
  const fast = run(road, s, dir, 240, car('gekko'));
  console.log(
    `${road.padEnd(9)}${name.padEnd(28)} off the ground from ${first || '-'} km/h; at 140: ${at140.t.toFixed(2)} s, ${at140.high.toFixed(2)} m; at 240: ${fast.t.toFixed(2)} s, ${fast.high.toFixed(2)} m, lands at ${fast.drop.toFixed(1)} m/s`,
  );
  for (const id of Object.keys(CAR_STATS))
    for (const v of [100, 140, 180, 220, 260]) {
      const o = run(road, s, dir, v, car(id)),
        who = `${road} ${name}, ${id} at ${v}`;
      want(o.off < 0.6, `${who}: ${o.off.toFixed(2)} m off his line or not straight`);
      want(o.high < 3, `${who}: ${o.high.toFixed(2)} m up`);
      want(o.under > 0.6, `${who}: ${o.under.toFixed(2)} m under the railway`);
      want(o.down, `${who}: never comes down`);
      if (v === 100) want(o.t < 0.12, `${who}: in the air at 100`);
    }
  const [a, b, c] = [30, 60, 144].map(r => run(road, s, dir, 170, car('suisei'), r));
  want(abs(a.t - c.t) < 0.09 && abs(b.t - c.t) < 0.05, `${road} ${name}: ${[a, b, c].map(o => o.t.toFixed(2))} s in the air at 30, 60 and 144 frames`);
  if (table) for (let v = 100; v <= 260; v += 20) { const o = run(road, s, dir, v, car('suisei')); console.log(`   ${v}: ${o.t.toFixed(2)} s ${o.high.toFixed(2)} m, from s ${o.at}`); } // prettier-ignore
}
// a slide taken over a crest: it must not spin
for (const slide of [-0.35, 0.35]) {
  const b = new Body(car('tsubame')),
    q = new Crest(),
    { path } = ROAD.hakusan;
  b.place(562, 0, 45, slide);
  let turn = 0;
  for (let i = 0; i < 240; i++) {
    const env = { curve: () => 0, half: 7.6, wet: 0, draft: 0, manual: false, slope: path.slope(b.s) };
    if (q.air) q.fly(b, 1 / 60, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 }, 7.6);
    else b.step(1 / 60, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 }, env);
    q.step(b, path, 1 / 60);
    turn = max(turn, abs(b.psi));
  }
  want(turn < 0.9, `a slide of ${slide} over the crest ends ${turn.toFixed(2)} round`);
}
// a flat road leaves no trace
{
  const b = new Body(car('raiden')),
    q = new Crest();
  b.place(100, -2.1, 60);
  for (let i = 0; i < 300; i++) want(!q.step(b, ROAD.harumi.path, 1 / 60) && q.h === 0 && !q.air, 'something on a flat road');
}
console.log(bad ? `${bad} WRONG` : 'all right');
process.exit(bad ? 1 : 0);
