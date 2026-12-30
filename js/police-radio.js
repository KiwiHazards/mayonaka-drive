// The police radio as you read it: which line is said when, one at a time, the important ones first. Listens to the wire of
// js/chase.js and knows nothing else of the police. No DOM and no chance (a line is picked by counting), so nothing here can
// move the drive or the tape of js/rewind.js. Runs in Node (tools/chase.mjs). The words are in js/police-lines.js, the line on
// the screen in js/chase-ui.js.
import { LINES, UNITS, ROADS } from './police-lines.js';

export const SHOW = 3, // seconds a line stays
  GAP = 0.35, // of nothing between two
  STALE = 2.5, // small talk that has waited this long is no longer true, and is left out
  FIT = 52, // letters a filled line may have (a Japanese one counts as two)
  CHAT = [9, 13, 10, 15, 11]; // seconds between two lines about nothing much
/** How much a line matters. From 7 up it cuts off whatever is being said */
export const RANK = {
  block: 9,
  headon: 9,
  roll: 8,
  drop: 8,
  corner: 7,
  caught: 9,
  away: 9,
  spikes: 8,
  heli: 7,
  stopsAll: 7,
  heat: 6,
  start: 6,
  wave: 6,
  out: 6,
  pulled: 6,
  stops: 6,
  duty: 6,
  through: 5,
  dodged: 5,
  rolled: 5,
  turned: 5,
  lost: 5,
  found: 5,
  boxed: 5,
  flat: 5,
  gone: 5,
  seen: 4,
  join: 4,
  tool: 4,
  aim: 7,
  missed: 3,
  fell: 7,
  siege: 6,
  cool: 6,
  peek: 4,
  hid: 3,
  warn: 4,
  calm: 4,
  knock: 2,
  crash: 2,
  slows: 3,
  chat: 1,
};

