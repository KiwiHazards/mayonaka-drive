// node tools/slides.mjs [OLD_REPO_DIR] : drifting, in Node. Drives all ten cars with what a player has (keys, or a stick) and
// checks the slides: start, hold, change of angle, swing to the other side, exit, 90 and 180 degree turns, donuts, turning from
// reverse, no spins without the handbrake, dry and wet, at 30, 60 and 120 steps a second. Prints the figures, exits 1 when a
// target is missed. With an older build: its figures too, and proof that gripping (no handbrake, no slide) is bit for bit the same.
import { resolve } from 'path';
const LATER = (await import('../js/lot.js')).LOT_IDS; // every car after the seven (js/cars); CARS=id,id for some
const load = async d => {
  const [a, b, c] = await Promise.all(['drive', 'career', 'setup'].map(f => import(resolve(d, `js/${f}.js`)).catch(() => null)));
  return { Body: a.Body, specOf: b.specOf, ids: process.env.CARS ? process.env.CARS.split(',').filter(id => b.CAR_STATS[id]) : [...b.CAR_IDS, ...['hakobi', 'shirakaba', 'shinkiro', ...LATER].filter((id, i, a) => b.CAR_STATS[id] && a.indexOf(id) === i)], sheet: c || { apply: (id, spec) => spec } };
};
const NEW = await load(new URL('..', import.meta.url).pathname),
  OLD = process.argv[2] ? await load(process.argv[2]) : null;
const REAL = process.env.REAL && (await import('../js/real.js')).Real;
const DEG = 180 / Math.PI,
  ROAD = 15.4, // metres between the walls of a downtown road
  LAG = 0.12, // a player's reaction time
  idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
let failed = 0,
  checks = 0;
const ok = (cond, text) => {
  checks++;
  if (!cond) (failed++, console.log('FAIL', text));
};
const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

