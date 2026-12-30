// PORT=8123 node tools/page.mjs OUT page/rampcars.js [PART=through|models] [MINUTES=10] [SEED=1] [SHOT=0]
// Cars on the slip roads against everybody else, and every traffic model against the slip roads themselves.
// through: the player looks on, out of everybody's way, where an exit leaves the expressway, where an entry joins it and where an exit
//   reaches its street. No car of a slip road may stand in another car: not in a lorry or a bus in the kerb lane, not in one that turns at
//   the crossing, not in the next one down the slip road. Every car is drawn once and belongs to one list. Fixed chance numbers.
// models: every traffic model, the long ones first, every 10 m along every slip road in both worlds: its corners against the road
//   under them, the walls and the roof of the covered bend, its heading against the road.
const N = await import('./js/net.js'),
  M = await import('./js/ramps.js'),
  K = await import('./js/crash.js'),
  E = C.E,
  out = [],
  PART = 'PART' === 'models' ? 'models' : 'through';
let seed = +'SEED' || 1;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
C.career.state.cash = 1e9;
C.career.pickStarter('tsubame');
D.shot({ d: 3, s: 200, road: 'chuo' });
D.shot({ d: 2, s: 500 });
D.shot({ d: 1, s: 500 });
C.enterMode();
S.run = true;
C.roam();
E.pop = () => {};
C.police.wait = 1e9;
const b = C.body,
  R_ = C.ramps,
  inp = C.inp,
  { sin, cos, abs, min, max, hypot, PI } = Math,
  hullOf = t => K.HULL[t.ty.name] || [t.len, t.ty.width || 1.8, 0];
C.read = () => Object.assign(inp, { steer: 0, gas: 0, brake: 1, hand: 1, nos: 0 });
let bad = 0;

