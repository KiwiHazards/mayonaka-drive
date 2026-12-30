// An automatic driver that follows route() through real traffic, crossings and forks. Used by page/routes.js and page/runs.js.
// router(D, C, S, N, top, turnRound, corner, pass): takes over C.read. Call trip(goal) to set off; tick() once a step. top: its speed on the open road, m/s. pass: goes round slower cars. lane: metres left of the middle it keeps to.
export function router(D, C, S, N, top = 24, turnRound = true, corner = top > 24 ? 9 : 7.5, pass = false, lane = 2.1) {
const b = C.body,
  clamp = (x, a, c) => Math.max(a, Math.min(c, x)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
let line, goal, at, still = 0, back = 0;
const slow = top > 24 ? 5 : 1.6;
/** The route as places to aim for: {road, s, lat}. The lane is the kerb lane for a branch, else the inner one. */
function trip(to) {
  goal = to;
  const dir = Math.cos(b.psi) < 0 ? -1 : 1,
    r = N.route({ road: C.road, s: b.s, dir }, goal);
  if (!r) return false;
  // this driver cannot turn round in a street: a player would, so just turn it
  const back = Math.sign(r.legs[0].b - r.legs[0].a);
  if (turnRound && back && back !== dir) {
    b.place(b.s, -back * 2.1, 0, back > 0 ? 0 : Math.PI);
    C.sync(0);
  }
  line = [];
  let prev = null;
  r.legs.forEach((l, i) => {
    const d = Math.sign(l.b - l.a) || dir,
      q = r.legs[i + 1],
      gate = q && N.ROAD[l.road].gated && (l.b === N.ROAD[l.road].to || l.b === N.ROAD[l.road].from),
      lat = -d * (gate && N.exits(l.road, d)[1] === q.road ? 5.4 : lane),
      cut = 11,
      turned = prev && !prev.gate;
    if (turned) {
      // round the corner: from lane to lane, by way of the point where the two lanes meet
      const A = line[line.length - 1] || { x: C.path.pos(b.s, b.lat).x, z: C.path.pos(b.s, b.lat).z },
        z = xz(l.road, l.a + d * cut, lat),
        P = N.ROAD[prev.road].path.at(l0(prev)),
        K = Math.abs(Math.sin(P.a)) > 0.5 ? [z[0], A.z] : [A.x, z[1]];
      for (let u = 0.1; u < 1; u += 0.1) line.push({ road: u < 0.5 ? prev.road : l.road, turn: 1, x: A.x * (1 - u) ** 2 + K[0] * 2 * u * (1 - u) + z[0] * u * u, z: A.z * (1 - u) ** 2 + K[1] * 2 * u * (1 - u) + z[1] * u * u });
    }
    for (let s = l.a + (turned ? d * cut : 0); (l.b - s) * d > (q && !gate ? cut : 0); s += d * 3) {
      const [x, z] = xz(l.road, s, lat);
      line.push({ road: l.road, s, lat, x, z, gate: gate && (l.b - s) * d < 190 });
    }
    prev = { gate, road: l.road, b: l.b };
  });
  if (!line.length) line.push({ road: goal.road, s: goal.s, lat: -2.1 * dir, x: xz(goal.road, goal.s, -2.1 * dir)[0], z: xz(goal.road, goal.s, -2.1 * dir)[1] });
  at = 0;
  still = 0;
  return true;
}
const l0 = p => p.b;
const xz = (road, s, lat) => {
  const p = N.ROAD[road].path.pos(s, lat);
  return [p.x, p.z];
};
C.read = () => {
  const i = C.inp,
    me = C.path.pos(b.s, b.lat),
    h = C.path.at(b.s).a + b.psi;
  i.hand = i.nos = i.up = i.down = 0;
  if (!line) return Object.assign(i, { steer: 0, gas: 0, brake: 0 });
  // how far along the line are we (only places in this world can be compared)
  let best = 1e9;
  for (let k = at; k < Math.min(line.length, at + 30); k++) {
    if (N.ROAD[line[k].road].di !== S.di) break;
    if (N.ROAD[line[k].road].di < 3 && line[k].road !== C.road) break;
    const { x, z } = line[k],
      d = Math.hypot(x - me.x, z - me.z);
    if (d < best) {
      best = d;
      at = k;
    }
  }
  if (best > 60) {
    // through a tunnel: pick the line up on the new road
    const k = line.findIndex((q, k) => k > at && q.road === C.road && Math.abs(q.s - b.s) < 12);
    if (k > 0) at = k;
  }
  const n = Math.round(1 + b.speed * 0.2);
  let aim = line[Math.min(line.length - 1, at + n)],
    x,
    z;
  if (N.ROAD[aim.road].di !== S.di || (N.ROAD[aim.road].gated && aim.road !== C.road && N.exits(C.road, Math.cos(b.psi) < 0 ? -1 : 1).includes(aim.road))) {
    const d = Math.cos(b.psi) < 0 ? -1 : 1;
    [x, z] = (p => [p.x, p.z])(C.path.pos(b.s + d * n * 3, line[at].lat ?? b.lat));
  } else ({ x, z } = aim);
  let side = 0;
  if (pass && !line.slice(at, at + 12).some(q => q.turn || q.gate)) { // before a fork the lane says where you go
    // the first of these places across the road with nobody in it
    const busy = off => {
      let n = 0;
      for (const t of D.traffic())
        if (t.on) {
          const g = t.o.group.position,
            a = (g.x - me.x) * Math.sin(h) - (g.z - me.z) * Math.cos(h),
            l = (g.z - me.z) * Math.sin(h) + (g.x - me.x) * Math.cos(h);
          if (a > -5 && a < 14 + b.speed && Math.abs(l - off) < 2.1) n = Math.max(n, 60 - a);
        }
      return n;
    };
    if (busy(0)) {
      const face = Math.cos(b.psi) < 0 ? -1 : 1;
      let least = busy(0);
      for (const off of [3.3, -3.3, 6.6]) if (Math.abs(b.lat * face + off) < 6.3 && busy(off) < least - 5) ((least = busy(off)), (side = off));
      x += Math.cos(h) * side;
      z += Math.sin(h) * side;
    }
  }
  const e = wrap(Math.atan2(x - me.x, me.z - z) - h);
  // slow for a turn ahead, and for whatever stands in the way
  let v = top;
  for (let k = at; k < Math.min(line.length, at + 45); k++) if (line[k].turn) v = Math.min(v, Math.sqrt(corner * corner + 2 * slow * (k - at) * 3));
  if (Math.abs(e) > 0.5) v = Math.min(v, 7);
  const fx = Math.sin(h),
    fz = -Math.cos(h);
  for (const t of D.traffic())
    if (t.on) {
      const g = t.o.group.position,
        a = (g.x - me.x) * fx + (g.z - me.z) * fz,
        l = (g.z - me.z) * fx - (g.x - me.x) * fz;
      if (a > 0 && a < 10 + b.speed && Math.abs(l - side * 0.5) < 2.2 - Math.abs(side) * 0.15) v = Math.min(v, Math.max(0, (a - 8) * (top > 24 ? 1.2 : 0.8)));
    }
  i.steer = clamp(e * 2.6, -1, 1);
  i.gas = b.speed < v ? (top > 24 ? 1 : 0.7) : 0;
  i.brake = b.speed > v + 1.5 && b.u > 1 ? 0.8 : 0;
  // against a wall or a stopped car for long: back off, then try again, and at last put the car back on the road (R)
  if (still > 1.5 && v > 3 && back < -3) back = 1.6;
  if ((back -= 1 / 60) > 0) Object.assign(i, { gas: 0, brake: 0.8, steer: -i.steer });
  return i;
};

return { trip, tick: () => (still = b.speed < 1 ? still + 1 / 60 : 0), get still() { return still; }, reset: () => (still = back = 0) };
}
