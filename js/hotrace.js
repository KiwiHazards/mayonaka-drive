// Hot pursuit races: a loop race (campaign.js `race`) that the police join. An event with `hot` has one of these as `camp.hot`
// while it runs. They chase everybody, you and the rivals alike: a rival who is stopped is out for good, and so are you.
// Road blocks stand at fixed places, called on the radio ahead of time, each with a gap; later ones have spikes in the easy gap.
// The police cars are the units of js/police.js and Chasers of js/pursuit.js; js/police.js hands every step over to `step`.
// Without `hot` nothing in here runs, and every other race is exactly the race it was.
// Everything that changes the drive is a plain number and on the tape of js/rewind.js (`keep`). Chance is Math.random, drawn only
// from inside its enter and leave, so that a rewind gives the same drive again.
//
// hot: {
//   from    metres driven when they join
//   how     'behind': up from behind you, 'parked': dark at the kerb there until the field goes by
//   heat    [at first, at the end]
//   blocks  [{ at: metres driven, side: where the gap is the first time (`sides`), -1 left, 0 middle, 1 right, spikes: a second, wider gap with a strip in it }]
//   tool    { who: a rival's id }: carries a short pulse and uses it on the police, never on you
//   heli    the helicopter comes at heat five
// }
import { Mesher, nightMaterial, glowMaterial, clamp } from './kit.js';
import { ROAD, RING } from './net.js';
import { HULL } from './crash.js';
import { knock, hurt } from './clash.js';
import { keep as keepHarm, sap, SPIKES } from './harm.js';
import { aimAt } from './pursuit.js';
import { BOSSES } from './takedown.js';
import { TOOLS } from './toolbox.js';
import { PLACES, BOX, HELD, KERB } from './police.js';

const { abs, min, max, sin, cos, sqrt, PI } = Math,
  sg = x => (x < 0 ? -1 : 1),
  mod = (a, n) => ((a % n) + n) % n;

/** For each heat: which cars are after the field (kinds of js/police.js), and the most they dare, m/s */
export const CREW = [[], [0], [0, 0], [0, 0, 1], [0, 1, 1], [1, 1, 2, 2]];
const TOPS = [0, 44, 50, 60, 84, 92];
export const CALLED = 400, // metres before a road block it is called on the radio
  SKEW = 0.12, // how far from square across the road its cars stand
  WIDE = 3.6, // a gap with nothing else to it
  TIGHT = 2.4, // the gap beside spikes
  NICK = 2.4, // seconds slow beside a police car until a rival gives up
  LEFT = 3; // cars at least that they leave in the race, you among them
const QUEUE = 130, // metres off a road block where the traffic waits
  CLEAR = -25, // metres past a road block
  PIN = [2.6, 5, HELD], // see `pin`
  SLOW = 14, // m/s: a rival slower than this can be stopped
  NEAR = 10, // metres along the road that is beside him
  EASE = [27, 21], // m/s through a gap, and through a tight one
  FLAT = 20, // m/s on soft tyres
  STOPPED = -6.5, // where one who is out comes to rest
  ZAP = 26, // seconds between two pulses
  LOST = 260, // metres behind you that a unit is let go
  STANDS = 170; // and one that stands there, with what is left of its road block

/** How a rival's speed follows the distance to you: the police slow you down more than they do him, so he waits longer than in
    another race. gap: metres he is ahead; own: the share of his own speed when he is beside you (`own` of the event) */
export const band = (gap, own = 0.95) => clamp(own - (gap - 10) * 0.0018, 0.4, own + 0.12);
/** How much of the road a car takes that stands across it */
export const across = ([len, wid]) => len * cos(SKEW) + wid * sin(SKEW);
/**
 * Two police cars across a road that is `half` wide each side. Returns the places of the cars, the gap to take, and with
 * spikes the easy one too: {cars: [lat, lat], gap: {lat, wide}, easy: {lat, wide} or null}
 */
export function layout({ side = 0, spikes }, half, hull = HULL.Patrol) {
  const w = across(hull);
  if (spikes) {
    const d = side < 0 ? -1 : 1,
      a = half - TIGHT - w / 2, // its tail is what you must not hit
      wide = min(3.1, 2 * half - 2 * w - TIGHT),
      b = -half + wide + w / 2;
    return { cars: [d * a, d * b], gap: { lat: d * (half - TIGHT / 2), wide: TIGHT }, easy: { lat: d * (wide / 2 - half), wide } };
  }
  if (!side) return { cars: [-(WIDE + w) / 2, (WIDE + w) / 2], gap: { lat: 0, wide: WIDE }, easy: null };
  const rest = (2 * half - WIDE - 2 * w) / 2, // too narrow for anybody, twice
    d = side < 0 ? -1 : 1;
  return { cars: [d * (half - WIDE - w / 2), d * (w / 2 + rest - half)], gap: { lat: d * (half - WIDE / 2), wide: WIDE }, easy: null };
}
/**
 * Which side each gap is on the n-th time an event is driven (from 0): as written the first time, somewhere else every time after,
 * and never twice running in one race. With spikes there are two sides, without there is the middle too
 */
export function sides(blocks, n) {
  let last = null;
  return blocks.map(b => {
    let side = b.spikes ? (n % 2 ? -b.side : b.side) : ((b.side + 1 + n) % 3) - 1;
    if (side === last && !b.spikes) side = side === 1 ? -1 : side + 1;
    return (last = side);
  });
}
const driven = new Map(); // how often each event has been started since the game was opened
/** Words for a road block, short enough for a phone */
export const words = b =>
  b.spikes
    ? `Narrow gap ${b.side < 0 ? 'left' : 'right'}, spikes ${b.side < 0 ? 'right' : 'left'}`
    : `Gap ${!b.side ? 'in the middle' : b.side < 0 ? 'on the left' : 'on the right'}`;
