// Shared 3D kit: one night-time material, a geometry builder, a sign atlas and the road path.
// World rules: metres, y up, the road surface is y = 0, driving is on the LEFT (we are in Japan).
import * as THREE from '../vendor/three.module.min.js';
import { SHADE } from './headshadow.js';
export { THREE };

export const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const pick = (r, a) => a[(r() * a.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t;
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const lin = hex => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}; // '#rrggbb' to linear light

// ---------- uniforms shared by every material (one object, so one write updates the world) ----------
export const NL = 12;
export const U = {
  uTime: { value: 0 },
  uSky: { value: Array.from({ length: 5 }, () => V3(0, 0, 0)) },
  uAmb: { value: [V3(0.05, 0.06, 0.12), V3(0.05, 0.03, 0.05)] },
  uMoon: { value: V3(-0.4, 0.5, -0.7).normalize() },
  uMoonCol: { value: V3(0.05, 0.06, 0.1) },
  uFog: { value: V3(0.0022, 1.35, 0.55) },
  uTun: { value: 0 },
  uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 1)) },
  uLampCol: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uHead: { value: V3(0, -99, 0) },
  uHeadDir: { value: V3(0, 0, -1) },
  uHeadCol: { value: V3(0, 0, 0) },
  // shadows from the headlamps (js/headshadow.js): the map, the small map of what is near, and how strong, one texel, looks
  uHsMap: { value: null },
  uHsNear: { value: null },
  uHsK: { value: new THREE.Vector4(0, 0, 1, 0) },
  uCube: { value: null },
  uOpen: { value: 0 },
  uMirror: { value: 0 },
  uTilt: { value: 0 }, // how steeply the road climbs ahead of the headlamps
  uRain: { value: 0 },
  uBeat: { value: 0 },
  uPx: { value: 1 },
  // changing nights (js/nights.js): all nothing on a clear night and in casual mode
  uStorm: { value: 0 },
  uMist: { value: 0 },
  uLate: { value: 0 },
  uBolt: { value: new THREE.Vector4(1, 0, 0, 0) },
  // daybreak (js/ending.js): lamps going out one by one and the sun in the moon's place. Nothing anywhere else
  uDay: { value: 0 },
  uSun: { value: 0 },
  // a blackout (js/blackout.js): middle x and z, how far its edge has come in metres (0: the power is on, as always), how soft the edge is
  uOut: { value: new THREE.Vector4(0, 0, 0, 1) },
  // the season (js/seasons.js): snow lying, ginkgo leaves, cherry petals, summer night. All nothing: the picture as it always was
  uSeason: { value: new THREE.Vector4(0, 0, 0, 0) },
  // house mode's light on the road (js/club-look.js `onRoad`): strength, which show, beat, beats so far; the middle of the road by the car and
  // its way (x, z); metres driven, how the road bends, time, drift; the show's three colours; the tint of the sheen and how much. All nothing without it
  uRave: { value: new THREE.Vector4(0, 0, 0, 0) },
  uRaveAt: { value: new THREE.Vector4(0, 0, 0, -1) },
  uRaveRun: { value: new THREE.Vector4(0, 0, 0, 0) },
  uRaveLat: { value: 0 }, // and how far the car is from it
  uRaveCol: { value: [V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)] },
  uRaveSheen: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFire: { value: V3(0, 0, -1) }, // where the summer fireworks are, seen from here
  // a typhoon (js/typhoon-look.js): all nothing without one. The sky: how much of it there is, the eye, how far the clouds have run,
  // whether it may flash. Where the clouds go. A forked bolt and a transformer going off: way (x, z), brightness, shape. Signs that
  // stutter: round x, z, reach, how much
  uGale: { value: new THREE.Vector4(0, 0, 0, 0) },
  uCloud: { value: new THREE.Vector2(1, 0) },
  uFork: { value: new THREE.Vector4(0, 1, 0, 0) },
  uZap: { value: new THREE.Vector4(0, 1, 0, 0) },
  uFlick: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** What a season lays on a road or pavement (road.js, districts/junction.js; after GLSL, with its band()).
 *  lat: metres from the middle, w: half width, walk: pavement, trees: whether leaves and petals fall here. Changes alb, returns
 *  what glows of its own; cover: how much is snow; wet: how much the dark wheel tracks and slush shine. */
