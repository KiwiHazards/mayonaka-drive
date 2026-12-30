// PORT=8123 node tools/page.mjs OUT page/mix.js ONLY=all MINUTES=2 SEED=1 NEW=1 : who is on the road in free roam (js/mix.js), a few minutes in each place.
// ONLY: some of ring, city, both (through the forks), pass, chuo, wangan, with a plus between them. The player drives with the traffic. Counted: how often each
// model came, cars in one another (nobody who has just been hit), a lorry or bus downtown, on the pass or out of the kerb lane, a scooter
// anywhere but downtown's streets, a car that was on the road twice, a slot that kept a body after it left. NEW=0: with the old thirteen
// alone, to compare.
const N = await import('./js/net.js'),
  PL = await import('./js/places.js'),
  X = await import('./js/mix.js'),
  { boxGap } = await import('./js/city.js'),
  { router } = await import('./tools/router.js'),
  want = 'ONLY'.split('+'),
  minutes = +'MINUTES' || 2;
let seed = +'SEED' || 1;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
await D.startCampaign();
for (let i = 0; i < 300 && !D.world[3]; i++) await new Promise(r => setTimeout(r, 100));
C.E.fade = f => f();
C.E.pop = () => {};
C.career.pickStarter('tsubame');
D.menu().close();
C.roam();
C.workshop.leave();
document.body.classList.remove('inshop');
S.run = true;
C.police.step = () => {};
C.legend.step = () => {};
C.save = () => {};
if ('NEW' === '0') C.mix.wear = () => {};
const b = C.body,
  { abs, min, max, cos, sin, sign, hypot, PI } = Math,
  own = C.read.bind(C),
  out = [];
let bad = 0;
const all = () => [...D.traffic(), ...C.ramps.cars.map(c => c.t)].filter(t => t.on && t.o.group.visible);
function check(st) {
  const T = all();
  st.n++;
  st.most = max(st.most, T.length);
  const seen = new Set();
  for (const t of T) {
    if (seen.has(t.o)) st.twice++;
    seen.add(t.o);
    const name = t.ty.name,
      road = S.di >= 3 && S.di !== 5 && t.road ? t.road : C.road,
      rule = X.RULES[name] || {};
    if (!st.met.has(t) || st.met.get(t) !== name) (st.met.set(t, name), (st.who[name] = (st.who[name] || 0) + 1));
    st.time[name] = (st.time[name] || 0) + 1;
    if (!X.allowed(name, road)) (st.wrong++, (st.where[`${name} on ${road}`] = 1));
    // the ring: lorries and buses in the kerb lane, but for a moment after a knock
    if (rule.heavy && S.di < 3 && abs(abs(t.lat) - 5.4) > 1.3 && !(t.stun > 0 || t.spin)) st.lane++;
    const F = PL.farOf(S.di);
    if (rule.heavy && F && !(t.stun > 0 || t.spin) && F.lanes(t.s) === F.lanes(t.s - 300 * t.dir) && F.lanes(t.s) === F.lanes(t.s + 300 * t.dir) && abs(abs(t.lat) - F.laneAt(F.lanes(t.s) - 1)) > 1.3)
      if (st.lane++ % 300 === 0 && st.notes.length < 8) st.notes.push(`${name} out of lane at ${road} ${t.s.toFixed(0)} dir ${t.dir}: lat ${t.lat.toFixed(1)}, lane ${t.lane.toFixed(1)}, ${F.lanes(t.s)} lanes, v ${t.v.toFixed(0)}`);
    if (rule.town && N.ROAD[road]?.gated) {
      const c = N.ROAD[road].cross;
      if (t.s < c[0].s - 25 || t.s > c[c.length - 1].s + 25) st.tunnel++;
    }
  }
  for (const t of D.traffic()) if (!t.on && t.guise && !t.taken) st.kept++;
  const at = T.map(t => {
    const g = t.o.group,
      h = -g.rotation.y,
      o = t.off || 0;
    return [g.position.x + sin(h) * o, g.position.z - cos(h) * o, h, (t.body || t.len) / 2, (t.wid || t.ty.width) / 2, g.position.y];
  });
  for (let i = 0; i < T.length; i++)
    for (let k = i + 1; k < T.length; k++) {
      const p = at[i],
        q = at[k];
      if (abs(p[0] - q[0]) > 13 || abs(p[1] - q[1]) > 13 || abs(p[5] - q[5]) > 2) continue;
      if ([T[i], T[k]].some(t => t.stun > 0 || t.spin || t.struck > 0)) continue;
      const gap = boxGap(p[0], p[1], p[2], p[3], p[4], q[0], q[1], q[2], q[3], q[4]);
      if (gap < -0.15) {
        if (!st.over++ || (st.over % 100 === 0 && st.notes.length < 6))
          st.notes.push(`${T[i].ty.name} in ${T[k].ty.name} on ${C.road} by ${(-gap).toFixed(2)} (s ${T[i].s.toFixed(0)} ${T[k].s.toFixed(0)}, lat ${T[i].lat.toFixed(1)} ${T[k].lat.toFixed(1)}, v ${T[i].v.toFixed(0)} ${T[k].v.toFixed(0)})`);
        if (T[i].guise || T[k].guise) st.mine++;
      }
    }
}
const blank = () => ({ n: 0, most: 0, who: {}, time: {}, met: new Map(), where: {}, notes: [], wrong: 0, lane: 0, tunnel: 0, twice: 0, kept: 0, over: 0, mine: 0, lost: 0, bumps: 0 });
let st = blank();
// a lorry in sight ahead that does not come through the tunnel with you
const follow = C.mix.follow.bind(C.mix);
C.mix.follow = (t, to) => {
  const ok = follow(t, to),
    d = (t.s - b.s) * (cos(b.psi) < 0 ? -1 : 1);
  if (!ok && d > 0 && d < 200) st.lost++;
  return ok;
};
const crash = C.crash.bind(C);
C.crash = (v, s, w, z) => {
  if (v > 2.6) st.bumps++;
  crash(v, s, w, z);
};
const say = (name, st) => {
  const sum = Object.values(st.time).reduce((a, x) => a + x, 0) || 1;
  bad += st.wrong + st.tunnel + st.twice + st.kept + st.mine;
  out.push(
    `${name}: ${(st.n / 3600).toFixed(1)} min, up to ${st.most} cars; in one another ${st.over} steps (${st.mine} with a new one), not allowed there ${st.wrong}, out of lane ${st.lane}, ` +
      `scooter in a tunnel ${st.tunnel}, twice ${st.twice}, kept ${st.kept}, gone at a fork in sight ${st.lost}, knocks ${st.bumps}\n   ` +
      Object.entries(st.time)
        .sort((a, z) => z[1] - a[1])
        .map(([k, v]) => `${k} ${Math.round((v / sum) * 100)}% (${st.who[k]})`)
        .join(', ') +
      [...Object.keys(st.where), ...st.notes].map(x => '\n   ' + x).join(''),
  );
};
/** Hold a lane behind whoever is ahead of it, at up to v0 */
const plain = (v0, dir) => () => {
  const F = PL.farOf(S.di),
    face = dir > 0 ? 0 : PI,
    lane = -dir * (F ? F.laneAt(max(0, F.lanes(b.s) - 2)) : S.di === 4 ? 2.1 : 2.1);
  let v = v0;
  for (const t of D.traffic()) {
    const g = (t.s - b.s) * dir - (t.len + b.length) / 2;
    if (t.on && abs(t.lat - b.lat) < 2.2 && g > -4 && g < 60) v = min(v, max(0, t.v * dir + (g - 12) * 0.5));
  }
  const e = Math.atan2(sin(b.psi - face), cos(b.psi - face)),
    k = C.path.curve(max(1, min(C.path.len - 1, b.s + dir * b.speed * 0.25)));
  return Object.assign(C.inp, { steer: max(-1, min(1, -e * 2.6 + (lane - b.lat) * dir * 0.2 + k * dir * (18 + b.speed * 0.9))), gas: b.speed < v ? 0.8 : 0, brake: b.speed > v + 1.5 ? 0.8 : 0, hand: 0, nos: 0, up: 0, down: 0 });
};
const loop = ['roppongi', 'shinjuku', 'bay'],
  streets = N.ROADS.filter(R => R.di === N.DOWN && !R.ramp).map(R => R.id);
