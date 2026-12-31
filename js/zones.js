// Speed zones and drift zones: stretches of road in free roam that judge how you drove through them, three stars each.
// The data, the rules of one try, the stars, the pay and the save. No DOM and no scene: runs in Node. On the road: zones-world.js.
import { ROAD, RING } from './net.js';
import { pay } from './rules.js';

// s0 is the start gate and s1 the far one, in the direction they are driven (s1 < s0: the other way, as down the pass).
// `to`: the zone turns a corner there, and s1 is counted along that road. Stars: km/h for a speed zone, slide points for a
// drift zone. Measured by tools/page/zones.js PART=drive on a clear road: speed stars are a little under what stock cars of
// class C, B and S reached; drifting does not rise with class, so those are shares of the drift car's (class C) best
export const ZONES = [
  { id: 'zs-roppongi', kind: 'speed', name: 'Nogizaka run', jp: '乃木坂', di: 0, s0: 690, s1: 1170, stars: [155, 175, 200] },
  { id: 'zd-roppongi', kind: 'drift', name: 'Azabu swing', jp: '麻布', di: 0, s0: 1200, s1: 1505, stars: [1000, 1550, 2100] },
  { id: 'zs-shinjuku', kind: 'speed', name: 'Yoyogi mile', jp: '代々木', di: 1, s0: 430, s1: 1230, stars: [150, 165, 185] },
  { id: 'zd-shinjuku', kind: 'drift', name: 'Tower esses', jp: '都庁', di: 1, s0: 1340, s1: 1612, stars: [900, 1400, 1850] },
  { id: 'zs-bay', kind: 'speed', name: 'Shiokaze straight', jp: '潮風', di: 2, s0: 1040, s1: 1700, stars: [165, 190, 215] },
  { id: 'zd-bay', kind: 'drift', name: 'Harbour bend', jp: '港', di: 2, s0: 1795, s1: 2070, stars: [1000, 1500, 2000] },
  { id: 'zs-moat', kind: 'speed', name: 'Moat run', jp: 'お濠', di: 3, road: 'hibiya', s0: 330, s1: 1130, stars: [165, 185, 210] },
  { id: 'zs-chuo', kind: 'speed', name: 'Chuo express', jp: '中央', di: 3, road: 'chuo', s0: 35, s1: 700, stars: [135, 150, 175] },
  { id: 'zs-harumi', kind: 'speed', name: 'Harumi dash', jp: '晴海', di: 3, road: 'harumi', s0: 268, s1: 710, stars: [160, 180, 205] },
  {
    id: 'zd-corner',
    kind: 'drift',
    name: 'Sotobori corner',
    jp: '外堀',
    di: 3,
    road: 'sotobori',
    s0: 190,
    to: 'hakusan',
    s1: 140,
    stars: [700, 1050, 1450],
  },
  {
    id: 'zd-kuramae',
    kind: 'drift',
    name: 'Kuramae swing',
    jp: '蔵前',
    di: 3,
    road: 'kuramae',
    s0: 270,
    s1: 600,
    stars: [1050, 1650, 2200],
  },
  { id: 'zd-showa', kind: 'drift', name: 'Showa sway', jp: '昭和', di: 3, road: 'showa', s0: 425, s1: 700, stars: [850, 1300, 1750] },
  { id: 'zs-pass', kind: 'speed', name: 'Tsukimi drop', jp: '月見', di: 4, road: 'pass', s0: 3150, s1: 2440, stars: [115, 130, 140] },
  { id: 'zd-moon', kind: 'drift', name: 'Moon hairpins', jp: '月', di: 4, road: 'pass', s0: 2300, s1: 1940, stars: [1000, 1550, 2050] },
  { id: 'zd-shrine', kind: 'drift', name: 'Shrine hairpins', jp: '社', di: 4, road: 'pass', s0: 1850, s1: 1440, stars: [950, 1450, 1950] },
  {
    id: 'zd-hoshimi',
    kind: 'drift',
    name: 'Hoshimi spiral',
    jp: '星見',
    di: 5,
    road: 'garage',
    s0: 200,
    s1: 600,
    stars: [1200, 1900, 2550],
  },
];
export const BY_ID = Object.fromEntries(ZONES.map(z => [z.id, z]));

export const roadOf = z => z.road || RING[z.di];
/** The crossing a corner zone turns at: {s} on its first road, {cs} on the second */
export const corner = z => (z.to ? ROAD[roadOf(z)].cross.find(c => c.road === z.to) : null);
/** Which way each leg is driven, and how long it is */
export function legs(z) {
  const c = corner(z),
    end = c ? c.s : z.s1,
    out = [{ road: roadOf(z), from: z.s0, to: end, d: Math.sign(end - z.s0), len: Math.abs(end - z.s0) }];
  if (c) out.push({ road: z.to, from: c.cs, to: z.s1, d: Math.sign(z.s1 - c.cs), len: Math.abs(z.s1 - c.cs) });
  return out;
}
export const length = z => legs(z).reduce((a, l) => a + l.len, 0);
/** The two gates: {road, s, d} with d the way the car goes through */
export function gates(z) {
  const L = legs(z),
    last = L[L.length - 1];
  return [
    { z, road: L[0].road, s: z.s0, d: L[0].d, end: false },
    { z, road: last.road, s: z.s1, d: last.d, end: true },
  ];
}

