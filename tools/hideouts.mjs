// Hiding places and things that fall, in Node: node tools/hideouts.mjs. Exits with 1 when something is wrong.
//   data      twelve and eight, inside their roads, clear of tunnels, crossings and slip roads, 30 m clear of everything else at a kerb
//   walls     every car driven in at both ends, stopped out of sight and driven out again; into the walls at every angle: never through
//   falls     what is hit and what is not, who is under it, the way past, what the traffic does about it
//   save      only once there is something in it, broken ones, both ways through Career
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: k => delete store[k] };
const H = await import('../js/hideouts.js'),
  N = await import('../js/net.js'),
  { HULL } = await import('../js/crash.js'),
  { Body } = await import('../js/drive.js'),
  { Career, EVENTS, SHOPS, TRAPS, specOf } = await import('../js/career.js'),
  { reads } = await import('../js/readable.js'),
  { BUY_IDS } = await import('../js/carlist.js');
const { ROAD, RING, RAMPS } = N,
  { abs, max, min, PI, hypot } = Math;
let bad = 0,
  n = 0;
const ok = (v, what) => (n++, v || (bad++, console.log('WRONG ' + what)));

// ---------- data
ok(H.PLACES.length === 12 && H.THINGS.length === 8, 'twelve places, eight things');
const both = [...H.PLACES, ...H.THINGS];
ok(new Set(both.map(p => p.id)).size === 20, 'an id twice');
const F = await import('../js/finds.js'),
  S = await import('../js/stash.js'),
  T = await import('../js/taxi.js'),
  L = await import('../js/legend.js'),
  K = await import('../js/cats.js'),
  Z = await import('../js/zones.js'),
  W = await import('../js/wanted.js'),
  G = await import('../js/garageroad.js');
const others = [
  ...[...EVENTS, ...SHOPS, ...TRAPS].map(o => ({ road: o.road || RING[o.di], s: o.s, id: o.id })),
  ...F.FINDS.map(f => ({ ...f.place, id: f.id })),
  ...S.HOT.map(f => ({ ...f.place, id: f.id })),
  ...T.PLACES,
  ...K.CATS.map(c => ({ ...c, id: 'cat ' + c.id })),
  ...W.BOXES,
  { ...L.HOME, id: 'legend' },
  { ...G.DOOR, id: 'the door' },
  { road: 'roppongi', s: 1585, id: 'the school' },
...Z.ZONES.flatMap(z => {
    const road = z.road || RING[z.di];
    return [
      { road, s: z.s0, id: z.id },
      { road: z.to || road, s: z.s1, id: z.id + ' end' },
    ];
  }),
];
let least = 1e9,
  who = '';
for (const p of both) {
  const R = ROAD[p.road],
    long = 'deep' in p ? H.LONG : p.len / 2;
  ok(p.s - long > (R.path.open ? 0 : 330) && p.s + long < R.len - (R.path.open ? 0 : 330), `${p.id}: in a tunnel or off the end`);
  for (const o of [...others, ...both])
    if (o !== p && o.road === p.road && o.s != null) {
      const d = abs(o.s - p.s);
      if (d < least) ((least = d), (who = `${p.id} and ${o.id}`));
      ok(d >= 30, `${p.id}: ${d.toFixed(0)} m from ${o.id}`);
    }
  for (const c of R.cross) ok(abs(c.s - p.s) > long + 14, `${p.id}: at the crossing with ${c.road}`);
  for (const X of RAMPS) if (X.ring === p.road) ok(p.s + long < min(X.z0, X.n) - 5 || p.s - long > max(X.z0, X.n) + 5, `${p.id}: on the slip road ${X.id}`);
}
console.log(`20 places, the nearest thing ${least.toFixed(0)} m off (${who})`);

// ---------- walls
const car = id => {
    const [l, w, off = 0] = HULL[id],
      b = new Body(specOf(id, {}), w, l);
    b.off = off;
    return b;
  },
  ids = Object.keys(HULL).filter(id => BUY_IDS.includes(id) || ['royale'].includes(id));
const corners = b => {
  const out = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const a = (x * b.length) / 2 + (b.off || 0),
        c = (y * b.width) / 2;
      out.push([b.s + a * Math.cos(b.psi) - c * Math.sin(b.psi), b.lat + a * Math.sin(b.psi) + c * Math.cos(b.psi)]);
    }
  return out;
};
/** How deep a car sticks in anything solid of a place, metres */
const inWall = (P, b) => {
  const { from, to } = H.shape(P);
  let deep = 0;
  for (const [s, lat] of corners(b)) {
    const x = s - P.s,
      y = lat * P.side;
    deep = max(deep, y - H.width(P, x), abs(x) < H.SCREEN && y > from && y < to ? min(y - from, to - y, H.SCREEN - abs(x)) : 0);
  }
  return deep;
};
let room = 1e9,
  worst = 0,
  times = [];
