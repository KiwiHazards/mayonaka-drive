// Pink slips in the game. PART=flow: win, lose, quit early and late, the title button, reload and crash in the middle, a won car of a model
// already owned, winning a car back, and what the rival then drives. It plays in a second copy of the game in a frame, so reloads are real.
// PART=meet: the same through the real car meet, with its buttons and fades, and winning a car back chapters later.
// PART=rate: how often an average driver (tools/racer.js at DRIVERS=0.9) wins against a rival of their own class. RACES=races per car, ONLY=car,car.
const KEY = 'mayonaka.campaign',
  part = 'PART';
if (part === 'rate') {
  window.D_ = D;
  const { profile } = await import('./js/drive.js'),
    { raceFor, RACE } = await import('./js/slips.js'),
    { EVENTS } = await import('./js/career.js');
  eval(RACER);
  D.shot({ d: 0, s: 478 });
  const st = C.career.state;
  C.career.pickStarter('tsubame');
  C.enterMode();
  S.run = true;
  C.E.pop = () => {};
  C.E.showResults = () => {};
  C.save = () => {};
  // chapter 3, where the parts on both sides are middling
  for (const e of EVENTS) if (e.chapter < 3) st.done[e.id] = { medal: 'gold', best: 1 };
  Object.assign(RACE, JSON.parse('TUNE'));
  // one rival and one player car of each class
  const PAIRS = [['momo', 'riku'], ['tsubame', 'nao'], ['royale', 'hideo'], ['kagero', 'yuki'], ['suisei', 'emi'], ['raiden', 'shin'], ['gekko', 'sayo'], ['hakobi', 'riku'], ['shirakaba', 'yuki'], ['shinkiro', 'shin']].filter(p => 'ONLY' === 'ON' + 'LY' || 'ONLY'.split(',').includes(p[0]));
  let seed = SEED;
  const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
    out = [],
    total = {};
  for (const k of [DRIVERS]) {
    let won = 0,
      n = 0;
    const rows = [],
      gaps = [];
    for (const [car, rival] of PAIRS) {
      if (!C.career.owns(car)) C.career.addCar(car);
      C.career.select(car);
      let w = 0;
      for (let i = 0; i < RACES; i++) {
        C.roam();
        C.start(raceFor(rival, i));
        C._rc = null;
        // an average driver is not the same every night: a few percent either way
        const pace = k + (rnd() - 0.5) * 0.08,
          prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
        for (let t = 0; t < 400 * 60 && (C.mode === 'grid' || C.mode === 'run'); t++)
          step(1 / 60, {}, () => window.racer(C, S, { prof, k: pace, wait: 0.22 }));
        const win = !!C.result?.won;
        gaps.push(Math.round(C.gone - C.rivals[0].gone));
        w += win;
        C.result = null;
        delete C.read;
      }
      won += w;
      n += RACES;
      rows.push(`${car} ${C.career.rating(car).class} ${w}/${RACES}`);
    }
    gaps.sort((a, b) => a - b);
    out.push(`driver ${k}: won ${won}/${n} = ${Math.round((100 * won) / n)}%  (${rows.join(', ')})  gap at the end, median ${gaps[gaps.length >> 1]} m`);
  }
  return out.join('\n');
}

