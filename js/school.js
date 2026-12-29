// The driving school: fifteen short tests in three licences, their cones and boxes, the clock, the medals and what they pay.
// Pure data and rules (Node too). In the game: school-ui.js. The driver who sets the medal times: tools/schooldriver.js.
import { ROAD } from './net.js';

const { abs, min, max, cos, sin, sign, round, hypot, PI } = Math;
export const NAME = 'Yoake Driving School',
  JP = '夜明け教習所',
  COST = { cone: 1, gate: 2 }, // seconds
  CONE = 0.17, // how far a cone reaches from its middle
  SLIDE = 12, // degrees: from here on the car is sideways
  STRAIGHT = 3, // while a slide is asked for, the clock runs this fast for a car that is not sideways
  WALL = 0.4; // m/s into a wall: less is only leaning on it

/** The three licences. car: the school's, stock. paint: the prize for all gold, a colour nobody else gives (js/fleet.js PAINTS) */
export const LICENCES = [
  {
    id: 'b',
    name: 'Licence B',
    jp: '仮免許',
    note: 'The basics. A small front-driven car.',
    car: 'momo',
    look: 0,
    paint: 11,
    cash: [40000, 60000, 100000],
    fans: 60,
  },
  {
    id: 'a',
    name: 'Licence A',
    jp: '本免許',
    note: 'Corners, slides and the handbrake.',
    car: 'kagero',
    look: 0,
    paint: 12,
    cash: [80000, 120000, 200000],
    fans: 120,
  },
  {
    id: 's',
    name: 'Licence S',
    jp: '特別免許',
    note: 'The fastest car in the yard. Be polite to it.',
    car: 'gekko',
    look: 0,
    paint: 13,
    cash: [150000, 250000, 400000],
    fans: 200,
  },
];
export const MEDALS = ['', 'bronze', 'silver', 'gold'];

// ---------------------------------------------------------------- the pieces of a course
/** Across the road: pass between the two cones (or only over the line, with bare) */
const gate = (s, lat, w, o = {}) => ({ kind: 'gate', s, lat, w, ...o }),
  /** The whole width of the road */
  line = (s, o = {}) => gate(s, 0, 15.6, { bare: 1, line: 1, ...o }),
  /** One cone of a slalom, passed on its left (side -1) or right */
  pole = (s, side, lat = 0) => gate(s, lat + side * 4, 8, { bare: 1, pole: [s, lat], side }),
  /** Stand in it, all four corners. turn: the box against the road. face: which way the nose must point. most: m/s */
  box = (s, lat, len, wid, o = {}) => ({ kind: 'box', s, lat, len, wid, turn: 0, face: 0, tol: 0.35, most: 0.3, ...o }),
  /** Along the road: driven over to the right (way 1) or the left */
  side = (s, lat, w, way, o = {}) => ({ kind: 'gate', s, lat, w, way, ...o });
/** Short lanes between cones, by turns on one side and the other */
const lanes = (s, step, n, len, a, b, w) =>
  Array.from({ length: n }, (_, i) => [0, len].map(d => gate(s + i * step + d, i % 2 ? b : a, w))).flat();
/** Once round an eight: past the near drum on its right, between them, round the far one, between them, round the near one */
const eight = (n, f, lat) => {
  const go = (s, side, dir) => gate(s, lat + side * 5.5, 11, { bare: 1, dir }),
    mid = side((n + f) / 2, lat, f - n - 2, -1, { bare: 1 });
  return [go(n, 1, 1), mid, go(f, -1, 1), go(f, 1, -1), mid, go(n, -1, -1)];
};
const slalom = (s, step, n, first = 1, lat = 0) => Array.from({ length: n }, (_, i) => pole(s + i * step, (i % 2 ? -1 : 1) * first, lat));

