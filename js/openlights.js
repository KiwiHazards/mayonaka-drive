// The lights on the checkpoints of a race of your own way (js/openrace.js): a tall soft column of light with a ring on the road as wide
// as what counts, and slow motes rising in it. Everything moves smoothly: nothing blinks. In rain it is streaked, in fog it swells.
import { THREE, U, GLSL } from './kit.js';
import { hill } from './hills.js';

const HIGH = 70, // metres of the column
  MOTES = 26,
  // state: colour, strength, height
  LOOK = {
    next: [[1.5, 0.78, 0.24], 1, 1], // the one to take
    also: [[0.2, 1.05, 1.05], 0.85, 0.9], // one of those you may take in any order
    finish: [[1.45, 0.42, 0.62], 1, 1.15],
    later: [[0.42, 0.36, 0.95], 0.34, 0.6], // not yet
    none: [[1, 1, 1], 0, 0.6],
  };

/** Quads as (x, y, part): part 0 the column, 1 the ring on the road, 2 + a number each mote */
function shape() {
  const pos = [],
    ix = [],
    quad = (x0, x1, y0, y1, part) => {
      const n = pos.length / 3;
      pos.push(x0, y0, part, x1, y0, part, x1, y1, part, x0, y1, part);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
  for (let i = 0; i < 8; i++) quad(-1, 1, i / 8, (i + 1) / 8, 0);
  quad(-1, 1, -1, 1, 1);
  for (let i = 0; i < MOTES; i++) quad(-1, 1, -1, 1, 2 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  return g;
}
const VERT = `uniform float uHigh,uReach; varying vec3 vP,vQ;
void main(){ vec3 c=modelMatrix[3].xyz,to=cameraPosition-c; float flat_=max(length(to.xz),.001); vec3 right=vec3(to.z,0.,-to.x)/flat_, q=position, p=c;
  if(q.z<.5){ float w=max(4.6,flat_*.034)*(1.+uMist*1.1); p+=right*q.x*w+vec3(0.,q.y*uHigh,0.); }
  else if(q.z<1.5){ p+=vec3(q.x*uReach,.05,q.y*uReach); }
  else { float n=q.z-2.,f=fract(n*.618+uTime*(.045+.02*fract(n*.37))),a=n*2.4+uTime*.3*(mod(n,2.)-.5),r=.8+2.6*fract(n*.713), s=max(.11,length(to)*.0016);
    p+=vec3(cos(a)*r,f*uHigh*.55,sin(a)*r)+(right*q.x+vec3(0.,q.y,0.))*s; q.y=q.x*q.x+q.y*q.y; q.x=f; }
  vP=p; vQ=q; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; }`;
const FRAG = `precision highp float; uniform vec3 uColor; uniform float uPower,uHigh; varying vec3 vP,vQ;
void main(){ if(uMirror>.5&&vP.y<.06) discard; float d=length(vP-cameraPosition),a=0.; vec3 c=uColor;
  float far=(1.-fogAmt(d,0.)*.42)*mix(mist(d),1.,.55);
  if(vQ.z<.5){ float x=vQ.x,y=vQ.y, core=exp(-x*x*90.), halo=exp(-x*x*7.)*(1.-x*x), rise=smoothstep(0.,.015,y)*pow(1.-y,1.5);
    float band=.86+.14*sin(y*uHigh*.55-uTime*1.5);
    a=(core*1.25+halo*.6)*rise*band; a+=halo*exp(-y*22.)*.3; c=mix(c,vec3(1.4,1.3,1.15),core*.42*(1.-y));
    if(uRain>.01){ float s=vnoise(vec2(x*16.,y*uHigh*.55+uTime*9.)); a*=1.+uRain*(smoothstep(.55,.9,s)*1.6-.22)*(1.-smoothstep(60.,190.,d)); a+=uRain*halo*rise*.09; }
    a*=.3+.7*smoothstep(3.,34.,length(vP.xz-cameraPosition.xz)); }
  else if(vQ.z<1.5){ float r=length(vQ.xy), w=max(.035,fwidth(r)*1.5), ring=exp(-pow((r-.9)/w,2.)), t=fract(uTime*.28), wave=exp(-pow((r-t*.9)/(w*2.2),2.))*sin(t*3.14159);
    a=ring*.8+wave*.3+exp(-r*r*14.)*.5+smoothstep(1.,.2,r)*.07; a*=1.-smoothstep(.94,1.,r); }
  else { float f=vQ.x; a=exp(-vQ.y*3.5)*(1.-step(1.,vQ.y))*sin(f*3.14159)*.8; c=mix(c,vec3(1.3),.3); }
  gl_FragColor=vec4(c*a*uPower*far*(1.-dayOut(vP)),1.); }`;

export class Lights {
  /** scene, setLayer: as the other things made at night. reach: metres round a light that take it */
  constructor(scene, setLayer, reach) {
    this.scene = scene;
    this.setLayer = setLayer;
    this.reach = reach;
    this.geo = shape();
    this.list = [];
    this.n = 0;
  }
  make() {
    const m = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        uniforms: {
          ...U,
          uColor: { value: new THREE.Vector3() },
          uPower: { value: 0 },
          uHigh: { value: HIGH },
          uReach: { value: this.reach },
        },
        vertexShader: `${GLSL}\n${VERT}`,
        fragmentShader: `${GLSL}\n${FRAG}`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 0.7;
    this.setLayer(m, 1);
    this.scene.add(m);
    this.list.push(m);
    return m;
  }
  /** Places [{x, z}] for a new race: all dark until show() */
  place(at) {
    while (this.list.length < at.length) this.make();
    this.list.forEach((m, i) => {
      m.visible = false;
      m.userData = { state: 'none', power: 0, on: i < at.length };
      if (i < at.length) {
        m.position.set(at[i].x, hill(at[i].x, at[i].z), at[i].z);
        m.updateMatrixWorld(true);
      }
    });
    this.n = at.length;
  }
  /** state(i): a name in LOOK. dt: seconds, 0 to be there at once. here: is downtown on screen? */
  show(state, dt, here) {
    for (let i = 0; i < this.n; i++) {
      const m = this.list[i],
        d = m.userData,
        [colour, power, high] = LOOK[state(i)],
        u = m.material.uniforms,
        k = dt > 0 ? Math.min(1, dt * 3.5) : 1;
      // the colour changes while it is low, so it is never seen to jump
      if (power > 0) u.uColor.value.lerp(tmp.set(...colour), d.power < 0.05 ? 1 : k);
      d.power += (power - d.power) * k;
      u.uPower.value = d.power;
      u.uHigh.value += (HIGH * high - u.uHigh.value) * k;
      m.visible = here && d.power > 0.004;
    }
  }
  hide() {
    for (const m of this.list) m.visible = false;
    this.n = 0;
  }
}
const tmp = new THREE.Vector3();
