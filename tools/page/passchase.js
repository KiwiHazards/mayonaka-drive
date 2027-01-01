// PORT=8123 node tools/page.mjs OUT page/passchase.js PART=rate RUNS=10 SEED=1 SKILL=0.8 DRAINS=0 KEYS=1 CARX=raiden NOS=0 SLIP=0 REACT=0.4 FULL=0 LOG=1
// "Down the mountain" (js/passchase.js) with the automatic driver of the pass.
// PART=rate   how often it gets down, its time and medal, how close the two are, and that no police car leaves the road, hits a wall hard,
//             takes off or uses a drain. DRAINS=1: the driver takes the hairpins on their drains. REACT: seconds until it counter-steers. FULL=1: every part at its best. SLIP: how often it brakes too late for a hairpin. LOG=1 a line for each go
//      trace  one go told every three seconds
//      rules  waiting dark, waking, the block and its gap, stopped, put out and not replaced, left behind and still coming, leaving, again
//      shots  stills
const P = await import('/js/passroad.js'),
  { EVENTS, ALL3 } = await import('/js/career.js'),
  { passDriver } = await import('/tools/passdriver.js'),
  G = await import('/js/gutter.js'),
  PC = await import('/js/passchase.js');
const fix = n => {
  let k = (n * 48271 + 11) % 2147483647;
  Math.random = () => (k = (k * 16807) % 2147483647) / 2147483647;
};
fix(SEED);
D.shot({ d: 0, s: 478 });
D.enter(4);
C.career.state.cash = 1e9;
C.enterMode();
S.run = true;
let pops = [];
C.E.pop = t => pops.push(t);
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const b = C.body,
  out = [],
  e = EVENTS.find(e => e.id === ('PART'.startsWith('o') ? 'hot8' : 'hot7')),
  sg = x => (x < 0 ? -1 : 1),
  own = id => {
    C.career.owns(id) || C.career.addCar(id);
    C.career.state.current = id;
    C.career.state.cars[id].parts = FULL ? { ...ALL3 } : {};
  };
