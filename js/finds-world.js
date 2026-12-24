// Barn finds in the world, campaign only: the six places at the kerb, the quiet signs, stopping there and the short
// scene when the shutter goes up. Rules and data are in finds.js.
import { THREE, U, Atlas, Mesher, nightMaterial, glowMaterial, clamp, lerp } from './kit.js';
import { CAR_STATS } from './career.js';
import { ROAD, DOWN } from './net.js';
import { buildCar } from './fleet.js';
import { callOff } from './pursuit.js';
import { FINDS, FIND, HEARD, FOUND, canStart, discover, doors, hush } from './finds.js';
import { createCard, createCaption } from './finds-ui.js';

export const WIDE = 6.2, // outside width of every place, and its depth and height
  DEEP = 3.6,
  HIGH = 2.95;
const OPEN_H = HIGH - 0.45, // top of the doorway
  FLOOR = 0.18,
  HALF_UP = 0.42,
  UP = 0.93;
const ease = k => k * k * (3 - 2 * k);
// three.js takes random numbers to name each thing it makes. Ours come from our own, so that the game's sequence is
// the same with or without barn finds (tools/page/events.js compares builds with fixed numbers).
let seed = 7;
const own = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function quietly(make) {
  const theirs = Math.random;
  Math.random = own;
  try {
    return make();
  } finally {
    Math.random = theirs;
  }
}

