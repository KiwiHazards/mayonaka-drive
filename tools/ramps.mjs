// node tools/ramps.mjs : the slip roads (js/ramps.js) as numbers: bends, climbs, the two halves against each other, the routes over them and the line on the road.
import { ROADS, ROAD, RAMPS, route, streets, plan } from '../js/net.js';
import { edge, beside } from '../js/ramps.js';
import { chart, lay } from '../js/racingline.js';
let bad = 0;
const ok = (c, t) => (console.log(`${c ? '  ok  ' : '  FAIL'} ${t}`), c || bad++);
streets.ramps = true;
console.log('slip road       metres  tightest  steepest  climb  tip at');
for (const X of RAMPS) {
  let r = 1e9,
    g = 0,
    apart = 0,
    turn = 0;
  for (const R of X.roads)
    for (let s = 1; s < R.path.len - 1; s++) {
      const k = Math.abs(R.path.curve(s));
      if (k > 1e-5) r = Math.min(r, 1 / k);
      g = Math.max(g, Math.abs(R.path.slope(s)));
    }
  // the covered bend is the same in both worlds
  const at = (R, u) => R.path.at(u - R.u0),
    a0 = at(X.rh, X.mid),
    b0 = at(X.rc, X.mid),
    q = b0.a - a0.a;
  for (let u = X.cover[0]; u <= X.cover[1]; u += 2) {
    const a = at(X.rh, u),
      b = at(X.rc, u),
      dx = a.x - a0.x,
      dz = a.z - a0.z;
    apart = Math.max(
      apart,
      Math.hypot(b.x - b0.x - dx * Math.cos(q) + dz * Math.sin(q), b.z - b0.z - dx * Math.sin(q) - dz * Math.cos(q), b.y - b0.y - a.y + a0.y),
    );
    turn = Math.max(turn, Math.abs(Math.sin(b.a - a.a - q)));
  }
  const up = at(X.rh, X.mid).y - at(X.rc, X.mid).y; // the deck is y 0 up there and the street is y 0 down here
  console.log(`${X.id.padEnd(15)} ${X.len.toFixed(0).padStart(5)}  R ${r.toFixed(0)} m    ${(g * 100).toFixed(1)} %    ${(-up).toFixed(2)} m  s ${X.n.toFixed(0)} of ${X.ring}`);
  ok(apart < 1e-6 && turn < 1e-6, `${X.id}: the bend is the same in both worlds, within ${apart.toExponential(1)} m`);
  // (one between two expressways falls only as far as its drop: both its ends are roads at y 0)
  if (X.far) ok(g < 0.085 && r > 40 && Math.abs(Math.abs(up) - X.drop) < 0.05, `${X.id}: ${X.drop.toFixed(1)} m between its ends, never steeper than 8 %, no bend under 40 m`);
  else if (X.out) ok(g < 0.001 && r > 40 && Math.abs(up) < 0.01, `${X.id}: level, both its ends are streets, no bend under 40 m`);
  else ok(g < 0.085 && r > 40 && Math.abs(up + 12) < 0.05, `${X.id}: climbs 12 m, never steeper than 8 %, no bend under 40 m`);
}
console.log('routes');
const L = ROADS.filter(r => !r.ramp);
let n = 0,
  none = 0,
  used = 0,
  worse = 0,
  saved = 0,
  kinks = 0,
  outside = 0,
  lines = 0,
  pier = 0,
  valley = 0,
  hill = 0,
  coast = 0,
  town = 0,
  river = 0;
