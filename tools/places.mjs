// node tools/places.mjs : the list of places and the first road of the big map, without a browser (exits with 1).
// The old places keep their numbers and roads; how the Chuo Expressway hangs on the west tunnel; its length, lanes, width,
// height and gradients; its walls and the one across its far end; where the road mirror is on; ways there and back.
import * as N from '../js/net.js';
import * as P from '../js/places.js';
import * as F from '../js/farroad.js';
import * as C from '../js/chuodo.js';
import { Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import { TUN } from '../js/road.js';
let bad = 0;
const ok = (c, m) => {
    if (!c) (bad++, console.log('FAIL', m));
  },
  near = (a, b, e) => Math.abs(a - b) <= e,
  f = (x, n = 1) => x.toFixed(n);

// 1. the list: what has always been there is where it was
const OLD = [
  ['roppongi', 'ring'],
  ['shinjuku', 'ring'],
  ['bay', 'ring'],
  ['downtown', 'city'],
  ['pass', 'pass'],
  ['garage', 'garage'],
];
OLD.forEach(([id, kind], di) => {
  const p = P.PLACES[di];
  ok(p.di === di && p.id === id && p.kind === kind && p.keep, `place ${di} is no longer ${id}`);
  ok(!P.isFar(di) && P.farOf(di) === null, `${id} counts as a far place`);
  ok(N.town(di) === (id === 'garage' ? 3 : di), `town of ${id}`);
});
P.PLACES.forEach((p, i) => ok(p.di === i, `place ${p.id} has number ${p.di} at ${i}`));
ok(P.LOOP === 3 && N.RING.length === 3 && N.RING.every((id, i) => N.ROAD[id].di === i), 'the ring is three districts, 0 to 2');
ok(P.lonely(4) && !P.lonely(0) && !P.lonely(3) && !P.lonely(5), 'who is lonely');
ok(P.homeRoad(3) === 'hibiya' && P.homeRoad(4) === 'pass' && P.homeRoad(5) === 'garage' && P.homeRoad(99) === 'hibiya', 'home roads');
for (const p of P.PLACES) {
  for (const n of p.next) ok(P.PLACES[n].next.includes(p.di), `${p.id} is next to ${P.PLACES[n].id}, but not the other way round`);
  for (const r of p.roads || []) ok(N.ROAD[r]?.di === p.di, `road ${r} of ${p.id}`);
}
for (const R of N.ROADS) if (!R.ramp) ok(P.PLACES[R.di] && (R.di === 3 || P.PLACES[R.di].roads.includes(R.id)), `road ${R.id} belongs to no place`);
ok(P.apart(0, 0) === 0 && P.apart(1, 6) === 1 && P.apart(2, 6) === 2 && P.apart(5, 6) === 2, `apart: ${P.apart(1, 6)} ${P.apart(2, 6)} ${P.apart(5, 6)}`);

// 2. each far place: its join, its road
for (const p of P.FAR) {
  const R = N.ROAD[p.roads[0]],
    far = p.road,
    { path } = far,
    L = path.len,
    J = N.JOINTS.find(j => j.id === p.join.joint);
  ok(R && R.far === far && R.gated !== false, `${p.id} has no road in the network`);
  ok(P.isFar(p.di) && !p.keep && N.remote(R.id), `${p.id} is kept, or not remote`);
  // the tunnel: the same one as every other, so that the change of world is unseen
  let bend = 0;
  for (let s = 5; s <= TUN; s += 5) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200));
  ok(bend < 1e-9, `${p.id}: its tunnels do not curve like the city's (${bend})`);
  let tall = 0,
    wide = 0;
  for (let s = L - TUN; s <= L; s += 5) ((tall = Math.max(tall, Math.abs(path.y(s)), Math.abs(far.grade(s, 0)))), (wide = Math.max(wide, Math.abs(far.half(s) - F.IN_TUNNEL))));
  ok(tall < 1e-9 && wide < 1e-9, `${p.id}: the tunnel to the city is not level or not 7.75 wide (${tall}, ${wide})`);
  for (let s = 0; s <= TUN; s += 5) wide = Math.max(wide, Math.abs(far.half(s) - F.IN_TUNNEL));
  ok(wide < 1e-9, `${p.id}: the far tunnel is not 7.75 wide`);
  if (p.join.by === 'end') {
    ok(J.ends.includes(R.id), `${p.id} does not end at ${J.id}`);
    for (const from of J.starts) {
      const [main, branch] = N.exits(from, -1);
      ok(branch === R.id && main !== R.id, `from ${from} backwards the branch is ${branch}`);
      ok(N.pick(from, -1, 5.4) === R.id && N.pick(from, -1, 2.1) === main && N.pick(from, -1, 5.4, true) === main, `lanes at the fork from ${from}`);
      // the same spot on the map from either side
      const a = N.plan(R.id, R.to),
        b = N.plan(from, N.ROAD[from].from);
      ok(near(a.x, b.x, 0.01) && near(a.y, b.y, 0.01), `${p.id} and ${from} do not meet on the map`);
    }
    const [main, branch] = N.exits(R.id, 1);
    ok(J.starts.includes(main) && J.starts.includes(branch) && main !== branch, `out of ${p.id}: ${main}, ${branch}`);
    ok(N.pick(R.id, 1, -2.1) === main && N.pick(R.id, 1, -5.4) === branch, 'lanes on the way back');
    ok(N.exits(R.id, -1).length === 0 || N.exits(R.id, -1).every(x => !x), `${p.id} leads on from its far end: ${N.exits(R.id, -1)}`);
  }
  // length and lanes
  const open = L - 2 * TUN;
  let two = 0,
    three = 0,
    gaps = 0,
    steep = 0,
    kink = 0,
    taper = 0,
    high = -1e9,
    low = 1e9,
    tight = 1e9;
  for (let s = TUN; s <= L - TUN; s++) {
    const n = far.lanes(s),
      w = far.half(s);
    n === 3 ? three++ : n === 2 ? two++ : gaps++;
    ok(near(far.lane(s), far.laneAt(n - 1), 1e-9) && far.laneAt(n - 1) + F.EDGE <= w + 0.91, `lane ${n} does not fit at ${s}`);
    ok(near(far.half(s, -1), far.half(s, 1), 1e-9) && path.room(s, 1) === w - 0.35, `width at ${s}`);
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    taper = Math.max(taper, Math.abs(far.half(s + 1) - w));
    high = Math.max(high, path.y(s));
    low = Math.min(low, path.y(s));
    if (path.curve(s) && s > TUN + 40 && s < L - TUN - 40) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
    ok(near(far.grade(s, 0), path.slope(s), 1e-9), `grade at ${s}`);
  }
  ok(near(open, 6000, 80), `${p.id}: ${open} m of open road, not about 6 km`);
  ok(gaps === 0 && three > 5600 && two < 300, `${p.id}: lanes ${two} m of two, ${three} m of three, ${gaps} other`);
  ok(near(F.widthOf(3), 11.05, 1e-9) && near(F.widthOf(2), 7.75, 1e-9), 'widths');
  ok(steep > 0.03 && steep <= 0.0601, `${p.id}: steepest ${steep}`);
  ok(kink < 0.001 && taper < 0.05, `${p.id}: the gradient changes by ${kink} a metre, the width by ${taper}`);
  ok(tight >= 780, `${p.id}: a bend of ${tight} m`);
  ok(high > 60 && path.y(L - TUN) === 0, `${p.id}: rises to ${high}`);
  // the far end
  ok(far.from === C.PLACE.shut && R.from === far.from + 8 && R.to === L - N.SWAP, `${p.id}: from ${R.from} to ${R.to}`);
  // walls: a car put outside comes back, one inside is left alone, at the far end too
  const b = new Body(specOf('tsubame', {}));
  let moved = 0,
    out = 0,
    n = 0;
  for (let s = far.from + 6; s < L - 10; s += 37) {
    for (const side of [-1, 1]) {
      const w = far.half(s);
      b.place(s, side * (w - 2.2), 30, 0);
      const was = b.lat;
      far.walls(b);
      moved = Math.max(moved, Math.abs(b.lat - was));
      b.place(s, side * (w + 0.6), 30, side * 0.2);
      far.walls(b);
      if (Math.abs(b.lat) + b.reach(0, side) > far.half(b.s) + 0.1) out++; // (where the road widens, one step leaves a few centimetres)
      n++;
    }
  }
  ok(moved < 1e-9 && out === 0, `${p.id}: walls moved a car inside by ${moved}, left ${out} of ${n} outside`);
  b.place(far.from - 3, 2.1, 20, Math.PI);
  const hit = far.walls(b);
  ok(b.s - b.reach(-1, 0) >= far.from - 0.02 && hit && hit.v > 0, `${p.id}: through the wall across the far end (s ${f(b.s)}, hit ${hit?.v})`);
  // the mirror in the road only where it is level
  let wrong = 0;
  for (let s = TUN; s <= L; s += 10) {
    const m = far.mirror(s);
    if (m < 0 || m > 1 || (m > 0 && Math.abs(path.y(s)) > 0.02) || (m > 0 && Math.abs(far.grade(s, 0)) > 1e-4)) wrong++;
  }
  ok(wrong === 0 && far.mirror(L - 50) === 1 && far.mirror(far.from + 100) === 0, `${p.id}: mirror on a slope at ${wrong} places`);
  // nearest: any point of the road finds itself
  let off = 0;
  for (let s = far.from + 10; s < L - TUN; s += 53) {
    const q = path.pos(s, 3),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 3));
    ok(near(far.ground(q.x, q.z, s), path.y(s), 0.05), `ground at ${s}`);
  }
  ok(off < 1, `${p.id}: nearest off by ${off}`);
  // ways there and back
  const t0 = performance.now();
  let most = 0;
  for (const [a, sa, c, sc] of [
    ['hibiya', 600, R.id, 3000],
    [R.id, 3000, 'hibiya', 600],
    ['bay', 1200, R.id, 500],
    [R.id, 5000, 'roppongi', 900],
    ['shinjuku', 1500, R.id, 6000],
  ]) {
    const t = performance.now(),
      w = N.route({ road: a, s: sa }, { road: c, s: sc });
    most = Math.max(most, performance.now() - t);
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back, `no way from ${a} to ${c}`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  console.log(
    `${p.id}: ${open} m open, ${three} m of three lanes, ${two} m of two; ${f(low)} to ${f(high)} m, steepest ${f(steep * 100)} %, tightest bend ${Math.round(tight)} m; a way takes ${f(most, 2)} ms at most here`,
  );
}
console.log(bad ? `${bad} FAILED` : 'places ok');
process.exit(bad ? 1 : 0);
