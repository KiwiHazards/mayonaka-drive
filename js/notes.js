// Your own notes on every event: how often you tried, how the last go went, how long the first medal and the first gold took.
// Written when an event ends or is left, shown on its card. Data and words only, no DOM.
//
// state.notes[eventId] = {n: goes that reached an end, q: left early, m: the go of the first medal, g: of the first gold,
//   v: last time, score or place (0: did not finish), t: gold then (it goes by the class of the car), w: 1 if won, car, cls}
const MOST = 9999,
  EARLY = 10; // seconds: leaving sooner than this was no go
const whole = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? Math.min(MOST, Math.floor(+v)) : d),
  real = v => (Number.isFinite(+v) && +v > 0 ? +v : 0),
  own = (o, k) => !!o && Object.hasOwn(o, k);

/** The saved field, made safe, or null for none */
import { gone } from './sell.js';
export function cleanNotes(saved, events, cars, classes) {
  const out = {};
  for (const id of Object.keys(events)) {
    const o = own(saved, id) ? saved[id] : null;
    if (!o || typeof o !== 'object') continue;
    const n = whole(o.n),
      q = whole(o.q);
    if (!n && !q) continue;
    const x = (out[id] = { n });
    if (q) x.q = q;
    for (const k of ['m', 'g']) if (whole(o[k]) && o[k] <= n) x[k] = whole(o[k]);
    if (!n) continue;
    x.v = real(o.v);
    if (real(o.t)) x.t = real(o.t);
    if (o.w) x.w = 1;
    if (cars.includes(o.car)) x.car = o.car;
    if (classes.includes(o.cls)) x.cls = o.cls;
  }
  return Object.keys(out).length ? out : null;
}

const scored = e => e.type === 'drift' || e.type === 'jump' || e.type === 'train',
  timed = e => !['race', 'pursuit', 'duel', 'drift', 'jump', 'train'].includes(e.type);

/** An event has ended. r: what campaign.js measured, medal: what it was worth, had: the medal before, gold: the target then */
export function ended(state, e, r, { medal, had, gold, car, cls }) {
  const x = ((state.notes ||= {})[e.id] ||= { n: 0 });
  x.n = Math.min(MOST, x.n + 1);
  if (medal && !had) x.m = x.n;
  if (medal === 'gold' && had !== 'gold') x.g = x.n;
  const v =
    e.type === 'race' || e.type === 'pursuit'
      ? r.place
      : scored(e)
        ? r.won === false && e.type !== 'drift'
          ? 0
          : r.score
        : r.won === false && e.type !== 'duel'
          ? 0
          : r.time;
  x.v = Math.round(real(v) * 100) / 100;
  delete x.t;
  delete x.w;
  if (gold > 0 && (timed(e) || scored(e))) x.t = Math.round(gold * 100) / 100;
  if (e.type === 'duel' ? r.won : medal) x.w = 1;
  if (car) x.car = car;
  else delete x.car; // a police car (patrol.js)
  x.cls = cls;
  return x;
}
/** Left, or started again, before its end */
export function left(state, e, time) {
  if (!e || !(time > EARLY)) return false;
  const x = ((state.notes ||= {})[e.id] ||= { n: 0 });
  x.q = Math.min(MOST, (x.q || 0) + 1);
  return true;
}

const PLACE = ['', '1st', '2nd', '3rd'],
  many = v => Math.round(v).toLocaleString('en-US');
/** How far the last go was from gold: '1.2 s off gold', '' once it was there */
export function off(e, x) {
  if (!x.v || !x.t) return '';
  if (scored(e)) return x.v >= x.t ? '' : `${many(Math.ceil(x.t - x.v))} short of gold`;
  return x.v <= x.t ? '' : `${Math.max(0.1, Math.ceil((x.v - x.t) * 10) / 10).toFixed(1)} s off gold`;
}
/** How the last go went. clock: seconds in words */
export function last(e, x, clock) {
  if (!x.n) return '';
  if (e.type === 'race' || e.type === 'pursuit') return x.v ? `${PLACE[x.v] || x.v + 'th'} place` : 'Not finished';
  if (e.type === 'duel') return x.w ? 'Won' : 'Lost';
  if (!x.v) return 'Not finished';
  return [scored(e) ? many(x.v) : clock(x.v), off(e, x)].filter(Boolean).join(', ');
}
/** '4 · gold on the 3rd' */
export function tries(x) {
  const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'),
    how = x.g ? `gold on the ${nth(x.g)}` : x.m ? `first medal on the ${nth(x.m)}` : '';
  return [x.n ? String(x.n) : '', x.q ? `${x.q} left early` : '', how].filter(Boolean).join(' · ');
}
/** All of it as plain text, to paste somewhere: one line an event, in the order of the campaign */
export function sheet(state, events, { clock, carName }) {
  const lines = events
    .filter(e => own(state.notes, e.id))
    .map(e => {
      const x = state.notes[e.id],
        d = state.done[e.id];
      return [
        `${e.name} (${e.type}, chapter ${e.chapter})`,
        'tries ' + tries(x),
        d ? `best ${d.medal}${d.best ? ' ' + (scored(e) ? many(d.best) : clock(d.best)) : ''}` : 'no medal',
        x.n ? 'last ' + last(e, x, clock) : '',
        x.car ? `${carName(x.car)}${x.cls ? ', class ' + x.cls : ''}${gone(state, x.car) ? ', sold' : ''}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    });
  return ['Mayonaka drive, my events', ...lines].join('\n');
}
