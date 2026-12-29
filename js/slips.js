// Pink slips: the winner takes the other car. Rules, and the race itself. The money and cars move in one place only, Career.settle (js/career.js).
import { CAR_STATS, CLASSES, EVENTS, RIVALS, carValue, ownedParts, ratingOf, rivalsFor } from './career.js';
import { holds } from './cups.js';

export const CHAPTER = 2, // nobody asks before this
  QUIT_AFTER = 10; // seconds: before this, leaving calls the race off
/** The race: start spots on the loop (taken in turn), length, and how the rival drives. Set with tools/page/slips.js PART=rate */
export const RACE = {
  spots: [
    [0, 380],
    [1, 380],
    [2, 380],
  ],
  dist: 4200,
  skill: 0.83,
  // the engine of the rival's car beside yours, by the car you put up: they do not all race alike. Its grip is 0.02 more
  hand: {
    momo: 0.845,
    tsubame: 0.92,
    royale: 0.925,
    kagero: 0.975,
    suisei: 0.98,
    raiden: 0.91,
    gekko: 0.933,
    hakobi: 0.757,
    shirakaba: 0.95,
    shinkiro: 1,
  },
};

const rank = (id, parts) => CLASSES.indexOf(ratingOf(id, parts).class);
const owned = career => Object.keys(career.state.cars);

/** What this rival puts up: your own car if they hold one you have not tried for, else theirs, tuned for the chapter */
export function theirsFor(career, rivalId) {
  const held = career.state.slip?.lost.findLast(x => x.r === rivalId && !x.tried);
  if (held) return { car: held.car, kept: held.kept, back: true };
  const { car, look } = RIVALS[rivalId],
    parts = career.rivalParts();
  const fitted = Object.entries(look).filter(([k, v]) => k !== 'paint' && v);
  return { car, kept: { parts, look: { ...look }, owned: fitted.map(([k, v]) => k + v) }, back: false };
}
/** The story event that only this car can enter, or null. Events of earlier chapters and this one with no medal yet, waiting on fans included; street races gate nothing and are left out */
export function onlyCarFor(career, carId) {
  const chapter = career.chapter(),
    fits = (id, e) => !e.cls || rank(id, {}) <= CLASSES.indexOf(e.cls); // on factory parts, which can always go back on
  return (
    EVENTS.find(
      e =>
        !e.city &&
        e.type !== 'train' && // needed for nothing: it holds no car back
        !e.open &&
        !e.season &&
        !e.only &&
        e.chapter <= chapter &&
        !career.state.done[e.id] &&
        fits(carId, e) &&
        !owned(career).some(id => id !== carId && fits(id, e)),
    ) || null
  );
}
/** May this car be put up against this rival? */
export function canStake(career, rivalId, carId) {
  const car = career.state.cars[carId],
    no = why => ({ ok: false, why });
  if (!car) return no('You do not own it');
  if (owned(career).length < 2) return no('Your only car stays with you');
  if (holds(career.state, carId)) return no('In a night cup until it is over');
  if (CAR_STATS[carId].myth) return no('Nobody would dare take this one');
  if (CAR_STATS[carId].find) return no('You found this one, so it stays with you'); // a find is told apart by being yours, see cleanFinds
  const only = onlyCarFor(career, carId);
  if (only) return no(`Your only car for ${only.name}`);
  const t = theirsFor(career, rivalId),
    cls = Math.min(CLASSES.indexOf('S'), rank(t.car, t.kept.parts)), // S is good enough for a class X car
    least = carValue(t.car, ownedParts(t.kept)) / 2;
  // a rival giving your own car back does not mind the class
  if (!t.back && rank(carId, car.parts) < cls) return no(`They want class ${CLASSES[cls]} or better`);
  if (carValue(carId, ownedParts(car)) < least) return no(`They want a car worth ¥${Math.round(least).toLocaleString('en-US')} or more`);
  return { ok: true };
}
/** Rivals who are in the mood to ask: two of those about, changing as you drive */
export function willing(career) {
  const s = career.state.slip,
    list = rivalsFor(career.chapter()).filter(r => !s?.won.includes(r) && !s?.lost.some(x => x.r === r));
  if (!list.length) return [];
  const i = (s ? s.won.length + s.lost.length : 0) + Math.floor(career.state.stats.km / 10); // a race called off changes nobody's mind
  return [...new Set([list[i % list.length], list[(i + (list.length >> 1)) % list.length]])];
}
/** null, 'new' for their car against yours, or 'back' for the chance to win yours back (once for each car) */
export function offerKind(career, rivalId) {
  const s = career.state.slip;
  if (!Object.hasOwn(RIVALS, rivalId) || career.chapter() < CHAPTER || owned(career).length < 2) return null;
  if (s?.stake || s?.prize || career.state.stats.km < (s?.after || 0)) return null;
  const back = s?.lost.some(x => x.r === rivalId && !x.tried);
  if (!back && !willing(career).includes(rivalId)) return null;
  if (!owned(career).some(id => canStake(career, rivalId, id).ok)) return null;
  return back ? 'back' : 'new';
}
/** Everything the stake card shows */
export function card(career, rivalId) {
  const t = theirsFor(career, rivalId),
    of = (id, c) => ({ car: id, parts: c.parts, class: ratingOf(id, c.parts), value: carValue(id, ownedParts(c)) });
  return {
    rival: RIVALS[rivalId],
    back: t.back,
    theirs: of(t.car, t.kept),
    owns: !!career.state.cars[t.car],
    mine: owned(career).map(id => ({ ...of(id, career.state.cars[id]), ...canStake(career, rivalId, id) })),
  };
}
/** The race as an event made on the fly. It is never in EVENTS, so it has no medal and no retry */
export function raceFor(rivalId, n) {
  const [di, s] = RACE.spots[n % RACE.spots.length];
  return {
    id: 'slip',
    slip: true,
    type: 'duel',
    chapter: 3, // how hard the rival presses, the same for every player
    name: 'Pink slips',
    jp: '車検証勝負',
    rivals: [rivalId],
    di,
    s,
    dist: RACE.dist,
    cls: null,
    closed: true, // no traffic: nothing but the two of you decides who loses a car
    traffic: 0,
    rain: false,
    skill: RACE.skill,
  };
}

