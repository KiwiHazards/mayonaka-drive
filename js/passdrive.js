// Cars on the mountain pass: a few late travellers, one lane each way, slowing for every bend. The rival of a duel there comes after them.
import { NEAR } from './chains.js';
import { clamp, lean } from './kit.js';
import { HULL, hull, box } from './crash.js';
import { accel } from './drive.js';
import { path, half, lane, grade, PLACE } from './passroad.js';
import { farOf } from './places.js';
import { GUTTERS, at, seat } from './gutter.js';
import { share } from './gigtraffic.js';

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
    dir = !camp.ev && share(camp) == null && Math.random() < 0.5 ? face : -face, // against the clock, or on a house night, you only meet cars: nobody to be stuck behind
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
    jam: 0,
  });
  t.o.group.visible = true;
  return true;
}
export function passTraffic(camp, dt) {
  const { traffic, P } = camp.E,
    b = camp.body,
    face = Math.cos(b.psi) < 0 ? -1 : 1,
    dens = camp.mode === 'show' ? 0 : camp.ev ? (camp.ev.traffic ?? 0.2) : 0.25 * ((share(camp) ?? 0.8) / 0.8),
    max = Math.round(traffic.length * (camp.house?.busy(dens) ?? dens));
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
      if (Math.abs(lat - t.lat) > (park ? 2.6 : 1.9)) return;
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
    // nose to nose: after a moment the other driver waits, so that there is time to back off and go round
    t.jam = mine && Math.abs(t.v) < 0.6 ? (t.jam || 0) + dt : Math.max(0, Math.min(t.jam || 0, 9) - dt);
    if (t.jam > 3) want = 0;
    t.lane = -dir * lane(t.s) - dir * (mine && dir * b.along() < 4 ? 0.8 : 0); // oncoming drivers edge towards the rail
    if (park) {
      // over to the rail, but not into someone already there
      const beside = traffic.some(
        o => o !== t && o.on && o.lat < t.lat && t.lat - o.lat < 3 && Math.abs(o.s - t.s) < (o.len + t.len) / 2 + 1.5,
      );
      t.lane = beside ? t.lat : -11.5;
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
      const near = gap < NEAR && dv > 12 && b.speed > 12;
      if (near)
        camp.feat(head ? 'Near miss, head-on' : 'Near miss', Math.round((head ? 300 : 160) * clamp(dv / 30, 0.6, 2.2)), true, 'near');
      camp.moves.pass(sgn(t.lat - b.lat) * (b.along() < 0 ? -1 : 1), gap, head, near);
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

// ---------- a rival ----------
const STEP = 4;
/** The line through the bends: from the outside to the inside and out again, as far as the road and the car's width allow */
function lineOf({ path, half, N }) {
  const raw = [],
    out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const k = path.curve(i * STEP);
    raw.push(Math.abs(k) < 0.004 ? 0 : clamp(k * 70, -1, 1) * (half(i * STEP, k < 0 ? -1 : 1) - 1.7));
  }
  for (let i = 0; i < N; i++) {
    let m = 0,
      n = 0;
    for (let j = -4; j <= 4; j++)
      if (raw[i + j] != null) {
        const w = 5 - Math.abs(j);
        m += raw[i + j] * w;
        n += w;
      }
    out[i] = m / n;
  }
  return out;
}
/** A mountain road as the rival of a duel knows it. snow(s): how slippery it is there, over what the event says */
function hillRoad(path, half, grade, end, snow = () => 0) {
  const N = Math.ceil(path.len / STEP) + 1,
    H = { path, half, grade, end, snow, N, slot: s => clamp(Math.round(s / STEP), 0, N - 1) };
  H.line = lineOf(H);
  return H;
}
const THE_PASS = hillRoad(path, half, grade, END),
  others = new Map(); // the two-lane roads of the big map (`narrow` in js/farroad.js), each made for its first duel
/** Where that line lies across Tsukimi Pass at s */
export const lineAt = s => THE_PASS.line[THE_PASS.slot(s)];
/** The road of a duel in district di, or null where rivals drive another way */
export function duelRoad(di) {
  const far = farOf(di);
  if (!far?.narrow) return far ? null : THE_PASS;
  if (!others.has(di)) others.set(di, hillRoad(far.path, far.half, far.grade, far.len - 340, far.snow));
  return others.get(di);
}
/** Ready a rival, just made by the campaign, for this road */
export function passRival(r, ev, wet) {
  const { path, N, snow } = duelRoad(ev.di),
    dir = ev.dir || 1,
    dry = i => 1 - 0.2 * Math.max(wet, snow(i * STEP)),
    mu = r.spec.grip * 0.84 * r.skill * r.skill,
    stop = r.spec.brake * 9.81 * 0.72 * r.skill,
    top = r.spec.gears.at(-1);
  r.pull *= 0.9;
  r.prof = new Float32Array(N);
  for (let i = 0; i < N; i++)
    r.prof[i] = Math.min(top, Math.sqrt((mu * dry(i) * 9.81) / Math.max(1e-4, Math.abs(path.curve(i * STEP)) * 0.84)));
  for (let q = 1; q < N; q++) {
    const i = dir > 0 ? N - 1 - q : q, // braking for what comes next; the hill helps going up and pushes going down
      n = r.prof[i + dir];
    r.prof[i] = Math.min(r.prof[i], Math.sqrt(n * n + 2 * Math.max(2, stop * dry(i) + 9.81 * path.slope(i * STEP) * dir) * STEP));
  }
  Object.assign(r, { s: ev.s, dir, lat: 2.3 * dir, to: 2.3 * dir, vs: 0, gone: 0, slide: 0, tuck: 0 });
}
/** One step of a duel here: the clock, both cars' progress, and the other driver, who gives room but no presents */
export function passRace(camp, dt, run) {
  const { S, fx } = camp.E,
    b = camp.body,
    { ev } = camp,
    { path, half, grade, slot, line, end: last } = duelRoad(S.di),
    dir = ev.dir || 1,
    end = (ev.to.s - ev.s) * dir;
  camp.gone = (b.s - ev.s) * dir;
  camp.dist = end;
  camp.left = Math.max(0, end - camp.gone);
  camp.draft = 0;
  let ahead = 0;
  for (const r of camp.rivals) {
    const lead = r.gone - camp.gone; // + when the rival is in front
    if (lead > 0 && !r.nicked) ahead++;
    if (run && camp.time > r.react) {
      const ch = ev.chapter,
        band = clamp(1 - (lead - 8) * (0.0068 - 0.0004 * ch), 0.68 + 0.03 * ch, 1.05);
      let want = r.prof[slot(r.s + dir * r.v * 0.12)] * r.pace * band * (r.done ? 0.5 : 1),
        to = line[slot(r.s + dir * (3 + r.v * 0.35))];
      const rel = (b.s - r.s) * dir, // + when the player is in front
        long = (r.len + b.length) / 2,
        wide = (r.wid + b.width) / 2,
        room = side => half(r.s, side) - r.wid / 2 - 0.25;
      if (rel > -long - 1 && rel < 12 + r.v * 0.5) {
        // close: keep to one side of the player, whichever has space, or wait behind
        const left = b.lat - wide - 0.5,
          right = b.lat + wide + 0.5,
          canL = left > -room(-1),
          canR = right < room(1);
        const go = canL && canR ? (Math.abs(left - r.lat) < Math.abs(right - r.lat) ? -1 : 1) : canL ? -1 : canR ? 1 : 0;
        if (go) to = go < 0 ? Math.min(to, left) : Math.max(to, right);
        const clear = Math.abs(r.lat - b.lat) > wide + 0.15;
        if (!clear && rel > 0) want = Math.min(want, Math.max(0, b.along() * dir + (rel - long - 1.2) * 1.4));
      }
      if (camp.hot) [want, to] = camp.hot.field(r, want, to); // the police are in this one, and a second rival (js/passchase.js)
      if (r.harm) want *= r.harm.pace; // js/harm.js
      if (r.nicked) {
        // wrecked: to the edge, and there it stands
        want = Math.max(0, r.v - 5 * dt);
        to = -9 * dir;
      }
      r.to = clamp(to, -room(-1), room(1));
      const dv = want - r.v,
        hill = 9.81 * grade(r.s, r.lat) * dir,
        a =
          dv > 0
            ? Math.min(dv / dt, Math.max(0, accel(r.spec, r.v) * (r.harm?.pull ?? 1) - hill) * r.pull)
            : Math.max(dv / dt, -r.spec.brake * 9.81);
      r.brake = a < -2.5 ? 1 : 0;
      r.v = Math.max(0, r.v + a * dt);
      const vl = clamp((r.to - r.lat) * 1.8, -1, 1) * Math.min(r.v * 0.2, 4.6);
      r.vl += (vl - r.vl) * (1 - Math.exp(-dt * 6));
      const adrift = camp.takedown.adrift(r); // shoved: js/takedown.js
      if (adrift !== null) r.vl = adrift * dir;
      r.lat = clamp(r.lat + r.vl * dt, -room(-1), room(1));
      r.s = clamp(r.s + (dir * r.v * dt) / (1 - path.curve(r.s) * r.lat), 8, last - 3);
      r.vs = r.v * dir;
      if (r.gone >= end && !r.done) r.done = camp.time;
    }
    r.o.group.visible = true;
    const k = path.curve(r.s) * dir, // + = the bend goes to the driver's right
      yaw = Math.atan2(r.vl * dir, Math.max(r.v, 5)) + k * r.v * 0.05,
      hair = clamp((Math.abs(k) - 0.03) * 40, 0, 1) * clamp((r.v - 6) / 5, 0, 1); // round the hairpins with the tail out
    r.slide += (hair * Math.sign(k) * 0.42 - r.slide) * (1 - Math.exp(-dt * 4));
    r.psi += (yaw - r.psi) * (1 - Math.exp(-dt * 8));
    // Haruka's line: her inside wheels go into the drains. Only where she is seen and bumps: her progress is as it was
    const drain = r.r.id === 'haruka' ? GUTTERS[at(r.s)] : null,
      clear = Math.abs(r.s - b.s) > r.len + 3 || Math.abs(r.lat - b.lat) > 3,
      tuck =
        drain && clear && r.s > drain.from - 6 && r.s < drain.to - 2
          ? drain.side * clamp(drain.side * (seat(r.s, drain.side, r.wid) - r.lat), 0, 1.2)
          : 0;
    r.tuck += (tuck - r.tuck) * (1 - Math.exp(-dt * 5));
    const was = [r.s, r.lat + r.tuck];
    Object.assign(box, {
      s: r.s,
      lat: r.lat + r.tuck,
      psi: r.psi + r.slide,
      v: r.vs,
      vl: r.vl,
      r: 0,
      len: r.len,
      wid: r.wid,
      off: HULL[r.r.car][2] * dir,
      mass: r.mass,
    });
    if (camp.bump(box, dt, r) || box.s !== was[0] || box.lat !== was[1]) {
      r.s = box.s;
      r.lat = clamp(box.lat - r.tuck, r.wid / 2 - half(r.s, -1), half(r.s, 1) - r.wid / 2);
      r.v = Math.max(0, box.v * dir);
      r.vs = r.v * dir;
      r.vl = box.vl;
      r.psi += box.r * 0.08;
    }
    r.gone = (r.s - ev.s) * dir;
    if (run) camp.hot?.meet(r, dt);
    const gap = Math.abs(r.s - b.s) - (r.len + b.length) / 2;
    if (lead > 0 && gap < 28 && Math.abs(r.lat - b.lat) < 1.5 && b.speed > 22) camp.draft = Math.max(camp.draft, 1 - Math.max(0, gap) / 28);
    const p = path.at(r.s),
      g = r.o.group,
      turn = (dir < 0 ? Math.PI : 0) + r.psi + r.slide;
    const lat = r.lat + r.tuck;
    g.position.set(p.x + Math.cos(p.a) * lat, p.y, p.z + Math.sin(p.a) * lat);
    g.rotation.set(0, -p.a - turn, 0);
    lean(g, path, r.s, lat, turn);
    g.updateMatrixWorld(true);
    r.o.update({
      dt,
      t: S.t,
      speed: r.v,
      steer: clamp(k * 14 - r.slide * 1.6, -1, 1),
      brake: r.brake,
      lights: true,
      rain: S.rain,
      pitch: 0,
      roll: -Math.sign(r.tuck) * dir * Math.min(1, Math.abs(r.tuck) * 3) * 0.06,
      indicator: 0,
    });
    fx.car(
      r.r.id,
      {
        m: g.matrixWorld,
        specs: r.o.specs,
        speed: r.v,
        slip: clamp(Math.abs(r.slide) * 1.7 - 0.1, 0, 0.7),
        lock: 0,
        throttle: r.brake ? 0 : 1,
        brake: r.brake,
        nitro: 0,
        shift: false,
        rain: S.rain,
        tun: S.tun,
        player: false,
      },
      dt,
    );
  }
  if (camp.mode === 'run') {
    camp.place = ahead + 1;
    camp.rules(dt);
  } else if (camp.mode === 'grid') camp.place = camp.rivals.length + 1;
}
