// Real health for police cars and racers: fourteen parts, each from 0 (whole) to 1 (gone). A blow damages what it lands on, a damaged part does
// something to the car, and a car is out when its engine or its frame is gone, or two of its wheels. No imports, no chance, no game: runs in
// Node too (tools/harm.mjs). A `harm` hangs on every Chaser of js/pursuit.js (police, runaways) and on every rival who can be damaged
// (js/takedown.js `mortal`). It is a flat object of numbers, so the tape of js/rewind.js can hold it, and a damage chart can draw it.
//
//   engine frame                 the motor, the chassis
//   front rear left right        the bodywork there. left and right are the car's own
//   fl fr rl rr                  the wheels
//   cooler                       the radiator behind the nose. Holed, it lets the engine run hot (`heat`) while you are on the gas: less power, and
//                                a hot engine slowly ruins itself, though never quite. Off the gas it cools again
//   gearbox                      changes take longer; from NO_TOP on the top gear is gone (`lost` 1)
//   brakes                       a longer way to stop (`stop`)
//   steering                     the front wheels turn less far (`sharp`)
//   heat                         0 cool to 1 boiling, no part: it goes by itself when the radiator is whole
//   guard                        a car's own protection (js/guard.js): how much of a blow reaches each part, or none. Not damage, never on the tape
//   out                          true when the car is finished
//   hit                          goes up by one for each damaging blow of the player's
//   pull hold pace veer          what it does to the car, worked out from the parts by `settle`: engine power, grip, the speed it still dares
//                                (1 = all of it) and which way it drags (+ = right). A whole car has 1, 1, 1, 0 exactly
//   stop sharp slow lost         1, 1, 1, 0 for a whole car: brakes, steering lock, time for a change of gear, gears that are gone
//   wait peak                    a blow lasts several steps and counts once
//
// The player's own car alone has more, worked out every step by `live` and read by js/drive.js (0 or 1 for a whole car):
//   fade trip wob rack           how hot the brakes are, seconds driven, the turning of a bent wheel, where the front wheels stand behind the play
//   slop off jerk                loose, crooked and shaking steering, the first in shares of full lock, the others in radians
//   swerve bite scuff spark      the pull under braking, what hot brakes still do, torn bodywork in the wind, the engine's power this moment
//   miss slips leak flat         it misfires now, the gears slip now, it loses oil, a tyre is losing air
const { min, max, abs } = Math;

/** The parts, in the order a chart may list them. The last four never put a car out by themselves */
export const PARTS = [
  'engine',
  'frame',
  'front',
  'rear',
  'left',
  'right',
  'fl',
  'fr',
  'rl',
  'rr',
  'cooler',
  'gearbox',
  'brakes',
  'steering',
];
/** What each is called on the screen: [English, Japanese] */
export const NAMES = {
  engine: ['Engine', 'エンジン'],
  frame: ['Frame', '車体'],
  front: ['Front', '前部'],
  rear: ['Rear', '後部'],
  left: ['Left side', '左側'],
  right: ['Right side', '右側'],
  fl: ['Front left wheel', '左前輪'],
  fr: ['Front right wheel', '右前輪'],
  rl: ['Rear left wheel', '左後輪'],
  rr: ['Rear right wheel', '右後輪'],
  cooler: ['Radiator', '冷却器'],
  gearbox: ['Gearbox', '変速機'],
  brakes: ['Brakes', '制動'],
  steering: ['Steering', '操舵'],
};
const WHEELS = ['fl', 'fr', 'rl', 'rr'];

// ---------------------------------------------------------------- the balance
export const PER = 0.07, // of a part, for each m/s of a blow over what the metal shrugs off
  SHRUG = { player: 1.5, wall: 5, car: 5, ram: 6, mate: 6, own: 4 }, // m/s that do nothing, by who or what it was
  LESS = { mate: 0.4, ram: 0.6, own: 0.2 }, // of the blow that counts, from a colleague or when it did the ramming
  SLAM = 0.6, // shoved into a wall or a car by the player, on purpose: at least this much
  STOUT = 0.5, // of a blow that gets through to a rival in a race or a battle
  BOSS = 0.3, // the same for a boss
  ONCE = 0.4, // seconds in which more of the same blow counts only by what it is harder
  DEEPER = 0.6, // how much more gets through where the bodywork is gone
  SPIKES = 0.3, // of every wheel, for a strip driven over
  LEFT = 0.7, // the most a part of the player's own car can lose where it cannot be wrecked (first lessons, after a battle)
  CHASED = 0.4, // to your own car in a chase in free roam: the police ram again and again, and nobody mends it on the way
  RAM = 0.5, // of a blow that gets through to the police car you drive on a night patrol: ramming is its work
  MOST = 0.35, // the hardest single blow to the player's own car
  LOCK = 0.12, // of the engine, for an engine lock
  NO_TOP = 0.75, // of the gearbox gone: no top gear
  HOT = 0.6, // of `heat`: from here on it costs power and wears the engine
  COOK = 0.012, // of the engine a second, boiling
  COOKED = 0.9, // heat alone never takes the engine further than this
  BRINK = 0.96, // where a part of your own car stops: it limps on, and only a heavy crash more finishes it
  HARD = 0.12, // how heavy (`force`): about 12 m/s straight into a wall
  PLAY = 0.1, // of the steering lock that is loose, with the steering gone
  WORSE = 0.8; // how far a leak or a puncture goes by itself