for (const P of H.PLACES) {
  const { half, to } = H.shape(P);
  for (const id of ids) {
    const free = P.deep - to - HULL[id][1];
    room = min(room, free);
    ok(free > 0.35, `${P.id}: ${id} has ${free.toFixed(2)} m to spare`);
  }
  // in at both ends, on the brakes, out at the other
  for (const id of ['mame', 'tsubame', 'tempesta', 'yadokari'])
    for (const dir of [1, -1]) {
      const b = car(id),
        env = { half: 1e9, curve: () => 0, wet: 0, slope: 0, flow: 0, draft: 0 },
        mid = ((to + P.deep) / 2) * P.side;
      b.place(P.s - dir * 60, P.side * 5.2, 13, dir > 0 ? 0 : PI);
      let t = 0,
        hid = 0,
        hits = 0,
        out = false;
      while (t < 40 && !out) {
        const x = (b.s - P.s) * dir,
          go = hid > 1.5,
          ahead = x + 5.5 + b.speed * 0.25,
          k = x < -H.LONG - 2 && ahead < -H.LONG ? 5.2 : ahead < -H.FULL - 3 ? 5.2 + ((abs(mid) - 5.2) * (ahead + H.LONG)) / (H.LONG - H.FULL - 3) : ahead < H.FULL + 4 ? abs(mid) : max(5, abs(mid) - (ahead - H.FULL - 4) * 0.55),
          to_ = P.side * min(abs(mid), k),
          want = go ? 7 : x > -1.5 ? 0 : x > -40 ? 6.5 : 13,
          a = Math.atan2((to_ - b.lat) * dir, 5.5 + b.speed * 0.25),
          psi = dir > 0 ? b.psi : b.psi - PI,
          e = a - Math.atan2(Math.sin(psi), Math.cos(psi));
        const inp = { steer: max(-1, min(1, e * 2.6)), gas: b.speed < want ? 0.6 : 0, brake: b.speed > want + 0.4 ? 0.7 : 0, hand: 0, nos: 0 };
        for (let i = 0; i < 3; i++) {
          b.step(1 / 180, inp, env);
          const h = H.walls(b, P);
          if (h && h.v > 1) hits = max(hits, h.v);
        }
        worst = max(worst, inWall(P, b));
        t += 1 / 60;
        if (H.inside(P, b) === 2 && b.speed < H.STILL) hid += 1 / 60;
        if (go && x > H.LONG + 4) out = true;
      }
      ok(hid > 1.4 && out, `${P.id}: ${id} ${dir > 0 ? 'up' : 'down'} the road does not get in and out (${b.s - P.s | 0}, ${b.lat.toFixed(1)}, hidden ${hid.toFixed(1)} s)`);
      ok(hits < 3, `${P.id}: ${id} hits something at ${hits.toFixed(1)} m/s on the way`);
      times.push(t);
    }
  // thrown at it from every side
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    const b = car(ids[i % ids.length]),
      env = { half: 1e9, curve: () => 0, wet: 0, slope: 0, flow: 0, draft: 0 };
    b.place(P.s + (rnd() - 0.5) * 60, P.side * (rnd() * 12 - 6), 4 + rnd() * 40, rnd() * 2 * PI);
    H.walls(b, P);
    H.walls(b, P);
    let deep = 0;
    for (let k = 0; k < 400; k++) {
      b.step(0.005, { steer: rnd() * 2 - 1, gas: 1, brake: 0, hand: 0, nos: 0 }, env);
      if (abs(b.s - P.s) > H.LONG + 3) break;
      H.walls(b, P);
      deep = max(deep, inWall(P, b));
    }
    worst = max(worst, deep);
    ok(deep < 0.45 && Number.isFinite(b.s + b.lat + b.u), `${P.id}: ${deep.toFixed(2)} m into a wall`);
    ok(b.lat * P.side < P.deep && b.lat * P.side > -half, `${P.id}: through a wall`);
  }
}
console.log(`walls: least room beside a car behind the screen ${room.toFixed(2)} m, deepest in a wall ${worst.toFixed(2)} m, in and out in ${min(...times).toFixed(0)} to ${max(...times).toFixed(0)} s`);

