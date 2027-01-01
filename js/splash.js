// What puddles look and sound like (js/puddles.js has the numbers): the water in the road's surface, the sheets of spray that every
// wheel throws up, drops and mist, rings on the water behind it, a windscreen full of it, the rush in the sound. Campaign only.
// The sheets are real surfaces: every frame a wheel in water throws a fan of it to each side, and two fans one after the other are the
// edges of one piece of curtain that flies on by itself in the vertex shader. So nothing is moved here after it has been thrown.
import { THREE, U, GLSL, clamp } from './kit.js';
import { onEach, WAKES, SLOTS } from './poolshape.js';
import { TOWN, lay, layTown, depth, roadOf } from './puddles.js';
import { ROAD } from './net.js';
import { line as PIER, at as onPier } from './daikoku.js'; // one surface for three roads
import { project } from './ramps.js';
import { aside } from './seasons.js';

const SHEETS = 900, // pieces of curtain
  DROPS = 1800,
  LIFE = 0.95, // seconds a curtain lasts
  SEEN = 55, // metres from the player that others throw spray
  LEAST = 0.004, // metres of water that splash
  G = 9.8,
  DRAG = 2.1; // how fast the air stops it
const { abs, min, max, hypot, sqrt } = Math;
/** How much is thrown at each level of picture quality (js/quality.js) */
export const SPRAY = [1, 1, 0.8, 0.55, 0.35, 0];
let seed = 4711; // our own chance: that of the traffic does not move
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const LIT = `vec3 lit(vec3 p,out vec3 red){ vec3 sp; vec3 l=lampLight(p,vec3(0.,1.,0.),vec3(0.,1.,0.),0.,sp); l=l/(1.+.3*max(l.r,max(l.g,l.b))); red=vec3(0.); for(int i=0;i<TAILS;i++){ vec3 d=uTailP[i]-p; red+=uTailC[i]/(1.+dot(d,d)*.7); } return l+mix(uAmb[0]*2.2+vec3(.012,.014,.022),vec3(.05,.03,.015),uTun)+headLight(p,vec3(0.,1.,0.))*.55; }`;

function instanced(n, names, geo, mat, order) {
  const g = new THREE.InstancedBufferGeometry(),
    stride = names.length * 4,
    data = new Float32Array(n * stride),
    buf = new THREE.InstancedInterleavedBuffer(data, stride);
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo.p, 3));
  g.setIndex(geo.i);
  buf.setUsage(THREE.DynamicDrawUsage);
  names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.visible = false;
  return { mesh, data, buf, stride, n, i: 0, end: 0 };
}

export class Splash {
  constructor({ scene, fx, round }) {
    this.on = false;
    this.fx = fx;
    this.T = 0;
    this.time = { value: 0 };
    this.fill = { value: 0 };
    this.wakes = { value: Array.from({ length: WAKES }, () => new THREE.Vector4(0, 0, -99, 0)) };
    this.wake = 0;
    this.round = round; // the picture round the car (js/render.js) and where it was taken
    this.at = { value: new THREE.Vector3() };
    this.tables = {};
    this.wheels = new Map(); // by car: what each of its wheels threw last
    this.splat = 0; // water on the windscreen
    this.rush = this.side = this.hit = 0; // for the sound
    aside(() => this.make(scene));
    fx.onCar?.((id, st, dt) => this.on && this.car(id, st, dt));
  }
  /** The campaign's roads have water, casual mode's are compiled without a word of it */
  live(on) {
    this.on = on;
    if (!on) this.reset();
    onEach((m, path) => {
      m.defines ||= {};
      const has = !!m.defines.POOLS,
        ring = typeof path === 'string' && ROAD[path]?.di < 3, // casual mode's own
        t = this.on || !ring ? this.table(path) : null;
      if (t)
        Object.assign(m.uniforms, {
          uPools: t,
          uFill: this.fill,
          uPoolFrom: { value: path === PIER ? -onPier(0) : 0 },
          uWake: this.wakes,
          uRound: this.round,
          uRoundAt: this.at,
        });
      if (has === !!t) return;
      if (t) {
        m.defines.POOLS = 1;
        if (path === 'town') {
          m.defines.TOWNPOOLS = 1;
          const at = (ids, k) => new THREE.Vector4(...ids.map(id => ROAD[id].path.at(ROAD[id].path.len / 2)[k]));
          m.uniforms.uAve = { value: at(TOWN.slice(0, 4), 'x') };
          m.uniforms.uStr = { value: at(TOWN.slice(4), 'z') };
        }
      } else {
        delete m.defines.POOLS;
        delete m.defines.TOWNPOOLS;
      }
      m.needsUpdate = true;
    });
  }
  /** The table of a road as a texture, made when first asked for: {value} */
  table(path) {
    const id = typeof path === 'string' ? path : path === PIER ? 'daikoku' : path && roadOf(path);
    if (!id) return null;
    if (id in this.tables) return this.tables[id];
    const q = id === 'town' ? layTown() : lay(id);
    if (!q?.width) return (this.tables[id] = null);
    const t = aside(() => new THREE.DataTexture(q.data, q.width, (q.rows || 1) * SLOTS * 2, THREE.RGBAFormat, THREE.FloatType));
    t.needsUpdate = true;
    return (this.tables[id] = { value: t });
  }