export const GROUND = /* glsl */ `
vec3 seasonGround(inout vec3 alb,out float cover,out float wet,float lat,float s,float w,float walk,float paint,float trees,float inTun){
  cover=0.; wet=0.; vec3 glow=vec3(0.); float al=abs(lat), open=1.-inTun, clear=1.-clamp(paint*2.5,0.,1.);
  if(uSeason.x>0.){ float x=al+(vnoise(vec2(s*.9,lat*1.7))-.5)*.3, narrow=step(w,6.6);
    float track=mix(max(max(band(x,1.3,.38),band(x,2.9,.38)),max(band(x,4.6,.38),band(x,6.2,.38))), max(band(x,1.45,.42),band(x,3.1,.42)),narrow);
    float line=mix(min(min(al,abs(al-3.75)),abs(al-7.05)), min(al,abs(al-w+.5)),narrow);
    float ridge=mix(max(band(x,2.1,.3),band(x,5.4,.34)),band(x,2.3,.34),narrow);
    float d=mix(.26,.4,ridge)*min(1.,.4+2.*uSeason.x); d*=mix(.55,1.,smoothstep(.3,.7,vnoise(vec2(lat*.4,s*.09+4.)))); d=max(d,smoothstep(w-.75,w-.35,al)*1.05); d*=(1.-track)*smoothstep(.16,.4,line); d=mix(d,.76+.3*smoothstep(8.6,7.7,al),walk);
    float n=vnoise(vec2(lat*2.3,s*.55))*.56+vnoise(vec2(lat*8.,s*3.1))*.24+vnoise(vec2(lat*.6,s*.12))*.4-.1;
    float far=smoothstep(.25,.9,fwidth(s)*.8); float c=mix(smoothstep(-.04,.1,n-(1.-d)),clamp(d*.95-.08,0.,1.),far);
    c*=clear*open*uSeason.x; cover=c;
    wet=open*uSeason.x*(1.-c)*(1.-walk);
    alb*=1.-.3*track*wet; // the dark tracks
    alb=mix(alb,vec3(.16,.19,.3),.35*open*uSeason.x*(1.-track)*(1.-walk)*clear*smoothstep(.45,.75,vnoise(vec2(lat*5.,s*1.3)))); // slush
    alb=mix(alb,vec3(.6,.67,.86)*(.86+.28*vnoise(vec2(lat*7.,s*5.))),c); glow+=vec3(.016,.024,.058)*c;
  }
  float fall=max(uSeason.y,uSeason.z)*trees*open;
  if(fall>0.){ float petal=step(uSeason.y,uSeason.z); float cell=mix(.17,.1,petal); vec2 q=vec2(lat,s)/cell, id=floor(q); float h=h21(id+3.), h2=h21(id+11.), h3=h21(id+29.);
    float drift=smoothstep(w-1.7-.9*vnoise(vec2(s*.23,lat)),w-.2,al)*(1.-walk); float patch_=smoothstep(.45,.8,vnoise(vec2(lat*.9,s*.31)));
    float d=mix(.012+.13*patch_*patch_+.78*drift, .1+.3*patch_+.4*smoothstep(8.8,7.7,al), walk);
    vec2 f=fract(q)-.5-(vec2(h2,h3)-.5)*.3; float a=h3*6.283; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;
    f*=1.+.5*h; // no two the same size
    vec2 g=f+vec2(0.,.34); float fan=step(length(g),.8)*step(abs(g.x),g.y*1.25+.01)*(1.-step(abs(f.x),.06)*step(.24,f.y)); // a ginkgo leaf: a fan, split at the top, on a stalk
    fan=max(fan,step(abs(f.x),.055)*step(abs(f.y+.42),.1));
    float shape=mix(fan,step(length(f*vec2(1.,1.7)),.48),petal);
    float far=smoothstep(.2,.75,fwidth(q.x)+fwidth(q.y)); float m=mix(shape*step(h,d*fall),d*.3*fall,far)*(1.-.85*clamp(paint*2.,0.,1.));
    vec3 lc=mix(mix(vec3(.55,.28,.015),vec3(1.,.68,.04),h2), mix(vec3(.82,.4,.56),vec3(1.,.8,.86),h2), petal);
    alb=mix(alb,lc,m); glow+=lc*m*.05;
  }
  return glow; }
// House mode: the light show as lamps would throw it on to the road, and a breath of the picture's colour in what the lamps give. It goes
// in with the lamps, so wet and dry, worn and painted take it as they take any light. x across the road, y ahead of the car, in metres
uniform vec4 uRave,uRaveAt,uRaveRun,uRaveSheen; uniform float uRaveLat; uniform vec3 uRaveCol[3];
vec3 raveTone(float x){ x=fract(x)*3.; float f=smoothstep(0.,1.,fract(x)); return x<1.?mix(uRaveCol[0],uRaveCol[1],f):x<2.?mix(uRaveCol[1],uRaveCol[2],f):mix(uRaveCol[2],uRaveCol[0],f); }
vec3 raveRoad(vec3 P){ vec2 d=P.xz-uRaveAt.xy; float y=dot(d,uRaveAt.zw), x=dot(d,vec2(-uRaveAt.w,uRaveAt.z))-uRaveRun.y*y*y, mine=x-uRaveLat; float there=smoothstep(-16.,-3.,y)*(1.-smoothstep(38.,92.,y)); if(there<=0.) return vec3(0.);
  float run=y+uRaveRun.x, on=run+uRave.w*4., t=uRaveRun.z, k=0., tn=uRaveRun.w, w=uRave.y; // run: lies on the road; on: comes towards the car as well, four metres a beat
  if(w<.5){ vec2 q=vec2(abs(mine)/3.4,on/7.); vec2 a=vec2(q.x+q.y,q.x-q.y), id=floor(a), f=abs(fract(a)-.5)*2.; float e=max(f.x,f.y); k=.06+1.1*(1.-smoothstep(.3,.97,e)); tn+=h21(id)*.9; }
  else if(w<1.5){ vec2 q=vec2(x,run)*vec2(.34,.2); q+=.7*vec2(sin(q.y*1.7+t*.5),sin(q.x*1.9-t*.4)); float n=vnoise(q)*.65+vnoise(q*2.3+t*.15)*.35; k=.25+.5*smoothstep(.35,.7,n)+.8*(1.-smoothstep(0.,.07,abs(n-.5))); tn+=n*1.5; }
  else if(w<2.5){ float f=fract((on+abs(mine)*.8)/16.); k=1.15*smoothstep(0.,.05,f)*(1.-smoothstep(.34,.42,f)); tn+=clamp(f/.4,0.,1.)*.667; }
  else if(w<3.5){ for(int i=0;i<2;i++){ float fi=float(i); vec2 q=vec2(x+t*(i==0?.9:-.6),run+t*1.3)/(i==0?vec2(2.3,3.6):vec2(1.5,2.3))+fi*7.3, id=floor(q), f=fract(q)-.5; float a=h21(id); f+=(vec2(h21(id+3.),h21(id+9.))-.5)*.35; float s=smoothstep(.34,.2,length(f))*step(.42,a)*(i==0?1.5:.8); k=max(k,s); if(s>.01) tn=uRaveRun.w+a*3.; } }
  else if(w<4.5){ float a=abs(fract(on/8.)-.5), b=abs(fract(x/2.5)-.5), fa=fwidth(y)/8., fb=fwidth(x)/2.5; k=1.5*smoothstep(.012+fa,0.,.5-a)+.35*exp(-(.5-a)*22.)+.5*smoothstep(.012+fb,0.,.5-b)*(1.-smoothstep(.1,.4,fb))+.08; tn+=floor(on/8.)*.31; }
  else if(w<5.5){ float r=length(vec2(mine,y*.8)), q=r/15.-uRave.w, f=fract(q); k=1.5*exp(-pow((f-.5)*9.,2.))+.4*exp(-pow((f-.28)*13.,2.)); k*=smoothstep(2.,7.,r); tn-=floor(q)*.3333; }
  else { float q=x*.62+.5*sin(y*.02+t*.2); k=vnoise(vec2(q,on*.035))*1.1+vnoise(vec2(q*2.7+9.,on*.06))*.5; k=1.5*smoothstep(.5,1.25,k)*(.45+.55*smoothstep(0.,40.,y))+.12; tn+=.1+.25*smoothstep(0.,60.,y); }
  return raveTone(tn)*k*there*uRave.x*(.82+.18*uRave.z); }
vec3 raveLamp(vec3 P,vec3 N,vec3 V,float gloss,out vec3 spec){ vec3 l=lampLight(P,N,V,gloss,spec);
  if(uRaveSheen.w>0.){ float a=dot(l,vec3(.3,.59,.11)); vec3 c=uRaveSheen.rgb; l=mix(l,a*c*1.6,uRaveSheen.w)+c*.28*uRaveSheen.w; spec+=c*uRaveSheen.w*.3; }
  if(uRave.x>0.){ vec3 c=raveRoad(P); l+=c*2.; spec+=c*.8; }
  return l; }
// from here on, in the two surfaces that use this, the lamps are these
#define lampLight(P,N,V,g,o) raveLamp(P,N,V,g,o)`;

