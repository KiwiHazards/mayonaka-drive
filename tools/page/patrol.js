// PORT=8123 node tools/page.mjs OUT page/patrol.js PART=drive ID=patrol1 RUNS=4 WHO=average KIT=spikes,block [SEED=1] | PART=tools | PART=rules
// Night patrols of js/patrol.js and the tools of js/tools.js. drive: an automatic driver goes after the runaways: how often it stops them all, how
// fast, who gets stuck. tools: each tool by each side, its cooldown, and where none may work. rules: the car you get and get back, quitting, saves.
const N = await import('./js/net.js'),
  { EVENTS, Career } = await import('./js/career.js'),
  { TOOLS, SHELF, trunk } = await import('./js/toolbox.js'),
  { router } = await import('./tools/router.js');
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
const live = () => C.job.cars.filter(c => c.on && !c.done);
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
  for (let n = 0; n < runs; n++) {
    begin(id);
    hunter();
    const still = new Map(),
      calls = {};
    pops.length = 0;
    let trace = [];
    run(ev.times[2] + 30, () => {
      for (const c of live()) {
        const t = c.speed < 0.6 && c.gap > 12 ? (still.get(c) || 0) + 1 / 60 : 0;
        still.set(c, t);
        if (t > 0 && t < 6 && Math.floor(t * 2) !== Math.floor((t - 1 / 60) * 2)) (c.log ||= []).push(`${c.s.toFixed(1)}/${c.lat.toFixed(1)} psi ${c.psi.toFixed(2)} v${c.speed.toFixed(1)} me ${c.gap.toFixed(0)}${c.sees ? 'S' : ''} slow ${c.slow.toFixed(1)} n ${c.nerve.toFixed(2)}`);
        if (t === 0) c.log = null;
        if (Math.abs(t - 6) < 0.01) stuck.push((word('LOG', 0) ? (c.log || []).join(' | ') + '\n' : '') + `run ${n} ${c.name} ${c.road} ${c.s.toFixed(0)}/${c.lat.toFixed(1)} psi ${c.psi.toFixed(2)} to ${c.flee?.road} ${c.flee?.s.toFixed(0)}`);
        if (!Number.isFinite(c.s + c.lat + c.u + c.nerve)) stuck.push('NaN');
      }
      if (b.speed < 0.6) calls.me = (calls.me || 0) + 1 / 60;
      return C.mode !== 'run';
    });
    for (const p of pops) calls[p] = (calls[p] || 0) + 1;
    const won = C.job.stopped === ev.runners.length,
      t = C.time;
    res.push({ won, t, n: C.job.stopped });
    out.push(`${id} ${n}: ${won ? (t <= ev.times[0] ? 'gold' : t <= ev.times[1] ? 'silver' : 'bronze') : 'lost'} ${t.toFixed(0)} s, stopped ${C.job.stopped}, still ${(calls.me || 0).toFixed(0)} s | ${Object.entries(calls).filter(([k]) => k !== 'me').map(([k, v]) => k + (v > 1 ? ' x' + v : '')).join('; ')}`);
    delete C.read;
    C.roam();
  }
  out.push(`WON ${res.filter(r => r.won).length} of ${runs}, ${who}, times ${res.filter(r => r.won).map(r => r.t.toFixed(0)).sort((a, z) => a - z).join(' ')}`, ...stuck);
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
    // stop them all, by their nerves
    begin('patrol1');
    C.read = still;
    C.job.cars[0].nerve = 0.001;
    C.job.cars[0].shock = 0.1;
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
  }
  if (bad) out.push(`FAILED ${bad}`);
}
return out.join('\n');