/** One car on an open plane. go(t, input(t, seen), stop) runs until stop is true; seen is what the player saw LAG seconds ago. */
class Drive {
  constructor(m, id, kmh, { wet = 0, hz = 60, parts = {}, set = {} } = {}) {
    this.b = new m.Body(m.sheet.apply(id, m.specOf(id, parts), set));
    this.b.place(0, 0, kmh / 3.6);
    if (REAL && m === NEW) {
      const r = (this.b.real = new REAL()); // REAL=both|abs|none: the same with real handling (js/real.js), on warm tyres
      r.seat(id);
      r.aids(process.env.REAL !== 'none', process.env.REAL === 'both');
      r.reset(75);
    }
    this.env = { curve: () => 0, half: 1e6, wet, draft: 0 };
    this.dt = 1 / hz;
    this.t = this.head = this.last = 0;
    this.past = [];
    this.bad = 0;
  }
  /** Angle between where the car points and where it goes, degrees, positive in a slide round a right turn */
  get deg() {
    const { u, w } = this.b;
    return Math.hypot(u, w) < 0.8 ? 0 : -Math.atan2(w, u) * DEG;
  }
  go(sec, input, see) {
    const n = Math.round(sec / this.dt),
      b = this.b;
    for (let i = 0; i < n; i++) {
      const now = { deg: this.deg, head: this.head * DEG, u: b.u, v: b.speed };
      this.past.push(now);
      const seen = this.past[Math.max(0, this.past.length - 1 - Math.round(LAG / this.dt))];
      b.step(this.dt, { ...idle, ...input(i * this.dt, seen) }, this.env);
      this.head += wrap(b.psi - this.last);
      this.last = b.psi;
      this.t += this.dt;
      if (![b.s, b.lat, b.psi, b.u, b.w, b.r, b.slip, b.rpm].every(Number.isFinite)) this.bad++;
      if (see?.(this, (i + 1) * this.dt)) break;
    }
    ok(!this.bad, 'not a finite number');
    return this;
  }
}
/** Keys that hold an angle: steer in below it, off near it, across when far above. A stick eases instead. */
const keep = (want, stick) => (t, x) => ({
  gas: 1,
  steer: stick ? Math.max(-1, Math.min(1, (want - x.deg) / 18 + 0.45)) : x.deg < want ? 1 : x.deg > want + 14 ? -1 : 0,
});
const T = {
  /** seconds from pulling the handbrake to 15 degrees */
  start(m, id, kmh, o) {
    let at = 9;
    new Drive(m, id, kmh, o).go(1.5, t => ({ steer: 1, gas: 1, hand: +(t < 0.35) }), (d, t) => d.deg > 15 && (at = t));
    return at;
  },
  /** hold an angle for 12 s: the smallest and largest seen, and the speeds */
  hold(m, id, kmh, want, o = {}) {
    let lo = 999,
      hi = -999,
      v = [];
    const d = new Drive(m, id, kmh, o).go(0.35, () => ({ steer: 1, gas: 1, hand: 1 }));
    d.go(12, keep(want, o.stick), (d, t) => {
      if (t > 1.5) ((lo = Math.min(lo, d.deg)), (hi = Math.max(hi, d.deg)), v.push(d.b.speed * 3.6));
    });
    return { lo, hi, slow: Math.min(...v), end: v.at(-1) };
  },
  /** from a held slide, steer across: seconds to 20 degrees the other way, the most it reaches there, then back again */
  swing(m, id, kmh, o) {
    const d = new Drive(m, id, kmh, o).go(0.35, () => ({ steer: 1, gas: 1, hand: 1 })).go(1.2, keep(35)),
      out = [];
    let most = 0;
    for (const side of [-1, 1, -1]) {
      let at = 9;
      d.go(2, (t, x) => ({ gas: 1, steer: x.deg * side < 38 ? side : 0 }), (d, t) => {
        most = Math.max(most, Math.abs(d.deg));
        if (at > 8 && d.deg * side > 20) at = t;
      });
      out.push(at);
    }
    return { time: Math.max(...out), most };
  },
  /** let go of the wheel, or catch it with opposite lock and let go late: seconds to under 5 degrees, and the swing past straight */
  exit(m, id, kmh, how, o) {
    const d = new Drive(m, id, kmh, o).go(0.35, () => ({ steer: 1, gas: 1, hand: 1 })).go(1.2, keep(38));
    let at = 9,
      past = 0,
      catching = true;
    d.go(3.5, (t, x) => {
      if (x.deg < 12) catching = false;
      return { gas: how === 'lift' ? 0 : 1, steer: how === 'catch' && catching ? -1 : 0 };
    }, (d, t) => {
      if (Math.abs(d.deg) > 5) at = 9;
      else if (at > 8) at = t;
      past = Math.max(past, -d.deg);
    });
    return { time: at, past };
  },
  /** A turn into a crossing road: handbrake and wheel until the nose is most of the way round, then gas. side 1 right, -1 left.
   *  room: how wide the crossing road must be (all four corners, once past the edge of our own road). */
  ninety(m, id, kmh, side, o) {
    const from = -2.1,
      d = new Drive(m, id, kmh, o);
    let lo = 1e9,
      hi = -1e9,
      turned = 9,
      away = 9,
      pulled = true,
      wide = 0;
    d.go(5, (t, x) => {
      if (x.head * side > 62) pulled = false;
      if (pulled) return { steer: side, hand: 1, brake: +(kmh > 70) };
      const e = 90 - x.head * side; // then a tap to straighten up, as anyone would
      return { gas: 1, steer: Math.abs(e) > 7 && t > 1 ? Math.sign(e) * side : 0 };
    }, (d, t) => {
      const b = d.b,
        y = (from + b.lat) * side,
        c = Math.abs(Math.cos(b.psi)),
        q = Math.abs(Math.sin(b.psi)),
        rs = (c * b.length + q * b.width) / 2,
        ry = (q * b.length + c * b.width) / 2;
      wide = Math.max(wide, -y + ry); // must not need more than our own road either
      if (turned > 8 && d.head * side * DEG > 80) turned = t;
      if (away > 8 && t > 0.5 && b.lat * side > 1 && b.across() * side > 10) away = t;
      if (y + ry > ROAD / 2 && y - ry < 30) ((lo = Math.min(lo, b.s - rs)), (hi = Math.max(hi, b.s + rs)));
    });
    return { turned, away, room: hi - lo, wide, head: d.head * side * DEG };
  },
  /** Handbrake turn on the spot: pointed back the way it came. wide: road used, off: seconds until it drives away at 5 m/s */
  half(m, id, kmh, o) {
    const d = new Drive(m, id, kmh, o);
    let lo = 0,
      hi = 0,
      turned = 9,
      off = 9,
      pulled = true;
    d.go(6, (t, x) => {
      if (x.head > 148) pulled = false;
      if (pulled) return { steer: 1, hand: 1 };
      const e = 180 - x.head;
      return { gas: 1, steer: Math.abs(e) > 6 && x.u > 1 ? Math.sign(e) : 0 };
    }, (d, t) => {
      const b = d.b,
        r = (Math.abs(Math.sin(b.psi)) * b.length + Math.abs(Math.cos(b.psi)) * b.width) / 2;
      if (d.head < 3.1 || off > 8) ((lo = Math.min(lo, b.lat - r)), (hi = Math.max(hi, b.lat + r)));
      if (turned > 8 && d.head * DEG > 165) turned = t;
      if (off > 8 && turned < 9 && b.u > 5 && b.along() < -4) off = t;
    });
    return { turned, off, wide: hi - lo, far: d.b.s, head: d.head * DEG };
  },
  /** full lock and full gas from a standstill (hand: pulled for the first moment at 25 km/h): turns made in 8 s, and how wide */
  donut(m, id, hand, o) {
    const d = new Drive(m, id, hand ? 25 : 0, o);
    let x0 = 1e9, x1 = -1e9, angle = 0, n = 0;
    d.go(10, t => ({ steer: 1, gas: 1, hand: hand && t < 0.5 ? 1 : 0 }), (d, t) => {
      if (t < 5) return;
      ((x0 = Math.min(x0, d.b.lat)), (x1 = Math.max(x1, d.b.lat)), (angle += d.deg), n++);
    });
    return { turns: (d.head * DEG) / 360, wide: x1 - x0, angle: angle / n };
  },
  /** in reverse at 35 km/h: handbrake and wheel, then gas once round */
  jturn(m, id, o) {
    const d = new Drive(m, id, 0, o);
    d.b.rev = true;
    d.b.u = -9.7;
    let turned = 9,
      off = 9,
      pulled = true;
    d.go(6, (t, x) => {
      if (Math.abs(x.head) > 145) pulled = false;
      if (pulled) return { steer: 1, hand: 1 };
      const e = -180 - x.head;
      return { gas: 1, steer: Math.abs(e) > 6 && x.u > 1 ? Math.sign(e) : 0 };
    }, (d, t) => {
      if (turned > 8 && Math.abs(d.head) * DEG > 155) turned = t;
      if (off > 8 && turned < 9 && d.b.u > 5) off = t;
    });
    return { turned, off };
  },
};
const f1 = x => (x > 8.9 ? '-' : x.toFixed(2)),
  f0 = x => Math.round(x);

