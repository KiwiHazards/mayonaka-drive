// The world of Shibuya and Harajuku (di 12): what stands along the road of js/shibuya.js, built a little a frame (js/districts/far.js).
// Aoyama's offices, the avenue of trees with its footbridge, the corner at Jingumae, the arch over the shopping lane and the wooden
// station, a back lane, Koen-dori with the steps of Spain-zaka, the great crossing with its six ways, the bars under the railway,
// Dogenzaka, the small hotels on the hill, Yamate-dori. Houses: shibuya-town.js, everything painted: shibuya-paint.js
import { THREE, Mesher, rng, pick, lin, clamp } from '../kit.js';
import { TUN, light } from '../road.js';
import { RAMPS } from '../net.js';
import { PLACES } from '../places.js';
import { SHIBUYA, PLACE, CROSS, road, path, half, begin, nextPart } from '../shibuya.js';
import { Mason, Yard, tidy } from '../mason.js';
import { stood, gathered } from '../crowd.js';
import { farSteps, sample } from './far.js';
import { surfaceOf, buildEnd, hollow } from './ramps.js';
import { project } from '../ramps.js';
import * as K from './quarters/common.js';
import { paint, pictures, screens, art } from './shibuya-paint.js';
import {
  STYLE,
  into,
  house,
  block,
  arcade,
  screen,
  drum,
  alley,
  strings,
  hotel,
  station,
  face,
  fuel,
  diner,
  tree,
} from './shibuya-town.js';

const { PI, sin, cos, abs, min, max, hypot, round, floor, ceil } = Math,
  L = path.len,
  C = PLACE.cross,
  Q = PI / 2,
  X = RAMPS.find(x => x.id === 'shibuya-in'),
  M4 = () => new THREE.Matrix4(),
  NONE = M4();
let rm = null, // the surface of the slip road's last stretch, kept between visits for its program
  pics = null; // the pictures of the screens

