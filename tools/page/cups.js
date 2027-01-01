// Night cups in the game. node tools/page.mjs OUT page/cups.js PART=rate CUPS=sodium+neon PACES=[0.9] TRIES=10 FROM=0 CARX=auto TUNE={}
// PART=rate: whole cups driven by the automatic drivers (racer.js, citypilot.js, passdriver.js, slider.js). 0.9 is an average driver, 1 a good
// one, 0.8 a poor one. Prints the places round by round and at the end. CARX=one car for all, else a car of the cup's class.
// PART=flow: a second copy of the game in a frame, with its buttons, fades and real reloads: a whole cup from the first round to the shelf,
// leaving and closing at every moment, pay exactly once. PART=shots: every screen, WHAT=menus|road|shelf (run it at the three sizes).
// PART=rewind: rewind in a round of every kind, the same drive after it, three times and no more.
const part = 'PART',
  KEY = 'mayonaka.campaign',
  cups = await import('./js/cups.js'),
  { CUP, table, enter } = cups,
  ALL = cups['CU' + 'PS'], // tools/page.mjs would put the word after NAME= in place of the name
  { EVENTS } = await import('./js/career.js'),
  out = [];
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`);
  return v;
};
const CARS = { sodium: 'tsubame', neon: 'suisei', touge: 'raiden', wangan: 'raiden', moonrise: 'gekko', oldtown: 'suisei', snowsea: 'raiden' };

if (part === 'rate') {
  window.D_ = D;
  const { profile } = await import('./js/drive.js'),
    { passDriver } = await import('./tools/passdriver.js'),
    { slider } = await import('./tools/slider.js'),
    pass = await import('./js/passroad.js'),
    tower = await import('./js/garageroad.js'),
    { farOf } = await import('./js/places.js');
  eval(RACER);
  await new Promise(r => {
    const s = document.createElement('script');
    s.src = 'tools/citypilot.js';
    s.onload = r;
    document.head.append(s);
  });
  D.shot({ d: 0, s: 478 });
  const c = C.career,
    st = c.state;
  c.pickStarter('tsubame');
  C.enterMode();
  S.run = true;
  C.E.pop = () => {};
  C.E.toast = () => {};
  C.E.showResults = () => {};
  C.save = () => {};
  C.replay.tick = () => {};
  for (const e of EVENTS) st.done[e.id] = { medal: 'gold', best: 60 };
  const tune = JSON.parse('TUNE');
  let seed = 11,
    stuck = 0;
  const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
    // turned round or standing against something: the drivers cannot reverse, so they press R after two seconds, as a person would
    unstick = f => {
      let t = 0;
      return () => {
        f();
        const b = C.body;
        t = C.mode === 'run' && C.time > 4 && (b.speed < 3 || (C.ev.kind === 'ring' && Math.cos(b.psi) < 0)) ? t + 1 / 60 : 0;
        if (t > 2) {
          t = 0;
          stuck++;
          C.recover();
        }
      };
    },
    // out on the big map, on an empty road (after tools/page/kurokami.js): 0.93 of the pace is the share of the tyres used
    farDriver = (ev, b, pace) => {
      const far = farOf(ev.di),
        L = far.len,
        dir = ev.dir || 1,
        M = Math.ceil(L / 4) + 1,
        want = new Float32Array(M),
        skill = pace * 0.93,
        clamp = (x, a, z) => Math.max(a, Math.min(z, x)),
        wrap = a => a - Math.round(a / 6.2831853) * 6.2831853;
      for (let i = 0; i < M; i++)
        want[i] = Math.min(90, Math.sqrt((b.spec.grip * 9.81 * skill) / Math.max(1e-4, Math.abs(far.path.curve(Math.min(L, i * 4))) * 0.97)));
      for (let q = 1; q < M; q++) {
        const i = dir > 0 ? M - 1 - q : q;
        want[i] = Math.min(want[i], Math.sqrt((want[i + dir] ?? 90) ** 2 + 2 * b.spec.brake * 9.81 * 0.62 * skill * 4));
      }
      C.read = () => {
        const s = clamp(b.s + dir * (6 + b.speed * 0.36), 1, L - 1),
          v = want[clamp(Math.round((b.s + dir * b.speed * 0.12) / 4), 0, M - 1)],
          k = far.path.curve(clamp(s + dir * 10, 1, L - 1)),
          p = far.path.pos(s, clamp(k * 170, -1, 1) * 0.6),
          m = far.path.pos(b.s, b.lat),
          e = wrap(Math.atan2(p.x - m.x, m.z - p.z) - far.path.at(b.s).a - b.psi);
        return Object.assign(C.inp, {
          steer: clamp(e * 2.4 - b.r * 0.06, -1, 1),
          gas: b.speed < v ? clamp((v - b.speed) * 0.5, 0.2, 1) : 0,
          brake: b.speed > v + 1 ? clamp((b.speed - v) * 0.4, 0.2, 1) : 0,
          hand: 0,
          nos: 0,
        });
      };
      return () => {};
    },
    drive = pace => {
      const ev = C.ev,
        b = C.body;
      if (ev.far) return farDriver(ev, b, pace);
      if (ev.kind === 'ring') {
        C._rc = null;
        const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet });
        return () => window.racer(C, S, { prof, k: pace, wait: 0.22 });
      }
      if (ev.kind === 'street') return () => window.citypilot(C, { profile, k: pace });
      if (ev.kind === 'pass') {
        const d = passDriver(D, C, S, pass, { skill: pace * 0.9, keys: false });
        d.go(ev.dir || 1);
        return () => {};
      }
      const d = slider(tower, { dir: ev.dir || 1, want: 0.18, dare: 0.95 * (pace / 0.95) ** 2, tight: 1 / 28, at: 1.6, straight: -1, lag: 0.05 });
      C.read = () => Object.assign(C.inp, d(b, 1 / 60));
      return () => {};
    };
  for (const id of 'CUPS'.split('+')) {
    const cup = CUP[id],
      car = 'CARX' === 'auto' ? CARS[id] : 'CARX';
    Object.assign(cup.base, tune[id] || {});
    if (!c.owns(car)) c.addCar(car);
    for (const k of JSON.parse('PACES')) {
      const ends = [0, 0, 0, 0, 0, 0],
        rows = [],
        sums = cup.rounds.map(() => []),
        shares = cup.rounds.map(() => []),
        gaps = cup.rounds.map(() => []);
      const t0 = performance.now();
      for (let i = FROM; i < FROM + TRIES; i++) {
        seed = 1000 + i * 77;
        C.roam();
        c.select(car);
        const r = enter(c, id, car, 5000 + i * 7919);
        if (!r.ok) return r.why;
        let res = null;
        for (let n = 0; n < cup.rounds.length; n++) {
          if (!C.cup.start()) return 'no start';
          // an average driver is not the same every night: a few percent either way
          const f = unstick(drive(k + (rnd() - 0.5) * 0.06));
          for (let t = 0; t < 500 * 60 && (C.mode === 'grid' || C.mode === 'run'); t++) step(1 / 60, {}, f);
          delete C.read;
          res = C.cup.out;
          if (!res) return `round ${n + 1} of ${id} never ended: ${C.time.toFixed(0)} s, ${C.gone | 0} of ${C.dist | 0} m, ${C.road} ${C.body.s | 0}`;
          C.result = null;
          if (res.times && res.time) shares[n].push(res.time / (res.times.reduce((a, t) => a + t) / res.times.length));
          sums[n].push(res.place);
          gaps[n].push(
            res.times ? (res.time || 999) - Math.min(...res.times) : Math.round(C.gone - Math.max(...C.rivals.map(q => q.gone))),
          );
        }
        ends[res.end - 1]++;
        rows.push(res.done.map(o => o.indexOf('0') + 1).join('') + '>' + res.end);
      }
      out.push(
        `${id} ${car} driver ${k}: places at the end ${ends.join(' ')}  won ${ends[0]}, podium ${ends[0] + ends[1] + ends[2]} of ${TRIES}  ${rows.join(' ')}`,
        ...sums.map((p, n) => `   round ${n + 1} mean ${(p.reduce((a, b) => a + b) / p.length).toFixed(1)}  to the best rival ${gaps[n].map(g => +g.toFixed(1)).join(' ')}`),
        `   the driver's time against the mean of the five: ${shares.map(p => p.map(x => x.toFixed(3)).join(' ') || '-').join(' | ')}`,
        `   ${((performance.now() - t0) / 1000).toFixed(0)} s, R pressed ${stuck} times`,
      );
    }
  }
  return out.join('\n');
}

