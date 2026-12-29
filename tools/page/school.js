// The driving school in the game. PORT=8470 node tools/page.mjs OUT page/school.js PART=drive|rules|shots [IDS=b1,a3]
// drive: every test driven to a medal by the automatic driver (tools/schooldriver.js) with keys; must agree with Node. rules: each way
// to fail, going again, leaving, the pause, your own car back to the last number, no field before a medal, draw calls.
// shots: every test and every screen as pictures (run it at three sizes, TOUCH=1 for a phone).
const R = await import('./js/school.js'),
  { driver, PLANS } = await import('./tools/schooldriver.js'),
  part = 'PART',
  ids = 'IDS' === 'ID' + 'S' ? R.TESTS.map(t => t.id) : 'IDS'.split(','),
  out = [];
let bad = 0;
const ok = (c, what) => {
  if (!c) bad++;
  if (!c || part !== 'drive') out.push(`${c ? 'ok  ' : 'FAIL'} ${what}`);
};
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.roam();
C.workshop.leave();
document.body.classList.remove('inshop');
C.E.rig.set(0);
C.police.enabled = false;
S.run = true;
const { spot } = await import('./js/school-ui.js'),
  K = C.school,
  read0 = C.read.bind(C),
  menu = () => D.menu(),
  st = C.career.state;
const home = () => {
  menu().close();
  C.put(spot.di, spot.s, -5.4);
  step(0.3);
};
/** Everything that has to be the same afterwards */
const all = () => {
  const b = C.body,
    f = {};
  for (const k in b) if (typeof b[k] === 'number' || typeof b[k] === 'boolean') f[k] = b[k];
  const h = C.E.hero();
  return JSON.stringify({
    f,
    spec: b.spec,
    k: b.k,
    road: C.road,
    di: S.di,
    mode: C.mode,
    cam: C.E.rig.i,
    rain: S.rain,
    want: S.wantRain,
    hero: h.group.id,
    layers: h.group.children.length,
    save: C.career.toJSON(),
    tale: C.tale,
    passed: C.passed,
    skill: C.skill,
  });
};
const differs = (a, b) => {
  const x = JSON.parse(a),
    y = JSON.parse(b),
    d = [];
  for (const k in x)
    if (JSON.stringify(x[k]) !== JSON.stringify(y[k]))
      d.push((k === 'tale' ? JSON.stringify([x.tale, y.tale]) : k) + (k === 'f' ? ':' + Object.keys(x.f).filter(q => x.f[q] !== y.f[q]).map(q => `${q} ${x.f[q]}>${y.f[q]}`) : ''));
  return d.join(' ');
};
const plan = (t, o = {}) => {
  const d = driver(PLANS[t.id], { ...o, wet: t.rain ? 1 : 0, road0: t.road, cones: K.run.cones });
  C.read = () => (K.phase === 'drive' ? { ...read0(), ...d(C.body, C.road, 1 / 60) } : { ...read0(), gas: 0, brake: 0 });
};
const until = (f, most = 200) => {
  for (let t = 0; t < most && !f(); t += 1 / 60) step(1 / 60);
};
st.cars.tsubame.parts.nitro = 2;
C.fit();
home();

if (part === 'drive') {
  for (const id of ids) {
    const t = R.byId(id);
    // the licences before it, as if they had been passed
    for (const l of R.LICENCES) {
      if (l.id === t.licence) break;
      for (const q of R.testsOf(l.id)) if (!R.medalOf(st, q.id)) (st.school ||= {})[q.id] = [1, 9000];
    }
    let r = null;
    for (const o of [{}, { dare: 1, brake: 0.95 }, { dare: 0.94, brake: 0.92 }]) {
      if (!K.on || K.test !== t) K.begin(id);
      else K.again();
      plan(t, o);
      until(() => K.phase === 'done');
      if (!r || K.last.medal > r.medal) r = K.last;
      if (r.medal === 3) break;
    }
    ok(r?.medal >= 1, `${id}: ${r?.why || 'no medal'}`);
    out.push(`${id} ${t.name}: ${r.time.toFixed(2)} ${R.MEDALS[r.medal]}, ${r.hits} cones, at ${C.road} ${C.body.s.toFixed(0)}`);
    C.read = read0;
    step(1.3);
    ok(menu().isOpen, id + ': its card is up');
    menu().close();
  }
  K.quit();
}

