// Gen for a night in the game: hire, drive with the automatic driver (tools/pilot.js), his sheet on the screen, fit it, put yours back,
// and the save taken over in between. Run: node tools/page.mjs OUT page/gen.js [MINUTES=3]. Stills of the road line in OUT-*.png. Ends in "all ok" or "N FAIL".
window.D_ = D;
eval(PILOT);
const { profile } = await import('./js/drive.js'),
  { HIRE } = await import('./js/career.js'),
  out = [];
let bad = 0;
const ok = (c, t) => (out.push((c ? '  ok   ' : '  FAIL ') + t), c || bad++, c);
const wait = ms => new Promise(r => setTimeout(r, ms));
const q = k => document.querySelector(`[data-k="${k}"]`);
const press = async k => {
  const e = q(k);
  if (!e) return false;
  e.click();
  await wait(450); // the pay button ignores a double tap
  return true;
};
const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.82 });
const drive = seconds => {
  for (let i = 0; i < seconds * 60 && C.career.state.gen; i++) {
    pilot(C, S, { prof });
    S.t += 1 / 60;
    C.update(1 / 60);
    if (i % 3600 === 1800) C.body.place(C.body.s, -2.1, 0); // a standing start now and then
  }
};
D.shot({ d: 1, s: 500 });
C.career.replace({ cash: 500000, cars: { tsubame: {} }, current: 'tsubame' });
C.enterMode();
S.run = true;
document.getElementById('title')?.remove();
C.roam();
C.E.pop = () => {};

D.menu().open('garage');
await wait(100);
ok(q('gen')?.textContent === 'Hire Gen for a night', 'the garage offers the hire: ' + q('gen')?.textContent);
await press('gen');
ok(C.career.state.cash === 500000 && !C.career.state.gen && !!q('pay'), 'the first press only asks');
await press('pay');
ok(C.career.state.cash === 500000 - HIRE && C.career.state.gen?.left === 1200, 'the second pays');
D.menu().close();
C.roam();
drive((+'MINUTES' || 3) * 60);
const gen = C.career.state.gen;
ok(gen.left < 1200 - 100, `the clock ran while driving: ${gen.left} s left`);
ok(C.hud().ride?.min === Math.ceil(gen.left / 60), 'the road says how long: ' + C.hud().ride?.min);
D.menu().hud(C.hud());
await snap('road');
const before = gen.left;
D.menu().open('hub');
for (let i = 0; i < 600; i++) C.update(0);
ok(C.ride.left === C.career.state.gen.left || Math.abs(C.ride.left - before) < 1, 'no time passes in a menu');
D.menu().close();
// the rest of the night, cut short
C.ride.left = 6;
drive(8);
ok(C.career.state.gen.left === 0 && C.hud().ride?.line?.startsWith('Gen has got'), 'the night ends with one line: ' + C.hud().ride?.line);
const reload = () => C.career.replace(JSON.parse(JSON.stringify(C.career.toJSON())));
reload();
ok(C.career.state.gen.cars.tsubame?.length > 100 && JSON.stringify(C.career.state.gen).length < 6000, `his notes are in the save: ${JSON.stringify(C.career.state.gen).length} bytes`);

const sheet = async () => {
  const from = performance.now();
  D.menu().open('setup', 'tsubame');
  await wait(100);
  q('tab-notes')?.click();
  while (document.querySelector('.tn-busy') && performance.now() - from < 90000) await wait(200);
  return ((performance.now() - from) / 1000).toFixed(1);
};
const took = await sheet(),
  text = () => [...document.querySelectorAll('.tn-note p, .tn-change, .tn-figs tr')].map(e => e.textContent).join(' / ');
ok(!document.querySelector('.tn-busy'), `his sheet in ${took} s of this browser`);
out.push(text());
const had = JSON.stringify(C.career.state.cars.tsubame.setup || {});
if (await press('gen-fit')) {
  const his = JSON.stringify(C.career.state.cars.tsubame.setup || {});
  ok(his !== had && C.career.state.gen.fit?.tsubame, 'fitted: ' + his);
  reload();
  await sheet();
  ok(q('gen-fit')?.textContent === 'Fitted', 'still fitted after the save is read again');
  await press('gen-save');
  ok(C.career.slots('tsubame').some(x => x?.name === 'Gen'), 'saved in a slot as Gen');
  await press('gen-back');
  ok(JSON.stringify(C.career.state.cars.tsubame.setup || {}) === had, 'yours put back');
} else ok(true, 'nothing to fit this time: ' + text().slice(0, 200));
D.menu().close();
out.push(bad ? bad + ' FAIL' : 'all ok');
return out.join('\n');
