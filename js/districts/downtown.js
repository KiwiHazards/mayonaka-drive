// Downtown (di 3): the street grid in the middle of the loop, and the dividers and signs of the tunnel forks.
// Plain first version, split by job so streets and city blocks can be replaced on their own:
// roads and crossings, tunnels, signals, buildings, lamps, forks. World x, z are the plan's x, y.
import { THREE, V3, Atlas, Mesher, nightMaterial, glowMaterial, lin, clamp, rng } from '../kit.js';
import { roadMaterial, buildRoad, buildTunnels, lampPosts, HALF, WALK, TUN } from '../road.js';
import { ROAD, ROADS, JUNCTIONS, DOWN, SWAP, FORK, quarter, signal, exits, exitName } from '../net.js';

const DEF = {
  kind: 'street',
  jp: '都心',
  road: 'City centre',
  startAt: 400,
  sky: ['#c9704f', '#8c3f62', '#482a60', '#1c2050', '#090d28'],
  amb: ['#5e5e98', '#604250'],
  fog: [0.0027, 1.35, 0.5],
  moon: [-0.5, 0.42, -0.76],
};
const CUT = WALK, // a crossing tile reaches this far from the crossing's centre
  FRONT = 12.4, // building fronts from a road's centre
  CURB = 0.16,
  ZEBRA = 14.4,
  FAR = 850, // nothing of a chunk beyond this is drawn
  AVE = [...new Set(JUNCTIONS.map(j => j.x))].sort((a, b) => a - b),
  STR = [...new Set(JUNCTIONS.map(j => j.z))].sort((a, b) => a - b),
  roads = ROADS.filter(r => r.di === DOWN);

/** Meshes by patch of town (between avenues and streets), for frustum culling */
function patches() {
  const map = new Map();
  const at = (x, z) => {
    const k = AVE.filter(a => a < x).length + 5 * STR.filter(a => a < z).length;
    if (!map.has(k)) map.set(k, { m: new Mesher(), g: new Mesher() });
    return map.get(k);
  };
  return { at, map };
}