let hits = 0;
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6 && w === 'wall') hits++;
  crash(v, s, w, z);
};
/** What must never be true of a police car */
const T = { bad: 0, outside: 0, air: 0, walls: 0, drain: 0, steps: 0, notes: [] };
const seen = new WeakSet();
function watch() {
  for (const u of C.police.units) {
    const h = u.h;
    if (!u.busy || !h.on) continue;
    if (!seen.has(h)) {
      seen.add(h);
      const wall = h.wall.bind(h);
      h.wall = v => {
        if (v > 3) {
          T.walls++;
          if (T.notes.length < 12) T.notes.push(`wall ${v.toFixed(1)} at s ${h.s.toFixed(0)} lat ${h.lat.toFixed(1)} v ${h.speed.toFixed(0)} ${h.out ? 'out' : ''} by ${h.hit.by}`);
        }
        wall(v);
      };
    }
    T.steps++;
    if (![h.s, h.lat, h.v, h.psi, h.cs.x, h.cs.z].every(Number.isFinite)) T.bad++;
    for (const side of [-1, 1]) {
      const edge = P.half(h.s, side);
      // each corner of it against the edge where that corner is
      for (const end of [-1, 1]) {
        const x = (end * h.length) / 2,
          y = (side * h.width) / 2,
          over = side * (h.lat + x * Math.sin(h.psi) + y * Math.abs(Math.cos(h.psi))) - P.half(h.s + x * Math.cos(h.psi) - y * Math.sin(h.psi), side);
        if (over > 0.15) {
          T.outside++;
          T.most = Math.max(T.most || 0, over);
          if (T.notes.length < 12) T.notes.push(`outside by ${over.toFixed(2)} s ${h.s.toFixed(0)} lat ${h.lat.toFixed(2)} psi ${h.psi.toFixed(2)} ${h.out ? 'out' : ''}`);
        }
      }
      const g = G.GUTTERS.find(g => g.side === side && h.s > g.from && h.s < g.to);
      if (g && !h.out && side * h.lat + h.width / 2 > edge - 1.1) {
        T.drain++;
        if (T.notes.length < 24) T.notes.push(`drain s ${h.s.toFixed(0)} lat ${h.lat.toFixed(2)} edge ${edge.toFixed(1)} to ${h.to.toFixed(1)} fix ${h.order.fix.toFixed(1)} hit ${h.hit.by} spun ${h.spun.toFixed(1)} v ${h.speed.toFixed(0)}`);
      }
    }
    if (Math.abs(h.o.group.position.y - C.path.y(h.s)) > 0.3 && h.o.group.visible) T.air++;
  }
}
let auto;
const count = w => pops.filter(p => p === w).length;
function begin(o = {}) {
  own('CARX');
  C.roam();
  pops = [];
  res = null;
  hits = 0;
  C.start(e.id);
  auto = passDriver(D, C, S, P, { nitro: !!NOS, keys: !!KEYS, skill: SKILL, gutter: DRAINS ? G : null, law: true, slip: SLIP, react: REACT, ...o }); // o: another hand each time
  auto.go(-1);
}
/** The n-th go: a slightly different driver each time, and other chance numbers */
function hand(n) {
  fix(SEED * 1000 + n * 37);
  begin({ skill: SKILL + (Math.random() - 0.5) * 0.06, line: 0.35 + Math.random() * 0.4 });
}
if ('PART' === 'rate') {
  const sum = { gold: 0, silver: 0, bronze: 0, none: 0, caught: 0 };
  for (let n = 0; n < RUNS; n++) {
    hand(n);
    let t = 0,
      near = 0,
      clean = 0,
      far = 0,
      put = 0,
      seen = 0,
      sum_ = 0,
      n_ = 0,
      opened = 0,
      back_ = 0;
    while (!res && t < 400) {
      step(0.25, {}, watch);
      t += 0.25;
      if (C.mode !== 'run') continue;
      let gap = 1e9;
      for (const u of C.police.units) if (C.hot.after(u)) gap = Math.min(gap, u.h.gap);
      if (gap < 12) near += 0.25;
      if (gap < 1e8) ((sum_ += gap), n_++);
      if (gap < 80) seen += 0.25;
      if (gap > 60 && gap < 1e8) opened = 1;
      if (gap < 25 && opened === 1) ((opened = 0), back_++);
      if (gap < 1e8) far = Math.max(far, gap);
      put = C.hot.units.filter(u => u.kind === 1 && u.h.out).length;
      clean = C.hot.clean;
    }
    const how = !res ? 'none' : res.why ? 'caught' : res.medal || 'none';
    sum[how]++;
    if (LOG) out.push(`${n} ${how.padEnd(6)} ${C.time.toFixed(1)} of ${C.par.map(x => x.toFixed(0)).join(' ')} s ${b.s.toFixed(0)} walls ${hits} close ${near.toFixed(0)} s, within 80 m ${((100 * seen) / Math.max(1, C.time)).toFixed(0)} %, mean ${(sum_ / Math.max(1, n_)).toFixed(0)}, furthest ${far.toFixed(0)} m, back to 25 ${back_} times, out ${put}, pushed ${count('Counter-steer')} turned ${count('Turned round')}, hooks ${count('Clean hook')}`);
  }
  out.push(`${RUNS} goes, drains ${DRAINS}, skill ${SKILL}, CARX: ${JSON.stringify(sum)}`);
  out.push(`police: ${T.steps} steps, bad ${T.bad}, off the road ${T.outside}, in the air ${T.air}, hard into a wall ${T.walls}, in a drain ${T.drain}`, ...T.notes);
}
if ('PART' === 'otrace') {
  hand(RUNS);
  let t = 0;
  while (!res && t < 140) {
    step(0.25, {}, watch);
    t += 0.25;
    if (t % 1 === 0)
      out.push(`s ${b.s.toFixed(0)} v ${b.speed.toFixed(0)} | ${C.rivals.map(r => `R ${(b.s - r.s).toFixed(0)} s ${r.s.toFixed(0)} lat ${r.lat.toFixed(1)} v ${r.v.toFixed(1)} ${r.nicked ? 'OUT' : ''}${r.down > 0 ? 'DOWN' : ''} pull ${(r.harm?.pull ?? 1).toFixed(2)} pace ${(r.harm?.pace ?? 1).toFixed(2)}`)} | ` + C.police.units.filter(u => u.busy).map(u => `P ${C.hot.ahead(u.h).toFixed(0)} lat ${u.h.lat.toFixed(1)} v ${u.h.speed.toFixed(0)}`).join(' ') + pops.splice(0).join(';'));
  }
}
if ('PART' === 'trace') {
  // RUNS: which go of PART=rate
  hand(RUNS);
  let t = 0;
  while (!res && t < 400) {
    step(0.25, {}, watch);
    t += 0.25;
    if (t % 1 === 0)
      out.push(
        `${C.time.toFixed(0).padStart(4)} s ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} ${(b.speed * 3.6).toFixed(0)} km/h ${C.gutter.i >= 0 ? 'HOOK' : ''} | ` +
          C.police.units
            .filter(u => u.busy)
            .map(u => `${u.kind}${u.h.out ? 'x' : u.still ? 's' : ''} ${C.hot.ahead(u.h).toFixed(0)} lat ${u.h.lat.toFixed(1)} ${(u.h.speed * 3.6).toFixed(0)} want ${(u.h.keen * 3.6).toFixed(0)}`)
            .join(' | ') + ` ${pops.splice(0).join('; ')}`,
      );
  }
  out.push(...T.notes);
}
if ('PART' === 'push') {
  // what a push does, ten times a second from half a second before it
  begin();
  let t = 0,
    left = 0,
    n = 0;
  while (!res && t < 200 && n < 3) {
    step(0.1, {}, watch);
    t += 0.1;
    if (C.hot.shove > 0 && !left) ((left = 34), n++, out.push('--'));
    if (left) {
      left--;
      const h = C.police.units.find(u => C.hot.after(u) && C.hot.first(u, C.hot.ahead(u.h)))?.h;
      out.push(`s ${b.s.toFixed(0)} lat ${b.lat.toFixed(1)} v ${b.speed.toFixed(1)} psi ${(b.psi - Math.PI).toFixed(2)} beta ${b.beta.toFixed(2)} steer ${b.steer.toFixed(2)} loose ${b.loose.toFixed(2)} turn ${C.hot.turn} | ${h ? `${C.hot.ahead(h).toFixed(1)} lat ${h.lat.toFixed(1)} v ${h.speed.toFixed(1)} want ${h.keen.toFixed(0)} to ${h.to.toFixed(1)} spun ${h.spun.toFixed(1)} psi ${(h.psi - Math.PI).toFixed(2)} still ${h.still.toFixed(1)} fix ${h.order.fix.toFixed(1)} ${h.order.mode}` : ''} slow ${C.police.slow.toFixed(1)}`);
    }
  }
}
if ('PART' === 'over') {
  // "Over the top" (hot8): where the driver comes, and that nobody, theirs or rivals, leaves the road or stands for good
  const places = [0, 0, 0, 0],
    R = { outside: 0, stood: 0, touches: 0 };
  let caught = 0;
  for (let n = 0; n < RUNS; n++) {
    hand(n);
    let t = 0;
    const still = new Map(),
      first = C.rivals.map(() => 0);
    const meet = C.hot.meet.bind(C.hot);
    C.hot.meet = (r, dt) => {
      const v = r.v,
        l = r.vl;
      meet(r, dt);
      if (r.v !== v || r.vl !== l) R.touches++;
    };
    while (!res && t < 400) {
      step(0.25, {}, watch);
      t += 0.25;
      if (C.mode !== 'run') continue;
      C.rivals.forEach((r, i) => {
        if (Math.abs(r.lat) + r.wid / 2 > P.half(r.s, Math.sign(r.lat)) + 0.15) R.outside++;
        const s = r.v < 1 && !r.done && !r.nicked && C.time > 4 ? (still.get(r) || 0) + 0.25 : 0;
        if (s === 6 && ++R.stood) out.push(`stood: s ${r.s.toFixed(0)} lat ${r.lat.toFixed(1)}, you ${b.s.toFixed(0)} at ${b.speed.toFixed(0)}, police ${C.police.units.filter(u => u.busy && Math.abs(u.h.s - r.s) < 12).map(u => `${(u.h.s - r.s).toFixed(0)}/${u.h.lat.toFixed(1)}/${u.still ? "s" : ""}`)}`);
        still.set(r, s);
        if (r.done) first[i] = r.done;
      });
    }
    const how = !res ? 'none' : res.why ? 'caught' : res.place;
    if (res && !res.why) places[res.place]++;
    else caught++;
    if (LOG) out.push(`${n} ${how} in ${C.time.toFixed(1)} s at s ${b.s.toFixed(0)}, ${pops.filter(p => !/lock/.test(p)).join("; ")}, rivals ${C.rivals.map((r, i) => (first[i] ? first[i].toFixed(1) : (r.gone - C.gone).toFixed(0) + ' m') + (r.nicked ? ' wrecked' : ''))}, walls ${hits}, pushed ${count('Counter-steer')}`);
  }
  out.push(`${RUNS} goes, skill ${SKILL}, CARX: won ${places[1]}, 2nd ${places[2]}, 3rd ${places[3]}, not down ${caught}`);
  out.push(`rivals: off the road ${R.outside} quarter seconds, stood 6 s ${R.stood}, steps touched by police ${R.touches}`);
  out.push(`police: ${T.steps} steps, bad ${T.bad}, off the road ${T.outside}, in the air ${T.air}, hard into a wall ${T.walls}, in a drain ${T.drain}`, ...T.notes);
}
if ('PART' === 'oshots') {
  // two stills of "Over the top" with the real HUD: the start, and among them on the way down
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
  document.body.classList.remove('hud-off');
  const snapOf = async name => {
    D.menu().hud(C.hud());
    D.rig.snap = true;
    D.frame(0.016, true);
    await photo(name);
  };
  hand(0);
  step(2, {}, watch);
  await snapOf('over-start');
  let t = 0;
  while (!res && t < 40 && !(b.s < 2900 && C.rivals.some(r => b.s - r.s > 7 && b.s - r.s < 30))) {
    step(0.25, {}, watch);
    t += 0.25;
  }
  await snapOf('over-race');
  out.push(`at s ${b.s.toFixed(0)}, rivals ${C.rivals.map(r => (b.s - r.s).toFixed(0))} m ahead`);
}
let bad = 0;
const ok = (x, t) => (x || bad++, out.push(`${x ? 'ok   ' : 'WRONG'} ${t}`)),
  busy = () => C.police.units.filter(u => u.busy),
  /** Steps until something is true. Seconds it took, or null */
  until = (f, most, each) => {
    for (let t = 0; t < most; t += 1 / 60) {
      step(1 / 60, {}, watch);
      each?.();
      if (f()) return t + 1 / 60;
    }
    return null;
  },
  /** On the road at s, coming down, with the two so many metres behind */
  put = (s, v, back = 14) => {
    begin();
    until(() => C.mode === 'run' && C.hot.phase === 2, 30);
    b.place(s, 2.2, v, Math.PI);
    C.hot.aim();
    C.hot.units.filter(u => u.busy && u.kind === 1 && !u.still).forEach((u, i) => C.hot.out(u, 'pass', s + back + 9 * i, 2.1, v));
    step(1 / 60);
    auto.go?.(-1);
  },
  idle = () => ((C.inp.steer = C.inp.gas = C.inp.brake = C.inp.hand = C.inp.nos = 0), C.inp),
  at = 3274, // SPOT.hp7 of js/career.js
  gate = PC.block(at - e.hot.blocks[0].at, -1);
