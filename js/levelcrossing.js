// A level crossing with a late train of two carriages, pure (Node too): when the bell rings, how far down the bars are, where the
// train is, who must wait. What it looks like: js/districts/tama-rail.js. Rules:
// - The bell and the lamps come first, the bars start down 4 s later and are down after 7 s, the train is there after 11 s or so.
// - A bar that is down is a wall to whoever comes from outside. Whoever is between the bars, or under one, may always drive out.
// - The train passes only when the bars are down and nobody stands between them. Until then it stops short and waits; if that
//   takes long, the bars go up again until the crossing is clear.
import { clamp } from './kit.js';

export const GATE = 5.6, // from the middle of the track to a bar, along the road
  CLEAR = 5.45, // who reaches further in than this is in the way
  RUN = 430, // the train comes out of the hill this far from the road, and goes into the other one
  CARS = 2,
  LONG = 18.4, // one carriage with its coupling
  SPEED = 15,
  SOFT = 1.6; // how hard it brakes and pulls away
const DROP = 4, // seconds of bell before the bars move
  FALL = 3, // and how long they take
  STOP = -13, // where its nose waits, metres from the middle of the road
  WARN = 11 * SPEED; // how far from the road its nose is when the bell begins

export class Crossing {
  /** at: s of the middle of the track on the road */
  constructor(at) {
    this.at = at;
    this.way = 1; // which way along its track the next train goes
    this.reset();
  }
  /** Nothing about: bars up, no train */
  reset() {
    this.train = false;
    this.u = -RUN; // the train's nose along the track, in its own direction, 0 in the middle of the road
    this.v = 0;
    this.lit = 0; // seconds since the bell began, 0 when silent
    this.down = 0; // how far down the bars are, 0 to 1
    this.sure = false; // the way is clear and stays so: the train runs through
    this.wait = 0;
    this.rest = 0; // the bars are up again although a train is waiting
    this.inside = [false, false]; // per bar (below, above): the player's car is under it or between the two
    this.was = null;
  }
  /** Send a train, if none is about */
  call(u = -RUN) {
    if (this.train) return false;
    this.train = true;
    this.way = -this.way;
    this.u = u;
    this.v = SPEED;
    return true;
  }
  /** For the film of an event (js/replay.js): what stood where, written down and shown again */
  film(v) {
    v.xon = this.train ? 1 : 0;
    v.xway = this.way;
    v.xu = this.u;
    v.xlit = this.lit;
    v.xdown = this.down;
  }
  shown(v) {
    this.train = v.xon > 0.5;
    this.way = v.xway;
    this.u = v.xu;
    this.lit = v.xlit;
    this.down = v.xdown;
  }
  /** Can nobody drive in any more? */
  get shut() {
    return this.down > 0.55;
  }
  /** The tail of the train, along its track */
  get tail() {
    return this.u - CARS * LONG;
  }
  /** me: {s, fore, aft} the player's car on this road, its middle and how far it reaches to higher and lower s, or null.
   *  others: [[s, half its length]...] */
  step(dt, me, others = []) {
    if (me && this.was != null && Math.abs(me.s - this.was) > 40) this.reset(); // put somewhere else: start afresh
    this.was = me ? me.s : null;
    const a = this.at;
    this.watch(me);
    const inWay = (lo, hi) => hi > a - CLEAR && lo < a + CLEAR;
    let busy = !!me && inWay(me.s - me.aft, me.s + me.fore);
    for (const [s, h] of others) if (inWay(s - h, s + h)) busy = true;
    this.busy = busy;
    if (this.train) {
      if (this.u > -WARN && this.tail < 4 && !this.rest) this.lit += dt;
      if (this.shut && !busy && !this.sure) this.sure = true;
      // up to the road: only when it is sure of it
      const room = STOP - this.u;
      let want = SPEED;
      if (!this.sure && this.u <= STOP + 0.01) want = Math.min(SPEED, Math.sqrt(Math.max(0, 2 * SOFT * (room - 0.3))));
      this.v += clamp(want - this.v, -2.6 * dt, SOFT * dt);
      if (!this.sure && this.u <= STOP) this.v = Math.min(this.v, Math.max(0, room) / dt);
      this.u += this.v * dt;
      if (!this.sure && this.v < 0.3 && this.u > STOP - 3) {
        this.wait += dt;
        if (this.rest) {
          // open again: when nobody has been on the track for a moment the bell starts anew
          this.rest = busy ? 1.5 : this.rest - dt;
          if (this.rest <= 0) ((this.rest = 0), (this.wait = 0), (this.lit = 1e-3));
        } else if (this.wait > 10) ((this.rest = 1.5), (this.lit = 0));
      }
      if (this.tail >= 4) this.lit = 0;
      if (this.tail > RUN) {
        const { way, inside, was, down } = this;
        this.reset();
        Object.assign(this, { way, inside, was, down });
      }
    }
    const want = this.lit > DROP && this.tail < 4 ? 1 : 0;
    this.down = clamp(this.down + (want ? dt : -dt) / FALL, 0, 1);
  }
  /** Which bars the player's car is past, or under */
  watch(me) {
    for (const k of [0, 1]) {
      if (!me) {
        this.inside[k] = false;
        continue;
      }
      const g = this.at + (k ? GATE : -GATE),
        across = me.s - me.aft < g && me.s + me.fore > g,
        between = Math.abs(me.s - this.at) < GATE;
      // under it while it may still be passed, or on the way out: it lets the car go. Clear of it on the outside: a wall again
      if (between || (across && !this.shut)) this.inside[k] = true;
      else if (!across) this.inside[k] = false;
    }
  }
  /** Push a car (js/drive.js) back that has run into a bar from outside. Returns the hit, or null */
  walls(b) {
    if (!this.shut || Math.abs(b.s - this.at) > 14) return null;
    this.watch({ s: b.s, fore: b.reach(1, 0), aft: b.reach(-1, 0) });
    let hit = null;
    for (const k of [0, 1]) {
      if (this.inside[k]) continue;
      const g = this.at + (k ? GATE : -GATE),
        out = k ? 1 : -1, // the side it must stay on
        deep = (g - b.s) * out + b.reach(-out, 0);
      if (deep <= 0 || (b.s - this.at) * out < 0) continue;
      b.s += out * deep;
      const h = b.touch(-out, 0);
      if (h && (!hit || h.v > hit.v)) hit = h;
    }
    return hit;
  }
  /** Metres a car of the traffic at s, driving dir, has left to the line where it must stop now, or null. half: half its length */
  halt(s, dir, half, v) {
    if (!this.lit && !this.shut) return null;
    const left = (this.at - dir * (GATE + 2.4) - s) * dir - half;
    if (left < -1.5 || left > 160) return null;
    // still able to get through before the bars: goes on, as people do, only when it could not stop in time
    if (!this.shut && left < (v * v) / 9) return null;
    return Math.max(0, left);
  }
}
