// Your own garage as a place (`camp.den`): the arches, your cars in them, what you bought, the train on the other line. Rules: js/home.js,
// plan: js/home/plan.js. It comes and goes as the police garage does (js/workshop.js), but is built on the way in and let go on the way out.
import { THREE, U, Mesher, NL, V3, clamp, lin, rng, nightMaterial, glowMaterial } from '../kit.js';
import { Workshop } from '../workshop.js';

import { shelf } from '../cups-ui.js';
import { cupFace, CUP_FACES } from '../cup-faces.js';
import { mechanic } from '../workshop/room.js';
import * as H from '../home.js';
import * as crew from '../crew.js';
import { plan, SIZE, FAR, NEAR, PITCH, TABLE, outOf } from './plan.js';
import { shell, train, lampsOf, leak, openAt, OUT, LINE } from './shell.js';
import { build as thing, blades, fish } from './things.js';
import { floorMaterial } from './floor.js';
import { trophies, hang } from './trophies.js';
import { paintHome, board, Atlas } from './paint.js';
import { snap } from './photo.js';

const LAT = -190, // metres beside the road, well clear of the workshop and the police garage
  UP = 1.02, // how high the lift goes
  EVERY = 21, // seconds between two trains
  PASS = 5.2, // and how long one takes
  GLIDE = ['el', 'd', 'fov', 'x', 'y', 'z', 'sx', 'sy'];
const ease = t => t * t * (3 - 2 * t);
/** Light from above and below and the sky that glossy things mirror, for each choice of lamps */
const AIR = [
  [
    [0.05, 0.04, 0.046],
    [0.034, 0.02, 0.016],
  ],
  [
    [0.082, 0.09, 0.115],
    [0.04, 0.036, 0.036],
  ],
  [
    [0.105, 0.096, 0.09],
    [0.05, 0.042, 0.034],
  ],
  [
    [0.085, 0.05, 0.108],
    [0.05, 0.026, 0.05],
  ],
  [
    [0.1, 0.08, 0.058],
    [0.05, 0.036, 0.024],
  ],
];
const SKY = [
  ['#38241e', '#241a28', '#141228', '#0a0a1c', '#04050f'],
  ['#46506c', '#2c3450', '#1a2038', '#0c1022', '#05070f'],
  ['#6a5a48', '#453a3c', '#24223a', '#0f1024', '#06070f'],
  ['#6a2a5a', '#40205c', '#1e1a4a', '#0e0e2a', '#05061a'],
  ['#7a5c34', '#4c3826', '#201a2a', '#0c0c1c', '#05060f'],
];

export class Den extends Workshop {
  constructor(C) {
    super(C);
    this.tier = 1;
    this.view = 'place'; // or 'cars', 'things', 'looks', 'trophies', 'crew'
    this.item = null;
    this.cars = []; // {id, h, bay}
    this.todo = []; // cars still to be built, one a frame
    this.goneTo = null;
    this.t = 0;
    this.next = 6; // seconds until the train
    this.pass = 0; // seconds it has been passing
    this.dim = 1; // the room goes dark for a moment while it changes
    this.pts = Array.from({ length: 24 }, () => V3(0, 0, 0));
    this.focusAt = V3(0, 1, 0);
    this.shots = new Map(); // pictures for the cards
    this.queue = [];
    this.dressed = false; // the car in the player's place is yours, in its own paint
  }

