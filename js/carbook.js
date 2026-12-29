// The car book (愛車手帳): four goals for each of the seven cars, worked on from the start of the campaign. A found car counts
// as its model. Data and rules only, no DOM and no three.js. state.book: {model: {goal kind: progress, off: 1}}, only what there is.
import { modelOf } from './finds.js';
import { LOT_IDS, registerPages } from './lot.js';

const g = (kind, need) => ({ kind, need });
export const BOOK = {
  momo: [g('km', 30), g('tofu', 2), g('limit', 3), g('chain', 4000)],
  tsubame: [g('km', 40), g('slide', 500), g('limit', 3), g('slides', 2)],
  royale: [g('km', 80), g('tofu', 3), g('speed', 200), g('battle', 2)],
  kagero: [g('km', 50), g('slide', 1000), g('chain', 10000), g('slides', 3)],
  suisei: [g('km', 60), g('speed', 250), g('chain', 12000), g('clock', 3)],
  raiden: [g('km', 80), g('speed', 260), g('rain', 3), g('battle', 3)],
  gekko: [g('km', 100), g('speed', 300), g('clock', 4), g('battle', 3)],
};
registerPages(BOOK, g); // the second-hand lot: pages of their own, but the title does not wait for them
/** One more on every car's page, from the pass (js/gutter.js). Extra: neither the plate frame nor the title waits for it */
export const EXTRA = g('gutter', 20);
const num = v => v.toLocaleString('en-US');
/** Each kind in a few words */
export const TEXT = {
  km: n => `Drive ${n} km together`,
  slide: n => `One slide worth ${num(n)} points`,
  chain: n => `Bank a ${num(n)} point skill chain`,
  speed: n => `Reach ${n} km/h on Tokyo Bay`,
  limit: n => `Win ${n} golds in class-limit events`,
  tofu: n => `Deliver tofu whole ${n} times`,
  slides: n => `Win ${n} drift golds`,
  clock: n => `Win ${n} time trial golds`,
  rain: n => `Win ${n} golds in the rain`,
  battle: n => `Win ${n} highway battles`,
  gutter: n => `Extra: ${n} clean gutter hooks on the pass`,
};
/** Kinds kept as the best ever, not added up */
const BEST = ['slide', 'chain', 'speed'];
export const TITLE = 'Keeper of seven keys';
export const MODELS = Object.keys(BOOK);

export const value = (s, model, kind) => s.book?.[model]?.[kind] || 0;
export const goals = (s, car) =>
  (BOOK[modelOf(car)] || []).map(q => {
    const have = Math.min(q.need, value(s, modelOf(car), q.kind));
    return { ...q, have, done: have >= q.need, text: TEXT[q.kind](q.need) };
  });
/** The extra goal of a car, as one of goals() */
export function extra(s, car) {
  const have = Math.min(EXTRA.need, value(s, modelOf(car), EXTRA.kind));
  return { ...EXTRA, have, done: have >= EXTRA.need, text: TEXT[EXTRA.kind](EXTRA.need) };
}
export const complete = (s, car) => !!BOOK[modelOf(car)] && goals(s, car).every(q => q.done);
export const all = s => MODELS.every(m => complete(s, m));
/** The plate frame is on unless it was switched off */
export const framed = (s, car) => complete(s, car) && !s.book[modelOf(car)].off;
export function toggle(s, car) {
  if (!complete(s, car)) return false;
  const row = s.book[modelOf(car)];
  if (row.off) delete row.off;
  else row.off = 1;
  return true;
}

/** Progress of one kind for the car driven. Nothing is written for a kind its model has no goal of, or one already reached */
export function note(s, car, kind, v) {
  const model = modelOf(car),
    q = kind === EXTRA.kind ? BOOK[model] && EXTRA : BOOK[model]?.find(x => x.kind === kind);
  if (!q || !(v > 0)) return false;
  const old = value(s, model, kind);
  if (old >= q.need) return false;
  const next = Math.min(q.need, BEST.includes(kind) ? Math.max(old, Math.floor(v)) : old + v);
  if (next <= old) return false;
  ((s.book ||= {})[model] ||= {})[kind] = next;
  return next >= q.need;
}

/** The saved field, made safe, or null for none */
export function clean(saved) {
  const out = {};
  for (const m of [...MODELS, ...LOT_IDS]) {
    const row = saved && typeof saved === 'object' && Object.hasOwn(saved, m) ? saved[m] : null;
    if (!row || typeof row !== 'object') continue;
    const keep = {};
    for (const q of [...BOOK[m], EXTRA]) {
      const v = row[q.kind];
      if (typeof v === 'number' && v > 0) keep[q.kind] = Math.min(q.need, v);
    }
    if (row.off === 1 && BOOK[m].every(q => keep[q.kind] >= q.need)) keep.off = 1;
    if (Object.keys(keep).length) out[m] = keep;
  }
  return Object.keys(out).length ? out : null;
}
