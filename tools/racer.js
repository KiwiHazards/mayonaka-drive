/* An automatic driver that threads through traffic (police: and between police cars, top: no faster than this): it follows a faster car through a gap and brakes late, where pilot.js stops behind a truck. racer(C, S, {prof, k: pace, wait: seconds between decisions}) before each step */
window.racer = (C, S, o = {}) => {
  const b = C.body, sp = b.spec, G = 9.81, m = (C._rc ||= { t: 0, to: b.lat });
  if (m.sp !== sp) { m.sp = sp; m.pf = o.prof(sp); }
  const g = C.G(S.di, b.s), v0 = b.speed, look = 7 + v0 * 0.36, cars = [];
  for (const t of __drive.traffic()) if (t.on) cars.push([t.s, t.lat, t.v, t.len, t.wid || 1.8]);
  for (const r of C.rivals) cars.push([C.local(r.g), r.lat, r.v, r.len, r.wid]);
  if (o.police) for (const h of C.hostiles) if (h.on && h.road === C.road) {
    const c = Math.abs(Math.cos(h.psi)), q = Math.abs(Math.sin(h.psi));
    cars.push([h.s, h.lat, h.along(), h.length * c + h.width * q, h.width * c + h.length * q]);
  }
  let v = m.pf[Math.floor(g / 5) % m.pf.length] * (o.k || 1);
  if (o.top) v = Math.min(v, o.top);
  if ((m.t -= 1 / 60) <= 0) {
    m.t = o.wait ?? 0.2;
    const line = Math.max(-5.4, Math.min(1, -3.4 + C.curveG(g + look) * 420)); let best = 1e9;
    for (let l = -5.6; l <= 5; l += 0.8) {
      let c = Math.abs(l - line) * 0.35 + Math.abs(l - b.lat) * 0.45 + (l > -0.6 ? 2 + l * 0.3 : 0);
      for (const [s, la, ov, len, w] of cars) {
        if (Math.abs(la - l) > (w + b.width) / 2 + 0.35) continue;
        const gap = s - b.s - (len + b.length) / 2, cl = (o.police ? Math.max(v0, 14) : v0) - ov;
        if (gap < -len - b.length || gap > 220) continue;
        if (gap < 0) c += Math.abs(la - b.lat) > 1.6 ? 25 : 4;
        else if (cl > 0.5 && gap / cl < 5.5) c += (5.5 - gap / cl) * 6;
      }
      if (c < best) { best = c; m.to = l; }
    }
  }
  if (o.lane) m.to = o.lane(m.to); // a test driver with habits (page/shadow.js)
  for (const [s, la, ov, len, w] of cars) {
    const gap = s - b.s - (len + b.length) / 2;
    const need = (w + b.width) / 2 + 0.1, off = Math.abs(la - b.lat);
    if (gap < -1 || gap > 200 || off > need) continue;
    if (Math.abs(la - m.to) > need && gap / Math.max(1, v0 - ov) > 0.7 + (need - off) * 0.7) continue; // already on the way past it
    if (o.police && ov < 1) { v = Math.min(v, Math.max(3, Math.sqrt(8 * Math.max(0, gap * (ov < -1 ? 0.5 : 1) - 3)))); continue; } // it stands, or comes towards you
    v = Math.min(v, Math.max(4, Math.sign(ov) * Math.sqrt(ov * ov + 16 * Math.max(0, gap - 2))));
  }
  if (o.push) v = 60; // boxed in: shove
  const st = Math.max(-1, Math.min(1, (Math.atan2(m.to - b.lat, look) - b.psi) * 3.4 - (b.r - C.curveG(g) * v0) * 0.1 + ((C.curveG(g + v0 * 0.15) * v0 * v0) / G / sp.grip) * 0.8)), i = C.inp;
  C.read = () => { i.steer = st; i.gas = b.speed < v ? 1 : 0; i.brake = b.speed > v + 1.5 ? 1 : 0; i.hand = i.up = i.down = i.nos = 0; return i; };
};
