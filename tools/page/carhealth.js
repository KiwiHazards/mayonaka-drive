// PORT=8123 node tools/page.mjs OUT page/carhealth.js WHAT=rules|shots   (W, H, TOUCH from the environment)
// The mechanic's screen (js/carhealth-ui.js) with a hurt car.
//   rules  the ways in, the three lists, a part picked on the drawing and by its name, a repair, a tougher part tried and bought, taken out
//   shots  stills: fix, tough, gear, and the ways in from Tune and the setup. LOOK=sleeve|deck|city
const harms = await import('./js/harm.js'),
  list = harms['PAR' + 'TS'],
  { chooseLook } = await import('./js/uilook.js'),
  out = [];
let bad = 0;
const ok = (v, t, m = '') => (out.push(`${v ? 'ok  ' : 'BAD '} ${t} ${m}`), v || bad++),
  wait = ms => new Promise(f => setTimeout(f, ms)),
  $ = q => document.querySelector(q),
  $$ = q => [...document.querySelectorAll(q)],
  press = async k => {
    const b = $(`.cm-screen [data-k="${k}"]`);
    if (!b) return ok(false, 'there is a button ' + k);
    b.click();
    await wait(60);
  };
if ('LOOK' !== 'LO' + 'OK') chooseLook('LOOK');
const { career: c } = C,
  M = D.menu();
C.E.shop = () => {};
c.state.fans = 1e6;
c.pickStarter('tsubame');
c.state.cash = 4e6;
for (const id of ['hello', 'clock1']) c.state.done[id] = { medal: 'gold', best: 1 };
C.enterMode();
document.body.classList.add('camp', 'menu', 'ready');
C.save = () => {};
C.roam();
C.fit();
M.open('garage');
await wait(200);
const car = c.state.cars.tsubame,
  hurt = { engine: 28, frame: 12, front: 78, left: 40, fl: 55, cooler: 64, brakes: 36, steering: 22, tank: 8, wires: 91 };
const hit = () => (car.harm = list.map(p => hurt[p] || 0));
hit();
c.buyGuard('tsubame', 'cage');
c.buyGuard('tsubame', 'kit');
const pressed = () => $('.ch-tile[aria-pressed="true"]')?.dataset.k,
  tile = k => $(`[data-k="ch-${k}"]`).textContent,
  label = p => $(`[data-k="part-${p}"] b`).textContent;