if (part === 'rules') {
  const D3 = window.__drive;
  ok(!('school' in C.career.toJSON()), 'no field in the save');
  // an odd place and an odd moment to come from
  C.put(spot.di, spot.s + 1.3, -5.1);
  C.body.place(spot.s + 1.3, -5.1, 0, 0.13);
  C.body.nitro = 0.4;
  C.E.rig.set(2);
  step(0.2);
  C.written(); // a drive goes into the car's book when a test begins, as at any other end
  const before = all(),
    info = D3.renderer?.info || D3.pipe?.renderer?.info;
  ok(C.near?.kind === 'school', 'its marker is found');
  ok(C.action() && menu().isOpen, 'Enter opens the school');
  ok(!K.begin('a1') && !K.on, 'licence A is closed');
  menu().close();
  ok(all() === before, `looking changes nothing ${differs(before, all())}`);
  const back = what => {
    K.quit();
    menu().close();
    const now = all();
    ok(!K.on && now === before, `${what}: everything as it was ${differs(before, now)}`);
  };
  K.begin('b1');
  ok(K.on && S.di === 0 && C.body.spec.mass !== JSON.parse(before).spec.mass, 'in the school car');
  ok(!C.idle && !C.free, 'nothing else may start');
  step(1);
  back('left at once');
  // a wall
  K.begin('b1');
  step(3, { gas: true, right: true });
  until(() => K.phase === 'done', 20);
  ok(K.last?.why === 'wall' && !K.last.medal, 'a wall ends it');
  const n = K.runs,
    t0 = performance.now();
  C.recover();
  ok(K.phase === 'drive' && K.runs === n + 1 && K.run.total === 0 && Math.abs(C.body.s - 372) < 0.01 && C.body.speed === 0, 'R: from the start');
  const ms = performance.now() - t0;
  ok(ms < 100, `going again takes ${ms.toFixed(1)} ms`);
  // its card, closed with the back key
  step(3, { gas: true, right: true });
  until(() => K.phase === 'card', 30);
  ok(menu().isOpen, 'its card comes up');
  menu().close();
  step(0.05);
  ok(K.phase === 'drive' && K.run.real < 0.1, 'closed with the back key it starts again');
  back('after a wall');
  // cones
  K.begin('b2');
  step(1, { gas: true });
  until(() => K.run.hits > 0 || K.phase === 'done', 20);
  C.read = () => ({ ...read0(), gas: 1, steer: 0 });
  until(() => K.run.hits > 2 || K.phase === 'done', 20);
  C.read = read0;
  ok(K.run.hits > 2 && K.run.fine >= 3, `${K.run.hits} cones cost ${K.run.fine} s`);
  ok(K.set.fly.length === K.run.hits, 'they fly');
  step(0.5);
  K.again();
  const p = K.set.cones[0];
  ok(!K.set.fly.length && p.geometry.attributes.position.array.every((v, i) => v === p.userData.home[i]), 'and stand again');
  // standing still until it is over
  C.read = () => ({ ...read0(), gas: 0.3 });
  step(0.1);
  C.read = () => ({ ...read0(), gas: 0, brake: 0 });
  until(() => K.phase === 'done', 90);
  C.read = read0;
  ok(K.last.why === 'time', 'out of time');
  back('out of time');
  // the pause menu, and out of it
  K.begin('b3');
  step(1.5);
  menu().open('hub');
  ok(document.querySelector('.cm-panel')?.textContent.includes('Start again'), 'the pause menu is its own');
  const s0 = C.body.s;
  C.update(0);
  ok(C.body.s === s0, 'nothing moves meanwhile');
  menu().close();
  step(0.2);
  ok(C.body.s > s0, 'and on');
  menu().open('map');
  ok(document.querySelector('.cm-panel')?.textContent.includes('Start again'), 'no map in a test');
  menu().close();
  // rewind, flash, takedown and the rest
  C.held;
  D.held.rew = true;
  step(0.5);
  D.held.rew = false;
  ok(!C.rewind.on, 'no rewind');
  C.flash();
  ok(!C.battle.on, 'no battle');
  back('from the pause');
  // a run into another district and back
  for (const l of ['b', 'a']) for (const q of R.testsOf(l)) (st.school ||= {})[q.id] = [1, 9000];
  const with2 = all();
  K.begin('a5');
  plan(R.byId('a5'));
  until(() => S.di === 2 || K.phase === 'done', 40);
  ok(S.di === 2, 'through the tunnel to the bay');
  step(0.3);
  K.again();
  ok(S.di === 1 && C.road === 'shinjuku' && Math.abs(C.body.s - 1880) < 0.1, 'and back to Shinjuku at once');
  C.read = read0;
  K.quit();
  menu().close();
  ok(all() === with2, `home from another district ${differs(with2, all())}`);
  // downtown: the course is closed, and open again afterwards
  K.begin('a2');
  const N = await import('./js/net.js');
  ok(N.streets.open?.size > 0 && S.di === 3, 'downtown, other streets shut');
  step(0.5);
  K.quit();
  ok(N.streets.open === null && all() === with2, `streets open again ${differs(with2, all())}`);
  // in the rain, the pass, the garage
  for (const id of ['b4', 'a4', 's2', 's3']) {
    K.begin(id);
    ok(S.rain === (id === 'b4' ? 1 : 0), id + ': its weather');
    step(1, { gas: true });
    K.quit();
    ok(all() === with2, `${id}: home ${differs(with2, all())}`);
  }
  // the car is moved while a test is on, and the campaign left
  K.begin('b1');
  step(0.5);
  C.put(2, 900, -2.1);
  ok(!K.on && S.di === 2 && C.body.spec.mass === JSON.parse(before).spec.mass, 'taken somewhere else: your own car');
  C.put(spot.di, spot.s, -5.4);
  // a medal: paid once, saved
  delete st.school;
  const cash = st.cash;
  K.begin('b1');
  plan(R.byId('b1'));
  until(() => K.phase === 'done', 60);
  C.read = read0;
  const pay = K.last.pays;
  ok(K.last.medal > 0 && st.cash === cash + pay.cash && st.school.b1[0] === K.last.medal, `medal ${K.last.medal} pays ${pay.cash}`);
  step(1.3);
  menu().close();
  K.again();
  plan(R.byId('b1'));
  until(() => K.phase === 'done', 60);
  C.read = read0;
  ok(st.cash === cash + pay.cash, 'the same again pays nothing');
  step(1.3);
  menu().close();
  K.quit();
  // draw calls
  const calls = () => {
    const i = D.pipe.r.info;
    i.autoReset = false;
    i.reset();
    D.frame(0.016, true);
    i.autoReset = true;
    return i.render.calls;
  };
  if (D.pipe?.r) {
    menu().close();
    for (const id of ['b2', 's5', 'a3', 's3']) {
      for (const l of ['b', 'a']) for (const q of R.testsOf(l)) (st.school ||= {})[q.id] ||= [1, 9000];
      K.begin(id);
      step(1);
      const own = K.set,
        list = [...own.cones, ...own.lights],
        a = calls();
      const was = list.map(o => o.parent),
        plate = C.E.hero().group.children.at(-1);
      list.forEach(o => o.removeFromParent());
      const pp = plate.parent;
      plate.removeFromParent();
      const z = calls();
      list.forEach((o, i) => was[i].add(o));
      pp.add(plate);
      ok(a - z <= 20, `${id}: ${a - z} more draw calls (${a})`);
      K.quit();
    }
  }
}

