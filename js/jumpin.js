// Jump into traffic: the kinds of car you can borrow, the challenges, what they pay and what the save keeps.
// Pure data and rules, no DOM and no three.js, so career.js can use it and Node can test it (tools/jumpin.mjs).
// In the game: jumpin-ui.js. Words: jumpin-lines.js.
// The borrowed car is never one of yours: nothing here touches a car, its parts, its book or its distance. A win is fans and a name.
import { clamp } from './kit.js';
import { PEOPLE, BY_ID } from './jumpin-lines.js';

export { PEOPLE, BY_ID };

const spec = o => ({
  drag: 0.36,
  aero: 0,
  slide: 0.2,
  turbo: 0,
  nitro: 0,
  shift: 0.25,
  redline: 6500,
  voice: 'four',
  ...o,
});
/** ty: the traffic model's name. lag: how fast the wheel and the pedal answer (per second), pace: the speed a clock is set by, m/s.
 *  top and corner: how the test driver takes it. big, tall: what the chase camera stands back and up by. roll: how far it leans */
export const KINDS = {
  kei: {
    ty: 'Kei van',
    name: 'Kei van',
    jp: '軽バン',
    colour: '#8ff5dc',
    lag: 12,
    pace: 13.4,
    top: 24,
    corner: 9,
    big: -0.5,
    tall: 0.1,
    roll: 1.2,
    spec: spec({
      power: 46e3,
      mass: 780,
      grip: 1.0,
      drive: 'rwd',
      drag: 0.4,
      brake: 1.1,
      steer: 1.25,
      gears: [8, 14, 20, 26, 31],
      shift: 0.2,
      redline: 8200,
      voice: 'kei',
    }),
  },
  taxi: {
    ty: 'Taxi',
    name: 'Taxi',
    jp: 'タクシー',
    colour: '#ffc24a',
    lag: 5,
    pace: 14.6,
    top: 27,
    corner: 9,
    big: 0.3,
    tall: 0,
    roll: 1.15,
    spec: spec({ power: 84e3, mass: 1420, grip: 0.97, drive: 'rwd', brake: 0.95, steer: 1, gears: [12, 20, 29, 38, 44] }),
  },
  saloon: {
    ty: 'Saloon',
    name: 'Saloon',
    jp: 'セダン',
    colour: '#c9b8ff',
    lag: 4,
    pace: 15.4,
    top: 30,
    corner: 9,
    big: 0.5,
    tall: 0,
    roll: 0.9,
    spec: spec({
      power: 140e3,
      mass: 1680,
      grip: 1.02,
      drive: 'rwd',
      brake: 1.05,
      steer: 0.95,
      gears: [13, 23, 33, 43, 52],
      voice: 'six',
      shift: 0.3,
    }),
  },
  coupe: {
    ty: 'Coupe',
    name: 'Coupe',
    jp: 'クーペ',
    colour: '#ff7ab0',
    lag: 9,
    pace: 16.2,
    top: 31,
    corner: 10,
    big: -0.1,
    tall: 0,
    roll: 0.9,
    spec: spec({
      power: 108e3,
      mass: 1060,
      grip: 1.1,
      drive: 'rwd',
      brake: 1.2,
      steer: 1.15,
      gears: [13, 22, 32, 41, 50],
      shift: 0.18,
      redline: 7600,
    }),
  },
  truck: {
    ty: 'Decorated truck',
    name: 'Truck',
    jp: 'デコトラ',
    colour: '#ff6a3d',
    lag: 1.7,
    pace: 11.4,
    top: 22,
    corner: 7,
    big: 4.6,
    tall: 1.5,
    roll: 1.5,
    spec: spec({
      power: 165e3,
      mass: 9200,
      grip: 0.84,
      drive: 'rwd',
      drag: 2,
      brake: 0.56,
      steer: 1.1,
      gears: [5, 9, 13, 18, 22, 25],
      shift: 0.45,
      redline: 3200,
      voice: 'vee',
    }),
  },
  bus: {
    ty: 'City bus',
    name: 'City bus',
    jp: '都バス',
    colour: '#7ac8ff',
    lag: 1.4,
    pace: 10.8,
    top: 20,
    corner: 7,
    big: 6.2,
    tall: 1.6,
    roll: 1.8,
    spec: spec({
      power: 140e3,
      mass: 10800,
      grip: 0.82,
      drive: 'rwd',
      drag: 2.2,
      brake: 0.52,
      steer: 1.1,
      gears: [5, 9, 13, 18, 22],
      shift: 0.55,
      redline: 3000,
      voice: 'vee',
    }),
  },
  // js/haulers.js, on the expressways and never downtown (js/mix.js)
  lorry: {
    ty: 'Flatbed lorry',
    name: 'Lorry',
    jp: '平ボディ',
    colour: '#ffd27a',
    lag: 1.8,
    pace: 11.6,
    top: 21,
    corner: 7,
    big: 4,
    tall: 0.9,
    roll: 1.7,
    // pulls hard from low down in short gears, runs out of breath early, and the timber leans on it
    spec: spec({
      power: 150e3,
      mass: 8100,
      grip: 0.85,
      drive: 'rwd',
      drag: 1.7,
      brake: 0.6,
      steer: 1.2,
      gears: [4, 7, 11, 15, 19, 23],
      shift: 0.38,
      redline: 2900,
      voice: 'vee',
    }),
  },
  coach: {
    ty: 'Night bus',
    name: 'Night bus',
    jp: '夜行バス',
    colour: '#a9b4ff',
    lag: 1.3,
    pace: 13.6,
    top: 25,
    corner: 7,
    big: 7.4,
    tall: 1.9,
    roll: 1.25,
    // the longest and heaviest there is, built for one long night: slow to answer, then it runs and runs
    spec: spec({
      power: 265e3,
      mass: 13800,
      grip: 0.83,
      drive: 'rwd',
      drag: 1.9,
      brake: 0.55,
      steer: 1.05,
      gears: [6, 11, 17, 23, 29, 34],
      shift: 0.5,
      redline: 2600,
      voice: 'vee',
    }),
  },
};
/** Models that drive like a kind they are not named after */
const LIKE = { Dekotora: 'truck', 'Flower van': 'kei' };
export const KIND_OF = { ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v.ty, k])), ...LIKE };

