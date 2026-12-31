// The police garage from the inside: six bays, a turntable with the car you are looking at, a stand for the tools of a night patrol and one for the upgrades.
// The room is in js/depot/room.js, the tools in js/depot/tools3d.js, what the cars wear in js/squad-dress.js, the screen in js/force-ui.js.
// It works as the workshop does (js/workshop.js), whose way in and out, lens and lamps it uses.
import { THREE, U, GLSL, Mesher, NL, V3, clamp, lin, nightMaterial, glowMaterial } from './kit.js';
import { Workshop } from './workshop.js';
import { buildRoom, buildPaint, LEFT, RIGHT, FAR, NEAR, BAY, BAY_Z, STORE, BENCH, DISC } from './depot/room.js';
import { gadget } from './depot/tools3d.js';
import { piece } from './parts3d.js';
import { ramBar } from './squad-fast.js';
import { dress } from './squad-dress.js';
import { UNITS, level } from './force.js';
import { HULL } from './crash.js';

const LAT = -120, // metres beside the road, well clear of the workshop
  TOP = 0.8, // the stand
  HEAVY = 4,
  FIRST = -0.98, // how the turntable stands when a car rolls on to it
  IDLE = 0.16, // radians a second
  RIDE = 0.3, // half of a change of car, in seconds
  NUMBER = { second: '02' };
/** What stands on the stand for each upgrade; the ram bar is shown on the car */
const SHOW = { engine: n => piece('engine', n), chassis: n => piece('brakes', n), radio: n => gadget('radio', n) };
const GLIDE = ['el', 'd', 'fov', 'x', 'y', 'z', 'sx', 'sy'];
const ease = t => t * t * (3 - 2 * t);

export class Depot extends Workshop {
  constructor(C) {
    super(C);
    this.units = []; // {o, kind, bar} for each of UNITS
    this.at = 0; // the car on the turntable
    this.next = 0;
    this.ride = 1; // 0 to 1: the change of car
    this.turn = FIRST;
    this.view = 'cars'; // or 'tools', 'work'
    this.item = null;
    this.step = 1;
    this.shut = []; // cars you may not take yet
    this.lit = true;
    this.glow = 1; // how much light falls on the turntable
    this.t = 0;
    this.near = { cars: 1, tools: 0, work: 0 };
    this.shots = new Map(); // pictures for the cards
    this.queue = [];
  }

  // ---------- coming and going ----------
  enter() {
    if (this.on) return;
    this.arrive(LAT, 0);
    this.night([0.066, 0.07, 0.092], [0.034, 0.032, 0.04], ['#2b3044', '#20263c', '#141a2e', '#0b0e1c', '#05070f']);
    this.stand.visible = false;
    this.grow = 0;
    this.ride = 1;
    this.turn = FIRST;
    this.sweep = 0;
  }
  leave() {
    if (!this.on) return;
    super.leave();
    if (this.hid) this.hid.visible = true;
    this.hid = null;
  }
  /** Called by the screen each time it is drawn. car: number in UNITS, view: 'cars', 'tools' or 'work', item: the tool or upgrade, step: which step of it, shut: the locked cars */
  show({ car = this.next, view = 'cars', item = null, step = 1, shut = this.shut, lit = this.lit }) {
    this.measure = true;
    if (view !== this.view || item !== this.item) {
      const d = this.C.E.rig.drag;
      d.y = 0;
      d.zoom = 1;
    }
    Object.assign(this, { view, item, step, shut });
    if (lit !== this.lit) this.sweep = 0;
    this.lit = lit;
    if (car !== this.next) {
      this.next = car;
      if (this.ride >= 1) this.ride = 0;
      else if (this.ride > 0.5) this.ride = 1 - this.ride; // on its way up with another one: down again from there
    }
    this.fit_();
  }
  /** The ram bar on the turntable's car: what you own, or what is being looked at */
  fit_() {
    const st = this.C.career.state,
      want = this.view === 'work' && this.item === 'bar' ? this.step : level(st, 'bar');
    this.units.forEach(u => {
      const n = u.kind === HEAVY ? 0 : want; // the heavy unit has one of its own
      if (n === u.level) return;
      u.level = n;
      if (u.bar) {
        u.o.group.remove(u.bar);
        u.bar.geometry.dispose();
        u.bar.material.dispose();
        u.bar = null;
      }
      if (!n) return;
      const [len, , off = 0] = HULL[UNITS[u.i].hull];
      u.bar = ramBar(n);
      u.bar.layers.set(1);
      u.bar.position.z = -len / 2 - off - 0.03;
      u.o.group.add(u.bar);
    });
  }

