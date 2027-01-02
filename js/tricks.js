// Spins and whips, rules only (Node too): what the car did with its tail, read off how it turned. js/chains.js owns one of these and hands on
// what it calls out; free roam and the skill floor count them, races and battles do not (js/campaign.js `wide`).
// Angles are measured, not buttons: how you got the car round is your own affair, but you have to drive out of it.
const { abs, atan2, hypot, sin, cos, sign, PI } = Math,
  DEG = 180 / PI;
export const TURNING = 1.15, // rad/s: from here the car is being thrown round, not driven round
  OUT = 2.6, // seconds to be rolling forwards again after a spin
  ROLL = 3, // m/s that is called driving out of it
  WHIP = [30, 68], // degrees the tail swings out for a whip: less is a wobble, more is a spin
  QUICK = 1.8, // seconds for the whole whip
  LOST = 68, // degrees from which everybody thinks you have lost it
  TAIL = 11, // degrees of each swing of a fishtail
  BEAT = 2.2, // seconds between two of them
  DONUT = 540, // degrees on the throttle, on the spot
  TIGHT = 9, // m/s at most in a donut
  REST = 5; // seconds between two of a kind
/** What a rewind takes back: numbers only */
export const KEPT = [
  'on',
  'turn',
  'from',
  'peak',
  'calm',
  'wait',
  'out',
  'most',
  'fell',
  'rose',
  'side',
  'swings',
  'last',
  'beat',
  'tight',
  'still',
  'gone',
  'sharp',
];
const KINDS = ['Tail whip', 'Fishtail', 'Handbrake turn', 'J-turn', '360', '720', 'Donut', 'Spinout save'];

export class Tricks {
  constructor(tell) {
    this.tell = tell;
    this.reset();
  }
  reset() {
    this.on = this.turn = this.from = this.peak = this.calm = 0; // the spin that is on: degrees so far, speed it began with (negative: in reverse)
    this.wait = this.out = 0; // it is over: seconds left to drive away, and the degrees it had
    this.most = this.rose = 0; // the swing that is on: its greatest angle, and seconds since it began
    this.fell = 0; // degrees turned since the tail passed LOST, with this.gone seconds on the clock
    this.gone = 0;
    this.side = this.last = this.swings = this.beat = 0; // last: the side of the swing before
    this.tight = this.still = 0;
    this.sharp = 0; // degrees of slide now, for js/chains.js
    this.rest = {};
  }
  touched() {
    const { rest } = this;
    this.reset();
    this.rest = rest;
  }
  say(name, pts) {
    if (this.rest[name] > 0) return;
    this.rest[name] = REST;
    this.tell(name, pts, true);
  }
  /** How far along the trick `name` is, 0 to 1, for the card of the skill floor */
  part(name) {
    const a = abs(this.on ? this.turn : this.wait > 0 ? this.out : 0);
    if (name === '360') return a / 330;
    if (name === '720') return a / 660;
    if (name === 'Handbrake turn' || name === 'J-turn') return a / 150;
    if (name === 'Donut') return this.tight / DONUT;
    if (name === 'Fishtail') return this.swings / 3;
    return 0;
  }
  /** b: {u, w, r} of the car (js/drive.js), gas 0 to 1, hand: is the handbrake held */
  step(dt, b, gas, hand) {
    for (const k of KINDS) if (this.rest[k] > 0) this.rest[k] -= dt;
    const v = hypot(b.u, b.w),
      slip = v > 2 ? atan2(b.w, b.u) * DEG : 0, // where it goes, seen from the nose: 180 is backwards
      a = abs(slip),
      spin = b.r * dt * DEG;
    this.sharp = v > 8 && a < 100 ? a : 0;
    this.spins(dt, b, v, a, spin);
    this.whips(dt, b, v, slip, a, spin);
    // on the spot with the throttle open: a turn and a half
    if (!hand && gas > 0.5 && abs(b.r) > 1 && v < TIGHT) {
      this.tight = sign(b.r) === this.still || !this.still ? this.tight + abs(spin) : 0;
      this.still = sign(b.r);
      if (this.tight >= DONUT) {
        this.say('Donut', 400);
        this.tight = 0;
        this.touched(); // it is not a 360 as well
      }
    } else this.tight = Math.max(0, this.tight - dt * 400);
    if (!this.tight) this.still = 0;
  }
  spins(dt, b, v, a, spin) {
    const fast = abs(b.r) > TURNING;
    if (!this.on && fast && v > 5) {
      // one spin straight into the next is one
      this.turn = this.wait > 0 && sign(this.out) === sign(b.r) ? this.out : 0;
      if (!this.turn) ((this.from = b.u), (this.peak = 0));
      this.on = 1;
      this.calm = this.wait = 0;
    }
    if (this.on) {
      this.turn += spin;
      this.peak = Math.max(this.peak, a);
      this.calm = fast ? 0 : this.calm + dt;
      if (this.calm > 0.3) {
        this.on = 0;
        this.out = this.turn;
        this.wait = OUT;
      }
    } else if (this.wait > 0) {
      this.wait -= dt;
      this.out += spin;
      if (b.u > ROLL && a < 30) {
        this.wait = 0;
        const n = abs(this.out);
        if (n >= 640) this.say('720', 1000);
        else if (n >= 310) this.say('360', 600);
        else if (n >= 140 && n <= 230 && this.from < -4) this.say('J-turn', 500);
        else if (n >= 140 && n <= 230 && this.from > 8 && this.peak > 100) this.say('Handbrake turn', 300);
      }
    }
  }
  whips(dt, b, v, slip, a, spin) {
    // beyond saving, and saved
    const round = abs(this.on ? this.turn : this.wait > 0 ? this.out : 0) > 140; // all the way round is not saved
    if (!this.gone && !round && a > LOST && a < 120 && v > 8 && b.u > -4) ((this.gone = 1e-6), (this.fell = 0));
    if (this.gone) {
      this.gone += dt;
      this.fell += spin;
      if (round || a > 125 || this.gone > 2.6 || v < 5) this.gone = 0;
      else if (a < 16 && b.u > 6) {
        this.gone = 0;
        this.say('Spinout save', 450);
      }
    }
    const way = v > 7 && b.u > 0 && a > 10 ? sign(slip) : 0;
    this.beat += dt;
    if (way !== this.side) {
      // the swing is over: out and straight again, or across to the other side
      if (this.side && this.most >= WHIP[0] && this.most <= WHIP[1] && this.rose <= QUICK && b.u > 7) this.say('Tail whip', 250);
      this.side = way;
      this.most = this.rose = 0;
    }
    if (way) {
      this.rose += dt;
      const was = this.most;
      this.most = Math.max(was, a);
      if (was < TAIL && this.most >= TAIL) {
        // the next of a row is the one to the other side
        this.swings = this.beat < BEAT && way === -this.last ? this.swings + 1 : 1;
        this.last = way;
        this.beat = 0;
        if (this.swings >= 3) ((this.swings = 0), this.say('Fishtail', 350));
      }
    }
    if (this.beat > BEAT) this.swings = 0;
  }
}
