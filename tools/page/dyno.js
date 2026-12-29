// The dyno in the game. PORT=8520 node tools/page.mjs OUT page/dyno.js [W H from the environment; TOUCH=1 for a phone]
// The figures on the screen against each car taken through the campaign's own drive on the bridge; "before" after a part; stills.
const { CAR_IDS } = await import('./js/career.js'),
  { figures } = await import('./js/dyno.js'),
  b = C.body,
  $ = q => document.querySelector(q),
  out = [],
  bad = [];
const ok = (x, m) => x || bad.push(m);
const wait = async f => {
  for (let i = 0; i < 400 && !f(); i++) await new Promise(r => setTimeout(r, 100));
  ok(f(), 'waited for ' + f);
};
await D.startCampaign();
document.querySelectorAll('style').forEach(s => s.textContent.includes('#deck,#title') && s.remove());
C.career.pickStarter('tsubame');
C.career.state.cash = 9e7;
D.menu().close();
C.roam();
document.body.classList.add('ready');
C.E.shop('garage');
await new Promise(r => setTimeout(r, 1500));
let worst = 0;
for (const id of CAR_IDS) {
  C.career.buyCar(id);
  const spec = C.career.spec(id),
    f = figures(spec);
  C.put(2, 900, -2.1, 0);
  b.set(spec, 1.6, 4.2);
  b.place(900, -2.1, 0, 0);
  const inp = { steer: 0, gas: 1, brake: 0, hand: 0, nos: 0 },
    dt = 1 / 60;
  let t = 0,
    s0 = b.s,
    gone = 0,
    to100 = null,
    quarter = null;
  while (t < 30 && (to100 == null || quarter == null)) {
    const s = b.s,
      v = b.u * 3.6;
    C.drive(dt, inp, { curve: () => 0, half: 1e9, wet: 0, draft: 0, manual: false });
    t += dt;
    gone += b.s - s;
    if (to100 == null && b.u * 3.6 >= 100) to100 = t - (dt * (b.u * 3.6 - 100)) / (b.u * 3.6 - v);
    if (quarter == null && gone >= 400) quarter = t - (dt * (gone - 400)) / (b.s - s);
  }
  for (const [k, got] of [
    ['to100', to100],
    ['quarter', quarter],
  ]) {
    const off = Math.abs(f[k] - got) / got;
    worst = Math.max(worst, off);
    ok(off <= 0.01, `${id} ${k}: dyno ${f[k]}, driven ${got}`);
  }
  out.push(`${id}: 0-100 ${f.to100.toFixed(2)} (driven ${to100.toFixed(2)}), 400 m ${f.quarter.toFixed(2)} (driven ${quarter.toFixed(2)})`);
}
// the screen: from the garage, on the car you are in
C.career.select('tsubame');
C.fit();
const open = () => {
  D.menu().open('garage');
  $('#menus [data-k="row-tsubame"]').click();
  $('#menus [data-k="dyno"]').click();
};
const done = () => $('#menus .dy-chart[data-done]');
const column = () => [...document.querySelectorAll('#menus .dy-figures b')].map(e => e.textContent);
const befores = () => [...document.querySelectorAll('#menus .dy-figures .dy-before')].map(e => e.textContent);
const size = `${innerWidth}x${innerHeight}`;
open();
ok(D.menu().screen === 'dyno', 'screen ' + D.menu().screen);
ok(D.menu().revs?.rpm > 0, 'no engine while the rollers turn');
await wait(done);
ok(!D.menu().revs, 'the engine is still up after the run');
ok(befores()[0] === 'As built', 'the first run is against the car as built: ' + befores()[0]);
const first = column();
D.frame(0.016, true);
await photo('dyno-' + size);
$('#menus [data-k="back"]').click();
for (const p of ['engine', 'turbo', 'weight', 'engine', 'turbo']) C.career.buyPart('tsubame', p);
$('#menus [data-k="row-tsubame"]')?.click();
$('#menus [data-k="dyno"]').click();
await wait(done);
ok(befores()[0] === 'Before', 'now against the last run: ' + befores()[0]);
ok(JSON.stringify(befores().slice(1)) === JSON.stringify(first), 'before is the last run');
ok(column().join() !== first.join(), 'the parts show');
D.frame(0.016, true);
await photo('dyno2-' + size);
const body = $('#menus .cm-body');
body.scrollTop = body.scrollHeight;
await photo('dyno3-' + size);
// a new visit starts over
D.menu().close();
open();
await wait(done);
ok(befores()[0] === 'As built', 'a new visit: ' + befores()[0]);
// the garage, with selling
D.menu().open('garage');
$('#menus [data-k="row-gekko"]').click();
await new Promise(r => setTimeout(r, 500));
$('#menus [data-k="sell"]')?.scrollIntoView({ block: 'center' });
D.frame(0.016, true);
await photo('sell-' + size);
const cash = C.career.state.cash,
  price = C.career.salePrice('gekko');
$('#menus [data-k="sell"]').click();
ok(C.career.owns('gekko'), 'the first press only asks');
D.frame(0.016, true);
await photo('sellask-' + size);
await new Promise(r => setTimeout(r, 500));
$('#menus [data-k="pay"]').click();
ok(!C.career.owns('gekko') && C.career.state.cash === cash + price, 'sold for ' + price);
ok(D.menu().screen === 'garage' && $('#menus [data-k="row-tsubame"]'), 'the garage is still there');
ok(!$('#menus [data-k="row-gekko"]'), 'it has gone from the list');
D.menu().open('book');
await new Promise(r => setTimeout(r, 500));
ok($('#menus .dw-book').textContent.includes('Sold'), 'the car book says sold');
$('#menus .hs-book')?.scrollIntoView({ block: 'end' });
D.frame(0.016, true);
await photo('book-' + size);
out.push(bad.length ? 'FAILED\n' + bad.join('\n') : `dyno in the game: all right, furthest off ${(worst * 100).toFixed(2)} percent`);
return out.join('\n');