/** The heat after so many metres: it goes up in even steps, and the last one well before the finish (`even`: over how much of the way) */
export const heatAt = (hot, gone, dist) => {
  const [a, b] = hot.heat,
    k = clamp((gone - hot.from) / ((dist - hot.from) * (hot.even || 0.8)), 0, 0.9999);
  return min(b, a + Math.floor(k * (b - a + 1)));
};
/** What it costs a police car to go after somebody: d metres ahead of it, `others` already on him */
export const cost = (d, others, mine, shy) => abs(d) + (d < -12 ? 60 : 0) + 38 * others - (mine ? 22 : 0) + (shy ? 90 : 0);

// on the tape for each car of theirs, besides its Body
const UNIT = { num: ['lit', 'prey', 'pick', 'with', 'fooled'], bool: ['busy', 'told', 'still'] },
  CHASER = {
    num: 'skill spun dead flat signal still back eye to brake late keen bent age gap look smoke tdT tdDown wet v'.split(' '),
    bool: ['on', 'out', 'lost', 'sees', 'unlit', 'tdOut', 'kerbed'],
  },
  HELI = ['power', 't', 'blind', 'rest', 'low', 'lx', 'lz', 'di'],
  AFTER = [null, 'player'],
  MODES = ['hold', 'chase', 'go'],
  BY = ['', 'player', 'ram', 'wall', 'car', 'mate'],
  STATES = ['calm', 'warn', 'chase', 'off'],
  LAW = ['heat', 'slow', 'age', 'time'],
  WIRE = ['on', 'held'],
  REPORT = ['t', 'top', 'out', 'blocks', 'spikes', 'cost', 'heat'],
  RIVAL = ['cuff', 'nicked', 'flat', 'zap', 'way', 'miss', 'bd', 'towed', 'haz', 'kerbed', 'wait', 'let'];

/** What its subclass js/passchase.js adds to */
export const MINE = ['phase', 'k', 'up', 'clean', 'call', 'bd', 'named', 'passT', 'beat'],
  ORDER = ['ds', 'dl', 'push', 'top'];
export class HotRace {
  constructor(camp, ev) {
    this.camp = camp;
    this.hot = ev.hot;
    this.police = camp.police;
    this.police.clear();
    camp.heli.clear();
    Object.assign(this, {
      phase: 0, // 0 nobody yet, 1 waiting dark at the kerb, 2 after you
      k: 0, // the next road block
      up: 0, // 1 it stands there, 2 you are past it
      clean: 1, // nothing of it touched
      call: 0, // seconds until one more car may come
      bd: 0, // metres past the block you were a step ago
      named: 0, // it has been called
      passT: 0, // seconds since you went through
      beat: 0, // steps of heat already said
      stopped: false, // you have been stopped
    });
    this.them = [null, ...camp.rivals].map(r => ({ r, T: { road: RING[0], s: 0, lat: 0, dir: 1, v: 0 }, n: 0 }));
    for (const r of camp.rivals)
      Object.assign(r, { cuff: 0, nicked: 0, flat: 0, zap: 6, way: 0, miss: 0, bd: 0, towed: 0, kerbed: 0, wait: 0, let: 0 });
    const turn = driven.get(ev.id) || 0,
      side = sides(this.hot.blocks, turn);
    driven.set(ev.id, turn + 1);
    this.blocks = this.hot.blocks.map((data, i) => {
      const b = { ...data, side: side[i] },
        q = this.spot(b.at);
      return { ...b, ...q, ...this.plan(b, q) };
    });
    this.wait = this.spot(this.hot.from);
    // every car and prop now, behind the fade: nothing is built while driving
    const made = [];
    this.stock().forEach((n, kind) => {
      for (let i = 0; i < n; i++) {
        const u = this.police.unit(kind);
        if (!u) break;
        u.busy = true;
        made.push(u);
      }
    });
    for (const u of made) u.busy = false;
    for (const u of this.police.units) Object.assign(u, { prey: 0, pick: 0, with: 0, fooled: 0, goal: (u.goal ||= {}) });
    this.targets = [...this.them.map(x => x.T), ...this.police.units.map(u => u.goal), camp.tools.fake];
    this.flares = this.blocks.map(b => this.light(b));
    const t = camp.tools;
    if (this.blocks.some(b => b.easy)) t.nails ||= t.model('strip');
    t.ring ||= t.model('ring');
    t.fakeO ||= t.model('fake');
    if (this.hot.heli) camp.heli.o ||= camp.heli.model();
  }
  // What another road does its own way: js/passchase.js. These are the loop's, driven towards higher s
  /** A place so many metres from the start: a place on the loop does not change */
  spot(at) {
    const [di, s] = this.camp.where(this.camp.g0 + at);
    return { at, di, s, road: RING[di] };
  }
  /** How a road block stands at place q */
  plan(b, q) {
    return layout(b, this.half(q.di));
  }
  /** How many cars of each kind there may be at once */
  stock() {
    const need = [2, 0, 0, 0]; // two for a block, and those that chase meanwhile
    for (let h = this.hot.heat[0]; h <= this.hot.heat[1]; h++)
      for (let kind = 0; kind < 3; kind++) need[kind] = max(need[kind], CREW[h].filter(x => x === kind).length + (kind ? 0 : 2));
    return need;
  }
  crew(heat) {
    return CREW[heat];
  }
  /** Which way along the road they all drive */
  get dir() {
    return 1;
  }
  get roads() {
    return RING;
  }
  /** Further behind than this a police car gives up */
  get beyond() {
    return LOST;
  }
  /** Its own numbers on the tape, and those of a police car's orders */
  get mine() {
    return MINE;
  }
  get orders() {
    return ORDER;
  }
  pathOf(di) {
    return this.camp.paths[di];
  }
  /** Where rival r is on the road he is on, and how fast along it */
  place(r) {
    return this.camp.local(r.g);
  }
  speed(r) {
    return r.v;
  }
  /** A car of theirs that is not in use, of those built at the start: none is built while driving */
  spare(kind) {
    for (const u of this.units) if (u.kind === kind && !u.busy) return u;
    return null;
  }
  get units() {
    return this.police.units;
  }
  /** Are they after you? */
  get on() {
    return this.phase === 2 && !this.stopped && this.camp.mode === 'run';
  }
  /** The road's half width there: the elevated ones are a little wider */
  half(di) {
    return this.camp.E.defs[di].kind === 'street' ? 7.75 : 8.15;
  }
  /** Race over, left or started again: all of it off the road */
  leave() {
    for (const f of this.flares) {
      this.camp.E.scene.remove(f);
      f.traverse(o => o.geometry?.dispose());
    }
    if (this.camp.tools.nails) this.camp.tools.nails.visible = false;
    for (const u of this.units) {
      u.flash = 1;
      u.h.unlit = false;
      u.h.kerbed = false;
    }
    this.police.clear();
  }

