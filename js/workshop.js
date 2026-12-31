// Night Owl Tuning from the inside: the room the garage screens are seen in, its lamps, its camera and the stand a part is shown on.
// The room is built in js/workshop/room.js, well away from the road, on the first visit.
import { THREE, U, GLSL, Mesher, NL, V3, clamp, lin, nightMaterial, glowMaterial } from './kit.js';
import { buildRoom, mechanic, LEFT, RIGHT, FRONT, BACK } from './workshop/room.js';
import { piece } from './parts3d.js';
import { PART_IDS } from './career.js';
import { HULL } from './crash.js';
import { shelf } from './cups-ui.js';

const DI = 0, // the district the room borrows, hidden while we are in it
  S0 = 448,
  LAT = -60,
  NOSE = 0.75, // where the car's nose points: radians from the back wall (+z) towards the right wall
  TOP = 0.42, // the turntable
  GEN = [-1.35, -2.25], // the mechanic, in car space: x right of the car, z towards its tail
  SPIN = 0.3;
// car space to room space
const FWD = [Math.sin(NOSE), Math.cos(NOSE)],
  RGT = [-Math.cos(NOSE), Math.sin(NOSE)];
const room = (x, y, z, out = V3(0, 0, 0)) => out.set(x * RGT[0] - z * FWD[0], y, x * RGT[1] - z * FWD[1]);

const AT = [0, 0, 0]; // scratch: where the stand or the eye's target is, in car space
const pair = (o, x, z) => ((o[0] = x), (o[1] = z), o),
  triple = (o, x, y, z) => ((o[0] = x), (o[1] = y), (o[2] = z), o);
/**
 * Where each view looks. b: the way round from the nose towards the car's right side, to the camera. e: height of the eye.
 * Part views say where the stand is (x right of the car, z towards the tail; both from the car's half width W and half length H).
 */
const PARTS_AT = {
  engine: { at: (o, W, H) => pair(o, W + 0.4, -H - 0.45), b: 1.2, e: 0.3 },
  turbo: { at: (o, W, H) => pair(o, W + 0.4, -H - 0.45), b: 1.05, e: 0.34 },
  gearbox: { at: (o, W) => pair(o, W + 0.95, -0.25), b: 1.72, e: 0.3 },
  tyres: { at: (o, W, H) => pair(o, W + 0.95, -H * 0.62 + 0.85), b: 1.32, e: 0.26 },
  suspension: { at: (o, W, H) => pair(o, W + 0.95, -H * 0.62 + 0.85), b: 1.34, e: 0.25 },
  brakes: { at: (o, W, H) => pair(o, W + 0.85, -H * 0.62 + 0.8), b: 1.3, e: 0.25 },
  weight: { at: (o, W) => pair(o, W + 0.95, 0.25), b: 1.68, e: 0.3 },
  aero: { at: (o, W, H) => pair(o, W + 0.65, -H - 0.4), b: 1.6, e: 0.3 },
  nitro: { at: (o, W, H) => pair(o, W + 0.6, H + 0.1), b: 2.65, e: 0.32 },
};
// car views. t: what is looked at, box: the half sizes that must be in the picture (null: the whole car)
const CAR_AT = {
  car: { b: 0.75, tall: 0.3, e: 0.19, fov: 40 },
  paint: { b: 1.0, tall: 0.45, e: 0.27, fov: 36 },
  glow: { b: 1.3, tall: 0.55, e: 0.075, fov: 42 },
  wheels: { b: 1.3, e: 0.13, fov: 32, t: (o, W, H) => triple(o, W - 0.1, 0.45, -H * 0.6), box: [0.55, 0.45, 0.7] },
  wing: { b: 2.5, e: 0.38, fov: 36, t: (o, W, H) => triple(o, 0, 0.95, H - 0.45), box: [0.95, 0.4, 0.55] },
  gauges: { b: 1.62, e: 0.46, fov: 36, t: (o, W) => triple(o, W - 0.25, 0.95, 0.05), box: [0.45, 0.4, 0.7] },
  setup: { b: 0.62, tall: 0.45, e: 0.17, fov: 42 },
  // the paint shop: each side that a sticker can be on, square to it
  left: { b: -Math.PI / 2, e: 0.14, fov: 32 },
  right: { b: Math.PI / 2, e: 0.14, fov: 32 },
  top: { b: Math.PI, e: 1.05, fov: 36 },
};
const GOLD_CAT = [2.3, 2.84, -4.95]; // room space: the gold cat's shelf, over the shutter beside the shop's board
const ease = t => t * t * (3 - 2 * t);
const GLIDE = ['el', 'd', 'fov', 'x', 'y', 'z', 'sx', 'sy'];

