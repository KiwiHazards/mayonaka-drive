// The gutter trick (溝走り), only on Tsukimi Pass: some bends have an open drain along the inside edge. Set the inside wheels in it
// with little angle and the car is held on a tighter line, up to a limit, so it takes the bend about 8 % faster. Ask more than
// that, or hold on past its end, and it lets go with a jolt. Data and rules only (Node too, tools/gutter.mjs); it works on the car
// from outside, after each physics step, so js/drive.js knows nothing of it. Its look: js/districts/gutter.js.
import { clamp } from './kit.js';
import { half, HAIRPINS, PASS } from './passroad.js';

/** The six hairpins. from and to in metres along the pass (the channel itself), side: the inside of the bend, -1 left or 1
 *  right going up */
export const GUTTERS = HAIRPINS.map(([, side, a, b]) => ({ from: a, to: b, side }));
/** The channel: how wide it is, and how far in from the road's edge its middle lies */
export const WIDE = 0.72,
  EDGE = 0.75;
/** Extra cornering the channel can give, as a share of the tyres' own. A bend's speed goes with its root: about 8 % */
export const HOLD = 0.135;
const G = 9.81,
  SLOW = 7, // m/s: under this a gutter is only a gutter
  IN = 0.65, // how far short of the channel's middle the wheels still find it
  OUT = 0.85, // and how far pushed out of it before they are gone
  PULL = 0.3, // share of the hold in use from which letting go is felt
  FELT = 0.2, // seconds of hard pull before there is a jolt to speak of: a car that only brushed it gets none
  CLEAN = 0.6, // seconds hooked for a clean one
  END = 8, // metres before the end from which giving up the hold is leaving the bend
  EASE = 0.22, // seconds of a straight wheel that give it up: a key may be tapped
  LATE = 0.32; // lock still on where the channel stops, from which leaving is late

/** The bend whose channel is beside s, or -1 */
export const at = s => GUTTERS.findIndex(g => s >= g.from - 3 && s <= g.to + 3);
/** The place across the road where a car of this width has its inside wheels in the channel */
export const seat = (s, side, width) => side * (half(s, side) - EDGE - width / 2 + 0.11);

