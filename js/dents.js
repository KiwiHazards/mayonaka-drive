// Damage you can see: what `harm` (js/harm.js) says about a car, shown on the car itself. It only reads: nothing of the drive knows about it.
//   engine                       smoke from under the bonnet: thin and pale from 25 %, grey past 50 %, thick and black near the end
//   front rear left right        the bodywork is pushed in and creased, the paint goes down to the metal, a lamp at the struck corner goes out
//   frame                        the body sits crooked on its wheels
//   fl fr rl rr                  the wheel leans and wobbles; past `RIM` its tyre is gone and the rim throws sparks
// Who: every police car, runaway and rival with a `harm`, and the player's own car (`camp.harm`). In a film the harm of that moment.
// How: one more layer in the car's own shader (no new geometry, no draw calls), as js/wear.js does it, and the pose of the wheels after the
// car's own update. A sound car takes the first branch out of it and is drawn exactly as before. Casual mode never gets here.
import { THREE, clamp } from './kit.js';
import { PARTS } from './harm.js';
import { planOf } from './fleet.js';
const { max, min, abs, sin, cos, PI } = Math;

// ---------------------------------------------------------------- the balance
export const SMOKE = 0.25, // of the engine gone: it begins to smoke
  RIM = 0.8, // of a wheel gone: it runs on its rim
  LEAN = 0.24, // radians a ruined wheel leans in at the top
  WOBBLE = 0.07, // and swings as it turns
  DROP = 0.075, // metres the hub sinks without its tyre
  FAR = 160; // metres from which on nobody smokes
const WHEELS = ['fl', 'fr', 'rl', 'rr'];

