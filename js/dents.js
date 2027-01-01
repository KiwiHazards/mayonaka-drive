// Damage you can see: what `harm` (js/harm.js) says about a car, shown on the car itself. It only reads: nothing of the drive knows about it.
//   engine                       smoke from under the bonnet: thin and pale from 25 %, grey past 50 %, thick and black near the end
//   front rear left right        the bodywork is pushed in and creased, the paint goes down to the metal, a lamp at the struck corner goes out
//   frame                        the body sits crooked on its wheels
//   front rear, further gone     the bumper hangs by one corner and drags, then drops off; the bonnet comes loose and flaps
//   front rear left right        the glass on that side cracks, then falls out (`panes`)
//   fl fr rl rr                  the wheel leans and wobbles; the tyre sags and bulges as it loses air (`FLAT`); past `RIM` it bursts, and the rim
//                                throws sparks
//   tank fire                    fuel dripping from the tail, flames over the bonnet
//   engine cooler tank           oil, coolant and fuel on the road: streaks, a puddle where it stands, a splash at a blow (`leaks`, js/spills.js)
//   cooler brakes steering       coolant from under the nose and steam when it boils (`heat`), glowing discs, front wheels that point apart
// It is heard too (`sound`, js/music.js `wreckRig`): a rough engine, a flapping tyre, a rim, a bumper on the road, your brakes and gearbox; and
// the nearest other wreck, by distance and side.
// Who: every police car, runaway and rival with a `harm`, and the player's own car (`camp.harm`). In a film the harm of that moment.
// How: one more layer in the car's own shader as js/wear.js does it, and the pose of the wheels after the
// car's own update. A loose bumper or bonnet is the car's own mesh drawn once more with all but that piece left out (`Piece`): one draw call each,
// only near the camera, with dark works behind it where it was. A sound car takes the first branch out of it and is drawn exactly as before. Casual mode never gets here.
import { THREE, Mesher, nightMaterial, clamp } from './kit.js';
import { PARTS } from './harm.js';
import { planOf } from './fleet.js';
import { OIL, COOLANT, FUEL } from './spills.js';
const { max, min, abs, sin, cos, PI } = Math,
  smooth = t => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));

// ---------------------------------------------------------------- the balance
export const SMOKE = 0.25, // of the engine gone: it begins to smoke
  RIM = 0.8, // of a wheel gone: it runs on its rim
  FLAT = 0.3, // of a wheel gone: from here on its tyre sags
  LEAN = 0.24, // radians a ruined wheel leans in at the top
  WOBBLE = 0.07, // and swings as it turns
  DROP = 0.075, // metres the hub sinks without its tyre
  FAR = 160, // metres from which on nobody smokes
  HANG = 0.55, // of an end gone: its bumper hangs by one corner
  OFF = 0.92, // and drops off
  LID = 0.7, // of the front gone: the bonnet is loose
  CRACK = 0.35, // of a pane: it cracks
  HOLE = 0.72, // and from here on it falls out
  FIRE = 0.88, // of the engine gone: flames
  NEAR = 75, // metres within which bumpers and bonnets come loose: further off nobody sees it
  HEARD = 48; // metres within which another car's damage is heard
/** What is only looks: set one to 0 and its dents, glass, lamps and bumper (the bonnet with the front) are whole again. Nothing else shows there */
export const LOOKS = ['front', 'rear', 'left', 'right'];
const WHEELS = ['fl', 'fr', 'rl', 'rr'],
  flat = k => (k > RIM ? 1 : smooth((k - FLAT) / (RIM - FLAT))), // how much air is out of a tyre
  hot = h => max(0, ((h.heat || 0) - 0.6) / 0.4); // how far past its limit the engine's temperature is

