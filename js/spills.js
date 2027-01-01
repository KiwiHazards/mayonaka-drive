// What a damaged car leaves on the road: oil, coolant and fuel. Streaks while it drives, a puddle that grows while it stands, a splash where
// a blow tore something open. One ring of flat quads, one draw call, none at all while nobody leaks. Made by js/fx.js, fed by js/dents.js.
// Looks only: nobody slips on it.
import { THREE, U, GLSL } from './kit.js';

const MANY = 420,
  N = 8; // numbers per corner: x y z, across and along (-1 to 1), born, how dark, kind + a seed of its own
export const OIL = 0,
  COOLANT = 1,
  FUEL = 2;
const LIFE = [50, 26, 20]; // seconds until each is gone: fuel and water dry

/** low(x, z): height of the road; uT: the clock of js/fx.js; look: blending and depth, as its tyre marks have them */
export function createSpills({ low, uT, look }) {
  const data = new Float32Array(MANY * 4 * N),
    buf = new THREE.InterleavedBuffer(data, N);
  buf.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
  g.setAttribute('q', new THREE.InterleavedBufferAttribute(buf, 2, 3));
  g.setAttribute('k', new THREE.InterleavedBufferAttribute(buf, 3, 5));
  const ix = new Uint16Array(MANY * 6);
  for (let i = 0; i < MANY; i++)
    ix.set(
      [0, 1, 2, 2, 1, 3].map(v => v + i * 4),
      i * 6,
    );
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...look,
      side: THREE.DoubleSide,
      uniforms: { ...U, uT },
      vertexShader: `attribute vec2 q; attribute vec3 k; uniform float uT; varying vec3 vP; varying vec2 vQ; varying float a,vK,vS;
  void main(){ vK=floor(k.z); vS=fract(k.z); float life=vK<.5?${LIFE[0]}.:vK<1.5?${LIFE[1]}.:${LIFE[2]}.,age=uT-k.x; a=k.y*(1.-smoothstep(life*.55,life,age)); vQ=q; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vQ; varying float a,vK,vS; ${GLSL}
  void main(){ if(uMirror>.5||a<.005) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d;
    // no round blots: the edge runs out in fingers
    float r=length(vQ)+.5*(vnoise(vP.xz*2.7+vS*31.)-.4)+.22*(vnoise(vP.xz*9.+vS*7.)-.5);
    float in_=1.-smoothstep(.55,.9,r); if(in_<.01) discard;
    float thick=1.-smoothstep(.0,.8,r),film=vnoise(vP.xz*3.1+vS*5.)+.5*vnoise(vP.xz*8.);
    vec3 N=normalize(vec3((vnoise(vP.xz*7.)-.5)*.1,1.,(vnoise(vP.xz*7.+9.)-.5)*.1)),sp; vec3 l=lampLight(vP,N,V,.9,sp); sp=sp/(1.+sp*.5);
    float fr=pow(1.-clamp(dot(N,V),0.,1.),4.); vec3 sky=skyCol(reflect(-V,N))*(.08+.7*fr)*(1.-.7*uTun);
    // the colours of a thin film: strongest where it runs out
    vec3 bow=.5+.5*cos(6.28318*(film*.9+r*.5+vec3(0.,.33,.67))); bow=mix(vec3(dot(bow,vec3(.33))),bow,.75); float thin=smoothstep(.2,.75,r);
    vec3 c; float al;
    if(vK<.5){ c=vec3(.007,.005,.004)*(1.+l*2.)+bow*(l+.12)*.24*thin; al=.96; }
    else if(vK<1.5){ c=vec3(.09,.42,.22)*(l*.8+.1); al=.6+.25*thick; }
    else { c=vec3(.02,.02,.026)+bow*(l+.14)*.5*(.35+.65*thin); al=.55; }
    c+=sp*.3+sky; c=mix(c,fogCol(I/d),fogAmt(d,0.)*.9); al*=a*in_; gl_FragColor=vec4(c*al,al); }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.45; // under tyre marks
  mesh.visible = false;
  g.setDrawRange(0, 0);
  const owner = new Array(MANY).fill(null); // the puddle that is still growing there
  let i = 0,
    n = 0,
    end = 0;
  function write(j, x, z, cos, sin, long, wide, dark, kind) {
    const T = uT.value;
    for (let c = 0; c < 4; c++) {
      const u = c & 1 ? 1 : -1,
        v = c & 2 ? 1 : -1,
        o = (j * 4 + c) * N,
        px = x + cos * v * long - sin * u * wide,
        pz = z + sin * v * long + cos * u * wide;
      data[o] = px;
      data[o + 1] = 0.011 + low(px, pz);
      data[o + 2] = pz;
      data[o + 3] = u;
      data[o + 4] = v;
      data[o + 5] = T;
      data[o + 6] = dark;
      data[o + 7] = kind;
    }
    buf.addUpdateRange(j * 4 * N, 4 * N);
    buf.needsUpdate = true;
    end = Math.max(end, T + LIFE[Math.floor(kind)]);
    mesh.visible = true;
  }
  const next = () => {
    const j = i;
    i = (i + 1) % MANY;
    if (i >= n) g.setDrawRange(0, (n = j + 1) * 6);
    owner[j] = null;
    return j;
  };
  return {
    mesh,
    get count() {
      return uT.value < end ? n : 0;
    },
    /** One blot at (x, z), long and wide in metres, lying along (dx, dz) */
    drop(kind, x, z, dx, dz, long, wide, dark = 1) {
      const d = Math.hypot(dx, dz) || 1,
        turn = d > 0.01 ? [dx / d, dz / d] : [1, 0];
      write(next(), x, z, turn[0], turn[1], long / 2, wide / 2, dark, kind + Math.random() * 0.98);
    },
    /** A puddle under a car that stands: call it again and again. p: an object of the caller's own, one for each leak */
    pool(p, kind, x, z, dt, rate) {
      if (p.j == null || owner[p.j] !== p) {
        p.j = next();
        owner[p.j] = p;
        p.r = 0.12;
        p.seed = kind + Math.random() * 0.98;
        p.x = x;
        p.z = z;
        p.due = 0;
      }
      p.r = Math.min(1.3, p.r + (dt * rate * 0.16) / (p.r + 0.15));
      if ((p.due -= dt) > 0) return;
      p.due = 0.15;
      write(p.j, p.x, p.z, 1, 0, p.r, p.r * 0.86, 1, p.seed);
    },
    step() {
      if (mesh.visible && uT.value > end) this.reset();
    },
    shift(go) {
      for (let o = 0; o < n * 4 * N; o += N) go(data, o);
      buf.clearUpdateRanges();
      buf.needsUpdate = true;
    },
    reset() {
      data.fill(0);
      owner.fill(null);
      buf.clearUpdateRanges();
      buf.needsUpdate = true;
      i = n = end = 0;
      g.setDrawRange(0, 0);
      mesh.visible = false;
    },
  };
}
