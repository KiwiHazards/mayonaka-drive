// Hiring Gen for a night: what he notes while you drive, the test drive he builds from it, the setup and parts he picks.
// Plain data and maths, no DOM. The same night gives the same sheet every time.
import { Body, accel, profile } from './drive.js';
import * as sheet from './setup.js';
import { PARTS, PART_IDS, X_LEVEL, CLASSES, CAR_STATS, specOf, ratingOf } from './career.js';

export const NIGHT = 1200; // seconds behind the wheel
export const AIMS = ['Quick', 'Slide', 'Easy'];
const G = 9.81,
  DT = 1 / 60,
  DEG = 180 / Math.PI,
  MOVING = 1.5, // m/s: the clock stops when the car does
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// ---------------------------------------------------------------- the notebook: one flat array of numbers per car
const names = [];
const field = (name, n = 1) => {
  const at = names.length;
  for (let i = 0; i < n; i++) names.push(n > 1 ? name + i : name);
  return at;
};
const T = field('t'),
  WET = field('wet'),
  KEYS = field('keys'),
  TOP = field('top'),
  HITS = field('hits'),
  SPINS = field('spins'),
  SPD = field('speed', 18), // seconds in bands of 20 km/h
  GEAR = field('gear', 6),
  LIM = field('limiter', 6),
  SHIFTS = field('shifts'),
  NOS = field('nitro'),
  LN = field('launches'),
  LSPIN = field('launchSpin'),
  L60 = field('launch60'),
  L60N = field('launch60n');
// corners, three times over: slow, medium, fast
export const KIND_C = ['slow', 'medium', 'fast'];
const CN = 0,
  CENTRY = 1,
  CMIN = 2,
  CEXIT = 3,
  CCURV = 4, // 1000 / radius
  CTURN = 5, // radians
  CPUSH = 6,
  CTAIL = 7,
  CLIFT = 8,
  CBRAKE = 9,
  CHIT = 10,
  CTIME = 11,
  CWIDTH = 12;
const CORNER = field('corner', CWIDTH * 3),
  SN = field('slides'),
  SSEC = field('slideSec'),
  SANG = field('slideAngle'),
  SBEST = field('slideBest'),
  SWOB = field('slideWobble'),
  SLOCK = field('lockOuts'),
  SENTRY = field('slideEntry'),
  HOW = field('how', 6),
  BN = field('brakes'),
  BSEC = field('brakeSec'),
  BFROM = field('brakeFrom'),
  BTO = field('brakeTo'),
  BWIDE = field('brakeWide'),
  KIND = field('kind', 7),
  EVN = field('events'),
  EVGOOD = field('eventsGood'),
  PUSHSEC = field('pushSec');
export const SIZE = names.length;
export const AT = Object.fromEntries(names.map((n, i) => [n, i]));
const HOWS = ['clutch', 'hand', 'flick', 'brake', 'lift', 'power'];
const KINDS = ['race', 'time', 'drift', 'tofu', 'duel', 'roam', 'downtown'];

/** A save's record of the hire, cleaned: junk in, something whole or null out. Never throws, never touches anything else. */
export function cleanGen(raw) {
  const d = obj(raw);
  if (typeof d.left !== 'number' || !Number.isFinite(d.left)) return null;
  const cars = {};
  let n = 0;
  for (const [id, a] of Object.entries(obj(d.cars))) {
    if (n >= 5 || !Object.hasOwn(CAR_STATS, id) || !Array.isArray(a) || a.length !== SIZE) continue;
    const all = Array.from(a); // holes become undefined, and are turned away with the rest
    if (!all.every(v => typeof v === 'number' && Number.isFinite(v))) continue;
    cars[id] = all.map(v => Math.round(clamp(v, 0, 99999) * 10) / 10);
    n++;
  }
  const fit = {};
  let f = 0;
  for (const [id, x] of Object.entries(obj(d.fit))) {
    const o = obj(x);
    if (f >= 7 || !Object.hasOwn(CAR_STATS, id) || !AIMS.includes(o.aim)) continue;
    // the values are held to each car's limits when they are used (career.applySheet)
    fit[id] = { aim: o.aim, from: keep(o.from), to: keep(o.to) };
    f++;
  }
  const out = { left: Math.round(clamp(d.left, 0, NIGHT) * 10) / 10, cars };
  if (f) out.fit = fit;
  return out;
}
/** Only numbers under names the setup sheet knows */
const keep = o =>
  Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => sheet.SLIDER[k] && typeof v === 'number' && Number.isFinite(v)));

// ---------------------------------------------------------------- riding along
const LINE_GAP = 120,
  LINE_FOR = 7;