// ---------------------------------------------------------------- the shader
const ANCHOR = 'vec3 spec,amb=';
const SHARED = /* glsl */ `
uniform vec4 uSkin, uHubs, uBox, uPane; uniform vec3 uBent, uLoose; uniform vec2 uCut; uniform float uHurt, uHub, uPiece, uMid, uGold; varying float vHub;
float ends(float z,float e,float s){ return smoothstep(uBox.w,-.04,(z-e)*s); } // 1 at that end of the car, 0 where the cabin begins
`;
// Broken glass. p: metres from where it was hit; s: the pane's own pattern; k: 0 whole to 1 gone. x: how much of a crack is here, y: 1 where nothing is left
const WEB = /* glsl */ `
vec2 web(vec2 p,float s,float k){
  if(k<${CRACK.toFixed(2)}) return vec2(0.);
  float r=length(p),n=15.,w=atan(p.y,p.x)/6.28318*n+n+(vnoise(vec2(r*7.,s))-.5)*.8*smoothstep(.03,.2,r),c=mod(floor(w),n),f=fract(w),px=max(length(fwidth(p)),1e-4);
  float R=mix(.16,1.5,smoothstep(${CRACK.toFixed(2)},.8,k)),wide=max(.0022,px*.75),thin=min(1.,.0045/px);
  float line=1.-smoothstep(wide*.5,wide*1.3,min(f,1.-f)*6.28318*r/n);
  float q=log(r+.03)*3.4+(h11(c+s)-.5)*.7,ring=(1.-smoothstep(wide*.5,wide*1.3,abs(fract(q)-.5)*(r+.03)/3.4))*step(.38,h21(vec2(c+s,floor(q))));
  float hub=1.-smoothstep(.0,.05,r),gone=smoothstep(${HOLE.toFixed(2)},1.,k)*1.05;
  float edge=gone*mix(.55+.6*h11(c*3.1+s),.55+.6*h11(mod(c+1.,n)*3.1+s),f);
  return vec2(max(max(line,ring),hub*.7)*(1.-smoothstep(R*.55,R,r))*mix(.2,1.,thin),gone>0.&&r<edge?1.:0.); }
/** Which pane this is, by its slope */
vec2 broken(vec3 p){ vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(abs(n.x)>.62) return web(vec2(p.z-.12+.2*sin(uBent.x*3.+p.x),p.y-uMid),uBent.x+(p.x<0.?1.:2.),p.x<0.?uPane.z:uPane.w);
  if(p.z<.25) return web(vec2(p.x+.3+.12*sin(uBent.x*5.),p.y-uMid),uBent.x+3.,uPane.x);
  return web(vec2(p.x-.2*sin(uBent.x*7.),p.y-uMid),uBent.x+4.,uPane.y); }
// The pieces that come loose: 1 the front bumper, 2 the rear one, 3 the bonnet
bool piece(vec3 p,float k){ float j=.02*vnoise(vec2(p.x*9.,k));
  if(k<1.5) return p.z<uBox.x+.46&&p.y<uCut.x+j;
  if(k<2.5) return p.z>uBox.y-.46&&p.y<uCut.y+j;
  vec3 n=normalize(cross(dFdx(p),dFdy(p))); return p.z>uBox.x+.14&&p.z<uBox.x+uBox.w-.03&&abs(p.x)<uBox.z*.76&&p.y>uCut.x+.04&&abs(n.y)>.5; }
`;
const VERTEX = /* glsl */ `
float lump(vec3 p,float s){ return sin(p.x*7.1+p.z*3.7+s)*.4+sin(p.z*11.3-p.y*9.1+s*1.7)*.35+sin(p.x*17.+p.y*13.+p.z*5.+s*2.3)*.25; }
vec3 crumple(vec3 p){
  if(uHurt<.5) return p;
  vec3 q=p; float low=1.-smoothstep(.98,1.16,p.y), n=lump(p,uBent.x), deep=min(.4,uBox.w*.42);
  float f=ends(p.z,uBox.x,1.)*low, r=ends(p.z,uBox.y,-1.)*low, x=p.x/uBox.z, lid=smoothstep(.5,.66,p.y);
  // the ends: in, most at the corner that was struck; the lid behind folds up
  q.z+=uSkin.x*f*f*deep*(.62+.4*n+.42*x*uBent.y); q.z-=uSkin.y*r*r*deep*(.62+.4*n+.42*x*uBent.z);
  q.y+=lid*(uSkin.x*f*(1.-f)+uSkin.y*r*(1.-r))*(.24+.22*n)-(1.-lid)*(uSkin.x*f*f+uSkin.y*r*r)*.045*(.5+n);
  q.x*=1.-.07*(uSkin.x*f*f+uSkin.y*r*r)*(.6+.6*n);
  // the sides: hollows between sill and window
  float s=p.x<0.?uSkin.z:uSkin.w, w=smoothstep(.62,.9,abs(x))*(1.-smoothstep(.74,.93,p.y))*smoothstep(.12,.3,p.y)*(1.-f*f)*(1.-r*r);
  q.x-=sign(p.x)*s*w*.15*clamp(.42+.9*lump(p*.55,uBent.x+3.),0.,1.);
  return q; }
// A tyre without air: p in the world, c its hub there, ax along its axle, o the place on the wheel. What would be in the road lies flat on it, and the wall bulges
vec3 squash(vec3 p,vec3 c,vec3 ax,vec3 o){
  float f=smoothstep(${FLAT.toFixed(2)},${RIM.toFixed(2)},vHub),r=length(o.yz); if(uHurt<.5||f<=0.||r<.17||abs(o.x)>.2) return p;
  float down=uTyre-${DROP.toFixed(3)}*f,y=c.y-p.y,over=max(0.,y-down),side=o.x<0.?-1.:1.;
  p.y+=over; return p+ax*side*(over*.55+f*.055*smoothstep(.3*uTyre,down,y)*smoothstep(.19,.25,r)*(1.-smoothstep(uTyre-.02,uTyre,r)*.5)); }
`;
const FRAGMENT = /* glsl */ `if(uHurt>.5){
    if(uPiece>.5){ if(!piece(vO,uPiece)) discard; }
    else if((uLoose.x>.5&&piece(vO,1.))||(uLoose.y>.5&&piece(vO,2.))||(uLoose.z>.5&&piece(vO,3.))) discard;
    vec3 fold=cross(dFdx(vP),dFdy(vP)); float rr=dot(vO.yz,vO.yz);
    if(vHub>0.&&abs(vO.x)<.18&&rr<.125){ // a wheel: dust, scars, and in the end no tyre
      float r=sqrt(rr),a=atan(vO.z,vO.y),n=vnoise(vec2(a*5.+uBent.x,r*20.+vO.x*9.));
      if(vHub>${RIM.toFixed(2)}&&r>.224+.05*smoothstep(.62,.8,vnoise(vec2(a*2.4+uBent.x,vHub*3.)))) discard;
      if(r>.07&&r<.165) em+=vec3(1.5,.26,.03)*uDisc*(1.-smoothstep(.11,.165,r))*(.6+.4*n);
      float d=vHub*smoothstep(.25,.7,n); alb=mix(alb,vec3(.075,.068,.062),d*.8); gloss*=1.-.8*d;
      // the wall of a soft tyre: rubbed grey where it folds, a pale ring where the rim has cut it
      float s=smoothstep(.3,.7,vHub)*smoothstep(.205,.225,r),ring=smoothstep(.014,.0,abs(r-.245-.008*n)); alb=mix(alb,vec3(.34,.32,.3),s*(.3+.5*n)); alb=mix(alb,vec3(.55,.53,.5),s*ring*.8); gloss*=1.-.7*s;
    } else if(mode==1.&&gloss>.8&&k<.35&&vO.y>.8){ // painted glass
      vec2 g=broken(vO); alb=mix(alb,vec3(.62,.68,.72),g.x*.8); em=mix(em,vec3(.03),g.x); gloss*=1.-.6*g.x;
      if(g.y>.5){ alb=vec3(.012,.012,.016); em=vec3(0.); gloss=.04; }
    } else if(mode<1.||mode==7.||mode>=10.){
      float f=uSkin.x*ends(vO.z,uBox.x,1.),r=uSkin.y*ends(vO.z,uBox.y,-1.),x=abs(vO.x)/uBox.z;
      float s=(vO.x<0.?uSkin.z:uSkin.w)*smoothstep(.72,.86,x)*(1.-smoothstep(.82,1.,vO.y)),d=max(max(f,r),s);
      if(mode>=10.&&mode<13.){ // lamps: out at the struck corner, both when the whole end is gone
        float e=mode==10.?uSkin.x:uSkin.y,way=mode==10.?uBent.y:uBent.z;
        if(vO.y<1.05&&(e>.9||(e>.5&&vO.x*way>0.))){ em=vec3(0.); alb=vec3(.02,.021,.025); gloss=.35; }
      } else if(d>.02){
        fold=normalize(fold); if(dot(fold,N)<0.) fold=-fold; N=normalize(mix(N,fold,min(.8,d*1.2)));
        vec2 q=vec2(vO.z*4.+vO.x*3.,vO.y*5.-vO.x*2.)+uBent.x; float n=vnoise(q),m=vnoise(q*4.3+7.);
        float drag=vnoise(vec2(vO.z*2.3+vO.x*2.+uBent.x,vO.y*85.)); // along the car, as a wall leaves it
        float px=max(length(fwidth(vO)),1e-4),fine=1.-smoothstep(.006,.03,px);
        float worn=n*.55+m*.25+mix(.5,drag,fine)*.2, bare=smoothstep(1.-d*.46,1.05-d*.46,worn+.1), edge=smoothstep(.93-d*.46,1.-d*.46,worn+.1);
        float paint=mode==7.||k<.5?1.:0.;
        alb=mix(alb,alb*.6+vec3(.012,.011,.01),edge*.6*paint); alb=mix(alb,mix(vec3(.07,.066,.068),vec3(.36,.35,.36),clamp(m*drag*1.6,0.,1.)),bare*paint);
        gloss*=1.-paint*(.3*d+.3*bare);
        float crease=smoothstep(.05,.0,abs(n-.52))*smoothstep(.3,.8,d)*fine; float seam=crease*uGold; alb*=1.-.75*crease; gloss*=1.-.6*crease; // where the metal folded, and filled with gold (js/kintsugi.js)
        alb=mix(alb,vec3(.95,.62,.16),seam); em+=vec3(.5,.29,.05)*seam; gloss=mix(gloss,.8,seam);
        alb*=1.-.4*uHurtE*ends(vO.z,uBox.x,1.)*step(.5,vO.y)*smoothstep(.3,.7,m); // soot
      }
    }
  }
  `;