// what lies behind the bodywork and takes its share too: [radiator, gearbox, brakes, steering]
const BEHIND = { front: [0.95, 0.1, 0.25, 0.45], rear: [0, 0.75, 0.25, 0], side: [0.1, 0.25, 0.45, 0.4] };
// where a blow at one place goes: [bodywork, engine, frame, the wheel it is nearest to, the other one at that end or side]
const INTO = {
  front: [1.2, 0.6, 0.35, 0.3, 0.1],
  rear: [1.2, 0.12, 0.6, 0.3, 0.1],
  side: [1.2, 0.1, 0.5, 0.5, 0.15],
};

/** A whole car. h: one to make whole again */
export function whole(h = {}) {
  for (const k of PARTS) h[k] = 0;
  h.out = false;
  h.hit = h.wait = h.peak = h.heat = 0;
  h.fade = h.trip = h.wob = h.rack = 0;
  calm(h);
  return settle(h);
}
/** 1 whole to 0 out: the engine, the frame or the second worst wheel, whichever is worst. No harm: whole */
export function health(h) {
  if (!h) return 1;
  if (h.out) return 0;
  let a = 0,
    b = 0;
  for (const k of WHEELS) {
    const w = h[k];
    if (w > a) ((b = a), (a = w));
    else if (w > b) b = w;
  }
  return max(0, 1 - max(h.engine, h.frame, b));
}
/** 0 to 1: how much too hot */
export const hot = h => max(0, (h.heat - HOT) / (1 - HOT));
/** What the parts do to the car */
export function settle(h) {
  const { engine: e, frame: f, fl, fr, rl, rr, gearbox: g } = h,
    lame = max(fl, fr, rl, rr);
  h.pull = max(0.42, (1 - 0.55 * e) * (1 - 0.1 * g) * (1 - 0.3 * hot(h)));
  h.hold = 1 - 0.12 * f - 0.03 * (fl + fr + rl + rr);
  h.pace = (1 - 0.26 * max(e, f)) * (1 - 0.3 * lame * lame) * (g >= NO_TOP ? 0.97 : 1);
  h.lame = lame;
  h.stop = 1 - 0.42 * h.brakes;
  h.sharp = 1 - 0.28 * h.steering;
  h.slow = 1 + 1.6 * g;
  h.lost = g >= NO_TOP ? 1 : 0;
  h.veer = 0.5 * (fr - fl) + 0.2 * (rr - rl);
  return h;
}
/** How much a blow of v m/s does. by: 'player', 'ram' (it drove into the player), 'wall', 'car', 'mate'; tough: how much of it counts */
export const force = (v, by, tough = 1) => max(0, v - (SHRUG[by] ?? 5)) * PER * (LESS[by] ?? 1) * tough;

/**
 * A blow of strength a (from `force`). f, r: where on the car, from its middle: 1 forward is the nose, 1 right its right door.
 * mine: the player dealt it. Returns true when the car is out through it.
 */
