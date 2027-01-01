// The live house from the inside (`camp.live`): your car on the stage in haze, spotlights in its paint's colour, the crowd's
// backs and glow sticks in the pit, and a camera for each part of the fan club's page. The room is in js/fanclub/room.js.
// It works as the workshop does (js/workshop.js), whose way in and out and lens it uses. Built on the first visit.
import { THREE, U, GLSL, Mesher, NL, V3, clamp, lin, nightMaterial, glowMaterial, rng } from './kit.js';
import { Workshop } from './workshop.js';
import { buildRoom, LEFT, RIGHT, FAR, NEAR, PIT, FRONT, TRUSS, COUNTER, arch } from './fanclub/room.js';
import { levelOf } from './fanclub.js';
import { PAINTS } from './fleet.js';

const LAT = -180, // metres beside the road, clear of the other rooms
  PSI = Math.PI - 0.92; // the nose towards us and to the right
const GLIDE = ['el', 'd', 'fov', 'x', 'y', 'z', 'sx', 'sy', 'az'];
/** Where each part of the page looks: target, the way to the eye (az from +z towards +x, el), lens, half sizes to keep in */
const VIEWS = {
  club: { at: [0, 0.9, -0.4], az: 0.02, el: 0.15, fov: 44, box: [3.3, 1.75, 2.2], near: 6.4 },
  tokens: { at: [COUNTER[0] - 0.05, 1.12, COUNTER[1]], az: -0.62, el: 0.2, fov: 34, box: [0.95, 0.85, 0.5], near: 2.4 },
  request: { at: [LEFT, 1.45, -0.5], az: 1.42, el: 0.07, fov: 40, box: [0.1, 1.45, 2.5], near: 3.5 },
  sponsors: { at: [RIGHT, 1.75, -1.45], az: -1.36, el: 0.05, fov: 40, box: [0.1, 1.25, 2.15], near: 3.5 },
};
/** People in the pit and how many of them hold a light, by level */
const CROWD = [5, 10, 18, 28, 40, 54, 68, 86],
  STICKS = [0, 0.25, 0.4, 0.55, 0.65, 0.75, 0.85, 1],
  TALL = 1.75;

export class FanHouse extends Workshop {
  constructor(C) {
    super(C);
    this.view = 'club';
    this.t = 0;
    this.level = -1;
  }
  enter() {
    if (this.on) return;
    this.arrive(LAT, PSI);
    this.night([0.06, 0.035, 0.085], [0.045, 0.022, 0.035], ['#4a1c50', '#30184c', '#1a1038', '#0c0a24', '#05051a']);
    this.dress();
  }
  /** Called by the screen each time it is drawn */
  show({ view = 'club' }) {
    this.measure = true;
    if (view !== this.view) {
      const d = this.C.E.rig.drag;
      d.x = d.y = 0;
      d.zoom = 1;
    }
    this.view = view;
    this.dress();
  }
  /** The room as the club's level and your car's paint have it */
  dress() {
    const st = this.C.career.state,
      level = levelOf(st.fans),
      hex = (PAINTS[this.C.career.car?.look?.paint] || PAINTS[0]).hex;
    if (!this.group) return;
    if (level !== this.level) this.fill(level);
    if (hex !== this.paint) this.tint(hex);
    this.level = level;
  }

  /** The part of the screen the page leaves free */
  layout(w, h) {
    const f = this.free,
      box = q => document.querySelector(q)?.getBoundingClientRect(),
      sheet = box('.fh-sheet');
    if (!sheet) return super.layout(w, h);
    const head = box('.fh-head');
    let x0 = 0,
      y0 = head ? head.bottom : 0,
      y1 = h;
    if (sheet.width > w * 0.7) y1 = sheet.top;
    else x0 = sheet.right;
    f.x = clamp(x0 / w, 0, 0.7);
    f.y = clamp(y0 / h, 0, 0.4);
    f.w = 1 - f.x;
    f.h = clamp(y1 / h - f.y, 0.15, 1);
  }