// ---------------------------------------------------------------- roads and crossings
/** Join the pieces of a road into one mesh: one draw call each, and they are small */
function joined(group, mat) {
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  for (const o of group.children) {
    const g = o.geometry,
      base = pos.length / 3;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return new THREE.Mesh(g, mat);
}
function buildRoads(group) {
  return roads.map(R => {
    const zebras = R.cross.flatMap(c => [...(c.back ? [c.s - ZEBRA] : []), ...(c.on ? [c.s + ZEBRA] : [])]),
      mat = roadMaterial(DEF, R.path, zebras);
    if (R.path.open) mat.uniforms.uEnds.value.set(-1e4, 1e5); // never a tunnel
    const stretches = [];
    let a = 0;
    for (const c of R.cross) {
      if (c.s - CUT - a > 0.5) stretches.push([a, c.s - CUT]);
      a = c.s + CUT;
    }
    if (R.len - a > 0.5) stretches.push([a, R.len]);
    group.add(joined(buildRoad(DEF, R.path, mat, stretches), mat));
    return mat;
  });
}
/** Crossing tiles in the road's own material: uv is (metres from the centre line, metres along), so the shader picks asphalt or pavement */
function buildCrossings(group) {
  const m = new Mesher(),
    mat = roadMaterial(DEF, roads[0].path, []);
  mat.uniforms.uEnds.value.set(-1e4, 1e5);
  for (const J of JUNCTIONS) {
    const [av, st] = J.roads.map(q => ROAD[q.road].cross.find(c => c.j === J)),
      arm = { n: av.on, s: av.back, e: st.on, w: st.back };
    // points are [u, v, al, along]: u east and v south of the centre
    const tri = (sx, sz, y, a, b, c) => {
      const P = [a, b, c].map(p => [J.x + sx * p[0], J.z + sz * p[1], p[2], p[3]]),
        [p, q, r] = P;
      if ((q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) < 0) P.reverse();
      const i = P.map(([x, z, al, s]) => m.vert(x, y, z, 0, 1, 0, al, s));
      m.i.push(...i);
    };
    const quad = (sx, sz, y, a, b, c, d) => {
      tri(sx, sz, y, a, b, c);
      tri(sx, sz, y, a, c, d);
    };
    const road = (u0, v0, u1, v1, sx = 1, sz = 1) =>
      quad(sx, sz, 0, [u0, v0, 2.05, 10], [u1, v0, 2.15, 10], [u1, v1, 2.15, 10], [u0, v1, 2.05, 10]);
    const kerb = (sx, sz, u0, v0, u1, v1) => {
      const x0 = J.x + sx * u0,
        z0 = J.z + sz * v0,
        x1 = J.x + sx * u1,
        z1 = J.z + sz * v1,
        i = [
          [x0, 0, z0],
          [x1, 0, z1],
          [x1, CURB, z1],
          [x0, CURB, z0],
        ].map(([x, y, z], k) => m.vert(x, y, z, 0, 1, 0, HALF + 0.05, k < 2 ? 0 : 1));
      m.i.push(i[0], i[1], i[2], i[0], i[2], i[3], i[0], i[2], i[1], i[0], i[3], i[2]);
    };
    road(-HALF, -HALF, HALF, HALF);
    // the four sides: road where the arm goes on, pavement where it does not
    for (const [k, sx, sz, alongX] of [
      ['n', 1, -1, true],
      ['s', 1, 1, true],
      ['e', 1, 1, false],
      ['w', -1, 1, false],
    ]) {
      const put = (t, d) => (alongX ? [t, d] : [d, t]);
      if (arm[k]) road(...put(-HALF, HALF), ...put(HALF, CUT), sx, sz);
      else {
        const p = (t, d) => [...put(t, d), d, t];
        quad(sx, sz, CURB, p(-HALF, HALF), p(HALF, HALF), p(HALF, CUT), p(-HALF, CUT));
        kerb(sx, sz, ...put(-HALF, HALF), ...put(HALF, HALF));
      }
    }
    // the corners, rounded where both roads go on
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const ax = sx > 0 ? arm.e : arm.w,
          az = sz > 0 ? arm.s : arm.n;
        if (ax && az) {
          const r = 2.6,
            c = HALF + r,
            arc = Array.from({ length: 9 }, (_, i) => {
              const t = Math.PI + (i / 8) * (Math.PI / 2);
              return [c + Math.cos(t) * r, c + Math.sin(t) * r];
            });
          const flat = ([u, v]) => [u, v, 2.1, 10];
          for (let i = 0; i < 8; i++) tri(sx, sz, 0, flat([HALF, HALF]), flat(arc[i]), flat(arc[i + 1]));
          for (const [half, side] of [
            [arc.slice(0, 5), 1], // by the kerb that runs north to south
            [arc.slice(4).reverse(), 0],
          ]) {
            const edge = side ? [HALF, CUT] : [CUT, HALF],
              p = ([u, v], al) => [u, v, al, side ? v : u],
              out = p([CUT, CUT], CUT);
            tri(sx, sz, CURB, out, p(edge, HALF), p(half[0], HALF));
            for (let i = 0; i < 4; i++) tri(sx, sz, CURB, out, p(half[i], HALF), p(half[i + 1], HALF));
          }
          for (let i = 0; i < 8; i++) kerb(sx, sz, ...arc[i], ...arc[i + 1]);
          kerb(sx, sz, HALF, c, HALF, CUT);
          kerb(sx, sz, c, HALF, CUT, HALF);
        } else if (ax) {
          const p = (u, v) => [u, v, v, u];
          quad(sx, sz, CURB, p(HALF, HALF), p(CUT, HALF), p(CUT, CUT), p(HALF, CUT));
          kerb(sx, sz, HALF, HALF, CUT, HALF);
        } else if (az) {
          const p = (u, v) => [u, v, u, v];
          quad(sx, sz, CURB, p(HALF, HALF), p(CUT, HALF), p(CUT, CUT), p(HALF, CUT));
          kerb(sx, sz, HALF, HALF, HALF, CUT);
        } else {
          tri(sx, sz, CURB, [HALF, HALF, HALF, HALF], [HALF, CUT, CUT, HALF], [CUT, CUT, CUT, CUT]);
          tri(sx, sz, CURB, [HALF, HALF, HALF, HALF], [CUT, CUT, CUT, CUT], [CUT, HALF, CUT, HALF]);
        }
      }
  }
  group.add(m.mesh(mat));
  return mat;
}
/** Dark ground between and behind the buildings, level with the pavement and never under a road */
function buildGround(town) {
  const lines = (list, lo, hi) => [lo, ...list.flatMap(a => [a - CUT, a + CUT]), hi],
    xs = lines(AVE, -430, 410),
    zs = lines(STR, -410, 430),
    x0 = AVE[0] - CUT,
    x1 = AVE[3] + CUT,
    z0 = STR[0] - CUT,
    z1 = STR[3] + CUT,
    gate = { x: ROAD.hibiya.cross[0].j.x, z: ROAD.yasukuni.cross[0].j.z };
  const flat = (a, b, c, d) =>
    town
      .at((a + c) / 2, (b + d) / 2)
      .m.set('#201e2a')
      .quad([a, CURB, d], [c, CURB, d], [c, CURB, b], [a, CURB, b]);
  for (let i = 0; i + 1 < xs.length; i++)
    for (let k = 0; k + 1 < zs.length; k++) {
      const x = (xs[i] + xs[i + 1]) / 2,
        z = (zs[k] + zs[k + 1]) / 2,
        ave = AVE.some(a => Math.abs(x - a) < CUT && (a === gate.x || (z > z0 && z < z1))),
        str = STR.some(a => Math.abs(z - a) < CUT && (a === gate.z || (x > x0 && x < x1)));
      if (!ave && !str) flat(xs[i], zs[k], xs[i + 1], zs[k + 1]);
    }
  for (const sd of [-1, 1]) {
    const near = sd * CUT,
      far = sd * 45;
    for (const [a, b] of [
      [-492, -410],
      [430, 512],
    ])
      flat(gate.x + Math.min(near, far), a, gate.x + Math.max(near, far), b);
    for (const [a, b] of [
      [-512, -430],
      [410, 492],
    ])
      flat(a, gate.z + Math.min(near, far), b, gate.z + Math.max(near, far));
  }
}

