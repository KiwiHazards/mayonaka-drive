// [N=16 WHO=keys,phone] node tools/climb.mjs : can Hoshimi Parking (js/garageroad.js) be driven in one unbroken slide, as js/garagedoor.js `worth` counts
// it? Up from the first bend to the roof and down again, with four cars and drivers of every kind: a perfect stick, on/off keys, a
// thumb on a phone, somebody slow, and one who only holds the buttons down. Exits with 1 when an ordinary car cannot, or when it takes no skill at all.
import { Body } from '../js/drive.js';
import { HULL } from '../js/crash.js';
import { specOf, ratingOf } from '../js/career.js';
import * as R from '../js/garageroad.js';
import { runner, slider } from './slider.js';
const STEP = 1 / 60,
  MID = { engine: 2, turbo: 1, tyres: 1, gearbox: 1, diff: 1 },
  CARS = [
    ['tsubame', {}],
    ['royale', {}],
    ['suisei', MID],
    ['raiden', { engine: 3, turbo: 3, tyres: 3, gearbox: 3, diff: 3, brakes: 3 }],
  ];
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A person with a keyboard or a phone: looks every `every` seconds, sees what was so `lag` seconds ago, and presses or lets go.
 *  sloppy: how badly the angle and the place are judged. */
export function thumbs({ dir, lag = 0.18, every = 0.1, sloppy = 0.08, want = +(process.env.WANT || 0.62), pace = 13.5, hand = true }) {
  const past = [],
    inp = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, up: 0, down: 0 };
  let t = 0,
    e1 = 0,
    e2 = 0,
    pull = 0;
  return (b, dt) => {
    const fast = pace * Math.sqrt(b.spec.grip / 1.06), // a car with better tyres has to go faster to slide through the same bend
      wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    past.push({ s: b.s, lat: b.lat * dir, psi: wrap(b.psi - (dir < 0 ? Math.PI : 0)), v: b.speed, across: b.across() * dir, beta: b.beta });
    if (past.length > 40) past.shift();
    pull -= dt;
    if (pull <= 0) inp.hand = 0;
    if ((t -= dt) > 0) return inp;
    t = every;
    const o = past[Math.max(0, past.length - 1 - Math.round(lag / dt))];
    e1 = e1 * 0.8 + (rnd() - 0.5) * sloppy * 2;
    e2 = e2 * 0.8 + (rnd() - 0.5) * sloppy * 10;
    let turn = 0;
    for (let d = 0; d <= 4 + o.v * 0.35; d += 2) {
      const c = R.path.curve(o.s + dir * d) * dir;
      if (Math.abs(c) > 0.03) turn = Math.sign(c);
    }
    if (turn && Math.abs(R.path.curve(o.s + dir * 5)) < 0.01 && Math.abs(R.path.curve(o.s)) < 0.02) turn = 0;
    if (turn) {
      const angle = -o.beta * turn + e1, // + = tail out, nose into the bend
        out = -(o.lat - 0.3 * turn) * turn + e2 * 0.5, // metres wide of the line
        away = -o.across * turn,
        aim = Math.max(0.42, Math.min(0.85, want + out * 0.06 + away * 0.06));
      if (hand && angle < 0.15 && pull < -1.2 && o.v > 8) {
        pull = 0.35;
        inp.hand = 1;
      }
      // keys: hold into the slide, let go, or a tap against it
      inp.steer = angle < aim ? turn : angle > aim + 0.32 ? -turn : 0;
      const wide = out + away * 0.8;
      inp.gas = o.v > fast - 0.9 && (o.v > fast + 1.5 || wide > 3.2) ? 0 : 1;
      inp.brake = o.v > fast + 5 || (wide > 5 && o.v > 15) ? 1 : 0;
    } else {
      const e = clamp3(-(o.lat + 1.5) * 0.09 - o.across * 0.05) - o.psi;
      inp.steer = Math.abs(e) < 0.04 ? 0 : Math.sign(e);
      inp.gas = o.v < fast + 2 ? 1 : 0;
      inp.brake = o.v > fast + 6 ? 1 : 0;
    }
    return inp;
  };
}
const clamp3 = x => Math.max(-0.3, Math.min(0.3, x));
const FAST = +(process.env.FAST || 13.5);
export const DRIVERS = {
  stick: (dir, i) => slider(R, { dir, want: 0.62, dare: (dir > 0 ? 0.85 : 0.72) + i * 0.01, tight: 1 / 28, at: 0, straight: -1.6, lag: 0.1 }),
  keys: (dir, i) => thumbs({ dir, pace: FAST + (i % 4) * 0.5 }),
  phone: (dir, i) => thumbs({ dir, lag: 0.23, every: 0.13, sloppy: 0.12, pace: FAST + (i % 4) * 0.5 }),
  slow: (dir, i) => thumbs({ dir, lag: 0.28, every: 0.16, sloppy: 0.16, pace: FAST + (i % 4) * 0.5 }),
  // holds the wheel and the gas and hopes
  flat: dir => {
    const inp = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 };
    return b => {
      inp.steer = Math.abs(R.path.curve(b.s + dir * 6)) > 0.02 ? dir * Math.sign(R.path.curve(b.s + dir * 6)) : 0;
      inp.hand = b.s * dir > (dir > 0 ? 64 : -812) && b.s * dir < (dir > 0 ? 70 : -806) ? 1 : 0;
      return inp;
    };
  },
};
/** Drive it once. Returns {t, slides: [[from, to]...], best: longest, share: of the spiral in the longest slide, walls, whole} */
export function climb(id, parts, dir, drv) {
  const [a, z] = R.PLACE.spiral,
    from = dir > 0 ? 30 : R.PLACE.roof[0] + 30,
    car = runner(R, Body, specOf(id, parts), HULL[id], { s: from, lat: -2.1 * dir, dir, v: 8 }),
    { b } = car,
    log = { score: 0, t: 0, slides: [], walls: 0, hard: 0, v: 0, n: 0, deg: 0 };
  let at = -9,
    rail = -9,
    far = -1e9,
    run = null;
  for (; log.t < 150; log.t += STEP) {
    const h = car.step(STEP, drv(b, STEP));
    if (h && h.v > 1.5) log.walls++;
    if (h) rail = log.t + 0.15; // along the rail is no slide
    if (h) log.hard = Math.max(log.hard, h.v);
    if (Math.abs(b.beta) * 57.3 > 11 && b.speed > 11 && b.u > 0 && log.t > rail) {
      if (log.t - at > R.PAUSE) log.slides.push((run = [b.s, b.s, log.t, log.t]));
      at = log.t;
      // the points of an event scored as one long slide (campaign.js `feats`)
      if (b.s * dir > far - 1.5) log.score += Math.min(48, Math.abs(b.beta) * 57.3) * b.speed * 0.24 * STEP * R.longer(log.t - run[2]);
      far = Math.max(far, b.s * dir);
      run[1] = b.s;
      run[3] = log.t;
      log.v += b.speed;
      log.deg += Math.abs(b.beta) * 57.3;
      log.n++;
    }
    if ((b.s - (dir > 0 ? z + 8 : a - 8)) * dir > 0) break;
  }
  const len = q => Math.min(z, Math.max(q[0], q[1])) - Math.max(a, Math.min(q[0], q[1]));
  log.slides.sort((p, q) => len(q) - len(p));
  log.best = log.slides[0] ? len(log.slides[0]) : 0;
  log.share = log.best / (z - a);
  log.whole = log.share > 0.955; // from within the first bend to the end of the last
  log.v /= log.n || 1;
  log.deg /= log.n || 1;
  return log;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const N = +(process.env.N || 16),
    least = { stick: 0.9, keys: 0.45, phone: 0, slow: 0, flat: 0 }, // share of whole climbs each has to manage
    most = { slow: 0.3, flat: 0 }; // and may
  let bad = 0;
  for (const dir of [1, -1])
    for (const who of (process.env.WHO || Object.keys(DRIVERS).join()).split(',')) {
      const row = [];
      for (const [id, parts] of CARS) {
        const l = [];
        for (let i = 0; i < (who === 'flat' ? 1 : N); i++) {
          seed = 1 + i * 977;
          l.push(climb(id, parts, dir, DRIVERS[who](dir, i)));
        }
        const s = l.map(x => x.share).sort((p, q) => p - q),
          m = f => l.reduce((a, x) => a + f(x), 0) / l.length;
        const got = l.filter(x => x.whole).length / l.length;
        if (got < least[who] || got > (most[who] ?? 1) || (who === 'phone' && (id === 'tsubame' || id === 'royale') && got < 0.25)) {
          bad++;
          row.push('FAIL');
        }
        row.push(`${id} ${ratingOf(id, parts).class} whole ${l.filter(x => x.whole).length}/${l.length} mid ${(s[s.length >> 1] * 100) | 0}% worst ${(s[0] * 100) | 0}% ${m(x => x.v * 3.6).toFixed(0)}km/h ${m(x => x.deg).toFixed(0)}° score ${m(x => x.score).toFixed(0)} hits ${m(x => x.walls).toFixed(1)} t ${m(x => x.t).toFixed(0)}`);
      }
      console.log(`${dir > 0 ? 'up  ' : 'down'} ${who}\n   ${row.join('\n   ')}`);
    }
  console.log(bad ? `${bad} FAILED` : 'climb ok');
  process.exit(bad ? 1 : 0);
}
