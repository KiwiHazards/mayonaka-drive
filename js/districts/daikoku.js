// Daikoku pier (di 8): what stands there. The line, widths and walls come from js/daikoku.js; here is the road down the
// helix, the car park with its rest house, masts and lorries, the container port, the way back up under the Wangan, and
// the Wangan itself seen from below. Also the two lanes up on the Wangan (world 7), which js/districts/wangan.js asks for.
// It lies in the Wangan's own x and z; the pier is y 0 here and the Wangan HIGH above it.
import { THREE, Atlas, nightMaterial, glowMaterial, lin, rng, Path } from '../kit.js';
import { Mason } from '../mason.js';
import { roadMaterial, light } from '../road.js';
import { HALF, project } from '../ramps.js';
import { streets } from '../net.js';
import * as wangan from '../wangan.js';
import { HIGH, AT, line, PLACE, wideAt, UP, DOWN8, LOOK, SHUT, BAY, ROWS as MEET, bayAt, at as onRoad, road as pier } from '../daikoku.js';
import { ribbon } from './far.js';
import { tube, asphalt, strip, barrier, lamp, surfaceOf, buildEnd } from './ramps.js';
import { lowCar } from '../crowd.js';

const { PI, sin, cos, abs, min, max } = Math,
  LEN = line.len,
  P = PLACE,
  [A, B] = UP,
  SODIUM = '#ffb054',
  WARM = '#ffe2b0',
  WHITE = '#e6ecff',
  RED = '#ff3a30',
  STEEL = '#59606c',
  CONCRETE = '#8a8c98',
  SEA = -3.2,
  GROUND = -0.16,
  BOX = ['#b5443a', '#3a72a8', '#c98a35', '#4a8a6a', '#8a8f98', '#d8d4c8', '#7a3a6a', '#2f5a52'],
  // (lighter under the pictures of their ribbed sides, which are grey)
  BOXL = BOX.map(
    c =>
      '#' +
      [1, 3, 5]
        .map(i =>
          Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * 1.3 + 22))
            .toString(16)
            .padStart(2, '0'),
        )
        .join(''),
  ),
  PAINTS = ['#c8c2d0', '#20232e', '#7a1c2a', '#28486a', '#b89a4a', '#e6e2dc', '#30463c', '#a8452c', '#3c3f58'];