// ---------------------------------------------------------------- tunnels
/** The same tunnels as the ring's at both ends of the two gated roads, one mesh per end */
function buildGates(group, mat, lights) {
  for (const R of roads.filter(r => r.gated)) {
    const ends = [new Mesher(), new Mesher()],
      chunks = { at: s => ends[s < R.len / 2 ? 0 : 1] },
      bin = new Mesher(); // no centre barrier downtown
    buildTunnels({ path: R.path, chunks, glows: chunks, lights, median: { at: () => bin } });
    for (const m of ends) group.add(m.mesh(mat));
  }
}

// ---------------------------------------------------------------- signals
const LAMP = { go: [0.02, 0.85, 0.7], amber: [1, 0.45, 0.02], stop: [1, 0.035, 0.03] },
  ORDER = ['go', 'amber', 'stop']; // as the driver sees them, left to right
function buildSignals(group, town) {
  const lenses = [];
  for (const J of JUNCTIONS) {
    if (!J.lights) continue;
    for (const q of J.roads) {
      const R = ROAD[q.road],
        c = R.cross.find(x => x.j === J),
        a = R.path.at(q.s).a;
      for (const d of [1, -1]) {
        if (!(d > 0 ? c.back : c.on)) continue; // nobody arrives along a missing arm
        const fx = d * Math.sin(a),
          fz = -d * Math.cos(a),
          rx = -fz,
          rz = fx, // the driver's right
          at = lat => [J.x + fx * 9.2 + rx * lat, J.z + fz * 9.2 + rz * lat],
          [px, pz] = at(-8.5),
          [hx, hz] = at(-4.3),
          m = town.at(px, pz).m,
          M = new THREE.Matrix4().makeRotationY(Math.atan2(-fx, -fz)).setPosition(hx, 5.75, hz);
        m.at(new THREE.Matrix4()).set('#565868', 0, 0.4).cyl(px, CURB, pz, 0.14, 0.11, 6, 8).bar([px, 6, pz], [hx, 6.05, hz], 0.1, 6);
        m.at(M).set('#2b2d38').box(0, -0.3, -0.14, 1.56, 0.6, 0.26, '');
        ORDER.forEach((state, i) => {
          m.set('#14151c').box((i - 1) * 0.48, 0.19, 0.08, 0.42, 0.06, 0.2, '');
          lenses.push({ J, axis: R.axis, state, p: V3((i - 1) * 0.48, 0, 0.06).applyMatrix4(M), ry: Math.atan2(-fx, -fz) });
        });
      }
    }
  }
  const disc = new THREE.CircleGeometry(0.17, 10),
    n = disc.attributes.position.count,
    fill = v => new THREE.Float32BufferAttribute(Array.from({ length: n }, () => v).flat(), v.length);
  disc.setAttribute('tint', fill([1, 1, 1]));
  disc.setAttribute('fx', fill([2.4, 0, 0, 0]));
  const mesh = new THREE.InstancedMesh(disc, nightMaterial(), lenses.length),
    col = new THREE.Color(),
    M = new THREE.Matrix4(),
    now = [];
  lenses.forEach((l, i) => mesh.setMatrixAt(i, M.makeRotationY(l.ry).setPosition(l.p)));
  mesh.frustumCulled = false;
  group.add(mesh);
  const update = t => {
    let changed = false;
    lenses.forEach((l, i) => {
      const on = signal(l.J, l.axis, t) === l.state;
      if (now[i] === on) return;
      now[i] = on;
      changed = true;
      mesh.setColorAt(i, col.setRGB(...LAMP[l.state].map(v => v * (on ? 1 : 0.035))));
    });
    if (changed) mesh.instanceColor.needsUpdate = true;
  };
  update(0);
  return update;
}

