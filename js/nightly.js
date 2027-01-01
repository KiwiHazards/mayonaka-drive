// Tonight's list: three small things that change with every calendar day of the player's own clock, one easy, one middling and
// one hard. Data, the generator and the rules only, no DOM and no three.js (tools/nightly.mjs runs it in Node).
// What the game shows of it: nightly-ui.js. Saved as state.nightly, only once a list has been dealt.
import { CAR_STATS, CLASSES, PAR_KMH, EVENTS, SHOPS, TRAPS, rivalsFor, eventLength, specOf } from './career.js';
import { findOf, stepsDone, STEPS } from './finds.js';
import { accel } from './drive.js';
import { route } from './net.js';
import { after } from './clean.js';

export const TIERS = ['Easy', 'Middling', 'Hard'];
/** Money and fans, as shares of the shortest event of the chapter */
export const SHARE = [0.33, 0.5, 0.75];
/** All three done: 0.15 of that event, and 0.05 more for each day in a row, up to five days */
export const bonusShare = streak => (15 + 5 * (Math.min(5, Math.max(1, streak)) - 1)) / 100;
export const PLACES = [
  { id: 'roppongi', name: 'Roppongi', di: 0, road: 'roppongi', s: 700 },
  { id: 'shinjuku', name: 'Shinjuku', di: 1, road: 'shinjuku', s: 900 },
  { id: 'bay', name: 'Tokyo Bay', di: 2, road: 'bay', s: 900 },
  { id: 'downtown', name: 'downtown', di: 3, road: 'chuo', s: 320 },
];
const RING = ['roppongi', 'shinjuku', 'bay'];
export const roadOf = o => o.road || RING[o.di];
const POOLS = [
  ['trap', 'clean', 'class', 'slide', 'near', 'night', 'tofu', 'chain', 'model'],
  ['near', 'trip', 'class', 'trap', 'chain', 'model', 'night', 'tofu', 'slide', 'clean'],
  ['battle', 'run', 'trap', 'trip', 'hide', 'chain', 'near', 'class', 'drop', 'clean', 'tofu', 'model'],
];
export const KINDS = [...new Set(POOLS.flat())];

// ---------------------------------------------------------------- days
const two = n => String(n).padStart(2, '0');
/** The player's own clock. A test may put another in its place */
export const time = { now: () => new Date() };
export const today = () => dayOf(time.now());
/** The player's own date */
export const dayOf = date => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
export const dayNo = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);
export const dayAt = no => new Date(no * 864e5).toISOString().slice(0, 10);
export const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(dayNo(d)) && dayAt(dayNo(d)) === d;

/** Numbers that are the same every time for the same words. The game's own Math.random is left alone */
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const oneOf = (list, rnd) => list[Math.floor(rnd() * list.length)];

// ---------------------------------------------------------------- what this player can do
/** Cars that can be driven now: not the ones still being restored */
export const cars = career =>
  Object.keys(career.state.cars).filter(id => {
    const f = findOf(id),
      n = f ? stepsDone(career.state, f.id) : -1;
    return !(n >= 0 && n < STEPS.length);
  });
const rank = cls => CLASSES.indexOf(cls);
const clsOf = (career, id) => career.rating(id).class;
export const passReached = career =>
  Object.keys(career.state.done).some(id => EVENTS.find(e => e.id === id)?.road === 'pass') || !!career.state.traps['trap-pass'];
/** Never the finale or anything with the police; open ones only if they are no boss's */
const events = career =>
  EVENTS.filter(e => {
    if (e.type === 'shake' || e.type === 'jump' || e.late || e.id === 'final' || (e.road === 'pass' && !passReached(career)) || e.lead)
      return false;
    if (e.road === 'garage' && !['climb2', 'down4'].some(id => career.state.done[id])) return false;
    const st = career.status(e.id).status;
    return st === 'done' || (st === 'open' && !e.boss && e.chapter <= career.chapter());
  });