/** Walls, floor, roof and doorway, then what makes this kind of place itself. x: the viewer's right, +z: towards the road */
export function build(f, atlas, mat) {
  const m = new Mesher(),
    g = new Mesher(),
    W = WIDE,
    D = DEEP,
    H = HIGH,
    wall = { shed: '#46625a', garage: '#77707e', arch: '#6e3a30', boat: '#6a503a', bay: '#5a5c68' }[f.kind],
    trim = { shed: '#2e3f3c', garage: '#4c4856', arch: '#8a7468', boat: '#c8c0b0', bay: '#33343e' }[f.kind];
  // inside: a little light of its own, so the back wall reads at night
  m.set('#3c3640', 0.03, 0.15).box(0, 0, -D / 2, W, FLOOR, D);
  m.set(wall, 0.07).box(0, FLOOR, -D + 0.08, W - 0.3, H - FLOOR, 0.16, 'db');
  m.set(wall, 0.03).box(0, FLOOR, -D + 0.001, W - 0.3, H - FLOOR, 0.002, 'dtlrf');
  for (const s of [-1, 1]) {
    m.set(wall, 0.02).box(s * (W / 2 - 0.08), 0, -D / 2, 0.16, H, D);
    m.set(wall, 0.02).box(s * (W / 2 - 0.3), 0, -0.12, 0.6, OPEN_H, 0.24);
  }
  m.set(wall, 0.02).box(0, OPEN_H, -0.12, W, H - OPEN_H, 0.24, '');
  m.set(trim, 0, 0.3).box(0, H, -D / 2 + 0.2, W + 0.4, 0.14, D + 0.6, '');
  for (const s of [-1, 1]) m.set('#8a8694', 0, 0.5).box(s * (W / 2 - 0.6), FLOOR, 0.02, 0.07, OPEN_H - FLOOR, 0.1);
  // things along the back: a shelf with tins, a stack of tyres, a calendar
  m.set('#6a5a48', 0.05).box(-1.4, 1.75, -D + 0.3, 2.2, 0.07, 0.28, '');
  ['#c8483c', '#d8c070', '#3f8f6b', '#8fa3b0', '#c8483c'].forEach((c, i) =>
    m.set(c, 0.12, 0.3).cyl(-2.25 + i * 0.4, 1.82, -D + 0.3, 0.09, 0.09, 0.2 + (i % 3) * 0.05, 8),
  );
  for (let i = 0; i < 3; i++) m.set('#17151b', 0, 0.25).cyl(W / 2 - 0.62, FLOOR + i * 0.24, -D + 0.62, 0.32, 0.32, 0.22, 10);
  m.set('#e8dcc4', 0.35).box(1.5, 1.45, -D + 0.18, 0.5, 0.7, 0.02, '');
  m.set('#c8483c', 0.4).box(1.5, 1.98, -D + 0.2, 0.5, 0.17, 0.02, '');
  // the face of the place
  if (f.kind === 'shed') {
    for (let x = -W / 2 + 0.2; x < W / 2; x += 0.3) m.set(trim, 0.02, 0.4).box(x, OPEN_H + 0.02, 0.01, 0.07, H - OPEN_H - 0.04, 0.04, '');
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++) m.set(trim, 0.02, 0.4).box(s * (W / 2 - 0.16 - i * 0.26), 0, 0.02, 0.07, OPEN_H, 0.04);
    m.set('#7a4628', 0.02).box(-W / 2 + 0.3, 0.3, 0.005, 0.45, 0.5, 0.012, '');
    m.set('#3566b8', 0.04, 0.3).box(W / 2 - 0.28, FLOOR, 0.3, 0.34, 0.5, 0.26);
  } else if (f.kind === 'garage') {
    for (const s of [-1, 1]) m.set('#9a93a0', 0.02).box(s * (W / 2 - 0.02), 0, 0.02, 0.2, H, 0.08);
    m.set('#3c3a46', 0, 0.5).cyl(-W / 2 + 0.3, 0, 0.1, 0.05, 0.05, H, 6);
    m.set('#c9c3b4', 0.06, 0.3).box(W / 2 - 0.32, 1.2, 0.06, 0.28, 0.4, 0.1);
    for (let i = 0; i < 4; i++) m.set('#55505e', 0).box(W / 2 - 0.32, FLOOR + 0.1 + i * 0.13, 0.06, 0.3, 0.05, 0.04);
  } else if (f.kind === 'arch') {
    for (const s of [-1, 1])
      for (let y = 0; y < OPEN_H; y += 0.26)
        m.set(y % 0.52 < 0.2 ? '#8a4a38' : '#5e3028', 0.02).box(
          s * (W / 2 - 0.3 + (y % 0.52 < 0.2 ? 0.02 : -0.02)),
          y,
          0.01,
          0.62,
          0.22,
          0.06,
        );
    for (let i = 0; i <= 14; i++) {
      // the arch over the door: a ring of bricks
      const a = -1 + i / 7;
      m.move(a * (W / 2 - 0.35), OPEN_H - 0.02 + 0.4 * (1 - a * a), 0.05, 0, 0, -a * 0.27);
      m.set(i % 2 ? '#c87c58' : '#d8b89c', 0.14).box(0, 0, 0, 0.4, 0.4, 0.1, '');
      m.pop();
    }
    m.set('#4a5260', 0, 0.5).box(0, H + 0.14, -0.3, W + 1.4, 0.5, 0.5);
    for (let x = -W / 2 - 0.5; x <= W / 2 + 0.5; x += 0.55) m.set('#aab0bc', 0.05, 0.6).box(x, H + 0.3, -0.03, 0.08, 0.1, 0.03, '');
  } else if (f.kind === 'boat') {
    for (let x = -W / 2 + 0.12; x < W / 2; x += 0.24)
      m.set((x * 9) & 1 ? '#7a5c40' : '#5c4432', 0.02).box(x, OPEN_H + 0.02, 0.012, 0.2, H - OPEN_H - 0.04, 0.03, '');
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.3);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        m.set(i % 3 ? '#e8e2d6' : '#d8423c', 0.1).box(x + Math.cos(a) * 0.22, 1.5 + Math.sin(a) * 0.22, 0.05, 0.11, 0.11, 0.07, '');
      }
    }
    m.set('#25b4c8', 0.08, 0.6).cyl(-W / 2 - 0.3, FLOOR, -0.2, 0.2, 0.06, 2.3, 8);
  } else {
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        m.set(i % 2 ? '#17151b' : '#f0b020', i % 2 ? 0 : 0.35).box(s * (W / 2 - 0.3), i * (OPEN_H / 9), 0.02, 0.6, OPEN_H / 9, 0.02, '');
    for (const x of [-W / 2 - 0.55, -W / 2 - 0.1]) {
      m.set('#e8741c', 0.12, 0.3).cyl(x, 0, -0.1, 0.19, 0.19, 0.62, 10);
      m.set('#f0ece4', 0.3).cyl(x, 0.22, -0.1, 0.195, 0.195, 0.14, 10, false);
    }
  }
  // on the elevated roads: the deck it stands on, out past the road's edge, and its brackets
  if (f.place.lift) {
    const y = -0.45;
    m.set('#4a4856').box(0, y, -D / 2, W + 1.8, 0.45, D + 0.5, '');
    m.set('#f0b020', 0.4).box(0, -0.14, 0.27, W + 1.7, 0.08, 0.02, '');
    for (const s of [-1, 0, 1]) m.set('#383644').bar([s * 2.6, y, -D], [s * 2.6, y - 3.2, -0.4], 0.2);
  }
  // the name over the door: one board, its face one picture
  const rect = atlas.sign(f.board, { fg: '#f2e6cc', bg: f.kind === 'bay' ? '#0c5038' : '#2a1a22', frame: '#c9a060', size: 16, pad: 5 }),
    bw = Math.min(W - 1.4, (0.46 * rect.w) / rect.h),
    by = f.kind === 'arch' ? H + 0.17 : H + 0.16,
    bz = f.kind === 'arch' ? 0.02 : 0.3;
  m.set('#241c26').box(0, by, bz - 0.06, bw, 0.46, 0.12, 'b');
  m.set('#ffffff', 0.85, 0, 1).sign(rect, 0, by, bz, bw, 0.46);
  // the lamp beside the door, and the light it throws: these two are only drawn while the lamp is on
  const lx = -W / 2 + 0.55;
  m.set('#2c2a34', 0, 0.5).bar([lx, H - 0.12, 0], [lx, H - 0.08, 0.34], 0.05);
  m.set('#3a3844', 0, 0.5).cyl(lx, H - 0.16, 0.34, 0.16, 0.05, 0.12, 8);
  g.set('#ffb860', 4.2).box(lx, H - 0.25, 0.34, 0.12, 0.09, 0.12, '');
  const L = new Mesher();
  L.set('#ff9a3c', 0.5, 0, 1);
  L.quad([lx - 0.55, H - 0.75, 0.42], [lx + 0.55, H - 0.75, 0.42], [lx + 0.55, H + 0.3, 0.42], [lx - 0.55, H + 0.3, 0.42]);
  L.set('#ff9a3c', 0.28, 0, 1);
  L.quad([lx - 1.6, 0.2, 1.7], [lx + 1.9, 0.2, 1.7], [lx + 1.9, 0.2, -1.1], [lx - 1.6, 0.2, -1.1]);
  const lamp = new THREE.Group();
  lamp.add(g.mesh(mat), L.mesh(glowMaterial({ own: true })));
  return { body: m.mesh(mat), lamp };
}