/** Teaches a car material to show damage. The uniforms are handed in, so that a shared material can show each car's own */
function teach(m, u) {
  if (m.uniforms.uHurt) return;
  const swap = (key, a, b) => {
    if (!m[key].includes(a)) throw new Error('damage patch no longer matches kit.js: ' + a);
    m[key] = m[key].replace(a, () => b);
  };
  swap('vertexShader', 'vec4 p=vec4(position,1.);', 'vec4 p=vec4(crumple(position),1.); vHub=uHub;');
  swap(
    'vertexShader',
    'p=instanceMatrix*p;',
    'vec3 hub=instanceMatrix[3].xyz; vHub=max(.001*uHurt,hub.x<0.?(hub.z<0.?uHubs.x:uHubs.z):(hub.z<0.?uHubs.y:uHubs.w)); p=instanceMatrix*p;',
  );
  swap(
    'vertexShader',
    'vec4 w=modelMatrix*p;',
    `vec4 w=modelMatrix*p; if(vHub>${FLAT.toFixed(2)}){ vec4 c=vec4(0.,0.,0.,1.); vec3 ax=vec3(1.,0.,0.);
#ifdef USE_INSTANCING
  c=instanceMatrix*c; ax=mat3(instanceMatrix)*ax;
#endif
  w.xyz=squash(w.xyz,(modelMatrix*c).xyz,normalize(mat3(modelMatrix)*ax),position); }`,
  );
  swap('vertexShader', 'void main(){', SHARED + 'uniform float uTyre;\n' + VERTEX + 'void main(){');
  swap('fragmentShader', ANCHOR, FRAGMENT + ANCHOR);
  swap('fragmentShader', 'void main(){', SHARED + WEB + 'uniform float uHurtE, uDisc;\nvoid main(){');
  Object.assign(m.uniforms, u);
  m.needsUpdate = true;
}
/** The same for see-through glass */
function teachGlass(m, u) {
  if (m.uniforms.uHurt) return;
  const { fragmentShader: f } = m,
    end = 'gl_FragColor=vec4(c,clamp(a,0.,1.));';
  if (!f.includes(end)) throw new Error('damage patch no longer matches the glass in kit.js');
  m.fragmentShader = f
    .replace(
      end,
      () => `if(uHurt>.5){ vec2 g=broken(vO); if(g.y>.5) discard; c=mix(c,vec3(.4,.44,.48)*(.75+.5*clamp(dot(l,vec3(.33)),0.,1.6)),g.x*.85); a=max(a,g.x*.72); }
    ${end}`,
    )
    .replace('void main(){', () => SHARED.replace('varying float vHub;', '') + WEB + 'void main(){');
  Object.assign(m.uniforms, u);
  m.needsUpdate = true;
}
const uniforms = () => ({
  uHurt: { value: 0 }, // is there anything to show?
  uGold: { value: 0 }, // in the folds of your own car
  uHurtE: { value: 0 }, // the engine
  uSkin: { value: new THREE.Vector4() }, // front rear left right
  uHubs: { value: new THREE.Vector4() }, // fl fr rl rr, for wheels drawn as one mesh
  uTyre: { value: 0.31 }, // radius of its tyres
  uHub: { value: 0 }, // for a wheel drawn by itself
  uBox: { value: new THREE.Vector4() }, // nose, tail, half width, metres that fold at each end
  uBent: { value: new THREE.Vector3() }, // the car's own pattern; which corner of the front and of the rear was struck, -1 left to 1 right
  uPane: { value: new THREE.Vector4() }, // glass: screen rear left right
  uMid: { value: 1.12 }, // height of the middle of the glass
  uLoose: { value: new THREE.Vector3() }, // 1: this piece is no longer where it was: front bumper, rear bumper, bonnet
  uCut: { value: new THREE.Vector2(0.52, 0.52) }, // upper edge of the bumpers
  uPiece: { value: 0 }, // which piece is being drawn; 0 the car
  uDisc: { value: 0 }, // how hot the brakes are
});