// ---------------------------------------------------------------- the tests
// s, lat: where the car starts, v: rolling at that speed (m/s), else it stands and the clock waits for the gas.
// times: gold, silver, bronze in seconds, from tools/school.mjs. trail: the way, for the arrows on the road and the automatic driver.
export const TESTS = [
  {
    id: 'b1',
    licence: 'b',
    name: 'Stop in the box',
    jp: '停止',
    task: 'Stop in both boxes',
    tip: 'Full gas, then brake late and in a straight line. All four corners have to be inside.',
    road: 'roppongi',
    s: 372,
    lat: -2.1,
    steps: [box(532, -2.1, 6.5, 3), box(672, -2.1, 6.5, 3)],
    times: [23, 25, 29],
  },
  {
    id: 'b2',
    licence: 'b',
    name: 'Slalom',
    jp: 'スラローム',
    task: 'Left and right of the cones',
    tip: 'Small movements, early. Look at the next cone, not at this one.',
    road: 'bay',
    s: 810,
    lat: 0,
    steps: [...slalom(850, 20, 11), line(1080)],
    times: [19, 21.5, 26],
  },
  {
    id: 'b3',
    licence: 'b',
    name: 'Lane change',
    jp: '車線変更',
    task: 'From lane to lane, fast',
    tip: 'You roll in at 90. Stay on the gas and turn before the gap opens.',
    road: 'bay',
    s: 1130,
    lat: -4,
    v: 25,
    steps: [...lanes(1170, 44, 9, 10, -4, -0.2, 3.1), line(1560)],
    times: [16.5, 18.5, 23],
  },
  {
    id: 'b4',
    licence: 'b',
    name: 'Wet brakes',
    jp: '雨の制動',
    task: 'Through the gate, stop in the box',
    tip: 'Rain takes a fifth of your brakes. Brake before you turn, never both at once.',
    road: 'roppongi',
    s: 1290,
    lat: -2.1,
    rain: 1,
    steps: [gate(1535, 3, 3.2), box(1640, -3.6, 6.5, 3)],
    times: [19.8, 22, 27],
  },
  {
    id: 'b5',
    licence: 'b',
    name: 'Back into the bay',
    jp: '車庫入れ',
    task: 'Reverse into both bays, then out',
    tip: 'Drive past the bay, nose away from it, then let the back of the car lead.',
    road: 'roppongi',
    s: 566,
    lat: -1,
    steps: [box(590, 4.4, 5.6, 3.3, { turn: PI / 2, face: -PI / 2 }), box(630, -4.4, 5.6, 3.3, { turn: PI / 2, face: PI / 2 }), line(664)],
    times: [26, 30, 38],
  },
  {
    id: 'a1',
    licence: 'a',
    name: 'Two long bends',
    jp: '高速コーナー',
    task: 'Clip the cones, never the wall',
    tip: 'In from the outside, past the cones on the inside, and let it run wide.',
    road: 'shinjuku',
    s: 390,
    lat: 1,
    v: 36,
    steps: [gate(540, -5, 3.6), gate(815, 5, 3.6), line(1030)],
    times: [16, 17.5, 21],
  },
  {
    id: 'a2',
    licence: 'a',
    name: 'Square corners',
    jp: '直角コーナー',
    task: 'Left at Hibiya-dori, then right',
    tip: 'Brake in a straight line, turn once, and be on the gas before the car is straight.',
    road: 'harumi',
    s: 118,
    lat: 3,
    v: 22,
    course: ['harumi', 'hibiya', 'yasukuni'],
    to: { road: 'yasukuni', s: 830 },
    steps: [line(800, { road: 'hibiya' }), line(830, { road: 'yasukuni' })],
    times: [28.5, 31.5, 37],
  },
  {
    id: 'a3',
    licence: 'a',
    name: 'There and back',
    jp: 'サイドターン',
    task: 'Turn round inside the boxes',
    tip: 'Turn the wheel, pull the handbrake, wait until the nose looks back, then gas.',
    road: 'bay',
    s: 1000,
    lat: -2.1,
    steps: [box(1104, 0, 16, 12, { face: PI, tol: 0.6, most: 5 }), box(1006, 0, 16, 12, { face: 0, tol: 0.6, most: 5 }), line(1100)],
    times: [21.5, 24, 30],
  },
  {
    id: 'a4',
    licence: 'a',
    name: 'Hold it round',
    jp: 'ドリフト',
    task: 'Sideways through the hairpin',
    tip: 'Between the lines the clock runs three times as fast while the car is straight.',
    road: 'pass',
    s: 756,
    lat: -2.1,
    slide: [1, 2],
    steps: [line(908), line(962), line(1000)],
    times: [16, 18, 21.5],
  },
  {
    id: 'a5',
    licence: 'a',
    name: 'Tunnel, flat out',
    jp: 'トンネル全開',
    task: 'Past the cones in the tunnel',
    tip: 'One bend the whole way. A steady wheel is faster than a busy one.',
    road: 'shinjuku',
    s: 1880,
    lat: -3,
    v: 36,
    steps: [gate(2325, 5, 3.6), gate(215, 5, 3.6, { road: 'bay' }), line(335, { road: 'bay' })],
    times: [16.5, 18, 21],
  },
  {
    id: 's1',
    licence: 's',
    name: 'Two hairpins',
    jp: 'ヘアピン',
    task: 'Up through both hairpins',
    tip: 'Slow in, late in, straight out. This car forgives nothing on the way out.',
    road: 'pass',
    s: 1432,
    lat: -2,
    v: 18,
    steps: [line(1640), line(1870)],
    times: [21.5, 23.5, 28],
  },
  {
    id: 's2',
    licence: 's',
    name: 'One floor, sideways',
    jp: '一階ドリフト',
    task: 'One floor up without going straight',
    tip: 'Handbrake once, then the gas holds the line and the wheel holds the angle.',
    road: 'garage',
    s: 176,
    lat: 0,
    slide: [1, 2],
    steps: [line(222), line(373), line(400)],
    times: [16, 20, 30],
  },
  {
    id: 's3',
    licence: 's',
    name: 'Figure of eight',
    jp: '八の字',
    task: 'Twice round the eight',
    tip: 'Full wheel and gas make it turn on the spot. Let go of both to go from one drum to the other.',
    road: 'pass',
    s: 3211,
    lat: 5,
    strictGates: 1,
    steps: [...eight(3229, 3261, -1), ...eight(3229, 3261, -1), gate(3229, 6, 11, { bare: 1 })],
    cones: [
      [3229, -1],
      [3261, -1],
    ],
    times: [23.5, 27, 34],
  },
  {
    id: 's4',
    licence: 's',
    name: 'All of it',
    jp: '総合演習',
    task: 'Slalom, turn, slalom, box',
    tip: 'Everything you have learnt, once there and once back.',
    road: 'bay',
    s: 830,
    lat: 0,
    steps: [
      ...slalom(866, 24, 6),
      box(1050, 0, 16, 12, { face: PI, tol: 0.6, most: 6 }),
      ...slalom(866, 24, 6)
        .reverse()
        .map(g => ({ ...g, dir: -1 })),
      box(832, 0, 8, 3.6, { face: PI }),
    ],
    times: [25.5, 29, 35],
  },
  {
    id: 's5',
    licence: 's',
    name: 'One clean lap',
    jp: '環一周',
    task: 'The whole loop, past every gate',
    tip: 'Touch nothing. The gates stand where the line goes, so let them lead you.',
    road: 'roppongi',
    s: 360,
    lat: -2.1,
    v: 40,
    steps: [
      ...[
        ['roppongi', 1015, -1],
        ['roppongi', 1390, 1],
        ['roppongi', 1760, -1],
      ],
      ...[
        ['shinjuku', 540, -1],
        ['shinjuku', 810, 1],
        ['shinjuku', 1175, -1],
        ['shinjuku', 1500, 1],
        ['shinjuku', 1705, -1],
        ['shinjuku', 2025, 1],
      ],
      ...[
        ['bay', 550, -1],
        ['bay', 1890, 1],
      ],
    ]
      .map(([road, s, e]) => gate(s, e * 4.9, 4, { road }))
      .concat(line(352)),
    times: [120, 128, 145],
  },
];
export const BY_ID = {};
for (const t of TESTS) BY_ID[t.id] = t;
export const byId = id => (Object.hasOwn(BY_ID, id) ? BY_ID[id] : null);
export const licence = id => LICENCES.find(l => l.id === id);
export const testsOf = id => TESTS.filter(t => t.licence === id);

