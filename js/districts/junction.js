// Downtown's ground (carriageways, junction boxes, kerbs, pavements, paint) and the traffic signals that show phase().
import { THREE, U, GLSL, GROUND, Mesher, V3, lin, nightMaterial, glowMaterial } from '../kit.js';
import { TUN } from '../road.js';
import { POOL_GLSL, POOL_WET, POOL_TOP, pooled } from '../poolshape.js';
import { hill, bumpy } from '../hills.js';
import { BOX, SET, CELL, phase } from './grid.js';
import { DOOR, WAY, SPLAY } from '../garageroad.js';

const R = 2.6, // kerb radius at a corner
  C = BOX + R,
  UP = 0.16; // pavement height
export const ARMS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

/** Lay-bys: pavement cut back to lat 10.2 so taxis can wait clear of the wall */
export const BAYS = [
  { road: 'sotobori', side: -1, from: 524, to: 556 },
  { road: 'sotobori', side: -1, from: 184, to: 216 },
];
const BAYLAT = 10.2;

export function groundMaterial() {
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U, uRefl: { value: null }, uRefOn: { value: 1 }, uReflMat: { value: new THREE.Matrix4() } },
    vertexShader: `attribute vec4 aJ; attribute vec2 aK; varying vec3 vP; varying vec2 vU,vK; varying vec4 vJ; void main(){ vU=uv; vJ=aJ; vK=aK; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vU,vK; varying vec4 vJ; uniform sampler2D uRefl; uniform float uRefOn; uniform mat4 uReflMat; ${GLSL}
    float band(float x,float c,float w){ float f=fwidth(x)*.75; return 1.-smoothstep(w-f,w+f,abs(x-c)); }
    float box1(float x,float a,float b){ return step(a,x)*step(x,b); }
    // lane arrow: q.x to the driver's right, q.y toward the junction; bits 1 left, 2 straight, 4 right
    float arrow(vec2 q,float bits){ float l=mod(bits,2.),s=mod(floor(bits/2.),2.),r=floor(bits/4.); float m=box1(abs(q.x),-1.,.16)*box1(q.y,-2.6,s>.5?1.:.45);
      m=max(m,s*box1(q.y,1.,2.7)*step(abs(q.x),(2.7-q.y)*.34));
      for(int k=0;k<2;k++){ float on=k==0?l:r, x=k==0?-q.x:q.x; m=max(m,on*max(box1(x,0.,.6)*box1(q.y,.05,.5),box1(x,.55,1.35)*step(abs(q.y-.27),(1.35-x)*1.05))); }
      return m; }
${GROUND}${POOL_GLSL}
    void main(){ if(uMirror>.5) discard; float lat=vU.x,s=vU.y,al=abs(lat),type=vK.x,inTun=vK.y; vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist,N=vec3(0,1,0); vec2 w=vP.xz;
      float n1=vnoise(w*.35),n2=vnoise(w*2.3),n3=h21(floor(w*14.)); float walk=step(1.5,type), paint=0., metal=0.; vec3 pc=vec3(.62,.6,.58); vec3 alb;
      if(walk<.5){ alb=vec3(.076,.073,.086)*(.75+.5*n2+.35*(n3-.5)*smoothstep(1.5,9.,dist));
        vec2 id=floor(w/vec2(7.,6.)), f=w-id*vec2(7.,6.); float hp=h21(id+17.); if(hp<.2){ vec2 a=vec2(.5)+vec2(h21(id+2.),h21(id+4.))*2., b=a+1.2+vec2(h21(id+6.),h21(id+8.))*2.2; float in_=box1(f.x,a.x,b.x)*box1(f.y,a.y,b.y); float edge=in_*(1.-box1(f.x,a.x+.07,b.x-.07)*box1(f.y,a.y+.07,b.y-.07)); alb*=1.+in_*(hp<.1?-.32:.3); alb*=1.-.5*edge; }
        vec2 mid=floor(w/13.), mp=(mid+.2+.6*vec2(h21(mid+31.),h21(mid+57.)))*13.; float md=length(w-mp); if(h21(mid+5.)<.6&&md<.45){ float ring=max(band(md,.4,.035),band(md,.24,.025)); float grid=step(.5,fract((w.x-mp.x)*7.))*step(.5,fract((w.y-mp.y)*7.)); alb=vec3(.085,.075,.07)*(.8+.6*ring+.35*grid*step(md,.22)); metal=1.; }
        if(type<.5){
          float wear=band(mod(al-2.1,3.3),.75,.28)+band(mod(al-2.1,3.3),2.55,.28); alb*=1.-.16*min(wear,1.);
          float d=min(vJ.x,vJ.y); bool far=vJ.y<vJ.x; float bits=far?vJ.w:vJ.z; float side=far?-lat:lat; // side>0 is the half that arrives at this junction
          if(d>6.){ paint=max(band(al,7.05,.075), band(al,3.75,.07)*max(step(fract(s/10.),.5),step(d,26.)));
            float mid_=band(al,.15,.055); paint=max(paint,mid_); if(mid_>.3) pc=vec3(.75,.42,.06); }
          if(bits>.5){ paint=max(paint,box1(d,.9,4.5)*step(fract(al/.95+.25),.5)*step(al,7.3)); paint=max(paint,band(d,5.75,.23)*step(.2,side)*step(al,7.1));
            if(side>0.&&d>8.&&d<15.){ float kerb=step(3.75,al), here=kerb>.5?mod(bits,4.):mod(floor(bits/2.),4.)*2.; if(here<.5) here=kerb>.5?4.:1.;
              vec2 q=vec2((far?1.:-1.)*(lat-sign(lat)*(kerb>.5?5.4:2.1)), 11.4-d); paint=max(paint,arrow(q,here)); } }
        }
        paint*=.55+.45*smoothstep(.25,.55,n2+.25*n1); alb=mix(alb,pc,clamp(paint,0.,1.)*.85); }
      else { // pavement, coloured by quarter; kerb stones
        float east=step(-5.,w.x), south=step(5.,w.y); vec3 a=mix(mix(vec3(.15,.11,.085),vec3(.125,.135,.155),east), mix(vec3(.17,.09,.065),vec3(.2,.17,.14),east), south);
        vec2 q=w/(.6+.3*east*south); vec2 g=abs(fract(q)-.5); float ln=smoothstep(.5-fwidth(q.x)*1.2-.03,.5,max(g.x,g.y))*(1.-smoothstep(.2,.7,fwidth(q.x))); alb=a*(.78+.4*h21(floor(q)))*(1.-.45*ln);
        if(al>.1){ alb=mix(alb,vec3(.42,.28,.04)*(.7+.3*step(.5,fract(s*3.3))),band(al,9.,.16)); alb=mix(alb,vec3(.24,.23,.235)*(1.-.4*step(fract(s/.9),.03)),1.-smoothstep(7.8,7.86,al)); }
        if(type>2.5) alb=vec3(.23,.22,.23)*(1.-.45*step(fract((w.x+w.y)/.9),.05)); }
      vec3 sg=vec3(0.); float snow=0., slick=0.; if(season()){ // in a junction box wheels cross every way: only thin patches lie there
        if(walk<.5&&min(vJ.x,vJ.y)<6.){ float n=vnoise(w*1.7)*.6+vnoise(w*6.)*.4; snow=uSeason.x*.8*smoothstep(.6,.72,n)*(1.-clamp(paint*2.5,0.,1.)); slick=uSeason.x*(1.-snow); alb=mix(alb,vec3(.6,.67,.86),snow); sg=vec3(.016,.024,.058)*snow; }
        else sg=seasonGround(alb,snow,slick,walk>.5?max(al,7.7):lat,s,7.6,walk,paint,1.,inTun); }
      float pud=smoothstep(.52,.72,n1*.75+n2*.25+uRain*.16+uStorm*.1)*(1.-walk*.6); pud=max(pud,.85*slick); float wet=mix(.62,1.,uRain)*(1.-.72*inTun); wet=mix(wet,1.,max(slick,.7*uSeason.w*(1.-inTun))); vec3 V=-R;${POOL_WET}
      vec3 rn=vec3((n2-.5)*.05,1.,(vnoise(w.yx*2.7+9.)-.5)*.05); if(uRain>.05&&inTun<.5&&dist<60.){ for(int k=0;k<2;k++){ vec2 q=w*(1.5+float(k)*.7)+float(k)*4.7,id=floor(q),f=fract(q)-.5; float t=fract(uTime*1.5+h21(id)),r=length(f+.3*(vec2(h21(id+2.),h21(id+5.))-.5)); float wv=sin((r-t*.45)*48.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t)*uRain; rn.xz+=normalize(f+1e-3)*wv*.22; } }
      vec3 spec,l=mix(uAmb[1],uAmb[0],.9)*(1.-.7*uTun)+uMoonCol*.6*(1.-uTun)+lampLight(vP,N,V,.35,spec)+headLight(vP,N)*1.25; alb*=1.-.35*wet*(1.-snow); if(snow>0.) l/=1.+.55*snow*max(l.r,max(l.g,l.b)); vec3 col=alb*l+sg;
      vec4 rp=uReflMat*vec4(vP,1.); vec2 ru=rp.xy/rp.w; float cosv=max(dot(V,N),0.),fr=pow(1.-cosv,3.2); float rough=mix(1.,.16,pud)*(1.-.35*uRain)*(1.-.3*uStorm); vec3 rc=vec3(0.); float tw=0.; float dn=h21(gl_FragCoord.xy+fract(uTime)*17.);
      ru+=vec2(rn.x*.55,rn.z*.8)*rough*min(1.,9./dist+.25); for(int i=0;i<9;i++){ float t=(float(i)+dn)/9.*2.-1.; float wt=1.-abs(t)*.75; vec2 o=vec2((h21(vec2(float(i),dn))-.5)*.006,t*.085)*rough; rc+=min(texture2D(uRefl,clamp(ru+o,.001,.999)).rgb,vec3(9.))*wt; tw+=wt; } rc/=tw; float lev=uRefOn*(1.-smoothstep(.04,.45,abs(vP.y))); if(lev<1.) rc=mix(fogCol(vec3(R.x,-R.y,R.z))*.8,rc,lev);
      float k=(.085+.9*fr)*wet*mix(.72,1.12,pud)*(1.-walk*.6)*(1.-.35*clamp(paint,0.,1.))*(1.+metal*.6)*(1.-.9*snow); col+=rc*k*vec3(.95,.97,1.08); col+=spec*alb*2.5*wet*(1.-.8*snow);${POOL_TOP('lev')}
      col=mix(col,fogCol(R),fogAmt(dist,0.)*.9); gl_FragColor=vec4(col,1.); }`,
  });
  return pooled(m, 'town');
}

