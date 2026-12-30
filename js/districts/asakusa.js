// The world of Asakusa and the river (di 13): what stands along the road of js/asakusa.js, built a little a frame (js/districts/far.js).
// Mukojima's back street, lanes between small houses with the public bath and a corner shrine, the avenue with its rickshaws, the red gate,
// the street of closed shops, the temple and its pagoda, three bridges and two roads down at the water, the tower of paper light.
// Houses: asakusa-town.js, everything painted: asakusa-paint.js, the river: asakusa-river.js
import { THREE, rng, pick, lin, clamp } from '../kit.js';
import { TUN } from '../road.js';
import { RAMPS } from '../net.js';
import { PLACES } from '../places.js';
import { ASAKUSA, PLACE, road, path, half, begin, nextPart, riverAt, lanternNight, force } from '../asakusa.js';
import { time } from '../nightly.js';
import { Mason, Yard } from '../mason.js';
import { farSteps, sample } from './far.js';
import { surfaceOf, buildEnd, hollowing } from './ramps.js';
import { project } from '../ramps.js';
import * as K from './quarters/common.js';
import { paint } from './asakusa-paint.js';
import * as T from './asakusa-town.js';
import * as R from './asakusa-river.js';

const { PI, sin, cos, abs, min, max, hypot, round, floor, ceil } = Math,
  L = path.len,
  X = RAMPS.find(x => x.id === 'asakusa-in'),
  M4 = () => new THREE.Matrix4(),
  NONE = M4();
let rm = null, // the surface of the slip road's last stretch, kept between visits for its program
  A = null; // the pictures of this visit

