// The road on your side in a police chase: twelve places to hide and eight things that can be brought down. Where they are, their shape,
// the walls of one, the rules and the save. Pure data and sums: no DOM, no scene, runs in Node (tools/hideouts.mjs).
// How they look and what they do in the game: js/hideouts-world.js.
import { ROAD, plan } from './net.js';

/** A hiding place is a lane of its own beside the road, behind something that stands along the kerb. You turn in at one end and may leave
 *  at either. In metres from its middle: LONG is where the road's edge begins to open, FULL where the lane has its whole width and SCREEN
 *  how far the thing you hide behind reaches */
export const LONG = 22,
  FULL = 8.5,
  SCREEN = 8,
  ZONE = 5.2; // the middle of the car within this of the place's middle is out of sight
// side: -1 left of the road, 1 right. thick: of what you hide behind. deep: how far from the middle of the road the lane reaches
export const PLACES = [
  { id: 'site', name: 'Building site', jp: '工事中', road: 'roppongi', s: 415, side: -1, look: 'site', thick: 0.3, deep: 12.05 },
  { id: 'stalls', name: 'Behind the stalls', jp: '屋台', road: 'roppongi', s: 1427, side: 1, look: 'stalls', thick: 0.95, deep: 12.05 },
  { id: 'lane', name: 'Lantern lane', jp: '横丁', road: 'roppongi', s: 1800, side: -1, look: 'lane', thick: 0.5, deep: 12.05 },
  { id: 'lay', name: 'Emergency bay', jp: '非常駐車帯', road: 'shinjuku', s: 565, side: -1, look: 'lay', thick: 0.3, deep: 12.7 },
  { id: 'board', name: 'Behind the billboard', jp: '広告', road: 'shinjuku', s: 755, side: -1, look: 'board', thick: 0.5, deep: 12.7 },
  { id: 'works', name: 'Road works', jp: '道路工事', road: 'shinjuku', s: 1940, side: 1, look: 'works', thick: 1.0, deep: 12.7 },
  { id: 'boats', name: 'Boat yard', jp: '船置場', road: 'bay', s: 1840, side: 1, look: 'boats', thick: 2.3, deep: 14.4 },
  { id: 'lorries', name: 'Row of lorries', jp: 'トラック', road: 'bay', s: 1762, side: -1, look: 'lorries', thick: 2.3, deep: 14.4 },
  { id: 'boxes', name: 'Container stack', jp: 'コンテナ', road: 'bay', s: 1992, side: -1, look: 'boxes', thick: 2.4, deep: 14.4 },
  { id: 'rail', name: 'Under the railway', jp: 'ガード下', road: 'kuramae', s: 385, side: 1, look: 'rail', thick: 0.55, deep: 12.05 },
  { id: 'wash', name: 'Car wash', jp: '洗車', road: 'showa', s: 458, side: -1, look: 'wash', thick: 0.35, deep: 12.05 },
  { id: 'shrine', name: 'Shrine fence', jp: '玉垣', road: 'hibiya', s: 740, side: -1, look: 'shrine', thick: 0.4, deep: 12.05 },
];

/** What can fall: a load that stands at the kerb on a leg painted red and white. It comes down across the lanes of its own side */
// len: metres of road it lies on
export const THINGS = [
  { id: 'sign1', name: 'Shop sign', road: 'roppongi', s: 555, side: 1, look: 'sign', len: 4.4 },
  { id: 'poles1', name: 'Scaffolding', road: 'roppongi', s: 1278, side: -1, look: 'poles', len: 5 },
  { id: 'tank1', name: 'Water tank', road: 'shinjuku', s: 1392, side: -1, look: 'tank', len: 4 },
  { id: 'pipes1', name: 'Pipes', road: 'bay', s: 1917, side: 1, look: 'pipes', len: 5 },
  { id: 'crates1', name: 'Crates', road: 'yasukuni', s: 1105, side: -1, look: 'crates', len: 4.6 },
  { id: 'poles2', name: 'Scaffolding', road: 'showa', s: 345, side: 1, look: 'poles', len: 5 },
  { id: 'tank2', name: 'Water tank', road: 'hakusan', s: 595, side: -1, look: 'tank', len: 4 },
  { id: 'sign2', name: 'Shop sign', road: 'kuramae', s: 684, side: 1, look: 'sign', len: 4.4 },
];
export const placeOf = id => PLACES.find(p => p.id === id) || null;

