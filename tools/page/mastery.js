// Car mastery in the game (js/mastery-ui.js). PART=rules: driving teaches the car, the rewards, horn, frame, rewind's numbers, a last test
// begun, won and paid once; PART=shots: the shelf, a car mastered, the choice, the garage, the dealer, at whatever W, H and TOUCH are given;
// PART=keys: every button of the screen by arrow keys. Says BAD when something is off.
// PART=tests WHICH=momo+oni SKILL=0.84 SEEDS=1: last tests driven to their ends by the automatic drivers, each in its own car as it was built.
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
  const cash = s.cash; row().x = 1700; C.rise.parts.mastery.hear('chain', { points: 9000 }); ok(M.levelOf(s, 'momo') === 10 && s.cash === cash, 'paid twice after a rewind');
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
} else if (part === 'tests') {
  const { profile } = await import('./js/drive.js'), N = await import('./js/net.js'), { slider } = await import('./tools/slider.js'), { passDriver } = await import('./tools/passdriver.js'), { router } = await import('./tools/router.js'), P = await import('./js/passroad.js');
  window.D_ = D; if (!window.racer) eval(await (await fetch('tools/racer.js')).text()); if (!window.citypilot) eval(await (await fetch('tools/citypilot.js')).text());
  let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  C.save = C.E.pop = () => {}; C.E.busy = () => false; s.cash = 1e9; const b = C.body, inp = C.inp, clamp = (x, a, c) => Math.max(a, Math.min(c, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let res = null; const done = C.rise.parts.mastery.done; C.rise.parts.mastery.done = (ev, won, r) => ((res = { ...r, won: M.judge(ev, won, r), raw: won }), done.call(C.rise.parts.mastery, ev, won, r));
  /** A far road, up or down it, with this share of the tyres; it sees the traffic */
  const far = (Q, dir, skill, line, most) => {
    const L = Q.path.len, m = Math.ceil(L / 4) + 1, want = new Float32Array(m), a = b.spec.grip * 9.81 * skill * (1 - .2 * Math.max(S.rain, C.wet || 0)), stop = b.spec.brake * 9.81 * .62 * skill;
    for (let i = 0; i < m; i++) want[i] = Math.min(most, Math.sqrt((a * (1 - .3 * (Q.snow?.(Math.min(L, i * 4)) || 0))) / Math.max(1e-4, Math.abs(Q.path.curve(Math.min(L, i * 4))) * (1 - .1 * line))));
    for (let q = 1; q < m; q++) { const i = dir > 0 ? m - 1 - q : q; want[i] = Math.min(want[i], Math.sqrt((want[i + dir] ?? 90) ** 2 + 2 * stop * 4)); }
    C.read = () => {
      const x = clamp(b.s + dir * (6 + b.speed * .36), 1, L - 1), free = !C.ev?.traffic, k = Q.path.curve(clamp(x + dir * 10, 1, L - 1)), at = clamp(Math.round((b.s + dir * b.speed * .12) / 4), 0, m - 1);
      let v = want[at], lat = Q.narrow === false || !Q.narrow && !free ? -5.4 : free ? clamp(k * 170, -1, 1) * 2 * line : -dir * 2.1;
      const cars = [...D.traffic().filter(t => t.on), ...C.rivals.map(r => ({ s: r.s ?? 1e9, lat: r.lat, len: r.len, v: r.v * dir, dir }))]; let g = 1e3, come = 1e3;
      for (const t of cars) { const d = (t.s - b.s) * dir - (t.len + b.length) / 2; if (d < -9) continue; if (t.dir === dir && Math.abs(t.lat - b.lat) < 2.2) { g = Math.min(g, d); if (d < 10 + b.speed * .8 && d > -1) v = Math.min(v, Math.max(0, t.v * dir + (d - 6) * .8)); } else if (t.dir !== dir) come = Math.min(come, Math.max(0, d)); }
      if (g < 60 && come > (b.speed + 24) * 4 && Math.abs(k) < .012) { lat = dir * 2.1; if (Math.abs(b.lat - lat) < 1.6 || g > 12) v = want[at]; } else if (come < 40 && g > 9) lat = -dir * 2.1;
      const p = Q.path.pos(x, lat), q = Q.path.pos(b.s, b.lat), e = wrap(Math.atan2(p.x - q.x, q.z - p.z) - Q.path.at(b.s).a - b.psi);
      return Object.assign(inp, { steer: clamp(e * 2.4 * Math.min(1, 24 / Math.max(b.speed, 1)) - b.r * .1 + k * dir * b.speed * .4, -1, 1), gas: b.speed < v ? clamp((v - b.speed) * .5, .2, 1) : 0, brake: b.speed > v + 1 ? clamp((b.speed - v) * .4, .2, 1) : 0, hand: 0, nos: free && b.speed < v - 8 && Math.abs(k) < .004 ? 1 : 0 });
    };
  };
  /** Slides from side to side on the ring, as page/drift.js does */
  const swing = () => { let side = 1, hb = 0, pc = 0; return () => { const i = inp; Object.assign(i, { nos: 0, brake: 0, hand: 0, gas: 1 }); const k = C.curveG(C.G(S.di, b.s + 15)), chi = b.psi + b.beta, cr = (chi - pc) * 60; pc = chi; if (b.speed < 19 && Math.abs(b.beta) < .15) { i.steer = clamp(-b.lat * .06 - b.psi * 3 + k * 80, -1, 1); hb = 0; return i; } const p = chi + cr * .5 + b.lat * .06; if (p > .2) side = -1; if (p < -.2) side = 1; i.steer = side; const sl = b.beta * -side; hb -= 1 / 60; if (sl < .12 && hb < -.6 && Math.abs(b.beta) < .16) hb = .4; i.hand = hb > 0 ? 1 : 0; if (Math.abs(b.beta) > .6 || b.speed > 27) i.gas = .45; return i; }; };
  for (const id of 'WHICH' === 'all' ? M.IDS : 'WHICH'.split('+')) for (let n = 0; n < SEEDS; n++) {
    seed = 5 + n * 31; delete C.read; C._pf = null; if (!s.cars[id]) { if (M.SHELF.includes(id)) C.career.addCar(id); else s.cars[id] = { parts: {}, look: {} }; } C.roam(); C.career.select(id);
    const ev = U.testFor(C, id); res = null; C.start(ev); C.fit?.(); let t = 0, hits = 0; const crash = C.crash; C.crash = (v, ...a) => { if (v > 2.6) hits++; crash.call(C, v, ...a); };
    const dir = ev.dir || 1, Q = ev.far && N.ROAD[ev.road].far;
    let auto = null;
    if (ev.road === 'pass') { if (ev.type === 'drift') { const d = slider(P, { dir, want: .6, dare: SKILL }); C.read = () => Object.assign(inp, d(b, 1 / 60)); } else auto = passDriver(D, C, S, P, { nitro: ev.type !== 'tofu', keys: false, skill: ev.type === 'tofu' ? SKILL * .72 : SKILL }), auto?.go?.(dir); }
    else if (ev.city) auto = { tick: () => window.citypilot(C, { profile, k: SKILL + .1 }) };
    else if (ev.type === 'drift' || ev.gates) { if (Q) { const d = slider(Q.path ? { path: Q.path, half: Q.half } : Q, ev.gates ? { dir: 1, want: .2, dare: .9, tight: 1 / 26, at: 1.5, straight: 0, lag: .05 } : { dir: 1, want: .55, dare: .82, tight: 1 / 50, at: 0, straight: 0, lag: .08 }); C.read = () => Object.assign(inp, d(b, 1 / 60)); } else C.read = swing(); }
    else if (Q) far(Q, dir, SKILL, .4, Q.narrow ? 47 : 120);
    else if (ev.road) { auto = router(D, C, S, N, 46, true, undefined, true); let on = false; const a = auto; auto = { tick() { a.tick(); if (C.mode === 'run' && !on) ((on = true), a.trip(ev.to)); } }; }
    else if (ev.type === 'jump') C.read = () => { const e = (-2.1 - b.lat) * .1 - b.psi * 2 + C.path.curve(b.s + b.u * .5) * 30; return Object.assign(inp, { steer: Math.abs(e) < .06 ? 0 : Math.sign(e), gas: 1, brake: 0, hand: 0, nos: b.s > 900 ? 1 : 0 }); };
    else auto = { tick: () => window.racer(C, S, { prof: sp => profile(sp, g => C.curveG(g), C.loop, { skill: .95 }), k: SKILL + .06, wait: .2 }) };
    let gaps = '';
    while (!res && t < 420) { step(1, {}, () => auto?.tick?.()); t++; D.places?.tend(.02); if (ev.to && !Q && !ev.city && ev.road !== 'pass' && t % 15 === 0) gaps += ` ${C.road}:${b.s | 0}@${b.speed | 0}`; if (C.mode === 'run' && t % 12 === 0 && C.rivals.length) gaps += ' ' + C.rivals.map(r => Math.round(r.gone - C.gone)).join('/'); }
    C.crash = crash; log.push(`\n${id} ${ev.type} ${ev.like || ''}: ${res ? (res.won ? 'WON' : 'lost') : 'NOT FINISHED at ' + C.road + ' ' + (b.s | 0)} time ${C.time.toFixed(1)}${ev.times ? ' of ' + ev.times[0] : ''} score ${Math.round(res?.score || C.score)}${ev.target ? ' of ' + ev.target[0] : ''} place ${C.place}${ev.type === 'tofu' ? ' spill ' + (C.spill * 100).toFixed(0) + '%' : ''} hits ${hits} harm ${C.harm.out ? 'WRECK' : ''} ${res?.why || ''} ${gaps ? 'way or rivals ahead:' + gaps : ''}`);
  }
} else {
  // a garage with something of everything
  const { BUY_IDS } = await import('./js/carlist.js');
  for (const id of ['momo', 'tsubame', 'royale', 'kagero', 'raiden', 'gekko', 'hakobi', 'kamome', 'mame', 'stallion', 'suisei']) if (!s.cars[id]) C.career.addCar(id);
  s.done = { clock1: { medal: 'gold', best: 0 } }; s.cars.kagero.look = { ...s.cars.kagero.look, paint: 3 };
  s.rise = { ...s.rise, mastery: { v: 1, c: { momo: { x: 2750, g: 10, p: 1, m: 1 }, tsubame: { x: 2750, g: 10, p: 2, s: 1 }, royale: { x: 2750, g: 10, m: 1 }, kagero: { x: 1480, g: 7, p: 1 }, raiden: { x: 730, g: 5 }, gekko: { x: 300, g: 3 }, hakobi: { x: 2750, g: 10, m: 1 }, kamome: { x: 90, g: 1 }, stallion: { x: 1900, g: 8, p: 2 } } } };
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