export const GLSL = /* glsl */ `
#define NL ${NL}
uniform float uTime, uTun, uMirror, uRain, uBeat, uPx, uTilt; uniform vec3 uSky[5], uAmb[2], uMoon, uMoonCol, uFog, uHead, uHeadDir, uHeadCol; uniform vec4 uLamp[NL], uLampCol[NL];
uniform float uStorm, uMist, uLate, uDay, uSun; uniform vec4 uBolt, uOut, uSeason; uniform vec3 uFire;
bool season(){ return dot(uSeason,vec4(1.))>0.; }
// the air of a season, over the night sky and everything that takes its colour from it
vec3 seasonAir(vec3 c,float y){ float l=dot(c,vec3(.3,.59,.11)); c=mix(c,l*vec3(.6,.85,1.55),.6*uSeason.x); c*=mix(vec3(1.),vec3(1.06,.96,1.12),uSeason.z); c*=mix(vec3(1.),vec3(1.1,.98,.8),uSeason.y); return mix(c,c*vec3(.55,.62,.88)+vec3(.085,.022,.028)*(1.-smoothstep(0.,.22,y)),uSeason.w); }
float mist(float d){ return uMist>0.? exp(-max(d-25.,0.)*uMist/85.) : 1.; } // on a foggy night far lights are lost
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float dayOut(vec3 p){ if(uDay<=0.) return 0.; float h=h21(floor(p.xz/17.))*.9; return smoothstep(h,h+.05,uDay); } // this lamp's turn to go out
float power(vec3 p){ if(uOut.z<=0.) return 1.; vec2 b=floor(p.xz/34.),q=abs((b+.5)*34.-uOut.xy); return mix(.02,1.,smoothstep(0.,1.,(max(q.x,q.y)+h21(b+7.3)*30.-uOut.z)/uOut.w+1.)); } // block by block; the same sum is in js/blackout.js
vec3 skyCol(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uSky[0],uSky[1],smoothstep(0.,.09,y)); c=mix(c,uSky[2],smoothstep(.05,.24,y)); c=mix(c,uSky[3],smoothstep(.18,.5,y)); c=mix(c,uSky[4],smoothstep(.42,.95,y)); return season()?seasonAir(c,y):c; }
vec3 fogCol(vec3 d){ return mix(skyCol(vec3(d.x,max(d.y,0.)*.6+.015,d.z)), vec3(.13,.066,.026), uTun); }
float fogAmt(float dist,float y){ float f=1.-exp(-pow(dist*uFog.x,uFog.y)); return f*mix(1.,uFog.z,smoothstep(0.,110.,y)); }
// lamps and neon spill; w of the position is reach, w of the colour is how much it only shines down
vec3 lampLight(vec3 P,vec3 N,vec3 V,float gloss,out vec3 spec){ vec3 sum=vec3(0.); spec=vec3(0.); float ex=mix(8.,90.,gloss);
  for(int i=0;i<NL;i++){ vec3 L=uLamp[i].xyz-P; float d2=dot(L,L),r=uLamp[i].w; if(d2>r*r) continue; float d=sqrt(d2); L/=max(d,.01); float w=1.-d2/(r*r); w=w*w/(1.+d2*.035); w*=mix(1.,smoothstep(-.05,.75,L.y),uLampCol[i].w);
    float nl=max(0.,(dot(N,L)+.25)/1.25); sum+=uLampCol[i].rgb*w*nl; if(gloss>.05){ vec3 H=normalize(L+V); spec+=uLampCol[i].rgb*w*pow(max(dot(N,H),0.),ex)*gloss*3.; } }
  return sum; }
${SHADE}
vec3 headLight(vec3 P,vec3 N){ vec3 v=P-uHead; float a=dot(v,uHeadDir); if(a<.2) return vec3(0.); vec3 rt=normalize(cross(uHeadDir,vec3(0,1,0))); float x=dot(v,rt),k=abs(x)/(a+1.5); float c=1.-smoothstep(.2,.62,k); float cut=1.-smoothstep(0.,.05*a+.35,v.y-uTilt*a-.012*a); float nl=max(dot(N,-normalize(v)),0.)*.85+.15; 
#ifdef HEADSHADOW
  return headBeam(v,N,a,x,rt,nl); }
#else
  return uHeadCol*c*mix(.12,1.,cut)*nl*exp(-a/38.)/(1.+a*.05)*smoothstep(.2,4.,a); }
#endif
`;

const VERT = /* glsl */ `
#ifdef PACKED
attribute vec2 pal; uniform highp sampler2D uPal; // tint and fx out of a table: see pack.js
#else
attribute vec3 tint; attribute vec4 fx;
#endif
varying vec3 vP,vN,vC,vO; varying vec2 vUv; varying vec4 vF;
void main(){
#ifdef PACKED
  int k=int(pal.x+.5)*2; vec4 ta=texelFetch(uPal,ivec2(k&2047,k>>11),0), tb=texelFetch(uPal,ivec2((k&2047)+1,k>>11),0); vec3 tint=ta.rgb; vec4 fx=vec4(ta.a,tb.rgb);
#endif
  vec4 p=vec4(position,1.); vec3 n=normal; vC=tint; vUv=uv; vF=fx; vO=position;
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
#endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vec4 mv=viewMatrix*w;
  // Painted signs (modes 1, 5, 8) lie a few centimetres over their backing, less than the depth buffer can tell apart far away:
  // they flashed. Pulled along the line of sight (same place on screen, nearer in depth), more with distance, 8 cm at most.
  float m=floor(fx.z+.5); if(m==1.||m==5.||m==8.){ float d=length(mv.xyz); mv.xyz*=1.-min(d*d*2e-6,.08)/max(d,1.); }
  gl_Position=projectionMatrix*mv; }`;

// Downtown only (define TOWN): what its signs need. Casual mode's districts compile without any of it.
// A painted picture seen smaller than it was painted is averaged from four places in the pixel on a finer mip level:
// one sample of the blurred level lost whole strokes, and lettering on nothing was cut away with them.
const TOWN_TEX = /* glsl */ `
vec4 signTex(vec2 uv){ vec2 x=dFdx(uv)*1.5,y=dFdy(uv)*1.5,hx=x*.5,hy=y*.5;
  return .25*(textureGrad(uMap,uv+x*.375+y*.125,hx,hy)+textureGrad(uMap,uv-x*.125+y*.375,hx,hy)+textureGrad(uMap,uv+x*.125-y*.375,hx,hy)+textureGrad(uMap,uv-x*.375-y*.125,hx,hy)); }`;
// A pale sign glowed so hard that its bloom swallowed the lettering: signs shine at about two thirds, which keeps the
// ink dark against its board, and what is still brighter than the knee is pressed down, keeping its colour. Far off (the
// skyline) they shine as before. Ginza and Akihabara (x > -5) also hold back tubes and lamps close by, which burned white.
const TOWN_GLOW = /* glsl */ `
  if(mode==1.||mode==5.){ float far=smoothstep(120.,320.,dist); em*=mix(.68,1.,far); float lm=dot(em,vec3(.3,.59,.11)),K=mix(.55,3.,far); if(lm>K) em*=(K+(lm-K)*.15)/lm; alb*=mix(.65,1.,far); }
  else if(vP.x>-5.&&mode<7.){ float hi=max(em.r,max(em.g,em.b)); if(hi>1.) em*=mix((1.+(hi-1.)*.3)/hi,1.,smoothstep(20.,110.,dist)); }`;