if (part === 'meet') {
  // The whole way round with the real buttons and fades, in a small copy that runs by itself: the offer at a meet, the race, the car lost,
  // and two chapters later the same rival still there to give it back.
  const { EVENTS } = await import('./js/career.js'),
    out = [],
    done = {},
    f = document.createElement('iframe'),
    wait = ms => new Promise(r => setTimeout(r, ms));
  let bad = 0;
  const ok = (v, what) => {
    if (!v) bad++;
    out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`);
    return v;
  };
  for (const e of EVENTS) if (e.chapter === 1) done[e.id] = { medal: 'gold', best: 60 };
  localStorage[KEY] = JSON.stringify({ cash: 1e6, fans: 6000, at: 9, cars: { kagero: { parts: { engine: 1, tyres: 2 } }, royale: { look: { paint: 2 } } }, current: 'royale', done });
  f.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:180px;z-index:99;border:0';
  f.src = 'index.html';
  document.body.append(f);
  const until = async (what, test, sec = 90) => {
    for (let i = 0; i < sec * 10; i++) {
      if (test()) return true;
      await wait(100);
    }
    return ok(false, `waited ${sec} s for ${what}`);
  };
  await until('the game', () => f.contentWindow?.__drive?.ready);
  const w = f.contentWindow,
    d = w.__drive;
  await d.startCampaign();
  d.cutTo('chase'); // the title's camera is orbit, and its button was not pressed
  const camp = d.camp(),
    menu = d.menu(),
    c = camp.career,
    M = camp.meet,
    q = k => w.document.querySelector(`.cm-screen [data-k="${k}"]`),
    tap = k => (q(k) ? q(k).click() : ok(false, `no button ${k} on ${menu.screen}`)),
    offer = () => q('offer-slips')?.textContent,
    // go to the meet, and to the car of the first rival who offers
    visit = async () => {
      await until('free roam', () => camp.mode === 'roam' && !menu.isOpen && !d.S.fade);
      camp.E.meet();
      await until('the meet', () => menu.screen === 'meet' && M.on);
    },
    find = id => {
      for (let i = 0; i < M.list.length + 1; i++) {
        if (offer() && (!id || M.now?.id === id)) return M.now;
        tap('next');
      }
      return null;
    },
    race = async () => {
      tap('offer-slips');
      ok(menu.screen === 'slip', 'the button opens the card');
      tap('no');
      ok(menu.screen === 'meet' && !!offer(), 'Not tonight goes back to the same car at the meet');
      tap('offer-slips');
      tap('stake');
      tap('sure');
      await until('the race', () => camp.slips.on);
      ok(!M.on && !M.group.visible && !M.taken.size && !M.list.length, 'the meet is packed away');
      ok(d.rig.id !== 'orbit', `the driving camera is back (${d.rig.id})`);
      ok(!menu.isOpen && camp.rivals.length === 1 && camp.rivals[0].o.group.visible && camp.rivals[0].o !== d.hero(), 'two cars on the line, no menu');
      await until('the lights', () => camp.mode === 'run', 240);
    },
    end = async won => {
      camp.read = () => Object.assign(camp.inp, { gas: 0, brake: 1, steer: 0, hand: 0, nos: 0 });
      if (won) camp.gone = camp.dist + 1;
      else camp.rivals[0].gone = camp.dist + 1;
      await until('the result', () => menu.screen === 'slipResult', 240);
      delete camp.read;
      tap(q('later') ? 'money' : 'next');
      await until('free roam', () => camp.mode === 'roam' && !menu.isOpen && !d.S.fade);
    };

  // someone at the meet offers, and only those who are willing
  let x = null;
  for (let i = 0; i < 5 && !x; i++) {
    await visit();
    const said = M.list.filter(y => y.id).map(y => y.id);
    x = find();
    if (!x) {
      out.push(`     nobody willing among ${said}`);
      tap('back');
    }
  }
  if (!ok(!!x, `offered at the meet by ${x?.id}: ${offer()}`)) return out.join('\n');
  const rival = x.id;
  ok(offer() === 'Pink slips' && camp.slips.offer(rival), 'the label says what it is');
  await race();
  const mine = c.state.slip.stake.mine;
  await end(false);
  ok(!c.owns(mine) && c.rivalCar(rival).car === mine, `lost the ${mine} to ${rival}`);

  // much later in the story, where this rival is no longer about
  for (const e of EVENTS) if (e.chapter < 5) c.state.done[e.id] = { medal: 'gold', best: 60 };
  c.addCar('suisei');
  let there = 0,
    inIt = 0;
  for (let i = 0; i < 40; i++) {
    M.seed = i * 7919 + 3;
    M.enter();
    const y = M.list.find(v => v.id === rival);
    there += !!y;
    inIt += y?.car === mine && y.o.id === mine;
    M.leave();
    camp.roam();
  }
  M.seed = null;
  ok(c.chapter() === 5 && there === 40 && inIt === 40, `chapter 5: ${rival} is at ${there} of 40 meets, in your ${mine} at ${inIt}`);
  await visit();
  ok(!find(), 'nobody asks again before 20 km');
  tap('back');
  c.state.stats.km += 25;
  await visit();
  x = find(rival);
  if (!ok(offer() === 'Win back your car', `${rival}: ${offer()}`)) return out.join('\n');
  await race();
  ok(camp.rivals[0].r.car === mine, `they race in the ${mine}`);
  await end(true);
  ok(c.owns(mine) && !c.state.slip.lost.length, `the ${mine} is home`);
  await visit();
  ok(find(rival) === null, 'and there is nothing more to win back');
  out.push(bad ? `FAILED ${bad}` : 'all of it right');
  return out.join('\n');
}

// ---------------------------------------------------------------- the flow
const { EVENTS, specOf } = await import('./js/career.js');
const out = [];
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`);
};
const done = {};
for (const e of EVENTS) if (e.chapter === 1) done[e.id] = { medal: 'gold', best: 60 };
const seed = { cash: 1e6, fans: 6000, at: 9, cars: { kagero: { parts: { engine: 1, tyres: 2 } }, royale: { look: { paint: 2 } } }, current: 'royale', done };
localStorage[KEY] = JSON.stringify(seed);
const frame = document.createElement('iframe');
frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;border:0';
let w, c, camp, menu;
const wait = ms => new Promise(f => setTimeout(f, ms));
const load = async act => {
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
};
await load(() => {
  frame.src = 'index.html?dev';
  document.body.append(frame);
});
const q = k => w.document.querySelector(`.cm-screen [data-k="${k}"]`),
  tap = k => {
    const e = q(k);
    if (!e) return ok(false, `no button ${k} on ${menu.screen}`);
    e.click();
  },
  focused = () => w.document.activeElement?.dataset?.k,
  run = (sec, f) => {
    for (let t = 0; t < sec * 60; t++) {
      camp.update(1 / 60);
      f?.();
      if (camp.mode !== 'grid' && camp.mode !== 'run' && camp.mode !== 'done') break;
    }
  },
  garage = () => Object.keys(c.state.cars).sort().join(' '),
  // stand still on the right: the pilot is not needed to decide a race here
  still = () => (camp.read = () => Object.assign(camp.inp, { gas: 0, brake: 1, steer: 0, hand: 0, nos: 0 })),
  rivalFor = () => Object.keys(camp.career.state.rec || {}).concat(['riku', 'taichi', 'saeko', 'nao', 'mari', 'hideo', 'gen', 'kaoru', 'yuki', 'jun', 'emi']).find(r => camp.slips.offer(r)),
  ready = () => {
    c.state.stats.km += 25; // far enough on for someone to ask again
    camp.roam();
    return rivalFor();
  },
  race = (r, car) => {
    const started = camp.slips.start(r, car);
    if (started) still();
    return started;
  },
  finish = won => {
    run(5); // past the lights
    if (won) camp.gone = camp.dist + 1;
    else camp.rivals[0].gone = camp.dist + 1;
    run(4);
    camp.update(1 / 60);
  };

