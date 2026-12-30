// PORT=8230 node tools/page.mjs OUT page/replay.js PART=exact | cuts | restore | shots | touch [DI=0]
// exact: events driven, the place of every car as posed against the same moment played back, in cm.
// cuts: recordings made in district DI (0 1 2, 3 downtown, 4 pass) with traffic; films are cut again and again until 100
//   shots have been seen, each frame of them: no camera inside a car, no wall between it and the car it films.
// restore: everything as it was after leaving, at any moment, by key and by button.
// shots: pictures of it running (W and H from the environment, TOUCH=1 for a phone).
const { EVENTS } = await import('./js/career.js'),
  N = await import('./js/net.js'),
  { THREE } = await import('./js/kit.js'),
  { inside } = await import('./js/director.js'),
  dt = 1 / 60,
  R = C.replay,
  b = C.body,
  out = [];
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  out.push(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};
const arg = (v, d) => (/^[A-Z]+$/.test(v) ? d : v);
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
let results = null;
C.E.showResults = (ev, r) => (results = { ev, r });
C.save = () => {};
C.career.state.nights = { off: true };
C.roam();

/** A driver that only has to get about: along the road, in our lanes, slower for bends and what is ahead */
function drive(want = 30) {
  const h = D.held,
    path = C.path;
  let lane = S.di === 4 ? 2.2 * (Math.cos(b.psi) < 0 ? 1 : -1) : -3.75;
  for (const t of C.E.traffic) if (t.on && t.dir > 0 && t.s > b.s && t.s - b.s < 40 && Math.abs(t.lat - lane) < 2) lane = lane < -3.5 ? -2.1 : -5.4;
  const face = Math.cos(b.psi) < 0 ? -1 : 1,
    bend = Math.abs(path.curve(b.s + face * 45)),
    top = Math.min(want, bend ? Math.sqrt(7 / bend) : want),
    aim = face * (lane - b.lat) * 0.08 - Math.sin(b.psi) * 1.6 + face * path.curve(b.s + face * 14) * 9;
  h.left = aim < -0.06;
  h.right = aim > 0.06;
  h.gas = b.speed < top;
  h.brake = b.speed > top + 4;
}
const one = steer => {
  steer?.();
  S.t += dt;
  S.rain += ((S.wantRain ? 1 : 0) - S.rain) * 0.015;
  C.update(dt);
  D.pose(dt);
};
const all = () => [C.E.hero().group, ...C.E.traffic.map(t => (t.on ? t.o.group : null)), ...C.rivals.map(r => (r.o.group.visible ? r.o.group : null))];
/** Run event id to its results. note(k): every frame the tape keeps */
function run(id, { steer, sec = 200, note } = {}) {
  C.roam();
  results = null;
  C.start(id);
  const ev = C.ev;
  let kept = 0;
  for (let t = 0; t < sec && !results; t += dt) {
    if (C.mode === 'run' && t > sec - 40 && !results) C.end(true);
    one(steer);
    if (note && R.tape && R.tape.n && R.tape.time(R.tape.n - 1) !== kept) note((kept = R.tape.time(R.tape.n - 1)));
  }
  for (const k in D.held) D.held[k] = false;
  return ev;
}
const first = (type, f = () => true) => EVENTS.find(e => e.type === type && !e.late && f(e));
const PART = arg('PART', 'exact');

