// House mode, the picture: vivid colours, and what burning nitro does to them. One more version of the last pass of the
// pipeline (`HOUSE_*` go into its shader in render.js, behind a define, so without house mode it is the old one to the letter), the
// trails that pass draws on, and the lasers in the street. The middle of the picture, where the road is, stays as it is, and
// nothing ever lights up or darkens the whole picture at once.
import { THREE, U, GLSL } from './kit.js';

/** Added to the uniforms of the last pass. uClub: vivid, nitro, folding and bending, and the beat (1 on it, falling to 0) */
export const houseUniforms = () => ({ uClub: { value: new THREE.Vector4() }, uPhase: { value: 0 }, uEcho: { value: null } });

const HUE = `vec3 hue(vec3 c,float a){ float k=.57735,s=sin(a),o=cos(a); return max(c*o+cross(vec3(k),c)*s+vec3(k)*dot(vec3(k),c)*(1.-o),0.); }
      vec3 rainbow(float x){ return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67))); }`;
export const HOUSE_HEAD = `
#ifdef HOUSE
      uniform vec4 uClub; uniform float uPhase; uniform sampler2D uEcho; ${HUE}
#endif
`;
// where: how far from the road ahead, 0 in the middle; below it the road comes towards you, so there it reaches further
export const HOUSE_BEND = `
#ifdef HOUSE
        vec2 hq=v-.5; float wide=res.x/res.y, far=length(hq*vec2(min(wide,1.9)*.62,hq.y<0.?.6:1.05)), trip=smoothstep(.15,.5,far)*uClub.y;
        u+=normalize(hq+1e-5)*sin(far*26.-uPhase*9.)*.008*trip*uClub.z*(.5+.5*uClub.w);
#endif
`;
export const HOUSE_LIGHT = `
#ifdef HOUSE
        if(trip>.003){
          // the edges fold into six mirrors that turn slowly
          float an=atan(hq.y,hq.x*wide)+uPhase*.22, cut=1.0472; an=abs(mod(an,cut)-cut*.5)-uPhase*.22; vec2 fu=.5+vec2(cos(an)/wide,sin(an))*length(hq*vec2(wide,1.))*.82;
          vec3 fold=texture2D(t,clamp(fu,.01,.99)).rgb; c=mix(c,min(fold,vec3(6.)),smoothstep(.34,.66,far)*.62*uClub.y*uClub.z);
          c=max(c,texture2D(uEcho,v).rgb*trip*.9); }
#endif
`;
export const HOUSE_COLOUR = `
#ifdef HOUSE
        if(trip>.003){
          float l3=dot(c,vec3(.3,.59,.11)); c=hue(c,sin(far*7.-uPhase*2.4)*2.1*trip);
          c=mix(c,l3*rainbow(far*1.1-uPhase*.45)*1.9+c*.25,.42*trip);
          float ring=exp(-pow((far-(1.-uClub.w)*.85)*8.,2.)); c*=1.+.55*ring*trip*uClub.z; }
        if(uClub.x>0.){ float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),l4=dot(c,vec3(.3,.59,.11));
          // the pale colours gain more than those that are strong already; darkness leans to violet, light to rose
          vec3 w=max(mix(vec3(l4),c,1.+(.72-.3*(hi-lo))*uClub.x),0.); w*=1.+.24*uClub.x; float lw=min(dot(w,vec3(.3,.59,.11)),1.); w*=mix(1.,lw*(3.-2.*lw),.3*uClub.x);
          c=w+uClub.x*(vec3(.004,.0,.03)*(1.-l4)*(1.-l4)+vec3(.022,.004,.016)*l4*(1.-l4)*4.); }
#endif
`;

/** The trails: what shone in the last picture, a little larger, in the next colour */
export const echoPass = pass =>
  pass(
    `uniform sampler2D t,e; uniform vec4 k; uniform float wide; ${HUE}
      void main(){ vec2 q=v-.5; q.x*=wide; q=mat2(cos(k.z),sin(k.z),-sin(k.z),cos(k.z))*q*k.y; q.x/=wide;
        vec3 n=texture2D(t,v).rgb,o=texture2D(e,q+.5).rgb; if(!(n.r<=1e9&&n.g<=1e9&&n.b<=1e9)) n=vec3(0.); n=min(n,vec3(2.2)); n*=smoothstep(.3,1.1,max(n.r,max(n.g,n.b)));
        gl_FragColor=vec4(max(n,hue(o,k.w)*k.x-.002),1.); }`,
    { t: { value: null }, e: { value: null }, k: { value: new THREE.Vector4() }, wide: { value: 1 } },
  );

const BEAMS = 20;
/** Lasers from two rigs over the road ahead. One draw call, and only while nitro burns; the wet road shows them too */
export function lasers() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const id = new Float32Array(BEAMS);
  for (let i = 0; i < BEAMS; i++) id[i] = i;
  g.setAttribute('id', new THREE.InstancedBufferAttribute(id, 1));
  g.instanceCount = BEAMS;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U, uOn: { value: 0 }, uSwing: { value: 0 }, uHit: { value: 0 }, uRig: { value: new THREE.Vector2(8, 11) } },
      vertexShader: `attribute float id; uniform float uOn,uSwing; uniform vec2 uRig; varying float x,y,far; varying vec3 col; ${GLSL}
    void main(){ float side=mod(id,2.)<.5?-1.:1., n=floor(id*.5)/${BEAMS / 2 - 1}.; x=position.x; y=position.y;
      // a fan that opens and shuts, each rig the mirror of the other
      float open=.35+.3*sin(uSwing*1.3), a=(n-.5)*2.*open*1.5+side*.25*sin(uSwing*.7), up=.2+.34*(.5+.5*sin(uSwing+n*3.1+side));
      vec3 o=vec3(side*uRig.x,uRig.y,0.), d=normalize(vec3(sin(a)*1.3-side*.15,up,cos(a)*.9)); vec3 p=(modelMatrix*vec4(o+d*y*95.,1.)).xyz, dw=normalize((modelMatrix*vec4(d,0.)).xyz);
      far=length(p-cameraPosition); vec3 s=normalize(cross(dw,p-cameraPosition)); p+=s*x*max(.07,far*.0016*uPx)*(1.+y);
      col=.5+.5*cos(6.28318*(n*.5+uSwing*.11+side*.12+vec3(0.,.33,.67))); col=mix(col,vec3(1.),.08); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `precision highp float; uniform float uOn,uHit; varying float x,y,far; varying vec3 col; ${GLSL}
    void main(){ float a=(1.-x*x)*(1.-y)*smoothstep(3.,22.,far)*uOn*(.55+.45*uHit); gl_FragColor=vec4(col*col*a*4.2,1.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 45;
  m.visible = false;
  return m;
}
