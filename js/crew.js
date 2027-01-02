// Your crew: rivals you have beaten who ride with you. Pure data and rules (Node too). The words: js/crew-lines.js, the road and the
// screen: js/crew-ui.js. Saved as state.rise.crew, only once there is something in it:
//   in    { riku: { st: steps of their story done, km: driven with them, n: how far the step under way has come } }
//   four  who has a seat, at most four; told: whose offer has been on the road already
import { part } from './rise.js';
import * as skills from './skills.js';

export const SEATS = 4;
const { min, max, floor, round } = Math;

/** The moves for the road. wait: seconds until the next call, long: how long it lasts. top: the same at full loyalty */
export const MOVES = {
  spotter: {
    name: 'Lookout',
    jp: '見張り',
    wait: 200,
    long: 90,
    top: 150,
    what: 'Tells you of patrols, speed traps and road blocks ahead.',
  },
  blocker: { name: 'Blocker', jp: '足止め', wait: 300, long: 9, top: 16, what: 'Drops in behind you in a chase and holds the police up.' },
  tow: { name: 'Tow', jp: '先導', wait: 140, long: 26, top: 38, what: 'Pulls ahead of you. Sit in the slipstream: more speed, and nitro.' },
  scout: { name: 'Scout', jp: '聞き込み', wait: 300, long: 240, top: 420, what: 'Marks the nearest hidden car, part or lucky cat.' },
  fixer: { name: 'Fixer', jp: '応急修理', wait: 0, long: 60, top: 60, what: 'Comes alongside once a night and mends your car.' },
  caller: { name: 'Caller', jp: 'うまい話', wait: 220, long: 0, top: 0, what: 'Sends you somewhere against the clock, for money.' },
};
const loop = (di, s, dist, traffic, more) => ({ di, s, dist, traffic, ...more });

/**
 * Who may ride with you. tier: 1 to 5, how far into the story. fans: what they want to see first (or the level beside it, LEVEL).
 * duels: events against them that count as beaten, besides battles and rematches; races: only a win there does. perks: at full loyalty.
 * ask: what the first step wants, n of it (see KINDS). race: the second step, who against and where
 */
