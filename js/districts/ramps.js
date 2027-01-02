// What a slip road looks like, at either of its ends: the lane beside the expressway, the ramp down (or up), the building it runs into,
// the covered bend, and the signs. The line, the widths and the heights come from js/ramps.js; js/onramps.js decides when it is there.
import { THREE, V3, Atlas, nightMaterial, glowMaterial, lin, clamp, rng } from '../kit.js';
import { Mason } from '../mason.js';
import { roadMaterial, light } from '../road.js';
import { HALF, EDGE, half, edge, project } from '../ramps.js';
import { parts } from '../lod.js';

const { sin, cos, abs, min, max, floor, ceil, PI } = Math,
  FLOOR = { shinjuku: -12.2, bay: -40, wangan: -3, shibuya: 0, asakusa: 0 }, // the ground under the expressways
  RIM = 0.42, // thickness of a barrier
  HIGH = 5.2; // the ceiling of the covered bend

// asphalt with a line along each side; beside the expressway (vW.y > 50) thick dashes on the right, chevrons down the middle in the
// colour of the way out, and hatching where the two part. It mirrors only where it is level with the plane of the mirror.
const paint =
  tint => `n1=vnoise(vU*.35+3.); n2=vnoise(vU*2.3); n3=h21(floor(vU*14.)); alb=vec3(.076,.073,.086)*(.75+.5*n2+.35*(n3-.5)*smoothstep(1.5,9.,dist));
      float walk=0.,paint=0.; vec3 pc=vec3(.62,.6,.58); alb*=1.-.16*min(band(al,.8,.3),1.); float aux=step(50.,vW.y),xg=vW.y-100.;
      paint=band(lat,-vW.x+.6,.09); if(aux<.5) paint=max(paint,band(lat,vW.y-.6,.09)); else {
        paint=max(paint,band(lat,1.35,.2)*step(fract(s/6.),.5)*step(1.35,xg)); paint=max(paint,step(xg,1.35)*max(max(band(lat,1.35,.1),band(lat,xg,.1)),step(xg,lat)*step(lat,1.35)*step(fract((s-lat*.8)/2.4),.32))); }
      float arrow=step(fract((s+al*1.1)/9.),.16)*step(al,.95)*step(1.4,min(xg,9.))*TINTED; if(arrow>.5&&paint<.4){ pc=vec3(${lin(tint)
        .map(v => v.toFixed(3))
        .join()}); paint=arrow; }
      paint*=.55+.45*smoothstep(.25,.55,n2+.25*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85);
      float level=1.-smoothstep(.04,.6,abs(vP.y));
#define uRefOn (uRefOn*level)
`;

/** A strip along a path between s0 and s1. row(s): its cross-section as [lat, height] from left to right, seen from above */
export function strip(m, path, s0, s1, row, every = 3, flip = false) {
  const n = max(1, ceil((s1 - s0) / every)),
    grid = [],
    w = V3();
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    grid.push(row(s).map(([x, y]) => (path.pos(s, x, y, w), [w.x, w.y, w.z])));
  }
  return m.at(new THREE.Matrix4()).surface(grid, false, flip);
}
/** Road surface. cols(s): [lat on the path, lat as painted] from left to right; wide(s): [left, right] as the shader wants them */
export function asphalt(path, s0, s1, mat, cols, wide) {
  const A = { position: [], uv: [], normal: [], wide: [] },
    I = [],
    n = max(1, ceil((s1 - s0) / 2)),
    w = V3();
  let C = 0;
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n,
      k = path.slope(s),
      a = path.at(s).a,
      up = V3(-sin(a) * k, 1, cos(a) * k).normalize(),
      row = cols(s),
      [l, r] = wide(s);
    C = row.length;
    for (const [x, u] of row) {
      path.pos(s, x, 0, w);
      A.position.push(w.x, w.y, w.z);
      A.uv.push(u, s);
      A.normal.push(up.x, up.y, up.z);
      A.wide.push(l, r);
    }
    if (i)
      for (let c = 0; c + 1 < C; c++) {
        const p = (i - 1) * C + c,
          q = p + C;
        I.push(p, p + 1, q, p + 1, q + 1, q);
      }
  }
  const G = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(A)) G.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'uv' || k === 'wide' ? 2 : 3));
  G.setIndex(I);
  return new THREE.Mesh(G, mat);
}

// ---------------------------------------------------------------- signs
const GREEN = '#0c5038',
  PALE = '#d8e4e0',
  GOLD = '#ffe070';
