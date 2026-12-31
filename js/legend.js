// Follow the sound: the engine downtown that can only be found by ear, the man who keeps it, the three nights it takes
// to meet him, and the race at the end. Rules, words, the car's timetable and the save, no DOM and no scene (Node too).
// The car in the streets, the cards and the glow are in legend-world.js; what is heard of it is hearing.js.
import { XS, ZS, hear } from './hearing.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const { hypot, abs } = Math;

export const NIGHTS = 3, // meetings before it can be raced
  PAINT = 10, // the prize's colour (fleet.js PAINTS)
  VOICE = 'tonari', // and its engine (music.js)
  HEAR = 0.2, // loud enough to follow
  NEED = [35, 45, 55], // seconds in earshot before it goes home, by meeting
  WAITS = 120, // metres behind and it stands until you are nearer
  LOSE = 22, // seconds out of earshot and the chase is lost
  LANE = 2.1,
  WAIT = 12, // seconds downtown before it comes out
  STAYS = 600, // and how long it stays out if nobody follows
  AGAIN = 3, // km of driving before it is out again after a meeting: about five minutes
  OFFER = 14, // seconds the question stays up
  IGNORED = 8; // km after a night nobody followed it: it does not keep asking

export const CAR = {
  name: 'Musashi Tonari',
  jp: '遠鳴り',
  model: 'suisei',
  look: { paint: PAINT, wheels: 2, wing: 0, glow: 0 },
  parts: { aero: 1, suspension: 2 },
};
/** The keeper, and as a driver in the race (career.js, campaign.js). Not one of RIVALS: nobody else ever meets him */
export const KEEPER = {
  id: 'onda',
  name: 'Tetsuo Onda',
  jp: '恩田哲夫',
  crew: 'Builds engines, by ear',
  car: CAR.model,
  look: CAR.look,
  parts: {},
  skill: 0.87,
  before: 'Listen for me in the corners. You will always know where I am.',
  after: 'There. Now the city has two of that sound.',
};
/** Where he keeps it: a shutter on Yasukuni-dori, west of the last crossing. side: the door faces the road from its north */
export const HOME = {
  road: 'yasukuni',
  s: 400,
  front: 8.6,
  x: XS[0] - 40,
  z: ZS[1] - 10.4,
  board: '恩田発動機',
};

/** What happens when you get there, night by night. who: the speaker's name, shown; face: whether he is seen */
export const SCENES = [
  {
    title: 'A shutter, down',
    jp: '閉じた扉',
    face: false,
    lines: ['You lifted off. I heard you do it.', 'Most people chase a sound with their foot down, and lose it.', 'Come another night.'],
  },
  {
    title: 'A shutter, half up',
    jp: '半分の扉',
    face: false,
    lines: [
      'Back again. Good.',
      'Six pipes, each the same length to the width of a finger. That is what you have been hearing.',
      'The company that ordered it closed before I finished. I finished it anyway.',
    ],
  },
  {
    title: 'Onda Engine Works',
    jp: '恩田発動機',
    face: true,
    lines: [
      'Tetsuo Onda. Mind the step.',
      'I only take it out when the streets are empty enough to hear the whole of it.',
      'Three nights you listened. So you may run against it once.',
      'Beat it, and I will teach your car to sing like that. It gets the colour too.',
    ],
  },
];

// ---------------------------------------------------------------- the save
const whole = (v, max) => (Number.isFinite(+v) ? clamp(Math.floor(+v), 0, max) : 0);
/**
 * {n: meetings, at: km at the last one, show: the glow is on, asked: it has been offered, won: the race, sing: cars with
 * his engine}. Null while there is nothing in it.
 */
