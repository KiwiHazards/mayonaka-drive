// Prize tickets (福引券) and the three machines of Fukubiki Hall: tickets, odds, prizes and the save. Data and rules only, no DOM and
// no three.js. The screen and the show are js/luck-ui.js.
// Honest: draw() decides, pays and writes in one go, before anything moves. The show only tells what is already in the save.
// How many tickets there are is never stored: it is what has been earned by playing (read from the save, so nothing pays twice)
// plus what the machines and the nights have given (`got`), less what has been spent (`used`).
import { gain } from './proto.js';
import { dayNo, isDay } from './nightly.js';

/** The two paints found nowhere else (js/fleet.js PAINTS) */
export const PAINTS = [
  { id: 15, name: 'Fukubiki vermilion', jp: '福引朱' },
  { id: 16, name: 'Lantern gold', jp: '提灯金' },
];
/** Money for one share, by chapter */
export const BASE = [40000, 80000, 150000, 250000, 400000];
export const FANS = [200, 500, 1000, 1800, 3000];
/** A save from before the hall brings this many of the tickets it had already earned */
export const WELCOME = 10;
/** A token for sure at the latest on this wheel spin without one */
export const SURE = 25;
/** The fans of the club's levels (js/fanclub.js LEVELS) */
const CLUB_AT = [1000, 5000, 15000, 30000, 60000, 120000, 250000];
const MOST = 99999;

// ---------------------------------------------------------------- the machines
export const MACHINES = [
  { id: 'wheel', name: 'Midnight wheel', jp: '真夜中ルーレット', cost: 1, verb: 'Spin', say: 'Twelve plates. It stops where it stops.' },
  { id: 'drum', name: 'The drum', jp: 'ガラポン', cost: 3, verb: 'Turn the crank', say: 'One turn, one ball. Better odds.' },
  { id: 'capsule', name: 'Capsules', jp: 'ガチャ', cost: 1, verb: 'Turn the knob', say: 'Twenty-four little things for the dashboard.' },
];
export const MACHINE = Object.fromEntries(MACHINES.map(m => [m.id, m]));

// kind: cash (n shares), fans (n shares), tickets (n), figure, paint (cash n if both are owned), token
const p = (w, kind, n = 1, extra = {}) => ({ w, kind, n, ...extra });
/** The wheel's twelve plates, in order round it. w: weight, of 1000 */
export const WHEEL = [
  p(170, 'cash', 1),
  p(140, 'fans', 1),
  p(70, 'figure'),
  p(110, 'tickets', 1),
  p(120, 'cash', 2.5),
  p(30, 'paint', 8),
  p(140, 'cash', 1.5),
  p(75, 'fans', 3),
  p(60, 'cash', 6),
  p(40, 'tickets', 3),
  p(30, 'cash', 20, { jackpot: true }),
  p(15, 'token'),
];
/** The drum's balls. w: weight, of 100 */
export const BALLS = [
  p(42, 'cash', 2, { ball: 'white', jp: '白' }),
  p(25, 'fans', 4, { ball: 'green', jp: '緑' }),
  p(16, 'cash', 6, { ball: 'blue', jp: '青' }),
  p(8, 'paint', 15, { ball: 'red', jp: '赤' }),
  p(9, 'token', 1, { ball: 'gold', jp: '金' }),
];

export const SETS = [
  {
    id: 'cars',
    name: 'Night cars',
    jp: '夜の車',
    figures: ['Midnight coupe', 'Wedge', 'Kei box', 'Old sedan', 'Tofu truck', 'Taxi', 'Patrol car', 'Racing one'],
  },
  {
    id: 'cats',
    name: 'Lucky cats',
    jp: '招き猫',
    figures: ['White cat', 'Black cat', 'Gold cat', 'Calico', 'Red cat', 'Blue cat', 'Sleeping cat', 'Driver cat'],
  },
  {
    id: 'food',
    name: 'Night food',
    jp: '夜食',
    figures: ['Ramen', 'Onigiri', 'Taiyaki', 'Dango', 'Nigiri', 'Gyoza', 'Melon soda', 'Yakitori'],
  },
];
/** Every figure: { id: 'cars0', set, i, name } */
export const FIGURES = SETS.flatMap(s => s.figures.map((name, i) => ({ id: s.id + i, set: s.id, i, name })));

// ---------------------------------------------------------------- tickets
const whole = v => (Number.isFinite(+v) && +v > 0 ? Math.min(MOST, Math.floor(+v)) : 0);
export const clubLevel = fans => CLUB_AT.filter(x => fans >= x).length;
/** Earned by playing, as the save has it: [{ name, n }] */
export function sources(s) {
  const done = Object.entries(s.done || {});
  return [
    { name: 'First gold on an event', n: done.filter(([, r]) => r.medal === 'gold').length },
    { name: 'Duels won', n: done.filter(([id, r]) => id.startsWith('duel') && r.medal).length },
    { name: 'Cups won, two each', n: Object.values(s.cups || {}).reduce((a, r) => a + 2 * (r[2] || 0), 0) },
    { name: 'Fan club levels', n: clubLevel(s.fans || 0) },
  ];
}
const earned = s => sources(s).reduce((a, x) => a + x.n, 0);
const entry = s => (s.luck ||= baseOf(s));
const baseOf = s => {
  const b = Math.max(0, earned(s) - WELCOME);
  return b ? { base: b } : {};
};
/** Is tonight's free ticket still to be had? A clock put back gets nothing */
export const freeDue = (s, today) => isDay(today) && (!s.luck?.night || dayNo(today) > dayNo(s.luck.night));
export function tickets(s) {
  const l = s.luck || baseOf(s);
  return Math.max(0, earned(s) + (l.got || 0) - (l.base || 0) - (l.used || 0));
}
/** The hall is entered: tonight's free ticket. Says whether one was given */
export function visit(s, today) {
  const l = entry(s);
  if (!freeDue(s, today)) return false;
  l.night = today;
  l.got = whole((l.got || 0) + 1);
  return true;
}
/** All three of tonight's list are done (js/nightly-ui.js) */
export function listDone(s) {
  const l = entry(s);
  l.got = whole((l.got || 0) + 2);
}
export const paintsOf = s => s.luck?.paint || [];
export const owned = s => s.luck?.caps || [];
export const dry = s => s.luck?.dry || 0;
/** Wheel spins within which a token is certain */
export const sureIn = s => Math.max(1, SURE - dry(s));

