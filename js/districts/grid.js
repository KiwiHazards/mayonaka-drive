// Downtown as its builders see it: the roads and junctions of js/net.js in world metres, the building plots between them,
// and the drawing helpers the builders share. North is -z. Roads, names and signal times belong to net.js: change them there.
import { THREE, Mesher, Atlas, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { WALK } from '../road.js';
import { ROADS as NET, JUNCTIONS as CROSSINGS, DOWN, quarter, signal } from '../net.js';
import { hill } from '../hills.js';

export const SET = WALK + 0.2; // building fronts stand this far from a road's centre
export const BOX = 7.6; // half width of a junction box
const sorted = k => [...new Set(CROSSINGS.map(j => j[k]))].sort((p, q) => p - q);
export const XS = sorted('x'), // avenues, west to east
  ZS = sorted('z'); // streets, north to south
export const QUARTERS = {
  jimbocho: { id: 'jimbocho', name: 'Jimbocho', jp: '神保町', lamp: '#ffc27a' },
  akihabara: { id: 'akihabara', name: 'Akihabara', jp: '秋葉原', lamp: '#bfe6ff' },
  shimbashi: { id: 'shimbashi', name: 'Shimbashi', jp: '新橋', lamp: '#ff9a4a' },
  ginza: { id: 'ginza', name: 'Ginza', jp: '銀座', lamp: '#fff0d0' },
};
export const quarterAt = (x, z) => quarter(x, z).id;

const OUT = 110; // open air between the outermost crossing and the tunnel mouth on the two gated roads

/**
 * ROADS      {id, name, jp, axis 'z' (avenue, s grows northward) | 'x' (street, s grows eastward), at, lo, hi, gated, path, sOf(x, z)}
 *            lo..hi is the open-air extent in world metres along the axis
 * JUNCTIONS  {id, name, jp, n, x, z, av, st, arms: {n, e, s, w}, lights (has signals), quarter, roads: [{road, s}]}
 * BLOCKS     {id, x0, z0, x1, z1, quarter, edge, faces: [{side, road}], corners: [{side: 'ne' ..., junction}], ends: [{side, road, x, z}]}
 *            faces: sides that stand along a road; ends: where a road stops against this block, so a long view ends on it
 */
export function makeGrid() {
  const X0 = XS[0],
    X3 = XS[3],
    Z0 = ZS[0],
    Z3 = ZS[3];
  const ROADS = NET.filter(r => r.di === DOWN && !r.ramp).map(r => {
      const z = r.axis === 0,
        c = r.cross[0],
        o = r.gated ? OUT : 0;
      return {
        id: r.id,
        name: r.name,
        jp: r.jp,
        axis: z ? 'z' : 'x',
        at: z ? c.j.x : c.j.z,
        lo: (z ? Z0 : X0) - o,
        hi: (z ? Z3 : X3) + o,
        gated: r.gated,
        path: r.path,
        sOf: (x, y) => c.s + (z ? c.j.z - y : x - c.j.x),
      };
    }),
    byId = Object.fromEntries(ROADS.map(r => [r.id, r])),
    av = ROADS.filter(r => r.axis === 'z').sort((p, q) => p.at - q.at),
    st = ROADS.filter(r => r.axis === 'x').sort((p, q) => p.at - q.at),
    gateA = av.findIndex(r => r.gated),
    gateB = st.findIndex(r => r.gated);
  const JUNCTIONS = CROSSINGS.map(j => {
    const [A, B] = j.roads.map(q => byId[q.road]);
    return {
      id: j.id,
      name: j.name,
      jp: j.jp,
      n: j.n,
      x: j.x,
      z: j.z,
      av: A,
      st: B,
      arms: { n: A.lo < j.z - 1, s: A.hi > j.z + 1, w: B.lo < j.x - 1, e: B.hi > j.x + 1 },
      lights: j.lights,
      quarter: quarterAt(j.x, j.z),
      roads: j.roads,
    };
  });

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
  return { ROADS, JUNCTIONS, BLOCKS, road: id => byId[id] };
}

/** Signals as lamps: {ns, ew} each 'g' | 'y' | 'r' at time t, from signal() in net.js */
const LAMP = { go: 'g', amber: 'y', stop: 'r' };
export const phase = (j, t) => ({ ns: LAMP[signal(j, 0, t)], ew: LAMP[signal(j, 1, t)] });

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
 * Call finish() once everything is in. Then hide(cam.position) each frame drops the cells that cannot be seen.
 */
export const CELL = 125;
const Y_LOW = 2.6, // what stands on the pavement in front of a house: up to here
  FORE = 0.3; // and from this far out
/**
 * A Mesher for things drawn as if the city were level: every point goes up or down with the ground (js/hills.js). With world metres,
 * and for all of the street (`soft`), each point by itself, so rails and wires follow the slope and posts stay upright. A house keeps
 * its shape and stands on the ground at one height, given by stand() or that of its own place; only what it puts out on the pavement follows the slope.
 */
export class Lifted extends Mesher {
  constructor(soft) {
    super();
    this.soft = soft;
    this.up = null; // metres for everything, or null: each point by itself
    this.x = this.z = this.ox = this.oz = 0; // where the house stands and which way it looks
  }
  at(matrix) {
    if (matrix === this.M) return this;
    super.at(matrix);
    const e = matrix.elements;
    this.x = e[12];
    this.z = e[14];
    this.ox = e[8];
    this.oz = e[10];
    this.up = this.soft || (!e[12] && !e[14]) ? null : hill(e[12], e[14]);
    return this;
  }
  stand(up) {
    this.up = up;
    return this;
  }
  vert(...a) {
    const n = super.vert(...a),
      { p } = this,
      i = n * 3,
      x = p[i],
      z = p[i + 2],
      own = this.up === null || (p[i + 1] < Y_LOW && (x - this.x) * this.ox + (z - this.z) * this.oz > FORE);
    p[i + 1] += own ? hill(x, z) : this.up;
    return n;
  }
}
const HAZE = CELL * 2; // few triangles: bigger cells save draw calls
const SIDE = 190; // tools/hide.mjs proves nothing visible is lost
export function makeLayer(lights, { atlas: size = 1024, seed = 1, soft = false } = {}) {
  const group = new THREE.Group(),
    atlas = new Atlas(size, { bold: true }),
    mat = nightMaterial({ map: atlas.tex, town: true }),
    glow = glowMaterial(),
    maps = [new Map(), new Map()],
    cells = [];
  const cell = (m, x, z, size = CELL) => {
    const i = Math.floor(x / size),
      k = Math.floor(z / size),
      key = i * 1000 + k;
    if (!m.has(key)) m.set(key, Object.assign(new Lifted(soft), { cx: (i + 0.5) * size, cz: (k + 0.5) * size }));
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
    haze: (x, z) => cell(maps[1], x, z, HAZE),
    lamp(x, y, z, { color = '#ffd79a', reach = 24, power = 1, down = 0 } = {}) {
      lights.push({ x, y: y + hill(x, z), z, r: reach, c: lin(color).map(v => v * power * 2.2), down });
    },
    finish() {
      maps.forEach((m, q) =>
        m.forEach(b => {
          if (b.empty) return;
          const o = b.mesh(q ? glow : mat);
          o.renderOrder = q ? 10 : 0;
          cells.push([o, b.cx, b.cz, q ? (HAZE - CELL) / 2 : 0]);
          group.add(o);
        }),
      );
    },
    hide({ x, y, z }, far = 640, side = SIDE) {
      // from street level the buildings beside you hide everything that is far off and not along one of the two
      // roads' directions; from up on the hill one looks over the roofs a little further
      const up = hill(x, z),
        wide = side + 14 * Math.max(0, up),
        low = y - up < 9 && x > XS[0] - SET && x < XS[3] + SET && z > ZS[0] - SET && z < ZS[3] + SET;
      for (const [o, cx, cz, more] of cells) {
        const a = Math.abs(cx - x),
          b = Math.abs(cz - z);
        o.visible = Math.max(a, b) < far + more && !(low && Math.min(a, b) > wide + more);
      }
    },
  };
}