/** Notes one physics step at a time. One per campaign; holds the floats that the save keeps rounded. */
export class Ride {
  constructor() {
    this.gen = null;
    this.live = {};
    this.since = LINE_GAP - 45; // seconds of driving since he last spoke
    this.say = null;
    this.sayT = 0;
    this.fresh();
  }
  fresh() {
    this.c = null; // the corner being taken
    this.brake = null;
    this.launch = null;
    this.slide = { on: false, side: 0, calm: 9, mean: 0 };
    this.ago = { clutch: 9, hand: 9, brake: 9, lift: 9, flick: 9 };
    this.way = { side: 0, ago: 9, gas: 0, hand: 0, pull: 0, lock: false, gear: 1 };
    this.spun = false;
    this.hit = 0;
    this.peak = 0;
    this.peakT = 0;
    this.mode = null;
    this.flush = 0;
    this.heard = { lock: 0, hit: 0, push: 0, tail: 0, spin: 0, limit: 0 };
    this.seen = { lock: 0, hit: 0, push: 0, tail: 0, spin: 0, limit: 0 };
  }
  notes(gen, id) {
    let a = this.live[id];
    if (!a) {
      const stored = gen.cars[id];
      if (!stored && Object.keys(gen.cars).length >= 5) return null;
      a = this.live[id] = new Float64Array(SIZE);
      if (stored) a.set(stored);
      else gen.cars[id] = new Array(SIZE).fill(0);
    }
    return a;
  }
  /** Write the floats back into the save, one decimal, in place */
  write() {
    const gen = this.gen;
    if (!gen) return;
    for (const id in this.live) {
      const a = this.live[id],
        out = gen.cars[id];
      if (out) for (let i = 0; i < SIZE; i++) out[i] = Math.round(a[i] * 10) / 10;
    }
    gen.left = Math.round(this.left * 10) / 10;
  }
  /** camp: the campaign (mode, body, ev, career). env: what the physics got this step. */
  step(dt, camp, input, env, S) {
    const gen = camp.career.state.gen;
    if (this.sayT > 0) this.sayT -= dt;
    if (!gen) return (this.gen = null);
    if (gen !== this.gen) {
      // a new hire, or another save taken over
      this.gen = gen;
      this.left = gen.left;
      this.live = {};
      this.since = LINE_GAP - 45;
      this.sayT = 0;
      this.fresh();
    }
    const mode = camp.mode,
      was = this.mode;
    this.mode = mode;
    if (this.left <= 0) return;
    const id = camp.career.state.current;
    if (mode === 'done' && was === 'run') {
      const a = this.notes(gen, id);
      if (a) {
        a[EVN]++;
        if (camp.count != null && !/[456]th/.test(camp.count)) a[EVGOOD]++;
        this.write();
      }
    }
    const b = camp.body,
      v = b.speed;
    if ((mode !== 'roam' && mode !== 'run') || S.fade > 0 || v < MOVING || !(dt > 0)) return;
    const a = this.notes(gen, id);
    if (!a) return;
    this.left = Math.max(0, this.left - dt);
    this.since += dt;
    this.note(a, dt, b, input, env);
    a[KIND + (mode === 'run' ? Math.max(0, KINDS.indexOf(camp.ev.type)) : S.di > 2 ? 6 : 5)] += dt;
    if ((this.flush += dt) >= 1 || this.left <= 0) {
      this.flush = 0;
      this.write();
    }
    if (this.left <= 0) {
      this.say = 'Gen has got what he needs. See him at the garage.';
      this.sayT = LINE_FOR + 2;
    } else this.speak(a, camp, b);
  }
  /** At most one short line every two minutes, only about something that has happened several times since the last one */
  speak(a, camp, b) {
    if (this.since < LINE_GAP || Math.abs(b.beta) > 0.12 || camp.battle?.on) return;
    const now = this.seen,
      old = this.heard,
      news = [
        ['lock', 3, 'you keep running out of lock.'],
        ['spin', 2, 'that is a few spins now. Ease in.'],
        ['hit', 3, 'go easy on the walls.'],
        ['push', 4, 'the front keeps pushing wide.'],
        ['tail', 5, 'the tail keeps stepping out.'],
        ['limit', 3, 'you are sitting on the limiter.'],
      ].find(([k, n]) => now[k] - old[k] >= n);
    if (!news) return;
    Object.assign(old, now);
    this.since = 0;
    this.say = 'Gen: ' + news[2];
    this.sayT = LINE_FOR;
  }
  note(a, dt, b, input, env) {
    const v = b.speed,
      kmh = v * 3.6,
      beta = Math.abs(b.beta),
      ago = this.ago,
      w = this.way,
      seen = this.seen;
    a[T] += dt;
    if (env.wet > 0.4) a[WET] += dt;
    if (!input.pad) a[KEYS] += dt;
    if (kmh > a[TOP]) a[TOP] = kmh;
    a[SPD + Math.min(17, (kmh / 20) | 0)] += dt;
    const g = Math.min(6, b.gear) - 1;
    a[GEAR + g] += dt;
    if (input.gas > 0.5 && b.u / b.spec.gears[b.gear - 1] > 0.985) {
      a[LIM + g] += dt;
      if (b.gear === b.spec.gears.length) seen.limit += dt / 1.5;
    }
    if (b.gear !== w.gear) {
      a[SHIFTS]++;
      w.gear = b.gear;
    }
    if (b.burning) a[NOS] += dt;
    this.hit -= dt;
    if (b.hit && b.hit.v > 1.5 && this.hit <= 0) {
      a[HITS]++;
      seen.hit++;
      this.hit = 0.6;
      if (this.c) this.c.hit = true;
    }
    // how a slide would have been started
    for (const k in ago) ago[k] += dt;
    if (input.clutch) ago.clutch = 0;
    if (input.hand) ago.hand = 0;
    if (input.brake > 0.3) ago.brake = 0;
    if (w.gas > 0.5 && input.gas < 0.2) ago.lift = 0;
    w.ago += dt;
    const side = Math.abs(input.steer) > 0.35 ? Math.sign(input.steer) : 0;
    if (side) {
      if (w.side && side !== w.side && w.ago < 0.45) ago.flick = 0;
      w.side = side;
      w.ago = 0;
    }
    w.pull = input.hand ? w.pull + dt : 0;
    w.gas = input.gas;

    this.noteSlide(a, dt, b);
    if (!this.spun && v > 6 && (beta > 1.2 || b.u < -2)) {
      if (!b.rev && !(ago.hand < 2 && w.pull > 0.6)) {
        a[SPINS]++;
        seen.spin++;
      }
      this.spun = true;
    } else if (this.spun && beta < 0.3 && b.u > 3) this.spun = false;

    // launches: from a standstill with the throttle down
    if (!this.launch && v < 3 && input.gas > 0.6 && !b.rev && this.peak < 4) this.launch = { t: 0 };
    const l = this.launch;
    if (l) {
      l.t += dt;
      if (l.t < 5 && b.slip > 0.35) a[LSPIN] += dt;
      if (!l.in && l.t > 0.5 && v > 6) {
        l.in = true;
        a[LN]++;
      }
      if (v >= 16.67) {
        if (l.in) {
          a[L60] += l.t;
          a[L60N]++;
        }
        this.launch = null;
      } else if (input.gas < 0.3 || l.t > 12) this.launch = null;
    }
    // the fastest of the last moment or two: what a corner or a stop started from
    this.peakT += dt;
    if (v >= this.peak || this.peakT > 2) {
      this.peak = v;
      this.peakT = 0;
    }

    // braking
    if (input.brake > 0.4 && !b.rev && b.u > 3) {
      this.brake ||= { from: kmh, t: 0 };
      this.brake.t += dt;
      this.brake.to = kmh;
      if (Math.abs(b.steer) > 0.45 && v > 12 && b.braking > 0.3) a[BWIDE] += dt;
    } else if (this.brake) {
      const x = this.brake;
      if (x.t > 0.25 && x.from - x.to > 8) {
        a[BN]++;
        a[BSEC] += x.t;
        a[BFROM] += x.from;
        a[BTO] += x.to;
      }
      this.brake = null;
    }
    this.noteCorner(a, dt, b, input, env);
  }
  noteSlide(a, dt, b) {
    const s = this.slide,
      beta = Math.abs(b.beta),
      now = b.speed > 8 && b.u > 0 && beta > (s.on ? 0.14 : 0.175) && beta < 1.2;
    if (now) {
      const side = Math.sign(b.beta),
        deg = beta * DEG;
      if (!s.on || side !== s.side) {
        a[SN]++;
        const how = HOWS.findIndex(k => this.ago[k] < (k === 'brake' || k === 'lift' ? 0.6 : 0.9));
        a[HOW + (how < 0 ? 5 : how)]++;
        a[SENTRY] += b.speed * 3.6;
        s.side = side;
        s.mean = deg;
      }
      a[SSEC] += dt;
      a[SANG] += deg * dt;
      if (beta < 0.95 && deg > a[SBEST]) a[SBEST] = deg;
      s.mean += (deg - s.mean) * Math.min(1, dt * 2);
      a[SWOB] += Math.abs(deg - s.mean) * dt;
      if (b.lockOut && !this.way.lock && beta < 0.95) {
        a[SLOCK]++;
        this.seen.lock++;
      }
    }
    this.way.lock = now && b.lockOut;
    s.on = now;
  }
  noteCorner(a, dt, b, input, env) {
    const v = b.speed,
      load = Math.abs(b.r * b.u),
      bend = Math.abs(env.curve(b.s)),
      turning = v > 7 && (load > 3.2 || bend > 1 / 260);
    let c = this.c;
    if (!c) {
      if (!turning) return;
      c = this.c = {
        entry: Math.max(v, this.peak) * 3.6,
        min: v,
        turn: 0,
        len: 0,
        t: 0,
        quiet: 0,
        push: 0,
        tail: 0,
        brake: 0,
        lift: false,
        hit: false,
      };
    }
    // a swing the other way is the next corner
    const flipped = load > 3 && Math.abs(c.turn) > 0.3 && Math.sign(b.r) !== Math.sign(c.turn);
    c.t += dt;
    c.turn += b.r * dt;
    c.len += v * dt;
    if (v < c.min) {
      c.min = v;
      c.lift = input.gas < 0.2;
    }
    if (Math.abs(b.slipF) - Math.abs(b.slipR) > 0.102 && !input.hand) {
      c.push += dt;
      a[PUSHSEC] += dt;
    }
    if (Math.abs(b.beta) > 0.13) c.tail += dt;
    if (input.brake > 0.3 && Math.abs(b.steer) > 0.25) c.brake += dt;
    c.quiet = turning || (load > 2 && v > 7) ? 0 : c.quiet + dt;
    if (c.quiet < 0.35 && v > 4 && !flipped) return;
    this.c = null;
    const turn = Math.abs(c.turn),
      time = c.t - c.quiet;
    if (time < 0.7 || turn < 0.25 || turn > 12) return;
    const min = c.min * 3.6,
      at = CORNER + CWIDTH * (min < 80 ? 0 : min < 140 ? 1 : 2);
    a[at + CN]++;
    a[at + CENTRY] += c.entry;
    a[at + CMIN] += min;
    a[at + CEXIT] += v * 3.6;
    a[at + CCURV] += (1000 * turn) / Math.max(10, c.len);
    a[at + CTURN] += turn;
    if (c.push > 0.3) (a[at + CPUSH]++, this.seen.push++);
    if (c.tail > 0.25) (a[at + CTAIL]++, this.seen.tail++);
    if (c.lift) a[at + CLIFT]++;
    if (c.brake > 0.2) a[at + CBRAKE]++;
    if (c.hit) a[at + CHIT]++;
    a[at + CTIME] += time;
  }
  /** For the road: minutes left and a line, or null when there is nothing of his to show */
  hud(camp) {
    if (!this.gen) return null;
    // no talk over a countdown, a battle or a slide
    const quiet = camp && (camp.mode === 'grid' || camp.battle?.on || Math.abs(camp.body.beta) > 0.12),
      line = this.sayT > 0 && !quiet ? this.say : null;
    if (this.left <= 0) return line ? { min: 0, line } : null;
    return { min: Math.ceil(this.left / 60), line };
  }
}