if (PART === 'exact') {
  const list = [first('race', e => !e.drag && !e.road), first('duel', e => !e.city), first('time', e => !e.road), EVENTS.find(e => e.drag), first('jump')].filter(Boolean);
  const city = first('race', e => e.city);
  if (city) list.push(city);
  list.push(EVENTS.find(e => e.open)); // your own way (js/openrace.js)
  list.push(EVENTS.find(e => e.id === 'down4')); // the parking garage
  list.push(EVENTS.find(e => e.hot)); // with the police in it (js/hotrace.js)
  const only = arg('ONLY', ''); // one event by its id, say a line of the last train
  if (only) list.splice(0, list.length, EVENTS.find(e => e.id === only));
  // the last train's seven cars are one mesh: where each one of them stands
  const train = () => {
    let out = null;
    if (C.train) C.E.scene.traverse(o => o.isInstancedMesh && o.count === 7 && o.parent.children.some(c => c.count === 84) && (out = [...Array(7).keys()].map(i => [...o.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15), o.parent.visible])));
    return out;
  };
  const police = () => (C.hot ? C.hot.units.map(({ h }) => ((h.on || S.show || C.mode === "replay") && h.o.group.visible ? [h.o.group.position.x, h.o.group.position.z, C.E.S.di] : null)) : null);
  for (const ev of list) {
    const seen = new Map(),
      law = new Map(),
      rail = new Map();
    run(ev.id, {
      steer: () => drive(ev.city || ev.open ? 16 : ev.type === 'train' ? 55 : 34),
      sec: 150,
      note: t => (seen.set(t, all().map(g => g && [g.position.x, g.position.y, g.position.z, C.E.S.di])), rail.set(t, train()), law.set(t, police())),
    });
    ok(R.ready, `${ev.id} (${ev.type}): there is a film, ${(R.tape.n / 10).toFixed(0)} s, ${(R.tape.data.byteLength / 1e6).toFixed(2)} MB + ${(R.tape.kinds.byteLength / 1e6).toFixed(2)}`);
    R.start(() => {});
    let worst = 0,
      n = 0;
    for (const [t, was] of seen) {
      if (t < R.tape.time(0)) continue;
      R.t = t;
      R.show(0);
      D.pose(0);
      const now = all();
      was.forEach((w, i) => {
        if (!w) return;
        const g = i ? (i <= C.E.traffic.length ? C.E.traffic[i - 1].o.group : C.rivals[i - 1 - C.E.traffic.length].o.group) : C.E.hero().group;
        worst = Math.max(worst, w[3] === S.di ? Math.hypot(g.position.x - w[0], g.position.y - w[1], g.position.z - w[2]) : 99);
        n++;
      });
    }
    if (C.train) {
      let off = 0,
        cars = 0;
      for (const [t, was] of rail) {
        if (t < R.tape.time(0) || !was) continue;
        R.t = t;
        R.show(0);
        train()?.forEach((now, i) => {
          off = Math.max(off, Math.hypot(now[0] - was[i][0], now[1] - was[i][1], now[2] - was[i][2]));
          cars++;
        });
      }
      ok(cars > 100 && off < 0.6, `  the train placed within ${(off * 100).toFixed(1)} cm over ${cars} cars and moments`);
    }
    if (C.hot) {
      let off = 0,
        cars = 0;
      for (const [t, was] of law) {
        if (t < R.tape.time(0) || !was) continue;
        R.t = t;
        R.show(0);
        police().forEach((now, i) => {
          if (!was[i] || was[i][2] !== S.di) return;
          off = Math.max(off, now ? Math.hypot(now[0] - was[i][0], now[1] - was[i][1]) : 99);
          cars++;
        });
      }
      ok(cars > 50 && off < 0.6, `  the police placed within ${(off * 100).toFixed(1)} cm over ${cars} cars and moments`);
    }
    const film = R.length,
      tags = R.shots.map(s => s.tag),
      m = R.marks;
    ok(worst < 0.05, `  placed within ${(worst * 100).toFixed(2)} cm over ${n} cars and moments`);
    const shown = x => x === null || R.shots.some(s => x >= s.t0 - 0.05 && x <= s.t1 + 0.05);
    ok(film >= 29 && film <= 61, `  film ${film.toFixed(1)} s in ${R.shots.length} shots: ${[...new Set(tags)].join(' ')}; angles ${[...new Set(R.shots.map(s => s.id))].join(' ')}`);
    ok(shown(m.finish) && shown(m.slide) && shown(m.pass) && (!m.air || (shown(m.air[0]) && shown(m.air[1]))), `  finish, slide ${m.slide !== null}, pass ${m.pass !== null}, jump ${!!m.air} are in it`);
    R.leave();
  }
}

