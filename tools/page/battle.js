// Highway battles (js/battle.js). PART=rules: every way one can end, and that free roam is in order after it. PART=drive: whole battles by the automatic driver,
// CHAPTER 1 to 5, KK its pace and wits (.8 careful, .9 average, 1 quick), COUNT how many. PART=roam: MINUTES of free roam with rivals about, looking for overlaps, bad values and cars left behind.
window.D_ = D;
const { profile } = await import('./js/drive.js'), { EVENTS, rivalsFor, RIVALS } = await import('./js/career.js'); eval(RACER);
D.shot({ d: 0, s: 478 }); const c = C.career, out = [], part = 'PART', dt = 1 / 60, prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }), B = C.battle, pops = [];
c.pickStarter('tsubame'); c.state.cash = 1e9; C.enterMode(); S.run = true; C.E.pop = t => pops.push(t); C.E.busy = () => false; document.body.classList.add('driving', 'camp');
const chapter = n => { for (const e of EVENTS) if (e.boss && e.chapter < n) c.state.done[e.id] = { medal: 'gold', best: 0 }; }, car = id => { if (!c.owns(id)) c.addCar(id); c.select(id); C.fit(); };
const drive = k => racer(C, S, { prof, k, wait: k < 0.85 ? 0.45 : k > 0.95 ? 0.1 : 0.22 }), hold = (gas = 0, brake = 0, steer = 0) => (C.read = () => Object.assign(C.inp, { gas, brake, steer, hand: 0, nos: 0, up: 0, down: 0 }));
const scene = () => Object.values(C.pool).flat().filter(h => h.group.visible).length, order = () => C.mode === 'roam' && !B.on && C.ev == null && c.state.cash >= 0 && scene() <= C.rivals.length;
if (part === 'rules') {
  C.traffic = () => {}; // an empty road, so the driver cannot spoil a check
  let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; out.push(`${ok ? 'ok  ' : 'BAD '} ${name} ${more}`); };
  const begin = (id = 'riku', di = 0, s = 700) => { C.roam(); C.put(di, s, -5.4, 20); C._rc = null; const ok = B.challenge(id); for (let i = 0; i < 1500 && B.now?.phase === 'line'; i++) step(dt, {}, () => drive(0.45)); return ok && B.now?.phase === 'run'; };
  const clear = (sec = 3) => step(sec, {}, () => drive(0.8)), rec = id => JSON.stringify(c.state.rec?.[id] || [0, 0]);
  // found on the road, asked with the lights
  C.roam(); C.put(1, 500, -5.4, 25); B.wait = 0; let met = ''; step(60, {}, () => { drive(0.9); if (!B.near || met) return; D.menu().hud(C.hud()); met = document.querySelector('.hud-prompt').textContent; C.flash(); if (!B.on) met = 'no answer'; }); check('a rival is met and answers the lights', /¥/.test(met), met);
  C.roam(); check('leaving gives up and clears the road', order() && scene() === 0);
  let cash = c.state.cash; check('line-up leads to go', begin()); B.now.r.gone = C.gone - 199; step(dt); const still = B.on; B.now && (B.now.r.gone = C.gone - 201); step(dt); check('won at 200 m ahead, not before', still && !B.on && B.last?.won === true && c.state.cash > cash, `paid ${c.state.cash - cash}, record ${rec('riku')}`);
  const first = c.state.cash - cash; clear(8); cash = c.state.cash; begin(); B.now.r.gone = C.gone - 201; step(dt); check('the same person again pays less', c.state.cash > cash && c.state.cash - cash < first, String(c.state.cash - cash)); check('the result goes away', (clear(8), B.last === null)); check('the forks open again', !B.shut && C.free);
  cash = c.state.cash; begin(); B.now.r.gone = C.gone + 201; step(dt); check('lost at 200 m behind, costs nothing', B.last?.won === false && c.state.cash === cash, rec('riku')); clear(); check('order after a loss', order());
  begin(); C.gone = 5000; B.now.r.gone = 4999; step(dt); check('after 5 km the leader wins', B.last?.won === true); begin(); C.gone = 4990; B.now.r.gone = 5000.5; step(dt); check('after 5 km the leader wins, them', B.last?.won === false);
  begin(); hold(0, 0); step(1); check('a moment without gas is not giving up', B.on); hold(0, 1); for (let i = 0; i < 900 && B.on; i++) { if (C.body.speed < 0.8) hold(0, 0); step(dt); } check('stopping gives up', B.last?.won === false && /pulled|^$/.test(B.last.why || ''), B.last?.why || 'left behind'); delete C.read;
  begin(); C.body.psi = Math.PI; C.body.place(C.body.s, 2.1, 15, Math.PI); hold(0.5); step(3); check('turning round gives up', !B.on && /back/.test(B.last?.why)); 
  begin(); for (let i = 0; i < 25; i++) C.crash(20, 1, 'wall', 0); C.body.u = 3; step(1, {}, () => drive(0.9)); check('a crash does not end it', B.on); C.recover(); check('nor does recovering', B.on && order.call() === false);
  C.start(EVENTS.find(e => e.type === 'race').id); check('an event started from the menu gives up', !B.on && C.mode === 'grid' && C.rivals.every(r => r.goal == null)); C.roam(); 
  begin(); D.showroom('garage'); check('entering a shop gives up', !B.on && C.mode === 'show' && !C.rivals.length && scene() === 0); C.roam();
  // through the end of a district, from the lane that leads downtown otherwise, and beginning in the middle of a tunnel
  for (const di of [0, 1, 2]) { const L = C.paths[di].len; check(`district ${di} change with both cars`, begin('riku', di, L - 700)); let sw = 0, was = S.di, fine = true; for (let i = 0; i < 60 * 60 && B.on && !sw; i++) { step(dt, {}, () => drive(0.8)); if (S.di !== was) sw++; if (sw && Math.abs(B.gap(B.now.r) + (C.gone - B.now.r.gone)) > 6) fine = false; } check('  still on the loop, gap unbroken', sw && S.di === (di + 1) % 3 && fine && B.on, `gap ${B.on ? (C.gone - B.now.r.gone) | 0 : '-'}`); if (B.on) { B.now.r.gone = C.gone - 201; step(dt); } check('  ended in the tunnel, forks stay shut', B.shut && !C.free); clear(14); check('  open outside it', C.free && order()); }
  check('begins in the middle of a tunnel', begin('riku', 1, 60)); B.now.r.gone = C.gone + 201; step(dt); clear(1);
  C.roam(); C.put(3, 300, -5.4, 10, 'chuo'); check('never downtown', B.challenge('riku') === false && !B.on); step(5, {}, () => hold(0.3)); check('no rival downtown', !C.rivals.length); delete C.read;
  C.roam(); C.put(0, 700, -5.4, 0); hold(0, 1); B.challenge('riku'); step(31); check('called off when nobody lines up', !B.on && pops.includes('Called off')); delete C.read;
  // refusing
  car('gekko'); check('refuses a far faster car', (B.near = C.rivals[0] || B.add('riku', 0, 800, -2.1), B.ask(), !B.on && /too fast/.test(pops.at(-1))), pops.at(-1)); C.roam(); chapter(5); car('tsubame'); B.near = B.add('sayo', 0, 800, -2.1); B.ask(); check('refuses a far slower one', !B.on && /faster car/.test(pops.at(-1)), pops.at(-1));
  // the same by key, by a tap on the sign and by gamepad
  car('tsubame'); c.state.done = {}; const real = navigator.getGamepads;
  for (const [how, press] of [['key', () => dispatchEvent(new KeyboardEvent('keydown', { key: 'g' }))], ['tap', () => { D.menu().hud(C.hud()); document.querySelector('.hud-prompt').click(); }], ['gamepad', () => { const pad = { connected: true, mapping: 'standard', axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ value: i === 3 ? 1 : 0, pressed: i === 3 })) }; navigator.getGamepads = () => [pad]; delete C.read; step(dt * 2); navigator.getGamepads = real; }]]) { C.roam(); C.put(0, 700, -5.4, 22); const r = B.add('riku', 0, 716, -2.1); r.v = 22; hold(0.3); step(dt * 2); const near = !!B.near; press(); check('asked by ' + how, near && S.flash > 0 && B.now?.r === r); }
  delete C.read; C.roam(); const t0 = performance.now(); B.spawn(); check('a rival joins without building a car', performance.now() - t0 < 25, (performance.now() - t0).toFixed(1) + ' ms');
  // the save
  const { Career } = await import('./js/career.js'), again = new Career(JSON.stringify(c)); check('the record is kept', JSON.stringify(again.state.rec) === JSON.stringify(c.state.rec), JSON.stringify(c.state.rec));
  out.push(bad ? 'FAILED ' + bad : 'all battle rules right');
} else if (part === 'drive') {
  const n = CHAPTER, k = KK, cars = { 1: 'tsubame', 2: 'royale', 3: 'kagero', 4: 'suisei', 5: 'raiden' }; chapter(n); car(cars[n]); let wins = 0, by = 0; const times = [], who = rivalsFor(n);
  for (let i = 0; i < COUNT; i++) { c.state.rec = {}; const id = who[i % who.length], di = i % 3; C.roam(); C.put(di, 600 + 37 * i, -5.4, 18); C._rc = null; B.challenge(id); let t = 0, hits = 0; const cr = C.crash; C.crash = function (v, ...a) { if (v > 2.6) hits++; cr.call(this, v, ...a); }; for (let q = 0; q < 1500 && B.now?.phase === 'line'; q++) step(dt, {}, () => drive(0.45)); const r = B.now?.r; for (; t < 400 && B.on; t += dt) step(dt, {}, () => drive(k)); C.crash = cr; const g = r ? C.gone - r.gone : 0; if (B.last?.won) wins++; if (Math.abs(g) >= 199) by++; times.push(t); if ('LONG' === '1') out.push(`${id} ${B.last?.won ? 'won ' : 'lost'} ${t | 0} s, ${g | 0} m, ${(C.gone / 1000).toFixed(1)} km, hits ${hits}`); }
  times.sort((a, b) => a - b); out.push(`chapter ${n} pace ${k} ${cars[n]}: won ${wins} of ${COUNT}, ${by} by 200 m, seconds ${times[0] | 0} to ${times.at(-1) | 0}, middle ${times[times.length >> 1] | 0}`);
} else {
  chapter(3); car('kagero'); C.roam(); C.put(0, 700, -5.4, 20); let met = 0, over = 0, inside = 0, bad = 0, left = 0, frames = 0, n = 0, fought = 0, was = null, most = 0, jump = 0; const seen = new Set(), pos = new Map(), k = [0.8, 0.9, 1];
  step(MINUTES * 60, {}, () => {
    n++; if (S.di === 3) { C.roam(); C.put(0, 700, -5.4, 20); return; } drive(B.now?.phase === 'line' ? 0.45 : B.on ? k[fought % 3] : 0.8); if (B.near && n % 30 === 0) { C.flash(); if (B.on) fought++; } for (const r of C.rivals) { seen.add(r); if (![r.g, r.lat, r.v, r.psi, r.gone].every(Number.isFinite)) bad++; if (Math.abs(r.lat) > 7.6) bad++; const p = pos.get(r); if (p != null && Math.abs(((r.g - p + C.loop * 1.5) % C.loop) - C.loop / 2) > 2.5) jump++; pos.set(r, r.g); const s = C.local(r.g); for (const t of D.traffic()) if (t.on && r.o.group.visible) { frames++; if (Math.abs(t.s - s) < (t.len + r.len) / 2 - 0.4 && Math.abs(t.lat - r.lat) < (t.wid + r.wid) / 2 - 0.35) over++; } if (Math.abs(s - C.body.s) < (r.len + C.body.length) / 2 - 0.5 && Math.abs(r.lat - C.body.lat) < (r.wid + C.body.width) / 2 - 0.35) inside++; }
    most = Math.max(most, C.rivals.length); if (scene() > C.rivals.length) left++; if (![C.body.s, C.body.lat, C.body.u].every(Number.isFinite)) bad++;
  });
  out.push(`${MINUTES} minutes: ${seen.size} rivals met, at most ${most} at once, ${fought} battles, ${JSON.stringify(c.state.rec || {})}`, `rival in traffic ${over} of ${frames} car frames, in the player ${inside} of ${n}, bad values ${bad}, jumps ${jump}, left behind ${left}`);
}
return out.join('\n');
