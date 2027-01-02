// What a typhoon looks like (the rules: js/typhoon.js). Three draw calls of its own, made once, on the first night of one:
//   spume   white water: sheets racing over the road, the front of a gust, water torn off roofs, rails and lorries, waves over the
//           wall by the sea, and in the eye the mist over a steaming road
//   flying  leaves, newspapers and plastic bags
//   rolling an umbrella blown inside out, a paper lantern and a sign board along the pavement
// The sky (torn clouds, the eye, forked lightning, a transformer going off) is drawn by the sky dome in js/render.js, the rain
// that flies by its rainField, and the signs that flicker by the world's material in js/kit.js: here they only get their values.
// All of it is looks: nothing is solid, nothing draws from the traffic's chance, and without a typhoon every value is nothing.
import { THREE, U, GLSL, V3, clamp, rng } from './kit.js';
import { aside } from './seasons.js';
import { SHED, UNDER } from './render.js';
import { ROAD } from './net.js';
import { PLACE } from './shonan.js';
import { TOP } from './garageroad.js';
import { HALL } from './warehouse.js';

const { sin, cos, abs, min, max, floor, hypot, sign, PI, exp, atan2 } = Math,
  smooth = x => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x)),
  fr = x => x - floor(x);

// ---------- how many of each ----------
const BY_LEVEL = [1, 1, 0.8, 0.6, 0.45, 0.35]; // picture quality, js/quality.js, as what falls in a season
const SHEET = 0,
  FRONT = 1,
  TORN = 2,
  WAVE = 3,
  MIST = 4,
  SPUME = [420, 280, 360, 780, 140], // 1980 puffs: 3960 triangles
  EMS = 10, // places water is torn from: 2 lorries, 4 along the rails, 4 up on the roofs
  WAVES = 6,
  LEAVES = 230,
  PAPERS = 22,
  BAGS = 10,
  FRONT_LEAVES = 70, // of the leaves: these come with the gust
  THINGS = 6;

/** Where the sea is beside a road: [from, to, side] (-1 left, 1 right, 0 both) */
const SEAS = {
  bay: [[0, 1e5, 0]],
  wangan: [
    [1150, 1230, -1],
    [2800, 3040, 0],
    [3040, 4800, 1],
    [8600, 11150, 0],
    [11150, 12600, 1],
  ],
  shonan: [
    [PLACE.beach[0], PLACE.beach[1], -1],
    [PLACE.sands[0], PLACE.sands[1], -1],
    [PLACE.harbour[0], PLACE.harbour[1], -1],
    [PLACE.bridge[0], PLACE.bridge[1], 0],
  ],
};
/** Roads with a rail or a low wall the wind can take water off, and roads with houses close by */
const RAILED = { shinjuku: 1, bay: 1, wangan: 1, shonan: 1, chuodo: 1, daikoku: 1, tama: 1, kurokami: 1, skyline: 1, pass: 1 },
  HOUSED = road => road === 'roppongi' || road === 'shibuya' || road === 'asakusa' || ROAD[road]?.di === 3;

