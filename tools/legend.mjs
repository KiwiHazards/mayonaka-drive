// Follow the sound, in Node: loudness and side from 200 places, a driver who only goes where it gets louder (by ear and by
// the glow of Show sounds), the timetable, a night from start to home, pacing and the save. Exits with 1.
//   node tools/legend.mjs [RUNS=30] [SEED=1]
const L = await import('../js/legend.js'),
  H = await import('../js/hearing.js'),
  N = await import('../js/net.js');
const RUNS = +(process.argv[2] || 30),
  SEED = +(process.argv[3] || 1);
let bad = 0;
const ok = (c, what) => {
  if (!c) (bad++, console.log('FAIL', what));
};
let seed = SEED * 7919 + 13;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { XS, ZS, AVES, STRS } = H,
  R = N.ROAD,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** A random place in the open on a street downtown: {road, s, x, z, h} */
function place() {
  const axis = rand() < 0.5 ? 0 : 1,
    k = (rand() * 4) | 0,
    road = (axis ? STRS : AVES)[k],
    P = R[road],
    lo = P.cross[0].s,
    hi = P.cross[3].s,
    s = lo + rand() * (hi - lo),
    p = P.path.at(s),
    dir = rand() < 0.5 ? 1 : -1;
  return { road, s, dir, x: p.x, z: p.z, h: p.a + (dir < 0 ? Math.PI : 0) };
}

// ---------------------------------------------------------------- 1. loudness and side from 200 places
{
  let sideBad = 0,
    sideN = 0,
    roadBad = 0,
    worst = 0,
    quieter = 0,
    steps = 0,
    blocked = 0,
    open = 0;
  const bands = [[0, 60], [60, 150], [150, 300], [300, 600], [600, 2000]].map(b => ({ b, sum: 0, n: 0 }));
  for (let n = 0; n < 200; n++) {
    // any heading: a car may be slewed across the street
    const me = { ...place(), h: rand() * 2 * Math.PI },
      it = place(),
      h = H.hear(me, it);
    // the road distance against the game's own router (its length counts no price for turning)
    const way = N.route({ road: me.road, s: me.s }, { road: it.road, s: it.s }, null);
    if (way && !way.turns.some(t => t.kind === 'branch' || t.kind === 'exit') && way.legs.every(l => R[l.road].di === 3)) {
      const e = h.road - way.len;
      if (e > 25) roadBad++; // ours is never longer than the router's (which also keeps away from turns)
      worst = Math.max(worst, e);
    }
    // the side, worked out again from where the sound comes from: the cross product of the heading and that direction
    const fx = Math.sin(me.h),
      fz = -Math.cos(me.h),
      dx = h.from.x - me.x,
      dz = h.from.z - me.z,
      cross = (fx * dz - fz * dx) / Math.hypot(dx, dz);
    if (Math.abs(cross) > 0.05) {
      sideN++;
      if (Math.sign(cross) !== Math.sign(h.pan)) sideBad++;
    }
    // where the sound comes from is the car itself, or the first corner on the way to it
    if (h.round) {
      const via = H.along(H.snap(me.x, me.z, me.road), me, H.snap(it.x, it.z), it).via;
      ok(via.some(p => Math.hypot(p.x - h.from.x, p.z - h.from.z) < 0.1), 'comes from a corner of the way');
    } else ok(h.from.x === it.x && h.from.z === it.z, 'comes from the car');
    (h.walls > 0.5 ? (blocked++, 0) : open++);
    const band = bands.find(x => h.road >= x.b[0] && h.road < x.b[1]);
    ((band.sum += h.level), band.n++);
    // driving the shortest way towards it, it never gets much quieter
    const pts = [me, ...H.along(H.snap(me.x, me.z, me.road), me, H.snap(it.x, it.z), it).via];
    let prev = h.level;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i],
        b = pts[i + 1],
        d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let u = 5; u <= d; u += 5) {
        const p = { x: a.x + ((b.x - a.x) * u) / d, z: a.z + ((b.z - a.z) * u) / d, h: me.h },
          now = H.hear(p, it).level;
        steps++;
        if (now < prev - 0.02) quieter++;
        prev = now;
      }
    }
    ok(prev > 0.95, 'loudest at the end of the way: ' + prev.toFixed(2));
  }
  console.log(`200 places: side right ${sideN - sideBad}/${sideN} (dead ahead or behind left out), road distance worst +${worst.toFixed(1)} m over the router`);
  console.log(`  ${open} mostly open, ${blocked} behind buildings. level by road distance: ${bands.map(x => `${x.b[0]}-${x.b[1]} m ${(x.sum / x.n || 0).toFixed(2)} (${x.n})`).join(', ')}`);
  console.log(`  driving the shortest way to it: ${quieter} of ${steps} steps of 5 m got quieter by more than 0.02`);
  ok(sideN > 150 && !sideBad, 'side');
  ok(!roadBad, 'road distance');
  ok(quieter / steps < 0.005, 'louder the nearer');
  const means = bands.filter(x => x.n).map(x => x.sum / x.n);
  ok(means.every((v, i) => !i || v < means[i - 1]), 'quieter the farther');
  // a mirrored place is heard from the other side, just as loud
  for (let n = 0; n < 50; n++) {
    const it = { x: XS[0] + rand() * 700, z: ZS[1] },
      me = { x: it.x - 100, z: ZS[1], road: 'yasukuni', h: 0 },
      a = H.hear(me, it),
      b = H.hear({ ...me, h: Math.PI }, it);
    ok(a.pan > 0.9 && b.pan < -0.9 && Math.abs(a.level - b.level) < 1e-9, 'mirrored');
  }
}

