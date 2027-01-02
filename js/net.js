// The road network: the three ring roads, the downtown grid, the tunnel joints between them, one flat plan of the city, and routes.
// Pure data and maths: no DOM and no scene, so it also runs in Node.
import { Path, clamp } from './kit.js';
import { TUN, HALF } from './road.js';
import roppongi from './districts/roppongi.js';
import shinjuku from './districts/shinjuku.js';
import bay from './districts/bay.js';
import { PASS, path as passPath, half, lane, PLACE as PASS_AT } from './passroad.js';
import * as tower from './garageroad.js';
import { build as buildRamps, link, off } from './ramps.js';
import { PLACES, FAR, WAYS, lonely } from './places.js';
import * as hall from './warehouse.js';
import { raise } from './hills.js';

export const DOWN = 3,
  SWAP = TUN / 2,
  RING = ['roppongi', 'shinjuku', 'bay'],
  WALL = 7.75; // where a car's side meets the kerb wall downtown
/** The parking garage has a number of its own but stands in downtown: which part of the city a place belongs to */
export const town = di => PLACES[di]?.town ?? di;
const EDGE = 8, // outer roads run this far past their last crossing
  AVE = [-370, -130, 120, 350],
  STR = [-350, -120, 130, 370],
  mod = (a, n) => ((a % n) + n) % n,
  turnOf = a => mod(a + Math.PI, 2 * Math.PI) - Math.PI;

// ---------------------------------------------------------------- roads
const ringPath = def => new Path([[TUN + 30, 1 / 200], ...def.segs, [TUN + 30, 1 / 200]]);
/** A road with a tunnel at both ends whose straight part runs through (x, z) with heading a, s metres from its start */
function gated(x, z, a, s) {
  const segs = [
      [TUN + 30, 1 / 200],
      [940, 0],
      [TUN + 30, 1 / 200],
    ],
    p = new Path(segs).at(s),
    r = a - p.a,
    c = Math.cos(r),
    q = Math.sin(r);
  return new Path(segs, { x: x - (p.x * c - p.z * q), z: z - (p.x * q + p.z * c), a: r });
}
const straight = (x, z, a, len) => {
  const p = new Path([[len, 0]], { x, z, a });
  p.open = true; // no tunnels at its ends
  return p;
};
const ave = (i, id, name, jp) => ({ id, di: DOWN, name, jp, path: straight(AVE[i], STR[3] + EDGE, 0, STR[3] - STR[0] + 2 * EDGE) }),
  str = (i, id, name, jp) => ({ id, di: DOWN, name, jp, path: straight(AVE[0] - EDGE, STR[i], Math.PI / 2, AVE[3] - AVE[0] + 2 * EDGE) });
const FIRST = 440; // s of the first crossing on the two roads with tunnels
export const ROADS = [
  { id: 'roppongi', di: 0, name: 'Roppongi', jp: '六本木', path: ringPath(roppongi) },
  { id: 'shinjuku', di: 1, name: 'Shinjuku', jp: '新宿', path: ringPath(shinjuku) },
  { id: 'bay', di: 2, name: 'Tokyo Bay', jp: '東京湾', path: ringPath(bay) },
  ave(0, 'hakusan', 'Hakusan-dori', '白山通り'),
  { id: 'hibiya', di: DOWN, name: 'Hibiya-dori', jp: '日比谷通り', path: gated(AVE[1], STR[3], 0, FIRST) },
  ave(2, 'chuo', 'Chuo-dori', '中央通り'),
  ave(3, 'showa', 'Showa-dori', '昭和通り'),
  str(0, 'kuramae', 'Kuramaebashi-dori', '蔵前橋通り'),
  { id: 'yasukuni', di: DOWN, name: 'Yasukuni-dori', jp: '靖国通り', path: gated(AVE[0], STR[1], Math.PI / 2, FIRST) },
  str(2, 'harumi', 'Harumi-dori', '晴海通り'),
  str(3, 'sotobori', 'Sotobori-dori', '外堀通り'),
  { id: 'pass', di: PASS, name: 'Tsukimi Pass', jp: '月見峠', path: passPath, half, lane },
  { id: 'garage', di: tower.GARAGE, name: 'Hoshimi Parking', jp: '星見パーキング', path: tower.path, half: tower.half, lane: tower.lane },
];
/** The slip roads between the expressways and the streets (js/ramps.js), two roads each */
export const { list: RAMPS, roads: SLIP } = buildRamps(id => ROADS.find(r => r.id === id));
ROADS.push(...SLIP);
// the roads of the big map (js/places.js), each with its own width, lanes and height. They come last: stored ghosts know a road by its number
const farRoad = p => ({
  id: p.roads[0],
  di: p.di,
  name: p.name,
  jp: p.jp,
  path: p.road.path,
  half: p.road.half,
  lane: p.road.lane,
  far: p.road,
});
for (const p of FAR) if (!p.ends && !p.later) ROADS.push(farRoad(p));
// a slip road from the ring out to one of them: two more slip roads and their two roads, after everything else
const joined = p => {
  const pair = link(p.link, id => ROADS.find(r => r.id === id));
  RAMPS.push(...pair);
  ROADS.push(...pair.map(X => X.rh));
  p.road.joined?.(pair[1], () => streets.ramps);
};
for (const p of FAR) if (p.link && !p.later) joined(p);
// a place that hangs on another far road by slip roads of its own (js/daikoku.js): its road and theirs, last of all
for (const p of FAR)
  if (p.ends) {
    const R = farRoad(p);
    ROADS.push(R, ...p.ends.roads);
    RAMPS.push(...p.ends.slips);
    p.road.joined(R, () => streets.ramps);
  }
