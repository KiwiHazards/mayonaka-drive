// The small train beside the coast road (js/shonan.js), pure (Node too): two carriages on a single track, up and down between two
// tunnels, a stop at each halt. It draws no chance numbers. On a free drive it comes when somebody drives along the shore and
// keeps him company a little: its speed leans towards his. In an event it runs to a timetable, whatever anybody does.
import { clamp } from './kit.js';

export const CARS = 2,
  LONG = 13; // metres to a carriage
const EASY = 15, // m/s, about as fast as anybody drives here at that hour
  GO = 0.8, // how it gathers speed, and how it brakes
  STOP = 0.95,
  REST = 7, // seconds at a halt
  DOOR = 1.4; // and for its doors to slide
const { abs, min, max, sqrt } = Math;
export class CoastTrain {
  /** len: metres of track between the two ends, where nobody sees it any more. halts: where the middle of the train stands */
  constructor(len, halts) {
    this.len = len;
    this.halts = halts;
    this.reset();
  }
  reset() {
    this.on = false;
    this.way = 1; // towards higher u, or back
    this.u = 0; // the middle of the train
    this.v = 0;
    this.rest = 0;
    this.doors = 0;
    this.past = -1; // the last halt it has served
    this.idle = 0; // seconds since the last one was gone
    this.guard = null; // metres to where it must wait at a level crossing that is not clear yet, or null
  }
  /** One sets out from its tunnel, way 1 from the low end */
  call(way) {
    if (this.on) return false;
    this.reset();
    this.on = true;
    this.way = way;
    this.u = way > 0 ? 0 : this.len;
    this.v = EASY;
    return true;
  }
  /** The next halt ahead: metres to where it stands, or null */
  ahead() {
    let best = null;
    this.halts.forEach((h, i) => {
      const d = (h - this.u) * this.way;
      if (i !== this.past && d > -0.3 && (!best || d < best[1])) best = [i, d];
    });
    return best;
  }
  /** beside: the speed of somebody driving next to it the same way, or null */
  step(dt, beside = null) {
    if (!this.on) {
      this.idle += dt;
      return;
    }
    if (this.rest > 0) {
      this.rest -= dt;
      const t = min(REST - this.rest, this.rest);
      this.doors = clamp((t - 0.6) / DOOR, 0, 1);
      if (this.rest <= 0) this.rest = this.doors = 0;
      return;
    }
    const cruise = beside == null ? EASY : clamp(beside, EASY - 3, EASY + 8),
      next = this.ahead();
    let want = cruise;
    if (next) want = min(want, sqrt(max(0, 2 * STOP * (next[1] - 0.05))));
    if (this.guard != null) want = min(want, sqrt(2 * STOP * max(0, this.guard - 0.4)));
    this.v += clamp(want - this.v, -STOP * 1.6 * dt, GO * dt);
    this.v = max(this.v, next && next[1] < 1 ? 0.12 : 0);
    this.u += this.v * this.way * dt;
    if (next && abs(next[1]) < 0.12 && this.v < 0.6) {
      this.v = 0;
      this.rest = REST;
      this.past = next[0];
    }
    if ((this.way > 0 && this.u > this.len) || (this.way < 0 && this.u < 0)) {
      this.reset();
    }
  }
  /** On a timetable: t seconds before it stands at place `to`, coming from the low end without a stop */
  due(to, t) {
    const brake = EASY / STOP, // seconds
      room = (EASY * brake) / 2;
    this.on = true;
    this.way = 1;
    this.past = -1;
    if (t <= 0) {
      this.v = 0;
      this.u = to;
      this.doors = clamp((-t - 0.6) / DOOR, 0, 1);
    } else if (t < brake) {
      this.v = STOP * t;
      this.u = to - (this.v * t) / 2;
      this.doors = 0;
    } else {
      this.v = EASY;
      this.u = to - room - EASY * (t - brake);
      this.doors = 0;
    }
    if (this.u < 0) this.on = false;
  }
  // ---------- in a film (js/replay.js), by the same names as the train at the level crossing
  film(v) {
    v.xon = this.on ? 1 : 0;
    v.xway = this.way;
    v.xu = this.u;
    v.xlit = this.v;
    v.xdown = this.doors;
  }
  shown(v) {
    this.on = v.xon > 0.5;
    this.way = v.xway < 0 ? -1 : 1;
    this.u = v.xu;
    this.v = v.xlit;
    this.doors = v.xdown;
  }
}