/** The figures for one build, a row per car */
function table(m, name, o = {}) {
  console.log(`\n${name}`);
  console.log('car      start 60/90/130 s   hold 30 (90)  hold 45 (90)  swing s  exit s   90 deg: s, road m   180: s, away s, road m  donut turns');
  for (const id of m.ids) {
    const s = [60, 90, 130].map(v => T.start(m, id, v, o)),
      a = T.hold(m, id, 90, 30, o),
      b = T.hold(m, id, 90, 45, o),
      w = T.swing(m, id, 90, o),
      e = T.exit(m, id, 90, 'let go', o),
      n = T.ninety(m, id, 75, 1, o),
      h = T.half(m, id, 70, o),
      d = T.donut(m, id, id === 'momo' || id === 'raiden', o);
    console.log(
      `${id.padEnd(8)} ${s.map(f1).join(' ').padEnd(19)} ${`${f0(a.lo)}..${f0(a.hi)}`.padEnd(13)} ${`${f0(b.lo)}..${f0(b.hi)}`.padEnd(13)} ${f1(w.time).padEnd(8)} ${f1(e.time).padEnd(8)} ${`${f1(n.turned)}, ${Math.abs(n.room) < 99 ? n.room.toFixed(1) : '-'}`.padEnd(19)} ${`${f1(h.turned)}, ${f1(h.off)}, ${h.wide.toFixed(1)}`.padEnd(22)} ${d.turns.toFixed(1)}`,
    );
  }
}
if (OLD) table(OLD, 'before');
table(NEW, 'now, dry');
table(NEW, 'now, wet', { wet: 1 });