// The police and the black cars share one material with the traffic (js/cars.js `kind`). Theirs is a copy that shares its uniforms, so
// that a chase does not change how the traffic is drawn
const twins = new Map();
function twin(m, how = teach) {
  let t = twins.get(m);
  if (!t) {
    t = new THREE.ShaderMaterial({
      vertexShader: m.vertexShader,
      fragmentShader: m.fragmentShader,
      side: m.side,
      transparent: m.transparent,
      depthWrite: m.depthWrite,
      defines: { ...m.defines },
      uniforms: { ...m.uniforms },
    });
    t.userData.kept = true;
    how(t, uniforms());
    twins.set(m, t);
  }
  return t;
}

// ---------------------------------------------------------------- what comes loose
let works;
/** What is behind a bumper: a dark box with the crash beam across it and the radiator's fins, 1 m wide, 1 m high, from z 0 inwards */
function bay() {
  if (!works) {
    const m = new Mesher();
    m.set('#0b0b0e', 0, 0.06);
    m.box(0, 0, 0.16, 0.96, 0.98, 0.3, '');
    m.set('#6f7078', 0, 0.35);
    m.box(0, 0.56, -0.01, 1, 0.24, 0.05, '');
    for (const x of [-0.36, 0.36]) m.box(x, 0.6, 0.05, 0.07, 0.16, 0.14, '');
    m.set('#24252b', 0, 0.2);
    for (let i = 0; i < 9; i++) m.box(-0.28 + i * 0.07, 0.08, 0.005, 0.022, 0.42, 0.02, '');
    const g = m.build(),
      mat = nightMaterial({ own: true });
    mat.uniforms.uNoHead.value = 1;
    g.userData.kept = mat.userData.kept = true;
    works = { g, mat };
  }
  return new THREE.Mesh(works.g, works.mat);
}
/** One piece of a car: k 1 front bumper, 2 rear bumper, 3 bonnet. Hangs on its hinge, or lies on the road behind */
class Piece {
  constructor(d, k) {
    this.d = d;
    this.k = k;
    this.hinge = new THREE.Group();
    this.back = new THREE.Group();
    this.hinge.add(this.back);
    this.state = 0; // 0 in its place, 1 loose, 2 flying, 3 gone
    this.t = 0;
    this.v = new THREE.Vector3();
    this.turn = new THREE.Vector3();
    this.behind = bay();
    this.behind.visible = false;
    d.body.add(this.behind);
  }
  /** It comes loose: the car's own meshes, once more */
  open(side) {
    const { d, k, hinge, back } = this,
      B = d.u.uBox.value,
      cut = d.u.uCut.value;
    this.close();
    this.side = side < 0 ? -1 : 1; // the end that is down
    const y = k === 1 ? cut.x : cut.y;
    if (k === 3) hinge.position.set(0, d.lid, B.x + B.w);
    else hinge.position.set(-this.side * B.z * 0.8, y - 0.06, k === 1 ? B.x + 0.3 : B.y - 0.3);
    back.position.copy(hinge.position).negate();
    for (const o of d.sources()) {
      const m = new THREE.Mesh(o.geometry, o.material);
      m.layers.mask = o.layers.mask;
      m.onBeforeRender = (...a) => {
        o.onBeforeRender(...a);
        const u = m.material.uniforms;
        u.uPiece.value = k;
        m.material.uniformsNeedUpdate = true;
      };
      m.onAfterRender = () => {
        m.material.uniforms.uPiece.value = 0;
        m.material.uniformsNeedUpdate = true;
      };
      back.add(m);
    }
    d.body.add(hinge);
    const w = this.behind;
    w.visible = true;
    if (k === 3) {
      w.scale.set(B.z * 1.4, 0.2, (B.w - 0.2) / 0.31);
      w.position.set(0, d.lid - 0.34, B.x + 0.2);
    } else {
      w.scale.set(B.z * 1.66, y - 0.2, k === 1 ? 1 : -1);
      w.position.set(0, 0.17, 0);
    }
    this.state = 1;
    d.u.uLoose.value.setComponent(k - 1, 1);
  }
  close() {
    this.hinge.removeFromParent();
    this.back.clear();
    this.behind.visible = false;
    this.state = 0;
    this.d.u.uLoose.value.setComponent(this.k - 1, 0);
  }
  /** a: how much of that end is gone; speed, m/s; dt 0 while nothing moves; vx vz: the car over the ground */
  step(a, near, speed, dt, vx, vz) {
    const { d, k, hinge } = this,
      want = !near ? 0 : k === 3 ? (a > LID ? 1 : 0) : a > OFF ? 3 : a > HANG ? 1 : 0;
    if (!want) {
      this.t += dt; // seen for a while: a blow may tear it off at once. A car that was already a wreck when loaded has lost it before
      if (this.state) this.close();
      return;
    }
    if (!this.state || (want === 1 && this.state > 1)) this.open(k === 1 ? d.u.uBent.value.y : d.u.uBent.value.z);
    if (want === 3 && this.state === 1) {
      const fresh = dt > 0 && this.t > 0.2;
      this.state = fresh ? 2 : 3;
      if (fresh) {
        d.car.group.parent?.attach(hinge);
        this.floor = d.car.group.position.y;
        this.v.set(vx * 0.72, 1.6, vz * 0.72);
        this.turn.set(3 + speed * 0.12, 2.2 * this.side, 4 * this.side);
      } else hinge.removeFromParent();
      this.t = 0;
    }
    this.t += dt;
    if (k !== 3) this.behind.position.z = k === 1 ? d.u.uBox.value.x + 0.13 + a * 0.24 : d.u.uBox.value.y - 0.13 - a * 0.24;
    const shake = min(1, speed / 25),
      w = sin(this.t * 23 + k) * 0.6 + sin(this.t * 37.3) * 0.4;
    if (this.state === 1) {
      if (k === 3)
        hinge.rotation.set((0.05 + 0.1 * clamp((a - LID) * 4, 0, 1)) * (d.shy ? 0.45 : 1) + shake * 0.022 * w, 0, 0.012 * w * shake);
      else {
        const drop = 0.13 + 0.13 * clamp((a - HANG) / (OFF - HANG), 0, 1);
        hinge.rotation.set(
          0.05 * w * shake,
          (k === 1 ? 1 : -1) * this.side * (0.06 + drop * 0.35),
          -this.side * (drop + 0.022 * w * shake),
        );
      }
    } else if (this.state === 2) {
      const { v, turn } = this,
        p = hinge.position;
      v.y -= 9.8 * dt;
      p.addScaledVector(v, dt);
      hinge.rotation.x += turn.x * dt;
      hinge.rotation.z += turn.z * dt;
      if (p.y < this.floor + 0.16) {
        p.y = this.floor + 0.16;
        v.y = abs(v.y) * 0.35;
        v.x *= 0.72;
        v.z *= 0.72;
        turn.multiplyScalar(0.62);
      }
      if (this.t > 4) {
        this.state = 3;
        hinge.removeFromParent();
      }
    }
  }
}

