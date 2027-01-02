// The grand loop (event loop1): once round the whole big map and back to where you began. Its route as data, where you are along it,
// the split at each change of place, and what happens when you leave it. Pure data and maths: no DOM, so it also runs in Node.
// The event itself is in js/career.js. In it the slip roads, side roads and gates are open as in free roam (js/campaign.js shut).
import { ROAD, route, exits, streets } from './net.js';
import { PLACES } from './places.js';

export const START = { road: 'bay', s: 1334 }, // the start and finish line, on Tokyo Bay before the slip road to the Wangan line
  GRID = 1320, // an event puts a lone car 14 m past its spot
  LENGTH = 46990; // metres, checked by tools/grandloop.mjs
/** Places on the way round, in order: [road, s, which way the car faces there] */
const VIA = [
  [START.road, START.s, 1],
  ['wangan', 7000, 1],
  ['shonan', 1500, 1],
  ['kurokami', 3000, -1],
  ['tama', 9000, 1],
  ['chuodo', 2000, 1],
  ['shinjuku', 1000, 1],
  [START.road, START.s, 1],
];
/** What a split is called, by the place it was driven in */
const NAMES = {
  bay: ['Tokyo Bay', '東京湾'],
  wangan: ['Wangan line', '湾岸線'],
  shonan: ['Shonan coast', '湘南'],
  kurokami: ['Mt Kurokami', '黒髪山'],
  tama: ['Tama valley', '多摩'],
  chuodo: ['Chuo Expressway', '中央道'],
  shinjuku: ['Shinjuku', '新宿'],
};
/** Gold pace in km/h by class, from the automatic drive (docs/reports/63.md) */
const GOLD_KMH = { D: 138, C: 146, B: 153, A: 160, S: 166, X: 174, YY: 180, ZZ: 186 };
/** Gold time of the grand loop in seconds */
export const grandPar = cls => LENGTH / ((GOLD_KMH[cls] || GOLD_KMH.D) / 3.6);

const SHORT = 400, // metres under which a stretch (a slip road, a side road) is no place to be put back on
  LOST = 250, // metres back from the farthest point reached that count as the wrong way
  PAST = 120; // and past the end of a stretch that count as a missed turn

let made = null;
/** The stretches of the loop: {road, a, b, dir, len, at (metres before it), stage}. And its stages: {name, jp, at, len} */
export function loop() {
  if (made) return made;
  const was = streets.ramps,
    legs = [];
  streets.ramps = true;
  for (let i = 0; i + 1 < VIA.length; i++) {
    const [road, s, dir] = VIA[i],
      r = route({ road, s, dir, lat: -2.1 * dir }, { road: VIA[i + 1][0], s: VIA[i + 1][1] }, null);
    for (const l of r.legs) {
      const p = legs[legs.length - 1];
      if (p?.road === l.road) p.b = l.b;
      else legs.push({ ...l });
    }
  }
  streets.ramps = was;
  const stages = [];
  let at = 0;
  for (const l of legs) {
    l.len = Math.abs(l.b - l.a);
    l.dir = Math.sign(l.b - l.a) || 1;
    l.at = at;
    const id = PLACES[ROAD[l.road].di].id;
    let g = stages[stages.length - 1];
    if (g?.id !== id) stages.push((g = { id, name: NAMES[id][0], jp: NAMES[id][1], at, len: 0 }));
    g.len += l.len;
    l.stage = stages.length - 1;
    at += l.len;
  }
  return (made = { legs, stages, len: at });
}

const two = n => String(n).padStart(2, '0');
const time = t => `${Math.floor(t / 60)}:${two(Math.floor(t % 60))}.${Math.floor((t * 10) % 10)}`;