if (PART === 'restore') {
  const snap = () =>
    JSON.stringify({
      career: C.career.state,
      mode: C.mode,
      ev: C.ev?.id,
      time: C.time,
      score: C.score,
      gone: C.gone,
      body: [b.s, b.lat, b.psi, b.u, b.w, b.nitro],
      S: Object.entries(S).filter(([, x]) => x === null || typeof x !== 'object'),
      road: C.road,
      traffic: C.E.traffic.map(t => [t.on, t.s, t.lat, t.v, t.o.group.visible, t.o.group.position.toArray(), t.o.group.quaternion.toArray()]),
      rivals: C.rivals.map(r => [r.g, r.lat, r.v, r.o.group.visible, r.o.group.position.toArray()]),
      me: [C.E.hero().group.position.toArray(), C.E.hero().group.quaternion.toArray()],
      rig: [D.rig.i, D.rig.drag, D.rig.back],
    });
  for (const ev of [first('race', e => !e.drag && !e.road), first('jump'), EVENTS.find(e => e.drag)]) {
    run(ev.id, { steer: () => drive(34), sec: 150 });
    const was = snap();
    let again = 0,
      wrong = [];
    for (const when of [1, 90, 600, 100000]) {
      R.start(() => again++);
      for (let i = 0; i < when && !R.ended; i++) {
        one();
        if (i === 30) R.press('camera');
        if (i === 60) R.press('slow');
        if (i === 70) (R.press('pause'), one(), R.press('pause'));
        if (i === 75) (R.press('photo'), D.frame(0.016), R.press('photo'), R.press('pause'));
      }
      if (when === 100000) ok(R.ended, `${ev.id}: the film comes to its end`);
      R.leave();
      const now = snap();
      if (now !== was) {
        let i = 0;
        while (now[i] === was[i]) i++;
        wrong.push(`${when}: ${was.slice(i - 80, i + 60)} -> ${now.slice(i - 80, i + 60)}`);
      }
    }
    ok(!wrong.length && again === 4, `${ev.id}: money, save, cars, district, camera as before after leaving ${wrong[0] || ''}`);
    // the keys
    R.start(() => again++);
    for (const key of [' ', 'c', 's', ' ', 'ArrowRight', 'j', 'o']) document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    ok(R.on && !R.paused && R.slow && R.mine === 0 && !document.body.classList.contains('panel'), `${ev.id}: keys work, the game's own are asleep`);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    ok(!R.on && snap() === was && !document.getElementById('replay'), `${ev.id}: Escape leaves`);
    C.roam();
    C.update(dt);
    ok(!R.tape && !R.ready, `${ev.id}: the tape is thrown away on the road`);
  }
  // nothing is recorded where there is no film
  C.roam();
  for (let i = 0; i < 120; i++) one(() => drive(20));
  C.start(first('drift').id);
  for (let i = 0; i < 400; i++) one(() => drive(20));
  ok(!R.tape, 'free roam and drift events record nothing');
  // a rewound race: what was taken back is not in the film
  C.roam();
  C.start(first('race', e => !e.drag && !e.road).id);
  for (let i = 0; i < 900; i++) one(() => drive(30));
  const before = R.tape.n;
  D.held.rew = true;
  for (let i = 0; i < 180; i++) one();
  D.held.rew = false;
  one();
  for (let i = 0; i < 60; i++) one(() => drive(30));
  const t = R.tape,
    v = R.spare;
  let back = 0,
    prev = 0;
  for (let k = 0; k < t.n; k++) {
    R.at(t.time(k), v);
    if (v.ct < prev - 1e-3) back++;
    prev = v.ct;
  }
  ok(C.rewind.spoiled && t.n < before && !back, `after a rewind the film's clock never goes back (${before} -> ${t.n} frames)`);
}

