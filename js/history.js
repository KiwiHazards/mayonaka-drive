// Your car remembers: each car keeps a book of what happened to it, and the wear to show for it. Data, rules and words only,
// no DOM and no three.js (tools/history.mjs). Saved as state.cars[id].tale, and only once there is something in it:
//   {s: seed, l: 'entries', k: km together, n: nights out, d: the last of them, t: km that night, w: [km, scrapes, knocks, panels]}
// An entry is {kind, value, where, night}, packed as a letter, the day in base 36, ':value' and '.where'. Words are made when read.

import * as book from './carbook.js';

export const MOST = 40;
const EPOCH = Date.UTC(2026, 0, 1);
/** Tests set the date */
export const time = { now: () => new Date() };
export function today() {
  const d = time.now();
  return Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000) + 1);
}

/** weight: the least go first. one: only one of a kind in the book, and a bigger value takes its place. per: one for each `where` */
export const KINDS = {
  g: { name: 'got', weight: 100, one: 1 }, // bought, or the first car
  f: { name: 'found', weight: 100, one: 1 },
  p: { name: 'won on pink slips', weight: 100, per: 1 },
  o: { name: 'old owner', weight: 7 },
  l: { name: 'lost on pink slips', weight: 30 },
  r: { name: 'won back', weight: 30 },
  w: { name: 'first win', weight: 50, one: 1 },
  b: { name: 'boss beaten', weight: 40, per: 1 },
  c: { name: 'car book complete', weight: 35, one: 1 },
  z: { name: 'restored', weight: 45, one: 1 },
  h: { name: 'worst hit', weight: 20, one: 1 },
  s: { name: 'longest slide', weight: 19, one: 1 },
  j: { name: 'longest jump', weight: 18, one: 1 },
  n: { name: 'close calls', weight: 16, one: 1 },
  q: { name: 'long night', weight: 15, one: 1 },
  e: { name: 'police shaken', weight: 14, one: 1 },
  m: { name: 'distance', weight: 17 },
  a: { name: 'dawn target', weight: 13, per: 1 },
  v: { name: 'battle won', weight: 12, per: 1 },
  t: { name: 'takedown', weight: 11, per: 1 },
  x: { name: 'passenger', weight: 10, per: 1 },
  u: { name: 'nights out', weight: 9 },
  k: { name: 'repaired', weight: 5 },
  i: { name: 'known and mastered', weight: 45, per: 1 }, // js/mastery.js: where 'one' (level 1) or 'mastered'
  y: { name: 'first clean hook', weight: 16, one: 1 }, // a gutter of the pass (js/gutter.js)
  d: { name: 'sold', weight: 90, one: 1 }, // to the dealer: the last line of a car's book (js/sell.js)
};

/** Places, by number too: rewind.js keeps numbers only */
export const PLACES = [
  'roppongi',
  'shinjuku',
  'bay',
  'hakusan',
  'hibiya',
  'chuo',
  'showa',
  'kuramae',
  'yasukuni',
  'harumi',
  'sotobori',
  'pass',
  'garage',
  'ramp',
];
export const placeOf = road => Math.max(0, PLACES.indexOf(PLACES.includes(road) ? road : 'ramp'));
const PLACE_NAMES = {
  roppongi: 'in Roppongi',
  shinjuku: 'in Shinjuku',
  bay: 'on Tokyo Bay',
  pass: 'on Tsukimi Pass',
  garage: 'in Hoshimi Parking',
  ramp: 'on a slip road',
  hakusan: 'on Hakusan-dori',
  hibiya: 'on Hibiya-dori',
  chuo: 'on Chuo-dori',
  showa: 'on Showa-dori',
  kuramae: 'on Kuramae-dori',
  yasukuni: 'on Yasukuni-dori',
  harumi: 'on Harumi-dori',
  sotobori: 'on Sotobori-dori',
};