const FRAG = /* glsl */ `
precision highp float; varying vec3 vP,vN,vC,vO; varying vec2 vUv; varying vec4 vF; uniform sampler2D uMap; uniform vec3 uPaint; uniform float uEnv, uNoHead, uAlpha, uGlow[4];
uniform vec4 uFlick;
#ifdef CUBE
uniform samplerCube uCube;
#endif
${GLSL}
vec3 warmth(float h){ return h<.42?vec3(1.,.62,.27): h<.66?vec3(1.,.8,.5): h<.84?vec3(.72,.92,.95): h<.94?vec3(1.,.45,.25): vec3(.55,.75,1.); }
// an old neon tube: a slow hum of a few percent, never a blackout
float hum(float s){ return 1.-.04*vnoise(vec2(uTime*1.3,s*53.)); }
// Windows with rooms behind them: the view ray is traced into a little box for each cell
vec3 facade(vec3 wall,vec3 N,vec3 R,out vec3 em){
  vec2 uv=vUv,c=floor(uv),f=fract(uv),fw=max(fwidth(uv),vec2(1e-4)); float seed=floor(vF.w*997.+.5),style=floor(vF.y+.5),bright=vF.x; float lod=smoothstep(.22,.75,max(fw.x,fw.y));
  float rf=h21(vec2(c.y,seed+3.)),r=h21(c+seed*1.7),r2=h21(c*1.3+seed+9.); float dens=.18+.5*h11(seed+1.); dens*=rf<.12?1.9:rf>.82?.18:1.; dens*=1.-uLate*.55; float lit=step(r,dens);
  vec4 q= style<.5?vec4(.2,.26,.8,.8): style<1.5?vec4(.02,.36,.98,.86): style<2.5?vec4(.04,.05,.96,.95): style<3.5?vec4(.28,.08,.72,.94): vec4(.08,.3,.92,.92);
  vec2 a=smoothstep(q.xy-fw*.6,q.xy+fw*.6,f)*(1.-smoothstep(q.zw-fw*.6,q.zw+fw*.6,f)); float win=a.x*a.y; float area=(q.z-q.x)*(q.w-q.y);
  float tone=h11(seed+17.); vec3 pal=warmth(fract(tone*.75+r2*.25)); em=vec3(0.);
  vec3 T=normalize(cross(vec3(0,1,0),N)); vec3 rd=vec3(dot(R,T),R.y,max(dot(R,-N),.05)); vec3 p=vec3(f,0.);
  vec3 t3=vec3(((rd.x>0.?1.:0.)-p.x)/(abs(rd.x)<1e-3?1e-3:rd.x),((rd.y>0.?1.:0.)-p.y)/(abs(rd.y)<1e-3?1e-3:rd.y),1.1/rd.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 h=p+rd*t;
  vec3 room; if(t==t3.y) room= rd.y>0.? vec3(.85)+3.*step(abs(h.x-.5),.28)*step(abs(h.z-.5),.09) : vec3(.22,.16,.12); else if(t==t3.z){ float s=step(h.y,.12+.42*h21(vec2(floor(h.x*5.),seed+c.x*3.+c.y))); room=mix(vec3(.75),vec3(.2,.16,.2),s); if(r2>.7) room=mix(room,vec3(.3,.45,.6),step(abs(h.x-.5),.2)*step(abs(h.y-.62),.13)); } else room=vec3(.5)*(1.-.4*h.z);
  if(r2<.34){ room=vec3(.62)*(.75+.25*step(.5,fract(f.y*14.))); if(r2<.12) room*=mix(.35,1.,step(.5,abs(f.x-.5)*2.+.1)); } // blinds and curtains
  vec3 e=pal*room*(.55+.9*r2)*lit; vec3 mull=vec3(1.-.75*(1.-smoothstep(0.,.03+fw.x,abs(f.x-.5)))*step(style,.5)); vec3 avg=pal*dens*.42*area;
  em=mix(e*mull*win,avg,lod)*bright; vec3 rf3=reflect(R,N); float fr=.06+.5*pow(1.-clamp(dot(-R,N),0.,1.),4.); vec3 sr=skyCol(vec3(rf3.x,abs(rf3.y)*.7+.16,rf3.z)); em+=mix(vec3(dot(sr,vec3(.3,.5,.2)))*vec3(.8,.95,1.25),sr,.35)*fr*mix(win,area,lod)*.85;
  float frame=mix((1.-win)*step(abs(f.x-.5),.5*(q.z-q.x)+.05)*step(abs(f.y-.5*(q.y+q.w)),.5*(q.w-q.y)+.05),0.,lod); vec3 alb=mix(wall*(1.-.35*frame),vec3(.012,.014,.025),mix(win,area,lod)); 
  if(style>3.5){ float rail=step(f.y,.3)*step(.04,f.y); alb*=1.+rail*.5; } return alb; }
#ifdef TOWN
${TOWN_TEX}
#endif
void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 N=normalize(vN); vec3 I=vP-cameraPosition; float dist=length(I); vec3 R=I/dist,V=-R; if(!gl_FrontFacing) N=-N;
  float mode=floor(vF.z+.5),gloss=vF.y,k=vF.x,seed=vF.w; vec3 alb=vC,em=vec3(0.);
#ifdef TOWN
  vec4 town=signTex(vUv); // outside the branch: its slopes must be taken by every pixel alike
#define SIGN town
#else
#define SIGN texture2D(uMap,vUv)
#endif
  if(mode==1.||mode==5.||mode==8.){ vec4 t=SIGN; if(t.a<.5) discard; alb=t.rgb*vC; em=mode==8.?vec3(0.):alb*k; if(mode==5.) em*=hum(seed); }
  else if(mode==2.){ alb=facade(vC,N,R,em); gloss=0.; }
  else if(mode==3.){ em=vC*k*hum(seed); }
  else if(mode==4.){ em=vC*k*smoothstep(.2,.9,sin(uTime*2.6+seed*6.283)*.5+.5); }
  else if(mode==6.){ em=vC*k*(.12+.88*step(.5,fract(seed-uTime*.9))); }
  else if(mode==7.){ alb=vC*uPaint; }
  else if(mode>=10.&&mode<14.){ em=vC*k*uGlow[int(mode)-10]; } // switched lamps on a car: 10 head, 11 tail, 12 brake, 13 indicator
  else em=vC*k;
#ifdef TOWN
${TOWN_GLOW}
#endif
#ifndef SHELTER
#define SHELTER -1e4
#endif
#ifndef CUBE
  if(season()){ float tag=fract(vF.z);
    if(tag>.1&&tag<.4){ // foliage (a quarter added to its mode): the same trees, in the colour of the season
      float lum=dot(alb,vec3(.3,.59,.11)), v=vnoise(vP.xz*.45+vP.y*.7), lit=dot(em,vec3(.3,.59,.11))/max(lum,.02);
      // one bough after another while a season comes: the new colour over the old one, which stays whole beneath it
      vec4 here=step(vec4(1e-4),uSeason), turn=smoothstep(vec4(.5*v),vec4(.5*v+.5),uSeason); turn.z=here.z; turn.w=max(turn.w,here.w*here.y); turn.y=max(turn.y,here.y*here.x);
      alb=mix(alb,mix(vec3(.95,.36,.56),vec3(1.,.74,.82),v)*(lum*1.1+.34),turn.z); lit=mix(lit,max(lit,.42),uSeason.z);
      alb=mix(alb,mix(vec3(.07,.26,.2),vec3(.16,.4,.16),v)*(lum*1.3+.3),turn.w);
      alb=mix(alb,mix(vec3(1.,.56,.02),vec3(1.,.8,.1),v)*(lum*1.4+.22),turn.y);
      if(h21(floor(vP.xz*9.)+floor(vP.y*9.)*17.)<.62*uSeason.x) discard; // bare in winter
      alb=mix(alb,vec3(.46,.52,.7)*(lum*.8+.3),uSeason.x); em=alb*min(lit,1.6)*(1.-.75*uSeason.x); gloss=0.; }
    if(uSeason.x>0.&&vP.y>SHELTER&&N.y>.55&&(mode<3.||mode==8.)&&k<(mode==0.?.45:.9)){ // snow lies on what looks up, thinner towards its edges
      float c=smoothstep(.55,.85,N.y)*smoothstep(.2,.3,vnoise(vP.xz*1.4+vP.y)*.55+vnoise(vP.xz*6.)*.45)*(1.-uTun)*uSeason.x;
      alb=mix(alb,vec3(.6,.67,.86)*(.9+.2*vnoise(vP.xz*11.)),c); em=mix(em,vec3(.016,.024,.058),c); gloss*=1.-c; } }
#endif
  if(uFlick.w>0.&&(mode==1.||mode==3.||mode==5.)){ vec2 d=vP.xz-uFlick.xy; float h=h21(floor(vP.xz/5.)+floor(vP.y/4.)*13.); // a typhoon: the power wavers
    if(h>.55&&dot(d,d)<uFlick.z*uFlick.z) em*=1.-uFlick.w*.92*step(.5,h11(floor(uTime*13.)+h*71.)); }
  if(uLate>0.&&(mode==1.||mode==3.||mode==5.)){ float out_=1.-smoothstep(uLate*.55-.006,uLate*.55,fract(seed*61.7+.77)); em*=1.-.96*out_; alb*=1.-.45*out_; } // 4 a.m.: some signs are off
  if(uDay>0.&&(mode<6.||mode==8.)) em*=1.-.85*dayOut(vP);
#ifndef OWN
  if(uOut.z>0.){ float on=power(vP); em*=max(on,mode==2.&&fract(seed*83.7)>.93?.3:0.); if(mode==1.||mode==5.||mode==8.) alb*=mix(.6,1.,on); } // a few houses have a generator
#endif
  vec3 spec,amb=mix(uAmb[1],uAmb[0],N.y*.5+.5)*(1.-.7*uTun)+vec3(.09,.04,.012)*uTun; vec3 l=amb+uMoonCol*max(dot(N,uMoon),0.)*(1.-uTun)+lampLight(vP,N,V,gloss,spec); if(uNoHead<.5) l+=headLight(vP,N);
  l=l/(1.+.32*max(l.r,max(l.g,l.b))); vec3 col=alb*l; float fr=pow(1.-clamp(dot(N,V),0.,1.),4.);
#ifdef CUBE
  if(gloss>.05){ vec3 rr=reflect(R,N); vec3 e=textureLod(uCube,vec3(rr.x,rr.y,rr.z),(1.-gloss)*5.).rgb; e=min(e,vec3(3.)); col+=e*(gloss*(.1+.75*fr))*uEnv*mix(vec3(1.),alb*2.+.3,.35); }
#else
  if(gloss>.05) col+=skyCol(reflect(R,N))*gloss*(.05+.6*fr);
#endif
  col+=spec*mix(vec3(1.),alb,.3); float fg=fogAmt(dist,vP.y); vec3 fc=fogCol(R); col=mix(col,fc,fg)+em*(1.-fg*.72)*mist(dist);
  gl_FragColor=vec4(col,uAlpha); }`;

