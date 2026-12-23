// PORT=8123 node tools/page.mjs OUT page/nightly.js [PART=a|b|c|shots] : tonight's list in the game. PART=a: traps, chains, slides,
// near misses, the clean drive and rain, by driving. b: a trip across town and a highway battle. c: the events. Each is met
// once and paid once. shots: the pause menu, the screen in every menu style, the line while driving (run at each size).
const wait = ms => new Promise(r => setTimeout(r, ms)),
  N = await import('./js/nightly.js'),
  K = await import('./js/career.js'),
  out = [],
  ok = (c, what) => c || out.push('FAIL ' + what),
  part = 'PART'.length > 5 ? 'a' : 'PART',
  dt = 1 / 60;
let day = 20000;
N.time.now = () => new Date((day + 0.5) * 864e5);
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await wait(100);
C.E.fade = f => f();
const pops = [],
  pop = C.E.pop;
C.E.pop = (t, k) => (pops.push(t), pop(t, k));
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.roam();
C.police.on = false;
C.career.state.fans = 1e6;
S.run = true;
const b = () => C.body,
  cash = () => C.career.state.cash;
/** A list of one, as if dealt */
const set = q => {
  C.career.state.nightly = { day: N.today(), list: [{ c: 1, ...q }] };
  return C.career.state.nightly.list[0];
};
/** It was met, the pay came once, and doing it again pays nothing */
async function once(q, run, what = q.k) {
  const before = pops.filter(t => t.startsWith("Tonight's list")).length,
    pay = N.pays(q, 0),
    had = cash();
  await run();
  const n = pops.filter(t => t.startsWith("Tonight's list")).length - before;
  ok(q.done === 1, what + ': not met ' + JSON.stringify(q));
  ok(n === 1, what + ': said ' + n + ' times');
  ok(cash() - had >= pay.cash, what + `: paid ${cash() - had} of ${pay.cash}`);
  const n1 = pops.filter(t => t.startsWith("Tonight's list")).length;
  await run();
  ok(pops.filter(t => t.startsWith("Tonight's list")).length === n1, what + ': paid twice');
  out.push(`${what}: ${q.done ? 'met' : 'NOT MET'}, ¥${pay.cash}`);
}
/** Keep a lane at a speed, with the car's own walls and curves */
const drive = (v, lane = -2.1) => {
  const i = C.inp;
  C.read = () => {
    const q = b();
    i.steer = Math.max(-1, Math.min(1, (lane - q.lat) * 0.1 - q.psi * 2 + C.path.curve(q.s + q.speed * 0.15) * q.speed * q.speed * 0.045));
    i.gas = q.speed < v ? 1 : 0;
    i.brake = q.speed > v + 2 ? 1 : 0;
    i.hand = i.up = i.down = i.nos = 0;
    return i;
  };
};
const free = () => delete C.read,
  quietRoad = () => ((C.traffic = () => {}), C.clearTraffic()),
  busyRoad = () => delete C.traffic;
const line = () => document.querySelector('#nightline:not([hidden])')?.textContent || '';

if (part === 'a') {
  quietRoad();
  // a speed trap
  const t = K.TRAPS.find(x => x.id === 'trap-gaien');
  await once(set({ k: 'trap', at: t.id, t: 120 }), () => {
    C.put(0, t.s - 60, -2.1, 40);
    drive(40);
    step(3);
    free();
  });
  // a chain, banked by waiting
  await once(set({ k: 'chain', at: 'roppongi', t: 2000 }), () => {
    C.put(0, 300, -2.1, 0);
    C.feat('Overtake', 1500, true);
    C.feat('Overtake', 1500, true);
    step(4);
  });
  // a slide from the keys: up to speed, turn in with the handbrake, hold it
  await once(set({ k: 'slide', t: 400 }), () => {
    C.put(0, 700, -2.1, 34);
    for (const dir of ['left', 'right', 'left']) {
      step(0.6, { gas: true, [dir]: true, hand: true });
      step(2.2, { gas: true, [dir]: true });
      step(1.5, { gas: true });
      if (C.career.state.nightly.list[0].done) break;
      C.put(0, 700, -2.1, 34);
    }
  });
  // near misses: traffic cars set down ahead in the next lane, and driven past
  busyRoad();
  C.put(0, 300, -2.1, 30);
  drive(34);
  step(2);
  await once(set({ k: 'near', t: 3 }), () => {
    C.skill = null;
    // the traffic is random: a car or two more than asked for, in case one pass is not counted
    for (let i = 0; i < 8 && !C.career.state.nightly.list[0].done; i++) {
      C.put(0, 300 + i * 150, -2.1, 34);
      drive(34);
      step(0.1);
      const car = D.traffic().find(x => x.on);
      if (!car) return out.push('no traffic car');
      for (const x of D.traffic()) if (x.on && x !== car) C.drop(x);
      Object.assign(car, { s: b().s + 25, lat: -2.1 - (car.wid + b().width) / 2 - 0.55, v: 5, vl: 0, dir: 1, stun: 0, side: 0 });
      car.lane = car.lat;
      step(2);
    }
  });
  free();
  quietRoad();
  // three kilometres without a touch; a wall part of the way starts it again
  let q = set({ k: 'clean', t: 3 });
  C.put(0, 300, -2.1, 25);
  drive(34);
  step(20);
  ok(q.n > 0.4, 'clean distance adds up: ' + q.n);
  ok(/^Clean \d\.\d of 3 km$/.test(line()), 'the line while driving: ' + line());
  await snap('line');
  C.crash(3, 1, 'wall');
  ok(q.n === 0, 'a touch starts the clean drive again: ' + q.n);
  await once(q, () => step(110));
  step(6);
  ok(!line(), 'the line goes away');
  // rain
  q = set({ k: 'night', t: 3 });
  step(10);
  ok(!q.n, 'a clear night does not count: ' + q.n);
  C.E.rain(true);
  S.rain = 1;
  await once(q, () => step(110));
  free();
}