// ---------------------------------------------------------------- drawing a prize
const pick = (list, r) => {
  let x = r * list.reduce((a, q) => a + q.w, 0);
  const i = list.findIndex(q => (x -= q.w) < 0);
  return i < 0 ? list.length - 1 : i;
};
/** A figure into the collection, or money for a double */
function figure(s, out, rand, base) {
  const l = s.luck,
    have = new Set(l.caps),
    f = FIGURES[Math.min(FIGURES.length - 1, Math.floor(rand() * FIGURES.length))];
  out.figure = f.id;
  if (have.has(f.id)) {
    out.double = true;
    out.cash = base;
    return;
  }
  (l.caps ||= []).push(f.id);
  have.add(f.id);
  const set = SETS.find(x => x.id === f.set);
  if (set.figures.every((_, i) => have.has(set.id + i)) && !l.sets?.includes(set.id)) {
    (l.sets ||= []).push(set.id);
    gain(s, 'won');
    out.set = set.id;
  }
}
/**
 * One go at a machine. Spends the tickets, draws, pays and writes into the save `s` at once; the caller saves and only then shows.
 * Returns null when there are not enough tickets. chapter: 1 to 5. rand: chance, 0 to 1
 */
export function draw(s, id, { chapter = 1, rand = Math.random } = {}) {
  const m = MACHINE[id];
  if (!m || tickets(s) < m.cost) return null;
  const l = entry(s),
    c = Math.max(0, Math.min(4, Math.floor(chapter) - 1)),
    base = BASE[c];
  l.used = whole((l.used || 0) + m.cost);
  const out = { machine: id };
  if (id === 'capsule') {
    out.kind = 'figure';
    figure(s, out, rand, base);
  } else {
    const list = id === 'wheel' ? WHEEL : BALLS;
    let i = pick(list, rand());
    if (id === 'wheel' && list[i].kind !== 'token' && dry(s) >= SURE - 1) {
      i = list.findIndex(q => q.kind === 'token');
      out.sure = true;
    }
    const q = list[i];
    Object.assign(out, { i, kind: q.kind, ...(q.ball ? { ball: q.ball } : {}), ...(q.jackpot ? { jackpot: true } : {}) });
    if (id === 'wheel') l.dry = whole((l.dry || 0) + 1);
    if (q.kind === 'cash') out.cash = base * q.n;
    else if (q.kind === 'fans') out.fans = FANS[c] * q.n;
    else if (q.kind === 'tickets') {
      out.tickets = q.n;
      l.got = whole((l.got || 0) + q.n);
    } else if (q.kind === 'token') {
      gain(s, 'won');
      delete l.dry;
    } else if (q.kind === 'figure') figure(s, out, rand, base);
    else if (q.kind === 'paint') {
      const next = PAINTS.find(x => !l.paint?.includes(x.id));
      if (next) {
        (l.paint ||= []).push(next.id);
        out.paint = next.id;
      } else out.cash = base * q.n;
    }
    if (out.set || out.kind === 'token') delete l.dry;
  }
  if (out.cash) s.cash += out.cash;
  if (out.fans) s.fans += out.fans;
  return out;
}

/** What a prize is called, in the machine's list and on the banner. yen: how money is written */
export function words(q, chapter, yen) {
  const c = Math.max(0, Math.min(4, Math.floor(chapter) - 1));
  if (q.kind === 'cash') return yen(BASE[c] * q.n);
  if (q.kind === 'fans') return `${(FANS[c] * q.n).toLocaleString('en-US')} fans`;
  if (q.kind === 'tickets') return q.n === 1 ? '1 ticket' : `${q.n} tickets`;
  if (q.kind === 'token') return 'Prototype token';
  if (q.kind === 'figure') return 'A capsule figure';
  return 'A hall paint';
}
export const odds = (list, q) => `${+((q.w * 100) / list.reduce((a, x) => a + x.w, 0)).toFixed(1)}%`;

/** The saved field, made safe, or null for none */
export function cleanLuck(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {},
    list = (v, ok) => (Array.isArray(v) ? [...new Set(v)].filter(ok) : []);
  for (const k of ['used', 'got', 'base', 'dry']) if (whole(raw[k])) out[k] = whole(raw[k]);
  if (isDay(raw.night)) out.night = raw.night;
  const caps = list(raw.caps, id => FIGURES.some(f => f.id === id)),
    sets = list(raw.sets, id => SETS.some(x => x.id === id)),
    paint = list(raw.paint, n => PAINTS.some(x => x.id === n));
  if (caps.length) out.caps = caps;
  if (sets.length) out.sets = sets;
  if (paint.length) out.paint = paint;
  return out;
}
