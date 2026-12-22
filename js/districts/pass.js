// The mountain pass (di 4): road, rails and reflectors, joined to the land and the places beside it. Its line and width come from
// js/passroad.js, the cars on it from js/passdrive.js.
import { THREE, GLSL, Atlas, Chunks, nightMaterial, glowMaterial, lin, rng } from '../kit.js';
import { TUN, buildRoad, buildTunnels, roadMaterial } from '../road.js';
import { path, half, walled, ground, HAIRPINS, PLACE } from '../passroad.js';

const DEF = {
  id: 'pass',
  name: 'Tsukimi Pass',
  jp: '月見峠',
  road: 'Tsukimi Pass',
  kind: 'express',
  sky: ['#8a4a58', '#4a2f5c', '#232452', '#0f1236', '#060820'],
  amb: ['#4a5688', '#3a2f44'],
  fog: [0.0016, 1.3, 0.75],
  moon: [-0.35, 0.5, 0.79],
};
const { park, narrow } = PLACE;
// Old asphalt with leaves along its edges, an orange centre line nobody may cross, red grip paving in the hairpins, bays at the top
const g = x => x.toFixed(1);
const SURFACE = `float w=lat<0.?vW.x:vW.y, walk=smoothstep(w+.02,w+.06,al), paint=0.; vec3 pc=vec3(.62,.6,.56); float parked=smoothstep(${g(park[0] + 26)},${g(park[0] + 34)},s);
      float hair=0.,slow=0.; ${HAIRPINS.map(([, , a, b]) => `hair=max(hair,smoothstep(${g(a - 8)},${g(a - 4)},s)*(1.-smoothstep(${g(b + 4)},${g(b + 8)},s))); slow=max(slow,step(${g(a - 34)},s)*step(s,${g(a - 12)})+step(${g(b + 12)},s)*step(s,${g(b + 34)}));`).join(' ')}
      float wear=band(al,1.45,.3)+band(al,3.1,.3); alb*=1.05-.2*min(wear,1.)*(1.-parked); float patch_=step(.8,h21(vec2(floor(s/9.),floor(lat/2.4)+3.)))*(1.-parked); alb*=1.-.28*patch_;
      float crack=1.-smoothstep(.0,.035,abs(vnoise(vP.xz*.9+vnoise(vP.xz*3.)*.6)-.5)); alb*=1.-.45*crack*smoothstep(.35,.6,n1);
      alb=mix(alb,vec3(.17,.058,.04)*(.7+.6*n2),hair*(1.-parked)*step(fract(s/1.2),.72)*step(al,w-.62)*.8);
      paint=band(al,w-.5,.07)*(1.-parked); float tun=1.-smoothstep(${g(narrow[0])},${g(narrow[0] + 30)},s);
      float mid=band(al,mix(.1,.16,tun),.05)*(1.-parked); if(mid>.4) pc=vec3(.78,.4,.05); paint=max(paint,mid);
      paint=max(paint,slow*step(fract(s/2.2),.16)*step(.5,al)*step(al,w-.7)*.9);
      float bay=max(band(mod(s,2.8),.12,.05)*step(w-5.4,al)*step(al,w-.4),band(al,w-5.4,.05))*parked*step(s,${g(park[1] - 6)}); paint=max(paint,bay);
      paint*=.35+.65*smoothstep(.2,.6,n2+.3*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.8);
      float litter=smoothstep(w-1.3-n1*1.1,w+.1,al)*step(.52,h21(floor(vP.xz*5.)))*(1.-tun); alb=mix(alb,mix(vec3(.11,.05,.018),vec3(.05,.065,.02),h21(floor(vP.xz*5.)+9.)),litter*.75);
      alb=mix(alb,vec3(.12,.12,.125)*(.6+.6*n2),walk);`;

/** Which way the road's surface faces at s */
function normal(s) {
  const k = path.slope(s),
    { a } = path.at(s);
  return new THREE.Vector3(-Math.sin(a) * k, 1, Math.cos(a) * k).normalize();
}
/** A strip of surface along the road. cols(s) gives its cross-section as [lat, y] from left to right, always the same number of them. */
export function ribbon(from, to, every, cols, mat, piece = 120) {
  const group = new THREE.Group(),
    w = new THREE.Vector3();
  for (let s0 = from; s0 < to; s0 += piece) {
    const P = [],
      T = [],
      N = [],
      W = [],
      I = [],
      s1 = Math.min(to, s0 + piece),
      st = Math.ceil((s1 - s0) / every);
    let n = 0;
    for (let i = 0; i <= st; i++) {
      const s = s0 + ((s1 - s0) * i) / st,
        row = cols(s),
        up = normal(s);
      n = row.length;
      for (const [x, y] of row) {
        path.pos(s, x, y, w);
        P.push(w.x, w.y, w.z);
        T.push(x, s);
        N.push(up.x, up.y, up.z);
        W.push(half(s, -1), half(s, 1));
      }
      if (i)
        for (let k = 0; k + 1 < n; k++) {
          const a = (i - 1) * n + k,
            c = a + n;
          I.push(a, a + 1, c, a + 1, c + 1, c);
        }
    }
    const G = new THREE.BufferGeometry(),
      F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    G.setAttribute('position', F(P, 3));
    G.setAttribute('uv', F(T, 2));
    G.setAttribute('normal', F(N, 3));
    G.setAttribute('wide', F(W, 2));
    G.setIndex(I);
    group.add(new THREE.Mesh(G, mat));
  }
  return group;
}

