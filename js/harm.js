// Real health for police cars and racers: eighteen parts, each from 0 (whole) to 1 (gone). A blow damages what it lands on, a damaged part does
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
//   damper shaft tank wires      suspension, driveline, fuel tank, wiring: only the player's own car feels these (`live`)
//   heat                         0 cool to 1 boiling, no part: it goes by itself when the radiator is whole
//   kin                          the seams the player has filled (js/kintsugi.js `effects`), or none: only ever on `camp.harm`, never on the tape
//   guard                        a car's own protection (js/guard.js): how much of a blow reaches each part, or none. Not damage, never on the tape
//   plate                        how a car built to be hit takes a blow (js/guard.js `armourOf`), or none: like `kin`, never on the tape
//   gear                         what is on board to live with the damage (js/guard.js `gear`), or none: like `kin`, never on the tape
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
//   dark drip                    the electrics are cut out this moment, the tank is leaking
//   fire blaze lit               how big the fire is, seconds it has burnt, how bad the tank was at the last one
//   kits patch patchP            repair kits used, seconds the one in use still needs, and the part it is for (its place in PARTS)
//   calm agains winds            seconds since a blow, and how often a wrecking crash was survived and the second wind has come
const { min, max, abs } = Math;

/** The parts, in the order a chart may list them. From the radiator on, none puts a car out by itself. New ones go at the end */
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
  'damper',
  'shaft',
  'tank',
  'wires',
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
  damper: ['Suspension', '足回り'],
  shaft: ['Driveline', '駆動系'],
  tank: ['Fuel tank', '燃料タンク'],
  wires: ['Wiring', '電装'],
};
const WHEELS = ['fl', 'fr', 'rl', 'rr'],
  BODY = ['front', 'rear', 'left', 'right'],
  WORK = PARTS.filter(p => !BODY.includes(p));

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
  WORSE = 0.8, // how far a leak or a puncture goes by itself
  FIRE = 0.5, // of the tank and of the engine gone: with the gas on it catches fire
  AGAIN = 0.12, // more of the tank gone than at the last fire, before there is another
  BURN = 14, // seconds a fire lasts by itself
  SOOT = 0.016, // of the engine a second, in a full fire. The wiring loses more
  KIT = { time: 2.5, to: 0.3, from: 0.4 }; // a repair kit: seconds it takes, what is left of the damage, and how bad a part must be for it