if (part === 'flow') {
  const done = {};
  for (const e of EVENTS) if (e.chapter < 3) done[e.id] = { medal: 'gold', best: 60 };
  localStorage[KEY] = JSON.stringify({ cash: 1e6, fans: 9000, at: 9, cars: { tsubame: {}, raiden: {} }, current: 'tsubame', done });
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;border:0';
  let w, c, camp, menu;
  const wait = ms => new Promise(f => setTimeout(f, ms)),
    load = async act => {
      const old = frame.contentWindow?.__drive;
      act();
      for (let i = 0; i < 600; i++) {
        await wait(100);
        const d = frame.contentWindow?.__drive;
        if (d?.ready && d !== old) break;
      }
      w = frame.contentWindow;
      await w.__drive.startCampaign();
      camp = w.__drive.camp();
      c = camp.career;
      menu = w.__drive.menu();
      camp.E.busy = () => menu.isOpen; // without the loop the first fade never ends
      camp.E.shop('garage'); // without its loop the page does later fades at once
      menu.close();
      camp.workshop.leave();
      camp.roam();
    },
    reload = () => load(() => w.location.reload());
  await load(() => {
    frame.src = 'index.html?dev';
    document.body.append(frame);
  });
  const q = k => w.document.querySelector(`.cm-screen [data-k="${k}"]`),
    shown = () => w.document.querySelector('.cm-screen')?.textContent || '',
    tap = k => (q(k) ? q(k).click() : ok(false, `no button ${k} on ${menu.screen}`)),
    stored = () => JSON.parse(w.localStorage[KEY]),
    still = () => (camp.read = () => Object.assign(camp.inp, { gas: 0, brake: 1, steer: 0, hand: 0, nos: 0 })),
    run = (sec, stop = () => false) => {
      for (let t = 0; t < sec * 60 && !stop(); t++) camp.update(1 / 60);
    },
    go = () => (still(), run(6, () => camp.mode === 'run' && camp.time > 1)),
    // over the line in this place: a pilot is not needed to test the rest
    finish = async place => {
      const ev = camp.ev;
      go();
      if (ev.type === 'race') {
        const R = [...camp.rivals].sort((a, b) => b.gone - a.gone);
        R.forEach((r, i) => (r.gone = camp.dist + (i < place - 1 ? 40 - i * 5 : -40 - i * 5)));
        if (camp.cr) for (const r of R) r.city.u += r.gone - camp.cr.gone;
        camp.place = place;
        const { race } = camp;
        camp.race = () => {};
        camp.gone = camp.dist + 1;
        camp.rules(0);
        camp.race = race;
      } else {
        const t = [...ev.times].sort((a, b) => a - b);
        camp.time = place === 1 ? t[0] - 1 : (t[place - 2] || 0) + 0.001;
        camp.end(true);
      }
      run(4, () => menu.isOpen);
      delete camp.read;
    };

  // ---------- the screen, and entering
  menu.open('hub');
  tap('cups');
  ok(menu.screen === 'cups' && w.document.querySelectorAll('.cup-card').length === 7, 'Cups in the menu, seven cards');
  ok(!!q('cup-sodium') && !!q('cup-touge') && !q('cup-wangan') && !q('cup-moonrise'), 'chapter 3: three are open');
  menu.close();
  c.select('raiden');
  menu.open('cups');
  tap('cup-sodium');
  ok(!c.state.cup && q('cup-sodium').getAttribute('aria-disabled') === 'true', 'a class A car is refused');
  menu.close();
  c.select('tsubame');
  menu.open('cups');
  tap('cup-neon');
  ok(camp.cup.on && camp.ev.id === 'cup-neon-1' && !menu.isOpen, 'Enter goes to the line of the first round');
  ok(stored().cup?.id === 'neon', 'and the cup is in the save');
  ok(camp.rivals.length === 5, 'five rivals beside you');
  // leaving before the start costs nothing
  menu.open('hub');
  ok(['map', 'garage', 'setup', 'dealer', 'legends', 'records-x', 'casual', 'nightly', 'cups', 'again'].every(k => !q(k)), 'no way out of the round but its own');
  tap('quit');
  ok(!camp.cup.on && camp.mode === 'roam' && c.state.cup.done.length === 0, 'left at the line: nothing lost');
  // round 1
  menu.open('cups');
  tap('cup-next');
  await finish(2);
  ok(menu.screen === 'cupResult' && c.state.cup.done.length === 1 && c.state.cup.done[0].indexOf('0') === 1, `round 1: ${c.state.cup.done}`);
  ok(/You/.test(shown()) && w.document.querySelectorAll('.cup-table tbody tr').length === 6 && !!w.document.querySelector('.cup-quote'), 'the table and a line from a rival');
  ok(stored().cup.done.length === 1, 'and it is in the save');
  // to the garage and back, by the buttons
  tap('garage');
  ok(menu.screen === 'garage' && c.state.cup.done.length === 1, 'to the garage from there');
  tap('back');
  ok(menu.screen === 'cupResult', 'and back to the table');
  tap('next');
  ok(!menu.isOpen && camp.mode === 'roam', 'Later: free roam');
  run(2);
  // another event in between, and another car
  c.select('raiden');
  camp.save();
  camp.start('hello');
  go();
  camp.roam();
  ok(c.state.cup.done.length === 1, 'another event in between changes nothing');
  await reload();
  ok(c.state.cup?.done.length === 1 && c.state.current === 'raiden', 'the cup is there after a reload');
  menu.open('cups');
  tap('cup-next');
  ok(c.state.current === 'tsubame' && camp.ev.city && camp.rivals.length === 5, 'the next round is downtown, in the car of the cup');
  // rewinding a little in the middle keeps the round
  go();
  run(3);
  ok(c.state.cup.live === 1 && stored().cup.live === 1, 'on the road the save knows it');
  // a crash of the page never says goodbye
  const middle = w.localStorage[KEY];
  await load(() => {
    w.addEventListener('pagehide', () => (w.localStorage[KEY] = middle));
    w.location.reload();
  });
  ok(c.state.cup.done.length === 1 && !c.state.cup.live, 'a page that crashed: the round can be driven again');
  // closed in the middle
  menu.open('cups');
  tap('cup-next');
  go();
  run(2);
  const cash = c.state.cash;
  await reload();
  ok(c.state.cup.done.length === 2 && c.state.cup.done[1].length === 5, `closed in the middle: round 2 left (${c.state.cup.done})`);
  ok(/left round 2/.test(w.document.getElementById('toast').textContent), 'and it says so: ' + w.document.getElementById('toast').textContent);
  await reload();
  ok(c.state.cup.done.length === 2 && c.state.cash === cash, 'loading again takes nothing more');
  // quitting takes two presses
  menu.open('cups');
  tap('cup-next');
  go();
  menu.open('hub');
  tap('quit');
  ok(camp.cup.on && menu.screen === 'hub', 'the first press on Leave only warns');
  tap('quit');
  ok(!camp.cup.on && c.state.cup.done.length === 3 && c.state.cup.done[2].length === 5 && camp.mode === 'roam', 'the second leaves: no points, the cup goes on');
  // the last round, left as well: the end is still shown, once
  menu.open('cups');
  tap('cup-next');
  await finish(1);
  ok(menu.screen === 'cupResult' && !c.state.cup && !!c.state.cups?.neon, `the end of the cup: ${JSON.stringify(c.state.cups)}`);
  const pay = [3200000, 1800000, 1000000][c.state.cups.neon[0] - 1] || 0;
  ok(c.state.cash === cash + pay && stored().cash === c.state.cash, `paid ${pay} for place ${c.state.cups.neon[0]}`);
  tap('next');
  run(3);
  ok(c.state.cash === cash + pay && !menu.isOpen, 'and only once');
  await reload();
  ok(c.state.cash === cash + pay && !c.state.cup, 'also after a reload');

  // ---------- a whole cup won: the pass, the garage, the shelf
  c.select('raiden');
  camp.fit();
  menu.open('cups');
  tap('cup-touge');
  const had = c.state.cash;
  for (let i = 0; i < 3; i++) {
    ok(camp.cup.on && camp.ev.times?.length === 5 && camp.ev.id === `cup-touge-${i + 1}` && !camp.rivals.length, `round ${i + 1}: ${camp.ev.name}, ${camp.road}`);
    go();
    const hud = camp.hud();
    ok(hud.par === Math.min(...camp.ev.times) && hud.beat && /round/.test(hud.head), `the HUD: ${hud.head}, ${hud.beat}${hud.par.toFixed(1)}`);
    if (i === 1) {
      // out of time: last, one point
      camp.time = camp.par[2] * 1.3 + 0.1;
      run(4, () => menu.isOpen);
      ok(c.state.cup.done[1].at(-1) === '0', 'out of time is the last place');
    } else await finish(1);
    ok(menu.screen === 'cupResult', 'the table');
    if (i < 2) tap('cup-next');
  }
  ok(!c.state.cup, 'the cup is over');
  const place = c.state.cups.touge[0];
  ok(c.state.cash === had + ([4400000, 2600000, 1750000][place - 1] || 0), `place ${place}: ${c.state.cash - had}`);
  tap('next');
  // win the first cup for certain
  c.select('tsubame');
  camp.fit();
  menu.open('cups');
  tap('cup-sodium');
  for (let i = 0; i < 3; i++) {
    await finish(1);
    if (i < 2) tap('cup-next');
  }
  ok(c.state.cups.sodium.join() === '1,1,1' && /is yours/.test(shown()), 'the Sodium cup is won');
  tap('next');
  camp.E.shop('garage');
  ok(camp.workshop.shelf?.children.length === 2, 'and stands on the shelf');
  menu.close();
  menu.open('records');
  ok(/Night cups/.test(shown()) && /Sodium cup/.test(shown()), 'and in Records');
  menu.close();
  camp.workshop.leave();
  camp.roam();
  // the last round left while far ahead: still first, and shown in free roam
  menu.open('cups');
  tap('cup-sodium');
  const b4 = c.state.cash;
  await finish(1);
  tap('cup-next');
  await finish(1);
  tap('cup-next');
  go();
  menu.open('hub');
  tap('quit');
  tap('quit');
  ok(!c.state.cup && c.state.cups.sodium[1] === 2, `left the last round: ${c.state.cups.sodium}`);
  const got = c.state.cash - b4;
  still();
  run(8, () => menu.isOpen);
  ok(menu.screen === 'cupResult', 'the end is shown once you are in free roam');
  tap('next');
  run(3);
  ok(!menu.isOpen && c.state.cash - b4 === got && got > 0 && got <= 1400000 * 0.36, `a second time pays less: ${got}`);
  delete camp.read;
  // entering another asks first
  menu.open('cups');
  tap('cup-sodium');
  menu.open('hub');
  tap('quit');
  menu.open('cups');
  tap('cup-neon');
  ok(c.state.cup.id === 'sodium' && !camp.cup.on, 'another cup: the first press asks');
  tap('cup-neon');
  ok(c.state.cup.id === 'neon' && camp.cup.on, 'the second enters it');
  // a new save in the middle of a round
  go();
  c.replace({ cars: { momo: {} }, current: 'momo' });
  camp.cup.replaced();
  ok(!camp.cup.on && camp.mode === 'roam' && !c.state.cup, 'another save in the middle of a round');

  // ---------- the two cups on the big map: each round in its place, a reload in the middle, pay once, the shelf
  const far = {};
  for (const e of EVENTS) if (e.chapter < 5) far[e.id] = { medal: 'gold', best: 60 };
  for (const [id, car, roads, pay] of [
    ['oldtown', 'suisei', ['shibuya', 'chuo', 'asakusa'], [7500000, 4200000, 3200000]],
    ['snowsea', 'raiden', ['shonan', 'kurokami', 'kurokami'], [12000000, 6800000, 4000000]],
  ]) {
    c.replace({ cash: 1e6, cars: { [car]: {} }, current: car, done: far });
    camp.save();
    await reload();
    menu.open('cups');
    tap('cup-' + id);
    for (let i = 0; i < 3; i++) {
      if (i) {
        // from the menu after a fresh page: nothing of the place is built
        await reload();
        ok(c.state.cup?.done.length === i, `${id}: ${i} rounds after a reload`);
        menu.open('cups');
        tap('cup-next');
      }
      const ev = camp.ev;
      ok(
        camp.cup.on && ev.id === `cup-${id}-${i + 1}` && camp.road === roads[i] && Math.abs(camp.body.s - ev.s) < 20,
        `${id} round ${i + 1}: ${ev?.name}, ${camp.road} at ${camp.body.s.toFixed(0)}`,
      );
      if (ev.far) ok(!!w.__drive.world?.[ev.di], `${id} round ${i + 1}: its place is built on the line`);
      go();
      ok(camp.mode === 'run' && c.state.cup.live === 1, 'on the road');
      await finish(1);
      ok(menu.screen === 'cupResult', 'the table');
    }
    ok(!c.state.cup && c.state.cups?.[id]?.join() === '1,1,1' && c.state.cash === 1e6 + pay[0], `${id} won, paid ${c.state.cash - 1e6}`);
    tap('next');
    await reload();
    ok(c.state.cash === 1e6 + pay[0] && c.state.cups[id].join() === '1,1,1', 'and once only');
  }
  camp.E.shop('garage');
  ok(camp.workshop.shelf?.children.length === 2, 'the shelf holds it');
  out.push(bad ? `FAILED ${bad}` : 'all of it right');
  return out.join('\n');
}

