// The land the pass runs through: slopes, retaining walls, woods, far ridges and the city down below. Its shape comes from the road:
// north of it the hill goes up, south of it the ground falls away, and between two legs of the climb it runs from one to the other.
import { THREE, U, GLSL, clamp, rng } from '../kit.js';
import { TUN } from '../road.js';
import { path, half, walled, nearest, PLACE } from '../passroad.js';

const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t,
  LEN = path.len;
export const CITY = -62; // the height of the plain the city stands on
export const WALLH = 3.1;
/** Level ground beside the road for something to stand on: [middle, side, half its length, depth] */
const PADS = [
  [PLACE.tea.s, PLACE.tea.side, 17, 11],
  [PLACE.vending.s, PLACE.vending.side, 10, 4.5],
  [PLACE.shrine.s, PLACE.shrine.side, 5, 3.4],
];
const pad = (s, side) => {
  let k = 0,
    deep = 0;
  for (const [m, d, l, w] of PADS)
    if (d === side) {
      const q = 1 - step(l, l + 5, Math.abs(s - m));
      if (q > k) ((k = q), (deep = w));
    }
  return [k, deep];
};
/** How high the retaining wall stands at s: none where there is room behind the road */
export const wall = (s, side) => WALLH * walled(s, side) * (1 - pad(s, side)[0]) * (0.86 + 0.14 * Math.sin(s / 23));

const hash = (x, z) => {
    const q = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return q - Math.floor(q);
  },
  noise = (x, z) => {
    const i = Math.floor(x),
      j = Math.floor(z),
      f = x - i,
      g = z - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g);
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
const SAMPLE = [];
for (let s = TUN - 4; s <= LEN; s += 8) {
  const p = path.at(s);
  SAMPLE.push([p.x, p.z, p.y, (half(s, -1) + half(s, 1)) / 2, s]);
}
const MOUTH = path.at(TUN);
/** What the ground does d metres outside the edge of the road, north of it (n = 1) or south (-1) */
function lie(d, n, y) {
  const up = Math.max(0, n),
    down = Math.max(0, -n);
  let h = WALLH * step(0.22, 0.5, n) * step(-0.2, 0.3, d) + 34 * (1 - Math.exp((-d * 0.6 * up) / 34));
  h -= (y - CITY + 14) * (1 - Math.exp((-d * 0.5 * down) / (y - CITY + 14))) + Math.min(d, 60) * 0.1 * (1 - up);
  return h;
}
/** [height of the ground at a place in the world, height of the road beside it, metres to the road's centre, its s if that is under 34 m, the nearest s in steps of 8 m] */
export function land(x, z) {
  let sum = 0,
    hs = 0,
    ys = 0,
    dn = 1e9,
    sn = 0;
  for (const [px, pz, py, w, ps] of SAMPLE) {
    const dx = x - px,
      dz = z - pz,
      q = dx * dx + dz * dz;
    if (q > 4e5) continue;
    const d = Math.sqrt(q),
      k = 1 / ((q + 30) * (q + 30));
    if (d < dn) ((dn = d), (sn = ps));
    sum += k;
    ys += k * py;
    hs += k * (py + lie(Math.max(0, d - w), -dz / (d + 0.01), py));
  }
  if (!sum) return [CITY - 8, 0, 1e3];
  let h = hs / sum,
    y = ys / sum;
  const near = dn < 34 ? nearest(x, z) : null; // s only this close to the road
  if (near) {
    const p = path.at(near.s),
      lat = (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a),
      side = lat < 0 ? -1 : 1,
      w = half(near.s, side),
      d = Math.max(0, near.d - w),
      up = walled(near.s, side),
      [k, deep] = pad(near.s, side),
      t = step(7, 22, d);
    let g = p.y + (up > 0.5 ? wall(near.s, side) + d * 0.5 : -0.12 - d * 0.34 - d * d * 0.012);
    if (k) g = mix(g, p.y - 0.05 + Math.max(0, d - deep) * 0.9, k);
    h = mix(g, h, t);
    y = mix(p.y, y, t);
    dn = near.d;
  }
  // the hill the tunnel comes out of
  const tx = x - MOUTH.x,
    tz = z - MOUTH.z,
    back = -(tx * Math.sin(MOUTH.a) - tz * Math.cos(MOUTH.a)),
    lat = Math.abs(tx * Math.cos(MOUTH.a) + tz * Math.sin(MOUTH.a)),
    over = step(1, 14, back) * (1 - step(120, 260, lat)),
    cut = step(-24, -1, back) * step(8.6, 15, lat) * (1 - step(48, 90, lat)) * (1 - over);
  h = mix(h, Math.max(h, 11 + 34 * (1 - Math.exp(-Math.max(0, back) / 60))), over);
  h = mix(h, Math.max(h, 10.6), cut);
  const rough = step(8, 40, dn);
  h += rough * ((noise(x / 38, z / 38) - 0.5) * 9 + (noise(x / 13, z / 13) - 0.5) * 2.2);
  return [Math.max(h, CITY - 8), y, dn, near?.s, sn];
}

