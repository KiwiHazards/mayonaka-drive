// Downtown's layout: roads, junctions, quarters and building plots as plain data, plus the drawing helpers its builders share.
// North is -z. Everything downtown is drawn from this, so moving a road here moves its kerbs, signals, signs and buildings.
import { THREE, Path, Chunks, Atlas, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { TUN, WALK } from '../road.js';

export const SET = WALK + 0.2; // building fronts stand this far from a road's centre
export const BOX = 7.6; // half width of a junction box
export const XS = [-370, -130, 120, 350];
export const ZS = [-350, -120, 130, 370];
export const QUARTERS = {
  jimbocho: { id: 'jimbocho', name: 'Jimbocho', jp: '神保町', lamp: '#ffc27a' },
  akihabara: { id: 'akihabara', name: 'Akihabara', jp: '秋葉原', lamp: '#bfe6ff' },
  shimbashi: { id: 'shimbashi', name: 'Shimbashi', jp: '新橋', lamp: '#ff9a4a' },
  ginza: { id: 'ginza', name: 'Ginza', jp: '銀座', lamp: '#fff0d0' },
};
export const quarterAt = (x, z) => (z < 5 ? (x < -5 ? 'jimbocho' : 'akihabara') : x < -5 ? 'shimbashi' : 'ginza');

const AVENUES = [
    ['hibiya', 'Hibiya-dori', '日比谷通り'],
    ['sotobori', 'Sotobori-dori', '外堀通り'],
    ['chuo', 'Chuo-dori', '中央通り'],
    ['showa', 'Showa-dori', '昭和通り'],
  ],
  STREETS = [
    ['kuramae', 'Kuramaebashi-dori', '蔵前橋通り'],
    ['yasukuni', 'Yasukuni-dori', '靖国通り'],
    ['harumi', 'Harumi-dori', '晴海通り'],
    ['miyuki', 'Miyuki-dori', 'みゆき通り'],
  ],
  LEAD = TUN + 30, // tunnel and the last of its curve
  OPEN = 940;

/** A straight road whose ends both run into the standard tunnel, lined up so its straight part lies where it should */
function gatedPath(axis, at, mid) {
  const segs = [
      [LEAD, 1 / 200],
      [OPEN, 0],
      [LEAD, 1 / 200],
    ],
    want = axis === 'z' ? 0 : Math.PI / 2,
    p0 = new Path(segs).at(LEAD + OPEN / 2),
    a = want - p0.a,
    c = Math.cos(a),
    q = Math.sin(a),
    x = p0.x * c - p0.z * q,
    z = p0.x * q + p0.z * c;
  return new Path(segs, axis === 'z' ? { x: at - x, z: mid - z, a } : { x: mid - x, z: at - z, a });
}

/**
 * gateA: which avenue runs north into the tunnels (1 or 2). gateB: which street runs east into them (1 or 2).
 * ROADS      {id, name, jp, axis 'z' (avenue, s grows northward) | 'x' (street, s grows eastward), at, lo, hi, gated, path, sOf(x, z)}
 *            lo..hi is the open-air extent in world metres along the axis
 * JUNCTIONS  {id, x, z, av, st, arms: {n, e, s, w}, quarter, roads: [{road, s}], offset (signal timing)}
 * BLOCKS     {id, x0, z0, x1, z1, quarter, edge, faces: [{side, road}], corners: [{side: 'ne' ..., junction}], ends: [{side, road, x, z}]}
 *            faces: sides that stand along a road; ends: where a road stops against this block, so a long view ends on it
 */
export function makeGrid({ gateA = 2, gateB = 2 } = {}) {
  const X0 = XS[0],
    X3 = XS[3],
    Z0 = ZS[0],
    Z3 = ZS[3],
    midZ = (Z0 + Z3) / 2,
    midX = (X0 + X3) / 2;
  const road = (axis, [id, name, jp], at, i, gate) => {
    const gated = i === gate,
      mid = axis === 'z' ? midZ : midX,
      lo = gated ? mid - OPEN / 2 : axis === 'z' ? Z0 : X0,
      hi = gated ? mid + OPEN / 2 : axis === 'z' ? Z3 : X3,
      path = gated
        ? gatedPath(axis, at, mid)
        : new Path([[hi - lo, 0]], axis === 'z' ? { x: at, z: hi, a: 0 } : { x: lo, z: at, a: Math.PI / 2 }),
      s0 = gated ? LEAD : 0;
    return { id, name, jp, axis, at, lo, hi, gated, path, sOf: (x, z) => s0 + (axis === 'z' ? hi - z : x - lo) };
  };
  const av = AVENUES.map((d, i) => road('z', d, XS[i], i, gateA)),
    st = STREETS.map((d, i) => road('x', d, ZS[i], i, gateB)),
    ROADS = [...av, ...st];
  const JUNCTIONS = [];
  av.forEach((A, i) =>
    st.forEach((B, k) => {
      const x = A.at,
        z = B.at;
      JUNCTIONS.push({
        id: `${A.id}-${B.id}`,
        x,
        z,
        av: A,
        st: B,
        arms: { n: A.lo < z - 1, s: A.hi > z + 1, w: B.lo < x - 1, e: B.hi > x + 1 },
        quarter: quarterAt(x, z),
        roads: [
          { road: A.id, s: A.sOf(x, z) },
          { road: B.id, s: B.sOf(x, z) },
        ],
        offset: ((i * 7 + k * 11) % 16) * 2.75,
      });
    }),
  );

  // plots: inner blocks cut along the quarter lines by an alley, then a belt round the outside and rows beside the four gate roads
  const BLOCKS = [],
    ALLEY = 2.2,
    BELT = 46,
    add = (id, x0, z0, x1, z1, edge = false) => BLOCKS.push({ id, x0, z0, x1, z1, edge, quarter: quarterAt((x0 + x1) / 2, (z0 + z1) / 2) });
  const cut = (a, b) =>
      a < -5 && b > -5
        ? [
            [a, -5 - ALLEY],
            [-5 + ALLEY, b],
          ]
        : [[a, b]],
    cutZ = (a, b) =>
      a < 5 && b > 5
        ? [
            [a, 5 - ALLEY],
            [5 + ALLEY, b],
          ]
        : [[a, b]];
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 3; k++)
      cut(XS[i] + SET, XS[i + 1] - SET).forEach(([x0, x1], p) =>
        cutZ(ZS[k] + SET, ZS[k + 1] - SET).forEach(([z0, z1], q) => add(`b${i}${k}${p}${q}`, x0, z0, x1, z1)),
      );
  const gx = XS[gateA],
    gz = ZS[gateB],
    spans = (a, b, g, m) => [a, ...[g - SET, g + SET, m - ALLEY, m + ALLEY].sort((p, q) => p - q), b];
  const xs = spans(X0 - SET - BELT, X3 + SET + BELT, gx, -5),
    zs = spans(Z0 - SET, Z3 + SET, gz, 5);
  for (let i = 0; i < 6; i += 2) {
    add(`north${i / 2}`, xs[i], Z0 - SET - BELT, xs[i + 1], Z0 - SET, true);
    add(`south${i / 2}`, xs[i], Z3 + SET, xs[i + 1], Z3 + SET + BELT, true);
    add(`west${i / 2}`, X0 - SET - BELT, zs[i], X0 - SET, zs[i + 1], true);
    add(`east${i / 2}`, X3 + SET, zs[i], X3 + SET + BELT, zs[i + 1], true);
  }
  const DEEP = 34,
    GAP = 0.6,
    A = av[gateA],
    B = st[gateB];
  for (const sd of [-1, 1]) {
    const x = [gx + sd * SET, gx + sd * (SET + DEEP)].sort((p, q) => p - q),
      z = [gz + sd * SET, gz + sd * (SET + DEEP)].sort((p, q) => p - q),
      n = sd < 0 ? 'l' : 'r';
    if (Z0 - SET - BELT - GAP - (A.lo + 4) > 12) add(`gateN${n}`, x[0], A.lo + 4, x[1], Z0 - SET - BELT - GAP, true);
    if (A.hi - 4 - (Z3 + SET + BELT + GAP) > 12) add(`gateS${n}`, x[0], Z3 + SET + BELT + GAP, x[1], A.hi - 4, true);
    if (X0 - SET - BELT - GAP - (B.lo + 4) > 12) add(`gateW${n}`, B.lo + 4, z[0], X0 - SET - BELT - GAP, z[1], true);
    if (B.hi - 4 - (X3 + SET + BELT + GAP) > 12) add(`gateE${n}`, X3 + SET + BELT + GAP, z[0], B.hi - 4, z[1], true);
  }
  const near = (a, b) => Math.abs(a - b) < 0.01,
    over = (a, b, c, d) => Math.min(b, d) - Math.max(a, c) > 1;
  for (const b of BLOCKS) {
    b.faces = [];
    b.ends = [];
    b.corners = [];
    for (const r of ROADS) {
      const z = r.axis === 'z',
        [lo, hi, a, c] = z ? [b.z0, b.z1, b.x0, b.x1] : [b.x0, b.x1, b.z0, b.z1];
      if (over(lo, hi, r.lo - SET, r.hi + SET)) {
        if (near(a, r.at + SET)) b.faces.push({ side: z ? 'w' : 'n', road: r.id });
        if (near(c, r.at - SET)) b.faces.push({ side: z ? 'e' : 's', road: r.id });
      }
      if (!r.gated && a < r.at && c > r.at) {
        if (near(hi, r.lo - SET)) b.ends.push({ side: z ? 's' : 'e', road: r.id, x: z ? r.at : hi, z: z ? hi : r.at });
        if (near(lo, r.hi + SET)) b.ends.push({ side: z ? 'n' : 'w', road: r.id, x: z ? r.at : lo, z: z ? lo : r.at });
      }
    }
    for (const j of JUNCTIONS)
      for (const [x, ew] of [
        [b.x0, 'w'],
        [b.x1, 'e'],
      ])
        for (const [z, ns] of [
          [b.z0, 'n'],
          [b.z1, 's'],
        ])
          if (near(Math.abs(x - j.x), SET) && near(Math.abs(z - j.z), SET)) b.corners.push({ side: ns + ew, junction: j.id });
  }
  return { ROADS, JUNCTIONS, BLOCKS, road: id => ROADS.find(r => r.id === id) };
}