/** The world material. Give it an atlas texture if any geometry uses sign()/tex(). car:true adds live reflections.
 *  own: has its own battery, so a blackout leaves it alone, as with cars. */
export function nightMaterial({ map = null, car = false, paint = null, side = THREE.FrontSide, town = false, own = car } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side,
    defines: { ...(car && { CUBE: 1 }), ...(town && { TOWN: 1 }), ...(own && { OWN: 1 }) },
    uniforms: {
      ...U,
      uMap: { value: map },
      uPaint: { value: V3(...(paint || [1, 1, 1])) },
      uEnv: { value: 1 },
      uNoHead: { value: 0 },
      uAlpha: { value: 1 },
      uGlow: { value: [1, 1, 0, 0] },
    },
  });
}
/** Additive light: lamp cones, beams, halos on the ground. Vertex tint * fx.x, fading by uv.y (1 = bright end) and by view angle when fx.y > 0. */
export function glowMaterial({ own = false } = {}) {
  return new THREE.ShaderMaterial({
    defines: own ? { OWN: 1 } : {},
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: VERT,
    uniforms: { ...U, uGlow: { value: [1, 1, 0, 0] } },
    fragmentShader: `precision highp float; varying vec3 vP,vN,vC,vO; varying vec2 vUv; varying vec4 vF; uniform float uGlow[4]; ${GLSL}
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 I=vP-cameraPosition; float d=length(I); float a=vF.x*pow(clamp(vUv.y,0.,1.),1.7); if(vF.y>0.) a*=pow(abs(dot(normalize(vN),I/d)),1.5); if(vF.z>.5&&vF.z<1.5) a*=pow(max(0.,1.-length(vUv-.5)*2.),2.)/max(pow(clamp(vUv.y,.001,1.),1.7),.001); if(vF.z>=10.) a*=uGlow[int(vF.z+.5)-10]; a*=smoothstep(.3,3.,d); gl_FragColor=vec4(vC*a*(1.-fogAmt(d,vP.y)*.8)*mist(d)*(1.-dayOut(vP)),1.);
#ifndef OWN
    gl_FragColor.rgb*=power(vP);
#endif
  }`,
  });
}
/** See-through glass with sky reflections; at rain it beads. */
export function glassMaterial({ tint = [0.02, 0.03, 0.05], alpha = 0.45, drops = 0 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: VERT,
    uniforms: { ...U, uTint: { value: V3(...tint) }, uA: { value: alpha }, uDrops: { value: drops }, uWipe: { value: 0 } },
    fragmentShader: `precision highp float; varying vec3 vP,vN,vC,vO; varying vec2 vUv; varying vec4 vF; uniform samplerCube uCube; uniform vec3 uTint; uniform float uA,uDrops,uWipe; ${GLSL}
  void main(){ if(uMirror>.5&&vP.y<.03) discard; vec3 N=normalize(vN),R=normalize(vP-cameraPosition); if(dot(N,R)>0.) N=-N; float fr=pow(1.-clamp(dot(N,-R),0.,1.),3.); vec3 e=min(textureLod(uCube,reflect(R,N),.6).rgb,vec3(2.5)); vec3 sp; vec3 l=lampLight(vP,N,-R,.9,sp); vec3 c=uTint+e*(.06+.6*fr)+sp*.4; float a=uA+fr*.35;
    if(uDrops*uRain>.01){ vec2 q=vO.xy*34.; vec2 id=floor(q),f=fract(q)-.5; float h=h21(id+floor(uTime*.7+h21(id)*9.)); float s=step(h,.34*uRain)*smoothstep(.34,.12,length(f+.25*(vec2(h21(id+3.),h21(id+7.))-.5))); vec3 pr=min(textureLod(uCube,normalize(vec3(R.xy+f*.9,R.z)),1.).rgb,vec3(2.)); c=mix(c,pr*1.3+.05,s*uDrops); a=mix(a,.85,s*uDrops); }
    gl_FragColor=vec4(c,clamp(a,0.,1.)); }`,
  });
}

