// PORT=8166 node tools/page.mjs tools/out/pr page/pursuitrace.js PART=rate ONLY=all PACES=[0.9] RUNS=4 SEED=1 TIGHT=0 POLICE=1 STRENGTH=0
// Hot pursuit races in the game (js/hotrace.js), with the automatic driver of tools/racer.js (0.9 is average, 1 good, 0.8 poor).
// rate: each event RUNS times at each pace: place, caught or not, time, racers stopped, blocks passed without a touch, takes
//   the wide gap (and its spikes) unless TIGHT=1. No car may be inside another for longer than a step.
// rules: every way one can end, a rival caught, a rival through a gap and one who is not, you through each gap, tools,
//   medals and pay, the save, a rewind.
// shots: stills with the real HUD (also with TOUCH=1 W=390 H=844: nothing may lie over the middle of the road).
// cost: draw calls of the heaviest frame against 550. trace: one race written down every two seconds.
// The other arguments must be given every time, as in the line above: their names are replaced in this file.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js'),
  H = await import('./js/hotrace.js');
window.D_ = D;
eval(RACER);
let seed = 1;
const real = Math.random;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
const c = C.career,
  b = C.body,
  out = [],
  dt = 1 / 60,
  pops = [],
  notes = [];
let stood = 0, // seconds the driver has been at a stand
  back = 0, // seconds of reversing left
  bad = 0,
  plain = 0; // the deepest two racers, or a racer and traffic, lie in each other: as in any loop race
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
let res = null;
C.E.showResults = (e, r) => (res = r);
C.police.on = false;
c.state.nights = { off: true };
C.takedown.set(false); // no slow shots: they take the clock
C.battle.update = (f => d => C.battle.on && f(d))(C.battle.update.bind(C.battle)); // no rivals strolling in
for (const e of EVENTS) if (e.boss) c.state.done[e.id] = { medal: 'gold', best: 0 };
const CAR = { 1: 'tsubame', 2: 'royale', 3: 'kagero', 4: 'suisei', 5: 'raiden' },
  HOT = EVENTS.filter(e => e.type === 'pursuit'),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet || 0 }),
  begin = id => {
    C.roam();
    delete C.read;
    const ev = EVENTS.find(e => e.id === id);
    c.state.current = CAR[ev.chapter];
    res = null;
    pops.length = 0;
    const was = ev.skills;
    if (STRENGTH && was) ev.skills = Object.fromEntries(Object.entries(was).map(([who, n]) => [who, n + STRENGTH])); // a stronger or weaker field, to find the balance
    C.start(id);
    ev.skills = was;
    C._rc = null;
    if (!POLICE && C.hot) C.hot.joinAt = 1e9; // the same field without them, to compare
    return ev;
  },
  /**
   * One step with the automatic driver. It hears the radio: from the call on it makes for the gap.
   * With spikes it takes the wide gap and its strip, or with tight the narrow one, slower
   */
  drive = (pace, tight) => {
    S.t += dt;
    const h = C.hot,
      B = h?.blocksAt[h.k.bi],
      L = B && h.k.bs && H.layout(B.side, B.half, C.ev.hot.spikes),
      near = B && h.k.bs === 2 && B.at - C.gone < 330 && B.at - C.gone > -5,
      aim = near ? (L.strip && !tight ? L.strip.lat : L.gap) : null,
      narrow = near && L.strip && tight;
    racer(C, S, { prof, k: pace, wait: pace < 0.85 ? 0.45 : pace > 0.95 ? 0.1 : 0.22, still: true, lane: near ? () => aim : null });
    // tools/racer.js has no reverse gear: nose against a car that stands it would wait for ever. A person backs out
    if (C.mode === 'run' && C.time > 4 && b.speed < 1.2 && back <= 0) {
      if ((stood += dt) > 1.2) ((back = 1.5), (stood = 0));
    } else if (b.speed > 3) stood = 0;
    if (back > 0) {
      back -= dt;
      const i = C.read(),
        turn = Math.sign((C._rc?.to ?? 0) - b.lat) || 1;
      Object.assign(i, { gas: 0, brake: 1, steer: -turn * 0.7 });
      C.read = () => i;
    }
    if (narrow && B.at - C.gone < 120) {
      // the driver's own steering, slower for a gap of three metres
      const i = C.read();
      if (b.speed > 27) ((i.gas = 0), (i.brake = b.speed > 30 ? 1 : 0));
      C.read = () => i;
    }
    C.update(dt);
  },
  /** How deep two boxes along the road lie in each other, 0 when they do not */
  deep = (s1, l1, len1, w1, s2, l2, len2, w2) => Math.max(0, Math.min((len1 + len2) / 2 - Math.abs(s1 - s2), (w1 + w2) / 2 - Math.abs(l1 - l2))),
  /** The worst overlap among rivals, police and traffic this step */
  inside = () => {
    let worst = 0;
    const all = C.rivals.filter(r => Math.abs(r.lat) < 20 && r.o.group.visible),
      list = all.map(r => [C.local(r.g), r.lat, r.len, r.wid]),
      ours = all.map(r => !!(r.cop || r.bust)); // a police car or a racer it has stopped: what this build added
    plain = 0;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const d = deep(...list[i], ...list[j]);
        if (ours[i] || ours[j]) worst = Math.max(worst, d);
        else plain = Math.max(plain, d);
      }
      for (const t of C.E.traffic)
        if (t.on) {
          const d = deep(...list[i], t.s, t.lat, t.body ?? t.len, t.wid || 1.8);
          if (ours[i]) worst = Math.max(worst, d);
          else plain = Math.max(plain, d);
        }
    }
    return worst;
  },
  /** Who lies in whom, for the notes */
  who = () => {
    const list = [
      ...C.rivals.filter(r => Math.abs(r.lat) < 20 && r.o.group.visible).map(r => [C.local(r.g), r.lat, r.len, r.wid, r.cop ? 'unit' + r.cop + '/' + r.duty : r.r.id + (r.bust ? ' (stopped)' : ''), r.v]),
      ...C.E.traffic.filter(t => t.on).map(t => [t.s, t.lat, t.body ?? t.len, t.wid || 1.8, 'traffic', t.v]),
    ];
    let best = '',
      top = 0;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const mine = x => /^unit|stopped/.test(x[4]),
          d = mine(list[i]) || mine(list[j]) ? deep(...list[i].slice(0, 4), ...list[j].slice(0, 4)) : 0;
        if (d > top) ((top = d), (best = `${list[i][4]} (${list[i][5].toFixed(0)} m/s, s ${list[i][0].toFixed(1)}, lat ${list[i][1].toFixed(1)}) in ${list[j][4]} (${list[j][5].toFixed(0)} m/s, s ${list[j][0].toFixed(1)}, lat ${list[j][1].toFixed(1)}) me at ${b.s.toFixed(0)} in ${S.di} by ${d.toFixed(2)} m`));
      }
    return best;
  },
  /** A whole race. Returns what happened */
  race = (id, pace, tight, watch) => {
    const ev = begin(id);
    let steps = 0,
      stuck = 0,
      in1 = 0,
      inLong = 0,
      racers = 0,
      worst = 0;
    const lim = (ev.laps ? ev.laps * C.loop : ev.dist) / 12 + 120; // seconds: a crawl would still get there
    while (!res && steps < lim * 60) {
      drive(pace, tight);
      steps++;
      if (C.mode === 'run') {
        const d = inside();
        worst = Math.max(worst, d);
        racers = Math.max(racers, plain);
        if (d > 0.5) {
          in1++;
          if (in1 === 31) notes.push(`${id} ${C.time.toFixed(0)}s: ${who()}`);
        }
        else in1 = 0;
        if (in1 > 30) inLong++;
        if (b.speed < 1 && C.time > 5) stuck++;
      }
      watch?.(steps);
    }
    const h = C.hot,
      k = h?.k || {};
    return {
      id,
      pace,
      place: res?.place,
      caught: res?.why === 'Pulled over',
      where:
        res?.why === 'Pulled over'
          ? (h.blocksAt[k.bi] && k.bs && Math.abs(h.blocksAt[k.bi].at - C.gone) < 25 ? ' at a block' : ' on the road') +
            (b.touched > 0 || Math.abs(b.lat) > 6.3 ? ', at a wall' : '') +
            ` (${h.units
              .filter(u => u.duty && Math.abs(u.gone - C.gone) < 20)
              .map(u => 'unit ' + (u.gone - C.gone).toFixed(0) + '/' + (u.lat - b.lat).toFixed(1))
              .join(', ')}; traffic ${C.E.traffic
              .filter(t => t.on && Math.abs(t.s - b.s) < 12)
              .map(t => (t.s - b.s).toFixed(0) + '/' + (t.lat - b.lat).toFixed(1))
              .join(', ')})`
          : '',
      medal: res?.medal || '',
      time: Math.round(C.time),
      busts: h ? h.racers.filter(q => q.bust).length : 0,
      of: h?.racers.length,
      blocks: k.blocks,
      nBlocks: h?.blocksAt.length,
      out: k.out,
      heat: k.heat,
      stuck: Math.round(stuck / 60),
      worst: +worst.toFixed(2),
      racers: +racers.toFixed(2),
      inLong,
      flat: pops.filter(p => /Soft tyres/.test(p)).length,
      bounty: res?.bounty?.b || 0,
      behind: Math.round(Math.max(0, ...C.rivals.filter(q => !q.cop && !q.bust).map(q => q.gone - C.gone))),
      end: res ? '' : 'NOT ENDED',
    };
  };