// ---------------------------------------------------------------- the challenges
/** len: metres of road asked for. base: seconds on top of len / pace. For care: the g the load stands, braking and cornering */
export const TASKS = {
  ogata: { len: 1150, base: 8 },
  kanae: { len: 1300, base: 40, brake: 0.42, turn: 0.46 },
  sakamoto: { len: 960, base: 34 },
  teru: { len: 1250, base: 24, gates: 8, miss: 2, gap: 1.15 },
  gonda: { len: 1350, base: 45, brake: 0.25, turn: 0.34 },
  goro: { len: 1300, base: 12 },
  kuroda: { len: 1450, base: 40, brake: 0.5, turn: 0.4 },
  mori: { len: 1600, base: 7 },
  rei: { len: 1700, base: 7 },
  sho: { len: 1250, base: 20, gates: 8, miss: 2, gap: 1.15 },
  hayashi: { len: 900, base: 40 },
  ichiro: { len: 1250, base: 45, brake: 0.25, turn: 0.33 },
  genzo: { len: 1250, base: 34, gates: 8, miss: 2, gap: 1.15 },
  natsuko: { len: 1900, base: 40, brake: 0.22, turn: 0.3 },
};
export const GATE_EVERY = 105, // metres between two pairs of cones
  STOP_SPEED = 2.5, // m/s: stopped enough
  REACH = 16; // metres: there
/** Seconds allowed for len metres of road, the way it came out */
export const limitOf = (id, len) => Math.round(len / KINDS[BY_ID[id].kind].pace + TASKS[id].base);

