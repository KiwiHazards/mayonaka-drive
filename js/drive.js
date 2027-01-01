// Racing physics for the campaign: tyres, weight, gears, turbo, nitro and walls. No lane keeping, no automatic braking.
// The car lives in road space: s metres along, lat metres right of the centre, psi heading against the road (+ = right).
import { clamp, lerp } from './kit.js';
import { factors } from './setup.js';
const G = 9.81,
  L = 2.5,
  AF = 1.2,
  AR = 1.3,
  tyre = a => Math.sin(1.42 * Math.atan(9.5 * a)),
  torque = x => 1.24 * (1 - 1.15 * (x - 0.56) ** 2),
  REV = 11.8, // top speed in reverse, m/s
  RELIGHT = 0.25, // seconds of nitro an emptied bottle needs before it opens again
  VEER = 0.005, // radians of steering a wholly bad front wheel is worth, twice over (js/harm.js `veer`)
  LAME = 1.1, // m/s2 that a gone wheel drags
  WAIT = 0.2; // seconds at rest with the brake held before reverse goes in
/** The angle, in radians, at which the default steering lock is used up in a slide */
export const FULL = 0.98;

export class Body {
  constructor(spec, width = 1.7, length = 4.4) {
    this.off = 0; // how far the middle of the bodywork is ahead of the car's origin
    this.set(spec, width, length);
    this.place(0, 0);
  }
  set(spec, width = this.width, length = this.length) {
    // a change of setup alone must not refill the nitro bottle
    const old = this.spec,
      retune =
        old?.setup &&
        spec.setup &&
        old.power === spec.power &&
        old.mass === spec.mass &&
        old.nitro === spec.nitro &&
        JSON.stringify(old.setup) !== JSON.stringify(spec.setup);
    this.spec = spec;
    this.k = factors(spec);
    this.width = width;
    this.length = length;
    this.nitro = retune ? Math.min(this.nitro, spec.nitro) : spec.nitro;
  }
  place(s, lat, v = 0, psi = 0) {
    Object.assign(this, {
      s,
      lat,
      psi,
      u: v,
      w: 0,
      r: 0,
      steer: 0,
      gear: 1,
      rpm: 900,
      boost: 0,
      shift: 0,
      shifted: false,
      ax: 0,
      slip: 0,
      lock: 0,
      beta: 0,
      burning: 0,
      dry: false,
      hit: null,
      rev: false,
      leans: 0, // seconds since a wall was last touched, counting down
      rest: 0, // seconds standing still with the brake held
      thr: 0,
      // drifting extras and what the mechanic reads
      clutchHeld: 0,
      kick: 0,
      ramped: 0,
      lockOut: false,
      lockLeft: 1,
      loose: 0, // 0 gripping .. 1 in a slide: only then do the slide's own rules apply
      way: 1, // which way the wheel turns the car while loose: against it when the slide began in reverse
      held: 0, // seconds the wheel has been turned one way: a tap corrects, holding it swings the car
      ease: 0, // seconds since the wheel was let go in a slide
      skid: 0, // 0 to 1: how far the front wheels are to locking, where brakes can lock (env.locks)
      lit: 0, // seconds on full lock and full throttle in a low gear: first the tail comes round, then the car turns on the spot
      slipF: 0,
      slipR: 0,
      braking: 0,
    });
    while (this.gear < this.spec.gears.length && v > this.spec.gears[this.gear - 1] * 0.93) this.gear++;
  }
  get speed() {
    return Math.hypot(this.u, this.w);
  }
  /** Speed along the road (negative when driving back up it) and across it */
  along() {
    return this.u * Math.cos(this.psi) - this.w * Math.sin(this.psi);
  }
  across() {
    return this.u * Math.sin(this.psi) + this.w * Math.cos(this.psi);
  }
  setRoad(vs, vl) {
    const c = Math.cos(this.psi),
      q = Math.sin(this.psi);
    this.u = vs * c + vl * q;
    this.w = -vs * q + vl * c;
  }
  /** How far the bodywork reaches from the car's origin in a direction of the road's frame (nx along the road, ny to its right) */
  reach(nx, ny) {
    const c = Math.cos(this.psi),
      q = Math.sin(this.psi),
      ahead = nx * c + ny * q;
    return (Math.abs(ahead) * this.length + Math.abs(ny * c - nx * q) * this.width) / 2 + ahead * this.off;
  }
  /** Run into something that does not move. (nx, ny): unit vector into it, in the road's frame. The metal takes what was driven into
   *  the wall, rubbing takes some of the rest, and the car is swung to lie along it. Returns the hit, or null when already leaving.
   *  open: the way out (-1 left, 1 right) when it is only the corner of a block that stands in front of a flat end of the car. */
  touch(nx, ny, open = 0) {
    const vs = this.along(),
      vl = this.across(),
      into = vs * nx + vl * ny;
    if (into <= 0) return null;
    const run = vl * nx - vs * ny, // speed along the wall
      square = into / Math.hypot(into, run), // 0 for a graze, 1 for a head-on hit
      slide = run - Math.sign(run) * Math.min(Math.abs(run), into * (0.28 + 0.42 * square * square)),
      c = Math.cos(this.psi),
      q = Math.sin(this.psi),
      ahead = nx * c + ny * q,
      right = ny * c - nx * q;
    this.setRoad(-slide * ny, slide * nx);
    // the end that touched is pushed off, so the car turns until its side lies on the wall; square on, neither end gives way
    const rel = Math.asin(clamp(ahead, -1, 1)) * (right < 0 ? -1 : 1),
      lies = clamp(Math.abs(right) / 0.3, 0, 1),
      most = Math.min(3.2, 0.5 + Math.abs(slide) * 0.4),
      swing = clamp(-rel * 7, -most, most) * lies + open * Math.min(most, 1.2) * (1 - lies);
    this.leans = 0.1;
    this.lit = 0;
    this.r = lerp(this.r, swing, clamp(0.05 + into * 0.3, 0, 0.85));
    return { v: into, side: right < 0 ? -1 : 1, z: (-ahead * this.length) / 2, kind: 'wall' };
  }
  /** Pulling force in newtons at speed v in the current gear */
  pull(v) {
    const p = this.spec,
      top = p.gears[this.gear - 1],
      x = Math.max(v / top, this.gear === 1 ? 0.42 : 0.12);
    return x > 1.015 ? 0 : ((p.power * 0.9 * torque(Math.min(x, 1))) / top) * (this.worn ? this.worn.pull * this.worn.spark : 1);
  }
  /** Whether gear g can keep the speed up a slope */
  strong(g, slope) {
    const was = this.gear;
    this.gear = g;
    const pull = this.pull(this.u);
    this.gear = was;
    return pull > this.spec.mass * (G * slope * Math.cos(this.psi) + 0.3) + this.spec.drag * this.u * this.u;
  }
  /** inp: {steer -1..1, gas 0..1, brake 0..1, hand 0|1, nos 0|1, up, down}; env: {curve(s), half, wet 0..1, draft 0..1, manual, locks: brakes that can lock, slope: gradient of the road under the car, + = climbing along s, none on flat roads, flow: see js/garageroad.js} */
  step(dt, inp, env) {
    this.hit = null;
    this.shifted = false;
    const k = this.k;
    inp = this.shape(dt, inp);
    if (inp.clutch) this.clutchHeld += dt;
    else if (this.clutchHeld) {
      if (this.clutchHeld >= 0.08 && inp.gas > 0.3 && this.u > 5 && !this.rev) this.kick = 0.45;
      this.clutchHeld = 0;
    }
    if (this.kick > 0) this.kick = Math.max(0, this.kick - dt);
    this.real?.step(dt, this, inp); // real handling (js/real.js), only by the house rule
    const n = Math.max(1, Math.ceil(dt / 0.006)),
      h = dt / n,
      p = this.spec,
      u0 = this.u;
    if (this.shift > 0) this.shift -= dt;
    else if (!this.rev) {
      const x = Math.abs(this.u) / p.gears[this.gear - 1];
      let g = this.gear;
      if (env.manual) {
        if (inp.up) g++;
        if (inp.down && this.u < p.gears[this.gear - 2] * 1.02) g--;
      } else if (x > 0.975 && inp.gas > 0.1 && this.slip < 0.8) g++;
      else if (g > 1 && this.u < p.gears[g - 2] * (inp.gas > 0.6 ? 0.84 : 0.62)) g--;
      // coming out of a big angle the car needs the gear for its new speed at once
      if (!env.manual && this.loose > 0.5) while (g > 1 && this.u < p.gears[g - 2] * 0.6) g--;
      g = clamp(g, 1, p.gears.length - (this.worn ? this.worn.lost : 0)); // a ruined gearbox has lost its top gear (js/harm.js)
      // uphill the next gear may be too weak to hold the speed: stay in this one instead of changing back and forth
      if (env.slope && !env.manual && g > this.gear && !this.strong(g, env.slope)) g = this.gear;
      if (g !== this.gear) {
        this.shifted = g > this.gear ? 1 : -1;
        this.gear = g;
        this.shift = p.shift * (this.worn ? this.worn.slow : 1);
      }
    }
    const want = inp.steer,
      rate = Math.abs(want) > Math.abs(this.steer) && want * this.steer >= 0 ? 4.4 * k.turnIn * (1 + this.loose) : 8.5 * k.turnBack;
    this.steer += clamp(want - this.steer, -rate * dt, rate * dt);
    this.boost += ((inp.gas > 0.5 && !(this.shift > 0) ? 1 : 0) - this.boost) * (1 - Math.exp(-dt * (inp.gas > 0.5 ? 2.1 : 5)));
    this.thr = inp.gas;
    // an empty bottle stays shut until the button has been let go and a little is back in it
    if (this.dry && this.nitro >= RELIGHT && (!inp.nos || this.nitro >= p.nitro)) this.dry = false;
    const nos = inp.nos && !this.dry && this.nitro > 0 && inp.gas > 0.2 && this.u > 4 ? 1 : 0;
    this.burning = nos;
    if (nos && (this.nitro = Math.max(0, this.nitro - dt)) === 0) this.dry = true;
    for (let i = 0; i < n; i++) this.sub(h, inp, env, nos);
    this.real?.mark(dt, this, inp);
    this.ax = lerp(this.ax, (this.u - u0) / Math.max(dt, 1e-3), 1 - Math.exp(-dt * 9));
    const x = Math.abs(this.u) / (this.rev ? 12 : p.gears[this.gear - 1]),
      foot = this.rev ? inp.brake : inp.gas,
      spin = this.slip > 0.3 && inp.gas > 0.5 && p.drive !== 'fwd' ? 0.12 : 0,
      rp = inp.clutch
        ? 950 + inp.gas * (p.redline - 950)
        : 950 +
          clamp(x + spin + (this.worn?.slips ? 0.14 : 0) + (this.real ? this.real.flare : 0), 0, 1.03) * (p.redline - 950) +
          (x < 0.3 ? foot * 1900 * (1 - x / 0.3) : 0);
    this.rpm += ((this.shift > 0 ? rp * 0.86 : rp) - this.rpm) * (1 - Math.exp(-dt * 14));
  }
  /** The driver's own settings, the fine key and the stick. Hands back the same object when none of them apply. */
  shape(dt, inp) {
    const k = this.k;
    let { steer, gas } = inp;
    if (inp.pad && k.dead && steer) {
      // the game has already taken 12% off the stick: undo that, then take ours
      const raw = Math.abs(steer) ** (1 / 1.5) * 0.88 + 0.12;
      steer = Math.sign(steer) * clamp((raw - k.dead) / (1 - k.dead), 0, 1) ** 1.5;
    }
    if (k.linear !== 1 && steer) steer = Math.sign(steer) * Math.abs(steer) ** k.linear;
    if (k.ramp && !inp.pad) {
      this.ramped = gas > this.ramped ? Math.min(gas, this.ramped + dt / k.ramp) : gas;
      gas = this.ramped;
    }
    if (inp.fine) {
      steer *= 0.5;
      gas *= 0.55;
    }
    return steer === inp.steer && gas === inp.gas ? inp : { ...inp, steer, gas };
  }
  /** How loose the car is after dt: it lets go fast and grips again more gently, slower while being swung to the other side */
  loosen(dt, want, gas) {
    const x = this.loose;
    if (want > x) return Math.min(1, x + (want - x) * (1 - Math.exp(-dt * 25)) + dt);
    const over = Math.abs(this.held) > 0.2 && this.steer * this.way * this.r > 0.2 && gas > 0.3;
    return Math.max(want, x - dt * (over ? 0.9 : 6));
  }
  /** The yaw rate the driver is asking for in a slide. Steer in for more angle, off to let it settle, across to swing it over.
   *  The handbrake turns the car for as long as it is held, right round if need be. */
  swing(v, fx, fy, { gas, hand, pulled, fast, keep, flow }) {
    const k = this.k,
      ang = Math.atan2(this.w, this.u), // where the car is going, seen from its nose
      steer = this.steer * this.way,
      side = Math.abs(ang) > 0.1 && Math.abs(ang) < 3.04 ? -Math.sign(ang) : Math.sign(steer) || 1,
      D = ang * -side, // the angle, positive in the direction of the slide
      into = steer * side,
      path = clamp((fy * Math.cos(ang) - fx * Math.sin(ang)) / (this.spec.mass * Math.max(v, 3)), -2, 2) * side;
    if (pulled) return steer * lerp(2.55, 1.9, fast) * (0.7 + 0.3 * k.hand) * (0.94 + 0.1 * keep) * clamp(v / 4, 0.6, 1);
    // going backwards: finish the turn or stay
    if (D > 1.75) return side * (into > 0 ? into * 1.8 * clamp((3 - D) * 2, 0, 1) : into * 1.8);
    // full lock and full throttle at a low speed: round and round
    const tight = into > 0 ? clamp((this.lit - 0.7) * 3, 0, 1) : 0,
      full =
        lerp(lerp(0.76, 0.88, keep) * (0.6 + 0.4 * Math.max(gas, hand)) * (1 - 0.35 * fast), 1.1, tight) *
        k.hold *
        Math.sqrt(k.gripF / k.gripR),
      firm = clamp(Math.max((Math.abs(this.held) - 0.05) / 0.3, (D - 0.15) / 0.15), 0, 1),
      aim = into > 0 ? into * lerp(0.2, full, firm) : into * full * 0.6 * clamp((Math.abs(this.held) - 0.05) / 0.25, 0, 1),
      gain = into > 0 ? 3 : lerp(lerp(1.4, 0.2, gas), 2.4, clamp(this.ease / 0.8, 0, 1)) * (flow ? 0.3 : 1) + 2.2 * -into;
    // with a lot of angle on, the car waits for its path to come round to the nose instead of swinging back
    const back = into < 0 ? 0.3 + 2.3 * -into : 0,
      least = -lerp(3.2, back, clamp((D - 0.75) / 0.3, 0, 1));
    return side * clamp(path + gain * (aim - D), least, 3);
  }
  sub(dt, inp, env, nos) {
    const k = this.k,
      p = this.spec,
      m = p.mass,
      I = m * 1.55,
      wet = 1 - (0.2 + (p.slick || 0)) * env.wet * k.wet,
      u = this.u,
      au = Math.max(Math.abs(u), 3.2),
      sg = u < -0.3 ? -1 : 1,
      worn = this.worn, // the player's damage (js/harm.js), or null: 1, 1, 0 for a whole car, and then nothing below changes
      down = p.aero * u * u * (worn ? 1 - 0.5 * worn.scuff : 1),
      shift = clamp(this.ax / G, -1.4, 1.2) * 0.19 * (this.ax < 0 ? k.dive : k.squat),
      W = m * G + down,
      // weight behind the back wheels (spec.rearward, the Falkner alone): more of the car stands on them
      tail = p.rearward || 0,
      Ff = W * clamp(0.5 - shift - 0.035 * tail, 0.22, 0.78),
      Fr = W - Ff,
      mu = p.grip * 1.16 * wet * (this.flat > 0 ? 0.68 : 1) * (worn ? worn.hold : 1); // flat: soft tyres after a spike strip, tools.js
    const real = this.real; // the house rule's tyres and brakes (js/real.js), or none, and then nothing below changes
    let gas = inp.gas,
      brk = real && !this.rev ? real.foot : inp.brake;
    real?.hold(Ff, Fr, mu);
    const pool = this.pool ? this.pool.feel(this) : null; // standing water (js/puddles.js), only with real handling; null with none under the wheels
    if (pool) real?.wade(dt, pool.up, pool.deep);
    // reverse goes in after a moment at rest with the brake held, and comes out when the throttle has stopped the car
    this.rest = brk > 0.1 && gas < 0.1 && Math.abs(u) < 0.3 && Math.abs(this.w) < 1 ? this.rest + dt : 0;
    if (this.rest >= WAIT) this.rev = true;
    if (this.rev && (u > 0.8 || (gas > 0.1 && u > -0.1))) this.rev = false;
    // below a jog, and always in reverse, unless it slides, the wheels simply roll where they point: there is no slip angle to speak of
    const roll = (this.rev ? 1 : 1 - clamp((Math.hypot(u, this.w) - 2.5) / 3.5, 0, 1)) * (1 - this.loose),
      grip = 1 - roll;
    // steering: lock shrinks with speed so the front tyres sit near their best angle; castor turns the wheels into a slide
    const beta = Math.atan2(this.w, au),
      v = Math.hypot(u, this.w),
      fast = clamp(((this.loose ? Math.max(v, 3.2) : au) - 22) / 45, 0, 1),
      sliding = this.rev && !this.loose ? 0 : clamp((Math.abs(beta) - 0.1) * 5, 0, 1),
      // from here on the car is going sideways rather than round a corner: the tyres scrub, nothing pushes it along
      broad = clamp((Math.abs(beta) - 0.85) / 0.4, 0, 1),
      best = lerp(0.125, 0.03, fast) * p.steer * (1 - 0.3 * sliding),
      turn = Math.atan((L * mu * G * (1 + down / (m * G))) / (au * au)),
      sharp = worn ? worn.sharp : 1, // bent steering turns the wheels less far
      lim = sharp * Math.min(0.56 * k.lock, this.rev ? Math.atan((L * mu * G * 0.55) / (u * u + 0.01)) : turn + best);
    const d =
      (worn && !this.rev ? (worn.veer * VEER + worn.off + worn.swerve) * clamp((au - 4) / 8, 0, 1) + worn.jerk : 0) + // a bad wheel drags to its side
      (worn ? clamp(this.steer + worn.slop, -1, 1) : this.steer) * lim * (this.rev ? 1 : sg) +
      clamp(beta * lerp(0.66, 0.95, fast) * k.caster, -0.6 * k.lock, 0.6 * k.lock) * (this.rev ? 0 : clamp((Math.abs(u) - 6) / 8, 0, 1));
    const af = Math.atan2(this.w + AF * this.r, au) - d * sg,
      ar = Math.atan2(this.w - AR * this.r, au);
    // engine, brakes
    let drive = 0,
      brake = brk * p.brake * wet * W * 0.96 * k.press * (worn ? worn.stop * worn.bite : 1);
    if (this.rev) {
      drive = gas > 0.1 ? 0 : -brk * m * 4.6 * clamp((u + REV) / 3, 0, 1);
      brake = gas * p.brake * W * 0.8;
    } else if (!(this.shift > 0)) drive = this.pull(Math.max(u, 0)) * gas * (1 - 0.32 * p.turbo * (1 - this.boost));
    if (nos) drive += ((0.42 * p.power) / Math.max(u, 24) + m * 1.3) * (worn ? worn.pull : 1);
    const kick = this.kick / 0.45;
    if (!this.rev) {
      if (inp.clutch) drive = 0;
      else if (kick) drive *= 1 + 0.9 * kick;
    }
    const split = p.drive === 'awd' ? k.split || 0.62 : p.drive === 'rwd' ? 1 : 0,
      capR = real ? real.capR : mu * Fr,
      capF = real ? real.capF : mu * Ff;
    let xr = drive * split,
      xf = drive * (1 - split);
    // a locked diff puts more down when the car is loaded sideways
    const loaded = clamp((Math.abs(this.r * u) / G) * 1.4, 0, 1),
      tracR = capR * k.driveGripR * (1 + 0.3 * k.lockR * loaded),
      tracF = capF * (1 + 0.3 * k.lockF * loaded);
    let over = Math.max(0, Math.abs(xr) / tracR - 0.72) * k.spin + (inp.hand ? 0.5 * k.hand : 0) + 0.5 * kick * split;
    if (real) {
      const free = Math.max(this.loose, inp.hand ? 1 : 0, kick, this.lit > 0 ? 1 : 0); // a slide that is wanted
      real.push(dt, this, xr, xf, tracR / capR, tracF / capF, free);
      if (real.tc) over = Math.min(over, 0.1 + 0.9 * free);
      xr = real.xr;
      xf = real.xf;
    }
    xr = clamp(xr, -tracR * 0.97, tracR * 0.97);
    xf = clamp(xf, -tracF * 0.9, tracF * 0.9);
    if (real)
      real.stop(
        dt,
        this,
        this.rev ? 0 : brk,
        this.rev ? 0 : p.brake * W * 0.96 * k.press * (worn ? worn.stop : 1),
        wet,
        k.bias || 0.6,
        k.brakeGripF,
        worn ? worn.bite : 1,
      );
    const bf = real && !this.rev ? real.bf : Math.min(brake * (k.bias || 0.6) * k.brakeGripF, capF * k.brakeGripF * 0.97),
      br = Math.min(
        (real && !this.rev ? real.br : brake * (k.bias ? 1 - k.bias : 0.4)) + (inp.hand ? capR * 0.5 * k.hand : 0),
        capR * 0.97,
      ),
      dirn = u > 0.15 ? 1 : u < -0.15 ? -1 : 0;
    let lx = xf - bf * dirn;
    const rx = xr - br * dirn;
    // brakes without anti-lock (a house rule): held down hard, the front wheels stop turning after a moment
    if (env.locks && !real)
      this.skid = clamp(
        this.skid + (brk > 0.85 && u > 5 && !this.rev && !inp.hand && (this.loose < 0.3 || this.skid > 0.6) ? 1.8 : -6) * dt,
        0,
        1,
      );
    const locked = env.locks && !real ? clamp((this.skid - 0.6) / 0.4, 0, 1) : 0;
    if (locked) lx = xf - bf * dirn * (1 - 0.5 * locked);
    const keep = p.slide,
      pulled = !!inp.hand && Math.abs(this.steer) > 0.2 && v > (this.loose > 0.5 ? 0.8 : 3.5);
    // full lock and full throttle in a low gear: once the wheels have spun for a moment the tail comes round
    const low =
      split > 0.5 &&
      gas > 0.9 &&
      brk < 0.1 &&
      Math.abs(this.steer) > 0.9 &&
      v < (env.flow || (this.lit > 0.7 ? 18 : 12)) &&
      (this.loose > 0.5 || (over > 0.05 && u > 1.5));
    this.lit = low ? this.lit + dt : 0;
    // it is the rear tyres that have to let go: on full lock at a jog the car also points across its path, without sliding
    if (!this.loose || !pulled) this.way = this.rev ? -1 : 1;
    this.loose = this.loosen(
      dt,
      pulled || this.lit > 0.35
        ? 1
        : v > 2.5
          ? Math.min(sliding, clamp((Math.abs(ar) - 0.1 - 0.08 * clamp((10 - v) / 3, 0, 1)) * 5, 0, 1))
          : 0,
      gas,
    );
    this.held =
      Math.abs(this.steer) < 0.3 ? 0 : this.steer * this.held < 0 ? Math.sign(this.steer) * dt : this.held + Math.sign(this.steer) * dt;
    this.ease = Math.abs(this.steer) < 0.2 ? this.ease + dt : 0;
    const loose = this.loose,
      grab = 1 - broad * clamp((v - 6) / 5, 0, 1), // slow enough, it slides on instead, so that a turn can be finished
      latF = Math.sqrt(Math.max(0.2, 1 - (lx / capF) ** 2 * 0.82 * (brake && !this.rev ? k.brakeSteer : 1))),
      latR =
        Math.sqrt(Math.max(0.26, 1 - (rx / capR) ** 2 * 0.8)) *
        (inp.hand && Math.abs(u) > 5 && !broad ? Math.max(0.2, 1 - 0.5 * k.hand) : 1) *
        (1 - clamp(over, 0, 0.5) * (0.32 + 0.3 * keep)) *
        (1 - 0.45 * kick * split) *
        // and off the gas in a bend that weight swings on: the back tyres let go, the more the harder it corners
        (1 - 0.34 * tail * clamp(1 - gas * 2.5, 0, 1) * clamp((Math.abs(this.r * u) / G - 0.3) / 0.35, 0, 1));
    const holdF = real ? real.side(0, af + d * sg) : 1, // locked and spinning wheels hold less sideways
      rubF = real ? real.rub : 0,
      holdR = real ? real.side(2, ar) : 1,
      rubR = real ? real.rub : 0;
    const hold = sliding * gas * (0.1 + 0.16 * keep) * (1 - fast) * k.slidePush * grab,
      run =
        1 -
        sliding * (0.12 + 0.48 * keep) * Math.max(gas, inp.hand) * (1 - 0.6 * fast) * grab * (this.lit > 0.7 ? 0.5 : 1) -
        0.35 * pulled * clamp((10 - v) / 4, 0, 1),
      yf = -capF * tyre(af * k.stiffF) * latF * 0.97 * run * k.gripF * grip * (1 - 0.65 * locked) * holdF + rubF,
      yr = -capR * tyre(ar * k.stiffR) * latR * run * (1.05 + 0.1 * fast - hold) * k.gripR * grip * holdR + rubR,
      drag =
        (p.drag * (1 - 0.36 * (env.draft || 0)) * (worn ? 1 + 0.35 * worn.scuff : 1) * u * u + m * 0.16 * k.roll) *
          Math.sign(u) *
          Math.min(1, Math.abs(u) / 2) +
        (worn ? m * LAME * worn.lame * worn.lame * clamp(u / 12, 0, 1) : 0) +
        (real ? real.drag(this, gas) : 0) +
        (this.rev ? (brk < 0.05 ? m * 0.9 * clamp(u, -1, 0) : 0) : gas < 0.05 ? m * 0.55 * clamp(u / 12, 0, 1) : 0);
    const cd = Math.cos(d),
      sd = Math.sin(d),
      fx = lx * cd - yf * sd + rx - drag,
      fy = yf * cd + lx * sd + yr;
    if (real) real.work(dt, this, yf, yr, af, ar, fy, env.wet);
    let r2 = this.r + ((AF * (yf * cd + lx * sd) - AR * yr) / I) * dt * (1 - 0.6 * loose * Math.min(1, 0.5 + 0.5 * k.help)), // a slide answers to the driver first
      w2 = this.w + (fy / m - u * this.r) * dt,
      u2 = u + (fx / m + this.w * this.r) * dt;
    if (pool) {
      // water piles up before the wheels: it brakes, and turns the car to its side
      r2 += pool.yaw * dt;
      u2 -= pool.drag * dt;
    }
    if (dirn && u2 * u < 0 && drive === 0) u2 = 0;
    if (env.slope) {
      // the pull of the hill, along the road
      const a = (-G * env.slope * dt) / Math.hypot(1, env.slope);
      u2 += a * Math.cos(this.psi);
      w2 -= a * Math.sin(this.psi);
    }
    if (loose) {
      const yaw = this.swing(v, fx, fy, { gas, hand: inp.hand, pulled, fast, keep, flow: env.flow }),
        a = 1 - Math.exp(-dt * 11 * loose * k.help);
      r2 = lerp(r2, yaw, a);
      // sideways or on the handbrake the tyres scrub speed off; the throttle also stops a car that is still rolling backwards
      const scrub = Math.min(
        v,
        mu *
          G *
          dt *
          Math.max(
            Math.max(0.55 * broad, 0.35 * pulled) * clamp((v - 5) / 5, 0, 1),
            u < 0 && !this.rev ? 0.7 * gas : 0,
            this.lit > 0.7 ? 0.6 * clamp((v - 5) / 4, 0, 1) : 0,
          ),
      );
      const push =
        gas *
          sliding *
          grab *
          (0.36 + 0.34 * keep) *
          mu *
          G *
          Math.abs(Math.sin(beta)) *
          dt *
          k.slidePush *
          clamp(env.flow ? (v - 3) / 6 : (v - 7) / 8, 0, 1) -
        scrub;
      u2 += (push * u) / Math.max(v, 1);
      w2 += (push * this.w) / Math.max(v, 1);
    } else if (sliding > 0 && Math.abs(u) > 5) {
      // still gripping on a lot of lock at a jog: help the nose round
      const big = lerp(0.22, 0.66, keep) * (0.45 + 0.55 * Math.max(gas, inp.hand)) * (1 - 0.45 * fast) * k.hold,
        same = this.steer * beta < 0,
        aim = same ? -this.steer * big : -this.steer * big * 0.45,
        gain = same ? 2.6 : 2.2 + 1.8 * Math.abs(this.steer);
      r2 = lerp(r2, clamp(fy / (m * au) + gain * (beta - aim), -3.2, 3.2), 1 - Math.exp(-dt * 11 * sliding * k.help));
      const push = gas * sliding * (0.36 + 0.34 * keep) * mu * G * Math.abs(Math.sin(beta)) * dt * k.slidePush;
      u2 += push * Math.cos(beta);
      w2 += push * Math.sin(beta);
    }
    let damp = 0.9 + 1.4 * (1 - keep) + 2.6 * fast + 5 * clamp(Math.abs(beta) - 0.62 * k.lock, 0, 1); // damping, less for cars that like to slide
    const extra =
      k.damp + (gas < 0.05 ? k.dampCoast : k.dampPower * gas * (1 - sliding)) + 1.2 * (k.help - 1) * clamp(Math.abs(beta) * 4, 0, 1);
    if (extra) damp = Math.max(0.2, damp + extra);
    if (loose) damp = lerp(damp, Math.max(0, 0.4 + extra), loose);
    r2 *= 1 - dt * damp;
    const slow = (1 - clamp((Math.abs(u) - 1.5) / 5, 0, 1)) * (1 - loose),
      rk = (u * Math.tan(d)) / L;
    if (slow > 0 && grip) {
      r2 = lerp(r2, rk, slow * grip * Math.min(1, dt * 30));
      w2 = lerp(w2, rk * AR, slow * grip * Math.min(1, dt * 30));
    }
    if (roll) {
      // rolling: turn about the rear axle; whatever sideways speed is left is scrubbed off no faster than the tyres can
      const most = mu * G * dt * roll,
        spin = (this.leans > 0 && Math.abs(rk) < Math.abs(r2) ? 1 : 12) * dt * roll; // a wall can turn a car that is pushing against it
      this.leans -= dt;
      u2 -= rk * rk * AR * roll * dt; // the front tyres hold the car on its circle, at no cost in speed
      w2 += clamp(rk * AR - w2, -most, most);
      r2 += clamp(rk - r2, -spin, spin);
      // brakes hold a car that has stopped, and it comes to rest instead of creeping
      if (Math.abs(u) < 0.15 && (drive ? Math.abs(drive) < bf + br : bf + br > 0 || Math.abs(u) < 0.03)) u2 = 0;
    }
    this.u = u2;
    this.w = w2;
    this.r = r2;
    const curve = env.curve(this.s),
      vs = this.along(),
      vl = this.across(),
      ds = vs / Math.max(0.3, 1 - curve * this.lat);
    this.s += ds * dt;
    this.lat += vl * dt;
    this.psi += (r2 - curve * ds) * dt;
    if (this.psi > Math.PI) this.psi -= 2 * Math.PI;
    if (this.psi < -Math.PI) this.psi += 2 * Math.PI;
    this.beta = Math.atan2(w2, Math.max(Math.abs(u2), 3));
    // how much of the steering lock the angle has used up, and how hard each end is working
    this.lockLeft = clamp(1 - Math.abs(this.beta) / (FULL * k.lock), 0, 1);
    this.lockOut = Math.abs(u2) > 5 && this.lockLeft < 0.06;
    this.slipF = af * k.stiffF * grip; // measured against each tyre's own peak
    this.slipR = ar * k.stiffR * grip;
    this.braking = brake && !this.rev ? 1 - latF : 0; // share of front cornering the brakes are using up
    const wheel = clamp(over * 1.6, 0, 1) * clamp(1.2 - Math.abs(u2) / 30, 0, 1);
    this.slip = lerp(
      this.slip,
      Math.abs(u2) < 2 && !gas
        ? 0
        : clamp(Math.max((Math.abs(ar) - 0.085) * 4.2, wheel * gas, inp.hand && Math.abs(u2) > 4 ? 0.75 : 0), 0, 1),
      Math.min(1, dt * 14),
    );
    this.lock = lerp(
      this.lock,
      Math.max(locked, clamp((Math.abs(af) * grip - 0.17) * 4, 0, 1)) * clamp(Math.abs(u2) / 8, 0, 1),
      Math.min(1, dt * 14),
    );
    // the side walls, met by whichever corner of the car reaches them first
    const side = Math.sign(this.lat),
      gap = env.half - this.reach(0, side) - Math.abs(this.lat);
    // a nose being turned along the wall stays on it, instead of leaving and landing again
    if (gap < 0 || (gap < 0.03 && this.leans > 0 && Math.sin(this.psi) * side > 0.02 && this.across() * side > 0)) {
      this.lat += side * gap;
      const hit = this.touch(0, side);
      if (hit && (!this.hit || hit.v > this.hit.v)) this.hit = hit;
    }
  }
}

