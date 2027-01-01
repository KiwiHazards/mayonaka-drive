// PORT=8260 node tools/page.mjs tools/out/td page/takedown.js PART=races COUNT=50 WHO=push | duels | rules
// Takedowns in the game (js/takedown.js). races: COUNT races by the automatic driver, WHO=push steers into a rival
// whenever one is alongside, WHO=clean never means to: how often, how long a rival is out, the slow shots, and every knock
// the player takes while a shot runs or in the two seconds after. duels: 200 forced pushes in duels, against walls: they damage,
// but nobody spins; the same push in a race does. rules: who can, money, the shot and its setting, rewind, the police in Shake them.
const { profile } = await import('./js/drive.js'),
  { EVENTS, ALL3 } = await import('./js/career.js'),
  { BOSSES, OUT } = await import('./js/takedown.js'),
  N = await import('./js/net.js');
window.D_ = D;
eval(RACER);
if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
const c = C.career,
  b = C.body,
  T = C.takedown,
  out = [],
  dt = 1 / 60,
  pops = [];
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  out.push(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};
c.state.cash = 1e9;
c.state.fans = 1e6;
c.pickStarter('tsubame');
for (const id of ['royale', 'kagero', 'suisei', 'raiden']) c.addCar(id);
C.enterMode();
S.run = true;
C.E.pop = t => pops.push(t);
C.E.busy = () => false;
C.save = () => {};
c.finish = () => ({ medal: null, cash: 0, fans: 0, unlocked: [] });
C.E.showResults = () => {};
C.police.on = false;
c.state.nights = { off: true };
T.calm = false;
T.shots = true;
C.battle.update = (f => d => C.battle.on && f(d))(C.battle.update.bind(C.battle)); // no rivals strolling in
for (const e of EVENTS) if (e.boss) c.state.done[e.id] = { medal: 'gold', best: 0 };
const CAR = { 1: 'tsubame', 2: 'royale', 3: 'kagero', 4: 'suisei', 5: 'raiden' };
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
const begin = (id, car) => {
  C.roam();
  delete C.read;
  const ev = EVENTS.find(e => e.id === id);
  c.state.current = car || CAR[ev.chapter];
  if (ev.least) for (const p of Object.keys(ALL3)) c.state.cars[c.state.current].parts[p] = 4;
  C.start(id);
  C._rc = null;
  for (let i = 0; i < 900 && (C.mode !== 'run' || C.time < 1); i++) C.update(dt); // the rivals have reacted
  return ev;
};
/** the player put beside rival r, moving into him; side: the wall he is next to */
const shove = (r, side = 1, v = 30, clearRoad = true) => {
  if (clearRoad) for (const t of C.E.traffic) if (t.on) C.drop(t);
  const gap = (r.wid + b.width) / 2 + 0.08;
  if (C.cr) {
    const u = Math.floor(r.city.u),
      lim = C.cr.lim[u],
      edge = side > 0 ? lim[1] - 0.5 : lim[0] + 0.5;
    r.city.e = r.city.to = edge;
    r.city.ve = 0;
    r.v = v;
    C.cr.put(r);
    const p = C.cr.T.line[u],
      e = edge - side * gap,
      x = p.x + Math.cos(r.city.h) * e,
      z = p.z + Math.sin(r.city.h) * e,
      R = N.ROAD[r.road],
      a = R.path.at(r.s).a,
      s = R.axis ? r.s + (x - r.city.x) * Math.sin(a) - (z - r.city.z) * Math.cos(a) : r.s + (x - r.city.x) * Math.sin(a) - (z - r.city.z) * Math.cos(a),
      lat = r.lat + (x - r.city.x) * Math.cos(a) + (z - r.city.z) * Math.sin(a);
    if (C.road !== r.road) C.E.setRoad(r.road);
    b.place(s, lat, v, r.city.h - a + side * 0.13);
    C.cr.u = u;
    C.cr.e = e;
  } else if (C.E.S.di === 4) {
    r.lat = side * 2;
    b.place(r.s, r.lat - side * gap, v, ((C.ev.dir || 1) < 0 ? Math.PI : 0) + side * 0.13 * (C.ev.dir || 1));
  } else {
    const s = 900 + (seed % 500);
    r.g = C.G(S.di, s);
    r.lat = r.to = side * 5.6;
    r.vl = 0;
    r.v = v;
    b.place(s, r.lat - side * gap, v, side * 0.13);
  }
  C.sync(0);
};
const lean = (side, sec, f) => {
  C.read = () => Object.assign(C.inp, { steer: side * 0.8, gas: 1, brake: 0, hand: 0, nos: 0, up: 0, down: 0 });
  step(sec, {}, f);
  delete C.read;
};

