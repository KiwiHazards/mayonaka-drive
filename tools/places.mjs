// node tools/places.mjs : the list of places and the roads of the big map, without a browser (exits with 1).
// The old places keep their numbers and roads; how the Chuo Expressway hangs on the west tunnel and the Wangan line on its
// slip road from Odaiba; their length, lanes, width, height and gradients; their walls and the one across the far end; the toll
// gate's islands; where the road mirror is on; ways there and back. The Tama valley behind the Chuo's far end: its two tunnels,
// its one lane each way, the rows of blocks that shut the ends in an event, the level crossing against made-up cars.
// Shibuya: its slip road in, its two tunnels that only lead out, the great crossing.
// Mt Kurokami: its turn-off on the lake road, driven over at random, its height, snow, walls and what stands on it.
// The way between the coast and the mountain: both mouths, the tunnel, the level crossing, and the large loop both ways round.
import * as N from '../js/net.js';
import * as P from '../js/places.js';
import * as F from '../js/farroad.js';
import * as C from '../js/chuodo.js';
import * as W from '../js/wangan.js';
import * as D from '../js/daikoku.js';
import * as H from '../js/shonan.js';
import * as T from '../js/tama.js';
import * as B from '../js/shibuya.js';
import * as A from '../js/asakusa.js';
import * as K from '../js/kurokami.js';
import * as M from '../js/ramps.js';
import { Body } from '../js/drive.js';
import { specOf, EVENTS, TRAPS, SHOPS } from '../js/career.js';
import { TUN } from '../js/road.js';
let bad = 0;
const ok = (c, m) => {
    if (!c) (bad++, console.log('FAIL', m));
  },
  near = (a, b, e) => Math.abs(a - b) <= e,
  f = (x, n = 1) => x.toFixed(n);
