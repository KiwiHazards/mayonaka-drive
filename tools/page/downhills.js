// node tools/page.mjs OUT page/downhills.js PART=ride|cost|shots ONLY=all SEED=1 : the hills of downtown in the game (js/hills.js).
// ride: over every hill both ways in traffic at 60, 145 and 200 km/h with all ten cameras: cameras under the ground, cars off the ground, who flies and comes down straight.
// cost: draw calls and triangles of whole frames every 40 m of the four streets with hills, both ways. Runs on an older build too.
// shots: stills (W, H, TOUCH), ONLY=name+name. Give all three arguments.
const { ROAD } = await import('/js/net.js'),
  THREE_ = await import('/js/kit.js');
const hills = await import('/js/hills.js').catch(() => null),
  hill = hills?.hill || (() => 0);
let seed = SEED;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.shop?.('garage');
C.roam();
C.save = () => {};
C.police.step = () => {};
C.legend.step = () => {};
const only = 'ONLY' === 'all' ? null : 'ONLY'.split('+'),
  b = C.body,
  rig = D.rig,
  r = D.pipe.r,
  out = [],
  f2 = x => x.toFixed(2),
  inp = C.inp,
  { max, min, abs } = Math;
let steps = 0,
  bad = 0,
  aim = 0,
  lane = 2.1,
  way = 1;
/** Straight along the road in a lane at a speed */
C.read = () => {
  const off = Math.atan2(Math.sin(b.psi - (way > 0 ? 0 : Math.PI)), Math.cos(b.psi - (way > 0 ? 0 : Math.PI)));
  return Object.assign(inp, {
    steer: max(-1, min(1, ((-lane * way - b.lat) * way * 0.05 - off * 2.2) * 1.4)),
    gas: b.speed < aim ? 1 : 0,
    brake: b.speed > aim + 2 ? 0.5 : 0,
    hand: 0,
    nos: 0,
  });
};
const seat = (road, s, dir, v) => {
    C.put(3, s, -lane * dir, 0, road);
    b.place(s, -lane * dir, v, dir > 0 ? 0 : Math.PI);
    way = dir;
    aim = v;
    rig.snap = true;
  },
  HILLY = [
    ['kuramae', 60, 380],
    ['kuramae', 505, 660],
    ['hibiya', 940, 1230],
    ['hakusan', 505, 655],
    ['yasukuni', 530, 800],
    ['yasukuni', 935, 1050],
  ];

