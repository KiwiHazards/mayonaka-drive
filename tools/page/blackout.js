// PORT=8123 node tools/page.mjs OUT page/blackout.js PART=rules | PART=hide LAMPS=off RUNS=8 LEVEL=2 | PART=events | PART=shots
// Blackouts and the headlamp switch (js/blackout.js). rules: the power goes and comes back in one fade without a flicker, only where it should, and
// nothing is left behind. hide: round a corner with police behind, then stop there and wait, lamps off or on: how often they drive past.
// events: the three in the dark are dark and the rest are not. shots: every place with lamps on and off, dimmed to 40% too.
const N = await import('./js/net.js'),
  { U } = await import('./js/kit.js'),
  { EVENTS } = await import('./js/career.js'),
  { router } = await import('./tools/router.js');
const word = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  part = word('PART', 'rules'),
  b = C.body,
  B = C.blackout,
  P = C.police,
  pops = [],
  out = [];
let seed = +word('SEED', 1),
  bad = 0;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ok = (what, v, more = '') => {
  if (!v) bad++;
  out.push(`${v ? 'ok ' : 'BAD'} ${what} ${more}`);
};
D.shot({ d: 0, s: 478 });
ok('casual: no blackout', U.uOut.value.z === 0);
C.career.pickStarter('tsubame');
C.career.state.fans = 1e6;
for (const id of ['hello', 'clock1', 'boss1', 'boss2', 'boss3']) C.career.state.done[id] = { medal: 'gold', best: 1 };
C.E.lesson = () => false;
C.E.shop = () => {};
C.E.pulled = () => pops.push('pulled');
C.E.towed = o => ((C.towing = false), C.mend(), C.E.pulled(o)); // a wreck counts as caught
C.enterMode();
S.run = true;
C.roam();
C.E.pop = t => pops.push(t);
C.E.toast = t => pops.push(t);
const inp = C.inp,
  still = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, tool: 0 }),
  tick = () => {
    S.t += 1 / 60;
    C.update(1 / 60);
  };

