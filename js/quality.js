// Picture quality that follows the machine, down and up again, and the battery saver. No page or renderer in here:
// main.js gives it the time of each frame and puts quality.level on the pipeline. tools/quality.mjs feeds it made-up times.

export const MODES = ['auto', 'high', 'low'];
/** The lowest picture each mode of the game may fall to. Casual mode keeps the four levels it always had. */
export const MOST = { casual: 3, camp: 5 };
/** Whatever a level sets on the pipeline besides its number goes here, one object for each level 0 to 5 with the same
 *  names in all of them (for instance {reflect: 1, lod: 1}). The level itself is read by resize() and render(). */
// lod and reflect act in the campaign only (render.js): 1 cannot be seen, 2 gives up a little far off.
// shadow: shadows from the headlamps (js/headshadow.js), 2 the full map, 1 half its size, 0 none.
export const PER_LEVEL = [
  { lod: 1, reflect: 1, shadow: 2 },
  { lod: 1, reflect: 1, shadow: 1 },
  { lod: 1, reflect: 1, shadow: 1 },
  { lod: 1, reflect: 2, shadow: 1 },
  { lod: 2, reflect: 2, shadow: 0 },
  { lod: 2, reflect: 2, shadow: 0 },
];
export const apply = (pipe, level) => Object.assign(pipe, PER_LEVEL[level], { level });

const KEY = 'mayonaka.quality',
  RATES = [60, 90, 120, 144, 165, 240],
  SLOW = 0.026, // seconds: a frame longer than this is slow, whatever the screen
  DOWN_AFTER = 2.5, // seconds of slow frames
  ROOM = 8, // seconds of frames on the beat before the first try upwards
  MOST_WAIT = 600;

export class Quality {
  /** start: the level this kind of machine begins at, which is also the best that Auto goes back to */
  constructor({ start = 0, storage = true } = {}) {
    this.start = start;
    this.storage = storage;
    this.mode = 'auto';
    this.saver = false;
    this.hz = 60;
    this.beats = [];
    this.most = MOST.casual;
    this.load();
    this.restart(start);
  }
  load() {
    if (!this.storage) return;
    try {
      const o = JSON.parse(localStorage.getItem(KEY));
      if (MODES.includes(o?.q)) this.mode = o.q;
      this.saver = o?.saver === true;
    } catch {}
  }
  save() {
    if (!this.storage) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ q: this.mode, saver: this.saver }));
    } catch {}
  }
  /** Forget what has been learnt (a new look, a new setting). level: where Auto carries on from */
  restart(level = this.start) {
    this.level = this.mode === 'high' ? 0 : this.mode === 'low' ? this.most : level;
    this.need = Array(6).fill(ROOM); // seconds of room wanted before going up to each level
    this.slow = this.room = this.even = this.quick = 0;
    this.capped = false; // the machine gives a page 30 frames a second and no more, as a phone saving power does
    this.wait = 1;
  }
  set(mode) {
    this.mode = MODES.includes(mode) ? mode : 'auto';
    this.restart();
    this.save();
  }
  setSaver(on) {
    this.saver = !!on;
    this.slow = this.room = 0;
    this.wait = Math.max(this.wait, 1);
    this.save();
  }
  /** Seconds in which nothing counts */
  hold(sec) {
    this.wait = Math.max(this.wait, sec);
    this.slow = this.room = 0;
  }
  /** Every call of the animation loop, drawn or not: ms since the one before. Finds the screen's refresh rate. */
  beat(ms) {
    if (!(ms > 3.5 && ms < 100)) return;
    const b = this.beats;
    b.push(ms);
    if (b.length < 60) return;
    b.sort((x, y) => x - y);
    const f = 1000 / b[9], // one of the quickest, but not the very quickest
      rate = RATES.find(r => Math.abs(f - r) < r * 0.07);
    if (rate > this.hz) this.hz = rate;
    b.length = 0;
  }
  /** The battery saver draws every n-th refresh, as near 30 a second as the screen allows */
  get every() {
    return Math.max(1, Math.round(this.hz / 30));
  }
  /** Is it too soon to draw again? since: ms since the last frame drawn */
  skip(since) {
    return this.saver && since < ((this.every - 0.5) * 1000) / this.hz;
  }
  /** raw: seconds since the last frame drawn. idle: loading, a menu, photo mode, a fade, a hidden tab. camp: campaign mode.
   *  Returns true if the level changed. */
  frame(raw, { idle = false, camp = false } = {}) {
    const was = this.level;
    this.most = camp ? MOST.camp : MOST.casual;
    if (this.mode === 'high') this.level = 0;
    else if (this.mode === 'low') this.level = this.most;
    else if (this.level > this.most) this.level = this.most;
    if (this.mode !== 'auto') return was !== this.level;
    if (idle || !(raw > 0) || raw >= 0.5) this.hold(1);
    else if (this.wait > 0) this.wait -= Math.min(raw, 0.1);
    else this.judge(raw);
    return was !== this.level;
  }
  /** An even 30 a second at the lowest level is not slowness: a poorer picture gains nothing. So go back up, and call 30 enough. */
  thirty(raw) {
    if (this.capped) {
      this.quick = raw < 0.022 ? this.quick + raw : 0;
      if (this.quick < 5) return;
      this.capped = false; // the limit is gone
    } else {
      this.even = this.level === this.most && !this.saver && Math.abs(raw - 1 / 30) < 0.003 ? this.even + raw : 0;
      if (this.even < 4) return;
      this.capped = true;
      this.level = this.start;
      this.hold(0.5);
    }
    this.quick = this.even = 0;
  }
  judge(raw) {
    this.thirty(raw);
    const cap = Math.max(this.saver ? this.every / this.hz : 0, this.capped ? 1 / 30 : 0),
      slowAt = Math.max(SLOW, cap * 1.25),
      roomAt = Math.max(1.12 / this.hz, 0.0187, cap * 1.08);
    if (raw > slowAt) {
      this.slow += Math.min(raw, 0.25); // one long frame is a hitch, not a trend
      this.room = Math.max(0, this.room - Math.min(raw, 0.1) * 5);
      if (this.slow > DOWN_AFTER && this.level < this.most) {
        const from = this.level++;
        this.need[from] = Math.min(this.need[from] * 3, MOST_WAIT); // it failed: longer before it is tried again
        this.hold(0.5);
      }
      return;
    }
    this.slow = Math.max(0, this.slow - raw * 0.7);
    if (raw <= roomAt) this.room += raw;
    else this.room = Math.max(0, this.room - raw * 5);
    if (this.level > this.start && this.room > this.need[this.level - 1]) {
      this.level--;
      this.hold(0.5);
    }
  }
}