// ---------- spume ----------
const spumeShader = {
  vertexShader: `attribute vec4 seed; attribute float type;
uniform vec4 uG, uFront, uFrontK, uEm[${EMS}], uWave[${WAVES}], uIn[${WAVES}]; uniform vec3 uWind, uDrift;
varying vec2 q; varying float a; varying vec3 vP, vL; varying float vS; ${GLSL}
void main(){
  q=position.xy; vS=seed.w; vec3 c=cameraPosition, p=vec3(0.), axis=vec3(0.,1.,0.); float wide=0., high=0.; a=0.;
  vec3 dw=normalize(uWind+vec3(1e-4,0.,0.)); float sp=length(uWind);
  if(type<.5){ // sheets over the road, in bands that race
    vec3 B=vec3(46.,1.,46.); p=seed.xyz*B; p.xz+=uDrift.xz*(1.15+seed.w*.5); p.xz=mod(p.xz-c.xz,B.xz)-B.xz*.5+c.xz;
    float band=vnoise((p.xz-uDrift.xz*1.45)*vec2(.13,.13)); band=smoothstep(.42,.72,band);
    p.y=uG.z+.06+seed.y*seed.y*seed.y*.75*band; axis=dw; wide=1.1+seed.w*1.9; high=.07+.2*seed.y*band;
    float d=length(p.xz-c.xz); a=.72*band*uG.x*(1.-smoothstep(15.,23.,d))*smoothstep(2.5,8.,d);
  } else if(type<1.5){ // the front of a gust: a low wall of spray that comes across from windward
    float t=uFront.w-seed.w*.35; vec3 al=vec3(-uFrontK.z,0.,uFrontK.x), fw=vec3(uFrontK.x,0.,uFrontK.z);
    p=uFront.xyz+al*(seed.x-.5)*30.+fw*(t*13.-seed.y*seed.y*6.);
    float h=seed.z*seed.z*2.6*(.4+.6*smoothstep(0.,.5,t))+.15*sin(t*9.+seed.x*30.); p.y+=h; axis=normalize(fw+vec3(0.,(seed.z-.4)*.5,0.));
    wide=.8+seed.y*1.6+t*.5; high=.16+.5*seed.z*seed.y;
    a=.5*uFrontK.y*smoothstep(0.,.25,t)*(1.-smoothstep(1.1,2.1,t))*(1.-h*.22);
  } else if(type<2.5){ // water torn off a roof, a rail, a lorry
    vec4 e=uEm[int(seed.z*${EMS}.)]; float t=fract(uTime*(.75+.5*seed.w)+seed.x*7.);
    vec3 side=vec3(-dw.z,0.,dw.x); p=e.xyz+side*(seed.y-.5)*(3.+t*2.)+dw*t*(3.+sp*.45*(.6+.8*seed.w)); p.y+=t*(.4+1.6*seed.x*seed.w)-t*t*2.4;
    axis=normalize(dw+vec3(0.,.25-t*.7,0.)); wide=.35+t*(1.+seed.w); high=.05+t*.28*seed.y; a=1.1*e.w*(1.-t)*smoothstep(0.,.08,t);
  } else if(type<3.5){ // a wave over the wall: up, over the road, and lying there as foam
    int i=int(seed.z*${WAVES}.); vec4 w=uWave[i], n=uIn[i]; float t=w.w-seed.w*seed.w*.45; if(t>0.&&w.w<5.){
      vec3 in_=vec3(n.x,0.,n.z), al=vec3(-n.z,0.,n.x); float up=(5.+seed.y*8.5)*(.6+.5*fract(seed.x*17.)), go=1.5+fract(seed.y*31.)*5.5;
      float land=(up+sqrt(up*up+2.*9.8*max(0.,w.y-uG.z)))/9.8, tf=min(t,land), on=max(t-land,0.);
      float drop=step(.4,fract(seed.y*13.7)); // sheets of water, and the drops they break into
      p=w.xyz+al*((seed.x-.5)*(8.+tf*5.)+sin(seed.x*19.)*.8)+in_*(go*tf+sin(seed.x*43.)*.6+on*1.4*(1.-on*.3)); p.y+=up*tf*(1.+.12*drop)-4.9*tf*tf; p+=dw*tf*tf*1.6;
      float foam=step(land,t); axis=foam>0.?in_:normalize(vec3(in_.x*go,up-9.8*tf,in_.z*go)+al*(seed.x-.5)*3.);
      wide=mix(mix(.6+tf*1.1*seed.y,.22+.3*seed.y,drop),1.3+seed.y,foam); high=mix(mix(.35+tf*.85*seed.y,.045+.04*seed.x,drop),.1,foam); p.y=max(p.y,uG.z+.08);
      a=n.y*mix(mix(.36,1.4,drop)*(1.-smoothstep(.8,1.9,t))+.08,.42*(1.-smoothstep(0.,1.2,on)),foam); } }
  else { // the eye: a light mist lifting off the warm road
    vec3 B=vec3(44.,1.,44.); p=seed.xyz*B; p.x+=uTime*.22+sin(uTime*.2+seed.w*20.); p.z+=uTime*.13; p.xz=mod(p.xz-c.xz,B.xz)-B.xz*.5+c.xz;
    float t=fract(uTime*(.07+.05*seed.w)+seed.y*5.); p.y=uG.z+.05+t*(.5+seed.y*1.3); axis=normalize(vec3(seed.w-.5,0.,.5-seed.x)); wide=1.4+t*2.; high=.3+t*.7;
    float d=length(p.xz-c.xz); a=uG.y*.34*sin(t*3.1416)*(1.-smoothstep(14.,22.,d))*smoothstep(3.,8.,d); }
  vec3 to=p-c; float dd=length(to); a*=(1.-uTun)*smoothstep(1.6,5.,dd)*(1.-.45*smoothstep(18.,55.,dd));
  if(a<=.002){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec3 ax=normalize(axis), sd=cross(ax,to/max(dd,.01)); sd=normalize(sd+vec3(0.,1e-4,0.));
  vP=p; vec3 s; vec3 l=lampLight(p,vec3(0.,1.,0.),vec3(0.,1.,0.),0.,s)*.5+headLight(p,normalize(uHead-p))*.14+uAmb[0]*1.1+vec3(.045,.052,.075)+uBolt.w*vec3(.22,.26,.42);
  vL=l/(1.+.5*max(l.r,max(l.g,l.b)));
  gl_Position=projectionMatrix*viewMatrix*vec4(p+ax*position.x*wide+sd*position.y*high,1.); }`,
  fragmentShader: `precision highp float; varying vec2 q; varying float a; varying vec3 vP, vL; varying float vS; ${GLSL} ${UNDER}
void main(){ if(uMirror>.5||sheltered(vP)) discard; float r=1.-dot(q,q); if(r<=0.) discard;
  float n=vnoise(vec2(q.x*2.6-uTime*3.+vS*40.,q.y*3.5+vS*17.)), m=vnoise(vec2(q.x*7.+vS*9.,q.y*9.-uTime*2.));
  float k=r*smoothstep(.18,.85,n*.7+m*.45)*1.5; gl_FragColor=vec4(vL*a*k,1.); }`,
};