if (part === 'shots') {
  window.keepui = 1;
  const what = 'WHAT',
    c = C.career,
    st = c.state,
    M = D.menu();
  D.shot({ d: 0, s: 478 });
  c.pickStarter('tsubame');
  c.addCar('raiden');
  c.select('tsubame');
  st.cash = 4210000;
  st.fans = 9100;
  for (const e of EVENTS) if (e.chapter < 4) st.done[e.id] = { medal: 'gold', best: 60 };
  C.enterMode();
  C.roam();
  C.save = () => {};
  C.put(0, 380, -2.1);
  C.E.shop('garage');
  M.close();
  C.workshop.leave();
  C.roam();
  const { settle, times } = await import('./js/cups.js');
  if (what === 'menus') {
    M.open('hub');
    await photo('hub');
    M.close();
    M.open('cups');
    await photo('cups');
    M.close();
    enter(c, 'neon', 'tsubame', 77);
    let o = settle(st, '102345');
    M.results({ cup: 1 }, { cup: o });
    await photo('round');
    M.close();
    settle(st, '350142');
    M.open('cups');
    await photo('cups-on');
    const body = document.querySelector('.cm-screen .cm-body');
    body.scrollTop = 420;
    await photo('cups-on2');
    M.close();
    settle(st, '012345');
    M.results({ cup: 1 }, { cup: settle(st, '012345') });
    await photo('end');
    M.close();
    enter(c, 'touge', 'tsubame', 3);
    settle(st, '123045');
    settle(st, '213045');
    o = settle(st, '213405');
    M.results({ cup: 1 }, { cup: o });
    await photo('end-lost');
    M.close();
    M.open('records');
    await photo('records');
    M.close();
    enter(c, 'neon', 'tsubame', 77);
    C.cup.start();
    step(6);
    M.open('hub');
    await photo('pause');
  }
  if (what === 'road') {
    c.select('raiden');
    for (const [id, i, sec] of [
      ['neon', 0, 14],
      ['neon', 1, 12],
      ['touge', 1, 9],
      ['touge', 2, 8],
    ]) {
      if (id === 'neon') c.select('tsubame');
      enter(c, id, id === 'neon' ? 'tsubame' : 'raiden', 77);
      for (let k = 0; k < i; k++) settle(st, '102345');
      C.cup.start();
      step(sec, { gas: true });
      document.body.classList.add('driving', 'camp');
      M.hud(C.hud());
      D.frame(0.016, true);
      await photo(`road-${id}${i + 1}`);
      C.end(true);
      step(0.5);
      M.hud(C.hud());
      D.frame(0.016, true);
      await photo(`end-${id}${i + 1}`);
      C.roam();
    }
  }
  if (what === 'shelf') {
    for (const n of [1, ALL.length]) {
      st.cups = Object.fromEntries(ALL.slice(0, n).map(q => [q.id, [1, 1, 1]]));
      C.E.shop('garage');
      D.frame(0.5, true);
      D.frame(0.5, true);
      await photo('shelf' + n);
      M.close();
      D.frame(1, true);
      await snap('room' + n);
      C.workshop.leave();
      C.roam();
    }
  }
  return 'done';
}
// ---------------------------------------------------------------- rewind in a round, the same drive again after it, three times and no more
if (part === 'rewind') {
  const dt = 1 / 60,
    h = D.held,
    b = C.body,
    R = C.rewind,
    st = C.career.state;
  D.shot({ d: 0, s: 478 });
  C.career.pickStarter('tsubame');
  C.enterMode();
  S.run = true;
  C.E.showResults = () => {};
  C.E.pop = () => {};
  C.save = () => {};
  for (const e of EVENTS) st.done[e.id] = { medal: 'gold', best: 60 };
  const one = () => {
      S.t += dt;
      C.update(dt);
    },
    seen = () => [C.time, b.s, b.lat, b.u, ...C.rivals.flatMap(r => (r.city ? [r.city.u, r.city.e] : [r.s ?? r.g, r.lat]))],
    press = i => {
      h.gas = i % 97 < 80;
      h.left = i % 50 < 6;
      h.right = i % 50 > 25 && i % 50 < 32;
    };
  for (const [id, n] of [
    ['neon', 0],
    ['neon', 1],
    ['touge', 0],
    ['touge', 2],
  ]) {
    delete st.cup;
    st.cars.tsubame.parts = {};
    enter(C.career, id, 'tsubame', 3);
    while (st.cup.done.length < n) st.cup.done.push(['me', ...CUP[id].field.map(q => q[0])]);
    C.cup.start();
    h.gas = h.left = h.right = h.rew = false;
    while (C.mode === 'grid') one();
    const log = [];
    let i = 0,
      worst = 0,
      used = 0,
      twice = 0;
    const go = k => {
      for (let j = 0; j < k; j++, i++) {
        press(i);
        one();
        const now = seen(),
          then = log[i];
        if (then) {
          twice++;
          now.forEach((v, q) => (worst = Math.max(worst, Math.abs(v - then[q]))));
        }
        log[i] = now;
      }
    };
    go(420);
    for (let k = 0; k < 4; k++) {
      const at = C.time;
      h.gas = h.left = h.right = false;
      h.rew = true;
      for (let j = 0; j < 80; j++) one();
      h.rew = false;
      one();
      for (let j = 0; R.on && j < 200; j++) one();
      if (C.time > at) break;
      used++;
      // one step has already gone by with other keys: put it right from the next rewind on by finding where we are
      i = log.findIndex(q => q[0] > C.time - dt / 2) + 1;
      go(200);
    }
    ok(used === 3 && C.mode === 'run', `${id} round ${n + 1}: ${used} rewinds, a fourth is refused`);
    ok(twice > 100 && worst < 0.01, `the same drive again for ${twice} steps: ${worst.toFixed(3)} m apart at most`);
    C.end(true);
    ok(st.cup ? st.cup.done.length === n + 1 && !st.cup.live : !!st.cups[id], 'and the round counts');
    C.roam();
  }
  out.push(bad ? `FAILED ${bad}` : 'all of it right');
  return out.join('\n');
}
return 'PART=rate, flow, rewind or shots';
