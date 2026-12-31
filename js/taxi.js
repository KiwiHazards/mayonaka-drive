// Night taxi: the places, the moods and their rules, what a ride measures, what it pays and what the save keeps.
// Pure data and rules, no DOM and no three.js, so career.js can use it and Node can test it (tools/taxi.mjs).
// In the game: taxi-ui.js. Words: taxi-lines.js.
import { REGULARS } from './taxi-lines.js';
import { recordOf } from './carlist.js';

export { REGULARS };
export const FROM = 2; // the chapter passengers first wave in

const place = (id, road, s, name) => ({ id, road, s, name });
/** Kerbs where people wait and get out. Clear of event lights, shops and crossings (tools/taxi.mjs) */
export const PLACES = [
  place('noodles', 'roppongi', 590, 'the noodle cart'),
  place('pharmacy', 'roppongi', 1010, 'the all-night pharmacy'),
  place('phone', 'roppongi', 1315, 'the blue phone box'),
  place('laundry', 'roppongi', 1760, 'the coin laundry'),
  place('flowers', 'chuo', 190, 'the flower stall'),
  place('clock', 'chuo', 440, 'the pawn shop clock'),
  place('arcade', 'chuo', 665, 'the shopping arcade'),
  place('bath', 'hakusan', 180, 'the bathhouse'),
  place('books', 'hakusan', 440, 'the old bookshop'),
  place('billiards', 'hakusan', 650, 'the billiard hall'),
  place('school', 'showa', 190, 'the primary school'),
  place('market', 'showa', 600, 'the market gate'),
  place('toys', 'kuramae', 90, 'the toy wholesaler'),
  place('clinic', 'kuramae', 560, 'the night clinic'),
  place('curry', 'yasukuni', 610, 'the curry counter'),
  place('radio', 'yasukuni', 990, 'the radio building'),
  place('cinema', 'harumi', 200, 'the cinema steps'),
  place('bank', 'harumi', 440, 'the bank lions'),
  place('hall', 'harumi', 680, 'the recital hall'),
  place('karaoke', 'sotobori', 150, 'the karaoke tower'),
  place('bakery', 'sotobori', 320, 'the bakery'),
  place('bench', 'sotobori', 650, 'the moat bench'),
  place('fountain', 'hibiya', 560, 'the fountain gate'),
  place('hotel', 'hibiya', 870, 'the hotel awning'),
  place('news', 'hibiya', 1045, 'the newspaper office'),
];
export const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));

/**
 * A mood is a few rules on what the drive measures. Each: [measure, '<=' or '>=', base, more for each km of the shortest way].
 *  clock  time taken over the time asked for      hits   walls and cars met hard
 *  fun    near misses, slides and real speed      rough  how much the passenger was thrown about
 *  fast   seconds above 90 km/h                   slide  seconds sideways
 *  way    metres driven over the shortest way     via    the quiet place passed       shaken  the car behind lost
 */
export const MOODS = {
  hurry: {
    name: 'In a hurry',
    jp: '急ぎ',
    pay: 1.3,
    ask: 'Quickly',
    rules: [
      ['clock', '<=', 1, 0],
      ['hits', '<=', 1, 0],
    ],
  },
  thrill: {
    name: 'Wants a thrill',
    jp: '刺激',
    pay: 1.25,
    ask: 'Near misses, speed, slides',
    rules: [
      ['fun', '>=', 4, 3],
      ['hits', '<=', 1, 0],
    ],
  },
  sleepy: {
    name: 'Sleepy',
    jp: '眠気',
    pay: 1.15,
    ask: 'Smooth, no knocks',
    rules: [
      ['hits', '<=', 0, 0],
      ['rough', '<=', 0.6, 0.6],
    ],
  },
  sad: {
    name: 'Feeling low',
    jp: '哀愁',
    pay: 1.15,
    ask: 'The quiet way, gently',
    rules: [
      ['hits', '<=', 0, 0],
      ['fast', '<=', 3, 1],
      ['slide', '<=', 1.5, 0],
      ['via', '>=', 1, 0],
    ],
  },
  lost: {
    name: 'Knows the way, nearly',
    jp: '迷子',
    pay: 1.2,
    ask: 'Turn where they say',
    rules: [
      ['way', '<=', 1.45, 0],
      ['hits', '<=', 1, 0],
    ],
  },
  tail: {
    name: 'Being followed',
    jp: '尾行',
    pay: 1.35,
    ask: 'Lose the car behind',
    rules: [
      ['shaken', '>=', 1, 0],
      ['hits', '<=', 2, 0],
    ],
  },
};
export const MOOD_IDS = Object.keys(MOODS);

/** Seconds allowed to someone in a hurry: a brisk drive through the streets, not a race. len: metres, turns: corners */
export const timeFor = (len, turns) => Math.round(len / 12 + turns * 4 + 25);
export const limitOf = (ride, [measure, , base, per]) =>
  (base + (per * ride.len) / 1000) * (measure === 'rough' ? COMFORT[ride.comfort].rough : 1);

