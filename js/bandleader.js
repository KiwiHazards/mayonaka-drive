// The band follows your driving: which parts play, the sax solo over a long slide, and playing on the beat. Rules only,
// no sound and no DOM, so tools/band.mjs can run them. music.js asks the leader before every sixteenth it schedules;
// createGroove (below) tells the leader what the car is doing.

export const PARTS = ['bass', 'drums', 'brush', 'keys', 'guitar', 'tune', 'colour'];
/**
 * The band's energy, 0 to 1, is your speed out of TOP km/h on the loop: where a part comes in and, lower, goes out again.
 * Bass, keys and the song's tune play at every speed; only a chase takes the tune away. LIFT: everything up a little.
 */
export const TOP = 200;
export const POINTS = { drums: [0.28, 0.2], guitar: [0.34, 0.25], colour: [0.62, 0.52], lift: [0.84, 0.76] };
/** What is normal for a road, against the loop, by district: downtown and the pass are slower, the garage slower still */
export const PACE = { 3: 0.7, 4: 0.7, 5: 0.45 };
export const HOLD = 4; // bars a part stays once it has changed
export const SMOOTH = 1.5; // seconds: how slowly the number for your driving moves
export const LONG = 1.2; // seconds of sliding before the sax stands up
export const WINDOW = 0.09; // seconds either side of the beat that count as on time
const LOW = 64,
  HIGH = 86, // the sax's range
  RHYTHM = [
    [0, 3, 6, 8, 11],
    [2, 4, 6, 10, 12],
    [0, 2, 3, 6, 12],
    [4, 6, 8, 9, 10, 14],
    [0, 6, 7, 8, 14],
  ],
  ANSWER = [
    [0, 4, 8],
    [2, 6, 8],
    [3, 4, 10],
  ];

const clamp = x => Math.min(1, Math.max(0, x));

/** Is `now`, a time on the audio clock, close enough to a beat? The sound reaches the ear `latency` late. */
export function onTime(now, latency, anchor, period, window = WINDOW) {
  const d = now - latency - anchor;
  return Math.abs(d - Math.round(d / period) * period) <= window;
}

/** The notes of a chord as pitch classes: what a solo note may be */
export const tones = chord => [...new Set([0, ...chord.iv].map(i => (chord.root + i) % 12))];

