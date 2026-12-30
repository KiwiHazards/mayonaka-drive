// A chase told as plain events, and what is made of them without knowing the police: the report after it and its bests.
// `camp.police.wire` is the one place that knows what happened. js/police.js, js/pursuit.js, js/tools.js and js/patrol.js write to
// it; the radio (js/police-radio.js), the report, the slow shots (js/takedown.js) and tests listen. Nobody who listens may draw
// chance or change the drive: an ear is called with (kind, a, b, c) and makes nothing new.
// No DOM, no chance, runs in Node (tools/chase.mjs).

/** Every kind of event, and what comes with it */
export const KINDS = {
  start:
    'heat, why (race: the police join a pursuit race, js/hotrace.js) or what the car that saw you was doing (camp, cruise, plain) or nothing: a chase begins',
  wave: 'n, of: the next group of a "Shake them" is behind you',
  seen: 'they have you in sight for the first time',
  lost: 'out of their sight',
  found: 'in sight again',
  heat: 'level: it went up',
  join: 'unit kind (0 patrol car, 1 interceptor, 2 pursuit special, 3 unmarked, 5 white bike), cars on the road: one more',
  headon: 'road, s: the heavy unit is coming at you down your lane (js/tactics.js, as the next six)',
  dodged: 'clean (true: nothing touched): it is behind you',
  roll: 'road, s: two cars ahead of you slow down side by side',
  rolled: 'you are past them, or they gave it up',
  corner: 'side (-1 left, 1 right), the car: one of them is about to push your rear corner',
  turned: 'kept (true: you held the car): the push is over',
  drop: 'the helicopter will lay spikes ahead unless you leave its light',
  knock: 'the car (pursuit.js), how hard in m/s, by: a police car took a blow',
  crash: 'how hard: you ran into the traffic with them watching',
  out: 'the car, how (wreck or push), unit kind: one of them has had enough',
  block: 'road, s, where the gap is (-1 left, 0 middle, 1 right as you drive): a road block is set',
  through: 'clean (true: nothing touched): you are past it',
  spikes: 'road, s, by (player, police, heli): a strip is laid',
  flat: 'who (player, police, runner): somebody drove over one',
  missed: 'a strip of theirs is behind you, and your tyres are whole',
  heli: 'after whom: the helicopter is up',
  tool: 'name, by (player, police, runner, racer: a rival of a pursuit race)',
  pulled: 'name, racers left, how (police, block): a rival of a pursuit race has been stopped',
  aim: 'a Pursuit Special behind you is lining up its engine lock',
  boxed: 'stopped, with one of them beside you',
  caught: 'heat, fine',
  away: 'heat, cash',
  warn: 'why: a patrol flashes its lamps at you',
  calm: 'let off with a warning',
  duty: 'runaways: you are the police tonight',
  runner: 'what (slows, stops, away), left to stop: a runaway, on a night patrol',
  end: 'everything off the road: a new place or an event began',
  hid: 'you stand in a hiding place with your lamps off (js/hideouts-world.js, as the next four)',
  peek: 'one of them has looked in there and seen nothing',
  siege: 'you are up in Hoshimi Parking, and they stand at its door',
  cool: 'level: they have given up the door, and the heat is one lower',
  fell: 'how many of theirs: you brought something down across the road behind you',
  tick: 'dt, km/h: one step of a chase',
};

