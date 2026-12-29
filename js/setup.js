// The setup sheet: every slider, each car's defaults, the presets, and what a setup does to the physics.
// Pure data and maths, no DOM. At a car's defaults every factor is exactly 1 (or 0), so the physics do not change.
import { modelOf } from './finds.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const S = (key, group, name, unit, min, max, step, help) => ({ key, group, name, unit, min, max, step, help });
export const GROUPS = [
  ['steer', 'Steering'],
  ['align', 'Alignment'],
  ['tyres', 'Tyres'],
  ['spring', 'Springs'],
  ['diff', 'Diff'],
  ['brake', 'Brakes'],
  ['gear', 'Gears'],
  ['ctrl', 'Controls'],
];
export const SLIDERS = [
  S('lock', 'steer', 'Max lock', 'deg', 28, 60, 1, 'More holds bigger angles. Full lock takes longer to reach.'),
  S('turnIn', 'steer', 'Steering speed', '%', 60, 150, 5, 'Faster answers sooner. Slower makes small corrections easier.'),
  S('turnBack', 'steer', 'Return speed', '%', 60, 150, 5, 'How fast the wheel comes back when you let go.'),
  S('caster', 'steer', 'Caster', '%', 50, 160, 5, 'More steers into a slide by itself but gives up some angle.'),
  S('camberF', 'align', 'Front camber', 'deg', -5, 0, 0.1, 'Leaning in more grips harder in corners and worse on the brakes.'),
  S('camberR', 'align', 'Rear camber', 'deg', -4, 0, 0.1, 'Leaning in more holds the tail in corners and costs drive.'),
  S('toeF', 'align', 'Front toe', 'deg', -1, 1, 0.1, 'Below zero turns in sharply. Above zero runs straighter.'),
  S('toeR', 'align', 'Rear toe', 'deg', -1, 1, 0.1, 'Below zero swings the tail. Above zero keeps it planted.'),
  S('presF', 'tyres', 'Front pressure', 'bar', 1.5, 2.7, 0.05, 'Lower grips more. Higher answers quicker and rolls freer.'),
  S('presR', 'tyres', 'Rear pressure', 'bar', 1.5, 2.9, 0.05, 'Higher lets the tail go. Lower holds it and drags more.'),
  S('springF', 'spring', 'Front springs', '%', 60, 160, 5, 'Stiffer pushes wide and dives less. Worse in the wet.'),
  S('springR', 'spring', 'Rear springs', '%', 60, 160, 5, 'Stiffer turns the tail and squats less. Worse in the wet.'),
  S('arbF', 'spring', 'Front roll bar', '', 0, 10, 1, 'Stiffer is crisp and stable but the front gives up grip.'),
  S('arbR', 'spring', 'Rear roll bar', '', 0, 10, 1, 'Stiffer rotates more. The rear gives up grip.'),
  S('diffPower', 'diff', 'Lock on power', '%', 0, 100, 5, 'More drives out harder and holds slides, but resists turning.'),
  S('diffCoast', 'diff', 'Lock off power', '%', 0, 100, 5, 'More is calm on lift-off. Less rotates when you lift.'),
  S('preload', 'diff', 'Preload', '%', 0, 100, 5, 'More settles the car but changes direction slower.'),
  S('split', 'diff', 'Front power', '%', 15, 50, 1, 'More front pulls you out straight. Less lets the tail work.'),
  S('bias', 'brake', 'Front bias', '%', 48, 75, 1, 'Rearward turns the car on the brakes. Forward is stable.'),
  S('pressure', 'brake', 'Brake pressure', '%', 70, 130, 5, 'More stops shorter but leaves less steering while braking.'),
  S('hand', 'brake', 'Handbrake', '%', 50, 150, 5, 'Stronger swings the tail harder and scrubs more speed.'),
  S('fd', 'gear', 'Final drive', '', 3.3, 5.1, 0.05, 'Higher pulls harder in every gear and tops out sooner.'),
  ...[1, 2, 3, 4, 5, 6].map(n => S('g' + n, 'gear', 'Gear ' + n, '', 0, 9, 0.01, 'Higher is shorter: more pull, less speed in this gear.')),
  S('ramp', 'ctrl', 'Throttle ramp', 's', 0, 0.6, 0.05, 'Keys only. Longer feeds power gently and is slower away.'),
  S('linear', 'ctrl', 'Steering curve', '', 0.6, 1.8, 0.05, 'Stick only. Higher is finer near the middle, sharper at the end.'),
  S('dead', 'ctrl', 'Dead zone', '%', 12, 30, 1, 'Stick only. Larger ignores a loose stick but loses fine input.'),
  S('help', 'ctrl', 'Slide help', '%', 0, 100, 5, 'How much the car steadies itself in a slide. 0 is raw.'),
];
export const SLIDER = Object.fromEntries(SLIDERS.map(s => [s.key, s]));