function tour(name, roads, from) {
  st = blank();
  C.read = own;
  C.put(...from);
  const R = router(D, C, S, N, 25, true, 8, true);
  let i = 0,
    t = 0,
    to = null;
  const go = () => {
    const id = roads[i++ % roads.length],
      Q = N.ROAD[id],
      len = Q.ring ? C.paths[Q.di].len : Q.len,
      e = Q.gated || Q.ring ? 420 : 60;
    R.trip((to = { road: id, s: e + Math.random() * (len - 2 * e) }));
    t = 0;
  };
  go();
  step(minutes * 60, {}, () => {
    if (R.tick() > 12 || (t += 1 / 60) > 120 || (C.road === to.road && abs(b.s - to.s) < 12)) go();
    check(st);
  });
  C.read = own;
  say(name, st);
}
function straight(name, di, s, dir, v0) {
  st = blank();
  C.put(di, s, -dir * 2.1, v0 * 0.7);
  if (dir < 0) b.place(s, 2.1, v0 * 0.7, PI);
  C.read = plain(v0, dir);
  const end = C.path.len;
  let turned = 0;
  step(minutes * 60, {}, () => {
    if (S.di !== di || (dir > 0 && b.s > end - 260)) {
      turned++;
      C.put(di, s, -dir * 2.1, v0 * 0.7);
    }
    check(st);
  });
  C.read = own;
  say(name, st);
}
const todo = want[0] !== 'all' ? want : ['ring', 'city', 'both', 'pass', 'chuo', 'wangan'];
for (const p of todo) {
  if (p === 'ring') tour(p, loop, [0, 500, -2.1, 10]);
  if (p === 'city') tour(p, streets, [3, 380, -2.1, 5, 'showa']);
  if (p === 'both') tour(p, ['yasukuni', 'bay', 'showa', 'roppongi', 'hibiya', 'shinjuku'], [1, 1500, -2.1, 10]);
  if (p === 'pass') straight(p, 4, 330, 1, 13);
  if (p === 'chuo') straight(p, PL.PLACES.findIndex(q => q.roads?.[0] === 'chuodo'), 700, 1, 28);
  if (p === 'wangan') straight(p, PL.PLACES.findIndex(q => q.roads?.[0] === 'wangan'), 1300, 1, 30);
}
return out.join('\n') + `\n${bad} wrong`;