export function cleanLegend(raw, done) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {},
    out = {};
  const won = d.won === 1 || d.won === true || (!!done?.tonari && raw != null); // a save with no record of him at all is left as it is
  const n = won ? NIGHTS : whole(d.n, NIGHTS);
  if (n) ((out.n = n), (out.at = whole(d.at, 1e9)));
  if (d.show) out.show = 1;
  if (d.asked) out.asked = 1;
  if (won) {
    out.won = 1;
    const sing = Array.isArray(d.sing) ? [...new Set(d.sing.filter(x => typeof x === 'string' && x.length < 40))].slice(0, 40) : [];
    if (sing.length) out.sing = sing;
  }
  return Object.keys(out).length ? out : null;
}
export const sings = (s, id) => !!s.legend?.won && !!s.legend.sing?.includes(id);
export function setSing(s, id, on) {
  const l = s.legend;
  if (!l?.won) return false;
  const list = (l.sing || []).filter(x => x !== id);
  if (on) list.push(id);
  if (list.length) l.sing = list;
  else delete l.sing;
  return true;
}
/** Has the player driven enough for a night like this? won: events cleared */
export const ready = (s, won) => won >= 3 || s.stats.km >= 15;
/** Is another night due? met: km at the last one this session, or null */
export function due(s, won, met) {
  if ((s.legend?.n || 0) >= NIGHTS || !ready(s, won)) return false;
  return met === null || s.stats.km - met >= AGAIN || s.stats.km < met;
}

// ---------------------------------------------------------------- ways through the grid
// A node is a crossing [i, j]: avenue i west to east, street j north to south.
const point = ([i, j]) => ({ x: XS[i], z: ZS[j] });
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
/** The crossings from a to b, a not included, never doubling straight back over `from` */
export function walk(from, a, b) {
  const key = (p, q) => `${p}>${q}`,
    seen = new Set([key(from, a)]),
    open = [{ at: a, from, way: [] }];
  while (open.length) {
    const n = open.shift();
    if (same(n.at, b) && n.way.length) return n.way;
    for (const [di, dj] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const next = [n.at[0] + di, n.at[1] + dj];
      if (next[0] < 0 || next[0] > 3 || next[1] < 0 || next[1] > 3 || same(next, n.from) || seen.has(key(n.at, next))) continue;
      seen.add(key(n.at, next));
      open.push({ at: next, from: n.at, way: [...n.way, next] });
    }
  }
  return [];
}

/** A drivable line along a list of points, in the left lane, corners rounded: {pts: [x, z, s], len}. tail: raw points after it */
export function line(points, tail) {
  const pts = [];
  let len = 0;
  const add = (x, z) => {
    const p = pts[pts.length - 1];
    if (p) len += hypot(x - p[0], z - p[1]);
    pts.push([x, z, len]);
  };
  const run = (a, b) => {
    const d = hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(d / 4);
    for (let i = 1; i <= n; i++) add(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n);
  };
  const legs = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i],
      b = points[i + 1],
      d = hypot(b.x - a.x, b.z - a.z),
      ux = (b.x - a.x) / d,
      uz = (b.z - a.z) / d,
      // the left of the way of going
      lx = uz * LANE,
      lz = -ux * LANE;
    legs.push({ a: { x: a.x + lx, z: a.z + lz }, b: { x: b.x + lx, z: b.z + lz }, ux, uz, d });
  }
  add(legs[0].a.x, legs[0].a.z);
  let from = legs[0].a;
  for (let i = 0; i < legs.length; i++) {
    const p = legs[i],
      q = legs[i + 1];
    if (!q) run(from, p.b);
    else if (abs(p.ux * q.ux + p.uz * q.uz) > 0.9) {
      run(from, p.b);
      from = p.b;
    } else {
      // where the two lanes would meet, cut back and curved
      const cx = abs(p.ux) > 0.5 ? q.a.x : p.a.x,
        cz = abs(p.ux) > 0.5 ? p.a.z : q.a.z,
        R = 9,
        in_ = { x: cx - p.ux * R, z: cz - p.uz * R },
        out = { x: cx + q.ux * R, z: cz + q.uz * R };
      run(from, in_);
      for (let k = 1; k <= 8; k++) {
        const t = k / 8,
          u = 1 - t;
        add(u * u * in_.x + 2 * u * t * cx + t * t * out.x, u * u * in_.z + 2 * u * t * cz + t * t * out.z);
      }
      from = out;
    }
  }
  if (tail) {
    const s = pts[pts.length - 1],
      a = { x: s[0], z: s[1] };
    // pulls across and in: an easy S, parallel to the road at both ends
    for (let k = 1; k <= 12; k++) {
      const t = k / 12,
        e = t * t * (3 - 2 * t);
      add(a.x + (tail.x - a.x) * t, a.z + (tail.z - a.z) * e);
    }
  }
  return { pts, len };
}
/** Place and heading s metres along a line */
export function at(l, s) {
  const p = l.pts;
  s = clamp(s, 0, l.len);
  let lo = 0,
    hi = p.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (p[m][2] > s) hi = m;
    else lo = m;
  }
  const a = p[lo],
    b = p[hi],
    k = (s - a[2]) / Math.max(1e-6, b[2] - a[2]);
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[0] - a[0], -(b[1] - a[1])) };
}

