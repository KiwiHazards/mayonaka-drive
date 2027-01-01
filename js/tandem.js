// Drifting for two: first a rival slides ahead and you follow, then you lead and he follows. Points for being close at the same angle.
// He drives a recorded run (js/tandemruns.js, made by tools/tandem.mjs), a little faster or slower so that he stays near. He never crashes, but you can damage his car (js/takedown.js).
// `points` and `Partner` are pure data and maths (Node too); `Tandem` puts him in the game as `camp.duo`.
import { clamp, lean } from './kit.js';
import { ROAD } from './net.js';
import { HULL, box } from './crash.js';
import { cool } from './harm.js';
import { RIVALS, specOf } from './career.js';
import { unpack, sample, RATE } from './ghost.js';
import { RUNS } from './tandemruns.js';

export const NEAR = 2, // metres between the cars that count as perfect
  FAR = 13, // and from here on it is not a tandem any more
  SLIDE = 9, // degrees that count as a slide
  SORE = 2.5, // seconds without points after a touch
  COST = 100, // and points lost by it
  LEADING = 0.5, // what a second is worth while you lead: keeping close is his job then
  SPAN = 8.8; // metres from the middle of one car to the middle of the other, as he likes it
const DEG = 180 / Math.PI,
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** Points a second. mine, his: slide angles in degrees, + to one side and - to the other. gap: metres between the cars. */
export function points({ mine, his, gap, v, touching, leading }) {
  if (touching || v < 7 || Math.abs(mine) < SLIDE || Math.abs(his) < SLIDE || mine * his < 0) return 0;
  const near = clamp((FAR - gap) / (FAR - NEAR), 0, 1),
    alike = 1 - clamp((Math.abs(mine - his) - 8) / 30, 0, 1);
  return 100 * near * alike * (leading ? LEADING : 1);
}

/** His pace: as much slower or faster round a bend as the grip of your car allows. mine, his: specOf() */
export const paceFor = (mine, his) => clamp(Math.sqrt(mine.grip / his.grip), 0.78, 1.12) * 0.98;

