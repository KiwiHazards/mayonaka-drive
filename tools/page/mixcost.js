// node tools/page.mjs OUT page/mixcost.js : draw calls and triangles of whole frames with all thirteen cars of the pool close ahead, in the
// places that cost most: once in their own bodies, once in as many of js/haulers.js as the place allows. Also runs on an older build.
const N = await import('./js/net.js'),
  r = D.pipe.r,
  out = [];
r.info.autoReset = false;
D.shot({ d: 1, s: 900 });
D.enter(4);
D.enter(3);
D.shot({ d: 2, s: 500 });
D.places.prime();
C.career.state.cash = 1e9;
C.career.chapter = () => 5;
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.E.pop = () => {};
C.roam();
const T = C.E.traffic.filter(t => t.ty?.kmh),
  X = C.mix && (await import('./js/mix.js')),
  far = N.ROAD.wangan.di,
  b = C.body;
const frame = () => {
  D.frame(0.016, false); // the mirrors and the reflection cube take turns: the dearest of eight frames
  let c = 0,
    t = 0;
  for (let i = 0; i < 8; i++) {
    r.info.reset();
    D.frame(0.016, false);
    c = Math.max(c, r.info.render.calls);
    t = Math.max(t, r.info.render.triangles);
  }
  return [c, t];
};
const places = [
  [0, 690, -2.1],
  [0, 1500, -2.1],
  [1, 900, -2.1],
  [1, 1700, -2.1],
  [2, 900, -2.1],
  [2, 2000, -2.1],
  [3, 640, -2.1, 'chuo'],
  [3, 380, -2.1, 'showa'],
  [3, 420, -2.1, 'yasukuni'],
  [far, 2600, -2.1, 'wangan'],
  [far, 5200, -2.1, 'wangan'],
];
let worst = [0, 0, 0, 0];
for (const [di, s, lat, road] of places) {
  if (di === far) for (let i = 0; i < 4000 && !(D.world[far]?.done ?? D.world[far]?.ready); i++) D.places.tend(0.1);
  C.put(di, s, lat, 0, road);
  const id = C.road,
    got = [];
  for (const worn of X ? [0, 1] : [0]) {
    for (const t of T) C.drop(t);
    if (worn) {
      const names = X.NAMES.filter(n => X.allowed(n, id));
      let k = 0;
      for (const n of names) while (k < T.length && C.mix.dress(T[k], n)) k++;
    }
    T.forEach((t, i) => {
      const ds = 14 + 13 * Math.floor(i / 2),
        lane = i % 2 ? 2.1 : -5.4;
      t.on = t.o.group.visible = true;
      Object.assign(t, { road: id, s: s + ds, lat: lane, lane, dir: i % 2 ? -1 : 1, v: 0, vl: 0, yaw: 0, stun: 0, own: 15 });
      const p = C.path.pos(t.s, t.lat),
        h = C.path.at(t.s).a + (t.dir < 0 ? Math.PI : 0);
      t.o.group.position.set(p.x, p.y, p.z);
      t.o.group.rotation.set(0, -h, 0);
      t.o.update?.({ v: 0, dt: 0.016, t: 5, brake: 0, indicator: 0 });
    });
    D.pose(0.016);
    D.rig.snap = true;
    got.push(...frame());
  }
  worst = worst.map((w, i) => Math.max(w, got[i] || 0));
  out.push(`${id} ${s}: ${got[0]} calls ${(got[1] / 1e6).toFixed(2)} M` + (X ? `, with the new ${got[2]} calls ${(got[3] / 1e6).toFixed(2)} M, wearing ${T.filter(t => t.guise).length}` : ''));
}
return out.join('\n') + `\nworst: ${worst[0]} calls ${(worst[1] / 1e6).toFixed(2)} M` + (X ? `, new ${worst[2]} calls ${(worst[3] / 1e6).toFixed(2)} M` : '');
