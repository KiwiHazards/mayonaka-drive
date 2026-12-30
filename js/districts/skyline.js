// What the way between the Shonan coast and Mt Kurokami looks like (js/skyline.js): at either end the mouth of a side road with its
// rounded corners, a hundred metres of road in a cutting, and the tunnel in which the world changes. The half on the coast stands in
// the coast's world and is built with the part that holds PLACE.mountain, the other in the mountain's. On the coast it crosses the
// railway: posts, bars, lamps and a bell. Everything here is told in metres out from the main road and to the right of whoever
// drives out, for either half (`place`, `reach` and `frame` of js/turnoff.js).
import { THREE, Chunks, Mesher, lin } from '../kit.js';
import { TUN, buildRoad, buildTunnels, roadMaterial } from '../road.js';
import { Sheet } from './passland.js';
import { BARS, crossing } from '../skyline.js';

const { abs, min, max, hypot, floor, sin, PI } = Math,
  SODIUM = '#ffb060',
  START = 9; // metres out where the ribbon of the side road begins; before it the asphalt is cut to the main road's edge
const inside = new Map();
/** The road surface of a half's tunnel, kept from visit to visit: it shows the mirror of the road like the others (js/main.js) */
export const wayMaterials = W => (inside.has(W) ? [inside.get(W)] : []);

/** The asphalt from the main road's edge to the tunnel. o.meter(d): which metre of the main road's surface it is painted like */
function* asphalt(ctx, o) {
  const { W, path, half } = o,
    v = new THREE.Vector3(),
    X = W.wide + W.round,
    put = (rows, wide) => {
      const P = [],
        T = [],
        N = [],
        Q = [],
        I = [];
      for (const [i, row] of rows.entries()) {
        for (const [x, y, z, lat, s, l, r] of row) (P.push(x, y, z), T.push(lat, s), N.push(0, 1, 0), Q.push(l, r));
        const n = row.length;
        if (i)
          for (let c = 0; c + 1 < n; c++) {
            const p = (i - 1) * n + c;
            I.push(p, p + 1, p + n, p + 1, p + n + 1, p + n);
          }
      }
      const g = new THREE.BufferGeometry(),
        F = (a, k) => new THREE.Float32BufferAttribute(a, k);
      g.setAttribute('position', F(P, 3));
      g.setAttribute('uv', F(T, 2));
      g.setAttribute('normal', F(N, 3));
      g.setAttribute('wide', F(Q, 2));
      g.setIndex(I);
      ctx.group.add(new THREE.Mesh(g, ctx.rm));
    };
  // the mouth: no lines on it, as wide as it likes
  const near = [],
    far = [],
    N = 26;
  for (let i = 0; i <= N; i++) {
    const t = (2 * i) / N - 1,
      s = W.at - W.side * t * X;
    path.pos(s, W.side * (half(s, W.side) + 0.88), 0, v);
    near.push([v.x, v.y, v.z, 2.1, o.meter(START - 2), 30, 30]);
    W.place(START, t * W.reach(START, t < 0 ? -1 : 1), 0, v);
    far.push([v.x, v.y, v.z, 2.1, o.meter(START), 30, 30]);
  }
  put([near, far]);
  yield;
  const rows = [],
    n = Math.ceil((W.out - START) / 2.5);
  for (let i = 0; i <= n; i++) {
    const d = START + ((W.out - START) * i) / n,
      l = W.reach(d, -1),
      r = W.reach(d, 1);
    rows.push(
      [-l - 0.1, -l / 2, 0, r / 2, r + 0.1].map(x => {
        W.place(d, x, 0, v);
        return [v.x, v.y, v.z, x, o.meter(d), l, r];
      }),
    );
  }
  put(rows);
  yield;
}
/** Kerb, gravel and bank along one side, from the main road's kerb round the corner to the tunnel. k: -1 left, 1 right.
 *  o.kerb(d): its height there, null for none. o.bank(d): does the ground beside it hang on to it there? */