export function strike(h, a, f = 1, r = 0, mine = false) {
  if (!(a > 0) || h.out) return false;
  let more = a;
  if (h.wait > 0) more = a - h.peak;
  else {
    h.peak = 0;
    if (mine) h.hit++;
  }
  if (more <= 0) return false;
  h.peak = max(h.peak, a);
  h.wait = ONCE;
  const end = abs(f) >= abs(r),
    body = end ? (f < 0 ? 'rear' : 'front') : r < 0 ? 'left' : 'right',
    [skin, engine, frame, near, other] = INTO[end ? body : 'side'],
    deep = more * (1 + DEEPER * h[body]),
    F = f < 0 ? 'r' : 'f',
    R = r < 0 ? 'l' : 'r',
    level = end && abs(r) < 0.2; // square on: both wheels of that end alike
  const add = (k, n) => (h[k] = min(1, h[k] + n * (h.guard?.[k] ?? 1)));
  add(body, more * skin);
  add('engine', deep * engine);
  add('frame', deep * frame);
  add(F + R, deep * (level ? (near + other) / 2 : near));
  add(end ? F + (R === 'l' ? 'r' : 'l') : (F === 'f' ? 'r' : 'f') + R, deep * (level ? (near + other) / 2 : other));
  BEHIND[end ? body : 'side'].forEach((n, i) => add(PARTS[10 + i], deep * n));
  return judge(h);
}
/** Damage to a part by itself, without a blow: spikes, an engine lock. Returns true when the car is out through it */
export function wear(h, part, n, mine = false) {
  if (!h || h.out) return false;
  if (mine) h.hit++;
  for (const k of part === 'wheels' ? WHEELS : [part]) h[k] = min(1, h[k] + n * (h.guard?.[k] ?? 1));
  return judge(h);
}
function judge(h) {
  settle(h);
  return (h.out = health(h) <= 0);
}
/**
 * The player's own car (`camp.harm`): the same blows and parts. No single crash finishes a whole car. mortal: may this one put it out?
 *   false     no: no part goes past LEFT (first lessons, damage only shown)
 *   'last'    only a heavy crash into an engine or a frame that is already finished. Everything else leaves it limping
 *   'never'   it always limps on
 *   'any'     as with the police: engine, frame or two wheels gone and that is it
 */
export function bruise(h, v, f, r, mortal = false, tough = 1) {
  const { engine, frame } = h,
    a = min(MOST, force(v, 'own', tough));
  strike(h, a, f, r, true); // true: `hit` counts what the player's car takes here
  if (!mortal) return spare(h);
  if (mortal === 'any' || (mortal === 'last' && a >= HARD && ((engine >= BRINK && h.engine >= 1) || (frame >= BRINK && h.frame >= 1))))
    return h;
  return limp(h);
}
/** The same for a part by itself: spikes and engine locks used on the player. By themselves they finish a car only with 'any' */
export function sap(h, part, n, mortal = false) {
  wear(h, part, n, true);
  return !mortal ? spare(h) : mortal === 'any' ? h : limp(h);
}
function limp(h) {
  for (const k of PARTS) if (k !== 'front' && k !== 'rear' && k !== 'left' && k !== 'right') h[k] = min(BRINK, h[k]);
  h.out = false;
  return settle(h);
}
function spare(h) {
  for (const k of PARTS) h[k] = min(LEFT, h[k]);
  h.out = false;
  return settle(h);
}
/** Finished at once, whatever it was: something heavy came down on it */
export function crush(h) {
  for (const k of ['engine', 'frame', 'front', 'left', 'right']) h[k] = max(h[k], k === 'frame' ? 1 : 0.8);
  h.out = true;
  return settle(h);
}
/** Every step. load: how hard the engine works, 0 to 1. A holed radiator lets it run hot */
export const cool = (h, dt, load = 0.7, most = COOKED) => {
  if (h.wait > 0) h.wait -= dt;
  if (!(h.cooler > 0 || h.heat > 0) || h.out) return;
  const to = min(1, h.cooler * (0.3 + 0.95 * load));
  h.heat += (to - h.heat) * min(1, dt / (to > h.heat ? 14 : 7));
  if (h.heat < 0.001 && !h.cooler) h.heat = 0;
  if (h.engine < most) h.engine = min(most, h.engine + COOK * hot(h) * dt * (h.guard?.engine ?? 1));
  settle(h);
};
const calm = h => {
  h.slop = h.off = h.jerk = h.swerve = h.scuff = 0;
  h.bite = h.spark = 1;
  h.miss = h.slips = h.leak = h.flat = false;
};
// as good as chance and always the same for the same moment, so that a rewind gives the same drive
const roll = n => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
/**
 * What damage does to the player's own car while it is driven, every step before the drive. now: { v: m/s, steer, brake, load }.
 * faults: how strongly it is felt, 0 none, 1 standard. spread: do leaks and punctures get worse on the way? A whole car: nothing at all
 */
