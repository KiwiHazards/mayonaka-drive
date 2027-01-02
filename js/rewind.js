// Rewind: hold it and the last eight seconds run backwards, let go to drive on from there.
// Ten times a second the whole moment is written into a ring of typed arrays made once: the body, traffic, rivals, the clock, the
// score, the tofu. `world` below is the one list of what is kept, read by the same code that wrote it. Between two frames the
// picture is blended; on letting go a real frame is put back exactly, so the same input gives the same result again.
// `Tape` knows nothing of the game (film replays can have one of their own, with `world` as its list).
import { KEPT as SPRINGS } from './sway.js';
import { nameOf } from './keys.js';
import { clamp, lean } from './kit.js';
import { ROAD, RAMPS, DOWN, town } from './net.js';
import { TRAPS } from './career.js';
import { modelOf } from './finds.js';
import { PASS, path as passPath } from './passroad.js';
import { KEPT } from './slideboost.js';
import { passPose } from './passdrive.js';
import { NUMS as HOOK } from './gutter.js';
import { FLIGHT, stand } from './hills.js';
import { KEPT as MOVES } from './chains.js';
import { KEPT as TRICKS } from './tricks.js';
import { keep as keepHarm } from './harm.js';
import { rewindFits } from './rules.js';

export const RATE = 10, // frames a second
  SPAN = 8, // seconds kept
  SPEED = 1.5, // seconds taken back for each second held
  USES = 3; // in an event, with the standard rules (js/rules.js)
const WIDTH = 3072, // numbers in a frame: twice what the fullest road needs
  LEAST = 0.25, // a tap that takes back less than this costs nothing
  HOLD = 450, // ms: X on a gamepad is the clutch until it has been held this long
  SHOWN = 3, // seconds the button stays after a crash
  NEAR = 30, // two frames further apart than this are not blended: a tunnel, a lap, a car put somewhere else
  STEP = 0,
  LINEAR = 1,
  ANGLE = 2,
  TAU = Math.PI * 2;

// ---------------------------------------------------------------- the tape
/** Writes a list of fields into a frame, or reads them back: the same calls in the same order do both */
export class Reel {
  num(o, k, kind = STEP) {
    const i = this.i++;
    if (this.back) {
      const v = this.a[i];
      if (v === v) o[k] = v;
      else if (o[k] !== undefined && o[k] !== null) o[k] = undefined;
    } else {
      const v = o[k];
      this.a[i] = v === undefined || v === null ? NaN : +v;
      this.kinds[i] = kind;
    }
  }
  /** A place or anything else that may be blended */
  pos(o, k) {
    this.num(o, k, LINEAR);
  }
  ang(o, k) {
    this.num(o, k, ANGLE);
  }
  bool(o, k) {
    const i = this.i++;
    if (this.back) {
      const v = this.a[i];
      if (v === v) o[k] = v !== 0;
      else if (o[k] !== undefined) o[k] = undefined;
    } else {
      this.a[i] = o[k] === undefined ? NaN : o[k] ? 1 : 0;
      this.kinds[i] = STEP;
    }
  }
  /** One of the values in a list that does not change */
  pick(o, k, list) {
    const i = this.i++;
    if (this.back) {
      const v = this.a[i];
      o[k] = v === v ? list[v] : undefined;
    } else {
      const v = list.indexOf(o[k]);
      this.a[i] = v < 0 ? NaN : v;
      this.kinds[i] = STEP;
    }
  }
  /** A number that is not a field: give it, get it back (or the one stored) */
  value(v, kind = STEP) {
    const i = this.i++;
    if (this.back) return this.a[i];
    this.a[i] = v;
    this.kinds[i] = kind;
    return v;
  }
}

