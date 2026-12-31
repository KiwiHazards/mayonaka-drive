// node tools/real.mjs [OLD_REPO_DIR] [CARS=id,id] : real handling (js/real.js) in Node, under a minute, exits with 1. Off it changes nothing, to the
// last bit; tyres warm up and wear; brakes fade and cool; wheels lock and spin without their aids and not with them; weight leans; the tape
// gives the same drive again; and a lap by an automatic driver with and without the rule. Slides with the rule: REAL=both (or abs, none) node tools/slides.mjs
import { resolve } from 'path';
import { Real, fade, fades, heatGrip, wearGrip, KEPT, glow } from '../js/real.js';
import { profile, Body } from '../js/drive.js';
import { specOf } from '../js/career.js';
import { apply } from '../js/setup.js';
import { HULL } from '../js/crash.js';
import { Tape } from '../js/rewind.js';
const args = process.argv.slice(2),
  OLD = args.find(a => !a.includes('=')),
  CARS = (args.find(a => a.startsWith('CARS='))?.slice(5) || 'momo,tsubame,suisei,raiden,gekko,yadokari').split(',');
let bad = 0;
const ok = (yes, text, more = '') => {
  if (!yes) bad++;
  console.log(yes ? 'ok  ' : 'FAIL', text, more);
};
const idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 },
  flat = (wet = 0) => ({ curve: () => 0, half: 1e6, wet, draft: 0 }),
  car = (id, kmh = 0, { aids = null, at = 75, parts = {}, set = {} } = {}) => {
    const [len, wid] = HULL[id] || [4.4, 1.7],
      b = new Body(apply(id, specOf(id, parts), set), wid, len);
    b.place(0, 0, kmh / 3.6);
    if (aids) {
      const r = (b.real = new Real());
      r.seat(id);
      r.aids(aids !== 'none', aids === 'both');
      r.reset(at);
    }
    return b;
  },
  go = (b, sec, inp, env = flat(), see) => {
    for (let t = 0; t < sec; t += 1 / 60) {
      b.step(1 / 60, { ...idle, ...(typeof inp === 'function' ? inp(t, b) : inp) }, env);
      if (see?.(b, t)) return t;
    }
    return sec;
  };

// ---------------------------------------------------------------- off: bit for bit
{
  let same = true;
  const old = OLD ? (await import(resolve(OLD, 'js/drive.js'))).Body : Body;
  for (const id of CARS) {
    const a = car(id, 60),
      z = new old(a.spec, a.width, a.length);
    z.place(0, 0, 60 / 3.6);
    a.real = null;
    let x = 7;
    const rnd = () => ((x = (x * 16807) % 2147483647), x / 2147483647),
      held = { ...idle };
    for (let i = 0; i < 9000; i++) {
      if (i % 25 === 0) Object.assign(held, { steer: Math.round(rnd() * 2 - 1), gas: +(rnd() < 0.7), brake: +(rnd() < 0.25), hand: +(rnd() < 0.15) });
      for (const b of [a, z]) b.step(1 / 60, held, flat(i % 3000 > 2000 ? 1 : 0));
      for (const k of ['s', 'lat', 'psi', 'u', 'w', 'r', 'slip', 'rpm']) if (!Object.is(a[k], z[k])) same = false;
    }
  }
  ok(same, `rule off: ${CARS.length} cars, 150 s of random keys each, the same to the last bit` + (OLD ? ' as ' + OLD : ''));
}