// ---------------------------------------------------------------- buildings
// Each quarter: heights, window style, walls, shop pictures, names on the signs and their colours.
const QUARTERS = {
  jimbocho: {
    h: [7, 15],
    w: [7, 11],
    styles: [0, 0, 4],
    walls: ['#4a342c', '#5a4434', '#3c302c', '#54392a'],
    shops: ['books', 'cafe', 'books'],
    names: ['古書 月見堂', '神保町古書街', '珈琲 琥珀亭', 'ジャズ喫茶 灯', '銀河書房', '弦巻楽器'],
    tall: ['古書', '珈琲', 'ジャズ', '神保町'],
    fg: ['#ffd58a', '#ffb060', '#f4ead0'],
    bg: ['#2a170c', '#14241c'],
    trim: ['#6a2a20', '#25463a', '#5a4020'],
    glow: '#ffac58',
  },
  akihabara: {
    h: [18, 40],
    w: [8, 13],
    styles: [1, 2, 3],
    walls: ['#353a52', '#2c3448', '#463c5c', '#3a4658'],
    shops: ['parts', 'arcade', 'parts'],
    names: ['星電社', '秋葉原電気街', '光波無線', '電子部品 ミナト', 'ゲーム天国', '家電のナナホシ'],
    tall: ['電機', '無線', 'ゲーム', '秋葉原', '部品', '星電社'],
    fg: ['#5cf2ff', '#ff5cc8', '#72ff9a', '#fff27a'],
    bg: ['#0c1030', '#220a28', '#062018'],
    trim: ['#2ad8e8', '#e840a8', '#48d878'],
    glow: '#58d8ff',
  },
  shimbashi: {
    h: [10, 24],
    w: [7, 12],
    styles: [0, 3, 1],
    walls: ['#4c2c28', '#3e2a2e', '#5a362a', '#342a34'],
    shops: ['grill', 'noren', 'grill'],
    names: ['焼鳥 とり政', '新橋駅前横丁', 'もつ焼 源八', '酒場 ひばり', '立ち飲み 三平', '麻雀 白雪'],
    tall: ['焼鳥', '酒場', '新橋', '麻雀', '居酒屋'],
    fg: ['#ff5a3c', '#ffd070', '#ffeed8'],
    bg: ['#24080a', '#1c1008'],
    trim: ['#7a1c18', '#3a2420', '#8a3a18'],
    glow: '#ff6a30',
  },
  ginza: {
    h: [18, 30],
    w: [13, 20],
    styles: [3, 2, 3],
    walls: ['#8a8078', '#7c7484', '#948672', '#6c6a78'],
    shops: ['display', 'jewel', 'display'],
    names: ['銀雪百貨店', '銀座通り', '時計宝飾 白鳥堂', '画廊 青磁', '洋装 花乃屋', '喫茶 ミモザ'],
    tall: ['銀座', '銀雪', '宝石', '時計', '画廊'],
    fg: ['#fff0c8', '#ffffff', '#ffd878'],
    bg: ['#181418', '#0e1626'],
    trim: ['#c8b080', '#d8d0c0', '#a89878'],
    glow: '#ffe0a8',
  },
};
/** Painted shop fronts, 3 m high and about 9 m wide, shared by the whole quarter */
function shopPictures(atlas) {
  const r = rng(31),
    one = list => list[(r() * list.length) | 0];
  const paint = fn =>
    atlas.draw(128, 40, (g, w, h) => {
      const box = (c, x, y, a, b) => {
        g.fillStyle = c;
        g.fillRect(x | 0, y | 0, Math.max(1, a | 0), Math.max(1, b | 0));
      };
      fn(box, w, h);
    });
  return {
    books: paint((box, w, h) => {
      box('#24150e', 0, 0, w, h);
      for (let x = 4; x < w - 8; x += 40) {
        box('#d89a50', x, 6, 34, 30);
        for (let y = 8; y < 34; y += 9) {
          for (let i = x + 2; i < x + 32; i += 3)
            box(one(['#7a2a22', '#2a4a3a', '#e8d8b0', '#38406a', '#8a5a28']), i, y + ((r() * 3) | 0), 2, 7);
          box('#3a2014', x, y + 7, 34, 2);
        }
      }
      box('#120a08', 0, 36, w, 4);
    }),
    cafe: paint((box, w, h) => {
      box('#3a1e16', 0, 0, w, h);
      for (let y = 0; y < h; y += 5) for (let x = (y % 10) / 2; x < w; x += 11) box('#4e2a1e', x, y, 9, 4);
      for (const x of [8, 76]) {
        box('#ffc878', x, 10, 42, 24);
        box('#6a3418', x, 26, 42, 8);
        for (let i = 6; i < 40; i += 12) {
          box('#fff4d0', x + i, 12, 3, 4);
          box('#2a1410', x + i - 1, 20, 6, 6);
        }
        box('#3a1e16', x + 20, 10, 2, 24);
      }
      box('#1a0c0a', 56, 10, 14, 30);
      box('#e89048', 59, 14, 8, 12);
    }),
    parts: paint((box, w, h) => {
      box('#d8f4ff', 0, 0, w, h);
      for (let y = 4; y < 34; y += 10) {
        for (let x = 3; x < w - 8; x += 10) {
          box(one(['#24304a', '#3a2a50', '#1c4048', '#c84878', '#2878a8']), x, y, 8, 8);
          box(one(['#7cf8ff', '#ff90d0', '#98ffb0', '#fff8a0']), x + 2, y + 2, 4, 3);
        }
        box('#6a7890', 0, y + 8, w, 2);
      }
      for (let x = 0; x < w; x += 32) box('#2a3048', x, 0, 2, h);
      box('#161c30', 0, 34, w, 6);
    }),
    arcade: paint((box, w, h) => {
      box('#160c2c', 0, 0, w, h);
      for (let x = 6; x < w - 16; x += 20) {
        box('#4a2a70', x, 12, 15, 28);
        box(one(['#40f0ff', '#ff48b8', '#60ff88']), x + 2, 15, 11, 10);
        box('#100820', x + 4, 18, 3, 3);
        box('#ffe860', x + 3, 29, 3, 2);
        box('#ff5050', x + 9, 29, 3, 2);
      }
      for (let x = 2; x < w; x += 6) box(x % 12 < 6 ? '#ffd840' : '#ff60c0', x, 3, 3, 3);
    }),
    grill: paint((box, w, h) => {
      box('#4a241c', 0, 0, w, h);
      for (let y = 0; y < h; y += 4) for (let x = y % 8; x < w; x += 9) box('#5e2e22', x, y, 7, 3);
      for (const x of [6, 68]) {
        box('#ff9a48', x, 14, 54, 26);
        for (let i = 2; i < 52; i++) box('#ff9a48', x + i, 14 - Math.sqrt(1 - ((i - 27) / 26) ** 2 || 0) * 10, 1, 11);
        box('#ffd088', x + 8, 12, 38, 10);
        box('#3a1410', x, 30, 54, 10);
        for (let i = 6; i < 50; i += 13) {
          box('#2a0e0c', x + i, 23, 8, 9);
          box('#2a0e0c', x + i + 2, 19, 4, 4);
        }
      }
    }),
    noren: paint((box, w, h) => {
      box('#2c1a14', 0, 0, w, h);
      for (let x = 6; x < w - 30; x += 42) {
        box('#ffb060', x, 8, 32, 32);
        for (let i = 0; i < 32; i += 8) box('#9a1c18', x + i, 8, 7, 14);
        box('#ffe8c0', x + 12, 11, 7, 7);
        box('#5a3020', x, 8, 2, 32);
        box('#5a3020', x + 30, 8, 2, 32);
      }
    }),
    display: paint((box, w, h) => {
      box('#b8a888', 0, 0, w, h);
      for (let x = 4; x < w - 26; x += 31) {
        box('#fff2d0', x, 4, 27, 32);
        for (const i of [6, 17]) {
          box('#4a3848', x + i, 10, 4, 5);
          box(one(['#a83848', '#384878', '#2c5048', '#282028']), x + i - 2, 15, 8, 13);
          box('#4a3848', x + i, 28, 1, 6);
          box('#4a3848', x + i + 3, 28, 1, 6);
        }
        box('#c8a868', x, 34, 27, 3);
      }
    }),
    jewel: paint((box, w, h) => {
      box('#cabb98', 0, 0, w, h);
      for (let x = 5; x < w - 20; x += 25) {
        box('#141c38', x, 6, 20, 30);
        box('#e8d8a8', x + 3, 22, 14, 2);
        for (let i = 0; i < 9; i++) box(one(['#ffffff', '#ffe890', '#a8e0ff']), x + 3 + r() * 13, 10 + r() * 22, 1.5, 1.5);
      }
    }),
  };
}
function buildCity(town, atlas, lights) {
  const pictures = shopPictures(atlas),
    r = rng(1986),
    one = list => list[(r() * list.length) | 0],
    between = ([a, b]) => a + r() * (b - a);
  const spill = (p, color, power = 0.55, reach = 15, y = 3.4) =>
    lights.push({ x: p.x, y, z: p.z, r: reach, c: lin(color).map(v => v * power * 2.2), down: 0 });
  let count = 0;
  /** One building. x, z: middle of its front at the pavement; (nx, nz): which way the front faces */
  function house(x, z, nx, nz, w, d, corner, hMin = 0) {
    const Q = QUARTERS[quarter(x - (nx * d) / 2, z - (nz * d) / 2).id],
      { m } = town.at(x, z),
      M = new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x, 0, z),
      h = Math.max(hMin, between(Q.h)),
      style = one(Q.styles),
      seed = r(),
      trim = one(Q.trim);
    m.at(M).building(0, CURB, -d / 2, w - 0.12, h, d, { wall: one(Q.walls), style, seed, cw: style === 3 ? 2.2 : 3, skip: 'd' });
    // ground floor: painted shop bays on the front, plain lit ones round a corner
    const front = (turn, ox, oz, width) => {
      m.move(ox, 0, oz, turn);
      const n = Math.max(1, Math.round(width / 9)),
        bw = (width - 0.5) / n;
      for (let i = 0; i < n; i++) {
        const a = -width / 2 + 0.25 + i * bw,
          pic = pictures[one(Q.shops)];
        m.set('#ffffff', 0.95, 0, 1).quad([a, CURB, 0.16], [a + bw, CURB, 0.16], [a + bw, 3.2, 0.16], [a, 3.2, 0.16], pic.uv);
        m.set('#2a2430').box(a, CURB, 0.16, 0.28, 3.1, 0.24);
      }
      m.set(trim, 0.12).box(0, 3.22, 0.36, width - 0.3, 0.24, 0.75, '');
      const board = atlas.sign(one(Q.names), { fg: one(Q.fg), bg: one(Q.bg) });
      const bh = Math.min(1.15, ((width - 1.2) * board.h) / board.w);
      m.set('#ffffff', 1.1, 0, 1).sign(board, 0, 3.55, 0.2, (bh * board.w) / board.h, bh);
      m.pop();
    };
    front(0, 0, 0, w - 0.12);
    if (corner) front((corner * Math.PI) / 2, corner * (w / 2 - 0.05), -d / 2, d);
    // a sign standing out from the wall, read from both directions
    if (r() < (Q === QUARTERS.akihabara ? 0.95 : 0.55)) {
      const s = atlas.sign(one(Q.tall), { fg: one(Q.fg), bg: one(Q.bg), vertical: true }),
        sh = Math.min(h - 5, between([3.5, 8])),
        sw = (sh * s.w) / s.h;
      m.move((r() < 0.5 ? -1 : 1) * (w / 2 - 0.7), 0, sw / 2 + 0.15, Math.PI / 2);
      m.set('#ffffff', 1.3, 0, 1).sign(s, 0, 4.9, 0.09, sw, sh);
      m.move(0, 0, 0, Math.PI).sign(s, 0, 4.9, 0.09, sw, sh).pop();
      m.set('#2a2834')
        .box(0, 4.8, 0, sw + 0.1, sh + 0.2, 0.06, '')
        .pop();
    }
    if (Q === QUARTERS.akihabara) {
      const col = one(Q.fg);
      for (const sx of [-1, 1]) m.set(col, 2.4).box(sx * (w / 2 - 0.16), 3.6, 0.04, 0.1, h - 3.4, 0.08, '');
      if (h > 24) m.set('#ffffff', 1.7, 0, 1).sign(atlas.sign(one(Q.names), { fg: one(Q.fg), bg: one(Q.bg) }), 0, h - 3, 0.2, w - 1.4);
    } else if (Q === QUARTERS.shimbashi) {
      for (let i = -w / 2 + 1; i < w / 2 - 0.5; i += 1.5)
        m.set('#ff3a1c', 1.9).cyl(i, 2.5, 0.72, 0.17, 0.23, 0.26, 7, false).cyl(i, 2.76, 0.72, 0.23, 0.17, 0.26, 7, false);
    } else if (Q === QUARTERS.ginza) {
      for (const y of [7.2, h + CURB + 0.55]) m.set('#ffe2a8', 1.5).box(0, y, 0.12, w - 0.3, 0.14, 0.16, '');
    } else m.set('#6a4a32').box(0, 7, 0.2, w - 0.4, 0.3, 0.42, '');
    // something on the roof
    m.set('#34323e')
      .box(between([-w / 4, w / 4]), h + CURB, -between([2, d - 2]), 2.2, 1.1, 1.8)
      .set('#56545f', 0, 0.3)
      .cyl(between([-w / 4, w / 4]), h + CURB + 0.7, -between([2, d - 2]), 0.9, 0.9, 1.7, 8);
    if (r() < 0.3) {
      m.set('#56545f').cyl(0, h + CURB, -d / 2, 0.07, 0.05, 6, 5, false);
      m.set('#ff3030', 3, 0, 4, r()).box(0, h + CURB + 6, -d / 2, 0.22, 0.22, 0.22, '');
    }
    if (count++ % 3 === 0) spill(V3(0, 0, 1.6).applyMatrix4(M), count % 2 ? Q.glow : one(Q.fg));
  }
  /** A row of fronts from a to b along x (axis 'x', at z = at) or along z (at x = at), facing (nx, nz). ends: corner buildings get a second front */
  function row(axis, at, a, b, nx, nz, d, ends = false, hMin = 0) {
    const along = axis === 'x';
    for (let u = a; u < b - 1; ) {
      const mid = along ? [u, at] : [at, u],
        Q = QUARTERS[quarter(mid[0] - nx * 3, mid[1] - nz * 3).id];
      let w = between(Q.w);
      if (b - u - w < Q.w[0]) w = b - u;
      const c = u + w / 2,
        x = along ? c : at,
        z = along ? at : c,
        // local +x of a front is (nz, -nx): which side of this house is the end of the row
        side = along ? nz : -nx,
        corner = ends ? (u === a ? -side : u + w >= b - 0.01 ? side : 0) : 0;
      house(x, z, nx, nz, w, d, corner, hMin);
      u += w;
    }
  }
  const D = 18;
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 3; k++) {
      const x0 = AVE[i] + FRONT,
        x1 = AVE[i + 1] - FRONT,
        z0 = STR[k] + FRONT,
        z1 = STR[k + 1] - FRONT,
        clock = i === 2 && k === 2; // the corner of Ginza 4-chome
      row('x', z0, clock ? x0 + 14 : x0, x1, 0, -1, D, true);
      row('x', z1, x0, x1, 0, 1, D, true);
      row('z', x0, z0 + (clock ? 18 : D), z1 - D, -1, 0, D);
      row('z', x1, z0 + D, z1 - D, 1, 0, D);
      // towers inside the block, seen over the roofs
      const q = quarter((x0 + x1) / 2, (z0 + z1) / 2).id;
      for (let n = 0; n < 4; n++) {
        const x = x0 + 40 + r() * (x1 - x0 - 80),
          z = z0 + 40 + r() * (z1 - z0 - 80),
          h = q === 'jimbocho' ? 12 + r() * 16 : 30 + r() * 38;
        town
          .at(x, z)
          .m.at(new THREE.Matrix4())
          .building(x, CURB, z, 16 + r() * 14, h, 16 + r() * 14, { wall: '#2e2a40', style: (r() * 4) | 0, seed: r() });
      }
    }
  // round the outside: every street that ends, ends on one of these
  const W = AVE[0] - FRONT,
    E = AVE[3] + FRONT,
    N = STR[0] - FRONT,
    S = STR[3] + FRONT,
    hx = ROAD.hibiya.cross[0].j.x,
    yz = ROAD.yasukuni.cross[0].j.z;
  for (const [at, nz] of [
    [N, 1],
    [S, -1],
  ]) {
    row('x', at, W - 36, hx - FRONT, 0, nz, 22, false, 12);
    row('x', at, hx + FRONT, E + 36, 0, nz, 22, false, 12);
  }
  for (const [at, nx] of [
    [W, 1],
    [E, -1],
  ]) {
    row('z', at, N, yz - FRONT, nx, 0, 22, false, 12);
    row('z', at, yz + FRONT, S, nx, 0, 22, false, 12);
  }
  // and along the way out to the four tunnel mouths, stopping short of them
  const mouth = (R, s) => R.path.at(s);
  for (const sd of [-1, 1]) {
    const H = ROAD.hibiya,
      Y = ROAD.yasukuni;
    row('z', hx + sd * FRONT, mouth(H, H.len - TUN).z + 4, N - 22.5, -sd, 0, 18);
    row('z', hx + sd * FRONT, S + 22.5, mouth(H, TUN).z - 4, -sd, 0, 18);
    row('x', yz + sd * FRONT, mouth(Y, TUN).x + 4, W - 22.5, 0, -sd, 18);
    row('x', yz + sd * FRONT, E + 22.5, mouth(Y, Y.len - TUN).x - 4, 0, -sd, 18);
  }
  // Ginza's clock tower
  const cx = AVE[2] + FRONT + 7,
    cz = STR[2] + FRONT + 9, // its face on the building line
    { m } = town.at(cx, cz);
  m.at(new THREE.Matrix4().setPosition(cx, 0, cz)).building(0, CURB, 0, 14, 22, 18, { wall: '#a89c88', style: 3, seed: 0.3, cw: 2.4 });
  m.set('#b4a790')
    .box(0, 22, 0, 8, 8, 8, '')
    .set('#ffe2a8', 1.6)
    .box(0, 30, 0, 8.6, 0.3, 8.6, '')
    .set('#5a7868', 0, 0.3)
    .cyl(0, 30.3, 0, 4.4, 0.2, 5, 4, false);
  for (let i = 0; i < 4; i++) {
    m.move(0, 0, 0, (i * Math.PI) / 2);
    m.set('#fff4d8', 1.5);
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2,
        b = ((k + 1) / 20) * Math.PI * 2;
      m.tri([0, 26, 4.14], [Math.cos(a) * 2.6, 26 + Math.sin(a) * 2.6, 4.14], [Math.cos(b) * 2.6, 26 + Math.sin(b) * 2.6, 4.14]);
    }
    m.set('#201c24').bar([0, 26, 4.22], [0, 28.1, 4.22], 0.18).bar([0, 26, 4.22], [1.4, 26.7, 4.22], 0.24);
    m.set('#ffffff', 1.7, 0, 1).sign(atlas.sign('銀座時計台', { fg: '#ffe8b0', bg: '#141018' }), 0, 22.6, 4.16, 6);
    m.pop();
  }
  spill(V3(cx - 9, 0, cz - 9), '#ffe4b0', 1, 24, 8);
  // far skyline, clear of every road and tunnel
  const points = roads.flatMap(R => Array.from({ length: Math.floor(R.len / 8) + 1 }, (_, i) => R.path.at(i * 8)));
  for (let a = 0; a < 90; a++) {
    const t = (a / 90) * Math.PI * 2,
      k = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))),
      far = 455 + r() * 130,
      x = Math.cos(t) * k * far,
      z = 10 + Math.sin(t) * k * far;
    if (points.some(p => Math.hypot(p.x - x, p.z - z) < 62)) continue;
    const h = 28 + r() * 62,
      { m } = town.at(x, z);
    m.at(new THREE.Matrix4()).building(x, 0, z, 18 + r() * 22, h, 18 + r() * 22, {
      wall: '#282438',
      style: (r() * 4) | 0,
      seed: r(),
      bright: 1.2,
    });
    m.set('#ff3030', 3, 0, 4, r()).box(x, h + 0.8, z, 0.8, 0.8, 0.8, '');
  }
}

