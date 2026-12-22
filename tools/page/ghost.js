// PORT=8123 node tools/page.mjs OUT page/ghost.js IDS=all DT=1/60 : every timed event driven by the automatic drivers, then its stored ghost
// is posed at each moment of the run and compared with where the car really was (the drawn car, in the world, at every step).
// Also: size stored, ghost seen whenever it is in the player's district, no jump for a player 2 s ahead or behind.
const { EVENTS } = await import('./js/career.js'),
  N = await import('./js/net.js'),
  G = await import('./js/ghost.js'),
  { profile } = await import('./js/drive.js'),
  { router } = await import('./tools/router.js');
window.D_ = D;
eval(PILOT);
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
localStorage.removeItem('mayonaka.ghosts');
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
for (const id of ['kagero', 'suisei', 'raiden']) C.career.addCar(id);
C.career.state.fans = 1e6;
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
  read = C.read.bind(C),
  CAR = { 1: 'tsubame', 2: 'kagero', 3: 'suisei', 4: 'raiden' },
  out = [],
  dt = DT;
const want = 'IDS';
for (const e of EVENTS.filter(e => e.type === 'time' && (want === 'all' || want.split(',').includes(e.id)))) {
  seed = 5;
  C.career.state.current = CAR[e.chapter] || 'raiden';
  C.read = read;
  delete C.read;
  C.roam();
  res = null;
  C.start(e.id);
  if (e.road) C.ev = { ...C.ev, traffic: 0 };
  const auto = e.road ? router(D, C, S, N, 34, false) : null,
    truth = [];
  let set = false,
    t = 0;
  const note = () => {
    const b = C.body,
      p = C.path.pos(b.s, b.lat);
    truth.push({ t: C.time, di: S.di, road: C.road, s: b.s, lat: b.lat, psi: b.psi, x: p.x, z: p.z, yaw: -C.path.at(b.s).a - b.psi, gone: C.gone, left: C.left });
  };
  note();
  while (!res && t < 420) {
    C.update(dt);
    t += dt;
    if (auto) auto.tick();
    else window.pilot(C, S, { prof });
    if (auto && C.mode === 'run' && !set) set = auto.trip(e.to);
    if (C.mode === 'run') note();
    else if (C.mode === 'done' && truth.at(-1).t < C.time) note();
  }
  const g = G.load(e.id);
  if (!g) {
    out.push(`${e.id} NOT STORED (${res ? res.medal : 'did not finish'} at ${C.time.toFixed(1)} s)`);
    continue;
  }
  const K = G.unpack(g.d);
  // play it: the player's world is set to where the recorded car was, and the ghost must be there
  C.ghost.clear();
  C.ev = e;
  C.ghost.begin();
  const gh = C.ghost,
    ride = r => {
      S.di = r.di;
      if (r.di === 3) S.road = r.road;
      C.body.s = r.s;
    };
  let worst = 0,
    turn = 0,
    hidden = 0,
    where = '';
  for (const r of truth) {
    ride(r);
    gh.clock = r.t;
    gh.pose(dt);
    const c = gh.car.group,
      d = Math.hypot(c.position.x - r.x, c.position.z - r.z),
      a = Math.abs(Math.atan2(Math.sin(c.rotation.y - r.yaw), Math.cos(c.rotation.y - r.yaw)));
    if (!c.visible) hidden++;
    else {
      if (d > worst) {
        worst = d;
        where = `${r.road} s ${r.s | 0} t ${r.t.toFixed(1)}`;
      }
      turn = Math.max(turn, a);
    }
  }
  let jump = 0,
    seen = 0;
  for (const off of [2, -2]) {
    let px = null,
      pdi = 0;
    for (const r of truth) {
      ride(r);
      gh.clock = r.t + off;
      gh.pose(dt);
      const c = gh.car.group;
      if (c.visible && gh.clock > 0 && gh.clock < gh.time) {
        seen++;
        if (px !== null && pdi === r.di) jump = Math.max(jump, Math.hypot(c.position.x - px[0], c.position.z - px[1]) - 90 * dt);
        px = [c.position.x, c.position.z];
        pdi = r.di;
      } else px = null;
    }
  }
  const changes = truth.filter((r, i) => i && r.road !== truth[i - 1].road).length;
  out.push(
    `${e.id.padEnd(7)} ${C.career.state.current.padEnd(8)} run ${g.t.toFixed(1)} s, ${changes} road changes, ${K.n} points, ${g.d.length} chars (${JSON.stringify(g).length} stored); worst ${worst.toFixed(3)} m (${where}), heading ${((turn * 180) / Math.PI).toFixed(1)} deg, hidden ${hidden} of ${truth.length}; 2 s off: seen ${seen} frames, worst step beyond top speed ${jump.toFixed(2)} m`,
  );
}
out.push(`all ghosts together: ${localStorage['mayonaka.ghosts'].length} chars`);
return out.join('\n');
