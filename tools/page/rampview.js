// PORT=8123 node tools/page.mjs OUT page/rampview.js ID=chuo-exit [SEASON=winter LEVEL=] : a slip road as the driver sees it in free roam, with everything
// the campaign puts there: on the way to it, in its mouth, all along it, and out again. Chase camera, one still every STEP=30 m.
const N = await import('./js/net.js'),
  id = 'ID',
  gap = +'STEP' || 30,
  season = 'SEASON',
  out = [],
  b = C.body;
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
D.shot({ d: 3, s: 200, road: 'chuo' });
D.shot({ d: 2, s: 500 });
D.shot({ d: 1, s: 500 });
C.E.shop(null);
C.enterMode();
S.run = true;
C.roam();
C.E.lesson = () => false;
C.E.pop = () => {};
if (/^[a-z]+$/.test(season)) C.seasons.force(season);
C.traffic = C.ramps.traffic = () => {};
C.police.enabled = false;
C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
const X = N.RAMPS.find(x => x.id === id),
  shots = [];
/** the places, in the order of driving: road, s, lat, heading */
const di = r => N.ROAD[r].di;
const walk = [];
if (X.exit) for (const d of [130, 90, 50, 20]) walk.push([X.ring, Math.min(X.z0, X.n) - d + 20, -5.4, 0]);
else {
  for (const m of [110, 70, 35, 12]) walk.push([X.street, X.cross - m, -2.1, 0]);
}
// all along it, on the one of its two roads you would be on: the world changes half way round the bend
const Y = X.far ? N.RAMPS.find(y => y.far && y.rh === X.rc) : X,
  first = X.exit ? X.rh : X.rc,
  second = X.far ? Y.rh : X.exit ? X.rc : X.rh,
  from = +'FROM' || (X.exit ? X.un : 2),
  to = +'TO' || (X.exit && !X.far ? X.len - 4 : X.far ? Y.un : X.un);
for (let u = from; u < to; u += gap) {
  const r = u < X.mid - 1 ? first : second;
  walk.push([r.id, u - r.u0, 0, 0]);
}
if (+'FROM') walk.splice(0, 4);
for (const [road, s, lat, psi] of walk) {
  if (!N.ROAD[road]) continue;
  C.put(di(road), s, lat, 14, road);
  b.psi = psi;
  for (let i = 0; i < 30; i++) {
    S.t += 1 / 60;
    C.ramps.open?.(true);
    b.place(s, lat, 12, psi);
    C.update(1 / 60);
    D.pose(1 / 60);
  }
  await snap(`${String(shots.length).padStart(2, '0')}`);
  shots.push(`${road} ${s | 0}`);
}
return JSON.stringify({ X: Object.fromEntries(Object.entries(X).filter(([, v]) => typeof v !== 'object')), shots });