/** Ground triangles sorted into cells. A vertex is [x, z, y, lat, s, d0, d1, bits0, bits1, type, tun] */
function soil() {
  const cells = new Map();
  return {
    fan(pts) {
      const x = pts.reduce((t, p) => t + p[0], 0) / pts.length,
        z = pts.reduce((t, p) => t + p[1], 0) / pts.length,
        key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      let c = cells.get(key);
      if (!c) cells.set(key, (c = { p: [], u: [], j: [], k: [], i: [] }));
      const n = c.p.length / 3;
      for (const [x, z, y = 0, lat = 0, s = 0, d0 = 999, d1 = 999, b0 = 0, b1 = 0, type = 1, tun = 0] of pts) {
        c.p.push(x, y + hill(x, z), z); // the streets climb and fall: js/hills.js
        c.u.push(lat, s);
        c.j.push(d0, d1, b0, b1);
        c.k.push(type, tun);
      }
      for (let i = 2; i < pts.length; i++) c.i.push(n, n + i - 1, n + i);
    },
    addTo(group, mat) {
      for (const c of cells.values()) {
        const g = new THREE.BufferGeometry(),
          F = (a, n) => new THREE.Float32BufferAttribute(a, n);
        g.setAttribute('position', F(c.p, 3));
        g.setAttribute('uv', F(c.u, 2));
        g.setAttribute('aJ', F(c.j, 4));
        g.setAttribute('aK', F(c.k, 2));
        g.setIndex(c.i);
        g.computeBoundingSphere();
        group.add(new THREE.Mesh(g, mat));
      }
    },
  };
}

