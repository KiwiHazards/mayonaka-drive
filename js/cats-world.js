// The lucky cats in the world, campaign only. One cat is built in code once, and a few settings to stand it in; those near
// the player are copied into one pooled mesh with one mesh of warm light, so they cost two draw calls however many there are.
// Drive up slowly and it hops, rings its bell and is yours. Places and rules: cats.js.
import { THREE, Mesher, nightMaterial, glowMaterial, V3 } from './kit.js';
import { ROAD, DOWN } from './net.js';
import { perches } from './finds.js';
import { aside } from './seasons.js';
import { CATS, NEAR, PACE, TOTAL, has, count, take } from './cats.js';

const SLOTS = 6, // as many as are drawn at once
  FAR = 260, // metres
  HOP = 0.7, // seconds
  SIZE_UP = 1.15; // the cat stands a little larger than life, to read from the road
const WHITE = { fur: '#f6efe2', inner: '#ff9aa8', ear: '#f6efe2', lit: 0.3 },
  GOLD = { fur: '#e0a01e', inner: '#c8501c', ear: '#e0a01e', lit: 0.24 };

/** A smooth squashed ball with true normals */
function ball(m, x, y, z, rx, ry, rz, seg = 14) {
  const rings = Math.max(5, (seg * 0.65) | 0),
    base = m.p.length / 3;
  for (let j = 0; j <= rings; j++) {
    const b = (j / rings) * Math.PI - Math.PI / 2,
      cb = Math.cos(b),
      sb = Math.sin(b);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2,
        nx = cb * Math.sin(a),
        nz = cb * Math.cos(a);
      m.vert(x + nx * rx, y + sb * ry, z + nz * rz, nx / rx, sb / ry, nz / rz);
    }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i,
        d = a + seg + 1;
      m.i.push(a, a + 1, d + 1, a, d + 1, d);
    }
}
/** 招き猫, about 60 cm, sitting on y = 0 and looking along +z. Its own left paw is up */
export function buildCat(m, look = WHITE) {
  const { fur, inner, ear, lit } = look,
    white = () => m.set(fur, lit, 0.25),
    red = () => m.set('#e32b24', 0.4, 0.3),
    gold = () => m.set('#ffbe2e', 0.75, 0.7),
    dark = () => m.set('#140c14', 0, 0.3);
  // body, haunches and the tail curled round
  white();
  ball(m, 0, 0.17, -0.01, 0.15, 0.175, 0.125);
  for (const s of [-1, 1]) {
    ball(m, s * 0.115, 0.075, 0, 0.075, 0.08, 0.115, 10);
    ball(m, s * 0.12, 0.03, 0.1, 0.05, 0.032, 0.062, 8);
  }
  m.tube(
    [
      [-0.06, 0.06, -0.13],
      [-0.17, 0.09, -0.11],
      [-0.2, 0.19, -0.08],
    ],
    0.034,
    7,
  );
  ball(m, -0.2, 0.19, -0.08, 0.036, 0.036, 0.036, 8);
  // the raised paw, standing clear of the head so that it shows as a shape of its own
  m.tube(
    [
      [0.12, 0.23, 0.02],
      [0.232, 0.33, 0.035],
      [0.235, 0.46, 0.055],
    ],
    0.048,
    8,
  );
  ball(m, 0.232, 0.33, 0.035, 0.05, 0.05, 0.05, 8);
  ball(m, 0.235, 0.49, 0.06, 0.062, 0.072, 0.05, 10);
  m.set(inner, 0.45, 0.2);
  ball(m, 0.235, 0.478, 0.106, 0.024, 0.022, 0.01, 8);
  for (const [x, y] of [
    [-0.03, 0.035],
    [0, 0.047],
    [0.03, 0.035],
  ])
    ball(m, 0.235 + x, 0.48 + y, 0.103, 0.011, 0.012, 0.008, 6);
  // the coin it holds, and the other paw over it
  gold();
  ball(m, -0.035, 0.145, 0.127, 0.066, 0.098, 0.018, 12);
  m.set('#7a3c10', 0.1);
  m.box(-0.035, 0.11, 0.146, 0.012, 0.075, 0.006, '');
  for (const y of [0.115, 0.145, 0.175]) m.box(-0.035, y, 0.146, 0.06, 0.01, 0.006, '');
  white();
  m.tube(
    [
      [-0.12, 0.25, 0.05],
      [-0.115, 0.18, 0.13],
      [-0.075, 0.165, 0.15],
    ],
    0.038,
    8,
  );
  ball(m, -0.07, 0.165, 0.152, 0.038, 0.036, 0.03, 8);
  // the head: wide and round
  white();
  ball(m, 0, 0.445, 0.015, 0.185, 0.155, 0.145, 18);
  for (const s of [-1, 1]) {
    m.set(s > 0 ? ear : fur, lit, 0.25);
    const a = [s * 0.172, 0.5, 0.02],
      b = [s * 0.045, 0.585, 0.02],
      tip = [s * 0.152, 0.665, 0.01],
      back = [s * 0.11, 0.53, -0.075],
      front = s > 0 ? [b, a, tip] : [a, b, tip];
    m.tri(...front);
    m.tri(s > 0 ? a : back, s > 0 ? back : a, tip);
    m.tri(s > 0 ? back : b, s > 0 ? b : back, tip);
    m.set(inner, 0.4);
    const c = [(a[0] + b[0] + tip[0]) / 3, (a[1] + b[1] + tip[1]) / 3],
      k = p => [c[0] + (p[0] - c[0]) * 0.56, c[1] + (p[1] - c[1]) * 0.56, 0.027];
    m.tri(...front.map(k));
  }
  // the face: big eyes with a light in each, a small nose, mouth and whiskers
  for (const s of [-1, 1]) {
    dark();
    ball(m, s * 0.07, 0.462, 0.146, 0.028, 0.036, 0.014, 10);
    m.set('#ffffff', 1.1);
    ball(m, s * 0.07 - 0.009, 0.475, 0.162, 0.008, 0.009, 0.005, 6);
    m.set(inner, 0.4);
    ball(m, s * 0.118, 0.415, 0.124, 0.03, 0.017, 0.014, 8);
    dark();
    m.bar([0, 0.412, 0.163], [s * 0.026, 0.397, 0.16], 0.009);
    for (const [y, dy] of [
      [0.428, 0.012],
      [0.406, -0.004],
      [0.384, -0.02],
    ])
      m.bar([s * 0.1, y, 0.14], [s * 0.212, y + dy, 0.092], 0.006);
  }
  m.set('#e8506a', 0.4);
  ball(m, 0, 0.424, 0.16, 0.017, 0.012, 0.01, 8);
  // red collar and gold bell
  red();
  const ring = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.sin(a) * 0.125, 0.305 - Math.cos(a) * 0.018, 0.004 + Math.cos(a) * 0.116];
  });
  m.tube(ring, 0.022, 6);
  gold();
  ball(m, 0, 0.262, 0.14, 0.042, 0.042, 0.038, 10);
  dark();
  m.box(0, 0.237, 0.176, 0.042, 0.009, 0.008, '');
  ball(m, 0, 0.262, 0.178, 0.01, 0.01, 0.006, 6);
}

