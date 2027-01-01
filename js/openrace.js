// Pick your own way: races across the city centre with checkpoints and no fixed road between them. The checkpoints are junctions.
// The first ones are taken in order, later ones in any order, and there is a finish. Each rival picks his own way through the grid
// (one with few corners, one the shortest, one yours) and drives it as a street race is driven (js/cityrace.js), on a racing line of
// his own, with traffic about. The grid, the choosing of ways and their lines are plain data and run in Node.
import { clamp } from './kit.js';
import { ROAD, JUNCTIONS, streets } from './net.js';
import { CityRace, lineOf, limits, openRects, inRects, project } from './cityrace.js';
import { profile } from './drive.js';
import { Lights } from './openlights.js';

const { abs, max, min, floor, hypot, sin, cos, random, PI } = Math,
  AVES = ['hakusan', 'hibiya', 'chuo', 'showa'],
  STRS = ['kuramae', 'yasukuni', 'harumi', 'sotobori'],
  // headings: 0 north, 1 east, 2 south, 3 west
  STEP = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  BACK = 30, // a line starts this far behind the grid, as in cityrace.js
  LINE = 0.86; // and its bends are counted as there

export const REACH = 15, // metres from the middle of a junction that takes its checkpoint
  /** What a corner counts, in metres of driving, when a way is picked. careful: hates them. short: only the length, and a
   *  corner cut is a little shorter. time: what one costs the clock */
  TURN = { careful: 190, short: -13, time: 120 },
  CHOICE = ['careful', 'short', 'follow'];

// ---------------------------------------------------------------- the grid
const nb = (n, h) => {
  const i = (n % 4) + STEP[h][0],
    j = (n >> 2) + STEP[h][1];
  return i < 0 || i > 3 || j < 0 || j > 3 ? -1 : j * 4 + i;
};
const apart = (a, b) => abs(JUNCTIONS[a].x - JUNCTIONS[b].x) + abs(JUNCTIONS[a].z - JUNCTIONS[b].z);
/** The street between a junction and its neighbour heading h */
const roadFrom = (n, h) => (h & 1 ? STRS[n >> 2] : AVES[n % 4]);
export const sOn = (n, road) => JUNCTIONS[n].roads.find(q => q.road === road).s;
/** Which way along its road heading h is */
const dirOf = h => (h === 0 || h === 1 ? 1 : -1);
export const headingOn = (road, dir) => (AVES.includes(road) ? (dir > 0 ? 0 : 2) : dir > 0 ? 1 : 3);
/** The junction of a name */
export const junction = name => {
  const J = JUNCTIONS.find(j => j.name === name);
  if (!J) throw new Error('no junction ' + name);
  return J.n;
};
/** Where a car on a street is in the grid: the next junction ahead, how far, and the heading. Null when there is none ahead */
export function fromRoad(road, s, dir) {
  let c = null;
  for (const x of ROAD[road].cross) {
    const d = (x.s - s) * dir;
    if (d > -REACH && (!c || d < (c.s - s) * dir)) c = x;
  }
  return c ? { n: c.j.n, h: headingOn(road, dir), d: max(0, (c.s - s) * dir) } : null;
}

