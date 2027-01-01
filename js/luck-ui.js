// Fukubiki Hall (福引会館) in the game: the place (camp.luck, its cameras and the show of each machine) and the screen over it.
// What comes out is decided, paid and saved by js/luck.js before anything here moves. The room is js/luck/room.js, the machines
// js/luck/machines.js. It comes in off the road and goes again as the police garage does (js/workshop.js). Nothing is built
// before the hall is first entered, and everything is given back on leaving. Styles: luck.css.
import { THREE, U, V3, clamp, lin } from './kit.js';
import { Workshop } from './workshop.js';
import * as L from './luck.js';
import { today } from './nightly.js';
import { createKit } from './luck/make.js';
import { buildRoom, AT } from './luck/room.js';
import * as M from './luck/machines.js';
import { figure } from './luck/figures.js';

const LAT = -200, // metres beside the road, clear of the workshop and the police garage
  S0 = 448,
  TAU = Math.PI * 2,
  { random } = Math, // the browser's own chance: nothing of Rewind's tape or a test's fixed numbers
  CONFETTI = 160;
/** What each machine's camera looks at (room space), how much of it must fit, and from where */
const VIEWS = {
  wheel: { x: 0, y: 2.28, z: -2.6, w: 2.3, h: 2.38, az: 0, el: 0.035 },
  drum: { x: AT.drum[0], y: 1.6, z: AT.drum[1], w: 1.52, h: 1.72, az: 0.13, el: 0.13 },
  capsule: { x: AT.capsule[0], y: 1.3, z: AT.capsule[1], w: 1.8, h: 1.45, az: -0.07, el: 0.1 },
  shelf: { x: AT.shelf[0], y: 1.88, z: AT.shelf[1], w: 2.4, h: 1.75, az: 0, el: 0.06 },
};
const ease = t => t * t * (3 - 2 * t);
const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
/** How far the wheel has gone, 0 to 1, t seconds into a go of T with a spin-up of A: a burnout, then friction */
const turned = (t, T, A) => {
  const k = 1 / (A / 2 + (T - A) / 3.2);
  if (t < A) return (k * t * t) / (2 * A);
  const u = part(t, A, T);
  return k * (A / 2 + ((T - A) / 3.2) * (1 - (1 - u) ** 3.2));
};
const yenShort = v => '¥' + v.toLocaleString('en-US');

export class Hall extends Workshop {
  constructor(C) {
    super(C);
    this.view = 'wheel';
    this.chapter = 1;
    this.act = null; // the show that runs or has run: {out, t, length, done}
    this.after = null; // called when a show is over
    this.t = 0;
    this.point = V3(0, 0, 0);
  }
  get busy() {
    return !!this.act && !this.act.done;
  }