// ---------------------------------------------------------------- tyres
{
  ok(Math.abs(heatGrip(20) - 0.915) < 0.003 && heatGrip(90) > 1 && heatGrip(150) < 0.95 && wearGrip(1) < 0.9 && wearGrip(0) === 1, 'grip by heat', [20, 40, 60, 90, 120, 150, 190].map(t => `${t}° ${heatGrip(t).toFixed(3)}`).join('  '));
  const b = car('tsubame', 100, { aids: 'both', at: 20 }),
    r = b.real,
    weave = t => ({ gas: b.speed < 33 ? 1 : 0.3, steer: Math.sin(t * 1.7) * 0.8 });
  const at = go(b, 200, weave, flat(), () => Math.min(...r.t) > 65);
  ok(at > 12 && at < 75, 'cold tyres are warm after', at.toFixed(0) + ' s of brisk driving');
  go(b, 60, weave);
  const warm = [...r.t],
    worn = Math.max(...r.w);
  ok(Math.max(...warm) < 115, 'and stay so', warm.map(Math.round).join(' '));
  go(b, 40, weave, flat(1));
  ok(r.t[0] < warm[0] - 12, 'rain cools them', r.t.map(Math.round).join(' '));
  const d = car('kagero', 80, { aids: 'both' }),
    held = (t, c) => ({ gas: 1, hand: +(t < 0.35), steer: t < 0.35 || -Math.atan2(c.w, c.u) * 57 < 38 ? 1 : 0 });
  go(d, 12, held);
  ok(d.real.t[2] > 105 && d.real.t[2] > d.real.t[0] + 8, 'a slide of 12 s overheats the back tyres', d.real.t.map(Math.round).join(' '));
  ok(worn > 0.005 && worn < 0.12, 'wear after a minute or two', worn.toFixed(3) + ', ten seconds of sliding: ' + d.real.w[2].toFixed(3));
}

// ---------------------------------------------------------------- brakes
const stop = (id, kmh, o, wet = 0, inp = { brake: 1 }) => {
  const b = car(id, kmh, o);
  let locked = 0,
    n = 0;
  go(b, 15, inp, flat(wet), c => {
    n++;
    if (c.real) locked += Math.max(...c.real.l) > 0.5;
    return c.u < 0.3;
  });
  return { m: b.s, locked: locked / n, b };
};
{
  const rows = CARS.map(id => {
    const base = stop(id, 120, {}).m,
      abs = stop(id, 120, { aids: 'both' }),
      none = stop(id, 120, { aids: 'none' }),
      foot = stop(id, 120, { aids: 'none' }, 0, { brake: 0.72, pad: 1 }),
      wet = stop(id, 120, { aids: 'none' }, 1);
    return { id, base, abs, none, foot, wet };
  });
  for (const r of rows)
    console.log(`     ${r.id.padEnd(9)} 120 to 0: ${r.base.toFixed(0)} m as ever, ABS ${r.abs.m.toFixed(0)}, locked ${r.none.m.toFixed(0)}, by feel ${r.foot.m.toFixed(0)}, locked in the rain ${r.wet.m.toFixed(0)}`);
  ok(rows.every(r => r.abs.locked === 0), 'no wheel locks with ABS');
  ok(rows.every(r => r.none.locked > 0.5 && r.none.m > r.abs.m * 1.08), 'without it a full pedal locks them and takes longer');
  ok(rows.every(r => r.foot.m < r.none.m * 0.97), 'a careful foot stops shorter');
  // steering while braking: how far to the side
  const aside = aids => {
    const b = car('royale', 110, { aids });
    go(b, 0.7, { brake: 1 });
    go(b, 1, { brake: 1, steer: 0.6 });
    return Math.abs(b.lat);
  };
  const a = aside('both'),
    n = aside('none');
  ok(a > n * 1.7, 'locked in front it does not steer', `${a.toFixed(1)} m aside with ABS, ${n.toFixed(1)} without`);
  // again and again from 170
  const again = parts => {
    const b = car('royale', 60, { aids: 'both', parts }),
      at = [];
    let hot = 0;
    for (let i = 0; i < 9; i++) {
      go(b, 60, { gas: 1 }, flat(), c => c.u > 47);
      const s = b.s;
      go(b, 20, { brake: 1 }, flat(), c => c.u < 14);
      at.push(b.s - s);
      hot = Math.max(hot, b.real.d[0]);
    }
    return { first: at[0], last: at.at(-1), hot, b };
  };
  const x = again({}),
    y = again({ brakes: 3 });
  ok(x.last > x.first * 1.12 && x.hot > fades(1.08), 'nine hard stops: they fade', `${x.first.toFixed(0)} m, then ${x.last.toFixed(0)} at ${x.hot.toFixed(0)}° (glow ${glow(x.hot).toFixed(2)})`);
  ok(y.last < y.first * 1.06, 'race brakes hold out', `${y.first.toFixed(0)} m, then ${y.last.toFixed(0)} at ${y.hot.toFixed(0)}°`);
  go(x.b, 30, { gas: 0.4 });
  ok(x.b.real.d[0] < x.hot * 0.55, 'half a minute of driving cools them', x.b.real.d[0].toFixed(0) + '°');
}

