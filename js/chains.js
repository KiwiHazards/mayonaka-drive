// The skill chain, rules only (Node too): what each move is worth to the multiplier, the five steps a chain climbs, and the moves that
// need somebody watching for more than one step: a gap between two cars, a weave, a slingshot, a slide along a wall or round a corner,
// a jump over a crest, a clean kilometre, the green train passed. js/campaign.js adds up (`feat`), js/chain-ui.js shows it.
// The moves here and the wider multiplier count in free roam only: every move fills the nitro, and races are balanced without them.

import { Tricks } from './tricks.js';

/** Moves that make a chain more varied. Two names on one line are one move. A new one goes at the end, 30 at most */
const KINDS = [
  ['Near miss', 'Near miss, head-on'],
  ['Drift'],
  ['Slipstream'],
  ['Wrong side'],
  ['Flat out'],
  ['Clean switch', 'Clean hold'],
  ['Clean hook'],
  ['One long slide'],
  ['By a whisker'],
  ['Between two cars'],
  ['Weave'],
  ['Slingshot'],
  ['Close to the wall'],
  ['Slide round the corner'],
  ['Airtime'],
  ['Clean kilometre'],
  ['Past the train'],
  // what the tail did: js/tricks.js
  ['Tail whip'],
  ['Fishtail'],
  ['Handbrake turn'],
  ['J-turn'],
  ['360'],
  ['720'],
  ['Donut'],
  ['Spinout save'],
  ['Sideways pass'],
];
const BIT = new Map(KINDS.flatMap((names, i) => names.map(n => [n, 1 << i])));
export const bitOf = name => BIT.get(name) || 0;
/** How many different moves a chain has had */
export function kindsOf(seen) {
  let n = 0;
  for (let x = seen | 0; x; x &= x - 1) n++;
  return n;
}
export const PLAIN = 6, // the most that many moves alone give
  TOP = 10; // and with variety
/** n: moves so far; kinds: how many different ones, 0 where variety does not count */
export const multOf = (n, kinds = 0) => Math.min(PLAIN, 1 + n * 0.5) + Math.min(TOP - PLAIN, Math.max(0, kinds - 1) * 0.5);

/** The steps of a chain, by what it would pay now in points */
export const TIERS = [
  { at: 0, name: '', jp: '' },
  { at: 1000, name: 'Warming up', jp: '暖機' },
  { at: 4000, name: 'In the flow', jp: '好調' },
  { at: 12000, name: 'On fire', jp: '絶好調' },
  { at: 30000, name: 'Untouchable', jp: '無敵' },
  { at: 80000, name: 'Legend', jp: '伝説' },
];
export function tierOf(total) {
  let i = TIERS.length - 1;
  while (i && !(total >= TIERS[i].at)) i--;
  return i;
}

export const NEAR = 1.15, // metres between two cars that make a near miss
  WHISKER = 0.4,
  ASKEW = 20, // degrees of slide in which a car is passed sideways
  BROAD = 3.3, // metres, as if it were straight: some two of them are left beside a car at that angle
  TWO = 0.6, // seconds between the two cars of a gap
  SWAY = 2.6, // seconds between two cars of a weave
  PASS = 2.5, // metres at which a car passed still belongs to it
  DRAFT = 0.8, // seconds behind somebody
  SLING = 2.6, // and after that to be past
  WALL = 1, // metres from the bodywork to the wall
  FLOWN = 0.35, // seconds in the air
  CORNER = 1.3, // seconds after the corner in which the slide still counts for it
  CLEAN = 1000,
  FAST = 25; // m/s below which nobody counts a clean kilometre
/** What a rewind takes back */
export const KEPT = [
  'side',
  'last',
  'ago',
  'sway',
  'swayT',
  'drafted',
  'drew',
  'wall',
  'slide',
  'turned',
  'rest',
  'clean',
  'gap',
  'trainT',
];