export class Workshop {
  constructor(C) {
    this.C = C; // the Campaign; C.E is what main.js lends (see makeCampaign)
    this.on = false;
    this.what = 'car';
    this.level = 0;
    this.group = null;
    this.floor = null;
    this.lights = [];
    this.pose = { az: 0, el: 0, d: 5, fov: 40, x: 0, y: 0, z: 0, sx: 0, sy: 0 };
    this.goal = { ...this.pose };
    this.free = { x: 0, y: 0, w: 1, h: 1 }; // the part of the picture no panel covers, as fractions
    this.pts = Array.from({ length: 16 }, () => V3(0, 0, 0));
    this.n = 0;
    this.shown = null; // the piece on the stand: {key, part, o, size}
    this.grow = 0; // 0 nothing on the stand, 1 all there
    this.spin = 0;
    this.snap = true;
    this.fresh = false;
    this.measure = true;
    this.still = matchMedia('(prefers-reduced-motion: reduce)'); // cut instead of gliding
    this.tmp = V3(0, 0, 0);
    this.glows = null; // the switched lamps of the car in the room
    this.glowsOf = null;
    this.saved = { amb: [V3(0, 0, 0), V3(0, 0, 0)], sky: U.uSky.value.map(() => V3(0, 0, 0)), moon: V3(0, 0, 0) };
  }

  // ---------- coming and going ----------
  /** Behind a fade or on the first frame of a garage screen: put the car in the room and show it. main.js has already left the road */
  enter() {
    if (this.on) return;
    const C = this.C;
    this.arrive(LAT, Math.PI - NOSE);
    this.cups();
    // the gold cat, once all the lucky cats are found (js/cats-world.js): on the chest by the back wall
    const gold = C.cats.shelf(this.inside);
    gold?.position.set(...GOLD_CAT);
    // the room's own night: warm dark inside, deep blue over the lane
    this.night([0.085, 0.075, 0.11], [0.06, 0.038, 0.035], ['#3a2450', '#2a1c48', '#18143a', '#0c0c28', '#05061a']);
    this.grow = 0;
    this.stand.visible = false;
  }
  /** Off the road and into the room, which is built the first time: lat metres beside the road, the car turned by psi. The police garage (js/depot.js) comes in the same way */
  arrive(lat, psi) {
    const C = this.C,
      E = C.E;
    C.put(DI, S0, lat, 0);
    C.body.psi = psi;
    C.sync(0);
    E.fx.clearMarkers();
    E.forks?.show(null);
    E.rain(false);
    E.S.rain = 0;
    for (const k in C.inp) C.inp[k] = 0;
    const world = E.worlds()[DI];
    this.build(world);
    this.world = world;
    world.group.visible = false;
    this.group.visible = true;
    this.on = true;
    this.snap = true;
    this.fresh = true;
    this.measure = true;
  }
  /** Ambient light from above and below and the sky that glossy things mirror; what was there comes back in leave() */
  night(above, below, sky) {
    const s = this.saved;
    s.amb.forEach((v, i) => v.copy(U.uAmb.value[i]));
    s.sky.forEach((v, i) => v.copy(U.uSky.value[i]));
    s.moon.copy(U.uMoonCol.value);
    U.uAmb.value[0].set(...above);
    U.uAmb.value[1].set(...below);
    U.uMoonCol.value.set(0, 0, 0);
    sky.forEach((c, i) => U.uSky.value[i].set(...lin(c)));
  }
  leave() {
    if (!this.on) return;
    this.on = false;
    this.group.visible = false;
    if (this.C.E.S.di === DI) this.world.group.visible = true;
    const s = this.saved;
    s.amb.forEach((v, i) => U.uAmb.value[i].copy(v));
    s.sky.forEach((v, i) => U.uSky.value[i].copy(v));
    U.uMoonCol.value.copy(s.moon);
    this.what = 'car';
  }
  /** What the screen is about: 'car', a part id (with the level to show), 'paint', 'wheels', 'wing', 'glow', 'gauges' or 'setup' */
  focus(what, level = 0) {
    this.measure = true; // the panel is about to be redrawn
    if (what === this.what && level === this.level) return;
    if (what !== this.what && this.on) {
      const d = this.C.E.rig.drag;
      d.x = d.y = 0;
      d.zoom = 1;
    }
    this.what = what;
    this.level = level;
  }