export function createLeader() {
  let seed = 7,
    bars = 0,
    level = 0,
    extra = 0, // traffic just passed
    slid = 0,
    gap = 9,
    fresh = 0, // sixteenths left before what drive() said is too old
    nitro = false, // used since the last bar line
    now = false, // and still on
    huntBars = 0,
    full = true,
    lift = false, // nitro, or very fast
    solo = null,
    stood = false; // the sax has played in this bar: the tune waits for the next one
  const car = { hunted: false, heat: 0 };
  const rand = n => ((seed = (seed * 48271) % 2147483647), seed % n);
  const on = {},
    since = {};
  for (const p of PARTS) ((on[p] = p !== 'brush'), (since[p] = -HOLD));
  const out = { solo: null },
    loud = {}; // how loud each part is for this bar

  /** What the driving calls for, before any part is held to its four bars */
  function want(p) {
    if (nitro) return p !== 'brush';
    if (car.hunted) {
      // the bass alone, then drums; a guitar joins them when it gets serious
      if (p === 'bass') return true;
      if (p === 'drums') return huntBars > HOLD;
      return p === 'guitar' && car.heat >= 3 && huntBars > 3 * HOLD;
    }
    if (p === 'bass' || p === 'keys' || p === 'tune') return true;
    if (p === 'brush') return !on.drums;
    const [come, go] = POINTS[p];
    return level >= come ? true : level < go ? false : on[p];
  }
  function bar() {
    bars++;
    huntBars = car.hunted ? huntBars + 1 : 0;
    if (leader.free) {
      // the whole band, as the tune was written
      full = true;
      for (const p of PARTS) ((on[p] = p !== 'brush'), (since[p] = -HOLD));
      return;
    }
    full = false;
    for (const p of PARTS) {
      const w = want(p);
      // nitro may call a part back early, never send one home early
      if (w !== on[p] && (bars - since[p] >= HOLD || (nitro && w))) ((on[p] = w), (since[p] = bars));
    }
    lift = nitro || level >= POINTS.lift[0] || (lift && level >= POINTS.lift[1]);
    // set at the bar line like everything else: standing still the tune is a little further back and the drums are never hard
    const up = lift ? 1.08 : 1;
    for (const p of PARTS) loud[p] = up;
    loud.tune *= 0.8 + 0.2 * clamp(level / 0.3);
    loud.brush *= 0.75 + 0.25 * clamp(level / 0.25);
    loud.drums *= 0.7 + 0.3 * clamp((level - 0.34) / 0.3);
    nitro = now;
  }

  function note(chord, step, strong) {
    const set = tones(chord),
      want_ = strong ? [chord.root, (chord.root + chord.iv[0]) % 12] : set,
      all = [];
    for (let m = LOW; m <= HIGH; m++) if (want_.includes(m % 12)) all.push(m);
    if (step === 0) {
      // nearest to where we are
      return all.reduce((a, m) => (Math.abs(m - solo.last) < Math.abs(a - solo.last) ? m : a));
    }
    if (solo.last > HIGH - 6) solo.dir = -1;
    else if (solo.last < LOW + 6) solo.dir = 1;
    else if (!rand(4)) solo.dir = -solo.dir;
    const next = solo.dir > 0 ? all.filter(m => m > solo.last) : all.filter(m => m < solo.last).reverse();
    return next[Math.min(next.length - 1, rand(5) ? 0 : 1)] ?? all[rand(all.length)];
  }
  /** The solo at step s of the bar: a note {m, l (sixteenths)} or null. chord: the one sounding now */
  function play(s, chord) {
    const sliding = fresh > 0 && slid >= LONG && gap < 0.5;
    if (!solo) {
      if (!sliding || s % 4 || !chord) return null;
      solo = { last: 74 + rand(5), dir: 1, bars: 0, line: null, start: true };
    }
    if (!chord) return null;
    if (!sliding) {
      // the slide is over: one last note on the next beat, on the root or third, and sit down
      if (s % 4) return null;
      const m = note(chord, 0, true);
      solo = null;
      return { m, l: Math.min(6, 16 - s, s < 8 ? 8 - s : 8), end: true };
    }
    if (s === 0 || !solo.line) {
      const answer = solo.bars++ % 2 === 1,
        list = answer ? ANSWER : RHYTHM;
      solo.line = list[rand(list.length)];
    }
    // the first note comes at once, on the beat where the sax stood up
    if (!solo.line.includes(s) && !solo.start) return null;
    solo.start = false;
    const after = solo.line.find(x => x > s) ?? 16,
      m = note(chord, 1, s % 8 === 0);
    solo.last = m;
    // never held over into the next chord
    return { m, l: Math.max(1, Math.min(after - s, 6, (s < 8 ? 8 : 16) - s)) };
  }

  const leader = {
    free: false, // the whole band: the switch is off for a moment, or you are choosing a song
    /** What the car does, every step of the game. v: m/s. floor: the least the level may be. pace: PACE of the road */
    drive(dt, c) {
      fresh = 9;
      car.hunted = !!c.hunted;
      car.heat = c.heat || 0;
      now = !!c.nitro;
      if (now) nitro = true;
      if (c.sliding) ((slid = gap < 0.5 ? slid + dt : dt), (gap = 0));
      else gap += dt;
      extra *= Math.exp(-dt / 4);
      const target = clamp(Math.max(c.floor || 0, (c.v * 3.6) / (TOP * (c.pace || 1)) + (c.sliding ? 0.08 : 0) + extra));
      level += (target - level) * (1 - Math.exp(-dt / SMOOTH));
    },
    /** A car has been passed */
    passed() {
      extra = Math.min(0.08, extra + 0.03);
    },
    /** For sixteenth s of the bar. Returns the gain of every part and the solo's note, or null: play it as written */
    step(s, chord) {
      if (s === 0) (bar(), (stood = false));
      if (fresh > 0) fresh--;
      if (full && leader.free) return ((solo = null), null);
      for (const p of PARTS) {
        const changed = since[p] === bars;
        // a short fade: in over half a bar, out over the first beat
        out[p] = (loud[p] || 1) * (on[p] ? (changed ? 0.4 + 0.6 * Math.min(1, s / 8) : 1) : changed && s < 4 ? 0.6 * (1 - s / 4) : 0);
      }
      out.solo = play(s, chord);
      out.soloing = stood ||= !!solo || !!out.solo;
      return out;
    },
    has: p => on[p],
    get lifted() {
      return lift && !leader.free;
    },
    get level() {
      return level;
    },
    get bars() {
      return bars;
    },
    /** For the lamps and signs: how much of their own beat they show */
    get breath() {
      return leader.free ? 1 : 0.35 + 0.65 * level;
    },
  };
  return leader;
}

/** Fans for the n-th thing in a row on the beat: every third one pays, a little more each time */
export const beatFans = n => (n % 3 ? 0 : Math.min(60, (20 * n) / 3));

/** What joins the leader to the campaign (camp.groove). Draws no chance numbers: it is called from camp.traffic. */
export function createGroove(camp) {
  const leader = createLeader();
  const car = { v: 0, sliding: false, nitro: false, hunted: false, heat: 0, floor: 0 };
  let calm = 1, // seconds since the car last slid
    held = true;
  const groove = {
    leader,
    on: false, // the switch, and the campaign is being driven: set by main.js
    row: 0, // on the beat in a row. It and `idle` go back with a rewind
    idle: 0,
    step(dt) {
      if (dt <= 0) return;
      const b = camp.body;
      car.v = b.speed;
      car.pace = PACE[camp.E.S?.di] || 1;
      car.sliding = Math.abs(b.beta) > 0.21 && b.speed > 11 && b.u > 0;
      car.nitro = !!b.burning;
      car.hunted = camp.police.state === 'chase';
      car.heat = camp.police.heat;
      car.floor = camp.mode === 'run' ? 0.32 : 0; // in an event the drums stay up
      leader.drive(dt, car);
      if (car.sliding) {
        if (calm > 0.6 && !held) groove.hit();
        calm = 0;
      } else calm += dt;
      if (b.shifted && camp.manual && b.speed > 12) groove.hit();
      held = false;
      if ((groove.idle += dt) > 12) groove.row = 0;
    },
    /** A rewind is running: a slide found again on the other side of it is not a new one */
    hold() {
      held = true;
    },
    /** A gear change, a near miss or the start of a slide. Off the beat costs nothing but the row */
    hit() {
      if (!groove.on) return;
      if (!camp.E.P.onBeat?.()) {
        groove.row = 0;
        return;
      }
      groove.idle = 0;
      const n = ++groove.row,
        fans = beatFans(n);
      if (fans) {
        camp.career.state.fans += fans;
        camp.rewind.bank(0, fans); // a rewind takes them back
      }
      camp.E.pop(n < 2 ? 'On time' : `On time ×${n}${fans ? `  +${fans} fans` : ''}`, fans ? 'cash' : 'skill');
    },
  };
  return groove;
}