// ---------- geometry builder ----------
/** Collects triangles with colour and material settings into one BufferGeometry. All state setters chain. */
export class Mesher {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.f = [];
    this.i = [];
    this.M = new THREE.Matrix4();
    this.st = [];
    this.col = [1, 1, 1];
    this.fx = [0, 0, 0, 0];
    this._v = V3(0, 0, 0);
    this._nm = new THREE.Matrix3();
  }
  /** colour as '#hex' or linear [r,g,b]; emit = glow strength (0 none, 1 lit window, 3+ neon tube); gloss 0..1; mode see MODES; seed 0..1 */
  set(color, emit = 0, gloss = 0, mode = 0, seed = 0) {
    if (color) this.col = typeof color === 'string' ? lin(color) : color;
    this.fx = [emit, gloss, mode, seed];
    return this;
  }
  /** Load a matrix (e.g. path.frame(s, lateral, y, yaw)). Local axes: +x right of travel, +y up, -z forward. */
  at(matrix) {
    this.M.copy(matrix);
    return this;
  }
  push(matrix) {
    this.st.push(this.M.clone());
    this.M.multiply(matrix);
    return this;
  }
  move(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
    return this.push(
      new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(s, s, s)),
    );
  }
  pop() {
    this.M.copy(this.st.pop());
    return this;
  }
  vert(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const w = this._v.set(x, y, z).applyMatrix4(this.M);
    this.p.push(w.x, w.y, w.z);
    this._nm.setFromMatrix4(this.M);
    w.set(nx, ny, nz).applyMatrix3(this._nm).normalize();
    this.n.push(w.x, w.y, w.z);
    this.u.push(u, v);
    this.c.push(...this.col);
    this.f.push(...this.fx);
    return this.p.length / 3 - 1;
  }
  /** Flat quad, corners counter-clockwise seen from the front: bottom-left, bottom-right, top-right, top-left. uv = [u0,v0,u1,v1] */
  quad(a, b, c, d, uv = [0, 0, 1, 1]) {
    const e1 = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      e2 = V3(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
      n = e1.cross(e2).normalize();
    const i = this.vert(...a, n.x, n.y, n.z, uv[0], uv[1]);
    this.vert(...b, n.x, n.y, n.z, uv[2], uv[1]);
    this.vert(...c, n.x, n.y, n.z, uv[2], uv[3]);
    this.vert(...d, n.x, n.y, n.z, uv[0], uv[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  tri(a, b, c) {
    const n = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      .cross(V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]))
      .normalize();
    const i = this.vert(...a, n.x, n.y, n.z);
    this.vert(...b, n.x, n.y, n.z);
    this.vert(...c, n.x, n.y, n.z);
    this.i.push(i, i + 1, i + 2);
    return this;
  }
  /** Box standing on y0, centred on x,z. skip: string of faces to leave out, from 'l r f b t d' (left right front(-z) back(+z) top down) */
  box(x, y0, z, w, h, d, skip = 'd') {
    const a = x - w / 2,
      b = x + w / 2,
      e = z - d / 2,
      g = z + d / 2,
      t = y0 + h,
      k = c => !skip.includes(c);
    if (k('b')) this.quad([a, y0, g], [b, y0, g], [b, t, g], [a, t, g]);
    if (k('f')) this.quad([b, y0, e], [a, y0, e], [a, t, e], [b, t, e]);
    if (k('l')) this.quad([a, y0, e], [a, y0, g], [a, t, g], [a, t, e]);
    if (k('r')) this.quad([b, y0, g], [b, y0, e], [b, t, e], [b, t, g]);
    if (k('t')) this.quad([a, t, g], [b, t, g], [b, t, e], [a, t, e]);
    if (k('d')) this.quad([a, y0, e], [b, y0, e], [b, y0, g], [a, y0, g]);
    return this;
  }
  /** Vertical cylinder/cone standing on y0 */
  cyl(x, y0, z, r0, r1, h, seg = 8, caps = true) {
    const s = this.p.length / 3,
      sl = (r0 - r1) / h;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2,
        c = Math.cos(a),
        q = Math.sin(a);
      this.vert(x + c * r0, y0, z + q * r0, c, sl, q, i / seg, 0);
      this.vert(x + c * r1, y0 + h, z + q * r1, c, sl, q, i / seg, 1);
    }
    for (let i = 0; i < seg; i++) {
      const o = s + i * 2;
      this.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
    if (caps && r1 > 0) {
      const m = this.vert(x, y0 + h, z, 0, 1, 0);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        this.vert(x + Math.cos(a) * r1, y0 + h, z + Math.sin(a) * r1, 0, 1, 0);
        if (i) this.i.push(m, m + i + 1, m + i);
      }
    }
    return this;
  }
  /** Straight bar between two points: w thick (round if seg > 4) */
  bar(a, b, w, seg = 4) {
    const A = V3(...a),
      B = V3(...b),
      d = B.clone().sub(A),
      L = d.length();
    if (L < 1e-4) return this;
    const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize());
    this.push(new THREE.Matrix4().compose(A, q, V3(1, 1, 1)));
    if (seg <= 4) this.box(0, 0, 0, w, L, w, '');
    else this.cyl(0, 0, 0, w / 2, w / 2, L, seg);
    return this.pop();
  }
  /** Pipe or cable through points [[x,y,z],...] */
  tube(pts, r = 0.05, seg = 5) {
    for (let i = 0; i + 1 < pts.length; i++) this.bar(pts[i], pts[i + 1], r * 2, seg);
    return this;
  }
  /** Smooth surface through a grid of points grid[row][col] = [x,y,z]; front side: rows go up, columns go right. closed joins last column to first */
  surface(grid, closed = false, flip = false) {
    const R = grid.length,
      C = grid[0].length,
      s = this.p.length / 3,
      N = Array.from({ length: R * C }, () => V3(0, 0, 0)),
      P = grid.flat().map(p => V3(...p)),
      T = [];
    for (let r = 0; r + 1 < R; r++)
      for (let c = 0; c + (closed ? 0 : 1) < C; c++) {
        const a = r * C + c,
          b = r * C + ((c + 1) % C),
          d = a + C,
          e = b + C;
        for (const t of flip
          ? [
              [a, d, b],
              [b, d, e],
            ]
          : [
              [a, b, d],
              [b, e, d],
            ]) {
          const n = P[t[1]].clone().sub(P[t[0]]).cross(P[t[2]].clone().sub(P[t[0]]));
          t.forEach(k => N[k].add(n));
          T.push(t);
        }
      }
    P.forEach((p, k) => {
      const n = N[k].normalize();
      this.vert(p.x, p.y, p.z, n.x, n.y, n.z, (k % C) / (C - 1), Math.floor(k / C) / (R - 1));
    });
    T.forEach(t => this.i.push(s + t[0], s + t[1], s + t[2]));
    return this;
  }
  /** Append any three.js geometry */
  geo(g, matrix) {
    if (matrix) this.push(matrix);
    const P = g.attributes.position,
      N = g.attributes.normal,
      T = g.attributes.uv,
      s = this.p.length / 3;
    for (let i = 0; i < P.count; i++)
      this.vert(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), T ? T.getX(i) : 0, T ? T.getY(i) : 0);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(s + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.i.push(s + i);
    if (matrix) this.pop();
    return this;
  }
  /** Rectangle from the atlas standing upright at x,y0,z facing +z (rotate with move()). rect from Atlas; h defaults from the rect's proportions */
  sign(rect, x, y0, z, w, h = (w * rect.h) / rect.w, both = false) {
    if (Math.round(this.fx[2]) === 1 || Math.round(this.fx[2]) === 8) {
      // kept for what follows too: the back of a two-faced sign goes dark with its front
      const p = this._v.set(x, y0, z).applyMatrix4(this.M),
        n = Math.sin(p.x * 12.9898 + p.y * 78.233 + p.z * 37.719) * 43758.5453;
      this.fx = [this.fx[0], this.fx[1], this.fx[2], n - Math.floor(n)];
    }
    this.quad([x - w / 2, y0, z], [x + w / 2, y0, z], [x + w / 2, y0 + h, z], [x - w / 2, y0 + h, z], rect.uv);
    if (both) this.quad([x + w / 2, y0, z], [x - w / 2, y0, z], [x - w / 2, y0 + h, z], [x + w / 2, y0 + h, z], rect.uv);
    return this;
  }
  /** Building body with lit rooms: box whose walls carry windows. style 0 punched, 1 ribbon, 2 curtain wall, 3 tall slots, 4 balconies */
  building(x, y0, z, w, h, d, { wall = '#3a3448', style = 0, seed = 0.5, bright = 1, cw = 3, fh = 3.4, roof = '#1c1a26', skip = '' } = {}) {
    const nx = Math.max(1, Math.round(w / cw)),
      nz = Math.max(1, Math.round(d / cw)),
      ny = Math.max(1, Math.round(h / fh)),
      a = x - w / 2,
      b = x + w / 2,
      e = z - d / 2,
      g = z + d / 2,
      t = y0 + h,
      keep = [this.col, this.fx],
      k = c => !skip.includes(c);
    this.set(wall, bright, style, 2, seed);
    const o = Math.floor(seed * 50);
    if (k('b')) this.quad([a, y0, g], [b, y0, g], [b, t, g], [a, t, g], [0, 0, nx, ny]);
    if (k('f')) this.quad([b, y0, e], [a, y0, e], [a, t, e], [b, t, e], [o + 40, 0, o + 40 + nx, ny]);
    if (k('l')) this.quad([a, y0, e], [a, y0, g], [a, t, g], [a, t, e], [o + 80, 0, o + 80 + nz, ny]);
    if (k('r')) this.quad([b, y0, g], [b, y0, e], [b, t, e], [b, t, g], [o + 120, 0, o + 120 + nz, ny]);
    this.set(roof);
    if (k('t')) {
      this.quad([a, t, g], [b, t, g], [b, t, e], [a, t, e]);
      this.set(wall);
      this.box(x, t, e + 0.15, w, 0.7, 0.3)
        .box(x, t, g - 0.15, w, 0.7, 0.3)
        .box(a + 0.15, t, z, 0.3, 0.7, d)
        .box(b - 0.15, t, z, 0.3, 0.7, d);
    }
    [this.col, this.fx] = keep;
    return this;
  }
  get empty() {
    return !this.i?.length;
  }
  build() {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('uv', F(this.u, 2));
    g.setAttribute('tint', F(this.c, 3));
    g.setAttribute('fx', F(this.f, 4));
    g.setIndex(
      this.p.length / 3 > 65535
        ? new THREE.BufferAttribute(new Uint32Array(this.i), 1)
        : new THREE.BufferAttribute(new Uint16Array(this.i), 1),
    );
    g.computeBoundingSphere();
    // The lists are far bigger than what was just made from them, and district builders stay reachable from their
    // updates: let them go. A Mesher is built once.
    this.p = this.n = this.u = this.c = this.f = this.i = null;
    return g;
  }
  mesh(material) {
    return new THREE.Mesh(this.build(), material);
  }
}
export const MODES = {
  plain: 0,
  tex: 1,
  windows: 2,
  neonFlicker: 3,
  beacon: 4,
  texFlicker: 5,
  chase: 6,
  paint: 7,
  texLit: 8,
  headlamp: 10,
  taillamp: 11,
  brakelamp: 12,
  indicator: 13,
};

