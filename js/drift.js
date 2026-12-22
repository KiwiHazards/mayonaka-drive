// Watches the car slide: the angle gauge, clean-slide feats and the notes the mechanic reads.
import { Body, FULL } from './drive.js';
import { SLIDER, snap, change } from './setup.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEG = 180 / Math.PI;
const SPAN = 30, // seconds in one slice of memory
  SPANS = 6; // the mechanic remembers about three minutes of driving
const blank = () => ({
  drive: 0,
  slide: 0,
  angle: 0,
  best: 0,
  wobble: 0,
  entry: 0,
  starts: 0,
  how: {},
  lockOuts: 0,
  spins: 0,
  push: 0,
  wheelspin: 0,
  limiter: 0,
  braking: 0,
  hand: 0,
});
/** Seconds of wheelspin in a straight full-throttle run from a walking pace: how a change is tried before it is offered. */
export function spinTime(spec, keys) {
  const b = new Body(spec),
    env = { curve: () => 0, half: 1e6, wet: 0, draft: 0 },
    input = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0, pad: !keys };
  b.place(0, 0, 3);
  let t = 0;
  for (let i = 0; i < 360; i++) {
    b.step(1 / 60, input, env);
    if (b.slip > 0.35) t += 1 / 60;
  }
  return t;
}
const HOW = { clutch: 'a clutch kick', hand: 'the handbrake', brake: 'the brakes', lift: 'lifting off', flick: 'a flick', power: 'power' };

const REST = 25; // seconds between two feats of a kind: each also raises the skill multiplier, so more would change what drifting pays

