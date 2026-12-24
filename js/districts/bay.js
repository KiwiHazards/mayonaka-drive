// Tokyo Bay: out of the hill at Shibaura, round the harbour loop, over Rainbow Bridge and down to Odaiba under the big wheel.
import { THREE, U, GLSL, Mesher, V3, lin, lerp, clamp, rng, pick } from '../kit.js';

// ---------- the lie of the land (metres; s = distance along the road) ----------
const WY = -42,
  GY = WY + 3; // water level, quay level
const VIA = 372,
  ANC1 = [828, 872],
  TW1 = 984,
  TW2 = 1554,
  ANC2 = [1664, 1710],
  BLV = 1710,
  PORT1 = 300,
  PORT2 = 2280; // viaduct, anchorages, towers, boulevard, tunnel mouths
const MID = (TW1 + TW2) / 2,
  TOP = 74,
  SAG = 6.2,
  CL = 10.4; // cable: height at the towers, lowest height, lateral place
const WHEEL = { x: 175, z: -1880, y: -30, hub: 32, r: 50 },
  HQ = { x: 2, z: -1672 },
  TOWER = { x: -451, z: -1388 };
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const cableY = s =>
  s < TW1
    ? lerp(1.2, TOP, (s - 868) / (TW1 - 868)) - (11 * (s - 868) * (TW1 - s)) / 3364
    : s > TW2
      ? cableY(TW1 + TW2 - s)
      : SAG + (TOP - SAG) * ((s - MID) / (TW2 - MID)) ** 2;

// ---------- materials of our own ----------
const WORLD = `attribute vec3 tint; attribute vec4 fx; varying vec3 vP,vN,vC,vO,vL; varying vec2 vUv; varying vec4 vF; void main(){ vC=tint; vF=fx; vUv=uv; vO=position; vL=normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD = `precision highp float; varying vec3 vP,vN,vC,vO,vL; varying vec2 vUv; varying vec4 vF; ${GLSL}`;
const shader = (vertexShader, fragmentShader, uniforms = {}, o = {}) =>
  new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...o });
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide };

/** The bay. Reflects the far landmarks (layer 5) through a small picture taken from under the water, torn into streaks by the swell. */
const waterMaterial = () =>
  shader(
    `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    `precision highp float; varying vec3 vP; uniform sampler2D uR; uniform mat4 uRM; uniform float uHas; ${GLSL}
  vec2 swell(vec2 p,float S){ float l=log2(S),i=floor(l),f=l-i; vec2 a=p/exp2(i),b=a*.5; float t=uTime*.55/sqrt(exp2(i)*.4+.6); vec2 d=vec2(t,.7*t); vec2 u=vec2(vnoise(a+d),vnoise(a.yx*1.07-d+17.)),v=vec2(vnoise(b+d*.7),vnoise(b.yx*1.07-d*.7+17.)); return mix(u,v,f)-.5; }
  void main(){ if(uMirror>.5) discard; vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist; vec2 p=vP.xz; float fp=max(length(dFdx(p)),length(dFdy(p)));
    vec2 g=swell(p,max(fp*1.7,1.3)),g2=swell(p+91.,max(fp*6.,7.)); vec2 w=g*.75+g2*.7; vec3 N=normalize(vec3(w.x*.16,1.,w.y*.16)); float c=max(-R.y,0.); float F=.03+.97*pow(1.-clamp(dot(-R,N),0.,1.),4.2); F=min(F,.74);
    vec3 rr=reflect(R,N); rr.y=abs(rr.y); vec3 sk=skyCol(rr)*vec3(.5,.62,.95); vec4 q=uRM*vec4(vP,1.); vec2 u=q.xy/q.w; vec3 rf=vec3(0.); float al=0.,tw=0.;
    if(uHas>.5&&q.w>0.){ float j=h21(gl_FragCoord.xy); for(int i=0;i<8;i++){ float t=(float(i)+j)/8.*2.-1.,k=1.-abs(t)*.7; vec2 o=vec2(w.x*.010+t*g.x*.006,t*.055+w.y*.07); vec4 e=texture2D(uR,clamp(u+o,.002,.998)); rf+=min(e.rgb,vec3(7.))*k; al+=e.a*k; tw+=k; } rf/=tw; al/=tw; }
    vec3 body=vec3(.006,.017,.042)+uSky[2]*.035*(1.+g2.y*1.4)+uSky[1]*.02*max(g.x,0.); vec3 col=mix(body,sk,F)*(1.-al*F)+body*al*.2+rf*(.12+.95*F);
    vec3 M=normalize(vec3(w.x*.34,1.,w.y*.34)),mr=reflect(R,M); float md=max(dot(mr,uMoon),0.); float az=max(dot(normalize(R.xz),normalize(uMoon.xz)),0.); vec3 mc=vec3(1.,.84,.6); float spark=pow(md,260.)*2.4+pow(md,40.)*.16; spark*=smoothstep(.93,.995,az)*mix(1.,.4,smoothstep(450.,1500.,dist)); 
    float fg=fogAmt(dist,vP.y); col=mix(col,fogCol(R),fg*.92)+mc*spark*(1.-fg*.45)*(1.-uTun); gl_FragColor=vec4(col,1.); }`,
    { uR: { value: null }, uRM: { value: new THREE.Matrix4() }, uHas: { value: 0 } },
  );

/** Points of light that never shrink below a pixel. fx: strength, size in metres, mode, phase. modes 0 steady 1 twinkle 2 red beacon 3 strobe 4 cable shimmer 5 flame 6 chase */
const sparkMaterial = () =>
  shader(
    `attribute vec3 tint; attribute vec4 fx; attribute vec2 corner; varying vec3 vC,vP; varying vec2 vK; varying float vE,vM,vS; uniform float uPx;
  void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 v=viewMatrix*w; float d=max(.1,-v.z),px=2.*d/(projectionMatrix[1][1]*(800./uPx)); float r=max(fx.y*.5,px*.75); vE=fx.x*pow(min(1.,fx.y*.5/r),.55); vC=tint; vM=fx.z; vS=fx.w; vK=corner; vec2 k=corner*r*1.9; if(fx.z>4.5&&fx.z<5.5) k=vec2(corner.x*r,(corner.y+1.)*r*1.9); v.xy+=k; v.z+=min(fx.y*.6,d*.2); gl_Position=projectionMatrix*v; }`,
    `precision highp float; varying vec3 vC,vP; varying vec2 vK; varying float vE,vM,vS; ${GLSL}
  void main(){ if(uMirror>.5&&vP.y<.03) discard; float d=dot(vK,vK),a=exp(-d*4.2)*smoothstep(1.,.6,d); vec3 c=vC; float t=uTime;
    if(vM>4.5&&vM<5.5){ vec2 k=vec2(vK.x,vK.y*.5+.5); float n=vnoise(vec2(k.x*2.+vS*9.,k.y*2.6-t*3.2)),n2=vnoise(vec2(k.x*5.,k.y*6.-t*6.)); float wd=(.62-.55*k.y)*(.6+.8*n); a=smoothstep(wd,wd*.25,abs(k.x+(n-.5)*k.y*1.1))*smoothstep(0.,.08,k.y)*smoothstep(1.,.35+.5*n2,k.y); c=mix(vec3(1.,.16,.02),vec3(1.,.72,.3),a*a*(1.-k.y*.7)); }
    else if(vM>.5&&vM<1.5) a*=.65+.6*vnoise(vec2(t*1.7,vS*97.)); else if(vM>1.5&&vM<2.5) a*=.12+.88*smoothstep(.1,.9,sin(t*2.1+vS*6.283)*.5+.5); else if(vM>2.5&&vM<3.5) a*=step(fract(t*.75+vS),.07)+step(abs(fract(t*.75+vS)-.17),.03)+.02;
    else if(vM>3.5&&vM<4.5){ float w=sin(vS*19.-t*.55)*.5+.5,z=sin(vS*7.+t*.23)*.5+.5; c=mix(vec3(.62,1.,.74),mix(vec3(.4,.95,1.),vec3(1.,.72,.86),z),w*w*.8); a*=.62+.38*sin(vS*140.-t*1.6)+uBeat*.45; } else if(vM>5.5) a*=.15+.85*step(.5,fract(vS-t*.7));
    gl_FragColor=vec4(c*vE*a*(1.-fogAmt(length(vP-cameraPosition),vP.y)*.62)*(1.-uTun*.9)*mist(length(vP-cameraPosition))*(1.-.85*dayOut(vP))*power(vP),0.); }`,
    {},
    ADD,
  );

/** White floodlit steel for the bridge towers (mode 0) and the silver sphere (mode 1) */
const steelMaterial = () =>
  shader(
    WORLD,
    `${HEAD}
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 N=normalize(vN),L0=normalize(vL),I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist; float fg=fogAmt(dist,vP.y); vec3 col,sp,l=lampLight(vP,N,-R,.3,sp)*.22; l=l/(1.+.6*max(l.r,l.g))+mix(uAmb[1],uAmb[0],N.y*.5+.5)+uMoonCol*2.*max(dot(N,uMoon),0.);
    if(vF.z<.5){ float h=vO.y; float sm=abs(fract(h/5.2)-.5)*5.2,fw=fwidth(h)*.8; float seam=1.-smoothstep(.05,.13+fw,sm); vec2 sq=vec2(abs(L0.x)>.6?vO.z:vO.x,h); float vseam=0.; float grime=vnoise(vec2(sq.x*1.7,h*.07))*.6+vnoise(vec2(sq.x*5.,h*.3))*.4;
      vec3 alb=vC*(.78+.3*grime)*(1.-.3*seam)*(1.-.16*vseam); float e=0.; for(int i=0;i<4;i++){ vec3 S=vec3(i<2?-19.:19.,-1.,(i==0||i==2)?-17.:17.)-vO; float d=length(S); e+=(max(dot(L0,S/d),0.)*.85+.1)/(1.+d*d/1500.)*.62; }
      float up=0.; for(int i=0;i<2;i++){ vec3 S=vec3(0.,h<27.?1.:29.,i==0?-9.:9.)-vO; float d=length(S); up+=(max(dot(L0,S/d),0.)*.9+.06)/(1.+d*d/420.); } for(int i=0;i<2;i++){ vec3 S=vec3(i==0?-10.:10.,63.,0.)-vO; if(h>63.) up+=(.5+.5*max(L0.y,0.))*exp(-abs(h-66.)/9.)*.5; }
      float under=smoothstep(-6.,-34.,h); vec3 lo=mix(vec3(.55,1.,.8),vec3(.6,.86,1.),sin(uTime*.11)*.5+.5),hi=vec3(1.,.9,.86); vec3 fl=mix(lo,hi,smoothstep(2.,48.,h)); col=alb*(l+sp*.3+fl*e*(1.-under*.7)*.62+vec3(1.,.86,.72)*up*.42)+alb*vec3(.05,.06,.09); if(uOut.z>0.) col=mix(alb*(l+sp*.3),col,power(vP)); }
    else { vec3 q=normalize(vO); vec2 g=vec2(atan(q.x,q.z)*10./6.2832*2.,q.y*7.); vec2 f=abs(fract(g)-.5); float seam=smoothstep(.5-fwidth(g.y)*1.2-.03,.5,max(f.x*step(abs(q.y),.96),f.y)); float t=h21(floor(g)); vec3 rr=reflect(R,N); vec3 e=skyCol(vec3(rr.x,abs(rr.y),rr.z))*(rr.y>0.?.9:.25); float eq=exp(-pow(q.y*5.+.2,2.)); float sweep=pow(max(0.,dot(N.xz,normalize(vec2(sin(uTime*.3),cos(uTime*.3))))),8.); col=vC*(l+.16+.42*pow(max(dot(L0,normalize(vec3(.2,-.55,.8))),0.),1.5)*vec3(.7,.85,1.)+.3*sweep*vec3(1.,.8,.9))*(.8+.35*t)*(1.-.5*seam)+e*.55+vec3(1.,.7,.42)*eq*1.3*(1.-seam)*step(.25,fract(g.x*4.)); }
    col=mix(col,fogCol(R),fg*.8); gl_FragColor=vec4(col,1.); }`,
  );

/** Streets, yards, sand, parkland and paving seen from above. fx.x = kind: 0 streets 1 yard 2 sand 3 green 4 promenade */
const groundMaterial = () =>
  shader(
    WORLD,
    `${HEAD}
  float pool(vec2 p,float r){ return exp(-dot(p,p)/(r*r)); }
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 N=normalize(vN),I=vP-cameraPosition; float dist=length(I),fg=fogAmt(dist,vP.y); vec3 R=I/dist,sp; vec2 p=vP.xz; float k=floor(vF.x+.5); vec3 alb=vC,em=vec3(0.); float n=vnoise(p*.6),n2=vnoise(p*.09); float fw=fwidth(p.x)+fwidth(p.y);
    if(k<.5){ vec2 c=mod(p,60.),id=floor(p/60.); float rx=step(c.x,10.),rz=step(c.y,10.),rd=max(rx,rz); vec2 a=vec2(c.x-5.,mod(p.y,24.)-12.),b=vec2(mod(p.x,24.)-12.,c.y-5.); float lm=rx*pool(a,7.)+rz*pool(b,7.); vec3 sod=h21(id)<.75?vec3(1.,.56,.2):vec3(.75,.9,1.); alb=mix(vec3(.05,.045,.06)*(.7+n),vec3(.06,.058,.07),rd); em=sod*(lm*.34+rd*.07); float ln=(1.-smoothstep(.12,.2+fw*.5,abs(c.x-5.)))*rx*step(fract(p.y/8.),.5)+(1.-smoothstep(.12,.2+fw*.5,abs(c.y-5.)))*rz*step(fract(p.x/8.),.5); em+=vec3(.3)*ln*(1.-rx*rz)*lm;
      for(int i=0;i<2;i++){ float al=i==0?p.y:p.x,ac=i==0?c.x:c.y,on=i==0?rx:rz,ln2=i==0?id.x:id.y; for(int j=0;j<2;j++){ float dr=j==0?1.:-1.; float q=(al+dr*uTime*11.)/46.+h11(ln2*7.+float(j)*3.+float(i)*50.)*9.; float h=h11(floor(q)+ln2*13.); float y=(fract(q)-.5)*46.; float d=length(vec2((ac-5.-dr*2.2)*1.2,y*.5)); em+=on*step(h,.55)*(j==0?vec3(1.,.9,.7):vec3(1.,.08,.04))*exp(-d*d/(1.1+fw))*2.2; } }
      em+=(1.-rd)*vec3(1.,.7,.4)*step(.985,h21(floor(p/3.)))*.5; }
    else if(k<1.5){ vec2 c=mod(p,40.); alb=vec3(.10,.10,.115)*(.7+.5*n); float ln=1.-smoothstep(.1,.25+fw,min(abs(mod(p.x,14.)-7.),abs(c.y-20.))); alb=mix(alb,vec3(.4,.3,.05),ln*.6); em=vec3(1.,.72,.38)*(.10+.42*pool(c-20.,16.))*(.7+.6*n2); }
    else if(k<2.5){ alb=vec3(.34,.29,.22)*(.75+.4*n); em=vec3(1.,.72,.5)*(.035+.05*n2)+vec3(.5,.62,.9)*.05; }
    else if(k<3.5){ float n3=vnoise(p*4.); alb=vec3(.035,.08,.045)*(.35+.7*n+.8*n3); em=alb*vec3(1.1,1.,.6)*(.25+1.3*pow(n2,2.))+vec3(.5,.25,.3)*step(.93,h21(floor(p*2.5)))*(1.-smoothstep(.2,.8,fw))*.16; }
    else { vec2 q=p/2.4,f=abs(fract(q)-.5); float ln=smoothstep(.5-fwidth(q.x)*1.5-.02,.5,max(f.x,f.y)); alb=mix(vec3(.15,.125,.14),vec3(.12,.11,.135),step(.5,fract((floor(q.x)+floor(q.y))*.5)))*(1.-.4*ln)*(.8+.4*n); em=alb*vec3(1.,.7,.5)*.35; }
    if(k!=1.&&N.y<.93){ float l=vP.y/5.2,f=fract(l),fy=min(fwidth(l),.5); float st=smoothstep(.93,.8,N.y); float hb=h21(floor(vec2((p.x+p.y)/5.,l))); vec3 gr=vec3(.03,.06,.035)*(.4+n*1.3); float wl=smoothstep(.5-fy,.5+fy,f); alb=mix(alb,mix(vec3(.13,.11,.12),gr,wl),st); vec3 ed=mix(vec3(1.,.6,.3),vec3(1.,.4,.55),step(.8,hb)); float edge=exp(-pow((f-.06)/(.05+fy),2.)); float dash=mix(step(.4,fract((p.x-p.y)/9.+h11(floor(l))*7.)),.6,smoothstep(.15,.6,fw/9.)); float lit=.25+.75*vnoise(vec2((p.x-p.y)*.022,floor(l)*3.7)); em=mix(em,ed*edge*dash*lit*lit*.95*(1.-.6*smoothstep(.1,.5,fy))+gr*.5+ed*.07*(1.-wl)*lit,st); }
    vec3 l=mix(uAmb[1],uAmb[0],.9)+uMoonCol*1.2+lampLight(vP,N,-R,.2,sp); vec3 col=alb*l+sp*.02; col=mix(col,fogCol(R),fg)+em*(1.-fg*.75)*(1.-.85*uDay)*power(vP); gl_FragColor=vec4(col*(1.-.0*uTun),1.); }`,
  );

