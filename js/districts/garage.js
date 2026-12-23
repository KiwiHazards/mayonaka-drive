// Hoshimi Parking (di 5): the way in from the street, a round ramp of five floors open to the city, the parking floors on its north side
// and the roof. Its line, width and height come from js/garageroad.js. The city round it is a backdrop: nobody can go there.
import { THREE, Atlas, Chunks, V3, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { light, roadMaterial } from '../road.js';
import { path, half, ground, stay, CORE, FLOORS, HALF, IN, PLACE, R, TOP } from '../garageroad.js';
import { car } from './quarters/shops.js';
import { lowCar } from '../crowd.js';

const DEF = {
  id: 'garage',
  name: 'Hoshimi Parking',
  jp: '星見パーキング',
  road: 'Hoshimi Parking',
  kind: 'express',
  sky: ['#7a3350', '#4a2a5c', '#231d50', '#10123c', '#070820'],
  amb: ['#5a5f9a', '#4a3446'],
  fog: [0.0011, 1.2, 0.8],
  moon: [0.42, 0.42, -0.8],
};
const g = x => x.toFixed(1),
  OUT = PLACE.spiral[1],
  SLAB = 0.42, // thickness of a floor
  CEIL = path.y(OUT - 2 * Math.PI * R) - path.y(OUT - 4 * Math.PI * R) - SLAB, // from one floor up to the next
  { sin, cos, PI } = Math;
/** Underside of the floor above, over the road at s: lower near the end, where the way out to the level roof crosses over */
const ceil = s => Math.min(CEIL, path.y(s + 2 * PI * R) - path.y(s) - SLAB);
/** One colour for every floor, so you always know how high you are */
export const HUE = ['#ff6fa8', '#ffb04a', '#58e0c0', '#6aa8ff', '#b88cff', '#ff6fa8'];
const floorOf = s => Math.max(0, Math.min(FLOORS, Math.floor((s - IN) / (2 * PI * R) + 1e-6)));

// painted concrete: a lane polished by tyres with years of black arcs over it, yellow and black along the edges, joints every eight metres.
// Round the ramp the coat of paint has the colour of its floor. On the roof: asphalt with parking bays
const [r0, r1] = PLACE.roof,
  hue = HUE.slice(0, FLOORS)
    .map((c, i) => `coat=mix(coat,vec3(${lin(c).map(v => v.toFixed(3))}),step(${g(IN + i * 2 * PI * R)},s));`)
    .join(' ');
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=0., paint=0.; vec3 pc=vec3(.6,.58,.52); float roof=smoothstep(${g(r0)},${g(r0 + 1)},s), ramp=smoothstep(${g(IN - 10)},${g(IN - 9)},s)*(1.-smoothstep(${g(OUT + 6)},${g(OUT + 7)},s));
      vec3 con=vec3(.2,.192,.2)*(.72+.4*n2+.25*(n3-.5)); vec3 coat=vec3(.3); ${hue}
      con=mix(con,mix(vec3(.14,.13,.15),coat*.3,.55)*(.75+.4*n2),ramp*step(al,w-1.)*smoothstep(.18,.34,n1+.25*n2));
      float a1=vnoise(vec2(s*.05,lat*1.9+sin(s*.11)*1.4)),a2=vnoise(vec2(s*.09+40.,lat*3.1-sin(s*.07)*2.)); con*=1.-(.55*smoothstep(.56,.72,a1)+.4*smoothstep(.6,.74,a2))*ramp*step(al,w-.3);
      con*=1.-.55*band(mod(s,8.),4.,.03)*(1.-roof); con*=1.-.3*smoothstep(.62,.8,vnoise(vP.xz*.5+7.)*.7+n2*.3);
      alb=mix(con,alb*1.7,roof);
      float edge=band(al,w-.42,.2)*(1.-roof); paint=edge; pc=mix(vec3(.02),vec3(.72,.44,.03),step(fract((s+lat*.9)/1.5),.5));
      float mid=band(al,0.,.06)*step(fract(s/4.),.5)*(1.-roof); if(mid>.4) pc=vec3(.6,.58,.52); paint=max(paint,mid);
      float bay=max(band(mod(s,2.7),.12,.05)*step(w-5.2,al)*step(al,w-.4),band(al,w-5.2,.05))*roof*step(s,${g(r1 - 8)})*step(${g(r0 + 22)},s); if(bay>.4) pc=vec3(.62,.6,.56); paint=max(paint,bay);
      float stop_=band(s,${g(r1 - 6)},.12)*roof; if(stop_>.4) pc=vec3(.72,.44,.03); paint=max(paint,stop_);
      paint*=.45+.55*smoothstep(.2,.55,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85);`;

/** A strip along the road between s0 and s1. row(s): its cross-section as [lat, y] from left to right, seen from above */
function strip(m, s0, s1, row, every = 2.6, flip = false) {
  const n = Math.max(1, Math.ceil((s1 - s0) / every)),
    grid = [],
    w = V3();
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    grid.push(row(s).map(([x, y]) => (path.pos(s, x, y, w), [w.x, w.y, w.z])));
  }
  return m.surface(grid, false, flip);
}
/** The same in pieces, each in the chunk it lies in */
function along(chunks, s0, s1, set, row, every, flip) {
  for (let a = s0; a < s1 - 0.01; ) {
    const b = Math.min(s1, (Math.floor(a / chunks.len + 1e-6) + 1) * chunks.len);
    strip(set(chunks.at(a + 0.1).at(new THREE.Matrix4()), a), a, b, row, every, flip);
    a = b;
  }
}
function roadMesh(mat) {
  const group = new THREE.Group(),
    w = V3(),
    STEP = 1.6;
  for (let s0 = -2; s0 < path.len; s0 += 76) {
    const s1 = Math.min(path.len, s0 + 76),
      n = Math.ceil((s1 - s0) / STEP),
      A = { position: [], uv: [], normal: [], wide: [] },
      I = [],
      C = 7;
    for (let i = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n,
        k = path.slope(s),
        { a } = path.at(s),
        up = V3(-sin(a) * k, 1, cos(a) * k).normalize(),
        l = half(s, -1),
        r = half(s, 1);
      for (const x of [-l - 0.3, -l, -2.5, 0, 2.5, r, r + 0.3]) {
        path.pos(s, x, 0, w);
        A.position.push(w.x, w.y, w.z);
        A.uv.push(x, s);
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
    group.add(new THREE.Mesh(G, mat));
  }
  return group;
}

/** The parking floors: [angle on the ramp where the opening begins, where it ends]; 0 is the ramp's west side, a quarter turn the north */
const BAY = [0.62, 2.5];
/** Height of parking floor k, 0 to 4 */
export const deck = k => path.y(IN + (PI / 2 + 2 * PI * k) * R) + 0.02;
const open = s => s > PLACE.open;
/** Is this stretch of the ramp's outside a parking floor? */
const atBay = s => {
  if (s < IN || s > OUT) return false;
  const a = ((s - IN) / R) % (2 * PI);
  return a > BAY[0] && a < BAY[1];
};

export default function buildGarage() {
  const group = new THREE.Group(),
    mid = new THREE.Group(),
    atlas = new Atlas(1024),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    lights = [],
    ctx = { group, atlas, mat, glow, lights, chunks: new Chunks(75), glows: new Chunks(150), rand: rng(515) };
  const rm = roadMaterial({ ...DEF, surface: SURFACE }, path, []);
  rm.uniforms.uEnds.value.set(PLACE.open, 1e6); // dry as far as there is a floor above
  group.add(roadMesh(rm));
  ramp(ctx);
  entrance(ctx);
  floors(ctx);
  core(ctx);
  roof(ctx);
  ctx.chunks.addTo(group, mat);
  ctx.glows.addTo(group, glow, 10);
  const far = city(ctx);
  group.add(far, mid);
  return {
    mid,
    def: DEF,
    path,
    group,
    rm,
    rms: [rm],
    lights,
    live: {
      update(dt, t, { s }) {
        stay(s); // which floor smoke and tyre marks lie on
        far.visible = s > IN - 40;
      },
    },
    ground,
    // lamps by place, and only those of this floor and of the edge of the next: the floors keep the rest out
    near: (x, z, r, y = 0) => lights.filter(l => l.y > y - 4.5 && l.y < y + 6.5 && (l.x - x) ** 2 + (l.z - z) ** 2 < r * r),
    solid,
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat,
  };
}

// ---------------------------------------------------------------- the round ramp
function ramp({ chunks, glows, lights, atlas }) {
  const a = IN - 14,
    under = -SLAB,
    set =
      (c, emit = 0, gloss = 0) =>
      (m, s) =>
        m.set(typeof c === 'function' ? c(s) : c, emit, gloss);
  // the underside, which is the ceiling of the floor below, and the slab's two edges
  along(
    chunks,
    IN + 2 * PI * R - 32,
    r0,
    set('#55525e', 0, 0.03),
    s => [
      [-half(s, -1) - 0.3, under],
      [0, under],
      [half(s, 1) + 0.3, under],
    ],
    2.6,
    true,
  );
  for (const side of [-1, 1]) {
    const w = s => side * (half(s, side) + 0.02),
      o = s => side * (half(s, side) + 0.3),
      flip = side > 0;
    // a parapet of concrete with a painted band in the floor's colour, and a steel rail over it
    along(
      chunks,
      a,
      r0,
      set('#8d8794'),
      s =>
        [
          [o(s), 0.86],
          [w(s), 0.86],
          [w(s), 0],
        ].slice(0, 3),
      2.6,
      !flip,
    );
    along(
      chunks,
      a,
      r0,
      set('#5c5864'),
      s => [
        [o(s), 0.86],
        [o(s), under],
      ],
      2.6,
      flip,
    );
    along(
      chunks,
      IN,
      r0,
      set(s => HUE[floorOf(s)], 0.28),
      s => [
        [w(s) - side * 0.015, 0.7],
        [w(s) - side * 0.015, 0.44],
      ],
      2.6,
      !flip,
    );
    for (let s = a; s < r0; s += 2.62) {
      const e = Math.min(r0, s + 2.62),
        m = chunks.at(s).at(new THREE.Matrix4()).set('#a9a4b4', 0, 0.4),
        P = (q, y) => path.pos(q, side * (half(q, side) + 0.16), y).toArray();
      m.bar(P(s, 1.16), P(e, 1.16), 0.07).bar(P(s, 0.84), P(s, 1.16), 0.06);
    }
    // columns to the floor above
    for (let s = IN + (side < 0 ? 0 : 6); s < PLACE.open - 2; s += side < 0 ? (2 * PI * R) / 12 : (2 * PI * R) / 8) {
      const m = chunks.at(s).at(path.frame(s, side * (half(s, side) + 0.62), 0));
      // (the last ones stand under the way out to the roof)
      m.set('#6f6a78').box(0, under, 0, 0.62, ceil(s) + SLAB * 2 - (ceil(s) < CEIL ? SLAB : 0), 0.62, 'td');
      m.set('#d8a020', 0.03).box(0, 0.9, 0, 0.64, 0.5, 0.64, 'td');
      m.set('#17151c').box(0, 1.06, 0, 0.645, 0.16, 0.645, 'td');
    }
  }
  // tubes along the ceiling, and a line of neon where the outer wall meets it
  let i = 0;
  for (let s = IN - 8; s < PLACE.open - 3; s += 6.28, i++) {
    const h = HUE[floorOf(s)],
      y = ceil(s),
      m = chunks.at(s).at(path.frame(s, -1.5, y));
    m.set('#3c3a44').box(0, -0.12, 0, 0.3, 0.12, 2.6, 't');
    m.set('#e9f4e6', 2.6).box(0, -0.18, 0, 0.12, 0.07, 2.4, 't');
    if (i % 3 === 0) light(lights, path, s, -1.5, y - 0.3, { color: '#dcecd8', reach: 17, power: 0.85, down: 0.35 });
    if (i % 3 === 1) light(lights, path, s, 0.6 - HALF, 1.2, { color: h, reach: 15, power: 0.75 });
  }
  for (let s = IN; s < PLACE.open - 3; s += 3.14) {
    const P = (q, x, y) => path.pos(q, x, y).toArray(),
      m = chunks.at(s).at(new THREE.Matrix4());
    m.set(HUE[floorOf(s)], 3.4).bar(P(s, 0.1 - HALF, ceil(s) - 0.1), P(s + 3.16, 0.1 - HALF, ceil(s + 3.16) - 0.1), 0.07);
  }
  // floor numbers where each turn begins, and arrows round the bend
  for (let k = 0; k <= FLOORS; k++) {
    const s = IN + 2 * PI * R * k + (k === FLOORS ? 6 : 3),
      num = k === FLOORS ? '屋上' : `${k + 1}F`,
      rect = atlas.sign(num, { fg: '#fff4dc', bg: '#181420', frame: HUE[k], size: k === FLOORS ? 32 : 40, pad: 7 }),
      m = chunks.at(s).at(path.faceRoad(s, -half(s, -1) - 0.3, 1.5));
    m.set('#ffffff', 1.5, 0, 1).sign(rect, 0, 0, 0.02, 1.9);
    m.set('#2a2630').box(0, -0.05, -0.06, 2.0, 1.75, 0.08);
  }
  const chev = atlas.draw(48, 32, c => {
    c.fillStyle = '#17151c';
    c.fillRect(0, 0, 48, 32);
    c.fillStyle = '#ffd24a';
    for (const x of [6, 26]) for (let y = 0; y < 32; y++) c.fillRect(x + Math.round((16 - Math.abs(y - 15.5)) * 0.8), y, 7, 1);
  });
  for (let s = IN + 18; s < OUT - 4; s += (2 * PI * R) / 6) {
    if (atBay(s)) continue;
    chunks
      .at(s)
      .at(path.faceRoad(s, -half(s, -1) - 0.12, 1.22))
      .set('#ffffff', 0.55, 0, 1)
      .sign(chev, 0, 0, 0.05, 1.5);
  }
  // the last turn has the sky over it: a line of neon on the rail, and its light on the floor
  for (let s = PLACE.open - 3; s < r0; s += 3.14) {
    const P = q => path.pos(q, -half(q, -1) - 0.16, 1.3).toArray();
    chunks
      .at(s)
      .at(new THREE.Matrix4())
      .set(HUE[FLOORS], 3.2)
      .bar(P(s), P(Math.min(r0, s + 3.16)), 0.07);
  }
  for (let s = PLACE.open + 4, k = 0; s < r0; s += 15, k++)
    light(lights, path, s, k % 2 ? HALF - 1.4 : 1 - HALF, 1.7, { color: k % 2 ? '#ffcf9a' : HUE[FLOORS], reach: 17, power: 0.9 });
  // light that lies in the air under the tubes
  for (let s = IN - 8; s < PLACE.open - 6; s += 18.84)
    glows
      .at(s)
      .at(path.frame(s, -1.5, 0))
      .set('#cfe6d0', 0.05, 1)
      .cyl(0, 0.1, 0, 3.6, 0.5, CEIL - 0.4, 12, false);
}

// ---------------------------------------------------------------- the way in
function entrance({ chunks, lights, atlas, glows }) {
  const wall = (s, side) => side * (half(s, side) + 0.02),
    H = 4.5,
    end = IN - 14;
  for (const side of [-1, 1]) {
    along(
      chunks,
      -2,
      end,
      m => m.set('#7c7682'),
      s => [
        [wall(s, side), H],
        [wall(s, side), 1.25],
        [wall(s, side), 0],
      ],
      4,
      side > 0,
    );
    along(
      chunks,
      -2,
      end,
      m => m.set('#ff8a3c', 0.16),
      s => [
        [wall(s, side) - side * 0.01, 1.2],
        [wall(s, side) - side * 0.01, 0.95],
      ],
      4,
      side > 0,
    );
  }
  along(
    chunks,
    -2,
    end + 0.5,
    m => m.set('#4c4954'),
    s => [
      [wall(s, -1), H],
      [0, H],
      [wall(s, 1), H],
    ],
    4,
    true,
  );
  // where the low ramp opens into the round one: a beam with the clearance on it
  const m = chunks.at(end).at(path.frame(end, 0, 0));
  const jamb = half(end, 1) + 0.03; // beside the road, not in it
  m.set('#5c5864').box(0, H, 0.2, 2 * HALF + 1.4, CEIL - H + 0.3, 0.6);
  for (const side of [-1, 1]) m.set('#7c7682').box(side * (jamb + 0.8), 0, 0.2, 1.6, H, 0.6);
  const bar = atlas.sign('高さ制限 2.1m', { fg: '#17151c', bg: '#ffd24a', frame: '#17151c', size: 16 });
  const b = chunks.at(18).at(path.frame(18, 0, 3.5));
  b.set('#ffffff', 0.6, 0, 1).sign(bar, 0, 0, 0.1, 3.4);
  b.set('#2a2630').box(0, -0.02, 0, 3.5, 0.62, 0.12).bar([-1.5, 0.6, 0], [-1.5, 1, 0], 0.03).bar([1.5, 0.6, 0], [1.5, 1, 0], 0.03);
  // sodium lamps on the walls
  for (let s = 6, i = 0; s < end; s += 10, i++) {
    const side = i % 2 ? 1 : -1,
      q = chunks.at(s).at(path.faceRoad(s, wall(s, side), 3.2));
    q.set('#33303a').box(0, 0, 0.1, 0.9, 0.24, 0.2);
    q.set('#ffb866', 5).box(0, 0.05, 0.22, 0.76, 0.14, 0.05);
    light(lights, path, s, wall(s, side) - side * 0.4, 3.1, { color: '#ff9a3c', reach: 15, power: 1.2, down: 0.2 });
  }
  // the street outside the door: its light comes in under a half raised shutter, and that is where you drive out again
  const d = chunks.at(0).at(path.frame(1, 0, 0));
  d.set('#77717e').box(0, 3.4, 0, 9.4, 1.2, 0.3, '');
  for (let y = 3.42; y < 4.4; y += 0.16) d.set('#4a4652').box(0, y, -0.16, 9.2, 0.04, 0.03, 'b');
  const back = chunks.at(0).at(path.frame(-2, 0, 0));
  back.set('#5a2f4a', 0.9).quad([-4.7, 0, 0], [4.7, 0, 0], [4.7, 3.5, 0], [-4.7, 3.5, 0]);
  const R_ = rng(9),
    neon = ['#ff6fa8', '#58e0c0', '#ffb04a', '#6aa8ff'];
  for (let i = 0; i < 16; i++) {
    const x = -4.3 + R_() * 8.6,
      y = 0.6 + R_() * 2.4;
    back
      .set(neon[i % 4], 1.6 + R_() * 1.6)
      .quad([x, y, 0.02], [x + 0.3 + R_() * 0.7, y, 0.02], [x + 0.6, y + 0.3, 0.02], [x, y + 0.3, 0.02]);
  }
  light(lights, path, 1, 0, 2.2, { color: '#ff7ab0', reach: 16, power: 0.9 });
  const out = atlas.sign('出口', { fg: '#ffffff', bg: '#0f5c3c', frame: '#dff5e6', size: 24, sub: 'Exit' });
  chunks
    .at(4)
    .at(path.frame(4, 0, 3.52))
    .set('#ffffff', 1.2, 0, 1)
    .sign(out, 0, 0, -0.3, 1.5, undefined, true);
  glows
    .at(3)
    .at(path.frame(3, 0, 0))
    .set('#ff7ab0', 0.05, 1)
    .cyl(0, 0.05, 0, 4, 3.6, 3.2, 12, false);
}

// ---------------------------------------------------------------- the parking floors
const COLS = ['#c8c2d0', '#20232e', '#7a1c2a', '#28486a', '#b89a4a', '#e6e2dc', '#30463c'];
function floors({ chunks, lights, atlas, rand }) {
  const back = -58, // the back wall, metres north of the ramp's middle
    N = 14,
    edge = i => {
      const a = BAY[0] + ((BAY[1] - BAY[0]) * i) / N,
        r = R + HALF + 0.32;
      return [CORE.x - cos(a) * r, CORE.z - sin(a) * r];
    };
  for (let k = 0; k < FLOORS; k++) {
    const s = IN + (PI / 2 + 2 * PI * k) * R,
      y = deck(k),
      top = k < FLOORS - 1 ? deck(k + 1) - 0.5 : TOP - 0.5,
      m = chunks.at(s).at(new THREE.Matrix4()),
      line = (y_, i) => [edge(i)[0], y_, edge(i)[1]],
      wall = (y_, i) => [edge(i)[0], y_, CORE.z + back];
    const row = (f, y_) => Array.from({ length: N + 1 }, (_, i) => f(y_, i));
    m.set('#4d4a54', 0, 0.12).surface([row(line, y), row(wall, y)]);
    m.set('#5c5965').surface([row(line, top), row(wall, top)], false, true);
    m.set('#6d6874').surface([row(wall, y), row(wall, top)]);
    m.set('#6d6874').surface([row(line, y - 1.6), row(line, y)]); // the lip over or under the ramp
    // the edge of the floor above. The last one ends under the roof, where the road crosses it
    m.set('#5c5965').surface([row(line, top), row(line, k < FLOORS - 1 ? top + 1.4 : TOP - 0.08)]);
    for (const [i, side] of [
      [0, 1],
      [N, -1],
    ]) {
      const [x, z] = edge(i);
      m.set('#625e6a').surface(
        [
          [
            [x, y, side > 0 ? z : CORE.z + back],
            [x, y, side > 0 ? CORE.z + back : z],
          ],
          [
            [x, top, side > 0 ? z : CORE.z + back],
            [x, top, side > 0 ? CORE.z + back : z],
          ],
        ],
        false,
        false,
      );
    }
    // a band in the floor's colour round the walls, with its number, and tubes over the rows
    const x0 = edge(0)[0] + 0.05,
      x1 = edge(N)[0] - 0.05,
      zb = CORE.z + back + 0.03;
    m.set(HUE[k], 0.35).quad([x0, y + 1.1, zb], [x1, y + 1.1, zb], [x1, y + 1.7, zb], [x0, y + 1.7, zb]);
    const big = atlas.sign(`${k + 1}F`, { fg: '#fff4dc', bg: '#181420', frame: HUE[k], size: 40, pad: 7 });
    for (const x of [-13, 0, 13]) m.set('#ffffff', 1.1, 0, 1).sign(big, CORE.x + x, y + 2.1, zb + 0.03, 2.2);
    for (const x of [-15, -5, 5, 15]) {
      m.set('#e9f4e6', 2.4).box(CORE.x + x, top - 0.14, CORE.z - 41, 0.16, 0.08, 9, 't');
      m.set('#6f6a78').box(CORE.x + x, y, CORE.z - 36.4, 0.7, top - y, 0.7, 'td');
    }
    for (const x of [-10, 10]) {
      const p = { x: CORE.x + x, y: top - 0.6, z: CORE.z - 40 };
      lights.push({ s, ...p, r: 26, c: lin('#dcecd8').map(v => v * 2), down: 0.2 });
    }
    // rows of parked cars: noses out of the bays, gaps here and there
    for (let i = 0, x = -17; x <= 17; x += 2.9, i++) {
      if (rand() < 0.3) continue;
      const col = COLS[(rand() * COLS.length) | 0];
      chunks
        .at(s)
        .at(new THREE.Matrix4())
        .move(CORE.x + x, y, CORE.z + back + 3.1, rand() < 0.4 ? PI : 0);
      lowCar(chunks.at(s), col, rand);
      chunks.at(s).pop();
    }
    m.at(new THREE.Matrix4());
  }
}
// ---------------------------------------------------------------- the open middle
function core({ chunks, lights, atlas }) {
  const y1 = TOP + 9;
  for (let k = 0; k <= FLOORS; k++) {
    // one ring of light for each floor on a dark shaft, and its sign up the side
    const s = IN + 2 * PI * R * (k + 0.3),
      y = path.y(Math.min(s, OUT)),
      m = chunks.at(Math.min(s, OUT - 1)).at(new THREE.Matrix4());
    m.set('#2b2834', 0, 0.2).cyl(
      CORE.x,
      k ? y - 3 : -1,
      CORE.z,
      2.6,
      2.6,
      k === FLOORS ? y1 - y + 3 : k ? 6.56 : y + 3.56,
      16,
      k === FLOORS,
    );
    if (k === FLOORS) continue;
    m.set(HUE[k], 3).cyl(CORE.x, y + 2.9, CORE.z, 2.68, 2.68, 0.12, 24, false);
    m.set(HUE[k], 1.8).cyl(CORE.x, y - 1.2, CORE.z, 2.66, 2.66, 0.07, 24, false);
    lights.push({ s, x: CORE.x, y: y + 1.5, z: CORE.z, r: 24, c: lin(HUE[k]).map(v => v * 1.6), down: 0 });
  }
  const tall = atlas.sign('星見', { fg: '#ffe9b8', bg: '#2b1430', frame: '#ffb04a', size: 32, pad: 8, vertical: true });
  for (let k = 0; k < FLOORS; k++)
    for (let i = 0; i < 3; i++) {
      const y = path.y(IN + 2 * PI * R * (k + 0.3));
      chunks
        .at(IN + 2 * PI * R * (k + 0.3))
        .at(new THREE.Matrix4())
        .move(CORE.x, y - 0.8, CORE.z, (i * 2 * PI) / 3)
        .set('#ffffff', 1.1, 0, 1)
        .sign(tall, 0, 0, 2.72, 1.7)
        .pop();
    }
}

// ---------------------------------------------------------------- the roof
function roof({ chunks, glows, lights, atlas }) {
  const I = new THREE.Matrix4(),
    x0 = CORE.x - R - 14, // the building's west side
    x1 = CORE.x + 30,
    z0 = path.at(path.len).z - 3,
    z1 = CORE.z - R - HALF - 1.5,
    m = chunks.at(r0 + 20).at(I);
  // the deck beyond the driving lanes, a little lower so the road's own surface shows
  m.set('#3a3742', 0, 0.06).quad([x0, TOP - 0.06, z1], [x1, TOP - 0.06, z1], [x1, TOP - 0.06, z0], [x0, TOP - 0.06, z0]);
  // the building's outside, seen from the edge
  m.set('#4a4552')
    .quad([x1, 0, z1], [x1, 0, z0], [x1, TOP, z0], [x1, TOP, z1])
    .quad([x0, 0, z0], [x0, 0, z1], [x0, TOP, z1], [x0, TOP, z0]);
  m.quad([x1, 0, z0], [x0, 0, z0], [x0, TOP, z0], [x1, TOP, z0]);
  // its south side beside the open parking floors
  const [w0, w1] = BAY.map(a => CORE.x - cos(a) * (R + HALF + 0.32));
  m.quad([x0, 0, z1], [w0, 0, z1], [w0, TOP, z1], [x0, TOP, z1]).quad([w1, 0, z1], [x1, 0, z1], [x1, TOP, z1], [w1, TOP, z1]);
  const p = path.at(r0 + 40),
    lane = p.x;
  // parapet all round
  const rail = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
    m.set('#8d8794').bar([a[0], TOP + 0.45, a[1]], [b[0], TOP + 0.45, b[1]], 0.3);
    m.set('#8d8794').bar([a[0], TOP + 0.15, a[1]], [b[0], TOP + 0.15, b[1]], 0.3);
    m.set('#a9a4b4', 0, 0.4).bar([a[0], TOP + 1.1, a[1]], [b[0], TOP + 1.1, b[1]], 0.07);
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n,
        z = a[1] + ((b[1] - a[1]) * i) / n;
      m.bar([x, TOP + 0.5, z], [x, TOP + 1.1, z], 0.06);
    }
  };
  rail([x0, z1], [x0, z0]);
  rail([x0, z0], [x1, z0]);
  rail([x1, z0], [x1, z1]);
  rail([x1, z1], [lane + HALF + 1.4, z1]);
  rail([lane - HALF - 1.4, z1], [x0, z1]);
  // low walls along the driving lanes, from where the ramp arrives to the far end
  for (const side of [-1, 1])
    for (let s = r0; s < r1 + 5.9; s += 2) {
      const e = Math.min(r1 + 5.9, s + 2),
        P = (q, y) => path.pos(q, side * (half(q, side) + 0.2), y).toArray();
      m.set('#8d8794').bar(P(s, 0.2), P(e, 0.2), 0.36);
      m.set(((s / 2) | 0) % 2 ? '#d8a020' : '#1c1a22', 0.02).bar(P(s, 0.44), P(e, 0.44), 0.2);
    }
  const w = V3();
  for (let x = -half(r1, -1) - 0.3; x < half(r1, 1) + 0.3; x += 2) {
    path.pos(r1 + 0.25, x + 1, 0, w);
    m.set('#8d8794').box(w.x, w.y, w.z, 2, 0.4, 0.36);
    m.set(((x / 2) | 0) % 2 ? '#d8a020' : '#1c1a22', 0.02).box(w.x, w.y + 0.4, w.z, 2, 0.14, 0.38);
  }
  // lamps on tall posts
  for (const [s, side] of [
    [r0 + 12, -1],
    [r0 + 30, 1],
    [r0 + 48, -1],
    [r0 + 62, 1],
  ]) {
    const q = chunks.at(s).at(path.faceRoad(s, side * (half(s, side) + 0.75), 0));
    q.set('#4b4a5e', 0, 0.3).cyl(0, 0, 0, 0.13, 0.09, 6.4, 8).bar([0, 6.3, 0], [0, 6.5, 2], 0.08);
    q.set('#5e5a6c').box(0, 6.4, 2.1, 0.4, 0.14, 0.8);
    q.set('#ffc98a', 6).box(0, 6.36, 2.1, 0.3, 0.05, 0.66, '');
    glows
      .at(s)
      .at(path.faceRoad(s, side * (half(s, side) + 0.75), 0))
      .set('#ffb066', 0.14, 1)
      .cyl(0, 0.05, 2.1, 3.8, 0.2, 6.3, 14, false);
    light(lights, path, s, side * (half(s, side) - 1.3), 6.2, { color: '#ffb066', reach: 26, power: 1.7, down: 0.7 });
  }
  // the stairs with a row of vending machines, the water tank on its legs, and the name in neon over the city
  const hut = chunks.at(r0 + 40).at(I);
  hut.set('#7a7484').box(lane + 25, TOP, z0 + 24, 9, 3.4, 7);
  hut.set('#dff5e6', 1.1).box(lane + 20.45, TOP + 0.1, z0 + 22.4, 0.06, 2.2, 1.2, '');
  ['#d8323c', '#e8e4dc', '#2c62b8'].forEach((c, i) => {
    const z = z0 + 24.4 + i * 1.15;
    hut.set(c, 0.12, 0.3).box(lane + 20.05, TOP, z, 0.8, 1.86, 1.05);
    hut.set('#f2fbff', 1.7).box(lane + 19.63, TOP + 0.9, z, 0.04, 0.78, 0.9, '');
    for (let j = 0; j < 5; j++)
      hut.set(['#ff6a5a', '#58c0e0', '#ffcf5a'][(i + j) % 3], 0.9).box(lane + 19.6, TOP + 1.0, z - 0.34 + j * 0.17, 0.03, 0.26, 0.1, '');
  });
  lights.push({ s: r0 + 40, x: lane + 18.6, y: TOP + 1.6, z: z0 + 25.5, r: 14, c: lin('#d8ecff').map(v => v * 2.4), down: 0 });
  for (const [x, z] of [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ])
    hut.set('#5c5864').bar([x1 - 7 + x, TOP, z1 - 9 + z], [x1 - 7 + x * 0.8, TOP + 3.4, z1 - 9 + z * 0.8], 0.16);
  hut
    .set('#8a8494', 0, 0.1)
    .cyl(x1 - 7, TOP + 3.4, z1 - 9, 2.6, 2.6, 3.2, 14)
    .cyl(x1 - 7, TOP + 6.6, z1 - 9, 2.6, 0.3, 0.7, 14);
  const rect = atlas.draw(292, 76, c => {
      Atlas.text(c, '星見パーキング', 6, 2, '#ffb3d0', 40);
      Atlas.text(c, 'HOSHIMI PARKING', 24, 50, '#9fe8ff', 24);
    }),
    sign = chunks
      .at(r0 + 60)
      .at(I)
      .move(lane + 2, TOP + 5.2, z0 + 1.4);
  sign.set('#ffffff', 1.7, 0, 1).sign(rect, 0, 0, 0, 21);
  sign.set('#3a3844', 0, 0.2);
  for (let x = -10; x <= 10; x += 4) sign.bar([x, -5.2, -0.4], [x, 5.6, -0.4], 0.14).bar([x, -5.2, 2.2 - 3.4], [x, 2, -0.4], 0.09);
  for (const y of [-0.2, 2.6, 5.5]) sign.bar([-10.6, y, -0.3], [10.6, y, -0.3], 0.1);
  sign.set('#ff6fa8', 3.6).bar([-10.9, -0.5, 0], [10.9, -0.5, 0], 0.11).bar([-10.9, 5.9, 0], [10.9, 5.9, 0], 0.11);
  sign.set('#6ad8ff', 3.2).bar([-10.9, -0.5, 0], [-10.9, 5.9, 0], 0.11).bar([10.9, -0.5, 0], [10.9, 5.9, 0], 0.11);
  sign.pop();
  for (const x of [-7, 7])
    lights.push({ s: r1, x: lane + 2 + x, y: TOP + 7, z: z0 + 5, r: 30, c: lin(x < 0 ? '#ff8ab8' : '#8ad8ff').map(v => v * 2.2), down: 0 });
  // cars whose owners have gone for a drink
  for (const [s, side, id, col] of [
    [r0 + 26, 1, 'suisei', '#c8c2d0'],
    [r0 + 31.4, 1, 'tsubame', '#7a1c2a'],
    [r0 + 52, -1, 'royale', '#20232e'],
  ]) {
    chunks.at(s).at(path.frame(s, side * (half(s, side) + 3.4), 0, (side * PI) / 2));
    car(chunks.at(s), id, col);
  }
}

// ---------------------------------------------------------------- the city below
function city({ mat, glow }) {
  const far = new THREE.Group(),
    r = rng(77),
    m = new Chunks(1),
    gl = new Chunks(1),
    I = new THREE.Matrix4(),
    walls = ['#3a3448', '#2c3044', '#443644', '#2e3a48', '#4a3c3c', '#33304a'];
  const G = m.at(0).at(I);
  G.set('#15131d', 0, 0.05).quad([-900, -0.4, 900], [950, -0.4, 900], [950, -0.4, -1000], [-900, -0.4, -1000]);
  // blocks on a grid with streets between them: low near the garage, towers beyond
  const P = 46;
  for (let i = -9; i <= 9; i++)
    for (let j = -9; j <= 9; j++) {
      const cx = CORE.x + i * P + (j % 2) * 4,
        cz = CORE.z - 26 + j * P,
        d = Math.hypot(cx - CORE.x, cz - CORE.z + 26);
      if (Math.abs(i) < 1.5 && cz < CORE.z + 84 && cz > CORE.z - 130) continue; // the garage itself and its street
      if (d > 430) continue;
      const q = m.at(1 + (((i + 9) / 7) | 0) * 3 + (((j + 9) / 7) | 0)).at(I),
        n = d < 120 ? 2 : 1;
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          const w = (34 / n) * (0.72 + r() * 0.24),
            e = (34 / n) * (0.72 + r() * 0.24),
            tall = d < 80 ? 9 + r() * 15 : d < 170 ? 14 + r() * 34 : 24 + r() ** 2 * 120;
          q.building(cx + (a - (n - 1) / 2) * (36 / n), -0.4, cz + (b - (n - 1) / 2) * (36 / n), w, tall, e, {
            wall: walls[(r() * 6) | 0],
            style: (r() * 5) | 0,
            seed: r(),
            bright: 0.75 + r() * 0.5,
            cw: 2.8 + r(),
          });
          const x = cx + (a - (n - 1) / 2) * (36 / n),
            z = cz + (b - (n - 1) / 2) * (36 / n);
          if (tall > 60) q.set('#ff3030', 5).box(x - w / 2 + 0.6, tall, z - e / 2 + 0.6, 0.5, 0.9, 0.5);
          if (r() < 0.3 && d < 260) {
            // a neon board on the roof, or down the side
            const c = HUE[(r() * 5) | 0],
              h = 2 + r() * 3;
            q.set('#201c28').box(x, tall, z, w * 0.62, h, 0.5);
            for (const k of [-0.27, 0.27]) q.set(c, 2.4).box(x, tall + 0.4, z + k, w * 0.56, h - 0.8, 0.02, 'lrtd');
          }
          if (r() < 0.45) q.set(['#ffd9a0', '#bfe8ff', '#ffb0c8'][(r() * 3) | 0], 1.1).box(x, -0.4, z, w + 0.5, 3, e + 0.5, 'td');
        }
    }
  // streets: lamps in rows, and head and tail lamps of cars standing at the lights
  for (let i = -9; i <= 9; i++)
    for (const way of [0, 1]) {
      const q = m.at(20 + way).at(I),
        h = gl.at(way).at(I);
      for (let t = -400; t <= 400; t += 23) {
        const x = way ? CORE.x + t : CORE.x + (i + 0.5) * P,
          z = way ? CORE.z - 26 + (i + 0.5) * P : CORE.z - 26 + t;
        if (Math.hypot(x - CORE.x, z - CORE.z) < 45 || (Math.abs(x - CORE.x) < 45 && z < CORE.z && z > CORE.z - 125)) continue;
        q.set('#ffb866', 6).box(x + (way ? 0 : 4.2), 6.8, z + (way ? 4.2 : 0), 0.7, 0.2, 0.7, '');
        h.set('#ff9a3c', 0.55, 0, 1).quad([x - 9, -0.2, z + 9], [x + 9, -0.2, z + 9], [x + 9, -0.2, z - 9], [x - 9, -0.2, z - 9]);
        if (r() < 0.7) {
          const o = r() < 0.5 ? -1.7 : 1.7,
            c = o < 0 ? '#fff0d0' : '#ff3a3a';
          for (const k of [-0.6, 0.6]) q.set(c, 5).box(x + (way ? r() * 8 : o + k), 0.4, z + (way ? o + k : r() * 8), 0.3, 0.24, 0.3, '');
        }
      }
    }
  // Tokyo's red and white tower in the south-west, lit from below
  const T = m.at(30).at(I),
    tx = CORE.x - 250,
    tz = CORE.z + 260,
    H = 150;
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    for (let i = 0; i < 12; i++) {
      const y0 = (H * i) / 12,
        y1 = (H * (i + 1)) / 12,
        f = y => 26 * (1 - y / H) ** 1.9 + 1.1,
        at = (y, u = 1, v = 1) => [tx + a * f(y) * u, y, tz + b * f(y) * v];
      T.set(i % 3 === 2 ? '#fff0dc' : '#ff7a34', 1.25).bar(at(y0), at(y1), 1.5 - i * 0.08);
      T.bar(at(y1), at(y1, a === b ? -1 : 1, a === b ? 1 : -1), 0.7);
      T.bar(at(y0), at(y1, a === b ? -1 : 1, a === b ? 1 : -1), 0.45);
    }
  T.set('#ffe0b0', 1.6).box(tx, 66, tz, 15, 5, 15).box(tx, 112, tz, 6, 3, 6);
  T.set('#ff7a34', 1.4).cyl(tx, H, tz, 0.8, 0.2, 26, 6);
  m.addTo(far, mat);
  gl.addTo(far, glow, 10);
  return far;
}

/** What a point is inside of, or null: for the camera test. near: metres along the road where the car is */
function solid(p, near) {
  const s = near ?? 0;
  let best = null;
  for (let q = s - 40; q <= s + 40; q += 0.5) {
    const c = path.at(q),
      d = Math.hypot(p.x - c.x, p.z - c.z);
    if (!best || d < best.d) best = { d, q, c };
  }
  const { q, c } = best,
    lat = (p.x - c.x) * cos(c.a) + (p.z - c.z) * sin(c.a),
    y = p.y - c.y;
  if (y < 0.2) return 'floor';
  if (Math.abs(lat) > half(q, lat < 0 ? -1 : 1) && y < 1.2 && q < r0) return 'rail';
  if (q < IN - 14 && (Math.abs(lat) > half(q, 1) || y > 4.5)) return 'way in';
  if (!open(q) && q >= IN - 14 && y > CEIL && y < CEIL + SLAB + 0.1) return 'ceiling';
  return null;
}