/** The shutter hangs from its top edge: scale it to raise it */
export function shutter(mat) {
  const m = new Mesher(),
    w = WIDE - 1.2,
    h = OPEN_H - FLOOR;
  for (let i = 0; i < 16; i++) {
    const y = -h + (i * h) / 16;
    m.set(i % 2 ? '#8a8698' : '#777386', 0.035, 0.45).box(0, y, 0, w, h / 16 - 0.012, 0.05, '');
  }
  m.set('#2c2a34', 0, 0.6).box(0, -h, 0.04, 0.5, 0.06, 0.05);
  const s = m.mesh(mat);
  s.position.set(0, OPEN_H, -0.06);
  return s;
}

/** A cat on the step: body, then a tail that moves */
function cat(mat) {
  const c = new THREE.Group(),
    m = new Mesher(),
    t = new Mesher(),
    fur = '#cfc4b8';
  m.set(fur, 0.07).box(0, 0, 0, 0.24, 0.26, 0.34);
  m.set(fur, 0.07).box(0, 0.24, 0.14, 0.24, 0.2, 0.2);
  for (const s of [-1, 1]) {
    m.set('#d88a3c', 0.07).box(s * 0.07, 0.44, 0.14, 0.07, 0.08, 0.05);
    m.set('#ffd23c', 3).box(s * 0.055, 0.34, 0.245, 0.035, 0.03, 0.012, 'f');
    m.set(fur, 0.07).box(s * 0.07, 0, 0.19, 0.07, 0.09, 0.07);
  }
  m.set('#d88a3c', 0.2).box(0.03, 0.261, -0.08, 0.17, 0.012, 0.16);
  t.set('#d88a3c', 0.2).bar([0, 0, 0], [0.04, 0.2, -0.16], 0.06).bar([0.04, 0.2, -0.16], [0.06, 0.4, -0.1], 0.055);
  const tail = t.mesh(mat);
  tail.position.set(0, 0.08, -0.17);
  c.add(m.mesh(mat), tail);
  c.scale.setScalar(1.2);
  return { group: c, tail };
}