/** The wheel's lamps: one disc, every spoke a string of LEDs, new pattern every eight seconds */
const wheelMaterial = () =>
  shader(
    WORLD,
    `${HEAD} uniform float uRot;
  vec3 hue(float h){ vec3 c=clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); return mix(vec3(dot(c,vec3(.3))),c*c*1.25+.02,.93); }
  vec3 show(float n,float r,float a,float t){ float u=r/50.; 
    if(n<.5) return hue(a+u*.35-t*.08)*(.55+.6*step(.4,fract(u*3.-t*.45)));
    if(n<1.5){ float w=fract(u*1.6-t*.3); return hue(.9+floor(u*1.6-t*.3)*.17)*pow(1.-w,1.6)*1.9; }
    if(n<2.5){ float w=fract(a*6.+u*1.5+t*.16); return hue(floor(a*6.+u*1.5+t*.16)/6.+t*.03)*smoothstep(.0,.15,w)*smoothstep(.75,.45,w)*1.7+vec3(.02,.05,.12); }
    if(n<3.5){ float p=.5+.5*cos(a*6.2832*8.+sin(t*.5)*3.); float in1=step(u,.32+.6*p); return in1*mix(vec3(1.,.2,.45),vec3(1.,.72,.25),u)*1.3+(1.-in1)*vec3(.03,.12,.35); }
    if(n<4.5){ float id=floor(a*48.); float len=.25+.75*fract(h11(id+3.)+t*.35); return (exp(-abs(u-len)*9.)*2.6+.25*step(u,len))*mix(vec3(.3,.8,1.),vec3(1.,.4,.8),h11(id)); }
    return mix(vec3(.2,.9,.75),vec3(.35,.3,1.),.5+.5*sin(u*9.-t*1.4+a*12.566))*(.6+.6*sin(u*9.-t*1.4)); }
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec2 q=vO.xy; float r=length(q),a=atan(q.y,q.x)/6.2832; float fw=fwidth(r)+.02; float sp=fract(a*48.+uRot*48./6.2832)-.5; float d=abs(sp)*6.2832*r/48.; float line=1.-smoothstep(.16,.24+fw*.55,d); line*=smoothstep(4.,5.,r)*(1.-smoothstep(47.6,48.4,r)); float dot1=mix(.35+1.5*smoothstep(.5,.2,abs(fract(r/1.5)-.5)),1.,smoothstep(.2,.7,fw/1.5)); 
    float ring=(1.-smoothstep(.2,.35+fw*.5,abs(r-48.8)))+(1.-smoothstep(.12,.25+fw*.5,abs(r-24.)))*.6+(1.-smoothstep(.2,.4+fw*.5,abs(r-5.)))*1.2; float n=floor(uTime/8.),f=smoothstep(.86,1.,fract(uTime/8.)); vec3 c=mix(show(mod(n,6.),r,a,uTime),show(mod(n+1.,6.),r,a,uTime),f); float glow=exp(-r/26.)*.10*smoothstep(50.,44.,r);
    vec3 em=c*(line*dot1*1.5+ring*1.0+smoothstep(50.,30.,r)*.05)+vec3(1.,.7,.6)*glow*.6; em*=1.+uBeat*.55*exp(-abs(r/50.-uBeat*.9)*3.); em*=power(vP); if(r>49.6) em*=0.; gl_FragColor=vec4(em*(1.-fogAmt(length(vP-cameraPosition),vP.y)*.6)*mist(length(vP-cameraPosition)),0.); }`,
    { uRot: { value: 0 } },
    ADD,
  );

/** Foliage: a ball wrapped in painted leaves. leafTile() paints them once per atlas. */
const BALL = new THREE.IcosahedronGeometry(1, 1),
  leafTile = atlas =>
    (atlas.cache.bayLeaf ||= atlas.draw(64, 64, g => {
      const q = rng(12);
      g.fillStyle = '#5a7a58';
      g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 520; i++) {
        const v = q();
        g.fillStyle = v < 0.4 ? '#2c4636' : v < 0.75 ? '#88ac74' : v < 0.93 ? '#c0d894' : '#f4e6c8';
        const x = (q() * 64) | 0,
          y = (q() * 64) | 0;
        g.fillRect(x, y, v < 0.4 ? 3 : 2, v < 0.4 ? 2 : 1);
      }
    }));
function leafy(m, atlas, tone, e, x, y, z, a, b, c) {
  const n = m.u.length,
    r = leafTile(atlas).uv;
  m.set(tone, e, 0, 1.25).geo(BALL, new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion(), V3(a, b, c)));
  for (let i = n; i < m.u.length; i += 2) {
    m.u[i] = lerp(r[0], r[2], ((((m.u[i] * 2) % 1) + 1) % 1) * 0.88 + 0.06);
    m.u[i + 1] = lerp(r[1], r[3], clamp(m.u[i + 1], 0.06, 0.94));
  }
  return m;
}

class Sparks {
  // a merged cloud of light points
  constructor() {
    this.p = [];
    this.c = [];
    this.t = [];
    this.f = [];
    this.i = [];
  }
  add(x, y, z, col, e = 4, size = 0.8, mode = 0, ph = 0) {
    const n = this.p.length / 3;
    if (typeof col === 'string') col = lin(col);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      this.p.push(x, y, z);
      this.c.push(a, b);
      this.t.push(...col);
      this.f.push(e, size, mode, ph);
    }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    return this;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('corner', F(this.c, 2));
    g.setAttribute('tint', F(this.t, 3));
    g.setAttribute('fx', F(this.f, 4));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    g.boundingSphere.radius += 8;
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = 12;
    return m;
  }
}
const I4 = new THREE.Matrix4(),
  Mx = (x, y, z, ry = 0, s = 1) =>
    new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(s, s, s));
const mir = p => p.map(([x, y]) => [-x, y]).reverse();
const SOD = '#ffb163',
  MER = '#cfe8ff',
  RED = '#ff2a1c';

/** Plain windowed block for the middle and far distance: four walls and a roof */
function blk(m, x, y, z, w, h, d, { cw = 5, fh = 4, style = 0, seed = 0.5, bright = 1.2, wall = '#2c2a42', roof = '#14131f' } = {}) {
  const nx = Math.max(1, Math.round(w / cw)),
    nz = Math.max(1, Math.round(d / cw)),
    ny = Math.max(1, Math.round(h / fh)),
    a = x - w / 2,
    b = x + w / 2,
    e = z - d / 2,
    g = z + d / 2,
    t = y + h,
    o = Math.floor(seed * 50);
  m.set(wall, bright, style, 2, seed)
    .quad([a, y, g], [b, y, g], [b, t, g], [a, t, g], [0, 0, nx, ny])
    .quad([b, y, e], [a, y, e], [a, t, e], [b, t, e], [o + 40, 0, o + 40 + nx, ny])
    .quad([a, y, e], [a, y, g], [a, t, g], [a, t, e], [o + 80, 0, o + 80 + nz, ny])
    .quad([b, y, g], [b, y, e], [b, t, e], [b, t, g], [o + 120, 0, o + 120 + nz, ny]);
  return m.set(roof).quad([a, t, g], [b, t, g], [b, t, e], [a, t, e]);
}