// ---------- leaves, newspapers, bags ----------
const flyShader = {
  vertexShader: `attribute vec4 seed; attribute float type; // 0 leaf, 1 newspaper, 2 bag; +4: comes with the gust
uniform vec4 uG, uFly, uFront, uFrontK; uniform vec3 uWind, uDrift;
varying vec2 q; varying float a, vT, vS; varying vec3 vP, vL; ${GLSL}
vec3 turn(vec3 v,vec3 k,float an){ float c=cos(an), s=sin(an); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
void main(){
  float gusty=step(3.5,type), t_=type-4.*gusty; vT=t_; vS=seed.w; q=position.xy; vec3 c=cameraPosition, p; a=0.;
  float settle=uFly.y, ph=seed.w*40.+seed.x*13., T=uTime*(1.-.93*settle);
  float ground=step(fract(seed.w*7.31),.34+.3*step(.5,t_)*step(t_,1.5)); // some skitter along the road
  if(gusty<.5){ vec3 B=vec3(30.,1.,30.); p=seed.xyz*B; p.xz+=uDrift.xz*(.55+.45*fract(seed.y*9.))*(1.-.4*ground);
    p.x+=sin(T*(1.1+seed.y)+ph)*1.1; p.z+=cos(T*(.8+seed.x)+ph*1.7)*1.1; p.xz=mod(p.xz-c.xz,B.xz)-B.xz*.5+c.xz;
    float h=pow(seed.y,1.6)*(t_>1.5?6.5:t_>.5?4.5:5.)+.7*sin(T*(1.7+seed.z)+ph)+.35*sin(T*4.3+ph*2.);
    h=mix(h,abs(sin(T*(3.+seed.x*3.)+ph))*.22*seed.z,ground);
    p.y=uG.z+mix(max(h,.04),.025,settle); a=uFly.x;
    if(seed.z*.999>uFly.z) a=0.; }
  else { float t=uFront.w-seed.w*.5; vec3 al=vec3(-uFrontK.z,0.,uFrontK.x), fw=vec3(uFrontK.x,0.,uFrontK.z);
    p=uFront.xyz+al*(seed.x-.5)*26.+fw*(t*(13.+seed.y*5.)-seed.y*6.); p.y+=abs(sin(t*(2.5+seed.z*3.)+ph))*(.3+seed.z*2.2);
    a=uFrontK.y*step(0.,t)*(1.-step(2.2,t)); }
  float dd=length(p-c); a*=(1.-uTun)*(1.-smoothstep(13.,15.5,length(p.xz-c.xz))*(1.-gusty))*smoothstep(1.4,3.6,dd);
  if(a<=.01){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float size=t_<.5? .09+.08*fract(seed.x*23.) : t_<1.5? .3+.1*seed.x : .28+.1*seed.x; size=max(size,dd*.0018*uPx)*smoothstep(0.,.25,a);
  vec3 o=vec3(position.xy,0.); vec3 n=vec3(0.,0.,1.);
  float flap=sin(T*(8.+seed.z*5.)+ph);
  if(t_<.5){ o.y*=.62; o.z=o.x*o.x*.3; }
  else if(t_<1.5){ o.x*=1.3; o.y*=.9; float w=1.-.75*settle; o.z=(sin(o.x*2.4+T*9.+ph)*.28+o.x*o.y*.45*flap)*w; n=normalize(vec3(-cos(o.x*2.4+T*9.+ph)*.6*w,-o.x*.4*flap,1.)); }
  else { float b=(1.-o.x*o.x*.8)*(1.-o.y*o.y*.8); o.x*=1.-.28*max(0.,o.y)+.12*flap*o.y; o.z=b*(.55+.25*flap)*(seed.z<.5?1.:-1.); n=normalize(vec3(o.x*.7,o.y*.7,1.)); o*=vec3(1.,mix(1.,.35,settle),1.); }
  vec3 k=normalize(vec3(seed.x-.5,seed.y-.3,seed.z-.5)+vec3(0.,.01,0.)); float spin=T*(2.+seed.z*5.)*(t_>1.5?.35:t_>.5?.6:1.)*(seed.x<.5?-1.:1.)+ph;
  float lie=max(settle,ground*step(.5,t_)*step(t_,1.5)*.6);
  vec3 flat_=turn(o.xzy*vec3(1.,1.,-1.),vec3(0.,1.,0.),ph), nf=vec3(0.,1.,0.);
  o=mix(turn(o,k,spin),flat_,lie); n=normalize(mix(turn(n,k,spin),nf,lie));
  p+=o*size; vP=p; vec3 V=normalize(c-p); if(dot(n,V)<0.) n=-n;
  vec3 s; vec3 l=lampLight(p,n,V,0.,s)*1.15+headLight(p,normalize(uHead-p))*.5+mix(uAmb[1],uAmb[0],n.y*.5+.5)*1.2+vec3(.05,.052,.07)+uBolt.w*vec3(.3,.34,.5);
  vL=l/(1.+.4*max(l.r,max(l.g,l.b)));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `precision highp float; varying vec2 q; varying float a, vT, vS; varying vec3 vP, vL; ${GLSL} ${UNDER}
void main(){ if(uMirror>.5||sheltered(vP)) discard; vec3 col;
  if(vT<.5){ if(abs(q.y)>(1.-q.x*q.x)*(.75+.25*sin(q.x*13.+vS*9.))&&!(q.x<-.6&&abs(q.y)<.08)) discard;
    col=vS<.45?vec3(.13,.2,.05):vS<.75?vec3(.42,.2,.03):vec3(.55,.4,.05); col*=1.-.45*step(abs(q.y),.07); col=col*(vL*1.6+.06); }
  else if(vT<1.5){ if(abs(q.x)>.97||abs(q.y)>.97-.05*step(.5,fract(q.x*9.+vS*5.))) discard;
    float ink=step(.5,fract(q.y*11.))*step(abs(fract(q.x*1.6+.5)-.5),.4)*step(q.y,.42); float head=step(.52,q.y)*step(q.y,.8)*step(abs(q.x),.78)*step(.35,h21(floor(q*vec2(9.,3.))+vS*30.));
    float photo=step(abs(q.x+.4),.34)*step(abs(q.y+.4),.3); col=vec3(.62,.6,.52)*(1.-.35*ink-.75*head); col=mix(col,vec3(.18,.18,.2)*(.6+h21(floor(q*14.))),photo); col=col*(vL*1.5+.03); }
  else { float handle=step(.55,q.y)*step(abs(abs(q.x)-.52),.17); if(q.y>.58&&handle<.5) discard; if(abs(q.x)>.9-.08*sin(q.y*7.+vS*9.)) discard;
    float fold=vnoise(q*vec2(6.,2.5)+vS*20.); if(fold<.3&&mod(gl_FragCoord.x+gl_FragCoord.y,2.)<1.) discard; // thin plastic: half seen through
    col=vec3(.66,.7,.76)*(.6+.7*fold); col=mix(col,vec3(.12,.42,.36),step(abs(q.y+.12),.13)*.85); col=mix(col,vec3(.8,.3,.12),step(abs(q.y+.34),.05)); col*=vL*1.5+.04; }
  col=mix(col,fogCol(normalize(vP-cameraPosition)),fogAmt(length(vP-cameraPosition),vP.y)); gl_FragColor=vec4(col,1.); }`,
};

// ---------- umbrella, lantern, sign board ----------
const rollShader = {
  vertexShader: `attribute vec3 tint; attribute float shape, glow; attribute vec4 at, rot; // at: where, which shape; rot: a quaternion
varying vec3 vP, vC; varying float vG, vK; ${GLSL}
vec3 qr(vec4 r,vec3 v){ return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v); }
void main(){ if(abs(at.w-shape)>.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec3 p=qr(rot,position)+at.xyz, n=qr(rot,normal), V=normalize(cameraPosition-p); if(dot(n,V)<0.) n=-n; vP=p; vC=tint; vG=glow; vK=shape;
  vec3 s; vec3 l=lampLight(p,n,V,.5,s)*1.1+headLight(p,n)*.6+mix(uAmb[1],uAmb[0],n.y*.5+.5)*1.3+vec3(.05,.055,.075)+uBolt.w*vec3(.3,.34,.5);
  l=l/(1.+.35*max(l.r,max(l.g,l.b))); vC=tint*l+s*.25+tint*glow; if(shape<.5) vC=vC*.75+skyCol(reflect(-V,n))*.4+s*.5+pow(1.-abs(dot(n,V)),2.)*vec3(.2,.24,.36);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `precision highp float; varying vec3 vP, vC; varying float vG, vK; ${GLSL} ${UNDER}
void main(){ if(uMirror>.5||uTun>.5||sheltered(vP)) discard; vec3 col=mix(vC,fogCol(normalize(vP-cameraPosition)),fogAmt(length(vP-cameraPosition),vP.y)); gl_FragColor=vec4(col,1.); }`,
};

/** The three things that roll, in one geometry: every instance draws one of them */
function thingsGeometry() {
  const pos = [],
    nor = [],
    col = [],
    shp = [],
    glo = [];
  let shape = 0;
  const c = new THREE.Color(),
    a = V3(),
    b = V3(),
    tri = (p, hex, glow = 0) => {
      a.set(...p[1]).sub(V3(...p[0]));
      b.set(...p[2]).sub(V3(...p[0]));
      a.cross(b).normalize();
      c.set(hex);
      for (const v of p) {
        pos.push(...v);
        nor.push(a.x, a.y, a.z);
        col.push(c.r, c.g, c.b);
        shp.push(shape);
        glo.push(glow);
      }
    },
    quad = (p, q, r, s, hex, glow) => (tri([p, q, r], hex, glow), tri([p, r, s], hex, glow)),
    box = (x, y, z, w, h, d, hex, glow) => {
      const X = [x - w / 2, x + w / 2],
        Y = [y - h / 2, y + h / 2],
        Z = [z - d / 2, z + d / 2],
        v = (i, j, k) => [X[i], Y[j], Z[k]];
      quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), hex, glow);
      quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), hex, glow);
      quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), hex, glow);
      quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), hex, glow);
      quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0), hex, glow);
      quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), hex, glow);
    };
  // 0: a convenience store umbrella of clear vinyl, blown inside out: a cup on ribs that point up, two of them broken over
  const N = 8,
    tip = i => {
      const an = (i / N) * PI * 2,
        bad = i === 2 || i === 5;
      return [cos(an) * (bad ? 0.62 : 0.5), bad ? (i === 2 ? -0.06 : 0.5) : 0.3 + 0.04 * sin(i * 5), sin(an) * (bad ? 0.62 : 0.5)];
    },
    mid = i => {
      const an = (i / N) * PI * 2;
      return [cos(an) * 0.3, 0.04, sin(an) * 0.3];
    };
  for (let i = 0; i < N; i++) {
    const m0 = mid(i),
      m1 = mid((i + 1) % N),
      t0 = tip(i),
      t1 = tip((i + 1) % N),
      sag = [(t0[0] + t1[0]) * 0.36, (t0[1] + t1[1]) * 0.36, (t0[2] + t1[2]) * 0.36];
    tri([[0, -0.02, 0], m0, m1], i & 1 ? '#b9cde0' : '#8fa6c0');
    quad(m0, t0, sag, m1, i & 1 ? '#d4e4f2' : '#8ca4be');
    tri([m1, sag, t1], i & 1 ? '#bcd0e4' : '#7890ac');
    // the ribs, dark, sticking out past the cloth
    const rib = (p, q) => quad(p, q, [q[0], q[1] + 0.022, q[2]], [p[0], p[1] + 0.022, p[2]], '#39424f');
    rib([0, -0.02, 0], m0);
    rib(m0, t0);
    rib(t0, [t0[0] * 1.2, t0[1] * 1.22, t0[2] * 1.2]);
  }
  box(0, -0.3, 0, 0.022, 0.62, 0.022, '#c8ced6');
  box(0, 0.16, 0, 0.022, 0.34, 0.022, '#c8ced6');
  box(0, -0.62, 0, 0.04, 0.06, 0.04, '#e8e8e0');
  box(0.04, -0.66, 0, 0.1, 0.04, 0.04, '#e8e8e0');
  box(0.085, -0.62, 0, 0.035, 0.08, 0.04, '#e8e8e0');
  // 1: a red paper lantern off some stall, still faintly alight
  shape = 1;
  const ring = [
      [-0.3, 0.13],
      [-0.22, 0.22],
      [-0.1, 0.27],
      [0.03, 0.28],
      [0.16, 0.25],
      [0.27, 0.16],
      [0.31, 0.11],
    ],
    L = 10,
    at = (j, i) => [cos((i / L) * PI * 2) * ring[j][1], ring[j][0], sin((i / L) * PI * 2) * ring[j][1]];
  for (let j = 0; j + 1 < ring.length; j++)
    for (let i = 0; i < L; i++)
      quad(at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i), j & 1 ? '#e0301c' : '#b81c12', j & 1 ? 0.55 : 0.34);
  box(0, -0.34, 0, 0.27, 0.08, 0.27, '#14100e');
  box(0, 0.35, 0, 0.23, 0.08, 0.23, '#14100e');
  box(0, 0, 0.29, 0.09, 0.22, 0.012, '#1a0806'); // the black stroke of paint on its belly
  // 2: a standing sign from outside a bar, painted in bands
  shape = 2;
  box(0, 0, 0, 0.62, 0.92, 0.07, '#2a3148');
  for (const z of [0.042, -0.042]) {
    box(0, 0.24, z, 0.5, 0.3, 0.01, '#f0e2b8', 0.12);
    box(-0.08, 0.27, z * 1.2, 0.24, 0.07, 0.01, '#8a1c2c');
    box(0.06, 0.17, z * 1.2, 0.3, 0.035, 0.01, '#243050');
    box(0, -0.07, z, 0.5, 0.1, 0.01, '#e8566a', 0.18);
    box(0, -0.24, z, 0.4, 0.05, 0.01, '#6ad0d8', 0.15);
  }
  for (const x of [-0.28, 0.28]) box(x, -0.52, 0, 0.05, 0.14, 0.09, '#8a8f9a');
  const g = new THREE.InstancedBufferGeometry(),
    f = (arr, n) => new THREE.Float32BufferAttribute(arr, n);
  g.setAttribute('position', f(pos, 3));
  g.setAttribute('normal', f(nor, 3));
  g.setAttribute('tint', f(col, 3));
  g.setAttribute('shape', f(shp, 1));
  g.setAttribute('glow', f(glo, 1));
  return g;
}

