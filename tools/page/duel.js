// Every duel is first to the finish: PART=rules checks how each one ends, PART=EVENT drives that one with the automatic driver
window.D_ = D;
const { profile } = await import('./js/drive.js'), { EVENTS } = await import('./js/career.js'); eval(PILOT);
D.shot({ d: 0, s: 478 }); const st = C.career.state, out = []; st.cash = 1e9; C.career.pickStarter('tsubame'); C.enterMode(); S.run = true; st.fans = 1e6; C.E.pop = () => {}; C.E.showResults = () => {};
const go = id => { C.roam(); C.start(id); for (let i = 0; i < 900 && C.mode !== 'run'; i++) C.update(1 / 60); }, part = 'PART', duels = EVENTS.filter(e => e.type === 'duel' && !e.city && !e.drag); // the street duels: page/cityrace.js, drag races: page/fast.js
if (part === 'rules') {
  let bad = 0;
  for (const e of duels) {
    const r = [];
    go(e.id); C.rivals[0].gone = C.gone + 400; step(20, {}); r.push(C.mode === 'run'); // far behind: still on
    for (let i = 0; i < 30; i++) C.crash(20, 1, 'wall', 0); step(0.2); r.push(C.mode === 'run'); // wrecked: still on
    if (e.id === duels[0].id) { document.body.classList.add('driving', 'camp'); D.menu().hud(C.hud()); r.push(/ahead/.test(document.querySelector('.hud-duel').textContent)); out.push(document.querySelector('.hud-duel').textContent); }
    C.rivals[0].gone = C.dist + 1; C.rivals[0].done = C.time; step(0.1); r.push(C.result.won === false);
    go(e.id); C.rivals[0].gone = 100; C.gone = C.dist + 1; if (e.road === 'pass') { C.body.place(e.to.s + 60, 2.2, 25, Math.PI); C.sync(0); let w; step(6, { gas: true }, () => C.mode === 'done' && (w ??= C.result?.won)); r.push(w === true); } else { step(0.05); r.push(C.result.won === true); } // the pass measures how far you are by the road itself
   
    if (r.includes(false)) bad++; out.push(e.id + ' ' + r.join(' '));
  }
  out.push(bad ? 'FAILED ' + bad : `all ${duels.length} duels right`);
} else {
  C.career.addCar('CAR'); C.career.select('CAR'); C.fit(); go(part); const prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95 }); let lead = 0, was = 0, worst = 0;
  for (let i = 0; i < 400 * 60 && C.mode === 'run'; i++) { step(1 / 60, {}, () => pilot(C, S, { prof, k: 0.92 })); const g = C.gone - C.rivals[0].gone; if (g * was < 0) lead++; was = g; worst = Math.min(worst, g); }
  out.push(`${part} ${C.result?.won ? 'won' : 'lost'} in ${C.time | 0} s, gap at the end ${was | 0} m, lead changed ${lead} times, furthest behind ${worst | 0} m`);
}
return out.join('\n');
