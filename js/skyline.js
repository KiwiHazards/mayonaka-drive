// The way between the Shonan coast and Mt Kurokami, pure data and maths (Node too): a side road leaves the coast over the railway
// and into the hill, another leaves the snow by the weather station and goes down into a tunnel, and in that tunnel the world
// changes. With it the roads of the big map close to one loop. Both halves are turn-offs (js/turnoff.js); the one on the mountain is
// laid the other way round, so that its tunnel is the other one's end. Metres grow from the sea up to the mountain on both.
// Where it crosses the railway: a level crossing for the small train (js/coasttrain.js). What it looks like: js/districts/skyline.js
import { clamp } from './kit.js';
import { TUN } from './road.js';
import { turnoff, LEAD } from './turnoff.js';
import * as shonan from './shonan.js';
import * as kurokami from './kurokami.js';
import { LONG } from './coasttrain.js';

const { abs, max } = Math;
/** From the coast: level over the track, then up into the hill */
export const SEASIDE = turnoff({
  main: shonan.road,
  at: shonan.PLACE.mountain,
  side: 1,
  wide: shonan.HALF + 0.4,
  out: 124,
  climb: 0.07,
  round: 8,
  level: 17,
  swing: true,
});
/** From the mountain: to the left, down into a cutting */
export const SNOWSIDE = turnoff({
  main: kurokami.road,
  at: kurokami.PLACE.coast,
  side: -1,
  wide: kurokami.HALF,
  out: 112,
  climb: -0.035,
  flip: true,
  swing: true,
});
/** Snow lies on it as on the road it leaves, until the tunnel */
SNOWSIDE.snow = s => kurokami.SLIP * clamp((SNOWSIDE.out + 6 - SNOWSIDE.metres(s)) / 24, 0, 1);

// ---------------------------------------------------------------- how far it is to the change of world (js/worlds.js)
const UP = SEASIDE.len - TUN / 2,
  toward = (at, s, face) => (at - s) * face > -30;
/** From the coast up to the mountain */
export const mountainwards = (id, s, face) => {
  const there = id === 'skyline' ? face > 0 : toward(SEASIDE.at, s, face);
  if (there) kurokami.road.expect(SNOWSIDE.at); // that end of the mountain first
  return { d: id === 'skyline' ? UP - s : abs(SEASIDE.at - s) + UP - LEAD, toward: there };
};
/** And down to the coast */
export const seawards = (id, s, face) => {
  const there = id === 'shonan-way' ? face < 0 : toward(SNOWSIDE.at, s, face);
  if (there) shonan.road.expect(SEASIDE.at);
  return { d: id === 'shonan-way' ? s - TUN / 2 : abs(SNOWSIDE.at - s) + SNOWSIDE.mouth - TUN / 2, toward: there };
};

// ---------------------------------------------------------------- the level crossing
export const BARS = [8.4, 14.7], // metres out from the middle of the coast road to the two bars
  U0 = shonan.TRACK.u(SEASIDE.at); // where along the track it is crossed
const BELL = 4, // seconds of bell before the bars move
  FALL = 3, // and how long they take
  STOP = 0.95, // how hard the train brakes (js/coasttrain.js)
  STAND = 7, // metres before the middle of the crossing where its nose waits
  TRACK = [shonan.BESIDE - 2.1, shonan.BESIDE + 2.1]; // who reaches in here is in the way
/** Rules: the bell rings early enough for the bars to be down before the train would have to brake. A bar that is down is a wall to
 *  whoever comes from outside; whoever is between the two may always drive out. The train passes only when nobody is there. */
class SeaCrossing {
  constructor(train) {
    this.train = train;
    this.reset();
  }
  reset() {
    this.lit = 0; // seconds since the bell began, 0 when silent
    this.down = 0; // how far down the bars are, 0 to 1
    this.sure = false; // shut and clear: the train runs through
    this.inside = [false, false]; // per bar (towards the sea, towards the hill): the player's car is past it from within, or under it
  }
  /** Can nobody drive in any more? */
  get shut() {
    return this.down > 0.55;
  }
  /** Metres from the train's nose to the middle of the crossing, negative past it; and from its tail */
  nose() {
    return (U0 - this.train.u) * this.train.way - LONG;
  }
  tail() {
    return (U0 - this.train.u) * this.train.way + LONG;
  }
  /** me: how far out the player's car reaches, [least, middle, most], or null when it is nowhere near */
  step(dt, me) {
    const { train } = this,
      v = max(train.v, 5),
      d = this.nose(),
      due = train.on && !train.rest && d < v * (BELL + FALL + 0.6) + (v * v) / (2 * STOP) + STAND && this.tail() > -4;
    this.watch(me);
    this.lit = due ? this.lit + dt : 0;
    this.down = clamp(this.down + (this.lit > BELL ? dt : -dt) / FALL, 0, 1);
    const busy = !!me && me[2] > TRACK[0] && me[0] < TRACK[1];
    if (!due) this.sure = false;
    else if (this.shut && !busy) this.sure = true;
    train.guard = due && !this.sure && d > 0 ? max(0, d - STAND) : null;
  }
  /** In an event the train keeps its timetable and nobody gets here: the bars go by where it is, so that a film shows the same */
  follow() {
    const { train } = this,
      t = this.nose() / 15,
      past = -this.tail() / 15;
    this.lit = train.on && t < 15 && past < 0.3 ? 15.01 - t : 0;
    this.down = !train.on ? 0 : past > 0.3 ? clamp(1 - (past - 0.3) / FALL, 0, 1) : clamp((15 - BELL - t) / FALL, 0, 1);
  }
  watch(me) {
    BARS.forEach((b, k) => {
      if (!me) return void (this.inside[k] = false);
      const across = me[0] < b && me[2] > b,
        between = me[1] > BARS[0] && me[1] < BARS[1];
      if (between || (across && !this.shut)) this.inside[k] = true;
      else if (!across) this.inside[k] = false;
    });
  }
  /** For js/turnoff.js: the car against a bar that is down. d: metres out; (nx, ny): the way out from the main road in its own metres */
  walls(d, nx, ny, b, meet) {
    if (!this.shut || d > BARS[1] + 14) return;
    const far = b.reach(nx, ny),
      near = b.reach(-nx, -ny);
    this.watch([d - near, d, d + far]);
    if (!this.inside[0] && d < BARS[0]) meet(d + far - BARS[0], nx, ny);
    else if (!this.inside[1] && d > BARS[1]) meet(BARS[1] - d + near, -nx, -ny);
  }
}
export const crossing = new SeaCrossing(shonan.train);
SEASIDE.bars = (...a) => crossing.walls(...a);
const me = [0, 0, 0];
/** Once a step from the coast road's own (js/shonan.js), before the train moves */
shonan.road.guard = (camp, dt) => {
  const b = camp.body,
    on = camp.road === 'skyline',
    d = on ? SEASIDE.metres(b.s) : abs(b.s - SEASIDE.at) < 24 ? b.lat : null;
  if (camp.ev) return crossing.follow();
  if (d === null || d > 60) return crossing.step(dt, null);
  me[0] = d - (on ? b.reach(-1, 0) : b.reach(0, -1));
  me[1] = d;
  me[2] = d + (on ? b.reach(1, 0) : b.reach(0, 1));
  crossing.step(dt, me);
};