// ---------------------------------------------------------------- what the night says about the driver
/** The numbers of one car's night, named. null when he has seen too little of it */
export function read(night) {
  if (!night || night[T] < 90) return null;
  const a = night,
    corners = KIND_C.map((name, i) => {
      const at = CORNER + CWIDTH * i,
        n = a[at + CN];
      if (n < 1) return null;
      const each = k => a[at + k] / n,
        curv = each(CCURV) / 1000;
      return {
        name,
        n,
        radius: clamp(1 / Math.max(curv, 1e-4), 14, 450),
        turn: clamp(each(CTURN), 0.3, 3.2),
        entry: each(CENTRY),
        min: each(CMIN),
        exit: each(CEXIT),
        push: a[at + CPUSH],
        tail: a[at + CTAIL],
        brake: a[at + CBRAKE],
        hits: a[at + CHIT],
        time: a[at + CTIME],
      };
    });
  const t = a[T],
    slides = a[SN],
    bn = a[BN],
    ncorner = corners.reduce((s, c) => s + (c?.n || 0), 0),
    how = HOWS.map((k, i) => [k, a[HOW + i]]).sort((x, y) => y[1] - x[1])[0][0];
  return {
    t,
    wet: a[WET] / t,
    keys: a[KEYS] > t / 2,
    top: a[TOP],
    hits: a[HITS],
    spins: a[SPINS],
    speeds: Array.from({ length: 18 }, (_, i) => a[SPD + i]),
    gears: Array.from({ length: 6 }, (_, i) => a[GEAR + i]),
    limiter: a.slice(LIM, LIM + 6).reduce((s, x) => s + x, 0),
    nitro: a[NOS],
    launches: a[LN],
    launchSpin: a[LSPIN],
    to60: a[L60N] ? a[L60] / a[L60N] : 0,
    corners,
    ncorner,
    push: corners.reduce((s, c) => s + (c?.push || 0), 0),
    tail: corners.reduce((s, c) => s + (c?.tail || 0), 0),
    trail: corners.reduce((s, c) => s + (c?.brake || 0), 0),
    slides,
    slideSec: a[SSEC],
    angle: a[SSEC] ? a[SANG] / a[SSEC] : 0,
    best: a[SBEST],
    wobble: a[SSEC] ? a[SWOB] / a[SSEC] : 0,
    lockOuts: a[SLOCK],
    slideEntry: slides ? a[SENTRY] / slides : 0,
    how,
    howN: a[HOW + HOWS.indexOf(how)],
    brakes: bn,
    brakeSec: bn ? a[BSEC] / bn : 0,
    brakeFrom: bn ? a[BFROM] / bn : 0,
    brakeTo: bn ? a[BTO] / bn : 0,
    brakeWide: a[BWIDE],
    kinds: Object.fromEntries(KINDS.map((k, i) => [k, a[KIND + i]])),
    events: a[EVN],
    good: a[EVGOOD],
  };
}

const HOW_SAY = {
  clutch: 'a clutch kick',
  hand: 'the handbrake',
  brake: 'the brakes',
  lift: 'lifting off',
  flick: 'a flick',
  power: 'power',
};
const pc = x => Math.round(x * 100);
/** The aim he would pick for this driver */
export function suggest(r) {
  if (r.slideSec / r.t > 0.08 && r.slides >= 4 && r.angle >= 16) return 'Slide';
  return (r.hits + 2 * r.spins) / (r.t / 60) > 1.2 ? 'Easy' : 'Quick';
}
/** A few plain sentences about the driver, each true to the numbers and showing one */
export function picture(r) {
  const out = [];
  // the narrowest run of speed bands that holds half the night
  const total = r.speeds.reduce((s, x) => s + x, 0);
  let band = [0, 17];
  for (let i = 0; i < 18; i++)
    for (let j = i, sum = 0; j < 18; j++) {
      sum += r.speeds[j];
      if (sum < total / 2) continue;
      if (j - i < band[1] - band[0]) band = [i, j];
      break;
    }
  out.push(`Half your night or more was between ${band[0] * 20} and ${band[1] * 20 + 20} km/h.`);
  const main = r.corners.filter(Boolean).sort((x, y) => y.n - x.n)[0];
  if (main)
    out.push(
      `You took ${r.ncorner} corners, ${main.n === r.ncorner ? 'all' : main.n + ' of them'} ${main.name} ones, down to about ${Math.round(main.min)} km/h.`,
    );
  if (r.slides >= 4)
    out.push(`You slid ${r.slides} times at about ${Math.round(r.angle)} degrees, ${r.howN} of them started with ${HOW_SAY[r.how]}.`);
  else out.push(r.slides ? `You hardly slid: ${r.slides} ${r.slides === 1 ? 'time' : 'times'} all night.` : 'You did not slide once.');
  if (r.trail > r.ncorner * 0.25) out.push(`You were still braking as you turned in on ${r.trail} of ${r.ncorner} corners.`);
  else if (r.brakes >= 3) out.push(`You braked ${r.brakes} times, ${r.brakeSec.toFixed(1)} s at a time.`);
  if (r.spins) out.push(`You spun ${r.spins === 1 ? 'once' : r.spins + ' times'}.`);
  if (r.hits >= 3) out.push(`You touched something ${r.hits} times.`);
  if (r.wet > 0.2) out.push(`${pc(r.wet)}% of it was in the wet.`);
  out.push(r.keys ? 'You drove on keys.' : 'You drove on a pad.');
  return out;
}

// ---------------------------------------------------------------- the test drive, made from the night
const rng = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** What he will drive: corners, a launch, a fast stretch, a stop and a slide, each weighted by how much of the night it was.
 *  vary: a second set with other bends and speeds, used to make sure a pick is not fitted to the first. */
export function plan(r, aim, vary = 0) {
  const bend = vary ? 0.78 : 1,
    fast = vary ? 1.07 : 1,
    clumsy = clamp((r.hits + 2 * r.spins) / (r.t / 60), 0, 3),
    pieces = [];
  const cornerTime = r.corners.reduce((s, c) => s + (c?.time || 0), 0);
  r.corners.forEach((c, i) => {
    if (!c || c.n < 2) return;
    pieces.push({
      type: 'corner',
      id: c.name,
      radius: c.radius * bend,
      turn: vary ? Math.min(3, c.turn * 1.25) : c.turn,
      entry: (Math.max(c.entry, c.min + 3) / 3.6) * (vary ? 0.96 : 1) * fast,
      min: (c.min / 3.6) * Math.sqrt(bend) * fast,
      trail: c.brake / c.n,
      n: c.n,
      w: c.time,
    });
  });
  if (!pieces.length) return null;
  const straight = Math.max(r.t * 0.15, r.t - cornerTime - r.slideSec);
  pieces.push({ type: 'fast', id: 'straight', from: clamp((r.top / 3.6) * 0.75 * fast, 18, 70), nitro: r.nitro / r.t, w: straight * 0.6 });
  pieces.push({ type: 'launch', id: 'launch', to: vary ? 33 : 27.8, w: clamp(r.launches * 6, r.t * 0.04, r.t * 0.15) });
  pieces.push({
    type: 'stop',
    id: 'stop',
    from: clamp((r.brakeFrom / 3.6) * fast || 27.8, 18, 75),
    w: clamp(r.brakes * r.brakeSec, r.t * 0.03, r.t * 0.15),
  });
  const sum = pieces.reduce((s, p) => s + p.w, 0);
  for (const p of pieces) p.w /= sum;
  // bends that swing one way then the other at speed, from off line: whether the car can be placed or weaves about
  const wander = { type: 'wander', id: 'wander', v: clamp((r.top / 3.6) * 0.72 * fast, 18, 62), radius: 230 * bend };
  const share = r.slideSec / r.t;
  const slide =
    aim === 'Slide' || (share > 0.04 && r.angle >= 16)
      ? {
          type: 'slide',
          id: 'slide',
          speed: clamp((r.slideEntry || 70) / 3.6, 14, 34) * (vary ? 1.1 : 1),
          angle: clamp(r.angle || 30, 20, 48) / DEG,
          how: r.howN ? r.how : 'hand',
          share,
        }
      : null;
  // how near the limit they take their bends, by what they were doing at the slowest point
  const near = r.corners.reduce((s, c) => s + (c ? (c.n * (c.min / 3.6) ** 2) / c.radius / (G * 1.1) : 0), 0) / Math.max(1, r.ncorner);
  return {
    pieces,
    pace: clamp(0.3 + Math.sqrt(near) * 0.7, 0.72, 1.08),
    wander,
    slide,
    keys: r.keys,
    wet: r.wet,
    lag: Math.round((0.07 + clumsy * 0.03) * 60),
    noise: 0.04 + clumsy * 0.04,
    seed: vary ? 911 : 17,
  };
}