// ---------------------------------------------------------------- the shader
const ANCHOR = 'vec3 spec,amb=';
const SHARED = /* glsl */ `
uniform vec4 uSkin, uHubs, uBox; uniform vec3 uBent; uniform float uHurt, uHub; varying float vHub;
float ends(float z,float e,float s){ return smoothstep(uBox.w,-.04,(z-e)*s); } // 1 at that end of the car, 0 where the cabin begins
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
`;
const FRAGMENT = /* glsl */ `if(uHurt>.5){
    vec3 fold=cross(dFdx(vP),dFdy(vP)); float rr=dot(vO.yz,vO.yz);
    if(vHub>0.&&abs(vO.x)<.18&&rr<.125){ // a wheel: dust, scars, and in the end no tyre
      float r=sqrt(rr),a=atan(vO.z,vO.y),n=vnoise(vec2(a*5.+uBent.x,r*20.+vO.x*9.));
      if(vHub>${RIM.toFixed(2)}&&r>.224+.05*smoothstep(.62,.8,vnoise(vec2(a*2.4+uBent.x,vHub*3.)))) discard;
      float d=vHub*smoothstep(.25,.7,n); alb=mix(alb,vec3(.075,.068,.062),d*.8); gloss*=1.-.8*d;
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
        float crease=smoothstep(.05,.0,abs(n-.52))*smoothstep(.3,.8,d)*fine; alb*=1.-.75*crease; gloss*=1.-.6*crease; // where the metal folded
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
    'vec3 hub=instanceMatrix[3].xyz; vHub=hub.x<0.?(hub.z<0.?uHubs.x:uHubs.z):(hub.z<0.?uHubs.y:uHubs.w); p=instanceMatrix*p;',
  );
  swap('vertexShader', 'void main(){', SHARED + VERTEX + 'void main(){');
  swap('fragmentShader', ANCHOR, FRAGMENT + ANCHOR);
  swap('fragmentShader', 'void main(){', SHARED + 'uniform float uHurtE;\nvoid main(){');
  Object.assign(m.uniforms, u);
  m.needsUpdate = true;
}
const uniforms = () => ({
  uHurt: { value: 0 }, // is there anything to show?
  uHurtE: { value: 0 }, // the engine
  uSkin: { value: new THREE.Vector4() }, // front rear left right
  uHubs: { value: new THREE.Vector4() }, // fl fr rl rr, for wheels drawn as one mesh
  uHub: { value: 0 }, // for a wheel drawn by itself
  uBox: { value: new THREE.Vector4() }, // nose, tail, half width, metres that fold at each end
  uBent: { value: new THREE.Vector3() }, // the car's own pattern; which corner of the front and of the rear was struck, -1 left to 1 right
});

// The police and the black cars share one material with the traffic (js/cars.js `kind`). Theirs is a copy that shares its uniforms, so
// that a chase does not change how the traffic is drawn
const twins = new Map();
function twin(m) {
  let t = twins.get(m);
  if (!t) {
    t = new THREE.ShaderMaterial({
      vertexShader: m.vertexShader,
      fragmentShader: m.fragmentShader,
      side: m.side,
      defines: { ...m.defines },
      uniforms: { ...m.uniforms },
    });
    teach(t, uniforms());
    twins.set(m, t);
  }
  return t;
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
      // each is drawn with its own numbers in the shared material
      for (const o of [...f.car.children, f.wheels]) {
        if (!o.material?.uniforms?.uPaint) continue;
        const before = o.onBeforeRender,
          m = (o.material = twin(o.material));
        o.onBeforeRender = (...a) => {
          before.apply(o, a);
          for (const k in this.u) m.uniforms[k].value = this.u[k].value;
          m.uniformsNeedUpdate = true;
        };
      }
    }
    this.u.uBent.value.x = (no * 2.399) % 6.28;
    const plan = car.id ? planOf(car.id) : null,
      B = this.u.uBox.value;
    this.vent = plan && plan.engine !== 'front' ? B.y - (plan.engine === 'mid' ? 1.05 : 0.6) : B.x + min(0.75, B.w * 0.8); // where it smokes
    const up = car.update;
    car.update = o => {
      if (!this.on) return up.call(car, o);
      this.roll = (this.roll + ((o.speed || 0) / 0.31) * (o.dt || 0)) % (2 * PI);
      const [a, b, c, d] = this.w;
      turned.siren = turned.indicator = turned.turn = 0; // nothing left over from the car before
      turned.flash = 1;
      Object.assign(turned, o);
      turned.roll = (o.roll || 0) + (a + c - b - d) * 0.022 + this.tilt * 0.022; // it sits low where a wheel is gone, and askew on a bent frame
      turned.pitch = (o.pitch || 0) + (c + d - a - b) * 0.011 - this.tilt * 0.006;
      up.call(car, turned);
      this.body.rotation.y = this.tilt * 0.026;
      this.pose();
    };
  }
  box(a, b, c, d) {
    this.u.uBox.value.set(a, b, c, max(0.3, d));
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
        h.r.rotation.set(0, (h.x < 0 ? PI : 0) + WOBBLE * j * cos(roll), LEAN * j + WOBBLE * j * sin(roll));
        h.r.position.y = -this.sink(k);
      });
    else if (this.all) {
      for (let i = 0; i < 4; i++) {
        const k = w[i],
          j = k * k;
        if (!k) continue;
        this.all.getMatrixAt(i, M);
        V.setFromMatrixPosition(M);
        const side = V.x < 0 ? -1 : 1;
        Q.makeRotationFromEuler(E3.set(0, side * WOBBLE * j * cos(roll), side * (LEAN * j + WOBBLE * j * sin(roll))));
        R.copy(M).setPosition(0, 0, 0);
        M.multiplyMatrices(Q, R).setPosition(V.x, V.y - this.sink(k), V.z);
        this.all.setMatrixAt(i, M);
      }
      this.all.instanceMatrix.needsUpdate = true;
    }
  }
  sink(k) {
    return k > RIM ? DROP : DROP * 0.4 * k;
  }
  show(h) {
    let sum = 0;
    if (h) for (const k of PARTS) sum += h[k] || 0;
    const on = sum > 0.001,
      { u } = this;
    if (!on) {
      if (!this.on) return;
      this.on = false;
      this.w.fill(0);
      this.tilt = 0;
      u.uHurt.value = u.uHub.value = 0;
      this.body.rotation.y = 0;
      this.pose();
      return;
    }
    this.on = true;
    u.uHurt.value = 1;
    u.uHurtE.value = h.engine;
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
      uHub.value = this.on ? this.w[i] : 0;
      m.material.uniformsNeedUpdate = true;
    };
    m.onAfterRender = () => {
      uHub.value = 0;
      m.material.uniformsNeedUpdate = true;
    };
  }
}
Dented.prototype.tilt = 0;

// ---------------------------------------------------------------- all of them
export class Dents {
  constructor(camp) {
    this.camp = camp;
    this.known = new WeakMap(); // built car: Dented
    this.shown = new Set(); // those with something to show
    this.count = 0;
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
    if (replay.on) dt = replay.dt;
    else if (camp.E.busy()) dt = 0;
    this.each((car, harm, own) => {
      const d = this.ready(car);
      if (!d) return;
      if (replay.on) harm = replay.harmOf(car, own);
      d.show(harm);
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
    const c = rig.cam.position;
    if (!(dt > 0) || Math.hypot(c.x - x, c.z - z) > FAR) return;
    const bad = h.out ? 1 : h.engine;
    if (bad > SMOKE && (d.next -= dt) <= 0) {
      const k = (bad - SMOKE) / (1 - SMOKE),
        near = own && ['cockpit', 'hood', 'bumper'].includes(rig.id); // you must still see the road
      d.next = 0.13 - 0.075 * k;
      V.set((Math.random() - 0.5) * 0.7, 0.86, d.vent).applyMatrix4(m);
      fx.fume(V, vx, vz, k, near ? 0.3 : own ? 0.5 : 1);
    }
    if (d.bike || Math.hypot(vx, vz) < 6) return;
    for (let i = 0; i < 4; i++)
      if (d.w[i] > RIM && Math.random() < dt * 34) {
        const B = d.u.uBox.value;
        V.set((i % 2 ? 1 : -1) * B.z * 0.92, 0.04, i < 2 ? B.x + 0.85 : B.y - 0.9).applyMatrix4(m);
        fx.grind(V, vx, vz);
      }
  }
}
