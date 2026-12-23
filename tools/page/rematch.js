// WHO=hideo LEVEL=0 CAR=raiden PACE=0.95 SKILL=0: a rematch driven by the automatic drivers over the real finish line, downtown (hideo, gen)
// or on the pass (haruka). Nothing is forced: the result comes from who crosses the line first, and the money must follow it. SKILL: try another rival (skills on the way pay a little too).
const { profile } = await import('./js/drive.js'),
  P = await import('./js/passroad.js'),
  M = await import('./js/messages.js'),
  { passDriver } = await import('./tools/passdriver.js');
eval(await (await fetch('tools/citypilot.js')).text());
let seed = 7;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
D.enter(3);
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
const out = [];
for (const id of 'WHO'.split(',')) {
  const st = C.career.state;
  if (!C.career.owns('CAR')) C.career.addCar('CAR');
  C.career.select('CAR');
  st.mail = { n: 1, s: 0, km: 0, r: { [id]: [LEVEL, 0] }, box: [{ n: 1, r: id, k: 'ask', o: 1 }], due: [] };
  C.roam();
  const start = C.start.bind(C);
  C.start = ev => start(SKILL ? { ...ev, skill: SKILL } : ev);
  const cash = st.cash,
    done = JSON.stringify(st.done);
  if (!C.mail.start(id)) out.push(`FAIL ${id} does not start`);
  C.start = start;
  const pass = C.ev.road === 'pass',
    auto = pass ? passDriver(D, C, S, P, { nitro: false, keys: false, skill: PACE * 0.9, slide: 0 }) : null;
  auto?.go(C.ev.dir || 1);
  res = null;
  let t = 0,
    was = 0,
    lead = 0;
  while (!res && t < 420) {
    t += 0.25;
    step(0.25, {}, () => {
      if (C.mode !== 'run') return;
      if (!pass) window.citypilot(C, { profile, k: PACE });
      const g = C.gone - C.rivals[0].gone;
      if (g * was < 0) lead++;
      was = g;
    });
  }
  const pay = st.cash - cash,
    want = res?.won ? M.prize(id, LEVEL).cash : 0,
    right = res && pay >= want && pay - want < 60000 && res.won === was > 0 && M.won(st, id) === LEVEL + (res.won ? 1 : 0) && done === JSON.stringify(st.done);
  out.push(
    `${right ? 'ok  ' : 'FAIL'} ${id} ${LEVEL + 1} of 3: ${res ? (res.won ? 'won' : 'lost') : 'NOT FINISHED'} in ${C.time.toFixed(1)} s, gap ${was.toFixed(0)} m, lead changed ${lead} times, paid ${pay} of ${want}, driven ${C.gone.toFixed(0)} of ${C.dist?.toFixed(0)}`,
  );
}
return out.join('\n');
