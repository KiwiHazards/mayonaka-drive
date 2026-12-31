// PORT=8123 node tools/page.mjs OUT page/line.js [WHAT=stills|drive] : the GPS upgrades on the road (js/guide.js).
// stills: both lines in an event on the loop, downtown on closed streets and in traffic, on the mountain pass, from the seat, at too high a speed.
// drive: what it shows and when: nothing without the upgrade, without a way to go, in photo mode, in the wrong direction, after the event; no gap or
// jump over tunnels, crossings and a change of route; casual mode has none of it.
const { crossAt, HALF, WALL } = await import('./js/net.js'),
  { farOf } = await import('./js/places.js');
const G = D.guide(),
  camp = C,
  out = [];
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  out.push((c ? '  ok   ' : '  FAIL ') + m);
};
const what = 'WHAT' === 'drive' ? 'drive' : 'stills';
await D.startCampaign();
if (!camp.career.state.current) {
  camp.career.state.cash = 9e6;
  camp.career.buyCar('suisei');
}
D.menu().close();
camp.E.shop('garage');
camp.roam();
camp.workshop.leave(); // the game does this behind the fade
document.body.classList.remove('inshop');
D.menu().close();
S.fade = 0;
camp.career.state.gauges = ['line', 'race'];
const fit = k => camp.career.fitGauge(camp.career.state.current, k),
  go = (sec, keys, f) =>
    step(sec, keys, () => {
      const b = camp.body;
      D.menu().hud(camp.hud());
      D.menu().gps.update(1 / 60, { road: S.road, s: b.s, lat: b.lat, psi: b.psi, v: b.speed });
      G.update(1 / 60, true);
      f?.();
    }),
  place = (di, road, s, lat, v, psi = 0) => {
    camp.put(di, s, lat, v, road);
    camp.body.place(s, lat, v, psi);
    camp.sync(0);
  },
  start = id => {
    camp.start(id);
    camp.t0 = 0.05;
    go(0.2);
  },
  at = (gone, v) => {
    // jump along an event on the loop
    const [di, s] = camp.where(camp.g0 + gone);
    camp.put(di, s, -2.1, v);
    camp.lastG = camp.G(di, s);
    camp.gone = gone;
  };