  make(scene) {
    const { uTailP, uTailC } = this.fx.tails,
      TAILS = uTailP.value.length,
      uniforms = { ...U, uT: this.time, uTailP, uTailC },
      head = `\n#define TAILS ${TAILS}\nuniform float uT; uniform vec3 uTailP[TAILS],uTailC[TAILS]; ${GLSL}`,
      look = { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms };
    // a piece of curtain: x 0 to 1 from one throw to the next, y 0 to 1 up the fan
    const N = 9,
      geo = { p: [], i: [] };
    for (let k = 0; k <= N; k++) {
      geo.p.push(0, k / N, 0, 1, k / N, 0);
      if (k) geo.i.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1);
    }
    // aA, aB: place and time of the two throws; aC: way out (x, z), strength then and now; aD: speed of the car (x, z), metres thrown so far, seed
    this.sheets = instanced(
      SHEETS,
      ['aA', 'aB', 'aC', 'aD'],
      geo,
      new THREE.ShaderMaterial({
        ...look,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec4 aA,aB,aC,aD; varying vec3 vP,vL,vR; varying vec4 vS; varying float vPow; ${head} ${LIT}
    void main(){ float k=position.x, h=position.y; vec4 a=mix(aA,aB,k); float pw=mix(aC.z,aC.w,k), age=uT-a.w; vS=vec4(h,age,aD.z+k*distance(aA.xyz,aB.xyz),aD.w); vPow=pw;
      if(age<0.||age>${LIFE}||pw<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float v=length(aD.xy); float jag=vnoise(vec2(vS.z*1.9,aD.w*31.)); float up=min(1.5+.125*v,5.6)*pw*(.62+.76*jag), out_=min(1.8+.165*v,9.5)*pw*(.8+.4*jag);
      float slow=(1.-exp(-${DRAG}*age))/${DRAG}; vec2 go=aC.xy*out_*(1.-.62*h*h)*slow+aD.xy*(.13+.07*h+.10*(jag-.5))*slow;
      float y=up*(.10+.90*h)*age-${G / 2}*age*age; vec3 w=a.xyz+vec3(go.x,max(y,.015*h),go.y); vP=w; vL=lit(w+vec3(0.,.15,0.),vR); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `precision highp float; varying vec3 vP,vL,vR; varying vec4 vS; varying float vPow; ${GLSL}
    void main(){ float h=vS.x,age=vS.y,t=age/${LIFE},x=vS.z,sd=vS.w*57.; vec3 I=vP-cameraPosition; float d=length(I);
      // threads that run out along the throw, torn into fingers at the rim and into beads as it falls
      float thread=vnoise(vec2(x*8.+h*2.2+sd,h*1.6-age*2.))*.5+vnoise(vec2(x*23.+h*4.+sd,h*3.4-age*3.))*.5;
      float bead=vnoise(vec2(x*21.+sd,h*13.-age*7.))*.5+vnoise(vec2(x*55.+sd,h*31.-age*11.))*.5;
      float rim=1.-smoothstep(.46+.62*thread-.30*t,.70+.62*thread-.30*t,h); float body=mix(thread,bead,smoothstep(.10,.62,t*1.1+h*.35));
      float hole=smoothstep(.10+t*.66,.40+t*.60,body); float a=rim*hole*(1.-smoothstep(.55,1.,t))*smoothstep(0.,.03,age)*smoothstep(.35,1.6,d); a*=smoothstep(0.,.10,h+.06);
      if(a<.012) discard; float glint=smoothstep(.70,.92,bead)*(.6+.8*thread);
      vec3 c=(vL*(.14+.62*thread*thread)+vR*.42)*vec3(.82,.93,1.08)+vL*glint*1.3+vR*glint*.8; float cover=clamp(a*(.16+.40*hole+.45*glint)*min(vPow+.35,1.1),0.,.86);
      float fg=fogAmt(d,vP.y); c=mix(c,fogCol(I/d),fg); gl_FragColor=vec4(c*cover*1.25,cover*.72); }`,
      }),
      37,
    );
    // drops, drawn out along their flight, and mist. aP: place, time; aV: speed, life; aS: size (mist: metres, above 0.1), brightness, seed
    this.drops = instanced(
      DROPS,
      ['aP', 'aV', 'aS'],
      { p: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], i: [0, 1, 2, 0, 2, 3] },
      new THREE.ShaderMaterial({
        ...look,
        premultipliedAlpha: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec4 aP,aV,aS; varying vec2 q; varying vec3 vP,vC; varying float vA,vM,vN; ${head} ${LIT}
    void main(){ q=position.xy; float age=uT-aP.w,t=age/aV.w; if(age<0.||t>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; } vM=step(.1,aS.x); vN=aS.z;
      float k=mix(1.1,3.2,vM), g=mix(${G / 2},.5,vM), e=exp(-k*age); vec3 c=aP.xyz+vec3(aV.x,0.,aV.z)*(1.-e)/k; c.y+=mix(aV.y*age,aV.y*(1.-e)/k,vM)-g*age*age; c.y=max(c.y,aP.y-.04); vec3 v=vec3(aV.x*e,aV.y-2.*g*age,aV.z*e);
      vec3 to=c-cameraPosition; float d=length(to); vec3 w;
      if(vM>.5){ vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w=c+(rt*q.x+up*q.y)*aS.x*(.45+1.5*sqrt(t)); }
      else { vec3 ax=v*.017; float L=length(ax); ax/=max(L,1e-4); vec3 sd=normalize(cross(ax,to)+1e-5); w=c+ax*q.y*max(L,aS.x)+sd*q.x*(aS.x+.00045*d*uPx); }
      vP=w; vec3 red; vec3 l=lit(c,red); vC=(l+red*.6)*vec3(.88,.96,1.06)*aS.y; vA=(1.-t)*mix(1.,smoothstep(0.,.12,t)*(1.-t),vM)*smoothstep(.5,mix(1.2,4.,vM),d); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
        fragmentShader: `precision highp float; varying vec2 q; varying vec3 vP,vC; varying float vA,vM,vN; ${GLSL}
    void main(){ float r=length(q); if(r>1.) discard; vec3 I=vP-cameraPosition; float d=length(I),fg=fogAmt(d,vP.y); vec3 c=mix(vC,fogCol(I/d),fg);
      if(vM>.5){ float n=vnoise(q*2.1+vN*40.)*.65+vnoise(q*5.3+vN*17.)*.35; float a=smoothstep(1.,.15,r+(n-.5)*.7)*vA; gl_FragColor=vec4(c*a*.34,a*.16); }
      else { float a=(1.-r*r)*vA; gl_FragColor=vec4(c*a*1.35,a*.3); } }`,
      }),
      41,
    );
    scene.add(this.sheets.mesh, this.drops.mesh);
    // what lands on the windscreen: laid over the glass itself, seen from the seat
    this.glassU = { uSplat: { value: 0 }, uAge: { value: 9 } };
    this.glass = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...U, ...this.glassU },
        vertexShader:
          'varying vec3 vO,vP,vN; void main(){ vO=position; vN=normal; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
        fragmentShader: `precision highp float; varying vec3 vO,vP,vN; uniform samplerCube uCube; uniform float uSplat,uAge; ${GLSL}
    void main(){ if(uMirror>.5||uSplat<.01||abs(vN.z)<.25||vO.z>.25) discard; vec3 R=normalize(vP-cameraPosition); vec2 p=vO.xy; float a=0.; vec2 b=vec2(0.);
      // the first moment: water running up the glass in the wind, then what is left of it in beads and runs
      float run=vnoise(vec2(p.x*17.+vnoise(p*6.)*1.6,p.y*4.5-uAge*3.4))*.6+vnoise(vec2(p.x*43.,p.y*11.-uAge*5.))*.4; float wash=smoothstep(.62-.42*uSplat,.86,run)*exp(-uAge*2.6); a=wash; b=vec2(run-.5,.5-run);
      for(int k=0;k<3;k++){ float z=21.+float(k)*17.; vec2 g=p*z+float(k)*5.3,id=floor(g),f=fract(g)-.5; float n=h21(id+float(k)*19.); if(n>uSplat*.62) continue; f-=.5*(vec2(h21(id+3.),h21(id+8.))-.5); float r=length(f*vec2(1.,.72)),R0=.16+.24*h21(id+31.); float s=smoothstep(R0,R0*.72,r); if(s>a){ a=s; b=f/R0; } }
      if(a<.02) discard; vec3 m=normalize(R+vec3(-b.x,b.y,0.)*.75); vec3 c=min(textureLod(uCube,m,1.2).rgb,vec3(3.)); float edge=smoothstep(.45,1.,length(b)); vec3 sp; vec3 l=lampLight(vP,vec3(0.,1.,0.),-R,0.,sp);
      c=c*(1.15-.7*edge)+l*.05+vec3(.004,.005,.008); c+=smoothstep(.34,.12,length(b-vec2(-.35,.4)))*(l*.18+.05); gl_FragColor=vec4(c,a*(.62+.25*edge)*(1.-uTun*.3)); }`,
      }),
    );
    this.glass.visible = false;
    this.glass.renderOrder = 46;
    this.glass.frustumCulled = false;
    this.glass.userData.guest = true;
  }
  reset() {
    for (const q of [this.sheets, this.drops]) {
      q.data.fill(0);
      q.buf.needsUpdate = true;
      q.mesh.visible = false;
      q.end = 0;
    }
    this.wheels.clear();
    this.wakes.value.forEach(w => (w.w = 0));
    this.splat = this.rush = this.hit = 0;
    this.glass.visible = false;
    this.glass.removeFromParent();
  }

  // ---------- thrown ----------
  put(q, ...v) {
    const o = q.i * q.stride;
    q.i = (q.i + 1) % q.n;
    for (let k = 0; k < q.stride; k++) q.data[o + k] = v[k];
    q.buf.needsUpdate = true;
  }
  drop(x, y, z, vx, vy, vz, life, size, bright) {
    this.put(this.drops, x, y, z, this.T, vx, vy, vz, life, size, bright, rnd(), 0);
    this.drops.end = max(this.drops.end, this.T + life);
  }
  /** One car on the road: its wheels against the water. st: what js/fx.js `car` gets, or {m, wheels: [[x, z]...], speed} */
  car(id, st, dt) {
    const { camp } = this;
    if (!(dt > 0) || !(this.fill.value > 0.02) || !this.much) return;
    const e = st.m.elements,
      me = id === 'me',
      x0 = e[12],
      z0 = e[14],
      far = hypot(x0 - this.x, z0 - this.z),
      v = abs(st.speed || 0);
    if ((!me && far > SEEN) || v < 2.5 || (me && st.up > 0.05)) return void this.wheels.delete(id);
    const R = ROAD[camp.road];
    let c = this.wheels.get(id);
    if (!c)
      this.wheels.set(id, (c = { s: null, w: [0, 1, 2, 3].map(() => ({ on: 0, x: 0, y: 0, z: 0, p: 0, run: 0 })), x: x0, z: z0, seen: 0 }));
    c.seen = this.T;
    if (hypot(x0 - c.x, z0 - c.z) > 9) c.w.forEach(w => (w.on = 0));
    const px = x0 - c.x,
      pz = z0 - c.z;
    c.x = x0;
    c.z = z0;
    const q = project(R.path, x0, z0, c.s ?? camp.E.S.s, c.s == null || c.road !== R.id ? SEEN + 30 : 24, (c.at ||= {}));
    c.s = q.s;
    c.road = R.id;
    if (abs(q.lat) > 22) return;
    const sa = Math.sin(q.a),
      ca = Math.cos(q.a),
      wheels = st.wheels || st.specs.wheels,
      vx = px / dt,
      vz = pz / dt,
      sp = hypot(vx, vz),
      cx = sp > 1 && sp < 120 ? vx : -e[8] * v,
      cz = sp > 1 && sp < 120 ? vz : -e[10] * v;
    let wet = 0,
      turn = 0;
    for (let i = 0; i < 4; i++) {
      const [wx, wz] = wheels[i] || wheels[wheels.length - 1],
        dx = e[0] * wx + e[8] * wz,
        dz = e[2] * wx + e[10] * wz,
        y = e[13] + e[1] * wx + e[9] * wz,
        d = depth(R.id, q.s + (dx * sa - dz * ca) / max(0.5, 1 - R.path.curve(q.s) * q.lat), q.lat + dx * ca + dz * sa, this.fill.value),
        k = c.w[i],
        side = wx < 0 ? -1 : 1,
        back = i > 1;
      if (d < LEAST) {
        k.on = 0;
        continue;
      }
      const x = x0 + dx,
        z = z0 + dz,
        pow = clamp(sqrt(d / 0.034), 0.25, 1.25) * clamp((v - 2) / 9, 0, 1) * (back ? 0.62 : 1);
      if (!back) {
        wet = max(wet, pow * clamp(v / 30, 0.15, 1.3));
        turn += side * pow;
      }
      if (k.on) this.sheet(k, x, y, z, pow, e, side, cx, cz, back);
      else {
        // the first touch: a burst ahead and to both sides
        const n = Math.round((me ? 12 : 5) * pow * this.much * min(1.3, v / 22));
        for (let j = 0; j < n; j++) {
          const a = rnd() * 6.283,
            f = 0.3 + rnd() * 0.5;
          this.drop(
            x,
            y + 0.04,
            z,
            cx * f + Math.cos(a) * (1 + v * 0.07),
            1 + rnd() * min(5, 1 + v * 0.13) * pow,
            cz * f + Math.sin(a) * (1 + v * 0.07),
            0.4 + rnd() * 0.5,
            0.006 + rnd() * 0.009,
            0.9,
          );
        }
        k.run = 0;
        k.w0 = 0;
      }
      k.run += k.on ? hypot(x - k.x, z - k.z) : 0;
      if (!back && k.run >= (k.w0 || 0)) {
        k.w0 = k.run + 0.9 + v * 0.035;
        this.wakes.value[this.wake].set(x, z, U.uTime.value, clamp(pow * 1.1, 0.3, 1.2));
        this.wake = (this.wake + 1) % WAKES;
      }
      this.fly(x, y, z, pow, e, side, cx, cz, v, dt, me, back);
      k.on = 1;
      k.x = x;
      k.y = y;
      k.z = z;
      k.p = pow;
    }
    if (me) {
      this.hit = max(this.hit, wet > this.rush + 0.12 ? wet : 0);
      this.rush = max(this.rush, wet);
      this.side = wet ? clamp(turn, -1, 1) : this.side;
      if (wet > 0.3 && v > 13) this.wash(clamp((wet - 0.25) * 0.75, 0, 0.6));
    } else if (wet > 0.25 && far < 11) {
      // somebody else's, close by and thrown across your nose
      const h = camp.E.hero().group.matrixWorld.elements,
        ahead = -((x0 - h[12]) * h[8] + (z0 - h[14]) * h[10]);
      if (ahead > -3) this.wash(clamp(wet * (1.25 - far / 11), 0, 1));
    }
  }
  sheet(k, x, y, z, pow, e, side, cx, cz) {
    const len = hypot(e[0], e[2]) || 1;
    for (const s of [side, -side]) {
      const f = s === side ? 1 : 0.42; // under the car there is less room for it
      this.put(
        this.sheets,
        k.x,
        k.y + 0.02,
        k.z,
        this.before,
        x,
        y + 0.02,
        z,
        this.T,
        (e[0] / len) * s,
        (e[2] / len) * s,
        k.p * f,
        pow * f,
        cx,
        cz,
        k.run,
        s * 0.31 + side * 0.17 + 0.5,
      );
    }
    this.sheets.end = this.T + LIFE;
  }
  /** Drops and mist off one wheel */
  fly(x, y, z, pow, e, side, cx, cz, v, dt, me, back) {
    const n = pow * this.much * (me ? 1 : 0.5) * min(1.4, v / 16) * dt;
    for (let m = n * 190 + rnd(); m >= 1; m--) {
      const s = rnd() < 0.78 ? side : -side,
        o = (1.2 + min(8, v * 0.17)) * (0.35 + rnd() * 0.9) * pow,
        f = 0.1 + rnd() * 0.45,
        t = rnd() * dt;
      this.drop(
        x - cx * t,
        y + 0.06,
        z - cz * t,
        e[0] * s * o + cx * f,
        (1.1 + min(4.6, v * 0.115)) * (0.45 + rnd() * 0.85) * pow,
        e[2] * s * o + cz * f,
        0.45 + rnd() * 0.65,
        0.0025 + rnd() * rnd() * 0.009,
        0.75 + rnd() * 0.7,
      );
    }
    if (v > 9)
      for (let m = n * (back ? 44 : 20) + rnd(); m >= 1; m--)
        this.drop(
          x,
          y + 0.15,
          z,
          e[0] * side * (1 + v * 0.05) + cx * 0.4,
          0.8 + v * 0.03 * rnd(),
          e[2] * side * (1 + v * 0.05) + cz * 0.4,
          0.55 + rnd() * 0.5,
          0.22 + rnd() * 0.3 * pow,
          0.55,
        );
  }
  wash(k) {
    if (k > this.splat * 0.8) {
      if (k > this.splat + 0.1 || this.glassU.uAge.value > 0.5) this.glassU.uAge.value = 0;
      this.splat = max(this.splat, k);
    }
  }

  // ---------- once a frame ----------
  /** Before the cars are drawn: where the time and the camera's car are. level: picture quality, how much is thrown */
  begin(dt, camp, much) {
    this.camp = camp;
    this.much = much;
    this.before = this.T;
    this.T += dt || 0;
    this.time.value = this.T;
    this.fill.value = camp.puddles.fill;
    const g = camp.E.hero().group.position;
    this.x = g.x;
    this.z = g.z;
    this.at.value.set(g.x, g.y + 1.3, g.z);
    this.rush *= Math.exp(-dt * 9);
  }
  /** Traffic throws spray too: it is not in js/fx.js, so it is asked for here. rig: whose eyes */
  frame(dt, rig, hero) {
    if (!this.on) return;
    const { camp } = this;
    if (dt > 0 && this.fill.value > 0.02 && this.much) {
      for (const t of camp.E.traffic) {
        if (!t.on || t.taken || !t.o.group.visible) continue;
        const g = t.o.group,
          l = (t.body || t.len || 4.4) * 0.31,
          w = (t.wid || 1.7) / 2 - 0.16;
        if (hypot(g.position.x - this.x, g.position.z - this.z) > SEEN) continue;
        g.updateMatrixWorld();
        const q = (t.splash ||= { m: null, wheels: null, speed: 0 });
        q.m = g.matrixWorld;
        q.speed = t.v;
        q.wheels = [
          [-w, -l],
          [w, -l],
          [-w, l],
          [w, l],
        ];
        this.car(t, q, dt);
      }
      for (const [id, c] of this.wheels) if (this.T - c.seen > 1) this.wheels.delete(id);
    }
    for (const q of [this.sheets, this.drops]) q.mesh.visible = q.end > this.T;
    this.splat *= Math.exp(-dt * (this.splat > 0.3 ? 0.55 : 0.9));
    if (this.splat < 0.02) this.splat = 0;
    this.glassU.uAge.value += dt;
    this.glassU.uSplat.value = this.splat;
    const see = this.splat > 0 && rig.id === 'cockpit';
    if (see && this.car0 !== hero) {
      // the windscreen of this car
      this.car0 = hero;
      let pane = null;
      hero.group.traverse(o => !pane && o.material?.uniforms?.uWipe && o.material.uniforms.uSweep && (pane = o));
      this.pane = pane;
    }
    if (see && this.pane) {
      if (this.glass.parent !== this.pane.parent) this.pane.parent.add(this.glass);
      this.glass.geometry = this.pane.geometry;
      this.glass.position.copy(this.pane.position);
      this.glass.quaternion.copy(this.pane.quaternion);
      this.glass.scale.copy(this.pane.scale);
    }
    this.glass.visible = see && !!this.pane;
  }
  /** Water on the lens of a camera that rides outside */
  get lens() {
    return this.splat * 1.3;
  }
  /** The rush of it under the car, the thump as a wheel goes in. live: is anything heard now? */
  sound(live, P, inside) {
    const v = this.camp?.body.speed || 0;
    P.water?.({
      on: !!(live && this.on && this.rush > 0.015),
      rush: min(1, this.rush),
      hit: live ? this.hit : 0,
      pan: this.side * 0.45,
      speed: clamp(v / 45, 0, 1),
      inside,
    });
    this.hit = 0;
  }
}