// ---------------------------------------------------------------- a course laid out in the world
const at = (road, s, lat) => {
  const p = ROAD[road].path.at(s);
  return { x: p.x + cos(p.a) * lat, y: p.y, z: p.z + sin(p.a) * lat, a: p.a };
};
/** Every cone and step of a test with its place in the world. Made once for each start; `hit` and `state` are what a run changes */
export function lay(t) {
  const cones = [],
    cone = (road, s, lat, o) => cones.push({ road, di: ROAD[road].di, s, lat, ...at(road, s, lat), hit: 0, ...o });
  const steps = t.steps.map((q, i) => {
    const road = q.road || t.road,
      c = at(road, q.s, q.lat),
      out = { ...q, i, road, di: ROAD[road].di, y: c.y, x: c.x, z: c.z };
    if (q.kind === 'box') {
      const a = (out.a = c.a + q.turn),
        L = q.len / 2 + 0.3,
        W = q.wid / 2 + 0.3;
      out.nose = c.a + q.face;
      // a long box has a cone in the middle of each side too
      for (const e of q.len > 10 ? [-1, 0, 1] : [-1, 1])
        for (const f of [-1, 1]) {
          const l = e * L,
            w = f * W,
            // local along and across the box, seen along the road and to its right
            ds = l * cos(q.turn) - w * sin(q.turn),
            dl = l * sin(q.turn) + w * cos(q.turn);
          cone(road, q.s + ds, q.lat + dl);
        }
      out.fx = sin(a);
      out.fz = -cos(a);
      return out;
    }
    const along = !!q.way,
      p = along ? at(road, q.s - (q.w / 2) * q.way, q.lat) : at(road, q.s, q.lat - q.w / 2),
      r = along ? at(road, q.s + (q.w / 2) * q.way, q.lat) : at(road, q.s, q.lat + q.w / 2);
    // the first on the left hand and the second on the right hand of somebody who goes through the right way (dir -1: back down the road)
    Object.assign(out, along || q.dir < 0 ? { px: r.x, pz: r.z, qx: p.x, qz: p.z } : { px: p.x, pz: p.z, qx: r.x, qz: r.z });
    if (q.pole) cone(road, ...q.pole, { slim: 1 });
    else if (!q.bare) for (const e of [-1, 1]) along ? cone(road, q.s + (e * q.w) / 2, q.lat) : cone(road, q.s, q.lat + (e * q.w) / 2);
    return out;
  });
  for (const [s, lat, road] of t.cones || []) cone(road || t.road, s, lat);
  return { cones, steps };
}