function build(ctx) {
  const { path, chunks, glows, group, atlas, mat, glow, addLight } = ctx,
    r = rng(808),
    S = { cam: null };
  const waterM = waterMaterial(),
    sparkM = sparkMaterial(),
    steelM = steelMaterial(),
    groundM = groundMaterial(),
    wheelM = wheelMaterial(),
    sp = new Sparks();
  const P = (s, l, y) => {
      const v = path.pos(s, l, y);
      return [v.x, v.y, v.z];
    },
    put = (m, refl = true, material = mat) => {
      const o = m.isObject3D ? m : m.mesh(material);
      if (refl) o.layers.enable(5);
      group.add(o);
      return o;
    };
  const spark = (s, l, y, ...a) => {
    const v = path.pos(s, l, y);
    sp.add(v.x, v.y, v.z, ...a);
  };
  /** Extrude a cross-section [[lat, y], ...] along the road; clockwise as the driver sees it. prof may be a function of s. */
  const loft = (s0, s1, ds, prof, st, ch = chunks, rect = null) => {
    const n = Math.max(1, Math.round((s1 - s0) / ds)),
      f = typeof prof === 'function' ? prof : () => prof;
    for (let i = 0; i < n; i++) {
      const a = lerp(s0, s1, i / n),
        b = lerp(s0, s1, (i + 1) / n),
        m = ch.at ? ch.at(a + 0.01, 0) : ch,
        p = f(a),
        q = f(b);
      if (ch.at) m.at(I4);
      m.set(...st);
      for (let k = 0; k + 1 < p.length; k++)
        m.quad(P(a, ...p[k]), P(a, ...p[k + 1]), P(b, ...q[k + 1]), P(b, ...q[k]), rect ? rect.uv : undefined);
    }
  };
  const wrap = m => ({ at: () => m.at(I4) }); // loft into one merged mesh
  // nearest place on the road
  const SP = [];
  for (let s = 0; s <= path.len; s += 5) {
    const q = path.at(s);
    SP.push([s, q.x, q.z, Math.cos(q.a), Math.sin(q.a)]);
  }
  const near = (x, z, s0 = 0, s1 = path.len) => {
    let b = 1e18,
      k = 0;
    for (let i = Math.floor(s0 / 5), e = Math.min(SP.length - 1, (s1 / 5) | 0); i <= e; i++) {
      const u = x - SP[i][1],
        v = z - SP[i][2],
        d = u * u + v * v;
      if (d < b) {
        b = d;
        k = i;
      }
    }
    const q = SP[k],
      u = x - q[1],
      v = z - q[2];
    return { s: q[0] + u * q[4] - v * q[3], lat: u * q[3] + v * q[4], d: Math.sqrt(b) };
  };

  // ---------- ground heights ----------
  const hT = (x, z, q = near(x, z, 0, 900)) => {
    const al = q.d,
      top = q.s < PORT1 ? 11 : lerp(-0.9, GY, smooth(PORT1 - 20, PORT1 + 330, q.s));
    let h = lerp(GY, top, 1 - smooth(40, 190, al));
    if (q.s >= PORT1 && q.s < 392 && al > 9.3)
      h = Math.max(h, lerp(lerp(3.2, 10, smooth(10, 26, al)) * (1 - (q.s - PORT1) / 84), GY, smooth(30, 130, al)));
    return h;
  };
  const shore = (x, z) => {
    const vx = 55,
      vz = 305,
      t = clamp(((x - 345) * vx + (z + 1455) * vz) / (vx * vx + vz * vz), 0, 1),
      cove = Math.hypot(x - 345 - vx * t, z + 1455 - vz * t) - 165;
    return Math.min(x + 90, 760 - x, z + 1935, -1352 - z, cove);
  };
  const hO = (x, z, q = near(x, z, 1600)) => {
    const al = q.d,
      D = shore(x, z);
    if (D < 8) return lerp(WY - 3, GY, smooth(-16, 8, D));
    let h = lerp(GY, -0.7, smooth(10, 82, D));
    if (q.s < PORT2) h = Math.max(h, lerp(-0.7, GY, smooth(26, 66, al + Math.max(0, BLV + 14 - q.s) * 1.6)));
    else h = Math.max(h, lerp(11, GY, smooth(38, 130, al)));
    if (q.s > 2196 && q.s < PORT2 && al > 13)
      h = Math.max(h, lerp(lerp(3.6, 10, smooth(14, 28, al)) * (1 - (PORT2 - q.s) / 84), -0.7, smooth(30, 90, al)));
    const w = 1 - smooth(44, 70, Math.hypot(x - WHEEL.x, z - WHEEL.z));
    return lerp(h, WHEEL.y, w);
  };
  const terrain = (x0, x1, z0, z1, st, H, kind, skip) => {
    const m = new Mesher(),
      nx = Math.round((x1 - x0) / st),
      nz = Math.round((z1 - z0) / st),
      g = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * st,
          z = z0 + j * st,
          q = H === hT ? near(x, z, 0, 900) : near(x, z, 1600);
        g.push([x, H(x, z, q), z, skip(x, z, q)]);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = g[(j + 1) * (nx + 1) + i],
          b = g[(j + 1) * (nx + 1) + i + 1],
          c = g[j * (nx + 1) + i + 1],
          d = g[j * (nx + 1) + i];
        if (a[3] || b[3] || c[3] || d[3]) continue;
        m.set('#222', kind((a[0] + b[0]) / 2, (a[2] + d[2]) / 2, (a[1] + b[1] + c[1] + d[1]) / 4)).quad(
          ...[a, b, c, d].map(v => v.slice(0, 3)),
        );
      }
    return m;
  };

  // ---------- Shibaura side ----------
  const land = terrain(
    -160,
    620,
    -625,
    135,
    20,
    hT,
    (x, z, y) => (near(x, z, 0, 900).d < 45 && y > -30 ? 3 : 0),
    (x, z, q) => (q.s > 284 && q.s < 394 && q.d < 62) || (x > 60 && x < 240 && z < -465) || (x > 230 && z < -600 && x < 60),
  );
  land
    .set('#222', 0)
    .quad([-900, GY, 420], [-160, GY, 420], [-160, GY, -625], [-900, GY, -625])
    .quad([-160, GY, 420], [620, GY, 420], [620, GY, 135], [-160, GY, 135])
    .quad([-900, GY, -625], [-280, GY, -625], [-280, GY, -1500], [-900, GY, -1500]);
  const banks = (m, s0, s1, H, inner) => {
    const L = [inner, 15, 21, 28, 42, 72];
    for (let s = s0; s < s1; s += 6)
      for (const sd of [-1, 1])
        for (let k = 0; k + 1 < L.length; k++) {
          const v = (ss, l) => {
              const o = path.pos(ss, sd * l, 0),
                q = { s: ss, lat: sd * l, d: Math.max(9.4, l) };
              return [o.x, H(o.x, o.z, q), o.z];
            },
            a = v(s, L[k]),
            b = v(s, L[k + 1]),
            c = v(s + 6, L[k + 1]),
            d = v(s + 6, L[k]);
          m.set('#222', 3);
          sd > 0 ? m.quad(a, b, c, d) : m.quad(b, a, d, c);
        }
  };
  banks(land, PORT1, 396, hT, 9.4);
  for (let s = PORT1; s < 392; s += 12)
    land
      .set('#222', 3)
      .quad(
        P(s, -9.6, hT(0, 0, { s, d: 0 })),
        P(s, 9.6, hT(0, 0, { s, d: 0 })),
        P(s + 12, 9.6, hT(0, 0, { s: s + 12, d: 0 })),
        P(s + 12, -9.6, hT(0, 0, { s: s + 12, d: 0 })),
      );
  put(land, false, groundM);

  const quays = new Mesher(),
    quay = (x0, z0, x1, z1, lamps = 26) => {
      const dx = x1 - x0,
        dz = z1 - z0,
        L = Math.hypot(dx, dz),
        n = Math.ceil(L / lamps);
      quays.set('#5b5662', 0.05).box((x0 + x1) / 2, WY - 1, (z0 + z1) / 2, Math.abs(dx) + 2.4, 4.6, Math.abs(dz) + 2.4);
      quays.set('#e8a030', 0.5);
      for (let i = 0; i <= n; i++) {
        const x = lerp(x0, x1, i / n),
          z = lerp(z0, z1, i / n);
        quays.set('#3a3846').box(x, GY, z, 0.4, 9, 0.4);
        sp.add(x, GY + 9.2, z, i % 5 ? SOD : MER, 6, 1.5, 1, r());
      }
    };
  quay(620, -625, 620, 420);
  quay(240, -625, 620, -625);
  quay(-280, -625, 60, -625);
  quay(60, -625, 60, -465);
  quay(60, -465, 240, -465);
  quay(240, -465, 240, -625);
  quay(-280, -1500, -280, -625);
  quay(-900, -1500, -280, -1500);

  // Blocks of city laid out on the same 60 m grid as the painted streets
  const beacon = (x, y, z) => sp.add(x, y, z, RED, 7, 1.7, 2, r()),
    walls = ['#2c2a42', '#352c40', '#27304a', '#3c3440', '#22263c'];
  const city = (x0, x1, z0, z1, rule, m = new Mesher()) => {
    for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60)
      for (let z = Math.floor(z0 / 60) * 60; z < z1; z += 60) {
        const nx = r() < 0.55 ? 2 : 1,
          nz = r() < 0.55 ? 2 : 1;
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const w = 50 / nx - 4 - r() * 5,
              d = 50 / nz - 4 - r() * 5,
              cx = x + 10 + (50 * (i + 0.5)) / nx,
              cz = z + 10 + (50 * (j + 0.5)) / nz;
            if (cx < x0 || cx > x1 || cz < z0 || cz > z1) continue;
            const q = rule(cx, cz, w, d);
            if (!q) continue;
            const [y, h, cw = 5] = q,
              seed = r(),
              style = pick(r, [0, 0, 1, 2, 3, 4, 1]);
            blk(m, cx, y, cz, w, h, d, { cw, fh: cw * 0.85, style, seed, bright: 1.1 + r() * 0.9, wall: pick(r, walls) });
            if (r() < 0.6) {
              const w2 = w * (0.3 + r() * 0.3),
                h2 = 3 + r() * 7;
              blk(m, cx, y + h, cz, w2, h2, d * 0.45, { seed: r(), bright: 0.5, wall: '#232136' });
              if (h > 85) beacon(cx, y + h + h2 + 1, cz);
            }
            if (h > 85) {
              beacon(cx - w / 2, y + h, cz + d / 2);
              beacon(cx + w / 2, y + h, cz - d / 2);
            }
            if (r() < 0.16 && h > 30) {
              const c = pick(r, ['#ff3d6e', '#38e0d0', '#ffb040', '#7a6cff', '#ff5a3c']),
                e = r() < 0.5;
              m.set(c, 2.4).box(cx, y + h + 1, cz + (e ? d / 2 : 0), w * 0.7, 3.4, 0.8, '');
            }
          }
      }
    return m;
  };
  const lowZone = (x, z) => x > 118 && z < -195;
  const tokyo = city(-900, 612, -615, 420, (x, z, w, d) => {
    if (x > 40 && x < 260 && z < -445) return 0;
    const q = near(x, z, 0, 900),
      h = hT(x, z, q);
    if (q.s > 294 && q.d < 34) return 0;
    if (q.s <= 300 && q.d < 34) return r() < 0.75 ? [10, 9 + r() * 26, 3.4] : 0;
    if (q.s < 420 && q.d < 80) return [h - 4, q.s < 330 && q.s > 0 ? 12 + r() * 22 : 10 + r() * 12, 3.4];
    if (lowZone(x, z)) return 0;
    const far = Math.hypot(x - 260, z + 700);
    if (x < -500 && r() < 0.3) return 0;
    return [h - 3, (z > 60 ? 45 : 32) + r() * r() * 150 + (r() < 0.12 ? 45 : 0), clamp(far * 0.006, 3.6, 7)];
  });
  put(tokyo);
  const west = city(-890, -290, -1490, -640, (x, z) => {
    const t = Math.hypot(x - TOWER.x, z - TOWER.z);
    if (t < 62) return 0;
    const edge = -280 - x;
    if (r() < 0.1) return 0;
    return [GY, edge < 70 ? 18 + r() * 42 : t < 190 ? 28 + r() * 45 : 45 + r() * r() * 150, 5.4];
  });
  put(west);

  // Orange lattice tower across the water
  {
    const m = new Mesher().at(Mx(TOWER.x, GY, TOWER.z, 0.5)),
      H = 214,
      hw = y => {
        const u = y / H;
        return u < 0.36 ? lerp(39, 13.5, Math.pow(u / 0.36, 0.72)) : lerp(13.5, 1.6, Math.pow((u - 0.36) / 0.64, 0.8));
      },
      lv = [0, 16, 31, 45, 58, 70, 80, 92, 104, 116, 128, 140, 152, 164, 176];
    for (let i = 0; i + 1 < lv.length; i++) {
      const y0 = lv[i],
        y1 = lv[i + 1],
        a = hw(y0),
        b = hw(y1),
        t = lerp(2.4, 0.9, i / 14);
      m.set(i % 4 === 3 ? '#fff0dc' : '#ff6418', i < 5 ? 1.5 : 1.25);
      for (const [p, q] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ]) {
        const [p2, q2] = [q, -p];
        m.bar([p * a, y0, q * a], [p * b, y1, q * b], t);
        m.bar([p * b, y1, q * b], [p2 * b, y1, q2 * b], t * 0.7);
        m.bar([p * a, y0, q * a], [p2 * b, y1, q2 * b], t * 0.55).bar([p2 * a, y0, q2 * a], [p * b, y1, q * b], t * 0.55);
      }
    }
    m.set('#fff2dc', 1.5).box(0, 84, 0, 34, 8, 34, '');
    m.set('#ffd9a0', 2.6).box(0, 86, 0, 34.6, 2.6, 34.6, 'td').set('#ff7a28', 1.6).box(0, 80, 0, 28, 4, 28, '');
    m.set('#fff2dc', 1.5)
      .cyl(0, 150, 0, 7, 8, 7, 10)
      .set('#ff6418', 1.4)
      .cyl(0, 176, 0, 1.5, 0.7, H - 176, 6);
    m.set('#6a4a3a', 0.3).box(0, 0, 0, 44, 13, 34);
    put(m);
    const q = V3();
    for (const [y, e] of [
      [H + 1, 9],
      [152, 6],
    ]) {
      q.set(0, y, 0).applyMatrix4(Mx(TOWER.x, GY, TOWER.z));
      sp.add(q.x, q.y, q.z, RED, e, 3, 2, 0);
    }
    sp.add(TOWER.x, GY + 70, TOWER.z, '#ff7a28', 0.5, 170, 0, 0);
  }

  // Harbour: sheds, gas holders, berthed ships
  const yard = new Mesher(),
    shed = (x, z, w, d, h, ry, c) => {
      const y = hT(x, z) - 1;
      yard.at(Mx(x, y, z, ry));
      yard.set(c, 0.1).box(0, 0, 0, w, h, d, 'td');
      const k = 4.2;
      yard
        .set('#5c6480', 0.14, 0.25)
        .quad([-w / 2 - 0.6, h, d / 2 + 0.6], [w / 2 + 0.6, h, d / 2 + 0.6], [w / 2 + 0.6, h + k, 0], [-w / 2 - 0.6, h + k, 0])
        .quad([w / 2 + 0.6, h, -d / 2 - 0.6], [-w / 2 - 0.6, h, -d / 2 - 0.6], [-w / 2 - 0.6, h + k, 0], [w / 2 + 0.6, h + k, 0]);
      for (const e of [-1, 1]) {
        yard.set(c, 0.1);
        e > 0
          ? yard.tri([w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + k, 0])
          : yard.tri([-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + k, 0]);
      }
      for (let i = -w / 2 + 7; i < w / 2 - 4; i += 11) {
        const on = r() < 0.55;
        yard.set(on ? '#ffc070' : '#3a3a4c', on ? 1.2 : 0.1).box(i, 0.3, d / 2 + 0.05, 6, 5, 0.1);
        yard.set('#20202c').box(i, 5.4, d / 2 + 1, 7, 0.3, 2, '');
        yard.set('#8890a8', 0.2).box(i, h + 2, d * 0.22, 2.4, 2.2, 2.4);
        if (r() < 0.6) {
          const q = V3(i, 6.4, d / 2 + 1.6).applyMatrix4(yard.M);
          sp.add(q.x, q.y, q.z, SOD, 5, 1.1, 1, r());
        }
      }
      yard.at(I4);
    };
  for (const [x, z, w, d, h, ry] of [
    [300, -300, 70, 30, 12, 0.2],
    [215, -300, 60, 34, 13, 0],
    [290, -350, 64, 28, 11, 0.1],
    [165, -390, 58, 30, 14, 0],
    [255, -420, 74, 34, 12, 0],
    [345, -400, 60, 30, 12, 1.5],
    [310, -505, 58, 30, 12, 1.55],
    [360, -520, 54, 26, 10, 1.55],
    [285, -585, 70, 26, 11, 0],
    [500, -300, 26, 62, 12, 0],
    [540, -210, 34, 72, 13, 0],
    [500, -400, 26, 70, 12, 0],
    [560, -330, 40, 80, 14, 0],
    [555, -450, 44, 70, 12, 0],
    [500, -520, 28, 60, 11, 0],
    [560, -560, 60, 34, 12, 0],
    [480, -150, 60, 32, 12, 0.3],
    [560, -90, 50, 50, 16, 0],
    [170, -245, 48, 22, 10, 0],
  ])
    shed(x, z, w, d, h, ry, pick(r, ['#8a5a50', '#4f6a80', '#7a7280', '#6b7a60', '#85684a']));
  for (const [x, z] of [
    [150, -440],
    [118, -330],
    [128, -300],
  ]) {
    const y = GY;
    yard.set('#9fb0b8', 0.16, 0.2).cyl(x, y, z, 13, 13, 17, 18);
    for (let k = 0; k < 4; k++) yard.set('#d8e0e0', 0.3).cyl(x, y + 3 + k * 4, z, 13.2, 13.2, 0.5, 18, false);
    beacon(x, y + 19, z);
  }
  const hull = (m, L, W, H, c, e = 0.12, deck = '#4a4040') => {
    const g = [];
    for (const [y, k] of [
      [-1.5, 0.82],
      [H * 0.5, 0.95],
      [H, 1],
    ]) {
      const row = [];
      for (let i = 0; i < 18; i++) {
        const u = (i / 17) * 2,
          side = u < 1 ? -1 : 1,
          t = u < 1 ? u : 2 - u,
          x = (W / 2) * k * Math.pow(Math.sin(Math.min(1, t * 1.5 + 0.12) * 1.5708), 0.55) * side;
        row.push([
          t > 0.99 ? 0 : x * (t < 0.02 ? 0.86 : 1) * (t > 0.66 ? 1 - Math.pow((t - 0.66) / 0.34, 2) : 1),
          y + (t > 0.7 ? (t - 0.7) * H * 0.55 : 0) * (y > 0 ? 1 : 0),
          L / 2 - t * L * (y < H ? 0.97 : 1.02),
        ]);
      }
      g.push(row);
    }
    m.set(c, e, 0.15).surface(g, true);
    const top = g[2];
    m.set(deck, 0.1);
    for (let i = 0; i < 8; i++) m.quad(top[i], top[17 - i], top[16 - i], top[i + 1]);
    return m;
  };
  const boxes = ['#b5443a', '#3a72a8', '#c98a35', '#4a8a6a', '#8a8f98', '#a83a5c', '#4858a0', '#c8c0b0'];
  const freighter = (x, z, ry, L, c, load = 1) => {
    yard.at(Mx(x, WY, z, ry));
    hull(yard, L, L * 0.16, 9, c);
    yard.set('#d8d4cc', 0.3).box(0, 9, L * 0.36, L * 0.13, 13, 9, '');
    for (let i = 0; i < 4; i++) yard.set('#ffd9a0', 1.6).box(0, 11 + i * 3, L * 0.36, L * 0.131, 1.1, 9.1, 'td');
    yard.set('#c04030', 0.5).cyl(0, 22, L * 0.4, 2.2, 1.8, 5, 8);
    yard.set('#c8ccd8', 0.25).box(0, 9, -L * 0.4, 0.6, 13, 0.6);
    if (load)
      for (let i = -L * 0.33; i < L * 0.26; i += 6.6)
        for (let k = -2; k <= 2; k++)
          for (let j = 0; j < 3; j++)
            if (r() < 0.85 - j * 0.22) yard.set(pick(r, boxes), 0.22).box(k * 2.7, 9 + j * 2.7, i, 2.5, 2.6, 6.1);
            else break;
    for (const [a, b, d, col] of [
      [0, 24, L * 0.36, '#fff2d8'],
      [0, 23, -L * 0.4, '#fff2d8'],
      [L * 0.07, 12, 0, SOD],
      [-L * 0.07, 12, 0, SOD],
      [L * 0.07, 12, -L * 0.25, SOD],
    ]) {
      const q = V3(a, b, d).applyMatrix4(yard.M);
      sp.add(q.x, q.y, q.z, col, 6, 1.5, 0, 0);
    }
    yard.at(I4);
  };
  freighter(643, -330, 0, 130, '#2c3c68');
  freighter(642, -140, Math.PI, 96, '#7a2c30', 0);
  freighter(642, -500, 0, 90, '#28584c');
  freighter(150, -640, Math.PI / 2, 100, '#7a3430');
  freighter(222, -545, 0, 84, '#33405c', 0);
  freighter(80, -545, 0, 76, '#5c3040', 0);

  // Gantry cranes: the giraffes
  const crane = (x, z, ry, up) => {
    yard.at(Mx(x, GY, z, ry));
    const R = lin('#ff3b22'),
      W = lin('#ffe9dc'),
      n = [0, 0],
      c = (k, e = 0.42) => yard.set(k % 2 ? W : R, e);
    for (const a of [-9, 9]) {
      for (const b of [-13, 13]) {
        c(0).bar([a, 0, b], [a * 0.86, 40, b], 1.7);
        c(1).bar([a * 0.955, 12, b], [a * 0.93, 19, b], 1.9);
      }
      c(0)
        .bar([a, 13, -13], [a, 13, 13], 1.4)
        .bar([a * 0.86, 39, -13], [a * 0.86, 39, 13], 1.5)
        .bar([a, 13, -13], [a * 0.86, 39, 13], 0.8);
    }
    for (const b of [-13, 13]) c(0).bar([-9, 13, b], [9, 13, b], 1.4).bar([-8, 39, b], [8, 39, b], 1.6);
    const seg = (p, q, k, w) => {
      for (let i = 0; i < k; i++) {
        const f = t => p.map((v, j) => lerp(v, q[j], t));
        c(i).bar(f(i / k), f((i + 1) / k), w);
      }
    };
    const tip = up ? [0, 88, -34] : [0, 42, -62];
    for (const a of [-3, 3]) {
      seg([a, 41, 26], [a, 41, -14], 5, 1.6);
      seg([a, 41, -14], [a, tip[1], tip[2]], 7, 1.4);
    }
    for (let i = 1; i < 7; i++)
      c(1, 0.3).bar([-3, lerp(41, tip[1], i / 7), lerp(-14, tip[2], i / 7)], [3, lerp(41, tip[1], i / 7), lerp(-14, tip[2], i / 7)], 0.8);
    c(1)
      .bar([-6, 40, -10], [0, 66, -8], 1.2)
      .bar([6, 40, -10], [0, 66, -8], 1.2)
      .bar([-6, 40, 8], [0, 66, -8], 0.9)
      .bar([6, 40, 8], [0, 66, -8], 0.9);
    c(1, 0.25)
      .bar([0, 66, -8], [0, lerp(41, tip[1], 0.75), lerp(-14, tip[2], 0.75)], 0.5)
      .bar([0, 66, -8], [0, 41, 24], 0.5);
    yard.set('#4a5470', 0.25).box(0, 42, 16, 7, 5, 9, '');
    yard.set('#ffdca0', 2).box(3.6, 36.4, -8, 2.6, 2.6, 3, '');
    for (const [a, b, d, col, e, mo] of [
      [0, 67, -8, RED, 8, 2],
      [0, tip[1] + 1, tip[2], RED, 8, 2],
      [-5, 38, -13, MER, 7, 0],
      [5, 38, -13, MER, 7, 0],
      [0, 38, 14, SOD, 7, 0],
      [0, 12, 0, SOD, 6, 0],
      [0, lerp(41, tip[1], 0.5), lerp(-14, tip[2], 0.5), MER, 5, 0],
    ]) {
      const q = V3(a, b, d).applyMatrix4(yard.M);
      sp.add(q.x, q.y, q.z, col, e, 1.6, mo, r());
    }
    yard.at(I4);
  };
  crane(607, -400, -Math.PI / 2, 1);
  crane(607, -300, -Math.PI / 2, 0);
  crane(607, -560, -Math.PI / 2, 1);

  // Container terminal south-east of the bridge
  const port = new Mesher();
  {
    const G2 = new Mesher();
    G2.set('#222', 1)
      .quad([640, GY, -1000], [1060, GY, -1000], [1060, GY, -1310], [640, GY, -1310])
      .quad([1100, GY, -430], [1560, GY, -430], [1560, GY, -880], [1100, GY, -880]);
    put(G2, false, groundM);
    quay(640, -1310, 640, -1000, 30);
    quay(640, -1000, 1060, -1000, 30);
    quay(1100, -880, 1100, -430, 34);
    quay(640, -1310, 1060, -1310, 40);
    quay(1100, -430, 1560, -430, 40);
    for (let x = 690; x < 1040; x += 34)
      for (let z = -1290; z < -1020; z += 7.4) {
        if (((z / 7.4) | 0) % 7 === 0) continue;
        const n = (r() * 5) | 0;
        for (let j = 0; j < n; j++) port.set(pick(r, boxes), 0.3).box(x, GY + j * 2.7, z, 24, 2.6, 6.2);
      }
    for (let z = -1290; z < -1000; z += 48) crane(653, z, -Math.PI / 2, r() < 0.72);
    for (let x = 720; x < 1060; x += 62) crane(x, -1013, Math.PI, r() < 0.6);
  }
  put(yard);
  put(quays);
  // Works on the far shore: tanks, pipework, flare
  {
    const m = port,
      y = GY;
    for (let i = 0; i < 9; i++) {
      const x = 1130 + (i % 3) * 46,
        z = -850 + ((i / 3) | 0) * 48;
      m.set('#aab4c0', 0.16).cyl(x, y, z, 17, 17, 14, 16);
      m.set('#ffd090', 0.8).cyl(x, y + 12.6, z, 17.3, 17.3, 0.7, 16, false);
      sp.add(x, y + 17, z, SOD, 6, 1.8, 1, r());
    }
    for (let i = 0; i < 15; i++) {
      const x = 1120 + r() * 240,
        z = -690 + r() * 230,
        h = 22 + r() * 55,
        w = 2 + r() * 4;
      m.set(pick(r, ['#9aa0b0', '#b89a88', '#8890a8']), 0.22).cyl(x, y, z, w, w * 0.85, h, 9);
      for (let k = 8; k < h; k += 8) {
        m.set('#d0c8c0', 0.3).cyl(x, y + k, z, w + 1.4, w + 1.4, 0.7, 9);
        sp.add(x + (k % 16 ? w + 1.5 : -w - 1.5), y + k + 2, z, r() < 0.8 ? '#ffd9a0' : '#9affd0', 6, 1.5, 1, r());
      }
    }
    for (let i = 0; i < 26; i++) {
      const x = 1115 + r() * 260,
        z = -700 + r() * 240,
        L = 20 + r() * 50,
        h = 6 + r() * 22;
      m.set('#7c7888', 0.2)
        .bar([x, y + h, z], r() < 0.5 ? [x + L, y + h, z] : [x, y + h, z + L], 1.3)
        .bar([x, y, z], [x, y + h, z], 0.8);
    }
    for (const [x, z, h] of [
      [1190, -640, 118],
      [1290, -540, 92],
      [1330, -760, 100],
    ]) {
      m.set('#d8d0d0', 0.3);
      for (let k = 0; k < 6; k++)
        m.set(k % 2 ? '#ff4a30' : '#efe6e0', 0.4).cyl(x, y + (h * k) / 6, z, 3.4 - k * 0.3, 3.1 - k * 0.3, h / 6, 8, false);
      beacon(x, y + h + 1, z);
      sp.add(x, y + h * 0.6, z + 3, MER, 6, 1.6, 3, r());
    }
    m.set('#8a8890', 0.2)
      .bar([1150, y, -570], [1150, y + 82, -570], 2)
      .bar([1140, y, -560], [1150, y + 78, -570], 0.8)
      .bar([1160, y, -560], [1150, y + 78, -570], 0.8);
    sp.add(1150, y + 82, -570, '#ff8030', 5, 24, 5, 0.3);
    sp.add(1150, y + 94, -570, '#ff7020', 0.5, 90, 0, 0);
  }

  // The rest of the shore, all the way round the horizon
  {
    const m = new Mesher(),
      G3 = [270, -950];
    for (let i = 0; i < 230; i++) {
      const a = (i / 230) * Math.PI * 2,
        moon = Math.abs(((((a * 57.3 + 180 + 40) % 360) + 360) % 360) - 180) < 26,
        sea = a > 1.9 && a < 2.6;
      for (let k = 0; k < 2; k++) {
        const R = 1720 + k * 230 + r() * 160,
          x = G3[0] + Math.sin(a) * R,
          z = G3[1] - Math.cos(a) * R,
          w = 30 + r() * 46,
          h = sea ? 8 + r() * 16 : moon ? 12 + r() * 34 + k * 14 : 24 + r() * r() * 150 + k * 25;
        m.at(Mx(x, GY - 1, z, -a));
        blk(m, 0, 0, 0, w, h, 30, {
          cw: 9.5,
          fh: 7.5,
          style: pick(r, [0, 1, 0, 3]),
          seed: r(),
          bright: 1.7,
          wall: '#20203a',
          roof: '#16162a',
        });
        if (h > 90) beacon(x, GY + h + 2, z);
      }
      const R = 1690,
        x = G3[0] + Math.sin(a) * R,
        z = G3[1] - Math.cos(a) * R;
      m.at(Mx(x, WY, z, -a))
        .set('#191a30')
        .box(0, 0, 0, 50, 6, 40);
      for (let k = 0; k < 2; k++) {
        const q = a + (k + r()) * 0.013;
        sp.add(
          G3[0] + Math.sin(q) * 1660,
          GY + 4 + r() * 5,
          G3[1] - Math.cos(q) * 1660,
          pick(r, [SOD, SOD, MER, '#ffd9a0', '#7affd8']),
          7,
          2.4,
          1,
          r(),
        );
      }
    }
    m.at(I4);
    put(m);
  }

  // ---------- Odaiba ----------
  const isle = terrain(
    -90,
    774,
    -1935,
    -1341,
    18,
    hO,
    (x, z, y) => {
      const d = shore(x, z);
      return y < GY + 6 && d < 60 ? 2 : y > 1 ? 3 : near(x, z, 1600).d < 40 || d < 90 ? 4 : 0;
    },
    (x, z, q) => shore(x, z) < -36 || (q.s > 2188 && q.s < 2298 && q.d < 60),
  );
  banks(isle, 2184, PORT2, hO, 13);
  put(isle, false, groundM);
  const oda = new Mesher();
  city(
    -60,
    740,
    -1900,
    -1360,
    (x, z, w, d) => {
      const q = near(x, z, 1600),
        D = shore(x, z),
        h = hO(x, z, q);
      if (D < 50 || h < -14) return 0;
      if (Math.hypot(x - WHEEL.x, z - WHEEL.z) < 95 || Math.hypot(x - HQ.x, z - HQ.z) < 105) return 0;
      if (q.s > PORT2 + 4) return q.d < 40 ? (r() < 0.8 ? [10, 12 + r() * 38, 3.4] : 0) : [h - 3, 22 + r() * 60, 3.6];
      if (q.d < 56) return 0;
      if (q.lat < 0 && q.s < 2235) return x < 60 && z < -1740 && z > -1860 ? [h - 2, 14 + r() * 24, 3.6] : 0;
      return [h - 3, 24 + r() * r() * 90, 3.8];
    },
    oda,
  );

  // Broadcasting house: two blocks, sky corridors, a lattice and the sphere
  const hqM = Mx(HQ.x, -1.5, HQ.z, 0.42);
  {
    const m = oda.at(hqM),
      st = (e = 0.5) => m.set('#cfd8ea', e, 0.2);
    m.building(-46, 0, 0, 30, 84, 26, { wall: '#5a6480', style: 1, seed: 0.31, bright: 1.5, cw: 3.4, fh: 4 });
    m.building(48, 0, 0, 26, 74, 26, { wall: '#5a6480', style: 1, seed: 0.77, bright: 1.4, cw: 3.4, fh: 4 });
    m.building(0, 0, 0, 122, 13, 30, { wall: '#4a5270', style: 1, seed: 0.12, bright: 1.1 });
    for (const y of [30, 48, 66]) {
      m.building(1, y, 0, 66, 5, 9, { wall: '#76809c', style: 1, seed: y / 99, bright: 2, cw: 3, fh: 5 });
      st(0.7).box(1, y - 0.8, 0, 68, 0.8, 10, '');
    }
    for (let x = -28; x <= 34; x += 10.4)
      for (const z of [-7, 7]) {
        st(0.55).box(x, 13, z, 1.1, 66, 1.1);
      }
    for (const z of [-7, 7]) for (const y of [21, 39.5, 57.5, 76]) st(0.55).box(3, y, z, 72, 1, 1, '');
    for (let x = -28; x < 34; x += 10.4)
      for (const [y0, y1] of [
        [13, 30],
        [35, 48],
        [53, 66],
      ])
        st(0.3)
          .bar([x, y0, 7], [x + 10.4, y1, 7], 0.55)
          .bar([x + 10.4, y0, 7], [x, y1, 7], 0.55);
    m.set('#ff4a7c', 3.2)
      .box(0, 13.2, 15.2, 122, 0.6, 0.4, '')
      .set('#7ae8ff', 2.6)
      .box(-46, 84.8, 0, 31, 0.7, 27, 'td')
      .box(48, 74.8, 0, 27, 0.7, 27, 'td');
    st(0.5).box(-46, 84, 0, 1, 26, 1).box(-52, 84, 4, 0.6, 15, 0.6);
    const tv = atlas.sign('湾岸放送', { fg: '#fff4e0', bg: '#c22a48', size: 26, pad: 7, sub: 'BAY TELEVISION', subSize: 12 }),
      scr = atlas.draw(96, 54, g => {
        const q = g.createLinearGradient(0, 0, 0, 54);
        q.addColorStop(0, '#3a2a8a');
        q.addColorStop(0.55, '#e0588a');
        q.addColorStop(1, '#ffb060');
        g.fillStyle = q;
        g.fillRect(0, 0, 96, 54);
        g.fillStyle = '#ffe6a0';
        g.beginPath();
        g.arc(66, 28, 11, 0, 7);
        g.fill();
        g.fillStyle = '#1a1440';
        g.fillRect(0, 38, 96, 16);
        g.fillStyle = '#ff9a8a';
        for (let i = 0; i < 9; i++) g.fillRect(50 + ((i * 7) % 28), 39 + i * 1.7, 14 - i, 1);
        atlas.constructor.text(g, '深夜の海', 6, 5, '#fff', 16);
      });
    m.set('#fff', 1.7, 0, 1).sign(tv, -46, 62, 13.3, 26).sign(scr, 48, 34, 13.3, 23);
    m.at(I4);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(16.5, 4));
    const bm = new Mesher().set('#cdd6e4', 0.3, 0.8, 1).geo(ball.geometry);
    const o = put(bm, true, steelM);
    o.applyMatrix4(hqM.clone().multiply(new THREE.Matrix4().makeTranslation(14, 59, 0)));
    const q = V3(-46, 111, 0).applyMatrix4(hqM);
    beacon(q.x, q.y, q.z);
    for (const [x, y] of [
      [-60, 85],
      [60, 75],
      [35, 78],
      [-28, 78],
    ]) {
      q.set(x, y, 13).applyMatrix4(hqM);
      beacon(q.x, q.y, q.z);
    }
  }

  // Gardens between the road and the water: trees, path lamps, a car park, kiosks
  {
    const tones = ['#4a9a6a', '#5cae62', '#84b04c', '#c08a50', '#d87a8a'];
    for (let i = 0, n = 0; i < 900 && n < 210; i++) {
      const x = -80 + r() * 480,
        z = -1925 + r() * 545,
        D = shore(x, z);
      if (D < 26) continue;
      const q = near(x, z, 1600),
        w = Math.hypot(x - WHEEL.x, z - WHEEL.z);
      if (
        q.s < 1715 ||
        q.s > PORT2 + 60 ||
        q.d < (q.lat < 0 ? 52 : 27) ||
        (q.lat > 0 && q.s > 2020) ||
        w < 52 ||
        (Math.abs(x - HQ.x) < 78 && Math.abs(z - HQ.z) < 46)
      )
        continue;
      const c = [((x % 60) + 60) % 60, ((z % 60) + 60) % 60];
      if (c[0] < 12 || c[1] < 12) continue;
      n++;
      const y = hO(x, z, q) - 0.3,
        k = 2.4 + r() * 2,
        m = oda;
      m.at(Mx(x, y, z, r() * 6));
      if (i % 9 === 0) {
        m.set('#4a3a4a', 0.2).box(0, 0, 0, 9, 4, 6);
        m.set('#ffd9a0', 1.7)
          .box(0, 1.2, 0, 9.1, 1.5, 6.1, 'td')
          .set(pick(r, ['#ff5a8a', '#5ae0ff', '#ffc84a']), 3)
          .box(0, 4, 0, 9.4, 0.4, 6.4, '');
      } else {
        m.set('#4a3a30', 0.12).cyl(0, 0, 0, 0.3, 0.22, k, 5, false);
        const e = i % 4 ? 0.3 : 0.85,
          c2 = pick(r, tones);
        leafy(m, atlas, c2, e, 0, k + 1.1, 0, k * 0.8, k * 0.75, k * 0.8);
        leafy(m, atlas, c2, e * 0.8, k * 0.5, k + 0.3, k * 0.3, k * 0.55, k * 0.5, k * 0.55);
      }
      if (i % 3 === 0) sp.add(x + 4, y + 4.6, z + 2, i % 2 ? SOD : '#ffe6c0', 6, 0.9, 1, r());
    }
    oda.at(I4);
    for (let i = 0; i < 60; i++) {
      const x = 72 - (i % 12) * 3.1,
        z = -1692 - ((i / 12) | 0) * 9.4;
      if (r() < 0.25 || near(x, z, 1600).d < 50) continue;
      oda
        .set(pick(r, ['#c8ccd6', '#8a2c34', '#2c4a7a', '#d8b060', '#30323e', '#e8e4dc']), 0.16, 0.5)
        .box(x, hO(x, z), z, 1.8, 0.9, 4.3)
        .box(x, hO(x, z) + 0.9, z + 0.2, 1.5, 0.55, 2.1);
    }
  }

  // Statue on the beach, torch raised
  {
    const x = 268,
      z = -1622,
      y = hO(x, z) + 1;
    const m = oda.at(Mx(x, y, z, 0.6)),
      g = (e = 0.5) => m.set('#8fd8b8', e);
    m.set('#a89a90', 0.3).box(0, -4, 0, 9, 10, 9).box(0, 6, 0, 6.4, 5, 6.4);
    g(0.42).cyl(0, 11, 0, 2.3, 1.5, 9, 9).cyl(0, 19.6, 0, 1.5, 1, 3.4, 8);
    g(0.6).cyl(0, 23, 0, 0.8, 0.7, 1.7, 7);
    for (let i = -3; i <= 3; i++) g(0.7).bar([0, 24.4, 0], [Math.sin(i * 0.5) * 2, 24.6 + Math.cos(i * 0.5) * 1.7, 0.3], 0.24);
    g(0.55).bar([1.2, 22, 0], [2.4, 27.8, 0.3], 0.8).bar([-1.1, 21, 0.3], [-1.4, 17.6, 1.6], 0.9);
    m.set('#c8e8d0', 0.6).box(-1.4, 16.8, 1.8, 1.5, 2.4, 0.5, '');
    m.set('#ffd070', 3).cyl(2.4, 27.9, 0.3, 0.5, 0.9, 1.2, 7);
    m.at(I4);
    const q = V3(2.4, 30, 0.3).applyMatrix4(Mx(x, y, z, 0.6));
    sp.add(q.x, q.y, q.z, '#ffb850', 6, 3, 1, 0);
  }
  put(oda);

  // ---------- the ferris wheel ----------
  const W = new THREE.Group();
  W.position.set(WHEEL.x, WHEEL.hub, WHEEL.z);
  W.rotation.y = 0.22;
  group.add(W);
  const WR = WHEEL.r,
    spin = new Mesher();
  {
    const st = e => spin.set('#cdd4f0', e, 0.2),
      N = 48;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832,
        b = ((i + 1) / N) * 6.2832,
        c = (q, rr, z) => [Math.cos(q) * rr, Math.sin(q) * rr, z];
      for (const z of [-2.6, 2.6]) {
        st(0.13).bar(c(a, WR, z), c(b, WR, z), 0.55);
        st(0.1)
          .bar(c(a, WR - 4, z), c(b, WR - 4, z), 0.4)
          .bar(c(a, WR - 4, z), c(b, WR, z), 0.3);
        if (i % 2 === 0) st(0.07).bar(c(a, 4, z * 1.6), c(a, WR - 4, z), 0.26);
      }
      st(0.1).bar(c(a, WR, -2.6), c(a, WR, 2.6), 0.35);
    }
    const sm = put(spin);
    W.add(sm);
    S.spin = sm;
    const leg = new Mesher(),
      base = WHEEL.y - WHEEL.hub;
    for (const z of [-1, 1])
      for (const x of [-1, 1]) {
        leg.set('#d8dcf4', 0.2, 0.2).bar([x * 25, base, z * 15], [x * 1.2, 0, z * 6.4], 2.2, 8);
        leg.set('#d8dcf4', 0.15).bar([x * 14.5, base * 0.56, z * 11], [-x * 14.5, base * 0.56, z * 11], 0.9);
      }
    leg
      .set('#fff0d8', 0.5)
      .push(new THREE.Matrix4().makeRotationX(Math.PI / 2))
      .cyl(0, -7.4, 0, 3.6, 3.6, 14.8, 16)
      .pop();
    leg
      .set('#ffcf90', 1.4)
      .push(new THREE.Matrix4().makeRotationX(Math.PI / 2))
      .cyl(0, 7.4, 0, 2.6, 2.6, 0.5, 16)
      .pop();
    leg.building(0, base, 0, 46, 9, 26, { wall: '#7a4a68', style: 2, seed: 0.4, bright: 2 });
    leg.set('#ff5a9a', 4).box(0, base + 9.4, 13.4, 46, 0.6, 0.5, '');
    leg
      .set('#fff', 2.6, 0, 1)
      .sign(atlas.sign('大観覧車', { fg: '#ffe9a8', bg: '#5a1848', size: 24, sub: 'PALETTE WHEEL', subSize: 11 }), 0, base + 10, 13.6, 22);
    for (let i = 0; i < 9; i++) {
      leg.set(['#ff6a8a', '#ffd060', '#6affd0', '#8aa0ff'][i % 4], 1.6).box(-40 + i * 10, base, 24, 7, 3.6, 6);
      leg
        .set('#fff0d0', 0.8)
        .geo(new THREE.ConeGeometry(5.4, 2.6, 4), new THREE.Matrix4().makeRotationY(0.785).setPosition(-40 + i * 10, base + 4.9, 24));
    }
    W.add(put(leg));
    const disc = new Mesher().set('#fff');
    disc.quad([-50, -50, 0], [50, -50, 0], [50, 50, 0], [-50, 50, 0]);
    const dm = put(disc, true, wheelM);
    dm.renderOrder = 11;
    W.add(dm);
    const gm = new Mesher();
    gm.set('#fff', 0.5, 0.3).box(0, -3.4, 0, 2.7, 1.1, 2.7, '').box(0, -1.1, 0, 2.9, 0.5, 2.9, '');
    gm.set('#fff', 1.7).box(0, -2.4, 0, 2.5, 1.4, 2.5, 'td');
    gm.set('#ccd', 0.3).bar([0, -0.6, 0], [0, 0, 0], 0.3);
    const gi = (S.gond = new THREE.InstancedMesh(gm.build(), mat, 48));
    const col = new THREE.Color();
    for (let i = 0; i < 48; i++) gi.setColorAt(i, col.setHSL((i / 12) % 1, 0.75, 0.62));
    gi.frustumCulled = false;
    put(gi);
    W.add(gi);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.2832;
      sp.add(
        WHEEL.x + Math.cos(a) * 34,
        WHEEL.y + 3,
        WHEEL.z + Math.sin(a) * 34,
        pick(r, ['#ff7aa8', '#ffd070', '#80ffe0']),
        6,
        1.4,
        1,
        r(),
      );
    }
    sp.add(WHEEL.x, WHEEL.hub, WHEEL.z, '#8a5aff', 0.07, 190, 0, 0);
  }
  for (const [s, l, c] of [
    [1990, -8, '#ff5a9a'],
    [2030, -9, '#62d8ff'],
    [2070, -9, '#c06aff'],
    [2110, -9, '#ff8a5a'],
    [2150, -9, '#62ffd0'],
  ])
    addLight(s, l * 1.3, 6, { color: c, reach: 34, power: 1.6 });

  put(port);
  return finish(ctx, { S, P, put, spark, sp, loft, wrap, near, hT, hO, r, waterM, sparkM, steelM, groundM, wheelM, beacon, hull, shore });
}