  // ---------- coming and going ----------
  enter() {
    if (this.on) return;
    this.C.thin(4); // room for the cars that will stand here: with these there are never more than ten
    this.arrive(LAT, 0);
    this.saved.fog = U.uFog.value.clone();
    this.night(...AIR[0], SKY[0]);
    this.key = null;
    this.next = 5;
    this.pass = 0;
    this.pop = 0;
    this.dressed = false;
  }
  leave() {
    if (!this.on) return;
    super.leave();
    U.uFog.value.copy(this.saved.fog);
    this.C.E.hero().group.visible = true;
    this.clearCars();
    this.clearRoom();
    // the sheets go off the graphics card; their pictures stay
    this.P.atlas.tex.dispose();
    this.B?.tex.dispose();
    this.B = null;
  }
  /** Called by the screen each time it is drawn. view, item: what to look at (a thing, 'wall', 'floor', 'light', a car), tier: a step to look at, looks: a look being tried on */
  show({ view = 'place', item = null, tier = H.tier(this.C.career.state) || 1, looks = null, bought = null }) {
    this.measure = true;
    const st = this.C.career.state,
      L = { ...H.looks(st, tier), ...looks };
    if (view !== this.view || item !== this.item) {
      const d = this.C.E.rig.drag;
      d.x = d.y = 0;
      d.zoom = 1;
    }
    Object.assign(this, { view, item });
    const real = tier === H.tier(st),
      room = [tier, L.wall, L.floor, L.light].join(),
      stuff = real
        ? H.THINGS.filter(t => H.has(st, t.id)).map(t => t.id)
        : H.THINGS.filter(t => H.has(st, t.id) || t.from < tier).map(t => t.id), // a step you do not have yet is shown as it could be
      things = [tier, !!H.tier(st), stuff.join(), st.rise?.home?.sign || 0].join();
    if (room !== this.key) {
      const first = this.key == null,
        same = !first && this.tier === tier && this.key.split(',')[1] === String(L.wall) && this.key.split(',')[3] === String(L.light);
      this.key = room;
      this.tier = tier;
      this.looks = L;
      this.p = plan(tier);
      if (!same) this.buildShell();
      this.floorLook();
      if (!first && !same) this.dim = 0.25;
    }
    if (this.wallO) this.wallO.visible = !!H.tier(st);
    if (things !== this.keyT) {
      this.keyT = things;
      this.buildThings(stuff);
    }
    const ghost = view === 'things' && item && !stuff.includes(item) && this.p.at[item] ? item : null;
    if (ghost !== this.ghostOf) this.buildGhost(ghost);
    if (bought) this.pop = 1;
    this.park(tier);
  }