// ---------------------------------------------------------------- the timetable of a night
/** Round and round, before anyone follows: one circuit for each night */
export const CIRCUITS = [
  [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ],
  [
    [1, 1],
    [3, 1],
    [3, 3],
    [1, 3],
  ],
  [
    [0, 1],
    [3, 1],
    [3, 2],
    [0, 2],
  ],
];
/** The way it leads you, then home by (1, 1) and (0, 1) */
const LEADS = [
    [[1, 2]],
    [[2, 1]],
    [
      [2, 2],
      [1, 2],
    ],
  ],
  MORE = [
    [2, 2],
    [0, 3],
    [3, 1],
    [1, 0],
  ];
const PACE = 8.5, // m/s on its round
  STOP = 22, // seconds it stands at a stop
  LEG = 360; // metres between stops

/** Each circuit as a line that goes round three times; `lap` metres from `from` it repeats exactly */
const circuits = CIRCUITS.map(c => {
  const lap = [];
  c.forEach((a, n) => {
    const b = c[(n + 1) % c.length],
      di = Math.sign(b[0] - a[0]),
      dj = Math.sign(b[1] - a[1]);
    for (let p = a; !same(p, b); p = [p[0] + di, p[1] + dj]) lap.push(p);
  });
  const l = line([...lap, ...lap, ...lap, lap[0]].map(point)),
    a = point(lap[0]),
    b = point(lap[1]),
    mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 },
    // where the middle of the first leg is passed, once a lap
    near = (lo, hi) => {
      let best = 0,
        d = Infinity;
      for (const [x, z, s] of l.pts) {
        const q = hypot(x - mid.x, z - mid.z);
        if (s >= lo && s <= hi && q < d) ((d = q), (best = s));
      }
      return best;
    },
    from = near(l.len * 0.25, l.len * 0.5),
    next = near(l.len * 0.55, l.len * 0.84);
  return { nodes: lap, l, from, lap: next - from };
});

/** Where the car is on circuit k at time t: {s on its line, moving} */
export function timetable(k, t) {
  const move = LEG / PACE,
    cycle = move + STOP,
    n = Math.floor(t / cycle),
    r = t - n * cycle,
    s = n * LEG + Math.min(r, move) * PACE,
    c = circuits[k];
  return { s: c.from + (s % c.lap), moving: r < move };
}

/** A night in progress. The numbers in it are all that rewind has to keep */
export const newNight = () => ({ phase: 'off', t: 0, d: 0, v: 0, held: 0, lost: 0, n: 0, nodes: null, l: null, via: 0, clock: 0, loud: 0 });

const nodeXZ = p => point(p);
function build(S, home) {
  const pts = S.nodes.map(nodeXZ);
  if (home) pts.push({ x: HOME.x + 20, z: ZS[1] });
  S.l = line(pts, home ? { x: HOME.x, z: HOME.z } : null);
  S.home = home ? 1 : 0;
}
/** Rebuild the way after its crossings have changed (rewind) */
export const rebuild = (S, count, home) => {
  S.nodes.length = count;
  build(S, home);
};