// ---------------------------------------------------------------- places and small helpers
/** A frame on the road at l metres of the line, and one on the pier's ground under it */
const ON = (l, lat = 0, y = 0, yaw = 0) => line.frame(l, lat, y, yaw),
  F = (l, lat = 0, y = 0, yaw = 0) => line.frame(l, lat, y - line.y(l), yaw),
  /** The plan: u metres along the Wangan from its exit, v to its left, as a frame (local -z is +u, -x is +v) */
  BASE = wangan.path.frame(AT, 0, 0),
  G = (u, v, y = 0, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(-v, y, -u).premultiply(BASE),
  /** u and v of a point of the line */
  uv = l => {
    const p = line.at(l),
      o = wangan.path.at(AT),
      x = p.x - o.x,
      z = p.z - o.z;
    return [x * sin(o.a) - z * cos(o.a), -x * cos(o.a) - z * sin(o.a)];
  },
  /** The Wangan as seen from the pier: a frame on its deck */
  V = (s, lat = 0, y = 0, yaw = 0) => wangan.path.frame(s, lat, HIGH + y - wangan.path.y(s), yaw),
  dot = (m, x, y, z, c = WARM, e = 4, r = 0.4) => m.set(c, e).box(x, y - r / 2, z, r, r, r, ''),
  halo = (g, x, y, z, c, r, k = 0.5) =>
    g
      .set(c, k, 0, 1)
      .quad([x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z])
      .quad([x, y - r, z - r], [x, y - r, z + r], [x, y + r, z + r], [x, y + r, z - r]),
  /** A level piece of ground in the plan, looking up */
  rect = (m, u0, u1, v0, v1, y) => m.at(BASE).quad([-v1, y, -u0], [-v0, y, -u0], [-v0, y, -u1], [-v1, y, -u1]),
  /** A box in the plan: from u0 to u1 and v0 to v1, standing on y0 */
  block = (m, u0, u1, v0, v1, y0, h, skip = 'd') => m.at(BASE).box(-(v0 + v1) / 2, y0, -(u0 + u1) / 2, v1 - v0, h, u1 - u0, skip);
// where things lie, read off the line
const [A1, A2] = P.aisle,
  mid = (a, b) => (a + b) / 2,
  V1 = uv(mid(...A1))[1], // the first aisle runs at this v, towards -u
  V2 = uv(mid(...A2))[1], // the second at this one, towards +u
  LEGV = P.legs.map(g => uv(mid(...g))[1]),
  EAST = uv(P.legs[0][1])[0], // where the legs end and turn
  WEST = uv(P.legs[1][1])[0],
  CORE = (() => {
    // the middle of the helix
    let u = 0,
      v = 0,
      n = 0;
    for (let l = P.helix[0] + 30; l < P.helix[0] + 30 + 264; l += 4, n++) {
      const q = uv(l);
      u += q[0];
      v += q[1];
    }
    return [u / n, v / n];
  })(),
  /** The rows of stacks: [v of the middle, from u, to u] */
  ROWS = [
    [LEGV[0] + 21, WEST + 8, EAST + 34],
    [mid(LEGV[0], LEGV[1]), WEST + 16, EAST - 3],
    [mid(LEGV[1], LEGV[2]), WEST + 4, EAST + 44],
    [mid(LEGV[2], LEGV[3]), WEST - 6, EAST - 3],
    [LEGV[3] - 21, WEST + 78, EAST + 34],
  ],
  REST = [mid(...A2.map(l => uv(l)[0])) - 4, V2 + 23]; // the rest house: the middle of its front

// ---------------------------------------------------------------- the road's own paint
const fx = v => v.toFixed(1),
  SURFACE = `float w=lat<0.?vW.x:vW.y, walk=0., paint=0.; vec3 pc=vec3(.62,.6,.58);
      float level=1.-smoothstep(.04,.6,abs(vP.y));
      float park=step(${fx(A1[0])},s)*step(s,${fx(A1[1])})+step(${fx(A2[0])},s)*step(s,${fx(A2[1])});
      float port=smoothstep(${fx(P.gate - 30)},${fx(P.gate)},s)*(1.-smoothstep(${fx(P.legs[3][1])},${fx(P.legs[3][1] + 30)},s));
      // down on the pier it is concrete, laid in slabs
      alb=mix(alb,alb*1.22+.01,level*.7); float slab=max(band(mod(s+4.,8.),4.,.03),band(mod(lat+44.,8.),4.,.03)); alb*=1.-.28*slab*level;
      float wear=band(al,2.1,.5); alb*=1.-.12*wear;
      float edgeL=band(al,w-.4,.075)*(1.-park), dash=step(fract(s/12.),.5)*band(al,0.,.075)*(1.-park)*(1.-port);
      paint=max(edgeL,dash);
      // the bays beside the two aisles, and an arrow now and then in the middle of each
      float bay=step(w,al)*step(al,w+5.36)*park; paint=max(paint,bay*max(band(mod(s+1.35,2.7),1.35,.055),band(al,w+5.3,.055)));
      float ar=mod(s,36.)-18.; paint=max(paint,park*step(abs(ar),1.6)*step(al,.09+.5*step(0.,ar)*(1.-ar/1.6)));
      // among the stacks: a yellow line each side, hatched at the hairpins' middle
      if(port>.5){ pc=vec3(.78,.56,.07); paint=max(edgeL,band(al,0.,.09)*step(fract(s/6.),.5)); }
      paint*=.55+.45*smoothstep(.25,.55,n2+.25*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85);
#define uRefOn (uRefOn*level)
`;
const kept = {};
/** The road surfaces that stay between visits, for their programs */
const rmOf = X => (kept[X.id] ||= Object.assign(surfaceOf(X), { userData: { kept: true } })),
  pierRm = () => (kept.pier ||= Object.assign(roadMaterial({ kind: 'express', surface: SURFACE }, line, []), { userData: { kept: true } }));
/** For js/districts/wangan.js: the surfaces of the two lanes up there */
export const upRoads = () => UP.map(rmOf);

// ---------------------------------------------------------------- up on the Wangan (world 7)
/** The lane off to the pier and the lane back from it, as the Wangan's world shows them: the same pieces as its slip road
 *  from Odaiba. w: the Wangan's world, ctx: of the part being built. Their ends join w.ends as they are done */
export function* upThere(w, ctx) {
  const Q = {};
  for (const X of UP) {
    const e = buildEnd(X, 'h', X.fr.path, () => false, rmOf(X)),
      shut = new THREE.Group(),
      m = new Mason();
    yield;
    // in an event nobody comes this way: a row of blocks across the lane at its tip, steady amber on each
    for (let i = 0; i < 4; i++) {
      m.at(X.fr.path.frame(X.n - X.f * 1.6, -9.3 - i * 2.15, 0));
      m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
      m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
    shut.add(m.mesh(ctx.mat));
    e.group.add(shut); // (inside it: js/worlds.js shows every object of a part once the part is on the card)
    ctx.group.add(e.group);
    w.owns.push(e.atlas.tex);
    // its lamps in the open count among the road's own; those under the cover only while you are in there
    const under = [],
      c0 = X.cover[0] - X.uh,
      c1 = X.cover[1] - X.uh;
    for (const l of e.lights) {
      const u = project(X.rh.path, l.x, l.z, X.rh.len / 2, X.rh.len, Q).s;
      if (u > c0 + 2 && u < c1 - 2) under.push(l);
      else {
        l.s = project(wangan.path, l.x, l.z, X.real.n, 190, Q).s;
        w.lights.push(l);
      }
    }
    w.lights.sort((p, q) => p.s - q.s);
    const end = { X, R: X.rh, group: e.group, deep: e.deep, rm: e.rm, lights: under, gap: { on: v => (shut.visible = !v) } };
    end.gap.on(streets.ramps);
    w.ends.push(end);
    yield;
  }
}

// ---------------------------------------------------------------- the pieces down on the pier
/** A path counted in another's metres: the twin of a slip road is laid with the numbers of the road up on the Wangan, so
 *  that paint, grain and the end of the dry part are the same in both worlds */
const shifted = (p, d) => ({ slope: s => p.slope(s + d), at: s => p.at(s + d), pos: (s, x, y, o) => p.pos(s + d, x, y, o) });
/** One covered bend as the pier's world shows it: the tube, its floor, its shell and legs, its lamps. Returns the end for js/onramps.js */
function* bend(ctx, Y) {
  const X = Y.other,
    R = Y.rh,
    { path } = R,
    group = new THREE.Group(),
    deep = new THREE.Group(),
    m = new Mason(),
    d = new Mason(),
    lights = [],
    first = R === Y.roads[0],
    c0 = Y.cover[0] - R.u0,
    c1 = Y.cover[1] - R.u0,
    mouth = first ? c0 : c1,
    near = 66,
    a0 = first ? mouth : mouth - near,
    b0 = first ? mouth + near : mouth,
    rm = rmOf(X),
    by = X.rh.u0 - R.u0; // from the numbers of the road up there to this one's
  group.add(
    asphalt(
      shifted(path, by),
      c0 - by - (first ? 5 : 0),
      c1 - by + (first ? 0 : 5),
      rm,
      () => [-HALF - 0.1, -HALF / 2, 0, HALF / 2, HALF + 0.1].map(x => [x, x]),
      () => [HALF, HALF],
    ),
  );
  yield;
  tube(m, path, a0, b0, c0, X.tint, lights);
  yield;
  tube(d, path, first ? b0 : c0, first ? c1 : a0, c0, X.tint, lights);
  yield;
  // the mouth: a frame of concrete and a line of the slip road's own colour
  m.at(path.frame(mouth, 0, 0, first ? 0 : PI));
  m.set('#585566', 0.05)
    .box(0, 5.25, 0.3, HALF * 2 + 2.6, 1.5, 0.9, '')
    .box(-HALF - 0.75, -1.3, 0.3, 1.1, 6.6, 0.9, '')
    .box(HALF + 0.75, -1.3, 0.3, 1.1, 6.6, 0.9, '');
  m.set(X.tint, 2.6).box(0, 5.22, 0.78, HALF * 2, 0.1, 0.1, '');
  // seen from outside: a closed bridge on legs
  const shell = ctx.deck,
    w = HALF + 0.75;
  strip(
    shell.set('#4c4a5a', 0.03, 0.1),
    path,
    c0,
    c1,
    () => [
      [-w, -1.3],
      [-w, 4.4],
      [-w + 1.7, 6.1],
      [w - 1.7, 6.1],
      [w, 4.4],
      [w, -1.3],
      [-w, -1.3],
    ],
    3,
  );
  // a band of lit slots along each side, in one piece with nothing behind it
  for (const sd of [-1, 1])
    strip(
      shell.set('#ffcf8a', 0.9),
      path,
      c0 + 4,
      c1 - 4,
      () =>
        sd < 0
          ? [
              [-w - 0.03, 2.5],
              [-w - 0.03, 3.1],
            ]
          : [
              [w + 0.03, 3.1],
              [w + 0.03, 2.5],
            ],
      3,
    );
  for (let s = c0 + 12; s < c1 - 6; s += 24) {
    const y = path.y(s);
    shell
      .at(path.frame(s, 0, 0))
      .set(CONCRETE, 0.04)
      .box(0, GROUND - y, 0, 2.4, y - GROUND - 1.3, 2.2, 'td')
      .box(0, -2.4, 0, w * 2 + 0.6, 1.1, 2.6, '');
  }
  const mesh = m.mesh(ctx.mat);
  group.add(mesh);
  deep.add(d.mesh(ctx.mat));
  deep.visible = false;
  group.add(deep);
  rm.uniforms.uEnds.value.set(...(X.roads[0] === X.rh ? [-1e6, X.cover[0] - X.rh.u0] : [X.cover[1] - X.rh.u0, 1e6]));
  return { X: Y, R, group, deep, rm, lights, gap: { on() {} } };
}

/** The road from one covered bend to the other, and what carries it where it is in the air */
function* road(ctx) {
  const rm = pierRm(),
    far = { path: line, half: wideAt },
    from = P.tube[1] + 5,
    to = P.out[0] - 5;
  rm.uniforms.uEnds.value.set(-1e6, 1e6);
  // (cut at the ends of the two aisles: there the strip is wider by the bays)
  const cuts = [from, A1[0], A1[1], A2[0], A2[1], to];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const bays = i % 2 ? 5.4 : 0.3;
    yield* ribbon(
      far,
      cuts[i],
      cuts[i + 1],
      3,
      l => {
        const w = wideAt(l),
          out = w + bays;
        // (beyond the bays the strip turns down into the ground; elsewhere it ends inside the wall)
        return [[-out - 0.04, i % 2 ? -0.2 : 0], ...[-out, -w, -w / 2, 0, w / 2, w, out].map(x => [x, 0]), [out + 0.04, i % 2 ? -0.2 : 0]];
      },
      rm,
      ctx.group,
      400,
    );
  }
  // in the air: the slab, a wall each side, legs in pairs; on the ground only the walls, but for the aisles
  const m = ctx.deck,
    air = [
      [P.tube[1] - 1, P.helix[1] + 14],
      [P.ramp[0] - 6, P.out[0] + 1],
    ],
    low = [
      [P.helix[1] + 14, A1[0]],
      [A1[1], A2[0]],
      [A2[1], P.ramp[0] - 6],
    ];
  for (const [a, b] of air) {
    for (let s = a; s < b; s += 60) {
      const e = min(b, s + 60);
      for (const side of [-1, 1]) barrier(m, line, s, e, side, wideAt, SODIUM, -1.3);
      strip(
        m.set('#5c5a6e', 0.05, 0.05),
        line,
        s,
        e,
        l => [
          [wideAt(l) + 0.42, -1.3],
          [-wideAt(l) - 0.42, -1.3],
        ],
        4,
      );
      yield;
    }
    for (let s = a + 10; s < b - 4; s += 22) {
      const y = line.y(s),
        w = wideAt(s);
      if (y < 2.6) continue;
      m.at(ON(s))
        .set(CONCRETE, 0.04)
        .box(0, -2.3, 0, w * 2 + 3, 1, 1.5, '');
      for (const sd of [-1, 1]) m.box(sd * (w + 1.05), GROUND - y, 0, 0.9, y - GROUND - 1.3, 0.9, 'td');
    }
    yield;
  }
  for (const [a, b] of low)
    for (let s = a; s < b; s += 80) {
      for (const side of [-1, 1]) barrier(m, line, s, min(b, s + 80), side, wideAt, SODIUM, -0.3);
      yield;
    }
  // the aisles: a low kerb where the bays begin
  for (const [a, b] of P.aisle)
    for (const sd of [-1, 1])
      strip(
        m.set('#b8b4a8', 0.06),
        line,
        a,
        b,
        l => {
          const w = wideAt(l),
            r = [
              [sd * w, 0],
              [sd * w, 0.13],
              [sd * (w + 0.18), 0.13],
              [sd * (w + 0.18), 0],
            ];
          return sd < 0 ? r.reverse() : r;
        },
        6,
      );
  yield;
  // lamps: along the outside of the helix and of the climb, on the wall
  for (const [a, b, side] of [
    [P.deck[0] + 8, P.helix[1] + 30, 1],
    [P.ramp[0] + 10, P.out[0] - 8, 1],
  ])
    for (let s = a; s < b; s += 26) lamp(m, ctx.glow, ctx.lights, line, s, side * (wideAt(s) + 0.6), '#ffd2a0');
  yield;
}

/** The ground: the pier in the water, the shore under the Wangan, and the sea */
function* ground(ctx) {
  const m = ctx.land;
  rect(m.set('#0a1330', 0, 0.9), -3200, 3400, 24, 3400, SEA);
  rect(m.set('#1b1d25', 0, 0.15), -3200, 3400, -2600, 24, GROUND);
  block(m.set('#23252e', 0, 0.3), -128, 560, 24, 352, SEA - 1, GROUND - SEA + 1, 'd');
  // the quay's edge: a pale kerb all round, bollards, fenders on the water side
  const k = m.set('#8c8a84', 0.04);
  block(k, 558, 560, 26, 352, GROUND, 0.3);
  block(k, -128, 560, 350, 352, GROUND, 0.3);
  block(k, -128, -126, 26, 352, GROUND, 0.3);
  for (let v = 40; v < 350; v += 22) {
    block(m.set('#16171c'), 559.2, 560.4, v - 0.4, v + 0.4, GROUND, 0.75);
    block(m.set('#101014'), 560, 560.7, v + 9, v + 11, SEA + 0.6, 1.9, '');
  }
  yield;
}

/** The Wangan from below: its deck on legs, its lamps, the two stubs where the lanes leave and join */
function* viaduct(ctx) {
  const m = ctx.sky,
    w = wangan.half(AT);
  for (let s = 12180; s < 14080; s += 30) {
    m.at(V(s + 15))
      .set('#5c5a6e', 0.05, 0.05)
      .box(0, -1.7, 0, w * 2 + 1.6, 1.7, 30.3, '');
    for (const e of [-1, 1]) m.set('#9a98ac', 0.045).box(e * (w + 0.5), 0, 0, 0.42, 0.9, 30.3, 'd');
    if ((s - 12180) % 60 === 0) {
      // (30 m either side of where the way back passes under it there is no leg anyway)
      m.set(CONCRETE, 0.04).box(0, -3, 15, w * 2 + 2.4, 1.3, 2.6, '');
      for (const x of [-w * 0.62, w * 0.62]) m.box(x, GROUND - HIGH, 15, 2.2, HIGH - GROUND - 3, 2.2, 'td');
    }
    if ((s - 12180) % 60 === 30) {
      const sd = (s - 12180) % 120 === 30 ? 1 : -1;
      m.set(STEEL, 0, 0.2).cyl(sd * (w + 0.9), 0, 0, 0.16, 0.1, 10.5, 5, false);
      dot(m, sd * (w - 1.6), 10.4, 0, '#ffc070', 7, 0.7);
      halo(ctx.glow.at(V(s + 15)), sd * (w - 1.6), 10.4, 0, '#ffc070', 5, 0.35);
    }
    if (s % 300 === 0) yield;
  }
  // the hills it comes out of and goes into
  for (const [s, len] of [
    [12120, 240],
    [14240, 420],
  ])
    m.at(V(s, 0, -HIGH))
      .set('#121c18', 0, 0)
      .cyl(0, GROUND, 0, len, len * 0.5, 64, 9, true);
  // the two stubs: the open road between each lane's tip and its covered bend
  for (const X of UP) {
    const a = min(X.un, X.exit ? X.cover[0] : X.cover[1]) - X.uh,
      b = max(X.un, X.exit ? X.cover[0] : X.cover[1]) - X.uh,
      lift = { pos: (s, x, y, o) => X.h.pos(s, x, y + HIGH, o) };
    for (const side of [-1, 1]) barrier(m, lift, a, b, side, () => HALF, X.tint, -1.3);
    strip(
      m.set('#5c5a6e', 0.05, 0.05),
      lift,
      a,
      b,
      () => [
        [HALF + 0.42, -1.3],
        [-HALF - 0.42, -1.3],
      ],
      4,
    );
  }
  // under the deck where the way back passes: two lamps on the legs
  for (const lat of [-9, 9]) light(ctx.lights, line, P.under, lat, 6, { color: '#ffc070', reach: 30, power: 1.3, down: 0.5 });
  yield;
}

/** Light on the ground, for whoever looks down on it from the helix (the lamps themselves light only what is near the car) */
const pool = (ctx, u, v, r, color, k) => {
  ctx.glow.at(G(u, v)).set(color, k, 0, 1).quad([-r, 0.16, r], [r, 0.16, r], [r, 0.16, -r], [-r, 0.16, -r]);
};
/** A tall mast with a ring of floodlights */
function mast(ctx, u, v, h = 24, color = WHITE, power = 2.3) {
  const m = ctx.park.at(G(u, v)),
    g = ctx.glow.at(G(u, v));
  m.set(STEEL, 0, 0.3)
    .cyl(0, GROUND, 0, 0.42, 0.2, h, 8, false)
    .cyl(0, h - 0.5, 0, 1.5, 1.5, 0.3, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    m.set('#2c2b3a').box(sin(a) * 1.5, h - 0.75, cos(a) * 1.5, 0.7, 0.3, 0.7, '');
    dot(m, sin(a) * 1.5, h - 0.9, cos(a) * 1.5, color, 8, 0.55);
  }
  dot(m, 0, h + 0.9, 0, RED, 5, 0.3);
  halo(g, 0, h - 0.9, 0, color, 5.5, 0.4);
  g.set(lin(color), 0.07, 1).cyl(0, 0.2, 0, h * 0.75, 1.6, h - 1.2, 14, false);
  pool(ctx, u, v, h * 1.2, color, 0.4);
  const p = new THREE.Vector3(0, 0, 0).applyMatrix4(G(u, v));
  ctx.lights.push({ s: 0, x: p.x, y: h * 0.62, z: p.z, r: h * 2.3, c: lin(color).map(c => c * power * 2.2), down: 0.85 });
}
/** A lorry: cab, trailer, wheels, marker lamps. It stands with its nose at local -z */
function lorry(m, r, col) {
  const len = 9.5 + r() * 2.5;
  m.set('#0b0a10').box(0, 0.35, 1, 2.2, 0.6, len + 2.4, 'd');
  m.set(col, 0.03, 0.5).box(0, 0.95, -len / 2 - 0.6, 2.4, 2.3, 2.2, 'd');
  m.set('#0a0d16', 0, 0.9).box(0, 2.15, -len / 2 - 1.72, 2.2, 0.85, 0.06, '');
  m.set(['#d8d4c8', '#9aa0ac', '#b5443a', '#3a72a8'][(r() * 4) | 0], 0.03, 0.25).box(0, 1.05, 1.1, 2.5, 2.75, len, 'd');
  m.set('#101016');
  for (const x of [-1, 1])
    for (const z of [-len / 2 - 0.5, len / 2 - 0.6, len / 2 + 0.6])
      m.push(new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(x * 1.05, 0.5, z))
        .cyl(0, -0.15, 0, 0.5, 0.5, 0.3, 10)
        .pop();
  for (const x of [-0.95, 0.95]) {
    m.set('#7a1420', 0.6).box(x, 0.8, len / 2 + 1.11, 0.3, 0.2, 0.04, 'd');
    m.set('#ffb030', 1.4).box(x * 1.2, 3.72, -len / 2 + 1.2, 0.12, 0.08, 0.12, '');
  }
}

/** The car park: masts, the rest house with its machines and counter, lorries, a few cars, the ramps round it */
function* park(ctx, S) {
  const m = ctx.park,
    r = rng(8101),
    ua = uv(A2[0])[0],
    ub = uv(A2[1])[0],
    between = mid(V1, V2);
  // the island between the two aisles: a kerbed strip with the masts on it
  block(m.set('#2c2e38', 0, 0.1), ua + 14, uv(A1[0])[0] - 4, between - 2.4, between + 2.4, GROUND, 0.34);
  for (let u = ua + 20; u < ub - 30; u += 44) mast(ctx, u, between);
  mast(ctx, ua - 30, between, 26);
  mast(ctx, ub + 4, V2 + 21, 22);
  yield;
  // the rest house: a long low house, its front all glass, a canopy, its name on the roof
  const [ru, rv] = REST,
    RW = 62;
  m.at(G(ru, rv, GROUND, PI / 2)); // local +z looks at the car park (-v), +x runs along +u
  m.set('#3a3848', 0.02).box(0, 0, -7.4, RW, 5.6, 11.6);
  m.set('#ffe6b8', 1.5).box(0, 0.5, -1.62, RW - 1.2, 2.7, 0.06, 'td');
  m.set('#2a2836', 0.03).box(0, 3.2, -1.6, RW, 2.4, 0.3, 'd');
  for (let x = -RW / 2 + 2.2; x < RW / 2; x += 4.4) m.set('#20222c').box(x, 0, -1.56, 0.22, 3.2, 0.12, 'd');
  m.set('#4a4858', 0.03, 0.2).box(0, 3.5, 0.9, RW + 2, 0.28, 5, '');
  for (let x = -RW / 2 + 3; x < RW / 2; x += 8) {
    m.set(STEEL, 0, 0.3).cyl(x, 0, 3.1, 0.09, 0.09, 3.5, 6, false);
    dot(m, x + 4, 3.42, 1.2, '#fff0d0', 6, 0.3);
  }
  m.set('#20242c').box(0, 5.6, -5.5, 30.6, 3.3, 0.5, '');
  m.set('#ffffff', 1.5, 0, 1).sign(S.name, 0, 5.75, -5.2, 30, 3);
  // vending machines in a row at its left, each a lit front of its own
  for (let i = 0; i < 7; i++) {
    const x = -RW / 2 + 3 + i * 1.25;
    m.set(['#c8453a', '#e6e2dc', '#3a72a8', '#e6e2dc', '#c98a35', '#3a72a8', '#c8453a'][i], 0.05, 0.3).box(x, 0, -1.05, 1.1, 1.95, 0.8);
    m.set('#ffffff', 1.9, 0, 1).sign(S.vend[i % S.vend.length], x, 0.42, -0.63, 0.94, 1.4);
  }
  // the noodle counter at its right: an open hatch, a warm room behind it, the curtain over it, stools
  const cx = RW / 2 - 9;
  m.set('#ffcf8a', 2.2).box(cx, 1.05, -1.5, 9, 1.75, 0.08, 'td');
  m.set('#5a3a2a', 0.04).box(cx, 0, -1.05, 9.4, 1.05, 0.9);
  m.set('#ffffff', 1.25, 0, 1).sign(S.noren, cx, 2.05, -0.55, 9, 0.9);
  for (let x = cx - 3.6; x <= cx + 3.6; x += 1.2) m.set('#b5443a', 0.04).cyl(x, 0, 0.1, 0.2, 0.2, 0.62, 8);
  m.set('#ffffff', 1.3, 0, 1).sign(S.menu, cx + 6.2, 0.9, -1.4, 1.5, 2.2);
  halo(ctx.glow.at(G(ru, rv, GROUND, PI / 2)), cx, 2, 0.4, '#ffb054', 4.5, 0.22);
  for (const u of [-20, 0, 20]) pool(ctx, ru + u, rv - 9, 15, WARM, 0.32);
  for (const x of [-18, 0, 18]) {
    const p = new THREE.Vector3(x, 3.2, 1.4).applyMatrix4(G(ru, rv, GROUND, PI / 2));
    ctx.lights.push({ s: 0, x: p.x, y: p.y, z: p.z, r: 20, c: lin('#ffe2b0').map(c => c * 3.4), down: 0.6 });
  }
  yield;
  // lorries at the far end, noses to the car park
  for (let i = 0; i < 7; i++) {
    if (i === 3) continue; // one bay is empty
    m.at(G(ua - 42 - (i % 2) * 1.5, V1 - 9 + i * 4.3, GROUND));
    lorry(m, r, ['#d8d4c8', '#3a72a8', '#b5443a', '#e6e2dc', '#2f5a52'][(r() * 5) | 0]);
  }
  // and a yard of them between the helix and the shed: what lies under whoever comes down the first turn
  for (const [v, n] of [
    [66, 7],
    [96, 8],
    [134, 8],
    [164, 7],
  ])
    for (let i = 0; i < n; i++) {
      if (r() < 0.25) continue;
      m.at(G(-26 + i * 9.4 - (v > 90 && v < 170 ? 4 : 0), v, GROUND, (v === 96 || v === 164 ? -PI / 2 : PI / 2) + (r() - 0.5) * 0.04));
      lorry(m, r, ['#d8d4c8', '#3a72a8', '#b5443a', '#e6e2dc', '#2f5a52'][(r() * 5) | 0]);
    }
  for (const [u, v] of [
    [-12, 115],
    [34, 80],
  ])
    mast(ctx, u, v, 20, '#ffc070', 1.8);
  yield;
  m.at(G(ua - 30, V1 - 13, GROUND, PI));
  m.set(STEEL, 0, 0.2).box(0, 0, 0, 0.3, 4.6, 0.3);
  m.set('#20242c').box(0, 2.6, 0.18, 4.6, 2.1, 0.2, '');
  m.set('#ffffff', 1.3, 0, 1).sign(S.trucks, 0, 2.7, 0.3, 4.4, 1.9);
  yield;
  // cars that stand here every night. The rows by the rest house are a mesh of their own: the meet puts tonight's there
  // in its place (js/meet-daikoku.js)
  const L0 = -onRoad(0),
    usual = (ctx.usual = new Mason());
  for (const [a, b, sd, share] of [
    [A1[0] + 4, A1[1] - 4, -1, 0.5],
    [A1[0] + 4, A1[1] - 4, 1, 0.3],
    [A2[0] + 4, A2[1] - 4, 1, 0.55],
    [A2[0] + 4, A2[1] - 4, -1, 0.6],
  ])
    for (let l = bayAt(a - L0) + L0; l < b; l += BAY) {
      if (r() > share) continue;
      const to = a === A2[0] + 4 && l - L0 > MEET[0] - 2 && l - L0 < MEET[1] + 2 ? usual : m,
        nose = r() < 0.7 ? PI : 0; // most have backed in
      to.at(ON(l, sd * (wideAt(l) + 2.7 + (r() - 0.5) * 0.4), 0, (sd < 0 ? -PI / 2 : PI / 2) + nose + (r() - 0.5) * 0.06));
      lowCar(to, PAINTS[(r() * PAINTS.length) | 0], r, 3.9 + r() * 0.9);
    }
  yield;
  // where to: a board at the foot of the helix and one where the car park ends
  for (const [l, pic, lat] of [
    [P.helix[1] + 46, S.foot, -1],
    [A2[1] + 14, S.gate, -1],
    [P.legs[3][1] - 6, S.home, 1],
  ]) {
    const w = wideAt(l);
    m.at(ON(l, lat * (w + 1.3), 0));
    m.set(STEEL, 0, 0.2).box(0, 0, 0, 0.3, 6.6, 0.3);
    m.set('#20242c').box(-lat * 2.9, 3.9, -0.2, 6.4, 2.9, 0.2, '');
    m.set('#ffffff', 1.3, 0, 1).sign(pic, -lat * 2.9, 4.05, 0, 6.1, 2.6);
  }
  yield;
}

/** The container port: rows of stacks between the legs of the road, masts, two cranes over a ship */
function* port(ctx, S) {
  const m = ctx.port,
    r = rng(4409),
    LONG = 12.2,
    WIDE = 2.5;
  for (const [vm, u0, u1] of ROWS) {
    const n = Math.floor((u1 - u0) / (LONG + 0.5));
    for (let i = 0; i < n; i++) {
      // an alley across every seventh, wide enough for a mast
      if (i % 7 === 3) {
        if (i % 14 === 3) mast(ctx, u0 + (i + 0.5) * (LONG + 0.5), vm, 28, '#ffc070', 2.1);
        continue;
      }
      const u = u0 + i * (LONG + 0.5),
        tall = 1 + Math.floor(r() * 3.4);
      for (let j = -3; j <= 3; j++) {
        const h = max(0, tall - (r() < 0.35 ? 1 : 0) - (abs(j) === 3 && r() < 0.4 ? 1 : 0)),
          v = vm + j * (WIDE + 0.12);
        for (let k = 0; k < h; k++) {
          // a box of ribbed steel: its top a plain face, its sides and doors one picture each, in the box's own colour
          const ci = (r() * BOX.length) | 0,
            col = BOX[ci],
            side = S.box[r() < 0.45 ? 0 : 1 + ((r() * (S.box.length - 1)) | 0)];
          m.at(G(u + LONG / 2, v, GROUND + k * 2.62));
          m.set(col, 0.04, 0.12).box(0, 0, 0, WIDE, 2.6, LONG, 'dlrfb');
          m.set(BOXL[ci], 0, 0.12, 8);
          for (const turn of [PI / 2, -PI / 2]) {
            m.push(new THREE.Matrix4().makeRotationY(turn));
            m.sign(side, 0, 0, WIDE / 2, LONG, 2.6);
            m.pop();
          }
          for (const turn of [0, PI]) {
            m.push(new THREE.Matrix4().makeRotationY(turn));
            m.sign(S.doors, 0, 0, LONG / 2, WIDE, 2.6);
            m.pop();
          }
        }
      }
    }
    yield;
  }
  // the islands inside the three hairpins: a mast on each
  for (let i = 0; i < 3; i++) {
    const [u, v] = uv(mid(...P.turns[i])),
      c = [i % 2 ? u + 20 : u - 20, v];
    mast(ctx, c[0] + (i % 2 ? -3 : 3), c[1], 26, '#ffc070', 2.2);
  }
  // the gate: a frame over the road with the port's name, a hut beside it
  {
    const l = P.gate - 14,
      w = wideAt(l);
    m.at(ON(l));
    m.set('#e0562c', 0.2, 0.2)
      .box(-w - 1.2, 0, 0, 0.7, 7.4, 0.7)
      .box(w + 1.2, 0, 0, 0.7, 7.4, 0.7)
      .box(0, 6.6, 0, w * 2 + 3.1, 0.8, 0.8, '');
    m.set('#20242c').box(0, 7.4, 0, 14.6, 2.6, 0.4, '');
    for (const turn of [0, PI]) {
      m.push(new THREE.Matrix4().makeRotationY(turn));
      m.set('#ffffff', 1.4, 0, 1).sign(S.port, 0, 7.5, 0.22, 14.2, 2.4);
      m.pop();
    }
    m.set('#d8d4c8', 0.05).box(w + 4.4, 0, -4, 3.4, 2.9, 4.6);
    m.set('#bfe6ff', 2).box(w + 4.4, 1.1, -4, 3.44, 1, 4.64, 'td');
  }
  yield;
  // two cranes on the east quay, their booms out over a ship
  const g = ctx.glow,
    red = '#c8453a';
  for (const v of [LEGV[3] + 8, LEGV[0] - 10]) {
    m.at(G(538, v, GROUND)); // local -z points out to sea (+u)
    m.set(red, 0.14, 0.1);
    for (const x of [-9, 9]) for (const z of [-11, 11]) m.box(x, 0, z, 1.6, 42, 1.6);
    m.box(0, 20, -11, 19, 1.4, 1.4, '').box(0, 20, 11, 19, 1.4, 1.4, '');
    m.box(0, 41, 0, 20, 2.2, 24, '');
    m.box(0, 43, -26, 3.2, 2.6, 92, '');
    m.set('#e8e4dc', 0.14).box(0, 45.6, 6, 8, 6, 12, '');
    m.set(red, 0.14).bar([0, 66, 2], [0, 46, -66], 0.7).bar([0, 66, 2], [0, 46, 18], 0.7).box(0, 45, 2, 1.4, 21, 1.4, '');
    for (let z = -70; z <= 18; z += 14) dot(m, 0, 42.6, z, SODIUM, 5, 0.6);
    dot(m, 0, 66.8, 2, RED, 6, 0.8);
    halo(g.at(G(538, v, GROUND)), 0, 43, -30, SODIUM, 26, 0.2);
  }
  // the ship: a long hull under the booms, boxes on its deck, a lit house aft
  {
    m.at(G(586, mid(LEGV[0], LEGV[3]), SEA, PI / 2)); // along the quay
    m.set('#27324a', 0.04, 0.2).box(0, -1, 0, 34, 9, 250, 'd');
    m.set('#7a1c2a', 0.04).box(0, -1, 0, 34.2, 2.2, 250.2, 'd');
    for (let z = -100; z < 70; z += 13)
      for (let x = -13; x <= 13; x += 2.62) {
        const h = Math.floor(r() * 4);
        for (let k = 0; k < h; k++) m.set(BOX[(r() * BOX.length) | 0], 0.04, 0.12).box(x, 8 + k * 2.62, z, 2.5, 2.6, 12.2, 'd');
      }
    m.building(0, 8, 104, 30, 20, 20, { wall: '#d8dce6', style: 0, seed: 0.37, bright: 1.4, cw: 2.6, fh: 2.8 });
    m.set(red, 0.2).cyl(0, 28, 108, 3, 2.6, 8, 8);
    dot(m, 0, 37, 108, RED, 5, 0.7);
  }
  yield;
}

/** What lies round about: a ramp on legs along the far side, sheds on the shore, towers and a bridge across the water */
function* around(ctx) {
  const m = ctx.sky,
    g = ctx.glow,
    r = rng(2207);
  // a ramp that leaves the Wangan before the pier and runs round the car park's far side, out over the water
  const o = wangan.path.at(12660),
    ring = new Path(
      [
        [60, 0],
        [140, -1 / 90],
        [250, 0],
        [94, 1 / 60],
        [640, 0],
        [300, -1 / 900],
      ],
      { x: o.x - cos(o.a) * 15, z: o.z - sin(o.a) * 15, a: o.a },
    ).climb([
      [0, 0],
      [80, -0.03],
      [260, -0.03],
      [330, 0],
      [600, 0],
      [700, 0.02],
      [1100, 0.02],
      [1500, 0],
    ]),
    lift = { pos: (s, x, y, q) => ring.pos(s, x, y + HIGH, q) };
  for (let s = 0; s < ring.len; s += 60) {
    const e = min(ring.len, s + 60);
    for (const side of [-1, 1]) barrier(m, lift, s, e, side, () => 5, '#ffc070', -1.4);
    strip(
      m.set('#5c5a6e', 0.05, 0.05),
      lift,
      s,
      e,
      () => [
        [5.42, -1.4],
        [-5.42, -1.4],
      ],
      6,
    );
    yield;
  }
  for (let s = 20; s < ring.len; s += 34) {
    const y = ring.y(s) + HIGH;
    m.at(ring.frame(s, 0, HIGH))
      .set(CONCRETE, 0.04)
      .box(0, SEA - y, 0, 2.2, y - SEA - 1.4, 2.2, 'td')
      .box(0, -2.5, 0, 9.6, 1.1, 2.4, '');
    if (s % 68 === 20) {
      m.set(STEEL, 0, 0.2).cyl(5.6, 0, 0, 0.14, 0.09, 8.6, 5, false);
      dot(m, 4, 8.5, 0, '#ffc070', 7, 0.6);
      halo(g.at(ring.frame(s, 0, HIGH)), 4, 8.5, 0, '#ffc070', 4.2, 0.32);
    }
  }
  yield;
  // sheds and yards on the shore, behind the Wangan
  for (let u = -560; u < 1000; u += 64) {
    const wd = 26 + r() * 30,
      h = 9 + r() * 10 + (r() < 0.25 ? 18 + r() * 26 : 0),
      v = -70 - r() * 60 - wd / 2;
    if (abs(u - 212) < 60 || (u > 250 && u < 470 && v > -230)) continue; // the way back up runs there
    m.at(G(u, v, GROUND));
    m.building(0, 0, 0, wd, h, 40 + r() * 16, {
      wall: ['#3a3848', '#42404c', '#35394a', '#4a4450'][(r() * 4) | 0],
      style: h > 22 ? 1 : 3,
      seed: r(),
      bright: 0.9,
      cw: 3.2,
      fh: 3.4,
    });
    dot(m, wd / 2 + 3, 9, 0, SODIUM, 5, 0.5);
  }
  yield;
  // sheds on this side of it too, between the Wangan and the pier, clear of the helix
  for (const [u, v, wd, dp, h] of [
    [-70, 70, 46, 30, 12],
    [-64, 150, 40, 44, 15],
    [290, 60, 70, 34, 13],
    [400, 62, 60, 36, 11],
    [480, 96, 44, 30, 17],
  ]) {
    m.at(G(u, v, GROUND));
    m.building(0, 0, 0, dp, h, wd, { wall: '#3d3b4a', style: 3, seed: r(), bright: 1, cw: 3.2, fh: 3.4 });
  }
  yield;
  // across the water: the towers of Yokohama, far off, and a bridge between two of them
  for (let i = 0; i < 34; i++) {
    const u = -900 + i * 62 + r() * 30,
      v = 1250 + r() * 500,
      h = 40 + r() * r() * 190,
      wd = 26 + r() * 30;
    m.at(G(u, v, SEA));
    m.building(0, 0, 0, wd, h, wd, {
      wall: ['#343a52', '#3a3550', '#2e3a4c'][(r() * 3) | 0],
      style: (r() * 3) | 0,
      seed: r(),
      bright: 1.5,
      cw: 3.6,
      fh: 4,
    });
    if (h > 120) dot(m, 0, h + 2, 0, RED, 6, 1.4);
  }
  m.at(G(1500, 700, SEA, -0.5));
  for (const z of [-260, 260]) {
    m.set('#c9d2e6', 0.2, 0.1).box(0, 0, z, 6, 150, 8, 'd');
    dot(m, 0, 152, z, RED, 6, 1.6);
    for (let k = 1; k <= 6; k++) for (const e of [-1, 1]) m.set('#9fb4ff', 0.5).bar([0, 60 + k * 14, z], [0, 52, z + e * k * 40], 0.5, 4);
  }
  m.set('#4a5266', 0.05).box(0, 48, 0, 20, 4, 1300, '');
  for (let z = -640; z <= 640; z += 40) dot(m, 0, 54, z, '#ffc070', 6, 1.2);
  // ships at anchor
  for (const [u, v, len, yaw] of [
    [-420, 520, 150, 0.4],
    [240, 820, 210, -0.2],
    [900, 420, 170, 1.2],
  ]) {
    m.at(G(u, v, SEA, yaw));
    m.set('#3a2226', 0.05, 0.2).box(0, -1, 0, len * 0.14, 8, len, 'd');
    m.building(0, 7, len * 0.33, len * 0.12, 13, len * 0.16, { wall: '#d8dce6', style: 0, seed: r(), bright: 1.4, cw: 2.6, fh: 2.8 });
    for (const z of [-len * 0.42, -len * 0.15, len * 0.1]) dot(m, 0, 15, z, WARM, 5, 0.6);
    dot(m, 0, 28, len * 0.36, RED, 5, 0.6);
  }
  yield;
}

/** The helix's middle: a round core with a lit collar, and the place's name on a mast for whoever comes down */
function* core(ctx, S) {
  const m = ctx.deck,
    [u, v] = CORE;
  m.at(G(u, v, GROUND));
  m.set('#3d3b4a', 0.03).cyl(0, 0, 0, 7, 7, HIGH + 6, 16);
  for (const y of [7, 14, 21]) m.set('#ffcf8a', 1.4).cyl(0, y, 0, 7.06, 7.06, 0.5, 16, false);
  m.set(STEEL, 0, 0.3).cyl(0, HIGH + 6, 0, 0.3, 0.2, 9, 6, false);
  for (let i = 0; i < 3; i++) {
    m.push(new THREE.Matrix4().makeRotationY((i * 2 * PI) / 3));
    m.set('#20242c').box(0, HIGH + 9, 2.6, 9.2, 4.2, 0.3, '');
    m.set('#ffffff', 1.6, 0, 1).sign(S.pa, 0, HIGH + 9.2, 2.78, 8.8, 3.8);
    m.pop();
  }
  dot(m, 0, HIGH + 15.4, 0, RED, 6, 0.5);
  yield;
}

/** Every lettered thing, drawn once */
function* signs(atlas) {
  const say = (c, t, x, y, size, col) => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size)),
    centre = (c, t, w, y, size, col) => say(c, t, (w - Atlas.measure(t, size)) / 2, y, size, col),
    plate = (w, h, bg, edge, rows) =>
      atlas.draw(w, h, c => {
        c.fillStyle = edge;
        c.fillRect(0, 0, w, h);
        c.fillStyle = bg;
        c.fillRect(3, 3, w - 6, h - 6);
        for (const [t, y, size, col] of rows) centre(c, t, w, y, size, col);
      }),
    S = {};
  S.name = plate(320, 32, '#16324a', '#e8ecf4', [['大黒パーキングエリア  DAIKOKU PA', 8, 16, '#ffffff']]);
  S.pa = plate(128, 56, '#0b5a3c', '#e4ece8', [
    ['大黒', 5, 32, '#ffffff'],
    ['DAIKOKU PA', 40, 12, '#d6efe2'],
  ]);
  yield;
  S.noren = plate(288, 28, '#27324a', '#27324a', [['そば  うどん  ラーメン', 6, 16, '#f4f0e6']]);
  S.menu = atlas.draw(48, 72, c => {
    c.fillStyle = '#f4f0e6';
    c.fillRect(0, 0, 48, 72);
    for (const [t, i] of [
      ['そば', 0],
      ['うどん', 1],
      ['カレー', 2],
    ])
      Atlas.text(c, t, 4, 6 + i * 22, '#7a1c2a', 12);
  });
  // a container's side and its doors, in greys: the box's colour is laid over them. Three shipping lines and a plain one
  const steel = (w, h, more) =>
    atlas.draw(w, h, c => {
      c.fillStyle = '#f6f6f6';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#c4c4c4';
      for (let x = 2; x < w - 2; x += 3) c.fillRect(x, 2, 1, h - 4);
      c.fillStyle = '#8e8e8e';
      c.fillRect(0, 0, w, 2);
      c.fillRect(0, h - 2, w, 2);
      c.fillRect(0, 0, 2, h);
      c.fillRect(w - 2, 0, 2, h);
      more?.(c);
    });
  S.box = [
    steel(122, 26),
    ...['SEIKAI', 'HOSHIMI LINE', 'KAMOME'].map((t, i) =>
      steel(122, 26, c => {
        const tw = Atlas.measure(t, 12);
        c.fillStyle = '#dcdcdc';
        c.fillRect(8, 6, tw + 6, 14);
        say(c, t, 11, 7, 12, i === 1 ? '#3a3a42' : '#ffffff');
        c.fillStyle = '#8e8e8e';
        c.fillRect(100, 5, 14, 7); // the plate with its number
      }),
    ),
  ];
  S.doors = atlas.draw(25, 26, c => {
    c.fillStyle = '#ececec';
    c.fillRect(0, 0, 25, 26);
    c.fillStyle = '#8e8e8e';
    c.fillRect(0, 0, 25, 2);
    c.fillRect(0, 24, 25, 2);
    c.fillRect(0, 0, 2, 26);
    c.fillRect(23, 0, 2, 26);
    c.fillRect(12, 2, 1, 22);
    c.fillStyle = '#ffffff';
    for (const x of [5, 9, 15, 19]) c.fillRect(x, 3, 1, 20); // the locking bars
    c.fillStyle = '#6e6e6e';
    for (const x of [4, 8, 14, 18]) c.fillRect(x, 13, 3, 2);
  });
  yield;
  // the machines' fronts: rows of tins and bottles, a strip of buttons
  S.vend = [
    ['#f4f0e6', ['#c8453a', '#3a72a8', '#c98a35', '#4a8a6a']],
    ['#27324a', ['#e6e2dc', '#ffcf3a', '#c8453a', '#9fe8ff']],
    ['#7a1c2a', ['#f4f0e6', '#ffcf3a', '#e6e2dc', '#c98a35']],
  ].map(([bg, tins]) =>
    atlas.draw(30, 44, c => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 30, 44);
      for (let row = 0; row < 3; row++)
        for (let k = 0; k < 6; k++) {
          c.fillStyle = tins[(k + row * 3) % tins.length];
          c.fillRect(2 + k * 4.5, 3 + row * 10, 3, 7);
        }
      c.fillStyle = '#101018';
      c.fillRect(2, 34, 26, 7);
      c.fillStyle = '#ffcf3a';
      c.fillRect(20, 36, 5, 3);
    }),
  );
  yield;
  S.trucks = plate(112, 48, '#1a3fa8', '#e8ecf4', [
    ['大型', 4, 24, '#ffffff'],
    ['Lorries', 30, 12, '#dfe8ff'],
  ]);
  S.foot = plate(224, 96, '#0b5a3c', '#e4ece8', [
    ['駐車場  売店', 10, 28, '#ffffff'],
    ['Parking  Rest house', 44, 12, '#d6efe2'],
    ['この先 左', 66, 16, '#ffd24a'],
  ]);
  S.gate = plate(224, 96, '#0b5a3c', '#e4ece8', [
    ['コンテナふ頭', 10, 28, '#ffffff'],
    ['Container terminal', 44, 12, '#d6efe2'],
    ['湾岸線 東京  Wangan, Tokyo', 66, 16, '#ffd24a'],
  ]);
  S.home = plate(224, 96, '#0b5a3c', '#e4ece8', [
    ['湾岸線 東京', 10, 28, '#ffffff'],
    ['Wangan, Tokyo', 44, 12, '#d6efe2'],
    ['入口  Entrance', 66, 16, '#ffd24a'],
  ]);
  yield;
  S.port = plate(384, 64, '#10203a', '#9fe8ff', [
    ['星海ロジスティクス  大黒ふ頭', 8, 24, '#9fe8ff'],
    ['SEIKAI LOGISTICS  DAIKOKU TERMINAL', 40, 12, '#d6efe2'],
  ]);
  yield;
  return S;
}