/** A ring of frames. list(reel, ctx) names what a frame holds */
export class Tape {
  constructor(frames, width = WIDTH, Store = Float64Array) {
    this.cap = frames;
    this.width = width;
    this.data = new Store(frames * width); // films keep floats, half the size
    this.kinds = new Uint8Array(frames * width);
    this.times = new Float64Array(frames);
    this.used = new Int32Array(frames);
    this.mix = new Store(width);
    this.reel = new Reel();
    this.clear();
  }
  clear() {
    this.first = 0;
    this.n = 0;
  }
  /** The place in the ring of the k-th oldest frame */
  at(k) {
    return (this.first + k) % this.cap;
  }
  time(k) {
    return this.times[this.at(k)];
  }
  keep(time, list, ctx) {
    if (this.n === this.cap) {
      this.first = (this.first + 1) % this.cap;
      this.n--;
    }
    const f = this.at(this.n++),
      r = this.reel,
      base = f * this.width;
    this.times[f] = time;
    r.back = false;
    r.a = this.data;
    r.kinds = this.kinds;
    r.i = base;
    list(r, ctx);
    this.used[f] = r.i - base;
    if (r.i - base > this.width) throw new Error('rewind: a frame is too long');
  }
  /** Put the k-th frame back, exactly */
  put(k, list, ctx) {
    const r = this.reel;
    r.back = true;
    r.a = this.data;
    r.i = this.at(k) * this.width;
    list(r, ctx);
  }
  /** Put back the moment `time`, blended between the frames either side of it */
  show(time, list, ctx) {
    let k = this.n - 1;
    while (k > 0 && this.time(k) > time) k--;
    if (k >= this.n - 1) return this.put(k, list, ctx);
    const t0 = this.time(k),
      f = clamp((time - t0) / (this.time(k + 1) - t0 || 1), 0, 1),
      a = this.at(k) * this.width,
      b = this.at(k + 1) * this.width,
      n = this.used[this.at(k)],
      out = this.mix,
      D = this.data;
    // another road, or another shape of frame: nothing between the two makes sense
    if (D[a] !== D[b] || D[a + 1] !== D[b + 1] || n !== this.used[this.at(k + 1)]) return this.put(f < 0.5 ? k : k + 1, list, ctx);
    for (let i = 0; i < n; i++) {
      const x = D[a + i],
        kind = this.kinds[a + i];
      let d = D[b + i] - x;
      if (kind === ANGLE) d -= Math.round(d / TAU) * TAU;
      out[i] = kind === STEP || !(Math.abs(d) < NEAR) ? x : x + d * f;
    }
    const r = this.reel;
    r.back = true;
    r.a = out;
    r.i = 0;
    list(r, ctx);
  }
}

// ---------------------------------------------------------------- what is kept
const ROADS = Object.keys(ROAD),
  EXITS = RAMPS.map(X => X.id),
  COUNT = [null, 1, 2, 3, 'GO', 'CLEAR'],
  PARTS = ['lead', 'wait', 'follow'],
  words = []; // names of skills met so far
const BODY = {
    pos: ['s', 'lat', 'u', 'w'],
    ang: ['psi'],
    num: (
      'r steer gear rpm boost shift shifted ax slip lock beta burning leans rest thr clutchHeld kick ramped lockLeft loose way held ' +
      'ease lit slipF slipR braking nitro flat skid'
    ).split(' '),
    bool: ['dry', 'rev', 'lockOut'],
  },
  CAMP = {
    pos: ['gone', 'left', 'score'],
    num: 'limped time t0 wreckT spill goT gonePrev lastG wrong leftT draft place wet nosT scr hitCar dT sT wT fT dA u0 d0 l0 y0'.split(' '),
    bool: ['go0', 'padGo'],
  },
  SCENE = { pos: ['t', 'clock'], num: ['rain', 'tun', 'pitch', 'roll', 'load', 'flash'] },
  STATS = ['topKmh', 'driftBest', 'skillBest'],
  CAR = {
    pos: ['s', 'lat', 'v'],
    ang: ['yaw'],
    num: 'lane hold own vl dir brake mass stun spin side mad jam struck body wid off len'.split(' '),
    bool: ['parked'],
  },
  CITY = {
    pos: ['w', 'x', 'z'],
    ang: ['h'],
    num: 's off vo next cs d2 passed lx lz still close dist unseen len wid'.split(' '),
    bool: ['arc', 'lock', 'mine'],
  },
  TURN = ['h', 'turn', 'o1', 'o2', 'r', 'start', 'len', 'end'],
  RIVAL = {
    pos: ['g', 'gone', 'lat', 'v', 's', 'tuck'],
    ang: ['psi'],
    num: 'to vl think out brake done rpm goal hold jam stun slew sore haz burn steer crashes dir vs slide push shove down spin wary nicked kerbed towed'.split(
      ' ',
    ),
    bool: [],
  },
  STREET = { pos: ['u', 'e', 'x', 'z'], ang: ['h'], num: 'to ve spin stuck back turn slip lift k'.split(' '), bool: [] },
  RACE = { pos: ['u', 'e', 'gone'], num: ['off', 'against', 'left'], bool: ['wrong'] },
  DUO = { num: ['score', 'sore', 'touches', 'lost', 'rate', 'gap'] },
  TAKE = ['n', 't', 'cool', 'wait', 'who', 'lat', 'cs', 'cl', 'kind'], // takedowns, and the slow shot
  HIM = { pos: ['T', 's', 'lat'], ang: ['psi'], num: 'rate ease off v vl slide brake waited tape'.split(' ') },
  LOG = { num: ['t', 'calm', 'side', 'held', 'pull', 'mean', 'ref', 'steady'], bool: ['sliding', 'spun'] },
  AGO = ['clutch', 'hand', 'brake', 'lift', 'flick'],
  LAST = ['gas', 'steer', 'steerAgo', 'lockOut', 'hand'],
  RAMP = { pos: ['u', 'lat', 'off'], num: ['v', 'own', 'side'], bool: ['ring'] },
  BANK = ['bankCash', 'bankFans'];

