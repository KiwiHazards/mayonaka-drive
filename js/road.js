// The road itself: wet asphalt with mirrored neon, lane paint, kerbs, tunnels and street lamps.
import { THREE, U, GLSL, GROUND, Mesher, V3, rng, lin } from './kit.js';
import { POOL_GLSL, POOL_WET, POOL_TOP, pooled } from './poolshape.js';
export const HALF = 7.6,
  WALK = 12.2,
  TUN = 300; // carriageway half width, back of the pavement, tunnel length at each end
export const LANES = { ours: [-5.4, -2.1], theirs: [2.1, 5.4] };

// what lies on the asphalt of a city road: worn lanes, paint, zebra crossings, pavement. A road of another width brings its own
// as def.surface, reading its half widths from vW (left, right), the `wide` attribute of its geometry.
const SURFACE = `float wear=band(mod(al-2.1,3.3),.75,.28)+band(mod(al-2.1,3.3),2.55,.28); alb*=1.-.16*min(wear,1.);
      float seam=band(lat+3.1*sin(floor(s/47.)*7.),0.,.03)*step(.5,h11(floor(s/47.))); alb*=1.-.4*seam; float walk=smoothstep(7.57,7.6,al), paint=0.; vec3 pc=vec3(.62,.6,.58);
      if(walk<.5){ float out1=band(al,7.05,.075); float dash= uKind<.5? step(fract(s/10.),.5) : step(fract(s/20.),.4); float lane=band(al,3.75,.07)*dash; paint=max(out1,lane);
        if(uKind<.5&&inTun<.5||uOpen>.5){ float mid=max(band(al,.16,.06),0.); paint=max(paint,mid); if(mid>.4) pc=vec3(.75,.42,.06); } else paint=max(paint,band(al,.72,.07));
        for(int i=0;i<8;i++){ float d=s-uCross[i]; if(abs(d)<9.){ float z=band(d,0.,1.9)*step(fract(al/.95+.25),.5)*step(al,7.2); paint=paint*step(3.2,abs(d))+z; paint=max(paint,band(d,-5.2,.2)*step(lat,-.3)*step(al,7.)); paint=max(paint,band(d,5.2,.2)*step(.3,lat)*step(al,7.)); } }
        paint*=.55+.45*smoothstep(.25,.55,n2+.25*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85); }
      else { vec2 q=vec2(s,al)/.6; vec2 g=abs(fract(q)-.5); float ln=smoothstep(.5-fwidth(q.x)*1.2-.03,.5,max(g.x,g.y))*(1.-smoothstep(.2,.7,fwidth(q.x))); alb=mix(vec3(.15,.13,.14),vec3(.11,.10,.115),h21(floor(q)))*(1.-.45*ln); alb=mix(alb,vec3(.42,.28,.04)*(.7+.3*step(.5,fract(s*3.3))),band(al,8.7,.16)); alb=mix(alb,vec3(.24,.23,.235),1.-smoothstep(7.78,7.82,al)); if(uKind>.5) alb=vec3(.10,.10,.115)*(.8+.4*n2); }`;