for (const p of FAR) if (p.later === true) ROADS.push(farRoad(p));
// side roads that leave the middle of a far road (js/turnoff.js), after everything else
for (const { id, of, road: W, to } of WAYS) {
  ROADS.push({
    id,
    di: FAR.find(q => q.roads[0] === of).di,
    name: to.name,
    jp: to.jp,
    path: W.path,
    half: W.half,
    lane: W.lane,
    far: W,
  });
  W.open = () => streets.ramps;
  Object.assign(W, { id, main: of });
  ROADS.find(r => r.id === of).far.turnoff = W;
}
// later: 2, behind those too: Shibuya, with the slip road that leads there
for (const p of FAR) if (p.later === 2) (ROADS.push(farRoad(p)), p.link && joined(p));
// later: 3, behind those again: Asakusa, with the slip road from Harumi-dori
for (const p of FAR)
  if (p.later === 3) {
    ROADS.push(farRoad(p));
    const X = off(p.street, id => ROADS.find(r => r.id === id));
    RAMPS.push(X);
    ROADS.push(...X.roads);
    p.road.joined(X, () => streets.ramps);
  }
for (const p of FAR) p.road.open = () => streets.ramps; // the gates across a far road are shut in an event
export const ROAD = Object.fromEntries(ROADS.map(r => [r.id, r]));
// the skill floor (js/warehouse.js) is found by its name only: in no list, so maps, routes, ghosts and numbers never meet it
Object.defineProperty(ROAD, 'warehouse', {
  value: {
    ...{ id: 'warehouse', di: hall.HALL, name: hall.NAME, jp: hall.JP, path: hall.path, half: hall.half, lane: hall.lane },
    ...{ len: hall.LEN, ring: false, gated: false, axis: 1, from: 0, to: hall.LEN, mouth: Infinity, cross: [] },
  },
});
const AVES = ['hakusan', 'hibiya', 'chuo', 'showa'],
  STRS = ['kuramae', 'yasukuni', 'harumi', 'sotobori'];
for (const r of ROADS) {
  r.len = r.path.len;
  r.ring = r.di < DOWN && !r.ramp;
  r.gated = !r.path.open;
  r.axis = AVES.includes(r.id) ? 0 : 1;
  r.from = r.gated ? SWAP : 0;
  r.to = r.path.dead ? PASS_AT.park[1] - 6 : r.len - r.from; // a road with a dead end has a tunnel at its start only
  r.mouth = r.path.dead ? Infinity : r.len - TUN; // where the tunnel at its far end begins
  if (r.id === 'garage') r.to = tower.PLACE.roof[1] - 6;
  if (r.far?.from != null) ((r.from = r.far.from + 8), (r.to = r.len - SWAP)); // it ends in a wall out there: no way on yet
  if (r.far?.till != null) r.to = r.far.till - 8;
  if (r.far?.flip) r.to = r.far.mouth + 8; // a side road that begins in its tunnel ends where it leaves the other
  r.cross = []; // crossings in order of s
}