// ---------------------------------------------------------------- packing
const WHERE = /^[a-z0-9-]{1,20}$/,
  ENTRY = /^([a-z])([0-9a-z]{1,4})(?::([0-9a-z]{1,5}))?(?:\.([a-z0-9-]{1,20}))?$/;
const pack = e => e.kind + e.night.toString(36) + (e.value ? ':' + e.value.toString(36) : '') + (e.where ? '.' + e.where : '');
function unpack(word) {
  const m = ENTRY.exec(word);
  if (!m || !Object.hasOwn(KINDS, m[1])) return null;
  const e = { kind: m[1], night: parseInt(m[2], 36), value: m[3] ? parseInt(m[3], 36) : 0, where: m[4] || '' };
  return pack(e) === word ? e : null;
}
/** The entries of a car's tale, oldest first */
export const entries = tale => (typeof tale?.l === 'string' ? tale.l.split(' ').map(unpack).filter(Boolean) : []);

/** A number that always comes out the same from the same things */
export function hash(...things) {
  let h = 2166136261;
  for (const c of things.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 1000003;
}

/** Keep at most MOST: the least important go first, the oldest of those first */
function trim(list) {
  while (list.length > MOST) {
    let worst = 0;
    for (let i = 1; i < list.length; i++) if (KINDS[list[i].kind].weight < KINDS[list[worst].kind].weight) worst = i;
    list.splice(worst, 1);
  }
  return list;
}

/** The tale of a car, made if it has none. car: an entry of state.cars */
export const taleOf = (car, id) => (car.tale ||= { s: hash(id, today(), Math.random()) });

/**
 * Write one entry into a car's book. Returns true if it was written.
 * once/per kinds: kept once; a value bigger than the one held takes its place.
 */
export function add(car, id, kind, { value = 0, where = '', night = today() } = {}) {
  const k = KINDS[kind];
  value = Math.round(value);
  if (!car || !k || !(value >= 0 && value < 1e7) || (where && !WHERE.test(where))) return false;
  const list = entries(car.tale),
    i = k.one ? list.findIndex(e => e.kind === kind) : k.per ? list.findIndex(e => e.kind === kind && e.where === where) : -1;
  if (i >= 0) {
    if (!(value > list[i].value)) return false;
    list.splice(i, 1);
  }
  const e = { kind, value, where, night };
  list.push(e);
  trim(list);
  if (!list.includes(e)) return false;
  taleOf(car, id).l = list.map(pack).join(' ');
  return true;
}

// ---------------------------------------------------------------- wear
export const PANELS = { fenderL: 1, fenderR: 2, doorL: 4, doorR: 8, quarterL: 16, quarterR: 32, bonnet: 64 };
const PANEL_NAMES = ['left wing', 'right wing', 'left door', 'right door', 'left rear quarter', 'right rear quarter', 'bonnet'];
export const panelNames = bits => PANEL_NAMES.filter((_, i) => bits & (1 << i));
const LIMIT = [9999, 40, 40, 127];
/** The wear of a car as the shader takes it, or null for a car like new */
export function wearOf(car) {
  const t = car?.tale,
    w = t?.w;
  if (!w) return null;
  const [km, scrapes, knocks, panels] = w,
    chips = Math.min(1, km / 260 + knocks / 30),
    sill = Math.min(1, scrapes / 14),
    scuff = Math.min(1, knocks / 8 + scrapes / 40);
  // under this nothing would be seen
  if (chips < 0.08 && !scrapes && !knocks && !panels) return null;
  return { chips, sill, scuff, panels, seed: t.s % 997 };
}
/** 0 like new to 1 as worn as it gets: for the price of putting it right */
export function wornness(car) {
  const w = wearOf(car);
  return w ? Math.min(1, w.chips * 0.45 + w.sill * 0.25 + w.scuff * 0.15 + Math.min(3, panelNames(w.panels).length) * 0.08) : 0;
}
/** What the garage asks to put it right, or 0 when there is nothing to do */
export function repairCost(car) {
  const n = wornness(car);
  return n ? Math.round((15000 + 45000 * n) / 1000) * 1000 : 0;
}
function mend(car, id) {
  const w = car.tale.w;
  delete car.tale.w;
  add(car, id, 'k', { value: w[3] });
  // only the last two visits are worth telling
  const list = entries(car.tale),
    mine = list.filter(e => e.kind === 'k');
  if (mine.length > 2)
    car.tale.l = list
      .filter(e => e !== mine[0])
      .map(pack)
      .join(' ');
}
/** Put a car right: free here, paid for in career.js */
export function repair(car, id) {
  if (!repairCost(car)) return false;
  mend(car, id);
  return true;
}

// ---------------------------------------------------------------- a drive, waiting to be written down
export const PANEL_HIT = 7, // m/s of closing speed that costs a panel
  KNOCK = 3.5,
  RECORD_HIT = 4;
const NUMS = ['km', 'hit', 'hitAt', 'hitCar', 'slide', 'slideAt', 'calls', 'callsAt', 'scrapes', 'knocks', 'panels', 'esc', 'td', 'hooks'];

/**
 * What the drive under way has done. All numbers, so rewind.js can take them back with the car (keep), and nothing of it is in
 * the save until commit().
 */
export class Drive {
  constructor() {
    this.clock = 0;
    this.scraped = -9;
    this.knocked = -9;
    this.rivals = []; // ids, by the bit of td
    this.car = null; // whose drive it is
    this.clear();
  }
  clear() {
    this.car = null;
    for (const k of NUMS) this[k] = 0;
  }
  get empty() {
    return NUMS.every(k => !this[k] || k.endsWith('At') || k === 'hitCar');
  }
  keep(r) {
    for (const k of NUMS) r.num(this, k);
    r.num(this, 'clock');
    r.num(this, 'scraped');
    r.num(this, 'knocked');
  }
  step(dt, km, car) {
    this.car ||= car;
    this.clock += dt;
    this.km += km;
  }
  /** v: closing speed, m/s. side: -1 left, 1 right. z: metres along the car, negative at the nose */
  crash(v, what, side, z, road) {
    if (what === 'wall' && v > 0.3 && this.clock - this.scraped > 1.5) {
      this.scraped = this.clock;
      this.scrapes++;
    }
    if (v < KNOCK) return;
    if (this.clock - this.knocked > 0.7) {
      this.knocked = this.clock;
      this.knocks++;
    }
    if (v > this.hit && v >= RECORD_HIT) {
      this.hit = v;
      this.hitAt = placeOf(road);
      this.hitCar = what === 'wall' ? 0 : 1;
    }
    if (v >= PANEL_HIT) {
      const s = side < 0 ? 0 : 1;
      const at =
        z < -1.6 && v > PANEL_HIT * 1.4 ? PANELS.bonnet : (z < -0.7 ? PANELS.fenderL : z > 0.7 ? PANELS.quarterL : PANELS.doorL) << s;
      this.panels |= at;
    }
  }
  slid(points, road) {
    if (points <= this.slide) return;
    this.slide = points;
    this.slideAt = placeOf(road);
  }
  call(road) {
    this.calls++;
    this.callsAt = placeOf(road);
  }
  takedown(rival) {
    let i = this.rivals.indexOf(rival);
    if (i < 0) i = this.rivals.push(rival) - 1;
    if (i < 30) this.td |= 1 << i;
  }
  escape(heat) {
    this.esc = Math.max(this.esc, heat);
  }
}

const KM_MARKS = [100, 500, 1000, 2500],
  NIGHTS = [1, 10, 25, 50, 100],
  LONG_NIGHT = 30;

/** Write what a drive did into the car driven. complete: its car book is full. Returns true if the save changed */
export function commit(state, d, id = state.current, complete = false) {
  const car = state.cars[id];
  if (!car || d.empty) {
    if (car && complete && add(car, id, 'c')) return true;
    d.clear();
    return false;
  }
  // a car that has only been looked at is not a story yet
  if (!car.tale && d.km < 0.3 && !d.scrapes && !d.knocks && !d.calls && !d.slide && !d.hooks) return false;
  const t = taleOf(car, id),
    night = today(),
    before = t.k || 0,
    km = Math.round((before + d.km) * 1000) / 1000;
  if (km) t.k = km;
  for (const m of KM_MARKS) if (before < m && km >= m) add(car, id, 'm', { value: m });
  // nights out: a night counts once a kilometre has been driven in it
  const tonight = Math.round(((t.d === night ? t.t || 0 : 0) + d.km) * 1000) / 1000;
  if (t.d === night) t.t = tonight;
  else if (tonight >= 1) {
    t.d = night;
    t.t = tonight;
    t.n = (t.n || 0) + 1;
    if (NIGHTS.includes(t.n)) add(car, id, 'u', { value: t.n });
  }
  if (t.d === night && t.t >= LONG_NIGHT) add(car, id, 'q', { value: t.t });
  if (d.km || d.scrapes || d.knocks || d.panels) {
    const w = (t.w ||= [0, 0, 0, 0]);
    w[0] = Math.min(LIMIT[0], Math.round((w[0] + d.km) * 1000) / 1000);
    w[1] = Math.min(LIMIT[1], w[1] + d.scrapes);
    w[2] = Math.min(LIMIT[2], w[2] + d.knocks);
    w[3] |= d.panels & LIMIT[3];
    if (!w.some(Boolean)) delete t.w;
  }
  if (d.hit) add(car, id, 'h', { value: d.hit * 3.6, where: (d.hitCar ? 'c-' : 'w-') + PLACES[d.hitAt] });
  if (d.slide >= 300) add(car, id, 's', { value: d.slide, where: PLACES[d.slideAt] });
  if (d.calls >= 3) add(car, id, 'n', { value: d.calls, where: PLACES[d.callsAt] });
  if (d.esc) add(car, id, 'e', { value: d.esc });
  if (d.hooks) (add(car, id, 'y'), book.note(state, id, 'gutter', d.hooks));
  for (let i = 0; i < d.rivals.length; i++) if (d.td & (1 << i)) add(car, id, 't', { where: d.rivals[i] });
  if (complete) add(car, id, 'c');
  if (Object.keys(t).length < 2) delete car.tale; // nothing in it after all
  d.clear();
  return true;
}

/** An event driven to its end, after commit(). e: the event, out: what Career.ended returned, score: its score */
export function ended(state, e, out, score, id = state.current) {
  const car = state.cars[id];
  if (!car || !e?.id || e.type === 'patrol') return;
  if (e.type === 'jump' && score > 0 && out.medal) add(car, id, 'j', { value: score, where: e.id });
  if (out.medal === 'gold') add(car, id, 'w', { where: e.id });
  if (e.boss && out.medal && out.first) add(car, id, 'b', { where: e.id });
  if (out.dawn?.met && out.dawn.first) add(car, id, 'a', { where: e.id });
}

// ---------------------------------------------------------------- cars that change hands
const OLD = 3;
/** A car won from a rival comes with their pages, and the wear of their driving */
export function fromRival(car, id, rival) {
  if (!car.tale) {
    const s = hash(rival, id);
    car.tale = { s, w: [90 + (s % 160), 2 + (s % 5), 1 + (s % 3), s % 3 ? 0 : [1, 2, 4, 8, 16, 32][s % 6]] };
    for (let i = 0; i < OLD; i++) add(car, id, 'o', { value: i, where: rival, night: 0 });
  }
  add(car, id, 'p', { where: rival });
}

// ---------------------------------------------------------------- the save
const int = (v, most) => Math.max(0, Math.min(most, Math.floor(typeof v === 'number' && Number.isFinite(v) ? v : 0))),
  dec = (v, most) => Math.round(Math.max(0, Math.min(most, typeof v === 'number' && Number.isFinite(v) ? v : 0)) * 1000) / 1000;
/** The saved field made safe, or null. What is broken is dropped, the rest and the car stay. Never throws */
export function clean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = { s: int(raw.s, 1e9) };
  const list = trim(entries(raw));
  if (list.length) out.l = list.map(pack).join(' ');
  for (const [k, most, f] of [
    ['k', 1e7, dec],
    ['n', 1e6, int],
    ['d', 1e6, int],
    ['t', 1e5, dec],
  ]) {
    const v = f(raw[k], most);
    if (v) out[k] = v;
  }
  if (Array.isArray(raw.w)) {
    const w = LIMIT.map((most, i) => (i ? int : dec)(raw.w[i], most));
    if (w.some(Boolean)) out.w = w;
  }
  return Object.keys(out).length > 1 ? out : null;
}