  // ---------- the camera ----------
  /** The part of the picture that the screen leaves free */
  layout(w, h) {
    const f = this.free,
      box = q => document.querySelector(q)?.getBoundingClientRect(),
      info = box('.dp-info');
    if (!info) return super.layout(w, h);
    const head = box('.dp-head'),
      strip = box('.dp-strip');
    let x0 = 0,
      y0 = head ? head.bottom : 0,
      y1 = strip ? strip.top : h;
    if (info.width > w * 0.7) y1 = Math.min(y1, info.top);
    else x0 = info.right;
    f.x = clamp(x0 / w, 0, 0.7);
    f.y = clamp(y0 / h, 0, 0.4);
    f.w = 1 - f.x;
    f.h = clamp(y1 / h - f.y, 0.15, 1);
  }
  ring(x, z, r, y0, y1) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 8) * 6.2832;
      this.pts[this.n++].set(x + Math.cos(a) * r, i < 8 ? y0 : y1, z + Math.sin(a) * r);
    }
  }
  aim(cam, dt, w, h) {
    const C = this.C,
      E = C.E,
      d = E.rig.drag,
      calm = this.still.matches,
      hero = E.hero();
    if (this.fresh) {
      d.x = d.y = 0;
      d.zoom = 1;
      this.fresh = false;
      this.photos();
    }
    // your own car stays outside
    if (this.hid !== hero.group) {
      if (this.hid) this.hid.visible = true;
      this.hid = hero.group;
    }
    hero.group.visible = false;
    if (!d.on) d.t = 9; // or the orbit camera would turn the angle by itself
    d.y = clamp(d.y, -0.13, 0.62);
    d.zoom = clamp(d.zoom, 0.62, 1.15);
    if (this.measure || w !== this.w || h !== this.h) {
      this.layout(w, h);
      this.w = w;
      this.h = h;
      this.measure = false;
    }
    this.t += dt;
    const nose = this.view === 'work' && this.item === 'bar',
      stand = this.view !== 'cars' && !nose;
    // a finger or the mouse turns the car, or the thing on the stand, and not the room
    if (stand) this.spin += d.x * 1.2;
    else this.turn += d.x * 1.2;
    d.x = 0;
    this.stage(dt, stand, calm);
    this.floorTurn(dt, nose, calm, d.on);

    const free = this.free,
      aspect = w / h,
      g = this.goal,
      wide = free.w * aspect * h > free.h * h; // more room across than down
    this.n = 0;
    let fillX = 0.93,
      fillY = 0.86,
      near = 3.2;
    if (stand) {
      const s = this.shown?.size || [0.8, 0.6, 0.6],
        p = this.stand.position,
        r = Math.max(0.24, Math.hypot(s[0], s[2]) / 2);
      this.ring(p.x, p.z, r, TOP - 0.05, TOP + s[1] + 0.02);
      g.x = p.x;
      g.y = TOP + s[1] * 0.46;
      g.z = p.z;
      g.az = this.view === 'tools' ? Math.PI / 2 : -Math.PI / 2;
      g.el = 0.2 + d.y;
      g.fov = 32;
      fillX = 0.78;
      fillY = 0.74;
      near = 1.5;
    } else if (nose) {
      g.x = 0.8;
      g.y = 0.52;
      g.z = 1.7;
      this.ring(0.8, 2.0, 1.0, 0.12, 1.0);
      g.az = 0.12;
      g.el = 0.1 + d.y;
      g.fov = 34;
      near = 2.2;
    } else {
      const tall = UNITS[this.at].hull === 'Heavy unit' ? 1.95 : 1.5;
      this.ring(0, 0, 2.42, 0.03, tall);
      g.x = 0;
      g.y = 0.62;
      g.z = 0;
      g.az = 0;
      g.el = (wide ? 0.115 : 0.17) + d.y;
      g.fov = 36;
      near = 4;
    }
    g.el = clamp(g.el, 0.03, 0.8);
    this.fit(g, free.w * fillX, free.h * fillY, aspect, near);
    g.d = Math.min(this.reach(g), g.d * d.zoom);
    g.sx = free.x * 2 + free.w - 1;
    g.sy = 1 - (free.y * 2 + free.h);

    const c = this.pose,
      k = this.snap || calm ? 1 : 1 - Math.exp(-dt * 5.5);
    let round = g.az - c.az;
    round -= Math.round(round / 6.2832) * 6.2832;
    c.az += round * k;
    for (const key of GLIDE) c[key] += (g[key] - c[key]) * k;
    for (const v in this.near) this.near[v] += ((v === (nose ? 'cars' : this.view) ? 1 : 0) - this.near[v]) * k;
    this.snap = false;
    const ce = Math.cos(c.el),
      eye = cam.position;
    eye.set(c.x + Math.sin(c.az) * ce * c.d, c.y + Math.sin(c.el) * c.d, c.z + Math.cos(c.az) * ce * c.d);
    eye.x = clamp(eye.x, LEFT + 0.8, RIGHT - 0.8);
    eye.y = clamp(eye.y, 0.2, 3.5);
    eye.z = clamp(eye.z, -3, NEAR - 0.3);
    eye.applyMatrix4(this.M);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look.set(c.x, c.y, c.z).applyMatrix4(this.M));
    cam.fov = c.fov;
    cam.near = 0.1;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] -= c.sx;
    cam.projectionMatrix.elements[9] -= c.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uHeadCol.value.set(0, 0, 0);
    if (this.queue.length) this.shoot(this.queue.shift());
  }
  reach(g) {
    const ce = Math.cos(g.el),
      x = Math.sin(g.az) * ce,
      y = Math.sin(g.el),
      z = Math.cos(g.az) * ce;
    let t = 20;
    if (x > 1e-4) t = Math.min(t, (RIGHT - 0.8 - g.x) / x);
    if (x < -1e-4) t = Math.min(t, (LEFT + 0.8 - g.x) / x);
    if (z > 1e-4) t = Math.min(t, (NEAR - 0.3 - g.z) / z);
    if (y > 1e-4) t = Math.min(t, (3.5 - g.y) / y);
    return t;
  }

  // ---------- the turntable and the bays ----------
  floorTurn(dt, nose, calm, held) {
    const was = this.ride;
    this.ride = calm ? 1 : Math.min(1, this.ride + dt / (RIDE * 2));
    if (this.ride >= 0.5 && this.at !== this.next) {
      this.at = this.next;
      this.turn = FIRST;
      this.sweep = 0;
    }
    void was;
    if (nose) {
      // the nose to the front, whichever way it stood
      let a = 0.42 - this.turn;
      a -= Math.round(a / 6.2832) * 6.2832;
      this.turn += a * (calm ? 1 : 1 - Math.exp(-dt * 4));
    } else if (!calm && !held && this.view === 'cars') this.turn += dt * IDLE;
    this.floor.uniforms.uSpin.value = this.turn;
    const shut = this.shut[this.at],
      dark = this.ride < 1 ? Math.abs(this.ride * 2 - 1) : 1; // the lamps go down, the cars change places, the lamps come up
    this.glow = ease(dark) * (shut ? 0.16 : 1);
    this.sweep += dt;
    this.siren = 0;
    this.units.forEach((u, i) => {
      const on = i === this.at,
        g = u.o.group;
      g.position.set(on ? 0 : BAY(i), 0, on ? 0 : BAY_Z);
      g.rotation.y = Math.PI + (on ? this.turn : (i - 2.5) * -0.05);
      const live = on && this.lit && !shut,
        beat = (this.sweep * 0.95) % 2,
        side = beat < 1 ? -1 : 1,
        swell = Math.sin((beat % 1) * Math.PI) ** 0.7; // left, right, left: about one flash a second, rising and falling
      const p = this.poseOf;
      p.dt = dt;
      p.t = this.t;
      p.siren = live ? side * (calm ? 0.6 : 0.12 + 0.88 * swell) : 0;
      p.flash = on && !shut ? 0.22 * ease(dark) : 0.02;
      u.o.update(p);
      if (live) this.siren = p.siren;
    });
  }

  // ---------- the stand ----------
  stage(dt, stand, calm) {
    const key = stand ? this.item + (this.view === 'work' ? this.step : '') : null,
      now = this.shown;
    if (now?.key !== key && (this.grow <= 0 || calm)) {
      if (now) this.holder.remove(now.o);
      this.shown = null;
      const o = key && (this.view === 'work' ? SHOW[this.item]?.(this.step) : gadget(this.item));
      if (o) {
        this.holder.add(o);
        this.shown = { key, o, size: o.userData.size, work: this.view === 'work' };
        this.spin = 0;
      }
    }
    const s = this.shown;
    this.stand.visible = !!s;
    if (!s) {
      this.grow = 0;
      return;
    }
    const to = s.key === key ? 1 : 0;
    this.grow = calm ? to : clamp(this.grow + (to ? dt / 0.3 : -dt / 0.14), 0, 1);
    const at = s.work ? BENCH : STORE,
      disc = Math.max(0.24, Math.hypot(s.size[0], s.size[2]) / 2) + 0.05,
      e = ease(this.grow);
    this.stand.position.set(at[0], 0, at[1]);
    this.disc.scale.set(disc, 1, disc);
    this.holder.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * e));
    this.holder.position.y = TOP - (1 - e) * 0.06;
    this.holder.visible = e > 0.05;
    if (!calm) this.spin += dt * 0.22;
    // the best side of a piece looks to -z: turn it to the eye to begin with, a little from the side
    const turn = (s.work ? -Math.PI / 2 : Math.PI / 2) + Math.PI - 0.38 + this.spin;
    this.holder.rotation.y = turn;
    this.disc.rotation.y = turn;
  }

  // ---------- lamps ----------
  lamps() {
    const n = this.near,
      c = Math.cos(Math.PI + this.turn),
      s = Math.sin(Math.PI + this.turn),
      list = [];
    for (const l of this.lights) {
      let k = l.of ? n[l.of] : 1;
      if (l.table) k *= this.glow;
      if (l.shut) k *= this.shut[this.at] ? 1 : 0;
      if (l.siren) k *= this.siren * l.siren > 0 ? Math.abs(this.siren) : 0;
      if (l.turn) k *= 0.55 + 0.45 * Math.sin(this.t * 2.6 + l.turn);
      if (k > 0.012) list.push([k, l]);
    }
    if (list.length > NL) list.sort((a, b) => b[0] - a[0]);
    for (let i = 0; i < NL; i++) {
      const p = U.uLamp.value[i],
        q = U.uLampCol.value[i];
      if (!list[i]) {
        p.set(0, -99, 0, 0.1);
        q.set(0, 0, 0, 0);
        continue;
      }
      const [k, l] = list[i];
      if (l.siren) {
        // beside the car's own light bar, on the side that is lit
        this.tmp.set(-l.siren * 1.0 * c, l.y, l.siren * 1.0 * s).applyMatrix4(this.M);
        p.set(this.tmp.x, l.y, this.tmp.z, l.r);
      } else p.set(l.x, l.y, l.z, l.r);
      q.set(l.c[0] * k, l.c[1] * k, l.c[2] * k, l.down);
    }
  }

  // ---------- made once ----------
  build(world) {
    if (this.group) return;
    this.poseOf = { dt: 0, t: 0, speed: 0, brake: 0, siren: 0, flash: 0 };
    this.M = world.path.frame(448, LAT, 0, 0).clone();
    this.look = V3(0, 0, 0);
    this.group = new THREE.Group();
    const inside = (this.inside = new THREE.Group());
    inside.applyMatrix4(this.M);
    this.group.add(inside);
    const { atlas, m, g } = buildRoom(),
      paint = buildPaint(atlas),
      mat = nightMaterial({ map: atlas.tex }),
      glow = glowMaterial();
    mat.uniforms.uNoHead.value = 1;
    this.mats = [mat, glow];
    const light = g.mesh(glow);
    light.renderOrder = 10;
    inside.add(m.mesh(mat), paint.mesh(mat), light);
    this.floor = floorMaterial();
    const geo = new THREE.PlaneGeometry(RIGHT - LEFT, NEAR - FAR).rotateX(-Math.PI / 2);
    geo.translate((LEFT + RIGHT) / 2, 0, (NEAR + FAR) / 2);
    const P = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), P.getZ(i)); // the shader paints by where it is in the room
    inside.add(new THREE.Mesh(geo, this.floor));
    this.roadList = [this.floor];
    this.buildStand(inside, mat, glow);
    this.buildLamps();
    const types = this.C.E.squad();
    this.units = UNITS.map((u, i) => {
      const type = types[u.kind],
        o = dress(type.make(), type, NUMBER[u.id]);
      this.C.E.setLayer(o.group, 1);
      // its beams and glare are made for the road at night: in here they would hide the car
      for (const c of o.group.children) if (c.isMesh && !c.isInstancedMesh && c.renderOrder === 2) c.visible = false;
      inside.add(o.group);
      return { i, o, kind: u.kind, bar: null, level: 0 };
    });
    this.C.E.scene.add(this.group);
  }
  buildStand(inside, mat, glow) {
    const stand = (this.stand = new THREE.Group()),
      base = new Mesher(),
      disc = new Mesher(),
      beam = new Mesher();
    // a flight case on castors with a lit edge
    base.set('#14151c', 0.02, 0.4).cyl(0, 0.08, 0, 0.44, 0.38, 0.56, 8);
    base.set('#0b0b10', 0.01, 0.3).cyl(0, 0.64, 0, 0.5, 0.5, 0.07, 32);
    base.set('#8d93a3', 0.03, 0.85);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * 6.2832;
      base.bar([Math.cos(a) * 0.44, 0.09, Math.sin(a) * 0.44], [Math.cos(a) * 0.38, 0.63, Math.sin(a) * 0.38], 0.022, 6);
    }
    for (const y of [0.09, 0.62])
      for (let i = 0; i < 24; i++)
        base.set('#8d93a3', 0.03, 0.85).box(Math.cos(i * 0.2618) * 0.43, y, Math.sin(i * 0.2618) * 0.43, 0.03, 0.02, 0.03, '');
    for (let i = 0; i < 4; i++)
      base.set('#101016', 0, 0.2).cyl(Math.cos(0.785 + i * 1.571) * 0.32, 0, Math.sin(0.785 + i * 1.571) * 0.32, 0.045, 0.045, 0.08, 10);
    // the top, radius 1
    disc.set('#1a1b23', 0.02, 0.85).cyl(0, TOP - 0.07, 0, 0.95, 1, 0.035, 48);
    disc.set('#e8ecf8', 1.9).cyl(0, TOP - 0.036, 0, 1, 1, 0.01, 48);
    disc.set('#272935', 0.03, 0.9).cyl(0, TOP - 0.026, 0, 1, 0.985, 0.024, 48);
    disc.set('#c9a24a', 0.25, 0.6);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * 6.2832,
        r = i % 9 ? 0.93 : 0.86;
      disc.bar([Math.cos(a) * r, TOP - 0.003, Math.sin(a) * r], [Math.cos(a) * 0.965, TOP - 0.003, Math.sin(a) * 0.965], 0.006);
    }
    beam.set('#fff0d8', 0.05, 2.4);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832,
        b = ((i + 1) / 24) * 6.2832,
        p = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r];
      beam.quad(p(a, 0.8, 0.7), p(b, 0.8, 0.7), p(b, 0.22, 3.9), p(a, 0.22, 3.9));
    }
    this.disc = disc.mesh(mat);
    this.holder = new THREE.Group();
    this.beam = beam.mesh(glow);
    this.beam.renderOrder = 11;
    stand.add(base.mesh(mat), this.disc, this.holder, this.beam);
    stand.visible = false;
    inside.add(stand);
  }
  buildLamps() {
    const lamp = (x, y, z, color, reach, power, o = {}) => {
      const p = V3(x, y, z).applyMatrix4(this.M);
      this.lights.push({ x: p.x, y, z: p.z, r: reach, c: lin(color).map(c => c * power), down: 0, ...o });
    };
    const table = { table: true, of: 'cars' };
    lamp(-2.5, 3.5, 3.1, '#fff0dc', 9.5, 1.75, table); // the frame of light, as four lamps
    lamp(2.8, 3.4, 2.7, '#dfe9ff', 9.5, 1.25, table);
    lamp(0.2, 3.5, -2.3, '#cfe0ff', 7.5, 1.5, table);
    lamp(-3.9, 0.7, 1.6, '#4a78ff', 6, 1.2, table); // a cool edge low along the flank
    for (const s of [-1, 1]) lamp(0, 1.75, 0, '#ff1a10', 8.5, 0.8, { siren: s, of: 'cars' });
    lamp(0, 2.2, -2.9, '#ff2214', 6.5, 2.6, { shut: true, of: 'cars' }); // a locked car: only its edge
    lamp(-5.6, 3.7, -4.9, '#cfe0ff', 7.5, 1.25, { of: 'cars', down: 0.4 });
    lamp(0, 3.7, -5.2, '#cfe0ff', 7, 1.1, { of: 'cars', down: 0.4 });
    lamp(5.6, 3.7, -4.9, '#cfe0ff', 7.5, 1.25, { of: 'cars', down: 0.4 });
    lamp(0, 3.2, -8.5, '#ffb050', 5.5, 1.5, { of: 'cars' });
    lamp(8.3, 1.6, -2.2, '#ff4a90', 7, 1.7);
    for (const [of, at, color, shelf] of [
      ['tools', STORE, '#eef4ff', '#8fd0ff'],
      ['work', BENCH, '#fff0dc', '#ffc070'],
    ]) {
      const s = Math.sign(at[0]);
      lamp(at[0] - s * 0.5, 2.9, at[1] + 0.6, color, 5, 3.0, { of });
      lamp(at[0] - s * 1.7, 1.7, at[1] - 1.3, color, 5, 1.5, { of });
      lamp(at[0] + s * 1.0, 1.5, at[1] - 0.9, shelf, 4, 1.6, { of }); // from behind, for the edge
      lamp(s * 8.5, 2.6, at[1] - 1.4, shelf, 4.5, 1.5, { of });
      lamp(s * 8.5, 2.6, at[1] + 1.4, shelf, 4.5, 1.5, { of });
    }
  }

  // ---------- pictures for the cards ----------
  /** A canvas with the picture of a car (its number), a tool or an upgrade ('up-engine'). It is painted a little later, one a frame */
  photo(key) {
    if (!this.shots.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = 288;
      cv.height = 162;
      this.shots.set(key, cv);
      if (this.group) this.queue.push(key);
      else this.waiting = true;
    }
    return this.shots.get(key);
  }
  photos() {
    if (this.waiting) this.queue = [...this.shots.keys()];
    this.waiting = false;
  }
  shoot(key) {
    const cv = this.shots.get(key),
      W = cv.width,
      H = cv.height,
      r = this.C.E.renderer(),
      up = String(key).startsWith('up-') && key.slice(3),
      car = typeof key === 'number' || up === 'bar',
      scene = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(17.5, W / H, 0.1, 40),
      lamps = U.uLamp.value.map(v => v.clone()),
      cols = U.uLampCol.value.map(v => v.clone());
    let o, back;
    if (car) {
      const u = this.units[up ? 0 : key],
        g = u.o.group;
      back = [g.position.clone(), g.rotation.y, g.parent];
      o = g;
      g.position.set(0, 0, 0);
      g.rotation.y = Math.PI - 0.72;
      this.poseOf.siren = 0;
      this.poseOf.flash = 0.8;
      this.poseOf.dt = 0;
      u.o.update(this.poseOf);
      if (UNITS[u.i].kind !== 3) u.o.fine.glow[3] = 2.4; // both halves of the bar
    } else {
      o = up ? SHOW[up](2) : gadget(key);
      back = [o.position.clone(), o.rotation.y, o.parent];
      o.position.set(0, 0, 0);
      o.rotation.y = Math.PI - 0.42;
    }
    scene.add(o);
    const s = car ? [4.9, UNITS[up ? 0 : key].hull === 'Heavy unit' ? 1.95 : 1.42, 1.9] : o.userData.size,
      big = car ? 1 : Math.max(s[0], s[1] * 1.7, s[2]) / 3.6;
    if (up === 'bar') {
      const b = (this.sample ||= ramBar(3));
      b.position.z = -2.52;
      b.layers.set(1);
      o.add(b);
      cam.position.set(-1.3, 0.95, 7.2);
      cam.lookAt(-1.45, 0.52, 1.75);
      cam.fov = 14;
    } else if (car) {
      cam.position.set(0, 1.75, 11.6);
      cam.lookAt(0, s[1] * 0.47, 0);
      cam.fov = 15.5;
    } else {
      cam.position.set(0, s[1] * 0.5 + big * 2.4, big * 9.6);
      cam.lookAt(0, s[1] * 0.48, 0);
    }
    cam.updateProjectionMatrix();
    cam.layers.enableAll();
    cam.updateMatrixWorld();
    [
      [-3.2, 4, 4.2, 14, 3.2, 3.0, 2.7],
      [4, 3.2, 3.4, 14, 1.7, 1.9, 2.3],
      [0.5, 3.6, -3.8, 12, 2.6, 2.8, 3.4],
      [-5, 0.8, 0.5, 10, 0.4, 0.8, 2.2],
    ].forEach(([x, y, z, rr, a, b, c], i) => {
      U.uLamp.value[i].set(x * (car ? 1 : big), y * (car ? 1 : big), z * (car ? 1 : big), rr);
      U.uLampCol.value[i].set(a, b, c, 0);
    });
    for (let i = 4; i < NL; i++) U.uLampCol.value[i].set(0, 0, 0, 0);
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }),
      was = r.getRenderTarget(),
      clear = r.getClearColor(new THREE.Color()),
      alpha = r.getClearAlpha(),
      auto = r.autoClear;
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.autoClear = true;
    r.render(scene, cam);
    const px = new Uint16Array(W * H * 4);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px);
    r.setRenderTarget(was);
    r.setClearColor(clear, alpha);
    r.autoClear = auto;
    rt.dispose();
    U.uLamp.value.forEach((v, i) => v.copy(lamps[i]));
    U.uLampCol.value.forEach((v, i) => v.copy(cols[i]));
    // everything where it was
    if (up === 'bar') o.remove(this.sample);
    o.position.copy(back[0]);
    o.rotation.y = back[1];
    if (back[2]) back[2].add(o);
    else scene.remove(o);
    const c2 = cv.getContext('2d'),
      img = c2.createImageData(W, H),
      half = THREE.DataUtils.fromHalfFloat;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const a = ((H - 1 - y) * W + x) * 4,
          b = (y * W + x) * 4;
        for (let i = 0; i < 3; i++) img.data[b + i] = 255 * (1 - Math.exp(-half(px[a + i]) * 1.5)) ** (1 / 2.2);
        img.data[b + 3] = 255 * clamp(half(px[a + 3]), 0, 1);
      }
    c2.putImageData(img, 0, 0);
    cv.dataset.done = '1';
  }
}