// ---------- materials ----------
// mist lies in the hollows below the road and along the foot of the slopes; the glow of the city comes from the south, low
const AIR = `
  float mist(vec3 P,float ref){ float n=vnoise(P.xz*.021+uTime*vec2(.016,.005)),m=vnoise(P.xz*.06-uTime*vec2(.01,.02)); float d=distance(P,cameraPosition); return smoothstep(-4.,-19.,P.y-ref+(n-.5)*13.)*(.5+.5*m)*(1.-exp(-d/40.)); }
  vec3 town(vec3 N){ return vec3(.115,.044,.05)*max(0.,dot(N,vec3(.18,-.12,.97))); }
  vec3 air(vec3 c,vec3 P,float ref){ vec3 I=P-cameraPosition; float d=length(I); c=mix(c,vec3(.095,.09,.16)+vec3(.07,.03,.025)*max(0.,I.z/d),mist(P,ref)*.82); return mix(c,fogCol(I/d),fogAmt(d,P.y)); }`;
const cull = 'if(uMirror>.5&&vP.y<.03) discard;';
/** Ground (kind 0), retaining walls (1), concrete (2). uv of a wall: metres along and up it; ref: height of the road beside */
function landMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: `attribute vec4 more; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; void main(){ vP=position; vN=normal; vUv=uv; vM=more; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vP,vN; varying vec2 vUv; varying vec4 vM; ${GLSL} ${AIR}
    void main(){ ${cull} vec3 N=normalize(vN),I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,alb; vec2 g=vP.xz+vP.y*vec2(.8,-.7); float n1=vnoise(g*.32),n2=vnoise(g*2.1),n3=h21(floor(g*7.)); float near=1.-smoothstep(20.,70.,d);
      if(vM.x<.5){ // leaf litter, moss and ferns
        alb=mix(vec3(.075,.052,.034),vec3(.05,.075,.032),smoothstep(.3,.7,n1*.6+n2*.4)); alb=mix(alb,vec3(.16,.085,.03),step(.86,n3)*near*.6); alb=mix(alb,vec3(.085,.13,.04),step(.8,h21(floor(g*5.)+31.))*near*.7); alb*=.7+.6*n2; N=normalize(N+vec3(n2-.5,0.,vnoise(g.yx*2.3+5.)-.5)*.7*near); }
      else if(vM.x<1.5){ // poured in panels, weathered: joints, form lines, weep holes with streaks below, moss from the top down
        vec2 q=vUv; float px=fract(q.x/4.),joint=1.-smoothstep(0.,.012,min(px,1.-px)),row=abs(fract(q.y/.9+.5)-.5)*.9; float top=vM.y-q.y;
        alb=vec3(.20,.195,.20)*(.72+.35*vnoise(q*vec2(.7,2.6))+.18*(n3-.5)); alb*=1.-.55*joint; alb*=1.-.28*(1.-smoothstep(.0,.03,row));
        vec2 h=vec2(mod(q.x,2.)-1.,mod(q.y,1.8)-.75); float hole=1.-smoothstep(.05,.065,length(h)); float streak=smoothstep(.09+.05*n2,0.,abs(h.x))*step(h.y,0.)*smoothstep(-.8,0.,h.y); alb=mix(alb,vec3(.06,.055,.05),streak*.6); alb=mix(alb,vec3(.008),hole);
        float moss=smoothstep(.35,.75,vnoise(q*vec2(1.1,.8))*.55+vnoise(q*4.3)*.3+.5*exp(-top*1.3)+.32*exp(-q.y*2.2)); alb=mix(alb,mix(vec3(.05,.085,.03),vec3(.10,.13,.045),n2),moss*.88);
        float hang=smoothstep(.0,.25,.9*vnoise(vec2(q.x*2.7,3.))+.35*vnoise(vec2(q.x*9.,8.))-top); alb=mix(alb,vec3(.055,.10,.035)*(.6+.8*n3),hang); }
      else { alb=vec3(.17,.165,.18)*(.75+.4*n2); alb=mix(alb,vec3(.06,.085,.035),smoothstep(.55,.8,n1*.5+n2*.5)*.8); }
      float snow=0.; if(season()){ float fallen=step(.6,n3)*step(vM.x,.5)*near; alb=mix(alb,vec3(.42,.2,.015),fallen*uSeason.y); alb=mix(alb,vec3(.27,.12,.14),fallen*uSeason.z*step(.93,n3));
        snow=smoothstep(.45,.85,N.y)*smoothstep(.22,.42,n1*.5+n2*.3+.25)*uSeason.x; alb=mix(alb,vec3(.34,.39,.56),snow); }
      vec3 s,l=mix(uAmb[1],uAmb[0],N.y*.5+.5)*(1.-.7*uTun)+uMoonCol*1.6*max(dot(N,uMoon),0.)+town(N)+lampLight(vP,N,V,.12+.3*uRain,s)*1.15+headLight(vP,N)*1.35; l=l/(1.+.2*max(l.r,max(l.g,l.b)));
      vec3 c=alb*l*1.9+s*alb*(.6+uRain)+vec3(.012,.018,.044)*snow; gl_FragColor=vec4(air(c,vP,vM.w),1.); }`,
  });
}