/** Signals: {ns, ew} each 'g' | 'y' | 'r' at time t. Avenues first, then streets, with a pause on red between them. */
export const CYCLE = 44;
export function phase(j, t) {
  const p = (((t + j.offset) % CYCLE) + CYCLE) % CYCLE,
    f = q => (q < 17 ? 'g' : q < 20 ? 'y' : 'r');
  return { ns: f(p), ew: f((p + CYCLE / 2) % CYCLE) };
}

/** Sky, haze and light of the whole area: the same fields as a district definition */
export const LOOK = {
  id: 'downtown',
  name: 'Downtown',
  jp: '都心',
  kind: 'street',
  sky: ['#c9604e', '#7d3a66', '#40275e', '#181a48', '#0a0c28'],
  amb: ['#575892', '#57394a'],
  fog: [0.0024, 1.35, 0.5],
};

/**
 * A layer to build into: own atlas and materials, geometry sorted into square cells so what is off screen is never drawn.
 * solid(x, z) and haze(x, z) return the Mesher of that cell (haze is additive light: cones, beams, halos).
 * lamp(x, y, z, {color, reach, power, down}) registers a light in the shared list; the dozen nearest the camera are lit.
 * Call finish() once everything is in. hide(x, z, far) then hides whole cells further away than far metres.
 */