/** Sealed floor, painted and polished, with the turntable let into it. uv is the place in the room */
function floorMaterial() {
  const f = v => v.toFixed(3);
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uRefl: { value: null }, uRefOn: { value: 1 }, uReflMat: { value: new THREE.Matrix4() }, uSpin: { value: 0 } },
    vertexShader:
      'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU; uniform sampler2D uRefl; uniform float uRefOn, uSpin; uniform mat4 uReflMat; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
    float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }
    float fill(float d){ float f=fwidth(d)*.75; return 1.-smoothstep(-f,f,d); }
    void main(){ if(uMirror>.5) discard; vec2 q=vU; vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist,V=-R; vec3 N=vec3(0.,1.,0.);
      float n1=vnoise(q*.9), n2=vnoise(q*4.2+3.), n3=vnoise(q*31.); vec2 rn=vec2(vnoise(q*3.1)-.5,vnoise(q.yx*2.7+9.)-.5);
      vec3 alb=vec3(.082,.098,.112)*(.8+.28*n1+.1*n2+.08*n3); float shine=.05+.6*pow(1.-clamp(V.y,0.,1.),3.), rough=.12+.3*n1, gloss=.55; vec3 em=vec3(0.);
      // tyre marks in and out of the bays
      float marks=0.; for(int i=0;i<6;i++){ float x=q.x-(-7.5+float(i)*3.); marks=max(marks,max(band(x,.76,.1),band(x,-.76,.1))); } marks*=smoothstep(-2.6,-4.6,q.y)*(.35+.65*n2); alb*=1.-.42*marks;
      // bays: a line between them and across their mouths
      float worn=.6+.4*smoothstep(.2,.55,n2*.6+n3*.4), bx=mod(q.x+9.,3.);
      float line=max(band(bx,0.,.05),band(bx,3.,.05))*step(q.y,-3.72)*step(abs(q.x),9.1); line=max(line,band(q.y,-3.72,.05)*step(abs(q.x),9.05));
      alb=mix(alb,vec3(.62,.44,.06),line*worn);
      // the way out: a lane with yellow edges
      float lane=max(band(q.y,-.72,.04),band(q.y,-3.3,.04))*step(3.4,q.x); alb=mix(alb,vec3(.5,.5,.52),lane*worn);
      // where the stands are: a hatched square each
      vec2 st=vec2(abs(q.x)-${f(BENCH[0])},q.y-${f(BENCH[1])}); float sq=box(st,vec2(1.15)); float hatch=step(.5,fract((st.x+st.y)*2.2)); alb=mix(alb,mix(vec3(.03),vec3(.6,.42,.05),hatch),fill(abs(sq+.09)-.09)*worn);
      // the turntable: steel plate in segments, a hazard ring, a ring of light
      float r=length(q), a=uSpin; vec2 t=mat2(cos(a),-sin(a),sin(a),cos(a))*q; float an=atan(t.y,t.x);
      float disc=fill(r-${f(DISC)}), plate=fill(r-${f(DISC - 0.3)});
      float hz=step(.5,fract(an*36./6.2832)); vec3 ring=mix(vec3(.02),vec3(.62,.44,.05),hz);
      float tread=step(.7,fract((t.x+t.y)*8.))*step(.35,fract((t.x-t.y)*8.))+step(.7,fract((t.x-t.y)*8.+.5))*step(.35,fract((t.x+t.y)*8.+.5)); tread=min(tread,1.)*smoothstep(26.,9.,dist);
      float seam=max(band(mod(an*8./6.2832,1.)*r,0.,.012),max(band(r,1.35,.012),band(r,.42,.012)));
      vec3 steel=vec3(.095,.1,.12)*(.85+.25*n2)*(1.+.5*tread)*(1.-.75*seam);
      alb=mix(alb,ring*worn,disc*(1.-plate)); alb=mix(alb,steel,plate); shine=mix(shine,shine*.85+.03,disc); rough=mix(rough,.2+.25*tread,plate);
      float gap=band(r,${f(DISC + 0.03)},.03); alb*=1.-.9*gap; em+=vec3(1.,.93,.8)*band(r,${f(DISC + 0.1)},.022)*1.5;
      float wall=min(min(q.x-(${f(LEFT)}),${f(RIGHT)}-q.x),min(q.y-(${f(FAR)}),${f(NEAR)}-q.y)); alb*=.4+.6*smoothstep(.0,1.4,wall);
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)+lampLight(vP,N,V,gloss,spec); l=l/(1.+.22*max(l.r,max(l.g,l.b))); vec3 col=alb*l+min(spec,vec3(1.6))*.05+em;
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+rn*.01*min(1.,6./dist); float dn=h21(gl_FragCoord.xy+fract(uTime)*17.); vec3 rc=vec3(0.); float tw=0.;
      for(int i=0;i<9;i++){ float t_=(float(i)+dn)/9.*2.-1.; float w=1.-abs(t_)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.014,t_*.06)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(7.))*w; tw+=w; }
      rc/=tw; if(uRefOn<.5) rc=vec3(.04,.045,.06);
      col+=rc*shine*(1.-.5*max(line,lane)); gl_FragColor=vec4(col,1.); }`,
  });
}
