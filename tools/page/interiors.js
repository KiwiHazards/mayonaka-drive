// PORT=8123 node tools/page.mjs OUT page/interiors.js [CARS='["momo"]'] [VIEW='"seat"'] [OLD='null'] : the ten cabins.
// VIEW seat: from the driver's seat with the standard display; down: the same seat looking down at the console;
// side: from outside through the driver's and the passenger's windows; find: a car out of a barn.
// check (no pictures): every gauge cluster, the standard display, the boost gauge and the shift light can be seen past the
// hood and the wheel; the hands stay on the rim as it turns; triangles, draw calls, how much of the windscreen the cabin
// covers, and what casual mode draws. It prints those figures as one line of JSON; give the line another build printed
// (the same script, VIEW='"check"') as OLD to compare. All if VIEW is left out.
const cars = typeof CARS === 'undefined' ? ['momo', 'tsubame', 'royale', 'kagero', 'suisei', 'raiden', 'gekko', 'hakobi', 'shirakaba', 'shinkiro'] : CARS,
  view = typeof VIEW === 'undefined' ? null : VIEW,
  old = typeof OLD === 'undefined' ? null : OLD,
  styles = ['taxi', 'pods', 'vfd', 'moon', 'bay', 'pit', 'vu'],
  pick = { momo: 'taxi', tsubame: 'pods', royale: 'vu', kagero: 'vfd', suisei: 'moon', raiden: 'pit', gekko: 'bay', hakobi: 'taxi', shirakaba: 'moon', shinkiro: 'vfd' },
  T = D.THREE,
  snapTo = n => save(n, document.getElementById('view').toDataURL()),
  out = [],
  figures = {};
let bad = 0;
const ok = (c, m) => {
  if (!c) bad++;
  out.push((c ? 'ok    ' : 'FAIL  ') + m);
};
const still = { s: 690, kmh: 90, rpm: 5200, traffic: [] };
// casual mode first, before the campaign has ever been entered
const drawn = () => {
  // what is really drawn of the car: every visible mesh's triangles, as numbers
  let hash = 2166136261,
    tris = 0,
    calls = 0;
  const add = v => (hash = Math.imul(hash ^ (Math.round(v * 1e5) | 0), 16777619) >>> 0);
  D.hero().group.traverseVisible(o => {
    if (!o.isMesh) return;
    const g = o.geometry,
      n = Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count);
    calls++;
    tris += n / 3;
    for (let i = 0; i < n; i++) {
      const v = g.index ? g.index.array[i] : i;
      for (const a of ['position', 'color', 'uv']) {
        const t = g.attributes[a];
        if (t) for (let c = 0; c < t.itemSize; c++) add(t.array[v * t.itemSize + c]);
      }
    }
  });
  return { tris, calls, hash };
};
D.shot({ d: 0, ...still, cam: 'cockpit', car: 'royale' });
figures.casual = drawn();
C.career.pickStarter('tsubame');
for (const c of cars) C.career.addCar(c);
C.enterMode();
D.menu().close();
S.run = true;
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
const all = gauge => ({ cluster: gauge, boost: true, shift: true });

if (!view || view === 'seat' || view === 'down' || view === 'side')
  for (const c of cars) {
    sit(c, null);
    if (!view || view === 'seat') {
      D.shot({ ...still, cam: 'cockpit' });
      await snapTo(c + '-seat');
    }
    if (!view || view === 'down') {
      D.shot({ ...still, cam: 'cockpit', dx: -0.42, dy: 0.62 });
      await snapTo(c + '-down');
    }
    if (!view || view === 'side') {
      // free is [lat, y, ds] of the eye and of what it looks at, and the car stands at lat -2.1
      D.shot({ ...still, free: [0.15, 1.42, 0.95, -2.1, 0.88, -0.12], fov: 32 });
      await snapTo(c + '-right');
      D.shot({ ...still, free: [-4.35, 1.42, 0.95, -2.1, 0.88, -0.12], fov: 32 });
      await snapTo(c + '-left');
    }
  }

