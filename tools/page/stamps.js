// node tools/page.mjs OUT page/stamps.js   (PORT, W, H, TOUCH=1 for a phone)
// The stamp book by keyboard, a stamp earned on the road showing its line once, and stills. Prints WRONG and why, or "stamps: all right".
const bad = [],
  ok = (name, yes, got = '') => yes || bad.push(name + ' ' + got),
  $ = q => document.querySelector(q),
  key = async k => {
    const el = document.activeElement || document.body;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }));
    if (k === 'Enter') el.click?.();
    await new Promise(r => setTimeout(r, 30));
  },
  at = () => document.activeElement?.dataset?.k || '',
  pageNo = () => +/Page (\d+)/.exec($('.stk-paper header p')?.textContent || '')?.[1],
  line = () => ($('#stampline') && !$('#stampline').hidden ? $('#stampline').textContent : '');
window.keepui = true;
D.shot({ d: 0, s: 478 });
const career = C.career;
career.replace({ cars: { tsubame: {} }, current: 'tsubame', cash: 100000 });
C.enterMode();
C.save = () => {};
S.run = true;
C.roam();
C.fit();
const clear = () => document.querySelectorAll('.notice,#tip,#rumour,.cm-pops > *').forEach(e => e.remove());
clear();

// ---- the road: one stamp, its line once
const seen = [];
let was = '';
const watch = () => {
  const t = line();
  if (t && t !== was) seen.push(t);
  was = t;
};
step(14, {}, watch);
ok('first key is said', seen.includes('Stamp: First key'), JSON.stringify(seen));
ok('once', seen.filter(t => t === 'Stamp: First key').length === 1, JSON.stringify(seen));
ok('and kept', career.state.stamps?.got?.includes('key'), JSON.stringify(career.state.stamps));
career.state.stats.topKmh = 210;
let shown = 0;
step(1.3, {}, () => ((shown += line() ? 1 / 60 : 0), watch()));
await snap('road');
await photo('road-ui');
step(8, {}, () => ((shown += line() ? 1 / 60 : 0), watch()));
ok('a new one is said', seen.at(-1) === 'Stamp: Quick night', JSON.stringify(seen));
ok('for three seconds', shown > 2.7 && shown < 3.3, shown.toFixed(2));
// not while something else is up there
career.state.stats.escapes = 1;
const p = Object.assign(document.createElement('div'), { className: 'notice', textContent: 'x' });
document.body.append(p);
const n = seen.length;
step(8, {}, watch);
ok('not while another card is up', seen.length === n, JSON.stringify(seen));
p.remove();
// not during an event
C.start('hello');
for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60);
step(6, {}, watch);
ok('never in an event', seen.length === n && !line(), JSON.stringify(seen) + C.mode);
C.roam();
document.querySelectorAll('.notice,#tip,#rumour,.cm-pops > *').forEach(e => e.remove());
await new Promise(r => setTimeout(r, 1800));
step(14, {}, watch);
ok('the one that waited', seen.at(-1) === 'Stamp: Gone', JSON.stringify(seen.slice(n - 1)));

// ---- the book by keyboard
career.replace({
  cars: { tsubame: {}, momo: { parts: { engine: 3 }, design: [[0, 0, 0, 1, 0, 0, 0]] } },
  current: 'tsubame',
  cash: 100000,
  done: { hello: { medal: 'gold', best: 60 }, race2: { medal: 'silver', best: 1 }, duel1: { medal: 'gold', best: 1 }, boss1: { medal: 'gold', best: 1 } },
  stats: { km: 42, topKmh: 214, driftBest: 1800, escapes: 1 },
  traps: { 'trap-gaien': 190 },
});
const cash = career.state.cash;
D.menu().open('stamps');
await new Promise(r => setTimeout(r, 600));
ok('the book is open', !!$('.stk-paper'));
ok('it has six places', document.querySelectorAll('.stk-slot').length === 6);
ok('page one, full and paid', pageNo() === 1 && career.state.stamps.paid?.join() === '1' && career.state.cash === cash + 150000, `${pageNo()} ${JSON.stringify(career.state.stamps)} ${career.state.cash}`);
await photo('page1');
ok('a stamp has the focus', at().startsWith('stk-'), at());
await key('ArrowRight');
ok('along', at() === 'stk-medal', at());
ok('its slip', $('.stk-slip h3').textContent === 'First medal');
const across = window.innerWidth <= 700 ? 2 : 3;
for (let i = 1; i < across - 1; i++) await key('ArrowRight');
ok('not before the edge', pageNo() === 1, at());
await key('ArrowRight');
ok('past the edge: page two', pageNo() === 2, `${pageNo()} ${at()}`);
await key('ArrowLeft');
ok('and back', pageNo() === 1, `${pageNo()} ${at()}`);
await key('PageDown');
ok('page down', pageNo() === 2, pageNo());
await photo('page2');
await key('PageDown');
await photo('page3');
await key('End');
ok('the last page', pageNo() === 10, pageNo());
ok('secrets say nothing', [...document.querySelectorAll('.stk-name')].every(e => e.textContent === '???') && $('.stk-slip p').textContent === '???');
await photo('page10');
await key('Home');
const again = career.state.cash;
D.menu().open('stamps');
ok('opened again, nothing paid again', career.state.cash === again, career.state.cash - again);
// every seal, for a look
const all = document.createElement('canvas');
all.width = 6 * 128;
all.height = 10 * 128;
const g = all.getContext('2d');
g.fillStyle = '#eadab4';
g.fillRect(0, 0, all.width, all.height);
g.globalCompositeOperation = 'multiply';
const U = await import('./js/stamps-ui.js'),
  S_ = await import('./js/stamps.js');
for (const t of S_.STAMPS) g.drawImage(U.seal(t), (t.i % 6) * 128, t.page * 128);
await save('seals', all.toDataURL('image/png'));
return bad.length ? 'WRONG\n' + bad.join('\n') : 'stamps: all right\n' + seen.join(' | ');