/** A grid of n by n squares from -1 to 1, drawn `count` times, with four numbers and a type for each */
function cards(n, count, typeOf, salt) {
  const g = new THREE.InstancedBufferGeometry(),
    pos = [],
    idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push((i / n) * 2 - 1, (j / n) * 2 - 1, 0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      idx.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const r = rng(salt),
    seed = new Float32Array(count * 4),
    type = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = r();
    // mixed through the list, so that drawing fewer leaves out a little of everything
    type[i] = typeOf(fr((i + 0.5) * 0.6180339887), i);
  }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  g.setAttribute('type', new THREE.InstancedBufferAttribute(type, 1));
  g.instanceCount = 0;
  return g;
}

function mesh(g, shader, uniforms, order, extra) {
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({ ...shader, uniforms: { ...U, ...SHED, ...uniforms }, side: THREE.DoubleSide, ...extra }),
  );
  m.frustumCulled = false;
  m.renderOrder = order;
  m.layers.set(3); // as rain: never in the rear mirror or the reflections on a car
  m.visible = false;
  return m;
}

const vec4s = n => Array.from({ length: n }, () => new THREE.Vector4());

export function createStorm({ scene, camp, rain, traffic }) {
  let made = null,
    live = false, // something of ours is set
    last = null, // S.t at the frame before
    road = null;
  const rand = rng(6767),
    b = { s: 0, lat: 0, speed: 0, psi: 0 },
    o = { x: 0, y: 0, z: 0, a: 0 },
    wind = V3(1, 0, 0), // blowing to, metres a second
    drift = V3(), // how far the air has gone, wrapped
    E = () => camp.E,
    front = { age: 9, warned: false, origin: new THREE.Vector4(0, 0, 0, 9), k: new THREE.Vector4(1, 0, 0, 0) },
    ems = { s: new Float64Array(EMS).fill(-1e9), at: vec4s(EMS) },
    waves = { t: new Float64Array(WAVES), s: new Float64Array(WAVES), at: vec4s(WAVES), in: vec4s(WAVES) },
    zap = { t: 9, wait: 6, a: 0 },
    flick = { t: 9, was: 0 },
    bolt = { was: 0, fork: false, seed: 0 },
    things = Array.from({ length: THINGS }, () => ({ on: 0, s: 0, lat: 0, y: 0, vs: 0, vl: 0, vy: 0, roll: 0, shape: 0, yaw: 0, age: 0 })),
    turnQ = new THREE.Quaternion(),
    rollQ = new THREE.Quaternion(),
    UP = V3(0, 1, 0),
    axis = V3();
  let sky = 0, // how much of the storm there is to see
    cloudRun = 0;

  /** The road at s, into o: no garbage, unlike path.at */
  function on(path, s) {
    const t = clamp(s, 0, path.len),
      i = floor(t),
      f = t - i,
      p = path.pt?.[i],
      q = p && (path.pt[i + 1] || p);
    if (!p) return Object.assign(o, path.at(s));
    o.a = p[2] + (q[2] - p[2]) * f;
    o.x = p[0] + (q[0] - p[0]) * f + sin(o.a) * (s - t);
    o.z = p[1] + (q[1] - p[1]) * f - cos(o.a) * (s - t);
    o.y = path.y(s);
    return o;
  }
  /** A place beside the road, into a vector */
  function place(path, s, lat, y, out) {
    on(path, s);
    out.x = o.x + cos(o.a) * lat;
    out.z = o.z + sin(o.a) * lat;
    out.y = o.y + y;
    return out;
  }
  const halfAt = (s, side) => {
    const far = ROAD[E().S.road]?.far;
    return far?.half ? far.half(s, side) : E().S.road === 'pass' ? 5 : 7.6;
  };

  function make() {
    const u = {
        uG: { value: new THREE.Vector4(0, 0, 0, 0) }, // sheets, mist, the road's height, gust
        uWind: { value: wind },
        uDrift: { value: drift },
        uFront: { value: front.origin },
        uFrontK: { value: front.k },
      },
      spume = cards(
        1,
        SPUME.reduce((a, b) => a + b),
        f => {
          let sum = 0;
          const all = SPUME.reduce((a, b) => a + b);
          return SPUME.findIndex(n => (sum += n / all) > f);
        },
        771,
      ),
      fly = cards(
        2,
        LEAVES + PAPERS + BAGS,
        (f, i) => {
          const all = LEAVES + PAPERS + BAGS,
            t = f < LEAVES / all ? 0 : f < (LEAVES + PAPERS) / all ? 1 : 2;
          return t + (t === 0 && fr(i * 0.7548776662) < FRONT_LEAVES / LEAVES ? 4 : 0);
        },
        4423,
      ),
      roll = thingsGeometry(),
      at = new THREE.InstancedBufferAttribute(new Float32Array(THINGS * 4), 4),
      rot = new THREE.InstancedBufferAttribute(new Float32Array(THINGS * 4), 4);
    at.setUsage(THREE.DynamicDrawUsage);
    rot.setUsage(THREE.DynamicDrawUsage);
    roll.setAttribute('at', at);
    roll.setAttribute('rot', rot);
    roll.instanceCount = 0;
    const m = {
      u,
      at,
      rot,
      spume: mesh(spume, spumeShader, { ...u, uEm: { value: ems.at }, uWave: { value: waves.at }, uIn: { value: waves.in } }, 51, {
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        forceSinglePass: true,
      }),
      // no blending at all: so that the headlamps' shadow map (js/headshadow.js) leaves them out, and they are drawn once
      fly: mesh(fly, flyShader, { ...u, uFly: { value: new THREE.Vector4(0, 0, 0, 0) } }, 2, { blending: THREE.NoBlending }),
      roll: mesh(roll, rollShader, {}, 2, { blending: THREE.NoBlending }),
    };
    scene.add(m.spume, m.fly, m.roll);
    return m;
  }

  /** Nothing of the typhoon is left anywhere */
  function off() {
    last = null;
    if (!live) return;
    live = false;
    U.uGale.value.set(0, 0, 0, 0);
    U.uFork.value.set(0, 1, 0, 0);
    U.uZap.value.set(0, 1, 0, 0);
    U.uFlick.value.set(0, 0, 0, 0);
    const r = rain.material.uniforms;
    r.uWind.value.set(0, 0, 0, 0);
    r.uDrift.value.set(0, 0, 0);
    drift.set(0, 0, 0);
    front.age = 9;
    front.k.y = 0;
    front.warned = false;
    road = null;
    sky = 0;
    if (made) made.spume.visible = made.fly.visible = made.roll.visible = false;
  }

  /** Water torn from lorries, rails and roofs */
  function emitters(dir, k, gust, path, housed, railed) {
    const len = path.len,
      side = camp.storm.side < 0 ? -1 : 1, // blowing to; windward is the other side
      strength = k * (0.35 + 0.65 * gust);
    // two lorries (or buses) near by
    let n = 0;
    for (const t of traffic()) {
      if (n >= 2) break;
      if (!t.on || t.len < 6.5 || !t.o.group.visible || abs(t.s - b.s) > 90) continue;
      const p = t.o.group.position;
      ems.at[n++].set(p.x, p.y + 3, p.z, strength * 1.2);
    }
    while (n < 2) ems.at[n++].w = 0;
    for (let i = 2; i < EMS; i++) {
      const roof = i >= 6,
        gap = roof ? 27 : 19,
        j = roof ? i - 6 : i - 2,
        e = ems.at[i];
      let s = ems.s[i];
      const ahead = (s - b.s) * dir;
      if (ahead < -14 || ahead > gap * 4 + 6 || s < -1e8) {
        s = b.s + dir * (((((j * gap + 6 - b.s * dir) % (gap * 4)) + gap * 4) % (gap * 4)) - 8);
        ems.s[i] = s;
        const lat = roof
          ? -side * (13 + rand() * 2.5) * (j & 1 ? -1 : 1)
          : j & 1
            ? side * (halfAt(s, side) + 0.6)
            : -side * (halfAt(s, -side) + 0.9);
        place(path, s, lat, roof ? 7 + rand() * 7 : 1.15, e);
      }
      e.w = s < 0 || s > len || (roof ? !housed : !railed) ? 0 : strength * (roof ? 1 : 0.75);
    }
  }

  /** Waves that break over the wall */
  function surf(dt, dir, k, path, lv) {
    const list = SEAS[E().S.road],
      side = camp.storm.side < 0 ? 1 : -1; // windward
    for (let i = 0; i < WAVES; i++) {
      const w = waves.at[i];
      if (w.w < 5) w.w += dt;
      if ((waves.t[i] -= dt) > 0) continue;
      waves.t[i] = 2.6 + rand() * 3.4;
      if (!list || k < 0.2 || i >= WAVES * lv) continue;
      const s = b.s + dir * (10 + ((i * 17) % WAVES) * 13 + rand() * 9);
      let sd = 0;
      for (const [a, z, which] of list) if (s > a && s < z) sd = which || (rand() < 0.75 ? side : -side);
      if (!sd || s < 2 || s > path.len - 2 || ROAD[E().S.road]?.far?.roofed?.(s)) continue;
      const lat = sd * (halfAt(s, sd) + 2.6);
      place(path, s, lat, -0.6, w);
      w.w = 0;
      on(path, s);
      waves.in[i].set(-sd * cos(o.a), min(1, k * 1.25), -sd * sin(o.a), 0);
    }
  }

  /** The umbrella, the lantern, the sign board */
  function rollers(dt, dir, k, settle, gust, path, lv) {
    const st = camp.storm,
      side = st.side < 0 ? -1 : 1,
      { at, rot } = made,
      A = at.array,
      R = rot.array,
      many = max(1, Math.round(THINGS * lv * (E().calm ? 0.5 : 1)));
    let n = 0;
    for (let i = 0; i < THINGS; i++) {
      const t = things[i];
      const ahead = (t.s - b.s) * dir;
      if (!t.on || ahead < -14 || ahead > 110 || abs(t.lat) > 15 || t.s < 1 || t.s > path.len - 1) {
        if (i >= many || k < 0.25) {
          t.on = 0;
          continue;
        }
        const shape = [0, 1, 2, 0, 1, 2][i],
          fresh = !t.on;
        t.on = 1;
        t.shape = shape;
        t.s = b.s + dir * (fresh ? 9 + i * 12 + rand() * 6 : 45 + rand() * 55);
        // on the pavement; the umbrella comes out over the road
        t.lat = shape === 0 ? -side * (3 + rand() * 7) : -side * (8.4 + rand() * 2.8) * (rand() < 0.7 ? 1 : -1);
        t.y = rand() * 2;
        t.vs = dir * (rand() - 0.5) * 2 + st.along * (3 + rand() * 4) * dir;
        t.vl = side * (shape === 0 ? 2.4 + rand() * 2.4 : 0.15 + rand() * 0.6);
        if (shape !== 0) t.vs = (rand() < 0.5 ? -1 : 1) * (2.5 + rand() * 3);
        t.vy = 0;
        t.yaw = rand() * 6.28;
        t.roll = rand() * 6;
        t.age = fresh ? 9 : 0;
      }
      const go = 1 - settle,
        rest = t.shape === 0 ? 0.52 : t.shape === 1 ? 0.28 : 0.4;
      t.age += dt;
      t.s += t.vs * dt * go * (0.6 + gust);
      t.lat += t.vl * dt * go * (0.4 + 1.4 * gust);
      t.vy -= 9.8 * dt;
      t.y += t.vy * dt;
      if (t.y <= 0) {
        t.y = 0;
        // another hop
        t.vy = go > 0.4 && t.vy < -0.5 ? (t.shape === 0 ? 1.5 : 0.8) + rand() * (t.shape === 2 ? 1 : 2.4) * (0.5 + gust) : 0;
      }
      t.roll += dt * go * (t.shape === 2 ? 3.2 : 5.5) * (0.5 + gust);
      // never into the camera: over it
      const near = (t.s - b.s) * dir;
      if (near > -9 && near < 4 && abs(t.lat - b.lat) < 1.8) t.lat += sign(t.lat - b.lat || 1) * dt * 9;
      on(path, t.s);
      A[n * 4] = o.x + cos(o.a) * t.lat;
      A[n * 4 + 1] = o.y + t.y + rest;
      A[n * 4 + 2] = o.z + sin(o.a) * t.lat;
      A[n * 4 + 3] = t.shape;
      // tumbles about an axis that lies across its way
      turnQ.setFromAxisAngle(UP, t.yaw + t.roll * 0.17);
      axis.set(cos(t.yaw), 0.15, sin(t.yaw)).normalize();
      // the board slaps over and over, the others roll; in the calm they lie down
      rollQ.setFromAxisAngle(axis, settle > 0.6 ? (t.shape === 0 ? 2.5 : PI / 2) : t.roll);
      rollQ.multiply(turnQ);
      R[n * 4] = rollQ.x;
      R[n * 4 + 1] = rollQ.y;
      R[n * 4 + 2] = rollQ.z;
      R[n * 4 + 3] = rollQ.w;
      if (settle > 0.6) A[n * 4 + 1] = o.y + (t.shape === 0 ? 0.42 : t.shape === 1 ? 0.27 : 0.06);
      n++;
    }
    made.roll.geometry.instanceCount = n;
    made.roll.visible = n > 0;
    at.needsUpdate = rot.needsUpdate = true;
  }

  /** What the sky and the houses do: lightning, the transformer, the signs, the light of it all */
  function lights(dt, cam, st, k, eye, calm) {
    const b = U.uBolt.value,
      look = cam.matrixWorld.elements,
      heading = atan2(-look[10], -look[8]); // of the camera, as an angle in x and z
    // a flash begins: more often than not it has a shape, somewhere in front
    if (b.w > 0.01 && bolt.was <= 0.01) {
      bolt.fork = !calm && rand() < 0.65;
      bolt.seed = rand() * 97;
      if (bolt.fork) {
        const a = heading + (rand() - 0.5) * 1.3;
        b.x = cos(a);
        b.y = sin(a);
      }
    }
    bolt.was = b.w;
    const flash = calm ? 0 : b.w;
    U.uFork.value.set(b.x, b.y, bolt.fork ? flash : 0, bolt.seed);
    if (flash > 0) {
      // its light on the houses and the wet road: nights.js writes the ambient light anew before every picture
      const amb = U.uAmb.value,
        f = flash * (1 - E().S.tun);
      amb[0].x += f * 0.15;
      amb[0].y += f * 0.18;
      amb[0].z += f * 0.31;
      amb[1].x += f * 0.09;
      amb[1].y += f * 0.11;
      amb[1].z += f * 0.2;
      for (const c of U.uSky.value) {
        c.x += f * 0.022;
        c.y += f * 0.028;
        c.z += f * 0.06;
      }
    }
    // a transformer on a pole, far off
    zap.t += dt;
    if (!calm && k > 0.45 && (zap.wait -= dt) <= 0 && st.hit > 0.4) {
      zap.wait = 14 + rand() * 24;
      zap.t = 0;
      zap.a = heading + (rand() - 0.5) * 1.5;
    }
    const z = zap.t,
      glow =
        z > 1.4 ? 0 : smooth(z / 0.08) * (1 - smooth((z - 0.15) / 0.3)) * 0.7 + smooth((z - 0.45) / 0.12) * (1 - smooth((z - 0.6) / 0.8));
    U.uZap.value.set(cos(zap.a), sin(zap.a), calm ? 0 : glow, zap.a);
    if (glow > 0 && !calm) {
      const amb = U.uAmb.value;
      amb[0].y += glow * 0.035;
      amb[0].z += glow * 0.032;
    }
    // signs stutter when a hard gust takes them
    flick.t += dt;
    if (st.hit > 0.4 && flick.was <= 0.4 && !calm && k > 0.35 && eye < 0.3) flick.t = 0;
    flick.was = st.hit;
    const c = cam.position;
    U.uFlick.value.set(c.x, c.z, 70, flick.t < 0.9 && !calm ? 1 - smooth((flick.t - 0.6) / 0.3) : 0);
  }

  return {
    off,
    front,
    waves: { at: waves.at, in: waves.in },
    things,
    zap,
    get made() {
      return made;
    },
    /** cam: the camera of this picture; level: picture quality 0..5 */
    frame(dt, cam, level) {
      const st = camp.storm;
      if (!st?.on) return off();
      const { S, district } = E(),
        indoors = camp.workshop.on || camp.depot.on || camp.den?.on || camp.live?.on,
        roofed = (S.di === 5 && cam.position.y < TOP - 1.5) || S.di === HALL,
        out = indoors || roofed ? 0 : camp.nights.outside(),
        k = st.bare > 0 ? (st.k * 0.6 + st.bare * 0.4) * out : 0, // how hard it is seen to blow here
        eye = st.eye * out,
        gust = st.gust,
        calm = !!E().calm,
        path = district().path;
      // the car as it is drawn (a still moves S alone)
      b.s = S.s;
      b.lat = S.lat;
      b.speed = S.v;
      b.psi = camp.body.psi;
      // time as the game has it: it stands in photo mode
      const step = last == null ? 0 : clamp(S.t - last, 0, 0.1);
      last = S.t;
      sky = indoors || roofed ? 0 : max(st.k, st.eye);
      if (!sky && !made) return;
      made ||= aside(make);
      live = true;
      const lv = BY_LEVEL[level] ?? 1,
        dir = cos(b.psi) < 0 ? -1 : 1,
        speed = k * (9 + 13 * gust);
      if (road !== S.road) {
        road = S.road;
        ems.s.fill(-1e9);
        for (const w of waves.at) w.w = 9;
        for (let i = 0; i < WAVES; i++) waves.t[i] = i * 0.5;
        for (const t of things) t.on = 0;
        front.age = 9;
      }
      wind.set(st.wx * speed, 0, st.wz * speed);
      drift.x = (drift.x + wind.x * step * (calm ? 0.6 : 1)) % 7820; // 7820 = 34 x 46 x 5: every field's box goes into it
      drift.z = (drift.z + wind.z * step * (calm ? 0.6 : 1)) % 7820;
      cloudRun = (cloudRun + step * (0.025 + 0.11 * st.k) * (calm ? 0.4 : 1)) % 1000;
      // the rain
      const ru = rain.material.uniforms;
      ru.uWind.value.set(wind.x, wind.y, wind.z, k * (0.5 + 0.8 * gust));
      ru.uDrift.value.copy(drift);
      // the sky
      U.uGale.value.set(sky, st.eye, cloudRun, calm ? 0 : 1);
      U.uCloud.value.set(st.wx, st.wz);
      lights(dt, cam, st, k, st.eye, calm);
      // a gust is seen before it is felt: its front sets out from the windward side, a little way ahead
      if (st.warn > 0.08 && !front.warned && k > 0.15) {
        front.age = 0;
        const blow = st.side < 0 ? -1 : 1,
          s = b.s + dir * (10 + b.speed * 0.75);
        on(path, s);
        const across = blow * max(abs(st.side), 0.75),
          fx = cos(o.a) * across + sin(o.a) * st.along * 0.5,
          fz = sin(o.a) * across - cos(o.a) * st.along * 0.5,
          q = hypot(fx, fz) || 1;
        front.k.set(fx / q, 1, fz / q, 0);
        const lat = -blow * 13;
        front.origin.set(o.x + cos(o.a) * lat, o.y + 0.1, o.z + sin(o.a) * lat, 0);
      }
      front.warned = st.warn > 0.08;
      front.age = min(9, front.age + step);
      front.origin.w = front.age;
      front.k.y = front.age < 3 ? min(1, k * 1.3) : 0;
      // the road under the car
      const floorY = path.y(b.s);
      made.u.uG.value.set(k * (0.45 + 0.75 * gust), eye, floorY, gust);
      const puffs = made.spume.geometry;
      puffs.instanceCount = (puffs.attributes.type.count * lv) | 0;
      made.spume.visible = k > 0.02 || eye > 0.02;
      const housed = HOUSED(S.road),
        railed = !!RAILED[S.road];
      emitters(dir, k, gust, path, housed, railed);
      surf(step, dir, k, path, lv);
      // things in the air: blown about, or in the eye settling
      const air = max(min(1, k * 1.2), eye * 0.6),
        settle = smooth(eye * 1.2),
        flying = made.fly.geometry,
        leafy = S.di === 2 || S.road === 'shinjuku' || S.road === 'wangan' ? 0.45 : 1;
      flying.instanceCount = (flying.attributes.type.count * lv * (calm ? 0.5 : 1)) | 0;
      made.fly.material.uniforms.uFly.value.set(air > 0.04 ? 1 : 0, settle, min(1, air * 1.1) * leafy, 0);
      made.fly.visible = air > 0.04;
      rollers(step, dir, max(k, eye * 0.5), settle, gust, path, lv);
      if (S.road === 'wangan' || S.road === 'bay' || S.road === 'shonan') {
        // out over the water there is nothing to roll along a pavement
        made.roll.visible = false;
      }
    },
  };
}