if (!view || view === 'find') {
  const { FINDS } = await import('./js/finds.js'),
    { buildCar } = await import('./js/fleet.js');
  sit('tsubame', null);
  const h = D.hero();
  for (const f of FINDS.filter(f => ['royale', 'gekko', FINDS[0].model].includes(f.model))) {
    for (const stage of [0, 4]) {
      const o = buildCar('find-' + f.model);
      o.group.traverse(x => x.layers.set(1));
      o.campaign?.(true);
      o.setLook({ stage });
      o.update({ dt: 0.016, t: 5 });
      h.group.add(o.group);
      h.parts.body.visible = false;
      D.shot({ ...still, free: [0.15, 1.42, 0.95, -2.1, 0.88, -0.12], fov: 34 });
      await snapTo(`find-${f.model}-${stage}`);
      h.parts.body.visible = true;
      h.group.remove(o.group);
    }
  }
}

if (!view || view === 'check') {
  const ray = new T.Raycaster(),
    gauges = () => D.gauges().one;
  ray.layers.enableAll();
  // the solid things of the car: not glass, not light, not the instruments themselves
  const solids = skip => {
    const list = [];
    D.hero().group.traverseVisible(o => {
      if (!o.isMesh || o.material.transparent || o.material.blending === T.AdditiveBlending || skip.includes(o)) return;
      o.material.side = T.DoubleSide;
      list.push(o);
    });
    return list;
  };
  const instruments = () => {
    const list = [];
    D.hero().group.traverseVisible(o => {
      const u = o.material?.uniforms?.uTex?.value;
      if (o === D.hero().cabin.dash || (u && u.image === gauges().canvas)) list.push(o);
    });
    return list;
  };
  const wheelOf = () => {
    const list = [];
    D.hero().parts.body.children.forEach(
      hub => hub.isGroup && hub.children[0]?.isGroup && hub.children[0].traverseVisible(o => o.isMesh && list.push(o)),
    );
    return list;
  };
  /** How much of a flat instrument is hidden from the eye: [by the cabin, by the wheel and hands] */
  const hidden = o => {
    const p = o.geometry.attributes.position,
      t = o.geometry.attributes.uv,
      one = gauges(),
      ink = o === D.hero().cabin.dash ? null : one.canvas.getContext('2d').getImageData(0, 0, one.canvas.width, one.canvas.height).data,
      eye = D.rig.cam.position,
      wheel = wheelOf(),
      walls = solids([...instruments(), ...wheel]);
    let n = 0,
      cab = 0,
      hand = 0;
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 8; j++) {
        const a = (i + 0.5) / 18,
          b = (j + 0.5) / 8,
          w = [(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b],
          mix = (att, get) => w.reduce((s, v, k) => s + v * att[get](k), 0);
        if (ink) {
          const x = Math.floor(mix(t, 'getX') * one.canvas.width),
            y = Math.floor((1 - mix(t, 'getY')) * one.canvas.height);
          if (ink[(y * one.canvas.width + x) * 4 + 3] < 128) continue;
        }
        const q = new T.Vector3(mix(p, 'getX'), mix(p, 'getY'), mix(p, 'getZ')).applyMatrix4(o.matrixWorld),
          d = q.distanceTo(eye);
        ray.set(eye, q.sub(eye).normalize());
        ray.far = d - 0.004;
        n++;
        if (ray.intersectObjects(walls, false).length) cab++;
        else if (ray.intersectObjects(wheel, false).length) hand++;
      }
    return n ? [cab / n, hand / n] : [1, 1];
  };
  const pct = v => Math.round(v * 100) + '%';
  for (const c of cars) {
    const f = (figures[c] = { see: {} });
    for (const s of [...styles, null]) {
      sit(c, s ? all(s) : null);
      D.shot({ ...still, cam: 'cockpit' });
      const list = instruments(),
        h = D.hero();
      ok(list.length === (s ? 1 + (gauges().pod ? 1 : 0) + (gauges().lamp ? 1 : 0) : 1), `${c} ${s || 'standard'}: instruments on show`);
      const seen = list.map(o => hidden(o)),
        main = seen[0];
      f.see[s || 'standard'] = seen.map(v => v.map(x => +x.toFixed(3)));
      // the first coupe's own hood hides a quarter of the tallest clusters: no cabin may hide more than that, or than before
      const was = old?.[c].see[s || 'standard'],
        sum = v => v[0] + v[1],
        limit = i => Math.max(i ? 0.12 : 0.3, was ? sum(was[i]) + 0.04 : 0);
      ok(sum(main) <= limit(0), `${c} ${s || 'standard'}: hidden by the cabin ${pct(main[0])}, by wheel and hands ${pct(main[1])}`);
      seen.slice(1).forEach((v, i) => ok(sum(v) <= limit(i + 1), `${c} ${s}: extra ${i + 1} hidden ${pct(sum(v))}`));
      ok(!s === h.cabin.dash.visible, `${c} ${s || 'standard'}: the built-in display only when standard`);
    }
    // hands on the rim, all the way round
    sit(c, null);
    let worst = 0;
    for (const steer of [-1, -0.5, 0, 0.5, 1]) {
      D.shot({ ...still, cam: 'cockpit', steer });
      const [rim, hands] = wheelOf(),
        R = (() => {
          let r = 0;
          const p = rim.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getY(i)));
          return r;
        })(),
        p = hands.geometry.attributes.position;
      for (let i = 0; i < p.count; i++)
        worst = Math.max(worst, Math.hypot(Math.hypot(p.getX(i), p.getY(i)) - (R - 0.015), p.getZ(i) - 0.01));
      // each forearm ends inside its hand
      for (const a of D.hero().parts.body.children.filter(o => o.isMesh && o.scale.z > 0.2 && o.scale.z < 1 && o.position.z > 0.2)) {
        const end = new T.Vector3(0, 0, 1).applyMatrix4(a.matrixWorld);
        let near = 9;
        const v = new T.Vector3();
        for (let i = 0; i < p.count; i++) near = Math.min(near, v.fromBufferAttribute(p, i).applyMatrix4(hands.matrixWorld).distanceTo(end));
        ok(near < 0.035, `${c} steer ${steer}: forearm ends ${(near * 1000) | 0} mm from its hand`);
      }
    }
    ok(worst < 0.085, `${c}: hands stay on the rim, farthest point ${(worst * 1000) | 0} mm from it`);
    // the windscreen: rays from the eye into the picture, how many end on the car, and how high the dash reaches
    D.shot({ ...still, cam: 'cockpit' });
    const walls = solids(instruments()),
      cam = D.rig.cam,
      W = 96,
      H = 54,
      high = [];
    let covered = 0;
    ray.far = 4;
    for (let x = 0; x < W; x++) {
      let top = H;
      for (let y = 0; y < H; y++) {
        ray.setFromCamera(new T.Vector2(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2), cam);
        if (!ray.intersectObjects(walls, false).length) continue;
        covered++;
        if (y > H * 0.45) top = Math.min(top, y);
      }
      high.push(top);
    }
    f.covered = covered / (W * H);
    f.high = high;
    Object.assign(f, drawn());
    delete f.hash;
  }
  // casual again after all that
  C.leaveMode();
  S.camp = false;
  D.shot({ d: 0, ...still, cam: 'cockpit', car: 'royale' });
  const again = drawn();
  ok(
    again.hash === figures.casual.hash && again.tris === figures.casual.tris && again.calls === figures.casual.calls,
    `casual coupe the same before and after the campaign: ${again.tris} triangles, ${again.calls} draws`,
  );
  if (old) {
    const a = old.casual,
      b = figures.casual;
    ok(a.hash === b.hash && a.tris === b.tris && a.calls === b.calls, `casual coupe as in the old build (${a.tris} and ${b.tris} triangles)`);
    for (const c of cars) {
      const o = old[c],
        n = figures[c];
      ok(n.calls <= o.calls + 2, `${c}: draws ${o.calls} to ${n.calls}`);
      ok(n.tris < o.tris * 1.12, `${c}: triangles ${o.tris} to ${n.tris}`);
      const rise = Math.max(...n.high.map((y, i) => o.high[i] - y));
      ok(n.covered <= o.covered + 0.015, `${c}: cabin covers ${pct(o.covered)} of the picture, now ${pct(n.covered)}`);
      ok(rise <= 3, `${c}: the dash and hood stand at most ${rise} of 54 rows higher than before`);
    }
  }
  out.push('FIGURES ' + JSON.stringify(figures));
}
return (bad ? bad + ' FAILED\n' : 'all as it should be\n') + out.join('\n');