function fields(r, o, list) {
  if (list.pos) for (let i = 0; i < list.pos.length; i++) r.pos(o, list.pos[i]);
  if (list.ang) for (let i = 0; i < list.ang.length; i++) r.ang(o, list.ang[i]);
  if (list.num) for (let i = 0; i < list.num.length; i++) r.num(o, list.num[i]);
  if (list.bool) for (let i = 0; i < list.bool.length; i++) r.bool(o, list.bool[i]);
}
const each = (r, o, keys) => {
  for (let i = 0; i < keys.length; i++) r.num(o, keys[i]);
};

/** The first two numbers of a frame: which district and street. Put back first, everything else is told against them */
function place(r, camp) {
  const E = camp.E,
    S = E.S,
    di = r.value(S.di),
    road = r.value(ROADS.indexOf(camp.road));
  if (!r.back) return;
  if (S.di !== di) E.enter(di, ROADS[road]);
  else if (camp.road !== ROADS[road]) E.setRoad(ROADS[road]);
  else return;
  camp.arrive();
  camp.nights.dress();
}

const isPolice = (camp, t) => {
  const u = camp.police.units;
  for (let i = 0; i < u.length; i++) if (u[i].t === t) return true;
  return false;
};
function car(r, camp, t) {
  const on = r.value(t.on ? 1 : 0);
  if (!on) {
    if (r.back && t.on) camp.drop(t);
    return;
  }
  if (r.back && !t.on) {
    t.on = true;
    t.o.group.visible = true;
  }
  // which body it wears (js/mix.js), before its size is put back
  const guise = r.value(t.guise || 0);
  if (r.back) camp.mix?.put(t, guise);
  fields(r, t, CAR);
  r.pick(t, 'road', ROADS);
  r.pick(t, 'asked', EXITS); // the slip road it has already made up its mind about
  let c = t.cs;
  if (!r.value(c ? 1 : 0)) {
    if (r.back) t.cs = undefined;
    return;
  }
  if (!c) c = t.cs = { m: {}, pub: null }; // only when a car gone since comes back
  if (r.back && !c.pub) c.pub = { m: c.m, len: t.len, wid: t.wid };
  r.pick(c, 'road', ROADS);
  fields(r, c, CITY);
  each(r, c.m, TURN);
  const to = r.value(c.to ? ROADS.indexOf(c.to.id) : -1),
    tc = r.value(c.to && c.tc ? c.to.cross.indexOf(c.tc) : -1);
  if (r.back) {
    c.to = to < 0 ? null : ROAD[ROADS[to]];
    c.tc = tc < 0 ? null : c.to.cross[tc];
  }
}

/** Every car of the traffic, always in the same order: the slip roads take cars out of E.traffic and put them back at its end.
 *  Which of them the slip roads have, and the order of the others, are kept as well: the chance numbers are drawn in that order */
const pools = new WeakMap(),
  idle = [];
