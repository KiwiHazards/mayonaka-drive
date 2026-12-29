// PORT=8123 node tools/page.mjs OUT page/fitted.js [SHEETS=0] [ONLY=hakobi] [FULLX=4] : the bought parts on the car (js/fitted.js).
// OUT-front.png, -side.png, -rear.png: all ten cars, as built and with everything at level 3.
// Prints ok and FAIL lines: parts set and unset at random leave the car exactly as built (player's and rival's), nothing outside
// the hitbox, nothing near the cameras on the car, draw calls, wheels clear of the arches.
const { buildCar } = await import('./js/fleet.js'),
  { HULL } = await import('./js/crash.js'),
  { CAR_IDS: SEVEN } = await import('./js/career.js'),
  { LOT_IDS } = await import('./js/lot.js'),
  CAR_IDS = 'ONLY' === 'ON' + 'LY' ? [...SEVEN, ...LOT_IDS] : 'ONLY'.split(','),
  T = D.THREE,
  PARTS = ['engine', 'turbo', 'gearbox', 'tyres', 'suspension', 'brakes', 'weight', 'aero', 'nitro'],
  FULL = Object.fromEntries(PARTS.map(p => [p, +'@FULLX'.slice(1) || 3])),
  out = [],
  say = (ok, text) => out.push(`${ok ? 'ok  ' : 'FAIL'} ${text}`),
  v = new T.Vector3(),
  M = new T.Matrix4();
let seed = 7;
const rnd = n => (seed = (seed * 48271) % 2147483647) % n,
  any = () => {
    const p = {};
    for (const k of PARTS) if (rnd(3)) p[k] = rnd(5);
    return p;
  };
const L = -2.1,
  VIEWS = {
    front: { e: [0, 0.75, -7], t: [0, 0.55, -2], fov: 22 },
    side: { e: [8.5, 0.75, 0], t: [0, 0.55, 0], fov: 32 },
    rear: { e: [0, 0.95, 7], t: [0, 0.6, 2], fov: 22 },
  };
const shot = (car, parts, view) => {
  const c = VIEWS[view],
    free = [L + c.e[0], c.e[1], -c.e[2], L + c.t[0], c.t[1], -c.t[2]];
  return D.shot({ d: 0, s: 690, car, fit: { paint: 1 }, parts, kmh: 0, traffic: [], cam: 'orbit', free, fov: c.fov, t: 5 }).url;
};
const image = url =>
  new Promise(k => {
    const im = new Image();
    im.onload = () => k(im);
    im.src = url;
  });
if ('SHEETS' !== '0')
  for (const view in VIEWS) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d');
    c.width = 1280;
    c.height = 360 * CAR_IDS.length;
    g.imageSmoothingEnabled = false;
    for (const [i, id] of CAR_IDS.entries())
      for (const [j, parts] of [{}, FULL].entries()) g.drawImage(await image(shot(id, parts, view)), j * 640, i * 360, 640, 360);
    await save(view, c.toDataURL('image/png'));
  }

/** Everything that could differ between a car with no parts and one that had some */
const state = h => {
  const list = [];
  h.group.updateMatrixWorld(true);
  const walk = (o, seen) => {
    const vis = seen && o.visible;
    if (o.isMesh && vis) {
      const e = o.matrixWorld.elements.map(x => x.toFixed(5));
      list.push(`${o.geometry.uuid} ${e}`);
      if (o.isInstancedMesh) list.push([...o.instanceMatrix.array].map(x => x.toFixed(5)).join());
    }
    o.children.forEach(c => walk(c, vis));
  };
  walk(h.group, true);
  if (h.anchors) list.push(Object.values(h.anchors).map(a => a.toArray().map(x => x.toFixed(5))).join(';'));
  return list.join('\n');
};
const drive = (h, steer = 0) => h.update({ dt: 1 / 60, t: 5, speed: 0, steer, lights: true });
/** The meshes that fitting added: those not there on the car as built */
const meshes = h => {
  const a = [];
  h.group.traverse(o => o.isMesh && a.push(o));
  return a;
};
const addedTo = (h, stock) => meshes(h).filter(o => !stock.has(o) && o.visible);
/** World positions of every vertex of a mesh, instances included */
const each = (o, f) => {
  const P = o.geometry.attributes.position,
    n = o.isInstancedMesh ? o.count : 1;
  for (let j = 0; j < n; j++) {
    if (o.isInstancedMesh) {
      o.getMatrixAt(j, M);
      M.premultiply(o.matrixWorld);
    } else M.copy(o.matrixWorld);
    for (let i = 0; i < P.count; i++) f(v.fromBufferAttribute(P, i).applyMatrix4(M), j);
  }
};