if (what === 'stills') {
  D.setLook('sharp');
  const cam = async (id, name) => {
    D.cutTo(id);
    D.rig.snap = true;
    go(0.1);
    D.rig.snap = true;
    await snap(name);
  };
  fit('line');
  start('clock1');
  at(1100, 38);
  go(0.7, { gas: true });
  await cam('chase', '1-lane-loop');
  await cam('cockpit', '2-lane-cockpit');
  fit('race');
  at(1100, 52);
  go(0.7, { gas: true });
  await cam('chase', '3-race-loop');
  camp.roam();
  fit('race');
  start('shut1');
  {
    // 75 m before the first corner of the course
    const l = D.menu().gps.following.r.legs[0],
      way = Math.sign(l.b - l.a);
    place(3, l.road, l.b - way * 95, -2.1 * way, 36, way > 0 ? 0 : Math.PI);
  }
  go(0.7);
  await cam('chase', '4-race-closed');
  camp.roam();
  start('city1');
  place(3, 'chuo', 310, -2.1, 25);
  go(0.7);
  await cam('chase', '5-race-traffic');
  fit('line');
  go(0.5);
  await cam('chase', '6-lane-traffic');
  camp.roam();
  fit('race');
  start('pass5');
  place(4, 'pass', 2110, 1, 26, Math.PI);
  go(0.7);
  await cam('chase', '7-race-pass');
  camp.roam();
  start('clock4');
  S.rain = S.wantRain = 1;
  at(1400, 50);
  go(0.7);
  await cam('chase', '8-race-rain');
  return JSON.stringify({ calls: D.pipe.calls, stats: G.stats });
}
const shown = () => !!G.now.mesh?.visible,
  P0 = () => {
    // the place of the line beside the car, in the world
    const a = G.now.mesh.geometry.attributes.position,
      n = G.now.mesh.geometry.drawRange.count / 3 + 2;
    return Array.from({ length: Math.floor(n / 2) }, (_, i) => [(a.getX(2 * i) + a.getX(2 * i + 1)) / 2, (a.getY(2 * i) + a.getY(2 * i + 1)) / 2, (a.getZ(2 * i) + a.getZ(2 * i + 1)) / 2]);
  },
  even = () => {
    const p = P0();
    let g = 0;
    for (let i = 1; i < p.length; i++) g = Math.max(g, Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
    return p.length > 1 && p.flat().every(Number.isFinite) ? g : 99;
  };
fit('map');
place(3, 'chuo', 60, -2.1, 14);
D.menu().gps.setTarget({ road: 'hakusan', s: 500, name: 'Test' });
go(0.6);
ok(!shown() && !G.now.C, 'map only: no line');
fit('line');
go(0.8);
ok(shown() && G.now.level === null, 'road line: there, and always blue');
fit('race');
go(0.8);
ok(shown() && !!G.now.level, 'racing line: there, with its colours');
S.photo = true;
G.update(1 / 60, true);
ok(!shown(), 'not in photo mode');
S.photo = false;
go(0.1);
ok(shown(), 'back afterwards');
D.menu().gps.clear();
go(0.8);
ok(!shown(), 'nowhere to go: no line');
// drive a long way through tunnels, forks and crossings with the car set on the line itself
for (const [from, to, race] of [
  [{ di: 3, road: 'chuo', s: 420, back: true }, { road: 'bay', s: 1200 }, true],
  [{ di: 1, road: 'shinjuku', s: 1700 }, { road: 'pass', s: 900 }, false],
  [{ di: 2, road: 'bay', s: 1900 }, { road: 'ginza', s: 0 }, true],
  [{ di: 0, road: 'roppongi', s: 1500 }, { road: 'showa', s: 300 }, true],
]) {
  if (!D.menu().gps.setTarget({ ...to, name: 'There' })) D.menu().gps.setTarget({ road: 'harumi', s: 300, name: 'There' });
  fit(race ? 'race' : 'line');
  place(from.di, from.road, from.s, from.back ? 2.1 : -2.1, 20, from.back ? Math.PI : 0); // facing the way it goes: turned away from it there is no line
  go(0.7);
  let gap = 0,
    far = 0,
    gone = 0,
    frames = 0,
    ds = new Set(),
    lays = G.stats.lays;
  // the car follows the line: put on the place 0.4 m further along it at every step
  for (let i = 0; i < 6000 && D.menu().gps.target; i++) {
    const p = P0(),
      b = camp.body,
      c = camp.path.at(b.s),
      // the change of road as Campaign.drive does it: what the car is at is asked before it moves
      slip = camp.ramps.hill(),
      cross = camp.E.S.di === 3 ? crossAt(camp.road, b.s, 40) : null,
      big = camp.ramps.on ? null : farOf(camp.E.S.di);
    let m = 0,
      best = 1e9;
    const x = c.x + Math.cos(c.a) * b.lat,
      z = c.z + Math.sin(c.a) * b.lat;
    p.forEach((q, k) => {
      const d = Math.hypot(q[0] - x, q[2] - z);
      if (d < best) ((best = d), (m = k));
    });
    if (i > 5) far = Math.max(far, best);
    const q = p[Math.min(p.length - 1, m + 2)],
      w = p[Math.min(p.length - 1, m + 3)],
      dx = q[0] - x,
      dz = q[2] - z,
      psi = Math.atan2(w[0] - q[0], q[2] - w[2]) - c.a;
    b.s += dx * Math.sin(c.a) - dz * Math.cos(c.a);
    b.lat += dx * Math.cos(c.a) + dz * Math.sin(c.a);
    b.psi = Math.atan2(Math.sin(psi), Math.cos(psi));
    if (cross && Math.abs(b.lat) > HALF && Math.abs(b.s - cross.s) <= WALL) camp.handOver(cross);
    if (cross || slip || big?.slip) camp.ramps.step(); // on to a slip road or off it
    camp.swap();
    camp.sync(0);
    D.menu().hud(camp.hud());
    D.menu().gps.update(1 / 60, { road: S.road, s: b.s, lat: b.lat, psi: b.psi, v: 20 });
    G.update(1 / 60, true);
    ds.add(S.di);
    frames++;
    if (!D.menu().gps.target) break;
    if (!shown()) gone++;
    else gap = Math.max(gap, even());
  }
  ok(!D.menu().gps.target, `${from.road} to ${to.road}: arrived by the line alone, ${frames} steps over districts ${[...ds]}`);
  ok(gone === 0 && gap < 2.8 && far < 2.3, `  never gone (${gone}), widest step ${gap.toFixed(2)} m, never further from it than ${far.toFixed(2)} m; laid ${G.stats.lays - lays} times`);
}
// an event: the way it goes, then nothing when it is over
start('clock1');
at(400, 40);
go(0.8);
ok(shown() && even() < 2.8, 'an event on the loop has its line without a destination');
camp.body.psi = Math.PI;
camp.body.u = 0;
go(0.6);
{
  const p = P0(),
    b = camp.body,
    // the plan of the road the car is on: along it and across
    at = q => {
      const c = camp.path.at(b.s);
      return [(q[0] - c.x) * Math.sin(c.a) - (q[2] - c.z) * Math.cos(c.a), (q[0] - c.x) * Math.cos(c.a) + (q[2] - c.z) * Math.sin(c.a)];
    },
    all = p.map(at);
  ok(shown() && G.now.F.turn.on, 'facing the wrong way: the line is there and turns round');
  ok(Math.hypot(all[0][0] + 2.2, all[0][1] - b.lat) < 0.3 && all[4][0] < all[0][0] - 1, `  from the nose (${all[0].map(v => v.toFixed(2))}), the way the car points`);
  ok(all[p.length - 1][0] > 60 && Math.max(...all.filter(q => Math.abs(q[0]) < 30).map(q => Math.abs(q[1]))) < 9, '  and back the right way, on the road');
}
camp.roam();
go(1);
ok(!shown(), 'gone after the event');
D.toTitle();
ok(!shown() && !G.now.C, 'and in casual mode there is none');
return out.join('\n') + `\n${bad ? bad + ' wrong' : 'all good'}`;