/** One picture per board: name in both scripts, a small word over it, a distance and an arrow */
function board(atlas, { jp, name, top, note, arrow = 0, w = 190 }) {
  const h = 80;
  return atlas.draw(w, h, c => {
    const say = (s, x, y, size, col = '#ffffff') => [0, 1].forEach(k => Atlas.text(c, s, x + k, y, col, size));
    c.fillStyle = PALE;
    c.fillRect(0, 0, w, h);
    c.fillStyle = GREEN;
    c.fillRect(2, 2, w - 4, h - 4);
    c.save();
    c.translate(20, h / 2 + 4);
    c.rotate(arrow);
    c.fillStyle = GOLD;
    c.fillRect(-3, -4, 6, 22);
    c.beginPath();
    c.moveTo(-11, -2);
    c.lineTo(11, -2);
    c.lineTo(0, -18);
    c.fill();
    c.restore();
    const mid = (s, size) => Math.round(38 + (w - 44 - Atlas.measure(s, size)) / 2);
    if (top) say(top, 40, 6, 16, GOLD);
    if (note) say(note, w - 8 - Atlas.measure(note, 16), 6, 16, GOLD);
    say(jp, mid(jp, 26), 26, 26);
    say(name, mid(name, 16), 57, 16);
  });
}
/** A board over the lanes, held from the left. The mesher stands on the road: +x right, facing the driver */
function gantry(m, rect, { post, x, y = 5.6, w = 6.6, foot = 0 }) {
  const h = (w * rect.h) / rect.w,
    top = y + h * 0.75;
  m.set('#6a6a78', 0.05, 0.3).bar([post, foot, -0.35], [post, top, -0.35], 0.3, 8);
  for (const k of [0, h * 0.4]) m.bar([post, top - k, -0.35], [x + w * 0.45, top - k, -0.35], 0.18, 6);
  m.set('#26332e', 0.05).box(x, y - 0.06, -0.1, w + 0.12, h + 0.12, 0.12, '');
  m.set('#ffffff', 1.15, 0, 1).sign(rect, x, y, 0.02, w, h);
}
/** Round "no entry" sign */
function noEntry(atlas) {
  return atlas.draw(34, 34, g => {
    g.fillStyle = '#f4f0ec';
    g.beginPath();
    g.arc(17, 17, 16, 0, 7);
    g.fill();
    g.fillStyle = '#d02028';
    g.beginPath();
    g.arc(17, 17, 14.5, 0, 7);
    g.fill();
    g.fillStyle = '#f4f0ec';
    g.fillRect(7, 14, 20, 6);
  });
}

// ---------------------------------------------------------------- the covered bend
const PROF = [
  [HALF + 0.12, -0.4],
  [HALF + 0.12, 0.95],
  [HALF + 0.12, 1.1],
  [HALF + 0.12, 3.1],
  [HALF + 0.12, 3.9],
  [HALF - 0.5, 4.7],
  [HALF - 1.7, HIGH],
  [0, HIGH + 0.1],
];
/** Like the expressway's tunnels, narrower: tiles, warm lamps, and one line of colour that is this slip road's own */
export function tube(m, path, s0, s1, off, tint, lights) {
  const sod = lin('#ffc890'),
    GAP = 11,
    line = lin(tint);
  for (let s = s0; s < s1 - 0.01; s += 2.75) {
    const e = min(s1, s + 2.75);
    m.at(new THREE.Matrix4());
    for (const sd of [-1, 1])
      for (let k = 0; k + 1 < PROF.length; k++) {
        const own = k === 1,
          col = own
            ? line
            : k === 0
              ? lin('#4a4348')
              : k === 2
                ? lin(Math.round((s - off) / 2.75) % 2 ? '#c9b893' : '#bfae8a')
                : k === 3
                  ? lin('#e8c88c')
                  : lin('#6b5a50'),
          vx = (ss, j) => {
            const [x, y] = PROF[j],
              p = path.pos(ss, sd * x, y),
              pc = path.pos(ss, 0, min(y, 2.4)),
              q = ss - off,
              d = abs(((((q + GAP / 2) % GAP) + GAP) % GAP) - GAP / 2),
              g = Math.exp(-((d / 3.4) ** 2)) * Math.exp(-(((y - 4) / 1.9) ** 2));
            if (own) m.set(col, 1.5);
            else
              m.set(
                col.map((v, i) => v * sod[i]),
                0.05 + g * 0.8,
              );
            const n = pc.sub(p).normalize();
            return m.vert(p.x, p.y, p.z, n.x, n.y, n.z);
          };
        const a = vx(s, k),
          b = vx(e, k),
          c = vx(e, k + 1),
          d = vx(s, k + 1);
        sd < 0 ? m.i.push(a, b, c, a, c, d) : m.i.push(b, a, d, b, d, c);
      }
  }
  for (let q = ceil((s0 - off) / GAP) * GAP; q < s1 - off - 0.01; q += GAP) {
    const s = q + off;
    m.at(path.frame(s, 0, 0));
    for (const sd of [-1, 1]) m.set([1, 0.62, 0.24], 5).box(sd * (HALF - 0.75), 4.3, 0, 0.24, 0.12, 1.5, '');
    if (lights) light(lights, path, s, (Math.round(q / GAP) % 2 ? -1 : 1) * (HALF - 1), 4.2, { color: '#ff9a3c', reach: 19, power: 0.95 });
  }
}

