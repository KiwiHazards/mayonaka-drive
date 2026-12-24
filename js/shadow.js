// A rival who learns you (task 28). Somebody without a name counts four habits of yours and drives six duels against you with
// them. This file is the whole of the thinking and runs in Node (tools/shadow.mjs): the counters, what they add up to, and
// what the rival does with them. What is watched and driven on the road is in js/shadow-drive.js, the words in
// js/shadow-lines.js. Nothing leaves the device.
//
// state.shadow, only once there is something in it: { h: { side: [left, right], ... }, told: the last duel written about }

/** Each habit is a pair of counters. The first word of a pair is index 0 */
export const HABITS = {
  side: ['left', 'right'], // which side you pass on
  brake: ['late', 'early'], // where you brake for a bend
  nitro: ['early', 'late'], // which half of a run you spend nitro in
  defend: ['cover', 'hold'], // somebody comes up behind: do you move across, or keep your line
};
export const KEYS = Object.keys(HABITS);
export const DUELS = 6;
export const FADE = 0.95; // what is left of an old count when a new one comes: about the last twenty times matter
const MOST = 100;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const round = v => Math.round(v * 1000) / 1000;
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

/** The driver. Their name is not known until the last duel is won */
export const WHO = {
  id: 'shadow',
  name: 'No name',
  jp: '名無し',
  crew: 'Unknown',
  car: 'kagero',
  look: { paint: 9, wheels: 2, wing: 0, glow: 0 }, // 9: SHADOW_PAINT, the prize
  parts: {},
  skill: 0.86, // with TUNE in shadow-drive.js, an average driver's match (tools/page/shadow.js)
};
export const REVEAL = { name: 'Mio Kazuhara', jp: '数原澪', crew: 'Counts cars for the city' };
export const SHADOW_PAINT = 9;
export const whoIs = state => (revealed(state) ? { ...WHO, ...REVEAL } : WHO);
export const revealed = state => !!state.done?.['shadow' + DUELS];

/** A save's part, or null */
export function clean(raw) {
  const d = obj(raw),
    h = {},
    out = {};
  for (const k of KEYS) {
    const p = obj(d.h)[k];
    if (!Array.isArray(p)) continue;
    const pair = [0, 1].map(i => (Number.isFinite(p[i]) && p[i] > 0 ? round(Math.min(p[i], MOST)) : 0));
    if (pair[0] || pair[1]) h[k] = pair;
  }
  if (Object.keys(h).length) out.h = h;
  const told = clamp(d.told | 0, 0, DUELS);
  if (told) out.told = told;
  return Object.keys(out).length ? out : null;
}

/** A run is over: seen = { side: [n, n], ... }, what it showed. Old counts fade by how much is new */
export function learn(state, seen) {
  for (const k of KEYS) {
    const [a, b] = seen[k] || [0, 0],
      n = a + b;
    if (!(n > 0)) continue;
    const was = state.shadow?.h?.[k] || [0, 0],
      keep = FADE ** n,
      s = (state.shadow ||= {});
    (s.h ||= {})[k] = [round(Math.min(MOST, was[0] * keep + a)), round(Math.min(MOST, was[1] * keep + b))];
  }
}

/** What one pair of counters shows. n: how much has been seen lately, dir: the one you do more, share: of all of it,
 *  strength 0..1: how much of a habit it is. Under six in ten, or seen under four times, it is none */
export function lean(pair = [0, 0]) {
  const [a, b] = pair,
    n = a + b,
    dir = a >= b ? 0 : 1,
    share = n > 0 ? Math.max(a, b) / n : 0;
  return { n, dir, share, strength: clamp((share - 0.6) / 0.25, 0, 1) * clamp((n - 3) / 5, 0, 1) };
}
export const habits = state => Object.fromEntries(KEYS.map(k => [k, lean(state.shadow?.h?.[k])]));

/** How ready they can be in duel 1 to 6: repeating yourself costs a little more each time */
export const cap = level => 0.5 + 0.1 * (clamp(level, 1, DUELS) - 1);

/** What they take into a duel: the habits as they stand now, and how well tonight has fitted each so far */
export function plan(state, level) {
  return { level, h: habits(state), fit: Object.fromEntries(KEYS.map(k => [k, 1])) };
}
/** Tonight you did one of the two: if it is what they expect they grow surer, if not they are caught out */
export function saw(p, k, i) {
  p.fit[k] = p.fit[k] * 0.5 + (i === p.h[k].dir ? 0.5 : -0.5);
}
/** How ready they are for a habit this moment, -1 (waiting for the wrong thing) to 1 */
export const ready = (p, k) => cap(p.level) * p.h[k].strength * p.fit[k];

/**
 * What the rival does with it, one step. m: { gap: metres they are ahead, me, lat: your place across the road and theirs
 * (+ = right), to: where they would go anyway, bend: metres to the next bend (0 in one), frac: of the run done 0..1,
 * burning: you are on nitro, bottle: seconds of nitro they have left, t: seconds of this spell behind you }
 * Returns { to, want: factor on the speed they aim for, pull: added to how hard they accelerate, nos: they burn }
 */
export function drive(p, m) {
  const out = { to: m.to, want: 1, pull: 0, nos: false };
  // the side you pass on: ahead of you, they sit towards it
  const side = ready(p, 'side');
  if (side > 0.15 && m.gap > 4 && m.gap < 45) {
    const at = m.me + (p.h.side.dir ? 1.7 : -1.7);
    out.to = m.to + (at - m.to) * Math.min(1, side * 1.6);
  }
  // where you brake: they have picked their own place to suit, and carry more into the bend. Caught out, they are early
  const brake = ready(p, 'brake');
  if (m.bend < 130) {
    out.want *= 1 + 0.1 * brake;
    out.pull += 0.1 * brake;
  }
  // somebody behind you who knows what you will do about it
  const def = ready(p, 'defend');
  if (m.gap < -2 && m.gap > -30) {
    out.want *= 1 + 0.07 * def;
    out.pull += 0.2 * def;
    if (def > 0.15) {
      const near = m.lat < m.me ? -1 : 1;
      let at;
      if (p.h.defend.dir === 0)
        at = m.me + (m.t < 1 ? near : -near) * 2.6; // you move across: show one side, take the other
      else at = m.me + (m.me > -2 ? -2.6 : 2.6); // you hold your line: straight for the room beside you
      out.to = at;
    }
  }
  // when you use nitro: theirs is kept for the half you use yours in, and answers it. No habit: they spend it mid run
  const nos = ready(p, 'nitro'),
    half = m.frac < 0.5 ? 0 : 1,
    straight = m.bend > 120;
  if (m.bottle > 0 && straight) {
    if (p.h.nitro.strength > 0.3) out.nos = half === p.h.nitro.dir && (nos > 0 ? m.burning || m.gap < -8 : true);
    else out.nos = m.frac > 0.3 && m.frac < 0.8;
  }
  return out;
}
/** How big their bottle is, of one like yours: full when they are ready for you */
export const bottle = p => 0.55 + 0.45 * clamp(ready(p, 'nitro'), 0, 1);
