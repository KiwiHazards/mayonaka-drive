// The typhoon: one of the changing nights (js/nights.js). It is a place as well as a weather: its eye goes over the city map, and how
// hard it blows is a matter of how far from the eye you are. Worst at the wall round the eye, and inside it no wind, no rain, and stars.
// All of the rules are here, pure as far as they can be (tools/typhoon.mjs). The look: js/typhoon-look.js. What it sounds like: P.gale.
import { clamp, rng } from './kit.js';
import { plan, ROAD } from './net.js';
import { pay } from './rules.js';

const { sin, cos, hypot, exp, floor, min, max, PI, sign } = Math,
  smooth = x => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x)),
  fr = x => x - floor(x),
  hash = n => fr(sin(n * 127.1 + 11.7) * 43758.5453);

/** Ways over the map (js/net.js `plan`: metres, x east, y south): in from the sea, over the city, out to the north-east */
export const TRACKS = [
  [
    [-2500, 1900],
    [-1150, 760],
    [-560, 350],
    [0, 20],
    [640, -520],
    [1500, -1500],
    [2600, -2500],
  ],
  [
    [1000, 3000],
    [760, 1500],
    [900, 420],
    [640, -60],
    [40, -250],
    [-420, -860],
    [-600, -2800],
  ],
  [
    [-3200, 500],
    [-1700, -260],
    [-900, -520],
    [-180, -160],
    [420, 60],
    [1060, -260],
    [3000, -1100],
  ],
];
export const EYE = 250, // metres from the middle of the eye to its wall
  IN = 7, // metres a second over the city
  OUT = 15, // and outside it
  CITY = 1500, // as far from the middle of town as it counts as the city
  RISE = 45, // seconds in which it comes up
  FADE = 70, // and dies down
  PRIZE = { cash: 350000, fans: 600 }, // for getting into the eye, once for each typhoon. In chapter 3: less before, more after
  RIDE = 60, // seconds inside it for the second prize
  RIDDEN = { cash: 450000, fans: 900 },
  PUSH = 2.6; // m/s2 sideways in the worst gust on an open road

/** How open a road is to the wind, 0 to 1: houses on both sides take most of it */
const OPEN = {
    roppongi: 0.5,
    shinjuku: 0.75,
    bay: 1,
    pass: 0.8,
    garage: 0,
    chuodo: 0.8,
    wangan: 1,
    daikoku: 0.9,
    tama: 0.65,
    kurokami: 0.85,
  },
  OPEN_TOO = { shonan: 1, skyline: 1, shibuya: 0.45, asakusa: 0.5 };
export const openness = road => OPEN[road] ?? OPEN_TOO[road] ?? (ROAD[road]?.di === 3 ? 0.42 : 0.6);

/** A track as points every 20 m, with the second at which the eye is there */
export function course(track) {
  const P = track,
    pts = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      d = P[min(P.length - 1, i + 2)],
      n = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 20);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        f = k =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      pts.push([f(0), f(1), 0]);
    }
  }
  pts.push([...P.at(-1), 0]);
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i],
      out = smooth((hypot(x, y) - CITY) / 700);
    pts[i][2] = pts[i - 1][2] + hypot(x - pts[i - 1][0], y - pts[i - 1][1]) / (IN + (OUT - IN) * out);
  }
  return pts;
}
const COURSES = TRACKS.map(course);
/** How long each typhoon lasts, in seconds at the wheel */
export const LASTS = COURSES.map(c => c.at(-1)[2]);
/** Where the eye of typhoon `way` is after t seconds, written into o */
export function eyeAt(way, t, o = {}) {
  const c = COURSES[way];
  let a = 0,
    b = c.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    c[m][2] <= t ? (a = m) : (b = m);
  }
  const k = clamp((t - c[a][2]) / (c[b][2] - c[a][2] || 1), 0, 1);
  o.x = c[a][0] + (c[b][0] - c[a][0]) * k;
  o.y = c[a][1] + (c[b][1] - c[a][1]) * k;
  return o;
}
/** The strength at d metres from the middle of the eye: nothing inside, all of it at the wall, half of it far out */
export const strength = d => smooth((d - EYE * 0.72) / (EYE * 0.5)) * (0.5 + 0.5 * exp(-max(0, d - EYE * 1.5) / 900));
/** 1 in the eye, 0 from its wall outwards */
export const calm = d => 1 - smooth((d - EYE * 0.7) / (EYE * 0.4));
/** The storm as a whole: comes up, dies down */
export const life = (t, lasts) => smooth(t / RISE) * (1 - smooth((t - lasts + FADE) / FADE));