  // ---------- coming and going ----------
  enter() {
    if (this.on) return;
    this.chapter = this.C.career.chapter();
    this.arrive(LAT, 0);
    this.night([0.07, 0.045, 0.1], [0.05, 0.028, 0.05], ['#3a2050', '#281640', '#180e30', '#0c0820', '#050412']);
  }
  leave() {
    if (!this.on) return;
    super.leave();
    this.C.E.scene.remove(this.group);
    this.kit.dispose();
    this.kit = this.group = this.floor = this.wheel = this.drum = this.caps = this.shelf = this.confetti = this.won = this.dusk = null;
    this.roadList = null;
    this.lights = [];
    this.act = this.after = null;
    if (this.hid) this.hid.visible = true;
    this.hid = null;
  }
  build(world) {
    if (this.group) return;
    const kit = (this.kit = createKit());
    this.M = world.path.frame(S0, LAT, 0, 0).clone();
    kit.room.setFromMatrix4(this.M).transpose();
    this.group = new THREE.Group();
    const inside = (this.inside = new THREE.Group());
    inside.applyMatrix4(this.M);
    this.group.add(inside);
    const room = buildRoom(kit);
    inside.add(room.group);
    this.floor = room.floor;
    this.roadList = [room.floor];
    const put = (o, [x, z]) => (o.group.position.set(x, 0, z), inside.add(o.group), o);
    this.wheel = put(M.buildWheel(kit, this.chapter), AT.wheel);
    this.drum = put(M.buildDrum(kit), AT.drum);
    this.caps = put(M.buildCapsules(kit), AT.capsule);
    // a dusk behind what a capsule opens on, so it stands out
    this.dusk = M.halo(kit, this.caps.group, 0, 1.5, 1.15, 2.4, 2.4, '#000000', 1);
    this.dusk.material.blending = THREE.NormalBlending;
    this.dusk.material.color.set('#12041c');
    this.dusk.visible = false;
    // the plate it stops on, lit up: it turns with the wheel
    const glow = kit.light({ color: '#fff2c8', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    this.won = kit.mesh(new THREE.RingGeometry(0.34, 1.36, 12, 1, Math.PI * (0.5 - 1 / 12), TAU / 12), glow, this.wheel.spin, 0, 0, 0.06);
    this.won.visible = false;
    // the drum's board of prizes
    const board = kit.paint(512, 640, (g, w, h) => M.boardArt(g, w, h, q => L.words(q, this.chapter, yenShort))),
      stand = new THREE.Group();
    stand.position.set(AT.drum[0] - 2.05, 1.95, -3.7);
    stand.rotation.y = 0.2;
    inside.add(stand);
    kit.mesh(kit.G.box(1.23, 1.52, 0.05), kit.mat('#ffc04a', { metal: 1, rough: 0.2 }), stand, 0, 0, -0.03);
    kit.mesh(new THREE.PlaneGeometry(1.15, 1.44), kit.mat('#ffffff', { map: board, rough: 0.9, emit: 0.05 }), stand, 0, 0, 0.005);
    this.stock();
    // what falls when something is won
    const paper = kit.light({ side: THREE.DoubleSide });
    this.confetti = kit.many(
      new THREE.PlaneGeometry(0.06, 0.1),
      paper,
      CONFETTI,
      inside,
      d => d.scale.setScalar(0),
      i => ['#ff3a70', '#ffd23a', '#3ad8ff', '#f4f1ea', '#b46aff'][i % 5],
    );
    this.bits = Array.from({ length: CONFETTI }, () => ({ p: V3(0, -9, 0), v: V3(0, 0, 0), a: 0, w: 0 }));
    this.fall = 99;
    this.dummy = new THREE.Object3D();
    // the wheel's smoke
    this.smoke = Array.from({ length: 22 }, () => {
      const o = M.halo(kit, inside, 0, -9, 0, 1, 1, '#b8a8c8', 0.5);
      o.material.blending = THREE.NormalBlending;
      o.visible = false;
      return { o, t: 9, x: 0, vx: 0, vy: 0 };
    });
    this.buildLamps();
    this.C.E.scene.add(this.group);
  }
  /** The figures in their case, built again when there is another */
  stock() {
    const have = L.owned(this.C.career.state);
    if (this.shelf && this.shelf.count === have.length) return;
    this.shelf?.group.removeFromParent();
    this.shelf = M.buildShelf(this.kit, have);
    this.shelf.count = have.length;
    this.shelf.group.position.set(AT.shelf[0], 0, AT.shelf[1]);
    this.inside.add(this.shelf.group);
  }
  buildLamps() {
    this.lights = [];
    const lamp = (x, y, z, color, reach, power, down = 0) => {
      const p = V3(x, y, z).applyMatrix4(this.M);
      this.lights.push({ x: p.x, y: p.y, z: p.z, r: reach, c: lin(color).map(c => c * power), down });
    };
    lamp(0, 5.2, -0.6, '#ffd0a0', 9, 1.0, 0.5); // over the wheel
    lamp(-3.4, 3.0, -2.6, '#ff3a90', 7, 2.0);
    lamp(3.4, 3.0, -2.6, '#30c0ff', 7, 2.0);
    lamp(0, 5.0, -3.4, '#ffb050', 6, 1.0);
    lamp(AT.drum[0], 3.1, -0.9, '#ffb070', 6.5, 1.15, 0.4);
    lamp(AT.drum[0] - 2.4, 2.4, -2.8, '#ff4a60', 6, 1.5);
    lamp(AT.capsule[0], 3.4, -0.7, '#d8d0ff', 6.5, 0.7, 0.5);
    lamp(AT.capsule[0] + 2.4, 2.6, -2.8, '#ff3a90', 6, 1.6);
    lamp(AT.shelf[0], 3.4, -1.6, '#ffe0b0', 6, 1.2, 0.4);
    lamp(-9.4, 3, -2.6, '#36c8ff', 6.5, 1.5);
    lamp(14.6, 3, -2.6, '#30c0ff', 6.5, 1.3);
    lamp(0, 2.6, 3.4, '#a070ff', 9, 0.8);
  }

  // ---------- the show ----------
  look(view) {
    if (view === this.view) return;
    this.view = view;
    this.finish();
    this.act = null;
    if (this.on) {
      const d = this.C.E.rig.drag;
      d.x = d.y = 0;
      this.stock();
      this.clear();
    }
  }
  /** What stands about from the go before is put away */
  clear() {
    if (!this.group) return;
    this.caps.drop.o.visible = this.caps.prize.visible = this.caps.ray.visible = this.dusk.visible = false;
    this.drum.ball.visible = this.won.visible = false;
    this.drum.glow.material.color.setRGB(0, 0, 0);
    this.fall = 99;
    for (const b of this.bits) b.p.set(0, -9, 0);
    this.confettiStep(0, true);
  }
  /** Show what js/luck.js has drawn */
  play(out, after) {
    this.after = after;
    this.clear();
    const a = (this.act = { out, t: 0, done: false, n: -1 });
    if (out.machine === 'wheel') {
      const plate = TAU / 12,
        from = this.wheel.spin.rotation.z,
        off = (random() < 0.5 ? -1 : 1) * (0.1 + random() * 0.27) * plate;
      let to = out.i * plate + off;
      to += Math.ceil((from + TAU * 6 - to) / TAU) * TAU;
      Object.assign(a, { from, to, spinT: 4.9 + random() * 0.9, up: 0.9 });
      a.length = a.spinT;
      this.won.rotation.z = -out.i * plate;
      this.C.E.sfx?.('nitro');
    } else if (out.machine === 'drum') {
      a.length = 3.7;
      a.from = this.drum.drum.rotation.z;
      const q = L.BALLS[out.i],
        m = this.drum.ball.material.uniforms;
      m.uCol.value.set(...lin(M.BALL_HEX[q.ball]));
      m.uMetal.value = q.ball === 'gold' ? 0.75 : 0;
    } else {
      a.length = 3.3;
      const c = this.caps,
        set = out.figure.replace(/\d+$/, '');
      a.set = set;
      c.prize.clear();
      const f = figure(this.kit, out.figure);
      f.position.y = -0.14;
      c.prize.add(f);
      c.drop.low.children[0].material = this.kit.mat({ cars: '#2a6aff', cats: '#ff3a70', food: '#ffb01a' }[set], {
        rough: 0.08,
        emit: 0.22,
      });
    }
  }
  skip() {
    const a = this.act;
    if (!a || a.done) return;
    a.t = a.length;
    this.animate(0);
  }
  finish() {
    if (this.busy) this.skip();
  }
  animate(dt) {
    const a = this.act,
      calm = this.still.matches,
      sfx = n => this.C.E.sfx?.(n);
    let mode = 'idle',
      flash = 0;
    if (a) {
      const was = a.t;
      if (!a.done) a.t += dt * (calm ? 6 : 1);
      else a.since = (a.since || 0) + dt;
      const t = Math.min(a.t, a.length),
        out = a.out;
      if (out.machine === 'wheel') {
        const w = this.wheel,
          th = a.from + (a.to - a.from) * turned(t, a.spinT, a.up),
          stud = Math.floor(th / (TAU / 24));
        w.spin.rotation.z = th;
        if (stud !== a.n) {
          if (a.n >= 0 && !a.done) {
            sfx('clack');
            a.kick = 1;
          }
          a.n = stud;
        }
        a.kick = Math.max(0, (a.kick || 0) - dt * 9);
        w.pointer.rotation.z = -0.3 * a.kick;
        if (!calm && t < 1.5 && !a.done && random() < dt * 24) this.puff();
        mode = a.done ? 'win' : 'run';
        this.won.visible = a.done;
        if (a.done) this.won.material.opacity = 0.28 + 0.22 * Math.sin(a.since * 9) * Math.max(0, 1 - a.since / 2.5);
      } else if (out.machine === 'drum') {
        const d = this.drum,
          u = part(t, 0, 2.3),
          spun = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        d.drum.rotation.z = a.from + TAU * 2 * spun;
        if (!a.done && t < 2.1 && Math.floor(t / 0.13) !== a.n) {
          a.n = Math.floor(t / 0.13);
          sfx('rattle');
        }
        d.ball.visible = t > 2.35;
        const drop = part(t, 2.35, 3.0),
          roll = part(t, 3.0, 3.65),
          y0 = M.DRUM_Y - 0.43,
          floor = 1.065,
          // it falls, hops once and rolls on
          y = drop < 0.65 ? y0 - (y0 - floor) * (drop / 0.65) ** 2 : floor + Math.sin(part(drop, 0.65, 1) * Math.PI) * 0.09;
        d.ball.position.set(-0.14 * ease(roll), y, 0.36 + 0.2 * drop + 0.08 * ease(roll));
        d.ball.rotation.z = roll * 6;
        if (was < 2.35 && a.t >= 2.35) sfx('ok');
        if (was < 2.78 && a.t >= 2.78) sfx('clack');
        d.glow.position.copy(d.ball.position).z += 0.14;
        if (a.done) d.glow.material.color.set(M.BALL_HEX[L.BALLS[out.i].ball]).multiplyScalar(0.22);
        const ring = out.kind === 'token' && a.done && a.since < 2.6;
        d.bell.rotation.z = ring ? Math.sin(a.since * 17) * 0.6 * (1 - a.since / 2.6) : 0;
        if (ring && Math.floor(a.since / 0.18) !== a.ring) {
          a.ring = Math.floor(a.since / 0.18);
          sfx('handbell');
        }
      } else {
        const c = this.caps,
          x = M.CAPSULE_X[a.set],
          o = c.drop.o;
        c.knobs[a.set].rotation.z = -Math.PI * ease(part(t, 0, 0.65));
        if (!a.done && t < 0.6 && Math.floor(t / 0.15) !== a.n) {
          a.n = Math.floor(t / 0.15);
          sfx('clack');
        }
        o.visible = t > 0.75;
        const drop = part(t, 0.75, 1.15),
          roll = part(t, 1.15, 1.75),
          fly = ease(part(t, 1.75, 2.35)),
          open = ease(part(t, 2.5, 2.9));
        o.position.set(
          x,
          0.32 - 0.16 * drop * drop + Math.abs(Math.sin(roll * Math.PI * 2)) * 0.07 * (1 - roll),
          0.46 + 0.75 * ease(roll),
        );
        o.position.lerp(this.point.set(0, 1.5, 1.55), fly);
        o.position.y += Math.sin(fly * Math.PI) * 0.35;
        o.rotation.x = roll * TAU * 2 * (1 - fly);
        o.scale.setScalar(1 + fly * 0.9);
        if (was < 1.15 && a.t >= 1.15) sfx('rattle');
        if (was < 2.5 && a.t >= 2.5) sfx('chime');
        c.drop.up.position.set(-open * 0.12, open * 0.42, -open * 0.2);
        c.drop.up.rotation.z = open * 1.1;
        c.drop.low.position.y = -open * 0.3;
        c.prize.visible = c.ray.visible = this.dusk.visible = t > 2.55;
        const grow = ease(part(t, 2.55, 3.15));
        c.prize.position.set(0, 1.5 + 0.06 * grow, 1.55);
        c.prize.scale.setScalar(0.3 + grow * 2.4);
        this.dusk.material.opacity = grow * 0.9;
        c.prize.rotation.y = a.done ? Math.sin(a.since * 1.3) * 0.7 : (a.length - t) * 7;
        c.ray.position.set(0, 1.55, 1.2);
        c.ray.rotation.z += dt * 0.4;
        c.ray.material.opacity = grow * 0.22;
      }
      if (!a.done && a.t >= a.length) {
        a.done = true;
        a.since = 0;
        this.celebrate(a.out);
      }
      if (a.done) flash = Math.max(0, 1 - a.since / 1.6) * (1 + Math.sin(a.since * 22)) * 0.5;
    }
    this.wheel.shine(this.t, calm && mode !== 'win' ? 'idle' : mode);
    this.wheel.faceMat.uniforms.uFlash.value = a?.done && a.out.machine === 'wheel' ? flash : 0;
    this.confettiStep(dt);
    this.smokeStep(dt);
    if (!calm) for (const { f, turn } of this.shelf.stand) f.rotation.y = turn + Math.sin(this.t * 0.6 + f.position.x * 3) * 0.35;
    if (a?.done && !a.told) {
      a.told = true;
      this.after?.(a.out);
    }
  }
  celebrate(out) {
    const big = out.kind === 'token' || out.jackpot || !!out.set || !!out.paint;
    this.C.E.sfx?.(big ? 'win' : out.cash ? 'cash' : 'unlock');
    if (big) this.C.E.sfx?.('cheer');
    if (this.still.matches) return;
    const [x, z] = AT[out.machine],
      n = big ? CONFETTI : 70;
    this.bits.forEach((b, i) => {
      if (i >= n) return b.p.set(0, -9, 0);
      b.p.set(x + (random() - 0.5) * 3.4, 3.4 + random() * 2.2, z + 0.5 + random() * 1.3);
      b.v.set((random() - 0.5) * 0.6, -0.5 - random() * 0.8, (random() - 0.5) * 0.3);
      b.a = random() * TAU;
      b.w = 3 + random() * 7;
    });
    this.fall = 0;
  }
  confettiStep(dt, force) {
    if (this.fall > 9 && !force) return;
    this.fall += dt;
    const d = this.dummy;
    this.bits.forEach((b, i) => {
      if (b.p.y > 0.02) {
        b.p.addScaledVector(b.v, dt);
        b.a += b.w * dt;
      }
      d.position.copy(b.p);
      d.position.x += Math.sin(b.a * 0.4) * 0.08;
      d.rotation.set(b.a, b.a * 0.7, b.a * 0.3);
      d.scale.setScalar(b.p.y < -1 ? 0 : 1);
      d.updateMatrix();
      this.confetti.setMatrixAt(i, d.matrix);
    });
    this.confetti.instanceMatrix.needsUpdate = true;
  }
  puff() {
    const s = this.smoke.find(q => q.t > 1.6);
    if (!s) return;
    const side = random() < 0.5 ? -1 : 1;
    Object.assign(s, { t: 0, x: side * (0.2 + random() * 0.6), vx: side * (0.5 + random() * 0.9), vy: 0.25 + random() * 0.6 });
  }
  smokeStep(dt) {
    for (const s of this.smoke) {
      s.t += dt;
      s.o.visible = s.t < 1.6;
      if (!s.o.visible) continue;
      s.o.position.set(AT.wheel[0] + s.x + s.vx * s.t, 0.45 + s.vy * s.t, AT.wheel[1] + 0.7);
      s.o.scale.setScalar(0.3 + s.t * 0.9);
      s.o.material.opacity = 0.42 * (1 - s.t / 1.6) * Math.min(1, s.t * 8);
    }
  }

  // ---------- the camera ----------
  layout(w, h) {
    const f = this.free,
      head = document.querySelector('.lk-head')?.getBoundingClientRect(),
      card = document.querySelector('.lk-card')?.getBoundingClientRect();
    let x0 = 0,
      y0 = head ? head.bottom : 0,
      y1 = h;
    if (card) {
      if (card.width > w * 0.7) y1 = card.top;
      else x0 = card.right;
    }
    f.x = clamp(x0 / w, 0, 0.6);
    f.y = clamp(y0 / h, 0, 0.4);
    f.w = 1 - f.x;
    f.h = clamp(y1 / h - f.y, 0.2, 1);
  }
  aim(cam, dt, w, h) {
    const E = this.C.E,
      d = E.rig.drag,
      hero = E.hero(),
      calm = this.still.matches;
    if (this.hid !== hero.group) {
      if (this.hid) this.hid.visible = true;
      this.hid = hero.group;
    }
    hero.group.visible = false;
    if (this.measure || w !== this.w || h !== this.h) {
      this.layout(w, h);
      Object.assign(this, { w, h, measure: false });
    }
    this.t += dt;
    this.animate(dt);
    if (!d.on) d.t = 9;
    d.x = clamp(d.x, -0.35, 0.35);
    d.y = clamp(d.y, -0.08, 0.3);
    let v = VIEWS[this.view];
    const a = this.act;
    // nearer, while a capsule opens
    if (a?.out.machine === 'capsule' && a.t > 1.7) v = { ...v, y: 1.32, z: -0.9, w: 1.05, h: 0.95, az: 0, el: 0.06 };
    const free = this.free,
      aspect = w / h,
      fov = 34,
      tan = Math.tan((fov * Math.PI) / 360),
      g = this.goal;
    Object.assign(g, {
      x: v.x,
      y: v.y,
      z: v.z,
      az: v.az + d.x,
      el: v.el + d.y,
      fov,
      d: Math.max(v.h / (tan * free.h * 0.97), v.w / (tan * aspect * free.w * 0.96)) + 0.5,
      sx: free.x * 2 + free.w - 1,
      sy: 1 - (free.y * 2 + free.h),
    });
    const c = this.pose,
      k = this.snap || calm ? 1 : 1 - Math.exp(-dt * 4.5);
    c.az += (g.az - c.az) * k;
    for (const key of ['el', 'd', 'fov', 'x', 'y', 'z', 'sx', 'sy']) c[key] += (g[key] - c[key]) * k;
    this.snap = false;
    const ce = Math.cos(c.el),
      eye = cam.position;
    eye.set(c.x + Math.sin(c.az) * ce * c.d, c.y + Math.sin(c.el) * c.d, c.z + Math.cos(c.az) * ce * c.d);
    eye.y = clamp(eye.y, 0.3, 5.6);
    eye.applyMatrix4(this.M);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.point.set(c.x, c.y, c.z).applyMatrix4(this.M));
    cam.fov = c.fov;
    cam.near = 0.1;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] -= c.sx;
    cam.projectionMatrix.elements[9] -= c.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uHeadCol.value.set(0, 0, 0);
  }
}