// ---------------------------------------------------------------- lamps
const LAMPS = { jimbocho: '#ffc27a', akihabara: '#cfe2ff', shimbashi: '#ffae5c', ginza: '#ffe6b4' };
/** Posts along every road, from crossing to crossing and out to the tunnel mouths: none in a crossing or a portal */
function buildLamps(town, lights) {
  for (const R of roads) {
    const marks = R.cross.map(c => c.s),
      spans = marks.slice(1).map((b, i) => [marks[i] + 16, b - 16]);
    if (R.gated) spans.push([TUN + 16, marks[0] - 16], [marks.at(-1) + 16, R.len - TUN - 16]);
    for (const [from, to] of spans) {
      if (to - from < 8) continue;
      const p = R.path.at((from + to) / 2),
        cell = key => ({
          at: s => {
            const q = R.path.at(s);
            return town.at(q.x, q.z)[key];
          },
        }),
        n = Math.ceil((to - from) / 30);
      lampPosts(
        { path: R.path, chunks: cell('m'), glows: cell('g'), lights },
        { from, to: to + 0.1, gap: (to - from) / n, color: LAMPS[quarter(p.x, p.z).id], power: 0.85 },
      );
    }
  }
}
/** A coarse grid of the lamps: near(x, z, r) gives those within r metres. The array is reused. */
function lampGrid(lights, size = 50) {
  const cells = new Map(),
    key = (i, k) => i * 4096 + k,
    out = [];
  for (const l of lights) {
    const k = key(Math.floor(l.x / size), Math.floor(l.z / size));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(l);
  }
  return (x, z, r) => {
    out.length = 0;
    for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++)
      for (let k = Math.floor((z - r) / size); k <= Math.floor((z + r) / size); k++)
        for (const l of cells.get(key(i, k)) || []) if ((l.x - x) ** 2 + (l.z - z) ** 2 < r * r) out.push(l);
    return out;
  };
}