/** A challenge under way. n: stops or gates actually laid. */
export class Run {
  constructor(id, len, n = 0) {
    this.id = id;
    this.p = BY_ID[id];
    this.task = TASKS[id];
    this.limit = limitOf(id, len);
    this.len = len;
    this.n = n;
    this.done = 0; // stops made or gates passed
    this.missed = 0;
    this.load = 0;
    this.at = -9; // when the last knock was, and what it was worth
    this.worth = 0; // care: 1 and it is spoilt
    this.time = 0;
    this.x = 0; // g felt sideways and along, a moment behind
    this.y = 0;
    this.end = null; // {won, why}
  }
  get rule() {
    return this.p.rule;
  }
  get left() {
    return Math.max(0, this.limit - this.time);
  }
  finish(won, why) {
    this.end ||= { won, why };
    return this.end;
  }
  /** One step. side, along: what the car is doing to its load, in g (along: minus is braking) */
  step(dt, side = 0, along = 0) {
    if (this.end) return this.end;
    this.time += dt;
    if (this.rule === 'care') {
      const k = 1 - Math.exp(-dt / 0.3),
        t = this.task;
      this.x += (clamp(side, -1.5, 1.5) - this.x) * k;
      this.y += (clamp(along, -1.5, 1.5) - this.y) * k;
      const over = Math.max(0, -this.y - t.brake) * 1.5 + Math.max(0, Math.abs(this.x) - t.turn) * 0.8;
      this.load = clamp(this.load + (over || -0.006) * dt, 0, 1);
      if (this.load >= 1) return this.finish(false, 'load');
    }
    if (this.time >= this.limit) return this.finish(false, 'time');
    return null;
  }
  /** A wall or a car, v: how hard in m/s */
  knock(v) {
    if (this.end || this.rule !== 'care' || v < 0.8) return null;
    // scraping along a car is one knock, not one a frame: within a second only a harder one adds, and only what it is harder by
    const worth = Math.min(0.45, (v - 0.8) * 0.09),
      was = this.time - this.at < 1.2 ? this.worth : 0;
    if (worth <= was) return null;
    if (!was) this.at = this.time;
    this.worth = worth;
    this.load = Math.min(1, this.load + worth - was);
    return this.load >= 1 ? this.finish(false, 'load') : null;
  }
  /** A gate went by. through: between the cones */
  gate(through) {
    if (this.end) return this.end;
    if (through) this.done++;
    else this.missed++;
    if (this.missed > this.task.miss) return this.finish(false, 'cones');
    return this.done + this.missed >= this.n ? this.finish(true, 'there') : null;
  }
  /** Stopped at a stop, or reached the place */
  arrive() {
    if (this.end) return this.end;
    if (this.rule === 'stops') {
      this.done++;
      return this.done >= this.n ? this.finish(true, 'there') : null;
    }
    return this.finish(true, 'there');
  }
}

// ---------------------------------------------------------------- pay and the save
export const FANS = { first: 60, again: 20 }; // small: the cheapest event pays several hundred
/** The save's `jumps`: the people you have done it for. Only there once there is one. Anything else is dropped */
export function cleanJumps(d) {
  if (!Array.isArray(d)) return null;
  const out = [...new Set(d.filter(id => typeof id === 'string' && Object.hasOwn(BY_ID, id)))];
  return out.length ? out : null;
}
/** A win: fans, and the name kept. Nothing else in the save changes. Returns the fans */
export function pay(state, id) {
  if (!Object.hasOwn(BY_ID, id)) return 0;
  const had = state.jumps?.includes(id),
    fans = had ? FANS.again : FANS.first;
  state.fans += fans;
  if (!had) (state.jumps ||= []).push(id);
  return fans;
}
/** Who drives this kind of car tonight: the one you have not done it for yet, else turn and turn about. not: who drove last */
export function personFor(kind, done = [], turn = 0, not = null) {
  const two = PEOPLE.filter(p => p.kind === kind),
    fresh = two.filter(p => !done.includes(p.id) && p.id !== not),
    pool = fresh.length ? fresh : two.filter(p => p.id !== not);
  return (pool.length ? pool : two)[turn % (pool.length || two.length)];
}