/** What a cat stands by. +z towards the road. Returns the height of its seat. Each goes a little way into the ground */
const SETS = {
  mat(m) {
    m.set('#6c6878', 0.08, 0.2).box(0, -1.2, 0, 0.6, 1.48, 0.52);
    m.set('#8a8494', 0.1, 0.2).box(0, 0.28, 0, 0.68, 0.06, 0.6, '');
    return cushion(m, 0.34, '#b8242c');
  },
  crate(m) {
    for (const [y, c] of [
      [0, '#2f62a8'],
      [0.27, '#d89a22'],
    ]) {
      m.set(c, 0.12, 0.3).box(0, y, 0, 0.56, 0.25, 0.46, '');
      m.set('#1a1420', 0).box(0, y + 0.13, 0.232, 0.36, 0.07, 0.006, '');
    }
    m.set('#4a4652', 0.08).box(0, -1.2, 0, 0.5, 1.2, 0.42);
    return cushion(m, 0.52, '#5a2a78');
  },
  vending(m) {
    // the machine stands behind, a lit window of bottles
    const x = -0.56,
      z = -0.42;
    m.set('#a82c34', 0.1, 0.5).box(x, -0.7, z, 0.82, 2.45, 0.46);
    m.set('#dfeaff', 0.85).box(x, 0.82, z + 0.235, 0.68, 0.74, 0.01, '');
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 5; i++) {
        m.set(['#e8503c', '#3c9ae0', '#54b46a', '#f0b43c', '#c8ccd8'][(i + r * 2) % 5], 0.55);
        m.box(x - 0.26 + i * 0.13, 0.9 + r * 0.34, z + 0.247, 0.07, 0.22, 0.012, '');
      }
    m.set('#14121a', 0.02).box(x, 0.2, z + 0.235, 0.5, 0.2, 0.012, '');
    m.set('#f4ead0', 0.7).box(x, 0.6, z + 0.238, 0.68, 0.06, 0.012, '');
    m.set('#7a5234', 0.12).box(0, -0.9, 0, 0.56, 1.12, 0.46);
    m.set('#9a6c44', 0.14).box(0, 0.22, 0, 0.62, 0.05, 0.52, '');
    return cushion(m, 0.27, '#2a4a8a');
  },
  stair(m) {
    for (let i = 0; i < 4; i++)
      m.set(i % 2 ? '#6a6478' : '#767084', 0.08, 0.2).box(-0.62, -0.9, 0.05 - i * 0.26, 0.7, 1.08 + i * 0.22, 0.26);
    m.set('#2a2632', 0, 0.5);
    for (const x of [-0.97]) {
      m.box(x, 0, 0.14, 0.04, 0.9, 0.04).box(x, 0, -0.72, 0.04, 1.6, 0.04);
      m.bar([x, 0.9, 0.14], [x, 1.6, -0.72], 0.045);
    }
    m.set('#6c6878', 0.08, 0.2).box(0, -0.9, 0, 0.58, 1.14, 0.5);
    return cushion(m, 0.24, '#b8242c');
  },
  lamp(m) {
    const x = -0.52,
      z = -0.24;
    m.set('#34303e', 0.04, 0.6).cyl(x, -0.9, z, 0.06, 0.05, 2.8, 8);
    m.cyl(x, -0.1, z, 0.12, 0.1, 0.25, 8);
    m.bar([x, 1.86, z], [x + 0.3, 1.88, z], 0.04);
    m.set('#ffd48a', 1.5).cyl(x + 0.3, 1.5, z, 0.11, 0.11, 0.28, 10, false);
    m.set('#2a1418', 0)
      .cyl(x + 0.3, 1.77, z, 0.13, 0.07, 0.07, 10)
      .cyl(x + 0.3, 1.45, z, 0.07, 0.11, 0.06, 10);
    m.set('#6c6878', 0.1, 0.2).box(0, -0.9, 0, 0.56, 1.14, 0.48);
    m.set('#8a8494', 0.1, 0.2).box(0, 0.24, 0, 0.64, 0.05, 0.56, '');
    return cushion(m, 0.29, '#b8242c');
  },
};
/** A flat cushion with gold corners; returns where the cat sits */
function cushion(m, y, color) {
  m.set(color, 0.2, 0.1).box(0, y, 0, 0.52, 0.055, 0.44, '');
  m.set('#e8b83c', 0.35, 0.3);
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(s * 0.265, y, t * 0.225, 0.04, 0.05, 0.04, '');
  return y + 0.05;
}