function* bank(ctx, o, k) {
  const { W, path, half } = o,
    line = [], // [x, y, z, outwards x, z, metres out]
    v = new THREE.Vector3(),
    on = (x, y, z, d) => line.push([x, y, z, 0, 0, d]),
    from = W.at - W.side * k * (o.mouth.call ? o.mouth(k) : o.mouth),
    arc = W.corner(k, 9).slice(2),
    b = W.local(...arc[0]);
  // the last metres along the main road, where its own kerb has stopped
  for (const t of [0, 0.5]) {
    const s = from + (W.at - W.side * b[1] - from) * t;
    path.pos(s, W.side * (half(s, W.side) + 0.02), 0, v);
    on(v.x, v.y, v.z, 0);
  }
  for (const [x, z] of arc) {
    const [d, l] = W.local(x, z);
    on(x, W.place(d, l, 0, v).y, z, d);
  }
  for (let d = W.local(...arc.at(-1))[0] + 1.5; d < W.out + 1.4; d += d < 20 ? 1.5 : 3) {
    const q = min(d, W.out);
    W.place(q, k * (W.reach(q, k) + 0.02), 0, v);
    on(v.x, v.y, v.z, q);
  }
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      c = line[min(line.length - 1, i + 1)],
      l = hypot(c[0] - a[0], c[2] - a[2]);
    p[3] = (-(c[2] - a[2]) / l) * k;
    p[4] = ((c[0] - a[0]) / l) * k;
  });
  const S = new Sheet();
  let was = null;
  for (const [i, [x, y, z, ox, oz, d]] of line.entries()) {
    const row = [],
      up = o.kerb(d);
    if (up === null) {
      was = null;
      continue;
    }
    const put = (e, h, kind, nout, nup) => {
      const px = x + ox * e,
        pz = z + oz * e,
        l = hypot(nout, nup),
        py = h === null ? o.ground(px, pz) : y + h;
      row.push(S.vert([px, py, pz], [(ox * nout) / l, nup / l, (oz * nout) / l], [i * 1.5, 0], o.more(kind, py, px, pz, y)));
    };
    put(0, -0.3, 2, -1, 0.08);
    put(0.05, up, 2, -1, 0.08);
    put(0.05, up, 2, 0, 1);
    put(0.36, up - 0.01, 2, 0, 1);
    if (o.bank(d)) {
      put(0.38, up - 0.04, o.gravel, 0.2, 1);
      for (const e of [1.6, 3, 5, 7.5, 10.5]) {
        const g = o.ground(x + ox * (e - 0.7), z + oz * (e - 0.7)),
          h = o.ground(x + ox * (e + 0.7), z + oz * (e + 0.7));
        put(e, null, e < 2 ? o.gravel : 0, max(-2, min(2, (g - h) / 1.4)), 1);
      }
    }
    if (was)
      for (const c of [0, 2, 4, 5, 6, 7, 8]) {
        if (c + 1 >= min(row.length, was.length)) break;
        const A = was[c],
          B = was[c + 1],
          C = row[c + 1],
          D = row[c];
        k > 0 ? S.i.push(A, B, C, A, C, D) : S.i.push(A, C, B, A, D, C);
      }
    was = row;
    if (i % 8 === 7) yield;
  }
  ctx.group.add(S.mesh(o.mat));
  yield;
}
/** Everything of one half. ctx: as js/districts/far.js hands it round. o: {W, path, half (the main road's), mouth: metres along it to
 *  either side where its own kerb stops, or for each side (k), mat, more, gravel, ground(x, z), kerb(d), bank(d), meter(d), upright: [arrow left, arrow
 *  right], tall: where they stand [metres out, off the edge], board, boardAt, turn: both ways at the end, turnAt: metres off the far
 *  edge, crown: colours of what lies on the tunnel's mouth, poles: red snow poles, lamps: [[metres out, side]...]} */