/** Gusts come one in each CELL seconds, each announced: `warn` rises first (spray and leaves cross the road), then it hits.
 *  Written into o: gust 0 to 1, warn 0 to 1, veer: how far its direction is off that of the wind, in radians */
export const CELL = 6.5;
export function gusts(t, seed, o = {}) {
  const n = floor(t / CELL),
    at = (t - n * CELL - hash(n + seed) * (CELL - 4)) / 1, // seconds since this one's warning
    big = 0.55 + 0.45 * hash(n * 3 + seed + 5);
  o.warn = at < 0 ? 0 : smooth(at / 0.8) * (1 - smooth((at - 2.6) / 1));
  o.hit = smooth((at - 0.9) / 0.5) * (1 - smooth((at - 2.1) / 1.1)) * big;
  o.gust = clamp(0.2 + 0.08 * sin(t * 1.3 + seed) + 0.07 * sin(t * 0.47) + 0.75 * o.hit, 0, 1);
  o.veer = (hash(n * 7 + seed + 2) - 0.5) * 2.2;
  return o;
}
/** An event in the typhoon has a storm of its own, the same each time: k, eye by the seconds driven. The eye goes over once */
export const scene = (t, o = {}) => {
  const d = Math.abs(t - 62);
  o.eye = 1 - smooth((d - 6) / 3);
  o.k = (0.8 + 0.2 * exp(-max(0, d - 10) / 12)) * smooth((d - 7) / 3);
  return o;
};

/** What a save keeps: how many were met, in how many he stood in the eye, and whether the first has come */
export function cleanTyphoon(d) {
  if (!d || typeof d !== 'object') return null;
  const n = v => (Number.isInteger(v) && v > 0 && v < 1e6 ? v : 0),
    o = { met: n(d.met), eyes: min(n(d.eyes), n(d.met)), rides: min(n(d.rides), n(d.eyes), n(d.met)) };
  return o.met ? o : null;
}