if ('PART' === 'rate') {
  const ids = 'ONLY' === 'all' ? HOT.map(e => e.id) : 'ONLY'.split(',');
  for (const id of ids)
    for (const pace of PACES) {
      const rows = [];
      for (let n = 0; n < RUNS; n++) {
        seed = SEED * 7919 + n * 131 + 17;
        // the gap is on another side each time the event has been driven
        c.state.notes = { [id]: { n: n + SEED } };
        rows.push(race(id, pace, TIGHT));
      }
      const pod = rows.filter(r => r.place <= 3 && !r.caught).length,
        won = rows.filter(r => r.place === 1 && !r.caught).length,
        caught = rows.filter(r => r.caught).length;
      out.push(
        `${id} pace ${pace}: podium ${pod}/${rows.length}, first ${won}, caught ${caught} | ` +
          rows
            .map(
              r =>
                `${r.caught ? 'caught' + r.where : r.place + '.'} ${r.time}s ${r.behind}m stopped ${r.busts}/${r.of} blocks ${r.blocks}/${r.nBlocks} out ${r.out} heat ${r.heat}` +
                `${r.flat ? ' spikes ' + r.flat : ''}${r.stuck > 3 ? ' still ' + r.stuck + 's' : ''}${r.inLong ? ' INSIDE ' + r.worst : ''}${r.end}`,
            )
            .join(' ; '),
      );
      ok(!rows.some(r => r.end), `${id} ${pace}: every race ended`);
      ok(
        !rows.some(r => r.inLong),
        `${id} ${pace}: no police car or stopped racer in another car for half a second (deepest for a moment ${Math.max(...rows.map(r => r.worst))} m; racers among themselves and in traffic, as in any loop race: ${Math.max(...rows.map(r => r.racers))} m)`,
      );
    }
}
/** The car put `by` metres on along the road, and the distance driven with it (a jump is not counted by itself) */
const jump = (by, lat, v) => {
  b.place(b.s + by, lat, v);
  C.gone += by;
  C.lastG = C.G(S.di, b.s);
  C.sync(0);
};
if ('PART' === 'rules') {
  const until = (f, sec, pace = 0.9, tight = 0) => {
      let n = 0;
      while (!f() && !res && n++ < sec * 60) drive(pace, tight);
      return !!f();
    },
    /** A step with fixed pedals */
    hold = (sec, gas = 0, brake = 0, steer = 0) => {
      for (let n = 0; n < sec * 60 && !res; n++) {
        S.t += dt;
        C.read = () => Object.assign(C.inp, { gas, brake, steer, hand: 0, nos: 0, up: 0, down: 0 });
        C.update(dt);
      }
      delete C.read;
    },
    /** Everybody else out of the way, so that one thing is tried at a time */
    alone = () => {
      C.ev = { ...C.ev, traffic: 0 };
      C.clearTraffic();
    },
    put = (r, ahead, lat, v) => ((r.gone = C.gone + ahead), (r.g = (((C.g0 + r.gone) % C.loop) + C.loop) % C.loop), (r.lat = r.to = lat), (r.v = v), (r.vl = 0)),
    chasers = () => C.hot.units.filter(u => u.duty === 1),
    /** An event begun, and the countdown over */
    go = id => {
      const e = begin(id);
      for (let n = 0; C.mode === 'grid' && n < 1500; n++) hold(dt, 0);
      return e;
    },
    cash0 = () => c.state.cash;
  let h, ev;

  // ---------- the start, the police joining from behind
  c.state.notes = {};
  seed = 5;
  ev = go('hot1');
  h = C.hot;
  ok(
    h && h.units.length === 4 && h.units.every(u => !u.duty && Math.abs(u.lat) > 1e5),
    `hot1: its police cars are on the list from the start, none on the road (${h.units.map(u => u.duty + '/' + u.lat.toFixed(0)).join(' ')})`,
  );
  ok(C.hud().of === 5 && C.hud().police == null, `the field is five, the police do not count: of ${C.hud().of}`);
  ok(!C.tools.legal && C.police.state === 'calm', 'no tools before they come; the free roam police stay calm');
  until(() => h.k.live, 60);
  const lead = Math.max(C.gone, ...h.racers.map(q => q.gone));
  ok(h.k.live && lead >= 700 && lead < 730, `they join when the first car is ${lead.toFixed(0)} m on (700)`);
  ok(pops.some(p => /Police/.test(p)) && C.police.wire.on, 'you are told, and the chase is on the wire');
  const u0 = chasers()[0];
  ok(u0 && u0.gone < C.gone - 100 && u0.lit, `one comes up from ${(C.gone - u0.gone).toFixed(0)} m behind you, lamps on`);
  ok(C.tools.legal && C.police.state === 'calm', 'tools may be used from now on');
  ok(C.hud().police?.text === 'Hot pursuit' && C.hud().police.heat === 1, `the HUD: ${JSON.stringify(C.hud().police)}`);
  ok(C.rewind.why() === null && C.rewind.uses === 3, `rewind is allowed, ${C.rewind.uses} times`);

  // ---------- a unit picks the nearest racer, you or a rival
  alone();
  h.racers.forEach((q, i) => put(q, 300 + i * 40, -2.1, 40));
  put(u0, -40, -5.4, 40);
  u0.pick = 0;
  u0.fool = 0;
  hold(0.2, 1);
  ok(u0.mark === -1, `nobody else near: it goes for you (${u0.mark})`);
  put(h.racers[2], 30, 2.1, 40);
  u0.pick = 0;
  hold(0.2, 1);
  ok(u0.mark === 2, `a rival 30 m ahead of you and you both in reach: it goes for the rival (${u0.mark}); they would sooner take somebody else within ${ev.hot.shy} m`);
  C.tools.jam = 5;
  put(h.racers[2], 900, 2.1, 40);
  u0.pick = 0;
  hold(0.2, 1);
  ok(u0.mark !== -1, `a jammer on: it does not pick you (${u0.mark})`);
  C.tools.jam = 0;

  // ---------- a rival caught: boxed by a unit until it pulls over. Never a boss
  const q = h.racers[3];
  put(q, 60, -2.1, 36);
  put(u0, 55, -5.0, 36);
  u0.mark = 3;
  q.nab = 99;
  const n0 = h.racers.filter(x => !x.bust).length;
  hold(0.1, 1);
  ok(q.bust === 1 && u0.duty === 5 && pops.some(p => /pulled over\. 3 of them left/.test(p)), `${q.r.name} is pulled over: "${pops.findLast(p => /pulled over/.test(p))}"`);
  hold(6, 0.3);
  // nose to tail they still creep for a while: 0.4 to 0.9 m/s after six seconds, by what else is on the road; under 0.5 after eight
  ok(q.v < 1 && q.lat < -6 && u0.v < 1 && Math.abs(u0.gone - q.gone) < 16, `stands at the kerb (lat ${q.lat.toFixed(1)}), the police car ${Math.abs(u0.gone - q.gone).toFixed(0)} m from them`);
  ok(h.racers.filter(x => !x.bust).length === n0 - 1 && /^Block \d+ m, gap (left|middle|right)$|^3 of 4 rivals left$/.test(C.hud().police.sub), `the HUD says: ${C.hud().police.sub}`);
  const was = { g: q.gone };
  hold(3, 1);
  ok(Math.abs(q.gone - was.g) < 1, 'and stays there: out for good');
  ok(h.k.busts === 1 && ev.hot.busts === 1, 'this event lets the police stop one racer by themselves');
  h.racers[0].nab = 99;
  hold(0.2, 1);
  ok(!h.racers[0].bust, 'so a second one is not stopped');
  C.roam();

  seed = 6;
  ev = go('hot3');
  h = C.hot;
  h.joinAt = 0;
  hold(3.5, 1);
  alone();
  const boss = h.racers.find(x => x.r.id === 'kaoru'),
    u1 = chasers()[0];
  put(boss, 60, -2.1, 36);
  put(u1, 56, -5.0, 36);
  boss.nab = 99;
  boss.kit = 0;
  hold(0.5, 1);
  ok(!boss.bust && boss.nab <= 3, `hot3: Kaoru is a boss and is never pulled over (pressure kept at ${boss.nab.toFixed(1)})`);
  // the rival's tool: once, on the police, never on you
  boss.kit = 1;
  boss.nab = 2.5;
  put(u1, 58, -5.0, 36);
  u1.mark = h.racers.indexOf(boss);
  u1.dead = 0;
  pops.length = 0;
  const flat0 = b.flat || 0;
  until(() => !boss.kit, 8);
  ok(!boss.kit && u1.dead > 0 && pops.some(p => /Kaoru used a/.test(p)), `Kaoru's tool: "${pops.find(p => /used a/.test(p))}", the police car rolls for ${u1.dead.toFixed(1)} s`);
  ok((b.flat || 0) === flat0 && !(C.tools.stall > 0), 'nothing of it reaches you');
  boss.nab = 2.9;
  hold(1, 1);
  ok(!boss.kit, 'and it is used once');
  // a takedown of a police car
  const u2 = chasers().find(x => !(x.dead > 0)) || u1;
  u2.dead = 0;
  put(u2, 4, b.lat + 2.2, b.speed);
  const outs = h.k.out;
  ((u2.push = 2), (u2.shove = 2), C.takedown.struck(u2, 20, 20));
  hold(0.2, 1);
  ok(u2.duty === 4 && h.k.out === outs + 1, `a police car shoved out is out: duty ${u2.duty}, ${h.k.out} out, "${pops.findLast(p => /out/i.test(p))}"`);
  C.roam();
  ok(!C.hot && !C.rivals.some(r => r.cop) && !C.police.wire.on && !C.tools.legal, 'left by the menu: no police car stays, the wire is closed, no tools');

  // ---------- parked on the hard shoulder
  seed = 7;
  ev = go('hot2');
  h = C.hot;
  const pk = h.units.filter(u => u.duty === 2);
  ok(pk.length === 2 && pk.every(u => !u.lit && u.lat < -6 && u.v === 0), `hot2: ${pk.length} cars parked at the kerb (lat ${pk[0]?.lat.toFixed(1)}), lamps off`);
  ok(!h.k.live, 'nothing is on yet');
  until(() => h.k.live, 90);
  const first = Math.max(C.gone, ...h.racers.map(x => x.gone));
  ok(h.k.live && Math.abs(first - h.parked[0]) < 40, `they wake as the first car goes by (${(first - h.parked[0]).toFixed(0)} m past them)`);
  until(() => pk.every(u => u.duty === 1), 6);
  ok(pk.every(u => u.duty === 1 && u.lit), 'lamps on, and after the field');
  C.roam();

  // ---------- road blocks: called 400 m ahead, one gap, another side each time the event is driven; you through each gap
  const sides = [];
  for (let n = 0; n < 3; n++) {
    c.state.notes = { hot1: { n } };
    seed = 20 + n;
    ev = go('hot1');
    h = C.hot;
    const B = h.blocksAt[0],
      L = H.layout(B.side, B.half, false);
    sides.push(B.side);
    alone();
    h.joinAt = 0;
    hold(1, 1);
    for (const u of chasers()) u.rest = u.fool = 60; // the gap alone
    pops.length = 0;
    until(() => h.k.bs >= 2, 60);
    const called = B.at - C.gone;
    const word = ['on the left', 'in the middle', 'on the right'][B.side + 1];
    ok(h.k.bs === 2 && called > 330 && called <= 400 && pops.some(p => p === 'Road block, gap ' + word), `try ${n + 1}: "${pops.find(p => /Road block/.test(p))}" ${called.toFixed(0)} m ahead`);
    const cars = h.units.filter(u => u.cop === 2);
    ok(cars.every(u => u.duty === 3 && u.v === 0 && u.lit) && cars.length === 2, 'two cars across the road, lamps on');
    // the gap is the one place a car fits
    const free = [];
    for (let l = -B.half + 0.9; l <= B.half - 0.9; l += 0.1) if (cars.every(u => Math.abs(u.lat - l) > u.wid / 2 + 0.9)) free.push(l);
    ok(free.length && free.every(l => Math.abs(l - L.gap) < (free.at(-1) - free[0]) / 2 + 0.11) && free.at(-1) - free[0] > 2.2, `one gap, at ${L.gap.toFixed(1)}: room from ${free[0]?.toFixed(1)} to ${free.at(-1)?.toFixed(1)} for the middle of a car`);
    const passes = [];
    let lats = [];
    const seenBy = new Set();
    until(
      () => {
        for (const x of h.racers) if (!seenBy.has(x) && x.gone >= B.at) (seenBy.add(x), passes.push(`${x.r.id} ${x.lat.toFixed(1)} at ${(x.v * 3.6).toFixed(0)}`), lats.push(x.lat));
        return h.k.bs === 3;
      },
      40,
    );
    ok(h.k.bs === 3 && h.k.blocks === 1 && pops.includes('Through the gap'), `you through it without a touch (lat ${b.lat.toFixed(1)}), "Through the gap"`);
    until(() => h.racers.every(x => x.gone > B.at + 20 || x.bust), 20);
    for (const x of h.racers) if (!seenBy.has(x) && x.gone >= B.at) (seenBy.add(x), passes.push(`${x.r.id} ${x.lat.toFixed(1)} at ${(x.v * 3.6).toFixed(0)}`), lats.push(x.lat));
    if (n === 0) {
      ok(lats.length >= 3 && lats.every(l => Math.abs(l - L.gap) < 1.9), `the rivals take the gap too, ${lats.length} of them in the time watched: ${passes.join(', ')}`);
      ok(cars.every(u => Math.abs(u.lat - u.home) < 0.3), 'and no car of the block was moved');
    }
    C.roam();
  }
  ok(new Set(sides).size === 3, `the gap of the first block over three tries: ${sides.join(', ')} (-1 left, 0 middle, 1 right)`);

  // one who does not make it
  c.state.notes = {};
  seed = 31;
  ev = go('hot3');
  h = C.hot;
  alone();
  h.joinAt = 0;
  hold(1, 1);
  for (const u of chasers()) u.rest = u.fool = 90;
  until(() => h.k.bs >= 1, 60);
  h.racers.forEach(x => (x.late = 0));
  const slow = h.racers.find(x => !x.bust && x.r.id !== 'kaoru'),
    name = slow.r.name.split(' ')[0];
  slow.late = 1;
  h.k.busts = 0;
  pops.length = 0;
  until(() => slow.bust || h.k.bs === 0, 60);
  ok(
    slow.bust === 1 && pops.includes(`${name} is in the road block. ${h.racers.filter(x => !x.bust).length} of them left`),
    `hot3: one sees it too late: "${pops.find(p => /road block\./.test(p))}" (${(slow.gone - h.blocksAt[0].at).toFixed(0)} m from it, ${slow.v.toFixed(0)} m/s, late ${slow.late}, block ${h.k.bi}:${h.k.bs}; you ${(C.gone - h.blocksAt[0].at).toFixed(0)} at ${b.speed.toFixed(0)}, they ${h.racers.map(x => `${x.r.id} ${(x.gone - h.blocksAt[0].at).toFixed(0)}/${x.v.toFixed(0)}/${x.goal}/${x.stun}/${x.down}`).join(' ')}, mode ${C.mode})`,
  );
  C.roam();

  // ---------- spikes from chapter 4: the wide gap has the strip, the other is between a tail and the wall
  for (const tight of [0, 1]) {
    c.state.notes = { hot5: { n: tight } };
    seed = 40 + tight;
    ev = go('hot5');
    h = C.hot;
    const B = h.blocksAt[0],
      L = H.layout(B.side, B.half, true);
    alone();
    h.joinAt = 0;
    hold(1, 1);
    for (const u of chasers()) u.rest = u.fool = 90;
    pops.length = 0;
    until(() => h.k.bs >= 2, 80, 0.9, tight);
    if (tight) jump(B.at - C.gone - 160, L.gap, 26); // lined up with it, as somebody who knows the place
    ok(pops.some(p => /^Road block\. Spikes in the wide gap, the other is on the (left|right)$/.test(p)), `hot5: "${pops.find(p => /Road block/.test(p))}"`);
    if (!tight) ok(L.strip && L.strip.wide > 4 && Math.abs(Math.abs(L.gap) - (B.half - 1.475)) < 0.01, `the wide gap is ${L.strip.wide.toFixed(1)} m with a strip over all of it, the tight one 2.95 m at the wall (a car is ${b.width.toFixed(2)} m)`);
    b.flat = 0;
    until(() => h.k.bs === 3, 60, 0.9, tight);
    if (!tight) ok(b.flat > 0 && pops.some(p => /tyres/i.test(p)), `through the wide gap: over the strip, soft tyres for ${b.flat.toFixed(1)} s ("${pops.find(p => /tyres/i.test(p))}")`);
    else ok(!(b.flat > 0) && h.k.spikes === 1, `through the tight gap at ${(b.speed * 3.6).toFixed(0)} km/h: no strip${pops.includes('Tight gap') ? ', "Tight gap"' : ', but a car of the block was touched'}`);
    C.roam();
  }

  // ---------- the ends
  // caught: at a stand with one of them beside you for three seconds
  c.state.notes = {};
  c.state.done = Object.fromEntries(Object.entries(c.state.done).filter(([k]) => !/^hot/.test(k)));
  seed = 50;
  ev = go('hot1');
  h = C.hot;
  alone();
  h.joinAt = 0;
  hold(4, 1);
  const cash = cash0(),
    w0 = JSON.stringify(c.state.wanted || null);
  let t0 = C.time;
  // brake to a stand and wait there, feet off; a police car comes up beside you
  for (let n = 0; n < 6 * 60 && b.speed > 0.5; n++) hold(dt, 0, 1);
  const near = chasers()[0];
  put(near, -30, b.lat + 2.4, 12);
  near.mark = -1;
  near.pick = 5;
  t0 = C.time;
  for (let n = 0; n < 40 * 60 && !res; n++) hold(dt, 0, 0);
  ok(res?.why === 'Pulled over' && !res.medal && res.won === false && res.place === undefined, `at a stand with a police car beside you: "${res?.why}" after ${(C.time - t0).toFixed(1)} s, no place, no medal`);
  ok(cash0() === cash && !res?.bounty && JSON.stringify(c.state.wanted || null) === w0 && !c.state.done.hot1, 'no pay, no bounty, nothing saved as done');
  ok(!C.police.wire.on, 'the wire is closed');
  C.roam();
  ok(!C.hot && !C.rivals.some(r => r.cop), 'and afterwards no police car is left');

  // the line: first among those still running, medal by place, pay as a race, bounty for reaching it uncaught
  const line = (ahead, stopped) => {
    seed = 51 + ahead;
    ev = go('hot1');
    h = C.hot;
    alone();
    h.joinAt = 0;
    hold(3, 1);
    for (const u of chasers()) u.rest = u.fool = 600;
    h.k.bi = 99; // no road block in the last metres
    h.racers.forEach((x, i) => put(x, i < ahead + stopped ? 150 + 25 * i : -260 - 25 * i, /* at 150 m back one was level with you at the line */ i % 2 ? -5.4 : -2.1, 42));
    for (let i = 0; i < stopped; i++) h.bust(h.racers[i], null); // these stand at the kerb before you: you go by them
    C.dist = C.gone + 600;
    const before = { cash: c.state.cash, wanted: c.state.wanted?.total || 0 };
    until(() => res, 90, 1);
    return { place: res?.place, medal: res?.medal || 'none', paid: c.state.cash - before.cash, bounty: res?.bounty?.b || res?.bounty?.bounty || 0, banked: (c.state.wanted?.total || 0) - before.wanted, why: res?.why };
  };
  const won1 = line(0, 1),
    bountyKeys = JSON.stringify(res?.bounty || null).slice(0, 120);
  ok(won1.place === 1 && won1.medal === 'gold' && !won1.why, `the line with one racer stopped before you and three behind: place ${won1.place}, ${won1.medal}`);
  ok(won1.paid >= ev.reward.cash, `pay ¥${won1.paid.toLocaleString('en')}: the prize of ¥${ev.reward.cash.toLocaleString('en')} and what the drive itself earned`);
  ok(won1.banked > 0 && res?.bounty, `a bounty for reaching the line uncaught: ¥${won1.banked.toLocaleString('en')}, which goes on the wanted board as in free roam (${bountyKeys})`);
  ok(c.state.done.hot1?.medal === 'gold', 'saved as done, gold');
  C.roam();
  const second = line(1, 1);
  ok(second.place === 2 && second.medal === 'silver', `one still running before you: place ${second.place}, ${second.medal}`);
  C.roam();
  const fourth = line(3, 0);
  ok(fourth.place === 4 && fourth.medal === 'none' && !fourth.why && fourth.banked > 0, `three before you: place ${fourth.place}, no medal, but still a bounty (¥${fourth.banked.toLocaleString('en')}): you got away`);
  ok(c.state.done.hot1?.medal === 'gold', 'the gold stays');
  C.roam();
  ok(!C.hot && !C.rivals.some(r => r.cop), 'after the result no police car is left');
  // a film of it is tried by tools/page/replay.js PART=exact ONLY=hot1: the police cars are rivals on its tape
  // nothing new in the save but what an event and a chase got away from leave there
  ok(!Object.keys(c.state).some(key => /hot|pursuit/i.test(key)), `no field of its own in the save (${Object.keys(c.state).length} keys)`);
}
if ('PART' === 'shots') {
  // stills with the real HUD and messages: the start, the police joining, road blocks from the chase camera, a rival pulled
  // over, the result card. Run it at 1280x720, and with TOUCH=1 W=390 H=844 for the phone
  for (const st of document.querySelectorAll('style')) if (st.textContent.includes('#deck,#title,#toast,#touch')) st.remove();
  const menu = D.menu();
  C.E.pop = (t, k) => (pops.push(t), menu.pop(t, k));
  document.body.classList.add('driving', 'camp');
  D.rig.set(0); // the chase camera
  const shots = [],
    frame = async name => {
      // the plain speed and gear are written by the loop, which does not run here
      document.getElementById('kmh').textContent = Math.round(b.speed * 3.6);
      document.getElementById('gear').textContent = C.mode === 'grid' ? 'P' : S.gear;
      for (let n = 0; n < 2; n++) ((D.rig.snap = true), menu.hud(C.hud()), C.chase.step(0.016), D.frame(0.016, true));
      // nothing but the road in the middle of the screen
      const w = innerWidth,
        ht = innerHeight,
        over = new Set();
      for (let x = 0.35; x <= 0.65; x += 0.05)
        for (let y = 0.4; y <= 0.72; y += 0.04) {
          const el = document.elementFromPoint(w * x, ht * y);
          if (el && el.tagName !== 'CANVAS' && el !== document.body && el.id !== 'touch' && getComputedStyle(el).pointerEvents !== 'none') over.add(el.id || el.className || el.tagName);
          for (const e2 of document.elementsFromPoint(w * x, ht * y)) {
            if (e2.tagName === 'CANVAS') break;
            const cs = getComputedStyle(e2);
            if (e2.children.length === 0 && e2.textContent.trim() && cs.visibility !== 'hidden' && +cs.opacity > 0.05) over.add((e2.className || e2.id || e2.tagName) + ': ' + e2.textContent.trim().slice(0, 30));
          }
        }
      const me = C.E.hero().group.position;
      shots.push(
        `${name}${over.size ? ' OVER THE ROAD: ' + [...over].join(' | ') : ''} (${(b.speed * 3.6).toFixed(0)} km/h, lat ${b.lat.toFixed(1)}; police: ${
          C.hot?.units
            .filter(u => u.duty)
            .map(u => `${(u.gone - C.gone).toFixed(0)} m ahead at lat ${u.lat.toFixed(1)}, ${Math.hypot(u.o.group.position.x - me.x, u.o.group.position.z - me.z).toFixed(0)} m off on screen${u.o.group.visible && u.inner.visible ? '' : ', hidden'}`)
            .join('; ') || 'none'
        })`,
      );
      await photo(name);
    },
    hold = (sec, gas = 0, brake = 0) => {
      for (let n = 0; n < sec * 60 && !res; n++) {
        S.t += dt;
        C.read = () => Object.assign(C.inp, { gas, brake, steer: 0, hand: 0, nos: 0, up: 0, down: 0 });
        C.update(dt);
      }
      delete C.read;
    },
    until = (f, sec, tight = 0) => {
      let n = 0;
      while (!f() && !res && n++ < sec * 60) drive(0.9, tight);
    },
    put = (r, ahead, lat, v) => ((r.gone = C.gone + ahead), (r.g = (((C.g0 + r.gone) % C.loop) + C.loop) % C.loop), (r.lat = r.to = lat), (r.v = v), (r.vl = 0));
  const go = id => {
    const e = begin(id);
    for (let n = 0; C.mode === 'grid' && n < 1500; n++) hold(dt, 0);
    return e;
  };
  let h;
  const phone = innerWidth < 600;

  // the start
  if (!phone) {
    seed = 3;
    begin('hot6');
    hold(0.5);
    await frame('1-start');
    C.roam();
  }

  // the police joining: parked on the hard shoulder, lamps on as the field goes by
  if (!phone) {
    seed = 4;
    begin('hot2');
    h = C.hot;
    until(() => h.k.live, 90);
    const pk = h.units.filter(u => u.cop === 1);
    jump(pk[0].gone - C.gone - 17, -4.4, 20);
    hold(0.45, 0.4);
    await frame('2-joining-parked');
    C.roam();
    // and from behind: one beside you
    seed = 5;
    begin('hot1');
    h = C.hot;
    until(() => h.k.live, 60);
    const u = h.units.find(x => x.duty === 1);
    hold(1.5, 1);
    put(u, -2.5, b.lat + 3.3, b.speed + 1); // it has caught up and is beside you
    u.mark = -1;
    u.pick = 5;
    u.fool = u.rest = 0;
    hold(0.3, 1);
    await frame('2-joining-behind');
    C.roam();
  }

  // a road block and its gap, from the chase camera
  for (const [id, name, tight] of phone ? [['hot1', 'block', 0]] : [['hot1', 'block', 0], ['hot5', 'block-spikes', 0], ['hot5', 'block-tight', 1]]) {
    seed = 9;
    c.state.notes = { [id]: { n: tight ? 1 : 2 } };
    begin(id);
    h = C.hot;
    C.ev = { ...C.ev, traffic: 0 };
    C.clearTraffic();
    h.joinAt = 0;
    for (const u of h.units) u.rest = u.fool = 90;
    until(() => h.k.bs >= 2, 80, tight);
    await frame(`3-${name}-called`);
    const B = h.blocksAt[h.k.bi],
      L = H.layout(B.side, B.half, !!C.ev.hot.spikes);
    // lined up with the gap, 42 m before it
    jump(B.at - C.gone - (phone ? 46 : 36), tight || !L.strip ? L.gap : L.strip.lat, 24);
    hold(0.05, 0.5);
    await frame(`3-${name}`);
    if (L.strip && !tight) {
      // the strip itself, from close by
      jump(B.at - C.gone - 15, L.strip.lat - 1.2, 16);
      hold(0.05, 0.3);
      await frame(`3-${name}-strip`);
    }
    C.roam();
  }

  // a rival pulled over
  if (!phone) {
    seed = 11;
    c.state.notes = {};
    go('hot3');
    h = C.hot;
    C.ev = { ...C.ev, traffic: 0 };
    C.clearTraffic();
    h.joinAt = 0;
    hold(3.5, 1);
    const q = h.racers.find(x => x.r.id === 'mari'),
      u = h.units.find(x => x.duty === 1);
    put(q, 80, -2.1, 30);
    put(u, 74, -5.0, 30);
    u.mark = h.racers.indexOf(q);
    q.nab = 99;
    hold(0.1, 1);
    const at = q.gone;
    for (let n = 0; n < 900 && (q.v > 0.3 || u.v > 0.3); n++) hold(dt, 0, b.speed > 12 ? 1 : 0);
    jump(q.gone - C.gone - 21, -1.2, 14);
    hold(0.15, 0.4);
    await frame('4-pulled-over');
    C.roam();
  }

  // the result card
  if (!phone) {
    seed = 12;
    const ev = go('hot1');
    h = C.hot;
    C.ev = { ...C.ev, traffic: 0 };
    C.clearTraffic();
    h.joinAt = 0;
    hold(3, 1);
    for (const u of h.units) u.rest = u.fool = 600;
    h.k.bi = 99;
    h.racers.forEach((x, i) => put(x, i < 2 ? 150 + 25 * i : -150 - 25 * i, i % 2 ? -5.4 : -2.1, 42));
    h.bust(h.racers[0], null);
    C.dist = C.gone + 600;
    until(() => res, 90);
    document.body.classList.remove('driving');
    menu.results(ev, res);
    for (let n = 0; n < 3; n++) D.frame(0.016, true);
    await photo('5-result');
    shots.push(`5-result: place ${res.place}, medal ${res.medal}, bounty ${JSON.stringify(res.bounty)}`);
  }
  out.push(...shots);
  ok(!shots.some(x => /OVER THE ROAD/.test(x)), 'nothing lies over the middle of the road in any still');
}
if ('PART' === 'cost') {
  // draw calls and triangles of a whole frame of the showpiece with everything in sight at once: five rivals, four police
  // cars after them, two across the road with the strip, the helicopter, rain. And the same frame without the police
  const r = D.pipe.r,
    draw = r.render,
    sum = [0, 0];
  r.render = (scene, cam) => {
    const i = r.info.render,
      n = i.calls,
      t = i.triangles;
    draw.call(r, scene, cam);
    sum[0] += i.calls - n;
    sum[1] += i.triangles - t;
  };
  const frame = () => {
      D.rig.snap = true;
      D.frame(0.016, false);
      sum[0] = sum[1] = 0;
      D.frame(0.016, false);
      return [sum[0], Math.round(sum[1] / 1000)];
    },
    hold = (sec, gas = 0) => {
      for (let n = 0; n < sec * 60 && !res; n++) {
        S.t += dt;
        C.read = () => Object.assign(C.inp, { gas, brake: 0, steer: 0, hand: 0, nos: 0, up: 0, down: 0 });
        C.update(dt);
      }
      delete C.read;
    },
    put = (q, ahead, lat, v) => ((q.gone = C.gone + ahead), (q.g = (((C.g0 + q.gone) % C.loop) + C.loop) % C.loop), (q.lat = q.to = lat), (q.v = v), (q.vl = 0));
  D.rig.set(0);
  for (const id of ['hot6', 'hot3']) {
    begin(id);
    for (let n = 0; C.mode === 'grid' && n < 1500; n++) hold(dt, 0);
    const h = C.hot;
    h.joinAt = 0;
    hold(1, 1);
    let n = 0;
    while (h.k.bs < 2 && !res && n++ < 90 * 60) drive(0.9, 0);
    const B = h.blocksAt[h.k.bi];
    jump(B.at - C.gone - 60, -2.1, 30);
    h.k.heat = h.d.heat;
    h.racers.forEach((q, i) => put(q, 12 + 8 * i, [-5.4, 2.1, -2.1, 5.4, 0][i % 5], 30));
    h.units.filter(u => u.duty === 1).forEach((u, i) => (put(u, -8 + 9 * i, [5.4, -5.4, 2.1, -2.1][i % 4], 30), (u.rest = u.fool = 60)));
    hold(0.3, 0.6);
    const near = h.units.filter(u => u.duty && Math.abs(u.gone - C.gone) < 90).length,
      all = frame();
    await snap(`cost-${id}`);
    for (const u of h.units) u.o.group.visible = false;
    const none = frame();
    for (const u of h.units) u.o.group.visible = true;
    out.push(`${id}: ${all[0]} draw calls, ${all[1]}k triangles with ${h.racers.length} rivals, ${near} police cars within 90 m${C.heli.on ? ', the helicopter' : ''}${C.ev.rain ? ', rain' : ''}; ${none[0]} calls, ${none[1]}k with the police cars hidden`);
    ok(all[0] <= 550, `${id}: no more than 550 draw calls (${all[0]})`);
    C.roam();
  }
  r.render = draw;
}
if ('PART' === 'trace') {
  // one race written down: every two seconds where everybody is, and every message as it comes
  seed = SEED * 7919 + 17;
  c.state.notes = { ['ONLY']: { n: SEED } };
  let said = 0;
  const r = race('ONLY', PACES[0], TIGHT, n => {
    const h = C.hot;
    for (; said < pops.length; said++) out.push(`  ${C.time.toFixed(1)} "${pops[said]}"`);
    if (n % 120) return;
    out.push(
      `${C.time.toFixed(0)}s gone ${C.gone.toFixed(0)} ${(b.speed * 3.6).toFixed(0)} km/h lat ${b.lat.toFixed(1)} place ${C.place} | ` +
        C.rivals
          .filter(q => !q.cop)
          .map(q => `${q.r.id.slice(0, 3)} ${(q.gone - C.gone).toFixed(0)}${q.bust ? 'X' : ''}${q.nab > 0.5 ? ' n' + q.nab.toFixed(0) : ''}${q.stun > 0 ? ' stun' : ''}`)
          .join(', ') +
        ' | ' +
        (h ? h.units.map(u => (u.duty ? `${'-CPBOHW'[u.duty]}${u.mark} ${(u.gone - C.gone).toFixed(0)} ${(u.v * 3.6).toFixed(0)}` : '-')).join(', ') + ` | heat ${h.k.heat} block ${h.k.bi}:${h.k.bs} slow ${h.k.slow.toFixed(1)}` : '') +
        ` | to ${C._rc?.to.toFixed(1)} gas ${C.inp.gas} traffic ${C.E.traffic
          .filter(t => t.on && t.s > b.s - 10 && t.s < b.s + 150)
          .map(t => `${(t.s - b.s).toFixed(0)}/${t.lat.toFixed(1)}/${t.v.toFixed(0)}`)
          .join(' ')}`,
    );
  });
  out.push(JSON.stringify(r));
}
out.push(...notes);
out.push(bad ? `${bad} FAILED` : 'all ok');
Math.random = real;
return out.join('\n');
