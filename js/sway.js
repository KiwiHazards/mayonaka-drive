// How a car's body moves on its springs (車体の動き): it squats and dives, leans in a bend, floats over a crest, sinks when it lands and nods
// at each gear change. Looks only: nothing here reaches the physics. Every car has springs, dampers and roll bars of its own, worked out from its
// record (weight, height, track), its setup sheet and its suspension parts. The body turns on its wheels, which stay on the road.
// `camp.sway` holds one Sway: `step` moves the player's body once a step of the drive, `frame` everybody else's near by once a frame.
// Pure numbers, no DOM and no scene: runs in Node too (tools/sway.mjs).
import { recordOf } from './carlist.js';
import { modelOf } from './finds.js';

const { min, max, abs, sin, cos, exp, tanh, sqrt, atan2, PI } = Math,
  clamp = (v, a, b) => max(a, min(b, v)),
  G = 9.81;

// ---------------------------------------------------------------- the balance
/** By suspension parts, 0 factory to 4 active: how much stiffer the springs are, the dampers (1 would be no swing at all), the bars */
const LEVEL = { spring: [1, 1.2, 1.42, 1.72, 2], damp: [0.24, 0.31, 0.39, 0.5, 0.62], bar: [0, 0.08, 0.17, 0.3, 0.45] };
const SOFT = 0.74, // the springs of a car that is sold for its comfort (`soft` in its record)
  PACE = 1.42, // swings a second of a body on ordinary springs
  LEAN = 0.088, // radians: nobody leans further
  NOD = 0.055,
  TUCK = 0.012, // metres a tyre may go up behind the edge of its arch: it stands that far inside the wing
  HANG = 0.05, // metres the wheels drop out of their arches before they leave the road
  HARDEST = 15; // m/s2: more than this is a crash and shows as a kick
/** The road's own waves: [length in metres, height, how much left and right differ] */
const WAVES = [
  [43, 0.0075, 0.2],
  [19, 0.0046, 0.45],
  [8.3, 0.0025, 0.9],
  [3.7, 0.0012, 1.6],
];
/** How rough each place is, by its number (js/net.js): street, expressway, bridge, downtown, the pass, the car park */
const ROUGH = [0.9, 0.55, 0.5, 1, 1.15, 0.35];

// ---------------------------------------------------------------- one body on its springs
/** A weight on a spring with a damper, `to` its rest: moved on by dt exactly, so 20 steps a second swing as 144 do.
 *  o[k] is where it is, o[v] how fast; w its pace in radians a second, z its damper */
export function swing(o, k, v, to, w, z, dt) {
  const y = o[k] - to,
    u = o[v],
    d = w * sqrt(1 - z * z),
    e = exp(-z * w * dt),
    c = cos(d * dt),
    s = sin(d * dt),
    b = (u + z * w * y) / d;
  o[k] = to + e * (y * c + b * s);
  o[v] = e * (u * c - ((z * w * u + w * w * y) / d) * s);
}
const soften = (x, most) => most * tanh(x / most);

/**
 * What a car's body does. car: {id, mass, setup, ride (suspension parts, 0 to 4), drop (metres it was lowered by), power (watts),
 * arch, tyre (radii), hub (height of the arch's middle), axles [front z, rear z], half (half the track), roof (height), soft}. What is missing comes from the record.
 */