  // ---------- what stands in it ----------
  clearRoom() {
    for (const k of ['shellO', 'stuffO', 'ghostO', 'wallO']) this.let(k);
    this.key = this.keyT = this.ghostOf = null;
    this.trainO?.geometry.dispose();
    this.trainO?.removeFromParent();
    this.floor.geometry_?.dispose();
    this.floorO?.removeFromParent();
    this.trainO = this.floorO = null;
  }
  /** Everything of one kind off the stage and off the graphics card */
  let(k) {
    const o = this[k];
    if (!o) return;
    o.traverse(x => x.geometry?.dispose());
    o.removeFromParent();
    this[k] = null;
  }
  put(k, list) {
    this.let(k);
    const o = (this[k] = new THREE.Group());
    for (const [m, light] of list) {
      if (!m || m.empty) continue;
      const mesh = m.mesh(light ? this.mats[1] : this.mats[0]);
      if (light) {
        mesh.renderOrder = 10;
        mesh.layers.set(1); // not in the small pictures that paintwork mirrors
      }
      o.add(mesh);
    }
    this.inside.add(o);
    return o;
  }
  buildShell() {
    const p = this.p,
      { m, g } = shell(this.P, p, this.looks),
      st = this.C.career.state;
    this.put('shellO', [[m], [g, 1]]);
    // the wall of what you have won, and whoever is there
    this.B?.tex.dispose();
    const B = (this.B = board()),
      w = new Mesher(),
      l = new Mesher();
    for (const x of [w, l]) x.move(p.wall.x, 0, p.wall.z, Math.PI / 2);
    this.won = trophies(st);
    const cups = hang({
      m: w,
      g: l,
      B,
      Atlas,
      t: this.won,
      face: id => (CUP_FACES.includes(id) ? cupFace(id) : null),
      shelf,
      state: st,
    });
    B.tex.needsUpdate = true;
    this.mats[2].uniforms.uMap.value = B.tex;
    const wall = this.put('wallO', [[l, 1]]);
    wall.visible = !!H.tier(st); // nothing of yours hangs in a place that is to let
    wall.add(w.mesh(this.mats[2]));
    if (cups) {
      const o = new THREE.Group();
      o.position.set(p.wall.x, 0, p.wall.z);
      o.rotation.y = Math.PI / 2;
      const q = cups.g.mesh(this.mats[1]);
      q.renderOrder = 10;
      o.add(cups.m.mesh(this.mats[0]), q);
      wall.add(o);
    }
    wall.traverse(o => o.layers.set(3)); // the wet floor does without it: draw calls
    this.lampsShell = lampsOf(p, this.looks.light).map(q => [...q]);
    p.arches.forEach((x, i) => {
      const open = openAt(p, i);
      this.lampsShell.push([x, open ? 1.2 : 1.9, FAR - (open ? 0.9 : -0.5), leak(i), open ? 6.5 : 4.5, open ? 1.9 : 0.9, 0]);
    });
    this.lampsShell.push(
      [p.wall.x + 1.3, 2.35, p.wall.z - 0.7, '#ffe0b0', 4.2, 1.5, 0],
      [p.crew.x, 1.75, p.crew.z, '#ffc890', 4.6, 1.5, 0],
    );
    if (p.n === 5)
      for (const a of [0.6, 2.7, 4.8])
        this.lampsShell.push([TABLE[0] + Math.cos(a) * 1.9, 3.4, TABLE[1] + Math.sin(a) * 1.9, '#ffe9c8', 7, 2.0, 0]);
    this.stage_();
    const air = AIR[this.looks.light],
      u = U.uAmb.value;
    u[0].set(...air[0]);
    u[1].set(...air[1]);
    SKY[this.looks.light].forEach((c, i) => U.uSky.value[i].set(...lin(c)));
  }
  /** The floor and the train, which know only how wide it all is */
  stage_() {
    const W = this.p.n * (PITCH / 2),
      wide = W + 7,
      geo = new THREE.PlaneGeometry(wide * 2, NEAR - OUT).rotateX(-Math.PI / 2);
    geo.translate(0, 0, (NEAR + OUT) / 2);
    const Q = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < Q.count; i++) uv.setXY(i, Q.getX(i), Q.getZ(i));
    this.floorO?.geometry.dispose();
    this.floorO?.removeFromParent();
    this.floorO = new THREE.Mesh(geo, this.floor);
    this.floor.geometry_ = geo;
    this.inside.add(this.floorO);
    if (!this.trainO) {
      this.trainO = train().mesh(this.mats[0]);
      this.trainO.visible = false;
      this.inside.add(this.trainO);
    }
  }
  floorLook() {
    const u = this.floor.uniforms;
    u.uLook.value = this.looks.floor;
    u.uN.value = this.p.n;
    u.uDisc.value = this.p.n === 5 ? 1 : 0;
  }
  /** Draws a thing into m and g at its place, its lamps into `lamps` */
  one(id, m, g, lamps) {
    const a = this.p.at[id],
      own = [],
      st = this.C.career.state;
    if (!a) return;
    m.move(a.x, a.y, a.z, a.ry, 0, 0, a.s);
    g.move(a.x, a.y, a.z, a.ry, 0, 0, a.s);
    thing(id, { m, g, P: this.P, r: rng(id.length * 31 + 7), lamps: own, words: st.rise?.home?.sign || 0, now: new Date(), up: UP });
    m.pop();
    g.pop();
    const c = Math.cos(a.ry),
      s = Math.sin(a.ry);
    for (const [x, y, z, ...rest] of own) lamps.push([a.x + x * c + z * s, a.y + y, a.z - x * s + z * c, ...rest, 0]);
  }
  buildThings(ids) {
    const m = new Mesher(),
      g = new Mesher(),
      lamps = (this.lampsThings = []);
    for (const id of ids) this.one(id, m, g, lamps);
    if (!H.tier(this.C.career.state)) {
      // nobody's yet: a board in the big window says so
      const x = this.p.arches[this.p.first];
      m.set('#17131c', 0.01)
        .bar([x - 0.3, 3.55, FAR + 0.3], [x - 0.3, 4.1, FAR + 0.1], 0.012)
        .bar([x + 0.3, 3.55, FAR + 0.3], [x + 0.3, 4.1, FAR + 0.1], 0.012);
      m.set('#ffffff', 0.95, 0.1, 1).sign(this.P.rent, x, 2.7, FAR + 0.3, 0.78);
      g.set('#ff5a3a', 0.2, 0, 1).quad(
        [x - 1, 2.2, FAR + 0.34],
        [x + 1, 2.2, FAR + 0.34],
        [x + 1, 4.0, FAR + 0.34],
        [x - 1, 4.0, FAR + 0.34],
      );
    }
    // whoever drives with you sits in their corner, three at most: the rest are out
    const folk = crew.members(this.C.career.state) || [];
    folk.slice(0, 3).forEach((_, i) => {
      const { x, z } = this.p.crew,
        a = [2.5, 0.9, -0.9][i];
      m.move(x + Math.cos(a) * 0.95, 0, z + Math.sin(a) * 0.95 - 0.1, -a - Math.PI / 2);
      mechanic(m);
      m.pop();
    });
    const o = this.put('stuffO', [[m], [g, 1]]);
    this.lifted = ids.includes('lift');
    this.moving(o, ids);
  }
  /** What moves by itself: the fan's blades, the fish */
  moving(o, ids, keep = 'live') {
    const L = (this[keep] = {});
    for (const id of ['fan', 'tank']) {
      if (!ids.includes(id) || !this.p.at[id]) continue;
      const a = this.p.at[id],
        m = new Mesher(),
        q = new THREE.Group();
      q.rotation.order = 'YXZ';
      if (id === 'fan') {
        blades(m);
        q.position.set(a.x, a.y + 0.62, a.z + 0.1);
        q.add((L.fan = m.mesh(this.mats[0])));
      } else {
        fish(m, rng(5));
        q.position.set(a.x + 0.33, 0, a.z);
        q.rotation.y = a.ry;
        q.scale.set(1.05, 1, 0.26);
        q.add((L.tank = m.mesh(this.mats[0])));
      }
      q.traverse(x => x.layers.set(3));
      o.add(q);
    }
  }
  /** Something you look at and do not have yet, at its place */
  buildGhost(id) {
    this.let('ghostO');
    this.ghostOf = id;
    this.lampsGhost = [];
    this.liveGhost = {};
    if (!id) return;
    const m = new Mesher(),
      g = new Mesher();
    this.one(id, m, g, this.lampsGhost);
    this.moving(this.put('ghostO', [[m], [g, 1]]), [id], 'liveGhost');
  }

  // ---------- your cars ----------
  clearCars() {
    for (const c of this.cars) if (c.h) c.h.dispose();
    this.cars = [];
    this.todo = [];
  }
  /** Each of them at its bay. Those not built yet follow, one a frame */
  park(tier) {
    const st = this.C.career.state,
      ids = H.parked(st, tier),
      was = this.cars;
    this.cars = ids.map((id, i) => {
      return { id, h: null, ...was.find(c => c.id === id), bay: this.p.bays[i] };
    });
    for (const o of was) if (o.h && !this.cars.some(c => c.h === o.h)) o.h.dispose();
    this.todo = this.cars.filter(c => !c.h);
  }
  make(c) {
    const { E, career } = this.C,
      h = E.buildCar(c.id, { detail: 'rival' });
    h.setLook(career.state.cars[c.id].look || {});
    h.setParts(career.worn(c.id));
    E.setLayer(h.group, 1);
    this.inside.add(h.group);
    h.update(this.poseOf);
    // their lamps are off, and the floor paints the dark under them
    h.shade.visible = false;
    for (const o of h.group.children) if (o.material === h.parts.glowM) o.visible = false;
    for (const o of h.group.children)
      if (o.isInstancedMesh) {
        o.computeBoundingSphere();
        o.frustumCulled = true;
      }
    c.panes = [];
    h.group.traverse(o => o.isMesh && o.visible && o.material.transparent && c.panes.push(o));
    c.h = h;
  }
  /** Which bay a car stands in: number in `cars`, or -1 */
  bayOf(id) {
    return this.cars.findIndex(c => c.id === id);
  }
  stand(dt) {
    const u = this.floor.uniforms.uCars.value,
      calm = this.still.matches;
    u.forEach(v => (v.w = 0));
    if (!calm && !this.C.E.rig.drag.on) this.spin += dt * 0.13;
    this.floor.uniforms.uSpin.value = this.spin;
    this.C.E.hero().group.visible = false; // out of sight: the plainer copies here cost a fifth of its draw calls
    this.cars.forEach((c, i) => {
      const g = c.h?.group;
      if (!g) return;
      const { bay } = c,
        y = bay.lift && this.lifted ? UP + 0.05 : 0,
        ry = Math.PI + (bay.table ? this.spin : bay.lift && this.lifted ? 0 : bay.ry);
      for (const o of c.panes) o.layers.set(this.view === 'cars' || bay.table ? 1 : 3); // from afar the floor mirrors a car without its windows
      g.position.set(bay.x, y, bay.z);
      g.rotation.set(0, ry, 0);
      u[i].set(bay.x, bay.z, ry, y ? 0.35 : 0.86);
    });
  }

  // ---------- the camera ----------
  /** The part of the picture the screen leaves free, as in the police garage */
  layout(w, h) {
    const f = this.free,
      box = q => document.querySelector(q)?.getBoundingClientRect(),
      info = box('.dp-info');
    if (!info) return super.layout(w, h);
    const head = box('.dp-head'),
      strip = box('.dp-strip');
    let x0 = 0,
      y1 = strip ? strip.top : h;
    if (info.width > w * 0.7) y1 = Math.min(y1, info.top);
    else x0 = info.right;
    f.x = clamp(x0 / w, 0, 0.7);
    f.y = clamp((head ? head.bottom : 0) / h, 0, 0.4);
    f.w = 1 - f.x;
    f.h = clamp(y1 / h - f.y, 0.15, 1);
  }
  /** Look from an eye to a point: az, el, d and the middle of the picture */
  from(e, t, fov) {
    const g = this.goal,
      x = e[0] - t[0],
      y = e[1] - t[1],
      z = e[2] - t[2];
    g.x = t[0];
    g.y = t[1];
    g.z = t[2];
    g.d = Math.hypot(x, y, z);
    g.az = Math.atan2(x, z);
    g.el = Math.asin(y / g.d);
    g.fov = fov;
  }
  /** Points that must be in the picture: a box round (x, y, z), turned by ry */
  frame_(x, y0, z, ry, w, h, d) {
    const c = Math.cos(ry),
      s = Math.sin(ry);
    for (let i = 0; i < 8; i++) {
      const a = (i & 1 ? w : -w) / 2,
        b = i & 4 ? d : 0;
      this.pts[this.n++].set(x + a * c + b * s, i & 2 ? y0 + h : y0, z - a * s + b * c);
    }
  }
  aim(cam, dt, w, h) {
    const E = this.C.E,
      d = E.rig.drag,
      calm = this.still.matches,
      p = this.p;
    if (!p) return;
    if (this.fresh) {
      d.x = d.y = 0;
      d.zoom = 1;
      this.fresh = false;
    }
    if (!d.on) d.t = 9; // or the orbit camera would turn the angle by itself
    d.x = clamp(d.x, -0.75, 0.75);
    d.y = clamp(d.y, -0.16, 0.45);
    d.zoom = clamp(d.zoom, 0.6, 1.15);
    if (this.measure || w !== this.w || h !== this.h) {
      this.layout(w, h);
      this.w = w;
      this.h = h;
      this.measure = false;
    }
    this.t += dt;
    if (this.todo.length) this.make(this.todo.shift());
    else if (this.queue.length) this.shoot(this.queue.shift());
    this.rail(dt, calm);
    this.stand(dt);
    this.dim = Math.min(1, this.dim + dt * 1.6);
    this.pop = Math.max(0, (this.pop || 0) - dt * 1.4);
    if (this.live?.fan) this.live.fan.rotation.z = this.t * 1.7;
    if (this.liveGhost?.fan) this.liveGhost.fan.rotation.z = this.t * 1.7;
    for (const L of [this.live, this.liveGhost]) if (L?.tank) L.tank.rotation.y = this.t * 0.28;

    const free = this.free,
      aspect = w / h,
      wide = (free.w * w) / (free.h * h), // shape of what is left of the picture
      g = this.goal,
      slow = calm ? 0 : Math.sin(this.t * 0.11);
    this.n = 0;
    let fillX = 0.86,
      fillY = 0.82,
      near = 2.2,
      fitIt = true;
    const v = this.view,
      at = v === 'things' && p.at[this.item],
      bay = v === 'cars' && this.cars[this.bayOf(this.item)]?.bay;
    if (bay) {
      const y = bay.lift && this.lifted ? UP : 0;
      g.x = bay.x;
      g.y = 0.62 + y * 0.8;
      g.z = bay.z;
      g.az = bay.table ? 0.12 : 0.3 * (p.n === 1 ? 1 : Math.sign(-bay.x) || 1);
      g.el = 0.115 + d.y;
      g.fov = 36;
      if (bay.table)
        for (const a of [0, 0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5])
          this.pts[this.n++].set(bay.x + Math.cos(a) * 2.35, a % 2 < 1 ? 0.05 : 1.35, bay.z + Math.sin(a) * 2.35);
      else this.frame_(bay.x, y, bay.z - 2.2, 0, 2.6, 1.4, 4.4);
      near = 4;
    } else if (at) {
      const s = SIZE[this.item],
        [nx, nz] = outOf(at),
        flat = at.wall === 'floor';
      g.x = at.x + nx * s[1] * 0.4;
      g.y = at.y + s[2] * 0.48;
      g.z = at.z + nz * s[1] * 0.4;
      const k = at.s || 1;
      g.el = (at.y > 2 ? -0.14 : this.item === 'map' || this.item === 'cat' ? 0.3 : this.item === 'locker' ? 0.02 : 0.13) + d.y;
      g.fov = 38;
      this.frame_(at.x, at.y, at.z, at.ry, s[0] * 1.05 * k, s[2] * k * (flat ? 1.15 : 1), flat ? 3 : s[1]);
      fillX = 0.72;
      fillY = 0.72;
      near = Math.max(1.7, s[2] * 1.2);
      // from whichever side the cars leave most room
      let best = -1;
      for (const a of at.wall === 'far' ? [0.12] : flat ? [0.3, -0.3] : [0.42, -0.42, 0.72, -0.72, 0.98, -0.98, 1.2, -1.2, 0.12]) {
        const was = g.az;
        g.az = at.ry + a;
        const room = Math.min(this.reach(g), Math.max(s[0], s[2]) * 1.9) - Math.abs(a) * 0.9 + (this.side === a ? 0.15 : 0);
        if (room > best) {
          best = room;
          this.side = a;
        } else g.az = was;
      }
    } else if (v === 'trophies') {
      g.x = p.wall.x + 0.1;
      g.y = 1.62;
      g.z = p.wall.z;
      g.az = Math.PI / 2 - 0.12 + slow * 0.06;
      g.el = 0.02 + d.y;
      g.fov = 40;
      this.frame_(p.wall.x, 0.72, p.wall.z, Math.PI / 2, 4.7, this.won?.cups.length || this.won?.areas.length ? 2.4 : 1.75, 0.2);
      fillX = 0.97;
      fillY = 0.92;
    } else if (v === 'crew') {
      this.from(
        [Math.min(p.R - 0.5, p.crew.x + 3.0), 1.65, p.crew.z - 3.3],
        [p.crew.x - 0.25, 0.98, p.crew.z + 0.1],
        wide > 1.15 ? 42 : 66,
      );
      fitIt = false;
    } else {
      // the whole of it: from the lounge to the shutters, over a corner where there is width
      const looks = v === 'looks' && this.item,
        n = p.n,
        far = wide > 1.15 ? 1 : 0,
        // in front of the furniture along the near wall, a little to the right
        [eye, mid] = [
          [
            [0.7, 1.72, 6.9],
            [-0.35, 1.25, -2.6],
          ],
          [
            [3.1, 1.72, 6.3],
            [-0.9, 1.2, -2.4],
          ],
          [
            [4.3, 1.8, 5.1],
            [-1.5, 1.1, -1.9],
          ],
          [
            [5.6, 1.85, 4.9],
            [-1.9, 1.05, -1.7],
          ],
          [
            [6.9, 2.0, 5.0],
            [-1.7, 1.0, -0.5],
          ],
        ][n - 1].map(q => [...q]);
      if (looks === 'floor') ((eye[1] = 2.35), (mid[1] = 0.35));
      if (looks === 'light') ((eye[1] = 1.15), (mid[1] = 2.35));
      if (looks === 'wall') ((eye[1] = 1.6), (mid[1] = 1.55), (mid[0] -= 1));
      if (!far) ((mid[0] = eye[0] * 0.2 + slow * (n > 1 ? p.R * 0.45 : 0.25)), (eye[0] = n === 1 ? 0.6 : eye[0] * 0.45));
      else mid[0] += slow * 0.35;
      this.from(eye, mid, wide > 1.15 ? (n === 1 ? 56 : 52) : 58);
      // a wide screen with a sheet over its left side keeps the same width of room
      const tan = Math.tan((g.fov * Math.PI) / 360) * (far ? clamp(1.75 / wide, 0.82, 1.25) : clamp(1.05 / wide, 1, 1.5));
      g.fov = (Math.atan(tan) * 360) / Math.PI;
      g.fov = (Math.atan(Math.tan((g.fov * Math.PI) / 360) / Math.max(free.h, 0.35)) * 360) / Math.PI;
      g.fov = Math.min(g.fov, 84);
      g.el += d.y * 0.6;
      fitIt = false;
    }
    g.az += d.x;
    g.el = clamp(g.el, -0.3, 0.8);
    if (fitIt) this.fit(g, free.w * fillX, free.h * fillY, aspect, near);
    g.d = Math.min(this.reach(g), g.d * d.zoom);
    g.sx = free.x * 2 + free.w - 1;
    g.sy = 1 - (free.y * 2 + free.h);

    const c = this.pose,
      k = this.snap || calm ? 1 : 1 - Math.exp(-dt * 4.6);
    let round = g.az - c.az;
    round -= Math.round(round / 6.2832) * 6.2832;
    c.az += round * k;
    for (const key of GLIDE) c[key] += (g[key] - c[key]) * k;
    this.snap = false;
    const ce = Math.cos(c.el),
      eye = cam.position,
      shake = this.pass > 0 && !calm ? this.near_() * 0.0035 : 0;
    eye.set(c.x + Math.sin(c.az) * ce * c.d, c.y + Math.sin(c.el) * c.d + Math.sin(this.t * 41) * shake, c.z + Math.cos(c.az) * ce * c.d);
    this.clear(eye);
    this.focusAt.set(c.x, c.y, c.z).lerp(eye, 0.32);
    eye.applyMatrix4(this.M);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look.set(c.x, c.y, c.z).applyMatrix4(this.M));
    cam.fov = c.fov;
    cam.near = 0.08;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] -= c.sx;
    cam.projectionMatrix.elements[9] -= c.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uHeadCol.value.set(0, 0, 0);
    U.uFog.value.set(0.0022, 1.35, 0.55);
  }
  /** Never in a wall or a pier, whatever the glide does */
  clear(e) {
    const { p } = this;
    e.x = clamp(e.x, p.L + 0.35, p.R - 0.35);
    e.y = clamp(e.y, 0.25, 3.4);
    e.z = clamp(e.z, FAR + 0.5, NEAR - 0.35);
    for (const x of p.piers)
      for (const [a, b] of [
        [-1.2, 0.4],
        [FAR, FAR + 1],
      ])
        if (Math.abs(e.x - x) < 0.6 && e.z > a && e.z < b) {
          if (b === 0.4 && b - e.z < 0.6 - Math.abs(e.x - x) + 0.2) e.z = b;
          else e.x = x + (e.x < x ? -0.6 : 0.6);
        }
  }
  reach(g) {
    const ce = Math.cos(g.el),
      x = Math.sin(g.az) * ce,
      y = Math.sin(g.el),
      z = Math.cos(g.az) * ce,
      { p } = this;
    let t = 20;
    if (x > 1e-4) t = Math.min(t, (p.R - 0.4 - g.x) / x);
    if (x < -1e-4) t = Math.min(t, (p.L + 0.4 - g.x) / x);
    if (z > 1e-4) t = Math.min(t, (NEAR - 0.4 - g.z) / z);
    if (z < -1e-4) t = Math.min(t, (FAR + 0.6 - g.z) / z);
    if (y > 1e-4) t = Math.min(t, (3.4 - g.y) / y);
    // nor behind a pier or one of the cars, when it is a thing that is looked at
    if (this.view === 'things')
      for (let d = 0.5; d < t; d += 0.12) {
        const ex = g.x + x * d,
          ey = g.y + y * d,
          ez = g.z + z * d;
        let shut = p.piers.some(q => Math.abs(ex - q) < 0.7 && ((ez > -1.5 && ez < 0.7) || ez < FAR + 1.2));
        for (const { bay } of this.cars) {
          if (shut || d < 0.9 || (bay.lift && this.item === 'lift')) continue;
          const c = Math.cos(bay.ry),
            s = Math.sin(bay.ry),
            a = ex - bay.x,
            b = ez - bay.z,
            up = bay.lift && this.lifted;
          shut =
            ey > (up ? UP - 0.3 : 0) && ey < (up ? UP + 1.45 : 1.5) && Math.abs(a * c - b * s) < 1.05 && Math.abs(a * s + b * c) < 2.45;
        }
        if (shut) t = d - 0.15;
      }
    return Math.max(0.6, t);
  }

  // ---------- the train ----------
  /** 0 to 1: how much of it is before the window now */
  near_() {
    const t = this.pass / PASS;
    return this.pass > 0 ? clamp(Math.min(t, 1 - t) * 4, 0, 1) : 0;
  }
  rail(dt, calm) {
    const { P } = this.C.E;
    if (this.pass > 0) {
      const was = this.pass;
      this.pass += dt;
      if (Math.floor(was / 0.42) !== Math.floor(this.pass / 0.42))
        P.wild?.('wheels', 0.42 * this.near_(), clamp((this.pass / PASS) * 2 - 1, -0.7, 0.7), 0.5);
      if (this.pass > PASS) {
        this.pass = 0;
        this.next = EVERY;
        this.way = -(this.way || 1);
      }
    } else if ((this.next -= dt) <= 0) this.pass = 0.001;
    const o = this.trainO;
    if (!o) return;
    o.visible = this.pass > 0;
    o.position.x = (this.way || 1) * (this.pass / PASS - 0.5) * (calm ? 90 : 116);
    this.floor.uniforms.uShake.value = this.near_();
  }

  // ---------- lamps ----------
  lamps() {
    const list = (this.list_ ||= []),
      f = this.focusAt,
      bulbs = this.looks?.light === 0,
      add = (q, k) => {
        const dx = q[0] - f.x,
          dy = q[1] - f.y,
          dz = q[2] - f.z,
          far = (dx * dx + dy * dy * 0.4 + dz * dz) / (q[4] * q[4]);
        list.push([(q[5] * k) / (0.35 + far), q, k]);
      };
    list.length = 0;
    const train = this.near_();
    (this.lampsShell || []).forEach((q, i) => {
      // bulbs on old wires: never quite still, and a dip when the train is over the points
      const k =
        bulbs && q[3] === '#ffb468'
          ? 1 -
            0.05 * Math.sin(this.t * (3.1 + i)) * Math.sin(this.t * 1.7 + i * 2) -
            train * 0.35 * (Math.sin(this.t * 23 + i * 4) > 0.3 ? 1 : 0.2)
          : 1;
      add(q, k);
    });
    for (const q of this.lampsThings || []) add(q, 1);
    for (const q of this.lampsGhost || []) add(q, 1);
    if (train > 0) {
      const z = (this.trainLamp ||= [0, 4.6, LINE + 3.2, '#ffdca0', 17, 3.4, 0]);
      z[0] = Math.sin(this.t * 9) * 3;
      add(z, train * (0.72 + 0.28 * Math.sin(this.t * 31)));
      list[list.length - 1][0] = 9; // always among the twelve
    }
    list.sort((a, b) => b[0] - a[0]);
    const cut = list[NL]?.[0] || 0,
      pop = 1 + (this.pop || 0) * 0.7;
    for (let i = 0; i < NL; i++) {
      const p = U.uLamp.value[i],
        c = U.uLampCol.value[i];
      if (!list[i]) {
        p.set(0, -99, 0, 0.1);
        c.set(0, 0, 0, 0);
        continue;
      }
      const [s, q, k] = list[i],
        b = k * q[5] * ease(clamp((s - cut) / (cut * 0.35 + 0.001), 0, 1)) * this.dim * pop, // the last ones fade in, so none pops
        [r, gg, bb] = (this.cols_ ||= new Map()).get(q[3]) || (this.cols_.set(q[3], lin(q[3])), this.cols_.get(q[3]));
      this.tmp.set(q[0], q[1], q[2]).applyMatrix4(this.M);
      p.set(this.tmp.x, this.tmp.y, this.tmp.z, q[4]);
      c.set(r * b, gg * b, bb * b, q[6] || 0);
    }
  }

  // ---------- pictures for the cards ----------
  /** A canvas with the picture of a thing ('neon') or of a car of yours ('car-momo'), painted a little later, one a frame */
  photo(key) {
    const st = this.C.career.state,
      car = key.startsWith('car-') && key.slice(4),
      name = car ? key + JSON.stringify([st.cars[car]?.look, st.cars[car]?.parts]) : key;
    if (!this.shots.has(name)) {
      const cv = document.createElement('canvas');
      cv.width = 216;
      cv.height = 128;
      this.shots.set(name, cv);
      this.queue.push([cv, car, key]);
    }
    return this.shots.get(name);
  }
  shoot([cv, car, key]) {
    const { E, career } = this.C;
    if (!car) {
      const m = new Mesher(),
        lamps = [];
      thing(key, { m, g: new Mesher(), P: this.P, r: rng(key.length * 31 + 7), lamps, words: 0, now: new Date(), up: 0.2 });
      if (key === 'fan') {
        m.move(0, 0.62, 0.1);
        blades(m);
        m.pop();
      }
      // turned and centred by what is really there
      const o = m.mesh(this.mats[0]),
        q = new THREE.Vector3(),
        mid = new THREE.Vector3();
      o.geometry.computeBoundingBox();
      o.geometry.boundingBox.getCenter(mid);
      o.geometry.boundingBox.getSize(q);
      o.position.set(-mid.x, -o.geometry.boundingBox.min.y, -mid.z);
      const turn = new THREE.Group();
      turn.add(o);
      turn.rotation.y = -0.4;
      snap(E.renderer(), turn, [q.x * 0.92 + q.z * 0.4, q.y, q.z], cv);
      o.geometry.dispose();
      return;
    }
    if (!career.state.cars[car]) return;
    const h = E.buildCar(car, { detail: 'rival' });
    h.setLook(career.state.cars[car].look || {});
    h.setParts(career.worn(car));
    E.setLayer(h.group, 1);
    h.update(this.poseOf);
    h.group.rotation.y = Math.PI - 0.72;
    // its lights on the road and the dark under it would stand in the air here
    h.group.traverse(o => {
      if (!o.material?.transparent) return;
      o.geometry.computeBoundingBox();
      if (o.material.blending === THREE.AdditiveBlending || o.geometry.boundingBox.max.y < 0.2) o.visible = false;
    });
    snap(E.renderer(), h.group, [4.9, 1.42, 1.9], cv, { car: true });
    h.dispose();
  }

  // ---------- made once ----------
  build(world) {
    if (this.group) return;
    this.poseOf = { dt: 0, t: 0, speed: 0, lights: false };
    this.M = world.path.frame(448, LAT, 0, 0).clone();
    this.turnOf = new THREE.Quaternion().setFromRotationMatrix(this.M);
    this.look = V3(0, 0, 0);
    this.group = new THREE.Group();
    this.inside = new THREE.Group();
    this.inside.applyMatrix4(this.M);
    this.group.add(this.inside);
    this.P = paintHome();
    const mat = nightMaterial({ map: this.P.atlas.tex, own: true }),
      wall = nightMaterial({ own: true });
    for (const q of [mat, wall]) q.uniforms.uNoHead.value = 1;
    this.mats = [mat, glowMaterial({ own: true }), wall];
    this.floor = floorMaterial();
    this.roadList = [this.floor];
    this.C.E.scene.add(this.group);
  }
}
