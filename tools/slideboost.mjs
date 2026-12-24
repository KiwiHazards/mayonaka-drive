// node tools/slideboost.mjs : Slide boost (js/slideboost.js) in Node. Off leaves the car bit for bit as it was; what each step gives
// a light and a heavy car, and that the line stays; real slides from keys and a stick reach the right step; hits, spins, stops and
// shuffling give nothing; where it may work. Prints the figures, exits 1 when a check fails.
import { Body } from '../js/drive.js';
import { specOf, CAR_IDS, EVENTS } from '../js/career.js';
import { SlideBoost, STEPS } from '../js/slideboost.js';

const DEG = 180 / Math.PI,
  dt = 1 / 60,
  idle = { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 };
let failed = 0,
  checks = 0;
const ok = (x, what) => {
  checks++;
  if (!x) (failed++, console.log('FAIL', what));
};
const sounds = [];
const camp = (over = {}) => ({
  mode: 'roam',
  ev: null,
  job: null,
  battle: { on: false, shut: false },
  police: { state: 'calm' },
  E: { P: { sfx: n => sounds.push(n) }, pop: () => {} },
  ...over,
});
/** One car on an open plane with its boost */
function car(id, kmh, { on = true, c = camp(), wet = 0 } = {}) {
  const b = new Body(specOf(id, {})),
    boost = new SlideBoost(c),
    env = { curve: () => 0, half: 1e6, wet, draft: 0 };
  b.place(0, 0, kmh / 3.6);
  boost.on = on;
  const o = {
    b,
    boost,
    camp: c,
    released: [], // the step of every push
    most: 0,
    step(inp) {
      const i = { ...idle, ...inp },
        was = boost.left;
      b.step(dt, i, env);
      boost.step(dt, i, b);
      if (boost.left > was + 0.3) o.released.push(boost.level);
      o.most = Math.max(o.most, boost.ready);
    },
    go(sec, inp) {
      for (let t = 0; t < sec - 1e-9; t += dt) o.step(typeof inp === 'function' ? inp(t) : inp);
      return o;
    },
  };
  return o;
}

// ---------------------------------------------------------------- off: not a bit changes
for (const id of CAR_IDS) {
  const a = car(id, 90, { on: false }),
    z = car(id, 90, { on: false });
  z.step = inp => z.b.step(dt, { ...idle, ...inp }, { curve: () => 0, half: 1e6, wet: 0, draft: 0 });
  let r = 7,
    held = idle,
    same = true;
  for (let i = 0; i < 3600; i++) {
    if (i % 20 === 0) {
      r = (r * 16807) % 2147483647;
      held = { steer: (r % 3) - 1, gas: +((r >> 3) % 4 > 0), brake: +((r >> 6) % 7 === 0), hand: +((r >> 9) % 6 === 0) };
    }
    a.step(held);
    z.step(held);
    same &&= ['s', 'lat', 'psi', 'u', 'w', 'r'].every(k => Object.is(a.b[k], z.b[k]));
  }
  ok(same && !a.released.length, `${id}: off, the same drive`);
}
console.log('off: seven cars, a minute of random keys each, bit for bit');

// ---------------------------------------------------------------- what each step gives
console.log('\npush, flat road, from 80 km/h with the gas on: km/h over the same car without it 2 s later, metres gained, metres off its line');
for (const id of CAR_IDS) {
  const out = [];
  for (let n = 1; n <= 3; n++) {
    const a = car(id, 80),
      z = car(id, 80);
    a.boost.charge = STEPS[n - 1];
    let peak = 0,
      line = 0;
    for (let i = 0; i < 180; i++) {
      // a little steering after the push, to see that it does not throw the car
      const inp = { gas: 1, steer: i > 40 && i < 46 ? 0.2 : 0 };
      a.step(inp);
      z.step(inp);
      peak = Math.max(peak, (a.b.u - z.b.u) * 3.6);
      line = Math.max(line, Math.abs(a.b.lat - z.b.lat));
    }
    const gain = (a.b.u - z.b.u) * 3.6;
    ok(a.released.join() === String(n), `${id}: step ${n} released ${a.released}`);
    ok(peak > [3, 8, 12][n - 1] && peak < [8, 13, 19][n - 1], `${id}: step ${n} peak ${peak.toFixed(1)}`);
    ok(line < 0.6, `${id}: step ${n} off the line by ${line.toFixed(2)} m`);
    out.push(`${peak.toFixed(1).padStart(4)} km/h (${gain.toFixed(1)} left) ${(a.b.s - z.b.s).toFixed(1)} m, ${line.toFixed(2)}`);
  }
  console.log(`${id.padEnd(8)} ${String(specOf(id, {}).mass).padStart(5)} kg  ${out.join(' | ')}`);
}
for (const id of CAR_IDS) {
  const top = specOf(id, {}).gears.at(-1),
    a = car(id, top * 3.6 - 3);
  a.boost.charge = 3;
  let most = 0,
    plain = 0;
  const z = car(id, top * 3.6 - 3);
  for (let i = 0; i < 240; i++) {
    (a.step({ gas: 1 }), z.step({ gas: 1 }));
    most = Math.max(most, a.b.u);
    plain = Math.max(plain, z.b.u);
  }
  // the engine itself creeps about 1.5% past the last gear: the push adds nothing beyond that
  ok(most <= Math.max(plain, top * 1.015), `${id}: ${(most * 3.6).toFixed(1)} km/h, ${(plain * 3.6).toFixed(1)} without, top ${(top * 3.6).toFixed(1)}`);
}

