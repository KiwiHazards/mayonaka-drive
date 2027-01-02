// Dares: short challenges that come up by themselves in free roam. No menu and no start: a line says what, and you take it by doing it.
// Left alone it goes, and costs nothing. What there is, when it fits, how far it has got, pay and the save. Pure (Node too);
// the line on the road is js/dares-ui.js.
import { LOSE, after } from './clean.js';

const { min, max, round, floor } = Math,
  TIME = 1.25; // on every clock below: room for one mistake
const num = n => n.toLocaleString('en-US'),
  WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'],
  many = (n, one, more = one + 's') => `${WORDS[n]} ${n === 1 ? one : more}`,
  big = s => s[0].toUpperCase() + s.slice(1),
  ten = v => round(v / 10) * 10;

/**
 * The kinds. a: what is asked at each of the three levels. fits(w): is this the place for it? ask(a, w): the number it comes to there.
 * text: the line. secs(a, w): the clock once it runs. on(q, d): is it being done? go(d, q, dt): move d.n on, or set d.lost.
 * w, where the player is: busy (traffic about), open (nobody's narrow road), street, twoway, draft, grid, train, fresh (no
 * chain under way), top (km/h the car can do).
 * q, this step: v (m/s), km/h as kmh, slide (points of the slide under way), total (what the chain would pay), wrong, draft, touched (a knock), slip (js/perks.js)
 */

export const KINDS = {
  near: {
    a: [2, 3, 4],
    fits: w => w.busy,
    text: a => big(many(a, 'near miss', 'near misses')),
    secs: a => 20 + a * 7,
    move: name => name.startsWith('Near miss'),
  },
  two: {
    a: [1, 1, 2],
    fits: w => w.busy,
    text: a => (a > 1 ? 'Between two cars, twice' : 'Squeeze between two cars'),
    secs: () => 60,
    move: n => n === 'Between two cars',
  },
  weave: {
    a: [1, 1, 2],
    fits: w => w.busy && w.open,
    text: a => (a > 1 ? 'Weave through traffic, twice' : 'Weave past three cars'),
    secs: () => 55,
    move: n => n === 'Weave',
  },
  sling: {
    a: [1, 2, 2],
    fits: w => w.busy && w.draft,
    text: a => `${big(many(a, 'slingshot'))} out of a slipstream`,
    secs: a => 25 + a * 20,
    move: n => n === 'Slingshot',
  },
  corner: {
    a: [1, 2, 3],
    fits: w => w.grid,
    text: a => `Slide round ${many(a, 'corner')}`,
    secs: a => 25 + a * 20,
    move: n => n === 'Slide round the corner',
  },
  train: { a: [1, 1, 1], fits: w => w.train, text: () => 'Pass the green train', secs: () => 70, move: n => n === 'Past the train' },
  slide: {
    a: [300, 600, 1100],
    fits: () => true,
    text: a => `One slide of ${num(a)} points`,
    secs: () => 45,
    best: q => q.slide,
  },
  chain: {
    a: [1000, 3500, 9000],
    fits: w => w.busy && w.fresh, // a new one, not what is already there
    text: a => `A chain of ${num(a)} points`,
    secs: (a, w, l) => 45 + l * 15,
    best: q => q.total,
  },
  wall: { a: [1, 2, 3], fits: w => w.open, text: a => `Slide along a wall for ${many(a, 'second')}`, secs: () => 45, hold: q => q.wall },
  wrong: {
    a: [3, 4, 6],
    fits: w => w.twoway && w.busy,
    text: a => `${a} seconds on the wrong side`,
    secs: a => 20 + a * 2,
    hold: q => q.wrong,
  },
  draft: {
    a: [2, 3, 4], // in all: the traffic is slower than a slipstream needs, so each one is short
    fits: w => w.busy && w.draft,
    text: a => `${a} seconds in a slipstream`,
    secs: a => 25 + a * 3,
    hold: q => q.draft > 0.25,
  },
  fast: {
    a: [0.48, 0.55, 0.62],
    fits: w => w.open && !w.street,
    ask: (a, w) => ten(min(a * w.top, 300)),
    text: a => `Hold ${a} km/h for five seconds`,
    secs: () => 40,
    aim: () => 5,
    hold: (q, d) => q.kmh >= d.a,
    strict: true, // in one go
  },
  run: {
    a: [800, 1200, 1600],
    fits: w => w.open,
    text: (a, d) => `${num(a)} metres in ${d.secs} seconds`,
    secs: (a, w, l) => round(a / ((w.street ? [0.32, 0.36, 0.4] : [0.38, 0.43, 0.48])[l] * (min(w.top, 270) / 3.6))),
    on: q => q.v > 16,
    go: (d, q, dt) => (d.n += q.v * dt),
  },
  clean: {
    a: [500, 900, 1300],
    fits: () => true,
    text: (a, d) => `${num(a)} metres over ${d.least} km/h without a knock`,
    least: w => (w.open && !w.street ? 70 : 50),
    secs: (a, w) => round((a / ((w.open && !w.street ? 70 : 50) / 3.6)) * 1.15),
    on: (q, d) => q.kmh >= d.least,
    go(d, q, dt) {
      d.slow = q.kmh < d.least ? (d.slow || 0) + dt : 0;
      if (d.slow > 4) d.lost = true;
      d.n += q.v * dt;
      if (q.touched) d.n = after(d.n, q.slip, d.a * LOSE);
    },
  },
};
export const IDS = Object.keys(KINDS);
export const WAIT = 15, // seconds a dare stands there before it goes
  READ = 2.5, // before its clock can start: time to read it
  FIRST = 30, // seconds of driving before the first one
  REST = [40, 75], // and between two
  IDLE = [70, 120]; // after one that was left alone