/** One run of one piece. rough: late and shaky hands, for counting what goes wrong */
function drive(spec, p, P, rough, seed) {
  const b = new Body(spec),
    rand = rng(P.seed + seed),
    lag = P.lag + (rough ? 6 : 0),
    noise = P.noise * (rough ? 2.5 : 1),
    ring = new Float64Array(lag + 1),
    env = { curve: () => 0, half: 1e6, wet: P.wet > 0.5 ? 1 : 0, draft: 0, manual: false },
    inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, clutch: 0, pad: !P.keys },
    out = { t: 0, wide: 0, wides: 0, hit: 0, spin: 0, lock: 0, peak: 0, angle: 0, err: 0, held: 0, wob: 0, room: 0, wander: 0 };
  let shake = 0,
    acc = 0,
    key = 0,
    n = 0,
    wasWide = false,
    spun = false;
  // the hands: late, not quite steady, and either on or off on keys
  const steer = want => {
    shake += (rand() * 2 - 1 - shake) * 0.08;
    ring[n % (lag + 1)] = clamp(want + shake * noise * 4, -1, 1);
    const late = ring[(n + 1) % (lag + 1)];
    if (!P.keys) return late;
    if (n % 4 === 0) {
      acc += late;
      key = acc > 0.5 ? 1 : acc < -0.5 ? -1 : 0;
      acc = clamp(acc - key, -1, 1);
    }
    return key;
  };
  const watch = () => {
    const beta = Math.abs(b.beta);
    if (beta > out.peak) out.peak = beta;
    if (!spun && (beta > 1.25 || b.u < -1)) {
      out.spin++;
      spun = true;
    } else if (beta < 0.3 && b.u > 3) spun = false;
  };
  const wet = P.wet > 0 && P.wet <= 0.5 ? P.wet : null;
  if (wet !== null) env.wet = wet;

  if (p.type === 'launch') {
    b.place(0, 0, 0);
    inp.gas = 1;
    for (; n < 1500 && b.u < p.to; n++) b.step(DT, inp, env);
    out.t = n * DT + (b.u < p.to ? (p.to - b.u) / 2 : 0);
  } else if (p.type === 'fast') {
    b.place(0, 0, p.from);
    env.half = 7.6;
    inp.gas = 1;
    inp.nos = p.nitro > 0.01 ? 1 : 0;
    for (; n < 1800 && b.s < 700; n++) {
      inp.steer = steer(clamp(-b.lat * 0.04 - b.psi * 2.5, -0.3, 0.3));
      b.step(DT, inp, env);
      watch();
      if (b.hit) out.hit++;
    }
    out.t = n * DT;
  } else if (p.type === 'wander') {
    const k = Math.min(1 / p.radius, (G * spec.grip * 0.7) / (p.v * p.v));
    env.half = 7.6;
    env.curve = s => (s < 40 || s > 360 ? 0 : s < 200 ? k : -k);
    b.place(0, 2.5, p.v);
    for (; n < 1200 && b.s < 460; n++) {
      const v = b.speed,
        look = 9 + v * 0.5,
        ahead = env.curve(b.s + v * 0.25);
      inp.steer = steer(
        clamp(
          (Math.atan2(-b.lat, look) - b.psi) * 3 -
            (b.r - env.curve(b.s) * v) * 0.18 +
            ((ahead * v * v) / (G * spec.grip)) * 0.75 +
            b.beta * 1.6,
          -1,
          1,
        ),
      );
      inp.gas = v < p.v ? 1 : 0;
      b.step(DT, inp, env);
      watch();
      if (b.hit && b.hit.v > 0.8) out.hit++;
      if (b.s > 80) out.wander += Math.abs(b.lat);
      const w = Math.abs(b.lat) > 4.2;
      if (w && !wasWide) out.wides++;
      if (w) out.wide += DT;
      wasWide = w;
    }
    out.wander /= Math.max(1, n);
    out.t = n * DT;
  } else if (p.type === 'stop') {
    b.place(0, 0, p.from);
    env.half = 7.6;
    inp.brake = 1;
    const to = Math.min(8, p.from / 3);
    for (; n < 900 && b.u > to; n++) {
      inp.steer = steer(clamp(-b.lat * 0.04 - b.psi * 2.5, -0.3, 0.3));
      b.step(DT, inp, env);
      watch();
    }
    // what counts is the road it needs
    out.t = (2 * b.s) / p.from;
    out.dist = b.s;
  } else if (p.type === 'corner') {
    const k = 1 / p.radius,
      brakeG = G * spec.brake * 0.62,
      start = Math.max(25, (p.entry * p.entry - p.min * p.min) / (2 * brakeG) + 15),
      arc = p.radius * p.turn,
      end = start + arc + 55,
      cap = p.min * 1.3,
      // a braker who turns in on the brakes is still slowing a little way into the bend
      into = start + arc * 0.3 * p.trail;
    env.half = 7.6;
    env.curve = s => (s > start && s < start + arc ? k : 0);
    b.place(0, -1, p.entry);
    let pedal = 0,
      owed = 0,
      held = 1;
    for (; n < 2400 && b.s < end; n++) {
      const v = b.speed,
        look = 9 + v * 0.45,
        here = env.curve(b.s),
        ahead = env.curve(b.s + v * 0.3),
        to = here || ahead ? 1 : 0, // a little inside of the middle through the bend
        aim = Math.atan2(to - b.lat, look),
        st = (aim - b.psi) * 3 - (b.r - here * v) * 0.18 + ((ahead * v * v) / (G * spec.grip)) * 0.75 + b.beta * 1.6,
        outward = -b.lat - b.across() * 0.45,
        allow = Math.sqrt(p.min * p.min + 2 * brakeG * Math.max(0, into - b.s));
      inp.steer = steer(clamp(st, -1, 1));
      let gas = 1,
        brake = 0;
      if (b.s < into && v > allow) ((gas = 0), (brake = 1));
      else if (b.s < start + arc && b.s > start - 10) {
        // feel for the limit: less throttle the wider it runs or the more the tail steps out, brake if it keeps going
        gas = clamp(Math.min((2.6 - outward) / 1.6, (0.3 - Math.abs(b.beta)) / 0.14, (cap - v) / 2 + 0.5), 0, 1);
        if (outward > 3.8 && v > 9) brake = 1;
      } else if (b.s < start && v > allow - 1) gas = 0.3;
      // keys have no half throttle: it is feathered
      pedal += 0.35 * (gas - pedal);
      if (P.keys) {
        // a key is held for a moment, not flickered
        if (n % 9 === 0) {
          owed += pedal;
          held = owed >= 0.5 ? 1 : 0;
          owed = clamp(owed - held, -1, 1);
        }
        gas = held;
      } else gas = pedal;
      inp.gas = gas;
      inp.brake = brake;
      b.step(DT, inp, env);
      watch();
      if (b.hit && b.hit.v > 0.8) out.hit++;
      const w = Math.abs(b.lat) > 4.2;
      if (w) out.wide += DT;
      if (w && !wasWide) out.wides++;
      wasWide = w;
      if (b.lockOut) out.lock += DT;
    }
    out.t = n * DT + (b.s < end ? (end - b.s) / 8 : 0);
  } else {
    // a slide held at the driver's own angle, to the right
    b.place(0, 0, p.speed);
    let prev = 0,
      mean = 0,
      counted = 0;
    for (; n < 390; n++) {
      const t = n * DT,
        hold = p.angle + (t > 3.8 && t < 5.2 ? 0.17 : 0), // a little more for a moment, then back
        D = -b.beta,
        rate = (D - prev) / DT;
      prev = D;
      let st, gas;
      inp.hand = inp.clutch = 0;
      if (t < 0.5) {
        st = 1;
        gas = 1;
        if (p.how === 'hand' || spec.drive === 'fwd') inp.hand = t < 0.4 ? 1 : 0;
        else if (p.how === 'clutch') inp.clutch = t < 0.2 ? 1 : 0;
        else if (p.how === 'brake' || p.how === 'lift') ((gas = t < 0.25 ? 0 : 1), (inp.hand = t > 0.2 && t < 0.4 ? 1 : 0));
        else inp.hand = t < 0.3 ? 1 : 0;
      } else {
        st = clamp(0.5 + (hold - D) * 2.4 - rate * 0.25, -1, 1);
        gas = D > hold + 0.2 ? 0.2 : 1;
      }
      inp.steer = steer(st);
      inp.gas = gas;
      b.step(DT, inp, env);
      watch();
      if (t > 1.5) {
        counted++;
        if (D > 0.17 && D < 1.25) {
          out.held++;
          out.angle += D;
        }
        out.err += Math.min(1, Math.abs(D - hold) / hold);
        mean += (D - mean) * 0.04;
        out.wob += Math.abs(D - mean);
        if (b.lockOut) out.lock++;
        out.room += b.lockLeft;
      }
    }
    out.angle = out.held ? (out.angle / out.held) * DEG : 0;
    out.held /= counted;
    out.err /= counted;
    out.wob /= counted;
    out.lock /= counted;
    out.room /= counted;
  }
  return out;
}