// ---------- plants ----------
const COLS = 6; // cedar, cedar, bamboo, broadleaf, silver grass, fern
/** Every plant as a painted card, light and shade only: the shader gives it its green */
export function paintPlants() {
  const W = 128,
    H = 256,
    cv = document.createElement('canvas');
  cv.width = W * COLS;
  cv.height = H;
  const g = cv.getContext('2d'),
    r = rng(9),
    tone = v => `rgb(${(v = Math.round(clamp(v, 0, 1) * 255))},${v},${v})`;
  const leafy = (x, y, l, a, w, v) => {
    g.strokeStyle = tone(v);
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a) * l * 0.5,
      y + Math.sin(a) * l * 0.5 - l * 0.12,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l + l * 0.12,
    );
    g.stroke();
  };
  for (let c = 0; c < 2; c++) {
    // cedars: boughs in tiers that hang a little, denser and darker inside
    g.save();
    g.translate(W * c + W / 2, 0);
    g.beginPath();
    g.rect(-W / 2, 0, W, H);
    g.clip();
    g.fillStyle = tone(0.3);
    g.fillRect(-2, 20, 4, H);
    const bare = c ? 0.2 : 0.1;
    for (let pass = 0; pass < 2; pass++)
      for (let y = 4; y < H * (1 - bare); y += c ? 3.4 : 2.9) {
        const t = y / (H * (1 - bare)),
          tier = 0.72 + 0.28 * Math.sin(t * (c ? 31 : 25) + c),
          w = (3 + (c ? 40 : 52) * Math.pow(t, 0.72)) * tier * (t > 0.9 ? 1 - (t - 0.9) * 5 : 1);
        for (let k = 0; k < 7; k++) {
          const u = (r() * 2 - 1) * (pass ? 0.85 : 1),
            x = u * w * 0.55;
          leafy(
            x,
            y + r() * 4,
            w * (0.24 + r() * 0.3),
            u < 0 ? Math.PI - 0.45 - r() * 0.3 : 0.45 + r() * 0.3,
            2.6,
            pass ? 0.42 + r() * 0.5 + 0.12 * (1 - Math.abs(u)) : 0.2 + r() * 0.14,
          );
        }
      }
    g.restore();
  }
  g.save();
  g.translate(W * 2, 0);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  for (let i = 0; i < 9; i++) {
    // bamboo: canes that bow at the top, leaves in sprays
    const x0 = 12 + i * 13 + r() * 6,
      bow = (r() - 0.5) * 50,
      top = 8 + r() * 50,
      at = t => [x0 + bow * t * t * t, H + (top - H) * t];
    g.strokeStyle = tone(0.55 + r() * 0.3);
    g.lineWidth = 2.6;
    g.beginPath();
    for (let t = 0; t <= 1; t += 0.05) g.lineTo(...at(t));
    g.stroke();
    g.fillStyle = tone(0.2);
    for (let t = 0.06; t < 0.9; t += 0.08) g.fillRect(at(t)[0] - 2, at(t)[1], 4, 1);
    for (let k = 0; k < 46; k++) {
      const [x, y] = at(0.38 + 0.62 * Math.sqrt(r()));
      for (let q = 0; q < 3; q++) leafy(x + (r() - 0.5) * 20, y + (r() - 0.5) * 10, 7 + r() * 8, 0.5 + r() * 2.2, 1.9, 0.3 + r() * 0.65);
    }
  }
  g.restore();
  g.save();
  g.translate(W * 3, 0);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  g.fillStyle = tone(0.24);
  g.fillRect(61, 130, 5, 126);
  for (let k = 0; k < 520; k++) {
    // a broadleaf tree: clumps, each lit from above
    const q = k % 13,
      cx = 64 + Math.sin(q * 2.4) * 36 * Math.sqrt((q + 1) / 13),
      cy = 84 + Math.cos(q * 2.4) * 52 * Math.sqrt((q + 1) / 13),
      a = r() * 6.283,
      d = Math.sqrt(r()) * 23,
      y = cy + Math.sin(a) * d * 0.8;
    g.fillStyle = tone(0.42 - ((y - cy) / 23) * 0.35 + r() * 0.25 + (k < 200 ? -0.2 : 0));
    g.fillRect(cx + Math.cos(a) * d, y, 4 + r() * 4, 3 + r() * 3);
  }
  g.restore();
  g.save();
  g.translate(W * 4, 0);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  for (let k = 0; k < 90; k++) {
    // silver grass: blades and plumes
    const x = 64 + (r() - 0.5) * 34,
      l = 90 + r() * 130,
      a = -Math.PI / 2 + ((x - 64) / 34) * 1.2 + (r() - 0.5) * 0.5,
      tip = [x + Math.cos(a) * l, H + Math.sin(a) * l + 30];
    g.strokeStyle = tone(0.3 + r() * 0.4);
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, H);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.4, H - l * 0.7, ...tip);
    g.stroke();
    if (k % 5 === 0)
      for (let q = 0; q < 26; q++) {
        g.fillStyle = tone(0.75 + r() * 0.25);
        g.fillRect(tip[0] - Math.cos(a) * q * 1.4 + (r() - 0.5) * 6, tip[1] + q * 1.3 - 14, 2, 2);
      }
  }
  g.restore();
  g.save();
  g.translate(W * 5, 0);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  for (let k = 0; k < 15; k++) {
    // ferns and low shrubs
    const a = -Math.PI + (k / 14) * Math.PI,
      l = 58 + r() * 60;
    for (let t = 0; t < 1; t += 0.035) {
      const x = 64 + Math.cos(a) * l * t * 0.55,
        y = H - Math.sin(-a) * l * t * 1.6 + t * t * 50;
      for (const d of [-1, 1]) leafy(x, y, 15 * (1 - t) + 3, a + d * 1.2, 2.2, 0.35 + 0.5 * r());
    }
  }
  g.restore();
  // colour the empty part like the plant, so no dark rim shows when it is made smaller
  const d = g.getImageData(0, 0, cv.width, H);
  for (let i = 0; i < d.data.length; i += 4)
    if (d.data[i + 3] < 90) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 96;
      d.data[i + 3] = 0;
    } else d.data[i + 3] = 255;
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 2;
  return t;
}
function plantMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...U, uMap: { value: paintPlants() } },
    vertexShader: `attribute vec4 inst; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform float uTime;
    void main(){ vec4 w=instanceMatrix*vec4(position,1.); vec3 o=instanceMatrix[3].xyz; float h=w.y-o.y; w.x+=sin(uTime*.9+inst.y*40.+o.x*.1)*h*h*.0009; vR=vec3(w.x-o.x,h*.10+.4,w.z-o.z); vH=uv.y; vUv=vec2((uv.x+floor(inst.x+.5))/${COLS}.,uv.y); vP=w.xyz; vI=inst; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vP,vR; varying vec2 vUv; varying vec4 vI; varying float vH; uniform sampler2D uMap; ${GLSL} ${AIR}
    void main(){ ${cull} vec4 t=texture2D(uMap,vUv); if(t.a<.42) discard; vec3 I=vP-cameraPosition; float d=length(I); vec3 V=-I/d,N=normalize(normalize(vR)*1.1+V*.55); float k=vI.x,v=t.r;
      vec3 a= k<1.5?mix(vec3(.045,.085,.05),vec3(.085,.105,.04),vI.y): k<2.5?mix(vec3(.10,.15,.045),vec3(.17,.17,.06),vI.y): k<3.5?mix(vec3(.06,.09,.035),vec3(.20,.075,.03),step(.72,vI.y)*vI.y): k<4.5?mix(vec3(.12,.11,.05),vec3(.33,.29,.23),smoothstep(.6,.8,v)): vec3(.07,.12,.04);
      vec3 frost=vec3(0.); if(season()){ if(k>2.5&&k<3.5){ // the broadleaf trees of the pass: cherry, maple
          a=mix(a,mix(vec3(.5,.17,.3),vec3(.62,.36,.44),vI.y),uSeason.z); a=mix(a,mix(vec3(.36,.05,.015),vec3(.46,.25,.01),vI.y),uSeason.y); a=mix(a,vec3(.05,.12,.06),uSeason.w); frost=vec3(.03,.012,.018)*v*uSeason.z; }
        float white=smoothstep(.38,.72,v+.25*vH-.1+.2*(vnoise(vUv*vec2(70.,48.))-.5))*uSeason.x; a=mix(a,vec3(.26,.31,.48),white); frost+=vec3(.012,.018,.046)*white; }
      vec3 alb=a*(.25+1.7*v*v+.25*v); float deep=k<3.5?mix(.35,1.,smoothstep(0.,.7,vH)):1.; vec3 s,l=mix(uAmb[1],uAmb[0],N.y*.5+.5)*deep+uMoonCol*2.2*max(dot(N,uMoon),0.)*deep+town(N)*1.5*deep+lampLight(vP,N,V,0.,s)*1.25+headLight(vP,N)*1.5; l=l/(1.+.18*max(l.r,max(l.g,l.b)));
      gl_FragColor=vec4(air(alb*l*2.1+frost,vP,vI.z),1.); }`,
  });
}
/** Upright cards crossed: three for a tree, two for what grows low */
export function plantGeometry(n) {
  const p = [],
    u = [],
    ix = [],
    quad = (v, w) => {
      const o = p.length / 3;
      v.forEach(q => p.push(...q));
      w.forEach(q => u.push(...q));
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI) / n,
      c = Math.cos(a) / 2,
      s = Math.sin(a) / 2;
    quad(
      [
        [-c, 0, -s],
        [c, 0, s],
        [c, 1, s],
        [-c, 1, -s],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return g;
}

// ---------- building it ----------
export class Sheet {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.m = [];
    this.i = [];
  }
  vert(p, n, u, m) {
    this.p.push(...p);
    this.n.push(...n);
    this.u.push(...u);
    this.m.push(...m);
    return this.p.length / 3 - 1;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(),
      F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('uv', F(this.u, 2));
    g.setAttribute('more', F(this.m, 4));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}
const BIG = 14, // squares of the far ground, and into how many each is cut beside the road
  CUT = 4,
  X0 = Math.floor((MOUTH.x - 420) / BIG),
  Z0 = -86,
  NX = 146,
  NZ = 118;
export function buildLand(group) {
  const mat = landMaterial(),
    fine = new Uint8Array(NX * NZ),
    cache = new Map(),
    at = (i, j) => {
      // corners in units of a cut
      const k = i * 4096 + j;
      let v = cache.get(k);
      if (!v) {
        const x = X0 * BIG + (i * BIG) / CUT,
          z = Z0 * BIG + (j * BIG) / CUT;
        v = [x, 0, z, 0, 0];
        const [h, ref, d, s] = land(x, z);
        v[1] = h;
        v[3] = ref;
        v[4] = d;
        if (s != null && d < 40) {
          // under the road and its verge the ground stays out of the way
          const p = path.at(s),
            side = (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a) < 0 ? -1 : 1;
          if (d < half(s, side) + (wall(s, side) > 0.4 ? 3.6 : 2.2) && s > TUN - 2) v[1] = Math.min(h, p.y - 2.2);
        }
        cache.set(k, v);
      }
      return v;
    };
  for (let s = TUN; s < LEN; s += 4) {
    const p = path.at(s);
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const i = Math.floor(p.x / BIG + a * 0.95) - X0,
          j = Math.floor(p.z / BIG + b * 0.95) - Z0;
        fine[j * NX + i] = 1;
      }
  }
  const height = (i, j) => {
    // on the border of a cut square the ground follows the big square next to it, so no gap opens
    const big = (a, b) => a >= 0 && b >= 0 && a < NX && b < NZ && !fine[b * NX + a],
      ci = i / CUT,
      cj = j / CUT,
      fi = i % CUT,
      fj = j % CUT;
    if (!fi && !fj) return at(i, j)[1];
    if (!fi && (big(ci - 1, Math.floor(cj)) || big(ci, Math.floor(cj)))) return mix(at(i, j - fj)[1], at(i, j - fj + CUT)[1], fj / CUT);
    if (!fj && (big(Math.floor(ci), cj - 1) || big(Math.floor(ci), cj))) return mix(at(i - fi, j)[1], at(i - fi + CUT, j)[1], fi / CUT);
    return at(i, j)[1];
  };
  const sheets = new Map(),
    T = 19; // squares to a side of one mesh
  for (let b = 0; b < NZ; b++)
    for (let a = 0; a < NX; a++) {
      const cut = fine[b * NX + a],
        k = Math.floor(a / T) * 100 + Math.floor(b / T);
      if (!sheets.has(k)) sheets.set(k, Object.assign(new Sheet(), { seen: new Map() }));
      const S = sheets.get(k),
        e = cut ? 1 : CUT,
        put = (i, j) => {
          const key = i * 4096 + j;
          if (S.seen.has(key)) return S.seen.get(key);
          const v = at(i, j),
            h = height(i, j),
            q = e,
            nx = (height(Math.max(0, i - q), j) - height(i + q, j)) / ((2 * q * BIG) / CUT),
            nz = (height(i, Math.max(0, j - q)) - height(i, j + q)) / ((2 * q * BIG) / CUT),
            l = Math.hypot(nx, 1, nz),
            o = S.vert([v[0], h, v[2]], [nx / l, 1 / l, nz / l], [0, 0], [0, 0, 0, v[3]]);
          S.seen.set(key, o);
          return o;
        };
      for (let j = b * CUT; j < (b + 1) * CUT; j += e)
        for (let i = a * CUT; i < (a + 1) * CUT; i += e) {
          const m = at(i, j);
          if (cut) {
            // the mouth of the tunnel stays open
            const tx = m[0] + 1.7 - MOUTH.x,
              tz = m[2] + 1.7 - MOUTH.z,
              back = -(tx * Math.sin(MOUTH.a) - tz * Math.cos(MOUTH.a)),
              lat = tx * Math.cos(MOUTH.a) + tz * Math.sin(MOUTH.a);
            if (Math.abs(lat) < 11 && back > -5 && back < 12) continue;
          }
          const p = put(i, j),
            q = put(i + e, j),
            r = put(i + e, j + e),
            t = put(i, j + e);
          S.i.push(p, r, q, p, t, r);
        }
    }
  for (const S of sheets.values()) if (S.i.length) group.add(S.mesh(mat));

  // along the road: the wall on the hill's side, the verge on the other, both as exact as the road itself
  for (const side of [-1, 1])
    for (let s0 = TUN + 2; s0 < PLACE.park[1] + 4; s0 += 240) {
      const S = new Sheet(),
        s1 = Math.min(PLACE.park[1] + 4, s0 + 240),
        n = Math.ceil((s1 - s0) / 2.5);
      let was = null;
      for (let q = 0; q <= n; q++) {
        const s = s0 + ((s1 - s0) * q) / n,
          p = path.at(s),
          w = half(s, side),
          h = wall(s, side),
          y = path.y(s),
          k = path.curve(s) * side,
          most = k > 0.004 ? 1 / k - 1.5 : 1e9,
          ox = Math.cos(p.a) * side,
          oz = Math.sin(p.a) * side,
          row = [],
          put = (x, up, kind, nout, nup, tall = 0) => {
            const e = Math.min(x, most),
              v = [p.x + ox * e, y + up, p.z + oz * e];
            if (x > w + 1) v[1] = land(v[0], v[2])[0];
            const l = Math.hypot(nout, nup);
            row.push(S.vert(v, [(ox * nout) / l, nup / l, (oz * nout) / l], kind === 1 ? [s, up] : [0, 0], [kind, tall, 0, y]));
          };
        const lean = 0.05 + 0.07 * h;
        put(w + 0.04, -0.3, 1, -1, 0.08, h);
        put(w + 0.04 + lean, h, 1, -1, 0.08, h);
        put(w + 0.04 + lean, h, 2, 0, 1);
        put(w + 0.5 + lean, h - 0.02, 2, 0, 1);
        const dn = h > 0.4 ? -0.45 : 0.35;
        put(w + 0.5 + lean, h - 0.03, 0, dn, 1);
        for (const e of [1.7, 3.2, 5, 7, 9]) {
          const x = Math.min(w + e, most),
            g = q => land(p.x + ox * q, p.z + oz * q)[0];
          put(w + e, 0, 0, clamp((g(x - 0.7) - g(x + 0.7)) / 1.4, -2, 2), 1);
        }
        if (was)
          for (const c of [0, 2, 4, 5, 6, 7, 8]) {
            const A = was[c],
              B = was[c + 1],
              C = row[c + 1],
              D = row[c];
            side > 0 ? S.i.push(A, B, C, A, C, D) : S.i.push(A, C, B, A, D, C);
          }
        was = row;
      }
      group.add(S.mesh(mat));
    }
}

/** Woods. free(x, z, near) says where nothing may grow. Returns the trunks near the road, for the camera test. */
export function plant(group, free) {
  const mat = plantMaterial(),
    tree = plantGeometry(3),
    low = plantGeometry(2),
    r = rng(4711),
    lots = new Map(),
    trunks = [],
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0);
  let count = 0;
  const put = (kind, x, y, z, w, h, ref) => {
    const isTree = kind < 4,
      k = (isTree ? 1 : 0) + ':' + Math.floor(x / (isTree ? 240 : 260)) + ':' + Math.floor(z / (isTree ? 240 : 260));
    if (!lots.has(k)) lots.set(k, { isTree, m: [], a: [] });
    const L = lots.get(k);
    M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(UP, r() * 3.14), new THREE.Vector3(w, h, w));
    L.m.push(...M.elements);
    L.a.push(kind, r(), ref, 0);
    count++;
  };
  // trees: close together beside the road, thinner far away, where only their tops show
  for (const [cell, from, to] of [
    [5.2, 0, 52],
    [11, 52, 150],
    [19, 150, 420],
  ]) {
    const x0 = X0 * BIG + 20,
      z0 = Z0 * BIG + 20;
    for (let x = x0; x < x0 + NX * BIG - 40; x += cell)
      for (let z = z0; z < z0 + NZ * BIG - 40; z += cell) {
        const px = x + (r() - 0.5) * cell * 0.9,
          pz = z + (r() - 0.5) * cell * 0.9,
          rough = SAMPLE_NEAR(px, pz);
        if (rough < from || rough >= to) continue;
        const [y, ref, d, , s] = land(px, pz);
        if (y < CITY + 2) continue;
        const what = free(px, pz, d, s, y - ref);
        if (!what) continue;
        const grove = noise(px / 47 + 9, pz / 47),
          bamboo = grove > 0.66 && d < 60,
          leaf = !bamboo && noise(px / 30, pz / 30 + 50) > 0.7,
          big = 0.75 + r() * 0.5;
        if (r() < 0.1 + (what < 1 ? 1 - what : 0)) continue;
        const far = cell > 6 ? 1.25 : 1;
        if (bamboo) put(2, px, y - 0.4, pz, 5.5 * big, 10.5 * big, ref);
        else if (leaf) put(3, px, y - 0.4, pz, 7 * big * far, 8.5 * big * far, ref);
        else put(r() < 0.5 ? 0 : 1, px, y - 0.6, pz, 6.6 * big * far, (15 + 6 * r()) * big * far, ref);
        if (d < 24) trunks.push([px, pz, y]);
      }
  }
  // the edge of the road: ferns and grass along the top of the walls and beyond the rails
  for (const side of [-1, 1])
    for (let s = TUN + 6; s < PLACE.park[1]; s += 1.7) {
      if (r() < 0.25 || pad(s, side)[0] > 0.3) continue;
      const w = half(s, side) + (walled(s, side) > 0.5 ? 0.9 : 1.3) + r() * 2.8;
      if (path.curve(s) * side * w > 0.75) continue;
      const p = path.pos(s, side * w),
        [y, ref] = land(p.x, p.z),
        grass = noise(s / 19, side * 7) > 0.55;
      const h = grass ? 1.1 + r() * 0.7 : 0.6 + r() * 0.5;
      put(grass ? 4 : 5, p.x, y - 0.12, p.z, grass ? 1.5 : 1.7, h, ref);
    }
  for (const { isTree, m, a } of lots.values()) {
    const g = (isTree ? tree : low).clone(),
      o = new THREE.InstancedMesh(g, mat, a.length / 4);
    o.instanceMatrix.array.set(m);
    g.setAttribute('inst', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
    o.computeBoundingSphere();
    if (!isTree) o.layers.set(1); // too small to matter in the reflections on the cars
    group.add(o);
  }
  return { trunks, count };
}
const SAMPLE_NEAR = (x, z) => {
  let d = 1e9;
  for (let i = 0; i < SAMPLE.length; i += 2) d = Math.min(d, (SAMPLE[i][0] - x) ** 2 + (SAMPLE[i][1] - z) ** 2);
  return Math.sqrt(d);
};