const fits = (career, e, car) => !e.cls || rank(clsOf(career, car)) <= rank(e.cls);
/** Rivals do not slow down for a smaller car */
const fair = (career, e, car) =>
  fits(career, e, car) &&
  ((e.type !== 'race' && e.type !== 'duel') ||
    rank(clsOf(career, car)) >= (e.cls ? rank(e.cls) : Math.max(...cars(career).map(id => rank(clsOf(career, id))))));
/** Short ones for the easy task, long ones for the hard one */
function byLength(list, tier, rnd) {
  const sorted = [...list].sort((a, b) => eventLength(a) - eventLength(b) || (a.id < b.id ? -1 : 1)),
    n = Math.max(1, Math.ceil(sorted.length / 2)),
    from = [0, Math.floor((sorted.length - n) / 2), sorted.length - n][tier];
  return oneOf(sorted.slice(from, from + n), rnd);
}
const best = career => cars(career).reduce((a, b) => (!a || career.rating(b).pi > career.rating(a).pi ? b : a), null);
/** km/h a car reaches on a long flat road */
export function topKmh(spec) {
  let v = 20;
  while (v < 140 && accel(spec, v) > 0.05) v++;
  return v * 3.6;
}
/** Metres the shortest way between two places, whichever way the car faces */
function way(a, b) {
  const len = dir => route({ road: roadOf(a), s: a.s, dir }, { road: roadOf(b), s: b.s })?.len ?? Infinity;
  return Math.min(len(1), len(-1));
}
export const stops = career => SHOPS.filter(s => !s.quiet && career.welcome(s));
export const placeOf = id => SHOPS.find(s => s.id === id);

// ---------------------------------------------------------------- one task of each kind: null if this player cannot do it
const MAKE = {
  trap(career, tier, rnd) {
    const car = best(career),
      top = topKmh(specOf(car, career.state.cars[car].parts)),
      list = TRAPS.filter(t => !t.far && (t.road !== 'pass' || passReached(career))); // (the big map's are for whoever drives out there)
    const x = oneOf(list, rnd),
      v = Math.min(x.stars[tier], top * [0.62, 0.72, 0.82][tier]);
    return { at: x.id, t: Math.floor(v / 5) * 5 };
  },
  chain(career, tier, rnd) {
    const t = [1500, 4000, 7000][tier] * (1 + 0.15 * (career.chapter() - 1));
    return { at: oneOf(PLACES, rnd).id, t: Math.round(t / 500) * 500 };
  },
  slide: (career, tier) => ({ t: [400, 700, 1100][tier] }),
  near: (career, tier) => ({ t: [3, 5, 7][tier] }),
  clean: (career, tier) => ({ t: [2, 4, 7][tier] }),
  night: (career, tier) => ({ t: [3, 5, 8][tier] }),
  battle: career => (career.chapter() >= 2 && rivalsFor(career.chapter()).length ? { t: 1 } : null),
  hide: () => ({ t: 1 }),
  drop: () => ({ t: 1 }),
  class(career, tier, rnd) {
    const own = cars(career),
      list = events(career).filter(e => own.some(c => fair(career, e, c)));
    if (!list.length) return null;
    const e = byLength(list, tier, rnd),
      classes = own.filter(c => fair(career, e, c)).map(c => clsOf(career, c));
    return { ev: e.id, cls: CLASSES[Math.min(...classes.map(rank))], t: 1 };
  },
  model(career, tier, rnd) {
    const own = cars(career),
      list = events(career).filter(e => own.some(c => fair(career, e, c)));
    if (!list.length) return null;
    const e = byLength(list, tier, rnd);
    return {
      ev: e.id,
      car: oneOf(
        own.filter(c => fair(career, e, c)),
        rnd,
      ),
      t: 1,
    };
  },
  run(career, tier, rnd) {
    const list = events(career).filter(e => e.to && !e.city && e.type !== 'drift' && cars(career).some(c => fits(career, e, c)));
    return list.length ? { ev: byLength(list, tier, rnd).id, t: 1 } : null;
  },
  tofu(career, tier, rnd) {
    const list = events(career).filter(e => e.type === 'tofu' && cars(career).some(c => fits(career, e, c)));
    return list.length ? { ev: byLength(list, tier, rnd).id, t: [60, 80, 90][tier] } : null;
  },
  trip(career, tier, rnd) {
    const list = stops(career),
      [min, max] = tier < 2 ? [700, 2300] : [2000, 5000],
      pairs = [];
    for (const a of list)
      for (const b of list) {
        const m = a === b ? 0 : way(a, b);
        if (m >= min && m <= max) pairs.push({ a, b, m });
      }
    if (!pairs.length) return null;
    const { a, b, m } = oneOf(pairs, rnd),
      v = (PAR_KMH[clsOf(career, best(career))] / 3.6) * [0.36, 0.42, 0.52][tier];
    return { at: a.id, to: b.id, t: Math.ceil((m / v + 8) / 5) * 5 };
  },
};