/** The whole test for one car: every piece once with the driver as they are, the bends and slide twice more rough-handed */
export function test(spec, P) {
  const res = { pieces: {}, wides: 0, wide: 0, hits: 0, spins: 0, peak: 0, off: 0, bumps: 0 }; // off, bumps: not weighted
  P.pieces.forEach((p, i) => {
    const x = (res.pieces[p.id] = drive(spec, p, P, false, i));
    res.spins += x.spin;
    if (p.type !== 'corner') return;
    for (let j = 1; j <= 1; j++) {
      const y = drive(spec, p, P, true, i + j * 101);
      res.wides += y.wides * p.w;
      res.wide += (y.wide + x.wide) * p.w;
      res.hits += y.hit * p.w * 0.1 + x.hit * p.w;
      res.spins += y.spin;
      res.off += y.wide + x.wide;
      res.bumps += (y.hit ? 1 : 0) + (x.hit ? 1 : 0);
      res.peak = Math.max(res.peak, y.peak);
    }
  });
  const z = drive(spec, P.wander, P, true, 70);
  res.wander = z.wander;
  res.wides += z.wides * 0.3;
  res.wide += z.wide * 0.3;
  res.hits += z.hit * 0.03;
  res.spins += z.spin;
  res.off += z.wide;
  res.bumps += z.hit ? 1 : 0;
  if (P.slide) {
    const x = (res.pieces.slide = drive(spec, P.slide, P, false, 40)),
      y = drive(spec, P.slide, P, true, 41);
    res.spins += x.spin + y.spin;
    res.slide = x.err + (1 - x.held) + x.lock * 0.7 + (1 - x.room) * 0.8 + x.wob + x.spin * 0.6 + y.spin * 0.3 + (1 - y.held) * 0.3;
  }
  return res;
}
/** How good a result is for an aim, against the present setup's result on the same test: lower is better, the present one is 1 */
export function score(res, base, aim, P) {
  let time = 0,
    base1 = 0,
    res1 = 0;
  for (const p of P.pieces) time += (p.w * res.pieces[p.id].t) / base.pieces[p.id].t;
  const trouble = r => r.wide * 0.03 + r.wides * 0.02 + r.hits * 0.08 + r.spins * 0.06 + r.wander * 0.012;
  const slide = P.slide ? (res.slide + 0.8) / (base.slide + 0.8) : 1;
  res1 = trouble(res);
  base1 = trouble(base);
  if (aim === 'Quick') {
    const s = P.slide ? Math.min(0.2, P.slide.share) : 0;
    return (1 - s) * (time + res1 - base1) + s * slide;
  }
  if (aim === 'Slide') return 0.55 * slide + 0.45 * (time + res1 - base1);
  // easy: fewer wide moments, spins and big angles, for no more than a little pace
  const calm =
    1 + (res1 - base1) * 3 + (res.peak - base.peak) * 0.12 + (P.slide ? (res.pieces.slide.wob - base.pieces.slide.wob) * 0.3 : 0);
  return 0.5 * calm + 0.5 * time + Math.max(0, time - 1.012) * 6;
}

// ---------------------------------------------------------------- the long check: a whole lap, to prove a pick
// The loop as the three districts make it: metres, and curvature x 100000. tools/gen.mjs checks it against them.
export const ROAD_SEGS = [
  [
    [180, 500],
    [560, 0],
    [240, -333],
    [130, 0],
    [250, 333],
    [170, 0],
    [150, -238],
    [60, 0],
    [180, 500],
  ],
  [
    [180, 500],
    [100, 0],
    [205, -435],
    [50, 0],
    [240, 500],
    [130, 0],
    [230, -345],
    [120, 0],
    [180, 455],
    [230, -526],
    [110, 0],
    [190, 400],
    [75, 0],
    [180, 500],
  ],
  [
    [180, 500],
    [430, -465],
    [960, 0],
    [330, 417],
    [200, 0],
    [180, 500],
  ],
].flat();
const ROAD = [];
for (const [len, k] of ROAD_SEGS) for (let i = 0; i < len; i += 5) ROAD.push(k / 1e5);
export const LAP = ROAD.length * 5;
// eased in and out over a few tens of metres, as the real road is
const EASED = ROAD.map((_, i) => {
  let sum = 0;
  for (let j = -3; j <= 3; j++) sum += ROAD[(i + j + ROAD.length) % ROAD.length];
  return sum / 7;
});
export const bendAt = s => EASED[Math.floor((((s % LAP) + LAP) % LAP) / 5)];

/** A lap at the driver's own pace and with their own hands, feeling for the limit. Returns seconds and what went wrong */
export function lap(spec, plain, P, seed) {
  const b = new Body(spec),
    rand = rng(P.seed + seed * 77),
    speeds = profile(plain, bendAt, LAP, { skill: P.pace, wet: P.wet, line: 1 }),
    env = { curve: bendAt, half: 7.6, wet: P.wet, draft: 0 },
    inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, pad: !P.keys },
    ring = [],
    out = { t: 0, wide: 0, hits: 0, spins: 0 };
  let shake = 0,
    key = 0,
    owed = 0,
    held = 1,
    n = 0,
    spun = false,
    last = -1;
  b.place(0, -2, 30);
  for (; b.s < LAP && n < 24000; n++) {
    const v = b.speed,
      k = bendAt(b.s + 6 + v * 0.45),
      to = Math.atan2(-2 - b.lat, 9 + v * 0.55),
      want = speeds[Math.floor((((b.s + v * 0.35) % LAP) + LAP) / 5) % speeds.length],
      brake = v > want + 2 ? 1 : 0,
      out_ = k ? -b.lat * Math.sign(k) : 0;
    let st = (to - b.psi) * 3 - (b.r - bendAt(b.s) * v) * 0.12 + ((bendAt(b.s + v * 0.2) * v * v) / (G * plain.grip)) * 0.8 + b.beta * 1.4;
    let gas = brake ? 0 : clamp(Math.min((3.5 - out_) / 2, (0.34 - Math.abs(b.beta)) / 0.15, (want - v) / 2 + 0.6), 0, 1);
    shake += (rand() * 2 - 1 - shake) * 0.06;
    ring.push(clamp(st + shake * P.noise * 5, -1, 1));
    st = ring.length > P.lag ? ring.shift() : 0;
    if (P.keys) {
      if (n % 5 === 0) key = st > 0.24 ? 1 : st < -0.24 ? -1 : 0;
      st = key;
      if (n % 9 === 0) {
        owed += gas;
        held = owed >= 0.5 ? 1 : 0;
        owed = clamp(owed - held, -1, 1);
      }
      gas = held;
    }
    inp.steer = st;
    inp.gas = gas;
    inp.brake = brake;
    b.step(DT, inp, env);
    const beta = Math.abs(b.beta);
    if (Math.abs(b.lat + 2) > 4) out.wide += DT;
    if (b.hit && b.hit.v > 1 && n - last > 30) (out.hits++, (last = n));
    if (!spun && (beta > 1.25 || b.u < -1)) {
      out.spins++;
      spun = true;
      b.place(b.s, -2, 8);
    } else if (spun && beta < 0.3) spun = false;
  }
  out.t = n * DT;
  return out;
}