// ---------------------------------------------------------------- the whole of downtown
export default function buildDowntown() {
  const group = new THREE.Group(),
    mid = new THREE.Group(),
    atlas = new Atlas(2048),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    lights = [],
    town = patches();
  group.add(mid);
  const rms = buildRoads(group);
  rms.push(buildCrossings(group));
  buildGround(town);
  buildGates(group, mat, lights);
  buildCity(town, atlas, lights);
  buildLamps(town, lights);
  const signals = buildSignals(group, town),
    chunks = [];
  for (const { m, g } of town.map.values())
    for (const [mesher, material, order] of [
      [m, mat, 0],
      [g, glow, 10],
    ])
      if (!mesher.empty) {
        const o = mesher.mesh(material);
        o.renderOrder = order;
        group.add(o);
        chunks.push(o);
      }
  const live = {
    update(dt, t, info) {
      signals(t);
      if (info?.cam)
        for (const o of chunks) {
          const b = o.geometry.boundingSphere;
          o.visible = b.center.distanceTo(info.cam.position) - b.radius < FAR;
        }
    },
  };
  return {
    mid,
    def: DEF,
    path: ROAD.hibiya.path,
    group,
    rm: rms[0],
    rms,
    lights,
    near: lampGrid(lights),
    live,
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat,
  };
}