/** The other car on its recorded run. All in road space; dir 1 up the road, -1 down it. */
export class Partner {
  /** run: {text, dir}. swap: where he lets you by, metres along the road. aside: the side of the road he moves to for it, -1 left, 1 right */
  constructor(run, R, { swap, aside, len = 4.4, pace = 1 }) {
    this.K = unpack(run.text);
    this.R = R; // {path, half}
    this.dir = run.dir;
    this.swap = swap;
    this.aside = aside;
    this.len = len;
    this.pace = pace; // how fast he drives it, for the car you came in
    this.worn = 1; // and what is left of that in a damaged car
    this.end = this.K.t[this.K.n - 1];
    this.o = {};
    this.p = {};
    this.reset();
  }
  reset() {
    Object.assign(this, { T: 0, rate: 0, part: 'lead', ease: 1, off: 0, s: 0, lat: 0, psi: 0, v: 0, vl: 0, slide: 0, brake: 0, waited: 0 });
    this.pose(0);
  }
  pose(dt) {
    const { K, o, p, dir } = this,
      a = sample(K, this.T, o),
      b = sample(K, Math.min(this.end, this.T + 1.5), p);
    let ds = (b.s - a.s) * (1 - this.R.path.curve(a.s) * a.lat),
      dl = b.lat - a.lat;
    if (Math.hypot(ds, dl) < 0.02) [ds, dl] = [dir, 0];
    const way = Math.atan2(dl, ds);
    this.tape = (Math.hypot(ds, dl) * RATE) / 1.5; // how fast the recorded car goes here
    const lat = a.lat + this.off,
      was = this.lat;
    this.s = a.s;
    this.lat = clamp(lat, -this.R.half(a.s, -1) + 1.1, this.R.half(a.s, 1) - 1.1);
    this.v = this.tape * this.rate;
    this.vl = dt > 0 ? clamp((this.lat - was) / dt, -8, 8) : 0;
    this.slide = wrap(way - a.psi) * this.ease;
    this.psi = way - this.slide;
    this.brake = a.brake;
  }
  /** me: {s, v, len}: the player, v along the road the way both go. Returns metres he is ahead, middle to middle */
  step(dt, me) {
    const { dir } = this,
      ahead = (this.s - me.s) * dir,
      long = (this.len + me.len) / 2,
      tape = Math.max(this.tape, 4),
      { pace } = this;
    let want;
    if (this.part === 'lead') {
      // he keeps his own pace: who hangs back sees him go, and only one who is lost is waited for
      want = pace * clamp(1 + (SPAN - ahead) * 0.05, 0.86 - clamp((ahead - 28) / 60, 0, 0.26), 1.12);
      if ((this.s - this.swap) * dir >= 0) this.part = 'wait';
    } else if (this.part === 'wait') {
      // out of the slide, over to the side and slower, until you are past
      want = clamp(Math.min(0.62, (me.v * 0.8) / tape), 0.35, 0.62);
      this.waited += dt;
      if (ahead < -long - 1.2) this.part = 'follow';
    } else {
      want = clamp(1 - (SPAN + ahead) * 0.07, 0, 1.3);
      // never into your boot: he can always stop in the room there is
      want = Math.min(want, Math.max(0, me.v + (-ahead - long - 1.2) * 1.6) / tape);
      if (ahead > -long) want = 0;
    }
    want *= this.worn;
    const wide = this.part === 'wait',
      to = wide ? this.aside * (this.R.half(this.s, this.aside) - 1.25) - this.o.lat : 0;
    this.off += (to - this.off) * (1 - Math.exp(-dt * (wide ? 2.2 : 1.1)));
    this.ease += ((wide ? 0 : clamp(this.v / 5, 0, 1)) - this.ease) * (1 - Math.exp(-dt * (wide ? 3 : 2)));
    this.rate += (want - this.rate) * (1 - Math.exp(-dt * (want < this.rate ? 5 : 2.5)));
    this.T = Math.min(this.end, this.T + dt * RATE * this.rate);
    this.pose(dt);
    return (this.s - me.s) * dir;
  }
}