// ---------------------------------------------------------------- rules
export const SEARCH = 3, // hidden, their patience runs out three times as fast
  STILL = 1, // m/s: slower than this counts as standing
  LOOK = 26, // metres from which somebody driving past looks in
  WAIT = 40, // seconds they stand at the door of Hoshimi Parking before the heat falls by one
  FALL = 1.5, // seconds from the blow to the ground
  BEHIND = 40, // metres behind you within which it reaches them
  HOLD = 10, // seconds they stand there
  HIT = 8, // m/s: a gentler touch leaves the leg standing
  INNER = 1.1, // how near the middle of the road a fallen thing comes. The other side stays free
  SLOW = 8.5; // m/s of the traffic that goes round it

/** The road's own edge: 7.75 on a street, 8.15 on the elevated roads */
export const edge = road => (ROAD[road].di === 1 || ROAD[road].di === 2 ? 8.15 : 7.75);
const pocket = new Map();
/** The numbers of one place's shape, worked out once */
export function shape(P) {
  let q = pocket.get(P.id);
  if (!q) {
    const half = edge(P.road),
      h = Math.hypot(P.deep - half, LONG - FULL);
    q = { half, sin: (P.deep - half) / h, cos: (LONG - FULL) / h, from: half + 0.12, to: half + 0.12 + P.thick };
    pocket.set(P.id, q);
  }
  return q;
}
/** How far from the middle of the road one may drive at x metres from the place's middle */
export function width(P, x) {
  const a = Math.abs(x),
    { half } = shape(P);
  return a >= LONG ? half : a <= FULL ? P.deep : half + ((P.deep - half) * (LONG - a)) / (LONG - FULL);
}

let hit = null;
/** Out of a solid thing by `deep` metres along (nx, ny), and what the metal makes of it */
function meet(b, deep, nx, ny, open = 0) {
  if (!(deep > 0)) return;
  b.s -= nx * deep;
  b.lat -= ny * deep;
  const h = b.touch(nx, ny, open);
  if (h && (!hit || h.v > hit.v)) hit = h;
}
/** A car against a box on the road, its sides along and across it: middle (s, lat), half its length and width */
function box(b, s, lat, hl, hw) {
  const dx = s - b.s,
    dy = lat - b.lat,
    cs = Math.cos(b.psi),
    sn = Math.sin(b.psi);
  let deep = 1e9,
    nx = 0,
    ny = 0,
    open = 0;
  for (let i = 0; i < 8; i++) {
    const k = i & 1 ? -1 : 1,
      j = i >> 1,
      ax = k * (j === 0 ? 1 : j === 1 ? 0 : j === 2 ? cs : -sn),
      ay = k * (j === 0 ? 0 : j === 1 ? 1 : j === 2 ? sn : cs),
      d = b.reach(ax, ay) + Math.abs(ax) * hl + Math.abs(ay) * hw - dx * ax - dy * ay;
    if (d <= 0) return;
    if (d < deep) {
      deep = d;
      nx = ax;
      ny = ay;
      open = 0;
      if (j === 2) {
        // only its corner stands in front of a flat end of the car: past it on the shorter side
        const across = dy * cs - dx * sn,
          half = Math.abs(sn) * hl + Math.abs(cs) * hw;
        if (Math.abs(across) + b.width / 2 > half) open = across * k > 0 ? -1 : 1;
      }
    }
  }
  meet(b, deep, nx, ny, open);
}
/** The hardest blow of a car against one box, or null */
export function solid(b, s, lat, hl, hw) {
  hit = null;
  box(b, s, lat, hl, hw);
  return hit;
}
/** The two kerbs alone, `half` metres from the middle, where a fallen thing lies between them */
export function kerbs(b, half) {
  hit = null;
  meet(b, b.reach(0, 1) + b.lat - half, 0, 1);
  meet(b, b.reach(0, -1) - b.lat - half, 0, -1);
  return hit;
}
/** Is a car near enough to a place for its walls to count? */
export const at = (P, b) => Math.abs(b.s - P.s) < LONG + 4;
/** The walls about a hiding place, for a car near it (`at`): both kerbs, the way in and out, and what one hides behind. Returns the hardest blow */
export function walls(b, P) {
  const { half, sin, cos, from, to } = shape(P),
    q = P.side,
    x = () => b.s - P.s,
    y = () => b.lat * q;
  hit = null;
  meet(b, b.reach(0, -q) - y() - half, 0, -q); // the far kerb
  meet(b, b.reach(0, q) + y() - P.deep, 0, q);
  for (const e of [-1, 1]) {
    const flat = b.reach(0, q) + y() - half,
      slant = b.reach(e * sin, q * cos) + x() * e * sin + y() * cos - (LONG * sin + half * cos);
    if (flat <= slant) meet(b, flat, 0, q);
    else meet(b, slant, e * sin, q * cos);
  }
  if (Math.abs(x()) < SCREEN + 4) box(b, P.s, ((from + to) / 2) * q, SCREEN, (to - from) / 2);
  return hit;
}
/** Is the car in the lane behind, and is it all the way in? 0 no, 1 in the lane, 2 out of sight */
export function inside(P, b) {
  const x = Math.abs(b.s - P.s),
    y = b.lat * P.side;
  if (x > LONG || y < shape(P).half + 0.2) return 0;
  return x < ZONE && y > shape(P).to ? 2 : 1;
}

