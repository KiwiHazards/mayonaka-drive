// The director of a film replay: which moments of a recording to show, how long each shot lasts, and where a camera may stand.
// Pure: no DOM, no three.js, so tools/replay.mjs runs it in Node. js/replay.js records, chooses the angles and plays.

export const LEAST = 30, // seconds of film
  MOST = 60,
  WHOLE = 50, // a recording up to this long is shown from end to end
  SLOW = 0.45; // of real time: the jump in the air, and a moment shown again

/** The way a turned thing faces, from its quaternion: [x, z] on the ground */
export function heading(o) {
  const x = -2 * (o.qx * o.qz + o.qw * o.qy),
    z = -(1 - 2 * (o.qx * o.qx + o.qy * o.qy)),
    k = Math.hypot(x, z) || 1;
  return [x / k, z / k];
}

/** rows: one for each recorded frame, {t, go, done, v, slide, air, me: {x, z, q..., wid}, cars: [{on, x, z, wid}]}.
 *  Returns the moments that must be in the film: {start, end, finish, slide, pass, air: [from, to] | null} */
export function moments(rows) {
  const n = rows.length,
    out = { start: rows[0].t, end: rows[n - 1].t, finish: rows[n - 1].t, slide: null, pass: null, air: null, down: null, scores: [] };
  let go = null,
    hop = null,
    most = 0,
    close = Infinity,
    before = [];
  for (let k = 0; k < n; k++) {
    const r = rows[k],
      [fx, fz] = heading(r.me),
      at = [];
    let score = r.v / 60 + (r.air ? 2 : 0);
    if (r.go && go === null) go = r.t;
    if (r.done && out.finish === out.end) out.finish = r.t;
    const slide = r.go && r.v > 8 ? Math.min(Math.abs(r.slide), 1.4) * r.v : 0;
    if (slide > most) ((most = slide), (out.slide = r.t));
    score += slide / 12;
    for (let i = 0; i < r.cars.length; i++) {
      const c = r.cars[i];
      if (!c.on) continue;
      const dx = c.x - r.me.x,
        dz = c.z - r.me.z,
        along = dx * fx + dz * fz,
        side = dz * fx - dx * fz;
      at[i] = along;
      const was = before[i];
      // it was ahead and now is behind, or the other way round, close beside
      if (was !== undefined && was > 0 !== along > 0 && Math.abs(was - along) < 14 && Math.abs(side) < 6 && r.v > 8) {
        const gap = Math.abs(side) - (c.wid + r.me.wid) / 2;
        score += 1.5;
        if (gap < close) ((close = gap), (out.pass = r.t));
      }
    }
    before = at;
    if (k && r.td > rows[k - 1].td) out.down = r.t; // a takedown (js/takedown.js): not to be missed
    if (r.air) {
      // in the air: the longest flight counts, the crests downtown give several (js/hills.js)
      if (hop && r.t - hop[1] < 1) hop[1] = r.t;
      else hop = [r.t, r.t];
      if (hop[1] - hop[0] > 0.3 && (!out.air || hop[1] - hop[0] > out.air[1] - out.air[0])) out.air = hop;
    }
    out.scores.push(score);
  }
  if (go !== null) out.start = Math.max(out.start, go - 1.2);
  if (most < 2.5) out.slide = null; // a twitch is no slide
  return out;
}

const length = list => list.reduce((a, [f, t]) => a + t - f, 0);
/** Add [from, to] to a sorted list of stretches, joining what touches */
function add(list, from, to) {
  list.push([from, to]);
  list.sort((a, b) => a[0] - b[0]);
  for (let i = list.length - 1; i > 0; i--)
    if (list[i][0] - list[i - 1][1] < 1.5) {
      list[i - 1][1] = Math.max(list[i - 1][1], list[i][1]);
      list.splice(i, 1);
    }
}

