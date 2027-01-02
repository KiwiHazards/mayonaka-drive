// PORT=8470 W=1280 H=720 node tools/page.mjs tools/out/ty page/typhoon.js PART=shots [ONLY=name,name] [LEVEL=0]
// PORT=8470 node tools/page.mjs tools/out/ty page/typhoon.js PART=same
// What a typhoon looks like (js/typhoon-look.js, task 67). The storm's values are set by hand and the picture is drawn once.
// shots: stills of the places below, with what the typhoon adds in draw calls and triangles.
// same: on clear and rainy nights, before a typhoon and after one, every value of the typhoon's is nothing; and it saves those
// pictures. For pixels: run it the same way on a build from before (git archive <commit> into a folder of its own, this file
// copied in) and compare the ty-same-*.png and ty-after-*.png of the two: a run gives the same pixels every time.
let seed = 1;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const U = D.U,
  out = [];
C.career.pickStarter('tsubame');
C.save = () => {};
C.enterMode();
C.E.shop('garage');
D.menu().close();
C.workshop.leave();
C.roam();
D.places.prime();
// the same rain and tyre spray on every run
D.scene.traverse(o => {
  const a = o.geometry?.getAttribute?.('seed');
  if (a && (o.layers.mask & 8 || a.count === 90)) {
    let r = 99;
    for (let i = 0; i < a.array.length; i++) a.array[i] = (r = (r * 16807) % 2147483647) / 2147483647;
    a.needsUpdate = true;
  }
});
const wait = () => {
  for (let i = 0; i < 40000 && D.places.busy; i++) D.places.tend(1 / 60);
};
function still(P, night) {
  const o = { d: P.d, road: P.road, s: P.s, lat: P.lat ?? -2.1, cam: P.cam || 'chase', kmh: P.kmh ?? 120, t: 20, night, free: P.free, fov: P.fov };
  if (night !== 'clear') o.rain = P.storm?.eye ? 0 : 1;
  C.put(P.d, P.s, o.lat, 0, P.road);
  wait();
  return D.shot(o);
}

// the places: d, road, s; cam; what of the storm
const WALL = { k: 1, bare: 0.85, eye: 0, gust: 0.75, hit: 0.7, warn: 0, side: -0.85, along: 0.35 },
  EYE = { k: 0, bare: 0, eye: 1, gust: 0.1, hit: 0, warn: 0, side: -0.8, along: 0.3 },
  PLACES = {
    roppongi: { d: 0, s: 900 },
    seat: { d: 0, s: 900, cam: 'cockpit' },
    front: { d: 0, s: 1100, storm: { warn: 1, hit: 0.1 }, front: 0.75 },
    bay: { d: 2, s: 900 },
    bayfront: { d: 2, s: 1200, storm: { warn: 1 }, front: 0.9 },
    bolt: { d: 2, s: 1000, bolt: 1 },
    wangan: { d: 7, road: 'wangan', s: 3600 },
    wanganseat: { d: 7, road: 'wangan', s: 9300, cam: 'cockpit', bolt: 1 },
    shonan: { d: 11, road: 'shonan', s: 2400, zap: 1 },
    shonanseat: { d: 11, road: 'shonan', s: 900, cam: 'cockpit' },
    town: { d: 3, road: 'showa', s: 200 },
    sky: { d: 2, s: 900, free: [-6, 2.2, -8, 8, 24, 60], fov: 75, bolt: 1 },
    torn: { d: 2, s: 900, free: [-6, 2.2, -8, -30, 20, 50], fov: 75 },
    eye: { d: 2, s: 900, storm: EYE },
    eyetown: { d: 0, s: 900, storm: EYE },
    eyeseat: { d: 7, road: 'wangan', s: 3600, cam: 'cockpit', storm: EYE },
    eyesky: { d: 2, s: 900, moon: 1, free: [-4, 5, -8, -18, 22, 20], fov: 80, storm: EYE },
    wave: { d: 11, road: 'shonan', s: 2400, wave: 0.6 },
    wavesea: { d: 7, road: 'wangan', s: 9300, wave: 0.65 },
    things: { d: 0, s: 900, close: 1, free: [-2.5, 2.4, -3, -5, 0.4, 8], fov: 55 },
    tunnel: { d: 0, s: 90 },
  };

function blow(P, sec) {
  const look = D.typhoon();
  for (let t = 0; t < sec; t += 1 / 20) {
    S.t += 1 / 20;
    look.frame(1 / 20, D.rig.cam, +'LEVEL' || 0);
  }
}
function storm(P) {
  const st = C.storm,
    v = { ...WALL, ...P.storm },
    a = D.camp().E.district().path.at(P.s).a;
  Object.assign(st, v, { open: v.bare });
  st.wx = v.side * Math.cos(a) + v.along * Math.sin(a);
  st.wz = v.side * Math.sin(a) - v.along * Math.cos(a);
}

