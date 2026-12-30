// The Sumida at night: its water, the quays with the terrace just over it, the three bridges, the boats and, one night a week, the paper
// lanterns that drift on it. The river's own frame (js/asakusa.js `onRiver`): u metres up it, v across, 0 at the red bridge.
import { THREE, U, GLSL } from '../kit.js';
import { Mason } from '../mason.js';
import { FLOW, WATER, RIVER, PLACE, path, half, onRiver } from '../asakusa.js';
import * as T from './asakusa-town.js';

const { PI, sin, abs, min, round, atan2 } = Math,
  M4 = () => new THREE.Matrix4();
export const EDGE = 41.5; // where the street's level begins: before it lies the terrace, 0.9 m lower

// ---------------------------------------------------------------- the water
/** The ten lamps that lie longest on the water: place and strength, colour */
export const GLEAM = {
  uGleam: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -999, 0, 0)) },
  uGleamCol: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) },
};
let mat = null;
/** It shows what the mirror in the road shows. That mirror lies at the street's height, the water a little over a metre lower: so the
 *  picture is asked not for the place on the water but for where the light comes from, some way along the reflected ray */
export function water() {
  return (mat ||= Object.assign(
    new THREE.ShaderMaterial({
      uniforms: { ...U, ...GLEAM, uRefl: { value: null }, uRefOn: { value: 0 }, uReflMat: { value: new THREE.Matrix4() } },
      vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vP; uniform vec4 uGleam[10]; uniform vec3 uGleamCol[10]; uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat; ${GLSL}
    void main(){ if(uMirror>.5) discard; vec3 I=vP-cameraPosition; float d=length(I),t=uTime; vec3 R0=I/d; vec2 q=vP.xz;
      float far=1./(1.+d*.012), g=.5+.8*smoothstep(.25,.75,vnoise(q*.03+t*.03)); float n1=vnoise(q*vec2(.55,.8)+t*vec2(.3,.5))+vnoise(q*2.1-t*.6)*.55-.78, n2=vnoise(q.yx*.7+4.-t*.35)+vnoise(q.yx*2.3+t*.5)*.55-.78; vec3 N=normalize(vec3(n1*.05*g*(.35+far),1.,n2*.05*g*(.35+far)));
      vec3 V=-R0,R=reflect(R0,N); R.y=max(abs(R.y),.004); float c=clamp(dot(V,N),0.,1.),fr=.07+.93*pow(1.-c,3.6); vec3 sk=skyCol(R); float md=max(dot(R,uMoon),0.); sk+=vec3(.5,.45,.55)*(pow(md,300.)*.6+pow(md,30.)*.08)*(1.-uMist);
      if(uRefOn>.01){ vec3 rc=vec3(0.); float w=0.; float dn=h21(gl_FragCoord.xy+fract(t)*13.); for(int i=0;i<5;i++){ float k=(float(i)+dn)/5.*2.-1.; vec3 r=normalize(R+vec3(0.,k*.045*(.4+R.y*3.),0.)); r.y=max(r.y,.002); float go=min(55.,16./r.y); vec4 p=uReflMat*vec4(vP+r*go,1.); vec2 u=p.xy/p.w; float a=1.-abs(k)*.6; rc+=min(texture2D(uRefl,clamp(u,.002,.998)).rgb,vec3(7.))*a; w+=a; } sk=mix(sk,rc/w,uRefOn*smoothstep(520.,320.,d)); }
      vec3 spec,l=lampLight(vP,N,V,.9,spec); vec3 lit=l+mix(uAmb[1],uAmb[0],.9); vec3 col=vec3(.006,.012,.02)*(1.+3.*lit)+sk*fr*1.06+spec*.16;
      for(int i=0;i<10;i++){ vec3 D=uGleam[i].xyz-vP; float dl=length(D); D/=dl; if(dot(R.xz,D.xz)<=0.) continue; float across=dot(R,normalize(vec3(D.z,0.,-D.x))),along=R.y-D.y; float s=exp(-across*across*5200.-along*along*60.); col+=uGleamCol[i]*s*uGleam[i].w*(.45+.75*vnoise(vec2(q.x*1.1+q.y*1.3,t*1.5))); }
      col+=vec3(.05,.055,.08)*lit*smoothstep(.72,.95,vnoise(q*vec2(.9,1.7)+t*.4)*g)*far; gl_FragColor=vec4(mix(col,fogCol(R0),fogAmt(d,vP.y)),1.); }`,
    }),
    { userData: { kept: true } },
  ));
}
/** One sheet from far below the red bridge to far above the yellow one */
export function sheet() {
  const g = new THREE.BufferGeometry(),
    P = [],
    I = [],
    n = 12;
  for (let i = 0; i <= n; i++)
    for (const v of [-RIVER - 0.3, RIVER + 0.3]) {
      const p = onRiver(-1100 + (3400 * i) / n, v);
      P.push(p.x, WATER, p.z);
    }
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  // (seen from above, whichever way the river runs)
  const a = new THREE.Vector3(P[3] - P[0], 0, P[5] - P[2]),
    b = new THREE.Vector3(P[6] - P[0], 0, P[8] - P[2]);
  if (a.cross(b).y < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  g.setIndex(I);
  return Object.assign(new THREE.Mesh(g, water()), { userData: { near: 1e9 } });
}
/** A frame on the river: at (u, v), its +x pointing up the river, or with `turn` */
export function afloat(u, v, turn = 0, y = WATER) {
  const p = onRiver(u, v);
  return M4()
    .makeRotationY(atan2(-FLOW.uz, FLOW.ux) + turn)
    .setPosition(p.x, y, p.z);
}

// ---------------------------------------------------------------- the banks
/** Quay, terrace, the wall up to the street, the railing, lamps on the terrace, trees, moored boats. gap(u, v): a bridge is here */
export function* banks(ctx, A, a, b, { lamp, key }) {
  const I = M4(),
    r = ctx.rand;
  for (let u = a; u < b; u += 8) {
    const s = key(u),
      m = ctx.chunks.at(s),
      d = ctx.fine.at(s),
      e = min(b, u + 8);
    for (const side of [-1, 1]) {
      const p = (q, v, y) => {
        const o = onRiver(q, side * v);
        return [o.x, y, o.z];
      };
      // one winding for each bank: the faces look at the water and up
      const Qd = (g, u0, v0, y0, u1, v1, y1, uv) => (side > 0 ? g.quad(p(u1, v0, y0), p(u0, v0, y0), p(u0, v1, y1), p(u1, v1, y1), uv) : g.quad(p(u0, v0, y0), p(u1, v0, y0), p(u1, v1, y1), p(u0, v1, y1), uv)); // prettier-ignore
      m.at(I).set('#ffffff', 0.02, 0.2, 8);
      Qd(m, u, RIVER, -2.2, e, RIVER, -0.74, A.stone.uv);
      Qd(m, u, RIVER, -0.74, e, EDGE - 0.1, -0.74, A.pave.uv);
      Qd(m, u, EDGE - 0.1, -0.74, e, EDGE, 0.2, A.stone.uv);
      m.set('#c0bcc8', 0.04, 0.3);
      Qd(m, u, EDGE, 0.2, e, EDGE + 0.45, 0.2);
      m.set('#ffcf90', 1.7);
      Qd(m, u + 0.4, EDGE - 0.03, 0.02, e - 0.4, EDGE - 0.02, 0.1); // a line of light along the foot of the railing
      d.at(I).set('#ffffff', 0.05, 0.2, 8);
      d.quad(p(u, RIVER + 0.25, -0.74), p(e, RIVER + 0.25, -0.74), p(e, RIVER + 0.25, 0.32), p(u, RIVER + 0.25, 0.32), A.rail.uv);
      d.quad(p(e, RIVER + 0.25, -0.74), p(u, RIVER + 0.25, -0.74), p(u, RIVER + 0.25, 0.32), p(e, RIVER + 0.25, 0.32), A.rail.uv);
      d.quad(p(u, EDGE + 0.2, 0.2), p(e, EDGE + 0.2, 0.2), p(e, EDGE + 0.2, 1.2), p(u, EDGE + 0.2, 1.2), A.rail.uv);
      d.quad(p(e, EDGE + 0.2, 0.2), p(u, EDGE + 0.2, 0.2), p(u, EDGE + 0.2, 1.2), p(e, EDGE + 0.2, 1.2), A.rail.uv);
      const k = round(u / 8),
        bridge = [0, FLOW.blue, FLOW.long].some(q => abs(u + 4 - q) < 24);
      if (bridge) continue;
      if (k % 3 === 0) {
        const f = afloat(u + 4, side * (EDGE - 0.75), 0, -0.74);
        m.at(f).set('#3c4048', 0.03, 0.3).cyl(0, 0, 0, 0.09, 0.06, 2.5, 7, false);
        m.set('#ffe2b0', 4.2).cyl(0, 2.5, 0, 0.17, 0.17, 0.42, 8);
        ctx.glows.at(s).at(f).set('#ffc880', 0.14, 1).cyl(0, 0.05, 0, 1.7, 0.2, 2.5, 10, false);
        lamp(s, f, [0, 2.6, 0], '#ffc074');
      }
      if (k % 4 === (side > 0 ? 1 : 3)) {
        const f = afloat(u + 4, side * (EDGE - 1.6), 0, -0.74),
          c = { A, m: m.at(f), d: d.at(f), g: ctx.glows.at(s).at(f), r };
        T.tree(c, 0, 0, side > 0 ? 6.6 + r() : 5.6 + r(), side > 0 ? 'round' : 'willow', 1.4);
      }
      if (k % 9 === 4 && r() < 0.75) T.boat(m.at(afloat(u + 4, side * (RIVER - 2.8), r() < 0.5 ? 0 : PI)), A, round(r()));
    }
    if (round((u - a) / 8) % 5 === 4) yield;
  }
}
/** The other side of the water: what stands on both banks where no road runs */
export function* skyline(ctx, a, b, { free, key }) {
  const r = ctx.rand;
  for (const side of [-1, 1])
    for (let u = a, n = 0; u < b; n++) {
      const w = 9 + r() * 9,
        d = 9 + r() * 6;
      for (const [v, k] of [
        [EDGE + 5 + d / 2, 1],
        [EDGE + 34 + r() * 26, 1.7],
        [EDGE + 90 + r() * 90, 2.4],
      ]) {
        const o = onRiver(u + w / 2, side * v);
        if (k > 1 && r() < 0.35) continue;
        if (!free(o.x, o.z, Math.hypot(w, d) / 2 - (k > 1 ? 0 : 3))) continue;
        const H = (7 + r() * r() * 15) * k,
          m = ctx.chunks.at(key(u)).at(afloat(u + w / 2, side * v, side > 0 ? PI : 0, 0));
        m.building(0, -1, 0, w - 0.6, H + 1, d, { wall: ['#5c5470', '#6a5c64', '#4a5068', '#7a6c68', '#54485c'][(r() * 5) | 0], style: [0, 1, 4, 4, 3][(r() * 5) | 0], seed: r(), bright: 1.15, cw: 2.8, fh: 3.1 }); // prettier-ignore
        if (k === 1) {
          // a tea house on the water's edge: a row of lanterns under its lowest floor
          if (r() < 0.4)
            for (let x = -w / 2 + 0.8; x < w / 2; x += 1.1) m.set(['#ff5a30', '#ffc070'][(x * 7) & 1 ? 0 : 1], 2).cyl(x, 2.7, d / 2 + 0.5, 0.2, 0.2, 0.55, 6); // prettier-ignore
          else m.set('#ffd8a0', 1.4).box(0, 0.6, d / 2 + 0.03, w - 2, 1.9, 0.05, 'fd');
        } else if (H > 24) for (const x of [-1, 1]) m.set('#ff4038', 3).box((x * w) / 2.4, H + 0.5, 0, 0.4, 0.4, 0.4); // steady
      }
      u += w;
      if (n % 5 === 4) yield;
    }
}

// ---------------------------------------------------------------- the bridges
const PAINT = {
  red: { main: '#d42c1c', dark: '#8a1c14', lamp: '#ffb070', line: '#ff5a38' },
  blue: { main: '#2868c0', dark: '#184078', lamp: '#d0e8ff', line: '#58b0ff' },
  yellow: { main: '#e0a428', dark: '#8a6414', lamp: '#ffe2a0', line: '#ffd050' },
};
/** A bridge: a steel deck on three arches with a line of light along each, stone piers with lamps, its railing; the blue one hangs in the
 *  middle from a great arch over the street, the yellow one stands between four pylons */
export function* bridge(ctx, A, id, { lamp }) {
  const c = PLACE[id],
    P = PAINT[id],
    f = path.frame(c, 0, 0),
    m = ctx.chunks.at(c),
    d = ctx.fine.at(c),
    I = M4(),
    W = half(c, 1) + 3, // the outer edge
    y0 = path.y(c),
    drop = z => path.y(c - z) - y0; // the deck's height here against the middle
  const at = (z, x, y) => {
    const v = path.pos(c - z, x, y);
    return [v.x, v.y, v.z];
  };
  for (const side of [-1, 1]) {
    // fascia and railing, three metres at a time
    for (let z = -66; z < 66; z += 3) {
      const face = (g, x, a, b, uv) => (side > 0 ? g.quad(at(z + 3, side * x, a), at(z, side * x, a), at(z, side * x, b), at(z + 3, side * x, b), uv) : g.quad(at(z, side * x, a), at(z + 3, side * x, a), at(z + 3, side * x, b), at(z, side * x, b), uv)); // prettier-ignore
      if (abs(z + 1.5) < EDGE) {
        m.at(I).set(P.main, 0.2, 0.3);
        face(m, W, -0.95, 0.24);
        m.set(P.line, 2.3);
        face(m, W + 0.02, -0.16, -0.04);
        m.set('#30242c', 0.03).quad(at(z, -W, -0.9), at(z, W, -0.9), at(z + 3, W, -0.9), at(z + 3, -W, -0.9));
      }
      const p = q => path.frame(c - z - q, side * (W - 0.18), 0.17);
      m.at(p(0)).set(P.main, 0.26, 0.3).box(0, 0, 0, 0.22, 1.22, 0.22, 'd');
      m.set(id === 'red' ? '#f0c050' : P.lamp, 0.8, 0.4).cyl(0, 1.22, 0, 0.13, 0.02, 0.16, 6);
      m.at(I).set(P.main, 0.26, 0.3).bar(at(z, side * (W - 0.18), 1.22), at(z + 3, side * (W - 0.18), 1.22), 0.13).bar(at(z, side * (W - 0.18), 0.4), at(z + 3, side * (W - 0.18), 0.4), 0.08); // prettier-ignore
      for (let q = 0.3; q < 3; q += 0.3)
        d.at(I)
          .set(P.main, 0.2)
          .bar(at(z + q, side * (W - 0.18), 0.4), at(z + q, side * (W - 0.18), 1.2), 0.045);
    }
    yield;
    // three arches under it, posts between arch and deck, a lit line along the lowest chord
    m.at(f);
    for (const mid of [-25.4, 0, 25.4]) {
      const R = 11.7,
        rib = t => [side * (W - 0.5), -1.35 + drop(mid + t * R) * 0.7 - (y0 - 1.35 - 0.35) * t * t * 0.9, mid + t * R];
      for (let i = -5; i < 5; i++) {
        m.set(P.main, 0.3, 0.3).bar(rib(i / 5), rib((i + 1) / 5), 0.6);
        const [x, y, z] = rib(i / 5);
        m.set(P.line, 2.6).bar(
          [x + side * 0.34, y - 0.24, z],
          [rib((i + 1) / 5)[0] + side * 0.34, rib((i + 1) / 5)[1] - 0.24, rib((i + 1) / 5)[2]],
          0.09,
        );
        if (abs(i) > 1) m.set(P.dark, 0.16).bar([x, y, z], [x, -0.9 + drop(z), z], 0.22);
      }
    }
  }
  yield;
  // piers of stone, pointed towards the stream
  m.at(f);
  for (const z of [-12.7, 12.7]) {
    m.set('#9a929c', 0.05, 0.15).box(0, -y0 - 2.4, z, 2 * W + 0.4, y0 + 1.5, 2.6, 'd');
    for (const s of [-1, 1]) {
      m.cyl(s * (W + 0.2), -y0 - 2.4, z, 1.3, 1.3, y0 + 1.5, 10);
      m.set('#c4bcc4', 0.06, 0.2).cyl(s * (W + 0.2), -0.9, z, 1.5, 1.5, 0.35, 10);
      m.set(P.lamp, 3.4).cyl(s * (W + 0.75), -2.2, z, 0.28, 0.28, 0.6, 8);
      lamp(c, f, [s * (W + 1), -1.6, z], P.lamp, 0.8);
      m.set('#9a929c', 0.05, 0.15);
    }
  }
  // lamps on the deck
  for (const z of [-52, -25.4, 0, 25.4, 52])
    for (const s of [-1, 1]) {
      if (id === 'blue' && abs(z) < 30) continue;
      const g = path.frame(c - z, s * (half(c - z, s) + 0.55), 0.17),
        H = 5.2;
      m.at(g)
        .set(P.dark, 0.14, 0.3)
        .cyl(0, 0, 0, 0.24, 0.16, 0.9, 8)
        .cyl(0, 0.9, 0, 0.09, 0.07, H - 0.9, 8, false);
      if (id === 'red') {
        m.set('#1c1820').box(0, H + 0.95, 0, 0.66, 0.14, 0.66, '');
        m.set('#ffb468', 3)
          .cyl(0, H + 0.02, 0, 0.26, 0.36, 0.46, 8, false)
          .cyl(0, H + 0.48, 0, 0.36, 0.26, 0.46, 8, false);
      } else {
        for (const x of [-0.55, 0.55]) m.set(P.dark, 0.14).bar([0, H - 0.4, 0], [0, H, x], 0.08).set(P.lamp, 4).cyl(0, H, x, 0.12, 0.27, 0.24, 9, false).cyl(0, H + 0.24, x, 0.27, 0.1, 0.24, 9); // prettier-ignore
      }
      ctx.glows.at(c).at(g).set(P.lamp, 0.13, 1).cyl(0, 0.05, 0, 3.2, 0.2, H, 12, false);
      lamp(c, g, [0, H + 0.4, -s * 0.4], P.lamp, 1.25, true);
    }
  yield;
  m.at(f);
  d.at(f);
  if (id === 'blue') {
    // the great arch: a box of steel on either side, hangers, braces high over the street
    const N = 14,
      p = (t, s) => [s * (half(c, s) + 0.95), 13.4 * (1 - t * t) - 0.2, t * 33],
      wide = t => 1.25 - 0.5 * (1 - t * t);
    for (const s of [-1, 1])
      for (let i = 0; i < N; i++) {
        const t = -1 + (2 * i) / N,
          e = -1 + (2 * (i + 1)) / N;
        m.set(P.main, 0.3, 0.35).bar(p(t, s), p(e, s), wide(t));
        const a = p(t, s),
          b = p(e, s);
        for (const o of [-1, 1]) m.set(P.line, 2.8).bar([a[0] + o * (wide(t) / 2 + 0.03), a[1] + 0.3, a[2]], [b[0] + o * (wide(t) / 2 + 0.03), b[1] + 0.3, b[2]], 0.08); // prettier-ignore
        if (i) m.set('#6c98d8', 0.24).bar([a[0], drop(a[2]), a[2]], a, 0.16);
        for (let k = 0; k < 2; k++) d.set('#d0e8ff', 3).box(a[0] - s * wide(t) * 0.5, a[1] - 0.5, a[2] + k * 2.3, 0.12, 0.12, 0.12, ''); // prettier-ignore
      }
    for (let i = 4; i <= N - 4; i++) {
      const t = -1 + (2 * i) / N,
        a = p(t, -1),
        b = p(t, 1);
      m.set(P.main, 0.24, 0.3).bar(a, b, 0.5);
      if (i < N - 4)
        m.set('#3c78c8', 0.2)
          .bar(a, p(t + 2 / N, 1), 0.2)
          .bar(b, p(t + 2 / N, -1), 0.2);
      if (i % 2 === 0) {
        m.set('#e4f0ff', 4).box(0, a[1] - 0.5, a[2], 1, 0.12, 0.4, '');
        lamp(c, f, [0, a[1] - 0.8, a[2]], '#cfe4ff', 1.7, true);
      }
    }
  }
  if (id === 'yellow')
    for (const z of [-EDGE - 2, EDGE + 2])
      for (const s of [-1, 1]) {
        const g = path.frame(c - z, s * (W + 0.7), 0);
        m.at(g).set('#d8c8a0', 0.09, 0.2).box(0, -5, 0, 2.6, 12.6, 2.6, 'd').box(0, 7.6, 0, 3, 0.4, 3, '').box(0, 8, 0, 2, 0.8, 2, 'd');
        m.set('#e8b030', 0.4, 0.4).box(0, 5.8, 0, 2.7, 0.24, 2.7, '').box(0, 1.2, 0, 2.7, 0.24, 2.7, '');
        m.set('#ffe6a8', 3.6).cyl(0, 8.8, 0, 0.55, 0.8, 0.7, 10, false).cyl(0, 9.5, 0, 0.8, 0.2, 0.8, 10);
        for (const o of [-1, 1]) m.set('#ffe0a0', 1.5).box(o * 1.32, 2.2, 0, 0.06, 3, 0.5, '').box(0, 2.2, o * 1.32, 0.5, 3, 0.06, ''); // prettier-ignore
        lamp(c, g, [0, 8, 0], '#ffdc98', 1.6, true);
      }
  // its name in bronze at either end, on the left of whoever comes
  for (const w of [-1, 1]) {
    const z = w * (EDGE + 8),
      g = path.frame(c - z, w * (W - 0.3), 0.17, w > 0 ? 0 : PI);
    m.at(g).set('#8a8490', 0.05, 0.2).box(0, 0, 0, 2.9, 1.9, 0.8, 'd');
    m.set('#ffffff', 0.85, 0, 1).sign(A[id], 0, 0.36, 0.42, 2.6);
  }
}

// ---------------------------------------------------------------- what moves, and the night of the lanterns
/** Three boats under way: each a mesh of its own */
export function fleet(A, material) {
  return [0, 1, 0].map((k, i) => {
    const m = new Mason();
    T.boat(m, A, k);
    const o = m.mesh(material);
    o.matrixAutoUpdate = false;
    o.userData = { near: 900, sail: [i * 640 - 200, [-9, 11, -16][i], [1.7, -1.3, 1.1][i]] };
    return o;
  });
}
const SPAN = 2100;
export function sail(boats, t) {
  for (const o of boats) {
    const [u0, v, k] = o.userData.sail,
      u = ((((u0 + k * t + 450) % SPAN) + SPAN) % SPAN) - 450;
    o.matrix.copy(afloat(u, v, k > 0 ? 0 : PI, WATER + 0.05 * sin(t * 0.9 + u0)));
    o.matrixWorldNeedsUpdate = true;
    o.geometry.boundingSphere || o.geometry.computeBoundingSphere();
  }
}
/** Paper lanterns drifting on the river: thickest between the bridges, a square of paper on a small raft. One mesh for a stretch */
export function lanterns(a, b, r) {
  const m = new Mason(),
    cols = ['#ffb860', '#ffc878', '#ff9c50', '#ffe0a8', '#ff8a60'];
  for (let u = a; u < b; u += 1.15) {
    const v = (r() + r() + r() - 1.5) * 24 + 7 * sin(u / 47),
      f = afloat(u + r() * 2, v, r() * 3, WATER);
    m.at(f).set('#3a2820', 0.05).box(0, 0, 0, 0.5, 0.06, 0.5, 'd');
    m.set(cols[(r() * 5) | 0], 2.6).box(0, 0.06, 0, 0.4, 0.5, 0.4, 'd');
  }
  return m;
}
