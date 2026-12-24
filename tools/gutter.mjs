// node tools/gutter.mjs : the gutter trick, in Node (js/gutter.js). For every gutter, up and down, a light and a heavy car (and with
// CARS=all every car), dry and wet: the fastest the bend can be held on the inside line with the channel and without it. Then the
// rules: driving over one by chance does nothing, too fast and too late let go, and on/off keys get most of them. Exits with 1.
import { Body } from '../js/drive.js';
import { Career, CAR_IDS, specOf } from '../js/career.js';
import { keeps } from '../js/sync.js';
import { reads } from '../js/readable.js';
import * as history from '../js/history.js';
import * as book from '../js/carbook.js';
import { path, half, walls, grade, PASS } from '../js/passroad.js';
import { GUTTERS, Hook, seat } from '../js/gutter.js';

let bad = 0;
const ok = (c, m) => c || (bad++, console.log('FAIL', m));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const car = id => {
  const spec = specOf(id, {});
  return new Body(spec, 1.7, 4.4);
};
/**
 * Drive one bend at speed v along the line lat(s), from 45 m before the channel to 25 m after. keys: on/off steering and pedals.
 * hook: with the channel. Returns what happened.
 */
export function bend(id, g, way, v, { hook = true, wet = 0, keys = false, line = null, hand = 0, hold = 0 } = {}) {
  const b = car(id),
    h = new Hook(),
    start = way > 0 ? g.from - 26 : g.to + 26,
    end = way > 0 ? g.to + 14 : g.from - 14,
    lat = line || (s => seat(s, g.side, b.width));
  b.place(start, lat(start), v, way > 0 ? 0 : Math.PI);
  const env = { curve: s => path.curve(s), half: 1e9, wet, draft: 0, manual: false };
  let t = 0,
    wall = 0,
    out = 0,
    wide = 0,
    hooked = 0,
    time = null,
    from = null,
    sum = 0,
    n = 0;
  const inp = { steer: 0, gas: 0, brake: 0, hand, nos: 0, up: 0, down: 0 };
  while ((end - b.s) * way > 0 && t < 30) {
    const look = 3.5 + b.speed * 0.25,
      s = b.s + way * look,
      p = path.pos(s, lat(s)),
      m = path.pos(b.s, b.lat),
      e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - path.at(b.s).a - b.psi);
    let st = clamp(e * 2.2 - b.r * 0.08 + (lat(b.s) - b.lat) * way * 0.5, -1, 1);
    // hold: the wheel stays over for this many metres past the end
    if (hold && (b.s - (way > 0 ? g.to : g.from)) * way > -1.5 && (b.s - (way > 0 ? g.to : g.from)) * way < hold)
      st = g.side * way * 0.45;
    if (keys) st = Math.abs(st) < 0.2 ? 0 : Math.sign(st);
    inp.steer = st;
    inp.gas = b.speed < v ? (keys ? 1 : clamp((v - b.speed) * 0.6 + 0.3, 0, 1)) : 0;
    inp.brake = b.speed > v + 1.5 ? (keys ? 1 : 0.4) : 0;
    for (let k = 0; k < 3; k++) {
      env.slope = grade(b.s, b.lat);
      b.step(1 / 180, inp, env);
      if (hook) {
        h.step(b, 1 / 180, inp, wet);
        if (h.out) {
          if (h.out > 1) ((out = out || h.out), h.jolt(b));
          else out = out || 1;
          h.out = 0;
        }
      }
      if (walls(b) && b.s > g.from - 6 && b.s < g.to + 8) (wall++, h.spoil());
    }
    if (h.i >= 0) hooked += 1 / 60;
    const inside = (way > 0 ? b.s - g.from : g.to - b.s) > 8 && (way > 0 ? g.to - b.s : b.s - g.from) > 8;
    if (inside) {
      wide = Math.max(wide, g.side * (lat(b.s) - b.lat));
      sum += b.speed;
      n++;
      from ??= t;
      time = t - from;
    }
    t += 1 / 60;
  }
  return { wall, out, wide, hooked, time, v: sum / Math.max(1, n), end: b.s, lat: b.lat, b, h };
}
/** The fastest the line is held: not wider than the channel's own reach, no wall */
function fastest(id, g, way, o) {
  let lo = 7,
    hi = 70;
  for (let i = 0; i < 11; i++) {
    const v = (lo + hi) / 2,
      r = bend(id, g, way, v, o);
    r.wall === 0 && r.wide < 0.75 && r.out < 2 ? (lo = v) : (hi = v);
  }
  return { set: lo, ...bend(id, g, way, lo, o) };
}