export class Tandem {
  constructor(camp, ev) {
    const who = RIVALS[ev.lead],
      R = ROAD[ev.road],
      [length, width, off] = HULL[who.car];
    this.camp = camp;
    this.ev = ev;
    this.R = R;
    this.r = { id: ev.lead, ...who };
    this.him = new Partner(RUNS[ev.id], R, {
      ...ev.swap,
      len: length,
      pace: paceFor(camp.body.spec, specOf(who.car, {})) * (ev.pace || 1),
    });
    this.size = { len: length, wid: width, off };
    // what js/takedown.js wants to know of him, and the damage
    this.foe = { r: this.r, len: length, wid: width, dir: this.him.dir };
    camp.takedown.ready(this.foe, ev);
    this.o = camp.poolCar(who.car); // the car he learned this road in
    this.o.setLook(who.look || {});
    this.o.setParts(camp.career.rivalParts());
    this.o.group.visible = true;
    this.score = 0;
    this.sore = 0;
    this.touches = 0;
    this.lost = 0; // seconds in front of him while he leads
    this.gap = 0;
    this.said = null;
    this.me = { s: 0, v: 0, len: 0 };
  }
  leave() {
    this.o.group.visible = false;
  }
  /** The player has been put back on the road */
  reset() {
    this.sore = SORE;
  }
  say(part) {
    if (this.said === part) return;
    this.said = part;
    const name = this.r.name.split(' ')[0];
    this.camp.E.pop({ lead: `Follow ${name}'s slide`, wait: 'Now pass and lead', follow: `You lead. ${name} follows` }[part], 'good');
  }
  /** One step, in place of `race` in campaign.js */
  step(dt, run) {
    const { camp, him, me, size } = this,
      { S, fx } = camp.E,
      b = camp.body,
      { dir } = him;
    camp.draft = 0;
    me.s = b.s;
    me.v = b.along() * dir;
    me.len = b.length;
    cool(this.foe.harm, dt);
    him.worn = this.foe.harm.pace;
    const ahead = run ? him.step(dt, me) : (him.s - b.s) * dir;
    if (camp.mode === 'run') this.say(him.part);
    if (him.part === 'lead' && ahead < -4 && run) this.lost += dt;
    if (this.lost > 1.5) {
      this.lost = -6;
      camp.E.pop(`Stay behind ${this.r.name.split(' ')[0]} for now`, 'warn');
    }
    // you can touch him and he does not give way; what he hears of it he keeps to himself
    Object.assign(box, {
      s: him.s,
      lat: him.lat,
      psi: him.psi,
      v: him.v * dir,
      vl: him.vl,
      r: 0,
      len: size.len,
      wid: size.wid,
      off: size.off,
      mass: 9000,
    });
    const at = box.s,
      hit = camp.bump(box, dt, this.foe);
    if (hit || box.s !== at) {
      if (this.sore <= SORE - 0.3) {
        this.touches++;
        this.score = Math.max(0, this.score - COST);
      }
      this.sore = SORE;
    } else this.sore = Math.max(0, this.sore - dt);
    // a slide the other way round counts as no slide at all
    this.gap = Math.max(0, Math.hypot(him.s - b.s, him.lat - b.lat) - (size.len + b.length) / 2);
    const order = him.part === 'lead' ? ahead > -1 : him.part === 'follow' && ahead < 1;
    this.rate = order
      ? points({
          mine: b.beta * DEG,
          his: him.slide * DEG,
          gap: this.gap,
          v: b.u > 0 ? b.speed : 0,
          touching: this.sore > 0,
          leading: him.part === 'follow',
        })
      : 0;
    if (camp.mode === 'run') {
      this.score += this.rate * dt;
      camp.score = this.score;
      if (this.rate > 45) camp.feat('Tandem', this.rate * 0.5 * dt, false);
    }
    this.draw(dt, S, fx);
    if (camp.mode !== 'run') return;
    if (this.foe.harm.out) return camp.end(false, 'Their car is wrecked'); // nobody left to slide with: the points so far count
    camp.rules(dt);
  }
  draw(dt, S, fx) {
    const { him, o, R } = this,
      { path } = R,
      p = path.at(him.s),
      g = o.group,
      k = path.curve(him.s) * him.dir,
      slip = Math.abs(him.slide);
    g.visible = true;
    g.position.set(p.x + Math.cos(p.a) * him.lat, p.y, p.z + Math.sin(p.a) * him.lat);
    g.rotation.set(0, -p.a - him.psi, 0);
    lean(g, path, him.s, him.lat, him.psi);
    g.updateMatrixWorld(true);
    o.update({
      dt,
      t: S.t,
      speed: him.v,
      steer: clamp(k * 14 + him.slide * 1.4, -1, 1),
      brake: him.brake || him.rate < 0.5 ? 1 : 0,
      lights: true,
      rain: S.rain,
      pitch: 0,
      roll: 0,
      indicator: 0,
    });
    fx.car(
      this.r.id,
      {
        m: g.matrixWorld,
        specs: o.specs,
        speed: him.v,
        slip: clamp(slip * 1.7 - 0.1, 0, 0.75),
        lock: 0,
        throttle: him.brake ? 0 : 1,
        brake: him.brake,
        nitro: 0,
        shift: false,
        rain: S.rain,
        tun: S.tun,
        player: false,
      },
      dt,
    );
  }
  /** For the line under the clock: + when you are in front */
  get hud() {
    return { name: this.r.name, gap: -Math.sign(this.him.s * this.him.dir - this.camp.body.s * this.him.dir) * this.gap };
  }
  get mark() {
    return { road: this.ev.road, s: this.him.s, lat: this.him.lat };
  }
}
