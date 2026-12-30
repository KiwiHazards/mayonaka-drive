/* An automatic driver that threads through traffic: it follows a faster car through a gap and brakes late, where pilot.js stops behind a truck. racer(C, S, {prof, k: pace, wait: seconds between decisions, still: brakes for a car that stands and does not sit behind a slow one}) before each step */
window.racer = (C, S, o = {}) => {
  const b = C.body, sp = b.spec, G = 9.81, m = (C._rc ||= { t: 0, to: b.lat });
  if (m.sp !== sp) { m.sp = sp; m.pf = o.prof(sp); }
  const g = C.G(S.di, b.s), v0 = b.speed, look = 7 + v0 * 0.36, cars = [];
  for (const t of __drive.traffic()) if (t.on) cars.push([t.s, t.lat, t.v, t.len, t.wid || 1.8]);
  for (const r of C.rivals) cars.push([C.local(r.g), r.lat, r.v, r.len, r.wid]);
  let v = m.pf[Math.floor(g / 5) % m.pf.length] * (o.k || 1);
  if ((m.t -= 1 / 60) <= 0) {
    m.t = o.wait ?? 0.2;
    const line = Math.max(-5.4, Math.min(1, -3.4 + C.curveG(g + look) * 420)); let best = 1e9;
    for (let l = -5.6; l <= 5; l += 0.8) {
      let c = Math.abs(l - line) * 0.35 + Math.abs(l - b.lat) * 0.45 + (l > -0.6 ? 2 + l * 0.3 : 0);
      for (const [s, la, ov, len, w] of cars) {
        if (Math.abs(la - l) > (w + b.width) / 2 + 0.35) continue;
        const gap = s - b.s - (len + b.length) / 2, cl = v0 - ov;
        if (gap < -len - b.length || gap > 220) continue;
        if (o.still && gap >= 0 && gap < 40 && ov >= 0 && v - ov > 5 && cl <= 0.5) c += 6; // held up behind a slow car: another lane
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
    v = Math.min(v, Math.max(4, (o.still && ov === 0 ? 1 : Math.sign(ov)) * Math.sqrt(ov * ov + 16 * Math.max(0, gap - 2)))); // still: a car at a stand is braked for, not crept up to (page/pursuitrace.js)
  }
  const st = Math.max(-1, Math.min(1, (Math.atan2(m.to - b.lat, look) - b.psi) * 3.4 - (b.r - C.curveG(g) * v0) * 0.1 + ((C.curveG(g + v0 * 0.15) * v0 * v0) / G / sp.grip) * 0.8)), i = C.inp;
  C.read = () => { i.steer = st; i.gas = b.speed < v ? 1 : 0; i.brake = b.speed > v + 1.5 ? 1 : 0; i.hand = i.up = i.down = i.nos = 0; return i; };
};
