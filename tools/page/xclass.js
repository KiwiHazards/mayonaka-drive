// W=390 H=760 PORT=8123 node tools/page.mjs OUT page/xclass.js [LOOK=neo] : class X on the garage's screens. A prototype part without a token, with one, asked for
// and paid; the engine swap shut, bought, taken out; the note for the first class X car, once; the event card. Stills of each. Prints ok and FAIL
const out = [],
  say = (ok, t) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${t}`),
  q = k => document.querySelector(`#cm [data-k="${k}"], .cm [data-k="${k}"]`),
  wait = ms => new Promise(f => setTimeout(f, ms)),
  press = async (k, ms = 420) => {
    const e = q(k);
    if (!e) return say(false, 'no button ' + k);
    e.focus();
    e.click();
    await wait(ms);
  },
  text = () => document.querySelector('.cm-panel').innerText.replace(/\s+/g, ' '),
  snapAt = async (n, sel) => {
    D.frame(0.3, true);
    if (sel) document.querySelector(sel)?.scrollIntoView({ block: 'center' });
    await wait(150);
    await photo(n);
  },
  look = 'LOOK' === 'LO' + 'OK' ? 'classic' : 'LOOK',
  all3 = { engine: 3, turbo: 3, gearbox: 3, tyres: 3, suspension: 3, brakes: 3, weight: 3, aero: 3, nitro: 3 },
  gold = ids => Object.fromEntries(ids.map(id => [id, { medal: 'gold', best: 100 }])),
  M = D.menu();
D.shot({ d: 0, s: 690 });
C.career.replace({ cash: 6e7, fans: 5e4, style: look, cars: { raiden: { parts: all3 }, momo: { parts: { engine: 2 } } }, current: 'raiden', done: {} });
C.enterMode();
S.run = true;
document.getElementById('title')?.remove();
M.open('tune', 'raiden');
await wait(500);
const c = C.career;
await press('row-engine');
await press('level4');
say(/Token needed/.test(q('fit').innerText) && q('fit').getAttribute('aria-disabled') === 'true', 'no token: ' + q('fit').innerText);
say(/Chapter bosses beaten/.test(text()) && /Barn finds/.test(text()) && /heat 5/.test(text()), 'it says where tokens come from');
await snapAt('locked', '[data-k=level4]');
await press('fit');
say(c.level('raiden', 'engine') === 3 && c.state.cash === 6e7, 'pressing it does nothing');
Object.assign(c.state.done, gold(['boss1', 'boss2', 'boss3', 'boss4', 'clock1', 'race3', 'race4']));
if (look !== 'classic') say(c.setStyle(look).ok, 'style ' + look);
M.open('tune', 'raiden');
await wait(700);
await press('row-engine');
await press('level4');
await press('fit');
say(!!q('pay') && c.tokens === 4, 'it asks first: ' + text().match(/Titanium[^¥]*¥[\d,]+ left after/)?.[0]);
await snapAt('ask');
await press('pay', 500);
say(c.level('raiden', 'engine') === 4 && c.tokens === 3 && c.state.cash < 6e7, `paid ¥${6e7 - c.state.cash} and one token`);
await snapAt('owned', '[data-k=level4]');
for (const p of ['turbo', 'tyres']) {
  await press('row-' + p);
  await press('level4');
  await press('fit');
  await press('pay', 500);
}
say(c.rating('raiden').class === 'X' && !!document.querySelector('.cm-xnews'), 'class X reached: ' + JSON.stringify(c.rating('raiden')) + ', and it is said');
await wait(900);
document.querySelector('.cm-body').scrollTop = 0;
await snapAt('first');
await press('back');
await wait(200);
M.open('garage');
await wait(500);
say(!document.querySelector('.cm-xnews'), 'only once');
await snapAt('garage');
M.open('tune', 'momo');
await wait(500);
await press('row-swap');
say(/Win Moonrise first/.test(q('fit').innerText), 'the swap waits');
await snapAt('swap-shut', '[data-k=fit]');
Object.assign(c.state.done, gold(['final']));
M.open('tune', 'momo');
await wait(300);
await press('row-swap');
await press('fit');
await press('pay', 500);
say(c.level('momo', 'swap') === 1 && c.spec('momo').voice === 'rotary', 'swapped: ' + JSON.stringify(c.rating('momo')));
await snapAt('swap', '[data-k=fit]');
await press('fit');
say(c.level('momo', 'swap') === 0 && c.ownedLevel('momo', 'swap') === 1, 'and taken out');
C.fit?.();
M.event('zero6');
await wait(400);
await snapAt('event');
M.open('map');
await wait(600);
await snapAt('map');
const o = [...document.querySelectorAll('.cm-panel *')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth && e.getBoundingClientRect().right > innerWidth + 1);
say(!o.length, 'nothing sticks out sideways ' + o.slice(0, 3).map(e => e.className));
return out.join('\n');