for (const id of CAR_IDS)
  for (const detail of ['hero', 'rival']) {
    const h = detail === 'hero' && id !== 'royale' ? buildCar(id) : buildCar(id, { detail }),
      name = `${id} ${detail}`,
      stock = new Set(meshes(h));
    drive(h);
    const before = state(h);
    h.setParts({});
    h.setParts();
    drive(h);
    say(state(h) === before && meshes(h).length === stock.size, `${name}: {} builds and changes nothing`);
    // random sets, with and without the car being driven in between
    let same = true;
    for (let i = 0; i < 12; i++) {
      h.setParts(any());
      if (rnd(2)) drive(h, rnd(3) - 1);
      if (i % 4 === 3) {
        h.setParts({});
        drive(h);
        same &&= state(h) === before;
      }
    }
    say(same, `${name}: parts set and unset at random, the car is back exactly as built`);
    // every level alone: inside the hitbox, clear of the road, few draw calls
    const [len, wid, off] = HULL[id],
      lim = { x: wid / 2 + 0.06, z0: -(len / 2 + off) - 0.06, z1: len / 2 - off + 0.06 };
    let worst = 0,
      low = 9,
      calls = 0,
      tris = 0,
      far = null,
      flat = 0;
    for (const parts of [...PARTS.flatMap(p => [1, 2, 3, 4].map(n => ({ [p]: n }))), FULL]) {
      h.setParts(parts);
      drive(h);
      h.group.updateMatrixWorld(true);
      const added = addedTo(h, stock);
      calls = Math.max(calls, added.length);
      let t = 0;
      for (const o of added) {
        // a vertex with no normal is a white hole on the wet road
        const N = o.geometry.attributes.normal;
        for (let i = 0; i < N.count; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) flat++;
        t += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1);
        each(o, p => {
          const over = Math.max(Math.abs(p.x) - lim.x, lim.z0 - p.z, p.z - lim.z1);
          if (over > worst) (worst = over), (far = `${JSON.stringify(parts)} at ${p.toArray().map(n => n.toFixed(2))}`);
          low = Math.min(low, p.y);
        });
      }
      tris = Math.max(tris, t);
    }
    say(worst <= 0, `${name}: within 6 cm of the hitbox${far ? `, ${(worst * 100).toFixed(1)} cm over with ${far}` : ''}`);
    say(!flat, `${name}: every vertex has a normal (${flat} without)`);
    say(low > -0.002, `${name}: nothing under the road (lowest ${low.toFixed(3)} m)`);
    say(calls <= (detail === 'hero' ? 4 : 2), `${name}: ${calls} extra draw calls, up to ${tris} triangles`);
    // cameras on the car
    h.setParts(FULL);
    drive(h);
    h.group.updateMatrixWorld(true);
    if (detail === 'hero') {
      const near = {};
      for (const o of addedTo(h, stock))
        each(o, p => {
          for (const k in h.anchors) near[k] = Math.min(near[k] ?? 9, p.distanceTo(h.anchors[k]));
        });
      say(
        Object.values(near).every(d => d > 0.14),
        `${name}: cameras clear (${Object.entries(near)
          .map(([k, d]) => `${k} ${d.toFixed(2)}`)
          .join(', ')} m)`,
      );
    }
    const geo = addedTo(h, stock).map(o => o.geometry);
    h.setParts({ ...FULL });
    say(
      addedTo(h, stock).every((o, i) => o.geometry === geo[i]),
      `${name}: the same parts again build nothing new`,
    );
    // wheels against the arches at full lock: tyre points that are inside the bodywork above the wheel opening
    const S = h.parts.S,
      through = () => {
        let n = 0;
        for (const steer of [-1, 0, 1]) {
          drive(h, steer);
          h.group.updateMatrixWorld(true);
          const drop = -h.group.children[0].position.y;
          const tyre = [];
          if (detail === 'rival') tyre.push(meshes(h).find(o => o.isInstancedMesh && stock.has(o)));
          else h.parts.wheels.forEach(w => tyre.push(w.spin.children[0]));
          for (const o of tyre)
            each(o, p => {
              for (const q of S.axles) {
                const y = p.y + drop;
                if (
                  Math.abs(p.z - q) < 0.45 &&
                  y > S.hub &&
                  Math.hypot(p.z - q, y - S.hub) > S.arch + 0.004 &&
                  Math.abs(p.x) < S.W(p.z) - 0.02 &&
                  y < S.Y(p.z) - S.lip
                )
                  n++;
              }
            });
        }
        return n;
      };
    // the widened wheels, standing straight, against the hitbox
    h.setParts({ suspension: 3, tyres: 3 });
    drive(h);
    h.group.updateMatrixWorld(true);
    let widest = 0;
    for (const o of detail === 'rival' ? [meshes(h).find(o => o.isInstancedMesh && stock.has(o))] : h.parts.wheels.map(w => w.spin.children[0]))
      each(o, p => (widest = Math.max(widest, Math.abs(p.x))));
    say(widest <= wid / 2 + 0.06, `${name}: wheels reach ${widest.toFixed(3)} m out, hitbox half width ${(wid / 2).toFixed(3)}`);
    h.setParts({});
    const was = through();
    h.setParts({ suspension: 3, tyres: 3 });
    const is = through();
    say(is <= was, `${name}: no wheel through an arch at full lock (${is} points, ${was} as built)`);
    h.setParts({});
  }

