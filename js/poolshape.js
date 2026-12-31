// A puddle as numbers and as a picture, side by side: its shape for the physics (js/puddles.js, Node too) and the same sums in GLSL
// for the road's surface (js/road.js, js/districts/junction.js). One table of numbers per road feeds both, so what is seen is what is hit.
// Casual mode never has any of it: the shader part is compiled only with the define POOLS, which `flood` sets and takes away.

/** Metres of road in one square of the table, and how many puddles may lie in it. None reaches out of its square, damp edge and all */
export const CELL = 16,
  SLOTS = 4;
/** Squared distance from the middle, in half lengths and half widths, times this ragged rim: 0 in the middle, the edge of a full puddle at 1 */
export const rim = (a, b, h) =>
  1 +
  0.15 * Math.sin(a * 1.9 + h * 17) +
  0.09 * Math.sin(b * 3.3 - a * 0.8 + h * 41) +
  0.06 * Math.sin(a * 5.3 + b * 4.1 + h * 7) +
  0.03 * Math.sin(a * 13 + b * 9 + h * 23);
export const REACH = 1.23, // how far the water of a full puddle can come, in half lengths
  DAMP = 1.52; // and the damp round it

/** The same in the shader. pools: x depth of the water in metres, y how damp the road is round it. tools/puddles.mjs runs this text against `depthIn` */
export const POOL_SHAPE = `float rimOf(float a,float b,float h){ return 1.+.15*sin(a*1.9+h*17.)+.09*sin(b*3.3-a*.8+h*41.)+.06*sin(a*5.3+b*4.1+h*7.)+.03*sin(a*13.+b*9.+h*23.); }`;
const POOL_FIND = `uniform highp sampler2D uPools; uniform highp float uFill,uPoolFrom; uniform vec4 uWake[WAKES]; uniform samplerCube uRound; uniform vec3 uRoundAt;
${POOL_SHAPE}
vec2 pools(highp float s,highp float lat,int row){ s-=uPoolFrom; ivec2 z=textureSize(uPools,0); int c=int(floor(s/${CELL}.)); if(c<0||c>=z.x||row<0||uFill<=0.) return vec2(0.); float d=0.,damp=0.;
  for(int k=0;k<${SLOTS};k++){ highp vec4 a=texelFetch(uPools,ivec2(c,row*${SLOTS * 2}+k*2),0); if(a.z<=0.) continue; highp vec2 e=vec2(s-a.x,lat-a.y); vec2 r=e/a.zw; float q=dot(r,r); if(q>2.31) continue;
    vec4 b=texelFetch(uPools,ivec2(c,row*${SLOTS * 2}+k*2+1),0); q*=rimOf(e.x,e.y,b.y); d=max(d,b.x*(uFill-q)); damp=max(damp,1.-smoothstep(uFill,uFill+.52,q)); }
  return vec2(max(d,0.),damp*min(1.,uFill*3.)); }`;
export const WAKES = 12; // rings left by wheels
/** What the water looks like. P: where, R: the way seen, rp: the place in the mirror, lev: how much of the mirror there is here */
const POOL_LOOK = `
vec3 poolLook(vec3 P,vec3 R,float dist,float deep,vec3 alb,vec3 l,vec4 rp,sampler2D refl,float lev){ vec2 w=P.xz,g; float foam=0.;
  // a breath of wind: long, low, slow
  g=.022*(vec2(vnoise(w*1.7+uTime*.5),vnoise(w*1.7+19.-uTime*.4))-.5)+.010*(vec2(vnoise(w*6.3-uTime*.9),vnoise(w*6.3+7.+uTime*.8))-.5);
  // rain: rings that open and die, and the bright speck where the drop went in
  float near=1.-smoothstep(28.,55.,dist);
  if(uRain>.03&&near>0.) for(int k=0;k<4;k++){ float z=1.9+float(k)*.83; vec2 q=w*z+float(k)*7.31,id=floor(q),f=fract(q); float ph=uTime*(1.15+.2*float(k))+h21(id+float(k)*13.)*9.,n=floor(ph),t=ph-n; if(h21(id+n*3.7)>.35+.6*uRain) continue;
    vec2 c=.3+.4*vec2(h21(id+n+2.),h21(id+n*1.7+5.)),v=f-c; float r=length(v),x=r-t*.34; float a=sin(x*62.)*smoothstep(.075,0.,abs(x))*(1.-t)*(1.-t); g+=v/max(r,.02)*a*.24*uRain*near; foam+=smoothstep(.05,.0,r)*smoothstep(.16,.02,t)*.8*near; }
  // what wheels have left: a churned track that calms, and rings going out from it
  for(int i=0;i<WAKES;i++){ vec4 k=uWake[i]; float age=uTime-k.z; if(k.w<=0.||age<0.||age>3.5) continue; vec2 v=w-k.xy; float r=length(v); if(r>6.) continue; float x=r-.2-age*1.35;
    g+=v/max(r,.05)*sin(x*10.)*exp(-abs(x)*2.1-age*1.3)*.13*k.w; float c=exp(-r*r*.9-age*2.6)*k.w; g+=(vec2(vnoise(w*7.+uTime*2.2),vnoise(w*7.+31.-uTime*2.))-.5)*c*.6; foam+=c*smoothstep(.62,.9,vnoise(w*11.+uTime*1.3)); }
  vec3 N=normalize(vec3(g.x,1.,g.y)),V=-R; float cosv=clamp(dot(V,N),0.,1.),F=.05+.95*pow(1.-cosv,2.7);
  vec3 m=reflect(R,N); m.y=abs(m.y); 
  // where the level mirror does not reach, on hills and dry-shod streets, the picture round the car that its paint uses, seen from here
  vec3 rd=m+clamp((P-uRoundAt)/vec3(26.),-1.2,1.2),sky=mix(min(textureLod(uRound,rd,.6+dist*.03).rgb,vec3(5.))*1.55+uAmb[0]*.12,fogCol(m)*1.2,smoothstep(45.,110.,dist)),rc=sky;
  if(lev>.01){ vec2 u=rp.xy/rp.w+g*vec2(.34,.5)*min(1.,9./dist+.22); float j=(h21(gl_FragCoord.xy+fract(uTime)*17.)-.5)*.004; rc=(min(texture2D(refl,clamp(u+vec2(0.,j),.001,.999)).rgb,vec3(11.))*2.+min(texture2D(refl,clamp(u+vec2(0.,j+.006),.001,.999)).rgb,vec3(11.))+min(texture2D(refl,clamp(u+vec2(0.,j-.006),.001,.999)).rgb,vec3(11.)))*.25; rc=mix(sky,rc,lev); }
  vec3 sp,ll=lampLight(P,N,V,1.,sp); sp=min(sp,vec3(6.));
  // the asphalt under it: gone in the deep, wet and dark in the shallows
  vec3 c=alb*l*mix(.52,.10,smoothstep(0.,.022,deep))*(1.-F)+(l*.05+uAmb[0]*.04)*(1.-smoothstep(.0004,.0026,deep))*(1.-smoothstep(12.,50.,dist))+rc*F*vec3(.96,.99,1.07)+sp*mix(.55,.14,lev); c+=(ll*.35+uAmb[0]*.8+headLight(P,vec3(0.,1.,0.))*.25)*min(foam,1.)*.30; return c; }`;