// the card, the two steps and where the focus is
let r = ready();
ok(!!r, `a rival is willing (${r})`);
const before = garage();
menu.open('hub');
menu.slipCard(r);
ok(menu.screen === 'slip' && focused() === 'no', `the card opens with "Not tonight" focused (${focused()})`);
tap('stake');
ok(!camp.slips.on && focused() === 'keep', `the first press only asks again, focus on "keep my car" (${focused()})`);
tap('keep');
ok(!camp.slips.on && !c.state.slip && !!q('stake'), 'keeping the car puts nothing in the save');
tap('back');
ok(menu.screen === 'hub', 'Back returns to the screen underneath');
w.document.querySelector('.cm-screen [data-k="road"]').click();

// win
ok(race(r, 'royale'), 'the race starts');
ok(JSON.parse(w.localStorage[KEY]).slip?.stake?.mine === 'royale', 'the stake is written before the start');
const theirs = c.state.slip.stake.theirs.car;
finish(true);
ok(menu.screen === 'slipResult', 'a win shows its own results');
ok(c.owns(theirs) && c.owns('royale') && !c.state.slip.stake, `won the ${theirs}: ${garage()}`);
ok(!q('retry'), 'no retry');
if (q('later')) {
  tap('money');
} else tap('next');

// quit early, then quit late
r = ready();
let had = garage(),
  mine = Object.keys(c.state.cars).find(id => w.__drive && camp.slips.offer(r) && id);
const pickStake = async () => {
  const { canStake } = await import('./js/slips.js');
  return Object.keys(c.state.cars).find(id => canStake(c, r, id).ok);
};
mine = await pickStake();
ok(race(r, mine), `racing the ${mine} against ${r}`);
run(8);
menu.open('hub');
ok(!q('map') && !q('garage') && !q('dealer') && !q('setup') && !q('again'), 'no garage, map or restart while a car is on the line');
tap('quit');
ok(!camp.slips.on && garage() === had && !c.state.slip.stake, 'quit at 5 s: nothing changes');

ok(race(r, mine), 'raced again');
run(16);
menu.open('hub');
tap('quit');
ok(camp.slips.on && garage() === had, 'after 10 s the first press on Quit only warns');
tap('quit');
ok(!camp.slips.on && !c.owns(mine), `quit late: the ${mine} is gone (${garage()})`);
ok(c.rivalCar(r).car === mine, `${r} drives the ${mine}`);
menu.close();

// win it back
r = ready();
const holder = c.state.slip.lost.at(-1).r,
  lostCar = c.state.slip.lost.at(-1).car,
  lostLook = JSON.stringify(c.state.slip.lost.at(-1).kept);