/** def: {kind, surface, puddle, bare, level: how much of the mirror to show here, for a road that climbs while what lies beside it goes on mirroring}. cross: crossings, s of each */
/** id: the road's name (js/net.js) where its line is a copy of the one there: its puddles are found by it */
export function roadMaterial(def, path, cross, id = path) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uRefl: { value: null },
      uRefOn: { value: 1 },
      uOpen: U.uOpen,
      uReflMat: { value: new THREE.Matrix4() },
      uKind: { value: { street: 0, express: 1, bridge: 2 }[def.kind] },
      uEnds: { value: new THREE.Vector2(TUN, path.len - TUN) },
      uCross: { value: Array.from({ length: 8 }, (_, i) => cross[i] ?? -999) },
    },
    vertexShader: `${def.surface ? 'attribute vec2 wide;' : 'const vec2 wide=vec2(7.6);'} varying vec2 vW; varying vec3 vP,vN; varying vec2 vU; void main(){ vU=uv; vW=wide; vP=(modelMatrix*vec4(position,1.)).xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vP,vN; varying vec2 vU,vW; uniform sampler2D uRefl; uniform float uRefOn,uOpen; uniform mat4 uReflMat; uniform float uKind,uCross[8]; uniform vec2 uEnds; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
${GROUND}${POOL_GLSL}
    void main(){ if(uMirror>.5) discard; float lat=vU.x,s=vU.y,al=abs(lat); vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist,N=normalize(vN); float inTun=max(1.-smoothstep(uEnds.x-6.,uEnds.x+10.,s),smoothstep(uEnds.y-10.,uEnds.y+6.,s));
      float n1=vnoise(vP.xz*.35),n2=vnoise(vP.xz*2.3),n3=h21(floor(vP.xz*14.)); vec3 alb=vec3(.076,.073,.086)*(.75+.5*n2+.35*(n3-.5)*smoothstep(1.5,9.,dist)); ${def.surface || SURFACE}
      vec3 sg=vec3(0.); float snow=0., slick=0.;
#ifdef SHELTER
      if(season()&&vP.y>SHELTER) sg=seasonGround(alb,snow,slick,lat,s,lat<0.?vW.x:vW.y,walk,${def.bare ? `max(paint,${def.bare})` : 'paint'},uKind<.5?1.:0.,inTun);
#else
      if(season()) sg=seasonGround(alb,snow,slick,lat,s,lat<0.?vW.x:vW.y,walk,${def.bare ? `max(paint,${def.bare})` : 'paint'},uKind<.5?1.:0.,inTun);
#endif
      float pud=smoothstep(.52,.72,n1*.75+n2*.25+uRain*.16+uStorm*.1)*(1.-walk*.6); pud=max(pud,.85*slick); float wet=mix(.62,1.,uRain)*(1.-.72*inTun); wet=mix(wet,1.,max(slick,.7*uSeason.w*(1.-inTun))); vec3 V=-R;${def.puddle || ''}${POOL_WET}
      vec3 rn=vec3((n2-.5)*.05,1.,(vnoise(vP.zx*2.7+9.)-.5)*.05); if(uRain>.05&&inTun<.5&&dist<60.){ for(int k=0;k<2;k++){ vec2 q=vP.xz*(1.5+float(k)*.7)+float(k)*4.7,id=floor(q),f=fract(q)-.5; float t=fract(uTime*1.5+h21(id)),r=length(f+.3*(vec2(h21(id+2.),h21(id+5.))-.5)); float w=sin((r-t*.45)*48.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t)*uRain; rn.xz+=normalize(f+1e-3)*w*.22; } }
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)*(1.-.7*uTun)+uMoonCol*.6*(1.-uTun)+lampLight(vP,N,V,.35,spec)+headLight(vP,N)*1.25; alb*=1.-.35*wet*(1.-snow); if(snow>0.) l/=1.+.55*snow*max(l.r,max(l.g,l.b)); vec3 col=alb*l+sg;
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w; float cosv=clamp(dot(V,N),0.,1.),fr=pow(1.-cosv,3.2); float rough=mix(1.,.16,pud)*(1.-.35*uRain)*(1.-.3*uStorm); vec3 rc=vec3(0.); float tw=0.; float dn=h21(gl_FragCoord.xy+fract(uTime)*17.);
      ru+=vec2(rn.x*.55,rn.z*.8)*rough*min(1.,9./dist+.25); for(int i=0;i<9;i++){ float t=(float(i)+dn)/9.*2.-1.; float w=1.-abs(t)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.006,t*.085)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(9.))*w; tw+=w; } rc/=tw; ${def.level ? `float on=uRefOn*(${def.level}); if(on<1.) rc=mix(fogCol(vec3(R.x,-R.y,R.z))*.8,rc,on);` : 'if(uRefOn<1.) rc=mix(fogCol(vec3(R.x,-R.y,R.z))*.8,rc,uRefOn);'}
      float k=(.085+.9*fr)*wet*mix(.72,1.12,pud)*(1.-walk*.45)*(1.-.35*clamp(paint,0.,1.))*(1.-.9*snow); col+=rc*k*vec3(.95,.97,1.08); col+=spec*alb*2.5*wet*(1.-.8*snow);${POOL_TOP(def.level ? `uRefOn*(${def.level})` : 'uRefOn')}
      float fg=fogAmt(dist,0.); col=mix(col,fogCol(R),fg*.9); gl_FragColor=vec4(col,1.); }`,
  });
  return pooled(m, id);
}
/** The road surface. stretches: the parts to build as [[from, to]...], so junctions can be left to their own tiles. */
export function buildRoad(def, path, mat, stretches = [[0, path.len]]) {
  const kerb = def.kind === 'street',
    prof = kerb
      ? [
          [-WALK, 0.16],
          [-HALF - 0.02, 0.16],
          [-HALF, 0],
          [-3.7, 0],
          [0, 0],
          [3.7, 0],
          [HALF, 0],
          [HALF + 0.02, 0.16],
          [WALK, 0.16],
        ]
      : [
          [-HALF - 0.9, 0],
          [-3.7, 0],
          [0, 0],
          [3.7, 0],
          [HALF + 0.9, 0],
        ];
  const g = new THREE.Group(),
    C = 120,
    w = V3(0, 0, 0);
  for (const [from, to] of stretches)
    for (let s0 = from; s0 < to; s0 += C) {
      const P = [],
        T = [],
        N = [],
        I = [],
        n = prof.length,
        s1 = Math.min(to, s0 + C),
        st = Math.ceil((s1 - s0) / 3);
      for (let i = 0; i <= st; i++) {
        const s = s0 + ((s1 - s0) * i) / st;
        prof.forEach(([x, y]) => {
          path.pos(s, x, y, w);
          P.push(w.x, w.y, w.z);
          T.push(x, s);
          N.push(0, 1, 0);
        });
        if (i)
          for (let k = 0; k + 1 < n; k++) {
            const a = (i - 1) * n + k,
              b = a + 1,
              c = a + n,
              d = b + n;
            I.push(a, b, c, b, d, c);
          }
      }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
      G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      G.setIndex(I);
      g.add(new THREE.Mesh(G, mat));
    }
  return g;
}

