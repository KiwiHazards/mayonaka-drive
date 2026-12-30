// The way up Mt Kurokami where it leaves the lake road of the Tama valley (js/turnoff.js, js/kurokami.js): the mouth with its two
// rounded corners, a hundred metres of road in a cutting, and the tunnel in which the world changes. It stands in the valley's
// world and is built with the part of it that holds PLACE.mountain.
import { THREE, Chunks, lin } from '../kit.js';
import { TUN, buildRoad, buildTunnels, roadMaterial } from '../road.js';
import { path, half, PLACE } from '../tama.js';
import { WAYIN } from '../kurokami.js';
import { LEAD } from '../turnoff.js';
import { ribbon } from './far.js';
import { land, landMaterial, MOUTH } from './tama-land.js';
import { Sheet } from './passland.js';

const { min, max, hypot } = Math,
  W = WAYIN,
  Y = W.path,
  L = Y.len,
  OPEN = [LEAD + 9, L - TUN], // where its own ribbon of road begins and ends
  SODIUM = '#ffb060';
let inside = null;
/** Blocks across the mouth, for an event */
export function onMouth(m) {
  for (let i = -4; i <= 4; i++) {
    m.at(Y.frame(LEAD + 10.4, i * 1.95, 0));
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, W.lean(LEAD + 10) * i * 1.95, 0, 1.8, 0.85, 0.6, '');
    m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
  }
}
/** The asphalt between the edge of the lake road and the first metre of the side road's own ribbon */
function apron(mat) {
  const N = 26,
    s0 = PLACE.mountain,
    P = [],
    T = [],
    I = [],
    n = [],
    wide = [],
    v = new THREE.Vector3(),
    w = [-1, 1].map(k => W.half(OPEN[0], k));
  for (let i = 0; i <= N; i++) {
    const x = -17 + (34 * i) / N, // metres to the right on the side road
      s = s0 - W.side * x;
    for (const near of [true, false]) {
      if (near) path.pos(s, W.side * (half(s, W.side) + 0.88), 0, v);
      else Y.pos(OPEN[0], (x / 17) * w[x < 0 ? 0 : 1], 0, v);
      P.push(v.x, v.y, v.z);
      T.push(2.1, OPEN[0] - (near ? 2 : 0));
      n.push(0, 1, 0);
      wide.push(30, 30);
    }
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  const g = new THREE.BufferGeometry(),
    F = (a, k) => new THREE.Float32BufferAttribute(a, k);
  g.setAttribute('position', F(P, 3));
  g.setAttribute('uv', F(T, 2));
  g.setAttribute('normal', F(n, 3));
  g.setAttribute('wide', F(wide, 2));
  g.setIndex(I);
  return new THREE.Mesh(g, mat);
}
/** Kerb, gravel and bank along one side, from the lake road's kerb round the corner to the tunnel. k: -1 left, 1 right */
function* bank(k) {
  const S = new Sheet(),
    line = [], // [x, y, z, outwards x, z]
    v = new THREE.Vector3(),
    o = Y.at(LEAD),
    on = (x, y, z) => line.push([x, y, z, 0, 0]);
  // the last metres along the lake road, where its own kerb has stopped
  const from = k * -W.side < 0 ? MOUTH[0] : MOUTH[1],
    arc = W.corner(k, 9);
  path.pos(from, W.side * (half(from, W.side) + 0.02), 0, v);
  on(v.x, v.y, v.z);
  const [bx, bz] = arc[2],
    b = W.local(bx, bz);
  for (const t of [0.5, 1]) {
    const s = from + (PLACE.mountain - W.side * b[1] - from) * t;
    path.pos(s, W.side * (half(s, W.side) + 0.02), 0, v);
    if (t < 1) on(v.x, v.y, v.z);
  }
  for (const [x, z] of arc.slice(2)) {
    const [d, l] = W.local(x, z);
    on(x, Y.pos(LEAD + d, l).y, z);
  }
  const d1 = W.local(...arc.at(-1))[0];
  for (let s = LEAD + d1 + 3; s < OPEN[1] + 0.1; s += 3) {
    const q = min(s, OPEN[1]);
    Y.pos(q, k * (W.half(q, k) + 0.02), 0, v);
    on(v.x, v.y, v.z);
  }
  // outwards: across the line, away from the road
  line.forEach((p, i) => {
    const a = line[max(0, i - 1)],
      c = line[min(line.length - 1, i + 1)],
      l = hypot(c[0] - a[0], c[2] - a[2]);
    p[3] = (-(c[2] - a[2]) / l) * k;
    p[4] = ((c[0] - a[0]) / l) * k;
  });
  const mat = landMaterial();
  let was = null;
  for (const [i, [x, y, z, ox, oz]] of line.entries()) {
    const row = [],
      put = (e, up, kind, nout, nup) => {
        const X = x + ox * e,
          Z = z + oz * e,
          l = hypot(nout, nup);
        row.push(
          S.vert([X, up === null ? land(X, Z)[0] : y + up, Z], [(ox * nout) / l, nup / l, (oz * nout) / l], [0, 0], [kind, 0.14, 0, y]),
        );
      };
    put(0, -0.3, 2, -1, 0.08);
    put(0.05, 0.14, 2, -1, 0.08);
    put(0.05, 0.14, 2, 0, 1);
    put(0.36, 0.13, 2, 0, 1);
    put(0.38, 0.1, 3, 0.2, 1);
    for (const e of [1.6, 3, 5, 7.5, 10.5]) {
      const g = land(x + ox * (e - 0.7), z + oz * (e - 0.7))[0],
        h = land(x + ox * (e + 0.7), z + oz * (e + 0.7))[0];
      put(e, null, e < 2 ? 3 : 0, max(-2, min(2, (g - h) / 1.4)), 1);
    }
    if (was)
      for (const c of [0, 2, 4, 5, 6, 7, 8]) {
        const A = was[c],
          B = was[c + 1],
          C = row[c + 1],
          D = row[c];
        k > 0 ? S.i.push(A, B, C, A, C, D) : S.i.push(A, C, B, A, D, C);
      }
    was = row;
    if (i % 8 === 7) yield;
  }
  bank.made = S.mesh(mat);
}
/** Everything of it: ctx as js/districts/far.js hands it round, ART the valley's pictures */
export function* mouth(ctx, ART) {
  ctx.group.add(apron(ctx.rm));
  yield* ribbon(
    W,
    OPEN[0],
    OPEN[1],
    2.5,
    s => {
      const l = W.half(s, -1),
        r = W.half(s, 1);
      return [
        [-l - 0.1, 0],
        [-l / 2, 0],
        [0, 0],
        [r / 2, 0],
        [r + 0.1, 0],
      ];
    },
    ctx.rm,
    ctx.group,
    60,
  );
  for (const k of [-1, 1]) {
    yield* bank(k);
    ctx.group.add(bank.made);
    bank.made = null;
    yield;
  }
  // the tunnel, with metres of its own
  if (!inside) {
    inside = roadMaterial({ kind: 'express' }, Y, []);
    inside.userData.kept = true;
  }
  ctx.group.add(buildRoad({ kind: 'express' }, Y, inside, [[L - TUN, L]]));
  yield;
  const own = { ...ctx, path: Y, chunks: new Chunks(220), glows: new Chunks(220), lights: [] };
  buildTunnels(own, [1]);
  yield;
  // red snow poles, two sodium lamps, the board at the corner
  const m = own.chunks.at(LEAD + 40);
  for (let s = LEAD + 26; s < OPEN[1] - 6; s += 12)
    for (const k of [-1, 1]) {
      m.at(Y.frame(s, k * (W.half(s, k) + 0.7), 0));
      m.set('#d8d4c8', 0.02).cyl(0, 0, 0, 0.05, 0.05, 1.1, 6, false).set('#c8371f', 0.05).cyl(0, 1.1, 0, 0.05, 0.05, 1, 6);
      m.set(k > 0 ? '#ffb040' : '#f4f0e0', 1.5).box(-k * 0.05, 0.85, 0, 0.05, 0.12, 0.1, '');
    }
  for (const [s, k] of [
    [LEAD + 23, -1],
    [LEAD + 62, 1],
  ]) {
    const f = Y.faceRoad(s, k * (W.half(s, k) + 0.95), 0),
      h = 6.8;
    m.at(f)
      .set('#4a4a58', 0, 0.3)
      .cyl(0, -0.4, 0, 0.12, 0.08, h, 7, false)
      .bar([0, h - 0.5, 0], [0, h, 1.8], 0.08)
      .set('#2c2b3a')
      .box(0, h - 0.02, 1.9, 0.34, 0.14, 0.8, '')
      .set('#ffe0b0', 6.5)
      .quad([-0.14, h - 0.03, 1.55], [0.14, h - 0.03, 1.55], [0.14, h - 0.03, 2.25], [-0.14, h - 0.03, 2.25]);
    own.glows
      .at(s)
      .at(f)
      .set(lin(SODIUM), 0.4, 0, 1)
      .quad([-1.5, h - 1.5, 2], [1.5, h - 1.5, 2], [1.5, h + 1.4, 2], [-1.5, h + 1.4, 2]);
    own.glows
      .at(s)
      .at(f)
      .set(lin(SODIUM), 0.075, 1)
      .cyl(0, 0.05, 1.9, 3.3, 0.16, h - 0.15, 12, false);
    const p = new THREE.Vector3(0, h - 0.15, 1.9).applyMatrix4(f);
    own.lights.push({ s, x: p.x, y: p.y, z: p.z, r: 26, c: lin(SODIUM).map(v => v * 5.4), down: 0.9 });
  }
  const b = Y.frame(LEAD + 15.5, -(W.half(LEAD + 15.5, -1) + 3.4), 0, 0);
  m.at(b)
    .set('#6a7076')
    .cyl(-1, -0.4, -0.1, 0.07, 0.07, 3.6, 7)
    .cyl(1, -0.4, -0.1, 0.07, 0.07, 3.6, 7)
    .set('#3c4248')
    .quad([1.7, 1.7, -0.04], [-1.7, 1.7, -0.04], [-1.7, 3.4, -0.04], [1.7, 3.4, -0.04])
    .set('#ffffff', 0.9, 0, 1)
    .sign(ART.way.mountain, 0, 1.7, 0.02, 3.4);
  // and a tall lit one at either corner, with an arrow on both faces for whoever comes along the lake
  for (const k of [-1, 1]) {
    const v = Y.pos(LEAD + 13, k * (W.half(LEAD + 13, k) + 5.6)),
      { a } = path.at(PLACE.mountain);
    for (const face of [0, 1]) {
      // face 0 is read driving on (the hill to the right), 1 driving back
      m.at(new THREE.Matrix4().makeRotationY(-a + face * Math.PI).setPosition(v.x, v.y - 0.1, v.z));
      if (!face) m.set('#2b2730', 0, 0.2).box(0, -1.2, 0, 1.75, 6.9, 0.3, '');
      m.set('#ffffff', 0.72, 0, 1).sign(ART.upright[1 - face], 0, 0.75, 0.17, 1.55, 4.87);
    }
    own.lights.push({ s: LEAD + 13, x: v.x, y: v.y + 3, z: v.z, r: 15, c: lin('#ffb890').map(q => q * 1.6), down: 0 });
  }
  // its lamps are found where it leaves the lake road (pickLights in js/main.js)
  for (const l of own.lights) ctx.lights.push({ ...l, s: PLACE.mountain });
  for (const [set, mat, order] of [
    [own.chunks, ctx.mat, 0],
    [own.glows, ctx.glow, 10],
  ])
    for (const c of set.map.values())
      if (!c.empty) {
        const o = c.mesh(mat);
        o.renderOrder = order;
        ctx.group.add(o);
        yield;
      }
}
/** Its material shows the mirror of the road like the others (js/main.js) */
export const wayMaterials = () => (inside ? [inside] : []);