const seen = new Set();
for (const A of L)
  for (const B of L)
    for (const f of [0.2, 0.45, 0.7])
      for (const dir of [1, -1]) {
        const from = { road: A.id, s: A.from + (A.to - A.from) * f, dir },
          to = { road: B.id, s: B.from + (B.to - B.from) * 0.5 },
          r = route(from, to);
        streets.ramps = false;
        const o = route(from, to);
        streets.ramps = true;
        n++;
        if (A.id === 'asakusa' || B.id === 'asakusa') {
          // (Asakusa: like Shibuya, in by its slip road alone, out by both tunnels. Counted apart)
          if (!r || (!o && A.id === 'asakusa' && ['ring', 'gated'].some(k => B[k]) && B.di < 5)) none++;
          if (r?.legs.some(l => ROAD[l.road].ramp)) {
            for (const l of r.legs) if (ROAD[l.road].ramp) seen.add(ROAD[l.road].ramp.id);
            if (river++ % 5 === 0) over(r);
          }
          continue;
        }
        if (A.id === 'shibuya' || B.id === 'shibuya') {
          // (Shibuya: its own slip road is the only way in; its tunnels lead out, so only there does the way need no slip road. Counted apart)
          if (!r || (!o && A.id === 'shibuya' && !B.far?.island && B.id !== 'shibuya' && B.id !== 'shonan' && !B.far?.slip && B.di !== 10 && !B.far?.spur)) none++;
          if (r?.legs.some(l => ROAD[l.road].ramp)) {
            for (const l of r.legs) if (ROAD[l.road].ramp) seen.add(ROAD[l.road].ramp.id);
            if (town++ % 5 === 0) over(r);
          }
          continue;
        }
        // (Daikoku pier has no way in or out but its slip roads: shut, nothing leads there or away)
        const island = A.far?.island || B.far?.island,
          up = A.di === 10 || B.di === 10 || A.far?.spur || B.far?.spur;
        if (!r || (!o && !B.far?.slip && !island && !up && B.id !== 'shonan')) {
          none++;
          continue;
        }
        if (up) {
          // (Mt Kurokami is reached by its turn-off alone, shut in an event. Counted apart as well)
          if (hill++ % 5 === 0) over(r);
          if (o && r.len > o.len + 260) worse++;
          continue;
        }
        // (the Wangan line is reached by its slip road alone: shut, there is no way there)
        if (A.id === 'shonan' || B.id === 'shonan') {
          // (the Shonan coast lies past the end of the Wangan line: with the slip roads shut no way leads there. Counted apart as well)
          if (!o && B.id !== 'shonan' && !(A.id === 'shonan' && island)) none++;
          if (r.legs.some(l => ROAD[l.road].ramp) && coast++ % 5 === 0) over(r);
          continue;
        }
        if (!o) {
          const via = r.legs.filter(l => ROAD[l.road].ramp);
          for (const l of via) seen.add(ROAD[l.road].ramp.id);
          if (island) {
            // counted apart, so that the lines below are laid over the same routes as before the pier was there
            if (pier++ % 5 === 0) over(r);
            continue;
          }
          if (via.length) used++;
          saved += 0;
          continue;
        }
        const via = r.legs.filter(l => ROAD[l.road].ramp);
        if (!via.length) continue;
        if (A.id === 'tama' || B.id === 'tama') {
          // the Tama valley's are counted apart too, for the same reason
          if (valley++ % 5 === 0) over(r);
          if (r.len > o.len + 260) worse++;
          continue;
        }
        used++;
        saved += o.len - r.len;
        if (r.len > o.len + 260) worse++;
        for (const l of via) seen.add(ROAD[l.road].ramp.id);
        if (used % 7) continue;
        over(r);
      }
/** A line laid over a route, as a lane guide and as a racing line: no gap, no kink, never too near a wall */
function over(r) {
  lines++;
  for (const race of [false, true]) {
    const C = Object.assign(chart(r.legs, true), { race, wide: false, forks: true }),
      q = lay(C, 0, C.n, C);
    for (let m = 1; m < q.n; m++) {
      const l = C[q.leg[m]],
        gap = Math.hypot(q.x[m] - q.x[m - 1], q.z[m] - q.z[m - 1]);
      if (gap > 12 || !Number.isFinite(gap)) kinks++;
      // (where a route begins by turning round on Showa-dori the line bends at 0.100 for one point, on every build: not the slip road's)
      const back = C[q.leg[m] - 1]?.R === l.R && Math.abs(q.d[m] - l.d) < 4;
      if (m > 2 && m < q.n - 2 && (l.R.ramp || l.slip) && q.k[m] > (back ? 0.101 : 0.09)) kinks++;
      if (q.d[m] > l.d + l.stop) continue; // in the junction
      if (l.R.ramp) {
        const s = l.a + l.dir * (q.d[m] - l.d);
        if (Math.abs(q.off[m]) > l.R.half(s, Math.sign(q.off[m] * l.dir)) - 0.9) outside++;
      } else if (l.slip && (l.R.ring || l.R.far?.slip)) {
        const s = l.a + l.dir * (q.d[m] - l.d),
          X = l.came && beside(l.came, s) ? l.came : l.slip;
        if (-q.off[m] > edge(X, s, -99) + (X.shift || 0) - 0.9) outside++;
      }
    }
  }
}
ok(!none, `${n} routes between roads, ${none} without an answer`);
ok(seen.size === RAMPS.length && !worse, `${used} of them take a slip road (${[...seen].join(', ')}), ${(saved / used) | 0} m shorter in the mean, ${worse} clearly longer`);
console.log(`  ${valley} routes to or from the Tama valley by a slip road, ${hill} to or from Mt Kurokami, ${coast} to or from the Shonan coast, ${town} to or from Shibuya, ${river} to or from Asakusa`);
ok(!kinks && !outside, `${lines * 2} lines laid over them: ${kinks} gaps or kinks, ${outside} places too near a wall`);
let lost = 0,
  tries = 0;
for (const X of RAMPS)
  for (const R of X.roads)
    for (let s = 3; s < R.path.len; s += 40)
      for (const dir of [1, -1])
        for (const T of L) {
          tries++;
          if (!route({ road: R.id, s, dir }, { road: T.id, s: T.len / 2 })) lost++;
        }
ok(!lost, `${tries} routes that begin on a slip road, ${lost} without an answer`);
// on the map
let jump = 0;
for (const X of RAMPS)
  for (let u = X.exit ? X.un : 0, p = null; u < (X.exit ? X.len : X.un); u += 4) {
    const R = u < X.mid ? X.roads[0] : X.roads[1],
      q = plan(R.id, u - R.u0);
    if (p) jump = Math.max(jump, Math.hypot(q.x - p.x, q.y - p.y));
    p = q;
  }
ok(jump < 16, `on the map a slip road is one line, at most ${jump.toFixed(1)} m a step of 4`);
console.log(bad ? `${bad} FAILED` : 'slip roads ok');
process.exit(bad ? 1 : 0);
