// Real health for police cars and racers: ten parts, each from 0 (whole) to 1 (gone). A blow damages what it lands on, a damaged part does
// something to the car, and a car is out when its engine or its frame is gone, or two of its wheels. No imports, no chance, no game: runs in
// Node too (tools/harm.mjs). A `harm` hangs on every Chaser of js/pursuit.js (police, runaways) and on every rival who can be damaged
// (js/takedown.js `mortal`). It is a flat object of numbers, so the tape of js/rewind.js can hold it, and a damage chart can draw it.
//
//   engine frame                 the motor, the chassis
//   front rear left right        the bodywork there. left and right are the car's own
//   fl fr rl rr                  the wheels
//   out                          true when the car is finished
//   hit                          goes up by one for each damaging blow of the player's
//   pull hold pace veer          what it does to the car, worked out from the parts by `settle`: engine power, grip, the speed it still dares
//                                (1 = all of it) and which way it drags (+ = right). A whole car has 1, 1, 1, 0 exactly
//   wait peak                    a blow lasts several steps and counts once
const { min, max, abs } = Math;

/** The ten parts, in the order a chart may list them */
export const PARTS = ['engine', 'frame', 'front', 'rear', 'left', 'right', 'fl', 'fr', 'rl', 'rr'];
const WHEELS = ['fl', 'fr', 'rl', 'rr'];

// ---------------------------------------------------------------- the balance
export const PER = 0.07, // of a part, for each m/s of a blow over what the metal shrugs off
  SHRUG = { player: 1.5, wall: 5, car: 5, ram: 6, mate: 6, own: 4 }, // m/s that do nothing, by who or what it was
  LESS = { mate: 0.4, ram: 0.6, own: 0.2 }, // of the blow that counts, from a colleague or when it did the ramming
  SLAM = 0.6, // shoved into a wall or a car by the player, on purpose: at least this much
  STOUT = 0.5, // of a blow that gets through to a rival in a race or a battle
  ONCE = 0.4, // seconds in which more of the same blow counts only by what it is harder
  DEEPER = 0.6, // how much more gets through where the bodywork is gone
  SPIKES = 0.3, // of every wheel, for a strip driven over
  LEFT = 0.7, // the most a part of the player's own car can lose where it cannot be wrecked
  CHASED = 0.4, // to your own car in free roam: the police ram again and again, and nobody mends it on the way
  RAM = 0.5, // of a blow that gets through to the police car you drive on a night patrol: ramming is its work
  MOST = 0.35, // the hardest single blow to the player's own car
  LOCK = 0.12; // of the engine, for an engine lock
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
  h.hit = h.wait = h.peak = 0;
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
/** What the parts do to the car */
export function settle(h) {
  const { engine: e, frame: f, fl, fr, rl, rr } = h,
    lame = max(fl, fr, rl, rr);
  h.pull = 1 - 0.55 * e;
  h.hold = 1 - 0.12 * f - 0.03 * (fl + fr + rl + rr);
  h.pace = (1 - 0.26 * max(e, f)) * (1 - 0.3 * lame * lame);
  h.lame = lame;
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
  const add = (k, n) => (h[k] = min(1, h[k] + n));
  add(body, more * skin);
  add('engine', deep * engine);
  add('frame', deep * frame);
  add(F + R, deep * (level ? (near + other) / 2 : near));
  add(end ? F + (R === 'l' ? 'r' : 'l') : (F === 'f' ? 'r' : 'f') + R, deep * (level ? (near + other) / 2 : other));
  return judge(h);
}
/** Damage to a part by itself, without a blow: spikes, an engine lock. Returns true when the car is out through it */
export function wear(h, part, n, mine = false) {
  if (!h || h.out) return false;
  if (mine) h.hit++;
  for (const k of part === 'wheels' ? WHEELS : [part]) h[k] = min(1, h[k] + n);
  return judge(h);
}
function judge(h) {
  settle(h);
  return (h.out = health(h) <= 0);
}
/**
 * The player's own car (`camp.harm`): the same blows and parts. No single crash finishes a whole car. mortal: this one may put it out (an
 * event or a battle, with full damage). Otherwise no part goes past LEFT and the car is never out.
 */
export function bruise(h, v, f, r, mortal = false, tough = 1) {
  strike(h, min(MOST, force(v, 'own', tough)), f, r, true); // true: `hit` counts what the player's car takes here
  return mortal ? h : spare(h);
}
/** The same for a part by itself: spikes and engine locks used on the player */
export function sap(h, part, n, mortal = false) {
  wear(h, part, n, true);
  return mortal ? h : spare(h);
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
/** Every step */
export const cool = (h, dt) => {
  if (h.wait > 0) h.wait -= dt;
};
/** On the tape of js/rewind.js. r: its Reel */
export function keep(r, h) {
  for (let i = 0; i < PARTS.length; i++) r.num(h, PARTS[i]);
  r.bool(h, 'out');
  r.num(h, 'hit');
  r.num(h, 'wait');
  r.num(h, 'peak');
  if (r.back) settle(h);
}