// ---------------------------------------------------------------- spinning wheels, weight
{
  const away = aids => {
    const b = car('gekko', 0, { aids });
    let spin = 0,
      apart = 0;
    const t = go(b, 20, { gas: 1 }, flat(), c => {
      if (c.real) spin = Math.max(spin, ...c.real.s);
      return c.u > 27.8;
    });
    return { t, spin, apart };
  };
  const a = away(null),
    b = away('both'),
    c = away('none');
  ok(b.spin === 0 && c.spin > 3 && c.t > b.t, 'full gas from a stand', `0 to 100: ${a.t.toFixed(1)} s as ever, ${b.t.toFixed(1)} with traction control, ${c.t.toFixed(1)} without, wheels ${c.spin.toFixed(0)} m/s too fast`);
  const bend = car('suisei', 70, { aids: 'none' });
  go(bend, 1.2, { steer: 0.7, gas: 0.35 });
  const [fl, fr, rl, rr] = bend.real.n;
  ok(fl > fr * 1.6 && rl > rr * 1.6, 'a right bend leans on the left wheels', [fl, fr, rl, rr].map(v => Math.round(v)).join(' ') + ' N');
  go(bend, 0.7, { steer: 0.7, gas: 1 });
  ok(bend.real.s[3] > bend.real.s[2], 'the inner back wheel spins first', bend.real.s.map(v => v.toFixed(1)).join(' '));
  const lean = id => {
    const b = car(id, 70, { aids: 'both' });
    go(b, 1.5, { steer: 0.7, gas: 0.3 });
    return b.real.n[0] / b.real.n[1];
  };
  ok(lean('yadokari') > lean('gekko'), 'a tall van leans more than a low car', `${lean('yadokari').toFixed(1)} against ${lean('gekko').toFixed(1)} to 1`);
}

// ---------------------------------------------------------------- the tape
{
  const r = new Real(),
    b = car('tsubame', 90, { aids: 'none' }),
    keys = ['s', 'lat', 'psi', 'u', 'w', 'r', 'steer', 'gear', 'rpm', 'boost', 'shift', 'ax', 'slip', 'lock', 'loose', 'way', 'held', 'ease', 'lit', 'leans', 'rest', 'kick', 'clutchHeld', 'ramped', 'nitro', 'thr', 'rev', 'dry', 'beta'],
    keep = o => ({ ...Object.fromEntries(keys.map(k => [k, o[k]])) }),
    tape = new Tape(4, 64),
    drive = t => ({ gas: +(t % 3 < 2), brake: +(t % 3 > 2.2), steer: Math.sin(t * 2) });
  go(b, 9, drive);
  const was = keep(b);
  tape.keep(0, (q, o) => o.keep(q), b.real);
  go(b, 6, drive);
  const end = [b.s, b.lat, ...b.real.t, ...b.real.d];
  Object.assign(b, was);
  tape.put(0, (q, o) => o.keep(q), b.real);
  go(b, 6, drive);
  ok(end.every((v, i) => Object.is(v, [b.s, b.lat, ...b.real.t, ...b.real.d][i])), `a rewind gives the same drive (${KEPT.length + 22} numbers)`);
}

