// The fan club in the game: the live house from each tab, a token bought at the counter, a group at the kerb, a request and a
// deal. PART=house, clear (nothing stands before a group or in its space; with tools/out/cand.json from
// ROOM=1 node tools/fanclub.mjs it offers a better place), street, deals or all. Stills as OUT-<name>. With TOUCH=1 W=390 H=844 too.
const wait = async (ok, n = 600) => {
  for (let i = 0; i < n && !ok(); i++) await new Promise(r => setTimeout(r, 200));
  return !!ok();
};
await D.startCampaign();
await wait(() => D.world[3]);
C.E.fade = f => f();
C.career.pickStarter('tsubame');
D.menu().close();
C.workshop.leave();
C.roam();
C.career.tips = () => [];
C.career.rumour = () => null;
C.police.due = () => false;
const st = C.career.state;
Object.assign(st, { fans: 64000, cash: 60_000_000 });
st.cars.tsubame.look = { ...st.cars.tsubame.look, paint: 2 };
C.career.tokens;
const click = k => document.querySelector(`[data-k="${k}"]`)?.click();
const errors = [];
addEventListener('error', e => errors.push(e.message));
const THREE = D.THREE,
  F = await import('/js/fanclub.js'),
  N = await import('/js/net.js'),
  { today } = await import('/js/nightly.js'),
  part = 'PART',
  want = x => part === x || part === 'all';
let out = '';
if (want('house')) {
  D.menu().open('fans');
  for (const tab of ['club', 'tokens', 'request', 'sponsors']) {
    click('tab-' + tab);
    await step(0.2);
    C.live.snap = true;
    D.frame(1 / 60, true);
    await photo(tab);
  }
  click('tab-tokens');
  const before = C.career.tokens,
    cash = st.cash;
  C.live.snap = true;
  D.frame(1 / 60, true);
  click('token');
  await new Promise(r => setTimeout(r, 500));
  await photo('ask');
  click('pay');
  await step(0.2);
  D.frame(1 / 60, true);
  await photo('bought');
  out += JSON.stringify({ live: C.live.on, tokens: [before, C.career.tokens], paid: cash - st.cash, errors });
  D.menu().close();
}
const road = () => {
  D.menu().close();
  C.workshop.leave();
  C.live.leave();
  document.body.classList.remove('inshop');
  C.roam();
  D.rig.set(0);
  Object.assign(D.rig.drag, { x: 0, y: 0, zoom: 1, t: 0 });
  D.rig.shift = D.rig.lift = 0;
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0, brake: 0, hand: 0, nos: 0 });
  S.run = true;
};
const diOf = s => N.ROAD[s.road].di,
  dirOf = s => (s.lat < 0 ? 1 : -1),
  pathOf = s => (diOf(s) < 3 ? C.paths[diOf(s)] : N.ROAD[s.road].path);
