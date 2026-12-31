// Petrol stations in the game. PART=shots ONLY=all SHOTS=road+in   (stills of every station, dry and in rain; ONLY=tower+pier, RAINY=0|1|2)
// PART=fill: in, filled up, waved out, empty, the can, with stills.
// Give all the arguments: PART, ONLY, SHOTS, RAINY.
const { STATIONS, kerb } = await import('./js/fuel.js');
await D.startCampaign();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.career.state.nights = { off: true };
C.career.state.rules = { fuel: 'on' };
C.legend.step = () => {};
C.police.step = () => {};
S.run = true;
C.roam();
D.places.prime();
C.E.fade = f => f();
const out = [],
  only = 'ONLY',
  shots = 'SHOTS'.split('+'),
  T = D.THREE;
const list = STATIONS.filter(P => only === 'all' || only.split('+').some(x => P.id.endsWith(x)));
if ('PART' === 'shots')
  for (const P of list) {
    const { ROAD } = await import('./js/net.js'),
      { di } = ROAD[P.road],
      id = P.id.slice(5),
      q = P.side,
      k = kerb(P);
    if (di > 5 && !D.world[di]) D.places.build(di);
    C.put(di, P.s - 30, -2.1, 0, P.road);
    for (let i = 0; i < 60000 && D.places.busy; i++) D.places.tend(1 / 60);
    if (!C.fuel.sets[di]) out.push(`BAD ${P.id} was not built`);
    for (const rain of RAINY === 2 ? [0, 1] : [RAINY]) {
      const views = {
        road: { s: P.s - 34 * q, lat: q * 2.1, free: [q * 0.6, 2, 0, q * (k - 0.5), 2.9, 34 * q], fov: 58 },
        side: { s: P.s, lat: q * (k + 5.4), free: [q * -5.2, 2.5, -15 * q, q * (k + 5.5), 2.6, 1 * q], fov: 62 },
        in: { s: P.s + 4.7 * q, lat: q * (k + 5.6), free: [q * (k + 1.4), 1.5, -8.5 * q, q * (k + 7.5), 2.2, 6 * q], fov: 66 },
        far: { s: P.s, lat: q * (k + 5.4), free: [q * -6.6, 3.4, -36 * q, q * (k + 4), 3.6, 0], fov: 44 },
        front: { s: P.s + 4.7 * q, lat: q * (k + 5.6), free: [q * -7, 2.4, 0, q * (k + 8), 3.2, 0], fov: 78 },
        back: { s: P.s - 4.7 * q, lat: q * (k + 5.6), free: [q * (k + 9.6), 2.1, 10.6 * q, q * (k + 1), 1.7, -4 * q], fov: 70 },
        up: { s: P.s, lat: q * 2, free: [q * -6, 11, -17 * q, q * (k + 6.5), 1, 0], fov: 68 },
      };
      for (const v of shots) {
        const o = views[v];
        C.body.place(o.s, o.lat, 0);
        C.seasons.force(null);
        S.rain = rain;
        S.wantRain = !!rain;
        C.fuel.step(1 / 60);
        for (let i = 0; i < 40; i++) C.fuel.step(1 / 60);
        const r = D.shot({ d: di, road: P.road, traffic: [], rain, kmh: 0, ...o });
        await save(`${id}-${v}${rain ? '-rain' : ''}`, r.url);
      }
    }
    out.push(`${P.id} di ${di} s ${P.s}`);
  }
if ('PART' === 'fill') {
  // driven in, filled up, waved out; empty, limping, the can
  const { ROAD } = await import('./js/net.js');
  for (const P of list) {
    const { di } = ROAD[P.road],
      q = P.side,
      k = kerb(P),
      b = C.body,
      note = [];
    C.put(di, P.s - 30 * q, q * 2.1, 0, P.road);
    for (let i = 0; i < 60000 && D.places.busy; i++) D.places.tend(1 / 60);
    C.clearTraffic?.();
    C.fuel.level = 0.3;
    C.career.state.cash = 100000;
    const look = async (n, free, fov = 60) => {
      const r = D.shot({ d: di, road: P.road, traffic: [], rain: RAINY, kmh: 0, s: b.s, lat: b.lat, free, fov });
      await save(`${P.id.slice(5)}-${n}`, r.url);
    };
    b.place(P.s - 16 * q, q * 5, 9);
    step(0.4);
    await look('wave', [q * (k - 1), 2, 0, q * (k + 9.6), 1.6, 14 * q], 46);
    b.place(P.s - 4.7 * q, q * (k + 5.2), 0);
    step(1.2);
    note.push(`zone at ${C.fuel.station?.id} serving ${!!C.fuel.serving}`);
    let t = 0;
    while (t < 5 && C.fuel.crew?.[0].act !== 'pump') (step(0.2), (t += 0.2));
    step(1);
    await look('pump', [q * (k + 1.7), 1.9, 5.4 * q, q * (k + 6.4), 1.2, -1.4 * q], 62);
    await look('wipe', [q * (k + 9), 1.9, 5.2 * q, q * (k + 4.4), 1.1, 0], 62);
    t = 0;
    while (t < 14 && C.fuel.serving) (step(0.2), (t += 0.2));
    note.push(`full ${C.fuel.level} after ${t.toFixed(1)} s, paid ${100000 - C.career.state.cash}`);
    step(2.6);
    await look('bow', [q * (k + 3.6), 1.7, 3 * q, q * (k + 9.6), 1.3, 1.6 * q], 60);
    C.fuel.level = 0;
    b.place(P.s - 60 * q, q * 5, 0);
    step(0.1);
    note.push('prompt ' + C.fuel.prompt()?.text);
    C.action();
    step(5.5);
    await look('can', [q * 1.4, 1.7, -6.5 * q, q * 6, 1, -1 * q], 58);
    step(9);
    note.push(`with the can ${C.fuel.level}, paid ${100000 - C.career.state.cash}`);
    out.push(P.id + ': ' + note.join('; '));
  }
}
if ('PART' === 'shots') for (const id in C.fuel.kept) C.fuel.kept[id].group.children.forEach(o => out.push(id + ' ' + (o.name || '') + ' tris ' + o.geometry.index.count / 3));
return out.join('\n');