// ---------------------------------------------------------------- the targets
const m = NEW,
  ways = [{}, { wet: 1 }, { hz: 30 }, { hz: 120 }, { parts: { engine: 3, turbo: 3, tyres: 3, weight: 3, suspension: 3 } }];
for (const id of m.ids)
  for (const o of ways) {
    const at = `${id} ${JSON.stringify(o)}`;
    for (const v of [60, 90, 130]) {
      const t = T.start(m, id, v, o);
      ok(t <= 0.4, `${at}: slide from ${v} km/h starts in ${t.toFixed(2)} s`);
      for (const stick of [false, true])
        for (const want of [30, 42]) {
          const h = T.hold(m, id, v, want, { ...o, stick });
          ok(h.lo > want - 13 && h.hi < 56, `${at}: holding ${want} at ${v}${stick ? ' on the stick' : ''} wandered ${f0(h.lo)}..${f0(h.hi)}`);
          ok(h.slow > 25, `${at}: the slide at ${v} died, ${f0(h.slow)} km/h`);
        }
      const few = T.hold(m, id, v, 28, { ...o, stick: true }),
        many = T.hold(m, id, v, 44, { ...o, stick: true });
      ok(many.lo > few.hi - 3 && many.hi > few.hi + 5, `${at}: 28 and 44 degrees at ${v} are not told apart: ${f0(few.lo)}..${f0(few.hi)}, ${f0(many.lo)}..${f0(many.hi)}`);
      const w = T.swing(m, id, v, o);
      if (!(o.parts && v > 100)) ok(w.time < 1.3 && w.most < 62, `${at}: swinging over at ${v} took ${w.time.toFixed(2)} s, ${f0(w.most)} degrees`);
      for (const how of ['let go', 'lift', 'catch']) {
        const e = T.exit(m, id, v, how, o);
        ok(e.time < 2.2 && e.past < 20, `${at}: exit (${how}) at ${v}: ${e.time.toFixed(2)} s, ${f0(e.past)} degrees past straight`);
      }
    }
    for (const v of [60, 75, 90])
      for (const side of [1, -1]) {
        const n = T.ninety(m, id, v, side, o),
          t = `${at}: ${side > 0 ? 'right' : 'left'} 90 at ${v}`;
        ok(n.turned < 1.3, `${t}: ${n.turned.toFixed(2)} s`);
        ok(n.room < ROAD && n.wide < ROAD / 2 + 1, `${t}: needs ${n.room.toFixed(1)} m of the crossing road`);
        ok(Math.abs(n.head - 90) < 17, `${t}: ends at ${f0(n.head)} degrees`);
        ok(n.away < (o.wet ? 4.6 : 4), `${t}: 10 m/s into the new road after ${n.away.toFixed(2)} s`);
      }
    for (const v of [50, 70, 90]) {
      const h = T.half(m, id, v, o);
      ok(h.turned < 2.5 && h.wide < ROAD - 1 && h.off < (o.wet ? 6 : 4.6) && Math.abs(h.head - 180) < 14, `${at}: 180 at ${v}: ${JSON.stringify(h)}`);
    }
    const j = T.jturn(m, id, o);
    ok(j.turned < 2.5 && j.off < 4.5, `${at}: turn from reverse: ${JSON.stringify(j)}`);
    const { drive } = m.specOf(id);
    if (!o.wet) {
      const d = T.donut(m, id, drive !== 'rwd', o);
      if (drive !== 'fwd') ok(d.turns > 2 && d.wide < 26 && d.angle > 20, `${at}: donut ${JSON.stringify(d)}`);
    }
  }

