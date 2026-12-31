// Real handling (実走), a house rule (js/rules.js): what the tyres, brakes and the car's weight do beyond js/drive.js. Off, nothing here
// is asked and the physics are bit for bit what they were. Pure numbers, no DOM and no scene: runs in Node too.
// `camp.real` holds one Real. js/campaign.js hangs it on the player's own body as `body.real` around the step, and null when the rule is off or the
// car is borrowed. `keep` puts every number that changes the drive on the tape of js/rewind.js. What is seen and heard of it: js/real-ui.js.
//   tyres    each of the four has a heat and wears. Cold they hold less, warm best, overheated less again. The road, cornering, slides, locked and
//            spinning wheels warm them; the air and the rain cool them. New ones at every event (a night cup keeps its set) and at the garage
//   brakes   front and rear discs take up what they take out of the car. From `fades` on they give less. Air cools them; so engine braking helps
//   ABS      without it a wheel stops turning when braked past its grip: less braking, no steering in front, no hold at the back
//   traction without its control too much gas spins a wheel, the one with less weight on it first: less push, less hold sideways
//   weight   leans to the outside in a corner by the car's height and width, its share in front by springs and roll bars; and a tyre's grip
//            grows less than its load, so the axle that leans more holds less
import { modelOf } from './finds.js';
import { recordOf } from './carlist.js';

const { abs, min, max, sin, sqrt, exp } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  G = 9.81;

// ---------------------------------------------------------------- the balance
export const AIR = 20, // degrees
  WARM = 78, // a tyre holds best from here
  HOT = 112, // to here
  NEW = 40, // a tyre at the start of an event: the way there has taken the chill off
  LEAST = { cold: 0.085, hot: 0.16, worn: 0.13 }; // of its grip that each can cost, at the very worst
const TOP = 0.015, // what a warm tyre holds beyond the standard one
  SENSE = 0.1, // of its grip a tyre loses at twice its usual load
  ROLL = 0.05, // degrees a second for each m/s, just by rolling
  RUB = 0.8, // and for each m/s it slides under its usual load
  WEAR = 2.4e-4, // of a tyre for each degree a second of that
  FOOT = 1.7, // how much harder than the grip of standard tyres the pedal can press the brakes
  KIN = 0.72, // what a locked wheel still brakes with
  SPUN = 0.82, // and a spinning one pulls with
  DISC = [2, 1.9], // J/kg of car that make a disc a degree hotter, front and rear
  GLOW = [340, 420]; // degrees at which a disc begins to glow, and how many more until it is bright orange
/** Degrees from which brakes give less. Better ones (js/career.js `brake`, 1 to 1.9) stand more */
export const fades = brake => 390 + 250 * (brake - 1);
/** What is left of brakes this hot */
export const fade = (t, brake) => 1 - 0.5 * clamp((t - fades(brake)) / 150, 0, 1);
/** What a tyre holds at this heat, 1 for the standard one of js/drive.js */
export const heatGrip = t =>
  1 +
  TOP -
  (t < WARM ? (LEAST.cold + TOP) * clamp((WARM - t) / (WARM - AIR), 0, 1.15) ** 1.5 : LEAST.hot * clamp((t - HOT) / 75, 0, 1) ** 1.2);
/** And when this much of it is worn away, 0 to 1 */
export const wearGrip = w => 1 - LEAST.worn * w ** 1.4;
/** How brightly a disc glows, 0 to 1 */
export const glow = t => clamp((t - GLOW[0]) / GLOW[1], 0, 1);

/** The numbers of a Real that Rewind keeps, and the lists beside them */
export const KEPT = ['ay', 'foot', 'flare', 'yF', 'yR'];
const LISTS = ['t', 'w', 'l', 's', 'd', 'four'];