  // ---------- made once ----------
  build(world) {
    if (this.group) return;
    this.M = world.path.frame(448, LAT, 0, 0).clone();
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
    const light = g.mesh(glow);
    light.renderOrder = 10;
    inside.add(m.mesh(mat), light);
    // the stage's black lacquer, which mirrors, and the pit's floor
    this.floor = stageMaterial();
    const geo = new THREE.PlaneGeometry(RIGHT - LEFT, FRONT - FAR).rotateX(-Math.PI / 2);
    geo.translate((LEFT + RIGHT) / 2, 0, (FRONT + FAR) / 2);
    const P = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), P.getZ(i));
    inside.add(new THREE.Mesh(geo, this.floor));
    this.roadList = [this.floor];
    const pit = new Mesher();
    for (let x = LEFT; x < RIGHT - 0.1; x += 1)
      for (let z = FRONT; z < NEAR - 0.1; z += 0.95)
        pit
          .set(Math.round(x + z / 0.95) & 1 ? '#17101c' : '#251a28', 0.002, 0.5)
          .quad([x, PIT, z + 0.95], [x + 1, PIT, z + 0.95], [x + 1, PIT, z], [x, PIT, z]);
    inside.add(pit.mesh(mat));
    this.buildTokens(inside, mat);
    this.buildBeams(inside, glow);
    this.buildBall(inside, mat, glow);
    this.crowd = { sway: { value: 0.2 }, rim: { value: new THREE.Color() }, time: U.uTime };
    this.mats.crowd = crowdMaterial(this.crowd);
    this.mats.stick = stickMaterial(this.crowd);
    this.buildLamps();
    this.C.E.scene.add(this.group);
  }
  /** The tokens on their velvet: they turn and catch the light */
  buildTokens(inside, mat) {
    const coin = new Mesher();
    const rx = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    coin.push(rx);
    coin.set('#a860ff', 0.45, 0.9).cyl(0, -0.016, 0, 0.1, 0.1, 0.032, 24);
    coin.set('#e8c4ff', 1.0, 0.9).cyl(0, -0.02, 0, 0.064, 0.064, 0.04, 6);
    coin.set('#7a34d0', 0.5, 0.8).cyl(0, -0.023, 0, 0.03, 0.03, 0.046, 12);
    coin.pop();
    const mesh = coin.mesh(mat),
      table = new THREE.Group();
    table.position.set(COUNTER[0], 0, COUNTER[1]);
    table.rotation.y = -0.62;
    inside.add(table);
    this.coins = [];
    for (let i = 0; i < 7; i++) {
      const o = i ? new THREE.Mesh(mesh.geometry, mat) : mesh;
      o.position.set(-0.51 + i * 0.17, 0.965 + (i === 3 ? 0.03 : 0), i % 2 ? -0.08 : 0.1);
      o.scale.setScalar(i === 3 ? 1.35 : 1);
      table.add(o);
      this.coins.push(o);
    }
  }
  /** Cones of light from the truss, each swung about its lamp */
  buildBeams(inside, glow) {
    const geo = colour => {
      const b = new Mesher(),
        seg = 20;
      for (const [r0, r1, k] of [
        [0.07, 0.62, 0.085],
        [0.04, 0.3, 0.11],
      ]) {
        b.set(colour, k, 1.6);
        for (let i = 0; i < seg; i++) {
          const a = (i / seg) * 6.2832,
            c = ((i + 1) / seg) * 6.2832,
            p = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r];
          b.quad(p(a, r1, -1), p(c, r1, -1), p(c, r0, 0), p(a, r0, 0));
        }
      }
      return b.mesh(glow).geometry;
    };
    this.beamGeo = geo;
    const can = new Mesher();
    can.set('#101018', 0.004, 0.7).cyl(0, -0.08, 0, 0.14, 0.1, 0.24, 14);
    can.set('#fff4e0', 3.2).cyl(0, -0.095, 0, 0.1, 0.1, 0.018, 14);
    const head = can.mesh(this.mats[0]);
    this.beams = [
      [-4.4, 1.7, 'paint'],
      [-2.2, -2.6, '#ff3a90'],
      [0, -2.6, '#fff0d8'],
      [2.2, -2.6, '#30d8ff'],
      [4.4, 1.7, 'paint'],
    ].map(([x, z, colour], i) => {
      const pivot = new THREE.Group(),
        cone = new THREE.Mesh(geo(colour === 'paint' ? '#ffffff' : colour), glow);
      cone.renderOrder = 11;
      pivot.position.set(x, TRUSS - 0.08, z);
      pivot.add(cone, new THREE.Mesh(head.geometry, this.mats[0]));
      inside.add(pivot);
      return { pivot, cone, x, z, colour, i };
    });
  }
  /** The mirror ball of the top level, and the flecks of light it throws round the room */
  buildBall(inside, mat, glow) {
    const ball = (this.ball = new THREE.Group()),
      m = new Mesher(),
      f = new Mesher(),
      y = arch(0) - 1.0,
      z = 0.4,
      r = rng(31);
    const facets = new THREE.IcosahedronGeometry(0.34, 3).toNonIndexed();
    facets.computeVertexNormals();
    const P = facets.attributes.position;
    for (let i = 0; i < P.count; i += 3) {
      const v = [0, 1, 2].map(k => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]);
      m.set(['#f4f6ff', '#9aa4c8', '#c8b8f0', '#b8e0f0'][(r() * 4) | 0], r() < 0.16 ? 1.8 : 0.12, 0.95).tri(...v);
    }
    const sphere = m.mesh(mat);
    sphere.position.set(0, y, z);
    const flecks = (this.flecks = new THREE.Group());
    flecks.position.set(0, 0, z);
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.2832,
        h = 0.2 + r() * 3.4,
        d = 3.9 + r() * 0.3,
        x = Math.cos(a) * d,
        q = Math.sin(a) * d,
        tx = -Math.sin(a) * 0.07,
        tz = Math.cos(a) * 0.07;
      f.set(['#fff4e0', '#ff8ac0', '#8ae0ff'][i % 3], 0.5, 0, 0).quad(
        [x - tx, h - 0.06, q - tz],
        [x + tx, h - 0.06, q + tz],
        [x + tx, h + 0.06, q + tz],
        [x - tx, h + 0.06, q - tz],
        [0, 1, 1, 1],
      );
    }
    const dots = f.mesh(glow);
    dots.renderOrder = 12;
    flecks.add(dots);
    const cord = new Mesher();
    cord.set('#9aa0b4', 0.02, 0.6).bar([0, y + 0.3, z], [0, arch(0), z], 0.02, 5);
    ball.add(sphere, flecks, cord.mesh(mat));
    this.sphere = sphere;
    inside.add(ball);
  }
  /** The people in the pit and what they hold, by level */
  fill(level) {
    for (const o of this.folk || []) {
      this.inside.remove(o);
      o.geometry.dispose();
    }
    const r = rng(404),
      P = [],
      B = [],
      I = [],
      SP = [],
      SB = [],
      SI = [],
      col = [],
      w = V3(0, 0, 0),
      spots = [];
    for (let row = 0; row < 7; row++)
      for (let i = 0; i < 24; i++) {
        const x = LEFT + 0.6 + i * 0.56 + (row % 2) * 0.28 + (r() - 0.5) * 0.24,
          z = FRONT + 0.45 + row * 0.62 + (r() - 0.5) * 0.2;
        // a gap down the middle at the back, so that the car is seen between their heads
        if (x > RIGHT - 0.5 || z > 6.4 || (Math.abs(x) < 0.75 && row > 1)) continue;
        spots.push([Math.abs(x) * 0.28 + row * 0.55 + r() * 2.2, x, z]);
      }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of spots.slice(0, CROWD[level])) {
      const tall = TALL * (0.9 + r() * 0.17),
        half = tall * 0.25,
        look = (r() * 6) | 0,
        up = r() < 0.25 + level * 0.07 ? 1 : 0,
        seed = r(),
        n = P.length / 3;
      w.set(x, PIT, z).applyMatrix4(this.M);
      for (const [dx, dy, u] of [
        [-half, 0, 0],
        [half, 0, 1],
        [half, tall, 1],
        [-half, tall, 0],
      ]) {
        P.push(w.x, w.y, w.z);
        B.push(dx, dy, look + u * 0.98 + 0.01, seed + up);
      }
      I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      if (r() < STICKS[level]) {
        const c = lin(['#ff3a90', '#30d8ff', '#ffb030', '#b060ff', '#60ff90'][(r() * (level > 4 ? 5 : 2 + (level >> 1))) | 0]);
        for (const side of r() < level * 0.09 ? [-1, 1] : [r() < 0.5 ? -1 : 1]) {
          const k = SP.length / 3;
          for (const [cx, cy] of [
            [-1, 0],
            [1, 0],
            [1, 1],
            [-1, 1],
          ]) {
            SP.push(w.x, w.y, w.z);
            SB.push(cx, cy, side * half * 0.72 + (r() - 0.5) * 0.04, tall * (up ? 0.93 : 0.8), seed + side * 0.13);
            col.push(...c);
          }
          SI.push(k, k + 1, k + 2, k, k + 2, k + 3);
        }
      }
    }
    const mesh = (attrs, index, mat) => {
      const g = new THREE.BufferGeometry();
      for (const [n, a, size] of attrs) g.setAttribute(n, new THREE.Float32BufferAttribute(a, size));
      g.setIndex(index);
      const o = new THREE.Mesh(g, mat);
      o.frustumCulled = false;
      // its places are the world's already, so it does not take the room's turn again
      o.matrixAutoUpdate = false;
      o.matrix.copy(this.M).invert();
      this.inside.add(o);
      return o;
    };
    this.folk = [
      mesh(
        [
          ['position', P, 3],
          ['who', B, 4],
        ],
        I,
        this.mats.crowd,
      ),
    ];
    if (SI.length) {
      const o = mesh(
        [
          ['position', SP, 3],
          ['aStick', SB.filter((_, i) => i % 5 < 4), 4],
          ['aSeed', SB.filter((_, i) => i % 5 === 4), 1],
          ['aCol', col, 3],
        ],
        SI,
        this.mats.stick,
      );
      o.renderOrder = 13;
      this.folk.push(o);
    }
    this.ball.visible = level >= 7;
    this.crowd.sway.value = 0.1 + level * 0.075;
  }
  /** Spots and the stage's lamps take the car's colour */
  tint(hex) {
    this.paint = hex;
    // a black or a white car still needs a colour: lift it, and give grey ones a violet cast
    const c = new THREE.Color(hex),
      hsl = c.getHSL({});
    c.setHSL(hsl.s < 0.2 ? 0.74 : hsl.h, Math.max(0.75, hsl.s), 0.6);
    const out = '#' + c.getHexString();
    for (const b of this.beams)
      if (b.colour === 'paint') {
        b.cone.geometry.dispose();
        b.cone.geometry = this.beamGeo(out);
      }
    this.crowd.rim.value.set(out);
    const l = lin(out);
    for (const q of this.lights) if (q.paint) q.c = l.map(v => v * q.paint);
  }

  // ---------- lamps ----------
  buildLamps() {
    const lamp = (x, y, z, color, reach, power, o = {}) => {
      const p = V3(x, y, z).applyMatrix4(this.M);
      this.lights.push({ x: p.x, y: p.y, z: p.z, r: reach, c: lin(color).map(c => c * power), down: 0, from: 0, ...o });
    };
    this.lights = [];
    lamp(-1.8, 3.2, 2.4, '#fff0e0', 7, 1.35); // front of house
    lamp(2.6, 2.6, 1.8, '#c8d8ff', 6, 0.9);
    lamp(-3.4, 1.4, -1.2, '#ffffff', 6, 2.4, { paint: 2.4 }); // the car's colour on both flanks
    lamp(3.0, 1.6, -2.4, '#ffffff', 6, 2.2, { paint: 2.2 });
    lamp(0, 3.4, -3.4, '#ff3a90', 7, 2.4); // the neon
    lamp(COUNTER[0] - 0.7, 1.9, COUNTER[1] + 0.9, '#ffd890', 3.6, 1.5);
    lamp(COUNTER[0], 1.3, COUNTER[1] + 0.15, '#b070ff', 2.4, 1.6);
    lamp(LEFT + 1.4, 2.5, -0.5, '#ffc080', 5.5, 1.5);
    lamp(RIGHT - 1.5, 2.6, -1.5, '#ffe0b0', 5.5, 1.35);
    lamp(-6.2, 2.4, 5, '#ff5030', 6.5, 1.5); // lanterns over the pit
    lamp(6.2, 2.4, 5, '#ff5030', 6.5, 1.5);
    lamp(0, 2.8, 6.5, '#7040c0', 7, 1.1, { from: 2 });
  }
  lamps() {
    const dim = 0.85 + Math.max(0, this.level) * 0.04;
    for (let i = 0; i < NL; i++) {
      const l = this.lights[i],
        p = U.uLamp.value[i],
        q = U.uLampCol.value[i];
      if (!l || this.level < l.from) {
        p.set(0, -99, 0, 0.1);
        q.set(0, 0, 0, 0);
        continue;
      }
      p.set(l.x, l.y, l.z, l.r);
      q.set(l.c[0] * dim, l.c[1] * dim, l.c[2] * dim, l.down);
    }
  }

  // ---------- the camera ----------
  reach(g) {
    const ce = Math.cos(g.el),
      x = Math.sin(g.az) * ce,
      y = Math.sin(g.el),
      z = Math.cos(g.az) * ce;
    let t = 20;
    if (x > 1e-4) t = Math.min(t, (RIGHT - 0.6 - g.x) / x);
    if (x < -1e-4) t = Math.min(t, (LEFT + 0.6 - g.x) / x);
    if (z > 1e-4) t = Math.min(t, (NEAR - 0.3 - g.z) / z);
    if (y > 1e-4) t = Math.min(t, (3.4 - g.y) / y);
    return t;
  }
  aim(cam, dt, w, h) {
    const E = this.C.E,
      d = E.rig.drag,
      calm = this.still.matches,
      hero = E.hero(),
      v = VIEWS[this.view] || VIEWS.club;
    if (this.fresh) {
      d.x = d.y = 0;
      d.zoom = 1;
      this.fresh = false;
    }
    if (!d.on) d.t = 9;
    d.x = clamp(d.x, -0.5, 0.5);
    d.y = clamp(d.y, -0.1, 0.35);
    d.zoom = clamp(d.zoom, 0.75, 1.2);
    if (this.measure || w !== this.w || h !== this.h) {
      this.layout(w, h);
      this.w = w;
      this.h = h;
      this.measure = false;
    }
    this.move(calm ? 0 : dt);
    const free = this.free,
      aspect = w / h,
      g = this.goal,
      tall = free.w * aspect < free.h * 0.9,
      [bx, by, bz] = v.box;
    this.n = 0;
    // on an upright phone the stage is narrower: the car and the sign, not the whole room
    const wide = this.view === 'club' && tall ? 0.72 : 1;
    for (let i = 0; i < 8; i++)
      this.pts[this.n++].set(
        v.at[0] + (i & 1 ? bx : -bx) * wide,
        v.at[1] + (i & 2 ? by : -by),
        v.at[2] + (i & 4 ? bz : -bz) * (this.view === 'club' ? 0.4 : 1),
      );
    [g.x, g.y, g.z] = v.at;
    g.az = v.az + d.x + (calm ? 0 : Math.sin(this.t * 0.13) * (this.view === 'club' ? 0.09 : 0.03));
    g.el = clamp(v.el + d.y, 0.03, 0.6);
    g.fov = v.fov;
    this.fit(g, free.w * 0.98, free.h * 0.96, aspect, v.near);
    g.d = Math.min(this.reach(g), g.d * d.zoom);
    g.sx = free.x * 2 + free.w - 1;
    g.sy = 1 - (free.y * 2 + free.h);
    const c = this.pose,
      k = this.snap || calm ? 1 : 1 - Math.exp(-dt * 3.6);
    for (const key of GLIDE) c[key] += (g[key] - c[key]) * k;
    this.snap = false;
    const ce = Math.cos(c.el),
      eye = cam.position;
    eye.set(c.x + Math.sin(c.az) * ce * c.d, c.y + Math.sin(c.el) * c.d, c.z + Math.cos(c.az) * ce * c.d);
    eye.x = clamp(eye.x, LEFT + 0.5, RIGHT - 0.5);
    eye.y = clamp(eye.y, 0.3, 3.5);
    eye.z = clamp(eye.z, FAR + 0.6, NEAR - 0.25);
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
    if (this.glowsOf !== hero) {
      this.glowsOf = hero;
      this.glows = new Set();
      hero.group.traverse(o => o.material?.uniforms?.uGlow && this.glows.add(o.material.uniforms.uGlow));
    }
    for (const u of this.glows) u.value[0] = 0.25;
  }
  /** What moves: the spots sweep, the tokens turn, the ball */
  move(dt) {
    this.t += dt;
    const t = this.t,
      down = (this.tmpDown ||= V3(0, -1, 0)),
      to = (this.tmpTo ||= V3(0, 0, 0));
    for (const b of this.beams) {
      const side = b.i === 2 ? 0 : Math.sign(b.x),
        x = side * 1.2 + Math.sin(t * 0.55 + b.i * 1.9) * 1.9,
        z = -0.4 + Math.cos(t * 0.41 + b.i * 2.7) * 1.4;
      to.set(x - b.x, -TRUSS, z - b.z);
      const len = to.length();
      b.pivot.quaternion.setFromUnitVectors(down, to.divideScalar(len));
      b.cone.scale.set(1.2, len, 1.2);
    }
    this.coins.forEach((o, i) => (o.rotation.y = Math.sin(t * 0.9 + i * 0.8) * 0.7));
    if (this.ball.visible) {
      this.sphere.rotation.y = t * 0.5;
      this.flecks.rotation.y = t * 0.22;
    }
  }
}

