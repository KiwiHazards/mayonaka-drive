// Messages and rematches in the game, in a second copy of it in a frame, so reloads are real and buttons are pressed.
// PART=flow: a race ends, the message comes, is read, accepted, the rematch won and lost on the line, quit and left in the middle,
// reload with one waiting, "Not now", records. PART=all: every rival's rematch starts and can be lost and won.
// PART=rate WHO=riku,mari CAR=tsubame LEVEL=0 RACES=4 PACE=0.9: how often the automatic driver wins a rematch round the loop.
const KEY = 'mayonaka.campaign',
  part = 'PART';
const { EVENTS, RIVALS } = await import('./js/career.js'),
  M = await import('./js/messages.js');

if (part === 'rate') {
  window.D_ = D;
  const { profile } = await import('./js/drive.js');
  eval(RACER);
  D.shot({ d: 0, s: 478 });
  const st = C.career.state;
  C.career.pickStarter('tsubame');
  C.enterMode();
  S.run = true;
  C.E.pop = () => {};
  C.E.showResults = () => {};
  C.save = () => {};
  C.mail.step = () => {};
  if (!C.career.owns('CAR')) C.career.addCar('CAR');
  C.career.select('CAR');
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647), seed / 2147483647),
    out = [];
  Math.random = rnd;
  for (const id of 'WHO'.split(',')) {
    let won = 0;
    const gaps = [];
    for (let i = 0; i < RACES; i++) {
      C.roam();
      C.start(M.raceFor(id, LEVEL));
      C._rc = null;
      // an average driver is not the same every night
      const pace = PACE + (rnd() - 0.5) * 0.08,
        prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 });
      for (let t = 0; t < 400 * 60 && (C.mode === 'grid' || C.mode === 'run'); t++)
        step(1 / 60, {}, () => window.racer(C, S, { prof, k: pace, wait: 0.22 }));
      won += !!C.result?.won;
      gaps.push(Math.round(C.gone - C.rivals[0].gone));
      C.result = null;
      delete C.read;
    }
    out.push(`${id} level ${LEVEL} in the CAR: won ${won}/${RACES}, gaps ${gaps.join(' ')}`);
  }
  return out.join('\n');
}