// the number plate: whatever of it shows on the car as built must still show with the intercooler (and with everything) on it
const PLATE = {
    momo: [0.285, -1.735],
    tsubame: [0.235, -2.155],
    royale: [0.3, -2.33],
    kagero: [0.27, -2.28],
    suisei: [0.17, -2.15],
    raiden: [0.41, -2.352],
    gekko: [0.17, -2.23],
    hakobi: [0.312, -1.685],
    shirakaba: [0.415, -2.41],
    shinkiro: [0.205, -2.175],
  },
  EYES = [
    [0, 0.75, -7],
    [0, 1.6, -5],
    [2.4, 1, -5],
    [-2.4, 1, -5],
    [3.3, 1.25, -4.6],
    [-3.3, 1.25, -4.6],
    [4.5, 0.6, -4],
    [-4.5, 0.6, -4],
  ],
  ray = new T.Raycaster();
for (const id of CAR_IDS) {
  const h = buildCar(id),
    body = h.parts.body,
    stock = new Set(meshes(h)),
    [y0, z] = PLATE[id],
    seen = [];
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  h.group.updateMatrixWorld(true);
  // nearest solid thing on the line from the eye to a point of the plate, short of the plate itself
  const hides = (list, eye, p, gap) => {
    const e = new T.Vector3(...eye),
      d = p.distanceTo(e);
    ray.set(e, p.clone().sub(e).normalize());
    ray.far = d - gap;
    return ray.intersectObjects(list, false).length > 0;
  };
  const solid = [...stock].filter(o => body.children.includes(o) && !o.material.transparent);
  for (let i = 0; i <= 32; i++)
    for (let j = 0; j <= 16; j++) {
      const p = new T.Vector3(-0.1627 + (0.326 * i) / 32, y0 + 0.002 + (0.161 * j) / 16, z);
      for (const eye of EYES) if (!hides(solid, eye, p, 0.004)) seen.push([eye, p]);
    }
  for (const [label, parts] of [
    ['turbo 2', { turbo: 2 }],
    ['turbo 3', { turbo: 3 }],
    ['everything', FULL],
  ]) {
    h.setParts(parts);
    body.position.set(0, 0, 0);
    h.group.updateMatrixWorld(true);
    const added = addedTo(h, stock).filter(o => !o.isInstancedMesh),
      lost = seen.filter(([eye, p]) => hides(added, eye, p, 0.001));
    say(
      !lost.length,
      `${id}: ${label} covers none of the front plate (${lost.length} of ${seen.length} sight lines${
        lost.length ? `, x ${Math.min(...lost.map(l => l[1].x)).toFixed(2)} to ${Math.max(...lost.map(l => l[1].x)).toFixed(2)}, y up to ${Math.max(...lost.map(l => l[1].y)).toFixed(3)}` : ''
      })`,
    );
  }
  h.setParts({});
}