/** One car's hold on the channel. All numbers, so that rewind can take them back (NUMS) */
export class Hook {
  constructor() {
    this.reset();
  }
  reset() {
    this.i = -1; // the bend hooked, or -1
    this.near = 0; // seconds with the wheels there, not yet hooked
    this.t = 0; // seconds hooked, this time
    this.got = 0; // seconds hooked in the bend as a whole: taps of a key may let go and take hold again
    this.bend = -1; // the bend `got` belongs to
    this.ease = 0; // seconds the wheel has been straight
    this.lock = 0; // the wheel turned into the bend, smoothed: taps of a key count for what they add up to
    this.work = 0; // seconds of hard pull
    this.pull = 0; // share of the hold in use now
    this.level = 0; // 0 out .. 1 in, eased: for the lean and the sound
    this.dir = 0; // which way the car leans, -1 to 1: + into a right-hand turn as the driver sees it
    this.used = -1; // a bend paid or spoiled, until the car has left it
    this.out = 0; // what just happened: 1 clean, 2 too fast, 3 too late
  }
  /** Let go. how: 0 quietly, 2 too fast, 3 too late */
  let(how) {
    if (how && this.work < FELT) how = 0; // never really held: nothing to feel
    if (how) {
      this.out = how;
      this.used = this.i;
      this.got = 0;
    }
    this.i = -1;
    this.t = this.work = this.pull = this.near = this.ease = 0;
  }
  /** A clean one is counted as the bend is left, or as the hold is given up near its end */
  pay() {
    if (this.got >= CLEAN && this.used !== this.bend && !this.out) {
      this.out = 1;
      this.used = this.bend;
    }
    this.got = 0;
  }
  /** How far the body leans in with its inside wheels down, in radians: + to the left */
  get lean() {
    return this.dir * this.level * 0.06;
  }
  /** After one physics step of dt. inp: hand. wet: 0 to 1 */
  step(b, dt, inp, wet) {
    this.level += ((this.i >= 0 ? 1 : 0) - this.level) * Math.min(1, dt * (this.i >= 0 ? 14 : 7));
    const n = at(b.s);
    if (n !== this.bend) {
      if (this.i >= 0) this.let(0);
      this.pay();
      this.bend = n;
      this.used = -1;
    }
    const held = this.i >= 0,
      g = GUTTERS[held ? this.i : n];
    if (!g) return void (this.near = 0);
    const vs = b.along(),
      way = vs >= 0 ? 1 : -1, // up the mountain or down it
      side = g.side,
      into = b.steer * side * way, // + = the wheel is turned into the bend
      want = seat(b.s, side, b.width),
      off = side * (b.lat - want), // + = further in than the channel's middle
      past = way > 0 ? b.s - g.to : g.from - b.s,
      straight = Math.abs(b.beta) < 0.23 && Math.abs(Math.atan2(Math.sin(b.psi), Math.abs(Math.cos(b.psi)))) < 0.5,
      sound = !inp.hand && !b.rev && Math.abs(vs) > SLOW && straight;
    if (!held) {
      if (past > -END) this.pay();
      this.near = sound && n !== this.used && into > 0.08 && off > -IN && past < -6 ? this.near + dt : 0;
      if (this.near > 0.07) {
        this.i = n;
        this.lock = into;
        this.dir = side * way;
      }
      return;
    }
    this.t += dt;
    this.lock += (into - this.lock) * Math.min(1, dt * 5);
    this.got += dt;
    // where the channel stops: still pulling on the wheel is too late, a wheel already unwinding is clean
    if (past > 0) return this.let(this.lock > LATE && into > 0.15 ? 3 : 0);
    if (!sound) return this.let(0);
    this.ease = into < 0.03 ? this.ease + dt : 0;
    if (into < -0.2 || this.ease > EASE) return this.let(0); // steered out of it
    if (off < -OUT) return this.let(into > 0.25 ? 2 : 0);
    // pull the car's path back towards the channel: the whole car is turned a little, so the tyres notice nothing
    const hold = HOLD * b.spec.grip * G * (1 - 0.2 * wet),
      inward = side * b.across(),
      // the channel has two walls: it keeps the wheel from going further in as well
      need = clamp(-off * 3 - inward * 1.4 + 0.25 * into, -0.8, 1);
    this.pull = Math.max(0, need);
    if (this.pull > 0.85) this.work += dt;
    b.psi += (side * need * hold * dt) / vs;
  }
  /** The car has touched something: no clean one, and nothing more to add to it */
  spoil() {
    if (this.i < 0 && !this.got) return;
    this.let(0);
    this.got = 0;
    this.used = this.bend;
  }
  /** The jolt of letting go: a little speed lost and a twitch towards the outside */
  jolt(b) {
    b.u *= 0.96;
    b.r -= this.dir * 0.4;
    b.w += this.dir * 0.3;
  }
}
/** What the drive does with what has happened, once a frame. camp: the campaign */
export function tell(camp, dt) {
  const h = camp.gutter,
    b = camp.body,
    { P, rig, pop } = camp.E;
  if (camp.E.S.di !== PASS) return h.i >= 0 || h.level > 0 ? h.reset() : undefined;
  if (h.i >= 0 && b.speed > SLOW) P.sfx?.('gutter', clamp(b.speed / 30, 0.4, 1));
  const how = h.out;
  if (!how) return;
  h.out = 0;
  if (camp.mode === 'done') return;
  if (how === 1) {
    camp.feat('Clean hook', 250, true);
    if (!camp.job?.patrol) camp.tale.hooks++;
    return;
  }
  h.jolt(b);
  pop(how === 2 ? 'Too fast for the gutter' : 'Left the gutter too late', 'bad');
  P.sfx?.('hit', 0.3);
  rig.shake = Math.max(rig.shake, 0.3);
  if (camp.ev?.type === 'tofu') camp.jolt(3);
}
/** What Haruka says about it, once, after her duel on the pass (menu.js) */
export const LESSON = {
  who: 'haruka',
  lines:
    'You saw the drains inside the hairpins? Drop your inside wheels in, no slide, and let the road hold you. ' +
    'Ask too much and it throws you out. Straighten the wheel before the iron bars.',
};
/** What rewind.js keeps */
export const NUMS = ['i', 'near', 't', 'got', 'bend', 'ease', 'lock', 'work', 'pull', 'level', 'dir', 'used', 'out'];