if (PART === 'cuts') {
  const di = +arg('DI', 0),
    ray = new THREE.Raycaster(),
    from = new THREE.Vector3(),
    to = new THREE.Vector3(),
    hits = [];
  // only what is a wall: the world's own solid meshes, not sky, glows, road paint or anything see-through
  const kept = {},
    walls = () => (kept[S.di] ||= solid());
  const solid = () => {
    const w = C.E.worlds()[S.di],
      list = [];
    w.group.traverse(o => {
      let seen = true;
      for (let a = o; a && a !== w.group; a = a.parent) seen &&= a.visible; // not the hidden centre barrier
      if (seen && o.isMesh && !o.isInstancedMesh && o.material && !o.material.transparent && o.material.depthWrite !== false) list.push(o);
    });
    return list;
  };
  const events = EVENTS.filter(e => e.di === di && !e.late && (e.drag || ['race', 'duel', 'time', 'jump'].includes(e.type)));
  ok(events.length > 0, `district ${di}: ${events.length} events start there`);
  let shots = 0,
    frames = 0,
    inCar = 0,
    walled = 0,
    fallback = 0;
  const where = [];
  for (let n = 0; shots < 100 && n < 14 && events.length; n++) {
    const ev = events[n % events.length];
    run(ev.id, { steer: () => drive(ev.city ? 15 : di === 4 ? 20 : 28 + (n % 4) * 5), sec: 100 });
    if (!R.ready) continue;
    R.start(() => {});
    // every stretch of the recording in shots, turn about, not only the film's choice
    const t0 = R.tape.time(0),
      t1 = R.tape.time(R.tape.n - 1),
      tags = ['road', 'slide', 'pass', 'finish', 'start', 'jump'],
      extra = [];
    for (let a = t0, i = n; a < t1 - 1; a += 4, i++) extra.push({ t0: a, t1: Math.min(t1, a + 4), rate: 1, tag: tags[i % tags.length] });
    const list = [...R.shots, ...R.cast(extra)];
    for (const shot of list) {
      if (shots >= 100) break;
      shots++;
      if (shot.id === 'high') fallback++;
      R.shots = [shot];
      R.seek(0);
      for (let t = shot.t0; t <= shot.t1; t += 0.1) {
        R.t = t;
        R.show(0.1);
        D.pose(0.016);
        D.rig.snap = true;
        D.rig.update({ path: C.path, road: S.road, s: S.s, lat: S.lat, v: S.v, dt: 0.016, t: S.t, hero: C.E.hero(), wide: R.view.wide, fast: true, film: R.film, yaw: S.yaw + S.beta * 0.6 });
        D.rig.cam.updateMatrixWorld();
        frames++;
        const p = D.rig.cam.position,
          me = C.E.hero().group,
          q = me.quaternion,
          box = { x: me.position.x, y: me.position.y, z: me.position.z, qx: q.x, qy: q.y, qz: q.z, qw: q.w, len: b.length, wid: b.width };
        const boxes = [
          ...C.E.traffic.filter(t => t.o.group.visible).map(t => [t.o.group, t.len, t.wid || 1.8]),
          ...C.rivals.filter(r => r.o.group.visible).map(r => [r.o.group, r.len, r.wid]),
        ];
        const hit = boxes.some(([g, len, wid]) =>
          inside(p, { x: g.position.x, y: g.position.y, z: g.position.z, qx: g.quaternion.x, qy: g.quaternion.y, qz: g.quaternion.z, qw: g.quaternion.w, len, wid }, 0),
        );
        const own = shot.rig == null && inside(p, box, 0);
        if (hit || own) (inCar++, where.length < 6 && where.push(`car: ${ev.id} ${shot.id} ${shot.tag}`));
        if (shot.rig != null || frames % 4) continue;
        from.set(box.x, box.y + 1.1, box.z);
        to.copy(p);
        const far = from.distanceTo(to);
        ray.set(from, to.sub(from).normalize());
        ray.far = far + 0.25;
        ray.near = 0.3;
        hits.length = 0;
        ray.intersectObjects(walls(), false, hits);
        if (hits.length) (walled++, where.length < 12 && where.push(`wall: ${ev.id} ${shot.id} s ${S.s.toFixed(0)} lat ${S.lat.toFixed(1)} at ${hits[0].distance.toFixed(1)} of ${far.toFixed(1)} h ${(hits[0].point.y - box.y).toFixed(1)}`));
      }
    }
    R.leave();
  }
  ok(shots >= 100, `district ${di}: ${shots} cuts, ${frames} frames, ${fallback} fell back to the high camera`);
  ok(!inCar, `  frames with a camera in a car: ${inCar}`);
  ok(!walled, `  frames with a wall between camera and car: ${walled}`);
  out.push(...where);
}

if (PART === 'shots') {
  window.keepui = true;
  const ev = EVENTS.find(e => e.id === arg('ONLY', first('race', e => !e.drag && !e.road).id));
  run(ev.id, { steer: () => drive(ev.type === 'train' ? 55 : 32), sec: 120 });
  D.menu().results(results.ev, results.r);
  D.frame(0.016, true);
  await photo('results');
  document.querySelector('[data-k="watch"]').click();
  ok(R.on && !D.menu().isOpen, 'Watch it starts the film');
  let k = 0;
  const show = async name => {
    D.frame(0.016, true);
    D.frame(0.016, true);
    await photo(name);
  };
  const seen = new Set();
  for (let i = 0; i < R.shots.length && k < 9; i++) {
    const key = R.shots[i].id + R.shots[i].tag;
    if (seen.has(R.shots[i].id)) continue;
    seen.add(R.shots[i].id);
    R.seek(i);
    for (let f = 0; f < 50; f++) {
      R.t += 1 / 60;
      R.show(1 / 60);
      R.fx(1 / 60);
      D.frame(1 / 60);
    }
    out.push(`${k}: ${key}`);
    await show('shot' + k++);
  }
  R.press('photo');
  await show('photomode');
  R.press('photo');
  R.press('leave');
  D.frame(0.016, true);
  await photo('back');
  ok(D.menu().screen === 'results' && document.activeElement?.dataset.k === 'watch', 'back on the results, Watch it in focus');
}
out.push(bad ? `${bad} FAILED` : 'all passed');
return out.join('\n');