/** C is the Campaign */
export class Slips {
  constructor(C) {
    this.C = C;
    this.running = 0; // the number of the stake being raced, or 0
    this.out = null;
    C.meet?.offers.push({
      id: 'slips',
      label: r => (offerKind(C.career, r) === 'back' ? 'Win back your car' : 'Pink slips'),
      when: r => this.offer(r),
      go: r => C.E.slipCard(r),
    });
    // closing or reloading the page is leaving. A page that crashes never gets here, so it never loses a car
    globalThis.addEventListener?.('pagehide', () => this.mark(true));
    globalThis.addEventListener?.('pageshow', () => this.mark(false));
  }
  get stake() {
    const s = this.C.career.state.slip?.stake;
    return this.running && s?.n === this.running ? s : null;
  }
  get on() {
    return !!this.stake;
  }
  /** Would leaving now lose the car? */
  get live() {
    return !!this.stake?.live;
  }
  /** Is there a slip race to be had from this rival? */
  offer(rivalId) {
    return !!offerKind(this.C.career, rivalId);
  }
  /** Write the stake to the save, then line up. False if it is not allowed */
  start(rivalId, carId) {
    const C = this.C,
      c = C.career;
    if (C.battle.on || !['roam', 'show'].includes(C.mode) || !this.offer(rivalId) || !canStake(c, rivalId, carId).ok) return false;
    c.select(carId);
    const n = c.stake(rivalId, carId, theirsFor(c, rivalId));
    if (!n) return false;
    C.save();
    C.start(raceFor(rivalId, n));
    this.running = n;
    return true;
  }
  /** The rival's car is matched to yours: what is left is the driving */
  tune(spec, me, own) {
    const hand = RACE.hand[this.C.career.state.current];
    spec.power = (me.power / me.mass) * own.mass * hand;
    spec.grip = me.grip * (hand + 0.02);
    spec.aero = me.aero;
    spec.brake = me.brake;
    const top = me.gears.at(-1) / own.gears.at(-1);
    spec.gears = own.gears.map(g => g * top);
  }
  step() {
    const s = this.stake;
    if (s && !s.live && this.C.mode === 'run' && this.C.time >= QUIT_AFTER) {
      s.live = 1;
      this.C.save();
    }
  }
  mark(leaving) {
    const s = this.stake;
    if (!s?.live) return;
    if (leaving) s.left = 1;
    else delete s.left;
    this.C.save();
    this.C.E.flush?.();
  }
  /** The race is over: move the cars now, before anything else can happen */
  finish(won) {
    const s = this.stake;
    this.running = 0;
    this.out = s && this.C.career.settle(s.n, won ? 'win' : 'lose');
    this.C.save();
    return this.out;
  }
  /** The race was left: quit, title, or anything else that clears the road */
  left() {
    const s = this.stake;
    this.running = 0;
    if (!s) return;
    const out = this.C.career.settle(s.n, s.live ? 'lose' : 'void');
    this.C.save();
    const lost = out?.outcome === 'lose';
    this.C.E.pop(
      lost ? `${RIVALS[out.r].name} takes your ${CAR_STATS[out.mine].name}` : 'Called off. Both cars stay put.',
      lost ? 'bad' : 'warn',
    );
  }
  /** The whole save was swapped under a running race: stop it */
  replaced() {
    if (this.running && !this.stake) {
      this.running = 0;
      this.C.roam();
    }
  }
  /** A line to show once, if a race left behind was settled as the save was loaded */
  news() {
    const n = this.C.career.slipNews;
    this.C.career.slipNews = null;
    return n ? `You left the slip race. ${RIVALS[n.r].name} has your ${CAR_STATS[n.mine].name} now.` : null;
  }
}