/** Everything the road touches, and everything that moves */
function finish(ctx, B) {
  const { path, chunks, glows, group, atlas, mat, glow, addLight } = ctx,
    { S, P, put, spark, sp, loft, wrap, hT, hO, r, waterM, sparkM, steelM, groundM, wheelM, beacon, hull, shore } = B,
    T0 = PORT1,
    at = (s, l = 0, y = 0, yaw = 0) => chunks.at(s).at(path.frame(s, l, y, yaw)),
    face = (s, l, y = 0) => chunks.at(s).at(path.faceRoad(s, l, y));
  const both = (s0, s1, ds, prof, st, rect) => {
    const f = typeof prof === 'function' ? prof : () => prof;
    loft(s0, s1, ds, f, st, chunks, rect);
    loft(s0, s1, ds, s => mir(f(s)), st, chunks, rect);
  };
  const slab = (hue, sd) => {
      const k = atlas.draw(40, 96, g => {
          const q = rng(sd);
          g.fillStyle = `hsl(${hue},8%,56%)`;
          g.fillRect(0, 0, 40, 96);
          for (let i = 0; i < 420; i++) {
            g.fillStyle = `hsla(${hue + q() * 30},${6 + q() * 8}%,${44 + q() * 26}%,.35)`;
            const w = 2 + q() * 7;
            g.fillRect(q() * 40 - 2, q() * 96 - 2, w, 1 + q() * 6);
          }
          g.fillStyle = 'rgba(28,24,44,.16)';
          for (let i = 0; i < 8; i++) g.fillRect(q() * 24, q() * 96, 5 + q() * 16, 1 + q() * 2);
          for (const y of [20, 56]) {
            g.fillStyle = 'rgba(22,20,36,.7)';
            g.fillRect(0, y, 40, 1);
            g.fillStyle = 'rgba(255,255,255,.25)';
            g.fillRect(0, y + 1, 40, 1);
          }
        }),
        [a, b, c, d] = k.uv,
        x = (c - a) / 5,
        y = (d - b) / 8;
      return { ...k, uv: [a + x, b + y, c - x, d - y] };
    },
    concrete = slab(235, 5),
    kerbT = slab(225, 8);

  // ---------- deck edges, median, joints ----------
  both(
    T0,
    BLV,
    6,
    [
      [-9.15, -0.75],
      [-9.15, 0.5],
      [-8.95, 0.58],
      [-8.62, 0.5],
      [-8.49, 0.02],
      [-8.4, -0.12],
    ],
    ['#e4e8f4', 0, 0.1, 8],
    kerbT,
  );
  for (const y of [0.84, 1.1])
    both(
      396,
      BLV,
      6,
      [
        [-8.97, y - 0.04],
        [-8.97, y + 0.04],
        [-8.87, y + 0.04],
        [-8.87, y - 0.04],
        [-8.97, y - 0.04],
      ],
      ['#dfe6f2', 0.16, 0.4],
    );
  loft(
    T0,
    PORT2,
    6,
    [
      [-0.34, 0],
      [-0.2, 0.42],
      [0.2, 0.42],
      [0.34, 0],
    ],
    ['#f0e8e4', 0, 0.1, 8],
    ctx.median,
    concrete,
  );
  for (let s = 396; s < BLV; s += 3)
    for (const e of [-1, 1])
      at(s, e * 8.92)
        .set('#dfe6f2', 0.13, 0.3)
        .box(0, 0.5, 0, 0.09, 0.62, 0.14);
  for (let s = T0 + 3; s < PORT2; s += 6) {
    ctx.median
      .at(s)
      .at(path.frame(s, 0, 0))
      .set('#ffb340', 1.9)
      .box(0, 0.44, 0, 0.16, 0.12, 0.1, '');
    if (s % 4 < 2 || s > BLV) continue;
    for (const e of [-1, 1])
      at(s, e * 8.58)
        .set(e < 0 ? '#e8fff4' : '#ffb340', 1.5)
        .box(0, 0.34, 0, 0.06, 0.12, 0.16, '');
  }
  for (let s = T0 + 12; s < PORT2; s += 24)
    ctx.median
      .at(s)
      .at(path.frame(s, 0, 0))
      .set('#ff7a30', 0.5)
      .box(0, 0.42, 0, 0.13, 0.5, 0.13)
      .set('#fff', 1.2)
      .box(0, 0.74, 0, 0.14, 0.1, 0.14, '');
  for (const s of [VIA, 480, 600, 720, ANC1[0], ANC1[1], ANC2[0], ANC2[1]])
    for (const e of [-1, 1])
      at(s, e * 4.4)
        .set('#b8bcc8', 0.1, 0.7)
        .box(0, 0.012, 0, 7.6, 0.022, 0.16)
        .box(0, 0.012, 0.34, 7.6, 0.022, 0.16)
        .set('#0a0a10')
        .box(0, 0.008, 0.17, 7.6, 0.02, 0.2);
  // cutting outside the first tunnel
  const bank = s => 3.2 * (1 - (s - T0) / 84) + 0.5;
  both(
    T0,
    384,
    6,
    s => [
      [-9.8, bank(s)],
      [-9.25, bank(s)],
      [-9.2, -0.2],
    ],
    ['#c8bcd0', 0, 0, 8],
    concrete,
  );
  for (let s = 303; s < 380; s += 6)
    for (const e of [-1, 1])
      at(s, e * 9.2)
        .set('#5c566a', 0.04)
        .box(0, -0.2, 0, 0.22, bank(s) + 0.1, 0.5);
  both(
    T0,
    384,
    6,
    s => [
      [-9.9, bank(s)],
      [-9.9, bank(s) + 0.25],
      [-9.1, bank(s) + 0.25],
      [-9.1, bank(s)],
    ],
    ['#ffcf9a', 0.28],
  );

  {
    const mural = (t, en, sun, k) =>
        atlas.draw(160, 34, g => {
          const q = g.createLinearGradient(0, 0, 0, 34);
          q.addColorStop(0, '#1c2a6a');
          q.addColorStop(0.55, '#a05a98');
          q.addColorStop(1, '#ffb08a');
          g.fillStyle = q;
          g.fillRect(0, 0, 160, 34);
          g.fillStyle = sun;
          g.beginPath();
          g.arc(k ? 30 : 138, 14, 10, 0, 7);
          g.fill();
          g.fillStyle = '#f4f0e4';
          const X = k ? 58 : 6;
          for (const x of [X, X + 40]) {
            g.fillRect(x, 6, 2, 20);
            g.fillRect(x + 7, 6, 2, 20);
            g.fillRect(x, 10, 9, 2);
            g.fillRect(x, 17, 9, 2);
          }
          g.fillRect(X - 6, 21, 66, 2);
          for (let i = 0; i <= 31; i++) g.fillRect(X + 9 + i, (19 - 12 * ((i - 15.5) / 15.5) ** 2) | 0, 1, 1);
          for (let j = 0; j < 3; j++)
            for (let i = -1; i < 21; i++) {
              const x = i * 8 + (j % 2) * 4,
                y = 25 + j * 4;
              g.fillStyle = ['#2a5aa0', '#1f4688', '#183870'][j];
              g.beginPath();
              g.arc(x + 4, y + 4, 5, 0, 7);
              g.fill();
              g.strokeStyle = '#d8ecff';
              g.beginPath();
              g.arc(x + 4, y + 4, 3.5, 3.3, 6.1);
              g.stroke();
            }
          atlas.constructor.text(g, t, k ? 124 : 74, 3, '#fff6e0', 14);
          atlas.constructor.text(g, en, k ? 124 : 74, 16, '#ffe0b0', 8);
        }),
      A = mural('東京湾', 'TOKYO BAY', '#ffe9b0', 0),
      C = mural('台場', 'ODAIBA', '#ffd0a0', 1);
    for (const [s, l, h, q] of [
      [311, 9.17, 2.2, A],
      [326, 9.17, 1.9, C],
      [341, 9.17, 1.5, A],
      [2270, 12.8, 2.4, A],
      [2254, 12.8, 1.9, C],
      [2238, 12.8, 1.5, A],
    ])
      for (const e of [-1, 1]) {
        const m = face(s, e * l, 0.55),
          w = (h * 160) / 34;
        m.set('#2a2838', 0.1).box(0, -0.1, -0.03, w + 0.3, h + 0.2, 0.08, '');
        m.set('#fff', 0.62, 0, 1).sign(q, 0, 0, 0.03, w, h);
        m.set('#ffe8c0', 2.6);
        for (const x of [-0.3, 0, 0.3]) m.box(x * w, h + 0.22, 0.3, 0.5, 0.08, 0.12, '');
      }
  }

  // ---------- viaduct ----------
  both(
    VIA,
    ANC1[0],
    6,
    [
      [-4.4, -3.1],
      [-9.15, -0.8],
    ],
    ['#7d8296', 0.07, 0.1],
  );
  loft(
    VIA,
    ANC1[0],
    6,
    [
      [4.4, -3.1],
      [-4.4, -3.1],
    ],
    ['#6a6f84', 0.05, 0.1],
  );
  both(
    400,
    ANC1[0],
    6,
    [
      [-9.22, -0.62],
      [-9.22, -0.46],
    ],
    ['#7ff0d8', 1.7],
  );
  for (let s = 404; s < 820; s += 38) {
    const p = path.pos(s),
      y = Math.min(hT(p.x, p.z), -5) - 2,
      m = at(s);
    m.set('#8a889a', 0.09)
      .box(0, y, 0, 4.6, -3.4 - y - 2.2, 2.8, 'td')
      .box(0, -5.6, 0, 9, 2.5, 3.1, '');
    m.set('#a8a4b4', 0.16).box(0, y, 0, 6.4, 3.4, 4.6);
    for (const e of [-3.4, 3.4]) spark(s, e, -5.2, SOD, 4, 0.9, 1, r());
  }

  // ---------- the suspension bridge ----------
  const span = new Mesher(),
    sw = wrap(span),
    ST = '#d5e2ee';
  {
    const A = ANC1[1] - 2,
      Z = ANC2[0] + 2,
      sides = [-1, 1];
    loft(
      A,
      Z,
      20,
      [
        [10.35, -1.05],
        [-10.35, -1.05],
      ],
      ['#565b70', 0.12],
      sw,
    );
    loft(
      A,
      Z,
      20,
      [
        [-9.6, -8.3],
        [9.6, -8.3],
      ],
      ['#3c4052', 0.16],
      sw,
    );
    loft(
      A,
      Z,
      20,
      [
        [9.6, -8.8],
        [-9.6, -8.8],
      ],
      ['#3c4052', 0.1],
      sw,
    );
    for (const e of sides) {
      const f = p => (e < 0 ? p : mir(p));
      loft(
        A,
        Z,
        20,
        f([
          [-10.4, -1.05],
          [-10.4, -0.3],
          [-9.15, -0.3],
        ]),
        ['#9aa4ba', 0.22, 0.2],
        sw,
      );
      loft(
        A,
        Z,
        20,
        f([
          [-10.45, -0.85],
          [-10.45, -0.6],
        ]),
        ['#a8ffe0', 1.3],
        sw,
      );
      for (const y of [-1.5, -8.9])
        loft(
          A,
          Z,
          20,
          f([
            [-10.2, y],
            [-10.2, y + 0.6],
            [-9.6, y + 0.6],
            [-9.6, y],
            [-10.2, y],
          ]),
          [ST, 0.3, 0.2],
          sw,
        );
    }
    span.at(I4);
    let k = 0;
    for (let s = 874; s + 10 <= Z + 4; s += 10, k++)
      for (const e of sides) {
        const u = k % 2;
        span
          .set(ST, 0.27, 0.2)
          .bar(P(s, e * 9.9, u ? -8.6 : -1.2), P(s + 10, e * 9.9, u ? -1.2 : -8.6), 0.42)
          .bar(P(s, e * 9.9, -1.2), P(s, e * 9.9, -8.6), 0.3);
        if (e > 0) {
          span.set('#8a94aa', 0.14).bar(P(s, -9.8, -1.5), P(s, 9.8, -1.5), 0.4);
          span
            .set('#ffdca8', 2.2)
            .bar(P(s, -7.4, -1.6), P(s, -6, -1.6), 0.3)
            .bar(P(s, 6, -1.6), P(s, 7.4, -1.6), 0.3);
          if (k % 3 === 0) {
            spark(s, -8, -2.4, SOD, 3, 1.2, 0);
            spark(s, 8, -2.4, SOD, 3, 1.2, 0);
          }
        }
      }
    for (const e of sides) {
      let q = null;
      for (let s = 868; s <= TW1 + TW2 - 868 + 0.1; s += s < TW1 || s >= TW2 ? 116 / 10 : 570 / 57) {
        const p = P(s, e * CL, cableY(s));
        if (q) span.set('#aab8c6', 0.42, 0.3).bar(q, p, 0.7, 6);
        q = p;
        if (Math.abs(s - TW1) > 5 && Math.abs(s - TW2) > 5 && cableY(s) > 3.5) {
          span.set('#93a2b4', 0.42).bar(p, P(s, e * CL, -0.5), 0.12);
          span.set('#c8d4dc', 0.4).box(p[0], p[1] - 0.6, p[2], 0.9, 1.1, 0.9, '');
        }
      }
      for (let s = 872; s < TW1 + TW2 - 871; s += 4.6) spark(s, e * CL, cableY(s) + 0.5, '#d8ffe4', 4.2, 0.5, 4, s / 700);
    }
    for (const [s, dir] of [
      [866, 1],
      [TW1 + TW2 - 866, -1],
    ])
      for (const e of sides) {
        const m = at(s, e * CL);
        m.set('#9a9aac', 0.14, 0.1)
          .box(0, -1, 0, 2.6, 2.6, 15)
          .box(0, 1.6, -dir * 3.5, 2.2, 1.5, 8);
        m.set('#7fffd8', 1.8).box(e * -1.32, 1, 0, 0.06, 0.16, 12, '');
      }
    put(span);
  }
  {
    // towers: two rounded legs leaning in, joined twice, all in one cast shape
    const li = y => (y < 0 ? lerp(10.9, 13, -y / 44) : lerp(10.9, 8.7, y / 76)),
      lo = y => (y < 0 ? lerp(14.9, 18.6, -y / 44) : lerp(14.9, 12.2, y / 76)),
      sh = new THREE.Shape(),
      y0 = WY + 1.5;
    sh.moveTo(lo(y0), y0);
    sh.lineTo(lo(0), 0);
    sh.lineTo(lo(71), 71);
    sh.quadraticCurveTo(lo(76), 76.6, (lo(76) + li(76)) / 2, 76.8);
    sh.quadraticCurveTo(li(76), 76.6, li(74), 74);
    sh.lineTo(li(70), 70);
    sh.quadraticCurveTo(li(67), 67, li(67) - 3.4, 66.6);
    sh.lineTo(-li(67) + 3.4, 66.6);
    sh.quadraticCurveTo(-li(67), 67, -li(70), 70);
    sh.lineTo(-li(74), 74);
    sh.quadraticCurveTo(-li(76), 76.6, -(lo(76) + li(76)) / 2, 76.8);
    sh.quadraticCurveTo(-lo(76), 76.6, -lo(71), 71);
    sh.lineTo(-lo(0), 0);
    sh.lineTo(-lo(y0), y0);
    sh.lineTo(-li(y0), y0);
    sh.lineTo(-li(-19), -19);
    sh.quadraticCurveTo(-li(-15), -15, -li(-15) + 5, -14.6);
    sh.lineTo(li(-15) - 5, -14.6);
    sh.quadraticCurveTo(li(-15), -15, li(-19), -19);
    sh.lineTo(li(y0), y0);
    sh.closePath();
    const hole = (a, b, c) => {
      const h = new THREE.Path();
      h.moveTo(-li(a + c), a + c);
      h.lineTo(-li(b - c), b - c);
      h.quadraticCurveTo(-li(b), b, -li(b) + c, b);
      h.lineTo(li(b) - c, b);
      h.quadraticCurveTo(li(b), b, li(b - c), b - c);
      h.lineTo(li(a + c), a + c);
      h.quadraticCurveTo(li(a), a, li(a) - c, a);
      h.lineTo(-li(a) + c, a);
      h.quadraticCurveTo(-li(a), a, -li(a + c), a + c);
      return h;
    };
    sh.holes.push(hole(26.6, 60, 5.4), hole(-10.6, 20.4, 4.6));
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 2.9,
      bevelEnabled: true,
      bevelThickness: 1.15,
      bevelSize: 1.05,
      bevelOffset: -1.05,
      bevelSegments: 4,
      curveSegments: 7,
    });
    g.translate(0, 0, -1.45);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++)
      q.setZ(i, q.getZ(i) * (q.getY(i) < 0 ? lerp(1.25, 1.6, -q.getY(i) / 42) : lerp(1.25, 0.85, q.getY(i) / 76)));
    g.computeVertexNormals();
    const geo = new Mesher().set('#e9eef4', 0, 0.2, 0).geo(g).build();
    for (const s of [TW1, TW2]) {
      const m = new THREE.Mesh(geo, steelM);
      m.applyMatrix4(path.frame(s, 0, 0));
      put(m);
      const u = new Mesher().at(path.frame(s, 0, 0));
      for (const e of [-1, 1]) {
        u.set('#8a8a98', 0.16)
          .box(e * 16, WY - 1, 0, 14, 5, 20)
          .set('#a8a4b0', 0.24)
          .box(e * 16, WY + 4, 0, 10, 2, 14);
        for (const z of [-10, 10]) spark(s + z, e * 16, WY + 5, e < 0 ? '#ff4030' : '#40ff90', 7, 1.7, 2, 0.2 + z * 0.02);
        u.set('#b8ffe4', 1.7)
          .box(e * 10.62, 1.2, -1.5, 0.1, 17, 0.18, '')
          .box(e * 10.62, 1.2, 1.5, 0.1, 17, 0.18, '');
        u.set('#fff4e2', 5);
        for (let x = 1.2; x < 8; x += 1.7) u.box(e * x, 20, 0, 0.7, 0.3, 0.7, '');
        u.set('#fff4e2', 3);
        for (let x = 1.2; x < 8; x += 1.7) u.box(e * x, 59.7, 0, 0.7, 0.3, 0.7, '');
        u.set('#cfd8e4', 0.5).box(e * CL, 75.5, 0, 2.2, 1.4, 4.6, '');
        spark(s, e * CL, 78.6, RED, 11, 1.7, 2, 0);
        spark(s, e * 14.6, 24, RED, 6, 1, 2, 0.5);
        addLight(s + e * 3, e * 4, 17, { color: '#e4fff2', reach: 40, power: 3.2, down: 1 });
        const G = glows.at(s).at(path.frame(s, 0, 0));
        for (const z of [-5.5, 5.5]) G.set('#bfffe6', 0.035, 1).cyl(e * 12.6, -1, z, 0.3, 3.6, 34, 10, false);
        G.set('#fff0da', 0.05, 1).cyl(e * 5, 0.05, 0, 4.6, 1, 20, 12, false);
      }
      put(u);
    }
  }
  for (const [a, b] of [ANC1, ANC2]) {
    const c = (a + b) / 2,
      L = b - a,
      m = new Mesher().at(path.frame(c, 0, 0));
    m.set('#8c8898', 0.12, 0.05)
      .box(0, WY - 2, 0, 27, -WY + 1, L)
      .box(0, WY - 2, 0, 34, 13, L + 8);
    for (const e of [-1, 1]) {
      for (let z = -L / 2 + 3; z < L / 2; z += 5.4) {
        m.set('#a29eac', 0.2).box(e * 13.8, WY + 10, z, 1.2, -WY - 12, 1.6);
        m.set(z % 2 > 1 ? '#ffc890' : '#9fe8e0', 1.1).box(e * 13.6, WY + 12, z + 2.7, 0.3, 20, 0.3, '');
      }
      m.set('#ffcf90', 1.5).box(e * 13.6, -5, 0, 0.2, 0.4, L, '');
    }
    m.set('#0c0c14')
      .box(0, -9, L / 2 + 0.1, 20, 7.2, 0.3, '')
      .box(0, -9, -L / 2 - 0.1, 20, 7.2, 0.3, '');
    put(m);
    for (const e of [-15, 15]) for (const d of [-14, 0, 14]) spark(c + d, e, WY + 13, SOD, 7, 1.6, 1, r());
  }

  // ---------- light railway ----------
  const track = s =>
      s < 520
        ? [-15.6 - (520 - s) * 0.24, -0.4]
        : s < 712
          ? [-15.6, -0.4]
          : s < 830
            ? [lerp(-15.6, -12.5, smooth(712, 830, s)), lerp(-0.4, -7.7, smooth(700, 832, s))]
            : s < BLV
              ? [s < 872 ? lerp(-12.5, -4.2, smooth(832, 872, s)) : s > 1668 ? lerp(-4.2, 15, smooth(1668, BLV, s)) : -4.2, -7.7]
              : [lerp(15, 27, smooth(BLV, 1800, s)), lerp(-7.7, 5.6, smooth(BLV, 1850, s))],
    TA = 396,
    TB = 2196;
  const rail = (a, b) =>
    loft(
      a,
      b,
      7,
      s => {
        const [l, y] = track(s);
        return [
          [l - 2.2, y - 1.6],
          [l - 3.5, y - 0.8],
          [l - 3.5, y + 0.25],
          [l - 3.2, y + 0.25],
          [l - 3.2, y - 0.1],
          [l + 3.2, y - 0.1],
          [l + 3.2, y + 0.25],
          [l + 3.5, y + 0.25],
          [l + 3.5, y - 0.8],
          [l + 2.2, y - 1.6],
          [l - 2.2, y - 1.6],
        ];
      },
      ['#8d8fa2', 0.13, 0.1],
    );
  rail(TA, 834);
  rail(BLV - 4, TB);
  for (const [a, b] of [
    [TA, 834],
    [BLV + 40, TB],
  ])
    for (const o of [-2.5, -0.8, 0.8, 2.5])
      loft(
        a,
        b,
        7,
        s => {
          const [l, y] = track(s);
          return [
            [l + o - 0.12, y - 0.04],
            [l + o + 0.12, y - 0.04],
          ];
        },
        ['#d8dcf0', 0.2, 0.6],
      );
  for (let s = TA + 6; s < TB; s += 13)
    if (s < 826 || s > 1760) {
      const [l, y] = track(s);
      for (const e of [-3.35, 3.35]) spark(s, l + e, y + 0.4, e < 0 ? '#8affc8' : '#ffc890', 3, 0.3, 0, 0);
    }
  for (let s = 412; s < 2190; s += 26) {
    if (s > 822 && s < 1800) continue;
    const [l, y] = track(s),
      p = path.pos(s, l),
      g = (s < 900 ? hT : hO)(p.x, p.z) - 2;
    if (y - 1.4 - g > 1)
      at(s, l, 0)
        .set('#85839a', 0.11)
        .box(0, g, 0, 1.5, y - 1.6 - g, 1.7, 'td')
        .box(0, y - 2.7, 0, 5, 1.1, 2, '');
  }
  for (const [s, len] of [
    [404, 40],
    [2168, 52],
  ]) {
    const [l, y] = track(s),
      m = at(s, l, y, s < 900 ? -0.18 : 0);
    m.set('#6a6f86', 0.2).box(5, -0.6, 0, 3, 1.6, len).box(-5, -0.6, 0, 3, 1.6, len);
    m.set('#ffe9c4', 1.1)
      .box(s < 900 ? -6.4 : 6.4, 1, 0, 0.2, 2.5, len, '')
      .set('#c8d8ee', 0.3)
      .box(0, 4.2, 0, 14, 0.35, len + 3, '');
    m.set('#fff2d8', 3);
    for (let z = -len / 2 + 3; z < len / 2; z += 6) m.box(4.8, 4, z, 0.5, 0.16, 2.6, '').box(-4.8, 4, z, 0.5, 0.16, 2.6, '');
    addLight(s, l, y + 3.4, { color: '#ffe2b8', reach: 26, power: 2 });
  }
  const car = new Mesher();
  {
    const side = atlas.draw(120, 44, g => {
      const q = rng(31);
      g.fillStyle = '#737c92';
      g.fillRect(0, 0, 120, 44);
      g.fillStyle = '#9aa4b8';
      g.fillRect(0, 0, 120, 3);
      g.fillStyle = '#2ab8b0';
      g.fillRect(0, 28, 120, 4);
      g.fillStyle = '#e0744a';
      g.fillRect(0, 33, 120, 2);
      g.fillStyle = '#3a4054';
      g.fillRect(0, 40, 120, 4);
      const win = (x, w, h) => {
        g.fillStyle = '#22283a';
        g.fillRect(x - 1, 8, w + 2, h + 2);
        g.fillStyle = '#ffdca4';
        g.fillRect(x, 9, w, h);
        g.fillStyle = '#fff6da';
        g.fillRect(x, 9, w, 2);
        g.fillStyle = '#6a4a4a';
        for (let i = 1; i < w - 3; i += 4)
          if (q() < 0.5) {
            const y = 14 + ((q() * 4) | 0);
            g.fillRect(x + i, y, 3, 3);
            g.fillRect(x + i - (i > 1 ? 1 : 0), y + 3, 4, 9 + h - y - 3);
          }
      };
      for (const x of [4, 44, 84]) win(x + 1, 15, 15);
      for (const x of [25, 65, 105]) {
        g.fillStyle = '#525a70';
        g.fillRect(x - 1, 5, 14, 36);
        g.fillStyle = '#8c96ac';
        g.fillRect(x, 6, 12, 34);
        g.fillStyle = '#ffdca4';
        g.fillRect(x + 1, 9, 4, 17);
        g.fillRect(x + 7, 9, 4, 17);
      }
    });
    car.set('#8f98ac', 0.1, 0.2).box(0, 0.1, 0, 2.5, 3.1, 8.3, 'lr');
    car
      .set('#fff', 0.95, 0, 1)
      .quad([-1.25, 0.1, -4.15], [-1.25, 0.1, 4.15], [-1.25, 3.2, 4.15], [-1.25, 3.2, -4.15], side.uv)
      .quad([1.25, 0.1, 4.15], [1.25, 0.1, -4.15], [1.25, 3.2, -4.15], [1.25, 3.2, 4.15], side.uv);
    car.set('#ffe4b4', 1.1).box(0, 1.5, 4.17, 1.7, 1.1, 0.05, '').box(0, 1.5, -4.17, 1.7, 1.1, 0.05, '');
    car
      .set('#fff', 5)
      .box(-0.8, 0.6, -4.2, 0.36, 0.2, 0.05, '')
      .box(0.8, 0.6, -4.2, 0.36, 0.2, 0.05, '')
      .set('#ff2a20', 3)
      .box(-0.8, 0.6, 4.2, 0.3, 0.2, 0.05, '')
      .box(0.8, 0.6, 4.2, 0.3, 0.2, 0.05, '');
  }
  const TR = 8,
    trains = new THREE.InstancedMesh(car.build(), mat, TR * 6);
  trains.frustumCulled = false;
  put(trains);

  // ---------- road signs ----------
  const board = (s, list, y = 6) => {
    const m = at(s);
    for (const e of [-1, 1]) m.set('#8d90a4', 0.12, 0.2).box(e * 9.9, -0.6, 0, 0.34, y + 2.6, 0.34);
    m.box(0, y + 1.7, 0, 19.8, 0.3, 0.3, '').box(0, y + 0.7, 0, 19.8, 0.22, 0.22, '');
    for (const [x, w, rect, e] of list) {
      const h = (w * rect.h) / rect.w;
      m.set('#23323a').box(x, y - 0.1, 0.3, w + 0.2, h + 0.2, 0.12, '');
      m.set('#fff', e, 0, 1).sign(rect, x, y, 0.37, w);
      m.set('#fff2da', 3).box(x, y - 0.5, 0.9, w * 0.8, 0.08, 0.16, '');
    }
  };
  const green = (a, b) => atlas.sign(a, { fg: '#f2fff4', bg: '#0b6b4a', size: 24, pad: 8, sub: b, subSize: 12 }),
    led = a => atlas.sign(a, { fg: '#ffb52e', bg: '#0c0a10', frame: '#3a3a48', size: 22, pad: 6 });
  board(432, [
    [-5.3, 5.4, green('レインボーブリッジ', 'RAINBOW BRIDGE'), 0.8],
    [4.6, 3.6, green('芝浦 出口', 'SHIBAURA'), 0.5],
  ]);
  board(792, [[-4.2, 4.6, led('横風注意'), 2.2]]);
  board(1768, [
    [-5.4, 3.6, green('台場 出口', 'ODAIBA'), 0.8],
    [-1.5, 3, green('有明', 'ARIAKE'), 0.8],
  ]);
  board(2222, [[-3.8, 4.4, led('夜間 安全運転'), 2.1]], 5.6);

  // ---------- Odaiba boulevard ----------
  const prom = new Mesher(),
    pw = wrap(prom),
    wide = s => (s > 2196 ? 12.9 : 23);
  both;
  for (const e of [-1, 1]) {
    const f = s => {
      const w = wide(s),
        q = [
          [-w, -4],
          [-w, 0.15],
          [-8.5, 0.15],
          [-8.42, -0.1],
        ];
      return e < 0 ? q : mir(q);
    };
    loft(BLV, 2196, 7, f, ['#222', 4], pw);
    loft(2196, PORT2, 7, f, ['#222', 4], pw);
  }
  put(prom, false, groundM);
  both(
    2196,
    PORT2,
    6,
    s => {
      const h = 3.6 * (1 - (PORT2 - s) / 84) + 0.5;
      return [
        [-13.4, h],
        [-12.9, h],
        [-12.85, 0.1],
      ];
    },
    ['#d8c4c8', 0, 0, 8],
    concrete,
  );
  both(
    2196,
    PORT2,
    6,
    s => {
      const h = 3.6 * (1 - (PORT2 - s) / 84) + 0.5;
      return [
        [-13.5, h],
        [-13.5, h + 0.25],
        [-12.8, h + 0.25],
        [-12.8, h],
      ];
    },
    ['#ffcf9a', 0.4],
  );
  both(
    BLV + 2,
    2196,
    7,
    [
      [-23, 0.1],
      [-23, 1.05],
      [-22.7, 1.05],
      [-22.7, 0.15],
    ],
    ['#b8a8a4', 0.14],
  );
  const palm = (m, h, k) => {
    const bx = (r() - 0.5) * 1.8,
      bz = (r() - 0.5) * 1.8;
    let q = [0, 0, 0];
    for (let i = 1; i <= 5; i++) {
      const u = i / 5,
        p = [bx * u * u, h * u, bz * u * u];
      m.set(k, 0.2 - u * 0.12).bar(q, p, 0.46 - u * 0.16, 6);
      q = p;
    }
    m.set('#6a5236', 0.3).cyl(q[0], q[1] - 0.5, q[2], 0.3, 0.42, 0.7, 6);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832 + r() * 0.4,
        c = Math.cos(a),
        d = Math.sin(a),
        up = i % 2 ? 0.75 : 0.1,
        L = 3 + r() * 0.8,
        pt = [
          [0, 0.1, 0.2],
          [L * 0.36, 0.55 + up * 0.55, 0.46],
          [L * 0.72, 0.25 + up * 0.5, 0.5],
          [L, -1 + up * 0.6, 0.06],
        ];
      for (let j = 0; j < 3; j++) {
        const [r0, y0, w0] = pt[j],
          [r1, y1, w1] = pt[j + 1],
          A = [q[0] + c * r0 - d * w0, q[1] + y0 - 0.1, q[2] + d * r0 + c * w0],
          B = [q[0] + c * r0 + d * w0, q[1] + y0 - 0.1, q[2] + d * r0 - c * w0],
          C = [q[0] + c * r1 + d * w1, q[1] + y1 - 0.1, q[2] + d * r1 - c * w1],
          D = [q[0] + c * r1 - d * w1, q[1] + y1 - 0.1, q[2] + d * r1 + c * w1];
        m.set(i % 3 ? '#2f7a48' : '#4a8a3c', 0.22 + (j === 0 ? 0.2 : 0))
          .quad(A, B, C, D)
          .set('#6a8a3a', 0.34)
          .quad(B, A, D, C);
      }
    }
  };
  const GL = ['#ffc890', '#ff9ab4', '#a8f0d8'];
  for (const e of [-1, 1]) {
    let old = null,
      i = 0;
    for (let s = BLV + 10; s < 2196; s += 15, i++) {
      const h = 7.4 + r() * 1.6,
        k = GL[((i / 3) | 0) % 3],
        l = e * 14.6;
      const m = at(s, l, 0.15);
      m.set('#5a4e58', 0.2).cyl(0, 0, 0, 1.15, 1.25, 0.55, 8).set(k, 1.5).cyl(0, 0.56, 0, 0.8, 0.7, 0.06, 8);
      palm(m, h, k);
      if (i % 2 === 0) addLight(s + 1.5, l + (e < 0 ? 3 : -3), 3.4, { color: k, reach: 18, power: 0.75 });
      if (old)
        for (let j = 1; j < 14; j++) {
          const u = j / 14;
          spark(lerp(old[0], s, u), l * 0.985, lerp(old[1], h, u) - 1 - 5.2 * u * (1 - u), j % 7 ? '#ffdca0' : k, 3.4, 0.26, 1, r());
        }
      old = [s, h];
    }
  }
  for (let s = BLV + 4; s < 2276; s += 6)
    for (const e of [-1, 1])
      at(s, e * 9.3, 0.15)
        .set('#2a2834')
        .box(0, 0, 0, 0.24, 0.5, 0.24)
        .set(e < 0 ? '#ffd9a8' : '#ffc0a0', 2.8)
        .box(0, 0.5, 0, 0.26, 0.16, 0.26, '');
  for (let s = BLV + 18; s < 2190; s += 15)
    for (const e of [-1, 1])
      if (r() < 0.55) {
        const m = at(s, e * 18.6, 0.15, e * 1.57);
        m.set('#8a5a3c', 0.3)
          .box(0, 0.42, 0, 1.8, 0.1, 0.55, '')
          .box(0, 0.75, -0.28, 1.8, 0.4, 0.08, '')
          .set('#33303c')
          .box(-0.7, 0, 0, 0.1, 0.42, 0.5)
          .box(0.7, 0, 0, 0.1, 0.42, 0.5);
        if (r() < 0.6)
          for (const x of [-0.4, 0.15])
            m.set(pick(r, ['#c85a6a', '#e8d8c8', '#4a5a8a', '#d8a050']), 0.22)
              .box(x, 0.5, 0, 0.42, 0.65, 0.4, '')
              .set('#c89878', 0.25)
              .box(x, 1.18, 0, 0.24, 0.26, 0.24, '');
      }
  for (let s = BLV + 12; s < 2196; s += 30)
    for (const e of [-1, 1]) {
      at(s, e * 22, 0.15)
        .set('#4a4858', 0.1)
        .cyl(0, 0, 0, 0.07, 0.06, 3.6, 6)
        .set('#fff0d0', 4.2)
        .geo(new THREE.IcosahedronGeometry(0.3, 1), new THREE.Matrix4().setPosition(0, 3.8, 0));
    }

  const neon = (t, fg, o = {}) => atlas.sign(t, { fg, bg: '#150b1c', size: 24, pad: 6, ...o }),
    roof = (m, sd, rect, x, y, z, w, e = 2.6) => {
      const h = (w * rect.h) / rect.w;
      m.move(x, y, z, sd * 0.62);
      m.set('#2a2636')
        .box(-w * 0.4, 0, -0.3, 0.2, h + 0.6, 0.2)
        .box(w * 0.4, 0, -0.3, 0.2, h + 0.6, 0.2)
        .box(0, 0.5, -0.14, w + 0.4, h + 0.3, 0.16, '');
      m.set('#fff', e, 0, 1).sign(rect, 0, 0.65, 0.02, w);
      m.pop();
    };
  const cafe = (s, l, w, h, wall, seed, t, c, style = 2) => {
    const m = face(s, l, 0.1),
      sd = Math.sign(l),
      y = Math.min(0, hO(...(q => [q.x, q.z])(path.pos(s, l * 1.3))) - 1);
    m.building(0, y, 0, w, h - y, 11, { wall, style, seed, bright: 1.5, cw: 2.8, fh: 3.6 });
    m.set(c, 3.6)
      .box(0, h + 0.1, 5.6, w + 0.4, 0.2, 0.2, '')
      .box(0, 3.5, 6.4, w, 0.16, 0.16, '');
    m.set('#2c2634', 0.1).box(0, 3.3, 6.1, w + 0.3, 0.18, 1.6, '');
    m.set(c, 0.9).box(0, h + 0.7, -2, w * 0.5, 0.12, 4, '');
    roof(m, sd, t, sd * -w * 0.12, h + 0.7, 2, Math.min(w * 0.62, 9));
    for (let i = -w / 2 + 1.6; i < w / 2 - 1; i += 3.6) {
      m.set(pick(r, ['#ff8a7a', '#ffd9a8', '#8ae0d0']), 0.5).geo(
        new THREE.ConeGeometry(1.35, 0.6, 8),
        new THREE.Matrix4().setPosition(i, 2.6, 8.6),
      );
      m.set('#ddd', 0.2).box(i, 0, 8.6, 0.07, 2.4, 0.07).box(i, 0.75, 8.6, 1, 0.08, 1, '');
      m.set('#ffd890', 3).box(i, 0.84, 8.6, 0.16, 0.2, 0.16, '');
    }
    addLight(s, l - sd * 9, 3, { color: c, reach: 24, power: 1.3 });
  };
  cafe(1752, -33, 22, 8, '#5a3a50', 0.21, neon('喫茶 なぎさ', '#ffb46a', { sub: 'COFFEE & JAZZ' }), '#ff9a5a');
  cafe(1786, -34, 18, 11, '#3a4a62', 0.63, neon('カフェ 三日月', '#8af0ff', { sub: 'CAFE CRESCENT' }), '#6ae0ff');
  cafe(1822, -33, 20, 7, '#5c4438', 0.44, neon('レストラン 灯台', '#ffd86a', { sub: 'RESTAURANT' }), '#ffc85a');
  cafe(1874, -34, 26, 9, '#4a3458', 0.87, neon('ディスコ 夜光虫', '#ff6ac0', { sub: 'DISCO YAKOCHU' }), '#ff5ab4');
  cafe(1922, -33, 18, 6.6, '#3c5458', 0.15, neon('潮風バー', '#7affc8', { sub: 'SEA BREEZE BAR' }), '#6affc0');
  cafe(1748, 36, 16, 7, '#4c4460', 0.55, neon('ラーメン 汐', '#ff7a5a'), '#ff7a4a');
  // hotels closing the right-hand side and the finale
  const hotel = (s, l, w, h, d, o, t, c, tw = 9, vert = null) => {
    const m = face(s, l, -1),
      sd = Math.sign(l);
    m.building(0, 0, 0, w, h, d, { cw: 3.4, fh: 3.5, bright: 1.8, ...o });
    m.set('#2a2534', 0.1).box(0, 0, d / 2 + 1.6, w * 0.7, 5.2, 3.4);
    m.building(0, 0.9, d / 2 + 2.4, w * 0.62, 3.6, 2.2, { wall: '#6a5046', style: 2, seed: 0.37, bright: 2.4, cw: 2.2, fh: 3.6 });
    m.set(c, 4)
      .box(0, 5.4, d / 2 + 3.4, w * 0.72, 0.22, 0.22, '')
      .box(0, 6, d / 2 + 3.4, w * 0.72, 0.12, 0.12, '');
    for (const x of [-w / 2 - 0.1, w / 2 + 0.1]) m.set(c, 2.8).box(x, 6, d / 2 + 0.1, 0.22, h - 6, 0.22, '');
    if (t) roof(m, sd, t, 0, h + 0.8, d / 2 - 3, tw, 2.8);
    if (vert) {
      const x = (sd * w) / 2 + sd * 1.3,
        H = 12;
      m.set('#1c1826').box(x, h * 0.3, d / 2 + 0.6, 0.5, H + 0.6, 2.4, '');
      m.move(x + sd * 0.27, h * 0.3 + 0.3, d / 2 + 0.6, (sd * Math.PI) / 2)
        .set('#fff', 2.6, 0, 1)
        .sign(vert, 0, 0, 0, (H * vert.w) / vert.h, H)
        .pop();
    }
    addLight(s, l - sd * (d / 2 + 8), 5, { color: c, reach: 30, power: 2.4 });
    beacon(...P(s, l, h + 2));
  };
  hotel(
    2046,
    45,
    32,
    46,
    15,
    { wall: '#5c4a5e', style: 4, seed: 0.34 },
    neon('ホテル 汐風', '#ff8ab0', { sub: 'HOTEL SHIOKAZE' }),
    '#ff6a9a',
    13,
    neon('ホテル', '#ffd06a', { vertical: true }),
  );
  hotel(2086, 44, 26, 34, 15, { wall: '#6a5a4c', style: 0, seed: 0.71 }, neon('海浜会館', '#8affda'), '#6affd0', 10);
  hotel(
    2122,
    46,
    30,
    62,
    16,
    { wall: '#40506e', style: 4, seed: 0.52 },
    neon('ベイサイドホテル', '#8ac8ff', { sub: 'BAYSIDE HOTEL' }),
    '#6ab0ff',
    15,
    neon('空室有', '#ff6a8a', { vertical: true }),
  );
  hotel(
    2160,
    45,
    24,
    40,
    15,
    { wall: '#5a3c4c', style: 3, seed: 0.93 },
    neon('ジャズ港', '#ffb45a', { sub: 'JAZZ CLUB MINATO' }),
    '#ffa04a',
    11,
  );
  hotel(
    2200,
    43,
    34,
    54,
    16,
    { wall: '#4a4a66', style: 4, seed: 0.18 },
    neon('夜間飛行', '#c89aff', { sub: 'NIGHT FLIGHT' }),
    '#a87aff',
    12,
    neon('サウナ', '#ff7a5a', { vertical: true }),
  );
  hotel(2244, 44, 28, 44, 16, { wall: '#66525a', style: 0, seed: 0.66 }, neon('ホテル 月見', '#ffe08a'), '#ffd06a', 11);
  hotel(2222, -48, 24, 26, 14, { wall: '#4c5470', style: 4, seed: 0.27 }, neon('マリーナ荘', '#7ae8ff'), '#6ae0ff', 10);
  hotel(
    2256,
    -44,
    26,
    48,
    15,
    { wall: '#5c4860', style: 4, seed: 0.81 },
    neon('ホテル 銀河', '#ff9ad0', { sub: 'HOTEL GINGA' }),
    '#ff7ac0',
    13,
    neon('歓迎', '#ffe08a', { vertical: true }),
  );
  // a few neighbours climbing past the ramp at the start
  hotel(418, 46, 26, 34, 15, { wall: '#4a4460', style: 1, seed: 0.45 }, neon('芝浦倉庫', '#ffb46a'), '#ff9a5a', 10);
  hotel(466, 48, 24, 20, 15, { wall: '#5c4a50', style: 0, seed: 0.15 }, neon('港湾食堂', '#ff7a6a'), '#ff6a5a', 9);
  hotel(352, -46, 22, 30, 14, { wall: '#4a4a62', style: 4, seed: 0.74 }, null, '#6ad8ff');
  hotel(350, 44, 24, 26, 14, { wall: '#5a4658', style: 0, seed: 0.38 }, neon('スナック 錨', '#ff8ac0'), '#ff7ab0', 9);
  for (const [s, l] of [
    [418, 46],
    [466, 48],
  ]) {
    const p = path.pos(s, l),
      y = hT(p.x, p.z);
    face(s, l, y - 2)
      .set('#4a4660', 0.1)
      .box(0, 0, 0, 25, 1.2 - y, 15);
  }
  // greenery on the banks at both mouths, palms round the cove
  for (let i = 0; i < 210; i++) {
    const a = i < 110,
      s = a ? T0 + 4 + r() * 84 : PORT2 - 2 - r() * 78,
      l = (a ? 11 : 15) + r() * 22,
      e = r() < 0.5 ? -1 : 1,
      p = path.pos(s, e * l),
      y = (a ? hT : hO)(p.x, p.z),
      k = 0.8 + r() * 1.3,
      c = pick(r, ['#4a9a6a', '#5cae62', '#84b04c', '#d880a0', '#e8c070']);
    const m = at(s, e * l, y);
    leafy(m, atlas, c, 0.34, 0, k * 0.4, 0, k, k * 0.85, k);
    leafy(m, atlas, c, 0.28, k * 0.8, k * 0.2, k * 0.4, k * 0.6, k * 0.55, k * 0.6);
  }
  {
    const far = new Mesher();
    for (let i = 0; i < 46; i++) {
      const a = 1.35 + (i / 45) * 3.7,
        x = 345 + Math.cos(a) * 184 * (1 + (i % 2) * 0.03),
        z = -1455 - Math.sin(a) * 184 * (1 + (i % 2) * 0.03);
      if (shore(x, z) < 4) continue;
      far.at(Mx(x, hO(x, z), z));
      palm(far, 8, '#ffc890');
      sp.add(x + 3, hO(x, z) + 4, z, i % 2 ? SOD : '#ff9ab4', 6, 1.2, 1, r());
    }
    put(far);
  }

  // ---------- on the water ----------
  const wake = (L, W, e = 0.13) => {
    const w = new Mesher();
    for (const q of [-1, 1]) {
      w.set('#a8c8ff', e);
      w.quad([q * W * 2.6 - 0.8, 0.35, L], [q * W * 2.6 + 0.8, 0.35, L], [q * W * 0.4 + 0.5, 0.35, 0], [q * W * 0.4 - 0.5, 0.35, 0]);
    }
    w.set('#bcd4ff', e * 0.7).quad([-W * 0.9, 0.3, L * 0.8], [W * 0.9, 0.3, L * 0.8], [W * 0.4, 0.3, 0], [-W * 0.4, 0.3, 0]);
    return w;
  };
  const yk = new Mesher();
  {
    hull(yk, 27, 5.4, 1.9, '#7a4326', 0.16, '#6a4a30');
    yk.set('#5a3420', 0.2).box(0, 1.7, 0.6, 4.6, 0.3, 18.4, '');
    yk.set('#ffcf8a', 2).box(0, 2, 0.6, 4.2, 1.6, 17.6, 'td');
    yk.set('#4a2a1c', 0.1);
    for (let z = -8; z <= 9.4; z += 2.2) yk.box(0, 2, z, 4.34, 1.6, 0.22, 'td');
    yk.set('#7a4a34', 0.2).quad([-3, 3.6, 10], [3, 3.6, 10], [0, 4.7, 10], [0, 4.7, 10]);
    yk.quad([2.9, 3.6, 10], [2.9, 3.6, -8.8], [0, 4.7, -8.8], [0, 4.7, 10]).quad(
      [-2.9, 3.6, -8.8],
      [-2.9, 3.6, 10],
      [0, 4.7, 10],
      [0, 4.7, -8.8],
    );
    for (let z = -8.6; z <= 10; z += 1.55) for (const e of [-1, 1]) yk.set('#ff3418', 3.6).box(e * 2.95, 2.6, z, 0.62, 0.95, 0.62, '');
    yk.set('#ff3418', 3.2).box(0, 4.3, -10.4, 0.8, 1.2, 0.8, '').set('#ffe0a0', 2.5).box(0, 3, 10.3, 2.4, 0.5, 0.3, '');
  }
  const YB = [
      [70, -905, 52, 0, 1],
      [-70, -1150, 96, 2, -1],
      [15, -1330, 46, 4, 1],
      [430, -1010, 70, 1, -1],
      [70, -760, 44, 3, 1],
      [372, -1400, 48, 5, -1],
      [-120, -900, 60, 2.4, 1],
    ],
    N = YB.length,
    yaks = new THREE.InstancedMesh(yk.build(), mat, N),
    wk = new THREE.InstancedMesh(wake(46, 5).build(), glow, N);
  yaks.frustumCulled = wk.frustumCulled = false;
  put(yaks);
  wk.renderOrder = 9;
  group.add(wk);
  const boat = (m, w, lights) => {
    const g = new THREE.Group(),
      q = new Sparks();
    lights.forEach(a => q.add(...a));
    const a = m.mesh(mat),
      b = q.mesh(sparkM),
      c = w.mesh(glow);
    a.layers.enable(5);
    b.layers.enable(5);
    c.renderOrder = 9;
    g.add(a, b, c);
    group.add(g);
    return g;
  };
  const fy = new Mesher();
  {
    hull(fy, 58, 12, 4.4, '#e4e8f0', 0.32, '#5a5a6a');
    fy.set('#2a5ab0', 0.5).box(0, 3.3, 2, 11.6, 0.7, 44, 'td');
    for (const [y, w, l, z] of [
      [4.4, 10.6, 44, 3],
      [7.4, 9.6, 36, 4],
      [10.4, 7, 14, -4],
    ]) {
      fy.set('#f0f0f4', 0.42).box(0, y, z, w, 3, l, '');
      fy.set('#ffe2ac', 2.4);
      for (let k = -l / 2 + 1.4; k < l / 2 - 0.6; k += 2.6)
        for (const e of [-1, 1]) fy.box((e * w) / 2, y + 0.9, z + k, 0.12, 1.2, 1.7, '');
      fy.set('#ffe2ac', 2).box(0, y + 1, z - l / 2, w * 0.8, 1.1, 0.1, '');
    }
    fy.set('#e85a3a', 0.8).cyl(0, 11, 13, 2, 1.7, 4.6, 10).set('#dde', 0.4).box(0, 13.4, -4, 0.4, 6, 0.4);
  }
  S.ferry = boat(fy, wake(70, 10, 0.2), [
    [0, 20, -4, '#fff', 8, 1.4, 0, 0],
    [-5.6, 11, -8, RED, 7, 1.3, 0, 0],
    [5.6, 11, -8, '#40ff90', 7, 1.3, 0, 0],
    ...Array.from({ length: 16 }, (_, i) => [i % 2 ? 4.6 : -4.6, 11.2, -12 + (i >> 1) * 4.6, '#ffd890', 5, 0.7, 1, i / 16]),
  ]);
  const tg = new Mesher();
  {
    hull(tg, 24, 8, 3.4, '#8a2c28', 0.25);
    tg.set('#f0e6d8', 0.4).box(0, 3.4, -2, 5.4, 3.4, 7, '').box(0, 6.8, -3, 4, 2.6, 3.6, '');
    tg.set('#ffe0a8', 2.4).box(0, 7.4, -3, 4.1, 1.2, 3.7, 'td').box(0, 4.6, -2, 5.5, 0.9, 5.6, 'td');
    tg.set('#e8a030', 0.6).cyl(0, 6.8, 2.4, 1, 0.9, 3.4, 8);
    tg.move(0, 0, 58);
    hull(tg, 56, 14, 3.4, '#4a4a58', 0.2);
    for (let k = -20; k < 22; k += 7) for (const e of [-3.4, 3.4]) tg.set(pick(r, boxesC), 0.25).box(e, 3.4, k, 6, 2.7, 6.3);
    tg.pop().set('#aaa', 0.3).bar([0, 3, 11], [0, 3, 31], 0.2);
  }
  S.tug = boat(tg, wake(96, 7, 0.15), [
    [0, 12, -3, '#fff', 8, 1.3, 0, 0],
    [0, 9, 2, '#ffd890', 5, 1, 0, 0],
    [6, 5, 84, RED, 6, 1.2, 2, 0],
    [-6, 5, 34, '#fff', 5, 1, 0, 0],
  ]);
  {
    const m = new Mesher();
    [
      [40, -1010],
      [-20, -830],
      [-180, -1290],
      [180, -900],
      [470, -760],
      [540, -930],
      [330, -1130],
      [420, -1230],
      [-150, -700],
      [20, -1240],
      [560, -1180],
      [760, -720],
    ].forEach(([x, z], i) => {
      const g = i % 2;
      m.set(g ? '#2a9a5a' : '#d83a2a', 0.4)
        .cyl(x, WY - 0.4, z, 1.6, 1.4, 1.5, 8)
        .cyl(x, WY + 1.1, z, 1, 0.25, 3.4, 6);
      sp.add(x, WY + 5, z, g ? '#40ff90' : '#ff3a28', 9, 1.7, 3, i * 0.31);
    });
    put(m);
  }

  // ---------- planes for Haneda ----------
  const pl = new Mesher();
  {
    pl.push(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
      .set('#cfd6e4', 0.24, 0.2)
      .cyl(0, -16, 0, 1.2, 2.3, 9, 9, false)
      .cyl(0, -7, 0, 2.3, 2.3, 21, 9, false)
      .cyl(0, 14, 0, 2.3, 0.7, 8, 9)
      .pop();
    pl.set('#ffe9c0', 1.2).box(0, 0.5, -2, 4.62, 0.7, 26, 'td');
    pl.set('#aab4c8', 0.22);
    const wing = (e, x, z0, z1, z2, z3, y0, y1) => {
      const a = [e * 2, y0, z0],
        b = [e * 2, y0, z1],
        c = [e * x, y1, z3],
        d = [e * x, y1, z2];
      pl.quad(a, b, c, d).quad(b, a, d, c);
    };
    for (const e of [-1, 1]) {
      wing(e, 22, -5, 3.4, 5, 7.2, -0.8, 0.9);
      wing(e, 8, 12, 15.4, 15.6, 17.4, 0.8, 1.3);
      pl.set('#8890a4', 0.2)
        .box(e * 7, -2.7, -2.4, 2, 2, 4.4, '')
        .set('#aab4c8', 0.22);
    }
    pl.set('#ff8a5a', 0.7).box(0, 2, 13.8, 0.4, 6.4, 4, '');
  }
  const pg = pl.build(),
    pq = new Sparks();
  for (const a of [
    [-22, 1, 6, RED, 10, 2, 0, 0],
    [22, 1, 6, '#40ff80', 10, 2, 0, 0],
    [0, -2.6, 0, RED, 14, 2.8, 3, 0.1],
    [0, 8.6, 15, '#fff', 14, 2.6, 3, 0.6],
    [-3, -1, -10, '#fff6e0', 11, 3.4, 0, 0],
    [3, -1, -10, '#fff6e0', 11, 3.4, 0, 0],
  ])
    pq.add(...a);
  const pqm = pq.mesh(sparkM);
  S.planes = [
    [[1750, 420, -2280], [-1500, 165, -1960], 0],
    [[1750, 420, -2280], [-1500, 165, -1960], 0.5],
    [[1850, 330, -1500], [980, 60, 700], 0.2],
    [[-900, 300, 500], [-1500, 90, -1700], 0.7],
  ].map(([a, b, k]) => {
    const g = new THREE.Group(),
      q = pqm.clone();
    g.add(new THREE.Mesh(pg, mat), q);
    g.children.forEach(c => c.layers.enable(5));
    g.position.set(...a);
    g.lookAt(2 * a[0] - b[0], 2 * a[1] - b[1] * 1 - 0, 2 * a[2] - b[2]);
    g.rotateX(0.09);
    group.add(g);
    return { g, a: V3(...a), b: V3(...b), k, T: V3(...a).distanceTo(V3(...b)) / 62 };
  });

  put(sp.mesh(sparkM));
  // ---------- the water, and the picture it holds ----------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(5600, 5600).rotateX(-Math.PI / 2), waterM);
  water.position.set(270, WY, -950);
  water.renderOrder = 5;
  water.frustumCulled = false;
  group.add(water);
  const RT = new THREE.WebGLRenderTarget(320, 180, {
      type: THREE.HalfFloatType,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
    }),
    vc = new THREE.PerspectiveCamera(),
    q4 = new THREE.Matrix4(),
    v1 = V3(),
    v2 = V3(),
    v3 = V3(),
    old = new THREE.Color();
  vc.layers.set(5);
  waterM.uniforms.uR.value = RT.texture;
  water.onBeforeRender = (R, scene, cam) => {
    const own = cam === S.cam && U.uMirror.value < 0.5 && S.at > 190 && S.at < 2400;
    waterM.uniforms.uHas.value = own ? 1 : 0;
    waterM.uniformsNeedUpdate = true;
    if (!own) return;
    const main = R.getRenderTarget(),
      w = main ? main.width : 640,
      h = main ? main.height : 360,
      k = Math.min(0.6, 560 / w);
    if (RT.width !== ((w * k) | 0) || RT.height !== ((h * k) | 0)) RT.setSize((w * k) | 0, (h * k) | 0);
    q4.extractRotation(cam.matrixWorld);
    v1.setFromMatrixPosition(cam.matrixWorld);
    v2.set(0, 0, -1).applyMatrix4(q4).add(v1);
    v3.set(0, 1, 0).applyMatrix4(q4);
    vc.position.set(v1.x, 2 * WY - v1.y, v1.z);
    vc.up.set(v3.x, -v3.y, v3.z);
    vc.lookAt(v2.x, 2 * WY - v2.y, v2.z);
    vc.near = 1;
    vc.far = cam.far;
    vc.fov = cam.fov;
    vc.aspect = cam.aspect;
    vc.updateProjectionMatrix();
    vc.updateMatrixWorld(true);
    waterM.uniforms.uRM.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(vc.projectionMatrix)
      .multiply(vc.matrixWorldInverse);
    const au = scene.matrixWorldAutoUpdate,
      al = R.getClearAlpha();
    R.getClearColor(old);
    scene.matrixWorldAutoUpdate = false;
    water.visible = false;
    R.setClearColor(0, 0);
    R.setRenderTarget(RT);
    R.state.buffers.depth.setMask(true);
    R.clear();
    R.render(scene, vc);
    R.setClearColor(old, al);
    R.setRenderTarget(main);
    water.visible = true;
    scene.matrixWorldAutoUpdate = au;
  };

  // ---------- movement ----------
  const M = new THREE.Matrix4(),
    M2 = new THREE.Matrix4(),
    a = V3(),
    b = V3(),
    up = V3(0, 1, 0),
    one = V3(1, 1, 1),
    Q = new THREE.Quaternion(),
    LEN = TB - TA - 60;
  const sail = (o, [x, z, R, ph, dir], v, t, y = WY) => {
    const w = ph + (dir * t * v) / R,
      px = x + Math.cos(w) * R,
      pz = z + Math.sin(w) * R,
      ry = Math.atan2(Math.sin(w) * dir, -Math.cos(w) * dir);
    M.makeRotationY(ry).setPosition(px, y + Math.sin(t * 0.9 + ph * 3) * 0.12, pz);
    return M;
  };
  const trackAt = (s, off, out) => {
    const [l, y] = track(s);
    return path.pos(s, l + off, y + 0.05, out);
  };
  return {
    update(dt, t, info) {
      S.cam = info.cam;
      S.at = info.s;
      const rot = t * 0.02;
      S.spin.rotation.z = rot;
      wheelM.uniforms.uRot.value = -rot;
      for (let i = 0; i < 48; i++) {
        const w = rot + (i / 48) * 6.2832;
        S.gond.setMatrixAt(i, M.makeTranslation(Math.cos(w) * (WHEEL.r + 0.4), Math.sin(w) * (WHEEL.r + 0.4), 0));
      }
      S.gond.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < TR; k++) {
        const dir = k % 2 ? -1 : 1,
          u = (((t * 19 * dir + (k * LEN) / TR + 230) % LEN) + LEN) % LEN;
        for (let i = 0; i < 6; i++) {
          const s = TA + 30 + clamp(u + i * 8.9, 0, LEN),
            lead = dir > 0 ? 1 : -1;
          trackAt(s + 4.2 * lead, -1.65 * lead, a);
          trackAt(s - 4.2 * lead, -1.65 * lead, b);
          M2.lookAt(b, a, up);
          Q.setFromRotationMatrix(M2);
          trains.setMatrixAt(k * 6 + i, M.compose(a.add(b).multiplyScalar(0.5), Q, one));
        }
      }
      trains.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < N; i++) {
        sail(null, YB[i], 2.6, t);
        yaks.setMatrixAt(i, M);
        wk.setMatrixAt(i, M);
      }
      yaks.instanceMatrix.needsUpdate = wk.instanceMatrix.needsUpdate = true;
      for (const [o, c, v] of [
        [S.ferry, [0, -1030, 178, 5.2, -1], 5.5],
        [S.tug, [505, -850, 105, 3.4, 1], 3],
      ]) {
        sail(null, c, v, t);
        o.position.setFromMatrixPosition(M);
        o.quaternion.setFromRotationMatrix(M);
      }
      for (const p of S.planes) {
        const u = (t / p.T + p.k) % 1;
        p.g.position.lerpVectors(p.a, p.b, u);
      }
    },
  };
}
const boxesC = ['#b5443a', '#3a72a8', '#c98a35', '#4a8a6a', '#8a8f98'];

export default {
  id: 'bay',
  name: 'Tokyo Bay',
  jp: 'レインボーブリッジ',
  road: 'Rainbow Bridge, Route 11',
  kind: 'bridge',
  d: 2,
  segs: [
    [430, -1 / 215],
    [960, 0],
    [330, 1 / 240],
    [200, 0],
  ],
  sky: ['#dc8480', '#7470b8', '#34479a', '#132060', '#070c30'],
  amb: ['#5a68b4', '#3c3a5c'],
  fog: [0.00046, 1.5, 0.5],
  moon: [-0.632, 0.188, -0.753],
  lamp: { gap: 36, style: 'bridge', color: '#e2ffd8', power: 1 },
  build,
};