// ---------------------------------------------------------------- a building with a way through
/** Is any of this piece of ground (in the terms of M) needed by another slip road? */
function taken(M, busy, x0, x1, z0, z1) {
  const v = V3();
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 6; j++) if (busy(v.set(x0 + ((x1 - x0) * i) / 6, 0, z0 + ((z1 - z0) * j) / 6).applyMatrix4(M).x, v.z)) return true;
  return false;
}
/** Stands over the road at s, its front looking back along `way` (1: drivers towards +s see it). foot: height of the ground */
function gate(m, path, s, way, { foot, wide = 34, deep = 15, up = 15, wall, seed, tint, busy }) {
  const y = path.y(s),
    w = HALF + 0.55;
  m.at(path.frame(s, 0, 0, way > 0 ? 0 : PI)); // +z faces the driver, the house stands at -z
  const g = foot - y,
    most = wide / 2 - w,
    o = { wall, seed, bright: 1.15, cw: 3, fh: 3.3 };
  for (const sd of [-1, 1]) {
    let side = most;
    while (side > 2 && taken(m.M, busy, sd > 0 ? w : -w - side, sd > 0 ? w + side : -w, -deep, 0)) side -= 2;
    m.building(sd * (w + side / 2), g, -deep / 2, side, up - g - (sd > 0 ? 3.2 : 0), deep, { ...o, seed: seed + sd * 0.07 });
  }
  m.building(0, HIGH + 0.7, -deep / 2 + 0.4, w * 2, up + 2.6 - HIGH - 0.7, deep, { ...o, style: 1 });
  if (-g > 2) m.set('#4c4a5a', 0.03).box(0, g, -deep / 2, w * 2, -g - 1.2, deep, '');
  // the mouth: a lit frame and stripes at its feet
  m.set('#585566', 0.05).box(0, HIGH + 0.05, 0.12, w * 2 + 1.6, 0.8, 0.7, '');
  for (const sd of [-1, 1]) m.box(sd * (w + 0.35), 0, 0.12, 0.8, HIGH + 0.1, 0.7, '');
  m.set(tint, 2.6).box(0, HIGH + 0.02, 0.52, w * 2, 0.1, 0.1, '');
  for (const sd of [-1, 1]) m.box(sd * (w - 0.02), 0, 0.52, 0.1, HIGH, 0.1, '');
  for (let k = 0; k < 4; k++)
    for (const sd of [-1, 1])
      m.set(k % 2 ? '#231b2a' : '#ffc23c', k % 2 ? 0 : 0.5).box(sd * (w + 0.36), 0.15 + k * 0.6, 0.5, 0.82, 0.6, 0.05, '');
}

/** A barrier along a path. side: -1 left, 1 right; lat(s): where its face stands, metres from the middle */
export function barrier(m, path, s0, s1, side, lat, tint, low = -1.25) {
  strip(
    m.set('#9a98ac', 0.045, 0.1),
    path,
    s0,
    s1,
    s => {
      const l = lat(s);
      const r = [
        [side * l, 0],
        [side * (l + 0.1), 0.86],
        [side * (l + RIM), 0.9],
        [side * (l + RIM), low],
      ];
      return side < 0 ? r.reverse() : r;
    },
    3,
  );
  strip(
    m.set(tint, 1.5),
    path,
    s0,
    s1,
    s => {
      const l = lat(s) + 0.07;
      return side < 0
        ? [
            [-l - 0.02, 0.76],
            [-l, 0.68],
          ]
        : [
            [l, 0.68],
            [l + 0.02, 0.76],
          ];
    },
    3,
  );
}
/** In an event: a row of blocks along the edge the expressway has without slip road X, all the way its lane is open. Their face is where a
 *  car is stopped. Steady amber on every other one */
export function blocksAcross(X, ring, mat) {
  const m = new Mason(),
    g = new THREE.Group();
  let i = 0;
  for (let s = min(X.z0, X.n) + 1.2; s < max(X.z0, X.n) - 0.6; s += 2.3) {
    if (edge(X, s, -99) < EDGE + 0.55) continue; // no room behind it: the lane's own barrier is still the edge
    m.at(ring.frame(s, -EDGE - 0.3, 0));
    m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 0.5, 0.85, 2, '');
    if (i++ % 2) m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
  }
  g.add(m.mesh(mat));
  g.visible = false;
  return g;
}
/** A lamp on a post behind the barrier */
export function lamp(m, g, lights, path, s, lat, color = '#ffd2a0') {
  const q = lat < 0 ? 1 : -1,
    H = 6.6;
  m.at(path.frame(s, lat, 0))
    .set('#4b4a5e', 0.02, 0.3)
    .cyl(0, -0.4, 0, 0.1, 0.06, H, 6, false)
    .bar([0, H - 0.4, 0], [q * 1.9, H, 0], 0.09)
    .set('#2c2b3a')
    .box(q * 1.9, H - 0.1, 0, 0.8, 0.14, 0.3, '')
    .set(color, 6)
    .box(q * 1.9, H - 0.14, 0, 0.62, 0.04, 0.22, '');
  g.at(path.frame(s, lat, 0))
    .set(lin(color), 0.14, 1)
    .cyl(q * 1.9, 0.05, 0, 3, 0.2, H - 0.2, 12, false);
  light(lights, path, s, lat + q * 1.9, H - 0.2, { color, reach: 24, power: 2.1, down: 1 });
}

