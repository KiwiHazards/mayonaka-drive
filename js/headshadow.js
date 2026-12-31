// Shadows from the player's headlamps, campaign only. Everything solid in the beam within 70 m is drawn once a frame into a depth
// map seen from between the two lamps; headLight() in kit.js asks it (define HEADSHADOW) how much of the light arrives.
// One map does for both lamps: a second, very small map knows how near the nearest thing is around each spot, and from that and
// the spot's own distance follows how far apart the two lamps throw their shadows there, and how soft the edges are.
// The road is not in the map: it only receives. js/quality.js sets the size (PER_LEVEL.shadow), Settings the switch.
import * as THREE from '../vendor/three.module.min.js'; // not from kit.js, which reads SHADE from here

// width of the map for each step of PER_LEVEL.shadow; half as high. The first is never drawn: a shader that asks for shadows must
// have some map, or the graphics card reports an error
export const SIZES = [128, 1024, 2048];
export const WIDE = 0.8, // the map's half width and half height, metres at one metre
  HIGH = 0.4;
const NEAR = 0.35,
  FAR = 74,
  TILES = 128, // width of the small map
  LAMPS = 0.52, // half of what lies between the lamps
  BULB = 0.085, // how large a lamp is: the softness of an edge
  DARK = 0.95, // how much of the light a full shadow takes
  TAPS = [0, 4, 6], // looks at the map for each lamp
  CARS = [0, 6, 10], // cars at most, the nearest: heavy traffic must not cost more than ordinary traffic
  KEY = 'mayonaka.headshadow';

/** Read in kit.js, inside headLight. v: from the lamps to the place, a: metres along the beam, rt: the beam's right */
export const SHADE = /* glsl */ `
#ifdef HEADSHADOW
uniform highp sampler2DShadow uHsMap; uniform highp sampler2D uHsNear; uniform vec4 uHsK;
const vec2 HSD[6]=vec2[6](vec2(.0,.29),vec2(-.42,-.28),vec2(.55,-.33),vec2(-.62,.48),vec2(.12,-.87),vec2(.78,.54));
float headShade(vec3 v,vec3 N,float a,vec3 rt){ if(uHsK.x<=0.||a>=${FAR.toFixed(1)}) return 1.;
  const vec2 T=vec2(${WIDE},${HIGH}); vec3 up=cross(rt,uHeadDir); vec2 t=vec2(dot(v,rt),dot(v,up))/a, e=abs(t)/T; float m=max(e.x,e.y); if(m>=1.) return 1.;
  float q=1./a, gap=textureLod(uHsNear,t/T*.5+.5,0.).r-q; if(gap<q*.004) return 1.; // nothing before it
  // 1/distance is linear over the map on any flat surface: each look is compared with where this surface itself would be there
  float D=dot(N,v); D=(D<0.?-1.:1.)*max(abs(D),.015*a); vec2 g=vec2(dot(N,rt),dot(N,up))/D; g*=min(1.,q*9./max(length(g),1e-5));
  float bias=uHsK.y*1.6*(abs(g.x)+abs(g.y))+q*q*.05+q*.002, w=${LAMPS}*gap, r=${BULB}*gap+uHsK.y*1.15, s=0., n=uHsK.z;
  for(int i=0;i<6;i++){ if(float(i)>=n) break; vec2 o=HSD[i]*r;
    for(float k=-1.;k<2.;k+=2.){ vec2 p=vec2(o.x*k+w*k,o.y); float z=${(FAR / (FAR - NEAR)).toFixed(7)}*(1.-${NEAR}*(q+dot(g,p)+bias)); s+=texture(uHsMap,vec3((t+p)/T*.5+.5,clamp(z,0.,.99999))); } }
  return 1.-(1.-s/(2.*n))*uHsK.x*(1.-smoothstep(.86,1.,m))*(1.-smoothstep(${(FAR * 0.74).toFixed(1)},${FAR.toFixed(1)},a)); }
// The campaign's lamps: stronger than casual mode's, or no shadow of theirs would be seen between the neon. A hot middle, more
// for the road at a flat angle, and the edge of the light climbs to the left, as on a car that drives on the left.
vec3 headBeam(vec3 v,vec3 N,float a,float x,vec3 rt,float nl){ float c=1.-smoothstep(.2,.74,abs(x)/(a+1.5)), cut=1.-smoothstep(0.,.045*a+.3,v.y-uTilt*a-.012*a-.13*clamp(-x-.4,0.,6.));
  float hot=exp(-x*x/(1.6+.02*a*a)); vec3 hl=uHeadCol*c*mix(.09,1.,cut)*(nl*1.9+.4+.4*hot)*exp(-a/44.)/(1.+a*.05)*smoothstep(.2,5.,a); hl/=1.+.09*hl.r;
#ifdef CUBE
  hl*=.33; // the back of a car right ahead: seen, not burnt out
#endif
  return hl.r>.003?hl*headShade(v,N,a,rt):hl; }
#endif`;