  // ---------------------------------------------------------------- one step, in place of Police.step
  step(dt) {
    const { camp, police: P } = this;
    P.time = (P.time || 0) + dt;
    P.dt = dt;
    this.aim();
    if (camp.mode === 'run' && !this.stopped) {
      if (this.phase < 2) this.arrive();
      if (this.phase === 2) this.chase(dt);
      this.block(dt);
      for (const x of this.them) if (x.r) this.rival(x.r, dt);
    } else if (this.phase) for (const u of this.units) if (u.busy && u.h.on) this.home(u, dt);
    P.lamps(dt);
    for (const u of this.units) if (u.busy && u.h.unlit) u.flash = 0.05; // waiting: nothing of it is lit
    camp.hitCar = 0;
  }
  /** Where everybody is, as a police car wants to know it */
  aim() {
    const { camp } = this,
      di = camp.E.S.di;
    for (const { r, T } of this.them) {
      if (!r) {
        aimAt(camp, T);
        continue;
      }
      T.road = RING[di];
      T.s = camp.local(r.g);
      T.lat = r.lat;
      T.v = r.v;
    }
    Object.assign(this.police.T, this.them[0].T);
  }
  /** Metres from the player to a police car, ahead of you + */
  ahead(h) {
    const { camp } = this,
      L = camp.loop;
    return mod(camp.G(ROAD[h.road].di, h.s) - camp.G(camp.E.S.di, camp.body.s) + L / 2, L) - L / 2;
  }
  /** Who is still racing: not stopped, not at the finish. i as in `them` */
  running(i) {
    const r = this.them[i].r;
    return !r || (!r.nicked && !r.done);
  }
  gone(i) {
    return i ? this.them[i].r.gone : this.camp.gone;
  }

  // ---------------------------------------------------------------- they join
  arrive() {
    const { camp, wait, hot } = this,
      S = camp.E.S;
    let first = -1e9;
    for (let i = 0; i < this.them.length; i++) first = max(first, this.gone(i));
    if (hot.how === 'parked' && this.phase === 0) {
      if (S.di === wait.di && wait.at - camp.gone < 430 && wait.at - first > 60) {
        for (let i = 0; i < 2; i++) {
          const u = this.spare(CREW[hot.heat[0]][i] ?? 0);
          if (!u) continue;
          this.out(u, wait.road, wait.s - 12 * i, -KERB, 0);
          u.h.order.mode = 'hold';
          u.h.unlit = u.h.kerbed = true;
          u.lit = u.glow = 0;
        }
        this.phase = 1;
      }
    }
    if (first < wait.at + 4) return;
    const dark = this.phase === 1;
    this.phase = 2;
    this.call = 3;
    if (dark) {
      for (const u of this.units)
        if (u.busy) {
          u.lit = 1;
          u.h.unlit = u.h.kerbed = false;
          u.flash = 1;
          u.h.order.mode = 'chase';
        }
      camp.E.P.sfx?.('chirp');
    } else for (let i = 0; i < 2; i++) this.bring(i);
    this.police.start(hot.heat[0], 'race');
    this.beat = hot.heat[0];
    camp.E.pop(dark ? 'Police at the kerb' : 'Police behind you', 'warn');
  }
  /** Police.sendOut, with the luck of its driver drawn from the tape */
  out(u, road, s, lat, v) {
    this.police.sendOut(u, road, s, lat, v, this.dir);
    u.h.skill = [0.8, 0.94, 0.97, 0.9][u.kind] + (u.kind ? 0 : Math.random() * 0.08);
    Object.assign(u, { prey: 0, pick: 0, with: 0, fooled: 0, told: false });
    u.h.order.t = this.them[0].T;
    u.h.kerbed = false;
    u.h.unlit = false;
    u.h.tdT = u.h.tdDown = 0;
    u.h.tdOut = false;
    u.h.v = 0;
    u.h.dead = 0;
  }
  /** One more from behind, never into view: whichever kind this heat still lacks */
  bring(i = 0) {
    const { camp, police: P } = this,
      crew = this.crew(max(this.hot.heat[0], P.heat)),
      b = camp.body,
      count = [0, 0, 0, 0],
      s = b.s - 118 - 16 * i - Math.random() * 20;
    if (s < -60) return;
    for (const u of this.units) if (this.after(u)) count[u.kind]++;
    let kind = 0;
    for (const k of crew) if (--count[k] < 0) ((kind = k), (count[k] = 99));
    const u = this.spare(kind) || this.spare(0);
    if (!u) return;
    this.out(u, camp.road, s, i % 2 ? -5 : -2.6, clamp(b.speed + 7, 14, 62));
    P.wire.tell('join', u.kind, this.many());
  }
  /** Is this car after somebody? */
  after(u) {
    return u.busy && u.h.on && !u.h.out && !u.still && !u.with && !u.h.kerbed;
  }
  many() {
    let n = 0;
    for (const u of this.units) if (this.after(u)) n++;
    return n;
  }