/** The car now: {x, z, h, v, rpm, load} */
export function car(S) {
  if (S.phase === 'off') return null;
  let p, v;
  if (S.phase === 'out') {
    const tt = timetable(S.n, S.clock);
    p = at(circuits[S.n].l, tt.s);
    v = tt.moving ? PACE : 0;
  } else {
    p = at(S.l, S.d);
    v = S.v;
  }
  const t = S.clock;
  let rpm, load;
  if (S.phase === 'in') [rpm, load] = [0, 0];
  else if (v < 1) {
    // ticking over, and a blip now and then
    const b = t % 5.6,
      k = b < 0.16 ? b / 0.16 : Math.max(0, 1 - (b - 0.16) / 0.9);
    rpm = 1250 + 5200 * k * k;
    load = b < 0.3 ? 0.8 : 0.05;
  } else {
    // up through the gears: the note climbs and drops
    const gear = v > 14 ? 3.1 : 2.3,
      k = (t / gear) % 1;
    const top = v > 14 ? 8900 : 7000;
    rpm = top * 0.58 + top * 0.42 * k;
    load = k > 0.94 ? 0.1 : v > 14 ? 1 : 0.6;
  }
  return { x: p.x, z: p.z, h: p.h, v, rpm, load };
}

/** The crossings behind and ahead of a place on circuit k */
function between(k, p) {
  const nodes = circuits[k].nodes;
  let best = null;
  nodes.forEach((n, i) => {
    const m = nodes[(i + 1) % nodes.length],
      a = point(n),
      b = point(m),
      dx = b.x - a.x,
      dz = b.z - a.z,
      u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1),
      d = hypot(p.x - a.x - dx * u, p.z - a.z - dz * u),
      // the leg it is going along, not one it crosses
      cost = d + (Math.sin(p.h) * dx - Math.cos(p.h) * dz > 0 ? 0 : 50);
    if (!best || cost < best.cost) best = { cost, n, m };
  });
  return [best.n, best.m];
}
/** It has noticed you: off it goes, from where it is */
export function flee(S) {
  const p = car(S),
    [a, b] = between(S.n, p);
  S.nodes = [a, b];
  S.via = 0;
  S.held = S.lost = 0;
  build(S, false);
  let best = 0,
    d = Infinity;
  for (const [x, z, s] of S.l.pts) {
    const q = hypot(x - p.x, z - p.z);
    if (q < d) ((d = q), (best = s));
  }
  S.d = best;
  S.v = p.v;
  S.phase = 'lead';
  S.t = 0;
}
/** The crossings after these: the next place of this night's tour, and home once it has been followed long enough */
function onward(S) {
  const n = S.nodes.length,
    from = S.nodes[n - 2],
    here = S.nodes[n - 1],
    lead = LEADS[S.n];
  if (S.via >= lead.length && S.held >= NEED[S.n] - 25) {
    if (!same(here, [1, 1])) S.nodes.push(...walk(from, here, [1, 1]));
    const m = S.nodes.length;
    S.nodes.push(...walk(S.nodes[m - 2], S.nodes[m - 1], [0, 1]));
    return true;
  }
  let to = S.via < lead.length ? lead[S.via] : MORE[(S.via - lead.length) % MORE.length];
  S.via++;
  if (same(to, here)) to = MORE[S.via % MORE.length];
  S.nodes.push(...walk(from, here, to));
  return false;
}
const extend = S => build(S, onward(S));

/** How much of the way to the shutter is done, 0 to 1: the way it has driven against all it still means to drive */
export function progress(S) {
  if (S.phase === 'home' || S.phase === 'in') return 1;
  if (S.phase !== 'lead' || !S.l) return 0;
  let len = S.l.len;
  if (!S.home) {
    const plan = { n: S.n, via: S.via, held: Infinity, nodes: [...S.nodes] };
    while (!onward(plan));
    const pts = [...plan.nodes.map(point), HOME];
    len = 0;
    for (let i = 1; i < pts.length; i++) len += hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  }
  // it was already some way along when it noticed you: the first seconds start the bar from nothing
  return clamp(S.d / len, 0, 1) * Math.min(1, S.held / 10);
}

/** How far behind it you are, as the car sees it: through the air or by the streets */
const behind = h => Math.max(h.d, h.road * 0.85);

