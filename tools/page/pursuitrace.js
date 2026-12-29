// PORT=8166 node tools/page.mjs tools/out/pr page/pursuitrace.js PART=rate ONLY=all PACES=[0.9] RUNS=4 SEED=1 TIGHT=0 POLICE=1
// Hot pursuit races in the game (js/hotrace.js), with the automatic driver of tools/racer.js (0.9 is average, 1 good, 0.8 poor).
// rate: each event RUNS times at each pace: place, caught or not, time, racers stopped, blocks passed without a touch, takes
//   the wide gap (and its spikes) unless TIGHT=1. No car may be inside another for longer than a step.
// rules: every way one can end, a rival caught, a rival through a gap and one who is not, you through each gap, tools,
//   medals and pay, the save, a rewind. shots: stills.
const { profile } = await import('./js/drive.js'),
  { EVENTS } = await import('./js/career.js'),
  H = await import('./js/hotrace.js');
window.D_ = D;
eval(RACER);
let seed = 1;
const real = Math.random;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
D.shot({ d: 0, s: 478 });
const c = C.career,
  b = C.body,
  out = [],
  dt = 1 / 60,
  pops = [],
  notes = [];
let bad = 0;
const ok = (x, what) => {
  if (!x) bad++;
  out.push(`${x ? 'ok  ' : 'FAIL'} ${what}`);
};
c.state.cash = 1e9;
c.state.fans = 1e6;
c.pickStarter('tsubame');
for (const id of ['royale', 'kagero', 'suisei', 'raiden']) c.addCar(id);
C.enterMode();
S.run = true;
C.E.pop = t => pops.push(t);
C.E.busy = () => false;
C.save = () => {};
let res = null;
C.E.showResults = (e, r) => (res = r);
C.police.on = false;
c.state.nights = { off: true };
C.takedown.set(false); // no slow shots: they take the clock
C.battle.update = (f => d => C.battle.on && f(d))(C.battle.update.bind(C.battle)); // no rivals strolling in
for (const e of EVENTS) if (e.boss) c.state.done[e.id] = { medal: 'gold', best: 0 };
const CAR = { 1: 'tsubame', 2: 'royale', 3: 'kagero', 4: 'suisei', 5: 'raiden' },
  HOT = EVENTS.filter(e => e.type === 'pursuit'),
  prof = sp => profile(sp, g => C.curveG(g), C.loop, { skill: 0.95, wet: C.wet || 0 }),
  begin = id => {
    C.roam();
    delete C.read;
    const ev = EVENTS.find(e => e.id === id);
    c.state.current = CAR[ev.chapter];
    res = null;
    pops.length = 0;
    C.start(id);
    C._rc = null;
    if (!POLICE && C.hot) C.hot.joinAt = 1e9; // the same field without them, to compare
    return ev;
  },
  /** One step with the automatic driver. tight: makes for the narrow gap of a block with spikes */
  drive = (pace, tight) => {
    S.t += dt;
    const h = C.hot,
      B = h?.blocksAt[h.k.bi],
      L = B && h.k.bs && H.layout(B.side, B.half, C.ev.hot.spikes),
      near = B && h.k.bs && B.at - C.gone < 200 && B.at - C.gone > -5;
    racer(C, S, { prof, k: pace, wait: pace < 0.85 ? 0.45 : pace > 0.95 ? 0.1 : 0.22, still: true, lane: tight && near && L.strip ? () => L.gap : null });
    if (tight && near && L.strip) {
      // the driver's own steering, slower for a gap of three metres
      const i = C.read();
      if (b.speed > 30) ((i.gas = 0), (i.brake = b.speed > 34 ? 1 : 0));
      C.read = () => i;
    }
    C.update(dt);
  },
  /** How deep two boxes along the road lie in each other, 0 when they do not */
  deep = (s1, l1, len1, w1, s2, l2, len2, w2) => Math.max(0, Math.min((len1 + len2) / 2 - Math.abs(s1 - s2), (w1 + w2) / 2 - Math.abs(l1 - l2))),
  /** The worst overlap among rivals, police and traffic this step */
  inside = () => {
    let worst = 0;
    const list = C.rivals.filter(r => Math.abs(r.lat) < 20 && r.o.group.visible).map(r => [C.local(r.g), r.lat, r.len, r.wid]);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) worst = Math.max(worst, deep(...list[i], ...list[j]));
      for (const t of C.E.traffic) if (t.on) worst = Math.max(worst, deep(...list[i], t.s, t.lat, t.body ?? t.len, t.wid || 1.8));
    }
    return worst;
  },
  /** Who lies in whom, for the notes */
  who = () => {
    const list = [
      ...C.rivals.filter(r => Math.abs(r.lat) < 20 && r.o.group.visible).map(r => [C.local(r.g), r.lat, r.len, r.wid, r.cop ? 'unit' + r.cop + '/' + r.duty : r.r.id + (r.bust ? ' (stopped)' : ''), r.v]),
      ...C.E.traffic.filter(t => t.on).map(t => [t.s, t.lat, t.body ?? t.len, t.wid || 1.8, 'traffic', t.v]),
    ];
    let best = '',
      top = 0;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const d = list[i][4] === 'traffic' && list[j][4] === 'traffic' ? 0 : deep(...list[i].slice(0, 4), ...list[j].slice(0, 4));
        if (d > top) ((top = d), (best = `${list[i][4]} (${list[i][5].toFixed(0)} m/s, s ${list[i][0].toFixed(1)}, lat ${list[i][1].toFixed(1)}) in ${list[j][4]} (${list[j][5].toFixed(0)} m/s, s ${list[j][0].toFixed(1)}, lat ${list[j][1].toFixed(1)}) me at ${b.s.toFixed(0)} in ${S.di} by ${d.toFixed(2)} m`));
      }
    return best;
  },
  /** A whole race. Returns what happened */
  race = (id, pace, tight, watch) => {
    const ev = begin(id);
    let steps = 0,
      stuck = 0,
      in1 = 0,
      inLong = 0,
      worst = 0;
    const lim = (ev.laps ? ev.laps * C.loop : ev.dist) / 12 + 120; // seconds: a crawl would still get there
    while (!res && steps < lim * 60) {
      drive(pace, tight);
      steps++;
      if (C.mode === 'run') {
        const d = inside();
        worst = Math.max(worst, d);
        if (d > 0.5) {
          in1++;
          if (in1 === 31) notes.push(`${id} ${C.time.toFixed(0)}s: ${who()}`);
        }
        else in1 = 0;
        if (in1 > 30) inLong++;
        if (b.speed < 1 && C.time > 5) stuck++;
      }
      watch?.(steps);
    }
    const h = C.hot,
      k = h?.k || {};
    return {
      id,
      pace,
      place: res?.place,
      caught: res?.why === 'Pulled over',
      medal: res?.medal || '',
      time: Math.round(C.time),
      busts: h ? h.racers.filter(q => q.bust).length : 0,
      of: h?.racers.length,
      blocks: k.blocks,
      nBlocks: h?.blocksAt.length,
      out: k.out,
      heat: k.heat,
      stuck: Math.round(stuck / 60),
      worst: +worst.toFixed(2),
      inLong,
      flat: pops.filter(p => /Soft tyres/.test(p)).length,
      bounty: res?.bounty?.b || 0,
      end: res ? '' : 'NOT ENDED',
    };
  };