/** Reflectors: dark until the headlamps find them, then as bright as a lamp */
function reflectorMaterial() {
  const m = nightMaterial();
  m.fragmentShader = `precision highp float; varying vec3 vP,vN,vC,vO; varying vec2 vUv; varying vec4 vF; ${GLSL}
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 v=vP-uHead; float a=length(v),c=dot(v/max(a,.01),uHeadDir); float on=smoothstep(.72,.97,c)*exp(-a/95.)*min(1.,a*.2)*step(.01,uHeadCol.r); float d=distance(vP,cameraPosition);
    gl_FragColor=vec4(vC*(.02+on*vF.x)*(1.-fogAmt(d,vP.y)*.6),1.); }`;
  return m;
}

/** Rails with posts and reflectors along every edge that has no wall */
function rails(ctx, shine) {
  const steel = '#8f97a6';
  for (const side of [-1, 1]) {
    let was = false;
    const top = side > 0 ? park[1] : park[1];
    for (let s = TUN + 4; s < top; s += 2) {
      const on = walled(s, side) < 0.5;
      if (on && was) {
        const m = ctx.chunks.at(s).at(new THREE.Matrix4()),
          p = (q, x, y) => {
            const v = path.pos(q, side * (half(q, side) + x), y);
            return [v.x, v.y, v.z];
          },
          a = s - 2;
        m.set(steel, 0.02, 0.35);
        // a folded beam: two ridges and a groove, seen from the road
        for (const [x0, y0, x1, y1] of [
          [0.16, 0.4, 0.09, 0.46],
          [0.09, 0.46, 0.15, 0.56],
          [0.15, 0.56, 0.09, 0.66],
          [0.09, 0.66, 0.16, 0.72],
        ]) {
          const q = [p(a, x0, y0), p(s, x0, y0), p(s, x1, y1), p(a, x1, y1)];
          side > 0 ? m.quad(q[1], q[0], q[3], q[2]) : m.quad(...q);
        }
        const back = [p(a, 0.17, 0.4), p(s, 0.17, 0.4), p(s, 0.17, 0.72), p(a, 0.17, 0.72)];
        m.set('#565c6c', 0, 0.1);
        side > 0 ? m.quad(...back) : m.quad(back[1], back[0], back[3], back[2]);
      }
      if (on && s % 4 === 0) {
        ctx.chunks
          .at(s)
          .at(path.frame(s, side * (half(s, side) + 0.25), 0))
          .set('#6e7482', 0, 0.2)
          .box(0, -0.6, 0, 0.12, 1.36, 0.12);
        const tight = Math.abs(path.curve(s)) > 1 / 60;
        if (s % (tight ? 4 : 12) === 0) {
          const m = shine.at(s).at(path.frame(s, side * (half(s, side) + 0.14), 0));
          // white on the near side of the road, orange across it, whichever way you come
          for (const way of [-1, 1]) {
            m.set(way * side < 0 ? '#ffe9c8' : '#ff9a30', 5);
            const z = way * -0.07;
            m.quad(
              ...(way > 0
                ? [
                    [-0.06, 0.78, -z],
                    [0.06, 0.78, -z],
                    [0.06, 0.93, -z],
                    [-0.06, 0.93, -z],
                  ]
                : [
                    [0.06, 0.78, -z],
                    [-0.06, 0.78, -z],
                    [-0.06, 0.93, -z],
                    [0.06, 0.93, -z],
                  ]),
            );
          }
          ctx.chunks
            .at(s)
            .at(path.frame(s, side * (half(s, side) + 0.14), 0))
            .set('#c9ccd4', 0, 0.2)
            .box(0, 0.7, 0, 0.16, 0.26, 0.1);
        }
      }
      was = on;
    }
  }
}

export default function buildPass() {
  const group = new THREE.Group(),
    mid = new THREE.Group(),
    atlas = new Atlas(1024),
    mat = nightMaterial({ map: atlas.tex }),
    glow = glowMaterial(),
    lights = [],
    shine = new Chunks(180),
    ctx = { path, group, atlas, mat, glow, lights, median: new Chunks(90), chunks: new Chunks(120), glows: new Chunks(180), rand: rng(71) };
  const inside = roadMaterial(DEF, path, []),
    open = roadMaterial({ ...DEF, surface: SURFACE }, path, []);
  open.uniforms.uEnds.value.y = 1e6;
  group.add(buildRoad(DEF, path, inside, [[0, TUN]]));
  group.add(
    ribbon(
      TUN,
      path.len + 6,
      2.5,
      s => [
        [-half(s, -1) - 9, -5],
        [-half(s, -1) - 0.7, 0],
        [-half(s, -1), 0],
        [-2, 0],
        [0, 0],
        [2, 0],
        [half(s, 1), 0],
        [half(s, 1) + 0.7, 0],
        [half(s, 1) + 9, -5],
      ],
      open,
    ),
  );
  buildTunnels(ctx);
  rails(ctx, shine);
  const land = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), mat);
  land.position.y = -0.4;
  const n = land.geometry.attributes.position.count;
  land.geometry.setAttribute('tint', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(0.05), 3));
  land.geometry.setAttribute('fx', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4));
  group.add(land);
  ctx.chunks.addTo(group, mat);
  ctx.glows.addTo(group, glow, 10);
  shine.addTo(group, reflectorMaterial());
  group.add(mid);
  lights.sort((a, b) => a.s - b.s);
  return {
    mid,
    def: DEF,
    path,
    group,
    rm: open,
    rms: [inside, open],
    lights,
    live: {},
    ground,
    sky: DEF.sky.map(lin),
    amb: DEF.amb.map(lin),
    mat,
  };
}
