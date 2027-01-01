// The police helicopter: a dark shape high over the road with a lamp that follows somebody. It has weight: it lags behind a car that turns off,
// and sees nothing in a tunnel or under the railway. At the highest heat it is after the player; on a night patrol the player sends it after a racer.
// The lamp is steady, with soft edges. Nothing here blinks.
import { THREE, Mesher, nightMaterial, glowMaterial, clamp } from './kit.js';
import { ROAD, DOWN, town } from './net.js';
import { hill } from './hills.js';
import { covered as roofed } from './ramps.js';
import { PLACE, GARAGE } from './garageroad.js';
import { VIA } from './districts/viaduct.js';

const { hypot, sin, cos, min, max, PI } = Math,
  HIGH = 25, // metres above the road
  AHEAD = 78, // metres in front of whoever it is after
  SPOT = 8.5, // radius of the light on the ground
  STAY = 42, // seconds before it has to go for fuel
  AWAY = [38, 60], // and how long it is gone
  FAST = 46, // how fast the lamp can follow, m/s
  LOSE = 2.2; // seconds in the dark before it only searches
/** Hidden from above: in a tunnel, or under the railway downtown */
export const covered = (road, s, x) => {
  const R = ROAD[road];
  if (R.ramp) return roofed(R.ramp, R.u0 + s) > 0.5;
  if (road === 'garage') return s > 6 && s < PLACE.open;
  return R.di === DOWN && Math.abs(x - VIA.x) < 11 ? true : !R.path.open && (s < 300 || s > R.len - 300);
};