export class Moves {
  /** tell(name, points, once): js/campaign.js `feat` */
  constructor(tell) {
    this.tell = tell;
    this.passes = 0; // cars passed close, ever: js/chain-ui.js looks for a new one
    this.at = 0; // on which side the last one was, 1 right
    this.tricks = new Tricks(tell);
    this.reset();
  }
  reset() {
    this.side = this.last = this.sway = this.swayT = 0; // last: the side of the last car of a weave
    this.ago = this.drew = this.turned = this.trainT = 99; // long ago
    this.drafted = this.wall = this.slide = this.rest = this.clean = 0;
    this.gap = null;
    this.was = null; // the road a step ago
    this.tricks.reset();
  }
  /** Another car has gone by. side: 1 right of you, -1 left; gap: metres between the two; head: it came towards you; near: a near miss */
  pass(side, gap, head, near) {
    // a car that stands across the road is wide itself, so there is more room than for a near miss
    if (gap < BROAD && this.tricks.sharp > ASKEW) this.tell('Sideways pass', 350, true);
    if (near) {
      this.passes++;
      this.at = side;
      if (gap < WHISKER) this.tell('By a whisker', 150, true);
      if (this.side === -side && this.ago < TWO) {
        this.tell('Between two cars', 400, true);
        this.side = 0;
      } else this.side = side;
      this.ago = 0;
    }
    if (head || gap > PASS) return;
    if (this.drew < SLING) {
      this.tell('Slingshot', 250, true);
      this.drew = 9;
    }
    this.sway = this.swayT < SWAY && this.last === -side ? this.sway + 1 : 1;
    this.last = side;
    this.swayT = 0;
    if (this.sway >= 3) {
      this.tell('Weave', 350, true);
      this.sway = 0;
    }
  }
  /** In the air for t seconds, and down again on four wheels */
  flew(t) {
    if (t >= FLOWN) this.tell('Airtime', Math.round(Math.min(2, t) * 500), true);
  }
  /** Something was touched */
  touched() {
    this.clean = this.sway = this.side = 0;
    this.tricks.touched();
  }
  /**
   * q: v (m/s), deg (angle of the slide, 0 when it is none), room (metres between car and wall), draft (0 to 1), road, grid (a street
   * with corners), train (metres you are ahead of the green train beside you, or null),
   * car (the body, js/drive.js), gas and hand (what the driver does)
   */
  step(dt, q) {
    if (q.car) this.tricks.step(dt, q.car, q.gas, q.hand);
    this.ago += dt;
    this.swayT += dt;
    this.drew += dt;
    this.turned += dt;
    this.trainT += dt;
    this.rest = Math.max(0, this.rest - dt);
    // behind somebody, and out
    if (q.draft > 0.25) this.drafted += dt;
    else {
      if (this.drafted > DRAFT) this.drew = 0;
      this.drafted = 0;
    }
    const sliding = q.deg > 11 && q.v > 11;
    this.slide = sliding ? this.slide + dt : 0;
    this.wall = sliding && q.room < WALL ? this.wall + dt : 0;
    if (this.wall > 0.35) this.tell('Close to the wall', 90 * dt, false);
    if (this.was && this.was !== q.road && q.grid && !this.rest) this.turned = 0;
    this.was = q.road;
    if (this.turned < CORNER && this.slide > 0.6 && !this.rest) {
      this.turned = 9;
      this.rest = 4; // to and fro over one crossing is one corner
      this.tell('Slide round the corner', 350, true);
    }
    if (q.v < FAST) this.clean = 0;
    else if ((this.clean += q.v * dt) >= CLEAN) {
      this.clean -= CLEAN;
      this.tell('Clean kilometre', 300, true);
    }
    if (q.train == null) this.gap = null;
    else {
      if (q.train < -6) this.gap = q.train;
      else if (q.train > 16 && this.gap != null) {
        this.gap = null;
        if (this.trainT > 12) this.tell('Past the train', 800, true);
        this.trainT = 0;
      }
    }
  }
}
