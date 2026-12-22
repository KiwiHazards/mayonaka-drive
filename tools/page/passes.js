// node tools/page.mjs OUT page/passes.js : downtown's draw calls and triangles by pass at the four heaviest kinds of view
const r = D.pipe.r,
  draw = r.render,
  log = [];
r.render = (scene, cam) => {
  const i = r.info.render,
    c = i.calls,
    t = i.triangles;
  draw.call(r, scene, cam);
  log.push([i.calls - c, ((i.triangles - t) / 1e3) | 0]);
};
D.shot({ d: 0, s: 478 });
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
C.enterMode();
D.enter(3, 'chuo');
const { ROAD } = await import('/js/net.js'),
  out = [];
for (const [road, s, dir] of [
  ['hibiya', ROAD.hibiya.cross[0].s - 25, 1],
  ['chuo', 200, 1],
  ['harumi', 300, -1],
  ['yasukuni', ROAD.yasukuni.cross[1].s - 25, 1],
]) {
  D.shot({ d: 3, road, s, lat: -3.75 * dir });
  S.yaw = dir > 0 ? 0 : Math.PI;
  D.rig.snap = true;
  D.frame(0.016, false);
  log.length = 0;
  D.frame(0.016, false);
  const by = {};
  for (const o of D.world[3].group.children) o.traverse(m => m.isMesh && m.visible && (by[m.material.type + (m.renderOrder || '')] = (by[m.material.type + (m.renderOrder || '')] || 0) + 1));
  out.push(`${road} ${log.filter(q => q[0] > 1).map(q => q.join('c/') + 'k').join('  ')}  visible ${JSON.stringify(by)} traffic ${D.traffic().filter(t => t.on).length}`);
}
return out.join('\n');