/** The stretches of the recording to show, in order */
export function stretches(rows, m) {
  const { start, end } = m,
    list = [],
    put = (f, t) => add(list, Math.max(start, f), Math.min(end, t));
  if (end - start <= WHOLE) return [[start, end]];
  put(start, start + 6);
  put(m.finish - 7, end);
  if (m.slide !== null) put(m.slide - 2.5, m.slide + 2.5);
  if (m.pass !== null) put(m.pass - 2.5, m.pass + 2);
  if (m.air) put(m.air[0] - 3, m.air[1] + 2);
  if (m.down != null) put(m.down - 2, m.down + 3);
  // the rest of the time goes to the busiest five seconds not yet in it
  const busy = [];
  for (let k = 0, from = 0, sum = 0; k < rows.length; k++) {
    sum += m.scores[k];
    while (rows[k].t - rows[from].t > 5) sum -= m.scores[from++];
    if (rows[from].t >= start && rows[k].t <= end && k % 5 === 0) busy.push([sum / (k - from + 1), rows[from].t, rows[k].t]);
  }
  busy.sort((a, b) => b[0] - a[0]);
  for (const [, f, t] of busy) {
    if (length(list) >= 42) break;
    if (!list.some(([a, b]) => f < b && t > a)) put(f, t);
  }
  return list;
}

export const filmLength = shots => shots.reduce((a, s) => a + (s.t1 - s.t0) / s.rate, 0);

/** The film, shot by shot: {t0, t1 (of the recording), rate, tag, again}. bar: seconds of one bar of the tune */
export function cut(rows, m, bar = 2) {
  const shots = [],
    tag = (f, t) => {
      const has = x => x !== null && x >= f && x < t;
      if (m.air && f < m.air[1] + 0.5 && t > m.air[0] - 1) return 'jump';
      if (t > m.finish + 0.3 && f <= m.finish) return 'finish';
      if (has(m.slide)) return 'slide';
      if (has(m.pass) || has(m.down)) return 'pass';
      if (f <= m.start + 0.5) return 'start';
      return 'road';
    },
    // one stretch at one speed, in shots of two bars; what is left over goes to the last one
    split = (f, t, rate, again, as) => {
      const len = 2 * bar * rate;
      for (let a = f; a < t - 0.05; ) {
        const b = t - a < len * 1.5 ? t : a + len;
        shots.push({ t0: a, t1: b, rate, again, tag: as || tag(a, b) });
        a = b;
      }
    };
  for (const [f, t] of stretches(rows, m)) {
    const air = m.air && [Math.max(f, m.air[0] - 0.15), Math.min(t, m.air[1] + 0.25)];
    if (air && air[1] > air[0]) {
      if (air[0] - f > 0.3) split(f, air[0], 1);
      split(Math.max(f, air[0]), air[1], SLOW, false, 'jump');
      if (t - air[1] > 0.3) split(air[1], t, 1);
    } else split(f, t, 1);
  }
  // a short race, a drag or a jump: the best of it once more, slowly, from somewhere else
  const again = [
    m.air && ['jump', m.air[0] - 1, m.air[1] + 1],
    ['finish', m.finish - 2.5, m.finish + 1],
    m.slide !== null && ['slide', m.slide - 1.8, m.slide + 1.8],
    m.pass !== null && ['pass', m.pass - 1.8, m.pass + 1.5],
    ['start', m.start + 0.8, m.start + 5],
  ].filter(Boolean);
  for (let i = 0; filmLength(shots) < LEAST && i < 24; i++) {
    const [as, f, t] = again[i % again.length],
      a = Math.max(m.start, f),
      b = Math.min(m.end, t, a + (MOST - filmLength(shots)) * SLOW);
    if (b - a > 1) split(a, b, SLOW, true, as);
  }
  // never longer than a minute: the dullest shots go first
  while (filmLength(shots) > MOST) {
    const i = shots.findIndex(s => s.tag === 'road');
    shots.splice(i < 0 ? 1 : i, 1);
  }
  return shots;
}