export function* sideRoad(ctx, o) {
  const { W, path, half } = o,
    Y = W.path;
  yield* asphalt(ctx, o);
  for (const k of [-1, 1]) yield* bank(ctx, o, k);
  // the tunnel, with metres of its own
  if (!inside.has(W)) {
    const mat = roadMaterial({ kind: 'express' }, Y, []);
    mat.userData.kept = true;
    inside.set(W, mat);
  }
  ctx.group.add(buildRoad({ kind: 'express' }, Y, inside.get(W), [W.flip ? [0, TUN] : [Y.len - TUN, Y.len]]));
  yield;
  const own = { ...ctx, path: Y, chunks: new Chunks(220), glows: new Chunks(220), lights: [], crown: o.crown };
  buildTunnels(own, [W.flip ? 0 : 1]);
  yield;
  const m = own.chunks.at(W.s(40)),
    glow = own.glows.at(W.s(40));
  if (o.poles)
    for (let d = 26; d < W.out - 6; d += 12)
      for (const k of [-1, 1]) {
        m.at(W.frame(d, k * (W.reach(d, k) + 0.7)));
        m.set('#d8d4c8', 0.02).cyl(0, 0, 0, 0.05, 0.05, 1.1, 6, false).set('#c8371f', 0.05).cyl(0, 1.1, 0, 0.05, 0.05, 1, 6);
        m.set(k > 0 ? '#ffb040' : '#f4f0e0', 1.5)
          .box(0, 0.85, 0.05, 0.1, 0.12, 0.05, '')
          .box(0, 0.85, -0.05, 0.1, 0.12, 0.05, '');
      }
  for (const [d, k] of o.lamps) {
    const f = W.frame(d, k * (W.reach(d, k) + 0.95), 0, (-k * PI) / 2), // its +z leans over the road
      h = 6.8;
    m.at(f)
      .set('#4a4a58', 0, 0.3)
      .cyl(0, -0.6, 0, 0.12, 0.08, h, 7, false)
      .bar([0, h - 0.7, 0], [0, h, 1.8], 0.08)
      .set('#2c2b3a')
      .box(0, h - 0.02, 1.9, 0.34, 0.14, 0.8, '')
      .set('#ffe0b0', 6.5)
      .quad([-0.14, h - 0.03, 1.55], [0.14, h - 0.03, 1.55], [0.14, h - 0.03, 2.25], [-0.14, h - 0.03, 2.25]);
    glow
      .at(f)
      .set(lin(SODIUM), 0.4, 0, 1)
      .quad([-1.5, h - 1.5, 2], [1.5, h - 1.5, 2], [1.5, h + 1.4, 2], [-1.5, h + 1.4, 2]);
    glow
      .at(f)
      .set(lin(SODIUM), 0.075, 1)
      .cyl(0, 0.05, 1.9, 3.3, 0.16, h - 0.15, 12, false);
    const p = new THREE.Vector3(0, h - 0.15, 1.9).applyMatrix4(f);
    own.lights.push({ x: p.x, y: p.y, z: p.z, r: 26, c: lin(SODIUM).map(q => q * 5.4), down: 0.9 });
  }
  const plate = (rect, w, h0) => {
    // a board on two posts, on its front face
    const h = (w * rect.h) / rect.w;
    m.set('#6a7076', 0, 0.2);
    for (const x of [-w * 0.32, w * 0.32]) m.cyl(x, -0.8, -0.1, 0.07, 0.07, h0 + h + 0.8, 7);
    m.set('#3c4248').quad([w / 2, h0, -0.04], [-w / 2, h0, -0.04], [-w / 2, h0 + h, -0.04], [w / 2, h0 + h, -0.04]);
    m.set('#ffffff', 0.95, 0, 1).sign(rect, 0, h0, 0.02, w);
    m.set('#3a3e46')
      .bar([0, h0 + h, 0], [0, h0 + h + 0.25, 0.7], 0.05)
      .set('#fff0d0', 4)
      .box(0, h0 + h + 0.2, 0.7, 0.7, 0.08, 0.16, '');
  };
  // the board at the corner: where the side road goes
  const [bd, bk] = o.boardAt;
  m.at(W.frame(bd, bk * (W.reach(bd, bk) + 3.4)));
  plate(o.board, 3.4, 1.7);
  // across the main road, for whoever comes out of the side road: left and right
  const c = W.at,
    f = new THREE.Matrix4();
  path.pos(c, -W.side * (half(c, -W.side) + o.turnAt), 0, _v);
  m.at(f.copy(W.frame(0, 0, 0, PI)).setPosition(_v.x, _v.y, _v.z));
  plate(o.turn, 4.6, 1.5);
  // and a tall lit one at either corner, with an arrow on both faces for whoever comes along the main road
  const { a } = path.at(W.at),
    [td, tl] = o.tall;
  for (const k of [-1, 1]) {
    const v = W.place(td, k * (W.reach(td, k) + tl)),
      y = min(v.y, o.ground(v.x, v.z) + 0.1);
    for (const face of [0, 1]) {
      // face 0 is read driving on, 1 driving back
      m.at(new THREE.Matrix4().makeRotationY(-a + face * PI).setPosition(v.x, y, v.z));
      if (!face) m.set('#2b2730', 0, 0.2).box(0, -1.2, 0, 1.75, 6.9, 0.3, '');
      m.set('#ffffff', 0.72, 0, 1).sign(o.upright[W.side > 0 ? 1 - face : face], 0, 0.75, 0.17, 1.55, 4.87);
    }
    own.lights.push({ x: v.x, y: v.y + 3, z: v.z, r: 15, c: lin(o.tint).map(q => q * 1.6), down: 0 });
  }
  // its lamps are found where it leaves the main road (pickLights in js/main.js)
  for (const l of own.lights) ctx.lights.push({ ...l, s: W.at });
  for (const [set, mat, order] of [
    [own.chunks, ctx.mat, 0],
    [own.glows, ctx.glow, 10],
  ])
    for (const q of set.map.values())
      if (!q.empty) {
        const e = q.mesh(mat);
        e.renderOrder = order;
        ctx.group.add(e);
        yield;
      }
}
const _v = new THREE.Vector3();
/** Blocks across the mouth, for an event: drawn into the mesh of the blocks at the main road's ends */
export function blocks(m, W, d) {
  const n = floor((W.reach(d, 1) - 0.7) / 1.95);
  for (let i = -n; i <= n; i++) {
    m.at(W.frame(d, i * 1.95));
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.8, 0.85, 0.6, '');
    m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
  }
}