/** A loose tarpaulin hung from the roof, for the wind */
function flap(mat) {
  const grid = [];
  for (let r = 0; r <= 7; r++) {
    const k = r / 7,
      y = -1.7 * (1 - k);
    grid.push(Array.from({ length: 6 }, (_, c) => [(c / 5 - 0.5) * (1.25 - 0.25 * (1 - k)), y, Math.sin(c * 2.2 + r) * 0.07 * (1 - k)]));
  }
  const m = new Mesher();
  m.set('#7d8aa6', 0.09, 0.2).surface(grid);
  const s = m.mesh(mat);
  s.position.set(WIDE / 2 - 0.55, HIGH - 0.02, 0.45);
  return s;
}

/** The sheet over car h (a rival build, pointing along -z): its shape is taken from the body under it */
function sheet(h, mat) {
  const half = h.width / 2 + 0.1,
    long = h.length / 2 + 0.12,
    NX = 12,
    NZ = 28,
    top = Array.from({ length: NZ + 1 }, () => new Array(NX + 1).fill(0)),
    v = new THREE.Vector3();
  h.group.updateMatrixWorld(true);
  const inv = h.group.matrixWorld.clone().invert();
  h.parts.body.traverse(o => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position,
      M = inv.clone().multiply(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M);
      const c = Math.round(((v.x + half) / (2 * half)) * NX),
        r = Math.round(((long - v.z) / (2 * long)) * NZ);
      if (c >= 0 && c <= NX && r >= 0 && r <= NZ && v.y < 1.6) top[r][c] = Math.max(top[r][c], v.y);
    }
  });
  const grid = top.map((row, r) =>
    row.map((_, c) => {
      let most = 0,
        sum = 0,
        n = 0;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const y = top[r + i]?.[c + j];
          if (y == null) continue;
          most = Math.max(most, y);
          sum += y;
          n++;
        }
      const edge = r === 0 || r === NZ || c === 0 || c === NX,
        fold = Math.sin(r * 2.3 + c * 0.7) * 0.014 + Math.sin(c * 2.9 - r * 0.9) * 0.012,
        y = edge ? 0.36 + 0.07 * Math.sin((r + c) * 1.9) : Math.max(0.5, most * 0.7 + (sum / n) * 0.3 + 0.08 + fold),
        out = edge ? 1.05 : 1;
      return [((c / NX) * 2 - 1) * half * out, y, long * (1 - (r / NZ) * 2) * (edge ? 1.02 : 1)];
    }),
  );
  const m = new Mesher();
  m.set('#8c877c', 0.02, 0.12).surface(grid);
  return m.mesh(mat);
}

