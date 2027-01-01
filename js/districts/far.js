// A place of the big map (js/places.js), built a piece at a time while the player drives towards it and taken down again when
// he is far away: js/worlds.js takes one step a frame. What every such road has is made here from its js/farroad.js data
// (surface with its lanes, the two tunnels, walls, lamps, the land beside it); what makes it a place comes from `dress`.
import { THREE, Atlas, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { Yard } from '../mason.js';
import { TUN, buildRoad, buildTunnels, roadMaterial, light } from '../road.js';

/** Asphalt of an expressway of any width: as the city's in its tunnels, so that nothing changes at their mouths. Lane lines
 *  every 3.3 m from 3.75 out, as far as the width has room for them; vW is the half width on the left and on the right. */
export const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.18,w-.15,al), paint=0.; vec3 pc=vec3(.62,.6,.58);
      float lanes=step(al,w-.6); float wear=band(mod(al-2.1,3.3),.75,.28)+band(mod(al-2.1,3.3),2.55,.28); alb*=1.-.16*min(wear,1.)*lanes;
      float joint=band(mod(s,30.),0.,.04); alb*=1.-.35*joint*lanes; float patch_=step(.86,h21(vec2(floor(s/14.),floor(al/3.3))))*lanes; alb*=1.-.2*patch_;
      float dash=step(fract(s/20.),.4), out1=band(al,w-.7,.075);
      float l1=band(al,3.75,.07)*dash, l2=band(al,7.05,.07)*dash*smoothstep(9.3,10.3,w), l3=band(al,10.35,.07)*dash*smoothstep(12.6,13.6,w);
      paint=max(max(out1,band(al,.72,.07)),max(l1,max(l2,l3)));
      paint*=.55+.45*smoothstep(.25,.55,n2+.25*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85);
      alb=mix(alb,vec3(.105,.1,.11)*(.7+.5*n2),walk);`;

/** A strip of surface along the road. cols(s) gives its cross-section as [lat, y] from left to right, always the same number. */
export function* ribbon(far, from, to, every, cols, mat, group, piece = 240) {
  const { path, half } = far,
    w = new THREE.Vector3();
  for (let s0 = from; s0 < to; s0 += piece) {
    const s1 = Math.min(to, s0 + piece),
      st = Math.ceil((s1 - s0) / every),
      n = cols(s0).length,
      all = (st + 1) * n,
      P = new Float32Array(all * 3),
      T = new Float32Array(all * 2),
      N = new Float32Array(all * 3),
      W = new Float32Array(all * 2),
      I = new (all > 65535 ? Uint32Array : Uint16Array)(st * (n - 1) * 6);
    let v = 0,
      t = 0;
    for (let i = 0; i <= st; i++) {
      const s = s0 + ((s1 - s0) * i) / st,
        k = path.slope(s),
        { a } = path.at(s),
        l = Math.hypot(1, k);
      for (const [x, y] of cols(s)) {
        path.pos(s, x, y, w);
        P[v * 3] = w.x;
        P[v * 3 + 1] = w.y;
        P[v * 3 + 2] = w.z;
        T[v * 2] = x;
        T[v * 2 + 1] = s;
        N[v * 3] = (-Math.sin(a) * k) / l;
        N[v * 3 + 1] = 1 / l;
        N[v * 3 + 2] = (Math.cos(a) * k) / l;
        W[v * 2] = half(s, -1);
        W[v * 2 + 1] = half(s, 1);
        v++;
      }
      if (i)
        for (let c = 0; c + 1 < n; c++) {
          const p = (i - 1) * n + c,
            q = p + n;
          I[t++] = p;
          I[t++] = p + 1;
          I[t++] = q;
          I[t++] = p + 1;
          I[t++] = q + 1;
          I[t++] = q;
        }
    }
    const G = new THREE.BufferGeometry(),
      F = (a, c) => new THREE.BufferAttribute(a, c);
    G.setAttribute('position', F(P, 3));
    G.setAttribute('uv', F(T, 2));
    G.setAttribute('normal', F(N, 3));
    G.setAttribute('wide', F(W, 2));
    G.setIndex(F(I, 1));
    group.add(new THREE.Mesh(G, mat));
    yield;
  }
}

/** A concrete wall along both edges: a foot, a slope and a flat top, with a reflector every 24 m. from, to: where it stands.
 *  open(s, side): no wall here, something else stands at this edge */
function* barriers(ctx, from, to, open) {
  const { far, chunks } = ctx,
    { path, half } = far,
    I = new THREE.Matrix4(),
    PROF = [
      [0.1, 0, 0.1, 0.24, '#6f6c78'],
      [0.1, 0.24, 0.27, 0.6, '#85828e'],
      [0.27, 0.6, 0.31, 1.02, '#8f8c98'],
      [0.31, 1.02, 0.55, 1.02, '#a19eaa'],
      [0.55, 1.02, 0.58, 0, '#4f4c58'],
    ],
    STEP = 8;
  for (let a = from; a < to; a += STEP) {
    const b = Math.min(to, a + STEP),
      m = chunks.at(a).at(I);
    for (const side of [-1, 1]) {
      if (open?.(a, side)) continue;
      const p = (q, x, y) => {
        const v = path.pos(q, side * (half(q, side) + x), y);
        return [v.x, v.y, v.z];
      };
      m.at(I);
      for (const [x0, y0, x1, y1, col] of PROF) {
        const q = [p(a, x0, y0), p(b, x0, y0), p(b, x1, y1), p(a, x1, y1)];
        m.set(col, 0, 0.12);
        side > 0 ? m.quad(q[1], q[0], q[3], q[2]) : m.quad(...q);
      }
      if (Math.round(a / STEP) % 3 === 0) {
        // amber on the right of each driver, white on the left: one small plate, lit from within so that it shows without headlamps
        const f = path.frame(a + 1, side * (half(a + 1, side) + 0.2), 0.66, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        chunks
          .at(a)
          .at(f)
          .set(side > 0 ? '#ffb040' : '#f4f0e0', 1.6)
          .box(0, 0, 0, 0.16, 0.1, 0.03, 'd');
      }
    }
    if (Math.round(a / STEP) % 25 === 24) yield;
  }
}

/** Tall lamps on both sides in turn, their arms over the kerb lane */
export function* lamps(ctx, from, to, { gap = 44, color = '#ffc070', power = 1, skip = null } = {}) {
  const { far, chunks, glows, lights } = ctx,
    { path, half } = far,
    c = lin(color),
    H = 11;
  let i = 0;
  for (let s = from; s < to; s += gap / 2, i++) {
    const sd = i % 2 ? 1 : -1;
    if (skip?.(s, sd)) continue; // something else stands at this edge
    const lat = sd * (half(s, sd) + 0.85),
      arm = 3.4,
      q = -sd,
      m = chunks.at(s).at(path.frame(s, lat, 0));
    m.set('#555466', 0, 0.3)
      .cyl(0, 0, 0, 0.2, 0.15, 1.1, 8)
      .cyl(0, 1.1, 0, 0.1, 0.07, H - 1.6, 7, false)
      .tube(
        [
          [0, H - 0.6, 0],
          [q * 0.3, H - 0.12, 0],
          [q * 1.1, H + 0.02, 0],
          [q * arm, H + 0.1, 0],
        ],
        0.05,
        6,
      );
    m.set('#2c2b3a').box(q * arm, H - 0.05, 0, 1.1, 0.17, 0.4, '');
    m.set(
      c.map(v => v * 0.8 + 0.2),
      7,
    ).quad(
      [q * arm - 0.5, H - 0.06, -0.17],
      [q * arm + 0.5, H - 0.06, -0.17],
      [q * arm + 0.5, H - 0.06, 0.17],
      [q * arm - 0.5, H - 0.06, 0.17],
    );
    glows
      .at(s)
      .at(path.frame(s, lat, 0))
      .set(c, 0.14, 1)
      .cyl(q * arm, 0.05, 0, 4.4, 0.24, H - 0.15, 14, false);
    light(lights, path, s, lat + q * arm, H - 0.1, { color, reach: 34, power: power * 2.7, down: 1 });
    if (i % 24 === 23) yield;
  }
}

const hash = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  },
  smooth = t => t * t * (3 - 2 * t);
/** Soft noise along one number, 0 to 1 */
export function noise(x, seed = 0) {
  const i = Math.floor(x),
    f = smooth(x - i);
  return hash(i, seed) * (1 - f) + hash(i + 1, seed) * f;
}
const DIST = [0.9, 3, 12, 40, 110, 300], // metres out from the wall
  UP = [0, 0.3, 4.5, 17, 40, 78],
  DROP = [0, -1.6, -8, -21, -33, -26],
  FLAT = [0, -0.35, -0.8, -1, 2.5, 16],
  ROUGH = [0, 0, 0.7, 3.2, 9, 22];
/** How high the land lies beside the road: k is the column, r from -1 (falls away) over 0 (level) to 1 (rises) */
export const landY = (s, side, k, r) =>
  (r > 0 ? FLAT[k] + (UP[k] - FLAT[k]) * r : FLAT[k] + (DROP[k] - FLAT[k]) * -r) +
  ROUGH[k] * (noise(s / 90 + k * 7.3, side * 3 + 11) - 0.5 + 0.5 * (noise(s / 23, side + k) - 0.5));
/** The land on both sides, out to 300 m: lit by the sky only. shape(s, side): -1 to 1. tone(s, side, k): its colour */
/** height(s, side, k, r): its own profile in place of landY; base(s): what it hangs from in place of the road's height */
function* land(ctx, from, to, shape, tone, height = landY, floor = null) {
  const { far, lands } = ctx,
    { path, half } = far,
    I = new THREE.Matrix4(),
    STEP = 16,
    n = DIST.length;
  for (let s0 = from; s0 < to; s0 += 240) {
    const s1 = Math.min(to, s0 + 240),
      rows = Math.ceil((s1 - s0) / STEP),
      m = lands.at(s0).at(I);
    for (const side of [-1, 1]) {
      const base = [];
      for (let i = 0; i <= rows; i++) {
        const s = s0 + ((s1 - s0) * i) / rows,
          r = shape(s, side),
          p = path.at(s),
          rx = Math.cos(p.a) * side,
          rz = Math.sin(p.a) * side,
          w = half(s, side),
          y0 = floor ? floor(s) : p.y,
          ys = DIST.map((_, k) => height(s, side, k, r));
        for (let k = 0; k < n; k++) {
          const d = w + DIST[k],
            lo = Math.max(0, k - 1),
            hi = Math.min(n - 1, k + 1),
            sl = (ys[hi] - ys[lo]) / (DIST[hi] - DIST[lo]),
            l = Math.hypot(1, sl);
          m.set(tone(s, side, k, r), 0, 0, 0, 0);
          const v = m.vert(p.x + rx * d, y0 + ys[k], p.z + rz * d, (-sl * rx) / l, 1 / l, (-sl * rz) / l);
          if (!k) base.push(v);
        }
        if (i)
          for (let k = 0; k + 1 < n; k++) {
            const a = base[i - 1] + k,
              b = base[i] + k;
            side < 0 ? m.i.push(a, b, a + 1, a + 1, b, b + 1) : m.i.push(a, a + 1, b, a + 1, b + 1, b); // (seen from above)
          }
      }
    }
    yield;
  }
}

/** A sign bridge over the whole road: one board for each direction, each over its own side. boards: {out, back} as atlas rects */
export function gantry(ctx, s, boards) {
  const { far, chunks } = ctx,
    { path, half } = far,
    wl = half(s, -1) + 1,
    wr = half(s, 1) + 1,
    m = chunks.at(s).at(path.frame(s, 0, 0)),
    steel = '#4c5560';
  m.set(steel, 0, 0.25);
  for (const x of [-wl, wr]) m.box(x, 0, 0, 0.5, 7.9, 0.5).box(x, 0, 0, 0.9, 1.1, 0.9);
  // a truss: two chords and the bars between them
  for (const y of [7.1, 7.8]) m.box((wr - wl) / 2, y, 0, wl + wr, 0.16, 0.36, '');
  for (let x = -wl + 1; x < wr; x += 1.6) m.bar([x, 7.2, 0], [x + 0.8, 7.85, 0], 0.07).bar([x + 0.8, 7.85, 0], [x + 1.6, 7.2, 0], 0.07);
  // boards 9 m wide over each carriageway; local +z faces a driver going towards higher s
  for (const [rect, x, turn] of [
    [boards.back, -(wl - 1) / 2 - 0.4, 0],
    [boards.out, (wr - 1) / 2 + 0.4, Math.PI],
  ]) {
    if (!rect) continue;
    const bw = 8.6,
      bh = (bw * rect.h) / rect.w;
    m.move(x, 0, 0, turn);
    // the face towards nobody is plain: never one surface just behind another
    m.set('#27303a', 0.03).quad([bw / 2, 5.7, -0.05], [-bw / 2, 5.7, -0.05], [-bw / 2, 5.7 + bh, -0.05], [bw / 2, 5.7 + bh, -0.05]);
    m.set('#ffffff', 1.15, 0, 1).sign(rect, 0, 5.7, 0.05, bw, bh);
    // two small lamps that light it from below, steady
    for (const lx of [-2.6, 2.6]) m.set('#fff0d0', 3).box(lx, 5.36, 0.5, 0.5, 0.08, 0.16, '');
    m.pop();
  }
}
/** A green board with a name, its reading and how far it is */
export function board(atlas, rows) {
  const W = 256,
    H = 30 + rows.length * 42;
  return atlas.draw(W, H, c => {
    const say = (t, x, y, size, col = '#ffffff') => [0, 1].forEach(k => Atlas.text(c, t, x + k, y, col, size));
    c.fillStyle = '#e4ece8';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#0b5a3c';
    c.fillRect(2, 2, W - 4, H - 4);
    rows.forEach(([jp, name, km], i) => {
      const y = 12 + i * 42;
      say(jp, 14, y, 24);
      say(name, 14, y + 25, 12, '#d6efe2');
      if (km != null) {
        const t = String(km),
          x = W - 40 - Atlas.measure(t, 24);
        say(t, x, y + 4, 24);
        say('km', W - 34, y + 14, 12, '#d6efe2');
      }
      if (i) {
        c.fillStyle = '#7fb89e';
        c.fillRect(12, y - 7, W - 24, 1);
      }
    });
  });
}

const KEPT = {};
/** The road shaders of a place, made once: with `dress` they are created, without it only looked up */
function keptOf(place, dress) {
  const DEF = { kind: 'express' };
  return (KEPT[place.id] ||= {
    inside: roadMaterial(DEF, place.road.path, []),
    open: roadMaterial({ ...DEF, surface: dress.surface || SURFACE, puddle: dress.puddle, level: dress.level }, place.road.path, []),
  });
}
/** Two small pieces of road that use them, to draw once out of sight when the campaign opens: then no visit waits for a shader */
export function sample(place, dress) {
  const { inside, open } = keptOf(place, dress),
    group = new THREE.Group(),
    G = new THREE.BufferGeometry(),
    F = (v, c) => new THREE.Float32BufferAttribute(v, c);
  G.setAttribute('position', F([0, 0, 0, 1, 0, 0, 0, 0, 1], 3));
  G.setAttribute('uv', F([0, 0, 1, 0, 0, 1], 2));
  G.setAttribute('normal', F([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  G.setAttribute('wide', F([8, 8, 8, 8, 8, 8], 2));
  for (const m of [inside, open]) {
    const o = new THREE.Mesh(G, m);
    o.frustumCulled = false;
    group.add(o);
  }
  return group;
}
/**
 * The steps that build a place. place: an entry of PLACES with `road` and `look`.
 * dress: {surface, shape(s, side), tone(s, side, k, r), lamps: [[from, to, options]...], *more(ctx)} from the place's own file.
 * A long road is built in parts: dress.parts [[from, to]...] in the order of building, *part(ctx, from, to) what stands along
 * one of them, open(s, side) where the wall is left out, *first(ctx) what must be drawn before anything else (its signs),
 * height and base for land of its own shape (see `land`), done(world, ctx) once the first part stands (it may be a generator).
 * No `shape`: the place makes its land itself. next(rest): which of the parts left comes next, for a road that may be entered
 * anywhere; then world.lacks(s) says whether something near s is still missing.
 * Yields between pieces and returns the world, as the districts do, once the first part stands. The others come from
 * world.more: a generator that yields nothing, or a list of meshes that are ready to be added (js/worlds.js).
 */
export function* farSteps(place, dress) {
  const far = place.road,
    { path } = far,
    L = path.len,
    DEF = { id: place.id, name: place.name, jp: place.jp, road: place.name, kind: 'express', ...place.look },
    group = new THREE.Group(),
    mid = new THREE.Group(),
    atlas = new Atlas(dress.sheet || 1024), // sheet: a place with many signs needs more room for them
    glow = glowMaterial(),
    lights = [],
    mats = [],
    parts = dress.parts || [[TUN, L - TUN]],
    // the two road shaders are kept between visits: they hold nothing on the card but their program, and making that
    // again is the one thing that cannot be cut into small pieces
    { inside, open } = keptOf(place, dress),
    cols = s => {
      const l = far.half(s, -1),
        r = far.half(s, 1);
      return [
        [-l - 0.9, 0],
        [-l, 0],
        [-l / 2, 0],
        [0, 0],
        [r / 2, 0],
        [r, 0],
        [r + 0.9, 0],
      ];
    };
  inside.userData.kept = open.userData.kept = true;
  /** One part of the road, from a to b: into `to` (the group, or a list of meshes for later). Each part has a material of its
   *  own, because its colours are packed into a table of its own (js/pack.js) */
  function* part(a, b, to, n) {
    const mat = nightMaterial({ map: atlas.tex }),
      seen = lights.length,
      ctx = {
        far,
        path,
        place,
        group: to,
        atlas,
        mat,
        rm: open,
        glow,
        lights,
        median: new Yard(90),
        chunks: new Yard(220),
        glows: new Yard(220),
        lands: new Yard(240),
        rand: rng(place.di * 131 + 7 + n * 17),
      },
      head = a <= TUN,
      tail = b >= L - TUN;
    mats.push(mat);
    if (!n) {
      to.add(
        buildRoad(DEF, path, inside, [
          [0, TUN],
          [L - TUN, L],
        ]),
      );
      yield;
      if (dress.first) yield* dress.first(ctx);
    }
    yield* ribbon(far, a, b, 5, cols, open, to);
    for (const end of [0, 1])
      if (end ? tail : head) {
        buildTunnels(ctx, [end]);
        yield;
      }
    yield* barriers(ctx, a, b, dress.open);
    for (const [la, lb, o] of dress.lamps || [[TUN + 20, L - TUN - 10]])
      if (Math.max(la, a) < Math.min(lb, b)) yield* lamps(ctx, Math.max(la, a), Math.min(lb, b), o);
    if (dress.shape) yield* land(ctx, head ? TUN - 40 : a, tail ? L - TUN + 40 : b, dress.shape, dress.tone, dress.height, dress.base);
    if (dress.part) yield* dress.part(ctx, a, b);
    if (dress.more && n === parts.length - 1) yield* dress.more(ctx);
    for (const [chunks, material, order] of [
      [ctx.chunks, mat, 0],
      [ctx.lands, mat, 0],
      [ctx.glows, glow, 10],
    ])
      for (const [k, m] of chunks.map)
        if (!m.empty) {
          const o = m.mesh(material);
          o.renderOrder = order;
          o.userData.at = (k + 0.5) * chunks.len; // where along the road it stands, for a place that hides what is far off
          to.add(o);
          yield;
        }
    if (lights.length > seen) lights.sort((p, q) => p.s - q.s);
    return ctx;
  }
  const rest = parts.map((_, i) => i),
    take = () => rest.splice(dress.next ? dress.next(rest.map(i => parts[i])) : 0, 1)[0],
    one = take();
  const ctx = yield* part(...parts[one], group, 0);
  group.add(mid);
  const w = {
    mid,
    def: DEF,
    path,
    group,
    rm: open,
    rms: [inside, open],
    lights,
    live: {},
    ground: far.ground,
    mirror: far.mirror,
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat: ctx.mat,
    mats,
    owns: [atlas.tex], // what must be given back besides geometry and materials when the place is taken down
  };
  if (dress.next)
    w.lacks = s =>
      rest.some(i => s > parts[i][0] - 700 && s < parts[i][1] + 700) || (w.doing && s > w.doing[0] - 700 && s < w.doing[1] + 700);
  else if (parts.length > 1) w.reach = parts[0][1]; // how far along the road it stands so far
  if (parts.length > 1)
    w.more = (function* () {
      for (let n = 1; n < parts.length; n++) {
        const list = [],
          i = take();
        w.doing = parts[i];
        yield* part(...parts[i], { add: o => list.push(o) }, n);
        yield list;
        w.doing = null;
        if (!dress.next) w.reach = parts[i][1]; // (it is on the card and shown by now)
      }
    })();
  const end = dress.done?.(w, ctx);
  if (end?.next) yield* end; // (one that takes its time: a generator)
  return w;
}