// ---------------------------------------------------------------- one go at a test
/** Seconds past which there is no point in going on */
export const limitOf = t => round(t.times[2] * 1.4 + 8);
export class Run {
  constructor(t) {
    this.t = t;
    const { cones, steps } = lay(t);
    this.cones = cones;
    this.steps = steps;
    this.limit = limitOf(t);
    this.reset();
  }
  /** From the start again: nothing is made anew */
  reset() {
    this.time = 0; // on the clock
    this.real = 0;
    this.fine = 0; // seconds added for cones and gates
    this.hits = 0;
    this.missed = 0;
    this.i = 0; // the next step
    this.held = 0;
    this.live = !!this.t.v; // the clock runs
    this.slide = null; // while a slide is asked for: is the car sideways
    this.end = null; // {won, why, time, medal}
    this.x = null;
    this.fell = []; // cones hit in the last step, for the picture
    for (const c of this.cones) c.hit = 0;
  }
  get total() {
    return this.time + this.fine;
  }
  get next() {
    return this.steps[this.i] || null;
  }
  finish(won, why, over = 0) {
    this.time -= over;
    const total = Math.floor(this.total * 100 + 1e-6) / 100,
      medal = won ? medalFor(this.t, total) : 0;
    return (this.end = { won, why, time: total, medal, hits: this.hits, missed: this.missed });
  }
  /** After each step of the car. b: the body, road: the one it is on, inp: for the first touch of the gas */
  step(dt, b, road, inp) {
    this.fell.length = 0;
    if (this.end) return this.end;
    const P = ROAD[road].path.at(b.s),
      a = P.a + b.psi,
      fx = sin(a),
      fz = -cos(a),
      x = P.x + cos(P.a) * b.lat + fx * b.off,
      z = P.z + sin(P.a) * b.lat + fz * b.off,
      di = ROAD[road].di,
      L = b.length / 2,
      W = b.width / 2,
      was = this.di === di && this.x !== null && hypot(x - this.x, z - this.z) < 12 ? [this.x, this.z] : null;
    this.x = x;
    this.z = z;
    this.di = di;
    if (!this.live) {
      if (!(inp?.gas > 0.1 || inp?.brake > 0.1 || b.speed > 0.4)) return null;
      this.live = true;
    }
    const z0 = this.t.slide,
      on = z0 && this.i >= z0[0] && this.i < z0[1];
    this.slide = on ? abs(b.beta) * 57.3 >= SLIDE && b.speed > 4 && !b.rev : null;
    this.time += dt * (this.slide === false ? STRAIGHT : 1);
    this.real += dt;
    if (b.hit && b.hit.v > WALL) return this.finish(false, 'wall');
    for (const c of this.cones) {
      if (c.hit || c.di !== di || abs(c.y - P.y) > 2.5) continue;
      const dx = c.x - x,
        dz = c.z - z;
      if (abs(dx) + abs(dz) > 9) continue;
      const l = dx * fx + dz * fz,
        w = -dx * fz + dz * fx;
      if (abs(l) > L + CONE || abs(w) > W + CONE) continue;
      c.hit = 1;
      this.hits++;
      this.fell.push(c);
      if (this.t.strict) return this.finish(false, 'cone');
      this.fine += COST.cone;
    }
    const n = this.next;
    if (n.kind === 'box') this.box(dt, n, b, { x, z, a, fx, fz, L, W, di });
    else if (was) {
      // the next gate, or one after it: those left out cost, unless the course says that each must be driven
      const far = this.t.strictGates ? this.i + 1 : this.steps.length;
      for (let k = this.i; k < far; k++) {
        const g = this.steps[k];
        if (g.kind === 'box') break;
        const f = g.di === di && abs(g.y - P.y) < 2.5 ? crossed(g, was[0], was[1], x, z) : 0;
        if (!f) continue;
        this.missed += k - this.i;
        this.fine += (k - this.i) * COST.gate;
        this.i = k + 1;
        if (this.i >= this.steps.length) return this.finish(true, '', dt * (1 - f));
        break;
      }
    }
    if (!this.end && this.time > this.limit) return this.finish(false, 'time');
    return this.end;
  }
  box(dt, n, b, c) {
    let inside = c.di === n.di;
    if (inside)
      for (const l of [-c.L, c.L])
        for (const w of [-c.W, c.W]) {
          const px = c.x + c.fx * l - c.fz * w - n.x,
            pz = c.z + c.fz * l + c.fx * w - n.z;
          if (abs(px * n.fx + pz * n.fz) > n.len / 2 || abs(-px * n.fz + pz * n.fx) > n.wid / 2) inside = false;
        }
    const turn = Math.atan2(sin(c.a - n.nose), cos(c.a - n.nose));
    this.inside = inside && abs(turn) < n.tol;
    this.held = this.inside && b.speed <= n.most ? this.held + dt : 0;
    if (this.held <= 0 || (n.most < 1 && this.held < 0.12)) return;
    this.held = 0;
    this.inside = false;
    if (++this.i >= this.steps.length) this.finish(true, '');
  }
}
/** Where on the way from (ax, az) to (bx, bz) a gate is driven through the right way: 0 to 1, or 0 when it is not */
function crossed(g, ax, az, bx, bz) {
  const ux = g.qx - g.px,
    uz = g.qz - g.pz,
    // + on the near side of the line, - past it
    side = (x, z) => ux * (z - g.pz) - uz * (x - g.px),
    a = side(ax, az),
    b = side(bx, bz);
  if (!(a > 0 && b <= 0)) return 0;
  const f = a / (a - b),
    x = ax + (bx - ax) * f,
    z = az + (bz - az) * f,
    k = ((x - g.px) * ux + (z - g.pz) * uz) / (ux * ux + uz * uz);
  return k >= 0 && k <= 1 ? max(f, 1e-6) : 0;
}
/** 0 none, 1 bronze, 2 silver, 3 gold */
export const medalFor = (t, time) => (time <= t.times[0] ? 3 : time <= t.times[1] ? 2 : time <= t.times[2] ? 1 : 0);