// ---------------------------------------------------------------- what falls
/** The ground a fallen thing lies on: {s, lat, hl, hw}, half its length along the road and across it */
export function ground(T, out = {}) {
  const a = INNER,
    b = edge(T.road) + 0.3;
  out.s = T.s;
  out.lat = (T.side * (a + b)) / 2;
  out.hl = T.len / 2;
  out.hw = (b - a) / 2;
  return out;
}
/** Does this car take the leg away? It stands just inside the wall, so one has to go right along the edge for it */
export function clips(T, b, speed) {
  if (speed < HIT) return false;
  const y = b.lat * T.side;
  return Math.abs(b.s - T.s) < b.length / 2 + 0.3 && y + b.reach(0, T.side) > edge(T.road) - 0.45;
}
/** Is a car of theirs caught by it when the leg goes? dir: which way you drive */
export const under = (T, s, you, dir) => {
  const back = (you - s) * dir;
  return back > -3 && back < BEHIND;
};
/** What a car of the traffic does about a fallen thing. t: {s, lane, dir, len, wid, lat, v, road}, all: the traffic, itself among it. Writes
 *  {aside: metres it moves over from its lane towards the middle (less than 0: towards its own kerb), want: the most it may do}, or returns
 *  null when it is no concern of its own. Two lanes go through one: side by side whoever is nearer the middle goes first, otherwise whoever is
 *  further along, and nobody moves over into another. One rule for both cars of a pair, or each would wait for the other for ever */
export function round(T, t, all, out) {
  const q = (T.s - t.s) * t.dir,
    clear = (T.len + t.len) / 2;
  const mine = t.lane * T.side > 0,
    lane = Math.abs(t.lane);
  if (q > 66 || q < (mine ? -clear - 2 : -46)) return null;
  if (!mine) {
    // coming the other way: both lanes make room, as long as somebody may be on this half of the road
    out.aside = lane < 4 ? -0.9 : -0.35;
    out.want = lane < 4 && q > -clear ? 11 : 99;
    return out;
  }
  out.aside = q < 36 ? lane - INNER + t.wid / 2 + 0.2 : 0;
  out.want = SLOW;
  if (q > -2)
    for (const o of all) {
      if (o === t || !o.on || o.dir !== t.dir || (o.road !== t.road && t.road && o.road) || o.lane * T.side < 0) continue;
      const g = (o.s - t.s) * t.dir,
        long = (o.len + t.len) / 2,
        // side by side, or in a moment: one who comes up quickly from behind counts sooner
        over = Math.abs(g) < long + 1.5 + Math.max(0, (t.v - o.v) * t.dir * Math.sign(g)) * 0.7,
        dy = (o.lat - t.lat + ((o.vl || 0) - (t.vl || 0)) * 0.3) * T.side, // more than 0: it is nearer the kerb than we are, or will be in a moment
        ahead = g > 0 || (g === 0 && o.lane > t.lane);
      if (g > 40 || g < -20 || (over && Math.abs(dy) > (o.wid + t.wid) / 2 + 0.1 ? dy > 0 : !ahead)) continue; // ours is the first turn
      if (over) out.aside = lane - (t.lat + (t.vl || 0) * 0.3) * T.side; // stay in this line meanwhile, there may be somebody in the lane again
      if (ahead) out.want = Math.min(out.want, Math.max(0, o.v * t.dir + (g - long - 4) * 0.5));
    }
  // still in the way of it: stop short
  if (q > 0 && t.lat * T.side + t.wid / 2 > INNER) out.want = Math.min(out.want, Math.sqrt(5 * Math.max(0, q - clear - 2.5)));
  return out;
}

// ---------------------------------------------------------------- the save
/** `hideouts` in the save: the places used once, in the order of the list, or null when there are none */
export function clean(x) {
  if (!Array.isArray(x)) return null;
  const l = PLACES.filter(p => x.includes(p.id)).map(p => p.id);
  return l.length ? l : null;
}
export const has = (state, id) => !!state.hideouts?.includes(id);
/** Used for the first time: true */
export function use(state, id) {
  if (!placeOf(id) || has(state, id)) return false;
  state.hideouts = clean([...(state.hideouts || []), id]);
  return true;
}
/** Those used, for the full map: [{x, y}], as the map counts */
export const onMap = state => (state.hideouts || []).map(id => (spots[id] ||= mark(placeOf(id))));
const spots = {},
  mark = p => plan(p.road, p.s, p.side * p.deep);