// ---------------------------------------------------------------- never out of control without the handbrake
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let worst = 0;
for (const id of m.ids)
  for (const wet of [0, 1])
    for (const v of [10, 40, 80, 130, 180]) {
      let i = idle;
      const d = new Drive(m, id, v, { wet });
      let n = 0;
      d.go(60, () => (n++ % 24 ? i : (i = { steer: Math.round(rnd() * 2 - 1), gas: +(rnd() < 0.75), brake: +(rnd() < 0.12 && d.b.u > 8), hand: 0 })), d => {
        if (d.b.u > 3) worst = Math.max(worst, Math.abs(d.deg));
        else if (d.b.u < -2) worst = 180;
      });
      ok(d.b.speed < 110, 'speed');
    }
ok(worst < 70, `random keys without the handbrake reached ${f0(worst)} degrees`);
console.log(`\nno handbrake, 70 minutes of random keys: ${f0(worst)} degrees at most`);
// letting everything go always settles, and a standing car stands still
for (const id of m.ids)
  for (const v of [20, 60, 120]) {
    const d = new Drive(m, id, v).go(1.1, () => ({ steer: 1, hand: 1, gas: 1 })).go(8, () => idle);
    ok(Math.abs(d.b.r) < 0.05 && Math.abs(d.b.w) < 0.3, `${id}: did not settle after a spin at ${v}`);
    let shake = 0,
      was = 0;
    d.b.place(0, 0, 0);
    d.go(2, () => ({ steer: 1, hand: 1 }), d => ((shake += Math.abs(d.b.r - was)), (was = d.b.r)));
    ok(shake < 0.02 && d.b.speed < 0.05, `${id}: a parked car moves`);
  }
// the same slide whatever the frame rate
for (const id of m.ids) {
  const h = [30, 60, 120].map(hz => T.half(m, id, 70, { hz }).turned);
  ok(Math.max(...h) - Math.min(...h) < 0.12, `${id}: 180 at 30, 60, 120 Hz: ${h.map(f1)}`);
}

// ---------------------------------------------------------------- gripping is what it was, to the last bit
if (OLD) {
  let same = 0,
    skip = 0,
    diff = 0;
  const KEYS = ['s', 'lat', 'psi', 'u', 'w', 'r', 'steer', 'gear', 'rpm', 'boost', 'shift', 'ax', 'slip', 'lock', 'beta', 'nitro'];
  for (const id of OLD.ids)
    for (const wet of [0, 1]) {
      const a = new Drive(NEW, id, 60).b,
        b = new Drive(OLD, id, 60).b,
        env = { curve: s => Math.sin(s / 90) / 200, half: 7.7, wet, draft: 0.2 };
      let i = idle;
      for (let n = 0; n < 60 * 240; n++) {
        if (n % 20 === 0) i = { steer: Math.round(rnd() * 2 - 1), gas: +(rnd() < 0.7), brake: +(rnd() < 0.18), hand: 0, nos: 0 };
        for (const k of KEYS) b[k] = a[k];
        for (const k of ['rev', 'burning', 'slipF', 'slipR', 'rest', 'leans', 'hit']) if (k in b) b[k] = a[k];
        let slid = a.loose > 0;
        a.loosen = (...x) => ((a.loose = NEW.Body.prototype.loosen.apply(a, x)), (slid ||= a.loose > 0), a.loose);
        a.step(1 / 60, i, { ...env });
        b.step(1 / 60, i, { ...env });
        if (slid) skip++;
        else (KEYS.every(k => Object.is(a[k], b[k])) ? same++ : diff++);
      }
    }
  ok(!diff && same > skip, `gripping differs in ${diff} steps`);
  console.log(`gripping: ${same} steps identical to the old build, ${diff} different, ${skip} were slides`);
}
console.log(failed ? `${failed} of ${checks} checks FAILED` : `all ${checks} slide checks passed`);
process.exit(failed ? 1 : 0);