function pool(camp) {
  const list = camp.E.traffic,
    out = camp.ramps.cars;
  let all = pools.get(list);
  if (!all) pools.set(list, (all = []));
  if (all.length !== list.length + out.length) {
    for (const t of list) if (!all.includes(t)) all.push(t);
    for (const c of out) if (!all.includes(c.t)) all.push(c.t);
  }
  return all;
}
function traffics(r, camp) {
  const all = pool(camp),
    list = camp.E.traffic,
    out = camp.ramps.cars,
    n = r.value(list.length),
    m = r.value(out.length);
  if (r.back) {
    list.length = n;
    while (out.length > m) idle.push(out.pop());
    while (out.length < m) out.push(idle.pop() || {});
  }
  for (let i = 0; i < n; i++) {
    const k = r.value(r.back ? 0 : all.indexOf(list[i]));
    if (r.back) list[i] = all[k];
  }
  for (let i = 0; i < m; i++) {
    const c = out[i];
    r.pick(c, 't', all);
    r.pick(c, 'X', RAMPS);
    fields(r, c, RAMP);
  }
  for (let i = 0; i < all.length; i++) if (!isPolice(camp, all[i])) car(r, camp, all[i]);
}

function skill(r, camp) {
  let k = camp.skill;
  if (!r.value(k ? 1 : 0)) {
    if (r.back) camp.skill = null;
    return;
  }
  if (!k) k = camp.skill = { points: 0, mult: 1, names: [], left: 1, n: 0 };
  r.pos(k, 'points');
  r.num(k, 'mult');
  r.num(k, 'left');
  r.num(k, 'n');
  r.num(k, 'near'); // near misses in this chain, for tonight's list
  r.num(k, 'night');
  r.num(k, 'seen'); // which moves it has had
  r.num(k, 'spared'); // knocks forgiven
  const n = r.value(k.names.length);
  for (let i = 0; i < 4; i++) {
    let w = -1;
    if (!r.back && i < n) {
      w = words.indexOf(k.names[i]);
      if (w < 0) w = words.push(k.names[i]) - 1;
    }
    w = r.value(w);
    if (r.back && i < n) k.names[i] = words[w];
  }
  if (r.back) k.names.length = n;
}

/** What counts towards something: it must not count twice */
function counters(r, camp) {
  camp.nightly?.keep(r);
  camp.fanclub?.keep(r);
  camp.dares?.keep(r);
  camp.rise?.keep(r); // skills, crews and the rest
  camp.gig?.keep(r); // the floor of a house night
  camp.flow?.keep(r); // how full flow state is
  camp.taxi?.keep(r); // what a passenger is measuring
  camp.fuel?.keep(r); // what is in the tank
  camp.legend?.keep(r); // the engine being followed
  camp.shadow?.keep(r); // what the run has shown of your habits
  camp.tale?.keep(r); // what the car's book will say of this drive
  const praise = camp.crowd?.praise;
  if (praise) {
    r.num(praise, 'won');
    r.num(praise, 'heat');
    r.num(praise, 'quiet');
    r.pick(praise, 'at', praise.stands);
    if (r.back && praise.at === undefined) praise.at = null;
  }
  if (camp.nights) r.num(camp.nights, 'quiet');
  if (camp.seasons) (r.num(camp.career.state, 'year'), r.num(camp.seasons, 'part')); // snow comes and goes, and the grip with it
  // the row of things done on the beat, or its fans could be won twice
  if (camp.groove) (r.num(camp.groove, 'row'), r.num(camp.groove, 'idle'));
  // kilometres, for the stats and the car book
  const state = camp.career.state;
  r.pos(state.stats, 'km');
  const row = state.book?.[modelOf(state.current)],
    km = r.value(row?.km ?? NaN, LINEAR);
  if (r.back && row && km === km) row.km = km;
}