// ---------------------------------------------------------------- a lap
{
  // bends as [metres, radius, side], straights between them: 3.6 km, from a hairpin to a fast sweep
  const plan = [[260], [70, 45, 1], [150], [60, 22, -1], [320], [140, 150, 1], [120], [55, 30, 1], [45, 34, -1], [520], [90, 60, -1], [200], [180, 260, 1], [240], [62, 20, 1], [380], [110, 80, -1], [160], [50, 28, -1], [340]],
    ends = [];
  let len = 0;
  for (const [m, r, side] of plan) ends.push([(len += m), r ? side / r : 0]);
  const at = s => {
      s = ((s % len) + len) % len;
      return ends.find(e => s < e[0])[1];
    },
    curve = s => (at(s - 6) + at(s - 3) + at(s) + at(s + 3) + at(s + 6)) / 5;
  const lap = (id, aids, skill, laps = 2, wet = 0) => {
    const b = car(id, 90, { aids, at: 40 }),
      env = { curve, half: 7.6, wet, draft: 0 },
      goal = profile(b.spec, curve, len, { skill, wet, line: 1 });
    let hits = 0,
      from = 0,
      foot = 0;
    const times = [];
    for (let i = 0; i < 60 * 400 && times.length < laps; i++) {
      const v = b.speed,
        s = b.s,
        look = 4 + v * 0.42,
        c = curve(s + v * 0.18),
        // a driver who sees the road ahead: the bend's own steering, back to the middle, against a slide
        steer = Math.max(-1, Math.min(1, (c * v * v) / (b.spec.grip * 8.4) + (-b.lat * 0.9 / look - b.psi) * 4.2 - b.beta * 0.6)),
        want = goal[Math.floor((((s + v * 0.12) % len) + len) % len / 5) % goal.length],
        over = v - want,
        lock = b.real && Math.max(...b.real.l) > 0.3,
        spin = b.real && Math.max(...b.real.s) > 1.2;
      foot = over > 0.6 ? Math.min(1, over * 0.45) : 0;
      if (aids === 'none') foot = lock ? 0 : Math.min(foot, 0.74); // his foot is the only aid
      b.step(1 / 60, { ...idle, pad: 1, steer, gas: over < 0 ? (spin ? 0.35 : Math.min(1, -over * 0.8)) : 0, brake: foot }, env);
      if (b.hit) hits++;
      if (b.s >= (times.length + 1) * len) {
        times.push((i + 1) / 60 - from);
        from = (i + 1) / 60;
      }
    }
    return { times, hits, b };
  };
  console.log('     lap of ' + len + ' m, second lap      standard   both aids   no aids   first lap, cold  tyres and discs after two laps');
  let worst = 0,
    least = 9;
  for (const id of CARS) {
    const [o, a, n] = [null, 'both', 'none'].map(x => lap(id, x, 1)),
      per = (x, i = 1) => (x.times[i] / o.times[i] - 1) * 100;
    worst = Math.max(worst, per(a), per(n) - 3);
    least = Math.min(least, per(a), per(n));
    console.log(`     ${id.padEnd(30)} ${o.times[1]?.toFixed(1)} s     ${per(a).toFixed(1)}%       ${per(n).toFixed(1)}%        ${per(a, 0).toFixed(1)}%          ${a.b.real.t.map(Math.round).join(' ')}   ${a.b.real.d.map(Math.round).join(' ')}   walls ${o.hits} ${a.hits} ${n.hits}`);
  }
  ok(least > -2.5 && worst < 6, 'a lap stays within reason', `${least.toFixed(1)}% to ${worst.toFixed(1)}%`);
  const r = lap('royale', 'both', 0.97, 14);
  ok(r.b.real.w.every(w => w > 0.04 && w < 0.9), 'fourteen laps on one set', `${r.times[1].toFixed(1)} s, at last ${r.times.at(-1).toFixed(1)}, worn ${r.b.real.w.map(w => (w * 100).toFixed(0) + '%').join(' ')}`);
}
console.log(bad ? `${bad} FAILED` : 'all well');
process.exit(bad ? 1 : 0);