/** Which ways the lanes arriving from arm `from` may go: 1 left, 2 straight, 4 right */
function turns(j, from) {
  const [ux, uz] = ARMS[from],
    fx = -ux,
    fz = -uz;
  let bits = 0;
  for (const [k, [dx, dz]] of Object.entries(ARMS)) {
    if (!j.arms[k] || k === from) continue;
    bits |= dx === fx && dz === fz ? 2 : dx === -fz && dz === fx ? 4 : 1;
  }
  return bits;
}

/** s of every junction along a road, in order */
export const stops = (grid, r) =>
  grid.JUNCTIONS.flatMap(j => j.roads.filter(q => q.road === r.id).map(q => ({ j, s: q.s }))).sort((a, b) => a.s - b.s);
/** Stretches of a road between junctions, leaving `half` metres clear each side of a junction centre */
export function between(grid, r, half) {
  const out = [];
  let a = 0,
    ja = null;
  for (const { j, s } of stops(grid, r)) {
    if (s - half > a + 0.01) out.push({ a, b: s - half, ja, jb: j });
    a = s + half;
    ja = j;
  }
  if (r.path.len > a + 0.01) out.push({ a, b: r.path.len, ja, jb: null });
  return out;
}
/** Cut [a, b] at the tunnel mouths, the lay-by ends, and often enough to follow curves and be culled */
function cuts(r, a, b, extra = []) {
  const L = r.path.len,
    marks = new Set([a, b]);
  for (const m of [...(r.gated ? [TUN, L - TUN] : []), ...extra]) if (m > a && m < b) marks.add(m);
  const list = [...marks].sort((p, q) => p - q),
    out = [a];
  for (let i = 0; i + 1 < list.length; i++) {
    const [p, q] = [list[i], list[i + 1]],
      curved = r.gated && (p < TUN + 60 || q > L - TUN - 60),
      n = Math.ceil((q - p) / (curved ? 4 : bumpy(r.id, p, q) ? 3 : 30));
    for (let k = 1; k <= n; k++) out.push(p + ((q - p) * k) / n);
  }
  return out;
}