if ('WHAT' === 'rules') {
  M.open('garage');
  await wait(60);
  await press('mechanic');
  ok(pressed() === 'ch-fix' && $$('.ch-label').length === 18, 'from the garage: repairs, and eighteen names');
  ok(tile('fix').includes('72%') && label('wires') === '9%' && label('rear') === '100%', 'health as the bar on the road', tile('fix'));
  ok($$('.ch-art [data-lv]').length > 30, 'the drawing is coloured');
  ok($$('.ch-side .cm-acc').length === 10, 'a row for each damaged part');
  await press('part-brakes');
  ok($('.cm-acc.open .cm-row')?.dataset.k === 'row-fix-brakes', 'its name opens its row');
  ok(document.activeElement.dataset.k === 'part-brakes', 'and keeps the focus');
  await press('part-rear');
  ok(!$('.cm-acc.open') && $('.ch-say').textContent.includes('Nothing wrong'), 'a sound one says so');
  const p = $('.ch-art .ch-part[data-lv="3"]');
  p.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await wait(60);
  ok($('.cm-acc.open'), 'a part of the drawing does the same');
  await press('part-brakes');
  let cash = c.state.cash;
  await press('fix-brakes');
  ok(c.state.cash === cash, 'nothing is paid on the first press');
  await wait(400);
  await press('pay');
  ok(c.state.cash < cash && !car.harm[list.indexOf('brakes')] && label('brakes') === '100%', 'repaired');
  await press('part-cooler');
  await press('protect');
  ok(pressed() === 'ch-tough' && $('.cm-acc.open .cm-row').dataset.k === 'row-cooler', 'from a repair to what protects it');
  const was = tile('tough');
  cash = c.state.cash;
  await press('level1');
  ok(tile('tough') !== was && label('cooler') === '-40%' && c.state.cash === cash, 'shown before it is paid for', `${was} > ${tile('tough')}`);
  const tried = tile('tough');
  ok($('.cm-again') && !$('[data-k="pay"]'), 'the button itself asks, no bar', $('.cm-again')?.textContent);
  await press('level1');
  ok(c.state.cash < cash && car.guard.cooler.on === 1 && tile('tough') === tried, 'and the same once it is fitted');
  await press('level0');
  ok(car.guard.cooler.on === 0 && tile('tough') === was, 'taken out again');
  await press('part-wires');
  ok($('.cm-acc.open .cm-row').dataset.k === 'row-loom', 'a name opens what protects it');
  await press('ch-gear');
  ok($$('.ch-side .cm-acc').length === 7 && tile('gear').includes('1/7'), 'seven pieces of gear');
  await press('part-tank');
  ok($('.cm-acc.open .cm-row').dataset.k === 'row-feed', 'a name opens the gear made for it');
  const twice = n => {
    const b = $('[data-k="level1"]'),
      r = b.getBoundingClientRect();
    for (let i = 1; i <= n; i++) $('[data-k="level1"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: i, clientX: r.x + 20, clientY: r.y + 10 }));
  };
  cash = c.state.cash;
  twice(1);
  ok(c.state.cash === cash && !car.guard.feed, 'one click buys no gear');
  await wait(700);
  await press('ch-fix');
  await press('ch-gear');
  twice(1);
  ok(c.state.cash === cash, 'another list in between calls it off');
  await wait(700);
  await press('ch-fix');
  await press('ch-gear');
  twice(2);
  ok(c.state.cash < cash && car.guard.feed?.on === 1, 'a double click buys it');
  await press('ch-fix');
  await press('fixall');
  await wait(400);
  await press('pay');
  ok(!car.harm && tile('fix').includes('100%') && !$('.ch-side .cm-acc'), 'everything repaired', tile('fix'));
  for (const [from, k] of [['tune', 'ch-tough'], ['setup', 'ch-fix']]) {
    M.open('garage');
    await wait(60);
    await press(from);
    await press('mechanic');
    ok(pressed() === k, 'the way in from ' + from);
    await press('back');
    ok(document.activeElement.dataset.k === 'mechanic', 'and back to it');
  }
  // every car there is, hurt all over: words that fit their boxes, and eighteen lines that end on the car
  const { BUY_IDS } = await import('./js/carlist.js');
  let wide = 0;
  for (const id of BUY_IDS) {
    c.state.cars[id] = { ...JSON.parse(JSON.stringify(car)), harm: list.map((_, i) => (i * 13 + 9) % 97) };
    M.open('garage');
    M.go('mechanic', id);
    for (const t of ['ch-gear', 'ch-tough', 'ch-fix']) {
      $(`[data-k="${t}"]`).click();
      for (const e of $$('.ch-label,.ch-tile,.ch-tile > *,.ch-head,.ch-plan,.ch-chart,.ch-side .cm-btn')) {
        const across = e.clientWidth && e.scrollWidth > e.clientWidth + 1,
          down = e.clientHeight && e.tagName !== 'SPAN' && e.scrollHeight > e.clientHeight + 2;
        if ((across || down) && wide++ < 8) out.push(`     ${id} ${t} ${e.className} ${e.dataset.k || ''} ${e.scrollWidth}/${e.clientWidth} ${e.scrollHeight}/${e.clientHeight} ${e.textContent.slice(0, 40)}`);
      }
    }
    await wait(40);
    if ($$('.ch-leads circle').length !== 18) ok(false, id + ': eighteen lines');
  }
  ok(!wide, 'every word fits for ' + BUY_IDS.length + ' cars', wide);
} else {
  const shot = async n => (await wait(450), await photo(n));
  M.go('mechanic', 'tsubame');
  ok($('.cm-body').scrollTop === 0, 'it opens at its top');
  await shot('fix');
  await press('ch-tough');
  await press('part-left');
  await shot('tough');
  await press('ch-gear');
  await shot('gear');
  M.open('garage');
  await wait(100);
  await press('tune');
  $('[data-k="mechanic"]').scrollIntoView();
  await shot('tune');
  M.open('garage');
  await wait(100);
  await press('setup');
  await shot('setup');
}
return out.join('\n') + `\n${bad ? bad + ' FAILED' : 'car health: all right'}`;