const BASE = {
  lock: 38,
  turnIn: 100,
  turnBack: 100,
  caster: 100,
  camberF: -1.5,
  camberR: -1,
  toeF: 0,
  toeR: 0.1,
  presF: 2.1,
  presR: 2.1,
  springF: 100,
  springR: 100,
  arbF: 5,
  arbR: 5,
  diffPower: 40,
  diffCoast: 20,
  preload: 20,
  bias: 60,
  pressure: 100,
  hand: 100,
  fd: 4.1,
  ramp: 0,
  linear: 1,
  dead: 12,
  help: 60,
};
const CARS = {
  momo: { lock: 40, fd: 4.45, diffPower: 20, camberF: -1.2, presF: 2.0, presR: 1.9 },
  tsubame: { lock: 38, fd: 4.3 },
  royale: { lock: 36, fd: 3.7, diffPower: 30, springF: 90, springR: 90, arbF: 4, arbR: 4 },
  kagero: { lock: 42, fd: 4.1, diffPower: 55 },
  suisei: { lock: 40, fd: 4.45, camberF: -2, camberR: -1.4, springF: 110, springR: 110 },
  raiden: { lock: 36, fd: 4.1, diffPower: 45, split: 38, camberF: -2, camberR: -1.5, springF: 115, springR: 115 },
  shuten: { lock: 44, fd: 3.8, diffPower: 60, camberF: -2.6, camberR: -1.6, springF: 125, springR: 120 },
  hannya: { lock: 40, fd: 3.7, diffPower: 50, camberF: -2.8, camberR: -2, springF: 135, springR: 135 },
  kaguya: { lock: 38, fd: 3.5, diffPower: 45, split: 35, camberF: -2.8, camberR: -2, springF: 140, springR: 140 },
  hakobi: {
    lock: 44,
    fd: 4.7,
    diffPower: 15,
    camberF: -0.6,
    camberR: 0,
    springF: 80,
    springR: 105,
    arbF: 3,
    arbR: 2,
    presF: 1.9,
    presR: 2.2,
  },
  shirakaba: { lock: 37, fd: 3.9, diffPower: 35, split: 42, camberF: -1.4, springF: 95, springR: 100 },
  shinkiro: { lock: 41, fd: 4.0, diffPower: 55, camberF: -2.2, camberR: -1.6, springF: 115, springR: 120 },
  gekko: { lock: 40, fd: 3.9, diffPower: 50, camberF: -2.4, camberR: -1.8, springF: 125, springR: 125 },
};
const RATIOS = { 5: [3.15, 1.93, 1.37, 1.05, 0.85], 6: [3.48, 2.16, 1.54, 1.18, 0.95, 0.8] };

/** A car's default sheet. Which keys exist depends on the car: front power only on 4WD, one gear slider per gear. */
export function defaults(id, spec) {
  const d = { ...BASE, ...CARS[modelOf(id)] };
  if (spec.drive !== 'awd') delete d.split;
  RATIOS[spec.gears.length]?.forEach((r, i) => (d['g' + (i + 1)] = r));
  return d;
}
/** Slider limits for one car: gear ratios move 15% either way from the default. */
export function range(key, def) {
  const s = SLIDER[key];
  if (key[0] === 'g') return { min: +(def[key] * 0.85).toFixed(2), max: +(def[key] * 1.15).toFixed(2), step: s.step };
  return s;
}
/** A legal value for a slider: inside its limits and on its steps. Returns null for anything that is not a number. */
export function snap(key, value, def) {
  if (!(key in def) || value === null || value === '' || !Number.isFinite(+value)) return null;
  const { min, max, step } = range(key, def),
    v = clamp(+value, min, max);
  if (Math.abs(v - def[key]) < step / 2) return def[key];
  return +clamp(def[key] + Math.round((v - def[key]) / step) * step, min, max).toFixed(3);
}
/** Keep only legal values that differ from the default: the form a setup is saved in. */
export function clean(stored, def) {
  const out = {};
  if (stored && typeof stored === 'object' && !Array.isArray(stored))
    for (const key in def) {
      if (!Object.hasOwn(stored, key)) continue;
      const v = typeof stored[key] === 'number' ? snap(key, stored[key], def) : null;
      if (v !== null && v !== def[key]) out[key] = v;
    }
  return out;
}
/** Put a saved setup on a spec (as built by specOf): sets spec.setup, spec.setupDef and, if the gearing changed, spec.gears. */
export function apply(id, spec, stored) {
  const def = defaults(id, spec),
    set = { ...def, ...clean(stored, def) };
  spec.setup = set;
  spec.setupDef = def;
  if (set.fd !== def.fd || spec.gears.some((_, i) => set['g' + (i + 1)] !== def['g' + (i + 1)])) {
    let below = 0;
    spec.gears = spec.gears.map((top, i) => {
      const k = 'g' + (i + 1),
        v = Math.max(below * 1.08, top * (def.fd / set.fd) * (def[k] / set[k]));
      return (below = +v.toFixed(2));
    });
  }
  return spec;
}

/** A copy of a set-up spec with one setting moved: for trying a change before suggesting it. */
export function change(spec, key, value) {
  const from = spec.setup[key],
    gears = spec.gears.map((top, i) => (key === 'fd' || key === 'g' + (i + 1) ? (top * from) / value : top));
  return { ...spec, gears, setup: { ...spec.setup, [key]: value } };
}

