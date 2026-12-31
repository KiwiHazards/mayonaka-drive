// Car mastery in the game (js/mastery-ui.js). PART=rules: driving teaches the car, the rewards, horn, frame, rewind's numbers, a last test
// begun, won and paid once; PART=shots: the shelf, a car mastered, the choice, the garage, the dealer, at whatever W, H and TOUCH are given;
// PART=keys: every button of the screen by arrow keys. Says BAD when something is off.
const part = PART, bad = [], ok = (v, t) => v || bad.push(t), log = [];
const M = await import('./js/mastery.js'), U = await import('./js/mastery-ui.js');
D.startCampaign();
const s = C.career.state, wait = ms => new Promise(r => setTimeout(r, ms)), q = x => document.querySelector(x);
if (!s.current) C.career.pickStarter('momo');
C.E.shop('garage'); D.menu().close(); C.roam();
const pictures = async () => { for (let i = 0; i < 400 && U.pending(); i++) await wait(100); };
if (part === 'rules') {
  C.traffic = () => {}; C.police.step = () => {};
  const said = []; const say = C.rise.say; C.rise.say = o => { said.push(o); };
  C.E.busy = () => false;
  ok(M.levelOf(s, 'momo') === 0 && !s.rise, 'something before the first metre');
  let t = 0; while (M.levelOf(s, 'momo') < 1 && t < 600) { step(1, { gas: C.body.speed < 24 }, () => { C.body.lat = -2.1; C.body.psi = 0; }); t++; }
  log.push(`level 1 after ${t} s of plain driving`); ok(t < 240, 'the first level takes too long');
  step(1); ok(said.length === 1 && said[0].text === M.rowOf('momo').hello, 'what the car says: ' + JSON.stringify(said));
  // the rest of the levels by hand
  const row = () => s.rise.mastery.c.momo; ok(!C.rise.parts.mastery.horn(), 'a horn before level 6');
  row().x = M.AT[6] - 1; C.rise.parts.mastery.feat('Near miss', 10, true); ok(M.levelOf(s, 'momo') === 6, 'level 6'); ok(C.rise.parts.mastery.horn()?.notes.length === 2, 'its horn');
  C.rise.changed(); ok(C.rise.perk('nearnos') > 0, 'its gift does nothing');
  let popped = 0; const sfx = C.E.P.sfx; C.E.P.sfx = n => { if (n === 'flutter') popped++; };
  C.body.rpm = C.body.spec.redline * .95; for (let i = 0; i < 40; i++) { C.inp = { ...C.inp, gas: 1 }; C.rise.parts.mastery.voice(1 / 60, C.body); } C.inp = { ...C.inp, gas: 0 }; C.rise.parts.mastery.voice(1 / 60, C.body); ok(popped === 1, 'no flutter on lifting off: ' + popped); C.E.P.sfx = sfx;
  row().x = M.AT[8] - 1; C.rise.parts.mastery.hear('chain', { points: 5000 }); ok(C.career.worn('momo').frame === 3, 'silver frame');
  row().x = M.AT[10] - 1; C.rise.parts.mastery.hear('dare', {}); ok(M.standing(s, 'momo').ready, 'test open'); ok(U.card.alert(C.career), 'no dot on the card');
  // a rewind: points go back, levels and pay do not
  const cash = s.cash; row().x = 900; C.rise.parts.mastery.hear('chain', { points: 9000 }); ok(M.levelOf(s, 'momo') === 10 && s.cash === cash, 'paid twice after a rewind');
  const kept = []; C.rise.parts.mastery.keep({ num: (o, k) => kept.push([k, o[k]]) }); ok(kept.every(x => Number.isFinite(x[1])), 'rewind numbers ' + JSON.stringify(kept));
  step(12); ok(said.length >= 3, 'lines held back');
  // somebody else's car learns nothing and a perk stays with its car
  C.career.addCar?.('tsubame'); const x0 = row().x; C.career.select('tsubame'); C.rise.changed(); ok(!C.rise.perk('nearnos'), 'a gift in another car'); C.career.select('momo');
  // the last test, through the screen
  D.menu().open('mastery'); await wait(80); q('[data-k="car-momo"]').click(); q('[data-k="step-10"]').click(); await wait(20); ok(q('[data-k="test"]'), 'no button for the last test');
  q('[data-k="test"]').click(); await wait(100); for (let i = 0; i < 30 && C.mode !== 'run'; i++) step(.5); ok(C.ev?.rise === 'mastery' && C.mode === 'run', 'the test does not start: ' + C.mode);
  const before = s.cash, fans = s.fans, end = () => { C.gone = C.dist + 5; if (C.cr) { C.end(true); } else C.end(true); };
  C.time = 50; C.place = 1; end(); await wait(200); ok(M.mastered(s, 'momo') && s.cash === before + M.gift('momo', 10), `won: ${s.cash - before}`); ok(C.career.worn('momo').frame === 4, 'gold frame'); ok(M.paints(s)[0] === 15, 'paint 15');
  step(4); await wait(900); await photo('won'); D.menu().close(); const b2 = s.cash;
  C.start(U.testFor(C, 'momo')); step(5); C.end(true); await wait(200); ok(s.cash === b2, 'paid twice');
  C.start(U.testFor(C, 'momo')); step(5); C.end(false); await wait(200); ok(M.mastered(s, 'momo') && s.cash === b2, 'lost, and something changed');
  const { reads } = await import('./js/readable.js'); ok(reads(C.career.toJSON()), 'the save cannot be read back');
  log.push(JSON.stringify(s.rise.mastery));
} else {
  // a garage with something of everything
  const { BUY_IDS } = await import('./js/carlist.js');
  for (const id of ['momo', 'tsubame', 'royale', 'kagero', 'raiden', 'gekko', 'hakobi', 'kamome', 'mame', 'stallion', 'suisei']) if (!s.cars[id]) C.career.addCar(id);
  s.done = { clock1: { medal: 'gold', best: 0 } }; s.cars.kagero.look = { ...s.cars.kagero.look, paint: 3 };
  s.rise = { ...s.rise, mastery: { v: 1, c: { momo: { x: 1720, g: 10, p: 1, m: 1 }, tsubame: { x: 1720, g: 10, p: 2, s: 1 }, royale: { x: 1720, g: 10, m: 1 }, kagero: { x: 760, g: 7, p: 1 }, raiden: { x: 540, g: 5 }, gekko: { x: 250, g: 3 }, hakobi: { x: 1720, g: 10, m: 1 }, kamome: { x: 90, g: 1 }, stallion: { x: 1250, g: 8, p: 2 } } } };
  C.career.select('kagero');
  if (part === 'shots') {
    const see = async (id, k, name) => { D.menu().close(); D.menu().open('mastery'); await wait(60); q(`[data-k="car-${id}"]`).focus(); if (k) q(`[data-k="${k}"]`).focus(); await pictures(); await wait(500); q(`[data-k="car-${id}"]`).scrollIntoView({ inline: 'center' }); await photo(name); };
    await see('kagero', 'step-7', 'shelf'); await see('momo', 'step-10', 'mastered'); await see('raiden', 'step-5', 'choice'); await see('tsubame', 'step-10', 'test'); await see('falkner', '', 'unowned'); await see('kaguya', '', 'hidden'); await see('kamome', 'set-0', 'keys');
    const over = [...document.querySelectorAll('.ms *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && !e.closest('.ms-shelf')); log.push('cut off: ' + over.map(e => e.className).join(' '));
    C.E.shop('garage'); await wait(200); D.menu().open('garage'); await wait(300); await photo('garage'); D.menu().open('dealer'); await wait(300); await photo('dealer');
  } else {
    D.menu().open('rise'); await wait(80); q('[data-k="mastery"]')?.click(); await wait(100);
    const press = key => { const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(e); }, seen = new Set(), all = () => [...document.querySelectorAll('.ms button')].map(b => b.dataset.k);
    const now = () => { const k = document.activeElement?.dataset?.k; if (k) seen.add(k); return k; };
    now(); for (let i = 0; i < 30; i++) press('ArrowLeft'), now(); for (let i = 0; i < 40; i++) press('ArrowRight'), now(); press('ArrowUp'); now();
    for (let i = 0; i < 14; i++) press('ArrowLeft'), now(); for (let i = 0; i < 14; i++) press('ArrowRight'), now(); for (let i = 0; i < 6; i++) press('ArrowDown'), now(); for (let i = 0; i < 40; i++) press('ArrowLeft'), now(); press('ArrowUp'); now(); for (let r = 0; r < 4; r++) { for (let i = 0; i < 12; i++) press('ArrowLeft'), now(); press('ArrowUp'); now(); } for (let r = 0; r < 4; r++) { for (let i = 0; i < 12; i++) press('ArrowRight'), now(); press('ArrowDown'); now(); }
    q('[data-k="set-0"]').focus(); press('ArrowRight'); now(); press('ArrowRight'); ok(String(now()).startsWith('car'), 'no way from the keys to the shelf');
    const miss = all().filter(k => !seen.has(k)); log.push(`${seen.size} reached`); ok(!miss.length, 'not reached: ' + miss.join(' '));
    q('[data-k="car-raiden"]').focus(); await wait(30); const from = document.activeElement.dataset.k; let k = from; for (let i = 0; i < 4 && !String(k).startsWith('step') ; i++) press('ArrowUp'), k = now(); ok(String(k).startsWith('step'), 'no way up from the shelf: ' + k); for (let i = 0; i < 12; i++) press('ArrowLeft'); for (let i = 0; i < 4; i++) press('ArrowRight'); k = now(); ok(k === 'step-5', 'at ' + k); for (let i = 0; i < 6 && !String(k).startsWith('pick'); i++) press('ArrowDown'), k = now(); ok(String(k).startsWith('pick'), 'no way to the choice: ' + k); q(`[data-k="${k}"]`)?.click(); await wait(60); ok(s.rise.mastery.c.raiden.p, 'nothing chosen'); ok(String(document.activeElement?.dataset?.k).startsWith('pick'), 'focus lost after choosing');
  }
}
return (bad.length ? 'BAD ' + bad.join('; ') : 'fine') + ' | ' + log.join(' | ');