// many previews, as on the Tune screen: what is kept stays bounded and nothing a car shows is thrown away
{
  const { kept } = await import('./js/fitted.js'),
    cars = CAR_IDS.flatMap(id => [buildCar(id, { detail: 'rival' }), buildCar(id)]),
    stocks = cars.map(h => new Set(meshes(h))),
    gone = new Set(),
    watched = new Set(),
    wears = cars.map(() => ({})),
    bound = () => kept().spare + kept().used,
    before = kept().used;
  const shape = (h, i) => addedTo(h, stocks[i]).filter(o => !o.isInstancedMesh).map(o => o.geometry);
  const sizes = cars.map(() => null);
  let most = 0,
    lost = 0;
  for (let n = 0; n < 300; n++) {
    const i = rnd(cars.length),
      h = cars[i];
    wears[i] = { ...any(), aero: 1 + rnd(3), engine: rnd(5) };
    h.setParts(wears[i]);
    drive(h);
    const [g] = shape(h, i);
    sizes[i] = g.attributes.position.count;
    if (!watched.has(g)) {
      watched.add(g);
      g.addEventListener('dispose', () => gone.add(g));
    }
    most = Math.max(most, kept().all);
    if (kept().all > bound()) lost++;
    // what every car shows is still the geometry it was given, whole
    cars.forEach((c, j) => sizes[j] && shape(c, j).some(x => gone.has(x) || x.attributes.position.count !== sizes[j]) && lost++);
  }
  const limit = kept().spare + before + cars.length;
  say(most <= limit && !lost, `300 mixes over ${cars.length} cars: at most ${most} merged bodies kept (bound ${limit}), ${lost} faults`);
  say(gone.size > 100, `the unused ones are disposed (${gone.size} of ${watched.size})`);
  // the same mix again after all that draws the same picture, on the player's seven
  for (const id of CAR_IDS) {
    const mix = { engine: 2, turbo: 3, aero: 2, nitro: 2, weight: 3 },
      a = shot(id, mix, 'front');
    for (let n = 0; n < 40; n++) D.useCar(id).setParts({ ...any(), aero: 1 + rnd(3) });
    say(shot(id, mix, 'front') === a, `${id}: a mix built again after being thrown away gives the identical picture`);
  }
  cars.forEach(c => c.setParts({}));
}

// the picture itself: as built, then after wearing everything and taking it off again
for (const id of CAR_IDS) {
  const a = shot(id, {}, 'rear');
  shot(id, FULL, 'rear');
  const b = shot(id, {}, 'rear');
  say(a === b, `${id}: identical picture after taking the parts off`);
}
return out.join('\n') + `\n${out.filter(l => l.startsWith('FAIL')).length} failed`;