export const POOL_GLSL = `
#ifdef POOLS
#define WAKES ${WAKES}
${POOL_FIND}
#ifdef TOWNPOOLS
// one material draws all of downtown: which of its streets is this? (js/puddles.js TOWN)
uniform vec4 uAve,uStr; int poolRow(vec3 p){ for(int i=0;i<4;i++){ if(abs(p.x-uAve[i])<10.5) return i; if(abs(p.z-uStr[i])<10.5) return 4+i; } return -1; }
#else
int poolRow(vec3 p){ return 0; }
#endif
${POOL_LOOK}
#endif
`;
/** Goes in after the road's own thin sheen (`pud`) is known. where: GLSL for the row of the table this pixel's road has */
export const POOL_WET = `
#ifdef POOLS
  vec2 pl=vec2(0.); float film=0.; if(inTun<.5&&walk<.5&&dist<300.){ pl=pools(s,lat,poolRow(vP)); film=smoothstep(0.,.0022+min(fwidth(pl.x),.02)*1.3,pl.x)*(1.-snow); } pud=mix(pud,pud*.4,uFill*(1.-inTun)*uRain); pud=max(pud,pl.y*.55); alb*=1.-.56*pl.y*(1.-snow); wet*=1.-.13*uFill*uRain*(1.-inTun)*(1.-pl.y);
#endif
`;
/** And before the fog: the water over everything. lev: GLSL for how much of the mirror there is here */
export const POOL_TOP = lev => `
#ifdef POOLS
  if(film>0.) col=mix(col,poolLook(vP,R,dist,pl.x,alb,l,rp,uRefl,${lev}),film);
#endif
`;

/** Depth of the water in one square of a table at (s, lat), with the table full to `fill` */
export function depthIn(data, width, row, s, lat, fill) {
  const c = Math.floor(s / CELL);
  if (c < 0 || c >= width || fill <= 0) return 0;
  let d = 0;
  for (let k = 0; k < SLOTS; k++) {
    const i = ((row * SLOTS + k) * 2 * width + c) * 4;
    if (!(data[i + 2] > 0)) continue;
    const a = s - data[i],
      b = lat - data[i + 1],
      q = (a / data[i + 2]) ** 2 + (b / data[i + 3]) ** 2;
    if (q > 2.31) continue;
    const j = i + width * 4;
    d = Math.max(d, data[j] * (fill - q * rim(a, b, data[j + 1])));
  }
  return d;
}

// ---------------------------------------------------------------- which surfaces have them
let flood = null;
const all = new Set(), // every road surface made so far, held weakly: places of the big map come and go
  paths = new WeakMap(); // and the line of its road, or its name
/** Every road surface comes through here as it is made. path: its road's line, or a name: a road's, or 'town' */
export function pooled(m, path) {
  all.add(new WeakRef(m));
  paths.set(m, path);
  flood?.(m, path);
  return m;
}
/** The campaign's hand on them (js/splash.js): fn(material, path) for each there is now and each made later, until it is called again */
export function onEach(fn) {
  flood = fn;
  for (const w of all) {
    const m = w.deref();
    if (m) fn(m, paths.get(m));
    else all.delete(w);
  }
}