const out = [];
let bad = 0;
const ok = (v, what) => {
  if (!v) bad++;
  out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`);
  return v;
};
const done = {};
for (const e of EVENTS) if (e.chapter === 1) done[e.id] = { medal: 'gold', best: 60 };
localStorage[KEY] = JSON.stringify({ cash: 1e6, fans: 6000, at: 9, cars: { tsubame: {} }, current: 'tsubame', done });
const frame = document.createElement('iframe');
frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;border:0';
let w, c, camp, menu;
const wait = ms => new Promise(f => setTimeout(f, ms));
const load = async act => {
  const old = frame.contentWindow?.__drive;
  act();
  for (let i = 0; i < 900; i++) {
    await wait(100);
    const d = frame.contentWindow?.__drive;
    if (d?.ready && d !== old) break;
  }
  w = frame.contentWindow;
  await w.__drive.startCampaign();
  camp = w.__drive.camp();
  c = camp.career;
  menu = w.__drive.menu();
  camp.E.shop('garage'); // under ?dev the first fade never ends, and every later one happens at once
  camp.E.busy = () => menu.isOpen; // which also leaves the game thinking it is busy for good
  c.rumour = () => null; // no rumours or tips from the bar: their cards would have the message wait its turn
  c.tips = () => [];
};
await load(() => {
  frame.src = 'index.html?dev';
  document.body.append(frame);
});
const q = k => w.document.querySelector(`.cm-screen [data-k="${k}"]`),
  tap = k => (q(k) ? (q(k).click(), true) : ok(false, `no button ${k} on ${menu.screen}`)),
  note = () => w.document.querySelector('#mailnote:not([hidden])'),
  // drive on at about 70 km/h in the middle of our lane, without the automatic driver
  drive = sec => {
    for (let t = 0; t < sec * 60; t++) {
      camp.body.u = 20;
      camp.body.w = camp.body.r = 0;
      camp.body.psi = 0;
      camp.body.lat = -5.4;
      camp.update(1 / 60);
      if (note()) return true;
    }
    return false;
  },
  still = () => (camp.read = () => Object.assign(camp.inp, { gas: 0, brake: 1, steer: 0, hand: 0, nos: 0 })),
  run = (sec, until) => {
    for (let t = 0; t < sec * 60; t++) {
      camp.update(1 / 60);
      if (until()) return true;
    }
    return false;
  },
  lights = () => run(8, () => camp.mode === 'run'),
  // the finish itself: round the loop by distance; on a course or the pass the rules are asked at once
  finish = won => {
    still();
    lights();
    if (won && (camp.cr || camp.ev.road)) camp.end(true);
    else if (won) camp.gone = camp.dist + 1;
    else {
      camp.rivals[0].gone = camp.dist + 1;
      camp.rivals[0].done = camp.time;
    }
    run(6, () => menu.screen === 'mailResult' || menu.screen === 'results');
    delete camp.read;
  },
  next = () => {
    tap('next');
    camp.update(1 / 60);
  },
  roam = () => {
    menu.close();
    camp.roam();
    camp.put(0, 500, -5.4);
  },
  offer = (id, level = 0) => {
    const mail = (c.state.mail ||= { n: 0, s: 0, r: {}, box: [], due: [] });
    mail.box = mail.box.filter(m => !m.o);
    mail.r[id] = [level, 1];
    mail.box.push({ n: ++mail.n, r: id, k: 'beat', o: 1, u: 1 });
  };

if (part === 'all') {
  for (const id of Object.keys(RIVALS)) {
    roam();
    for (const won of [false, true]) {
      offer(id);
      const cash = c.state.cash;
      menu.open('messages');
      tap('accept-' + c.state.mail.n);
      const r = camp.rivals[0];
      if (!ok(camp.ev?.mail === 1 && r?.r.id === id && r.o.group.visible && !menu.isOpen, `${id}: the rematch starts`)) continue;
      lights();
      still();
      const s0 = r.gone;
      run(5, () => false);
      const speed = c.spec().gears.at(-1) / r.spec.gears.at(-1);
      ok(camp.mode === 'run' && r.gone - s0 > 20 && Math.abs(speed - 1) < 0.01, `${id}: ${r.r.car} gets away in ${M.placeName(id)} (${Math.round(r.gone - s0)} m in 5 s)`);
      finish(won);
      ok(menu.screen === 'mailResult' && c.state.cash - cash === (won ? M.prize(id, 0).cash : 0), `${id}: ${won ? 'won and paid' : 'lost, nothing paid'}`);
      ok(!!M.offerFrom(c.state, id) === !won, `${id}: the offer ${won ? 'is used up' : 'stands'}`);
      next();
      ok(!menu.isOpen && camp.mode === 'roam', `${id}: back to the road`);
    }
  }
  out.push(bad ? `FAILED ${bad}` : `all ${Object.keys(RIVALS).length} rivals right`);
  return out.filter(l => !l.startsWith('ok') || /gets away/.test(l)).join('\n');
}

// ---------------------------------------------------------------- the flow
try {
roam();
ok(!c.state.mail, 'no mail in a save that has raced nobody');
camp.start('duel1'); // Mari, chapter 2
ok(camp.rivals[0]?.r.id === 'mari', 'a duel with Mari');
finish(true);
ok(menu.screen === 'results' && c.state.mail?.due[0]?.k === 'beat', 'won: Mari has something to say');
tap('next');
roam();
menu.open('hub');
ok(!q('messages'), 'no Messages in the menu before one has come');
menu.close();
ok(!drive(3), 'not at once');
ok(drive(8), `a card after a few quiet seconds (idle ${camp.idle}, police ${camp.police.state}, other ${w.document.querySelector('#rumour:not([hidden]), #tip:not([hidden]), .notice:not([hidden])')?.id}, due ${c.state.mail.due.length}, speed ${camp.body.speed.toFixed(0)})`);
ok(/Mari Kudo/.test(note()?.textContent) && note().classList.contains('notice'), 'from Mari, with the class notice');
ok(JSON.parse(w.localStorage[KEY]).mail?.box.length === 1, 'saved');
await snap('card-state');
// another card takes its place
const tip = Object.assign(w.document.createElement('div'), { id: 'tip' });
w.document.body.append(tip);
camp.update(1 / 60);
ok(!note(), 'it makes way for another card');
tip.remove();
camp.update(1 / 60);
ok(!!note(), 'and comes back');
for (let i = 0; i < 700; i++) camp.update(1 / 60);
ok(!note(), 'and goes by itself');
menu.open('hub');
ok(/1 new/.test(q('messages')?.textContent), 'Messages with a count in the menu');
tap('messages');
ok(menu.screen === 'messages' && w.document.querySelectorAll('.cm-screen .mail').length === 1, 'the list');
ok(w.document.activeElement?.dataset.k === 'done', 'Done is focused, not Accept');
ok(!M.unread(c.state) && /New/.test(w.document.querySelector('.cm-screen .mail').textContent), 'read, and still marked while open');
tap('back');
ok(menu.screen === 'hub' && !/new/.test(q('messages').textContent), 'Back, no count any more');
// accept and lose
tap('messages');
let n = c.state.mail.box[0].n,
  cash = c.state.cash;
tap('accept-' + n);
ok(camp.mail.on && camp.ev.name === 'Rematch' && camp.rivals[0].r.id === 'mari' && camp.ev.di === M.PLACE.mari.di, 'the rematch is on the line');
finish(false);
ok(menu.screen === 'mailResult' && c.state.cash === cash && !!M.offerFrom(c.state, 'mari'), 'lost: nothing paid, the offer stands');
ok(!!q('retry'), 'Try again');
tap('retry');
ok(camp.mail.on && camp.mode === 'grid', 'again');
// quit in the middle
still();
lights();
run(5, () => false);
delete camp.read;
menu.open('hub');
ok(!!q('quit') && /rematch/.test(q('quit').textContent) && !!q('again'), 'quit and restart in the pause menu');
tap('again');
ok(camp.mail.on && camp.mode === 'grid' && camp.time === 0, 'restarted');
lights();
menu.open('hub');
tap('quit');
ok(camp.mode === 'roam' && !camp.ev && !camp.rivals.length && !!M.offerFrom(c.state, 'mari') && c.state.cash === cash, 'quit: costs nothing, offer stands');
// left in the middle: the page is closed on it
menu.open('messages');
tap('accept-' + n);
lights();
camp.save();
w.__drive.camp().E.flush();
await load(() => w.location.reload());
ok(camp.mode === 'roam' && !!M.offerFrom(c.state, 'mari') && c.state.cash === cash, 'reload in the middle: the offer is still there');
roam();
menu.open('hub');
ok(!!q('messages'), 'Messages after the reload');
tap('messages');
tap('accept-' + n);
finish(true);
ok(menu.screen === 'mailResult' && c.state.cash - cash === M.prize('mari', 0).cash && M.won(c.state, 'mari') === 1, 'won: paid, 1 of 3');
ok(!M.offerFrom(c.state, 'mari') && !q('retry'), 'the offer is used');
next();
// the next word waits for distance and time
roam();
ok(!drive(20), 'no second message straight away');
c.state.stats.km += 7;
c.state.mail.s = M.GAP_S - 5;
ok(drive(20), 'after 6 km and 4 minutes, the next');
ok(c.state.mail.box.at(-1).k === 'w1' && c.state.mail.box.at(-1).o === 1, 'about the rematch, with another offer');
// Not now
menu.open('messages');
n = c.state.mail.box.at(-1).n;
tap('no-' + n);
ok(menu.screen === 'messages' && !M.offerFrom(c.state, 'mari') && !q('accept-' + n), 'Not now puts the offer away');
ok(c.state.mail.due.some(d => d.r === 'mari' && d.k === 'ask'), 'and they will ask again');
menu.close();
// the third
offer('mari', 2);
cash = c.state.cash;
menu.open('messages');
tap('accept-' + c.state.mail.n);
finish(true);
ok(/mark by their name/.test(w.document.querySelector('.cm-screen').textContent) && M.won(c.state, 'mari') === 3, 'the third win ends the story');
next();
roam();
ok(!note(), 'the card is gone once its message is heard');
c.state.stats.km += 40;
c.state.mail.s = M.GAP_S;
drive(20);
ok(c.state.mail.box.at(-1).k === 'end' && !c.state.mail.box.at(-1).o, 'the last message, no offer');
menu.open('records');
ok(/Rematches/.test(w.document.querySelector('.cm-screen').textContent) && /3 of 3/.test(w.document.querySelector('.cm-screen').textContent), 'a mark in Records');
menu.close();
// a highway battle counts too
const before = c.state.mail.due.length;
camp.mail.raced(null, false, ['nao']);
ok(c.state.mail.due.length === before + 1 && c.state.mail.due.at(-1).k === 'lost', 'a highway battle leaves a word');
} catch (e) {
  ok(false, e.stack.slice(0, 500));
}
out.push(bad ? `FAILED ${bad}` : 'all of it right');
return out.join('\n');
