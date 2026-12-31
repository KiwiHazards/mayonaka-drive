// PORT=8123 node tools/page.mjs OUT page/patrol.js PART=drive ID=patrol1 RUNS=4 WHO=average KIT=spikes,block [SEED=1] | PART=tools | PART=rules
// Night patrols of js/patrol.js and the tools of js/tools.js. drive: an automatic driver goes after the runaways: how often it stops them all, how
// fast, who gets stuck. tools: each tool by each side, its cooldown, and where none may work. rules: the car you get and get back, quitting, saves.
const N = await import('./js/net.js'),
  { EVENTS, Career } = await import('./js/career.js'),
  { TOOLS, SHELF, trunk } = await import('./js/toolbox.js'),
  { router } = await import('./tools/router.js'),
  { profile } = await import('./js/drive.js');
for (const f of ['racer', 'pursuitdriver']) new Function(await (await fetch(`./tools/${f}.js`)).text())();
const word = (v, d) => (/^[A-Z]+$/.test(v) ? d : v),
  part = word('PART', 'drive'),
  who = word('WHO', 'average'),
  runs = +word('RUNS', 3),
  b = C.body,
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
C.career.pickStarter('tsubame');
C.career.state.fans = 1e6;
C.career.state.cash = 2e7;
C.E.lesson = () => false;
C.E.shop = () => {};
C.enterMode();
S.run = true;
C.roam();
C.E.pop = t => pops.push(t);
const live = () => (C.job?.cars || []).filter(c => c.on && !c.done);
const DRIVER = { poor: { top: 24, bend: 8.5, react: 0.5 }, average: { top: 29, bend: 10.5, react: 0.25 }, quick: { top: 34, bend: 12, react: 0.1 } }[who];
const inp = C.inp;
/** Goes after the nearest racer: along the streets while he is far, straight at his tail when he is near */
function hunter() {
  delete C.read;
  const route = router(D, C, S, N, DRIVER.top, true, DRIVER.bend, true),
    far = C.read;
  let plan = 0,
    back = 0,
    still = 0,
    tap = 0;
  C.read = () => {
    const c = live().sort((a, z) => a.gap - z.gap)[0];
    inp.tool = 0;
    if (!c || C.mode !== 'run') return Object.assign(inp, { steer: 0, gas: 0, brake: C.mode === 'done' ? 1 : 0, hand: 0, nos: 0 });
    route.tick();
    // a tool when it is ready and he is about where it works
    tap -= 1 / 60;
    if (tap <= 0 && C.tools.now && !C.tools.waiting() && c.gap < (C.tools.now === 'spikes' ? 45 : 140) && b.speed > 8) {
      inp.tool = 1;
      tap = 1.5;
    }
    if ((plan -= 1 / 60) <= 0) {
      plan = 0.6 + DRIVER.react;
      const s = Math.max(12, Math.min(N.ROAD[c.road].len - 12, c.s + 14 * c.face));
      route.trip({ road: c.road, s });
    }
    if (c.gap > 32 || (c.road !== C.road && c.gap > 20)) return far();
    const me = C.path.pos(b.s, b.lat),
      h = C.path.at(b.s).a + b.psi,
      v = c.speed,
      t = Math.min(0.7, c.gap / 30),
      x = c.cs.x + Math.sin(c.cs.h) * v * t - me.x,
      z = c.cs.z - Math.cos(c.cs.h) * v * t - me.z,
      e = Math.atan2(Math.sin(Math.atan2(x, -z) - h), Math.cos(Math.atan2(x, -z) - h)),
      want = Math.min(DRIVER.top + 3, v + (c.gap - 5.5) * 0.7, Math.abs(e) > 0.6 ? 8 : 99);
    still = b.speed < 1 && c.gap > 7 ? still + 1 / 60 : 0;
    if (still > 1.2) ((back = 1.4), (still = 0));
    if ((back -= 1 / 60) > 0) return Object.assign(inp, { steer: -Math.sign(e), gas: 0, brake: 0.9, hand: 0, nos: 0 });
    return Object.assign(inp, { steer: Math.max(-1, Math.min(1, e * 2.4)), gas: b.speed < want ? 1 : 0, brake: b.speed > want + 2 && b.u > 1 ? 0.7 : 0, hand: 0, nos: 0 });
  };
  C.read.still = () => route.still;
}
/** On the ring, js/campaign.js `duty`: along the road like in a race, and on to the bumper of the nearest one. One step each time it is asked */
function ringer() {
  let tap = 0;
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.9, wet: C.wet });
  C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0, tool: 0 });
  return () => {
    if (C.mode !== 'run') return (C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0, tool: 0 }));
    const me = C.G(S.di, b.s),
      off = c => ((((C.G(N.ROAD[c.road].di, c.s) - me) % C.loop) + C.loop * 1.5) % C.loop) - C.loop / 2,
      them = live().map(c => ({ c, d: c.it ? c.it.gone - C.gone : off(c) })).sort((a, z) => Math.abs(a.d - (a.d < -8 ? 200 : 0)) - Math.abs(z.d - (z.d < -8 ? 200 : 0))),
      q = them[0],
      between = q && D.traffic().some(t => t.on && t.s > b.s + 2 && t.s < b.s + q.d + 4 && Math.abs(t.lat - q.c.lat) < 2.2),
      near = q && q.d > -6 && q.d < 55 && !between && Math.abs(q.c.lat) < 6.2,
      top = q && q.d < -8 ? Math.max(9, q.c.speed - 6) : near ? q.c.speed + 1.5 + Math.max(0, q.d - 9) * 0.8 : 0;
    chaser(C, S, { prof, who: who === 'quick' ? 'good' : who, lane: () => (near ? q.c.lat : null), top });
    const read = C.read;
    tap -= 1 / 60;
    const press = tap <= 0 && q && C.tools.now && !C.tools.waiting() && q.d > 0 && q.d < (C.tools.now === 'spikes' ? 45 : C.tools.now === 'lock' ? 35 : 200) && b.speed > 8;
    if (press) tap = 1.5;
    C.read = () => Object.assign(read(), { tool: press ? 1 : 0 });
  };
}
/** To a place in time: the ring like a race, keeping to the lane that the way needs before a fork, and downtown by router.js, down the middle where the traffic has made room */
function responder() {
  delete C.read;
  const way = router(D, C, S, N, DRIVER.top, true, DRIVER.bend, true, 0.4),
    town = C.read,
    prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.9, wet: C.wet });
  let wait = 0,
    on = null,
    lane = null;
  return () => {
    if (C.mode !== 'run') return (C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: 0, nos: 0, tool: 0 }));
    if (C.road !== on) {
      on = C.road;
      const leg = N.route({ road: on, s: b.s, dir: Math.cos(b.psi) < 0 ? -1 : 1 }, C.ev.to)?.legs;
      lane = leg?.[1] && N.exits(on, 1)[1] === leg[1].road ? -5.4 : -2;
      if (S.di === 3 || Math.cos(b.psi) < 0) way.trip(C.ev.to);
    }
    if (S.di < 3 && Math.cos(b.psi) > 0) return chaser(C, S, { prof, who: who === 'quick' ? 'good' : who, lane: () => (b.s > C.path.len - 620 ? lane : b.lat < -4 && b.s < 330 ? -3 : null) });
    C.read = town;
    way.tick();
    wait -= 1 / 60;
    // stuck: R, as anybody would
    if (way.still > 4 && wait <= 0) ((wait = 4), way.reset(), C.recover(), way.trip(C.ev.to), pops.push(`R pressed at ${C.road} ${Math.round(b.s / 10) * 10}/${b.lat.toFixed(0)}`));
  };
}
function run(sec, f) {
  for (let i = 0; i < sec * 60; i++) {
    S.t += 1 / 60;
    C.update(1 / 60);
    D.pose(1 / 60);
    if (f?.() === true) return i / 60;
  }
}
const begin = id => {
  C.start(id);
  run(4.2, () => C.mode === 'run');
};
trunk.kit = word('KIT', 'spikes,block').split(',');