export class DriftLog {
  constructor() {
    this.reset();
    this.feats = [];
  }
  reset() {
    this.spans = [blank()];
    this.car = null;
    this.spec = null;
    this.t = 0;
    this.sliding = false;
    this.calm = 9; // seconds since the last slide
    this.side = 0;
    this.held = 0;
    this.pull = 0; // seconds the handbrake was last held
    this.mean = 0;
    this.ref = 0;
    this.steady = 0;
    this.ago = { clutch: 9, hand: 9, brake: 9, lift: 9, flick: 9 };
    this.last = { gas: 0, steer: 0, steerAgo: 9, lockOut: false, hand: 0 };
    this.spun = false;
    this.cool = { hold: 0, swap: 0 };
    this.g = null;
  }
  step(dt, body, input, env, S) {
    const p = body.spec,
      car = `${p.power}|${p.mass}|${p.redline}`;
    if (car !== this.car) {
      this.reset();
      this.car = car;
    }
    this.spec = p;
    this.keys = !input.pad;
    this.t += dt;
    if (this.t > SPAN) {
      this.t = 0;
      this.spans.push(blank());
      if (this.spans.length > SPANS) this.spans.shift();
    }
    const n = this.spans[this.spans.length - 1],
      v = body.speed,
      a = Math.abs(body.beta),
      ago = this.ago,
      last = this.last;
    if (v > 3) n.drive += dt;
    for (const k in ago) ago[k] += dt;
    for (const k in this.cool) this.cool[k] -= dt;
    if (input.clutch) ago.clutch = 0;
    if (input.hand) ago.hand = 0;
    if (input.brake > 0.3) ago.brake = 0;
    if (last.gas > 0.5 && input.gas < 0.2) ago.lift = 0;
    last.steerAgo += dt;
    const way = Math.abs(input.steer) > 0.35 ? Math.sign(input.steer) : 0;
    if (way) {
      if (last.steer && way !== last.steer && last.steerAgo < 0.45) ago.flick = 0;
      last.steer = way;
      last.steerAgo = 0;
    }
    if (input.hand && !last.hand && v > 8) n.hand++;
    if (input.hand) this.pull = last.hand ? this.pull + dt : dt;
    last.hand = input.hand;
    last.gas = input.gas;

    // a slide: more than 10 degrees at a real speed
    const now = v > 8 && body.u > 0 && a > (this.sliding ? 0.14 : 0.175);
    if (body.hit) this.held = this.steady = this.side = 0;
    if (now) {
      const side = Math.sign(body.beta),
        deg = a * DEG;
      if (!this.sliding || side !== this.side) {
        const switched = this.side && side !== this.side && (this.sliding || this.calm < 1.2) && this.held > 0.6;
        if (switched && !this.spun && !body.hit && this.cool.swap <= 0) {
          this.feats.push({ name: 'Clean switch', pts: 150 });
          this.cool.swap = REST;
        }
        const how = ['clutch', 'hand', 'flick', 'brake', 'lift'].find(k => ago[k] < (k === 'brake' || k === 'lift' ? 0.6 : 0.9)) || 'power';
        n.how[how] = (n.how[how] || 0) + 1;
        n.starts++;
        n.entry += v * 3.6;
        this.side = side;
        this.held = 0;
        this.mean = deg;
        this.ref = deg;
        this.steady = 0;
      }
      this.held += dt;
      this.calm = 0;
      n.slide += dt;
      n.angle += deg * dt;
      if (a < 0.95) n.best = Math.max(n.best, deg);
      this.mean += (deg - this.mean) * Math.min(1, dt * 2);
      n.wobble += Math.abs(deg - this.mean) * dt;
      if (Math.abs(deg - this.ref) < 4 && deg > 14) this.steady += dt;
      else {
        this.ref = deg;
        this.steady = 0;
      }
      if (this.steady >= 2.5 && this.cool.hold <= 0) {
        this.feats.push({ name: 'Clean hold', pts: 150 });
        this.cool.hold = REST;
        this.steady = 0;
      }
      if (body.lockOut && !last.lockOut && a < 0.95) n.lockOuts++;
    } else {
      this.calm += dt;
      this.steady = 0;
    }
    last.lockOut = now && body.lockOut;
    this.sliding = now;
    if (!this.spun && v > 6 && (a > 1.2 || body.u < -2)) {
      // reversing, or turning round on a long pull of the handbrake, is on purpose
      if (!body.rev && !(ago.hand < 2 && this.pull > 0.6)) n.spins++;
      this.spun = true;
      this.side = 0;
    } else if (this.spun && a < 0.3 && body.u > 3) this.spun = false;

    const top = p.gears.length;
    if (!now && v > 12 && Math.abs(body.steer) > 0.7 && !input.hand) {
      const f = Math.abs(body.slipF),
        r = Math.abs(body.slipR);
      if (f - r > 0.102) n.push += dt;
    }
    if (input.gas > 0.6 && body.slip > 0.35 && Math.abs(body.slipR) < 0.11 && v > 3 && !input.hand) n.wheelspin += dt;
    if (body.gear === top && body.u / p.gears[top - 1] > 0.985 && input.gas > 0.5) n.limiter += dt;
    if (input.brake > 0.4 && Math.abs(body.steer) > 0.45 && v > 12 && body.braking > 0.3) n.braking += dt;

    // the gauge stays up for a moment as a slide ends or changes sides
    this.g =
      this.calm < 0.35 && v > 6
        ? {
            deg: Math.round(a * DEG),
            kmh: v * 3.6,
            lock: FULL * body.k.lock * DEG,
            left: body.lockLeft,
            front: clamp(Math.abs(body.slipF) / 0.21, 0, 1),
            rear: clamp(Math.abs(body.slipR) / 0.21, 0, 1),
            side: this.side,
          }
        : null;
  }
  /** One-off skill feats earned since the last call */
  take() {
    return this.feats.length ? this.feats.splice(0) : this.feats;
  }
  /** What the slide gauge draws, or null when not sliding */
  hud() {
    const g = this.g;
    if (!g) return null;
    // a slower slide can carry more angle
    const mid = clamp(42 - (g.kmh - 50) * 0.1, 26, 42),
      hi = Math.round(Math.max(18, Math.min(mid + 6, g.lock - 3)));
    return { deg: g.deg, lo: Math.round(Math.min(mid - 6, hi - 8)), hi, left: g.left, front: g.front, rear: g.rear, side: g.side };
  }
  stats() {
    const sum = blank();
    for (const s of this.spans) {
      for (const k in sum) if (k !== 'how' && k !== 'best') sum[k] += s[k];
      sum.best = Math.max(sum.best, s.best);
      for (const k in s.how) sum.how[k] = (sum.how[k] || 0) + s.how[k];
    }
    return {
      ...sum,
      angle: sum.slide ? sum.angle / sum.slide : 0,
      wobble: sum.slide ? sum.wobble / sum.slide : 0,
      entry: sum.starts ? sum.entry / sum.starts : 0,
    };
  }
  /**
   * The mechanic's reading for the car whose spec is given: { ready, stats, findings }, or null when this car has not been driven.
   * A finding is { id, text, key, from, to, done }: key is the one setting to change, done means it has been changed since.
   */
  report(spec) {
    if (!spec || `${spec.power}|${spec.mass}|${spec.redline}` !== this.car || !this.spec?.setup) return null;
    const s = this.stats(),
      used = this.spec.setup,
      def = spec.setupDef,
      out = [];
    if (s.drive < 20) return { ready: false, stats: s, findings: out };
    const sec = x => x.toFixed(1),
      times = x => (x === 1 ? 'once' : x === 2 ? 'twice' : `${x} times`);
    // suggest one change, worded with the numbers; returns false if the slider has no room left
    const add = (id, seen, key, delta, label) => {
      const from = used[key],
        to = snap(key, from + delta, def);
      if (to === null || to === from) return false;
      const u = SLIDER[key].unit,
        unit = u === 'deg' ? ' degrees' : u ? (u === '%' ? '%' : ' ' + u) : '';
      out.push({ id, key, from, to, done: spec.setup[key] !== from, text: `${seen} ${label} ${from} to ${to}${unit}.` });
      return true;
    };
    if (s.spins >= 2)
      add('spins', `You spun ${times(s.spins)}.`, 'help', 20, 'Slide help') ||
        add('spins', `You spun ${times(s.spins)}.`, 'diffCoast', 20, 'Lock off power');
    // enough lock to leave room above the biggest angle you held
    if (s.lockOuts >= 3) {
      const need = Math.ceil((def.lock * s.best * 1.18) / (FULL * DEG));
      add('lock', `You ran out of steering lock ${times(s.lockOuts)}.`, 'lock', clamp(need - used.lock, 5, 13), 'Lock');
    }
    if (s.push > 2) add('push', `The front pushed wide for ${sec(s.push)} s.`, 'presF', -0.2, 'Front pressure');
    if (s.wheelspin > 2.5) {
      // which change helps depends on the car: try each from a standing start and offer the first that clearly works
      const now = spinTime(this.spec, this.keys),
        tries = [
          ['fd', -0.3, 'Final drive'],
          ['g1', -0.3, 'Gear 1'],
          ['camberR', 0.8, 'Rear camber'],
          ['fd', -0.6, 'Final drive'],
          ['fd', -1, 'Final drive'],
          ['g1', -0.45, 'Gear 1'],
          ['fd', -1.25, 'Final drive'],
          ['ramp', 0.25, 'Throttle ramp'],
        ];
      for (const [key, delta, label] of tries) {
        const to = snap(key, used[key] + delta, def);
        if (to === null || to === used[key] || (key === 'ramp' && !this.keys)) continue;
        if (spinTime(change(this.spec, key, to), this.keys) > now * 0.85) continue;
        if (add('wheelspin', `The rear wheels spun for ${sec(s.wheelspin)} s.`, key, delta, label)) break;
      }
    }
    if (s.limiter > 2) add('limiter', `You sat on the limiter in top for ${sec(s.limiter)} s.`, 'fd', -0.25, 'Final drive');
    if (s.braking > 1.2) add('braking', `Braking took your steering for ${sec(s.braking)} s.`, 'pressure', -15, 'Brake pressure');
    if (s.slide < 2 && s.hand >= 4) add('hand', `${s.hand} handbrake pulls, hardly any slide.`, 'hand', 25, 'Handbrake');
    // one change per setting, at most four
    const seen = new Set(),
      findings = out.filter(f => !seen.has(f.key) && seen.add(f.key)).slice(0, 4);
    const note = (id, text) => findings.length < 2 && findings.push({ id, text });
    if (s.starts) {
      const how = Object.entries(s.how).sort((a, b) => b[1] - a[1])[0][0];
      note(
        'angle',
        `${s.starts} slides, ${Math.round(s.angle)} degrees on average, ${Math.round(s.best)} at best, wobbling ${sec(s.wobble)}.`,
      );
      note('entry', `You mostly start them with ${HOW[how]}, at about ${Math.round(s.entry)} km/h.`);
    } else note('noslide', 'No slides yet, so nothing to say about your angle.');
    note('fine', 'Nothing else stands out. Leave it be.');
    return { ready: true, stats: s, findings };
  }
}
