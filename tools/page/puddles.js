// Puddles in the game: node tools/page.mjs OUT page/puddles.js ONLY=all   (also TOUCH=1 W=390 H=844). Stills by name, each with spray made by
// driving for a moment at a fixed speed. Prints what stands in the way of a good picture: draw calls and how much water is under the wheels.
D.shot({ d: 1, s: 900 });
D.enter(4);
D.enter(3);
D.shot({ d: 2, s: 500 });
D.shot({ d: 0, s: 500 });
D.shot({ d: 1, s: 500 });
D.places.prime();
C.E.shop = () => {};
C.career.pickStarter('tsubame');
C.enterMode();
S.run = true;
C.save = () => {};
C.roam();
C.fit();
D.setLook('sharp');
document.getElementById('menus')?.style.setProperty('display', 'none');
const CAMS = (await import('/js/cams.js')).CAMS;
const { lay } = await import('/js/puddles.js'),
  { ROAD } = await import('/js/net.js'),
  only = 'ONLY'.split('+'),
  out = [];
C.police.step = () => {};
C.legend.step = () => {};
C.towing = false;
/** kind of puddle, road, near s, camera, km/h; free: camera at [right, up, ahead] of the car looking at another such point */
const SHOTS = {
  town: { road: 'harumi', s: 300, kind: 'sheet', cam: 'chase', v: 80 },
  townlow: { road: 'chuo', s: 330, kind: 'rut', v: 55, free: [2.6, 0.55, 4.5, -1, 0.6, -6], fov: 62 },
  street: { road: 'chuo', s: 380, kind: 'kerb', v: 0, still: true, free: [1.2, 1.1, -5, 0.2, 0.2, 7], fov: 60 },
  fast: { road: 'shinjuku', s: 900, kind: 'sheet', cam: 'chase', v: 170 },
  fastside: { road: 'shinjuku', s: 900, kind: 'sheet', v: 160, past: 2, free: [-4.6, 0.7, 6.5, -0.2, 0.7, -1.2], fov: 52 },
  bay: { road: 'bay', s: 1300, kind: 'sheet', cam: 'far', v: 200 },
  pass: { road: 'pass', s: 2300, kind: 'sheet', cam: 'chase', v: 80, past: 3 },
  passlow: { road: 'pass', s: 1000, kind: 'kerb', v: 70, past: 2, free: [2.4, 0.6, 5, -0.6, 0.5, -3], fov: 62 },
  seat: { road: 'shinjuku', s: 1000, kind: 'sheet', cam: 'cockpit', v: 150, lead: true },
  shibuya: { road: 'shibuya', s: 3000, kind: 'sheet', cam: 'chase', v: 80 },
  follow: { road: 'roppongi', s: 900, kind: 'sheet', cam: 'chase', v: 110, lead: true },
  passpool: { road: 'pass', s: 2300, kind: 'sheet', v: 0, still: true, past: -9, free: [0.4, 1.3, 2.8, 0.2, 0.0, 10], fov: 62 },
  shibuyapool: { road: 'shibuya', s: 2985, kind: 'sheet', v: 0, still: true, past: -9, free: [0.4, 1.2, 2.8, 0.2, 0.1, 10], fov: 62 },
  tama: { road: 'tama', s: 6000, kind: 'sheet', v: 0, still: true, past: -9, free: [0.4, 1.3, 2.8, 0.2, 0.0, 10], fov: 62 },
  fastpool: { road: 'shinjuku', s: 1500, kind: 'sheet', v: 0, still: true, past: -9, free: [0.4, 1.2, 2.8, 0.2, 0.1, 10], fov: 62 },
  townpool: { road: 'chuo', s: 390, kind: 'kerb', v: 0, still: true, past: -8, free: [0.6, 1.1, 2.6, -0.4, 0.1, 9], fov: 62 },
  roppool: { road: 'roppongi', s: 900, kind: 'kerb', v: 0, still: true, past: -8, free: [0.6, 1.1, 2.6, -0.4, 0.1, 9], fov: 62 },
  dry: { road: 'shinjuku', s: 900, kind: 'sheet', cam: 'chase', v: 170, dry: true },
};
for (const [name, q] of Object.entries(SHOTS)) {
  if (only[0] !== 'all' && !only.includes(name)) continue;
  const R = ROAD[q.road],
    list = lay(q.road).list.filter(p => p.kind === q.kind && p.lat < 0),
    p = list.reduce((a, b) => (Math.abs(b.s - q.s) < Math.abs(a.s - q.s) ? b : a)),
    v = q.v / 3.6,
    lat = q.kind === 'kerb' ? p.lat + 0.9 : p.lat + 0.55;
  const past = q.past ?? 5, // metres beyond the middle of it when the picture is taken
    n = q.still ? 1 : 66,
    from = p.s + past - (v * 65) / 60;
  C.E.enter(R.di, q.road);
  C.put(R.di, 700, -2, 0, R.id);
  for (let i = 0; i < 30000 && D.places.busy; i++) D.places.tend(1 / 60);
  S.wantRain = !q.dry;
  S.rain = q.dry ? 0 : 1;
  C.seasons.force?.(null);
  C.put(R.di, q.still ? p.s + past : from, lat, v, R.id);
  C.puddles.set(q.dry ? 0 : 1);
  C.traffic = () => {};
  for (const t of C.E.traffic) ((t.on = false), (t.o.group.visible = false));
  if (q.lead) {
    const t = C.E.traffic[0];
    Object.assign(t, { on: true, s: from + 12, lat: lat - 0.2, dir: 1, v, own: v, brake: 0 });
    t.o.group.visible = true;
  }
  D.rig.i = Math.max(0, ['chase', 'far', 'hood', 'bumper', 'cockpit'].includes(q.cam) ? CAMS.findIndex(c => c.id === q.cam) : 0);
  for (let i = 0; i < n; i++) {
    const dt = 1 / 60;
    S.t += dt;
    C.body.place((q.still ? p.s + past : from) + v * dt * i, lat, v, 0);
    Object.assign(S, { s: C.body.s, lat, v, yaw: 0, beta: 0 });
    C.splash.begin(dt, C, 1);
    D.pose(dt);
    if (q.lead) ((C.E.traffic[0].s += v * dt), C.E.poseTraffic(C.E.traffic[0], dt));
    const h = C.E.hero();
    C.splash.frame(dt, D.rig, h);
  }
  const update = D.rig.update;
  if (q.free)
    D.rig.update = function (st) {
      update.call(this, st);
      const h = C.E.hero().group,
        [x, y, z, a, b, c] = q.free,
        at = (u, w, k) => h.localToWorld(new D.THREE.Vector3(u, w, -k)); // right, up, ahead
      this.cam.position.copy(at(x, y, z));
      this.cam.up.set(0, 1, 0);
      this.cam.lookAt(at(a, b, c));
      this.cam.fov = q.fov;
      this.cam.updateProjectionMatrix();
      this.cam.updateMatrixWorld();
      return this.cam;
    };
  D.rig.snap = true;
  D.frame(0.0001, true);
  D.frame(0, true); // the reflections take turns
  D.frame(0, true);
  D.rig.snap = true;
  await snap(name);
  D.rig.update = update;
  out.push(`${name}: ${q.road} s ${S.s.toFixed(0)}, puddle ${p.s.toFixed(0)}, rain ${S.rain.toFixed(2)}, water under the wheels ${[...C.puddles.wheels(C.body)].map(x => (x * 1000).toFixed(0))} mm, splat ${C.splash.splat.toFixed(2)}`);
}
return out.join('\n');