// ---------------------------------------------------------------- crossings
const NAMES = [
  ['Suidobashi', '水道橋', 'Ochanomizu', '御茶ノ水', 'Suehirocho', '末広町', 'Okachimachi', '御徒町'],
  ['Jimbocho', '神保町', 'Ogawamachi', '小川町', 'Sudacho', '須田町', 'Iwamotocho', '岩本町'],
  ['Hibiya', '日比谷', 'Sukiyabashi', '数寄屋橋', 'Ginza 4-chome', '銀座四丁目', 'Higashi-Ginza', '東銀座'],
  ['Toranomon', '虎ノ門', 'Shimbashi', '新橋', 'Ginza 8-chome', '銀座八丁目', 'Shiodome', '汐留'],
];
export const JUNCTIONS = [];
STRS.forEach((st, j) =>
  AVES.forEach((av, i) => {
    const A = ROAD[av],
      B = ROAD[st],
      n = JUNCTIONS.length,
      sa = (A.gated ? FIRST : EDGE) + STR[3] - STR[j],
      sb = (B.gated ? FIRST : EDGE) + AVE[i] - AVE[0],
      J = {
        n,
        id: `${av}-${st}`,
        name: NAMES[j][i * 2],
        jp: NAMES[j][i * 2 + 1],
        x: AVE[i],
        z: STR[j],
        roads: [
          { road: av, s: sa },
          { road: st, s: sb },
        ],
      };
    JUNCTIONS.push(J);
    for (const [R, s, C, cs] of [
      [A, sa, B, sb],
      [B, sb, A, sa],
    ])
      R.cross.push({ s, j: J, road: C.id, cs, back: s > 20, on: R.len - s > 20 });
  }),
);
for (const r of ROADS) r.cross.sort((a, b) => a.s - b.s);
raise(ROADS.filter(r => r.di === DOWN && !r.ramp)); // the streets climb and fall (js/hills.js)
// where a street goes on as a slip road, past its last crossing
for (const X of RAMPS) if (!X.far) ROAD[X.street].cross.find(c => c.s === X.cross).ramp = X;
// where a side road leaves a far one: a crossing with three arms, there in free roam only (`spur`). It is not one of the city's
for (const { id, of, road: W, to } of WAYS) {
  const j = { n: -1, id, name: to.name, jp: to.jp, lights: false, roads: [] };
  ROAD[of].cross.push({ s: W.at, j, road: id, cs: W.mouth, back: true, on: true, spur: W });
  ROAD[id].cross.push({ s: W.mouth, j, road: of, cs: W.at, back: W.flip, on: !W.flip, spur: W });
}
// a corner with only two arms needs no signal
for (const J of JUNCTIONS) J.lights = J.roads.reduce((n, q) => n + (q.s > 20) + (ROAD[q.road].len - q.s > 20), 0) > 2;

/** The crossing within r metres of s on a road, or null */
export function crossAt(road, s, r = 30) {
  for (const c of ROAD[road].cross) if (!c.spur && Math.abs(c.s - s) < r) return c;
  return null;
}
// ---------------------------------------------------------------- closed streets
/** open: the stretches of road an event leaves open, as `road:n` (n = the crossing before it, -1 for none), or null when nothing is closed.
 *  ramps: are the slip roads open? Only in free roam */
export const streets = { open: null, ramps: false };
/** May you drive from crossing c along its road, dir 1 or -1? */
export const armOpen = (road, c, dir, open = streets.open) =>
  (dir > 0 ? c.on || (streets.ramps && !!c.ramp) : c.back) &&
  (!open || open.has(`${road}:${ROAD[road].cross.indexOf(c) - (dir > 0 ? 0 : 1)}`));