/** How hard: by chapter, and harder after some in a row */
export const levelOf = (chapter, row) => max(0, min(2, floor((chapter - 1) / 2) + (row >= 3 ? 1 : 0)));

/** One that fits here. rand: 0 to 1; last: the kinds of the last few, not again so soon; more: js/perks.js `dare` */
export function deal(w, level, rand, last = [], more = 0) {
  const all = IDS.filter(k => KINDS[k].fits(w)),
    fresh = all.filter(k => !last.includes(k)),
    from = fresh.length ? fresh : all,
    k = from[min(from.length - 1, floor(rand() * from.length))],
    K = KINDS[k],
    a = K.ask ? K.ask(K.a[level], w) : K.a[level],
    d = { k, l: level, a, n: 0, aim: K.aim ? K.aim(a) : a, secs: round(K.secs(a, w, level) * TIME * (1 + more)), wait: 0, t: -1 };
  if (K.least) d.least = K.least(w);
  d.text = K.text(a, d);
  return d;
}
/** A move has gone into the skill chain */
export function move(d, name) {
  const K = KINDS[d.k];
  if (!K.move?.(name) || d.wait < READ) return;
  if (d.t < 0) d.t = 0;
  d.n++;
}
/** One step. Returns 'won', 'lost', 'gone' (never taken) or null */
export function step(d, q, dt) {
  const K = KINDS[d.k];
  d.wait += dt;
  if (d.t < 0) {
    // not taken yet: doing it starts the clock
    const at = K.on ? K.on(q, d) : K.hold ? K.hold(q, d) : K.best ? K.best(q) > d.aim * 0.12 : false;
    if (d.wait >= READ && at) d.t = 0;
    else return d.wait > WAIT ? 'gone' : null;
  }
  d.t += dt;
  if (K.best) d.n = max(d.n, K.best(q));
  else if (K.hold) d.n = K.hold(q, d) ? d.n + dt : K.strict ? 0 : d.n;
  else K.go?.(d, q, dt);
  if (d.lost) return 'lost';
  if (d.n >= d.aim) return 'won';
  return d.t >= d.secs ? 'lost' : null;
}
/** 0 to 1 */
export const share = d => max(0, min(1, d.n / d.aim));
/** How far it has got, in words: only where it is a count */
export const count = d => (KINDS[d.k].move && d.aim > 1 ? `${min(d.n, d.aim)} of ${d.aim}` : '');

const CASH = [30000, 50000, 80000, 120000, 160000],
  FANS = [15, 25, 40, 60, 80],
  HARD = [1, 1.5, 2.2],
  ROW = 0.25, // more for each one in a row before it
  MOST = 4;
/** With the police after you: as many times the pay as the heat they are at */
export const times = heat => max(1, min(5, floor(heat) || 0));
/** What one pays. row: how many were met in a row before it; heat: of the chase it was met in, or 0 */
export function pay(chapter, level, row, heat = 0) {
  const c = max(0, min(4, chapter - 1)),
    k = HARD[level] * (1 + ROW * min(MOST, row)) * times(heat);
  return { cash: round((CASH[c] * k) / 1000) * 1000, fans: round(FANS[c] * k) };
}

// The save, `state.dares`, only once one has been met: n met in all, best row
const whole = (v, most) => (Number.isFinite(v) ? max(0, min(most, floor(v))) : 0);
export function cleanDares(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const n = whole(saved.n, 1e6);
  return n ? { n, best: max(1, min(n, whole(saved.best, 1e6))) } : null;
}
/** One has been met, the row-th in a row */
export function met(state, row) {
  const s = (state.dares ||= { n: 0, best: 0 });
  s.n++;
  s.best = max(s.best, row);
}