// ---------------------------------------------------------------- forks
/** A board 184 x 40: each destination with its arrow. list: one or two of {name, jp}, the branch (kerb lane) second */
function board(atlas, list) {
  return atlas.draw(184, 40, (g, w, h) => {
    g.fillStyle = '#e8f4ee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b5a3c';
    g.fillRect(2, 2, w - 4, h - 4);
    const arrow = (x, turn) => {
      g.save();
      g.translate(x, 20);
      g.rotate(turn);
      g.fillStyle = '#ffffff';
      g.beginPath();
      for (const [a, b] of [
        [0, -13],
        [8, -3],
        [3, -3],
        [3, 12],
        [-3, 12],
        [-3, -3],
        [-8, -3],
      ])
        g.lineTo(a, b);
      g.fill();
      g.restore();
    };
    const name = (d, x, width) => {
      Atlas.text(g, d.jp, x + Math.round((width - Atlas.measure(d.jp, 16)) / 2), 4, '#ffffff', 16);
      Atlas.text(g, d.name, x + Math.round((width - Atlas.measure(d.name, 12)) / 2), 23, '#ffffff', 12);
    };
    if (list.length < 2) {
      arrow(30, 0);
      name(list[0], 44, 110);
    } else {
      // the viewer's left is the kerb lane, which takes the branch
      arrow(12, -0.7);
      name(list[1], 20, 70);
      g.fillStyle = '#e8f4ee';
      g.fillRect(91, 5, 2, h - 10);
      name(list[0], 94, 70);
      arrow(173, 0);
    }
  });
}
/** Dividers and overhead signs in the tunnels at both ends of every road that has them. show(road) shows one road's, show(null) none. */
export function buildForks() {
  const group = new THREE.Group(),
    atlas = new Atlas(1024),
    mat = nightMaterial({ map: atlas.tex }),
    boards = {},
    sets = {};
  const signFor = ids => (boards[ids] ||= board(atlas, ids.map(exitName)));
  for (const R of ROADS) {
    if (R.path.open) continue;
    const set = (sets[R.id] = new THREE.Group());
    set.visible = false;
    group.add(set);
    for (const [c, dir] of [
      [SWAP, -1],
      [R.len - SWAP, 1],
    ]) {
      const m = new Mesher();
      for (const lat of [-FORK.lat, FORK.lat]) {
        for (let u = -FORK.half; u < FORK.half; u += 2) {
          m.at(R.path.frame(c + u + 1, lat, 0))
            .set('#77707c', 0, 0.2)
            .box(0, 0, 0, FORK.wide, 0.3, 2.02)
            .set('#ffc23c', 1.7)
            .box(0, 0.3, 0, 0.3, 0.06, 1.1);
        }
        for (const u of [-FORK.half, FORK.half]) {
          m.at(R.path.frame(c + u, lat, 0));
          for (let i = 0; i < 3; i++)
            m.set(i % 2 ? '#20181c' : '#ffc23c', i % 2 ? 0 : 1.6).box(0, i * 0.24, 0, FORK.wide + 0.04, 0.24, 0.4);
        }
      }
      // one gantry 50 m each side of the swap point. Every tunnel has both, with the same plain backs, so the swap stays unseen.
      // Only the face a driver can still act on carries names.
      for (const k of [-1, 1]) {
        const lat = k * 3.5;
        m.at(R.path.frame(c + k * 50, lat, 0, k > 0 ? Math.PI : 0));
        // a plain back facing the other way, and nothing behind the face: two surfaces so close would flicker at a distance
        m.set('#1c3a30').quad([2.7, 4.95, -0.05], [-2.7, 4.95, -0.05], [-2.7, 6.21, -0.05], [2.7, 6.21, -0.05]);
        m.set('#55525c', 0, 0.3);
        for (const x of [-2.2, 2.2]) m.box(x, 6.2, -0.02, 0.09, 0.45, 0.06, '');
        if (k === -dir) m.set('#ffffff', 1.15, 0, 1).sign(signFor(exits(R.id, dir)), 0, 5.02, 0.05, 5.4);
        else m.set('#1c3a30').quad([-2.7, 4.95, 0.05], [2.7, 4.95, 0.05], [2.7, 6.21, 0.05], [-2.7, 6.21, 0.05]);
      }
      set.add(m.mesh(mat));
    }
  }
  return {
    group,
    show(road) {
      for (const [id, set] of Object.entries(sets)) set.visible = id === road;
    },
  };
}