if ('PART' === 'races') {
  const list = EVENTS.filter(e => e.type === 'race' && !e.drag && !e.late),
    push = 'WHO' === 'push';
  let races = 0,
    total = 0,
    withOne = 0,
    threes = 0,
    shots = 0,
    shotTime = 0,
    near = 0,
    calm = 0,
    calmTime = 0,
    wins = 0,
    stale = 0,
    longest = 0,
    worstShot = 0;
  const lost = [],
    slow = [],
    notes = [];
  for (let n = 0; n < COUNT; n++) {
    seed = 41 + n * 131;
    const ev = list[n % list.length];
    begin(ev.id);
    const down = new Map();
    let t = 0,
      after = 0,
      was = 0,
      shotLen = 0,
      last = -99,
      lean_ = 0,
      side = 0;
    while (C.mode === 'run' && t < 300) {
      step(dt, {}, () => {
        if (C.cr) window.citypilot(C, { profile, k: 0.97 });
        else racer(C, S, { prof, k: 0.95, wait: 0.2 });
        const read = C.read;
        if (push && read) {
          const r = C.rivals.find(x => {
            const p = T.place(x);
            return Math.abs(p.s - b.s) < 4 && Math.abs(p.lat - b.lat) < 4.2 && T.counts(x) && !(x.down > -2);
          });
          if (r && lean_ <= -2.5 && b.speed > 14) {
            lean_ = 0.8;
            side = Math.sign(T.place(r).lat - b.lat) * (Math.cos(b.psi) < 0 ? -1 : 1);
          }
          lean_ -= dt;
          if (lean_ > 0 && !T.film) C.read = () => Object.assign(read(), { steer: side * 0.85 });
        }
      });
      t += dt;
      // a knock while the car is not yours, or just after
      const hitNow = b.hit ? b.hit.v : C.hitCar;
      if (T.t > 0) {
        if (!was) {
          shots++;
          if (t - last < 14.9) stale++;
          last = t;
          shotLen = 0;
        }
        shotLen += dt;
        after = 2;
      } else if (was) worstShot = Math.max(worstShot, shotLen);
      was = T.t > 0;
      shotTime += T.t > 0 ? dt : 0;
      const crashed = after > 0 && (b.hit?.v > 2.6 || C.crashedNow > 2.6);
      if (crashed) {
        near++;
        notes.push(`${ev.id} #${n}: knock ${(b.hit?.v || C.crashedNow).toFixed(1)} m/s, ${(2 - after).toFixed(2)} s after the shot (shot running: ${T.t > 0})`);
        after = 0;
      }
      C.crashedNow = 0;
      if (after > 0 && !(T.t > 0)) after -= dt;
      if (!C._cr) {
        const real = C.crash;
        C._cr = true;
        C.crash = (v, ...a) => ((C.crashedNow = Math.max(C.crashedNow || 0, v)), real.call(C, v, ...a));
      }
      for (const r of C.rivals) {
        let d = down.get(r);
        if (r.down > 0 && !d?.open) down.set(r, (d = { open: true, at: t, v: Math.max(10, d?.last || r.v), gone: r.gone, t: 0 }));
        if (d?.open) {
          d.t = t - d.at;
          // out until he is back to four fifths of the speed he had
          if (r.down <= 0 && (r.v > 0.8 * d.v || d.t > 12)) {
            d.open = false;
            lost.push(d.t);
            slow.push((d.v * d.t - (r.gone - d.gone)) / d.v);
          }
        } else down.set(r, { ...d, last: r.v });
      }
    }
    races++;
    total += T.n;
    if (T.n) withOne++;
    if (T.n >= 3) threes++;
    if (C.place === 1) wins++;
  }
  const mid = a => (a.sort((x, y) => x - y), a.length ? `${a[0].toFixed(1)} / ${a[a.length >> 1].toFixed(1)} / ${a.at(-1).toFixed(1)}` : '-');
  out.push(
    `${races} races, driver ${'WHO'}: ${total} takedowns (${(total / races).toFixed(2)} a race), ${withOne} races with one or more, ${threes} with three; won ${wins}`,
    `rival out: ${OUT} s by the rule; until back to 4/5 of his speed (least/middle/most) ${mid(lost)} s; road time lost ${mid(slow)} s`,
    `slow shots ${shots} (${total ? Math.round((shots / total) * 100) : 0}% of takedowns), ${shots ? (shotTime / shots * 3).toFixed(2) : 0} s each by the clock at a third speed, longest ${(worstShot * 3).toFixed(2)} s, closer than 15 s apart ${stale}`,
    `knocks over 2.6 m/s during a shot or within 2 s after: ${near}`,
    ...notes.slice(0, 12),
  );
} else if ('PART' === 'duels') {
  const duels = EVENTS.filter(e => e.type === 'duel' && !e.drag && !e.late);
  let forced = 0,
    touched = 0,
    taken = 0;
  for (let n = 0; forced < 200; n++) {
    const ev = duels[n % duels.length];
    seed = 7 + n * 37;
    begin(ev.id);
    for (let k = 0; k < 8 && forced < 200 && C.mode === 'run'; k++) {
      const r = C.rivals[0];
      shove(r, k % 2 ? -1 : 1, 24);
      let hit = false;
      lean(k % 2 ? -1 : 1, 1.2, () => {
        if (C.hitCar > 0.8) hit = true;
        C.hitCar = 0;
        if (r.down > 0 || T.n) taken++;
        // and a car in the way of him
        if (hit) T.struck(r, 12, 20);
        C.gone = Math.min(C.gone, C.dist - 200);
        r.gone = Math.min(r.gone, C.dist - 200);
        if (r.harm.engine > 0.5) for (const k in r.harm) if (typeof r.harm[k] === 'number' && r.harm[k] > 0.5 && r.harm[k] <= 1 && !/pull|hold|pace|stop|sharp|slow/.test(k)) r.harm[k] = 0.3; // never wrecked here
      });
      forced++;
      if (hit) touched++;
    }
  }
  ok(!taken && touched > 150, `duels: ${forced} forced pushes into walls and cars, ${touched} touched him, ${taken} takedowns`);
  // the same push counts in a race, so the pushes are real ones
  for (const id of ['hello', 'race2', 'race3', 'race4', 'street1', 'street3', 'dark3']) {
    let got = 0,
      tries = 0,
      boss = 0;
    for (let k = 0; k < 6; k++) {
      seed = 99 + k;
      begin(id);
      const r = C.rivals.find(x => !BOSSES.has(x.r.id));
      if (!r) continue;
      shove(r, k % 2 ? -1 : 1, 24);
      tries++;
      lean(k % 2 ? -1 : 1, 1.6);
      if (r.down !== undefined) got++;
      for (const x of C.rivals.filter(x => BOSSES.has(x.r.id))) {
        x.push = 2;
        T.struck(x, 20, 20);
        if (x.down !== undefined) boss++;
      }
    }
    ok(got >= tries - 1 && !boss, `${id}: ${got} of ${tries} shoves into the wall took him down, bosses down ${boss}`);
  }
  out.push(bad ? 'FAILED ' + bad : 'all right');
} else if ('PART' === 'shots') {
  // pictures of real shoves: into the wall on each district and downtown, and into a car
  window.keepui = true;
  C.E.pop = (t, k) => D.menu().pop(t, k);
  document.body.classList.add('driving', 'camp');
  const frame = async name => {
    D.menu().hud(C.hud());
    D.frame(0.016, true);
    await photo(name);
  };
  for (const [id, side, at] of [['hello', -1, 900], ['race2', 1, 1100], ['race3', -1, 900], ['street1', 1, 0], ['car', -1, 900]]) {
    seed = 99;
    begin(id === 'car' ? 'race4' : id);
    step(2, { gas: true }, () => racer(C, S, { prof, k: 0.6 }));
    delete C.read;
    const r = C.rivals.find(x => !BOSSES.has(x.r.id));
    for (const t of C.E.traffic) if (t.on) C.drop(t);
    C.ev = { ...C.ev, traffic: 0 };
    if (at) seed = at - 900;
    shove(r, side, 28);
    C.rivals.forEach((x, k) => x !== r && !C.cr && ((x.g = C.G(S.di, b.s + 70 + 14 * k)), (x.lat = x.to = 2.4)));
    T.cool = 0;
    if (id === 'car') {
      // a slower car ahead of him in the lane he is shoved into
      r.lat = r.to = -2.1;
      b.place(b.s, r.lat + 1.85, 28, -0.13);
      const t = C.E.traffic[0];
      Object.assign(t, { on: true, s: b.s + 14, lat: -5.0, lane: -5.0, v: 16, own: 16, dir: 1, len: 4.77, wid: 1.7, body: 4.77, off: 0, vl: 0, yaw: 0, stun: 0, spin: 0, mass: 1350, side: 0, parked: false, mad: 0 });
      t.o.group.visible = true;
    }
    let n = 0,
      i = 0;
    const read = () => Object.assign(C.inp, { steer: i < 30 ? side * 0.9 : 0, gas: 1, brake: 0, hand: 0, nos: 0, up: 0, down: 0 });
    for (; i < 240 && n < 3; i++) {
      C.read = read;
      step(dt, {});
      if (T.n && !n) {
        await frame(`${id}-0`);
        n = 1;
      }
      if (T.t > 0 && T.t < 0.25 && n === 1) {
        await frame(`${id}-1`);
        n = 2;
      }
      if (T.t > 0 && T.t < 0.02 && n === 2) {
        await frame(`${id}-2`);
        n = 3;
      }
    }
    const shot = T.cool > 0;
    for (let k = 0; k < 40; k++) step(dt, {});
    await frame(`${id}-after`);
    out.push(`${id}: ${T.n} takedown, shot ${shot ? 'run' : 'left out'}, pictures ${n}`);
  }
} else if ('PART' === 'rules') {
  const force = (x = C.rivals.find(x => T.counts(x))) => ((x.push = 2), (x.shove = 2), T.struck(x, 20, 20), x);
  seed = 3;
  c.state.cars.tsubame.parts = { nitro: 2 };
  begin('race2');
  step(4, {}, () => racer(C, S, { prof, k: 0.9 }));
  b.nitro = 0;
  const fans = c.state.fans;
  let r = force();
  ok(r.down === OUT && c.state.fans === fans + 40 && b.nitro > 0.5 && T.n === 1, `a takedown: out ${r.down} s, +${c.state.fans - fans} fans, nitro ${b.nitro.toFixed(1)} s (tank ${b.spec.nitro})`);
  r.push = 2;
  T.struck(r, 20);
  ok(T.n === 1, 'not again while he is out');
  const others = C.rivals.filter(x => x !== r && T.counts(x));
  force(others[0]);
  const f2 = c.state.fans;
  force(others[1]);
  ok(c.state.fans === f2 + 40 + 150 && pops.some(p => p.startsWith('Three takedowns')), `the third pays ${c.state.fans - f2}`);
  C.roam();
  ok(!T.film && C.pace === 1, 'quitting gives the clock back');
  // not in free roam, not a rival out for a drive, in a battle only the one raced
  C.put(1, 800, -5.4, 20);
  const a = C.battle.add('riku', 1, 815, -2.1);
  force.call(null, a);
  ok(a.down === undefined, 'free roam: a rival out for a drive stays up');
  C.battle.challenge('riku');
  for (let i = 0; i < 1500 && C.battle.now?.phase === 'line'; i++) step(dt, {}, () => racer(C, S, { prof, k: 0.45 }));
  r = C.battle.now.r;
  force(r);
  ok(r.down > 0 && C.battle.now && C.rivals.indexOf(r) >= 0, 'a highway battle: the rival can be taken down');
  step(5, {}, () => racer(C, S, { prof, k: 0.9 }));
  ok(!C.battle.on || (r.v > 5 && r.down <= 0), `and drives on again at ${(r.v * 3.6).toFixed(0)} km/h`);
  C.roam();
  // slips and rematches: races of their own that never count
  begin('race2');
  for (const flag of ['slip', 'mail', 'lead']) {
    C.ev = { ...C.ev, [flag]: true };
    r = C.rivals[0];
    ok(!T.counts(r), `${flag} event: nobody can be taken down`);
    C.ev = { ...C.ev, [flag]: undefined };
  }
  // a wary rival keeps away
  ok(T.shy({}, 0, 0, 0) === 0 && T.shy({ wary: 1 }, 1, 5, 0) > 0 && T.shy({ wary: 1 }, 5, 5, 0) === 0, 'only a rival once taken down keeps away');
  // the shot
  const shot = (setup, want, what) => {
    seed = 3;
    begin('race2');
    for (const t of C.E.traffic) if (t.on) C.drop(t);
    C.ev = { ...C.ev, traffic: 0 };
    r = C.rivals.find(x => T.counts(x));
    b.place(900, -5.4, 30);
    C.sync(0);
    r.g = C.G(S.di, 892);
    r.lat = r.to = -0.5;
    r.v = 30;
    r.hold = -0.5;
    C.rivals.forEach(x => x !== r && ((x.g = C.G(S.di, 700 - 20 * C.rivals.indexOf(x))), (x.v = 10)));
    T.cool = 0;
    T.shots = true;
    T.calm = false;
    setup?.();
    force(r);
    let ran = false,
      most = 0,
      lat0 = b.lat;
    for (let i = 0; i < 150; i++) {
      C.update(dt);
      if (T.t > 0) ((ran = true), (most += dt));
    }
    ok(ran === want && (!ran || (most <= 0.42 && C.pace === 1 && !T.film)), `${what}: shot ${ran ? (most * 3).toFixed(2) + ' s' : 'left out'}`);
  };
  shot(null, true, 'clear road');
  shot(() => (T.shots = false), false, 'switched off in Settings');
  shot(() => (T.calm = true), false, 'reduced motion');
  shot(() => (T.cool = 9), false, 'one 6 s ago');
  shot(
    () => {
      const t = C.E.traffic[0];
      Object.assign(t, { on: true, s: 925, lat: b.lat, lane: b.lat, v: 0, own: 0, dir: 1, len: 4.6, wid: 1.7, body: 4.6, off: 0, vl: 0, yaw: 0, stun: 9, spin: 0, mass: 1300, side: 0, parked: false });
    },
    false,
    'a stopped car 25 m ahead',
  );
  // the brake takes the car back at once
  shot.hold = true;
  begin('race2');
  for (const t of C.E.traffic) if (t.on) C.drop(t);
  r = C.rivals.find(x => T.counts(x));
  b.place(900, -5.4, 30);
  C.sync(0);
  r.g = C.G(S.di, 880);
  r.lat = -0.5;
  T.cool = 0;
  force(r);
  C.update(dt);
  const was = T.t > 0;
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0, up: 0, down: 0 });
  C.update(dt);
  delete C.read;
  ok(was && !(T.t > 0) && C.pace === 1, 'the brake ends the shot at once');
  // rewind takes all of it back
  seed = 3;
  begin('race2');
  step(5, {}, () => racer(C, S, { prof, k: 0.9 }));
  delete C.read;
  C.rewind.reset();
  step(2, { gas: true });
  const before = c.state.fans,
    nos = b.nitro;
  r = C.rivals.find(x => T.counts(x));
  force(r);
  step(1.5, { gas: true });
  const paid = c.state.fans - before;
  D.held.rew = true;
  for (let i = 0; i < 100; i++) C.update(dt);
  D.held.rew = false;
  C.update(dt);
  ok(paid > 0 && c.state.fans === before && !(r.down > 0) && !r.wary && T.n === 0 && !(T.cool > 0) && C.pace === 1, `rewound: ${paid} fans taken back, rival up, count ${T.n}`);
  force(r);
  ok(c.state.fans === before + paid, 'and paid once when done again');
  // the police, only in Shake them
  C.police.on = true;
  begin('shake1');
  step(1, { gas: true });
  let h = C.hostiles.find(x => x.on);
  const f3 = c.state.fans;
  T.shoved(h, 6);
  ok(!(h.tdT > 0), 'a police car only brushed, the wheel not held into it, does not count');
  C.inp.steer = (T.place(h).lat - b.lat) * Math.cos(b.psi) < 0 ? -1 : 1;
  T.shoved(h, 6);
  h.knock(5, 'wall');
  ok(h.spun >= OUT && c.state.fans > f3 && pops.some(p => p.startsWith('Police car spun out')), `Shake them: a police car shoved into a wall spins ${h.spun.toFixed(1)} s`);
  C.roam();
  C.put(3, 300, -5.4, 20, 'chuo');
  C.police.on = true;
  (await import('./js/pursuit.js')).aimAt(C, C.police.T);
  C.police.reinforce(0);
  C.police.start(1);
  step(2, { gas: true });
  h = C.hostiles.find(x => x.on);
  if (h) {
    const f4 = c.state.fans;
    T.shoved(h, 6);
    h.knock(8, 'wall');
    ok(c.state.fans === f4, 'a chase in free roam: a car merely brushed is not taken down');
  }
  out.push(bad ? 'FAILED ' + bad : 'all right');
}
return out.join('\n');