// ---------------------------------------------------------------- the world
/** The steps that build it: js/worlds.js takes a few a frame */
export function* daikokuSteps() {
  const DEF = { id: 'daikoku', name: 'Daikoku pier', jp: '大黒ふ頭', road: 'Daikoku pier', kind: 'express', ...LOOK },
    group = new THREE.Group(),
    midG = new THREE.Group(),
    atlas = new Atlas(1024),
    mat = nightMaterial({ map: atlas.tex }),
    glowMat = glowMaterial(),
    lights = [],
    ctx = {
      group,
      atlas,
      mat,
      lights,
      deck: new Mason(),
      park: new Mason(),
      port: new Mason(),
      sky: new Mason(),
      land: new Mason(),
      glow: new Mason(),
    },
    S = yield* signs(atlas);
  yield* road(ctx);
  const ends = [];
  for (const Y of DOWN8) {
    const e = yield* bend(ctx, Y);
    group.add(e.group);
    ends.push(e);
    yield;
  }
  yield* core(ctx, S);
  yield* ground(ctx);
  yield* viaduct(ctx);
  yield* park(ctx, S);
  yield* port(ctx, S);
  yield* around(ctx);
  // while its slip roads are shut: a row of blocks across the foot of the helix and of the climb
  const shut = new THREE.Group(),
    sm = new Mason();
  for (const [s, way] of [
    [SHUT[0], -1],
    [SHUT[1], 1],
  ]) {
    const l = s - onRoad(0),
      w = wideAt(l);
    for (let x = -w + 1, i = 0; x < w - 0.4; x += 2.05, i++) {
      sm.at(ON(l + way * 0.5, x));
      sm.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
      sm.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
  }
  shut.add(sm.mesh(mat));
  shut.visible = !streets.ramps;
  ends[0].gap.on = v => (shut.visible = !v);
  group.add(shut);
  yield;
  for (const k of ['land', 'sky', 'deck', 'park', 'port']) {
    if (!ctx[k].empty) group.add(ctx[k].mesh(mat));
    yield;
  }
  const usual = ctx.usual.mesh(mat);
  group.add(usual);
  const lit = ctx.glow.mesh(glowMat);
  lit.renderOrder = 10;
  group.add(lit, midG);
  const some = [],
    rm = pierRm();
  return {
    mid: midG,
    def: DEF,
    path: pier.path,
    group,
    rm,
    rms: [rm, ...ends.map(e => e.rm)],
    lights,
    ends,
    usual, // the cars in the rows by the rest house on a night without the meet
    live: {
      update(dt, t, o) {
        // (on one of the two bends this s is not the pier road's, but there nobody asks for the ground)
        if (o && Number.isFinite(o.s)) pier.floor(o.s);
      },
    },
    // lamps by place: the helix lies over itself and the road runs beside itself all the way
    near(x, z, r, y = 0) {
      some.length = 0;
      for (const l of lights) if (l.y > y - 9 && (l.x - x) ** 2 + (l.z - z) ** 2 < (r + l.r * 0.5) ** 2) some.push(l);
      return some;
    },
    ground: pier.ground,
    mirror: pier.mirror,
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat,
    mats: [mat, glowMat],
    owns: [atlas.tex],
  };
}
/** Its road shaders on small pieces, for the start of the campaign: then no visit waits for one */
export function daikokuSample() {
  const group = new THREE.Group(),
    geo = new THREE.BufferGeometry(),
    f = (v, c) => new THREE.Float32BufferAttribute(v, c);
  geo.setAttribute('position', f([0, 0, 0, 1, 0, 0, 0, 0, 1], 3));
  geo.setAttribute('uv', f([0, 0, 1, 0, 0, 1], 2));
  geo.setAttribute('normal', f([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geo.setAttribute('wide', f([8, 8, 8, 8, 8, 8], 2));
  for (const m of [pierRm(), ...upRoads()]) {
    const o = new THREE.Mesh(geo, m);
    o.frustumCulled = false;
    group.add(o);
  }
  return group;
}