if ('PART' === 'ride') {
  for (const [road, a, z] of HILLY)
    for (const dir of [1, -1])
      for (const kmh of [60, 145, 200]) {
        const name = `${road} ${a}${dir > 0 ? '+' : '-'} ${kmh}`;
        if (only && !only.some(o => name.startsWith(o))) continue;
        let high = 0,
          under = 0,
          cams = 0,
          off = 0,
          loose = 0,
          air = 0,
          worst = 0,
          n = 0;
        lane = 2.1;
        seat(road, dir > 0 ? max(4, a - 30) : min(ROAD[road].len - 4, z + 30), dir, kmh / 3.6);
        if (kmh > 60) {
          C.clearTraffic();
          C.traffic = () => {};
        } else delete C.traffic;
        const { path } = ROAD[road];
        while (C.road === road && b.s > a - 40 && b.s < z + 40 && n < 60 * 60) {
          n++;
          steps++;
          S.t += 1 / 60;
          C.update(1 / 60);
          if (n % 7 === 0) rig.i = (rig.i + 1) % 10;
          D.pose?.(1 / 60);
          rig.snap = n % 7 === 0;
          D.frame && n % 50 === 1 ? D.frame(1 / 60, false) : 0;
          if (n % 50 === 1) {
            cams++;
            const p = rig.cam.position,
              g = hill(p.x, p.z);
            if (!(p.y > g + 0.12)) (under++, (worst = min(worst, p.y - g)));
          }
          if (![b.s, b.lat, b.u, b.psi, S.air, S.nose, S.x ?? 0].every(Number.isFinite)) bad++;
          high = max(high, S.air || 0);
          if (S.air > 0.05) air += 1 / 60;
          off = max(off, abs(b.lat + lane * dir));
          for (const t of C.E.traffic) {
            if (!t.on || !t.cs || ROAD[t.road]?.di !== 3) continue;
            const g = t.o.group.position;
            if (abs(g.y - hill(g.x, g.z)) > 0.05) loose++;
          }
        }
        out.push(
          `${name.padEnd(18)} ${(n / 60).toFixed(1)} s, ends ${C.road} ${b.s | 0} at ${(b.speed * 3.6).toFixed(0)}, off its line ${f2(off)} m, in the air ${f2(air)} s up to ${f2(high)} m, cameras under the ground ${under} of ${cams} (${f2(worst)}), cars off the ground ${loose}`,
        );
        if (under || loose || off > 1.5) bad++;
      }
  out.push(`steps ${steps}, BAD ${bad}`);
}
if ('PART' === 'cost') {
  const top = [];
  r.info.autoReset = false;
  C.traffic = () => {};
  for (const [road, a, z] of HILLY)
    for (const dir of [1, -1]) {
      const q = [0, 0, 0];
      for (let s = a; s <= z; s += 40) {
        D.shot({ d: 3, road, s, lat: -2.1 * dir, cam: 'chase' });
        S.yaw = dir > 0 ? 0 : Math.PI;
        rig.snap = true;
        D.frame(0.016, false);
        r.info.reset();
        D.frame(0.016, false);
        const c = r.info.render.calls,
          t = r.info.render.triangles;
        if (c > q[0]) q[0] = c;
        if (t > q[1]) ((q[1] = t), (q[2] = s));
      }
      out.push(`${road.padEnd(9)}${a}${dir > 0 ? '+' : '-'}  calls up to ${q[0]}, triangles up to ${(q[1] / 1e6).toFixed(2)} M (at ${q[2]})`);
      top.push(q);
    }
  out.push(`most: ${max(...top.map(q => q[0]))} calls, ${(max(...top.map(q => q[1])) / 1e6).toFixed(2)} M triangles`);
}
if ('PART' === 'shots') {
  // name, road, s, direction, camera, then an eye of its own: metres ahead, across and up, and what it looks at
  const list = [
    ['01-below', 'kuramae', 52, 1, 'chase'],
    ['02-below-east', 'kuramae', 372, -1, 'chase'],
    ['03-top-east', 'kuramae', 266, 1, 'chase'],
    ['04-top-west', 'kuramae', 176, -1, 'chase'],
    ['05-side', 'kuramae', 110, 1, 'chase', [-30, 10, 6, 60, -8, 4]],
    ['06-side-steep', 'kuramae', 310, 1, 'chase', [34, 9.5, 2.5, -40, -6, 6]],
    ['07-cross', 'hibiya', 1176, -1, 'chase'],
    ['08-hibiya-below', 'hibiya', 968, 1, 'chase'],
    ['09-hibiya-down', 'hibiya', 1184, 1, 'chase'],
    ['10-tunnel-up', 'hibiya', 1296, -1, 'chase'],
    ['11-dip', 'kuramae', 516, 1, 'chase'],
    ['12-dip-bottom', 'kuramae', 578, 1, 'chase'],
    ['13-dip-side', 'kuramae', 570, 1, 'chase', [-44, 11, 3, 40, -8, 0]],
    ['14-hakusan', 'hakusan', 520, 1, 'chase'],
    ['15-hakusan-top', 'hakusan', 576, 1, 'chase'],
    ['16-hakusan-side', 'hakusan', 580, 1, 'chase', [30, 9.6, 1.2, -4, -2, 1.2]],
    ['17-yasukuni', 'yasukuni', 536, 1, 'chase'],
    ['18-yasukuni-top', 'yasukuni', 640, 1, 'chase'],
    ['19-yasukuni-back', 'yasukuni', 1040, -1, 'chase'],
    ['20-seat', 'kuramae', 262, 1, 'cockpit'],
    ['21-bonnet', 'hakusan', 548, 1, 'hood'],
    ['22-above', 'kuramae', 215, 1, 'chase', [-60, 60, 70, 40, -20, 0]],
    ['23-walk', 'kuramae', 128, 1, 'chase', [-10, 8.6, 1.7, 16, 12.4, 1.4]],
    ['24-walk-steep', 'kuramae', 322, 1, 'chase', [10, -8.6, 1.7, -16, -12.4, 2.2]],
    ['25-air', 'hakusan', 500, 1, 'chase', [9, 6.6, 0.6, 0, -2, 0.9], 185, 594],
    ['26-air-far', 'kuramae', 205, 1, 'chase', [26, 7.4, 1, 0, -2.1, 1], 200, 300],
    ['27-rain', 'kuramae', 268, 1, 'chase', null, 0, 0, 'rain'],
    ['28-snow', 'kuramae', 60, 1, 'chase', null, 0, 0, 'snow'],
    ['34-autumn', 'yasukuni', 572, 1, 'chase', null, 0, 0, 'autumn'],
    ['35-autumn-side', 'yasukuni', 625, 1, 'chase', [-22, 5, 2.2, 10, -9, 1.6], 0, 0, 'autumn'],
    ['29-up-steep', 'kuramae', 300, -1, 'chase'],
    ['30-box', 'hibiya', 1225, 1, 'chase', [7, -7.4, 1.1, 0, -10.4, 0.9]],
    ['31-cat', 'hibiya', 990, 1, 'chase', [-6, -6, 1.6, 0, -10, 0.8]],
    ['32-line', 'hakusan', 535, 1, 'chase', null, 0, 0, 'line'],
    ['33-line-top', 'kuramae', 262, 1, 'chase', null, 0, 0, 'line'],
  ];
  for (const [name, road, s, dir, cam, eye, kmh = 0, to = 0, how] of list) {
    if (only && !only.some(o => name.includes(o))) continue;
    delete C.traffic;
    C.nights.force?.(how === 'rain' ? 'rain' : 'clear');
    S.wantRain = how === 'rain';
    S.rain = how === 'rain' ? 1 : 0;
    C.seasons.force(how === 'snow' ? 'winter' : how === 'autumn' ? how : null);
    lane = 2.1;
    seat(road, s, dir, kmh ? kmh / 3.6 : 9);
    D.cutTo(cam);
    let n = 0;
    if (to) {
      C.clearTraffic();
      C.traffic = () => {};
      while ((to - b.s) * dir > 0 && n++ < 900) ((S.t += 1 / 60), C.update(1 / 60));
    } else {
      for (; n < 100; n++) {
        S.t += 1 / 60;
        b.place(s, -lane * dir, 9, dir > 0 ? 0 : Math.PI);
        C.update(1 / 60);
      }
    }
    if (how === 'line') {
      C.career.state.cash = 1e9;
      C.career.state.gauges = ['line', 'race'];
      C.career.fitGauge(C.career.state.current, 'race');
      D.menu().gps.setTarget({ road, s: s + 190, name: 'There' });
      for (let i = 0; i < 30; i++) D.menu().gps.update(1 / 60, { road, s: b.s, lat: b.lat, psi: b.psi, v: b.speed }), D.guide().update(1 / 60, true);
    } else D.menu().gps.clear();
    if (eye) {
      const p = ROAD[road].path.pos(b.s, 0),
        a = ROAD[road].path.at(b.s).a,
        at = (d, l, y) => {
          const x = p.x + Math.sin(a) * d * dir + Math.cos(a) * l * dir,
            z = p.z - Math.cos(a) * d * dir + Math.sin(a) * l * dir;
          return new THREE_.THREE.Vector3(x, y + (y > 40 ? 0 : hill(x, z)), z);
        },
        view = [at(...eye.slice(0, 3)), at(...eye.slice(3)), 50, 0];
      C.takedown.film = () => view.map(v => v.clone?.() ?? v);
    } else C.takedown.film = null;
    rig.snap = true;
    for (let i = 0; i < 3; i++) D.frame(0.016, false);
    r.info.autoReset = false;
    r.info.reset();
    D.frame(0.016, false);
    const q = [r.info.render.calls, Math.round(r.info.render.triangles / 1000)];
    await photo(name);
    out.push(`${name}: s ${b.s.toFixed(0)}, air ${f2(S.air || 0)}, ${q[0]} calls, ${q[1]}k`);
  }
}
return out.join('\n');