/** Every street downtown, but not the ways out through the two tunnels (js/openrace.js) */
function grid() {
  const open = new Set();
  for (const r of ROADS)
    if (r.cross.length) for (let n = r.gated ? 0 : -1; n < r.cross.length - (r.gated ? 1 : 0); n++) open.add(`${r.id}:${n}`);
  return open;
}
/** The stretches of a fixed course. e: {road, s, course: [roads in order], to: {s}} */
export function courseOpen(e) {
  if (e.open) return grid();
  if (!e.course) return null;
  const open = new Set();
  let s = e.s;
  e.course.forEach((road, i) => {
    const { cross } = ROAD[road],
      c = cross.find(x => x.road === e.course[i + 1]),
      z = c ? c.s : e.to.s;
    for (let n = -1; n < cross.length; n++)
      if (Math.min(Math.max(s, z), cross[n + 1]?.s ?? 1e9) - Math.max(Math.min(s, z), cross[n]?.s ?? -1e9) > 1) open.add(`${road}:${n}`);
    s = c?.cs;
  });
  return open;
}
/** Where fences stand: the arms that lead off the open stretches. [{road, s, dir}], dir pointing into the closed street */
export function fences(open) {
  const out = [];
  for (const J of JUNCTIONS) {
    const all = J.roads.flatMap(q => {
      const c = ROAD[q.road].cross.find(x => x.j === J);
      return [1, -1]
        .filter(d => armOpen(q.road, c, d, null))
        .map(dir => ({ road: q.road, s: q.s, dir, on: armOpen(q.road, c, dir, open) }));
    });
    if (all.some(a => a.on)) out.push(...all.filter(a => !a.on));
  }
  return out;
}

/** Signals: avenues go first, then streets. axis 0 = avenue, 1 = street. Returns 'go' | 'amber' | 'stop' */
export function signal(j, axis, t) {
  const k = mod(t + j.n * 5.5 - axis * 12, 24);
  return k < 9 ? 'go' : k < 11 ? 'amber' : 'stop';
}
export const quarter = (x, z) =>
  z < 5
    ? x < -5
      ? { id: 'jimbocho', name: 'Jimbocho', jp: '神保町' }
      : { id: 'akihabara', name: 'Akihabara', jp: '秋葉原' }
    : x < -5
      ? { id: 'shimbashi', name: 'Shimbashi', jp: '新橋' }
      : { id: 'ginza', name: 'Ginza', jp: '銀座' };

/** The same place and heading seen from the crossing road. p: {s, lat}. Returns {s, lat, turn}; add turn to a heading measured against the old road. */
export function reproject(from, to, s, lat) {
  const A = ROAD[from].path,
    B = ROAD[to],
    a = A.at(s),
    c = B.cross[0].s,
    b = B.path.at(c),
    dx = a.x + Math.cos(a.a) * lat - b.x,
    dz = a.z + Math.sin(a.a) * lat - b.z,
    sn = Math.sin(b.a),
    cs = Math.cos(b.a);
  return { s: c + dx * sn - dz * cs, lat: dx * cs + dz * sn, turn: a.a - b.a };
}

// ---------------------------------------------------------------- joints: which starts an end can lead into. Ring roads come first.
export const JOINTS = [
  { id: 'west', ends: ['roppongi'], starts: ['shinjuku', 'yasukuni'] },
  { id: 'north', ends: ['shinjuku', 'hibiya'], starts: ['bay', 'pass'] },
  { id: 'south', ends: ['bay', 'yasukuni'], starts: ['roppongi', 'hibiya'] },
  { id: 'valley', ends: [], starts: ['chuodo'] }, // the far end of the Chuo Expressway
  { id: 'mountain', ends: ['kurokami-way'], starts: [] }, // in the hill over the lake of the Tama valley
  { id: 'coast', ends: ['wangan'], starts: [] }, // the far end of the Wangan line
  { id: 'skyline', ends: ['skyline'], starts: ['shonan-way'] }, // between the coast and Mt Kurokami: both of them side roads
];
for (const p of FAR)
  for (const how of [p.join, p.home]) {
    if (!how) continue;
    let J = JOINTS.find(j => j.id === how.joint);
    const end = how.by === 'end';
    // a way back only: a joint of its own with the same roads on the other side. Coming from there nobody finds it, the first joint answers
    if (how.back)
      JOINTS.push(
        (J = {
          id: p.id,
          at: J.id,
          a: how.a,
          bow: how.bow,
          ends: end ? [] : J.ends.filter(id => !ROAD[id].far),
          starts: end ? [...J.starts] : [],
        }),
      );
    J[end ? 'ends' : 'starts'].push(p.roads[0]);
  }
