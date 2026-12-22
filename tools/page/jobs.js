// PORT=8123 node tools/page.mjs OUT page/jobs.js IDS=all HOW=win TRIES=1 TOP=20 CARS=own
// Plays the jobs from the bar (js/jobs.js) with an automatic driver. HOW=win: tries to do each one; HOW=fail: every way to lose it.
// IDS: all or names joined by +. CARS=own takes the car a player would have in that chapter, else a car id. Prints result, time, what went wrong, and checks for NaN and cars that stand still.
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
    resets = 0;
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
        Object.assign(i, { gas: b.speed < h.speed + 7 ? 1 : 0, brake: 0 });
      }
    } else if (how === 'win' && e.kind === 'collect' && j.goal && C.road === j.goal.road) {
      const d = Math.abs(b.s - j.goal.s) - 6;
      if (b.speed > Math.sqrt(36 + 2 * 5 * Math.max(0, d))) Object.assign(i, { gas: 0, brake: 0.8 });
    }
    return i;
  };
  while (!res && t < 420) {
    step(1 / 60, {}, () => {
      t += 1 / 60;
      auto.tick();
      if (C.mode !== 'run') return;
      if (auto.still > 7 && how !== 'idle') {
        C.recover?.();
        resets++;
        plan = 0;
        auto.trip(goal);
      }
      const h = j.him || j.limo;
      if ((plan -= 1 / 60) <= 0) {
        let to = j.goal;
        if (how === 'win' && h) {
          const d = h.speed > 1 ? h.face : 0;
          to = { road: h.road, s: clamp(h.s + d * (e.kind === 'stop' ? 40 : 5), 5, N.ROAD[h.road].len - 5) };
        }
        if (!to || how === 'away') {
          if (!far || (C.road === far.road && Math.abs(b.s - far.s) < 20)) far = [{ road: 'showa', s: 330 }, { road: 'hakusan', s: 560 }, { road: 'harumi', s: 330 }, { road: 'chuo', s: 120 }][(Math.random() * 4) | 0];
          to = far;
        }
        if (to !== goal || h) auto.trip((goal = to));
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
        if (c.order.mode !== 'hold' && c.speed < 0.6 && c.gap > 40) c.stand = (c.stand || 0) + 1 / 60;
        else c.stand = 0;
        stuck = Math.max(stuck, c.stand);
      }
      most = Math.max(most, n);
      peak = Math.max(peak, v.job.bar || 0);
    });
  }
  const line = `${e.id.padEnd(9)} ${how.padEnd(5)} ${st.current.padEnd(7)} ${res ? (res.won ? 'WON ' : 'LOST') : 'NOT FINISHED'} ${C.time.toFixed(0)} s  ${res?.why || ''}  cash ${res?.cash} fans ${res?.fans}  worst bar ${peak.toFixed(2)}  cars ${most}  longest stand ${stuck.toFixed(1)}  resets ${resets}  bad ${bad}  ${C.road} ${b.s | 0}${j.limit ? '  limit ' + j.limit : ''}  | ${said.join(', ')}`;
  C.read = read0;
  C.roam();
  return line + (C.hostiles.length || C.job ? '  LEFT OVER' : '');
};
const WAYS = { collect: ['idle'], carry: ['idle'], tail: ['idle'], escort: ['idle'], stop: ['idle'], decoy: ['idle', 'away'], duel: ['idle'] };
for (const e of JOBS)
  if ('IDS' === 'all' || 'IDS'.split('+').includes(e.id)) {
    st.story = { step: 0, side: e.side || null, best: { [e.id]: 0 } };
    if ('HOW' === 'win') for (let k = 0; k < TRIES; k++) out.push(play(e, 'win', TOP));
    else for (const w of WAYS[e.kind]) out.push(play(e, w, TOP));
  }
return out.join('\n');