/** Black lacquered boards that mirror what stands on them. uv is the place in room space */
function stageMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uRefl: { value: null }, uRefOn: { value: 1 }, uReflMat: { value: new THREE.Matrix4() } },
    vertexShader:
      'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU; uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat; ${GLSL}
    void main(){ if(uMirror>.5) discard; vec2 q=vU; vec3 I=vP-cameraPosition; float dist=length(I); vec3 V=-I/dist, N=vec3(0.,1.,0.);
      float board=floor(q.x*3.2), n=vnoise(vec2(q.x*40.,q.y*2.+board*7.));
      vec3 alb=vec3(.052,.032,.036)*(.75+.5*h21(vec2(board,3.))+.35*n);
      float seam=1.-smoothstep(.0,.04,abs(fract(q.x*3.2)-.5)*-1.+.5); alb*=1.-.55*seam;
      // a ring of brass marks where the car stands, and tape
      float ring=1.-smoothstep(.012,.035,abs(length(q)-2.55)); alb=mix(alb,vec3(.6,.42,.14),ring);
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)+lampLight(vP,N,V,.6,spec); l=l/(1.+.22*max(l.r,max(l.g,l.b)));
      vec3 col=alb*l+min(spec,vec3(1.6))*.035+vec3(.5,.3,.08)*ring*.25;
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w+vec2(vnoise(q*2.3)-.5,vnoise(q.yx*2.+9.)-.5)*.007; float dn=h21(gl_FragCoord.xy); vec3 rc=vec3(0.); float tw=0.;
      for(int i=0;i<7;i++){ float t=(float(i)+dn)/7.*2.-1.; float w=1.-abs(t)*.75; rc+=min(texture2D(uRefl,clamp(ru+vec2(0.,t*.012),.001,.999)).rgb,vec3(6.))*w; tw+=w; }
      rc/=tw; if(uRefOn<.5) rc=vec3(.05,.03,.06);
      col+=rc*(.13+.6*pow(1.-clamp(V.y,0.,1.),3.))*(1.-.5*seam); gl_FragColor=vec4(col,1.); }`,
  });
}
/** Six people seen from behind: red is how light the cloth is, green the edge that the stage lights */
function backs() {
  const W = 64,
    H = 128,
    cv = document.createElement('canvas');
  cv.width = 6 * W;
  cv.height = 2 * H;
  const g = cv.getContext('2d'),
    r = rng(12);
  for (let i = 0; i < 6; i++)
    for (const up of [0, 1]) {
      const x = i * W,
        y = up * H,
        oval = (a, b, rx, ry) => {
          g.beginPath();
          g.ellipse(x + a, y + b, rx, ry, 0, 0, 6.2832);
          g.fill();
        },
        limb = (pts, wide) => {
          g.lineWidth = wide;
          g.beginPath();
          pts.forEach(([a, b], k) => (k ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)));
          g.stroke();
        },
        shape = (c, dy) => {
          g.fillStyle = g.strokeStyle = c;
          g.lineCap = g.lineJoin = 'round';
          g.save();
          g.translate(0, dy);
          const wide = i % 2 ? 13 : 15; // half the shoulders
          oval(32, 31, 10, 12); // head
          if (i % 3 === 1) {
            // long hair
            oval(32, 34, 13, 15);
            oval(32, 46, 11, 9);
          }
          if (i === 2) oval(32, 17, 6, 6); // tied up
          if (i === 4) g.fillRect(x + 21, y + 20, 22, 7); // a cap
          if (i === 5) oval(32, 28, 14, 12); // a perm
          limb(
            [
              [32, 40],
              [32, 50],
            ],
            8,
          ); // neck
          g.beginPath(); // coat
          g.moveTo(x + 32 - wide, y + 55);
          g.quadraticCurveTo(x + 32, y + 42, x + 32 + wide, y + 55);
          g.lineTo(x + 32 + wide * 0.7, y + 92);
          g.lineTo(x + 32 - wide * 0.7, y + 92);
          g.fill();
          limb(
            [
              [27, 90],
              [26, 127],
            ],
            9,
          );
          limb(
            [
              [37, 90],
              [38, 127],
            ],
            9,
          );
          for (const s of [-1, 1]) {
            const a = 32 + s * (wide - 2);
            if (up)
              limb(
                [
                  [a, 55],
                  [a + s * 11, 42],
                  [a + s * 7, 17],
                ],
                7,
              );
            else
              limb(
                [
                  [a, 55],
                  [a + s * 5, 72],
                  [a + s * 3, 90],
                ],
                7,
              );
          }
          g.restore();
        };
      shape('rgb(0,255,0)', 0); // the lit edge: what the body below does not cover
      shape(`rgb(${50 + ((r() * 190) | 0)},0,0)`, 2.5);
    }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}
function crowdMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: u.time, uSway: u.sway, uRim: u.rim, uMap: { value: backs() } },
    vertexShader: `attribute vec4 who; uniform float uTime,uSway; varying vec2 vUv; varying float vS,vH;
    void main(){ vec3 to=cameraPosition-position; vec2 r=normalize(vec2(to.z,-to.x)+1e-4); float seed=fract(who.w), up=floor(who.w);
      float hop=abs(sin(uTime*3.4+seed*5.))*.07*uSway, lean=sin(uTime*1.7+seed*6.283)*.09*uSway*who.y;
      vec3 p=position+vec3(r.x*(who.x+lean),who.y+hop,r.y*(who.x+lean));
      vUv=vec2(who.z/6.,(1.-up)*.5+who.y/(1.75*1.07)*.5); vS=seed; vH=who.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vS,vH; uniform sampler2D uMap; uniform vec3 uRim;
    void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.55) discard;
      vec3 cloth=mix(vec3(.05,.025,.07),mix(vec3(.16,.05,.11),vec3(.04,.09,.17),step(.5,fract(vS*7.))),fract(vS*3.))*(.45+1.1*t.r);
      vec3 rim=mix(uRim,vec3(1.,.25,.6),step(.6,fract(vS*11.)))*t.g*(.35+.4*vH*.5);
      gl_FragColor=vec4(cloth*(.35+.45*vH)+rim,1.); }`,
    side: THREE.DoubleSide,
  });
}
/** Glow sticks: a bright core and a halo, swung about the hand. aStick: corner x, y, hand's place sideways, its height */
export function stickMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: u.time, uSway: u.sway, uScale: u.scale || { value: 1 } },
    vertexShader: `attribute vec4 aStick; attribute float aSeed; attribute vec3 aCol; uniform float uTime,uSway,uScale; varying vec2 vUv; varying vec3 vC;
    void main(){ vec3 to=cameraPosition-position; vec2 r=normalize(vec2(to.z,-to.x)+1e-4); float a=sin(uTime*3.4+aSeed*2.2)*(.18+.75*uSway)+(fract(aSeed*5.)-.5)*.6;
      vec2 d=vec2(sin(a),cos(a)), n=vec2(d.y,-d.x); vec2 q=(d*(aStick.y*.5-.11)+n*aStick.x*.085)*uScale;
      vec3 p=position+vec3(r.x*(aStick.z+q.x),aStick.w+q.y,r.y*(aStick.z+q.x)); vUv=vec2(aStick.x,aStick.y); vC=aCol;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vC;
    void main(){ float y=(vUv.y*.5-.11); float seg=length(vec2(vUv.x*.085,max(0.,abs(y-.085)-.09)));
      float core=1.-smoothstep(.01,.022,seg), halo=pow(max(0.,1.-seg/.085),2.);
      gl_FragColor=vec4(vC*(core*2.4+halo*.75)+vec3(core*.5),1.); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
