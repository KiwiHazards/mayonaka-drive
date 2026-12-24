// Last train (終電): a race against the final train of the night. A line is a list of stations on the loop; reach each before its
// doors close. The train leaves with you: a moment after you reach a station, or when its time is up. The next station's time is
// counted from there. Where the train is depends only on the event's clock and when each station was reached, so it goes back by
// itself when the clock is rewound and plays again in a film. Doors are held a second for someone close behind.
// The timetable and the doors are pure data (Node too, tools/train.mjs). The railway, train and stations: js/districts/tracks.js.
import { STATIONS, CARS, PITCH, createRailway } from './districts/tracks.js';

export const LAP = 6420, // metres of the loop
  OFF = [0, 1920, 4140], // where each district begins on it (campaign.js G)
  SWAP = 150,
  DWELL = 4, // seconds the doors stand open at a station
  HOLD = 1, // held for you, when you are this close behind
  CLOSE = 70,
  STOP = 14, // the train's nose stops this far past the line you must cross
  AHEAD = 90, // and starts this far ahead of you
  GO = 1.5, // it leaves this long after you arrive
  EASE = 2.5, // seconds to get up to speed, and to stop
  EARLY = 2, // it means to be in this much before you
  PACE = [0.9, 1.18, 0.95, 1.35], // what it expects of you: first leg, the second, and the least and most after
  TOP = 95; // m/s: the fastest it will run

