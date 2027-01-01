// What the things in Fukubiki Hall are made of: one shader for lacquer, chrome and enamel with its own three lights (warm sodium from
// above, pink from the left, cyan from the right) and a painted studio to mirror, pictures painted on a canvas, and a way to put
// pieces together. Everything made here is listed in `kit.made`, so that all of it can be given back when the hall is left.
import { THREE, U, lin } from '../kit.js';

export const FONT = '"DotGothic16", monospace';

const VERT = `varying vec3 vN, vP, vC; varying vec2 vUv;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=vec3(1.);
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
  vC=instanceColor;
#endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;

const FRAG = `precision highp float; varying vec3 vN, vP, vC; varying vec2 vUv;
uniform vec3 uCol; uniform float uMetal, uRough, uEmit, uAlpha, uFlash, uMirror; uniform mat3 uRoom;
#ifdef MAP
uniform sampler2D uMap;
#endif
vec3 studio(vec3 R){ // the room as polished things see it
  vec3 c=mix(vec3(.014,.012,.026), vec3(.075,.05,.05), smoothstep(-.1,.7,R.y));
  c+=vec3(3.2,2.05,1.0)*smoothstep(.9,.975,dot(R,normalize(vec3(-.35,.75,.56))));
  c+=vec3(1.5,1.4,1.6)*smoothstep(.93,.985,dot(R,normalize(vec3(.55,.45,.7))));
  float band=exp(-pow((R.y-.06)*5.,2.));
  c+=vec3(2.6,.35,1.15)*band*smoothstep(.25,.95,-R.x)+vec3(.2,1.55,2.4)*band*smoothstep(.25,.95,R.x);
  c+=vec3(.7,.4,.16)*exp(-pow((R.y-.42)*9.,2.))*(.5+.5*sin(R.x*11.));
  return c; }
void main(){ if(uMirror>.5&&vP.y<.02) discard;
  vec3 N=normalize(uRoom*vN), V=normalize(uRoom*(cameraPosition-vP)); if(dot(N,V)<0.) N=-N;
  vec3 base=uCol*vC; float a=uAlpha;
#ifdef MAP
  vec4 t=texture2D(uMap,vUv); if(t.a<.35) discard; base*=t.rgb;
#endif
  vec3 R=reflect(-V,N); float sh=mix(140.,6.,uRough), sk=mix(2.6,.18,uRough);
  vec3 diff=vec3(.07,.055,.11), spec=vec3(0.);
  vec3 L=normalize(vec3(-.4,.8,.62)), C=vec3(1.25,.86,.55); diff+=C*max(dot(N,L),0.); spec+=C*pow(max(dot(N,normalize(L+V)),0.),sh);
  L=normalize(vec3(-1.,.12,.22)); C=vec3(1.,.14,.5); diff+=C*.55*max(dot(N,L),0.); spec+=C*pow(max(dot(N,normalize(L+V)),0.),sh);
  L=normalize(vec3(1.,.22,.28)); C=vec3(.08,.62,1.); diff+=C*.6*max(dot(N,L),0.); spec+=C*pow(max(dot(N,normalize(L+V)),0.),sh);
  float fr=pow(1.-clamp(dot(N,V),0.,1.),4.);
  vec3 col=base*diff*(1.-uMetal*.85);
  col+=studio(normalize(mix(R,N,uRough*.5)))*mix(vec3(.04+.5*fr)*(1.-uRough*.85), base*.85+fr*.3, uMetal);
  col+=spec*sk*mix(vec3(.28),base,uMetal);
  col+=base*uEmit*(1.+uFlash);
#ifdef GLASS
  a=clamp(uAlpha+fr*.75+dot(spec,vec3(.2)),0.,1.); col+=vec3(.6,.75,1.)*fr*.5;
#endif
  gl_FragColor=vec4(col,a); }`;

export function createKit() {
  const made = new Set(),
    keep = x => (made.add(x), x),
    mats = new Map(),
    room = new THREE.Matrix3();
  /** color '#hex'. metal, rough 0..1, emit: how much it shines by itself, map: a picture, glass: see-through */
  function mat(color, { metal = 0, rough = 0.35, emit = 0, map = null, glass = false, alpha = 0.16, own = false } = {}) {
    const key = [color, metal, rough, emit, map?.uuid, glass, alpha].join();
    if (!own && mats.has(key)) return mats.get(key);
    const m = keep(
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide,
        transparent: glass,
        depthWrite: !glass,
        defines: { ...(map ? { MAP: 1 } : {}), ...(glass ? { GLASS: 1 } : {}) },
        uniforms: {
          uCol: { value: new THREE.Vector3(...lin(color)) },
          uMetal: { value: metal },
          uRough: { value: rough },
          uEmit: { value: emit },
          uAlpha: { value: glass ? alpha : 1 },
          uFlash: { value: 0 },
          uMirror: U.uMirror,
          uRoom: { value: room },
          uMap: { value: map },
        },
      }),
    );
    if (!own) mats.set(key, m);
    return m;
  }
  /** Bare light, for bulbs and tubes. Colours above 1 bloom */
  const light = (o = {}) => keep(new THREE.MeshBasicMaterial({ color: 0xffffff, ...o }));
  /** A picture painted with a 2d context */
  function paint(w, h, fn) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    fn(g, w, h);
    const t = keep(new THREE.CanvasTexture(cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  function mesh(geo, material, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = new THREE.Mesh(keep(geo), material);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    parent?.add(o);
    return o;
  }
  const G = {
    box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
    cyl: (r0, r1, h, seg = 32, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open),
    ball: (r, a = 24, b = 16, from = 0, len = Math.PI) => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, from, len),
    torus: (r, t, seg = 64, round = 14, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, round, seg, arc),
    lathe: (pts, seg = 32) =>
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(...p)),
        seg,
      ),
    /** A flat shape [x, y] pushed out along z, with its edges rounded */
    slab: (pts, depth, bevel = 0.012) => {
      const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
      const g = new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 16,
      });
      g.translate(0, 0, -depth / 2);
      return g;
    },
  };
  /** A rod from a to b */
  function rod(a, b, r, material, parent, seg = 12) {
    const va = new THREE.Vector3(...a),
      vb = new THREE.Vector3(...b),
      d = vb.clone().sub(va),
      o = mesh(G.cyl(r, r, d.length(), seg), material, parent);
    o.position.copy(va).add(vb).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return o;
  }
  /** Many of one piece: at(i) sets dummy's place, colour(i) optionally its '#hex' */
  function many(geo, material, n, parent, at, colour) {
    const o = new THREE.InstancedMesh(keep(geo), material, n),
      d = new THREE.Object3D(),
      c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      d.position.set(0, 0, 0);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      at(d, i);
      d.updateMatrix();
      o.setMatrixAt(i, d.matrix);
      if (colour) o.setColorAt(i, c.set(colour(i)));
    }
    o.frustumCulled = false;
    parent?.add(o);
    keep(o);
    return o;
  }
  const dispose = () => {
    for (const x of made) x.dispose?.();
    made.clear();
    mats.clear();
  };
  return { mat, light, paint, mesh, rod, many, keep, G, room, dispose };
}
