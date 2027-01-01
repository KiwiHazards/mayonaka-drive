// Dawn times (暁の部): once the finale is won, every event has a fourth target above gold. Data and rules only, no DOM and no
// three.js, so career.js can use it and Node can test it. The screens are in dawn-ui.js.
// Medals and state.done are never touched: what was reached is kept apart in state.dawn, and only once there is something.
const LOOP = 6420; // metres of one lap (career.js LOOP_M)

/**
 * One factor per type. time, tofu: times gold in the event's class. drift, shake: times the gold score or time.
 * race, duel: the lead at the line, as a share of the event's length.
 */
export const K = {
  time: 0.93,
  tofu: 0.93,
  drift: 1.2,
  race: 0.02,
  duel: 0.02,
  shake: 0.95,
  patrol: 0.92,
  jump: 1.15,
  drag: 0.05,
  train: 1.15,
};
/** Where that is more than a very good driver was seen to do: a clear win is enough, or the best score there with a little taken off */
const SET = { boss2: 30, race4: 30, boss3: 30, race5: 30, duel3: 30, boss4: 30, final: 30, pass2: 3400, asakusa2: 30 };
/** Cargo that must arrive for a tofu dawn: the same as tofu gold asks */
export const CARGO = 0.9;
export const length = e => (e.laps ? e.laps * LOOP : e.dist);
/** The class a dawn time is set for: the event's limit, or the highest where any car may enter */
export const dawnClass = e => e.cls || e.least || 'S';
const down = (v, n) => Math.floor(v / n) * n,
  near = (v, n) => Math.round(v / n) * n;
export const open = s => !!s.done.final;

/** par: gold in seconds for the class dawnClass(e); only time and tofu need it. Returns {kind: 'time'|'score'|'lead', value} */
export function target(e, par) {
  if (e.type === 'time' || e.type === 'tofu') return { kind: 'time', value: down(par * K[e.type], 0.5) };
  if (e.duty === 'join') return { kind: 'stops', value: e.racers.length }; // every one of them
  if (e.times) return { kind: 'time', value: down(e.times[0] * K[e.type], 1) }; // shake, patrol
  if (e.type === 'jump') return { kind: 'metres', value: near(e.target[2] * K.jump, 1) };
  if (e.type === 'train') return { kind: 'score', value: near(e.target[2] * K.train, 1) }; // seconds early
  if (e.type === 'drift') return { kind: 'score', value: SET[e.id] || near(e.target[2] * K.drift, 100) };
  return { kind: 'lead', value: SET[e.id] || near(length(e) * K[e.drag ? 'drag' : e.type], 10) };
}

/** What a result counts for, or null where the run cannot count. r: as given to Career.finish, with lead in metres */
export function measure(e, { place, time, score, won, lead } = {}) {
  if (e.type === 'race') return place === 1 && lead > 0 ? lead : null;
  if (e.type === 'duel') return won && lead > 0 ? lead : null;
  if (e.type === 'drift') return score > 0 ? score : null;
  if (e.type === 'jump' || e.type === 'train' || e.duty === 'join') return won !== false && score > 0 ? score : null;
  if (won === false || !(time > 0)) return null;
  if (e.type === 'tofu' && !(score >= CARGO)) return null;
  return time;
}
export const meets = (t, v) => v != null && (t.kind === 'time' ? v <= t.value : v >= t.value);

/** A finished run. Returns {target, value, met, first} and keeps the best value that met the target; null before the finale */
export function finish(s, e, par, result) {
  if (!open(s)) return null;
  const t = target(e, par),
    value = measure(e, result),
    met = meets(t, value),
    old = s.dawn?.[e.id],
    first = met && old == null;
  if (met && (first || (t.kind === 'time' ? value < old : value > old))) (s.dawn ||= {})[e.id] = +value.toFixed(2);
  return { target: t, value, met, first };
}

export const count = (s, events) => events.filter(e => s.dawn?.[e.id] != null).length;
/** late: added to the game after the title was, so nobody who has it loses it */
export const all = (s, events) => events.every(e => e.late || s.dawn?.[e.id] != null);
export const TITLE = 'Master of the small hours';

/** The saved fields, made safe. dawn: {event id: best}; told: the note that dawn times are open has been read */
export function clean(saved, ids, done) {
  if (!done.final) return {};
  const out = {},
    list = {};
  if (saved.dawn && typeof saved.dawn === 'object')
    for (const id of ids)
      if (Object.hasOwn(saved.dawn, id) && typeof saved.dawn[id] === 'number' && saved.dawn[id] > 0 && saved.dawn[id] < 1e8)
        list[id] = saved.dawn[id];
  if (Object.keys(list).length) out.dawn = list;
  if (saved.dawnTold === 1) out.dawnTold = 1;
  return out;
}
