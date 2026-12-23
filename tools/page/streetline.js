// PORT=8123 node tools/page.mjs OUT page/streetline.js : the racing line (js/guide.js) in the street races (js/cityrace.js). Along the whole course: the line is there,
// under the car's way, never outside the street, without a jump, and it says brake before corners. A picture of each course.
const { EVENTS } = await import('./js/career.js'),
  G = D.guide(),
  out = [];
await D.startCampaign();
if (!C.career.state.current) C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
document.body.classList.remove('inshop');
C.career.state.gauges = ['line', 'race'];
C.career.fitGauge(C.career.state.current, 'race');
C.E.pop = () => {};
S.run = true;
for (const e of EVENTS.filter(e => e.id.startsWith('street'))) {
  C.start(e.id);
  C.t0 = 0.05;
  step(0.3);
  const cr = C.cr,
    { T } = cr;
  let far = 0,
    away = 0,
    red = 0,
    jump = 0,
    n = 0,
    was = -1;
  for (let u = T.start; u < T.finish - 2; u += 3) {
    const p = T.line[u],
      b = C.body;
    cr.u = u;
    cr.gone = u - T.start;
    const N = await import('./js/goldghost.js'),
      q = N.onRoad(p.road, p.x, p.z, p.h);
    C.put(3, q.s, q.lat, 14, p.road);
    b.place(q.s, q.lat, 14, q.psi);
    C.sync(0);
    G.update(1 / 20, true);
    n++;
    const now = G.now,
      d = cr.along;
    if (!now.mesh?.visible && u > T.start + 12) away++;
    if (was >= 0 && Math.abs(d - was - 3) > 14) jump++;
    was = d;
    if ([...now.want].some(v => v > 1.5)) red++;
    if (now.L) {
      let near = 1e9;
      for (let i = 0; i < now.L.n; i++) near = Math.min(near, Math.hypot(now.L.x[i] - p.x, now.L.z[i] - p.z));
      far = Math.max(far, near);
    }
    if (u === T.start + 60 - ((60) % 3)) {
      S.s = b.s;
      D.rig.snap = true;
      step(0.05);
      G.update(1 / 20, true);
      await snap(e.id);
      C.cr.u = u;
    }
  }
  out.push(`${away < n * 0.02 && far < 8 && !jump && red ? 'ok  ' : 'FAIL'} ${e.id}: ${n} places, line missing at ${away}, at most ${far.toFixed(1)} m from the course, ${jump} jumps, braking shown at ${red}, legs ${cr.legs.length}`);
}
return out.join('\n');
