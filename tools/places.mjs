// node tools/places.mjs : the list of places and the roads of the big map, without a browser (exits with 1).
// The old places keep their numbers and roads; how the Chuo Expressway hangs on the west tunnel and the Wangan line on its
// slip road from Odaiba; their length, lanes, width, height and gradients; their walls and the one across the far end; the toll
// gate's islands; where the road mirror is on; ways there and back.
import * as N from '../js/net.js';
import * as P from '../js/places.js';
import * as F from '../js/farroad.js';
import * as C from '../js/chuodo.js';
import * as W from '../js/wangan.js';
import * as M from '../js/ramps.js';
import { Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import { TUN } from '../js/road.js';
let bad = 0;
const ok = (c, m) => {
    if (!c) (bad++, console.log('FAIL', m));
  },
  near = (a, b, e) => Math.abs(a - b) <= e,
  f = (x, n = 1) => x.toFixed(n);
// what each road of the big map is meant to be
const WANT = {
  chuodo: { open: 6000, three: 5600, two: 300, steep: [0.03, 0.0601], tight: 780, high: 60, zero: 'end', from: C.PLACE.shut, mirror: [-50, 0], ways: [
    ['hibiya', 600, 'chuodo', 3000],
    ['chuodo', 3000, 'hibiya', 600],
    ['bay', 1200, 'chuodo', 500],
    ['chuodo', 5000, 'roppongi', 900],
    ['shinjuku', 1500, 'chuodo', 6000],
  ] },
  wangan: { open: 13915, three: 13300, two: 600, steep: [0.03, 0.0401], tight: 1480, high: 25, zero: 'start', till: W.PLACE.shut, mirror: [400, 10000], slips: true, ways: [
    ['bay', 1200, 'wangan', 3000],
    ['hibiya', 600, 'wangan', 9000],
    ['wangan', 3000, 'bay', 1200],
    ['wangan', 9000, 'hibiya', 600],
    ['shinjuku', 1500, 'wangan', 13000],
    ['wangan', 13000, 'chuodo', 2000],
  ] },
};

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
ok(P.FAR.every(p => WANT[p.id]), 'a far place this test knows nothing about');
ok(P.PLACES.findIndex(p => p.id === 'chuodo') === 6 && P.PLACES.findIndex(p => p.id === 'wangan') === 7, 'the far places have moved');
ok(N.ROADS.findIndex(r => r.id === 'chuodo') === 21 && N.ROADS.findIndex(r => r.id === 'wangan') === 22, 'roads that stored ghosts know by number have moved');
for (const p of P.FAR) {
  const want = WANT[p.id];
  N.streets.ramps = false;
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
  const city = want.zero === 'end' ? [L - TUN, L] : [0, TUN];
  for (let s = city[0]; s <= city[1]; s += 5) ((tall = Math.max(tall, Math.abs(path.y(s)), Math.abs(far.grade(s, 0)))), (wide = Math.max(wide, Math.abs(far.half(s) - F.IN_TUNNEL))));
  ok(tall < 1e-9 && wide < 1e-9, `${p.id}: the tunnel to the city is not level or not 7.75 wide (${tall}, ${wide})`);
  for (let s = 0; s <= TUN; s += 5) wide = Math.max(wide, Math.abs(far.half(s) - F.IN_TUNNEL), Math.abs(far.half(L - s) - F.IN_TUNNEL));
  ok(wide < 1e-9, `${p.id}: a tunnel is not 7.75 wide`);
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
  if (p.join.back) {
    // a way back only: out of its tunnel into the joint, the inner lane to the ring; nobody comes in that way
    const [main, branch] = N.exits(R.id, -1);
    ok(main === 'bay' && branch === 'yasukuni' && N.exits(R.id, 1).length === 0, `out of ${p.id}: ${main}, ${branch}; on from its far end ${N.exits(R.id, 1)}`);
    ok(N.pick(R.id, -1, 2.1) === main && N.pick(R.id, -1, 5.4) === branch, 'lanes on the way back');
    for (const from of J.ends) ok(!N.exits(from, 1).slice(0, 2).includes(R.id) && N.pick(from, 1, -5.4) !== R.id && N.pick(from, 1, -2.1) !== R.id, `${from} leads into ${p.id} through the tunnel`);
    ok(N.JOINTS.find(j => j.id === 'south').starts.length === 2 && N.JOINTS.find(j => j.id === 'south').ends.length === 2, 'the south joint has changed');
    const a = N.plan(R.id, R.from),
      b = N.plan('bay', N.ROAD.bay.to);
    ok(near(a.x, b.x, 0.01) && near(a.y, b.y, 0.01), `${p.id} and bay do not meet on the map`);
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
    ok(Math.abs(far.roofed(s) - (path.top && path.top(s) < 20 ? 1 : 0)) < 1 || far.roofed(s) === 0, `roof at ${s}`);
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
  ok(near(open, want.open, 80), `${p.id}: ${open} m of open road, not about ${want.open}`);
  ok(gaps === 0 && three > want.three && two < want.two, `${p.id}: lanes ${two} m of two, ${three} m of three, ${gaps} other`);
  ok(near(F.widthOf(3), 11.05, 1e-9) && near(F.widthOf(2), 7.75, 1e-9), 'widths');
  ok(steep > want.steep[0] && steep <= want.steep[1], `${p.id}: steepest ${steep}`);
  ok(kink < 0.001 && taper < 0.05, `${p.id}: the gradient changes by ${kink} a metre, the width by ${taper}`);
  ok(tight >= want.tight, `${p.id}: a bend of ${tight} m`);
  ok(high > want.high && Math.abs(path.y(want.zero === 'end' ? L - TUN : TUN)) < 1e-9, `${p.id}: rises to ${high}`);
  // the far end
  if (want.from) ok(far.from === want.from && R.from === far.from + 8 && R.to === L - N.SWAP, `${p.id}: from ${R.from} to ${R.to}`);
  else ok(far.from === null && far.till === want.till && R.from === N.SWAP && R.to === far.till - 8, `${p.id}: from ${R.from} to ${R.to}`);
  // walls: a car put outside comes back, one inside is left alone, at the far end too
  const b = new Body(specOf('tsubame', {}));
  let moved = 0,
    out = 0,
    n = 0;
  const X = far.slip?.X; // where a slip road joins, the left edge is the slip lane's: looked at below
  for (let s = (far.from ?? 0) + 6; s < (far.till ?? L) - 10; s += 37) {
    for (const side of [-1, 1]) {
      if (X && side < 0 && s > X.zs - 4 && s < X.ze + 1) continue;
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
  if (want.from) {
    b.place(far.from - 3, 2.1, 20, Math.PI);
    const hit = far.walls(b);
    ok(b.s - b.reach(-1, 0) >= far.from - 0.02 && hit && hit.v > 0, `${p.id}: through the wall across the far end (s ${f(b.s)}, hit ${hit?.v})`);
  } else {
    b.place(far.till + 3, -2.1, 20, 0);
    const hit = far.walls(b);
    ok(b.s + b.reach(1, 0) <= far.till + 0.02 && hit && hit.v > 0, `${p.id}: through the wall across the far end (s ${f(b.s)}, hit ${hit?.v})`);
  }
  // islands in the road: a car driven at one from any side and at any angle ends outside it, one that passes between two is left alone
  for (const [s0, s1, l0, l1] of far.blocks) {
    let deep = 0;
    for (let i = 0; i < 400; i++) {
      const a = (i * 2.399) % 6.283,
        psi = (i % 2 ? Math.PI : 0) + (((i * 0.618) % 1) - 0.5) * 0.3; // (a booth's lane is 2.4 m wide: a car that stands further across than this does not fit between two islands at all)
      b.place((s0 + s1) / 2 - Math.cos(a) * (0.6 + (s1 - s0) / 2) * ((i % 7) / 7), (l0 + l1) / 2 - Math.sin(a) * (0.5 + (l1 - l0) / 2) * ((i % 5) / 5), 30, psi);
      for (let k = 0; k < 30; k++) far.walls(b); // (a hit turns the car a little, so one answer is not the end of it)
      // no point of the car's outline in the island, no corner of the island in the car
      const c = Math.cos(b.psi),
        q = Math.sin(b.psi),
        inCar = (x, y) => {
          const f = (x - b.s) * c + (y - b.lat) * q - b.off,
            r = -(x - b.s) * q + (y - b.lat) * c;
          return Math.min(b.length / 2 - Math.abs(f), b.width / 2 - Math.abs(r));
        },
        inIsle = (x, y) => Math.min(x - s0, s1 - x, y - l0, l1 - y);
      for (let u = -1; u <= 1; u += 0.25)
        for (let v = -1; v <= 1; v += 0.25) {
          if (Math.abs(u) < 1 && Math.abs(v) < 1) continue;
          const f = b.off + (u * b.length) / 2,
            r = (v * b.width) / 2;
          deep = Math.max(deep, inIsle(b.s + f * c - r * q, b.lat + f * q + r * c));
        }
      for (const x of [s0, s1]) for (const y of [l0, l1]) deep = Math.max(deep, inCar(x, y));
    }
    ok(deep < 0.02, `${p.id}: a car is left ${f(deep, 2)} m deep in the island at ${s0}`);
    if (s1 - s0 < 30)
      for (const lat of [-8.7, -5.4, -2.1, 2.1, 5.4, 8.7]) {
        b.place(s0 - 20, lat, 80, lat > 0 ? Math.PI : 0);
        let touched = 0;
        for (let q = s0 - 20; q < s1 + 20; q += 0.5) {
          b.place(q, lat, 80, lat > 0 ? Math.PI : 0);
          if (far.walls(b)) touched++;
        }
        ok(!touched && Math.abs(b.lat - lat) < 1e-9, `${p.id}: lane ${lat} does not pass the islands at ${s0}`);
      }
  }
  if (X) {
    // the slip road's end out here: the same sums as on the ring (tools/ramps.mjs), so only what joins them
    ok(X.ring === R.id && !X.exit && X.other.exit && X.other.ring === 'bay', 'the slip road is not an exit from the bay and an entry here');
    for (let s = Math.ceil(X.zs - 3); s <= X.ze; s++) ok(near(far.half(s, -1), M.EDGE, 1e-9) && near(far.half(s, 1), M.EDGE, 1e-9), `the road is not as wide as the ring at ${s}, where the slip road joins`);
    N.streets.ramps = true;
    b.place(X.n + 30, -11.5, 30, 0);
    ok(!far.walls(b) && near(b.lat, -11.5, 1e-9), 'the slip lane is not open beside the road');
    b.place(X.n + 6, -11.5, 20, Math.PI);
    for (let k = 0; k < 60 && b.s > X.n - 3; k++) ((b.s -= 0.2), far.walls(b));
    ok(b.s <= X.n - 2.9, 'open, the slip road cannot be driven up from the road');
    N.streets.ramps = false;
    b.place(X.n + 6, -11.5, 20, Math.PI);
    let hit = null;
    for (let k = 0; k < 60; k++) ((b.s -= 0.2), (hit = far.walls(b) || hit));
    ok(b.s - b.reach(-1, 0) >= X.n + 0.55 && hit, `shut, a car gets into the slip road's mouth (s ${f(b.s)})`);
    // the two halves are one line: place, heading and height the same along the whole covered bend, level where they meet the roads
    const A = X.other;
    let gap = 0;
    for (let u = X.cover[0]; u <= X.cover[1]; u += 2) {
      const pa = A.h.at(u - A.uh),
        pb = X.h.at(u - X.uh),
        ma = A.h.at(A.mid - A.uh),
        mb = X.h.at(X.mid - X.uh),
        t = pb.a - mb.a - (pa.a - ma.a),
        // the same step from the middle, each in its own world's frame
        da = [(pa.x - ma.x) * Math.cos(-ma.a) - (pa.z - ma.z) * Math.sin(-ma.a), (pa.x - ma.x) * Math.sin(-ma.a) + (pa.z - ma.z) * Math.cos(-ma.a)],
        db = [(pb.x - mb.x) * Math.cos(-mb.a) - (pb.z - mb.z) * Math.sin(-mb.a), (pb.x - mb.x) * Math.sin(-mb.a) + (pb.z - mb.z) * Math.cos(-mb.a)];
      gap = Math.max(gap, Math.abs(t), Math.hypot(da[0] - db[0], da[1] - db[1]), Math.abs(pa.y - ma.y - (pb.y - mb.y)), Math.abs(A.h.slope(u - A.uh) - X.h.slope(u - X.uh)));
    }
    ok(gap < 1e-6, `the covered bend is not the same in both worlds: ${gap}`);
    ok(A.len === X.len && A.mid === X.mid && A.cover[0] === X.cover[0] && A.rh.u0 === 0 && X.rh.u0 === X.cover[0], 'the two halves count their metres differently');
    ok(Math.abs(A.h.y(A.un)) < 1e-9 && Math.abs(X.h.y(X.un - X.uh)) < 0.02 && Math.abs(X.h.slope(X.un - X.uh)) < 1e-3, `not level at the tips: ${X.h.y(X.un - X.uh)}`);
    let worst = 0;
    for (const Y of [A, X]) for (let q = 0; q < Y.h.len; q++) worst = Math.max(worst, Math.abs(Y.h.slope(q)));
    ok(worst <= 0.0501 && A.drop > 4 && A.drop < 9, `the slip road falls ${f(A.drop)} m, ${f(worst * 100)} % at its steepest`);
    ok(X.cover[1] - X.cover[0] >= 170, 'the covered bend is too short to hide the change of world');
    console.log(`  slip road: ${A.len} m, tip on the bay at ${f(A.n)}, here at ${f(X.n)}, the lane ends at ${X.z0}; falls ${f(A.drop)} m, ${f(worst * 100)} % at most`);
  }
  // the mirror in the road only where it is level
  let wrong = 0;
  for (let s = TUN; s <= L; s += 10) {
    const m = far.mirror(s);
    if (m < 0 || m > 1 || (m > 0 && Math.abs(path.y(s)) > 0.02) || (m > 0 && Math.abs(far.grade(s, 0)) > 1e-4)) wrong++;
  }
  const at = q => (q < 0 ? L + q : q);
  ok(wrong === 0 && far.mirror(at(want.mirror[0])) === 1 && far.mirror(want.mirror[1] ? want.mirror[1] : far.from + 100) === 0, `${p.id}: mirror on a slope at ${wrong} places`);
  // nearest: any point of the road finds itself
  let off = 0;
  for (let s = (far.from ?? TUN) + 10; s < L - TUN; s += 53) {
    const q = path.pos(s, 3),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 3));
    ok(near(far.ground(q.x, q.z, s), path.y(s), 0.05), `ground at ${s}`);
  }
  ok(off < 1, `${p.id}: nearest off by ${off}`);
  // ways there and back
  const t0 = performance.now();
  let most = 0;
  for (const [a, sa, c, sc] of want.ways) {
    // by a slip road: only while they are open, in free roam
    if (want.slips && c === R.id) ok(N.route({ road: a, s: sa }, { road: c, s: sc }) === null, `a way from ${a} to ${c} with the slip roads shut`);
    N.streets.ramps = !!want.slips;
    const t = performance.now(),
      w = N.route({ road: a, s: sa }, { road: c, s: sc });
    most = Math.max(most, performance.now() - t);
    N.streets.ramps = false;
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back, `no way from ${a} to ${c}`);
    if (want.slips && w && c === R.id) ok(w.legs.some(l => l.road === 'wangan-out') && w.legs.some(l => l.road === 'wangan-in'), `the way from ${a} is not by the slip road`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  console.log(
    `${p.id}: ${open} m open, ${three} m of three lanes, ${two} m of two; ${f(low)} to ${f(high)} m, steepest ${f(steep * 100)} %, tightest bend ${Math.round(tight)} m; a way takes ${f(most, 2)} ms at most here`,
  );
}
console.log(bad ? `${bad} FAILED` : 'places ok');
process.exit(bad ? 1 : 0);
