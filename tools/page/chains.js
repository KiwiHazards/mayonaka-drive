// node tools/page.mjs OUT page/chains.js PART=rules|pay|try|shots [MINUTES=4] [ONLY=all] [SEED=1] [WHO=racer]
// The skill chain and dares in the game. rules: moves in free roam and none in an event or battle, a dare met, missed, broken off, a
// rewind, the switch. pay: an automatic driver (WHO=racer: one who threads through traffic) in free roam, what chains and dares bring in an hour (runs on an older build too).
// try: the dares with a number, driven at (CARX=tsubame).
// shots: the panel and the road at every step, dares, also with TOUCH=1 W=390 H=844. Give all the arguments.
const part = 'PART',
  minutes = +'MINUTES',
  only = 'ONLY',
  out = [];
let bad = 0,
  x = +'SEED';
const ok = (v, t, got = '') => {
  if (!v) bad++;
  out.push((v ? 'ok    ' : 'WRONG ') + t + (v ? '' : ' ' + got));
};
Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
C.career.replace({ cash: 5e6, fans: 900, cars: { tsubame: { parts: { nitro: 1, engine: 1 } } }, current: 'tsubame', done: { hello: { medal: 'gold', best: 70 } } });
D.shot({ d: 1, s: 700 });
C.enterMode();
S.run = true;
const b = C.body,
  racing = RACER,
  pops = [];