// ---------------------------------------------------------------- who is drawn, and with what
const known = new WeakMap(), // material -> its twin for the map, or null when it throws none
  dressed = new Set(); // materials that have the define
const TAIL = 'gl_FragColor=vec4(HSUP?0.:gl_FragCoord.w);',
  // the shared night material: only what cuts holes is worked out (signs, bare boughs)
  NIGHT = `precision highp float; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vF; uniform sampler2D uMap; uniform vec4 uSeason;
  void main(){ float mode=floor(vF.z+.5); if(mode==1.||mode==5.||mode==8.){ if(texture2D(uMap,vUv).a<.5) discard; }
    if(uSeason.x>0.){ float tag=fract(vF.z); if(tag>.1&&tag<.4){ vec2 p=floor(vP.xz*9.)+floor(vP.y*9.)*17.; vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); if(fract((q.x+q.y)*q.z)<.62*uSeason.x) discard; } }
    ${TAIL} }`,
  UP = '#define HSUP (normalize(vN).y>.8)\n', // what looks up is ground: it is in the map, but nothing stands before anything because of it
  casts = m =>
    m.isShaderMaterial &&
    !m.transparent &&
    m.depthWrite &&
    m.depthTest &&
    m.colorWrite &&
    m.visible &&
    m.blending === THREE.NormalBlending &&
    !m.fragmentShader.includes('uReflMat'); // roads and water: they lie flat and only receive

/** The same vertices, holes included, but nothing worked out except how far off they are. Other materials keep their whole
 *  shader for it: what does not matter to the result is dropped by the compiler */
function twin(m) {
  let t = known.get(m);
  if (t === null) return null;
  if (t && t.userData.from === m.vertexShader) return t;
  if (!casts(m)) return (known.set(m, null), null);
  const night = m.uniforms.uMap && m.uniforms.uNoHead,
    f = m.fragmentShader,
    up = /varying vec3[^;]*\bvN\b/.test(f) ? UP : '#define HSUP false\n',
    { HEADSHADOW, ...defines } = m.defines || {};
  t = new THREE.ShaderMaterial({
    vertexShader: m.vertexShader,
    fragmentShader: up + (night ? NIGHT : f.replace(/void\s+main\s*\(\s*\)/, 'void hsMain()') + `\nvoid main(){ hsMain(); ${TAIL} }`),
    side: THREE.DoubleSide,
    defines,
    uniforms: m.uniforms,
  });
  // cars share a material and hand it their own numbers as each is drawn
  Object.defineProperty(t, 'uniformsNeedUpdate', { get: () => true, set() {} });
  t.userData.from = m.vertexShader;
  known.get(m)?.dispose();
  known.set(m, t);
  m.addEventListener('dispose', () => t.dispose());
  return t;
}
const lit = m => {
  const s = m.isShaderMaterial ? m.fragmentShader + m.vertexShader : '';
  return s.includes('HEADCONTACT') || s.split('headLight(').length > 1 + s.split('vec3 headLight(').length - 1;
};
const plain = new WeakSet(); // looked at, and not lit by the headlamps
function dress(m) {
  if (dressed.has(m) || plain.has(m)) return;
  if (m.uniforms?.uNoHead?.value) return; // for now
  if (!lit(m)) return void plain.add(m);
  dressed.add(m);
  m.defines = { ...m.defines, HEADSHADOW: 1 };
  m.needsUpdate = true;
  m.addEventListener('dispose', () => dressed.delete(m));
}

/** Seeds and names of three.js come from Math.random: the traffic's chance must not move because something is built here */
function apart(f) {
  const { random } = Math;
  let s = 7919;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return f();
  } finally {
    Math.random = random;
  }
}

const ball = new THREE.Sphere(),
  box = new THREE.Box3(),
  frustum = new THREE.Frustum(),
  M = new THREE.Matrix4(),
  x = new THREE.Vector3(),
  y = new THREE.Vector3(),
  z = new THREE.Vector3(),
  black = new THREE.Color(0, 0, 0),
  was = new THREE.Color();