if (PART === 'through') {
  // nobody waits for the player or is pushed by him, and he stands on the middle line: only the cars among themselves are measured
  Object.defineProperty(C.jump, 'ghost', { get: () => true });
  const boxOf = t => {
      const g = t.o.group,
        [len, wid] = hullOf(t);
      return { x: g.position.x, y: g.position.y, z: g.position.z, h: g.rotation.y, len, wid, t };
    },
    /** How deep two cars stand in each other, metres; 0 or less when they do not */
    deep = (A, B) => {
      if (abs(A.y - B.y) > 2.5 || hypot(A.x - B.x, A.z - B.z) > (A.len + B.len) / 2 + 1) return 0;
      let least = 1e9;
      for (const P of [A, B])
        for (const k of [0, 1]) {
          const a = P.h + (k * PI) / 2,
            nx = sin(a),
            nz = cos(a),
            r = Q => (abs(sin(Q.h) * nx + cos(Q.h) * nz) * Q.len) / 2 + (abs(cos(Q.h) * nx - sin(Q.h) * nz) * Q.wid) / 2;
          least = min(least, r(A) + r(B) - abs((A.x - B.x) * nx + (A.z - B.z) * nz));
        }
      return least;
    },
    big = t => t.len > 8,
    LIMIT = 0.3, // bodies are rounded: less than this is a touch
    AFTER = 6; // seconds a car is still the slip road's business after it has been given back
  let shots = 0,
    small = 0,
    film = null;
  Object.defineProperty(C.jump, 'film', { get: () => film });
  /** A still of one car from 15 m, from the player's side of it */
  const look = async (A, name) => {
    const me = C.path.pos(b.s, b.lat),
      d = hypot(me.x - A.x, me.z - A.z) || 1,
      at = me.clone().set(A.x, A.y + 0.8, A.z),
      from = me.clone().set(A.x + ((me.x - A.x) / d) * 15, A.y + 4.5, A.z + ((me.z - A.z) / d) * 15);
    film = () => [from, at, 50, 0];
    E.rig.snap = true;
    D.pose(0.016);
    await snap(name);
    film = null;
    E.rig.snap = true;
  };
  const places = [];
  for (const X of N.RAMPS.filter(x => !x.far && !x.out)) {
    // (the one out to the Wangan line: page/wangan.js)
    // the lane change of an exit lies before `at`, that of an entry after it
    places.push({ X, name: 'expressway', put: () => C.put(N.ROAD[X.ring].di, X.at - 45, 0, 0, X.ring) });
    if (X.exit) places.push({ X, name: 'street', put: () => C.put(3, X.cross - 40, 0, 0, X.street) });
  }
  for (const { X, name, put } of places) {
    C.roam();
    put();
    const s0 = b.s,
      lat0 = b.lat,
      was = new Map(),
      pairs = new Map(),
      kinds = new Set();
    let close = false,
      stood = 0,
      secs = 0,
      lorry = 0,
      worst = 0,
      twice = 0,
      cars = 0;
    for (let t = 0; t < (+'MINUTES' || 10) * 60; t += 1 / 30) {
      b.place(s0, lat0, 0, 0);
      S.t += 1 / 30;
      C.update(1 / 30);
      const slip = new Set(R_.cars.map(c => c.t)),
        on = E.traffic.filter(q => q.on);
      for (const q of slip) {
        if (!was.has(q) || t - was.get(q) > AFTER) cars++;
        was.set(q, t);
        kinds.add(q.ty.name);
      }
      // at the end of an exit they wait for their turn as the street's own cars do, and not for ever (the lights take 24 s to come round)
      for (const q of on)
        if (name === 'street' && q.road === X.street && q.s > X.cross + 12 && abs(q.v) < 0.3) stood = max(stood, (q.stood = (q.stood || 0) + 1 / 30));
        else q.stood = 0;
      // drawn once: a car is in one list only, and nothing is left standing that belongs to neither
      for (const q of E.traffic) if (slip.has(q) || (!q.on && q.o.group.visible && !q.taken)) twice++;
      if (slip.size !== R_.cars.length || new Set(E.traffic).size !== E.traffic.length) twice++;
      const mine = q => slip.has(q) || (was.has(q) && t - was.get(q) < AFTER),
        all = [...slip, ...on].filter(q => q.o.group.visible).map(boxOf);
      let any = false,
        anyBig = false;
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) {
          const A = all[i],
            B = all[j];
          if (!mine(A.t) && !mine(B.t)) continue;
          const d = deep(A, B);
          // a still of the first time one of them is close to a lorry or bus, in another or not
          if ('SHOT' === '1' && !close && (big(A.t) || big(B.t)) && hypot(A.x - B.x, A.z - B.z) < 9 && cos(A.h - B.h) > 0.8) {
            close = true;
            await look(big(A.t) ? A : B, `${X.id}-${name}-close`);
          }
          if (d < LIMIT) continue;
          any = true;
          anyBig ||= big(A.t) || big(B.t);
          worst = max(worst, d);
          const key = A.t.o.group.id + ':' + B.t.o.group.id,
            tag = q => q.t.ty.name + (slip.has(q.t) ? ' (on the slip road)' : mine(q.t) ? ' (just off it)' : ''),
            w = pairs.get(key) || { who: tag(A) + ' in ' + tag(B), d: 0, n: 0, big: big(A.t) || big(B.t) };
          if (!w.last || t - w.last > 1) w.who = tag(A) + ' in ' + tag(B);
          w.d = max(w.d, d);
          w.n++;
          w.last = t;
          pairs.set(key, w);
          if ('SHOT' === '1' && d > 0.9 && w.n > 4 && !w.shot && shots < 10 && (w.big || small < 3)) {
            w.shot = true;
            if (!w.big) small++;
            await look(w.big && !big(A.t) ? B : A, `${X.id}-${name}-${++shots}`);
          }
        }
      if (any) secs += 1 / 30;
      if (anyBig) lorry += 1 / 30;
    }
    const ok = secs === 0 && !twice && cars > 0 && stood < 60;
    if (!ok) bad++;
    out.push(
      `${ok ? 'ok  ' : 'FAIL'} ${X.id} ${name}: ${cars} cars (${[...kinds].join(', ')}), one car in another for ${secs.toFixed(1)} s` +
        `, a lorry or bus among them for ${lorry.toFixed(1)} s, at most ${worst.toFixed(2)} m deep, drawn twice or left behind ${twice}` +
        (name === 'street' ? `, longest wait at its line ${stood.toFixed(0)} s` : ''),
    );
    for (const w of [...pairs.values()].sort((p, q) => q.n - p.n).slice(0, 4))
      out.push(`       ${w.who}: ${w.d.toFixed(2)} m deep, ${(w.n / 30).toFixed(1)} s`);
  }
  C.leaveMode();
}
if (PART === 'models') {
  C.mix?.ready(); // and the ones of js/haulers.js
  const v = new D.THREE.Vector3(),
    Q = {},
    seen = new Set(),
    kinds = [...E.traffic, ...(C.mix?.bodies || []).map(B => ({ ty: B.ty, o: B.o, len: B.ty.length, lat: 0, lane: 0, v: 0, vl: 0, stun: 0 }))].filter(t => !seen.has(t.ty.name) && seen.add(t.ty.name)).sort((p, q) => q.len - p.len),
    /** The roof of the covered bend over a place lat metres from its middle (PROF in js/districts/ramps.js) */
    roof = lat => {
      const x = abs(lat),
        P = [
          [0, 5.3],
          [M.HALF - 1.7, 5.2],
          [M.HALF - 0.5, 4.7],
          [M.HALF + 0.12, 3.9],
        ];
      for (let i = 0; i + 1 < P.length; i++) if (x <= P[i + 1][0]) return P[i][1] + ((P[i + 1][1] - P[i][1]) * (x - P[i][0])) / (P[i + 1][0] - P[i][0]);
      return 0;
    };
  for (const t of kinds) {
    // how tall it is: the body is one big mesh
    const g = t.o.group,
      [len, wid, off] = hullOf(t);
    let tall = 0;
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    g.updateMatrixWorld(true);
    g.traverse(o => {
      const P = o.geometry?.attributes.position;
      if (!P || o.isInstancedMesh || P.count < 2000) return;
      for (let i = 0; i < P.count; i++) tall = max(tall, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y);
    });
    let high = 0, // a corner over or under the road
      wall = -9, // a corner beyond the wall
      head = 0, // heading against the road
      room = 9, // under the roof
      places = 0,
      where = '';
    for (const X of N.RAMPS.filter(x => !x.far && !x.out))
      for (const R of X.roads) {
        C.put(R.di, R.len / 2, 0, 0, R.id);
        for (let u = X.exit ? -110 : R.u0; u <= (X.exit ? X.len + 2 : X.len + 100); u += 10) {
          const c = { t, X, u, v: 0, off: 0 },
            p = R_.where(c, u, {});
          if (!p || (!p.ring && (u < R.u0 || u > R.u0 + R.len))) continue; // only where this half of the road is
          t.yaw = 0;
          R_.pose(c, p, 0);
          g.updateMatrixWorld(true);
          places++;
          const path = p.ring ? X.ringPath : R.path,
            e = g.matrixWorld.elements,
            fx = -e[8],
            fz = -e[10],
            a = path.at(p.s).a;
          head = max(head, abs(Math.atan2(fx * cos(a) + fz * sin(a), fx * sin(a) - fz * cos(a))));
          for (const i of [-1, 1])
            for (const j of [-1, 1])
              for (const y of [0, tall]) {
                v.set((i * wid) / 2, y, -off + (j * len) / 2).applyMatrix4(g.matrixWorld);
                const q = M.project(path, v.x, v.z, p.s, 30, Q),
                  ry = path.y(min(path.len, max(0, q.s)));
                if (!y) {
                  // (the road goes on in the other world where this half of it ends)
                  if (q.s > 0 && q.s < path.len && abs(v.y - ry) > abs(high)) ((high = v.y - ry), (where = `${X.id} u ${u}`));
                  if (!p.ring) wall = max(wall, q.lat - R.half(q.s, 1), -q.lat - R.half(q.s, -1));
                } else if (!p.ring && u > X.cover[0] && u < X.cover[1]) room = min(room, roof(q.lat) - (v.y - ry));
              }
        }
      }
    g.visible = false;
    // lorries and buses do not take slip roads (`leaveRing` and `rise` in js/onramps.js): for them these are only figures
    const takes = t.len < 7,
      ok = !takes || (abs(high) < 0.12 && wall < 0 && head < 0.01 && room > 0.3);
    if (!ok) bad++;
    out.push(
      `${ok ? 'ok  ' : 'FAIL'} ${t.ty.name} (${len} x ${wid} x ${tall.toFixed(2)} m${takes ? '' : ', takes no slip road'}), ${places} places: a corner at most ` +
        `${abs(high).toFixed(2)} m ${high < 0 ? 'under' : 'over'} the road (${where}), ${wall < 0 ? `${(-wall).toFixed(2)} m inside` : `${wall.toFixed(2)} m through`} the walls, ` +
        `${room.toFixed(2)} m under the roof, heading ${((head * 180) / PI).toFixed(2)} degrees off`,
    );
  }
  C.leaveMode();
}
return out.join('\n') + (bad ? `\n${bad} FAILED` : '\nall good');