// ---------------------------------------------------------------- the angles
// road(ds, dl, y, lim) is the game's own (js/cams.js): it keeps a camera between the walls and under the roof.
// q: {f: way of travel along the road, k: side, s0: a place on the road chosen ahead of time}; u: seconds into the shot.
const EDGE = 7.3, // never out among the poles and vending machines of the pavement
  kerb = l => Math.min(EDGE, Math.max(-EDGE, l)),
  look = (road, st) => road(0, st.lat, 0.8, 99),
  zoom = (p, l, size, lo, hi) => Math.min(hi, Math.max(lo, (2 * Math.atan(size / Math.max(1, p.distanceTo(l))) * 180) / Math.PI)),
  planted = (dl, y, ahead, size) => (u, road, st, q) => {
    const p = road(q.s0 + q.f * ahead - st.s, kerb(dl(q)), y),
      l = look(road, st);
    return [p, l, zoom(p, l, size, 16, 58), 0.02 * q.k];
  },
  by =
    (at, to, fov, roll = 0) =>
    (u, road, st, q) => {
      const [ds, dl, y] = at(u, st, q);
      return [road(ds, kerb(dl), y), road(...to(u, st, q)), fov, roll * q.k];
    },
  car = (u, st) => [0, st.lat, 0.8, 99];
export const SHOTS = {
  post: { fixed: true, ahead: 0.65, at: planted(q => q.k * 6.9, 1, 4, 3.4) },
  mast: { fixed: true, ahead: 0.55, at: planted(q => q.k * 6, 4.3, 9, 5) },
  line: { fixed: true, ahead: 0.6, at: planted(q => q.k * 6.6, 2, -2, 4.2) },
  front: { at: by((u, st, q) => [q.f * (8 + u * 0.35), st.lat + q.k * 1.5, 0.65], car, 40) },
  beside: { at: by((u, st, q) => [q.f * (0.4 + u * 0.12), st.lat + q.k * 4.6, 1.05], car, 52) },
  quarter: {
    at: by(
      (u, st, q) => [-q.f * 5.6, st.lat + q.k * 2.4, 1.15],
      (u, st, q) => [q.f * 2.5, st.lat, 0.8, 99],
      48,
    ),
  },
  low: {
    at: by(
      (u, st, q) => [-q.f * 4.8, st.lat + q.k * 0.6, 0.45],
      (u, st, q) => [q.f * 8, st.lat, 1.2, 99],
      56,
      0.02,
    ),
  },
  crane: {
    at: by(
      (u, st, q) => [-q.f * (11 - u * 0.6), st.lat + q.k * 2, 2.6 + u * 0.5],
      (u, st, q) => [q.f * 6, st.lat, 1, 99],
      50,
    ),
  },
  lead: { at: by((u, st, q) => [q.f * (17 - u * 0.4), st.lat + q.k * 2.4, 3.4], car, 30) },
  // over every roof: what is left when nothing else is clear
  high: {
    at: by(
      (u, st, q) => [-q.f * 7.5, st.lat, 4.6],
      (u, st, q) => [q.f * 4, st.lat, 0.8, 99],
      56,
    ),
  },
};
/** Cameras on the car itself (the game's own), and which shots suit each moment, best first */
export const INSIDE = ['bumper', 'wheel', 'hood', 'cockpit'];
export const SUITS = {
  start: ['low', 'front', 'crane', 'quarter', 'beside'],
  slide: ['post', 'front', 'mast', 'lead', 'quarter'],
  pass: ['beside', 'mast', 'quarter', 'lead', 'post'],
  jump: ['post', 'mast', 'line', 'beside', 'quarter'],
  finish: ['line', 'post', 'front', 'crane', 'lead'],
  road: ['post', 'front', 'wheel', 'quarter', 'mast', 'beside', 'bumper', 'lead', 'crane', 'cockpit', 'low'],
};

/** Is this point inside a car, or hard against it? o: {x, y, z, q..., len, wid} */
export function inside(p, o, pad = 0.6) {
  const [fx, fz] = heading(o),
    dx = p.x - o.x,
    dz = p.z - o.z,
    y = p.y - o.y;
  return y > -0.5 && y < 3.6 && Math.abs(dx * fx + dz * fz) < o.len / 2 + pad && Math.abs(dz * fx - dx * fz) < o.wid / 2 + pad;
}