  // ---------- the camera ----------
  /** How much of the stage the panel leaves */
  layout(w, h) {
    const f = this.free,
      el = document.querySelector('.cm-panel');
    f.x = f.y = 0;
    f.w = f.h = 1;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width > w * 0.8) f.h = clamp(r.top / h, 0.2, 1);
    else {
      f.x = clamp((r.right + 4) / w, 0, 0.7);
      f.w = 1 - f.x;
    }
  }
  /** Points that must be in the picture: a box in car space, or a ring round the turntable */
  addBox(x, y0, y1, z, hw, hd) {
    for (let i = 0; i < 8; i++) room(x + (i & 1 ? hw : -hw), i & 2 ? y1 : y0, z + (i & 4 ? hd : -hd), this.pts[this.n++]);
  }
  /** After the car camera has had its say: w, h are the stage in CSS pixels */
  aim(cam, dt, w, h) {
    const E = this.C.E,
      d = E.rig.drag,
      hero = E.hero(),
      size = HULL[hero.id] || HULL.royale,
      H = size[0] / 2,
      W = size[1] / 2,
      calm = this.still.matches;
    if (this.fresh) {
      d.x = d.y = 0;
      d.zoom = 1;
      this.fresh = false;
    }
    if (!d.on) d.t = 9; // or the orbit camera would turn the angle by itself
    d.x = clamp(d.x, -0.9, 0.9);
    d.y = clamp(d.y, -0.2, 0.55);
    d.zoom = clamp(d.zoom, 0.72, 1.2);
    if (this.measure || w !== this.w || h !== this.h) {
      this.layout(w, h);
      this.w = w;
      this.h = h;
      this.measure = false;
    }
    const free = this.free,
      aspect = w / h,
      tall = free.h < 0.99 && aspect < 0.9,
      isPart = PART_IDS.includes(this.what),
      g = this.goal;
    this.stage(dt, isPart, W, H, calm);

    // what to look at, and which points have to fit
    this.n = 0;
    let view, fillX, fillY, near;
    if (isPart) {
      view = PARTS_AT[this.what];
      const s = this.shown.size,
        rr = this.radius(s),
        p = this.stand.position;
      for (let i = 0; i < 16; i++) {
        const a = (i / 8) * 6.2832;
        this.pts[this.n++].set(p.x + Math.cos(a) * rr, i < 8 ? TOP - 0.08 : TOP + s[1] + 0.03, p.z + Math.sin(a) * rr);
      }
      g.x = p.x;
      g.y = TOP + s[1] * 0.45;
      g.z = p.z;
      g.az = NOSE - view.b;
      g.fov = 32;
      fillX = 0.68;
      fillY = 0.66;
      near = 1.9;
    } else {
      view = CAR_AT[this.what] || CAR_AT.car;
      if (view.box) {
        const t = AT;
        view.t(t, W, H);
        room(t[0], t[1], t[2], this.pts[15]);
        g.x = this.pts[15].x;
        g.y = t[1];
        g.z = this.pts[15].z;
        this.addBox(t[0], t[1] - view.box[1], t[1] + view.box[1], t[2], view.box[0], view.box[2]);
        fillX = 0.86;
        fillY = 0.8;
        near = 1.8;
      } else {
        g.x = g.z = 0;
        g.y = 0.62;
        this.addBox(0, 0, 1.34, 0, W + 0.05, H);
        // whole or not at all: where there is width for him, Gen is in the picture too
        if (!tall && (this.what === 'car' || this.what === 'paint')) this.addBox(GEN[0], 0.5, 1.8, GEN[1], 0.3, 0.2);
        if (this.what === 'setup') {
          // Gen stands off the passenger side: him and the car together
          room(GEN[0], 1, GEN[1], this.pts[15]);
          g.x = this.pts[15].x * 0.35;
          g.y = 0.8;
          g.z = this.pts[15].z * 0.35;
          this.n = 0;
          this.addBox(0, 0, 1.34, 0, W, H);
          this.addBox(GEN[0], 0, 1.8, GEN[1], 0.4, 0.25);
        }
        fillX = tall ? 1 : 0.94;
        fillY = tall ? (free.h < 0.3 ? 1 : 0.84) : 0.86;
        near = 4;
      }
      g.az = NOSE - (tall && view.tall != null ? view.tall : view.b);
      g.fov = view.fov;
    }
    g.el = view.e + (tall ? 0.06 : 0);
    g.az += d.x;
    g.el = clamp(g.el + d.y, 0.04, 0.85);
    this.fit(g, free.w * fillX, free.h * fillY, aspect, near);
    g.d = Math.min(this.reach(g), g.d * d.zoom);
    g.sx = free.x * 2 + free.w - 1;
    g.sy = 1 - (free.y * 2 + free.h);

    const c = this.pose,
      k = this.snap || calm ? 1 : 1 - Math.exp(-dt * 7);
    let turn = g.az - c.az;
    turn -= Math.round(turn / 6.2832) * 6.2832;
    c.az += turn * k;
    for (const key of GLIDE) c[key] += (g[key] - c[key]) * k;
    this.snap = false;
    const ce = Math.cos(c.el),
      M = this.M,
      eye = cam.position;
    eye.set(c.x + Math.sin(c.az) * ce * c.d, c.y + Math.sin(c.el) * c.d, c.z + Math.cos(c.az) * ce * c.d);
    // never through a wall, whatever the glide does
    eye.x = clamp(eye.x, LEFT + 0.7, RIGHT - 0.65);
    eye.y = clamp(eye.y, 0.22, 3.05);
    eye.z = clamp(eye.z, FRONT + 0.3, BACK - 0.65);
    eye.applyMatrix4(M);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.look.set(c.x, c.y, c.z).applyMatrix4(M));
    cam.fov = c.fov;
    cam.near = 0.1;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] -= c.sx;
    cam.projectionMatrix.elements[9] -= c.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    // parked in the shop: no headlights, and the pop-ups' glare turned right down
    U.uHeadCol.value.set(0, 0, 0);
    if (this.glowsOf !== hero) {
      this.glowsOf = hero;
      this.glows = new Set();
      hero.group.traverse(o => o.material?.uniforms?.uGlow && this.glows.add(o.material.uniforms.uGlow));
    }
    for (const u of this.glows) u.value[0] = 0.08;
  }
  /** How far the eye may go from the target along the goal's direction before it is in a wall */
  reach(g) {
    const ce = Math.cos(g.el),
      x = Math.sin(g.az) * ce,
      y = Math.sin(g.el),
      z = Math.cos(g.az) * ce;
    let t = 20;
    if (x > 1e-4) t = Math.min(t, (RIGHT - 0.65 - g.x) / x);
    if (x < -1e-4) t = Math.min(t, (LEFT + 0.7 - g.x) / x);
    if (z > 1e-4) t = Math.min(t, (BACK - 0.65 - g.z) / z);
    if (z < -1e-4) t = Math.min(t, (FRONT + 0.3 - g.z) / z);
    if (y > 1e-4) t = Math.min(t, (3.05 - g.y) / y);
    return t;
  }
  /** The distance at which every point is inside the free part of the picture; opens the lens when the walls are too close */
  fit(g, fx, fy, aspect, near) {
    const ce = Math.cos(g.el),
      nx = Math.sin(g.az) * ce,
      ny = Math.sin(g.el),
      nz = Math.cos(g.az) * ce,
      rx = Math.cos(g.az),
      rz = -Math.sin(g.az),
      ux = ny * rz,
      uy = nz * rx - nx * rz,
      uz = -ny * rx,
      max = this.reach(g);
    let tan = Math.tan((g.fov * Math.PI) / 360),
      dist = near;
    for (let pass = 0; pass < 2; pass++) {
      dist = near;
      let wide = tan;
      for (let i = 0; i < this.n; i++) {
        const p = this.pts[i],
          x = p.x - g.x,
          y = p.y - g.y,
          z = p.z - g.z,
          side = Math.abs(x * rx + z * rz),
          up = Math.abs(x * ux + y * uy + z * uz),
          deep = x * nx + y * ny + z * nz;
        dist = Math.max(dist, deep + side / (tan * aspect * fx), deep + up / (tan * fy));
        const room_ = Math.max(0.3, max - deep);
        wide = Math.max(wide, side / (room_ * aspect * fx), up / (room_ * fy));
      }
      if (dist <= max) break;
      tan = Math.min(wide, 1.35);
    }
    g.fov = (Math.atan(tan) * 360) / Math.PI;
    g.d = Math.min(dist, max);
  }

  // ---------- the stand ----------
  radius(size) {
    return Math.max(0.24, Math.hypot(size[0], size[2]) / 2);
  }
  /** Bring the right piece onto the stand, standing clear of the car; a part that changes shrinks away and the new one rises */
  stage(dt, isPart, W, H, calm) {
    const key = isPart ? this.what + this.level : null,
      now = this.shown;
    if (now?.key !== key && (this.grow <= 0 || calm)) {
      if (now) this.holder.remove(now.o);
      this.shown = null;
      if (key) {
        const o = piece(this.what, this.level);
        this.holder.add(o);
        this.shown = { key, part: this.what, o, size: o.userData.size };
        if (now?.part !== this.what) this.spin = 0;
      }
    }
    const s = this.shown;
    this.stand.visible = !!s;
    this.lights[this.spot].c[0] = s ? this.spotColor[0] : 0;
    this.lights[this.spot].c[1] = s ? this.spotColor[1] : 0;
    this.lights[this.spot].c[2] = s ? this.spotColor[2] : 0;
    if (!s) return;
    const to = s.key === key ? 1 : 0;
    this.grow = calm ? to : clamp(this.grow + (to ? dt / 0.26 : -dt / 0.15), 0, 1);
    // where it stands: by the part of the car it belongs to, pushed out until the turntable clears the bodywork
    const view = PARTS_AT[s.part],
      rr = this.radius(s.size),
      disc = rr + 0.05;
    view.at(AT, W, H);
    let [x, z] = AT;
    const dx = Math.max(Math.abs(x) - W, 0),
      dz = Math.max(Math.abs(z) - H, 0),
      gap = Math.hypot(dx, dz);
    if (gap < disc + 0.08) {
      const m = disc + 0.08 - gap;
      x += gap ? (dx / gap) * m : m;
      z += gap ? (Math.sign(z) * dz * m) / gap : 0;
    }
    room(x, 0, z, this.stand.position);
    const e = ease(this.grow);
    // a change of level on the same part moves only the piece; a new part brings the whole stand in
    const whole = key === null || !key.startsWith(s.part) ? e : 1;
    this.stand.scale.setScalar(0.6 + 0.4 * whole);
    this.disc.scale.set(disc, 1, disc);
    this.holder.scale.setScalar(Math.max(0.001, 0.55 + 0.45 * e));
    this.holder.position.y = TOP - (1 - e) * 0.05;
    this.holder.visible = e > 0.05;
    if (!calm) this.spin += dt * SPIN;
    // best side to -z: turn it to face the eye to begin with
    const turn = NOSE - view.b + Math.PI - 0.45 + this.spin;
    this.holder.rotation.y = turn;
    this.disc.rotation.y = turn;
    const lamp = Math.max(2.3, TOP + s.size[1] + 0.95);
    this.shade.position.y = lamp;
    this.beam.scale.set(disc * 1.25, lamp, disc * 1.25);
    const p = this.tmp.copy(this.stand.position).applyMatrix4(this.M),
      l = this.lights[this.spot];
    l.x = p.x;
    l.y = lamp - 0.15;
    l.z = p.z;
  }

  // ---------- lights and floor ----------
  /** The dozen lamps of the shop */
  lamps() {
    for (let i = 0; i < NL; i++) {
      const l = this.lights[i],
        p = U.uLamp.value[i],
        q = U.uLampCol.value[i];
      if (!l) {
        p.set(0, -99, 0, 0.1);
        q.set(0, 0, 0, 0);
        continue;
      }
      p.set(l.x, l.y, l.z, l.r);
      q.set(l.c[0], l.c[1], l.c[2], l.down);
    }
  }
  /** Floors that mirror */
  get roads() {
    return this.roadList || [];
  }

  // ---------- made once ----------
  build(world) {
    if (this.group) return;
    this.M = world.path.frame(S0, LAT, 0, 0).clone();
    this.look = V3(0, 0, 0);
    this.group = new THREE.Group();
    const inside = (this.inside = new THREE.Group());
    inside.applyMatrix4(this.M);
    this.group.add(inside);
    const { atlas, m, g } = buildRoom(),
      mat = nightMaterial({ map: atlas.tex }),
      glow = glowMaterial();
    mat.uniforms.uNoHead.value = 1;
    this.mats = [mat, glow];
    this.inside = inside;
    // Gen, turned towards the camera of the setup screen
    const at = room(GEN[0], 0, GEN[1]);
    m.move(at.x, 0, at.z, -0.25);
    mechanic(m);
    m.pop();
    // light lying on the floor
    const pool = (x, z, rx, rz, color, k) =>
      g.set(color, k, 0, 1).quad([x - rx, 0.012, z + rz], [x + rx, 0.012, z + rz], [x + rx, 0.012, z - rz], [x - rx, 0.012, z - rz]);
    pool(3.85, -4.3, 1.6, 1.6, '#ffb060', 0.22);
    pool(at.x, at.z, 0.5, 0.5, '#8090c0', 0.05);
    pool(-0.4, FRONT + 0.2, 3.8, 1.4, '#ff5a9a', 0.045);
    inside.add(m.mesh(mat));
    const gm = g.mesh(glow);
    gm.renderOrder = 10;
    inside.add(gm);
    this.floor = floorMaterial();
    const geo = new THREE.PlaneGeometry(30, BACK - (FRONT - 5.2)).rotateX(-Math.PI / 2);
    geo.translate(0, 0, (BACK + FRONT - 5.2) / 2);
    // the shader paints the floor by where it is in the room
    const P = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), P.getZ(i));
    inside.add(new THREE.Mesh(geo, this.floor));
    this.roadList = [this.floor];
    this.buildStand(inside, mat, glow);
    this.buildLamps();
    this.C.E.scene.add(this.group);
  }
  /** The cups won in the night cups, on their shelf on the left wall: built again only when there is another */
  cups() {
    const st = this.C.career.state,
      key = Object.keys(st.cups || {})
        .filter(id => st.cups[id][2])
        .join();
    if (key === (this.cupsOf || '')) return;
    this.cupsOf = key;
    this.shelf?.traverse(o => o.geometry?.dispose());
    this.shelf?.removeFromParent();
    this.shelf = null;
    const s = shelf(st);
    if (!s) return;
    this.shelf = new THREE.Group();
    this.shelf.position.set(LEFT, 0, (BACK + FRONT) / 2);
    this.shelf.rotation.y = Math.PI / 2;
    const glow = s.g.mesh(this.mats[1]);
    glow.renderOrder = 10;
    this.shelf.add(s.m.mesh(this.mats[0]), glow);
    this.inside.add(this.shelf);
  }
  buildStand(inside, mat, glow) {
    const stand = (this.stand = new THREE.Group()),
      base = new Mesher(),
      disc = new Mesher(),
      shade = new Mesher(),
      beam = new Mesher();
    // a heavy trolley: castors, a cross of steel, a ram
    base.set('#17151c', 0.02, 0.3);
    for (let i = 0; i < 4; i++) {
      const a = 0.785 + i * 1.571,
        x = Math.cos(a) * 0.34,
        z = Math.sin(a) * 0.34;
      base.set('#17151c', 0.02, 0.3).cyl(x * 0.85, 0, z * 0.85, 0.05, 0.05, 0.09, 10);
      base.set('#3c3a4a', 0.03, 0.7).bar([0, 0.12, 0], [x * 0.85, 0.11, z * 0.85], 0.05);
      base.set('#d8a21c', 0.06, 0.6).cyl(x * 0.85, 0.09, z * 0.85, 0.035, 0.035, 0.05, 8);
    }
    base.set('#3c3a4a', 0.03, 0.75).cyl(0, 0.1, 0, 0.13, 0.11, 0.18, 14);
    base.set('#cfd3e0', 0.05, 0.95).cyl(0, 0.28, 0, 0.07, 0.07, 0.09, 12);
    // the top, radius 1: a steel plate with a knurled rim and marks, so that its turning shows
    disc.set('#22202c', 0.03, 0.8).cyl(0, TOP - 0.07, 0, 0.94, 1, 0.035, 36);
    disc.set('#4a4858', 0.04, 0.85).cyl(0, TOP - 0.035, 0, 1, 0.985, 0.03, 36);
    disc.set('#ffb23c', 0.8);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * 6.2832;
      disc.bar(
        [Math.cos(a) * (i % 9 ? 0.93 : 0.85), TOP - 0.004, Math.sin(a) * (i % 9 ? 0.93 : 0.85)],
        [Math.cos(a) * 0.97, TOP - 0.004, Math.sin(a) * 0.97],
        0.008,
      );
    }
    // the lamp over it, on its cord
    shade.set('#2c6a50', 0.08, 0.7).cyl(0, 0, 0, 0.21, 0.07, 0.15, 16, false);
    shade.set('#1a1820', 0.02).cyl(0, 0.15, 0, 0.07, 0.04, 0.07, 10).bar([0, 0.2, 0], [0, 1.4, 0], 0.012);
    shade.set('#fff0d0', 3.4).cyl(0, 0.01, 0, 0.11, 0.05, 0.05, 12);
    beam.set('#ffdca8', 0.035, 2.4);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.2832,
        b = ((i + 1) / 20) * 6.2832,
        p = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r];
      beam.quad(p(a, 1, 0.05), p(b, 1, 0.05), p(b, 0.12, 1), p(a, 0.12, 1));
    }
    this.disc = disc.mesh(mat);
    this.holder = new THREE.Group();
    this.shade = shade.mesh(mat);
    this.beam = beam.mesh(glow);
    this.beam.renderOrder = 11;
    stand.add(base.mesh(mat), this.disc, this.holder, this.shade, this.beam);
    stand.visible = false;
    inside.add(stand);
  }
  buildLamps() {
    const lamp = (x, y, z, color, reach, power, down = 0) => {
      const p = V3(x, y, z).applyMatrix4(this.M);
      this.lights.push({ x: p.x, y, z: p.z, r: reach, c: lin(color).map(c => c * power), down });
      return this.lights.length - 1;
    };
    lamp(-2.5, 3.0, -1.9, '#bcd4ff', 7.5, 1.1, 0.6); // the tubes, cool
    lamp(2.6, 3.0, -1.6, '#bcd4ff', 7.5, 0.85, 0.6);
    lamp(1.6, 2.7, 2.4, '#ffc890', 6.5, 1.0, 0.3); // warm over the car
    lamp(-2.9, 2.9, 2.2, '#d8d0ff', 6, 0.75, 0.5);
    lamp(3.6, 1.6, -4.3, '#ff9a38', 7.5, 2.7); // the work lamp
    lamp(3.75, 1.55, -3.2, '#ffb060', 3.4, 1.8); // the bench lamp
    lamp(3.6, 2.6, 1.4, '#ffac52', 4.5, 1.3); // the owl and the chests
    lamp(-2.6, 2.3, FRONT - 0.7, '#ff4a98', 8, 3.0); // neon off the lane
    lamp(2.6, 1.9, FRONT - 0.9, '#3ad8ff', 8, 2.6);
    lamp(-0.5, 3.2, FRONT - 4.2, '#ffb060', 10, 3.0); // the shop fronts over the way
    lamp(-4.4, 1.5, 1.6, '#5a7aff', 5.5, 1.3); // a cool edge along the car's flank
    this.spotColor = lin('#ffe6c4').map(c => c * 2.6);
    this.spot = lamp(0, 2.2, 0, '#ffe6c4', 2.8, 2.2, 0.5);
  }
}