/** The road surface of a slip road's end by itself */
export const surfaceOf = X =>
  roadMaterial({ kind: 'express', surface: paint(X.tint).replace('TINTED', X.exit ? '1.' : '0.') }, X.rh.path, []);
/** The end of slip road X in one of the two worlds. end: 'h' beside the expressway, 'c' downtown; ring: the expressway's path
 *  busy(x, z): does another slip road pass here? kept: a road surface made earlier with `surfaceOf`. Returns {group, deep (the part of the covered bend only seen from inside), rm (its road surface), lights} */
export function buildEnd(X, end, ring, busy, kept) {
  const R = end === 'h' ? X.rh : X.rc,
    { path } = R,
    group = new THREE.Group(),
    deep = new THREE.Group(),
    atlas = new Atlas(512),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    m = new Mason(),
    g = new Mason(),
    d = new Mason(),
    lights = [],
    first = R === X.roads[0], // its covered bend is at the end of its line
    c0 = X.cover[0] - R.u0,
    c1 = X.cover[1] - R.u0,
    mouth = first ? c0 : c1,
    on = first ? 1 : -1, // the way in, along the path
    tint = X.tint,
    def = { kind: 'express', surface: paint(tint).replace('TINTED', X.exit ? '1.' : '0.') },
    rm = kept || roadMaterial(def, path, []), // a place that comes and goes keeps this one, for its program
    h = (s, side) => min(half(X, s + R.u0, side), 11);
  rm.uniforms.uEnds.value.set(first ? -1e6 : mouth, first ? mouth : 1e6);
  rm.polygonOffset = true;
  rm.polygonOffsetFactor = -1;
  rm.polygonOffsetUnits = -4;
  const lane = (a, b) =>
    group.add(
      asphalt(
        path,
        a,
        b,
        rm,
        s => {
          const l = h(s, -1) + 0.1,
            r = (end === 'h' && (X.un - s - R.u0) * X.f > 0 ? HALF : h(s, 1)) + 0.1;
          return [-l, -l / 2, 0, r / 2, r].map(x => [x, x]);
        },
        s => [h(s, -1), end === 'h' && (X.un - s - R.u0) * X.f > 0 ? HALF : h(s, 1)],
      ),
    );
  if (end === 'h') upper();
  else lower();
  // the covered bend: what the mouth shows, and the rest
  const near = 66,
    a0 = first ? mouth : mouth - near,
    b0 = first ? mouth + near : mouth,
    off = c0; // lamps and tiles are counted from the same place in both worlds
  tube(m, path, a0, b0, off, tint, lights);
  tube(d, path, first ? b0 : c0, first ? c1 : a0, off, tint, lights);
  const mesh = m.mesh(mat);
  group.add(mesh);
  if (!g.empty) {
    const o = g.mesh(glow);
    o.renderOrder = 10;
    group.add(o);
  }
  deep.add(d.mesh(mat));
  deep.visible = false;
  group.add(deep);
  return { group, deep, rm, lights, mats: [mat, glow, rm], atlas };

  function upper() {
    const { f } = X,
      un = X.un - R.u0,
      floorY = FLOOR[X.ring],
      a = X.exit ? un : mouth,
      b = X.exit ? mouth : un,
      span = [min(X.z0, X.n), max(X.z0, X.n)];
    // the lane beside the expressway, laid over its edge
    group.add(
      asphalt(
        ring,
        ...span,
        rm,
        s => {
          const e = edge(X, s, -99) + 0.1;
          return [-e, -e * 0.7 - 1.92, -6.4].map(x => [x, x + 8.4]);
        },
        s => [edge(X, s, -99) - 8.4, 100 + gore(s)],
      ),
    );
    lane(X.exit ? un - 7 : mouth, X.exit ? c1 : un + 7);
    if (!X.exit) lane(c0, mouth);
    // barriers and the slab
    barrier(m, ring, ...span, -1, s => edge(X, s, -99), tint, -1.5);
    for (const side of [-1, 1]) barrier(m, path, a, b, side, () => HALF, tint);
    strip(
      m.set('#5c5a6e', 0.05, 0.05),
      path,
      a,
      b,
      () => [
        [HALF + RIM, -1.25],
        [-HALF - RIM, -1.25],
      ],
      4,
    );
    strip(
      m.set('#5c5a6e', 0.05, 0.05),
      ring,
      ...span,
      s => [
        [-8, -1.5],
        [-edge(X, s, -99) - RIM, -1.5],
      ],
      4,
    );
    for (let s = a + 14; s < b - 6; s += 28) {
      const y = path.y(s);
      m.at(path.frame(s, 0, 0))
        .set('#8a889a', 0.06)
        .box(0, floorY - y, 0, 2.6, y - floorY - 1.3, 2.2, 'td')
        .box(0, -2.4, 0, 7.4, 1.1, 2.4, '');
    }
    for (let s = X.z0 + f * 22; (X.n - s) * f > 10; s += f * 30) lamp(m, g, lights, ring, s, -edge(X, s, -99) - 0.6);
    for (let u = un + f * 12; (mouth - u) * f > 12; u += f * 26) lamp(m, g, lights, path, u, -HALF - 0.6);
    // the tip of the barrier: a cushion with lit stripes
    m.at(ring.frame(X.n, -8.5, 0, f > 0 ? 0 : PI));
    for (let k = 0; k < 4; k++) m.set(k % 2 ? '#1a1820' : '#ffcf3a', k % 2 ? 0 : 0.9).box(0, 0.06 + k * 0.26, -0.35, 0.72, 0.26, 0.9, '');
    m.set('#ffb030', 4).cyl(0, 1.1, -0.35, 0.13, 0.13, 0.2, 8);
    // the wedge between the two barriers behind it
    const wedge = X.exit ? [un, un + 40] : [un - 40, un];
    strip(
      m.set('#403e4c', 0.03),
      path,
      ...wedge,
      s => {
        const p = path.pos(s, HALF + 0.3),
          q = away(ring, p);
        return [
          [HALF + 0.3, 0.1 - path.y(s) * 0],
          [HALF + 0.3 + max(0, -8.3 - q), 0.1 - path.y(s)],
        ];
      },
      4,
    );
    const yf = path.y(mouth);
    gate(m, path, mouth, on, {
      busy,
      foot: floorY,
      wide: 32,
      deep: 15.5,
      up: min(13, 11 - yf * 0.4),
      wall: X.ring === 'bay' ? '#4a5266' : '#43384e',
      seed: 0.31,
      tint,
    });
    if (X.exit) {
      const far = (
        X.boards || [
          [-300, '300 m'],
          [-32, ''],
        ]
      ).map(([d, note]) => [X.z0 + d, note, -PI / 4]);
      for (const [s, note, arrow] of far) {
        m.at(ring.frame(s, 0, 0));
        gantry(m, board(atlas, { ...X, top: '出口 EXIT', note, arrow }), { post: -9, x: -4.2, w: 8 });
      }
      m.at(path.frame(un + 9, 0, 0));
      gantry(m, board(atlas, { ...X, top: '出口 EXIT', arrow: 0 }), { post: HALF + 0.9, x: 0.6, w: 6.2, foot: 0 });
    } else {
      // facing the few who come the wrong way
      const no = noEntry(atlas);
      for (const sd of [-1, 1]) {
        m.at(path.frame(un - 6, sd * (HALF + 0.5), 0, PI));
        m.set('#6a6a78', 0.05).bar([0, 0, 0], [0, 2.6, 0], 0.09);
        m.set('#ffffff', 0.9, 0, 1).sign(no, 0, 1.9, 0.08, 1.1);
      }
      m.at(path.frame(mouth, 0, 0, PI));
      m.set('#ffffff', 1.3, 0, 1);
    }
  }
  /** Where the slip road's own right line lies in the paint of the lane beside the ring */
  function gore(s) {
    const k = (s - X.at) * X.f;
    if (k < 0) return 60;
    const u = (X.exit ? k : X.len - k) - R.u0,
      p = path.pos(clamp(u, 0, path.len), HALF - 0.6),
      q = away(ring, p, s);
    return q + 8.4;
  }
  function away(on_, p, s = X.n) {
    // lat of a point against the ring near s
    let b = 1e18,
      at = s;
    for (let i = max(0, s - 60); i < s + 60; i += 1) {
      const q = on_.pt[floor(i)],
        e = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2;
      if (e < b) ((b = e), (at = floor(i)));
    }
    const q = on_.pt[at];
    return (p.x - q[0]) * cos(q[2]) + (p.z - q[1]) * sin(q[2]);
  }

  function lower() {
    const L = X.L,
      door = first ? 0 : path.len, // the street's end of the line
      into = first ? 1 : -1, // from the street in
      at = j => door + into * j,
      r = rng(X.id.length * 31 + X.at);
    lane(0, path.len);
    // the ground beside the slope, and a low wall along it
    for (const side of [-1, 1]) {
      const a = min(at(9), at(L)),
        b = max(at(9), at(L));
      strip(
        m.set('#8f8a99', 0.05, 0.08),
        path,
        a,
        b,
        s => {
          const l = h(s, side),
            y = path.y(s);
          const q = [
            [side * l, 0],
            [side * (l + 0.1), 0.86],
            [side * (l + RIM), 0.9],
            [side * (l + RIM), -y - 0.1],
          ];
          return side < 0 ? q.reverse() : q;
        },
        2.5,
      );
      strip(
        m.set(tint, 1.7),
        path,
        a,
        b,
        s => {
          const l = h(s, side) + 0.07;
          return side < 0
            ? [
                [-l - 0.02, 0.76],
                [-l, 0.68],
              ]
            : [
                [l, 0.68],
                [l + 0.02, 0.76],
              ];
        },
        2.5,
      );
      strip(
        m.set('#4a4652', 0.03, 0.05),
        path,
        min(at(0), at(L)),
        max(at(0), at(L)),
        s => {
          const l = h(s, side) + (abs(s - door) < 9 ? 0.02 : RIM - 0.02),
            y = 0.13 - path.y(s);
          return side < 0
            ? [
                [-26, y],
                [-l, y],
              ]
            : [
                [l, y],
                [26, y],
              ];
        },
        2.5,
      );
      // the houses that line it: they close the row that was opened for it
      let j = 5.4;
      const HUES = ['#3a3448', '#4a3a44', '#33405a', '#52443a', '#3c3a52'];
      let n = 0;
      while (j < L - 1) {
        const w = min(L - j, 11 + r() * 7),
          s = at(j + w / 2),
          H = 11 + r() * 13,
          back = max(h(at(j), side), h(s, side), h(at(j + w), side)) + 1.7 + r() * 0.6;
        m.at(path.frame(s, side * back, 0, side < 0 ? PI / 2 : -PI / 2)); // +z looks at the road
        const y = -path.y(s);
        let deep = 18;
        while (deep > 3 && taken(m.M, busy, -w / 2, w / 2, -deep, 0)) deep -= 3;
        m.building(0, y, -deep / 2, w - 0.12, H, deep, {
          wall: HUES[(n + (side > 0 ? 2 : 0)) % 5],
          style: (n * 2 + (side > 0 ? 1 : 0)) % 4,
          seed: r(),
          bright: 1.35,
        });
        const hue = ['#ff7ab8', '#6af0ff', '#ffd070', '#8affc0'][(n + (side > 0 ? 1 : 3)) % 4];
        m.set(hue, 2.4).box(0, y + min(H - 0.6, 5.4), 0.06, w - 1.4, 0.12, 0.12, '');
        if (n % 2 === (side > 0 ? 1 : 0)) {
          const words = ['駐車場', '喫茶', '電気', '酒場', '時計', '写真'],
            t = atlas.sign(words[(n + (side > 0 ? 3 : 0)) % 6], { fg: hue, bg: '#160e1c', size: 18, vertical: true, pad: 4 });
          m.move(-w / 2 + 1.2, 0, 0.7, side < 0 ? PI / 2 : -PI / 2)
            .set('#ffffff', 2.2, 0, 1)
            .sign(t, 0, y + 6.2, 0, (3.4 * t.w) / t.h, 3.4, true)
            .pop();
        }
        j += w;
        n++;
      }
    }
    // before the first house, the kerb across the end of the street
    for (let j = 16; j < L - 8; j += 22) {
      const sd = Math.round(j / 22) % 2 ? 1 : -1;
      lamp(m, g, lights, path, at(j), sd * (h(at(j), sd) + 0.65), '#ffcf96');
    }
    gate(m, path, mouth, on, { busy, foot: 0, wide: 46, deep: 15.5, up: 17, wall: '#3e3650', seed: 0.62, tint });
    if (!X.exit) {
      // the way on to the expressway: over the mouth, and at the kerb where the slope begins
      m.at(path.frame(at(L), 0, 0, 0));
      const top = X.way || '首都高 入口',
        big = board(atlas, { ...X, top, arrow: 0, w: 200 });
      m.set('#26332e', 0.05).box(0, HIGH + 1.1, 0.35, 8.2, 3.05, 0.3, '');
      m.set('#ffffff', 1.25, 0, 1).sign(big, 0, HIGH + 1.2, 0.53, 8);
      m.at(path.frame(at(19), 0, 0, 0));
      gantry(m, big, { post: -HALF - 0.9, x: -0.4, y: 5.2, w: 6.4 });
      const street = X.streetPath,
        s = X.cross - (X.sign || 86);
      m.at(street.frame(s, 0, 0));
      gantry(m, board(atlas, { ...X, top, note: `${X.sign || 100} m`, arrow: 0, w: 200 }), { post: -8.6, x: -4.4, y: 5.4, w: 6 });
    } else {
      const no = noEntry(atlas);
      for (const sd of [-1, 1]) {
        const s = at(15);
        m.at(path.frame(s, sd * (h(s, sd) + 0.65), 0, PI));
        m.set('#6a6a78', 0.05).bar([0, 0, 0], [0, 3, 0], 0.09);
        m.set('#ffffff', 0.9, 0, 1).sign(no, 0, 2.2, 0.08, 1.2);
      }
      // what the driver coming out reads: the street ahead
      m.at(path.frame(at(L - 5), 0, 0));
      m.set('#ffffff', 1.1, 0, 1);
    }
  }
}