// ---------------------------------------------------------------- real slides
/** Handbrake in, hold about 30 degrees for `sec` of sliding, then let go and straighten */
function drifted(id, kmh, sec, { stick = false, wet = 0, c, after = () => ({}) } = {}) {
  const a = car(id, kmh, { wet, c });
  let slid = 0,
    out = 0;
  const past = [];
  for (let i = 0; i < 900; i++) {
    const deg = -Math.atan2(a.b.w, a.b.u) * DEG;
    past.push(deg);
    const seen = past[Math.max(0, past.length - 8)];
    if (i < 900 && (out === 0 ? a.boost.sliding : 0)) slid += dt;
    let inp;
    if (slid < sec)
      inp = {
        gas: 1,
        hand: +(i < 21),
        steer: i < 21 ? 1 : stick ? Math.max(-1, Math.min(1, (30 - seen) / 18 + 0.45)) : seen < 30 ? 1 : seen > 44 ? -1 : 0,
      };
    else {
      out += dt;
      inp = { gas: 1, steer: 0, ...after(out) };
    }
    a.step(inp);
    if (out > 4) break;
  }
  a.slid = slid;
  return a;
}
console.log('\nreal slides: seconds slid, the step that came out (keys / stick, dry and wet)');
for (const id of CAR_IDS) {
  const row = [];
  for (const [sec, want] of [
    [0.6, 0],
    [1.6, 1],
    [2.6, 2],
    [3.8, 3],
  ]) {
    const got = [];
    for (const stick of [false, true])
      for (const wet of [0, 1]) {
        const a = drifted(id, 100, sec, { stick, wet });
        got.push(a.released[0] || 0);
        ok((a.released[0] || 0) === want && a.released.length <= 1, `${id} ${stick ? 'stick' : 'keys'} wet ${wet}: ${sec} s gave ${a.released}`);
      }
    row.push(`${sec} s: ${[...new Set(got)].join('/')}`);
  }
  console.log(`${id.padEnd(8)} ${row.join('   ')}`);
}

// ---------------------------------------------------------------- what takes it away
const lost = (what, mess) => {
  const a = car('tsubame', 100);
  a.boost.charge = 2.5;
  mess(a);
  a.go(3, { gas: 1 });
  ok(!a.released.length, `${what}: still pushed`);
};
lost('a hit', a => a.boost.lose());
lost('a spin', a => ((a.b.u = 5), (a.b.w = 18), a.step({ gas: 1 })));
lost('a stop', a => a.go(5, { brake: 1 }));
lost('switched off and on', a => ((a.camp.police.state = 'chase'), a.step({}), (a.camp.police.state = 'calm')));
{
  const a = car('tsubame', 60);
  a.go(12, t => ({ gas: +(a.b.speed < 17), steer: Math.sin(t * 6) > 0 ? 1 : -1 }));
  ok(!a.released.length && !a.most, `shuffling: ${a.most} steps, ${a.released}`);
  const z = car('tsubame', 30);
  z.go(8, { gas: 1, steer: 1 });
  ok(!z.released.length, `full lock at a jog: ${z.released}`);
}
{
  // the handbrake or the brakes end a push at once
  for (const stop of [{ hand: 1 }, { brake: 1 }]) {
    const a = car('tsubame', 100);
    a.boost.charge = 3;
    a.go(0.5, { gas: 1 });
    ok(a.boost.left > 0, 'pushing');
    a.step(stop);
    ok(a.boost.left === 0, 'a push ended by ' + Object.keys(stop));
  }
}
ok(sounds.includes('charge1') && sounds.includes('charge3') && sounds.includes('boost'), 'sounds');

// ---------------------------------------------------------------- where it may work
const types = {};
for (const ev of EVENTS) {
  const c = camp({ mode: 'run', ev }),
    may = new SlideBoost(c).allowed(),
    kind = ev.drag ? 'drag' : ev.lead ? 'tandem' : ev.shadow ? 'shadow' : ev.late && !ev.open && !ev.season ? 'hot pursuit' : ev.type;
  (types[kind] ||= new Set()).add(may);
}
for (const [kind, may] of Object.entries(types))
  ok(may.size === 1 && may.has(kind === 'race' || kind === 'drift'), `${kind}: ${[...may]}`);
console.log(
  '\nevents: on in ' +
    Object.keys(types)
      .filter(k => types[k].has(true))
      .join(', ') +
    '; off in ' +
    Object.keys(types)
      .filter(k => types[k].has(false))
      .join(', '),
);
for (const [what, over] of [
  ['a highway battle', { battle: { on: true } }],
  ['a police warning', { police: { state: 'warn' } }],
  ['a pink slip', { mode: 'run', ev: { type: 'race', slip: true } }],
  ['a rematch', { mode: 'run', ev: { type: 'race', mail: true } }],
  ['a job', { mode: 'run', ev: { type: 'race' }, job: {} }],
])
  ok(!new SlideBoost(camp(over)).allowed(), what);
ok(new SlideBoost(camp()).allowed(), 'free roam');
ok(!new SlideBoost(camp()).on, 'off at first');
{
  // a run that was pushed is marked (campaign.end then sets no best), free roam is not
  const race = drifted('tsubame', 100, 1.6, { c: camp({ mode: 'run', ev: { type: 'race' } }) }),
    roam = drifted('tsubame', 100, 1.6);
  ok(race.boost.used && !roam.boost.used, 'marked: ' + race.boost.used + ' ' + roam.boost.used);
}

console.log(failed ? `\n${failed} of ${checks} failed` : `\nall ${checks} slide boost checks passed`);
process.exit(failed ? 1 : 0);