export function tune(car = {}) {
  const r = recordOf(modelOf(car.id)),
    set = car.setup || r?.setup || {},
    lv = clamp(car.ride | 0, 0, 4),
    kg = car.mass || r?.stats.kg || 1200,
    roof = car.roof || r?.roof?.y || 1.35,
    light = clamp((r?.stats.kg || kg) / kg, 0.85, 1.3), // the same springs under less weight
    k = LEVEL.spring[lv] * light * ((car.soft ?? r?.soft) ? SOFT : 1),
    kF = ((set.springF ?? 100) / 100) * k,
    kR = ((set.springR ?? 100) / 100) * k,
    w = 2 * PI * PACE * ((kF + kR) / 2) ** 0.6,
    [zf, zr] = car.axles || [-1.25, 1.2],
    a = (zr - zf) / 2,
    x = car.half || 0.73,
    bar = 1 + 0.08 * ((set.arbF ?? 5) + (set.arbR ?? 5)) + LEVEL.bar[lv],
    high = 0.37 * roof - (car.drop || 0), // the middle of its weight
    lean = (high - 0.07) / max(8, w * w * x * x * bar - G * high),
    nod = (0.7 * high) / (w * w * a * a),
    z = LEVEL.damp[lv] * ((car.soft ?? r?.soft) ? 0.84 : 1);
  return {
    w,
    z,
    wr: w * 1.12 * sqrt(bar / 1.8), // a body rolls and nods a little quicker than it bounces
    wp: w * 1.05,
    lean, // radians for each m/s2
    dive: nod * ((kF + kR) / 2 / kF) ** 0.6,
    squat: nod * ((kF + kR) / 2 / kR) ** 0.6,
    zf,
    zr,
    a,
    x,
    gap: max(0.004, (car.hub ?? car.tyre ?? 0.305) + (car.arch || 0.345) - 2 * (car.tyre || 0.305) - (car.drop || 0)) + TUCK, // how far a wing may come down over its wheel
    kick: clamp((car.power || (r?.stats.kw || 110) * 1000) / kg / 130, 0.35, 1.8), // what a change of gear is worth
    sink: (0.4 * (r?.stats.aero || 0)) / kg, // m/s2 for each (m/s)2 of wind pressing it down
  };
}

/** Lift the body where a wing would come down on its tyre: heave h (up), pitch p (nose up), roll q (left side down). Gives the heave */
export function clear(T, h, p, q) {
  const low = max(T.zf * p, T.zr * p) + abs(q) * T.x - h, // how far the lowest wing has come down
    over = low - T.gap,
    s = 0.004;
  return over > 6 * s ? h + over : over < -6 * s ? h : h + s * Math.log1p(exp(over / s)); // no edge where it begins
}

/** The road under one axle: height in metres at s, and [1] how it falls to the right */
const wave = [0, 0];
function road(s, rough, step) {
  wave[0] = wave[1] = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const [long, high, odd] = WAVES[i],
      seen = clamp(long / max(step, 1e-3) - 2, 0, 1); // too short to be drawn at this many pictures a second
    if (!seen) continue;
    const k = (2 * PI * s) / long;
    wave[0] += high * rough * seen * sin(k + i * 2.1);
    wave[1] += high * rough * seen * odd * sin(k * 1.31 + i * 1.3);
  }
  return wave;
}

/** The numbers of the player's body that Rewind keeps */
export const KEPT = 'p vp q vq h vh ay side gear rpm twist climb air fall sore old'.split(' ');