// ---------------------------------------------------------------- ways through it
/** Cheapest ways from arriving at junction n heading h to everywhere. Never back the way you came. rough: a factor for each edge */
function spread(n, h, turn, rough) {
  const cost = new Float64Array(64).fill(1e9),
    prev = new Int16Array(64).fill(-1),
    done = new Uint8Array(64);
  cost[n * 4 + h] = 0;
  for (;;) {
    let at = -1,
      best = 1e9;
    for (let i = 0; i < 64; i++) if (!done[i] && cost[i] < best) ((best = cost[i]), (at = i));
    if (at < 0) return { cost, prev };
    done[at] = 1;
    const m = at >> 2,
      came = at & 3;
    for (const t of [0, 1, 3]) {
      const g = (came + t) & 3,
        q = nb(m, g);
      if (q < 0) continue;
      const c = best + apart(m, q) * (rough?.[m * 4 + g] ?? 1) + (t ? turn : 0),
        k = q * 4 + g;
      if (c < cost[k]) ((cost[k] = c), (prev[k] = at));
    }
  }
}
const permutations = list => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations(list.toSpliced(i, 1)).map(p => [x, ...p])));
/** The orders in which what is left may be taken. checks: [{n, free}], the finish last. got: bit i set when check i is taken */
export function orders(checks, got) {
  const left = checks.map((_, i) => i).filter(i => !(got & (1 << i))),
    last = checks.length - 1,
    fixed = left.filter(i => !checks[i].free && i !== last),
    free = left.filter(i => checks[i].free),
    end = left.includes(last) ? [last] : [];
  return permutations(free).map(p => [...fixed, ...p, ...end]);
}
/** May check i be taken now? The ones in order first, then the free ones, the finish when all else is done */
export function wanted(checks, got, i) {
  if (got & (1 << i)) return false;
  for (let k = 0; k < checks.length; k++)
    if (!(got & (1 << k)) && k !== i) {
      if (!checks[k].free && k < i) return false;
      if (checks[k].free && (!checks[i].free || i === checks.length - 1) && k < i) return false;
    }
  return true;
}
/** A way from `from` {n, h, d} through everything left: {seq: junctions, the first one from.n; order: checks in the order met; cost}.
 *  turn: what a corner counts. rough: see spread */
export function solve(from, checks, got, turn = TURN.time, rough = null, only = null) {
  const memo = new Map(),
    way = (n, h) => memo.get(n * 4 + h) || memo.set(n * 4 + h, spread(n, h, turn, rough)).get(n * 4 + h);
  let best = null;
  for (const order of only || orders(checks, got)) {
    let at = [{ k: from.n * 4 + from.h, cost: from.d || 0, seq: [from.n] }];
    for (const i of order) {
      const t = checks[i].n,
        next = [];
      for (let h = 0; h < 4; h++) {
        let win = null;
        for (const a of at) {
          const w = way(a.k >> 2, a.k & 3),
            cost = a.cost + w.cost[t * 4 + h];
          if (cost < 1e9 && (!win || cost < win.cost)) win = { k: t * 4 + h, cost, from: a, w };
        }
        if (!win) continue;
        const tail = [];
        for (let k = win.k; k !== win.from.k; k = win.w.prev[k]) tail.push(k >> 2);
        next.push({ k: win.k, cost: win.cost, seq: win.from.seq.concat(tail.reverse()) });
      }
      at = next;
    }
    for (const a of at) if (!best || a.cost < best.cost) best = { seq: a.seq, order, cost: a.cost };
  }
  return best;
}
/** Metres of streets left from a place, corners not counted: the same measure for everyone, for places and gaps */
export function remaining(x, z, checks, got) {
  const all = orders(checks, got);
  let best = 1e9;
  for (const order of all) {
    let d = 0,
      at = null;
    for (const i of order) {
      const J = JUNCTIONS[checks[i].n];
      d += at ? apart(at.n, J.n) : abs(x - J.x) + abs(z - J.z);
      at = J;
    }
    best = min(best, d);
  }
  return best;
}
/** One more junction past the end of a way, to drive out on: straight on where there is a street */
export function onward(seq, h) {
  const n = seq[seq.length - 1];
  for (const t of [0, 1, 3]) if (nb(n, (h + t) & 3) >= 0) return [...seq, nb(n, (h + t) & 3)];
  return seq;
}
/** The heading from junction a to its neighbour b */
export const heading = (a, b) => [0, 1, 2, 3].find(h => nb(a, h) === b);
/** The streets of a way. start: {road, s, dir}, the car at s; seq: junctions, the first the next one ahead. back: metres of
 *  line behind the start */
