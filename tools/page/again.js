// Another night in the game (js/again-ui.js): the screen by its buttons, begun, a race of the story with stronger rivals, the copy brought
// back, the ending offered. Pictures at whatever W, H and TOUCH are given. PART=flow or shots
const bad = [], ok = (v, t) => v || bad.push(t);
const A = await import('./js/again.js'), { EVENTS } = await import('./js/career.js'), { reads } = await import('./js/readable.js');
const { copies } = await import('./js/again-ui.js');
localStorage.removeItem('mayonaka.again');
D.startCampaign();
const c = C.career, wait = ms => new Promise(r => setTimeout(r, ms));
if (!c.state.current) c.pickStarter('momo');
C.E.shop('garage');
const q = s => document.querySelector(s);
const open = async k => { const b = q(`#menus [data-k="${k}"]`); ok(b, 'no button ' + k); b?.click(); await wait(420); };
const fits = name => {
  const p = q('#menus .cm-panel'), r = p?.getBoundingClientRect();
  ok(r && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, name + ': panel outside');
  for (const e of p?.querySelectorAll('.cm-body *, footer *') || []) {
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).overflowX !== 'visible' && e.tagName !== 'CANVAS') bad.push(`${name}: cut off ${e.className || e.tagName}`);
    const b = e.getBoundingClientRect();
    if (b.width && (b.right > r.right + 1 || b.left < r.left - 1)) bad.push(`${name}: wider than the panel: ${e.className || e.tagName}`);
  }
};
C.roam(); step(1);
D.menu().open('hub'); await wait(300);
await open('rise'); await open('again'); fits('early'); await photo('a1-early');
ok(!q('[data-k="begin"]'), 'it can be begun too early');
for (const e of EVENTS.filter(A.isStory)) c.state.done[e.id] = { medal: 'silver', best: e.target ? e.target[1] : 100 };
Object.assign(c.state, { fans: 60000, cash: 4200000, ending: 2 });
c.addCar?.('gekko');
await open('done'); D.menu().close(); D.menu().open('hub'); await wait(200); await open('rise'); await photo('a2-rise');
await open('again'); fits('ready'); await photo('a3-ready');
const before = JSON.stringify(c.toJSON());
await open('begin'); fits('about'); await photo('a4-about');
await open('go'); fits('sure'); await photo('a5-sure'); ok(JSON.stringify(c.toJSON()) === before, 'something changed before the second yes');
await open('no'); await open('go'); await open('yes'); await wait(2300); fits('begun'); await photo('a6-begun');
ok(A.round(c.state) === 1 && c.storyChapter() === 1 && c.chapter() === 5, 'not begun');
ok(copies.list().length === 1 && reads(c.toJSON()), 'no copy');
D.menu().close(); C.roam(); D.menu().open('hub'); await wait(300); await photo('a7-hub');
// rivals of the story, first night and second
const pace = n => { const a = c.state.rise; if (!n) delete c.state.rise; C.start('race2'); step(0.2); const r = C.rivals.map(x => [x.skill, x.spec.power, x.spec.grip]); c.state.rise = a; C.quit?.(); C.roam(); return r; };
D.menu().close();
const one = pace(0), two = pace(1);
ok(one.length === two.length && one.every((x, i) => two[i][0] > x[0] && two[i][1] > x[1] && two[i][2] > x[2]), `rivals: ${JSON.stringify([one[0], two[0]])}`);
// a boss beaten again
c.state.rise.again.done.boss1 = 'gold'; c.state.rise.again.done.final = 'gold'; for (const e of EVENTS) if (e.boss) c.state.rise.again.done[e.id] = 'gold';
D.menu().open('hub'); await wait(200); await photo('a8-hub-end'); ok(q('[data-k="ending"]')?.classList.contains('cm-new'), 'the ending is not offered again');
await open('rise'); await open('again'); fits('second'); await photo('a9-second');
await open('copies'); fits('copies'); await open('copy0'); await open('bring'); fits('bring'); await photo('b1-copies');
await open('yes'); await wait(600);
ok(A.round(c.state) === 0 && JSON.stringify(c.state.done) === JSON.stringify(JSON.parse(before).done) && JSON.stringify(c.state.cars) === JSON.stringify(JSON.parse(before).cars), 'the copy did not come back');
ok(copies.list().length === 2 && copies.list().some(x => A.round(x.save) === 1), 'the save that was played is not kept');
ok(C.mode === 'roam' || C.mode === 'show', 'where am I: ' + C.mode);
return bad.length ? 'BAD ' + bad.join('; ') : 'fine';