// what each road of the big map is meant to be
const WANT = {
  chuodo: { open: 6000, three: 5600, two: 300, steep: [0.03, 0.0601], tight: 780, high: 60, zero: 'end', gate: C.PLACE.shut, on: 'tama', mirror: [-50, 0], ways: [
    ['hibiya', 600, 'chuodo', 3000],
    ['chuodo', 3000, 'hibiya', 600],
    ['bay', 1200, 'chuodo', 500],
    ['chuodo', 5000, 'roppongi', 900],
    ['shinjuku', 1500, 'chuodo', 6000],
  ] },
  wangan: { open: 13915, three: 13300, two: 600, steep: [0.03, 0.0401], tight: 1480, high: 25, zero: 'start', gateOut: W.PLACE.shut, mirror: [400, 10000], slips: true, ways: [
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
P.PLACES.forEach((p, i) => ok(p.di === i && P.placeOf(i) === p, `place ${p.id} has number ${p.di} at ${i}`));
ok(P.LOOP === 3 && N.RING.length === 3 && N.RING.every((id, i) => N.ROAD[id].di === i), 'the ring is three districts, 0 to 2');
ok(P.lonely(4) && !P.lonely(0) && !P.lonely(3) && !P.lonely(5), 'who is lonely');
ok(P.homeRoad(3) === 'hibiya' && P.homeRoad(4) === 'pass' && P.homeRoad(5) === 'garage' && P.homeRoad(99) === 'hibiya', 'home roads');
for (const p of P.PLACES.filter(Boolean)) {
  // (a number may be free while a place is still being built)
  for (const n of p.next) ok(P.PLACES[n].next.includes(p.di), `${p.id} is next to ${P.PLACES[n].id}, but not the other way round`);
  for (const r of p.roads || []) ok(N.ROAD[r]?.di === p.di, `road ${r} of ${p.id}`);
}
for (const R of N.ROADS) if (!R.ramp) ok(P.PLACES[R.di] && (R.di === 3 || P.PLACES[R.di].roads.includes(R.id) || P.WAYS.some(w => w.id === R.id && P.PLACES[R.di].roads.includes(w.of))), `road ${R.id} belongs to no place`);
ok(P.apart(0, 0) === 0 && P.apart(1, 6) === 1 && P.apart(2, 6) === 2 && P.apart(5, 6) === 2, `apart: ${P.apart(1, 6)} ${P.apart(2, 6)} ${P.apart(5, 6)}`);

// 2. each far place: its join, its road
ok(P.FAR.every(p => WANT[p.id] || ['daikoku', 'tama', 'kurokami', 'shonan', 'shibuya', 'asakusa'].includes(p.id) || p.home), 'a far place this test knows nothing about');
ok(P.PLACES.findIndex(p => p.id === 'chuodo') === 6 && P.PLACES.findIndex(p => p.id === 'wangan') === 7, 'the far places have moved');
ok(N.ROADS.findIndex(r => r.id === 'chuodo') === 21 && N.ROADS.findIndex(r => r.id === 'wangan') === 22, 'roads that stored ghosts know by number have moved');
for (const p of P.FAR) {
  if (p.ends || p.home) continue; // one that hangs on another's slip roads: Daikoku pier; one with a tunnel at each end: the Tama valley and Mt Kurokami. At the end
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
    ok(N.exits(R.id, -1).join() === want.on, `${p.id} leads on from its far end to ${N.exits(R.id, -1)}`);
  }
  if (p.join.back) {
    // a way back only: out of its tunnel into the joint, the inner lane to the ring; nobody comes in that way
    const [main, branch] = N.exits(R.id, -1);
    ok(main === 'bay' && branch === 'yasukuni' && N.exits(R.id, 1).join() === 'shonan', `out of ${p.id}: ${main}, ${branch}; on from its far end ${N.exits(R.id, 1)}`);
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
  if (want.gate || want.gateOut) ok(far.from === null && far.till === null && R.from === N.SWAP && R.to === L - N.SWAP, `${p.id}: from ${R.from} to ${R.to}`);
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
      const Z = D.SLIPS[side < 0 ? 0 : 3].real.zone; // the lanes to and from the pier: looked at below
      if (p.id === 'wangan' && s > Z[0] - 4 && s < Z[1] + 4) continue;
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
  if (want.gate) {
    // its far end: open in free roam, a wall right across in an event
    N.streets.ramps = true;
    b.place(want.gate - 3, 2.1, 20, Math.PI);
    ok(!far.walls(b) && b.s === want.gate - 3, `${p.id}: something in the way at the open far end`);
    N.streets.ramps = false;
    const hit = far.walls(b);
    ok(b.s - b.reach(-1, 0) >= want.gate - 0.02 && hit && hit.v > 0, `${p.id}: through the wall across the far end (s ${f(b.s)}, hit ${hit?.v})`);
  } else {
    N.streets.ramps = true;
    b.place(want.gateOut + 3, -2.1, 20, 0);
    ok(!far.walls(b) && b.s === want.gateOut + 3 && far.stop() === null, `${p.id}: something in the way at the open far end`);
    N.streets.ramps = false;
    const hit = far.walls(b);
    ok(b.s + b.reach(1, 0) <= want.gateOut + 0.02 && hit && hit.v > 0 && far.stop() === want.gateOut, `${p.id}: through the blocks across the far end (s ${f(b.s)}, hit ${hit?.v})`);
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
  ok(wrong === 0 && far.mirror(at(want.mirror[0])) === 1 && far.mirror(want.mirror[1] ? want.mirror[1] : want.gate + 100) === 0, `${p.id}: mirror on a slope at ${wrong} places`);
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
// 3. Daikoku pier: a place with no tunnel, between two slip roads of the Wangan
{
  const p = P.PLACES[8],
    far = D.road,
    { path } = far,
    R = N.ROAD.daikoku,
    [A, A8, B8, B] = D.SLIPS;
  ok(p?.id === 'daikoku' && P.isFar(8) && P.farOf(8) === far && !p.keep && R?.far === far && N.remote('daikoku'), 'Daikoku pier is not place 8, or not a far one');
  ok(N.ROADS.findIndex(r => r.id === 'daikoku') === 25 && D.ENDS.every((r, i) => N.ROADS.indexOf(r) === 26 + i), 'its roads are not the last of the list');
  ok(p.next.length === 1 && p.next[0] === 7 && P.PLACES[7].next.includes(8), 'it is next to the Wangan alone');
  // heights: the Wangan is HIGH over the pier, the pier is level, nothing steeper than 6 %
  let steep = 0,
    kink = 0,
    taper = 0,
    tight = 1e9,
    off = 0;
  for (let l = 0; l < D.line.len; l++) {
    steep = Math.max(steep, Math.abs(D.line.slope(l)));
    kink = Math.max(kink, Math.abs(D.line.slope(l + 1) - D.line.slope(l)));
    taper = Math.max(taper, Math.abs(D.wideAt(l + 1) - D.wideAt(l)));
    if (D.line.curve(l)) tight = Math.min(tight, 1 / Math.abs(D.line.curve(l)));
  }
  const pier = [D.PLACE.helix[1] + 2, D.PLACE.ramp[0] - 2];
  let level = 0;
  for (let l = pier[0]; l <= pier[1]; l += 5) level = Math.max(level, Math.abs(D.line.y(l)));
  ok(near(D.line.y(0), D.HIGH, 1e-6) && near(D.line.y(D.line.len), D.HIGH, 1e-6) && level < 1e-3, `heights: ${f(D.line.y(0))} at the top, ${level} off level on the pier`);
  ok(steep < 0.0601 && kink < 0.003 && taper < 0.12 && tight >= 16.9, `steepest ${f(steep * 100)} %, changes by ${kink} a metre, the width by ${f(taper, 2)}, a bend of ${f(tight)} m`);
  const turns = (D.PLACE.helix[1] - D.PLACE.helix[0]) / (2 * Math.PI * D.HELIX);
  ok(turns >= 1.5 && turns <= 2, `the helix has ${f(turns, 2)} turns`);
  // the three roads are one line
  for (const [Q, s] of [
    [A8.rh, A8.rh.tip],
    [B8.rh, B8.rh.tip],
  ]) {
    const a = Q.path.at(s),
      b = path.at(Q === A8.rh ? A8.real.n : B8.real.n);
    off = Math.max(off, Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y), Math.abs(Math.sin(a.a - b.a)));
  }
  ok(off < 1e-9, `the bends and the road do not meet: ${off}`);
  // walls: a car put outside comes back, one inside is left alone
  const c = new Body(specOf('tsubame', {}));
  let moved = 0,
    out = 0,
    n = 0;
  N.streets.ramps = true;
  for (let s = 14; s < path.len - 14; s += 7)
    for (const side of [-1, 1]) {
      const w = far.half(s);
      c.place(s, side * (w - 2.2), 30, 0);
      const was = c.lat;
      far.walls(c);
      moved = Math.max(moved, Math.abs(c.lat - was));
      c.place(s, side * (w + 0.6), 30, side * 0.2);
      for (let k = 0; k < 3; k++) far.walls(c); // (where the road widens by a tenth a metre, one answer leaves two tenths: the car is asked every step)
      // (the road widens: each corner against the wall where that corner is)
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const fw = c.off + (u * c.length) / 2,
            r = (v * c.width) / 2,
            cs = c.s + fw * Math.cos(c.psi) - r * Math.sin(c.psi),
            cl = c.lat + fw * Math.sin(c.psi) + r * Math.cos(c.psi);
          if (Math.abs(cl) > far.half(cs) + 0.1) out++;
        }
      n++;
    }
  ok(moved < 1e-9 && out === 0, `daikoku: walls moved a car inside by ${moved}, left ${out} of ${n} outside`);
  // shut, a row of blocks stands at the foot of the helix and of the climb; open, there is none
  for (const [s, way] of [
    [D.SHUT[0], -1],
    [D.SHUT[1], 1],
  ]) {
    N.streets.ramps = true;
    c.place(s - way * 3, 0, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(c), `open, something stands across the road at ${f(s)}`);
    N.streets.ramps = false;
    c.place(s + way * 1, 0, 20, way > 0 ? 0 : Math.PI);
    const hit = far.walls(c);
    ok(hit && (way > 0 ? c.s + c.reach(1, 0) <= s + 0.02 : c.s - c.reach(-1, 0) >= s - 0.02), `shut, a car gets past the blocks at ${f(s)} (s ${f(c.s)})`);
  }
  // the ground knows the floor of the helix it was last on, and the mirror is only where it is level
  let wrong = 0,
    lost = 0;
  for (let s = 20; s < path.len - 20; s += 3) {
    const q = path.pos(s, 2);
    if (s === 20) far.floor(s); // (the world tells it where the car is; from there on it keeps to that floor by itself)
    if (Math.abs(far.ground(q.x, q.z) - path.y(s)) > 0.25) lost++;
    const m = far.mirror(s);
    if (m < 0 || m > 1 || (m > 0 && (Math.abs(path.y(s)) > 0.02 || Math.abs(far.grade(s, 0)) > 1e-4))) wrong++;
  }
  ok(!lost && !wrong && far.mirror(D.SPOT.aisle[0][0]) === 1, `ground wrong at ${lost} places, mirror on a slope at ${wrong}`);
  // up on the Wangan: each lane is open beside the road, and shut by blocks at its tip in an event
  for (const [X, side] of [
    [A, -1],
    [B, 1],
  ]) {
    const mid = (X.real.zone[0] + X.real.zone[1]) / 2,
      lat = side * (W.half(mid) + 2.4),
      psi = side < 0 ? 0 : Math.PI;
    N.streets.ramps = true;
    c.place(mid, lat, 30, psi);
    ok(!W.road.walls(c) && near(c.lat, lat, 1e-9), `${X.id}: the lane is not open beside the Wangan at ${f(mid)}`);
    c.place(mid, side * (W.half(mid) + 7), 30, psi);
    W.road.walls(c);
    ok(Math.abs(c.lat) < W.half(mid) + 5, `${X.id}: no wall on the far side of the lane`);
    N.streets.ramps = false;
    // driven along the lane towards the covered bend: stopped at the tip
    const way = side < 0 ? 1 : -1,
      far0 = side < 0 ? X.real.n + 30 : X.real.n - 30;
    c.place(mid, lat, 20, psi);
    let hit = null;
    for (let k = 0; k < 900 && (far0 - c.s) * way > 0; k++) ((c.s += way * 0.2), (hit = W.road.walls(c) || hit));
    if (X.exit) ok(hit && (X.real.n - c.s) * way > -1, `${X.id}: shut, a car gets into its mouth (s ${f(c.s)}, tip ${f(X.real.n)})`);
  }
  // ways there and back, only while the slip roads are open
  for (const [a, sa, b, sb, by] of [
    ['wangan', 9000, 'daikoku', 800, ['daikoku-off', 'daikoku-down']],
    ['bay', 1200, 'daikoku', 1500, ['wangan-out', 'daikoku-off']],
    ['daikoku', 800, 'wangan', 9000, ['daikoku-up', 'daikoku-on']],
    ['daikoku', 1500, 'hibiya', 600, ['daikoku-up', 'daikoku-on']],
  ]) {
    N.streets.ramps = false;
    ok(N.route({ road: a, s: sa }, { road: b, s: sb }) === null, `a way from ${a} to ${b} with the slip roads shut`);
    N.streets.ramps = true;
    const w = N.route({ road: a, s: sa }, { road: b, s: sb });
    ok(w && w.len > 0 && Number.isFinite(w.len) && by.every(id => w.legs.some(l => l.road === id)), `no way from ${a} to ${b} by ${by}`);
    if (w) console.log(`  ${a} ${sa} to ${b} ${sb}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  N.streets.ramps = false;
  console.log(
    `daikoku: ${Math.round(D.line.len)} m from bend to bend, ${Math.round(path.len)} m its own road; helix of ${f(turns, 2)} turns, radius ${D.HELIX} m; ${D.HIGH} m down, steepest ${f(steep * 100)} %, tightest bend ${Math.round(tight)} m`,
  );
}
// 4. the Tama valley: a tunnel at each end, one lane each way
{
  const p = P.PLACES[9],
    far = p.road,
    { path } = far,
    L = path.len,
    R = N.ROAD.tama;
  ok(p.id === 'tama' && P.isFar(9) && P.farOf(9) === far && !p.keep && R.far === far && N.remote('tama'), 'the Tama valley is not place 9, or not a far one');
  ok(N.ROADS.indexOf(R) === 30, 'its road has another number than stored ghosts know');
  ok(R.from === N.SWAP && R.to === L - N.SWAP, `tama: from ${R.from} to ${R.to}`);
  let bend = 0,
    wide = 0,
    tall = 0;
  for (let s = 0; s <= TUN; s += 5) {
    if (s) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200));
    for (const q of [s, L - s]) ((wide = Math.max(wide, Math.abs(far.half(q) - F.IN_TUNNEL))), (tall = Math.max(tall, Math.abs(path.y(q)))));
  }
  ok(bend < 1e-9 && wide < 1e-9 && tall < 1e-6, `tama: its two tunnels are not the city's (bend ${bend}, width ${wide}, height ${tall})`);
  // the joints: from the Chuo's far end and back; out at the city's side, where nobody comes in
  ok(N.exits('tama', 1).join() === 'chuodo' && N.exits('chuodo', -1).join() === 'tama', `between the Chuo and the valley: ${N.exits('tama', 1)}, ${N.exits('chuodo', -1)}`);
  for (const lat of [2.1, 5.4, 8.7]) ok(N.pick('chuodo', -1, lat) === 'tama', `lane ${lat} of the Chuo leads to ${N.pick('chuodo', -1, lat)}`);
  for (const lat of [-2.1, -5.4]) ok(N.pick('tama', 1, lat) === 'chuodo', `out at the Chuo's end by lane ${lat}`);
  ok(N.exits('tama', -1).join() === 'shinjuku,hibiya' && N.pick('tama', -1, 2.1) === 'shinjuku' && N.pick('tama', -1, 5.4) === 'hibiya', `out at the city's end: ${N.exits('tama', -1)}`);
  for (const from of ['shinjuku', 'hibiya']) ok(N.exits(from, 1).join() === 'bay,pass' && ['bay', 'pass'].includes(N.pick(from, 1, -5.4)), `${from} leads to ${N.exits(from, 1)}`);
  let steep = 0,
    kink = 0,
    taper = 0,
    tight = 1e9,
    high = 0,
    broad = 0,
    flat = 0,
    longest = 0;
  for (let s = TUN; s <= L - TUN; s++) {
    const w = far.half(s),
      in60 = s > TUN + 60 && s < L - TUN - 60;
    ok(far.lanes(s) === 1 || !in60, `${far.lanes(s)} lanes at ${s}`);
    ok(near(far.lane(s), 2.1, 1e-9) || !in60, `the lane lies at ${far.lane(s)} at ${s}`);
    ok(w >= T.HALF - 1e-9 && path.room(s, 1) <= w, `width ${w} at ${s}`);
    if (in60 && w > T.HALF + 0.05) broad++;
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    taper = Math.max(taper, Math.abs(far.half(s + 1) - w));
    high = Math.max(high, path.y(s));
    if (path.curve(s) && in60) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
    // nowhere long that is both straight and level
    flat = !path.curve(s) && Math.abs(far.grade(s, 0)) < 0.004 ? flat + 1 : 0;
    longest = Math.max(longest, flat);
    ok(!far.mirror(s) || (Math.abs(path.y(s)) < 0.02 && Math.abs(far.grade(s, 0)) < 1e-4), `the road mirror on a slope at ${s}`);
  }
  ok(L > 12000 && L < 15000 && steep > 0.05 && steep < 0.09 && kink < 0.003 && taper < 0.18 && tight >= 74, `tama: ${L} m, steepest ${steep}, kink ${kink}, taper ${taper}, tightest ${tight}`);
  ok(high > T.LAKE && Math.abs(path.y((T.PLACE.dam[0] + T.PLACE.dam[1]) / 2) - T.HIGH) < 0.05, `the road over the dam lies at ${path.y((T.PLACE.dam[0] + T.PLACE.dam[1]) / 2)}`);
  for (let s = 3100; s < T.PLACE.dam[1]; s += 3) ok(path.y(s) > T.LAKE + 1.5, `the lake over the road at ${s}`);
  let off = 0;
  for (let s = TUN + 60; s < L - TUN - 60; s += 41) {
    const q = path.pos(s, 2.5),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 2.5));
  }
  ok(off < 1, `tama: nearest off by ${off}`);
  // walls all along; the rows of blocks at both ends
  const b = new Body(specOf('tsubame', {}));
  const where = [];
  let out = 0,
    moved = 0;
  for (let s = 6; s < L - 6; s += 29)
    for (const side of [-1, 1]) {
      const w = far.half(s);
      if (Math.abs(s - T.PLACE.cross) < 12) continue; // the bars: below
      N.streets.ramps = true;
      b.place(s, side * (w - 2), 20, 0);
      const was = b.lat;
      far.walls(b);
      moved = Math.max(moved, Math.abs(b.lat - was));
      b.place(s, side * (w + 0.5), 20, side * 0.2);
far.walls(b);
      // each corner of the car against the edge where that corner is
      const c = Math.cos(b.psi),
        q = Math.sin(b.psi);
      let over = 0;
      for (const u of [b.off - b.length / 2, b.off + b.length / 2])
        for (const v of [-b.width / 2, b.width / 2]) over = Math.max(over, side * (b.lat + u * q + v * c) - far.half(b.s + u * c - v * q, side));
      if (over > 0.12) (out++, where.push(`${f(b.s)} ${f(over, 2)}`));
    }
  ok(moved < 1e-9 && out === 0, `tama: walls moved a car inside by ${moved}, left ${out} outside: ${where.join(', ')}`);
  for (const [s, way] of [[TUN - 40, -1], [L - TUN + 40, 1]]) {
    N.streets.ramps = true;
    b.place(s + way * 2, way * -2.1, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(b), `tama: something in the way at the open end ${s}`);
    N.streets.ramps = false;
    ok(far.walls(b)?.v > 0 && (b.s - s) * way + b.reach(way, 0) <= 0.02, `tama: through the shut end at ${s} (s ${f(b.s)})`);
  }
  // the crossing: no train is met, no closed bar crossed, nobody waits longer than a train takes, whenever a car arrives
  {
    const X = T.cross;
    let met = 0,
      passed = 0, // steps with a train on the road, and with a car at a bar: that there is something to see here at all
      held = 0,
      stuck = 0,
      n = 0;
    for (const v of [6, 13, 22, 40])
      for (let t0 = 0; t0 < 44; t0 += 0.5) {
        X.reset();
        X.call();
        n++;
        const way = n % 2 ? 1 : -1,
          at = T.PLACE.cross;
        for (let t = 0; t < t0; t += 1 / 60) X.step(1 / 60, null, []);
        b.place(at - way * 60, -way * 2.1, v, way > 0 ? 0 : Math.PI);
        let t = 0;
        for (; t < 60 && (b.s - at) * way < 30; t += 1 / 60) {
          const car = { s: b.s, fore: b.reach(1, 0), aft: b.reach(-1, 0) };
          b.s += b.along() * (1 / 60);
          const h = X.walls(b);
          if (h) b.place(b.s, b.lat, 0, b.psi);
          else if (Math.abs(b.along()) < 1) b.place(b.s, b.lat, 2, b.psi); // tries again
          X.step(1 / 60, car, []);
          const over = Math.abs(b.s - at) < 1.6 + b.length / 2;
          if (over && X.train && X.u > -3 && X.tail < 3) met++;
          if (X.train && X.u > -3 && X.tail < 3) passed++;
          if (h) held++;
        }
        if (t >= 60) stuck++;
      }
    ok(passed > 1000 && held > 50 && !met && !stuck, `the crossing: ${met} steps with a car and the train in one place, ${stuck} of ${n} never came over; train on the road for ${passed} steps, bars held for ${held}`);
  }
  let ways = 0;
  for (const [a, sa, c, sc, by] of [
    ['shinjuku', 1500, 'tama', 11150, ['chuodo']],
    ['hibiya', 600, 'tama', 7900, ['chuodo']],
    ['tama', 11150, 'chuodo', 3000, []],
    ['tama', 3000, 'shinjuku', 2000, []],
    ['tama', 900, 'hibiya', 600, []],
    ['chuodo', 700, 'tama', 5000, []],
    ['bay', 1200, 'tama', 7900, ['chuodo']],
  ]) {
    const w = N.route({ road: a, s: sa }, { road: c, s: sc });
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back && by.every(id => w.legs.some(l => l.road === id)), `no way from ${a} to ${c} by ${by}`);
    if (w) (ways++, console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`));
  }
  const m0 = N.plan('tama', R.to),
    m1 = N.plan('chuodo', N.ROAD.chuodo.from);
  ok(near(m0.x, m1.x, 0.6) && near(m0.y, m1.y, 0.6), `tama and chuodo do not meet on the map (${f(m0.x - m1.x)}, ${f(m0.y - m1.y)})`);
  console.log(`tama: ${L} m, one lane each way, ${broad} m with a place to pull over; 0 to ${f(high)} m, steepest ${f(steep * 100)} %, tightest bend ${f(tight)} m, at most ${longest} m level and straight`);
}
// 5. Mt Kurokami: up from the lake road by a turn-off (js/turnoff.js), out at the top through a tunnel
{
  const p = P.PLACES[10],
    far = p.road,
    { path } = far,
    L = path.len,
    R = N.ROAD.kurokami,
    W = K.WAYIN,
    V = N.ROAD['kurokami-way'];
  ok(p.id === 'kurokami' && P.isFar(10) && P.farOf(10) === far && !p.keep && R.far === far && N.remote('kurokami'), 'Mt Kurokami is not place 10, or not a far one');
  ok(N.ROADS.indexOf(R) > 30 && N.ROADS.indexOf(V) > N.ROADS.indexOf(R) && V.di === 9 && P.farRoadOf(9, 'kurokami-way') === W, 'its roads are not behind the older ones');
  ok(R.from === N.SWAP && R.to === L - N.SWAP, `kurokami: from ${R.from} to ${R.to}`);
  let bend = 0,
    level = 0;
  for (let s = 0; s <= TUN; s += 5) {
    if (s) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200), Math.abs(W.path.curve(W.path.len - s) - 1 / 200));
    // the change of world is inside: the same height for as long as anything of the other tunnel can be seen
    level = Math.max(level, Math.abs(path.y(s)), Math.abs(path.y(L - s) - path.y(L)), Math.abs(W.path.y(W.path.len - s) - W.path.y(W.path.len)));
  }
  ok(bend < 1e-9 && level < 1e-6, `kurokami: its tunnels are not the city's (bend ${bend}, off level ${level})`);
  let steep = 0,
    kink = 0,
    tight = 1e9,
    high = 0,
    taper = 0,
    off = 0,
    itself = 1e9;
  for (let s = TUN; s <= L - TUN; s++) {
    ok(far.half(s) >= K.HALF - 1e-9 && path.room(s, 1) <= far.half(s), `width ${far.half(s)} at ${s}`);
    ok((s <= TUN || s >= L - TUN) || (far.lanes(s) === 1 && near(far.lane(s), 2.1, 1e-9)), `${far.lanes(s)} lanes at ${s}: a lay-by is no second lane`);
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    taper = Math.max(taper, Math.abs(far.half(s + 1) - far.half(s)));
    high = Math.max(high, path.y(s));
    if (path.curve(s)) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
    ok(!far.mirror(s), `a road mirror on the mountain at ${s}`);
  }
  const at = [];
  for (let s = 0; s <= L; s += 6) at.push([path.at(s).x, path.at(s).z]);
  for (let i = 0; i < at.length; i++) for (let j = i + 34; j < at.length; j++) itself = Math.min(itself, Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]));
  for (let s = TUN + 60; s < L - TUN - 60; s += 41) {
    const q = path.pos(s, 2.5),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 2.5));
  }
  ok(L > 8500 && L < 9500 && Math.abs(high - K.TOP) < 1 && steep < 0.075 && kink < 0.003 && taper < 0.18 && tight > 45 && itself > 37 && off < 1, `kurokami: ${L} m, ${high} m up, steepest ${steep}, kink ${kink}, taper ${taper}, tightest ${tight}, ${itself} m from itself, nearest off by ${off}`);
  // the snow: seen beside the road long before it is on it, none in the tunnel, never a jump
  let jump = 0,
    first = 0;
  for (let s = 0; s < L; s++) {
    jump = Math.max(jump, Math.abs(far.snow(s + 1) - far.snow(s)));
    if (!first && far.snow(s) > 0.02) first = s;
  }
  ok(jump < 0.05 && far.snow(L - TUN) === 0 && first > K.PLACE.white + 80 && K.drift(first - 150) > 0.5 && far.snow(K.PLACE.park) > 0.5, `snow: under the wheels from ${first}, beside the road ${f(K.drift(first - 150), 2)} 150 m before, a step of ${jump}`);
  // walls all along, the rows of blocks at both ends
  const b = new Body(specOf('tsubame', {})),
    corners = (Q, c) => {
      const cs = Math.cos(c.psi),
        q = Math.sin(c.psi);
      let over = 0;
      for (const u of [c.off - c.length / 2, c.off + c.length / 2])
        for (const v of [-c.width / 2, c.width / 2]) {
          const s = c.s + u * cs - v * q,
            l = c.lat + u * q + v * cs;
          over = Math.max(over, Math.abs(l) - Q.half(s, Math.sign(l)));
        }
      return over;
    };
  let out = 0,
    moved = 0;
  for (const [Q, a, z] of [
    [far, 6, L - 6],
    [W, W.mouth + 40, W.path.len - 6],
  ])
    for (let s = a; s < z; s += 23)
      for (const side of [-1, 1]) {
        if (Q === far && side < 0 && Math.abs(s - K.PLACE.coast) < 24) continue; // the mouth of the way to the coast: part 7
        const w = Q.half(s, side);
        N.streets.ramps = true;
        b.place(s, side * (w - 2), 20, 0);
        const was = b.lat;
        Q.walls(b);
        moved = Math.max(moved, Math.abs(b.lat - was));
        b.place(s, side * (w + 0.5), 20, side * 0.2);
        Q.walls(b);
        out = Math.max(out, corners(Q, b));
      }
  ok(moved < 1e-9 && out < 0.12, `kurokami: walls moved a car inside by ${moved}, left one ${f(out, 2)} m outside`);
  for (const [s, way] of [
    [TUN - 40, -1],
    [L - TUN + 40, 1],
  ]) {
    N.streets.ramps = true;
    b.place(s + way * 2, way * -2.1, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(b), `kurokami: something in the way at the open end ${s}`);
    N.streets.ramps = false;
    ok(far.walls(b)?.v > 0 && (b.s - s) * way + b.reach(way, 0) <= 0.02, `kurokami: through the shut end at ${s} (s ${f(b.s)})`);
  }
  // the mouth on the lake: the car goes over from one road to the other without a break, and no corner of it through the banks
  N.streets.ramps = true;
  const T9 = N.ROAD.tama.far,
    world = (Q, c) => {
      const q = Q.path.pos(c.s, c.lat);
      return [q.x, q.y, q.z, Q.path.at(c.s).a + c.psi];
    },
    round = [-1, 1].map(k => W.corner(k).map(([x, z]) => W.local(x, z))),
    /** How far a place in the world is outside both roads and the rounded corners between them */
    outside = (x, z) => {
      const [d, l] = W.local(x, z);
      let a = d > 5 ? Math.abs(l) - W.half(W.mouth + d, Math.sign(l)) : 9;
      if (a > 0) {
        const u = round[l < 0 ? 0 : 1];
        for (let i = 0; i + 1 < u.length; i++) {
          const [d0, l0] = u[i],
            [d1, l1] = u[i + 1],
            t = Math.max(0, Math.min(1, ((d - d0) * (d1 - d0) + (l - l0) * (l1 - l0)) / ((d1 - d0) ** 2 + (l1 - l0) ** 2)));
          a = Math.min(a, Math.hypot(d - d0 - t * (d1 - d0), l - l0 - t * (l1 - l0)));
        }
      }
      const q = T9.nearest(x, z);
      if (!q) return a;
      const c = T9.path.at(q.s),
        lat = (x - c.x) * Math.cos(c.a) + (z - c.z) * Math.sin(c.a);
      return Math.min(a, Math.abs(lat) - T9.half(q.s, Math.sign(lat)));
    };
  let seed = 7,
    crossed = 0,
    gap = 0,
    lift = 0,
    turned = 0,
    through = 0,
    on = false;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    slip = to => {
      const from = on ? W : T9,
        w = world(from, b);
      if (W.pass(b, on) === null) return;
      on = to;
      crossed++;
      const v = world(on ? W : T9, b),
        a = w[3] - v[3];
      gap = Math.max(gap, Math.hypot(w[0] - v[0], w[2] - v[2]));
      lift = Math.max(lift, Math.abs(w[1] - v[1]));
      turned = Math.max(turned, Math.abs(Math.sin(a / 2)));
    };
  b.place(W.at, 0, 12, 1);
  for (let n = 0; n < 150000; n++) {
    if (n % 300 === 0) b.psi = r() * 6.28;
    b.s += Math.cos(b.psi) * 0.15;
    b.lat += Math.sin(b.psi) * 0.15;
    const hit = (on ? W : T9).walls(b);
    slip(!on);
    if ((!on && Math.abs(b.s - W.at) > 50) || (on && b.s > W.mouth + 60)) ((on = false), b.place(W.at + (r() - 0.5) * 20, 0, 12, r() * 6.28));
    const Q = on ? W : T9,
      q = Q.path.pos(b.s, b.lat),
      a = Q.path.at(b.s).a + b.psi;
    for (const u of [b.off - b.length / 2, b.off + b.length / 2])
      for (const v of [-b.width / 2, b.width / 2]) through = Math.max(through, outside(q.x + Math.sin(a) * u + Math.cos(a) * v, q.z - Math.cos(a) * u + Math.sin(a) * v));
    if (hit) b.psi += (r() - 0.5) * 1.5;
  }
  ok(crossed > 80 && gap < 1e-6 && lift < 0.02 && turned < 1e-6, `the mouth: ${crossed} times over it, off by ${gap} m, ${lift} m in height, ${turned} in heading`);
  ok(through < 0.3, `the mouth: a corner of the car ${f(through, 2)} m inside a bank`);
  N.streets.ramps = false;
  on = false;
  let into = 0;
  for (let n = 0; n < 4000; n++) {
    b.place(W.at + (r() - 0.5) * 26, 4 + r() * 3, 15, r() * 6.28);
    T9.walls(b);
    if (W.pass(b, false) !== null) into++;
  }
  ok(!into, `shut, the mouth lets a car in ${into} times`);
  // ways there and back
  N.streets.ramps = true;
  ok(N.exits('kurokami', -1).join() === 'kurokami-way' && N.exits('kurokami-way', 1).join() === 'kurokami' && N.exits('kurokami', 1).join() === 'bay,pass', `ways out: ${N.exits('kurokami', -1)}, ${N.exits('kurokami', 1)}`);
  for (const [a, sa, c, sc, by] of [
    ['tama', 11150, 'kurokami', 3600, ['kurokami-way']],
    ['tama', 2000, 'kurokami', 8000, ['kurokami-way']],
    ['shinjuku', 1500, 'kurokami', 3600, ['chuodo', 'tama', 'kurokami-way']],
    ['kurokami', 1500, 'tama', 11150, ['kurokami-way']],
    ['kurokami', 1500, 'tama', 900, ['kurokami-way']],
    ['kurokami', 8000, 'bay', 900, []],
  ]) {
    const w = N.route({ road: a, s: sa }, { road: c, s: sc });
    ok(w && w.len > 0 && Number.isFinite(w.len) && by.every(id => w.legs.some(l => l.road === id)), `no way from ${a} to ${c} by ${by}`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  N.streets.ramps = false;
  ok(N.route({ road: 'tama', s: 11150 }, { road: 'kurokami', s: 3600 }) === null, 'a way up while the mouth is shut');
  // its garage, events and traps stand on it, clear of the tunnels
  ok(SHOPS.find(q => q.id === 'garage-kurokami').s === K.PLACE.garage, 'its garage is not where it is drawn');
  const here = [...EVENTS, ...TRAPS, ...SHOPS].filter(q => q.road === 'kurokami');
  ok(here.length === 9 && here.every(q => q.di === 10 && q.far && q.s > TUN + 60 && q.s < L - TUN - 60), `what stands on it: ${here.map(q => q.id)}`);
  console.log(`kurokami: ${f(L)} m, ${f(high)} m up, steepest ${f(steep * 100)} %, tightest bend ${f(tight)} m, ${f(itself)} m from itself; snow under the wheels from ${first}; the mouth crossed ${crossed} times, a corner at most ${f(through, 2)} m into a bank`);
}
// 6. the Shonan coast: from the Wangan's far end, one lane each way, out through the tunnel under the island to the city
{
  const p = P.PLACES[H.SHONAN],
    far = p.road,
    { path } = far,
    L = path.len,
    R = N.ROAD.shonan;
  ok(p.id === 'shonan' && P.isFar(11) && P.farOf(11) === far && !p.keep && R.far === far && N.remote('shonan'), 'the Shonan coast is not place 11, or not a far one');
  // stored ghosts know a road by its number: this one comes after every older road, and after the mountain's once that is there
  ok(N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'tama') && N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'kurokami'), 'its road stands before an older one');
  ok(R.from === N.SWAP && R.to === L - N.SWAP, `shonan: from ${R.from} to ${R.to}`);
  let bend = 0,
    wide = 0,
    tall = 0;
  for (let s = 0; s <= TUN; s += 5) {
    if (s) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200));
    for (const q of [s, L - s]) ((wide = Math.max(wide, Math.abs(far.half(q) - F.IN_TUNNEL))), (tall = Math.max(tall, Math.abs(path.y(q)))));
  }
  ok(bend < 1e-9 && wide < 1e-9 && tall < 1e-6, `shonan: its two tunnels are not the city's (bend ${bend}, width ${wide}, height ${tall})`);
  ok(N.exits('shonan', -1).join() === 'wangan' && N.exits('wangan', 1).join() === 'shonan', `between the Wangan and the coast: ${N.exits('shonan', -1)}, ${N.exits('wangan', 1)}`);
  for (const lat of [-2.1, -5.4, -8.7]) ok(N.pick('wangan', 1, lat) === 'shonan', `lane ${lat} of the Wangan leads to ${N.pick('wangan', 1, lat)}`);
  for (const lat of [2.1, 5.4]) ok(N.pick('shonan', -1, lat) === 'wangan', `out at the Wangan's end by lane ${lat}`);
  ok(N.exits('shonan', 1).join() === 'roppongi,hibiya' && N.pick('shonan', 1, -2.1) === 'roppongi' && N.pick('shonan', 1, -5.4) === 'hibiya', `out at the island's end: ${N.exits('shonan', 1)}`);
  for (const [from, dir] of [['roppongi', -1], ['hibiya', -1], ['bay', 1], ['yasukuni', 1]]) ok(!N.exits(from, dir).slice(0, 2).includes('shonan'), `${from} leads into the island's tunnel`);
  let steep = 0,
    kink = 0,
    taper = 0,
    tight = 1e9,
    high = 0,
    broad = 0;
  for (let s = TUN; s <= L - TUN; s++) {
    const w = far.half(s),
      in60 = s > TUN + 60 && s < L - TUN - 60;
    ok(far.lanes(s) === 1 || !in60, `${far.lanes(s)} lanes at ${s}`);
    ok(near(far.lane(s), 2.1, 1e-9) || !in60, `the lane lies at ${far.lane(s)} at ${s}`);
    ok(w >= H.HALF - 1e-9 && path.room(s, 1) <= w, `width ${w} at ${s}`);
    if (in60 && w > H.HALF + 0.05) broad++;
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    taper = Math.max(taper, Math.abs(far.half(s + 1) - w));
    high = Math.max(high, path.y(s));
    if (path.curve(s) && in60) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
    ok(!far.mirror(s) || (Math.abs(path.y(s)) < 0.02 && Math.abs(far.grade(s, 0)) < 1e-4), `the road mirror on a slope at ${s}`);
    ok(path.y(s) > H.SEA + 4, `the road in the sea at ${s}`);
  }
  ok(L > 7200 && L < 9200 && steep < 0.16 && kink < 0.004 && taper < 0.18 && tight >= 86, `shonan: ${L} m, steepest ${steep}, kink ${kink}, taper ${taper}, tightest ${tight}`);
  let off = 0;
  for (let s = TUN + 60; s < L - TUN - 60; s += 41) {
    const q = path.pos(s, 2.5),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 2.5));
  }
  ok(off < 1, `shonan: nearest off by ${off}`);
  const b = new Body(specOf('tsubame', {}));
  let out = 0,
    moved = 0;
  for (let s = 6; s < L - 6; s += 29)
    for (const side of [-1, 1]) {
      const w = far.half(s);
      N.streets.ramps = true;
      b.place(s, side * (w - 2), 20, 0);
      const was = b.lat;
      far.walls(b);
      moved = Math.max(moved, Math.abs(b.lat - was));
      b.place(s, side * (w + 0.5), 20, side * 0.2);
      far.walls(b);
      const c = Math.cos(b.psi),
        q = Math.sin(b.psi);
      let over = 0;
      for (const u of [b.off - b.length / 2, b.off + b.length / 2])
        for (const v of [-b.width / 2, b.width / 2]) over = Math.max(over, side * (b.lat + u * q + v * c) - far.half(b.s + u * c - v * q, side));
      if (over > 0.12) out++;
    }
  ok(moved < 1e-9 && out === 0, `shonan: walls moved a car inside by ${moved}, left ${out} outside`);
  for (const [s, way] of [[TUN - 40, -1], [L - TUN + 40, 1]]) {
    N.streets.ramps = true;
    b.place(s + way * 2, way * -2.1, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(b), `shonan: something in the way at the open end ${s}`);
    N.streets.ramps = false;
    ok(far.walls(b)?.v > 0 && (b.s - s) * way + b.reach(way, 0) <= 0.02, `shonan: through the shut end at ${s} (s ${f(b.s)})`);
  }
  // the train: every halt served, back in its tunnel, never faster than a train; its track clear of the road
  const K = H.train,
    draws = Math.random;
  let chance = 0;
  Math.random = () => (chance++, draws());
  for (const way of [1, -1])
    for (const beside of [null, 8, 22, 40])
      for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
        K.reset();
        K.call(way);
        const at = [];
        let t = 0,
          top = 0,
          wild = 0;
        for (; t < 1200 && K.on; t += dt) {
          const v = K.v;
          K.step(dt, beside);
          if (K.on && K.v) wild = Math.max(wild, Math.abs(K.v - v) / dt);
          top = Math.max(top, K.v);
          if (K.rest > 0 && at[at.length - 1] !== K.past) (at.push(K.past), ok(near(K.u, H.HALTS[K.past], 0.6), `the train stands ${f(K.u - H.HALTS[K.past], 2)} m off its halt`));
        }
        ok(!K.on && at.join() === (way > 0 ? '0,1,2' : '2,1,0') && top < 23.5 && wild < 2, `the train, way ${way}, beside ${beside}, step ${dt}: halts ${at}, top ${top}, ${wild} m/s2, ${t} s`);
      }
  K.due(H.HALTS[2], 3);
  const u = K.u;
  K.due(H.HALTS[2], 3 - 1 / 60);
  ok(near(K.u - u, K.v / 60, 0.02), 'the timetable jumps');
  K.due(H.HALTS[2], -2);
  ok(K.u === H.HALTS[2] && K.doors === 1, 'the timetable does not end at the last halt');
  K.reset();
  Math.random = draws;
  ok(chance === 0, `the train drew ${chance} chance numbers`);
  let clear = 1e9;
  for (let q = H.OPEN[0][0]; q < H.OPEN[1][1]; q += 3) {
    const o = H.TRACK.at(q),
      g = far.nearest(o.x, o.z);
    if (g && !(q > H.OPEN[0][1] && q < H.OPEN[1][0])) clear = Math.min(clear, g.d - far.half(g.s));
  }
  ok(clear > 3, `the track lies ${f(clear)} m from the edge of the road`);
  for (const [a, sa, c, sc, by] of [
    ['wangan', 13000, 'shonan', 2460, []],
    ['bay', 1200, 'shonan', 6500, ['wangan']],
    ['shinjuku', 1500, 'shonan', 900, ['wangan']],
    ['shonan', 6900, 'roppongi', 900, []],
    ['shonan', 1000, 'hibiya', 600, []],
    ['shonan', 900, 'wangan', 9000, []],
  ]) {
    N.streets.ramps = true;
    const w = N.route({ road: a, s: sa }, { road: c, s: sc });
    N.streets.ramps = false;
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back && by.every(id => w.legs.some(l => l.road === id)), `no way from ${a} to ${c} by ${by}`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  for (const [m0, m1, n] of [
    [N.plan('shonan', R.from), N.plan('wangan', N.ROAD.wangan.to), 'the Wangan'],
    [N.plan('shonan', R.to), N.plan('roppongi', N.ROAD.roppongi.from), 'Roppongi'],
  ])
    ok(near(m0.x, m1.x, 0.6) && near(m0.y, m1.y, 0.6), `shonan and ${n} do not meet on the map (${f(m0.x - m1.x)}, ${f(m0.y - m1.y)})`);
  console.log(`shonan: ${L} m, one lane each way, ${broad} m with a place to pull over; 0 to ${f(high)} m, steepest ${f(steep * 100)} %, tightest bend ${f(tight)} m; track ${Math.round(H.TRACK.len)} m, ${f(clear)} m clear of the road`);
}
// 6. Shibuya: in by a slip road from Shinjuku, out by a tunnel at each end; the great crossing, the railway, the narrow parts
{
  const p = P.PLACES[B.SHIBUYA],
    far = p.road,
    { path } = far,
    L = path.len,
    R = N.ROAD.shibuya;
  ok(p.id === 'shibuya' && p.di === 12 && P.isFar(12) && P.farOf(12) === far && !p.keep && R.far === far && N.remote('shibuya'), 'Shibuya is not place 12, or not a far one');
  ok(N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'shonan') && N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'kurokami'), 'its road stands before an older one');
  let bend = 0,
    wide = 0,
    tall = 0;
  for (let s = 0; s <= TUN; s += 5) {
    if (s) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200));
    for (const q of [s, L - s]) ((wide = Math.max(wide, Math.abs(far.half(q) - F.IN_TUNNEL))), (tall = Math.max(tall, Math.abs(path.y(q)))));
  }
  ok(bend < 1e-9 && wide < 1e-9 && tall < 1e-6, `shibuya: its two tunnels are not the city's (bend ${bend}, width ${wide}, height ${tall})`);
  // out only: nobody else's fork has changed
  ok(N.exits('shibuya', -1).join() === 'roppongi' && N.pick('shibuya', -1, 2.1) === 'roppongi' && N.pick('shibuya', -1, 5.4) === 'roppongi', `out at the Aoyama end: ${N.exits('shibuya', -1)}`);
  ok(N.exits('shibuya', 1).join() === 'shinjuku,yasukuni' && N.pick('shibuya', 1, -2.1) === 'shinjuku' && N.pick('shibuya', 1, -5.4) === 'yasukuni', `out at the Yamate end: ${N.exits('shibuya', 1)}`);
  for (const id of ['roppongi', 'shinjuku', 'bay', 'yasukuni', 'hibiya', 'chuodo', 'wangan', 'tama', 'shonan'])
    for (const dir of [1, -1]) ok(!N.exits(id, dir).slice(0, 2).includes('shibuya'), `${id} leads into Shibuya through a tunnel`);
  // height, width, bends
  let steep = 0,
    kink = 0,
    taper = 0,
    tight = 1e9,
    high = 0,
    single = 0;
  for (let s = TUN; s <= L - TUN; s++) {
    const w = far.half(s);
    if (far.lanes(s) === 1) single++;
    ok(far.lanes(s) <= 2 && w >= 4.9 && path.room(s, 1) <= w, `width ${w}, ${far.lanes(s)} lanes at ${s}`);
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    if (Math.abs(s - B.PLACE.cross) > 105) taper = Math.max(taper, Math.abs(far.half(s + 1) - w));
    high = Math.max(high, path.y(s));
    if (path.curve(s) && s > TUN + 60 && s < L - TUN - 60) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
    ok(!far.mirror(s) || (Math.abs(path.y(s)) < 0.02 && Math.abs(far.grade(s, 0)) < 1e-4), `the road mirror on a slope at ${s} (${path.y(s)})`);
  }
  ok(far.mirror(B.PLACE.cross) === 1 && far.half(B.PLACE.cross) > 22, 'no wet street at the great crossing, or no room');
  ok(L > 6000 && L < 7500 && steep < 0.08 && kink < 0.004 && taper < 0.18 && tight >= 57, `shibuya: ${L} m, steepest ${steep}, kink ${kink}, taper ${taper}, tightest ${tight}`);
  let off = 0;
  for (let s = TUN + 60; s < L - TUN - 60; s += 41) {
    const q = path.pos(s, 2.5),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 2.5));
  }
  ok(off < 1, `shibuya: nearest off by ${off}`);
  // walls: a car inside is left alone, one outside is brought back, past the slip road's mouth and round the crossing too
  const b = new Body(specOf('tsubame', {}));
  let out = 0,
    moved = 0;
  for (const free of [true, false])
    for (let s = 6; s < L - 6; s += 13)
      for (const side of [-1, 1]) {
        const w = far.half(s);
        N.streets.ramps = free;
        b.place(s, side * (w - 2), 20, 0);
        const was = b.lat;
        if (Math.abs(s - TUN + 40) > 6 && Math.abs(s - L + TUN - 40) > 6) far.walls(b);
        // (where the crossing opens and closes the wall runs across the car's nose or tail)
        const closing = Math.abs(far.half(s + 3) - far.half(s - 3)) > 1;
        if (!closing) moved = Math.max(moved, Math.abs(b.lat - was));
        else ok(Math.abs(b.lat - was) < 0.3, `shibuya: moved ${b.lat - was} at ${s}, where the crossing closes`);
        b.place(s, side * (w + 0.5), 20, side * 0.2);
        far.walls(b);
        // (the lane from Shinjuku lies beyond the edge: tools/ramps.mjs has its walls)
        const { X } = B.road.slip;
        if (side < 0 && s > X.zs - 12 && s < X.ze + 2) continue;
        const c = Math.cos(b.psi),
          q = Math.sin(b.psi);
        let over = 0;
        for (const u of [b.off - b.length / 2, b.off + b.length / 2])
          for (const v of [-b.width / 2, b.width / 2]) over = Math.max(over, side * (b.lat + u * q + v * c) - far.half(b.s + u * c - v * q, side));
        if (over > 0.2) out++;
      }
  ok(moved < 1e-9 && out === 0, `shibuya: walls moved a car inside by ${moved}, left ${out} outside`);
  for (const [s, way] of [[TUN - 40, -1], [L - TUN + 40, 1]]) {
    N.streets.ramps = true;
    b.place(s + way * 2, way * -2.1, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(b), `shibuya: something in the way at the open end ${s}`);
    N.streets.ramps = false;
    ok(far.walls(b)?.v > 0 && (b.s - s) * way + b.reach(way, 0) <= 0.02, `shibuya: through the shut end at ${s} (s ${f(b.s)})`);
  }
  for (const [a, sa, c, sc, by] of [
    ['shinjuku', 900, 'shibuya', 3400, ['shibuya-out', 'shibuya-in']],
    ['roppongi', 1200, 'shibuya', 3400, ['shinjuku']],
    ['yasukuni', 600, 'shibuya', 1500, ['shinjuku']],
    ['shibuya', 3400, 'roppongi', 900, []],
    ['shibuya', 3400, 'shinjuku', 900, []],
    ['shibuya', 5000, 'yasukuni', 600, []],
  ]) {
    N.streets.ramps = true;
    const w = N.route({ road: a, s: sa }, { road: c, s: sc });
    N.streets.ramps = false;
    const roads = [...new Set((w?.legs || []).map(l => l.road))];
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back && by.every(id => roads.some(r => r.startsWith(id))), `no way from ${a} to ${c} by ${by} (${roads})`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${roads.join(', ')}`);
  }
  for (const [m0, m1, n] of [
    [N.plan('shibuya', R.from), N.plan('roppongi', N.ROAD.roppongi.to), 'Roppongi'],
    [N.plan('shibuya', R.to), N.plan('shinjuku', N.ROAD.shinjuku.from), 'Shinjuku'],
  ])
    ok(near(m0.x, m1.x, 0.6) && near(m0.y, m1.y, 0.6), `shibuya and ${n} do not meet on the map (${f(m0.x - m1.x)}, ${f(m0.y - m1.y)})`);
  console.log(`shibuya: ${L} m, ${single} m of it with one lane each way; up to ${f(high)} m, steepest ${f(steep * 100)} %, tightest bend ${f(tight)} m, the crossing ${f(far.half(B.PLACE.cross) * 2)} m wide`);
}

// 7. Asakusa: in by a slip road from the end of Harumi-dori, out by a tunnel at each end; the lanes, the bridges, the river, its night of lanterns
{
  const p = P.PLACES[A.ASAKUSA],
    far = p.road,
    { path } = far,
    L = path.len,
    R = N.ROAD.asakusa;
  ok(p.id === 'asakusa' && p.di === 13 && P.isFar(13) && P.farOf(13) === far && !p.keep && R.far === far && N.remote('asakusa'), 'Asakusa is not place 13, or not a far one');
  ok(N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'shibuya-in') && N.ROADS.indexOf(R) > N.ROADS.findIndex(r => r.id === 'kurokami'), 'its road stands before an older one');
  let bend = 0,
    wide = 0,
    tall = 0;
  for (let s = 0; s <= TUN; s += 5) {
    if (s) bend = Math.max(bend, Math.abs(path.curve(s) - 1 / 200), Math.abs(path.curve(L - s) - 1 / 200));
    for (const q of [s, L - s]) ((wide = Math.max(wide, Math.abs(far.half(q) - F.IN_TUNNEL))), (tall = Math.max(tall, Math.abs(path.y(q)))));
  }
  ok(bend < 1e-9 && wide < 1e-9 && tall < 1e-6, `asakusa: its two tunnels are not the city's (bend ${bend}, width ${wide}, height ${tall})`);
  // out only: nobody else's fork has changed
  ok(N.exits('asakusa', -1).join() === 'shinjuku,hibiya' && N.pick('asakusa', -1, 2.1) === 'shinjuku' && N.pick('asakusa', -1, 5.4) === 'hibiya', `out at the Mukojima end: ${N.exits('asakusa', -1)}`);
  ok(N.exits('asakusa', 1).join() === 'bay,pass' && N.pick('asakusa', 1, -2.1) === 'bay' && N.pick('asakusa', 1, -5.4) === 'pass', `out at the tower's end: ${N.exits('asakusa', 1)}`);
  for (const id of ['roppongi', 'shinjuku', 'bay', 'yasukuni', 'hibiya', 'chuodo', 'wangan', 'tama', 'shonan', 'pass', 'shibuya'])
    for (const dir of [1, -1]) ok(!N.exits(id, dir).slice(0, 2).includes('asakusa'), `${id} leads into Asakusa through a tunnel`);
  // height, width, bends
  let steep = 0,
    kink = 0,
    taper = 0,
    tight = 1e9,
    high = 0,
    single = 0;
  for (let s = TUN; s <= L - TUN; s++) {
    const w = far.half(s);
    if (far.lanes(s) === 1) single++;
    ok(far.lanes(s) <= 2 && w >= 4.9 && path.room(s, 1) <= w, `width ${w}, ${far.lanes(s)} lanes at ${s}`);
    steep = Math.max(steep, Math.abs(far.grade(s, 0)));
    kink = Math.max(kink, Math.abs(far.grade(s + 1, 0) - far.grade(s, 0)));
    taper = Math.max(taper, Math.abs(far.half(s + 1) - w));
    high = Math.max(high, path.y(s));
    if (path.curve(s) && s > TUN + 60 && s < L - TUN - 60) tight = Math.min(tight, 1 / Math.abs(path.curve(s)));
  }
  ok(L > 5000 && L < 6000 && single > 900 && steep < 0.08 && kink < 0.004 && taper < 0.18 && tight >= 24, `asakusa: ${L} m, ${single} m of one lane, steepest ${steep}, kink ${kink}, taper ${taper}, tightest ${tight}`);
  console.log(`  asakusa: ${Math.round(L)} m, ${single} m with one lane each way, steepest ${steep.toFixed(3)}, tightest bend ${tight.toFixed(0)} m, highest ${high.toFixed(1)} m`);
  // the river: the road stays off the water but for its three bridges, and is high enough on them
  for (let s = TUN; s < L - TUN; s += 2) {
    const c = path.at(s),
      v = Math.abs(A.riverAt(c.x, c.z).v),
      bridge = ['red', 'blue', 'yellow'].some(id => Math.abs(s - A.PLACE[id]) < 60);
    if (!bridge) ok(v > A.RIVER + far.half(s) || Math.abs(A.riverAt(c.x, c.z).u) > 3000, `the road in the river at ${s} (${v.toFixed(1)} m from its middle)`);
    else if (v < A.RIVER - 8) ok(path.y(s) > A.WATER + 4, `a bridge too low at ${s}`);
  }
  let off = 0;
  for (let s = TUN + 60; s < L - TUN - 60; s += 41) {
    const q = path.pos(s, 2.5),
      g = far.nearest(q.x, q.z);
    off = Math.max(off, Math.abs(g.s - s), Math.abs(g.d - 2.5));
  }
  ok(off < 1, `asakusa: nearest off by ${off}`);
  // walls: a car inside is left alone, one outside is brought back, past the slip road's mouth and round the crossing too
  const b = new Body(specOf('tsubame', {}));
  let out = 0,
    moved = 0;
  for (const free of [true, false])
    for (let s = 6; s < L - 6; s += 13)
      for (const side of [-1, 1]) {
        const w = far.half(s);
        N.streets.ramps = free;
        b.place(s, side * (w - 2), 20, 0);
        const was = b.lat;
        if (Math.abs(s - TUN + 40) > 6 && Math.abs(s - L + TUN - 40) > 6) far.walls(b);
        // (where the crossing opens and closes the wall runs across the car's nose or tail)
        const closing = Math.abs(far.half(s + 3) - far.half(s - 3)) > 1;
        if (!closing) moved = Math.max(moved, Math.abs(b.lat - was));
        else ok(Math.abs(b.lat - was) < 0.3, `asakusa: moved ${b.lat - was} at ${s}, where the crossing closes`);
        b.place(s, side * (w + 0.5), 20, side * 0.2);
        far.walls(b);
        // (the lane from Shinjuku lies beyond the edge: tools/ramps.mjs has its walls)
        const { X } = A.road.slip;
        if (side < 0 && s > X.zs - 12 && s < X.ze + 2) continue;
        const c = Math.cos(b.psi),
          q = Math.sin(b.psi);
        let over = 0;
        for (const u of [b.off - b.length / 2, b.off + b.length / 2])
          for (const v of [-b.width / 2, b.width / 2]) over = Math.max(over, side * (b.lat + u * q + v * c) - far.half(b.s + u * c - v * q, side));
        if (over > 0.2) out++;
      }
  ok(moved < 1e-9 && out === 0, `asakusa: walls moved a car inside by ${moved}, left ${out} outside`);
  for (const [s, way] of [[TUN - 40, -1], [L - TUN + 40, 1]]) {
    N.streets.ramps = true;
    b.place(s + way * 2, way * -2.1, 20, way > 0 ? 0 : Math.PI);
    ok(!far.walls(b), `asakusa: something in the way at the open end ${s}`);
    N.streets.ramps = false;
    ok(far.walls(b)?.v > 0 && (b.s - s) * way + b.reach(way, 0) <= 0.02, `asakusa: through the shut end at ${s} (s ${f(b.s)})`);
  }
  for (const [a, sa, c, sc, by] of [
    ['showa', 500, 'asakusa', 3400, ['asakusa-in']],
    ['bay', 1200, 'asakusa', 4700, ['harumi', 'asakusa-in']],
    ['pass', 1500, 'asakusa', 1500, ['harumi', 'asakusa-in']],
    ['asakusa', 3400, 'bay', 900, []],
    ['asakusa', 1000, 'shinjuku', 900, []],
    ['asakusa', 4700, 'pass', 1200, []],
  ]) {
    N.streets.ramps = true;
    const w = N.route({ road: a, s: sa }, { road: c, s: sc });
    N.streets.ramps = false;
    const roads = [...new Set((w?.legs || []).map(l => l.road))];
    ok(w && w.len > 0 && Number.isFinite(w.len) && !w.back && by.every(id => roads.some(r => r.startsWith(id))), `no way from ${a} to ${c} by ${by} (${roads})`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${roads.join(', ')}`);
  }
  // the night of the paper lanterns: one night in seven, till six in the morning, by the player's own date, and no chance in it
  {
    const draws = Math.random;
    let chance = 0,
      on = 0;
    Math.random = () => (chance++, draws());
    for (let d = 0; d < 364; d++) {
      const evening = A.lanternNight(new Date(2027, 0, 1 + d, 21, 0)),
        late = A.lanternNight(new Date(2027, 0, 2 + d, 5, 59)),
        after = A.lanternNight(new Date(2027, 0, 2 + d, 6, 1));
      if (evening) on++;
      ok(evening === late && !(evening && after), `the night of the lanterns breaks off on day ${d}`);
    }
    Math.random = draws;
    ok(on === 52 && !chance, `${on} nights of lanterns in 52 weeks, ${chance} chance numbers`);
  }
}
// 7. the way between the Shonan coast and Mt Kurokami (js/skyline.js): two side roads whose tunnels are one. Both mouths and the
// road between them driven at random, the level crossing, ways there and round the large loop in both directions
{
  const { SEASIDE, SNOWSIDE, crossing, BARS, U0 } = await import('../js/skyline.js'),
    b = new Body(specOf('tsubame', {})),
    A = N.ROAD.skyline,
    B = N.ROAD['shonan-way'];
  N.streets.ramps = true;
  ok(N.ROADS.slice(-9).map(r => r.id).join() === 'kurokami-way,shonan-way,skyline,shibuya,shibuya-out,shibuya-in,asakusa,asakusa-in-c,asakusa-in-h', `the last roads: ${N.ROADS.slice(-9).map(r => r.id)}`);
  ok(A.di === 11 && B.di === 10 && A.far === SEASIDE && B.far === SNOWSIDE && SEASIDE.at === H.PLACE.mountain && SNOWSIDE.at === K.PLACE.coast, 'the two side roads do not stand where the closed ones did');
  ok(N.exits('skyline', 1).join() === 'shonan-way' && N.exits('shonan-way', -1).join() === 'skyline', 'the two tunnels are not one');
  for (const lat of [-5.4, -2.1, 2.1, 5.4]) ok(N.pick('skyline', 1, lat) === 'shonan-way' && N.pick('shonan-way', -1, lat) === 'skyline', `lane ${lat} in the tunnel`);
  let bend = 0,
    level = 0,
    steep = 0,
    kink = 0;
  for (let s = 0; s <= TUN; s += 5) {
    const y = SEASIDE.path,
      z = SNOWSIDE.path;
    if (s) bend = Math.max(bend, Math.abs(y.curve(y.len - s) - 1 / 200), Math.abs(z.curve(s) - 1 / 200));
    level = Math.max(level, Math.abs(y.y(y.len - s) - y.y(y.len)), Math.abs(z.y(s) - z.y(0)), Math.abs(SEASIDE.half(y.len - s) - F.IN_TUNNEL), Math.abs(SNOWSIDE.half(s) - F.IN_TUNNEL));
  }
  ok(bend < 1e-9 && level < 1e-6, `the tunnels are not the city's (bend ${bend}, level and width ${level})`);
  for (const W of [SEASIDE, SNOWSIDE])
    for (let d = 8; d < W.out; d++) {
      steep = Math.max(steep, Math.abs(W.grade(W.s(d), 0)));
      kink = Math.max(kink, Math.abs(W.grade(W.s(d + 1), 0) - W.grade(W.s(d), 0)));
    }
  ok(steep < 0.09 && kink < 0.012, `steepest ${steep}, kink ${kink}`);
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [W, name] of [
    [SEASIDE, 'the coast'],
    [SNOWSIDE, 'the mountain'],
  ]) {
    const M = N.ROAD[W.main].far,
      world = (Q, c) => {
        const q = Q.path.pos(c.s, c.lat);
        return [q.x, q.y, q.z, Q.path.at(c.s).a + c.psi];
      },
      round = [-1, 1].map(k => W.corner(k).map(([x, z]) => W.local(x, z))),
      /** How far a place in the world is outside both roads and the rounded corners between them */
      outside = (x, z) => {
        const [d, l] = W.local(x, z);
        let a = d > 5 ? Math.abs(l) - W.reach(d, Math.sign(l)) : 9;
        if (a > 0) {
          const u = round[l < 0 ? 0 : 1];
          for (let i = 0; i + 1 < u.length; i++) {
            const [d0, l0] = u[i],
              [d1, l1] = u[i + 1],
              t = Math.max(0, Math.min(1, ((d - d0) * (d1 - d0) + (l - l0) * (l1 - l0)) / ((d1 - d0) ** 2 + (l1 - l0) ** 2)));
            a = Math.min(a, Math.hypot(d - d0 - t * (d1 - d0), l - l0 - t * (l1 - l0)));
          }
        }
        const q = M.nearest(x, z);
        if (!q) return a;
        const c = M.path.at(q.s),
          lat = (x - c.x) * Math.cos(c.a) + (z - c.z) * Math.sin(c.a);
        return Math.min(a, Math.abs(lat) - M.half(q.s, Math.sign(lat)));
      };
    let crossed = 0,
      gap = 0,
      lift = 0,
      turned = 0,
      through = 0,
      on = false;
    b.place(W.at, 0, 12, 1);
    for (let n = 0; n < 150000; n++) {
      if (n % 300 === 0) b.psi = r() * 6.28;
      b.s += Math.cos(b.psi) * 0.15;
      b.lat += Math.sin(b.psi) * 0.15;
      const hit = (on ? W : M).walls(b),
        w = world(on ? W : M, b);
      if (W.pass(b, on) !== null) {
        on = !on;
        crossed++;
        const v = world(on ? W : M, b);
        gap = Math.max(gap, Math.hypot(w[0] - v[0], w[2] - v[2]));
        lift = Math.max(lift, Math.abs(w[1] - v[1]));
        turned = Math.max(turned, Math.abs(Math.sin((w[3] - v[3]) / 2)));
      }
      if ((!on && Math.abs(b.s - W.at) > 50) || (on && W.metres(b.s) > 60)) ((on = false), b.place(W.at + (r() - 0.5) * 20, 0, 12, r() * 6.28));
      const Q = on ? W : M,
        q = Q.path.pos(b.s, b.lat),
        a = Q.path.at(b.s).a + b.psi;
      for (const u of [b.off - b.length / 2, b.off + b.length / 2])
        for (const v of [-b.width / 2, b.width / 2]) through = Math.max(through, outside(q.x + Math.sin(a) * u + Math.cos(a) * v, q.z - Math.cos(a) * u + Math.sin(a) * v));
      if (hit) b.psi += (r() - 0.5) * 1.5;
    }
    ok(crossed > 80 && gap < 1e-6 && lift < 0.02 && turned < 1e-6, `the mouth on ${name}: ${crossed} times over it, off by ${gap} m, ${lift} m in height, ${turned} in heading`);
    ok(through < 0.3, `the mouth on ${name}: a corner of the car ${f(through, 2)} m inside a bank`);
    // on through its tunnel: nobody through the walls
    let out = 0;
    for (let d = 24; d < W.out + TUN / 2; d += 7)
      for (const k of [-1, 1]) {
        const s = W.s(d);
        b.place(s, k * (W.half(s, k) + 0.5), 20, k * 0.2);
        W.walls(b);
        const c = Math.cos(b.psi),
          q = Math.sin(b.psi);
        for (const u of [b.off - b.length / 2, b.off + b.length / 2])
          for (const v of [-b.width / 2, b.width / 2]) out = Math.max(out, k * (b.lat + u * q + v * c) - W.half(b.s + u * c - v * q, k));
      }
    ok(out < 0.12, `${name}: a car ${f(out, 2)} m through a wall of the side road`);
    N.streets.ramps = false;
    let into = 0;
    for (let n = 0; n < 4000; n++) {
      b.place(W.at + (r() - 0.5) * 26, W.side * (4 + r() * 3), 15, r() * 6.28);
      M.walls(b);
      if (W.pass(b, false) !== null) into++;
    }
    ok(!into, `shut, the mouth on ${name} lets a car in ${into} times`);
    N.streets.ramps = true;
    console.log(`  the mouth on ${name}: crossed ${crossed} times, a corner at most ${f(through, 2)} m into a bank`);
  }
  // the level crossing: bars down before the train is there, the train waits for whoever stands on the track, and nobody drives in
  const X = H.train,
    camp = { body: b, road: 'skyline', ev: null },
    draws = Math.random;
  let chance = 0;
  Math.random = () => (chance++, draws());
  for (const way of [1, -1])
    for (const [what, d, push] of [
      ['nobody', 200, 0],
      ['waiting', 22, 0],
      ['pushing in from the hill', 22, -0.05],
      ['on the rails', H.BESIDE, 0],
      ['driving off them', H.BESIDE, 0.05],
      ['driving off them to the sea', H.BESIDE, -0.05],
    ]) {
      X.reset();
      crossing.reset();
      X.call(way);
      X.u = U0 - way * 420;
      let t = 0,
        m = d,
        met = 1e9,
        early = 9,
        in_ = false;
      for (; t < 90 && X.on && (X.u - U0) * way < 60; t += 1 / 60) {
        const busy = crossing.sure;
        if (push && crossing.down > 0.9) m += push;
        b.place(SEASIDE.s(m), 2.1, 0, Math.PI);
        SEASIDE.walls(b);
        m = SEASIDE.metres(b.s);
        if (what === 'pushing in from the hill' && m - b.reach(-1, 0) < BARS[1] - 0.05 && crossing.down > 0.9) in_ = true;
        if (m < 4) ((m = 4), (camp.road = 'x'));
        H.road.guard(camp, 1 / 60);
        X.step(1 / 60, null);
        const nose = crossing.nose();
        if (nose < 1 && crossing.tail() > 0) early = Math.min(early, crossing.down);
        if (m > 9.4 && m < 13.6) met = Math.min(met, Math.max(nose, -crossing.tail()));
        if (!busy && nose < 0 && crossing.tail() > 0) met = Math.min(met, -1);
      }
      camp.road = 'skyline';
      const gone = (X.u - U0) * way >= 60;
      ok(!in_, `the crossing, ${what}: through a bar that is down`);
      ok(gone === (what !== 'on the rails') && (!gone || early > 0.95) && met > 2, `the crossing, train ${way}, ${what}: ${gone ? 'it went by' : 'it did not go by'} after ${f(t)} s, bars ${f(early, 2)} down, ${f(met)} m from a car on the rails`);
    }
  Math.random = draws;
  ok(chance === 0, `the crossing drew ${chance} chance numbers`);
  X.reset();
  crossing.reset();
  // ways there and back, and once round
  const way = (a, sa, c, sc, dir) => N.route({ road: a, s: sa, dir }, { road: c, s: sc });
  for (const [a, sa, c, sc] of [
    ['shonan', 3000, 'kurokami', 7000],
    ['kurokami', 3600, 'shonan', 3420],
    ['shonan', 3000, 'tama', 900],
    ['tama', 9000, 'shonan', 3000],
    ['wangan', 12000, 'kurokami', 3000],
  ]) {
    const w = way(a, sa, c, sc);
    ok(w && ['skyline', 'shonan-way'].every(id => w.legs.some(l => l.road === id)), `no way over the skyline from ${a} to ${c}`);
    if (w) console.log(`  ${a} ${sa} to ${c} ${sc}: ${Math.round(w.len)} m by ${[...new Set(w.legs.map(l => l.road))].join(', ')}`);
  }
  for (const [name, dir, stops] of [
    ['the coast first', [1, 1, 1, -1, 1, 1, 1], [['bay', 700], ['wangan', 9000], ['shonan', 2000], ['kurokami', 4000], ['tama', 9000], ['chuodo', 3000], ['shinjuku', 1000]]],
    ['the mountains first', [-1, -1, -1, -1, 1, -1, -1], [['bay', 700], ['shinjuku', 1000], ['chuodo', 3000], ['tama', 9000], ['kurokami', 4000], ['shonan', 2000], ['wangan', 9000]]],
  ]) {
    let len = 0,
      good = true;
    stops.forEach(([a, sa], i) => {
      const [c, sc] = stops[(i + 1) % stops.length],
        w = way(a, sa, c, sc, dir[i]);
      if (!w || w.back) good = false;
      else len += w.len;
    });
    ok(good && len > 45000, `the large loop, ${name}: ${good}, ${len} m`);
    console.log(`  the large loop, ${name}: ${Math.round(len)} m without turning round`);
  }
  N.streets.ramps = false;
  ok(way('shonan', 3000, 'kurokami', 7000) === null, 'a way up from the coast while the mouths are shut');
  const m0 = N.plan('skyline', A.to),
    m1 = N.plan('shonan-way', B.from);
  ok(near(m0.x, m1.x, 0.6) && near(m0.y, m1.y, 0.6), `the two halves do not meet on the map (${f(m0.x - m1.x)}, ${f(m0.y - m1.y)})`);
  console.log(`the skyline: ${f(A.to - SEASIDE.mouth + SNOWSIDE.mouth - B.from)} m from road to road, steepest ${f(steep * 100)} %`);
}
console.log(bad ? `${bad} FAILED` : 'places ok');
process.exit(bad ? 1 : 0);
