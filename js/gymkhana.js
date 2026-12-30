// The gates of the stack gymkhana on Daikoku pier (events with `gates`): pairs of cones between the stacks, in order. A cone
// costs a second and a gate left out two, added at the line. The judge is pure (Node too); its cones and the two posts of light
// at the next gate stand only while the event is on. Where the gates are: GATES in js/daikoku.js
import { THREE, Mesher, rng } from './kit.js';
import { GATES, road } from './daikoku.js';

export const COST = { cone: 1, gate: 2 }, // seconds
  CONE = 0.24; // how far a cone reaches from its middle
const { sin, cos, abs, min, PI } = Math,
  ROW = [-1.7, 0, 1.7]; // three cones in a row on each side of a gate, metres along the road

/** Counts gates and cones for a car on the pier's road */
export class Judge {
  constructor(gates = GATES) {
    this.gates = gates;
    this.cones = gates.flatMap(([s, lat, w]) => [-1, 1].flatMap(e => ROW.map(d => ({ s: s + d, lat: lat + (e * w) / 2, hit: 0 }))));
    this.i = 0; // the next gate
    this.missed = this.hits = 0;
    this.was = null;
  }
  get fine() {
    return this.hits * COST.cone + this.missed * COST.gate;
  }
  /** One step. b: {s, lat, psi, length, width, off}. Returns {gate: true or false when one is passed or left out, cones: those knocked over} */
  step(b) {
    const c = cos(b.psi),
      n = sin(b.psi),
      out = { gate: null, cones: [] };
    for (const q of this.cones) {
      if (q.hit || abs(q.s - b.s) > 6) continue;
      const ds = q.s - b.s,
        dl = q.lat - b.lat;
      if (abs(ds * c + dl * n - (b.off || 0)) > b.length / 2 + CONE || abs(dl * c - ds * n) > b.width / 2 + CONE) continue;
      q.hit = 1;
      this.hits++;
      out.cones.push(q);
    }
    for (const g = this.gates; this.i < g.length && b.s >= g[this.i][0]; this.i++) {
      const [, lat, w] = g[this.i];
      // (only while driving on: a car that turns back and comes again finds the gate already counted)
      out.gate = out.gate !== false && abs(b.lat - lat) < w / 2;
      if (abs(b.lat - lat) >= w / 2) this.missed++;
    }
    return out;
  }
}

/** The same in the game: camp.gym while the event is on */
export class Gymkhana {
  constructor(camp) {
    this.camp = camp;
    this.judge = new Judge();
    this.fly = [];
    // (three.js names what it makes from Math.random: the traffic's chance must not move)
    const chance = Math.random;
    Math.random = rng(77);
    this.build();
    Math.random = chance;
    this.next();
  }
  build() {
    const { E } = this.camp,
      { path } = road,
      mat = E.worlds()[8].mat, // the pier's own
      m = new Mesher(),
      p = new Mesher();
    for (const c of this.judge.cones) {
      c.v = m.p.length / 3;
      m.at(path.frame(c.s, c.lat, 0));
      m.set('#20202a', 0.03).box(0, 0, 0, 0.5, 0.05, 0.5);
      m.set('#ff5a18', 0.75, 0.2).cyl(0, 0.05, 0, 0.2, 0.135, 0.34, 8, false);
      m.set('#fff4e4', 1.1, 0.3).cyl(0, 0.39, 0, 0.135, 0.09, 0.22, 8, false);
      m.set('#ff5a18', 0.75, 0.2).cyl(0, 0.61, 0, 0.09, 0.03, 0.28, 8);
      c.n = m.p.length / 3 - c.v;
      c.p = path.pos(c.s, c.lat, 0);
    }
    p.at(new THREE.Matrix4());
    p.set('#8ff5dc', 2.6).cyl(0, 0, 0, 0.07, 0.07, 3, 6);
    this.cones = m.mesh(mat);
    this.cones.frustumCulled = false; // a knocked cone leaves its place
    this.home = this.cones.geometry.attributes.position.array.slice();
    this.posts = [p.mesh(mat), null];
    this.posts[1] = new THREE.Mesh(this.posts[0].geometry, mat);
    this.group = new THREE.Group();
    this.group.add(this.cones, ...this.posts);
    E.scene.add(this.group);
  }
  /** The two posts of light stand at the next gate */
  next() {
    const g = GATES[this.judge.i];
    this.posts.forEach((o, i) => {
      o.visible = !!g;
      if (g) o.position.copy(road.path.pos(g[0], g[1] + ((i ? 1 : -1) * g[2]) / 2 + (i ? 0.7 : -0.7), 0));
    });
  }
  /** After each step of the drive, while the clock runs */
  step(dt) {
    const { camp } = this,
      { E } = camp;
    if (camp.road !== 'daikoku') return;
    const o = this.judge.step(camp.body);
    if (o.cones.length) {
      E.pop(`Cone, +${o.cones.length * COST.cone} s`, 'bad');
      for (const c of o.cones) this.knock(c);
    }
    if (o.gate != null) {
      if (!o.gate) E.pop(`Gate missed, +${COST.gate} s`, 'bad');
      this.next();
    }
    this.tumble(dt);
  }
  knock(c) {
    const b = this.camp.body,
      a = this.camp.path.at(b.s).a + b.psi,
      v = min(14, b.speed),
      p = this.camp.path.pos(b.s, b.lat, 0),
      dx = c.p.x - p.x,
      dz = c.p.z - p.z,
      d = Math.hypot(dx, dz) || 1;
    this.fly.push({
      c,
      t: 0,
      vx: sin(a) * v * 0.7 + (dx / d) * 2,
      vz: -cos(a) * v * 0.7 + (dz / d) * 2,
      up: 1.5 + v * 0.18,
      ax: cos(a),
      az: sin(a),
      spin: 6 + v * 0.4,
      x: 0,
      y: 0,
      z: 0,
    });
  }
  /** Knocked cones are thrown, turn over and come to rest on their sides */
  tumble(dt) {
    const pos = this.cones.geometry.attributes.position;
    for (const f of this.fly) {
      if (f.t > 1.4) continue;
      f.t += dt;
      const slow = Math.exp(-dt * (f.y <= 0.01 ? 5 : 0.6));
      f.vx *= slow;
      f.vz *= slow;
      f.up -= 9.81 * dt;
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      f.y += f.up * dt;
      if (f.y < 0) ((f.y = 0), (f.up = f.up < -1.2 ? -f.up * 0.35 : 0));
      const turn = f.t > 1.1 ? PI / 2 : min(f.t * f.spin, PI * 2.5),
        { c } = f;
      Q.setFromAxisAngle(A.set(f.ax, 0, f.az), -turn);
      M4.compose(V.set(c.p.x + f.x, c.p.y + f.y + 0.2 * abs(sin(turn)), c.p.z + f.z), Q, ONE);
      for (let i = c.v * 3, z = (c.v + c.n) * 3; i < z; i += 3) {
        A.set(this.home[i] - c.p.x, this.home[i + 1] - c.p.y, this.home[i + 2] - c.p.z).applyMatrix4(M4);
        pos.array[i] = A.x;
        pos.array[i + 1] = A.y;
        pos.array[i + 2] = A.z;
      }
      pos.needsUpdate = true;
    }
  }
  /** How it went, for the result card */
  get facts() {
    const { gates, missed, hits, fine } = this.judge;
    return { gates: gates.length - missed, of: gates.length, cones: hits, fine };
  }
  leave() {
    this.group.removeFromParent();
    this.cones.geometry.dispose();
    this.posts[0].geometry.dispose();
  }
}
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  A = new THREE.Vector3(),
  V = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1);