// ---------------------------------------------------------------- making room
/** The room inside the covered bend of X in one of its worlds: what stands in there is taken out while the player is in it, and only then.
 *  From inside nothing of it is missed, and from outside nothing is missing. Call it before the slip road's own group is added */
export const hollow = (...o) => whole(hollowing(...o));
/** The same a little at a time, for a place that is built while driving: a generator, js/districts/far.js `done` */
export function* hollowing(root, X, R, keep = []) {
  const { path } = R,
    box = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 },
    a = X.cover[0] - R.u0,
    b = X.cover[1] - R.u0,
    Q = {},
    along = [];
  for (let s = a; s <= b; s += 4) {
    const p = path.at(s);
    along.push(p);
    box.x0 = min(box.x0, p.x - 8);
    box.x1 = max(box.x1, p.x + 8);
    box.z0 = min(box.z0, p.z - 8);
    box.z1 = max(box.z1, p.z + 8);
  }
  const reach = reachOf(box);
  for (const p of along) reach.add(p.x, p.z, HALF + 5);
  return yield* carving(
    root,
    box,
    (x, y, z) => {
      if (x < box.x0 || x > box.x1 || z < box.z0 || z > box.z1 || !reach.has(x, z)) return false;
      const q = project(path, x, z, (a + b) / 2, (b - a) / 2 + 4, Q);
      if (q.s < a + 2 || q.s > b - 2 || abs(q.lat) > HALF + 0.5) return false;
      const up = y - path.y(q.s);
      return up > -0.3 && up < HIGH + 0.4;
    },
    keep,
  );
}
/** Take out of a district what stands in the way. inside(x, y, z): is this place wanted? box: {x0, x1, z0, z1} round it all.
 *  keep: materials to leave alone. Small things and whole houses go as one piece, long ones triangle by triangle. Returns {on(open)}: the district as it was, or with the gap */