/** What a task asks, without how far it has got */
export const sign = q => [q.k, q.t, q.at, q.to, q.ev, q.cls, q.car].join();
const same = (a, b) => a.length === 3 && b.length === 3 && a.map(sign).sort().join(';') === b.map(sign).sort().join(';');
function raw(career, day, skip = 0) {
  const no = dayNo(day),
    list = [],
    used = new Set();
  // the hard one first: it has the fewest ways
  for (const tier of [2, 1, 0]) {
    const pool = POOLS[tier],
      from = (((no + tier * 3 + (tier ? 0 : skip)) % pool.length) + pool.length) % pool.length;
    for (let i = 0; i < pool.length; i++) {
      const k = pool[(from + i) % pool.length],
        q = !used.has(k) && MAKE[k](career, tier, seeded(`${day} ${tier} ${k}`));
      if (q) {
        used.add(k);
        list[tier] = { k, c: career.chapter(), ...q };
        break;
      }
    }
  }
  return list;
}
/** The three for a date: the same date and the same progress give the same three. before: the list not to repeat */
export function deal(career, day, before = []) {
  if (!cars(career).length) return null;
  const yesterday = raw(career, dayAt(dayNo(day) - 1));
  let list;
  for (let skip = 0; skip < 9; skip++) {
    list = raw(career, day, skip);
    if (!same(list, yesterday) && !same(list, before)) break;
  }
  return list.filter(Boolean).length === 3 ? list : null;
}

// ---------------------------------------------------------------- what it pays
const round = (v, q) => Math.round(v / q) * q;
/** The shortest event of a chapter, as a measure */
export const shortOf = chapter =>
  EVENTS.filter(
    e => e.chapter === chapter && e.id !== 'final' && e.type !== 'shake' && !e.late && e.road !== 'pass' && e.road !== 'garage' && !e.lead,
  ).reduce((a, e) => (e.reward.cash < a.reward.cash ? e : a));
const share = (chapter, k) => {
  const r = shortOf(chapter).reward;
  return { cash: round(r.cash * k, 10000), fans: Math.round(r.fans * k) };
};
export const pays = (q, tier) => share(q.c, SHARE[tier]);
/** The days in a row so far, as of a date: 0 once one has been missed */
export const inRow = (n, day) => (n?.streak && dayNo(day) - dayNo(n.last) <= 1 ? n.streak : 0);
/** What finishing all three of the list would add */
export function bonus(n) {
  const row = n.last && dayNo(n.day) - dayNo(n.last) === 1 ? n.streak + 1 : n.last === n.day ? n.streak : 1;
  return { ...share(Math.max(...n.list.map(q => q.c)), bonusShare(row)), row };
}