export const PEOPLE = {
  riku: {
    tier: 1,
    move: 'caller',
    perks: { cash: 0.08 },
    ask: { k: 'tip', n: 2 },
    race: { like: loop(1, 1280, 3800, 0.25), who: 'taichi' },
  },
  taichi: {
    tier: 1,
    move: 'scout',
    duels: ['drag1'],
    perks: { fans: 0.1 },
    ask: { k: 'clean', n: 6 },
    race: { like: loop(1, 380, 4200, 0.25), who: 'hideo' },
  },
  saeko: {
    tier: 1,
    move: 'fixer',
    perks: { hurt: -0.1, mend: 0.04 },
    ask: { k: 'go', n: 1, at: { road: 'bay', s: 2030, name: 'Shiokaze Parking' } },
    race: { like: loop(0, 1240, 4000, 0.25), who: 'shin' },
  },
  nao: {
    tier: 1,
    move: 'spotter',
    perks: { chain: 0.2 },
    ask: { k: 'go', n: 1, at: { road: 'kuramae', s: 600, name: 'The wrong door' } },
    race: { like: loop(2, 380, 3800, 0.2), who: 'mari' },
  },
  gen: {
    tier: 1,
    move: 'spotter',
    duels: ['boss1', 'gen5'],
    perks: { cash: 0.06, sight: -0.06 },
    ask: { k: 'taxi', n: 2 },
    race: { like: loop(1, 2150, 5400, 0, { closed: true }), who: 'tetsuya' },
  },
  mari: {
    tier: 2,
    move: 'tow',
    duels: ['duel1'],
    perks: { chain: 0.12, points: 0.06 },
    ask: { k: 'chain', n: 6000 },
    race: { like: loop(1, 380, 4200, 0.3), who: 'kaoru' },
  },
  hideo: {
    tier: 2,
    move: 'blocker',
    duels: ['street2', 'drag2'],
    perks: { hurt: -0.12 },
    ask: { k: 'clean', n: 8 },
    race: { like: 'street2', who: 'gen' },
  },
  kaoru: {
    tier: 2,
    move: 'caller',
    duels: ['boss2'],
    perks: { rumour: 0.2, fans: 0.05 },
    ask: { k: 'go', n: 1, at: { road: 'sotobori', s: 610, name: 'Her new office' } },
    race: { like: loop(0, 1840, 4600, 0.3), who: 'hideo' },
  },
  yuki: {
    tier: 3,
    move: 'spotter',
    duels: ['drag3', 'stallion1'],
    perks: { fans: 0.12 },
    ask: { k: 'near', n: 25 },
    race: { like: loop(0, 1540, 4600, 0.3), who: 'emi' },
  },
  jun: {
    tier: 3,
    move: 'scout',
    duels: ['duel2'],
    perks: { points: 0.12 },
    ask: { k: 'go', n: 1, at: { road: 'harumi', s: 342, name: 'The sign that stutters' } },
    race: { like: loop(0, 380, 4400, 0.3, { rain: true }), who: 'chiaki' },
  },
  shin: {
    tier: 3,
    move: 'fixer',
    duels: ['duel3', 'asakusa2'],
    perks: { repair: -0.2 },
    ask: { k: 'fast', n: 30, v: 180 },
    race: { like: loop(2, 1580, 5000, 0.3), who: 'saeko' },
  },
  emi: {
    tier: 3,
    move: 'tow',
    duels: ['boss3', 'street4', 'drag4'],
    perks: { draft: 0.14, exit: 0.08 },
    ask: { k: 'zone', n: 3 },
    race: { like: loop(1, 980, 5200, 0.3), who: 'tetsuya' },
  },
  isao: {
    tier: 3,
    move: 'blocker',
    perks: { nitro: 0.1 },
    ask: { k: 'roll', n: 10 },
    race: { like: loop(0, 940, 4600, 0.3), who: 'kuga' },
  },
  tetsuya: {
    tier: 4,
    move: 'blocker',
    duels: ['boss4'],
    perks: { bay: 0.2, hurt: -0.06 },
    ask: { k: 'go', n: 1, at: { road: 'shinjuku', s: 1242, name: 'The new joint' } },
    race: { like: loop(1, 2150, 5400, 0, { closed: true }), who: 'emi' },
  },
  chiaki: {
    tier: 4,
    move: 'caller',
    perks: { bounty: 0.15 },
    ask: { k: 'km', n: 15 },
    race: { like: loop(1, 1280, 5600, 0.3), who: 'mari' },
  },
  kuga: {
    tier: 4,
    move: 'scout',
    perks: { resale: 0.04, rumour: 0.1 },
    ask: { k: 'trap', n: 3 },
    race: { like: loop(2, 1400, 5400, 0.3), who: 'isao' },
  },
  natsuki: {
    tier: 4,
    move: 'spotter',
    perks: { nearnos: 0.3, exit: 0.04 },
    ask: { k: 'dare', n: 2 },
    race: { like: 'kuro6', who: 'ginji' },
  },
  ginji: {
    tier: 4,
    move: 'blocker',
    duels: ['kuro6'],
    perks: { sight: -0.08, hide: -0.1 },
    ask: { k: 'there', n: 6, di: 10 },
    race: { like: loop(0, 700, 5000, 0.3), who: 'taichi' },
  },
  haruka: {
    tier: 4,
    move: 'blocker',
    duels: ['pass5'],
    perks: { exit: 0.08, slidenos: 0.25 },
    ask: { k: 'there', n: 5, di: 4 },
    race: { like: 'pass5', who: 'natsuki' },
  },
  sayo: {
    tier: 5,
    move: 'tow',
    duels: ['final'],
    perks: { nitro: 0.08, nearnos: 0.25 },
    ask: { k: 'battle', n: 2 },
    race: { like: loop(2, 980, 6420, 0, { closed: true }), who: 'rei' },
  },
  tomo: {
    tier: 5,
    move: 'fixer',
    duels: ['zero5'],
    perks: { tool: -0.12, ram: 0.1 },
    ask: { k: 'takedown', n: 2 },
    race: { like: loop(2, 1580, 5000, 0.3), who: 'kiko' },
  },
  kiko: {
    tier: 5,
    move: 'tow',
    races: ['zero1', 'zero2', 'hot6'],
    perks: { draft: 0.14, nitro: 0.06 },
    ask: { k: 'fast', n: 30, v: 220 },
    race: { like: loop(1, 700, 4800, 0.3), who: 'tomo' },
  },
  rei: {
    tier: 5,
    move: 'tow',
    duels: ['zero6'],
    perks: { hide: -0.14, sight: -0.08 },
    ask: { k: 'escape', n: 2 },
    race: { like: loop(2, 980, 6420, 0, { closed: true }), who: 'sayo' },
  },
};
export const IDS = Object.keys(PEOPLE);
export const FANS = [0, 0, 1200, 5000, 11500, 20000], // by tier: the same as the bosses ask
  LEVEL = [0, 0, 5, 11, 18, 25]; // or this driver level, whichever comes first