/** The warm light of one waiting cat: on the ground, and a soft round halo behind it that carries 60 m. No blinking */
function buildGlow(m, top, yaw, lift) {
  // the halo (the second quad) is grown with distance by swell(), about its own middle

  const y = 0.04 - (lift > 0.8 ? 0.6 : lift); // the pool lies on the pavement, or on the parapet's foot
  m.set('#ffab48', 0.62, 0, 1).quad([-1.3, y, 1.2], [1.3, y, 1.2], [1.3, y, -1], [-1.3, y, -1]);
  m.move(0, top, 0, yaw);
  m.set('#ffb458', 0.5, 0, 1).quad([-0.85, -0.45, -0.19], [0.85, -0.45, -0.19], [0.85, 1.25, -0.19], [-0.85, 1.25, -0.19]);
  m.pop();
}

const turnOf = c => (ROAD[c.road].di < DOWN && c.lat > 0 ? 0.65 : -0.65); // towards the driver coming

/** E: what the campaign has from main.js; camp: the Campaign */
export function createCats(E, camp) {
  const state = () => camp.career.state,
    pathOf = c => (ROAD[c.road].di < DOWN ? camp.paths[ROAD[c.road].di] : ROAD[c.road].path);
  let shown = false,
    kit = null,
    spots = null,
    wait = 0,
    hop = null, // {slot, t}
    near = [],
    drawn = '',
    gold = null;

  /** Made once, at the first need: the templates and the two pooled meshes */
  function build() {
    const cat = new Mesher(),
      sets = {};
    buildCat(cat);
    for (const k in SETS) {
      const m = new Mesher(),
        top = SETS[k](m);
      sets[k] = { m, top, glow: {} };
    }
    const most = list => Math.max(...list),
      SIZE = { position: 3, normal: 3, uv: 2, tint: 3, fx: 4 },
      pool = (verts, idx, mat) => {
        const g = new THREE.BufferGeometry();
        for (const [n, size] of Object.entries(SIZE))
          g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(verts * size), size).setUsage(THREE.DynamicDrawUsage));
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1).setUsage(THREE.DynamicDrawUsage));
        const mesh = new THREE.Mesh(g, mat);
        mesh.frustumCulled = false;
        mesh.layers.set(3); // not in the road's mirror or the cars' reflections: two draw calls a frame in all
        mesh.userData.whole = true;
        return mesh;
      },
      all = Object.values(sets),
      body = pool(
        SLOTS * (cat.p.length / 3 + most(all.map(s => s.m.p.length / 3))),
        SLOTS * (cat.i.length + most(all.map(s => s.m.i.length))),
        nightMaterial({ own: true }),
      ),
      light = pool(SLOTS * 8, SLOTS * 12, glowMaterial({ own: true }));
    light.renderOrder = 10;
    kit = { cat, sets, body, light };
  }
  /** The light for this setting at this height and turn, made once */
  function glowOf(c) {
    const set = kit.sets[c.set],
      yaw = turnOf(c);
    return (set.glow[yaw + ' ' + c.lift] ||= aside(() => {
      const m = new Mesher();
      buildGlow(m, set.top, yaw, c.lift);
      return m;
    }));
  }
  /** Where each cat stands in its world */
  function place(c) {
    const path = pathOf(c),
      M = path.faceRoad(c.s, c.lat, c.lift);
    return { c, M, p: V3(0, 0, 0).setFromMatrixPosition(M), di: ROAD[c.road].di, cat: new THREE.Matrix4(), v: 0, i: 0 };
  }

  const P = V3(0, 0, 0),
    N = new THREE.Matrix3(),
    T = new THREE.Matrix4(),
    R = new THREE.Matrix4();
  /** Copy a template into a mesh's buffers at vertex v, index i, moved by M */
  function copy(mesh, m, M, v, i) {
    const g = mesh.geometry,
      A = g.attributes,
      pos = A.position.array,
      nor = A.normal.array,
      n = m.p.length / 3;
    N.setFromMatrix4(M);
    for (let k = 0; k < n; k++) {
      P.set(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2])
        .applyMatrix4(M)
        .toArray(pos, (v + k) * 3);
      P.set(m.n[k * 3], m.n[k * 3 + 1], m.n[k * 3 + 2])
        .applyMatrix3(N)
        .toArray(nor, (v + k) * 3);
    }
    A.uv.array.set(m.u, v * 2);
    A.tint.array.set(m.c, v * 3);
    A.fx.array.set(m.f, v * 4);
    for (let k = 0; k < m.i.length; k++) g.index.array[i + k] = v + m.i[k];
    return n;
  }
  const catMatrix = (s, lift) =>
    s.cat
      .copy(s.M)
      .multiply(T.makeTranslation(0, kit.sets[s.c.set].top + lift, 0))
      .multiply(R.makeRotationY(turnOf(s.c)))
      .multiply(T.makeScale(SIZE_UP, SIZE_UP, SIZE_UP));
  function fill() {
    let v = 0,
      i = 0,
      gv = 0,
      gi = 0;
    for (const s of near) {
      const set = kit.sets[s.c.set],
        cat = kit.cat;
      s.v = v;
      s.i = i;
      v += copy(kit.body, cat, catMatrix(s, 0), v, i);
      i += cat.i.length;
      v += copy(kit.body, set.m, s.M, v, i);
      i += set.m.i.length;
      s.gv = -1;
      s.k = 1;
      if (!has(state(), s.c.id)) {
        s.gv = gv;
        const g = glowOf(s.c);
        gv += copy(kit.light, g, s.M, gv, gi);
        gi += g.i.length;
      }
    }
    for (const [mesh, n] of [
      [kit.body, i],
      [kit.light, gi],
    ]) {
      const g = mesh.geometry;
      g.setDrawRange(0, n);
      for (const a of Object.values(g.attributes)) a.needsUpdate = true;
      g.index.needsUpdate = true;
      mesh.visible = n > 0;
    }
  }
  /** Each waiting cat's halo, wider the further off it is seen from, so that it still shows at 60 m. Steady, never a blink */
  function swell() {
    const g = kit.light.geometry,
      pos = g.attributes.position.array;
    let any = false;
    for (const s of near) {
      if (s.gv < 0) continue;
      const k = Math.min(2.6, Math.max(1, s.p.distanceTo(E.rig.cam.position) / 22));
      if (Math.abs(k - s.k) < 0.02) continue;
      s.k = k;
      any = true;
      const src = glowOf(s.c).p;
      // vertices 4 to 7 are the halo
      let x = 0,
        y = 0,
        z = 0;
      for (let v = 4; v < 8; v++) ((x += src[v * 3] / 4), (y += src[v * 3 + 1] / 4), (z += src[v * 3 + 2] / 4));
      for (let v = 4; v < 8; v++)
        P.set(x + (src[v * 3] - x) * k, y + (src[v * 3 + 1] - y) * k, z + (src[v * 3 + 2] - z) * k)
          .applyMatrix4(s.M)
          .toArray(pos, (s.gv + v) * 3);
    }
    if (any) g.attributes.position.needsUpdate = true;
  }
  const hide = () => {
    if (kit) kit.body.visible = kit.light.visible = false;
    drawn = '';
    near = [];
    hop = null;
  };
  /** The nearest few in this part of the city, into the mesh when the list changes */
  function gather() {
    const S = E.S,
      world = E.worlds()[S.di];
    if (!world) return hide();
    aside(() => {
      if (!kit) build();
      spots ||= {};
      for (const c of CATS) if (ROAD[c.road].di === S.di) spots[c.id] ||= place(c);
    });
    const b = camp.body,
      here = camp.path.pos(b.s, b.lat),
      d = s => Math.hypot(s.p.x - here.x, s.p.z - here.z),
      list = Object.values(spots)
        .filter(s => s.di === S.di && d(s) < FAR)
        .sort((x, y) => d(x) - d(y))
        .slice(0, SLOTS),
      key = list.map(s => s.c.id + +has(state(), s.c.id)).join() + S.di;
    if (kit.body.parent !== world.group) world.group.add(kit.body, kit.light);
    near = list;
    if (key !== drawn) {
      drawn = key;
      hop = null;
      fill();
    }
  }
  function found(s) {
    const got = take(state(), s.c.id);
    if (!got) return;
    camp.save();
    drawn = '';
    gather(); // its light goes out
    hop = { s, t: 0 };
    E.P.sfx?.('chime', 0.8);
    E.pop(`Lucky cat ${got.n} of ${TOTAL}  +¥${got.cash.toLocaleString('en')}`, 'cash');
    if (got.n === TOTAL) E.pop('The gold cat waits at Night Owl Tuning', 'good');
  }

  return {
    arrive() {
      shown = true;
      // people on Roppongi's pavement step round them
      perches.length = 0;
      for (const c of CATS) if (c.road === 'roppongi') perches.push([c.s, Math.sign(c.lat)]);
      wait = 0;
      drawn = '';
      if (camp.mode === 'roam') gather();
      else hide();
    },
    leave() {
      shown = false;
      perches.length = 0;
      hide();
    },
    step(dt) {
      if (!shown || camp.mode !== 'roam') return kit?.body.visible ? hide() : undefined;
      if ((wait -= dt) <= 0) {
        wait = 0.3;
        gather();
      }
      swell();
      if (hop) {
        hop.t += dt;
        const k = Math.min(1, hop.t / HOP),
          g = kit.body.geometry;
        copy(kit.body, kit.cat, catMatrix(hop.s, Math.sin(k * Math.PI) * 0.45), hop.s.v, hop.s.i);
        g.attributes.position.needsUpdate = true;
        if (k >= 1) hop = null;
      }
      if (!near.length || !camp.idle) return;
      const b = camp.body;
      if (b.speed >= PACE) return;
      const road = camp.road;
      for (const s of near)
        if (s.c.road === road && Math.hypot(b.s - s.c.s, b.lat - s.c.lat) <= NEAR && !has(state(), s.c.id)) return found(s);
    },
    /** The gold cat, on its shelf in Night Owl Tuning once all are found. room: the group of the shop, in room space */
    shelf(room) {
      const all = count(state()) === TOTAL;
      if (!gold && all)
        gold = aside(() => {
          const m = new Mesher();
          m.set('#8a5a34', 0.12, 0.4).box(0, -0.06, 0, 0.62, 0.06, 0.4);
          for (const x of [-0.2, 0.2]) m.set('#c8a24a', 0.2, 0.7).bar([x, -0.06, -0.02], [x, -0.24, -0.17], 0.025);
          cushion(m, 0, '#b8242c');
          m.move(0, 0.055, 0);
          buildCat(m, GOLD);
          m.pop();
          const mesh = m.mesh(nightMaterial({ own: true }));
          mesh.scale.setScalar(0.95);
          mesh.material.uniforms.uNoHead.value = 1;
          room.add(mesh);
          return mesh;
        });
      if (gold) gold.visible = all;
      return gold;
    },
    get meshes() {
      return kit && [kit.body, kit.light];
    },
    get near() {
      return near;
    },
    spot: c => aside(() => place(c)),
  };
}
