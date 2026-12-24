// Last train (終電): a race against the final train of the night. A line is a list of stations on the loop; reach each before its
// doors close. The train is a timetable: where it is depends only on the event's clock, so it is always fair and goes back by itself
// when the clock is rewound. The one thing the player changes: doors are held a second for someone close behind.
// The timetable and the doors are pure data (Node too, tools/train.mjs). The railway, train and stations: js/districts/tracks.js.
import { createRailway, createStops } from './districts/tracks.js';

export const LAP = 6420, // metres of the loop
  OFF = [0, 1920, 4140], // where each district begins on it (campaign.js G)
  SWAP = 150,
  DWELL = 4, // seconds the doors stand open at a station
  HOLD = 1, // held for you, when you are this close behind
  CLOSE = 70,
  STOP = 14, // the train's nose stops this far past the line you must cross
  AHEAD = 24, // and starts this far ahead of you
  EASE = 6; // seconds to get up to speed, and to stop

export const STATIONS = {
  hoshimi: { di: 0, s: 1400, name: 'Hoshimizaka', jp: '星見坂' },
  tsukikage: { di: 1, s: 900, name: 'Tsukikagebashi', jp: '月影橋' },
  asanagi: { di: 1, s: 1800, name: 'Asanagi', jp: '朝凪' },
  shioiri: { di: 2, s: 700, name: 'Shioiri', jp: '汐入' },
  todai: { di: 2, s: 1500, name: 'Todaimae', jp: '灯台前' },
};
/** The three lines, by event. pace: the doors close at this many times the reference driver's time (career.parFn) */
export const LINES = {
  train2: { name: 'Shore line', jp: '潮風線', stops: ['todai', 'hoshimi', 'tsukikage'], pace: 1.12 },
  train3: { name: 'Moon line', jp: '月影線', stops: ['hoshimi', 'asanagi', 'shioiri', 'todai'], pace: 1.12 },
  train4: { name: 'Night loop', jp: '終夜環状線', stops: ['tsukikage', 'shioiri', 'todai', 'hoshimi', 'asanagi'], pace: 1.11 },
};

export const loopAt = (di, s) => (((OFF[di] + s - SWAP) % LAP) + LAP) % LAP;

/** Metres from the start of an event to each of its stations, in order */
export function distances(ev) {
  let at = loopAt(ev.di, ev.s),
    d = 0;
  return LINES[ev.line].stops.map(id => {
    const g = loopAt(STATIONS[id].di, STATIONS[id].s);
    d += (g - at + LAP) % LAP;
    at = g;
    return d;
  });
}
/** When the doors close at each station, seconds from GO. par(ev): the reference driver's time over ev.dist metres */
export function timetable(ev, par) {
  return distances(ev).map((d, i) => Math.round(par({ ...ev, id: `${ev.id}:${i}`, dist: d }) * LINES[ev.line].pace * 2) / 2);
}

/** How far the nose has gone `t` seconds into a leg of `len` metres that takes `T` seconds */
function leg(t, T, len) {
  if (t <= 0) return 0;
  if (t >= T) return len;
  const r = Math.min(EASE, T / 3),
    v = len / (T - r);
  return t < r ? (v * t * t) / (2 * r) : t > T - r ? len - (v * (T - t) * (T - t)) / (2 * r) : v * (t - r / 2);
}

/** A run of a line: the doors, what has been reached and what that is worth. Times are the event's clock. */
export class Run {
  constructor(d, close) {
    this.d = d;
    this.close = close;
    this.made = []; // when each station was reached
    this.held = []; // when each station's doors were held, or nothing
  }
  /** When the doors at station i shut */
  shuts(i) {
    return this.close[i] + (this.held[i] != null ? HOLD : 0);
  }
  /** The nose of the train at time t, metres from the start line */
  nose(t) {
    let from = AHEAD,
      dep = 0;
    for (let i = 0; i < this.d.length; i++) {
      const to = this.d[i] + STOP,
        arrive = this.close[i] - DWELL;
      if (t < this.shuts(i) || i === this.d.length - 1) return from + leg(t - dep, arrive - dep, to - from);
      from = to;
      dep = this.shuts(i);
    }
    return from;
  }
  /** 0 shut to 1 open, at time t (negative before GO) */
  doors(t) {
    const ramp = v => Math.max(0, Math.min(1, v));
    if (t < 0) return ramp((-t - 0.4) / 0.6); // at the start: shutting as the count ends
    for (let i = 0; i < this.d.length; i++) {
      const arrive = this.close[i] - DWELL,
        end = this.shuts(i);
      if (t < arrive) return 0;
      if (t < end + 0.01) return Math.min(ramp((t - arrive) / 0.7), ramp((end - t) / 0.6));
    }
    return 0;
  }
  /** One step: gone metres at time t. Returns {made: i} or {missed: i} or null. Forgets what a rewind has undone. */
  step(t, gone) {
    while (this.made.length && this.made[this.made.length - 1] > t) this.made.pop();
    for (let i = 0; i < this.d.length; i++) if (this.held[i] > t) this.held[i] = null;
    const i = this.made.length;
    if (i >= this.d.length) return null;
    const left = this.d[i] - gone;
    if (left <= 0 && t <= this.shuts(i)) {
      this.made.push(t);
      return { made: i };
    }
    if (t >= this.close[i] && this.held[i] == null && left < CLOSE) this.held[i] = t;
    return t > this.shuts(i) ? { missed: i } : null;
  }
  /** Seconds to spare at station i, once reached */
  spare(i) {
    return Math.max(0, this.shuts(i) - this.made[i]);
  }
  /** Seconds early in all: what the medals are for */
  get early() {
    return this.made.reduce((a, _, i) => a + this.spare(i), 0);
  }
  get done() {
    return this.made.length === this.d.length;
  }
}