const pop = C.E.pop;
C.E.pop = (t, k) => (pops.push(t), pop(t, k));
C.legend.step = () => {};
C.police.step = () => {};
const go = (di, s, lat, v, road) => (C.put(di, s, lat, v, road), C.dropSkill(), step(0.05));
if (part === 'rules') {
  const cash = () => C.career.state.cash;
  go(1, 700, -2.1, 40);
  C.feat('Near miss', 200, true);
  C.feat('Drift', 1, false);
  C.feat('Weave', 200, true);
  ok(C.skill.mult === 3, 'free roam: two moves and three kinds are x3', C.skill.mult);
  C.mode = 'run';
  C.ev = { id: 'x', type: 'race', road: 0 };
  C.feat('Near miss', 200, true);
  ok(C.skill.mult === 2.5, 'in an event only the number of moves counts', C.skill.mult);
  const n = C.skill.n;
  C.moves.pass(1, 0.1, false, true);
  ok(C.skill.n === n, 'and no new move');
  C.mode = 'roam';
  C.ev = null;
  Object.defineProperty(C.battle, 'on', { get: () => true, configurable: true });
  C.moves.pass(-1, 0.1, false, true);
  ok(C.skill.n === n, 'none in a battle either');
  delete C.battle.on;
  let had = cash();
  C.dropSkill(true);
  ok(C.chained.how === 'bank' && cash() - had === C.chained.cash && C.chained.cash > 0, 'banked, and the panel is told', JSON.stringify(C.chained));
  C.feat('Near miss', 400, true);
  had = cash();
  C.crash(9, 1, 'wall', 0);
  ok(!C.skill && C.chained.how === 'lost' && cash() === had, 'a hard hit loses it');
  // real traffic: threaded between two cars placed by hand
  const stop = C.traffic;
  C.traffic = () => {};
  go(1, 900, -3.7, 45);
  ok(Math.abs(C.half() - 8.15) < 0.5, 'half of the road', C.half());
  // the wall
  let wall = 0;
  const feat = C.feat;
  C.feat = function (name, ...a) {
    if (name === 'Close to the wall') wall++;
    return feat.call(this, name, ...a);
  };
  for (let i = 0; i < 90; i++) {
    b.place(900 + i * 0.5, 5.9, 30, 0.35);
    b.setRoad(29, 0);
    b.beta = -0.35;
    C.feats(1 / 60);
  }
  ok(wall > 20, 'a slide along the wall counts', wall);
  C.feat = feat;
  C.traffic = stop;
  // dares
  C.dropSkill();
  const dares = C.dares;
  ok(!dares.now, 'none comes by itself under ?dev');
  go(1, 700, -2.1, 30);
  C.traffic = () => {};
  const line = () => document.getElementById('dare');
  let d = dares.force({ k: 'near' });
  step(3);
  had = cash();
  C.feat('Near miss', 100, true);
  step(0.1);
  ok(d.n === 1 && d.t >= 0 && line().textContent.includes('1 of 2'), 'counting', JSON.stringify(d) + line().textContent);
  C.feat('Near miss', 100, true);
  step(0.1);
  ok(!dares.now && dares.row === 1 && C.career.state.dares.n === 1 && cash() - had >= 30000 && line().dataset.state === 'won', 'met and paid', line().textContent);
  step(4);
  ok(line().hidden, 'and gone again');
  d = dares.force({ k: 'near' });
  step(3);
  C.feat('Near miss', 100, true);
  had = cash();
  C.dropSkill();
  step(d.secs + 0.5);
  ok(line().dataset.state === 'lost' && dares.row === 0 && cash() === had, 'missed: nothing lost but the row');
  dares.force({ k: 'near' });
  step(3);
  C.feat('Near miss', 100, true);
  C.dropSkill();
  d = dares.now;
  C.police.state = 'warn';
  step(0.1);
  ok(dares.now === d && d.n === 1 && !line().hidden, 'a word from the police leaves it there');
  C.police.state = 'chase';
  C.police.heat = 1;
  step(0.1);
  ok(dares.now === d && d.n === 1 && !line().hidden && !/x\d pay/.test(line().textContent), 'a chase too, at heat 1 for the plain pay', line().textContent);
  C.police.heat = 3;
  step(0.1);
  ok(/x3 pay/.test(line().textContent), 'the line says what it pays now', line().textContent);
  had = cash();
  C.feat('Near miss', 100, true);
  C.dropSkill();
  const before3 = cash();
  step(0.1);
  ok(!dares.now && cash() - before3 === 90000 && line().dataset.state === 'won', 'met at heat 3: three times the pay', `${cash() - before3} ${line().textContent}`);
  step(4);
  dares.force();
  for (let i = 0; i < 20 && !dares.now; i++) (b.place(700 + i, -2.1, 25), step(1));
  ok(!!dares.now, 'and new ones come up in a chase');
  C.police.state = 'calm';
  C.police.heat = 0;
  dares.force({ k: 'near' });
  C.harm.out = 'engine';
  step(0.1);
  ok(!dares.now && line().hidden, 'so does a wreck, while the truck is on its way');
  C.harm.out = null;
  C.towing = false;
  dares.force({ k: 'near' });
  C.put(1, 1000, -2.1, 20);
  ok(!dares.now, 'so does travel');
  dares.force({ k: 'near' });
  dares.set(false);
  ok(!dares.now && !dares.on, 'and the switch');
  step(1);
  dares.set(true);
  localStorage.removeItem('mayonaka.dares');
  // a rewind takes back what was counted
  go(1, 700, -2.1, 30);
  C.rewind.clear();
  d = dares.force({ k: 'near', level: 2 });
  step(3);
  C.feat('Near miss', 100, true);
  C.feat('Weave', 100, true);
  step(0.5);
  const before = [d.n, C.skill.seen, C.moves.clean];
  C.feat('Near miss', 100, true);
  C.feat('Airtime', 100, true);
  step(0.4);
  const tape = C.rewind.tape,
    now = tape.time(tape.n - 1);
  tape.show(now - 0.6, C.rewind.list, C);
  ok(d.n === before[0] && C.skill.seen === before[1], 'a rewind takes back the count and the kinds', JSON.stringify([before, d.n, C.skill?.seen]));
  // they come by themselves
  dares.leave();
  dares.force();
  C.traffic = stop;
  go(1, 500, -2.1, 25);
  let when = 0;
  for (let i = 0; i < 40 && !dares.now; i++) (b.place(500 + i, -2.1, 25), step(1), (when = i));
  ok(!!dares.now, 'one comes up by itself', when);
  out.push('      ' + dares.now?.text);
}
if (part === 'pay') {
  // tools/pilot.js on the ring, near the limit; what is paid, and how the chains are spread
  const { profile } = await import('./js/drive.js');
  const daring = 'WHO' === 'racer';
  eval(PILOT);
  eval(racing);
  window.D_ = D;
  C.career.addCar('raiden');
  C.fit();
  C.dares?.force(); // an older build has none
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
    chains = [],
    dared = { met: 0, cash: 0, kinds: {} },
    bank = C.career.bankSkill.bind(C.career);
  let cash = 0,
    lost = 0,
    best = 0,
    last = null;
  C.career.bankSkill = p => {
    const r = bank(p);
    chains.push(p);
    cash += r.cash;
    return r;
  };
  const drop = C.dropSkill.bind(C);
  C.dropSkill = bank => {
    if (!bank && C.skill?.points > 150) lost++;
    if (C.skill) best = Math.max(best, C.skill.mult);
    return drop(bank);
  };
  if (C.career.dare) {
    const dare = C.career.dare.bind(C.career);
    C.career.dare = (...a) => {
      const r = dare(...a);
      dared.met++;
      dared.cash += r.cash;
      return r;
    };
  }
  const moves = {},
    feat = C.feat.bind(C);
  C.feat = (n, p, once, s) => (once && (moves[n] = (moves[n] || 0) + 1), feat(n, p, once, s));
  C.put(0, 900, -2.1, 20);
  const t0 = Date.now();
  let sec = 0;
  for (; sec < minutes * 60 && Date.now() - t0 < 80000; sec++) {
    step(1, {}, () => (daring ? racer(C, S, { prof, k: 0.97, wait: 0.2, still: true }) : pilot(C, S, { prof, k: 0.93 })));
    const d = C.dares?.now;
    if (d && d !== last) dared.kinds[d.k] = (dared.kinds[d.k] || 0) + 1;
    last = d;
  }
  const h = 3600 / sec,
    list = chains.sort((a, b) => a - b),
    yen = n => (n / 1e6).toFixed(2) + ' M';
  out.push(`${(sec / 60).toFixed(1)} minutes, ${C.career.state.stats.km.toFixed(0)} km, ${list.length} chains banked, ${lost} lost, middle ${list[list.length >> 1]}, best ${list.at(-1)}, multiplier up to ${best}`);
  out.push(`an hour of chains: ${yen(cash * h)}; dares: ${dared.met} met, ${yen(dared.cash * h)} an hour, came up ${JSON.stringify(dared.kinds)}`);
  out.push(JSON.stringify(moves));
}
if (part === 'try') {
  // the dares with a number that could be out of reach, driven at in real traffic by somebody who wants them: met of tried, by level
  const { profile } = await import('./js/drive.js'),
    R = await import('./js/dares.js');
  eval(racing);
  window.D_ = D;
  C.career.addCar('raiden');
  C.career.state.current = 'CARX';
  C.fit();
  C.crash = (f => (v, s, w, k) => f(Math.min(v, 2), s, w, k))(C.crash.bind(C)); // a knock is a knock, not a wreck
  const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }),
    t0 = Date.now(),
    tally = {},
    // up behind the next car, and out at the last moment
    behind = to => {
      let near = null;
      for (const t of C.E.traffic) {
        const gap = t.s - b.s - (t.len + b.length) / 2;
        if (t.on && t.dir > 0 && gap > 4 && gap < 60 && (!near || gap < near.gap)) near = { gap, lat: t.lat };
      }
      return near ? near.lat : to;
    };
  for (let n = 0; Date.now() - t0 < 75000; n++) {
    const k = ['fast', 'run', 'clean', 'wrong', 'draft'][n % 5],
      l = Math.floor(n / 5) % 3,
      di = Math.floor(n / 15) % 3;
    C.put(di, 420 + (n % 7) * 90, -2.1, 25);
    step(6, {}, () => racer(C, S, { prof, k: 0.8, wait: 0.2, still: true }));
    const top = C.body.spec.gears.at(-1) * 3.6,
      d = C.dares.force({ k, level: l, w: { top, street: di === 0 } }),
      had = C.career.state.dares?.n || 0;
    let sec = 0;
    for (; C.dares.now === d && sec < 200; sec++)
      step(1, {}, () =>
        racer(C, S, {
          prof,
          k: k === 'clean' ? 0.75 : 1,
          ...(k === 'draft' && { top: 24, lane: behind }),
          wait: 0.2,
          still: true,
          ...(k === 'wrong' && { lane: to => (d.n < d.aim ? 2.2 : to) }),
          ...(k === 'run' || k === 'fast' ? { lane: to => Math.max(to, -2.4) } : {}),
        }),
      );
    const won = (C.career.state.dares?.n || 0) > had,
      q = (tally[`${k}${l} ${d.text}`] ||= [0, 0]);
    q[1]++;
    if (won) q[0]++;
    else if (document.getElementById('dare').hidden) {
      // not lost: something else came up, or it was never taken
      const why = d.t < 0 && d.wait > R.WAIT ? 'not taken' : C.battle.on ? 'battle' : C.ramps.on ? 'slip road' : C.idle ? 'other' : 'busy ' + [C.mode, C.police.state, C.zones.on, C.jump.on, !!C.near];
      q[2] ??= {};
      q[2][why] = (q[2][why] || 0) + 1;
    }
  }
  for (const k of Object.keys(tally).sort()) out.push(`${tally[k][0]} of ${tally[k][1]}  ${k} ${tally[k][2] ? JSON.stringify(tally[k][2]) : ''}`);
}
if (part === 'shots') {
  window.keepui = true;
  document.querySelector('style:last-of-type');
  const say = (points, mult, names, left = 0.8) => (C.skill = { points, mult, names, left, n: 5, seen: 0, near: 0 });
  const M = D.menu();
  const take = async (name, set, o = {}) => {
    if (only !== 'all' && !only.split('+').includes(name)) return;
    const at = o.at || [1, 760, -2.1, 52];
    go(...at);
    step(1.2, { gas: true });
    C.dares.moved();
    set?.();
    D.rig.snap = true;
    for (let i = 0; i < 26; i++) {
      // the panel counts up by the clock
      if (i === 25 && o.last) o.last();
      C.chain.frame(0.03, C.E.hero().group.matrixWorld, true);
      M.hud(C.hud());
      await new Promise(r => setTimeout(r, 24));
    }
    if (o.ring) {
      C.chain.show(o.ring);
    }
    D.frame(0.016, true);
    await photo(name);
  };
  await take('1-start', () => say(420, 1.5, ['Near miss']));
  await take('2-warm', () => say(900, 2.5, ['Drift', 'Near miss']));
  await take('3-flow', () => say(1900, 4.5, ['Near miss', 'Between two cars']), { at: [2, 900, -2.1, 55] });
  await take('4-fire', () => say(3400, 6.5, ['Weave', 'Slingshot']), { at: [0, 700, -2.1, 45] });
  await take('5-untouchable', () => say(5200, 8.5, ['Near miss, head-on', 'Close to the wall'], 0.3), { at: [3, 500, -2.1, 35, 'yasukuni'] });
  await take('6-legend', () => say(12850, 10, ['Slide round the corner', 'Clean kilometre']), { at: [1, 1500, -2.1, 60] });
  // the ring on its way out and the gleam at the edge, held still
  await take('12-ring', () => (say(3400, 6.5, ['Weave', 'Slingshot']), (C.skill.last = 'Weave  +350')), { at: [2, 1300, -2.1, 55], ring: 0.45 });
  await take('7-bank', () => say(5200, 8.5, ['Weave']), { last: () => C.dropSkill(true) });
  await take('8-lost', () => say(5200, 8.5, ['Weave']), { last: () => C.dropSkill() });
  await take('9-dare', () => (say(1900, 4.5, ['Near miss', 'Weave']), C.dares.force({ k: 'near', level: 2 })), { last: () => step(3) });
  await take('10-dare-live', () => (C.dares.force({ k: 'clean', level: 1 }), step(9, { gas: true })));
  await take('11-dare-won', () => (C.dares.force({ k: 'near' }), step(3), C.feat('Near miss', 200, true), C.feat('Near miss', 200, true), step(0.05)));
}
out.push(bad ? `${bad} WRONG` : 'all right');
return out.join('\n');