export function buildGround(grid, group, mat) {
  const G = soil(),
    w = V3(0, 0, 0);
  for (const r of grid.ROADS) {
    const inTun = s => (r.gated && (s < TUN || s > r.path.len - TUN) ? 1 : 0);
    const P = (s, lat, y, rest) => {
      r.path.pos(s, lat, 0, w);
      return [w.x, w.z, y, lat, s, ...rest];
    };
    // carriageway
    for (const { a, b, ja, jb } of between(grid, r, BOX)) {
      const b0 = ja ? turns(ja, r.axis === 'z' ? 'n' : 'e') : 0,
        b1 = jb ? turns(jb, r.axis === 'z' ? 's' : 'w') : 0,
        S = cuts(r, a, b);
      for (let i = 0; i + 1 < S.length; i++) {
        const [p, q] = [S[i], S[i + 1]],
          t = inTun((p + q) / 2),
          v = (s, lat) => P(s, lat, 0, [ja ? s - a : 999, jb ? b - s : 999, b0, b1, 0, t]);
        for (const [l0, l1] of [
          [-BOX, 0],
          [0, BOX],
        ])
          G.fan([v(p, l0), v(p, l1), v(q, l1), v(q, l0)]);
      }
    }
    // pavements and kerbs
    for (const { a, b } of between(grid, r, SET))
      for (const sd of [-1, 1]) {
        const bays = BAYS.filter(q => q.road === r.id && q.side === sd),
          wide = WAY + SPLAY,
          drive = r.id === DOOR.road && sd < 0 && DOOR.s > a && DOOR.s < b ? [DOOR.s - wide, DOOR.s + wide] : [], // into the parking garage
          S = cuts(r, a, b, [...bays.flatMap(q => [q.from, q.to]), ...drive]);
        for (let i = 0; i + 1 < S.length; i++) {
          const [p, q] = [S[i], S[i + 1]],
            m = (p + q) / 2,
            t = inTun(m),
            bay = bays.some(y => m > y.from && m < y.to),
            lo = bay ? BAYLAT : BOX,
            hi = t ? 8.6 : SET,
            v = (s, lat, y, type) => P(s, sd * lat, y, [999, 999, 0, 0, type, t]);
          if (drive.length && m > drive[0] && m < drive[1]) {
            // the pavement is cut down to the road between two slanted kerbs
            if (p > drive[0] + 0.01) continue;
            G.fan([v(drive[0], BOX, 0, 1), v(DOOR.s - WAY, SET, 0, 1), v(DOOR.s + WAY, SET, 0, 1), v(drive[1], BOX, 0, 1)]);
            for (const [e, f] of [
              [drive[0], DOOR.s - WAY],
              [drive[1], DOOR.s + WAY],
            ]) {
              G.fan([v(e, lo, UP, 2), v(e, SET, UP, 2), v(f, SET, UP, 2)]);
              G.fan([v(e, lo, 0, 3), v(e, lo, UP, 3), v(f, SET, UP, 3), v(f, SET, 0, 3)]);
            }
            continue;
          }
          if (bay) G.fan([v(p, BOX, 0, 1), v(p, BAYLAT, 0, 1), v(q, BAYLAT, 0, 1), v(q, BOX, 0, 1)]);
          G.fan([v(p, lo, UP, 2), v(p, hi, UP, 2), v(q, hi, UP, 2), v(q, lo, UP, 2)]);
          G.fan([v(p, lo, 0, 3), v(p, lo, UP, 3), v(q, lo, UP, 3), v(q, lo, 0, 3)]);
        }
        for (const y of bays)
          for (const s of [y.from, y.to])
            if (s > a && s < b)
              G.fan([
                P(s, sd * BOX, 0, [999, 999, 0, 0, 3]),
                P(s, sd * BOX, UP, [999, 999, 0, 0, 3]),
                P(s, sd * BAYLAT, UP, [999, 999, 0, 0, 3]),
                P(s, sd * BAYLAT, 0, [999, 999, 0, 0, 3]),
              ]);
      }
  }
  for (const j of grid.JUNCTIONS) {
    const v = (x, z, type = 1, y = type === 2 ? UP : 0) => [j.x + x, j.z + z, y, 0, 0, 999, 999, 0, 0, type],
      flat = (type, pts) => G.fan(pts.map(([x, z]) => v(x, z, type))),
      kerb = (a, b) => G.fan([v(...a, 3, 0), v(...b, 3, 0), v(...b, 3, UP), v(...a, 3, UP)]);
    flat(1, [
      [-BOX, BOX],
      [BOX, BOX],
      [BOX, -BOX],
      [-BOX, -BOX],
    ]);
    for (const [k, [dx, dz]] of Object.entries(ARMS)) {
      if (j.arms[k]) continue; // a side without a road is pavement right across
      const at = (a, d) => (dx ? [dx * d, a] : [a, dz * d]);
      flat(2, [at(-BOX, BOX), at(BOX, BOX), at(BOX, SET), at(-BOX, SET)]);
      kerb(at(-BOX, BOX), at(BOX, BOX));
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const P = (a, b) => [sx * a, sz * b],
          alongX = j.arms[sx > 0 ? 'e' : 'w'],
          alongZ = j.arms[sz > 0 ? 's' : 'n'];
        if (alongX && alongZ) {
          const arc = Array.from({ length: 7 }, (_, i) => {
            const t = (i / 6) * (Math.PI / 2);
            return P(C - R * Math.cos(t), C - R * Math.sin(t));
          });
          flat(1, [P(BOX, BOX), ...arc]);
          const walk = [P(BOX, SET), ...arc, P(SET, BOX)];
          flat(2, [P(SET, SET), ...walk]);
          for (let i = 0; i + 1 < walk.length; i++) kerb(walk[i], walk[i + 1]);
        } else {
          flat(2, [P(BOX, BOX), P(SET, BOX), P(SET, SET), P(BOX, SET)]);
          if (alongZ) kerb(P(BOX, BOX), P(BOX, SET));
          if (alongX) kerb(P(BOX, BOX), P(SET, BOX));
        }
      }
  }
  G.addTo(group, mat);
}