export class Typhoon {
  constructor(camp) {
    this.camp = camp;
    this.rand = rng(((Date.now() + 77) % 2147483647) | 0);
    this.o = {};
    this.g = {};
    this.at = { x: 0, y: 0 }; // the eye, on the map
    this.clear();
  }
  get on() {
    return this.camp.nights.on === 'typhoon';
  }
  clear() {
    this.t = 0; // seconds of this typhoon
    this.way = 0;
    this.seed = 1;
    this.k = this.eye = this.gust = this.hit = this.warn = 0; // as strong as it is here, before houses and tunnels
    this.open = this.bare = 0; // how open it is here; and with the strength in it
    this.side = this.along = 0; // where the wind blows to, against the road: -1 left to 1 right, -1 towards you to 1 with you
    this.wx = 1;
    this.wz = 0; // and in the world
    this.in = 0; // seconds in the eye
    this.paid = this.rode = false;
    this.near = 1e9;
    this.said = '';
  }
  /** A new one begins (nights.js) */
  begin() {
    this.clear();
    this.way = (this.rand() * TRACKS.length) | 0;
    this.seed = 1 + ((this.rand() * 900) | 0);
    const s = this.camp.career.state;
    s.typhoon = { met: (s.typhoon?.met || 0) + 1, eyes: s.typhoon?.eyes || 0, rides: s.typhoon?.rides || 0 };
  }
  get lasts() {
    return LASTS[this.way];
  }
  /** It has gone over */
  get over() {
    return this.t >= this.lasts;
  }
  /** Whether it has a place on the map now */
  get mapped() {
    return this.on && this.camp.mode === 'roam' && !this.over;
  }
  /** For the maps: the eye, and where it will be (wider, as nobody knows exactly) */
  mark() {
    const m = (this.m ||= { r: EYE, ahead: [{}, {}] });
    m.x = this.at.x;
    m.y = this.at.y;
    m.ahead.forEach((q, i) => {
      eyeAt(this.way, min(this.lasts, this.t + 120 * (i + 1)), q);
      q.r = EYE * (1.35 + i * 0.45);
    });
    return m;
  }
  /** Every step while the night is a typhoon. moves: whether time goes on (free roam at the wheel) */
  step(dt, moves) {
    const c = this.camp,
      { S } = c.E,
      b = c.body,
      roam = c.mode === 'roam' || !c.ev?.typhoon,
      o = this.o;
    if (roam && moves) this.t = min(this.lasts, this.t + dt);
    const clock = roam ? this.t : c.time || 0,
      me = plan(c.road, b.s, b.lat),
      { x, y } = eyeAt(this.way, this.t, this.at);
    let rx = me.x - x,
      ry = me.y - y;
    const d = (this.near = hypot(rx, ry));
    if (roam) {
      o.k = strength(d) * life(this.t, this.lasts);
      o.eye = calm(d) * life(this.t, this.lasts);
    } else scene(clock, o);
    rx /= d || 1;
    ry /= d || 1;
    const ease = 1 - exp(-dt * 1.6);
    this.k += (o.k - this.k) * ease;
    this.eye += (o.eye - this.eye) * ease;
    gusts(clock, this.seed, this.g);
    this.gust = this.g.gust;
    this.hit = this.g.hit;
    this.warn = this.g.warn;
    // round the eye against the clock, and a little inwards; each gust from a side of its own
    const v = this.g.veer,
      tx = ry - rx * 0.35,
      ty = -rx - ry * 0.35,
      q = hypot(tx, ty) || 1,
      px = (tx * cos(v) - ty * sin(v)) / q,
      py = (tx * sin(v) + ty * cos(v)) / q,
      turn = 1 - exp(-dt * 3);
    this.side += (px * cos(me.a) + py * sin(me.a) - this.side) * turn;
    this.along += (px * sin(me.a) - py * cos(me.a) - this.along) * turn;
    const a = c.path.at(b.s).a;
    this.wx = this.side * cos(a) + this.along * sin(a);
    this.wz = this.side * sin(a) - this.along * cos(a);
    this.open = openness(c.road) * (1 - S.tun) * c.nights.outside();
    this.bare = this.open * this.k;
    if (roam && moves) (this.tell(), this.reward(dt));
  }
  /** After each step of the car: the wind on its side. Half of it in a battle, none while it stands */
  push(dt) {
    if (!this.on || !this.bare) return;
    const b = this.camp.body,
      v = hypot(b.u, b.w),
      a = PUSH * this.bare * this.gust * smooth((v - 4) / 16) * (this.camp.battle?.on ? 0.5 : 1) * dt,
      side = this.side * a,
      along = this.along * a * 0.35,
      s = sin(b.psi),
      k = cos(b.psi);
    b.u += along * k + side * s;
    b.w += side * k - along * s;
    b.r += side * 0.02 * sign(k); // the tail catches a little more of it than the nose
  }
  /** What there is to say, each thing once */
  tell() {
    const now = this.over
        ? 'over'
        : this.in > 1 && this.eye < 0.2 && this.near < EYE * 2
          ? 'back'
          : !this.paid && this.near < EYE * 3.4
            ? 'near'
            : '',
      say = {
        near: 'The eye is close. Follow the swirl on the map.',
        back: 'Out of the eye. The worst of it is right behind the wall.',
        over: 'The typhoon has moved on. The sky clears after the next tunnel.',
      };
    if (!now || this.said.includes(now) || this.camp.E.S.tun > 0.5) return;
    this.said += now + ' ';
    this.camp.E.toast?.(say[now]);
  }
  /** Into the eye, and staying in it */
  reward(dt) {
    const c = this.camp,
      s = c.career.state;
    if (this.eye < 0.6) return;
    this.in += dt;
    if (!this.paid && this.in > 1) {
      this.paid = true;
      if (s.typhoon) s.typhoon.eyes++;
      this.give(PRIZE, 'In the eye of the typhoon');
    } else if (this.paid && !this.rode && this.in > RIDE) {
      this.rode = true;
      if (s.typhoon) s.typhoon.rides++;
      this.give(RIDDEN, 'A minute in the eye');
    }
  }
  give(p, text) {
    const c = this.camp,
      more = [0.3, 0.55, 1, 1.6, 2.4][min(5, max(1, c.career.chapter())) - 1],
      cash = pay(Math.round((p.cash * more) / 1000) * 1000, c.career.payPct('road'));
    c.career.state.cash += cash;
    c.career.state.fans += p.fans;
    c.E.pop?.(`${text}: ¥${cash.toLocaleString('en-GB')}, ${p.fans} fans`, 'good');
    c.E.P.sfx?.('win');
    c.save();
  }
}
