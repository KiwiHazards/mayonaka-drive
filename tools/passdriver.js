// An automatic driver for the mountain pass, up or down it. Used by page/pass.js and page/passruns.js.
// passDriver(D, C, S, P, {skill, keys, line}): takes over C.read. go(dir) sets off that way; P is js/passroad.js.
// skill: how much of the tyres it dares to use; keys: on/off steering and pedals like a keyboard; line 0 to 1: how far it cuts across bends
export function passDriver(D, C, S, P, { skill = 0.8, keys = false, line = 0.6, slide = 0, nitro = false, gutter = null, law = false, slip = 0, react = 0 } = {}) {
  // react: seconds until it answers a push of theirs. slip: how often it brakes too late for a hairpin, 0 to 1. law: it knows of the police (js/passchase.js): the gap of a road block, and it does not stop for a car of theirs that is alongside
  // gutter: js/gutter.js, to have it put its inside wheels in the drains and take those bends on them
  const drain = s => gutter?.GUTTERS.find(g => (dir > 0 ? s > g.from - 14 && s < g.to - 3 : s > g.from + 3 && s < g.to + 14));
  const b = C.body,
    clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
    wrap = a => Math.atan2(Math.sin(a), Math.cos(a)),
    N = Math.ceil(P.path.len / 4) + 1;
  let dir = 1,
    want = null,
    still = 0,
    back = 0,
    jam = 0,
    hair = null,
    late = 0,
    pushed = 0;
  function profile() {
    const sp = b.spec,
      v = new Float32Array(N),
      a = sp.grip * 9.81 * skill * (1 - 0.2 * S.rain),
      stop = sp.brake * 9.81 * 0.62 * skill;
    for (let i = 0; i < N; i++) {
      const k = Math.abs(P.path.curve(i * 4));
      v[i] = Math.min(60, Math.sqrt(a / Math.max(1e-4, k * (1 - 0.22 * line))));
      // on the inside the bend is tighter, and the drain holds a fifth more
      const q = gutter?.GUTTERS.find(g => i * 4 > g.from && i * 4 < g.to);
      if (q) v[i] = Math.sqrt((a * 0.95) / (k / (1 - k * (P.half(i * 4, q.side) - 1.5))));
    }
    const last = dir > 0 ? Math.floor((P.PLACE.park[1] - 26) / 4) : -1;
    if (dir > 0) for (let i = last; i < N; i++) v[i] = 0;
    for (let q = 1; q < N; q++) {
      const i = dir > 0 ? N - 1 - q : q;
      const n = v[i + dir] ?? 60;
      v[i] = Math.min(v[i], Math.sqrt(n * n + 2 * stop * 4));
    }
    return v;
  }
  C.read = () => {
    const i = C.inp;
    want ||= profile();
    pushed = law && C.hot?.shove > 0 ? pushed + 1 / 60 : 0;
    if (pushed > 0 && pushed < react) return i; // still doing what it did
    const base = dir > 0 ? 0 : Math.PI,
      look = drain(b.s) && !late ? 3.5 + b.speed * 0.25 : 5 + b.speed * 0.34, // shorter on a drain, so as not to cut
      s = b.s + dir * look,
      k = P.path.curve(s + dir * 6);
    let lat = -dir * 2.2,
      v = want[clamp(Math.round((b.s + dir * b.speed * 0.12) / 4), 0, N - 1)];
    if (line) lat = clamp(lat + clamp(k * 60, -1, 1) * 3 * line, -P.half(s, -1) + 1.3, P.half(s, 1) - 1.3);
    if (S.di !== 4) lat = -dir * 2.1;
    if (law)
      for (const r of C.rivals) {
        const d = (r.s - b.s) * dir; // round a rival who is in the way, on the side with more room
        if (d > 1 && d < 8 + b.speed * 0.7 && Math.abs(r.lat - lat) < 2.4 && r.v < b.speed + 2)
          lat = r.lat > 0 ? Math.max(r.lat - 2.9, -P.half(s, -1) + 1.2) : Math.min(r.lat + 2.9, P.half(s, 1) - 1.2);
      }
    const q = late ? null : drain(s) || drain(b.s); // too fast for it: the wide way round
    if (q) lat = gutter.seat(s, q.side, b.width) + q.side * 0.15;
    if (slip) {
      const x = P.HAIRPINS.find(([, , from, to]) => (dir < 0 ? b.s - to : from - b.s) < 70 && (dir < 0 ? b.s > from : b.s < to));
      if (x !== hair) late = (hair = x) && Math.random() < slip ? 1.3 + Math.random() * 0.5 : 0;
      if (late && x) v = Math.min(60, v * late);
    }
    if (law && C.hot?.up === 1 && C.hot.named) {
      const now = C.hot.now,
        d = (now.s - b.s) * dir;
      if (d > -9 && d < 75) {
        lat = now.gap.lat;
        v = Math.min(v, Math.sqrt(13 * 13 + 2 * 6 * Math.max(0, d - 12)));
      }
    }
    if (law && C.hot?.phase === 2)
      // one of theirs in front: round it, on the side with more room
      for (const u of C.police.units) {
        const h = u.h,
          gap = (h.s - b.s) * dir;
        if (!u.busy || !h.on || u.still || gap < 3 || gap > 12 + b.speed || Math.abs(h.lat - lat) > 2.3) continue;
        const right = P.half(h.s, 1) - h.lat > P.half(h.s, -1) + h.lat ? 1 : -1;
        lat = Math.max(-P.half(s, -1) + 1.15, Math.min(P.half(s, 1) - 1.15, h.lat + right * 2.6));
      }
    // whatever is in the way: stay behind it, or keep to our own lane when it comes towards us
    for (const t of [...D.traffic().filter(t => t.on), ...C.rivals.map(r => ({ s: r.s, lat: r.lat, v: r.vs, len: r.len }))]) {
      const gap = (t.s - b.s) * dir,
        ov = t.v * dir;
      if (gap < -4 || gap > 60 + b.speed * 1.5) continue;
      if (ov < -0.5) lat = -dir * Math.max(2.35, dir * -lat);
      else if (Math.abs(t.lat - b.lat) < 2.4 && gap < 8 + b.speed * 1.4) v = Math.min(v, Math.max(0, ov + (gap - 9) * 0.6));
    }
    const p = C.path.pos(s, lat),
      m = C.path.pos(b.s, b.lat),
      h = C.path.at(b.s).a + b.psi,
      e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - h);
    let st = clamp(e * 2.4 - b.r * 0.06 + (q ? (gutter.seat(b.s, q.side, b.width) - b.lat) * dir * 0.45 : 0), -1, 1);
    if (Math.abs(wrap(b.psi - base)) > 1.2) v = Math.min(v, 7);
    if (keys) st = Math.abs(st) < 0.2 ? 0 : Math.sign(st);
    i.steer = st;
    i.gas = b.speed < v ? (keys ? 1 : clamp((v - b.speed) * 0.5, 0.2, 1)) : 0;
    i.brake = b.speed > v + 1 && b.u > 1 ? (keys ? 1 : clamp((b.speed - v) * 0.4, 0.2, 1)) : 0;
    i.hand = slide && S.di === 4 && Math.abs(P.path.curve(b.s + dir * 9)) > 1 / 45 && b.speed > 9 && Math.abs(b.beta) < slide ? 1 : 0;
    i.up = i.down = 0;
    i.nos = nitro && v > b.speed + 6 && Math.abs(b.beta) < 0.1 ? 1 : 0;
    if (still > 1.5 && v > 3 && back < -3) back = 1.4;
    if ((back -= 1 / 60) > 0) Object.assign(i, { gas: 0, brake: 0.8, steer: -i.steer });
    jam = b.speed < 0.6 ? jam + 1 / 60 : 0; // nose to nose with someone: back off and go round
    if (jam > 8) {
      back = 1.6;
      jam = 0;
    }
    still = b.speed < 0.6 && v > 1 ? still + 1 / 60 : 0;
    return i;
  };
  return {
    go(d) {
      dir = d;
      want = null;
      still = 0;
    },
    get dir() {
      return dir;
    },
  };
}