if ('PART' === 'shots') {
  const only = 'ONLY'.startsWith('ON') ? Object.keys(PLACES) : 'ONLY'.split(',');
  for (const name of only) {
    const P = PLACES[name];
    still(P, 'typhoon');
    const warn = P.storm?.warn;
    storm(P);
    C.storm.warn = 0;
    U.uBolt.value.w = 0;
    blow(P, 2.5);
    if (warn) {
      C.storm.warn = warn;
      blow(P, P.front);
    }
    // a wave needs a moment to go over the wall
    if (P.bolt) {
      for (let i = 0; i < 40 && !U.uFork.value.z; i++) {
        U.uBolt.value.w = 0;
        blow(P, 0.05);
        U.uBolt.value.w = 0.9;
        blow(P, 0.05);
      }
    }
    // the waves at their height, the rolling things close by
    if (P.wave) D.typhoon().waves.at.forEach((w, i) => ((w.w = P.wave + 0.22 * (i % 3)), out.push(`wave ${i}: ${Math.hypot(w.x - D.rig.cam.position.x, w.z - D.rig.cam.position.z).toFixed(0)} m off, y ${w.y.toFixed(1)}, strength ${D.typhoon().waves.in[i].y.toFixed(2)}`)));
    if (P.close) {
      const st = C.storm;
      D.typhoon().things.forEach((t, i) => Object.assign(t, { on: 1, shape: i % 3, s: P.s + 2 + i * 1.7, lat: i % 3 === 0 ? -1.5 + i : -7 - (i % 2) * 1.5, y: i % 3 === 0 ? 0.5 : 0, vy: 0 }));
      st.gust = 0.2;
      blow(P, 0.05);
    }
    if (P.zap) {
      const look = D.typhoon();
      look.zap.a = Math.atan2(D.rig.cam.getWorldDirection(new D.THREE.Vector3()).z, D.rig.cam.getWorldDirection(new D.THREE.Vector3()).x) - 0.3;
      look.zap.t = 0.08;
    }
    D.pipe.level = +'LEVEL' || 0;
    const draw = () => {
      if (P.free) {
        still(P, 'typhoon');
        storm(P);
        C.storm.warn = 0;
        if (P.bolt) U.uBolt.value.w = 0.9;
        const c = D.rig.cam,
          [px, py, pz, lx, ly, lz] = P.free,
          path = C.E.district().path;
        c.position.copy(path.pos(P.s + pz, px, py));
        c.up.set(0, 1, 0);
        c.lookAt(path.pos(P.s + lz, lx, ly));
        // or towards the moon, a little under it
        if (P.moon) c.lookAt(new D.THREE.Vector3(U.uMoon.value.x, 0, U.uMoon.value.z).normalize().setY(0.45).multiplyScalar(50).add(c.position));
        c.fov = P.fov;
        c.updateProjectionMatrix();
        D.typhoon().frame(0.016, c, +'LEVEL' || 0);
        D.pipe.render(D.scene, c, { roads: C.E.district().rms || [C.E.district().rm], full: true, campaign: true, probeAt: path.pos(P.s, -2.1, 1.3), own: D.hero().group });
      } else D.frame(0.016, true);
    };
    draw();
    const calls = D.pipe.calls,
      tris = D.pipe.tris;
    await save(name, document.getElementById('view').toDataURL('image/png'));
    const made = D.typhoon().made,
      ours = [made.spume, made.fly, made.roll],
      n = ours.map(m => (m.visible ? m.geometry.instanceCount : 0));
    ours.forEach(m => D.scene.remove(m));
    draw();
    out.push(`${name}: +${calls - D.pipe.calls} draw calls, +${tris - D.pipe.tris} triangles; puffs ${n[0]}, leaves and paper ${n[1]}, things ${n[2]}`);
    D.scene.add(...ours);
  }
}

if ('PART' === 'same') {
  const places = [PLACES.roppongi, PLACES.bay, PLACES.shonan, PLACES.town];
  let rain;
  D.scene.traverse(o => o.material?.uniforms?.uVel && o.material.uniforms.uShift && (rain = o.material.uniforms));
  /** Every value of the typhoon's is nothing (on a build without it there are none) */
  const nothing = when => {
    const held = [];
    for (const [name, v] of [
      ['uGale', U.uGale?.value],
      ['uFork.z', U.uFork && { x: U.uFork.value.z }],
      ['uZap.z', U.uZap && { x: U.uZap.value.z }],
      ['uFlick', U.uFlick?.value],
      ['rain uWind', rain.uWind?.value],
      ['rain uDrift', rain.uDrift?.value],
    ])
      if (v && ['x', 'y', 'z', 'w'].some(k => v[k])) held.push(name);
    const made = D.typhoon?.()?.made;
    if (made && [made.spume, made.fly, made.roll].some(m => m.visible)) held.push('particles');
    out.push(held.length ? `FAIL ${when}: ${held.join(', ')}` : `ok ${when}: nothing of the typhoon is set`);
  };
  const pass = async tag => {
    for (const [i, P] of places.entries())
      for (const night of ['clear', 'rain']) {
        U.uBolt.value.w = 0;
        still(P, night);
        await save(`${tag}-${i}-${night}`, document.getElementById('view').toDataURL('image/png'));
        nothing(`${tag} ${i} ${night}`);
      }
  };
  await pass('same');
  for (const P of places) {
    still(P, 'typhoon');
    storm(P);
    C.storm.warn = 1;
    U.uBolt.value.w = 0.9;
    if (D.typhoon?.()) blow(P, 1);
    D.frame(0.016, true);
  }
  await pass('after');
  const bad = out.filter(x => x.startsWith('FAIL'));
  out.length = 0;
  out.push(...bad, bad.length ? 'FAIL' : 'ok: nothing of the typhoon is set on clear and rainy nights, before one or after');
}
return out.join('\n');