/** What the gutters put in the save comes back exactly: Haruka's lesson, the car book's extra line and the first clean hook */
function saves() {
  const c = new Career();
  c.pickStarter('momo');
  const json = () => JSON.stringify(c.state);
  ok(!/gutter|hooks/.test(json()), 'a new game has nothing of the gutters');
  const d = new history.Drive();
  d.step(1, 0.4, 'momo');
  d.hooks = 3;
  history.commit(c.state, d, 'momo');
  c.state.gutter = 1;
  ok(book.extra(c.state, 'momo').have === 3, 'the car book counts them');
  ok(history.entries(c.state.cars.momo.tale).filter(e => e.kind === 'y').length === 1, 'the first hook is written once');
  ok(!book.complete(c.state, 'momo') && book.goals(c.state, 'momo').length === 4, 'the four goals are as they were');
  const s = JSON.parse(json()),
    back = JSON.parse(JSON.stringify(new Career(s).state));
  ok(back.gutter === 1 && back.book.momo.gutter === 3 && back.cars.momo.tale.l === s.cars.momo.tale.l, 'comes back exactly');
  ok(keeps(s, back) && reads(s), 'sync takes the save');
  d.hooks = 40;
  history.commit(c.state, d, 'momo');
  ok(book.extra(c.state, 'momo').done && history.entries(c.state.cars.momo.tale).filter(e => e.kind === 'y').length === 1, 'capped, once');
  console.log('saves: checked');
}

const main = process.argv[1]?.endsWith('gutter.mjs');
if (main) {
  const cars = process.env.CARS === 'all' ? CAR_IDS : ['tsubame', 'royale'],
    gains = [];
  console.log('speed through the bend, km/h: without the gutter, with it, gain');
  for (const wet of [0, 1])
    for (const id of cars) {
      const row = [];
      for (const g of GUTTERS)
        for (const way of [1, -1]) {
          const a = fastest(id, g, way, { hook: false, wet }),
            c = fastest(id, g, way, { wet }),
            gain = c.v / a.v - 1;
          // a fast bend is past what some cars reach on the way up
          if (a.set < 55) gains.push(gain);
          row.push(`${g.from}${way > 0 ? 'u' : 'd'} ${(a.v * 3.6).toFixed(0)}>${(c.v * 3.6).toFixed(0)} ${(gain * 100).toFixed(0)}%`);
          if (a.set < 55) ok(gain > 0.035 && gain < 0.15, `${id} ${g.from} ${way} wet ${wet}: gain ${(gain * 100).toFixed(1)} %`);
          ok(c.hooked > 0.6 && c.out === 1, `${id} ${g.from} ${way} wet ${wet}: not clean at its best (${c.hooked.toFixed(2)} s, ${c.out})`);
        }
      console.log(`${wet ? 'wet' : 'dry'} ${id.padEnd(8)} ${row.join('  ')}`);
    }
  const mean = gains.reduce((a, b) => a + b, 0) / gains.length;
  console.log(`gain: mean ${(mean * 100).toFixed(1)} %, ${(Math.min(...gains) * 100).toFixed(1)} to ${(Math.max(...gains) * 100).toFixed(1)} %`);
  ok(mean > 0.065 && mean < 0.1, `mean gain ${mean}`);

  // by chance: along the lane, at every speed, nothing happens at all; the same drive with and without is the same
  let same = 0,
    tried = 0;
  for (const g of GUTTERS)
    for (const way of [1, -1])
      for (const v of [10, 18, 28]) {
        const line = () => -way * 2.3,
          a = bend('kagero', g, way, v, { hook: false, line }),
          c = bend('kagero', g, way, v, { line });
        tried++;
        if (a.b.s === c.b.s && a.b.lat === c.b.lat && a.b.u === c.b.u) same++;
      }
  ok(same === tried, `in its lane the car is moved: ${tried - same} of ${tried}`);
  // crossing the channel on a slant, on the handbrake and crawling: never a jolt
  let jolts = 0;
  for (const g of GUTTERS)
    for (const way of [1, -1]) {
      for (const v of [5, 12, 22, 34]) {
        const across = s => g.side * clamp((s - g.from) * way * 0.2 - 3, -3, 9);
        if (bend('royale', g, way, v, { line: across }).out > 1) jolts++;
        if (bend('royale', g, way, v, { hand: 1 }).out > 1) jolts++;
      }
      const slow = bend('royale', g, way, 6);
      ok(!slow.hooked && !slow.out, `hooked at a crawl at ${g.from}`);
    }
  ok(!jolts, `${jolts} jolts by chance`);
  // too fast lets go with a jolt, and so does holding on past the end
  let fast = 0,
    late = 0,
    all = 0;
  for (const g of GUTTERS)
    for (const way of [1, -1]) {
      const best = fastest('kagero', g, way, {});
      if (best.set > 50) continue;
      all++;
      if (bend('kagero', g, way, best.set * 1.1).out === 2) fast++;
      if (bend('kagero', g, way, best.set, { hold: 8 }).out === 3) late++;
    }
  console.log(`too fast lets go in ${fast} of ${all}, too late in ${late} of ${all}`);
  ok(fast >= all - 2, 'too fast does not let go');
  ok(late >= all - 3, 'too late does not let go');
  // on/off keys, at a speed a person would pick: the careful limit without the gutter
  let got = 0,
    n = 0;
  for (const id of cars)
    for (const wet of [0, 1])
      for (const g of GUTTERS)
        for (const way of [1, -1]) {
          const a = fastest(id, g, way, { hook: false, wet });
          n++;
          if (bend(id, g, way, Math.min(45, a.set), { wet, keys: true }).out === 1) got++;
        }
  console.log(`on/off keys: ${got} of ${n} clean`);
  ok(got > n * 0.7, 'keys do not get most of them');
  saves();
  console.log(bad ? `${bad} failed` : 'all passed');
  process.exit(bad ? 1 : 0);
}