/** One short line on where it is and how the night is going, for the screen. h: what is heard now, or null */
export function hint(S, h) {
  if (!h) return 'Listen';
  const a = abs(h.angle),
    side = a < 0.6 ? 'ahead' : a > 2.4 ? 'behind you' : h.angle < 0 ? 'on your left' : 'on your right';
  if (S.phase === 'home') return h.d < 40 ? 'It has stopped. Pull up here' : `It has stopped, ${side}. Pull up beside it`;
  if (S.phase === 'lead' && S.v < 1 && h.level >= HEAR && behind(h) >= WAITS) return `It is waiting for you, ${side}. Get closer`;
  if (S.phase === 'lead') return h.level >= HEAR ? `Stay with it, ${side}` : `You are losing it, ${side}`;
  return `${h.level < 0.2 ? 'Faint' : h.level < 0.4 ? 'Getting closer' : 'Very close'}, ${side}`;
}
/** What it is all for: on the card, at the shutter and on the Rumours page. cash: what the race pays */
export const goal = cash =>
  `Follow it home on ${NIGHTS} nights and you can race it for its engine, its colour and ¥${cash.toLocaleString('en-US')}.`;

/** Start a night: the car goes out on its round, far enough off to be faint */
export function goOut(S, n, me) {
  S.n = n;
  S.phase = 'out';
  S.t = S.held = S.lost = 0;
  let best = 0,
    miss = Infinity;
  for (let k = 0; k < 40; k++) {
    S.clock = k * 17.3;
    const q = car(S),
      e = abs(hear(me, q).road - 420);
    if (e < miss) ((miss = e), (best = S.clock));
  }
  S.clock = best;
}

/**
 * One step of a night. me: {x, z, h, road, speed (m/s), follow: false if the player has not taken it up}. Returns [what was heard (hearing.js) or null, what happened:
 * '' | 'fled' | 'home' | 'arrived' | 'lost' | 'gone'].
 */
export function step(S, dt, me) {
  if (S.phase === 'off' || S.phase === 'in') return [null, ''];
  S.t += dt;
  S.clock += dt;
  let q = car(S);
  let h = hear(me, q),
    what = '';
  if (S.phase === 'out') {
    // it only runs from somebody who means to follow it: to anyone else it is a car going by
    if (me.follow !== false && ((h.road < 60 && h.walls < 0.35) || h.d < 30)) {
      flee(S);
      what = 'fled';
    } else if (S.t > STAYS && h.level < HEAR) what = 'gone';
  } else {
    const gap = behind(h),
      atEnd = S.home && S.d >= S.l.len - 0.5;
    // fast while you are close, slower as you drop back, and it waits for you at last
    let want = gap < 25 ? 20 : gap < 55 ? 13 : gap < 90 ? 11 : gap < WAITS ? 8 : 0;
    if (S.phase === 'home') want = 0;
    if (S.home) want = Math.min(want || (S.phase === 'home' ? 0 : 5), 3 + (S.l.len - S.d) * 0.22);
    // it slows for a corner
    const a = at(S.l, S.d),
      b = at(S.l, S.d + 6 + S.v),
      bend = abs(Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)));
    if (bend > 0.35) want = Math.min(want, 11);
    S.v += clamp(want - S.v, -16 * dt, 9 * dt);
    S.d = Math.min(S.l.len, S.d + S.v * dt);
    if (!S.home && S.l.len - S.d < 130) extend(S);
    if (S.phase === 'lead') {
      if (h.level >= HEAR)
        ((S.held += S.v < 1 ? 0 : dt), (S.lost = 0)); // waiting for you is not being followed
      else S.lost += dt;
      if (atEnd) {
        S.phase = 'home';
        S.t = 0;
        S.v = 0;
        what = 'home';
      } else if (S.lost > LOSE) {
        // gone: it goes back to its round, somewhere you have to find again
        goOut(S, S.n, me);
        what = 'lost';
      }
    } else if (h.d < 40 && me.speed < 4) {
      S.phase = 'in';
      S.t = 0;
      what = 'arrived';
    } else if (S.t > STAYS) what = 'gone';
    q = car(S);
    h = q ? hear(me, q) : null;
  }
  if (what === 'gone') S.phase = 'off';
  if (h && q) {
    // a standing engine is quieter than one being worked, and silent once it is switched off
    const k = q.rpm ? 0.86 + 0.14 * Math.min(1, q.load + q.v / 10) : 0;
    h.heard = h.level * k;
    h.car = q;
  }
  return [h, what];
}