// ---------------------------------------------------------------- in the game
let railway = null; // built the first time a line is raced, and kept

/** The event under way, for the campaign (camp.train) */
export class LastTrain {
  constructor(camp, ev) {
    this.camp = camp;
    this.ev = ev;
    this.line = LINES[ev.line];
    const d = distances(ev),
      par = e => camp.career.parFn(e, ev.cls);
    this.run = new Run(d, timetable(ev, par));
    this.stops = createStops(this.line.stops.map((id, i) => ({ ...STATIONS[id], d: d[i] })));
    this.beep = 0;
    const E = camp.E;
    railway ||= createRailway(E);
    railway.show(this);
    this.draw();
    E.pop(`${this.line.name}: ${d.length} stations`, 'skill');
  }
  get count() {
    return this.run.made.length;
  }
  /** In place of the event rules of the campaign, once a step while the clock runs */
  rules() {
    const c = this.camp,
      r = this.run,
      said = r.step(c.time, c.gone),
      name = i => STATIONS[this.line.stops[i]].name;
    c.score = r.early;
    if (said?.made != null) {
      const i = said.made;
      c.E.pop(`${name(i)}  ${r.spare(i).toFixed(1)} s early`, 'good');
      c.E.P.sfx?.('chime');
      if (r.done) c.end(true);
    } else if (said) c.end(false, `The doors closed at ${name(said.missed)}`);
    else {
      // the last three seconds are counted
      const left = Math.ceil(r.shuts(r.made.length) - c.time);
      if (left !== this.beep && left <= 3 && left > 0) c.E.P.sfx?.('count');
      this.beep = left;
    }
  }
  /** The event's clock: negative during the count down */
  get time() {
    return this.camp.mode === 'grid' ? -this.camp.t0 : this.camp.time;
  }
  draw() {
    const t = this.time,
      r = this.run;
    railway.draw(this.camp, r.nose(Math.max(0, t)), r.doors(t), Math.min(this.count, r.d.length - 1));
  }
  /** Where the next station is, for the maps */
  get mark() {
    const i = Math.min(this.count, this.run.d.length - 1),
      st = STATIONS[this.line.stops[i]];
    return { road: ['roppongi', 'shinjuku', 'bay'][st.di], s: st.s, lat: -9, friend: true, name: st.name };
  }
  hud() {
    const c = this.camp,
      r = this.run,
      n = r.d.length,
      i = Math.min(this.count, n - 1),
      st = STATIONS[this.line.stops[i]],
      t = Math.max(0, this.time),
      gap = r.nose(t) - c.gone - AHEAD;
    return {
      line: this.line.jp,
      stops: this.stops,
      made: this.count,
      name: st.name,
      jp: st.jp,
      left: Math.max(0, r.shuts(i) - t),
      far: Math.max(0, r.d[i] - c.gone),
      gap,
      open: t >= r.close[i] - DWELL && t < r.shuts(i),
      held: r.held[i] != null,
    };
  }
  leave() {
    railway.hide();
  }
}

// ---------------------------------------------------------------- the line of stations at the top of the screen
export function createTrainHud() {
  if (!document.querySelector('link[href="train.css"]'))
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'train.css' }));
  const make = (tag, cls, ...kids) => {
    const e = Object.assign(document.createElement(tag), { className: cls });
    e.append(...kids);
    return e;
  };
  const name = make('b', ''),
    jp = make('small', ''),
    left = make('strong', ''),
    note = make('span', 'tr-note'),
    dots = make('div', 'tr-line'),
    el = make('div', 'hud-train', dots, make('div', 'tr-next', name, jp, left), note);
  jp.lang = 'ja';
  el.hidden = true;
  let was = null,
    made = -1,
    last = '';
  return {
    el,
    set(h) {
      el.hidden = !h;
      if (!h) return;
      if (h.stops !== was || h.made !== made) {
        if (h.stops !== was) dots.replaceChildren(...h.stops.map(() => make('i', '')));
        was = h.stops;
        made = h.made;
        [...dots.children].forEach((d, i) => (d.className = i < made ? 'made' : i === made ? 'next' : ''));
      }
      const gap = Math.round(Math.abs(h.gap) / 5) * 5,
        train = h.open ? (h.held ? 'Doors held for you' : 'Doors open') : gap < 15 ? 'Train beside you' : `Train ${gap} m ${h.gap > 0 ? 'ahead' : 'behind'}`,
        key = `${h.name}|${h.left.toFixed(1)}|${train}|${Math.round(h.far / 10)}`;
      if (key === last) return;
      last = key;
      name.textContent = h.name;
      jp.textContent = h.jp;
      left.textContent = h.left.toFixed(1);
      note.textContent = `${train} · ${h.far < 995 ? Math.round(h.far / 10) * 10 + ' m' : (h.far / 1000).toFixed(1) + ' km'} to go`;
      el.classList.toggle('open', h.open);
      el.classList.toggle('late', h.left < 4);
    },
  };
}