// what lies behind the bodywork and takes its share too: [radiator, gearbox, brakes, steering, suspension, driveline, fuel tank, wiring]
const BEHIND = {
  front: [0.95, 0.1, 0.25, 0.45, 0.3, 0.1, 0, 0.55],
  rear: [0, 0.75, 0.25, 0, 0.3, 0.45, 0.7, 0.1],
  side: [0.1, 0.25, 0.45, 0.4, 0.55, 0.25, 0.35, 0.2],
};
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
  h.fire = h.blaze = h.lit = h.calm = h.agains = h.winds = 0;
  h.kits = h.patch = h.patchP = 0;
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
  const { engine: e, frame: f, fl, fr, rl, rr, gearbox: g, kin, gear } = h,
    lame = max(fl, fr, rl, rr);
  h.pull = max(kin?.floor ?? 0.42, (1 - 0.55 * e) * (1 - 0.1 * g) * (1 - 0.3 * hot(h)));
  h.hold = 1 - 0.12 * f - 0.03 * (fl + fr + rl + rr);
  if (kin?.keel != null) h.hold = 1 - (1 - h.hold) * kin.keel;
  h.lost = g >= NO_TOP && !gear?.top ? 1 : 0;
  h.pace = (1 - 0.26 * max(e, f)) * (1 - 0.3 * lame * lame) * (h.lost ? 0.97 : 1);
  h.lame = lame * (kin?.rim ?? 1) * (gear?.rim ?? 1);
  h.stop = 1 - 0.42 * h.brakes;
  h.sharp = 1 - 0.28 * h.steering;
  h.slow = 1 + 1.6 * g;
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
    deep = more * (1 + DEEPER * (h.kin?.deeper ?? 1) * h[body]),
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
  const { engine, frame, kin, plate } = h,
    flank = abs(r) > abs(f),
    there = (flank ? plate?.side : f < 0 ? plate?.tail : plate?.nose) ?? 1, // armour where it landed
    a = min(
      MOST * (kin?.most ?? 1) * (plate?.most ?? 1),
      force(v - (kin?.skin || 0) - (plate?.skin || 0), 'own', tough * (flank ? (kin?.side ?? 1) : 1) * there),
    );
  strike(h, a, f, r, true); // true: `hit` counts what the player's car takes here
  if (!mortal) return spare(h);
  if (wind(h)) return h;
  if (mortal === 'any' ? h.out : mortal === 'last' && a >= HARD && ((engine >= BRINK && h.engine >= 1) || (frame >= BRINK && h.frame >= 1)))
    return again(h);
  return mortal === 'any' ? h : limp(h);
}
/** The same for a part by itself: spikes and engine locks used on the player. By themselves they finish a car only with 'any' */
export function sap(h, part, n, mortal = false) {
  wear(h, part, n, true);
  if (!mortal) return spare(h);
  if (wind(h)) return h;
  return mortal !== 'any' ? limp(h) : h.out ? again(h) : h;
}
/** Second wind: the first time it is nearly finished, the working parts come back to half. True if it came */
function wind(h) {
  if (!(h.kin?.wind > h.winds) || health(h) >= 0.25) return false;
  h.winds++;
  for (const k of WORK) h[k] = min(0.5, h[k]);
  h.out = false;
  settle(h);
  return true;
}
/** Once more: the crash that would have been the end is not */
function again(h) {
  if (!(h.kin?.again > h.agains)) return h;
  h.agains++;
  for (const k of ['engine', 'frame', ...WHEELS]) h[k] = min(0.8, h[k]);
  return limp(h);
}
function limp(h) {
  for (const k of WORK) h[k] = min(BRINK, h[k]);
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
  const slow = h.gear?.heat ?? 1;
  h.heat += (to - h.heat) * min(1, to > h.heat ? (dt / 14) * (h.kin?.heat ?? 1) * slow : dt / 7 / slow);
  if (h.heat < 0.001 && !h.cooler) h.heat = 0;
  if (h.engine < most && h.kin?.heat == null) h.engine = min(most, h.engine + COOK * hot(h) * dt * (h.guard?.engine ?? 1));
  settle(h);
};
const calm = h => {
  h.slop = h.off = h.jerk = h.swerve = h.scuff = 0;
  h.bite = h.spark = 1;
  h.miss = h.slips = h.leak = h.flat = h.dark = h.drip = false;
};
// as good as chance and always the same for the same moment, so that a rewind gives the same drive
const roll = n => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
/**
 * What damage does to the player's own car while it is driven, every step before the drive. now: { v: m/s, steer, brake, load, side: sideways g }.
 * faults: how strongly it is felt, 0 none, 1 standard. spread: do leaks and punctures get worse on the way? A whole car: nothing at all
 */