// ---------------------------------------------------------------- the screen over it
const TABS = [
  ['wheel', 'Wheel', 'ルーレット'],
  ['drum', 'Drum', 'ガラポン'],
  ['capsule', 'Capsules', 'ガチャ'],
  ['shelf', 'Collection', '棚'],
];
const SET_HEX = { cars: '#2a6aff', cats: '#ff3a70', food: '#ffb01a' };
/** What a go gave, in words: [head, what, more] */
export function told(out, yen) {
  const f = out.figure && L.FIGURES.find(x => x.id === out.figure);
  if (f) {
    const set = L.SETS.find(s => s.id === f.set);
    return [
      out.set ? 'コンプリート' : out.double ? 'かぶり' : '新着',
      f.name,
      out.set ? `${set.name} complete: a prototype token` : out.double ? `You have it already: ${yen(out.cash)}` : `New in ${set.name}`,
    ];
  }
  if (out.kind === 'token') return ['大当たり', 'Prototype token', out.sure ? 'The sure one. It is yours' : 'For class X parts'];
  if (out.paint) return ['限定色', L.PAINTS.find(p => p.id === out.paint).name, 'A new paint, in the garage'];
  if (out.tickets) return ['おまけ', out.tickets === 1 ? '1 ticket' : `${out.tickets} tickets`, 'Go again'];
  if (out.fans) return ['声援', `${out.fans.toLocaleString('en-US')} fans`, 'Word gets round'];
  return [out.jackpot ? '大当たり' : '当たり', yen(out.cash), out.jackpot ? 'The big one' : 'Into your wallet'];
}