const { offerKind, canStake } = await import('./js/slips.js');
ok(offerKind(c, holder) === 'back', `${holder} offers the ${lostCar} back`);
r = holder;
mine = Object.keys(c.state.cars).find(id => canStake(c, r, id).ok);
had = garage();
ok(race(r, mine), `putting up the ${mine} for it`);
ok(camp.rivals[0].r.car === lostCar, 'they race in it');
finish(true);
ok(c.owns(lostCar) && !c.state.slip.lost.some(x => x.r === holder), `won back: ${garage()}`);
// its book has grown by where it has been (js/history.js): everything else is as it was
const bare = car => JSON.stringify({ ...car, tale: undefined });
ok(bare(c.state.cars[lostCar]) === bare(JSON.parse(lostLook)), 'with its parts and look');
const pages = c.state.cars[lostCar].tale.l,
  old = JSON.parse(lostLook).tale?.l || '';
ok(pages.startsWith(old) && /l\w+\.\w+ r\w+\.\w+$/.test(pages), `and its book, lost and won back: ${pages}`);
if (q('later')) tap('money');
else tap('next');

// lose
r = ready();
mine = await pickStake();
had = garage();
ok(race(r, mine), `racing the ${mine} against ${r}`);
finish(false);
ok(!c.owns(mine) && c.rivalCar(r).car === mine, `lost the ${mine}: ${garage()}`);
tap('next');

// on the highway too
camp.roam();
ok(camp.battle.challenge(r) && camp.rivals[0].r.car === mine, `${r} brings the ${mine} to a highway battle`);
camp.roam();

// the rival in your car, in a story event: the same pace as before
const theirEvent = EVENTS.find(e => e.rivals.includes(r) && (!e.cls || camp.career.rivalCar(r, e.cls).car === mine));
if (theirEvent) {
  const pace = () => {
    camp.roam();
    camp.start(theirEvent.id);
    const x = camp.rivals.find(v => v.r.id === r),
      o = { car: x.r.car, power: x.spec.power, grip: x.spec.grip, top: x.spec.gears.at(-1) };
    camp.roam();
    return o;
  };
  const kept = c.state.slip,
    withIt = pace();
  c.state.slip = { ...kept, lost: [] };
  const without = pace();
  c.state.slip = kept;
  ok(withIt.car === mine && without.car !== mine, `${theirEvent.id}: ${r} shows up in the ${withIt.car}, not the ${without.car}`);
  ok(Math.abs(withIt.power - without.power) < 1 && Math.abs(withIt.grip - without.grip) < 1e-9 && Math.abs(withIt.top - without.top) < 1e-9, 'and is no quicker or slower than before');
}

const two = () => {
  if (Object.keys(c.state.cars).length < 2) for (const id of ['suisei', 'raiden', 'tsubame']) if (!c.owns(id)) return c.addCar(id);
};
// reload in the middle: early is nothing, late is a loss
two();
r = ready();
mine = await pickStake();
had = garage();
ok(race(r, mine), 'racing before an early reload');
run(8);
await load(() => w.location.reload());
ok(garage() === had && !c.state.slip.stake, `reload at 5 s: nothing changes (${garage()})`);
two();
r = ready();
mine = await pickStake();
had = garage();
ok(race(r, mine), 'racing before a late reload');
run(16);
await load(() => w.location.reload());
ok(!c.owns(mine) && !c.state.slip.stake && c.rivalCar(r).car === mine, `reload at 13 s loses the ${mine} (${garage()})`);
ok(/has your/.test(w.document.getElementById('toast').textContent), 'and says so: ' + w.document.getElementById('toast').textContent);
const once = garage();
await load(() => w.location.reload());
ok(garage() === once, 'loading again takes nothing more');

// a crash never says goodbye
two();
r = ready();
mine = await pickStake();
had = garage();
ok(race(r, mine), 'racing before a crash');
run(16);
camp.slips.mark = () => {};
await load(() => w.location.reload());
ok(garage() === had && !c.state.slip.stake, `a crash at 13 s: nothing changes (${garage()})`);

// the title button
two();
r = ready();
mine = await pickStake();
ok(race(r, mine), 'racing before going to the title');
run(16);
w.__drive.toTitle();
ok(!c.owns(mine), `the title button after 10 s loses the ${mine}`);
await w.__drive.startCampaign();

// a model already owned: money or the look
two();
r = ready();
if (r) {
  const { theirsFor } = await import('./js/slips.js');
  const t = theirsFor(c, r).car;
  if (!c.owns(t)) c.addCar(t);
  mine = await pickStake();
  if (mine && race(r, mine)) {
    finish(true);
    ok(menu.screen === 'slipResult' && !!q('money') && !!q('look') && focused() === 'later', `already owned the ${t}: money or look, neither focused`);
    tap('later');
    menu.open('hub');
    ok(!!q('prize'), 'still to be collected from the menu');
    tap('prize');
    const cash = c.state.cash,
      n = garage();
    tap('money');
    ok(c.state.cash > cash && garage() === n && !c.state.slip.prize, `took ¥${c.state.cash - cash}`);
  } else ok(false, 'could not set up the owned-model case');
}
out.push(bad ? `FAILED ${bad}` : 'all of it right');
return out.join('\n');