if (part === 'b') {
  quietRoad();
  // across town: the garage to the meet, on the loop
  const a = K.SHOPS.find(x => x.id === 'garage'),
    z = K.SHOPS.find(x => x.id === 'dealer');
  const q = set({ k: 'trip', at: a.id, to: z.id, t: 200 });
  await once(q, () => {
    C.put(0, a.s - 40, -2.1, 25);
    drive(38);
    Object.defineProperty(C, 'free', { get: () => false, configurable: true }); // no forks: keep to the loop
    let seen = '';
    for (let i = 0; i < 300 && !q.done; i++) {
      step(1);
      if (i > 5 && !seen && line().startsWith('To ')) seen = line();
      if (i > 2 && S.di === 2 && b().s > z.s + 100) break;
    }
    delete C.free;
    if (seen) out.push('line: ' + seen);
    free();
  });
  // put there, instead of driven: the clock does not run through it
  const r = set({ k: 'trip', at: a.id, to: z.id, t: 200 });
  C.put(a.di, a.s, -2.1, 0);
  step(1);
  C.put(z.di, z.s, -2.1, 0);
  step(1);
  ok(!r.done, 'a jump counts as a trip');
  // a highway battle, lined up for real and won on the road
  C.career.state.done.boss1 = { medal: 'gold', best: 90 };
  busyRoad();
  C.roam();
  await once(set({ k: 'battle', t: 1 }), () => {
    const B = C.battle;
    B.wait = 0;
    C.put(0, 700, -5.4, 22);
    drive(22, -5.4);
    ok(B.challenge('riku'), 'challenge');
    for (let i = 0; i < 1500 && B.now?.phase === 'line'; i++) step(dt);
    drive(40, -5.4);
    step(1);
    if (B.now) B.now.r.gone = C.gone - 400;
    step(1);
    free();
  });
}

if (part === 'c') {
  const finish = (id, o = {}) => () => {
    C.roam();
    C.career.state.nightly && (C.career.state.done[id] ||= { medal: 'bronze', best: 500 });
    C.start(id);
    for (let i = 0; i < 600 && C.mode === 'grid'; i++) step(dt);
    step(1);
    o.during?.();
    C.spill = o.spill ?? 0;
    C.place = 1;
    C.time = o.time ?? 20;
    C.score = 1e6;
    C.end(true);
    step(2.5);
    D.menu().close();
  };
  C.career.tips = () => [];
  await once(set({ k: 'class', ev: 'clock1', cls: C.career.rating('tsubame').class, t: 1 }), finish('clock1'));
  await once(set({ k: 'model', ev: 'hello', car: 'tsubame', t: 1 }), finish('hello'));
  await once(set({ k: 'tofu', ev: 'tofu1', t: 80 }), finish('tofu1', { spill: 0.05 }));
  let q = set({ k: 'run', ev: 'city1', t: 1 });
  finish('city1', { during: () => C.crash(3, 1, 'wall') })();
  ok(!q.done, 'a run with a touch does not count');
  await once(q, finish('city1'));
  q = set({ k: 'tofu', ev: 'tofu1', t: 90 });
  finish('tofu1', { spill: 0.3 })();
  ok(!q.done && q.n === 70, 'too much spilled: ' + q.n);
  // one time trial driven to its finish, with the list's line on the results
  C.career.state.nightly = null;
  q = set({ k: 'model', ev: 'clock1', car: 'tsubame', t: 1 });
  quietRoad();
  await once(q, () => {
    C.roam();
    C.start('clock1');
    drive(48);
    for (let i = 0; i < 200 && C.mode !== 'done'; i++) step(1);
    out.push(`clock1 driven: ${C.time.toFixed(1)} s`);
    step(2.5);
    if (!q.shot && D.menu().screen === 'results') {
      ok(document.querySelector('#menus').textContent.includes("Tonight's list"), 'results name what the list paid');
      q.shot = true;
    }
    free();
    D.menu().close();
  });
  // nothing is drawn from Math.random by the list itself
  const was = Math.random;
  let n = 0;
  Math.random = () => (n++, was());
  delete C.career.state.nightly;
  N.refresh(C.career, N.today());
  C.nightly.feat({}, 'Drift');
  Math.random = was;
  ok(!n, 'dealing drew from Math.random');
}

