// PORT=8123 node tools/page.mjs OUT page/view.js CARS_=all|momo+tsubame SHOTS_=0|1 : the view from the seat and the zoom.
// The windscreen reaches the lifted roof lining in every car, from seat and outside; a zoom stays (each camera its own) in the campaign
// and goes back by itself in casual mode, as it always did; the wheel goes the same way in every camera. Says FAIL and how many.
const { BUY_IDS } = await import('./js/carlist.js'),
  ids = 'CARS_' === 'all' ? BUY_IDS : 'CARS_'.split('+'),
  out = [],
  cv = document.getElementById('view'),
  roll = y => cv.dispatchEvent(new WheelEvent('wheel', { deltaY: y, cancelable: true })),
  cam = id => {
    for (let i = 0; i < 10 && D.rig.id !== id; i++) D.rig.set(i);
  },
  run = sec => {
    for (let t = 0; t < sec; t += 0.05) (D.pose(0.05), look(0.05));
  },
  look = dt => D.rig.update({ path: C.path, road: S.road, s: S.s, lat: S.lat, v: S.v, dt, t: S.t, hero: D.hero(), wide: 40, fast: S.camp }),
  near = (a, b) => Math.abs(a - b) < 0.01;
let bad = 0;
const ok = (v, what) => (v || bad++, out.push(`${v ? 'ok  ' : 'FAIL'} ${what}`));
// casual mode first
D.shot({ d: 0, s: 690, cam: 'chase', car: 'royale' });
D.rig.drag.zoom = 1;
D.rig.drag.t = 0;
roll(300);
const far = D.rig.drag.zoom;
D.rig.drag.t = 0.01;
for (let i = 0; i < 12; i++) D.frame(0.2, true);
ok(far > 1.3 && near(D.rig.drag.zoom, 1), `casual mode: ${far.toFixed(2)} goes back to ${D.rig.drag.zoom.toFixed(2)}`);
const geo = () => {
  let screen = null,
    n = 0;
  D.hero().group.traverse(o => o.visible && o.material?.uniforms?.uPiv && ((screen ||= o), n++));
  const p = screen.geometry.attributes.position;
  let top = -9;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.05) top = Math.max(top, p.getY(i));
  return { top, n };
};
cam('cockpit');
D.pose(1 / 60);
const plain = geo().top;
C.career.pickStarter('tsubame');
for (const c of BUY_IDS) C.career.state.cars[c] || C.career.addCar(c);
C.enterMode();
D.menu().close();
S.run = true;
for (const id of ids) {
  C.career.state.current = id;
  C.fit();
  C.put(0, 690, -2.1, 25);
  C.clearTraffic(1);
  cam('chase');
  D.pose(1 / 60);
  const a = geo();
  cam('cockpit');
  D.pose(1 / 60);
  const b = geo();
  const open = D.hero().specs?.open || C.career.state.current === 'kamome';
  ok(a.n === 1 && b.n === 1 && (open ? near(a.top, b.top) : b.top > a.top + 0.03), `${id}: glass up to ${a.top.toFixed(3)} outside, ${b.top.toFixed(3)} from the seat`);
  if (SHOTS_) {
    D.rig.snap = true;
    D.rig.drag.y = -0.1;
    await snap(id);
  }
  if (id === ids[0]) ok(id !== 'royale' || near(plain, a.top), 'casual mode keeps its first windscreen');
}
for (const [id, a, b] of [['chase', 300, 1.43], ['cockpit', 200, 1.27], ['far', -300, 0.7]]) {
  cam(id);
  roll(a);
  run(8);
  ok(near(D.rig.drag.zoom, b), `${id}: still ${D.rig.drag.zoom.toFixed(2)} after 8 s`);
}
cam('chase');
ok(near(D.rig.drag.zoom, 1.43), `back to chase: ${D.rig.drag.zoom.toFixed(2)}`);
Object.assign(D.rig.drag, { zoom: 1, t: 0 }); // as a menu leaves it
run(4);
ok(near(D.rig.drag.zoom, 1.43), `after a menu: ${D.rig.drag.zoom.toFixed(2)}`);
roll(-300);
run(1);
ok(D.rig.kept.chase === 1, 'the same way back is the standard again');
cam('cockpit');
run(1);
const wide = D.rig.cam.fov;
roll(-400);
run(1);
ok(D.rig.cam.fov < wide - 5, `cockpit: out ${wide.toFixed(0)}, in ${D.rig.cam.fov.toFixed(0)} degrees`);
ok(JSON.parse(localStorage.mayonaka).zoom.far < 0.8, 'kept for the next visit');
return out.join('\n') + `\n${bad} wrong`;