export function live(h, dt, now, faults = 1, spread = true) {
  calm(h);
  if (h.patch > 0) patching(h, dt);
  if (PARTS.every(k => k === 'cooler' || !h[k])) {
    h.fade = h.rack = h.fire = h.blaze = h.lit = 0;
    return h;
  }
  const { steer, brake, load } = now,
    { kin, gear } = h,
    firm = (kin?.play ?? 1) * (gear?.play ?? 1),
    sure = gear?.miss ?? 1, // how often the engine, the gears and the wiring still fail
    press = (kin?.fade ?? 1) * (gear?.fade ?? 1),
    v = abs(now.v),
    fast = min(1, v / 30),
    side = max(-1, min(1, 3 * (h.fr - h.fl) + 0.8 * (h.right - h.left))); // the worse side of the car, + = right
  h.trip += dt;
  h.calm = h.wait > 0 ? 0 : h.calm + dt;
  // a loose rack: the wheels follow only when the play is used up, and find the middle slowly
  const play = PLAY * h.steering * faults * firm;
  h.rack = max(steer - play, min(steer + play, h.rack));
  if (abs(steer) < 0.03) h.rack -= h.rack * min(1, dt * 1.4);
  h.slop = play ? h.rack - steer : 0;
  h.off = 0.0028 * h.steering * side * faults * firm;
  const bent = max(0, max(h.fl, h.fr) - 0.25) / 0.75;
  h.wob += dt * (9 + 0.4 * v);
  h.jerk = 0.006 * bent * faults * firm * max(0, min(1, (v - 14) / 20)) * Math.sin(h.wob);
  if (h.shaft) h.jerk += 0.0022 * h.shaft * faults * firm * max(0, min(1, (v - 30) / 25)) * Math.sin(h.wob * 1.7); // a bent shaft hums at speed
  // brakes: damaged ones get hot, and then do little
  const to = brake > 0.15 && v > 3 ? brake * h.brakes * fast : 0;
  h.fade = to ? min(1, h.fade + ((to * dt) / 2.6) * press) : max(0, h.fade - (dt / 9) * (gear?.air ?? 1));
  h.bite = 1 - 0.4 * h.fade * faults;
  h.swerve =
    (0.007 * brake * max(h.brakes, abs(h.fr - h.fl)) * (kin?.fade ?? 1) + 0.003 * h.shaft * load) *
    side *
    fast *
    faults *
    (gear?.play ?? 1);
  h.scuff = (0.45 * h.front + 0.25 * h.rear + 0.15 * (h.left + h.right)) * faults;
  // the engine misses, the gears slip: short, and never twice in the same way
  if (load > 0.3 && !h.out) {
    h.miss = h.engine > 0.45 && roll(Math.floor(h.trip / 0.12)) < 0.3 * ((h.engine - 0.45) / 0.55) * faults * (kin?.miss ?? 1) * sure;
    h.slips = h.gearbox > 0.5 && roll(Math.floor(h.trip / 0.4) + 700) < 0.2 * ((h.gearbox - 0.5) / 0.5) * faults * sure;
    // the wiring cuts out for a moment, a bent shaft eats power, and a holed tank runs the pump dry in a hard corner
    h.dark = h.wires > 0.3 && roll(Math.floor(h.trip / 0.3) + 1400) < 0.12 * ((h.wires - 0.3) / 0.7) * faults * (kin?.miss ?? 1) * sure;
    const dry = h.tank > 0.25 ? 0.6 * ((h.tank - 0.25) / 0.75) * max(0, min(1, (abs(now.side || 0) - 0.5) / 0.4)) * (gear?.dry ?? 1) : 0;
    h.spark = (h.miss ? 0.2 : 1) * (h.slips ? 0.35 : 1) * (h.dark ? 0.25 : 1) * max(0.2, 1 - (0.18 * h.shaft + dry) * faults);
  }
  h.drip = h.tank > 0.3;
  if (!h.out) burn(h, dt, load, faults, spread);
  h.leak = h.engine >= 0.5;
  for (const k of WHEELS) {
    if (h[k] < 0.45) continue;
    h.flat = true;
    if (kin?.seal) h[k] < WORSE && (h[k] -= 0.008 * dt);
    else if (spread && !h.out && h[k] < WORSE) h[k] = min(WORSE, h[k] + 0.004 * fast * dt * (h.guard?.[k] ?? 1) * (gear?.flat ?? 1));
  }
  if (spread && h.leak && !kin?.oil && !h.out && h.engine < WORSE)
    h.engine = min(WORSE, h.engine + 0.0022 * load * dt * (h.guard?.engine ?? 1) * (gear?.oil ?? 1));
  if (kin && !h.out) mend(h, dt, v);
  settle(h);
  // tired dampers: the tyres skip, more the faster it goes
  if (h.damper)
    h.hold *= 1 - 0.11 * h.damper * fast * faults * (kin?.keel ?? 1) * (gear?.float ?? 1) * (0.5 + 0.5 * Math.sin(h.trip * 7.4));
  return h;
}
/** Fuel on a broken engine. Off the gas it goes out in seconds, else it burns until there is nothing left to burn */
function burn(h, dt, load, faults, spread) {
  if (!(h.fire > 0)) {
    if (!(spread && faults > 0 && load > 0.3 && h.tank >= FIRE && h.engine >= FIRE && h.tank >= h.lit + AGAIN)) return;
    h.lit = h.tank;
    h.blaze = 0;
    h.fire = 0.05;
  }
  h.blaze += dt;
  h.fire =
    h.kin?.bottle && h.blaze > 0.4
      ? h.fire - dt
      : load < 0.15 || h.blaze > BURN * (h.gear?.valve ?? 1)
        ? h.fire - dt * 0.4
        : min(1, h.fire + dt / 4);
  if (h.fire <= 0) return void (h.fire = h.blaze = 0);
  const n = SOOT * h.fire * faults * dt;
  if (h.engine < COOKED) h.engine = min(COOKED, h.engine + n * (h.guard?.engine ?? 1));
  if (h.wires < COOKED) h.wires = min(COOKED, h.wires + 1.5 * n * (h.guard?.wires ?? 1));
  if (h.front < COOKED) h.front = min(COOKED, h.front + 0.6 * n);
}
/** Clean driving mends: the bodywork is taped up, and the worst working part comes back a little */
function mend(h, dt, v) {
  if (h.calm < 8 || v < 22 || h.fire > 0) return;
  if (h.kin.tape) for (const k of BODY) if (h[k] > 0.5) h[k] = max(0.5, h[k] - 0.03 * dt);
  if (!h.kin.mend) return;
  let k = null;
  for (const p of WORK) if (h[p] > (k ? h[k] : 0.4)) k = p;
  if (k) h[k] = max(0.4, h[k] - 0.015 * dt);
}
/** The part a repair kit would be used on now, or null: none on board or none left, one in use, or nothing bad enough */
export function patchable(h) {
  if (!(h.gear?.kits > h.kits) || h.patch > 0 || h.out) return null;
  let k = null,
    most = 0;
  for (const p of WORK) {
    const n = h[p] * (p === 'engine' || p === 'frame' ? 1.3 : 1); // what can put the car out comes first
    if (h[p] >= KIT.from && n > most) ((k = p), (most = n));
  }
  return k;
}
/** Use one. Returns the part, or null. The work itself is done by `live`, while you drive */
export function patch(h) {
  const k = patchable(h);
  if (!k) return null;
  h.kits++;
  h.patchP = PARTS.indexOf(k);
  h.patch = KIT.time;
  return k;
}
function patching(h, dt) {
  const k = PARTS[h.patchP];
  if (h.out) return void (h.patch = 0);
  if (h[k] > KIT.to) h[k] = KIT.to + (h[k] - KIT.to) * max(0, 1 - dt / h.patch); // evenly, and there when the time is up
  if (k === 'tank') h.lit = min(h.lit, h.tank);
  h.patch = max(0, h.patch - dt);
  settle(h);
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
  if (part === 'tank') h.fire = h.blaze = h.lit = 0;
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
/** On the tape of js/rewind.js. r: its Reel; own: the player's own car, which has more */
export function keep(r, h, own) {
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
  if (own) for (const k of ['fire', 'blaze', 'lit', 'calm', 'agains', 'winds', 'kits', 'patch', 'patchP']) r.num(h, k);
  if (r.back) settle(h);
}