// ---------------------------------------------------------------- one car
const M = new THREE.Matrix4(),
  Q = new THREE.Matrix4(),
  R = new THREE.Matrix4(),
  E3 = new THREE.Euler(),
  V = new THREE.Vector3(),
  turned = {};
/** A built car made ready: `show(harm)`, or show(null) for a sound one */
class Dented {
  constructor(car, no) {
    this.car = car;
    this.on = false;
    this.roll = 0;
    this.next = 0; // seconds to the next puff
    this.last = null; // where it was
    this.w = [0, 0, 0, 0];
    this.u = uniforms();
    const f = car.fine,
      S = car.parts?.S;
    if (S) {
      this.box(S.ZF, S.ZR, S.W(0), min(1, S.g.zb[0] - S.ZF + 0.05));
      teach(car.parts.skin, this.u);
      if (Array.isArray(car.parts.wheels)) this.hubs = car.parts.wheels;
      else this.all = car.group.children.find(o => o.isInstancedMesh);
      this.body = car.parts.body;
      this.u.uMid.value = (S.g.yt(S.g.zt[0]) + S.top(0, S.g.zb[0])) / 2;
      this.lid = S.top(0, S.g.zb[0] - 0.05);
      for (const o of this.body.children)
        if (o.material?.uniforms?.uWipe) {
          if (this.hubs) teachGlass(o.material, this.u);
          else this.own(o, teachGlass); // rivals share theirs
        }
    } else {
      this.body = f.car;
      this.all = f.wheels;
      const [body] = f.car.children,
        g = body.geometry;
      g.boundingBox || g.computeBoundingBox();
      const { min: a, max: b } = g.boundingBox,
        long = b.z - a.z;
      this.box(a.z + 0.05, b.z - 0.05, min(-a.x, b.x) * 0.92, min(0.95, long * 0.2));
      this.bike = long < 3;
      this.u.uMid.value = 0.9 + (b.y - 0.9) * 0.42;
      this.lid = 0.92;
      // each is drawn with its own numbers in the shared material
      for (const o of [...f.car.children, f.wheels]) {
        if (o.material?.uniforms?.uPaint) this.own(o);
      }
    }
    const round = (this.hubs ? this.hubs[0].spin.children : this.all ? [this.all] : []).map(o => {
      o.geometry.boundingBox || o.geometry.computeBoundingBox();
      return o.geometry.boundingBox.max.y;
    });
    if (round.length) this.u.uTyre.value = max(...round);
    this.u.uBent.value.x = (no * 2.399) % 6.28;
    const plan = car.id ? planOf(car.id) : null,
      B = this.u.uBox.value;
    this.vent = plan && plan.engine !== 'front' ? B.y - (plan.engine === 'mid' ? 1.05 : 0.6) : B.x + min(0.75, B.w * 0.8); // where it smokes
    const up = car.update;
    car.update = o => {
      if (!this.on) return up.call(car, o);
      this.roll = (this.roll + ((o.speed || 0) / 0.31) * (o.dt || 0)) % (2 * PI);
      const [a, b, c, d] = this.w;
      this.braking = o.brake || 0;
      turned.siren = turned.indicator = turned.turn = turned.heave = turned.beam = 0; // nothing left over from the car before
      turned.flash = 1;
      Object.assign(turned, o);
      turned.roll = (o.roll || 0) + (a + c - b - d + flat(a) + flat(c) - flat(b) - flat(d)) * 0.018 + this.tilt * 0.022; // it sits low where a wheel is gone, and askew on a bent frame
      turned.pitch = (o.pitch || 0) + (c + d - a - b + flat(c) + flat(d) - flat(a) - flat(b)) * 0.008 - this.tilt * 0.006;
      up.call(car, turned);
      this.body.rotation.y = this.tilt * 0.026;
      this.pose();
    };
  }
  box(a, b, c, d) {
    this.u.uBox.value.set(a, b, c, max(0.3, d));
  }
  /** A mesh whose material is shared with other cars: its own numbers go in as it is drawn */
  own(o, how) {
    const before = o.onBeforeRender,
      m = (o.material = twin(o.material, how));
    o.onBeforeRender = (...a) => {
      before.apply(o, a);
      for (const k in this.u) m.uniforms[k].value = this.u[k].value;
      m.uniformsNeedUpdate = true;
    };
  }
  /** The meshes a piece may be part of: the body and what was bought for it */
  sources() {
    const still = o =>
      o.isMesh &&
      o.visible &&
      o.material.uniforms?.uPiece &&
      !o.material.uniforms.uWipe &&
      o.position.lengthSq() + abs(o.rotation.x) + abs(o.rotation.y) + abs(o.rotation.z) < 1e-6;
    return this.body.children.filter(still);
  }
  /** Bumpers and bonnet, once a frame */
  loose(h, near, speed, dt, vx, vz) {
    if (this.bike) return;
    this.pieces ||= [1, 2, 3].map(k => new Piece(this, k));
    this.pieces[0].step(h.front, near, speed, dt, vx, vz);
    this.pieces[1].step(h.rear, near, speed, dt, vx, vz);
    if (this.u.uBox.value.w > 0.62) this.pieces[2].step(h.front, near, speed, dt, vx, vz);
  }
  /** 0 to 1: is a bumper on the road? */
  get drags() {
    return this.pieces?.some(p => p.k < 3 && p.state === 1) ? 1 : 0;
  }
  /** The wheels, after the car has put them where they belong */
  pose() {
    const { roll, w } = this;
    if (this.bike) return;
    if (this.hubs)
      this.hubs.forEach((h, i) => {
        // in the order of js/fleet.js: fl fr rl rr
        const k = w[i],
          j = k * k;
        h.r.rotation.set(0, (h.x < 0 ? PI : 0) + WOBBLE * j * cos(roll) - (i < 2 ? h.x * this.toe : 0), LEAN * j + WOBBLE * j * sin(roll));
        h.r.position.y = -this.sink(k);
      });
    else if (this.all) {
      for (let i = 0; i < 4; i++) {
        const k = w[i],
          j = k * k;
        if (!k && !(i < 2 && this.toe)) continue;
        this.all.getMatrixAt(i, M);
        V.setFromMatrixPosition(M);
        const side = V.x < 0 ? -1 : 1;
        Q.makeRotationFromEuler(
          E3.set(0, side * (WOBBLE * j * cos(roll) - (i < 2 ? this.toe : 0)), side * (LEAN * j + WOBBLE * j * sin(roll))),
        );
        R.copy(M).setPosition(0, 0, 0);
        M.multiplyMatrices(Q, R).setPosition(V.x, V.y - this.sink(k), V.z);
        this.all.setMatrixAt(i, M);
      }
      this.all.instanceMatrix.needsUpdate = true;
    }
  }
  sink(k) {
    return DROP * flat(k);
  }
  show(h) {
    let sum = 0;
    if (h) for (const k of PARTS) sum += h[k] || 0;
    const on = sum > 0.001,
      { u } = this;
    if (!on) {
      if (!this.on) return;
      this.on = false;
      this.seen = null;
      this.w.fill(0);
      this.tilt = this.toe = this.disc = 0;
      u.uDisc.value = 0;
      for (const p of this.pieces || []) {
        p.t = 0;
        if (p.state) p.close();
      }
      u.uHurt.value = u.uHub.value = 0;
      this.body.rotation.y = 0;
      this.pose();
      return;
    }
    this.on = true;
    u.uHurt.value = 1;
    u.uHurtE.value = h.engine;
    u.uPane.value.set(min(1, h.front * 0.9), min(1, h.rear), min(1, h.left * 1.05), min(1, h.right * 1.05));
    this.toe = 0.13 * (h.steering || 0);
    u.uSkin.value.set(h.front, h.rear, h.left, h.right);
    u.uHubs.value.set(h.fl, h.fr, h.rl, h.rr);
    WHEELS.forEach((k, i) => (this.w[i] = h[k]));
    const lop = (a, b) => (abs(b - a) < 0.02 ? 0 : clamp((b - a) * 4, -1, 1));
    u.uBent.value.y = lop(h.fl + h.left * 0.2, h.fr + h.right * 0.2) || (u.uBent.value.x > 3 ? 0.3 : -0.3);
    u.uBent.value.z = lop(h.rl + h.left * 0.2, h.rr + h.right * 0.2) || (u.uBent.value.x > 3 ? -0.3 : 0.3);
    this.tilt = h.frame * h.frame * (u.uBent.value.y < 0 ? 1 : -1);
    if (this.hubs) for (const [i, w] of this.hubs.entries()) for (const m of w.spin.children) m.userData.hub ?? this.single(m, i);
  }
  /** Your own car's wheels are meshes of their own in the paint's material: each is told how bad it is as it is drawn */
  single(m, i) {
    const { uHub } = this.u;
    m.userData.hub = i;
    m.onBeforeRender = () => {
      uHub.value = this.on ? max(0.001, this.w[i]) : 0;
      m.material.uniformsNeedUpdate = true;
    };
    m.onAfterRender = () => {
      uHub.value = 0;
      m.material.uniformsNeedUpdate = true;
    };
  }
}
Dented.prototype.tilt = Dented.prototype.toe = Dented.prototype.disc = Dented.prototype.braking = 0;