/** Worn asphalt with one line down the middle where it is narrow, granite slabs from the gate to the temple */
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w-.14,w-.11,al), paint=0.; vec3 pc=vec3(.66,.65,.63); float lanes=step(al,w-.3);
      alb*=.92+.16*n1; float wear=band(al,1.3,.3)+band(al,2.9,.3)+band(al,4.6,.3)+band(al,6.2,.3); alb*=1.-.13*min(wear,1.)*lanes; float seam=band(mod(s,36.),0.,.05); alb*=1.-.35*seam*lanes; float mend=step(.86,h21(vec2(floor(s/13.),floor(lat/2.6))))*lanes; alb*=1.-.22*mend;
      float slab=smoothstep(${(PLACE.gate - 26).toFixed(1)},${(PLACE.gate - 25).toFixed(1)},s)*(1.-smoothstep(${(PLACE.temple + 30).toFixed(1)},${(PLACE.temple + 31).toFixed(1)},s));
      float wide2=smoothstep(6.6,7.2,w); float mid=max(band(lat,.14,.055),band(lat,-.14,.055))*wide2+band(lat,0.,.07)*step(fract(s/8.),.55)*(1.-wide2); float dash=band(al,3.75,.06)*step(fract(s/10.),.5)*wide2, edge=band(al,w-.55,.06)*(1.-wide2)*.8; paint=max(max(mid,dash),edge);
      for(int i=0;i<4;i++){ float z=i==0?${(PLACE.avenue + 14).toFixed(1)}:i==1?${(PLACE.gate - 34).toFixed(1)}:i==2?${(PLACE.red - 96).toFixed(1)}:${(PLACE.yellow + 118).toFixed(1)}; float e=abs(s-z); paint*=step(4.6,e); paint=max(paint,step(e,2.)*step(fract(lat/1.1),.5)*step(al,w-.5)); paint=max(paint,band(e,4.2,.18)*step((s-z)*lat,0.)*step(al,w-.5)); }
      paint*=.5+.5*smoothstep(.2,.55,n2+.3*n1); paint*=1.-slab; alb=mix(alb,pc,clamp(paint,0.,1.)*.86);
      if(slab>0.){ vec2 q=vec2(s/1.9,(lat+20.)/.95); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x)*1.9,min(f.y,1.-f.y)*.95), gap=1.-smoothstep(.012,.03+fwidth(lat)*.6,e); vec3 st=vec3(.135,.125,.13)*(.72+.5*h21(id))*(.85+.3*n2); st*=1.-.6*gap*(1.-smoothstep(.1,.5,fwidth(q.y))); st=mix(st,vec3(.2,.17,.15),band(al,0.,.95)*.5); alb=mix(alb,st,slab); }
      alb=mix(alb,vec3(.12,.115,.13)*(.7+.5*n2),walk);`;

// ---------------------------------------------------------------- where what stands
/** [from, to, manner of building, metres of pavement in front of it] */
const S0 = PLACE.shops,
  ZONES = [
    [TUN + 8, PLACE.lanes[0] - 16, 'start', 2.8],
    [PLACE.lanes[0] - 16, PLACE.lanes[1] + 8, 'lanes', 1.15],
    [PLACE.lanes[1] + 8, PLACE.gate - 8, 'avenue', 4.4],
    [PLACE.gate - 8, S0[1] + 4, 'shops', 0.95],
    [S0[1] + 4, PLACE.red - 48, 'south', 1.7],
    [PLACE.red - 48, PLACE.tower - 14, 'river', 3],
    [PLACE.tower - 14, L - TUN - 8, 'tower', 4],
  ];
const zoneAt = s => ZONES.find(z => s >= z[0] && s < z[1]) || (s < 1000 ? ZONES[0] : ZONES[6]);
const paveAt = s => zoneAt(s)[3];
const SHRINE = PLACE.lanes[0] + 462;
/** Kept free along the kerb: [from, to, side, or 0 for both] */
const HOLD = [
  [386, 668, -1], // the slip road from Harumi-dori and its covered bend
  [PLACE.bath - 9, PLACE.bath + 9, 1],
  [SHRINE - 5, SHRINE + 5, -1],
  [PLACE.gate - 9, S0[1] + 4, 0],
  [S0[1] + 4, PLACE.south + 84, -1], // the temple
  [PLACE.tower - 62, PLACE.tower + 96, -1], // the tower
  ...[PLACE.red, PLACE.blue, PLACE.yellow].map(c => [c - 56, c + 56, 0]),
];
const held = (a, b, side) => HOLD.find(h => a < h[1] && b > h[0] && (!h[2] || h[2] === side));
/** The temple's own frame: the end of the shopping street, looking on to the hall */
const PRECINCT = path.frame(PLACE.temple, 0, 0),
  onPrecinct = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(PRECINCT),
  PAGODA = onPrecinct(100, -86),
  HALL = onPrecinct(-3, -60),
  TOWER = (() => new THREE.Vector3(-72, 0, -6).applyMatrix4(path.frame(PLACE.tower, 0, 0)))();

let TRACK = null;
/** Is there room for something of this radius, clear of the road, the slip road, the river, the temple and the tower? */
function free(x, z, r, dry = true) {
  if (!TRACK) {
    TRACK = [];
    for (let s = 0; s < L; s += 7) {
      const p = path.at(s);
      TRACK.push(p.x, p.z, max(half(s, -1), half(s, 1)) + paveAt(s) + 5);
    }
    const P = X.rh.path;
    for (let s = 0; s < P.len; s += 5) {
      const p = P.at(s);
      TRACK.push(p.x, p.z, 11);
    }
    TRACK.push(PAGODA.x, PAGODA.z, 24, HALL.x, HALL.z, 40, TOWER.x, TOWER.z, 34);
    const mid = onPrecinct(50, -92);
    TRACK.push(mid.x, mid.z, 46);
  }
  if (dry && abs(riverAt(x, z).v) < R.EDGE + 2 + r) return false;
  for (let i = 0; i < TRACK.length; i += 3) {
    const a = TRACK[i] - x,
      b = TRACK[i + 1] - z,
      q = TRACK[i + 2] + r;
    if (a * a + b * b < q * q) return false;
  }
  return true;
}
/** Metres from the kerb to where the river's terrace begins, up to `most` */
function shore(s, side, most) {
  const a = path.pos(s, side * half(s, side)),
    b = path.pos(s, side * (half(s, side) + 1)),
    v = riverAt(a.x, a.z).v,
    k = riverAt(b.x, b.z).v - v;
  if (abs(v) < R.EDGE) return 0;
  if (v * k >= -1e-3) return most;
  return clamp((abs(v) - R.EDGE - 0.4) / abs(k), 0, most);
}

/** The tools a lot is drawn with, standing in frame f near s */
const kit = (ctx, s, f, w = 0, D = 0) => ({
  A,
  m: ctx.chunks.at(s).at(f),
  d: ctx.fine.at(s).at(f),
  g: ctx.glows.at(s).at(f),
  w,
  D,
  r: ctx.rand,
  ctx,
});
let gleams = []; // lamps by the water: the nearest ten lie on it
function lampAt(ctx, s, f, x, y, z, { color = '#ffd0a0', reach = 20, power = 1.2, down = 0.2 } = {}) {
  const e = f.elements,
    l = {
      s,
      x: e[0] * x + e[8] * z + e[12],
      y: y + e[13],
      z: e[2] * x + e[10] * z + e[14],
      r: reach,
      c: lin(color).map(q => q * power * 2.4),
      down,
    };
  ctx.lights.push(l);
  if (abs(riverAt(l.x, l.z).v) < 52) gleams.push([l.x, l.y, l.z, 0.5 + power * 0.4, lin(color)]);
}
/** What js/districts/asakusa-river.js hangs its lamps up with. Those on the terrace light the street too, a little */
const riverLamp = ctx => ({
  lamp: (s, f, [x, y, z], color, power = 0.9, down = false) => lampAt(ctx, s, f, x, y, z, { color, reach: down ? 24 : 15, power: down ? power * 1.5 : power, down: down ? 0.8 : 0.2 }), // prettier-ignore
  key: u => PLACE.red + u * 1.32, // (which mesh a piece of the bank goes into)
  free,
});
/** The frame of a lot at s: on the pavement's height where that is highest, facing the road */
function stand(s, side, w = 8, out = 0) {
  const top = max(path.y(clamp(s - w / 2, 0, L)), path.y(clamp(s + w / 2, 0, L)), path.y(s)) - path.y(s);
  return path.faceRoad(s, side * (half(s, side) + paveAt(s) + out), top + 0.17);
}

// ---------------------------------------------------------------- along the kerb
/** Pavement on both sides with its kerb stone, a wall of stone where the road stands above the ground, and dark ground behind */
function* pavement(ctx, a, b) {
  for (let s = a; s < b; s += 4) {
    const e = min(b, s + 4),
      m = ctx.chunks.at(s).at(NONE),
      over = [PLACE.red, PLACE.blue, PLACE.yellow].some(c => abs(s + 2 - c) < R.EDGE);
    for (const side of [-1, 1]) {
      const slip = side < 0 && e > X.n - 62 && s < X.z0 - 6;
      if (slip) continue;
      const wide = over ? 3 : min(shore(s, side, 14), paveAt(s) + 1.2, 14),
        wide2 = over ? 3 : min(shore(e, side, 14), paveAt(e) + 1.2, 14);
      const p = (q, x, y) => {
        const v = path.pos(q, side * (half(q, side) + x), y);
        return [v.x, v.y, v.z];
      };
      const slab = (x0, y0, x1, y1, z0, z1, uv) => {
        const a = p(s, x0, y0),
          b = p(s, x1, y1),
          c = p(e, z1, y1),
          d = p(e, z0, y0);
        // where it runs out to nothing a corner is missing: it is laid from the end that is there, or it had no way to face
        if (x1 - x0 < 1e-3) return z1 - z0 < 1e-3 ? 0 : side > 0 ? m.quad(c, d, a, b, uv) : m.quad(d, c, b, a, uv);
        side > 0 ? m.quad(a, b, c, d, uv) : m.quad(b, a, d, c, uv);
      };
      m.set('#a8a4b4', 0.02, 0.3).quad(...(side > 0 ? [p(e, 0, 0), p(s, 0, 0), p(s, 0, 0.17), p(e, 0, 0.17)] : [p(s, 0, 0), p(e, 0, 0), p(e, 0, 0.17), p(s, 0, 0.17)])); // prettier-ignore
      m.set('#b4b0c0', 0.02, 0.35);
      slab(0, 0.17, min(0.3, wide), 0.17, 0, min(0.3, wide2));
      if (wide > 0.35 || wide2 > 0.35) {
        m.set('#ffffff', 0, 0.35, 8);
        const n = max(wide, wide2) > 3.5 ? 2 : 1;
        for (let i = 0; i < n; i++) slab(0.3 + (i * (wide - 0.3)) / n, 0.17, 0.3 + ((i + 1) * (wide - 0.3)) / n, 0.17, 0.3 + (i * (wide2 - 0.3)) / n, 0.3 + ((i + 1) * (wide2 - 0.3)) / n, A.pave.uv); // prettier-ignore
      }
      const y = path.y(s + 2);
      if (y > 0.12 && !over) {
        // the ramp up to a bridge: a wall of stone down to the ground, a rail on top of it where no house stands
        const down = q => -path.y(q) - 0.3,
          at = (q, o, h) => p(q, o, h);
        m.set('#ffffff', 0.03, 0.15, 8);
        const q = [at(e, wide2, down(e)), at(s, wide, down(s)), at(s, wide, 0.17), at(e, wide2, 0.17)];
        side > 0 ? m.quad(...q, A.stone.uv) : m.quad(q[1], q[0], q[3], q[2], A.stone.uv);
      }
      if (round(s / 4) % 3 === 0 && !over) {
        const z = min(b, s + 12),
          far = min(shore(s, side, 44), 44),
          far2 = min(shore(z, side, 44), 44),
          x0 = min(wide, far),
          low = q => -path.y(q) - 0.04,
          g = (q, x, y_) => p(q, x, y_);
        if (far > x0 + 0.5) {
          m.set('#2a2630', 0.01);
          const P = [g(s, x0, low(s)), g(s, far, low(s) - 0.05), g(z, far2, low(z) - 0.05), g(z, x0, low(z))];
          side > 0 ? m.quad(...P) : m.quad(P[3], P[2], P[1], P[0]);
        }
      }
    }
    if (round(s / 4) % 6 === 5) yield;
  }
}
/** Houses shoulder to shoulder on both sides, wherever there is dry ground for them */
function* rows(ctx, a, b) {
  for (const side of [-1, 1])
    for (const [from, to, name] of ZONES) {
      if (name === 'shops') continue;
      const Z = T.STYLE[name];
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
          real = max(4, w * k - 0.1),
          D = 10,
          back = path.pos(q, side * (out + D * 0.6), 0),
          v = abs(riverAt(back.x, back.z).v);
        if (v < R.EDGE + 6.5) {
          s += 6; // the river
          continue;
        }
        const f = stand(q, side, w),
          c = kit(ctx, q, f, real, D),
          h = T.house(c, Z);
        c.m.at(f).set('#ffffff', 0.03, 0.1, 8);
        const deep = 1.2 + path.y(q);
        c.m.quad([-real / 2, -deep, 0.02], [real / 2, -deep, 0.02], [real / 2, 0, 0.02], [-real / 2, 0, 0.02], A.stone.uv);
        c.m.set('#2c2834').box(0, -deep, -D / 2, real, deep, D, 'bdt');
        if (h.open || ctx.rand() < 0.3) lampAt(ctx, q, f, 0, 2.7, 1.9, { color: pick(ctx.rand, ['#ffc890', '#ffb880', '#ffe0b8']), reach: 14, power: h.open ? 1.15 : 0.7 }); // prettier-ignore
        s += w;
        yield;
      }
    }
}
/** A street lamp of each part of town, people going home, bicycles */
function* kerbs(ctx, a, b) {
  const r = ctx.rand;
  for (let s = ceil(a / 8) * 8; s < b; s += 8) {
    const [, , name, pave] = zoneAt(s);
    if (held(s, s + 8, 0) && name !== 'shops') continue;
    for (const side of [-1, 1]) {
      if (side < 0 && s > X.n - 70 && s < X.z0) continue;
      const room = min(shore(s + 4, side, 14), pave);
      if (room < 0.7) continue;
      if (r() < { start: 0.18, lanes: 0.16, avenue: 0.55, shops: 0.3, south: 0.4, river: 0.22, tower: 0.2 }[name]) {
        const n = r() < 0.4 ? 2 : 1,
          x = r() * 6;
        for (let i = 0; i < n; i++) walker(ctx, s + x + i * 0.6, side, min(0.55 + r() * max(0.1, room - 1.2), room - 0.3));
      }
    }
  }
  yield;
  for (let s = ceil(a / 13) * 13; s < b; s += 13) {
    const [, , name] = zoneAt(s),
      k = round(s / 13),
      side = k % 2 ? 1 : -1;
    if (name === 'shops' || name === 'lanes' || name === 'south') continue; // these have lamps of their own
    if ([PLACE.red, PLACE.blue, PLACE.yellow].some(c => abs(s - c) < 62)) continue;
    if (side < 0 && s > X.n - 64 && s < X.z0 + 4) continue;
    if (k % 4 > 1) continue;
    if (shore(s, side, 14) < 0.7) continue;
    const H = 7.4,
      out = 1.6,
      f = path.faceRoad(s, side * (half(s, side) + 0.5), 0.17),
      m = ctx.chunks.at(s).at(f),
      color = { start: '#ffbe78', avenue: '#ffd2a0', river: '#ffc27c', tower: '#ffd8a8' }[name],
      c = lin(color);
    m.set('#3a3a4c', 0, 0.3)
      .cyl(0, 0, 0, 0.13, 0.1, 0.8, 8)
      .cyl(0, 0.8, 0, 0.065, 0.05, H - 0.8, 7, false);
    m.tube([[0, H - 0.3, 0], [0, H + 0.1, 0.5], [0, H + 0.16, out]], 0.045, 6); // prettier-ignore
    m.set('#2a2a38').box(0, H + 0.1, out, 0.36, 0.14, 1, '');
    m.set(c.map(v => v * 0.8 + 0.2), 6).quad([-0.14, H + 0.09, out - 0.42], [0.14, H + 0.09, out - 0.42], [0.14, H + 0.09, out + 0.42], [-0.14, H + 0.09, out + 0.42]); // prettier-ignore
    if (name === 'avenue') {
      const p = ctx.fine.at(s).at(f);
      p.set('#ffffff', 0.32, 0, 8).sign(A.banner[k % 3], 0.5, H - 3.4, 0, 0.62, 2.4, true);
    }
    ctx.glows
      .at(s)
      .at(f)
      .set(c, 0.12, 1)
      .cyl(0, 0.05, out, 3.4, 0.2, H - 0.1, 12, false);
    lampAt(ctx, s, f, 0, H, out, { color, reach: 25, power: 2.1, down: 0.9 });
    yield;
  }
}
/** Lanes: poles of wood with their wires and a small lamp, now and then lanterns on a line from house to house */
function* lanes(ctx, a, b) {
  const [from, to] = [PLACE.lanes[0] - 14, PLACE.lanes[1] + 4];
  let last = null;
  for (let s = max(ceil(a / 24) * 24, from); s < min(b, to); s += 24) {
    const k = round(s / 24),
      side = k % 2 ? 1 : -1,
      f = path.faceRoad(s, side * (half(s, side) + 0.42), 0.17),
      m = ctx.chunks.at(s).at(f),
      d = ctx.fine.at(s),
      H = 7.6;
    m.set('#4c3c38', 0.03).cyl(0, 0, 0, 0.16, 0.11, H, 8);
    for (let y = 0.6; y < 2; y += 0.28) m.set(round(y / 0.28) % 2 ? '#e8b428' : '#1c1a24', 0.06).cyl(0, y, 0, 0.175, 0.172, 0.28, 8, false);
    m.set('#5a4c48', 0.03)
      .box(0, H - 0.8, 0, 1.7, 0.12, 0.12, '')
      .box(0, H - 1.5, 0, 1.2, 0.1, 0.1, '');
    m.set('#6c7080', 0.05, 0.3).cyl(0.35, H - 2.7, 0.1, 0.24, 0.24, 0.8, 9);
    m.set('#3a3a48').bar([0, 4.9, 0], [0, 5.15, 0.8], 0.06).cyl(0, 5.1, 0.85, 0.34, 0.08, 0.16, 9);
    m.set('#ffd9a0', 4.4).cyl(0, 4.92, 0.85, 0.14, 0.14, 0.2, 8);
    ctx.glows.at(s).at(f).set('#ffc078', 0.14, 1).cyl(0, 0.05, 0.85, 2.5, 0.2, 4.9, 12, false);
    lampAt(ctx, s, f, 0, 4.9, 0.95, { color: '#ffc27c', reach: 19, power: 1.6, down: 0.8 });
    const tip = [-0.8, -0.3, 0.3, 0.8].map(x => new THREE.Vector3(x, H - 0.68, 0).applyMatrix4(f));
    if (last)
      for (let i = 0; i < 4; i++) {
        const p = last[i],
          q = tip[3 - i],
          line = Array.from({ length: 6 }, (_, j) => [p.x + ((q.x - p.x) * j) / 5, p.y + ((q.y - p.y) * j) / 5 - 0.55 * sin((j * PI) / 5), p.z + ((q.z - p.z) * j) / 5]); // prettier-ignore
        d.at(NONE).set('#14121c').tube(line, 0.018, 4);
      }
    last = tip;
    if (k % 3 === 0) lines(ctx, s + 9, 4.6, ['#ff5a30', '#ffc878', '#ff5a30', '#fff0d0']);
    yield;
  }
}
/** Lanterns on a line right across the street at s */
function lines(ctx, s, y, cols, sag = 0.5, posts = false) {
  const w = half(s, 1) + 0.9,
    f = path.frame(s, 0, 0),
    m = ctx.chunks.at(s).at(f),
    P = Array.from({ length: 11 }, (_, i) => [-w + (i * 2 * w) / 10, y - sin((i / 10) * PI) * sag, 0]);
  ctx.fine.at(s).at(f).set('#1c1a26').tube(P, 0.015, 4);
  if (posts)
    for (const x of [-w, w])
      m.set('#8a2c20', 0.1)
        .cyl(x, 0, 0, 0.09, 0.06, y + 0.1, 7, false)
        .set('#e8b850', 0.4)
        .cyl(x, y + 0.1, 0, 0.1, 0.02, 0.2, 7);
  for (let i = 1; i < 10; i++) K.lantern(m, P[i][0], P[i][1] - 0.5, P[i][2], 0.17, 0.42, cols[i % cols.length], 1.5);
  lampAt(ctx, s, f, 0, y - 0.6, 0, { color: '#ffb070', reach: 15, power: 1, down: 0 });
}
/** Somebody on the pavement, a flat figure with two sides */
function walker(ctx, s, side, out) {
  const r = ctx.rand,
    f = path.faceRoad(s, side * (half(s, side) + out), 0.17);
  ctx.fine
    .at(s)
    .at(f)
    .move(0, 0, 0, (r() - 0.5) * 1.6)
    .set('#ffffff', 0.05, 0, 8)
    .sign(pick(r, A.who), 0, 0, 0, 0.93, 1.72, true)
    .pop();
}
/** Taller houses behind the fronts, near and far: low here, higher towards the tower */
const TALL = { start: [9, 24], lanes: [8, 17], avenue: [14, 34], shops: [9, 18], south: [9, 24], river: [14, 40], tower: [18, 48] };
function* behind(ctx, a, b) {
  const r = rng(700 + floor(a));
  for (let s = a + 6; s < b; s += 13) {
    const [, , name] = zoneAt(s),
      [lo, hi] = TALL[name];
    for (const side of [-1, 1]) {
      const open = side < 0 && ((s > PLACE.tower - 120 && s < PLACE.tower + 96) || (s > PLACE.temple - 10 && s < PLACE.south + 110)); // the view of tower and temple
      for (const [near, deep, k] of [
        [17, 16, 1],
        [46, 80, 1.6],
      ]) {
        if (k > 1 && r() < 0.45) continue;
        if (open) continue;
        const w = 9 + r() * 10,
          d = 9 + r() * 8,
          lat = side * (half(s, side) + paveAt(s) + near + r() * deep),
          p = path.pos(s, lat, 0);
        if (!free(p.x, p.z, hypot(w, d) / 2)) continue;
        const H = (lo + r() * r() * (hi - lo)) * k,
          f = path.faceRoad(s, lat, -path.y(s)),
          m = ctx.chunks.at(s).at(f);
        if (H < 13 && r() < 0.7) {
          // a wooden house from behind: a roof among roofs
          const c = kit(ctx, s, f, w, d);
          m.set('#4a3a34', 0.05).box(0, 0, 0, w, H * 0.6, d, 'dt');
          m.set('#ffd8a0', 1.1).box(w * 0.2, H * 0.36, d / 2 + 0.02, 1.7, 1.2, 0.04, 'fd').box(-w * 0.22, H * 0.36, d / 2 + 0.02, 1.7, 1.2, 0.04, 'fd'); // prettier-ignore
          for (const z of [1, -1]) T.into(c, 0, 0, 0, z > 0 ? 0 : PI, () => T.tiles(c, -w / 2 - 0.4, w / 2 + 0.4, H * 0.58, d / 2 + 0.6, H * 0.58 + d * 0.28, 0, { step: 5 })); // prettier-ignore
          continue;
        }
        m.building(0, -1, 0, w, H + 1, d, { wall: pick(r, ['#5a5066', '#6a5a60', '#4c4a64', '#7a6a68', '#54485a']), style: pick(r, [0, 0, 4, 1, 3]), seed: r(), bright: 0.95, cw: 2.8, fh: 3.1 }); // prettier-ignore
        if (r() < 0.45) m.set('#8a8490', 0.05).cyl(r() * 3 - 1.5, H + 1, 0, 1, 1, 1.7, 8);
        if (H > 34) for (const x of [-1, 1]) m.set('#ff4038', 3).box((x * w) / 2.2, H + 0.7, 0, 0.34, 0.34, 0.34); // steady
      }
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
    bw = 4.6,
    bh = (bw * rect.h) / rect.w,
    x = max(-4.1, -w + 1.6);
  m.set('#6a7080', 0.02, 0.3).cyl(-w - 0.6, 0, 0, 0.16, 0.12, 5.4 + bh, 8, false);
  for (const y of [5.6, 5.1 + bh]) m.bar([-w - 0.6, y, 0], [x + bw / 2, y, 0], 0.11);
  m.set('#3a4250', 0.04).quad([x + bw / 2, 5.2, -0.08], [x - bw / 2, 5.2, -0.08], [x - bw / 2, 5.2 + bh, -0.08], [x + bw / 2, 5.2 + bh, -0.08]); // prettier-ignore
  m.set('#ffffff', 0.95, 0, 1).sign(rect, x, 5.2, 0.1, bw);
}
/** The street's name on a post at the kerb */
function named(ctx, s, side, rect) {
  const m = ctx.chunks.at(s).at(path.frame(s, side * (half(s, side) + 0.5), 0.17));
  m.set('#7a7e8c', 0.02, 0.3).cyl(0, 0, 0, 0.05, 0.05, 3.4, 7, false);
  m.set('#ffffff', 1, 0, 1).sign(rect, side * 0.72, 2.75, 0.03, 1.4);
  m.move(side * 0.72, 0, 0, PI)
    .sign(rect, 0, 2.75, 0.03, 1.4)
    .pop();
}

// ---------------------------------------------------------------- the gate, the shops, the temple
/** Round trees and willows along the wide streets, rickshaws before the gate */
function* trees(ctx, a, b) {
  for (let s = ceil(a / 26) * 26 + 13; s < b; s += 26) {
    const [, , name] = zoneAt(s);
    if (name === 'lanes' || name === 'shops') continue;
    for (const side of [-1, 1]) {
      if (held(s - 3, s + 3, side) || shore(s, side, 14) < 2.4 || s < TUN + 40 || s > L - TUN - 40) continue;
      if (name === 'south' && paveAt(s) < 2) continue;
      const c = kit(ctx, s, path.faceRoad(s, side * (half(s, side) + 1.3), 0.17));
      T.tree(
        c,
        0,
        0,
        (name === 'avenue' ? 6.4 : 7) + ctx.rand() * 1.4,
        name === 'avenue' || (name === 'start' && round(s / 26) % 2) ? 'willow' : 'round',
        name === 'avenue' || (name === 'start' && round(s / 26) % 2) ? 1.9 : 1.3, // clear of a van's roof
      );
    }
    yield;
  }
}
function* gateway(ctx) {
  const s = PLACE.gate,
    f = path.frame(s, 0, 0),
    c = kit(ctx, s, f);
  T.gate(c, half(s, 1));
  for (const z of [-7, 7]) lampAt(ctx, s, f, 0, 6, z, { color: '#ffb084', reach: 26, power: 2.4, down: 0 });
  for (const x of [-9, 9]) lampAt(ctx, s, f, x, 6.4, 4.5, { color: '#ffd0a0', reach: 20, power: 2 });
  yield;
  // side walls of the gate, so that nobody sees round it into nothing
  for (const side of [-1, 1]) {
    const x = side * (half(s, side) + 13);
    c.m.at(f).set('#e0d8d4', 0.06).box(x, 0, 0, 13, 3.6, 0.5, 'd');
    T.into(c, x, 0, 0, 0, () => T.tiles(c, -6.7, 6.7, 3.5, 0.9, 4.2, 0));
    T.into(c, x, 0, 0, PI, () => T.tiles(c, -6.7, 6.7, 3.5, 0.9, 4.2, 0));
  }
  // rickshaws put away for the night, and a map of the quarter under a lamp
  for (const [q, side] of [
    [s - 24, -1],
    [s - 29, -1],
    [s - 34, -1],
    [s - 27, 1],
    [s - 32, 1],
  ])
    // prettier-ignore
    ctx.fine.at(q).at(path.faceRoad(q, side * (half(q, side) + 1.7), 0.17)).set('#ffffff', 0.12, 0, 8).sign(A.rick, 0, 0, 0, 2.7, 2.1, true);
  yield;
}
function* shops(ctx, a, b) {
  const [from, to] = S0,
    w = 4.4,
    n = floor((to - from) / w);
  if (a >= to || b <= from) return;
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++) {
      const s = from + (i + 0.5) * w;
      if (i % 15 === 14) {
        // a gap where a lane crosses: lanterns over it, a tree at its end
        const f = stand(s, side, w),
          c = kit(ctx, s, f, w, 10);
        for (let k = 0; k < 4; k++) K.lantern(c.m, -1.5 + k, 3.3, -0.4, 0.24, 0.55, k % 2 ? '#fff0d0' : '#ff5030', 1.6);
        c.m.set('#5a5260', 0.02).quad([-2.2, 0.01, 0], [2.2, 0.01, 0], [2.2, 0.01, -26], [-2.2, 0.01, -26]);
        T.tree(c, 0.6, -13, 7.5);
        T.stoneLamp(c, -1.4, -5, 1);
        c.m.set('#4a3c38', 0.05).box(0, 0, -27, 9, 6, 1, 'd').set('#ffd8a0', 1.2).box(0, 1, -26.4, 3, 1.8, 0.05, 'fd');
        lampAt(ctx, s, f, 0, 3, -6, { color: '#ffb878', reach: 16, power: 1.2 });
        continue;
      }
      const c = kit(ctx, s, stand(s, side, w), w, 5);
      T.unit(c, i + (side > 0 ? 3 : 0));
      if ((i + (side > 0 ? 3 : 0)) % 3 === 0) lampAt(ctx, s, c.m.M, 0, 3, 1.4, { color: '#ffc48a', reach: 15, power: 1.25, down: 0.2 });
      if (i % 4 === 3) yield;
    }
  // lines of lanterns over the whole street, and the banners of the season
  for (let s = from + 14; s < to - 6; s += 22) {
    lines(ctx, s, 5.5, ['#ff5030', '#fff0d0'], 0.35);
    yield;
  }
}
/** The temple: forecourt of stone, the hall straight ahead of the shopping street, the bowl for incense, stone lamps along the road */
function* temple(ctx) {
  const s = PLACE.temple,
    f = PRECINCT,
    c = kit(ctx, s, f),
    { m } = c;
  m.set('#ffffff', 0.03, 0.4, 8);
  for (let x = -52; x < 156; x += 8)
    for (let z = -44; z > -140; z -= 8) {
      const p = onPrecinct(x + 4, z - 4);
      if (path && near(p.x, p.z) < 11.5) continue;
      m.quad([x, 0.03, z], [x + 8, 0.03, z], [x + 8, 0.03, z - 8], [x, 0.03, z - 8], A.pave.uv);
    }
  yield;
  T.into(c, -3, 0, -41.5, 0, () => T.burner(c));
  lampAt(ctx, s, f, -3, 3, -39, { color: '#ffb070', reach: 18, power: 1.6 });
  lampAt(ctx, s, f, -3, 9, -46, { color: '#ffb080', reach: 30, power: 2.6 });
  lampAt(ctx, s + 60, f, 60, 5, -48, { color: '#ffc890', reach: 24, power: 1.6 });
  for (const [x, z] of [[-22, -40], [18, -46], [40, -50], [62, -56], [-30, -50], [80, -62], [118, -92], [126, -110]]) T.tree(c, x, z, 7.5 + ctx.rand() * 2.5); // prettier-ignore
  yield;
  // a fence of low stone posts with lamps on the temple's side of the road, broken where one walks in
  for (let q = PLACE.temple + 14; q < PLACE.south + 84; q += 1.5) {
    if (abs(q - (PLACE.temple + 96)) < 6) continue;
    const g = path.faceRoad(q, -(half(q, -1) + 2.2), 0.17);
    ctx.chunks.at(q).at(g).set('#b8b2bc', 0.06, 0.2).box(0, 0, 0, 0.26, 1.15, 0.26, 'd').box(0, 0.72, 0, 1.5, 0.14, 0.12, '');
    if (round((q - PLACE.temple) / 1.5) % 7 === 0) {
      const k = kit(ctx, q, path.faceRoad(q, -(half(q, -1) + 1.4), 0.17));
      T.stoneLamp(k, 0, 0, 1);
      lampAt(ctx, q, k.m.M, 0, 1.8, 0.5, { color: '#ffb868', reach: 13, power: 1.3 });
    }
  }
  yield;
  // red banners with the temple's festival, between the hall and the pagoda
  for (let x = 30; x < 84; x += 6) {
    m.at(f).set('#3a3444').cyl(x, 0, -66, 0.05, 0.05, 5, 6, false);
    ctx.fine
      .at(s)
      .at(f)
      .set('#ffffff', 0.4, 0, 8)
      .sign(A.banner[0], x + 0.5, 1.6, -66, 0.8, 3.2, true);
  }
}
/** How far (x, z) lies from the road's middle, near the temple */
function near(x, z) {
  let d = 1e9;
  for (let s = PLACE.temple - 20; s < PLACE.red - 60; s += 4) {
    const p = path.at(s);
    d = min(d, hypot(p.x - x, p.z - z));
  }
  return d;
}
/** What is seen from far off is built first and stays: hall, pagoda, tower, water */
function* landmarks(ctx, w) {
  const put = (frame, draw, near_, where) => {
    const c = { A, m: new Mason(), d: new Mason(), g: new Mason(), r: ctx.rand };
    for (const k of [c.m, c.d, c.g]) k.at(frame);
    draw(c);
    for (const [k, mat] of [
      [c.m, ctx.mat],
      [c.g, ctx.glow],
    ])
      if (!k.empty) {
        const o = k.mesh(mat);
        o.userData = { at: where, near: near_ };
        if (mat === ctx.glow) o.renderOrder = 10;
        w.push(o);
      }
  };
  put(M4().copy(PRECINCT).setPosition(PAGODA), T.pagoda, 1500, PLACE.pagoda);
  yield;
  put(M4().copy(PRECINCT).setPosition(HALL), c => T.hall(c), 1000, PLACE.temple);
  yield;
  put(M4().setPosition(TOWER), c => T.tower(c.m, A), 9000, PLACE.tower);
  yield;
  w.push(R.sheet());
}
/** The tower's foot: a round square of stone with trees, its name, light on the ground */
function* foot(ctx) {
  const s = PLACE.tower + 30,
    f = M4().makeRotationY(0).setPosition(TOWER),
    c = kit(ctx, s, f);
  // paving from the road's edge on, level with the street, however the ramp from the bridge comes down beside it
  for (let q = PLACE.tower - 62; q < PLACE.tower + 96; q += 7)
    for (let x = 4; x < 60; x += 8) {
      const at = (s, o) => {
        const v = path.pos(s, -(half(s, -1) + o), 0.04 - path.y(s));
        return [v.x, v.y, v.z];
      };
      if (abs(riverAt(...at(q, x + 8).filter((_, i) => i !== 1)).v) < R.EDGE + 1) continue;
      ctx.chunks
        .at(q)
        .at(NONE)
        .set('#ffffff', 0, 0.35, 8)
        .quad(at(q + 7, x), at(q + 7, x + 8), at(q, x + 8), at(q, x), A.pave.uv);
    }
  yield;
  c.m.set('#8a8494', 0.03, 0.3).cyl(0, -0.6, 0, 34.5, 34.5, 0.72, 40);
  c.m.set('#ffb060', 1.6).cyl(0, 0.02, 0, 24, 24, 0.1, 40, false).cyl(0, 0.02, 0, 34, 34, 0.07, 40, false);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI;
    T.tree(c, cos(a) * 39, sin(a) * 39, 6.5 + ctx.rand() * 1.5);
    if (i % 2) lampAt(ctx, s, f, cos(a) * 34, 3, sin(a) * 34, { color: '#ffc080', reach: 20, power: 1.6 });
  }
  yield;
  // posts of paper light along the kerb
  for (let q = PLACE.tower - 40; q < PLACE.tower + 92; q += 12) {
    const f = path.faceRoad(q, -(half(q, -1) + 3.2), 0.17),
      n = ctx.chunks.at(q).at(f);
    n.set('#5a3a28', 0.05, 0.3).cyl(0, 0, 0, 0.34, 0.3, 0.4, 8);
    n.set('#ffa040', 1.5).cyl(0, 0.4, 0, 0.24, 0.34, 0.8, 8, false).cyl(0, 1.2, 0, 0.34, 0.24, 0.8, 8, false);
    n.set('#5a3a28', 0.05, 0.3).cyl(0, 2, 0, 0.3, 0.1, 0.22, 8);
    lampAt(ctx, q, f, 0, 1.6, 0.6, { color: '#ffa860', reach: 14, power: 1.3, down: 0 });
  }
  yield;
  const g = path.faceRoad(PLACE.tower + 34, -(half(PLACE.tower + 34, -1) + 3.4), 0.17),
    k = kit(ctx, PLACE.tower + 34, g);
  k.m.set('#3c3450', 0.05, 0.3).box(0, 0, 0, 6, 0.5, 0.9, 'd');
  K.plate(k, A.tower, 0, 0.5, 0.3, 2.2, { e: 1.3 });
  lampAt(ctx, PLACE.tower + 34, g, 0, 3, 3, { color: '#ffc080', reach: 18, power: 1.4 });
}

// ---------------------------------------------------------------- putting it up
const PARTS = [
  [TUN, 700],
  [700, 1010],
  [1010, 1330],
  [1330, PLACE.lanes[1] + 8],
  [PLACE.lanes[1] + 8, S0[0]],
  [S0[0], S0[1] + 4],
  [S0[1] + 4, PLACE.red - 140],
  [PLACE.red - 140, PLACE.red + 150],
  [PLACE.red + 150, 3170],
  [3170, 3530],
  [3530, 3930],
  [3930, 4260],
  [4260, 4640],
  [4640, L - TUN],
];
/** Which stretch of the river's banks is built with which part of the road: [bank from, to] by a place in the part */
const BANKS = [
  [PLACE.red - 100, -640, -120],
  [PLACE.red, -120, 200],
  [PLACE.east[0] + 100, 200, 480],
  [PLACE.blue, 480, 800],
  [PLACE.west[0] + 80, 800, 1050],
  [PLACE.yellow, 1050, 1350],
  [PLACE.tower + 100, 1350, 1900],
];
/** Blocks across both ends, there in an event only */
function gates(mat) {
  const m = new Mason();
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
/** Is this place on the road or its pavement? The house over the slip road's mouth keeps off it */
const onRoad = (x, z) => {
  const q = project(path, x, z, X.n - 60, 120, {});
  return abs(q.lat) < half(q.s, q.lat < 0 ? -1 : 1) + 0.6;
};
let far = [],
  festive = false; // is this visit's night the one of the paper lanterns?
const DRESS = {
  surface: SURFACE,
  level: 'clamp(1.-abs(vP.y)*3.,0.,1.)', // up on a bridge the mirror is the river's alone
  sheet: 1536,
  parts: PARTS,
  next: nextPart,
  open: (s, side) => !(side < 0 && s > X.n - 64 && s < X.n - 1),
  lamps: [],
  *first(ctx) {
    far = [];
    gleams = [];
    festive = lanternNight(time.now());
    A = yield* paint(ctx.atlas);
    const list = [];
    yield* landmarks(ctx, list);
    for (const o of list) {
      ctx.group.add(o);
      yield;
    }
  },
  *part(ctx, a, b) {
    const has = s => s >= a && s < b,
      river = riverLamp(ctx);
    ctx.fine = new Yard(110);
    yield* pavement(ctx, a, b);
    yield* rows(ctx, a, b);
    yield* behind(ctx, a, b);
    yield* kerbs(ctx, a, b);
    yield* lanes(ctx, a, b);
    yield* trees(ctx, a, b);
    if (has(PLACE.bath)) {
      const f = stand(PLACE.bath, 1, 16);
      T.bath(kit(ctx, PLACE.bath, f));
      lampAt(ctx, PLACE.bath, f, 0, 3.4, 4, { color: '#ffc080', reach: 20, power: 2 });
    }
    if (has(SHRINE)) {
      const f = stand(SHRINE, -1, 9);
      T.shrine(kit(ctx, SHRINE, f));
      lampAt(ctx, SHRINE, f, 0, 3, 1.4, { color: '#ffb070', reach: 16, power: 1.5 });
    }
    yield;
    if (has(PLACE.gate)) yield* gateway(ctx);
    yield* shops(ctx, a, b);
    if (has(PLACE.temple + 20)) yield* temple(ctx);
    for (const id of ['red', 'blue', 'yellow']) if (has(PLACE[id])) yield* R.bridge(ctx, A, id, river);
    for (const [s, u0, u1] of BANKS)
      if (has(s)) {
        yield* R.banks(ctx, A, u0, u1, river);
        yield* R.skyline(ctx, u0, u1, river);
        if (festive) {
          const o = R.lanterns(max(u0, -260), min(u1, 1700), ctx.rand).mesh(ctx.mat);
          o.userData = { near: 700 };
          ctx.group.add(o);
        }
        yield;
      }
    if (has(PLACE.tower + 34)) yield* foot(ctx);
    if (festive)
      // on that night lanterns hang over the wide streets as well
      for (let s = ceil(a / 22) * 22; s < b; s += 22) {
        if (['lanes', 'shops'].includes(zoneAt(s)[2]) || HOLD.some(h => !h[2] && s > h[0] && s < h[1]) || s < 706 || s > L - TUN - 40)
          continue;
        if (shore(s, -1, 9) < 0.15 || shore(s, 1, 9) < 0.15) continue;
        lines(ctx, s, 6.1, ['#ff6a38', '#ffd890', '#ff9ab0', '#fff0d0'], 0.7, true);
        yield;
      }
    for (const [s, dir, k] of [
      [TUN + 70, 1, 'in'],
      [760, 1, 'in'],
      [PLACE.red - 170, 1, 'mid'],
      [PLACE.blue - 110, -1, 'west'],
      [PLACE.tower + 190, 1, 'out'],
      [L - TUN - 60, 1, 'out'],
      [L - TUN - 130, -1, 'west'],
      [TUN + 200, -1, 'back'],
      [720, -1, 'back'],
    ])
      if (has(s)) overhead(ctx, s, dir, A.way[k]);
    for (const [s, side, k] of [
      [690, 1, 'start'],
      [PLACE.lanes[0] + 30, -1, 'lanes'],
      [PLACE.avenue + 30, -1, 'avenue'],
      [PLACE.south + 40, 1, 'temple'],
      [PLACE.east[0] + 40, 1, 'river'],
      [PLACE.west[0] + 40, 1, 'river'],
      [PLACE.tower + 130, 1, 'tower'],
    ])
      if (has(s)) named(ctx, s, side, A.street[k]);
    yield;
    for (const o of ctx.fine.meshes(ctx.mat, 0, 210)) {
      ctx.group.add(o);
      yield;
    }
  },
  *done(w, ctx) {
    // the slip road's last stretch: its walls, lamps, covered bend and boards, as at the other end downtown
    const e = buildEnd(X, 'h', path, onRoad, (rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } }))),
      shut = new THREE.Group(),
      last = new THREE.Group(),
      m = new Mason();
    for (let i = 0; i < 4; i++) {
      m.at(path.frame(X.n + 1.6, -9.3 - i * 2.15, 0));
      m.set(i % 2 ? '#e8e4dc' : '#e0562c', 0.25).box(0, 0, 0, 1.9, 0.85, 0.6, '');
      m.set('#ffb030', 4).cyl(0, 0.85, 0, 0.09, 0.09, 0.16, 6);
    }
    shut.add(m.mesh(ctx.mat));
    shut.visible = false;
    const blocks = gates(ctx.mat),
      boats = R.fleet(A, ctx.mat);
    last.add(blocks, ...boats);
    yield;
    const core = yield* hollowing(w.group, X, X.rh, w.rms);
    w.group.add(e.group, shut, last);
    w.owns.push(core, e.atlas.tex);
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
    w.rms.push(e.rm, R.water());
    w.ends = [{ X, R: X.rh, group: e.group, deep: e.deep, rm: e.rm, lights: under, core, gap: { on: v => (shut.visible = !v) } }];
    const last_ = new THREE.Vector3(1e9, 0, 0),
      take = list => {
        for (const o of list) if (o.isMesh) far.push(o);
        last_.x = 1e9;
      };
    take(w.group.children);
    w.added = take;
    w.festive = festive;
    w.gone = () => {
      far = [];
      gleams = [];
    };
    w.live.update = (dt, t, info) => {
      blocks.visible = !road.open();
      R.sail(boats, t);
      const c = info.cam.position;
      if (c.distanceToSquared(last_) < 100) return;
      last_.copy(c);
      for (const o of far) {
        const g = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere);
        o.visible = g.center.distanceTo(c) - g.radius < (o.userData.near || 560);
      }
      // which lamps lie on the water
      const best = gleams.map(q => [(hypot(q[0] - c.x, q[2] - c.z) + 6) / q[3], q]).sort((p, q) => p[0] - q[0]);
      for (let i = 0; i < 10; i++) {
        const q = best[i]?.[1],
          v = R.GLEAM.uGleam.value[i];
        q ? v.set(q[0], q[1], q[2], q[3]) : v.set(0, -999, 0, 0);
        if (q) R.GLEAM.uGleamCol.value[i].set(...q[4]).multiplyScalar(1.7);
      }
    };
  },
};
/** For tests and stills: lanterns on (true), off (false) or by the calendar (null), from the next time it is built */
export const festival = force;
/** The steps that build it: js/worlds.js takes one a frame */
export const asakusaSteps = () => {
  begin();
  return farSteps(PLACES[ASAKUSA], DRESS);
};
/** Its shaders on small pieces, for the start of the campaign */
export function asakusaSample() {
  const g = sample(PLACES[ASAKUSA], DRESS),
    o = g.children[0].clone();
  o.material = rm ||= Object.assign(surfaceOf(X), { userData: { kept: true } });
  const v = new THREE.Mesh(g.children[0].geometry, R.water());
  v.frustumCulled = false;
  g.add(o, v);
  return g;
}