/** The emitter. `begin`, `frame` and `finish` keep the order: nothing is found before it was lost, nothing happens after the end */
export function createWire() {
  const ears = [];
  const w = {
    on: false, // a chase is being told
    duty: false, // you are the police: your own side talks
    heat: 0,
    hid: null, // out of their sight; null: they have not seen you yet
    held: false,
    listen(fn) {
      ears.push(fn);
      return () => ears.splice(ears.indexOf(fn), 1);
    },
    /** One event, to everybody. Between chases only what begins one is told */
    tell(kind, a, b, c) {
      if (!w.on && kind !== 'warn' && kind !== 'calm' && kind !== 'end') return;
      for (let i = 0; i < ears.length; i++) ears[i](kind, a, b, c);
    },
    /** A chase starts, or its next group */
    begin(heat, why = '') {
      if (w.on) w.tell('end');
      w.on = true;
      w.duty = false;
      w.heat = heat;
      w.hid = null;
      w.held = false;
      w.tell('start', heat, why);
    },
    /** One more group in a "Shake them": the same chase goes on */
    next(heat, n, of) {
      if (!w.on) return w.begin(heat);
      w.heat = Math.max(w.heat, heat);
      w.hid = null;
      w.held = false;
      w.tell('wave', n, of);
    },
    /** A night in a police car */
    patrol(n) {
      if (w.on) w.tell('end');
      w.on = w.duty = true;
      w.heat = 0;
      w.hid = null;
      w.held = false;
      w.tell('duty', n);
    },
    /** The one way for the heat to fall */
    cool(heat) {
      if (!w.on) return;
      w.heat = heat;
      w.tell('cool', heat);
    },
    /** Every step of a chase: what is true now. The edges become events */
    frame(dt, seen, hidden, heat, held, kmh) {
      if (!w.on) return;
      if (heat > w.heat) {
        w.heat = heat;
        w.tell('heat', heat);
      }
      if (w.hid === null) {
        if (seen) {
          w.hid = false;
          w.tell('seen');
        }
      } else if (hidden !== w.hid) {
        w.hid = hidden;
        w.tell(hidden ? 'lost' : 'found');
      }
      if (held !== w.held) {
        w.held = held;
        if (held) w.tell('boxed');
      }
      w.tell('tick', dt, kmh);
    },
    /** kind: caught, away, or end when nobody won */
    finish(kind, a, b) {
      if (!w.on) return;
      if (kind !== 'end') w.tell(kind, a, b);
      w.tell('end');
      w.on = w.duty = false;
    },
  };
  return w;
}

/** Is this list of [kind, a, b, c] a story that can have happened? Returns '' or what is wrong with it */
export function order(log) {
  let on = false,
    hid = null,
    heat = 0,
    block = false,
    head = false,
    roll = false,
    corner = false,
    door = false,
    won = false;
  for (let i = 0; i < log.length; i++) {
    const [kind, a] = log[i],
      bad = why => `${i} ${kind}: ${why}`;
    if (!(kind in KINDS)) return bad('no such kind');
    if (kind === 'start' || kind === 'duty') {
      if (on) return bad('the last one has not ended');
      on = true;
      hid = null;
      heat = kind === 'start' ? a : 0;
      block = head = roll = corner = door = won = false;
      if (kind === 'start' && !(a >= 1 && a <= 5)) return bad('heat ' + a);
      continue;
    }
    if (kind === 'warn' || kind === 'calm') {
      if (on) return bad('in a chase');
      continue;
    }
    if (kind === 'end') {
      on = false;
      continue;
    }
    if (!on) return bad('no chase is on');
    if (won) return bad('after it was over');
    if (kind === 'seen') {
      if (hid !== null) return bad('seen twice');
      hid = false;
    } else if (kind === 'lost') {
      if (hid !== false) return bad('not in sight');
      hid = true;
    } else if (kind === 'found') {
      if (hid !== true) return bad('was not lost');
      hid = false;
    } else if (kind === 'heat') {
      if (!(a > heat && a <= 5)) return bad(`from ${heat} to ${a}`);
      heat = a;
    } else if (kind === 'hid' || kind === 'peek') {
      if (hid !== true) return bad('they have you in sight');
    } else if (kind === 'siege') door = true;
    else if (kind === 'cool') {
      if (!door) return bad('nobody stood at the door');
      if (!(a >= 1 && a <= heat)) return bad(`from ${heat} to ${a}`);
      heat = a;
      door = false;
    } else if (kind === 'fell') {
      if (!(a >= 0)) return bad('how many?');
    } else if (kind === 'wave') hid = null;
    else if (kind === 'block') block = true;
    else if (kind === 'through') {
      if (!block) return bad('no road block');
      block = false;
    } else if (kind === 'headon') head = true;
    else if (kind === 'dodged') {
      if (!head) return bad('nothing was coming');
      head = false;
    } else if (kind === 'roll') roll = true;
    else if (kind === 'rolled') {
      if (!roll) return bad('no rolling block');
      roll = false;
    } else if (kind === 'corner') corner = true;
    else if (kind === 'turned') {
      if (!corner) return bad('nobody was at the corner');
      corner = false;
    } else if (kind === 'caught' || kind === 'away') won = true;
  }
  return '';
}