export function live(h, dt, now, faults = 1, spread = true) {
  calm(h);
  if (health(h) === 1 && !h.steering && !h.brakes && !h.gearbox && !h.front && !h.rear && !h.left && !h.right) {
    h.fade = h.rack = 0;
    return h;
  }
  const { steer, brake, load } = now,
    v = abs(now.v),
    fast = min(1, v / 30),
    side = max(-1, min(1, 3 * (h.fr - h.fl) + 0.8 * (h.right - h.left))); // the worse side of the car, + = right
  h.trip += dt;
  // a loose rack: the wheels follow only when the play is used up, and find the middle slowly
  const play = PLAY * h.steering * faults;
  h.rack = max(steer - play, min(steer + play, h.rack));
  if (abs(steer) < 0.03) h.rack -= h.rack * min(1, dt * 1.4);
  h.slop = play ? h.rack - steer : 0;
  h.off = 0.0028 * h.steering * side * faults;
  const bent = max(0, max(h.fl, h.fr) - 0.25) / 0.75;
  h.wob += dt * (9 + 0.4 * v);
  h.jerk = 0.006 * bent * faults * max(0, min(1, (v - 14) / 20)) * Math.sin(h.wob);
  // brakes: damaged ones get hot, and then do little
  const to = brake > 0.15 && v > 3 ? brake * h.brakes * fast : 0;
  h.fade = to ? min(1, h.fade + (to * dt) / 2.6) : max(0, h.fade - dt / 9);
  h.bite = 1 - 0.4 * h.fade * faults;
  h.swerve = 0.007 * side * brake * max(h.brakes, abs(h.fr - h.fl)) * fast * faults;
  h.scuff = (0.45 * h.front + 0.25 * h.rear + 0.15 * (h.left + h.right)) * faults;
  // the engine misses, the gears slip: short, and never twice in the same way
  if (load > 0.3 && !h.out) {
    h.miss = h.engine > 0.45 && roll(Math.floor(h.trip / 0.12)) < 0.3 * ((h.engine - 0.45) / 0.55) * faults;
    h.slips = h.gearbox > 0.5 && roll(Math.floor(h.trip / 0.4) + 700) < 0.2 * ((h.gearbox - 0.5) / 0.5) * faults;
    h.spark = (h.miss ? 0.2 : 1) * (h.slips ? 0.35 : 1);
  }
  h.leak = h.engine >= 0.5;
  for (const k of WHEELS) {
    if (h[k] < 0.45) continue;
    h.flat = true;
    if (spread && !h.out && h[k] < WORSE) h[k] = min(WORSE, h[k] + 0.004 * fast * dt * (h.guard?.[k] ?? 1));
  }
  if (spread && h.leak && !h.out && h.engine < WORSE) h.engine = min(WORSE, h.engine + 0.0022 * load * dt * (h.guard?.engine ?? 1));
  return settle(h);
}
/** The part that needs a mechanic most, or null for a sound car: what can put the car out comes first */
export function worst(h) {
  let k = null,
    most = 0.02;
  for (const p of PARTS) {
    const n = h[p] * (p === 'engine' || p === 'frame' ? 1.3 : p === 'front' || p === 'rear' || p === 'left' || p === 'right' ? 0.35 : 1);
    if (n > most) ((k = p), (most = n));
  }
  return k;
}
/** One part made good */
export function fix(h, part) {
  h[part] = 0;
  if (part === 'cooler') h.heat = 0;
  h.out = health({ ...h, out: false }) <= 0;
  return settle(h);
}
/** Every part a little better, n of a whole one: a skill, for a police car put out (js/perks.js `mend`). Returns whether anything was */
export function heal(h, n) {
  if (!(n > 0) || h.out || !PARTS.some(k => h[k] > 0)) return false;
  for (const k of PARTS) h[k] = max(0, h[k] - n);
  settle(h);
  return true;
}
/** One part made good in part: `share` of what is wrong with it */
export function ease(h, part, share) {
  h[part] *= 1 - share;
  return settle(h);
}
/** A wreck that limps on once more (js/perks.js `limp`): nothing in it worse than this */
export const LIMPS = 0.7;
export function revive(h) {
  limp(h);
  for (const k of PARTS) h[k] = min(LIMPS, h[k]);
  return settle(h);
}
/** On the tape of js/rewind.js. r: its Reel */
export function keep(r, h) {
  for (let i = 0; i < PARTS.length; i++) r.num(h, PARTS[i]);
  r.bool(h, 'out');
  r.num(h, 'hit');
  r.num(h, 'wait');
  r.num(h, 'peak');
  r.num(h, 'heat');
  r.num(h, 'fade');
  r.num(h, 'trip');
  r.num(h, 'wob');
  r.num(h, 'rack');
  if (r.back) settle(h);
}