/** Everything that has to go back with the car. camp: the campaign; rewind: its Rewind, or nothing (a replay keeps no money) */
export function world(r, camp, rewind) {
  place(r, camp);
  const E = camp.E,
    S = E.S;
  fields(r, camp.body, BODY);
  if (r.back) camp.body.hit = null;
  fields(r, camp, CAMP);
  fields(r, S, SCENE);
  r.pick(camp, 'count', COUNT);
  if (camp.harm) keepHarm(r, camp.harm, true); // your own
  if (camp.tray) each(r, camp.tray, ['x', 'y', 'hit', 'add', 'pouring']);
  if (camp.gutter) each(r, camp.gutter, HOOK); // the hold on a gutter of the pass
  if (camp.crest) (each(r, camp.crest, FLIGHT), r.bool(camp.crest, 'air')); // over a crest downtown
  if (camp.puddles) each(r, camp.puddles, ['fill', 'was']); // how full the puddles are
  if (camp.storm) each(r, camp.storm, ['t', 'k', 'eye', 'side', 'along']); // the typhoon: its place and its wind. What it paid stays paid
  if (camp.sway) each(r, camp.sway, SPRINGS); // the body on its springs: looks only
  skill(r, camp);
  if (camp.knocks) r.num(camp.knocks, 'left');
  if (camp.moves) {
    each(r, camp.moves, MOVES);
    each(r, camp.moves.tricks, TRICKS);
    if (r.back) camp.moves.was = null; // no corner has been turned
  }
  for (let i = 0; i < TRAPS.length; i++) r.num(camp.passed, TRAPS[i].id); // which side of each speed trap
  const run = camp.door.run;
  each(r, run, ['t', 'at', 'best', 'rail']);
  r.bool(run, 'full');
  // what the slide watcher remembers: its feats fill the nitro bottle
  const log = camp.log;
  fields(r, log, LOG);
  each(r, log.ago, AGO);
  each(r, log.last, LAST);
  r.num(log.cool, 'hold');
  r.num(log.cool, 'swap');
  fields(r, camp.slideboost, KEPT);
  camp.real?.keep(r); // tyres and brakes of real handling, js/real.js
  if (camp.ghost.run || camp.ghost.on) each(r, camp.ghost, ['far', 'best', 'gapT']);

  traffics(r, camp);
  if (camp.takedown) each(r, camp.takedown, TAKE);

  const rivals = camp.rivals;
  for (let i = 0; i < rivals.length; i++) {
    const q = rivals[i];
    fields(r, q, RIVAL);
    r.pick(q, 'road', ROADS);
    if (q.harm) keepHarm(r, q.harm); // never comes or goes during a race
    if (q.city) fields(r, q.city, STREET);
  }
  camp.hot?.keep(r, fields, BODY); // the police in a race they have joined (js/hotrace.js)
  const cr = camp.cr;
  if (cr) {
    fields(r, cr, RACE);
    cr.keep?.(r); // checkpoints taken and the rivals' ways (js/openrace.js)
    if (r.back) {
      cr.way = null; // worked out again from where he is
      if (!(cr.off > 0.6)) cr.back = null;
    }
  }
  const duo = camp.duo;
  if (duo) {
    fields(r, duo, DUO);
    fields(r, duo.him, HIM);
    keepHarm(r, duo.foe.harm);
    r.num(duo.foe, 'nicked');
    r.pick(duo.him, 'part', PARTS);
    r.pick(duo, 'said', PARTS);
  }

  if (!rewind) return;
  counters(r, camp);
  // which chance numbers have been used
  r.num(rewind, 'cursor');
  // money a skill chain has paid comes back out, or it would be paid twice
  const state = camp.career.state,
    cash = rewind.bankCash,
    fans = rewind.bankFans;
  each(r, rewind, BANK);
  each(r, state.stats, STATS);
  if (r.back) {
    state.cash -= cash - rewind.bankCash;
    state.fans -= fans - rewind.bankFans;
  }
}

// ---------------------------------------------------------------- in the game
const DRAWS = 1 << 15; // chance numbers remembered: more than eight seconds of the busiest road take