/** The far view: ridges behind and to the sides, and to the south the plain full of lights */
export function buildFar(group) {
  const cx = 830,
    cz = -450;
  // ridges: [distance, height above the plain, how rough, shade]
  for (const [R, H, seed, shade] of [
    [1850, 520, 3, 0.75],
    [1150, 330, 11, 0.35],
  ]) {
    const p = [],
      a = [],
      ix = [],
      n = 220;
    for (let i = 0; i <= n; i++) {
      const t = Math.PI * (0.94 + (1.12 * i) / n), // from the west round by the north to the east
        c = Math.cos(t),
        s = Math.sin(t),
        ends = step(0, 0.16, i / n) * (1 - step(0.84, 1, i / n)),
        h =
          (0.45 + 0.35 * noise(i / 17 + seed, seed) + 0.17 * noise(i / 6, seed) + 0.05 * noise(i / 1.7, seed) + 0.02 * hash(i, seed)) *
          H *
          (0.25 + 0.75 * ends);
      p.push(cx + c * R, CITY - 30, cz + s * R, cx + c * R, CITY + h, cz + s * R);
      a.push(0, shade, 1, shade);
      if (i) {
        const o = i * 2;
        ix.push(o - 2, o - 1, o, o, o - 1, o + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('a', new THREE.Float32BufferAttribute(a, 2));
    g.setIndex(ix);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...U },
        vertexShader:
          'attribute vec2 a; varying vec2 v; varying vec3 vP; void main(){ v=a; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
        fragmentShader: `precision highp float; varying vec2 v; varying vec3 vP; ${GLSL} void main(){ if(uMirror>.5) discard; vec3 R=normalize(vP-cameraPosition); vec3 c=vec3(.012,.016,.042)*(.8+.5*v.x)+vec3(.010,.008,.02)*vnoise(vP.xy*.02+vP.z*.02); c=mix(c,fogCol(R)*.62,v.y*(1.-.45*v.x)); gl_FragColor=vec4(c,1.); }`,
      }),
    );
    m.renderOrder = -20;
    group.add(m);
  }
  // the plain: a soft glow that follows the districts, and points for the lights themselves, which never blink
  const glowAt = (x, z) => {
    let v = 0;
    for (const [a, b, r, k] of [
      [700, 900, 520, 1],
      [1500, 1250, 620, 1.05],
      [80, 1300, 560, 0.75],
      [1150, 420, 300, 0.7],
      [2350, 700, 520, 0.7],
      [-500, 700, 420, 0.5],
      [2150, 330, 330, 0.95],
      [2750, 1000, 520, 0.9],
    ])
      v += k * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
    return v;
  };
  const plain = new THREE.Mesh(
    new THREE.PlaneGeometry(5600, 3600, 70, 44).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { ...U },
      vertexShader:
        'attribute float g; varying float v; varying vec3 vP; void main(){ v=g; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
      fragmentShader: `precision highp float; varying float v; varying vec3 vP; ${GLSL} void main(){ if(uMirror>.5) discard; vec3 I=vP-cameraPosition; float d=length(I); float n=vnoise(vP.xz*.006)*.6+vnoise(vP.xz*.017)*.4; vec3 c=mix(vec3(.010,.011,.03),vec3(.16,.065,.05),clamp(v*n*1.25,0.,1.)); c+=vec3(.05,.02,.05)*v*smoothstep(500.,2000.,d); vec3 h=fogCol(vec3(I.x,0.,I.z)/d)+vec3(.16,.055,.035); c=mix(c,h,smoothstep(700.,2500.,d)*.75); if(uMist>0.) c=mix(c,fogCol(I/d),uMist*.8); gl_FragColor=vec4(c,1.); }`,
    }),
  );
  plain.position.set(cx, CITY, 1350);
  {
    const P = plain.geometry.attributes.position,
      a = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) a[i] = glowAt(P.getX(i) + cx, P.getZ(i) + 1350);
    plain.geometry.setAttribute('g', new THREE.BufferAttribute(a, 1));
  }
  plain.renderOrder = -10;
  group.add(plain);
  const r = rng(88),
    pos = [],
    col = [],
    dot = (x, z, y, c, k, size) => {
      pos.push(x, CITY + y, z);
      col.push(c[0] * k, c[1] * k, c[2] * k, size);
    },
    SOD = [1, 0.52, 0.18],
    WHITE = [0.95, 0.88, 0.7],
    COOL = [0.55, 0.85, 1];
  // avenues: strings of sodium lamps running through every district
  for (let i = 0; i < 46; i++) {
    let x = -900 + r() * 3600,
      z = 100 + r() * 1700,
      a = (r() < 0.5 ? 0.2 : 1.77) + (r() - 0.5) * 0.25;
    for (let k = 0; k < 90; k++) {
      x += Math.cos(a) * 21;
      z += Math.sin(a) * 21;
      a += (r() - 0.5) * 0.05;
      if (glowAt(x, z) > 0.22 + r() * 0.3) dot(x, z, 6, SOD, 0.75 + r() * 0.5, 1.15);
    }
  }
  // houses, offices, signs
  for (let i = 0; i < 26000 && pos.length < 3 * 9000; i++) {
    const x = -1400 + r() * 4600,
      z = -150 + r() * 2200,
      g = glowAt(x, z);
    if (r() * 0.95 > g) continue;
    const q = r(),
      high = g > 0.75 && r() < 0.3 ? r() * r() * 85 : 3 + r() * 8;
    dot(
      x,
      z,
      high,
      q < 0.55 ? WHITE : q < 0.76 ? SOD : q < 0.9 ? COOL : q < 0.96 ? [1, 0.25, 0.35] : [0.4, 1, 0.65],
      0.25 + r() * r() * 1.1,
      0.8 + (r() < 0.06 ? 1 : 0),
    );
  }
  // the red and white tower, lit from below, and red lamps on the high roofs
  for (let y = 0; y < 150; y += 2.2)
    for (const sd of [-1, 1]) dot(1230 + sd * 20 * Math.pow(1 - y / 150, 1.7), 760, y, [1, 0.42, 0.13], 0.85 - y / 300, 1);
  for (let i = 0; i < 40; i++) {
    const x = 500 + r() * 1400,
      z = 600 + r() * 900;
    dot(x, z, 60 + r() * 60, [1, 0.06, 0.05], 1.2, 1.4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('c', new THREE.Float32BufferAttribute(col, 4));
  const pts = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...U },
      vertexShader: `attribute vec4 c; varying vec3 vC; uniform float uPx,uMist; void main(){ vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=max(1.6,c.w*mix(3.4,1.9,smoothstep(300.,1600.,d))*(uPx>1.5?1.:1.7)); vC=c.rgb*mix(1.1,.34,smoothstep(300.,1900.,d))*(1.-.92*uMist); }`,
      fragmentShader: `precision highp float; varying vec3 vC; uniform float uMirror; void main(){ if(uMirror>.5) discard; float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*(1.-smoothstep(.55,1.1,r)),1.); }`,
    }),
  );
  pts.renderOrder = -5;
  group.add(pts);
}