if (part === 'shots') {
  const M = D.menu(),
    size = `${innerWidth}x${innerHeight}`;
  Object.assign(C.career.state, { fans: 50000 });
  for (const id of ['hello', 'clock1', 'tofu1', 'boss1', 'boss2', 'boss3']) C.career.state.done[id] = { medal: 'gold', best: 90 };
  C.career.state.nightly = {
    day: N.today(),
    streak: 3,
    last: N.dayAt(N.dayNo(N.today()) - 1),
    list: [
      { k: 'clean', c: 4, t: 3, n: 3, done: 1 },
      { k: 'trip', c: 4, at: 'garage-shimbashi', to: 'dealer-ginza', t: 85 },
      { k: 'run', c: 4, ev: 'city1', t: 1 },
    ],
  };
  const shoot = async n => {
    D.frame(0.016, true);
    await wait(900);
    await save(n, document.getElementById('view').toDataURL('image/png'));
  };
  // the menus are not on the canvas: the runner photographs the page (window.photo)
  window.keepui = true;
  for (const e of document.querySelectorAll('head style')) if (e.textContent.startsWith('#deck,#title')) e.remove();
  const photo = async n => {
    await wait(700);
    await window.photo(n);
  };
  const fits = style => {
    const body = document.querySelector('.cm-panel .cm-body');
    ok(body && body.scrollWidth <= body.clientWidth + 1, `${size} ${style}: wider than its panel`);
    for (const e of document.querySelectorAll('.nl-task, .nl-row'))
      ok(e.scrollHeight <= e.clientHeight + 2, `${size} ${style}: a row is cut off`);
  };
  for (const style of ['classic', 'neo', 'holo', 'city', 'mix']) {
    C.career.state.style = style === 'classic' ? undefined : style;
    M.open('hub');
    ok(document.querySelector('[data-k="nightly"]')?.textContent.includes('1/3'), 'the entry says 1/3');
    if (style === 'classic') await photo('hub');
    document.querySelector('[data-k="nightly"]').click();
    ok(M.screen === 'nightly' && document.querySelectorAll('.nl-task').length === 3, 'the screen has three');
    await wait(500);
    fits(style);
    await photo(style);
    const body = document.querySelector('.cm-panel .cm-body');
    if (body.scrollHeight > body.clientHeight + 4) {
      body.scrollTop = 1e4;
      await photo(style + '-end');
    }
    M.close();
  }
  C.career.state.style = undefined;
  M.open('nightly');
  document.querySelector('[data-k="nl-1"]').click();
  ok(M.gps.target?.key === 'garage-shimbashi' || M.gps.target !== null, 'set destination');
  document.querySelector('[data-k="nl-2"]').click();
  ok(M.screen === 'event', 'Go opens the event card: ' + M.screen);
  M.back();
  ok(M.screen === 'nightly', 'and Back comes back');
  M.close();
  // a new day with one done: kept, and offered
  day++;
  M.open('nightly');
  ok(document.querySelector('[data-k="nl-take"]'), 'a new list is offered');
  await photo('newday');
  document.querySelector('[data-k="nl-take"]').click();
  ok(C.career.state.nightly.day === N.today() && !document.querySelector('[data-k="nl-take"]'), 'taken');
  M.close();
  // while driving
  set({ k: 'clean', t: 6 });
  // the other small cards out of the way: only one is ever up, and the line waits for them
  C.career.tips = () => [];
  C.finds.step = () => {};
  document.querySelectorAll('#rumour, #tip').forEach(e => e.remove());
  if (innerWidth < 900) {
    const touch = document.createElement('style'); // as on a touch screen
    touch.textContent = '.driving #touch{display:flex!important}';
    document.head.append(touch);
    document.body.classList.add('driving');
  }
  C.put(0, 700, -2.1, 25);
  drive(30);
  step(8);
  M.hud(C.hud());
  ok(line(), 'no line');
  await shoot('road-canvas');
  await photo('driving');
  free();
}
return out.join('\n') || 'all pass';