// ---------------------------------------------------------------- the list in hand
export const allDone = n => !!n?.list.length && n.list.every(q => q.done);
/** Something is half done: it is not taken away while the player is at it */
export const started = n => !!n && !allDone(n) && n.list.some(q => q.done || q.n > 0);
/** A newer date than the list in hand. A clock set back keeps the list that is there */
export const stale = (career, day) => !!career.state.nightly && dayNo(day) > dayNo(career.state.nightly.day);
/** Deal a list if there is none, or a new day has one. take: even over one that is half done. Says whether it dealt */
export function refresh(career, day, take = false) {
  const n = career.state.nightly;
  if (n && (!stale(career, day) || (!take && started(n)))) return false;
  const list = deal(career, day, n?.list);
  if (!list) return false;
  career.state.nightly = { day, list, ...(n?.streak ? { streak: n.streak, last: n.last } : {}) };
  return true;
}
/** A task is met: paid once, and the bonus once when it was the last. Returns what was paid */
function meet(career, i) {
  const n = career.state.nightly,
    q = n.list[i];
  if (q.done) return null;
  q.done = 1;
  q.n = q.t;
  const out = { i, ...pays(q, i) };
  if (allDone(n)) {
    const b = bonus(n);
    n.streak = Math.min(999, b.row);
    n.last = n.day;
    out.bonus = { cash: b.cash, fans: b.fans, row: n.streak };
  }
  career.state.cash += out.cash + (out.bonus?.cash || 0);
  career.state.fans += out.fans + (out.bonus?.fans || 0);
  return out;
}
/** How far something the player did takes a task: null if it is no concern of it */
const GAIN = {
  trap: (q, a) => (a.id === q.at ? a.kmh : null),
  chain: (q, a) => (PLACES.find(p => p.id === q.at).di === a.di ? a.points : null),
  slide: (q, a) => a.points,
  near: (q, a) => a.count,
  clean: (q, a) => (q.n || 0) + a.km,
  night: (q, a) => (a.night ? (q.n || 0) + a.km : null),
  battle: () => 1,
  hide: () => 1,
  drop: (q, a) => (a.count > 0 ? 1 : null),
  class: (q, a) => (a.ev === q.ev && a.medal && rank(a.cls) <= rank(q.cls) ? 1 : null),
  model: (q, a) => (a.ev === q.ev && a.medal && a.car === q.car ? 1 : null),
  run: (q, a) => (a.ev === q.ev && a.medal && a.clean ? 1 : null),
  tofu: (q, a) => (a.ev === q.ev && a.medal ? Math.round(a.tray * 100) : null),
  trip: (q, a) => (a.time <= q.t ? q.t : null),
};
/** Which kinds hear what */
const HEARS = {
  trap: ['trap'],
  chain: ['chain'],
  slide: ['slide'],
  near: ['near'],
  drive: ['clean', 'night'],
  battle: ['battle'],
  hidden: ['hide'],
  fell: ['drop'],
  finish: ['class', 'model', 'run', 'tofu'],
  trip: ['trip'],
};
/** The player has done something. Returns what was paid, mostly nothing */
export function note(career, what, a = {}) {
  const out = [];
  career.state.nightly?.list.forEach((q, i) => {
    if (q.done || !HEARS[what]?.includes(q.k)) return;
    const n = GAIN[q.k](q, a);
    if (n == null || !(n > q.n || (q.n == null && n > 0))) return;
    q.n = +n.toFixed(3);
    if (n >= q.t) out.push(meet(career, i));
  });
  return out;
}
/** A knock: the clean drive goes back a little. slip: js/perks.js */
export function touched(career, slip) {
  for (const q of career.state.nightly?.list || []) if (q.k === 'clean' && !q.done) q.n = after(q.n, slip);
}