// ---------------------------------------------------------------- stars, pay, save
export const PAY = [60000, 120000, 300000]; // each star, once
export const BONUS = [
  [16, 400000],
  [32, 1000000],
  [48, 2500000],
];
export const starsOf = (z, v) => z.stars.filter(n => v >= n).length;
export const total = saved => ZONES.reduce((a, z) => a + starsOf(z, saved?.[z.id] || 0), 0);
export const unit = z => (z.kind === 'speed' ? ' km/h' : ' points');
/** A save's zones: known ids with a sensible best, or null when there is nothing */
export function clean(x) {
  const out = {};
  if (x && typeof x === 'object')
    for (const z of ZONES) {
      const v = x[z.id];
      if (Number.isFinite(v) && v > 0) out[z.id] = Math.min(9999999, Math.round(v));
    }
  return Object.keys(out).length ? out : null;
}
/** A zone has been driven through with this value: keep the best, pay what is new. state: the career's */
export function settle(state, id, value, pct = 100) {
  const z = BY_ID[id],
    v = Math.min(9999999, Math.round(value) || 0),
    old = state.zones?.[id] || 0;
  if (!z) return null;
  const out = { stars: starsOf(z, v), best: Math.max(old, v), record: v > old, cash: 0, bonus: 0 };
  if (v <= old) return out;
  const before = total(state.zones);
  (state.zones ||= {})[id] = v;
  for (let i = starsOf(z, old); i < out.stars; i++) out.cash += PAY[i];
  const after = total(state.zones);
  for (const [n, yen] of BONUS) if (before < n && after >= n) out.bonus += yen;
  out.cash = pay(out.cash, pct); // the house rules (js/rules.js)
  out.bonus = pay(out.bonus, pct);
  state.cash += out.cash + out.bonus;
  return out;
}

// ---------------------------------------------------------------- one try
const JUMP = 12, // metres in one step that no car covers: it has been put somewhere else
  BACK = 15, // metres back from the furthest point before a try is over
  SLOWEST = 4, // m/s: an average below this is no try
  RATE = 24; // slide points a metre of ground gained can hold at most, so circling on the spot earns nothing

/** Watches the car and says when a try starts, ends or is dropped. car: {road, s, lat, psi, u, v, half, push} */
export function createJudge(zones = ZONES) {
  let run = null,
    prev = null,
    slid = 0;
  const G = zones.map(z => ({ z, L: legs(z), len: length(z) }));
  const drop = () => {
    const was = run;
    run = prev = null;
    slid = 0;
    return was ? { type: 'drop', z: was.z } : null;
  };
  function start(dt, car) {
    if (!prev || prev.road !== car.road || Math.abs(car.s - prev.s) > JUMP) return null;
    for (const g of G) {
      const l = g.L[0];
      if (l.road !== car.road) continue;
      const a = (prev.s - l.from) * l.d,
        b = (car.s - l.from) * l.d;
      if (a >= 0 || b < 0) continue;
      if (Math.cos(car.psi) * l.d < 0.5 || car.u <= 0 || Math.abs(car.lat) > car.half + 0.5) continue;
      run = { z: g.z, L: g.L, len: g.len, leg: 0, t: (dt * b) / (b - a), at: b, far: b, pts: 0, boosted: !!car.push };
      return { type: 'start', z: g.z };
    }
    return null;
  }
  function follow(dt, car, pts) {
    let l = run.L[run.leg];
    if (car.road !== l.road) {
      const next = run.L[run.leg + 1];
      // round the corner: onto the right road, from somewhere near the corner
      if (!next || car.road !== next.road || run.at < l.len - 45) return drop();
      run.leg++;
      l = next;
    } else if (prev && Math.abs(car.s - prev.s) > JUMP) return drop();
    const before = run.leg ? run.L[0].len : 0,
      at = before + (car.s - l.from) * l.d,
      was = run.at;
    run.at = at;
    run.t += dt;
    if (car.push) run.boosted = true;
    const gain = Math.max(0, at - run.far);
    if (gain > 0) {
      run.far = at;
      run.pts += Math.min(pts, gain * RATE);
    }
    if (at < run.far - BACK || run.t > run.len / SLOWEST) return drop();
    if (run.z.kind === 'speed' && Math.cos(car.psi) * l.d < -0.3 && car.v > 6) return drop();
    if (at < run.len) return null;
    const t = run.t - (at > was ? (dt * (at - run.len)) / (at - was) : 0),
      z = run.z,
      out = { type: 'end', z, boosted: run.boosted, value: Math.round(z.kind === 'speed' ? (run.len / t) * 3.6 : run.pts), time: t };
    run = null;
    return out;
  }
  return {
    get run() {
      return run;
    },
    /** What the line on the screen shows: km/h so far on average, or points */
    get value() {
      if (!run) return 0;
      return Math.round(run.z.kind === 'speed' ? (run.t > 0.2 ? (run.at / run.t) * 3.6 : 0) : run.pts);
    },
    /** Slide points of this step, as drift events count them */
    slid(p) {
      slid += p;
    },
    drop,
    /** allowed: may a zone run at all now (free roam, nothing else going on)? */
    step(dt, car, allowed) {
      if (!allowed) return drop();
      const pts = slid;
      slid = 0;
      const out = run ? follow(dt, car, pts) : start(dt, car);
      prev ||= {};
      prev.road = car.road;
      prev.s = car.s;
      return out;
    },
  };
}