/** What the physics multiplies or adds. With no setup, or the default one, this is the identity. */
export function factors(spec) {
  const v = spec.setup || {},
    d = spec.setupDef || v,
    // difference from default, 0 when the key is missing
    x = k => (k in v && k in d ? v[k] - d[k] : 0),
    r = k => (k in v && k in d && v[k] !== d[k] ? v[k] / d[k] : 1),
    fwd = spec.drive === 'fwd',
    lock = r('lock'),
    help = x('help') < 0 ? 1 + (0.7 * x('help')) / d.help : 1 + (0.6 * x('help')) / (100 - (d.help ?? 60)),
    // more negative camber is a positive number here
    camF = -x('camberF'),
    camR = -x('camberR'),
    springs = (x('springF') + x('springR')) / 2,
    pres = (x('presF') + x('presR')) / 2,
    power = x('diffPower') / 100,
    loose = fwd ? 0 : power;
  return {
    lock,
    hold: 1 + 0.2 * (lock - 1),
    turnIn: r('turnIn') / Math.sqrt(lock),
    turnBack: r('turnBack') / Math.sqrt(lock),
    caster: r('caster'),
    help,
    gripF: (1 + 0.015 * camF) * (1 - 0.1 * x('presF')) * (1 - 0.01 * x('arbF')) * (1 - 0.0009 * x('springF')),
    gripR: (1 + 0.018 * camR) * (1 - 0.14 * x('presR')) * (1 - 0.016 * x('arbR')) * (1 - 0.0011 * x('springR')),
    stiffF: (1 + 0.22 * x('presF')) * (1 - 0.16 * x('toeF')) * (1 + 0.018 * x('arbF')),
    stiffR: (1 + 0.14 * x('presR')) * (1 + 0.2 * x('toeR')) * (1 + 0.012 * x('arbR')),
    brakeGripF: 1 - 0.035 * camF,
    driveGripR: 1 - 0.04 * camR,
    wet: 1 + 0.004 * springs + 0.18 * pres,
    roll: 1 - 1.5 * pres,
    dive: 1 - 0.004 * x('springF'),
    squat: 1 - 0.004 * x('springR'),
    lockF: fwd ? power : spec.drive === 'awd' ? power * 0.4 : 0,
    lockR: loose,
    spin: 1 + 0.55 * loose,
    slidePush: 1 + 0.4 * loose,
    // yaw damping in 1/s: toe, preload and the diff on and off the throttle
    damp: 0.45 * x('toeF') + 0.7 * x('toeR') + (0.9 * x('preload')) / 100,
    dampCoast: (1.6 * x('diffCoast')) / 100,
    dampPower: 0.9 * power,
    split: x('split') ? 1 - v.split / 100 : 0,
    bias: x('bias') ? v.bias / 100 : 0,
    press: r('pressure'),
    brakeSteer: 1 + 0.9 * (r('pressure') - 1),
    hand: r('hand'),
    ramp: v.ramp || 0,
    linear: v.linear ?? 1,
    dead: x('dead') ? v.dead / 100 : 0,
  };
}

/** Ready-made sheets, as changes from the car's own defaults. */
export const PRESETS = {
  Street: {},
  Drift: {
    lock: 14,
    turnIn: 15,
    caster: 10,
    camberF: -1.5,
    toeF: -0.2,
    presR: 0.25,
    springR: 15,
    arbR: 2,
    diffPower: 40,
    diffCoast: 10,
    bias: -4,
    hand: 20,
    fd: 0.25,
    help: 10,
  },
  Grip: {
    lock: -4,
    camberF: -1,
    camberR: -0.6,
    presF: -0.15,
    presR: -0.15,
    springF: 15,
    springR: 10,
    arbF: -1,
    arbR: -1,
    diffPower: -10,
    diffCoast: 20,
    pressure: 10,
    help: 15,
  },
  Wet: {
    turnIn: -15,
    presF: -0.2,
    presR: -0.2,
    springF: -25,
    springR: -25,
    arbF: -2,
    arbR: -2,
    diffPower: -15,
    toeR: 0.2,
    pressure: -15,
    ramp: 0.2,
    help: 25,
  },
  'High speed': {
    lock: -6,
    turnIn: -15,
    toeF: 0.1,
    toeR: 0.3,
    presF: 0.1,
    presR: 0.05,
    springF: 20,
    springR: 20,
    diffCoast: 20,
    bias: 2,
    fd: -0.3,
    help: 15,
  },
};
/** The stored form of a preset for one car. Front wheel drive drifts on the handbrake, so it gets more of that. */
export function preset(name, def, drive) {
  const d = { ...PRESETS[name] };
  if (name === 'Drift' && drive === 'fwd') Object.assign(d, { bias: -10, hand: 45, toeR: -0.5, arbR: 4, diffPower: 30 });
  if (name === 'Drift' && drive === 'awd') d.split = -20;
  if (name === 'Wet' && drive === 'awd') d.split = 6;
  const out = {};
  for (const k in d) if (k in def) out[k] = def[k] + d[k];
  return clean(out, def);
}
