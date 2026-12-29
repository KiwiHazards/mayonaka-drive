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
if ('PART' === 'screens') {
  // the first chapter: only the truck may be bought
  M.open('dealer');
  await settle();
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
