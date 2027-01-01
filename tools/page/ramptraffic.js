// PORT=8123 node tools/page.mjs OUT page/ramptraffic.js [MINUTES=4]
// Traffic on the slip roads: the player stands or drives near each of them. Cars leave the expressway and join it, none of them stands still
// for long without a reason, none is outside its lane, every one goes back into the pool when free roam ends.
const N = await import('./js/net.js'),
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
C.police.wait = 1e9;
const b = C.body,
  R_ = C.ramps,
  pool = E.traffic.length,
  first = [...E.traffic],
  inp = C.inp;
C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: 1, nos: 0 });
let bad = 0;
for (const X of N.RAMPS.filter(x => !x.far && !x.out)) // (the one out to the Wangan line: page/wangan.js)
  for (const place of ['ring', 'on', 'street']) {
    C.roam();
    if (place === 'ring') C.put(N.ROAD[X.ring].di, X.at - X.f * 60, 2.1, 10, X.ring);
    else if (place === 'on') C.put(X.rc.di, X.exit ? X.rc.len - 60 : 60, 2.6, 10, X.rc.id);
    else C.put(3, X.cross - 60, X.exit ? -5.4 : 5.4, 10, X.street);
    b.place(b.s, b.lat, 0, 0);
    let seen = new Set(),
      lost = 0,
      nan = 0,
      still = 0,
      worst = 0,
      lat = 0,
      most = 0,
      jump = 0;
    const was = new Map();
    let shot = false;
    for (let t = 0; t < +'MINUTES' * 60; t += 1 / 30) {
      S.t += 1 / 30;
      C.update(1 / 30);
      if (E.traffic.length + R_.cars.length < pool) lost++;
      most = Math.max(most, R_.cars.length);
      for (const c of R_.cars) {
        if (!seen.has(c)) seen.add(c);
        if (![c.u, c.v, c.off, c.cs?.x].every(Number.isFinite)) nan++;
        const w = was.get(c);
        if (w && Math.hypot(w.x - c.cs.x, w.z - c.cs.z) > c.v / 30 + 0.6) jump++;
        was.set(c, { x: c.cs.x, z: c.cs.z });
        c.wait = c.v < 0.5 ? (c.wait || 0) + 1 / 30 : 0;
        worst = Math.max(worst, c.wait);
        lat = Math.max(lat, Math.abs(c.off));
        if (!shot && 'SHOT' === '1' && Math.hypot(c.cs.x - C.path.pos(b.s, b.lat).x, c.cs.z - C.path.pos(b.s, b.lat).z) < 40 && t > 5) {
          shot = true;
          E.rig.snap = true;
          D.pose(0.016);
          await snap(X.id + place);
        }
      }
    }
    const ok = !nan && !lost && !jump && worst < 60;
    if (!ok) bad++;
    out.push(`${ok ? 'ok  ' : 'FAIL'} ${X.id} ${place}: ${seen.size} cars, at most ${most} at once, longest stand ${worst.toFixed(0)} s, aside ${lat.toFixed(1)} m, jumps ${jump}, nan ${nan}, lost ${lost}`);
  }
C.leaveMode();
const same = E.traffic.length === pool && first.every(t => E.traffic.includes(t));
out.push(`${same ? 'ok  ' : 'FAIL'} every car is back in the pool (${E.traffic.length} of ${pool}), order ${first.every((t, i) => t === E.traffic[i]) ? 'kept' : 'changed'}`);
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nall good');
