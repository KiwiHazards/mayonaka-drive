// node tools/page.mjs OUT page/force.js PART=tools|cars|menu|kerb : the newer police kit in the game. tools: the Pursuit Special's engine lock (you
// held in line, you out of it), the tracker and what kills it, both in your own hands on a night patrol. cars: every police car driven on a patrol,
// with upgrades, and your own back. menu: the card and the police garage by its buttons, with stills (W, H, TOUCH). kerb: speed checks on every
// road, where they stand, traffic round them, a still. Says FAILED when something is wrong.
const N = await import('./js/net.js'),
  F = await import('./js/force.js'),
  { trunk } = await import('./js/toolbox.js'),
  { EVENTS } = await import('./js/career.js'),
  part = 'PART',
  out = [],
  P = C.police,
  T = C.tools,
  b = C.body;
let bad = 0;
const ok = (what, v, more = '') => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'BAD '} ${what} ${more}`);
};
const patrols = EVENTS.filter(e => e.type === 'patrol'),
  pops = [];
if (!C.E.forks) Object.defineProperty(C.E, 'forks', { value: { show() {} }, configurable: true });
D.shot({ d: 0, s: 478 });
C.career.state.fans = 1e6;
C.career.pickStarter('tsubame');
for (const e of EVENTS.slice(0, 2)) C.career.state.done[e.id] ||= { best: 60, medal: 1 }; // the police leave a beginner alone
C.E.shop(null);
C.enterMode();
S.run = true;
C.roam();
C.E.lesson = () => false;
C.E.pulled = () => {};
C.E.towed = o => ((C.towing = false), C.mend(), C.E.pulled(o)); // a wreck counts as caught
C.E.pop = t => pops.push(t);
const run = (sec, f) => {
  for (let i = 0; i < sec * 60; i++) {
    S.t += 1 / 60;
    C.update(1 / 60);
    D.pose(1 / 60);
    if (f?.() === true) return i / 60;
  }
};
const hold = (v, lat) =>
  (C.read = () =>
    Object.assign(C.inp, {
      steer: Math.max(-1, Math.min(1, (lat() - b.lat) * 0.25 - b.psi * 3 + (S.di < 3 ? C.curveG(C.G(S.di, b.s)) * 60 : 0))),
      gas: b.speed < v ? 0.8 : 0,
      brake: 0,
      hand: 0,
      nos: 0,
      tool: 0,
    }));
const alone = () => {
  for (const t of C.E.traffic) if (t.on) C.drop(t);
};
/** One of theirs behind you, held there: what it does with its tools is what is tested, not its driving */
function behind(kind, heat, gap) {
  P.clear();
  C.put(2, 700, -2.1, 25, 'bay');
  const u = P.unit(kind);
  P.sendOut(u, 'bay', b.s - gap, -2.1, 25, 1);
  P.start(heat);
  T.tagWait = T.lockWait = 0.1;
  T.wait = P.blockT = P.call = 1e9;
  P.points = -1e9;
  C.heli.rest = 1e9;
  return (follow = true) => {
    alone();
    if (follow) Object.assign(u.h, { s: b.s - gap, lat: -2.1, u: b.speed, w: 0, r: 0, psi: 0, spun: 0, sees: true });
  };
}
if (part === 'tools') {
  let lat = -2.1;
  hold(25, () => lat);
  let step = behind(2, 5, 15),
    shown = '';
  let at = run(5, () => {
    step();
    if (P.hud()?.state === 'lock') shown = P.hud().sub;
    return T.stall > 0;
  });
  ok('held in line, the engine lock goes off', at > 1.5 && at < 2.5, `after ${at?.toFixed(1)} s, said "${shown}"`);
  ok('and wears off', run(3, () => (step(), T.stall <= 0)) < 2);
  step = behind(2, 5, 15);
  T.tagWait = 1e9;
  pops.length = 0;
  at = run(4, () => {
    step();
    if (T.aimer) lat = 2.1;
    return T.stall > 0 || pops.includes('Out of its line');
  });
  ok('a lane over, it has nothing', pops.includes('Out of its line') && T.stall <= 0, `after ${at?.toFixed(1)} s`);
  lat = -2.1;
  step = behind(2, 4, 15);
  ok('not at heat 4', run(4, () => (step(), T.stall > 0)) === undefined);
  step = behind(1, 4, 12);
  at = run(2, () => (step(), T.tag > 0));
  ok('a quick car close by puts a tracker on you', at !== undefined && /^Tracker/.test(P.hud().sub), P.hud()?.sub);
  for (const u of P.units) if (u.busy) u.h.eyes = () => false;
  run(3, () => step(false));
  ok('with it on nobody loses you', P.unseen === 0 && P.state === 'chase');
  C.career.state.tools = { own: ['jammer'], carry: ['jammer'] };
  T.hand = 0;
  ok('a jammer kills it', T.use('jammer', 'player') && T.tag === 0, pops.at(-1));
  for (const u of P.units) u.h.eyes = h => C.blackout.eyes(h);
  step = behind(1, 3, 12);
  ok('not at heat 3', run(3, () => (step(), T.tag > 0)) === undefined);
  P.clear();
  ok('nothing left on you', T.tag === 0 && !T.aimer);
  // yours
  trunk.kit = ['lock', 'tracker'];
  C.start('patrol4');
  run(4.2, () => C.mode === 'run');
  hold(0, () => b.lat);
  const c = C.job.cars[0];
  C.job.fresh = 0;
  Object.assign(c, { jam: 20, hidden: 5 });
  c.join(C.road, b.s + 22, b.lat, 0, 1);
  run(0.05);
  C.job.hud();
  ok('his jammer hides him', c.gap < 45 || !C.job.hud().marks.includes(c), `${c.gap.toFixed(0)} m`);
  ok('the lock stops his engine', T.use('lock', 'player') && c.dead > 2, pops.at(-1));
  ok('the tracker sticks', T.use('tracker', 'player') && c.tag > 30, pops.at(-1));
  c.gap = 120;
  ok('and shows him, jammer or not', C.job.hud().marks.includes(c));
  ok('each has its wait', !T.use('lock', 'player') && !T.use('tracker', 'player') && T.hud().k < 0.1);
  C.roam();
} else if (part === 'cars') {
  const kids = D.hero().group.children.length;
  for (const e of patrols) C.career.state.done[e.id] = { medal: 'gold', best: 30 };
  for (const n of [0, 3])
    for (const u of F.UNITS) {
      C.career.state.force = F.cleanForce({ car: u.id, up: { engine: n, chassis: n, bar: n, radio: n } });
      C.start('patrol3');
      run(4.2, () => C.mode === 'run');
      const j = C.job,
        g = D.hero().group,
        body = g.children.find(o => o.children.some(x => x.isGroup || x.children.length) && o.position);
      ok(`${u.name}, step ${n}`, j.unit.id === u.id && b.length === (await import('./js/crash.js')).HULL[u.hull][0] && D.hero().id === u.seat && body);
      hold(99, () => -2.1);
      let top = 0,
        t100 = 0;
      b.place(60, -2.1, 0, 0);
      const s0 = S.t;
      run(5, () => {
        alone();
        if (!t100 && b.speed > 27.8) t100 = S.t - s0;
        top = Math.max(top, b.speed * 3.6);
      });
      out.push(`     100 km/h in ${t100.toFixed(1)} s, ${top.toFixed(0)} km/h after five, knock x${j.ram}, block ready after ${T.use('block', 'player') ? T.cool.block.toFixed(0) : '-'} s, runaway power ${j.cars[0].spec.power.toFixed(0)}`);
      if (n) await snap('drive-' + u.id);
      C.roam();
      D.pose(1 / 60);
      ok('  your own car back', D.hero().id === 'tsubame' && D.hero().group.children.length === kids && !P.units.some(x => x.busy));
    }
} else if (part === 'menu') {
  document.body.classList.remove('hud-off');
  const M = D.menu(),
    wait = ms => new Promise(r => setTimeout(r, ms)),
    $ = k => document.querySelector(`#menus [data-k="${k}"]`);
  C.career.state.cash = 5e6;
  M.open('event', 'patrol1');
  await wait(300);
  ok('every car on the card, one of them open', F.UNITS.every(u => $('unit-' + u.id)) && $('unit-patrol').getAttribute('aria-pressed') === 'true' && $('unit-special').getAttribute('aria-disabled') === 'true');
  ok('five tools', ['spikes', 'block', 'lamp', 'lock', 'tracker'].every(k => $('kit-' + k)));
  await photo('card');
  $('unit-special').click();
  ok('a locked one stays locked', !C.career.state.force);
  C.career.state.done.patrol1 = { medal: 'gold', best: 20 };
  M.open('event', 'patrol2');
  await wait(200);
  $('unit-interceptor').click();
  await wait(100);
  ok('the Interceptor for tonight', C.career.state.force?.car === 'interceptor' && $('unit-interceptor').getAttribute('aria-pressed') === 'true');
  $('force').click();
  await wait(500);
  ok('the police garage', M.screen === 'force');
  await photo('garage');
  $('tab-work').click();
  $('up-engine').click();
  $('buy-engine').click();
  await wait(500);
  ok('it asks first', C.career.state.cash === 5e6 && $('pay'));
  await photo('pay');
  $('pay').click();
  await wait(200);
  ok('and then it is fitted', C.career.state.force.up.engine === 1 && C.career.state.cash === 5e6 - 600000);
  const wide = [...document.querySelectorAll('#menus *')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && e.clientWidth > 40);
  ok('nothing cut off', !wide.length, wide.map(e => e.className).join(' '));
} else if (part === 'kerb') {
  // a speed check asked for again and again on every road
  for (const [di, road] of [
    [0, 'roppongi'],
    [1, 'shinjuku'],
    [2, 'bay'],
    [3, 'chuo'],
    [3, 'yasukuni'],
  ]) {
    let stood = 0,
      jam = 0,
      least = 9,
      tries = 0,
      moved = 0,
      gone = 0,
      far = 0;
    for (let i = 0; i < 10; i++) {
      P.clear();
      C.put(di, di === 3 ? 260 + i * 25 : 500 + i * 110, -2.1, 0, road);
      hold(0, () => b.lat);
      for (let k = 0; k < 40 && P.beat !== 'camp'; k++) {
        tries++;
        P.sendPatrol();
        if (P.patrol && P.beat !== 'camp') (P.dismiss(P.patrol), (P.patrol = null), (P.beat = ''));
      }
      const u = P.patrol;
      if (!u) continue;
      stood++;
      const s0 = u.t.s,
        t0 = S.t,
        clip = [],
        slow = new Map();
      far = 999;
      run(di === 3 ? 14 : 8, () => {
        P.look = 1; // nobody minds anybody
        if (u.t.on) far = Math.hypot(u.t.o.group.position.x - C.E.hero().group.position.x, u.t.o.group.position.z - C.E.hero().group.position.z);
        for (const t of C.E.traffic) {
          if (t === u.t || !t.on || (di === 3 && t.road !== u.t.road)) continue;
          if (Math.abs(t.s - u.t.s) > 12 || !u.t.on) continue;
          const side = Math.abs(t.lat - u.t.lat) - (t.wid + u.t.wid) / 2;
          if (Math.abs(t.s - u.t.s) < (t.body + u.t.body) / 2 && !(t.stun > 0) && !t.cs?.arc) {
            if (side < 0 && !clip.includes(t)) (clip.push(t), out.push(`     ${road}: ${t.ty.name} lane ${t.lane} lat ${t.lat.toFixed(2)} v ${t.v.toFixed(1)} age ${(S.t - t0).toFixed(1)}, him ${u.t.lat.toFixed(2)}, ${(t.s - u.t.s).toFixed(1)} m`));
            least = Math.min(least, side);
          }
          slow.set(t, Math.abs(t.v) < 0.5 ? (slow.get(t) || 0) + 1 / 60 : 0);
          if (slow.get(t) > 6) jam++;
        }
      });
      if (u.t.on && Math.abs(u.t.s - s0) > 0.5) moved++;
      if (!u.t.on && far < 140) gone++; // out of sight and behind you it may go, as any car there
    }
    ok(`${road}: ${stood} of 10 stood at the kerb`, stood > 5 && !moved && !jam && least > 0 && !gone, `${tries} tries, closest anybody came ${least.toFixed(2)} m, stood behind it ${jam}, rolled away ${moved}, left early ${gone}`);
  }
  // a still of one
  C.put(1, 700, -2.1, 20, 'shinjuku');
  for (let k = 0; k < 200 && P.beat !== 'camp'; k++) {
    P.sendPatrol();
    if (P.patrol && P.beat !== 'camp') (P.dismiss(P.patrol), (P.patrol = null), (P.beat = ''));
  }
  const t = P.patrol?.t;
  if (t) {
    for (const o of C.E.traffic) if (o.on && o !== t) C.drop(o);
    b.place(t.s - 13, -2.1, 0, 0);
    P.look = 99;
    run(0.4, () => void (P.look = 99));
    await snap('kerb');
    P.look = 0;
    b.setRoad(45, 0);
    hold(45, () => -2.1);
    const at = run(4, () => P.state === 'chase');
    ok('past it at 160: a chase', at !== undefined, `after ${at?.toFixed(1)} s, "${P.why}"`);
    run(2.5);
    await snap('pull-out');
  }
}
if (bad) out.push(`FAILED ${bad}`);
return out.join('\n');