export class Heli {
  constructor(camp) {
    this.camp = camp;
    this.pos = new THREE.Vector3();
    this.spot = { x: 0, z: 0 };
    this.hang = new THREE.Vector3();
    this.lamp = { x: 0, y: 9, z: 0, r: 17, c: [0, 0, 0], down: 0.6 };
    this.noise = { on: false, vol: 0, pan: 0 };
    this.clear();
  }
  clear() {
    this.on = false;
    this.after = null; // 'player', or a car of pursuit.js
    this.lit = false; // the lamp is on whoever it is after
    this.power = 0; // of the lamp, eased
    this.t = 0;
    this.blind = 0;
    this.rest = 0;
    this.low = 0; // height of the ground it lights: the roof of the parking garage
    if (this.o) this.o.visible = false;
  }
  /** Come over and follow somebody for so many seconds */
  call(who, time = STAY) {
    const at = this.where(who);
    this.o ||= this.model();
    if (!this.on) {
      const a = at.a;
      this.over(who);
      this.pos.set(this.hang.x + cos(a) * 110, HIGH + 26, this.hang.z + sin(a) * 110);
      this.spot.x = at.x - sin(a) * 45;
      this.spot.z = at.z + cos(a) * 45;
      this.power = 0;
    }
    this.on = true;
    this.after = who;
    this.t = time;
    this.blind = 0;
    this.going = false;
    this.di = town(this.camp.E.S.di);
  }
  where(who) {
    const { camp } = this,
      o = (this.at ||= { x: 0, z: 0, a: 0, hid: false });
    if (who === 'player') {
      const p = camp.path.pos(camp.body.s, camp.body.lat);
      o.x = p.x;
      o.z = p.z;
      o.a = camp.path.at(camp.body.s).a + (cos(camp.body.psi) < 0 ? PI : 0);
      o.hid = covered(camp.road, camp.body.s, p.x) || camp.hideouts.safe;
    } else {
      o.x = who.cs.x;
      o.z = who.cs.z;
      o.a = who.cs.a + (who.face < 0 ? PI : 0);
      o.hid = who.away || covered(who.road, who.s, who.cs.x);
    }
    return o;
  }
  /** The place over the road ahead of somebody */
  over(who) {
    const { camp } = this,
      me = who === 'player',
      road = me ? camp.road : who.road,
      R = ROAD[road],
      path = me ? camp.path : R.ring ? camp.paths[R.di] : R.path,
      at = me ? camp.body.s : who.s,
      d = me ? (cos(camp.body.psi) < 0 ? -1 : 1) : who.face;
    path.pos(clamp(at + d * AHEAD, 12, path.len - 12), 10 * d, 0, this.hang);
  }
  step(dt) {
    if (this.rest > 0) this.rest -= dt;
    if (!this.on) {
      this.lit = false;
      return;
    }
    const { camp } = this;
    if (town(camp.E.S.di) !== this.di) {
      // through a tunnel: it has to find its own way over
      this.clear();
      this.rest = 14;
      return;
    }
    const at = this.where(this.after),
      s = this.spot,
      p = this.pos;
    this.t -= dt;
    if (this.t <= 0 && !this.going) {
      this.going = true;
      if (this.after === 'player') camp.E.pop('The helicopter has to refuel', 'good');
    }
    // the lamp: after them while it sees them, then in slow loops about the place where it lost them
    let tx = at.x,
      tz = at.z;
    const d0 = hypot(at.x - s.x, at.z - s.z),
      sees = !at.hid && d0 < 34;
    this.blind = sees ? 0 : this.blind + dt;
    if (sees) {
      this.lx = at.x;
      this.lz = at.z;
    } else if (this.blind > 0.25) {
      const k = min(38, 8 + this.blind * 5);
      tx = (this.lx ?? at.x) + sin(this.blind * 0.8) * k;
      tz = (this.lz ?? at.z) + cos(this.blind * 0.57) * k;
      // after a while somebody on the ground puts it right
      if (this.blind > 9 && !at.hid) {
        this.lx = at.x;
        this.lz = at.z;
      }
    }
    const dx = tx - s.x,
      dz = tz - s.z,
      d = hypot(dx, dz) || 1,
      go = min(d, min(FAST, d * 4.5) * dt);
    s.x += (dx / d) * go;
    s.z += (dz / d) * go;
    this.lit = this.power > 0.5 && !at.hid && hypot(at.x - s.x, at.z - s.z) < SPOT;
    const want = this.going || (at.hid && this.blind > LOSE) ? 0 : 1;
    this.power += clamp(want - this.power, -dt * 0.9, dt * 0.7);
    // the machine flies backwards in front of them, over the road, where the driver can see it; when it has lost them it hangs over its light
    if (sees) this.over(this.after);
    const h = this.hang,
      far = this.blind > 0.25,
      bx = far ? s.x + (p.x - s.x) * 0.98 : h.x,
      bz = far ? s.z + (p.z - s.z) * 0.98 : h.z,
      floor =
        camp.E.S.di === DOWN
          ? hill(s.x, s.z)
          : this.after === 'player' && !at.hid && camp.path.hs && camp.E.S.di === GARAGE
            ? camp.path.y(camp.body.s)
            : 0,
      up = (this.going ? HIGH + 70 : HIGH) + (this.low += (floor - this.low) * (1 - Math.exp(-dt * 1.5))),
      e = 1 - Math.exp(-dt * (this.going ? 0.3 : 1.5));
    this.vx = (bx - p.x) * e;
    this.vz = (bz - p.z) * e;
    p.x += this.vx;
    p.z += this.vz;
    p.y += (up - p.y) * (1 - Math.exp(-dt * 0.5));
    if (this.going && this.power <= 0 && this.t < -5) {
      const mine = this.after !== 'player';
      this.clear();
      this.rest = mine ? 0 : AWAY[0] + Math.random() * (AWAY[1] - AWAY[0]);
      return;
    }
    this.draw(dt);
  }
  draw(dt) {
    const o = this.o,
      p = this.pos,
      s = this.spot,
      l = this.lamp,
      k = this.power,
      v = hypot(this.vx, this.vz) / max(dt, 1e-3);
    o.visible = true;
    o.position.copy(p);
    // its nose is always towards the light
    this.head = Math.atan2(s.x - p.x, -(s.z - p.z));
    const { body, rotor, beam, pool } = o.userData;
    body.rotation.set(min(0.16, v * 0.005), -(this.head || 0), 0, 'YXZ');
    rotor.rotation.y += dt * 9;
    beam.visible = pool.visible = k > 0.01;
    // from the lamp under its nose down to the light on the road
    const dx = s.x - p.x,
      dy = -(p.y - 0.6 - this.low),
      dz = s.z - p.z;
    beam.quaternion.setFromUnitVectors(DOWNWARD, tmp.set(dx, dy, dz).normalize());
    beam.scale.set(SPOT, hypot(dx, dy, dz), SPOT);
    beam.position.y = -0.6;
    beam.material.uniforms.uGlow.value[0] = k * 0.5;
    pool.position.set(dx, 0.08 + this.low - p.y, dz);
    pool.material.uniforms.uGlow.value[0] = k * 0.5;
    l.x = s.x;
    l.y = 9 + this.low;
    l.z = s.z;
    l.c[0] = 5.4 * k;
    l.c[1] = 5.6 * k;
    l.c[2] = 5.9 * k;
  }
  /** One more for main.js's list of lamps */
  light(best, cam) {
    if (this.on && this.power > 0.01) best.push([hypot(this.lamp.x - cam.position.x, this.lamp.z - cam.position.z) * 0.3 - 9, this.lamp]);
  }
  /** Once a frame, for the speakers */
  sound(live) {
    const q = this.noise,
      { P, hero, S } = this.camp.E;
    q.on = !!(live && this.on);
    if (!q.on && !this.heard) return;
    if (q.on) {
      const g = hero().group,
        x = this.pos.x - g.position.x,
        z = this.pos.z - g.position.z,
        a = -g.rotation.y,
        d = hypot(x, z, this.pos.y);
      q.vol = clamp(1.25 - d / 190, 0, 1) ** 1.5 * (S.tun > 0.5 ? 0.25 : 1);
      q.pan = clamp((x * cos(a) + z * sin(a)) / (d + 10), -0.7, 0.7);
    }
    P.rotor?.(q);
    this.heard = q.on;
  }
  model() {
    const { E } = this.camp,
      o = new THREE.Group(),
      body = new THREE.Group(),
      m = new Mesher(),
      dark = '#1d2130',
      mat = nightMaterial({ own: true });
    m.set(dark, 0.02, 0.5);
    m.box(0, -0.5, -0.6, 1.5, 1.5, 3.4);
    m.box(0, -0.2, -2.6, 1.1, 0.9, 1);
    m.bar([0, 0.55, 1], [0, 0.75, 6.2], 0.36);
    m.box(0, 0.6, 6.1, 0.12, 1.5, 0.7);
    m.box(0, 0.7, 5.9, 1.9, 0.08, 0.5);
    for (const s of [-1, 1]) {
      m.bar([s * 0.95, -1.05, -2.2], [s * 0.95, -1.05, 1.4], 0.1);
      m.bar([s * 0.95, -1.05, -1.4], [s * 0.6, -0.4, -1.2], 0.08);
      m.bar([s * 0.95, -1.05, 0.6], [s * 0.6, -0.4, 0.5], 0.08);
    }
    m.set('#28405a', 0.1, 0.9).box(0, 0.1, -2.9, 0.98, 0.5, 0.5);
    // steady lamps: red left, green right, white behind, and the big one
    m.set('#ff2a1c', 5).box(-0.98, -0.2, -0.4, 0.14, 0.14, 0.2);
    m.set('#30ffa0', 4).box(0.98, -0.2, -0.4, 0.14, 0.14, 0.2);
    m.set('#ffffff', 3).box(0, 1.35, 6.45, 0.12, 0.12, 0.12);
    m.set('#f2f6ff', 9).cyl(0, -0.72, -1.9, 0.3, 0.3, 0.2, 10);
    body.add(m.mesh(mat));
    const r = new Mesher();
    r.set('#141722', 0.02, 0.2);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      r.bar([0, 1.35, 0], [cos(a) * 5.4, 1.32, sin(a) * 5.4], 0.13);
    }
    r.cyl(0, 0.8, 0, 0.16, 0.16, 0.6, 6);
    const rotor = r.mesh(mat);
    body.add(rotor);
    // the beam: a cone of length and radius one, bright at the lamp
    const c = new Mesher(),
      n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 1) / n) * 2 * PI;
      c.set('#dfe9ff', 0.5, 0.7, 10).quad(
        [cos(a), -1, sin(a)],
        [cos(b), -1, sin(b)],
        [cos(b) * 0.03, 0, sin(b) * 0.03],
        [cos(a) * 0.03, 0, sin(a) * 0.03],
      );
    }
    const lit = () => {
        const g = glowMaterial({ own: true });
        g.uniforms.uGlow = { value: [0, 0, 0, 0] };
        return g;
      },
      beam = c.mesh(lit());
    const q = new Mesher();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        b = ((i + 1) / n) * 2 * PI,
        R = SPOT * 1.05;
      q.set('#dfe9ff', 0.55, 0, 10).quad([cos(a) * R, 0, sin(a) * R], [cos(b) * R, 0, sin(b) * R], [0, 0, 0], [0, 0, 0]);
    }
    const pool = q.mesh(lit());
    beam.renderOrder = pool.renderOrder = 12;
    beam.frustumCulled = pool.frustumCulled = false;
    o.add(body, beam, pool);
    o.userData = { body, rotor, beam, pool };
    o.visible = false;
    E.setLayer?.(o, 1);
    E.scene.add(o);
    return o;
  }
}
const DOWNWARD = new THREE.Vector3(0, -1, 0),
  tmp = new THREE.Vector3();
