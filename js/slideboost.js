// Slide boost, an option that is off until the player turns it on: hold a slide for 1, 2 or 3 seconds and get a small, medium or
// large push on straightening up cleanly. The rear smoke says how much is ready: mint, amber, pink. Nothing else on the screen.
// The push is a short extra pull along the nose, never past the car's top speed. With the option off nothing here touches the car.
const KEY = 'mayonaka.slideboost';
/** Seconds of sliding for each step */
export const STEPS = [1, 2, 3];
/** The push of each step: pull in m/s2 and how long it lasts, seconds. About 5, 10 and 15 km/h on top of what the engine does */
export const PUSH = [
  { a: 2.5, t: 0.8 },
  { a: 3.7, t: 1 },
  { a: 4.2, t: 1.2 },
];
/** The same push from the skill (js/perks.js `exit`), option or not: m/s2 for all of it. 0.15 is a little less than the first step above */
export const SKILL = 14;
const IN = 0.12, // the push comes on over this long, and leaves over OUT
  OUT = 0.3,
  MIN = 11, // m/s: slower than this is shuffling, not a slide
  SHOW = 0.35; // seconds the smoke keeps the step's colour as the push begins
/** What Rewind keeps (js/rewind.js): everything here that changes the drive */
export const KEPT = { num: ['charge', 'off', 'clean', 'left', 'level', 'sliding'] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The events it works in */
export const boostFits = ev =>
  (ev.type === 'race' || ev.type === 'drift') &&
  !(ev.lead || ev.slip || ev.mail || ev.rise || ev.shadow || ev.drag || (ev.late && !ev.open && !ev.season));

export class SlideBoost {
  constructor(camp) {
    this.camp = camp;
    this.on = false;
    try {
      this.on = localStorage[KEY] === 'on';
    } catch {}
    this.reset();
  }
  /** The player's choice, kept in this browser and never in the save */
  choose(on) {
    this.on = !!on;
    try {
      localStorage[KEY] = on ? 'on' : 'off';
    } catch {}
    this.lose();
  }
  /** A new run of an event, or free roam again */
  reset() {
    this.used = false; // a push was given in this run, so it sets no best (campaign.end)
    this.lose();
  }
  /** A hit, a spin, a stop: what was stored is gone, and so is a push being given */
  lose() {
    this.charge = 0; // seconds of sliding stored
    this.off = 0; // seconds since the slide let go
    this.clean = 0; // seconds the car has run straight since
    this.left = 0; // seconds of push still to come
    this.level = 0; // 1 to 3: the step of that push
    this.sliding = 0;
  }
  /** Free roam, drift events and races against the computer. Nothing where records are compared or somebody is hunted. */
  allowed() {
    const c = this.camp,
      ev = c.ev;
    if (c.mode === 'roam') return !c.battle.on && !c.battle.shut && c.police.state !== 'warn' && c.police.state !== 'chase';
    if (c.mode !== 'run' || !ev || c.job) return false;
    return boostFits(ev);
  }
  /** Steps stored by sliding: 0 to 3 */
  get ready() {
    let n = 0;
    while (n < STEPS.length && this.charge >= STEPS[n] - 1e-6) n++;
    return n;
  }
  /** The colour of the rear smoke: 0 for the usual, else the step ready, or for a moment the step being given */
  get tint() {
    if (this.left > 0 && this.level && PUSH[this.level - 1].t - this.left < SHOW) return this.level;
    return this.sliding ? this.ready : 0;
  }
  /** After the car has moved. inp: what the driver holds; b: the body (js/drive.js) */
  step(dt, inp, b) {
    const more = this.camp.perk?.('exit') || 0; // a skill, in free roam only, and in a chase too
    if (!this.on && !more) return void ((this.charge || this.left) && this.lose());
    const mine = this.on && this.allowed();
    if (!mine && !more) return this.lose();
    const angle = Math.abs(b.beta),
      v = b.speed;
    if (b.u < -2 || angle > 1.2 || b.rev || (b.u < 6 && this.charge > 0)) return this.lose(); // spun, or all but stopped
    this.push(dt, inp, b, angle, mine ? 1 : 0, more * SKILL);
    this.sliding = b.loose > 0.3 && b.u > 0 && v > MIN && angle > (this.charge > 0 ? 0.14 : 0.2) ? 1 : 0;
    if (this.sliding) {
      const was = this.ready,
        rate = (0.6 + 0.4 * clamp((angle - 0.17) / 0.17, 0, 1)) * (0.7 + 0.3 * clamp((v - MIN) / 6, 0, 1));
      // once the wheel is let go a shallow slide is dying: that is the way out, not more of it
      if (b.ease < 0.25 || angle > 0.47) this.charge = Math.min(STEPS[STEPS.length - 1], this.charge + dt * rate);
      this.off = this.clean = 0;
      if (this.ready > was) this.camp.E.P.sfx?.('charge' + this.ready);
    } else if (this.charge > 0) {
      // out of the slide: swinging over to the other side keeps what is stored, running straight gives it
      this.off += dt;
      const straight = angle < 0.11 && Math.abs(b.r) < 0.55 && !inp.hand && !(inp.brake > 0.2);
      this.clean = straight ? this.clean + dt : 0;
      if (this.clean >= 0.18) this.give();
      else if (this.off > 1.6) this.charge = 0;
    }
  }
  give() {
    const n = this.ready;
    this.charge = this.off = this.clean = 0;
    if (!n) return;
    this.level = n;
    this.left = PUSH[n - 1].t;
    this.camp.E.P.sfx?.('boost', 0.6 + 0.2 * n);
    if (this.camp.mode === 'run' && !this.used) {
      this.used = true;
      this.camp.E.pop('Slide boost: no best set this run', 'skill');
    }
  }
  /** The extra pull, along the nose only, so the car keeps its line */
  push(dt, inp, b, angle, own = 1, extra = 0) {
    if (!(this.left > 0)) return;
    // the brakes, the handbrake or a new slide end it
    if (inp.hand || inp.brake > 0.2 || angle > 0.25) return void (this.left = 0);
    const p = PUSH[this.level - 1],
      gone = p.t - this.left,
      k = clamp(Math.min((gone + dt) / IN, this.left / OUT), 0, 1),
      top = b.spec.gears[b.spec.gears.length - 1];
    this.left = Math.max(0, this.left - dt);
    if (inp.gas > 0.3 && b.u < top) b.u = Math.min(top, b.u + (p.a * own + extra) * k * dt);
  }
}