export class HeadShadow {
  /** U: the uniforms all materials share (kit.js) */
  constructor(r, U) {
    apart(() => this.make(r, U)); // what is made here has names of its own: casual mode's rain must fall as before
  }
  make(r, U) {
    this.r = r;
    this.U = U;
    this.calls = this.tris = 0;
    this.on = true; // the switch in Settings
    try {
      this.on = localStorage.getItem(KEY) !== 'off';
    } catch {}
    this.size = 0;
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = false;
    this.cam.layers.enableAll();
    const e = this.cam.projectionMatrix;
    e.makePerspective(-WIDE * NEAR, WIDE * NEAR, HIGH * NEAR, -HIGH * NEAR, NEAR, FAR, r.coordinateSystem);
    this.cam.projectionMatrixInverse.copy(e).invert();
    this.list = [];
    // drawn by itself, so that the renderer need not walk through the city once more
    this.stage = new THREE.Scene();
    this.stage.matrixWorldAutoUpdate = false;
    this.stage.children = this.list;
    this.mats = [];
    this.cars = [];
    this.woken = new Set(); // bodywork that is lit by the headlamps now
    this.mine = null;
  }
  set(on) {
    this.on = on;
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {}
  }
  free() {
    this.map?.depthTexture.dispose();
    for (const k of ['map', 'tiles', 'near']) {
      this[k]?.dispose();
      this[k] = null;
    }
    this.size = 0;
    this.U.uHsMap.value = this.U.uHsNear.value = null;
    this.U.uHsK.value.x = 0;
  }
  build(size) {
    this.free();
    this.size = size;
    const o = { type: THREE.HalfFloatType, format: THREE.RedFormat, generateMipmaps: false },
      nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter },
      depth = new THREE.DepthTexture(size, size / 2, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.map = new THREE.WebGLRenderTarget(size, size / 2, { ...o, ...nearest, depthTexture: depth });
    this.tiles = new THREE.WebGLRenderTarget(TILES, TILES / 2, { ...o, ...nearest, depthBuffer: false });
    this.near = new THREE.WebGLRenderTarget(TILES, TILES / 2, {
      ...o,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.U.uHsMap.value = depth;
    this.U.uHsNear.value = this.near.texture;
    this.r.initRenderTarget(this.map);
    this.r.initRenderTarget(this.near);
    if (this.gather) return;
    const full = (fs, un) =>
      new THREE.ShaderMaterial({
        vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: 'precision highp float; precision highp sampler2D; uniform sampler2D t;' + fs,
        uniforms: { t: { value: null }, ...un },
        depthTest: false,
        depthWrite: false,
      });
    this.gather = full(
      'uniform int n; void main(){ ivec2 c=ivec2(gl_FragCoord.xy)*n; float m=0.; for(int j=0;j<n;j++) for(int i=0;i<n;i++) m=max(m,texelFetch(t,c+ivec2(i,j),0).r); gl_FragColor=vec4(m); }',
      { n: { value: 16 } },
    );
    // each tile is told of whatever could reach it: a near thing's shadows lie far apart, a far one's close together
    const tile = ((2 * WIDE) / TILES).toFixed(6);
    this.spread = full(
      `void main(){ ivec2 c=ivec2(gl_FragCoord.xy); float m=0.; for(int j=-1;j<=1;j++) for(int i=-15;i<=15;i++){ ivec2 p=c+ivec2(i,j); if(p.x<0||p.y<0||p.x>=${TILES}||p.y>=${TILES / 2}) continue;
        float v=texelFetch(t,p,0).r, reach=v*${(LAMPS + BULB).toFixed(3)}+${tile}*1.5; m=max(m,v*(1.-smoothstep(reach,reach+${tile}*2.,abs(float(i))*${tile}))); } gl_FragColor=vec4(m); }`,
    );
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.gather);
    this.quad.frustumCulled = false;
    this.flat = new THREE.Scene();
    this.flat.add(this.quad);
    this.flatCam = new THREE.Camera();
  }
  blit(m, from, to) {
    m.uniforms.t.value = from.texture;
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.flat, this.flatCam);
  }
  /** Everything visible that stands in the beam goes on the list, in its twin's material; new materials get the define */
  collect(o, own) {
    if (!o.visible || o === own) return;
    if (o.userData.throws && own) {
      // a car: not now, only the nearest are drawn
      ball.center.setFromMatrixPosition(o.matrixWorld);
      ball.radius = 6;
      if (frustum.intersectsSphere(ball)) this.cars.push([ball.center.distanceToSquared(this.U.uHead.value), o]);
      return;
    }
    this.take(o);
    for (const c of o.children) this.collect(c, own);
  }
  take(o) {
    const m = o.material;
    if (m && o.isMesh && !Array.isArray(m)) {
      dress(m);
      const t = twin(m);
      if (t && this.within(o)) {
        this.list.push(o);
        this.mats.push(m);
        o.material = t;
      }
    } else if (m && !Array.isArray(m)) dress(m);
  }
  /** One car. Bodywork is not lit by the headlamps in casual mode (uNoHead, it would light itself); here every car but yours is */
  car(o, near) {
    if (!o.visible) return;
    const m = o.material;
    if (m?.defines?.CUBE && m.uniforms.uNoHead?.value) {
      m.uniforms.uNoHead.value = 0;
      this.woken.add(m);
    }
    if (near) this.take(o);
    else if (m && !Array.isArray(m)) dress(m);
    for (const c of o.children) this.car(c, near);
  }
  /** Another car is yours now: it does not light itself */
  mind(own) {
    if (own === this.mine) return;
    this.mine = own;
    own?.traverse(o => {
      if (!this.woken.has(o.material)) return;
      o.material.uniforms.uNoHead.value = 1;
      this.woken.delete(o.material);
    });
  }
  within(o) {
    if (!o.frustumCulled) return true;
    const g = o.geometry;
    if (o.isInstancedMesh) {
      o.boundingSphere || o.computeBoundingSphere();
      ball.copy(o.boundingSphere);
    } else {
      g.boundingSphere || g.computeBoundingSphere();
      ball.copy(g.boundingSphere);
    }
    if (!frustum.intersectsSphere(ball.applyMatrix4(o.matrixWorld))) return false;
    // a stretch of street is long and flat: its box says more than a ball around it (only where one is there already)
    return o.isInstancedMesh || !g.boundingBox || frustum.intersectsBox(box.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
  }
  /** Take the define off again (casual mode, or the switch): three.js keeps both programs of a material, so this costs little */
  strip() {
    for (const m of dressed) {
      delete m.defines.HEADSHADOW;
      m.needsUpdate = true;
    }
    dressed.clear();
    for (const m of this.woken) m.uniforms.uNoHead.value = 1;
    this.woken.clear();
    this.mine = null;
    this.free();
  }
  /** Shaders of a place ahead of time, for both the picture and the map */
  ready(root, scene, cam) {
    if (!this.on) return;
    if (!this.size) apart(() => this.build(SIZES[0]));
    const back = [];
    apart(() =>
      root.traverse(o => {
        const m = o.material;
        if (!m || Array.isArray(m)) return;
        dress(m);
        const t = o.isMesh && twin(m);
        if (t) back.push([o, m, t]);
      }),
    );
    this.r.compile(root, cam, scene);
    for (const [o, , t] of back) o.material = t;
    this.r.compile(root, cam, scene);
    for (const [o, m] of back) o.material = m;
  }
  /** Once a frame, before anything else is drawn. own: the player's car, which throws none */
  frame(scene, own, level, campaign) {
    this.calls = this.tris = 0;
    if (!campaign || !this.on) {
      if (dressed.size) this.strip();
      return;
    }
    const { U } = this,
      size = SIZES[level] || SIZES[0],
      k = U.uHsK.value;
    if (size !== this.size) apart(() => this.build(size));
    k.x = 0;
    const lamps = level > 0 && U.uHeadCol.value.x > 0.01;
    // the lamps' own axes, as headLight() has them
    z.copy(U.uHeadDir.value).negate();
    x.crossVectors(U.uHeadDir.value, y.set(0, 1, 0)).normalize();
    y.crossVectors(x, U.uHeadDir.value);
    const { cam, r, list, mats } = this;
    cam.matrix.makeBasis(x, y, z).setPosition(U.uHead.value);
    cam.updateMatrixWorld(true);
    frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), r.coordinateSystem);
    if (lamps) scene.updateMatrixWorld();
    list.length = mats.length = 0;
    this.mind(own);
    this.cars.length = 0;
    apart(() => {
      this.collect(scene, lamps ? own : null);
      this.cars.sort((a, b) => a[0] - b[0]).forEach(([, o], i) => this.car(o, i < CARS[level]));
    });
    if (lamps) {
      const { calls, triangles } = r.info.render;
      r.getClearColor(was);
      const alpha = r.getClearAlpha();
      r.setClearColor(black, 0);
      r.setRenderTarget(this.map);
      r.clear();
      r.render(this.stage, cam);
      this.gather.uniforms.n.value = size / TILES;
      this.blit(this.gather, this.map, this.tiles);
      this.blit(this.spread, this.tiles, this.near);
      r.setRenderTarget(null);
      r.setClearColor(was, alpha);
      this.calls = r.info.render.calls - calls;
      this.tris = r.info.render.triangles - triangles;
      k.set(DARK, (2 * WIDE) / size, TAPS[level], 0);
    }
    for (let i = 0; i < list.length; i++) list[i].material = mats[i];
    list.length = mats.length = 0;
  }
}