// ---------- falls
for (const X of H.THINGS) {
  const g = H.ground(X),
    e = H.edge(X.road),
    b = car('tsubame');
  b.place(X.s, X.side * 5.4, 20, 0);
  ok(!H.clips(X, b, 20), `${X.id}: brought down from the lane`);
  b.place(X.s, X.side * (e - b.width / 2 - 0.05), 20, 0);
  ok(H.clips(X, b, 20), `${X.id}: missed from along the kerb`);
  ok(!H.clips(X, b, H.HIT - 0.5), `${X.id}: falls at a touch`);
  b.place(X.s, -X.side * (e - b.width / 2 - 0.05), 20, 0);
  ok(!H.clips(X, b, 20), `${X.id}: brought down from the other side`);
  for (const dir of [1, -1]) {
    ok(H.under(X, X.s - dir * 30, X.s, dir) && !H.under(X, X.s - dir * 60, X.s, dir) && !H.under(X, X.s + dir * 20, X.s, dir), `${X.id}: who is under it`);
  }
  // the way past: every car, straight down the middle of what is left
  const inner = g.lat * X.side - g.hw,
    gap = inner + e;
  ok(gap > 8, `${X.id}: only ${gap.toFixed(1)} m left`);
  for (const id of ids) {
    const c = car(id);
    c.place(X.s, (-X.side * (e - inner)) / 2, 20, 0);
    ok(!H.solid(c, g.s, g.lat, g.hl, g.hw), `${X.id}: ${id} does not fit past`);
    c.place(X.s - g.hl - 6, X.side * 4, 30, 0);
    let v = 0;
    for (let i = 0; i < 60; i++) {
      c.s += c.u * 0.005;
      const h = H.solid(c, g.s, g.lat, g.hl, g.hw);
      if (h) v = max(v, h.v);
    }
    ok(v > 10 && c.s < X.s, `${X.id}: ${id} goes through it`);
  }
  // the traffic: a queue of cars and a lorry in both lanes, both ways, through one line without touching it, the kerb or each other
  for (const dir of [1, -1]) {
    const own = dir * -1 === X.side, // on the left: lanes at -dir
      cars = [];
    for (let i = 0; i < 10; i++) {
      const lane = (i % 2 ? -5.4 : -2.1) * dir,
        len = i % 5 === 3 ? 9 : 4.3;
      cars.push({ on: true, s: X.s - dir * (70 + (i >> 1) * 17 + (i % 2) * 3), lat: lane, lane, dir, len, wid: len > 5 ? 2.3 : 1.75, v: 13 * dir, vl: 0, own: 13 });
    }
    const out = {};
    let t = 0,
      close = 1e9,
      side = 1e9;
    for (; t < 90 && cars.some(c => (c.s - X.s) * dir < 20); t += 1 / 30) {
      for (const c of cars) {
        let want = c.own,
          aside = 0;
        for (const o of cars) {
          if (o === c || abs(o.lat - c.lat) > 1.9) continue;
          const q = (o.s - c.s) * dir - (o.len + c.len) / 2;
          if (q > -1 && q < 8 + abs(c.v) * 0.7) want = min(want, max(0, o.v * dir + (q - 5) * 0.5));
        }
        const r = H.round(X, c, cars, out);
        if (r) {
          aside = r.aside;
          want = min(want, r.want);
        }
        const sp = c.v * dir;
        c.v += max(-9 / 30, min(3 / 30, want - sp)) * dir;
        c.vl += (max(-2.4, min(2.4, (c.lane - Math.sign(c.lane) * aside - c.lat) * 1.6)) - c.vl) * (1 - Math.exp(-5 / 30));
        c.lat += c.vl / 30;
        c.s += c.v / 30;
        if (abs(c.s - g.s) < g.hl + c.len / 2) close = min(close, abs(c.lat - g.lat) - g.hw - c.wid / 2);
        side = min(side, e - abs(c.lat) - c.wid / 2);
        for (const o of cars) if (o !== c && abs(o.s - c.s) < (o.len + c.len) / 2 - 0.2 && abs(o.lat - c.lat) < (o.wid + c.wid) / 2 - 0.1) cars.crash = true;
      }
    }
    ok(t < 89, `${X.id}: the traffic does not get past, ${own ? 'its own side' : 'the other side'}`);
    ok(close > 0.05, `${X.id}: traffic in it by ${(-close).toFixed(2)} m, ${own ? 'its own side' : 'the other side'}`);
    ok(side > -0.05, `${X.id}: traffic over the kerb by ${(-side).toFixed(2)} m`);
    ok(!cars.crash, `${X.id}: two of the traffic in each other, ${own ? 'its own side' : 'the other side'}`);
  }
}

// ---------- save
const c = new Career();
ok(!('hideouts' in c.state), 'an empty save has the field');
ok(!H.use(c.state, 'nowhere') && !('hideouts' in c.state), 'a place that is none');
ok(H.use(c.state, 'wash') && !H.use(c.state, 'wash') && H.has(c.state, 'wash'), 'used once');
H.use(c.state, 'site');
const back = new Career(JSON.parse(JSON.stringify(c.state)));
ok(JSON.stringify(back.state.hideouts) === '["site","wash"]', 'kept through a save: ' + JSON.stringify(back.state.hideouts));
ok(reads(JSON.parse(JSON.stringify(c.state))), 'this copy reads its own save');
ok(H.onMap(c.state).length === 2 && H.onMap(c.state).every(p => Number.isFinite(p.x + p.y)) && !H.onMap(new Career().state).length, 'on the map');
for (const x of [null, 0, 'wash', {}, [], ['x', 4, null], NaN]) ok(H.clean(x) === null, 'broken: ' + JSON.stringify(x));
ok(JSON.stringify(H.clean(['x', 'wash', 'wash'])) === '["wash"]', 'half broken');
console.log(bad ? `${bad} of ${n} WRONG` : `${n} checks, all right`);
process.exit(bad ? 1 : 0);
