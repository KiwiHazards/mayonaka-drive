// Racing physics for the campaign: tyres, weight, gears, turbo, nitro and walls. No lane keeping, no automatic braking.
// The car lives in road space: s metres along, lat metres right of the centre, psi heading against the road (+ = right).
import { clamp, lerp } from './kit.js';
import { factors } from './setup.js';
const G = 9.81,
  L = 2.5,
  AF = 1.2,
  AR = 1.3,
  tyre = a => Math.sin(1.42 * Math.atan(9.5 * a)),
  torque = x => 1.24 * (1 - 1.15 * (x - 0.56) ** 2);

export class Body {
  constructor(spec, width = 1.7, length = 4.4) {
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
      hit: null,
      rev: false,
      thr: 0,
      // drifting extras and what the mechanic reads
      clutchHeld: 0,
      kick: 0,
      ramped: 0,
      lockOut: false,
      lockLeft: 1,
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
  /** Pulling force in newtons at speed v in the current gear */
  pull(v) {
    const p = this.spec,
      top = p.gears[this.gear - 1],
      x = Math.max(v / top, this.gear === 1 ? 0.42 : 0.12);
    return x > 1.015 ? 0 : (p.power * 0.9 * torque(Math.min(x, 1))) / top;
  }
  /** inp: {steer -1..1, gas 0..1, brake 0..1, hand 0|1, nos 0|1, up, down}; env: {curve(s), half, wet 0..1, draft 0..1, manual} */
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
      g = clamp(g, 1, p.gears.length);
      if (g !== this.gear) {
        this.shifted = g > this.gear ? 1 : -1;
        this.gear = g;
        this.shift = p.shift;
      }
    }
    const want = inp.steer,
      rate = Math.abs(want) > Math.abs(this.steer) && want * this.steer >= 0 ? 4.4 * k.turnIn : 8.5 * k.turnBack;
    this.steer += clamp(want - this.steer, -rate * dt, rate * dt);
    this.boost += ((inp.gas > 0.5 && !(this.shift > 0) ? 1 : 0) - this.boost) * (1 - Math.exp(-dt * (inp.gas > 0.5 ? 2.1 : 5)));
    this.thr = inp.gas;
    const nos = inp.nos && this.nitro > 0 && inp.gas > 0.2 && this.u > 4 ? 1 : 0;
    this.burning = nos;
    if (nos) this.nitro = Math.max(0, this.nitro - dt);
    for (let i = 0; i < n; i++) this.sub(h, inp, env, nos);
    this.ax = lerp(this.ax, (this.u - u0) / Math.max(dt, 1e-3), 1 - Math.exp(-dt * 9));
    const x = Math.abs(this.u) / (this.rev ? 12 : p.gears[this.gear - 1]),
      spin = this.slip > 0.3 && inp.gas > 0.5 && p.drive !== 'fwd' ? 0.12 : 0,
      rp = inp.clutch
        ? 950 + inp.gas * (p.redline - 950)
        : 950 + clamp(x + spin, 0, 1.03) * (p.redline - 950) + (x < 0.3 ? inp.gas * 1900 * (1 - x / 0.3) : 0);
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
  sub(dt, inp, env, nos) {
    const k = this.k,
      p = this.spec,
      m = p.mass,
      I = m * 1.55,
      wet = 1 - 0.2 * env.wet * k.wet,
      u = this.u,
      au = Math.max(Math.abs(u), 3.2),
      sg = u < -0.3 ? -1 : 1,
      down = p.aero * u * u,
      shift = clamp(this.ax / G, -1.4, 1.2) * 0.19 * (this.ax < 0 ? k.dive : k.squat),
      W = m * G + down,
      Ff = W * clamp(0.5 - shift, 0.22, 0.78),
      Fr = W - Ff,
      mu = p.grip * 1.16 * wet;
    // steering: lock shrinks with speed so the front tyres sit near their best angle; castor turns the wheels into a slide
    const beta = Math.atan2(this.w, au),
      fast = clamp((au - 22) / 45, 0, 1),
      sliding = clamp((Math.abs(beta) - 0.1) * 5, 0, 1),
      best = lerp(0.125, 0.03, fast) * p.steer * (1 - 0.3 * sliding),
      turn = Math.atan((L * mu * G * (1 + down / (m * G))) / (au * au)),
      lim = Math.min(0.56 * k.lock, turn + best);
    const d =
      this.steer * lim * sg +
      clamp(beta * lerp(0.66, 0.95, fast) * k.caster, -0.6 * k.lock, 0.6 * k.lock) * clamp((Math.abs(u) - 6) / 8, 0, 1);
    const af = Math.atan2(this.w + AF * this.r, au) - d * sg,
      ar = Math.atan2(this.w - AR * this.r, au);
    // engine, brakes
    let gas = inp.gas,
      brk = inp.brake;
    if (brk > 0.1 && u < 0.8 && gas < 0.1) this.rev = true;
    if (gas > 0.1 && u > -1) this.rev = false;
    let drive = 0,
      brake = brk * p.brake * wet * W * 0.96 * k.press;
    if (this.rev) {
      drive = u > -11 ? -brk * m * 3.6 : 0;
      brake = gas * p.brake * W * 0.8;
      if (gas > 0.1 && u > -1) this.rev = false;
    } else if (!(this.shift > 0)) drive = this.pull(Math.max(u, 0)) * gas * (1 - 0.32 * p.turbo * (1 - this.boost));
    if (nos) drive += (0.42 * p.power) / Math.max(u, 24) + m * 1.3;
    const kick = this.kick / 0.45;
    if (!this.rev) {
      if (inp.clutch) drive = 0;
      else if (kick) drive *= 1 + 0.9 * kick;
    }
    const split = p.drive === 'awd' ? k.split || 0.62 : p.drive === 'rwd' ? 1 : 0,
      capR = mu * Fr,
      capF = mu * Ff;
    let xr = drive * split,
      xf = drive * (1 - split);
    // a locked diff puts more down when the car is loaded sideways
    const loaded = clamp((Math.abs(this.r * u) / G) * 1.4, 0, 1),
      tracR = capR * k.driveGripR * (1 + 0.3 * k.lockR * loaded),
      tracF = capF * (1 + 0.3 * k.lockF * loaded),
      over = Math.max(0, Math.abs(xr) / tracR - 0.72) * k.spin + (inp.hand ? 0.5 * k.hand : 0) + 0.5 * kick * split;
    xr = clamp(xr, -tracR * 0.97, tracR * 0.97);
    xf = clamp(xf, -tracF * 0.9, tracF * 0.9);
    const bf = Math.min(brake * (k.bias || 0.6) * k.brakeGripF, capF * k.brakeGripF * 0.97),
      br = Math.min(brake * (k.bias ? 1 - k.bias : 0.4) + (inp.hand ? capR * 0.5 * k.hand : 0), capR * 0.97),
      dirn = u > 0.15 ? 1 : u < -0.15 ? -1 : 0;
    const lx = xf - bf * dirn,
      rx = xr - br * dirn;
    const keep = p.slide,
      latF = Math.sqrt(Math.max(0.2, 1 - (lx / capF) ** 2 * 0.82 * (brake && !this.rev ? k.brakeSteer : 1))),
      latR =
        Math.sqrt(Math.max(0.26, 1 - (rx / capR) ** 2 * 0.8)) *
        (inp.hand && Math.abs(u) > 5 ? Math.max(0.2, 1 - 0.5 * k.hand) : 1) *
        (1 - clamp(over, 0, 0.5) * (0.32 + 0.3 * keep)) *
        (1 - 0.45 * kick * split);
    const hold = sliding * gas * (0.1 + 0.16 * keep) * (1 - fast) * k.slidePush,
      run = 1 - sliding * (0.12 + 0.48 * keep) * Math.max(gas, inp.hand) * (1 - 0.6 * fast),
      yf = -capF * tyre(af * k.stiffF) * latF * 0.97 * run * k.gripF,
      yr = -capR * tyre(ar * k.stiffR) * latR * run * (1.05 + 0.1 * fast - hold) * k.gripR,
      drag =
        (p.drag * (1 - 0.36 * (env.draft || 0)) * u * u + m * 0.16 * k.roll) * Math.sign(u) * Math.min(1, Math.abs(u) / 2) +
        (gas < 0.05 && !this.rev ? m * 0.55 * clamp(u / 12, 0, 1) : 0);
    const cd = Math.cos(d),
      sd = Math.sin(d),
      fx = lx * cd - yf * sd + rx - drag,
      fy = yf * cd + lx * sd + yr;
    let r2 = this.r + ((AF * (yf * cd + lx * sd) - AR * yr) / I) * dt,
      w2 = this.w + (fy / m - u * this.r) * dt,
      u2 = u + (fx / m + this.w * this.r) * dt;
    if (dirn && u2 * u < 0 && drive === 0) u2 = 0;
    if (sliding > 0 && Math.abs(u) > 5) {
      // a slide answers to the wheel: steer in to hold the angle, off to gather it up, across to swing it over
      const big = lerp(0.22, 0.66, keep) * (0.45 + 0.55 * Math.max(gas, inp.hand)) * (1 - 0.45 * fast) * k.hold,
        same = this.steer * beta < 0,
        aim = same ? -this.steer * big : -this.steer * big * 0.45,
        rp = fy / (m * au),
        gain = same ? 2.6 : 2.2 + 1.8 * Math.abs(this.steer),
        a = 1 - Math.exp(-dt * 11 * sliding * k.help);
      r2 = lerp(r2, clamp(rp + gain * (beta - aim), -3.2, 3.2), a);
      const push = gas * sliding * (0.36 + 0.34 * keep) * mu * G * Math.abs(Math.sin(beta)) * dt * k.slidePush;
      u2 += push * Math.cos(beta);
      w2 += push * Math.sin(beta);
    }
    let damp = 0.9 + 1.4 * (1 - keep) + 2.6 * fast + 5 * clamp(Math.abs(beta) - 0.62 * k.lock, 0, 1); // damping, less for cars that like to slide
    const extra =
      k.damp + (gas < 0.05 ? k.dampCoast : k.dampPower * gas * (1 - sliding)) + 1.2 * (k.help - 1) * clamp(Math.abs(beta) * 4, 0, 1);
    if (extra) damp = Math.max(0.2, damp + extra);
    r2 *= 1 - dt * damp;
    const slow = 1 - clamp((Math.abs(u) - 1.5) / 5, 0, 1);
    if (slow > 0) {
      const rk = (u * Math.tan(d)) / L;
      r2 = lerp(r2, rk, slow * Math.min(1, dt * 30));
      w2 = lerp(w2, rk * AR, slow * Math.min(1, dt * 30));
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
    this.lockLeft = clamp(1 - Math.abs(this.beta) / (0.62 * k.lock), 0, 1);
    this.lockOut = Math.abs(u2) > 5 && this.lockLeft < 0.06;
    this.slipF = af * k.stiffF; // measured against each tyre's own peak
    this.slipR = ar * k.stiffR;
    this.braking = brake && !this.rev ? 1 - latF : 0; // share of front cornering the brakes are using up
    const wheel = clamp(over * 1.6, 0, 1) * clamp(1.2 - Math.abs(u2) / 30, 0, 1);
    this.slip = lerp(
      this.slip,
      Math.abs(u2) < 2 && !gas
        ? 0
        : clamp(Math.max((Math.abs(ar) - 0.085) * 4.2, wheel * gas, inp.hand && Math.abs(u2) > 4 ? 0.75 : 0), 0, 1),
      Math.min(1, dt * 14),
    );
    this.lock = lerp(this.lock, clamp((Math.abs(af) - 0.17) * 4, 0, 1) * clamp(Math.abs(u2) / 8, 0, 1), Math.min(1, dt * 14));
    // walls: scrape along them, lose what you drove into them
    const reach = (Math.abs(Math.cos(this.psi)) * this.width) / 2 + (Math.abs(Math.sin(this.psi)) * this.length) / 2,
      max = env.half - reach;
    if (Math.abs(this.lat) > max) {
      const side = Math.sign(this.lat),
        into = this.across() * side;
      this.lat = side * max;
      if (into > 0) {
        let s2 = this.along();
        const loss = Math.min(Math.abs(s2) * 0.6, into * 0.75 + 0.02);
        s2 -= Math.sign(s2) * loss;
        this.setRoad(s2, -side * into * 0.22);
        const flat = Math.abs(this.psi) < Math.PI / 2 ? 0 : Math.PI * Math.sign(this.psi);
        this.psi = lerp(this.psi, flat, clamp(into * 0.035, 0.004, 0.5));
        this.r *= 0.55;
        if (!this.hit || into > this.hit.v) this.hit = { v: into, side, kind: 'wall' };
      }
    }
  }
}

/** Best speed at every 5 m of a stretch of road for a given car: what the rivals aim for, and how par times are found. */
export function profile(spec, curveAt, len, { skill = 1, wet = 0, line = 0.62 } = {}) {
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
      v[i] = Math.min(v[i], Math.sqrt(q * q + 2 * bd * 5));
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
    q = Math.min(g, q + Math.max(0, accel(spec, q)) * f * 0.05);
    s += q * 0.05;
    t += 0.05;
  }
  return t;
}
