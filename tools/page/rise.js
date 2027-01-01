// The core of "Your rise" (js/rise-ui.js): the button in the pause menu, the screen, the line on the road, and a race made on the fly for a part,
// driven to its end by putting the car at the finish. Says BAD when something is off. Pictures at whatever W and H are given.
const bad = [], ok = (v, t) => v || bad.push(t);
const M = await import('./js/rise-ui.js');
D.startCampaign();
C.career.state.done = { clock1: { medal: 'gold', best: 0 } };
if (!C.career.state.current) C.career.pickStarter('momo');
C.E.shop('garage');
const q = s => document.querySelector(s);
const open = async k => { q(`[data-k="${k}"]`)?.click(); await new Promise(r => setTimeout(r, 60)); };
C.roam(); step(1);
D.menu().open('hub'); await new Promise(r => setTimeout(r, 300));
await photo('hub'); ok(q('[data-k="rise"]'), 'no button in the pause menu');
await open('rise'); await photo('rise'); ok(document.querySelectorAll('.rs-card').length === 7, 'seven cards');
for (const id of M.SCREEN_IDS) { await open(id); ok(q('#menus .cm-panel'), 'screen ' + id); await photo('part-' + id); await open('back'); }
// a race on the fly
let got = null; C.rise.parts.turf.done = (ev, won) => ((got = won), { lines: ['A test.'], facts: [['Money', '¥0']] });
D.menu().close();
const ev = M.race({ part: 'turf', like: 'duel1', name: 'Test', jp: '決闘', rivals: ['riku'] });
C.start(ev); step(5); ok(C.mode === 'run', 'did not start: ' + C.mode);
C.gone = C.dist - 5; C.rivals[0].gone = 0; step(8, { gas: true });
ok(got === true, `done() not told of the win: ${got}, ${C.mode}, ${C.gone | 0} of ${C.dist | 0}, ${C.body.speed | 0} m/s`);
await new Promise(r => setTimeout(r, 300)); await photo('result');
D.menu().close(); C.roam(); C.E.busy = () => false; step(0.5); C.rise.say({ title: 'Test line', jp: '縄張り', text: 'One line on the road.', kind: 'turf' }); step(0.2); ok(q('#riseline')?.hidden === false, 'no line on the road, busy: ' + C.E.busy() + ' ' + C.mode); await new Promise(r => setTimeout(r, 900)); await photo('line');
const { reads } = await import('./js/readable.js'); ok(reads(C.career.toJSON()), 'the save cannot be read back');
return bad.length ? 'BAD ' + bad.join('; ') : 'fine';
