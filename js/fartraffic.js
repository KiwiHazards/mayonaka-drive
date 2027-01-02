// Cars on a road of the big map (js/farroad.js): any number of lanes each way, hills, both directions. The fast lane is the one
// by the centre line; a driver held up moves over to pass and back to the kerb side when it is clear.
// The same fields as the traffic everywhere else, so cars come through a tunnel from the ring and go back, and Rewind keeps them.
import { NEAR } from './chains.js';
import { clamp, lean } from './kit.js';
import { hull, box } from './crash.js';
import { ROAD } from './net.js';
import { farOf, homeRoad } from './places.js';
import { LANE, FIRST } from './farroad.js';
import { crowd, release, roomy, share } from './gigtraffic.js';

const sgn = x => (x < 0 ? -1 : 1),
  END = 150; // metres before a shut end where the last drivers pull over
export function farTraffic(camp, dt) {
  const { traffic, P, S } = camp.E,
    far = farOf(S.di),
    { path } = far,
    R = ROAD[homeRoad(S.di)],
    away = camp.ramps.ghost() || (camp.far?.spur && camp.far.ghost(camp.body)), // the player is on a slip road beside it: the others see him far to the side
    b = away || camp.body,
    face = Math.cos(b.psi) < 0 ? -1 : 1,
    dens =
      camp.mode === 'show' || far.quiet
        ? 0
        : camp.ev
          ? (camp.ev.traffic ?? 0.5)
          : (share(camp) ?? camp.nights.dens) * 0.85 * (far.thin ?? 1),
    max = Math.round(traffic.length * (camp.house?.busy(dens) ?? dens)),
    lo = (far.from ?? 0) + 6,
    till = far.till ?? far.stop?.() ?? null, // a wall at the far end, or blocks there in an event
    hi = (till ?? R.len + 4) - 6;
  let n = 0;
  far.tick?.(camp, dt, traffic); // what moves by itself on this road (the level crossing in the Tama valley)
  const index = t => clamp(Math.round((Math.abs(t.lane) - FIRST) / LANE), 0, far.lanes(t.s) - 1),
    big = t => t.len > 6, // lorries and buses keep to the kerb lane
    gate = s => far.blocks.some(k => k[1] - k[0] < 60 && s > k[0] - 90 && s < k[1] + 40); // between a toll gate's islands nobody changes lanes
  // a house night has its own patterns where the road is wide enough (js/gigtraffic.js)
  const night = share(camp) != null && !far.quiet && roomy(far, b.s + face * 200);
  if (night) {
    const clear = (s, lat) =>
      roomy(far, s) &&
      !gate(s) &&
      (till == null || s < hi - END - 60) &&
      (far.from == null || s > lo + END + 60) &&
      !traffic.some(o => o.on && (Math.abs(o.lat - lat) < 1.8 || Math.abs(o.lane - lat) < 1.8) && Math.abs(o.s - s) < 34);
    crowd(camp, dt, { b, face, road: R.id, lo, hi, pace: 20 * (far.calm ?? 1), clear });
  }
  for (const t of traffic) if (t.on) n++;
  for (const t of traffic) {
    if (!t.on) {
      if (night || t.taken || camp.mode === 'grid' || n >= max || Math.random() > dt * 2.6) continue;
      camp.mix.wear(t, R.id);
      const dir = Math.random() < 0.5 ? 1 : -1,
        own = ((t.ty.kmh[0] + Math.random() * (t.ty.kmh[1] - t.ty.kmh[0])) / 3.6) * 1.35 * (far.calm ?? 1),
        slow = dir !== face || own < b.speed + 1,
        s = b.s + face * (slow ? 190 + Math.random() * 260 : -70 - Math.random() * 60),
        lanes = far.lanes(s),
        // the quick ones nearer the middle
        li = big(t) ? lanes - 1 : clamp(Math.floor((1 - (own - 16) / 14) * lanes + Math.random() - 0.5), 0, lanes - 1),
        lat = -dir * far.laneAt(li);
      let taken = s < lo + (dir > 0 ? 40 : END + 60) || s > hi - (dir > 0 && till != null ? END + 60 : 6);
      for (const o of traffic)
        if (o.on && (Math.abs(o.lat - lat) < 1.8 || Math.abs(o.lane - lat) < 1.8) && Math.abs(o.s - s) < 34) taken = true;
      if (taken) {
        camp.mix.bare(t);
        continue;
      }
      Object.assign(t, {
        on: true,
        road: R.id,
        s,
        lat,
        lane: lat,
        own,
        v: own * dir,
        vl: 0,
        dir,
        brake: 0,
        ...hull(t),
        mass: t.ty.mass || (t.len > 8 ? 9500 : t.len > 6 ? 5200 : t.len < 3.6 ? 850 : 1350),
        yaw: 0,
        stun: 0,
        spin: 0,
        side: 0,
        mad: 0,
        jam: 0,
      });
      t.o.group.visible = true;
      n++;
    }
    if (!t.body) Object.assign(t, hull(t)); // came through the tunnel
    t.own ||= Math.abs(t.v) || 22;
    const { dir } = t,
      lanes = far.lanes(t.s),
      wall = dir < 0 ? far.from : till, // the road ends in one this way, or goes on
      stop = wall != null && (wall - t.s) * dir < END; // nowhere to go on: over to the kerb and wait
    let li = index(t),
      want = Math.min(t.own, far.most ?? 1e9),
      held = false;
    // somebody ahead, where this car is or where it is moving over to: slow down in time, however much faster it is
    const look = (s, lat, v, len, aim = lat) => {
      if (Math.abs(lat - t.lat) > 1.9 && Math.abs(lat - t.lane) > 1.9 && Math.abs(aim - t.lane) > 1.9) return 0;
      const gap = (s - t.s) * dir - (len + t.len) / 2,
        closing = Math.max(0, t.v * dir - v * dir);
      // (whoever is ahead by its middle counts, so that two cars that have met part again)
      if ((s - t.s) * dir > 0.01 && gap < 8 + Math.abs(t.v) * 0.9 + (closing * closing) / 9) {
        // (from far off no faster than a calm stop behind them takes: half the brakes these cars have)
        want = Math.min(want, Math.max(0, v * dir + Math.min((gap - 6) * 0.5, Math.sqrt(9 * Math.max(0, gap - 6)))));
        return 1;
      }
      return 0;
    };
    /** Is the lane at lateral `to` free of everybody from `back` metres behind to `on` ahead, and is nobody on the way into it? */
    const free = (to, back, on) => {
      const room = (s, lat, len) => Math.abs(lat - to) < 2.2 && (s - t.s) * dir > -back - len && (s - t.s) * dir < on + len;
      for (const o of traffic) if (o !== t && o.on && (room(o.s, o.lat, o.len) || room(o.s, o.lane, o.len))) return false;
      return !room(b.s, b.lat, b.length);
    };
    for (const o of traffic) if (o !== t && o.on && look(o.s, o.lat, o.v, o.len, o.lane) && o.v * dir < t.own - 2) held = true;
    const mine = look(b.s, b.lat, b.along(), b.length);
    if (mine && dir * b.along() < -6 && !t.mad) {
      t.mad = 1;
      P.horn?.();
    }
    if (mine && b.along() * dir < t.own - 2) held = true;
    // nose to nose: after a moment the other driver waits, so that there is time to back off and go round
    t.jam = mine && Math.abs(t.v) < 0.6 ? (t.jam || 0) + dt : Math.max(0, Math.min(t.jam || 0, 9) - dt);
    if (t.jam > 3) want = 0;
    const line = far.halt?.(t); // a bar across the road
    if (line != null) want = Math.min(want, Math.sqrt(7 * line));
    const soon = far.lanes(t.s + dir * 260); // fewer lanes ahead: out of the one that ends as soon as there is room
    const keeps = camp.flow?.on && (t.s - b.s) * face > -20 && (t.s - b.s) * face < 320 && li < soon; // ahead of somebody in flow state they hold their lane
    if (t.hold != null && (stop || gate(t.s) || !roomy(far, t.s))) release(t); // no room for its pattern any more
    if (t.hold == null && !(t.stun > 0) && !stop && !gate(t.s) && !keeps) {
      if (li > soon - 1) {
        if (free(-dir * far.laneAt(li - 1), 16, 24 + Math.abs(t.v) * 0.6)) li--;
        else {
          // no room yet: slower, and at the last no further than where the lane ends
          const near = k => far.lanes(t.s + dir * k) < li + 1;
          want = Math.min(want, near(40) ? 0 : near(110) ? 5 : t.own * 0.55);
        }
      } else if (big(t)) li += li < soon - 1 && free(-dir * far.laneAt(li + 1), 30, 90 + Math.abs(t.v) * 2) ? 1 : 0;
      else if (held && li > 0 && free(-dir * far.laneAt(li - 1), 18, 30 + Math.abs(t.v))) li--;
      else if (!held && li < soon - 1 && free(-dir * far.laneAt(li + 1), 30, 90 + Math.abs(t.v) * 2)) li++;
    }
    t.lane = t.hold ?? -dir * far.laneAt(Math.min(li, lanes - 1));
    if (stop) {
      // over to the kerb where there is room beside, or wait in lane
      const kerb = -dir * (far.half(t.s) - 1.6);
      if (Math.abs(t.lat - kerb) < 1.2 || free(kerb, 14, 22)) t.lane = kerb;
      want = Math.min(want, Math.max(0, ((wall - t.s) * dir - 12 - (traffic.indexOf(t) % 6) * 9) * 0.4));
    }
    if (t.stun > 0) {
      t.stun -= dt;
      want = 0;
      t.yaw += t.spin * dt;
      t.spin *= Math.exp(-dt * 2.4);
    } else t.yaw *= Math.exp(-dt * 2);
    const sp = t.v * dir;
    t.brake = want < sp - 0.5 || (stop && sp < 0.3) ? 1 : 0;
    t.v += clamp(want - sp, -7 * dt, 2.2 * dt) * dir;
    const most = clamp(Math.abs(t.v) * 0.22, 0, 2.2);
    t.vl += ((t.stun > 0 ? 0 : clamp((t.lane - t.lat) * 1.2, -most, most)) - t.vl) * (1 - Math.exp(-dt * (t.stun > 0 ? 2.5 : 4)));
    const edge = far.half(t.s) - t.wid / 2,
      hold = lat => clamp(lat, -edge, edge);
    t.lat = hold(t.lat + t.vl * dt);
    t.s += (t.v * dt) / (1 - path.curve(t.s) * t.lat);
    const d = (t.s - b.s) * face;
    if (d < -150 || d > 480 || t.s < lo || t.s > hi) {
      camp.drop(t);
      n--;
      continue;
    }
    Object.assign(box, { s: t.s, lat: t.lat, v: t.v, vl: t.vl, r: 0, len: t.body, wid: t.wid, off: t.off * dir, mass: t.mass });
    box.psi = t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * dir;
    const hit = away ? 0 : camp.bump(box, dt);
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
      const near = gap < NEAR && dv > 12 && b.speed > 12;
      if (near)
        camp.feat(head ? 'Near miss, head-on' : 'Near miss', Math.round((head ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 'near');
      camp.moves.pass(sgn(t.lat - b.lat) * (b.along() < 0 ? -1 : 1), gap, head, near);
      t.side = sgn(rel);
    } else if (!t.side) t.side = sgn(rel);
    farPose(camp, t, dt, path);
  }
}
/** Stand a car on the road, along its slope */
export function farPose(camp, t, dt, path) {
  const g = t.o.group,
    p = path.at(t.s),
    { S } = camp.E,
    turn = (t.dir < 0 ? Math.PI : 0) + t.yaw + Math.atan2(t.vl, Math.max(6, Math.abs(t.v))) * t.dir;
  g.position.set(p.x + Math.cos(p.a) * t.lat, p.y, p.z + Math.sin(p.a) * t.lat);
  g.rotation.set(0, -p.a - turn, 0);
  lean(g, path, t.s, t.lat, turn);
  const indicator = t.stun > 0 && Math.abs(t.v) < 1.5 ? 2 : 0; // hazard lights: hit hard and stopped
  t.o.update({ dt, speed: Math.abs(t.v), brake: t.brake, t: S.t, rain: S.rain, indicator });
}