// ---------- words ----------
/** A colour as an officer would say it, from a paint's hex */
export function colourOf(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0,
    r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255,
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    d = hi - lo,
    light = (hi + lo) / 2,
    sat = d === 0 ? 0 : d / (1 - Math.abs(2 * light - 1));
  if (light < 0.07) return 'black';
  if (sat < 0.24) return light > 0.74 ? 'white' : light > 0.5 ? 'silver' : light < 0.14 ? 'black' : 'grey';
  if (light > 0.86) return 'white';
  let h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 16 || h >= 338) return 'red';
  if (h < 42) return light < 0.36 ? 'brown' : sat < 0.62 && light > 0.5 ? 'gold' : 'orange';
  if (h < 68) return sat < 0.62 || light < 0.44 ? 'gold' : 'yellow';
  if (h < 172) return 'green';
  if (h < 200) return 'teal';
  if (h < 252) return light < 0.24 ? 'navy' : 'blue';
  if (h < 300) return 'purple';
  return 'pink';
}
export const COLOURS = [
  'black',
  'white',
  'silver',
  'grey',
  'red',
  'brown',
  'gold',
  'orange',
  'yellow',
  'green',
  'teal',
  'navy',
  'blue',
  'purple',
  'pink',
];
/** "Hayama Tsubame GT" is a Tsubame on the air; a model that is a number ("Falkner 93 Turbo") goes by its maker */
export const modelWord = name => {
  const w = String(name || '').split(' ');
  return (/^[A-Za-z]/.test(w[1] || '') ? w[1] : w[1] && w[0]) || String(name || 'car');
};
/** Which way a car points: a is the heading of js/kit.js paths, 0 looks up the map */
export const wayOf = a => ['north', 'east', 'south', 'west'][((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4];
/** A road's name on the air: R is a row of ROAD in js/net.js */
export const roadWord = R => (!R ? 'the road' : R.ramp ? ROADS.ramp : ROADS[R.id] || R.name);
export const unitWord = (kind, i) => {
  const of = UNITS[kind] || UNITS[0];
  return of[Math.max(0, i | 0) % of.length];
};

const wide = text => {
  let n = 0;
  for (const ch of text) n += ch.codePointAt(0) > 0x2e7f ? 2 : 1;
  return n;
};
export const widthOf = wide;
/** One line with its words in. Words that are missing stay as they are, for the test to find */
export const fill = (line, words) =>
  line.replace(/\{(\w+)\}/g, (m, k) => (words[k] === undefined || words[k] === '' ? m : String(words[k])));
/** The longest every word can be */
export const WORST = {
  car: 'purple Shirakaba',
  road: 'Yasukuni-dori',
  way: 'north',
  kmh: 288,
  dist: 350,
  unit: 'Hayate 3',
  n: 6,
  side: 'middle',
};

// ---------- which line, when ----------
/**
 * hear(kind, a, b, c) takes the wire's events; step(dt, words) is called once a frame with a function that gives the words
 * of this moment, and returns true in the frame a new line begins. `text` is what stands on the screen, '' for nothing.
 */
export function createScanner() {
  const count = {};
  let now = null, // { rank, t }
    next = null, // { key, rank, age, a }
    quiet = 0, // since anything was said
    chatN = 0,
    gap = 0,
    duty = false,
    hid = false,
    outN = 0,
    speaker = 0; // whose voice the next line has: the unit that it is about, or the one in front
  const sc = {
    text: '',
    on: true, // the switch in Settings
    said: 0, // lines so far
    key: '', // which list the line on the screen came from
    clear() {
      now = next = null;
      sc.text = sc.key = '';
      quiet = gap = 0;
    },
    /** Put a line in the queue: the more important one stays */
    want(key, rank, a) {
      if (!LINES[key]) return;
      if (next && next.rank > rank) return;
      next = { key, rank, age: 0, a };
    },
    hear(kind, a, b, c) {
      if (kind === 'tick') return sc.tick(a, b);
      if (kind === 'end') {
        duty = false;
        return;
      }
      const R = RANK[kind] || 0;
      if (kind === 'duty') {
        duty = true;
        hid = false;
        chatN = 0;
        return sc.want('duty', R, a);
      }
      if (duty) {
        // your own side
        if (kind === 'runner')
          return a === 'stops'
            ? b > 0
              ? sc.want('stops', RANK.stops, b)
              : sc.want('stopsAll', RANK.stopsAll)
            : a === 'away'
              ? sc.want('gone', RANK.gone, b)
              : sc.want('slows', RANK.slows);
        if (kind === 'tool')
          return sc.want(
            (b === 'player'
              ? { spikes: 'mySpikes', block: 'myBlock', lamp: 'myLamp', lock: 'myLock', tracker: 'myTracker' }
              : { jammer: 'hisJammer', pulse: 'hisPulse', decoy: 'hisDecoy' })[a],
            RANK.tool,
          );
        if (kind === 'flat' && a === 'runner') return sc.want('hisFlat', RANK.flat);
        return;
      }
      if (kind === 'start') {
        hid = false;
        outN = chatN = 0;
        if (b === 'race') return sc.want('race', R); // a pursuit race: they are after a whole field
        return a === undefined || !b
          ? sc.want('start', R)
          : sc.want({ camp: 'startCamp', plain: 'startPlain' }[b] || 'start', R, { kind: b === 'plain' ? 3 : 0 });
      }
      if (kind === 'lost') hid = true;
      if (kind === 'found' || kind === 'seen' || kind === 'wave') hid = false;
      if (kind === 'heat') return sc.want('heat' + a, R);
      if (kind === 'join') return sc.want('join' + (a === 5 ? 5 : a === 2 ? 2 : a === 1 ? 1 : 0), R, { kind: a, n: b });
      if (kind === 'headon') return sc.want('headon', R, { kind: 4 });
      if (kind === 'dodged') return sc.want(a ? 'dodged' : 'headHit', R, { kind: 4 });
      if (kind === 'corner') return sc.want('corner', R, { side: a < 0 ? 'left' : 'right' });
      if (kind === 'turned') return sc.want(a ? 'kept' : 'turned', R);
      if (kind === 'out') return sc.want(c === 5 ? 'out5' : 'out', R, { kind: c, n: ++outN });
      if (kind === 'knock') return c === 'player' && b > 4 ? sc.want('knock', R) : undefined;
      if (kind === 'block') return sc.want('block', R, { block: true });
      if (kind === 'flat') return a === 'player' ? sc.want('flat', R) : a === 'police' ? sc.want('flatUs', 3) : undefined;
      if (kind === 'spikes') return b === 'player' ? undefined : sc.want(c === 'heli' ? 'laid' : 'spikes', R);
      if (kind === 'tool' && b === 'police' && (a === 'lock' || a === 'tracker')) return sc.want(a, 5, { kind: a === 'lock' ? 2 : 1 });
      if (kind === 'aim') return sc.want('aim', R, { kind: 2 });
      if (kind === 'tool')
        return b === 'player' && ['jammer', 'pulse', 'decoy'].includes(a)
          ? sc.want(a, R)
          : b === 'racer'
            ? sc.want('racerTool', R)
            : undefined;
      if (kind === 'fell') return sc.want(a > 0 ? 'fell' : 'fellNone', a > 0 ? R : 5, { n: a });
      if (kind === 'pulled') return sc.want('pulled', R, b);
      if (kind === 'runner') return;
      sc.want(kind, R);
    },
    /** Now and then somebody says where you are, how fast, or that there is nothing to see */
    tick(dt) {
      quiet += dt;
      if (quiet < CHAT[chatN % CHAT.length] || next) return;
      quiet = 0;
      chatN++;
      sc.want(duty ? 'beat' : hid ? 'search' : chatN % 2 ? 'place' : 'speed', RANK.chat, { chat: true });
    },
    /** words(): { car, road, way, kmh, dist(), units: [[kind, i], ...] nearest first } */
    step(dt, words) {
      if (now) {
        now.t -= dt;
        if (now.t <= 0) {
          now = null;
          sc.text = sc.key = '';
          gap = GAP;
        }
      } else if (gap > 0) gap -= dt;
      if (!next) return false;
      next.age += dt;
      if (next.age > STALE && next.rank < 5) {
        next = null;
        return false;
      }
      if (now ? !(next.rank >= 7 && next.rank > now.rank) : gap > 0 && next.rank < 7) return false;
      const n = next,
        w = words();
      next = null;
      // a fast line needs a speed worth saying
      let key = n.key;
      if (key === 'speed' && !(w.kmh >= 90)) key = 'place';
      const i = (count[key] = (count[key] ?? -1) + 1) % LINES[key].length,
        us = w.units || [],
        who = n.a?.kind !== undefined ? [n.a.kind, speaker++] : us.length ? us[speaker++ % Math.min(2, us.length)] : [0, speaker++];
      w.unit = unitWord(who[0], who[1]);
      w.side = n.a?.side;
      if (n.a?.n !== undefined) w.n = n.a.n;
      else if (typeof n.a === 'number') w.n = n.a;
      if (n.a?.block) w.dist = w.dist?.();
      else w.dist = undefined;
      const text = fill(LINES[key][i], w);
      if (!sc.on || text.includes('{')) return false; // a word is missing: better nothing than a hole
      now = { rank: n.rank, t: SHOW };
      sc.text = text;
      sc.key = key;
      sc.said++;
      quiet = 0;
      return true;
    },
  };
  return sc;
}
