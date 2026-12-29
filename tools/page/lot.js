// PORT=8123 node tools/page.mjs OUT page/lot.js PART=screens|race|drive : the three cars from the second-hand lot (js/lot.js).
// screens: dealer, garage, workshop parts, book and event cards as whole pages (run with W and H at the three sizes); buys one by its buttons.
// race: "First to market" starts with everybody in a truck, and what they drive is given back afterwards.
// drive: each car's event entered in that car and refused in another; one lap of the time trials against their medal times.
const K = await import('./js/career.js'),
  { LOT_IDS, LOT_FROM } = await import('./js/lot.js'),
  out = [],
  say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`),
  car = C.career;
D.shot({ d: 0, s: 478 });
car.pickStarter('tsubame');
car.state.cash = 4e7;
car.state.fans = 1e5;
C.enterMode();
await document.fonts.ready;
const M = D.menu(),
  wait = (ms = 700) => new Promise(k => setTimeout(k, ms));
const settle = async () => {
  for (let i = 0; i < 4; i++) D.frame(0.05, true);
  await wait();
  D.frame(0.05, true);
  await wait(300);
};
const row = k => document.querySelector(`[data-k="${k}"]`);
/** The dealer lists its cars in groups (js/dealer.js): open the second-hand lot when another group is showing */
const lot = async id => {
  if (row('row-' + id)) return;
  row('group-used').click();
  await settle();
};
if ('PART' === 'screens') {
  // the first chapter: only the truck may be bought
  M.open('dealer');
  await settle();
  await lot('hakobi');
  row('row-hakobi').click();
  await settle();
  row('row-hakobi').scrollIntoView({ block: 'center' });
  await settle();
  await photo('dealer-hakobi');
  row('buy').click();
  await wait(300);
  say(!car.owns('hakobi') && row('pay'), 'the first press only asks');
  await photo('dealer-pay');
  row('pay').click();
  await wait(300);
  say(car.owns('hakobi'), 'the second press buys');
  row('row-shinkiro').click();
  await settle();
  say(row('buy').getAttribute('aria-disabled') === 'true', 'the wedge is not for sale yet: ' + row('buy').textContent);
  row('buy').click();
  await wait(200);
  say(!row('pay') && !car.owns('shinkiro'), 'and pressing does nothing');
  // later on
  for (const e of K.EVENTS) if (e.chapter < 4 && !e.beside) car.state.done[e.id] = { medal: 'gold', best: 90 };
  say(car.chapter() >= 4, 'chapter ' + car.chapter());
  M.close();
  for (const id of ['shirakaba', 'shinkiro']) {
    M.open('dealer');
    await settle();
    await lot(id);
    row('row-' + id).click();
    await settle();
    row('row-' + id).scrollIntoView({ block: 'center' });
    await settle();
    await photo('dealer-' + id);
    say(car.buyCar(id).ok, id + ' bought');
    M.close();
  }
  for (const id of LOT_IDS) {
    car.select(id);
    C.fit();
    M.open('garage');
    await settle();
    row('row-' + id).click();
    await settle();
    row('row-' + id).scrollIntoView({ block: 'center' });
    await settle();
    await photo('garage-' + id);
    M.close();
  }
  for (const [screen, id, name] of [['tune', 'hakobi'], ['setup', 'shirakaba'], ['look', 'shinkiro'], ['livery', 'hakobi'], ['book', undefined]]) {
    M.open(screen, id);
    await settle();
    if (screen === 'book') {
      row('book-hakobi').scrollIntoView({ block: 'center' });
      await wait();
    }
    await photo('menu-' + screen);
    M.close();
  }
  return out.join('\n');
}
C.E.shop?.('garage');
M.close();
S.run = true;
if ('PART' === 'race') {
  for (const id of LOT_IDS) car.owns(id) || car.addCar(id);
  car.select('tsubame');
  C.fit();
  say(!car.eligible('lot1').ok, 'not in another car: ' + car.eligible('lot1').why);
  car.select('hakobi');
  C.fit();
  C.start('lot1');
  const all = C.rivals.map(r => r.o.id);
  say(all.length === 3 && all.every(id => id === 'hakobi'), 'everybody drives a truck: ' + all);
  say(new Set(C.rivals.map(r => r.o)).size === 3, 'three of them, not one three times');
  step(3, { gas: true });
  await save('grid', document.getElementById('view').toDataURL());
  C.roam();
  // the next event these people drive in, with their own cars again
  const next = K.EVENTS.find(e => e.type === 'race' && e.rivals.includes('riku') && !e.fleet);
  car.select('tsubame');
  C.fit();
  C.start(next.id);
  say(!C.rivals.some(r => r.o.id === 'hakobi'), `${next.id}: their own cars again: ${C.rivals.map(r => r.o.id)}`);
  C.roam();
  // on the road: each is there, pulls away and rides as it should with a passenger
  const T = await import('./js/taxi.js');
  for (const id of LOT_IDS) {
    car.select(id);
    C.fit();
    say(C.body.length > 3 && D.hero().id === id, `${id} is the car on the road, rides ${T.comfortOf(id)}`);
    step(4, { gas: true });
    say(C.body.u > 8 && Number.isFinite(C.body.s), `${id} pulls away: ${(C.body.u * 3.6).toFixed(0)} km/h after 4 s`);
  }
}
if ('PART' === 'drive') {
  const { profile } = await import('./js/drive.js');
  window.D_ = D;
  eval(PILOT);
  let seed = 1,
    res = null;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  C.E.showResults = (e, r) => (res = r);
  C.E.pop = () => {};
  for (const id of LOT_IDS) car.owns(id) || car.addCar(id);
  for (const e of K.EVENTS.filter(e => e.only && e.type === 'time')) {
    car.select('tsubame');
    say(!car.eligible(e.id).ok, `${e.id}: not in another car`);
    car.select(e.only);
    C.fit();
    for (const skill of [0.95, 0.85]) {
      seed = 7;
      res = null;
      C.start(e.id);
      C._pf = null;
      const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill });
      for (let t = 0; !res && t < 320 && C.mode !== 'roam'; t++) step(1, {}, () => window.pilot(C, S, { prof }));
      say(!!res, `${e.id} in ${e.only}, skill ${skill}: ${C.time.toFixed(1)} s, ${res?.medal ?? 'no medal'}; gold ${car.par(e).toFixed(1)} s`);
      delete C.read;
      C.roam();
    }
  }
}
return out.join('\n');