/** One run of the event */
export class GrandRun {
  constructor(camp) {
    this.camp = camp;
    this.i = 0; // the stretch under the wheels
    this.best = 0; // farthest along it
    this.splits = []; // {name, jp, t: this stage, at: since the start}
    this.away = false; // being put back
    this.backs = 0;
  }
  get leg() {
    return loop().legs[this.i];
  }
  /** "Shonan coast 3/8", for the HUD */
  get label() {
    const { stages } = loop(),
      k = this.leg.stage;
    return `${stages[k].name} ${k + 1}/${stages.length}`;
  }
  /** The finish line, once on the last stretch */
  get finish() {
    return this.i === loop().legs.length - 1 ? { ...START, name: 'Finish', di: ROAD[START.road].di } : null;
  }
  /** Where the map's line leads: a little way into the next place, and at last the finish */
  get goal() {
    const { legs, stages } = loop(),
      next = stages[this.leg.stage + 1];
    if (!next) return { ...START, name: 'Finish' };
    const L = legs.find(l => l.stage === this.leg.stage + 1 && l.len > SHORT);
    return { road: L.road, s: L.a + L.dir * 300, name: next.name };
  }
  /** Along the loop from the start line, metres */
  get gone() {
    return this.leg.at + Math.max(0, Math.min(this.leg.len, (this.camp.body.s - this.leg.a) * this.leg.dir));
  }
  /** Each step of the run, and when the world changes */
  step() {
    const c = this.camp;
    if (c.mode !== 'run' || this.away) return;
    const { legs, stages, len } = loop(),
      road = c.road;
    if (road !== this.leg.road) {
      // the next stretch, one after (half a slip road may be passed between two steps), or the one before: turned round
      const j = [this.i + 1, this.i + 2, this.i - 1].find(k => legs[k]?.road === road);
      if (j === undefined) return this.back();
      this.i = j;
      this.best = 0;
      c.marks();
    }
    const L = this.leg,
      d = (c.body.s - L.a) * L.dir;
    this.best = Math.max(this.best, Math.min(d, L.len));
    // each place once only, however often the car goes back and forth over the change
    while (this.splits.length < L.stage) {
      const g = stages[this.splits.length];
      this.split(g);
    }
    c.gone = this.gone;
    c.left = Math.max(0, len - c.gone);
    if (this.i === legs.length - 1 && d >= L.len - 0.5) {
      this.split(stages[stages.length - 1]);
      return void c.end(true);
    }
    if (d > L.len + PAST || d < this.best - LOST) this.back();
  }
  split(g) {
    const c = this.camp,
      before = this.splits.length ? this.splits[this.splits.length - 1].at : 0;
    this.splits.push({ name: g.name, jp: g.jp, t: c.time - before, at: c.time });
    c.E.pop(`${g.name} ${time(c.time - before)}, total ${time(c.time)}`, 'skill');
  }
  /** At the swap in a tunnel: the road to go over to, never another one. null: this is not the way */
  swap(from, dir) {
    const { legs } = loop(),
      L = this.leg;
    if (from === L.road) {
      const to = legs[this.i + (dir === L.dir ? 1 : -1)]?.road;
      if (to && exits(from, dir).includes(to)) return to;
    }
    return null;
  }
  /** Off the route: back onto it a little before where it was left. The clock runs on */
  back() {
    if (this.away) return;
    this.away = true;
    this.backs++;
    const c = this.camp,
      { legs } = loop();
    let i = this.i,
      best = this.best;
    // a slip road or side road is too short to start again on: back to the road that leads to it
    while (i > 0 && legs[i].len < SHORT) best = legs[--i].len;
    const L = legs[i],
      d = Math.max(0, Math.min(best - 150, L.len - 250));
    const put = () => {
      if (c.grand !== this || c.mode !== 'run') return;
      this.i = i;
      this.best = d;
      c.put(ROAD[L.road].di, L.a + L.dir * d, -2.1 * L.dir, 0, L.road);
      if (L.dir < 0) c.body.place(c.body.s, 2.1, 0, Math.PI);
      this.away = false;
      c.marks();
      c.E.rig.snap = true;
      c.E.pop('Wrong way. Back on the loop', 'warn');
    };
    c.E.fade ? c.E.fade(put) : put();
  }
}

/** The splits on the results card. h: the page's element maker */
export const splitRows = (h, splits) =>
  splits?.length
    ? h(
        'div',
        { class: 'cm-unlocks' },
        h('h3', {}, 'Splits ', h('span', { lang: 'ja', text: '区間' })),
        h(
          'dl',
          { class: 'cm-facts' },
          splits.map(p => h('div', {}, h('dt', { text: p.name }), h('dd', { text: `${time(p.t)} (${time(p.at)})` }))),
        ),
      )
    : null;
