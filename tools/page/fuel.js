// Petrol stations in the game. PART=shots ONLY=all SHOTS=road+in   (stills of every station, dry and in rain; ONLY=tower+pier, RAINY=0|1|2)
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
for (const id in C.fuel.kept) C.fuel.kept[id].group.children.forEach(o => out.push(id + ' ' + (o.name || '') + ' tris ' + o.geometry.index.count / 3));
return out.join('\n');