export const CELL = 125;
export function makeLayer(lights, { atlas: size = 1024, seed = 1 } = {}) {
  const group = new THREE.Group(),
    atlas = new Atlas(size),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    maps = [new Map(), new Map()],
    cells = [];
  const cell = (m, x, z) => {
    const i = Math.floor(x / CELL),
      k = Math.floor(z / CELL),
      key = i * 1000 + k;
    if (!m.has(key)) m.set(key, Object.assign(new Chunks(1e9).at(0), { cx: (i + 0.5) * CELL, cz: (k + 0.5) * CELL }));
    return m.get(key);
  };
  return {
    group,
    atlas,
    mat,
    glow,
    lights,
    rand: rng(seed),
    solid: (x, z) => cell(maps[0], x, z),
    haze: (x, z) => cell(maps[1], x, z),
    lamp(x, y, z, { color = '#ffd79a', reach = 24, power = 1, down = 0 } = {}) {
      lights.push({ x, y, z, r: reach, c: lin(color).map(v => v * power * 2.2), down });
    },
    finish() {
      maps.forEach((m, q) =>
        m.forEach(b => {
          if (b.empty) return;
          const o = b.mesh(q ? glow : mat);
          o.renderOrder = q ? 10 : 0;
          cells.push([o, b.cx, b.cz]);
          group.add(o);
        }),
      );
    },
    hide(x, z, far) {
      for (const [o, cx, cz] of cells) o.visible = Math.max(Math.abs(cx - x), Math.abs(cz - z)) < far;
    },
  };
}