/** Signals at every approach and crossing. Poles go into the layer; lamps are two instanced meshes switched by update(t). */
export function buildSignals(layer, grid, plate) {
  const lamps = [], // {j, axis, colour 'g'|'y'|'r', ped, m: matrix}
    basis = (x, y, z, fx, fz) => new THREE.Matrix4().makeRotationY(Math.atan2(fx, fz)).setPosition(x, y, z); // local +z faces (fx, fz)
  for (const j of grid.JUNCTIONS) {
    if (!j.lights) continue; // a corner where only two roads meet
    for (const [k, [ux, uz]] of Object.entries(ARMS)) {
      if (!j.arms[k]) continue;
      const fx = -ux,
        fz = -uz, // travel of the traffic coming from this arm
        lx = fz,
        lz = -fx, // and its left
        axis = k === 'n' || k === 's' ? 'ns' : 'ew',
        px = j.x + fx * 9 + lx * 9,
        pz = j.z + fz * 9 + lz * 9,
        m = layer.solid(px, pz).at(basis(px, 0, pz, ux, uz)); // local +x is the driver's right
      m.set('#8a8890', 0.06, 0.3).cyl(0, UP, 0, 0.15, 0.11, 6.5, 7);
      m.bar([0, 6.2, 0], [5.2, 6.2, 0], 0.1).bar([0, 6.6, 0], [3.4, 6.2, 0], 0.05);
      m.set('#56655e', 0.08).box(5.2, 5.55, 0, 1.5, 0.52, 0.22, '');
      ['g', 'y', 'r'].forEach((c, i) => {
        const x = 4.74 + i * 0.46;
        m.set('#10161a').box(x, 5.99, 0.2, 0.36, 0.04, 0.22, '');
        lamps.push({ j, axis, c, m: basis(px, 0, pz, ux, uz).multiply(new THREE.Matrix4().makeTranslation(x, 5.81, 0.13)) });
      });
      plate(m, j, k);
      // pedestrians cross this arm, walking with the other road
      for (const q of [-1, 1]) {
        const vx = -uz * q,
          vz = ux * q,
          x = j.x + ux * 10.3 + vx * 8.5,
          z = j.z + uz * 10.3 + vz * 8.5,
          M = basis(x, 0, z, -vx, -vz),
          p = layer.solid(x, z).at(M);
        p.set('#6a6872', 0.04).cyl(0, UP, 0, 0.07, 0.07, 2.5, 5);
        p.set('#20242c').box(0, 2.45, 0, 0.36, 0.72, 0.18, '');
        for (const [c, y] of [
          ['r', 2.99],
          ['g', 2.65],
        ])
          lamps.push({
            j,
            axis: axis === 'ns' ? 'ew' : 'ns',
            c,
            ped: true,
            m: M.clone()
              .multiply(new THREE.Matrix4().makeTranslation(0, y, 0.1))
              .scale(V3(0.85, 0.95, 1)),
          });
      }
    }
  }
  const lens = new Mesher().set('#ffffff', 3.4);
  lens.quad([-0.15, -0.15, 0], [0.15, -0.15, 0], [0.15, 0.15, 0], [-0.15, 0.15, 0]);
  const halo = new Mesher().set('#ffffff', 0.5, 0, 1);
  halo.quad([-0.85, -0.85, 0.08], [0.85, -0.85, 0.08], [0.85, 0.85, 0.08], [-0.85, 0.85, 0.08]);
  const up = new THREE.Matrix4();
  const make = (mesher, mat, order) => {
    const o = new THREE.InstancedMesh(mesher.build(), mat, lamps.length);
    lamps.forEach((l, i) => {
      up.copy(l.m).elements[13] += hill(l.m.elements[12], l.m.elements[14]);
      o.setMatrixAt(i, up);
    });
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(lamps.length * 3), 3);
    o.computeBoundingSphere();
    o.renderOrder = order;
    layer.group.add(o);
    return o;
  };
  const a = make(lens, nightMaterial({ own: true }), 0),
    b = make(halo, glowMaterial({ own: true }), 11),
    COL = { g: lin('#2cf0bc'), y: lin('#ffb020'), r: lin('#ff2818') };
  let last = '';
  return t => {
    const now = new Map(grid.JUNCTIONS.map(j => [j, phase(j, t)])),
      key = [...now.values()].map(p => p.ns + p.ew).join('');
    if (key === last) return;
    last = key;
    lamps.forEach((l, i) => {
      const p = now.get(l.j)[l.axis],
        on = l.ped ? (p === 'g') === (l.c === 'g') : p === l.c,
        c = COL[l.c];
      a.instanceColor.setXYZ(i, ...c.map(v => v * (on ? 1 : 0.035)));
      b.instanceColor.setXYZ(i, ...c.map(v => v * (on && !l.ped ? 1 : 0)));
    });
    a.instanceColor.needsUpdate = b.instanceColor.needsUpdate = true;
  };
}