// ---------------------------------------------------------------- words
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** '' for a night before the car was yours */
export function date(night) {
  if (!night) return '';
  const d = new Date(EPOCH + (night - 1) * 86400000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
const num = n => Math.round(n).toLocaleString('en-US');
const place = k => PLACE_NAMES[k] || 'downtown';

/** What the last owner wrote in it, three lines each, in their own words */
export const OLD_LINES = {
  riku: [
    'Parked it behind the post room so my boss would not ask.',
    'The radio only likes one station. I gave up arguing.',
    'Practised hill starts outside the depot at five.',
  ],
  taichi: [
    'It carried stock bones home from the market. Sorry about that.',
    'I ate a lot of bowls in that driver seat.',
    'Kept a spare ladle under the seat. You can have it.',
  ],
  saeko: [
    'I slept in it between shifts more than once.',
    'Took the long way home after bad nights.',
    'The blanket in the back was for me.',
  ],
  nao: [
    'Irises rode in the front. I rode where I could.',
    'It still smells a little of lilies in summer.',
    'First one at the market every Friday, me and this.',
  ],
  mari: ['Third gear hums in B flat. I checked.', 'I wrote a whole chorus at a red light in this.', 'The left speaker is the good one.'],
  hideo: ['I washed it every Sunday. You need not.', 'Never once late in it. Not once.', 'It has taken my wife to see the plum blossom.'],
  gen: [
    'Never carried a fare. A man needs one seat that is his.',
    'I set the mirrors properly. Leave them.',
    'There is a coupon for coffee in the visor.',
  ],
  yuki: [
    'I rehearsed the two a.m. links in it.',
    'The callers never knew I was in the car park.',
    'It has heard every song I did not dare play.',
  ],
  jun: [
    'Rewired the dash twice. Once to fix the first time.',
    'Parked it where the neon could see it.',
    'The blue suits it. I will say no more.',
  ],
  kaoru: [
    'I drove it home after closing, very gently.',
    'There was never a drink in it. I want that noted.',
    'On slow nights we went round the bay until it got light.',
  ],
  shin: ['Oil checked every week. I kept the slips.', 'I left mid-dinner for calls. So did it.', 'The torch in the door still works.'],
  emi: ['I drew the skyline from its bonnet.', 'There is pencil in the carpet. Probably forever.', 'I picked it for the line of the roof.'],
  tetsuya: [
    'I drove it over every metre of road I ever laid.',
    'It knows the joint on the bridge. So will you.',
    'Cone rash on the left side. Occupational.',
  ],
  sayo: ['We watched the moon from the pier, it and I.', 'I talked to it. It never interrupted.', 'It goes better on clear nights.'],
  isao: [
    'I set the carburettors by ear, every spring.',
    'One owner in forty years. You are the second.',
    'Let it warm up. Old iron wakes slowly.',
  ],
  chiaki: ['It took me home at three, every night.', 'The telephone works. Nobody has the number.', 'Use fifth. It was made for it.'],
  kuga: [
    'It came off the ship with me standing on the quay.',
    'I never lent it. Not once.',
    'Stay on the gas in a bend. It forgives that.',
  ],
  natsuki: [
    'The marks on the dashboard are mine. Leave them on.',
    'It was built for one season. The season never came.',
    'Below four thousand it is only listening. Give it something.',
  ],
  ginji: [
    'It smells of cedar and bath salts. That never goes away.',
    'It knows the road up without me. I only held the wheel.',
    'Clean the arches after snow. The salt gets in.',
  ],
  haruka: ['It saw its first snow with me on the pass.', 'I kept mittens in the glovebox.', 'Warm it up a little. It likes being asked.'],
  tomo: ['Nobody else has driven it. Until you.', 'I timed everything. Even the petrol stops.', 'Tyres were never older than a season.'],
  kiko: ['I named it once. I will not say what.', 'It was fast before anyone watched.', 'The sticker mark on the window is from my crew.'],
  rei: ['It waited for me in the dark a lot.', 'I did not let anyone ride along. Try it.', 'Be good to the clutch. It was good to me.'],
};

const pick = (list, e, seed) => list[hash(seed, e.kind, e.night, e.value, e.where) % list.length];
const MOODS = {
  hurry: ['Got a passenger in a hurry there on time.', 'Somebody was late. We helped.'],
  thrill: ['A passenger asked for a thrill and got one.', 'Gave somebody in the back a story to tell.'],
  sleepy: ['Drove somebody home without waking them.', 'A passenger slept the whole way. Best review there is.'],
  sad: ['Took somebody the quiet way round. They did not say why.', 'A quiet ride. They thanked the car, not me.'],
  lost: ['Found a place a passenger could only half remember.', 'Got a lost passenger where they meant to be.'],
  tail: ['A passenger said a black car was behind us. It was.', 'Lost a black car with somebody in the back seat.'],
};

/**
 * One entry as a line of the book. names: {event(id), rival(id), find(id), rider(id)} give names, each may return undefined.
 * seed: the car's, so the same page always reads the same.
 */
export function words(e, names, seed = 0) {
  const v = e.value,
    w = e.where,
    say = list => pick(list, e, seed),
    rival = names.rival(w) || 'somebody',
    event = names.event(w) || 'an event';
  switch (e.kind) {
    case 'g':
      if (v === 3)
        return say([
          'Bought it second-hand. The dealer waved for longer than he had to.',
          'Somebody left an old parking ticket in the glovebox. It stays.',
        ]);
      if (v > 1)
        return say([
          'Won it from its keeper. It started before the key was turned.',
          'Nobody sells one of these. Somebody lost one, once.',
        ]);
      return v
        ? say(['Bought it. The seats still had their wrapping.', 'Picked it up from the dealer and took the long way home.'])
        : say(['The first car. Everything after gets compared to it.', 'Chose this one first. No regrets written down yet.']);
    case 'f':
      return `${say(['Found it under a sheet, going grey.', 'It had been waiting in the dark a long while.'])} ${names.find(w) || ''}`.trim();
    case 'z':
      return say(['Finished. It starts first time, mostly.', 'Last coat of paint on. It looked surprised.']);
    case 'p':
      return say([
        `Won from ${rival} on pink slips. They watched it go for some time.`,
        `${rival} handed over the keys on pink slips. No speeches.`,
      ]);
    case 'o':
      return `${rival}: “${OLD_LINES[w]?.[v] || 'Look after it.'}”`;
    case 'l':
      return say([
        `Lost it to ${rival} on pink slips. Nobody said much.`,
        `${rival} won it on pink slips. It went off without looking back.`,
      ]);
    case 'r':
      return say([`Won it back from ${rival}. It still knew the seat.`, `Took it back from ${rival}. We did not discuss it.`]);
    case 'w':
      return say([`First win: ${event}. We sat for a minute after.`, `Won ${event}. The first one for the two of us.`]);
    case 'b':
      return say([`${event}. A big one, and we took it.`, `Came first in ${event}. Drove home slowly so it would last.`]);
    case 'c':
      return say(['Every goal in the car book done. It earned the brass frame.', 'Filled its page of the car book. Put the frame on.']);
    case 'h': {
      const at = place(w.slice(2));
      return w[0] === 'w'
        ? say([`Met a wall ${at} at ${v} km/h. The wall was fine.`, `Found a wall ${at}, ${v} km/h into it. Neither of us enjoyed it.`])
        : say([
            `Hit another car ${at}, ${v} km/h between us. Long look exchanged.`,
            `Somebody and I wanted the same space ${at}. ${v} km/h.`,
          ]);
    }
    case 's':
      return say([
        `One long slide ${place(w)}, ${num(v)} points. It was longer than it felt.`,
        `Held it sideways ${place(w)} for ${num(v)} points. Forgot to breathe.`,
      ]);
    case 'n':
      return say([
        `${v} close ones in one drive ${place(w)}. We both pretended it was planned.`,
        `${v} near misses ${place(w)}. The mirrors have been nervous since.`,
      ]);
    case 'j':
      return say([`Flew ${num(v)} m over the open bridge. Landed like furniture.`, `${num(v)} m of nothing under us. It came down whole.`]);
    case 'e':
      return say([
        `Shook off the police at heat ${v}. Took the long way home.`,
        `Heat ${v}, and then only our own engine. Sat very still.`,
      ]);
    case 'q':
      return say([
        `Stayed out for ${v} km in one night. The can of coffee went cold.`,
        `${v} km in a night. Neither of us wanted to go in.`,
      ]);
    case 'm':
      return say([
        `${num(v)} km together. The driver seat knows my shape.`,
        `Passed ${num(v)} km. Marked it with a vending machine coffee.`,
      ]);
    case 'a':
      return say([`Beat the dawn time in ${event}. The sky was getting ideas.`, `${event}, under the dawn target. Went for breakfast.`]);
    case 'v':
      return say([
        `Chased ${rival} round the loop and got past. They flashed once.`,
        `Beat ${rival} out on the loop. No crowd, no prize speech.`,
      ]);
    case 't':
      return say([
        `Leaned on ${rival} until they lost it. Not proud. A little proud.`,
        `${rival} ran out of road beside us. They will mention it.`,
      ]);
    case 'x':
      return MOODS[w] ? say(MOODS[w]) : `${names.rider(w) || 'A regular'} rode to the end of their story in this seat.`;
    case 'u':
      return v === 1
        ? say(['First night out. Home later than planned.', 'First night out together. Nowhere in particular.'])
        : say([`${v} nights out now. Neither of us sleeps much.`, `Night number ${v}. Same roads, still not tired of them.`]);
    case 'd':
      return v
        ? `Sold for ¥${(v * 1000).toLocaleString('en-US')}. It did not look back, as far as anyone saw.`
        : 'Sold. It did not look back, as far as anyone saw.';
    case 'i':
      return w === 'mastered'
        ? say([
            'Its last test, passed. There is nothing left it has not told me.',
            'Mastered. The car says it was the one doing the teaching.',
          ])
        : say(['On first-name terms now. It started it.', 'It has begun to answer when I talk to it.']);
    case 'y':
      return say([
        'First clean hook in a gutter on the pass. The hairpin looked surprised.',
        'Dropped two wheels in a drain on purpose, and it came out clean.',
      ]);
    case 'k': {
      const p = panelNames(v);
      if (p.length === 1) return `New ${p[0]} at Night Owl. The colour is very nearly right.`;
      return p.length
        ? 'Panels replaced and paint touched up at Night Owl. Looks younger than it is.'
        : say(['Chips filled at Night Owl. Some of them were good memories.', 'Had it tidied up at Night Owl. Smells of polish.']);
    }
  }
  return '';
}

/** What somebody at a car meet says about one thing in the book */
export function remark(e, names, seed = 0) {
  const where = place(e.where.replace(/^[wc]-/, '')),
    rival = names.rival(e.where) || 'somebody';
  const say = list => pick(list, e, seed + 7);
  switch (e.kind) {
    case 'd':
      return 'You let one of these go once, did you not? They remember.';
    case 'h':
      return say([`Heard about the hit ${where}. You both walked away, good.`, `That was you ${where}, was it? It mended well enough.`]);
    case 's':
      return say([`People still talk about a slide ${where}. Was that this car?`, `That long one ${where}. I would have clapped.`]);
    case 'n':
      return say([
        `Somebody counted ${e.value} near misses ${where}. Breathe a bit.`,
        `${e.value} close ones ${where}. Your guardian spirit works nights.`,
      ]);
    case 'j':
      return say([`${e.value} m over the bridge. In that. Respect.`, 'This is the one that flew, is it?']);
    case 'b':
      return say([
        `This is the car from ${names.event(e.where) || 'that night'}. I know it.`,
        'So that is the one that did it. Smaller than I pictured.',
      ]);
    case 'w':
      return say(['Your first win was in this, right? Do not sell it.', 'First one that ever won for you. You can tell.']);
    case 'p':
      return say([`That used to be ${rival}'s. It looks settled with you.`, `${rival} still asks how it is running.`]);
    case 'o':
      return say([`${rival}'s old car. It remembers more than it says.`, `I knew it when ${rival} had it.`]);
    case 'f':
      return say(['A barn find, and you brought it back. Good.', 'I thought these had all gone to scrap.']);
    case 'e':
      return say(['A man at the kiosk says the police know this car by name.', `Heat ${e.value}, they say. You look calm about it.`]);
    case 'm':
    case 'u':
      return say(['This one gets driven. You can see it.', 'Not a garage queen, then. Good.']);
    case 'q':
      return say([`${e.value} km in one night? Go to bed.`, 'You and this car keep late hours.']);
    case 'x':
      return say(['A friend rode in this once. They said you were kind.', 'Somebody I know got home in this.']);
    case 'r':
      return say([`You got it back off ${rival}. That is loyalty.`, 'Lost it and fetched it. Hold on to it now.']);
    case 'k':
      return say(['Fresh paint in places. I can tell, and I like it.', 'Somebody has been looking after it.']);
    case 'i':
      return e.where === 'mastered'
        ? say(['You and that car. One of you ought to pay the other rent.', 'They say you know every bolt of it. I believe them.'])
        : say(['It likes you, that one. You can tell by the idle.', 'You talk to it, do you not? Everybody good does.']);
    case 'y':
      return say([
        'You use the drains up on the pass, do you? Mind your wheels.',
        'Somebody saw this one hooked into a hairpin. Very tidy.',
      ]);
  }
  return say(['That car has been places.', 'It has a face on it, this one.']);
}

/** Extra fans for showing a car with a story, and for one that wears it honestly */
export function storyFans(car) {
  const n = entries(car?.tale).length;
  return n ? Math.min(60, 2 * n + (wearOf(car) ? 6 : 0)) : 0;
}
/** The thing somebody would bring up: one of the weightier lines, a different one on another night */
export function talking(car, turn = 0) {
  const list = entries(car?.tale)
    .filter(e => e.kind !== 'g')
    .sort((a, b) => KINDS[b.kind].weight - KINDS[a.kind].weight)
    .slice(0, 5);
  return list.length ? list[turn % list.length] : null;
}

/** What can be seen on it, in a sentence, or '' */
export function wearLine(car) {
  const w = wearOf(car);
  if (!w) return '';
  const p = panelNames(w.panels),
    marks = [
      w.chips >= 0.08 && 'stone chips on the nose',
      w.sill > 0 && 'a scratched sill',
      w.scuff > 0.2 && 'scuffed corners',
      p.length === 1 && `a ${p[0]} that does not quite match`,
      p.length > 1 && 'a few panels that do not quite match',
    ].filter(Boolean);
  if (!marks.length) return '';
  const text = marks.length > 1 ? `${marks.slice(0, -1).join(', ')} and ${marks.at(-1)}` : marks[0];
  return text[0].toUpperCase() + text.slice(1) + '.';
}
