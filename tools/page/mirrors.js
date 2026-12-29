// PORT=8123 node tools/page.mjs OUT page/mirrors.js [CARS='["momo"]'] [VIEW='"seat"'] : door mirrors and the gauges on the dashboard.
// VIEW seat: from the driver's seat, one picture per car, each with another cluster. outside: every car's mirror from behind and in front.
// others: rivals, traffic, a car found in a barn. rules (no pictures): the dashboard shows what is fitted, for every cluster, light and
// extra, through a change of car; casual mode has its own mirrors and display again. All four if VIEW is left out.
const cars = typeof CARS === 'undefined' ? ['momo', 'tsubame', 'royale', 'kagero', 'suisei', 'raiden', 'gekko', 'hakobi', 'shirakaba', 'shinkiro'] : CARS,
  view = typeof VIEW === 'undefined' ? null : VIEW,
  styles = ['taxi', 'pods', 'vfd', 'moon', 'bay', 'pit', 'vu'],
  pick = { momo: 'taxi', tsubame: 'pods', royale: 'vu', kagero: 'vfd', suisei: 'moon', raiden: 'pit', gekko: 'bay', hakobi: 'taxi', shirakaba: 'moon', shinkiro: 'vfd' },
  snapTo = n => save(n, document.getElementById('view').toDataURL()),
  out = [];
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  if (!c || !/ on the /.test(m)) out.push((c ? 'ok    ' : 'FAIL  ') + m);
};
C.career.pickStarter('tsubame');
for (const c of cars) C.career.addCar(c);
D.shot({ d: 0, s: 690, traffic: [] });
C.enterMode();
D.menu().close();
S.run = true;
const still = { s: 690, kmh: 90, rpm: 5200 };
function sit(car, gauge) {
  C.career.state.current = car;
  C.career.state.gauges = [...styles, 'boost', 'shift', 'green', 'amber', 'ice', 'red', 'white'];
  C.career.state.cars[car].gauge = gauge;
  C.fit();
  C.put(0, 690, -2.1, 25);
  C.clearTraffic(1);
  C.body.rpm = 5200;
  C.body.boost = 0.6;
  for (let k = 0; k < 12; k++) D.gauges().tick(0.05, C.body, 'roam', true);
}
const canvasOf = h => {
  let t = null;
  h.group.traverse(o => o.visible && o.material?.uniforms?.uTex?.value?.image === D.gauges().one.canvas && (t ||= o));
  return t;
};
if (!view || view === 'seat')
  for (const c of cars) {
    sit(c, { cluster: pick[c], boost: true, shift: true });
    D.shot({
      ...still,
      cam: 'cockpit',
      traffic: [
        [-14, -5.4, 1],
        [-22, 2.1, -1],
        [-30, -2.1, 1],
      ],
    });
    await snapTo(c + '-seat');
  }
if (!view || view === 'outside')
  for (const c of cars) {
    sit(c, { cluster: pick[c] });
    D.shot({ ...still, traffic: [], free: [-0.75, 1.2, -0.25, -1.18, 0.94, 0.62], fov: 30 });
    await snapTo(c + '-rear');
    D.shot({ ...still, traffic: [], free: [-0.55, 1.2, 1.75, -1.2, 0.94, 0.6], fov: 30 });
    await snapTo(c + '-front');
  }
if (!view || view === 'others') {
  const { buildCar } = await import('./js/fleet.js'),
    { FINDS } = await import('./js/finds.js');
  sit('tsubame', null);
  const h = D.hero(),
    here = h.group;
  for (const [n, id, opt] of [
    ['rival-royale', 'royale', { detail: 'rival' }],
    ['rival-gekko', 'gekko', { detail: 'rival' }],
    ['find', 'find-' + FINDS[0].model, {}],
  ]) {
    const o = buildCar(id, opt);
    o.group.traverse(x => x.layers.set(1));
    o.setLook?.({ stage: 0 });
    here.add(o.group);
    h.parts.body.visible = false;
    D.shot({ ...still, traffic: [], free: [-0.75, 1.2, -0.25, -1.18, 0.94, 0.62], fov: 30 });
    await snapTo(n);
    h.parts.body.visible = true;
    here.remove(o.group);
  }
  for (const k of [0, 2, 4]) {
    D.shot({ ...still, traffic: [[14, -5.4, 1, k]], free: [-3.6, 1.5, 11.8, -4.7, 0.95, 15], fov: 30 });
    await snapTo('traffic-' + k);
  }
}
if (!view || view === 'rules') {
  const look = () => D.shot({ ...still, traffic: [], cam: 'cockpit' });
  for (const c of cars) {
    for (const cluster of styles) {
      sit(c, { cluster, light: 'red', boost: cluster !== 'pods' });
      look();
      const h = D.hero(),
        t = canvasOf(h);
      ok(t && !h.cabin.dash.visible, `${c}: ${cluster} on the dashboard, its own display away`);
      ok(t?.material.uniforms.uTex.value.image.width === D.gauges().one.W, `${c}: ${cluster} on the canvas in its size`);
    }
    const last = D.hero();
    sit(c, null);
    look();
    ok(last.cabin.dash.visible && !canvasOf(last), `${c}: standard again, the display it was built with`);
    ok(last.pane.visible && !(last.plainMirrors?.visible ?? false), `${c}: one pair of mirrors`);
  }
  sit('royale', { cluster: 'vu' });
  look();
  const coupe = D.hero();
  C.leaveMode();
  S.camp = false;
  D.shot({ d: 0, s: 690, traffic: [], cam: 'cockpit' });
  ok(coupe.cabin.dash.visible && !canvasOf(coupe), 'casual: the coupe has its own display');
  ok(coupe.plainMirrors.visible && !coupe.pane.visible, 'casual: the coupe has its first mirrors');
}
return (bad ? bad + ' FAILED\n' : 'all as it should be\n') + out.join('\n');