export class Body {
  constructor() {
    this.T = tune();
    this.rest();
  }
  rest() {
    for (const k of KEPT) this[k] = 0;
    // old: 0 until the first step has seen how the car moves
    this.pitch = this.roll = this.heave = 0;
  }
  /** One step. i: {ax, ay, u (along its nose), s, along (m/s along the road), gear, rpm, climb (m/s the road goes up), air, rough,
   *  joint (metres between the joints of an expressway, 0 none), joints (where the first is), rail, hit {v, side}, lean, shimmy, still} */
  step(i, dt) {
    if (!(dt > 0)) return this.show(i);
    const { T } = this,
      now = i.still ? 0 : 1,
      first = !this.old,
      ease = t => 1 - exp(-dt / t);
    // what the road does under it
    let up = 0,
      nod = 0,
      tip = 0,
      kick = 0,
      tilt = 0;
    const far = abs(i.along * dt),
      air = i.air > HANG;
    if (now && !air && i.rough > 0) {
      const roll = min(1, abs(i.u) / 9),
        d = i.s != null ? sign(i.along) : 1,
        f = road(i.s + d * -T.zf, i.rough * roll, far),
        [f0, f1] = f,
        [r0, r1] = road(i.s - d * T.zr, i.rough * roll, far);
      up = (f0 + r0) / 2;
      nod = (f0 - r0) / (2 * T.a);
      tip = ((f1 + r1) / 2 / (2 * T.x)) * d;
      if (far > 0 && far < 8) {
        const hard = min(1, abs(i.along) / 22);
        for (const [z, way] of [
          [-T.zf, 1],
          [-T.zr, -1],
        ]) {
          // one axle after the other over a joint of the bridge deck, or a rail
          const at = i.s + d * z,
            was = at - i.along * dt;
          let n = 0;
          if (i.joint && Math.floor((at - i.joints) / i.joint) !== Math.floor((was - i.joints) / i.joint)) n = 0.032;
          if (i.rail != null) for (const e of [-0.53, 0.53]) if (at > i.rail + e !== was > i.rail + e) n += 0.045;
          kick += n * hard * (T.w / 9);
          tilt += (way * n * hard * (T.w / 9)) / T.a;
        }
      }
    }
    // a road that falls away takes the weight off the springs; one that rises presses the car into them
    const bent = first || abs(i.climb - this.climb) > 4 ? 0 : clamp((i.climb - this.climb) / dt, -14, 14);
    this.climb = i.climb;
    if (!air) up -= clamp(bent / (T.w * T.w), -0.06, 0.06);
    up -= min(0.014, (T.sink * i.u * i.u) / (T.w * T.w)); // the wind presses it down
    // in the air, and down again
    if (air) {
      if (this.air > 0) this.fall += ((i.air - this.air) / dt - this.fall) * ease(0.03);
    } else if (this.air > HANG) {
      const hard = clamp(-this.fall, 0, 9);
      this.vh -= min(1.25, 0.24 * hard);
      this.vp -= min(0.22, 0.035 * hard); // the nose goes on down
      this.fall = 0;
    }
    this.air = i.air;
    this.old = 1;
    // forwards and sideways
    const side = first ? 0 : (i.w - this.side) / dt;
    this.side = i.w;
    this.ay += (clamp(i.u * i.r + side, -HARDEST, HARDEST) * now - this.ay) * ease(0.05);
    const ax = clamp(i.ax, -HARDEST, HARDEST) * now,
      push = air ? 0 : 1;
    // an engine that revs at a standstill twists the car on its mounts
    const rev = first ? 0 : clamp((i.rpm - this.rpm) / dt / 16000, -1, 1) * clamp(1.2 - abs(i.u) / 4, 0, 1);
    this.rpm = i.rpm;
    this.twist += (rev - this.twist) * ease(0.06);
    // a change of gear: the push is gone for a moment and comes back
    if (!first && i.gear !== this.gear && i.gear > 1 && i.u > 3 && !air) this.vp -= 0.085 * T.kick * (i.gear > this.gear ? 1 : 0.6);
    this.gear = i.gear;
    // a wall, a kerb, another car
    this.sore = max(0, this.sore - dt);
    if (i.hit && i.hit.v > 1.5 && !this.sore) {
      const v = min(12, i.hit.v);
      this.vq -= i.hit.side * v * 0.045;
      this.vh += v * 0.018;
      this.sore = 0.3;
    }
    this.vh += kick;
    this.vp += tilt;
    swing(this, 'p', 'vp', soften(ax * push * (ax < 0 ? T.dive : T.squat), NOD) + nod, T.wp, T.z, dt);
    swing(
      this,
      'q',
      'vq',
      soften(this.ay * push * T.lean, LEAN) + tip + 1.5 * (i.shimmy || 0) + this.twist * 0.011 * T.kick,
      T.wr,
      T.z,
      dt,
    );
    swing(this, 'h', 'vh', up, T.w, T.z, dt);
    // the stops: a body thrown onto them comes back at once, not after a dive through the road
    const low = -T.gap - 0.02;
    if (this.h < low) {
      this.h = low;
      if (this.vh < 0) this.vh *= -0.25;
    }
    this.show(i);
  }
  show(i) {
    this.pitch = clamp(this.p, -0.075, 0.075);
    this.roll = clamp(this.q, -0.11, 0.11) - (i?.lean || 0);
    this.heave = min(0.085, clear(this.T, this.h, this.pitch, this.roll));
  }
}
const sign = v => (v < 0 ? -1 : 1);
/** Of the height of a car off the ground, how much is wheels still hanging down to the road */
export const hang = air => clamp(air || 0, 0, HANG);