// ---------- the report ----------
/** What things cost the city, yen. A made-up sum: it only has to grow with everything that broke */
export const COST = {
  // a patrol car, an interceptor, a pursuit special, an unmarked car, the heavy unit, a white bike, put out
  unit: [2400000, 4200000, 9800000, 3100000, 7600000, 900000],
  knock: 40000, // for each m/s of a blow to one of theirs
  crash: 30000, // and to anybody else's car
  car: 180000,
  strip: 60000, // a strip of spikes used up
  heli: 350000, // an hour of helicopter
  block: 120000, // two cars and their crews across a road
};
const round = v => Math.round(v / 10000) * 10000;
export const FIELDS = ['t', 'top', 'out', 'blocks', 'spikes', 'cost', 'heat'];
const MOST = { t: 86400, top: 999, out: 999, blocks: 999, spikes: 999, cost: 999990000, heat: 5, n: 999999 };

/** Listens to a wire and keeps the numbers of the chase that is running. `done(report, how)` when one ends: how is away or caught */
export function createReport(wire, done) {
  const r = { t: 0, top: 0, out: 0, blocks: 0, spikes: 0, cost: 0, heat: 0, on: false };
  wire.listen((kind, a, b, c) => {
    if (kind === 'start') {
      r.t = r.top = r.out = r.blocks = r.spikes = r.cost = 0;
      r.heat = a;
      r.on = true;
      return;
    }
    if (!r.on) return;
    if (kind === 'tick') {
      r.t += a;
      if (b > r.top) r.top = b;
    } else if (kind === 'heat') r.heat = Math.max(r.heat, a);
    else if (kind === 'out') {
      r.out++;
      r.cost += COST.unit[c] || COST.unit[0];
    } else if (kind === 'knock') r.cost += COST.knock * Math.min(20, b);
    else if (kind === 'crash') r.cost += COST.car + COST.crash * Math.min(20, a);
    else if (kind === 'block') r.cost += COST.block;
    else if (kind === 'through') r.blocks++;
    else if (kind === 'spikes') r.cost += b === 'player' ? 0 : COST.strip;
    else if (kind === 'missed') r.spikes++;
    else if (kind === 'heli') r.cost += COST.heli;
    else if (kind === 'caught' || kind === 'away') {
      r.on = false;
      done?.(sum(r), kind);
    } else if (kind === 'end' || kind === 'duty') r.on = false;
  });
  return r;
}
/** The numbers as they are kept and shown: whole seconds, whole km/h, yen to the nearest ten thousand */
export const sum = r => ({
  t: Math.floor(r.t + 1e-6),
  top: Math.round(r.top),
  out: r.out,
  blocks: r.blocks,
  spikes: r.spikes,
  cost: Math.min(MOST.cost, round(r.cost)),
  heat: r.heat,
});

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  yen = v => '¥' + v.toLocaleString('en');
/** The rows of the card and of Records: [name, value, Japanese, a short name for a narrow card] */
export const rows = r => [
  ['Time', clock(r.t)],
  ['Top speed', r.top + ' km/h'],
  ['Units put out', String(r.out), '', 'Units out'],
  ['Road blocks passed', String(r.blocks), '', 'Blocks passed'],
  ['Spikes missed', String(r.spikes)],
  ['Cost to the city', yen(r.cost), '被害額', 'Damage'],
  ['Heat reached', String(r.heat), '', 'Heat'],
];

/** The save's `chase`: the best of each and how many chases, or null when there is nothing worth keeping */
export function cleanChase(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const n = Math.floor(Number(d.n));
  if (!(n >= 1)) return null;
  const s = { n: Math.min(MOST.n, n) };
  for (const k of FIELDS) {
    const v = Math.floor(Number(d[k]));
    s[k] = v > 0 ? Math.min(MOST[k], v) : 0;
  }
  return s;
}
/** Put a finished chase's report into the save. Returns the fields that are new bests */
export function keep(state, report) {
  const s = (state.chase = cleanChase(state.chase) || { n: 0, t: 0, top: 0, out: 0, blocks: 0, spikes: 0, cost: 0, heat: 0 }),
    best = [];
  s.n = Math.min(MOST.n, s.n + 1);
  for (const k of FIELDS) {
    const v = Math.min(MOST[k], Math.max(0, Math.floor(report[k]) || 0));
    if (v > s[k]) {
      if (s.n > 1 && v > 0) best.push(k);
      s[k] = v;
    }
  }
  return best;
}