/** How the car rides. soft cars forgive a sleeper, a hard one (or a race setup) does not */
export const COMFORT = {
  soft: { rough: 1.3, tip: 1.15 },
  plain: { rough: 1, tip: 1 },
  hard: { rough: 0.75, tip: 0.9 },
};
/** model: the car it is built on. parts: fitted. setup: the values that differ from its own */
export function comfortOf(model, parts = {}, setup = {}) {
  const base = recordOf(model)?.comfort || 100,
    stiff = ((setup.springF ?? base) + (setup.springR ?? base)) / 2;
  if (stiff >= 115 || (parts.suspension | 0) >= 3) return 'hard';
  return recordOf(model)?.soft && stiff <= 100 ? 'soft' : 'plain';
}

// ---------------------------------------------------------------- a ride
/** o: {mood, from, to, via, len (shortest way, metres), turns, comfort, reg, n} */
export function newRide(o) {
  return {
    via: null,
    reg: null,
    n: 0,
    turns: 0,
    comfort: 'plain',
    ...o,
    time: 0,
    target: timeFor(o.len, o.turns || 0),
    m: { clock: 0, hits: 0, fun: 0, rough: 0, fast: 0, slide: 0, way: 0, via: o.via ? 0 : 1, shaken: 0 },
    driven: 0,
    load: 0,
    lastHit: -9,
    near: 0,
  };
}
/** car: {v: m/s, lat, long: how hard it corners and brakes in g, deg: angle of a slide} */
export function measure(ride, dt, car) {
  ride.time += dt;
  ride.driven += car.v * dt;
  ride.m.clock = ride.time / ride.target;
  ride.m.way = ride.driven / Math.max(200, ride.len);
  // the weight of a passenger follows the car a little behind, so a tap on a key does nothing
  ride.load += (Math.min(1.6, Math.hypot(car.lat, car.long)) - ride.load) * (1 - Math.exp(-dt / 0.4));
  if (ride.load > 0.65) ride.m.rough += (ride.load - 0.65) * dt;
  const sliding = car.deg > 14 && car.v > 9;
  if (sliding) ((ride.m.slide += dt), (ride.m.fun += dt));
  if (car.v > 25) ride.m.fast += dt;
  if (car.v > 22) ride.m.fun += dt * 0.4; // past 80 km/h
}
/** A wall or a car, at v m/s. Rubbing is free, and a scrape along a wall is one knock. Says whether it counted */
export function knock(ride, v) {
  if (v < 1.5 || ride.time - ride.lastHit < 1) return false;
  ride.lastHit = ride.time;
  ride.m.hits++;
  return true;
}
export function nearMiss(ride) {
  ride.near++;
  ride.m.fun += 2;
}
/** Were they pleased? why: the measures that failed them */
export function judge(ride) {
  const why = MOODS[ride.mood].rules
    .filter(rule => {
      const v = ride.m[rule[0]],
        limit = limitOf(ride, rule);
      return rule[1] === '<=' ? v > limit : v < limit;
    })
    .map(rule => rule[0]);
  return { good: !why.length, why };
}

// ---------------------------------------------------------------- money and the save
const CHAPTER = [1, 1, 1, 1.4, 1.8, 2.2];
const round = v => Math.round(v / 100) * 100;
/** By distance and mood, and a tip when they were pleased. Far below what events pay (tools/taxi.mjs) */
export function pay(ride, good, chapter) {
  const fare = round((18000 + 20 * Math.min(3000, ride.len)) * MOODS[ride.mood].pay * CHAPTER[chapter]),
    tip = good ? round(fare * 0.5 * COMFORT[ride.comfort].tip) : 0;
  return { fare: good ? fare : round(fare * 0.7), tip, fans: good ? 5 * chapter : 0 };
}
const DONE = 5;
export const progress = (state, id) => state.taxi?.reg?.[id] || [0, 0];
/** Is this regular's story over, and how: true the happy end, false the other, null not over */
export function ending(state, id) {
  const [n, good] = progress(state, id);
  return n >= DONE ? good >= 3 : null;
}
/** The ride is over: pay it and write it down. Returns {good, why, cash, fare, tip, fans, ending} */
export function settle(career, ride, chapter = career.chapter()) {
  const s = career.state,
    { good, why } = judge(ride),
    p = pay(ride, good, chapter),
    t = (s.taxi ||= { n: 0, good: 0, earned: 0, reg: {} });
  let end = null;
  if (ride.reg) {
    const [n, g] = progress(s, ride.reg);
    if (n < DONE) {
      t.reg[ride.reg] = [n + 1, g + (good ? 1 : 0)];
      end = ending(s, ride.reg);
      if (end) p.fans += 100;
    }
  }
  const cash = p.fare + p.tip;
  t.n++;
  if (good) t.good++;
  t.earned += cash;
  s.cash += cash;
  s.fans += p.fans;
  career.tell?.('taxi', { good, cash });
  return { good, why, cash, ...p, ending: end };
}
const count = (v, most = 1e9) => Math.max(0, Math.min(most, Math.floor(typeof v === 'number' && Number.isFinite(v) ? v : 0)));
/** From a save: kept only once a ride has been finished. A broken one costs nothing but itself */
export function cleanTaxi(d) {
  if (!d || typeof d !== 'object') return null;
  const n = count(d.n);
  if (!n) return null;
  const reg = {};
  for (const r of REGULARS) {
    const [rides, good] = Array.isArray(d.reg?.[r.id]) ? d.reg[r.id] : [],
      k = count(rides, DONE);
    if (k) reg[r.id] = [k, count(good, k)];
  }
  return { n, good: count(d.good, n), earned: count(d.earned), reg };
}