// ---------------------------------------------------------------- all of them
export class Dents {
  constructor(camp) {
    this.camp = camp;
    this.known = new WeakMap(); // built car: Dented
    this.shown = new Set(); // those with something to show
    this.count = 0;
    this.mine = { on: false }; // what is heard: js/music.js `wreckRig`
    this.other = { on: false };
  }
  /** Before a car is drawn for the first time, so that no shader has to be put together in the middle of a crash */
  ready(car) {
    if (!car || (!car.fine && !car.parts?.S)) return null;
    let d = this.known.get(car);
    if (!d) this.known.set(car, (d = new Dented(car, ++this.count)));
    return d;
  }
  /** f(car, harm, own) for everybody on the road */
  each(f) {
    const { camp } = this,
      { E } = camp;
    if (!(camp.jump.on || camp.tdrive.on || camp.school.on)) {
      // your own, not a borrowed one
      f(E.hero(), camp.harm, true);
      if (E.badge()) f(E.badge(), camp.harm, false); // the police car you drive over it: js/patrol.js. The smoke comes once
    }
    for (const r of camp.rivals) f(r.o, r.harm);
    if (camp.duo) f(camp.duo.o, camp.duo.foe.harm);
    for (const u of camp.police.units) if (u.busy) f(u.o, u.h.harm);
    if (camp.job) for (const c of camp.job.cars) f(c.o, c.harm);
  }
  /** Once a frame, when everybody stands where they will be drawn */
  frame(dt) {
    const { camp } = this,
      { replay } = camp,
      still = this.shown,
      now = (this.shown = this.spare || new Set());
    this.spare = still;
    now.clear();
    this.near = null; // the nearest other wreck
    this.nearest = HEARD;
    this.ours = null;
    if (replay.on) dt = replay.dt;
    else if (camp.E.busy()) dt = 0;
    this.each((car, harm, own) => {
      const d = this.ready(car);
      if (!d) return;
      if (replay.on) harm = replay.harmOf(car, own);
      d.show(harm);
      d.u.uGold.value = own ? camp.harm.kin?.gold || 0 : 0;
      if (!d.on) return;
      now.add(d);
      if (car.group.visible) this.smoke(d, harm, dt, own);
    });
    for (const d of still) if (!now.has(d)) d.show(null); // no longer in anybody's hands
  }
  /** Casual mode: nothing on any car */
  clear() {
    for (const d of this.shown) d.show(null);
    this.shown.clear();
  }
  smoke(d, h, dt, own) {
    const { fx, rig } = this.camp.E,
      m = d.car.group.matrixWorld,
      e = m.elements,
      x = e[12],
      y = e[13],
      z = e[14],
      l = (d.last ||= { x, y, z });
    let vx = 0,
      vz = 0;
    if (dt > 0) {
      vx = (x - l.x) / dt;
      vz = (z - l.z) / dt;
      if (abs(vx) + abs(vz) > 150) vx = vz = 0; // put somewhere else
    }
    l.x = x;
    l.z = z;
    const c = rig.cam.position,
      far = Math.hypot(c.x - x, c.z - z),
      speed = Math.hypot(vx, vz),
      seat = own && ['cockpit', 'hood', 'bumper'].includes(rig.id); // you must still see the road
    d.speed = speed;
    d.shy = seat;
    d.loose(h, far < NEAR, speed, dt, vx, vz);
    if (own) this.ours = d;
    else if (far < this.nearest) {
      this.nearest = far;
      this.near = d;
      this.nearHarm = h;
    }
    if (dt > 0) {
      const to = max(h.fade || 0, (h.brakes || 0) > 0.25 && d.braking && speed > 8 ? min(1, h.brakes * 1.2) : 0);
      d.disc += (to - d.disc) * (1 - Math.exp(-dt * (to ? 1.1 : 0.5)));
      d.u.uDisc.value = d.disc;
    }
    if (!(dt > 0) || far > FAR) return;
    const bad = h.out ? 1 : h.engine,
      often = p => Math.random() < p * dt,
      front = () => V.set((Math.random() - 0.5) * 0.8, 0.5, d.u.uBox.value.x + 0.2).applyMatrix4(m);
    if (h.heat > 0 && hot(h) > 0 && often(10 + 14 * hot(h))) fx.fume(front(), vx, vz, 0, (seat ? 0.25 : 0.6) + 0.4 * hot(h)); // boiling
    if (h.cooler > 0.3 && speed > 3 && far < 60 && often(9 * h.cooler)) {
      front().y -= 0.3;
      fx.drip(V, vx, vz);
    }
    // your own car: oil on the road, and a dark cough from the pipe when the engine misses
    if (h.leak && speed > 3 && often(5 + 6 * h.engine)) {
      front().y -= 0.35;
      fx.drip(V, vx, vz, true);
    }
    if (h.drip && speed > 3 && far < 60 && often(8 * h.tank)) {
      V.set((Math.random() - 0.5) * 0.5, 0.2, d.u.uBox.value.y - 0.7).applyMatrix4(m);
      fx.drip(V, vx, vz, true);
    }
    if (h.miss && !d.missed) {
      V.set(0.4, 0.35, d.u.uBox.value.y - 0.1).applyMatrix4(m);
      fx.fume(V, vx, vz, 0.9, 0.7);
      if (speed > 8) this.camp.E.P.sfx?.('backfire', 0.35);
    }
    d.missed = !!h.miss;
    this.leaks(d, h, m, dt, speed, vx, vz, far, own);
    if ((h.fire > 0 || bad > FIRE) && often(h.fire > 0 ? 14 + 22 * h.fire : 26)) {
      V.set((Math.random() - 0.5) * 0.6, 0.8, d.vent + (Math.random() - 0.5) * 0.3).applyMatrix4(m);
      fx.flame(V, vx, vz, seat ? 0.6 : 1);
    }
    if (bad > SMOKE && (d.next -= dt) <= 0) {
      const k = (bad - SMOKE) / (1 - SMOKE);
      d.next = 0.13 - 0.075 * k;
      V.set((Math.random() - 0.5) * 0.7, 0.86, d.vent).applyMatrix4(m);
      fx.fume(V, vx, vz, k, seat ? 0.3 : own ? 0.5 : 1);
    }
    if (d.bike || speed < 6) return;
    for (const p of d.pieces)
      if (p.k < 3 && p.state === 1 && often(14)) {
        const B = d.u.uBox.value;
        V.set(p.side * B.z * 0.75, 0.05, p.k === 1 ? B.x + 0.1 : B.y - 0.1).applyMatrix4(m);
        fx.grind(V, vx, vz);
      }
    for (let i = 0; i < 4; i++)
      if (d.w[i] > RIM && Math.random() < dt * 34) {
        const B = d.u.uBox.value;
        V.set((i % 2 ? 1 : -1) * B.z * 0.92, 0.04, i < 2 ? B.x + 0.85 : B.y - 0.9).applyMatrix4(m);
        fx.grind(V, vx, vz);
      }
  }
  /** What runs out of it, on to the road. Nothing of it in the air: that is above */
  leaks(d, h, m, dt, speed, vx, vz, far, own) {
    if (!(dt > 0)) return; // paused
    const { spills } = this.camp.E.fx,
      B = d.u.uBox.value,
      was = (d.held ||= [0, 0, 0]),
      now = [h.engine, h.cooler || 0, h.tank || 0];
    d.out ||= [0, 1, 2].map(() => ({ to: 0, p: {} }));
    for (const kind of [OIL, COOLANT, FUEL]) {
      const v = now[kind],
        from = kind === OIL ? 0.5 : 0.3,
        torn = d.seen && v - was[kind] > 0.07 && v >= from;
      was[kind] = v;
      if (v < from || far > 70 || d.bike) continue;
      const q = d.out[kind],
        k = (v - from) / (1 - from),
        // oil under the engine, water at the nose, petrol at the tail
        at = V.set(kind === OIL ? -0.12 : kind === FUEL ? 0.28 : 0.2, 0, kind === OIL ? d.vent : kind === COOLANT ? B.x + 0.1 : B.y - 0.4);
      at.applyMatrix4(m);
      if (torn)
        for (let i = 0; i < 7; i++) {
          const a = Math.random() * 2 * PI,
            r = Math.random() * 1.3,
            s = 0.25 + Math.random() * 0.75;
          spills.drop(
            kind,
            at.x + cos(a) * r + vx * 0.06 * i,
            at.z + sin(a) * r + vz * 0.06 * i,
            vx + cos(a),
            vz + sin(a),
            s * (1 + speed * 0.04),
            s * 0.8,
          );
        }
      if (speed < 0.8) {
        if ((q.still = (q.still || 0) + dt) > 0.3) spills.pool(q.p, kind, at.x, at.z, dt, 0.35 + 0.65 * k);
        continue;
      }
      q.still = 0;
      q.p.j = null; // it drives on: the puddle stays, the next one is another
      if ((q.to -= speed * dt) > 0) continue;
      q.to = (own ? 1 : 1.6) * (3.4 - 2.5 * k) * (0.6 + 0.8 * Math.random());
      const wide = (0.1 + 0.2 * k) * (0.7 + 0.6 * Math.random()) * (kind === OIL ? 1.25 : 1);
      spills.drop(
        kind,
        at.x + (Math.random() - 0.5) * 0.16,
        at.z + (Math.random() - 0.5) * 0.16,
        vx,
        vz,
        wide * (1.6 + speed * 0.24),
        wide,
        0.7 + 0.3 * k,
      );
    }
    // the last air goes all at once
    for (let i = 0; i < 4; i++) {
      const gone = d.w[i] > RIM;
      if (gone && d.seen && !d.seen[i] && speed > 2 && far < 70) {
        V.set((i % 2 ? 1 : -1) * B.z * 0.9, 0.1, i < 2 ? B.x + 0.85 : B.y - 0.9).applyMatrix4(m);
        this.camp.E.fx.burst(V, vx, vz);
        if (own) this.camp.E.P.sfx?.('backfire', 0.7);
      }
      (d.gone ||= [])[i] = gone;
    }
    d.seen = d.gone; // from the second look on: old damage is nobody's news
  }
  /** Once a frame: your own wreck, and the nearest other one by distance and side. live: is anybody driving? */
  sound(live) {
    const { camp, mine, other } = this,
      { P, S } = camp.E,
      b = camp.body,
      h = camp.harm,
      d = this.ours;
    if (!P.wreck) return;
    live &&= !camp.replay.on;
    if ((mine.on = !!(live && d))) {
      this.tell(mine, h, d, abs(b.speed), b.rpm, camp.inp.brake);
      mine.vol = 1;
      mine.pan = 0;
      mine.inside = camp.E.rig.id === 'cockpit' ? 1 : 0;
      mine.grate = b.shifted > 0 && !(b.shifted <= this.was) ? h.gearbox || 0 : 0;
    }
    this.was = b.shifted;
    const n = this.near;
    if ((other.on = !!(live && n))) {
      const g = camp.E.hero().group,
        a = -g.rotation.y,
        [x, z] = [n.car.group.position.x - g.position.x, n.car.group.position.z - g.position.z],
        far = Math.hypot(x, z);
      this.tell(other, this.nearHarm, n, n.speed, 2200 + n.speed * 90, n.braking);
      other.vol = clamp(1 - far / HEARD, 0, 1) ** 1.6 * 0.8;
      other.pan = clamp((x * cos(a) + z * sin(a)) / (far + 5), -0.85, 0.85);
      other.inside = mine.inside || 0;
    }
    P.wreck(0, mine);
    P.wreck(1, other);
    this.rough = mine.on ? mine.rough : 0;
  }
  tell(q, h, d, speed, rpm, brake) {
    const roll = clamp(speed / 9, 0, 1);
    let flap = 0,
      rim = 0;
    for (const w of d.w)
      if (w > RIM) rim++;
      else flap = max(flap, (w - 0.3) / (RIM - 0.3));
    q.rough = h.out || h.miss ? 1 : clamp((h.engine - SMOKE) / (1 - SMOKE), 0, 1);
    q.rpm = h.out ? 0 : rpm;
    q.rate = speed / 1.95; // turns of a wheel in a second
    q.speed = clamp(speed / 45, 0, 1);
    q.flap = flap * roll;
    q.rim = min(1, rim * 0.7) * roll;
    q.drag = d.drags * roll;
    q.squeal = (h.brakes || 0) > 0.25 && brake > 0.1 ? h.brakes * brake * clamp(speed / 6, 0, 1) : 0;
  }
}