// ---------------------------------------------------------------- medals, pay and the save
// state.school: {test: [medal, best time in hundredths]}. Only there once there is a medal.
/** What of a stored save can be believed, or null */
export function cleanSchool(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = {};
  for (const t of TESTS) {
    const q = Object.hasOwn(d, t.id) ? d[t.id] : null;
    if (!Array.isArray(q) || q.length !== 2) continue;
    const [medal, best] = q;
    if (Number.isInteger(medal) && medal >= 1 && medal <= 3 && Number.isInteger(best) && best > 0 && best <= 100000)
      out[t.id] = [medal, best];
  }
  return Object.keys(out).length ? out : null;
}
export const medalOf = (state, id) => state.school?.[id]?.[0] || 0;
export const bestOf = (state, id) => (state.school?.[id]?.[1] || 0) / 100;
/** The lowest medal in a licence, 0 while a test is open: 1 or more means the licence is yours */
export const gradeOf = (state, id) => min(...testsOf(id).map(t => medalOf(state, t.id)));
/** May this licence's tests be driven? B always, each later one once all of the one before has a medal */
export function openTo(state, id) {
  const i = LICENCES.findIndex(l => l.id === id);
  return i === 0 || (i > 0 && gradeOf(state, LICENCES[i - 1].id) >= 1 && openTo(state, LICENCES[i - 1].id));
}
/** The paints won by all gold in a licence */
export const paintsOf = state => (state.school ? LICENCES.filter(l => gradeOf(state, l.id) >= 3).map(l => l.paint) : []);
export const isPrize = paint => LICENCES.some(l => l.paint === paint);
/** After a passed test: what it earns. Each medal pays once, and gold at the first go pays all three. Nothing for the same again.
 *  Returns {medal, had, cash, fans, best: a new best time, licence: just completed, prize: the paint just won or null, opened} */
export function award(state, id, time) {
  const t = byId(id),
    medal = t ? medalFor(t, time) : 0,
    out = { medal, had: 0, cash: 0, fans: 0, best: false, licence: false, prize: null, opened: null };
  if (!medal) return out;
  const l = licence(t.licence),
    had = (out.had = medalOf(state, id)),
    grade = gradeOf(state, l.id),
    was = state.school?.[id]?.[1] || Infinity,
    now = max(1, round(time * 100));
  for (let m = had + 1; m <= medal; m++) ((out.cash += l.cash[m - 1]), (out.fans += l.fans));
  state.cash += out.cash;
  state.fans += out.fans;
  out.best = now < was;
  (state.school ||= {})[id] = [max(had, medal), min(was, now)];
  const g = gradeOf(state, l.id);
  if (g >= 1 && !grade) {
    out.licence = true;
    out.opened = LICENCES[LICENCES.indexOf(l) + 1] || null;
  }
  if (g >= 3 && grade < 3) out.prize = l.paint;
  return out;
}