// ---------------------------------------------------------------- 2. a driver who only goes where it gets louder
const CRUISE = 13, // m/s, about 47 km/h
  TURN = 1.5, // seconds lost at a turn
  ABOUT = 4; // and turning round
/** sense(h): what the driver perceives, a number. Nothing else of h is looked at */
function drive(night, sense, limit = 900) {
  const S = L.newNight(),
    start = place();
  const me = { axis: AVES.includes(start.road) ? 0 : 1, x: start.x, z: start.z, dir: rand() < 0.5 ? 1 : -1, road: start.road, h: 0, speed: CRUISE };
  const head = () => (me.h = me.axis === 0 ? (me.dir > 0 ? 0 : Math.PI) : me.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  head();
  L.goOut(S, night, me);
  const first = H.hear(me, L.car(S)).level;
  const along = () => (me.axis === 0 ? -me.z : me.x), // grows in direction +1
    stops = () => (me.axis === 0 ? ZS.map(z => -z).sort((a, b) => a - b) : XS),
    idx = (list, v) => list.findIndex(x => Math.abs(x - v) < 0.01);
  let t = 0,
    ear = 0,
    mark = null, // {level, at, x, z, axis, dir}: the last crossing, what was heard there and which ways are tried
    wait = 0,
    fled = null,
    result = null;
  const dt = 0.1;
  let turnedAt = -1e9;
  const about = () => {
    me.dir = -me.dir;
    head();
    wait = ABOUT;
    turnedAt = t;
  };
  while (t < limit) {
    // very loud and not going anywhere: stop and look
    me.speed = S.phase === 'home' && ear > 0.72 ? 0 : wait > 0 ? 3 : CRUISE;
    const [h, what] = L.step(S, dt, me);
    t += dt;
    if (what === 'fled') fled ??= t;
    if (what === 'arrived') {
      result = t;
      break;
    }
    const now = h ? sense(h) : 0;
    ear += (now - ear) * (1 - Math.exp(-dt / 0.8));
    if (wait > 0) {
      wait -= dt;
      continue;
    }
    const list = stops(),
      u = along(),
      next = me.dir > 0 ? list.find(v => v > u + 0.01) : [...list].reverse().find(v => v < u - 0.01),
      step = me.speed * dt;
    // fallen away since the last crossing: the wrong way, turn round
    if (mark && !mark.back && t - turnedAt > 6 && Math.abs(u - mark.u) > 30 && ear < mark.level - 0.02) {
      about();
      mark.back = true;
      continue;
    }
    if (next === undefined) {
      // the street ends here
      const end = me.dir > 0 ? list[3] : list[0];
      if (Math.abs(u - end) > 90) about();
      else if (me.axis === 0) me.z -= me.dir * step;
      else me.x += me.dir * step;
      continue;
    }
    if (Math.abs(next - u) > step) {
      if (me.axis === 0) me.z -= me.dir * step;
      else me.x += me.dir * step;
      continue;
    }
    // at a crossing
    if (me.axis === 0) me.z = -next;
    else me.x = next;
    const x = me.x,
      z = me.z,
      key = `${Math.round(x)},${Math.round(z)}`,
      same = mark && mark.key === key;
    // the ways on: [axis, dir]
    const ways = [];
    for (const axis of [0, 1])
      for (const dir of [1, -1]) {
        const ls = axis ? XS : ZS.map(v => -v).sort((a, b) => a - b),
          v = axis ? x : -z,
          i = idx(ls, v);
        // yasukuni-dori and hibiya-dori go on past the last crossing, towards their tunnels
        const goesOn = axis ? idx(ZS, z) === 1 : idx(XS, x) === 1;
        if ((i + dir >= 0 && i + dir <= 3) || goesOn) ways.push([axis, dir]);
      }
    const cameFrom = [me.axis, -me.dir],
      is = (a, b) => a[0] === b[0] && a[1] === b[1];
    if (!same) mark = { key, level: ear, tried: [], from: cameFrom };
    mark.level = same ? Math.min(mark.level, ear) : ear;
    mark.back = false;
    let open = ways.filter(w => !is(w, mark.from) && !mark.tried.some(q => is(q, w)));
    // every other way has been tried: back the way it came, and after that all of them again
    if (!open.length) open = ways.filter(w => is(w, mark.from) && !mark.tried.some(q => is(q, w)));
    if (!open.length) ((mark.tried = []), (open = ways));
    // straight on first, it was getting louder; otherwise any
    const straight = !same && open.find(w => is(w, [me.axis, me.dir]));
    const w = straight || open[(rand() * open.length) | 0];
    mark.tried.push(w);
    if (w[0] !== me.axis) wait = TURN;
    else if (w[1] !== me.dir) wait = ABOUT;
    me.axis = w[0];
    me.dir = w[1];
    me.road = (w[0] ? STRS : AVES)[idx(w[0] ? ZS : XS, w[0] ? z : x)];
    mark.u = along();
    head();
    // a touch past the crossing, so that it is not found again
    if (me.axis === 0) me.z -= me.dir * 0.5;
    else me.x += me.dir * 0.5;
  }
  return { fled, arrived: result, first, held: S.held };
}
const by = {
  // loudness as an ear has it: in steps of about 1 dB, with a little doubt
  ear: h => Math.round((h.heard + (rand() - 0.5) * 0.02) * 40) / 40,
  // Show sounds, sound off: only how strong the glow is, in steps the eye can tell apart
  glow: h => Math.round((H.glow(h).a + (rand() - 0.5) * 0.04) * 20) / 20,
};
const spread = a => {
  const s = [...a].sort((p, q) => p - q),
    at = k => s[Math.min(s.length - 1, Math.floor(k * s.length))];
  const m = v => `${(v / 60).toFixed(1)}`;
  return `min ${m(s[0])}, median ${m(at(0.5))}, 9 in 10 under ${m(at(0.9))}, worst ${m(s[s.length - 1])} minutes`;
};
for (const [name, sense] of Object.entries(by))
  for (let night = 0; night < 3; night++) {
    seed = SEED * 7919 + 13 + night;
    const runs = Array.from({ length: RUNS }, () => drive(night, sense)),
      found = runs.map(r => r.fled ?? 1e9),
      home = runs.map(r => r.arrived ?? 1e9);
    console.log(`${name}, night ${night + 1}: found ${spread(found)}; home ${spread(home)}; first heard at level ${(runs.reduce((a, r) => a + r.first, 0) / RUNS).toFixed(2)}`);
    ok(found.every(v => v < 480), `${name} night ${night + 1}: found in under eight minutes`);
    // the whole night, to the shutter: 85 nights in 100. A driver with nothing but loudness can lose a moving car for a while
    ok([...home].sort((a, b) => a - b)[Math.floor(RUNS * 0.85)] < 480, `${name} night ${night + 1}: at the shutter in under eight minutes, most nights`);
  }

// ---------------------------------------------------------------- 3. the night itself
for (let n = 0; n < 3; n++) {
  // somebody who is always right behind: the car goes where it says and switches off
  const S = L.newNight(),
    me = { x: 0, z: ZS[1], road: 'yasukuni', h: 0, speed: 12 };
  L.goOut(S, n, me);
  let t = 0,
    prev = null,
    jump = 0,
    off = 0,
    home = false;
  L.flee(S);
  for (; t < 600 && !home; t += 0.05) {
    const q = L.car(S);
    Object.assign(me, { x: q.x, z: q.z + 0.01, road: undefined });
    const [, what] = L.step(S, 0.05, me),
      r = L.car(S);
    if (r) {
      if (prev) jump = Math.max(jump, Math.hypot(r.x - prev.x, r.z - prev.z));
      prev = r;
      // on a street, apart from the last few metres in through the door
      const near = Math.min(...XS.map(x => Math.abs(r.x - x)), ...ZS.map(z => Math.abs(r.z - z)));
      if (Math.hypot(r.x - L.HOME.x, r.z - L.HOME.z) > 30) off = Math.max(off, near);
    }
    if (what === 'home') home = true;
  }
  const end = L.car(S);
  console.log(`night ${n + 1} followed closely: home after ${t.toFixed(0)} s, ${S.held.toFixed(0)} s in earshot, biggest jump ${jump.toFixed(2)} m, at most ${off.toFixed(1)} m from a street's middle`);
  ok(home && S.held >= L.NEED[n], 'comes home after enough');
  ok(Math.hypot(end.x - L.HOME.x, end.z - L.HOME.z) < 1.5, 'stands in the door');
  ok(jump < 2.5 && off < 8, 'stays on the road');
}
{
  // left alone at the far end, the chase is lost and it goes back to its round
  const S = L.newNight(),
    me = { x: XS[0], z: ZS[0], road: 'kuramae', h: 0, speed: 0 };
  L.goOut(S, 0, me);
  L.flee(S);
  const far = { x: 4000, z: 4000, h: 0, speed: 0 };
  let what = '';
  for (let t = 0; t < 40 && what !== 'lost'; t += 0.1) [, what] = L.step(S, 0.1, far);
  ok(what === 'lost' && S.phase === 'out' && !S.held, 'lost when out of earshot');
}
{
  // not taken up: it goes by, however near you are; taken up, it runs
  const S = L.newNight(),
    me = { x: XS[1], z: ZS[1], road: 'yasukuni', h: 0, speed: 0, follow: false };
  L.goOut(S, 0, me);
  for (let t = 0; t < 60; t += 0.1) {
    const q = L.car(S);
    L.step(S, 0.1, Object.assign(me, { x: q.x + 5, z: q.z }));
  }
  ok(S.phase === 'out', 'leaves somebody alone who did not ask for it');
  L.step(S, 0.1, { ...me, follow: true });
  ok(S.phase === 'lead', 'and runs once it is followed');
  // the line's words, on every side and in every phase
  const at = (angle, level, d = 100) => ({ angle, level, d }),
    say = (phase, h) => L.hint({ phase }, h);
  ok(say('out', at(0, 0.1)) === 'Faint, ahead' && say('out', at(3, 0.3)) === 'Getting closer, behind you', 'words, out');
  ok(say('out', at(-1.5, 0.6)) === 'Very close, on your left' && say('lead', at(1.5, 0.6)) === 'Stay with it, on your right', 'words, side');
  ok(/losing/.test(say('lead', at(0, 0.1))) && /Pull up here/.test(say('home', at(0, 1, 10))) && say('out', null) === 'Listen', 'words, the rest');
  ok(!/undefined|NaN/.test(L.goal(2880000)), 'the goal');
}
// the bar and the words, for followers who keep their distance: the bar never runs ahead of the night or back, and a
// car that stands and waits says so. 200 m behind it waits for ever; closing up from there still ends at the shutter
for (let n = 0; n < 3; n++)
  for (const gap of [15, 60, 100, 115, 200]) {
    const S = L.newNight(),
      me = { x: 0, z: ZS[1], road: 'yasukuni', h: 0, speed: 12 };
    L.goOut(S, n, me);
    L.flee(S);
    const c = L.car(S),
      trail = [[c.x, c.z, c.h, 0]];
    let at = -gap,
      far = gap,
      last = 0,
      back = 0,
      early = 0,
      waited = false,
      home = 0,
      t = 0;
    for (; t < 600 && !home; t += 0.05) {
      const q = L.car(S),
        p = trail[trail.length - 1],
        d = Math.hypot(q.x - p[0], q.z - p[1]);
      if (d > 0.3) trail.push([q.x, q.z, q.h, p[3] + d]);
      if (t > 120 && gap > L.WAITS) far = 40;
      const v = clamp((trail[trail.length - 1][3] - at - far) * 0.8, 0, 16);
      at += v * 0.05;
      const b = trail.find(x => x[3] >= at) || trail[trail.length - 1],
        k = Math.max(0, -at),
        [h, what] = L.step(S, 0.05, { x: b[0] - Math.sin(b[2]) * k, z: b[1] + Math.cos(b[2]) * k, h: b[2], speed: v });
      if (what === 'home') home = t;
      const now = L.progress(S);
      back = Math.max(back, last - now);
      last = now;
      if (now > 0.9 && !early) early = t;
      if (t > 60 && t < 120 && gap > L.WAITS) waited ||= /waiting for you/.test(L.hint(S, h));
    }
    console.log(`night ${n + 1}, ${gap} m behind: home after ${home.toFixed(0)} s, bar over 90% for the last ${(home - early).toFixed(0)} s`);
    ok(home > 0, `night ${n + 1}, ${gap} m behind: gets home`);
    ok(back < 0.03, `night ${n + 1}, ${gap} m behind: the bar goes back by ${back.toFixed(2)}`);
    ok(home - early < 45, `night ${n + 1}, ${gap} m behind: the bar is full too early`);
    if (gap > L.WAITS) ok(waited, `night ${n + 1}: says that it waits`);
  }
// its round: smooth, on the streets, and it stands now and then
for (let k = 0; k < 3; k++) {
  let prev = null,
    jump = 0,
    still = 0;
  for (let t = 0; t < 1200; t += 0.1) {
    const q = L.car({ phase: 'out', n: k, clock: t, t: 0 });
    if (prev) jump = Math.max(jump, Math.hypot(q.x - prev.x, q.z - prev.z));
    if (!q.v) still += 0.1;
    prev = q;
  }
  ok(jump < 1, 'circuit ' + k + ' jumps ' + jump);
  ok(still > 250 && still < 600, 'circuit ' + k + ' stands ' + still.toFixed(0) + ' s of 1200');
}

// ---------------------------------------------------------------- 4. pacing and the save
const s = { stats: { km: 0 } };
ok(!L.due(s, 0, null) && !L.due(s, 2, null) && L.due(s, 3, null), 'after a few events');
s.stats.km = 15;
ok(L.due(s, 0, null), 'or some driving');
ok(!L.due(s, 5, 15) && !L.due(s, 5, 13) && L.due(s, 5, 12), 'the next night after three kilometres, or a new session');
s.legend = { n: 3 };
ok(!L.due(s, 5, null), 'no more after three');
for (const junk of [undefined, null, 5, 'x', [], {}, { n: -4 }, { n: 'two' }, { won: 0, sing: ['tsubame'] }, { at: 7 }])
  ok(L.cleanLegend(junk, {}) === null, 'nothing from ' + JSON.stringify(junk));
ok(JSON.stringify(L.cleanLegend({ n: 99, at: -1, show: 1, sing: 'x' }, {})) === '{"n":3,"at":0,"show":1}', 'broken values');
ok(L.cleanLegend({}, { tonari: {} }).won === 1, 'a finished race means it is won');
{
  const full = { n: 3, at: 12, show: 1, asked: 1, won: 1, sing: ['tsubame'] };
  ok(JSON.stringify(L.cleanLegend(full, {})) === JSON.stringify(full), 'read back exactly');
}

// ---------------------------------------------------------------- 5. the career
const C = await import('../js/career.js'),
  F = await import('../js/finds.js'),
  X = await import('../js/stash.js'),
  T = await import('../js/taxi.js');
{
  const ev = C.EVENTS.filter(e => !e.myth && !e.only && !e.far && !e.hot && !e.duty && !e.grand && !e.typhoon && e.least !== 'YY').at(-1); // js/myths.js, js/lot.js and the big map came after it
  ok(ev.id === 'tonari' && ev.late && ev.beside && ev.legend, 'the race is the last event, late');
  const plain = { cash: 5, cars: { tsubame: { parts: {} } }, current: 'tsubame', done: {} };
  const a = new C.Career(plain);
  ok(!('legend' in a.toJSON()), 'an old save gains nothing');
  ok(a.status('tonari').status === 'locked', 'locked before the three nights');
  a.state.legend = { n: 2, at: 3 };
  ok(a.status('tonari').status === 'locked', 'still locked after two');
  a.state.legend.n = 3;
  ok(a.status('tonari').status === 'open', 'open after three');
  ok(!L.setSing(a.state, 'tsubame', true), 'no engine before the race');
  const cash = a.state.cash,
    r = a.finish('tonari', { won: true, time: 100 });
  ok(a.state.legend.won === 1 && a.state.cash > cash && r.unlocked.some(u => u.id === 'tonari'), 'winning gives the engine and colour');
  ok(L.setSing(a.state, 'tsubame', true) && L.sings(a.state, 'tsubame'), 'fitted');
  a.state.cars.tsubame.look = { paint: L.PAINT, wheels: 0, wing: 0, glow: 0 };
  const b = new C.Career(JSON.parse(JSON.stringify(a.toJSON())));
  ok(L.sings(b.state, 'tsubame') && b.state.cars.tsubame.look.paint === L.PAINT, 'kept through a save');
  ok(L.setSing(b.state, 'tsubame', false) && !b.state.legend.sing, 'and taken out');
  const c = new C.Career({ ...plain, cars: { tsubame: { parts: {}, look: { paint: L.PAINT } } } });
  ok(c.state.cars.tsubame.look.paint !== L.PAINT, 'the colour is a prize, not for the asking');
  const lost = new C.Career(plain);
  lost.state.legend = { n: 3 };
  ok(!lost.finish('tonari', { won: false, time: 100 }).unlocked.some(u => u.id === 'tonari') && !lost.state.legend.won, 'a lost race gives nothing');
}
// its door is clear of everything else at the kerb
{
  const h = L.HOME,
    p = R[h.road].path.pos(h.s, -h.front - 1.8);
  ok(Math.hypot(p.x - h.x, p.z - h.z) < 1.5, 'the door and its place on the road agree: ' + Math.hypot(p.x - h.x, p.z - h.z).toFixed(2));
  const others = [
    ...[...C.EVENTS, ...C.SHOPS, ...C.TRAPS].filter(o => o.road === h.road),
    ...F.FINDS.filter(f => f.place.road === h.road).map(f => f.place),
    ...X.HOT.filter(f => f.place.road === h.road).map(f => f.place),
    ...(Array.isArray(T.PLACES) ? T.PLACES : Object.values(T.PLACES)).filter(o => o.road === h.road),
    ...R[h.road].cross,
  ];
  const near = Math.min(...others.map(o => Math.abs(o.s - h.s)));
  console.log(`the door is ${near.toFixed(0)} m from anything else on its road`);
  ok(near >= 30, 'clear');
}
console.log(bad ? `${bad} FAILED` : 'ok');
process.exit(bad ? 1 : 0);