/** City asphalt: two lanes each way where there is room, one where there is not; at the crossing no lines but the stripes for the
 *  people, straight over and from corner to corner */
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.14,w-.11,al), paint=0.; vec3 pc=vec3(.66,.65,.63); float lanes=step(al,w-.3);
      alb*=.92+.16*n1; float wear=band(al,1.3,.3)+band(al,2.9,.3)+band(al,4.6,.3)+band(al,6.2,.3); alb*=1.-.13*min(wear,1.)*lanes; float seam=band(mod(s,36.),0.,.05); alb*=1.-.35*seam*lanes; float mend=step(.88,h21(vec2(floor(s/13.),floor(lat/3.3))))*lanes; alb*=1.-.2*mend;
      float q=s-${C.toFixed(1)}, aq=abs(q), plaza=step(aq,24.5), wide2=smoothstep(6.6,7.2,w);
      float mid=max(band(lat,.14,.055),band(lat,-.14,.055))*wide2+band(lat,0.,.07)*step(fract(s/8.),.55)*(1.-wide2); float dash=band(al,3.75,.06)*step(fract(s/10.),.5)*wide2; paint=max(mid,dash)*(1.-plaza)*(1.-smoothstep(9.,12.,w)*step(aq,48.)*0.);
      float bars=step(aq,21.)*step(16.6,aq)*step(fract(lat/1.1),.5)*step(al,w-1.2); bars=max(bars,step(al,22.6)*step(18.2,al)*step(aq,15.4)*step(fract(s/1.1),.5));
      vec2 dg=vec2(lat+q,lat-q)*.7071,dq=abs(dg); float over1=step(dq.x,2.3)*step(dq.y,20.); bars=max(bars,over1*step(fract(dg.y/1.1),.5)); bars=max(bars,(1.-over1)*step(dq.y,2.3)*step(dq.x,20.)*step(fract(dg.x/1.1),.5));
      bars=max(bars,band(aq,23.2,.22)*step(q*lat,0.)*step(al,w-.5)*(1.-step(al,.3)));
      for(int i=0;i<4;i++){ float z=i==0?${(PLACE.jingu - 6).toFixed(1)}:i==1?${(PLACE.arch - 24).toFixed(1)}:i==2?${(PLACE.steps + 22).toFixed(1)}:${(PLACE.dogen + 46).toFixed(1)}; float e=abs(s-z); bars=max(bars,step(e,2.)*step(fract(lat/1.1),.5)*step(al,w-.5)); bars=max(bars,band(e,4.2,.18)*step((s-z)*lat,0.)*step(al,w-.5)); paint*=step(4.6,e); }
      paint=max(paint,bars*step(al,min(w,24.75)-.4)); paint*=.5+.5*smoothstep(.2,.55,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.86);
      alb=mix(alb,vec3(.12,.115,.13)*(.7+.5*n2),walk);`;

// ---------------------------------------------------------------- where what stands
/** [from, to, manner of building, metres of pavement in front of it] */
const ZONES = [
  [TUN + 8, PLACE.avenue[0] - 30, 'aoyama', 4.6],
  [PLACE.avenue[0] - 30, PLACE.avenue[1] + 6, 'omote', 6.6],
  [PLACE.avenue[1] + 6, PLACE.cat[0] - 4, 'harajuku', 4.2],
  [PLACE.cat[0] - 4, PLACE.cat[1] + 12, 'cat', 1.9],
  [PLACE.cat[1] + 12, C - 66, 'koen', 4.2],
  [PLACE.gado[1] + 4, PLACE.hotels[0] - 24, 'dogen', 3.4],
  [PLACE.hotels[0] - 24, PLACE.hotels[1] + 10, 'hotels', 2.1],
  [PLACE.hotels[1] + 10, PLACE.yamate - 10, 'down', 2.6],
  [PLACE.yamate - 10, L - TUN - 8, 'yamate', 4.6],
];
const zoneAt = s => ZONES.find(z => s >= z[0] && s < z[1]) || (s < C ? ZONES[4] : ZONES[5]);
const paveAt = s => (abs(s - C) < 68 ? 6 : s > PLACE.gado[0] - 6 && s < PLACE.gado[1] + 4 ? 2.4 : zoneAt(s)[3]);
/** Kept free along the kerb: [from, to, side, or 0 for both] */
const HOLD = [
  [386, 668, -1], // the slip road from Shinjuku and its covered bend
  [PLACE.jingu - 14, PLACE.jingu + 14, 1], // the corner house with the clock
  [PLACE.arch - 5, PLACE.arch + 5, 1],
  [PLACE.station - 17, PLACE.station + 17, -1],
  [2700, 2707, 1],
  [PLACE.steps - 4, PLACE.steps + 4, 1],
  [C - 70, PLACE.gado[1] + 4, 0],
  [PLACE.dogen + 98, PLACE.dogen + 105, -1],
  [PLACE.dogen + 168, PLACE.dogen + 188, 1], // the cinema
  [PLACE.fuel - 19, PLACE.fuel + 19, 1],
  [PLACE.fuel + 96, PLACE.fuel + 124, -1], // the family restaurant
];
const held = (a, b, side) => HOLD.find(h => a < h[1] && b > h[0] && (!h[2] || h[2] === side));

let TRACK = null;
/** Is there room for something of this radius, clear of every stretch of the road and of the slip road? */
function free(x, z, r) {
  if (!TRACK) {
    TRACK = [];
    for (let s = 0; s < L; s += 7) {
      const p = path.at(s);
      TRACK.push(p.x, p.z, max(half(s, -1), half(s, 1)) + paveAt(s) + 6);
    }
    const R = X.rh.path;
    for (let s = 0; s < R.len; s += 5) {
      const p = R.at(s);
      TRACK.push(p.x, p.z, 11);
    }
  }
  for (let i = 0; i < TRACK.length; i += 3) {
    const a = TRACK[i] - x,
      b = TRACK[i + 1] - z,
      q = TRACK[i + 2] + r;
    if (a * a + b * b < q * q) return false;
  }
  return true;
}

/** The tools a lot is drawn with, standing in frame f near s */
const kit = (ctx, s, f, w, D) => ({
  m: ctx.chunks.at(s).at(f),
  d: ctx.fine.at(s).at(f),
  g: ctx.glows.at(s).at(f),
  v: ctx.vision.at(f),
  w,
  D,
  r: ctx.rand,
  ctx,
});
const lampAt = (ctx, s, f, x, y, z, { color = '#ffd0a0', reach = 20, power = 1.2, down = 0.2 } = {}) => {
  const e = f.elements;
  ctx.lights.push({
    s,
    x: e[0] * x + e[8] * z + e[12],
    y: y + e[13],
    z: e[2] * x + e[10] * z + e[14],
    r: reach,
    c: lin(color).map(q => q * power * 2.4),
    down,
  });
};
/** The frame of a lot at s: on the pavement's height where that is highest, facing the road */
function stand(s, side, w = 8, out = 0) {
  const top = max(path.y(clamp(s - w / 2, 0, L)), path.y(clamp(s + w / 2, 0, L)), path.y(s)) - path.y(s);
  return path.faceRoad(s, side * (half(s, side) + paveAt(s) + out), top + 0.17);
}

// ---------------------------------------------------------------- along the kerb
/** Pavement on both sides with its kerb stone, and dark ground behind the houses */
function* pavement(ctx, a, b) {
  const A = art();
  for (let s = a; s < b; s += 4) {
    const e = min(b, s + 4),
      m = ctx.chunks.at(s).at(NONE);
    for (const side of [-1, 1]) {
      const p = (q, x, y) => {
        const v = path.pos(q, side * (half(q, side) + x), y);
        return [v.x, v.y, v.z];
      };
      const slab = (x0, y0, x1, y1, uv) => (side > 0 ? m.quad(p(s, x0, y0), p(s, x1, y1), p(e, x1, y1), p(e, x0, y0), uv) : m.quad(p(e, x0, y0), p(e, x1, y1), p(s, x1, y1), p(s, x0, y0), uv)); // prettier-ignore
      const slip = side < 0 && e > X.n - 62 && s < X.z0 - 6;
      const arm = abs(s + 2 - C) < 24 && abs(s + 2 - C) > 5;
      if (!slip && !arm) {
        m.set('#a8a4b4', 0.02, 0.3).quad(...(side > 0 ? [p(e, 0, 0), p(s, 0, 0), p(s, 0, 0.17), p(e, 0, 0.17)] : [p(s, 0, 0), p(e, 0, 0), p(e, 0, 0.17), p(s, 0, 0.17)])); // prettier-ignore
        m.set('#b4b0c0', 0.02, 0.35);
        slab(0, 0.17, 0.3, 0.17);
        const wide = paveAt(s) + 1.2;
        m.set('#ffffff', 0, 0.35, 8);
        const n = wide > 3.5 ? 2 : 1;
        for (let i = 0; i < n; i++) slab(0.3 + (i * wide) / n, 0.17, 0.3 + ((i + 1) * wide) / n, 0.17, A.pave.uv);
      }
      const x0 = slip ? 9 : abs(s - C) < 70 ? 200 : paveAt(s) + 0.6;
      if (x0 < 100 && round(s / 4) % 3 === 0) {
        // the ground behind: seen between houses only
        const z = min(b, s + 12),
          g = (q, x, y) => {
            const v = path.pos(q, side * (half(q, side) + x), y);
            return [v.x, v.y, v.z];
          };
        m.set('#23202c', 0.01);
        const P = [g(s, x0, -0.05), g(s, 44, -0.4), g(z, 44, -0.4), g(z, x0, -0.05)];
        side > 0 ? m.quad(...P) : m.quad(P[3], P[2], P[1], P[0]);
      }
    }
    if (round(s / 4) % 6 === 5) yield;
  }
}
/** Houses shoulder to shoulder on both sides */
function* rows(ctx, a, b) {
  for (const side of [-1, 1])
    for (const [from, to, name] of ZONES) {
      if (name === 'hotels') continue;
      const Z = STYLE[name];
      let s = max(a, from);
      const end = min(b, to);
      while (s < end - 4) {
        const hold = held(s, s + 1, side);
        if (hold) {
          s = hold[1];
          continue;
        }
        let w = Z.w[0] + ctx.rand() * (Z.w[1] - Z.w[0]);
        const stop = min(end, HOLD.reduce((t, h) => (h[0] >= s && (!h[2] || h[2] === side) ? min(t, h[0]) : t), 1e9)); // prettier-ignore
        if (stop - s < w + Z.w[0]) w = stop - s; // the last one takes what is left
        const q = s + w / 2,
          out = half(q, side) + paveAt(q),
          k = 1 + path.curve(q) * -side * out, // on the outside of a bend a front is longer than the road along it
          real = max(4, w * k - 0.12);
        const f = stand(q, side, w),
          c = kit(ctx, q, f, real, 11);
        const R = house(c, Z);
        c.m.at(f).set('#2c2834').box(0, -1.4, -0.5, real, 1.4, 1, 'fdt'); // its foot where the street falls
        if (R.kind !== 'shut' && ctx.rand() < 0.42) lampAt(ctx, q, f, 0, 2.6, 2.2, { color: pick(ctx.rand, ['#ffc890', '#ffb0a0', '#ffe0b8', name === 'dogen' ? R.neon : '#ffd8a0']), reach: 15, power: 1 }); // prettier-ignore
        s += w;
        yield;
      }
    }
}
/** Lamps, guard rails, bicycles, people going home */
function* kerbs(ctx, a, b) {
  const A = art(),
    r = ctx.rand;
  for (let s = ceil(a / 8) * 8; s < b; s += 8) {
    const name = zoneAt(s)[2],
      at = abs(s + 4 - C) < 74 || (s > PLACE.gado[0] - 12 && s < PLACE.gado[1]);
    for (const side of [-1, 1]) {
      if (at || (side < 0 && s > X.n - 70 && s < X.z0)) continue;
      const pave = paveAt(s);
      if (pave > 2 && name !== 'omote' && !(side > 0 && abs(s + 4 - PLACE.arch) < 9) && r() < 0.62) {
        // white pipe between the street and the people on foot
        const d = ctx.fine.at(s).at(NONE),
          p = (q, y) => {
            const v = path.pos(q, side * (half(q, side) + 0.42), y);
            return [v.x, v.y, v.z];
          };
        d.set('#ffffff', 0.04, 0, 8);
        d.quad(p(s, 0.17), p(s + 7.6, 0.17), p(s + 7.6, 0.97), p(s, 0.97), A.pipe.uv).quad(p(s + 7.6, 0.17), p(s, 0.17), p(s, 0.97), p(s + 7.6, 0.97), A.pipe.uv); // prettier-ignore
      }
      // people, by themselves and in pairs
      if (r() < (name === 'down' || name === 'aoyama' || name === 'yamate' ? 0.25 : 0.6)) {
        const n = r() < 0.4 ? 2 : 1,
          x = r() * 6;
        for (let i = 0; i < n; i++) walker(ctx, s + x + i * 0.6, side, min(1.1 + r() * max(0.3, pave - 1.8), pave - 0.5));
      }
      if (r() < 0.12 && pave > 2.4) {
        const d = ctx.fine.at(s).at(path.faceRoad(s + 4, side * (half(s + 4, side) + 0.9), 0.17));
        d.set('#ffffff', 0.05, 0, 8).sign(A.bikes, 0, 0, 0, 3.8, 1.08, true);
      }
    }
  }
  yield;
  for (let s = ceil(a / 13) * 13, i = 0; s < b; s += 13, i++) {
    const name = zoneAt(s)[2],
      narrow = half(s, 1) < 6.5;
    if (abs(s - C) < 60 || (s > PLACE.gado[0] - 4 && s < PLACE.gado[1] + 6)) continue;
    const side = round(s / 13) % 2 ? 1 : -1;
    if (side < 0 && s > X.n - 64 && s < X.z0 + 4) continue;
    if (name === 'omote') continue; // the trees have their own (`avenue`)
    if (round(s / 13) % 4 > 1 && !narrow) continue;
    const H = narrow ? 5.2 : 7.6,
      out = narrow ? 0.3 : 1.7,
      f = path.faceRoad(s, side * (half(s, side) + 0.55), 0.17),
      m = ctx.chunks.at(s).at(f),
      color =
        { harajuku: '#ffc8d8', cat: '#ffcf98', koen: '#ffe0d0', dogen: '#ffb878', hotels: '#ffb0d8', down: '#ffc070', yamate: '#ffc070' }[
          name
        ] || '#ffe4c4',
      c = lin(color);
    m.set('#3a3a4c', 0, 0.3)
      .cyl(0, 0, 0, 0.13, 0.1, 0.8, 8)
      .cyl(0, 0.8, 0, 0.065, 0.05, H - 0.8, 7, false);
    if (narrow) {
      m.set(c.map(v => v * 0.8 + 0.2), 4.2).cyl(0, H - 0.1, 0, 0.2, 0.26, 0.42, 8); // prettier-ignore
      m.set('#2a2a38').cyl(0, H + 0.32, 0, 0.36, 0.06, 0.2, 8);
    } else {
      m.tube([[0, H - 0.3, 0], [0, H + 0.1, 0.5], [0, H + 0.16, out]], 0.045, 6); // prettier-ignore
      m.set('#2a2a38').box(0, H + 0.1, out, 0.36, 0.14, 1, '');
      m.set(c.map(v => v * 0.8 + 0.2), 6).quad([-0.14, H + 0.09, out - 0.42], [0.14, H + 0.09, out - 0.42], [0.14, H + 0.09, out + 0.42], [-0.14, H + 0.09, out + 0.42]); // prettier-ignore
      // a banner of the shopkeepers on every other one
      if (name === 'koen' || name === 'harajuku' || name === 'dogen')
        ctx.fine.at(s).at(f).set(pick(r, ['#e84878', '#3890d8', '#f0b038', '#58b888']), 0.22).box(0.42, H - 3, 0, 0.66, 1.9, 0.04, ''); // prettier-ignore
    }
    ctx.glows
      .at(s)
      .at(f)
      .set(c, 0.12, 1)
      .cyl(0, 0.05, out, narrow ? 2.4 : 3.4, 0.2, H - 0.1, 12, false);
    lampAt(ctx, s, f, 0, H, out, { color, reach: narrow ? 17 : 25, power: narrow ? 1.5 : 2.2, down: 0.9 });
    if (i % 12 === 11) yield;
  }
  yield;
}
/** Somebody on the pavement, a flat figure with two sides */
function walker(ctx, s, side, out) {
  const A = art(),
    r = ctx.rand,
    f = path.faceRoad(s, side * (half(s, side) + out), 0.17);
  ctx.fine
    .at(s)
    .at(f)
    .move(0, 0, 0, (r() - 0.5) * 1.6)
    .set('#ffffff', 0.05, 0, 8)
    .sign(pick(r, A.who), 0, 0, 0, 0.8, 1.74, true)
    .pop();
}
/** Towers behind the fronts, near and far: the city goes on. How high goes with the quarter */
const TALL = { aoyama: [26, 62], omote: [18, 44], harajuku: [14, 30], cat: [12, 26], koen: [24, 58], dogen: [26, 60], hotels: [14, 34], down: [18, 46], yamate: [28, 70] }; // prettier-ignore
function* behind(ctx, a, b) {
  const r = rng(300 + floor(a)),
    A = art();
  for (let s = a + 6; s < b; s += 13) {
    const [, , name] = zoneAt(s),
      [lo, hi] = TALL[name];
    for (const side of [-1, 1])
      for (const [near, deep, k] of [
        [17, 20, 1],
        [52, 90, 1.5],
      ]) {
        // prettier-ignore
        if (k > 1 && r() < 0.5) continue;
        const w = 11 + r() * 11,
          d = 11 + r() * 9,
          lat = side * (half(s, side) + paveAt(s) + near + r() * deep),
          p = path.pos(s, lat, 0);
        if (!free(p.x, p.z, hypot(w, d) / 2)) continue;
        const H = (lo + r() * r() * (hi - lo)) * k,
          f = path.faceRoad(s, lat, 0),
          m = ctx.chunks.at(s).at(f);
        const st = pick(r, [0, 1, 1, 2, 3, 4]);
        m.building(0, -26, 0, w, H + 26, d, {
          wall: pick(r, ['#4a4866', '#5c5470', '#3c4668', '#6a5c70', '#44405c', '#7a6c78']),
          style: st,
          seed: r(),
          bright: 0.95,
          cw: 3,
          fh: 3.4,
        });
        if (r() < 0.3) m.set('#2e2c3c').box((r() - 0.5) * w * 0.4, H, 0, 4, 3, 4);
        else if (r() < 0.35) {
          const t = pick(r, A.roof),
            tw = min(w - 1, 9);
          m.set('#24222e').box(0, H, d / 2 - 1, 0.3, 1.6, 0.3);
          m.set('#ffffff', 1.4, 0, 1).sign(t, 0, H + 1.2, d / 2 - 0.8, tw);
          m.set('#24222e').box(0, H + 1.1, d / 2 - 1, tw + 0.3, (tw * t.h) / t.w + 0.2, 0.2, 'b');
        }
        if (H > 38) for (const x of [-1, 1]) m.set('#ff4038', 3).box((x * w) / 2.2, H + 0.7, 0, 0.34, 0.34, 0.34); // steady
      }
    if (round((s - a) / 13) % 5 === 4) yield;
  }
}
/** A blue board over the lanes of whoever drives towards dir */
function overhead(ctx, s, dir, rect) {
  const side = -dir,
    w = half(s, side),
    f = path.frame(s, 0, 0, dir > 0 ? 0 : PI), // local +z faces the driver, and the kerb on his left lies at -x
    m = ctx.chunks.at(s).at(f),
    bw = 4.8,
    bh = (bw * rect.h) / rect.w,
    x = -4.1;
  m.set('#6a7080', 0.02, 0.3).cyl(-w - 0.7, 0, 0, 0.16, 0.12, 5.4 + bh, 8, false);
  for (const y of [5.6, 5.1 + bh]) m.bar([-w - 0.7, y, 0], [x + bw / 2, y, 0], 0.11);
  m.set('#3a4250', 0.04).quad(
    [x + bw / 2, 5.2, -0.08],
    [x - bw / 2, 5.2, -0.08],
    [x - bw / 2, 5.2 + bh, -0.08],
    [x + bw / 2, 5.2 + bh, -0.08],
  );
  m.set('#ffffff', 0.95, 0, 1).sign(rect, x, 5.2, 0.1, bw);
}
/** The street's name on a post at the kerb */
function named(ctx, s, side, rect) {
  const m = ctx.chunks.at(s).at(path.frame(s, side * (half(s, side) + 0.6), 0.17));
  m.set('#7a7e8c', 0.02, 0.3).cyl(0, 0, 0, 0.05, 0.05, 3.4, 7, false);
  m.set('#ffffff', 1, 0, 1).sign(rect, side * 0.75, 2.75, 0.03, 1.5);
  m.move(side * 0.75, 0, 0, PI)
    .sign(rect, 0, 2.75, 0.03, 1.5)
    .pop();
}

// ---------------------------------------------------------------- the avenue
function* avenue(ctx, a, b) {
  const [p, q] = PLACE.avenue;
  for (let s = max(a, p + 4), i = 0; s < min(b, q - 2); s += 13, i++) {
    for (const side of [-1, 1]) {
      if (abs(s - PLACE.bridge) < 5) continue;
      const f = path.faceRoad(s, side * (half(s, side) + 1.5), 0.17),
        c = kit(ctx, s, f, 0, 0);
      tree(c, 0, 0, 10.5 + 2.6 * ctx.rand());
      lampAt(ctx, s, f, 0, 4.6, 0.6, { color: '#ffc27a', reach: 17, power: 1.15, down: 0 });
      if ((i + (side > 0)) % 2) {
        // between two trees a low lamp with a round shade
        const g = path.faceRoad(s + 6.5, side * (half(s + 6.5, side) + 1), 0.17),
          m = ctx.chunks.at(s).at(g);
        m.set('#30303e', 0, 0.3).cyl(0, 0, 0, 0.1, 0.06, 4.1, 7, false);
        m.set('#ffe6bc', 4).cyl(0, 4.05, 0, 0.24, 0.24, 0.4, 9);
        ctx.glows.at(s).at(g).set('#ffd8a0', 0.12, 1).cyl(0, 0.05, 0, 2.6, 0.2, 4, 12, false);
        lampAt(ctx, s + 6.5, g, 0, 4.2, 0.4, { color: '#ffdcae', reach: 20, power: 1.7, down: 0.6 });
      }
    }
    if (i % 3 === 2) yield;
  }
}
/** The footbridge: a deck of steel over the avenue, stairs down to both pavements */
function footbridge(ctx) {
  const s = PLACE.bridge,
    f = path.frame(s, 0, 0),
    m = ctx.chunks.at(s).at(f),
    d = ctx.fine.at(s).at(f),
    A = art(),
    w = half(s, 1) + 3.4,
    Y = 5.5;
  m.set('#8a90a0', 0.06, 0.3).box(0, Y, 0, 2 * w + 2.6, 0.5, 2.8, '');
  m.set('#c8ccd8', 0.05, 0.3)
    .box(0, Y + 0.08, 1.42, 2 * w + 2.7, 0.62, 0.12, '')
    .box(0, Y + 0.08, -1.42, 2 * w + 2.7, 0.62, 0.12, '');
  for (const z of [-1.4, 1.4]) {
    m.set('#a8acb8', 0.05, 0.3).box(0, Y + 1.6, z, 2 * w + 2.7, 0.08, 0.08, '');
    for (let x = -w - 1.2; x <= w + 1.2; x += 1.5) d.set('#a8acb8', 0.05).box(x, Y + 0.7, z, 0.05, 0.9, 0.05);
    m.set('#ffdca0', 3.2).box(0, Y + 0.02, z * 1.06, 2 * w, 0.06, 0.05, '');
  }
  for (const x of [-w, w]) {
    m.set('#7a8090', 0.05).box(x, 0, 0, 0.7, Y, 0.7);
    for (const z of [-1, 1])
      for (let i = 0; i < 11; i++)
        m.set(i % 2 ? '#8a90a0' : '#787e8e', 0.05).box(x, Y - 0.35 - i * 0.5, z * (1.8 + i * 0.72), 1.7, 0.16, 0.74, '');
  }
  m.set('#ffffff', 1, 0, 1)
    .sign(A.street.omote, -4, Y + 0.72, 1.52, 3.4)
    .move(4, 0, 0, PI)
    .sign(A.street.omote, 0, Y + 0.72, 1.52, 3.4)
    .pop();
  lampAt(ctx, s, f, 0, Y - 0.3, 0, { color: '#ffdca8', reach: 18, power: 1.6, down: 0.8 });
}
/** The corner at Jingumae: a house with a clock over its rounded corner */
function corner(ctx) {
  const s = PLACE.jingu,
    f = stand(s, 1, 20),
    c = kit(ctx, s, f, 24, 16),
    A = art(),
    W = block(c, [[-13, 0], [-5, 0], [5, 0], [13, 0], [13, -18], [-13, -18]], 4.6, 20, { wall: '#c8a898', style: 0, seed: 0.33, bright: 1.2 }); // prettier-ignore
  arcade(c, 26, ['mode', 'cafe', 'mode'], { h: 4.2 });
  c.m.set('#d8b8a8', 0.14).cyl(0, 0, -3, 5.4, 5.4, 24, 18);
  c.m.set('#5c4060', 0.12, 0.3).cyl(0, 24, -3, 5.9, 0.6, 5, 18, false);
  for (const y of [8, 12.6, 17.2]) for (let i = -2; i <= 2; i++) c.m.move(sin(i * 0.5) * 5.44, 0, cos(i * 0.5) * 5.44 - 3, i * 0.5).set('#ffdca0', 1.3).quad([-0.75, y, 0], [0.75, y, 0], [0.75, y + 2.6, 0], [-0.75, y + 2.6, 0]).pop(); // prettier-ignore
  c.m.set('#8a6858', 0.1).cyl(0, 20.2, -3, 5.8, 5.8, 0.4, 18).cyl(0, 23.4, -3, 5.9, 5.9, 0.5, 18);
  face(c.m, 0, 21.9, 2.62, 1.25);
  K.tubes(c.m, -12.7, 5, 12.7, 19.6, 0.14, '#ff9ac0', 2.6, 0.09);
  K.plate(c, A.mirage, 8.6, 14.6, 0.2, 2, { e: 1.35, max: 7 });
  screen(c, -8.8, 10.4, 7, 5.2, 0.5, 4);
  K.halo(c.g, 0, 14, 3.5, 26, 24, '#ffb0c0', 0.1);
  lampAt(ctx, s, f, 0, 5, 5, { color: '#ffd0b0', reach: 26, power: 2.2 });
  return W;
}

// ---------------------------------------------------------------- the great crossing
const ARMS = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
];
function* crossing(ctx) {
  const A = art(),
    f = path.frame(C, 0, 0),
    r = ctx.rand,
    c = kit(ctx, C, f, 0, 0),
    { m } = c;
  // the plaza's edge on both sides, and the four other ways that lead off between the houses
  const P = [],
    U = [],
    N = [],
    W = [],
    I = [],
    v = new THREE.Vector3();
  const flat = (q, y = 0.012) => {
    const n = P.length / 3;
    for (const [x, z] of q) {
      v.set(x, y, z).applyMatrix4(f);
      P.push(v.x, v.y, v.z);
      U.push(60 + x * 0.3, z);
      N.push(0, 1, 0);
      W.push(900, 900);
    }
    I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const E = 7.75 + CROSS;
  for (const [sx, sy] of ARMS) {
    const u = [sx * 0.866, -sy * 0.5], // along the arm, in x and z
      n = [-u[1], u[0]], // across it
      at = (t, w) => [u[0] * t + n[0] * w, u[1] * t + n[1] * w];
    const q = [at(24, -9), at(130, -9), at(130, 9), at(24, 9)];
    flat(sx * sy > 0 ? q : [q[3], q[2], q[1], q[0]]);
    yield;
    // its pavements and houses
    for (const w of [-1, 1]) {
      const o = (t, k, y) => {
        const [x, z] = at(t, w * k);
        return [x, y, z];
      };
      m.at(f).set('#5a5468', 0.02, 0.35);
      const slab = [o(38, 6.6, 0.17), o(128, 6.6, 0.17), o(128, 10.8, 0.17), o(38, 10.8, 0.17)];
      const up = (slab[1][0] - slab[0][0]) * (slab[3][2] - slab[0][2]) - (slab[1][2] - slab[0][2]) * (slab[3][0] - slab[0][0]) < 0;
      up ? m.quad(...slab) : m.quad(slab[3], slab[2], slab[1], slab[0]);
      let t = 74;
      while (t < 122) {
        const wide = 7 + r() * 4,
          [x, z] = at(t + wide / 2, w * 10.6),
          [bx, bz] = at(t + wide / 2, w * 17);
        v.set(bx, 0, bz).applyMatrix4(f);
        if (free(v.x, v.z, 8)) {
          m.at(f);
          c.d.at(f);
          c.g.at(f);
          c.v.at(f);
          into(c, x, 0.17, z, Math.atan2(-n[0] * w, -n[1] * w), () =>
            house({ ...c, w: wide, D: 10 }, STYLE[sx > 0 ? 'koen' : 'dogen'], 14 + r() * 18),
          );
        }
        t += wide;
        yield;
      }
      // a line of lamps down the arm
      for (let k = 44; k < 120; k += 19) {
        const [x, z] = at(k, w * 7.2);
        m.at(f).set('#3a3a4c').cyl(x, 0, z, 0.08, 0.06, 6, 7, false).set('#ffe0c0', 5).cyl(x, 6, z, 0.2, 0.2, 0.36, 8);
      }
    }
    // it ends in a tower with a sign, far off
    {
      const [x, z] = at(137, 0);
      m.at(f);
      into(c, x, 0, z, Math.atan2(-u[0], -u[1]), () => {
        m.building(0, 0, -8, 26, 46 + r() * 20, 15, { wall: '#4c4a6c', style: 1 + ((r() * 3) | 0), seed: r(), bright: 1.1 });
        K.plate(c, pick(r, A.roof), 0, 30, 0.2, 3.4, { e: 1.5 });
        K.tubes(m, -12, 5, 12, 44, 0.2, sx > 0 ? '#48d8ff' : '#ff58b0', 2.6, 0.16);
      });
    }
    // blocks and a red light where cars would come out: nobody does
    for (let k = -3; k <= 3; k++) {
      const [x, z] = at(41, k * 1.9);
      m.at(f).move(x, 0, z, Math.atan2(u[0], u[1]));
      m.set(k % 2 ? '#e8e4dc' : '#e0562c', 0.16)
        .box(0, 0, 0, 1.8, 0.8, 0.5, '')
        .set('#ffb030', 3)
        .cyl(0, 0.8, 0, 0.08, 0.08, 0.14, 6);
      m.pop();
    }
    yield;
  }
  const G = new THREE.BufferGeometry(),
    F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  G.setAttribute('position', F(P, 3));
  G.setAttribute('uv', F(U, 2));
  G.setAttribute('normal', F(N, 3));
  G.setAttribute('wide', F(W, 2));
  G.setIndex(I);
  ctx.group.add(Object.assign(new THREE.Mesh(G, ctx.asphalt), { userData: { at: C, near: 700 } }));
  yield;
  // the four corner houses, each with a long front that looks across the crossing
  const HOUSES = [
    { sx: -1, sy: 1, H: 34, wall: '#6a5488', style: 1, name: A.mirage, tube: '#ff58c8', which: 1, kinds: ['mode', 'records', 'cafe', 'mode'], roof: 0 },
    { sx: 1, sy: 1, H: 30, wall: '#a8a4c0', style: 0, name: A.station, tube: '#7ae0a0', which: 6, kinds: ['mart', 'flower', 'books', 'cafe'], roof: 2 },
    { sx: -1, sy: -1, H: 27, wall: '#c8a090', style: 0, name: A.cinema, tube: '#ffb040', which: 3, kinds: ['arcade', 'ramen', 'karaoke', 'arcade'], roof: 4 },
    { sx: 1, sy: -1, H: 40, wall: '#54648c', style: 2, name: A.zero, tube: '#58c8ff', which: 0, kinds: ['mode', 'shoes', 'records', 'cafe'], roof: 6 },
  ]; // prettier-ignore
  for (const h of HOUSES) {
    const p = (x, y) => [x * h.sx, -y * h.sy];
    m.at(f);
    for (const k of [c.d, c.g, c.v]) k.at(f);
    const walls = block(c, [p(31, 30), p(16, 63), p(36, 72), p(56, 44)], 4.4, h.H, { wall: h.wall, style: h.style, seed: 0.2 + h.roof * 0.09, bright: 1.15, cw: 3.2 }); // prettier-ignore
    // the wall that looks at the crossing is the one whose middle is nearest to it
    const near = walls.reduce((a, b) => (hypot(a.x, a.z) < hypot(b.x, b.z) ? a : b));
    into(c, near.x, 0.17, near.z, near.ry, () => {
      const w = near.w;
      arcade(c, w, h.kinds, { h: 4 });
      const sw = h.which === 0 ? 17 : 13.5,
        sh = sw * 0.75,
        x = h.which === 3 || h.which === 0 ? -3 : 3;
      screen(c, x, h.H - sh - 4.4, sw, sh, 0.7, h.which, { col: h.tube });
      K.plate(c, h.name, x, h.H + 1.2, -0.2, 3.4, { e: 1.5, max: 20 });
      m.set('#24222e')
        .box(x - 5, h.H, -0.5, 0.3, 1.4, 0.3)
        .box(x + 5, h.H, -0.5, 0.3, 1.4, 0.3);
      K.tubes(m, -w / 2 + 0.4, 5, w / 2 - 0.4, h.H - 0.6, 0.2, h.tube, 3, 0.16);
      // posters under the screen, tall signs at the end
      const q = h.H - sh - 6.4;
      for (let i = 0; i < 4; i++) K.plate(c, A.poster[(i + h.roof) % 6], -w / 2 + 5.4 + i * 7.4, 5.4, 0.22, min(6.4, q - 4.6), { e: 1.05, max: 6 }); // prettier-ignore
      const list = A.tall[h.sx > 0 ? 'young' : 'night'];
      for (let i = 0; i < 3; i++) K.blade(c, list[(i + h.roof) % list.length], ((h.sx * h.sy > 0 ? -1 : 1) * w) / 2 + (h.sx * h.sy > 0 ? 0.7 : -0.7), 6 + i * 6, 4.6, { e: 1.4, col: h.tube, halo: 0.15, z: 0.3 }); // prettier-ignore
      K.halo(c.g, x, h.H - 9, 2, 44, 34, h.tube, 0.09);
    });
    const w2 = walls.filter(q => q !== near).sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z))[0];
    into(
      c,
      w2.x,
      0.17,
      w2.z,
      w2.ry,
      () => (arcade(c, w2.w, h.kinds.slice(1), { h: 4 }), K.plate(c, pick(r, A.roof), 0, h.H * 0.62, 0.2, 2.6, { e: 1.3 })),
    );
    yield;
  }
  // between the arms: on the left the round tower, on the right the department store
  m.at(f);
  for (const k of [c.d, c.g, c.v]) k.at(f);
  into(c, -44, 0.1, 0, Q, () => drum(c, 9.4, 38, A.orbit));
  yield;
  {
    m.at(f);
    const walls = block(c, [[33, -5.4], [33, 5.4], [62, 21], [62, -21]], 4.4, 33, { wall: '#d8c0b0', style: 0, seed: 0.71, bright: 1.15, cw: 3.4 }), // prettier-ignore
      near = walls.reduce((a, b) => (hypot(a.x, a.z) < hypot(b.x, b.z) ? a : b));
    into(c, near.x, 0.17, near.z, near.ry, () => {
      arcade(c, near.w, ['mode'], { h: 4 });
      screen(c, 0, 9.4, 10, 13.4, 0.7, 2, { col: '#58e0f0' });
      K.plate(c, A.marusei, 0, 25.4, 0.4, 3.2, { e: 1.45, max: 10.4 });
      K.tubes(m, -5.2, 5, 5.2, 32.6, 0.2, '#ffd070', 2.8, 0.14);
    });
    for (const w of walls)
      if (w !== near && w.x < 60)
        into(c, w.x, 0.17, w.z, w.ry, () => {
          arcade(c, w.w, ['mode', 'shoes', 'mode', 'flower'], { h: 4 });
          K.plate(c, A.marusei, -4, 24, 0.3, 4, { e: 1.35 });
          for (let i = -1; i < 3; i++) K.plate(c, A.poster[(i + 3) % 6], i * 7 - 2, 7, 0.25, 8, { e: 1 });
        });
    // a round sign of light on its roof
    m.set('#2a2838').box(46, 33, 0, 0.4, 3, 0.4);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 2 * PI,
        b = ((i + 1) / 20) * 2 * PI;
      m.set(i % 2 ? '#ffd860' : '#ff5a88', 3).bar([46, 39 + sin(a) * 3.4, cos(a) * 3.4], [46, 39 + sin(b) * 3.4, cos(b) * 3.4], 0.3);
    }
    yield;
  }
  // rails all along the edge, people behind them who wait for a light that never changes
  const list = [[], [], []],
    q = new THREE.Vector3();
  for (const side of [-1, 1]) {
    m.at(f);
    for (let z = -34; z < 34; z += 8) {
      const x = s => side * (half(C - s, side) + 0.4),
        w = 8 / Math.hypot(8, x(z + 8) - x(z));
      const a = [x(z), 0, z],
        b = [x(z + 8), 0, z + 8],
        up = (v_, y) => [v_[0], y, v_[2]];
      ctx.fine
        .at(C)
        .at(f)
        .set('#ffffff', 0.05 * w, 0, 8);
      ctx.fine
        .at(C)
        .quad(up(a, 0), up(b, 0), up(b, 1.28), up(a, 1.28), A.steel.uv)
        .quad(up(b, 0), up(a, 0), up(a, 1.28), up(b, 1.28), A.steel.uv);
      m.set('#8a8aa0', 0.04, 0.4).bar(up(a, 0), up(a, 1.3), 0.12);
    }
    for (const [d, step] of [
      [1.1, 0.72],
      [1.9, 0.85],
      [2.8, 1.1],
      [3.8, 1.6],
    ])
      // prettier-ignore
      for (let z = -36 + r(); z < 36; z += step * (0.7 + r() * 0.8)) {
        path.pos(C - z, side * (half(C - z, side) + d + r() * 0.4), abs(abs(z) - 14.5) < 9.6 ? 0.02 : 0.17, q);
        stood(...list, q, r);
      }
    yield;
  }
  const folk = gathered(...list);
  folk.userData.at = C;
  folk.userData.near = 260;
  ctx.group.add(folk);
  // signals: green for the street you drive on, red for the others, always
  for (const dir of [-1, 1]) {
    const s = C - dir * 25,
      side = -dir,
      g = path.frame(s, 0, 0, dir > 0 ? 0 : PI),
      w = half(s, side) + 0.7;
    m.at(g)
      .set('#5a5e6c', 0.03, 0.3)
      .cyl(-w, 0, 0, 0.14, 0.1, 6.4, 8, false)
      .bar([-w, 6, 0], [-w + 9, 6.1, 0], 0.12);
    for (const x of [-w + 5, -w + 9]) {
      m.set('#20222c', 0.02).box(x, 5.7, 0, 1.5, 0.56, 0.24, '');
      m.set('#30ffb0', 4.5).cyl(x - 0.45, 5.98, 0.13, 0.19, 0.19, 0.03, 10);
      m.set('#30ffb0', 4.5).box(x - 0.45, 5.82, 0.13, 0.32, 0.32, 0.04, 'f');
      m.set('#3a2c18')
        .box(x, 5.82, 0.13, 0.32, 0.32, 0.04, 'f')
        .set('#3a1818')
        .box(x + 0.45, 5.82, 0.13, 0.32, 0.32, 0.04, 'f');
    }
    named(ctx, C - dir * 37, side, A.street.cross);
  }
  // light from above and from the screens
  for (const [x, z, y, color, reach, power] of [
    [-20, -20, 13, '#ff90d0', 42, 2.4],
    [20, -20, 13, '#a0e8ff', 42, 2.2],
    [-20, 20, 13, '#ffc890', 42, 2.4],
    [20, 20, 13, '#90c0ff', 42, 2.2],
    [0, 0, 15, '#fff0e8', 38, 2.2],
    [0, -40, 9, '#ffd8c0', 28, 2],
    [0, 40, 9, '#ffd8c0', 28, 2],
    [-28, 0, 7, '#ff80b8', 26, 2],
    [28, 0, 7, '#80e8f0', 26, 2],
  ])
    // prettier-ignore
    lampAt(ctx, C - z, f, x, y, z, { color, reach, power, down: 0.6 });
  // four tall masts carry them
  for (const [x, z] of [
    [-27, -22],
    [27, -22],
    [-27, 22],
    [27, 22],
  ]) {
    // prettier-ignore
    m.at(f).set('#4a4a5c', 0.02, 0.3).cyl(x, 0, z, 0.2, 0.12, 13.4, 8, false);
    m.set('#fff0e0', 5).box(x * 0.965, 13, z * 0.965, 1.3, 0.2, 1.3, 't');
  }
}

// ---------------------------------------------------------------- under the railway
function* gado(ctx) {
  const A = art(),
    [a, b] = PLACE.gado,
    mid = (a + b) / 2,
    r = ctx.rand,
    Y = 6.5,
    len = b - a;
  // two rows of brick arches with a bar in each
  const Z = { shop: ['ramen', 'cafe', 'ramen', 'karaoke', 'shut', 'ramen', 'books'], name: ['ramen', 'cafe'] };
  let k = 0;
  for (let s = a + 5; s < b - 2; s += 10)
    for (const side of [-1, 1]) {
      const f = stand(s, side, 2),
        c = kit(ctx, s, f, 10, 9),
        { m } = c,
        kind = Z.shop[(k += 1) % Z.shop.length],
        R = 3.9;
      // the pier and the wall over the arch, cut round it in six steps
      m.set('#74483e', 0.05);
      m.box(-4.6, 0, -0.4, 0.8, Y, 0.9, 'fd').box(4.6, 0, -0.4, 0.8, Y, 0.9, 'fd');
      for (let i = 0; i < 10; i++) {
        const u0 = -R - 0.3 + (i * (2 * R + 0.6)) / 10,
          u1 = u0 + (2 * R + 0.6) / 10,
          y = u => 2.1 + 3 * Math.sqrt(max(0, 1 - (u / (R + 0.3)) ** 2));
        m.set(i % 2 ? '#74483e' : '#663e36', 0.05).quad([u0, y(u0), 0], [u1, y(u1), 0], [u1, Y, 0], [u0, Y, 0]);
        m.set('#c08868', 0.16).quad([u0, y(u0) - 0.3, 0.06], [u1, y(u1) - 0.3, 0.06], [u1, y(u1) + 0.02, 0.06], [u0, y(u0) + 0.02, 0.06]);
      }
      // courses in the brick, and what the years have left on it
      for (const x of [-4.6, 4.6]) for (let y = 0.6; y < Y; y += 0.6) m.set('#4c302c', 0.02).box(x, y, 0.06, 0.82, 0.05, 0.02, 'fd');
      if (k % 2) K.plate(c, A.poster[k % 6], -4.62, 1.3, 0.12, 1.15, { e: 0.55, max: 0.74 });
      K.recess({ m }, 8.6, 5.2, 2.2, { uv: A.shop[kind].uv }, { wall: '#7a4030', floor: '#5a4038', ceil: '#7a5040', e: 0 });
      K.panel(m, A.shop[kind], -4.2, 0, 4.2, 3.2, -2.1, kind === 'shut' ? 0.35 : 0.62);
      m.set('#2a1a18', 0.05).box(0, 3.2, -2, 8.6, 2, 0.2, 'fd');
      if (kind !== 'shut') {
        const n = A.name[kind] || A.name.ramen;
        K.plate(c, n[k % n.length], 0, 3.45, -1.7, 0.95, { e: 1.35, max: 7 });
        for (let i = -3; i <= 3; i++) K.lantern(m, i * 1.15, 2.35, -0.2 - abs(i) * 0.04, 0.22, 0.52, i % 2 ? '#ff5a30' : '#ffb060', 1.1);
        K.pool(c.g, 0, 1, 9, 6, '#ff9a60', 0.3, 0.06);
        lampAt(ctx, s, f, 0, 2.5, 1, { color: '#ff9a5c', reach: 15, power: 1.5, down: 0 });
      }
      if (k % 3 === 0) walker(ctx, s + 2, side, 1.5);
      yield;
    }
  // girders and planks overhead, a row of plain lamps
  for (let s = a; s < b; s += 5) {
    const f = path.frame(s + 2.5, 0, 0),
      m = ctx.chunks.at(s).at(f);
    m.set('#3a4a4c', 0.05).quad([-12, Y, 2.5], [12, Y, 2.5], [12, Y, -2.5], [-12, Y, -2.5]);
    m.set('#4c6464', 0.07, 0.2).box(0, Y - 0.55, 0, 24, 0.55, 0.36, '');
    if (round((s - a) / 5) % 2 === 0) {
      for (const x of [-4.4, 4.4])
        m.set('#2a3436')
          .box(x, Y - 0.72, 1.2, 0.26, 0.14, 1.9, '')
          .set('#ffe8c8', 4)
          .box(x, Y - 0.78, 1.2, 0.16, 0.07, 1.7, 't');
      light(ctx.lights, path, s + 2.5, 0, Y - 0.9, { color: '#ffe0b8', reach: 18, power: 1.5, down: 0.6 });
    }
  }
  yield;
  // the viaduct itself, right across the street, brick arches away to both sides; a train stands on each edge of it
  const W = 74;
  for (const [s, face_] of [
    [a, 1],
    [b, -1],
  ]) {
    const f = path.frame(s, 0, 0, face_ > 0 ? 0 : PI),
      c = kit(ctx, s, f, 0, 0),
      { m } = c;
    m.set('#3c6a5c', 0.12, 0.25).box(0, Y - 1.1, 0.1, 34, 2.4, 0.5, 'f');
    for (let x = -16; x <= 16; x += 2) m.set('#4c8070', 0.12).box(x, Y - 1.1, 0.42, 0.16, 2.4, 0.16, 'f');
    m.set('#2c5044', 0.1)
      .box(0, Y - 1.2, 0.3, 34, 0.16, 0.8, '')
      .box(0, Y + 1.24, 0.3, 34, 0.16, 0.8, '');
    K.plate(c, face_ > 0 ? A.gado : A.station, face_ > 0 ? 0 : -3, Y - 0.85, 0.62, 1.7, { e: 1.35 });
    if (face_ > 0) {
      // a height board, as low bridges have
      m.set('#ffd030', 0.7)
        .box(8.6, Y - 0.6, 0.6, 2.6, 0.9, 0.08, 'f')
        .set('#201820')
        .box(8.6, Y - 0.2, 0.66, 2.2, 0.12, 0.04, 'f');
    }
    for (const side of [-1, 1])
      for (let x = 19; x < W; x += 9) {
        const p = path.pos(s - face_ * 1, side * (x + 4.5) * face_, 0);
        if (!free(p.x, p.z, -8)) continue;
        const u = side * (x + 2.5);
        m.set('#663e36', 0.06).box(u, 0, -2, 9, Y + 1.3, 5, 'fd');
        m.set('#1c1216').box(u, 0, 0.52, 6, 3, 0.1, 'fd').cyl(u, 3, 0.52, 3, 0.2, 1.5, 10, false);
        m.set('#ffb070', 1.2).box(u, 0.6, 0.6, 4.4, 2, 0.06, 'fd');
      }
    // the train: silver, with a band in the colour of its line, every window lit
    for (let i = -3; i <= 3; i++) {
      const x = i * 20.4;
      const p = path.pos(s - face_ * 2, x * face_, 0);
      if (abs(i) > 1 && !free(p.x, p.z, -12)) continue;
      m.set('#c0c4d0', 0.1, 0.5).box(x, Y + 1.7, -2.6, 20, 3.1, 2.9);
      m.set('#8a8e9c', 0.06).box(x, Y + 4.8, -2.6, 19.6, 0.3, 2.3);
      m.set('#58c858', 0.55)
        .box(x, Y + 2.1, -1.13, 20, 0.34, 0.05, 'f')
        .box(x, Y + 4.35, -1.13, 20, 0.18, 0.05, 'f');
      for (let q = -9; q <= 9; q += 2) m.set(q % 6 === 3 ? '#fff0d0' : '#ffe8b8', 1.55).box(x + q, Y + 2.7, -1.12, 1.5, 1.35, 0.05, 'f');
      if (i < 3) m.set('#1c1a26').box(x + 10.2, Y + 1.8, -2.6, 0.5, 2.8, 2, 'd');
    }
    // masts for its wires
    for (const x of [-26, -9, 9, 26])
      m.set('#4a4a58', 0.03)
        .box(x, Y + 1.3, 0.1, 0.2, 5.4, 0.2)
        .box(x, Y + 6.4, -2, 0.14, 0.14, 4.2, '');
    K.halo(c.g, 0, Y + 3.2, -0.4, 90, 9, '#ffe0b0', 0.12);
    yield;
  }
  // the roof of it all: ballast between the trains
  const m = ctx.chunks.at(mid).at(path.frame(mid, 0, 0));
  m.set('#2c2830', 0.02).box(0, Y + 0.9, 0, 40, 0.5, len - 2, 'lr');
  for (const x of [-20, 20]) m.set('#6a3c32', 0.05).box(x, 0, 0, 1, Y + 1.4, len - 2);
  yield;
}

// ---------------------------------------------------------------- the rest
/** The picture house on Dogenzaka, with its row of lamps and four painted posters */
function cinema(ctx) {
  const s = PLACE.dogen + 178,
    f = stand(s, 1, 18),
    c = kit(ctx, s, f, 19.6, 14),
    { m } = c,
    A = art();
  m.building(0, 5, -7.05, 19.6, 17, 14, { wall: '#7a3c4c', style: 3, seed: 0.52, bright: 0.8, skip: 'f' });
  m.set('#7a3c4c', 0.06).box(0, 0, -8.6, 19.6, 5, 10, 'fdt');
  K.recess({ m }, 19, 4, 3, A.shop.lobby, { wall: '#8a2c40', floor: '#a02c40', ceil: '#ffd890', e: 0.6 });
  m.set('#2c1420', 0.05).box(0, 4, 1.1, 19.6, 1, 2.6, 'f').set('#c83048', 0.3).box(0, 4.1, 2.44, 19.4, 0.8, 0.06, 'fd');
  for (let x = -9.4; x <= 9.4; x += 0.75)
    m.set('#ffe8a0', 3.4).box(x, 3.9, 2.3, 0.16, 0.12, 0.16, 't').box(x, 4.98, 2.42, 0.14, 0.14, 0.1, 'f');
  for (let i = 0; i < 4; i++) K.plate(c, A.poster[[3, 1, 5, 2][i]], -7.2 + i * 4.8, 6.2, 0.18, 6, { e: 1.1 });
  K.plate(c, A.cinema, 0, 14.4, 0.24, 4, { e: 1.5, max: 14 });
  K.tubes(m, -9.4, 13.6, 9.4, 21.4, 0.18, '#ffb040', 3.2, 0.14);
  K.halo(c.g, 0, 12, 2, 32, 26, '#ff7060', 0.12);
  K.pool(c.g, 0, 2, 22, 9, '#ffc080', 0.4, 0.06);
  lampAt(ctx, s, f, 0, 3.6, 3, { color: '#ffc890', reach: 24, power: 2.4 });
}
/** The hill of the small hotels: each in its own dress, walls and hedges between them */
function* hotels(ctx, a, b) {
  const [, , , pave] = ZONES[6];
  for (const side of [-1, 1]) {
    let s = max(a, ZONES[6][0]) + (side > 0 ? 2 : 0),
      k = side > 0 ? 1 : 0;
    const end = min(b, ZONES[6][1]);
    while (s < end - 9) {
      const w = min(13 + ctx.rand() * 5, end - s),
        q = s + w / 2,
        f = stand(q, side, w, 1.2),
        real = max(9, w * (1 + path.curve(q) * -side * (half(q, side) + pave)) - 1.6),
        c = kit(ctx, q, f, real, 12),
        tube = hotel(c, k++);
      c.m
        .at(f)
        .set('#2c2834')
        .box(0, -1.6, -0.5, real + 1.6, 1.6, 1, 'fdt');
      for (const x of [-1, 1]) c.m.set('#7a6a70', 0.05).box(x * (real / 2 + 0.7), -0.4, -1, 1, 2.4, 2.4);
      lampAt(ctx, q, f, 0, 4.4, 2.6, { color: tube, reach: 15, power: 1.05, down: 0.1 });
      s += w;
      yield;
    }
  }
}
/** A lane beside the street, at s on that side */
function lane(ctx, s, side, wide, long, Z, o = {}) {
  const f = path.faceRoad(s, side * (half(s, side) + paveAt(s) - 0.1), 0.17);
  alley(kit(ctx, s, f, wide, 0), wide, long, Z, o);
  lampAt(ctx, s, f, 0, 4, -5, { color: '#ffc0a0', reach: 20, power: 1.8 });
  return f;
}
function harajuku(ctx) {
  const A = art(),
    s = PLACE.arch,
    f = lane(ctx, s, 1, 7.6, 62, STYLE.harajuku),
    c = kit(ctx, s, f, 0, 0),
    { m } = c;
  // the arch: two striped posts, the name on a bow of light
  for (const x of [-4.4, 4.4])
    for (let y = 0; y < 6; y++) m.set(['#ff70a8', '#fff4f8'][y % 2], 0.35).cyl(x, y, 1.1, 0.3, 0.3, 1, 10, y === 5);
  m.set('#fff0f4', 0.3).box(0, 5.4, 1.1, 9.4, 1.7, 0.4, '');
  m.set('#ffffff', 1.4, 0, 1).sign(A.arch, 0, 5.5, 1.34, 9.2, 1.5);
  K.stroke(m, K.arc(0, 7.1, 4.4, 0, PI, 14, 1.5), 1.2, '#ff58a8', 3.6, 0.16);
  K.stroke(m, K.arc(0, 7.1, 3.9, 0, PI, 14, 1.1), 1.2, '#ffe060', 3.4, 0.12);
  for (let i = 0; i < 7; i++) K.lantern(m, -3.6 + i * 1.2, 4.7, 1.1, 0.24, 0.5, ['#ff70b0', '#ffd050', '#70d8ff'][i % 3], 1.5);
  strings(c, 7.4, 3, 58, 5.4, ['#ff80b0', '#ffe070', '#80e0ff', '#a0f090']);
  K.halo(c.g, 0, 6, 1.8, 15, 9, '#ff90c0', 0.2);
  lampAt(ctx, s, f, 0, 5, 3, { color: '#ffb0d0', reach: 24, power: 2.4 });
  for (let i = 0; i < 12; i++) {
    const g = ctx.fine.at(s).at(f);
    g.set('#ffffff', 0.12, 0, 8).sign(A.who[(i * 3) % 10], -2.8 + ((i * 1.7) % 5.6), 0.03, -2 - i * 2.6, 0.8, 1.74, true);
  }
}
function spain(ctx) {
  const A = art(),
    s = PLACE.steps,
    f = lane(ctx, s, 1, 6, 48, { ...STYLE.cat, h: [6, 9], neon: 0 }, { fall: 0.13, steps: 1.6 }),
    c = kit(ctx, s, f, 0, 0),
    { m } = c;
  for (const x of [-3.2, 3.2]) m.set('#f4ece0', 0.14).cyl(x, 0, 0.9, 0.32, 0.26, 4.4, 10).set('#c8783c', 0.2).cyl(x, 4.4, 0.9, 0.46, 0.46, 0.3, 10); // prettier-ignore
  K.stroke(m, K.arc(0, 4.5, 3.2, 0, PI, 12, 1.2), 0.9, '#ffb060', 3.2, 0.14);
  m.set('#f4ece0', 0.2).box(0, 4.3, 0.9, 6.2, 0.3, 0.3, '');
  m.set('#ffffff', 1.25, 0, 1).sign(A.spain, 0, 4.55, 1.12, 4.4);
  // pots with flowers down the middle of the steps, and a rail
  for (let z = 3; z < 44; z += 4.8) {
    const y = -floor(z / 1.6) * 1.6 * 0.13;
    m.set('#b8643c', 0.06).cyl(0, y, -z, 0.3, 0.42, 0.6, 9);
    m.set(['#ff6a90', '#ffd050', '#ffffff'][round(z) % 3], 0.3).cyl(0, y + 0.6, -z, 0.5, 0.24, 0.42, 9);
    m.set('#3a7a50', 0.14, 0, 0.25).cyl(0, y + 0.5, -z, 0.54, 0.4, 0.3, 9, false);
  }
  strings(c, 5.8, 3, 40, 4.6, ['#ffd090', '#ffb070']);
  K.halo(c.g, 0, 4.5, 1.4, 11, 7, '#ffc080', 0.2);
}
/** Plane trees along Yamate-dori and at Aoyama, plainer than those of the avenue */
function* planes(ctx, a, b) {
  for (let s = ceil(a / 26) * 26 + 13; s < b; s += 26) {
    const name = zoneAt(s)[2];
    if (name !== 'aoyama' && name !== 'yamate') continue;
    for (const side of [-1, 1]) {
      if (held(s - 3, s + 3, side) || (side < 0 && s < 700) || s < TUN + 40 || s > L - TUN - 40) continue;
      const c = kit(ctx, s, path.faceRoad(s, side * (half(s, side) + 1.4), 0.17), 0, 0);
      tree(c, 0, 0, 7.4 + ctx.rand() * 1.6, 0.16);
    }
    yield;
  }
}

// ---------------------------------------------------------------- putting it up
const PARTS = [
  [TUN, 700],
  [700, 1090],
  [1090, 1560],
  [1560, 2050],
  [2050, 2510],
  [2510, 2966],
  [2966, C - 68],
  [C - 68, PLACE.gado[1] + 4],
  [PLACE.gado[1] + 4, 4000],
  [4000, 4288],
  [4288, 4910],
  [4910, 5272],
  [5272, 5830],
  [5830, L - TUN],
];
/** Blocks across both ends, there in an event only */
function gates(mat) {
  const m = new Mesher();
  for (const [s, way] of [
    [TUN - 40, -1],
    [L - TUN + 40, 1],
  ])
    for (let i = -3; i <= 3; i++) {
      m.at(path.frame(s + way * 0.5, i * 2.15, 0));
      m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 2, 0.85, 0.6, '');
      m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
  const o = m.mesh(mat);
  o.visible = false;
  return o;
}
let far = [];
const DRESS = {
  surface: SURFACE,
  sheet: 1472,
  Plot: Yard,
  parts: PARTS,
  next: nextPart,
  // walls only beside the slip road, up to where its own begins
  open: (s, side) => !(side < 0 && s > X.n - 64 && s < X.n - 1),
  lamps: [],
  *first(ctx) {
    far = [];
    yield* paint(ctx.atlas);
    pics = yield* pictures();
    screens().uniforms.uPics.value = pics;
    yield;
  },
  *part(ctx, a, b) {
    const A = art(),
      has = s => s >= a && s < b;
    ctx.fine = new Yard(110);
    ctx.vision = new Mason();
    ctx.asphalt ||= asphalt;
    yield* pavement(ctx, a, b);
    yield* rows(ctx, a, b);
    yield* behind(ctx, a, b);
    yield* kerbs(ctx, a, b);
    yield* planes(ctx, a, b);
    yield* avenue(ctx, a, b);
    if (has(PLACE.bridge)) footbridge(ctx);
    if (has(PLACE.jingu)) corner(ctx);
    yield;
    if (has(PLACE.arch)) harajuku(ctx);
    if (has(PLACE.station)) {
      const f = stand(PLACE.station, -1, 26);
      station(kit(ctx, PLACE.station, f, 0, 0));
      for (const x of [-8, 0, 8]) lampAt(ctx, PLACE.station, f, x, 4, 4, { color: '#ffd29a', reach: 20, power: 1.6 });
    }
    yield;
    if (has(2703)) lane(ctx, 2703.5, 1, 6, 40, STYLE.cat);
    if (has(PLACE.steps)) spain(ctx);
    yield;
    if (has(C)) {
      yield* crossing(ctx);
      yield* gado(ctx);
    }
    if (has(PLACE.dogen + 101)) lane(ctx, PLACE.dogen + 101.5, -1, 6, 46, STYLE.dogen);
    if (has(PLACE.dogen + 178)) cinema(ctx);
    yield;
    yield* hotels(ctx, a, b);
    if (has(PLACE.fuel)) {
      const f = stand(PLACE.fuel, 1, 24);
      fuel(kit(ctx, PLACE.fuel, f, 0, 0));
      for (const x of [-7, 7]) lampAt(ctx, PLACE.fuel, f, x, 5, -7, { color: '#fff4e4', reach: 26, power: 2.2, down: 0.6 });
    }
    if (has(PLACE.fuel + 110)) {
      const f = stand(PLACE.fuel + 110, -1, 22);
      diner(kit(ctx, PLACE.fuel + 110, f, 0, 0));
      lampAt(ctx, PLACE.fuel + 110, f, 0, 5, 3, { color: '#ffc070', reach: 24, power: 1.8 });
    }
    yield;
    for (const [s, dir, k] of [
      [TUN + 60, 1, 'in'],
      [1050, 1, 'in'],
      [2010, -1, 'back'],
      [2470, 1, 'mid'],
      [3330, 1, 'mid'],
      [3700, 1, 'up'],
      [4260, -1, 'down'],
      [5240, 1, 'north'],
      [L - TUN - 120, 1, 'north'],
      [L - TUN - 190, -1, 'down'],
      [TUN + 190, -1, 'back'],
      [1180, -1, 'back'],
    ])
      // prettier-ignore
      if (has(s)) overhead(ctx, s, dir, A.way[k]);
    for (const [s, side, k] of [
      [740, 1, 'aoyama'],
      [1106, -1, 'omote'],
      [2066, -1, 'jingu'],
      [2528, 1, 'cat'],
      [3010, -1, 'koen'],
      [PLACE.dogen - 60, -1, 'dogen'],
      [5300, 1, 'yamate'],
    ])
      // prettier-ignore
      if (has(s)) named(ctx, s, side, A.street[k]);
    yield;
    // what is only seen from near, and the screens
    for (const o of ctx.fine.meshes(ctx.mat, 0, 230)) {
      ctx.group.add(o);
      yield;
    }
    if (!ctx.vision.empty) {
      const o = ctx.vision.mesh(screens());
      o.userData.near = 1000;
      ctx.group.add(o);
      yield;
    }
  },
  done(w, ctx) {
    // the slip road's last stretch: its walls, lamps, covered bend and boards, as at the other end in Shinjuku
    const e = buildEnd(X, 'h', path, () => false, (rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } }))),
      shut = new THREE.Group(),
      last = new THREE.Group(),
      m = new Mesher();
    for (let i = 0; i < 4; i++) {
      m.at(path.frame(X.n + 1.6, -9.3 - i * 2.15, 0));
      m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
      m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
    shut.add(m.mesh(ctx.mat));
    shut.visible = false;
    const blocks = gates(ctx.mat);
    last.add(blocks);
    const core = hollow(w.group, X, X.rh, w.rms);
    w.group.add(e.group, shut, last);
    w.owns.push(core, e.atlas.tex, pics);
    const P = {},
      under = [];
    for (const l of e.lights) {
      if (project(X.rh.path, l.x, l.z, X.rh.len / 2, X.rh.len, P).s < X.cover[1] - X.uh - 2) under.push(l);
      else {
        l.s = project(path, l.x, l.z, X.n, 170, P).s;
        w.lights.push(l);
      }
    }
    w.lights.sort((p, q) => p.s - q.s);
    w.rms.push(e.rm);
    w.ends = [{ X, R: X.rh, group: e.group, deep: e.deep, rm: e.rm, lights: under, core, gap: { on: v => (shut.visible = !v) } }];
    const last_ = new THREE.Vector3(1e9, 0, 0),
      take = list => {
        for (const o of list) if (o.isMesh) far.push(o);
        last_.x = 1e9;
      };
    take(w.group.children);
    w.added = take;
    w.gone = () => {
      far = [];
      pics = null;
      screens().uniforms.uPics.value = null;
      tidy();
    };
    w.live.update = (dt, t, info) => {
      blocks.visible = !road.open();
      const c = info.cam.position;
      if (c.distanceToSquared(last_) < 144) return;
      last_.copy(c);
      for (const o of far) {
        const g = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere);
        o.visible = g.center.distanceTo(c) - g.radius < (o.userData.near || 640);
      }
    };
  },
};
let asphalt = null; // the road's own surface, for the ways that lead off the crossing
/** The steps that build it: js/worlds.js takes one a frame */
export const shibuyaSteps = () => {
  begin();
  asphalt ||= sample(PLACES[SHIBUYA], DRESS).children[1].material;
  return farSteps(PLACES[SHIBUYA], DRESS);
};
/** Its shaders on small pieces, for the start of the campaign */
export function shibuyaSample() {
  const g = sample(PLACES[SHIBUYA], DRESS),
    o = g.children[0].clone();
  o.material = rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } });
  const c = new Mesher();
  c.set('#ffffff').quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]);
  const v = c.mesh(screens()),
    p = gathered([0, 0, 0], [0, 0, 0, 0], [0, 0, 0]);
  for (const x of [v, p]) x.frustumCulled = false;
  g.add(o, v, p);
  return g;
}