/** Geometry split along the road so far chunks can be culled: chunks.at(s) returns the Mesher for that stretch. */
export class Chunks {
  constructor(len = 90) {
    this.len = len;
    this.map = new Map();
  }
  at(s) {
    const k = Math.floor(s / this.len);
    if (!this.map.has(k)) this.map.set(k, new Mesher());
    return this.map.get(k);
  }
  addTo(group, material, order = 0) {
    for (const m of this.map.values())
      if (!m.empty) {
        const o = m.mesh(material);
        o.renderOrder = order;
        group.add(o);
      }
    return group;
  }
}

// ---------- sign atlas ----------
const FONT = 'DotGothic16, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
export class Atlas {
  /** bold: boxed signs are struck again a pixel right and down, so strokes survive distance and glow (downtown) */
  constructor(size = 2048, { bold = false } = {}) {
    this.bold = bold;
    this.size = size;
    this.cv = document.createElement('canvas');
    this.cv.width = this.cv.height = size;
    this.g = this.cv.getContext('2d', { willReadFrequently: true });
    this.x = 2;
    this.y = 2;
    this.row = 0;
    this.cache = {};
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.magFilter = THREE.NearestFilter;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.tex.anisotropy = 4;
    this.tex.generateMipmaps = true;
  }
  /** Paint your own w x h pixel tile with a 2D context (origin at the tile's corner). Returns a rect for Mesher.sign()/quad uv. */
  draw(w, h, fn) {
    w = Math.ceil(w);
    h = Math.ceil(h);
    if (this.x + w + 2 > this.size) {
      this.x = 2;
      this.y += this.row + 3;
      this.row = 0;
    }
    if (this.y + h + 2 > this.size) throw new Error('atlas full');
    const { x, y, g, size: S } = this;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.imageSmoothingEnabled = false;
    fn(g, w, h);
    g.restore();
    this.x += w + 3;
    this.row = Math.max(this.row, h);
    this.tex.needsUpdate = true;
    const e = 0.02;
    return { x, y, w, h, uv: [(x + e) / S, 1 - (y + h - e) / S, (x + w - e) / S, 1 - (y + e) / S] };
  }
  /** Crisp pixel lettering onto a context */
  static text(g, s, x, y, color, size = 16, vertical = false) {
    // one canvas for all words: a new one for each took the browser up to a fifth of a second to clear up, all in one frame
    const chars = [...s],
      m = (Atlas._t ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
    m.font = `${size}px ${FONT}`;
    const w = vertical ? size : Math.ceil(m.measureText(s).width),
      h = vertical ? size * chars.length : Math.ceil(size * 1.05);
    m.canvas.width = w;
    m.canvas.height = h;
    m.font = `${size}px ${FONT}`;
    m.fillStyle = color;
    const b = Math.round(size * 0.86);
    if (vertical)
      chars.forEach((c, i) =>
        'ー－〜'.includes(c)
          ? m.fillRect(size * 0.44, i * size + size * 0.1, Math.max(1, size * 0.12), size * 0.8)
          : m.fillText(c, 0, i * size + b),
      );
    else m.fillText(s, 0, b);
    const d = m.getImageData(0, 0, w, h);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 100 ? 255 : 0;
    m.putImageData(d, 0, 0);
    g.drawImage(m.canvas, x, y);
    return { w, h };
  }
  static measure(s, size = 16) {
    const m = (Atlas._m ||= document.createElement('canvas').getContext('2d'));
    m.font = `${size}px ${FONT}`;
    return Math.ceil(m.measureText(s).width);
  }
  /** Boxed sign. fg/bg/frame are '#hex'; vertical stacks the characters. The same options return the same rect. */
  sign(s, { fg = '#ff5a6e', bg = '#1a0d18', frame = null, size = 16, pad = 5, vertical = false, sub = null, subSize = 12 } = {}) {
    const key = JSON.stringify([s, fg, bg, frame, size, pad, vertical, sub]);
    if (this.cache[key]) return this.cache[key];
    const n = [...s].length,
      tw = vertical ? size : Atlas.measure(s, size),
      th = vertical ? size * n : size,
      sw = sub ? Atlas.measure(sub, subSize) : 0,
      w = Math.max(tw, sw) + pad * 2,
      h = th + pad * 2 + (sub ? subSize + 3 : 0);
    return (this.cache[key] = this.draw(w, h, g => {
      g.fillStyle = frame || fg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = bg;
      g.fillRect(2, 2, w - 4, h - 4);
      const strikes = this.bold ? [0, 1] : [0];
      for (const dx of strikes) for (const dy of strikes) Atlas.text(g, s, Math.round((w - tw) / 2) + dx, pad + dy, fg, size, vertical);
      if (sub) Atlas.text(g, sub, Math.round((w - sw) / 2), pad + th + 3, fg, subSize);
    }));
  }
}

// ---------- the road's centre line ----------
/** Built from [length, curvature] pairs; curvature is 1/radius, positive bends right. Flat (y = 0) unless climb() gives it hills. */
export class Path {
  constructor(segs, start = { x: 0, z: 0, a: 0 }) {
    this.step = 1;
    this.pt = [];
    let { x, z, a } = start;
    this.len = segs.reduce((t, q) => t + q[0], 0);
    let k = 0;
    const ks = [];
    for (const [l, c] of segs) for (let i = 0; i < l; i++) ks.push(c);
    for (let i = 0; i <= this.len + 1; i++) {
      this.pt.push([x, z, a]);
      let m = 0,
        n = 0;
      for (let j = -14; j <= 14; j += 2) {
        m += ks[clamp(i + j, 0, ks.length - 1)];
        n++;
      }
      k = m / n;
      a += k;
      x += Math.sin(a);
      z -= Math.cos(a);
    }
  }
  /** Height of the road and how steeply it climbs (metres per metre, + = up along s). Every road is flat unless climb() was called.
   *  The road never banks: across it, the height is the same. */
  y(s) {
    if (!this.hs) return 0;
    const t = clamp(s, 0, this.len),
      i = Math.floor(t);
    return this.hs[i] + (this.hs[i + 1] - this.hs[i]) * (t - i);
  }
  slope(s) {
    if (!this.hs) return 0;
    const t = clamp(s, 0, this.len),
      i = Math.floor(t);
    return this.gs[i] + (this.gs[i + 1] - this.gs[i]) * (t - i);
  }
  /** Give the road its hills: [[s, gradient]...], eased from one to the next */
  climb(knots) {
    const n = Math.ceil(this.len) + 2;
    this.hs = new Float64Array(n);
    this.gs = new Float64Array(n);
    let k = 0;
    for (let s = 0; s < n; s++) {
      while (k < knots.length - 2 && s > knots[k + 1][0]) k++;
      const [a, p] = knots[k],
        [b, q] = knots[k + 1],
        t = clamp((s - a) / (b - a), 0, 1);
      this.gs[s] = p + (q - p) * t * t * (3 - 2 * t);
      if (s) this.hs[s] = this.hs[s - 1] + (this.gs[s] + this.gs[s - 1]) / 2;
    }
    return this;
  }
  /** Centre point, height and heading at distance s: {x, y, z, a}. Forward is (sin a, -cos a), right is (cos a, sin a). */
  at(s) {
    const t = clamp(s, 0, this.len),
      i = Math.floor(t),
      f = t - i,
      p = this.pt[i],
      q = this.pt[i + 1],
      ex = s - t;
    const a = p[2] + (q[2] - p[2]) * f;
    return {
      x: p[0] + (q[0] - p[0]) * f + Math.sin(a) * ex,
      y: this.hs ? this.y(s) : 0,
      z: p[1] + (q[1] - p[1]) * f - Math.cos(a) * ex,
      a,
    };
  }
  /** World position at distance s, lat metres to the right of the centre line (negative = left), y above the road */
  pos(s, lat = 0, y = 0, out = V3(0, 0, 0)) {
    const p = this.at(s),
      x = p.x + Math.cos(p.a) * lat,
      z = p.z + Math.sin(p.a) * lat;
    return out.set(x, y + (this.ground && Math.abs(lat) > 12 ? this.ground(x, z) : p.y), z); // ground(x, z): downtown, off the street
  }
  /** Matrix at that place, upright on a slope too. Local -z is forward along the road, +x is right; yaw turns it (Math.PI/2 makes local +z face right... see faceRoad) */
  frame(s, lat = 0, y = 0, yaw = 0) {
    const p = this.at(s);
    return new THREE.Matrix4().makeRotationY(-p.a + yaw).setPosition(p.x + Math.cos(p.a) * lat, y + p.y, p.z + Math.sin(p.a) * lat);
  }
  /** Matrix whose local +z looks at the road from that side: use it for shopfronts, signs, people. Local +x then runs along the kerb. */
  faceRoad(s, lat, y = 0) {
    return this.frame(s, lat, y, lat < 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  curve(s) {
    return (this.at(s + 4).a - this.at(s - 4).a) / 8;
  }
}

/** Lay a car that has just been placed and turned on the flat along the slope of the road. psi: its heading against the road */
export function lean(g, path, s, lat, psi) {
  const k = path.hs ? path.slope(s) / (1 - path.curve(s) * lat) : 0; // the inside of a bend is shorter, so steeper
  if (!k) return;
  const up = k / Math.hypot(1, k),
    c = Math.cos(psi),
    q = Math.sin(psi),
    nose = Math.asin(c * up),
    flat = Math.cos(Math.asin(up));
  g.rotation.order = 'YXZ';
  g.rotation.set(nose, -path.at(s).a - Math.atan2(q, c * flat), Math.asin((-q * up) / Math.cos(nose)));
}
