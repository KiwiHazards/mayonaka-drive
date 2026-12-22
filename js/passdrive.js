// Cars on the mountain pass: a few late travellers, one lane each way, slowing for every bend. The rival of a duel there is at the end.
import { clamp, lean } from './kit.js';
import { hull, box } from './crash.js';
import { path, half, lane, PLACE } from './passroad.js';

const SLOW = { 'City bus': 0.55, 'Kei van': 1, Taxi: 1, Saloon: 1 }, // who drives here this late, and how lively
  sgn = x => (x < 0 ? -1 : 1),
  [PARK, END] = PLACE.park;
/** How fast an ordinary driver takes the road just ahead of s */
function bend(s, dir, grip) {
  let v = 99;
  for (let d = 0; d <= 36; d += 9) {
    const k = Math.abs(path.curve(s + d * dir));
    if (k > 0.002) v = Math.min(v, Math.sqrt((grip * grip) / k + 2 * 1.6 * d));
  }
  return v;
}
const apart = (s, q) => {
  const a = path.at(s),
    b = path.at(q);
  return Math.hypot(a.x - b.x, a.z - b.z);
};
function spawn(t, camp, traffic, face) {
  const b = camp.body,
    dir = Math.random() < 0.5 ? face : -face,
    own = ((t.ty.kmh[0] + Math.random() * (t.ty.kmh[1] - t.ty.kmh[0])) / 3.6) * 0.95,
    slow = dir !== face || own < b.speed + 1,
    s = b.s + face * (slow ? 170 + Math.random() * 230 : -90 - Math.random() * 60);
  // the road doubles back on itself: far along it can still be in plain sight
  if (s < 6 || s > END - 60 || apart(s, b.s) < 85 || traffic.some(o => o.on && Math.abs(o.s - s) < 45)) return false;
  const lat = -dir * lane(s);
  Object.assign(t, {
    on: true,
    road: 'pass',
    s,
    lat,
    lane: lat,
    own,
    v: Math.min(own, bend(s, dir, 1.7)) * dir,
    vl: 0,
    dir,
    brake: 0,
    ...hull(t),
    mass: t.len > 8 ? 9500 : t.len > 6 ? 5200 : t.len < 3.6 ? 850 : 1350,
    yaw: 0,
    stun: 0,
    spin: 0,
    side: 0,
    mad: 0,
  });
  t.o.group.visible = true;
  return true;
}
export function passTraffic(camp, dt) {
  const { traffic, P } = camp.E,
    b = camp.body,
    face = Math.cos(b.psi) < 0 ? -1 : 1,
    dens = camp.mode === 'show' ? 0 : camp.ev ? (camp.ev.traffic ?? 0.2) : 0.25,
    max = Math.round(traffic.length * dens);
  let n = traffic.filter(t => t.on).length;
  for (const t of traffic) {
    if (!t.on) {
      const own = SLOW[t.ty.name];
      if (camp.mode === 'grid' || n >= max || !own || Math.random() > dt * 1.5 * own || !spawn(t, camp, traffic, face)) continue;
      n++;
    }
    if (!t.body) Object.assign(t, hull(t)); // came through the tunnel
    const { dir } = t,
      park = dir > 0 && t.s > PARK + 24; // a driver who has come this far stops to look at the city
    let want = Math.min(t.own, bend(t.s, dir, (SLOW[t.ty.name] ?? 0.8) < 0.8 ? 1.3 : 1.8));
    const look = (s, lat, v, len) => {
      if (Math.abs(lat - t.lat) > 1.9) return;
      const gap = (s - t.s) * dir - (len + t.len) / 2;
      if (gap > -1 && gap < 8 + Math.abs(t.v) * 0.8) {
        want = Math.min(want, Math.max(0, v * dir + (gap - 5) * 0.5));
        return true;
      }
    };
    for (const o of traffic) if (o !== t && o.on) look(o.s, o.lat, o.v, o.len);
    for (const r of camp.rivals) look(r.s, r.lat, r.vs, r.len);
    const mine = look(b.s, b.lat, b.along(), b.length);
    if (mine && dir * b.along() < -6 && !t.mad) {
      t.mad = 1;
      P.horn?.();
    }
    t.lane = -dir * lane(t.s) - dir * (mine && dir * b.along() < 4 ? 0.8 : 0); // oncoming drivers edge towards the rail
    if (park) {
      t.lane = -11.5;
      want = Math.min(want, Math.max(0, (END - 14 - (traffic.indexOf(t) % 7) * 9 - t.s) * 0.35));
    }
    if (t.stun > 0) {
      t.stun -= dt;
      want = 0;
      t.yaw += t.spin * dt;
      t.spin *= Math.exp(-dt * 2.4);
    } else t.yaw *= Math.exp(-dt * 2);
    const sp = t.v * dir;
    t.brake = want < sp - 0.5 || (park && sp < 0.3) ? 1 : 0;
    t.v += clamp(want - sp, -7 * dt, 2.4 * dt) * dir;
    const most = clamp(Math.abs(t.v) * 0.3, 0, 2.4);
    t.vl += ((t.stun > 0 ? 0 : clamp((t.lane - t.lat) * 1.6, -most, most)) - t.vl) * (1 - Math.exp(-dt * (t.stun > 0 ? 2.5 : 5)));
    const rail = side => half(t.s, side) - t.wid / 2,
      hold = lat => clamp(lat, -rail(-1), rail(1));
    t.lat = hold(t.lat + t.vl * dt);
    t.s += (t.v * dt) / (1 - path.curve(t.s) * t.lat);
    const d = (t.s - b.s) * face;
    if (((d < -130 || d > 430) && apart(t.s, b.s) > 85) || t.s < 2 || t.s > END) {
      camp.drop(t);
      n--;
      continue;
    }
    Object.assign(box, { s: t.s, lat: t.lat, v: t.v, vl: t.vl, r: 0, len: t.body, wid: t.wid, off: t.off * dir, mass: t.mass });
    box.psi = t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * dir;
    const hit = camp.bump(box, dt);
    t.s = box.s;
    t.lat = hold(box.lat);
    t.v = box.v;
    t.vl = box.vl;
    if (hit > 2.5) {
      t.stun = 2.2 + Math.random() * 2;
      t.spin = box.r;
      t.side = 9;
    }
    const rel = t.s - b.s,
      gap = Math.abs(t.lat - b.lat) - (t.wid + b.width) / 2;
    if (t.side && t.side !== 9 && sgn(rel) !== t.side && hit === 0) {
      const dv = Math.abs(b.along() - t.v),
        head = t.dir * b.along() < 0;
      P.whoosh?.(clamp((t.lat - b.lat) * 0.3, -0.9, 0.9), clamp(dv / 55, 0.3, 1));
      if (gap < 1.15 && dv > 12 && b.speed > 12)
        camp.feat(head ? 'Near miss, head-on' : 'Near miss', Math.round((head ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 'near');
      t.side = sgn(rel);
    } else if (!t.side) t.side = sgn(rel);
    passPose(camp, t, dt);
  }
}
export function passPose(camp, t, dt) {
  const g = t.o.group,
    p = path.at(t.s),
    { S } = camp.E;
  g.position.set(p.x + Math.cos(p.a) * t.lat, p.y, p.z + Math.sin(p.a) * t.lat);
  g.rotation.set(0, -p.a + (t.dir < 0 ? Math.PI : 0) - t.yaw - Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * t.dir, 0);
  lean(g, path, t.s, t.lat, (t.dir < 0 ? Math.PI : 0) + t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * t.dir);
  t.o.update({ dt, speed: Math.abs(t.v), brake: t.brake, t: S.t, rain: S.rain });
}