/** Register a light. down 0 = shines all round (neon), 1 = street lamp. power about 1 for a lamp. */
export const light = (list, path, s, lat, y, { color = '#ffd79a', reach = 24, power = 1, down = 0 } = {}) => {
  const p = path.pos(s, lat, y),
    c = lin(color);
  list.push({ s, x: p.x, y: p.y, z: p.z, r: reach, c: c.map(v => v * power * 2.2), down });
};

/** Lamp posts with cones of light. style: 'street' | 'express' | 'bridge' */
export function lampPosts(ctx, { from, to, gap = 30, style = 'street', color = '#ffd79a', power = 1, side = 0 }) {
  const { path, chunks, glows, lights } = ctx,
    c = lin(color);
  let i = 0;
  for (let s = from; s < to; s += gap, i++)
    for (const sd of side ? [side] : style === 'street' ? [i % 2 ? 1 : -1] : [-1, 1]) {
      const lat = sd * (style === 'street' ? HALF + 0.55 : HALF + 0.75),
        H = style === 'street' ? 7.2 : style === 'bridge' ? 8.4 : 9.6,
        arm = style === 'street' ? 2.2 : 2.6,
        m = chunks.at(s).at(path.frame(s, lat, 0)),
        q = -sd;
      m.set('#4b4a5e', 0, 0.3)
        .cyl(0, 0, 0, 0.16, 0.13, 0.9, 8)
        .cyl(0, 0.9, 0, 0.085, 0.06, H - 1.5, 7, false)
        .tube(
          [
            [0, H - 0.6, 0],
            [q * 0.25, H - 0.15, 0],
            [q * 0.8, H, 0],
            [q * arm, H + 0.08, 0],
          ],
          0.045,
          6,
        );
      m.set('#2c2b3a').box(q * arm, H - 0.06, 0, 0.9, 0.16, 0.34, '');
      m.set(
        c.map(v => v * 0.8 + 0.2),
        7,
      ).quad(
        [q * arm - 0.4, H - 0.07, -0.14],
        [q * arm + 0.4, H - 0.07, -0.14],
        [q * arm + 0.4, H - 0.07, 0.14],
        [q * arm - 0.4, H - 0.07, 0.14],
      );
      glows
        .at(s)
        .at(path.frame(s, lat, 0))
        .set(c, 0.16, 1)
        .cyl(q * arm, 0.05, 0, 3.6, 0.22, H - 0.15, 14, false);
      light(lights, path, s, lat + q * arm, H - 0.1, { color, reach: 27, power: power * 2.5, down: 1 });
    }
}