/** kit: { h, button, career, save, say, sound, render(focus), back, sel, yen, show(o), hall(), live() } */
export function luckScreen(kit) {
  const { h, button, career, save, say, sound, render, back, sel, yen, show, hall, live } = kit,
    st = career.state;
  if (L.visit(st, today())) {
    save();
    say("Tonight's free ticket");
  }
  const tab = TABS.some(t => t[0] === sel.luck) ? sel.luck : 'wheel';
  show({ view: tab });
  const room = hall(),
    busy = !!room?.busy,
    last = room?.act?.done ? room.act.out : null,
    have = L.tickets(st) - (busy ? room.act.out.tickets || 0 : 0),
    chapter = career.chapter(),
    m = L.MACHINE[tab];

  const go = () => {
    const now = hall();
    if (now.busy) return now.skip();
    const out = L.draw(st, tab, { chapter, rand: random });
    if (!out) {
      sound('deny');
      return say('Not enough tickets');
    }
    save(); // before anything moves: closing the page now loses nothing and gives no second go
    // any key or a press outside the buttons ends the show at once
    const skip = e => {
      if (e.type === 'keydown' && (e.repeat || e.key === 'Escape' || e.key === 'Tab')) return;
      if (e.type === 'pointerdown' && e.target.closest?.('button')) return;
      if (!hall().busy) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      hall().skip();
    };
    const listen = on => ['keydown', 'pointerdown'].forEach(n => (on ? addEventListener : removeEventListener)(n, skip, true));
    now.play(out, () => {
      listen(false);
      if (!live()) return;
      say(told(out, yen).slice(1).join('. '));
      render('go');
    });
    setTimeout(() => hall().busy && listen(true), 250);
    render('go');
  };

  const row = (label, chance, dot, got) =>
    h('li', got ? { class: 'got' } : {}, dot ? h('i', { style: `--c:${dot}` }) : null, h('span', { text: label }), h('b', { text: chance }));
  const own = L.owned(st),
    sets = () =>
      h(
        'ul',
        { class: 'lk-odds' },
        L.SETS.map(s => row(s.name, `${s.figures.filter((_, i) => own.includes(s.id + i)).length} of 8`, SET_HEX[s.id])),
      );
  let body;
  if (tab === 'wheel')
    body = [
      h(
        'ul',
        { class: 'lk-odds two' },
        L.WHEEL.map((q, i) => row(L.words(q, chapter, yen), L.odds(L.WHEEL, q), null, !busy && last?.i === i && last.machine === tab)),
      ),
      h(
        'p',
        { class: 'lk-sure' },
        'A token for sure within ',
        h('b', { text: String(L.sureIn(st)) }),
        L.sureIn(st) === 1 ? ' spin' : ' spins',
      ),
    ];
  else if (tab === 'drum')
    body = h(
      'ul',
      { class: 'lk-odds' },
      L.BALLS.map((q, i) =>
        row(
          q.kind === 'paint' ? `A hall paint, or ${yen(L.BASE[chapter - 1] * q.n)}` : L.words(q, chapter, yen),
          L.odds(L.BALLS, q),
          M.BALL_HEX[q.ball],
          last?.i === i && last.machine === tab,
        ),
      ),
    );
  else if (tab === 'capsule')
    body = [
      sets(),
      h('p', {
        class: 'lk-note',
        text: `Each of the 24 is equally likely. A double pays ${yen(L.BASE[chapter - 1])}. A full set pays a prototype token.`,
      }),
    ];
  else
    body = [
      sets(),
      h(
        'div',
        { class: 'lk-names' },
        L.SETS.map(s =>
          h('p', {}, h('b', { text: s.name + ': ' }), s.figures.map((n, i) => (own.includes(s.id + i) ? n : '?')).join(', ')),
        ),
      ),
    ];
  const won = last && last.machine === tab ? told(last, yen) : null;
  return h(
    'section',
    { class: 'lk' + (busy ? ' busy' : '') + (won ? ' won' : ''), role: 'dialog', 'aria-label': 'Fukubiki Hall' },
    h(
      'header',
      { class: 'lk-head' },
      button('Back', () => back(), { class: 'cm-back', 'data-k': 'back', 'aria-label': 'Back' }),
      h('h2', {}, 'Fukubiki Hall', h('small', { lang: 'ja', text: '福引会館' })),
      h(
        'p',
        { class: 'lk-tickets', 'aria-label': `${have} prize tickets` },
        h('small', { lang: 'ja', text: '福引券' }),
        h('b', { text: '× ' + have }),
      ),
      h(
        'nav',
        { class: 'lk-tabs' },
        TABS.map(([id, name, jp]) =>
          button(
            [name, h('small', { lang: 'ja', text: jp })],
            () => {
              if (hall().busy) hall().skip();
              sel.luck = id;
              sound('move');
              render('tab-' + id);
            },
            { 'data-k': 'tab-' + id, 'aria-pressed': String(id === tab) },
          ),
        ),
      ),
    ),
    h(
      'div',
      { class: 'lk-card' },
      h('h3', {}, m ? m.name : 'Collection', h('small', { lang: 'ja', text: m ? m.jp : '景品の棚' })),
      h('p', { class: 'lk-say', text: m ? m.say : `${own.length} of 24 figures.` }),
      body,
      h('p', { class: 'lk-how', text: "Tickets: one free each night, first golds, duels, cups, fan club levels and tonight's list." }),
    ),
    won
      ? h(
          'div',
          { class: 'lk-win' + (last.kind === 'token' || last.jackpot || last.set ? ' big' : ''), role: 'status' },
          h('small', { lang: 'ja', text: won[0] }),
          h('b', { text: won[1] }),
          h('span', { text: won[2] }),
        )
      : null,
    m
      ? button(busy ? 'Skip' : [m.verb, h('small', { text: `${m.cost} ticket${m.cost > 1 ? 's' : ''}` })], go, {
          class: 'lk-go cm-primary',
          'data-k': 'go',
          'data-first': '',
          ...(!busy && have < m.cost ? { 'aria-disabled': 'true', why: 'Not enough tickets' } : {}),
        })
      : null,
  );
}