if ('PART' === 'rate') {
  const ids = 'ONLY' === 'all' ? HOT.map(e => e.id) : 'ONLY'.split(',');
  for (const id of ids)
    for (const pace of PACES) {
      const rows = [];
      for (let n = 0; n < RUNS; n++) {
        seed = SEED * 7919 + n * 131 + 17;
        // the gap is on another side each time the event has been driven
        c.state.notes = { [id]: { n: n + SEED } };
        rows.push(race(id, pace, TIGHT));
      }
      const pod = rows.filter(r => r.place <= 3 && !r.caught).length,
        won = rows.filter(r => r.place === 1 && !r.caught).length,
        caught = rows.filter(r => r.caught).length;
      out.push(
        `${id} pace ${pace}: podium ${pod}/${rows.length}, first ${won}, caught ${caught} | ` +
          rows
            .map(
              r =>
                `${r.caught ? 'caught' : r.place + '.'} ${r.time}s stopped ${r.busts}/${r.of} blocks ${r.blocks}/${r.nBlocks} out ${r.out} heat ${r.heat}` +
                `${r.flat ? ' spikes ' + r.flat : ''}${r.stuck > 3 ? ' still ' + r.stuck + 's' : ''}${r.inLong ? ' INSIDE ' + r.worst : ''}${r.end}`,
            )
            .join(' ; '),
      );
      ok(!rows.some(r => r.end), `${id} ${pace}: every race ended`);
      ok(!rows.some(r => r.inLong), `${id} ${pace}: no car in another for half a second (deepest ${Math.max(...rows.map(r => r.worst))} m)`);
    }
}
if ('PART' === 'trace') {
  // one race written down: every two seconds where everybody is, and every message as it comes
  seed = SEED * 7919 + 17;
  c.state.notes = { ['ONLY']: { n: SEED } };
  let said = 0;
  const r = race('ONLY', PACES[0], TIGHT, n => {
    const h = C.hot;
    for (; said < pops.length; said++) out.push(`  ${C.time.toFixed(1)} "${pops[said]}"`);
    if (n % 120) return;
    out.push(
      `${C.time.toFixed(0)}s gone ${C.gone.toFixed(0)} ${(b.speed * 3.6).toFixed(0)} km/h lat ${b.lat.toFixed(1)} place ${C.place} | ` +
        C.rivals
          .filter(q => !q.cop)
          .map(q => `${q.r.id.slice(0, 3)} ${(q.gone - C.gone).toFixed(0)}${q.bust ? 'X' : ''}${q.nab > 0.5 ? ' n' + q.nab.toFixed(0) : ''}${q.stun > 0 ? ' stun' : ''}`)
          .join(', ') +
        ' | ' +
        (h ? h.units.map(u => (u.duty ? `${'-CPBOHW'[u.duty]}${u.mark} ${(u.gone - C.gone).toFixed(0)} ${(u.v * 3.6).toFixed(0)}` : '-')).join(', ') + ` | heat ${h.k.heat} block ${h.k.bi}:${h.k.bs} slow ${h.k.slow.toFixed(1)}` : '') +
        ` | to ${C._rc?.to.toFixed(1)} gas ${C.inp.gas} traffic ${C.E.traffic
          .filter(t => t.on && t.s > b.s - 10 && t.s < b.s + 150)
          .map(t => `${(t.s - b.s).toFixed(0)}/${t.lat.toFixed(1)}/${t.v.toFixed(0)}`)
          .join(' ')}`,
    );
  });
  out.push(JSON.stringify(r));
}
out.push(...notes);
out.push(bad ? `${bad} FAILED` : 'all ok');
Math.random = real;
return out.join('\n');