if ('PART' === 'rules') {
  // they wait in the dark, and wake when you have gone by
  begin();
  const dark = () => C.hot.units.filter(u => u.busy && u.h.unlit && u.h.speed < 0.3).length;
  step(0.2);
  ok(C.mode === 'grid' && dark() === 2 && C.hot.phase === 1, `on the start: ${dark()} in the dark, heat ${C.police.heat}`);
  until(() => C.hot.phase === 2, 30);
  ok(C.gone >= e.hot.from && C.gone < e.hot.from + 5 && !C.hot.units.some(u => u.h.unlit), `they wake at ${C.gone.toFixed(0)} m, "${pops.join('; ')}"`);
  ok(C.hot.units.filter(u => u.busy).every(u => u.kind === 1), 'both Interceptors');
  // the road block: where it stands, its gap, through it with nothing touched
  const line = at - e.hot.blocks[0].at,
    bendy = [-40, 0, 40].some(x => P.HAIRPINS.some(([, , from, to]) => line + x > from && line + x < to));
  ok(!bendy && PC.straight(line + 30, -1, 60), `the road block at s ${line} stands on straight road, no hairpin near`);
  ok(PC.valley(line) === Math.sign(gate.gap.lat) && gate.gap.wide > 3.1, `its gap is on the valley side, ${gate.gap.wide} m wide`);
  put(line + 230, 24, 60);
  until(() => C.hot.up === 1, 8);
  hits = 0;
  let touched = 0;
  const cars = () => C.hot.units.filter(u => u.still && u.busy);
  ok(cars().length === 2, `${cars().length} cars stand there`);
  until(() => b.s < line - 25 || res, 25, () => (touched = Math.max(touched, C.hitCar || 0)));
  ok(!res && !touched && !hits, `through the gap at ${b.speed.toFixed(0)} m/s, touched ${touched.toFixed(1)}, "${pops.filter(x => /block/i.test(x)).join('; ')}"`);
  // stopped: over, nothing paid and nothing taken
  const cash = C.career.state.cash,
    law = JSON.stringify([C.career.state.wanted, C.career.state.chase, C.career.state.fine]);
  put(2700, 0, 10);
  C.read = idle;
  const held = until(() => res, 30);
  ok(res?.why === 'Pulled over' && !res.medal && !res.cash, `standing still: ${res?.why} after ${held?.toFixed(1)} s, medal ${res?.medal}, money ${res?.cash}`);
  ok(C.career.state.cash === cash && JSON.stringify([C.career.state.wanted, C.career.state.chase, C.career.state.fine]) === law, 'no fine, no bounty, no chase in the book');
  // put out: not replaced
  put(2700, 26);
  const first = busy().find(u => !u.still);
  first.h.tough = 1;
  first.h.knock(60, 'player');
  ok(first.h.out, 'one put out');
  step(12, {}, watch);
  ok(C.hot.units.filter(u => u.busy && u.kind === 1 && !u.h.out).length === 1, 'and nobody takes its place');
  // far behind: still after you
  put(2450, 26, 400);
  const g0 = Math.min(...busy().map(u => u.h.gap));
  step(3);
  ok(busy().filter(u => C.hot.after(u)).length === 2 && g0 > 200, `${g0.toFixed(0)} m behind: both still after you`);
  // your tools
  C.career.state.tools = { own: ['jammer', 'pulse', 'decoy'], carry: ['jammer', 'pulse'] };
  put(2700, 26);
  C.tools.cool.jammer = C.tools.cool.pulse = 0;
  pops = [];
  ok(C.tools.legal && C.tools.use('jammer', 'player'), `jammer: "${pops.join('; ')}"`);
  step(3, {}, watch);
  ok(C.hot.units.filter(u => u.busy && !u.still).every(u => C.hot.ahead(u.h) < -9), `they hang back: ${C.hot.units.filter(u => u.busy && !u.still).map(u => C.hot.ahead(u.h).toFixed(0))} m`);
  put(2700, 26, 9);
  C.tools.cool.pulse = 0;
  ok(C.tools.use('pulse', 'player') && busy().some(u => u.h.dead > 0), 'pulse: the engine of one is out');
  // on the drain they cannot push you, beside it they can
  // the line: a win with time, medal and pay
  put(at - e.dist + 60, 28, 30);
  until(() => res, 12);
  ok(res && !res.why && res.medal === 'gold' && res.cash > 0, `over the line: ${res?.medal}, ${res?.cash}`);
  step(3, {}, watch);
  // leaving and going again
  put(2700, 26);
  C.start(e.id);
  ok(C.hot && !C.hot.up && C.hot.phase < 2 && C.police.units.every(u => !u.busy || u.h.unlit), 'started again');
  until(() => C.hot.phase === 2, 30);
  C.roam();
  ok(!C.hot && !busy().length && C.police.state === 'calm' && !C.hostiles.some(h => h.on), 'left: nobody on the road, the police calm');
  C.put(4, 2600, 2.2, 10);
  C.read = idle;
  C.police.wait = 0;
  let some = 0;
  step(60, {}, () => (some += busy().length || C.rivals.length ? 1 : 0));
  ok(!some, `a minute of free roam on the pass afterwards: police in ${some} steps`);
  C.start('pass5');
  ok(!C.hot && !C.hostiles.some(h => h.on), 'the next event has no police');
  C.roam();
  ok(!T.bad && !T.air && !T.outside && !T.drain, `police cars: bad ${T.bad}, in the air ${T.air}, off the road ${T.outside}, in a drain ${T.drain}`);
  // draw calls of a whole frame, every police car about, against the same place without them
  const r = D.pipe.r,
    draw = r.render,
    sum = [0, 0];
  r.render = (scene, cam) => {
    const i = r.info.render,
      c = i.calls,
      n = i.triangles;
    draw.call(r, scene, cam);
    sum[0] += i.calls - c;
    sum[1] += i.triangles - n;
  };
  const frame = () => (D.frame(0.016, false), (sum[0] = sum[1] = 0), D.frame(0.016, false), [sum[0], sum[1]]);
  for (const s of [line + 150, line + 60, 2270, 1545, 3100, 2700]) {
    put(s, 20, -16); // in front of you, where they are drawn largest
    C.read = idle;
    if (s < line + 200) until(() => C.hot.up, 3);
    step(0.1);
    const all = frame(),
      n = busy().length;
    for (const h of C.hostiles) h.o?.group && (h.o.group.visible = false);
    const less = frame();
    ok(all[0] <= 550, `s ${s}: ${all[0]} calls ${(all[1] / 1000) | 0}k with ${n} police cars, ${less[0]} without`);
  }
  r.render = draw;
  out.push(bad ? bad + ' FAILED' : 'all right');
}
if ('PART' === 'shots') {
  // with the real HUD; W, H and TOUCH from the environment. A name with -back looks behind
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
  document.body.classList.remove('hud-off');
  const line = at - e.hot.blocks[0].at,
    look = async (name, s, v, back, f, drains = !!DRAINS) => {
      fix(5);
      put(s, v, back);
      auto = passDriver(D, C, S, P, { keys: false, skill: 0.75, gutter: drains ? G : null, law: true, react: 0.6 });
      auto.go(-1);
      const t = until(typeof f === 'function' ? f : () => false, typeof f === 'function' ? 16 : f);
      D.menu().hud(C.hud());
      for (const back of name === 'hairpin' || name.startsWith('drain') ? [false, true] : [false]) {
        D.rig.back = back;
        D.rig.snap = true;
        D.frame(0.016, true);
        await photo(`${name}${back ? '-back' : ''}-${innerWidth}`);
      }
      D.rig.back = false;
      out.push(`${name}: ${t === null ? 'never came, ' : ''}s ${b.s.toFixed(0)}, ${busy().map(u => `${C.hot.ahead(u.h).toFixed(0)} m`)}, "${document.getElementById('policeradio')?.textContent}"`);
    };
  await look('hairpin', 1660, 20, 6, () => b.s < 1545, false);
  await look('push', 1660, 18, 7, () => C.hot.hold > 0.3 || C.hot.shove > 0, false);
  await look('drain-in', 1640, 15, 13, () => C.gutter.i >= 0 && b.s < 1550, true);
  await look('drain', 1640, 15, 13, () => b.s < 1508, true);
  await look('straight', 2790, 26, 10, 2.5);
  await look('block', line + 190, 24, 60, () => b.s < line + 52);
  await look('gap', line + 190, 24, 60, () => b.s < line + 18);
  begin();
  step(0.3);
  D.menu().hud(C.hud());
  D.rig.snap = true;
  D.frame(0.016, true);
  await photo('waiting-' + innerWidth);
  C.roam();
  Object.assign(C.career.state.done, Object.fromEntries(EVENTS.filter(x => x.chapter < 5 && x !== e).map(x => [x.id, { medal: 'silver', best: 1 }])));
  D.menu().open('event', e.id);
  await new Promise(r => setTimeout(r, 1500));
  await photo('card-' + innerWidth);
}
return out.join('\n');
