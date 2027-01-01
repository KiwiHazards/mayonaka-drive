// PORT=8123 node tools/page.mjs OUT page/rampchase.js
// A police chase over every slip road, both ways: two cars behind the player when he leaves, and how near the best of them is afterwards.
const N = await import('./js/net.js'),
  M = await import('./js/ramps.js'),
  E = C.E,
  out = [];
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
D.shot({ d: 3, s: 200, road: 'chuo' });
D.shot({ d: 2, s: 500 });
D.shot({ d: 1, s: 500 });
C.enterMode();
S.run = true;
C.roam();
E.pop = () => {};
const b = C.body,
  inp = C.inp,
  P = C.police,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => a - Math.round(a / 6.2831853) * 6.2831853;
C.read = () => inp;
function keep(lat, speed, dir) {
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    e = wrap(b.psi - (face > 0 ? 0 : Math.PI)),
    k = C.path.curve(clamp(b.s + dir * b.speed * 0.25, 1, C.path.len - 1));
  Object.assign(inp, {
    steer: clamp(-e * 2.6 + (lat - b.lat) * face * 0.22 + k * face * (18 + b.speed * 0.9), -1, 1),
    gas: b.speed < speed ? 1 : 0,
    brake: b.speed > speed + 1.5 ? 1 : 0,
    hand: 0,
    nos: 0,
  });
}
let kept = 0,
  runs = 0,
  nan = 0,
  off = 0,
  stuck = 0,
  slow = 0;
for (const X of N.RAMPS.filter(x => !x.far && !x.out)) // (nobody hunts on the one out to the Wangan line)
  for (const way of [1, -1])
    for (const [v, traffic] of [
      [16, false],
      [24, false],
      [20, true],
      [32, false],
    ]) {
      const down = (way > 0) === X.exit;
      C.roam();
      const dir = down ? X.f : 1,
        road = down ? X.ring : X.street,
        lane = down || !X.exit ? -5.4 * dir : 3.1,
        s = down ? X.at - X.f * 170 : X.cross - 110;
      C.put(N.ROAD[road].di, s, lane, 10, road);
      b.place(s, lane, v, dir > 0 ? 0 : Math.PI);
      if (!traffic) {
        E.traffic.forEach(t => t.on && C.drop(t));
        C.traffic = () => {};
      } else delete C.traffic;
      const us = [P.unit(0)];
      P.sendOut(us[0], road, s - dir * 26, lane, v, dir);
      us.push(P.unit(0));
      P.sendOut(us[1], road, s - dir * 42, lane, v, dir);
      P.start(2);
      const log = [];
      let t = 0,
        outAt = 0,
        lost = [0, 0];
      for (; t < 70; t += 1 / 60) {
        const R = N.ROAD[C.road];
        if (R.ramp) keep(0, v, down === X.exit ? 1 : -1);
        else if (R.ring) keep(down ? ((b.s - X.z0) * X.f > 20 ? 4.3 - M.edge(X, b.s, -99) : -5.4) : 5.4 * X.f, v, down ? X.f : -X.f);
        else keep(down ? 3 : X.exit ? 3.1 : -3.1, v, down ? -1 : 1);
        if (b.speed < 1.5) {
          if ((slow += 1 / 60) > 2.5) {
            C.recover();
            b.place(b.s, N.ROAD[C.road].ramp ? 0 : b.lat, 8, (N.ROAD[C.road].ramp ? down === X.exit : dir * (down || N.ROAD[C.road].di === 3 ? 1 : 1) > 0) ? 0 : Math.PI);
            slow = 0;
            stuck++;
          }
        } else slow = 0;
        const was = C.road;
        S.t += 1 / 60;
        P.caught = () => {};
        P.call = 9;
        C.update(1 / 60);
        D.pose(1 / 60);
        if (N.ROAD[was].ramp && !N.ROAD[C.road].ramp) outAt = t;
        us.forEach((u, i) => {
          const h = u.h;
          if (!h.on) return (lost[i] ||= +t.toFixed(1));
          if (![h.s, h.lat, h.psi, h.u].every(Number.isFinite)) nan++;
          const Q = N.ROAD[h.road];
          if (Q.ramp && Math.abs(h.lat) > Q.half(h.s, Math.sign(h.lat)) + 0.4) off++;
        });
        if (Math.round(t * 60) % 180 === 0) log.push(`${C.road} ${b.s | 0} | ${us.map(u => (u.h.on ? `${u.h.road} ${u.h.s | 0} ${u.h.lat.toFixed(0)} v${u.h.speed | 0} g${u.h.gap | 0}` : 'gone')).join(' | ')}`);
        if (outAt && t > outAt + 7) break;
      }
      runs++;
      const best = Math.min(...us.map(u => (u.h.on ? u.h.gap : 1e9)));
      if (outAt && best < 120) kept++;
      out.push(`${X.id} way ${way} v ${v}${traffic ? ' traffic' : ''}: out at ${outAt.toFixed(1)} s, then ${us.map(u => (u.h.on ? (u.h.gap | 0) + ' m' : 'gone')).join(', ')}${best > 120 ? '\n   ' + log.join('\n   ') : ''}`);
    }
out.push(`kept: ${kept}/${runs}, nan ${nan}, steps outside the slip road ${off}, player stuck ${stuck}`);
return out.join('\n');