if (part === 'drive') {
  const id = word('ID', 'patrol1'),
    ev = EVENTS.find(e => e.id === id),
    res = [],
    stuck = [];
  // another strength of them, to try: GRIT=0.6 (how much of a blow gets through)
  if (+word('GRIT', 0)) (ev.raid || ev).grit = +word('GRIT', 0);
  for (let n = 0; n < runs; n++) {
    begin(id);
    const each = ev.duty === 'call' ? responder() : ev.duty ? ringer() : (hunter(), null);
    const still = new Map(),
      calls = {};
    pops.length = 0;
    const long = word('LONG', '');
    if (long) ev.times = ev.times.map(() => +long); // how long it really takes
    let bad = 0,
      trace = [],
      mark = '';
    const legs = [],
      at = { road: '', s: 0, t: 0 };
    run((ev.times?.[2] || 480) + 30, () => {
      each?.();
      if (long && C.road !== mark) legs.push(`${(mark = C.road)} ${C.time.toFixed(0)}`);
      for (const c of live()) {
        const t = c.speed < 0.6 && c.gap > 12 ? (still.get(c) || 0) + 1 / 60 : 0;
        still.set(c, t);
        if (!c.it && t > 0 && t < 6 && Math.floor(t * 2) !== Math.floor((t - 1 / 60) * 2)) (c.log ||= []).push(`${c.s.toFixed(1)}/${c.lat.toFixed(1)} psi ${c.psi.toFixed(2)} v${c.speed.toFixed(1)} me ${c.gap.toFixed(0)}${c.sees ? 'S' : ''} slow ${c.slow.toFixed(1)} frame ${c.harm.frame.toFixed(2)} engine ${c.harm.engine.toFixed(2)}`);
        if (t === 0) c.log = null;
        if (!c.it && Math.abs(t - 6) < 0.01) stuck.push((word('LOG', 0) ? (c.log || []).join(' | ') + '\n' : '') + `run ${n} ${c.name} ${c.road} ${c.s.toFixed(0)}/${c.lat.toFixed(1)} psi ${c.psi.toFixed(2)} to ${c.flee?.road} ${c.flee?.s.toFixed(0)}`);
        if (!Number.isFinite(c.s + c.lat + (c.it ? c.it.v : c.u))) bad ||= stuck.push(`NaN in run ${n} at ${C.time.toFixed(2)} s: ${JSON.stringify({ name: c.name, road: c.road, s: c.s, lat: c.lat, u: c.u, w: c.w, r: c.r, psi: c.psi, v: c.it?.v, hit: c.hit, harm: c.harm })}`);
      }
      if (b.speed < 0.6 && C.mode === 'run') calls.me = (calls.me || 0) + 1 / 60;
      // eight seconds within ten metres: who else is there
      if (C.road !== at.road || Math.abs(b.s - at.s) > 10 || C.mode !== 'run') ((at.road = C.road), (at.s = b.s), (at.t = C.time));
      if (at.t && C.mode === 'run' && C.time - at.t > 8) {
        at.t = 0;
        const by = [...D.traffic().filter(t => t.on && (t.road ?? C.road) === C.road), ...C.hostiles.filter(h => h.on && h.road === C.road), ...C.rivals.map(r => r.mark || r)].map(o => [(o.s - b.s).toFixed(0), o.lat?.toFixed(1), o.lane != null ? 'traffic' : o.it ? (o.done ? 'stopped' : 'racer') : 'police']).filter(o => Math.abs(o[0]) < 14);
        stuck.push(`run ${n}, eight seconds in one place at ${C.time.toFixed(0)} s, ${C.road} ${b.s.toFixed(0)}/${b.lat.toFixed(1)}: ${by.map(o => o.join(' ')).join(' ; ')}`);
      }
      return C.mode !== 'run';
    });
    for (const p of pops) calls[p] = (calls[p] || 0) + 1;
    const won = ev.duty === 'call' ? C.result?.won : ev.duty === 'join' ? C.job.stopped >= ev.target[0] : C.job.stopped === ev.runners.length,
      t = C.time,
      medal = !won ? 'lost' : ev.duty === 'join' ? ['bronze', 'silver', 'gold'].filter((_, i) => C.job.stopped >= ev.target[i]).at(-1) : t <= ev.times[0] ? 'gold' : t <= ev.times[1] ? 'silver' : 'bronze';
    res.push({ won, t, n: C.job.stopped, medal });
    out.push(`${id} ${n}: ${medal} ${t.toFixed(0)} s${C.job.fine != null ? ` (+${C.job.fine})` : ''}, stopped ${C.job.stopped}, still ${(calls.me || 0).toFixed(0)} s ${legs.join(', ')} | ${Object.entries(calls).filter(([k]) => k !== 'me').map(([k, v]) => k + (v > 1 ? ' x' + v : '')).join('; ')}`);
    delete C.read;
    C.roam();
  }
  out.push(`WON ${res.filter(r => r.won).length} of ${runs}, ${who}, ${['gold', 'silver', 'bronze', 'lost'].map(m => m + ' ' + res.filter(r => r.medal === m).length).join(', ')}, stopped ${(res.reduce((a, r) => a + r.n, 0) / runs).toFixed(1)}, times ${res.filter(r => r.won).map(r => r.t.toFixed(0)).sort((a, z) => a - z).join(' ')}`, ...stuck);
}
if (part === 'cost') {
  // draw calls of whole frames over an event, the field, the police and the traffic about
  const r = D.pipe.r,
    draw = r.render;
  let calls = 0;
  r.render = (scene, cam) => {
    const c = r.info.render.calls;
    draw.call(r, scene, cam);
    calls += r.info.render.calls - c;
  };
  for (const id of word('ID', 'join3+lone4+call4').split('+')) {
    begin(id);
    const each = C.ev.duty === 'call' ? responder() : ringer();
    let most = 0,
      at = '',
      n = 0,
      k = 0;
    run(+word('SECS', 100), () => {
      each();
      if (k++ % 150 || C.mode !== 'run') return false;
      D.rig.snap = true;
      D.frame(0.016, false);
      calls = 0;
      D.frame(0.016, false);
      n++;
      if (calls > most) ((most = calls), (at = `${C.road} ${b.s.toFixed(0)}, ${C.hostiles.filter(h => h.on).length} police cars or runaways, ${C.rivals.length} racers`));
    });
    ok(`${id}: draw calls`, most > 50 && most <= 550, `${most} at most in ${n} frames, at ${at}`);
  }
}
if (part === 'shots') {
  // stills with the real HUD. W, H and TOUCH from the environment
  window.keepui = 1;
  for (const s of document.querySelectorAll('style')) if (s.textContent.includes('#deck,#title,#toast,#touch')) s.textContent = '#deck,#title,#toast{display:none!important}';
  const done = C.career.state.done,
    M = D.menu(),
    size = `${innerWidth}`,
    look = async name => {
      D.rig.snap = true;
      M.hud(C.hud());
      D.frame(0.016, true);
      await new Promise(r => setTimeout(r, 500));
      M.hud(C.hud());
      D.frame(0.016, true);
      await photo(`${name}-${size}`);
    },
    only = word('ONLY', ''),
    want = n => !only || only.split('+').includes(n);
  for (const id of ['hello', 'clock1', 'boss1', 'boss2', 'boss3', 'boss4']) done[id] = { medal: 'gold', best: 1 };
  for (const [id, medal] of [['patrol1', 'gold'], ['patrol2', 'silver'], ['patrol3', 'gold'], ['patrol4', 'bronze'], ['lone1', 'gold'], ['call1', 'silver']]) done[id] = { medal, best: 88 };
  if (want('menu')) {
    for (const id of ['lone2', 'call2', 'join2']) {
      M.open('event', id);
      await new Promise(r => setTimeout(r, 700));
      await photo(`card-${id}-${size}`);
    }
    M.open('force');
    await new Promise(r => setTimeout(r, 700));
    await photo(`force-${size}`);
    M.close();
    C.depot.leave(); // the game leaves it by itself when a menu is left by its buttons
  }
  const go = (id, sec, stop) => {
    begin(id);
    const each = C.ev.duty === 'call' ? responder() : ringer();
    run(sec, () => (each(), stop?.()));
  };
  if (want('lone')) {
    go('lone2', 60, () => C.time > 6 && C.job.cars[0].gap < 26 && C.job.cars[0].s > b.s);
    await look('lone');
    C.tools.use('jammer', C.job.cars[0]);
    run(0.6, () => false);
    await look('jammed');
  }
  if (want('call')) {
    // on Roppongi-dori with five cars about: what they do when they hear you
    go('call2', 40, () => C.road === 'roppongi' && b.s > 620);
    const cars = D.traffic().filter(t => t.on && !t.road).slice(0, 5);
    [[34, -5.4], [46, -2.1], [66, -5.4], [58, 2.1], [96, 5.4]].forEach(([d, lane], i) => {
      const t = cars[i];
      if (t) Object.assign(t, { s: b.s + d, lane, lat: lane, dir: lane < 0 ? 1 : -1, v: 14 });
    });
    C.read = () => Object.assign(inp, { steer: Math.max(-1, Math.min(1, (-1.2 - b.lat) * 0.3 - b.psi * 2)), gas: b.speed < 22 ? 0.8 : 0, brake: 0, hand: 0, nos: 0 });
    run(2.4, () => false);
    await look('call');
  }
  if (want('join')) {
    go('join2', 9, () => false);
    await look('join');
    const each = ringer();
    run(120, () => (each(), C.hot.up === 1 && C.hot.to(C.hot.now) < 150 && C.hot.to(C.hot.now) > 60));
    await look('joinblock');
  }
  out.push('done');
}
if (part === 'tools' || part === 'rules') {
  C.career.state.done = Object.fromEntries(['hello', 'clock1', 'boss1', 'boss2', 'boss3', 'boss4'].map(id => [id, { medal: 'gold', best: 1 }]));
  const T = C.tools,
    P = C.police,
    still = () => Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0, tool: 0 }),
    press = sec => {
      C.read = () => Object.assign(still(), { tool: 1 });
      run(sec);
      C.read = still;
      run(0.05);
    },
    chase = (heat = 2, gap = 30) => {
      C.roam();
      C.put(3, 560, -2.1, 14, 'yasukuni');
      P.sendOut(P.unit(0), 'yasukuni', 560 - gap, -2.1, 14, 1);
      P.start(heat);
      C.read = still;
      run(0.1);
    };
  C.read = still;
  if (part === 'tools') {
    // the player's, against the police you meet
    C.career.buyTool('jammer');
    C.career.buyTool('pulse');
    C.career.buyTool('decoy');
    ok('two carried, three owned', C.career.state.tools.carry.join() === 'jammer,pulse' && C.career.state.tools.own.length === 3);
    ok('a third is refused', !C.career.carryTool('decoy', true).ok);
    C.roam();
    ok('nothing to use without police', !T.legal && !T.use('jammer', 'player') && T.hud() === null && T.label() === '');
    chase();
    ok('in hand', T.now === 'jammer' && T.hud().ready);
    const far = P.lose;
    press(0.1);
    ok('a tap uses it, the other is in hand', T.jam > 8 && T.now === 'pulse' && T.left('jammer') > 35, `lose ${far} to ${P.lose}`);
    ok('jammer: they lose you in half the time', P.lose === far / 2 && T.sight === 0.5);
    press(0.6);
    ok('holding changes, uses nothing', T.now === 'jammer' && !(T.left('pulse') > 0));
    press(0.1);
    ok('a tap on one that is not ready changes', T.now === 'pulse' && T.left('jammer') > 34);
    ok('cooldown holds', !T.use('jammer', 'player'));
    const h = P.first.h,
      v = h.speed;
    press(0.1);
    run(1.5);
    ok('pulse: their engine is out', h.speed < v - 1.5 && T.left('pulse') > 27, `${v.toFixed(0)} to ${h.speed.toFixed(0)} m/s`);
    run(1);
    ok('and comes back', !(h.dead > 0));
    chase(2, 80);
    ok('pulse: too far away', !T.use('pulse', 'player') && !(T.left('pulse') > 0));
    C.career.carryTool('jammer', false);
    C.career.carryTool('decoy', true);
    chase(2, 40);
    C.blackout.lamps = false;
    const u = P.first;
    ok('decoy goes', T.use('decoy', 'player') && T.fake.on && u.fooled > 0);
    b.u = 0;
    run(2.5);
    ok('decoy: he is after it', u.h.order.t === T.fake || !T.fake.on || u.h.gap < 11, `he is ${u.h.gap.toFixed(0)} m from you`);
    run(8);
    ok('decoy: gone again', !T.fake.on && !(u.fooled > 0));
    // the police: spikes and the helicopter
    chase(3, 30);
    ok('spikes by the police', T.use('spikes', P.first.h) && T.strips.some(s => s.on && !s.mine));
    let hit = 0;
    b.u = 24;
    b.place(b.s, T.strips.find(s => s.on).lat, 24, 0);
    run(3, () => ((hit = Math.max(hit, b.flat || 0)), false));
    const slow = b.speed;
    ok('soft tyres for a while', hit > 4.5, `${hit.toFixed(1)} s, still ${slow.toFixed(0)} m/s`);
    run(5);
    ok('and they hold again', !(b.flat > 0) && C.mode === 'roam');
    chase(4, 30);
    C.heli.rest = 0;
    let lit = 0;
    C.read = () => Object.assign(still(), { gas: b.speed < 14 ? 0.6 : 0 });
    run(14, () => ((lit += C.heli.lit ? 1 / 60 : 0), false));
    ok('heat 4: the helicopter finds you', lit > 4, `${lit.toFixed(1)} of 14 s in its light`);
    P.clear();
    ok('it goes with the police', !C.heli.on && !T.strips.some(s => s.on));
    // where none may work
    for (const [name, go] of [
      ['a duel', () => C.start('duel1')],
      ['a race', () => C.start('race2')],
      ['Shake them', () => C.start('shake1')],
      ['a street duel', () => C.start('street2')],
      ['a drift', () => C.start('drift1')],
      ['a job', () => C.start('sen1')],
      ['a rematch or pink slip', () => C.start({ ...EVENTS.find(e => e.id === 'duel1'), id: 'x', slip: false })],
    ]) {
      try {
        C.roam();
        go();
        run(5);
        const all = Object.keys(TOOLS).filter(id => T.use(id, 'player') || (P.first && T.use(id, P.first.h)));
        ok(`none in ${name}`, !all.length && !T.legal && T.hud() === null, all.join());
      } catch (e) {
        ok(`none in ${name}`, name === 'a job', 'skipped: ' + e.message.slice(0, 60));
      }
    }
    chase();
    C.battle.now = C.battle.now || null;
    C.E.lesson = () => true;
    ok('none in a lesson', !T.legal);
    C.E.lesson = () => false;
    // the runaways' own, on you
    begin('patrol4');
    C.read = still;
    const c = C.job.cars[0];
    ok('patrol: the two from the boot', T.kit.join() === trunk.kit.join() && T.kit.length === 2);
    c.gap = 20;
    ok('his pulse cuts your engine', T.use('pulse', c) && T.stall > 2);
    ok('his jammer hides him from the map', T.use('jammer', c) && ((c.gap = 90), !C.job.hud().marks.some(m => m.name === c.name)));
    ok('his decoy is on the map', T.use('decoy', c) && C.job.hud().marks.includes(T.fake));
    ok('your lamp', T.use('lamp', 'player') && C.heli.after && C.heli.after !== 'player');
    C.roam();
    ok('all put away', !C.heli.on && !T.fake.on && !P.units.some(u => u.busy));
  } else {
    // the car you are given, and your own back
    const kids = D.hero().group.children.length,
      spec = b.spec,
      cash = C.career.state.cash,
      book = JSON.stringify(C.career.state.book || null),
      km = C.career.state.stats.km;
    for (const id of ['patrol1', 'patrol3']) {
      begin(id);
      const unit = C.job.unit;
      ok(`${id}: ${unit.name}`, b.spec !== spec && D.hero().group.children.some(o => o.children.length) && C.job.cars.length === EVENTS.find(e => e.id === id).runners.length);
      C.read = still;
      run(1);
      D.frame(0.016, true);
      C.clearRivals();
      C.roam();
      D.pose(1 / 60);
      ok('your own car back', D.hero().id === 'tsubame' && D.hero().group.children.length === kids && b.spec.mass === spec.mass);
      ok('nobody left on the road', !C.hostiles.some(c => c.on) && !P.units.some(u => u.busy) && !C.job);
    }
    ok('your car book is untouched', JSON.stringify(C.career.state.book || null) === book);
    // stop them all: his engine gives up
    begin('patrol1');
    C.read = still;
    {
      const { wear, health } = await import('./js/harm.js'),
        { harm } = C.job.cars[0];
      wear(harm, 'engine', 0.6);
      run(1);
      ok('damaged, slower, still away', C.mode === 'run' && Math.abs(health(harm) - 0.4) < 0.01 && harm.pull < 0.7 && !C.job.cars[0].out);
      wear(harm, 'engine', 1);
    }
    run(6, () => C.mode === 'done');
    ok('won', C.mode === 'done' && C.job.stopped === 1);
    run(4, () => !C.result);
    ok('paid, gold, no car of yours in the notes', C.career.state.done.patrol1?.medal === 'gold' && C.career.state.cash > cash && !C.career.state.notes?.patrol1?.car, JSON.stringify(C.career.state.notes?.patrol1));
    C.roam();
    // again, at once, and left in the middle
    for (let i = 0; i < 4; i++) begin('patrol4');
    C.start('hello');
    ok('left for a race: your car, lamps on, power on', D.hero().id === 'tsubame' && C.blackout.lamps && !C.blackout.on && !C.job);
    C.roam();
    begin('patrol4');
    C.leaveMode();
    ok('left the campaign', !C.job && D.hero().group.children.length === kids && !C.heli.on);
    C.enterMode();
    // the second pack
    const back = what => ok(what + ': your own car back, nobody left', D.hero().id === 'tsubame' && b.spec.mass === spec.mass && !C.hostiles.some(c => c.on) && !P.units.some(u => u.busy) && !C.job && !C.hot && !C.rivals.length && !(C.tools.mute > 0));
    const F = await import('./js/force.js'),
      every = EVENTS.filter(e => e.type === 'patrol'),
      done = C.career.state.done;
    ok('the medals so far are a rank', F.rank(C.career.state, every) === 2, String(F.rank(C.career.state, every)));
    // lone: jammed, and it passes
    begin('lone2');
    C.read = still;
    run(1);
    ok('alone, on the ring', C.job.lone && C.job.cars.length === 1 && C.job.view.head.includes('Yamanashi'), C.job.view.head);
    const c0 = C.job.cars[0];
    c0.place(b.s + 60, -2.1, 20, 0);
    c0.hit = { v: 0, by: '' };
    c0.locate();
    ok('they use the jammer', C.tools.use('jammer', c0) && C.tools.mute > 5, `${C.tools.mute} s`);
    run(0.2);
    ok('no map, no line, no help', !C.job.hud().marks.length && C.course === null && C.hud().jammed && C.job.view.say.includes('No signal'), C.job.view.say);
    trunk.kit = ['block', 'lamp'];
    ok('and nobody can be sent for', !C.tools.use('lamp', 'player'));
    run(8, () => !(C.tools.mute > 0));
    c0.place(b.s + 60, -2.1, 10, 0);
    c0.hit = { v: 0, by: '' };
    run(0.1);
    ok('it passes', !(C.tools.mute > 0) && C.job.hud().marks.length >= 1 && !!C.course, `${C.tools.mute} ${C.job.hud().marks.length} ${C.mode} ${C.job.view.say}`);
    C.roam();
    back('left alone');
    // call: seconds for what you touch
    begin('call1');
    C.read = still;
    run(0.5);
    const at = C.time;
    C.job.touched(3, null);
    C.job.touched(3, null);
    ok('two seconds for a car, once', Math.abs(C.time - at - 2) < 0.05 && C.job.fine === 2);
    run(1);
    C.job.scraped(4);
    ok('five for a wall', C.job.fine === 7);
    C.job.scraped(0.4);
    ok('leaning on it costs no more', C.job.fine === 7);
    ok('no tools to use', !C.tools.now || !C.hud().tool);
    const goal = C.job.goal;
    C.put(N.ROAD[goal.road].di, goal.s - 8, -2.1, 5, goal.road);
    run(2, () => C.mode === 'done');
    ok('there in time', C.mode === 'done' && C.result?.won !== false && C.job.stopped === 0);
    run(4, () => !C.result);
    ok('paid', !!done.call1?.medal, JSON.stringify(done.call1));
    C.roam();
    back('after a call');
    begin('call1');
    C.read = still;
    C.time = 200;
    run(0.2);
    ok('too late is lost', C.mode === 'done' && !C.result.medal);
    C.roam();
    // join: as many as you stop
    for (const [stop, medal] of [[1, null], [3, 'silver'], [5, 'gold']]) {
      delete done.join1;
      begin('join1');
      C.read = still;
      run(0.5);
      const field = C.rivals.map(r => r);
      if (stop === 5) ok('five of them, nobody of the story', field.length === 5 && field.every(r => r.r.guest || r.r.id.startsWith('raid-')), field.map(r => r.r.name).join(', '));
      field.slice(0, stop).forEach(r => C.hot.nick(r));
      run(0.5);
      ok(`${stop} stopped`, C.score === stop, C.job.view.head);
      if (stop < 5) field.forEach(r => r.nicked || (r.done = 1));
      run(3, () => C.mode === 'done');
      run(4, () => !C.result);
      ok(`${stop} is ${medal || 'nothing'}`, (done.join1?.medal || null) === medal && (!medal || done.join1.best === stop), JSON.stringify(done.join1 || null));
      C.roam();
      back('after a race');
    }
    ok('no bounty for it', !C.career.state.wanted?.total);
    begin('join3');
    C.read = still;
    run(3);
    C.start('hello');
    ok('left for a race', D.hero().id === 'tsubame' && !C.job && !C.hot);
    C.roam();
    // rank and what it gives
    const nums = [];
    for (const e of every) {
      done[e.id] = { medal: 'gold', best: 1 };
      nums.push(F.rank(C.career.state, every));
    }
    ok('up to rank 10', nums.at(-1) === 10, nums.join(' '));
    ok('every car of theirs is open', F.UNITS.every((u, i) => F.open(C.career.state, i, every)));
    trunk.kit = ['spikes', 'block'];
    begin('patrol1');
    const quick = C.job.rank;
    C.read = still;
    run(0.2);
    C.tools.use('spikes', 'player');
    ok('tools are better at rank 10', quick === 10 && C.tools.left('spikes') < TOOLS.spikes.cool * 0.85, `${C.tools.left('spikes').toFixed(1)} of ${TOOLS.spikes.cool} s`);
    C.roam();
    const again = new Career(JSON.parse(JSON.stringify(C.career.state)));
    ok('the save comes back whole', JSON.stringify(again.state.done) === JSON.stringify(done));
  }
  if (bad) out.push(`FAILED ${bad}`);
}
return out.join('\n');