// ---------------------------------------------------------------- the level crossing on the coast
const BEAT = 0.9; // seconds for both lamps of a post in turn
/** The two pictures of a post: the cross and a word under it */
export function* paintCrossing(tile, mid) {
  const cross = tile(80, 80, c => {
    c.translate(40, 40);
    for (const a of [-0.62, 0.62]) {
      c.save();
      c.rotate(a);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 ? '#17161a' : '#f2c230';
        c.fillRect(-38 + i * 12.7, -7, 12.8, 14);
      }
      c.restore();
    }
  });
  yield;
  const word = tile(80, 28, c => {
    c.fillStyle = '#c22a1e';
    c.fillRect(0, 0, 80, 28);
    c.fillStyle = '#f4eedd';
    c.fillRect(2, 2, 76, 24);
    mid(c, '踏切注意', 40, 6, 16, '#a01c14');
  });
  return { cross, word };
}
/** Posts, bars, lamps. Its meshes hang in one group; update(dt, t, info, sound) moves them */
export function barriers(W, ctx, A) {
  const m = new Mesher(),
    g = new Mesher(),
    group = new THREE.Group(),
    bars = [],
    at = [];
  for (const [n, d] of BARS.entries()) {
    // whoever drives out finds the post on his left before the first bar, whoever comes down on his left before the second
    const out = n === 0,
      long = max(W.reach(d, 1), W.reach(d, -1)) - 0.1;
    for (const k of [-1, 1]) {
      // the box that turns a bar, at either edge
      m.at(W.frame(d, k * (W.reach(d, k) + 0.75)));
      m.set('#8a8c90', 0, 0.2).box(0, -0.2, 0, 0.42, 1.35, 0.5, 'd').set('#e0b01c', 0.05).box(0, 0.75, 0.26, 0.3, 0.2, 0.02, '');
      const arm = new Mesher();
      for (let i = 0; i < 11; i++)
        arm.set(i % 2 ? '#17161a' : '#e0b01c', 0.14, 0.1).box(((i + 0.5) * long) / 11, -0.075, 0, long / 11, 0.15, 0.1, '');
      arm
        .set('#ff2a18', 3, 0, 12)
        .box(long - 0.2, 0.065, 0, 0.09, 0.09, 0.09, '')
        .box(long / 2, 0.065, 0, 0.08, 0.08, 0.08, '');
      arm.set('#3a3c42').box(-0.4, -0.1, 0, 0.75, 0.2, 0.2, '');
      const o = arm.mesh(ctx.mat);
      o.matrixAutoUpdate = false;
      o.userData.root = W.frame(d, k * (W.reach(d, k) + 0.75), 1, k > 0 ? PI : 0);
      group.add(o);
      bars.push(o);
    }
    const k = out ? -1 : 1,
      f = W.frame(d + (out ? -0.6 : 0.6), k * (W.reach(d, k) + 1.7), 0, out ? 0 : PI);
    m.at(f);
    g.at(f);
    for (let i = 0; i < 8; i++) m.set(i % 2 ? '#17161a' : '#d8a818', 0.02, 0.1).cyl(0, i * 0.45, 0, 0.075, 0.075, 0.45, 8, false);
    m.set('#17161a').quad([0.5, 2.95, -0.06], [-0.5, 2.95, -0.06], [-0.5, 3.95, -0.06], [0.5, 3.95, -0.06]);
    m.set('#ffffff', 0.5, 0, 1).sign(A.cross, 0, 2.95, 0.09, 1.05);
    m.set('#ffffff', 0.55, 0, 1).sign(A.word, 0, 1.45, 0.1, 0.9);
    m.set('#17161a').box(0, 2.28, 0, 1.25, 0.1, 0.1, '');
    [-0.42, 0.42].forEach((x, i) => {
      m.set('#17161a', 0, 0.1).quad([x - 0.27, 2.06, 0.06], [x + 0.27, 2.06, 0.06], [x + 0.27, 2.6, 0.06], [x - 0.27, 2.6, 0.06]);
      m.set('#2a0a08').quad([x - 0.15, 2.18, 0.08], [x + 0.15, 2.18, 0.08], [x + 0.15, 2.48, 0.08], [x - 0.15, 2.48, 0.08]);
      m.set('#ff2a18', 5.5, 0, 12 + i).quad([x - 0.13, 2.2, 0.1], [x + 0.13, 2.2, 0.1], [x + 0.13, 2.46, 0.1], [x - 0.13, 2.46, 0.1]);
      g.set(lin('#ff2a18'), 0.3, 0, 12 + i).quad(
        [x - 0.95, 1.4, 0.16],
        [x + 0.95, 1.4, 0.16],
        [x + 0.95, 3.3, 0.16],
        [x - 0.95, 3.3, 0.16],
      );
    });
    at.push(new THREE.Vector3(0, 2.4, 0.6).applyMatrix4(f));
  }
  const posts = m.mesh(ctx.mat),
    halo = g.mesh(ctx.glow),
    lamps = at.map(p => ({ s: W.at, x: p.x, y: p.y, z: p.z, r: 13, c: [0, 0, 0], down: 0 })),
    R = new THREE.Matrix4(),
    HOT = lin('#ff3018');
  halo.renderOrder = 10;
  group.add(posts, halo);
  group.userData.always = true;
  ctx.lights.push(...lamps);
  let beat = 0;
  return {
    group,
    update(dt, info, sound) {
      const c = info.cam.position,
        q = hypot(c.x - at[0].x, c.z - at[0].z);
      group.visible = q < 620;
      const lit = crossing.lit > 0,
        w = (crossing.lit % BEAT) / BEAT,
        wave = k => (lit ? min(1, max(0, 0.5 + 2.6 * sin((w + k) * 2 * PI))) : 0),
        [a, b] = [wave(0), wave(0.5)];
      for (const mat of [ctx.mat, ctx.glow]) ((mat.uniforms.uGlow.value[2] = a), (mat.uniforms.uGlow.value[3] = b));
      halo.visible = lit;
      for (const l of lamps) for (let i = 0; i < 3; i++) l.c[i] = lit ? HOT[i] * 1.4 : 0;
      if (!group.visible) return;
      const down = crossing.down ** 2 * (3 - 2 * crossing.down);
      for (const o of bars) {
        o.matrix.multiplyMatrices(o.userData.root, R.makeRotationZ((1 - down) * 1.42));
        o.matrixWorldNeedsUpdate = true;
      }
      if (!lit) return void (beat = 0);
      const n = floor((crossing.lit / BEAT) * 2);
      if (n === beat || !sound?.wild || dt <= 0) return;
      beat = n;
      const v = 1 / (1 + (q / 34) ** 2),
        e = info.cam.matrixWorld.elements,
        pan = q < 1 ? 0 : max(-0.8, min(0.8, (((at[0].x - c.x) * e[0] + (at[0].z - c.z) * e[2]) / q) * 0.8));
      if (v > 0.004) sound.wild('bell', v, pan);
    },
  };
}