/** Best speed at every 5 m of a stretch of road for a given car: what the rivals aim for, and how par times are found. slope(s): the hills, if any. */
export function profile(spec, curveAt, len, { skill = 1, wet = 0, line = 0.62, slope = null } = {}) {
  const n = Math.ceil(len / 5),
    v = new Float32Array(n),
    top = spec.gears[spec.gears.length - 1],
    mu = spec.grip * 1.05 * (1 - 0.2 * wet) * skill * skill,
    b = new Body(spec);
  for (let i = 0; i < n; i++) {
    const k = Math.abs(curveAt(i * 5)) * line,
      a = mu * G,
      q = k * 1 - (mu * spec.aero) / spec.mass;
    v[i] = q > 1e-5 ? Math.min(top, Math.sqrt(a / q)) : top;
  }
  const bd = spec.brake * G * 0.8 * skill * (1 - 0.2 * wet);
  for (let j = 0; j < 2; j++)
    for (let i = n - 1; i >= 0; i--) {
      const q = v[(i + 1) % n];
      v[i] = Math.min(v[i], Math.sqrt(q * q + 2 * (slope ? bd + G * slope(i * 5) : bd) * 5));
    }
  return v;
}
/** Acceleration in m/s^2 with the best gear at speed v */
export function accel(spec, v) {
  let f = 0;
  for (const top of spec.gears) {
    const x = Math.max(v / top, top === spec.gears[0] ? 0.42 : 0.12);
    if (x <= 1.01) f = Math.max(f, (spec.power * 0.9 * torque(Math.min(x, 1))) / top);
  }
  return Math.min(f / spec.mass, spec.grip * G * (spec.drive === 'awd' ? 1 : 0.66)) - (spec.drag * v * v) / spec.mass - 0.16;
}
/** Seconds to cover dist metres from a standing start */
export function lapTime(spec, curveAt, len, dist, o = {}) {
  const v = profile(spec, curveAt, len, o);
  let t = 0,
    s = 0,
    x = o.from || 0,
    q = 1;
  const f = o.skill || 1;
  while (s < dist && t < 900) {
    const g = v[Math.floor(((x + s) % len) / 5) % v.length];
    q = Math.min(g, q + Math.max(0, accel(spec, q) - (o.slope ? G * o.slope((x + s) % len) : 0)) * f * 0.05);
    s += q * 0.05;
    t += 0.05;
  }
  return t;
}