export { STATIONS };
/** The three lines, by event. pace: the doors close at this many times the reference driver's time (career.parFn) */
export const LINES = {
  train2: { cls: 'B', name: 'Shore line', jp: '潮風線', stops: ['todai', 'hoshimi', 'tsukikage'], pace: 1.36 },
  train3: { cls: 'A', name: 'Moon line', jp: '月影線', stops: ['hoshimi', 'asanagi', 'shioiri', 'todai'], pace: 1.3 },
  train4: { cls: 'S', name: 'Night loop', jp: '終夜環状線', stops: ['tsukikage', 'shioiri', 'todai', 'hoshimi', 'asanagi'], pace: 1.55 },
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
/** The reference driver's time for each leg. par(ev): that driver's time over ev.dist metres */
export function legTimes(ev, par) {
  const to = distances(ev).map((d, i) => par({ ...ev, id: `${ev.id}:${i}`, dist: d }));
  return to.map((t, i) => t - (to[i - 1] || 0));
}
/** How long each station's doors wait, seconds from the train leaving the one before */
export function timetable(ev, par) {
  return legTimes(ev, par).map(t => Math.round(t * LINES[ev.line].pace * 2) / 2);
}

/** A run of the train from x0 at v0 m/s, to stand at x1 after `T` seconds (longer if that would take more than it has) */
function stretch(x0, v0, x1, T) {
  const r = Math.min(EASE, T / 3),
    far = x1 - x0;
  let v = (far - (v0 * r) / 2) / (T - r);
  if (v > TOP || v < 8) {
    v = Math.max(8, Math.min(TOP, v));
    T = (far - (v0 * r) / 2) / v + r;
  }
  return { x0, v0, x1, v, r, T: Math.max(T, 2 * r) };
}
/** Where a stretch has got to after t seconds, and how fast */
function along({ x0, v0, x1, v, r, T }, t) {
  if (t <= 0) return [x0, v0];
  if (t >= T) return [x1, 0];
  if (t < r) return [x0 + v0 * t + ((v - v0) * t * t) / (2 * r), v0 + ((v - v0) * t) / r];
  if (t > T - r) return [x1 - (v * (T - t) * (T - t)) / (2 * r), (v * (T - t)) / r];
  return [x0 + (r * (v0 + v)) / 2 + v * (t - r), v];
}

/** A run of a line: the doors, what has been reached and what that is worth. Times are the event's clock. */
export class Run {
  /** d: metres to each station. legs: seconds each leg's doors wait. ref: the reference driver's time for each leg */
  constructor(d, legs, ref = legs) {
    this.d = d;
    this.legs = legs;
    this.ref = ref;
    this.made = []; // when each station was reached
    this.held = []; // when each station's doors were held, or nothing
  }
  /** When the train leaves station i */
  leaves(i, t = Infinity) {
    const shut = this.shuts(i);
    return this.made[i] != null && this.made[i] <= t ? Math.min(shut, this.made[i] + GO) : shut;
  }
  /** When station i's time is up, counted from the train leaving the one before */
  close(i) {
    return (i ? this.leaves(i - 1) : 0) + this.legs[i];
  }
  /** When the doors at station i shut */
  shuts(i) {
    return this.close(i) + (this.held[i] != null ? HOLD : 0);
  }
  /**
   * The train at time t: {x: metres its nose is from the start line, i: the leg, arrives, leaves: at the station that ends it}.
   * It runs for where it expects you to be, going by the leg you drove last. Nothing later than t counts.
   */
  at(t) {
    const n = this.d.length;
    let x = AHEAD,
      v = 0,
      start = 0;
    for (let i = 0; ; i++) {
      const last = i === n,
        seen = i > 0 && this.made[i - 1] != null && this.made[i - 1] <= t;
      let run;
      if (last) run = stretch(x, v, this.d[n - 1] + STOP + 1500, 40);
      else {
        const you = (seen ? this.made[i - 1] : start) + this.pace(i, seen) * this.ref[i];
        run = stretch(x, v, this.d[i] + STOP, Math.max(6, Math.min(this.legs[i] - DWELL, you - EARLY - start)));
      }
      const leaves = last ? Infinity : this.leaves(i, t);
      if (t < leaves) return { x: along(run, t - start)[0], i, arrives: last ? Infinity : start + run.T, leaves };
      [x, v] = along(run, leaves - start);
      start = leaves;
    }
  }
  /**
   * How long leg i is expected to take you, as a share of the reference time. The first leg starts from a standstill and is its
   * own; after it the reference is kinder, and the train goes by the legs you have driven.
   */
  pace(i, seen) {
    if (i === 0) return PACE[0];
    if (i === 1 || !seen) return PACE[1];
    let sum = 0;
    for (let k = 1; k < i; k++) sum += (this.made[k] - this.made[k - 1]) / this.ref[k];
    return Math.max(PACE[2], Math.min(PACE[3], (sum / (i - 1) + PACE[1]) / 2));
  }
  /** The nose of the train at time t, metres from the start line */
  nose(t) {
    return this.at(t).x;
  }
  /** 0 shut to 1 open, at time t (negative before GO) */
  doors(t) {
    const ramp = q => Math.max(0, Math.min(1, q));
    if (t < 0) return ramp((-t - 0.4) / 0.6); // at the start: shutting as the count ends
    const { arrives, leaves } = this.at(t);
    return t < arrives ? 0 : Math.min(ramp((t - arrives) / 0.5), ramp((leaves - t) / 0.5));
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
    if (t >= this.close(i) && this.held[i] == null && left < CLOSE) this.held[i] = t;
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
      par = e => camp.career.parFn(e, this.line.cls);
    this.run = new Run(d, timetable(ev, par), legTimes(ev, par));
    this.beep = 0;
    this.ended = null; // S.t when the event ended: the train goes on leaving behind the result
    const E = camp.E;
    railway ||= createRailway(camp);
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
    const c = this.camp,
      r = this.run;
    let t = this.time;
    if (c.mode === 'done') t += c.E.S.t - (this.ended ??= c.E.S.t);
    else this.ended = null;
    this.now = t;
    this.shown(t);
  }
  /** The train and stations as they are at time t: a film gives its own (js/replay.js) */
  shown(t) {
    const r = this.run;
    let next = 0;
    while (next < r.d.length - 1 && r.made[next] <= t) next++;
    railway.draw(this.camp, r.nose(Math.max(0, t)), r.doors(t), next);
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
      train = r.at(t),
      ahead = train.x - c.gone, // metres the front of the train is past the car
      tail = ahead - CARS * PITCH; // and its end
    return {
      line: this.line.jp,
      stops: this.line.stops,
      made: this.count,
      name: st.name,
      jp: st.jp,
      left: Math.max(0, r.shuts(i) - t),
      far: Math.max(0, r.d[i] - c.gone),
      gap: tail > 0 ? tail : Math.min(0, ahead),
      open: train.i === i && t >= train.arrives && t < train.leaves,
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
        train = h.open
          ? h.held
            ? 'Doors held for you'
            : 'Doors open'
          : gap === 0
            ? 'Train beside you'
            : `Train ${gap} m ${h.gap > 0 ? 'ahead' : 'behind'}`,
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
