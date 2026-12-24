/* shared pilot for the street races downtown (js/cityrace.js): the player's body follows the course's racing line with keys-like
   input, brakes for the corners and goes round slower cars. citypilot(C, {k: pace, skill, wrong}) before each step */
window.citypilot = (C, o = {}) => {
  const cr = C.cr, b = C.body, sp = b.spec, { line } = cr.T, n = line.length;
  if (cr._psp !== sp) {
    cr._psp = sp;
    cr._pf = o.profile(sp, x => line[Math.min(n - 1, x)].k, n, { skill: o.skill ?? 0.95, line: 1, wet: C.wet });
    cr._pe = 0;
  }
  const u = cr.u, v = b.speed, look = 7 + v * 0.45, me = cr.me(), cars = C.rivals.map(r => [r.city.u, r.city.e, r.v, r.len, r.wid]);
  let best = 1e9, e = 0;
  for (const c of [0, -2.6, 2.6, -4.6, 4.6]) {
    const l = cr.lim[Math.min(n - 1, Math.round(u + 12))];
    let cost = Math.abs(c) * 0.5 + Math.abs(c - cr.e) * 0.3 + (c < l[0] || c > l[1] ? 50 : 0);
    for (const [ou, oe, ov, len, w] of cars) {
      const gap = ou - u - (len + b.length) / 2, cl = v - ov;
      if (gap < -len - b.length || Math.abs(oe - c) > (w + b.width) / 2 + 0.4) continue;
      if (gap < 4) cost += 10;
      else if (cl > 0 && gap / cl < 3) cost += (3 - gap / cl) * 7;
    }
    if (cost < best) (best = cost), (e = c);
  }
  if (o.lane) e = o.lane(e); // a test driver with habits (page/shadow.js)
  cr._pe += (e - cr._pe) * 0.05;
  const i = Math.min(n - 1, Math.round(u + look)), p = line[i],
    x = p.x + Math.cos(p.h) * cr._pe, z = p.z + Math.sin(p.h) * cr._pe,
    a = Math.atan2(x - me.x, me.z - z) - me.h, err = Math.atan2(Math.sin(a), Math.cos(a)),
    j = Math.min(cr._pf.length - 1, Math.floor((u + v * 0.25) / 5));
  let want = cr._pf[j] * (o.k || 1);
  if (Math.abs(err) > 0.5) want = Math.min(want, 9);
  for (const [ou, oe, ov, len, w] of cars) {
    const gap = ou - u - (len + b.length) / 2;
    if (gap > -1 && gap < 30 && Math.abs(oe - cr.e) < (w + b.width) / 2) want = Math.min(want, Math.max(3, ov + gap * 0.8));
  }
  const inp = C.inp;
  if (b.speed < 1.5) C._still = (C._still || 0) + 1 / 60; else C._still = 0;
  if (C._still > 2) C._back = 1.4;
  C.read = () => {
    inp.steer = Math.max(-1, Math.min(1, err * 2.8 - b.r * 0.12 + line[Math.min(n - 1, Math.round(u + v * 0.3))].k * v * v / 9.81 / sp.grip * 0.6));
    inp.gas = b.speed < want ? 1 : 0;
    inp.brake = b.speed > want + 1.2 ? 1 : 0;
    inp.hand = inp.nos = inp.up = inp.down = inp.clutch = 0;
    if (C._back > 0) { C._back -= 1 / 60; inp.gas = 0; inp.brake = 1; inp.steer = -inp.steer; }
    return inp;
  };
};
