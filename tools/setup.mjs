// node tools/setup.mjs OLD_REPO_DIR : the setup sheet, checked in Node. Default physics against the old build, every slider,
// a fuzz of extremes, the drifting techniques, the mechanic's suggestions and stored setups.
import { resolve } from 'path';
import { Body } from '../js/drive.js';
import { Career, specOf, CAR_IDS } from '../js/career.js';
import { DriftLog } from '../js/drift.js';
import * as sheet from '../js/setup.js';
import { M, DT, idle, open, spec, body, run, hold } from './simlib.mjs';

let failed = 0;
const ok = (cond, text) => {
  if (!cond) (failed++, console.log('FAIL', text));
  return cond;
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const garage = id => {
  const c = new Career({ cars: { [id]: {} }, current: id });
  return c;
};

// ---------------------------------------------------------------- defaults are the old physics, to the last bit
if (process.argv[2]) {
  const old = d => import(resolve(process.argv[2], d));
  const { Body: Old } = await old('js/drive.js'),
    { specOf: oldSpec } = await old('js/career.js');
  const road = wet => ({ curve: s => Math.sin(s / 90) / 90, half: 1e9, wet, draft: 0.3 });
  let apart = 0,
    values = 0,
    worst = 0,
    steps = 0;
  for (const id of CAR_IDS)
    for (const parts of [{}, { tyres: 1 }, { gearbox: 3, turbo: 2, nitro: 3, aero: 2, suspension: 2, brakes: 3 }])
      for (const wet of [0, 1]) {
        const c = new Career({ cars: { [id]: { parts } }, current: id }),
          p = new Body(c.spec(id)),
          q = new Old(oldSpec(id, parts));
        let i = idle,
          slid = false;
        p.loosen = (...x) => ((p.loose = Body.prototype.loosen.apply(p, x)), (slid ||= p.loose > 0), p.loose);
        for (let n = 0; n < 60 * 90; n++) {
          if (n % 20 === 0)
            i = {
              steer: rnd() < 0.3 ? rnd() * 2 - 1 : Math.round(rnd() * 2 - 1),
              gas: rnd() < 0.7 ? 1 : rnd() * (rnd() < 0.5),
              brake: +(rnd() < 0.18),
              hand: +(rnd() < 0.18),
              nos: +(rnd() < 0.2),
              up: n % 400 === 0,
              down: n % 700 === 0,
              pad: rnd() < 0.5,
              clutch: 0,
              fine: 0,
            };
          const env = { ...road(wet), manual: n > 4000 };
          p.step(DT, i, env);
          q.step(DT, i, env);
          // slides (tools/slides.mjs), reverse and walking pace (tools/crash.mjs) are newer than that build: put it level again
          if (slid || Math.min(p.speed, q.speed) < 6.2 || p.rev || q.rev) {
            slid = p.loose > 0;
            for (const k in q) if (typeof q[k] !== 'object' && k in p) q[k] = p[k];
            apart++;
            continue;
          }
          steps++;
          for (const k of ['s', 'lat', 'psi', 'u', 'w', 'r', 'steer', 'gear', 'rpm', 'slip', 'boost'])
            (values++, Object.is(p[k], q[k]) || worst++);
        }
      }
  ok(!worst, 'default physics differ');
  console.log(`identity: ${CAR_IDS.length} cars x 3 part sets x dry and wet, ${steps} steps gripping (${apart} sliding or slow left out), ${worst} of ${values} values differ`);
} else console.log('identity: skipped, give an older build folder');

// ---------------------------------------------------------------- every slider does something, one way, at a price
{
  const env = { wet: { ...open, wet: 1 } };
  const extra = {
    wetStop: s => M.stop(s, env.wet),
    wetCorner: s => M.corner(s, 24, 1, env.wet).r,
    cornerR: s => M.corner(s).r,
    push: s => M.corner(s, 24, 0.55).push,
    turn: s => run(body(s, 25), 0.25, () => ({ steer: 0.3, gas: 0.4 })).r,
    slideAngle: s => M.slide(s).angle,
    slideSpeed: s => M.slide(s).speed,
    handAngle: s => Math.abs(run(body(s, 20), 0.45, () => ({ steer: 1, gas: 1, hand: 1 })).beta),
    pulsed: s => {
      let sum = 0;
      run(body(s, 25), 2, t => ({ steer: (t * 8) % 1 < 0.5 ? 1 : 0 }), b => (sum += b.steer));
      return sum;
    },
    spin: s => {
      let sum = 0;
      run(body(s, 3), 2, () => ({ steer: 0.5, gas: 1 }), b => (sum += b.slip * DT));
      return sum;
    },
    handSpeed: s => run(body(s, 20), 0.8, () => ({ steer: 1, hand: 1 })).speed,
    drag100: s => -run(body(s, 27.8), 5, () => ({ gas: 0.06 })).u,
  };
  const all = { ...M, ...extra };
  // key: [car, what it buys, what it costs]; each is a measurement that must move one way over the whole slider
  const WANT = {
    lock: ['kagero', 'slideAngle', 'tap'],
    turnIn: ['kagero', 'turnIn', 'tap'],
    turnBack: ['kagero', 'unwind', 'pulsed'],
    caster: ['kagero', 'lift', 'brakeRotate'],
    camberF: ['kagero', 'turnIn', 'stop'],
    camberR: ['kagero', 'lift', 'to100'],
    toeF: ['kagero', 'turnIn', 'lift'],
    toeR: ['kagero', 'turnIn', 'lift'],
    presF: ['momo', 'stop', 'drag100'],
    presR: ['momo', 'slideAngle', 'drag100'],
    springF: ['kagero', 'stop', 'brakeRotate'],
    springR: ['kagero', 'turnIn', 'wetCorner'],
    arbF: ['kagero', 'turnIn', 'brakeTurn'],
    arbR: ['kagero', 'slideAngle', 'push'],
    diffPower: ['kagero', 'slideSpeed', 'turnIn'],
    diffCoast: ['kagero', 'lift', 'brakeRotate'],
    preload: ['kagero', 'lift', 'turnIn'],
    split: ['raiden', 'exit', 'slideAngle'],
    bias: ['kagero', 'brakeTurn', 'brakeRotate'],
    pressure: ['kagero', 'stop', 'brakeTurn'],
    hand: ['kagero', 'handAngle', 'handSpeed'],
    ramp: ['gekko', 'spin', 'to100'],
    help: ['kagero', 'slideAngle', 'brakeRotate'],
  };
  const oneWay = v => v.every((x, i) => !i || x >= v[i - 1] - 1e-9) || v.every((x, i) => !i || x <= v[i - 1] + 1e-9);
  const rows = [];
  for (const [key, [car, ...names]] of Object.entries(WANT)) {
    const def = spec(car).setupDef,
      { min, max } = sheet.range(key, def),
      at = [min, (min + def[key]) / 2, def[key], (def[key] + max) / 2, max].map(v => sheet.snap(key, v, def));
    const out = names.map(name => at.map(v => all[name](spec(car, { [key]: v }))));
    out.forEach((v, i) => {
      ok(oneWay(v), `${key} on ${car}: ${names[i]} is not one way: ${v.map(x => x.toFixed(2))}`);
      ok(Math.abs(v[4] - v[0]) > Math.abs(v[2]) * 0.005 + 0.004, `${key} on ${car}: ${names[i]} hardly moves: ${v.map(x => x.toFixed(2))}`);
    });
    rows.push(`${key} ${names.map((n, i) => `${n} ${+out[i][0].toFixed(2)}>${+out[i][4].toFixed(2)}`).join(', ')}`);
  }
  // gearing: each step of the final drive or a ratio trades that gear's speed for its pull
  for (const car of ['tsubame', 'gekko']) {
    const def = spec(car).setupDef,
      gears = spec(car).gears.length;
    for (const key of ['fd', ...Array.from({ length: gears }, (_, i) => 'g' + (i + 1))]) {
      const i = key === 'fd' ? gears - 1 : +key[1] - 1,
        { min, max } = sheet.range(key, def);
      const at = [min, def[key], max].map(v => spec(car, { [key]: sheet.snap(key, v, def) }));
      const speed = at.map(s => s.gears[i]),
        pull = at.map(s => {
          const b = body(s, s.gears[i] * 0.6);
          b.gear = i + 1;
          return b.pull(b.u);
        });
      ok(speed[0] > speed[1] && speed[1] > speed[2], `${car} ${key}: gear speed ${speed}`);
      ok(pull.every(Number.isFinite), `${car} ${key}: pull`);
    }
  }
  // the stick settings
  const stick = (set, steer) => body(spec('kagero', set)).shape(DT, { ...idle, steer, pad: true }).steer;
  ok(stick({ linear: 1.6 }, 0.4) < 0.4 && stick({ linear: 0.7 }, 0.4) > 0.4 && stick({ linear: 1.6 }, 1) === 1, 'steering curve');
  ok(stick({ dead: 25 }, 0.05) === 0 && stick({ dead: 25 }, 1) === 1 && stick({}, 0.05) === 0.05, 'dead zone');
  console.log('sliders (low end > high end):\n  ' + rows.join('\n  '));
}

// ---------------------------------------------------------------- nothing explodes
{
  let trials = 0,
    top = 0,
    spin = 0,
    stuck = 0,
    bad = 0;
  for (let t = 0; t < 1400; t++) {
    const id = CAR_IDS[t % 7],
      c = garage(id);
    for (const p of ['engine', 'turbo', 'gearbox', 'tyres', 'nitro', 'brakes']) if (rnd() < 0.4) c.state.cars[id].parts[p] = 3;
    const def = c.setupDefaults(id);
    for (const key in def) {
      const { min, max } = sheet.range(key, def);
      c.setSetup(id, key, pick([min, max, min, max, def[key], min + rnd() * (max - min)]));
    }
    const s = c.spec(id);
    ok(s.gears.every((g, i) => g > 0 && (!i || g > s.gears[i - 1])), `gears out of order: ${s.gears}`);
    const b = new Body(s),
      env = { curve: x => Math.sin(x / 40) / 40, half: t % 2 ? 7.6 : 1e6, wet: rnd() < 0.3 ? 1 : 0, draft: 0 };
    b.place(0, 0, rnd() * 80);
    let i = idle;
    for (let n = 0; n < 60 * 20; n++) {
      if (n % 17 === 0)
        i = {
          steer: pick([-1, 0, 1, rnd() * 2 - 1]),
          gas: pick([1, 1, 0]),
          brake: +(rnd() < 0.2),
          hand: +(rnd() < 0.2),
          nos: +(rnd() < 0.2),
          clutch: +(rnd() < 0.2),
          fine: +(rnd() < 0.2),
          pad: rnd() < 0.5,
        };
      b.step(pick([DT, DT, 0.05]), i, env);
      if (![b.s, b.lat, b.psi, b.u, b.w, b.r, b.rpm, b.slip].every(Number.isFinite)) {
        bad++;
        break;
      }
      top = Math.max(top, b.speed * 3.6);
      spin = Math.max(spin, Math.abs(b.r));
    }
    // let go, then drive straight again: it must come back under control
    for (let n = 0; n < 60 * 10; n++) b.step(DT, { ...idle, gas: b.u < 15 ? 0.6 : 0.2 }, open);
    if (!(Math.abs(b.beta) < 0.06 && Math.abs(b.r) < 0.12 && b.u > 5)) stuck++;
    trials++;
  }
  ok(!bad && !stuck && top < 520 && spin < 8, 'fuzz');
  console.log(
    `fuzz: ${trials} extreme setups x 20 s: ${bad} non-finite, ${stuck} not recoverable, top speed ${top.toFixed(0)} km/h, yaw rate ${spin.toFixed(1)} rad/s at most`,
  );
}

// ---------------------------------------------------------------- the ways into a slide, at the default sheet
{
  const peak = (id, v, input, t = 3) => {
    let p = 0;
    run(body(spec(id), v), t, input, b => b.u > 0 && (p = Math.max(p, Math.abs(b.beta))));
    return Math.round(p * 57.3);
  };
  const turn = { steer: 0.8, gas: 0.6 };
  for (const id of ['tsubame', 'kagero']) {
    const out = {
      plain: peak(id, 22, () => turn),
      handbrake: peak(id, 22, t => ({ ...turn, hand: +(t > 1 && t < 1.4) })),
      clutchKick: peak(id, 22, t => ({ ...turn, gas: 1, clutch: +(t > 0.6 && t < 1) })),
      leftFoot: peak(id, 26, t => ({ ...turn, brake: +(t > 1 && t < 1.6) })),
      liftOff: peak(id, 28, t => ({ steer: 0.8, gas: +(t < 1.2) })),
      flick: peak(id, 24, t => ({ steer: t < 0.5 ? -1 : 1, gas: t < 0.9 ? 0 : 1, brake: +(t > 0.3 && t < 0.6) })),
    };
    console.log(`entries ${id} (peak degrees): ` + Object.entries(out).map(([k, v]) => `${k} ${v}`).join(', '));
    ok(out.clutchKick > out.plain + 8, id + ': the clutch kick does not break the rear loose');
  }
  // the fine key gives a smaller angle from the same key press
  const held = fine => {
    const b = body(spec('kagero'), 20);
    run(b, 2, t => ({ steer: 1, gas: 1, hand: +(t < 0.45), fine: fine && t > 0.6 ? 1 : 0 }));
    return Math.round(Math.abs(b.beta) * 57.3);
  };
  console.log(`held angle: full key ${held(0)} degrees, with Z ${held(1)}`);
  ok(held(1) < held(0) - 5, 'fine');
}

// ---------------------------------------------------------------- the mechanic: each suggestion, taken, must help
{
  /** Drive a script for a while with the log watching; returns [log, spec] */
  const watch = (id, set, seconds, script, env = open) => {
    const s = spec(id, set),
      b = body(s, 20),
      log = new DriftLog();
    for (let n = 0; n < seconds * 60; n++) {
      const t = n * DT,
        input = { ...idle, ...script(t, b) };
      b.step(DT, input, env);
      log.step(DT, b, input, env, {});
    }
    return [log, s];
  };
  // a flat road without walls; each script repeats one situation
  const cases = [
    // id, finding, car, sheet before, script, the number that must fall
    ['lock', 'kagero', { lock: 34 }, (t, b) => (t % 6 < 3.5 ? { steer: 1, gas: 1, hand: +(t % 6 < 0.5) } : { gas: hold(22, b), brake: +(b.u > 24) }), s => s.lockOuts],
    // short taps of the handbrake, wheel and throttle held: raw, the car goes right round
    ['spins', 'tsubame', { help: 0, diffCoast: 0, toeR: -1, presR: 2.9 }, (t, b) =>
        t % 7 < 1.4 ? { steer: 1, gas: 1, hand: +(t % 7 < 0.3) } : { gas: b.u < 20 ? 0.8 : 0, brake: +(b.u > 24) }, s => s.spins],
    ['push', 'royale', { presF: 2.5, springF: 140 }, (t, b) => ({ steer: t % 5 < 3.5 ? 1 : 0, gas: hold(22, b) }), s => s.push],
    ['wheelspin', 'gekko', { fd: 4.5 }, (t, b) => (t % 7 < 4 ? { steer: 0, gas: 1 } : { brake: +(b.u > 6), gas: 0 }), s => s.wheelspin],
    ['limiter', 'tsubame', { fd: 4.8 }, () => ({ gas: 1 }), s => s.limiter],
    ['braking', 'kagero', { pressure: 120 }, (t, b) => (t % 6 < 3.5 ? { gas: hold(36, b) } : { brake: +(b.u > 14), steer: 0.7 }), s => s.braking],
    ['hand', 'momo', { hand: 50 }, (t, b) => ({ steer: t % 5 < 0.5 ? 0.3 : 0, hand: +(t % 5 < 0.4), gas: hold(20, b) }), null],
  ];
  for (const [id, car, set, script, measure] of cases) {
    const [log, s] = watch(car, set, 90, script),
      report = log.report(s),
      f = report.findings.find(x => x.id === id);
    if (!ok(f?.key, `mechanic ${id}: not found in ${JSON.stringify(report.stats)}`) || !measure) continue;
    const before = measure(report.stats),
      [after, s2] = watch(car, { ...set, [f.key]: f.to }, 90, script),
      got = measure(after.stats());
    ok(got < before, `mechanic ${id}: ${f.key} ${f.from} to ${f.to} did not help: ${before} then ${got}`);
    console.log(`mechanic ${id} (${car}): "${f.text}" ${+before.toFixed(1)} then ${+got.toFixed(1)}`);
    ok(log.report(s2).findings.find(x => x.id === id).done, 'finding not marked done after the change');
  }
  // wheelspin depends on the car, so the rule must hold on each one it speaks up for
  for (const car of CAR_IDS)
    for (const set of [{}, { fd: 5 }]) {
      const script = cases.find(c => c[0] === 'wheelspin')[3],
        [log, s] = watch(car, set, 90, script),
        f = log.report(s).findings.find(x => x.id === 'wheelspin');
      if (!f) continue;
      const before = log.stats().wheelspin,
        got = watch(car, { ...set, [f.key]: f.to }, 90, script)[0].stats().wheelspin;
      ok(got < before, `wheelspin ${car}: ${f.key} ${f.to} did not help: ${before} then ${got}`);
      console.log(`  wheelspin ${car}: ${f.key} ${f.from} to ${f.to}, ${before.toFixed(1)} then ${got.toFixed(1)} s`);
    }
  const [short, s] = watch('kagero', {}, 8, () => ({ gas: 1 }));
  ok(short.report(s).ready === false && !short.report(s).findings.length, 'too little data must say so');
  ok(short.report(spec('momo')) === null, 'another car has no notes');
  // the feats: a long steady slide, and a change of side
  const [log] = watch('kagero', {}, 6, t => ({ steer: 1, gas: 1, hand: +(t < 0.45) }));
  const names = log.take().map(f => f.name);
  ok(names.includes('Clean hold'), 'no Clean hold: ' + names);
  const [link] = watch('kagero', {}, 5, t => ({ steer: t < 2 ? 1 : -1, gas: 1, hand: +(t < 0.45) }));
  ok(link.take().some(f => f.name === 'Clean switch'), 'no Clean switch');
}

// ---------------------------------------------------------------- stored setups
{
  const old = new Career({ cash: 5, cars: { kagero: { parts: { engine: 2 }, look: {}, owned: [] } }, current: 'kagero' });
  ok(!('setup' in old.state.cars.kagero) && !('slots' in old.state.cars.kagero), 'old save gained keys');
  ok(old.spec().setup.lock === 42 && old.spec().gears.join() === specOf('kagero', { engine: 2 }).gears.join(), 'old save spec');
  const bad = new Career({
    cars: {
      kagero: {
        setup: { lock: 999, presF: '2', camberF: NaN, help: -3, split: 40, nonsense: 1, toeF: 0.04, __proto__x: 1 },
        slots: ['x', { name: 5, setup: { lock: -1 } }, null, { setup: {} }],
      },
      momo: { setup: 'lots', slots: {} },
    },
    current: 'kagero',
  });
  ok(JSON.stringify(bad.state.cars.kagero.setup) === '{"lock":60,"help":0}', 'clamping: ' + JSON.stringify(bad.state.cars.kagero.setup));
  ok(JSON.stringify(bad.slots('kagero')) === '[null,{"name":"Setup 2","setup":{"lock":28}},null]', JSON.stringify(bad.slots('kagero')));
  ok(!bad.state.cars.momo.setup && !bad.state.cars.momo.slots, 'junk setup kept');
  const c = garage('kagero'),
    cash = c.state.cash,
    pi = c.rating().pi;
  c.setSetup('kagero', 'fd', 4.83);
  c.setSetup('kagero', 'lock', 50);
  ok(c.state.cars.kagero.setup.fd === 4.85 && c.rating().pi === pi && c.state.cash === cash, 'setup must not change rating or cost');
  c.saveSlot('kagero', 0, 'Night');
  c.resetSetup('kagero');
  ok(!c.state.cars.kagero.setup, 'reset');
  c.loadSlot('kagero', 0);
  const again = new Career(JSON.stringify(c));
  ok(again.setup('kagero').lock === 50 && again.slots('kagero')[0].name === 'Night', 'round trip');
  c.setSetup('kagero', 'lock', 42);
  c.setSetup('kagero', 'fd', 4.1);
  ok(!c.state.cars.kagero.setup, 'a default value must not be stored');
  for (const id of CAR_IDS)
    for (const name in sheet.PRESETS) {
      const g = garage(id);
      g.applyPreset(id, name);
      ok((name === 'Street') === !g.state.cars[id].setup, `${id} ${name}`);
    }
  const b = body(spec('kagero', {}, { nitro: 2 }));
  b.nitro = 1;
  b.set(spec('kagero', { lock: 50 }, { nitro: 2 }));
  ok(b.nitro === 1, 'changing the setup refilled the nitro');
  console.log('stored setups: old saves, clamping, slots, presets on seven cars');
}
console.log(failed ? `${failed} FAILED` : 'all setup checks passed');
process.exit(failed ? 1 : 0);