// ---------------------------------------------------------------- everybody else
/** The traffic by its length: [springs' swings a second, damper, radians of lean and of nod for each m/s2, half track, half base] */
const sizes = long =>
  long > 7
    ? [1.05, 0.2, 0.0098, 0.0034, 0.95, long * 0.3, 0.05]
    : long < 3.6
      ? [1.3, 0.22, 0.0105, 0.005, 0.6, 1, 0.045]
      : [1.3, 0.24, 0.0078, 0.0042, 0.72, long * 0.28, 0.04];
/** The same springs in short: no road under it, no gears. It sees how a car moves, so a film (js/replay.js) needs nothing on its tape */
export class Nod {
  constructor(T) {
    this.T = T;
    this.on = false;
  }
  /** Where the car stands now: x, z, and a, its heading. out: {on, pitch, roll, heave}, read by the car's own update */
  step(x, z, a, s, dt, out) {
    const { T } = this;
    let dx = x - this.x,
      dz = z - this.z;
    const new_ = !this.on || dx * dx + dz * dz > (90 * dt + 1) ** 2;
    this.x = x;
    this.z = z;
    const turn = new_ ? 0 : atan2(sin(a - this.a), cos(a - this.a));
    this.a = a;
    if (new_) {
      this.on = true;
      this.v = NaN;
      this.ax = this.ay = this.p = this.vp = this.q = this.vq = this.h = this.vh = 0;
    } else if (dt > 0) {
      const v = (dx * sin(a) - dz * cos(a)) / dt,
        ax = this.v === this.v ? clamp((v - this.v) / dt, -40, 40) : 0,
        ay = clamp((v * turn) / dt, -20, 20);
      this.v = v;
      this.ax += (ax - this.ax) * (1 - exp(-dt / 0.14));
      this.ay += (ay - this.ay) * (1 - exp(-dt / 0.09));
      const [w0] = road(s, 0.8 * min(1, abs(v) / 9), abs(v * dt));
      swing(this, 'p', 'vp', soften(this.ax * (this.ax < 0 ? T.dive : T.squat), NOD), T.wp, T.z, dt);
      swing(this, 'q', 'vq', soften(this.ay * T.lean, LEAN), T.wr, T.z, dt);
      swing(this, 'h', 'vh', w0, T.w, T.z, dt);
    }
    out.on = true;
    out.pitch = clamp(this.p, -0.075, 0.075);
    out.roll = clamp(this.q, -0.11, 0.11);
    out.heave = clear(T, this.h, out.pitch, out.roll);
  }
}

/** What a built car's shape says to `tune`: h from js/fleet.js */
export const shapeOf = h => {
  const { S } = h.parts || {},
    { wheels, tyreR } = h.specs || {};
  return {
    id: h.id,
    ride: h.ride || 0,
    drop: h.drop || 0,
    ...(S ? { arch: S.arch, hub: S.hub, axles: S.axles } : null),
    ...(wheels && S ? { tyre: tyreR, half: abs(wheels[0][0]) } : null),
  };
};