// ---------------------------------------------------------------- the setup
const SKIP = ['linear', 'dead']; // the stick's feel: nothing a test drive can judge
const PRESET = { Quick: 'Grip', Slide: 'Drift', Easy: 'Wet' };
// for Easy he only moves these one way: steering no sharper, help no weaker, the tail no looser
const CALM = { turnIn: -1, help: 1, toeR: 1 };
/** A pick is charged a little for moving far, and more for sitting at the end of a slider */
function charge(set, from, def) {
  let c = 0;
  for (const k in def) {
    const v = set[k] ?? def[k],
      f = from[k] ?? def[k];
    if (v === f) continue;
    const { min, max } = sheet.range(k, def);
    c += 0.0012 * ((v - f) / (max - min)) ** 2 + 0.0002;
    if ((v <= min || v >= max) && f !== v) c += 0.004;
  }
  return c;
}
const carSpec = (id, parts, stored) => sheet.apply(id, specOf(id, parts), stored);
/** The stored form of the values of `set` for a car, `def` its defaults */
const stored = (set, def) => sheet.clean(set, def);
const diffs = (a, b, def) => Object.keys(def).filter(k => (a[k] ?? def[k]) !== (b[k] ?? def[k]));

/**
 * Gen at work on the setup. A generator: it yields how far along it is (0..1) after each test drive and returns the sheet:
 * { aim, gain (share), changes: [{ key, from, to, why }], setup (to store), from (to store), figures, driven }
 */
export function* work(id, r, parts, now, aim) {
  const P = plan(r, aim);
  if (!P) return null;
  const def = sheet.defaults(id, specOf(id, parts)),
    present = sheet.clean(now, def);
  let driven = 0;
  const memo = new Map();
  const base = test(carSpec(id, parts, present), P);
  const run = set => {
    const key = JSON.stringify(set, Object.keys(def));
    let x = memo.get(key);
    if (!x) {
      const res = test(carSpec(id, parts, set), P);
      memo.set(key, (x = { res, set, score: score(res, base, aim, P) + charge(set, present, def) }));
      driven++;
    }
    return x;
  };
  const keys = Object.keys(def).filter(k => !SKIP.includes(k) && !(k === 'ramp' && !P.keys));
  // never more than three quarters of the way from the default to a stop
  const moved = (set, k, by) => {
    const { min, max } = sheet.range(k, def),
      was = set[k] ?? def[k],
      lo = Math.min(was, def[k] - 0.75 * (def[k] - min)),
      hi = Math.max(was, def[k] + 0.75 * (max - def[k])),
      v = sheet.snap(k, clamp(was + by, lo, hi), def);
    if (aim === 'Easy' && by * (CALM[k] || 0) < 0) return null;
    if (v === was || v < lo - 1e-6 || v > hi + 1e-6) return null;
    const next = { ...set, [k]: v };
    if (v === def[k]) delete next[k];
    return next;
  };
  const starts = [run(present), run({}), run(sheet.preset(PRESET[aim], def, CAR_STATS[id].drive))];
  yield 0.03;
  starts.sort((a, b) => a.score - b.score);
  let best = starts[0];
  // two walks, from the two best starts, a slider at a time: big steps first, then small ones
  const walks = [starts[0], starts[1]],
    total = walks.length * keys.length * 2;
  let done = 0;
  for (const start of walks) {
    let at = start;
    for (const size of [0.17, 0.06]) {
      for (const k of keys) {
        const { min, max, step } = sheet.range(k, def),
          by = Math.max(step, Math.round(((max - min) * size) / step) * step);
        for (const dir of [1, -1]) {
          let next = moved(at.set, k, dir * by),
            found = false;
          for (let i = 0; next && i < 2; i++) {
            const x = run(next);
            yield 0.03 + (0.82 * done) / total;
            if (x.score >= at.score - 0.0006) break;
            at = x;
            found = true;
            next = moved(at.set, k, dir * by);
          }
          if (found) break;
        }
        done++;
      }
    }
    if (at.score < best.score) best = at;
  }
  const back = (set, k) => {
    const x = { ...set };
    if (k in present) x[k] = present[k];
    else delete x[k];
    return x;
  };
  // the second test, with other bends and speeds: a change has to pay there too
  const Q = plan(r, aim, 1),
    held = test(carSpec(id, parts, present), Q),
    seen = new Map();
  const other = set => {
    const key = JSON.stringify(set, Object.keys(def));
    if (!seen.has(key)) (seen.set(key, score(test(carSpec(id, parts, set), Q), held, aim, Q)), driven++);
    return seen.get(key);
  };
  const reason = (set, k) => why(r, P, run(set).res, run(back(set, k)).res);
  // Take each change out in turn: it goes when the score hardly notices, or when nothing it does is big enough to feel
  const lost = (set, k) => run(back(set, k)).score - run(set).score;
  const idle = (set, k) =>
    lost(set, k) <= 0.001 ||
    !reason(set, k) ||
    other(back(set, k)) < other(set) ||
    // on a sheet for sliding nothing may cost the slide, however much it gains elsewhere
    (aim === 'Slide' && run(back(set, k)).res.slide < run(set).res.slide - 0.001);
  const trim = function* (set) {
    // least useful first; go round until a whole round drops nothing, as one change can have carried another
    const order = diffs(set, present, def)
      .map(k => [k, lost(set, k)])
      .sort((a, b) => a[1] - b[1]);
    for (let again = true; again; ) {
      again = false;
      for (const [k] of order) {
        if ((set[k] ?? def[k]) === (present[k] ?? def[k])) continue;
        if (idle(set, k)) ((set = back(set, k)), (again = true));
        yield 0.88;
      }
    }
    let list;
    while ((list = diffs(set, present, def)).length > 12) set = back(set, list.sort((a, b) => lost(set, a) - lost(set, b))[0]);
    return set;
  };
  const set = best.set;
  // It has to hold on what it was not picked on: a second test with other bends, and whole laps of the loop. Against what
  // you have and against factory, with no more spins.
  const factory = other({}),
    plain = specOf(id, parts);
  const laps = new Map();
  const round = function* (s) {
    const key = JSON.stringify(s, Object.keys(def));
    let x = laps.get(key);
    if (!x) {
      let t = 0,
        pure = 0,
        spins = 0,
        late = 0;
      // four laps with their own hands, then two with later and shakier ones: a sheet must not need good hands
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const rough = seed > 4,
          l = lap(carSpec(id, parts, s), plain, rough ? { ...P, lag: P.lag + 8, noise: P.noise * 3 } : P, seed),
          bad = l.wide * 0.5 + l.hits * 1.5 + l.spins * 4;
        if (rough) late += (l.t + bad) / 2;
        else {
          t += l.t + bad * (aim === 'Easy' ? 5 : 1);
          pure += l.t / 4;
        }
        spins += l.spins;
        yield 0.92;
      }
      laps.set(key, (x = { t: t / 4, pure, spins, late }));
    }
    return x;
  };
  const rough = s => {
    const spec = carSpec(id, parts, s);
    let n = 0;
    for (const seed of [300, 600]) n += test(spec, { ...Q, seed, noise: Q.noise * 1.4 }).spins;
    return n;
  };
  const halfway = s => {
    const half = {};
    for (const k in def) {
      const v = sheet.snap(k, ((s[k] ?? def[k]) + (present[k] ?? def[k])) / 2, def);
      if (v !== def[k]) half[k] = v;
    }
    return half;
  };
  const spun = rough(present),
    was = yield* round(present),
    made = yield* round({});
  let pick = null,
    pace = null,
    least = Infinity;
  const tried = new Set();
  for (const raw of [set, halfway(set), walks[0].set, walks[1].set, halfway(halfway(set)), {}]) {
    const s = yield* trim(raw),
      key = JSON.stringify(s, Object.keys(def));
    yield 0.92;
    if (tried.has(key) || !diffs(s, present, def).length) continue;
    tried.add(key);
    const x = run(s);
    if (x.score >= run(present).score - 0.005 || x.score > run({}).score + 0.0001) continue;
    const l = yield* round(s);
    // a sheet for sliding only has to keep the lap about where it was; the others have to better it
    const slip = aim === 'Slide';
    if (l.spins > was.spins || l.t > was.t * (slip ? 1.01 : 0.999) || l.t > made.t * (slip ? 1.01 : 1.001)) continue;
    if (l.late > was.late * (slip ? 1.01 : 1.002) || l.late > Math.max(made.late * 1.01, was.late * 0.9)) continue;
    // steadier or sideways may cost a little pace, quicker may not
    if (l.pure > was.pure * (aim === 'Quick' ? 1.001 : 1.012)) continue;
    const mine = other(s);
    if (mine > 0.998 || mine > factory + 0.001 || rough(s) > spun) continue;
    const value = x.score + mine + (2 * l.t) / was.t;
    if (value < least) ((least = value), (pick = x), (pace = l));
  }
  // Nothing of his own holds up, but the factory settings plainly beat what is on the car: say so, as one change
  let factoryBest = false;
  const off = diffs({}, present, def).length;
  if (!pick && off && other({}) < 0.99 && run({}).score < run(present).score - 0.005 && made.t < was.t * 0.99) {
    if (made.spins <= was.spins && made.late <= was.late * 1.002 && rough({}) <= spun) {
      factoryBest = true;
      pick = run({});
      pace = made;
    }
  }
  const to = pick ? stored(pick.set, def) : present,
    after = pick ? pick.res : base,
    gain = pick ? 1 - (pick.score - charge(pick.set, present, def)) : 0;
  const changes =
    pick && !factoryBest
      ? diffs(to, present, def).map(k => ({ key: k, from: present[k] ?? def[k], to: to[k] ?? def[k], why: reason(pick.set, k) }))
      : [];
  // the lap he proved it on, so that a loss there is on the sheet too
  const lapS = was.pure,
    lapTo = pace ? pace.pure : was.pure;
  const spec0 = carSpec(id, parts, present),
    spec1 = carSpec(id, parts, to);
  return {
    aim,
    gain,
    changes,
    factory: factoryBest,
    setup: to,
    from: present,
    driven,
    slower: lapTo - lapS,
    figures: [row('A lap of the loop', lapS, lapTo, v => v.toFixed(1) + ' s'), ...figures(P, base, after, spec0, spec1)],
  };
}
/** One line of figures: better is 1, -1 or 0 by what is printed, so a loss is never drawn as a gain */
function row(name, a, b, text, lower = true) {
  return { name, before: text(a), after: text(b), better: text(a) === text(b) ? 0 : b < a === lower ? 1 : -1 };
}
const corners = (P, res) => P.pieces.reduce((s, p) => s + (p.type === 'corner' ? res.pieces[p.id].t : 0), 0);
const times = n => (n === 1 ? 'once' : n + ' times');
/**
 * One short reason for a change: the largest thing it does on the test, in that thing's own unit, tied to the night.
 * with_, without: the test with it and without. null when nothing it does is big enough to feel
 */