export class Rewind {
  constructor(camp) {
    this.camp = camp;
    this.tape = new Tape(SPAN * RATE + 2);
    this.list = r => world(r, this.camp, this);
    this.cast = []; // the rivals on the tape
    // chance: what traffic and rivals draw is noted, and drawn again after a rewind
    this.draws = new Float64Array(DRAWS);
    this.made = 0;
    this.cursor = 0;
    this.real = null;
    this.draw = () => {
      if (this.cursor < this.made) return this.draws[this.cursor++ % DRAWS];
      const v = this.real();
      this.draws[this.made++ % DRAWS] = v;
      this.cursor++;
      return v;
    };
    // sparks and sounds draw their own: they must not move the sequence on
    const aside = (o, k) => {
      const f = o?.[k];
      if (!f) return;
      o[k] = (a, b, c) => {
        if (Math.random !== this.draw) return f.call(o, a, b, c);
        Math.random = this.real;
        try {
          return f.call(o, a, b, c);
        } finally {
          Math.random = this.draw;
        }
      };
    };
    for (const k of ['car', 'sparks', 'dust']) aside(camp.E.fx, k);
    for (const k of ['sfx', 'whoosh', 'horn']) aside(camp.E.P, k);
    this.pose = { dt: 0, speed: 0, brake: 0, t: 0, rain: 0, indicator: 0, steer: 0, lights: true, pitch: 0, roll: 0 };
    this.bankCash = 0;
    this.bankFans = 0;
    this.padOn = false;
    this.padSince = 0;
    this.sig = { mode: '', ev: null, spec: null, night: '', list: null };
    this.el = null;
    this.placed = 0;
    this.clock = 0; // seconds of driving, only ever compared with itself
    this.reset();
  }
  /** A new run of an event */
  reset() {
    this.used = 0;
    this.spoiled = false; // this run has been rewound: no ghost, no record, no dawn time
    this.clear();
  }
  /** Forget what has happened: none of it can be gone back to */
  clear() {
    this.tape.clear();
    this.on = false;
    this.held = false;
    this.acc = 1 / RATE; // the next step is kept
    this.button = 0;
    this.ui();
  }
  enter() {
    this.real = Math.random;
    Math.random = this.draw;
  }
  leave() {
    Math.random = this.real;
  }
  bank(cash, fans) {
    this.bankCash += cash;
    this.bankFans += fans;
  }
  crashed(v) {
    if (v > 3.5) this.button = SHOWN;
  }
  pad(p) {
    if (!p?.buttons[2]?.pressed) {
      this.padSince = 0;
      this.padOn = false;
      return;
    }
    this.padSince ||= performance.now();
    this.padOn = performance.now() - this.padSince >= HOLD;
  }
  /** Why not now: null when it may be used, words to say, or '' to say nothing */
  why() {
    const c = this.camp,
      { E, ev, police } = c;
    if (c.jump.on || c.school.on) return 'Not in a borrowed car';
    if (!c.hot && (police.state === 'warn' || police.state === 'chase')) return 'Not during a police chase';
    if (c.mode === 'roam') {
      if (c.ramps.on) return 'Not on a slip road';
      if (ROAD[c.road]?.far) return 'Not on this road yet'; // a road of the big map: its traffic is not on the tape
      if (c.battle.on || c.battle.shut) return 'Not in a battle';
      if (c.rise?.parts.crew.out) return 'Not while one of your crew is out';
      return E.lesson?.() || c.meet.on || c.finds.busy || c.door.busy ? '' : null;
    }
    if (c.mode !== 'run') return '';
    if (ev.grand) return 'No rewind in this event'; // its splits and places are not on the tape
    if (ROAD[c.road]?.far) return 'Not on this road yet'; // nor in an event out there
    return rewindFits(ev) && !c.job ? null : 'No rewind in this event';
  }
  get uses() {
    return this.camp.mode === 'run' ? Math.max(0, (this.camp.house?.rewinds ?? USES) - this.used) : Infinity;
  }
  /** Whether what is on the tape is still the same drive. Notes the new one */
  same() {
    const c = this.camp,
      s = this.sig,
      list = c.rivals;
    let same =
      s.mode === c.mode &&
      s.ev === c.ev &&
      s.spec === c.body.spec &&
      s.night === c.nights.on &&
      s.list === c.career.state.nightly?.list &&
      list.length === this.cast.length;
    for (let i = 0; same && i < list.length; i++) same = list[i] === this.cast[i];
    if (same) return true;
    s.mode = c.mode;
    s.ev = c.ev;
    s.spec = c.body.spec;
    s.night = c.nights.on;
    s.list = c.career.state.nightly?.list; // a new day's list
    this.cast.length = list.length;
    for (let i = 0; i < list.length; i++) this.cast[i] = list[i];
    return false;
  }
  /** At the end of a step of the game: keep it, ten a second */
  record(dt) {
    if (this.why() !== null) {
      if (this.tape.n) this.clear();
      return this.ui();
    }
    if (!this.same()) {
      this.tape.clear();
      this.acc = 1 / RATE;
    }
    this.clock += dt;
    this.acc += dt;
    if (this.acc > 1 / RATE - 1e-6) {
      this.acc = this.acc < 2 / RATE ? this.acc - 1 / RATE : 0;
      this.tape.keep(this.clock, this.list);
    }
    if (this.button > 0) this.button -= dt;
    this.ui();
  }
  /** Before a step of the game. True: Rewind has this one, nothing else happens */
  step(dt) {
    const c = this.camp;
    if (this.on) c.read(); // the gamepad may let go
    const want = !!(c.E.held.rew || this.padOn);
    if (!this.on) {
      const press = want && !this.held;
      this.held = want;
      if (!press || !(dt > 0)) return false;
      return this.begin();
    }
    this.held = want;
    if (!want || !(dt > 0)) {
      this.release();
      return true;
    }
    this.head = Math.max(this.oldest, this.head - dt * SPEED);
    this.tape.show(this.head, this.list);
    this.draw3d(dt);
    this.ui();
    return true;
  }
  begin() {
    const why = this.why() ?? (this.uses > 0 ? null : 'No rewinds left');
    if (why !== null) {
      if (why) {
        this.camp.E.P.sfx?.('deny');
        this.camp.E.pop(why, 'warn');
      }
      return false;
    }
    if (!this.tape.n || !this.same()) return false;
    const c = this.camp;
    if (!c.hot && c.police.units.some(u => u.busy)) c.police.clear(); // a patrol about is not on the tape
    // this very moment too, so that it starts from what is on screen
    if (this.clock > this.tape.time(this.tape.n - 1)) this.tape.keep(this.clock, this.list);
    this.head = this.clock;
    let k = 0;
    while (this.tape.time(k) < this.clock - SPAN - 0.05) k++;
    this.oldest = this.tape.time(k);
    this.on = true;
    c.E.fx.reset();
    return true;
  }
  /** Drive on from where the picture is */
  release() {
    const c = this.camp,
      tape = this.tape;
    let k = tape.n - 1;
    if (this.clock - this.head >= LEAST) while (k > 0 && tape.time(k) > this.head + 1e-9) k--;
    const back = this.clock - tape.time(k);
    tape.put(k, this.list);
    tape.n = k + 1;
    this.clock = tape.time(k);
    this.acc = 0;
    this.on = false;
    this.button = 0;
    c.near = null;
    c.sync(0);
    c.E.fx.reset();
    c.E.rig.snap = true;
    this.draw3d(0);
    if (this.padSince) c.body.clutchHeld = 0; // X is the clutch too
    if (back >= LEAST && c.mode === 'run') {
      this.used++;
      if (!this.spoiled) c.E.pop('Rewound: no ghost, record or dawn time', 'skill');
      this.spoiled = true;
      if (c.ghost.rec) c.ghost.rec.full = true; // a recording with a piece cut out is not kept
    }
    this.ui();
  }
  /** Put the other cars where the tape says */
  draw3d(dt) {
    const c = this.camp,
      E = c.E,
      S = E.S,
      p = this.pose;
    c.sync(0);
    p.dt = dt;
    p.t = S.t;
    p.rain = S.rain;
    for (const t of E.traffic) {
      if (!t.on) continue;
      if (S.di === PASS) passPose(c, t, dt);
      else if (town(S.di) !== DOWN) c.poseCar(t, dt);
      else if (t.cs) {
        const k = t.cs,
          g = t.o.group,
          side = k.arc ? k.vo : t.vl * t.dir;
        stand(g, k.x, k.z, k.h + t.yaw + Math.atan2(side, Math.max(6, Math.abs(t.v))));
        p.speed = -Math.abs(t.v);
        p.brake = t.brake;
        p.indicator = 0;
        t.o.update(p);
      }
    }
    for (const q of c.ramps.cars) {
      const at = c.ramps.where(q);
      if (at) c.ramps.pose(q, at, dt);
    }
    c.cr?.draw?.();
    c.hot?.draw();
    if (c.duo) c.duo.draw(dt, S, E.fx);
    else
      for (const r of c.rivals) {
        const g = r.o.group;
        let path = null,
          s = 0,
          psi = r.psi;
        if (c.cr) stand(g, r.city.x, r.city.z, psi);
        else if (S.di === PASS) {
          path = passPath;
          s = r.s;
          psi += (r.dir < 0 ? Math.PI : 0) + r.slide;
        } else if (S.di < DOWN) {
          path = c.paths[S.di];
          s = c.local(r.g);
        }
        g.visible = c.cr ? S.di === DOWN : !!path && s > 1 && s < path.len - 1;
        if (!g.visible) continue;
        const q = path?.at(s);
        if (q) g.position.set(q.x + Math.cos(q.a) * r.lat, q.y, q.z + Math.sin(q.a) * r.lat);
        g.rotation.set(0, -(q ? q.a : 0) - psi, 0);
        if (S.di === PASS && path) lean(g, path, s, r.lat, psi);
        g.updateMatrixWorld(true);
        p.speed = -Math.abs(r.v);
        p.brake = r.brake;
        p.steer = r.steer || 0;
        p.indicator = 0;
        r.o.update(p);
      }
    c.taxi?.pose(); // the black car and the line
    c.legend?.pose();
    c.ghost.step(0);
  }