if (part === 'rules') {
  for (const [di, road, s] of [
    [0, 'roppongi', 900],
    [1, 'shinjuku', 1200],
    [2, 'bay', 1200],
    [3, 'chuo', 320],
    [3, 'yasukuni', 900],
  ]) {
    C.put(di, s, -2.1, 10, road);
    C.nights.choose('dark');
    C.read = still;
    ok(`${road}: lit at first`, U.uOut.value.z === 0 && B.dark === 0);
    B.cut();
    let last = 0,
      jumps = 0,
      worst = 0,
      n = 0;
    b.u = 0;
    for (let i = 0; i < 60 * 40 && B.going > 0; i++) {
      tick();
      b.u = 0;
      if (B.dark < last - 1e-6) jumps++;
      worst = Math.max(worst, Math.abs(B.dark - last));
      last = B.dark;
      n++;
    }
    ok(`${road}: goes dark in one fade`, B.dark > 0.99 && !jumps && worst < 0.05, `${(n / 60).toFixed(1)} s for the quarter, biggest step ${worst.toFixed(3)}`);
    const ends = N.ROAD[road].path;
    if (!ends.open && di < 3) ok(`${road}: tunnels keep their light`, [150, ends.len - 150].every(q => ((p => B.power(p.x, p.z))(ends.pos(q, 0)) > 0.98)));
    B.restore();
    last = 1;
    jumps = 0;
    for (let i = 0; i < 60 * 40 && B.on; i++) {
      tick();
      b.u = 0;
      if (B.dark > last + 1e-6) jumps++;
      last = B.dark;
    }
    ok(`${road}: comes back in one fade`, !B.on && !jumps && U.uOut.value.z === 0);
  }
  // by itself, on a dark night, and sooner in a chase
  C.put(3, 320, -2.1, 10, 'chuo');
  C.nights.choose('dark');
  C.read = () => Object.assign(still(), { gas: b.speed < 9 ? 0.5 : 0 });
  const wait = B.wait;
  P.sendOut(P.unit(0), 'chuo', 200, -2.1, 5, 1);
  P.start(1);
  tick();
  ok('sooner when the police are there', B.wait <= 9.01, `${wait.toFixed(0)} s, then ${B.wait.toFixed(0)} s`);
  // the switch
  B.toggle();
  ok('lamps off', !B.lamps && B.shows() < 1);
  B.dark = 1;
  const dark = B.shows();
  inp.brake = 1;
  const brake = B.shows();
  inp.brake = 0;
  ok('brake lamps give you away', brake > dark * 2, `${dark.toFixed(2)} to ${brake.toFixed(2)}`);
  C.start('race2');
  ok('an event: lamps on, power on', B.lamps && !B.on && U.uOut.value.z === 0);
  C.roam();
  C.nights.choose('dark');
  B.cut('all', true);
  tick();
  C.leaveMode();
  ok('leaving: nothing left', U.uOut.value.z === 0 && B.lamps && B.dark === 0);
}
if (part === 'events') {
  for (const e of EVENTS) {
    C.start(e.id);
    for (let i = 0; i < 6; i++) tick();
    const dark = B.dark > 0.9;
    if (dark !== !!e.dark || (e.dark && S.di !== e.di)) ok(e.id, false, `dark ${B.dark}`);
  }
  ok('dark events are dark and no others', !bad, EVENTS.filter(e => e.dark).map(e => e.id).join(', '));
  C.roam();
  for (let i = 0; i < 6; i++) tick();
  ok('and it is over with them', B.dark === 0 && U.uOut.value.z === 0);
}
if (part === 'hide') {
  const off = word('LAMPS', 'off') === 'off',
    runs = +word('RUNS', 8),
    heat = +word('LEVEL', 2),
    res = { away: 0, caught: 0, found: 0 },
    T = [];
  const STREET = [
    ['chuo', 290, { road: 'yasukuni', s: 1080 }],
    ['harumi', 290, { road: 'chuo', s: 380 }],
    ['showa', 290, { road: 'yasukuni', s: 1020 }],
    ['kuramae', 290, { road: 'chuo', s: 600 }],
  ];
  for (let n = 0; n < runs; n++) {
    const [road, s, goal] = STREET[n % 4];
    delete C.read;
    C.roam();
    C.put(3, s, -2.1, 18, road);
    C.nights.choose('dark');
    B.cut('all', true);
    for (let i = 0; i < heat; i++) P.sendOut(P.unit(0), road, s - 105 - 14 * i, i % 2 ? -5.4 : -2.1, 18, 1);
    P.start(heat);
    const was = C.career.state.stats.escapes || 0,
      route = router(D, C, S, N, 30, false, 11.5, true),
      go = C.read;
    route.trip(goal);
    let hid = 0,
      hidAt = 0,
      seen = 0,
      trace = [],
      t = 0;
    pops.length = 0;
    C.read = () => {
      if (!hid && t > 3 && C.road === goal.road && N.crossAt(C.road, b.s, 26) === null && P.units.every(u => !u.busy || !u.h.sees)) {
        hid = 1;
        hidAt = t;
        if (off) B.lamps = false;
      }
      if (!hid) return go();
      // roll to the kerb and stand there, without the brake
      return Object.assign(still(), { steer: Math.max(-1, Math.min(1, (-5.6 * Math.sign(Math.cos(b.psi)) - b.lat) * 0.1 * Math.sign(Math.cos(b.psi)) - Math.sin(b.psi) * 2 * Math.sign(Math.cos(b.psi)))) * (b.speed > 2 ? 1 : 0) });
    };
    for (; t < 90 && P.state === 'chase'; t += 1 / 60) {
      tick();
      route.tick();
      if (hid && P.unseen === 0) seen++;
      if (word('LOG', 0) && Math.floor(t / 4) !== Math.floor((t + 1 / 60) / 4)) trace.push(`${P.unseen.toFixed(0)}:${P.units.filter(u => u.busy).map(u => u.h.gap.toFixed(0) + (u.h.sees ? 'S' + u.h.road.slice(0, 2) + u.h.speed.toFixed(0) : '')).join(',')}`);
    }
    const away = (C.career.state.stats.escapes || 0) > was;
    if (word('LOG', 0)) out.push(`  ${n}: hid at ${hidAt.toFixed(1)}, end ${t.toFixed(0)} ${P.state} unseen ${P.unseen.toFixed(1)} on ${C.road} ${b.s.toFixed(0)}/${b.lat.toFixed(1)} | ${trace.join(' ')} | ${pops.join('; ')}`);
    if (away) (res.away++, T.push(t));
    else res.caught++;
    if (seen > 30) res.found++;
  }
  out.push(`hide, lamps ${off ? 'off' : 'on'}, heat ${heat}: away ${res.away} of ${runs}, seen again ${res.found}; times ${T.map(t => t.toFixed(0)).join(' ')}`);
}
if (part === 'shots') {
  C.read = still;
  for (const [di, road, s] of [
    [0, 'roppongi', 900],
    [1, 'shinjuku', 1200],
    [2, 'bay', 1200],
    [3, 'chuo', 320],
    [3, 'yasukuni', 900],
  ]) {
    for (const lamps of [true, false]) {
      C.put(di, s, -2.1, 14, road);
      C.nights.choose('dark');
      B.cut('all', true);
      B.lamps = lamps;
      step(0.6);
      await snap(`${road}-${lamps ? 'on' : 'off'}`);
    }
  }
}
if (bad) out.push(`FAILED ${bad}`);
return out.join('\n');