function why(r, P, with_, without) {
  const found = [];
  // how many times over the least that can be felt
  const see = (by, least, text) => by >= least && found.push({ size: by / least, text });
  for (const p of P.pieces) {
    const a = with_.pieces[p.id],
      b = without.pieces[p.id],
      sec = b.t - a.t;
    if (p.type === 'corner') {
      const c = r.corners[KIND_C.indexOf(p.id)];
      see(sec, 0.05, () => `${sec.toFixed(2)} s quicker in your ${c.name} bends (${c.n} at ${Math.round(c.min)} km/h).`);
    } else if (p.type === 'launch') see(sec, 0.05, () => `${sec.toFixed(2)} s quicker up to ${Math.round(p.to * 3.6)} km/h.`);
    else if (p.type === 'stop')
      see(b.dist - a.dist, 0.5, () => `Stops ${(b.dist - a.dist).toFixed(1)} m shorter from ${Math.round(p.from * 3.6)} km/h.`);
    else see(sec, 0.05, () => `${sec.toFixed(2)} s quicker on your straights (your best was ${Math.round(r.top)} km/h).`);
  }
  const touched = r.spins ? ` You spun ${times(r.spins)}.` : r.hits ? ` You touched something ${times(r.hits)}.` : '';
  const off = without.off - with_.off;
  see(off, 0.2, () => `${off.toFixed(1)} s less out wide in the test.${touched}`);
  see(without.spins - with_.spins, 1, () => `Spins less often in rough hands.${touched}`);
  see(without.bumps - with_.bumps, 1, () => `Keeps you off the wall in the test.${touched}`);
  const weave = without.wander - with_.wander;
  see(weave, 0.15, () => `Sits ${weave.toFixed(1)} m nearer your line through quick S bends.`);
  const out = (without.peak - with_.peak) * DEG;
  see(out, 2, () => `The tail steps out ${Math.round(out)}° less.`);
  if (P.slide) {
    const a = with_.pieces.slide,
      b = without.pieces.slide,
      angle = P.slide.angle * DEG,
      mine = r.slides >= 4 && r.angle >= 16 ? `your ${Math.round(r.angle)} degree slide` : `a ${Math.round(angle)} degree slide`,
      near = (b.err - a.err) * angle,
      still = (b.wob - a.wob) * angle,
      room = (a.room - b.room) * 100,
      held = (a.held - b.held) * 100;
    if (r.lockOuts >= 3) see((b.lock - a.lock) * 100, 3, () => `You ran out of lock ${times(r.lockOuts)}. This gives more.`);
    see(near, 1, () => `Holds ${mine} ${near.toFixed(1)}° nearer the mark.`);
    see(still, 1, () => `${still.toFixed(1)}° less wobble in ${mine}.`);
    see(room, 3, () => `${Math.round(room)}% more lock to spare in ${mine}.`);
    see(held, 3, () => `Stays sideways ${Math.round(held)}% longer in ${mine}.`);
  }
  found.sort((a, b) => b.size - a.size);
  return found.length ? found[0].text() : null;
}
const FLAT = { curve: () => 0, half: 1e6, wet: 0, draft: 0 },
  IDLE = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
function zeroTo100(spec) {
  const b = new Body(spec);
  let t = 0;
  while (b.u < 27.8 && t < 40) (b.step(DT, { ...IDLE, gas: 1 }, FLAT), (t += DT));
  return t;
}
function hundredTo0(spec) {
  const b = new Body(spec);
  b.place(0, 0, 27.8);
  while (b.u > 0.5 && b.s < 400) b.step(DT, { ...IDLE, brake: 1 }, FLAT);
  return b.s;
}
/** 0 to 100 and 100 to 0 on a flat road, and figures from their own test: { name, before, after, better (-1, 0, 1) } */
function figures(P, base, after, spec0, spec1) {
  const s = v => v.toFixed(2) + ' s';
  const out = [
    row('Your corners', corners(P, base), corners(P, after), s),
    row('Wide moments', base.wides, after.wides, v => (v * 10).toFixed(1)),
    row('0 to 100', zeroTo100(spec0), zeroTo100(spec1), v => v.toFixed(1) + ' s'),
    row('100 to 0', hundredTo0(spec0), hundredTo0(spec1), v => v.toFixed(1) + ' m'),
  ];
  if (P.slide) {
    const a = base.pieces.slide,
      b = after.pieces.slide,
      t = v => Math.round(v * 100) + '%';
    out.push(row('Slide held', a.held, b.held, t, false));
    out.push(row('Slide angle', a.angle, b.angle, v => Math.round(v) + '°', false));
    out[out.length - 1].better = 0;
  }
  return out;
}