export const carve = (...o) => whole(carving(...o));
const whole = steps => {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
};
/** Which places can matter at all: a grid of 4 m over box, marked round the points [x, z] within r metres. Generous by more than a cell */
export function reachOf(box) {
  const C = 4,
    nx = ceil((box.x1 - box.x0) / C) + 1,
    nz = ceil((box.z1 - box.z0) / C) + 1,
    g = new Uint8Array(nx * nz);
  return {
    add(x, z, r) {
      const k = r + C,
        i0 = max(0, Math.floor((x - k - box.x0) / C)),
        i1 = min(nx - 1, Math.floor((x + k - box.x0) / C)),
        j0 = max(0, Math.floor((z - k - box.z0) / C)),
        j1 = min(nz - 1, Math.floor((z + k - box.z0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * nx + i] = 1;
      return this;
    },
    has(x, z) {
      const i = Math.floor((x - box.x0) / C),
        j = Math.floor((z - box.z0) / C);
      return i < 0 || j < 0 || i >= nx || j >= nz || g[j * nx + i] === 1;
    },
  };
}
const LOOKS = 1500; // places asked for in one step
/** The same a little at a time. What it looks at must not change meanwhile */
export function* carving(root, box, inside, keep = []) {
  const jobs = [],
    gone = [], // houses taken away: what hung on them goes too
    v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  const all = [];
  root.traverse(o => all.push(o));
  let asked = 0;
  for (const o of all) {
    const G = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || keep.includes(o.material) || !G?.index || !G.attributes.position?.array.length) continue;
    G.boundingSphere || G.computeBoundingSphere();
    const s = G.boundingSphere,
      M = o.matrixWorld,
      e = M.elements;
    v.copy(s.center).applyMatrix4(M);
    if (v.x + s.radius < box.x0 || v.x - s.radius > box.x1 || v.z + s.radius < box.z0 || v.z - s.radius > box.z1) continue;
    const P = G.attributes.position.array,
      I = G.index.array,
      still = e[12] === 0 && e[13] === 0 && e[14] === 0 && e[0] === 1 && e[10] === 1,
      get = (i, out) => {
        out.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
        if (!still) out.applyMatrix4(M);
        return out;
      },
      a = V3(),
      b = V3(),
      c = V3(),
      tris = [];
    for (let t = 0; t < I.length; t += 3) {
      get(I[t], a);
      get(I[t + 1], b);
      get(I[t + 2], c);
      if (max(a.x, b.x, c.x) < box.x0 || min(a.x, b.x, c.x) > box.x1 || max(a.z, b.z, c.z) < box.z0 || min(a.z, b.z, c.z) > box.z1)
        continue;
      let hit = false;
      const L = max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)),
        q = clamp(ceil(L / 1.6), 1, 26);
      for (let i = 0; i <= q && !hit; i++)
        for (let j = 0; j <= q - i; j++) {
          const u = i / q,
            w = j / q,
            k = 1 - u - w;
          asked++;
          if (inside(a.x * k + b.x * u + c.x * w, a.y * k + b.y * u + c.y * w, a.z * k + b.z * u + c.z * w)) {
            hit = true;
            break;
          }
        }
      tris.push([t, hit]);
      if (asked > LOOKS) {
        asked = 0;
        yield;
      }
    }
    if (tris.length) jobs.push({ o, P, I, get, tris, n: P.length / 3 });
  }
  // pieces
  for (const J of jobs) {
    const { P, I, tris, n, get } = J,
      list = new I.constructor(tris.length * 3);
    tris.forEach(([t], i) => {
      list[i * 3] = I[t];
      list[i * 3 + 1] = I[t + 1];
      list[i * 3 + 2] = I[t + 2];
    });
    const part = parts(P, list, n),
      map = new Map();
    tris.forEach(([t, hit], i) => {
      const r = part[list[i * 3]];
      let q = map.get(r);
      if (!q) map.set(r, (q = { tris: [], hit: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }));
      q.tris.push(i);
      if (hit) q.hit++;
      for (let k = 0; k < 3; k++) {
        get(list[i * 3 + k], v);
        q.x0 = min(q.x0, v.x);
        q.x1 = max(q.x1, v.x);
        q.y0 = min(q.y0, v.y);
        q.y1 = max(q.y1, v.y);
        q.z0 = min(q.z0, v.z);
        q.z1 = max(q.z1, v.z);
      }
    });
    J.map = map;
    J.cut = new Set(); // positions in the index list
    for (const q of map.values()) {
      const wide = max(q.x1 - q.x0, q.z1 - q.z0);
      q.whole = wide < 46 && q.tris.length < 900;
      if (!q.hit) continue;
      if (q.whole) {
        q.out = true;
        if (q.y1 - q.y0 > 4 && wide > 3) gone.push(q);
      }
    }
    yield;
  }
  for (const J of jobs)
    for (const q of J.map.values()) {
      if (!q.out && q.whole) {
        const x = (q.x0 + q.x1) / 2,
          z = (q.z0 + q.z1) / 2;
        q.out = gone.some(
          k =>
            x > k.x0 - 1.6 &&
            x < k.x1 + 1.6 &&
            z > k.z0 - 1.6 &&
            z < k.z1 + 1.6 &&
            q.y0 > k.y0 - 1 &&
            q.x1 - q.x0 <= k.x1 - k.x0 + 6 &&
            q.z1 - q.z0 <= k.z1 - k.z0 + 6,
        );
      }
      for (const i of q.tris) if (q.out || J.tris[i][1]) J.cut.add(J.tris[i][0]);
    }
  yield;
  // the same vertices with shorter lists. The thinner lists of js/lod.js lose the same triangles
  const out = [];
  for (const { o, I, cut } of jobs) {
    if (!cut.size) continue;
    const flag = new Uint8Array(o.geometry.attributes.position.count),
      keys = new Set();
    for (const t of cut) {
      flag[I[t]] = 1;
      keys.add(`${I[t]},${I[t + 1]},${I[t + 2]}`);
    }
    const slim = g => {
        const A = g.index.array,
          l = [];
        for (let t = 0; t < A.length; t += 3)
          if (!flag[A[t]] || !keys.has(`${A[t]},${A[t + 1]},${A[t + 2]}`)) l.push(A[t], A[t + 1], A[t + 2]);
        const s = new THREE.BufferGeometry();
        for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a);
        s.setIndex(new THREE.BufferAttribute(new A.constructor(l), 1));
        s.boundingBox = g.boundingBox;
        s.boundingSphere = g.boundingSphere;
        return s;
      },
      lod = o.userData.lod,
      was = lod ? [...lod] : [o.geometry],
      now = [];
    was.forEach((g, i) => now.push(i && g === was[i - 1] ? now[i - 1] : slim(g)));
    out.push({ o, lod, was, now });
    yield;
  }
  return {
    n: out.length,
    dispose: () => out.forEach(j => new Set([...j.now, ...(j.late || [])]).forEach(g => g.dispose())),
    on(open) {
      for (const j of out) {
        const { o, lod, was, now } = j,
          list = open ? now : was,
          thin = o.userData.lod;
        o.geometry = list[0];
        if (lod) list.forEach((g, i) => (lod[i] = g));
        // a place built while driving gets its thinner lists only after this: with the gap they stand aside for the full one
        else if (open && thin && !j.late) ((j.late = [...thin]), thin.fill(now[0]));
        else if (!open && j.late) (j.late.forEach((g, i) => (thin[i] = g)), (j.late = null));
      }
    },
  };
}
