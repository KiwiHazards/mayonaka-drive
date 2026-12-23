// WHICH=drag1|jump1 ... CAR=tsubame HOW=good|perfect|bad SHOTS=0 : a drag race or a bridge jump driven to its end in the game
const { SHIFT } = await import('./js/drag.js'), { EVENTS } = await import('./js/career.js');
const st = C.career.state, how = 'HOW', shots = SHOTS, ev = EVENTS.find(e => e.id === 'WHICH'), pops = []; let res = null;
await D.startCampaign(); for (let i = 0; i < 200 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 50));
if (!st.current) C.career.pickStarter('tsubame'); st.cash = 1e9; st.fans = 1e6; C.career.addCar('CAR'); C.career.select('CAR');
D.menu().close(); C.workshop.leave(); C.roam(); C.fit(); S.run = true; document.body.classList.remove('menu', 'inshop', 'intro'); document.body.classList.add('driving', 'camp'); document.querySelector('#title').style.display = 'none'; D.rig.set(0);
C.E.pop = t => pops.push(t); C.E.showResults = (e, r) => (res = r);
const pic = async n => { D.menu().hud(C.hud()); const d = document.querySelector('#dash'); if (d) d.style.opacity = 1; D.frame(0.016, true); await photo(n); };
C.start(ev.id); let frames = 0, top = 0, high = 0, slow = 1, k = 0, bad = 0;
while (C.mode !== 'roam' && !res && frames++ < 60 * 90) {
  const h = D.held, b = C.body, dt = (1 / 60) * C.pace; h.left = h.right = h.hand = h.nos = h.brake = false;
  if (ev.drag) {
    const x = C.fast.strip.x; h.gas = C.mode === 'run' || how === 'bad' || x < (how === 'perfect' ? 0.65 : 0.5);
    h.nos = C.mode === 'run' && b.gear > 1; h.hand = C.mode === 'run' && frames % 2 === 0 && (how === 'perfect' ? x >= 0.92 && x < SHIFT.perfect[1] : how === 'good' ? x >= 0.98 : x > 0.6);
  } else { h.gas = how !== 'bad' || b.u < 22; const e = (-2.1 - b.lat) * 0.1 - b.psi * 2 + C.path.curve(b.s + b.u * 0.5) * 30; h.left = e < -0.06; h.right = e > 0.06; h.nos = b.s > 900; }
  S.t += dt; C.update(dt); D.pose(dt); top = Math.max(top, b.u); high = Math.max(high, S.air || 0); slow = Math.min(slow, C.pace); if (![b.s, b.u, b.lat, S.air || 0].every(Number.isFinite)) bad++;
  if (shots) {
    if (ev.drag) { if (k === 0 && C.mode === 'grid' && C.t0 < 1.2) { k++; await pic('grid'); } if (k === 1 && C.mode === 'run' && C.time > 3.4) { k++; await pic('run'); } if (k === 2 && C.gone > 330) { k++; await pic('end'); } }
    else { if (k === 0 && b.s > ev.lip - 14) { k++; D.rig.set(7); D.rig.snap = true; await pic('ramp'); D.rig.set(0); D.rig.snap = true; } if (k === 1 && b.s > ev.lip + 7) { k++; await pic('gap'); } if (k === 2 && b.s > ev.lip + ev.gap + 8) { k++; await pic('air'); } }
  }
}
C.roam(); C.update(1 / 60); if (S.air || C.pace !== 1 || C.fast) bad++;
return `${ev.id} CAR ${how}: ${res ? `${res.medal || 'no medal'}, won ${res.won}, ${ev.drag ? 'gap ' + Math.round(res.lead) + ' m' : (res.score || 0) + ' m'}, ${res.time.toFixed(2)} s` : 'NO RESULT'}, top ${Math.round(top * 3.6)} km/h, height ${high.toFixed(1)}, slowest time ${slow.toFixed(2)}, ${bad ? 'BAD ' + bad : 'all fine'} | ${pops.join(' / ')}`;