const NEAR = 95; // metres from the camera: beyond it nobody sees a car lean
export class Sway extends Body {
  constructor(camp) {
    super();
    this.camp = camp;
    this.known = new WeakMap();
    this.seen = new Set();
    this.i = {};
  }
  /** The springs of the car the player sits in, worked out again when it is another, or has another setup or other parts */
  fit() {
    const { camp } = this,
      h = camp.E.hero(),
      { spec } = camp.body,
      ride = h?.ride || 0;
    if (spec === this.spec && h === this.car && ride === this.ride && h?.car === this.lent) return;
    Object.assign(this, { spec, car: h, ride, lent: h?.car });
    const { S } = h?.parts || {},
      long = camp.body.length;
    if (S) this.T = tune({ ...shapeOf(h), mass: spec.mass, setup: spec.setup, power: spec.power });
    else {
      // a borrowed one from the traffic
      const T = short(long);
      this.T = { ...T, lean: T.lean * (h?.roll || 1), kick: clamp(spec.power / spec.mass / 130, 0.35, 1.8), sink: 0 };
    }
  }
  /** After each step of the drive (js/campaign.js, sync) */
  step(dt) {
    const { camp, i } = this,
      b = camp.body,
      { S, calm } = camp.E,
      path = camp.path,
      far = camp.far;
    this.fit();
    const along = b.along();
    i.still = camp.mode === 'show';
    i.ax = b.ax;
    i.u = b.u;
    i.w = b.w;
    i.r = b.r;
    i.s = b.s;
    i.along = along;
    i.gear = b.rev ? -1 : b.gear;
    i.rpm = b.rpm;
    i.climb = (path.slope?.(b.s) || 0) * along;
    i.air = S.air || 0;
    i.rough = calm ? 0 : far ? (far.narrow ? 1.1 : 0.6) : (ROUGH[S.di] ?? 0.8);
    // the steel combs across the expressways: js/districts/shinjuku.js, js/districts/far.js
    i.joint = calm ? 0 : far ? (far.narrow ? 0 : 30) : S.di === 1 && !camp.ramps.on ? 40 : 0;
    i.joints = far ? 0 : 334;
    i.rail = far?.cross ? far.cross.at : null;
    i.hit = b.hit;
    i.lean = camp.gutter.lean;
    i.shimmy = camp.damageMode === 'full' ? camp.harm.jerk || 0 : 0; // a bent wheel (js/harm.js, live)
    super.step(i, dt);
    S.pitch = this.pitch;
    S.roll = this.roll;
    S.heave = this.heave;
  }
  /** Once a frame, when everybody stands where they are drawn: rivals, police and traffic near the camera */
  frame(dt) {
    const { camp, seen } = this,
      { E, replay } = camp;
    if (replay.on) dt = replay.dt;
    else if (E.busy()) dt = 0;
    if (!(dt > 0)) return;
    const c = E.rig.cam.position;
    this.t = (this.t || 0) + 1;
    this.each((o, long) => {
      const out = o.sway || o.fine?.sway,
        g = o.group;
      if (!out || !g.visible || long < 3) return; // two wheels lean by themselves
      const { x, z } = g.position;
      if ((x - c.x) ** 2 + (z - c.z) ** 2 > NEAR * NEAR) return;
      let n = this.known.get(o);
      if (!n || n.ride !== (o.ride || 0)) {
        this.known.set(o, (n = new Nod(o.parts?.S ? tune(shapeOf(o)) : short(long))));
        n.ride = o.ride || 0;
        n.out = out;
      }
      n.t = this.t;
      seen.add(n);
      const q = g.quaternion; // a film sets this and not the angles
      n.step(x, z, atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), x + z, dt, out);
    });
    for (const n of seen) if (n.t !== this.t) (seen.delete(n), quiet(n)); // gone, or too far off
  }
  each(f) {
    const { camp } = this;
    for (const t of camp.E.traffic) if (t.on) f(t.o, t.body || t.len || t.ty.length);
    for (const c of camp.ramps.cars) f(c.t.o, c.t.len);
    for (const r of camp.rivals) f(r.o, 4.5);
    for (const u of camp.police.units) if (u.busy) f(u.o, u.ty.length);
    if (camp.job) for (const c of camp.job.cars) f(c.o, 4.8);
    if (camp.duo?.o) f(camp.duo.o, 4.5);
  }
  /** Casual mode: everybody as they were */
  clear() {
    for (const n of this.seen) quiet(n);
    this.seen.clear();
  }
}
const quiet = n => {
  n.on = n.out.on = false;
  n.out.pitch = n.out.roll = n.out.heave = 0;
};
/** Springs of a car that has no record, by its length */
export function short(long) {
  const [hz, z, lean, nod, x, a, gap] = sizes(long),
    w = 2 * PI * hz;
  return { w, z, wr: w * 1.12, wp: w * 1.05, lean, dive: nod, squat: nod, zf: -a, zr: a, a, x, gap, kick: 0.6, sink: 0 };
}