export const KM = [0, 8, 24], // driven with them before each step of their story
  LAST = 45; // and with the story told, for the fifth heart
/** What a first step counts, as words. n: how much of it */
export const KINDS = {
  tip: { unit: 'tips', done: n => `${n} of their tips in time` },
  clean: { unit: 'km', done: n => `${n} km clean, a light brush is fine` },
  roll: { unit: 'km', done: n => `${n} km without standing still` },
  km: { unit: 'km', done: n => `${n} km together` },
  there: { unit: 'km', done: (n, a) => `${n} km on ${a.di === 4 ? 'Tsukimi Pass' : 'Mt Kurokami'}` },
  go: { unit: '', done: (n, a) => `Stop at ${a.at.name === 'Shiokaze Parking' ? '' : 'the marked place: '}${a.at.name}` },
  taxi: { unit: 'fares', done: n => `${n} happy fares in the night taxi` },
  chain: { unit: 'points', done: n => `One skill chain of ${n.toLocaleString('en')} points` },
  near: { unit: 'near misses', done: n => `${n} near misses` },
  fast: { unit: 's', done: (n, a) => `${n} seconds above ${a.v} km/h` },
  zone: { unit: 'zones', done: n => `${n} speed or drift zones` },
  trap: { unit: 'traps', done: n => `${n} speed traps with a star` },
  dare: { unit: 'dares', done: n => `${n} dares met` },
  battle: { unit: 'battles', done: n => `${n} highway battles won` },
  takedown: { unit: 'takedowns', done: n => `${n} takedowns` },
  escape: { unit: 'escapes', done: n => `${n} escapes from the police` },
};
export const askText = id => KINDS[PEOPLE[id].ask.k].done(PEOPLE[id].ask.n, PEOPLE[id].ask);
const BEST = { chain: 1, clean: 1, roll: 1 }; // these are one go, not added up over many: a new go starts from nothing

// ---------------------------------------------------------------- reading the save
const EMPTY = { in: {}, four: [], told: [] };
export const read = state => part(state, 'crew') || EMPTY;
const write = state => part(state, 'crew', { in: {}, four: [], told: [] });
/** Ids (js/career.js RIVALS) of whoever drives with you */
export const members = state => read(state).four;
/** Everybody who has joined, seated or not */
export const joined = state => Object.keys(read(state).in);
export const seated = (state, id) => read(state).four.includes(id);