  // ---------------------------------------------------------------- the chase
  chase(dt) {
    const { camp, police: P } = this,
      { E } = camp,
      b = camp.body;
    P.age += dt;
    let stop = false,
      n = 0;
    for (const x of this.them) x.n = x.role = 0;
    for (const u of this.units) if (this.after(u)) this.them[u.prey].n++;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy) continue;
      if (!h.on) {
        P.dismiss(u);
        continue;
      }
      const d = this.ahead(h);
      if (u.still && h.hit.v > 1.5 && h.hit.by === 'player') this.clean = 0;
      h.hit.v = 0;
      if (h.out) {
        if (!u.told) {
          u.told = true;
          u.lit = 0.7;
          P.wire.tell('out', h, h.tdOut ? 'push' : 'wreck', u.kind);
          h.tdOut = false;
          if (h.gap < 160) E.pop('Police car out', 'skill');
          this.call = max(this.call, 5);
        }
        if (abs(d) > 150) P.dismiss(u);
        continue;
      }
      if (d < (u.still || u.with ? -STANDS : -this.beyond) || (d > 340 && !u.still)) {
        P.dismiss(u);
        continue;
      }
      if (h.gap < 9.5 && h.speed < this.pin[1] && !(h.dead > 0)) stop = true;
      if (u.with) this.attend(u);
      else if (!u.still) {
        n++;
        this.send(u, d, dt);
      }
    }
    // hotter the further the race goes
    const heat = heatAt(this.hot, camp.gone, camp.dist);
    if (heat > P.heat) {
      P.heat = heat;
      E.P.sfx?.('radio');
      E.P.intensity?.(0.62 + 0.09 * heat);
      this.call = min(this.call, 2);
    }
    // not into the queue at a road block, and none while you drive the last few hundred metres
    if (
      (this.call -= dt) <= 0 &&
      n < this.crew(P.heat).length &&
      !(this.up === 1 && this.to(this.now) < 260) &&
      camp.dist - camp.gone > 350
    ) {
      this.call = 3 + Math.random() * 2.5;
      this.bring();
    }
    if (this.hot.heli && P.heat >= 5 && !camp.heli.on && camp.heli.rest <= 0 && E.S.tun < 0.1) {
      camp.heli.call('player');
      E.pop('Helicopter overhead', 'warn');
      P.wire.tell('heli', 'player');
    }
    // stopped with a police car beside you
    P.slow = stop && b.speed < this.pin[0] && camp.time > 5 ? P.slow + dt : max(0, P.slow - dt * 2);
    P.wire.frame(dt, true, false, P.heat, P.slow > 0.4, b.speed * 3.6);
    if (P.slow > this.pin[2]) {
      this.stopped = true;
      E.P.sfx?.('radio');
      camp.end(false, 'Pulled over');
    }
  }
  /** What counts as stopped: slower than this, you and the police car beside you (m/s), for so many seconds */
  get pin() {
    return PIN;
  }
  /** Whom this one goes for, and how */
  send(u, d, dt) {
    const { camp, police: P } = this,
      o = u.h.order,
      now = this.now;
    if ((u.pick -= dt) <= 0) {
      u.pick = 0.6;
      const at = camp.gone + d;
      let best = 1e9,
        who = u.prey;
      for (let i = 0; i < this.them.length; i++) {
        if (!this.running(i)) continue;
        const x = this.them[i],
          c = cost(this.gone(i) - at, x.n - (u.prey === i ? 1 : 0), u.prey === i, !i && camp.tools.jam > 0) + (x.r?.let > 0 ? 400 : 0);
        if (c < best) {
          best = c;
          who = i;
        }
      }
      if (who !== u.prey) {
        this.them[u.prey].n--;
        this.them[who].n++;
        u.prey = who;
      }
    }
    const x = this.them[u.prey],
      role = x.role++,
      row = PLACES[P.heat],
      p = row[min(role, row.length - 1)],
      top = TOPS[P.heat] + (u.kind ? 4 : 0);
    u.h.far = 180;
    o.mode = 'chase';
    o.top = top;
    const gate = this.up && camp.E.S.di === now.di ? now.s - u.h.s : -1e9;
    if (gate > -12 && gate < 130) {
      // through their own gap, one behind the other; the strip is not for them
      const way = now.easy || now.gap,
        g = u.goal;
      g.road = now.road;
      g.s = u.h.s + 40;
      g.lat = way.lat;
      g.dir = 1;
      g.v = 14;
      o.t = g;
      o.ds = o.dl = o.push = 0;
      o.top = min(top, 24 + max(0, gate) * 0.25);
      // behind whoever is on the way through, not into him
      for (let i = 0; i < this.them.length; i++) {
        const e = this.gone(i) - camp.gone - d,
          q = this.them[i];
        if (e > 0 && e < 40 && abs(q.T.lat - u.h.lat) < 2.2) o.top = min(o.top, max(4, q.T.v + (e - 13) * 0.7));
      }
      return;
    }
    if (u.fooled > 0 && camp.tools.fooled(u, dt)) {
      o.mode = 'go';
      o.t = camp.tools.fake;
      o.push = 0;
      return;
    }
    o.t = x.T;
    if (x.T.v < 7) {
      o.ds = BOX[role % 4][0];
      o.dl = BOX[role % 4][1];
      o.push = 0;
    } else {
      o.ds = p[0];
      o.dl = p[1] * (p[1] && abs(x.T.lat + p[1]) > 6.2 ? -1 : 1);
      o.push = p[2] * (sin(P.time * 0.9 + u.phase * 2) > -0.2 ? 1 : 0);
    }
  }
  /** It has somebody: in behind him at the kerb, and it stays there */
  attend(u) {
    const o = u.h.order;
    o.mode = 'chase';
    o.t = this.them[u.with].T;
    o.ds = -8;
    o.dl = o.push = 0;
    o.top = 16;
    if (u.h.speed < 0.6 && abs(u.h.lat - STOPPED) < 1.5) {
      o.mode = 'hold';
      u.h.kerbed = true;
    }
  }
  /** Over: they let go, and roll on */
  home(u, dt) {
    u.lit = max(0, u.lit - dt * 0.6);
    if (u.still || u.with || u.h.out) return;
    const o = u.h.order,
      g = u.goal;
    Object.assign(g, { road: u.h.road, s: u.h.s + 60, lat: -3.4, dir: 1, v: 9 });
    o.mode = 'go';
    o.t = g;
    o.top = 9;
    o.push = 0;
  }

  // ---------------------------------------------------------------- a rival and the police
  /** Beside a police car and slow for too long: he pulls over, and is out of it */
  rival(r, dt) {
    const { camp } = this;
    if (r.zap > 0) r.zap -= dt;
    if (r.let > 0) r.let -= dt;
    if (r.flat > 0) r.flat -= dt;
    if (r.nicked) {
      if (!r.towed && abs(r.gone - camp.gone) > 420) r.towed = 1;
      // taken away: nobody meets him on the next lap
      if (r.towed) r.g = mod(camp.G(camp.E.S.di, camp.body.s) + camp.loop / 2, camp.loop);
      return;
    }
    if (r.done) return;
    let near = null,
      behind = null,
      gap = 22;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy || !h.on || h.out || h.kerbed || h.dead > 0 || u.still) continue;
      const d = camp.gone + this.ahead(h) - r.gone;
      if (abs(d) < NEAR && abs(h.lat - r.lat) < 5.5) near = u;
      if (d < -5 && d > -gap) ((behind = u), (gap = -d));
    }
    if (behind && this.hot.tool?.who === r.r.id && r.zap <= 0) this.pulse(r, behind);
    // nobody is stopped in a gap, where the others could not get past
    const q = this.now,
      gate = this.up && camp.E.S.di === q.di ? q.at - r.gone : 1e9,
      slow = (r.v < SLOW || r.down > 0) && (gate < CLEAR || gate > 60);
    if (r.miss === 3 && gate < CLEAR) r.miss = 0;
    if (r.miss === 2 && gate < CLEAR) return this.still() > LEFT ? this.nick(r, null) : void (r.miss = 0);
    r.cuff = near && slow ? r.cuff + dt : max(0, r.cuff - dt * 0.6);
    if (r.cuff < NICK) return;
    if (this.still() > LEFT && !BOSSES.has(r.r.id)) return this.nick(r, near);
    // a boss, or one of the last three: he slips out, and they look for somebody else
    r.cuff = 0;
    r.let = 8;
  }
  /** Cars still in the race */
  still() {
    let n = 0;
    for (let i = 0; i < this.them.length; i++) if (!i || !this.them[i].r.nicked) n++;
    return n;
  }
  /** wreck: his car is finished, nobody has stopped him */
  nick(r, u, wreck) {
    const { camp } = this;
    r.nicked = r.haz = 1;
    r.down = r.stun = r.push = 0;
    r.hold = STOPPED;
    r.kerbed = 1;
    if (u && !u.still) u.with = camp.rivals.indexOf(r) + 1;
    camp.E.P.sfx?.('radio', 0.7);
    camp.E.pop(wreck ? `${r.r.name} is out, car wrecked` : `${r.r.name} is pulled over`, 'skill');
    if (!wreck) this.police.wire.tell('nab', r.r.id, this.still());
  }
  /** His short pulse: the engine of the one on his tail */
  pulse(r, u) {
    const { camp } = this;
    r.zap = ZAP;
    u.h.dead = TOOLS.pulse.time;
    if (u.h.gap < 150) {
      camp.tools.wave(u.h.cs, 22);
      camp.E.pop(`${r.r.name} cut a police engine`, 'skill');
    }
  }
  /** campaign.js `race`: the speed rival r wants, s: where he is on this road. Also which way he goes through a block */
  pace(r, want, dt) {
    if (r.nicked) {
      r.hold = STOPPED;
      const over = abs(r.lat - STOPPED);
      if (over > 0.8) r.sore = 1; // off the road first
      return over > 0.8 ? max(5, r.v - 6 * dt) : max(0, r.v - 5 * dt);
    }
    if (r.flat > 0) want = min(want, FLAT);
    r.wait = r.v < 1.5 ? (r.wait || 0) + dt : 0;
    if (r.wait > 1.5) r.sore = max(r.sore || 0, 0.5); // behind one who stands: round him
    if (r.miss === 2) want = min(want, 9);
    r.hold = undefined;
    const q = this.now;
    if (!this.up || this.camp.E.S.di !== q.di) return want;
    const d = q.at - r.gone;
    if (d < -3 || d > 260) return want;
    const v0 = EASE[q.easy && !r.way ? 1 : 0];
    const over = (r.way ? q.easy : q.gap).lat > 0; // to the side where no traffic waits: at once
    if (d > QUEUE - 12 && !over) return min(want, sqrt(v0 * v0 + 13 * (d - 26))); // round the traffic that waits, first
    const way = r.way ? q.easy : q.gap,
      narrow = q.easy && !r.way,
      lane = r.miss === 1 ? way.lat - sg(way.lat || 1) * (way.wide / 2 - r.wid / 2 + 0.9) : way.lat;
    r.hold = lane;
    want = min(want, sqrt(v0 * v0 + 13 * max(0, d - 26)));
    if (d < 46 && abs(r.lat - lane) > (narrow ? 0.5 : 0.9)) want = min(want, 5 + d * 0.3); // not lined up yet
    // nobody waits for ever: a car of theirs knocked into the gap is pushed out of it
    if (r.wait > 3 && !r.miss) r.miss = 3;
    if (r.wait > 3.5) this.open();
    if (r.v < 14 && d < QUEUE) r.sore = max(r.sore || 0, 0.4); // room to move over at a walking pace
    // one at a time: behind whoever is nearer to it
    for (let i = 0; i < this.them.length; i++) {
      const o = this.them[i].r;
      if (o === r || (o && (o.nicked || o.way !== r.way))) continue;
      const e = this.gone(i) - r.gone;
      if (e > 0 && e < 24 && e < d + 6) want = min(want, max(0, (o ? o.v : this.camp.body.along()) + (e - 11) * 0.9));
    }
    return want;
  }
  /** campaign.js `race`: every police car on this road, for a rival's choice of lane (f: block) or his brakes (see) */
  look(f, r) {
    for (const h of this.camp.hostiles)
      if (h.on && h.road === this.camp.road && !((r.miss === 1 || r.miss === 3) && h.order.mode === 'hold')) {
        const c = abs(cos(h.psi)),
          q = abs(sin(h.psi));
        f(h.s, h.lat, h.along(), h.length * c + h.width * q, h.width * c + h.length * q);
      }
  }
  /** campaign.js `race`: rival r against the police cars, as `clashes` does it for the traffic */
  meet(r, dt) {
    const { camp } = this,
      s = camp.local(r.g);
    if (r.towed) return;
    for (const u of this.units) {
      const h = u.h;
      if (!u.busy || !h.on || h.road !== camp.road || abs(h.s - s) > 9) continue;
      // he has moved this step and they have not (`hunt` comes after the race): where they will be
      const ds = h.s + (u.still ? 0 : h.along() * dt) - s,
        c = abs(cos(h.psi)),
        q = abs(sin(h.psi)),
        o = (this.box ||= { v: 0, vl: 0, mass: 0 });
      o.v = h.along();
      o.vl = h.across();
      o.mass = h.spec.mass * (u.still ? 2.2 : 1.1);
      const long = (r.len + h.length * c + h.width * q) / 2,
        wide = (r.wid + h.width * c + h.length * q) / 2,
        into = long - abs(ds),
        // one who pushes from behind and has worked his nose in: back out, `knock` would take it for door to door
        deep = !u.still && into > 0.3 && into < 1.6 && wide - abs(h.lat - r.lat) > 0.47 ? into - 0.3 : 0,
        k = knock(r, o, ds, h.lat - r.lat, long - deep, wide);
      if (!k) continue;
      h.s += ds < 0 ? -deep : deep;
      camp.takedown.struck(r, k.hit, abs(r.v - h.along()));
      this.rammed?.(r, k.hit, ds / r.len, (h.lat - r.lat) / r.wid);
      camp.nudge(r, k.a);
      h.s += k.b[0];
      h.lat = clamp(h.lat + k.b[1], -7, 7);
      h.setRoad(o.v, o.vl);
      if (k.hit > 0.8) h.knock(k.hit, 'mate', (-ds * cos(h.psi)) / h.length, ((r.lat - h.lat) * cos(h.psi)) / h.width);
      if (k.hit > 4) {
        h.spun = max(h.spun, min(1.4, k.hit * 0.07));
        h.r += k.side * -0.4;
      }
      if (r.miss === 1 && u.still) {
        // into the tail of it: that car goes no further than the kerb behind the block
        r.miss = 2;
        r.v *= 0.5;
        hurt(r, 10, k.side);
      }
      camp.felt(r, { hit: k.hit * (u.still ? 1 : 0.6), side: k.side });
      h.walls_();
      h.locate();
    }
  }

  // ---------------------------------------------------------------- road blocks
  get now() {
    return this.blocks[this.k];
  }
  /** Metres to a block */
  to(b) {
    return b.at - this.camp.gone;
  }
  block(dt) {
    const { camp } = this,
      q = this.now;
    if (!q) return;
    const d = this.to(q),
      here = camp.E.S.di === q.di;
    if (!this.up) {
      if (d < 60) return this.next(); // no room any more
      if (this.phase < 2 || !here) return;
      let first = d;
      for (let i = 1; i < this.them.length; i++) if (this.running(i) && this.gone(i) < q.at) first = min(first, q.at - this.gone(i));
      if (first > CALLED + 20 || d > 900) return;
      return this.raise(q);
    }
    if (!this.named && d < CALLED) this.name(q);
    // past the line of it
    for (let i = 0; i < this.them.length; i++) {
      const r = this.them[i].r,
        x = r || this,
        e = this.gone(i) - q.at;
      if (this.up && x.bd < 0 && e >= 0 && e < 40 && !r?.nicked) this.cross(q, r);
      x.bd = e;
    }
    if (this.up === 1 && d < 0) {
      this.up = 2;
      this.passT = 0;
      this.police.wire.tell('through', !!this.clean, this.cars[1]?.h);
      // the one with the clear road joins in, the other stays
      const u = this.cars.find(x => x?.busy && x.h.on && !x.h.out);
      if (u && this.many() < this.crew(this.police.heat).length) {
        u.still = false;
        u.pick = 0;
      }
    }
    if (this.up === 2 && ((this.passT += dt), -d > STANDS || !here)) this.next();
  }
  /** The two cars of the block that stands now */
  get cars() {
    return (this.pair ||= [null, null]);
  }
  raise(q) {
    const { camp } = this,
      two = this.cars;
    for (let i = 0; i < 2; i++) {
      const u = (two[i] = this.spare(0) || this.spare(1));
      if (!u) continue;
      this.stand(u, q, i);
      u.still = true;
      u.h.order.mode = 'hold';
      u.h.locate();
    }
    // nobody else in front of it, but nothing disappears before your eyes
    for (const t of camp.E.traffic) if (t.on && t.s > q.s - 260 && t.s < q.s + QUEUE && abs(t.s - camp.body.s) > 170) camp.drop(t);
    this.up = 1;
    this.clean = 1;
    this.named = 0;
    this.bd = camp.gone - q.at;
    let clumsy = null;
    for (const { r } of this.them) {
      if (!r) continue;
      r.bd = r.gone - q.at;
      r.way = q.easy && Math.random() < 0.4 ? 1 : 0;
      r.miss = 0;
      if (!r.nicked && !clumsy && Math.random() < 0.6 * (1.06 - r.skill) && !BOSSES.has(r.r.id)) clumsy = r;
    }
    if (clumsy) clumsy.miss = 1;
    this.show();
  }
  /** The i-th car of it goes to its place */
  stand(u, q, i) {
    this.out(u, q.road, q.s + i * 1.6, q.cars[i], 0);
    u.h.psi = (PI / 2 - SKEW) * (i ? -1 : 1);
  }
  name(q) {
    const { camp } = this;
    this.named = 1;
    this.police.wire.tell('block', q.road, q.s, q.side);
    camp.E.P.sfx?.('radio');
    camp.E.pop(`Road block. ${words(q)}`, 'warn');
  }
  next() {
    this.up = 0;
    this.k++;
    this.pair = null;
    this.show();
  }
  /** Somebody is stuck in it: its cars go after the field, and the road is free */
  open() {
    for (const u of this.cars)
      if (u?.still && u.busy && !u.h.out) {
        u.still = false;
        u.pick = 0;
        u.h.order.mode = 'chase';
      }
  }
  /** Over the line, through a gap: over the spikes? r: a rival, or nobody for you */
  cross(q, r) {
    const { camp } = this,
      lat = r ? r.lat : camp.body.lat;
    if (!q.easy) return;
    const hit = abs(lat - q.easy.lat) < q.easy.wide / 2 + 0.5;
    if (r) {
      if (hit) r.flat = TOOLS.spikes.time;
      return;
    }
    if (!hit) return this.police.wire.tell('missed');
    const b = camp.body;
    b.flat = TOOLS.spikes.time;
    sap(this.camp.harm, 'wheels', SPIKES);
    b.r += sg(lat) * -min(0.6, b.speed / 45);
    camp.E.P.sfx?.('hit', 0.5);
    camp.E.pop('Spikes. Soft tyres', 'bad');
    this.police.wire.tell('flat', 'player');
  }
  /** Traffic keeps clear of it: may a car come onto the road at s? (campaign.js) */
  clear(s) {
    return !this.up || this.camp.E.S.di !== this.now.di || s < this.now.s - 600 || s > this.now.s + QUEUE;
  }
  /** The most a car of the traffic may do: they have all heard the radio. Both ways they wait well short of it, so the other half of the road is free */
  held(t) {
    if (!this.up || this.camp.E.S.di !== this.now.di) return 1e9;
    const d = t.s - this.now.s;
    if (t.dir > 0) return d < -90 && d > -400 ? sqrt(6 * max(0, -QUEUE - d)) : 1e9;
    return d > 90 ? sqrt(8 * max(0, d - QUEUE)) : 1e9;
  }

  // ---------------------------------------------------------------- how it ends
  /** The race is over: across the line, or stopped */
  over(won) {
    const P = this.police;
    if (this.phase === 2) P.wire.finish(won ? 'away' : 'caught', P.heat, 0);
    P.state = 'off';
    P.slow = 0;
    this.camp.heli.going = true;
    this.camp.tools.calm();
  }
  /** For the box at the edge of the screen, in place of js/police.js's own words */
  hud(o) {
    const q = this.now,
      d = q ? this.to(q) : 1e9;
    let n = 0;
    for (const { r } of this.them) if (r?.nicked) n++;
    o.state = 'chase';
    o.text = 'Police chase';
    o.sub = n ? `${n} pulled over` : '';
    o.k = 0;
    if (this.up === 1 && this.named && d > 0) {
      o.text = `Road block ${max(50, Math.ceil(d / 50) * 50)} m`;
      o.sub = words(q);
    }
    return o;
  }

  // ---------------------------------------------------------------- what stands on the road
  /** Which road block is to be seen: the one that is up, or n + 1 of a film (js/replay.js), 0 for none */
  get shown() {
    return this.up ? this.k + 1 : 0;
  }
  show(n = this.shown) {
    this.flares.forEach((f, i) => (f.visible = i === n - 1));
    const strip = this.camp.tools.nails,
      q = this.blocks[n - 1];
    if (!strip) return;
    strip.visible = !!q?.easy;
    if (!strip.visible) return;
    const path = this.camp.paths[q.di],
      p = path.pos(q.s - 1.4, q.easy.lat);
    strip.position.set(p.x, p.y || 0, p.z);
    strip.rotation.y = -path.at(q.s).a;
    strip.scale.x = q.easy.wide / 4.4;
  }
  /** Flares on the road: a slanting row that leads to the gap, and two on the way in. They burn steady */
  light(q) {
    const { E } = this.camp,
      m = new Mesher(),
      l = new Mesher(),
      path = this.pathOf(q.di),
      half = this.half(q.di, q.s),
      way = this.dir,
      one = (ds, lat) => {
        const f = path.frame(q.s + ds * way, lat, 0, way < 0 ? PI : 0);
        m.at(f).set('#c8322a', 0.3, 0.3).box(0, 0, 0, 0.09, 0.07, 0.42);
        m.set('#ffd9a0', 8).box(0, 0.02, 0.24, 0.16, 0.16, 0.12);
        // big enough to read from a hundred metres on a small picture
        l.at(f).set('#ff5a2c', 1.1, 0, 1).quad([-0.9, 0, 0.3], [0.9, 0, 0.3], [0.9, 2.1, 0.3], [-0.9, 2.1, 0.3]);
        l.set('#ff4a24', 0.75, 0, 1).quad([-2, 0.03, 2], [2, 0.03, 2], [2, 0.03, -2], [-2, 0.03, -2]);
      },
      row = (from, to) => {
        for (let i = 0; i < 6; i++) one(-34 + i * 5.4, from + ((to - from) * i) / 5);
      };
    // the side of a gap that is not the wall, from the kerb over there to it
    if (!q.side) for (const k of [-1, 1]) row(k * (half - 0.5), k * (WIDE / 2 + 0.15));
    else {
      const edge = way => way.lat - sg(way.lat) * (way.wide / 2 + 0.15);
      row(q.easy ? edge(q.easy) : -sg(q.gap.lat) * (half - 0.5), edge(q.gap));
    }
    const g = m.mesh((this.camp.tools.mat ||= nightMaterial({ own: true }))),
      glow = l.mesh((this.camp.tools.glow ||= glowMaterial({ own: true })));
    glow.renderOrder = 12;
    g.add(glow);
    g.visible = false;
    E.setLayer?.(g, 1);
    E.scene.add(g);
    return g;
  }

  // ---------------------------------------------------------------- the tape of js/rewind.js
  /** fields: the function that writes or reads a list; body: the fields of a car's Body */
  keep(r, fields, body) {
    const { camp, police: P } = this,
      units = this.units,
      list = camp.hostiles,
      w = P.wire,
      rep = camp.chase.report;
    for (let i = 0; i < this.mine.length; i++) r.num(this, this.mine[i]);
    r.pick(P, 'state', STATES);
    for (let i = 0; i < LAW.length; i++) r.num(P, LAW[i]);
    for (let i = 0; i < WIRE.length; i++) r.bool(w, WIRE[i]);
    r.num(w, 'heat');
    const hid = r.value(w.hid === null ? 1 : 0);
    if (r.back) w.hid = hid ? null : false;
    r.bool(rep, 'on');
    for (let i = 0; i < REPORT.length; i++) r.num(rep, REPORT[i]);
    for (const q of camp.rivals) for (let i = 0; i < RIVAL.length; i++) r.num(q, RIVAL[i]);
    const t = camp.tools;
    for (const k of ['jammer', 'pulse', 'decoy']) r.num(t.cool, k);
    for (const k of ['jam', 'hand', 'down']) r.num(t, k);
    r.bool(t, 'turned');
    r.bool(t.fake, 'on');
    r.bool(t.fake, 'two');
    r.pick(t.fake, 'road', this.roads);
    for (const k of ['s', 'lat', 'v', 'dir', 't']) r.num(t.fake, k);
    // the helicopter: when it comes back is chance
    const y = camp.heli;
    for (const k of ['on', 'lit', 'going']) r.bool(y, k);
    for (let i = 0; i < HELI.length; i++) r.num(y, HELI[i]);
    r.pick(y, 'after', AFTER);
    for (const k of ['x', 'y', 'z']) (r.num(y.pos, k), r.num(y.hang, k));
    for (const k of ['x', 'z']) r.num(y.spot, k);
    if (r.back && !y.on && y.o) y.o.visible = false;
    // the order they are asked in is the order chance is drawn in
    const n = r.value(list.length);
    for (let i = 0; i < units.length; i++) {
      const k = r.value(i < list.length ? units.findIndex(u => u.h === list[i]) : -1);
      if (r.back && i < n && units[k]) list[i] = units[k].h;
    }
    if (r.back) list.length = n;
    for (let i = 0; i < 2; i++) {
      const k = r.value(this.cars[i] ? units.indexOf(this.cars[i]) : -1);
      if (r.back) this.cars[i] = units[k] || null;
    }
    for (const u of units) {
      const h = u.h;
      fields(r, u, UNIT);
      if (r.back && !u.busy) u.siren = 0;
      fields(r, h, body);
      fields(r, h, CHASER);
      keepHarm(r, h.harm);
      r.pick(h, 'road', this.roads);
      const o = h.order;
      r.pick(o, 'mode', MODES);
      r.pick(o, 't', this.targets);
      for (let i = 0; i < this.orders.length; i++) r.num(o, this.orders[i]);
      r.pos(h.aim, 's');
      r.pos(h.aim, 'lat');
      if (!h.hit) h.hit = { v: 0, by: '' };
      r.num(h.hit, 'v');
      r.pick(h.hit, 'by', BY);
    }
    if (r.back) this.show();
  }
  /** Rewinding: the police cars where the tape says */
  draw() {
    for (const { h } of this.units) {
      if (!h.on) {
        h.o.group.visible = false;
        continue;
      }
      h.locate();
      h.pose(0);
    }
  }
}
