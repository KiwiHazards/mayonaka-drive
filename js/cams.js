// Cameras. Outside views live in road space (metres ahead, metres right, height) so they bend with the road and stay inside tunnels.
import { THREE, V3, clamp, lerp } from './kit.js';
import { TUN } from './road.js';
import { ROAD, crossAt, streets } from './net.js';
import { DOOR, eye } from './garageroad.js';
const onward = c => streets.ramps && !!c.ramp; // a slip road goes on from here
/** Which sides of a road are open at crossing c: [towards -lat, towards +lat]. can: how to tell, see armOpen() */
export function arms(road, c, can = (r, x, d) => (d > 0 ? x.on || onward(x) : x.back)) {
  const C = ROAD[c.road],
    X = C.cross.find(x => x.j === c.j),
    plus = Math.cos(ROAD[road].path.at(c.s).a + Math.PI / 2 - C.path.at(X.s).a) > 0; // +lat runs towards higher s over there
  const on = can(c.road, X, 1),
    back = can(c.road, X, -1);
  return plus ? [back, on] : [on, back];
}
// Keep a camera out of the buildings at a crossing: it may use this road and the crossing one, w either side of each.
// Continuous everywhere and the same seen from either road, so nothing jumps at a corner or a hand-over.
function corner(road, c, s, lat, w) {
  let x = clamp(s - c.s, c.back ? -Infinity : -w, c.on || onward(c) ? Infinity : w),
    y = clamp(lat, ...arms(road, c).map((open, i) => (open ? (i ? Infinity : -Infinity) : i ? w : -w)));
  const ex = Math.abs(x) - w,
    ey = Math.abs(y) - w;
  if (ex > 0 && ey > 0) {
    // the smaller excess goes to the wall and the other gives up as much (less and less far from the crossing)
    const give = Math.min(ex, ey) * clamp((40 - Math.max(ex, ey)) / 20, 0, 1);
    if (ex > ey) {
      x -= Math.sign(x) * give;
      y = Math.sign(y) * w;
    } else {
      y -= Math.sign(y) * give;
      x = Math.sign(x) * w;
    }
  }
  return [c.s + x, y];
}
export const CAMS = [
  { id: 'chase', name: 'Chase' },
  { id: 'far', name: 'Far chase' },
  { id: 'cockpit', name: 'Cockpit' },
  { id: 'hood', name: 'Hood' },
  { id: 'bumper', name: 'Bumper' },
  { id: 'side', name: 'Side scroll' },
  { id: 'wheel', name: 'Wheel' },
  { id: 'drone', name: 'Drone' },
  { id: 'cine', name: 'Cinematic' },
  { id: 'orbit', name: 'Orbit' },
];
const at = V3(); // a place about the garage's mouth: s, height, lat
export class Rig {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(58, 1, 0.08, 2600);
    this.cam.layers.enableAll();
    this.i = 0;
    this.pos = V3();
    this.look = V3();
    this.fov = 58;
    this.drag = { x: 0, y: 0, t: 0, zoom: 1 };
    this.kept = {}; // campaign: how near the player likes each camera (js/main.js)
    this.back = false;
    this.shake = 0;
    this.snap = true;
    this.shot = null;
    this.roll = 0;
    this.lagLat = null;
    this.lagV = 0;
    this.lagYaw = 0;
    this.lagS = 0; // how far the lagging point trails along the road: only after a hand-over
    this.shift = this.lift = 0;
  }
  get id() {
    return CAMS[this.i].id;
  }
  set(i) {
    this.i = (i + CAMS.length) % CAMS.length;
    this.snap = true;
    this.shot = null;
    this.drag = { x: 0, y: 0, t: 0, zoom: this.kept[this.id] || 1 };
  }
  /** The player zooms by a factor, over 1 is further away. keep: it stays like that, for this camera, until they change it */
  zoom(f, keep) {
    const [a, b] = keep && this.inside() ? [0.6, 1.4] : [0.45, 2.6],
      z = (this.drag.zoom = clamp(this.drag.zoom * f, a, b));
    if (keep && this.id !== 'orbit') this.kept[this.id] = Math.abs(z - 1) < 0.02 ? 1 : z;
  }
  inside() {
    return ['cockpit', 'hood', 'bumper', 'wheel'].includes(this.id);
  }
  /** The car now counts its place on the crossing road: angle is what was added to psi, from and to its old and new lat.
   *  The lagging point was sideways of the car and may now lie along the road, so carry both parts across. */
  turn(angle, from, to) {
    this.shot = null;
    if (this.lagLat == null) return;
    const x = this.lagS,
      y = this.lagLat - from,
      c = Math.cos(angle),
      q = Math.sin(angle);
    this.lagS = x * c - y * q;
    this.lagLat = to + x * q + y * c;
    this.lagYaw += angle;
  }
  /** st: {path, road, s, lat, v (m/s), dt, t, hero, bar, wide (outer limit for |lat|), frozen, door: the parking garage's mouth is open} */
  update(st) {
    const { path, s, lat, v, dt, hero } = st,
      id = this.id,
      d = this.drag,
      k = this.snap ? 1 : 1 - Math.exp(-dt * 7),
      sp = clamp(v / 38, 0, st.fast ? 1.75 : 1);
    let pos,
      look,
      fov = 56,
      roll = 0,
      narrow = this.cam.aspect < 0.8 ? 1.22 : 1;
    if (!st.frozen && d.t > 0 && !d.on && id !== 'orbit') {
      d.t -= dt;
      if (d.t <= 0) d.t = 0;
    }
    const dragging = d.on || d.t > 0 || id === 'orbit' || st.frozen;
    if (!dragging) {
      const q = Math.exp(-dt * 4);
      d.x *= q;
      d.y *= q;
      d.zoom = lerp((st.fast && this.kept[id]) || 1, d.zoom, q);
    }
    if (this.lagLat == null || this.snap) {
      this.lagLat = lat;
      this.lagV = v;
      this.lagYaw = st.yaw || 0;
      this.lagS = 0;
    }
    {
      let q = (st.yaw || 0) - this.lagYaw;
      q -= Math.round(q / 6.2832) * 6.2832;
      // swings round behind the car after a handbrake turn instead of whipping round with it
      const most = dt * 2.4;
      this.lagYaw += clamp(q * (1 - Math.exp(-dt * 5.5)), -most, most);
    }
    const Y = this.lagYaw,
      cY = Math.cos(Y),
      sY = Math.sin(Y);
    this.lagLat += (lat - this.lagLat) * (1 - Math.exp(-dt * 5));
    if (this.lagS) this.lagS = Math.abs(this.lagS) < 1e-3 ? 0 : this.lagS * Math.exp(-dt * 5);
    this.lagV += (v - this.lagV) * (1 - Math.exp(-dt * 2.2));
    // the bottle: the car pulls away from the camera, the view widens, and it trembles a little
    const nos = st.calm ? 0 : st.nos || 0,
      up = st.up || 0,
      push = clamp((v - this.lagV) * 0.12, -0.8, 1.1) + nos * 0.9;
    if (nos > 0.05) this.shake = Math.max(this.shake, 0.022 * nos + (nos > (this.nos || 0) ? 0.05 : 0));
    this.nos = nos;
    const crossed = st.road && ROAD[st.road].cross.length > 0;
    const road = (ds, dl, y, lim = st.wide) => {
      const ss = s + ds,
        out = path.open ? Infinity : Math.max(0, Math.min(ss - TUN - 2, (path.dead ? Infinity : path.len - TUN - 2) - ss)),
        slip = lim < 99 && path.extra ? path.extra(ss, dl) : 0, // a lane more beside the expressway
        w = Math.min(lim + slip, 7.7 + slip + out * 0.4, path.room && lim < 99 ? path.room(ss, Math.sign(dl)) : Infinity), // a narrow road sets its own limit
        c = crossed && lim < 99 && crossAt(st.road, ss, 60);
      if (st.door && lim < 99 && (st.road === DOOR.road ? Math.abs(ss - DOOR.s) < 47 : st.road === 'garage' && ss < 45)) {
        // at the mouth of the parking garage
        eye(st.road !== DOOR.road, ss, dl, y, at);
        return path.pos(at.x, at.z, at.y);
      }
      if (path.top) y = Math.min(y, path.top(ss)); // a roof
      if (path.hold && lim < 99) dl = path.hold(ss, dl); // behind a screen with the car: js/hideouts-world.js
      if (c) return path.pos(...corner(st.road, c, ss, dl, w), Math.min(y, 4.9 + out * 0.5));
      return path.pos(ss, clamp(dl, -w, w), Math.min(y, 4.9 + out * 0.5));
    }; // dips smoothly to fit the tunnel mouths; side limits open at crossings
    const around = (dist, h, yaw, tgtY, tgtAhead, f) => {
      const a = yaw + d.x - Y,
        e = clamp(h + d.y, -0.02, 1.35),
        r = dist * d.zoom,
        c = Math.cos(e);
      const fw = tgtAhead * (1 - Math.min(1, Math.abs(d.x)));
      pos = road(
        -Math.cos(a) * r * c + fw * cY + this.lagS,
        this.lagLat + Math.sin(a) * r * c + fw * sY,
        Math.max(0.28, tgtY + Math.sin(e) * r) + up + rise,
      );
      look = road(tgtAhead * cY + 0.4 * this.lagS, lerp(this.lagLat, lat, 0.6) + tgtAhead * sY, tgtY + up + rise * 0.3, 99);
      fov = f + nos * 9;
    };
    const flip = this.back ? Math.PI : 0,
      rise = st.film || !path.rise || (id !== 'chase' && id !== 'far') ? 0 : path.rise(s), // a road that wants to be seen over its own wall (js/daikoku.js)
      big = st.big || 0, // a longer and taller car than any of yours (js/jumpin-ui.js)
      tall = st.tall || 0;
    if (st.film)
      [pos, look, fov, roll] = st.film(road, st); // a film replay's director (js/replay.js)
    else if (id === 'chase') around((7.1 + push - sp * 0.2) * narrow + big, 0.17, flip, 0.98 + tall, this.back ? 0 : 1.4, 53 + sp * 15);
    else if (id === 'far') around((13 + push * 1.6) * narrow + big, 0.235, flip, 1.3 + tall, this.back ? 0 : 3, 50 + sp * 10);
    else if (id === 'drone') around(27 * narrow, 0.44, flip + Math.sin(st.t * 0.07) * 0.2, 1, 11, 52);
    else if (id === 'orbit') {
      if (!d.on && d.t <= 0 && !st.frozen) d.x += dt * 0.16;
      else d.t -= dt;
      around(6.4 * narrow, 0.17, 0.75, 0.72, 0, 44);
    } else if (id === 'side') {
      around(9.4 * narrow, 0.12, Math.PI / 2 + (this.back ? Math.PI : 0), 1.25, 0, 36);
      if (this.back) {
        pos = crossed ? road(this.lagS + 5.4 * sY, lat - 5.4 * cY, 1.3) : road(0, lat - 5.4, 1.3);
      }
    } else if (id === 'cine') {
      [pos, look, fov, roll] = this.cine(st, road);
    } else {
      const a = hero.anchors[id],
        m = hero.group.matrixWorld;
      pos = a.clone().applyMatrix4(m);
      if (id === 'wheel') path.keep?.(pos, s);
      const yaw = -d.x + flip,
        pitch = -d.y * 0.8 + (id === 'cockpit' ? -0.035 : id === 'wheel' ? -0.02 : -0.03);
      const dir = V3(Math.sin(-yaw) * -1, Math.tan(pitch), -Math.cos(yaw));
      if (id === 'cockpit') {
        const c = path.curve(s + (14 + v * 0.5) * (cY < 0 ? -1 : 1)) * cY;
        dir.x += clamp(c * 26, -0.3, 0.3) * (this.back ? 0 : 1);
        if (this.back) pos.add(V3(0.0, 0.06, 0.0));
      }
      if (id === 'wheel') dir.x += 0.1;
      const near = clamp(d.zoom, 0.6, 1.4); // casual mode has it the wrong way round and keeps it
      fov =
        { cockpit: 66, hood: 62, bumper: 66, wheel: 64 }[id] * (this.cam.aspect < 0.8 ? 1.12 : 1) * (st.fast ? near : 1 / near) + sp * 8;
      const nose = st.fast ? hero.group.userData.pitch || 0 : 0; // the view goes with the car, your head less than the bonnet
      dir.y += nose * (id === 'cockpit' ? 0.4 : id === 'wheel' ? 0 : 0.85);
      dir.transformDirection(m);
      look = pos.clone().addScaledVector(dir, 10);
      roll = hero.group.userData.roll * (id === 'cockpit' ? (st.fast ? 0.42 : 0.55) : 0.8) || 0;
    }
    if (this.inside() || id === 'cine' || id === 'orbit' || st.frozen || st.film) {
      this.pos.copy(pos);
      this.look.copy(look);
    } else {
      const kk = this.snap ? 1 : 1 - Math.exp(-dt * 22);
      this.pos.lerp(pos, kk);
      this.look.lerp(look, kk);
      if (this.pos.distanceTo(pos) > 6) {
        this.pos.copy(pos);
        this.look.copy(look);
      }
    }
    this.fov = this.snap || this.inside() || st.film ? fov : lerp(this.fov, fov, k);
    const c = this.cam;
    c.position.copy(this.pos);
    if (this.shake > 0.001) {
      c.position.x += (Math.random() - 0.5) * this.shake;
      c.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt * 6);
    }
    c.up.set(0, 1, 0);
    c.lookAt(this.look);
    this.roll = this.snap ? roll : lerp(this.roll, roll, 0.2);
    c.rotateZ(this.roll);
    if (Math.abs(c.fov - this.fov) > 0.01) {
      c.fov = this.fov;
    }
    // Depth is only as fine as the near plane is far: at 8 cm, layers a few centimetres apart flashed down the street.
    // Cameras outside the car have nothing that close to them.
    c.near = this.inside() ? 0.08 : 0.3;
    c.updateProjectionMatrix();
    if (this.shift || this.lift) {
      c.projectionMatrix.elements[8] += this.shift;
      c.projectionMatrix.elements[9] += this.lift;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
    this.snap = false;
    return c;
  }
  // Television direction: a new angle every four bars of the tune
  cine(st, road) {
    if (this.film) return this.film(st, road);
    const cut = Math.floor((st.bar ?? st.t / 2.3) / 4),
      S = this.shot,
      past = S && S.fixed && (st.s - S.s0 > 26 || st.s < S.s0 - 130);
    if (!S || S.cut !== cut || past) {
      const n = ((S?.n ?? -1) + 1) % SHOTS.length;
      this.shot = { ...SHOTS[n], n, cut, t0: st.t, s0: st.s + 20 + st.v * 1.15, sd: n % 2 ? -1 : 1 };
      this.shot.k = (st.lat > -3.75 && st.lat < 0) || st.lat > 3.75 ? -1 : 1;
      this.shot.open = st.fast;
      /* the open side of the car, so the median never stands in the way */ if (
        this.shot.fixed &&
        !st.path.open &&
        (this.shot.s0 > st.path.len - TUN || this.shot.s0 < TUN)
      ) {
        this.shot = { ...SHOTS[1], n: 1, cut, t0: st.t, sd: 1, k: st.lat > -3.75 ? -1 : 1 };
      }
    }
    free = !!st.fast;
    const q = this.shot,
      u = st.t - q.t0;
    return q.f(u, st, road, q);
  }
}
const ours = l => clamp(l, -7.2, free ? 7.2 : -1);
let free = false; // our side of the median
const SHOTS = [
  {
    fixed: 1,
    f: (u, st, road, q) => {
      const p = q.sd < 0 ? road(q.s0 - st.s, -7.1, 1.1) : road(q.s0 - st.s, 0.4, 3.3),
        l = road(0, st.lat, 0.8, 99);
      return [p, l, clamp(70 - p.distanceTo(l) * 0.75, 17, 60), 0.03];
    },
  },
  { f: (u, st, road, q) => [road(-3.6 + u * 0.25, ours(st.lat + q.k * 2.9), 0.55), road(2.2, st.lat, 0.75, 99), 48, -0.04] },
  { f: (u, st, road, q) => [road(7.5 + u * 0.3, ours(st.lat + q.k * (1.2 + Math.sin(u * 0.3))), 0.62), road(0, st.lat, 0.8, 99), 38, 0] },
  {
    fixed: 1,
    f: (u, st, road, q) => {
      const p = road(q.s0 - st.s, -q.sd * 5, 8.5),
        l = road(0, st.lat, 0.8, 99);
      return [p, l, clamp(64 - p.distanceTo(l) * 0.6, 20, 60), 0];
    },
  },
  { f: (u, st, road, q) => [road(-1.6 + u * 0.1, ours(st.lat + q.k * 4.6), 1.05), road(0.3 + u * 0.06, st.lat, 0.85, 99), 54, 0] },
  { f: (u, st, road) => [road(-13 + u * 0.5, st.lat + 2, 6.8 - u * 0.25), road(12, st.lat, 1.6, 99), 50, 0] },
  { f: (u, st, road) => [road(-4.6, st.lat - 0.5, 0.42), road(8, st.lat + 0.3, 1.3, 99), 58, 0.02] },
];