  // ------------------------------------------------------------ the button, which is also the sign that it is running
  ui() {
    if (typeof document === 'undefined') return;
    const c = this.camp,
      stage = c.E.stage;
    if (!stage) return;
    const show = this.on || (this.button > 0 && c.mode !== 'show' && this.uses > 0 && this.tape.n > 2 && !c.E.busy?.());
    if (!show) {
      if (this.el && !this.el.hidden) {
        this.el.hidden = true;
        this.el.classList.remove('on');
        c.E.held.rew = false;
        this.placed = 0;
      }
      return;
    }
    const el = (this.el ||= this.build(stage));
    el.hidden = false;
    if (!(this.placed++ % 20)) this.settle(stage, el);
    el.classList.toggle('on', this.on);
    const left = this.uses,
      n = left === Infinity ? '' : String(left - (this.on ? 1 : 0));
    if (this.count.textContent !== n) this.count.textContent = n;
    if (this.on) this.bar.style.transform = `scaleX(${clamp((this.head - this.oldest) / SPAN, 0, 1).toFixed(3)})`;
  }
  /** Beside the minimap, on whichever side has the room, clear of the money above and the nitro bar below */
  settle(stage, el) {
    const map = stage.querySelector('.hud-map')?.getBoundingClientRect();
    if (!map?.width) return;
    const s = stage.getBoundingClientRect(),
      w = el.offsetWidth,
      right = map.right - s.left + 10,
      left = right + w < s.width - 8 ? right : map.left - s.left - w - 10,
      y = map.top - s.top,
      // a map at the top has the money above it: level with its middle. One lower down: its upper half
      top = y + (y < s.height / 3 ? (map.height - el.offsetHeight) / 2 : map.height / 2 - el.offsetHeight);
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    el.style.bottom = 'auto';
  }
  build(stage) {
    const make = (tag, attrs, ...kids) => {
      const e = Object.assign(document.createElement(tag), attrs);
      e.append(...kids);
      return e;
    };
    this.count = make('b', {});
    this.bar = make('i', {});
    const el = make(
        'button',
        { type: 'button', id: 'rewind', hidden: true },
        make('span', { textContent: '◀◀ Rewind' }),
        this.count,
        make('small', { lang: 'ja', textContent: '巻き戻し' }),
        (this.cap = make('kbd', { textContent: 'Hold ' + nameOf('rew') })),
        this.bar,
      ),
      held = this.camp.E.held,
      up = () => (held.rew = false);
    el.setAttribute('aria-label', 'Rewind, hold');
    addEventListener('keys-changed', () => (this.cap.textContent = 'Hold ' + nameOf('rew')));
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      held.rew = true;
      try {
        el.setPointerCapture(e.pointerId); // a finger that slides off still holds it
      } catch {}
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    stage.append(el);
    return el;
  }
}