export function legsOf(start, seq, back = BACK) {
  const legs = [{ road: start.road, a: start.s - start.dir * back, dir: start.dir }];
  for (let i = 0; i + 1 < seq.length; i++) {
    const road = roadFrom(seq[i], heading(seq[i], seq[i + 1])),
      l = legs[legs.length - 1];
    if (road === l.road) continue;
    l.b = sOn(seq[i], l.road);
    legs.push({ road, a: sOn(seq[i], road), dir: dirOf(heading(seq[i], seq[i + 1])) });
  }
  const l = legs[legs.length - 1];
  // stop short of the last junction: a rival who has finished stops here
  l.b = sOn(seq[seq.length - 1], l.road) - l.dir * 20;
  return legs;
}
/** The racing line of a way: {line, turns, start, at: metres of line at each junction of seq} */
export function track(start, seq) {
  const { line, turns, map } = lineOf(legsOf(start, seq));
  for (const t of turns) t.u = map[t.i];
  const at = [];
  let i = 0;
  for (const n of seq) {
    const J = JUNCTIONS[n];
    let best = 1e9,
      u = i;
    for (let k = i; k < line.length; k++) {
      const d = hypot(line[k].x - J.x, line[k].z - J.z);
      if (d < best) ((best = d), (u = k));
      else if (best < REACH && d > best + 30) break;
    }
    at.push((i = u));
  }
  return { line, turns, start: BACK, at };
}
/** A factor for each edge, so that rivals do not all choose the same */
export const roughen = (k, chance = random) => Array.from({ length: 64 }, () => 1 - k + 2 * k * chance());

// ---------------------------------------------------------------- the race
export class OpenRace extends CityRace {
  /** As CityRace: everyone is on the grid already. ev.checks: names of junctions, ev.free: the range of them taken in any order */
  constructor(camp, ev, slots, me) {
    super(camp, ev, slots, me, true);
    const [f0, f1] = ev.free || [0, 0];
    this.checks = ev.checks.map((name, i) => ({ n: junction(name), free: i >= f0 && i < f1 }));
    this.start = { road: ev.road, s: ev.s, dir: 1 };
    this.all = (1 << this.checks.length) - 1;
    this.rects = openRects();
    this.got = 0;
    this.n = 0; // checkpoints taken
    this.trail = []; // junctions you have driven through, for the one who follows
    this.seen = 0;
    this.guide = null;
    this.total = this.dist = this.left = this.rest(ROAD[ev.road].path.pos(me.s, me.lat), 0);
    this.gone = 0;
    this.against = 0;
    this.wrong = false;
    this.off = 0;
    this.u = 0;
    this.e = 0;
    this.pos = { x: 0, z: 0 };
    const from = fromRoad(ev.road, ev.s, 1);
    camp.rivals.forEach((r, i) => {
      const style = CHOICE[i % 3],
        rough = style === 'follow' ? roughen(0.04) : roughen(0.12),
        way = solve(from, this.checks, 0, TURN[style] ?? TURN.time, rough),
        c = (r.city = {
          style,
          rough,
          plans: [],
          plan: 0,
          got: 0,
          asked: -1,
          u: 0,
          e: 0,
          to: 0,
          ve: 0,
          spin: 0,
          stuck: 0,
          back: 0,
          turn: -1,
          slip: 0,
          lift: 1,
        });
      this.plan(r, way.seq);
      const p = ROAD[ev.road].path.pos(slots[i].s, slots[i].lat),
        at = project(c.T.line, p.x, p.z, 0, 90);
      c.u = at.u;
      c.e = c.to = at.e;
      this.progress(r);
      this.put(r);
    });
    this.steer(true);
    this.lights = camp.openLights ||= new Lights(camp.E.scene, camp.E.setLayer, REACH);
    this.lights.place(this.checks.map(c => JUNCTIONS[c.n]));
    this.draw();
  }
  /** The lights, as they stand with `got` taken */
  draw(got = this.got, dt = 0) {
    const last = this.checks.length - 1,
      may = i => wanted(this.checks, got, i);
    this.lights.show(
      i => (got & (1 << i) ? 'none' : !may(i) ? 'later' : i === last ? 'finish' : this.checks[i].free ? 'also' : 'next'),
      dt,
      this.camp.E.S.di === 3,
    );
  }
  /** Metres left of the race for a car at p */
  rest(p, got) {
    return remaining(p.x, p.z, this.checks, got);
  }
  /** Give rival r a way: its line, its limits, the speeds along it */
  plan(r, seq) {
    const c = r.city,
      h = heading(seq[seq.length - 2], seq[seq.length - 1]) ?? headingOn(this.start.road, 1),
      T = track(this.start, onward(seq, h)),
      curve = x => T.line[min(T.line.length - 1, x)].k,
      slope = x => T.line[min(T.line.length - 1, x)].g,
      spec = r.spec,
      wet = this.camp.wet;
    c.plans.push({
      seq,
      T,
      lim: narrowed(limits(T.line, this.rects)),
      prof: profile(spec, curve, T.line.length, { skill: r.skill, wet, line: LINE, slope }),
      most: profile(spec, curve, T.line.length, { skill: 1, wet, line: 1, slope }),
    });
    this.use(r, c.plans.length - 1);
  }
  use(r, k) {
    const c = r.city,
      p = c.plans[k];
    c.plan = k;
    c.seq = p.seq;
    c.T = p.T;
    c.lim = p.lim;
    c.prof = p.prof;
    c.most = p.most;
  }
  of(r) {
    return r.city.T;
  }
  limOf(r) {
    return r.city.lim;
  }
  peers() {
    return []; // step() lists them, each in this rival's own measure
  }
  progress(r) {
    const c = r.city;
    r.gone =
      r.done > 0
        ? this.total + max(1, 1000 - r.done)
        : clamp(this.total - this.rest(c.x === undefined ? this.at(r) : c, c.got), -500, this.total - 1);
  }
  at(r) {
    return r.city.T.line[floor(r.city.u)];
  }
  bent(d) {
    const p = this.pos;
    return JUNCTIONS.some(j => hypot(p.x - j.x, p.z - j.z) < REACH + d);
  }
  beside(r) {
    const h = this.head,
      dx = r.city.x - this.pos.x,
      dz = r.city.z - this.pos.z;
    return [dx * sin(h) - dz * cos(h), dx * cos(h) + dz * sin(h)];
  }
  /** The junction a car at p is on, or -1 */
  on(p, r = REACH) {
    for (const j of JUNCTIONS) if (abs(p.x - j.x) < r && abs(p.z - j.z) < r && hypot(p.x - j.x, p.z - j.z) < r) return j.n;
    return -1;
  }
  /** The checkpoint a car on junction n takes, or -1 */
  take(n, got) {
    for (let i = 0; i < this.checks.length; i++) if (this.checks[i].n === n && wanted(this.checks, got, i)) return i;
    return -1;
  }

