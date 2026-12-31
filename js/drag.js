// Drag races: two cars, one straight road, no corners. What counts is the start, the moment of each gear change and the nitro.
// Rules and numbers only, no DOM and no three.js: tools/fast.mjs runs whole races in Node. campaign.js drives it, menu.js shows hud().
import { Body } from './drive.js';
import { clamp } from './kit.js';

/** Where the needle has to be, 0 to 1 of the redline. perfect and good: [from, to] */
export const LAUNCH = { perfect: [0.58, 0.72], good: [0.46, 0.82] },
  SHIFT = { perfect: [0.88, 0.965], good: [0.78, 1.0] };
const LATE = 0.45, // seconds on the limiter before the car changes gear by itself
  NEED = 0.55, // a gear change below this is not taken: the finger slipped
  within = (x, [a, b]) => x >= a && x <= b;
export const grade = (x, band) => (within(x, band.perfect) ? 'perfect' : within(x, band.good) ? 'good' : x < band.good[0] ? 'low' : 'high');

/** One car on the strip. It uses the campaign's own physics; this only adds the start, the gear changes and a steady hand on the wheel */
export class Strip {
  constructor(body) {
    this.b = body;
    this.revs = 0.2;
    this.on = false;
    this.push = this.pushT = 0; // extra pull after something done well, m/s2 and seconds
    this.slack = this.slackT = 0; // throttle lost after something done badly
    this.limit = 0;
    this.shifts = [];
    this.start = null;
    this.word = '';
    this.wordT = 0;
    this.out = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0, clutch: 0, fine: 0, pad: false };
  }
  say(word, how) {
    this.word = word;
    this.how = how;
    this.wordT = 1.1;
    this.news = how;
  }
  /** Waiting for the start: the needle climbs while the gas is held and falls when it is let go */
  wait(dt, gas) {
    this.revs = clamp(this.revs + (gas > 0.3 ? 0.62 : -0.8) * dt, 0.14, 1);
  }
  go() {
    const how = (this.start = grade(this.revs, LAUNCH));
    this.on = true;
    if (how === 'perfect') this.kick(2.4, 1.1);
    else if (how === 'good') this.kick(1, 0.9);
    else this.lose(how === 'low' ? 0.5 : 0.42, how === 'low' ? 0.7 : 0.9);
    this.say({ perfect: 'Perfect start', good: 'Good start', low: 'Slow start', high: 'Wheelspin' }[how], how);
  }
  kick(a, t) {
    this.push = a;
    this.pushT = t;
  }
  lose(k, t) {
    this.slack = k;
    this.slackT = t;
  }
  /** Where the needle is now */
  get x() {
    const b = this.b;
    return this.on ? Math.max(0, b.u) / b.spec.gears[b.gear - 1] : this.revs;
  }
  get last() {
    return this.b.gear >= this.b.spec.gears.length;
  }
  /** What the car is told. i: {steer, gas, brake, nos}, shift: the button was pressed just now, lane: where to stay */
  input(dt, i, shift, lane) {
    const b = this.b,
      o = this.out,
      x = this.x;
    if (this.wordT > 0) this.wordT -= dt;
    if (this.slackT > 0) this.slackT -= dt;
    o.gas = i.gas * (this.slackT > 0 ? 1 - this.slack : 1);
    o.brake = i.brake;
    o.nos = i.nos;
    o.pad = i.pad;
    o.steer = Math.abs(i.steer) > 0.1 ? i.steer * 0.5 : clamp((lane - b.lat) * 0.1 - b.psi * 2.4, -0.5, 0.5);
    o.up = 0;
    this.limit = x > 0.995 && !this.last && !(b.shift > 0) ? this.limit + dt : 0;
    if (!this.last && !(b.shift > 0)) {
      if (this.limit > LATE) this.change('late');
      else if (shift && x >= NEED) this.change(grade(x, SHIFT));
    }
    return o;
  }
  change(how) {
    this.out.up = 1;
    this.limit = 0;
    this.shifts.push(how);
    if (how === 'perfect') this.kick(1.7, 0.8);
    else if (how === 'good') this.kick(0.6, 0.6);
    else this.lose(0.4, 0.45);
    this.say({ perfect: 'Perfect shift', good: 'Good shift', low: 'Too early', high: 'Too late', late: 'Too late' }[how], how);
  }
  /** After the physics */
  after(dt) {
    const b = this.b;
    if (this.pushT > 0) {
      this.pushT -= dt;
      if (b.thr > 0.5 && this.x < 1) b.u += this.push * dt;
    }
  }
}