/** Polished concrete inside, wet asphalt over the sill, both mirroring. uv is the place in room space */
function floorMaterial() {
  const f = v => v.toFixed(3);
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uRefl: { value: null }, uRefOn: { value: 1 }, uReflMat: { value: new THREE.Matrix4() } },
    vertexShader:
      'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU; uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
    float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }
    float fill(float d){ float f=fwidth(d)*.75; return 1.-smoothstep(-f,f,d); }
    void main(){ if(uMirror>.5) discard; vec2 q=vU; vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist,V=-R; vec3 N=vec3(0.,1.,0.);
      float inside=step(${f(FRONT - 0.3)},q.y), n1=vnoise(q*1.1), n2=vnoise(q*4.6+3.), n3=vnoise(q*27.);
      vec3 alb; float gloss,shine,rough; vec2 rn=vec2(vnoise(q*3.1)-.5,vnoise(q.yx*2.7+9.)-.5);
      if(inside>.5){
        float swirl=vnoise(q*2.2+vec2(n2,n1)*2.4);
        alb=vec3(.135,.122,.128)*(.72+.34*n1+.18*swirl+.16*n3);
        float stain=smoothstep(.66,.86,vnoise(q*1.7+11.)*.7+n2*.3); alb*=1.-.45*stain;
        float joint=max(band(mod(q.x+1.55,3.4),1.7,.008),band(mod(q.y+.4,3.4),1.7,.008)); alb*=1.-.6*joint;
        // the car's own space: along it and across it
        vec2 c=vec2(dot(q,vec2(${f(RGT[0])},${f(RGT[1])})),dot(q,vec2(${f(FWD[0])},${f(FWD[1])})));
        float worn=.55+.45*smoothstep(.25,.6,n2*.6+n3*.4);
        float line=band(box(c,vec2(1.32,2.75)),0.,.045)*step(-2.9,c.y);
        float stripe=fill(box(c-vec2(0.,3.02),vec2(1.36,.13))); vec3 sc=mix(vec3(.02),vec3(.55,.34,.03),step(.5,fract((c.x+c.y)*2.8)));
        float pit=fill(box(c,vec2(.55,1.75))), edge=band(box(c,vec2(.55,1.75)),.05,.04);
        alb=mix(alb,vec3(.6,.4,.05),max(line,edge)*worn*.9); alb=mix(alb,sc,stripe*worn);
        float seam=band(mod(c.y,.44),.22,.008); float tread=step(.72,fract((c.x+c.y)*9.))*step(.72,fract((c.x-c.y)*9.));
        alb=mix(alb,vec3(.07,.068,.085)*(1.+.9*tread)*(1.-.8*seam)*(.85+.3*n2),pit);
        // a drain along the sill
        float drain=fill(box(q-vec2(-.3,${f(FRONT + 0.14)}),vec2(3.8,.1))); alb=mix(alb,vec3(.012)+vec3(.09)*step(.6,fract(q.x*11.)),drain);
        float wall=min(min(q.x-(${f(LEFT)}),${f(RIGHT)}-q.x),${f(BACK)}-q.y); alb*=.45+.55*smoothstep(.0,1.3,wall);
        gloss=.5+.2*stain; shine=(.035+.5*pow(1.-clamp(V.y,0.,1.),3.))*(.7+.45*swirl+.5*stain)*(1.-.7*pit)*(1.-.4*max(line,stripe))*(1.-drain);
        rough=.16+.55*(1.-swirl)*(1.-stain); rn*=.012;
      } else {
        float g=h21(floor(q*16.)); alb=vec3(.07,.068,.085)*(.75+.5*n2+.3*(g-.5));
        float pud=smoothstep(.5,.7,n1*.7+n2*.3);
        float paint=max(band(q.y,${f(FRONT - 4.55)},.06),band(q.y,${f(FRONT - 2.6)},.055)*step(.5,fract(q.x*.45))); alb=mix(alb,vec3(.5,.48,.46),paint*.8);
        float sill=fill(box(q-vec2(0.,${f(FRONT - 0.6)}),vec2(20.,.3))); alb=mix(alb,vec3(.13,.12,.13)*(.8+.4*n2),sill);
        gloss=.35; shine=(.1+.85*pow(1.-clamp(V.y,0.,1.),3.))*mix(.7,1.15,pud); rough=mix(.8,.12,pud); rn*=.03;
      }
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)+lampLight(vP,N,V,gloss,spec); l=l/(1.+.22*max(l.r,max(l.g,l.b))); vec3 col=alb*l+min(spec,vec3(1.6))*(inside>.5?.035:.012);
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+rn*min(1.,6./dist); float dn=h21(gl_FragCoord.xy+fract(uTime)*17.); vec3 rc=vec3(0.); float tw=0.;
      for(int i=0;i<9;i++){ float t=(float(i)+dn)/9.*2.-1.; float w=1.-abs(t)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.014,t*.06)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(7.))*w; tw+=w; }
      rc/=tw; if(uRefOn<.5) rc=vec3(.05,.04,.06);
      col+=rc*shine*vec3(.97,.97,1.05); gl_FragColor=vec4(col,1.); }`,
  });
}