/** Is this road in a place where police, battles and story cars do not go? Ask before sending anybody through a fork */
export const remote = id => !!id && lonely(ROAD[id].di);
/** Roads you can reach out of the end (dir 1) or the start (dir -1) of a road: [ring road, branch?]. The kerb lane takes the branch. */
export function exits(road, dir) {
  for (const j of JOINTS) {
    if (dir > 0 && j.ends.includes(road)) return j.starts;
    if (dir < 0 && j.starts.includes(road)) return j.ends;
  }
  return [];
}
/** What to call a tunnel exit on a sign */
export const exitName = id => (id === 'yasukuni' || id === 'hibiya' ? { name: 'City centre', jp: '都心' } : ROAD[id]);
/** Which road the car takes at the swap point */
export const pick = (road, dir, lat, fixed) => {
  const e = exits(road, dir);
  return !fixed && e[1] && lat * dir < -FORK.lat ? e[1] : e[0];
};
export const FORK = { lat: 3.75 }; // between the kerb lane, which takes the branch, and the inner one

// ---------------------------------------------------------------- the plan: one flat map, x east, y south, a = heading (0 north, clockwise)
// Downtown lies at true scale. The open part of each ring road keeps its shape and is moved to stand round it; tunnels are smooth curves between.
const rad = d => (d * Math.PI) / 180,
  PLACE = { roppongi: [-210, 1050, -42], shinjuku: [-1180, -560, 65], bay: [800, -950, 165], pass: [1150, -1120, 150] }, // where the open part starts, and which way it runs overall
  AT = {
    west: [-1235, -330, 12],
    north: [930, -1260, 125],
    south: [360, 1220, -82],
    valley: [-6720, 2960, 95],
    mountain: [-7110, -4190, 25],
    coast: [12280, 9800, 165],
    skyline: [500, -7000, 300],
  };
for (const p of FAR) if (p.put) PLACE[p.roads[0]] = p.put;
for (const id of [...RING, 'pass', ...FAR.filter(p => p.put).map(p => p.roads[0])]) {
  const { path } = ROAD[id],
    a = path.at(TUN),
    b = path.at(path.dead ? path.len : path.len - TUN),
    [x, y, d] = PLACE[id],
    r = rad(d) - Math.atan2(b.x - a.x, -(b.z - a.z));
  ROAD[id].put = { x, y, r, ax: a.x, az: a.z, c: Math.cos(r), q: Math.sin(r) };
}
// a place in another's coordinates lies on the map as that one does
for (const p of FAR) if (p.ends) for (const R of [ROAD[p.roads[0]], ...p.ends.roads]) R.put = ROAD[p.ends.of].put;
// and a side road as the road it leaves
for (const { id, of } of WAYS) ROAD[id].put = ROAD[of].put;
function open(R, s) {
  const p = R.path.at(s),
    t = R.put;
  if (!t) return { x: p.x, y: p.z, a: p.a };
  const dx = p.x - t.ax,
    dz = p.z - t.az;
  return { x: t.x + dx * t.c - dz * t.q, y: t.y + dx * t.q + dz * t.c, a: p.a + t.r };
}
const curve = (p, q, i = 1.15, o = 1.15) => {
  // from place p to place q, leaving and arriving along their headings; i and o say how far it runs straight at each end
  const k = Math.hypot(q.x - p.x, q.y - p.y) / 3,
    b = [p.x + Math.sin(p.a) * k * i, p.y - Math.cos(p.a) * k * i],
    c = [q.x - Math.sin(q.a) * k * o, q.y + Math.cos(q.a) * k * o];
  return t => {
    const u = 1 - t,
      f = (A, B, C, D) => u * u * u * A + 3 * u * u * t * B + 3 * u * t * t * C + t * t * t * D,
      g = (A, B, C, D) => u * u * (B - A) + 2 * u * t * (C - B) + t * t * (D - C);
    return {
      x: f(p.x, b[0], c[0], q.x),
      y: f(p.y, b[1], c[1], q.y),
      a: Math.atan2(g(p.x, b[0], c[0], q.x), -g(p.y, b[1], c[1], q.y)),
    };
  };
};
for (const R of ROADS)
  if (R.gated) {
    const at = J => ({ x: AT[J.at || J.id][0], y: AT[J.at || J.id][1], a: rad(J.a ?? AT[J.id][2]) });
    const before = JOINTS.find(j => j.starts.includes(R.id)),
      after = JOINTS.find(j => j.ends.includes(R.id));
    // a road shut at its start has no way in there. The one from the coast comes round behind the mountain, wide
    if (before) R.tail = curve(at(before), open(R, TUN), ...(R.id === 'shonan-way' ? [1.6, 1.6] : before.bow || []));
    if (!R.path.dead && after) R.head = curve(open(R, R.len - TUN), at(after), ...(R.id === 'hibiya' ? [0.6, 0.7] : [])); // Hibiya keeps clear of the open road in Shinjuku
  }