// ---------------------------------------------------------------- the parts
/** What a part changes, said by the figure that moves most, with the worst thing it costs. null when no gain can be felt */
function felt(P, a, b, spec0, spec1) {
  const straight = P.pieces.find(p => p.type === 'fast');
  const list = [
    [
      corners(P, a),
      corners(P, b),
      0.05,
      d => `${d.toFixed(1)} s quicker over your corners`,
      d => `${d.toFixed(1)} s slower over your corners`,
      2,
    ],
    [
      zeroTo100(spec0),
      zeroTo100(spec1),
      0.05,
      d => `${d.toFixed(1)} s quicker from 0 to 100`,
      d => `${d.toFixed(1)} s slower from 0 to 100`,
      1,
    ],
    [
      hundredTo0(spec0),
      hundredTo0(spec1),
      0.3,
      d => `${d.toFixed(1)} m shorter from 100 to 0`,
      d => `${d.toFixed(1)} m longer from 100 to 0`,
      1,
    ],
    [
      a.pieces[straight.id].t,
      b.pieces[straight.id].t,
      0.05,
      d => `${d.toFixed(1)} s quicker down a 700 m straight`,
      d => `${d.toFixed(1)} s slower down a 700 m straight`,
      1,
    ],
  ].map(([x, y, least, good, bad, places]) => ({ by: x - y, share: (x - y) / x, least, good, bad }));
  // to one decimal, so under 0.05 would print as nothing
  const gain = list.filter(x => x.by >= x.least).sort((x, y) => y.share - x.share)[0];
  if (!gain) return null;
  const loss = list.filter(x => -x.by >= x.least).sort((x, y) => x.share - y.share)[0];
  return `${gain.good(gain.by)}${loss ? `, but ${loss.bad(-loss.by)}` : ''}.`;
}
const clsAt = (id, lv) => CLASSES.indexOf(ratingOf(id, lv).class);
/** A quick reckoning of the test from the figures of a spec alone: only used to decide which mixes of parts to drive */
function reckon(spec, P) {
  let sum = 0;
  for (const p of P.pieces) {
    let t = 0;
    if (p.type === 'corner') {
      const mu = spec.grip * 1.1 * (1 - 0.2 * P.wet),
        lim = Math.sqrt((mu * G) / Math.max(1e-4, 1 / p.radius - (mu * spec.aero) / spec.mass)),
        v = Math.min(lim, p.min * 1.3);
      t = (p.radius * p.turn) / v + (p.entry - p.min) / (spec.brake * G * 0.7) + 90 / (v + Math.max(0, accel(spec, v)));
    } else if (p.type === 'launch') {
      for (let v = 2; v < p.to; v += 5) t += 5 / Math.max(0.3, accel(spec, v));
    } else if (p.type === 'fast') {
      let v = p.from,
        s = 0;
      while (s < 700) {
        v = Math.min(spec.gears.at(-1), v + Math.max(0, accel(spec, v) + (p.nitro > 0.01 && spec.nitro ? 1.6 : 0)));
        s += v;
        t++;
      }
      t -= (s - 700) / v;
    } else t = p.from / (spec.brake * G);
    sum += p.w * t * (p.type === 'corner' ? 0.25 : p.type === 'stop' ? 0.3 : 0.1);
  }
  return sum;
}
/** The best mix of parts in hand that stays in class `cls` (index), by the test. Generator: returns { levels, score } or null */
function* mix(id, have, cls, P, aim, setup, base, first = [], keepN = 14) {
  // every mix, reckoned cheaply
  const ids = PART_IDS.filter(p => have[p] > 0),
    swap = first[0]?.swap ? { swap: 1 } : {}, // the engine that is in stays in
    levels = { ...swap },
    top = [],
    kinds = new Map(); // the best for each pair of engine and tyres, so that the list is not one idea fourteen times
  let count = 0;
  const all = ids.reduce((n, p) => n * (have[p] + 1), 1),
    stride = all > 400000 ? 53 : all > 20000 ? 7 : 1; // a full house is sampled, then walked from the best
  for (let n = 0; n < all; n += stride) {
    let k = n;
    for (const p of ids) {
      levels[p] = k % (have[p] + 1);
      k = (k / (have[p] + 1)) | 0;
    }
    if (++count % 1500 === 0) yield;
    const spec = specOf(id, levels),
      cost = reckon(spec, P);
    const kind = (levels.engine || 0) * 5 + (levels.tyres || 0),
      late = top.length === keepN && cost >= top[keepN - 1].cost;
    if (late && cost >= (kinds.get(kind)?.cost ?? Infinity)) continue;
    if (clsAt(id, levels) > cls) continue;
    if (cost < (kinds.get(kind)?.cost ?? Infinity)) kinds.set(kind, { cost, levels: { ...levels } });
    if (late) continue;
    top.push({ cost, levels: { ...levels } });
    top.sort((a, b) => a.cost - b.cost);
    if (top.length > keepN) top.pop();
  }
  const memo = new Map();
  const run = lv => {
    const key = PART_IDS.map(p => lv[p] || 0).join('');
    let x = memo.get(key);
    if (x === undefined) {
      x = null;
      if (clsAt(id, lv) <= cls) x = { levels: lv, score: score(test(carSpec(id, lv, setup), P), base, aim, P) };
      memo.set(key, x);
    }
    return x;
  };
  let best = null;
  const see = x => x && (!best || x.score < best.score - 1e-9) && (best = x),
    starts = [];
  for (const lv of [...first, ...top.map(x => x.levels), ...[...kinds.values()].map(x => x.levels)]) {
    const x = run(lv);
    if (x && !starts.includes(x)) starts.push(x);
    yield;
  }
  if (!starts.length) starts.push(run(swap));
  starts.sort((a, b) => a.score - b.score);
  // walk from the best, and from the best with another engine or other tyres
  const other = starts.find(x => ['engine', 'tyres'].some(p => (x.levels[p] || 0) !== (starts[0].levels[p] || 0))),
    ends = [];
  for (const from of [starts[0], other]) {
    if (!from) continue;
    best = from;
    yield* walk();
    ends.push(best);
  }
  return ends.sort((a, b) => a.score - b.score)[0];
  // one level up or down at a time, and one up for one down
  function* walk() {
    for (let again = true, round = 0; again && round < 6; round++) {
      again = false;
      const at = best,
        moves = [];
      for (const p of ids)
        for (const d of [1, -1]) {
          const n = (at.levels[p] || 0) + d;
          if (n >= 0 && n <= have[p]) moves.push({ ...at.levels, [p]: n });
        }
      for (const up of moves.filter(m => !run(m))) {
        // too much for the class: take a level off something else to pay for it
        for (const q of ids) if ((up[q] || 0) > 0 && (up[q] || 0) <= (at.levels[q] || 0)) moves.push({ ...up, [q]: up[q] - 1 });
      }
      for (const lv of moves) {
        see(run(lv));
        yield;
      }
      again = best !== at;
    }
  }
}
/**
 * Gen on the parts. car: { levels (fitted), have (best owned), cost(part, level owned) }. cls: the class to stay in.
 * Returns { cls, levels, changes: [{ part, from, to }], gain, rating, before, figures, buy: { part, level, cost, gain } | null } or null
 */
export function* fitting(id, r, car, cls, aim, setup) {
  const P = plan(r, aim);
  if (!P) return null;
  const limit = CLASSES.indexOf(cls),
    base = test(carSpec(id, car.levels, setup), P),
    best = yield* mix(id, car.have, limit, P, aim, setup, base, [car.levels]);
  if (!best) return null;
  const inClass = clsAt(id, car.levels) <= limit,
    now = inClass ? 1 : null;
  // nothing to do when what is on is as good
  const keepNow = inClass && best.score > 0.999;
  const levels = keepNow ? car.levels : best.levels,
    bestScore = keepNow ? now : best.score,
    res = test(carSpec(id, levels, setup), P);
  let buy = null;
  for (const p of PART_IDS) {
    const own = car.have[p] || 0,
      cost = car.cost(p);
    if (own >= X_LEVEL || cost == null) continue;
    const have = { ...car.have, [p]: own + 1 };
    // start from the pick with the new part on, taking levels off until it is in class
    const lv = { ...levels, [p]: own + 1 };
    while (clsAt(id, lv) > limit) {
      let off = null;
      for (const q of PART_IDS)
        if (q !== p && lv[q] > 0) {
          const x = { ...lv, [q]: lv[q] - 1 },
            c = reckon(specOf(id, x), P);
          if (!off || c < off.c) off = { x, c };
        }
      if (!off) break;
      Object.assign(lv, off.x);
    }
    yield;
    if (clsAt(id, lv) > limit || (lv[p] || 0) !== own + 1) continue;
    const then = test(carSpec(id, lv, setup), P),
      gain = 1 - score(then, base, aim, P) / bestScore,
      says = gain > 0.001 ? felt(P, res, then, carSpec(id, levels, setup), carSpec(id, lv, setup)) : null;
    if (says && (!buy || gain / cost > buy.gain / buy.cost)) buy = { part: p, level: have[p], cost, gain, says };
  }
  const changes = PART_IDS.filter(p => (levels[p] || 0) !== (car.levels[p] || 0)).map(p => ({
    part: p,
    name: PARTS[p].name,
    from: car.levels[p] || 0,
    to: levels[p] || 0,
  }));
  return {
    cls,
    levels,
    changes,
    gain: inClass ? Math.max(0, 1 - bestScore) : null,
    rating: ratingOf(id, levels),
    before: ratingOf(id, car.levels),
    figures: figures(P, base, res, carSpec(id, car.levels, setup), carSpec(id, levels, setup)),
    buy,
  };
}
/** Run one of the generators to the end, at once */
export function drain(it) {
  let x = it.next();
  while (!x.done) x = it.next();
  return x.value;
}