export class Real {
  constructor() {
    this.abs = this.tc = true;
    // in the order fl fr rl rr
    this.t = [0, 0, 0, 0]; // degrees
    this.w = [0, 0, 0, 0]; // worn away
    this.l = [0, 0, 0, 0]; // how far locked
    this.s = [0, 0, 0, 0]; // m/s it spins faster than the road
    this.d = [0, 0]; // the discs, degrees
    this.four = [0, 0, 0, 0]; // how much each marks the road and smokes, 0 to 1
    this.n = [1, 1, 1, 1]; // load, newtons
    this.c = [1, 1, 1, 1]; // the most it holds, newtons
    this.got = [0, 0, 0, 0]; // what it pushes or brakes with
    this.kin = [0, 0, 0, 0]; // what it brakes with once locked
    this.id = null;
    this.reset();
  }
  /** A car that has stood: cold tyres, cold brakes, new rubber. at: how warm the tyres are */
  reset(at = AIR) {
    this.t.fill(at);
    this.w.fill(0);
    this.d.fill(at);
    this.still();
  }
  /** Nothing locks, spins or leans */
  still() {
    for (const a of [this.l, this.s, this.four]) a.fill(0);
    this.ay = this.foot = this.flare = this.yF = this.yR = 0;
    this.nagF = this.nagR = this.tcOn = 0;
  }
  /** An event begins: new tyres, unless it is the next round of the same night cup */
  begin(ev) {
    const cup = ev?.cup ? ev.cup.id || ev.cup : null,
      same = cup && cup === this.cup;
    this.cup = cup;
    this.reset(NEW);
    if (same && this.kept) for (let i = 0; i < 4; i++) this.w[i] = this.kept[i];
    else this.kept = null;
  }
  /** It is over, or left: the tyres of a night cup are put aside for its next round */
  leave() {
    this.kept = this.cup ? this.w.slice() : null;
    this.reset(NEW);
  }
  /** Which car it is: how high it stands and so how far it leans. null: a car of nobody's garage */
  seat(id) {
    if (id === this.id) return;
    if (this.id !== null) this.reset();
    this.id = id;
    this.spec = null;
  }
  /** What the driver has chosen: anti-lock brakes, traction control */
  aids(abs, tc) {
    this.abs = abs;
    this.tc = tc;
  }
  fit(b) {
    const p = (this.spec = b.spec),
      v = p.setup || {},
      d = p.setupDef || v,
      x = k => (k in v && k in d ? v[k] - d[k] : 0);
    this.high = 0.33 * ((this.id && recordOf(modelOf(this.id))?.roof?.y) || 1.32); // of the weight's middle over the road
    this.track = max(1.1, b.width - 0.24);
    // the stiffer end takes more of the lean
    this.front = clamp(0.54 + 0.022 * (x('arbF') - x('arbR')) + 0.0014 * (x('springF') - x('springR')), 0.3, 0.75);
    this.lag = clamp(0.1 - 0.0004 * (x('springF') + x('springR')), 0.04, 0.16); // seconds the lean takes
    this.load = 0.6 * ((p.mass * G) / 4) + 0.4 * 2750; // a tyre's usual load: heavy cars ask more of theirs
    this.lockR = clamp(0.25 + (v.diffPower ?? 40) / 140, 0.25, 0.95);
    this.lockF = p.drive === 'fwd' ? this.lockR : 0.35;
  }
  /** Once a step, before the tyres are asked. Keys press the pedal at once to two thirds and then harder: let go in time and nothing locks */
  step(dt, b, inp) {
    if (b.spec !== this.spec) this.fit(b);
    const want = inp.brake * (inp.fine ? 0.72 : 1);
    this.foot = want < this.foot || inp.pad || this.abs ? want : min(want, max(this.foot, min(want, 0.6)) + dt * 0.4);
    this.nagF = this.nagR = this.tcOn = 0;
  }
  /** Weight on each wheel and what it can hold. Ff, Fr: the axles' loads, mu: grip of the car's tyres on this road */
  hold(Ff, Fr, mu) {
    const { n, c, t, w } = this,
      lean = (this.spec.mass * this.ay * this.high) / this.track;
    this.lean(0, Ff, lean * this.front);
    this.lean(2, Fr, lean * (1 - this.front));
    for (let i = 0; i < 4; i++) c[i] = mu * n[i] * (1 - SENSE * (n[i] / this.load - 1)) * heatGrip(t[i]) * wearGrip(w[i]);
    this.capF = c[0] + c[1];
    this.capR = c[2] + c[3];
  }
  /** Standing water under it (js/puddles.js). up: the share of each wheel's hold that floats away; deep: 0 to 1, how much water it stands in, which cools it */
  wade(dt, up, deep) {
    const { c, t, d } = this;
    for (let i = 0; i < 4; i++) {
      c[i] *= 1 - up[i];
      t[i] -= (t[i] - AIR) * min(1, dt * 0.9 * deep[i]);
      d[i >> 1] -= (d[i >> 1] - AIR) * min(1, dt * 0.45 * deep[i]);
    }
    this.capF = c[0] + c[1];
    this.capR = c[2] + c[3];
  }
  lean(i, F, x) {
    const most = F * 0.47; // the inner wheel all but lifts
    x = clamp(x, -most, most);
    this.n[i] = F / 2 + x; // a car turning right leans on its left wheels
    this.n[i + 1] = F / 2 - x;
  }
  /**
   * The engine's push. xr, xf: what it asks of the rear and front wheels; kR, kF: what the diffs and camber make of their grip;
   * free: 0 to 1, a slide the driver wants, in which traction control lets the wheels go. Sets this.xr, this.xf
   */
  push(dt, b, xr, xf, kR, kF, free) {
    if (this.tc) {
      const mR = this.capR * kR * (0.9 + 0.07 * free),
        mF = this.capF * kF * 0.86;
      if ((abs(xr) > mR || abs(xf) > mF) && b.u > 0.5) this.tcOn = 1 - free;
      this.xr = clamp(xr, -mR, mR);
      this.xf = clamp(xf, -mF, mF);
      for (let i = 0; i < 4; i++) this.s[i] = max(0, this.s[i] - dt * 30);
      this.flare = 0;
      return;
    }
    const top = b.spec.gears[b.gear - 1];
    this.xr = this.turn(dt, 2, xr, kR, this.yR, this.lockR, top - b.u);
    this.xf = this.turn(dt, 0, xf, kF, this.yF, this.lockF, top - b.u);
    this.flare = max(this.s[2], this.s[3], this.s[0], this.s[1]) / top;
  }
  /** One driven axle: the wheel with less hold lets go first, and the diff hands part of what it cannot use to the other. Returns the push */
  turn(dt, i, x, k, used, lock, room) {
    const { c, s, got } = this,
      heavy = this.spec.mass * 0.13, // what the wheels and the engine behind them weigh to the push
      left = k * sqrt(max(0.3, 1 - (0.75 * used) ** 2)),
      a = c[i] <= c[i + 1] ? i : i + 1,
      z = a === i ? i + 1 : i,
      sum = (j, ask) => {
        const most = c[j] * left * (s[j] > 0.4 ? SPUN : 0.97),
          use = clamp(ask, -most, most),
          over = abs(ask) - abs(use);
        got[j] = use;
        return over;
      };
    if (!x) {
      got[i] = got[i + 1] = 0;
      for (const j of [a, z]) s[j] = max(0, s[j] - dt * 26);
      return 0;
    }
    const spare = sum(a, x / 2) * lock,
      overA = spare / lock - spare,
      overZ = sum(z, x / 2 + Math.sign(x) * spare);
    for (const [j, over] of [
      [a, overA],
      [z, overZ],
    ])
      s[j] = over > 0 ? min(max(0, room), s[j] + (over / heavy) * dt) : max(0, s[j] - dt * (5 + (c[j] * left - abs(got[j])) / heavy));
    return got[i] + got[i + 1];
  }
  /**
   * The brakes. foot: the pedal, 0 to 1; all: the most these brakes can do on a dry road; wet: how much of that a wet one takes;
   * bias: the share in front; kF: camber;
   * bite: what damaged brakes still do once hot (js/harm.js `live`): the worse of the two counts, not both.
   * Sets this.bf, this.br
   */
  stop(dt, b, foot, all, wet, bias, kF, bite) {
    const { l, c, kin, got, d } = this,
      p = b.spec,
      fF = min(fade(d[0], p.brake), bite),
      fR = min(fade(d[1], p.brake), bite),
      refF = all * wet * bias, // more than this the car does not make of its brakes, whatever the foot does
      refR = all * wet * (1 - bias),
      hard = FOOT * foot * all;
    if (this.abs) {
      const mF = this.capF * kF * 0.95,
        mR = this.capR * 0.93;
      this.nagF = hard * bias * fF > mF * 1.04 ? 1 : 0;
      this.bf = min(refF * min(1, FOOT * foot) * fF, mF);
      this.br = min(refR * min(1, FOOT * foot) * fR, mR);
      for (let i = 0; i < 4; i++) {
        l[i] = max(0, l[i] - dt * 12);
        kin[i] = 0;
        got[i] -= (i < 2 ? this.bf : this.br) / 2;
      }
      return;
    }
    // the rear brakes are held back as the weight goes forward, or they would always lock first: moving the bias back undoes that
    const nF = this.n[0] + this.n[1],
      nR = this.n[2] + this.n[3],
      askF = (hard * bias * fF) / 2,
      askR = (((hard * bias * nR) / nF) * 0.92 * ((1 - bias) / 0.4) * (0.6 / bias) * fR) / 2,
      fast = abs(b.u) > 1.6;
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        ask = front ? askF : askR,
        ref = (front ? refF * fF : refR * fR) / 2,
        used = front ? this.yF : this.yR,
        most = c[i] * (front ? kF : 1) * sqrt(max(0.25, 1 - (0.8 * used) ** 2));
      if (fast && ask > most * 1.02) l[i] = min(1, l[i] + dt * (4 + 14 * (ask / most - 1)));
      else if (!fast || ask < most * 0.94) l[i] = max(0, l[i] - dt * 11);
      kin[i] = min(c[i] * 0.8, ref * KIN);
      got[i] -= l[i] * kin[i] + (1 - l[i]) * min(ask, ref, most * 0.97);
    }
    this.bf = l[0] * kin[0] + (1 - l[0]) * min(askF, (refF * fF) / 2, c[0] * kF * 0.97);
    this.bf += l[1] * kin[1] + (1 - l[1]) * min(askF, (refF * fF) / 2, c[1] * kF * 0.97);
    this.br = l[2] * kin[2] + (1 - l[2]) * min(askR, (refR * fR) / 2, c[2] * 0.97);
    this.br += l[3] * kin[3] + (1 - l[3]) * min(askR, (refR * fR) / 2, c[3] * 0.97);
  }
  /** What is left of an axle's hold sideways (i: 0 front, 2 rear), and in `rub` what its locked wheels drag with instead, against the way they slide */
  side(i, a) {
    const { l, s, c, kin } = this,
      one = j => c[j] * (1 - l[j]) * (1 - 0.42 * (s[j] / (s[j] + 3)));
    this.rub = -(l[i] * kin[i] + l[i + 1] * kin[i + 1]) * sin(a);
    return (one(i) + one(i + 1)) / (c[i] + c[i + 1]);
  }
  /** The engine holds the car back when the gas is let go: more in a low gear. Newtons */
  drag(b, gas) {
    if (gas > 0.05 || b.rev || b.clutchHeld || b.shift > 0) return 0;
    const top = b.spec.gears[b.gear - 1];
    return ((0.1 * b.spec.power) / top) * clamp(b.u / top, 0, 1);
  }
  /** Afterwards: what all that has done to rubber and discs. yf, yr: the axles' hold sideways; af, ar: their slip angles; fy: all of it */
  work(dt, b, yf, yr, af, ar, fy, wet) {
    const { t, w, l, s, c, d, n, got, kin, load } = this,
      v = Math.hypot(b.u, b.w),
      m = this.spec.mass,
      cool = 0.011 + 0.00085 * v + 0.055 * wet,
      calm = min(1, v / 4);
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        y = front ? abs(yf) : abs(yr),
        share = c[i] / (front ? this.capF : this.capR),
        slide =
          (y * share * abs(sin(front ? af : ar)) * v * calm + l[i] * kin[i] * v + (s[i] > 0 && !l[i] ? abs(got[i]) * s[i] : 0)) / load,
        up = RUB * (1 - 0.5 * wet) * slide;
      t[i] += dt * (up + (ROLL * v * n[i]) / load - (t[i] - AIR) * cool * (1 + max(0, t[i] - HOT) / 35));
      t[i] = min(t[i], 200);
      if (up) w[i] = min(1, w[i] + dt * up * WEAR * (1 + max(0, t[i] - HOT) / 45));
    }
    const strong = sqrt(b.spec.brake),
      air = (0.008 + 0.0006 * v + 0.02 * wet) * strong;
    d[0] += dt * ((this.bf * (1 - (l[0] + l[1]) / 2) * v) / (m * DISC[0] * strong) - (d[0] - AIR) * air);
    d[1] += dt * ((this.br * (1 - (l[2] + l[3]) / 2) * v) / (m * DISC[1] * strong) - (d[1] - AIR) * air);
    this.ay += (clamp(fy / m, -22, 22) - this.ay) * (1 - exp(-dt / this.lag));
    const k = 1 - exp(-dt * 20);
    this.yF += (min(1, abs(yf) / this.capF) - this.yF) * k;
    this.yR += (min(1, abs(yr) / this.capR) - this.yR) * k;
  }
  /** After the step: what each tyre leaves on the road. The outer ones more */
  mark(dt, b, inp) {
    const { four, l, s, n } = this,
      v = b.speed,
      slow = clamp(v / 7, 0, 1),
      k = 1 - exp(-dt * 16);
    for (let i = 0; i < 4; i++) {
      const front = i < 2,
        o = front ? 0 : 2,
        weight = clamp((1.5 * n[i]) / (n[o] + n[o + 1]) + 0.25, 0.3, 1),
        turn = front ? b.lock : max((abs(b.slipR) - 0.085) * 4.2, inp.hand ? 0.75 : 0) * slow,
        want = max(l[i] * slow, clamp((s[i] - 0.6) / 5, 0, 1), clamp((turn - 0.25) / 0.75, 0, 1) * weight);
      four[i] += (min(1, want) - four[i]) * k;
      if (four[i] < 0.004) four[i] = 0;
    }
  }
  /** For Rewind (js/rewind.js) and the films */
  keep(r) {
    for (let i = 0; i < KEPT.length; i++) r.num(this, KEPT[i]);
    for (const k of LISTS) for (let i = 0; i < this[k].length; i++) r.num(this[k], i);
  }
}