/** E: what the campaign has from main.js; camp: the Campaign */
export function createFindsWorld(E, camp) {
  const places = {},
    state = () => camp.career.state;
  let atlas = null,
    mat,
    both,
    card = null,
    caption = null,
    show = null, // the reveal under way: {f, t, pad}
    motes = null,
    still = 0,
    tick = 0,
    shown = false;

  const pathOf = f => (ROAD[f.place.road].di < DOWN ? camp.paths[ROAD[f.place.road].di] : ROAD[f.place.road].path);
  function place(f) {
    const di = ROAD[f.place.road].di,
      world = E.worlds()[di];
    if (places[f.id] || !world) return;
    if (!atlas) {
      atlas = new Atlas(512);
      mat = nightMaterial({ map: atlas.tex });
      both = nightMaterial({ side: THREE.DoubleSide });
    }
    const group = new THREE.Group(),
      { body, lamp } = build(f, atlas, mat),
      door = shutter(mat),
      p = { f, di, group, lamp, door, open: 0, key: null };
    group.matrixAutoUpdate = false;
    group.matrix.copy(pathOf(f).faceRoad(f.place.s, -f.place.front, f.place.lift || 0));
    group.matrixWorldNeedsUpdate = true;
    group.add(body, door, lamp);
    if (f.sign === 'cat') {
      p.cat = cat(mat);
      p.cat.group.position.set(WIDE / 2 - 0.75, FLOOR, 0.4);
      group.add(p.cat.group);
    } else if (f.sign === 'sheet') group.add((p.flap = flap(both)));
    world.group.add(group);
    group.updateMatrixWorld(true);
    places[f.id] = p;
  }
  /** The car under its sheet, built when first needed */
  function inside(p) {
    if (p.car) return p.car;
    const h = buildCar(p.f.car, { detail: 'rival' });
    h.setLook({ stage: 0 });
    h.update({ dt: 0, lights: false });
    const c = (p.car = new THREE.Group());
    c.add(h.group, sheet(h, both));
    c.position.set(0, FLOOR, -DEEP / 2);
    c.rotation.y = Math.PI / 2;
    p.group.add(c);
    c.updateMatrixWorld(true);
    return c;
  }
  /** Set each place to what the player knows of it */
  function dress(p) {
    const at = state().finds.at[p.f.id],
      key = at === HEARD ? 1 : at >= FOUND ? 2 : 0;
    if (p.key === key || (show && show.f === p.f)) return;
    p.key = key;
    p.open = key === 2 ? UP : key === 1 && p.f.sign === 'shutter' ? HALF_UP : 0;
    p.door.scale.y = 1 - p.open;
    p.lamp.visible = key === 1;
    if (key === 1) inside(p).visible = true;
    else if (p.car) p.car.visible = false;
    if (p.cat) p.cat.group.visible = key > 0;
    if (p.flap) p.flap.visible = key === 1;
  }

  /** The player is stopped at a place whose rumour he has heard */
  const beside = () => {
    const b = camp.body,
      road = camp.road;
    return FINDS.find(f => state().finds.at[f.id] === HEARD && f.place.road === road && Math.abs(b.s - f.place.s) < 10 && b.lat < -3.4);
  };
  const now = {};
  const free = () => {
    now.mode = camp.mode;
    now.ev = camp.ev;
    return !camp.battle.on && camp.police.state === 'calm' && canStart(E.state(now));
  };

  function dust() {
    if (motes) return motes;
    motes = new THREE.Group();
    for (let k = 0; k < 2; k++) {
      const m = new Mesher();
      let r = 17 + k;
      const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
      m.set('#ffe6b8', 0.75, 0, 10);
      for (let i = 0; i < 90; i++) {
        const x = (rand() - 0.5) * 5,
          y = 0.25 + rand() * rand() * 2.6,
          z = -0.6 + rand() * 2.6,
          d = 0.008 + rand() * 0.012;
        m.quad([x - d, y, z], [x, y - d, z], [x + d, y, z], [x, y + d, z], [0, 1, 1, 1]);
      }
      const mesh = m.mesh(glowMaterial({ own: true }));
      mesh.material.uniforms.uGlow = { value: [0, 0, 0, 0] };
      mesh.renderOrder = 12;
      motes.add(mesh);
    }
    // the two beams from our own car, in the place's frame: it stands 2.7 to the left and 4 out
    const b = new Mesher(),
      car = [-2.7, 4],
      to = [-0.2, -1.6];
    for (const s of [-0.5, 0.5]) {
      const x = car[0] + s * 0.9 + 0.9,
        z = car[1] - 1.9 + s * 0.5;
      b.set('#ffdca0', 0.16, 0, 10);
      b.quad([to[0] + s - 1.1, 0.25, to[1]], [to[0] + s + 1.1, 0.25, to[1]], [x + 0.1, 0.66, z], [x - 0.1, 0.66, z]);
      b.quad([to[0] + s, 0.2, to[1]], [to[0] + s, 1.9, to[1]], [x, 0.72, z], [x, 0.6, z]);
    }
    const beams = b.mesh(glowMaterial({ own: true }));
    beams.material.uniforms.uGlow = { value: [0, 0, 0, 0] };
    beams.renderOrder = 11;
    motes.add(beams);
    return motes;
  }

  /** Stop, look, and the car is ours: kept at once, then the scene */
  function open(id) {
    const f = FIND[id],
      p = places[id];
    if (!f || !p || show || !free() || !discover(state(), id)) return false;
    camp.save();
    camp.body.place(camp.body.s, camp.body.lat, 0);
    camp.mode = 'show';
    camp.near = null;
    card.close();
    for (const k in E.held) E.held[k] = false;
    const s = (show = { f, p, t: -1, pad: true });
    E.fade(() => {
      if (show !== s) return;
      s.t = 0;
      camp.police.clear(); // a patrol does not drive through the picture
      callOff(camp);
      camp.clearTraffic(90);
      hush.cut++; // behind the fade: walkers still in the picture are moved
      // our own lamps on the door: the car turns in from the kerb lane, a little to the left of it
      camp.body.place(f.place.s - 2.7, -f.place.front + 4.6, 0, -Math.PI / 2 + 0.42);
      camp.sync(0);
      p.group.add(quietly(dust));
      motes.children[2].position.y = -(f.place.lift || 0) / 2; // our lamps are on the road, under a raised deck
      motes.updateMatrixWorld(true);
      caption.show(f);
      E.sfx('unlock');
    });
    return true;
  }
  /** Back to the road, by the game's own fade */
  function finish() {
    const s = show;
    if (!s || s.out || s.t < 0) return;
    s.out = true;
    E.fade(() => {
      if (show !== s) return;
      end();
      camp.body.place(s.f.place.s, -5.4, 0);
      camp.mode = 'roam';
      camp.passed = {};
      camp.sync(0);
      camp.marks();
      E.rig.snap = true;
      E.pop(`${s.f.name} towed to Night Owl Tuning`, 'cash');
    });
  }
  /** Roppongi's walkers keep away from the car that waits there */
  function keepAway() {
    const f = FIND.momo;
    hush.at = state().finds.at[f.id] === HEARD || show?.f === f ? f.place.s : null;
  }
  function end() {
    if (!show) return;
    const p = show.p;
    show = null;
    p.key = null;
    motes?.removeFromParent();
    caption.hide();
    quietly(() => dress(p));
  }
  if (typeof addEventListener === 'function')
    addEventListener(
      'keydown',
      e => {
        if (!show) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (!e.repeat && ['Enter', 'Escape', ' ', 'Backspace'].includes(e.key)) finish();
      },
      true,
    );

  function scene(dt) {
    const s = show,
      p = s.p;
    if (s.t < 0) return;
    const was = s.t;
    s.t += dt;
    const t = s.t,
      k = ease(clamp((t - 0.9) / 2.2, 0, 1)),
      from = p.f.sign === 'shutter' ? HALF_UP : 0;
    p.lamp.visible = t > 0.55 || (t > 0.2 && t < 0.3) || (t > 0.4 && t < 0.45);
    p.open = lerp(from, UP, k);
    p.door.scale.y = 1 - p.open;
    if (was < 0.9 && t >= 0.9) E.sfx('scrape');
    if (was < 2.6 && t >= 2.6) caption.tell();
    motes.children.forEach((m, i) => {
      if (i === 2) {
        m.material.uniforms.uGlow.value[0] = clamp((t - 0.3) * 1.5, 0, 1);
        return void m.updateMatrixWorld();
      }
      m.position.set(Math.sin(t * 0.5 + i * 3) * 0.12, -((t * (0.05 + i * 0.04)) % 0.5), t * 0.03 * (i ? -1 : 1));
      m.material.uniforms.uGlow.value[0] = clamp((t - 1) * 0.7, 0, 1) * (0.75 + 0.25 * Math.sin(t * 3 + i * 2));
      m.updateMatrixWorld();
    });
    // any button on the gamepad, once it has been let go
    let pressed = false;
    try {
      pressed = [...(navigator.getGamepads?.() || [])].some(q => q?.buttons.some(b => b.pressed));
    } catch {}
    if (!pressed) s.pad = false;
    if ((pressed && !s.pad) || t > 9) finish();
  }

  const api = {
    /** The district on screen has changed, or the campaign has begun */
    arrive() {
      shown = true;
      quietly(() => FINDS.forEach(place));
      if (places.momo && !doors.length) doors.push(FIND.momo.place.s);
      keepAway();
      hush.cut++;
      for (const p of Object.values(places)) {
        p.group.visible = true;
        quietly(() => dress(p));
      }
    },
    /** Back to casual mode: nothing of ours is left to see */
    leave() {
      shown = false;
      doors.length = 0;
      hush.at = null;
      end();
      card?.close();
      for (const p of Object.values(places)) p.group.visible = false;
    },
    step(dt) {
      if (!shown) return;
      keepAway();
      if (!card) {
        card = createCard(E.stage);
        caption = createCaption(E.stage, finish);
      }
      if (show) return scene(dt);
      const ok = free();
      card.step(dt, ok);
      for (const p of Object.values(places)) {
        quietly(() => dress(p));
        if (p.key !== 1 && !p.cat) continue;
        const t = E.S.t;
        if (p.cat) p.cat.tail.rotation.z = Math.sin(t * 1.7) * 0.45;
        if (p.flap) {
          p.flap.rotation.x = -0.16 - 0.14 * Math.sin(t * 2.1) - 0.07 * Math.sin(t * 5.3);
          p.flap.rotation.z = 0.05 * Math.sin(t * 1.3);
        }
        p.cat?.tail.updateMatrixWorld();
        p.flap?.updateMatrixWorld();
      }
      if ((tick -= dt) <= 0) {
        tick = 1;
        if (ok && !card.open) {
          const call = camp.career.mythCall(); // one of the cars nobody sells is there to be won (js/myths.js)
          if (call) {
            camp.save();
            E.pop(`${CAR_STATS[call].name}: its keeper is waiting. See Legends`, 'near');
            E.sfx('skill');
          }
          const f = camp.career.rumour();
          if (f) {
            camp.save();
            card.show(f);
            E.sfx('skill');
          }
        }
      }
      // stopped outside: no need to press anything
      still = ok && camp.body.speed < 2 && beside() ? still + dt : 0;
      if (still > 0.45) {
        still = 0;
        open(beside().id);
      }
    },
    /** Free roam's "what is close by" */
    look() {
      const f = camp.body.speed < 9 && beside();
      if (f) camp.near = { id: f.id, kind: 'find', name: 'Look inside', s: f.place.s };
    },
    open,
    finish,
    visit() {
      state().finds.visits++;
    },
    /** After the camera and the lamps of a frame are set: the scene takes them over */
    frame(cam) {
      if (card?.open) card.step(0, free()); // a menu or a photo may be up, with the campaign standing still
      if (!show || show.t < 0) return;
      const { p, t } = show,
        k = ease(clamp(t / 6, 0, 1)),
        tall = cam.aspect < 1;
      const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(p.group.matrix);
      const up = 2 * (p.f.place.lift || 0); // over the parapet
      cam.position.copy(at(lerp(3.4, 1.9, k), lerp(2.25, 1.75, k) + up, lerp(10.2, 8.2, k)));
      cam.up.set(0, 1, 0);
      cam.lookAt(at(lerp(-0.6, -0.2, k), tall ? 0.7 : 1.15, -1.2));
      cam.fov = clamp((2 * Math.atan((tall ? 3 : 4.4) / (cam.aspect * 10)) * 180) / Math.PI, 36, 76);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const lit = clamp((t - 1.1) / 1.4, 0, 1);
      const lamp = (i, x, y, z, range, r, g, b) => {
        const v = at(x, y, z);
        U.uLamp.value[i].set(v.x, v.y, v.z, range);
        U.uLampCol.value[i].set(r, g, b, 0);
      };
      lamp(0, -2.4, 2.5, 0.7, 7, 1.5, 0.75, 0.25); // sodium, by the door
      lamp(1, 0.6, 2.3, -1.3, 5.5, 1.3 * lit, 1.15 * lit, 0.9 * lit); // a bulb inside, coming on as the shutter clears
      lamp(2, 3.6, 3, 3, 9, 0.18, 0.3, 0.6); // the night, from the other side
    },
    get busy() {
      return !!show;
    },
    places,
  };
  return api;
}