  // ------------------------------------------------------------ you
  follow(dt) {
    const camp = this.camp,
      me = this.me(),
      n = this.on(me);
    Object.assign(this.pos, me);
    this.head = me.h;
    if (n >= 0 && n !== this.trail[this.seen - 1]) this.trail[this.seen++] = n;
    if (camp.mode === 'run') {
      const i = n < 0 ? -1 : this.take(n, this.got);
      if (i >= 0) {
        this.got |= 1 << i;
        this.n++;
        const J = JUNCTIONS[n];
        camp.E.P.sfx?.('bank');
        if (this.got !== this.all) camp.E.pop(`Checkpoint ${this.n} of ${this.checks.length}: ${J.name}`, 'good');
      }
    }
    this.gone = this.got === this.all ? this.total : clamp(this.total - this.rest(me, this.got), 0, this.total - 1);
    this.steer(false, dt);
  }
  /** One good way for the line and the card: made again only when you have left it */
  steer(now, dt = 0) {
    const camp = this.camp,
      b = camp.body,
      g = this.guide,
      road = camp.road,
      dir = cos(b.psi) < 0 ? -1 : 1;
    this.wait = (this.wait || 0) - dt;
    if (g && g.got !== this.got) this.follows(g, road, b.s); // the next light on the same way
    let lost = !g || now;
    if (g && !this.follows(g, road, b.s)) lost = true;
    if (g && !lost) {
      const l = g.legs[g.i];
      // driving the other way
      this.against = l.road === road && dir !== l.dir && b.speed > 4 && !b.rev ? this.against + dt : 0;
      if (this.against > 1.2) lost = true;
      if (g.got !== this.got && !g.order.includes(this.lastTaken(g.got))) lost = true;
      if (g.got !== this.got && this.lastTaken(g.got) !== g.order.find(i => !(g.got & (1 << i)))) lost = true;
      g.got = this.got;
    }
    if (!lost || (g && !now && this.wait > 0) || this.got === this.all) return;
    this.wait = 0.8;
    this.against = 0;
    // on a junction the car may still be turning: keep the old way until it is clear of it
    const way = this.best(road, b.s, dir);
    if (way) this.guide = way;
  }
  lastTaken(was) {
    const d = this.got & ~was;
    return d ? 31 - Math.clz32(d) : -1;
  }
  /** The best way from a place on a street, turning round if that is much shorter */
  best(road, s, dir) {
    let best = null;
    for (const d of [dir, -dir]) {
      const from = fromRoad(road, s, d);
      if (!from) continue;
      const w = solve(from, this.checks, this.got),
        cost = w.cost + (d === dir ? 0 : 260);
      if (!best || cost < best.cost) best = { ...w, cost, dir: d };
    }
    if (!best) return null;
    const start = { road, s, dir: best.dir },
      legs = legsOf(start, onward(best.seq, this.lastHeading(best.seq, road, best.dir)), 0),
      // metres along the way at each junction of it
      at = [],
      base = [];
    let len = 0;
    for (const l of legs) {
      base.push(len);
      len += abs(l.b - l.a);
    }
    let k = 0;
    for (const n of best.seq) {
      const J = JUNCTIONS[n];
      while (k < legs.length && !J.roads.some(q => q.road === legs[k].road && within(q.s, legs[k]))) k++;
      at.push(k < legs.length ? base[k] + abs(J.roads.find(q => q.road === legs[k].road).s - legs[k].a) : len);
    }
    // where each check is along it
    const marks = [];
    let j = 0;
    for (const i of best.order) {
      while (j < best.seq.length - 1 && best.seq[j] !== this.checks[i].n) j++;
      marks.push({ i, d: at[j] });
    }
    const turns = [];
    for (let i = 0; i + 1 < legs.length; i++) {
      const p = legs[i],
        q = legs[i + 1],
        h0 = headingOn(p.road, p.dir),
        h1 = headingOn(q.road, q.dir),
        R = ROAD[q.road];
      turns.push({ at: base[i + 1], kind: ((h1 - h0) & 3) === 1 ? 'right' : 'left', name: R.name, jp: R.jp, road: p.road, s: p.b });
    }
    return { ...best, legs, base, len, marks, turns, i: 0, done: 0, got: this.got, n: (this.ways = (this.ways || 0) + 1) };
  }
  lastHeading(seq, road, dir) {
    return seq.length > 1 ? heading(seq[seq.length - 2], seq[seq.length - 1]) : headingOn(road, dir);
  }
  /** Keep the place on the way up to date. False when the car is no longer on it */
  follows(g, road, s) {
    for (let i = g.i; i < min(g.legs.length, g.i + 3); i++) {
      const l = g.legs[i];
      if (l.road !== road) continue;
      const d = (s - l.a) * l.dir,
        n = abs(l.b - l.a);
      if (d < -20 || d > n + (i + 1 < g.legs.length ? 20 : 60)) continue;
      g.i = i;
      g.done = g.base[i] + clamp(d, 0, n);
      return true;
    }
    return false;
  }
  /** As CityRace: metres along the legs, and the legs, for the line on the road (js/guide.js) */
  get along() {
    return this.guide?.done || 0;
  }
  get legs() {
    return this.guide?.legs || [];
  }
  /** The next checkpoint on the way shown */
  get target() {
    return this.guide?.marks.find(m => !(this.got & (1 << m.i))) || null;
  }
  /** For the maps and the card (js/gps.js) */
  course() {
    const g = this.guide,
      m = this.target;
    if (!g || !m) return null;
    const J = JUNCTIONS[this.checks[m.i].n],
      q = J.roads[0],
      ahead = [];
    for (let i = g.i; i < g.legs.length && g.base[i] < m.d; i++) {
      const l = g.legs[i],
        a = i === g.i ? l.a + l.dir * clamp(g.done - g.base[i], 0, abs(l.b - l.a)) : l.a,
        cut = g.base[i] + abs(l.b - l.a) > m.d;
      ahead.push({ road: l.road, a, b: cut ? l.a + l.dir * (m.d - g.base[i]) : l.b });
    }
    return {
      city: true,
      open: true,
      key: `${this.ev.id}:${g.n}:${floor(g.done / 20)}:${m.i}`,
      dist: m.d,
      at: g.done,
      left: m.d - g.done,
      turns: g.turns.filter(t => t.at < m.d - 2),
      ahead,
      behind: [],
      finish: { road: q.road, s: q.s },
      name: m.i === this.checks.length - 1 ? 'Finish' : J.name,
      jp: m.i === this.checks.length - 1 ? 'ゴール' : J.jp,
      back: null,
    };
  }
  /** The checkpoints still to take, for the maps */
  get marks() {
    return this.checks.map((c, i) => ({ ...JUNCTIONS[c.n].roads[0], lat: 0, friend: true, i })).filter(m => !(this.got & (1 << m.i)));
  }
  get lap() {
    return `Check ${min(this.checks.length, this.n + 1)}/${this.checks.length}`;
  }
  /** Back into a lane where you are, clear of the corner, facing the way to the next light */
  recover() {
    const camp = this.camp,
      road = camp.road,
      cross = ROAD[road].cross,
      open = n => !streets.open || streets.open.has(`${road}:${n}`);
    let s = camp.body.s;
    const n = cross.findLastIndex(c => c.s <= s);
    if (!open(n)) s = n < 0 ? cross[0].s + 20 : cross[n].s - 20;
    for (const c of cross) if (abs(s - c.s) < 20) s = c.s + (s < c.s ? -20 : 20);
    s = clamp(s, cross[0].s - 2, cross[cross.length - 1].s + 2);
    this.guide = null;
    const dir = cos(camp.body.psi) < 0 ? -1 : 1,
      way = this.best(road, s, dir),
      d = way?.dir || dir;
    camp.put(3, s, -2.1 * d, 0, road);
    camp.body.place(s, -2.1 * d, 0, d > 0 ? 0 : PI);
    camp.sync(0);
    camp.E.rig.snap = true;
    Object.assign(this.pos, this.me());
    this.gone = camp.gone = clamp(this.total - this.rest(this.pos, this.got), 0, this.total - 1);
    this.steer(true);
  }