export function clean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const num = (v, most) => (Number.isFinite(+v) ? max(0, min(most, +v)) : 0),
    list = v => (Array.isArray(v) ? [...new Set(v)].filter(id => typeof id === 'string' && Object.hasOwn(PEOPLE, id)) : []),
    out = { in: {}, four: [], told: list(raw.told) },
    all = raw.in && typeof raw.in === 'object' && !Array.isArray(raw.in) ? raw.in : {};
  for (const id of Object.keys(all)) {
    if (!Object.hasOwn(PEOPLE, id) || !all[id] || typeof all[id] !== 'object') continue;
    out.in[id] = { st: floor(num(all[id].st, 3)), km: num(all[id].km, 1e6), n: num(all[id].n, 1e9) };
  }
  out.four = list(raw.four)
    .filter(id => out.in[id])
    .slice(0, SEATS);
  return out.told.length || Object.keys(out.in).length ? out : null;
}

// ---------------------------------------------------------------- who comes along
/** Beaten on the road: a battle, a rematch, or their own event */
export function beaten(state, id) {
  const p = PEOPLE[id];
  return (
    (state.rec?.[id]?.[0] || 0) > 0 ||
    (state.mail?.r?.[id]?.[0] || 0) > 0 ||
    !!p.duels?.some(e => state.done?.[e]?.medal) ||
    !!p.races?.some(e => state.done?.[e]?.medal === 'gold')
  );
}
/** Do they think enough of you? */
export const known = (state, id) => (state.fans || 0) >= FANS[PEOPLE[id].tier] || (skills.level?.(state) || 1) >= LEVEL[PEOPLE[id].tier];
/** Everybody who would come along if asked */
export const willing = state => IDS.filter(id => !read(state).in[id] && beaten(state, id) && known(state, id));
/** Whose offers have not been told on the road yet, all at once: an old save has many. Remembers that they have been now */
export function news(state) {
  const ids = willing(state).filter(x => !read(state).told.includes(x));
  if (ids.length) write(state).told.push(...ids);
  return ids;
}
/** Asks somebody to join. They take a seat if one is free */
export function join(state, id) {
  if (!willing(state).includes(id)) return false;
  const c = write(state);
  c.in[id] = { st: 0, km: 0, n: 0 };
  if (c.four.length < SEATS) c.four.push(id);
  return true;
}
/** Gives somebody a seat, in the place of another when all are taken; without `out` nothing happens then */
export function seat(state, id, out) {
  const c = read(state);
  if (!c.in[id] || c.four.includes(id)) return false;
  if (c.four.length < SEATS) c.four.push(id);
  else {
    const i = c.four.indexOf(out);
    if (i < 0) return false;
    c.four[i] = id;
  }
  return true;
}
export function stand(state, id) {
  const c = read(state),
    i = c.four.indexOf(id);
  if (i >= 0) c.four.splice(i, 1);
  return i >= 0;
}

// ---------------------------------------------------------------- loyalty
/** 1 to 5: one, one for each step of the story, and one for the road together */
export function loyalty(state, id) {
  const m = read(state).in[id];
  return m ? 1 + m.st + (m.st === 3 && m.km >= LAST ? 1 : 0) : 0;
}
const SHARE = [0, 0.4, 0.55, 0.7, 0.85, 1];
/** What somebody gives now: {effect: n}, js/perks.js */
export const gives = (state, id, loy = loyalty(state, id)) =>
  Object.fromEntries(Object.entries(PEOPLE[id].perks).map(([k, v]) => [k, round(v * SHARE[loy] * 1000) / 1000]));
export function perks(state) {
  const four = members(state);
  if (!four.length) return null;
  const out = {};
  for (const id of four) for (const [k, v] of Object.entries(gives(state, id))) out[k] = (out[k] || 0) + v;
  return out;
}
/** Their move as it is now. Full loyalty: it lasts longer and is ready sooner */
export function moveOf(state, id) {
  const m = MOVES[PEOPLE[id].move],
    l = loyalty(state, id);
  return {
    ...m,
    id: PEOPLE[id].move,
    long: m.long + ((m.top - m.long) * max(0, l - 1)) / 4,
    wait: round(m.wait * (1 - 0.075 * max(0, l - 1))),
  };
}