// ---------------------------------------------------------------- the words
const num = v => Math.round(v).toLocaleString('en-US');
const event = id => EVENTS.find(e => e.id === id);
/** {text, note}: what a task asks, and a line that helps */
export function words(q) {
  const e = q.ev && event(q.ev),
    place = PLACES.find(p => p.id === q.at)?.name;
  return {
    trap: () => ({ text: `Speed trap, ${TRAPS.find(t => t.id === q.at).name}: ${q.t} km/h or more` }),
    chain: () => ({ text: `Bank a chain of ${num(q.t)} points in ${place}`, note: 'Free roam. Where the chain ends counts.' }),
    slide: () => ({ text: `Score ${num(q.t)} in one slide`, note: 'Free roam. Slide points, before the multiplier.' }),
    near: () => ({ text: `${q.t} near misses in one chain`, note: 'Free roam.' }),
    clean: () => ({ text: `Drive ${q.t} km clean`, note: 'Free roam. A light brush is fine, a knock takes you back a little.' }),
    night: () => ({ text: `Drive ${q.t} km in rain or fog`, note: 'Free roam. The Rain button counts.' }),
    battle: () => ({ text: 'Win a highway battle', note: 'Flash your lights at a rival.' }),
    hide: () => ({ text: 'Lose a chase by hiding', note: 'Green lanterns mark the places. Lights off, stand still.' }),
    drop: () => ({ text: 'Bring one down on them', note: 'Hit a red and white leg with the police close behind.' }),
    class: () => ({ text: `Clear ${e.name} in a class ${q.cls}${q.cls === 'D' ? '' : ' or lower'} car` }),
    model: () => ({ text: `Clear ${e.name} in the ${CAR_STATS[q.car].name}` }),
    run: () => ({ text: `Finish ${e.name} without a knock`, note: 'Any medal. A light brush is fine.' }),
    tofu: () => ({ text: `Finish ${e.name} with ${q.t}% of the tofu left`, note: 'Any medal.' }),
    trip: () => ({
      text: `From ${placeOf(q.at).name} to ${placeOf(q.to).name} in ${q.t} seconds`,
      note: 'Free roam. The clock starts as you leave.',
    }),
  }[q.k]();
}
/** {have, want}, as words */
export function progress(q) {
  const n = q.done ? q.t : q.n || 0;
  if (q.k === 'clean' || q.k === 'night') return `${n.toFixed(1)} of ${q.t} km`;
  if (q.k === 'trap') return n ? `Best ${Math.round(n)} of ${q.t} km/h` : 'Not yet';
  if (q.k === 'chain' || q.k === 'slide') return n ? `Best ${num(n)} of ${num(q.t)}` : 'Not yet';
  if (q.k === 'near') return `Best ${n} of ${q.t}`;
  if (q.k === 'tofu') return n ? `Best ${n}% of ${q.t}%` : 'Not yet';
  return q.done ? 'Done' : 'Not yet';
}

// ---------------------------------------------------------------- the save
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
function cleanTask(r) {
  if (!r || !KINDS.includes(r.k) || !int(r.c, 1, 5) || !(r.t > 0 && r.t <= 200000)) return null;
  const q = { k: r.k, c: r.c };
  const ok = {
    trap: () => TRAPS.some(t => t.id === r.at) && ['at'],
    chain: () => PLACES.some(p => p.id === r.at) && ['at'],
    class: () => !!event(r.ev) && CLASSES.includes(r.cls) && ['ev', 'cls'],
    model: () => !!event(r.ev) && Object.hasOwn(CAR_STATS, r.car) && ['ev', 'car'],
    run: () => !!event(r.ev) && ['ev'],
    tofu: () => !!event(r.ev) && ['ev'],
    trip: () => !!placeOf(r.at) && !!placeOf(r.to) && ['at', 'to'],
  };
  const keys = ok[r.k] ? ok[r.k]() : [];
  if (!keys) return null;
  for (const k of keys) q[k] = r[k];
  q.t = r.t;
  if (r.n > 0 && Number.isFinite(r.n)) q.n = Math.min(r.n, r.t);
  if (r.done === 1) q.done = 1;
  return q;
}
/** The saved field, made safe, or null for none. A list that cannot be read keeps its date, so that day is not dealt and paid again */
export function cleanNightly(raw) {
  if (!raw || typeof raw !== 'object' || !isDay(raw.day)) return null;
  const list = Array.isArray(raw.list) && raw.list.length === 3 ? raw.list.map(cleanTask) : [];
  const out = { day: raw.day, list: list.every(Boolean) ? list : [] };
  if (int(raw.streak, 1, 999) && isDay(raw.last) && dayNo(raw.last) <= dayNo(raw.day))
    Object.assign(out, { streak: raw.streak, last: raw.last });
  return out;
}
