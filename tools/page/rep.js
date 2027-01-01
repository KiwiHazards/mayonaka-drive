// Your name in the game (js/rep-ui.js). PART=screen: the screen by its buttons, unknown, known and famous, with stills. PART=count: what
// driving brings, the line on the road, a rewind. PART=invites ONLY=all: every invitation started, its rule broken, kept, and what it says.
// Give all three arguments, SNAP=0 without stills. W, H and TOUCH as for every page test
const bad = [], ok = (v, t) => v || bad.push(t);
const part = 'PART', only = 'ONLY';
const { ROAD } = await import('./js/net.js'), R = await import('./js/rep.js'), UI = await import('./js/rep-ui.js'), { reads } = await import('./js/readable.js');
D.startCampaign();
const still = async name => { if (SNAP) try { await photo(name); } catch { console.log('no still ' + name); } }; // a loaded machine may be too slow for one
const c = C.career, wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s);
if (!c.state.current) c.pickStarter('momo');
c.state.done = { clock1: { medal: 'gold', best: 0 } };
C.E.shop('garage');
C.E.busy = () => false;
const M = () => D.menu();
const open = async k => { const b = q(`#menus [data-k="${k}"]`); ok(b, 'no button ' + k); b?.click(); await wait(250); };
const fits = name => {
  const p = q('#menus .cm-panel'), r = p.getBoundingClientRect();
  ok(r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, name + ': panel outside');
  for (const e of p.querySelectorAll('.cm-body *, footer *')) {
    const b = e.getBoundingClientRect();
    if (e.closest('svg')) continue;
    if (b.width && (b.right > r.right + 2 || b.left < r.left - 2)) bad.push(`${name}: wider than the panel: ${e.className || e.tagName}`);
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).overflowX === 'hidden' && !/IMG|CANVAS/.test(e.tagName)) bad.push(`${name}: cut off ${e.className}`);
  }
  const s = [...document.querySelectorAll('.rp-sign')].map(e => e.getBoundingClientRect());
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) if (s[i] && s[i].left < s[j].right && s[i].right > s[j].left && s[i].top < s[j].bottom && s[i].bottom > s[j].top) bad.push(name + ': two signs over one another');
};
const show = async () => { M().close(); M().open('hub'); await wait(150); await open('rise'); await open('rep'); await wait(1600); };
C.roam(); step(1);
if (part === 'screen') {
  c.state.done = {}; await show(); fits('nobody'); await still('r1-nobody');
  for (const [w, n] of [['drift', 1400], ['race', 340], ['night', 700], ['outlaw', 80]]) R.gain(c.state, w, n);
  R.gain(c.state, 'drift', 300);
  Object.assign(c.state, { fans: 21000 }); R.keepInvite(c.state, R.INVITE.d1, true); R.keepInvite(c.state, R.INVITE.n1, false);
  await show(); fits('drifter'); await still('r2-drifter');
  await open('inv-d2'); fits('letter'); await still('r3-letter');
  await open('way-night'); await open('inv-n2'); fits('night'); await still('r4-night');
  c.state.done.final = { medal: 'gold', best: 90 }; c.state.fans = 170000; R.gain(c.state, 'outlaw', 5000); R.famed(c.state);
  await show(); fits('famous'); await still('r5-famous');
  await open('way-race'); fits('race'); await open('inv-r4'); fits('shut');
  M().close();
  // the arrow keys reach all of it
  await show();
  const seen = new Set(), press = async k => { dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true })); await wait(40); seen.add(document.activeElement?.dataset?.k); };
  q('[data-k="way-drift"]').focus(); await press('ArrowUp');
  for (const k of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown'])  await press(k);
  for (const k of ['way-drift', 'way-race', 'way-night', 'way-outlaw']) ok(seen.has(k), 'the keys do not reach ' + k + ': ' + [...seen]);
  ok([...seen].some(k => k?.startsWith('inv-')), 'the keys do not reach the invitations: ' + [...seen]);
}
if (part === 'count') {
  C.police.step = () => {}; C.legend.step = () => {}; C.traffic = () => {}; C.dares.step = () => {};
  C.put(1, 400, -5.4); C.body.u = 28;
  let before = { ...R.points(c.state) };
  for (let i = 0; i < 240; i++) { C.body.u = 28; C.body.lat = -5.4; C.body.psi = 0; step(0.2, {}); }
  ok(R.points(c.state).night >= before.night + 4, 'no point for a clean kilometre: ' + JSON.stringify([before, R.points(c.state)]));
  before = { ...R.points(c.state) };
  C.crash(3, 1, 'wall'); C.feat('Drift', 600, true); C.feat('Near miss', 200, true);
  ok(R.points(c.state).drift > before.drift && R.points(c.state).race > before.race, 'no point for a slide');
  c.tell('escape', { report: { heat: 3, out: 1 }, got: {} }); c.tell('taxi', { good: true, cash: 1 });
  ok(R.points(c.state).outlaw >= before.outlaw + 31 && R.points(c.state).night >= before.night + 22, 'an escape, a ride');
  const p0 = { ...R.points(c.state) }, frame = [], tape = { back: false, i: 0, num(o, k) { this.back ? (o[k] = frame[this.i++]) : frame.push(o[k]); }, value(v) { return this.back ? frame[this.i++] : (frame.push(v), v); } };
  C.rise.parts.rep.keep(tape); C.feat('Drift', 700, true); tape.back = true; C.rise.parts.rep.keep(tape);
  ok(JSON.stringify(R.points(c.state)) === JSON.stringify(p0), 'a rewind keeps points');
  for (let i = 0; i < 40; i++) C.feat('Drift', 700, true);
  step(0.5); ok(R.known(c.state) === 'drift' && q('#riseline')?.hidden === false, 'no name on the road: ' + JSON.stringify(R.points(c.state)));
  await wait(500); await still('r6-line'); ok(c.state.mail?.due.length, 'nobody rings');
  c.state.done.final = { medal: 'gold', best: 1 }; c.state.fans = 120000; const cash = c.state.cash; step(3); ok(c.state.cash >= cash + 9e6, 'fame does not pay');
  ok(reads(c.toJSON()), 'the save cannot be read back');
}
if (part === 'invites') {
  for (const w of R.WAYS) R.gain(c.state, w, 3000);
  c.state.cars.momo.parts = {};
  const out = [];
  for (const i of R.INVITES) {
    if (only !== 'all' && !only.split('+').includes(i.id)) continue;
    const start = () => { C.start(UI.eventFor(i, c)); step(5, {}); ok(C.mode === 'run', `${i.id} does not start: ${C.mode} ${JSON.stringify(said)}`); };
    let said = null; C.E.showResults = (ev, r) => (said = r.rise);
    const end = () => { for (let n = 0; n < 30 && !said; n++) step(0.2, {}); return said; };
    start(); step(0.5, { gas: true }); await still('v-' + i.id);
    const line = q('#repline'), wants = i.rule && ['touch', 'cap', 'floor', 'chain', 'spill'].some(k => i.rule[k] != null);
    ok((!!line && !line.hidden) === !!wants, `${i.id}: its rule is ${line?.hidden ? 'not ' : ''}shown`);
    if (i.rule?.head) ok(C.rivals.every(r => r.gone > C.gone + 60), i.id + ': no head start');
    if (i.rule?.own) ok(C.rivals.length === 3 && C.rivals.every(r => r.r.car === 'momo'), i.id + ': not your car');
    if (i.set?.dark) ok(C.ev?.dark, i.id + ': the lamps are on ' + C.mode);
    if (i.hot) ok(C.hot, i.id + ': no police');
    // the rule broken
    const broke = { touch: () => { for (let n = 0; n <= i.rule.touch; n++) { C.crash(4, 1, 'wall'); step(1, {}); } }, cap: () => { C.body.u = i.rule.cap; step(1.2, { gas: true }); C.body.u = i.rule.cap; step(1.4, { gas: true }); }, floor: () => { C.body.u = 40; step(0.2, {}); C.body.u = 20; step(3.5, { brake: true }); }, spill: () => { C.spill = 0.6; step(0.1, {}); } };
    for (const k in broke) {
      if (i.rule?.[k] == null) continue;
      said = null; if (C.mode !== 'run') start();
      broke[k](); const r = end();
      ok(r && !r.won && r.sub && r.again, `${i.id}: ${k} broken, but ${JSON.stringify(r && [r.won, r.sub])}`);
      ok(!R.kept(c.state, i), i.id + ': kept all the same');
    }
    // and kept: put at the finish
    said = null; start(); const cash = c.state.cash;
    if (i.type === 'drift') { C.score = i.set.target[2] + 10; if (i.rule?.chain) { C.score = 0; step(0.02, {}); C.score = i.set.target[2] + 10; step(0.02, {}); } }
    if (i.type === 'shake') { C.time = 60; C.end(true); }
    else {
      for (const r of C.rivals) r.gone = Math.min(r.gone, C.gone - 200);
      C.place = 1;
      if (!C.ev) { bad.push(i.id + ' is over already: ' + C.mode); continue; }
      if (C.ev.to && !C.cr) { C.put(ROAD[C.ev.to.road].di, C.ev.to.s, -2.1, 0, C.ev.to.road); step(0.2, {}); }
      else if (C.cr) C.end(true); else { C.gone = C.dist + 1; step(0.2, {}); }
      if (C.mode === 'run') C.end(true);
    }
    const r = end();
    ok(r && r.won && R.kept(c.state, i) === 2 && c.state.cash > cash && r.facts.length > 3, `${i.id}: kept, but ${JSON.stringify([r, R.kept(c.state, i)])}`);
    out.push(`${i.id} par ${C.par?.map(x => Math.round(x))}`);
    if (['d1', 'r2'].includes(i.id)) { D.menu().open('riseResult', r); await wait(400); await still('v-' + i.id + '-result'); D.menu().close(); }
  }
  ok(reads(c.toJSON()), 'the save cannot be read back');
  console.log(out.join('\n'));
  C.roam(); step(0.2); ok(q('#repline').hidden, 'the rule stays on the road');
  return (bad.length ? 'BAD ' + bad.join('\n') : 'fine') + '\n' + out.join('\n');
}
return bad.length ? 'BAD ' + bad.join('\n') : 'fine';
