// PORT=8123 node tools/page.mjs OUT page/jobs.js IDS=all HOW=win TRIES=1 TOP=20 CARS=own
// Plays the jobs from the bar (js/jobs.js) with an automatic driver. HOW=win: tries to do each one; HOW=fail: every way to lose it. HOW=quit: left and started again at any moment. HOW=story: both sides of the story with saves in between, and bad saves.
// IDS: all or names joined by +. LOG=2 writes everybody down every two seconds. CARS=own takes the car a player would have in that chapter, else a car id. Prints result, time, what went wrong, and checks for NaN and cars that stand still.
const N = await import('./js/net.js'),
  { JOBS } = await import('./js/story.js'),
  { router } = await import('./tools/router.js');
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3, 'chuo');
const career = C.career,
  st = career.state,
  b = C.body,
  read0 = C.read;
Object.assign(st, { cash: 1e9 });
C.enterMode();
S.run = true;
C.save = () => {};
career.save = () => {};
let said = [],
  res = null;
C.E.pop = t => said.push(t);
C.E.showResults = (e, r) => (res = r);
const CAR = { 2: 'kagero', 3: 'suisei', 4: 'raiden' },
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  out = [];
for (const id of Object.values(CAR)) career.owns(id) || career.addCar(id);
const finite = o => [o.s, o.lat, o.u ?? 0, o.psi].every(Number.isFinite);
/** One go. how: win, or idle, away, touch, slow: ways to lose */
const play = (e, how, top) => {
  st.current = 'CARS' === 'own' ? CAR[e.chapter] : 'CARS';
  C.read = read0;
  C.roam();
  C.start(e.id);
  const auto = router(D, C, S, N, top, true),
    j = C.job,
    drive = C.read;
  res = null;
  said = [];
  let t = 0,
    plan = 0,
    bad = 0,
    goal = null,
    far = null,
    stuck = 0,
    most = 0,
    peak = 0,
    resets = 0,
    held = 0,
    flee = 0,
    again = 4,
    side = 1;
  C.read = () => {
    const i = drive();
    const h = j.him || j.limo;
    if (how === 'idle') Object.assign(i, { gas: 0, brake: b.speed > 0.5 ? 0.6 : 0, hand: 0, steer: 0 });
    else if (how === 'win' && h && h.on && h.road === C.road) {
      const back = e.kind === 'tail' ? 40 : e.kind === 'escort' ? 14 : -3,
        v = h.speed + (h.gap - back) * (e.kind === 'stop' ? 0.9 : 0.25);
      const faces = Math.cos(b.psi - h.psi) > 0.5;
      if (e.kind !== 'stop' && faces && b.speed > v + 1) Object.assign(i, { gas: 0, brake: clamp((b.speed - v) * 0.15, 0, 0.8) });
      if (e.kind === 'stop' && faces && h.gap < 16) {
        i.steer = clamp(((h.lat - b.lat) * 0.12 * Math.cos(b.psi) - Math.sin(b.psi - (Math.cos(b.psi) < 0 ? Math.PI : 0))) * 2, -1, 1);
        Object.assign(i, { gas: b.speed < h.speed + 7 && j.pushes < j.need ? 1 : 0, brake: 0 });
      }
    } else if (how === 'win' && e.kind === 'collect' && j.goal && C.road === j.goal.road) {
      const d = Math.abs(b.s - j.goal.s) - 6;
      if (b.speed > Math.sqrt(36 + 2 * 5 * Math.max(0, d))) Object.assign(i, { gas: 0, brake: 0.8 });
    }
    // overtake: the lane with the most room ahead, as a player would
    const f = Math.cos(b.psi) < 0 ? -1 : 1,
      lean = Math.sin(b.psi - (f < 0 ? Math.PI : 0));
    if (how === 'win' && e.kind !== 'tail' && !(h && e.kind === 'stop' && h.gap < 30) && Math.abs(lean) < 0.4 && b.speed > 2 && !N.crossAt(C.road, b.s, 45) && (i.gas > 0 || i.brake < 0.1)) {
      let best = -1e9,
        lane = b.lat,
        open = 0;
      for (const L of [-5.4, -2.1, 0, 2.1, 5.4]) {
        let room = 90;
        for (const q of D.traffic())
          if (q.on && (N.ROAD[C.road].di < 3 || q.road === C.road) && Math.abs(q.lat - L) < 2.3) {
            const a = (q.s - b.s) * f - 5,
              w = q.v * q.dir * f;
            if (a > -5 && a < 90) room = Math.min(room, w >= 0 ? a + w * 2 : a - 10 + w * 2);
          }
        const sc = room - Math.abs(L - b.lat) * 4 - (L * f > 0 ? 12 : 0);
        if (sc > best) ((best = sc), (lane = L), (open = room));
      }
      i.steer = clamp(((lane - b.lat) * 0.07 * f - lean) * 2.2, -1, 1);
      const v = Math.min(top, 6 + open * 0.55);
      if (!(h && e.kind === 'escort')) Object.assign(i, { gas: b.speed < v ? 1 : 0, brake: b.speed > v + 3 ? 0.8 : 0 });
    }
    // a sedan in the way: round it, or back off when boxed in
    if (how === 'win' && j.gang) {
      for (const c of j.gang.list) {
        const ds = (c.s - b.s) * f;
        if (c.road === C.road && ds > 2 && ds < 14 && Math.abs(c.lat - b.lat) < 2.4 && !N.crossAt(C.road, b.s, 20)) i.steer = clamp(i.steer + (c.lat > 0 ? -0.35 : 0.35) * f, -1, 1);
      }
      held = b.speed < 2.5 && C.time > 4 ? held + 1 / 60 : 0;
      if (held > 0.7) ((flee = 1.6), (side = -side), (held = 0));
      if (flee > 0 && (flee -= 1 / 60) <= 0) ((goal = null), (plan = 0));
      if (flee > 0) Object.assign(i, { gas: 0, brake: 1, steer: side * 0.4 });
    }
    return i;
  };
  while (!res && t < 420) {
    step(1 / 60, {}, () => {
      t += 1 / 60;
      auto.tick();
      if (how === 'away' && C.mode === 'run' && Math.floor(t * 60) % 240 === 0) C.put(3, 330, -2.1, 0, ['hakusan', 'showa', 'chuo'][Math.floor(t / 4) % 3]);
      if (C.mode !== 'run') return;
      if (auto.still > 7 && how !== 'idle') {
        C.recover?.();
        resets++;
        plan = 0;
        auto.trip(goal);
      }
      const h = j.him || j.limo;
      const h0 = j.him || j.limo,
        turning = (!h0 || h0.road !== C.road) && N.crossAt(C.road, b.s, 22);
      if ((plan -= 1 / 60) <= 0 && (!turning || !goal || (h0 && goal.road !== h0.road))) {
        let to = j.goal;
        if ((how === 'win' || how === 'touch') && h) {
          const d = h.speed > 1 ? h.face : 0;
          to = { road: h.road, s: clamp(h.s + d * (e.kind === 'stop' ? 40 : 5), 5, N.ROAD[h.road].len - 5) };
        }
        if (!to || how === 'away') {
          if (!far || (C.road === far.road && Math.abs(b.s - far.s) < 20)) far = [{ road: 'showa', s: 330 }, { road: 'hakusan', s: 560 }, { road: 'harumi', s: 330 }, { road: 'chuo', s: 120 }][(Math.random() * 4) | 0];
          to = far;
        }
        if (to !== goal || h || ((again -= plan < 0 ? 0.5 : 0) < 0 && auto.still < 0.1)) ((again = 4), auto.trip((goal = to)));
        plan = h ? (e.kind === 'stop' ? 0.5 : 1.2) : 0.5;
      }
      const v = C.hud();
      if (!v.job || !v.job.say || /NaN|undefined|Infinity/.test(v.job.say + v.job.head + v.job.bar + v.time)) bad++;
      if (!finite(b)) bad++;
      C.mapState();
      let n = 0;
      for (const c of j.cars) {
        if (!finite(c)) bad++;
        if (c.on) n++;
        if (c.order.mode !== 'hold' && !c.out && c.speed < 0.6 && c.gap > 40) c.stand = (c.stand || 0) + 1 / 60;
        else c.stand = 0;
        stuck = Math.max(stuck, c.stand);
      }
      if (+'LOG' && Math.floor(t * 60) % (60 * +'LOG') === 0)
        out.push(`  ${t.toFixed(0)} me ${C.road} ${b.s | 0} ${b.lat.toFixed(1)} v${b.speed.toFixed(0)} psi${b.psi.toFixed(1)} [${v.job.say}] ` + j.cars.map(c => `| ${c.road} ${c.s | 0} ${c.lat.toFixed(1)} v${c.speed.toFixed(0)} gap${c.gap | 0} ${c.sees ? 'sees' : ''} ${c.order.mode} >${c.order.t?.road} ${c.order.t?.s | 0} ${c.gone ? 'gone' : ''}${c.out ? 'OUT' : ''}`).join(' '));
      most = Math.max(most, n);
      peak = Math.max(peak, v.job.bar || 0);
    });
  }
  const line = `${e.id.padEnd(9)} ${how.padEnd(5)} ${st.current.padEnd(7)} ${res ? (res.won ? 'WON ' : 'LOST') : 'NOT FINISHED'} ${C.time.toFixed(0)} s  ${res?.why || ''}  cash ${res?.cash} fans ${res?.fans}  worst bar ${peak.toFixed(2)}  cars ${most}  longest stand ${stuck.toFixed(1)}  resets ${resets}  bad ${bad}  ${C.road} ${b.s | 0}${j.limit ? '  limit ' + j.limit : ''}  | ${said.join(', ')}`;
  C.read = read0;
  C.roam();
  return line + (C.hostiles.length || C.job ? '  LEFT OVER' : '');
};
const WAYS = { collect: ['idle'], carry: ['idle'], tail: ['idle', 'touch'], escort: ['idle'], stop: ['idle'], decoy: ['idle', 'away'], duel: ['idle'] };
// HOW=story: both sides of the story from its first scene to its last, saved and loaded after every step, and saves that are old, cut short or wrong
if ('HOW' === 'story') {
  const { Career, EVENTS } = await import('./js/career.js'),
    { chain, SIDES, SCENES } = await import('./js/story.js');
  const bosses = n => Object.fromEntries(EVENTS.filter(x => x.boss && x.chapter < n).map(x => [x.id, { medal: 'gold', best: 60 }])),
    ok = (v, what) => out.push(`${v ? 'ok  ' : 'BAD '} ${what}`),
    load = d => new Career(typeof d === 'string' ? d : JSON.stringify(d));
  for (const side of SIDES) {
    let c = load({ cash: 1000, done: {} }),
      steps = 0,
      lost = 0;
    for (let ch = 1; ch <= 5; ch++) {
      c.state.done = bosses(ch);
      while (!c.beat().done && !c.beat().wait && steps < 40) {
        const x = c.beat();
        if (x.scene) {
          if (SCENES[x.scene].choose && c.sawScene(x.scene).ok) lost++; // no way past the choice
          if (!c.sawScene(x.scene, side).ok) break;
        } else {
          const cash = c.state.cash;
          if (c.finishJob(x.job, { won: false, time: 9 }).cash || c.state.cash !== cash || c.beat().job !== x.job) lost++;
          if (!c.finishJob(x.job, { won: true, time: 80 }).first || c.finishJob(x.job, { won: true, time: 70 }).first) lost++;
          if (c.state.story.best[x.job] !== 70) lost++;
        }
        steps++;
        const before = JSON.stringify(c.state.story);
        c = load(JSON.stringify(c));
        if (JSON.stringify(c.state.story) !== before) lost++;
      }
    }
    ok(c.beat().done && steps === chain(side).length && !lost, `${side}: ${steps} steps to the end, saved and loaded each time, ${lost} lost; paid ${c.state.cash}, gift ${c.gift}`);
    c.state.done = {};
    const early = load(JSON.stringify(c));
    ok(early.state.story.step === 0 && !early.gift, `${side}: a story ahead of its chapter is not believed`);
  }
  const good = JSON.stringify(load({ cash: 5, done: bosses(4) }).state.story);
  for (const bad of [undefined, null, 7, 'x', [], {}, { step: -3 }, { step: 1e9 }, { step: '2x' }, { step: NaN, side: 'house' }, { step: 9, side: 'police' }, { step: 9, side: '__proto__', best: 4 }, { step: 2, side: 'house', best: { nine: 12, band: 'no', __proto__: 3 } }]) {
    const c = load({ cash: 5, done: bosses(4), story: bad }),
      s2 = c.state.story,
      b2 = c.beat();
    ok(Number.isInteger(s2.step) && s2.step >= 0 && s2.step <= 6 && !s2.side && (b2.scene || b2.job) && !('nine' in s2.best) && Object.values(s2.best).every(Number.isFinite), `story ${JSON.stringify(bad)} loads as ${JSON.stringify(s2)}`);
  }
  ok(good === JSON.stringify({ step: 0, side: null, best: {} }), 'an old save starts the story at the beginning');
  ok(!load({ done: {} }).jobOpen('band') && !load({ done: bosses(2) }).jobOpen('band') && load({ done: bosses(2), story: { step: 1 } }).jobOpen('band'), 'a job opens only when its turn has come');
  return out.join('\n') + '\n' + out.filter(x => x.startsWith('BAD')).length + ' wrong';
}
// HOW=quit: every job left, started again and lost at any moment, in casual places too: nothing may stay behind
if ('HOW' === 'quit') {
  st.current = 'suisei';
  let bad = 0;
  for (const e of JOBS)
    for (const at of [0.5, 5, 14, 26]) {
      st.story = { step: 0, side: null, best: { [e.id]: 1 } };
      C.start(e.id);
      step(at, { gas: true });
      if (at === 5) C.start(e.id), step(6, { gas: true });
      if (at === 14 && C.mode === 'run') C.job.end(false, 'x'), step(5);
      if (at < 26) C.roam();
      else C.leaveMode(), C.enterMode();
      step(0.2);
      const left = [C.job, C.hostiles.length, C.rivals.length, C.hud().job].filter(Boolean).length + Object.values(C.jobCars || {}).flat().filter(c => c.on || c.o.group.visible).length;
      if (left || !finite(b)) (bad++, out.push(`BAD  ${e.id} after ${at} s: ${left} left over`));
    }
  const made = Object.entries(C.jobCars).map(([k, v]) => `${v.length} ${k}`);
  return out.join('\n') + `\n${JOBS.length} jobs left at four moments each, ${bad} wrong; cars made: ${made.join(', ')}`;
}
for (const e of JOBS)
  if ('IDS' === 'all' || 'IDS'.split('+').includes(e.id)) {
    st.story = { step: 0, side: e.side || null, best: { [e.id]: 0 } };
    if ('HOW' === 'win') for (let k = 0; k < TRIES; k++) out.push(play(e, 'win', TOP));
    else for (const w of WAYS[e.kind]) out.push(play(e, w, TOP));
  }
return out.join('\n');
