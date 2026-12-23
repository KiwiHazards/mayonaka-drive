// PORT=8123 node tools/page.mjs OUT page/shutdown.js IDS=shut1 TOP=34 : street shutdowns.
// Courses: the automatic driver takes them against their medal times; every fence is rammed at 40 m/s and must hold. IDS=street: the fences of the street races. Loop events (IDS=loop): no traffic, fences only in Roppongi. Everything opens again afterwards.
const N = await import('./js/net.js'), { EVENTS } = await import('./js/career.js'), { router } = await import('./tools/router.js');
D.shot({ d: 0, s: 478 }); D.enter(3, 'chuo'); C.career.state.cash = 1e9; C.career.state.fans = 1e6; C.enterMode(); S.run = true; C.E.pop = () => {}; C.save = () => {}; let res = null; C.E.showResults = (e, r) => (res = r);
const CAR = { 2: 'kagero', 3: 'suisei', 4: 'raiden', 5: 'raiden' }, out = [], b = C.body, read = C.read.bind(C); for (const id of new Set(Object.values(CAR))) C.career.addCar(id);
const list = EVENTS.filter(e => e.closed && ('IDS' === 'loop' ? !e.course : 'IDS' === 'street' ? e.city : e.id === 'IDS')), cars = () => D.traffic().filter(t => t.on).length;
for (const e of list) {
  C.career.state.current = CAR[e.chapter]; C.roam(); step(2); const before = cars(); C.start(e.id); let seen = 0, off = 0, nan = 0;
  for (let i = 0; i < 400 && C.mode !== 'run'; i++) step(1 / 60);
  if (!e.course) { step(20, { gas: true }); seen = cars(); C.put(0, 340, -2.1, 20); step(0.3); await snap(e.id); C.roam(); step(3); out.push(`${e.id}: traffic before ${before}, during ${seen}, after ${cars()}`); continue; }
  let going = 0; const open = N.courseOpen(e), auto = router(D, C, S, N, TOP, false); const own = N.route({ road: e.road, s: e.s, dir: 1 }, e.to), k = ['a', 'b'];
  for (let i = 0; !e.city && i < 300 * 60 && C.mode === 'run'; i++) { step(1 / 60, {}, () => { auto.tick(); if (!going) going = auto.trip(e.to); }); seen = Math.max(seen, cars()); if (!Number.isFinite(b.s + b.lat)) nan++; if (k.length && i === (k.length === 2 ? 230 : 900)) await snap(e.id + k.shift()); }
  if (e.city) out.push(e.id); // driven by cityrace.js
  else out.push(`${e.id}: ${own.len | 0} m by ${own.legs.map(l => l.road).join(' ')}; ${C.result?.won ? 'finished' : 'not finished'} in ${C.time.toFixed(1)} s, gold ${C.par.map(x => x.toFixed(1)).join(' / ')}, place on the clock ${1 + C.par.filter(x => C.time > x).length}, traffic ${seen}, bad ${nan}`);
  // ram every fence
  C.read = () => C.inp; let held = 0; const F = N.fences(open);
  for (const f of F) for (const lat of [-6, 0, 5]) { C.start(e.id); C.mode = 'run'; if (C.road !== f.road) C.E.setRoad(f.road); b.place(f.s - f.dir * 5, lat, 40, f.dir > 0 ? 0 : Math.PI); Object.assign(C.inp, { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 }); let ok = true; for (let t = 0; t < 1.5; t += 1 / 60) { C.update(1 / 60); if (C.road === f.road && (b.s - f.s) * f.dir > N.WALL) ok = false; } if (ok) held++; }
  C.read = read; C.roam(); const again = N.streets.open === null; out.push(`  fences ${F.length}, held ${held} of ${F.length * 3}; opened again ${again}`);
}
return out.join('\n');