for (const X of RAMPS) {
  X.rh.put ||= ROAD[X.ring].put;
  if (X.far) continue;
  // past the tip the map draws a slip road as one easy curve between the two places: its covered bend is stretched, like the tunnels
  const up = open(X.rh, X.un - X.uh),
    down = open(X.rc, X.exit ? X.rc.len : 0);
  X.arc = X.exit ? curve(up, down) : curve(down, up, ...(X.map || []));
}
// a slip road between two expressways: one curve from tip to tip, the same for both its halves
for (const X of RAMPS)
  if (X.far && X.exit && !X.pier) {
    const B = X.other;
    X.span = B.span = [X.un, B.un];
    X.arc = B.arc = curve(open(X.rh, X.un - X.uh), open(B.rh, B.un - B.uh), ...(X.map || []));
  }
/** Where a place on a road lies on the map */
export function plan(road, s, lat = 0) {
  const R = ROAD[road],
    X = R.ramp,
    k =
      !X || X.pier
        ? -1 // (a slip road that lies where it is drawn)
        : X.span
          ? (s + R.u0 - X.span[0]) / (X.span[1] - X.span[0])
          : X.exit
            ? (s + R.u0 - X.un) / (X.len - X.un)
            : (s + R.u0) / X.un;
  if (k >= 0 && k <= 1) {
    const p = X.arc(k);
    return { x: p.x + Math.cos(p.a) * lat, y: p.y + Math.sin(p.a) * lat, a: p.a };
  }
  const s1 = clamp(s, R.from, R.to),
    p = !R.gated || (s1 >= TUN && s1 <= R.mouth) ? open(R, s1) : s1 < TUN ? R.tail((s1 - SWAP) / SWAP) : R.head((s1 - R.len + TUN) / SWAP);
  return { x: p.x + Math.cos(p.a) * lat, y: p.y + Math.sin(p.a) * lat, a: p.a };
}
/** Every road as a line of points on the map: {id, pts: [[x, y, s]...]}. Tunnels are stretched on the map, so points are spaced by map distance, not by s. */
export const LINES = ROADS.map(R => {
  const pts = [],
    add = (a, b) => {
      // points from s = a up to b, at most about 10 m apart on the map
      let p = plan(R.id, a),
        s = a;
      while (s < b) {
        let ds = Math.min(10, b - s),
          q = plan(R.id, s + ds);
        while (Math.hypot(q.x - p.x, q.y - p.y) > 10.5 && ds > 0.05) {
          ds /= 2;
          q = plan(R.id, s + ds);
        }
        pts.push([p.x, p.y, s]);
        s += ds;
        p = q;
      }
    };
  if (R.gated) {
    add(R.from, TUN);
    add(Math.max(TUN, R.from), Math.min(R.mouth, R.to));
    if (R.mouth < R.to) add(R.mouth, R.to);
  } else add(R.from, R.to);
  const e = plan(R.id, R.to);
  pts.push([e.x, e.y, R.to]);
  return { id: R.id, pts };
});
/** The nearest place on any road to a point on the map: {road, s, d} */
export function nearest(x, y) {
  let best = { road: null, s: 0, d: Infinity };
  for (const { id, pts } of LINES)
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay, as] = pts[i],
        [bx, by, bs] = pts[i + 1],
        ux = bx - ax,
        uy = by - ay,
        t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy), 0, 1),
        d = Math.hypot(x - ax - ux * t, y - ay - uy * t);
      if (d < best.d) best = { road: id, s: as + (bs - as) * t, d };
    }
  return best;
}