if (part === 'shots') {
  window.keepui = true;
  document.querySelectorAll('style').forEach(e => e.textContent.startsWith('#deck,#title') && e.remove());
  const hud = () => menu().hud(K.dress(C.hud())),
    shot = async n => {
      D.frame(0.016, true);
      hud();
      if (!menu().isOpen) step(0.02);
      hud();
      D.frame(0.016, true);
      await new Promise(r => setTimeout(r, 900)); // css fades
      await photo(n);
    };
  const T = 'IDS' === 'ID' + 'S',
    lists = true;
  if (lists) {
    C.put(spot.di, spot.s - 26, -4.6);
    step(0.4);
    if (T) await snap('sign');
    home();
    menu().open('school');
    await shot('list');
  }
  for (const l of ['b', 'a']) for (const q of R.testsOf(l)) (st.school ||= {})[q.id] = [((q.id.charCodeAt(1) * 7) % 3) + 1, q.times[1] * 100];
  if (lists) {
    menu().open('school');
    await shot('list2');
    menu().open('records');
    await shot('records');
    menu().close();
  }
  for (const id of ids) {
    const t = R.byId(id);
    K.begin(id);
    step(0.1);
    if (T) await snap(id + '-start');
    plan(t);
    const at = { b1: 6.6, b2: 6, b3: 3, b4: 13, b5: 10, a1: 3.2, a2: 5, a3: 6.4, a4: 9, a5: 7, s1: 5, s2: 8, s3: 7, s4: 11, s5: 7 }[id];
    until(() => K.run.real > at || K.phase === 'done', 60);
    await (T ? snap(id) : shot(id));
    C.read = read0;
    if (id === 'b2') {
      K.again();
      // steady along the middle of the road, over the cones
      C.read = () => ({ ...read0(), gas: C.body.u < 9 ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, -(C.body.lat - 0) * 0.15 - C.body.psi * 2)) });
      until(() => K.run.hits > 1 || K.phase === 'done', 20);
      step(0.25);
      await shot('hud');
      C.read = read0;
    }
    if (id === 'b1') {
      K.again();
      plan(t);
      until(() => K.phase === 'done', 60);
      C.read = read0;
      step(1.3);
      await shot('result');
      menu().close();
      menu().open('hub');
      await shot('pause');
      menu().close();
    }
  }
  K.quit();
}
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nall good');