/** Identical curved tunnels at both ends of every district, so one district can be swapped for the next unseen. */
export function buildTunnels(ctx, ends = [0, 1]) {
  const { path, chunks, glows, lights } = ctx,
    L = path.len,
    W = 8.5,
    prof = [
      [W, 0],
      [W, 0.9],
      [W, 1],
      [W, 3.3],
      [W, 3.45],
      [W, 4.4],
      [W - 0.8, 5.6],
      [W - 2.2, 6.3],
      [0, 6.6],
    ],
    GAP = 12,
    sod = lin('#ffb860');
  for (const [a, b] of [
    [0, TUN],
    [L - TUN, L],
  ]
    .slice(0, path.dead ? 1 : 2)
    .filter((_, i) => ends.includes(i))) {
    for (let s = a; s < b; s += 3)
      for (const sd of [-1, 1]) {
        const m = chunks.at(s),
          e = Math.min(b, s + 3);
        m.at(new THREE.Matrix4());
        for (let k = 0; k + 1 < prof.length; k++) {
          const tile = k === 2,
            col =
              k === 0
                ? lin('#4a4348')
                : tile
                  ? lin(Math.round(s / 3) % 2 ? '#c9b893' : '#bfae8a')
                  : k === 3
                    ? lin('#e8c88c')
                    : lin('#6b5a50');
          const vx = (ss, j) => {
            const [x, y] = prof[j],
              p = path.pos(ss, sd * x, y),
              pc = path.pos(ss, 0, Math.min(y, 3)),
              d = Math.abs(((ss + GAP / 2) % GAP) - GAP / 2),
              g = Math.exp(-((d / 3.6) ** 2)) * Math.exp(-(((y - 4.9) / 2.1) ** 2));
            m.set(
              col.map((v, q) => v * sod[q]),
              0.05 + g * 1.05,
            );
            const n = pc.sub(p).normalize();
            return m.vert(p.x, p.y, p.z, n.x, n.y, n.z);
          };
          const i0 = vx(s, k),
            i1 = vx(e, k),
            i2 = vx(e, k + 1),
            i3 = vx(s, k + 1);
          sd < 0 ? m.i.push(i0, i1, i2, i0, i2, i3) : m.i.push(i1, i0, i3, i1, i3, i2);
        }
      }
    for (let s = a + GAP / 2; s < b; s += GAP) {
      const u = Math.round((s - a) / GAP);
      for (const sd of [-1, 1]) {
        const m = chunks.at(s).at(path.frame(Math.round(s / GAP) * GAP, sd * 6.5, 0));
        m.set('#3a2c28').box(0, 5.62, 0, 0.5, 0.12, 3.4, '');
        m.set([1, 0.66, 0.3], 6).box(0, 5.5, 0, 0.3, 0.12, 3.1, 't');
      }
      if (u % 2 === 0) light(lights, path, Math.round(s / GAP) * GAP, 0, 5.3, { color: '#ffa850', reach: 26, power: 1.9, down: 0.4 });
      if (u % 4 === 1) {
        const m = chunks.at(s).at(path.faceRoad(s, -W + 0.06, 0));
        m.set('#e8fff0', 1.6)
          .box(0, 2.2, 0, 1.1, 0.5, 0.08)
          .set([0.03, 0.75, 0.3], 1.8)
          .box(0, 2.25, 0.05, 1, 0.4, 0.05)
          .set('#ffffff', 1.6)
          .box(-0.1, 2.3, 0.09, 0.12, 0.26, 0.02)
          .box(0.05, 2.38, 0.09, 0.3, 0.07, 0.02);
        m.set('#c03028', 0.25).box(3, 1, 0, 0.7, 1.1, 0.14);
      }
      if (u % 7 === 3)
        for (const x of [-2.8, 2.8]) {
          chunks
            .at(s)
            .at(path.frame(s, x, 5.55).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)))
            .set('#7d7a80', 0.02, 0.3)
            .cyl(0, -1.6, 0, 0.5, 0.5, 3.2, 12);
        }
    }
    for (let s = a; s < b; s += 6)
      ctx.median
        .at(s)
        .at(path.frame(s + 3, 0, 0))
        .set('#6e6670', 0, 0.1)
        .box(0, 0, 0, 0.42, 0.85, 6.1)
        .set('#ffb040', 1.2, 0, 0)
        .box(0, 0.87, 0, 0.1, 0.1, 0.1);
  }
  for (const [s, face] of [
    [TUN, -1],
    [L - TUN, 1],
  ]
    .slice(0, path.dead ? 1 : 2)
    .filter((_, i) => ends.includes(i))) {
    // portals: a hillside with a lit concrete mouth
    const m = chunks.at(s - face * 0.5).at(path.frame(s, 0, 0, face < 0 ? Math.PI : 0)),
      z = 0,
      H = 9.2;
    const con = '#6d6876';
    m.set(con);
    const hole = prof.map(p => [p[0], p[1]]);
    for (const sd of [-1, 1]) {
      for (let k = 0; k + 1 < hole.length; k++) {
        const [x0, y0] = hole[k],
          [x1, y1] = hole[k + 1];
        const A = [sd * x0, y0, z],
          B = [sd * x1, y1, z],
          C = [sd * x1, H, z],
          D = [sd * x0, H, z];
        if (Math.abs(x0 - x1) > 0.01) sd < 0 ? m.quad(A, B, C, D) : m.quad(B, A, D, C);
      }
      m.box(sd * (W + 15.1), 0, -2.6, 30, H, 5.2, 'd').box(sd * (W + 18.5), 0, -13, 30, H, 16, 'd');
      for (let y = 0.2; y < 4; y += 1.3) {
        m.set('#ffc23c', 0.5)
          .box(sd * (W + 0.5), y, 0.05, 0.7, 0.62, 0.1)
          .set('#231b2a')
          .box(sd * (W + 0.5), y + 0.65, 0.05, 0.7, 0.62, 0.1);
      }
      m.set(con);
    }
    const [soil, leaf, leaf2] = ctx.crown || ['#23352c', '#2d4a30', '#1f3a2c']; // what lies on top: in the mountains snow
    m.set('#4d4a58').box(0, H, 0.1, 62, 1, 1.4, '').set(soil).box(0, H, -13, 76, 2.2, 26);
    m.set([1, 0.6, 0.22], 5);
    for (let x = -7; x <= 7; x += 2) m.box(x, 6.95, 0.25, 0.9, 0.14, 0.2, '');
    const r = rng(s | 0);
    for (let i = 0; i < 26; i++) {
      m.set(i % 3 ? leaf2 : leaf, 0, 0, 0.25).geo(
        BUSH,
        new THREE.Matrix4().compose(
          V3((r() - 0.5) * 70, H + 2 + r() * 1.4, -3 - r() * 18),
          new THREE.Quaternion(),
          V3(2 + r() * 3, 1.5 + r() * 2.5, 2 + r() * 2),
        ),
      );
    }
    light(lights, path, s - face * 2.5, 0, 6.5, { color: '#ff9430', reach: 22, power: 0.9 });
  }
}
const BUSH = new THREE.IcosahedronGeometry(1, 1);