// ---------------------------------------------------------------- their story
/**
 * Where it stands. step: 1 to 3, 4 when it is told. ready: it can be done now, else `left` km more together. kind: ask, race, last or done
 */
export function story(state, id) {
  const m = read(state).in[id];
  if (!m) return null;
  if (m.st > 2) return { step: 4, kind: 'done', ready: false, left: 0, km: m.km };
  const left = max(0, KM[m.st] - m.km),
    a = PEOPLE[id].ask;
  return { step: m.st + 1, kind: ['ask', 'race', 'last'][m.st], ready: left <= 0, left, km: m.km, n: min(m.n, a.n), of: a.n };
}
/** Something of kind k happened. add: that much more; best: a new highest in one go (0: it broke off). Returns whose step is done now, one at a time */
export function count(state, k, add) {
  let done = null;
  for (const id of members(state)) {
    const m = read(state).in[id],
      a = PEOPLE[id].ask;
    if (m.st || a.k !== k || m.n >= a.n) continue;
    m.n = k === 'chain' ? max(m.n, add) : BEST[k] ? add : m.n + add;
    if (m.n >= a.n) done ||= id;
  }
  return done;
}
/** The kinds of step under way among the four: only those are watched */
export const wanted = state => new Set(members(state).flatMap(id => (read(state).in[id].st ? [] : [PEOPLE[id].ask.k])));
export const asking = (state, k) => members(state).find(id => !read(state).in[id].st && PEOPLE[id].ask.k === k);
/** Km together, for all four */
export function ride(state, km) {
  for (const id of members(state)) read(state).in[id].km += km;
}
const PAY = [0, 60000, 110000, 200000, 330000, 450000], // by tier, for a first step; half as much again for the race; the last is worth fans
  LOVE = [0, 60, 120, 200, 300, 400];
export const worth = (id, step) => ({
  cash: [PAY[PEOPLE[id].tier], PAY[PEOPLE[id].tier] * 1.5, 0][step - 1],
  fans: LOVE[PEOPLE[id].tier] * [1, 1.5, 4][step - 1],
});
/** The step under way is done: once. Returns what it is worth, or null when it is not done or was not theirs to do */
export function finish(state, id, step) {
  const s = story(state, id);
  if (!s || s.step !== step || !s.ready || (step === 1 && s.n < s.of)) return null;
  const m = read(state).in[id];
  m.st = step;
  m.n = 0;
  return worth(id, step);
}

// ---------------------------------------------------------------- tips (the caller)
const TIP = [0, 35000, 60000, 90000, 120000, 150000];
/** What a tip pays now. at: 1 to 5, the chapter you are in */
export const tipPay = (state, id, at) => round((TIP[max(1, min(5, at))] * (0.8 + 0.1 * loyalty(state, id))) / 1000) * 1000;
/** Seconds for a way of len metres: fast is how much of it lies on the expressways */
export const tipTime = (len, fast, turns) => Math.ceil((len - fast) / 17 + fast / 31 + turns * 3 + 9);

/** All in all, 0 to 1: people and their stories */
export const share = state =>
  joined(state).reduce((a, id) => a + 0.25 + 0.15 * (loyalty(state, id) - 1) + (loyalty(state, id) > 4 ? 0.15 : 0), 0) / IDS.length;
/** Who to beat next: the first who has not joined and is not willing. {id, beat: still to be beaten, fans: how many more} */
export function next(state) {
  const id = IDS.filter(x => !read(state).in[x] && !willing(state).includes(x)).sort(
    (a, b) => PEOPLE[a].tier - PEOPLE[b].tier || known(state, b) - known(state, a),
  )[0];
  return id ? { id, beat: !beaten(state, id), fans: known(state, id) ? 0 : FANS[PEOPLE[id].tier] - (state.fans || 0) } : null;
}