/** The car `back` metres short of a place, in a lane on its side */
const before = async (s, back, lane = 2.1) => {
  const d = dirOf(s);
  C.put(diOf(s), s.s - d * back, Math.sign(s.lat) * lane, 0, s.road);
  C.body.psi = d < 0 ? Math.PI : 0;
  C.clearTraffic(160);
  C.sync(0);
  await step(1.2);
  D.rig.snap = true;
  D.frame(1 / 60, true);
};
if (want('clear')) {
  road();
  const ray = new THREE.Raycaster(),
    list = [],
    tri = new THREE.Triangle(),
    M = new THREE.Matrix4();
  ray.layers.enableAll();
  const CAND = await fetch('/tools/out/cand.json').then(r => r.json(), () => ({}));
  for (const spot of F.SPOTS) {
    let side, d;
    C.put(diOf(spot), spot.s, 0, 0, spot.road);
    await step(0.3);
    const world = D.world[diOf(spot)].group,
      path = pathOf(spot),
      meshes = [];
    world.updateMatrixWorld(true);
    world.traverse(o => o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.position && meshes.push(o));
    const at = (s, lat, y) => {
      const v = path.pos(s, side * lat, 0, new THREE.Vector3());
      v.y += y;
      return v;
    };
    /** What of the world is in the group's own space, and how many of the driver's lines to the banner are stopped */
    const look = ([s, sd]) => {
      side = sd;
      d = -sd;
      const box = new THREE.Box3();
      const inv = new THREE.Matrix4(),
        a = at(s, 9, 0),
        f = at(s + 1, 9, 0).sub(a).setY(0).normalize(),
        r = at(s, 10, 0).sub(a).setY(0).normalize();
      inv.makeBasis(f, new THREE.Vector3(0, 1, 0), r).setPosition(a).invert();
      box.set(new THREE.Vector3(-2.6, 1.25, -0.8), new THREE.Vector3(2.6, 3.5, 1.2));
      let stands = 0;
      const why = new Set();
      for (const o of meshes) {
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
        const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
        if (c.distanceTo(a) > o.geometry.boundingSphere.radius + 6) continue;
        M.multiplyMatrices(inv, o.matrixWorld);
        const P = o.geometry.attributes.position,
          I = o.geometry.index,
          n = I ? I.count : P.count;
        for (let i = 0; i < n; i += 3) {
          [tri.a, tri.b, tri.c].forEach((v, j) => v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(M));
          if (box.intersectsTriangle(tri)) {
            stands++;
            const q = [tri.a, tri.b, tri.c],
              lo = k => Math.max(box.min[k], Math.min(...q.map(v => v[k]))).toFixed(0),
              hi = k => Math.min(box.max[k], Math.max(...q.map(v => v[k]))).toFixed(0);
            why.add(`x${lo('x')}..${hi('x')} y${lo('y')}..${hi('y')} lat${(9 + +lo('z')).toFixed(0)}..${(9 + +hi('z')).toFixed(0)}`);
          }
        }
      }
      let hidden = 0;
      for (const [back, lane] of [
        [60, 3],
        [40, 2.1],
        [40, 5.4],
        [24, 3],
      ]) {
        const eye = at(s - d * back, lane, 1.35);
        for (const [t, y] of [
          [-2.2, 2.4],
          [0, 2.8],
          [2.2, 2.4],
          [-2.2, 3.2],
          [2.2, 3.2],
        ]) {
          const to = at(s + t, 9.9, y).sub(eye),
            far = to.length();
          ray.set(eye, to.normalize());
          ray.far = far - 0.4;
          if (ray.intersectObjects(meshes, false).length) hidden++;
        }
      }
      return { stands, hidden, why: [...why].slice(0, 7).join('; ') };
    };
    let best = null;
    const here = [spot.s, Math.sign(spot.lat)];
    for (const c of [here, ...(CAND[spot.id] || []).slice(0, 160)]) {
      const v = { c, ...look(c) };
      v.score = v.stands + v.hidden * 40;
      if (!best || v.score < best.score) best = v;
      if (!v.score) break;
    }
    list.push(`${spot.id} ${here}: ${best.c} ${best.stands} in the way, ${best.hidden} of 20 lines stopped`);
  }
  out += '\n' + list.join('\n');
}
if (want('street')) {
  road();
  const all = F.groupsOf(today(), 5),
    list = [F.SPOTS.find(s => s.road === 'roppongi'), F.SPOTS.find(s => s.road === 'yasukuni') || F.SPOTS.at(-1)];
  st.fans = 250000;
  st.fanclub = { ...st.fanclub, seen: 7 };
  for (const [i, s] of list.entries()) {
    const name = i ? 'town' : 'roppongi';
    st.fanclub.req = { k: 'photo', c: 3, at: s.id }; // so this place is out tonight
    for (const back of [100, 40, 11, 6]) {
      await before(s, back, back > 20 ? 2.1 : 2.4);
      await photo(`${name}-${back}`);
    }
    const fans = st.fans;
    C.fanclub.horned();
    await step(0.45);
    D.frame(1 / 60, true);
    await photo(`${name}-greet`);
    out += `\n${name}: ${s.id}, +${st.fans - fans} fans`;
    delete st.fanclub.req;
  }
}
if (want('deals')) {
  road();
  st.fans = 64000;
  st.fanclub = { seen: 5 };
  const spot = F.SPOTS.find(s => s.road !== 'roppongi');
  // a request: it arrives while driving, and is met and paid once
  C.put(0, 500, -2.1, 14);
  for (let i = 0; i < 40 && !st.fanclub.req; i++) {
    C.body.u = 14;
    await step(0.5);
  }
  const arrived = st.fanclub.req;
  st.fanclub.req = { k: 'photo', c: 3, at: spot.id };
  const cash = st.cash,
    fans = st.fans;
  await before(spot, 12, 5.4);
  C.body.u = 7;
  C.read = () => Object.assign(C.inp, { steer: 0, gas: 0.25, brake: 0, hand: 0, nos: 0 });
  for (let i = 0; i < 20 && st.fanclub.req; i++) await step(0.25);
  await photo('met');
  const once = { cash: st.cash - cash, fans: st.fans - fans, done: st.fanclub.done };
  await before(spot, 12, 5.4);
  C.body.u = 7;
  await step(3);
  out += `\nrequest arrived: ${arrived?.k}; met: ${JSON.stringify(once)}; again: +${st.cash - cash - once.cash}`;
  // a deal: taken on the page, met by five medals, paid once
  D.menu().open('fans');
  click('tab-sponsors');
  click('sign-stardust');
  await photo('signed');
  D.menu().close();
  C.workshop.leave();
  C.live.leave();
  C.roam();
  const was = st.cash,
    ids = (await import('/js/career.js')).EVENTS.slice(0, 7).map(e => e.id);
  for (const id of [ids[0], ...ids.slice(0, 5)]) C.fanclub.finished({ id }, { medal: 'gold' });
  const got = st.cash - was;
  for (const id of ids.slice(0, 7)) C.fanclub.finished({ id }, { medal: 'gold' });
  out += `\ndeal: paid ${got}, again +${st.cash - was - got}, ${JSON.stringify(st.fanclub.paid)}; errors ${JSON.stringify(errors)}`;
}
return out;