  /** A knock or a shove at a corner would swing a tail through the wall: straighten him as far as it takes */
  square(r) {
    const c = r.city;
    if (r.down > 0) return;
    const out = () =>
      [-1, 1].some(f =>
        [-1, 1].some(w => {
          const s = sin(r.psi),
            k = cos(r.psi);
          return !inRects(this.rects, c.x + (s * f * r.len + k * w * r.wid) / 2, c.z + (-k * f * r.len + s * w * r.wid) / 2);
        }),
      );
    for (let i = 0; i < 4 && out(); i++) r.psi = i < 3 ? c.h + (r.psi - c.h) * 0.5 : c.h;
  }

  // ------------------------------------------------------------ one step
  step(dt) {
    const camp = this.camp,
      { traffic } = camp.E,
      b = camp.body,
      run = camp.mode === 'run' || camp.mode === 'done';
    if (camp.mode === 'run') camp.time += dt;
    if (camp.mode !== 'grid') this.follow(dt);
    else Object.assign(this.pos, this.me());
    camp.gone = this.gone;
    camp.draft = 0;
    const me = this.me();
    this.head = me.h;
    let ahead = 0;
    for (const r of camp.rivals) {
      const c = r.city,
        gapMe = r.gone - camp.gone;
      if (gapMe > 0 && !r.nicked) ahead++;
      if (run && camp.time > r.react) {
        this.T = c.T;
        this.lim = c.lim;
        // everything he might run into, seen from his line
        const others = [],
          line = c.T.line,
          at = (x, z, vx, vz, len, wid, who) => {
            if (abs(x - c.x) > 70 || abs(z - c.z) > 70) return null;
            const p = project(line, x, z, c.u - 40, c.u + 80);
            if (p.d > 16) return null;
            const l = line[floor(p.u)];
            others.push({ u: p.u, e: p.e, v: vx * sin(l.h) - vz * cos(l.h), len, wid, who });
            return p;
          },
          mine = at(me.x, me.z, me.vx, me.vz, b.length, b.width, b);
        for (const t of traffic)
          if (t.on && t.cs) {
            const k = t.cs,
              v = t.v * t.dir;
            at(k.x, k.z, sin(k.h) * v, -cos(k.h) * v, t.body, t.wid, t);
          }
        for (const q of camp.rivals) if (q !== r) at(q.city.x, q.city.z, sin(q.city.h) * q.v, -cos(q.city.h) * q.v, q.len, q.wid, q);
        this.u = mine ? mine.u : -1e6;
        this.e = mine ? mine.e : 0;
        this.dist = Infinity;
        this.drive(dt, r, gapMe, others);
      } else c.ve = 0;
      this.put(r);
      if (camp.mode === 'run') this.think(r);
      this.progress(r);
    }
    this.dist = this.total;
    this.hits(dt, me);
    this.after(dt, ahead);
    this.draw(this.got, dt);
  }
  /** A rival takes his checkpoints, and the one who follows you looks where you went */
  think(r) {
    const c = r.city;
    if (r.done) return;
    const n = this.on(c);
    if (n >= 0) {
      const i = this.take(n, c.got);
      if (i >= 0) {
        c.got |= 1 << i;
        if (c.got === this.all) r.done = this.camp.time;
      }
    }
    if (c.style === 'follow') this.tail(r);
  }
  /** Nearing a junction you have been through: does your way from there lead him to his next light about as well as his own? */
  tail(r) {
    const c = r.city,
      { at, line } = c.T,
      // room to brake for a corner he had not planned
      need = max(60, (r.v * r.v - 300) / 12 + 45);
    let k = 1;
    while (k < c.seq.length - 1 && at[k] < c.u + need) k++;
    if (k >= c.seq.length - 1 || at[k] > c.u + need + 60 || c.asked === c.seq[k] * 64 + c.got) return;
    c.asked = c.seq[k] * 64 + c.got;
    let t = this.seen - 2;
    while (t >= 0 && this.trail[t] !== c.seq[k]) t--;
    if (t < 0) return;
    let seq = c.seq.slice(0, k + 1),
      got = c.got,
      h = heading(seq[k - 1], seq[k]);
    // what his own way takes before he gets to the junction
    for (let i = 0; i <= k; i++) {
      if (at[i] <= c.u) continue;
      const x = this.take(seq[i], got);
      if (x >= 0) got |= 1 << x;
    }
    let taken = 0,
      len = 0;
    while (++t < this.seen && !taken && got !== this.all) {
      const n = this.trail[t],
        g = heading(seq[seq.length - 1], n);
      if (g === undefined || ((g - h) & 3) === 2) break;
      len += apart(seq[seq.length - 1], n);
      seq.push(n);
      h = g;
      const x = this.take(n, got);
      if (x >= 0) {
        got |= 1 << x;
        taken = 1;
      }
    }
    if (seq.length === k + 1) return;
    const tail = got === this.all ? null : solve({ n: seq[seq.length - 1], h }, this.checks, got, TURN.time, c.rough);
    if (tail) seq = seq.concat(tail.seq.slice(1));
    // is it much longer than what he had?
    const own = solve({ n: c.seq[k], h: heading(c.seq[k - 1], c.seq[k]) }, this.checks, c.got, TURN.time),
      yours = tail && taken ? len + tail.cost : len;
    if (taken && own && len + (tail?.cost || 0) > own.cost * 1.35 + 100) return;
    if (!taken && yours > 1200) return;
    if (seq.every((n, i) => c.seq[i] === n) && seq.length <= c.seq.length) return;
    const x = c.x,
      z = c.z;
    this.plan(r, seq);
    const q = project(c.T.line, x, z, c.u - 40, c.u + 40);
    c.u = q.u;
    c.e = q.e;
    c.turn = -1;
    this.put(r);
  }

  /** For rewind: everything that goes back */
  keep(r) {
    r.num(this, 'got');
    r.num(this, 'n');
    r.num(this, 'seen');
    for (const q of this.camp.rivals) {
      const c = q.city;
      r.num(c, 'plan');
      r.num(c, 'got');
      r.num(c, 'asked');
      if (r.back && c.seq !== c.plans[c.plan].seq) this.use(q, c.plan);
    }
    if (r.back) {
      this.guide = null;
      this.wait = 0;
    }
  }
}
/** Room to each side that also holds a few metres on: at a junction's edge it closes at once, and a car wide out must be in by then */
const narrowed = lim =>
  lim.map((_, i) => {
    let lo = -14,
      hi = 14;
    for (let k = max(0, i - 3); k <= min(lim.length - 1, i + 6); k++) ((lo = max(lo, lim[k][0])), (hi = min(hi, lim[k][1])));
    return [lo, hi];
  });
/** Is place s on the stretch a leg covers? */
const within = (s, l) => (s - l.a) * l.dir > -1 && (l.b - s) * l.dir > -25;