// ---------------------------------------------------------------- routes
const TURN = 25, // metres of driving a turn is worth
  BACK = 250, // and turning round
  LATE = 60; // metres before the tip of an exit from which it cannot be reached any more
/** Shortest way from {road, s, dir, lat} to {road, s}. dir 1 = driving towards higher s; leave it out if either way will do.
 *  ways: the stretches that may be used, see `streets`.
 *  Returns {len, legs: [{road, a, b}], turns: [{at, kind: left | right | straight | branch | exit, name, jp, road, s}], back: true when you must turn round first} or null. */
export function route(from, to, ways = streets.open, about = false) {
  const on = ROAD[from.road].ramp;
  // half way round a slip road's covered bend either half may be asked about: the first ends in the middle
  if (on && from.road === on.roads[0].id && ROAD[from.road].u0 + from.s > on.mid)
    from = { ...from, road: on.roads[1].id, s: ROAD[from.road].u0 + from.s - on.roads[1].u0 };
  if (from.road === on?.rh.id && !on.exit) from = { ...from, s: Math.min(from.s, on.un - on.uh - 1) }; // it ends at the tip
  // stops on each road: tunnel joints, crossings, and the two places asked for. A state is a stop and a direction.
  const { DOOR } = tower,
    onward = x => x.on || (slips && x.ramp && !x.ramp.exit),
    inside = (from.road === 'garage') !== (to.road === 'garage'),
    slips = streets.ramps && !ways,
    outside = about || ROAD[from.road].ramp?.far || ROAD[from.road].ramp?.out,
    stops = {},
    key = (r, i, d) => r + i + (d > 0 ? '+' : '-');
  for (const R of ROADS) {
    const l = R.cross.filter(c => !c.spur || slips).map(c => ({ s: c.s, c }));
    if (R.gated) l.push({ s: R.from, gate: -1 });
    if (R.gated && !R.path.dead) l.push({ s: R.to, gate: 1 });
    // the garage has a door on a street: a stop there, for ways that begin or end inside
    if (inside && R.id === 'garage') l.push({ s: R.from, door: DOOR.road });
    if (inside && R.id === DOOR.road) l.push({ s: DOOR.s, door: 'garage' });
    if (slips) {
      for (const X of RAMPS)
        if (X.ring === R.id) {
          l.push({ s: X.real?.n ?? X.n, slip: X });
          // room to turn round, once its lane has joined the others
          if ((X.far || X.out) && !X.exit && !X.fr?.flip && outside) l.push({ s: (X.real?.at ?? X.at) + 60, round: 1 });
        }
      if (R.ramp)
        l.push({ s: R.tip ?? (R.end === 'h' ? R.ramp.un - R.u0 : R.ramp.exit ? R.len : 0), tip: 1 }, { s: R.ramp.mid - R.u0, mid: 1 });
    }
    if (R.id === from.road) l.push({ s: clamp(from.s, R.from, R.to), a: 1 });
    if (R.id === to.road) l.push({ s: clamp(to.s, R.from, R.to), z: 1 });
    stops[R.id] = l.sort((p, q) => p.s - q.s);
  }
  const cost = {},
    open = [],
    add = (road, i, dir, c, prev, how) => {
      const k = key(road, i, dir);
      if (cost[k] <= c) return;
      cost[k] = c;
      open.push({ road, i, dir, c, prev, how });
    },
    i0 = stops[from.road].findIndex(q => q.a);
  for (const d of ROAD[from.road].ramp ? [1] : [1, -1]) add(from.road, i0, d, from.dir && d !== from.dir ? BACK : 0, null, null);
  while (open.length) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (open[i].c < open[m].c) m = i;
    const n = open.splice(m, 1)[0],
      list = stops[n.road],
      q = list[n.i];
    if (n.c > cost[key(n.road, n.i, n.dir)]) continue;
    if (q.z) return trace(n, stops, from);
    if (q.c)
      for (const d of [1, -1])
        if (d > 0 ? onward(ROAD[q.c.road].cross.find(x => x.j === q.c.j)) : ROAD[q.c.road].cross.find(x => x.j === q.c.j).back)
          add(
            q.c.road,
            stops[q.c.road].findIndex(x => x.c?.j === q.c.j),
            d,
            n.c + TURN,
            n,
            'turn',
          );
    // slip roads, one way only: on to one, over from one world to the other, and off it
    const X = q.slip || (slips && q.c?.ramp),
      S = ROAD[n.road].ramp;
    // (too late for an exit that is just ahead, unless he is over in its lane)
    const late = q.slip && !q.slip.rh.tip && n.road === from.road && n.c < LATE + BACK && Math.abs(q.s - from.s) < LATE && from.lat > -7;
    if (X && n.dir > 0 && X.exit === !!q.slip && !late) {
      const R = X.roads[0].id;
      add(
        R,
        stops[R].findIndex(x => x.tip),
        1,
        n.c + TURN / 2,
        n,
        'exit',
      );
    }
    if (S && q.mid && n.road === S.roads[0].id) {
      const R = S.roads[1].id;
      add(
        R,
        stops[R].findIndex(x => x.mid),
        1,
        n.c,
        n,
        'join',
      );
    }
    if (S && q.tip && n.road === S.roads[1].id) {
      const R = S.exit ? S.street : S.ring;
      add(
        R,
        stops[R].findIndex(x => (S.exit ? x.c?.ramp : x.slip) === S),
        S.exit || S.fr?.flip ? -1 : 1, // (an entry on the far side of its road joins the way back)
        n.c + 8,
        n,
        'join',
      );
    }
    // out there the road ends in a wall: whoever wants back to the city turns round on it, a little further on
    if (q.round && n.dir > 0) add(n.road, n.i, -1, n.c + BACK, n, 'join');
    if (q.door)
      for (const d of q.door === 'garage' ? [1] : [1, -1])
        add(
          q.door,
          stops[q.door].findIndex(x => x.door),
          d,
          n.c + TURN,
          n,
          'turn',
        );
    if (q.gate && q.gate === n.dir) {
      exits(n.road, n.dir).forEach((r, k, all) => {
        const l = stops[r];
        add(
          r,
          n.dir > 0 ? l.findIndex(x => x.gate === -1) : l.findIndex(x => x.gate === 1),
          n.dir,
          n.c,
          n,
          k ? 'branch' : all[1] ? 'straight' : 'join',
        );
      });
      continue;
    }
    if (q.c && ways && !armOpen(n.road, q.c, n.dir, ways)) continue;
    const nx = list[n.i + n.dir];
    if (nx) add(n.road, n.i + n.dir, n.dir, n.c + Math.abs(nx.s - q.s), n, null);
  }
  // a place before the point where a road is joined (Shibuya, Asakusa): past it, and back
  return slips && !about ? route(from, to, ways, true) : null;
}
function trace(n, stops, from) {
  const chain = [];
  for (; n; n = n.prev) chain.unshift(n);
  const legs = [],
    turns = [],
    s = m => stops[m.road][m.i].s;
  let len = 0;
  chain.forEach((m, k) => {
    if (!k || m.how) {
      if (k && m.how !== 'join') {
        const p = chain[k - 1],
          R = m.how === 'turn' ? ROAD[m.road] : m.how === 'exit' ? ROAD[m.road].ramp : exitName(m.road);
        let kind = m.how;
        if (kind === 'turn') {
          const a = ROAD[p.road].path.at(s(p)).a + (p.dir < 0 ? Math.PI : 0),
            b = ROAD[m.road].path.at(s(m)).a + (m.dir < 0 ? Math.PI : 0);
          kind = turnOf(b - a) > 0 ? 'right' : 'left';
        }
        turns.push({ at: len, kind, name: R.name, jp: R.jp, road: p.road, s: s(p) });
      }
      legs.push({ road: m.road, a: s(m), b: s(m) });
    } else {
      len += Math.abs(s(m) - s(chain[k - 1]));
      legs[legs.length - 1].b = s(m);
    }
  });
  return { len, legs: legs.filter(l => l.a !== l.b || legs.length === 1), turns, back: !!from.dir && chain[0].dir !== from.dir };
}
export { HALF, TUN, PASS };
export const { GARAGE, DOOR } = tower;