const FLAT = { curve: () => 0, half: 7.6, wet: 0, draft: 0, manual: true };
/** One driver down dist metres. start: where the needle is let go, at: where gears are changed, nos: with the nitro.
 *  Returns {time, v: speed at each 1/60 s} */
export function run(spec, dist, { start = 0.5, at = 0.985, nos = true, wet = 0 } = {}) {
  const b = new Body(spec),
    s = new Strip(b),
    env = { ...FLAT, wet },
    v = [],
    i = { steer: 0, gas: 1, brake: 0, nos: 0 };
  s.revs = start;
  s.go();
  let t = 0;
  while (b.s < dist && t < 90) {
    i.nos = nos && b.gear > 1 ? 1 : 0;
    b.step(1 / 60, s.input(1 / 60, i, s.x >= at, 0), env);
    s.after(1 / 60);
    v.push(b.u);
    t += 1 / 60;
  }
  return { time: t, v };
}
/** The rival's race, settled before the start: his own way of gaining speed, over in pace times what a good run in cars like yours takes */
export function plan(mine, theirs, dist, pace, wet = 0) {
  const me = run(mine, dist, { wet }).time,
    him = run(theirs, dist, { wet }),
    time = me ** 0.85 * him.time ** 0.15 * pace,
    k = him.time / time;
  return { time, at: t => (him.v[Math.min(him.v.length - 1, Math.floor(t * k * 60))] || 0) * k };
}

/** The event in the game. C: the campaign, ev: {dist, pace} */
export class DragRace {
  constructor(C, ev) {
    this.C = C;
    this.strip = new Strip(C.body);
    this.lane = C.body.lat;
    this.was = 1; // a button held over from before is no gear change
    const r = C.rivals[0];
    this.plan = plan(C.body.spec, r.spec, ev.dist, ev.pace, C.wet);
    r.sim = true;
  }
  grid(dt, i) {
    this.strip.wait(dt, i.gas);
    return this.strip.revs;
  }
  go() {
    this.strip.go();
    this.tell();
  }
  tell() {
    const s = this.strip,
      E = this.C.E;
    if (!s.news) return;
    if (s.news === 'perfect') E.P.sfx?.('skill', 0.9);
    s.news = null;
  }
  /** The driving input of this step. The button for the handbrake changes gear here */
  input(dt, i, env) {
    if (this.C.mode !== 'run') return { ...i, gas: 0, brake: this.C.body.u > 22 ? 0.75 : i.brake };
    const down = i.hand || i.up ? 1 : 0,
      shift = down && !this.was;
    this.was = down;
    env.manual = true;
    env.draft = 0;
    const o = this.strip.input(dt, i, shift, this.lane);
    this.tell();
    return o;
  }
  after(dt) {
    if (this.C.mode === 'run') this.strip.after(dt);
  }
  /** The rival's speed. He never makes way, but he can be shoved, and a damaged car is slower: js/takedown.js */
  rival(r, dt) {
    const C = this.C,
      over = r.gone > C.dist + 5,
      hurt = r.harm ? r.harm.pace * (0.5 + 0.5 * r.harm.pull) : 1,
      want = C.mode === 'grid' ? 0 : r.nicked ? Math.max(0, r.v - 5 * dt) : over ? Math.max(12, r.v - 9 * dt) : this.plan.at(C.time) * hurt;
    r.brake = over ? 1 : 0;
    r.v = C.mode === 'done' && !over && !r.nicked ? Math.max(r.v, want) : want;
    r.burn = C.mode === 'run' && C.time > 2.4 && C.time < 5 ? 1 : 0;
    r.vl = C.takedown.adrift(r) ?? 0;
    if (r.vl) r.lat = clamp(r.lat + r.vl * dt, -7, 7);
    else r.lat += ((r.nicked ? r.hold : r.to) - r.lat) * (1 - Math.exp(-dt * (r.push > 0 ? 0.6 : 2)));
    r.gone += r.v * dt;
    if (r.gone >= C.dist && !r.done) r.done = C.time;
    return r.v * dt;
  }
  end() {}
  hud() {
    const s = this.strip,
      grid = this.C.mode === 'grid';
    if (this.C.mode === 'done') return null;
    const band = grid ? LAUNCH : SHIFT;
    return {
      x: s.x,
      perfect: band.perfect,
      good: band.good,
      hot: !s.last && within(s.x, band.perfect),
      word: s.wordT > 0 ? s.word : grid ? 'Hold the needle in the green' : s.last ? 'Last gear' : '',
      how: s.wordT > 0 ? s.how : '',
      gear: this.C.body.gear,
    };
  }
}
